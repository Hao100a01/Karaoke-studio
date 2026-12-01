# ATFUTA Karaoke 0.4 — Android TV Host và Remote preview

**0.4.0/code 6:** APK dùng chung cho TV Box và điện thoại. TV chọn **Mở phòng trên TV Box / thiết bị này**, điện thoại quét QR/nhập mã để chọn/chèn bài và điều khiển. Server Dart/SQLite chạy trong APK, không cần PC/Termux; giữ app Host ở phía trước. Điện thoại cần APK 0.4 để dùng polling TV Host; vẫn tương thích Host desktop. Analyzer 0 issue, 46 tests, debug build/signature/native SQLite/WebView DEX PASS local. Mục tiêu nghiệm thu Android 10+; chưa có bằng chứng TV Box/HDMI/YouTube vật lý. [Hướng dẫn](../../docs/user-guide/MULTIPLATFORM-HOST.md) · [Release](../../docs/releases/0.4.0.md). Các phần phiên bản bên dưới giữ lại làm lịch sử.

**0.3.3:** bỏ nút Bài trước. Cập nhật cùng Host 0.3.3 để chỉ phát tiến và ngừng ghi lịch sử bài đã phát. [APK/bản Windows](../../docs/releases/0.3.3.md). Các ghi chú phiên bản dưới đây là lịch sử.

**Android hiện tại 0.3.1/code 4 (30/11):** sửa WebView không hỗ trợ mute, điều khiển cố định trên thanh điều hướng và nút Chèn bài trong Hàng chờ. Tương thích Host 0.3.0; chỉ cập nhật APK. Analyzer 0 issue, 29 tests/build/signature/DEX PASS. [Bản cài và hướng dẫn](../../docs/releases/0.3.1-android.md), [manifest/bằng chứng](../../docs/testing/evidence/0.3.1-android/manifest.json). Các bản 0.3.0/0.2 bên dưới là lịch sử.

**0.3 hiện tại:** tìm trực tiếp trên trang YouTube trong app, chạm video tự thêm và đóng sau Host xác nhận. Đã gỡ tìm kiếm Data API và nút mở browser ngoài. Analyzer không issue, 23 tests/build/signature/DEX PASS. APK: `releases/ATFUTA-Karaoke-Remote-v0.3.0-development.apk` tại root; version 0.3.0/code 3, 223,453,112 bytes, SHA256 `54ac7afab9d307cfde3d016f69c2d6a08a10322ea8925def5c9936ac0b9389ca`. Xem [release 0.3](../../docs/releases/0.3.0.md). Android 11 vật lý vẫn NOT_VERIFIED. Phần 0.2 bên dưới là lịch sử.

Trạng thái: **Flutter analyzer, 21 unit/widget tests và build APK debug đã PASS trên Windows** với Flutter 3.50.1/Dart 3.14.0 portable. Đã kiểm tra cả các class native plugin bên trong DEX của APK. Android 11, camera và mạng LAN vẫn cần kiểm thử lại trên điện thoại thật.

## APK phát triển đã tạo

- File tại monorepo root: `releases/ATFUTA-Karaoke-Remote-v0.2.0-development.apk`.
- Package `studio.atfuta.atfuta_remote`, version `0.2.0` (code 2), Android API 24+; target SDK 36.
- Hỗ trợ `arm64-v8a`, `armeabi-v7a` và `x86_64`; dung lượng 188,670,928 bytes.
- SHA256: `efa4c7497f6dc7b01c5d9b6ea8090db63584d868056d9d5dea0db787695234ba`.
- `apksigner verify --print-certs` thành công; certificate **Android Debug**. Đây là APK để kiểm thử, chưa phải bản production có khóa ký phát hành riêng.
- Native Gradle template hiện vẫn có fallback ký debug cho release. Trước phát hành production phải cấu hình khóa ký riêng và bỏ fallback này; không có signing guard được triển khai trong bản bàn giao hiện tại.

Certificate SHA256 của 0.2 giống 0.1: `bb4240f7c92d14417994249a8424d77d5ffb343e3f6c4edb6ef8c85f00608294`. APK có thể dùng để nâng cấp cùng package; chưa xác minh thao tác nâng cấp thực tế trên điện thoại.

## Lỗi 0.1 đã xác định và sửa

APK 0.1 thiếu `GeneratedPluginRegistrant`, plugin camera và plugin secure storage. Đã xác nhận bằng đọc class definitions trong DEX, không chỉ tìm file bị Git ignore. Host Android được tạo sau lần `pub get` đầu tiên, còn build dùng `--no-pub`, nên native plugin chưa được sinh/đóng gói. Đây là lỗi đóng gói chung khớp hai hiện tượng camera không mở và ghi phiên thất bại.

