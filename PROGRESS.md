# Tiến độ và bằng chứng

Remote · Flutter analyze sạch, 50 kiểm thử đạt, gồm lỗi hết hạn trả về muộn trong sync_order_test.dart. Người dùng xác nhận điểm truy cập Wi-Fi gặp sự cố. Chưa kiểm thử bản sửa trên tablet thật.

Tablet Music · Flutter analyze sạch, 49 kiểm thử đạt. Ảnh giao diện thử nghiệm trong apps/android/.artifacts/ với tiền tố search- và waiting- ở chiều rộng 600, 800 và 1280 dp. Chưa kiểm tra YouTube trên tablet thật.

Tablet Remote · Flutter analyze sạch, 49 kiểm thử đạt. Ảnh từ remote_layout_test.dart tại apps/android/.artifacts/tablet-{600,800,1280}.png dùng dữ liệu giả lập. Chưa thử tablet thật.

**01/12/2026 — đã công bố [APK vá 0.4.1](https://github.com/Hao100a01/Karaoke-studio/releases/tag/v0.4.1).** CI46662535326 tại code7c11454 PASS cả Windows/Linux/Android. Tag/source ZIP1166d11, 4 asset được đối chiếu SHA-256 GitHub khớp local. [Bằng chứng công bố](docs/testing/evidence/0.4.1-android/github-release.json). Cập nhật thiết bị làm chủ phòng và quét QR lại; điện thoại/desktop0.4.0 vẫn tương thích. Nghiệm thu lại lỗi mã2 trên Android người dùng vẫn NOT_VERIFIED.

**01/12/2026 — Android 0.4.1 player trống (SOFTWARE PASS / Android thực NOT_VERIFIED).** Chỉ tạo player sau khi có Video ID hợp lệ, truyền ID vào constructor, chặn nút phát rỗng. Electron baseline tạo iframe rỗng nhưng không tái hiện mã 2 của WebView; bản vá không tạo iframe khi phòng trống và video YouTube thật tăng tiến độ hơn 9 giây sau khi chọn. Root 42 tests, Flutter analyzer/46 tests/build/chữ ký/DEX PASS. APK code 7, desktop giữ 0.4.0. [Chi tiết và giới hạn](docs/releases/0.4.1-android.md), [bằng chứng](docs/testing/evidence/0.4.1-android/). CI snapshot 7c11454 đang chạy; không coi kết quả Electron là xác nhận lỗi Android đã hết.

**01/12/2026 — đã công bố [v0.4.0 preview](https://github.com/Hao100a01/Karaoke-studio/releases/tag/v0.4.0).** 8 asset gồm Portable/Setup, Linux AppImage/DEB, APK TV-Remote, source ZIP, manifest và checksum; đã đối chiếu digest GitHub khớp local. Tag/source ZIP tại `2882e90`; CI code `b18b044` PASS cả 3 nền tảng. [Bằng chứng công bố](docs/testing/evidence/0.4.0/github-release.json). Bản 0.3.3 được giữ lại. Nghiệm thu thiết bị thật vẫn NOT_VERIFIED.

**01/12/2026 — đa nền tảng 0.4.0 preview: SOFTWARE PASS.** [CI 46604397763](https://github.com/Hao100a01/Karaoke-studio/actions/runs/46604397763), code `b18b044`: Windows/Linux/Android SUCCESS. Có AppImage/DEB và native Electron smoke; APK TV Host độc lập với SQLite/QR/mã/queue/priority/player, điện thoại tự nhận polling và retry khi mở lúc TV offline. Root 42 tests; Android analyzer 0 issue/46 tests, build/signature/DEX SQLite/WebView PASS. APK armv7/arm64/x86_64 và Wi-Fi tùy chọn cho Ethernet-only TV Box. [Bằng chứng](docs/testing/evidence/0.4.0/), [hướng dẫn và scope](docs/user-guide/MULTIPLATFORM-HOST.md), [ADR](docs/adr/0004-multiplatform-host.md). TV Box/YouTube/HDMI/âm thanh vật lý NOT_VERIFIED; không suy từ widget/TCP tests thành playback thật.

**01/12/2026 — CI-GH-01: DONE.** [GitHub Actions 46592231131](https://github.com/Hao100a01/Karaoke-studio/actions/runs/46592231131), commit `07f0945498f825a943562a24d741f6da1325e061`: desktop và Android SUCCESS. Lockfile được tạo bằng npm 11.19.1 để bổ sung dependency @emnapi còn thiếu; package:win đặt `--publish never` để không yêu cầu token xuất bản. CI đã chạy npm ci/typecheck/protocol/test/build/đóng gói Windows và pub get/analyze/test/build APK, tải artifact cả hai nền tảng. Release v0.3.3 giữ nguyên snapshot đã xuất bản; mã sửa nằm trên main. Log run trước có cảnh báo npm audit 1 critical; CI xanh không phải xác nhận audit sạch, cần rà riêng.

**01/12/2026 — GitHub: DONE.** Mã nguồn đã đẩy lên `Hao100a01/Karaoke-studio`, nhánh `main`; prerelease `v0.3.3` công khai tại https://github.com/Hao100a01/Karaoke-studio/releases/tag/v0.3.3. Sáu asset (Portable, Setup, APK, source ZIP, manifest, SHA256SUMS) đã đối chiếu size và SHA-256 phía GitHub. Snapshot source release: `6e3e5085556c010b4fdd3604613ec50cf07eb73c`. CI desktop run `46586082389` FAIL tại npm ci: lockfile thiếu @emnapi/core, runtime 1.11.3 và wasi-threads 1.2.3; chưa sửa trong milestone xuất bản. Kết quả build/test local trước đó không thay thế CI. Bản này vẫn là development.

**0.3.3 — yêu cầu mới:** bỏ Bài trước và lịch sử bài đã phát, chỉ phát tiến theo queue. Đã đạt root 42 tests/Android 29 tests và analyzer; Host đóng gói kiểm tra retired API/history UI và playback PASS. [Bản phát hành](docs/releases/0.3.3.md). AUD-02 không còn trong phạm vi, còn 4 finding audit mở. Các phần audit/phiên bản phía dưới giữ kết quả lịch sử.

## Kết luận audit hiện tại — 30/11/2026

**MVP lõi chạy thật, đang hoàn thiện Phase 2–3; chưa đạt production 1.0.0.** Host 0.3.2 / Android 0.3.1. [Rà soát code/UI và checklist 48 hạng mục](docs/testing/PROJECT-AUDIT-2026-11-30.md) là kết luận hiện hành; các milestone phía dưới là lịch sử theo phiên bản.

Kiểm tra mới: root 39/39, Flutter 29/29/analyzer 0 issue, strict typecheck/protocol/build PASS; npm audit 0 vulnerabilities/513 dependencies; 3 artifact hashes và 5 bundle files khớp. UI Windows đã rà 3 tab × 3 kích thước; Android widget dọc/ngang/chữ lớn/bàn phím được chạy lại.

**5 finding OPEN:** Fair Queue làm mất ưu tiên sau add; Previous lặp cùng bài; footer che focus search ở 800×600; volume biến mất khi hẹp; dialog clear thiếu accessible name. Hai lỗi nghiệp vụ đã có API probes tái hiện dù unit suite đang pass. [TASKS hiện hành](TASKS.md) ghi acceptance cho từng lỗi. Android 11/WebView/camera/audio/LAN/HDMI và clean install chưa nghiệm thu vật lý.

**30/11 — Host 0.3.2:** mặc định thiết bị mới vào bằng QR/mã là admin để điều khiển/chèn ngay; không cần host grant. Root 39 tests PASS; QR và mã đều giữ đúng Host-only/revocation, chèn không ngắt bài. Giữ APK 0.3.1, cập nhật Windows và tham gia lại. [Release/bằng chứng](docs/releases/0.3.2-host.md).

Host 0.3.2 đã build Portable/Setup và manifest main/renderer khớp. Executable đóng gói đạt 8 checks playback/QR/revocation và 3 checks tìm/chọn/mã 6 số tự control/priority. [Báo cáo lưu cùng source](docs/testing/evidence/0.3.2/).

**30/11/2026 — Android 0.3.1:** sửa WebView không hỗ trợ mute, thanh điều khiển cố định và nút Chèn bài. Host giữ 0.3.0. [Bản vá và bằng chứng](docs/releases/0.3.1-android.md). Các báo cáo ngày 28/11 bên dưới là lịch sử.

Đã đạt analyzer 0 issue, 29 Flutter tests và native build/signature/DEX. Root 37 tests PASS. Ảnh widget dọc/ngang/chữ lớn và bàn phím đã kiểm tra; snackbar không che nút. APK 0.3.1 đã lưu trong releases cùng manifest SHA256. Android 11 thật/tìm-chọn/âm thanh/camera vẫn NOT_VERIFIED; không coi test optional-mute helper là chạy WebView vật lý.

Ngày: 28/11/2026. Bản hiện tại: **development 0.3.0**, chưa hoàn thành production 1.0.0.

## Luồng chọn bài 0.3.0

Đã gỡ Data API/provider/key khỏi luồng sản phẩm. Windows và Android chạm một video trong kết quả YouTube để tự thêm rồi đóng trình chọn sau xác nhận của Host. Chống sự kiện URL trùng; lỗi giữ cửa sổ mở để thử lại. oEmbed chỉ lấy tên của video đã chọn.

Root 37 tests/typecheck/protocol/build PASS. Android analyzer không issue, 23 tests, APK native build/signature/DEX PASS. Windows source bấm kết quả thật “SÓNG GIÓ KARAOKE” PASS: đúng một queue item, có tên, picker đóng, không tải document /watch và không đổi playback. [Release 0.3.0](docs/releases/0.3.0.md) và [báo cáo lưu cùng source](docs/testing/evidence/0.3.0/).

Các kết quả 0.2.0 bên dưới giữ lại làm lịch sử; Android 11 thật/camera/LAN/audio/HDMI vẫn NOT_VERIFIED.

Windows 0.3 đóng gói cuối PASS 3 checks chọn bài thật/mã phòng và 8 checks playback/library/backup/permissions; progress numeric 4.83915094468689 giây. Portable/Setup/APK và manifest SHA256 đã tạo, main/renderer khớp build cuối. Báo cáo v03-rEJOPZ và desktop-Eqw3WJ đã lưu theo source.

## Lỗi 0.1.0 đã xác nhận

APK cũ thiếu GeneratedPluginRegistrant, camera và secure storage trong DEX. Native host được tạo sau lần pub get đầu, nhưng build dùng --no-pub nên thiếu plugin registration. Kiểm tra ZIP/chữ ký trước đó không đủ phát hiện lỗi. Bản 0.2.0 chạy pub get sau native host và buộc kiểm tra registrant source lẫn class thực trong APK.

Check text progress của các báo cáo 0.1.0 chưa có số thực và có lỗi chờ async trong harness; không dùng lại làm bằng chứng định lượng. [Báo cáo 0.2.0](docs/testing/EVIDENCE-0.2.0.md) ghi numeric progress thật.

## Kết quả mới

| Hạng mục | Kết quả | Phạm vi |
|---|---|---|
| Root tests | 37 tests PASS, khoảng 1,27 giây | Backend 25, provider 3, các tests khác 9 |
| Typecheck/build/protocol check | PASS | Source Windows/backend/shared contract |
| In-app YouTube/title/add/mã 6 số | PASS 3 checks | [v02-STyheK](artifacts/v02-STyheK/results.json), YouTube thật, sandbox/mute, thêm queue/title và pairing API |
| YouTube playback | PASS 8 checks | [desktop-vu3IRu](artifacts/desktop-vu3IRu/results.json), observedPositionSeconds=5.00297195803833, errors=[], một iframe |
| Packaged in-app YouTube cuối | PASS 3 checks | [v02-ijOnpW](artifacts/v02-ijOnpW/results.json), real results/title/Add/code pairing |
| Packaged playback cuối | PASS 8 checks | [desktop-ujpLYu](artifacts/desktop-ujpLYu/results.json), observedPositionSeconds=4.869964062942505, errors=[] |
| Flutter analyzer | 0 issues, khoảng 13 giây | Android 0.2.0 |
| Flutter tests | 21 tests PASS | Không thay kiểm thử điện thoại |
| Android APK | Build PASS, khoảng 248,4 giây | Debug signed, class native plugins đã kiểm tra trong DEX |
| Windows 0.2.0 artifacts | Build PASS | [Manifest cuối](releases/manifest-v0.2.0.json), main/renderer khớp build và hash cả 3 artifacts |

APK: [Remote 0.2.0](releases/ATFUTA-Karaoke-Remote-v0.2.0-development.apk), 188670928 bytes, SHA-256 `efa4c7497f6dc7b01c5d9b6ea8090db63584d868056d9d5dea0db787695234ba`. Package studio.atfuta.atfuta_remote, code 2, min SDK 24/target 36; cùng Android Debug certificate bản trước. [Inspection](apps/android/.artifacts/apk-inspection.json) và [native plugins](apps/android/.artifacts/native-plugins.json) đều xác nhận registrant/camera/storage/WebView/MainActivity/mute bridge hiện diện. Intended upgrade giữ dữ liệu chưa được thử trên điện thoại.

## Thay đổi 0.2.0

- Cập nhật cả Host và Remote; APK 0.1.0 đã lỗi thời.
- Host ưu tiên card Wi-Fi thật thay WSL/virtual; mã 6 số hoặc QR dùng một lần trong hai phút, health diagnostics.
- Camera có lifecycle/retry/quyền; secure storage lỗi có RAM fallback với thông báo rõ, không lưu token plaintext.
- Không key: duyệt trang YouTube chính thức trong app, chọn video rồi bấm Thêm bài đang chọn; Host lấy metadata oEmbed chính thức. Không scrape DOM/kết quả và không tạo custom result cards không key.
- Desktop WebContentsView được sandbox/mute, không Node/preload. Android kiểm tra native WebView mute trước tải trang; unsupported thì yêu cầu người dùng cập nhật System WebView hoặc dán URL.
- Queue/pairing/role/library/backup vẫn do Host quyết định. Refresh token, session stats, OpenAPI đầy đủ, metadata provenance và production signing còn mở.

## Chưa xác minh

Android 11 thật sau nâng cấp, camera/QR/keystore, LAN/discovery/reconnect, WebView mute và in-app chọn/thêm trên điện thoại, 10 thiết bị/latency dưới 500 ms, âm thanh, HDMI/hotplug, clean install và direct portable runtime đều NOT_VERIFIED. HTTP LAN chưa mã hóa, chỉ dùng mạng riêng tin cậy.

[Hướng dẫn cập nhật 0.2.0](docs/user-guide/UPGRADE-0.2.0.md) có cách chọn IP Wi-Fi, mã phòng mới và kiểm tra health trên browser điện thoại. Cùng Wi-Fi không tự chứng minh đường truyền LAN thông.

## Công cụ và audit

Node 24.22.3, Electron 45.5.0, Chromium 156.0.8078.109; Flutter 3.50.1/Dart 3.14, JDK 17 và Android SDK portable. Chỉ android-sdk-license được người dùng đồng ý; không cài công cụ cấp hệ thống hoặc tự thay firewall. Audit milestone trước sau vá minimatch có [CLI output](artifacts/npm-audit-full.json) 0 vulnerabilities. 0.2.0 không thêm npm dependencies, dùng core Electron APIs; không tuyên bố đã chạy một full audit mới cho 0.2.0.

Windows manifest và packaged tests 0.2.0 đã hoàn tất. Tiếp theo người dùng cập nhật cả Host/Remote và kiểm thử lại Android 11 cùng các tiêu chí vật lý. Không ghi toàn bộ phase DONE; development 0.2.0 chưa phải nghiệm thu production 1.0.0.
