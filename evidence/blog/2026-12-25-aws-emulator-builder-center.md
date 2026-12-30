# Blog — series AWS Emulator trên AWS Builder Center

Ngày 2026-12-25, anh Đức yêu cầu đăng series lên AWS Builder Center ("đăng bài lên builder center luôn"). Tài khoản: "Duc Vo", hồ sơ `@duc`. Mỗi bài có Canonical URL trỏ về bản DEV.to, nằm trong series "AWS Emulator hands-on", và cuối bài có mục "This post on other sites" liệt kê bản DEV.to, Viblo và X Article.

| Phần | Builder Center |
|---|---|
| 1 | [AWS Emulator on my Mac](https://builder.aws.com/content/3NxHlhlvV8YhXcAYJ3SuacskhQb/aws-emulator-on-my-mac-49-s-to-build-801percent-fidelity-and-all-state-lost-on-stop) |
| 2 | [A serverless Orders API in 8 seconds](https://builder.aws.com/content/3NxKf5zpzaMq4gb5UnJp9Yi8ZnR/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator) |
| 3 | [Three permission mistakes](https://builder.aws.com/content/3NxKtuLdqpuyyWFsdJ7Isf2E8lV/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-eventbridge-step-functions-and-sns) |
| 4 | [Semantic search in 13 ms](https://builder.aws.com/content/3NxL76cZHXy16sVWrnMrgOFkmsz/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-cant-fake-bedrock-embeddings) |
| 5 | [123 drone positions in, 9 stored](https://builder.aws.com/content/3NxPDruxw0etAgFnZHqNqE14SQT/123-drone-positions-in-9-stored-iot-core-and-location-geofences-on-aws-emulator-and-the-iot-action-that-does-nothing) |
| 6 | [A job abort cancels only the robot that hadn't started](https://builder.aws.com/content/3NxT2QtL3m0leJSTPBP90V6LAyv/a-job-abort-cancels-only-the-robot-that-hadnt-started-an-ota-rollout-to-5-robots-with-iot-jobs-on-aws-emulator-and-four-places-it-differs-from-the-docs) |
| 7 | [One event from 61 Kinesis records](https://builder.aws.com/content/3NxTFHLpj9rr7IIsD3GIS0Crbhj/one-event-from-61-kinesis-records-still-one-after-two-replays-a-pipeline-with-locked-evidence-and-human-review-on-aws-emulator) |
| 8 | [6 good payments hit the dead-letter queue](https://builder.aws.com/content/3NxTT7cO9Fa3fGavFRtQ3b1dG0E/6-good-payments-hit-the-dead-letter-queue-without-running-once-sqs-batches-on-aws-emulator) |

Phần 1–4 đăng trước 14:29 (giờ Việt Nam), lúc gặp hộp thoại giới hạn tạo bài. Phần 5 lên khoảng 15:00. Phần 6–8 lên trong khoảng 15:21–15:37 (job kết thúc sau 1.549 giây kể từ 15:11). Script đăng tự chờ 10 phút mỗi lần gặp giới hạn.

## Kiểm chứng
- Nội dung lấy từ `body_markdown` của bài DEV.to (API `/api/articles/me/published`), bỏ front matter. Mỗi khối mermaid được thay bằng PNG tương ứng trong `aws-emulator-labs/docs/diagrams/`. Builder Center chỉ nhận ảnh tải lên qua nút "Insert image" và biến ảnh động thành ảnh tĩnh, nên mỗi GIF terminal được thay bằng khung cuối, kèm link tới GIF trên GitHub. Ảnh bìa là ảnh bìa X 5:2, đệm thành 1200×675.
- Trước mỗi lần đăng, trang Preview tải được đủ ảnh (`naturalWidth > 0`), gồm ảnh bìa cùng 3–4 ảnh trong bài. Phần 1 có 18 khối code, 4 bảng và 20 mục h2, khớp với bản DEV.to.
- Trang công khai của phần 1 trả HTTP 200 khi chưa đăng nhập, có `rel="canonical"` trỏ về bản DEV.to.
- Cả 8 phần: trong trình duyệt, trang bài có mục "This post on other sites" với đủ 3 link DEV.to, Viblo, X Article (kiểm bằng `a[href=...]`). Phần 5–8 còn được kiểm `link[rel=canonical]` trỏ đúng bản DEV.to. Phần 1–4 được thêm mục này bằng Edit sau khi đăng; phần 5–8 có sẵn lúc đăng.

## Tác động
Phần 1 có 4 bình luận ngắn trong vòng vài phút sau khi đăng ("Nice!!", "Good.", "Insightful", "Nice").

Đếm ngày 2026-12-27 trên trang công khai (`likesCount` và `commentsCount` trong HTML của từng bài), gồm cả [bài sandbox Bedrock](2026-12-26-aws-sandbox-bedrock-embeddings.md): tổng 125 like và 19 bình luận.

| Bài | Like | Bình luận |
|---|---|---|
| Phần 1 | 12 | 4 |
| Phần 2 | 11 | 1 |
| Phần 3 | 11 | 1 |
| Phần 4 | 17 | 3 |
| Phần 5 | 5 | 0 |
| Phần 6 | 11 | 1 |
| Phần 7 | 11 | 0 |
| Phần 8 | 31 | 6 |
| Sandbox Bedrock | 16 | 3 |

Phần lớn bình luận chỉ có một hai từ. Hai bình luận có nội dung kỹ thuật đều ở phần 8: Shaik Mohammad Azlan Ahmed (metric `Errors` im sau khi dùng partial batch response, nên cảnh báo trên DLQ) và Thiago Zaneti (partial batch response dễ bị bỏ sót).

### Số liệu 2026-12-28
Đo buổi sáng, trước khi đăng bài thứ 10 (CSV giữ lần đo cuối ngày nên cao hơn chút). Tổng 305 lượt xem, 125 like và 20 bình luận (19 của người khác, 1 là câu trả lời Ahmed). Lượt xem đọc bằng tài khoản tác giả, vì trang công khai không hiện. Số từng ngày nằm trong [engagement-stats.csv](engagement-stats.csv), nguyên văn bình luận nằm trong [engagement-comments.csv](engagement-comments.csv) (`platform` = `builder`).

| Bài | Xem | Like | Bình luận |
|---|---|---|---|
| Phần 1 | 55 | 12 | 4 |
| Phần 2 | 27 | 11 | 1 |
| Phần 3 | 30 | 11 | 1 |
| Phần 4 | 44 | 17 | 3 |
| Phần 5 | 15 | 5 | 0 |
| Phần 6 | 27 | 11 | 1 |
| Phần 7 | 22 | 11 | 0 |
| Phần 8 | 47 | 31 | 7 |
| Sandbox Bedrock | 38 | 16 | 3 |

Cả 19 bình luận của người khác đã được tài khoản "Duc Vo" like (kiểm qua API ngày 2026-12-28).

### Trả lời Ahmed (2026-12-28)
Tài khoản "Duc Vo" đã trả lời bình luận của Ahmed dưới [phần 8](https://builder.aws.com/content/3NxTT7cO9Fa3fGavFRtQ3b1dG0E/6-good-payments-hit-the-dead-letter-queue-without-running-once-sqs-batches-on-aws-emulator). Sau khi tải lại trang, câu trả lời nằm ngay dưới bình luận của anh ấy và tổng bình luận tăng từ 6 lên 7. Nội dung đã đăng:

> Good catch, and the post should have said it. Fixed mode catches the exception, so `Errors` never sees b-3. I'd page on the DLQ too.
>
> The metric filter: yes, but only as a warning. That log line prints once per attempt, so b-3 would count 3 times before it reaches the DLQ. It also needs my code to catch the error. A timeout never gets there. So the `Errors` alarm stays, for that case.
>
> There's also `FailedInvokeEventCount` on the event source mapping, which you turn on with `--metrics-config Metrics=EventCount`. The docs say that with partial batch responses on, it includes any event with a non-empty `BatchItemFailures`, and I can't tell from that wording whether it counts the failed messages or the whole batch. I haven't tried it. This lab has no alarms yet.
>
> Have you used it?

### Ahmed trả lời tiếp (2026-12-29)
API bình luận công khai của Builder Center trả về phản hồi `3O94aFQ6djONHBoJZB7jdWOxEqD` lúc 18:08:30 (giờ Việt Nam) dưới câu trả lời của Duc Vo. Nguyên văn:

> No, I haven't used it. I'd settle the counting question with one batch of ten where only b-3 fails, then check whether FailedInvokeEventCount moves by 1 or by 10 on that first attempt.

Đã chạy phép thử ngày 2026-12-30 trên emulator: metric không có datapoint nào, nên chưa biết là 1 hay 10 ([số đo và script](../aws-emulator/2026-12-30/failed-invoke-event-count/README.md)). Tài khoản "Duc Vo" đã trả lời cùng ngày (bình luận `3OAnZbTZoAlDZYJsBi83LdoGWqI`, đọc lại qua API công khai):

> Thanks, that was a clean test. I tried it on AWS Emulator 1.0.1344 with EventCount on: one invocation took all 10 messages, only b-3 failed, and no retries had run. CloudWatch showed InvokedEventCount = 10 and DeletedEventCount = 9, but returned no datapoint for FailedInvokeEventCount. That’s missing data, not zero. I still can’t say whether it’s 1 or 10 on AWS itself.

## Phục vụ
AWS Community Builders (hạng mục Serverless): bài nằm trên kênh chính chủ của AWS, gắn với hồ sơ Builder ID mà AWS xem khi xét đơn.
