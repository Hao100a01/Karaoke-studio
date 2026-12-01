# ATFUTA Karaoke Studio

**0.4.0 preview đang phát triển:** Host Windows/Linux và chế độ chủ phòng Android TV Box; điện thoại dùng APK 0.4.0 để chọn/chèn và điều khiển TV. [Cách dùng và giới hạn](docs/user-guide/MULTIPLATFORM-HOST.md). Các liên kết 0.3.3 bên dưới là bản đã phát hành trước đó, **không có TV Host**.

## Tải bản 0.3.3 development

- [Windows Portable x64](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.3.3/ATFUTA-Karaoke-Studio-Portable-v0.3.3-x64.exe)
- [Windows Setup x64](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.3.3/ATFUTA-Karaoke-Studio-Setup-v0.3.3-x64.exe)
- [Android APK](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.3.3/ATFUTA-Karaoke-Remote-v0.3.3-development.apk)
- [Source ZIP](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.3.3/ATFUTA-Karaoke-Studio-Source-v0.3.3.zip) · [SHA256](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.3.3/SHA256SUMS-v0.3.3.txt)

Cập nhật cả Host và APK 0.3.3. Đây là bản phát triển; Windows chưa ký production và APK ký Android Debug. Xem [release notes](docs/releases/0.3.3.md).

**Hiện tại 0.3.3:** bỏ Bài trước và lịch sử đã phát, chỉ phát tiến theo hàng chờ. [Cập nhật Windows + Android](docs/releases/0.3.3.md). Audit còn 4 vấn đề mở; AUD-02 đã loại khỏi phạm vi theo yêu cầu. Xem [audit baseline](docs/testing/PROJECT-AUDIT-2026-11-30.md) và [công việc ưu tiên](TASKS.md).

**Your Music. Your Party. Your Karaoke.**

Hệ thống karaoke Windows Host và Android Remote **0.3.3** qua LAN, giao diện tiếng Việt. Tìm trên YouTube trong ứng dụng: chạm bài → tự thêm hàng chờ → đóng trình chọn. Điện thoại vào bằng QR/mã có quyền điều khiển và chèn ngay. Chỉ phát tiến theo hàng chờ, không có Bài trước/lịch sử playback. Chưa phải production 1.0.0.

**Android 0.3.1 (30/11):** sửa lỗi WebView cũ chặn tìm bài, điều khiển cố định trên thanh điều hướng và nút Chèn bài trong Hàng chờ. Chỉ cập nhật APK; tương thích Host 0.3.0. [Hướng dẫn và bản cài](docs/releases/0.3.1-android.md).

**Host 0.3.2 (30/11):** điện thoại vào bằng QR/mã phòng có thể điều khiển và chèn bài ngay, không cần cấp quyền trên PC. Cập nhật Windows và tham gia lại phòng; giữ APK 0.3.1. [Bản Windows và hướng dẫn](docs/releases/0.3.2-host.md).

## Tài liệu

- [Yêu cầu sản phẩm](docs/PRD.md)
- [Kiến trúc](docs/ARCHITECTURE.md) và [roadmap](docs/ROADMAP.md)
- [Tiến độ và bằng chứng](PROGRESS.md), [công việc](TASKS.md), [changelog](CHANGELOG.md)
- [Quy trình kiểm chứng YouTube](docs/testing/YOUTUBE-FEASIBILITY.md)
- [Tìm và chọn bài YouTube](docs/user-guide/YOUTUBE-SETUP.md)
- [Cập nhật cả hai ứng dụng và bắt đầu không cần API key](docs/user-guide/UPGRADE-0.2.0.md)
- [Hướng dẫn nhanh](docs/user-guide/QUICKSTART.md)
- [Ma trận nghiệm thu](docs/testing/ACCEPTANCE.md) và [mô hình đe dọa](docs/security/THREAT-MODEL.md)
- [Bằng chứng 0.2.0 và điều chỉnh kết luận cũ](docs/testing/EVIDENCE-0.2.0.md)
- [Release notes 0.2.0 và artifacts](docs/releases/0.2.0.md)
- [Quy tắc phát triển và ownership](AGENTS.md)
- [API hiện tại](docs/api/README.md) và [design system đang triển khai](docs/ui-ux/DESIGN-SYSTEM.md)

