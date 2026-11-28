import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'discovery.dart';
import 'models.dart';
import 'remote.dart';
import 'scanner_screen.dart';
import 'youtube_browser.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const ProviderScope(child: AtfutaApp()));
}

class AtfutaApp extends StatelessWidget {
  const AtfutaApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'ATFUTA Remote', debugShowCheckedModeBanner: false,
    locale: const Locale('vi'), supportedLocales: const [Locale('vi'), Locale('en')],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    // mobile_scanner 7.5.0 still imports legacy Material; keep the official migration bridge.
    // ignore: deprecated_member_use
    builder: (context, child) => MaterialUiCompatibilityBridge(child: child!),
    theme: ThemeData(brightness: Brightness.dark, useMaterial3: true,
      scaffoldBackgroundColor: const Color(0xFF09090F),
      colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF8B5CF6),
        brightness: Brightness.dark, surface: const Color(0xFF151521)),
      filledButtonTheme: FilledButtonThemeData(style: FilledButton.styleFrom(
        minimumSize: const Size(48, 52))),
      inputDecorationTheme: const InputDecorationTheme(border: OutlineInputBorder()),
      iconButtonTheme: IconButtonThemeData(style: IconButton.styleFrom(
        minimumSize: const Size(48, 48))),
    ),
    home: const RemoteShell(),
  );
}

class RemoteShell extends ConsumerStatefulWidget {
  const RemoteShell({super.key});
  @override
  ConsumerState<RemoteShell> createState() => _RemoteShellState();
}

class _RemoteShellState extends ConsumerState<RemoteShell> {
  int _tab = 0;
  String? _sharedQuery;
  static const _share = MethodChannel('studio.atfuta/share');
  @override
  void initState() {
    super.initState();
    Future<void>.microtask(() => ref.read(remoteProvider.notifier).restore());
    _share.setMethodCallHandler((call) async {
      if (call.method == 'sharedText' && call.arguments is String) {
        _receiveShare(call.arguments as String);
      }
    });
    unawaited(_initialShare());
  }

  Future<void> _initialShare() async {
    try {
      final text = await _share.invokeMethod<String>('initialSharedText');
      if (text != null) _receiveShare(text);
    } on MissingPluginException {
      // Unit/widget tests and non-Android targets have no Android share channel.
    } on PlatformException {
      // Pairing and typed search stay available if the native share bridge fails.
    }
  }

  void _receiveShare(String text) {
    final query = sharedYoutubeQuery(text);
    if (!mounted || query == null) return;
    setState(() { _sharedQuery = query; _tab = 1; });
  }

  @override
  void dispose() { _share.setMethodCallHandler(null); super.dispose(); }
  @override
  Widget build(BuildContext context) {
    final remote = ref.watch(remoteProvider);
    if (remote.connection == null) return const ConnectionScreen();
    final pages = [const HomeScreen(), SearchScreen(key: ValueKey(_sharedQuery), initialQuery: _sharedQuery),
      const QueueScreen(), const ControlScreen(), const ProfileScreen()];
    return Scaffold(
      appBar: AppBar(title: const Text('ATFUTA / Remote'), actions: [
        Tooltip(message: remote.connected ? 'Đã kết nối' : 'Đang kết nối lại',
          child: Padding(padding: const EdgeInsets.all(16),
            child: Icon(remote.connected ? Icons.wifi : Icons.wifi_off))),
      ]),
      body: SafeArea(child: Column(children: [
        if (remote.notice != null) Padding(padding: const EdgeInsets.all(12),
          child: Semantics(liveRegion: true, child: Text(remote.notice!))),
        if (remote.error != null) MaterialBanner(
          content: Text(remote.error!), actions: [TextButton(
            onPressed: () => ref.read(remoteProvider.notifier).sync(),
            child: const Text('Thử lại'))]),
        Expanded(child: pages[_tab]),
      ])),
      bottomNavigationBar: NavigationBar(selectedIndex: _tab,
        onDestinationSelected: (index) => setState(() => _tab = index), destinations: const [
          NavigationDestination(icon: Icon(Icons.home_outlined), label: 'Trang chủ'),
          NavigationDestination(icon: Icon(Icons.search), label: 'Tìm bài'),
          NavigationDestination(icon: Icon(Icons.queue_music), label: 'Hàng chờ'),
          NavigationDestination(icon: Icon(Icons.settings_remote_outlined), label: 'Điều khiển'),
          NavigationDestination(icon: Icon(Icons.person_outline), label: 'Cá nhân'),
        ]),
    );
  }
}

