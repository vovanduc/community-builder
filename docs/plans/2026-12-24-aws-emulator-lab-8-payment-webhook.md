# Phần 8 series AWS Emulator: webhook thanh toán trùng — plan

> **Cho agent thi công:** một worker làm trọn lab 08 (code, test, log, nháp EN + VI) theo các task dưới đây, đánh dấu `- [ ]` khi xong. Điều phối viên làm phần tích hợp: CI, README gốc, review, clip, đăng. Worker **không commit**.

**Mục tiêu:** lab `08-payment-webhook/` chạy được trong `vovanduc/aws-emulator-labs`, và hai bản nháp EN + VI có mọi con số lấy từ log chạy thật.
**Kiến trúc:** cổng thanh toán giả lập (script) gửi webhook có chữ ký HMAC tới HTTP API → Lambda `wh-receiver` kiểm chữ ký, trả 202, đẩy vào SQS → Lambda `wh-worker` (event source mapping, batch 10) đánh dấu đơn đã trả và ghi điểm thưởng vào DynamoDB. Worker có hai chế độ: `naive` (lỗi) và `fixed` (đã sửa), để test đo cả hai trên cùng một emulator.
**Công nghệ:** bash + AWS CLI + jq, Lambda Python 3.12 (chỉ boto3 rút gọn), pytest + boto3 + requests từ `.venv` gốc repo.
**Spec:** [docs/specs/2026-12-24-aws-emulator-lab-8-payment-webhook-design.md](../specs/2026-12-24-aws-emulator-lab-8-payment-webhook-design.md). Kết quả chạy thử: [evidence/aws-emulator/2026-12-24/spike/README.md](../../evidence/aws-emulator/2026-12-24/spike/README.md). Quy trình: [article-pipeline](../../knowledge/runbooks/article-pipeline.md).

## Ràng buộc chung
- Repo lab: `~/Code/aws-emulator-labs`, nhánh `main`. Emulator: `emulator/start.sh 9520` (Docker, image `aws-emulator` có sẵn, bản 1.0.1344), `source emulator/env.sh 9520`. Chỉ dùng cổng **9520**.
- Khuôn giống lab 03: đọc `03-event-driven/` (deploy.sh, destroy.sh, break-and-fix.sh, tests/) trước khi viết. `deploy.sh` có `set -euo pipefail` và `: "${AWS_ENDPOINT_URL:?…}"`. README tiếng Anh có mục "Emulator behavior this lab ran into".
- Mọi tài nguyên có tiền tố `wh-`, để không đụng lab khác trong CI.
- Lambda trong emulator chỉ có boto3 rút gọn (`client`, `resource`, `Session`). Không thư viện ngoài trong Lambda. Tên biến môi trường ít nhất 2 ký tự.
- Mọi chờ bất đồng bộ là vòng lặp có deadline, không `sleep` cố định. Trước khi gửi dữ liệu: bảng `ACTIVE`, Lambda `Active`, mapping `Enabled`.
- Thời gian: Lambda worker timeout **3 s**, `MaximumBatchingWindowInSeconds` **1**, visibility timeout của `wh-payments` **19 s** (= 6 × 3 + 1, theo [Lambda SQS docs](https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-configure.html)), `maxReceiveCount` **3**.
- Không tên hay API của cổng thanh toán thật; không nhắc tên dự án tham khảo; không nhắc tên công cụ AI, "worker", "coordinator" hay cổng riêng trong repo lab và trong bài.
- Bằng chứng: lệnh thật + output thật (`2>&1 | tee`) vào `~/Code/community-builder/evidence/aws-emulator/2026-12-24/lab-08/`, đánh số `10-deploy.log`, `20-pytest.log`, `30-scenarios.log`, `40-behavior-checks.log`. Thân bài không nhắc tên file log.
- Mọi chỗ "emulator khác AWS" đưa vào bài phải có lệnh tái hiện trong lab và URL trang docs AWS để so. Chưa kiểm được thì không đưa vào.

