# Tìm và chọn bài trên YouTube

Từ 0.3.0, ứng dụng không dùng YouTube Data API để tìm bài, không cần Google Cloud project hoặc API key. Cấu hình key và provider Data API đã được gỡ. Key cũ không được đọc hoặc sử dụng.

Windows: nhập tên bài → **Tìm trên YouTube**. Android: **Tìm bài** → nhập tên → **Tìm và chọn bài trong ứng dụng**. Kết quả là trang YouTube chính thức bên trong ứng dụng.

**Chạm một video để tự thêm và đóng trình chọn bài.** Không cần bấm Thêm lần nữa hoặc mở trang xem video. Chỉ đóng sau khi Host xác nhận; lỗi thì cửa sổ còn mở và cho thử lại. Bài đang phát không bị thay thế. Trình chọn bài luôn tắt tiếng.

Host chỉ dùng oEmbed chính thức cho ID đã chọn để lấy tên, không tìm kiếm Data API hoặc scrape DOM. Metadata lỗi thì dùng tên/ID dự phòng; thời lượng chưa biết là 0:00. YouTube quyết định quyền phát.

Android cần kết nối phòng trên PC. Từ APK 0.3.1, WebView chưa hỗ trợ native mute vẫn tìm/chọn được bằng chế độ tương thích; không cần cập nhật WebView chỉ để vượt lỗi MUTE_AUDIO. Ứng dụng yêu cầu thao tác người dùng cho media và chuyển khỏi trang video khi chọn. Có thể dán liên kết làm phương án phụ.

Cần Internet cho YouTube và cùng LAN để điện thoại gửi bài tới PC. Không tải media, bỏ quảng cáo hoặc thay đổi player. Video có thể bị giới hạn nhúng, khu vực hoặc độ tuổi.
