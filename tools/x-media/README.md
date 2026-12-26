# x-media

Sinh ảnh bìa X Article (1500x600) và video 16:9 / 9:16 có chú thích cho series bài viết. Thư mục này được chép từ `/tmp/xpkg` ngày 2026-12-21, sau khi đã dùng nó để làm gói X cho phần 1–4 của series AWS Emulator.

Cài đặt một lần: `npm ci && npx playwright install chromium-headless-shell`. Cần có `ffmpeg` và `ffprobe` trong PATH.

Chạy:
- `node build.mjs cover <phần>`: sinh `cover.png`.
- `node build.mjs video <phần> L`: sinh video 16:9. Dùng `P` thay cho `L` để sinh video 9:16.

Nội dung của từng phần (tiêu đề, số liệu, cảnh, chú thích) nằm trong `content.mjs`. Bố cục và màu nằm trong `scenes.mjs`. Bài mới thì thêm một mục vào `content.mjs`.

Mục không có `term` (không có clip terminal) thì cần `ranks`: video dùng bảng so sánh thay cảnh terminal. `tag` và `hub` đổi nhãn đầu và nơi đăng cho bài ngoài series (xem mục 9, chạy với `XMEDIA_OUT` là đường dẫn tuyệt đối của `content/x`).

Biến môi trường:
- `XMEDIA_OUT`: thư mục đầu ra. Mặc định là `content/x/2026-12-21-aws-emulator`.
- `XMEDIA_CLIPS`: thư mục chứa clip terminal. Mặc định là `~/Code/aws-emulator-labs/docs/media`.

`lib.mjs` đang ghim bản headless shell `chromium_headless_shell-1255` của Playwright. Nếu Playwright cài bản khác, sửa dòng `HS` trong file đó.
