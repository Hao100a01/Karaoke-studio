# Bằng chứng audit 30/11/2026

Baseline source `4fe5c97`; Host 0.3.2 và APK 0.3.1. Báo cáo: [PROJECT-AUDIT-2026-11-30](../../PROJECT-AUDIT-2026-11-30.md).

- `root-tests.json`: Vitest chạy lại 39 tests; `android-check.json`/`.log`: analyzer và 29 Flutter tests chạy lại. Log trong Git được bỏ khoảng trắng cuối dòng; bản raw ở artifacts tương ứng.
- `backend-probes.json`: 2 lỗi nghiệp vụ tái hiện bằng REST với DB in-memory và metadata fixture. Không phải YouTube playback hoặc dữ liệu người dùng. Source tại `tests/probes/review-2026-11-30.ts`, chạy `node scripts/review-backend-probes.mjs`.
- `ui-audit.json`: executable đóng gói, 3 tabs × 3 kích thước; dataDir riêng và bài có tên giả chỉ để kiểm layout. `focusedSearch.centerCovered`/`volumeVisible` ghi lỗi 800px. Dialog snapshot thiếu tên nhưng Escape đóng được.
- `windows-*.png`: ảnh full-page của UI thật với fixture. Footer cố định có thể nằm giữa ảnh full-page vì ảnh cao hơn viewport; dùng metrics để xác minh phần bị che, không suy luận mọi giao nhau trong full-page là lỗi.
- `android-*.png`: ảnh widget bằng font thực, fake connected state để kiểm bố cục; không phải ảnh điện thoại/QR/WebView vật lý.
- `npm-audit.json`: registry audit mới; `artifact-check.json`: 3 files đúng hash/size và 5 files trong app.asar khớp build mới.
- `summary.json`: tóm tắt phạm vi; `tasks-before-audit.md`: nguyên trạng checklist cũ trước khi làm rõ tiến độ.

Các finding vẫn OPEN; test suite pass không bao phủ hai probe lỗi. Chưa có nghiệm thu Android 11, 10 điện thoại/LAN latency, HDMI/audio, clean install hoặc wrapper Portable trong audit này. E2E playback/search trước đó thuộc cùng code được lưu tại thư mục `../0.3.2/`.
