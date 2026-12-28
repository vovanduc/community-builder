---
title: "Mình gài 10 lỗi phân quyền vào một app Amplify. Linter chỉ thấy 3"
date: 2026-12-28
topic: Serverless × AWS, lỗi row level security trong Amplify Gen 3 và lớp kiểm nào bắt được
status: draft
serves: [aws-cb]
source_en: ""
series: "Làm theo một hackathon mình không được thi, phần 3"
tags: [aws, amplify, postgresql, security]
code: https://github.com/vovanduc/amplify-kitchen-screen/tree/part-3
---

# Mình gài 10 lỗi phân quyền vào một app Amplify. Linter chỉ thấy 3

Màn hình bếp của mình phục vụ nhiều quán trên cùng một database, chạy trên AWS Amplify bản mới. Thứ ngăn các quán với nhau chỉ là vài dòng SQL: grant và row level security của Postgres. Sai một dòng là quán A đọc được đơn quán B, trong khi trang web vẫn trông bình thường với cả hai.

Vì vậy mình cố tình làm hỏng nó, mười lần, trên máy Mac. Sau mỗi lỗi mình chạy ba lớp kiểm và ghi lại lớp nào phát hiện. Bạn làm lại được toàn bộ mà không cần tài khoản AWS. Chỉ cần Docker, Node từ 22.12 và AWS CLI từ 2.43.0.

```bash
git clone --branch part-3 https://github.com/vovanduc/amplify-kitchen-screen
cd amplify-kitchen-screen && npm install
aws amplifygen3 local run        # để nó chạy
npm run mistakes                 # cùng thư mục, terminal thứ hai, khoảng một phút
```

## Ba lớp kiểm

**Linter** là `aws amplifygen3 local db lint`, nằm trong bộ lệnh Amplify của AWS CLI. Nó đọc schema và không gửi request nào.

**Hai quán** là bài test mình có sẵn. Quán A thêm một đơn, rồi quán B thử đọc, thử đánh dấu xong, và các việc tương tự.

**Quán mới** là phần mình viết thêm. Nó đăng ký một quán chưa làm gì cả, hỏi database xem API đang mở những bảng, view và function nào, rồi gọi từng cái. Tất cả phải trả về rỗng.

```mermaid
flowchart LR
    M[Gài một lỗi] --> L[Linter đọc schema]
    M --> T[Quán A và B dùng API]
    M --> N[Quán mới gọi mọi thứ API mở ra]
    L --> R[Ai phát hiện?]
    T --> R
    N --> R
    R --> U[Gỡ lỗi, sang lỗi kế tiếp]
```

## Kết quả

| Lỗi | Linter | Hai quán | Quán mới |
|---|---|---|---|
| 1. Tắt row level security | có | có | có |
| 2. Policy đọc `using (true)` | không | có | có |
| 3. Policy đọc chỉ hỏi "đã đăng nhập chưa?" | không | có | có |
| 4. Policy sửa không kiểm chủ mới | có | không | không |
| 5. View chạy bằng quyền của chủ view | có | không | có |
| 6. Function `SECURITY DEFINER` | không | không | có |
| 7. Số đơn dùng chung cho mọi quán | không | không | không |
| 8. Tên phiếu `unique` xuyên các quán | không | không | không |
| 9. Thiếu policy đọc | không | có | không |
| 10. Thiếu grant đọc | không | có | có |
| **Phát hiện** | **3** | **5** | **6** |

Tám lỗi đầu cho quán này thấy, đoán ra hoặc đụng vào thứ của quán khác. Hai lỗi cuối chỉ làm hỏng app: lỗi 9 trả về danh sách rỗng, lỗi 10 báo lỗi.

Mình bật linter lên mức chi tiết nhất, `--level info`, thì vẫn là 3 lỗi đó. Nếu bạn chạy từ repo, cột giữa sẽ ra 8, vì repo đã có sẵn hai bài test mình thêm về sau. Lệnh `git show part-2:scripts/check.mjs > scripts/check.mjs` đưa bài test cũ trở lại.

