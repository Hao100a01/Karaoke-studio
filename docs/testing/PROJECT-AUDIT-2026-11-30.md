# Rà soát codebase, giao diện và yêu cầu — 30/11/2026

**Điều chỉnh sau audit — 0.3.3:** chủ dự án yêu cầu bỏ Bài trước và không lưu lịch sử bài đã phát. AUD-02 được loại khỏi phạm vi, còn AUD-01/03/04/05 mở. Báo cáo dưới đây là snapshot baseline `4fe5c97`, không phải yêu cầu khôi phục Previous/history. Xem [release 0.3.3](../releases/0.3.3.md) và [TASKS hiện hành](../../TASKS.md).

## Kết luận

**Dự án đã có MVP chạy được và bản cài thật, nhưng chưa hoàn thành MVP đầy đủ theo master prompt và chưa đạt production 1.0.0.** Windows Host hiện là **0.3.2**, Android là **0.3.1**; baseline code được rà là commit `4fe5c97`.

Luồng chọn bài/queue/player/pairing đã hình thành. Đang ở **Phase 2–3 hoàn thiện và nghiệm thu**, có một phần Phase 4. PWA chưa triển khai. Có **5 vấn đề mở** được xác nhận trong lượt rà này, gồm 2 lỗi nghiệp vụ và 3 vấn đề UI/accessibility. Không dùng việc tests đang pass để kết luận không còn lỗi.

Nguồn đối chiếu: master prompt ban đầu, mục 6–18 và 21; các yêu cầu thay đổi trong chat; source hiện tại; artifacts và kiểm tra mới. Không có graphify index nên dùng đọc/tìm kiếm có mục tiêu. [Bằng chứng và ảnh](evidence/audit-2026-11-30/), [summary JSON](evidence/audit-2026-11-30/summary.json).

## Yêu cầu đã được thay đổi bởi chủ dự án

| Yêu cầu cũ | Yêu cầu hiện hành | Tình trạng |
|---|---|---|
| Data API search, API key/quota, card kết quả riêng | Tìm trên trang YouTube trong app, không Data API search/key | Đã thay thế; không tính việc thiếu API key là blocker |
| Chọn video rồi bấm Thêm | Chạm kết quả → lấy tên → tự thêm → đóng sau ACK | Windows đã có E2E thật; Android có source/tests, cần thiết bị thật |
| Tab Điều khiển Android riêng | Thanh điều khiển cố định trên bottom navigation | Đã có, widget tests/ảnh dọc/ngang/chữ lớn/bàn phím |
| Cấp quyền quản lý sau pairing | QR/mã phòng mới nhận quyền điều khiển/chèn ngay | Host 0.3.2 đã có; phiên cũ cần tham gia lại |
| WebView phải hỗ trợ mute mới tải tìm kiếm | Mute tùy chọn, chế độ tương thích WebView cũ | Đã sửa guard; âm thanh/hành vi WebView Android 11 chưa nghiệm thu vật lý |

oEmbed chỉ lấy tên của video đã chọn và IFrame Player vẫn dùng để phát; hai việc này không phải tìm kiếm Data API.

## Kiểm tra mới đã chạy

| Kiểm tra | Kết quả | Giới hạn |
|---|---|---|
| Root Vitest | **39/39 PASS** | Không phủ hết các trường hợp phát hiện dưới đây |
| TypeScript strict / protocol check / build | **PASS** | Không thay nghiệm thu runtime/thiết bị |
| Flutter analyzer | **0 issue** | Chạy source hiện tại |
| Flutter unit/widget | **29/29 PASS** | Fake services/platform cho một số case; không phải Android 11 thật |
| npm audit mới | **0 vulnerability / 513 dependencies** | Không phải audit bảo mật độc lập hoặc bảo đảm ứng dụng an toàn |
| Windows UI đóng gói | **9 tổ hợp: 3 tab × 1480/1024/800px**, errors=[]; không tràn ngang, inputs có label | Có lỗi focus và mất volume ở 800px |
| API probes bổ sung | **Xác nhận AUD-01 và AUD-02** | DB in-memory, metadata fixture, không phát YouTube thật |
| Artifact hash/size | **3/3 khớp**: Portable/Setup 0.3.2, APK 0.3.1 | Không phải clean install |
| Main/preload/renderer so với build mới | **5/5 file khớp app.asar** | Executable trong win-unpacked cùng build; wrapper chưa thử riêng |

E2E playback/search của Host 0.3.2 từ bản phát hành gần nhất vẫn là bằng chứng hợp lệ của cùng code: 8 checks playback và 3 checks search/pairing, progress thực 4.411805001907348 giây. Lượt audit này chạy thêm UI/probes/Flutter, không tuyên bố đã thử lại âm thanh/HDMI/điện thoại vật lý.

