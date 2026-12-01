# Chủ phòng Windows, Linux và Android TV Box — 0.4.0 preview

## Mô hình sử dụng

Máy Windows/Linux hoặc TV Box mở phòng và phát YouTube. Điện thoại cùng mạng mở APK ATFUTA để quét QR/nhập IP + mã phòng, tìm bài trên YouTube, chọn/chèn bài và điều khiển phát. Không cần YouTube Data API key. Không có Bài trước hoặc lịch sử bài đã phát.

## Android TV Box

1. Cài APK **0.4.0 trên cả TV Box và điện thoại**. APK cũ chỉ dùng Socket.IO, chưa nhận transport TV Host.
2. Trên TV chọn **Mở phòng trên TV Box / thiết bị này**. App giữ màn hình sáng khi mở phòng; không cần PC hoặc Termux.
3. Dùng IP của mạng Wi-Fi/Ethernet nối với điện thoại. Nếu có nhiều IP, chọn đúng mạng trong danh sách trên TV.
4. Điện thoại chọn Quét QR hoặc nhập IP và mã 6 số. Mã dùng một lần, hết hạn sau 2 phút; mã mới hiện tự động sau khi có thiết bị ghép. Thiết bị mới có quyền điều khiển/chèn ngay.
5. Điện thoại vào **Tìm bài**, chạm video để tự thêm tên bài và đóng trình chọn. Vào Hàng chờ → **Chèn bài** để đưa bài lên lượt tiếp theo.
6. Chọn **Phát** trên điện thoại hoặc TV. Nếu YouTube yêu cầu thao tác trực tiếp, dùng remote chọn **Cho phép phát video** trên TV. YouTube vẫn quyết định quyền nhúng/phát.
7. **Ẩn mã phòng** mở rộng vùng player. Back/Đóng phòng yêu cầu xác nhận; hàng chờ vẫn được lưu. Mở lại giữ bài hiện tại ở trạng thái tạm dừng và yêu cầu ghép lại điện thoại.

Giữ ATFUTA ở phía trước trong khi sử dụng; đưa app xuống nền sẽ tạm dừng nhạc. Đây không phải service phát nền hoặc tự khởi động cùng TV. TV Box phải có Android System WebView hoạt động và Internet. Mục tiêu kiểm thử vật lý là Android 10 trở lên, APK gồm armv7/arm64/x86_64; không cam kết mọi firmware TV Box đều hỗ trợ YouTube/WebView.

TV Host preview có room/pairing, SQLite, hàng chờ, thêm/xóa/chèn, phát/tạm dừng/dừng/bài tiếp/phát lại/seek/volume/mute, tự qua bài khi ENDED hợp lệ. Đồng bộ bằng polling một giây, không triển khai giả Socket.IO. Chưa có library/favorites/playlist/fair queue/backup-restore/session UI và quảng bá mDNS tương đương desktop. Dùng QR hoặc IP, không dựa vào nút tìm LAN để phát hiện TV Host. Chức năng này là preview, không đánh dấu ngang đầy đủ desktop.

## Linux

Gói x64 gồm **AppImage** và **DEB**, dùng cùng Electron/backend/SQLite/UI với Windows. Build trên Ubuntu CI, không cần Wine.

```sh
npm ci
npm run typecheck
npm test
npm run build
npm start
# Đóng gói trên Linux:
npm run package:linux
```

AppImage: cho phép thực thi file rồi mở trong phiên desktop có GUI. Nếu hệ thống thiếu FUSE, dùng DEB hoặc cơ chế giải nén AppImage của hệ thống. Không chạy ứng dụng bằng root hoặc tắt sandbox để dùng hàng ngày. CI dùng Xvfb và `--no-sandbox` chỉ cho runner cô lập.

Trong app chọn màn hình karaoke, mở QR/mã phòng rồi kết nối điện thoại như Windows. Hỗ trợ desktop Linux x64 được kiểm thử trước; Linux ARM64, Wayland/HDMI/âm thanh và các distro khác cần nghiệm thu riêng.

## Dữ liệu và an toàn

Mỗi thiết bị chủ phòng có database riêng; không tự chuyển dữ liệu Windows sang Android. TV lưu tại SQLite trong vùng riêng của APK, cập nhật các section thay đổi trong transaction để tránh ghi lại toàn bộ hàng chờ mỗi lần báo tiến độ. Token thiết bị lưu dạng hash trên Host; quyền report player và cấp mã chỉ dành cho Host. Rate/body limit, TTL, idempotency và revision được kiểm ở server. Player/bootstrap chứa quyền Host chỉ phục vụ loopback, chặn Origin lạ và Host header không thuộc IP thiết bị.

Chỉ dùng LAN tin cậy vì HTTP không mã hóa token khi truyền. Không mở Host ra Internet. Không tải video/audio, che player hoặc bỏ quảng cáo.

## Bằng chứng và phần cần kiểm tra thật

Linux baseline commit `13ecade`: [CI 46598780318](https://github.com/Hao100a01/Karaoke-studio/actions/runs/46598780318), cả ba job PASS, có AppImage/DEB, Electron thật khởi động, pairing/queue/Next và tạo cửa sổ phát riêng. Smoke này **không xác nhận phát YouTube/âm thanh trên Linux**.

Android: 46 test gồm lõi Host, TCP thật trên Dart VM, wire model, polling/reconnect điện thoại, single-use/expiry/blocking, transaction failure, stale report, forward-only và UI fixture 720p/1080p/Enter. Các test SQLite dùng adapter bộ nhớ để kiểm tra rollback; native SQLite được kiểm registrant/DEX khi build APK, chưa thay thế kiểm tra lưu/khôi phục trên TV Box thật.

Trước nghiệm thu: TV Box Android 10/11/12+, armv7/arm64, WebView thực, remote D-pad/Back, YouTube IFrame, tiếng/HDMI, reconnect Wi-Fi/Ethernet, 2–10 điện thoại, restart và mất điện. Trạng thái vật lý: **NOT_VERIFIED**.
