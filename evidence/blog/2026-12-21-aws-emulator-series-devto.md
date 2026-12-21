# Blog — series AWS Emulator, 3 bài (DEV.to)

Ba bài thực hành AWS Emulator đã đăng công khai trên DEV.to ngày 2026-12-21, cùng series "AWS Emulator hands-on". Code chạy được nằm ở repo public [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), và CI của repo đã chạy xanh trên GitHub Actions.

| # | Tiêu đề | Link công khai | DEV.to id | published_at | Tags |
|---|---|---|---|---|---|
| 1 | AWS Emulator on my Mac: 49 s to build, 80.1% fidelity, and all state lost on stop | [dev.to](https://dev.to/vovanduc/aws-emulator-on-my-mac-49-s-to-build-801-fidelity-and-all-state-lost-on-stop-5f3p) | `5323996` | `2026-12-21T04:20:14Z` | aws, devops, testing, docker |
| 2 | A serverless Orders API in 8 seconds, no AWS account: Lambda, HTTP API and DynamoDB on AWS Emulator | [dev.to](https://dev.to/vovanduc/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator-5cj1) | `5323997` | `2026-12-21T04:20:24Z` | aws, serverless, python, testing |
| 3 | Three permission mistakes that pass the first call on AWS Emulator: an event-driven Orders app with EventBridge, Step Functions and SNS | [dev.to](https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4) | `5323998` | `2026-12-21T04:20:25Z` | aws, serverless, eventdriven, python |

## Kiểm chứng lúc đăng
- Đăng bằng Articles API: tạo nháp `published: false`, anh Đức xem preview và duyệt, sau đó `PUT published: true` theo thứ tự 1, 2, 3. `GET /api/articles/me/unpublished` xác nhận cả ba là `published: False` trước khi duyệt.
- Truy cập không đăng nhập, mỗi URL trả HTTP 200 và trang có khung series "AWS Emulator hands-on".
- `body_html` của mỗi bài có 2 khối `data-lang="mermaid"` và có link tới clip GIF. Bài 1 có 1 clip, bài 2 có 1 clip, bài 3 có 2 clip; các clip nằm ở `docs/media/` của repo lab.
- Bài 2 link về bài 1, và bài 3 link về bài 2 (đã kiểm trong `body_html`).
- CI repo lab: [run 50724394324](https://github.com/vovanduc/aws-emulator-labs/actions/runs/50724394324) xanh, job `labs` chạy 2m12s, cài AWS Emulator 1.0.1344 bản amd64. Lab 02 cho `10 passed in 0.57s`, lab 03 cho `6 passed in 8.13s`.

## Cách làm ra (để kiểm lại)
- Mọi số liệu và lỗi trong bài lấy từ log chạy thật ngày 2026-12-21, lưu ở [evidence/aws-emulator/2026-12-21/](../aws-emulator/2026-12-21/). Bài không nhắc tên các file log này.
- Mỗi bài qua một lượt soát dữ kiện độc lập. Reviewer là model khác họ với người viết, và đã chạy lại lab trên emulator mới.
- Mỗi bài qua một lượt sửa giọng văn theo [knowledge/gotchas/ai-voice.md](../../knowledge/gotchas/ai-voice.md). Bản EN qua `checks/ai_tells.py`, bản VI không còn cờ P0 của `vi_scan.py`.
- Spec: [docs/specs/2026-12-21-aws-emulator-series-design.md](../../docs/specs/2026-12-21-aws-emulator-series-design.md). Plan: [docs/plans/2026-12-21-aws-emulator-series.md](../../docs/plans/2026-12-21-aws-emulator-series.md).

## Tác động
Mới đăng. Số liệu views, reactions và comments sẽ ghi theo lịch tuần trong [devto-stats.csv](devto-stats.csv).

## Phục vụ
AWS Community Builders: link công khai, có code và sơ đồ kiến trúc. Hạng mục nộp vẫn là AI Engineering. Series này chứng minh phần serverless và cloud-native, chưa có phần AI.

## Nguồn
[bài 1 EN](../../content/drafts/2026-12-21-aws-emulator-bai-1-en.md) · [bài 2 EN](../../content/drafts/2026-12-21-aws-emulator-bai-2-en.md) · [bài 3 EN](../../content/drafts/2026-12-21-aws-emulator-bai-3-en.md) · bản VI cùng thư mục, chưa đăng.
