import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:atfuta_remote/models.dart';
import 'package:atfuta_remote/remote.dart';
import 'package:atfuta_remote/host/host_room.dart';
import 'host_room_test.dart' show MemoryHostStore;

class RoomAdapter implements HttpClientAdapter {
  RoomAdapter(this.room);
  final HostRoom room;
  int stateRequests = 0;
  bool offline = false;
  @override
  Future<ResponseBody> fetch(RequestOptions options, Stream<Uint8List>? body, Future<void>? cancelFuture) async {
    if (options.path == '/state') stateRequests++;
    if (offline) throw DioException(requestOptions: options, type: DioExceptionType.connectionError);
    final token = (options.headers['Authorization'] as String? ?? '').replaceFirst('Bearer ', '');
    final data = await room.handle(options.method, options.path, token, options.data is Json ? options.data as Json : {});
    return ResponseBody.fromString(jsonEncode(data), 200, headers: {Headers.contentTypeHeader: [Headers.jsonContentType]});
  }
  @override
  void close({bool force = false}) {}
}

class TvRemote extends RemoteController {
  TvRemote(RoomAdapter adapter) : super(apiFactory: (url) => Dio(BaseOptions(baseUrl: url))..httpClientAdapter = adapter);
  void connect(SavedConnection connection) => activateConnection(connection);
}

void main() {
  test('restoring while TV is offline redetects polling transport when TV returns', () async {
    final room = HostRoom(MemoryHostStore()); await room.open(); addTearDown(room.close);
    final pairing = await room.handle('POST', '/auth/pairing', room.hostToken, {});
    final paired = await room.handle('POST', '/auth/pair', '', {'pairingToken': pairing['joinCode'], 'name': 'Phone'});
    final adapter = RoomAdapter(room)..offline = true;
    final controller = TvRemote(adapter);
    final container = ProviderContainer(overrides: [remoteProvider.overrideWith(() => controller)]);
    addTearDown(container.dispose); container.read(remoteProvider);
    final connected = Completer<void>();
    container.listen(remoteProvider, (_, state) { if (state.connected && !connected.isCompleted) connected.complete(); });
    controller.connect(SavedConnection('http://192.168.1.2:3210', paired['token'] as String, 'Phone', paired['device']['id'] as String, 'admin'));
    await Future<void>.delayed(const Duration(milliseconds: 50));
    expect(container.read(remoteProvider).connected, isFalse);
    adapter.offline = false;
    await connected.future.timeout(const Duration(seconds: 4));
    expect(container.read(remoteProvider).canControl, isTrue);
    await controller.disconnect();
  });
  test('phone selects polling TV transport, controls/inserts, reconnects and cancels timer on leave', () async {
    final room = HostRoom(MemoryHostStore()); await room.open(); addTearDown(room.close);
    final pairing = await room.handle('POST', '/auth/pairing', room.hostToken, {});
    final paired = await room.handle('POST', '/auth/pair', '', {'pairingToken': pairing['joinCode'], 'name': 'Phone'});
    final adapter = RoomAdapter(room); final controller = TvRemote(adapter);
    final container = ProviderContainer(overrides: [remoteProvider.overrideWith(() => controller)]);
    addTearDown(container.dispose); container.read(remoteProvider);
    final connected = Completer<void>();
    container.listen(remoteProvider, (_, state) { if (state.connected && !connected.isCompleted) connected.complete(); });
    controller.connect(SavedConnection('http://192.168.1.2:3210', paired['token'] as String, 'Phone', paired['device']['id'] as String, 'admin'));
    await connected.future.timeout(const Duration(seconds: 3));
    expect(container.read(remoteProvider).canControl, isTrue);
    await controller.add(const Song(videoId: '2-k2ziSu9b8', title: 'First'));
    await controller.add(const Song(videoId: 'abcdefghijk', title: 'Second'));
    final second = container.read(remoteProvider).snapshot.queue.last;
    await controller.insertNext(second); await controller.control('play');
    expect(room.snapshot['player']['current']['title'], 'Second');
    adapter.offline = true; await controller.sync(); expect(container.read(remoteProvider).connected, isFalse);
    adapter.offline = false; await controller.sync(); expect(container.read(remoteProvider).connected, isTrue);
    final count = adapter.stateRequests;
    await Future<void>.delayed(const Duration(milliseconds: 1100)); expect(adapter.stateRequests, greaterThan(count));
    await controller.disconnect(); final stopped = adapter.stateRequests;
    await Future<void>.delayed(const Duration(milliseconds: 1100)); expect(adapter.stateRequests, stopped);
  });
}
