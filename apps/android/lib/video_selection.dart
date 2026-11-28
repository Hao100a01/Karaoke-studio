import 'package:flutter/foundation.dart';
import 'models.dart';

Uri youtubeSearchUri(String query) => Uri.https('www.youtube.com', '/results', {
  'search_query': RegExp('karaoke', caseSensitive: false).hasMatch(query) ? query.trim() : '${query.trim()} karaoke',
  'hl': 'vi',
});

bool isYoutubeBrowserUrl(String url) {
  final uri = Uri.tryParse(url);
  return uri != null && uri.scheme == 'https' && uri.userInfo.isEmpty &&
    ['www.youtube.com', 'youtube.com', 'm.youtube.com', 'consent.youtube.com', 'consent.google.com'].contains(uri.host);
}

class VideoSelectionController extends ChangeNotifier {
  VideoSelectionController({required this.loadVideo, required this.addVideo});
  final Future<Song> Function(String videoId) loadVideo;
  final Future<void> Function(Song song) addVideo;
  Song? selected;
  bool loading = false;
  bool adding = false;
  String? error;
  int _request = 0;
  bool _disposed = false;
  bool _choosing = false;

  Future<bool> selectAndAdd(String url) async {
    if (_choosing || _disposed) return false;
    _choosing = true;
    try {
      if (!await selectNavigation(url) || _disposed) return false;
      return await addSelected();
    } finally { _choosing = false; }
  }

  Future<bool> selectNavigation(String url) async {
    if (!isYoutubeBrowserUrl(url)) return false;
    final id = youtubeVideoId(url);
    if (id == null) return false;
    final request = ++_request;
    selected = Song(videoId: id, title: 'Video YouTube · $id');
    loading = true;
    error = null;
    notifyListeners();
    try {
      final metadata = await loadVideo(id);
      if (!_disposed && request == _request) selected = metadata;
    } catch (_) {
      if (!_disposed && request == _request) {
        error = 'Đã chọn video nhưng chưa lấy được tên bài. Kiểm tra Internet của PC hoặc cập nhật ATFUTA Host 0.2.';
      }
    } finally {
      if (!_disposed && request == _request) { loading = false; notifyListeners(); }
    }
    return true;
  }

  Future<bool> addSelected() async {
    final song = selected;
    if (song == null || loading || adding || _disposed) return false;
    adding = true;
    error = null;
    notifyListeners();
    try {
      await addVideo(song);
      return true;
    } catch (_) {
      if (!_disposed) error = 'Chưa thêm được bài. Kiểm tra kết nối phòng rồi thử lại.';
      return false;
    } finally {
      if (!_disposed) { adding = false; notifyListeners(); }
    }
  }

  @override
  void dispose() { _disposed = true; _request++; super.dispose(); }
}
