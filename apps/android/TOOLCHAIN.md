# Android toolchain và kiểm chứng 0.2 — 28/11/2026

## Kết quả hiện tại: 0.2.0

- Flutter 3.50.1/Dart 3.14.0 portable, JDK 17.0.21.1+2.
- Analyzer: PASS, 0 issues, 13.0 giây. Flutter unit/widget tests: 21/21 PASS.
- Build debug: PASS, Gradle 248.4 giây. Artifact: `releases/ATFUTA-Karaoke-Remote-v0.2.0-development.apk` tại monorepo root.
- Dung lượng: 188,670,928 bytes; SHA256 `efa4c7497f6dc7b01c5d9b6ea8090db63584d868056d9d5dea0db787695234ba`.
- Manifest: package `studio.atfuta.atfuta_remote`, version 0.2.0/code 2, minSdk 24, targetSdk 36.
- ZIP, manifest/classes/resources, ba ABI Flutter và chữ ký Android Debug: PASS. Certificate SHA256 giống 0.1: `bb4240f7c92d14417994249a8424d77d5ffb343e3f6c4edb6ef8c85f00608294`.
- DEX class definitions: có `GeneratedPluginRegistrant`, camera, secure storage, WebView, MainActivity và native mute bridge; tất cả PASS.
- Cài/nâng cấp, QR camera, secure storage Android 11, WebView mute và LAN trên điện thoại thật: **NOT_VERIFIED**. Các test scanner dùng fake platform và test chọn bài dùng fake service; không phải kết quả vật lý.

## Nguyên nhân lỗi APK 0.1

Direct Node fs xác nhận 0.1 chưa có `.flutter-plugins-dependencies` hoặc registrant source. Đọc DEX class definitions của APK 0.1 xác nhận thiếu registrant, MobileScannerPlugin và FlutterSecureStoragePlugin. Build 0.1 đã kiểm tra ZIP/package/chữ ký nhưng bỏ sót native plugin, nên các kết quả đó không chứng minh camera hoặc secure storage hoạt động.

Host Android được tạo sau lần `pub get` đầu tiên, các lần build tiếp theo dùng `--no-pub`. Sau khi chạy `pub get` với Android host đã có, metadata và registrant được sinh đúng. Build runner 0.2 luôn chạy `pub get`, strict preflight registrant, và strict kiểm tra DEX sau build; bước inspect APK cũng bắt buộc kiểm tra này. Báo cáo chẩn đoán APK cũ: `.artifacts/native-plugins-v0.1-diagnosis.json`.

## Quan sát môi trường

- `Get-Command flutter,dart`: không có kết quả, exit 1.
- Không thấy SDK tại `C:/flutter`, `C:/src/flutter`, `D:/flutter`, `D:/tools/flutter`, `C:/Users/william_cuong/AppData/Local/Android/Sdk`, `C:/Android/Sdk`, `D:/Android/Sdk` hoặc Android Studio trong Program Files.
- `java -version`: Java 1.8.0_381, 32-bit Client VM; đây là JRE cũ, không thay thế JDK mà Gradle Android cần.
- D: còn khoảng 197.7 GB; C: còn khoảng 10.1 GB tại lúc kiểm tra. Cache build nên ở D: nếu bổ sung toolchain.
- Ở lần kiểm tra ban đầu chưa có công cụ portable hoặc license được chấp nhận. Các cập nhật và sự đồng ý của người dùng được ghi bên dưới. Không đổi biến môi trường cấp hệ thống.

## Nguồn chính thức đã đối chiếu

