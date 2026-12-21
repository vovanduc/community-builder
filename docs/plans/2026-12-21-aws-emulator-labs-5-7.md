# Phần 5–7 series AWS Emulator — plan

> **Cho agent thi công:** mỗi lab là một task độc lập, do một worker làm từ đầu đến cuối (lab, log, nháp EN + VI). Điều phối viên làm phần tích hợp: CI, clip, video, review, đăng.

**Mục tiêu:** ba lab chạy được trong `vovanduc/aws-emulator-labs` và ba bài EN + VI có số liệu lấy từ log chạy thật.
**Spec:** [docs/specs/2026-12-21-aws-emulator-labs-5-7-design.md](../specs/2026-12-21-aws-emulator-labs-5-7-design.md). Quy trình: [article-pipeline](../../knowledge/runbooks/article-pipeline.md).

## Ràng buộc chung
- Repo lab: `~/Code/aws-emulator-labs`, nhánh `main`, venv `.venv` ở gốc repo (đã có boto3, pytest, requests, matplotlib). Commit identity đã đặt là noreply; worker **không commit**, điều phối viên commit.
- Emulator: `emulator/start.sh PORT` (Docker, image `aws-emulator` đã build, emulator 1.0.1348) và `source emulator/env.sh PORT`. Cổng: lab 05 = **9400**, lab 06 = **9440**, lab 07 = **9480**. Không dùng cổng khác.
- Khuôn giống lab 03: `deploy.sh` (bash + AWS CLI + jq, `set -euo pipefail`, kiểm `AWS_ENDPOINT_URL`), `destroy.sh`, `src/` Lambda Python 3.12, `tests/` pytest gọi tài nguyên thật trên emulator, `README.md` tiếng Anh có mục "Emulator behavior this lab ran into". Đọc `03-event-driven/` trước khi viết.
- Lambda trong emulator chỉ có boto3 rút gọn (`client`, `resource`, `Session`). Không dùng thư viện ngoài trong Lambda.
- Chuỗi gọi trong tiến trình emulator bị dừng ở 3 tầng (`States.Runtime` "a chain of in-process calls already 3 deep"). Gặp thì đặt SQS (hoặc SQS + EventBridge Pipe) giữa hai tầng, và ghi lại.
- Lệnh tạo bảng phải `aws dynamodb wait table-exists`; Firehose/stream phải chờ ACTIVE. Chờ bất đồng bộ trong test luôn có giới hạn thời gian.
- Dữ liệu tổng hợp hoàn toàn. Không nêu quy định pháp luật, không nhắc ONOTO/ONX, không nhắc tên công cụ AI, "worker", "coordinator" hay cổng riêng trong repo lab và trong bài.
- Bằng chứng: lệnh thật + output thật (`2>&1 | tee`) vào `~/Code/community-builder/evidence/aws-emulator/2026-12-21/lab-0N/`. Thân bài không nhắc tên file log.
- Nháp bài: `~/Code/community-builder/content/drafts/2026-12-21-aws-emulator-bai-{5,6,7}-{en,vi}.md`, frontmatter và cách mở bài giống `…-bai-4-en.md` (series "AWS Emulator series, part N", link phần 1–4 bằng URL DEV.to thật). Ít nhất 2 sơ đồ mermaid. Không hứa bài sau. Giọng văn theo `knowledge/gotchas/ai-voice.md`; EN chạy `python3 checks/ai_tells.py <file>` sạch. Tiêu đề dẫn bằng một số đo thật hoặc một chỗ khác AWS.
- Mọi chỗ "emulator khác AWS" đưa vào bài phải tái hiện được bằng một lệnh trong lab, và phải so với tài liệu AWS (trích URL trang docs). Chỗ chưa kiểm được thì không đưa vào.

