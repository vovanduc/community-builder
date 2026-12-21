# Ba bài AWS Emulator tiếp theo (phần 5–7): flycam, đàn robot, đường ống sự kiện có bằng chứng — design

**Trạng thái:** anh Đức duyệt hướng ngày 2026-12-21 («chạy lấy ý tưởng … chỉ lấy cảm hứng và ý tưởng nội dung, nhớ đừng lạc đề»). Thuộc F004 (series AWS trước đợt nộp AWS Community Builders đầu tháng 1/2027).

## Mục đích
Series AWS Emulator đã có 4 bài (cài đặt, Orders API, event-driven, semantic search). Anh Đức muốn thêm 2–3 bài có chủ đề đa dạng và nổi bật hơn một API đặt hàng. Bối cảnh lấy cảm hứng từ các dự án cá nhân của anh: flycam (chỉ mới là ý tưởng), robot Microduck trong repo `robotic`, và kiến trúc sự kiện có bằng chứng trong repo `nexus-lab`.

**Không lạc đề:** chủ đề của mỗi bài vẫn là dịch vụ AWS chạy trên AWS Emulator. Drone và robot là script Python giả lập; bài không dạy làm drone, robot hay thị giác máy tính.

## Ba bài
1. **Phần 5 — Flycam bay vào vùng cấm.** Một drone giả lập phát lại một đường bay tổng hợp ở TP.HCM, gửi số liệu bay lên AWS IoT Core. Rule IoT lọc độ cao bằng SQL. Amazon Location Service có tracker gắn geofence. Khi drone vào hoặc ra vùng cấm, EventBridge nhận sự kiện `ENTER`/`EXIT`, Lambda ghi sự cố vào DynamoDB và gửi cảnh báo qua SNS → SQS. Vùng cấm trong lab là hình minh họa, không phải vùng cấm bay chính thức; ngưỡng độ cao là do lab đặt, bài không nêu quy định pháp luật.
2. **Phần 6 — Cập nhật policy đi cho đàn 5 robot mà không làm cả đàn ngã.** Robot giả lập lấy cảm hứng từ Microduck (robot vịt chạy policy ONNX, tự quay về bản cũ khi khởi động lỗi). Device Shadow giữ trạng thái mong muốn và trạng thái robot báo về. IoT Jobs phát bản policy mới từ S3, có kiểm SHA-256, giới hạn tốc độ phát, và ngưỡng tự hủy khi robot báo lỗi. Một Lambda sau HTTP API trả báo cáo tình trạng đàn.
3. **Phần 7 — Camera thấy cần cẩu đứng chờ một giờ: đường ống sự kiện có bằng chứng.** Lấy ý tưởng từ luật "evidence-first" của `nexus-lab`, không nhắc sản phẩm của công ty nào. Bản ghi nhận diện tổng hợp vào Kinesis; Lambda tính thời gian đứng chờ theo vùng; DynamoDB ghi mỗi sự kiện đúng một lần dù Kinesis giao lại; clip bằng chứng nằm trong S3 Object Lock; Step Functions chờ người duyệt (`waitForTaskToken`) rồi mới tính chi phí. Dữ liệu tổng hợp, không có khuôn mặt hay danh tính.

## Bằng chứng khả thi (chạy thử ngày 2026-12-21, emulator 1.0.1348)
Script và kết quả: [evidence/aws-emulator/2026-12-21/spike-iot-geo-data/](../../evidence/aws-emulator/2026-12-21/spike-iot-geo-data/).
- Rule IoT `WHERE alt > 120` chỉ chuyển 2 trong 3 bản tin sang SQS.
- Shadow tự tính `delta`; named shadow chạy.
- IoT Jobs với `abortConfig`: một robot báo `FAILED`, job sang `CANCELED`, execution của robot còn lại cũng `CANCELED`.
- Tracker gắn geofence: EventBridge nhận `Location Geofence Event` với `EventType: ENTER`.
- S3 Object Lock COMPLIANCE từ chối xóa bản và rút ngắn thời hạn; DynamoDB ghi có điều kiện chặn lần ghi thứ hai; Kinesis → Lambda chạy; Step Functions `waitForTaskToken` chờ ở `RUNNING` rồi `SUCCEEDED` sau `SendTaskSuccess`.
- Chỗ khác AWS đã thấy một lần (phải kiểm lại trong lab trước khi đưa vào bài): rule không nhận topic `shadow/update/delta`; placeholder presigned URL trong tài liệu job không được thay; action `dynamoDBv2` của rule ghi 0 item; Timestream báo `AmbiguousService`; Rekognition trả nhãn giả; MediaConvert bỏ qua lệnh cắt đoạn.

## Quyết định
- **Code ở repo public `vovanduc/aws-emulator-labs`**, thư mục `05-drone-geofence/`, `06-robot-fleet-ota/`, `07-evidence-pipeline/`, cùng khuôn với lab 02–04 (`deploy.sh`, `destroy.sh`, pytest, README, bash + AWS CLI, Lambda Python 3.12).
- **Đánh số phần 5–7 trong series "AWS Emulator hands-on".** Bài Lambda gọi Bedrock thật ([plan cũ](../plans/2026-12-21-bai-5-lambda-bedrock.md)) chạy trên tài khoản AWS thật nên đứng ngoài series này và không giữ số 5.
- **Mỗi bài có Lambda hoặc EventBridge trên luồng chính**, để bài tính vào hạng mục Serverless của đơn AWS CB (chương trình không có hạng mục IoT).
- **Quy trình:** đi đủ 10 bước của [article-pipeline](../../knowledge/runbooks/article-pipeline.md). Không đăng khi anh chưa duyệt preview.
- **Hình cho X:** phần 5 có bản đồ đường bay đổi màu khi vào vùng cấm; phần 6 có bảng trạng thái đàn robot trong terminal; phần 7 có sơ đồ trạng thái sự kiện.

## Phương án đã cân nhắc
- Ballbot ghi IMU vào data lake (Kinesis → Firehose → S3 → Athena): chạy được, nhưng bị thay bằng phần 7 vì phần 7 gần trục "vận hành đáng tin cậy" hơn và dùng ý tưởng anh đang làm.
- Drone quay highlight bóng đá bằng MediaConvert: không làm được trên emulator vì emulator bỏ qua lệnh cắt.
- Nhận diện ảnh bằng Rekognition: không làm được vì emulator trả nhãn giả.
- Timestream cho dữ liệu cảm biến: emulator báo `AmbiguousService`.

## Không làm
- Không dùng dữ liệu bay, video hay ảnh thật; không nhận diện người.
- Không nêu quy định cấm bay hay độ cao bay hợp pháp ở Việt Nam.
- Không nhắc ONOTO/ONX trong bài; không chép nội dung repo private `nexus-lab`.
- Không dùng emulator để kiểm tra bảo mật.
