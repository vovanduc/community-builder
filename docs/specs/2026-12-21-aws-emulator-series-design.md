# Series 3 bài AWS Emulator — design

**Trạng thái:** anh Đức duyệt ngày 2026-12-21 (qua form chọn phương án). Thuộc F004 (Bậc 1, khởi động content engine), phần AWS trước đợt nộp AWS Community Builders đầu tháng 1/2027.

## Mục đích
Hồ sơ AWS CB cần link public, có code và sơ đồ kiến trúc, viết trong 12 tháng gần nhất ([distribution](../../knowledge/runbooks/distribution.md)). AWS Emulator ra mắt ngày 2026-11-11 và là chủ đề mới. Ba bài thực hành chạy thật trên máy anh Đức cho ra ba link như vậy trong một ngày.

## Ba bài
1. **AWS Emulator từ A đến Z.** Emulator là gì, ai làm ra (AWS, do agent AI viết), làm được gì, chỗ nào khác AWS thật. Cài bằng Docker trên macOS, bằng gói Linux (`.deb`/`.rpm`, kiểm chữ ký GPG), trỏ AWS CLI và SDK vào emulator, kiểm bằng `sts get-caller-identity`, dừng và gỡ. Lỗi thường gặp.
2. **Cơ bản: REST API serverless.** Orders API gồm Lambda (Python), API Gateway HTTP API và DynamoDB. Deploy bằng AWS CLI, gọi bằng `curl`, test bằng pytest. Toàn bộ chạy trên emulator.
3. **Nâng cao: chính app đó thành event-driven.** Đặt đơn phát sự kiện lên EventBridge, Step Functions điều phối các bước xử lý đơn, SNS chia sự kiện ra các hàng đợi SQS. Bài cố ý gây lỗi thiếu quyền IAM (emulator báo lỗi giống AWS) rồi sửa. Test chạy trên GitHub Actions với emulator.

## Quyết định
- **Code ở repo public riêng** `vovanduc/aws-emulator-labs`, mỗi bài một thư mục chạy độc lập. Lý do: người chấm mở một repo gọn; bài 3 cần GitHub Actions riêng; nhánh phụ không hiện trên trang chính. Repo này giữ spec, plan, bằng chứng và nháp bài.
- **Kênh hôm nay:** bản EN lên DEV.to (tạo nháp qua API, anh duyệt preview rồi mới publish). Bản VI cho Viblo và gói X làm sẵn, đăng sau.
- **Grounding:** mỗi số liệu và hành vi trong bài lấy từ log chạy lần này (`evidence/aws-emulator/2026-12-21/`) hoặc tài liệu AWS. Số liệu của bản v1.0.1111 (2026-12-07) phải ghi rõ phiên bản và ngày.

## Phương án đã cân nhắc
- Bài 3 hướng AI (S3 Vectors + embedding chạy local): khớp hạng mục AI Engineering nhưng rủi ro trong một ngày, vì Bedrock trên emulator không chạy mô hình. Để sau.
- Bài 2 là web tĩnh S3 + CloudFront: dễ hơn nhưng không nối được sang bài 3.

## Không làm
- Không dùng emulator để kiểm tra bảo mật (tài liệu AWS cấm).
- Không dựng emulator dùng chung public (F013).
- Không tự publish khi anh chưa duyệt.