## Lab 05 — `05-drone-geofence/` (cổng 9400)
**Tài nguyên:** IoT topic `drones/{droneId}/telemetry`, bản tin `{"ts": epoch_s, "lat", "lon", "alt_m", "speed_ms", "battery_pct"}`. Rule `altitude_alert`: `SELECT *, topic(2) AS droneId FROM 'drones/+/telemetry' WHERE alt_m > 120` → SNS `drone-alerts`. Rule `track_position`: đưa vị trí vào tracker `drone-fleet` (thử action `location` của IoT rule trước; emulator không hỗ trợ thì dùng Lambda `position-forwarder` gọi `BatchUpdateDevicePosition`, và ghi lại). Geofence collection `no-fly-zones` gắn với tracker, geofence `SGN-DEMO` (đa giác minh họa quanh khu sân bay, ghi rõ trong README là minh họa). Rule EventBridge `geofence-events` (source `aws.geo`, detail-type `Location Geofence Event`) → Lambda `geofence-alert` → ghi DynamoDB `flight-incidents` (khóa `droneId` S + `eventTime` S) và publish SNS `drone-alerts`. SNS → SQS `ops-inbox` (có queue policy).
**Script:** `flight.py` sinh đường bay tổng hợp từ Quận 1 đi qua vùng `SGN-DEMO` rồi ra (mẫu mỗi 2 s theo `ts`, có đoạn vượt 120 m); `fly.py DRONE_ID` publish từng điểm bằng `iot-data publish`; `plot_flight.py` vẽ PNG đường bay (matplotlib, không cần bản đồ nền), đoạn trong vùng cấm khác màu.
**Xong khi:** pytest xanh và chứng minh: (a) đúng một cặp `ENTER` rồi `EXIT` cho drone trong `flight-incidents`; (b) số cảnh báo độ cao trong `ops-inbox` bằng số điểm `alt_m > 120`; (c) `get-device-position-history` có điểm. Kiểm thêm và ghi lại: tracker `PositionFiltering` mặc định (`TimeBased`) có lưu mọi điểm 2 s không, so với docs AWS; geofence có được đánh giá trên điểm không được lưu không.

## Lab 06 — `06-robot-fleet-ota/` (cổng 9440)
**Tài nguyên** (xem mục "Sửa sau review" ở dưới): 5 thing `duck-01`…`duck-05` trong thing group `ducks`. Bucket S3 `robot-policies-000000000000` chứa `walk-v1.onnx`, `walk-v2.onnx`, `walk-v3.onnx` (byte giả, ghi rõ trong README). Shadow cổ điển: `reported: {policy, battery_pct}`. Job document: `{"operation":"update-policy","policy":"walk-v2","url":<presigned S3 URL do operator tạo>,"sha256":...}`. Job có `jobExecutionsRolloutConfig` (giới hạn số robot mỗi phút) và `abortConfig` (FAILED ≥ ngưỡng, `minNumberOfExecutedThings`). Lambda `fleet-report` sau HTTP API `GET /fleet` trả mỗi robot: policy reported, policy desired, delta, trạng thái job execution mới nhất.
**Script:** `robot.py THING [--fail]`: lấy job qua `iot-jobs-data` (`start-next-pending-job-execution`), tải file qua URL, kiểm SHA-256, "khởi động thử" (robot `--fail` báo `FAILED` với `statusDetails.reason`, giữ policy cũ), thành công thì `SUCCEEDED` và cập nhật shadow `reported`. `rollout.py VERSION` tạo presigned URL, đặt `desired` cho cả nhóm, tạo job. `fleet_table.py` in bảng trạng thái đàn trong terminal (dùng cho clip).
**Xong khi:** pytest xanh và chứng minh: (a) rollout `walk-v2` không lỗi → job `COMPLETED`, cả 5 shadow `reported.policy == walk-v2`, `delta` rỗng; (b) rollout `walk-v3` với 2 robot `--fail` → job `CANCELED`, robot lỗi vẫn `walk-v2`, robot chưa chạy có execution `CANCELED`; (c) SHA-256 sai → robot báo `FAILED`. Kiểm thêm và ghi lại: placeholder `${aws:iot:s3-presigned-url:…}` có được thay không (docs AWS nói có khi đặt `presignedUrlConfig`); rule trên topic `$aws/things/+/shadow/update/delta` có chạy không.

