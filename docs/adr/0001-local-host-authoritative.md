# ADR 0001 — Local Host làm nguồn chuẩn

Trạng thái: ACCEPTED cho thiết kế. Ngày: 28/11/2026.

Chọn Electron + Fastify + SQLite trong một sản phẩm Windows, Flutter cho Android. Host làm nguồn chuẩn cho queue/playback/session; remote gửi command và nhận snapshot/event. Không yêu cầu cloud, Node.js hoặc database server ở máy người dùng cuối.

Queue dùng transaction, revision và idempotency theo thiết bị; không dùng video ID làm queue ID. Một playback owner duy nhất cho cả control/TV. Lợi ích là dữ liệu và quyền nhất quán; đánh đổi là Host phải đang chạy và LAN phải cho phép thiết bị giao tiếp.

Các phiên bản thư viện phải được chọn từ registry ổn định, khóa trong lockfile và kiểm tra compatibility; tài liệu không tự gán phiên bản chưa cài. Không đổi công nghệ chỉ để che thiếu SDK. Nếu Node SQLite/native module không tương thích Electron phải có ADR bổ sung trước khi thay thế.
