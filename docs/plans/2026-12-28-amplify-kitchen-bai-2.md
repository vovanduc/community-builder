# Bài 2 series Amplify: dựng app màn hình bếp trên máy — plan

**Mục tiêu:** app màn hình bếp chạy trọn trên máy, không cần tài khoản AWS, ở repo public `vovanduc/amplify-kitchen-screen` (MIT), và nháp EN + VI có mọi con số lấy từ log.
**Spec:** [thiết kế series](../specs/2026-12-28-amplify-kitchen-series-design.md). **Cách làm:** phiên chính tự làm, một reviewer mới soát cả repo và bài.

## App nhỏ nhất đúng ý
- Mỗi quán một tài khoản. Một trang: chưa đăng nhập thì hiện form; đăng nhập rồi thì có ô nhập món (quầy) và danh sách đơn chưa xong có nút Done (bếp).
- Chưa tự cập nhật: có nút Refresh. Tự cập nhật là câu hỏi của bài 4.
- Bảng `orders`: `owner_id` mặc định là người đang đăng nhập, `item` 1–120 ký tự, `status` là `new` hoặc `done`. Client chỉ được ghi `item` khi thêm và `status` khi sửa (quyền theo cột), nên không giả được quán khác.

## Việc
- [x] Dựng app từ thư mục trống, ghi thời gian từng lệnh vào `evidence/amplify-gen3/2026-12-28/app/`.
- [x] `scripts/check.mjs` (viết trước, thấy đỏ khi chưa có bảng): quán B đọc và sửa đơn quán A đều nhận `[]`; chưa đăng nhập thì bị từ chối; quán A thêm đơn với `owner_id` của B bị từ chối; món rỗng bị từ chối; A đánh dấu xong đơn mình được.
- [x] Trang web: kiểm bằng trình duyệt thật: đăng ký, thêm đơn, tải lại vẫn đăng nhập, đánh dấu xong, đăng xuất, sai mật khẩu, mất kết nối.
- [x] `npm run build` và CI trên GitHub Actions xanh.
- [x] README, LICENSE, `.nvmrc`, lockfile; `gitleaks` sạch; đẩy repo public.
- [x] Nháp EN + VI, reviewer độc lập, anh Đức duyệt (2026-12-28).
- [ ] Đăng 4 kênh ngày 2026-12-30.
