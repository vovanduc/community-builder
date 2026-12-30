---
type: domain
title: AWS Emulator — giả lập API AWS chạy local
description: AWS Emulator làm được gì, chỗ nào khác AWS thật, cách cài trên máy này, và vì sao không host nó làm lab dùng chung.
tags: [aws, emulator, lab, testing]
timestamp: 2026-12-21T00:00:00Z
resource: https://github.com/aws/aws-emulator
---
# Là gì
AWS Emulator là bản giả lập API AWS chính thức của AWS, viết bằng Rust. Mã nguồn theo giấy phép CC0, riêng thư mục `vendor/` theo Apache 2.0. Nó chạy local, không cần tài khoản AWS, và phục vụ mọi dịch vụ trên một endpoint HTTPS (`127.0.0.1:9297`). Repo được tạo ngày 2026-09-11, ra bản đầu tiên ngày 2026-11-07, và ra nhiều bản mỗi ngày. Repo không nhận pull request, vì agent AI của AWS tự cập nhật emulator theo AWS. Telemetry bật mặc định; tắt bằng `--telemetry off`.

# Số liệu đã đo (v1.0.1111, 2026-12-07)
- Trả lời 456/456 dịch vụ của boto3 1.44.19. 18.073 trên 20.572 thao tác kiểm được (87,9%) có code xử lý.
- Fidelity chính thức: 85,8% trong 53.816 bài test đạt. CloudFormation 36,3%, Bedrock Runtime 69,2%, DynamoDB 94,5%, S3 89,1%, Lambda 85,3%.
- Chi tiết và script: [evidence/aws-emulator/2026-12-07-chay-thu-toan-bo.md](../../evidence/aws-emulator/2026-12-07-chay-thu-toan-bo.md).

# Số liệu và hành vi đo lại trên v1.0.1344 (2026-12-21)
Log nằm ở [evidence/aws-emulator/2026-12-21/](../../evidence/aws-emulator/2026-12-21/). Ba bài đã đăng và repo lab: [evidence/blog/2026-12-21-aws-emulator-series-devto.md](../../evidence/blog/2026-12-21-aws-emulator-series-devto.md).
- **Fidelity:** 80,1% (55.752 trên 69.622 bài test), tính từ `scores.json.gz` của bản 1.0.1344. AWS dặn chỉ so điểm khi cùng phiên bản bộ test, nên không so con số này với 85,8% của bản 1111.
- **Lambda runtime:** là `CPython 3.12.0 with rustc` do emulator mang theo. Trong container không có `python3`. `boto3` bên trong Lambda là bản rút gọn `1.0.0`, chỉ có `client`, `resource` và `Session`. Hàm báo `x86_64` dù máy chủ là arm64.
- **File của máy chủ:** trong bản Docker, `open('/etc/passwd')` và `os.listdir('/')` trả `OSError: [Errno 38]`. Trang security vẫn ghi rằng code không được cô lập, và hai lệnh lỗi không phải ranh giới bảo mật. Vẫn chỉ chạy code tin được.
- **Giới hạn chuỗi gọi 3 tầng:** chuỗi HTTP API → Lambda → `PutEvents` → rule → Step Functions → task bị dừng với `States.Runtime` ("a chain of in-process calls already 3 deep"). Cùng chuỗi ngắn hơn một tầng thì chạy. Tài liệu không ghi giới hạn này (0 kết quả trên 15 trang user guide). Cách tránh: đặt SQS và EventBridge Pipe giữa rule và state machine.
- **Thiếu queue policy là lỗi âm thầm:** SNS → SQS và EventBridge → SQS khi thiếu policy vẫn trả thành công (`FailedEntryCount: 0`), nhưng message không tới. Emulator ghi cảnh báo "withheld" vào log, và EventBridge tăng metric `FailedInvocations`. Role Step Functions thiếu trust `states.amazonaws.com` thì `create-state-machine` vẫn thành công, và lỗi chỉ lộ ra khi execution chạy.
- **API Gateway → Lambda thiếu `lambda add-permission`:** mọi route trả `500`, và log emulator ghi lý do.
- **Docker trên macOS:** image dựng từ Dockerfile của AWS build trong 49 giây và nặng 457 MB. Mỗi emulator chiếm cổng chính cộng 20 cổng kế tiếp, nên hai emulator chạy cùng lúc phải cách nhau hơn 20 cổng.
- **CI:** gói `.deb` amd64 chạy được trên `ubuntu-latest` của GitHub Actions.

