import 'dart:async';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:atfuta_remote/scanner_screen.dart';

class _CameraPlatform extends MobileScannerPlatform {
  bool permissionDenied = false;
  Completer<MobileScannerViewAttributes>? pending;
  int starts = 0;
  int stops = 0;
  @override
  Stream<BarcodeCapture?> get barcodesStream => const Stream<BarcodeCapture?>.empty();
  @override
  Stream<TorchState> get torchStateStream => const Stream<TorchState>.empty();
  @override
  Stream<double> get zoomScaleStateStream => const Stream<double>.empty();
  static const attributes = MobileScannerViewAttributes(cameraDirection: CameraFacing.back,
    currentTorchMode: TorchState.off, size: Size(640, 480), numberOfCameras: 1);
  @override
  Future<MobileScannerViewAttributes> start(StartOptions options) async {
    starts++;
    if (permissionDenied) throw const MobileScannerException(errorCode: MobileScannerErrorCode.permissionDenied);
    return pending?.future ?? attributes;
  }
  @override
  Widget buildCameraView() => const SizedBox(key: Key('fake-camera-preview'));
  @override
  Future<void> stop() async { stops++; }
  @override
  Future<void> dispose() async {}
  @override
  Future<void> updateScanWindow(Rect? window) async {}
}

Widget _app() => MaterialApp(
  // Scanner 7.5 still uses legacy Material; this is the official migration bridge.
  // ignore: deprecated_member_use
  builder: (context, child) => MaterialUiCompatibilityBridge(child: child!),
  home: const ScannerScreen());

void main() {
  testWidgets('camera permission denial offers retry and app permission settings', (tester) async {
    final previous = MobileScannerPlatform.instance;
    final camera = _CameraPlatform()..permissionDenied = true;
    MobileScannerPlatform.instance = camera;
    addTearDown(() { MobileScannerPlatform.instance = previous; });
    await tester.pumpWidget(_app());
    await tester.pumpAndSettle();
    expect(find.text('Chưa được cấp quyền Camera'), findsOneWidget);
    expect(find.text('Mã chẩn đoán: permissionDenied'), findsOneWidget);
    expect(find.text('Mở quyền ứng dụng'), findsOneWidget);
    camera.permissionDenied = false;
    await tester.tap(find.text('Thử mở lại camera'));
    await tester.pumpAndSettle();
    expect(camera.starts, 2);
    expect(find.byKey(const Key('fake-camera-preview')), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
    await tester.pumpAndSettle();
  });

  testWidgets('permission-dialog lifecycle does not start a second camera session', (tester) async {
    final previous = MobileScannerPlatform.instance;
    final camera = _CameraPlatform()..pending = Completer<MobileScannerViewAttributes>();
    MobileScannerPlatform.instance = camera;
    addTearDown(() { MobileScannerPlatform.instance = previous; });
    await tester.pumpWidget(_app());
    await tester.pump();
    await tester.pump();
    expect(camera.starts, 1);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pump();
    expect(camera.starts, 1);
    final pending = camera.pending!;
    camera.pending = null;
    pending.complete(_CameraPlatform.attributes);
    await tester.pumpAndSettle();
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    await tester.pump();
    expect(camera.stops, 1);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pumpAndSettle();
    expect(camera.starts, 2);
    await tester.pumpWidget(const SizedBox());
    await tester.pumpAndSettle();
  });
}
