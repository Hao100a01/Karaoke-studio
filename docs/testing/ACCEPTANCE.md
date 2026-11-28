# Ma trận nghiệm thu 1.0.0

Ma trận này đánh giá sản phẩm đầy đủ, khác các kiểm tra phần mềm đã PASS trong [báo cáo evidence](EVIDENCE-2026-11-28.md). Unit/integration test không tự nghiệm thu thiết bị, âm thanh hoặc cài installer trên máy sạch.

0.2.0: xem [bằng chứng mới](EVIDENCE-0.2.0.md). APK 0.1.0 thiếu native plugins đã xác nhận; các kiểm tra cũ không chứng minh camera/keystore. Numeric progress mới được đo thực khoảng 5,003 giây, không dựa check text cũ. Android 11 vật lý vẫn cần kiểm thử lại.

| ID | Tiêu chí | Bằng chứng cần lưu | Trạng thái |
|---|---|---|---|
| A01 | Cài/chạy Windows 10/11 tương thích | Clean-machine install, phiên bản OS, log | NOT_VERIFIED |
| A02 | Không cần runtime ngoài | Máy sạch không Node/database, app chạy | NOT_VERIFIED |
| A03 | Search YouTube thật | Key hợp lệ, truy vấn, kết quả đã che secrets | NOT_VERIFIED |
| A04 | Phát video được nhúng | Electron PLAYING, progress, audio thực | NOT_VERIFIED |
| A05 | Nhiều bài trong queue | UI → API → DB → các remote | NOT_VERIFIED |
| A06 | Auto next khi kết thúc | ENDED thật và bài tiếp theo chạy | NOT_VERIFIED |
| A07 | Android QR pairing | APK trên thiết bị, token hết hạn cũng bị từ chối | NOT_VERIFIED |
| A08 | Android thêm bài | Mutation có ACK và xuất hiện Host | NOT_VERIFIED |
| A09 | Queue realtime | Ít nhất hai thiết bị cùng revision | NOT_VERIFIED |
| A10 | Ít nhất 10 thiết bị | Danh sách clients, tải, lỗi, thời gian | NOT_VERIFIED |
| A11 | Sync queue <500 ms LAN ổn định | p50/p95/max, định nghĩa start/end, topology | NOT_VERIFIED |
| A12 | Không mất/trùng khi concurrent | Request IDs, revisions, unique queue IDs, DB | NOT_VERIFIED |
| A13 | Khôi phục sau restart | Queue trước/sau, không tự phát audio | NOT_VERIFIED |
| A14 | Reconnect mất Wi-Fi | Ngắt/kết nối Wi-Fi thật, resync và không lặp command | NOT_VERIFIED |
| A15 | HDMI màn hình thứ hai | Một player, output và hotplug thật | NOT_VERIFIED |
| A16 | Host/Guest đúng quyền | REST và socket phủ định, revoke ngay | NOT_VERIFIED |
| A17 | Không lộ API key | Review bundle/log/network/QR/backup | NOT_VERIFIED |
| A18 | Video không cho phát | Lỗi thực tế, thông báo và chính sách skip | NOT_VERIFIED |
| A19 | Không lỗi nghiêm trọng | Báo cáo test bắt buộc, bugs đóng | NOT_VERIFIED |
| A20 | Installer và APK thật | Cả 3 artifacts 0.2.0 có manifest/hash; APK DEX/native/signature verified; packaged Windows search/playback tests PASS | PASS cho development artifacts; install/device NOT_VERIFIED |

## Cách đo realtime

Định nghĩa latency là thời gian từ Host chấp nhận mutation đến client áp dụng revision đã ACK. Tách riêng roundtrip người dùng từ thiết bị tới Host. Đồng hồ giữa thiết bị phải được đồng bộ hoặc dùng ACK roundtrip có diễn giải giới hạn; không trừ timestamp không đồng bộ. Báo số mẫu, số thiết bị, cấu hình Wi-Fi, tải queue, packet loss và p50/p95/max. Localhost sockets chỉ kiểm tra phần mềm, không thay số đo LAN/10 điện thoại.

## Kiểm tra tự động bắt buộc trước release

- Schema rejects input lỗi; role escalation bị chặn; pairing/session hết hạn; revoke cắt REST/socket.
- Revision conflict, cùng idempotency key cùng/khác payload, batch transaction rollback, 10 clients concurrent.
- Database migration/persist/crash recovery, backup restore, metadata stale refresh.
- Player adapter state, error/autoplay mapping; E2E thật cho đường user → Host → player.
- Android analyze/unit/integration, reconnect và share intent.
- Dependency audit, Electron IPC/navigation/CSP review, installer/APK smoke test.
