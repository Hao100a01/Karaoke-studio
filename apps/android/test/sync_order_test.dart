import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:atfuta_remote/models.dart';
import 'package:atfuta_remote/remote.dart';

const _connection = SavedConnection('http://192.168.1.2:3210', 'test-token', 'Lan', 'device-1', 'guest');

class _ConnectedController extends RemoteController {
  _ConnectedController(Dio api) : super(api: api);
  @override
  RemoteState build() {
    super.build();
    return const RemoteState(connection: _connection, connected: true);
  }
}

class _ControlledAdapter implements HttpClientAdapter {
  final requests = <Completer<ResponseBody>>[];
  final options = <RequestOptions>[];
  final _waiters = <int, Completer<void>>{};

  Future<void> waitForCount(int count) => requests.length >= count
    ? Future<void>.value() : (_waiters[count] ??= Completer<void>()).future;

  @override
  Future<ResponseBody> fetch(RequestOptions options, Stream<Uint8List>? requestStream,
      Future<void>? cancelFuture) {
    final response = Completer<ResponseBody>();
    requests.add(response);
    this.options.add(options);
    _waiters.remove(requests.length)?.complete();
    return response.future;
  }
  void complete(int index, Json payload) => requests[index].complete(ResponseBody.fromString(
    jsonEncode(payload), 200, headers: {Headers.contentTypeHeader: [Headers.jsonContentType]}));
  @override
  void close({bool force = false}) {}
}

Json _snapshot(int version, int revision, String role, String itemId) => {
  'stateVersion': version, 'revision': revision,
  'player': {'state': 'IDLE', 'current': null, 'positionSeconds': 0,
    'durationSeconds': 0, 'volume': 50, 'muted': false, 'commandId': '',
    'commandAction': 'NONE', 'desiredState': 'IDLE'},
  'devices': [{'id': 'device-1', 'name': 'Lan', 'deviceName': 'Android',
    'connectedAt': '', 'blocked': false, 'role': role, 'online': true}],
  'queue': [{'id': itemId, 'videoId': 'M7lc1UVf-VE', 'title': itemId,
    'channel': '', 'thumbnail': '', 'durationSeconds': 0,
    'deviceId': 'device-1', 'requestedBy': 'Lan', 'addedAt': ''}],
};

