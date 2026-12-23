<div align="center">

# ![ATFUTA Karaoke Studio](docs/images/banner.svg)

[Tiếng Việt](README.md) · [English](README.en.md) · **简体中文** · [日本語](README.ja.md)

### 手机点歌，大屏欢唱

用电脑或 Android 电视盒子创建卡拉 OK 房间。每个人都能用自己的 Android 手机或平板在 YouTube 上点歌、查看演唱顺序并控制播放。

[**下载应用**](#downloads) · [使用指南](#start) · [反馈问题](https://github.com/Hao100a01/Karaoke-studio/issues)

</div>

## 全房间共享一份歌单

- **按歌名或歌手搜索** — 轻触 YouTube 搜索结果，视频和标题就会加入歌单，选歌窗口随即关闭。无需 API 密钥。
- **随时查看演唱顺序** — 查看下一首，选择 **Bài của tôi**（我的歌曲）筛选自己点的歌，或用 **Chèn bài**（插歌）把歌曲排到下一首。
- **进房即可控制播放** — 手机支持重唱、暂停、切歌和停止。平板的四个大按钮固定在导航栏上方。
- **网络恢复后继续使用** — 回到应用时会重新检查房间连接。实时更新中断时，应用会改用 HTTP 同步。

## 各设备的应用界面

Android 截图使用示例数据。点击图片可查看大图。

### Windows · 管理房间并打开卡拉 OK 播放窗口

![Windows · 管理房间并打开卡拉 OK 播放窗口](docs/images/windows.png)

### Android 手机

| 正在播放 | 点歌 | 歌单 |
| :---: | :---: | :---: |
| ![Android 手机 · 正在播放](docs/images/gallery-home-390.png) | ![Android 手机 · 点歌](docs/images/gallery-search-390.png) | ![Android 手机 · 歌单](docs/images/gallery-queue-390.png) |

### Android 平板

| 点歌 | 歌单 |
| :---: | :---: |
| ![平板点歌界面](docs/testing/evidence/0.4.3-android/search-1280.png) | ![Android 平板 · 歌单](docs/images/gallery-queue-1280.png) |

<a name="downloads"></a>

## 选择适合设备的版本

| 设备 | 用途 | 预览版下载 |
| --- | --- | --- |
| **Android** | 手机和平板遥控，电视盒子创建房间 | [APK 0.4.3](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.3/ATFUTA-Karaoke-TV-Remote-v0.4.3-development.apk) |
| **Windows x64** | 创建房间并播放歌曲 | [Portable 0.4.0](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-Portable-v0.4.0-x64.exe) · [安装版 0.4.0](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-Setup-v0.4.0-x64.exe) |
| **Linux x64** | 创建房间并播放歌曲 | [AppImage 0.4.0](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-v0.4.0-x86_64.AppImage) · [DEB 0.4.0](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-v0.4.0-amd64.deb) |

> 应用界面为越南语。Windows 版本未签名，APK 使用调试签名。电视盒子的播放效果取决于设备和 WebView。

<a name="start"></a>

## 三步开始唱歌

1. **创建房间** — 将设备连接到同一局域网。在电脑上运行 ATFUTA，或在 Android 上选择 **Mở phòng trên TV Box / thiết bị này**。请保持电视端房间界面开启。
2. **加入房间** — 用手机扫描二维码，或输入主机显示的 IP 地址和六位数房间码。每台配对设备都可以控制播放。
3. **点歌开唱** — 打开 **Tìm bài**（搜歌），轻触视频后按 **Phát**（播放）。如电视提示，请选择 **Cho phép phát video**（允许播放）。

> [!IMPORTANT]
> 请只向可信的人分享房间码，在可信局域网内使用，切勿将主机暴露到公网。YouTube 搜索和播放需要互联网连接，部分视频不允许嵌入播放。

## 文档与支持

[开房指南（越南语）](docs/user-guide/MULTIPLATFORM-HOST.md) · [YouTube 搜歌（越南语）](docs/user-guide/YOUTUBE-SETUP.md) · [源码与架构](docs/ARCHITECTURE.md) · [更新日志](CHANGELOG.md) · [所有版本](https://github.com/Hao100a01/Karaoke-studio/releases)
