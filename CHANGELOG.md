# Changelog

## Unreleased — 28/11/2026

- Khởi động ATFUTA Karaoke Studio theo master prompt.
- Thêm PRD, architecture, roadmap, ADR, quy tắc ownership, threat model và tiêu chí nghiệm thu.
- Ghi rõ cổng khả thi YouTube/Electron và các hạng mục chưa được xác minh.
- PoC và foundation đang được triển khai; chưa phát hành v1.0.0.
- Thêm Electron Host 0.1.0, backend Fastify/Socket.IO/SQLite và source Flutter remote.
- Typecheck/build và 12 backend integration tests PASS; smoke test Electron thật quan sát PLAYING, âm thanh chưa xác minh.
- Android APK, search bằng key thật, HDMI/LAN vật lý và clean-machine install chưa nghiệm thu.
- Backend mở rộng20tests PASS: batch/priority/play-now, fair queue, sessions, thư viện, JSON backup/restore và loại metadata cũ.
- Thêm protocol chuẩn, JSON Schema/Dart DTO/OpenAPI một phần và phân biệt player command với observed state.
- Electron smoke mở rộng quan sát progress>=3giây; audio còn NOT_VERIFIED.
- Thêm luồng không cần key: mở tìm kiếm YouTube chính thức trong trình duyệt rồi dán URL/ID, không scrape.
- Thêm UI library/favorites/playlists/session/fair queue và hộp thoại backup/restore.
- Root suite 23 tests PASS, typecheck và protocol check PASS; source mới nhất đang chạy lại native test và đóng gói Windows 0.1.0.
- Root suite mới27tests PASS; Electron source Eb5UfE xác minh restore cùng item về PAUSED, không autoplay. Bản Windows cuối đang rebuild/retest; portable runtime và clean install chưa xác minh.
- Bootstrap Flutter3.50.1/Dart3.14, JDK17/Android command-line tools cục bộ; kiểm tra analyzer/tests/SDK/licenses đang thực hiện, chưa tuyên bố APK.
- Android pub get/analyzer/8unit-widget tests PASS; SDK license chưa accept và SDK path đang chặn APK build.
- Root29tests PASS, typecheck/build/protocolcheck PASS; audit0production vulnerabilities sau bonjour-service.
- Packaged EXE YdhLDS PASS8checks, gồm cấp/thu hồi Admin ngay và restore PAUSED; audio/HDMI/LAN vật lý chưa nghiệm thu.
- Người dùng chấp nhận riêng android-sdk-license; SDK portable D:/atfuta-karaoke-sdk đang cài để build APK. NSIS/portable Windows cuối đang rebuild.
