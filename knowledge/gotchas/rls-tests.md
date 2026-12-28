---
type: gotcha
title: Bài test phân quyền báo đạt trong khi dữ liệu vẫn hở
description: Bốn điều rút từ lần gài 10 lỗi row level security vào app Amplify Gen 3 chạy trên máy.
tags: [gotcha, postgresql, row-level-security, amplify, testing]
timestamp: 2026-12-28T00:00:00Z
when: viết hoặc soát phân quyền theo quán/khách hàng trên Postgres (Amplify Gen 3, PostgREST), hoặc viết bài về chủ đề này
---
- **Test `UPDATE` phải có bản không lọc và không trả dòng về.** Có bộ lọc theo cột hoặc `RETURNING` thì Postgres áp thêm luật `SELECT` lên cả dòng mới, nên che mất luật `UPDATE` hỏng: cùng một lỗi, có lọc ra `409`, bỏ cả hai thì `204` và đơn sang quán khác. Nguồn: [CREATE POLICY](https://www.postgresql.org/docs/current/sql-createpolicy.html).
- **`db lint` của Amplify chỉ đọc schema.** Nó bắt 3 trong 10 lỗi (AWS CLI 2.44.8), không báo `using (true)` trên luật đọc. Cần thêm một tài khoản mới gọi mọi bảng, view, function mà API mở ra và phải thấy rỗng.
- **Bộ đếm chung và `unique` xuyên khách hàng** làm lộ thông tin mà không lộ dòng nào. Khoảng trống của bộ đếm chỉ là ước lượng, vì lần thêm bị lỗi cũng tốn một số.
- **Khi đếm "test bắt được lỗi", tách lỗi hạ tầng ra.** Lỗi đăng ký viết bằng `assert` từng làm backend chết bị tính là bắt được.

Bằng chứng: [mistakes](../../evidence/amplify-gen3/2026-12-28/mistakes/README.md).
