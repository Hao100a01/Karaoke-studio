import 'package:multicast_dns/multicast_dns.dart';
import 'package:flutter/services.dart';

/// Best-effort discovery. Manual IPv4 entry remains available on AP-isolated Wi-Fi.
Future<List<String>> discoverHosts() async {
  final client = MDnsClient();
  final hosts = <String>{};
  const network = MethodChannel('studio.atfuta/network');
  try {
    await network.invokeMethod<void>('multicast', true);
    await client.start();
    await for (final ptr in client.lookup<PtrResourceRecord>(
      ResourceRecordQuery.serverPointer('_atfuta._tcp.local'),
      timeout: const Duration(seconds: 3))) {
      await for (final srv in client.lookup<SrvResourceRecord>(
        ResourceRecordQuery.service(ptr.domainName),
        timeout: const Duration(seconds: 2))) {
        await for (final address in client.lookup<IPAddressResourceRecord>(
          ResourceRecordQuery.addressIPv4(srv.target),
          timeout: const Duration(seconds: 2))) {
          hosts.add('http://${address.address.address}:${srv.port}');
        }
      }
    }
  } finally {
    client.stop();
    await network.invokeMethod<void>('multicast', false);
  }
  return hosts.toList(growable: false);
}
