import 'dart:io';
import 'dart:ui' as ui;
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:atfuta_remote/main.dart';
import 'package:atfuta_remote/models.dart';
import 'package:atfuta_remote/remote.dart';

class FakeRemote extends RemoteController {
  final bool admin;
  FakeRemote({this.admin = true});
  final actions = <String>[];
  @override
  RemoteState build() => RemoteState(connected: true,
    connection: const SavedConnection('http://10.0.0.2:3210', 'test-only', 'Cuong', 'device-1', 'guest'),
    snapshot: RoomSnapshot.fromJson({
      'revision': 1, 'devices': [ {'id':'device-1','name':'Cuong','deviceName':'Android','connectedAt':'now','blocked':false,'role':admin ? 'admin' : 'guest','online':true} ],
      'player': {'state':'PLAYING','current':null,'positionSeconds':4,'durationSeconds':100,'volume':50,'muted':false,'commandId':'cmd','commandAction':'PLAY','desiredState':'PLAYING'},
      'queue': [for (final id in ['queue-1','queue-2']) {'id':id,'videoId':'M7lc1UVf-VE','title':'Một bài karaoke có tên rất dài để kiểm tra bố cục trên điện thoại nhỏ','deviceId':'device-1','requestedBy':'Cuong','channel':'YouTube','thumbnail':'','durationSeconds':100,'addedAt':'now'}],
    }));
  @override
  Future<void> restore() async {}
  @override
  Future<void> control(String action, [Json body = const {}]) async { actions.add(action); }
  @override
  Future<void> insertNext(QueueItem item) async { actions.add('insert:${item.id}'); }
}

Future<void> mount(WidgetTester tester, FakeRemote remote, Size size) async {
  tester.view.physicalSize = size;
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);
  await tester.pumpWidget(ProviderScope(overrides: [remoteProvider.overrideWith(() => remote)],
    child: const RepaintBoundary(key: ValueKey('capture'), child: AtfutaApp())));
  await tester.pumpAndSettle();
}

Future<void> capture(WidgetTester tester, String name) async {
  await tester.runAsync(() async {
  final boundary = tester.renderObject<RenderRepaintBoundary>(find.byKey(const ValueKey('capture')));
  final picture = await boundary.toImage();
  final data = await picture.toByteData(format: ui.ImageByteFormat.png);
  await Directory('.artifacts').create(recursive: true);
  await File('.artifacts/$name.png').writeAsBytes(data!.buffer.asUint8List());
  picture.dispose();
  });
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    final sdk = Platform.environment['FLUTTER_ROOT'] ?? '../../.local-tools/flutter';
    for (final font in [('Roboto', 'roboto-regular.ttf'), ('MaterialIcons', 'materialicons-regular.otf')]) {
      final file = File('$sdk/bin/cache/artifacts/material_fonts/${font.$2}');
      if (await file.exists()) {
        final loader = FontLoader(font.$1)..addFont(Future.value(ByteData.sublistView(await file.readAsBytes())));
        await loader.load();
      }
    }
  });
  for (final size in [const Size(800,1280),const Size(1280,800),const Size(600,960)]) {
    testWidgets('tablet controls $size', (tester) async {
      final remote = FakeRemote();
      await mount(tester,remote,size);
      await capture(tester,'tablet-${size.width.toInt()}');
      for (final label in ['Phát lại','Tạm dừng','Bài tiếp','Dừng']) {
        final button = find.widgetWithText(FilledButton,label);
        expect(tester.getSize(button).height,greaterThanOrEqualTo(96));
        await tester.tap(button);
        await tester.pumpAndSettle();
      }
      expect(remote.actions,['replay','pause','next','stop']);
      await tester.tap(find.text('Tìm bài hát'));
      await tester.pumpAndSettle();
      expect(find.byType(SearchScreen),findsOneWidget);
      final width = size.width.toInt();
      await capture(tester,'search-$width');
      await tester.enterText(find.byType(TextField),'sóng gió');
      await tester.pumpAndSettle();
      expect(tester.widget<FilledButton>(find.widgetWithText(FilledButton,'Tìm kiếm')).onPressed,isNotNull);
      tester.view.viewInsets = const FakeViewPadding(bottom: 300);
      addTearDown(tester.view.resetViewInsets);
      await tester.pumpAndSettle();
      expect(find.text('Tìm kiếm').hitTestable(), findsOneWidget);
      tester.view.resetViewInsets();
      await tester.enterText(find.byType(TextField),'https://youtu.be/M7lc1UVf-VE');
      await tester.pumpAndSettle();
      expect(find.text('Thêm bài'), findsOneWidget);
      await tester.tap(find.text('Hàng chờ'));
      await tester.pumpAndSettle();
      await capture(tester,'waiting-$width');
      await tester.tap(find.text('Bài của tôi (2)'));
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.text('Chèn bài'));
      await tester.tap(find.text('Chèn bài'));
      await tester.pumpAndSettle();
      expect(remote.actions.last,'insert:queue-2');
      expect(find.text('Bài tiếp'),findsOneWidget);
      expect(tester.takeException(),isNull);
    });
  }
  testWidgets('controls stay above four-tab navigation across screens and insert uses selected queue identity', (tester) async {
    final remote = FakeRemote();
    await mount(tester, remote, const Size(375, 667));
    expect(find.text('Điều khiển'), findsNothing);
    expect(find.byTooltip('Bài trước'), findsNothing);
    final controlsY = tester.getTopLeft(find.byTooltip('Tạm dừng')).dy;
    expect(controlsY, lessThan(tester.getTopLeft(find.byType(NavigationBar)).dy));
    await tester.tap(find.byTooltip('Tạm dừng')); await tester.pumpAndSettle();
    expect(remote.actions, contains('pause'));
    await capture(tester, 'controls-portrait');
    await tester.tap(find.text('Hàng chờ')); await tester.pumpAndSettle();
    expect(tester.getTopLeft(find.byTooltip('Tạm dừng')).dy, controlsY);
    await tester.tap(find.text('Chèn bài').last); await tester.pumpAndSettle();
    expect(remote.actions, contains('insert:queue-2'));
    await capture(tester, 'queue-portrait');
    await tester.tap(find.text('Cá nhân')); await tester.pumpAndSettle();
    expect(find.byTooltip('Tạm dừng'), findsOneWidget);
    await tester.tap(find.text('Tìm bài')); await tester.pumpAndSettle();
    await tester.showKeyboard(find.byType(TextField).first);
    tester.view.viewInsets = const FakeViewPadding(bottom: 220);
    addTearDown(tester.view.resetViewInsets);
    await tester.pumpAndSettle();
    expect(tester.getBottomRight(find.byType(TextField).first).dy,
      lessThan(tester.getTopLeft(find.byTooltip('Tạm dừng')).dy));
    expect(tester.takeException(), isNull);
  });

  testWidgets('landscape with large text has no overflow and guest controls are disabled', (tester) async {
    tester.platformDispatcher.textScaleFactorTestValue = 1.8;
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    final remote = FakeRemote(admin: false);
    await mount(tester, remote, const Size(667, 375));
    final pause = tester.widget<IconButton>(find.byWidgetPredicate((widget) => widget is IconButton && widget.tooltip == 'Tạm dừng'));
    expect(pause.onPressed, isNull);
    await tester.tap(find.text('Hàng chờ')); await tester.pumpAndSettle();
    final insert = tester.widget<TextButton>(find.widgetWithText(TextButton, 'Chèn bài').first);
    expect(insert.onPressed, isNull);
    await capture(tester, 'controls-landscape-large-text');
    expect(tester.takeException(), isNull);
  });
}
