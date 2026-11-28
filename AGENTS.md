# ATFUTA Karaoke Studio — quy tắc phát triển

## Mục tiêu và bằng chứng

- UI, tài liệu và báo cáo: tiếng Việt; mã nguồn và tên symbol: tiếng Anh.
- Không tuyên bố production-ready, phát YouTube thành công hoặc có installer/APK nếu chưa chạy và lưu bằng chứng tương ứng.
- Phase 0 xác minh IFrame trong Electron là cổng trước khi đầu tư giao diện hoàn chỉnh. Có thể xây dựng foundation độc lập trong lúc chờ môi trường.
- Không tải video/audio YouTube, bỏ quảng cáo, che player, giả mạo danh tính client hoặc vượt hạn chế nền tảng.
- Không ghi đè thay đổi người dùng; không xóa dữ liệu; không đổi firewall hoặc cài công cụ cấp hệ thống khi chưa được phép.
- Không commit API key, token, database cá nhân hoặc log chứa secrets.

## Ownership hiện tại

| Workstream | File ownership | Trách nhiệm |
|---|---|---|
| Director / tích hợp | root config, scripts, apps/desktop, packages/shared, packages/protocol, tests | PoC Electron, contract, build và review tích hợp |
| Kiến trúc / tài liệu | docs/**, README.md, TASKS.md, PROGRESS.md, CHANGELOG.md, AGENTS.md | PRD, ADR, bằng chứng và hướng dẫn |
| Backend / dữ liệu | packages/backend/**, packages/database/**, packages/youtube-provider/** | API, auth, queue, SQLite, YouTube |
| Android | apps/android/** | Flutter remote và test Android |

Chỉ sửa file ngoài ownership sau khi phối hợp với người phụ trách. Có tối đa bốn agent hoạt động đồng thời; các vai trò chuyên môn khác được gộp vào bốn workstream này.

## Kiểm tra và review

- Chạy các script build/typecheck/test thực tế được khai báo trong package.json; không coi script chưa tồn tại là đã chạy.
- Backend: test transaction, idempotency, queue revision, phân quyền, token hết hạn và khôi phục dữ liệu.
- Desktop: test bằng Electron thật cho playback; browser test không thay thế Electron test.
- Android: flutter analyze, flutter test, build APK và thiết bị thật; chưa có SDK phải đánh dấu BLOCKED/NOT_VERIFIED.
- Mỗi task có acceptance criteria; cập nhật TASKS, PROGRESS, CHANGELOG sau milestone. Người tích hợp review module trước khi đưa vào bản phát hành.
- Trạng thái: TODO, IN_PROGRESS, BLOCKED, REVIEW, TESTING, DONE, NOT_VERIFIED. Chỉ DONE khi có kết quả kiểm chứng.

## Context

Ưu tiên lean-ctx MCP cho đọc/search/shell theo hướng dẫn người dùng tại C:\Users\william_cuong\.codex\LEAN-CTX.md. Không vượt chặn đường dẫn của công cụ. Không có secrets trong output hoặc báo cáo.
