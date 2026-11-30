# ATFUTA Karaoke Studio — yêu cầu sản phẩm

Ngày lập: 28/11/2026. Slogan: **Your Music. Your Party. Your Karaoke.**

Cập nhật yêu cầu hiện hành: **30/11/2026**, Host/Android **0.3.3**: bỏ Bài trước và lịch sử bài đã phát; chỉ phát tiến theo queue. [Checklist 48 hạng mục và audit code/UI](testing/PROJECT-AUDIT-2026-11-30.md) là baseline rà soát, được điều chỉnh trong [TASKS](../TASKS.md). Các chức năng mô tả dưới đây là mục tiêu, không mặc định đã hoàn thành.

## Mục tiêu

Ứng dụng Windows là máy chủ phòng karaoke trong LAN; Android là remote chọn bài và điều khiển theo quyền. Bản phát hành phải tự mang runtime, không bắt người dùng cài Node.js hoặc database. Tiếng Việt là ngôn ngữ mặc định. Phiên bản 1.0.0 chỉ được phát hành sau kiểm chứng các tiêu chí trong [ma trận nghiệm thu](testing/ACCEPTANCE.md).

## Người dùng và luồng chính

1. Host mở ứng dụng, chọn card Wi-Fi thật và màn hình phát. Tìm trực tiếp trên trang YouTube chính thức bên trong ứng dụng; bỏ Data API search và cấu hình key.
2. Điện thoại quét QR hoặc nhập mã 6 số, nhập tên và nhận quyền điều khiển/chèn ngay. Role mặc định admin do Host cấp khi pairing mới; Host vẫn có thể thu hồi/chặn. QR/code dùng một lần trong hai phút.
3. Windows và Android duyệt official website, không scrape kết quả; Host lấy oEmbed chỉ cho ID đã chọn. Dán URL/Android share vẫn là phương án phụ. Không cần key/quota Data API.
4. Chạm video tự gửi yêu cầu thêm với idempotency key, lấy tên và đóng picker sau ACK. Host kiểm quyền/giới hạn, ghi transaction, tăng revision rồi phát sự kiện. Android có nút Chèn bài trong Hàng chờ và thanh điều khiển cố định, không tab Điều khiển riêng.
5. Một player IFrame duy nhất hiển thị trên màn hình phát. Thao tác Play của người dùng đáp ứng autoplay policy; state thực tế từ player cập nhật về Host.
6. Kết thúc bài chuyển bài theo cấu hình. Khởi động lại khôi phục queue nhưng không tự phát âm thanh.

## Phạm vi

| Giai đoạn | Nội dung | Điều kiện nghiệm thu |
|---|---|---|
| Discovery | Môi trường, tài liệu YouTube, PoC Electron | Có log player thật hoặc ghi rõ blocker; chưa đầu tư UI hoàn chỉnh khi playback chưa xác minh |
| Foundation | Monorepo, contracts, Fastify, SQLite, auth, test | Build/typecheck và test nghiệp vụ chạy thật |
| Desktop MVP | Tìm YouTube trong app, queue bền vững, player, auto next | Video/kết quả thực tế, test khôi phục, lỗi audit được xử lý |
| Android MVP | Pairing QR/manual, tìm kiếm, queue realtime, remote/reconnect | APK thật và kiểm thử kết nối Host |
| Nâng cao | HDMI, fair/priority queue, thiết bị, session, library | Test phân quyền, đa thiết bị, hotplug và dữ liệu |
| Web Remote | PWA sau MVP Desktop/Android | Pairing, responsive, iPhone kiểm chứng |
| Release | Audit, installer Windows và APK | Không có lỗi nghiêm trọng, artifacts thật và hướng dẫn |

## Yêu cầu chức năng

- Luồng tìm tên/ca sĩ/keyword và danh sách kết quả dùng giao diện YouTube chính thức; tự bổ sung karaoke, chạm chọn/thêm/đóng. Metadata lấy riêng cho video đã chọn; không cam kết duration khi oEmbed không cung cấp. Phân trang/debounce của custom Data API search đã được thay bằng website. Playlist nội bộ nhận danh sách URL; YouTube playlist import chưa có.
- Bộ lọc nam/nữ/song ca/thể loại dựa trên keyword và metadata; không cam kết tone nhạc chính xác.
- Queue có ID riêng cho mỗi lượt hát, người chọn/thời điểm, batch, next/priority, reorder, xóa và xác nhận clear; cảnh báo trùng nhưng cho phép hát lại theo chính sách.
- Playback IDLE/LOADING/BUFFERING/PLAYING/PAUSED/ENDED/ERROR; play/pause/stop/next/replay/seek/volume/mute; xử lý autoplay blocked và error. Không quay về bài đã qua hoặc ghi lịch sử playback.
- Dual screen có một playback owner; UI điều khiển không tạo player thứ hai. QR và thông tin tiếp theo nằm ngoài vùng video.
- Device management có quyền Guest/Admin/Host; pairing mới mặc định Admin để điều khiển/chèn ngay. Guest là quyền sau khi Host thu hồi. Mọi quyền kiểm tại server; chặn thiết bị vô hiệu hóa REST/socket.
- Library lưu metadata cùng freshness timestamp; refresh/xóa theo chính sách API. Favorites/playlist là dữ liệu cục bộ, không phải lượt thích YouTube. Không có mục Lịch sử đã hát; backup mới không xuất lịch sử.
- Settings mục tiêu gồm phòng, mạng, cổng, màn hình, volume, auto next, giới hạn, backup/restore và diagnostics. Cấu hình YouTube API key đã bỏ theo yêu cầu.

## Yêu cầu phi chức năng

- Mục tiêu ít nhất 10 remote đồng thời và queue sync dưới 500 ms trong LAN ổn định; phải có số đo, không suy luận từ localhost.
- Server-authoritative, transaction/revision/idempotency chống trùng hoặc mất yêu cầu khi reconnect.
- SQLite migration, foreign keys, index, backup nhất quán và kiểm tra restore.
- Không secrets tĩnh trong source/log/QR; QR chỉ có credential pairing ngắn hạn. Session Android lưu secure storage, lỗi storage có fallback RAM được thông báo; không ghi token plaintext lâu dài.
- Không tự mở router/firewall, không expose Internet. HTTP LAN chỉ cho Wi-Fi tin cậy và phải công bố giới hạn.

## Ngoài phạm vi trước MVP ổn định

AI DJ, voice control, chấm điểm microphone, cloud, multi-room, mixer/ESP32 và phân phối thương mại chưa được kiểm chứng quyền nội dung.

## Phụ thuộc bắt buộc

Internet tới YouTube; Flutter/Android SDK để build; Windows có GUI; thiết bị Android và HDMI để nghiệm thu vật lý. Không yêu cầu API key. Android 0.3.1 có chế độ tương thích khi native mute không được WebView hỗ trợ; vẫn yêu cầu user gesture cho media và chặn/chuyển khỏi trang video khi chọn. Hành vi và âm thanh WebView cũ cần kiểm tra thật. Thiếu điều kiện kiểm thử không cho phép tự đánh dấu PASS.
