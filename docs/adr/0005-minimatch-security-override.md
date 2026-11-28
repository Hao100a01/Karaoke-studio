# ADR 0005 — Khắc phục minimatch trong công cụ build

Trạng thái: ACCEPTED cho bản phát triển 0.1.0. Ngày: 28/11/2026.

Audit đầy đủ ban đầu phát hiện 6 cảnh báo mức moderate trong cây dependencies công cụ build. [Advisory chính thức GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) mô tả khả năng từ chối dịch vụ do globparts amplification, ảnh hưởng minimatch từ 7.0.0 đến trước 11.0.1; bản vá là 11.0.1.

Giữ electron-builder hiện tại; thêm npm override có phạm vi `minimatch@>=7.0.0 <11.0.1` → `11.0.1` và cập nhật lockfile. Director đã kiểm tra metadata/module exports để giữ cách dùng named exports trong CommonJS của các consumer liên quan. Không hạ phiên bản builder để né audit.

Audit sau override báo **0 vulnerabilities trên toàn bộ 515 dependencies**, gồm production và development. Typecheck/tests/build PASS; Windows đóng gói lại thành công và packaged EXE YyeVNI PASS 8 checks bằng cây công cụ đã vá. Kết quả audit là ảnh chụp tại thời điểm chạy, không thay kiểm thử runtime, security review ứng dụng hoặc đảm bảo không có lỗ hổng chưa công bố.

Override xuyên major có rủi ro tương thích, vì vậy chỉ coi packaging đã xác minh sau khi build thực tế hoàn tất; giữ lockfile để tái lập. Gỡ override khi dependencies upstream nâng bản vá phù hợp và đã chạy lại checks/build/package.
