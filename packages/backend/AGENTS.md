# Backend ownership

- Agent Backend sở hữu `packages/backend`, `packages/database`, `packages/youtube-provider`.
- TypeScript strict; schema Zod kiểm tra mọi input. REST yêu cầu bearer; Socket.IO xác thực riêng.
- Không ghi API key/token vào log. Khách không được điều khiển player hoặc sửa bài của người khác.
- Host có thể cấp `admin` qua PATCH `/api/v1/devices/:id/role`; quyền đọc lại từ SQLite mỗi REST request. Admin điều khiển player/quản lý queue; pairing, quản lý thiết bị, report playback, backup/restore, start/end session vẫn chỉ Host.
- Queue mutation phải dùng SQLite transaction, revision và idempotency key.
- Chạy `npm test -- packages/backend` và typecheck ở root sau thay đổi.
- Test provider chỉ được inject vào test; production dùng API chính thức.
- Phase 0 chưa có kiểm chứng YouTube thực tế/thiết bị LAN; không đánh dấu hoàn thành sản phẩm.
