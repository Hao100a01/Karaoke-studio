import 'dart:async';
import 'dart:convert';
import 'dart:math';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;
import 'models.dart';

final remoteProvider = NotifierProvider<RemoteController, RemoteState>(RemoteController.new);

class RemoteState {
  const RemoteState({this.connection, this.snapshot = const RoomSnapshot(),
    this.connected = false, this.busy = false, this.error});
  final SavedConnection? connection;
  final RoomSnapshot snapshot;
  final bool connected;
  final bool busy;
  final String? error;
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
      connected: connected ?? this.connected, busy: busy ?? this.busy, error: error);
}

class RemoteController extends Notifier<RemoteState> {
  RemoteController({Dio? api}) : _api = api;
  static const _storageKey = 'atfuta.connection.v1';
  final _storage = const FlutterSecureStorage();
  final _random = Random.secure();
  Dio? _api;
  io.Socket? _socket;
  bool _disposed = false;

  @override
  RemoteState build() {
    ref.onDispose(() { _disposed = true; _socket?.dispose(); _api?.close(force: true); });
    return const RemoteState();
  }

  Future<void> restore() async {
    try {
      final raw = await _storage.read(key: _storageKey);
      if (raw == null || _disposed) return;
      final connection = SavedConnection.fromJson(jsonDecode(raw) as Json);
      _activate(connection);
    } catch (_) {
      if (!_disposed) state = state.copy(error: 'Không thể khôi phục kết nối. Hãy tham gia lại.');
    }
  }

  Future<void> pair(String address, String pairingToken, String name) async {
    if (name.trim().isEmpty || name.trim().length > 60) {
      throw const FormatException('Tên người hát cần từ 1 đến 60 ký tự.');
    }
    final baseUrl = PairingPayload.normalizeHost(address);
    state = state.copy(busy: true);
    final api = Dio(BaseOptions(baseUrl: '$baseUrl/api/v1',
      connectTimeout: const Duration(seconds: 8), receiveTimeout: const Duration(seconds: 12)));
    try {
      final response = await api.post<Json>('/auth/pair', data: {
        'pairingToken': pairingToken.trim(), 'name': name.trim(), 'deviceName': 'ATFUTA Android',
      });
      final data = response.data!;
      final device = data['device'] as Json;
      final connection = SavedConnection(baseUrl, data['token'] as String,
        name.trim(), device['id'] as String, device['role'] as String? ?? 'guest');
      await _storage.write(key: _storageKey, value: jsonEncode(connection.toJson()));
      if (!_disposed) _activate(connection);
    } on DioException catch (error) {
      if (!_disposed) state = state.copy(busy: false, error: _message(error));
      rethrow;
    } catch (_) {
      if (!_disposed) state = state.copy(busy: false,
        error: 'Không lưu được phiên hoặc dữ liệu máy chủ không tương thích. Hãy thử tham gia lại.');
      rethrow;
    } finally { api.close(); }
  }

  void _activate(SavedConnection connection) {
    _socket?.dispose();
    _api?.close(force: true);
    _api = Dio(BaseOptions(baseUrl: '${connection.baseUrl}/api/v1',
      connectTimeout: const Duration(seconds: 8), receiveTimeout: const Duration(seconds: 12),
      headers: {'Authorization': 'Bearer ${connection.token}'}));
    state = RemoteState(connection: connection);
    final socket = io.io(connection.baseUrl, io.OptionBuilder()
      .setTransports(['websocket']).disableAutoConnect().enableForceNew()
      .setAuth({'token': connection.token}).enableReconnection()
      .setReconnectionDelay(1000).setReconnectionDelayMax(10000).build());
    _socket = socket;
    socket.onConnect((_) {
      if (_disposed || _socket != socket) return;
      state = state.copy(connected: true);
      unawaited(sync());
    });
    socket.onDisconnect((_) {
      if (!_disposed && _socket == socket) state = state.copy(connected: false,
        error: 'Mất kết nối. Đang tự động kết nối lại…');
    });
    socket.onConnectError((_) {
      if (!_disposed && _socket == socket) state = state.copy(connected: false,
        error: 'Không kết nối được máy chủ. Kiểm tra Wi-Fi hoặc tham gia lại nếu mã đã hết hạn.');
    });
    for (final event in ['state:sync', 'queue:updated', 'player:state', 'device:updated']) {
      socket.on(event, (_) { if (!_disposed && _socket == socket) unawaited(sync()); });
    }
    socket.connect();
    unawaited(sync());
  }

  Future<void> sync() async {
    final api = _api;
    if (api == null) return;
    final connection = state.connection;
    bool isCurrentConnection() => !_disposed && identical(api, _api) &&
      identical(connection, state.connection);
    try {
      final response = await api.get<Json>('/state');
      if (!isCurrentConnection()) return;
      final snapshot = RoomSnapshot.fromJson(response.data!);
      final previous = state.snapshot;
      if (snapshot.revision < previous.revision) return;
      // Device roles and player state can change without a queue revision change.
      final previousVersion = previous.stateVersion;
      if (previousVersion != null &&
          (snapshot.stateVersion == null || snapshot.stateVersion! < previousVersion)) return;
      state = state.copy(snapshot: snapshot);
    } on DioException catch (error) {
      if (isCurrentConnection()) state = state.copy(error: _message(error));
    } catch (_) {
      if (isCurrentConnection()) state = state.copy(error: 'Máy chủ trả dữ liệu không tương thích.');
    }
  }

  Future<List<Song>> search(String query) async {
    final api = _api;
    if (api == null) throw StateError('Chưa kết nối máy chủ.');
    final result = await api.get<Json>('/songs/search', queryParameters: {'q': query});
    return (result.data!['items'] as List<dynamic>)
      .map((e) => Song.fromJson(e as Json)).toList(growable: false);
  }

  String _key() => List.generate(24, (_) => _random.nextInt(256).toRadixString(16).padLeft(2, '0')).join();

  Future<void> add(Song song) => _mutate('/queue', {'videoId': song.videoId, 'title': song.title});
  Future<void> remove(QueueItem item) => _mutate('/queue/${item.id}', {}, delete: true);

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
    _socket?.dispose(); _socket = null;
    _api?.close(force: true); _api = null;
    await _storage.delete(key: _storageKey);
    if (!_disposed) state = const RemoteState();
  }

  static String _message(DioException error) {
    switch (error.response?.statusCode) {
      case 401: return 'Mã tham gia hoặc phiên kết nối đã hết hạn. Hãy quét QR mới.';
      case 403: return 'Thiết bị không có quyền thực hiện thao tác này.';
      case 409: return 'Danh sách vừa thay đổi. Hãy thử lại.';
      case 429: return 'Quá nhiều yêu cầu. Hãy đợi một chút.';
      case 503: return 'Máy chủ chưa cấu hình YouTube hoặc dịch vụ chưa sẵn sàng.';
      default: return 'Không hoàn tất yêu cầu. Kiểm tra máy chủ và kết nối Wi-Fi.';
    }
  }
}