## Lab 07 — `07-evidence-pipeline/` (cổng 9480)
**Tài nguyên:** Kinesis `detections` (1 shard). Bản ghi nhận diện tổng hợp: `{"camera_id","ts"(ISO UTC),"site_id","zone_id","track_id"(tạm thời),"resource_type":"CRANE","resource_id","state":"IDLE"|"MOVING","workers_nearby"}`. Lambda `dwell-engine` (event source mapping từ Kinesis): khi một tài nguyên `IDLE` liên tục ≥ `DWELL_SECONDS` (mặc định 600) trong cùng vùng rồi chuyển `MOVING`, tạo sự kiện `RESOURCE_WAIT`. Trường sự kiện là tập con của schema nexus: `event_id` (tất định: hash của site, zone, resource, started_at), `site_id`, `zone_id`, `event_type`, `resource_type`, `resource_id`, `started_at`, `ended_at`, `duration_seconds`, `affected_workers`, `evidence_ids`, `verification_status` (`PENDING`→`CONFIRMED`/`REJECTED`), `estimated_cost` + `currency` (`VND`, số nguyên, tính sau khi duyệt). DynamoDB `operational-events` (khóa `event_id`), ghi bằng `attribute_not_exists(event_id)`; trạng thái đang chờ của từng tài nguyên ở bảng `dwell-state`. Bucket `evidence-000000000000` bật Object Lock; clip tổng hợp (ffmpeg `testsrc`, vài giây) ghi với retention ngắn. Sự kiện mới → SQS `review-requests` → (Pipe hoặc Lambda) → state machine `verify-event`: bước `WaitForReview` (`sqs:sendMessage.waitForTaskToken` vào SQS `review-queue`) → Choice → tính chi phí (`duration_seconds/3600 × affected_workers × HOURLY_RATE_VND`, mặc định 80000, số nguyên) → cập nhật DynamoDB. `review.py EVENT_ID approve|reject` gửi `SendTaskSuccess`.
**Script:** `camera_sim.py` sinh và đẩy bản ghi (giờ tổng hợp, không cần chờ thật); `review.py`.
**Xong khi:** pytest xanh và chứng minh: (a) một chuỗi IDLE 3600 s rồi MOVING tạo đúng 1 sự kiện `duration_seconds == 3600`; (b) đẩy lại đúng các bản ghi đó không tạo sự kiện thứ hai; (c) IDLE ngắn hơn ngưỡng không tạo sự kiện; (d) duyệt → `CONFIRMED` và `estimated_cost == 3600/3600 × workers × 80000`; từ chối → `REJECTED`, không có chi phí; (e) xóa phiên bản clip bằng chứng bị `AccessDenied`. Kiểm thêm và ghi lại: retention hết hạn rồi có xóa được không; `destroy.sh` xử lý bucket Object Lock thế nào.

## Sửa sau review của GPT-6.1 Sol (2026-12-21) — ghi đè phần trên khi mâu thuẫn
Review đầy đủ: `agent://PlanReview` (24 điểm, có trích docs AWS). Đã áp dụng:

**Cả ba lab**
- Trước khi phát dữ liệu, chờ mọi consumer sẵn sàng: Lambda `Active`, event source mapping `Enabled`, Pipe `RUNNING`, bảng và stream ACTIVE. Chờ bằng vòng lặp có deadline, không dùng `sleep` cố định. Kinesis dùng `TRIM_HORIZON`.
- Trước khi chốt topology, chạy luồng đầy đủ một lần để xem có chạm giới hạn 3 tầng không. Ghi rõ queue nào cắt chuỗi.
- Bài nói rõ ranh giới mô phỏng: geofence là "demo zone", camera là producer tổng hợp, file `.onnx` là byte giả.

**Lab 05**
- Không dùng đa giác quanh sân bay thật. Geofence `DEMO-ZONE` là một hình chữ nhật tự đặt ở TP.HCM, ghi "demo zone" ngay trên hình.
- Action `location` của rule: `deviceId` = `${topic(2)}`, latitude/longitude lấy từ payload, timestamp `${ts}` với `unit: SECONDS`. Không dùng alias của SELECT trong substitution template. Lambda dự phòng phải giữ cùng device ID và SampleTime.
- Bảng `flight-incidents`: khóa `droneId` (S) + `eventId` (S, lấy `id` của sự kiện EventBridge). `SampleTime`, `GeofenceId`, `EventType` là thuộc tính. Test kiểm cặp ENTER/EXIT theo `SampleTime`.
- Cảnh báo có trường `alertType` (`ALTITUDE`/`GEOFENCE`). Test đếm riêng từng loại. SNS dùng `RawMessageDelivery=true`.
- Docs AWS: TimeBased đánh giá geofence với mọi điểm, nhưng chỉ lưu 1 điểm mỗi 30 giây. Hình vẽ đường bay lấy từ fixture, không lấy từ history. So sánh hành vi của emulator thì ghi riêng.