Build runner 0.2 luôn chạy `pub get` trước, kiểm tra registrant, rồi kiểm tra class native trong APK sau build. APK 0.2 có đầy đủ registrant, camera, secure storage, WebView và cầu nối mute native. Nếu điện thoại vẫn không ghi được secure storage, app giữ phiên trong RAM và thông báo rõ; không ghi token ra file văn bản.

## Kết nối và chọn bài

1. Mở Windows Host 0.2, dùng IP Wi-Fi thật của PC và mã phòng mới có hiệu lực 2 phút.
2. Trên Android 0.2, quét QR hoặc nhập IP cùng mã 6 số. Chỉ nhập IP sẽ dùng cổng 3210; cổng khác phải nhập rõ. Nút **Kiểm tra kết nối tới PC** phân biệt mạng không tới Host với mã phòng sai/hết hạn.
3. Nếu camera bị từ chối, chọn **Mở quyền ứng dụng**, bật Camera rồi quay lại; cũng có nút thử mở lại và nhập mã phòng thay thế.
4. Trong **Tìm bài**, nhập từ khóa rồi bấm **Tìm và chọn bài trong ứng dụng**. Duyệt giao diện YouTube chính thức, chạm một video để chọn, kiểm tra tên bài và bấm **Thêm bài đang chọn**. Không cần sao chép liên kết.
5. Điện thoại chỉ duyệt/chọn bài trong browser được mute native. Máy tính phát nhạc. Nếu Android System WebView chưa hỗ trợ mute, app không tải YouTube và yêu cầu cập nhật WebView; cách dán liên kết vẫn có sẵn.

## Chuẩn bị và chạy

Cài Flutter stable có Dart >=3.12, Android SDK và Java theo `flutter doctor`. Không có công cụ nào được tự cài cấp hệ thống trong phiên phát triển này.

Tại `apps/android`, nếu chưa có thư mục native `android`, chạy `.\bootstrap-android.ps1` một lần. Checkout hiện tại đã có native host; tiếp tục:

```powershell
flutter pub get
flutter analyze
flutter test
flutter build apk --debug
flutter run
```

Script tạo Android host từ template của Flutter đang cài vào `.platform-bootstrap`, sao chép cấu trúc native rồi áp manifest và MainActivity của dự án. Nó từ chối ghi đè thư mục `android` hiện có. Cấu trúc Gradle/wrapper được tạo bởi Flutter chính thức, không dùng wrapper giả. Sau lần đầu, commit cấu trúc native và `pubspec.lock` đã resolve. Script giữ thư mục tạm để có thể kiểm tra thay vì tự xóa dữ liệu.

Native host đã được tạo với Flutter 3.50.1, minSdk 24 theo template hiện hành. Chưa có signing key phát hành. APK debug đã build thành công tại `build/app/outputs/flutter-apk/app-debug.apk` và sao chép sang tên file phát triển ở trên.

## Chức năng đã viết

- Form IPv4 LAN/cổng, tên người hát, mã 6 số hoặc token QR; chuẩn hóa khoảng trắng, mặc định cổng 3210, nhận liên kết health của Host và từ chối địa chỉ loopback của điện thoại.
- Camera QR qua Mobile Scanner: controller/lifecycle rõ ràng, không mở hai phiên trong lúc xin quyền, có retry, mở quyền ứng dụng và mã chẩn đoán lỗi. Discovery `_atfuta._tcp.local` qua multicast DNS; nhập tay vẫn có khi AP isolation hoặc host chưa quảng bá mDNS.
- Bearer session trong secure storage, khôi phục host sau mở lại, Socket.IO websocket reconnect, GET state khi reconnect.
- Tìm trên YouTube trong WebView; chạm video tự gửi tới Host và đóng trình chọn sau xác nhận, chống sự kiện URL trùng.
- Nhận Android Share Intent text/plain từ YouTube; chỉ nhận diện URL video hợp lệ, chuyển sang Tìm bài sau khi kết nối phòng. Không tự thêm bài hoặc phát nhạc từ share.
- Không còn tìm kiếm Data API hoặc key. WebView chính thức không đọc DOM, trích danh sách kết quả hoặc chèn JavaScript/nút vào YouTube. ID đã chọn được gửi tới Host lấy tên oEmbed rồi tự thêm queue. Thời lượng chưa có được coi là chưa biết.
- Mute bằng `WebViewCompat.setAudioMuted` qua API native public của plugin, kiểm tra hỗ trợ trước lần tải trang đầu tiên. Giao diện/branding/ads của YouTube không bị che hoặc thay đổi.
- Queue revision, retry một lần khi HTTP 409 với cùng idempotency key, xóa bài của mình; server vẫn kiểm quyền.
- Snapshot giữ `stateVersion` và revision để phản hồi HTTP đến trễ không khôi phục queue hoặc quyền đã bị thu hồi. Phản hồi từ API/kết nối đã thay thế bị bỏ qua.
- Wire DTO dùng `lib/generated/protocol_models.dart`, sinh từ Zod contract `packages/protocol/src/index.ts`; domain factories chỉ chuyển từ typed wire DTO. Chạy `node scripts/generate-protocol.mjs --check` ở monorepo root để kiểm tra sai lệch file sinh.
- Màn hình trang chủ, hàng chờ, remote, cá nhân; guest thấy nút điều khiển bị vô hiệu hóa.

