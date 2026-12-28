---
title: "Gửi vào 123 vị trí drone, chỉ 9 được lưu: IoT Core và geofence của Location trên AWS Emulator, và action IoT chẳng làm gì cả"
date: 2026-12-21
status: draft
lang: vi
platform: Viblo
source_en: "https://dev.to/vovanduc/123-drone-positions-in-9-stored-iot-core-and-location-geofences-on-aws-emulator-and-the-iot-3k6k"
series: "AWS Emulator series, phần 5"
tags: [aws, iot, serverless, python]
code_rev: ""
---

*Phần 5 của series về [AWS Emulator](https://docs.aws.amazon.com/emulator/latest/userguide/), emulator chính thức chạy local cho các API của AWS. [Phần 1](https://dev.to/vovanduc/aws-emulator-on-my-mac-49-s-to-build-801-fidelity-and-all-state-lost-on-stop-5f3p) cài đặt nó, [phần 2](https://dev.to/vovanduc/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator-5cj1) dựng một Orders API, [phần 3](https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4) biến nó thành event-driven rồi cố ý làm hỏng, còn [phần 4](https://dev.to/vovanduc/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-4ph8) dựng semantic search. Phần này đi theo một drone giả lập qua IoT Core và một geofence của Amazon Location.*

Mình nối thiết kế hiển nhiên nhất trước. Một IoT Core rule nghe topic `drones/+/telemetry` và dùng rule action `location` để đưa từng vị trí vào một Amazon Location tracker. Emulator nhận rule. Mình publish 123 vị trí, cảnh báo độ cao đến đủ, còn `get-device-position-history` vẫn rỗng. Cũng rule đó nhưng với action SQS thì message đến bình thường, nghĩa là rule đã chạy. Action `location` im lặng không lưu gì cả.

Ý tiếp theo là một Lambda gọi `BatchUpdateDevicePosition`. Cách này cũng hỏng, vì một lý do khác, nên trong lab này các vị trí đi qua một queue và một script nhỏ chạy trên máy mình. Khi vị trí đã vào được tracker, phần còn lại chạy đúng: một `ENTER` và một `EXIT` cho drone, 12 cảnh báo độ cao cho 12 điểm trên 120 m, và lịch sử của tracker có 9 vị trí trong 123 điểm mình gửi. Con số cuối là hành vi mặc định mà tài liệu mô tả, và mình muốn xem emulator có khớp không.

Mọi thứ đều là dữ liệu tổng hợp. Drone là một script Python, còn `DEMO-ZONE` là một hình chữ nhật mình tự vẽ trên TP.HCM. Đó là vùng minh họa, không phải sân bay và không phải vùng cấm bay chính thức. Ngưỡng 120 m là con số lab tự đặt, và bài này không nói gì về việc ở đâu được phép hay bị cấm bay.

Mình chạy mọi thứ ngày 2026-12-21 trên AWS Emulator `1.0.1348`, bản Docker image, trên Mac chip Apple silicon. Code nằm ở [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), thư mục `05-drone-geofence/`. Không cần tài khoản AWS.

## Lab dựng những gì

![Đường bay tổng hợp trên TP.HCM: đường đi, DEMO-ZONE vẽ thành hình chữ nhật có nhãn, 29 điểm nằm trong vùng màu đỏ và 12 điểm trên 120 m khoanh tròn](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/diagrams/05-flight-map.png)

*Fixture, vẽ từ các điểm được sinh ra chứ không lấy từ thứ tracker đã lưu.*

Chuyến bay là một đường thẳng từ phía tây vùng sang phía đông. Mỗi 2 giây một điểm, tổng 123 điểm, bay 244 giây với tốc độ 12 m/s. 29 điểm nằm trong `DEMO-ZONE`. Độ cao tăng dần tới 80 m, rồi có hai đoạn vượt ngưỡng: 8 điểm từ 125 đến 132 m trước vùng, và 4 điểm từ 140 xuống 134 m bên trong vùng.

```mermaid
flowchart LR
  F["fly.py<br/>123 points, one per 2 s"] -->|"publish drones/ID/telemetry"| T[AWS IoT Core]
  T -->|"rule altitude_alert<br/>WHERE alt_m > 120"| N[SNS drone-alerts]
  T -->|"rule track_position"| Q[SQS position-feed]
  Q --> R["relay.py<br/>(on my Mac)"]
  R -->|BatchUpdateDevicePosition| K["Location tracker<br/>drone-fleet"]
  K -->|linked| G["Geofence collection<br/>no-fly-zones: DEMO-ZONE"]
  G -->|"ENTER / EXIT"| E[EventBridge]
  E -->|"rule geofence-events"| L[Lambda geofence-alert]
  L --> D[(DynamoDB flight-incidents)]
  L --> N
  N -->|"raw delivery"| O[SQS ops-inbox]
```

Hai rule đọc telemetry. `altitude_alert` lọc bằng SQL rồi gửi các message khớp sang SNS. `track_position` gửi tất cả vào một queue, và `relay.py` chuyển các điểm vào tracker. Tracker được liên kết với một geofence collection nên mỗi vị trí đều được so với `DEMO-ZONE`. Khi drone băng qua biên, Amazon Location đẩy một event lên EventBridge, một rule chuyển nó cho Lambda, và Lambda ghi một dòng vào DynamoDB rồi publish lên cùng SNS topic với rule độ cao. SNS fan-out ra một queue duy nhất, `ops-inbox`, là queue mà bên vận hành sẽ đọc.

Mỗi message trong `ops-inbox` có trường `alertType`, là `ALTITUDE` hoặc `GEOFENCE`. Trường này giúp test đếm riêng từng loại.

## Dựng nó

`deploy.sh` là AWS CLI thuần, gồm tám bước, mất 13,6 s trên một emulator mới. Nó tạo các role, bảng, topic và queue, tracker và geofence, Lambda, EventBridge rule và hai IoT rule. Geofence là hình chữ nhật trong `flight.py`:

```python
# (lon, lat) corners, counter-clockwise, closed ring; AWS wants the exterior ring counter-clockwise
DEMO_ZONE = [[106.700, 10.776], [106.706, 10.776], [106.706, 10.780], [106.700, 10.780], [106.700, 10.776]]
```

Khối lệnh này chạy từ thư mục `05-drone-geofence/`:

```bash
aws location create-tracker --tracker-name drone-fleet --query TrackerArn --output text
COLLECTION_ARN=$(aws location create-geofence-collection --collection-name no-fly-zones --query CollectionArn --output text)
ZONE=$(../.venv/bin/python -c "import flight, json; print(json.dumps({'Polygon': [flight.DEMO_ZONE]}))")
aws location put-geofence --collection-name no-fly-zones --geofence-id DEMO-ZONE --geometry "$ZONE"
aws location associate-tracker-consumer --tracker-name drone-fleet --consumer-arn "$COLLECTION_ARN"
```

Mình để trống `PositionFiltering` trên tracker. [Tài liệu CreateTracker](https://docs.aws.amazon.com/location/latest/APIReference/API_WaypointTracking_CreateTracker.html) ghi mặc định là `TimeBased`, và mình muốn xem mặc định đó sau.

Rule độ cao là một câu SQL. `topic(2)` là đoạn thứ hai của topic, tức drone ID, còn chuỗi literal gán `alertType` cho mỗi message:

```sql
SELECT *, topic(2) AS droneId, 'ALTITUDE' AS alertType FROM 'drones/+/telemetry' WHERE alt_m > 120
```

Action của nó là SNS với `messageFormat: RAW`, và subscription SNS trên `ops-inbox` bật raw message delivery, nên body trong queue chính là JSON của rule, không thêm lớp bọc nào. Lambda thì ngắn. Chi tiết quan trọng là sort key của DynamoDB lấy từ chính `id` của event EventBridge, nên event bị giao lại sẽ ghi đè đúng dòng cũ:

```python
def handle_event(event):
    d = event["detail"]
    # The EventBridge event id makes the item key: a re-delivery overwrites the same item.
    ddb.put_item(TableName=TABLE, Item={
        "droneId": {"S": d["DeviceId"]},
        "eventId": {"S": event["id"]},
        "EventType": {"S": d["EventType"]},
        "GeofenceId": {"S": d["GeofenceId"]},
        "SampleTime": {"S": d["SampleTime"]},
    })
    sns.publish(TopicArn=TOPIC_ARN, Message=json.dumps({
        "alertType": "GEOFENCE", "droneId": d["DeviceId"], "eventType": d["EventType"],
        "geofenceId": d["GeofenceId"], "sampleTime": d["SampleTime"]}))
```

Khóa của bảng là `droneId` cộng `eventId`, nên thứ tự ENTER/EXIT không nằm trong khóa. Test sắp theo `SampleTime`. Còn cảnh báo publish lại thì không idempotent: event bị giao lại sẽ ghi đè dòng cũ nhưng gửi thêm một message SNS. Mình để nguyên như một shortcut đã biết.

## Lần thử đầu: action `location`

[Rule action `location` của IoT](https://docs.aws.amazon.com/iot/latest/developerguide/location-rule-action.html) nhận `deviceId`, `latitude`, `longitude` và `timestamp` (không bắt buộc), rồi gửi chúng vào một tracker. Với lab này, đó là toàn bộ công việc. Mình dùng substitution template cho các trường:

```json
{"location": {"roleArn": "...", "trackerName": "drone-fleet", "deviceId": "${topic(2)}",
  "latitude": "${lat}", "longitude": "${lon}", "timestamp": {"value": "${ts}", "unit": "SECONDS"}}}
```

Mình publish cả chuyến bay, đợi, rồi hỏi tracker. Rỗng. Để chắc không phải do template của mình, `emulator-limits.sh` dựng một rule có ba action trên cùng một topic: action SQS làm đối chứng, action `location` với template, và action `location` với giá trị cố định như ví dụ trong tài liệu. Nó publish đúng một message:

```text
== limit 1: the IoT rule action "location" is accepted and then does nothing
   one rule, three actions on the same topic: SQS (control), location with substitution templates, location with fixed values
   messages the SQS action delivered:      1
   positions stored for device "telemetry": 0
   positions stored for device "fixed-device": 0
```

Rule được nhận và message khớp, vì action SQS nằm cạnh đã giao được. Cả hai action `location` đều không lưu gì, và mình không tìm thấy dòng nào về chuyện này trong log của emulator. Mình không thử xem AWS thật làm gì với rule này, còn trang tài liệu mô tả action là chạy được.

Thêm một chi tiết trong tài liệu. Danh sách tham số trên trang đó gọi trường này là `timestamp`, [API reference của LocationAction](https://docs.aws.amazon.com/iot/latest/apireference/API_LocationAction.html) cũng vậy. Nhưng ví dụ JSON trên cùng trang lại ghi `sampleTime`. Mình dùng `timestamp` và emulator nhận. Mình không biết ví dụ kia định ghi cách viết nào.

## Lần thử hai: Lambda cập nhật tracker

Nếu rule action không làm được thì Lambda làm được. IoT rule gọi được Lambda, và Lambda gọi được `BatchUpdateDevicePosition`. Mình viết `position-forwarder`, lệnh gọi đã đến nơi rồi hỏng ngay trong function:

```text
== limit 2: the boto3 inside the emulator's Lambda has no Amazon Location client (creating it works, the first call fails)
Unhandled
UnknownServiceError: Unknown service: 'location'. Valid service names are: sqs, sns, sts, iam, events, eventbridge, pipes, scheduler, dynamodb, logs, cloudwatchlogs, cloudwatch, apigateway, apigatewaymanagementa
```

`boto3` mà emulator cung cấp bên trong Lambda chỉ biết một danh sách service cố định, và `location` không có trong đó. Lỗi xuất hiện ở lần gọi đầu tiên chứ không phải lúc tạo client. [Tài liệu Lambda Python](https://docs.aws.amazon.com/lambda/latest/dg/lambda-python.html) nói runtime "includes the SDK for Python (Boto3)", và `boto3` trên Mac của mình (1.45.5) có client `location`. Trên AWS đây là cách làm chuẩn, còn ở đây thì không dùng được.

Probe là một Lambda dùng một lần, gọi `list_trackers()`. Dòng log của nó bị cắt ở 190 ký tự, nên danh sách dừng giữa chừng một cái tên.

## Cách vòng: một queue và một relay

Cả hai đường đều đóng, nên đường đi của vị trí thành: IoT rule, SQS, một script trên máy mình, tracker. `track_position` gửi mọi message vào `position-feed`:

```sql
SELECT *, topic(2) AS droneId FROM 'drones/+/telemetry'
```

`relay.py` đọc queue đến khi nó yên lặng, sắp các điểm theo `ts`, rồi gọi `BatchUpdateDevicePosition` một lần cho mỗi điểm:

```python
points = sorted(((json.loads(m["Body"]), m["ReceiptHandle"]) for m in msgs), key=lambda x: x[0]["ts"])
for body, _ in points:
    geo.batch_update_device_position(TrackerName=TRACKER, Updates=[{
        "DeviceId": body["droneId"], "Position": [body["lon"], body["lat"]], "SampleTime": body["ts"]}])
```

Bước sắp xếp có là vì [tài liệu SQS rule action](https://docs.aws.amazon.com/iot/latest/developerguide/sqs-rule-action.html). Trang đó nói action không hỗ trợ FIFO queue, và vì rules engine phân tán nên không có bảo đảm về thứ tự message. Geofence quyết định ENTER hay EXIT bằng cách so một vị trí với vị trí trước nó, nên thứ tự quan trọng. Mình không thử xem emulator có đảo thứ tự hay không. Sắp xếp không tốn gì, nên cứ giữ.

Trên AWS mình sẽ bỏ queue và relay, rồi đặt action `location` duy nhất vào `track_position`. Role của rule khi đó cần `geo:BatchUpdateDevicePosition` trên ARN của tracker `drone-fleet` (tài liệu yêu cầu "An IAM role that AWS IoT can assume to perform the `geo:BatchUpdateDevicePosition` operation", xem [trang này](https://docs.aws.amazon.com/iot/latest/developerguide/location-rule-action.html)), thay cho `sqs:SendMessage` lúc này không còn dùng. Thay đổi đó chưa được thử ở đây, vì lý do nói trên.

### Chuỗi gọi dừng ở đâu

Ở [phần 3](https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4), emulator cắt một chuỗi các lệnh gọi lồng nhau trong cùng tiến trình sau 3 tầng, và mình phải đặt một queue cùng một EventBridge Pipe giữa một rule và một state machine. Vì vậy mình chạy cả luồng một lần từ sớm để xem chuyện đó có lặp lại không. Không lặp lại. Chuỗi dài nhất ở đây là cập nhật tracker, đánh giá geofence, EventBridge, Lambda, rồi DynamoDB và SNS sang SQS, và nó chạy hết mà không cần queue giữa EventBridge và Lambda. `position-feed` không phải để sửa lỗi độ sâu. Nó có là vì hai giới hạn ở trên. Mình không biết vì sao chuỗi này qua được còn chuỗi ở phần 3 thì không, và mình không đi tìm quy tắc chính xác.

## Cho nó bay

![Terminal: demo.sh publish 123 điểm, relay chúng vào tracker, rồi in hai incident và số cảnh báo](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/05-drone-geofence.gif)

*Một lần chạy `demo.sh drone-01` khác trên emulator mới, nên thời gian và timestamp khác output trích bên dưới. Các con số đếm thì giống. Quay bằng [vhs](https://github.com/charmbracelet/vhs).*

```mermaid
sequenceDiagram
  participant F as fly.py
  participant T as IoT Core
  participant Q as SQS position-feed
  participant R as relay.py
  participant K as Tracker + geofence
  participant E as EventBridge
  participant L as Lambda geofence-alert
  participant S as SNS drone-alerts
  F->>T: publish 123 points
  T->>S: 12 points with alt_m above 120
  T->>Q: all 123 points
  R->>Q: read, sort by ts
  R->>K: one BatchUpdateDevicePosition per point
  K->>E: ENTER at the first point inside, EXIT at the first point after
  E->>L: Location Geofence Event
  L->>S: GEOFENCE alert, plus a DynamoDB row
```

Publish 123 điểm mất 0,8 s. `ts` vẫn tăng 2 s mỗi điểm và kết thúc đúng thời điểm hiện tại, nên đây là phát lại chứ không phải bay trực tiếp. Relay chúng vào tracker mất 2,8 s. Sau đó mình hỏi DynamoDB và queue:

```text
-- flight-incidents for drone-01 (by SampleTime):
   ENTER  DEMO-ZONE  2026-12-21T16:19:27Z
   EXIT   DEMO-ZONE  2026-12-21T16:20:25Z
== ops-inbox: alerts by alertType
   ALTITUDE: 12
   GEOFENCE: 2
```

ENTER nằm ở giây thứ 94 của chuyến bay, tức điểm đầu tiên trong 29 điểm nằm trong vùng. EXIT ở giây 152, là điểm đầu tiên sau vùng. Giữa hai dòng là 58 giây thời gian của drone, được emulator phát lại trong vài giây.

Cảnh báo độ cao đầu tiên trông thế này, là JSON của rule cộng hai trường thêm:

```text
   drone-01 alt_m=125.0 at (10.775648, 106.694262) ts=1797869913
```

### Test

File pytest có bốn test và chúng chạy xong trong 6,61 s. Mỗi lần chạy bay một drone ID mới, relay, rồi chờ có giới hạn thời gian cho các cảnh báo và chỉ giữ message của đúng drone đó trong `ops-inbox` dùng chung.

```text
tests/test_flight.py::test_exactly_one_enter_then_exit PASSED            [ 25%]
tests/test_flight.py::test_altitude_alerts_equal_points_above_limit PASSED [ 50%]
tests/test_flight.py::test_geofence_alerts_reach_ops_inbox_once PASSED   [ 75%]
tests/test_flight.py::test_geofence_sees_the_points_the_tracker_does_not_store PASSED [100%]
```

Test đầu sắp các dòng incident theo `SampleTime` và yêu cầu đúng `["ENTER", "EXIT"]`. Cái thứ hai đếm message có `alertType` là `ALTITUDE`, rồi so cả số lượng lẫn tập giá trị `ts` với các điểm fixture có `alt_m` trên 120. Cái thứ ba kiểm `ops-inbox` nhận đúng một ENTER và một EXIT, nghĩa là không có cảnh báo trùng. Phép kiểm filtering là cái cuối, và nó có phần riêng.

`destroy.sh` xóa mọi thứ, còn `leftovers.sh` đếm những gì còn lại. Sau đó cả chín dòng mình kiểm đều là 0: IoT rule, tracker, geofence collection, Lambda function, EventBridge rule, SNS topic, SQS queue, DynamoDB table và hai IAM role của mình.

## Filtering TimeBased: 9 trên 123

[Trang trackers](https://docs.aws.amazon.com/location/latest/developerguide/trackers.html) mô tả filtering `TimeBased` như sau: mọi location update đều được đánh giá với các geofence collection đã liên kết, nhưng không phải update nào cũng được lưu. Nếu update đến thường xuyên hơn mỗi 30 giây thì chỉ một update mỗi 30 giây được lưu cho mỗi device ID. Drone của mình gửi mỗi 2 giây, nên đây đúng là trường hợp trang đó nói tới. `filtering-check.py` cho một drone bay và in ra những gì tracker giữ lại:

```text
tracker PositionFiltering: TimeBased
points sent: 123 (one per 2 s, 244 s of flight)
points stored in the tracker history: 9
seconds between stored points: [30, 30, 30, 30, 30, 30, 30, 30]
points inside DEMO-ZONE: 29, stored among them: 2
ENTER SampleTime 2026-12-21T16:19:44Z  offset in flight  94 s  stored in history: False
EXIT  SampleTime 2026-12-21T16:20:42Z  offset in flight 152 s  stored in history: False
```

Chín vị trí, cách nhau đúng 30 giây, trong 123 điểm. Hai event bắn ra ở những mẫu không có trong history. Nghĩa là geofence đã đánh giá những điểm mà tracker vứt đi, đúng như trang tài liệu nói. Với cảnh báo vùng cấm, đó là phần có ích: lần băng qua biên được báo ở đúng mẫu xảy ra nó, còn history thì ngắn.

Cũng vì vậy mà hình vẽ lấy từ fixture chứ không lấy từ `get-device-position-history`. Bản đồ vẽ từ history chỉ có 9 chấm.

Mình chỉ kiểm `TimeBased`. Trang đó còn mô tả `DistanceBased`, bỏ qua các lần di chuyển dưới 30 m, và `AccuracyBased`. Drone của mình di chuyển khoảng 24 m mỗi mẫu, nên `DistanceBased` sẽ là một ca thú vị, và mình chưa chạy nó.

## Trên AWS thật thì đổi gì

Trên AWS, rule `track_position` sẽ dùng thẳng action `location` với các trường mình đã nêu ở trên. Khi đó `position-feed` và `relay.py` biến mất, role của rule đổi `sqs:SendMessage` lấy `geo:BatchUpdateDevicePosition` trên ARN của tracker `drone-fleet`, còn Lambda giữ nguyên hình dạng. Rule đó có chạy đúng như tài liệu nói hay không thì mình không biết, vì đó chính là thứ duy nhất emulator không làm.

Hai chi tiết nữa. [Tài liệu GeofenceGeometry](https://docs.aws.amazon.com/location/latest/APIReference/API_WaypointGeofencing_GeofenceGeometry.html) nói một ring của polygon cần từ 4 đỉnh trở lên với đỉnh đầu và đỉnh cuối trùng nhau, và ring ngoài phải liệt kê theo chiều ngược kim đồng hồ. `flight.py` viết đúng như vậy, còn ring theo chiều kim đồng hồ thì mình chưa thử trên emulator. Và theo [tài liệu CreateTracker](https://docs.aws.amazon.com/location/latest/APIReference/API_WaypointTracking_CreateTracker.html), event `ENTER` và `EXIT` luôn được gửi tới EventBridge, không cần `EventBridgeEnabled` cho chúng. Mình không bật nó mà event vẫn đến.

## Bài này không chứng minh điều gì

Dữ liệu là tổng hợp và đường bay là một đường thẳng. `DEMO-ZONE` là hình chữ nhật mình tự vẽ, và nó không nói gì về không phận thật. Ngưỡng 120 m là tùy ý, còn quy định thật của một đơn vị vận hành sẽ do chính đơn vị đó đặt.

Mọi con số là số của emulator. 0,8 s publish và 2,8 s relay không nói gì về IoT Core hay Location trên AWS. Mình không chạy lab này trên tài khoản thật, nên mọi câu về AWS đều đến từ các trang tài liệu mình đã dẫn, và chỗ duy nhất emulator khác chúng, tức action `location`, mình chỉ mô tả được từ phía emulator.

Lab không có dead-letter queue, không có logic retry cấp ứng dụng hay chính sách retry được cấu hình riêng, không có alarm, và relay là một script rút queue một lần chứ không phải một service. Nếu Lambda bị gọi hai lần cho một event thì bảng giữ một dòng còn inbox nhận hai cảnh báo.

<!-- sources:
Same as the English draft (evidence/aws-emulator/2026-12-21/lab-05/00 to 08) and its doc links.
-->

## Bài này trên các nền tảng khác

* [DEV.to](https://dev.to/vovanduc/123-drone-positions-in-9-stored-iot-core-and-location-geofences-on-aws-emulator-and-the-iot-3k6k): bản tiếng Anh
* [AWS Builder Center](https://builder.aws.com/content/3NxPDruxw0etAgFnZHqNqE14SQT/123-drone-positions-in-9-stored-iot-core-and-location-geofences-on-aws-emulator-and-the-iot-action-that-does-nothing): bản tiếng Anh
* [X Article](https://x.com/leebin89/article/2135922420699762791): bản tiếng Anh
