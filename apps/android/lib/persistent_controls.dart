import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'remote.dart';

class PersistentControls extends ConsumerStatefulWidget {
  const PersistentControls({super.key});
  @override
  ConsumerState<PersistentControls> createState() => _PersistentControlsState();
}

class _PersistentControlsState extends ConsumerState<PersistentControls> {
  bool _sending = false;
  Future<void> _command(String action) async {
    setState(() => _sending = true);
    try { await ref.read(remoteProvider.notifier).control(action); }
    catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Chưa gửi được lệnh. Kiểm tra kết nối và quyền điều khiển.')));
    } finally { if (mounted) setState(() => _sending = false); }
  }

  @override
  Widget build(BuildContext context) {
    final remote = ref.watch(remoteProvider);
    final playing = remote.snapshot.player.desiredState == 'PLAYING';
    final enabled = remote.canControl && !_sending;
    if (MediaQuery.sizeOf(context).shortestSide >= 600) {
      return Material(color: const Color(0xff171724), child: SafeArea(bottom: false,
        child: Padding(padding: const EdgeInsets.fromLTRB(18,14,18,8),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            if (!remote.connected || !remote.canControl)
              Padding(padding: const EdgeInsets.only(bottom: 10),
                child: Text(!remote.connected ? 'Đang kết nối lại…' : 'Chưa có quyền điều khiển',
                  style: const TextStyle(color: Color(0xffffce85)))),
            Row(children: [
              for (final action in [
                ('replay','Phát lại',Icons.replay_rounded),
                (playing ? 'pause' : 'play',playing ? 'Tạm dừng' : 'Phát',playing ? Icons.pause_rounded : Icons.play_arrow_rounded),
                ('next','Bài tiếp',Icons.skip_next_rounded),
                ('stop','Dừng',Icons.stop_rounded),
              ]) Expanded(child: Padding(padding: const EdgeInsets.symmetric(horizontal: 6),
                child: FilledButton(
                  style: FilledButton.styleFrom(
                    backgroundColor: ['play','pause'].contains(action.$1) ? const Color(0xff7041db) : const Color(0xff303047),
                    foregroundColor: Colors.white, disabledForegroundColor: const Color(0xffbcbacd),
                    minimumSize: const Size(0,96), padding: const EdgeInsets.all(8),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18))),
                  onPressed: enabled ? () => _command(action.$1) : null,
                  child: Column(mainAxisSize: MainAxisSize.min, children: [
                    Icon(action.$3, size: 40, color: enabled && action.$1 == 'stop' ? const Color(0xffffa8ac) : null),
                    Text(action.$2, textAlign: TextAlign.center, style: const TextStyle(fontSize: 17,fontWeight: FontWeight.w600)),
                  ])))),
            ]),
          ]))));
    }
    return Material(color: Theme.of(context).colorScheme.surfaceContainerHigh,
      child: Padding(padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          if (!remote.connected) const Text('Đang kết nối lại…')
          else if (!remote.canControl) const Text('Chủ phòng cấp quyền quản trị để điều khiển và chèn bài.',
            textAlign: TextAlign.center),
          Wrap(alignment: WrapAlignment.center, spacing: 8, children: [
            for (final entry in <(String, String, IconData)>[
              ('replay', 'Phát lại', Icons.replay),
              (playing ? 'pause' : 'play', playing ? 'Tạm dừng' : 'Phát', playing ? Icons.pause : Icons.play_arrow),
              ('next', 'Bài tiếp', Icons.skip_next),
              ('stop', 'Dừng', Icons.stop),
            ]) IconButton.filledTonal(tooltip: entry.$2,
              constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
              onPressed: enabled ? () => _command(entry.$1) : null, icon: Icon(entry.$3)),
          ]),
        ])));
  }
}
