# Chạy thử Amplify Gen 3 trên máy, không có tài khoản AWS (2026-12-28)

Backend của Amplify Gen 3 chạy trọn trên máy khi không có credentials AWS. Máy: Mac arm64, Docker 27.5.1, AWS CLI 2.44.8, Node 22.23.5, image backend 1.2.1. Backend và thư mục thử đã xóa sau khi chạy.

| Bước | Thời gian |
|---|---|
| `create-next-app` | 8,7 giây |
| `aws amplifygen3 local init --type fullstack` | 28,5 giây |
| `aws amplifygen3 local run`, từ lúc gọi tới khi app sẵn sàng, gồm tải image | dưới 30 giây (cả lệnh đo mất 29,6 giây) |

[spike.py](spike.py) tạo hai người dùng (hai quán) rồi gọi Data API ở năm trạng thái phân quyền ([spike.log](spike.log)):

| Trạng thái | Quán A đọc | Ghi |
|---|---|---|
| Chưa `grant` | `403`, mã `42501` | |
| Có `grant`, chưa có policy | `200 []` | `INSERT` trả `409 WRITE_CONFLICT` |
| Policy `to authenticated using (true)` | `200`, thấy cả đơn quán B | `201` |
| Có policy `UPDATE`, thiếu policy `SELECT` | | `UPDATE` trả `200 []`, không sửa dòng nào |
| Đúng | `200`, chỉ đơn của mình | A sửa được đơn mình; B sửa đơn của A thì nhận `200 []` |

[local-run.log](local-run.log): các dòng đầu của `local run`, có `"revocation_checked": false` vì máy không có credentials.
