# Changelog

## Android 0.4.3 · Bản thử nghiệm

- Remote kiểm tra lại phòng khi quay lại ứng dụng, gộp sự kiện Windows, bỏ qua lỗi đồng bộ cũ và dùng HTTP dự phòng khi Socket.IO gián đoạn.

- Tablet có sáu lối tắt tìm theo thể loại, bộ lọc bài của tôi và đánh dấu bài hát tiếp theo trong hàng chờ chung.

## Android 0.4.2 · Bản thử nghiệm

- Android Remote trên tablet có thanh điều khiển lớn kèm nhãn, trang chủ thích ứng một hoặc hai cột và lối tắt tìm bài.

## Android 0.4.1 — 01/12/2026

- Đã công bố GitHub prerelease v0.4.1 với 4 asset/digest xác minh; CI46662535326 PASS cả ba job. Android vật lý sau vá cần người dùng xác nhận lại.

- Chỉ khởi tạo player TV sau khi có bài hiện tại với Video ID hợp lệ; phòng trống không tải IFrame API hoặc tạo iframe rỗng.
- Truyền Video ID vào constructor, vô hiệu nút phát rỗng và kiểm tra trạng thái ID trước khi gọi YouTube. Giữ polling hoạt động để nhận bài đầu tiên.
- Thêm kiểm chứng Electron/YouTube thật cho phòng trống → ID sai → bài mẫu; mã 2 của Android thực cần người dùng xác nhận lại. Desktop giữ 0.4.0.

## 0.4.0 multiplatform preview — 01/12/2026

- Đã công bố prerelease GitHub v0.4.0 với 8 asset, tag/source ZIP 2882e90; cả 8 size/digest phía GitHub khớp file local. Giữ nguyên release 0.3.3.

- CI cuối 46604397763 tại b18b044: Windows/Linux/Android SUCCESS. Root 42 tests, Flutter 46 tests/analyzer/build/chữ ký/native SQLite PASS; artifact provenance ghi trong manifest. APK có Wi-Fi tùy chọn cho Ethernet-only TV và tự dò lại transport nếu TV offline khi mở điện thoại.

- Host Linux x64: AppImage/DEB, CI Ubuntu và kiểm thử Electron native startup/pairing/queue/window.
- APK thêm chế độ TV Box Host độc lập: HTTP Dart/SQLite, QR/mã một lần, quyền admin ngay sau pairing, hàng chờ/thêm/xóa/chèn và player forward-only. Không cần Termux/PC/API key.
- Điện thoại nhận transport polling từ health; desktop giữ Socket.IO. Dùng APK 0.4.0 ở cả TV và điện thoại.
- Player TV dùng chung PlaybackDriver với desktop; screen keep-on, TV launcher/banner, focus Enter và bố cục 720p/1080p. Xuống nền tạm dừng; chưa có background/auto-start.
- Preview chưa có toàn bộ library/fair/backup/mDNS của desktop và chưa kiểm chứng TV Box vật lý. Xem hướng dẫn đa nền tảng.

## Sửa GitHub CI — 01/12/2026

- Hoàn thiện optional dependency @emnapi trong lockfile bằng npm 11.19.1; npm ci chạy thành công trên Windows runner.
- Đặt electron-builder `--publish never` khi đóng gói để CI không tự đòi GH_TOKEN; artifact được tải qua upload-artifact.
- GitHub Actions run 46592231131 tại commit 07f0945: desktop và Android SUCCESS, gồm build và artifact của cả hai nền tảng.

## Xuất bản GitHub — 01/12/2026

- Đẩy lịch sử source lên nhánh main của Hao100a01/Karaoke-studio và công bố prerelease v0.3.3 với Windows Portable/Setup, Android APK, source ZIP, manifest và SHA256SUMS; cả sáu digest phía GitHub khớp local.
- Thêm script kiểm tra dữ liệu nhạy cảm, xác minh binary và đóng gói tracked source. README có liên kết tải trực tiếp.
- CI desktop lần đầu thất bại ở npm ci do lockfile thiếu dependency @emnapi; ghi nhận CI-GH-01, không coi CI đã đạt.

