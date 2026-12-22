# Content Engine

Nơi soạn & lưu bài viết. Mỗi nội dung đi qua 3 lớp: **blog → repo demo → talk/clip**. Sau khi xuất bản, ghi link vào `../evidence/`.

## Pipeline

| Trạng thái | Ý nghĩa |
|---|---|
| `idea` | Ý tưởng, chưa viết |
| `draft` | Đang nháp |
| `published` | Đã xuất bản (đã có link trong evidence) |

## Danh sách bài

| Ngày | Tiêu đề | Chủ đề | Trạng thái | Link |
|---|---|---|---|---|
| 2026-10-06 | **Bài #1** — Teardown Cloudflare Drop + dựng clone open-source (lõi portable, chạy local) | Serverless × Product teardown | published | [DEV.to](https://dev.to/vovanduc/instant-static-staging-without-an-account-tearing-down-cloudflare-drop-and-building-stage-drop-46ep) · VI [Viblo](https://viblo.asia/p/staging-web-tinh-tuc-thi-khong-can-tai-khoan-mo-xe-cloudflare-drop-va-tu-dung-stage-drop-OXLA0xmwJGr) · nguồn [EN](drafts/2026-09-23-stage-drop-bai-1-en.md) / [VI](drafts/2026-09-23-stage-drop-bai-1-vi.md) · **X** [Article](https://x.com/leebin89/article/2113839004202520780) ([gói](x/2026-10-24-stage-drop-part-1/posts.md)) |
| 2026-12-07 | **Bài #2** — Lab Workers: cùng vòng staging trên R2 + KV, mount `/stage-drop` | Serverless × Cloudflare | draft | nguồn [EN](drafts/2026-12-07-stage-drop-bai-2-en.md) / [VI](drafts/2026-12-07-stage-drop-bai-2-vi.md) — chưa publish |
| 2026-12-21 | **AWS Emulator 1/3** — cài bằng Docker và gói Linux, trỏ CLI/SDK, số đo và chỗ khác AWS thật | AWS × Local dev | published | [DEV.to](https://dev.to/vovanduc/aws-emulator-on-my-mac-49-s-to-build-801-fidelity-and-all-state-lost-on-stop-5f3p) · nguồn [EN](drafts/2026-12-21-aws-emulator-bai-1-en.md) / [VI](drafts/2026-12-21-aws-emulator-bai-1-vi.md) · VI [Viblo](https://viblo.asia/p/aws-emulator-tren-mac-cua-minh-build-49-giay-dat-801-fidelity-dung-la-mat-het-state-QyJKzn3Q4Me) · **X** [Article](https://x.com/leebin89/article/2134897110504100301) ([gói](x/2026-12-21-aws-emulator/part-1/posts.md)) |
| 2026-12-21 | **AWS Emulator 2/3** — Orders API serverless: Lambda, HTTP API, DynamoDB | Serverless × AWS | published | [DEV.to](https://dev.to/vovanduc/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator-5cj1) · nguồn [EN](drafts/2026-12-21-aws-emulator-bai-2-en.md) / [VI](drafts/2026-12-21-aws-emulator-bai-2-vi.md) · VI [Viblo](https://viblo.asia/p/orders-api-serverless-trong-8-giay-khong-can-tai-khoan-aws-lambda-http-api-va-dynamodb-tren-aws-emulator-ZoJjea7Z4Y7) · **X** [Article](https://x.com/leebin89/article/2134909376527995111) ([gói](x/2026-12-21-aws-emulator/part-2/posts.md)) |
| 2026-12-21 | **AWS Emulator 3/3** — Orders event-driven: EventBridge, SQS + Pipes, Step Functions, SNS; ba lỗi permission | Serverless × AWS | published | [DEV.to](https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4) · nguồn [EN](drafts/2026-12-21-aws-emulator-bai-3-en.md) / [VI](drafts/2026-12-21-aws-emulator-bai-3-vi.md) · VI [Viblo](https://viblo.asia/p/ba-loi-permission-van-qua-duoc-lenh-dau-tien-tren-aws-emulator-app-orders-event-driven-voi-eventbridge-step-functions-va-sns-gjLN07bj432) · **X** [Article](https://x.com/leebin89/article/2134911266204643653) ([gói](x/2026-12-21-aws-emulator/part-3/posts.md)) |
| 2026-12-21 | **AWS Emulator 4** — semantic search: S3 Vectors + embedding chạy local, Bedrock embeddings trả 424 | AI Engineering × AWS | published | [DEV.to](https://dev.to/vovanduc/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-4ph8) · nguồn [EN](drafts/2026-12-21-aws-emulator-bai-4-en.md) / [VI](drafts/2026-12-21-aws-emulator-bai-4-vi.md) · VI [Viblo](https://viblo.asia/p/semantic-search-13-ms-khong-can-tai-khoan-aws-s3-vectors-tren-aws-emulator-va-thu-duy-nhat-no-khong-gia-duoc-la-bedrock-embeddings-kY4gDanqJAe) · **X** [Article](https://x.com/leebin89/article/2134912242923774269) ([gói](x/2026-12-21-aws-emulator/part-4/posts.md)) |
| 2026-12-22 | **AWS Emulator 5** — flycam giả lập qua geofence demo: IoT Core, Amazon Location, EventBridge, Lambda | Serverless × AWS | published (DEV.to) | [DEV.to](https://dev.to/vovanduc/123-drone-positions-in-9-stored-iot-core-and-location-geofences-on-aws-emulator-and-the-iot-3k6k) · nguồn [EN](drafts/2026-12-21-aws-emulator-bai-5-en.md) / [VI](drafts/2026-12-21-aws-emulator-bai-5-vi.md) · [Viblo](viblo/2026-12-21-aws-emulator-bai-5.md) · [gói X](x/2026-12-21-aws-emulator/part-5/posts.md) |
| 2026-12-22 | **AWS Emulator 6** — cập nhật policy cho 5 robot: Device Shadow, IoT Jobs có ngưỡng abort, S3 | AWS IoT × AWS Emulator | published (DEV.to) | [DEV.to](https://dev.to/vovanduc/a-job-abort-cancels-only-the-robot-that-hadnt-started-an-ota-rollout-to-5-robots-with-iot-jobs-on-6g0) · nguồn [EN](drafts/2026-12-21-aws-emulator-bai-6-en.md) / [VI](drafts/2026-12-21-aws-emulator-bai-6-vi.md) · [Viblo](viblo/2026-12-21-aws-emulator-bai-6.md) · [gói X](x/2026-12-21-aws-emulator/part-6/posts.md) |
| 2026-12-22 | **AWS Emulator 7** — đường ống sự kiện có bằng chứng: Kinesis, Lambda, DynamoDB, S3 Object Lock, Step Functions chờ người duyệt | Serverless × AWS | published (DEV.to) | [DEV.to](https://dev.to/vovanduc/one-event-from-61-kinesis-records-still-one-after-two-replays-a-pipeline-with-locked-evidence-and-4c2a) · nguồn [EN](drafts/2026-12-21-aws-emulator-bai-7-en.md) / [VI](drafts/2026-12-21-aws-emulator-bai-7-vi.md) · [Viblo](viblo/2026-12-21-aws-emulator-bai-7.md) · [gói X](x/2026-12-21-aws-emulator/part-7/posts.md) |
| 2026-08 | **Bài #3** — Deploy clone lên AWS serverless (S3+CloudFront+Lambda+DynamoDB TTL) + so sánh chi phí/độ trễ/DX với Cloudflare | Serverless × AWS | idea | — |
| 2026-09 | **Bài #4** — Agent-first by design: llms.txt + API + MCP server để AI agent tự deploy site lên clone | AI Engineering × AX | idea | — |
| backlog | AI Event Triage — pipeline event → Bedrock phân loại → cảnh báo (structured output, DLQ, cost/latency) | AI Engineering × Serverless | idea | — |
| **2026-08 (quick-win, user chốt làm)** | Deploy AI API lên Lambda với Self-Managed S3 Code Storage (REFERENCE mode): benchmark COPY vs REFERENCE, chaos test `Inactive`, auto-rollback bằng Version ID — nguồn: [intake](intake/2026-07-28-lambda-self-managed-s3.md) | Serverless × AI Engineering × Ops | idea | — |
| **backlog (user chốt theo 2026-08-04)** | Agent sandbox: isolate-first (`@cloudflare/computer`) vs container-per-agent — benchmark + so sánh CF vs AWS Bedrock AgentCore vs E2B, đâm giới hạn just-bash — nguồn: [intake](intake/2026-08-04-cloudflare-computer.md) | AI Engineering × Serverless × Cloudflare | idea | — |
| | | | | |

> Tạo bài mới: copy `_template.md` thành `YYYY-MM-DD-tieu-de.md`. Drafts EN dài: `content/drafts/`.  
> Publish rules: [docs/plans/publish-checklist.md](../docs/plans/publish-checklist.md).
