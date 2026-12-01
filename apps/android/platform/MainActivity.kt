package studio.atfuta.atfuta_remote

import android.content.Context
import android.content.Intent
import android.net.wifi.WifiManager
import android.net.Uri
import android.provider.Settings
import android.view.WindowManager
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    private var multicastLock: WifiManager.MulticastLock? = null
    private var shareChannel: MethodChannel? = null
    private var pendingSharedText: String? = null

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "studio.atfuta/host")
            .setMethodCallHandler { call, result ->
                if (call.method == "keepScreenOn") {
                    if (call.arguments == true) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                    else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                    result.success(null)
                } else result.notImplemented()
            }
        if (!flutterEngine.plugins.has(MutedWebViewPlugin::class.java)) {
            flutterEngine.plugins.add(MutedWebViewPlugin())
        }
        pendingSharedText = sharedText(intent)
        shareChannel = MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "studio.atfuta/share")
        shareChannel?.setMethodCallHandler { call, result ->
            if (call.method == "initialSharedText") {
                result.success(pendingSharedText)
                pendingSharedText = null
            } else {
                result.notImplemented()
            }
        }
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "studio.atfuta/camera")
            .setMethodCallHandler { call, result ->
                if (call.method != "openSettings") {
                    result.notImplemented()
                    return@setMethodCallHandler
                }
                try {
                    startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                        Uri.parse("package:$packageName")))
                    result.success(null)
                } catch (error: Exception) {
                    result.error("SETTINGS_UNAVAILABLE", "Không mở được quyền ứng dụng.", null)
                }
            }
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "studio.atfuta/youtube")
            .setMethodCallHandler { call, result ->
                if (call.method != "openYouTubeSearch") {
                    result.notImplemented()
                    return@setMethodCallHandler
                }
                val query = (call.arguments as? String)?.trim()
                if (query.isNullOrEmpty() || query.length > 200) {
                    result.error("INVALID_QUERY", "Nhập từ khóa tìm bài tối đa 200 ký tự.", null)
                    return@setMethodCallHandler
                }
                val search = if (query.contains("karaoke", ignoreCase = true)) query else "$query karaoke"
                val url = Uri.Builder().scheme("https").authority("www.youtube.com")
                    .path("/results").appendQueryParameter("search_query", search).build()
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, url))
                    result.success(null)
                } catch (error: Exception) {
                    result.error("YOUTUBE_UNAVAILABLE", "Không mở được YouTube. Hãy mở trình duyệt để tìm bài.", null)
                }
            }
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "studio.atfuta/network")
            .setMethodCallHandler { call, result ->
                if (call.method != "multicast") {
                    result.notImplemented()
                    return@setMethodCallHandler
                }
                try {
                    if (call.arguments == true) {
                        if (multicastLock == null) {
                            val wifi = applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
                            multicastLock = wifi.createMulticastLock("atfuta.discovery").apply {
                                setReferenceCounted(false)
                            }
                        }
                        if (multicastLock?.isHeld == false) multicastLock?.acquire()
                    } else if (multicastLock?.isHeld == true) {
                        multicastLock?.release()
                    }
                    result.success(null)
                } catch (error: Exception) {
                    result.error("MULTICAST_UNAVAILABLE", "Không thể tìm máy chủ qua Wi-Fi.", null)
                }
            }
    }

    private fun sharedText(source: Intent?): String? {
        if (source?.action != Intent.ACTION_SEND || source.type != "text/plain") return null
        return source.getStringExtra(Intent.EXTRA_TEXT)?.take(2048)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val text = sharedText(intent) ?: return
        shareChannel?.invokeMethod("sharedText", text)
    }

    override fun onDestroy() {
        if (multicastLock?.isHeld == true) multicastLock?.release()
        super.onDestroy()
    }
}
