# ATFUTA Karaoke Studio

**[Tải APK Android 0.4.3](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.3/ATFUTA-Karaoke-TV-Remote-v0.4.3-development.apk)** · Bản thử nghiệm dùng chung cho tablet, điện thoại và TV Box. Có giao diện [tìm bài](docs/testing/evidence/0.4.3-android/search-1280.png), [hàng chờ](docs/testing/evidence/0.4.3-android/waiting-800.png) trên tablet và cải tiến kết nối phòng. [Chi tiết bản phát hành](https://github.com/Hao100a01/Karaoke-studio/releases/tag/v0.4.3).

**Bản vá Android TV 0.4.1:** sửa khởi tạo player khi phòng trống (người dùng báo YouTube mã 2 ngay lúc mở chủ phòng). [APK/bản vá](https://github.com/Hao100a01/Karaoke-studio/releases/tag/v0.4.1) · [Bằng chứng và giới hạn](docs/releases/0.4.1-android.md). Cập nhật thiết bị làm chủ phòng; điện thoại và desktop 0.4.0 vẫn tương thích. Phần tải 0.4.0 bên dưới dành cho các nền tảng còn lại.

## Tải bản 0.4.0 multiplatform preview

- [Windows Portable x64](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-Portable-v0.4.0-x64.exe)
- [Windows Setup x64](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-Setup-v0.4.0-x64.exe)
- [Linux AppImage x64](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-v0.4.0-x86_64.AppImage) · [DEB x64](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-v0.4.0-amd64.deb)
- [APK dùng chung cho Android TV Box và điện thoại](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-TV-Remote-v0.4.0-development.apk)
- [Source ZIP](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-Source-v0.4.0.zip) · [SHA256](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/SHA256SUMS-v0.4.0.txt)

Cài APK 0.4.0 lên cả TV Box và điện thoại. Trên TV chọn **Mở phòng trên TV Box / thiết bị này**, điện thoại quét QR/nhập mã để chọn và chèn bài. [Cách dùng và giới hạn](docs/user-guide/MULTIPLATFORM-HOST.md) · [Release notes](docs/releases/0.4.0.md). Đây là preview, Windows chưa ký production, APK Android Debug, TV Box vật lý chưa nghiệm thu.

**Bản 0.3.3 trước đây:** [Release](https://github.com/Hao100a01/Karaoke-studio/releases/tag/v0.3.3), chưa có chế độ TV Host. Bản 0.4.0 vẫn chỉ phát tiến, không có Bài trước/lịch sử. Audit desktop còn 4 vấn đề mở; xem [công việc ưu tiên](TASKS.md).

**Your Music. Your Party. Your Karaoke.**

Hệ thống karaoke Host Windows/Linux và Android TV Box/Remote **0.4.0 preview** qua LAN, giao diện tiếng Việt. Tìm trên YouTube trong ứng dụng: chạm bài → tự thêm hàng chờ → đóng trình chọn. Điện thoại vào bằng QR/mã có quyền điều khiển và chèn ngay. TV Host preview có chức năng phòng/hàng chờ/phát cốt lõi, chưa đầy đủ library/fair/backup của desktop. Chưa phải production 1.0.0.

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

Node.js >=24 tương thích lockfile, Git; Flutter và Android SDK cho Android. Không cần API key. Internet và phiên Windows/Linux có GUI cần thiết để kiểm chứng playback Electron. Android TV Box/HDMI cần thiết bị thực để nghiệm thu.

## Chạy desktop Host từ source (Windows/Linux)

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

Linux: `npm run package:linux` trên Linux tạo AppImage/DEB x64; CI có smoke Electron thật. Android 0.4.0: analyzer, 46 tests, native build/chữ ký/DEX PASS local; mục tiêu nghiệm thu TV Box Android 10 trở lên. Xem [hướng dẫn đa nền tảng](docs/user-guide/MULTIPLATFORM-HOST.md) và [build Android từ source](apps/android/README.md).

## Dùng ngay khi chưa có API Key

Windows: nhập tên bài → **Tìm trên YouTube**. Android: **Tìm bài → Tìm và chọn bài trong ứng dụng**. Chạm video để tự thêm hàng chờ và đóng trình chọn. Host lấy tên bằng oEmbed cho ID đã chọn, không scrape kết quả. Không còn tìm kiếm Data API hoặc cấu hình key. Xem [hướng dẫn](docs/user-guide/YOUTUBE-SETUP.md).

Desktop đã có UI thư viện/yêu thích/playlist, phiên karaoke, standard/fair queue và hộp thoại backup/restore JSON. Các chức năng này vẫn thuộc bản phát triển và cần nghiệm thu đầy đủ.

## Kết quả kiểm tra 0.2.0 (lịch sử)

Root 37 tests, typecheck/build/protocol check PASS. Packaged Desktop 0.2.0 chọn YouTube trong app/title/add/mã 6 số PASS 3 checks; playback PASS 8 checks với số progress thực khoảng 4,870 giây. Android analyzer không issue, 21 tests và APK native build PASS; class registrant/camera/storage/WebView/mute bridge có thực trong DEX. Cả 3 artifacts đã có manifest/hash. Âm thanh, Android vật lý, LAN, HDMI, clean install và direct portable runtime vẫn NOT_VERIFIED. Xem [báo cáo](PROGRESS.md).

## Giới hạn sử dụng

Không tải xuống video/audio, bỏ quảng cáo hoặc che khuất player YouTube. Chỉ dùng API chính thức; nội dung có thể bị chặn nhúng, giới hạn khu vực/độ tuổi hoặc đổi trạng thái. Không cam kết mọi video tìm thấy đều phát được.

MVP LAN nếu dùng HTTP chỉ phù hợp mạng Wi-Fi tin cậy, vì token có thể bị nghe lén. Không expose Host ra Internet và không tự mở cổng router/firewall. Không đưa key vào source, Android, QR hoặc log.

APK 0.1.0 đã xác nhận thiếu plugin native và bị thay thế. Dùng 0.4.0 cho TV Host và điện thoại theo [hướng dẫn phát hành](docs/releases/0.4.0.md); đây vẫn là preview, chưa production 1.0.0.
