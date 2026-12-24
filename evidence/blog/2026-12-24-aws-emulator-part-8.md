# Blog — series AWS Emulator, phần 8 (DEV.to, Viblo, X)

Phần 8 "6 good payments hit the dead-letter queue without running once: SQS batches on AWS Emulator" đã đăng ngày 2026-12-24 trên DEV.to, Viblo và X, sau khi anh Đức duyệt ("làm luôn đi").

| Kênh | Link công khai | ID | Đăng lúc (UTC) |
|---|---|---|---|
| DEV.to (EN) | [dev.to](https://dev.to/vovanduc/6-good-payments-hit-the-dead-letter-queue-without-running-once-sqs-batches-on-aws-emulator-3jho) | `5355064`, series "AWS Emulator hands-on" (`collection_id` 48777), tags `aws, serverless, python, testing` | 2026-12-24T07:41:17Z |
| Viblo (VI) | [viblo.asia](https://viblo.asia/p/6-thanh-toan-hop-le-roi-vao-dlq-ma-chua-chay-lan-nao-batch-sqs-tren-aws-emulator-Nj4vgjvvJ6r) | `Nj4vgjvvJ6r`, tags `aws, serverless, python, testing` | 2026-12-24T07:45:17Z |
| X Article (ghim) | [x.com](https://x.com/leebin89/article/2136006725434302539) | `2136006725434302539` | 2026-12-24 |

Chuỗi post trên X (mọi post của @leebin89):
- Post A, video 16:9: [2136007011821305866](https://x.com/leebin89/status/2136007011821305866); reply link: [2136007067794288887](https://x.com/leebin89/status/2136007067794288887).
- Post tiếng Việt quote Post A: [2136007170936410513](https://x.com/leebin89/status/2136007170936410513); reply link Viblo: [2136007223931527291](https://x.com/leebin89/status/2136007223931527291).
- Post B, video 9:16: [2136007334413635709](https://x.com/leebin89/status/2136007334413635709); reply link Article: [2136007461920514300](https://x.com/leebin89/status/2136007461920514300).
- Thread C (C1–C6): [2136007590333350389](https://x.com/leebin89/status/2136007590333350389), [2136007727126368760](https://x.com/leebin89/status/2136007727126368760), [2136007856373821842](https://x.com/leebin89/status/2136007856373821842), [2136007991308816385](https://x.com/leebin89/status/2136007991308816385), [2136008118043869496](https://x.com/leebin89/status/2136008118043869496), [2136008246779617514](https://x.com/leebin89/status/2136008246779617514).

## Kiểm chứng
- Trước khi đăng: lab ở repo public [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs) commit `84108f5`, thư mục `08-payment-webhook/`, CI run `51519940977` xanh. Bốn lần chạy trên emulator mới (1.0.1344) cho cùng bảng: naive cộng 3/9 điểm và 10 message vào DLQ, fixed 9/9 và 1; cuộc đua có điểm dừng: naive 20 điểm, fixed 10 (`20 passed in 242.32s` và `20 passed in 244.18s`). Reviewer GPT-6.1 Sol soát dữ kiện; ba điểm đã sửa. EN qua `checks/ai_tells.py`; VI `vi_scan.py` 2/100. 17 link HTTP 200. gitleaks: no leaks found.
- DEV.to: `PUT published: true`; trang công khai HTTP 200, có 2 khối mermaid và clip `08-payment-webhook.gif`.
- Viblo: đăng bằng cửa sổ Chromium của omp. Nội dung dán đúng 12.329 ký tự của file `content/viblo/2026-12-24-aws-emulator-bai-8.md`. `viblo.asia/api/p/Nj4vgjvvJ6r`: `status: public`, không có khối mermaid, 3 ảnh (2 sơ đồ PNG cùng GIF), có link về bản DEV.to; URL HTTP 200. Có câu mô tả chia sẻ.
- X Article: trước khi đăng, trình soạn có 1 video, 2 ảnh, 4 khối code, không còn `**`, không có link `@`, đúng 2 link (DEV.to, repo lab), ảnh bìa 5:2. `api.fxtwitter.com`: HTTP 200, đúng tiêu đề, 3 MEDIA và 4 MARKDOWN. Cờ `hasRawDomain` của `xFx` bật vì chữ `./deploy.sh`, nhưng trang bài không có link nào tới `deploy.sh` (X không tạo link khi tên file đứng sau `/`).
- Cả 13 post kiểm lại qua `api.fxtwitter.com/2/status`: HTTP 200, tác giả `leebin89`, reply nối đúng post cha, quote đúng Post A, video ở Post A và Post B, ảnh ở C2 và C4. Mọi post ≤ 280 ký tự có trọng số (`xLen`), vì gói Premium đã hết hạn.

## Tác động
Mới đăng. Theo dõi bằng `python3 evidence/blog/engagement-stats.py` (ghi vào `engagement-stats.csv`).

## Phục vụ
AWS Community Builders (hạng mục Serverless): bài thực hành có code public, sơ đồ và bằng chứng chạy thật.

## Nguồn
Log: [evidence/aws-emulator/2026-12-24/lab-08/](../aws-emulator/2026-12-24/lab-08/) · Spike: [evidence/aws-emulator/2026-12-24/spike/](../aws-emulator/2026-12-24/spike/README.md) · Nháp: [EN](../../content/drafts/2026-12-24-aws-emulator-bai-8-en.md), [VI](../../content/drafts/2026-12-24-aws-emulator-bai-8-vi.md) · Bản Viblo: [content/viblo/2026-12-24-aws-emulator-bai-8.md](../../content/viblo/2026-12-24-aws-emulator-bai-8.md) · Gói X: [content/x/2026-12-21-aws-emulator/part-8/](../../content/x/2026-12-21-aws-emulator/part-8/posts.md) · Spec: [docs/specs/2026-12-24-aws-emulator-lab-8-payment-webhook-design.md](../../docs/specs/2026-12-24-aws-emulator-lab-8-payment-webhook-design.md) · Plan: [docs/plans/2026-12-24-aws-emulator-lab-8-payment-webhook.md](../../docs/plans/2026-12-24-aws-emulator-lab-8-payment-webhook.md)

## Còn lại
AWS Builder Center: chưa đăng phần nào của series. Cần anh Đức đăng nhập (Builder ID); agent không gõ mật khẩu.