# Hành vi đo trên v1.0.1348 (2026-12-21, lab 05–07)
Log nằm ở `evidence/aws-emulator/2026-12-21/lab-05/`, `lab-06/`, `lab-07/` và `spike-iot-geo-data/`. Mỗi điểm dưới đây có script tái hiện trong repo lab (`emulator-limits.sh`, `emulator-gaps.sh`, `behavior-checks.sh`). Reviewer GPT-6.1 Sol đã chạy lại trên emulator riêng và đối chiếu với docs AWS. Không điểm nào được thử trên AWS thật.
- **IoT Core, chạy đúng:** rule SQL có `WHERE` và `topic(2)` lọc đúng. Action SQS và SNS chạy. Device Shadow tự tính `delta`; named shadow chạy.
- **IoT Core, khác docs:** action `location` của rule nhận lệnh nhưng không lưu vị trí nào. Action `dynamoDBv2` ghi 0 item (thấy một lần ở spike, chưa tìm nguyên nhân). Rule không nhận topic `$aws/things/+/shadow/update/delta` và `update/accepted`.
- **IoT Jobs:** `abortConfig` chỉ hủy execution đang `QUEUED`; execution `IN_PROGRESS` vẫn chạy (khớp docs). Placeholder `${aws:iot:s3-presigned-url-v2:…}` không được thay. `jobExecutionsRolloutConfig` được nhận, nhưng `describe-job` trả `{}` và 5 execution có cùng `queuedAt`. Sau abort, `reasonCode` và `comment` là `null`.
- **Lambda trong emulator:** boto3 rút gọn không có client `location` (`UnknownServiceError: Unknown service: 'location'`). Lambda không gọi được Amazon Location; lab 05 phải chuyển vị trí qua SQS rồi một script trên máy.
- **Amazon Location:** tracker gắn geofence collection phát `Location Geofence Event` (`ENTER`/`EXIT`) sang EventBridge. Lọc `TimeBased` khớp docs: gửi 123 điểm cách nhau 2 giây thì lưu 9 điểm cách nhau 30 giây, nhưng geofence vẫn được đánh giá trên các điểm không lưu.
- **Kinesis → Lambda:** event source mapping chạy. Tắt rồi bật lại mapping không phát lại từ `TRIM_HORIZON`; xóa rồi tạo mapping mới thì phát lại sau khoảng 4 giây.
- **Step Functions:** `StartExecution` trùng tên trả `ExecutionAlreadyExists` khi input khác hoặc execution đã đóng (khớp docs). `waitForTaskToken` qua SQS chạy.
- **S3 Object Lock COMPLIANCE:** xóa version và rút ngắn retention đều bị `AccessDenied`; hết hạn thì xóa được. Bucket bật Object Lock phải chờ hết hạn rồi xóa từng version và delete marker.
- **Giới hạn chuỗi gọi 3 tầng** không chặn lab 05 (tracker → EventBridge → Lambda → DynamoDB/SNS → SQS) và lab 07. Chưa biết bước nào reset bộ đếm.
- **Không dùng được cho lab:** Rekognition trả nhãn giả ("Face/Person 66%" cho một ảnh trừu tượng). MediaConvert báo `COMPLETE` nhưng bỏ qua lệnh cắt đoạn. Timestream báo `AmbiguousService`.

