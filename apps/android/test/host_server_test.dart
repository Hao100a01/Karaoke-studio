import 'dart:convert';
import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:atfuta_remote/host/host_room.dart';
import 'package:atfuta_remote/host/host_server.dart';
import 'package:atfuta_remote/models.dart';
import 'host_room_test.dart' show MemoryHostStore;

void main() {
  late HostRoom room;
  late TvHostServer server;
  late HttpClient client;
  Future<({int status, Json data})> request(String path, {String method = 'GET', String? token, Json? body, String? origin, String? authority}) async {
    final req = await client.openUrl(method, Uri.parse('${server.localUrl}$path'));
    if (token != null) req.headers.set('authorization', 'Bearer $token');
    if (origin != null) req.headers.set('origin', origin);
    if (authority != null) req.headers.set('host', authority);
    if (body != null) { req.headers.contentType = ContentType.json; req.write(jsonEncode(body)); }
    final res = await req.close();
    return (status: res.statusCode, data: jsonDecode(await utf8.decoder.bind(res).join()) as Json);
  }
  setUp(() async {
    room = HostRoom(MemoryHostStore()); await room.open();
    server = TvHostServer(room, html: 'test player', script: 'test script', css: 'test css');
    await server.start(port: 0, address: InternetAddress.loopbackIPv4); client = HttpClient();
  });
  tearDown(() async { client.close(force: true); await server.close(); });
  test('real TCP health/pairing/queue/priority/control and state match remote wire models', () async {
    expect((await request('/api/v1/health')).data['realtime'], 'polling');
    expect((await request('/api/v1/state')).status, 401);
    final code = (await request('/api/v1/auth/pairing', method: 'POST', token: room.hostToken, body: {})).data;
    final paired = await request('/api/v1/auth/pair', method: 'POST', body: {'name': 'Phone', 'pairingToken': code['joinCode']});
    final token = paired.data['token'] as String;
    final state = await request('/api/v1/state', token: token);
    expect(RoomSnapshot.fromJson(state.data).revision, 0);
    final added = await request('/api/v1/queue', method: 'POST', token: token, body: {
      'revision': 0, 'idempotencyKey': 'tcp-test-001', 'videoId': '2-k2ziSu9b8', 'title': 'Tên bài TCP'});
    expect(added.status, 200);
    expect((await request('/api/v1/player/play', method: 'POST', token: token, body: {})).status, 200);
    final playing = RoomSnapshot.fromJson((await request('/api/v1/state', token: token)).data);
    expect(playing.player.current?.title, 'Tên bài TCP');
  });
  test('foreign origin and DNS rebinding host cannot access bootstrap credentials', () async {
    expect((await request('/player/bootstrap', origin: 'https://attacker.invalid')).status, 403);
    expect((await request('/player/bootstrap', authority: 'attacker.invalid:${server.port}')).status, 403);
    expect((await request('/player/bootstrap')).data['token'], room.hostToken);
  });
  test('invalid JSON is rejected and server accepts the next connection', () async {
    final req = await client.postUrl(Uri.parse('${server.localUrl}/api/v1/auth/pair'));
    req.write('not-json'); final res = await req.close(); await res.drain<void>(); expect(res.statusCode, 400);
    // A malformed body intentionally closes its connection; use a new client
    // for the independent oversized-body probe on Windows Dart VM.
    client.close(force: true); client = HttpClient();
    expect((await request('/api/v1/health')).status, 200);
  });
  test('oversized requests are bounded', () async {
    final large = await client.postUrl(Uri.parse('${server.localUrl}/api/v1/auth/pair'));
    large.write('x' * 33000); final reply = await large.close(); await reply.drain<void>(); expect(reply.statusCode, 413);
  });
}
