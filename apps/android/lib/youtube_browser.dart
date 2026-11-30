import 'dart:async';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';
import 'models.dart';
import 'remote.dart';
import 'video_selection.dart';
import 'webview_compatibility.dart';

class YoutubeBrowserScreen extends ConsumerStatefulWidget {
  const YoutubeBrowserScreen({super.key, required this.query});
  final String query;
  @override
  ConsumerState<YoutubeBrowserScreen> createState() => _YoutubeBrowserScreenState();
}

class _YoutubeBrowserScreenState extends ConsumerState<YoutubeBrowserScreen> {
  static const _native = MethodChannel('studio.atfuta/webview');
  late final WebViewController _web;
  late final VideoSelectionController _selection;
  late final TextEditingController _query;
  bool _ready = false;
  bool _closed = false;
  int _progress = 0;
  String? _failure;
  String? _pageMessage;
  String? _selectingId;

  @override
  void initState() {
    super.initState();
    _query = TextEditingController(text: widget.query);
    _selection = VideoSelectionController(
      loadVideo: (id) => ref.read(remoteProvider.notifier).video(id),
      addVideo: (song) => ref.read(remoteProvider.notifier).add(song),
    );
    unawaited(_initialize());
  }

  Future<void> _initialize() async {
    try {
      _web = WebViewController();
      await _web.setJavaScriptMode(JavaScriptMode.unrestricted);
      final platform = _web.platform;
      if (platform is! AndroidWebViewController) {
        throw PlatformException(code: 'UNSUPPORTED_PLATFORM');
      }
      await platform.setMediaPlaybackRequiresUserGesture(true);
      final muted = await optionalWebViewMute(() => _native.invokeMethod<bool>(
        'muteBeforeNavigation', platform.webViewIdentifier));
      if (!muted) _pageMessage = 'Chế độ tương thích WebView: chạm bài để chọn, ứng dụng sẽ đóng trang video và thêm vào hàng chờ.';
      await _web.setNavigationDelegate(NavigationDelegate(
        onProgress: (value) { if (mounted) setState(() => _progress = value); },
        onNavigationRequest: (request) {
          if (!request.isMainFrame) return NavigationDecision.navigate;
          if (request.url == 'about:blank') return NavigationDecision.navigate;
          final id = youtubeVideoId(request.url);
          if (id != null && isYoutubeBrowserUrl(request.url)) {
            unawaited(_select(request.url));
            return NavigationDecision.prevent;
          }
          if (!isYoutubeBrowserUrl(request.url)) {
            if (mounted) setState(() => _pageMessage = 'Mục chọn bài chỉ mở trang YouTube công khai. Bạn không cần đăng nhập.');
            return NavigationDecision.prevent;
          }
          return NavigationDecision.navigate;
        },
        onUrlChange: (change) {
          final url = change.url;
          if (url != null && youtubeVideoId(url) != null && isYoutubeBrowserUrl(url)) {
            // YouTube can use history changes instead of main-frame navigation.
            unawaited(_select(url, returnToResults: true));
          }
        },
        onWebResourceError: (error) {
          if (error.isForMainFrame == true && mounted) {
            setState(() => _pageMessage = 'YouTube chưa tải được. Kiểm tra Internet của điện thoại rồi tìm lại.');
          }
        },
      ));
      if (!mounted || _closed) return;
      setState(() => _ready = true);
      await _web.loadRequest(youtubeSearchUri(_query.text));
    } on PlatformException catch (error) {
      if (mounted) setState(() => _failure = 'Chưa mở được trình duyệt chọn bài. Hãy thử mở lại hoặc cập nhật Android System WebView. [${error.code}]');
    } catch (_) {
      if (mounted) setState(() => _failure = 'Trình duyệt chưa sẵn sàng. Hãy mở lại hoặc cập nhật Android System WebView. [WEBVIEW_INIT]');
    }
  }

  Future<void> _select(String url, {bool returnToResults = false}) async {
    final id = youtubeVideoId(url);
    if (id == null || _selectingId != null || _closed) return;
    _selectingId = id;
    try {
      // Stop SPA video pages too, without depending on the optional mute API.
      if (returnToResults && _ready && !_closed) await _web.loadRequest(Uri.parse('about:blank'));
      final accepted = await _selection.selectAndAdd(url);
      if (mounted && accepted) _finish();
      else if (mounted && returnToResults) await _web.loadRequest(youtubeSearchUri(_query.text));
    }
    catch (_) { if (mounted) setState(() => _pageMessage = 'Chưa chọn được bài. Hãy tìm lại và thử thêm lần nữa.'); }
    finally { if (_selectingId == id) _selectingId = null; }
  }

  Future<void> _search() async {
    if (!_ready || _query.text.trim().isEmpty) return;
    setState(() => _pageMessage = null);
    await _web.loadRequest(youtubeSearchUri(_query.text));
  }

  Future<void> _add() async {
    final accepted = await _selection.addSelected();
    if (mounted && accepted) _finish();
  }

  void _finish() {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Đã thêm bài vào hàng chờ.')));
      Navigator.of(context).pop();
  }

  @override
  void dispose() {
    _closed = true;
    _selection.dispose(); _query.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final connected = ref.watch(remoteProvider).connected;
    return Scaffold(appBar: AppBar(title: const Text('YouTube • Chọn bài')),
      body: SafeArea(child: Column(children: [
        Padding(padding: const EdgeInsets.all(12), child: TextField(controller: _query,
          maxLength: 150, onSubmitted: (_) => _search(), decoration: InputDecoration(
            labelText: 'Tìm bài karaoke trên YouTube', suffixIcon: IconButton(
              tooltip: 'Tìm bài', onPressed: _ready ? _search : null, icon: const Icon(Icons.search))))),
        if (_ready && _progress < 100) LinearProgressIndicator(value: _progress / 100),
        if (_pageMessage != null) Padding(padding: const EdgeInsets.all(12), child: Text(_pageMessage!)),
        Expanded(child: _failure != null ? SingleChildScrollView(padding: const EdgeInsets.all(24),
          child: Column(children: [Text(_failure!), const SizedBox(height: 16),
            FilledButton(onPressed: () => Navigator.of(context).pop(), child: const Text('Quay lại Tìm bài'))])) :
          !_ready ? const Center(child: CircularProgressIndicator()) : WebViewWidget(controller: _web)),
        ListenableBuilder(listenable: _selection, builder: (context, _) {
          final song = _selection.selected;
          return Padding(padding: const EdgeInsets.all(16), child: Column(mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Text(song?.title ?? 'Chạm bài hát để tự thêm vào hàng chờ và đóng cửa sổ.',
                maxLines: 2, overflow: TextOverflow.ellipsis, style: Theme.of(context).textTheme.titleMedium),
              if (song != null && song.channel.isNotEmpty) Text(song.channel, maxLines: 1, overflow: TextOverflow.ellipsis),
              if (_selection.loading) const Padding(padding: EdgeInsets.symmetric(vertical: 8), child: LinearProgressIndicator()),
              if (_selection.error != null) Text(_selection.error!),
              const SizedBox(height: 8),
              if (_selection.error != null) FilledButton.icon(onPressed: !connected || song == null || _selection.loading || _selection.adding ? null : _add,
                icon: const Icon(Icons.add_circle_outline),
                label: Text(_selection.adding ? 'Đang thêm bài…' : 'Thử thêm lại')),
            ]));
        }),
      ])));
  }
}
