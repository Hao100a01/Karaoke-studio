import 'dart:async';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'models.dart';

class ScannerScreen extends StatefulWidget {
  const ScannerScreen({super.key});
  @override
  State<ScannerScreen> createState() => _ScannerScreenState();
}

class _ScannerScreenState extends State<ScannerScreen> with WidgetsBindingObserver {
  final _camera = MobileScannerController(autoStart: false,
    formats: const [BarcodeFormat.qrCode], detectionSpeed: DetectionSpeed.noDuplicates);
  static const _permissions = MethodChannel('studio.atfuta/camera');
  bool _starting = false;
  bool _done = false;
  bool _closed = false;
  bool _returningFromSettings = false;
  Future<void>? _stopOperation;
  String? _message;
  String? _startFailure;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    WidgetsBinding.instance.addPostFrameCallback((_) { unawaited(_start()); });
  }

  Future<void> _start() async {
    if (!mounted || _closed || _done || _starting || _camera.value.isRunning) return;
    setState(() { _starting = true; _startFailure = null; _message = null; });
    try {
      await WidgetsBinding.instance.endOfFrame;
      await _stopOperation;
      if (_closed || _done) return;
      await _camera.start();
    } on MobileScannerException catch (error) {
      if (mounted) setState(() => _startFailure = 'Camera chưa khởi tạo được. [${error.errorCode.name}]');
    } on MissingPluginException {
      if (mounted) setState(() => _startFailure = 'APK thiếu plugin camera. Hãy cài lại ATFUTA Remote 0.2. [CAMERA_PLUGIN_MISSING]');
    } catch (_) {
      if (mounted) setState(() => _startFailure = 'Không khởi tạo được camera. Thử lại hoặc nhập mã phòng. [CAMERA_START]');
    } finally {
      if (mounted) setState(() => _starting = false);
    }
  }

  Future<void> _stop() {
    if (_starting || !_camera.value.hasCameraPermission) return Future<void>.value();
    return _stopOperation ??= _camera.stop().catchError((Object _) {}).whenComplete(() => _stopOperation = null);
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // The runtime permission dialog changes lifecycle while start() is pending.
    // Do not stop or start a second camera session during that request.
    if (_closed || _done || _starting) return;
    if (state == AppLifecycleState.resumed) {
      final retryPermission = _returningFromSettings;
      _returningFromSettings = false;
      if (_camera.value.hasCameraPermission || retryPermission) unawaited(_start());
    } else if (state == AppLifecycleState.inactive || state == AppLifecycleState.paused ||
        state == AppLifecycleState.hidden) {
      unawaited(_stop());
    }
  }

  Future<void> _settings() async {
    _returningFromSettings = true;
    try { await _permissions.invokeMethod<void>('openSettings'); }
    on MissingPluginException {
      if (mounted) setState(() => _message = 'Mở Cài đặt Android → Ứng dụng → ATFUTA Remote → Quyền → Camera.');
    } on PlatformException {
      if (mounted) setState(() => _message = 'Hãy cấp quyền Camera trong phần Cài đặt ứng dụng của Android.');
    }
  }

  void _detected(BarcodeCapture capture) {
    if (_done || _closed) return;
    for (final barcode in capture.barcodes) {
      final raw = barcode.rawValue;
      if (raw == null) continue;
      try { PairingPayload.parse(raw); }
      on FormatException {
        setState(() => _message = 'Mã QR này không phải mã tham gia ATFUTA. Hãy quét QR mới trên máy tính.');
        continue;
      }
      _done = true;
      unawaited(_finish(raw));
      return;
    }
  }

  Future<void> _finish(String raw) async {
    await _stop();
    if (mounted) Navigator.of(context).pop(raw);
  }

  Widget _cameraError(BuildContext context, MobileScannerException error) {
    final denied = error.errorCode == MobileScannerErrorCode.permissionDenied;
    final unsupported = error.errorCode == MobileScannerErrorCode.unsupported;
    return Center(child: SingleChildScrollView(padding: const EdgeInsets.all(24), child: Column(
      mainAxisSize: MainAxisSize.min, children: [
        const Icon(Icons.camera_alt_outlined, size: 48), const SizedBox(height: 16),
        Text(denied ? 'Chưa được cấp quyền Camera' : unsupported ? 'Không tìm thấy camera phù hợp' : 'Camera chưa mở được',
          style: Theme.of(context).textTheme.titleLarge, textAlign: TextAlign.center),
        const SizedBox(height: 12),
        Text(denied ? 'Cho phép Camera để quét QR. Nếu đã từ chối, mở Quyền ứng dụng và bật Camera.' :
          'Đóng ứng dụng khác đang dùng camera, rồi thử lại. Bạn vẫn có thể nhập mã phòng 6 số.', textAlign: TextAlign.center),
        const SizedBox(height: 8), Text('Mã chẩn đoán: ${error.errorCode.name}'),
        const SizedBox(height: 20),
        FilledButton.icon(onPressed: _starting ? null : _start,
          icon: const Icon(Icons.refresh), label: const Text('Thử mở lại camera')),
        TextButton(onPressed: _settings, child: const Text('Mở quyền ứng dụng')),
        TextButton(onPressed: () => Navigator.of(context).pop(), child: const Text('Nhập mã phòng thay thế')),
      ])));
  }

  @override
  void dispose() {
    _closed = true;
    WidgetsBinding.instance.removeObserver(this);
    unawaited(_camera.dispose().catchError((Object _) {}));
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Quét QR tham gia phòng')),
    body: SafeArea(child: Column(children: [
      const Padding(padding: EdgeInsets.all(16), child: Text('Hướng camera vào mã QR mới trên máy tính ATFUTA.')),
      if (_message != null) Padding(padding: const EdgeInsets.all(12),
        child: Semantics(liveRegion: true, child: Text(_message!))),
      Expanded(child: _startFailure != null ? Center(child: Padding(padding: const EdgeInsets.all(24),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Text(_startFailure!), const SizedBox(height: 16),
          FilledButton(onPressed: _starting ? null : _start, child: const Text('Thử mở lại camera')),
          TextButton(onPressed: () => Navigator.of(context).pop(), child: const Text('Nhập mã phòng thay thế')),
        ]))) : MobileScanner(controller: _camera, useAppLifecycleState: false,
          onDetect: _detected, errorBuilder: _cameraError,
          placeholderBuilder: (_) => const Center(child: Column(mainAxisSize: MainAxisSize.min,
            children: [CircularProgressIndicator(), SizedBox(height: 16), Text('Đang mở camera và xin quyền…')])))),
    ])),
  );
}
