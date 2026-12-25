# Blog — series AWS Emulator trên AWS Builder Center

Ngày 2026-12-25, anh Đức yêu cầu đăng series lên AWS Builder Center ("đăng bài lên builder center luôn"). Tài khoản: "Duc Vo", hồ sơ `@duc`. Mỗi bài có Canonical URL trỏ về bản DEV.to, nằm trong series "AWS Emulator hands-on", và cuối bài có mục "This post on other sites" liệt kê bản DEV.to, Viblo và X Article.

| Phần | Builder Center |
|---|---|
| 1 | [AWS Emulator on my Mac](https://builder.aws.com/content/3NxHlhlvV8YhXcAYJ3SuacskhQb/aws-emulator-on-my-mac-49-s-to-build-801percent-fidelity-and-all-state-lost-on-stop) |
| 2 | [A serverless Orders API in 8 seconds](https://builder.aws.com/content/3NxKf5zpzaMq4gb5UnJp9Yi8ZnR/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator) |
| 3 | [Three permission mistakes](https://builder.aws.com/content/3NxKtuLdqpuyyWFsdJ7Isf2E8lV/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-eventbridge-step-functions-and-sns) |
| 4 | [Semantic search in 13 ms](https://builder.aws.com/content/3NxL76cZHXy16sVWrnMrgOFkmsz/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-cant-fake-bedrock-embeddings) |
| 5 | [123 drone positions in, 9 stored](https://builder.aws.com/content/3NxPDruxw0etAgFnZHqNqE14SQT/123-drone-positions-in-9-stored-iot-core-and-location-geofences-on-aws-emulator-and-the-iot-action-that-does-nothing) |
| 6–8 | đang đăng; Builder Center giới hạn khoảng 4 bài mới mỗi giờ |

## Kiểm chứng
- Nội dung lấy từ `body_markdown` của bài DEV.to (API `/api/articles/me/published`), bỏ front matter. Mỗi khối mermaid được thay bằng PNG tương ứng trong `aws-emulator-labs/docs/diagrams/`. Builder Center chỉ nhận ảnh tải lên qua nút "Insert image" và biến ảnh động thành ảnh tĩnh, nên mỗi GIF terminal được thay bằng khung cuối, kèm link tới GIF trên GitHub. Ảnh bìa là ảnh bìa X 5:2, đệm thành 1200×675.
- Trước mỗi lần đăng, trang Preview tải được đủ ảnh (`naturalWidth > 0`), gồm ảnh bìa cùng 3–4 ảnh trong bài. Phần 1 có 18 khối code, 4 bảng và 20 mục h2, khớp với bản DEV.to.
- Trang công khai của phần 1 trả HTTP 200 khi chưa đăng nhập, có `rel="canonical"` trỏ về bản DEV.to.
- Phần 1–4: trong trình duyệt, trang bài có mục "This post on other sites" với đủ 3 link (kiểm bằng `a[href=...]`). Phần 5 có mục này ngay khi đăng.

## Tác động
Phần 1 có 4 bình luận ngắn trong vòng vài phút sau khi đăng ("Nice!!", "Good.", "Insightful", "Nice").

## Phục vụ
AWS Community Builders (hạng mục Serverless): bài nằm trên kênh chính chủ của AWS, gắn với hồ sơ Builder ID mà AWS xem khi xét đơn.
