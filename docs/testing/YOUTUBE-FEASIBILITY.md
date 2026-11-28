# Kiểm chứng khả thi YouTube / Electron

Ngày nghiên cứu: 28/11/2026. Kết luận 0.2.0: **packaged Electron đã quan sát PLAYING và numeric position thực khoảng 4,870 giây; audio và nghiệm thu playback đầy đủ còn NOT_VERIFIED**. Source trước đó đo khoảng 5,003 giây trong lần chạy riêng. Harness cũ chưa chờ async đúng và báo cáo cũ thiếu số thực, nên không dùng để chứng minh progress định lượng. Tài liệu chính thức không phải chứng nhận cho bản đóng gói này.

## Kết quả nghiên cứu

- IFrame API cung cấp lệnh điều khiển và event playback; lỗi 100 gồm video xóa/private, 101/150 là cấm nhúng, 153 liên quan thiếu Referer/danh tính. Phải phân biệt player ready với video đang chạy. [IFrame API](https://developers.google.com/youtube/iframe_api_reference)
- Danh tính client và referrer phải tuân thủ quy tắc hiện hành; WebView desktop có hướng dẫn riêng về app ID. Không áp dụng `no-referrer` hoặc `noreferrer` cho đường dẫn player. [Required Minimum Functionality](https://developers.google.com/youtube/terms/required-minimum-functionality)
- `type=video&videoEmbeddable=true` lọc ứng viên nhúng; kiểm tra metadata và player thật vẫn cần thiết. Trang search/list đọc ngày 28/11/2026 ghi quota theo bucket Search Queries, khác cách tính cũ; lấy quota thực từ Cloud Console, không hardcode giả định cũ. [search.list](https://developers.google.com/youtube/v3/docs/search/list)
- Electron cần context isolation, sandbox, không Node ở nội dung từ xa, CSP và kiểm tra IPC sender. Không tắt webSecurity để sửa lỗi player. [Electron security](https://www.electronjs.org/docs/latest/tutorial/security)

## Điều kiện và thao tác kiểm thử

1. Cài dependencies từ lockfile và build đúng script hiện có trong package.json. Ghi phiên bản Windows, Electron/Chromium, revision source và ngày test.
2. Mở PoC Electron thật từ lệnh chạy của dự án. Không thay bằng tab browser rồi ghi Electron PASS.
3. Dùng video ID ví dụ từ tài liệu IFrame hoặc video cho phép nhúng đã kiểm tra; trạng thái video có thể thay đổi. IFrame playback không cần YouTube Data API key; tìm kiếm qua Data API cần key hợp lệ.
4. Ghi origin trang và referrer policy. Không sửa header thành danh tính website bên thứ ba, không bỏ TLS validation.
5. Nhấn Play, xác minh hình ảnh, âm thanh, `PLAYING` và thời gian tăng ít nhất 10 giây. Thử pause/resume, seek, volume và kết thúc bài/auto next bằng hai video.
6. Kiểm tra mất mạng, video xóa/private, cấm nhúng và autoplay blocked. Lưu error code thực tế; không khẳng định tạo được mọi loại lỗi nếu không có mẫu phù hợp.
7. Chạy lại bản đóng gói trên Windows sạch. Origin/referrer và khả năng playback ở dev không chứng minh bản installer hoạt động.
8. Nếu gặp lỗi 153, lưu chẩn đoán không có secrets và đối chiếu hướng dẫn identity chính thức. Nếu không đáp ứng, dừng nghiệm thu playback và ghi phương án hợp lệ thay thế.

## Biểu mẫu bằng chứng

| Trường | Giá trị |
|---|---|
| Revision / build | Packaged 0.2.0, main/renderer khớp build; xem manifest/results JSON |
| Windows / Electron / Chromium | Windows hiện tại, Electron 45.5.0 / Chromium 156.0.8078.109 |
| Origin / referrer policy | Runtime ready origin `http://127.0.0.1:62782`; policy strict-origin-when-cross-origin |
| Video ID / thời điểm | M7lc1UVf-VE, 28/11/2026 14:19 UTC |
| onReady | Quan sát trong Electron thật |
| PLAYING + progress + audio | PLAYING, observedPositionSeconds=4.869964062942505; audio NOT_VERIFIED |
| Pause / seek / volume | NOT_VERIFIED |
| ENDED → bài kế tiếp | NOT_VERIFIED |
| Error / autoplay blocked | NOT_VERIFIED |
| Bản đóng gói | Packaged executable native smoke PASS; clean install/direct portable wrapper NOT_VERIFIED |

Không ghi PASS dựa trên HTTP 200 của iframe_api, screenshot trang hoặc unit test mock.

Bằng chứng packaged 0.2.0: [results JSON](../../artifacts/desktop-ujpLYu/results.json), ảnh cùng thư mục. `errors: []`, `playerIframeCount: 1`, numeric position thực 4.869964062942505 giây; đây là smoke test ứng dụng thực, chưa phải nghiệm thu âm thanh/thiết bị/installer clean-machine. Xem [bằng chứng 0.2.0](EVIDENCE-0.2.0.md) để phân biệt source và packaged build.
