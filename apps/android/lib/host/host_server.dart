import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:dio/dio.dart';
import '../models.dart';
import 'host_room.dart';

class TvHostServer {
  TvHostServer(this.room, {required this.html, required this.script, required this.css});
  final HostRoom room;
  final String html, script, css;
  HttpServer? _server;
  bool _closed = false;
  int _active = 0;
  final _metadata = Dio(BaseOptions(connectTimeout: const Duration(seconds: 5), receiveTimeout: const Duration(seconds: 5)));
  final Map<String, ({int count, int reset})> _rates = {};
  int get port => _server!.port;
  String get localUrl => 'http://127.0.0.1:$port';
  Future<void> start({int port = 3210, InternetAddress? address}) async {
    _server = await HttpServer.bind(address ?? InternetAddress.anyIPv4, port);
    _server!.idleTimeout = const Duration(seconds: 15);
    _server!.listen((request) { unawaited(_handle(request).catchError((Object _) { /* Client may close its socket mid-response. */ })); });
  }
  Future<List<String>> addresses() async {
    final interfaces = await NetworkInterface.list(type: InternetAddressType.IPv4, includeLoopback: false);
    return [for (final interface in interfaces) for (final a in interface.addresses)
      if (a.address.startsWith('10.') || a.address.startsWith('192.168.') ||
        (a.address.startsWith('172.') && int.parse(a.address.split('.')[1]) >= 16 && int.parse(a.address.split('.')[1]) <= 31)) 'http://${a.address}:$port'];
  }
  Future<void> _handle(HttpRequest request) async {
    final response = request.response;
    response.persistentConnection = false;
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    final remote = request.connectionInfo?.remoteAddress;
    _active++;
    try {
      if (_active > 32) throw const HostFailure(503, 'HOST_BUSY', 'TV Host đang bận. Hãy thử lại.');
      // Reject DNS rebinding and arbitrary browser origins, including opaque origins.
      final authority = request.headers.value(HttpHeaders.hostHeader);
      final allowedHosts = {'127.0.0.1:$port', ...await addresses().then((xs) => xs.map((x) => Uri.parse(x).authority))};
      if (!allowedHosts.contains(authority)) throw const HostFailure(403, 'HOST_DENIED', 'Địa chỉ máy chủ không hợp lệ.');
      final origin = request.headers.value('origin');
      if (origin != null && origin != localUrl) throw const HostFailure(403, 'ORIGIN_DENIED', 'Nguồn truy cập không được phép.');
      final now = DateTime.now().millisecondsSinceEpoch;
      _rates.removeWhere((_, v) => v.reset <= now);
      final ip = remote?.address ?? '';
      final rate = _rates[ip];
      if ((rate?.count ?? 0) >= 180 || (_rates.length >= 1000 && rate == null)) throw const HostFailure(429, 'RATE_LIMIT', 'Quá nhiều yêu cầu.');
      _rates[ip] = (count: (rate?.count ?? 0) + 1, reset: rate?.reset ?? now + 60000);
      final path = request.uri.path;
      if (['/player', '/player.js', '/player.css', '/player/bootstrap'].contains(path)) {
        if (remote?.isLoopback != true || request.method != 'GET') throw const HostFailure(403, 'LOCAL_ONLY', 'Player chỉ mở trên TV Box.');
        response.headers.set('Content-Security-Policy', "default-src 'self'; script-src 'self' https://www.youtube.com https://s.ytimg.com; style-src 'self'; img-src 'self' https://*.ytimg.com; frame-src https://www.youtube.com https://www.youtube-nocookie.com; connect-src 'self' https://www.youtube.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
        if (path == '/player/bootstrap') { response.headers.contentType = ContentType.json; response.write(jsonEncode({'token': room.hostToken})); }
        else { response.headers.contentType = ContentType.parse(path.endsWith('.js') ? 'text/javascript; charset=utf-8' : path.endsWith('.css') ? 'text/css; charset=utf-8' : 'text/html; charset=utf-8'); response.write(path.endsWith('.js') ? script : path.endsWith('.css') ? css : html); }
        return;
      }
      if (!path.startsWith('/api/v1/')) throw const HostFailure(404, 'NOT_FOUND', 'Không tìm thấy đường dẫn.');
      final apiPath = path.substring('/api/v1'.length);
      final bearer = request.headers.value('authorization') ?? '';
      final token = bearer.startsWith('Bearer ') ? bearer.substring(7) : '';
      final bytes = <int>[];
      var oversized = request.contentLength > 32768;
      final elapsed = Stopwatch()..start();
      await for (final chunk in request.timeout(const Duration(seconds: 10))) {
        if (elapsed.elapsed > const Duration(seconds: 10)) throw const HostFailure(408, 'REQUEST_TIMEOUT', 'Yêu cầu đã hết thời gian.');
        if (bytes.length + chunk.length > 32768) oversized = true;
        if (!oversized) bytes.addAll(chunk);
      }
      // Finish reading the bounded-time stream before responding; cancelling
      // HttpRequest mid-chunk destroys its socket before a 413 can be delivered.
      if (oversized) throw const HostFailure(413, 'BODY_TOO_LARGE', 'Dữ liệu quá lớn.');
      final decoded = bytes.isEmpty ? <String, dynamic>{} : jsonDecode(utf8.decode(bytes));
      if (decoded is! Json) throw const HostFailure(400, 'VALIDATION_ERROR', 'Dữ liệu không hợp lệ.');
      Json result;
      if (request.method == 'GET' && RegExp(r'^/songs/[\w-]{11}$').hasMatch(apiPath)) {
        await room.handle('GET', '/state', token, {});
        final id = apiPath.split('/').last;
        final data = await _metadata.get<Json>('https://www.youtube.com/oembed', queryParameters: {'url': 'https://www.youtube.com/watch?v=$id', 'format': 'json'});
        result = {'videoId': id, 'title': (data.data?['title'] as String? ?? id), 'channel': data.data?['author_name'] as String? ?? '',
          'thumbnail': 'https://i.ytimg.com/vi/$id/mqdefault.jpg', 'durationSeconds': 0};
      } else { result = await room.handle(request.method, apiPath, token, decoded); }
      response.headers.contentType = ContentType.json; response.write(jsonEncode(result));
    } on HostFailure catch (error) {
      response.statusCode = error.status; response.headers.contentType = ContentType.json;
      response.write(jsonEncode({'code': error.code, 'message': error.message}));
    } on FormatException {
      response.statusCode = 400; response.write(jsonEncode({'code': 'VALIDATION_ERROR', 'message': 'Dữ liệu không hợp lệ.'}));
    } catch (_) {
      response.statusCode = 503; response.write(jsonEncode({'code': 'HOST_UNAVAILABLE', 'message': 'TV Host chưa xử lý được yêu cầu. Hãy thử lại.'}));
    } finally { _active--; await response.close(); }
  }
  Future<void> close() async {
    if (_closed) return; _closed = true;
    await _server?.close(force: true); _metadata.close(force: true); await room.close();
  }
}
