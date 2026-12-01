import 'dart:async';
import 'dart:convert';
import 'dart:math';
import 'package:crypto/crypto.dart';
import '../models.dart';
import 'host_store.dart';

class HostFailure implements Exception {
  const HostFailure(this.status, this.code, this.message);
  final int status;
  final String code;
  final String message;
}

/// Serialized room commands commit to SQLite before becoming visible to clients.
class HostRoom {
  HostRoom(this.store, {DateTime Function()? clock}) : _clock = clock ?? DateTime.now;
  final HostStore store;
  final DateTime Function() _clock;
  final _random = Random.secure();
  late final String hostToken = _secret();
  late final String instanceId = _id();
  Json _data = {};
  Future<void> _tail = Future<void>.value();
  final Map<String, Json> _pairing = {};
  final Map<String, int> _consumed = {};
  int _failures = 0;
  int _failureReset = 0;
  String _secret() => base64UrlEncode(List.generate(32, (_) => _random.nextInt(256))).replaceAll('=', '');
  String _id() {
    final bytes = List.generate(16, (_) => _random.nextInt(256));
    bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
    final s = bytes.map((n) => n.toRadixString(16).padLeft(2, '0')).join();
    return '${s.substring(0, 8)}-${s.substring(8, 12)}-${s.substring(12, 16)}-${s.substring(16, 20)}-${s.substring(20)}';
  }
  String _hash(String value) => sha256.convert(utf8.encode(value)).toString();
  int get _now => _clock().millisecondsSinceEpoch;
  Json _copy(Json value) => jsonDecode(jsonEncode(value)) as Json;
  Json _initialPlayer() => {'state': 'IDLE', 'desiredState': 'IDLE', 'commandAction': 'NONE',
    'requestedPositionSeconds': 0, 'current': null, 'positionSeconds': 0, 'durationSeconds': 0,
    'volume': 70, 'muted': false, 'commandId': _id()};
  Future<void> open() async {
    _data = await store.load() ?? {'revision': 0, 'queue': <dynamic>[], 'devices': <dynamic>[],
      'sessions': <String, dynamic>{}, 'keys': <String, dynamic>{}, 'player': _initialPlayer()};
    final p = _data['player'] as Json;
    p['state'] = 'IDLE'; p['desiredState'] = p['current'] == null ? 'IDLE' : 'PAUSED';
    p['commandAction'] = p['current'] == null ? 'NONE' : 'LOAD';
    p['requestedPositionSeconds'] = p['positionSeconds']; p['commandId'] = _id();
    _data['stateVersion'] = _now * 1000;
    // Reopening the Host requires new pairing; stored credentials are hashes only.
    _data['sessions'] = <String, dynamic>{};
    for (final device in _data['devices'] as List) { device['online'] = false; }
    await store.save(_data);
  }
  Json get snapshot => _copy({'revision': _data['revision'], 'stateVersion': _data['stateVersion'],
    'queue': _data['queue'], 'player': _data['player'], 'devices': _data['devices']});
  Json _actor(String token) {
    if (token == hostToken) return {'id': 'host', 'name': 'Host', 'role': 'host'};
    final session = (_data['sessions'] as Json)[_hash(token)] as Json?;
    if (session != null && (session['expiresAt'] as int) > _now) {
      for (final raw in _data['devices'] as List) {
        final d = raw as Json;
        if (d['id'] == session['deviceId'] && d['blocked'] == false) return d;
      }
    }
    throw const HostFailure(401, 'UNAUTHORIZED', 'Phiên kết nối đã hết hạn hoặc bị thu hồi.');
  }
  void _requireHost(Json actor) {
    if (actor['role'] != 'host') throw const HostFailure(403, 'FORBIDDEN', 'Chỉ chủ phòng được thực hiện thao tác này.');
  }
  void _requireManager(Json actor) {
    if (!['host', 'admin'].contains(actor['role'])) throw const HostFailure(403, 'FORBIDDEN', 'Thiết bị không có quyền điều khiển.');
  }
  String _text(Json body, String key, int min, int max) {
    final value = body[key];
    if (value is! String || value.trim().length < min || value.length > max) {
      throw const HostFailure(400, 'VALIDATION_ERROR', 'Dữ liệu không hợp lệ.');
    }
    return value.trim();
  }
  Future<Json> handle(String method, String path, String token, Json body) {
    final result = Completer<Json>();
    _tail = _tail.then((_) async {
      final before = _copy(_data);
      final pairingBefore = Map<String, Json>.from(_pairing);
      final consumedBefore = Map<String, int>.from(_consumed);
      try {
        final response = _dispatch(method, path, token, body);
        if (method != 'GET') {
          _data['stateVersion'] = (_data['stateVersion'] as int) + 1;
          await store.save(_data);
        }
        result.complete(_copy(response));
      } catch (error, stack) {
        _data = before;
        _pairing..clear()..addAll(pairingBefore);
        _consumed..clear()..addAll(consumedBefore);
        result.completeError(error, stack);
      }
    });
    return result.future;
  }
  Json _dispatch(String method, String path, String token, Json body) {
    if (method == 'GET' && path == '/health') return {'status': 'ok', 'service': 'atfuta-karaoke-host',
      'version': '0.4.1', 'schemaVersion': 1, 'instanceId': instanceId,
      'realtime': 'polling', 'pairingRequired': true, 'pairingTokenTtlSeconds': 120};
    if (method == 'GET' && path == '/server/info') return {'name': 'ATFUTA TV Box', 'version': '0.4.1', 'pairingRequired': true};
    if (method == 'POST' && path == '/auth/pair') return _pair(body);
    final actor = _actor(token);
    if (method == 'POST' && path == '/auth/pairing') {
      _requireHost(actor);
      _pairing.removeWhere((_, value) => (value['expiresAt'] as int) <= _now);
      _consumed.removeWhere((_, value) => value <= _now);
      if (_pairing.length >= 40) _pairing.clear();
      String code;
      do { code = (100000 + _random.nextInt(900000)).toString(); }
      while (_pairing.containsKey(_hash(code)) || _consumed.containsKey(_hash(code)));
      final secret = _secret(); final expiry = _now + 120000;
      final record = {'expiresAt': expiry, 'aliases': [_hash(code), _hash(secret)]};
      for (final alias in record['aliases'] as List) { _pairing[alias as String] = record; }
      return {'joinCode': code, 'pairingToken': secret, 'expiresAt': expiry};
    }
    if (method == 'GET' && path == '/state') return snapshot;
    if (method == 'GET' && path == '/queue') return {'revision': _data['revision'], 'items': _data['queue']};
    if (method == 'GET' && path == '/player/state') return _data['player'] as Json;
    if (path == '/history' || path == '/player/previous') throw const HostFailure(410, 'REMOVED', 'Ứng dụng chỉ phát tiếp theo hàng chờ.');
    if (method == 'POST' && path == '/player/report') { _requireHost(actor); return _report(body); }
    if (method == 'POST' && path.startsWith('/player/')) {
      _requireManager(actor); return _control(path.substring('/player/'.length), body);
    }
    if (method == 'GET' && path == '/devices') { _requireHost(actor); return {'items': _data['devices']}; }
    if (method == 'POST' && path.startsWith('/devices/') && path.endsWith('/block')) {
      _requireHost(actor); final id = path.split('/')[2];
      for (final d in _data['devices'] as List) { if (d['id'] == id) d['blocked'] = true; }
      return {'ok': true};
    }
    if (path.startsWith('/queue') && ['POST', 'DELETE'].contains(method)) {
      return _mutate(actor, method, path, body);
    }
    throw const HostFailure(404, 'NOT_SUPPORTED', 'Chức năng này chưa có trên TV Host preview.');
  }
  Json _pair(Json body) {
    final credential = _text(body, 'pairingToken', 6, 128);
    final name = _text(body, 'name', 1, 60);
    if (_now >= _failureReset) { _failures = 0; _failureReset = _now + 60000; }
    if (_failures >= 30) throw const HostFailure(429, 'PAIRING_ATTEMPTS_LIMIT', 'Hãy đợi một phút rồi thử lại.');
    final key = _hash(credential); final record = _pairing[key];
    if (record == null || (record['expiresAt'] as int) <= _now) {
      _failures++;
      throw HostFailure(401, _consumed.containsKey(key) ? 'PAIRING_USED' : 'PAIRING_INVALID', 'Mã phòng không đúng, đã dùng hoặc hết hạn. Tạo mã mới trên TV.');
    }
    final sessions = _data['sessions'] as Json;
    sessions.removeWhere((_, value) => (value['expiresAt'] as int) <= _now);
    if (sessions.length >= 50) throw const HostFailure(409, 'ROOM_FULL', 'Phòng đã đủ thiết bị.');
    final id = _id(), token = _secret(), expiry = _now + 12 * 3600000;
    final device = {'id': id, 'name': name, 'deviceName': body['deviceName'] is String ? (body['deviceName'] as String).substring(0, min(100, (body['deviceName'] as String).length)) : 'Android',
      'role': 'admin', 'blocked': false, 'online': true, 'connectedAt': _clock().toUtc().toIso8601String()};
    (_data['devices'] as List).add(device);
    sessions[_hash(token)] = {'deviceId': id, 'expiresAt': expiry};
    for (final alias in record['aliases'] as List) { _pairing.remove(alias); _consumed[alias as String] = _now + 120000; }
    return {'token': token, 'expiresAt': expiry, 'device': device};
  }
  Json _mutate(Json actor, String method, String path, Json body) {
    final key = _text(body, 'idempotencyKey', 8, 128);
    final fingerprint = jsonEncode({'method': method, 'path': path, 'body': {...body}..remove('revision')});
    final keys = _data['keys'] as Json;
    final identity = '${actor['id']}:$key';
    final prior = keys[identity] as Json?;
    if (prior != null) {
      if (prior['fingerprint'] != fingerprint) throw const HostFailure(409, 'IDEMPOTENCY_CONFLICT', 'Khóa thao tác đã dùng cho nội dung khác.');
      return prior['result'] as Json;
    }
    if (body['revision'] is! int || (body['revision'] as int) < 0) throw const HostFailure(400, 'VALIDATION_ERROR', 'Revision không hợp lệ.');
    if (body['revision'] != _data['revision']) throw const HostFailure(409, 'REVISION_CONFLICT', 'Hàng chờ đã thay đổi. Hãy đồng bộ lại.');
    final queue = _data['queue'] as List;
    Json result;
    if (method == 'POST' && path == '/queue') {
      final videoId = _text(body, 'videoId', 11, 11);
      if (!RegExp(r'^[\w-]{11}$').hasMatch(videoId)) throw const HostFailure(400, 'VALIDATION_ERROR', 'Video ID không hợp lệ.');
      if (queue.length >= 500) throw const HostFailure(409, 'QUEUE_FULL', 'Hàng chờ đã đủ 500 bài.');
      final item = {'id': _id(), 'videoId': videoId, 'title': body['title'] is String ? _text(body, 'title', 1, 300) : videoId,
        'channel': '', 'thumbnail': 'https://i.ytimg.com/vi/$videoId/mqdefault.jpg', 'durationSeconds': 0,
        'deviceId': actor['id'], 'requestedBy': actor['name'], 'addedAt': _clock().toUtc().toIso8601String()};
      result = {'item': item, 'duplicate': queue.any((q) => q['videoId'] == videoId)}; queue.add(item);
    } else if (method == 'POST' && path == '/queue/clear') {
      _requireManager(actor); queue.clear(); result = {'ok': true};
    } else {
      final parts = path.split('/');
      final index = queue.indexWhere((q) => q['id'] == parts[2]);
      if (index < 0) throw const HostFailure(404, 'NOT_FOUND', 'Không tìm thấy bài hát.');
      final item = queue[index] as Json;
      if (method == 'DELETE' && parts.length == 3) {
        if (actor['role'] == 'guest' && item['deviceId'] != actor['id']) throw const HostFailure(403, 'FORBIDDEN', 'Không có quyền xóa bài này.');
        queue.removeAt(index);
      } else if (method == 'POST' && parts.length == 4 && parts[3] == 'priority') {
        _requireManager(actor); queue.removeAt(index); queue.insert(0, item);
      } else { throw const HostFailure(404, 'NOT_SUPPORTED', 'Thao tác chưa hỗ trợ.'); }
      result = {'ok': true};
    }
    _data['revision'] = (_data['revision'] as int) + 1;
    result['revision'] = _data['revision'];
    keys[identity] = {'fingerprint': fingerprint, 'result': result, 'at': _now};
    keys.removeWhere((_, value) => (value['at'] as int) < _now - 86400000);
    return result;
  }
  void _next() {
    final queue = _data['queue'] as List;
    final current = queue.isEmpty ? null : queue.removeAt(0);
    _data['player'] = {..._data['player'] as Json, 'current': current,
      'state': current == null ? 'IDLE' : 'LOADING', 'desiredState': current == null ? 'IDLE' : 'PLAYING',
      'commandAction': current == null ? 'STOP' : 'LOAD', 'requestedPositionSeconds': 0,
      'positionSeconds': 0, 'durationSeconds': 0, 'commandId': _id()}..remove('error');
    _data['revision'] = (_data['revision'] as int) + 1;
  }
  Json _control(String action, Json body) {
    final p = _data['player'] as Json;
    if (action == 'next' || (action == 'play' && p['current'] == null)) { _next(); return _data['player'] as Json; }
    if (!['play', 'pause', 'stop', 'replay', 'seek', 'volume', 'mute'].contains(action)) throw const HostFailure(400, 'VALIDATION_ERROR', 'Lệnh không hợp lệ.');
    if (['play', 'pause', 'replay', 'seek'].contains(action) && p['current'] == null) throw const HostFailure(409, 'NO_TRACK', 'Chưa có bài đang phát.');
    if (action == 'volume') p['volume'] = _number(body, 'volume', 100);
    if (action == 'seek') p['requestedPositionSeconds'] = _number(body, 'positionSeconds', 86400);
    if (action == 'mute') {
      if (body.containsKey('muted') && body['muted'] is! bool) throw const HostFailure(400, 'VALIDATION_ERROR', 'Dữ liệu mute không hợp lệ.');
      p['muted'] = body['muted'] ?? !(p['muted'] as bool);
    }
    if (action == 'play' || action == 'replay') p['desiredState'] = 'PLAYING';
    if (action == 'pause') p['desiredState'] = 'PAUSED';
    if (action == 'stop') p['desiredState'] = 'STOPPED';
    if (action == 'stop' || action == 'replay') p['requestedPositionSeconds'] = 0;
    p['commandAction'] = action.toUpperCase(); p['commandId'] = _id(); return p;
  }
  num _number(Json body, String key, num max) {
    final n = body[key];
    if (n is! num || !n.isFinite || n < 0 || n > max) throw const HostFailure(400, 'VALIDATION_ERROR', 'Số không hợp lệ.');
    return n;
  }
  Json _report(Json body) {
    final p = _data['player'] as Json; final item = p['current'] as Json?;
    if (item == null || body['queueItemId'] != item['id'] || body['videoId'] != item['videoId']) throw const HostFailure(409, 'STALE_PLAYER', 'Báo cáo thuộc lượt phát trước.');
    final state = body['state'];
    if (!['IDLE', 'LOADING', 'BUFFERING', 'PLAYING', 'PAUSED', 'ENDED', 'ERROR'].contains(state)) throw const HostFailure(400, 'VALIDATION_ERROR', 'Trạng thái không hợp lệ.');
    if (state == 'ENDED') { _next(); return _data['player'] as Json; }
    p['state'] = state;
    if (body.containsKey('positionSeconds')) p['positionSeconds'] = _number(body, 'positionSeconds', 86400);
    if (body.containsKey('durationSeconds')) p['durationSeconds'] = _number(body, 'durationSeconds', 86400);
    if (body['error'] is String) p['error'] = _text(body, 'error', 1, 300);
    return p;
  }
  Future<void> close() async { await _tail; await store.close(); }
}