## 0.3.3 development — 30/11/2026

- Bỏ Bài trước khỏi Android và Host; chỉ chuyển tiến theo queue. Không ghi playback history qua Next/ENDED/play-now.
- Bỏ mục lịch sử Desktop và xuất/khôi phục history. Đọc backup cũ tương thích, bỏ qua history; dữ liệu legacy không bị tự xóa.
- API cũ previous/history trả 410; regression tests bảo đảm không đổi state khi gọi lệnh cũ. Root 42 tests và Android 29 tests/analyzer PASS.
- AUD-02 được loại khỏi phạm vi sản phẩm; các finding AUD-01/03/04/05 vẫn mở.

## Audit hiện trạng — 30/11/2026 (giữ version phát hành)

- Đối chiếu master prompt và thay đổi của chủ dự án; checklist 48 hạng mục, cập nhật PRD/roadmap/TASKS/acceptance theo luồng không API key, tự thêm/đóng, thanh điều khiển cố định và tự quyền sau pairing.
- Chạy lại root 39/Flutter 29/analyzer/typecheck/protocol/build; npm audit mới 0/513. Kiểm tra 3 artifact hashes và 5 packaged bundle files khớp.
- Rà UI đóng gói ở 1480/1024/800px, xác nhận 5 finding OPEN (2 nghiệp vụ, 3 UI/accessibility). Thêm source probe review tái hiện fair-priority và Previous, không sửa source ứng dụng trong đợt audit.
- Lưu báo cáo, JSON và ảnh trong `docs/testing/evidence/audit-2026-11-30`; trạng thái tổng thể còn Phase 2–3, chưa production 1.0.0.

## Windows Host 0.3.2 development — 30/11/2026

- Pairing QR/mã phòng tạo thiết bị có role admin mặc định và trả đúng role; Android 0.3.1 điều khiển/chèn ngay sau đồng bộ.
- Giữ quyền Host riêng, chặn/thu hồi tức thì, hạn dùng và single-use pairing. Không tự nâng quyền phiên cũ/đã thu hồi.
- Root 39 tests PASS, thêm cả QR và mã phòng kiểm tra control/priority không cần cấp quyền trên PC.

## Android 0.3.1 development — 30/11/2026

- Native mute tùy chọn để WebView cũ không chặn tìm bài; vẫn yêu cầu user gesture cho media và chặn/chuyển khỏi navigation video khi chọn.
- Thanh điều khiển cố định trên thanh điều hướng; bỏ tab Điều khiển. Nút Chèn bài trong Hàng chờ đưa lượt chọn lên đầu để hát tiếp, không ngắt bài hiện tại; dùng endpoint priority của Host 0.3.
- Giữ kiểm quyền quản trị, vô hiệu hóa khi mất kết nối, chống thao tác lặp lúc gửi và đồng bộ sau mutation. Sửa số phiên bản trong Cá nhân.
- Thêm regression WebView không hỗ trợ mute, kiểm thử UI dọc/ngang/chữ lớn/bàn phím và request chèn đúng queue ID/revision.

## 0.3.0 development — 28/11/2026

- Bỏ YouTube Data API/provider/cấu hình key và tìm kiếm API trong hai ứng dụng; endpoint cũ trả 410 hướng dẫn dùng YouTube picker.
- Chạm video trên Windows/Android tự thêm với tên từ oEmbed, đóng sau Host xác nhận; không cần nút Thêm. Chống sự kiện trùng, giữ cửa sổ khi lỗi và cho thử lại.
- Windows kết quả thật “SÓNG GIÓ KARAOKE” tự thêm đúng một bài, đóng picker, không document /watch, không đổi playback; root 37 tests PASS. Android analyzer/23 tests/build/signature/DEX PASS. Chưa nghiệm thu điện thoại vật lý.

## 0.2.0 development — 28/11/2026

