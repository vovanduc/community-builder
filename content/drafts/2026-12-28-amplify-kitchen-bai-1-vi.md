---
title: "AWS mở hackathon Amplify 100.000 USD. Mình không được thi, nên mình làm theo"
date: 2026-12-28
topic: Serverless × AWS, giới thiệu hackathon Amplify Your Ideas và lần chạy đầu Amplify Gen 3 không cần tài khoản AWS
status: published
serves: [aws-cb]
source_en: "https://builder.aws.com/content/3O5RQ4t2A1Xs9nn8sFh05k8orQm/aws-has-a-dollar100000-amplify-hackathon-i-cant-enter-so-im-building-along"
series: "Làm theo một hackathon mình không được thi, phần 1"
tags: [aws, amplify, serverless, postgresql]
---

# AWS mở hackathon Amplify 100.000 USD. Mình không được thi, nên mình làm theo

AWS đang tổ chức [Amplify Your Ideas](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas), hạn nộp 23:59 ngày 15/01/2027 giờ PST. Bạn làm một web app trên AWS Amplify bản mới, đưa nó lên mạng rồi viết bài về nó. Có 10 dự án được giải. Hôm 28/12 mình xem thì trang ghi 5.921 người tham gia.

Mình không nằm trong số đó. Thể lệ loại người đang sống ở một số nước, và mình sống ở một nước như vậy. Vì thế series này không phải bài dự thi. Mình vẫn muốn học Amplify bản mới, mà danh sách yêu cầu của cuộc thi lại là một đề cương tốt hơn đa số tutorial, nên mình dùng luôn.

## Kiểm điều này trước khi viết dòng code nào

Mở [tab Rules](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas?tab=rules) và đọc mục "Eligibility" trước. Bạn phải từ 18 tuổi và có hồ sơ Builder Center. Nhân viên Amazon và người sống cùng nhà không được thi. Sau đó là danh sách nước, tính theo nơi bạn đang sống. AWS ghi rằng họ xác minh người vào chung kết và có thể loại cả sau khi đã công bố giải.

## Phải nộp những gì

- web app chạy thật trên Amplify, dùng gói miễn phí, có URL công khai
- bằng chứng đã cài và dùng skill Amplify trong AWS Agent Toolkit
- repo GitHub public có README và giấy phép được OSI công nhận
- video demo dưới 3 phút, để công khai trên YouTube, Vimeo, Facebook Video hoặc Youku. Trong video phải nhắc tới cuộc thi bằng lời, và phần mô tả phải mở đầu bằng `#AWSAmplifyCompetition`
- bài viết từ 500 từ trên Builder Center: vấn đề, khoảnh khắc "à ra vậy", một mẹo cho người khác, điều sẽ làm khác, chi phí chạy, và link tới app, repo, video
- một tag hạng mục, và app chưa từng công bố

Giấy phép, câu nhắc bằng lời và hashtag chỉ có trong thể lệ, phần tóm tắt ở trang đầu không ghi. Nếu lúc kiểm tra mà app không mở được thì bài không được chấm.

```mermaid
flowchart TD
    A[Nộp trước hạn 15/01] --> B{App chạy, đủ các phần?}
    B -->|Không| X[Không được chấm]
    B -->|Có| C[AI và người cùng chấm]
    C -->|Top 100| D[Chuyên gia AWS chọn 50 bài]
    D --> E[Một tuần sửa theo góp ý]
    E --> F[10 giải, mỗi hạng mục 2 giải]
```

Có bốn tiêu chí, mỗi tiêu chí 25%: độ mới, chất lượng làm, tính hữu ích và cách kể chuyện. Tức là kể chuyện qua bài viết và video được tính ngang với chất lượng làm app. Mỗi hạng mục có giải nhất 15.000 USD và giải nhì 5.000 USD, cả hai đều được thêm 5.000 USD credit AWS.

## Mình làm gì

Màn hình bếp cho quán ăn nhỏ. Người đứng quầy nhập món, bếp thấy đơn và đánh dấu xong. Nhiều quán dùng chung app, và không quán nào được thấy đơn của quán khác.

