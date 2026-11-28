# Desktop ownership

Root/Tech Lead sở hữu Electron, preload, React, build và bài kiểm tra tích hợp.
Không cấp Node.js cho renderer; IPC chỉ nhận main frame thuộc window do host tạo.
Chỉ view=display tạo YouTube Player. Control không tạo player thứ hai.
Build: npm run typecheck && npm run build. Kiểm tra Electron: npm run test:desktop.
Phase 0 phải xác minh playback thật trước khi đánh dấu MVP hoàn thành.
