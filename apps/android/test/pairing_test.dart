import 'dart:async';
import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:atfuta_remote/models.dart';
import 'package:atfuta_remote/remote.dart';
import 'package:atfuta_remote/session_store.dart';

class _ReplyAdapter implements HttpClientAdapter {
  _ReplyAdapter(this.payload, {this.status = 200});
  final Json payload;
  final int status;
  final requests = <RequestOptions>[];
  @override
  Future<ResponseBody> fetch(RequestOptions options, Stream<Uint8List>? requestStream,
      Future<void>? cancelFuture) async {
    requests.add(options);
    return ResponseBody.fromString(jsonEncode(payload), status,
      headers: {Headers.contentTypeHeader: [Headers.jsonContentType]});
  }
  @override
  void close({bool force = false}) {}
}

class _FailingStore implements SessionStore {
  int writes = 0;
  @override
  Future<String?> read() async => null;
  @override
  Future<void> write(String value) async { writes++; throw MissingPluginException('missing native store'); }
  @override
  Future<void> clear() async {}
}

class _PairController extends RemoteController {
  _PairController(Dio Function(String) factory, SessionStore store)
    : super(apiFactory: factory, sessionStore: store);
  @override
  void activateConnection(SavedConnection connection, {String? notice}) {
    // Transport activation is outside this pairing/storage regression test.
    state = RemoteState(connection: connection, notice: notice);
  }
}

void main() {
  test('successful pair survives missing secure-storage plugin with memory-only session', () async {
    final adapter = _ReplyAdapter({'token': 'session-token-for-tests-only',
      'device': {'id': 'phone-test', 'role': 'guest'}});
    final store = _FailingStore();
    final container = ProviderContainer(overrides: [remoteProvider.overrideWith(() =>
      _PairController((url) => Dio(BaseOptions(baseUrl: url))..httpClientAdapter = adapter, store))]);
    addTearDown(container.dispose);
    await container.read(remoteProvider.notifier).pair('10.0.4.253', '123 456', 'Lan');
    final state = container.read(remoteProvider);
    expect(state.connection?.baseUrl, 'http://10.0.4.253:3210');
    expect(state.connection?.deviceId, 'phone-test');
    expect(state.notice, contains('STORAGE_PLUGIN_MISSING'));
    expect(state.error, isNull);
    expect(state.busy, isFalse);
    expect(store.writes, 1);
    expect(adapter.requests, hasLength(1));
    expect((adapter.requests.single.data as Json)['pairingToken'], '123456');
  });

  test('malformed pair response is classified separately from storage failure', () async {
    final adapter = _ReplyAdapter({'token': 42, 'device': 'incompatible'});
    final store = _FailingStore();
    final container = ProviderContainer(overrides: [remoteProvider.overrideWith(() =>
      _PairController((url) => Dio(BaseOptions(baseUrl: url))..httpClientAdapter = adapter, store))]);
    addTearDown(container.dispose);
    await expectLater(container.read(remoteProvider.notifier).pair('10.0.4.253', '123456', 'Lan'), throwsFormatException);
    expect(container.read(remoteProvider).error, contains('PAIR_RESPONSE'));
    expect(container.read(remoteProvider).busy, isFalse);
    expect(store.writes, 0);
  });

  test('used pairing code retains actionable safe server code', () async {
    final adapter = _ReplyAdapter({'code': 'PAIRING_USED'}, status: 401);
    final container = ProviderContainer(overrides: [remoteProvider.overrideWith(() =>
      _PairController((url) => Dio(BaseOptions(baseUrl: url))..httpClientAdapter = adapter, _FailingStore()))]);
    addTearDown(container.dispose);
    await expectLater(container.read(remoteProvider.notifier).pair('10.0.4.253', '123456', 'Lan'), throwsA(isA<DioException>()));
    expect(container.read(remoteProvider).error, contains('PAIRING_USED'));
    expect(container.read(remoteProvider).error, isNot(contains('123456')));
  });

  test('health check verifies public ATFUTA service at the normalized default port', () async {
    final adapter = _ReplyAdapter({'status': 'ok', 'service': 'atfuta-karaoke-host'});
    final container = ProviderContainer(overrides: [remoteProvider.overrideWith(() =>
      _PairController((url) => Dio(BaseOptions(baseUrl: url))..httpClientAdapter = adapter, _FailingStore()))]);
    addTearDown(container.dispose);
    final message = await container.read(remoteProvider.notifier).checkHost('10.0.4.253');
    expect(message, contains('Đã liên lạc'));
    expect(adapter.requests.single.uri.toString(), 'http://10.0.4.253:3210/api/v1/health');
    expect(adapter.requests.single.headers.containsKey('Authorization'), isFalse);
  });
}
