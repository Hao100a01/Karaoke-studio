import 'dart:convert';
import 'generated/protocol_models.dart';

typedef Json = Map<String, dynamic>;

String? youtubeVideoId(String input) {
  final text = input.trim();
  if (RegExp(r'^[A-Za-z0-9_-]{11}$').hasMatch(text)) return text;
  final query = sharedYoutubeQuery(text);
  return query == null ? null : Uri.parse(query).queryParameters['v'];
}

/// An Android share can supply arbitrary text; only a valid YouTube video URL
/// becomes a Host search query, never a network endpoint or local action.
String? sharedYoutubeQuery(String text) {
  for (final match in RegExp(r'https?://[^\s<>]+').allMatches(text.take(2048))) {
    final uri = Uri.tryParse(match.group(0)!);
    if (uri == null || uri.userInfo.isNotEmpty) continue;
    final host = uri.host.toLowerCase();
    String? id;
    if (host == 'youtu.be' && uri.pathSegments.isNotEmpty) {
      id = uri.pathSegments.first;
    } else if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].contains(host)) {
      if (uri.path == '/watch') id = uri.queryParameters['v'];
      if (uri.pathSegments.length >= 2 && uri.pathSegments.first == 'shorts') {
        id = uri.pathSegments[1];
      }
    }
    if (id != null && RegExp(r'^[\w-]{11}$').hasMatch(id)) {
      return 'https://www.youtube.com/watch?v=$id';
    }
  }
  return null;
}

extension on String {
  String take(int count) => length <= count ? this : substring(0, count);
}

/// Pairing data is untrusted, whether scanned or pasted.
class PairingPayload {
  const PairingPayload(this.baseUrl, this.pairingToken);
  final String baseUrl;
  final String pairingToken;

  factory PairingPayload.parse(String text) {
    final value = jsonDecode(text);
    if (value is! Map<String, dynamic>) {
      throw const FormatException('Mã QR không đúng định dạng ATFUTA.');
    }
    final host = value['url'] ?? value['baseUrl'];
    final token = value['pairingToken'] ?? value['joinCode'];
    if (host is! String || token is! String || token.isEmpty || token.length > 512) {
      throw const FormatException('Mã QR thiếu địa chỉ hoặc mã tham gia.');
    }
    return PairingPayload(normalizeHost(host), normalizePairingCredential(token));
  }

  static String normalizePairingCredential(String text) {
    var value = text.replaceAll(RegExp(r'[\s\u200B\uFEFF]+'), '');
    if (RegExp(r'^\d{3}[-–]\d{3}$').hasMatch(value)) value = value.replaceAll(RegExp('[-–]'), '');
    if (!RegExp(r'^(?:[0-9]{6}|[A-Za-z0-9_-]{20,128})$').hasMatch(value)) {
      throw const FormatException('Nhập mã phòng 6 chữ số hoặc token đầy đủ từ máy tính.');
    }
    return value;
  }

  static String normalizeHost(String text) {
    final raw = text.trim().replaceAll(RegExp(r'[\s\u200B\uFEFF]+'), '');
    final uri = Uri.tryParse(raw.contains('://') ? raw : 'http://$raw');
    if (uri == null || !['http', 'https'].contains(uri.scheme) ||
        uri.userInfo.isNotEmpty || uri.query.isNotEmpty || uri.fragment.isNotEmpty ||
        !['', '/', '/api/v1', '/api/v1/', '/api/v1/health'].contains(uri.path) || uri.port < 1 || uri.port > 65535) {
      throw const FormatException('Nhập địa chỉ IPv4 và cổng của máy chủ.');
    }
    final octets = uri.host.split('.').map(int.tryParse).toList();
    if (octets.length != 4 || octets.any((n) => n == null || n < 0 || n > 255)) {
      throw const FormatException('Chỉ hỗ trợ địa chỉ IPv4 trong mạng LAN.');
    }
    final a = octets[0]!;
    final b = octets[1]!;
    if (a == 127) {
      throw const FormatException('127.x là địa chỉ của điện thoại. Hãy nhập IP Wi-Fi của máy tính.');
    }
    if (!(a == 10 || (a == 172 && b >= 16 && b <= 31) ||
        (a == 192 && b == 168))) {
      throw const FormatException('Chỉ kết nối máy chủ trong mạng LAN tin cậy.');
    }
    final port = uri.hasPort ? uri.port : uri.scheme == 'https' ? 443 : 3210;
    return '${uri.scheme}://${uri.host}:$port';
  }
}

class Song {
  const Song({required this.videoId, required this.title, this.channel = '',
    this.thumbnail = '', this.durationSeconds = 0});
  final String videoId;
  final String title;
  final String channel;
  final String thumbnail;
  final num durationSeconds;
  factory Song.fromJson(Json json) => Song.fromWire(WireSong.fromJson(json));
  factory Song.fromWire(WireSong wire) => Song(
    videoId: wire.videoId, title: wire.title, channel: wire.channel,
    thumbnail: wire.thumbnail, durationSeconds: wire.durationSeconds,
  );
}

class QueueItem {
  const QueueItem(this.id, this.song, this.deviceId, this.requestedBy);
  final String id;
  final Song song;
  final String deviceId;
  final String requestedBy;
  factory QueueItem.fromJson(Json json) => QueueItem.fromWire(WireQueueItem.fromJson(json));
  factory QueueItem.fromWire(WireQueueItem wire) => QueueItem(
    wire.id, Song(videoId: wire.videoId, title: wire.title, channel: wire.channel,
      thumbnail: wire.thumbnail, durationSeconds: wire.durationSeconds),
    wire.deviceId, wire.requestedBy,
  );
}

class RoomSnapshot {
  const RoomSnapshot({this.stateVersion, this.revision = 0, this.queue = const [],
    this.player = const WirePlayerState(state: 'IDLE', current: null,
      positionSeconds: 0, durationSeconds: 0, volume: 50, muted: false,
      commandId: '', commandAction: 'NONE', desiredState: 'IDLE'), this.devices = const []});
  final int revision;
  final int? stateVersion;
  final List<QueueItem> queue;
  final WirePlayerState player;
  final List<WireDeviceState> devices;
  factory RoomSnapshot.fromJson(Json json) => RoomSnapshot.fromWire(WireServerState.fromJson(json));
  factory RoomSnapshot.fromWire(WireServerState wire) => RoomSnapshot(
    stateVersion: wire.stateVersion, revision: wire.revision,
    queue: wire.queue.map(QueueItem.fromWire).toList(growable: false),
    player: wire.player, devices: wire.devices,
  );
}

class SavedConnection {
  const SavedConnection(this.baseUrl, this.token, this.name, this.deviceId, this.role);
  final String baseUrl;
  final String token;
  final String name;
  final String deviceId;
  final String role;
  Json toJson() => {'baseUrl': baseUrl, 'token': token, 'name': name,
    'deviceId': deviceId, 'role': role};
  factory SavedConnection.fromJson(Json json) => SavedConnection(
    PairingPayload.normalizeHost(json['baseUrl'] as String),
    json['token'] as String, json['name'] as String,
    json['deviceId'] as String, json['role'] as String? ?? 'guest',
  );
}