## Chưa hoàn thành / NOT_VERIFIED

- `flutter pub get` đã PASS và có `pubspec.lock`; analyzer 0 issues (13.0 giây), 21/21 tests PASS; native build 248.4 giây và kiểm tra APK/DEX/chữ ký PASS. SDK portable tại `D:/atfuta-karaoke-sdk` chỉ dùng giấy phép Android SDK tiêu chuẩn đã được người dùng đồng ý.
- QR camera, quyền camera, Android secure storage, mDNS/multicast lock, reconnect qua Wi-Fi và 10 thiết bị: chưa kiểm thử trên emulator/thiết bị thật.
- Share Intent có source nhưng chưa kiểm thử cold/warm launch; tìm playlist, phân trang, favorites/history, profile avatar, drag reorder, volume/seek/fullscreen chưa triển khai trong foundation này.
- Duyệt YouTube, tính năng mute native trên Android System WebView của máy người dùng và thao tác thêm bài từ browser: chưa kiểm thử end-to-end trên điện thoại thật. Các test metadata/selection dùng fake service có kiểm soát, không được coi là kiểm thử YouTube vật lý.
- Role đã theo snapshot máy chủ và cập nhật khi có `device:updated`; host cấp admin sẽ bật điều khiển, thu hồi sẽ tắt ngay sau đồng bộ. Refresh token và lưu pending mutation khi request timeout chưa triển khai; khi HTTP 401, rời phòng và quét QR mới.
- Không có optimistic queue; mất mạng trong lúc mutation có thể khiến kết quả chưa rõ. Làm mới queue trước khi thêm lại để tránh người dùng chủ động tạo lần chọn mới.
- Metadata chỉ do host cung cấp; không có dữ liệu demo hoặc provider giả trong ứng dụng.

## Bảo mật LAN

Manifest cho phép HTTP cho MVP; HTTP không mã hóa bearer token trên đường truyền. Chỉ dùng Wi-Fi riêng đáng tin cậy. Không mở port router. URL từ QR bị giới hạn IPv4 private/loopback và không có credentials/path/query. Mã QR ngắn hạn chỉ đổi lấy guest session; không có API Key hoặc admin token. HTTPS với chứng chỉ tin cậy là công việc trước phát hành rộng rãi.

## Nguồn phiên bản và API

Đã tra pub.dev ngày 28/11/2026, pin phiên bản trực tiếp và resolve vào `pubspec.lock`:

- [flutter_riverpod 3.5.0](https://pub.dev/packages/flutter_riverpod/versions) — yêu cầu Dart >=3.12.
- [dio 5.11.1](https://pub.dev/packages/dio), [Socket.IO client 3.1.6](https://pub.dev/packages/socket_io_client) — websocket transport cho Flutter native.
- [mobile_scanner 7.5.0](https://pub.dev/packages/mobile_scanner), [multicast_dns 0.3.3+1](https://pub.dev/packages/multicast_dns).
- [flutter_secure_storage 11.2.0](https://pub.dev/packages/flutter_secure_storage) — lưu session, Android backup tắt trong manifest.
- [material_ui 1.11.1](https://pub.dev/packages/material_ui) — thư viện Material chính thức tách khỏi Flutter core; có bridge tương thích tạm thời vì mobile_scanner 7.5.0 còn dùng Material import cũ. Chỉ tắt cảnh báo deprecation của bridge theo hướng dẫn migration chính thức; analyzer không còn issue.
- [webview_flutter 4.14.1](https://pub.dev/packages/webview_flutter), [webview_flutter_android 4.14.1](https://pub.dev/packages/webview_flutter_android) — dùng public `webViewIdentifier`/`WebViewFlutterAndroidExternalApi`, không truy cập API nội bộ của plugin.
- [AndroidX WebKit 1.18.0](https://developer.android.com/jetpack/androidx/releases/webkit), [WebViewCompat mute API](https://developer.android.com/reference/androidx/webkit/WebViewCompat#setAudioMuted(android.webkit.WebView,boolean)).

UI dùng control Material có label/tooltip, SafeArea, danh sách cuộn và nút 48dp. Contrast, TalkBack, text scale lớn và landscape trên thiết bị thật chưa được xác minh.
