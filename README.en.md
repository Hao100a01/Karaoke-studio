<div align="center">

# ![ATFUTA Karaoke Studio](docs/images/banner.svg)

[Tiếng Việt](README.md) · **English** · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

### Pick songs on your phone. Sing on the big screen.

Host a karaoke room on a computer or Android TV box. Everyone can use their own Android phone or tablet to pick YouTube songs, check the queue and control playback.

[**Download**](#downloads) · [Guide](#start) · [Report a problem](https://github.com/Hao100a01/Karaoke-studio/issues)

</div>

## One queue for the whole room

- **Search by song or artist** — Tap a YouTube result to add the video and its title. The picker closes automatically. No API key is required.
- **See when it’s your turn** — Check what plays next, filter by **Bài của tôi** (My songs) or tap **Chèn bài** (Play next) to move a song to the front.
- **Control playback as soon as you join** — Restart, pause, skip or stop from your phone. On tablets, four large controls stay above the navigation bar.
- **Pick up after a network interruption** — The app checks the room when you return and falls back to HTTP if live updates are interrupted.

## Explore the apps

Android screenshots show the app with sample data. Select an image to enlarge it.

### Windows · Manage the room and open the karaoke display

![Windows · Manage the room and open the karaoke display](docs/images/windows.png)

### Android phone

| Now playing | Song search | Queue |
| :---: | :---: | :---: |
| ![Android phone · Now playing](docs/images/gallery-home-390.png) | ![Android phone · Song search](docs/images/gallery-search-390.png) | ![Android phone · Queue](docs/images/gallery-queue-390.png) |

### Android tablet

| Song search | Queue |
| :---: | :---: |
| ![Song search on an Android tablet](docs/testing/evidence/0.4.3-android/search-1280.png) | ![Android tablet · Queue](docs/images/gallery-queue-1280.png) |

<a name="downloads"></a>

## Choose your download

| Device | Role | Preview download |
| --- | --- | --- |
| **Android** | Phone or tablet remote, or TV box host | [APK 0.4.3](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.3/ATFUTA-Karaoke-TV-Remote-v0.4.3-development.apk) |
| **Windows x64** | Host and player | [Portable 0.4.0](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-Portable-v0.4.0-x64.exe) · [Installer 0.4.0](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-Setup-v0.4.0-x64.exe) |
| **Linux x64** | Host and player | [AppImage 0.4.0](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-v0.4.0-x86_64.AppImage) · [DEB 0.4.0](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-v0.4.0-amd64.deb) |

> The app interface is in Vietnamese. Windows builds are unsigned and the APK is debug-signed. TV box playback depends on the device and WebView.

<a name="start"></a>

## Get started in three steps

1. **Start a room** — Connect your devices to the same local network. Run ATFUTA on your computer or select **Mở phòng trên TV Box / thiết bị này** on Android. Keep the TV host screen open.
2. **Join the room** — Scan the QR code on your phone or enter the host IP address and six-digit code. Each paired device can control playback.
3. **Pick a song and sing** — Open **Tìm bài** (Search), tap a video and press **Phát** (Play). If prompted on the TV, select **Cho phép phát video** (Allow playback).

> [!IMPORTANT]
> Only share the room code with people you trust. Use a trusted local network and keep the host off the public Internet. YouTube search and playback require Internet access. Some videos cannot be embedded.

## Documentation and support

[Hosting guide (Vietnamese)](docs/user-guide/MULTIPLATFORM-HOST.md) · [YouTube search (Vietnamese)](docs/user-guide/YOUTUBE-SETUP.md) · [Source and architecture](docs/ARCHITECTURE.md) · [Changelog](CHANGELOG.md) · [Releases](https://github.com/Hao100a01/Karaoke-studio/releases)