# Hành vi đo trên v1.0.1344 (2026-12-24, spike và lab 08)
Log: [evidence/aws-emulator/2026-12-24/spike/](../../evidence/aws-emulator/2026-12-24/spike/README.md) và `evidence/aws-emulator/2026-12-24/lab-08/`.
- **WebSocket API chạy như AWS:** `$connect`/`$disconnect`/`$default` gọi Lambda; `post_to_connection` từ trong Lambda (endpoint `https://<domainName>/<stage>`) và từ máy đều tới client; sau khi client đóng thì `GoneException` 410; id bịa thì 400. Lambda `$connect` lỗi thì handshake trả HTTP 500 và log emulator ghi "the connection request's integration produced no reply".
- **Không dừng vòng lặp đệ quy:** Lambda → SQS → chính Lambda đó chạy mãi (15.444 lần trong 60 giây) dù `get_function_recursion_config` trả `Terminate`. AWS dừng sau khoảng 16 lần ([docs](https://docs.aws.amazon.com/lambda/latest/dg/invocation-recursion.html)). Bài về vòng lặp chỉ dẫn được docs cho con số 16, không chiếu được trên emulator.
- **SQS → Lambda khớp docs:** lỗi trong hàm làm cả batch hiện lại; `ReportBatchItemFailures` chỉ trả message hỏng; DLQ sau `maxReceiveCount`; tạo mapping khi timeout hàm lớn hơn visibility timeout bị từ chối; đổi `FunctionResponseTypes` bằng `update-event-source-mapping` có hiệu lực ngay; `start-message-move-task` chuyển message từ DLQ về queue gốc.
- **Concurrency không giống AWS:** batch size 1, 20 message, hàm ngủ 1 giây → tối đa 18 lượt chồng nhau; batch size 10 → 2. AWS bắt đầu với 5 batch đồng thời ([docs](https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-scaling.html)). 20 lần gửi trùng song song qua API được gom vào 2–3 lần gọi, nên cuộc đua kiểm-rồi-ghi không tự xảy ra; lab 08 phải ép bằng điểm dừng `RACE_BARRIER`.
- Tên biến môi trường Lambda 1 ký tự (`Q`) bị từ chối, giống AWS.
- **Metric của event source mapping (2026-12-30):** bật `MetricsConfig: EventCount` thì CloudWatch có `PolledEventCount`, `InvokedEventCount` và `DeletedEventCount`, nhưng không có datapoint `FailedInvokeEventCount` khi một batch hỏng một phần. Đừng dùng emulator để thử cảnh báo dựa trên metric này ([số đo](../../evidence/aws-emulator/2026-12-30/failed-invoke-event-count/README.md)).

# Hành vi cần nhớ khi viết bài lab
- **Bedrock không chạy mô hình.** `Converse` và `InvokeModel` trả về đúng khung câu trả lời và đếm token, nhưng text là "No language model runs in this emulator". Bài AI cần inference thật thì phải dùng Bedrock thật hoặc một mô hình chạy local.
- **Lambda chạy code thật** (python, nodejs, java, dotnet, ruby), ngay trong tiến trình emulator. Ghi chú này đo trên v1.0.1111. Trên v1.0.1344 bản Docker, các lệnh đọc file của máy chủ trả `Errno 38` (xem mục ở trên). Trang security vẫn ghi rằng code không được cô lập.
- **Quyền giữa các dịch vụ được kiểm như AWS:** resource policy của Lambda (Function URL, API Gateway, EventBridge), queue policy của SQS khi nhận từ SNS, trust policy của role, quyền ghi log của execution role. Thiếu quyền thì lỗi giống AWS. Nhưng emulator không bao giờ từ chối key của chính nó, nên không dùng nó để kiểm tra bảo mật.
- **DynamoDB TTL xóa item hết hạn trong khoảng 10 giây.** AWS có thể mất đến vài ngày.
- **EC2 và ECS chỉ mô phỏng ở mức API.** Instance hiện `running`, task hiện `RUNNING`, nhưng chưa kiểm có container hay máy ảo chạy thật.
- **Tài nguyên có endpoint riêng** (Function URL, API Gateway, CloudFront, RDS) nhận một cổng ngẫu nhiên trên `127.0.0.1`. RDS PostgreSQL mở cổng TCP thật.
- **Trạng thái nằm trong RAM.** Dừng emulator là mất hết; key và chứng chỉ sinh mới mỗi lần khởi động.
- **Một tài khoản (`000000000000`) và một Region cho mỗi emulator.**
- **S3:** dùng `127.0.0.1` trong endpoint, không dùng `localhost`, để SDK đặt bucket trong path. S3 Control không tới được emulator.

# Cài trên máy này (macOS, Apple silicon)
Emulator chỉ chạy native trên Linux. Trên Mac có hai cách. Cách thứ nhất là Docker, theo Dockerfile trong tài liệu (AWS không phát hành image dựng sẵn). Cách này đã chạy được ngày 2026-12-21 qua Docker của Kiri, và là cách dùng trong repo lab (`emulator/start.sh`, `emulator/env.sh`). Cách thứ hai đã chạy được ngày 2026-12-07: `kiri machine create awsemu --distro fedora --systemd`, chạy `sudo dnf upgrade -y --refresh` trước để tránh xung đột gói `expat`, rồi cài `aws-emulator-aarch64.rpm`. Thư mục `/Users` của Mac được mount vào Kiri machine. Kiri machine không publish cổng ra macOS.

# Vì sao không host làm lab dùng chung
Tài liệu bảo mật yêu cầu giữ emulator riêng tư và không mở cổng ra internet. Code Lambda chạy với quyền của user trên máy chủ. Mọi người dùng chung một tài khoản, và các cổng tài nguyên không kiểm tra chữ ký. Chứng chỉ TLS chỉ cấp cho localhost. URL tài nguyên luôn trỏ về `127.0.0.1`, và không có tùy chọn đổi tên host. Hướng an toàn là mỗi người đọc một môi trường riêng, ví dụ devcontainer kèm GitHub Codespaces. Phân tích đầy đủ: [docs/specs/2026-12-07-aws-emulator-lab-hosting-research.md](../../docs/specs/2026-12-07-aws-emulator-lab-hosting-research.md).

# Liên quan
[AWS programs](aws-programs.md) · [ADR 0002 — xương sống](../decisions/0002-single-technical-spine.md)