## Hợp đồng dữ liệu (mọi task dùng chung)
- **Bảng `wh-orders`**: khóa `orderId` (S). `deploy.sh` seed 5 đơn `o-1`…`o-5`: `customerId` (`c-1` cho o-1..o-3, `c-2` cho o-4..o-5), `total` (N, VND), `status` = `PENDING`.
- **Bảng `wh-points`**: khóa `customerId` (S) + `entryId` (S).
  - `naive`: đọc `SEEN#<paymentId>`; chưa có thì `UpdateItem` `BALANCE` `ADD points`, rồi `PutItem` `SEEN#<paymentId>`.
  - `fixed`: `PutItem` `PAY#<paymentId>` `{points, orderId}` với `ConditionExpression attribute_not_exists(entryId)`. `ConditionalCheckFailedException` → log `duplicate payment skipped paymentId=<id>` và coi là xử lý xong. Số dư = tổng `points` của các item `begins_with(entryId, "PAY#")`.
  - Điểm: `amount // 10000` (1 điểm cho mỗi 10.000 VND).
- **Webhook**: `POST /payments/webhook`, body JSON `{"paymentId": str, "orderId": str, "amount": int > 0}`, header `x-signature: sha256=<hex HMAC-SHA256 của body thô, khóa WEBHOOK_SECRET>`. Receiver: chữ ký sai/thiếu → **401**; body sai → **400** `{"message"}`; đúng → `SendMessage` body thô, trả **202** `{"accepted": paymentId}`. Receiver không kiểm đơn có tồn tại không. Xử lý `isBase64Encoded` của payload 2.0. So chữ ký bằng `hmac.compare_digest`.
- **Worker**: đầu mỗi lần gọi log đúng một dòng `batch=<json list paymentId theo thứ tự trong event>`; mỗi message log `processing paymentId=<id>` trước khi làm gì khác. Đơn không tồn tại là message hỏng: `naive` raise (cả batch lỗi); `fixed` thêm vào `batchItemFailures`. Đơn tồn tại: `UpdateItem` `status = PAID` (điều kiện `status IN (PENDING, PAID)`), rồi ghi điểm theo chế độ.
- **`WEBHOOK_SECRET`**: `deploy.sh` sinh bằng `openssl rand -hex 32`, ghi `.webhook-secret` (thêm vào `.gitignore` của repo cùng `.api-url`), truyền vào env của receiver.
- **Chế độ**: env `MODE` = `naive` | `fixed` của `wh-worker`, và `FunctionResponseTypes` của mapping (`[]` cho naive, `["ReportBatchItemFailures"]` cho fixed). `deploy.sh` mặc định `fixed`.

## Review Focus
1. Message hỏng trong batch ở chế độ `fixed` vẫn phải vào DLQ sau đúng 3 lần, không lặp vô hạn.
2. Webhook giao trùng **sau** khi lần đầu đã xong (cổng gửi lại muộn) vẫn chỉ cộng điểm một lần.
3. Hai `paymentId` khác nhau cho cùng một đơn (khách trả hai lần thật) là hai lần cộng điểm, không bị gộp nhầm.
4. Body có ký tự Unicode (tên khách tiếng Việt nếu thêm trường) không làm sai chữ ký: HMAC tính trên byte thô, không trên JSON đã parse lại.
5. `destroy.sh` chạy được cả khi `deploy.sh` dừng giữa chừng.

---

