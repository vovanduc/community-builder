# Phần 8 — Webhook thanh toán gửi ba lần, khách được cộng điểm ba lần: SQS, Lambda và DynamoDB — design

**Trạng thái:** anh Đức duyệt hướng ngày 2026-12-24 («ok làm đi»): ưu tiên bài chạy hoàn toàn trên AWS Emulator, chỉ dùng dịch vụ serverless, giữ giải pháp học được từ một bài chia sẻ trong AWS Study Group nhưng đổi đề bài, không dựng lại kiến trúc hay sơ đồ của bài đó. Thuộc F004 (series AWS trước đợt nộp AWS Community Builders, hạng mục Serverless).

## Mục đích
Cho người đọc thấy một consumer SQS tưởng là "đã chống trùng" vẫn cộng điểm thưởng nhiều lần, đo được bằng số, rồi sửa và đo lại. Bối cảnh là app Orders của phần 2 và phần 3: cổng thanh toán báo "đơn đã trả tiền" qua webhook, worker đánh dấu đơn đã thanh toán và cộng điểm cho khách.

## Ba nguồn gây trùng, mỗi nguồn một con số
1. **Cổng thanh toán gửi lại.** Không nhận được trả lời kịp thì cổng gửi lại cùng `paymentId`. Script giả lập gửi một webhook 3 lần.
2. **Cả batch chạy lại vì một message hỏng.** Batch 10 message, một webhook trỏ tới đơn không tồn tại. Kết quả đã đo khi chạy thử (xem Bằng chứng khả thi): không có `ReportBatchItemFailures` thì các message đứng trước message hỏng chạy 3 lần, các message đứng sau không chạy lần nào, và cả 10 rơi vào DLQ. Có `ReportBatchItemFailures` thì message tốt chạy đúng 1 lần, chỉ message hỏng vào DLQ. Hậu quả chính ở đây là **thanh toán tốt rơi vào DLQ mà chưa từng được ghi**, không phải cộng điểm hai lần (bước kiểm tuần tự vẫn chặn được lần chạy lại). Số lần chạy cụ thể là số quan sát trên emulator, không phải điều AWS bảo đảm (sửa sau review 2026-12-24).
3. **Kiểm rồi mới ghi (get-then-put) bị đua.** 20 lần giao cùng một `paymentId` chạy song song. Worker đọc "đã xử lý chưa", chưa thì cộng điểm rồi ghi dấu. Nhiều lần gọi cùng qua bước kiểm nên điểm bị cộng nhiều lần.

## Cách sửa trong bài
- **Partial batch response:** `FunctionResponseTypes=ReportBatchItemFailures`, worker trả `batchItemFailures` cho đúng message hỏng; DLQ có `maxReceiveCount`.
- **Ghi sổ thay vì cộng dồn:** mỗi lần cộng điểm là một item `PAY#<paymentId>` ghi bằng một lệnh `PutItem` có `attribute_not_exists`. Tổng điểm của khách là tổng các item trong sổ. Lần giao trùng bị điều kiện chặn, không cần đọc trước. Bài nhắc một câu và link sang phần 7 cho cách dùng `TransactWriteItems`; không giải thích lại.
- **Receiver đẩy vào SQS rồi trả 202 ngay**, không làm việc nặng trong lúc cổng thanh toán chờ, để cổng ít phải gửi lại. `SendMessage` lỗi thì trả 5xx, không trả 202. Receiver kiểm chữ ký HMAC của webhook bằng một khóa chung giả lập (vài dòng, một test), vì webhook không kiểm chữ ký là bài học sai; bài chỉ dành một đoạn cho phần này.

## Bằng chứng khả thi (chạy thử ngày 2026-12-24, emulator 1.0.1344)
Script, log và tóm tắt: [evidence/aws-emulator/2026-12-24/spike/](../../evidence/aws-emulator/2026-12-24/spike/).
- Batch 10 message, `m3` hỏng, visibility timeout 5 giây, `maxReceiveCount` 3: không partial → `m0`–`m3` mỗi cái 3 lần, `m4`–`m9` 0 lần, DLQ 10; có partial → message tốt 1 lần, `m3` 3 lần, DLQ 1.
- 20 lần `invoke` song song, mỗi lần ngủ 1 giây: hết 3,1 giây, tối đa 18 lần chạy chồng nhau. Đủ để tái hiện cuộc đua.
- Chưa kiểm: event source mapping của SQS trên emulator có tự gọi worker song song không. Nếu không, lab tái hiện cuộc đua bằng cách gọi worker song song với event dạng SQS, và bài nói rõ đó là giả lập việc nhiều poller giao trùng trên AWS.

## Quyết định
- **Code ở `vovanduc/aws-emulator-labs`, thư mục `08-payment-webhook/`**, cùng khuôn lab 02–07: `deploy.sh`, `destroy.sh`, pytest, README, bash + AWS CLI, Lambda Python 3.12. Lab tự tạo bảng và seed vài đơn, không phụ thuộc lab 02 đã deploy.
- **Dịch vụ:** HTTP API, Lambda (receiver, worker), SQS (+ DLQ), DynamoDB. Không thêm dịch vụ khác.
- **Bản lỗi và bản sửa** chạy được trên cùng một emulator (công tắc trong `deploy.sh` hoặc script `break-and-fix.sh` như lab 03), để test đo cả hai.
- **Đánh số phần 8 trong series "AWS Emulator hands-on".**
- **Quy trình:** đủ 10 bước của [article-pipeline](../../knowledge/runbooks/article-pipeline.md); ít nhất 2 sơ đồ mermaid tự vẽ (luồng webhook → SQS → worker; sơ đồ trình tự của cuộc đua). Không đăng khi anh chưa duyệt preview.
- **Hình cho X:** bảng "số lần chạy của từng message" trước và sau, quay terminal.
- **Không nhắc tên dự án tham khảo trong bài.** Các kỹ thuật này là mẫu phổ biến, đề bài đã khác hẳn.

## Phương án đã cân nhắc
- **Lấy ghi có điều kiện làm trọng tâm:** bỏ, vì phần 7 đã dạy (event id suy ra từ dữ liệu, `attribute_not_exists`, `TransactWriteItems`).
- **Cộng điểm bằng `UpdateItem ADD` kèm transaction ghi dấu `paymentId`:** đúng, nhưng lặp lại phần 7. Sổ điểm theo `paymentId` đơn giản hơn và là ý mới của bài.
- **Bắt đầu bằng bài WebSocket màn hình bếp:** chạy được (spike mục 1), để làm bài kế tiếp.

## Không làm
- Không dùng tên hay API của cổng thanh toán thật; cổng là script giả lập.
- Không dùng emulator để kiểm tra bảo mật; phần HMAC chỉ là code ứng dụng.
- Không nêu số liệu hiệu năng của emulator như số của AWS.
- Không hứa bài sau trong thân bài.

## Để người làm plan quyết
Tên tài nguyên, schema item, cách bật/tắt bản lỗi, số lần gửi lại của cổng giả lập, tham số visibility timeout và timeout Lambda (đối chiếu khuyến nghị của AWS về tỉ lệ giữa hai giá trị này rồi dẫn nguồn).