## Vấn đề mở đã xác nhận

| ID | Mức | Hiện tượng / tái hiện | Nguồn và bằng chứng | Acceptance khi sửa |
|---|---|---|---|---|
| **AUD-01** | **P1** | Fair Queue: A đang hát; B và A có bài chờ; chèn bài A lên đầu; thêm một bài A nữa → B lại lên trước. Ưu tiên vừa chèn bị mất. | `packages/backend/src/index.ts:66–70,187,202–206`; [probe JSON](evidence/audit-2026-11-30/backend-probes.json) | Ưu tiên giữ đến lượt phát hoặc có quy tắc rõ ràng; regression test kết hợp add/batch/fair/priority |
| **AUD-02** | **P2** | Hát A→B→C; bấm Bài trước hai lần → B→B, không về A. Truy vấn luôn lấy bản ghi history cuối mà không di chuyển con trỏ. | `packages/backend/src/index.ts:252–256`; cùng probe JSON | Previous nhiều lần đi đúng lịch sử, không làm mất current/queue hoặc lặp sai |
| **AUD-03** | **P2** | Windows 800×600: focus ô tên bài; tâm ô ở dưới footer cố định, `elementFromPoint` không trỏ tới input. Ô có focus nhưng bị che. | `apps/desktop/src/styles.css:3`; [UI metrics](evidence/audit-2026-11-30/ui-audit.json), [ảnh 800px](evidence/audit-2026-11-30/windows-songs-800.png) | Tab/click/zoom/scroll giữ toàn bộ control đang focus trên footer |
| **AUD-04** | **P2** | Ở width ≤950px, `.transport .volume` bị `display:none`; không có control volume thay thế trong Control Center. | Cùng CSS và UI metrics: `volumeVisible=false` tại 800px | Volume vẫn truy cập được ở kích thước cửa sổ tối thiểu |
| **AUD-05** | **P3** | Dialog xóa queue mở/đóng bằng Escape được, nhưng accessibility tree là `dialog` không có tên; heading chưa được nối làm accessible name. | `apps/desktop/src/main.tsx:60`; `dialog` trong UI metrics | Dialog có tên mô tả, focus vào/ra và Escape được test |

Chạy lại hai probe nghiệp vụ: `node scripts/review-backend-probes.mjs`. Đây là probe review báo hiện trạng, **không phải** bài test hồi quy đã bảo vệ hoặc bản sửa các lỗi trên. Source probe dùng dữ liệu giả được ghi rõ mục đích; không dùng làm bằng chứng YouTube thật.

## Checklist yêu cầu hiện hành

`SW` = có source và bằng chứng phần mềm; `PARTIAL` = thiếu phần chức năng/UI hoặc nghiệm thu; `TODO` = chưa có; `VERIFY` = cần thiết bị/môi trường thật; `CHANGED` = yêu cầu cũ đã bị thay thế. SW không đồng nghĩa production-ready.

