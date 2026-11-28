# ATFUTA Karaoke Studio

**Your Music. Your Party. Your Karaoke.**

Hệ thống karaoke Windows Host và Android Remote qua LAN, giao diện tiếng Việt. Bản phát triển **0.1.0** có Electron Host, backend và source Flutter; **chưa phải bản phát hành production-ready 1.0.0**.

## Tài liệu

- [Yêu cầu sản phẩm](docs/PRD.md)
- [Kiến trúc](docs/ARCHITECTURE.md) và [roadmap](docs/ROADMAP.md)
- [Tiến độ và bằng chứng](PROGRESS.md), [công việc](TASKS.md), [changelog](CHANGELOG.md)
- [Quy trình kiểm chứng YouTube](docs/testing/YOUTUBE-FEASIBILITY.md)
- [Chuẩn bị YouTube API](docs/user-guide/YOUTUBE-SETUP.md)
- [Bắt đầu không cần API Key](docs/user-guide/QUICKSTART.md)
- [Cài Android development APK](docs/user-guide/ANDROID-INSTALL.md)
- [Ma trận nghiệm thu](docs/testing/ACCEPTANCE.md) và [mô hình đe dọa](docs/security/THREAT-MODEL.md)
- [Bằng chứng kiểm thử 28/11/2026](docs/testing/EVIDENCE-2026-11-28.md)
- [Release notes bản phát triển 0.1.0 và hash artifacts](docs/releases/0.1.0.md)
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

Android: đã có [development APK thật](releases/ATFUTA-Karaoke-Remote-v0.1.0-development.apk) cho Android 7.0 trở lên, chữ ký Android Debug đã xác minh. Analyzer và 10 tests PASS; **chưa chạy APK trên thiết bị thật**. Xem [cách cài](docs/user-guide/ANDROID-INSTALL.md) hoặc [build từ source](apps/android/README.md).

## Dùng ngay khi chưa có API Key

Nhập tên bài → **Tìm trên YouTube** để mở trang YouTube chính thức trong trình duyệt mặc định → sao chép liên kết video → dán vào ATFUTA → **Thêm video** → mở màn hình karaoke và phát. Đây là tìm kiếm bên ngoài, không scrape; tên bài/thời lượng chưa xác minh có thể hiển thị bằng ID. Tìm kiếm có danh sách kết quả bên trong ứng dụng vẫn cần YouTube Data API key. Xem [hướng dẫn từng bước](docs/user-guide/QUICKSTART.md).

Desktop đã có UI thư viện/yêu thích/playlist, phiên karaoke, standard/fair queue và hộp thoại backup/restore JSON. Các chức năng này vẫn thuộc bản phát triển và cần nghiệm thu đầy đủ.

## Kết quả kiểm tra đã có

Typecheck/build/protocol check PASS. Root suite có 30 tests PASS trong khoảng 1,44 giây; source native O3WkKa và packaged EXE cuối YyeVNI cùng PASS 8 checks. Android analyzer, 10 tests và debug APK build PASS; chữ ký/package đã xác minh. Audit đầy đủ sau vá minimatch: 0 vulnerabilities trên 515 dependencies; Windows đóng gói lại thành công. Âm thanh, portable launch trực tiếp, search Data API bằng key thật, Android vật lý, LAN, HDMI và clean-machine install còn NOT_VERIFIED. Xem [báo cáo](PROGRESS.md).

## Giới hạn sử dụng

Không tải xuống video/audio, bỏ quảng cáo hoặc che khuất player YouTube. Chỉ dùng API chính thức; nội dung có thể bị chặn nhúng, giới hạn khu vực/độ tuổi hoặc đổi trạng thái. Không cam kết mọi video tìm thấy đều phát được.

MVP LAN nếu dùng HTTP chỉ phù hợp mạng Wi-Fi tin cậy, vì token có thể bị nghe lén. Không expose Host ra Internet và không tự mở cổng router/firewall. Không đưa key vào source, Android, QR hoặc log.

Windows installer/portable và Android development APK 0.1.0 cuối đã có trong releases, kèm manifest SHA-256. Packaged Windows executable đã được kiểm thử. Chưa nghiệm thu clean-machine install, direct portable runtime hoặc chạy APK trên điện thoại. Đây là bản phát triển 0.1.0, chưa phải production 1.0.0. Xem [artifacts/hash](docs/releases/0.1.0.md).
