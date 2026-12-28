---
title: "6 thanh toán hợp lệ rơi vào DLQ mà chưa chạy lần nào: batch SQS trên AWS Emulator"
date: 2026-12-24
status: published
lang: vi
platform: Viblo
source_en: "https://dev.to/vovanduc/6-good-payments-hit-the-dead-letter-queue-without-running-once-sqs-batches-on-aws-emulator-3jho"
series: "AWS Emulator series, phần 8"
tags: [aws, serverless, python, testing]
code_rev: "84108f5"
---

*Phần 8 của series về [AWS Emulator](https://docs.aws.amazon.com/emulator/latest/userguide/), emulator chính thức chạy local cho các API của AWS. [Phần 1](https://dev.to/vovanduc/aws-emulator-on-my-mac-49-s-to-build-801-fidelity-and-all-state-lost-on-stop-5f3p) cài đặt nó, [phần 2](https://dev.to/vovanduc/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator-5cj1) dựng Orders API, [phần 3](https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4) chuyển nó sang event-driven, [phần 4](https://dev.to/vovanduc/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-4ph8) làm semantic search, [phần 5](https://dev.to/vovanduc/123-drone-positions-in-9-stored-iot-core-and-location-geofences-on-aws-emulator-and-the-iot-3k6k) làm geofence, [phần 6](https://dev.to/vovanduc/a-job-abort-cancels-only-the-robot-that-hadnt-started-an-ota-rollout-to-5-robots-with-iot-jobs-on-6g0) cập nhật robot bằng IoT Jobs, còn [phần 7](https://dev.to/vovanduc/one-event-from-61-kinesis-records-still-one-after-two-replays-a-pipeline-with-locked-evidence-and-4c2a) dựng pipeline có bằng chứng.*

Mình xếp mười webhook thanh toán vào hàng đợi, trong đó cái thứ tư trỏ tới một đơn không tồn tại. Worker raise lỗi ở cái đó, đúng như dự tính. Nhưng DLQ nhận cả mười message. Sáu message đứng sau bản ghi hỏng chưa hề chạy lần nào, và điểm thưởng của chúng không được ghi. Trong 9 điểm của các thanh toán hợp lệ, chỉ 3 điểm vào được database.

Lab này là một app Orders nhận webhook "đơn đã trả tiền" rồi cộng điểm, 1 điểm cho mỗi 10.000 VND. Trùng lặp đến từ ba chỗ: cổng thanh toán gửi lại, SQS trả cả batch về hàng đợi, và hai lượt chạy cùng hỏi "cái này xử lý chưa?" vào một lúc. Mỗi nguồn mình đo với một worker lỗi và một worker đã sửa.

![Terminal: scenarios.sh race cộng 20 điểm ở chế độ naive và 10 điểm ở chế độ fixed, rồi scenarios.sh batch in mười thanh toán của mỗi chế độ kèm số lần chạy, số lần nhận, đã cộng điểm chưa và có nằm trong DLQ không](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/08-payment-webhook.gif)

*Cuộc đua rồi tới batch, ở cả hai chế độ, quay bằng [vhs](https://github.com/charmbracelet/vhs) ở một lần chạy khác trên emulator mới. Lần chạy batch mất khoảng hai phút rưỡi chờ SQS giao lại, và clip cắt bỏ đoạn chờ đó. Mã thanh toán khác output trích bên dưới.*

Mình chạy ngày 2026-12-24 trên AWS Emulator `1.0.1344`, trong Docker trên Mac. Cổng thanh toán là một script, đơn và khách đều tự đặt, không cần tài khoản AWS. Code ở [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), thư mục `08-payment-webhook/`. `./deploy.sh` mất 17,4 giây. 20 test qua trong 242,32 giây.

## Đường đi của một webhook

```mermaid
flowchart LR
  G["gateway.py"] -->|"POST + x-signature"| API[HTTP API]
  API --> R[Lambda wh-receiver]
  R -->|"202 after SendMessage"| Q[SQS wh-payments]
  Q -->|"batch of 10"| W[Lambda wh-worker]
  Q -->|"after 3 receives"| D[SQS DLQ]
  W --> O[(wh-orders)]
  W --> P[(wh-points)]
```

Receiver làm rất ít để cổng thanh toán không phải đợi. Nó kiểm chữ ký, kiểm body, đẩy message vào SQS rồi trả 202. Nếu `SendMessage` lỗi thì exception thoát ra ngoài, hàm trả lỗi, và API Gateway [trả 502](https://docs.aws.amazon.com/lambda/latest/dg/services-apigateway-errors.html), nên cổng có lý do để gửi lại. Lab này không làm queue lỗi, nên đây là hành vi theo tài liệu, mình chưa chạy thử.

Chữ ký là HMAC-SHA256 với một khóa chung, tính trên byte thô của body. Nếu parse JSON rồi serialize lại thì khoảng trắng có thể đổi, tên tiếng Việt có thể bị escape, và một request hợp lệ sẽ bị từ chối. API Gateway có thể đưa body ở dạng base64, nên receiver giải mã trước:

```python
    raw = event.get("body") or ""
    raw = base64.b64decode(raw) if event.get("isBase64Encoded") else raw.encode()
    # The HMAC is over the bytes as received, never over re-serialized JSON.
    expected = "sha256=" + hmac.new(SECRET, raw, hashlib.sha256).hexdigest()
    given = (event.get("headers") or {}).get("x-signature", "")
    if not hmac.compare_digest(given.encode(), expected.encode()):
        return reply(401, message="bad signature")
```

Trong test, chỉ cần thêm một dấu cách vào body đã ký là nhận 401.

## Nguồn 1: cổng thanh toán gửi lại

Mình gửi một thanh toán 120.000 VND ba lần liên tiếp. Worker `naive` chạy ba lần và cộng 12 điểm đúng một lần. Worker `fixed` cũng vậy.

Tức là kiểu "kiểm rồi mới ghi" vẫn chịu được những lần gửi lại tuần tự. Nó đọc `SEEN#<paymentId>`, chưa có thì cộng vào số dư rồi ghi dấu. Các bản sao đến lần lượt thì lượt sau thấy dấu. Vì vậy lỗi này dễ lọt qua lúc test bằng tay.

## Nguồn 2: một message hỏng kéo cả batch quay lại

Worker nhận message qua event source mapping với batch size 10. Mặc định, [hàm lỗi thì mọi message trong batch hiện lại trong hàng đợi](https://docs.aws.amazon.com/lambda/latest/dg/with-sqs.html). Hàng đợi cho nhận 3 lần rồi chuyển sang DLQ. Đây là số phận từng message ở chế độ `naive`:

```text
paymentId        runs  receiveCount  credited  in DLQ
b-0-n1203a5         3             3       yes     yes
b-1-n1203a5         3             3       yes     yes
b-2-n1203a5         3             3       yes     yes
b-3-n1203a5         3             3        no     yes  <- order o-404
b-4-n1203a5         0             0        no     yes
b-5-n1203a5         0             0        no     yes
b-6-n1203a5         0             0        no     yes
b-7-n1203a5         0             0        no     yes
b-8-n1203a5         0             0        no     yes
b-9-n1203a5         0             0        no     yes
```

Không điểm nào bị cộng đôi, vì các lần chạy lại của `b-0` đến `b-2` đụng dấu `SEEN#`. Thiệt hại nằm ở chỗ khác: `b-4` đến `b-9` là thanh toán tốt mà vòng lặp không bao giờ đi tới, do lần nào cũng chết ở `b-3`, và sau lần nhận thứ ba thì SQS chuyển chúng đi. `receiveCount` bằng 0 trong bảng nghĩa là message chưa từng được chạy nên không có gì để đọc.

Số lần chạy lấy từ một bảng DynamoDB, nơi worker ghi một dòng cho mỗi message trước khi làm việc khác. Mình không đếm dòng log, vì thiếu log không chứng minh là chưa chạy. Mẫu hình cụ thể này cũng không phải điều được bảo đảm: standard queue [có thể giao hơn một lần và không đúng thứ tự](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues.html). Một test khác gọi thẳng worker với mười record theo thứ tự cố định, ở đó 3 record đầu được cộng điểm còn 7 record còn lại thì không.

Cách sửa là [partial batch response](https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-errorhandling.html). Bật `ReportBatchItemFailures` trên mapping, bắt lỗi theo từng record và trả về những cái hỏng:

```python
    failed = []
    for position, record in enumerate(records):
        try:
            process(record, position, context.aws_request_id)
        except Exception as e:
            if MODE == "naive":
                raise  # the whole batch goes back to the queue
            print(f"failed paymentId={peek_id(record)} {type(e).__name__}")
            failed.append({"itemIdentifier": record["messageId"]})  # the SQS messageId, not the paymentId
    return {"batchItemFailures": failed}
```

`itemIdentifier` là `messageId` của SQS. Exception nào thoát khỏi handler thì vẫn làm hỏng cả batch, dù đã bật tùy chọn. Sau khi sửa, chín message tốt chạy đúng một lần, đủ 9 điểm, `b-3` chạy 3 lần và là message duy nhất trong DLQ. Tổng số lần chạy message ở cả hai chế độ đều là 12. Vậy mà bản `naive` chỉ cộng được 3 trên 9 điểm.

Mình đặt `maxReceiveCount` là 3 để demo đỡ phải chờ. [Docs Lambda khuyên ít nhất 5](https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-configure.html). Visibility timeout là 19 giây, bằng sáu lần timeout 3 giây của hàm cộng 1 giây batch window, theo gợi ý cùng trang.

Message trong DLQ có thể đưa về bằng `aws sqs start-message-move-task --source-arn <dlq-arn>`. Trên emulator, lệnh này chuyển message thử của mình về hàng đợi nguồn và báo `COMPLETED`. Hãy sửa nguyên nhân trước, và giữ cho worker chạy lại được an toàn, vì DLQ của lần `naive` có ba thanh toán đã được cộng điểm rồi.

## Nguồn 3: kiểm rồi mới ghi

Hai lượt chạy có thể cùng đọc thấy "chưa xử lý" trước khi lượt nào kịp ghi.

```mermaid
sequenceDiagram
  participant A as run A
  participant T as wh-points
  participant B as run B
  A->>T: get SEEN#35;pay
  T-->>A: nothing
  B->>T: get SEEN#35;pay
  T-->>B: nothing
  Note over A,B: both passed the check
  A->>T: ADD 10 points, put SEEN#35;pay
  B->>T: ADD 10 points, put SEEN#35;pay
```

Lệnh đọc là strongly consistent, nên đây không phải chuyện đọc dữ liệu cũ. Chỉ là thời điểm.

Nó không tự xảy ra. Mình gửi một thanh toán 20 lần song song qua API, thử ba đợt, đợt nào cũng chỉ cộng một lần: mapping gom các bản sao vào 2 hoặc 3 lần gọi hàm, và trong mỗi lần chúng được xử lý lần lượt. Vì thế lab thêm một điểm dừng. Với `RACE_BARRIER=2`, lượt nào qua bước kiểm thì đứng chờ tới khi lượt thứ hai của cùng thanh toán cũng tới đó. Sau đó mình gọi worker hai lần song song với cùng một event dạng SQS, để giả lập hai poller cùng cầm một message. Trên AWS khoảng hở này có thật nhưng bạn không chọn được lúc nó mở ra.

Chế độ `naive` cộng 20 điểm cho một thanh toán đáng 10 điểm. Lần chạy test nào cũng vậy.

Bản sửa bỏ luôn bước đọc. Mỗi lần cộng là một item trong sổ, điều kiện nằm ngay trong lệnh ghi:

```python
    try:
        ddb.put_item(TableName="wh-points", ConditionExpression="attribute_not_exists(entryId)",
                     Item={"customerId": s(customer), "entryId": s(f"PAY#{payment_id}"),
                           "points": {"N": str(points)}, "orderId": s(order_id)})
    except ddb.exceptions.ConditionalCheckFailedException:
        print(f"duplicate payment skipped paymentId={payment_id}")
```

Số dư của khách là tổng các item `PAY#`. Cùng điểm dừng, cùng hai lệnh gọi song song, kết quả là 10 điểm và một dòng "duplicate payment skipped". Hai `paymentId` khác nhau cho cùng một đơn vẫn được tính hai lần, đúng với trường hợp khách trả tiền hai lần thật.

## Bản sửa dừng ở đâu

Đánh dấu đơn `PAID` và ghi item vào sổ là hai lệnh ghi riêng. Mình thêm một công tắc để worker raise đúng một lần ở giữa. Đơn ở trạng thái `PAID` mà chưa có điểm cho tới khi SQS giao lại message, rồi điểm được ghi đúng một lần. Đó là phục hồi nhờ retry, phía sau có DLQ đỡ. Nếu hai thứ này bắt buộc phải cùng đổi hoặc cùng không, hãy dùng `TransactWriteItems` như ở [phần 7](https://dev.to/vovanduc/one-event-from-61-kinesis-records-still-one-after-two-replays-a-pipeline-with-locked-evidence-and-4c2a).

Cuốn sổ này cũng không phát hiện được trường hợp cùng `paymentId` nhưng số tiền khác.

## Emulator đã cư xử thế nào

`./behavior-checks.sh` tái hiện được tất cả các điểm dưới đây.

Tạo mapping cho hàm timeout 3 giây trên hàng đợi có visibility timeout 2 giây thì bị từ chối với `Queue visibility timeout: 2 seconds is less than Function timeout: 3 seconds`, khớp [bước kiểm mà docs mô tả](https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-configure.html). Tắt rồi bật `ReportBatchItemFailures` bằng `update-event-source-mapping` có hiệu lực, không phải tạo lại mapping.

Chỗ cần cẩn thận là độ đồng thời. Với batch size 1, 20 message đang chờ và hàm ngủ 1 giây, có lúc 18 lượt chạy chồng nhau. Batch size 10 thì là 2. Theo AWS, Lambda [bắt đầu với năm batch đồng thời và thêm tối đa 300 mỗi phút](https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-scaling.html), nên con số 18 không nói gì về tài khoản thật. Thời gian cũng vậy: ở đây test chờ tối đa 15 giây cho một webhook lẻ, còn trên AWS [hàng đợi ít traffic có thể mất tới 20 giây mới gọi hàm](https://docs.aws.amazon.com/lambda/latest/dg/with-sqs.html).

Emulator dùng để phát triển. Đừng dùng nó để kiểm tra bảo mật, phần HMAC chỉ là code ứng dụng chạy ở đó.

Muốn thử thì khởi động emulator, chạy `./deploy.sh` rồi `./scenarios.sh`. Bảng cuối cùng đặt hai chế độ cạnh giá trị mong đợi.

<!-- Nguồn số liệu: giống bản EN (evidence/aws-emulator/2026-12-24/lab-08/10, 20, 30, 40 và các URL docs AWS ở đó) -->

## Bài này trên các nền tảng khác

* [DEV.to](https://dev.to/vovanduc/6-good-payments-hit-the-dead-letter-queue-without-running-once-sqs-batches-on-aws-emulator-3jho): bản tiếng Anh
* [AWS Builder Center](https://builder.aws.com/content/3NxTT7cO9Fa3fGavFRtQ3b1dG0E/6-good-payments-hit-the-dead-letter-queue-without-running-once-sqs-batches-on-aws-emulator): bản tiếng Anh
* [X Article](https://x.com/leebin89/article/2136006725434302539): bản tiếng Anh
