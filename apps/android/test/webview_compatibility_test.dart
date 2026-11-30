import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:atfuta_remote/webview_compatibility.dart';

void main() {
  test('older Android WebView without mute does not block search initialization', () async {
    expect(await optionalWebViewMute(() async => throw PlatformException(code: 'WEBVIEW_MUTE_UNSUPPORTED')), isFalse);
    expect(await optionalWebViewMute(() async => false), isFalse);
  });
  test('uses native mute where available and preserves genuine initialization errors', () async {
    expect(await optionalWebViewMute(() async => true), isTrue);
    expect(optionalWebViewMute(() async => throw PlatformException(code: 'WEBVIEW_NOT_READY')), throwsA(isA<PlatformException>()));
  });
}
