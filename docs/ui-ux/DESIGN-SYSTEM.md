# Design system hiện tại — foundation 0.1.0

Nguồn triển khai: `apps/desktop/src/styles.css`. Đây là mô tả style đang có, chưa phải chứng nhận accessibility hoặc giao diện hoàn chỉnh.

| Token / quy tắc | Giá trị hiện tại |
|---|---|
| Background / text | #09090f / #f8fafc |
| Surface | --surface: #151521 |
| Muted / border | #a5a5bc / #35354d |
| Primary token | #8b5cf6 |
| Primary button | #7140d5, hover #8050e5 |
| Focus ring | #38d3ee, 3px, offset4px |
| Danger button | #a82538 |
| Typeface | Segoe UI, Arial, sans-serif; font-synthesis:none |
| Button/input | Tối thiểu48px chiều cao; radius12px/10px |
| Card/dialog | Radius20px |

Desktop dùng sidebar220px, nội dung linh hoạt, queue330px và transport100px. Breakpoint1200px thu hẹp cột, 950px đưa queue xuống dưới. Playback16:9, iframe tối thiểu200×200; thông tin/nút nằm ngoài vùng video. `prefers-reduced-motion` tắt transition. Form có label, native validation và focus-visible.

React/Tailwind đang dùng trong foundation; icon Lucide đồng nhất. **shadcn/ui chưa tích hợp**, không tuyên bố đang sử dụng. Giao diện hiện kiểm thử ở screenshot smoke test desktop; text scaling, keyboard toàn luồng, contrast audit, màn hình cảm ứng, tablet và TV vật lý còn NOT_VERIFIED.

Android dùng Material dark controls, SafeArea và button 48 dp. Flutter analyzer, 10 unit/widget tests và debug APK build đã PASS; chưa render/kiểm thử trên điện thoại thật. Cần tiếp tục kiểm tra visual tokens, contrast/text scaling và màn hình nhỏ; ảnh desktop không chứng minh Android UI.
