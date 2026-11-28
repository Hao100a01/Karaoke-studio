import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:atfuta_remote/models.dart';

void main() {
  test('explicit direct add resolves raw ID or video URL without Data API', () {
    expect(youtubeVideoId('  M7lc1UVf-VE  '), 'M7lc1UVf-VE');
    expect(youtubeVideoId('https://youtu.be/M7lc1UVf-VE?si=abc'), 'M7lc1UVf-VE');
    expect(youtubeVideoId('https://www.youtube.com/watch?v=M7lc1UVf-VE&list=example'), 'M7lc1UVf-VE');
    expect(youtubeVideoId('https://youtube.com.evil.test/watch?v=M7lc1UVf-VE'), isNull);
    expect(youtubeVideoId('không phải URL'), isNull);
    expect(youtubeVideoId('short-id'), isNull);
  });
  test('Android shares accept YouTube video links and reject hostile hosts', () {
    expect(sharedYoutubeQuery('Hát bài này https://youtu.be/M7lc1UVf-VE?si=example'),
      'https://www.youtube.com/watch?v=M7lc1UVf-VE');
    expect(sharedYoutubeQuery('https://www.youtube.com/shorts/M7lc1UVf-VE'),
      'https://www.youtube.com/watch?v=M7lc1UVf-VE');
    expect(sharedYoutubeQuery('https://youtube.com.evil.test/watch?v=M7lc1UVf-VE'), isNull);
    expect(sharedYoutubeQuery('https://youtube.com@evil.test/watch?v=M7lc1UVf-VE'), isNull);
    expect(sharedYoutubeQuery('http://192.168.1.2:3210/api/v1/queue'), isNull);
  });
  group('untrusted pairing input', () {
    test('accepts private IPv4 and retains port', () {
      expect(PairingPayload.normalizeHost('192.168.1.20:3210'), 'http://192.168.1.20:3210');
      final payload = PairingPayload.parse(jsonEncode({
        'url': 'http://10.0.0.2:3210', 'pairingToken': 'one-time-secret-for-tests-only',
      }));
      expect(payload.baseUrl, 'http://10.0.0.2:3210');
      expect(payload.pairingToken, 'one-time-secret-for-tests-only');
    });
    test('manual IPv4 defaults to Host port and normalizes health links', () {
      expect(PairingPayload.normalizeHost('10.0.4.253'), 'http://10.0.4.253:3210');
      expect(PairingPayload.normalizeHost('http://10.0.4.253'), 'http://10.0.4.253:3210');
      expect(PairingPayload.normalizeHost(' http://10.0.4.253:4321/api/v1/health '), 'http://10.0.4.253:4321');
      expect(() => PairingPayload.normalizeHost('127.0.0.1:3210'), throwsFormatException);
    });
    test('short room codes tolerate copied whitespace without changing long tokens', () {
      expect(PairingPayload.normalizePairingCredential(' 123 456\n'), '123456');
      expect(PairingPayload.normalizePairingCredential('123-456'), '123456');
      expect(PairingPayload.normalizePairingCredential('a-long_token-for-tests-123'), 'a-long_token-for-tests-123');
      expect(() => PairingPayload.normalizePairingCredential('12345'), throwsFormatException);
    });
    test('rejects public hosts, credentials, paths and malformed payloads', () {
      for (final host in ['https://example.com', '8.8.8.8:80',
        'http://name:secret@192.168.1.2:3210', 'http://192.168.1.2:3210/api',
        'http://192.168.1.2:3210?token=secret', '192.168.1.999:3210', '172.32.0.1:3210']) {
        expect(() => PairingPayload.normalizeHost(host), throwsFormatException);
      }
      expect(() => PairingPayload.parse('[]'), throwsFormatException);
      expect(() => PairingPayload.parse('{"url":"http://192.168.1.2"}'), throwsFormatException);
    });
  });
  test('queue identity remains distinct when the same video is selected twice', () {
    final snapshot = RoomSnapshot.fromJson({
      'revision': 12, 'devices': <Json>[],
      'player': {'state': 'IDLE', 'current': null, 'positionSeconds': 0,
        'durationSeconds': 0, 'volume': 50, 'muted': false, 'commandId': '',
        'commandAction': 'NONE', 'desiredState': 'IDLE'},
      'queue': [for (final id in ['queue-1', 'queue-2']) {
        'id': id, 'videoId': 'M7lc1UVf-VE', 'title': 'Video',
        'deviceId': 'device-1', 'requestedBy': 'Lan', 'channel': 'YouTube',
        'thumbnail': '', 'durationSeconds': 100, 'addedAt': '2026-11-28T00:00:00.000Z',
      }],
    });
    expect(snapshot.revision, 12);
    expect(snapshot.queue.map((item) => item.id).toSet().length, 2);
    expect(snapshot.queue[0].song.videoId, snapshot.queue[1].song.videoId);
  });
  test('generated protocol rejects unsupported player states', () {
    expect(() => RoomSnapshot.fromJson({
      'revision': 0, 'queue': <Json>[], 'devices': <Json>[],
      'player': {'state': 'GUESSED_PLAYING', 'current': null, 'positionSeconds': 0,
        'durationSeconds': 0, 'volume': 50, 'muted': false, 'commandId': '',
        'commandAction': 'NONE', 'desiredState': 'IDLE'},
    }), throwsFormatException);
  });
}