App nhỏ nhưng có hai chỗ khó. Màn hình phải luôn mới, trong khi tài liệu của Amplify ghi là [không có WebSocket hay realtime dựng sẵn](https://github.com/aws/agent-toolkit-for-aws/blob/main/plugins/aws-core/skills/aws-amplify/references/backend-available.md). Và chỉ một luật sai trong database là quán A xem được hôm nay quán B bán gì.

## Chạy thử backend mà không cần tài khoản AWS

Amplify bản mới có một bộ chạy trên máy: Postgres, đăng nhập và data API nằm trong một container Docker, kèm một hộp thư giả để thử email. Máy Mac của mình lúc đó không có credentials AWS nào.

```bash
npx create-next-app@latest app
cd app
aws amplifygen3 local init --type fullstack --app kitchen-screen
aws amplifygen3 local run
```

`local init` mất 28,5 giây, trong đó có cài gói npm. `local run` tải image, khởi động mọi thứ và dev server sẵn sàng trong chưa tới 30 giây. Bạn cần Docker hoặc Finch, Node và AWS CLI bản mới. Bản 2.42.6 của mình không biết lệnh `amplifygen3`, lên 2.44.8 thì có.

```mermaid
flowchart LR
    B[Trình duyệt, localhost:3000] --> G[Gateway, localhost:3001]
    subgraph Docker
    G --> S[Đăng nhập]
    G --> D[Data API]
    D --> P[(Postgres có row level security)]
    end
```

Deploy thì khác, bước đó cần tài khoản.

## Thứ đầu tiên mình làm hỏng

Mình tạo bảng `orders` và hai người dùng, mỗi người một quán, rồi gọi data API ở từng kiểu phân quyền sai.

| Migration có gì | Quán A đọc đơn |
|---|---|
| Chưa có `grant` | `403`, mã `42501`, kèm gợi ý ghi rõ thiếu quyền nào |
| Có `grant`, chưa có policy | `200` và `[]` |
| Policy `to authenticated using (true)` | `200`, và trong danh sách có đơn của quán B |
| Policy so `owner_id` với `auth.uid()` | `200`, chỉ có đơn của mình |

Dòng đầu là lỗi dễ chịu nhất, vì nó báo to và chỉ luôn cách sửa. Danh sách rỗng thì trông như một ngày vắng khách. Dòng thứ ba trông hoàn hảo khi demo với một người dùng, nên có thể tới lúc quán thứ hai đăng ký bạn mới biết.

Lệnh cập nhật cũng có kiểu im lặng riêng. Có policy `UPDATE` mà thiếu policy `SELECT` thì đánh dấu xong đơn của chính mình trả về `200` và `[]`. Không dòng nào được sửa, cũng không có lỗi.

Nếu bạn dự thi, hãy tạo người dùng thứ hai trước khi quay video. Khi cả hai tài khoản đều có đơn, chỉ một lần đọc là thấy chỗ lộ.

Mình mới chạy trên máy, chưa deploy, nên chưa nói được backend trên cloud cư xử ra sao.

## Nguồn

Ngày, giải thưởng và điều kiện lấy từ trang cuộc thi và thể lệ bản cập nhật 09/12, mình đọc ngày 28/12. Về lệnh thì bắt đầu từ [Deploy with AI coding agents](https://docs.aws.amazon.com/amplify/latest/userguide/deploy-with-ai-agents.html) và [trang giá](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html): gói Basic 0 USD một tháng, web vượt 1 triệu CDN request hoặc 100 GB trong tháng thì ngừng phục vụ tới chu kỳ sau, hoặc tới khi bạn nâng gói.

## Bài này trên các nền tảng khác

* [AWS Builder Center](https://builder.aws.com/content/3O5RQ4t2A1Xs9nn8sFh05k8orQm/aws-has-a-dollar100000-amplify-hackathon-i-cant-enter-so-im-building-along): bản tiếng Anh, bản gốc
* [DEV.to](https://dev.to/vovanduc/aws-has-a-100000-amplify-hackathon-i-cant-enter-so-im-building-along-4eao): bản tiếng Anh
* [X Article](https://x.com/leebin89/article/2137404915811246577): bản tiếng Anh
