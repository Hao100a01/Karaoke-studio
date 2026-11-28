# Khả năng kiểm chứng Android — 28/11/2026

## Quan sát môi trường

- `Get-Command flutter,dart`: không có kết quả, exit 1.
- Không thấy SDK tại `C:/flutter`, `C:/src/flutter`, `D:/flutter`, `D:/tools/flutter`, `C:/Users/william_cuong/AppData/Local/Android/Sdk`, `C:/Android/Sdk`, `D:/Android/Sdk` hoặc Android Studio trong Program Files.
- `java -version`: Java 1.8.0_381, 32-bit Client VM; đây là JRE cũ, không thay thế JDK mà Gradle Android cần.
- D: còn khoảng 197.7 GB; C: còn khoảng 10.1 GB tại lúc kiểm tra. Cache build nên ở D: nếu bổ sung toolchain.
- Ở lần kiểm tra ban đầu chưa có công cụ portable; cập nhật tải xuống được ghi bên dưới. Không đổi biến môi trường cấp hệ thống hoặc chấp nhận Android SDK license.

## Nguồn chính thức đã đối chiếu

- [Flutter manual install](https://docs.flutter.dev/install/manual): ví dụ bundle Windows `flutter_windows_3.50.0-stable.zip`; khuyến nghị SDK ở đường dẫn không chứa khoảng trắng. Workspace hiện tại chứa khoảng trắng, nên cần đánh giá đường dẫn portable trước khi tải.
- [Flutter release metadata](https://storage.googleapis.com/flutter_infra_release/flutter/releases/releases_windows.json): nguồn chuẩn để chọn `current_release.stable`, lấy archive và SHA256. Web fetch không truy cập được URL trong phiên này; lean-ctx chặn `Invoke-RestMethod` theo allowlist. Chưa xác minh hash hoặc kích thước Flutter archive, không ghi số đoán như số chính xác.
- [Flutter stable Android defaults](https://raw.githubusercontent.com/flutter/flutter/stable/packages/flutter_tools/lib/src/android/gradle_utils.dart): compile/target SDK36, minSDK24, NDK28.2.13676358, Java tối thiểu17 tại lúc tra. Khi bootstrap phải dùng defaults của đúng Flutter version tải về; nhánh stable có thể đổi.
- [Android command-line tools](https://developer.android.com/studio): Windows ZIP `https://dl.google.com/android/repository/commandlinetools-win-15859902_latest.zip`, 155.7MB, SHA256 `90ae805d20434428bffcb699c290860f19bb5f66a67e6b330067e3de801fb04a`.

## Dung lượng và điều kiện

Dung lượng command-line ZIP ở trên là số từ trang Android. Chưa có phép đo đầy đủ Flutter ZIP, SDK platform/build-tools, NDK, JDK hoặc Gradle caches. Dự trù **15–25GB** để tải, giải nén, cache và build không emulator là ước lượng kỹ thuật, không phải tổng chính xác. Emulator/system image sẽ cần thêm dung lượng. Không cần emulator để chạy analyzer/widget tests hoặc build debug APK.

Chỉ Flutter SDK là đủ để bắt đầu `pub get`, analyzer và Flutter tests. Build APK còn cần JDK tương thích, Android SDK platform/build-tools và license được người có thẩm quyền chấp nhận. Không tự chạy `yes | sdkmanager --licenses`.

## Cập nhật portable downloads

Đã tải và kiểm tra SHA256 thành công trong workspace, không dùng installer cấp hệ thống:

| Archive | Bytes đo thực tế | SHA256 khớp nguồn chính thức |
|---|---:|---|
| `.local-tools/android-commandlinetools.zip` | 155655386 | `90ae805d20434428bffcb699c290860f19bb5f66a67e6b330067e3de801fb04a` |
| `.local-tools/jdk/temurin17.zip` | 191150540 | `eafba0944f777abdc74d5aad16049c9b5a1275b6ce99e2939ba9f7f3e6f08c87` |

JDK là [Eclipse Temurin17.0.21.1+2 Windows x64 ZIP](https://api.adoptium.net/v3/assets/latest/17/hotspot?architecture=x64&image_type=jdk&os=windows&vendor=eclipse), được đối chiếu API Adoptium trước tải.

Giải nén bằng `Expand-Archive` và sao chép `Copy-Item` ban đầu bị hook chặn. Sau khi người dùng cho phép từng lệnh, hai ZIP đã giải nén thành công và CLI đã được sao chép vào cấu trúc chuẩn. JDK nằm tại `.local-tools/jdk/jdk-17.0.21.1+2`; command-line tools revision22.0 ở `.local-tools/android-sdk/cmdline-tools/latest`.

Đã chạy SDKManagerCli bằng full path Java portable để xem trạng thái license:8/8chưa chấp nhận, prompt review nhận EOF, không chấp nhận. Đã trích nguyên văn `android-sdk-license` từ repository chính thức vào `ANDROID-SDK-LICENSE.txt` cho người dùng xem. Người dùng sau đó đồng ý đúng giấy phép Android SDK; chưa ghi acceptance hoặc cài package tại thời điểm cập nhật này. Nguồn hướng dẫn chính thức: [sdkmanager — Accept licenses](https://developer.android.com/tools/sdkmanager).

## Kết quả Flutter đã chạy

- Flutter3.50.1 stable/Dart3.14.0 portable đã bootstrap bởi Director.
- `flutter pub get`: PASS,77dependency resolve và lockfile tạo thành công.
- `flutter analyze --no-pub`: PASS, không còn issue,12.3giây.
- `flutter test --no-pub`: PASS,8tests.
- Android host chính thức đã sinh và áp manifest/native channels; build APK chưa chạy.
- Flutter SDK source kiểm tra SDK path chứa khoảng trắng và báo không hỗ trợ NDK. Đang kiểm tra alias8.3 hoặc đường dẫn portable được cấp quyền trước build.

## Review source

Đã đối chiếu API MobileScanner errorBuilder 2 đối số, Socket.IO OptionBuilder websocket/auth/reconnection và multicast_dns lookup timeout theo API docs package chính thức. Đã sửa nhánh lỗi lưu phiên để form không mắc kẹt ở trạng thái bận.

Đây là review tĩnh, không thay cho Dart analyzer hoặc test. Root đã thêm generator Zod sang Dart wire DTO; domain models sử dụng file sinh, test fixture cập nhật đầy đủ schema. Kiểm tra sinh contract bằng Node không thay thế Dart compile.