- [Flutter manual install](https://docs.flutter.dev/install/manual): ví dụ bundle Windows `flutter_windows_3.50.0-stable.zip`; khuyến nghị SDK ở đường dẫn không chứa khoảng trắng. Workspace hiện tại chứa khoảng trắng, nên cần đánh giá đường dẫn portable trước khi tải.
- [Flutter release metadata](https://storage.googleapis.com/flutter_infra_release/flutter/releases/releases_windows.json): nguồn chuẩn để chọn `current_release.stable`, lấy archive và SHA256. Web fetch không truy cập được URL trong phiên này; lean-ctx chặn `Invoke-RestMethod` theo allowlist. Chưa xác minh hash hoặc kích thước Flutter archive, không ghi số đoán như số chính xác.
- [Flutter stable Android defaults](https://raw.githubusercontent.com/flutter/flutter/stable/packages/flutter_tools/lib/src/android/gradle_utils.dart): compile/target SDK 36, minSdk 24, NDK 28.2.13676358, Java tối thiểu 17 tại lúc tra. Khi bootstrap phải dùng defaults của đúng Flutter version tải về; nhánh stable có thể đổi.
- [Android command-line tools](https://developer.android.com/studio): Windows ZIP `https://dl.google.com/android/repository/commandlinetools-win-15859902_latest.zip`, 155.7 MB, SHA256 `90ae805d20434428bffcb699c290860f19bb5f66a67e6b330067e3de801fb04a`.

## Dung lượng và điều kiện

Dung lượng command-line ZIP ở trên là số từ trang Android. Chưa có phép đo tổng dung lượng tất cả công cụ và cache. Dự trù **15–25 GB** để tải, giải nén, cache và build không emulator là ước lượng kỹ thuật, không phải tổng chính xác. Emulator/system image sẽ cần thêm dung lượng. Không cần emulator để chạy analyzer/widget tests hoặc build debug APK.

Chỉ Flutter SDK là đủ để bắt đầu `pub get`, analyzer và Flutter tests. Build APK còn cần JDK tương thích, Android SDK platform/build-tools và license được người có thẩm quyền chấp nhận. Không tự chạy `yes | sdkmanager --licenses`.

## Cập nhật portable downloads

Đã tải và kiểm tra SHA256 thành công trong workspace, không dùng installer cấp hệ thống:

| Archive | Bytes đo thực tế | SHA256 khớp nguồn chính thức |
|---|---:|---|
| `.local-tools/android-commandlinetools.zip` | 155655386 | `90ae805d20434428bffcb699c290860f19bb5f66a67e6b330067e3de801fb04a` |
| `.local-tools/jdk/temurin17.zip` | 191150540 | `eafba0944f777abdc74d5aad16049c9b5a1275b6ce99e2939ba9f7f3e6f08c87` |

JDK là [Eclipse Temurin 17.0.21.1+2 Windows x64 ZIP](https://api.adoptium.net/v3/assets/latest/17/hotspot?architecture=x64&image_type=jdk&os=windows&vendor=eclipse), được đối chiếu API Adoptium trước tải.

Giải nén bằng `Expand-Archive` và sao chép `Copy-Item` ban đầu bị hook chặn. Sau khi người dùng cho phép từng lệnh, hai ZIP đã giải nén thành công và CLI đã được sao chép vào cấu trúc chuẩn. JDK nằm tại `.local-tools/jdk/jdk-17.0.21.1+2`; command-line tools revision 22.0 ban đầu ở `.local-tools/android-sdk/cmdline-tools/latest`, sau đó sao chép vào SDK portable được cấp quyền riêng.

Đã chạy SDKManagerCli bằng full path Java portable để xem trạng thái license: ban đầu 8/8 chưa chấp nhận, prompt review nhận EOF. Sau khi trích nguyên văn `android-sdk-license` vào `ANDROID-SDK-LICENSE.txt`, người dùng đã đồng ý đúng giấy phép này. Director cài SDK tại đường dẫn portable không có khoảng trắng `D:/atfuta-karaoke-sdk` bằng script chỉ chấp nhận đúng văn bản đã xem. Audit `artifacts/android-sdk-install.json` xác nhận `acceptedLicense: android-sdk-license`, `unexpectedLicense: false`, exit 0. Không chấp nhận 7 giấy phép không liên quan. Nguồn hướng dẫn chính thức: [sdkmanager — Accept licenses](https://developer.android.com/tools/sdkmanager).

Đã kiểm tra `source.properties`: Platform API 36 r2, Build Tools 36.0.0, Platform Tools 37.0.3, NDK 28.2.13676358. Đường dẫn SDK ngoài workspace đã được người dùng cho phép; không cài công cụ cấp hệ thống hoặc đổi PATH toàn cục.

Build native plugin 0.2 tự yêu cầu thêm SDK Platform 35 và CMake 3.22.1. Gradle cài chúng trong cùng SDK portable, kiểm tra giấy phép tiêu chuẩn đã có; không chấp nhận thỏa thuận mới hoặc 7 giấy phép không liên quan.

## Milestone 0.1 — kết quả lịch sử

- Flutter 3.50.1 stable/Dart 3.14.0 portable đã bootstrap bởi Director.
- `flutter pub get`: PASS, 77 dependency resolve và lockfile tạo thành công.
- `flutter analyze --no-pub`: PASS, không còn issue; lần kiểm tra sau sửa stateVersion mất 17.0 giây.
- `flutter test --no-pub`: PASS, 10 tests, gồm phản hồi HTTP đến sai thứ tự và phản hồi từ controller đã thay thế.
- Android host chính thức đã sinh và áp manifest/native channels. Build APK debug đầu tiên PASS (Gradle 588 giây); build lại sau sửa stateVersion PASS (Gradle 16.8 giây).
- Flutter SDK source kiểm tra SDK path chứa khoảng trắng và báo không hỗ trợ NDK. Director đã giải quyết bằng SDK portable tại `D:/atfuta-karaoke-sdk` được cấp quyền riêng.

## Kiểm tra APK 0.1 — chưa kiểm native plugin tại thời điểm đó

`scripts/inspect-apk.mjs` đã kiểm tra ZIP central directory, AndroidManifest/classes/resources, ba thư viện Flutter native ABI, package ID qua Android `aapt` và chữ ký qua `apksigner`. Các bước đều PASS.

Kết quả lịch sử dưới đây chỉ áp dụng các kiểm tra vừa nêu. 0.1 đã được thay thế bởi 0.2 vì thiếu native plugin. Script inspect hiện tại đã bổ sung kiểm tra plugin DEX bắt buộc.

- File bàn giao: `releases/ATFUTA-Karaoke-Remote-v0.1.0-development.apk` tại monorepo root.
- Dung lượng: 202,016,385 bytes; SHA256 `bac13fd001b43d1634413f3ffc1dc7a401a79a6e2de5eb726ea590dc6a47fc6e`.
- Version 0.1.0/code 1, minSdk 24, targetSdk 36, label ATFUTA Remote.
- Chữ ký: Android Debug; chưa phải khóa ký production.
- Log và report thực tế ở `.artifacts/build-apk.json`, `.artifacts/apk-inspection.json`, `.artifacts/apk-badging.txt`, `.artifacts/apk-signing.txt` trong module Android.
- Cài đặt/chạy trên điện thoại, camera QR, secure storage Android, chia sẻ từ YouTube, LAN/mDNS và reconnect trên thiết bị thật: **NOT_VERIFIED**. Unit/widget tests và kiểm tra APK không thay thế những bài kiểm thử này.

## Review source

Đã đối chiếu API MobileScanner errorBuilder 2 đối số, Socket.IO OptionBuilder websocket/auth/reconnection và multicast_dns lookup timeout theo API docs package chính thức. Đã sửa nhánh lỗi lưu phiên để form không mắc kẹt ở trạng thái bận.

Root đã thêm generator Zod sang Dart wire DTO; domain models sử dụng file sinh. 0.2 bổ sung kiểm thử thật ở cấp Dart cho fallback session trong RAM khi secure storage lỗi, phân biệt parse/network/storage, mặc định port 3210, mã phòng 6 số, camera permission/lifecycle, lựa chọn video/metadata đến sai thứ tự và không tự enqueue trước xác nhận.

WebView packages được pin 4.14.1; AndroidX WebKit 1.18.0. Mute dùng public `webViewIdentifier`, `WebViewFlutterAndroidExternalApi.getWebView(FlutterPluginBinding,id)` và feature-gated `WebViewCompat.setAudioMuted` trước khi tải trang từ xa. Không có DOM scraping hoặc JavaScript injection. SDK công bố API này được đối chiếu trước triển khai; khả năng mute trên Android System WebView của thiết bị người dùng vẫn cần kiểm tra thật.