void main() {
  test('a late timeout cannot disconnect a room refreshed on resume', () async {
    final adapter = _ControlledAdapter();
    final api = Dio(BaseOptions(baseUrl: _connection.baseUrl))..httpClientAdapter = adapter;
    final container = ProviderContainer(overrides: [remoteProvider.overrideWith(() => _ConnectedController(api))]);
    addTearDown(container.dispose);
    final controller = container.read(remoteProvider.notifier);
    final old = controller.sync();
    await adapter.waitForCount(1);
    controller.resumeRoom();
    await adapter.waitForCount(2);
    adapter.complete(1, _snapshot(3, 2, 'admin', 'new'));
    await Future<void>.delayed(Duration.zero);
    adapter.requests.first.completeError(DioException(requestOptions: adapter.options.first,
      type: DioExceptionType.receiveTimeout));
    await old;
    expect(container.read(remoteProvider).error, isNull);
    expect(container.read(remoteProvider).canControl, isTrue);
    final lost = controller.sync();
    await adapter.waitForCount(3);
    adapter.requests.last.completeError(DioException(requestOptions: adapter.options.last,
      type: DioExceptionType.connectionError));
    await lost;
    expect(container.read(remoteProvider).connected, isFalse);
    final retry = controller.sync();
    await adapter.waitForCount(4);
    adapter.complete(3, _snapshot(3, 2, 'admin', 'new'));
    await retry;
    expect(container.read(remoteProvider).canControl, isTrue);
  });
  test('insert next sends selected queue ID with revision, then synchronizes host state', () async {
    final adapter = _ControlledAdapter();
    final api = Dio(BaseOptions(baseUrl: _connection.baseUrl))..httpClientAdapter = adapter;
    final container = ProviderContainer(overrides: [remoteProvider.overrideWith(() => _ConnectedController(api))]);
    addTearDown(container.dispose);
    final controller = container.read(remoteProvider.notifier);
    final initial = controller.sync();
    await adapter.waitForCount(1); adapter.complete(0, _snapshot(1, 7, 'admin', 'queue-target')); await initial;
    final inserted = controller.insertNext(container.read(remoteProvider).snapshot.queue.single);
    await adapter.waitForCount(2);
    expect(adapter.options[1].path, '/queue/queue-target/priority');
    expect(adapter.options[1].method, 'POST');
    expect((adapter.options[1].data as Json)['revision'], 7);
    expect((adapter.options[1].data as Json)['idempotencyKey'], isNotEmpty);
    adapter.complete(1, {'ok': true});
    await adapter.waitForCount(3); adapter.complete(2, _snapshot(2, 8, 'admin', 'queue-target'));
    await inserted;
    expect(container.read(remoteProvider).snapshot.revision, 8);
  });

  test('guest cannot send priority requests even with a saved role', () {
    final adapter = _ControlledAdapter();
    final api = Dio(BaseOptions(baseUrl: _connection.baseUrl))..httpClientAdapter = adapter;
    final container = ProviderContainer(overrides: [remoteProvider.overrideWith(() => _ConnectedController(api))]);
    addTearDown(container.dispose);
    expect(() => container.read(remoteProvider.notifier).insertNext(
      const QueueItem('queue-target', Song(videoId: 'M7lc1UVf-VE', title: 'Bài'), 'device-1', 'Lan')), throwsStateError);
    expect(adapter.requests, isEmpty);
  });

  test('late HTTP state cannot restore old queue or regrant a revoked role', () async {
    final adapter = _ControlledAdapter();
    final api = Dio(BaseOptions(baseUrl: _connection.baseUrl))..httpClientAdapter = adapter;
    final container = ProviderContainer(overrides: [
      remoteProvider.overrideWith(() => _ConnectedController(api)),
    ]);
    addTearDown(container.dispose);
    final controller = container.read(remoteProvider.notifier);
    final older = controller.sync();
    final newer = controller.sync();
    await adapter.waitForCount(2);
    adapter.complete(1, _snapshot(21, 7, 'guest', 'new-item'));
    await newer;
    adapter.complete(0, _snapshot(20, 7, 'admin', 'old-item'));
    await older;
    final state = container.read(remoteProvider);
    expect(state.snapshot.stateVersion, 21);
    expect(state.snapshot.queue.single.id, 'new-item');
    expect(state.currentRole, 'guest');
    expect(state.canControl, isFalse);

    final lowerRevision = controller.sync();
    await adapter.waitForCount(3);
    adapter.complete(2, _snapshot(22, 6, 'admin', 'older-revision-item'));
    await lowerRevision;
    expect(container.read(remoteProvider).snapshot.queue.single.id, 'new-item');
    expect(container.read(remoteProvider).currentRole, 'guest');
  });

  test('pending state from a disposed controller cannot mutate a replacement connection', () async {
    final adapter = _ControlledAdapter();
    final container = ProviderContainer(overrides: [remoteProvider.overrideWith(() {
      final api = Dio(BaseOptions(baseUrl: _connection.baseUrl))..httpClientAdapter = adapter;
      return _ConnectedController(api);
    })]);
    addTearDown(container.dispose);
    final pending = container.read(remoteProvider.notifier).sync();
    await adapter.waitForCount(1);
    container.invalidate(remoteProvider);
    final replacement = container.read(remoteProvider);
    adapter.complete(0, _snapshot(30, 8, 'admin', 'old-connection-item'));
    await pending;
    expect(container.read(remoteProvider), same(replacement));
    expect(container.read(remoteProvider).snapshot.queue, isEmpty);
    expect(container.read(remoteProvider).canControl, isFalse);
  });
}