| ID | Hạng mục | Trạng thái | Phần đã có / còn thiếu |
|---|---|---|---|
| R01 | Electron/Fastify/SQLite/Riverpod và runtime đóng gói | SW | App thật, DB thật, installer/portable/APK thật |
| R02 | API version/schema/revision/idempotency/transaction | SW | Contracts chung sinh Dart, tests race/idempotency/restore |
| R03 | Auth/rate limit/session expiry/thu hồi/chặn | SW | Server kiểm quyền; 12h session, QR/code one-time 2 phút |
| R04 | QR/manual IP/mã phòng/mDNS | PARTIAL | Source đầy đủ, native plugin có trong APK; camera/LAN/mDNS thật cần thử |
| R05 | Điều khiển/chèn ngay sau pairing | SW | QR và mã đều E2E/API PASS; không tự nâng quyền phiên cũ |
| R06 | YouTube trong app, auto title/add/close | PARTIAL | Windows E2E thật; Android WebView fallback cần xác nhận trên máy anh |
| R07 | Dán URL / Android Share Intent | SW | Có parsing, native bridge và UI nhận share; share thực cần smoke test |
| R08 | Karaoke keyword và bộ lọc riêng nam/nữ/thể loại | PARTIAL | Tự thêm karaoke; chưa có bộ chip/filter riêng và toggle hoàn chỉnh |
| R09 | Metadata/thời lượng/ước tính chờ | PARTIAL | oEmbed có title/channel; duration thường 0, chưa có ETA; 0:00 dễ gây hiểu nhầm |
| R10 | Queue CRUD, unique ID, lưu/khôi phục | SW | Nhiều lượt cùng video, transaction và persistence |
| R11 | Chèn/priority + fair mode | PARTIAL | Standard hoạt động; **AUD-01** làm mất ưu tiên khi fair + thêm mới |
| R12 | Batch thêm nhiều bài | PARTIAL | API và playlist Desktop tối đa 50 bài/lần; Android chưa có UI batch |
| R13 | Kéo thả đổi thứ tự | TODO UI | Có API reorder, chưa có drag/drop Desktop/Android |
| R14 | Phát ngay từ một bài queue | PARTIAL | Có `/queue/:id/play`, chưa có nút đầy đủ trên UI |
| R15 | Cảnh báo trùng / thời điểm thêm | PARTIAL | Backend trả duplicate và lưu addedAt; UI chưa thể hiện đầy đủ |
| R16 | Play/Pause/Next/Replay và state machine | SW | Driver, Host và remote; IFrame thật có progress |
| R17 | Stop/Previous | PARTIAL | Có API/Android; Desktop thiếu nút; Previous có **AUD-02** |
| R18 | Seek/volume/mute/fullscreen trên remote | PARTIAL | API có seek/volume/mute; Android thiếu slider/volume/mute; fullscreen ở display |
| R19 | Auto next khi ENDED | PARTIAL | Backend/driver tests; chưa có bằng chứng chạy đến ENDED thật liên tiếp |
| R20 | Video lỗi và chính sách skip/retry | PARTIAL | Có ERROR, timeout, autoplay-blocked; chưa có cấu hình tự skip/error policy |
| R21 | Dual screen, một playback owner, hotplug | PARTIAL | Tách window, chọn display, handler display-removed; HDMI/audio thật VERIFY |
| R22 | QR ở TV idle / thông tin chờ | PARTIAL | Có bài tiếp theo; chưa có QR trên màn hình TV chờ |
| R23 | Dashboard đầy đủ | PARTIAL | Có title/người chọn/queue/state; thiếu thumbnail, Internet status, device count và summary đầy đủ |
| R24 | Favorites/history/playlist Desktop | SW | UI/API/SQLite, create/delete/add batch; E2E đã có |
| R25 | Library search/theme/frequent/recent | TODO | Chưa có các view/tìm kiếm/thống kê riêng |
| R26 | Favorites/history/avatar trong Android | TODO | Cá nhân mới có icon mặc định/tên/host/quyền/version/rời phòng |
| R27 | Settings đầy đủ | PARTIAL | Mạng/màn hình/backup có; room/port/theme/language/default-volume/auto-next chưa có UI cấu hình đầy đủ |
| R28 | Giới hạn thiết bị/bài theo cấu hình | PARTIAL | Có limit cố định, chưa có UI cấu hình; user mới là admin nên không dùng quota guest |
| R29 | Party Session | PARTIAL | Tạo/đặt tên/kết thúc/lưu session; chưa thống kê theo phiên/người |
| R30 | Device management | PARTIAL | Có tên/role/online/block; UI thiếu IP, ID, giờ vào, số bài đã chọn |
| R31 | Auth refresh | TODO | Session hết hạn cần tham gia lại; chưa endpoint refresh |
| R32 | Reconnect/resync khi đổi mạng/IP | PARTIAL | Có code Socket.IO/resync và bỏ response cũ; Wi-Fi thật/đổi IP VERIFY |
| R33 | ≥10 clients | PARTIAL | Test 10 Socket.IO clients localhost PASS; chưa 10 điện thoại trên LAN |
| R34 | Queue sync <500ms LAN | VERIFY | Chưa số đo p50/p95/max với topology và thiết bị thật |
| R35 | DB migration/backup/restore/crash | PARTIAL | WAL/migrations/restore validation có; crash/power-loss thật chưa thử |
| R36 | UI responsive/accessibility | PARTIAL | Dark purple/native labels/focus styles/48dp Android có; **AUD-03/04/05**, chưa TalkBack/NVDA audit |
| R37 | Theme/ngôn ngữ chuyển đổi | TODO | Dark/Vietnamese cố định; chưa có switch |
| R38 | Export diagnostics | PARTIAL | Ghi log playback và lỗi; chưa có UI xuất gói diagnostics |
| R39 | Start with Windows | TODO | Chưa có settings/luồng khởi động cùng OS |
| R40 | PWA/iPhone/tablet web remote | TODO | Chưa có implementation; đúng thứ tự làm sau MVP |
| R41 | CI/CD | PARTIAL | Có GitHub workflow check/build; chưa bằng chứng pipeline chạy, E2E/DEX gates đầy đủ |
| R42 | Production signing | TODO | Windows unsigned; Android Debug, chưa keystore release riêng/guard hoàn chỉnh |
| R43 | OpenAPI đầy đủ | PARTIAL | File sinh chỉ state/player-state; chưa mô tả hết routes/permission/errors |
| R44 | Security/transport | PARTIAL | Dependency audit 0; HTTP LAN chưa mã hóa, chưa audit độc lập/TLS workflow |
| R45 | Clean install Windows 10/11 và APK thật | VERIFY | Artifacts hash/native checks PASS, chưa clean-machine matrix/install-over vật lý |
| R46 | Data API search/key/quota | CHANGED | Đã bỏ theo yêu cầu; không khôi phục và không xem là lỗi còn thiếu |
| R47 | Tab điều khiển Android riêng | CHANGED | Đã gộp vào thanh cố định, không làm lại tab riêng |
| R48 | Chủ phòng cấp quyền sau pairing | CHANGED | Thiết bị mới tự có quyền; Host vẫn thu hồi/chặn được |

