# ADR 0006 — Kiểm tra native plugins và bằng chứng playback

Ngày: 28/11/2026. Trạng thái: ACCEPTED cho development 0.2.0.

APK 0.1.0 có manifest/DEX/Flutter libraries và chữ ký hợp lệ, nhưng thiếu GeneratedPluginRegistrant/camera/secure storage trong class_defs. Native host đã được tạo sau pub get, trong khi build dùng --no-pub. Vì vậy kiểm tra container/chữ ký không đủ chứng minh dependency native được đóng gói.

Quyết định: build Android luôn sinh metadata plugins sau native host bằng pub get; kiểm tra registrant source trước build và required class definitions thực trong DEX sau build. Các class bắt buộc 0.2.0 gồm registrant, camera, secure storage, WebView, MainActivity và native mute bridge. Chỉ PASS khi source lẫn APK checks đều qua. APK 0.1.0 bị thay thế, không dùng như baseline native runtime hợp lệ.

APK 0.2.0 đã qua kiểm tra này, analyzer 0 issues và 21 tests. Điều đó sửa lỗi đóng gói đã xác nhận, nhưng chưa chứng minh camera/keystore trên Android 11 thật hoạt động; vẫn cần kiểm thử thiết bị. RAM-only session fallback phải thông báo rõ và không ghi token plaintext.

Một lỗi độc lập trong harness desktop cũ không chờ đúng giá trị async nên check text progress chưa là bằng chứng định lượng. Quyết định: test playback phải lấy numeric position thật, chờ điều kiện boolean đã await và lưu observedPositionSeconds trong artifact. Bản 0.2.0 ghi 5.00297195803833 giây ở desktop-vu3IRu; không tái dùng báo cáo 0.1.0 làm bằng chứng numeric.

[Native plugins](../../apps/android/.artifacts/native-plugins.json), [APK inspection](../../apps/android/.artifacts/apk-inspection.json), [playback numeric](../../artifacts/desktop-vu3IRu/results.json). Không nâng kết quả build/source tests thành PASS thiết bị hoặc production.
