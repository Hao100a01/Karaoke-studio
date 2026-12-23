import 'dart:async';
import 'dart:convert';
import 'dart:math';
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;
import 'connection_diagnostics.dart';
import 'models.dart';
import 'session_store.dart';

final remoteProvider = NotifierProvider<RemoteController, RemoteState>(RemoteController.new);

class RemoteState {
  const RemoteState({this.connection, this.snapshot = const RoomSnapshot(),
    this.connected = false, this.busy = false, this.error, this.notice});
  final SavedConnection? connection;
  final RoomSnapshot snapshot;
  final bool connected;
  final bool busy;
  final String? error;
  final String? notice;
  String get currentRole {
    final id = connection?.deviceId;
    for (final device in snapshot.devices) {
      if (device.id == id) return device.blocked ? 'guest' : device.role;
    }
    return 'guest';
  }
  bool get canControl => connected && ['host', 'admin'].contains(currentRole);
  RemoteState copy({RoomSnapshot? snapshot, bool? connected, bool? busy, String? error}) =>
    RemoteState(connection: connection, snapshot: snapshot ?? this.snapshot,
      connected: connected ?? this.connected, busy: busy ?? this.busy, error: error, notice: notice);
}

class RemoteController extends Notifier<RemoteState> {
  RemoteController({Dio? api, Dio Function(String)? apiFactory, SessionStore? sessionStore})
    : _api = api, _apiFactory = apiFactory ?? _createApi, _storage = sessionStore ?? const SecureSessionStore();
  final SessionStore _storage;
  final Dio Function(String) _apiFactory;
  static Dio _createApi(String baseUrl) => Dio(BaseOptions(baseUrl: baseUrl,
    connectTimeout: const Duration(seconds: 8), receiveTimeout: const Duration(seconds: 12)));
  final _random = Random.secure();
  Dio? _api;
  io.Socket? _socket;
  Timer? _poll;
  Timer? _transportRetry;
  int _inFlight = 0;
  int _request = 0;
  int _lastResult = 0;
  bool _pendingEvent = false;
  Timer? _events;
  bool _disposed = false;

  @override
  RemoteState build() {
    ref.onDispose(() { _disposed = true; _events?.cancel(); _poll?.cancel(); _transportRetry?.cancel(); _socket?.dispose(); _api?.close(force: true); });
    return const RemoteState();
  }

  Future<void> restore() async {
    try {
      final raw = await _storage.read();
      if (raw == null || _disposed || state.busy || state.connection != null) return;
      final connection = SavedConnection.fromJson(jsonDecode(raw) as Json);
      activateConnection(connection);
    } catch (_) {
      if (!_disposed) state = state.copy(error: 'Không thể khôi phục kết nối. Hãy tham gia lại.');
    }
  }

  Future<void> pair(String address, String pairingToken, String name) async {
    if (name.trim().isEmpty || name.trim().length > 60) {
      throw const FormatException('Tên người hát cần từ 1 đến 60 ký tự.');
    }
    final baseUrl = PairingPayload.normalizeHost(address);
    final credential = PairingPayload.normalizePairingCredential(pairingToken);
    state = state.copy(busy: true);
    final api = _apiFactory('$baseUrl/api/v1');
    try {
      final response = await api.post<Json>('/auth/pair', data: {
        'pairingToken': credential, 'name': name.trim(), 'deviceName': 'ATFUTA Android',
      });
      final data = response.data;
      final device = data?['device'];
      if (data == null || device is! Json || data['token'] is! String ||
          (data['token'] as String).isEmpty || device['id'] is! String ||
          (device['id'] as String).isEmpty) {
        throw const FormatException('Host trả phiên kết nối không hợp lệ. [PAIR_RESPONSE]');
      }
      final connection = SavedConnection(baseUrl, data['token'] as String,
        name.trim(), device['id'] as String, device['role'] as String? ?? 'guest');
      String? notice;
      try { await _storage.write(jsonEncode(connection.toJson())); }
      catch (error) {
        notice = 'Đã nhận phiên kết nối. Điện thoại chưa lưu được phiên an toàn; lần mở app sau cần nhập mã mới. Không lưu token dạng văn bản. [${storageFailureCode(error)}]';
      }
      if (!_disposed) activateConnection(connection, notice: notice);
    } on DioException catch (error) {
      if (!_disposed) state = state.copy(busy: false, error: hostRequestFailure(error, baseUrl));
      rethrow;
    } on FormatException catch (error) {
      if (!_disposed) state = state.copy(busy: false, error: error.message);
      rethrow;
    } catch (_) {
      if (!_disposed) state = state.copy(busy: false,
        error: 'Host đã phản hồi nhưng app chưa khởi tạo được kết nối. Cập nhật lại APK và dùng mã phòng mới. [CONNECTION_INIT]');
      rethrow;
    } finally { api.close(); }
  }