class ConnectionScreen extends ConsumerStatefulWidget {
  const ConnectionScreen({super.key});
  @override
  ConsumerState<ConnectionScreen> createState() => _ConnectionScreenState();
}

class _ConnectionScreenState extends ConsumerState<ConnectionScreen> {
  final _form = GlobalKey<FormState>();
  final _address = TextEditingController();
  final _token = TextEditingController();
  final _name = TextEditingController();
  String? _error;
  bool _discovering = false;
  bool _checking = false;
  String? _hostStatus;
  List<String> _hosts = [];
  @override
  void dispose() { _address.dispose(); _token.dispose(); _name.dispose(); super.dispose(); }

  Future<void> _scan() async {
    final raw = await Navigator.of(context).push<String>(MaterialPageRoute(
      builder: (_) => const ScannerScreen()));
    if (!mounted || raw == null) return;
    try {
      final payload = PairingPayload.parse(raw);
      setState(() { _address.text = payload.baseUrl; _token.text = payload.pairingToken; _error = null; });
    } on FormatException catch (error) {
      setState(() => _error = error.message);
    } catch (_) {
      setState(() => _error = 'Mã QR không hợp lệ. Hãy quét mã trên ATFUTA Host.');
    }
  }

  Future<void> _discover() async {
    setState(() { _discovering = true; _error = null; });
    try {
      final hosts = await discoverHosts();
      if (!mounted) return;
      setState(() { _hosts = hosts; if (hosts.isEmpty) _error = 'Chưa tìm thấy máy chủ. Bạn vẫn có thể nhập IPv4 hoặc quét QR.'; });
    } catch (_) {
      if (mounted) setState(() => _error = 'Mạng chưa cho phép tìm máy chủ tự động. Hãy nhập IPv4 hoặc quét QR.');
    } finally {
      if (mounted) setState(() => _discovering = false);
    }
  }

  Future<void> _join() async {
    if (!_form.currentState!.validate()) return;
    setState(() => _error = null);
    try {
      await ref.read(remoteProvider.notifier).pair(_address.text, _token.text, _name.text);
    } on FormatException catch (error) {
      if (mounted) setState(() => _error = error.message);
    } catch (_) {
      if (mounted) setState(() => _error = ref.read(remoteProvider).error ?? 'Không tham gia được phòng. Hãy kiểm tra thông tin.');
    }
  }

  Future<void> _checkHost() async {
    setState(() { _checking = true; _hostStatus = null; _error = null; });
    try {
      final message = await ref.read(remoteProvider.notifier).checkHost(_address.text);
      if (mounted) setState(() => _hostStatus = message);
    } on FormatException catch (error) {
      if (mounted) setState(() => _error = error.message);
    } catch (_) {
      if (mounted) setState(() => _error = 'Chưa kiểm tra được Host. Hãy kiểm tra IP Wi-Fi và cổng trên PC.');
    } finally { if (mounted) setState(() => _checking = false); }
  }