## Điều kiện phát triển

Node.js LTS tương thích với dependency lockfile, Git; Flutter và Android SDK cho Android. Không cần API key. Internet và một phiên Windows có GUI cần thiết để kiểm chứng playback Electron. Android/HDMI cần thiết bị thực để nghiệm thu.

## Chạy Windows Host từ source

Yêu cầu Node.js >=24 và npm. Tại thư mục gốc:

```powershell
npm ci
npm run protocol:check
npm run typecheck
npm test
npm run build
npm start
```

Trong môi trường hiện tại npm không có sẵn trong PATH; đã bootstrap npm cục bộ. Thay `npm` trong các lệnh bằng `node .local-tools/npm/package/bin/npm-cli.js`, ví dụ:

```powershell
node .local-tools/npm/package/bin/npm-cli.js run build
node .local-tools/npm/package/bin/npm-cli.js start
```

`npm run test:desktop` chạy Playwright trên Electron thật, tạo kết quả JSON và ảnh trong `artifacts/desktop-*`. Kiểm thử này cần GUI/Internet để thử YouTube; kết quả có giới hạn được ghi rõ. `npm run package:win` tạo NSIS/portable x64 trong `releases` sau build, cần tải công cụ đóng gói lần đầu. Có script không đồng nghĩa artifact đã được tạo hoặc cài thử.

Android: đã có [development APK 0.3.0](releases/ATFUTA-Karaoke-Remote-v0.3.0-development.apk) cho Android 7.0 trở lên. Analyzer, 23 tests, native build và kiểm tra class plugin trong DEX PASS; **Android 11/camera/LAN vật lý cần kiểm thử lại**. Xem [cách cập nhật](docs/releases/0.3.0.md) hoặc [build từ source](apps/android/README.md).

## Dùng ngay khi chưa có API Key

Windows: nhập tên bài → **Tìm trên YouTube**. Android: **Tìm bài → Tìm và chọn bài trong ứng dụng**. Chạm video để tự thêm hàng chờ và đóng trình chọn. Host lấy tên bằng oEmbed cho ID đã chọn, không scrape kết quả. Không còn tìm kiếm Data API hoặc cấu hình key. Xem [hướng dẫn](docs/user-guide/YOUTUBE-SETUP.md).

Desktop đã có UI thư viện/yêu thích/playlist, phiên karaoke, standard/fair queue và hộp thoại backup/restore JSON. Các chức năng này vẫn thuộc bản phát triển và cần nghiệm thu đầy đủ.

## Kết quả kiểm tra 0.2.0 (lịch sử)

Root 37 tests, typecheck/build/protocol check PASS. Packaged Desktop 0.2.0 chọn YouTube trong app/title/add/mã 6 số PASS 3 checks; playback PASS 8 checks với số progress thực khoảng 4,870 giây. Android analyzer không issue, 21 tests và APK native build PASS; class registrant/camera/storage/WebView/mute bridge có thực trong DEX. Cả 3 artifacts đã có manifest/hash. Âm thanh, Android vật lý, LAN, HDMI, clean install và direct portable runtime vẫn NOT_VERIFIED. Xem [báo cáo](PROGRESS.md).

## Giới hạn sử dụng

Không tải xuống video/audio, bỏ quảng cáo hoặc che khuất player YouTube. Chỉ dùng API chính thức; nội dung có thể bị chặn nhúng, giới hạn khu vực/độ tuổi hoặc đổi trạng thái. Không cam kết mọi video tìm thấy đều phát được.

MVP LAN nếu dùng HTTP chỉ phù hợp mạng Wi-Fi tin cậy, vì token có thể bị nghe lén. Không expose Host ra Internet và không tự mở cổng router/firewall. Không đưa key vào source, Android, QR hoặc log.

APK 0.1.0 đã xác nhận thiếu plugin native và bị thay thế. Dùng 0.3.0 cho cả Host/Remote theo [hướng dẫn phát hành](docs/releases/0.3.0.md); đây vẫn là development, chưa production 1.0.0.
