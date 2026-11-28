# ADR 0002 — Cổng khả thi YouTube trong Electron

Trạng thái: CONDITIONAL; PoC Electron thật đã quan sát PLAYING, chưa đủ bằng chứng âm thanh/bản đóng gói để nghiệm thu đầy đủ. Ngày nghiên cứu: 28/11/2026.

Chọn YouTube Data API v3 cho metadata và IFrame Player API cho playback. Không dùng downloader, audio extraction, scraping hoặc player thay thế.

PoC ưu tiên trang HTTP loopback với origin thực, Referrer-Policy `strict-origin-when-cross-origin`, playerVars.origin đúng origin trang và iframe HTTPS. Đây là phương án thử nghiệm để browser gửi danh tính tự nhiên; không bảo đảm mọi bản Electron hoặc nội dung sẽ phát được.

Không dùng origin hoặc Referer của website bên thứ ba. Nếu phải định danh WebView rõ ràng, làm theo yêu cầu app ID được đăng ký khi phân phối/cài đặt; không bịa package identity. Nếu Electron không đáp ứng yêu cầu, ghi rõ lỗi và đánh giá OS WebView hoặc browser hỗ trợ chính thức trước khi thay stack.

PoC phải ghi onReady, state, onError, onAutoplayBlocked; quan sát thời gian tiến và âm thanh thực. `onReady` một mình không chứng minh playback. Error 153 chỉ ra thiếu danh tính; không tắt webSecurity hay bypass header để làm test qua. Nút Play là tương tác người dùng; không bật flag vượt autoplay.

Nguồn: [IFrame API](https://developers.google.com/youtube/iframe_api_reference), [identity và player requirements](https://developers.google.com/youtube/terms/required-minimum-functionality), [Electron security](https://www.electronjs.org/docs/latest/tutorial/security). Chi tiết nghiên cứu và quy trình ở [feasibility](../testing/YOUTUBE-FEASIBILITY.md).