  @override
  Widget build(BuildContext context) {
    final busy = ref.watch(remoteProvider).busy;
    return Scaffold(body: SafeArea(child: Center(child: ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 560), child: ListView(
        padding: const EdgeInsets.all(24), children: [
          const SizedBox(height: 24),
          Text('ATFUTA', style: Theme.of(context).textTheme.displaySmall),
          Text('Your Music. Your Party. Your Karaoke.', style: Theme.of(context).textTheme.bodyLarge),
          const SizedBox(height: 32),
          Text('Tham gia phòng karaoke', style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 16),
          const Text('Kết nối cùng Wi-Fi với máy tính. Chỉ dùng HTTP trong mạng Wi-Fi tin cậy.'),
          const SizedBox(height: 24),
          FilledButton.icon(onPressed: busy ? null : _scan,
            icon: const Icon(Icons.qr_code_scanner), label: const Text('Quét QR trên máy tính')),
          const SizedBox(height: 12),
          OutlinedButton.icon(onPressed: busy || _discovering ? null : _discover,
            icon: const Icon(Icons.radar), label: Text(_discovering ? 'Đang tìm máy chủ…' : 'Tìm trong mạng LAN')),
          for (final host in _hosts) ListTile(title: Text(host), trailing: const Icon(Icons.chevron_right),
            onTap: () => setState(() => _address.text = host)),
          const SizedBox(height: 24),
          Form(key: _form, child: Column(children: [
            TextFormField(controller: _name, decoration: const InputDecoration(labelText: 'Tên người hát'),
              textInputAction: TextInputAction.next, maxLength: 60,
              validator: (value) => value == null || value.trim().isEmpty ? 'Nhập tên của bạn.' : null),
            const SizedBox(height: 16),
            TextFormField(controller: _address, keyboardType: TextInputType.url,
              autocorrect: false, decoration: const InputDecoration(labelText: 'IP Wi-Fi của máy tính', hintText: '10.0.4.253:3210', helperText: 'Nếu chỉ nhập IP, app dùng cổng 3210.'),
              textInputAction: TextInputAction.next, validator: (value) {
                try { PairingPayload.normalizeHost(value ?? ''); return null; }
                on FormatException catch (error) { return error.message; }
              }),
            const SizedBox(height: 16),
            OutlinedButton.icon(onPressed: busy || _checking ? null : _checkHost,
              icon: const Icon(Icons.network_check), label: Text(_checking ? 'Đang kiểm tra…' : 'Kiểm tra kết nối tới PC')),
            if (_hostStatus != null) Padding(padding: const EdgeInsets.only(top: 12),
              child: Semantics(liveRegion: true, child: Text(_hostStatus!))),
            const SizedBox(height: 16),
            TextFormField(controller: _token, autocorrect: false, enableSuggestions: false,
              decoration: const InputDecoration(labelText: 'Mã phòng 6 số', helperText: 'Mã mới trên PC có hiệu lực 2 phút; cũng có thể dán token từ QR.'),
              validator: (value) {
                if (value == null || value.trim().isEmpty) return 'Nhập mã tham gia.';
                try { PairingPayload.normalizePairingCredential(value); return null; }
                on FormatException catch (error) { return error.message; }
              }),
            const SizedBox(height: 24),
            if (_error != null) Padding(padding: const EdgeInsets.only(bottom: 16),
              child: Semantics(liveRegion: true, child: Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error)))),
            FilledButton(onPressed: busy ? null : _join,
              child: Text(busy ? 'Đang kết nối…' : 'Vào phòng')),
          ])),
        ]),
    ))));
  }
}

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(remoteProvider);
    final player = state.snapshot.player;
    return ListView(padding: const EdgeInsets.all(24), children: [
      Text('Chào ${state.connection!.name}', style: Theme.of(context).textTheme.headlineMedium),
      const SizedBox(height: 24),
      const Text('ĐANG PHÁT'), const SizedBox(height: 8),
      Card(child: Padding(padding: const EdgeInsets.all(24), child: Column(
        crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(player.current?.title ?? 'Chưa có bài hát', style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 12), Text('Trạng thái: ${player.state}'),
      ]))),
      const SizedBox(height: 24),
      Text('${state.snapshot.queue.length} bài trong hàng chờ', style: Theme.of(context).textTheme.titleLarge),
      if (state.snapshot.queue.isNotEmpty) ListTile(leading: const Icon(Icons.skip_next),
        title: Text(state.snapshot.queue.first.song.title),
        subtitle: Text(state.snapshot.queue.first.requestedBy)),
      const SizedBox(height: 24),
      const Text('Mở Tìm bài để chọn nhạc từ YouTube qua máy chủ.'),
    ]);
  }
}

