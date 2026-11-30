# Ma trận nghiệm thu 1.0.0 — cập nhật 30/11/2026

Hiện trạng: Host **0.3.2**, Android **0.3.1**. [Audit và checklist chi tiết](PROJECT-AUDIT-2026-11-30.md) đối chiếu master prompt với yêu cầu thay đổi. PASS phần mềm không tự trở thành PASS cho thiết bị hoặc production.

Cập nhật **0.3.3** cho cả hai: Bài trước và lịch sử playback đã bỏ theo yêu cầu. AUD-02 được loại khỏi phạm vi; các dòng/bằng chứng 0.3.2/0.3.1 bên dưới là baseline. Root hiện 42 tests, Android 29 tests; còn AUD-01/03/04/05.

| ID | Tiêu chí hiện hành | Bằng chứng phần mềm hiện có | Còn cần để nghiệm thu 1.0 |
|---|---|---|---|
| A01 | Cài/chạy Windows 10/11 | Có Setup/Portable và executable E2E trên máy dev | Clean-machine/OS matrix, wrapper launch |
| A02 | Không cần runtime ngoài | Runtime Electron đóng gói và artifacts hợp lệ | Máy sạch không Node/DB vẫn chạy |
| A03 | Tìm YouTube trong app, không Data API key | Windows official picker E2E PASS | Android WebView cũ trên máy thật; yêu cầu API key cũ đã thay thế |
| A04 | Phát video cho phép nhúng | PLAYING/progress thực trong Electron | Audio/output thật và nhiều nội dung |
| A05 | Queue nhiều bài | API/DB/UI và unique queue IDs PASS | Luồng nhiều điện thoại vật lý |
| A06 | Auto next khi kết thúc | Driver/backend ENDED tests PASS | Chạy đến ENDED thật và chuyển bài liên tục |
| A07 | Android QR/mã tham gia | Native plugin có thực trong APK; pairing/TTL/single-use tests PASS | Camera QR trên Android 11 |
| A08 | Android chọn/thêm/chèn | Dart/HTTP/widget tests PASS; backend priority | YouTube WebView → ACK → Host trên điện thoại thật; **AUD-01** |
| A09 | Queue realtime | Socket.IO/schema/resync tests PASS | Hai rồi nhiều điện thoại cùng revision |
| A10 | ≥10 remote | Test 10 Socket.IO clients localhost PASS | 10 thiết bị/LAN và tải thực |
| A11 | Sync <500ms LAN | Chưa có số đo LAN | p50/p95/max, topology và số mẫu |
| A12 | Không mất/trùng khi concurrent | Revision/idempotency/race tests PASS | Stress/reconnect/crash thực; mở rộng coverage |
| A13 | Khôi phục sau restart | DB persistence, backup/restore không autoplay PASS | Kill/crash/restart process và audio thực |
| A14 | Mất Wi-Fi tự reconnect | Có code và tests bỏ response cũ | Tắt/bật Wi-Fi, đổi IP/AP isolation thật |
| A15 | HDMI màn thứ hai | Window/display selection/removed handler có | HDMI/hotplug, một playback/audio thật |
| A16 | Đúng quyền hiện hành | QR/code mặc định admin; Host-only/revoke/block tests và E2E PASS | Android snapshot/quyền sau reconnect thực |
| A17 | Không lộ credentials | Đã gỡ Data API key; token hash/secure storage/redaction có | Review runtime/network/log đầy đủ; HTTP LAN còn giới hạn |
| A18 | Video không cho phát | ERROR mapping/timeout/autoplay blocked có | Deleted/private/region/age/embed lỗi thật và policy skip |
| A19 | Không lỗi nghiêm trọng, UI usable | Root 39/Flutter 29 pass | **Chưa đạt: AUD-01…05 đang OPEN**; controls/settings còn thiếu |
| A20 | Installer/Portable/APK thực | **PASS development:** 3 artifacts hash đúng, APK/native/signature, packaged UI | Signing production, install matrix, toàn bộ gates trên |

## Checklist nghiệm thu thiết bị

- [ ] Portable 0.3.2 + APK 0.3.1, ghi model/Android/WebView/Windows và cùng Wi-Fi.
- [ ] Camera QR và mã tay; vào mới có quyền control/chèn, không thao tác cấp quyền PC.
- [ ] Tìm YouTube, chạm bài có tên, xuất hiện Host một lần, picker đóng, không phát nhạc trùng.
- [ ] Chèn standard và fair khi nhiều người chọn; bài hiện tại không đổi, lượt tiếp đúng ưu tiên.
- [ ] Play/pause/stop/next/replay; volume/mute/seek sau khi UI hoàn thiện. Không yêu cầu Previous hoặc lịch sử bài đã phát.
- [ ] Mất Wi-Fi/reconnect/Host restart không mất queue hoặc lặp lệnh/tự autoplay.
- [ ] 10 remote, số đo latency; HDMI hotplug và âm thanh.
- [ ] Video lỗi/ENDED thật, error policy; clean install/cài đè và signed release.

## Cách đo realtime

Đo từ Host chấp nhận mutation đến client áp dụng revision; tách roundtrip thiết bị→Host. Đồng hồ phải được đồng bộ hoặc dùng ACK roundtrip và nêu giới hạn. Lưu mẫu, topology Wi-Fi, queue size, packet loss, p50/p95/max. Localhost không thay LAN.

## Gates tự động còn cần tăng cường

Giữ typecheck/protocol/unit/integration/build; thêm regression cho 5 finding, E2E các UI controls, native plugin verification trong CI, performance/crash/network tests và báo cáo coverage. CI config tồn tại không đồng nghĩa pipeline đã chạy hoặc production được nghiệm thu.
