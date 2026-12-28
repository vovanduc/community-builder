---
title: "61 bản ghi Kinesis ra 1 sự kiện, phát lại hai lần vẫn chỉ 1: pipeline có clip bị khóa và người duyệt trên AWS Emulator"
date: 2026-12-21
status: draft
lang: vi
platform: Viblo
source_en: "https://dev.to/vovanduc/one-event-from-61-kinesis-records-still-one-after-two-replays-a-pipeline-with-locked-evidence-and-4c2a"
series: "AWS Emulator series, phần 7"
tags: [aws, serverless, python, devops]
code_rev: ""
---

*Phần 7 của series về [AWS Emulator](https://docs.aws.amazon.com/emulator/latest/userguide/), emulator chính thức chạy local cho các API của AWS. [Phần 1](https://dev.to/vovanduc/aws-emulator-on-my-mac-49-s-to-build-801-fidelity-and-all-state-lost-on-stop-5f3p) cài đặt nó, [phần 2](https://dev.to/vovanduc/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator-5cj1) dựng một Orders API, [phần 3](https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4) biến nó thành event-driven rồi cố ý làm hỏng, còn [phần 4](https://dev.to/vovanduc/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-4ph8) làm tìm kiếm theo ngữ nghĩa. Phần này dựng một event pipeline có thể phát lại an toàn.*

Mình đẩy 61 bản ghi lên một Kinesis stream: một cần cẩu đứng yên (`IDLE`) cả tiếng, mỗi phút một lần quan sát, rồi chạy lại (`MOVING`). DynamoDB ra đúng một dòng, `duration_seconds` bằng 3600. Sau đó mình gửi lại đúng 61 bản ghi đó, rồi xóa event source mapping của stream và tạo cái mới ở `TRIM_HORIZON`, để Kinesis giao lại toàn bộ từ đầu. Mình đếm dòng. Vẫn một. Dòng đó còn giữ nguyên quyết định: có người đã xác nhận, chi phí ước tính 240.000 VND, và không lần phát lại nào đưa nó về `PENDING`.

Lab này nói về chuyện tin được kết quả của một pipeline, và mình chỉ nhắm ba việc hẹp. Không có sự kiện trùng khi Kinesis giao ít nhất một lần. Một phiên bản clip không xóa được trong thời hạn giữ. Không có con số chi phí nào trước khi người duyệt xác nhận. Mọi dữ liệu đều là tổng hợp: camera là một script, clip là ba giây video thử của ffmpeg, trong dữ liệu không có người, và chi phí là mức giá mình tự đặt (80.000 VND mỗi công nhân mỗi giờ).

![Terminal: camera_sim.py gửi 61 bản ghi, sự kiện hiện ra ở trạng thái PENDING, review.py duyệt, sự kiện thành CONFIRMED kèm chi phí, và lệnh xóa phiên bản bằng chứng bị từ chối](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/07-evidence-pipeline.gif)

*Một sự kiện từ lúc gửi đến lúc lệnh xóa bị từ chối, quay bằng [vhs](https://github.com/charmbracelet/vhs) ở một lần chạy khác trên emulator mới. Mã sự kiện và key của clip khác output trích bên dưới.*

Mình chạy mọi thứ ngày 2026-12-21 trên AWS Emulator `1.0.1348`, trong Docker image, trên một Mac Apple silicon. Code nằm ở [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), thư mục `07-evidence-pipeline/`. Không cần tài khoản AWS.

## Hình dạng của pipeline

```mermaid
flowchart LR
  CAM["camera_sim.py<br/>synthetic camera"] -->|"PutRecord, key site/resource"| K[Kinesis detections]
  CAM -->|"clip, COMPLIANCE lock"| S3[("S3 evidence bucket<br/>Object Lock")]
  K -->|"event source mapping"| D["Lambda dwell-engine"]
  D <-->|"open span per resource"| ST[("DynamoDB dwell-state")]
  D -->|"TransactWriteItems:<br/>put event if new + reset span"| EV[("DynamoDB operational-events")]
  EV -->|"Streams, INSERT only"| R["Lambda review-starter"]
  R -->|"StartExecution name=event_id"| SF["Step Functions verify-event<br/>WaitForReview"]
  SF -->|"waitForTaskToken message"| Q[SQS review-queue]
  H["review.py<br/>approve or reject"] -->|"reads the message"| Q
  H -->|"SendTaskSuccess"| SF
  SF -->|"CONFIRMED"| C["Lambda settle-event<br/>cost"] --> EV
  SF -->|"REJECTED"| EV
```

Camera gửi `{"camera_id","ts","site_id","zone_id","track_id","resource_type":"CRANE","resource_id","state":"IDLE"|"MOVING","workers_nearby"}`, mỗi phút (giờ tổng hợp) một bản ghi. Nó không chờ giữa các bản ghi: timestamp là tự đặt, nên một giờ của cần cẩu gửi xong trong chưa tới một giây. Partition key là `site/resource`, producer gọi `PutRecord` từng bản ghi một, nên một tài nguyên luôn đúng thứ tự trên shard duy nhất.

Cần cẩu được tính là đang chờ khi nó `IDLE` trong một zone ít nhất `DWELL_SECONDS` (600) rồi mới chạy. "Đứng yên liên tục" nghĩa là các quan sát cách nhau không quá `MAX_GAP_SECONDS` (120). Đổi zone hoặc im lặng lâu hơn thì bắt đầu một khoảng mới. Sự kiện có `started_at` (lần `IDLE` đầu tiên), `ended_at` (bản ghi `MOVING`), `duration_seconds`, `affected_workers` (giá trị `workers_nearby` lớn nhất trong khoảng) và `evidence_ids`, tham chiếu tới clip dạng `bucket/key#versionId`. `verification_status` bắt đầu là `PENDING`.

```mermaid
stateDiagram-v2
  [*] --> PENDING: dwell-engine creates the event
  PENDING --> CONFIRMED: reviewer approves, cost is added
  PENDING --> REJECTED: reviewer rejects, no cost
  PENDING --> PENDING: any other answer fails the workflow
  CONFIRMED --> [*]
  REJECTED --> [*]
```

## Một khóa, một sự kiện

Kinesis giao mỗi bản ghi ít nhất một lần. [Trang về bản ghi trùng](https://docs.aws.amazon.com/streams/latest/dev/kinesis-record-processor-duplicates.html) nêu hai nguyên nhân: producer retry (hai lần `PutRecord` cùng dữ liệu thành hai bản ghi có sequence number khác nhau) và consumer retry (processor khởi động lại từ checkpoint cuối). Trang đó cũng nói ứng dụng cần đảm bảo chặt thì nên nhúng một primary key. Nên event id được suy ra từ chính dữ liệu:

```python
def event_id(site, zone, resource, started_at):
    return "EVT-" + hashlib.sha256(f"{site}|{zone}|{resource}|{started_at}".encode()).hexdigest()[:16]
```

Cùng một khoảng thì luôn băm ra cùng một id, bản ghi hay lần giao nào đóng khoảng đó cũng vậy. Đóng khoảng cần hai lần ghi: tạo sự kiện và reset trạng thái. Nếu tách thành hai lệnh, một lần crash ở giữa có thể làm mất hoặc lặp việc, nên mình gộp vào một `TransactWriteItems`:

```python
    try:  # close the span and create the event together, or neither
        db.transact_write_items(TransactItems=[
            {"Put": {"TableName": EVENTS, "Item": event, "ConditionExpression": "attribute_not_exists(event_id)"}},
            {"Delete": {"TableName": STATE, "Key": {"resource": {"S": key}}}}])
        print(f"event {eid} created, {duration} s")
    except db.exceptions.TransactionCanceledException as e:
        if e.response["CancellationReasons"][0]["Code"] != "ConditionalCheckFailed":
            raise
        # expected: this span already produced its event (a replay). Nothing was written, so drop the span ourselves.
        clear_span(key)
        print(f"event {eid} already exists, skipped")
```

Khi phát lại, điều kiện fail và cả transaction bị hủy, kể cả bước reset. Đó là kết quả dự kiến, không phải lỗi. Handler ghi log, tự xóa trạng thái khoảng rồi sang bản ghi tiếp theo trong batch. Lý do hủy nào khác thì được ném lại, để Lambda retry batch.

## Mỗi sự kiện một workflow, chờ một con người

Bảng events có stream, và event source mapping trên đó có filter chỉ cho `INSERT` đi qua. Một dòng mới sẽ chạy `review-starter`, hàm này bắt đầu đúng một execution của Step Functions, đặt tên theo event id:

```python
        try:
            sfn.start_execution(stateMachineArn=SM_ARN, name=item["event_id"], input=json.dumps(item))
            started += 1
        except sfn.exceptions.ExecutionAlreadyExists:
            already += 1
```

State machine là `STANDARD`. State đầu tiên gửi một message vào hàng đợi SQS rồi dừng, chờ ai đó gọi lại với task token:

```json
"WaitForReview": {
  "Type": "Task",
  "Resource": "arn:aws:states:::sqs:sendMessage.waitForTaskToken",
  "Parameters": {
    "QueueUrl": "__QUEUE_URL__",
    "MessageBody": { "event_id.$": "$.event_id", "taskToken.$": "$$.Task.Token" }
  },
  "ResultPath": "$.review",
  "Next": "ReviewDecision"
}
```

`ResultPath: "$.review"` giữ nguyên sự kiện trong state. Thiếu nó, câu trả lời sẽ thay thế toàn bộ input và các bước sau mất `duration_seconds`. State `Choice` có ba lối ra: `CONFIRMED` đi vào một Lambda tính chi phí, `REJECTED` đi vào một lệnh cập nhật DynamoDB không thêm gì, và mọi câu trả lời khác đi vào state `Fail`. Cả hai lệnh cập nhật đều có điều kiện là sự kiện còn `PENDING`.

```mermaid
sequenceDiagram
  participant W as verify-event
  participant Q as review-queue
  participant H as review.py
  participant E as operational-events
  W->>Q: {event_id, taskToken}
  Note over W: waits, RUNNING
  H->>Q: receive messages
  Q-->>H: messages of several events
  H->>Q: other events: visibility timeout 0
  H->>W: SendTaskSuccess(token, CONFIRMED)
  H->>Q: delete the message, only after success
  W->>E: settle-event: cost, status CONFIRMED
```

`review.py` là phía người duyệt. Hàng đợi chứa message của mọi sự kiện đang chờ, nên nó phải tự tìm message của mình:

```python
for m in sqs.receive_message(QueueUrl=queue, MaxNumberOfMessages=10, WaitTimeSeconds=2).get("Messages", []):
    body = json.loads(m["Body"])
    if body["event_id"] != event_id:
        sqs.change_message_visibility(QueueUrl=queue, ReceiptHandle=m["ReceiptHandle"], VisibilityTimeout=0)
        continue
    sfn.send_task_success(taskToken=body["taskToken"], output=json.dumps({"verification_status": DECISION[decision]}))
    sqs.delete_message(QueueUrl=queue, ReceiptHandle=m["ReceiptHandle"])
    return DECISION[decision]
```

Message của sự kiện khác được trả ngay về hàng đợi. Message của sự kiện này chỉ bị xóa sau khi `SendTaskSuccess` chạy thành công, nên nếu lệnh gọi lỗi thì yêu cầu duyệt vẫn còn nguyên đó.

Chi phí là `duration_seconds / 3600 × affected_workers × HOURLY_RATE_VND`, tính bằng VND nguyên, làm tròn xuống, và chỉ nhánh `CONFIRMED` mới ghi nó. Sự kiện bị từ chối không bao giờ có trường chi phí.

## Chạy thử

Deploy mất 13,4 giây (wall time). Script chờ đến khi các bảng, stream của bảng, Kinesis stream và cả hai mapping sẵn sàng rồi mới kết thúc, nên không có dữ liệu nào bị đẩy vào một consumer chưa tồn tại. Tiếp theo là camera:

```text
clip     evidence-000000000000/clips/CAM-07-crane-01-20261221T132400Z.mp4#RbNpOBRKn3qpDN9FVPlxz88NiB7CV3Li  (locked 60 s)
sent     61 records, 2026-12-21T13:24:00Z .. 2026-12-21T14:24:00Z, resource crane-01
```

Cả lệnh, gồm tạo clip bằng ffmpeg, upload và 61 lần `PutRecord`, chạy hết 0,488 giây. Sự kiện, như `show-events.sh` in ra trước khi duyệt:

```text
{"event_id":"EVT-0f44cd1b80b980d7","resource_id":"crane-01","verification_status":"PENDING","duration_seconds":"3600","affected_workers":"3"}
```

Có 3 công nhân vì trong cả giờ có một lần quan sát báo `workers_nearby` bằng 3, các lần khác báo 2. Chưa có trường chi phí. Sau `review.py EVT-0f44cd1b80b980d7 approve`:

```text
EVT-0f44cd1b80b980d7 -> CONFIRMED
{"event_id":"EVT-0f44cd1b80b980d7","resource_id":"crane-01","verification_status":"CONFIRMED","duration_seconds":"3600","affected_workers":"3","estimated_cost":"240000","currency":"VND"}
```

3.600 giây là một giờ, nhân 3 công nhân, nhân 80.000, ra 240.000. Execution báo `SUCCEEDED`.

## Phát lại

File test có 9 test và chạy xong trong 67,89 giây. Bốn kịch bản được gửi trước, một lần idle ngắn (300 giây) và ba lần đủ một giờ, rồi các test xử lý chúng theo thứ tự trong file. Hai test quan trọng cho chuyện trùng lặp:

**Gửi lại đúng payload.** Test gửi lại đúng 61 bản ghi, cùng tham chiếu clip. Kinesis cấp sequence number mới cho chúng, đúng trường hợp producer retry trong docs. Test chờ đến khi `dwell-engine` ghi log rằng sự kiện đã tồn tại, rồi kiểm ba thứ: một dòng cho tài nguyên đó, quyết định vẫn là `CONFIRMED` với 240.000, và danh sách execution không đổi.

**Stream được giao lại.** Test xóa mapping và tạo cái mới với `StartingPosition=TRIM_HORIZON`, nên Lambda nhận mọi bản ghi trên stream từ đầu. Nó chờ thêm bốn dòng log "already exists", mỗi dòng ứng với một bản ghi đóng khoảng trong lần chạy này (cần cẩu được duyệt hai lần, cần cẩu bị từ chối, và cần cẩu có câu trả lời không hợp lệ). Sau đó nó kiểm mỗi tài nguyên vẫn có đúng một sự kiện, sự kiện đã xác nhận vẫn 240.000, sự kiện bị từ chối vẫn `REJECTED`, và lại không có execution mới.

Mình cố ý chờ các dòng log. Nếu test chỉ đếm dòng trong bảng thì nó cũng qua khi mapping mới không giao gì cả. `print` của Lambda đi vào CloudWatch Logs trên emulator, test đếm các dòng đó bằng `filter-log-events`, nên một lần phát lại chưa được xử lý sẽ fail vì timeout, không qua một cách mặc định.

Hai test nữa phủ các chỗ kế bên. `review-starter` được gọi bằng tay với một bản ghi `INSERT` của sự kiện đã có workflow, và trả `{"started": 0, "already_started": 1}`. Còn câu trả lời duyệt `MAYBE` gửi thẳng vào task token làm execution kết thúc `FAILED` với `InvalidReviewDecision`, trong khi sự kiện vẫn `PENDING`. Một lần idle 300 giây không tạo sự kiện. Test cho trường hợp này dựa vào thứ tự của shard: kịch bản ngắn được gửi trước, nên khi sự kiện đủ-một-giờ cuối cùng đã có thì kịch bản ngắn cũng đã được xử lý.

## Clip

Bucket được tạo với Object Lock, và camera đặt khóa trên từng object, ở chế độ COMPLIANCE với ngày hết hạn sau 60 giây (120 giây trong test). Xóa phiên bản mà sự kiện trỏ tới:

```text
deleting evidence-000000000000/clips/CAM-07-crane-01-20261221T132400Z.mp4#RbNpOBRKn3qpDN9FVPlxz88NiB7CV3Li

aws: [ERROR]: An error occurred (AccessDenied) when calling the DeleteObject operation: Access Denied because object protected by object lock.
```

60 giây là lựa chọn của lab. [Trang Object Lock](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html) nói rằng ở chế độ COMPLIANCE, một phiên bản được bảo vệ không thể bị xóa bởi bất kỳ user nào kể cả root, thời hạn giữ không thể rút ngắn, và cách duy nhất để xóa trước ngày hết hạn là xóa luôn tài khoản AWS. Trên tài khoản thật mình sẽ dùng 60 giây hoặc ngắn hơn cho đến khi tin vào setup.

Bucket bị khóa cũng đổi cách teardown. `destroy.sh` xóa các function, mapping, bảng, queue và role trước, rồi cứ 10 giây thử lại bucket cho đến khi khóa hết hạn, xóa mọi version và delete marker, và cuối cùng mới xóa bucket. Output sau lần chạy pytest:

```text
waiting: 4 versions are still under retention
waiting: 4 versions are still under retention
waiting: 4 versions are still under retention
waiting: 4 versions are still under retention
deleted: clips/CAM-07-crane-4a7a48-approve-20261221T132600Z.mp4#UGf8TMJaRrv6f1GXRCBG0gxFtLtZ9m43
```

Script chạy hết 60,7 giây, gần như toàn bộ là thời gian chờ. Sau khi bucket biến mất, số bảng, function, stream, state machine, bucket và role không phải service-linked đều là không.

## Chỗ emulator khớp docs, và chỗ mình không dám nói

`behavior-checks.sh` trong lab tái hiện các điểm dưới đây, từng lệnh một.

Hành vi giữ version dưới COMPLIANCE và simple delete khớp tài liệu được dẫn. Các mã lỗi validation bên dưới là quan sát trên emulator, chưa được xác minh là giống AWS. Xóa một version dưới COMPLIANCE và rút ngắn thời hạn giữ đều trả `AccessDenied`. Lệnh `DELETE` thường, không có version id, trả về một delete marker, còn version bị khóa vẫn đọc được bằng version id, đúng như trang Object Lock mô tả về simple delete. Lock header trên bucket không bật Object Lock cho `InvalidRequest`, ngày hết hạn trong quá khứ cho `InvalidArgument`, và tạm dừng versioning cho `InvalidBucketState` ([docs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock-managing.html) nói không thể tạm dừng versioning khi đã bật Object Lock). Sau khi thời hạn giữ kết thúc thì cùng lệnh xóa đó chạy được.

`StartExecution` cũng khớp [tài liệu tham chiếu](https://docs.aws.amazon.com/step-functions/latest/apireference/API_StartExecution.html): cùng name và cùng input với một execution đang chạy thì trả về cùng ARN, còn cùng name mà input khác, hoặc sau khi execution đã bị dừng, thì trả `ExecutionAlreadyExists`. Vì vậy `review-starter` phải chấp nhận lỗi này. Khi một bản ghi stream được giao lại, execution đầu tiên có thể đã đóng.

Hai quan sát trong lần chạy emulator này. Trước khi ép phát lại, mình quan sát được không conflict tạo sự kiện trùng nào. Bộ đếm này không phát hiện mọi lần giao bản ghi trùng, nên mình chủ động ép cả hai kiểu phát lại. Docs mô tả những lần trùng thật, nên đừng trông chờ emulator kiểm tra giúp tính idempotent của bạn. Và tắt rồi bật lại cùng một mapping không phát lại gì cả (15 giây sau vẫn 0 dòng), còn xóa nó rồi tạo mapping mới ở `TRIM_HORIZON` thì có phát lại, 4 giây sau lệnh tạo. [Trang mapping của Kinesis](https://docs.aws.amazon.com/lambda/latest/dg/services-kinesis-create.html) nói việc polling sau khi tạo hoặc cập nhật là eventually consistent và có thể mất vài phút mới bắt đầu, nên con số 4 giây không cho biết gì về tài khoản thật. Mình không tìm thấy trang AWS nào nói tắt rồi bật làm vị trí đọc thay đổi thế nào, nên không so sánh điểm đó.

Phần 3 đụng giới hạn ba lệnh gọi in-process liên tiếp của emulator và phải chèn một queue để cắt chuỗi. Ở đây không chỗ nào cần queue. Đường từ Kinesis tới Lambda tới DynamoDB, từ stream của bảng tới Lambda tới Step Functions tới SQS, và từ `SendTaskSuccess` tới một Lambda rồi DynamoDB đều chạy được, và log của emulator không có dòng nào nói về độ sâu lệnh gọi. Mình không biết bước nào làm bộ đếm quay về không.

## Điều bài này không chứng minh

Đây là emulator, một shard và một producer gửi bản ghi đúng thứ tự. Engine giả định các bản ghi của cùng một tài nguyên đến đúng thứ tự thời gian: nếu bản ghi cũ bị phát lại khi một khoảng mới đang mở thì khoảng đó bắt đầu lại, và mình chưa test trường hợp này. Bản ghi không parse được thì bị ghi log rồi bỏ qua, không có dead-letter queue. `WaitForReview` không đặt thời hạn duyệt ở mức ứng dụng. Trên AWS, callback không được trả lời vẫn chịu thời lượng execution tối đa một năm ([nguồn](https://docs.aws.amazon.com/step-functions/latest/dg/connect-to-resource.html#wait-token-hearbeat)). Workflow không có khối `Retry`.

Mình phát lại phía Kinesis bằng mapping mới. Mình không phát lại stream của bảng theo cách đó, mà chỉ phủ chặng ấy bằng lệnh gọi `review-starter` bằng tay ở trên.

Chi phí ước tính là giả định của lab, và cái khóa chỉ giữ cho một phiên bản của một file tổng hợp không bị xóa trong một khoảng thời gian đặt trước. Nó không nói gì về việc clip có thật hay không, và không phần nào ở đây là tư vấn pháp lý. Camera là script và clip là video thử, nên lab không nói gì về việc nhận diện thứ gì trong cảnh quay thật. Không con số thời gian nào (deploy 13,4 giây, gửi 0,488 giây, 4 giây tới bản ghi phát lại đầu tiên) dự đoán được điều gì về AWS.

## Bài này trên các nền tảng khác

* [DEV.to](https://dev.to/vovanduc/one-event-from-61-kinesis-records-still-one-after-two-replays-a-pipeline-with-locked-evidence-and-4c2a): bản tiếng Anh
* [AWS Builder Center](https://builder.aws.com/content/3NxTFHLpj9rr7IIsD3GIS0Crbhj/one-event-from-61-kinesis-records-still-one-after-two-replays-a-pipeline-with-locked-evidence-and-human-review-on-aws-emulator): bản tiếng Anh
* [X Article](https://x.com/leebin89/article/2135933140887912864): bản tiếng Anh
