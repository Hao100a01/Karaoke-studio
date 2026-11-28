# Tiến độ và bằng chứng

Ngày: 28/11/2026. Trạng thái sản phẩm: **đang phát triển, chưa production-ready**. Phạm vi kiểm chứng chi tiết ở [báo cáo evidence](docs/testing/EVIDENCE-2026-11-28.md).

## Đã xác minh

- Yêu cầu được đọc từ tệp master prompt người dùng cung cấp.
- Có Node.js v24.22.3 và Git 2.51.0.windows.1 trong kiểm tra môi trường của Director.
- Ban đầu chưa thấy npm/Flutter/Android SDK trong PATH. Đã bootstrap npm và Flutter3.50.1/Dart3.14 cục bộ; JDK17/AndroidCLI đã xác minh. Flutter pub get/analyze và8tests PASS. Người dùng đã đồng ý riêng android-sdk-license; SDK không dấu cách tại D:/atfuta-karaoke-sdk đang cài platform36/buildtools36/platformtools/NDK28.2. Chưa có kết quả APK cuối.
- Đã đọc tài liệu chính thức YouTube IFrame API, Data API search.list, Developer Policies, Required Minimum Functionality và Electron security.
- Đã tạo PRD, kiến trúc mục tiêu, roadmap, ADR, threat model và ma trận nghiệm thu.

## Đã triển khai và kiểm tra phần mềm

- Electron Control Center và cửa sổ playback tách riêng, một player iframe, renderer sandbox; React/TypeScript/Tailwind/Zustand. Không dùng shadcn/ui trong foundation hiện tại.
- Fastify, Socket.IO xác thực, SQLite `node:sqlite`, queue revision/transaction/idempotency, Guest/Host và chặn thiết bị. Search provider dùng API chính thức; chưa nghiệm thu truy vấn key thật.
- Source Flutter có pairing QR/manual, secure session, search qua Host hoặc browser+dán URL, queue/server ACK, Socket.IO reconnect/resync, discovery và role cập nhật. `pub get`/analyzer và8unit/widget tests PASS; chưa build APK hoặc kiểm tra native trên thiết bị.
- Backend đã bổ sung batch/priority/play-now, standard/fair queue, sessions, favorites/playlists và JSON backup/restore có validation/transaction. Desktop đã có UI thư viện/yêu thích/playlist/session/fair queue và hộp thoại backup/restore. Auth refresh và session stats còn TODO.
- Backend có role Guest/Admin bền vững, Host cấp/thu hồi; Admin điều khiển player và quản lý queue nhưng không có quyền Host cho pairing/device grants/report/backup/sessions. Backend23tests PASS gồm promotion/demotion và restart role; root suite29tests PASS.
- Không có API key vẫn dùng được luồng **Tìm trên YouTube** trong trình duyệt mặc định rồi dán URL/ID vào queue và phát IFrame. Main process chỉ tạo URL tìm kiếm `https://www.youtube.com/results` chính thức; không scrape hoặc trả kết quả giả. Riêng danh sách kết quả/metadata Data API trong ứng dụng vẫn cần key.
- Protocol nguồn chuẩn tại `packages/protocol/src/index.ts`; script sinh JSON Schema, Dart wire DTO và OpenAPI một phần. Android dùng DTO sinh tự động; chưa compile bởi Flutter. OpenAPI chưa mô tả đầy đủ input/output mọi endpoint.
- Retention foundation loại metadata title/channel/thumbnail/duration cũ theo ngưỡng29ngày ở các bản lưu và restore. Chưa có đầy đủ provenance/fetchedAt riêng, chưa coi đây là chứng nhận tuân thủ; xem threat model.

## Chưa xác minh

| Hạng mục | Trạng thái / điều kiện |
|---|---|
| Video YouTube trong Electron thật | Đã quan sát PLAYING + progress>=3giây; audio và nghiệm thu đầy đủ còn NOT_VERIFIED |
| Search Data API trong ứng dụng | NOT_VERIFIED; chưa có key hợp lệ; không chặn luồng browser+dán URL |
| Windows installer/portable | Đã build 0.1.0; đang rebuild source mới nhất; clean install NOT_VERIFIED |
| Android APK | TESTING; SDK portable được phép đang cài, sẽ build khi hoàn tất; chưa có APK |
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
| `npm test` | PASS, 29 tests, khoảng1,46giây | 23backend +3driver +2URL +1protocol |
| `npm run protocol:check` | PASS | Generated contract khớp schema nguồn chuẩn |
| `npm run test:desktop` | PASS source và packaged EXE YdhLDS | 8checks gồm no-key URL/player-progress/restore paused/library/role grant-demote |
| `flutter pub get` | PASS | 77dependencies và pubspec.lock |
| `flutter analyze --no-pub` | PASS, No issues found | Dart/Flutter static analyzer |
| `flutter test --no-pub` | PASS, 8/8tests | Unit/widget; không thay kiểm thử native/thiết bị |

Backend tests phủ pairing one-time/hết hạn, quyền guest/xóa bài riêng/block, revision/concurrency/idempotency và ID riêng, reorder, restart về paused, stale player reports, thiếu key, retry không gọi provider lặp, 10 socket cùng lúc trên **loopback**. Chưa đo 10 điện thoại LAN hoặc latency vật lý.

Bằng chứng Electron source: [Eb5UfE](artifacts/desktop-Eb5UfE/results.json). Packaged executable hiện tại: [YdhLDS](artifacts/desktop-YdhLDS/results.json) PASS8checks, gồm URL không key, PLAYING/progress>=3giây, restore cùng item về PAUSED, library/session và cấp/thu hồi Admin hiệu lực ngay. NSIS/portable cuối đang rebuild; portable launch trực tiếp trước đó không attach được, runtime NOT_VERIFIED. Không có người nghe xác nhận audio và chưa clean install.

`npm audit --omit=dev`: 0 production vulnerabilities đã xác nhận sau khi thêm bonjour-service. Đây là audit dependencies, không thay security review ứng dụng hoặc chứng minh không còn lỗ hổng.

## Việc kế tiếp

Kiểm tra native và đóng gói source mới nhất; xác minh âm thanh và playback bản đóng gói; hoàn tất OpenAPI; chuẩn bị Flutter/Android SDK để analyze/test/build; kiểm thử thiết bị LAN/HDMI. Key riêng chỉ cần khi muốn tìm kiếm Data API trong ứng dụng, không phải blocker cho chọn bài bằng browser+dán URL. Giữ các tiêu chí chưa có môi trường ở NOT_VERIFIED.
