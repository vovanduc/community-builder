---
title: "Postgres, đăng nhập và API trong chưa tới 20 giây, không cần tài khoản AWS: màn hình bếp trên Amplify Gen 3"
date: 2026-12-28
topic: Serverless × AWS, dựng màn hình đơn cho nhiều quán trên bộ chạy máy của Amplify Gen 3
status: published
serves: [aws-cb]
source_en: ""
series: "Làm theo một hackathon mình không được thi, phần 2"
tags: [aws, amplify, postgresql, nextjs]
code: https://github.com/vovanduc/amplify-kitchen-screen
---

# Postgres, đăng nhập và API trong chưa tới 20 giây, không cần tài khoản AWS: màn hình bếp trên Amplify Gen 3

Mình đang làm một màn hình bếp cho quán nhỏ trên AWS Amplify bản mới. Người đứng quầy nhập món, bếp thấy đơn và đánh dấu xong. Nhiều quán dùng chung app, và không quán nào được thấy đơn của quán khác. Mình bắt đầu nó để làm theo [một hackathon mình không được thi](https://viblo.asia/p/aws-mo-hackathon-amplify-100000-usd-minh-khong-duoc-thi-nen-minh-lam-theo-13VM9zqWVY7).

Bản này chạy trọn trên máy Mac của mình. Code nằm ở [vovanduc/amplify-kitchen-screen](https://github.com/vovanduc/amplify-kitchen-screen), và CI build cùng test app trên một máy GitHub không có credentials AWS.

[IMAGE: screen]

## Chạy thử trước đã

Bạn cần Docker hoặc Finch, Node từ 22.12, và AWS CLI từ 2.43.0, bản đầu tiên có lệnh `amplifygen3`.

```bash
git clone --branch part-2 https://github.com/vovanduc/amplify-kitchen-screen
cd amplify-kitchen-screen
npm install
aws amplifygen3 local run
```

Mở `http://localhost:3000` rồi thêm một quán. Trên máy CI chưa có sẵn image, `local run` mất 17 và 18 giây trong hai lần build, tính tới lúc dev server báo sẵn sàng. Trên Mac của mình, khi image đã có sẵn, là 10 giây.

## Từ thư mục trống cần những gì

Mình đo các lệnh đưa mình từ con số không tới một dự án chạy được:

| Lệnh | Thời gian trên Mac |
|---|---|
| `npx create-next-app@latest` | 7,2 giây |
| `aws amplifygen3 local init --type fullstack` | 19,1 giây |
| `aws amplifygen3 local migration create --description "create orders"` | 0,4 giây |
| `aws amplifygen3 local run` | 10,6 giây |

Phần còn lại là code: trang web 150 dòng, client 9 dòng, cấu hình Next.js 11 dòng và 24 dòng SQL.

```mermaid
flowchart LR
    P[page.tsx trong trình duyệt] --> G[Gateway trên máy :3001]
    subgraph Docker
    G --> S[Đăng nhập]
    G --> D[Data API]
    D --> R{Grant và row level security}
    R --> O[(orders)]
    end
```

Mình không viết API route nào, cũng không viết phần server đăng nhập. Trình duyệt nói chuyện với cả hai qua client của Amplify.

## Trang web không hề nhắc tới quán

Đây là câu truy vấn của danh sách trong bếp:

```ts
await backend()
  .from("orders").select("id, item, created_at").eq("status", "new").order("created_at").order("id");
```

Không có chỗ nào lọc theo quán, và mình cố ý như vậy. Bộ lọc đặt ở trình duyệt chỉ là lời đề nghị, vì ai cũng gọi thẳng API được mà bỏ nó đi. Luật thật nằm trong migration:

```sql
create policy "orders_select_own" on public.orders for select
  to authenticated using ((select auth.uid()) = owner_id);

grant select, insert (item), update (status) on public.orders to authenticated;
```

Policy chọn dòng. Dòng `grant` cuối chọn cột, và mình thích nó hơn mình nghĩ: client chỉ ghi được `item` và đổi `status`, ngoài ra không gì khác. Không ai gửi đơn dưới tên quán khác được, vì họ không có quyền ghi `owner_id`. Cột này tự lấy người đang đăng nhập.

```mermaid
sequenceDiagram
    participant A as Quán A
    participant API as Data API
    participant DB as Postgres
    A->>API: thêm món "pho"
    API->>DB: với quyền của A, owner_id tự là A
    DB-->>A: 201
    A->>API: thêm món "x", owner_id = B
    DB-->>API: 42501, không có quyền ghi owner_id
    API-->>A: từ chối
```

## Số đơn làm lộ chuyện

Bản đầu của mình đánh số đơn theo cách quen thuộc, `bigint generated always as identity`. Policy đúng, test nào cũng qua. Một reviewer chỉ vào cột id, nên mình thử với hai quán:

```text
A's order id: 8
(B files 7 orders)
A's next order id: 16
```

Quán A không thấy dòng nào của quán B. Nhưng nó vẫn đoán được có khoảng bảy đơn ở đâu đó xen giữa hai đơn của mình, vì cả bảng dùng chung một bộ đếm. (Lần thêm đơn bị lỗi cũng có thể tốn một số, nên đây là con số ước lượng.) Nếu trong khu chỉ có hai quán dùng app, đó chính là doanh số tối nay của quán bên cạnh.

Row level security giấu các dòng. Nó không giấu những gì id nói về các dòng đó. Sửa thì chỉ một dòng, `id uuid primary key default gen_random_uuid()`, và danh sách giờ xếp theo `created_at`.

## Một migration chạy xong mà không làm gì

Lần chạy đầu của mình in ra thế này, trông rất ổn:

```text
· Applied 1 pending migration
✓ Local backend is already running
```

Rồi mọi truy vấn đều lỗi `PGRST205`, "Could not find the table 'public.orders' in the schema cache".

`local migration create` tạo ra một file chỉ có comment. Mình chạy `local run` trước khi viết SQL vào đó, mà migration không có câu lệnh nào vẫn là migration hợp lệ. Nó được ghi nhận là đã chạy. Viết SQL vào sau cũng không cứu được:

```text
checksum_mismatch: Migration '20261228045957_create_orders.sql' was modified after being applied
```

Từ chối như vậy là đúng, vì migration đã chạy thì không được đổi. Trên laptop chỉ có dữ liệu thử thì chạy `aws amplifygen3 local destroy` rồi `local run` lại từ đầu. Có dữ liệu cần giữ thì trả file đã chạy về đúng nội dung cũ, rồi tạo bảng trong migration thứ hai. Tốt nhất là viết SQL xong rồi mới bật backend.

## Test bằng hai quán

`npm run check` đăng ký hai quán rồi thử những việc phải bị chặn. Tất cả đều qua, trên Mac của mình và trên CI, nơi có thêm một script bấm thử trang bằng Chrome:

```text
ok   A adds an order
ok   order ids don't count
ok   B can't see it
ok   B can't finish it
ok   a signed-out visitor is refused
ok   A can't file an order under B
ok   A can't rewrite an item after the fact
ok   a blank or oversized item is refused
ok   an unknown status is refused
ok   A still has the order, still new
ok   A finishes it
```

Bước "B can't finish it" đáng xem kỹ. Lệnh sửa của B không báo lỗi. Nó trả về danh sách rỗng, nên trang nào chỉ kiểm lỗi sẽ báo với B là đã xong. Trang của mình nhìn vào số dòng trả về.

## Stop không phải destroy

`aws amplifygen3 local stop` tắt container và giữ lại database. Mình tắt lúc bảng có sáu đơn, bật lại thì các đơn chưa xong vẫn trên màn hình, quán vẫn đang đăng nhập. `local destroy` thì xóa sạch. Nếu bạn từng dùng [AWS Emulator](https://viblo.asia/p/aws-emulator-tren-mac-cua-minh-build-49-giay-dat-801-fidelity-dung-la-mat-het-state-QyJKzn3Q4Me), tắt là mất hết, thì ở đây mặc định ngược lại.

## Còn thiếu gì

Bếp phải tự bấm Refresh. Người đang ướt tay sẽ không bấm, nên đây chưa phải màn hình bếp thật. Tài khoản mới cũng chưa phải xác nhận email, và mình chưa deploy gì, nên chưa nói được nó chạy trên AWS ra sao.

## Bài này trên các nền tảng khác

* [AWS Builder Center](https://builder.aws.com/content/3OAn1KVTwn1zSyxkldijOOLgIRg/postgres-sign-in-and-an-api-in-under-seconds-with-no-aws-account-a-kitchen-screen-on-amplify-gen): bản tiếng Anh, bản gốc
* [DEV.to](https://dev.to/vovanduc/postgres-sign-in-and-an-api-in-under-20-seconds-with-no-aws-account-a-kitchen-screen-on-amplify-1hg0): bản tiếng Anh
* [X Article](https://x.com/leebin89/article/2138091111243722929): bản tiếng Anh