Mình không coi đó là linter dở. `using (true)` rất đúng với một thực đơn công khai, và công cụ chỉ nhìn schema thì không thể biết đơn hàng là riêng tư. Nó vẫn tìm ra thứ mà test của mình bỏ sót. Lỗi số 4 là một ví dụ.

## Lỗi trốn được cả bài test cẩn thận

Policy sửa có hai nửa. `USING` chọn những dòng bạn được sửa, còn `WITH CHECK` quy định dòng đó sau khi sửa phải ra sao. Mình đặt nửa sau thành `true` và cho client ghi `owner_id`. Như vậy quán A phải đẩy được đơn sang màn hình quán B.

Mình thử, và Postgres từ chối:

```text
A moves its order to B, filtered by id: 409 WRITE_CONFLICT
   B's screen: []
```

Suýt nữa mình viết rằng lỗi này vô hại. Rồi mình bỏ bộ lọc và không yêu cầu trả dòng về nữa (`npm run give-away` in ra cả hai):

```text
A moves its order to B, no filter, nothing returned: 204 no error
   B's screen: [{"item":"100 pizzas"}]
```

[Tài liệu Postgres](https://www.postgresql.org/docs/current/sql-createpolicy.html) có giải thích. Khi lệnh `UPDATE` phải đọc bảng, để lọc theo cột hoặc để trả dòng về, thì policy đọc cũng được áp dụng, kể cả với phiên bản mới của dòng. Đơn giờ thuộc về B nên không qua được policy đọc của A. Request thứ hai của mình không đọc gì, nên chỉ còn lại policy sửa đang hỏng.

```mermaid
flowchart TD
    U[A đổi owner_id thành B] --> Q{Lệnh sửa có đọc bảng không?}
    Q -->|Có: lọc hoặc trả dòng về| S[Policy đọc kiểm cả dòng mới] --> X[Bị từ chối]
    Q -->|Không| W[Chỉ policy sửa áp dụng] --> P[100 pizzas trên màn hình B]
```

Bài test bình thường nào cũng lọc theo id. Bài của mình cũng sẽ như vậy, và nó sẽ báo đạt.

## Hai lỗi không lớp nào thấy

Lỗi số 7 là số đơn đếm chung cho cả bảng. Quán B gửi năm đơn xen giữa hai đơn của quán A, và số của A nhảy từ 49 lên 55. Lần thêm đơn bị lỗi cũng có thể tốn một số, nên đây là con số ước lượng, nhưng ước lượng khá sát. Lỗi số 8 là tên phiếu bắt buộc không trùng. Quán B thử một tên và nhận `409`, tức là có quán khác đang dùng tên đó.

Cả hai lỗi đều không lộ dòng nào, nên không lớp kiểm nào kêu. Mình không có cách phát hiện nào thông minh cho loại này. Thứ mình thêm vào khá thô: một bài test liệt kê các cột của đơn và báo hỏng khi có cột mới, để mình buộc phải dừng lại hỏi cột đó nói gì với các quán khác.

Có bài test đó, cộng thêm bản không bộ lọc của bài test chuyển chủ, thì lỗi nào trong mười lỗi cũng có ít nhất một lớp bắt được. Bộ kiểm này vẫn chưa đủ. Nó chỉ phủ mười lỗi mà mình nghĩ ra.

## Mình sẽ chép gì sang app khác

Trước hết là bài test quán mới. Khoảng 40 dòng, và chỉ hai dòng biết về app của mình: bảng nào phải đọc được, và cách thêm một đơn. Nó bắt được năm trong tám lỗi đầu. View và function người khác thêm sau này cũng được phủ luôn. Riêng function có tham số thì phải viết test riêng, vì bài test này chỉ gọi những cái không cần tham số.

Linter thì vẫn nên giữ. Chỉ một lệnh, và đó là lớp duy nhất thấy lỗ hổng chuyển chủ trước khi mình biết phải tìm ở đâu.

Mọi thứ ở đây chạy trên máy, với AWS CLI 2.44.8. Mình chưa làm lại trên backend đã deploy.
