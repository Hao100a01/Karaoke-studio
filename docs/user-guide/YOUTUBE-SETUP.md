# Chuẩn bị YouTube API

API key là **tùy chọn**, dùng cho tìm kiếm Data API với danh sách card riêng và metadata đầy đủ bên trong Host. Bản 0.2.0 không key vẫn [duyệt trang YouTube chính thức trong app, chọn video rồi thêm](UPGRADE-0.2.0.md); Host lấy oEmbed chính thức cho video đã chọn. Không cần key cho IFrame playback. Chưa có key hợp lệ thì riêng tìm kiếm Data API chưa được nghiệm thu.

1. Đăng nhập [Google Cloud Console](https://console.cloud.google.com/), tạo hoặc chọn project của bạn.
2. Bật **YouTube Data API v3** trong API Library của project.
3. Tạo API key, giới hạn API được phép dùng tới YouTube Data API và thiết lập restriction phù hợp cách Host gọi API. Không áp dụng browser-referrer restriction máy móc cho request server-side.
4. Chỉ cung cấp key trong cơ chế cấu hình riêng của Host. Không dán vào Git, chat, screenshot, URL pairing, Android hoặc log. Không cần gửi key cho đội phát triển để viết source.
5. Xem trang quotas của project; khả năng tìm kiếm phụ thuộc quota thực tế. Khi hết quota, ứng dụng phải báo rõ thay vì chuyển sang nguồn scrape.
6. Kiểm tra một truy vấn có dấu tiếng Việt; xác nhận response thật và metadata, rồi thử video cho phép nhúng. Search thành công không đảm bảo player phát được mọi kết quả.

Các thao tác public metadata thông thường dùng API key. Dữ liệu riêng tư của tài khoản có thể cần OAuth và nằm ngoài MVP nếu chưa triển khai luồng đồng ý/quản lý token. [Hướng dẫn chính thức](https://developers.google.com/youtube/v3/getting-started)

IFrame Player không yêu cầu key Data API để phát, nhưng cần Internet, nội dung được phép và danh tính/referrer đúng. Lỗi player 153 không được xử lý bằng cách đổi key tìm kiếm hoặc giả mạo website khác; xem [kiểm chứng playback](../testing/YOUTUBE-FEASIBILITY.md).

## Xử lý sự cố

| Triệu chứng | Kiểm tra |
|---|---|
| Key không hợp lệ / API chưa bật | Project, API Library và restriction; không ghi key vào báo cáo |
| Quota exhausted | Quota dashboard và thời điểm reset của Google; chờ hoặc xin quota hợp lệ |
| Kết quả không có video | Từ khóa/filter, trang tiếp theo và khả năng video còn public |
| Video không nhúng được | Thử video được phép; ghi error100/101/150 thực tế |
| Player không khởi tạo | Internet, CSP, origin, referrer và log đã loại secrets |
| Autoplay bị chặn | Bấm Play trên player hoặc nút tương tác được hỗ trợ |

Ứng dụng dùng YouTube phải có điều khoản và privacy policy thích hợp trước phát hành, bao gồm [YouTube Terms of Service](https://www.youtube.com/t/terms). Không lưu mật khẩu tài khoản YouTube.
