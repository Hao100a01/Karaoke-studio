# Cập nhật và dùng ATFUTA 0.2.0

**Cập nhật cả Windows Host và Android Remote.** APK Android 0.1.0 có lỗi thiếu plugin native đã xác nhận; bản 0.2.0 sửa đóng gói. Chưa có kết quả kiểm thử lại trên điện thoại Android 11 của bạn, nên các bước dưới đây là cách sử dụng và chẩn đoán, không phải báo cáo thiết bị đã PASS.

## Cập nhật

1. Đóng ATFUTA Host/Portable 0.1.0 trên Windows, kể cả cửa sổ phát nhạc. Cài [Windows Setup 0.2.0](../../releases/ATFUTA-Karaoke-Studio-Setup-v0.2.0-x64.exe) hoặc dùng [Portable 0.2.0](../../releases/ATFUTA-Karaoke-Studio-Portable-v0.2.0-x64.exe). Không chạy hai phiên bản song song trên cùng cổng. Packaged executable đã kiểm thử; cài installer trên máy sạch và portable wrapper trực tiếp vẫn chưa nghiệm thu.
2. Chép và cài [Android Remote 0.2.0](../../releases/ATFUTA-Karaoke-Remote-v0.2.0-development.apk) lên điện thoại. Cùng package và chứng chỉ Android Debug với 0.1.0, version code tăng lên 2; chọn cập nhật, giữ dữ liệu, không cần gỡ ứng dụng cũ. Việc nâng cấp thật chưa được kiểm thử trong môi trường này.
3. Nếu Android yêu cầu quyền cài APK từ ứng dụng quản lý tệp/trình duyệt đang mở, cho phép nguồn đó để cài development APK. Bản này chưa phát hành Play Store và chưa có khóa production riêng.

## Kết nối cùng Wi-Fi

1. Mở **Kết nối & cài đặt → Điện thoại tham gia** trong Host 0.2.0.
2. Ở **Card mạng và địa chỉ máy tính**, chọn Wi-Fi thật của PC. Tránh mục ghi **mạng ảo**, WSL, VPN hoặc IP loopback `127.0.0.1`. Host đã ưu tiên card thật, nhưng vẫn kiểm tra IP hiển thị. Không nhập IP mẫu từ tài liệu nếu PC của bạn dùng địa chỉ khác.
3. Bấm **Tạo mã tham gia mới**. QR và mã 6 số dùng một lần trong hai phút; sau một điện thoại tham gia thành công cần tạo mã khác cho thiết bị tiếp theo.
4. Android: quét QR hoặc nhập IP PC/cổng và mã 6 số. Chỉ nhập IP sẽ dùng cổng 3210; nếu Host hiển thị cổng khác, nhập `IP:cổng` đúng như Host. Nhập tên người hát rồi kết nối.
5. Nếu camera chưa mở, chọn **Mở quyền ứng dụng**, bật Camera, quay lại và thử mở lại scanner. Có thể dùng IP/mã 6 số để kết nối mà không cần camera.

Secure storage lỗi sẽ có thông báo giữ phiên tạm trong RAM; khi đóng app có thể phải ghép nối lại. Bản 0.2.0 không ghi bearer token vào file văn bản để né keystore.

## Nếu vẫn lỗi kết nối

Bấm **Kiểm tra kết nối tới PC** trong Android. Hoặc mở trình duyệt điện thoại và nhập **đúng địa chỉ health đang hiện trong Host**, ví dụ `http://IP-PC:3210/api/v1/health`.

- Nếu thấy JSON có `service: atfuta-karaoke-host`, mạng đã tới đúng dịch vụ. Tạo mã mới trong Host và ghép nối lại; mã cũ có thể hết hạn hoặc đã dùng.
- Nếu trang không mở, kiểm tra đúng Wi-Fi/IP/cổng, mạng khách/AP Isolation và quyền mạng riêng của ứng dụng trong Windows Firewall. Ứng dụng không tự đổi firewall; không cần mở cổng router ra Internet.
- HTTP LAN chưa mã hóa, chỉ dùng Wi-Fi riêng tin cậy. Cùng tên Wi-Fi chưa đảm bảo router cho phép hai thiết bị giao tiếp.

## Chọn bài không cần API key

Windows: nhập tên bài hoặc ca sĩ rồi bấm **Chọn bài trong ứng dụng**. Android: **Tìm bài → Tìm và chọn bài trong ứng dụng**. Duyệt trang YouTube chính thức trong ATFUTA, chạm một video, kiểm tra tên bài rồi bấm **Thêm bài đang chọn** ở giao diện ATFUTA. Queue chỉ cập nhật sau khi Host xác nhận.

Đây là trang YouTube được nhúng, giữ giao diện/branding/quảng cáo của YouTube; không phải bộ card kết quả riêng không key và không scrape DOM. Host dùng oEmbed chính thức cho metadata video đã chọn; thời lượng chưa biết có thể chưa hiển thị. Cách dán URL/ID vẫn có sẵn khi cần.

Browser chọn bài được mute để máy tính là nơi phát nhạc. Nếu Android báo WebView chưa hỗ trợ mute, app không tải YouTube trong WebView đó: cập nhật **Android System WebView** bằng Play Store theo thao tác của bạn rồi thử lại; hoặc dùng cách dán URL. Không tự động cập nhật công cụ hệ thống.

Mở màn hình karaoke trên Host và bấm phát. Nếu YouTube yêu cầu tương tác, bấm cho phép phát trên cửa sổ karaoke. Nội dung vẫn tùy quyền nhúng/hạn chế của YouTube. Chưa kiểm tra âm thanh và HDMI vật lý.
