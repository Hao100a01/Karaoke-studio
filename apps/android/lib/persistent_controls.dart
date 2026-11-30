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
    return Material(color: Theme.of(context).colorScheme.surfaceContainerHigh,
      child: Padding(padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          if (!remote.connected) const Text('Đang kết nối lại…')
          else if (!remote.canControl) const Text('Chủ phòng cấp quyền quản trị để điều khiển và chèn bài.',
            textAlign: TextAlign.center),
          Wrap(alignment: WrapAlignment.center, spacing: 8, children: [
            for (final entry in <(String, String, IconData)>[
              ('previous', 'Bài trước', Icons.skip_previous),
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