### Task 1: Deploy, receiver và luồng đúng
**Files:** tạo `08-payment-webhook/{deploy.sh,destroy.sh,src/receiver.py,src/worker.py,gateway.py,tests/conftest.py,tests/test_webhook.py}`; sửa `.gitignore` gốc (thêm `.webhook-secret`).
**Interfaces sinh ra:** `gateway.py` dùng được như module và CLI: `sign(body: bytes, secret: str) -> str`, `send(payment_id: str, order_id: str, amount: int, *, signature: str | None = None) -> requests.Response` (đọc `.api-url`, `.webhook-secret`, CA từ `AWS_CA_BUNDLE`). CLI: `python gateway.py PAYMENT_ID ORDER_ID AMOUNT [--repeat N]`. `tests/conftest.py`: fixture `set_mode(mode)` (đổi env `MODE` + `FunctionResponseTypes`, chờ cập nhật xong), `points(customer_id) -> int` (đọc theo chế độ hiện tại), `runs(payment_id) -> int` (đếm dòng `processing paymentId=` trong log group của worker), `dlq_count() -> int`, `purge_all()` (xóa sạch queue, DLQ, `wh-points`, reset đơn về `PENDING`).
- [ ] Test trước: `test_missing_signature_401`, `test_wrong_signature_401`, `test_bad_body_400` (thiếu `amount`; `amount` = 0; `amount` = "100"), `test_unicode_body_signed_on_raw_bytes_202` (Review Focus 4), `test_paid_and_points_credited` (`p-1`, `o-1`, 250000 → 202, `o-1` `PAID` trong 15 s, `points("c-1") == 25`), `test_two_payments_same_order_credit_twice` (Review Focus 3: `p-2a`, `p-2b` cùng `o-2` 100000 → 20 điểm).
- [ ] Chạy, thấy đỏ. Viết `deploy.sh` (role trust lambda + quyền tối thiểu cho từng hàm, bảng, queue + DLQ với redrive, hai Lambda, mapping theo hằng số ở Ràng buộc chung, HTTP API + `lambda add-permission`), `receiver.py`, `worker.py` (cả hai chế độ), `gateway.py`, `destroy.sh` (bỏ qua tài nguyên không tồn tại; Review Focus 5).
- [ ] Chạy `deploy.sh` trên emulator mới rồi pytest, thấy xanh. Log vào `10-deploy.log`, `20-pytest.log`.

### Task 2: Ba nguồn gây trùng, đo ở cả hai chế độ
**Files:** sửa `tests/test_webhook.py`; tạo `08-payment-webhook/scenarios.sh` (chạy lại ba kịch bản, in bảng "message / số lần chạy / điểm" cho từng chế độ, dùng cho clip); tạo `08-payment-webhook/race.py` nếu cần (xem bước 3).
**Interfaces dùng:** `gateway.send`, các fixture của Task 1.
- [ ] **Cổng gửi lại:** `test_gateway_retry_fixed` — `p-3`/`o-3`/120000 gửi 3 lần liên tiếp → `points("c-1")` tăng đúng 12, đúng 2 dòng `duplicate payment skipped paymentId=p-3`. Thêm `test_late_retry_fixed` (Review Focus 2): gửi lại `p-1` sau khi đã xử lý xong → điểm không đổi. Ghi số điểm của `naive` cho cùng kịch bản (gửi tuần tự thì `naive` thường cũng đúng một lần; đó là điều bài phải nói rõ).
- [ ] **Cả batch chạy lại:** tắt mapping (`update-event-source-mapping --no-enabled`, chờ `Disabled`), gửi 10 webhook `b-0`…`b-9` cho `o-4`/`o-5` (mỗi cái 10000 VND), trong đó `b-3` trỏ đơn `o-404`; bật mapping. `test_batch_naive`: đọc dòng `batch=` đầu tiên; các message đứng trước `b-3` trong batch đó có `runs == 3`, `b-3` có `runs == 3`, các message đứng sau có `runs == 0`; `dlq_count() == 10`. `test_batch_fixed`: mọi message tốt `runs == 1`, `b-3` `runs == 3`, `dlq_count() == 1` (Review Focus 1), điểm `c-2` đúng 9. Nếu batch đầu không chứa đủ 10 message, ghi lại batch thực tế và khẳng định theo batch đó.
- [ ] **Kiểm rồi mới ghi bị đua:** trước tiên gửi 20 lần `p-race`/`o-1` song song qua API (20 thread) ở chế độ `naive`, ghi số lần cộng điểm và số lần worker chạy chồng nhau (từ dòng log `START`/`END` hoặc thời điểm trong log) vào `40-behavior-checks.log`. Nếu mapping không gọi worker song song, `race.py` gọi `lambda invoke` worker 20 lần song song với cùng một event dạng SQS (`Records` có `messageId`, `body`), và bài nói rõ đây là giả lập nhiều poller giao trùng trên AWS. `test_race_naive`: số lần cộng điểm `> 1` (ghi số thật). `test_race_fixed`: đúng 1. Nếu 3 lần chạy liên tiếp `naive` vẫn chỉ cộng 1, thêm env `NOTIFY_DELAY_MS` (mặc định 0) giữa bước kiểm và bước ghi, giả lập một lời gọi gửi thông báo cho khách; bài phải nói rõ có độ trễ này và vì sao.
- [ ] Chạy `scenarios.sh` và toàn bộ pytest trên emulator mới, thấy xanh; log `30-scenarios.log`, `20-pytest.log` (ghi thời gian chạy).

