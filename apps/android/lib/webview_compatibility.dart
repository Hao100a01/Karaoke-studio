import 'package:flutter/services.dart';

/// Native mute is optional on older System WebView. Callers must still require
/// a user gesture for media and intercept video selection before navigation.
Future<bool> optionalWebViewMute(Future<bool?> Function() mute) async {
  try { return await mute() == true; }
  on PlatformException catch (error) {
    if (error.code == 'WEBVIEW_MUTE_UNSUPPORTED') return false;
    rethrow;
  }
}
