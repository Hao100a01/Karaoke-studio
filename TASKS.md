# Công việc

Ngày cập nhật: 28/11/2026. Trạng thái phản ánh bằng chứng hiện có; triển khai source và nghiệm thu sản phẩm là hai việc khác nhau.

| ID | Task / owner | Acceptance criteria | Trạng thái |
|---|---|---|---|
| P0-01 | Kiểm kê môi trường / Director | Ghi Node/Git/Flutter/Android SDK và giới hạn | DONE |
| P0-02 | Nghiên cứu YouTube/Electron / Kiến trúc | Nguồn chính thức, origin/referrer, error153, autoplay | DONE |
| P0-03 | PRD/architecture/roadmap/ADR / Kiến trúc | Tài liệu tiếng Việt, không giả định PASS | DONE |
| P0-04 | PoC Electron / Director | Source chạy và lưu event/error thực tế | DONE |
| P0-05 | Xác minh playback / Director | Video thật, audio/progress, controls, packaged follow-up | TESTING |
| P1-01 | Monorepo/build/contracts / Director | Build/typecheck; sinh shared contract còn thiếu | IN_PROGRESS |
| P1-02 | Backend/SQLite/auth/queue nền / Backend | Test transaction/revision/idempotency/RBAC/persist | DONE |
| P1-03 | Flutter client / Android | pub get/analyze/8tests PASS; người dùng chấp nhận license riêng, SDK portable đang cài | TESTING |
| P1-04 | API schema/OpenAPI/generated Dart | Schema chuẩn và DTO có; OpenAPI đầy đủ/Flutter compile còn thiếu | IN_PROGRESS |
| P1-05 | Sessions/library/backup | API và test thật cho foundation | DONE |
| P1-06 | Auth refresh/provenance | Contract, implementation và test thật | TODO |
| P1-10 | Guest/Admin role bền vững | Backend23tests và packaged native grant/demote PASS; Android vật lý chưa nghiệm thu | DONE |
| P1-07 | Luồng browser+dán URL không key | Root tests PASS; native dánURL→queue→player PASS; browser ngoài chưa thay in-app search | DONE |
| P1-08 | UI library/session/backup | Native tạo library/session và restore paused cùng item PASS | DONE |
| P1-09 | Windows bản phát triển | NSIS/portable đã build; rebuild/retest artifact cuối, clean install/portable runtime chưa xác minh | TESTING |
| P2 | Desktop MVP | Search thật và playback gate đạt | TODO |
| P3 | Android MVP | QR/remote/realtime/reconnect trên APK thật | TODO |
| P4 | Advanced karaoke | HDMI, party/library/devices kiểm chứng | TODO |
| P5 | PWA | Chỉ sau Desktop/Android MVP | TODO |
| P6 | Quality/security | Ma trận nghiệm thu và audit có bằng chứng | TODO |
| P7 | Release 1.0.0 | Windows installer và APK thật, clean install | TODO |

Các task triển khai sẽ được tách nhỏ theo contract và kết quả PoC. Không đóng task chỉ vì đã tạo file.

P0-04 DONE chỉ cho PoC tự động: đã thấy PLAYING trong Electron, audio chưa xác minh. P1-02 DONE chỉ cho foundation đã test, không bao gồm backend đầy đủ theo master prompt.
