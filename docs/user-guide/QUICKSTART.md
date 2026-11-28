# Bắt đầu sử dụng bản phát triển 0.1.0

## Chọn bài khi chưa có API Key

Bạn vẫn có thể chọn và phát video bằng luồng sau; không cần tạo YouTube Data API key để bắt đầu.

1. Mở ATFUTA Host, vào **Phòng karaoke**.
2. Nhập tên bài hát hoặc ca sĩ, chọn **Tìm trên YouTube**. Ứng dụng mở trang tìm kiếm YouTube chính thức bằng trình duyệt mặc định và tự thêm từ khóa karaoke.
3. Chọn video trong trình duyệt, sao chép liên kết từ thanh địa chỉ hoặc nút Chia sẻ của YouTube.
4. Quay lại ATFUTA, dán vào **URL YouTube hoặc Video ID**, chọn **Thêm video**. Nhận liên kết youtube.com/youtu.be hoặc ID 11 ký tự; URL không hợp lệ sẽ bị từ chối.
5. Chọn **Mở màn hình karaoke**, rồi bấm **Phát** ở thanh điều khiển. Nếu YouTube chặn autoplay, bấm **Cho phép phát video** ngay trên màn hình karaoke.

Đây là tìm kiếm **bên ngoài trong trình duyệt**, không phải danh sách kết quả tìm kiếm bên trong ATFUTA. Ứng dụng không scrape kết quả và không dùng API không chính thức. Khi chưa có key, tên bài, channel, thumbnail và thời lượng chưa được xác minh đầy đủ; queue có thể hiển thị ID thay tên. Quyền phát, nhúng và hạn chế nội dung do YouTube quyết định. Có Internet vẫn là điều kiện phát video.

Để có kết quả tìm kiếm và metadata trong ứng dụng, bạn có thể cấu hình key sau theo [hướng dẫn tùy chọn](YOUTUBE-SETUP.md). Key không phải điều kiện bắt buộc cho luồng dán liên kết/IFrame.

## Thư viện và phiên karaoke

Trong **Thư viện & phiên**:

- Dán URL/ID để lưu hoặc bỏ yêu thích, rồi thêm lại vào hàng chờ.
- Tạo playlist cá nhân với mỗi dòng một liên kết hoặc phân tách bằng dấu phẩy; thêm tối đa 50 bài từ playlist mỗi lần.
- Tạo/kết thúc Party Session, xem phiên đã lưu và lịch sử đã hát.
- Chọn hàng chờ **Theo thứ tự thêm** hoặc **Luân phiên người hát**, rồi bấm áp dụng.

Các mục này là dữ liệu cục bộ của ATFUTA, không phải lượt thích/playlist/lịch sử trên tài khoản YouTube. Không cần đăng nhập YouTube vào ATFUTA. Một số chức năng nâng cao như thống kê chi tiết session, kéo thả và role Admin động chưa hoàn thiện.

## Sao lưu và khôi phục

Vào **Kết nối & cài đặt → Sao lưu & khôi phục**. **Lưu backup** mở hộp thoại chọn tệp JSON. Backup chứa hàng chờ, thư viện, lịch sử và sessions; không chứa API key hoặc token thiết bị.

**Khôi phục từ tệp** mở hộp thoại chọn JSON và yêu cầu xác nhận thay dữ liệu hiện tại. Hủy nếu cần giữ dữ liệu đang có. Tệp phải đúng schema và dưới 16 MiB. Khôi phục không tự phát video có âm thanh; bạn chủ động cho phép phát. Metadata cũ được loại theo chính sách foundation, nên một số tiêu đề có thể cần lấy lại.

## Kết nối Android và màn hình phụ

Máy tính/điện thoại cần cùng Wi-Fi tin cậy. Trong **Kết nối & cài đặt**, chọn địa chỉ LAN đúng và tạo QR một lần, hiệu lực hai phút, mỗi thiết bị một QR. Android source đã qua analyzer và8unit/widget tests; SDK portable đang cài sau khi người dùng chấp nhận riêng license chuẩn, APK chưa có kết quả cuối. Xem [trạng thái Android](../../apps/android/README.md). Không coi hướng dẫn này là bằng chứng kết nối vật lý đã PASS.

Source Android cũng đã có **Tìm trên YouTube** qua trình duyệt/ứng dụng ngoài và dán URL/ID để thêm qua Host khi không có key. Chưa build/kiểm thử native trên thiết bị; không tự thêm bài chỉ vì nhận liên kết chia sẻ.

Chọn màn hình xuất video rồi mở màn hình karaoke. Chỉ một player phát; cửa sổ điều khiển không tạo âm thanh thứ hai. HDMI/hotplug trên thiết bị thật chưa được nghiệm thu. HTTP LAN hiện chưa mã hóa, chỉ dùng mạng riêng tin cậy; không mở cổng router.
