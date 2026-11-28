# API foundation 0.2.0

Nguồn routes thực tế: `packages/backend/src/index.ts` và `library.ts`. Schema nguồn chuẩn tại `packages/protocol/src/index.ts`; `npm run protocol:generate` sinh [JSON Schema](../../packages/protocol/generated/schema.json), [OpenAPI một phần](../../packages/protocol/generated/openapi.json) và Dart DTO. `npm run protocol:check` phát hiện drift. OpenAPI hiện chỉ mô tả state/player-state, chưa toàn bộ API.

## Authentication

REST trừ health/info/pair yêu cầu `Authorization: Bearer <token>`. Host token do Electron giữ; Guest session nhận từ pairing, thời hạn mặc định12giờ. Pairing token mặc định2phút, dùng một lần. Socket.IO handshake dùng `auth: {token}`; token hết hạn hoặc bị block sẽ ngắt socket. Host có thể cấp Guest→Admin; role lưu trong DB và đọc lại mỗi REST, không phải quyền cố định trong token. Client không được tự cấp Admin.

| Method / path | Quyền | Input / output chính |
|---|---|---|
| GET /api/v1/health | Public | status,service=atfuta-karaoke-host,version,schemaVersion,instanceId,serverTime,pairingRequired,pairingTokenTtlSeconds |
| GET /api/v1/server/info | Public | name/version/pairingRequired |
| POST /api/v1/auth/pairing | Host | Tạo pairingToken,joinCode 6 số,expiresAt; token/code là alias dùng một lần |
| POST /api/v1/auth/pair | Public + pairing | pairingToken nhận token QR hoặc mã 6 số,name,deviceName? → token/expiresAt/device |
| GET /api/v1/state | Session | revision,queue,player,devices |
| GET /api/v1/queue | Session | revision,items |
| POST /api/v1/queue | Session | videoId,title?,revision,idempotencyKey → item,duplicate,revision |
| POST /api/v1/queue/batch | Host/Admin | videoIds tối đa50,revision,idempotencyKey |
| POST /api/v1/queue/:id/priority | Host/Admin | revision,idempotencyKey; đưa bài lên đầu |
| POST /api/v1/queue/:id/play | Host/Admin | revision,idempotencyKey; chọn phát ngay |
| DELETE /api/v1/queue/:id | Host/Admin hoặc người chọn | Body revision,idempotencyKey → ok,revision |
| POST /api/v1/queue/reorder | Host/Admin | ids đầy đủ,revision,idempotencyKey |
| POST /api/v1/queue/clear | Host/Admin | revision,idempotencyKey |
| GET /api/v1/queue/mode | Session | mode standard/fair |
| POST /api/v1/queue/mode | Host/Admin | mode,revision,idempotencyKey |
| GET /api/v1/songs/search | Session | Query q,pageToken?,karaoke? → provider results |
| GET /api/v1/songs/:videoId | Session | Metadata Data API nếu có key; oEmbed chính thức cho video đã chọn nếu không key |
| GET /api/v1/player/state | Session | PlayerState |
| POST /api/v1/player/:action | Host/Admin | play/pause/stop/next/previous/replay/seek/volume/mute |
| POST /api/v1/player/report | Host player | state,positionSeconds?,durationSeconds?,videoId?,queueItemId?,error? |
| GET /api/v1/devices | Host | items |
| POST /api/v1/devices/:id/block | Host | Revoke sessions và disconnect sockets |
| PATCH /api/v1/devices/:id/role | Host | role guest/admin; hiệu lực REST ngay |
| GET /api/v1/history | Session | Tối đa100 playback history gần nhất |
| GET /api/v1/sessions | Session | items,currentSessionId |
| POST /api/v1/sessions | Host | name; một session active |
| POST /api/v1/sessions/end | Host | Kết thúc session hiện tại |
| GET /api/v1/favorites | Session | Favorites của principal |
| POST /api/v1/favorites | Session | videoId |
| DELETE /api/v1/favorites/:videoId | Session | Xóa favorite của principal |
| GET /api/v1/playlists | Session | Playlist của principal |
| POST /api/v1/playlists | Session | name |
| PUT /api/v1/playlists/:id | Chủ playlist | name? và/hoặc videoIds? |
| DELETE /api/v1/playlists/:id | Chủ playlist | Xóa playlist |
| GET /api/v1/backup | Host | JSON snapshot có format/schemaVersion |
| POST /api/v1/restore | Host | snapshot,revision,idempotencyKey; validation và transaction |

