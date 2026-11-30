import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'models.dart';
import 'remote.dart';

class QueueActions extends ConsumerStatefulWidget {
  const QueueActions({super.key, required this.item});
  final QueueItem item;
  @override
  ConsumerState<QueueActions> createState() => _QueueActionsState();
}

class _QueueActionsState extends ConsumerState<QueueActions> {
  bool _busy = false;
  Future<void> _run(bool insert) async {
    setState(() => _busy = true);
    try {
      final remote = ref.read(remoteProvider.notifier);
      if (insert) { await remote.insertNext(widget.item); }
      else { await remote.remove(widget.item); }
      if (mounted && insert) ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Đã chèn để hát tiếp sau bài đang phát.')));
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Chưa thực hiện được. Kiểm tra quyền quản trị và kết nối phòng.')));
    } finally { if (mounted) setState(() => _busy = false); }
  }

  @override
  Widget build(BuildContext context) {
    final remote = ref.watch(remoteProvider);
    final mine = widget.item.deviceId == remote.connection?.deviceId;
    return Wrap(spacing: 8, children: [
      TextButton.icon(onPressed: remote.canControl && !_busy ? () => _run(true) : null,
        style: TextButton.styleFrom(minimumSize: const Size(48, 48)),
        icon: const Icon(Icons.playlist_add), label: const Text('Chèn bài')),
      if (mine || remote.canControl) TextButton.icon(
        onPressed: remote.connected && !_busy ? () => _run(false) : null,
        style: TextButton.styleFrom(minimumSize: const Size(48, 48)),
        icon: const Icon(Icons.delete_outline), label: const Text('Xóa')),
    ]);
  }
}
