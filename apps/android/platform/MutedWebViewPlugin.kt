package studio.atfuta.atfuta_remote

import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import io.flutter.embedding.engine.plugins.FlutterPlugin
import io.flutter.plugin.common.MethodCall
import io.flutter.plugin.common.MethodChannel
import io.flutter.plugins.webviewflutter.WebViewFlutterAndroidExternalApi

/** Mutes the official plugin's native WebView before any remote page is loaded. */
class MutedWebViewPlugin : FlutterPlugin, MethodChannel.MethodCallHandler {
    private var binding: FlutterPlugin.FlutterPluginBinding? = null
    private var channel: MethodChannel? = null

    override fun onAttachedToEngine(binding: FlutterPlugin.FlutterPluginBinding) {
        this.binding = binding
        channel = MethodChannel(binding.binaryMessenger, "studio.atfuta/webview")
        channel?.setMethodCallHandler(this)
    }

    override fun onMethodCall(call: MethodCall, result: MethodChannel.Result) {
        if (call.method != "muteBeforeNavigation") {
            result.notImplemented()
            return
        }
        val id = (call.arguments as? Number)?.toLong()
        val currentBinding = binding
        if (id == null || currentBinding == null) {
            result.error("WEBVIEW_NOT_READY", "Trình duyệt chưa sẵn sàng.", null)
            return
        }
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.MUTE_AUDIO)) {
            result.error("WEBVIEW_MUTE_UNSUPPORTED", "Cập nhật Android System WebView để dùng chọn bài trong ứng dụng.", null)
            return
        }
        try {
            val webView = WebViewFlutterAndroidExternalApi.getWebView(currentBinding, id)
            if (webView == null) {
                result.error("WEBVIEW_NOT_READY", "Không tìm thấy trình duyệt của ứng dụng.", null)
                return
            }
            WebViewCompat.setAudioMuted(webView, true)
            if (!WebViewCompat.isAudioMuted(webView)) {
                result.error("WEBVIEW_MUTE_FAILED", "Chưa tắt được âm thanh trình duyệt.", null)
                return
            }
            result.success(true)
        } catch (error: Exception) {
            result.error("WEBVIEW_MUTE_FAILED", "Chưa chuẩn bị được trình duyệt chọn bài im lặng.", null)
        }
    }

    override fun onDetachedFromEngine(binding: FlutterPlugin.FlutterPluginBinding) {
        channel?.setMethodCallHandler(null)
        channel = null
        this.binding = null
    }
}
