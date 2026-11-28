import 'package:flutter_test/flutter_test.dart';
import 'package:atfuta_remote/generated/protocol_models.dart';
import 'package:atfuta_remote/models.dart';
import 'package:atfuta_remote/remote.dart';

void main() {
  const connection = SavedConnection('http://192.168.1.2:3210', 'test-token', 'Lan', 'device-1', 'host');
  WireDeviceState device(String role, {bool blocked = false}) => WireDeviceState(
    id: 'device-1', name: 'Lan', deviceName: 'Android', connectedAt: '',
    blocked: blocked, role: role, online: true);

  test('control permission follows current server device snapshot, never saved role', () {
    const initial = RemoteState(connection: connection, connected: true);
    expect(initial.canControl, isFalse);
    final admin = RemoteState(connection: connection, connected: true,
      snapshot: RoomSnapshot(devices: [device('admin')]));
    expect(admin.canControl, isTrue);
    final guest = RemoteState(connection: connection, connected: true,
      snapshot: RoomSnapshot(devices: [device('guest')]));
    expect(guest.canControl, isFalse);
    final blocked = RemoteState(connection: connection, connected: true,
      snapshot: RoomSnapshot(devices: [device('admin', blocked: true)]));
    expect(blocked.canControl, isFalse);
    expect(admin.copy(connected: false).canControl, isFalse);
  });
}
