# Roadmap và cổng chất lượng

| Phase | Đầu ra | Phụ thuộc / cổng |
|---|---|---|
| 0 Discovery | Kiểm kê môi trường, PRD, ADR, PoC IFrame/Electron, báo cáo thật | Video thực phát và event; nếu chưa có phải NOT_VERIFIED và hạn chế UI ở PoC |
| 1 Foundation | Monorepo, schema, API, SQLite, auth, queue và tests | Build/typecheck/test thực tế; không phụ thuộc giao diện hoàn chỉnh |
| 2 Desktop MVP | Search thật, player, queue, auto next, persist | Phase 0 playback đạt; API key hợp lệ để nghiệm thu search |
| 3 Android MVP | QR/manual, search, queue, remote, reconnect | Contract ổn định; Flutter SDK, Android SDK, APK và thiết bị |
| 4 Advanced | HDMI/hotplug, fair queue, library, sessions, device admin | Desktop/Android MVP ổn định; test physical multi-screen/LAN |
| 5 Web Remote | PWA mobile, iPhone/tablet | Không đi trước MVP Desktop và Android |
| 6 Quality | E2E, crash/network/concurrency/performance/security | 10 thiết bị và số đo LAN, xử lý hết lỗi nghiêm trọng |
| 7 Release | Windows installer/portable khả thi, APK, tài liệu, release notes | Clean-machine install; artifact thật; acceptance có bằng chứng |

Không đặt ngày phát hành 1.0.0 khi các cổng chưa đạt. Foundation và tài liệu có thể phát triển song song với PoC; không đổi trạng thái kiểm chứng do đã có source.
