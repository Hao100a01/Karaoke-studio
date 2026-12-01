import 'dart:convert';
import 'package:material_ui/material_ui.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../models.dart';

class HostJoinPanel extends StatelessWidget {
  const HostJoinPanel({super.key, required this.addresses, required this.address, required this.pairing,
    required this.devices, required this.queueLength, required this.onAddress,
    required this.onNewCode, required this.onPlay, required this.onNext});
  final List<String> addresses;
  final String? address;
  final Json? pairing;
  final int devices, queueLength;
  final ValueChanged<String?> onAddress;
  final VoidCallback onNewCode, onPlay, onNext;
  @override
  Widget build(BuildContext context) => Padding(padding: const EdgeInsets.all(16),
    child: Wrap(spacing: 24, runSpacing: 12, crossAxisAlignment: WrapCrossAlignment.center, children: [
      if (address != null && pairing != null) Container(color: Colors.white, padding: const EdgeInsets.all(8),
        child: QrImageView(data: jsonEncode({'url': address, 'pairingToken': pairing!['pairingToken']}), size: 160,
          semanticsLabel: 'QR tham gia phòng karaoke trên TV')),
      ConstrainedBox(constraints: const BoxConstraints(maxWidth: 340), child: Column(
        crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
        Text('Mã phòng: ${pairing?['joinCode'] ?? '…'}', style: Theme.of(context).textTheme.headlineSmall),
        if (addresses.isEmpty) const Text('Chưa có IP LAN. Kết nối TV Box và điện thoại cùng Wi-Fi/Ethernet rồi mở lại phòng.'),
        if (addresses.isNotEmpty) DropdownButton<String>(isExpanded: true, value: address,
          items: addresses.map((a) => DropdownMenuItem(value: a, child: Text(a))).toList(), onChanged: onAddress),
        Text('$devices điện thoại đã ghép · $queueLength bài chờ'),
        const Text('Mở APK trên điện thoại → Quét QR hoặc nhập IP và mã. Mỗi mã dùng cho một máy; mã mới hiện tự động.'),
      ])),
      FilledButton(onPressed: onNewCode, child: const Text('Tạo mã mới')),
      OutlinedButton(onPressed: onPlay, child: const Text('Phát')),
      OutlinedButton(onPressed: onNext, child: const Text('Bài tiếp theo')),
    ]));
}