class SearchScreen extends ConsumerStatefulWidget {
  const SearchScreen({super.key, this.initialQuery});
  final String? initialQuery;
  @override
  ConsumerState<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends ConsumerState<SearchScreen> {
  static const _youtube = MethodChannel('studio.atfuta/youtube');
  final _query = TextEditingController();
  Timer? _debounce;
  int _generation = 0;
  List<Song> _songs = [];
  bool _loading = false;
  String? _error;
  final _adding = <String>{};
  @override
  void initState() {
    super.initState();
    final initial = widget.initialQuery;
    if (initial != null) {
      _query.text = initial;
      Future<void>.microtask(_search);
    }
  }
  @override
  void dispose() { _debounce?.cancel(); _query.dispose(); super.dispose(); }
  void _changed(String value) {
    _debounce?.cancel();
    _generation++;
    setState(() { _error = null; });
    _debounce = Timer(const Duration(milliseconds: 650), _search);
  }
  Future<void> _search() async {
    if (!mounted) return;
    final query = _query.text.trim();
    final generation = ++_generation;
    if (query.length < 2 || youtubeVideoId(query) != null) {
      setState(() { _songs = []; _loading = false; _error = null; });
      return;
    }
    setState(() { _loading = true; _error = null; });
    try {
      final songs = await ref.read(remoteProvider.notifier).search(query);
      if (mounted && generation == _generation) setState(() => _songs = songs);
    } catch (_) {
      if (mounted && generation == _generation) setState(() => _error = 'Tìm kiếm trực tiếp của Host chưa sẵn sàng. Bấm Tìm và chọn bài trong ứng dụng để duyệt YouTube và thêm bài ngay tại đó.');
    } finally {
      if (mounted && generation == _generation) setState(() => _loading = false);
    }
  }
  Future<void> _openYoutube() async {
    final query = _query.text.trim();
    if (query.isEmpty) return;
    try {
      await _youtube.invokeMethod<void>('openYouTubeSearch', query);
    } on MissingPluginException {
      if (mounted) setState(() => _error = 'Hãy mở YouTube trong trình duyệt, tìm bài và sao chép liên kết vào đây.');
    } on PlatformException {
      if (mounted) setState(() => _error = 'Không mở được YouTube. Hãy tìm bài bằng trình duyệt rồi dán liên kết vào đây.');
    }
  }

  Future<void> _browseYoutube() async {
    final query = _query.text.trim();
    if (query.isEmpty) return;
    await Navigator.of(context).push<void>(MaterialPageRoute(
      builder: (_) => YoutubeBrowserScreen(query: query)));
  }

  Future<void> _addDirect() async {
    final videoId = youtubeVideoId(_query.text);
    if (videoId == null) return;
    await _add(Song(videoId: videoId, title: 'Video YouTube · $videoId'));
  }
  Future<void> _add(Song song) async {
    setState(() => _adding.add(song.videoId));
    try {
      await ref.read(remoteProvider.notifier).add(song);
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Máy chủ đã thêm bài vào hàng chờ.')));
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Chưa thêm được bài. Hãy thử lại sau khi danh sách đồng bộ.')));
    } finally {
      if (mounted) setState(() => _adding.remove(song.videoId));
    }
  }
  @override
  Widget build(BuildContext context) {
    final connected = ref.watch(remoteProvider).connected;
    final directId = youtubeVideoId(_query.text);
    return ListView(padding: const EdgeInsets.all(16), children: [
      TextField(controller: _query, maxLength: 150,
        onChanged: _changed, onSubmitted: (_) { _debounce?.cancel(); unawaited(_search()); },
        decoration: const InputDecoration(labelText: 'Tên bài hát, liên kết hoặc mã video YouTube',
          prefixIcon: Icon(Icons.search))),
      const SizedBox(height: 8),
      const Text('Mở YouTube trong ứng dụng, chọn một video rồi bấm Thêm bài đang chọn. Không cần sao chép liên kết.'),
      const SizedBox(height: 16),
      Wrap(spacing: 12, runSpacing: 12, children: [
        FilledButton.icon(onPressed: _query.text.trim().isEmpty ? null : _browseYoutube,
          icon: const Icon(Icons.search), label: const Text('Tìm và chọn bài trong ứng dụng')),
        OutlinedButton.icon(onPressed: _query.text.trim().isEmpty ? null : _openYoutube,
          icon: const Icon(Icons.open_in_new), label: const Text('Mở YouTube bên ngoài')),
        FilledButton.icon(onPressed: !connected || directId == null || _adding.contains(directId) ? null : _addDirect,
          icon: const Icon(Icons.add_circle_outline), label: const Text('Thêm bài từ liên kết / mã video')),
      ]),
      if (directId != null) Padding(padding: const EdgeInsets.only(top: 12),
        child: Text('Video: $directId · Tên và thời lượng có thể chưa có.')),
      const SizedBox(height: 16),
      if (_loading) const LinearProgressIndicator(),
      if (_error != null) Padding(padding: const EdgeInsets.all(16), child: Text(_error!)),
      if (_songs.isEmpty && directId == null) const Padding(padding: EdgeInsets.all(24),
        child: Text('Nhập tên bài để tìm, hoặc dán liên kết YouTube đã chọn.')),
      for (final song in _songs)
          ListTile(contentPadding: const EdgeInsets.symmetric(horizontal: 0, vertical: 8),
            leading: song.thumbnail.startsWith('https://') ? Image.network(song.thumbnail,
              width: 72, height: 54, fit: BoxFit.cover,
              errorBuilder: (_, error, stack) => const SizedBox(width: 72, child: Icon(Icons.music_note))) :
              const SizedBox(width: 72, child: Icon(Icons.music_note)),
            title: Text(song.title), subtitle: Text(song.channel),
            trailing: IconButton(tooltip: 'Thêm vào hàng chờ',
              onPressed: !connected || _adding.contains(song.videoId) ? null : () => _add(song),
              icon: const Icon(Icons.add_circle_outline))),
    ]);
  }
}

class QueueScreen extends ConsumerWidget {
  const QueueScreen({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(remoteProvider);
    final queue = state.snapshot.queue;
    if (queue.isEmpty) return const Center(child: Text('Hàng chờ đang trống. Hãy chọn bài đầu tiên.'));
    return RefreshIndicator(onRefresh: () => ref.read(remoteProvider.notifier).sync(),
      child: ListView.builder(itemCount: queue.length, itemBuilder: (context, index) {
        final item = queue[index];
        final mine = item.deviceId == state.connection?.deviceId;
        return ListTile(leading: Text('${index + 1}'), title: Text(item.song.title),
          subtitle: Text('${item.requestedBy}${mine ? ' · Bài của bạn' : ''}'),
          trailing: mine || state.canControl ? IconButton(tooltip: 'Xóa bài khỏi hàng chờ',
            onPressed: state.connected ? () async {
              try { await ref.read(remoteProvider.notifier).remove(item); }
              catch (_) { if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Không xóa được bài. Hãy làm mới danh sách.'))); }
            } : null, icon: const Icon(Icons.delete_outline)) : null);
      }));
  }
}

class ControlScreen extends ConsumerWidget {
  const ControlScreen({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(remoteProvider);
    Future<void> command(String action) async {
      try { await ref.read(remoteProvider.notifier).control(action); }
      catch (_) { if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Máy chủ chưa thực hiện được lệnh điều khiển.'))); }
    }
    return ListView(padding: const EdgeInsets.all(24), children: [
      Text('Điều khiển phòng', style: Theme.of(context).textTheme.headlineSmall),
      const SizedBox(height: 16),
      if (!state.canControl) const Text('Thiết bị của bạn đang ở chế độ khách. Chủ phòng điều khiển phát nhạc trên máy tính.'),
      const SizedBox(height: 24),
      Wrap(spacing: 16, runSpacing: 16, alignment: WrapAlignment.center, children: [
        for (final entry in const <(String, String, IconData)>[
          ('play', 'Phát', Icons.play_arrow), ('pause', 'Tạm dừng', Icons.pause),
          ('stop', 'Dừng', Icons.stop), ('next', 'Bài tiếp', Icons.skip_next),
          ('previous', 'Bài trước', Icons.skip_previous), ('replay', 'Phát lại', Icons.replay),
        ]) FilledButton.tonalIcon(onPressed: state.canControl ? () => command(entry.$1) : null,
          icon: Icon(entry.$3), label: Text(entry.$2)),
      ]),
    ]);
  }
}

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(remoteProvider);
    final connection = state.connection!;
    return ListView(padding: const EdgeInsets.all(24), children: [
      const CircleAvatar(radius: 40, child: Icon(Icons.person_outline, size: 40)),
      const SizedBox(height: 24),
      Text(connection.name, textAlign: TextAlign.center, style: Theme.of(context).textTheme.headlineSmall),
      const SizedBox(height: 24),
      ListTile(title: const Text('Máy chủ'), subtitle: Text(connection.baseUrl)),
      ListTile(title: const Text('Quyền'), subtitle: Text(state.currentRole == 'guest' ? 'Khách' : 'Quản trị')),
      const ListTile(title: Text('Phiên bản'), subtitle: Text('0.2.0 · Bản phát triển chưa nghiệm thu')),
      const SizedBox(height: 24),
      OutlinedButton.icon(onPressed: () => ref.read(remoteProvider.notifier).disconnect(),
        icon: const Icon(Icons.logout), label: const Text('Rời phòng và xóa phiên kết nối')),
    ]);
  }
}