## Đánh giá giao diện

- Desktop 1480px: bố cục sidebar/main/queue/transport đúng hướng, màu và chữ nhất quán. 1024px có thể dùng nhưng main hẹp; 800px queue chuyển xuống dưới chứ không biến mất. Có **AUD-03/04** tại 800×600, cần sửa trước khi gọi responsive hoàn chỉnh.
- Android: 4 tab, điều khiển cố định; toast chèn nằm trên controls; nút chạm ≥48dp, tests chữ 1.8×/ngang và keyboard PASS. Favorites/history/seek/volume/mute chưa có UI. Widget ảnh dùng mock state để kiểm layout, không phải ảnh camera/WebView trên Android 11 thật.
- Chất lượng sản phẩm còn dấu vết PoC: màn hình phát ghi “KIỂM CHỨNG YOUTUBE · PHASE 0”, icon Electron mặc định, duration chưa biết hiển thị 0:00, text quản lý thiết bị vẫn gợi ý cấp quyền thủ công. Cần một lượt chuẩn hóa nội dung và trạng thái empty/error/loading.
- Chưa đánh giá đầy đủ screen reader, focus khi zoom 200%, contrast mọi trạng thái hoặc tablet lớn; không tự gắn nhãn đạt WCAG.

## Dự án đang ở phase nào?

| Phase | Đánh giá |
|---|---|
| 0 Discovery/PoC | Đã có playback thật và giới hạn đã ghi nhận |
| 1 Foundation | Phần lõi có, kiểm thử chạy; OpenAPI/docs cần hoàn thiện |
| 2 Desktop MVP | **IN_PROGRESS** — luồng chính chạy nhưng còn lỗi và UI thiếu |
| 3 Android MVP | **IN_PROGRESS / TESTING** — APK thật; cần nghiệm thu Android 11 và hoàn thiện controls |
| 4 Advanced | **PARTIAL** — fair/library/session/device/dual-window đã có một phần |
| 5 PWA | **TODO** |
| 6 Quality/security | **IN_PROGRESS** — tests có, còn bug/coverage/performance/thiết bị |
| 7 Release | Development artifacts có; **production 1.0 TODO** |

Không đưa ra % hoàn thành vì master prompt chưa có trọng số và software tests không thay nghiệm thu phần cứng.

## Thứ tự việc tiếp theo

1. **P1/P2 ổn định lõi:** AUD-01, AUD-02, AUD-03/04; thêm regression tests trước khi đóng lỗi. AUD-05 đi cùng lượt UI.
2. **MVP điều khiển/hàng chờ:** seek/volume/mute/stop/previous đúng chỗ; play-now, cảnh báo trùng, duration unknown; cân nhắc drag/drop có nút thay thế.
3. **Nghiệm thu máy anh:** camera QR → vào phòng tự quyền → tìm/chọn trên WebView cũ → chèn standard/fair → Wi-Fi reconnect → restart không autoplay. Lưu version/model/log, không chỉ tick checkbox.
4. **LAN/TV:** hai rồi 10 thiết bị, latency <500ms có số đo; HDMI cắm/rút và một nguồn âm thanh; video lỗi/ENDED thật.
5. Hoàn thiện session/library/settings theo phạm vi đã thống nhất; signing/clean install/CI gates. PWA sau khi MVP ổn định.

Các lỗi trên đang **OPEN**. Đợt rà soát bàn giao checklist và bằng chứng; version phát hành giữ Host 0.3.2 / Android 0.3.1.
