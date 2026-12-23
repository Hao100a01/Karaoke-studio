<div align="center">

# ![ATFUTA Karaoke Studio](docs/images/banner.svg)

**Tiếng Việt** · [English](README.en.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

### Chọn bài trên điện thoại. Hát trên màn hình lớn.

Mở phòng karaoke trên máy tính hoặc Android TV Box. Mỗi người dùng điện thoại hoặc tablet Android của mình để chọn bài YouTube, xem lượt hát và điều khiển nhạc trong cùng một phòng.

[**Tải ứng dụng**](#downloads) · [Hướng dẫn](#start) · [Báo lỗi](https://github.com/Hao100a01/Karaoke-studio/issues)

</div>

## Một hàng chờ cho cả phòng

- **Tìm bài theo tên hoặc ca sĩ** — Chạm vào kết quả YouTube để thêm bài cùng tên video. Cửa sổ chọn bài tự đóng. Bạn không cần khóa API.
- **Biết khi nào đến lượt** — Xem bài sắp phát, lọc **Bài của tôi** hoặc bấm **Chèn bài** để đưa một bài lên lượt tiếp theo.
- **Điều khiển ngay khi vào phòng** — Phát lại, tạm dừng, chuyển bài hoặc dừng nhạc ngay trên điện thoại. Trên tablet, bốn nút lớn luôn nằm phía trên thanh điều hướng.
- **Tiếp tục khi mạng trở lại** — Ứng dụng kiểm tra lại phòng khi bạn mở lại app và dùng HTTP dự phòng nếu kênh cập nhật trực tiếp bị gián đoạn.

## Giao diện trên từng thiết bị

Ảnh Android được chụp từ giao diện ứng dụng với dữ liệu minh họa. Bấm vào ảnh để xem ở kích thước lớn.

### Windows · Quản lý phòng và mở màn hình karaoke

![Windows · Quản lý phòng và mở màn hình karaoke](docs/images/windows.png)

### Điện thoại Android

| Đang phát | Tìm bài | Hàng chờ |
| :---: | :---: | :---: |
| ![Điện thoại Android · Đang phát](docs/images/gallery-home-390.png) | ![Điện thoại Android · Tìm bài](docs/images/gallery-search-390.png) | ![Điện thoại Android · Hàng chờ](docs/images/gallery-queue-390.png) |

### Tablet Android

| Tìm bài | Hàng chờ |
| :---: | :---: |
| ![Tìm bài trên tablet](docs/testing/evidence/0.4.3-android/search-1280.png) | ![Tablet Android · Hàng chờ](docs/images/gallery-queue-1280.png) |

<a name="downloads"></a>

## Chọn bản tải cho thiết bị

| Thiết bị | Vai trò | Bản tải thử nghiệm |
| --- | --- | --- |
| **Android** | Điều khiển trên điện thoại, tablet hoặc mở phòng trên TV Box | [APK 0.4.3](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.3/ATFUTA-Karaoke-TV-Remote-v0.4.3-development.apk) |
| **Windows x64** | Chủ phòng và phát nhạc | [Portable 0.4.0](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-Portable-v0.4.0-x64.exe) · [Bản cài 0.4.0](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-Setup-v0.4.0-x64.exe) |
| **Linux x64** | Chủ phòng và phát nhạc | [AppImage 0.4.0](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-v0.4.0-x86_64.AppImage) · [DEB 0.4.0](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-v0.4.0-amd64.deb) |

> Giao diện ứng dụng hiện dùng tiếng Việt. Bản Windows chưa ký phát hành, APK dùng chữ ký Debug. Khả năng phát trên TV Box còn tùy thiết bị và WebView.

<a name="start"></a>

## Bắt đầu trong ba bước

1. **Mở phòng** — Kết nối các thiết bị vào cùng mạng nội bộ. Chạy ATFUTA trên máy tính hoặc chọn **Mở phòng trên TV Box / thiết bị này** trên Android. Giữ màn hình chủ phòng TV mở.
2. **Vào phòng** — Trên điện thoại, quét QR hoặc nhập địa chỉ IP và mã 6 số hiện trên màn hình chủ phòng. Mỗi thiết bị đã ghép có thể điều khiển nhạc.
3. **Chọn bài và hát** — Mở **Tìm bài**, chạm vào video rồi bấm **Phát**. Nếu TV yêu cầu, chọn **Cho phép phát video**.

> [!IMPORTANT]
> Chỉ chia sẻ mã phòng với người bạn tin tưởng. Dùng mạng nội bộ tin cậy và không mở máy chủ ra Internet. Tìm và phát YouTube cần Internet. Một số video không cho phép phát nhúng.

## Tài liệu và hỗ trợ

[Hướng dẫn mở phòng](docs/user-guide/MULTIPLATFORM-HOST.md) · [Tìm bài YouTube](docs/user-guide/YOUTUBE-SETUP.md) · [Mã nguồn và kiến trúc](docs/ARCHITECTURE.md) · [Lịch sử thay đổi](CHANGELOG.md) · [Các bản phát hành](https://github.com/Hao100a01/Karaoke-studio/releases)
