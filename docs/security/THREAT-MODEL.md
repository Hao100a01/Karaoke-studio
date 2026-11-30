# Mô hình đe dọa và giới hạn bảo mật

Đây là thiết kế và checklist review, **không phải chứng nhận đã audit**.

Từ Host 0.3.2, theo yêu cầu chủ phòng, thiết bị tham gia hợp lệ bằng QR/mã được role admin mặc định để điều khiển và chèn bài ngay. Role này không phải Host; các quyền quản lý thiết bị/pairing/backup/restore/player-report vẫn riêng Host. Host có thể thu hồi về guest hoặc chặn; token hiện tại được kiểm quyền theo DB ở mỗi request. Không tự nâng quyền lại các phiên cũ hoặc quyền đã thu hồi.

| Rủi ro | Kiểm soát yêu cầu | Cách xác minh |
|---|---|---|
| Guest tự cấp Admin | Pairing mới cấp admin mặc định; chỉ Host đổi role sau đó, server RBAC | Guest sau thu hồi không điều khiển/chèn hoặc tự đổi role được |
| Đánh cắp/replay pairing | Token ngắn hạn, one-time theo cấu hình, rate limit | Hết hạn/tái sử dụng bị từ chối |
| Token lộ trong DB/log | Hash session token, redact auth/query/key | Inspect DB/log và diagnostics |
| Nghe lén HTTP LAN | Chỉ Wi-Fi tin cậy; phương án HTTPS/certificate pinning | Packet capture và paired identity test |
| Socket bỏ qua REST auth | Handshake auth, token expiry/revoke, quyền mỗi event | Token sai/expired/revoked không nhận dữ liệu |
| Queue duplicate/race | Transaction, revision, idempotency principal-scoped | Concurrent retries và key collision tests |
| XSS từ title/channel | Render text, không innerHTML dữ liệu provider | Payload HTML/script không chạy |
| Electron remote code/IPC | Node off, isolation/sandbox, bridge allowlist, sender validation | Frame từ xa không gọi được bridge |
| Navigation/openExternal | URL allowlist, chặn window mới | URL ngoài chính sách bị từ chối |
| API key rò ra client | Main/OS storage, provider server-side, secrets redaction | Search response, QR, bundle, backup không có key |
| Restore file độc hại | Schema/version/size validation, snapshot nhất quán | Reject file sai; không ghi đè dữ liệu đang dùng |
| LAN/Internet exposure | Interface rõ ràng, không router forwarding | Kiểm tra bind/interface; không thay firewall tự động |

## Dữ liệu YouTube và quyền riêng tư

Chỉ lưu metadata cần thiết với thời điểm fetch. Thiết kế refresh/xóa dữ liệu API chưa được ủy quyền trong tối đa 30 ngày; không sao lưu video/audio. Favorites và lịch sử chọn bài là dữ liệu ứng dụng, cần xóa được; không trình bày như dữ liệu tương tác YouTube. Cung cấp điều khoản, privacy policy và thông báo dữ liệu gửi qua embedded player trước phát hành. [Developer Policies](https://developers.google.com/youtube/terms/developer-policies)

Foundation đã bổ sung loại title/channel/thumbnail/duration theo ngưỡng 29 ngày, tính tuổi từ bản ghi queue/library/history và không reset tuổi khi restore. Đây là biện pháp bảo thủ, chưa phải đầy đủ provenance API/user-authored hoặc chính sách retention đã audit. Giữ videoId/local selection không được xem là miễn trừ chung cho ID lấy từ API. Trước release cần phân biệt nguồn và fetchedAt rõ ràng, xử lý ID API-derived, refresh/delete đồng nhất mọi bản sao và backup. OAuth/authorized-data exceptions không áp dụng tự động cho public metadata của MVP.

Policy yêu cầu mã hóa truyền tải tiêu chuẩn; HTTP LAN hiện tại vẫn là giới hạn trước release, dù chỉ dùng mạng tin cậy. Full npm audit sau vá minimatch báo 0 vulnerabilities trên 515 dependencies, không thay kiểm tra TLS/auth/IPC và privacy.

## Điểm chặn release

Chưa có kiểm thử thiết bị hoặc audit thực tế thì không tuyên bố an toàn production. HTTP LAN không bảo vệ confidentiality/integrity khỏi người trên mạng. Không dùng CORS làm xác thực. Không tự thay đổi firewall. Không ghi API key vào source, URL hiển thị, docs hoặc báo cáo.