### Task 3: Hành vi của emulator và README
**Files:** tạo `08-payment-webhook/behavior-checks.sh`, `08-payment-webhook/README.md`.
- [ ] `behavior-checks.sh` kiểm và in: (a) tạo mapping khi timeout Lambda lớn hơn visibility timeout có bị từ chối không (docs AWS nói có); (b) đổi `FunctionResponseTypes` bằng `update-event-source-mapping` có hiệu lực không, hay phải tạo lại mapping; (c) số lần chạy chồng nhau tối đa khi mapping nhận 20 message cùng lúc. Log `40-behavior-checks.log`.
- [ ] README: hai sơ đồ mermaid tự vẽ (luồng webhook → SQS → worker → DynamoDB có DLQ; sơ đồ trình tự hai lần giao cùng qua bước kiểm), cách chạy, bảng kết quả `naive` vs `fixed` lấy từ log, mục "Emulator behavior this lab ran into", ghi chú "emulator is for development only, do not use it to test security".

### Task 4: Nháp bài EN + VI
**Files:** tạo `~/Code/community-builder/content/drafts/2026-12-24-aws-emulator-bai-8-{en,vi}.md`.
- [ ] Frontmatter và đoạn mở giống `2026-12-21-aws-emulator-bai-7-en.md` (`series: "AWS Emulator series, part 8"`, link phần 1–7 bằng URL DEV.to thật lấy từ `content/index.md` hoặc `evidence/blog/`). Tiêu đề dẫn bằng một con số đo thật (ví dụ số message rơi vào DLQ dù chưa từng chạy).
- [ ] Nội dung (theo mục "Sửa sau review"): ba nguồn gây trùng, mỗi nguồn một con số trước/sau; cách ghi sổ điểm; một đoạn về HMAC; một câu + link phần 7 cho `TransactWriteItems`; mục hành vi emulator, mỗi điểm có URL docs AWS. Ít nhất 2 mermaid. Không hứa bài sau. Giọng văn theo `knowledge/gotchas/ai-voice.md`; `python3 checks/ai_tells.py <file EN>` sạch.
- [ ] Cuối nháp có khối "Nguồn số liệu" liệt kê log và URL docs đã dùng (giống bài 7).

## Sửa sau review của GPT-6.1 Sol (2026-12-24) — ghi đè phần trên khi mâu thuẫn
Review đầy đủ: `agent://PlanReview8`. Đã áp dụng:

