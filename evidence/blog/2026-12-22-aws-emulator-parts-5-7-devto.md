# Blog — series AWS Emulator, phần 5–7 (DEV.to)

Phần 5, 6 và 7 của series AWS Emulator đã đăng công khai trên DEV.to sáng 2026-12-22, vào series "AWS Emulator hands-on" (nay 7 phần). Code chạy được nằm ở thư mục `05-`, `06-`, `07-` của repo public [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs).

| # | Tiêu đề | Link công khai | DEV.to id | published_at | Tags |
|---|---|---|---|---|---|
| 5 | 123 drone positions in, 9 stored: IoT Core and Location geofences on AWS Emulator, and the IoT action that does nothing | [dev.to](https://dev.to/vovanduc/123-drone-positions-in-9-stored-iot-core-and-location-geofences-on-aws-emulator-and-the-iot-3k6k) | `5333612` | `2026-12-22T02:18:25Z` | aws, iot, serverless, python |
| 6 | A job abort cancels only the robot that hadn't started: an OTA rollout to 5 robots with IoT Jobs on AWS Emulator, and four places it differs from the docs | [dev.to](https://dev.to/vovanduc/a-job-abort-cancels-only-the-robot-that-hadnt-started-an-ota-rollout-to-5-robots-with-iot-jobs-on-6g0) | `5333613` | `2026-12-22T02:18:29Z` | aws, iot, devops, python |
| 7 | One event from 61 Kinesis records, still one after two replays: a pipeline with locked evidence and human review on AWS Emulator | [dev.to](https://dev.to/vovanduc/one-event-from-61-kinesis-records-still-one-after-two-replays-a-pipeline-with-locked-evidence-and-4c2a) | `5333614` | `2026-12-22T02:18:36Z` | aws, serverless, python, devops |

## Kiểm chứng lúc đăng
- Đăng bằng Articles API. Ba nháp được tạo với `published: false`, anh Đức duyệt, sau đó `PUT published: true` theo thứ tự 5, 6, 7.
- Trước khi đăng: 47 link trong bài EN, VI, Viblo và gói X đều trả HTTP 200. Bản EN qua `checks/ai_tells.py`. Bản VI và Viblo không có cờ P0 của `vi_scan.py` (repo `cuongducle/viet-humanize`).
- Sau khi đăng, truy cập không đăng nhập: mỗi URL trả HTTP 200, trang có khung "AWS Emulator hands-on (7 Part Series)", và có đủ khối `data-lang="mermaid"` (2, 2 và 3).
- Mỗi bài có 1 clip GIF. DEV.to chép GIF phần 5 sang kho ảnh của nó (`dev-to-uploads.s3.us-east-2.amazonaws.com/.../gzi5fxn7fy41qhrxcg1t.gif`, HTTP 200, `image/gif`), nên trang không còn tên file gốc. GIF phần 6 và 7 vẫn trỏ về repo lab.
- Clip terminal quay từ một lần chạy khác lần trích trong bài. Số đếm và trạng thái khớp, còn thời gian, timestamp, tên job và mã sự kiện khác. Chú thích dưới mỗi clip ghi rõ điều này.

## Cách làm ra (để kiểm lại)
- Số liệu lấy từ log chạy thật ngày 2026-12-21 ở [evidence/aws-emulator/2026-12-21/](../aws-emulator/2026-12-21/) (`lab-05/`, `lab-06/`, `lab-07/`).
- Reviewer GPT-6.1 Sol đã soát cả ba bài và chạy lại lab 07 (`9 passed`).
- Spec: [docs/specs/2026-12-21-aws-emulator-labs-5-7-design.md](../../docs/specs/2026-12-21-aws-emulator-labs-5-7-design.md). Plan: [docs/plans/2026-12-21-aws-emulator-labs-5-7.md](../../docs/plans/2026-12-21-aws-emulator-labs-5-7.md).

## Còn lại
Viblo (bản VI đã có link DEV.to ở cuối bài) và gói X theo lịch trong `content/x/2026-12-21-aws-emulator/part-{5,6,7}/posts.md`. Link Viblo trong posts.md điền sau khi đăng Viblo.

## Nguồn
[bài 5 EN](../../content/drafts/2026-12-21-aws-emulator-bai-5-en.md) · [bài 6 EN](../../content/drafts/2026-12-21-aws-emulator-bai-6-en.md) · [bài 7 EN](../../content/drafts/2026-12-21-aws-emulator-bai-7-en.md)
