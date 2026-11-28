# ATFUTA Remote — Flutter foundation

Trạng thái: **Flutter analyzer, 10 unit/widget tests và build APK debug đã PASS trên Windows** với Flutter 3.50.1/Dart 3.14.0 portable. APK sau bản sửa đồng bộ stateVersion đã kiểm tra cấu trúc, package ID và chữ ký. Chưa kiểm thử thiết bị thật. Đây là bản phát triển 0.1.0.

## APK phát triển đã tạo

- File tại monorepo root: `releases/ATFUTA-Karaoke-Remote-v0.1.0-development.apk`.
- Package `studio.atfuta.atfuta_remote`, version `0.1.0` (code 1), Android API 24+; target SDK 36.
- Hỗ trợ `arm64-v8a`, `armeabi-v7a` và `x86_64`; dung lượng 202,016,385 bytes.
- SHA256: `bac13fd001b43d1634413f3ffc1dc7a401a79a6e2de5eb726ea590dc6a47fc6e`.
- `apksigner verify --print-certs` thành công; certificate **Android Debug**. Đây là APK để kiểm thử, chưa phải bản production có khóa ký phát hành riêng.
- Native Gradle template hiện vẫn có fallback ký debug cho release. Trước phát hành production phải cấu hình khóa ký riêng và bỏ fallback này; không có signing guard được triển khai trong bản bàn giao hiện tại.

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

- Form nhập IPv4 LAN/cổng, tên người hát và mã tham gia; validate QR JSON `{url,pairingToken}` hoặc `{baseUrl,pairingToken}`.
- Camera QR qua Mobile Scanner, discovery `_atfuta._tcp.local` qua multicast DNS; fallback nhập tay khi AP isolation hoặc host chưa quảng bá mDNS.
- Bearer session trong secure storage, khôi phục host sau mở lại, Socket.IO websocket reconnect, GET state khi reconnect.
- Tìm kiếm qua Host, debounce 650ms, bỏ kết quả tìm cũ khi truy vấn đổi; thêm bài sau xác nhận server.
- Nhận Android Share Intent text/plain từ YouTube; chỉ nhận diện URL video hợp lệ, chuyển sang Tìm bài sau khi kết nối phòng. Không tự thêm bài hoặc phát nhạc từ share.
- Không cần YouTube Data API Key để thêm video đã biết: nhập từ khóa, bấm **Tìm trên YouTube** để mở YouTube chính thức; sao chép liên kết video, dán vào ô tìm và bấm **Thêm bài từ liên kết / mã video**. App gửi video ID tới Host queue, không scrape YouTube hoặc gọi API riêng. Tên/thời lượng có thể chưa có; khả năng phát tùy quyền nhúng và hạn chế của video.
- Queue revision, retry một lần khi HTTP 409 với cùng idempotency key, xóa bài của mình; server vẫn kiểm quyền.
- Snapshot giữ `stateVersion` và revision để phản hồi HTTP đến trễ không khôi phục queue hoặc quyền đã bị thu hồi. Phản hồi từ API/kết nối đã thay thế bị bỏ qua.
- Wire DTO dùng `lib/generated/protocol_models.dart`, sinh từ Zod contract `packages/protocol/src/index.ts`; domain factories chỉ chuyển từ typed wire DTO. Chạy `node scripts/generate-protocol.mjs --check` ở monorepo root để kiểm tra sai lệch file sinh.
- Màn hình trang chủ, hàng chờ, remote, cá nhân; guest thấy nút điều khiển bị vô hiệu hóa.

## Chưa hoàn thành / NOT_VERIFIED

- `flutter pub get` đã PASS và có `pubspec.lock`; `flutter analyze --no-pub` PASS, `flutter test --no-pub` 10/10 PASS. SDK portable đã cài và kiểm tra tại `D:/atfuta-karaoke-sdk`.
- QR camera, quyền camera, Android secure storage, mDNS/multicast lock, reconnect qua Wi-Fi và 10 thiết bị: chưa kiểm thử trên emulator/thiết bị thật.
- Share Intent có source nhưng chưa kiểm thử cold/warm launch; tìm playlist, phân trang, favorites/history, profile avatar, drag reorder, volume/seek/fullscreen chưa triển khai trong foundation này.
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

UI áp dụng quy tắc mặc định từ skill ui-ux-pro-max: Material controls có tên/tooltip, SafeArea, danh sách cuộn, nút 48dp và label form rõ. Truy vấn design-system bị lean-ctx chặn do nhận diện `-p` là inline code; không có kết quả database nào được áp dụng. Contrast, text scale, màn hình nhỏ/landscape chưa được render để xác minh.
