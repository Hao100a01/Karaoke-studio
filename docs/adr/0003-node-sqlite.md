# ADR 0003 — SQLite tích hợp Node.js

Trạng thái: ACCEPTED cho foundation 0.1.0, cần tái kiểm tra khi đổi runtime.

Backend sử dụng `DatabaseSync` từ `node:sqlite` thay vì native addon bên ngoài. Node >=24 là yêu cầu phát triển; Electron45.5.0 hiện có Node24.22.3. Lợi ích là không phải rebuild một addon SQLite riêng cho ABI Electron. `node:sqlite` vẫn có caveat experimental trong runtime này; cần pin runtime và theo dõi thay đổi API.

Đã chạy20integration tests trên Node và smoke test native Electron dùng REST queue/persistence. Điều đó kiểm chứng tương thích foundation ở runtime đã ghi, chưa chứng minh mọi bản Electron hoặc mọi Windows sạch. SQLite bật WAL, foreign_keys, busy_timeout, migration version và BEGIN IMMEDIATE transaction. JSON backup/restore có schema strict và transaction; đầy đủ schema/upgrade/clean-machine release còn cần nghiệm thu.

Không đổi sang lưu JSON file để che lỗi database. Nếu đổi Electron/Node, chạy lại migration/persist/concurrency/restart và clean-machine install.