**Lab 06**
- Bỏ HTTP API `/fleet`. `fleet_table.py` đọc shadow và job execution trực tiếp.
- Abort chỉ hủy execution đang `QUEUED`; execution `IN_PROGRESS` không bị hủy; abort không phải rollback. Việc giữ policy cũ là hành vi của `robot.py`. Ghi rõ cả ba điều này.
- Kịch bản `walk-v3` chạy theo lịch tất định: 2 robot thành công, 2 robot thất bại, 1 execution còn `QUEUED`. Chốt `thresholdPercentage` và `minNumberOfExecutedThings` sao cho lần thất bại thứ hai mới kích hoạt abort. Ghi tỉ lệ tính trên số execution đã hoàn tất. Nêu chỗ docs AWS mô tả `minNumberOfExecutedThings` không thống nhất.
- Rollout rate là tốc độ thông báo, không phải giới hạn số robot cùng chạy. Chỉ nhận xét emulator có áp tốc độ hay không khi có timestamp đo thật.
- Presigned URL: thử placeholder `${aws:iot:s3-presigned-url-v2:…}` và đọc document qua `iot-jobs-data`. URL do operator tạo sẵn là cách vòng, có hạn dùng phủ hết thời gian rollout.
- Sau rollout bị hủy, giữ `desired=walk-v3` để `delta` báo rollout chưa xong; operator chạy `rollout.py --restore walk-v2` rồi `delta` mới rỗng. Không ép `reported` lên bản chưa cài.

**Lab 07**
- Đóng khoảng IDLE và tạo sự kiện trong một `TransactWriteItems`: Put có điều kiện `attribute_not_exists(event_id)` lên `operational-events`, cộng thêm thao tác reset `dwell-state`. Conditional failure là kết quả dự kiến: bỏ qua bản ghi đó và xử lý tiếp batch.
- Không gửi SQS từ `dwell-engine`. DynamoDB Streams của `operational-events` (chỉ `INSERT`) → Lambda `review-starter` gọi `StartExecution` với `name=event_id`. `ExecutionAlreadyExists` được coi là đã khởi động.
- State machine `STANDARD`. `WaitForReview` có `ResultPath: "$.review"`, `TimeoutSeconds` và `HeartbeatSeconds` không đặt. Message chứa `event_id` và `taskToken`. Choice có ba nhánh: CONFIRMED, REJECTED, giá trị không hợp lệ (→ Fail).
- `review.py EVENT_ID approve|reject` nhận message từ `review-queue`. Message không khớp thì trả lại (đặt visibility 0). Chỉ xóa message sau khi `SendTaskSuccess` thành công.
- Partition key = `site_id/resource_id`. Producer gửi `PutRecord` tuần tự. "IDLE liên tục" nghĩa là các quan sát cách nhau không quá `MAX_GAP_SECONDS` (mặc định 120), cùng zone. Đổi zone hoặc có khoảng trống lớn thì reset. `affected_workers` = giá trị lớn nhất của `workers_nearby` trong khoảng.
- Chi phí là "ước tính theo giả định lab", số nguyên VND, làm tròn xuống.
- Object Lock dùng COMPLIANCE, retain-until riêng trên object, ngắn (mặc định 60 s). `evidence_ids` ghi `bucket/key#versionId`. `destroy.sh` chờ hết hạn (có deadline) rồi xóa từng version và delete marker. Thử thêm: có xóa được trước hạn không (phải `AccessDenied`), và sau hạn có xóa được không.
- Gọi đúng tên các hiệu ứng: Kinesis giao ít nhất một lần, mỗi khóa tất định ra một sự kiện nghiệp vụ, mỗi sự kiện một workflow. Test cả hai cách phát lại: `PutRecord` lại cùng payload, và giao lại cùng một record (ví dụ tắt rồi bật lại mapping từ `TRIM_HORIZON`).
- Lời giải thích về bằng chứng: chỉ nói "giữ nguyên phiên bản clip tổng hợp trong thời hạn". Không nói về tính xác thực hay giá trị pháp lý.

## Báo cáo của worker
Kết quả trước; lệnh và test đã chạy kèm output; mọi chỗ "khác AWS" kèm lệnh tái hiện và URL docs; nhận định chưa kiểm ghi là suy luận; quyết định điều phối viên có thể bác; không liệt kê diff từng file.

## Điều phối viên (sau khi worker xong)
1. Đọc diff, chạy lại cả ba lab trên emulator mới. 2. Cập nhật README gốc và `.github/workflows/ci.yml` (lab 05–07 dùng tên tài nguyên riêng nên không cần destroy chéo). 3. Reviewer (GPT Sol) soát dữ kiện. 4. Giọng văn VI (`vi_scan.py`). 5. gitleaks, commit, push, CI xanh. 6. Clip `vhs`, PNG sơ đồ, video X. 7. Nháp DEV.to `published:false`, anh duyệt.
