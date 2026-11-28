# Kiến trúc hệ thống

## Bổ sung 0.2.0

Build Android phải chạy pub get sau khi native host tồn tại, kiểm tra registrant source và class_defs trong DEX. APK 0.1.0 đã thiếu camera/storage plugins, nên ZIP/chữ ký không thay kiểm tra native integration. Browser chọn bài dùng trang YouTube chính thức: Desktop WebContentsView sandbox/mute không Node/preload; Android WebView kiểm tra mute native trước load. Không scrape DOM/danh sách kết quả; Host dùng oEmbed cho video được chọn, Data API text search vẫn cần key. Pairing QR và mã 6 số alias one-time hai phút; lựa chọn network ưu tiên card Wi-Fi thật trước WSL/virtual. Chi tiết và giới hạn ở [release 0.2.0](releases/0.2.0.md).

Tài liệu này phân biệt **thiết kế mục tiêu** với trạng thái thực hiện ở [PROGRESS](../PROGRESS.md). Sơ đồ không phải bằng chứng mọi thành phần đã được triển khai.

Foundation0.1.0 hiện có Electron/React, Fastify/Socket.IO, `node:sqlite` và Flutter source. Contract Zod tại packages/protocol sinh JSON Schema/Dart DTO/OpenAPI một phần. Player đã tách commandAction/desiredState khỏi state quan sát qua report. Xem [API thực tế](api/README.md). Delta events, OpenAPI đầy đủ và nghiệm thu cross-platform vẫn cần hoàn thiện.

```mermaid
flowchart LR
    A[Android Flutter Remote] -->|REST + Socket.IO, session token| B[Fastify Local Server]
    C[Electron Control Center] -->|Host bridge giới hạn| B
    B --> D[(SQLite)]
    B -->|Key chỉ ở Host| E[YouTube Data API v3]
    C --> F[Playback owner duy nhất]
    F -->|HTTPS IFrame API| G[YouTube Embedded Player]
    F -->|Player events thực tế| B
```

## Ranh giới tiến trình và tin cậy

- Electron main khởi động/đóng backend, chọn màn hình và truy cập key qua OS storage; renderer không có Node.js.
- Renderer cục bộ có CSP, contextIsolation, sandbox, navigation allowlist; preload chỉ công khai phương thức nghiệp vụ cụ thể và kiểm tra sender.
- YouTube iframe là nội dung từ xa không tin cậy, không nhận IPC bridge/Node. Chỉ dùng API chính thức.
- Fastify kiểm tra Zod, auth và RBAC trên REST/socket. CORS là browser control, không phải authentication.
- Android không gọi YouTube Data API trực tiếp, không bao giờ nhận key. Remote reconnect phải lấy snapshot mới và bỏ event cũ theo revision.

## Monorepo mục tiêu

| Đường dẫn | Vai trò |
|---|---|
| apps/desktop | Electron main/preload, React control và playback surface |
| apps/android | Flutter/Dart, Riverpod, Dio, Socket.IO, scanner và discovery |
| apps/web-remote | PWA giai đoạn sau |
| packages/backend | Fastify routes, services, auth, sockets, lifecycle |
| packages/database | SQLite migrations, repositories, backup/restore |
| packages/youtube-provider | Interface và provider chính thức, error/quota/cache |
| packages/protocol | Schema nguồn chuẩn, sinh artifacts cho Dart/OpenAPI |
| packages/shared | Domain types và logic có thể chia sẻ |
| docs, tests, scripts | Tài liệu, kiểm tra tích hợp và công cụ release |

## Queue và playback

Mọi thay đổi queue đi qua transaction: xác thực → tra idempotency theo principal/key và request hash → kiểm tra expectedRevision → áp dụng mutation → tăng revision → lưu response → commit → emit. Trùng key cùng request trả lại kết quả cũ; trùng key khác request trả conflict. Revision cũ yêu cầu client resync. Queue item dùng UUID riêng, videoId không phải primary key.

Playback state do Host giữ, nhưng PLAYING/PAUSED/BUFFERING/ENDED/ERROR phải được xác nhận bởi player event. REST command là ý định, không phải xác nhận video đã phát. Progress tần suất giới hạn; không ghi database mỗi frame. Khi restart khôi phục queue và về trạng thái cần tương tác, không tự phát audio.

## Protocol mục tiêu

REST version `/api/v1`; host-only endpoints phải có phân quyền rõ ràng. Contract máy đọc được thuộc packages/protocol hoặc OpenAPI được sinh từ schema; không duy trì bản sao Dart/TS bằng tay như hai nguồn chuẩn.

Event envelope mục tiêu: `eventId`, `timestamp`, `sessionId`, `schemaVersion`, `queueRevision` khi liên quan và `payload`. Reconnect lấy state snapshot; event không thay thế dữ liệu bền vững. ACK chỉ sau commit. Danh mục endpoint thực tế sẽ được liệt kê từ code/OpenAPI; danh sách trong master prompt là yêu cầu, không phải tuyên bố đã có API.

## Dữ liệu mục tiêu

SQLite bật foreign keys và WAL phù hợp; migration có version. Nhóm bảng: settings/users/devices/auth_sessions; karaoke_sessions/songs/queue_items/playback_state/playback_history; favorites/playlists/playlist_items/search_history/audit_logs; idempotency records. Index cho session/order, device/token hash, videoId và timestamps.

Token chỉ lưu hash khi có thể; key API không nằm trong DB backup. Backup phải lấy snapshot nhất quán, restore xác thực schema, giữ bản cũ và không restore khi server đang ghi. Metadata YouTube có fetchedAt/expiresAt; không lưu media.

## LAN và pairing

Host chọn IPv4 interface, bind cổng cấu hình và quảng bá mDNS không chứa secrets. QR chứa version, endpoint và pairing token ngắn hạn. Pair tạo session Guest; không nhận role từ client. Admin chỉ do Host cấp. Token bị revoke phải ngắt socket và chặn REST ngay. Reconnect có exponential backoff và jitter, không gửi lại mutation thiếu idempotency key.

HTTP LAN có thể bị nghe lén hoặc sửa đổi bởi tác nhân trên mạng. MVP chỉ dùng trên LAN tin cậy; bản phát hành cần cân nhắc HTTPS với xác minh fingerprint/certificate sau pairing. Không tự thay firewall hoặc port forwarding.
