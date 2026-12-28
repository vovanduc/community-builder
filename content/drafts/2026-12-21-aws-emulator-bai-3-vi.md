---
title: "Ba lỗi permission vẫn qua được lệnh đầu tiên trên AWS Emulator: app Orders event-driven với EventBridge, Step Functions và SNS"
date: 2026-12-21
status: published
published: 2026-12-21
url: https://viblo.asia/p/ba-loi-permission-van-qua-duoc-lenh-dau-tien-tren-aws-emulator-app-orders-event-driven-voi-eventbridge-step-functions-va-sns-gjLN07bj432
lang: vi
platform: Viblo
source_en: ""
series: "AWS Emulator series, phần 3"
tags: [aws, serverless, eventdriven, python]
code_rev: ""
---

*Phần 3 của series về [AWS Emulator](https://docs.aws.amazon.com/emulator/latest/userguide/), emulator chính thức chạy local cho các API của AWS. Phần 2 dựng một Orders API nhỏ trên đó. Phần này biến chính app đó thành event-driven rồi cố ý làm nó hỏng.*

Ba lỗi mình cố ý gây ra trong lab này đều trả về thành công ngay ở lệnh gây lỗi. `sns publish` in ra một message ID. `events put-events` báo `FailedEntryCount: 0`. `stepfunctions create-state-machine` in ra một ARN. Ở ca SNS và ca EventBridge, message không bao giờ tới nơi. SNS ghi một cảnh báo vào log. EventBridge cũng ghi một cảnh báo, kèm một datapoint `FailedInvocations` bằng `1.0`. State machine thì fail muộn hơn, khi một execution thử dùng role của nó và emulator từ chối lệnh assume role.

Giới hạn về độ sâu chuỗi gọi mình gặp khi thử một thiết kế đơn giản hơn. Thiết kế đầu tiên của mình nối thẳng một rule EventBridge vào một state machine Step Functions. Cả hai loại task mình đã thử (gọi Lambda và cập nhật DynamoDB) đều fail với thông báo về "a chain of in-process calls already 3 deep". Giới hạn này là lý do thiết kế cuối có một hàng đợi SQS và một EventBridge Pipe ở giữa.

Mình chạy mọi thứ dưới đây ngày 2026-12-21 trên AWS Emulator `1.0.1344` (phát hành 2026-12-20), bản Docker image, trên Mac chip Apple silicon. Code nằm ở repo lab: [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), thư mục `03-event-driven/`. Không có bước nào ở đây cần tài khoản AWS.

## Phần 3 khác phần 2 ở đâu

HTTP API, Lambda `orders-api` và bảng `orders` giữ nguyên. Sau khi lưu đơn ở trạng thái `PENDING`, Lambda giờ gọi thêm `PutEvents` với một event `OrderPlaced` lên custom bus tên `orders`. Một rule chuyển event đó vào hàng đợi SQS `order-intake`. Một EventBridge Pipe đọc hàng đợi và khởi động state machine Step Functions `order-workflow`. Workflow gọi hai Lambda, rồi cập nhật đơn trong DynamoDB thành `CONFIRMED` hoặc `REJECTED`, rồi publish lên một SNS topic để chia ra hai hàng đợi.

```mermaid
flowchart LR
    C["Client<br/>curl / pytest"] -->|"POST /orders"| G["HTTP API<br/>orders-api"]
    G --> L["Lambda<br/>orders-api"]
    L -->|"PutItem<br/>status PENDING"| D[("DynamoDB<br/>orders")]
    L -->|"PutEvents<br/>OrderPlaced"| B["EventBridge bus<br/>orders"]
    B -->|"rule order-placed"| I["SQS<br/>order-intake"]
    I -->|"EventBridge Pipe<br/>intake-to-workflow"| S["Step Functions<br/>order-workflow"]
    S --> R["Lambda<br/>reserve-stock"] --> P["Lambda<br/>charge-payment"] --> Q{"paid = true?"}
    Q -->|"yes"| OK["DynamoDB updateItem<br/>CONFIRMED"]
    Q -->|"no"| NO["DynamoDB updateItem<br/>REJECTED"]
    OK --> N["SNS<br/>order-events"]
    NO --> N
    N --> E["SQS<br/>order-email"]
    N --> A["SQS<br/>order-analytics"]
```

Luật nghiệp vụ cố ý để nhỏ. Server tự tính `total` từ `items` và bỏ qua `total` mà client gửi lên. `charge-payment` từ chối đơn có tổng trên 1000. `reserve-stock` không đụng tới tồn kho nào, chỉ đánh dấu bước. Trạng thái đơn chuyển như sau, kể cả trường hợp một bước Lambda fail:

```mermaid
stateDiagram-v2
    [*] --> PENDING: POST /orders saves the order
    PENDING --> CONFIRMED: paid, conditional update
    PENDING --> REJECTED: total above 1000 or a step failed
    CONFIRMED --> CONFIRMED: second run, AlreadyProcessed
    REJECTED --> REJECTED: second run, AlreadyProcessed
    CONFIRMED --> [*]
    REJECTED --> [*]
```

Hai mũi tên quay về chính nó là chuyện idempotency. Mình nói kỹ hơn ở dưới.

## Giới hạn mình đụng phải: sâu ba lần gọi

`chain-depth-limit.sh` tái hiện nó trên app đã deploy. Script thêm một rule gửi cùng event `OrderPlaced` thẳng tới hai state machine một bước: một cái có task Lambda, một cái có task DynamoDB `updateItem`. Sau đó thử hai chuỗi.

Chuỗi A bắt đầu từ HTTP API: HTTP API, `orders-api`, `PutEvents`, rule, state machine, task. Cả hai execution đều fail:

```text
depth-probe-lambda     {"status":"FAILED","error":"States.Runtime","cause":"the 'Invoke' call of Lambda would be made from a chain of in-process calls already 3 deep, which is as deep as this emulator carries one, so nothing was run for it"}
depth-probe-dynamodb   {"status":"FAILED","error":"States.Runtime","cause":"the 'UpdateItem' call of DynamoDB would be made from a chain of in-process calls already 3 deep, which is as deep as this emulator carries one, so nothing was run for it"}
```

Chuỗi B giống hệt, chỉ khác là mình gọi `orders-api` trực tiếp bằng `aws lambda invoke`, nên không có HTTP API đứng trước. Bớt một lần gọi, cả hai execution đều kết thúc `SUCCEEDED`. Vì task DynamoDB fail y như vậy, giới hạn này không dính tới Lambda.

Mình đã đi tìm trong tài liệu. User guide có 15 trang trong mục lục, và hôm nay mình tải cả 15. Không trang nào chứa "depth", "nested", "in-process" hay "chain of". Mình cũng không thấy setting nào cho nó. Nên hãy coi đây là quan sát về phiên bản `1.0.1344`, không phải hành vi đã được tài liệu hóa. Mình không thử AWS thật xử lý chỗ này ra sao và không khẳng định gì về nó.

Thiết kế chạy được trên emulator đặt một hàng đợi vào giữa rule và state machine. Rule ghi vào `order-intake`, còn một [EventBridge Pipe](https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-pipes.html) đọc hàng đợi và khởi động `order-workflow`. Với thiết kế này, workflow chạy trọn vẹn từ một request đi qua HTTP API, chính là điểm vào đã fail ở chuỗi A. Mình đọc kết quả này theo hướng Pipe khởi động một chuỗi mới trên emulator. Đó là suy luận của mình, vì mình không nhìn vào bên trong emulator.

Một hệ quả: Pipe đưa cho state machine một batch, tức một mảng. Input của execution trong log của mình là `[{"orderId":"df0729ad-...","customer":"an","total":39.98}]`, nên state đầu tiên, `ExtractOrder`, lấy phần tử số 0.

## Deploy và chạy

![Terminal: đơn 39.98 đi từ PENDING sang CONFIRMED và vào hàng đợi email, đơn 1501 kết thúc REJECTED kèm lý do](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/03-event-driven.gif)

*Hai đơn hàng đi qua workflow. Quay bằng [vhs](https://github.com/charmbracelet/vhs) trên một emulator mới khởi động.*

Bạn cần Docker, Bash, AWS CLI v2, curl, jq, zip và virtual environment Python của repo. README của repo có hướng dẫn cài đặt. Từ thư mục gốc của repo lab, chạy `emulator/start.sh 9297` ở một terminal và để nó chạy. Ở terminal khác, chạy `source emulator/env.sh 9297` với cùng port. Sau đó:

```bash
cd 03-event-driven
./deploy.sh
./demo.sh
```

`deploy.sh` là AWS CLI thuần, gồm tám bước, và output cho thấy thứ tự:

```text
== 1. IAM roles
== 2. DynamoDB table orders
== 3. SNS topic order-events -> SQS order-email, order-analytics
== 4. Lambda functions (python3.12)
== 5. Step Functions state machine order-workflow
== 6. EventBridge bus orders + rule -> SQS order-intake
== 7. EventBridge Pipe order-intake -> state machine (breaks the call chain, see README)
== 8. HTTP API orders-api

Done. API endpoint: https://127.0.0.1:9342
```

Các role đứng đầu vì bước nào sau đó cũng gọi tên một role. Có bốn role, mỗi role tin cậy một dịch vụ: `orders-api-role` và `workflow-lambda-role` cho Lambda, `order-workflow-role` cho Step Functions, và `intake-pipe-role` cho Pipes, role mà Pipe dùng để đọc hàng đợi và khởi động execution.

`demo.sh` gửi một đơn 39,98 và một đơn 1501, poll tới khi trạng thái rời `PENDING`, rồi in lịch sử execution và nội dung của cả hai hàng đợi. Output rút gọn cho đơn đầu tiên:

```text
$ POST https://127.0.0.1:9342/orders   {"customer":"an","items":[{"sku":"A1","qty":2,"price":19.99}]}
{"orderId":"df0729ad-cb36-45c9-bdb2-20bc394ca235",... "total":39.98,"status":"PENDING",...}
  poll 1: PENDING
  poll 2: CONFIRMED
-- states it went through:
    ExtractOrder
    ReserveStock
    ChargePayment
    PaymentOk?
    Confirm
    NotifyConfirmed
  order-email:
    {"orderId":"df0729ad-cb36-45c9-bdb2-20bc394ca235","status":"CONFIRMED"}
  order-analytics:
    {"orderId":"df0729ad-cb36-45c9-bdb2-20bc394ca235","status":"CONFIRMED"}
```

Lần poll đầu trả `PENDING` và lần thứ hai trả `CONFIRMED`. Script ngủ một giây giữa các lần poll vẫn còn `PENDING`. Log không đo độ trễ từ đầu đến cuối. Đơn 1501 đi từ `PENDING` sang `REJECTED` theo cùng cách. Nó đi qua `Reject` và `NotifyRejected`, và cả hai hàng đợi nhận `"reason":"total 1501 is above the 1000 limit"`. Mỗi thứ chỉ chạy một lần. Đây là phác thảo của luồng, không phải số đo độ trễ.

## State machine

Workflow nằm trong một file ASL, `statemachine.asl.json`. `deploy.sh` điền region và account bằng `sed`. File dùng service integration thay cho code dán keo: Lambda `invoke`, DynamoDB `updateItem` và SNS `publish` đều là task trong định nghĩa. Một bước Lambda, đã rút gọn:

```json
"ReserveStock": {
  "Type": "Task",
  "Resource": "arn:aws:states:::lambda:invoke",
  "Parameters": {
    "FunctionName": "arn:aws:lambda:__REGION__:__ACCOUNT__:function:reserve-stock",
    "Payload.$": "$"
  },
  "OutputPath": "$.Payload",
  "Next": "ChargePayment",
  "Catch": [
    {
      "ErrorEquals": [
        "States.ALL"
      ],
      "ResultPath": "$.error",
      "Next": "RejectOnError"
    }
  ]
}
```

Nếu một bước Lambda fail, `RejectOnError` chuyển đơn sang `Reject`, nên đơn không nằm ở `PENDING` mãi. Mình chưa kích hoạt nhánh này ở lần chạy nào, nên nó có trong định nghĩa nhưng chưa được kiểm thử.

Phần mình đã chạy thật là idempotency. Một hàng đợi SQS standard [giao mỗi message ít nhất một lần, và có thể có hơn một bản sao tới nơi](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues.html). Pipe đọc từ một hàng đợi như vậy, nên workflow có thể khởi động hai lần cho cùng một đơn. `Confirm` là một conditional update:

```json
"Confirm": {
  "Type": "Task",
  "Resource": "arn:aws:states:::dynamodb:updateItem",
  "Parameters": {
    "TableName": "orders",
    ...
    "UpdateExpression": "SET #s = :s",
    "ConditionExpression": "attribute_exists(orderId) AND #s = :pending",
    ...
  },
  "ResultPath": null,
  "Next": "NotifyConfirmed",
  "Catch": [
    {
      "ErrorEquals": [
        "DynamoDB.ConditionalCheckFailedException"
      ],
      "Next": "AlreadyProcessed"
    }
  ]
}
```

`Reject` có cùng điều kiện. Để thử, `demo.sh` tự tay khởi động workflow lần thứ hai cho đơn đã confirm. Mình không thấy SQS giao lại message nào, nên đây là test của lớp bảo vệ, không phải test của việc giao lại:

```text
{"status":"SUCCEEDED"}
    TaskFailed: DynamoDB.ConditionalCheckFailedException
    ended in: AlreadyProcessed
{"status":"CONFIRMED"}
```

Lần chạy thứ hai không qua được điều kiện, `Catch` chuyển nó sang `AlreadyProcessed`, và đơn vẫn là `CONFIRMED`. Theo định nghĩa, nó không bao giờ tới bước SNS publish, nên không có thông báo thứ hai nào được gửi. Mình không đếm message trong hàng đợi sau lần chạy trùng. Có hai shortcut trong code và README: ASL không có block `Retry`, và `orders-api` lưu đơn rồi mới gọi `PutEvents`, không có outbox, nên nếu lỗi xảy ra giữa hai bước thì đơn kẹt ở `PENDING`.

## Làm hỏng rồi sửa: ba lỗi permission

![Terminal: sns publish thành công nhưng receive-message in ra null, sau đó thêm queue policy và message tiếp theo tới nơi](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/03-break-and-fix.gif)

*Ca 1 bên dưới, quay lại: lệnh publish thành công cả hai lần, nhưng chỉ message thứ hai tới nơi.*

`break-and-fix.sh` dùng các resource `bf-*` riêng, nên không đụng tới app đã deploy. Mỗi ca dựng một đường chạy được nhưng thiếu đúng một mảnh permission, cho xem chuyện gì xảy ra, rồi thêm mảnh đó vào.

| # | Lỗi | Người gọi thấy gì | Bằng chứng nằm ở đâu |
|---|---|---|---|
| 1 | Hàng đợi SQS không có policy cho `sns.amazonaws.com` | `subscribe` và `publish` đều thành công | dòng WARN trong log emulator |
| 2 | Role của state machine không tin cậy `states.amazonaws.com` | `create-state-machine` thành công | execution báo `FAILED` |
| 3 | Hàng đợi SQS không có policy cho `events.amazonaws.com` | `PutEvents` trả `FailedEntryCount: 0` | dòng WARN trong log emulator và metric `FailedInvocations` của rule |

**Ca 1, SNS tới SQS.** Mình subscribe một hàng đợi vào một topic, publish `before-fix`, và không nhận được gì. Lệnh receive trong script in ra `"nothing arrived"`. Log của emulator có lý do:

```text
the subscribed queue's policy does not allow this service to send it a message, so the notification is withheld
```

Cách sửa là một queue policy cho phép service principal của SNS gửi, giới hạn trong topic này. Cùng một hàm helper trong script dựng policy cho cả ca 1 và ca 3:

```bash
queue_policy() { jq -nc --arg q "$1" --arg s "$2" --arg src "$3" \
  '{Policy:({Version:"2012-10-17",Statement:[{Effect:"Allow",Principal:{Service:$s},Action:"sqs:SendMessage",Resource:$q,Condition:{ArnEquals:{"aws:SourceArn":$src}}}]}|tojson)}'; }
```

Sau khi sửa, `after-fix` tới nơi. `before-fix` thì không bao giờ tới. Comment của chính script ghi rằng SNS không retry nó, và mình cũng không thấy retry nào trong lần chạy này.

**Ca 2, role của state machine.** Mình tạo một role tin cậy `lambda.amazonaws.com` và gán cho một state machine một task. Tạo thì được. Bắt đầu một execution thì fail ngay khi task đầu tiên cần dùng role:

```text
{"status":"FAILED","error":"States.TaskFailed","cause":"The principal states.amazonaws.com is not authorized to assume the provided role. (role: arn:aws:iam::000000000000:role/bf-sfn-role)"}
```

Ca này là chậm chứ không phải âm thầm. Lúc tạo không có gì phàn nàn. Cách sửa là `iam update-assume-role-policy` với `states.amazonaws.com` là service được tin cậy, sau đó một execution mới trả `SUCCEEDED`.

**Ca 3, EventBridge tới SQS.** Cùng dạng với ca 1, chỉ khác thông báo lỗi. Một rule trên custom bus trỏ tới hàng đợi không có policy cho `events.amazonaws.com`. `PutEvents` trả `FailedEntryCount` bằng 0, nghĩa là bus đã nhận event. Việc giao tới target diễn ra sau đó, và không có gì tới nơi. Có hai chỗ cho thấy lỗi. Chỗ thứ nhất là metric:

```text
$ aws cloudwatch get-metric-statistics --namespace AWS/Events --metric-name FailedInvocations ...
[{"Sum":1.0,"Timestamp":"2026-12-21T10:53:00+07:00"}]
```

Chỗ thứ hai là log của emulator: `an EventBridge delivery was withheld: the queue's own policy does not allow this service to send it a message`. Cách sửa giống ca 1, với `events.amazonaws.com` là principal và ARN của rule làm `aws:SourceArn`. Event gửi trước khi sửa đã mất.

Nếu bạn dựng thứ gì tương tự, thói quen mình rút ra từ ba ca là thêm alarm hoặc test cho khâu giao, vì lệnh API gây ra lỗi sẽ không báo gì cho bạn. `deploy.sh` của app đã deploy chứa các policy đúng, kèm comment trỏ về các ca này.

### Tin được tới đâu

User guide nói thẳng chuyện này. Nó ghi rằng emulator [không đánh giá IAM policy và resource-based policy giống như AWS](https://docs.aws.amazon.com/emulator/latest/userguide/what-is-service.html). [Trang security](https://docs.aws.amazon.com/emulator/latest/userguide/security.html) nói thêm rằng một request AWS từ chối có thể thành công trên emulator, một request AWS cho phép có thể fail, và test qua trên emulator không chứng minh permission của bạn đúng. Ở phần 2, `create-function` đã nhận một role không tồn tại.

Trên phiên bản `1.0.1344`, ca SNS và ca EventBridge giữ lại việc giao và ghi một dòng cảnh báo. Ca state machine làm execution fail với lỗi assume role. Không điều nào trong số này chứng minh policy của mình đúng trên AWS thật. Mình không chạy gì trong số đó trên AWS thật. Hãy dùng emulator để biết cần nhìn vào đâu, rồi kiểm tra permission trên AWS thật.

## Test với polling có giới hạn

File pytest có sáu test: đơn nhỏ được confirm, đơn trên 1000 bị reject, `total=1` giả mạo bị server thay bằng 1500, mỗi hàng đợi nhận đúng một message cho mỗi đơn (hai test parametrize), và body sai nhận `400`. Test đặt ba đơn một lần trong một module fixture rồi dùng lại kết quả.

Workflow chạy bất đồng bộ, nên test không thể assert ngay sau `POST`. Một vòng `while status == "PENDING"` trần sẽ treo job nếu workflow hỏng, nên phần chờ có deadline:

```python
TIMEOUT = 30  # seconds to wait for the workflow to leave PENDING

def wait_for_final_status(api, order_id):
    deadline, seen = time.time() + TIMEOUT, None
    while time.time() < deadline:
        seen = requests.get(f"{api}/orders/{order_id}", verify=CA).json()["status"]
        if seen != "PENDING":
            return seen
        time.sleep(1)
    pytest.fail(f"order {order_id} still {seen} after {TIMEOUT}s")
```

Phần kiểm tra hàng đợi đọc cho tới khi một lần receive không trả gì trong ba giây, nên message trùng sẽ hiện ra thành số đếm 2:

```text
$ ../.venv/bin/pytest tests -q
......                                                                   [100%]
6 passed in 7.52s
```

## CI

Repo có một workflow GitHub Actions, `.github/workflows/ci.yml`, chạy khi `push` và `pull_request`. Trên `ubuntu-latest`, nó tải file `.deb` amd64 của emulator, cài và chạy nền. Nó trỏ CLI và SDK tới `https://127.0.0.1:9297`, chờ health endpoint, rồi kiểm tra `aws sts get-caller-identity` trả account `000000000000`, vì account nào khác nghĩa là job đang nói chuyện với AWS thật. Sau đó nó chạy `deploy.sh` và `pytest` cho lab 02 và lab 03, mỗi lab kèm `destroy.sh` khi thoát, vì cả hai lab đều tạo bảng tên `orders`. Nếu một bước fail, bước cuối in phần đuôi log của emulator.

Một [lần chạy CI của workflow đó](https://github.com/vovanduc/aws-emulator-labs/actions/runs/50724394324) đã pass. Job `labs` mất 2m12s trên `ubuntu-latest` (x86_64). Nó cài AWS Emulator `1.0.1344` từ file `.deb` amd64, rồi lab 02 báo `10 passed in 0.57s` và lab 03 báo `6 passed in 8.13s`. Đó là một lần chạy, và nó cho thấy cùng phiên bản, cùng sáu test pass trên Linux x86_64 như trên Mac của mình.

## Dọn dẹp

```bash
./destroy.sh
```

Script xóa API, Pipe, rule, bus, state machine, các hàm, subscription, topic, các hàng đợi, bảng và bốn role. Lần chạy của mình kết thúc với danh sách rỗng cho tables, functions, queues, topics, state machines, pipes, APIs và custom roles. Chỉ còn lại event bus `default`. State nằm trong RAM, nên dừng emulator cũng xóa sạch.

## Những gì bài này không chứng minh

Đây là emulator, không phải AWS. Các demo tương tác ở trên chạy trên phiên bản `1.0.1344` trên một chiếc Mac. Phần CI cũng ghi lại các test của ứng dụng pass trên Linux x86_64. Mình không chạy gì trong số này trên AWS thật. Giới hạn sâu ba lần gọi và các lỗi permission là những gì mình thấy trên emulator, còn AWS thật xử lý các chỗ ấy ra sao thì mình không biết. Emulator cũng là công cụ không phù hợp để kiểm thử bảo mật, như chính guide của nó nói, nên mình không đưa ra kết luận nào về bảo mật. Ba ca permission cho thấy lỗi lộ ra ở đâu trên emulator, không cho thấy một policy là an toàn.

Về phía app, `reserve-stock` chỉ là chỗ giữ chỗ, không có `Retry`, không có outbox giữa bước lưu và `PutEvents`, và `GET /orders` đọc một trang `Scan`. Lab này là ví dụ về cách nối các dịch vụ, không phải code production.

## Bài này trên các nền tảng khác

* [DEV.to](https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4): bản tiếng Anh
* [AWS Builder Center](https://builder.aws.com/content/3NxKtuLdqpuyyWFsdJ7Isf2E8lV/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-eventbridge-step-functions-and-sns): bản tiếng Anh
* [X Article](https://x.com/leebin89/article/2134911266204643653): bản tiếng Anh
