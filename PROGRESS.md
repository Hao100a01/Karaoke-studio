# Tiến độ và bằng chứng

Ngày: 28/11/2026. Trạng thái sản phẩm: **đang phát triển, chưa production-ready**. Phạm vi kiểm chứng chi tiết ở [báo cáo evidence](docs/testing/EVIDENCE-2026-11-28.md).

## Đã xác minh

- Yêu cầu được đọc từ tệp master prompt người dùng cung cấp.
- Có Node.js v24.22.3 và Git 2.51.0.windows.1 trong kiểm tra môi trường của Director.
- Ban đầu chưa thấy npm/Flutter/Android SDK trong PATH. Đã chuẩn bị npm và Flutter 3.50.1/Dart 3.14 cục bộ; JDK 17/Android CLI đã xác minh. Flutter pub get/analyze và 10 tests PASS. Người dùng đã đồng ý riêng android-sdk-license; SDK tại D:/atfuta-karaoke-sdk cài platform 36, build-tools 36, platform-tools và NDK 28.2 với exit code 0. APK debug cuối build PASS và đã kiểm tra package/chữ ký.
- Đã đọc tài liệu chính thức YouTube IFrame API, Data API search.list, Developer Policies, Required Minimum Functionality và Electron security.
- Đã tạo PRD, kiến trúc mục tiêu, roadmap, ADR, threat model và ma trận nghiệm thu.

## Đã triển khai và kiểm tra phần mềm

- Electron Control Center và cửa sổ playback tách riêng, một player iframe, renderer sandbox; React/TypeScript/Tailwind/Zustand. Không dùng shadcn/ui trong foundation hiện tại.
- Fastify, Socket.IO xác thực, SQLite `node:sqlite`, queue revision/transaction/idempotency, Guest/Host và chặn thiết bị. Search provider dùng API chính thức; chưa nghiệm thu truy vấn key thật.
- Flutter Remote có pairing QR hoặc nhập tay, secure session, tìm qua Host hoặc trình duyệt rồi dán URL, queue/server ACK, Socket.IO reconnect/resync, discovery và cập nhật role. `pub get`/analyzer, 10 unit/widget tests và debug APK build PASS; regression kiểm tra bỏ response HTTP/connection cũ. Chưa chạy trên thiết bị.
- Backend đã bổ sung batch/priority/play-now, standard/fair queue, sessions, favorites/playlists và JSON backup/restore có validation/transaction. Desktop đã có UI thư viện/yêu thích/playlist/session/fair queue và hộp thoại backup/restore. Auth refresh và session stats còn TODO.
- Backend có role Guest/Admin bền vững, Host cấp/thu hồi; Admin điều khiển player và quản lý queue nhưng không có quyền Host cho pairing/device grants/report/backup/sessions. Backend 23 tests PASS; sau sửa edge case player driver, root suite 30 tests PASS.
- Không có API key vẫn dùng được luồng **Tìm trên YouTube** trong trình duyệt mặc định rồi dán URL/ID vào queue và phát IFrame. Main process chỉ tạo URL tìm kiếm `https://www.youtube.com/results` chính thức; không scrape hoặc trả kết quả giả. Riêng danh sách kết quả/metadata Data API trong ứng dụng vẫn cần key.
- Protocol nguồn chuẩn tại `packages/protocol/src/index.ts`; script sinh JSON Schema, Dart wire DTO và OpenAPI một phần. Android dùng DTO sinh tự động đã qua analyzer/tests/build APK. OpenAPI chưa mô tả đầy đủ input/output mọi endpoint.
- Retention foundation loại metadata title/channel/thumbnail/duration cũ theo ngưỡng 29 ngày ở các bản lưu và restore. Chưa có đầy đủ provenance/fetchedAt riêng, chưa coi đây là chứng nhận tuân thủ; xem threat model.

## Chưa xác minh

| Hạng mục | Trạng thái / điều kiện |
|---|---|
| Video YouTube trong Electron thật | Đã quan sát PLAYING và progress ít nhất 3 giây; audio và nghiệm thu đầy đủ còn NOT_VERIFIED |
| Search Data API trong ứng dụng | NOT_VERIFIED; chưa có key hợp lệ; không chặn luồng browser+dán URL |
| Windows installer/portable | Build cuối sau vá minimatch PASS, manifest có; clean install/direct portable runtime NOT_VERIFIED |
| Android APK | Build PASS và package/chữ ký đã xác minh; chạy trên thiết bị NOT_VERIFIED |
| Android QR/reconnect | NOT_VERIFIED; cần APK và thiết bị |
| 10 thiết bị / sync dưới 500 ms | NOT_VERIFIED; cần số đo LAN |
| HDMI/hotplug | NOT_VERIFIED; cần màn hình vật lý |
| Security audit / clean machine | NOT_VERIFIED |

