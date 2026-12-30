# FailedInvokeEventCount khi một batch 10 message chỉ hỏng một (2026-12-30)

**Kết quả: AWS Emulator 1.0.1344 không trả datapoint nào cho `FailedInvokeEventCount`, nên phép thử chưa cho biết metric tăng 1 hay 10.** Hành vi trên AWS thật vẫn chưa đo, vì máy này không có credentials AWS (`aws sts get-caller-identity` báo `NoCredentials`).

Câu hỏi đến từ bình luận của Ahmed dưới phần 8 series AWS Emulator ([nguyên văn và câu trả lời](../../../blog/2026-12-25-aws-emulator-builder-center.md#ahmed-trả-lời-tiếp-2026-12-29)).

## Cách đo
- Lab `08-payment-webhook` của [aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), commit `7df6743`, trên một emulator mới.
- Worker chạy chế độ `fixed` với `ReportBatchItemFailures`. Event source mapping bật `MetricsConfig: EventCount`, batch size 10.
- Visibility timeout của queue đặt 300 giây, nên message hỏng không được thử lại trong lúc đo.
- Mười message được gửi khi mapping đang tắt, rồi mới bật mapping. Chỉ `b-3` trỏ tới đơn không tồn tại.
- Script dừng nếu mười message không nằm trong đúng một lần gọi Lambda, hoặc nếu có message nào được nhận quá một lần.

## Số đo
| Metric (tổng, theo `EventSourceMappingUUID`) | Kết quả |
|---|---|
| `PolledEventCount` | 10 |
| `InvokedEventCount` | 10 |
| `DeletedEventCount` | 9 |
| `FailedInvokeEventCount` | không có chuỗi số liệu, không có datapoint |

Script đọc CloudWatch ba lần, cách nhau 30 giây. Một lần chạy trước đó trên emulator khác cũng cho cùng kết quả. Một lần chạy ở giữa dừng sớm vì script so nhầm cả `messageId` khi kiểm "một lần gọi"; lỗi nằm ở script và đã sửa.

Không có datapoint khác với giá trị 0. Tài liệu AWS viết: "If your event source mapping has partial batch responses enabled, `FailedInvokeEventCount` includes any event with a non-empty `BatchItemFailures` in the response" ([docs](https://docs.aws.amazon.com/lambda/latest/dg/monitoring-metrics-types.html), đọc ngày 2026-12-30). Câu này không nói rõ đếm message hỏng hay cả batch.

## Còn thiếu
Chạy lại `probe.py` trên tài khoản AWS thật có quyền Lambda, SQS, DynamoDB, IAM, API Gateway và CloudWatch. Sandbox workshop dùng ngày 2026-12-25 từ chối các lệnh Lambda và SQS đã thử, nên không dùng được.

## File
`probe.py` là script đo, `probe.log` là output, `deploy.log` là output của `deploy.sh`.
