# ADR 0004 — Material UI chính thức và bridge scanner

Trạng thái: ACCEPTED cho Android foundation0.1.0. Ngày:28/11/2026.

Flutter 3.50.1/Dart 3.14 đã được chuẩn bị cục bộ để kiểm tra source thực tế. Material widgets dùng package chính thức `material_ui` do flutter.dev phát hành, pin 1.11.1 trong lockfile. Chuyển import ứng dụng sang `package:material_ui/material_ui.dart` và dùng localization delegates tương ứng theo [hướng dẫn migration của publisher](https://pub.dev/packages/material_ui).

`mobile_scanner7.5.0` vẫn phụ thuộc Material import cũ. Dùng `MaterialUiCompatibilityBridge` ở `MaterialApp.builder` theo hướng dẫn bridge legacy dependencies của chính publisher, để ThemeData/localizations của widget scanner tương thích cây UI mới. Chỉ suppress deprecation tại dòng bridge có chú thích; không tắt analyzer toàn dự án.

Đã xác minh `flutter analyze --no-pub` không issue, 10 unit/widget tests và debug APK build PASS. Native scanner/camera, cold/warm launch và thiết bị thật chưa được xác minh. Giữ bridge cho đến khi dependency cập nhật rồi chạy lại analyzer/tests/native camera trước khi loại bỏ.

Đây là cập nhật thư viện UI trong Flutter đã chọn, không thay stack Android. APK development ký Android Debug đã build và kiểm tra; signing key production release và chạy trên thiết bị thật vẫn còn việc. Bằng chứng cuối được ghi trong báo cáo kiểm thử.
