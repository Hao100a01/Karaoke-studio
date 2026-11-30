# Cài Android Remote 0.1.0 development

**Bản Android hiện tại: [0.3.1](../releases/0.3.1-android.md)**, cài đè và dùng với Host Windows 0.3.0. Bản này sửa WebView cũ chặn tìm bài, thêm thanh điều khiển cố định và nút Chèn bài. Phần 0.1/0.2 bên dưới là lịch sử.

**Không dùng APK 0.1.0 nữa:** bản này thiếu native camera/secure storage plugins đã xác nhận. Xem [cập nhật Host và Android 0.2.0](UPGRADE-0.2.0.md), cùng chữ ký debug để intended upgrade giữ dữ liệu. Phần dưới chỉ giữ thông tin lịch sử.

Đã build APK thật và xác minh cấu trúc/chữ ký bằng Android tools chính thức. Đây là bản **development ký Android Debug**, chưa phải APK release production 1.0.0 và chưa được chạy trên thiết bị thật trong phiên phát triển này.

Đây là APK cuối sau sửa thứ tự đồng bộ; analyzer không issue và 10 unit/widget tests PASS. Kích thước/hash dưới đây khớp manifest bàn giao.

Tệp: [ATFUTA-Karaoke-Remote-v0.1.0-development.apk](../../releases/ATFUTA-Karaoke-Remote-v0.1.0-development.apk).

| Thông tin | Giá trị |
|---|---|
| Package ID | studio.atfuta.atfuta_remote |
| Version / code | 0.1.0 / 1 |
| Android tối thiểu | Android 7.0, API 24 |
| Target SDK | 36 |
| Kiến trúc trong APK | arm64-v8a, armeabi-v7a, x86_64 |
| Kích thước | 202016385 bytes |
| SHA-256 | `bac13fd001b43d1634413f3ffc1dc7a401a79a6e2de5eb726ea590dc6a47fc6e` |

## Cài và tham gia phòng

1. Chép APK sang điện thoại Android 7.0 trở lên, mở tệp để cài. Nếu Android yêu cầu, cho phép ứng dụng quản lý tệp/trình duyệt bạn đang dùng cài APK từ nguồn này. Đây là sideload, không phải cài qua Play Store.
2. Mở ATFUTA Host trên Windows; máy tính và điện thoại dùng cùng Wi-Fi tin cậy.
3. Trong Host, vào **Kết nối & cài đặt**, chọn địa chỉ LAN đúng và tạo QR. Mỗi QR dùng một lần trong hai phút; tạo QR khác cho điện thoại tiếp theo.
4. Mở ATFUTA Remote, nhập tên người hát, quét QR và cấp quyền camera nếu dùng scanner. Có thể nhập IP, cổng và pairing token thủ công khi cần.
5. Chưa có API key: chọn **Tìm trên YouTube**, chọn video ở YouTube chính thức, sao chép liên kết rồi dán vào Remote để thêm bài qua Host.
6. Guest được chọn bài/xem queue. Host có thể cấp quyền Admin trong quản lý thiết bị để bật điều khiển; thu hồi sẽ đồng bộ lại quyền.

Không cần cài Flutter, Java hoặc Android SDK trên điện thoại người dùng. Cần Internet để mở/phát YouTube và Wi-Fi LAN cho Remote trao đổi với Host. HTTP LAN của bản phát triển chưa mã hóa, chỉ thử trên mạng riêng tin cậy.

## Cần xác minh trên thiết bị

Chưa kiểm tra cài/mở APK thật, camera/QR, mDNS, secure storage, Android Share Intent cold/warm launch, reconnect qua Wi-Fi hoặc nhiều thiết bị. Nếu không kết nối được, kiểm tra cùng mạng, địa chỉ LAN, QR chưa hết hạn và AP isolation; không tự mở router. Không coi việc APK build/chữ ký hợp lệ là các tính năng vật lý đã PASS.

Bằng chứng build: [build-apk.json](../../apps/android/.artifacts/build-apk.json), [apk-inspection.json](../../apps/android/.artifacts/apk-inspection.json). Cách build từ source ở [README Android](../../apps/android/README.md).
