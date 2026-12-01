import 'dart:io';
import 'dart:ui' as ui;
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:atfuta_remote/host/join_panel.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    final sdk = Platform.environment['FLUTTER_ROOT'] ?? '../../.local-tools/flutter';
    for (final font in [('Roboto', 'roboto-regular.ttf'), ('MaterialIcons', 'materialicons-regular.otf')]) {
      final file = File('$sdk/bin/cache/artifacts/material_fonts/${font.$2}');
      if (await file.exists()) {
        await (FontLoader(font.$1)..addFont(Future.value(ByteData.sublistView(await file.readAsBytes())))).load();
      }
    }
  });
  testWidgets('TV pairing panel fits 720p/1080p and remote focus activates labelled controls', (tester) async {
    final actions = <String>[];
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize); addTearDown(tester.view.resetDevicePixelRatio);
    for (final size in [const Size(1280, 720), const Size(1920, 1080)]) {
      tester.view.physicalSize = size;
      await tester.pumpWidget(MaterialApp(
        // ignore: deprecated_member_use
        builder: (context, child) => MaterialUiCompatibilityBridge(child: child!),
        theme: ThemeData(brightness: Brightness.dark),
        home: RepaintBoundary(key: const ValueKey('tv-capture'), child: Scaffold(
          appBar: AppBar(title: const Text('ATFUTA • Chủ phòng TV')),
          body: Column(children: [const Expanded(child: Center(child: Text('Trình phát YouTube trên TV'))),
            HostJoinPanel(addresses: const ['http://192.168.1.2:3210'], address: 'http://192.168.1.2:3210',
              pairing: const {'joinCode': '123456', 'pairingToken': 'test-only-qr-token-not-a-live-room'}, devices: 2, queueLength: 3,
              onAddress: (_) {}, onNewCode: () => actions.add('code'), onPlay: () => actions.add('play'), onNext: () => actions.add('next')),
          ])))));
      await tester.pumpAndSettle(); expect(tester.takeException(), isNull);
      expect(find.text('Mã phòng: 123456'), findsOneWidget);
      final context = tester.element(find.text('Tạo mã mới'));
      Focus.of(context).requestFocus(); await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.enter); await tester.pump();
      expect(actions, contains('code'));
      // Independently verify each visible action remains usable by touch too.
      await tester.tap(find.text('Phát')); await tester.tap(find.text('Bài tiếp theo'));
      expect(actions, containsAll(['play', 'next']));
      await tester.pumpAndSettle();
      await tester.runAsync(() async {
        final boundary = tester.renderObject<RenderRepaintBoundary>(find.byKey(const ValueKey('tv-capture')));
        final image = await boundary.toImage(); final data = await image.toByteData(format: ui.ImageByteFormat.png);
        await Directory('.artifacts').create(recursive: true);
        await File('.artifacts/tv-host-${size.width.toInt()}.png').writeAsBytes(data!.buffer.asUint8List()); image.dispose();
      });
    }
  });
}