- Xác nhận APK 0.1.0 thiếu registrant/camera/secure storage trong DEX; sửa build luôn chạy pub get sau native host và kiểm tra required class_defs. APK 0.1.0 bị thay thế.
- Thêm camera lifecycle/retry/quyền, secure storage RAM fallback có thông báo; không lưu token plaintext.
- Thêm pairing bằng mã 6 số one-time hai phút, health diagnostics, IP Wi-Fi thật ưu tiên trước WSL/virtual và cổng mặc định 3210.
- Thêm trang YouTube chính thức bên trong app, native muted/sandboxed, chọn video rồi Add với title oEmbed của Host. Không DOM scraping/custom result cards không key; Data API text search vẫn cần key.
- Sửa harness playback để chờ numeric value thật: source desktop-vu3IRu PASS 8 checks, observedPositionSeconds khoảng 5,003 giây. Các check progress cũ không có bằng chứng numeric đủ tin cậy.
- Root 37 tests/typecheck/build/protocol PASS; native chọn YouTube/title/add/code pairing PASS 3 checks.
- Flutter analyzer không issue, 21 tests và native APK build PASS; required native classes/chữ ký đã xác minh. APK 0.2.0 có cùng debug certificate để intended upgrade giữ dữ liệu.
- Windows 0.2.0 installer/portable build PASS; manifest cuối có cả 3 artifacts, main/renderer khớp build. Packaged official in-app search PASS 3 checks; packaged playback PASS 8 checks với numeric position thực khoảng 4,870 giây.
- Android 11 thật, camera/keystore/WebView mute/LAN, âm thanh, HDMI, 10 thiết bị, clean install và direct portable runtime vẫn NOT_VERIFIED. Không tuyên bố production 1.0.0 hoặc có lần full npm audit mới trong 0.2.0.

## 0.1.0 development — 28/11/2026

Ghi chú điều chỉnh sau kiểm tra 0.2.0: các kết luận container/chữ ký 0.1.0 không phát hiện plugin native bị thiếu. Numeric progress cũ cũng chưa được harness xác minh đúng. Không dùng các dòng lịch sử dưới đây để chứng minh Android native hoặc progress định lượng đã PASS.

- Thêm Electron Host, Fastify/Socket.IO/SQLite và Flutter Android Remote; giao diện tiếng Việt.
- Thêm luồng chọn bài không cần API key: mở YouTube chính thức trong trình duyệt rồi dán URL/ID, không scrape. Data API search trong ứng dụng vẫn tùy chọn cấu hình key.
- Thêm queue bền vững với revision, transaction, idempotency, batch/priority/play-now và standard/fair mode.
- Thêm Guest/Admin bền vững, Host cấp/thu hồi quyền có hiệu lực server ngay; player tách command khỏi observed state.
- Thêm UI favorites/playlists/history/session, backup/restore JSON có xác nhận; restore không autoplay.
- Sửa auto next sau thao tác Play trực tiếp và Android đồng bộ để bỏ response HTTP/connection cũ; có regression tests.
- Thêm schema chuẩn, JSON Schema, Dart DTO sinh tự động và OpenAPI một phần; PRD, kiến trúc, ADR, threat model, hướng dẫn và ma trận nghiệm thu.
- Root 30 tests PASS; typecheck/build/protocol check PASS. Packaged EXE cuối YyeVNI PASS 8 checks, quan sát YouTube PLAYING/progress ít nhất 3 giây và restore PAUSED.
- Android analyzer không issue, 10 tests và APK debug cuối build PASS; package/chữ ký Android Debug đã xác minh, chưa chạy trên thiết bị.
- Vá minimatch trong công cụ build; full npm audit báo 0 vulnerabilities trên 515 dependencies. Windows đóng gói lại thành công.
- Bàn giao NSIS installer, portable x64 và Android development APK thật, có manifest SHA-256. Đây chưa phải production 1.0.0.
- Âm thanh, Android QR/camera/LAN/reconnect trên thiết bị, 10 điện thoại LAN, HDMI, clean install và direct portable runtime còn NOT_VERIFIED. Auth refresh, session stats, OpenAPI đầy đủ và metadata provenance còn mở.
