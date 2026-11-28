# Changelog

## 0.1.0 development — 28/11/2026

- Thêm Electron Host, Fastify/Socket.IO/SQLite và Flutter Android Remote; giao diện tiếng Việt.
- Thêm luồng chọn bài không cần API key: mở YouTube chính thức trong trình duyệt rồi dán URL/ID, không scrape. Data API search trong ứng dụng vẫn tùy chọn cấu hình key.
- Thêm queue bền vững với revision, transaction, idempotency, batch/priority/play-now và standard/fair mode.
- Thêm Guest/Admin bền vững, Host cấp/thu hồi quyền có hiệu lực server ngay; player tách command khỏi observed state.
- Thêm UI favorites/playlists/history/session, backup/restore JSON có xác nhận; restore không autoplay.
- Sửa auto next sau thao tác Play trực tiếp và Android đồng bộ để bỏ response HTTP/connection cũ; có regression tests.
- Thêm schema chuẩn, JSON Schema, Dart DTO sinh tự động và OpenAPI một phần; PRD, kiến trúc, ADR, threat model, hướng dẫn và ma trận nghiệm thu.
- Root 30 tests PASS; typecheck/build/protocol check PASS. Packaged EXE cuối YyeVNI PASS 8 checks, quan sát YouTube PLAYING/progress ít nhất 3 giây và restore PAUSED.
- Android analyzer không issue, 10 tests và APK debug cuối build PASS; package/chữ ký Android Debug đã xác minh, chưa chạy trên thiết bị.
- Vá minimatch trong công cụ build; full npm audit báo 0 vulnerabilities trên 515 dependencies. Windows đóng gói lại thành công.
- Bàn giao NSIS installer, portable x64 và Android development APK thật, có manifest SHA-256. Đây chưa phải production 1.0.0.
- Âm thanh, Android QR/camera/LAN/reconnect trên thiết bị, 10 điện thoại LAN, HDMI, clean install và direct portable runtime còn NOT_VERIFIED. Auth refresh, session stats, OpenAPI đầy đủ và metadata provenance còn mở.
