# ADR 0004 — Host đa nền tảng và TV Box

Trạng thái: IMPLEMENTED PREVIEW 0.4.0; nghiệm thu thiết bị thật NOT_VERIFIED.

Linux dùng lại Electron + Fastify + node:sqlite của Windows, build AppImage/DEB trên Linux CI và chạy Electron thật qua Xvfb. Không port backend desktop sang runtime mới chỉ để tạo gói Linux.

Android TV Box không chạy Electron. APK có server dart:io trong vòng đời màn hình chủ phòng, HostRoom xử lý tuần tự và SqliteHostStore lưu section trong transaction. Giữ các DTO/REST cốt lõi tương thích điện thoại; health công bố `realtime: polling`, client mới dùng GET state mỗi giây. Không tuyên bố Socket.IO parity. Queue revision/idempotency, quyền Host/admin, mã một lần/TTL, token hash, rate/body limits, stale report và restore-paused được test riêng cho implementation Dart.

Trình phát dùng YouTube IFrame API chính thức trên trang HTTP loopback, assets đóng gói trong APK. TS PlaybackDriver được dùng chung với desktop và build thành asset JS để cùng chặn callback ENDED của lượt cũ. Script/HTML không chứa token; bootstrap token chỉ trả loopback với Host/Origin validation, CSP và no-store. Không giả mạo client, scrape tìm kiếm hoặc tải nội dung YouTube.

TV Host chỉ tồn tại khi mở màn hình Host, giữ màn hình sáng và tạm dừng khi app xuống nền; không thêm foreground service hoặc auto-start. Đây là lựa chọn lifecycle rõ ràng của preview. Library/fair/backup/discovery chưa port, không tạo endpoint trả thành công giả. Node/Dart giữ hai implementation nên mọi thay đổi contract/nghiệp vụ phải có kiểm thử tương thích ở cả hai.