  Future<String> checkHost(String address) async {
    final baseUrl = PairingPayload.normalizeHost(address);
    final api = _apiFactory('$baseUrl/api/v1');
    try {
      final response = await api.get<Json>('/health');
      if (response.data?['service'] == 'atfuta-karaoke-host') {
        return 'Đã liên lạc được ATFUTA Host tại $baseUrl. Hãy dùng mã phòng mới trong 2 phút.';
      }
      if (response.data?['status'] == 'ok' && response.data?['version'] == '0.1.0') {
        return 'Host 0.1 đã phản hồi. Cập nhật Windows lên 0.2 để dùng mã phòng 6 số.';
      }
      throw const FormatException('Địa chỉ này phản hồi nhưng không nhận diện được ATFUTA Host. [WRONG_SERVICE]');
    } on DioException catch (error) { throw FormatException(hostRequestFailure(error, baseUrl)); }
    finally { api.close(); }
  }

  @protected
  void activateConnection(SavedConnection connection, {String? notice}) {
    _events?.cancel();
    _pendingEvent = false;
    _inFlight = 0;
    _socket?.dispose();
    _socket = null;
    _transportRetry?.cancel();
    _api?.close(force: true);
    _api = _apiFactory('${connection.baseUrl}/api/v1');
    _api!.options.headers['Authorization'] = 'Bearer ${connection.token}';
    state = RemoteState(connection: connection, notice: notice);
    _poll?.cancel();
    unawaited(_configureTransport(connection));
  }

  Future<void> _configureTransport(SavedConnection connection) async {
    final api = _api;
    try {
      final response = await api!.get<Json>('/health');
      if (_disposed || !identical(api, _api)) return;
      if (response.data?['realtime'] == 'polling') {
        _poll = Timer.periodic(const Duration(seconds: 1), (_) {
          if (_inFlight == 0) unawaited(sync());
        });
        await sync(); return;
      }
    } catch (_) {
      if (!_disposed && identical(api, _api)) {
        state = state.copy(connected: false, error: 'Chưa liên lạc được máy chủ. Đang thử kết nối lại…');
        _transportRetry = Timer(const Duration(seconds: 2), () => unawaited(_configureTransport(connection)));
      }
      return;
    }
    if (_disposed || !identical(api, _api)) return;
    final socket = io.io(connection.baseUrl, io.OptionBuilder()
      .setTransports(['websocket']).disableAutoConnect().enableForceNew()
      .setAuth({'token': connection.token}).enableReconnection()
      .setReconnectionDelay(1000).setReconnectionDelayMax(10000).build());
    _socket = socket;
    // A WebSocket interruption does not imply that LAN commands are unavailable.
    _poll = Timer.periodic(const Duration(seconds: 3), (_) {
      if (_inFlight == 0 && (!socket.connected || !state.connected)) unawaited(sync());
    });
    socket.onConnect((_) {
      if (_disposed || _socket != socket) return;
      _scheduleSync();
    });
    socket.onDisconnect((_) {
      if (!_disposed && _socket == socket) _scheduleSync();
    });
    socket.onConnectError((_) {
      if (!_disposed && _socket == socket && state.connected) _scheduleSync();
    });
    for (final event in ['state:sync', 'queue:updated', 'player:state', 'device:updated']) {
      socket.on(event, (_) { if (!_disposed && _socket == socket) _scheduleSync(); });
    }
    socket.connect();
    unawaited(sync());
  }

  void _scheduleSync() {
    if (_events?.isActive == true) return;
    _events = Timer(const Duration(milliseconds: 120), () {
      if (_inFlight > 0) {
        _pendingEvent = true;
      } else {
        unawaited(sync());
      }
    });
  }

