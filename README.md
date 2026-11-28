# ATFUTA Karaoke Studio

**Your Music. Your Party. Your Karaoke.**

Hệ thống karaoke Windows Host và Android Remote qua LAN, giao diện tiếng Việt. Bản phát triển hiện tại **0.2.0** sửa lỗi đóng gói plugin Android 0.1.0, thêm chọn bài trên YouTube bên trong ứng dụng và ghép nối bằng mã 6 số. **Cần cập nhật cả Host và Remote; chưa phải production 1.0.0.**

## Tài liệu

- [Yêu cầu sản phẩm](docs/PRD.md)
- [Kiến trúc](docs/ARCHITECTURE.md) và [roadmap](docs/ROADMAP.md)
- [Tiến độ và bằng chứng](PROGRESS.md), [công việc](TASKS.md), [changelog](CHANGELOG.md)
- [Quy trình kiểm chứng YouTube](docs/testing/YOUTUBE-FEASIBILITY.md)
- [Chuẩn bị YouTube API](docs/user-guide/YOUTUBE-SETUP.md)
- [Cập nhật cả hai ứng dụng và bắt đầu không cần API key](docs/user-guide/UPGRADE-0.2.0.md)
- [Hướng dẫn nhanh](docs/user-guide/QUICKSTART.md)
- [Ma trận nghiệm thu](docs/testing/ACCEPTANCE.md) và [mô hình đe dọa](docs/security/THREAT-MODEL.md)
- [Bằng chứng 0.2.0 và điều chỉnh kết luận cũ](docs/testing/EVIDENCE-0.2.0.md)
- [Release notes 0.2.0 và artifacts](docs/releases/0.2.0.md)
- [Quy tắc phát triển và ownership](AGENTS.md)
- [API hiện tại](docs/api/README.md) và [design system đang triển khai](docs/ui-ux/DESIGN-SYSTEM.md)

## Điều kiện phát triển

Node.js LTS tương thích với dependency lockfile, Git; Flutter và Android SDK cho Android. YouTube Data API key hợp lệ chỉ cần cho tìm kiếm metadata, không cần cho IFrame playback. Internet và một phiên Windows có GUI cần thiết để kiểm chứng playback Electron. Android/HDMI cần thiết bị thực để nghiệm thu.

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

Android: đã có [development APK 0.2.0](releases/ATFUTA-Karaoke-Remote-v0.2.0-development.apk) cho Android 7.0 trở lên. Analyzer, 21 tests, native build và kiểm tra class plugin trong DEX PASS; **Android 11/camera/LAN vật lý cần kiểm thử lại**. Cùng chứng chỉ debug để intended upgrade giữ dữ liệu, không cần gỡ bản cũ. Xem [cách cập nhật](docs/user-guide/UPGRADE-0.2.0.md) hoặc [build từ source](apps/android/README.md).

## Dùng ngay khi chưa có API Key

Windows: nhập tên bài → **Chọn bài trong ứng dụng**. Android: **Tìm bài → Tìm và chọn bài trong ứng dụng**. Duyệt **trang YouTube chính thức ngay trong ATFUTA**, chọn video rồi bấm **Thêm bài đang chọn**. Không cần browser ngoài hoặc copy URL; Host lấy title bằng oEmbed chính thức cho video đã chọn, không scrape DOM/danh sách kết quả. Card kết quả riêng qua Data API vẫn cần key; cách dán URL vẫn có. Xem [hướng dẫn](docs/user-guide/UPGRADE-0.2.0.md).

Desktop đã có UI thư viện/yêu thích/playlist, phiên karaoke, standard/fair queue và hộp thoại backup/restore JSON. Các chức năng này vẫn thuộc bản phát triển và cần nghiệm thu đầy đủ.

## Kết quả kiểm tra đã có

Root 37 tests, typecheck/build/protocol check PASS. Packaged Desktop 0.2.0 chọn YouTube trong app/title/add/mã 6 số PASS 3 checks; playback PASS 8 checks với số progress thực khoảng 4,870 giây. Android analyzer không issue, 21 tests và APK native build PASS; class registrant/camera/storage/WebView/mute bridge có thực trong DEX. Cả 3 artifacts đã có manifest/hash. Âm thanh, Android vật lý, LAN, HDMI, clean install và direct portable runtime vẫn NOT_VERIFIED. Xem [báo cáo](PROGRESS.md).

## Giới hạn sử dụng

Không tải xuống video/audio, bỏ quảng cáo hoặc che khuất player YouTube. Chỉ dùng API chính thức; nội dung có thể bị chặn nhúng, giới hạn khu vực/độ tuổi hoặc đổi trạng thái. Không cam kết mọi video tìm thấy đều phát được.

MVP LAN nếu dùng HTTP chỉ phù hợp mạng Wi-Fi tin cậy, vì token có thể bị nghe lén. Không expose Host ra Internet và không tự mở cổng router/firewall. Không đưa key vào source, Android, QR hoặc log.

APK 0.1.0 đã xác nhận thiếu plugin native và bị thay thế; kiểm tra ZIP/chữ ký cũ đã bỏ sót lỗi này. Dùng 0.2.0 cho cả Host/Remote. Xem [artifacts và SHA-256 0.2.0](docs/releases/0.2.0.md); bản này vẫn là development, chưa production 1.0.0.
