# ATFUTA Karaoke Studio — yêu cầu sản phẩm

Ngày lập: 28/11/2026. Slogan: **Your Music. Your Party. Your Karaoke.**

## Mục tiêu

Ứng dụng Windows là máy chủ phòng karaoke trong LAN; Android là remote chọn bài và điều khiển theo quyền. Bản phát hành phải tự mang runtime, không bắt người dùng cài Node.js hoặc database. Tiếng Việt là ngôn ngữ mặc định. Phiên bản 1.0.0 chỉ được phát hành sau kiểm chứng các tiêu chí trong [ma trận nghiệm thu](testing/ACCEPTANCE.md).

## Người dùng và luồng chính

1. Host mở ứng dụng, chọn card Wi-Fi thật và màn hình phát. API key là tùy chọn cho Data API search; 0.2.0 không key vẫn duyệt trang YouTube chính thức ngay trong app, chọn video rồi xác nhận Add.
2. Khách dùng Android quét QR hoặc mã 6 số ngắn hạn, nhập tên rồi nhận session token Guest. QR/code dùng một lần trong hai phút.
3. Mọi truy vấn Data API đi qua Host, không chứa key ở client. Luồng không key dùng official embedded website, không scrape DOM/kết quả; Host lấy oEmbed cho video người dùng đã chọn. Dán URL vẫn là fallback.
4. Khách gửi yêu cầu thêm bài có idempotency key. Host kiểm tra quyền/giới hạn, ghi transaction, tăng revision rồi phát sự kiện.
5. Một player IFrame duy nhất hiển thị trên màn hình phát. Thao tác Play của người dùng đáp ứng autoplay policy; state thực tế từ player cập nhật về Host.
6. Kết thúc bài chuyển bài theo cấu hình. Khởi động lại khôi phục queue nhưng không tự phát âm thanh.

## Phạm vi

| Giai đoạn | Nội dung | Điều kiện nghiệm thu |
|---|---|---|
| Discovery | Môi trường, tài liệu YouTube, PoC Electron | Có log player thật hoặc ghi rõ blocker; chưa đầu tư UI hoàn chỉnh khi playback chưa xác minh |
| Foundation | Monorepo, contracts, Fastify, SQLite, auth, test | Build/typecheck và test nghiệp vụ chạy thật |
| Desktop MVP | Tìm kiếm, queue bền vững, player, auto next | API key hợp lệ, video thực tế và test khôi phục |
| Android MVP | Pairing QR/manual, tìm kiếm, queue realtime, remote/reconnect | APK thật và kiểm thử kết nối Host |
| Nâng cao | HDMI, fair/priority queue, thiết bị, session, library | Test phân quyền, đa thiết bị, hotplug và dữ liệu |
| Web Remote | PWA sau MVP Desktop/Android | Pairing, responsive, iPhone kiểm chứng |
| Release | Audit, installer Windows và APK | Không có lỗi nghiêm trọng, artifacts thật và hướng dẫn |

## Yêu cầu chức năng

- Tìm kiếm tên/ca sĩ/keyword, chế độ bổ sung karaoke, metadata và thời lượng, phân trang, debounce, dán URL; playlist import khi API/quyền cho phép.
- Bộ lọc nam/nữ/song ca/thể loại dựa trên keyword và metadata; không cam kết tone nhạc chính xác.
- Queue có ID riêng cho mỗi lượt hát, người chọn/thời điểm, batch, next/priority, reorder, xóa và xác nhận clear; cảnh báo trùng nhưng cho phép hát lại theo chính sách.
- Playback IDLE/LOADING/BUFFERING/PLAYING/PAUSED/ENDED/ERROR; play/pause/stop/next/previous/replay/seek/volume/mute; xử lý autoplay blocked và error.
- Dual screen có một playback owner; UI điều khiển không tạo player thứ hai. QR và thông tin tiếp theo nằm ngoài vùng video.
- Device management có quyền Guest/Admin/Host; mọi quyền được kiểm tra tại server. Chặn thiết bị vô hiệu hóa REST và socket.
- Library lưu metadata cùng freshness timestamp; refresh/xóa theo chính sách API. Favorites/history là dữ liệu cục bộ, không phải lượt thích hoặc lịch sử trên YouTube.
- Settings gồm phòng, mạng, cổng, key, màn hình, volume, auto next, giới hạn khách, backup/restore và diagnostics.

## Yêu cầu phi chức năng

- Mục tiêu ít nhất 10 remote đồng thời và queue sync dưới 500 ms trong LAN ổn định; phải có số đo, không suy luận từ localhost.
- Server-authoritative, transaction/revision/idempotency chống trùng hoặc mất yêu cầu khi reconnect.
- SQLite migration, foreign keys, index, backup nhất quán và kiểm tra restore.
- Không secrets trong source, logs, Android hoặc QR. Key lưu bằng cơ chế hệ điều hành khi đóng gói.
- Không tự mở router/firewall, không expose Internet. HTTP LAN chỉ cho Wi-Fi tin cậy và phải công bố giới hạn.

## Ngoài phạm vi trước MVP ổn định

AI DJ, voice control, chấm điểm microphone, cloud, multi-room, mixer/ESP32 và phân phối thương mại chưa được kiểm chứng quyền nội dung.

## Phụ thuộc bắt buộc

Internet tới YouTube; API key đã bật YouTube Data API nếu dùng card kết quả riêng; Flutter/Android SDK để build; Windows có GUI; thiết bị Android và HDMI cho kiểm thử vật lý. Thiếu key không chặn official website trong app/chọn video/Add hoặc dán URL. Android WebView phải hỗ trợ native mute trước khi load search browser; unsupported có fallback/cập nhật thủ công. Thiếu điều kiện kiểm thử không cho phép tự đánh dấu PASS.
