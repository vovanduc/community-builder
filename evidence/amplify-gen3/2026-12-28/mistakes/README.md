# Gài 10 lỗi phân quyền vào app màn hình bếp (2026-12-28)

`aws amplifygen3 local db lint` (AWS CLI 2.44.8, backend image 1.2.1) bắt 3 trong 10 lỗi. Bài test hai quán có từ bài 2 bắt 5, phép thử "quán mới không được thấy gì" bắt 6. Hai lỗi (bộ đếm chung, `unique` xuyên quán) lọt cả ba lớp cho tới khi thêm test mới. Code: [amplify-kitchen-screen, tag `part-3`](https://github.com/vovanduc/amplify-kitchen-screen/tree/part-3), CI [run 52241095458](https://github.com/vovanduc/amplify-kitchen-screen/actions/runs/52241095458).

| File | Nội dung |
|---|---|
| `01-first-run.log` | Ba lớp kiểm, với bài test của bài 2; lint ở mức mặc định `warning` |
| `02-what-the-app-sees.log` | App thấy gì ở lỗi 04 (có bộ lọc: bị chặn), 07, 08, 09 |
| `03-give-orders-away.log` | Lỗi 04: có bộ lọc hoặc có trả dòng về thì `409`; bỏ cả hai thì `204` và đơn sang màn hình quán B |
| `04-after-new-checks.log` | Sau khi thêm hai test: cả 10 lỗi có ít nhất một lớp bắt được |
| `05-lint-level-info.log` | Lint ở mức `info` vẫn bắt đúng 3 lỗi đó |

Nguồn cho lỗi 04: [PostgreSQL, CREATE POLICY](https://www.postgresql.org/docs/current/sql-createpolicy.html): khi `UPDATE` cần quyền `SELECT` (có `WHERE` hoặc `RETURNING`), luật `SELECT` cũng được áp dụng.

**Soát độc lập (2026-12-28):** một reviewer đối chiếu bài với log và code; một agent khác clone mới và chạy lại, ra cùng hai bảng (3/5/6 và 3/8/6) và cùng ba kết quả của lỗi 04. Lỗi họ tìm ra đã sửa: đoạn giải thích Postgres, suy luận số đơn từ khoảng trống bộ đếm, và `mistakes.mjs` từng tính cả backend chết là "bắt được" (đã thử lại lúc backend tắt: `check` và `newcomer` không còn bị tính). `01-first-run.log` và `04-after-new-checks.log` là lần chạy sau khi sửa phần tính trong `mistakes.mjs`; `02` và `05` là lần chạy trước đó.

**Chưa kiểm:** backend đã deploy lên AWS.