  void resumeRoom() {
    if (_disposed || state.connection == null || _api == null) return;
    final socket = _socket;
    if (socket != null && !socket.connected) socket.connect();
    unawaited(sync());
  }

  Future<void> sync() async {
    final api = _api;
    if (api == null) return;
    _inFlight++;
    final request = ++_request;
    final connection = state.connection;
    bool isCurrentConnection() => !_disposed && identical(api, _api) &&
      identical(connection, state.connection);
    try {
      final response = await api.get<Json>('/state');
      if (!isCurrentConnection() || request < _lastResult) return;
      final snapshot = RoomSnapshot.fromJson(response.data!);
      final previous = state.snapshot;
      if (snapshot.revision < previous.revision) return;
      // Device roles and player state can change without a queue revision change.
      final previousVersion = previous.stateVersion;
      if (previousVersion != null &&
          (snapshot.stateVersion == null || snapshot.stateVersion! < previousVersion)) return;
      _lastResult = request;
      state = state.copy(snapshot: snapshot, connected: true);
    } on DioException catch (error) {
      if (isCurrentConnection() && request > _lastResult) {
        _lastResult = request;
        state = state.copy(connected: false, error: _message(error));
      }
    } catch (_) {
      if (isCurrentConnection() && request > _lastResult) {
        _lastResult = request;
        state = state.copy(error: 'Máy chủ trả dữ liệu không tương thích.');
      }
    } finally {
      if (isCurrentConnection() && --_inFlight == 0 && _pendingEvent) {
        _pendingEvent = false;
        _scheduleSync();
      }
    }
  }

  Future<Song> video(String videoId) async {
    final api = _api;
    if (api == null) throw StateError('Chưa kết nối máy chủ.');
    final response = await api.get<Json>('/songs/$videoId');
    return Song.fromJson(response.data!);
  }

  String _key() => List.generate(24, (_) => _random.nextInt(256).toRadixString(16).padLeft(2, '0')).join();

  Future<void> add(Song song) => _mutate('/queue', {'videoId': song.videoId, 'title': song.title});
  Future<void> remove(QueueItem item) => _mutate('/queue/${item.id}', {}, delete: true);
  Future<void> insertNext(QueueItem item) {
    if (!state.canControl) throw StateError('Chủ phòng cần cấp quyền quản trị để chèn bài.');
    return _mutate('/queue/${item.id}/priority', {});
  }

  Future<void> _mutate(String path, Json data, {bool delete = false}) async {
    final api = _api;
    if (api == null || !state.connected) throw StateError('Chưa kết nối máy chủ.');
    final key = _key();
    for (var attempt = 0; attempt < 2; attempt++) {
      try {
        final body = {...data, 'revision': state.snapshot.revision, 'idempotencyKey': key};
        await api.request<dynamic>(path, data: body,
          options: Options(method: delete ? 'DELETE' : 'POST'));
        await sync();
        return;
      } on DioException catch (error) {
        if (error.response?.statusCode == 409 && attempt == 0) { await sync(); continue; }
        throw StateError(_message(error));
      }
    }
  }

  Future<void> control(String action, [Json body = const {}]) async {
    if (!state.canControl) throw StateError('Thiết bị chưa được cấp quyền điều khiển.');
    await _api!.post<dynamic>('/player/$action', data: body);
    await sync();
  }

  Future<void> disconnect() async {
    _events?.cancel();
    _transportRetry?.cancel(); _transportRetry = null;
    _poll?.cancel(); _poll = null;
    _socket?.dispose(); _socket = null;
    _api?.close(force: true); _api = null;
    try { await _storage.clear(); } catch (_) { /* Session is still removed from memory. */ }
    if (!_disposed) state = const RemoteState();
  }

  static String _message(DioException error) {
    switch (error.response?.statusCode) {
      case 401: return 'Mã tham gia hoặc phiên kết nối đã hết hạn. Hãy quét QR mới.';
      case 403: return 'Thiết bị không có quyền thực hiện thao tác này.';
      case 409: return 'Danh sách vừa thay đổi. Hãy thử lại.';
      case 429: return 'Quá nhiều yêu cầu. Hãy đợi một chút.';
      case 503: return 'Máy chủ chưa cấu hình YouTube hoặc dịch vụ chưa sẵn sàng.';
      default: return 'Chưa liên lạc được với máy chủ. Đang thử lại…';
    }
  }
}
