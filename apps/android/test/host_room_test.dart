import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:atfuta_remote/host/host_room.dart';
import 'package:atfuta_remote/host/host_store.dart';
import 'package:atfuta_remote/models.dart';

class MemoryHostStore implements HostStore {
  Json? value;
  bool fail = false;
  @override
  Future<Json?> load() async => value == null ? null : jsonDecode(jsonEncode(value)) as Json;
  @override
  Future<void> save(Json data) async {
    if (fail) throw StateError('simulated disk failure');
    value = jsonDecode(jsonEncode(data)) as Json;
  }
  @override
  Future<void> close() async {}
}

void main() {
  late MemoryHostStore store;
  late HostRoom room;
  var clock = DateTime.utc(2026, 12, 1);
  Future<Json> host(String method, String path, [Json body = const {}]) => room.handle(method, path, room.hostToken, body);
  Future<Json> pairing() => host('POST', '/auth/pairing');
  Future<Json> pair(Json code) => room.handle('POST', '/auth/pair', '', {'pairingToken': code['joinCode'], 'name': 'Điện thoại'});
  Future<Json> add(String key, [String id = '2-k2ziSu9b8']) => host('POST', '/queue', {
    'videoId': id, 'title': 'Tên bài kiểm thử', 'revision': room.snapshot['revision'], 'idempotencyKey': key});
  Matcher failure(int status, String code) => isA<HostFailure>().having((e) => e.status, 'status', status).having((e) => e.code, 'code', code);
  setUp(() async { clock = DateTime.utc(2026, 12, 1); store = MemoryHostStore(); room = HostRoom(store, clock: () => clock); await room.open(); });
  tearDown(() => room.close());

  test('health advertises TV transport; protected state requires authentication', () async {
    expect((await room.handle('GET', '/health', '', {}))['realtime'], 'polling');
    await expectLater(room.handle('GET', '/state', '', {}), throwsA(failure(401, 'UNAUTHORIZED')));
  });
  test('code and QR are aliases, single use, automatically admin; host-only reports stay protected', () async {
    final code = await pairing(); final device = await pair(code);
    expect((device['device'] as Json)['role'], 'admin');
    await room.handle('POST', '/player/next', device['token'] as String, {});
    await expectLater(room.handle('POST', '/auth/pair', '', {'pairingToken': code['pairingToken'], 'name': 'Other'}), throwsA(failure(401, 'PAIRING_USED')));
    await expectLater(room.handle('POST', '/player/report', device['token'] as String, {}), throwsA(failure(403, 'FORBIDDEN')));
  });
  test('pairing expires and rejects repeated guessing', () async {
    final code = await pairing(); clock = clock.add(const Duration(minutes: 3));
    await expectLater(pair(code), throwsA(failure(401, 'PAIRING_INVALID')));
    for (var i = 0; i < 29; i++) {
      await expectLater(room.handle('POST', '/auth/pair', '', {'pairingToken': '000000', 'name': 'Other'}), throwsA(failure(401, 'PAIRING_INVALID')));
    }
    await expectLater(pair(code), throwsA(failure(429, 'PAIRING_ATTEMPTS_LIMIT')));
  });
  test('pairing survives transaction failure without consuming the credential', () async {
    final code = await pairing(); store.fail = true;
    await expectLater(pair(code), throwsStateError); store.fail = false;
    expect(room.snapshot['devices'], isEmpty);
    expect((await pair(code))['token'], isA<String>());
  });
  test('sessions expire and blocking takes effect immediately', () async {
    final device = await pair(await pairing()); final token = device['token'] as String;
    await host('POST', '/devices/${device['device']['id']}/block');
    await expectLater(room.handle('GET', '/state', token, {}), throwsA(failure(401, 'UNAUTHORIZED')));
    final second = await pair(await pairing()); clock = clock.add(const Duration(hours: 13));
    await expectLater(room.handle('GET', '/state', second['token'] as String, {}), throwsA(failure(401, 'UNAUTHORIZED')));
  });
  test('queue is idempotent and stale concurrent revisions cannot overwrite it', () async {
    final body = {'videoId': '2-k2ziSu9b8', 'title': 'Tên bài', 'revision': 0, 'idempotencyKey': 'same-key-0001'};
    final first = await host('POST', '/queue', body);
    expect(await host('POST', '/queue', body), first);
    await expectLater(host('POST', '/queue', {...body, 'videoId': 'abcdefghijk'}), throwsA(failure(409, 'IDEMPOTENCY_CONFLICT')));
    await expectLater(host('POST', '/queue', {...body, 'idempotencyKey': 'other-key-0002'}), throwsA(failure(409, 'REVISION_CONFLICT')));
    expect((room.snapshot['queue'] as List).length, 1);
  });
  test('priority is retained after adding more songs, without interrupting playback', () async {
    await add('first-key-01'); await host('POST', '/player/next');
    await add('second-key-02', 'abcdefghijk');
    final selected = await add('third-key-03', '12345678901');
    final id = selected['item']['id'];
    await host('POST', '/queue/$id/priority', {'revision': room.snapshot['revision'], 'idempotencyKey': 'priority-key-04'});
    await add('fourth-key-05', 'abcdefghij2');
    expect(room.snapshot['queue'][0]['id'], id);
    expect(room.snapshot['player']['current']['videoId'], '2-k2ziSu9b8');
  });
  test('ENDED advances only the matching item; previous and history remain removed', () async {
    await add('first-key-01'); await add('second-key-02', 'abcdefghijk'); await host('POST', '/player/next');
    final current = room.snapshot['player']['current'] as Json;
    final report = {'queueItemId': current['id'], 'videoId': current['videoId'], 'state': 'ENDED'};
    await host('POST', '/player/report', report);
    expect(room.snapshot['player']['current']['videoId'], 'abcdefghijk');
    await expectLater(host('POST', '/player/report', report), throwsA(failure(409, 'STALE_PLAYER')));
    await expectLater(host('POST', '/player/previous'), throwsA(failure(410, 'REMOVED')));
    await expectLater(host('GET', '/history'), throwsA(failure(410, 'REMOVED')));
    expect(store.value!.containsKey('history'), isFalse);
  });
  test('disk failure rolls back queue and revision; recovery preserves title and pauses current song', () async {
    await add('first-key-01'); await host('POST', '/player/next');
    final before = room.snapshot; store.fail = true;
    await expectLater(add('second-key-02'), throwsStateError); expect(room.snapshot, before);
    store.fail = false;
    final restored = HostRoom(store); await restored.open();
    expect(restored.snapshot['player']['current']['title'], 'Tên bài kiểm thử');
    expect(restored.snapshot['player']['desiredState'], 'PAUSED');
    expect(restored.snapshot['player']['state'], 'IDLE');
  });
  test('invalid inputs never change persisted state', () async {
    final before = room.snapshot;
    await expectLater(host('POST', '/player/volume', {'volume': 101}), throwsA(failure(400, 'VALIDATION_ERROR')));
    await expectLater(add('valid-key-01', '../bad-id!!'), throwsA(failure(400, 'VALIDATION_ERROR')));
    expect(room.snapshot, before);
  });
}
