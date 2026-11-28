# Bằng chứng development 0.2.0 — 28/11/2026

Các báo cáo JSON đã lưu cùng mã nguồn tại [evidence/0.2.0](evidence/0.2.0/), gồm kiểm thử Windows đóng gói, build/inspection Android, kiểm tra native plugins và manifest SHA256 phát hành.

## Sửa xác nhận sai của bản trước

APK 0.1.0 có ZIP/manifest/DEX và chữ ký hợp lệ, nhưng **thiếu native plugin classes**. Xác nhận bằng đọc `class_defs` của DEX cho thấy không có registrant/camera/secure storage. Vì vậy kiểm tra container/chữ ký 0.1.0 không đủ chứng minh plugin được đóng gói. Build 0.2.0 chạy pub get sau native host và kiểm tra registrant source lẫn class thực trong APK.

Báo cáo progress cũ chưa lưu số thực và test harness chờ async sai; không coi check text trong JSON cũ là bằng chứng định lượng. Source native mới ghi `observedPositionSeconds` và chờ điều kiện numeric thật.

## Kết quả mới đã chạy

| Kiểm tra | Kết quả | Bằng chứng/phạm vi |
|---|---|---|
| Root tests | 37 tests PASS, khoảng 1,27 giây | Backend 25, provider 3, các tests khác 9 |
| Typecheck/build/protocol | PASS | Không thay nghiệm thu thiết bị |
| In-app YouTube + title/add + mã 6 số | PASS 3 checks | [v02-STyheK](../../artifacts/v02-STyheK/results.json), trang YouTube thật trong view sandbox/mute, chọn video thật và queue/API |
| YouTube playback | PASS 8 checks, số progress thực 5.00297195803833 giây | [desktop-vu3IRu](../../artifacts/desktop-vu3IRu/results.json), PLAYING, một iframe, errors=[]; audio NOT_VERIFIED |
| Packaged in-app YouTube cuối | PASS 3 checks | [v02-ijOnpW](../../artifacts/v02-ijOnpW/results.json), executable 0.2.0 thật, official view/title/Add/code |
| Packaged playback cuối | PASS 8 checks, số thực 4.869964062942505 giây | [desktop-ujpLYu](../../artifacts/desktop-ujpLYu/results.json), errors=[], một iframe, audio NOT_VERIFIED |
| Flutter analyzer | 0 issues, khoảng 13 giây | Source Android 0.2.0 |
| Flutter tests | 21 tests PASS | Không thay camera/mDNS/keystore trên thiết bị |
| APK build | PASS, khoảng 248,4 giây | Development 0.2.0/code 2, debug signed |
| Native plugin source/DEX | Tất cả required checks true | [native-plugins.json](../../apps/android/.artifacts/native-plugins.json) |
| APK inspection | Package/signature/ZIP/classes verified | [apk-inspection.json](../../apps/android/.artifacts/apk-inspection.json) |

`v02-STyheK` kiểm tra real search/title/code pairing trên máy Windows, không phải điện thoại thật. Metadata test có fake service cho unit test được phân biệt với native browser E2E thực tế.

APK cuối: `ATFUTA-Karaoke-Remote-v0.2.0-development.apk`, 188670928 bytes, SHA-256 `efa4c7497f6dc7b01c5d9b6ea8090db63584d868056d9d5dea0db787695234ba`. `registrant`, `camera`, `secureStorage`, `webView`, `mainActivity`, `nativeMuteBridge` đều hiện diện thực trong DEX. Cùng Android Debug certificate bản trước, intended upgrade giữ dữ liệu; nâng cấp vật lý chưa thử.

Windows 0.2.0 đã đóng gói thành công. [Manifest cuối](../../releases/manifest-v0.2.0.json) xác nhận main/renderer khớp build và SHA-256/kích thước cả 3 artifacts. [Release notes](../releases/0.2.0.md) liệt kê tệp đầy đủ. Packaged tests trên không thay clean-machine install hoặc direct portable wrapper launch.

[Ảnh official results thực trong native view](../../artifacts/v02-4TS3EO/youtube-results.png); toolbar và YouTube view là native surfaces riêng, nên ảnh DOM toolbar không phải ảnh tổng hợp của browser. 0.2.0 không thêm npm dependency; không tuyên bố chạy lại full audit mới, chỉ tham chiếu [CLI audit đã lưu](../../artifacts/npm-audit-full.json).

## Chưa xác minh

Android 11 của người dùng sau cập nhật, cài/nâng cấp APK, camera/QR, native keystore và RAM fallback, WebView mute trên máy người dùng, in-app chọn/thêm bài, LAN/reconnect/discovery/share intent, 10 điện thoại/latency, âm thanh, HDMI, clean install và direct portable runtime đều còn NOT_VERIFIED. Desktop lựa chọn Wi-Fi thực được E2E ghi nhận; không chứng minh đường truyền điện thoại.

Không tuyên bố production 1.0.0. HTTP LAN chưa mã hóa; auth refresh, session stats, OpenAPI đầy đủ, metadata provenance và production signing còn mở.
