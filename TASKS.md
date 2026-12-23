# Checklist công việc hiện tại

- [ ] REMOTE-WIFI (NOT_VERIFIED) So sánh hai tablet cùng mạng và máy chủ Windows khi quay lại app, phân biệt mất Wi-Fi hệ thống với mất kết nối phòng.

- [ ] TABLET-MUSIC (TESTING) Thử tìm trên YouTube, thêm, lọc và chèn bài từ hai tablet thật. Xác nhận số thứ tự khớp hàng chờ chung.

- [ ] TABLET-REMOTE (TESTING) Kiểm tra trên tablet thật khi xoay máy và mất Wi-Fi. Bốn nút cao tối thiểu 96 dp phải giữ nguyên vị trí khi chuyển tab.

- [x] TV-EMPTY-PLAYER-041-SW (DONE): phòng trống không iframe, chặn ID sai, YouTube thật trên Electron tăng tiến độ; APK 0.4.1/analyzer/46 tests/chữ ký/DEX PASS; CI 46662535326 cả ba job SUCCESS. GitHub v0.4.1 công khai, 4 asset/digest khớp.
- [ ] TV-EMPTY-PLAYER-041-DEVICE (NOT_VERIFIED): xác nhận lỗi mã 2 đã hết trên Android/WebView của người dùng sau khi cài đè 0.4.1 và chọn bài thật.

- [x] PLATFORM-LINUX: cấu hình AppImage/DEB + CI Electron thật/pair/queue; baseline run 46598780318 PASS.
- [x] PLATFORM-TV-CORE: server Dart/SQLite trong APK, QR/mã/admin, queue/priority/forward player, polling/reconnect client và 46 tests/analyzer đạt local.
- [x] PLATFORM-040-BUILD (DONE): APK/chữ ký/DEX SQLite và CI Windows/Linux/Android snapshot b18b044, run 46604397763 SUCCESS; 5 binary có manifest SHA-256.
- [x] PLATFORM-040-PUBLISH (DONE): prerelease GitHub v0.4.0 công khai, đủ 8 asset; size/SHA-256 phía GitHub khớp local, tag/source ZIP tại 2882e90. Bằng chứng: docs/testing/evidence/0.4.0/github-release.json.
- [ ] PLATFORM-HARDWARE (NOT_VERIFIED): Android TV Box 10+, remote/WebView/YouTube/HDMI/âm thanh/reconnect/mất điện; Linux playback/HDMI/Wayland thật.

- [x] 01/12/2026: xuất bản mã nguồn và prerelease GitHub v0.3.3, kiểm chứng sáu asset bằng SHA-256.
- [x] CI-GH-01 (DONE): đồng bộ lockfile bằng npm 11.19.1, bổ sung dependency @emnapi và tắt implicit publish khi đóng gói Windows. CI run [46592231131](https://github.com/Hao100a01/Karaoke-studio/actions/runs/46592231131) tại `07f0945`: desktop và Android SUCCESS, có artifact Windows/APK.

Rà soát **30/11/2026**, baseline `4fe5c97`; yêu cầu cập nhật **0.3.3** cho cả Host/Android: chỉ phát tiến, bỏ Bài trước và không ghi lịch sử đã phát. Dự án có MVP chạy thật và development artifacts; **chưa đạt production 1.0.0**.

[Audit code/UI và checklist 48 hạng mục](docs/testing/PROJECT-AUDIT-2026-11-30.md) · [Nghiệm thu 1.0](docs/testing/ACCEPTANCE.md) · [Bằng chứng mới](docs/testing/evidence/audit-2026-11-30/) · [TASKS trước audit](docs/testing/evidence/audit-2026-11-30/tasks-before-audit.md).

## Đã kiểm tra được

- [x] Host/Fastify/SQLite/contracts, auth, revision/idempotency, queue persist/backup/restore.
- [x] YouTube picker Windows, lấy title/tự thêm/đóng; bỏ Data API search/key.
- [x] Player thật có progress; một playback owner và window phát riêng.
- [x] QR/mã pairing mới tự có quyền control/chèn; thu hồi/chặn vẫn được kiểm ở server.
- [x] APK native plugin/camera/storage/WebView được đóng gói, Android 0.3.1 có WebView fallback, thanh điều khiển cố định và Chèn bài.
- [x] Favorites/playlist/session/device quản lý cơ bản; playback history bỏ theo yêu cầu 0.3.3.
- [x] Kiểm tra mới: root 39/39, Flutter 29/29/analyzer 0 issue, typecheck/build/protocol PASS; npm audit 0/513; 3 artifacts hash khớp.

Các mục trên là kết quả phần mềm, không tự nghiệm thu Android/HDMI/LAN vật lý.

## Lỗi cần xử lý trước khi chốt MVP

| ID | Ưu tiên | Việc | Acceptance | Trạng thái |
|---|---|---|---|---|
| AUD-01 | P1 | Giữ ưu tiên khi Fair Queue nhận bài mới | Chèn → add/batch → bài vẫn đúng lượt ưu tiên; regression test | OPEN |
| AUD-02 | — | Bỏ Previous và lịch sử đã phát theo yêu cầu | Không có nút; API cũ 410, Next/ENDED/play-now không ghi history | REMOVED / SW PASS |
| AUD-03 | P2 | Focus ô tìm kiếm không bị footer che | 800×600, keyboard/tab/zoom và scroll | OPEN |
| AUD-04 | P2 | Volume dùng được ở cửa sổ hẹp | Có control thay thế khi width ≤950px | OPEN |
| AUD-05 | P3 | Accessible name cho dialog clear | Dialog có tên, focus và Escape đúng | OPEN |

## Phần còn thiếu trong phạm vi gốc

- [ ] Desktop/Android controller đầy đủ: stop/seek/volume/mute theo từng nền tảng; Previous đã bỏ.
- [ ] Queue UI: phát ngay, cảnh báo trùng, addedAt, duration unknown/ETA; kéo thả có phương án nút thay thế.
- [ ] TV idle QR; hoàn thiện Dashboard thumbnail/next/device/Internet status.
- [ ] Android favorites và profile; library search/theme/recent. Không yêu cầu lịch sử bài đã phát.
- [ ] Settings phòng/port/theme/ngôn ngữ/default volume/auto next/error policy/limits/startup/export diagnostics.
- [ ] Session stats theo phiên/người, auth refresh, OpenAPI toàn bộ routes.
- [ ] CI E2E/native-plugin gates, production signing và chính sách metadata/transport hoàn chỉnh.

## Nghiệm thu thực tế còn mở

- [ ] Android 11: camera QR, secure storage, WebView cũ, tìm/chọn/thêm/đóng, chèn và tự quyền sau pairing.
- [ ] Mất Wi-Fi/reconnect, đổi IP, restart/crash và giữ queue không tự phát.
- [ ] ≥10 remote trên LAN, đo p50/p95/max; không thay số đo bằng localhost.
- [ ] HDMI chọn màn/cắm-rút, một nguồn âm thanh; ENDED và video lỗi thật.
- [ ] Clean install Windows 10/11, portable-wrapper launch, cài đè APK thật.

## Phase

0–1 lõi đã có; **2–3 IN_PROGRESS/TESTING**; 4 PARTIAL; 5 PWA TODO; 6 Quality IN_PROGRESS; 7 chỉ development artifacts, production TODO. Không tính yêu cầu Data API/key, tab Điều khiển riêng hoặc cấp quyền thủ công là phần còn thiếu: chủ dự án đã thay đổi chúng.