Seek gửi `positionSeconds`; volume gửi số nguyên0–100; mute gửi `muted` tùy chọn. Chưa có endpoint auth refresh. Admin không được tự cấp quyền, gửi player report, quản lý pairing/devices, backup/restore hoặc bắt đầu/kết thúc session. Backup không chứa auth sessions/API key và không phải bản sao media; restore là thao tác thay dữ liệu ứng dụng, UI phải yêu cầu xác nhận.

## Queue consistency

Mutation queue yêu cầu revision hiện tại và idempotencyKey8–128ký tự. Revision sai trả409 `REVISION_CONFLICT`; client lấy snapshot mới rồi retry cùng key. Key cùng actor/cùng nghiệp vụ trả response cũ; đổi payload cốt lõi trả409 `IDEMPOTENCY_CONFLICT`. ID queue là UUID riêng, videoId là11ký tự. Trùng video được báo `duplicate`; vẫn có thể là một lượt chọn riêng.

Giới hạn foundation:500bài queue, tối đa50session còn hiệu lực, request body32KiB. Rate limit chia auth/API theo IP. CORS/origin allowlist được kiểm tra riêng, không thay auth.

Khi không key, metadata của video đã chọn dùng oEmbed chính thức; duration chưa có được coi là chưa biết. Fallback title/ID không được gọi là kết quả Data API. Text search vẫn cần key, không trả dữ liệu demo hoặc scrape kết quả.

Desktop 0.2.0 cung cấp IPC tìm/chọn bài trong trang YouTube chính thức qua WebContentsView sandbox/mute, không Node/preload, không scrape DOM. Native toolbar chỉ nhận video người dùng đang chọn rồi xác nhận Add; Host lấy metadata oEmbed chính thức của video đó. Đây không phải custom search API không key; `/songs/search` dạng text vẫn dùng Data API chính thức. Android có luồng WebView native mute trước tải trang và dán URL fallback.

## Socket.IO thực tế

Server phát `state:sync`, `device:updated`, `queue:updated`, `player:state`, `session:started`, `session:ended`; client có thể gửi `state:resync` với acknowledgement. Envelope hiện tại:

```typescript
{
  eventId: string;
  timestamp: string;
  sessionId: string;
  schemaVersion: 1;
  revision: number;
  data: { revision; queue; player; devices };
}
```

Foundation gửi state snapshot trong event, chưa tối ưu delta theo yêu cầu cuối. `revision` là tên trường thực tế; tài liệu kiến trúc gọi khái niệm queueRevision không phải tên JSON hiện hành.

Player tách `commandAction`/`desiredState`/`requestedPositionSeconds` khỏi `state`/`positionSeconds` quan sát. Lệnh PLAY không tự xác nhận PLAYING; report IFrame cập nhật state thực. Report có videoId/queueItemId chống event bài cũ; ENDED chuyển bài tiếp và ghi history. Guest không được gửi report.

## Lỗi

Error JSON gồm code,message; validation có issues giới hạn. Các code chính: UNAUTHORIZED401, FORBIDDEN403, VALIDATION_ERROR400, REVISION_CONFLICT409, IDEMPOTENCY_CONFLICT409, STALE_PLAYER409, RATE_LIMIT429 và lỗi provider. Không đưa key/token vào log hoặc báo cáo lỗi.
