<div align="center">

# ![ATFUTA Karaoke Studio](docs/images/banner.svg)

[Tiếng Việt](README.md) · [English](README.en.md) · [简体中文](README.zh-CN.md) · **日本語**

### スマホで選曲、大画面でカラオケ。

パソコンや Android TV ボックスでカラオケルームを開き、参加者それぞれの Android スマホやタブレットから YouTube の曲を予約できます。曲順の確認や再生操作も手元でできます。

[**ダウンロード**](#downloads) · [使い方](#start) · [不具合の報告](https://github.com/Hao100a01/Karaoke-studio/issues)

</div>

## みんなで使える予約リスト

- **曲名や歌手名で検索** — YouTube の検索結果をタップすると、動画がタイトル付きで予約され、選曲画面が自動で閉じます。API キーは不要です。
- **自分の順番を確認** — 次の曲を確認したり、**Bài của tôi**（自分の曲）で絞り込んだりできます。**Chèn bài**（割り込み予約）を押すと、その曲が次に再生されます。
- **参加したらすぐに操作** — スマホから歌い直し、一時停止、スキップ、停止ができます。タブレットではナビゲーションの上に大きな操作ボタンが並びます。
- **通信が途切れても再接続** — アプリに戻るとルームへの接続を確認します。リアルタイム更新が途切れた場合は HTTP で同期します。

## 端末ごとの画面

Android の画面はサンプルデータを使って撮影しました。画像を選ぶと拡大できます。

### Windows · ルーム管理とカラオケ画面の起動

![Windows · ルーム管理とカラオケ画面の起動](docs/images/windows.png)

### Android スマホ

| 再生中 | 選曲 | 予約リスト |
| :---: | :---: | :---: |
| ![Android スマホ · 再生中](docs/images/gallery-home-390.png) | ![Android スマホ · 選曲](docs/images/gallery-search-390.png) | ![Android スマホ · 予約リスト](docs/images/gallery-queue-390.png) |

### Android タブレット

| 選曲 | 予約リスト |
| :---: | :---: |
| ![タブレットの選曲画面](docs/testing/evidence/0.4.3-android/search-1280.png) | ![Android タブレット · 予約リスト](docs/images/gallery-queue-1280.png) |

<a name="downloads"></a>

## 端末別ダウンロード

| 端末 | 用途 | プレビュー版 |
| --- | --- | --- |
| **Android** | スマホ・タブレットで操作、TV ボックスでルームを作成 | [APK 0.4.3](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.3/ATFUTA-Karaoke-TV-Remote-v0.4.3-development.apk) |
| **Windows x64** | ルームの作成と再生 | [Portable 0.4.0](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-Portable-v0.4.0-x64.exe) · [インストーラー 0.4.0](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-Setup-v0.4.0-x64.exe) |
| **Linux x64** | ルームの作成と再生 | [AppImage 0.4.0](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-v0.4.0-x86_64.AppImage) · [DEB 0.4.0](https://github.com/Hao100a01/Karaoke-studio/releases/download/v0.4.0/ATFUTA-Karaoke-Studio-v0.4.0-amd64.deb) |

> アプリの表示言語はベトナム語です。Windows 版は未署名、APK はデバッグ署名付きです。TV ボックスでの再生は端末や WebView によって異なります。

<a name="start"></a>

## 使い始めるまでの 3 ステップ

1. **ルームを開く** — 各端末を同じローカルネットワークに接続します。パソコンで ATFUTA を起動するか、Android で **Mở phòng trên TV Box / thiết bị này** を選択します。テレビではルーム画面を開いたままにしてください。
2. **ルームに参加する** — スマホで QR コードを読み取るか、ホスト画面の IP アドレスと 6 桁のコードを入力します。接続した各端末で再生を操作できます。
3. **選曲して歌う** — **Tìm bài**（検索）を開き、動画をタップして **Phát**（再生）を押します。テレビに確認が出たら **Cho phép phát video**（再生を許可）を選びます。

> [!IMPORTANT]
> ルームコードは信頼できる人だけに共有してください。信頼できるローカルネットワークで使い、ホストをインターネットに公開しないでください。YouTube の検索と再生にはインターネット接続が必要です。埋め込み再生できない動画もあります。

## 資料とサポート

[ホストの使い方（ベトナム語）](docs/user-guide/MULTIPLATFORM-HOST.md) · [YouTube 検索（ベトナム語）](docs/user-guide/YOUTUBE-SETUP.md) · [ソースと設計](docs/ARCHITECTURE.md) · [変更履歴](CHANGELOG.md) · [リリース一覧](https://github.com/Hao100a01/Karaoke-studio/releases)
