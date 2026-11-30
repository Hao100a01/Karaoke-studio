# Công việc

**Host 0.3.2 — 30/11:** QR/mã phòng tự cấp quyền điều khiển và chèn cho thiết bị mới, giữ thu hồi/chặn và quyền Host. Root 39 tests PASS. [Release](docs/releases/0.3.2-host.md).

**Android 0.3.1 — 30/11:** WebView fallback, thanh điều khiển cố định không có tab riêng, nút Chèn bài theo queue ID và quyền Host 0.3 đã triển khai. Kết quả kiểm thử/build và giới hạn thiết bị thật: [release Android](docs/releases/0.3.1-android.md).

Ngày: 28/11/2026. Bản sửa phát triển hiện tại: 0.3.0. DONE chỉ áp dụng phạm vi được ghi, không nghiệm thu production 1.0.0.

0.3: gỡ Data API/key, tự thêm khi chọn video và đóng sau xác nhận trên Windows/Android đã triển khai. Root 37 tests, Android 23 tests/analyzer/build/DEX và Windows source chọn kết quả thật PASS. Xem [release](docs/releases/0.3.0.md). Các hàng 0.2 dưới đây là lịch sử; kiểm thử Android 11 thật vẫn cần người dùng thực hiện.

| ID | Công việc | Acceptance criteria / bằng chứng | Trạng thái |
|---|---|---|---|
| P0 | Yêu cầu/kiến trúc/PoC | Có source, docs, source playback numeric thực | DONE |
| P1 | Foundation backend/SQLite/contracts | Build/typecheck/protocol và root tests chạy thật | DONE |
| R02-01 | Chẩn đoán APK 0.1.0 | DEX xác nhận thiếu registrant/camera/storage; ghi rõ kiểm tra cũ bỏ sót | DONE |
| R02-02 | Sửa native plugin build | Pub get sau native host; kiểm tra source và class_defs APK bắt buộc | DONE |
| R02-03 | Android 0.2.0 source/build | Analyzer 0 issue, 21 tests, APK build/DEX/signature PASS | DONE |
| R02-04 | Android 11 vật lý | Cập nhật giữ dữ liệu, QR/camera/keystore/LAN/mute/chọn-thêm thực | NOT_VERIFIED |
| R02-05 | Pairing diagnostics | Mã 6 số one-time 2 phút, health check, Wi-Fi thật ưu tiên; backend tests và E2E | DONE |
| R02-06 | Chọn YouTube trong app | Desktop native official website/title/add/code E2E 3 checks PASS; không scrape | DONE |
| R02-07 | Playback numeric | Source 8 checks PASS, observedPositionSeconds=5.00297195803833; audio chưa xác minh | DONE |
| R02-08 | Windows 0.2.0 đóng gói | Installer/portable, manifest/hash cuối; packaged in-app 3 checks và playback numeric 8 checks PASS | DONE |
| R02-09 | Tài liệu và bàn giao development | Release 0.2.0, update cả hai app, known-broken 0.1.0, evidence đúng phạm vi | DONE |
| P2/P3 | Desktop/Android MVP đầy đủ | Các yêu cầu còn thiếu và thiết bị vật lý được nghiệm thu | IN_PROGRESS |
| P4 | Advanced karaoke | HDMI/hotplug, library/session nâng cao, party mode vật lý | TODO |
| P5 | PWA | Chỉ sau Desktop và Android MVP ổn định | TODO |
| P6 | Quality/security | LAN 10 thiết bị, latency, crash recovery, HTTP transport và audit | TODO |
| P7 | Production 1.0.0 | Clean install/signing/release và toàn bộ acceptance được kiểm chứng | TODO |

Auth refresh, session stats, OpenAPI đầy đủ, metadata provenance và production signing chưa hoàn thành. Không có kết quả vật lý thì giữ NOT_VERIFIED; không lấy build/ZIP/signature thay camera hoặc network runtime.
