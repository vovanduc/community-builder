---
title: "Abort một job chỉ hủy con robot chưa kịp chạy: OTA cho 5 robot bằng IoT Jobs trên AWS Emulator, và bốn chỗ nó khác tài liệu"
date: 2026-12-21
status: draft
lang: vi
platform: Viblo
source_en: "https://dev.to/vovanduc/a-job-abort-cancels-only-the-robot-that-hadnt-started-an-ota-rollout-to-5-robots-with-iot-jobs-on-6g0"
series: "AWS Emulator series, phần 6"
tags: [aws, iot, devops, python]
code_rev: ""
---

*Phần 6 của series về [AWS Emulator](https://docs.aws.amazon.com/emulator/latest/userguide/), emulator chính thức chạy local cho các API của AWS. [Phần 1](https://dev.to/vovanduc/aws-emulator-on-my-mac-49-s-to-build-801-fidelity-and-all-state-lost-on-stop-5f3p) cài đặt nó, [phần 2](https://dev.to/vovanduc/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator-5cj1) dựng một Orders API, [phần 3](https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4) biến nó thành event-driven rồi cố ý làm hỏng, còn [phần 4](https://dev.to/vovanduc/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-4ph8) dựng tìm kiếm theo ngữ nghĩa. Phần này đẩy một policy đi bộ mới xuống năm con robot giả lập.*

Mình muốn xem một đợt cập nhật over-the-air sẽ ra sao khi hỏng giữa chừng. Nên mình dựng năm con robot, `duck-01` đến `duck-05`, rồi gửi cho chúng bản `walk-v3` theo một kịch bản mình cố định từ trước: hai con thành công, hai con thất bại, một con chưa kịp chạy. Job tự abort ở lần thất bại thứ hai. Đây là đàn robot ngay sau đó:

```text
job rollout-20261221T162316-walk-v3: CANCELED  canceled=1 succeeded=2 failed=2
robot    battery  reported  desired   delta     execution    reason
duck-01      92%  walk-v3   walk-v3   -         SUCCEEDED    
duck-02      88%  walk-v3   walk-v3   -         SUCCEEDED    
duck-03      75%  walk-v2   walk-v3   walk-v3   FAILED       policy failed to boot, kept the old one
duck-04      64%  walk-v2   walk-v3   walk-v3   FAILED       policy failed to boot, kept the old one
duck-05      51%  walk-v2   walk-v3   walk-v3   CANCELED     
```

Trong bảng này có ba điều dễ hiểu sai. Abort chỉ hủy đúng một execution, của `duck-05`, vì đó là execution duy nhất còn ở trạng thái `QUEUED`. Hai con đã cài `walk-v3` vẫn giữ nguyên bản đó, nghĩa là abort không phải rollback. Còn hai con thất bại vẫn báo `walk-v2`, và việc đó không phải do job. Script robot của mình đơn giản là không ghi version mới vào shadow nếu policy không boot được.

![Terminal: fleet_table.py trước và sau rollout walk-v2, rồi rollout walk-v3 bị hủy](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/06-robot-fleet-ota.gif)

*Cả hai rollout trong bài, quay bằng [vhs](https://github.com/charmbracelet/vhs) ở một lần chạy khác trên emulator mới, nên tên job khác các bảng trong bài.*

Mình chạy mọi thứ vào ngày 2026-12-21 trên AWS Emulator `1.0.1348`, trong Docker image, trên một chiếc Mac chip Apple. Code nằm ở [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), thư mục `06-robot-fleet-ota/`. Mấy con robot là script Python, lấy cảm hứng từ các robot hai chân mã nguồn mở cỡ nhỏ chạy policy ONNX để đi bộ và giữ lại bản cũ khi bản mới không boot được. Các file `.onnx` chỉ là vài byte giả như `FAKE-ONNX walk-v2`. Bài này không nói gì về một con robot hay một sản phẩm thật nào.

Trong lúc làm mình gặp bốn chỗ emulator làm khác với những gì tài liệu AWS mô tả. Mỗi chỗ đều có một lệnh để chạy lại, và mình để chúng ở gần cuối bài.

## Các mảnh ghép

Hai tính năng của AWS IoT làm phần việc chính. [Device Shadow](https://docs.aws.amazon.com/iot/latest/developerguide/iot-device-shadows.html) là một JSON document cho mỗi thing, có phần `reported` (robot nói nó đang chạy gì) và phần `desired` (operator muốn nó chạy gì). Khi hai phần khác nhau, shadow thêm một `delta` chứa các giá trị lệch. IoT Jobs thì phát các tác vụ chạy một lần. Một job có document, danh sách target và một execution cho mỗi target, mỗi execution đi qua `QUEUED`, `IN_PROGRESS` rồi một trạng thái cuối.

```mermaid
flowchart LR
  OP["rollout.py<br/>operator<br/>ký URL cục bộ"] -->|"desired = walk-v3"| SH[("Device Shadow<br/>mỗi robot một cái")]
  OP -->|"version, SHA-256,<br/>URL đã ký"| JOB["IoT Job<br/>rollout + abort config"]
  S3[("S3<br/>robot-policies")] -. "đọc file<br/>để băm" .-> OP
  JOB -->|"start-next-pending-<br/>job-execution"| R["robot.py<br/>duck-01 ... duck-05"]
  R -->|"tải file, SHA-256,<br/>boot test"| S3
  R -->|"SUCCEEDED hoặc FAILED<br/>+ lý do"| JOB
  R -->|"reported = policy mới<br/>chỉ khi thành công"| SH
  SH --> T["fleet_table.py<br/>đọc shadow và execution"]
  JOB --> T
```

`deploy.sh` có ba bước. Nó tạo bucket `robot-policies-000000000000` với `walk-v1.onnx`, `walk-v2.onnx` và `walk-v3.onnx`, rồi thing group `ducks` với năm thing, rồi mỗi robot một shadow báo `walk-v1` và mức pin. Script in 16 ký tự hex đầu của SHA-256 mỗi file, và `walk-v2` bắt đầu bằng `be5daec9eb020702`. Lab này không có Lambda và không có HTTP API. `fleet_table.py` đọc shadow và job execution bằng SDK, và đó cũng là thứ tạo ra các bảng trong bài.

## Một lần rollout, từng bước

`rollout.py` làm ba việc. Nó ghi `desired` vào mọi shadow. Nó đọc file từ S3 và băm. Và nó tạo một job cho cả nhóm với cấu hình rollout và abort này:

```python
ABORT = {"criteriaList": [{"failureType": "FAILED", "action": "CANCEL",
                           "thresholdPercentage": 35, "minNumberOfExecutedThings": 4}]}
ROLLOUT = {"maximumPerMinute": 2}
```

Phía robot là `robot.py`. Nó xin job pending kế tiếp, tải file, so hash, chạy boot check rồi báo kết quả. Đoạn quan trọng nằm ở cuối:

```python
        digest = hashlib.sha256(r.content).hexdigest()
        if digest != doc["sha256"]:
            status, reason = "FAILED", f"sha256 mismatch: expected {doc['sha256'][:12]}, got {digest[:12]}"
        elif fail or not r.content.startswith(b"FAKE-ONNX"):  # the lab's "policy boots" check
            status, reason = "FAILED", "policy failed to boot, kept the old one"
...
    if status == "SUCCEEDED":
        fleet.put_state(thing, reported={"policy": doc["policy"]})
```

Cái `if` đó chính là toàn bộ hành vi "giữ bản cũ". Job không biết gì về nó. `--fail` làm boot check thất bại, và đó là cách mình có một con robot hỏng một cách tất định.

Kịch bản đầu tiên là kịch bản dễ. `walk-v2` đi ra và robot nào cũng thành công:

```text
job rollout-20261221T162313-walk-v2: COMPLETED  succeeded=5
robot    battery  reported  desired   delta     execution    reason
duck-01      92%  walk-v2   walk-v2   -         SUCCEEDED    
duck-02      88%  walk-v2   walk-v2   -         SUCCEEDED    
duck-03      75%  walk-v2   walk-v2   -         SUCCEEDED    
duck-04      64%  walk-v2   walk-v2   -         SUCCEEDED    
duck-05      51%  walk-v2   walk-v2   -         SUCCEEDED    
```

Test pytest `test_walk_v2_reaches_every_robot` kiểm đúng những điều này và thêm một điều nữa: mức pin trong mỗi shadow vẫn còn đó, vì update shadow là merge vào document chứ không thay thế nó.

## Abort

Luật abort nói: hủy job khi `FAILED` chạm 35% số execution, sau khi ít nhất 4 robot đã execute. Mình sắp thứ tự chạy để các con số tất định. Sau khi `duck-01` và `duck-02` thành công còn `duck-03` thất bại, bảng cho thấy:

```text
job rollout-20261221T162316-walk-v3: IN_PROGRESS  succeeded=2 failed=1 queued=2
```

Một lần thất bại trên ba execution đã xong là 33%, dưới ngưỡng, nên job chạy tiếp. Rồi `duck-04` thất bại, thành 2 trên 4, tức 50%, và job đã là `CANCELED` khi mình đọc bảng sau đó một giây. `duck-05` chưa bao giờ được khởi động, và khi mình chạy script của nó thì nhận được:

```text
duck-05: no pending job
```

```mermaid
sequenceDiagram
  participant O as rollout.py
  participant J as IoT Job
  participant R1 as duck-01, duck-02
  participant R3 as duck-03, duck-04
  participant R5 as duck-05
  O->>J: tạo job (abort: FAILED >= 35%, tối thiểu 4 đã execute)
  J-->>R1: SUCCEEDED, SUCCEEDED
  Note over R1: reported = walk-v3
  J-->>R3: FAILED (1 trên 3 đã xong, 33%)
  J-->>R3: FAILED (2 trên 4 đã xong, 50%)
  J->>J: abort kích hoạt, job CANCELED
  J-->>R5: execution QUEUED -> CANCELED
  Note over R3: reported vẫn là walk-v2
```

Tài liệu mô tả mẫu số theo hai cách. [Tài liệu API của `AbortCriteria`](https://docs.aws.amazon.com/iot/latest/apireference/API_AbortCriteria.html) mô tả `minNumberOfExecutedThings` là số thing tối thiểu phải "receive job execution notifications" trước khi job có thể bị abort. [Hướng dẫn cấu hình job](https://docs.aws.amazon.com/iot/latest/developerguide/job-configurations-api.html) thì nói về "completed job executions" và tính phần trăm trên các execution đã hoàn tất. Lab này không phân biệt được hai cách đọc. Với 35%, lần thất bại đầu là 33% của ba execution đã xong còn lần thứ hai là 50% của bốn, nên lần đầu vẫn dưới ngưỡng và lần thứ hai vượt ngưỡng, đọc kiểu nào cũng vậy. Mình nói được emulator đã làm gì. Mình chưa kiểm tra AWS làm gì, với những con số này hay với bất kỳ con số nào khác.

Abort chỉ đụng tới các execution `QUEUED`. Với trường hợp một robot đang cập nhật dở, [trang cấu hình job](https://docs.aws.amazon.com/iot/latest/developerguide/jobs-configurations-details.html) nói rằng khi điều kiện abort được thỏa, chỉ execution `QUEUED` bị hủy còn `IN_PROGRESS` thì không. Test `test_abort_does_not_cancel_an_execution_already_in_progress` đưa `duck-05` vào trạng thái `IN_PROGRESS` trước các lần thất bại rồi assert nó vẫn như vậy sau đó. Test đã pass, nên ở điểm này emulator khớp với tài liệu.

## Delta, và đưa đàn robot về lại

Sau abort, `desired` vẫn là `walk-v3` trên mọi robot. Mình cố ý để vậy. Ba con chưa từng cài nó là `duck-03`, `duck-04` và `duck-05` hiện `walk-v3` trong `delta`:

```text
{"desired":{"policy":"walk-v3"},"reported":{"policy":"walk-v2","battery_pct":75},"delta":{"policy":"walk-v3"}}
```

Đó là shadow của `duck-03`. Delta khác rỗng nghĩa là "robot này chưa đạt điều operator yêu cầu". Điều đó đúng, và nó sẽ còn đúng cho tới khi có người quyết định xử lý. Mình không chép `walk-v3` sang `reported` để bảng trông sạch.

`rollout.py --restore walk-v2` chính là quyết định đó. Nó đặt `desired` về `walk-v2` cho cả đàn, và `duck-03` đến `duck-05` có delta rỗng ngay lập tức vì chúng chưa từng rời khỏi bản đó. `duck-01` và `duck-02` đã cài `walk-v3`, nên giờ chúng lệch với `desired`. Script tạo job thứ hai, chỉ cho hai con này:

```text
job restore-20261221T162321-walk-v2: IN_PROGRESS  queued=2
robot    battery  reported  desired   delta     execution    reason
duck-01      92%  walk-v3   walk-v2   walk-v2   QUEUED       
duck-02      88%  walk-v3   walk-v2   walk-v2   QUEUED       
duck-03      75%  walk-v2   walk-v2   -         -            
duck-04      64%  walk-v2   walk-v2   -         -            
duck-05      51%  walk-v2   walk-v2   -         -            
```

Sau khi hai con chạy xong, job là `COMPLETED  succeeded=2` và mọi delta đều rỗng. Job restore không có abort config, vì nó không nên tự hủy giữa chừng.

## Hai cách robot từ chối một file

Hash sai là cách thứ nhất. Mình tạo một job có document mang 64 số 0 làm SHA-256 rồi chạy `duck-01`:

```text
duck-01: FAILED sha256 mismatch: expected 000000000000, got be5daec9eb02
```

Shadow của nó vẫn là `walk-v2`. Cách thứ hai là URL hết hạn, và nó xuất phát từ một cách né. Tài liệu nói job document có thể chứa một placeholder, và AWS IoT thay nó bằng presigned S3 URL khi robot xin document. Emulator không làm vậy, như phần sau sẽ cho thấy. Nên `rollout.py` tự ký URL, thời hạn mặc định một giờ, và URL đó phải sống lâu hơn cả đợt rollout. Mình tạo một URL sống một giây rồi chờ hai giây:

```text
duck-01: FAILED download failed: HTTP 403
```

Emulator có kiểm tra hạn dùng, và đó là cách một đợt rollout chậm sẽ bắt đầu làm robot thất bại. Bản đầu tiên của thông báo này là nguyên văn exception, và nó chép cả URL đã ký, gồm credential lẫn chữ ký, vào status details của job execution. Giờ robot chỉ báo `HTTP 403`.

## Bốn chỗ khác tài liệu

`./emulator-gaps.sh` tái hiện ba chỗ đầu và tự dọn sau khi chạy. Chỗ thứ tư chỉ cần một lệnh sau rollout walk-v3.

**1. Placeholder không được thay.** [Tài liệu jobs](https://docs.aws.amazon.com/iot/latest/developerguide/create-manage-jobs.html) đưa ra `${aws:iot:s3-presigned-url-v2:https://s3.region.amazonaws.com/bucket/key}` làm placeholder và nói rằng khi thiết bị xin job document, AWS IoT tạo presigned URL và thay vào. Mình tạo một job với placeholder đó cùng một `presignedUrlConfig`, rồi gọi `start-next-pending-job-execution` như robot sẽ làm:

```text
{"policy":"walk-v2","url":"${aws:iot:s3-presigned-url-v2:https://s3.us-east-1.amazonaws.com/robot-policies-000000000000/walk-v2.onnx}"}
RESULT: placeholder was NOT replaced
```

**2. Cấu hình rollout được nhận nhưng `describe-job` không trả lại.** [Tài liệu API](https://docs.aws.amazon.com/iot/latest/apireference/API_JobExecutionsRolloutConfig.html) mô tả `maximumPerMinute` là số thing tối đa được thông báo về một job đang chờ mỗi phút. Mình tạo job cho năm robot với `maximumPerMinute=1` rồi liệt kê execution sau ba giây. Cả năm đã tồn tại, cùng một timestamp:

```text
   5 2026-12-21T23:23:37+07:00
```

`describe-job` trả `{}` cho `jobExecutionsRolloutConfig`. Ở lần kiểm đầu nó cũng trả `{}` cho `presignedUrlConfig`. Mình chỉ đo timestamp, và không biết emulator có áp tốc độ theo cách nào khác không. Điều mình nói được là tốc độ mình yêu cầu không để lại dấu vết ở cả hai chỗ.

**3. Rule không thấy shadow topic.** [Trang MQTT của shadow](https://docs.aws.amazon.com/iot/latest/developerguide/device-shadow-mqtt.html) nói AWS IoT publish một state document lên `$aws/things/<thing>/shadow/update/delta` khi `desired` và `reported` khác nhau, còn [trang FROM clause](https://docs.aws.amazon.com/iot/latest/developerguide/iot-sql-from.html) nói rule chạy với mỗi message trên topic khớp filter của nó. Mình tạo ba rule gửi vào cùng một SQS queue: một rule trên topic delta, một trên `update/accepted`, và một trên topic thường `robots/+/hello`. Shadow có delta. Queue nhận một message:

```text
the shadow itself has a delta:
{"desired":{"policy":"walk-v2"},"reported":{"policy":"walk-v1"},"delta":{"policy":"walk-v2"}}
messages that reached the queue in 8 s, by rule (count, rule):
   1 custom
```

Rule trên topic thường là đối chứng, và nó đã chạy. Mình không chạy cái này trên AWS, nên thứ mình so sánh là tài liệu. Đó là lý do bảng đàn robot đọc shadow trực tiếp thay vì chờ một sự kiện delta.

**4. Abort không để lại lý do.** [Trang CLI về jobs](https://docs.aws.amazon.com/iot/latest/developerguide/manage-job-cli.html) nói rằng khi một job bị hủy vì thỏa điều kiện của `AbortConfig`, service tự điền giá trị cho `comment` và `reasonCode`. Sau khi job walk-v3 là `CANCELED`:

```text
{"status":"CANCELED","reasonCode":null,"comment":null,"abortConfig":{"criteriaList":[{"failureType":"FAILED","action":"CANCEL","thresholdPercentage":35.0,"minNumberOfExecutedThings":4}]}}
```

Nếu công cụ của bạn quyết định làm gì dựa vào `reasonCode` thì trên emulator nó không có gì để đọc.

## Test

Bảy test pass trong 4,28 s trên emulator. Mỗi test reset đàn robot trước (xóa mọi job `rollout-*` và `restore-*` rồi seed lại shadow), nên không test nào phụ thuộc test khác. Chúng bao phủ kịch bản A, lịch walk-v3, delta sau đó, con robot `IN_PROGRESS` được dàn dựng, restore, hash sai và URL hết hạn. `./destroy.sh` xóa job, shadow, thing, group và bucket, và sau đó `list-things`, `list-thing-groups`, `list-jobs`, `list-topic-rules`, `list-buckets` và `list-queues` đều trả về rỗng. Role còn lại trong `list-roles` chỉ là hai service-linked role mà emulator có sẵn khi khởi động.

## Bài này không chứng minh gì

Mấy con robot là script, và chúng nói chuyện với HTTP data plane (`iot-data`, `iot-jobs-data`) chứ không phải MQTT. Boot check là một cờ cộng với việc kiểm chuỗi `FAKE-ONNX`, nên nó không nói gì về chuyện một policy thật có load được không. Mình không ký artifact, nên kiểm tra toàn vẹn duy nhất là SHA-256 đi cùng URL trong một job document. Ai sửa được document thì sửa được cả hai. Mình cũng không gắn IoT policy cho robot, và AWS dặn không dùng emulator để test bảo mật.

Với `maximumPerMinute: 2`, lịch walk-v3 sẽ kéo dài vài phút trên một service thật sự áp tốc độ, nên mình chưa chứng minh được cùng test đó pass trên AWS. Các con số abort đúng với cả hai cách đọc tài liệu, nhưng mình chỉ chạy chúng ở đây.

## Bài này trên các nền tảng khác

* [DEV.to](https://dev.to/vovanduc/a-job-abort-cancels-only-the-robot-that-hadnt-started-an-ota-rollout-to-5-robots-with-iot-jobs-on-6g0): bản tiếng Anh
* [AWS Builder Center](https://builder.aws.com/content/3NxT2QtL3m0leJSTPBP90V6LAyv/a-job-abort-cancels-only-the-robot-that-hadnt-started-an-ota-rollout-to-5-robots-with-iot-jobs-on-aws-emulator-and-four-places-it-differs-from-the-docs): bản tiếng Anh
* [X Article](https://x.com/leebin89/article/2135932052520525993): bản tiếng Anh
