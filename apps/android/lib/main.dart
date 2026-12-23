import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'discovery.dart';
import 'models.dart';
import 'remote.dart';
import 'scanner_screen.dart';
import 'youtube_browser.dart';
import 'persistent_controls.dart';
import 'queue_actions.dart';
import 'tablet_music.dart';
import 'host/host_screen.dart';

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

class _RemoteShellState extends ConsumerState<RemoteShell> with WidgetsBindingObserver {
  int _tab = 0;
  String? _sharedQuery;
  static const _share = MethodChannel('studio.atfuta/share');
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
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
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) ref.read(remoteProvider.notifier).resumeRoom();
  }
  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _share.setMethodCallHandler(null);
    super.dispose();
  }
  @override
  Widget build(BuildContext context) {
    final remote = ref.watch(remoteProvider);
    if (remote.connection == null) return const ConnectionScreen();
    final tablet = MediaQuery.sizeOf(context).shortestSide >= 600;
    final pages = [HomeScreen(openTab: (index) => setState(() => _tab = index)), SearchScreen(key: ValueKey(_sharedQuery), initialQuery: _sharedQuery),
      QueueScreen(onSearch: () => setState(() => _tab = 1)), const ProfileScreen()];
    return Scaffold(
      appBar: AppBar(title: const Text('ATFUTA / Remote'), actions: [
        Tooltip(message: remote.connected ? 'Đã kết nối với phòng' : 'Đang kết nối lại với phòng',
          child: Padding(padding: const EdgeInsets.all(16),
            child: Icon(remote.connected ? Icons.link : Icons.link_off))),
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
      bottomNavigationBar: Column(mainAxisSize: MainAxisSize.min, children: [
        const PersistentControls(),
        NavigationBarTheme(data: tablet ? const NavigationBarThemeData(
          backgroundColor: Color(0xff171724), indicatorColor: Color(0xff5936a4),
          height: 88, iconTheme: WidgetStatePropertyAll(IconThemeData(size: 30)),
          labelTextStyle: WidgetStatePropertyAll(TextStyle(fontSize: 16, fontWeight: FontWeight.w600)))
          : NavigationBarTheme.of(context), child: NavigationBar(selectedIndex: _tab,
        onDestinationSelected: (index) => setState(() => _tab = index), destinations: const [
          NavigationDestination(icon: Icon(Icons.home_outlined), label: 'Trang chủ'),
          NavigationDestination(icon: Icon(Icons.search), label: 'Tìm bài'),
          NavigationDestination(icon: Icon(Icons.queue_music), label: 'Hàng chờ'),
          NavigationDestination(icon: Icon(Icons.person_outline), label: 'Cá nhân'),
        ])),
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
          FilledButton.icon(autofocus: true, onPressed: () => Navigator.of(context).push<void>(MaterialPageRoute(builder: (_) => const TvHostScreen())),
            icon: const Icon(Icons.tv), label: const Text('Mở phòng trên TV Box / thiết bị này')),
          const SizedBox(height: 24),
          Text('Tham gia phòng karaoke', style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 16),
          const Text('Kết nối cùng mạng với máy chủ Windows, Linux hoặc TV Box. Chỉ dùng HTTP trong mạng tin cậy.'),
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
  const HomeScreen({super.key, required this.openTab});
  final ValueChanged<int> openTab;
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(remoteProvider);
    final player = state.snapshot.player;
    if (MediaQuery.sizeOf(context).shortestSide >= 600) {
      final queue = state.snapshot.queue;
      final song = player.current;
      final wide = MediaQuery.sizeOf(context).width >= 960;
      final now = Container(
        padding: const EdgeInsets.all(26),
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(24),
          gradient: const LinearGradient(colors: [Color(0xff43267f),Color(0xff212352)],end: Alignment.bottomRight)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start,children: [
          Row(children: [
            const Icon(Icons.graphic_eq_rounded,color: Color(0xff8bffdc),size: 30),
            const SizedBox(width: 10),
            Expanded(child: Text(song == null ? 'SẴN SÀNG' : switch (player.state) {
              'PLAYING' => 'ĐANG PHÁT', 'PAUSED' => 'TẠM DỪNG', _ => 'BÀI HIỆN TẠI'},
              style: const TextStyle(letterSpacing: 1.6,fontWeight: FontWeight.bold,color: Color(0xff8bffdc)))),
          ]),
          const SizedBox(height: 22),
          Text(song?.title ?? 'Chọn bài để bắt đầu',maxLines: 3,overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 28,height: 1.22,fontWeight: FontWeight.bold)),
          if (song != null && song.channel.isNotEmpty) Text(song.channel,style: const TextStyle(fontSize: 17)),
          const SizedBox(height: 24),
          FilledButton.icon(onPressed: () => openTab(1),icon: const Icon(Icons.search,size: 26),
            label: const Text('Tìm bài hát',style: TextStyle(fontSize: 18,fontWeight: FontWeight.bold))),
        ]));
      final upcoming = Material(color: const Color(0xff191925),borderRadius: BorderRadius.circular(24),
        child: Padding(padding: const EdgeInsets.all(12),child: Column(children: [
          ListTile(onTap: () => openTab(2),leading: const Icon(Icons.queue_music,size: 30),
            title: Text('Hàng chờ (${queue.length})',style: const TextStyle(fontSize: 21,fontWeight: FontWeight.bold)),
            trailing: const Icon(Icons.chevron_right)),
          const Divider(),
          if (queue.isEmpty) Padding(padding: const EdgeInsets.symmetric(vertical: 28),child: Column(children: [
            const Icon(Icons.library_music_outlined,size: 44,color: Color(0xffc1adff)),
            const SizedBox(height: 12),
            const Text('Chưa có bài trong hàng chờ',textAlign: TextAlign.center,style: TextStyle(fontSize: 18)),
            TextButton(onPressed: () => openTab(1),child: const Text('Thêm bài hát')),
          ])),
          for (final (index,item) in queue.take(5).indexed)
            ListTile(onTap: () => openTab(2),leading: CircleAvatar(child: Text('${index+1}')),
              title: Text(item.song.title,maxLines: 2,overflow: TextOverflow.ellipsis,style: const TextStyle(fontSize: 18)),
              subtitle: Text(item.requestedBy)),
        ])));
      return ListView(padding: const EdgeInsets.all(24),children: [
        Text('Chào ${state.connection!.name}',style: Theme.of(context).textTheme.headlineMedium),
        const SizedBox(height: 18),
        if (wide) Row(crossAxisAlignment: CrossAxisAlignment.start,children: [
          Expanded(child: now),const SizedBox(width: 20),Expanded(child: upcoming),
        ]) else ...[now,const SizedBox(height: 20),upcoming],
      ]);
    }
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
  final _query = TextEditingController();
  final _adding = <String>{};
  @override
  void initState() {
    super.initState();
    _query.text = widget.initialQuery ?? '';
  }
  @override
  void dispose() { _query.dispose(); super.dispose(); }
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
    if (MediaQuery.sizeOf(context).shortestSide >= 600) {
      return TabletSearch(controller: _query, browse: _browseYoutube,
        add: connected && directId != null && !_adding.contains(directId) ? _addDirect : null,
        changed: () => setState(() {}));
    }
    return ListView(padding: const EdgeInsets.all(16), children: [
      TextField(controller: _query, maxLength: 150,
        onChanged: (_) => setState(() {}), onSubmitted: (_) => _browseYoutube(),
        decoration: const InputDecoration(labelText: 'Tên bài hát, liên kết hoặc mã video YouTube',
          prefixIcon: Icon(Icons.search))),
      const SizedBox(height: 8),
      const Text('Tìm trên YouTube trong ứng dụng. Chạm một bài để tự thêm vào hàng chờ và đóng cửa sổ chọn bài.'),
      const SizedBox(height: 16),
      Wrap(spacing: 12, runSpacing: 12, children: [
        FilledButton.icon(onPressed: _query.text.trim().isEmpty ? null : _browseYoutube,
          icon: const Icon(Icons.search), label: const Text('Tìm và chọn bài trong ứng dụng')),
        FilledButton.icon(onPressed: !connected || directId == null || _adding.contains(directId) ? null : _addDirect,
          icon: const Icon(Icons.add_circle_outline), label: const Text('Thêm bài từ liên kết / mã video')),
      ]),
      if (directId != null) Padding(padding: const EdgeInsets.only(top: 12),
        child: Text('Video: $directId · Tên và thời lượng có thể chưa có.')),
      const SizedBox(height: 16),
      const Padding(padding: EdgeInsets.all(24), child: Text('Nhập tên bài rồi bấm Tìm và chọn bài trong ứng dụng.')),
    ]);
  }
}

class QueueScreen extends ConsumerWidget {
  const QueueScreen({super.key, required this.onSearch});
  final VoidCallback onSearch;
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(remoteProvider);
    final queue = state.snapshot.queue;
    if (MediaQuery.sizeOf(context).shortestSide >= 600) {
      return TabletQueue(queue: queue, device: state.connection?.deviceId,
        onSearch: onSearch, refresh: () => ref.read(remoteProvider.notifier).sync());
    }
    if (queue.isEmpty) return const Center(child: Text('Hàng chờ đang trống. Hãy chọn bài đầu tiên.'));
    return RefreshIndicator(onRefresh: () => ref.read(remoteProvider.notifier).sync(),
      child: ListView.builder(itemCount: queue.length, itemBuilder: (context, index) {
        final item = queue[index];
        return ListTile(leading: Text('${index + 1}'), title: Text(item.song.title),
          subtitle: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(item.requestedBy), QueueActions(item: item),
          ]));
      }));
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
      const ListTile(title: Text('Phiên bản'), subtitle: Text('0.4.3 · Bản phát triển chưa nghiệm thu')),
      const SizedBox(height: 24),
      OutlinedButton.icon(onPressed: () => ref.read(remoteProvider.notifier).disconnect(),
        icon: const Icon(Icons.logout), label: const Text('Rời phòng và xóa phiên kết nối')),
    ]);
  }
}