**Đếm số lần chạy bằng bảng, không bằng log.** CloudWatch Logs có thể trễ ([docs](https://docs.aws.amazon.com/lambda/latest/dg/monitoring-cloudwatchlogs.html)), và log vắng mặt không chứng minh "chưa chạy". Thêm bảng `wh-runs` (khóa `paymentId` S + `runId` S = `<requestId>#<messageId>`; thuộc tính `position` (vị trí trong event), `receiveCount` (từ `attributes.ApproximateReceiveCount` của record), `mode`, `at`). Worker ghi một item cho mỗi record **trước** khi xử lý. `runs(payment_id)` đếm item trong bảng này. Dòng log `batch=` và `processing paymentId=` vẫn giữ cho người đọc xem, nhưng test không dựa vào log.

**Mỗi test, mỗi chế độ, mỗi lần chạy dùng ID riêng.** `paymentId` có hậu tố `run_id` (ví dụ `b-3-<8 ký tự hex>`). Bỏ `purge_all()` và `PurgeQueue` (purge có thể mất 60 giây, [docs](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/APIReference/API_PurgeQueue.html)). Đổi chế độ: tắt mapping, chờ `Disabled`, chờ queue có `ApproximateNumberOfMessages` + `ApproximateNumberOfMessagesNotVisible` = 0 (có deadline), đổi `MODE` + `FunctionResponseTypes`, bật lại, chờ `Enabled`. `dlq_ids() -> set[str]`: nhận hết message trong DLQ, xóa, trả tập `paymentId` (đếm theo danh tính, không theo `ApproximateNumberOfMessages`).

**Kịch bản batch: khẳng định kết quả nghiệp vụ, còn số lần chạy là số quan sát.** SQS standard có thể giao trùng và đổi thứ tự ([docs](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues.html)), nên không hard-code `3/0/10`.
- Thay `test_batch_naive`: `b-3` ∈ `dlq_ids()`; có ít nhất một message tốt nằm trong DLQ mà không có `SEEN#`/điểm (thanh toán bị mất); điểm `c-2` < 9. In bảng quan sát (mỗi `paymentId`: số lần chạy, `receiveCount` lớn nhất, có trong DLQ không) vào log.
- Thay `test_batch_fixed`: `dlq_ids() == {b-3}`; đúng 9 item `PAY#` của lượt chạy này; điểm tăng đúng 9; mọi message tốt có ít nhất 1 lần chạy.
- Ghi chú quan trọng cho bài: ở chế độ `naive`, lần chạy lại **không** cộng điểm hai lần (bước kiểm `SEEN#` tuần tự vẫn đúng). Hậu quả của cả batch chạy lại là **thanh toán tốt rơi vào DLQ mà chưa từng được ghi**, cộng với công chạy lặp. Bài phải nói đúng điều này.
- Thêm một test tất định cho vòng lặp của handler: gọi thẳng `wh-worker` (`lambda invoke`) với event 10 record có thứ tự cố định, `b-3` ở vị trí 4. `naive`: `FunctionError` có mặt, 3 record đầu có `SEEN#`, 6 record sau không. `fixed`: không `FunctionError`, payload `{"batchItemFailures":[{"itemIdentifier":"<messageId của b-3>"}]}`, 9 record tốt có `PAY#`. Luôn kiểm `FunctionError` và payload, không chỉ HTTP 200.
- `itemIdentifier` là **SQS `messageId`**, không phải `paymentId`. Ở chế độ `fixed`, lỗi của từng record được bắt riêng; exception thoát khỏi handler vẫn làm cả batch lỗi ([docs](https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-errorhandling.html)).

**Cuộc đua: tái hiện tất định bằng một điểm dừng, đo tải tự nhiên riêng.**
- Bước đọc `SEEN#` của `naive` dùng `ConsistentRead=True`, để không nhầm đọc cũ thành đua.
- Thêm env `RACE_BARRIER` (mặc định trống). Khi bằng `2`, sau bước kiểm (cả `naive` và `fixed`, ngay trước bước ghi điểm) worker ghi `ARRIVED#<paymentId>#<requestId>` vào `wh-runs` và chờ (deadline 3 s) tới khi có đủ 2 item `ARRIVED#` cho `paymentId` đó, rồi mới ghi. Hai lượt vì vậy luôn cùng qua bước kiểm trước khi lượt nào ghi.
- `test_race_naive`: bật barrier, gọi thẳng worker 2 lần song song cùng một event (ID mới) → điểm cộng **đúng 2 lần**. `test_race_fixed`: cùng cách → đúng 1 lần, một lượt log `duplicate payment skipped`. Mỗi lượt kiểm `FunctionError`.
- Phép đo tải tự nhiên (20 lần gửi song song qua API, không barrier, `naive`) chỉ ghi số quan sát vào `40-behavior-checks.log`, không assert.
- Bài nói rõ: lab thêm điểm dừng để cuộc đua xảy ra mỗi lần chạy; trên AWS khoảng hở là thật nhưng ngẫu nhiên. Bỏ `NOTIFY_DELAY_MS`.

**Ranh giới của bản sửa.** Ghi đơn `PAID` và ghi điểm là hai lệnh riêng, không nguyên tử. Giữ ledger, không chuyển sang transaction.
- Thêm env `CRASH_AFTER_PAID` (`paymentId`, mặc định trống): worker raise **một lần** sau khi ghi `PAID` và trước khi ghi điểm (đánh dấu `CRASHED#<paymentId>` trong `wh-runs` để lần sau không raise). `test_crash_between_writes_fixed`: đơn `PAID`, rồi sau lần giao lại điểm được cộng đúng một lần.
- Ca "đã ghi điểm nhưng chưa xác nhận message rồi bị giao lại" chính là kịch bản cổng gửi lại; ghi rõ trong bài là đã phủ.
- Bài nói: điểm là kết quả xử lý được phục hồi qua retry/DLQ; nếu yêu cầu `PAID` và điểm luôn cùng có hoặc cùng không, dùng `TransactWriteItems` như phần 7 (link). Thêm một đoạn ngắn cách đẩy message từ DLQ về lại queue (`start-message-move-task`, kiểm emulator có hỗ trợ không; không hỗ trợ thì ghi vào hành vi emulator và hướng dẫn nhận rồi gửi lại).
- Giới hạn: ledger không phát hiện cùng `paymentId` mà payload khác; bài nêu một câu.

**`maxReceiveCount` và số liệu.** Giữ `3` để demo chờ ngắn, ghi rõ Lambda docs khuyến nghị ít nhất 5 ([docs](https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-configure.html)) và đây không phải số lần chạy AWS bảo đảm. `test_gateway_retry_fixed`: khẳng định điểm tăng đúng 12 và đúng 1 item `PAY#`; số dòng `duplicate payment skipped` chỉ ghi lại, không assert bằng 2. Mốc "trong 15 s" là deadline của emulator; AWS có thể chờ tới 20 s khi lưu lượng thấp ([docs](https://docs.aws.amazon.com/lambda/latest/dg/with-sqs.html)).

**HMAC.** Thứ tự đúng của receiver: kiểm chữ ký → kiểm body → chờ `SendMessage` thành công → trả 202; `SendMessage` lỗi thì trả 5xx, không trả 202. Thêm test gọi thẳng `wh-receiver` với cùng body UTF-8 ở hai dạng event (`isBase64Encoded` false và true, base64 của byte thô) → cả hai 202; và `test_tampered_body_401` (thêm một dấu cách vào body, giữ chữ ký cũ).

**Trọng tâm bài.** Lõi mới là phạm vi lỗi của một batch SQS, xác nhận từng message (partial batch response), và phân biệt số lần giao với số hiệu ứng nghiệp vụ. Ledger chỉ là cách sửa ngắn, không quảng bá ghi có điều kiện như điều mới.

## Báo cáo của worker
Kết quả trước; lệnh và test đã chạy kèm output; mọi chỗ "khác AWS" kèm lệnh tái hiện và URL docs; nhận định chưa kiểm ghi là suy luận; quyết định điều phối viên có thể bác; không liệt kê diff từng file.

## Điều phối viên (sau khi worker xong)
1. Đọc diff, chạy lại lab trên emulator mới. 2. Thêm bước `08-payment-webhook` vào `.github/workflows/ci.yml` (`trap './destroy.sh' EXIT`, `./deploy.sh`, pytest) và dòng lab 08 vào README gốc. 3. Reviewer (model khác họ) soát dữ kiện, chạy lại lab. 4. Giọng văn VI (`vi_scan.py`). 5. gitleaks, commit, push, CI xanh. 6. Clip `vhs` (`docs/media/08-payment-webhook.tape`), PNG sơ đồ, video X. 7. Nháp DEV.to `published:false`, anh duyệt.
