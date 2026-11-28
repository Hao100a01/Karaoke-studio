import 'dart:async';
import 'package:flutter_test/flutter_test.dart';
import 'package:atfuta_remote/models.dart';
import 'package:atfuta_remote/video_selection.dart';

void main() {
  test('normal YouTube navigation loads Host title but does not enqueue before explicit add', () async {
    final added = <Song>[];
    final selected = VideoSelectionController(
      loadVideo: (id) async => Song(videoId: id, title: 'Tên bài từ metadata Host', channel: 'Kênh karaoke'),
      addVideo: (song) async { added.add(song); });
    addTearDown(selected.dispose);
    expect(await selected.selectNavigation('https://www.youtube.com/watch?v=M7lc1UVf-VE'), isTrue);
    expect(selected.selected?.title, 'Tên bài từ metadata Host');
    expect(added, isEmpty);
    expect(await selected.addSelected(), isTrue);
    expect(added.single.title, 'Tên bài từ metadata Host');
    expect(await selected.selectNavigation('https://youtube.com.evil.test/watch?v=M7lc1UVf-VE'), isFalse);
  });

  test('late metadata cannot overwrite a newer user selection', () async {
    final old = Completer<Song>();
    final selected = VideoSelectionController(loadVideo: (id) => id == 'M7lc1UVf-VE'
      ? old.future : Future.value(Song(videoId: id, title: 'Bài mới')),
      addVideo: (_) async {});
    addTearDown(selected.dispose);
    final pending = selected.selectNavigation('https://www.youtube.com/watch?v=M7lc1UVf-VE');
    await selected.selectNavigation('https://www.youtube.com/watch?v=abcdefghijk');
    old.complete(const Song(videoId: 'M7lc1UVf-VE', title: 'Bài cũ'));
    await pending;
    expect(selected.selected?.videoId, 'abcdefghijk');
    expect(selected.selected?.title, 'Bài mới');
  });

  test('in-app search stays on official HTTPS YouTube and encodes the user query', () {
    final uri = youtubeSearchUri('Một đêm karaoke & bolero');
    expect(uri.host, 'www.youtube.com');
    expect(uri.scheme, 'https');
    expect(uri.queryParameters['search_query'], 'Một đêm karaoke & bolero');
    expect(isYoutubeBrowserUrl('http://www.youtube.com/results'), isFalse);
    expect(isYoutubeBrowserUrl('https://www.youtube.com@evil.test/results'), isFalse);
  });
}
