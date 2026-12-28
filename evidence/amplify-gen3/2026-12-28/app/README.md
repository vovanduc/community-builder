# Dựng app màn hình bếp trên máy (2026-12-28)

App ở repo public [amplify-kitchen-screen](https://github.com/vovanduc/amplify-kitchen-screen) chạy trọn trên máy và trên CI mà không cần tài khoản AWS. CI xanh sau khi sửa theo review: [run 52229469613](https://github.com/vovanduc/amplify-kitchen-screen/actions/runs/52229469613); bản đầu: [run 52228748626](https://github.com/vovanduc/amplify-kitchen-screen/actions/runs/52228748626).

| File | Nội dung |
|---|---|
| `01`–`04` | Thời gian từng lệnh dựng dự án: 7,2 / 19,1 / 0,4 / 10,6 giây |
| `05` | `npm run check` khi chưa có bảng: lỗi `PGRST205` |
| `06` | `npm run check` (11 bước) và `npm run smoke` (trình duyệt) đều qua trên bản đã sửa |
| `07` | Migration rỗng đã được ghi nhận, rồi `checksum_mismatch` khi viết SQL vào sau |
| `08` | Sáu đơn trong bảng trước khi `local stop` |
| `09` | Clone sạch: `npm ci` 4,6 giây, `local run` 10,0 giây, check qua |
| `10` | Thời gian từng bước CI của run đầu: `local run` 17 giây trên máy chưa có image; run sau khi sửa là 18 giây |
| `11` | Bản đầu dùng id tăng dần: quán A suy ra được quán B vừa có 7 đơn; ba dấu tab vẫn qua kiểm tra món rỗng |
| `12` | Test mới đỏ trên bản đầu, trước khi sửa |

Kiểm bằng trình duyệt thật (không có log): sai mật khẩu, đăng ký, thêm hai đơn, tải lại trang vẫn đăng nhập, đánh dấu xong, đăng xuất, trùng email, quán thứ hai không thấy đơn quán thứ nhất, backend tắt thì báo lỗi sau khoảng 3,5 giây, và sau `local stop` rồi `local run` thì đơn chưa xong cùng phiên đăng nhập còn nguyên.
