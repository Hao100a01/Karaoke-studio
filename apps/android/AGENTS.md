# Android Remote — file ownership

- Android Engineer sở hữu `apps/android/**`; thay đổi contract phải phối hợp Backend Engineer.
- Giao diện và tài liệu tiếng Việt; mã Dart/Kotlin tiếng Anh; không lưu YouTube API Key trên điện thoại.
- Chạy `flutter analyze`, `flutter test`, `flutter build apk --debug` sau khi có Flutter stable với Dart >=3.12 và Android SDK.
- Không coi source có sẵn là APK đã build. Kết quả thiết bị thật, QR, camera, Wi-Fi reconnect, mDNS đều cần bằng chứng riêng.
- Phiên lưu bằng FlutterSecureStorage; không log bearer token, pairing token hoặc body pairing.
- Host là nơi quyết định revision và quyền. Không cập nhật queue lạc quan trước xác nhận.
- Review pairing input, guest permission, idempotency và lifecycle socket trước tích hợp.
