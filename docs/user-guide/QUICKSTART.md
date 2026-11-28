# Bắt đầu với ATFUTA 0.2.0

**Cập nhật cả Windows Host và Android Remote lên 0.2.0.** APK 0.1.0 thiếu plugin camera/secure storage đã xác nhận. Xem [hướng dẫn cập nhật đầy đủ](UPGRADE-0.2.0.md); không cần gỡ Android cũ, bản mới cùng package/chữ ký debug để intended upgrade giữ dữ liệu.

## Kết nối điện thoại

1. Đóng Windows Host/Portable 0.1.0 rồi mở Host 0.2.0.
2. Vào **Kết nối & cài đặt → Điện thoại tham gia**, chọn IP **Wi-Fi thật**, tránh WSL/VPN hoặc mục ghi mạng ảo.
3. Bấm **Tạo mã tham gia mới**. Mã 6 số và QR dùng một lần trong hai phút.
4. Android 0.2.0: quét QR hoặc nhập IP/cổng và mã 6 số. Chỉ nhập IP dùng cổng 3210; nếu Host dùng cổng khác phải nhập đúng.
5. Camera lỗi: mở quyền ứng dụng, bật Camera rồi thử lại; nhập mã tay vẫn dùng được.
6. Nếu chưa kết nối, bấm **Kiểm tra kết nối tới PC** hoặc mở health URL hiển thị trên Host trong trình duyệt điện thoại. JSON service atfuta-karaoke-host nghĩa là đã tới Host; không mở được thì kiểm tra mạng/IP/cổng/AP Isolation/quyền mạng riêng của Windows.

Không mở router ra Internet. HTTP LAN chưa mã hóa, chỉ dùng Wi-Fi riêng tin cậy. Native camera/keystore/LAN trên Android 11 của người dùng vẫn cần kiểm tra lại sau nâng cấp.

## Chọn bài không cần API key

Windows: nhập tên bài và bấm **Chọn bài trong ứng dụng**. Android: **Tìm bài → Tìm và chọn bài trong ứng dụng**. Duyệt giao diện YouTube chính thức ngay trong ATFUTA, chọn video, kiểm tra tên rồi bấm **Thêm bài đang chọn**. Không cần mở browser ngoài hoặc copy URL.

Host lấy metadata oEmbed chính thức của video được chọn. Đây là trang YouTube nhúng, không scrape DOM/danh sách kết quả và không phải card kết quả tùy biến không key. Tìm kiếm Data API dạng card riêng vẫn cần key tùy chọn. Cách dán URL/ID vẫn có sẵn.

Browser chọn bài được mute. Nếu Android System WebView chưa hỗ trợ mute, app không tải trang đó và yêu cầu bạn cập nhật WebView; có thể dán URL thay thế. Máy tính là nơi phát nhạc.

Mở màn hình karaoke trên Host và bấm phát; nếu YouTube chặn autoplay, cho phép phát trực tiếp trên cửa sổ karaoke.

## Thư viện và sao lưu

**Thư viện & phiên** quản lý favorites, playlist, lịch sử, session và standard/fair queue cục bộ. Đây không phải dữ liệu tương tác trên tài khoản YouTube.

**Kết nối & cài đặt → Sao lưu & khôi phục** xuất JSON hoặc chọn tệp restore có xác nhận. Restore thay dữ liệu ứng dụng và không tự phát audio; backup không có API key hoặc token thiết bị.

Bản development 0.2.0 chưa nghiệm thu điện thoại thật, âm thanh, HDMI, 10 thiết bị, clean install hoặc direct portable runtime. Xem [release notes](../releases/0.2.0.md).
