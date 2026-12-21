# Series 3 bài AWS Emulator — plan

**Goal:** 3 bài EN (DEV.to) + 3 bản VI, mỗi bài có lab chạy được trong `vovanduc/aws-emulator-labs`.
**Spec:** [docs/specs/2026-12-21-aws-emulator-series-design.md](../specs/2026-12-21-aws-emulator-series-design.md)
**Cách chạy:** điều phối viên làm bước cài đặt; worker chạy song song, mỗi worker sở hữu thư mục riêng và emulator riêng; reviewer đối chiếu bài với log; anh Đức duyệt preview trước khi publish.

## Ràng buộc chung
- Repo lab: `~/Code/aws-emulator-labs` (git, nhánh `main`). Emulator: `emulator/start.sh PORT` (Docker, image `aws-emulator`, v1.0.1344) và `source emulator/env.sh PORT`.
- Cổng: bài 1 = 9297 (điều phối viên), bài 2 = 9400, bài 3 = 9340. Mỗi emulator có thêm 20 cổng kế tiếp cho endpoint tài nguyên, nên các cổng chính phải cách nhau hơn 20. Bản đầu của plan dùng 9310 cho bài 2, và Docker báo `Bind for 127.0.0.1:9310 failed: port is already allocated` vì 9310 nằm trong dải 9298–9317 của emulator 9297.
- Tiền: `total` tính phía server từ `qty * price`, lưu kiểu Decimal trong DynamoDB, không dùng float.
- Lambda: Python 3.12. Deploy: bash + AWS CLI (`deploy.sh`, `destroy.sh`). Test: pytest + boto3 + `urllib`/`requests` gọi endpoint thật của API Gateway. Python venv ở `.venv` gốc repo, deps ở `requirements-dev.txt`.
- Bằng chứng: log lệnh và output đặt ở `community-builder/evidence/aws-emulator/2026-12-21/`.
- Nháp bài: `community-builder/content/drafts/2026-12-21-aws-emulator-bai-{1,2,3}-{en,vi}.md`, frontmatter theo nháp bài 2 stage-drop, có mermaid, theo [publish-checklist](publish-checklist.md).

## Hợp đồng app Orders (bài 2 và 3 dùng chung)
- Bảng DynamoDB `orders`, khóa `orderId` (S). Item: `orderId`, `customer`, `items` (list `{sku, qty, price}`), `total` (Number), `status`, `createdAt` (ISO 8601 UTC).
- API (HTTP API, payload format 2.0, một Lambda `orders-api`): `POST /orders` → 201 + item, `status=PENDING`; `GET /orders` → 200 + list; `GET /orders/{orderId}` → 200 hoặc 404; body sai → 400 kèm `message`.
- Bài 3 thêm: `POST /orders` đẩy sự kiện `OrderPlaced` (source `orders.api`) lên bus `orders`; rule gọi state machine `order-workflow` (ReserveStock → ChargePayment → Choice → Confirm hoặc Reject); bước cuối đổi `status` thành `CONFIRMED`/`REJECTED` và publish lên SNS `order-events`; SNS fan-out ra SQS `order-email` và `order-analytics`. Lỗi thiếu quyền cố ý: thiếu queue policy cho SNS, và role của state machine không tin `states.amazonaws.com`.

## Task
1. **Cài đặt (điều phối viên) — xong 2026-12-21.** Docker build 49 giây, `.deb` trên Ubuntu có kiểm GPG, health `ok`, `sts` trả `000000000000`, Lambda python3.12/3.13 chạy. Log `01`–`03`.
2. **Lab bài 2 (worker A)** sở hữu `02-serverless-api/`. Xong khi: `./deploy.sh` trên emulator sạch tạo đủ tài nguyên; `curl` POST rồi GET trả đúng; pytest xanh, gồm ca 400 (body thiếu `items`) và 404 (id không có); `./destroy.sh` xóa sạch.
3. **Lab bài 3 (worker B)** sở hữu `03-event-driven/` và `.github/workflows/ci.yml`. Xong khi: một `POST /orders` dẫn tới `status=CONFIRMED` trong DynamoDB và 1 message trong mỗi hàng đợi SQS; đơn có tổng tiền vượt ngưỡng ra `REJECTED`; hai lỗi thiếu quyền tái hiện được bằng script rồi sửa được; pytest xanh trên máy.
4. **Viết bài 1, 2, 3 (writer)** sau khi task tương ứng có log. Xong khi: bản EN + VI có mermaid, mọi số liệu trỏ được về log hoặc tài liệu AWS.
5. **Review (reviewer khác họ model)**: đối chiếu từng nhận định với log, chạy lại lệnh trong bài trên emulator sạch.
6. **Đẩy repo lab lên GitHub, CI xanh, tạo nháp DEV.to qua API, anh duyệt, publish, ghi evidence + `content/index.md` + `progress.md`.** CI đỏ không chặn việc đăng bài; bài chỉ nhắc CI khi đã có run xanh.

## Góp ý của chuyên gia (2026-12-21)
Fable, Grok 4.7 và GPT-6.1 Sol đọc spec và plan này. Các điểm đã áp dụng:
- Đổi cổng bài 2 (xem Ràng buộc chung).
- Tiền tính phía server, lưu kiểu Decimal.
- Test bài 3 chờ trạng thái có giới hạn thời gian.
- Step Functions có Catch dẫn sang Reject.
- Rule EventBridge có role riêng; thiếu quyền ở role đó là ca lỗi thứ ba.
- Ghi rõ giao nhận sự kiện là at-least-once.
- Tiêu đề bài dẫn bằng số đo thật và chỗ khác AWS, không chỉ "AWS chạy local".
- Bản VI có thể dời sang sau nếu thiếu thời gian.
- Không nói series này chứng minh AI Engineering, và không nói Bedrock chạy được.
- Kênh AWS chính chủ để đăng tay sau: AWS Builder Center.

Không áp dụng: ý kiến "DEV.to không render mermaid". Repo đã kiểm ngày 2026-10-06 rằng DEV.to có render: HTML của bài #1 có 2 khối `<pre data-lang="mermaid">`.
