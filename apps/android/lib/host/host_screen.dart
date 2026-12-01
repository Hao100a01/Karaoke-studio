import 'dart:async';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';
import '../models.dart';
import 'host_room.dart';
import 'host_server.dart';
import 'host_store.dart';
import 'join_panel.dart';

class TvHostScreen extends StatefulWidget {
  const TvHostScreen({super.key});
  @override
  State<TvHostScreen> createState() => _TvHostScreenState();
}

class _TvHostScreenState extends State<TvHostScreen> with WidgetsBindingObserver {
  static const _native = MethodChannel('studio.atfuta/host');
  TvHostServer? _server;
  WebViewController? _web;
  Timer? _timer;
  List<String> _addresses = [];
  String? _address, _error;
  Json? _pairing;
  int _devices = 0, _queueLength = 0;
  bool _pairBusy = false, _closing = false, _fullscreen = false;
  @override
  void initState() {
    super.initState(); WidgetsBinding.instance.addObserver(this); unawaited(_start());
  }
  Future<void> _start() async {
    TvHostServer? server;
    try {
      final store = await SqliteHostStore.open();
      final room = HostRoom(store); await room.open();
      server = TvHostServer(room,
        html: await rootBundle.loadString('assets/host-player.html'),
        script: await rootBundle.loadString('assets/host-player.js'),
        css: await rootBundle.loadString('assets/host-player.css'));
      _server = server;
      await server.start();
      if (!mounted) { await server.close(); return; }
      final addresses = await server.addresses();
      await _native.invokeMethod<void>('keepScreenOn', true);
      final web = WebViewController();
      await web.setJavaScriptMode(JavaScriptMode.unrestricted);
      final platform = web.platform;
      // Opening Host mode explicitly enables playback commanded by paired phones.
      // YouTube may still request its own gesture; the page keeps a visible button.
      if (platform is AndroidWebViewController) await platform.setMediaPlaybackRequiresUserGesture(false);
      await web.setNavigationDelegate(NavigationDelegate(onNavigationRequest: (request) {
        if (!request.isMainFrame) return NavigationDecision.navigate;
        return request.url == '${server!.localUrl}/player' || request.url == 'about:blank'
          ? NavigationDecision.navigate : NavigationDecision.prevent;
      }, onWebResourceError: (error) {
        if (error.isForMainFrame == true && mounted) setState(() => _error = 'Player chưa tải được. Kiểm tra WebView và Internet của TV Box.');
      }));
      await web.loadRequest(Uri.parse('${server.localUrl}/player'));
      if (!mounted) return;
      setState(() { _addresses = addresses; _address = addresses.firstOrNull; _web = web; });
      await _newPairing();
      _timer = Timer.periodic(const Duration(seconds: 2), (_) => unawaited(_refresh()));
    } catch (_) {
      await server?.close(); _server = null;
      if (mounted) setState(() => _error = 'Không mở được phòng trên thiết bị này. Kiểm tra WebView, quyền mạng và cổng 3210; đóng rồi mở lại chế độ chủ phòng.');
    }
  }
  Future<void> _newPairing() async {
    final server = _server;
    if (server == null || _pairBusy || _closing) return;
    _pairBusy = true;
    try {
      final pairing = await server.room.handle('POST', '/auth/pairing', server.room.hostToken, {});
      if (mounted) setState(() => _pairing = pairing);
    } catch (_) { if (mounted) setState(() => _error = 'Chưa tạo được mã tham gia. Hãy thử lại.'); }
    finally { _pairBusy = false; }
  }
  Future<void> _refresh() async {
    final server = _server;
    if (server == null || !mounted || _closing) return;
    final state = server.room.snapshot;
    final devices = (state['devices'] as List).length;
    final expired = (_pairing?['expiresAt'] as int? ?? 0) <= DateTime.now().millisecondsSinceEpoch + 10000;
    if (devices != _devices || expired) await _newPairing();
    if (mounted) setState(() { _devices = devices; _queueLength = (state['queue'] as List).length; });
  }
  Future<void> _command(String action) async {
    final server = _server;
    if (server == null) return;
    try { await server.room.handle('POST', '/player/$action', server.room.hostToken, {}); }
    catch (_) { if (mounted) setState(() => _error = 'Chưa thực hiện được lệnh phát.'); }
  }
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused) unawaited(_command('pause'));
  }
  Future<void> _leave() async {
    final confirmed = await showDialog<bool>(context: context, builder: (context) => AlertDialog(
      title: const Text('Đóng phòng trên TV?'), content: const Text('Nhạc sẽ dừng và điện thoại sẽ mất kết nối. Hàng chờ được giữ lại trên thiết bị.'),
      actions: [TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Giữ phòng')),
        FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Đóng phòng'))]));
    if (confirmed == true && mounted) {
      _closing = true; _timer?.cancel();
      await _web?.loadRequest(Uri.parse('about:blank'));
      await _server?.close(); _server = null;
      if (mounted) Navigator.pop(context);
    }
  }
  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this); _timer?.cancel();
    unawaited(_native.invokeMethod<void>('keepScreenOn', false).catchError((_) {}));
    unawaited(_server?.close() ?? Future<void>.value()); super.dispose();
  }
  @override
  Widget build(BuildContext context) => PopScope(canPop: false,
    onPopInvokedWithResult: (didPop, _) { if (!didPop) unawaited(_leave()); },
    child: Scaffold(appBar: AppBar(title: const Text('ATFUTA • Chủ phòng TV'), leading: IconButton(
      tooltip: 'Đóng phòng', onPressed: _leave, icon: const Icon(Icons.close)), actions: [
      TextButton(onPressed: () => setState(() => _fullscreen = !_fullscreen), child: Text(_fullscreen ? 'Hiện mã phòng' : 'Ẩn mã phòng'))]),
      body: SafeArea(child: Column(children: [
        if (_error != null) Padding(padding: const EdgeInsets.all(12), child: Text(_error!, semanticsLabel: _error)),
        Expanded(child: _web == null ? Center(child: _error == null ? const CircularProgressIndicator() : const Text('Đóng phòng rồi thử mở lại.')) : WebViewWidget(controller: _web!)),
        if (!_fullscreen) HostJoinPanel(addresses: _addresses, address: _address, pairing: _pairing,
          devices: _devices, queueLength: _queueLength, onAddress: (a) => setState(() => _address = a),
          onNewCode: _newPairing, onPlay: () => _command('play'), onNext: () => _command('next')),
      ]))));
}