## Build và test thực tế

Runtime: Node 24.22.3; Electron 45.5.0; Chromium 156.0.8078.109; Vite 8.4.0. Các lệnh dưới đây do Director chạy thành công bằng npm cục bộ tương đương.

| Lệnh | Kết quả | Phạm vi |
|---|---|---|
| `npm run typecheck` | PASS | Root TypeScript strict |
| `npm run build` | PASS | Renderer Vite và Electron bundle |
| `npm test` | PASS, 30 tests, khoảng 1,44 giây | Backend 23 + driver 4 + URL 2 + protocol 1 |
| `npm run protocol:check` | PASS | Generated contract khớp schema nguồn chuẩn |
| `npm run test:desktop` | Source O3WkKa và packaged EXE cuối YyeVNI PASS 8 checks | URL không key, player/progress, restore PAUSED, library/session, role grant/demote |
| `flutter pub get` | PASS | 77 dependencies và pubspec.lock |
| `flutter analyze --no-pub` | PASS, No issues found | Dart/Flutter static analyzer |
| `flutter test --no-pub` | PASS, 10/10 tests | Unit/widget và regression đồng bộ; không thay kiểm thử native/thiết bị |
| `flutter build apk --debug` | PASS, exit code 0 | APK cuối 202016385 bytes, cached rebuild khoảng 16,8 giây, Android Debug signing verified |

Backend tests phủ pairing one-time/hết hạn, quyền guest/xóa bài riêng/block, revision/concurrency/idempotency và ID riêng, reorder, restart về paused, stale player reports, thiếu key, retry không gọi provider lặp, 10 socket cùng lúc trên **loopback**. Chưa đo 10 điện thoại LAN hoặc latency vật lý.

Bằng chứng source: [O3WkKa](artifacts/desktop-O3WkKa/results.json) PASS 8 checks. Packaged EXE cuối [YyeVNI](artifacts/desktop-YyeVNI/results.json) PASS 8 checks, không lỗi ứng dụng ghi nhận. [Manifest cuối](releases/manifest-v0.1.0.json) có cả 3 artifacts và xác nhận main/renderer khớp build. Portable launch trực tiếp trước đó không attach được; computer-use helper lỗi khởi tạo kernel assets, runtime NOT_VERIFIED. Không có người nghe xác nhận audio và chưa clean install.

Audit production ban đầu báo 0, nhưng full audit phát hiện 6 moderate findings trong công cụ build do minimatch. Sau override bản vá 11.0.1 theo [ADR 0005](docs/adr/0005-minimatch-security-override.md), [full audit CLI output](artifacts/npm-audit-full.json) báo **0 vulnerabilities trên toàn bộ 515 dependencies**. Windows đã repack và native test PASS bằng cây công cụ đã vá. Audit không thay security review ứng dụng hoặc chứng minh không còn lỗ hổng chưa biết.

Android artifact cuối: [ATFUTA-Karaoke-Remote-v0.1.0-development.apk](releases/ATFUTA-Karaoke-Remote-v0.1.0-development.apk), 202016385 bytes, SHA-256 `bac13fd001b43d1634413f3ffc1dc7a401a79a6e2de5eb726ea590dc6a47fc6e`. Package `studio.atfuta.atfuta_remote`, version 0.1.0/code 1, min SDK 24/target 36. [Build report](apps/android/.artifacts/build-apk.json) và [inspection](apps/android/.artifacts/apk-inspection.json) xác nhận APK thật, có Flutter libraries/manifest/DEX, chữ ký Android Debug. Không phải production release signing và chưa chạy trên thiết bị.

## Việc kế tiếp

Xác minh âm thanh, cài/chạy Android/QR/reconnect, portable direct/clean install và thiết bị LAN/HDMI; hoàn tất OpenAPI và các feature gaps. Key riêng chỉ cần khi muốn tìm kiếm Data API trong ứng dụng, không phải blocker cho chọn bài bằng browser+dán URL. Giữ các tiêu chí chưa có môi trường ở NOT_VERIFIED; không coi bàn giao development 0.1.0 là hoàn thành production 1.0.0.
