---
type: domain
title: AWS Emulator — giả lập API AWS chạy local
description: AWS Emulator làm được gì, chỗ nào khác AWS thật, cách cài trên máy này, và vì sao không host nó làm lab dùng chung.
tags: [aws, emulator, lab, testing]
timestamp: 2026-12-07T00:00:00Z
resource: https://github.com/aws/aws-emulator
---
# Là gì
AWS Emulator là bản giả lập API AWS chính thức của AWS, viết bằng Rust. Mã nguồn theo giấy phép CC0, riêng thư mục `vendor/` theo Apache 2.0. Nó chạy local, không cần tài khoản AWS, và phục vụ mọi dịch vụ trên một endpoint HTTPS (`127.0.0.1:9297`). Repo được tạo ngày 2026-09-11, ra bản đầu tiên ngày 2026-11-07, và ra nhiều bản mỗi ngày. Repo không nhận pull request, vì agent AI của AWS tự cập nhật emulator theo AWS. Telemetry bật mặc định; tắt bằng `--telemetry off`.

# Số liệu đã đo (v1.0.1111, 2026-12-07)
- Trả lời 456/456 dịch vụ của boto3 1.44.19. 18.073 trên 20.572 thao tác kiểm được (87,9%) có code xử lý.
- Fidelity chính thức: 85,8% trong 53.816 bài test đạt. CloudFormation 36,3%, Bedrock Runtime 69,2%, DynamoDB 94,5%, S3 89,1%, Lambda 85,3%.
- Chi tiết và script: [evidence/aws-emulator/2026-12-07-chay-thu-toan-bo.md](../../evidence/aws-emulator/2026-12-07-chay-thu-toan-bo.md).

# Hành vi cần nhớ khi viết bài lab
- **Bedrock không chạy mô hình.** `Converse` và `InvokeModel` trả về đúng khung câu trả lời và đếm token, nhưng text là "No language model runs in this emulator". Bài AI cần inference thật thì phải dùng Bedrock thật hoặc một mô hình chạy local.
- **Lambda chạy code thật** (python, nodejs, java, dotnet, ruby), ngay trong tiến trình emulator và không cô lập với máy chủ.
- **Quyền giữa các dịch vụ được kiểm như AWS:** resource policy của Lambda (Function URL, API Gateway, EventBridge), queue policy của SQS khi nhận từ SNS, trust policy của role, quyền ghi log của execution role. Thiếu quyền thì lỗi giống AWS. Nhưng emulator không bao giờ từ chối key của chính nó, nên không dùng nó để kiểm tra bảo mật.
- **DynamoDB TTL xóa item hết hạn trong khoảng 10 giây.** AWS có thể mất đến vài ngày.
- **EC2 và ECS chỉ mô phỏng ở mức API.** Instance hiện `running`, task hiện `RUNNING`, nhưng chưa kiểm có container hay máy ảo chạy thật.
- **Tài nguyên có endpoint riêng** (Function URL, API Gateway, CloudFront, RDS) nhận một cổng ngẫu nhiên trên `127.0.0.1`. RDS PostgreSQL mở cổng TCP thật.
- **Trạng thái nằm trong RAM.** Dừng emulator là mất hết; key và chứng chỉ sinh mới mỗi lần khởi động.
- **Một tài khoản (`000000000000`) và một Region cho mỗi emulator.**
- **S3:** dùng `127.0.0.1` trong endpoint, không dùng `localhost`, để SDK đặt bucket trong path. S3 Control không tới được emulator.

# Cài trên máy này (macOS, Apple silicon)
Emulator chỉ chạy native trên Linux. Trên Mac có hai cách. Cách thứ nhất là Docker, theo Dockerfile trong tài liệu (AWS không phát hành image dựng sẵn). Cách thứ hai đã chạy được ngày 2026-12-07: `kiri machine create awsemu --distro fedora --systemd`, chạy `sudo dnf upgrade -y --refresh` trước để tránh xung đột gói `expat`, rồi cài `aws-emulator-aarch64.rpm`. Thư mục `/Users` của Mac được mount vào Kiri machine. Kiri machine không publish cổng ra macOS.

# Vì sao không host làm lab dùng chung
Tài liệu bảo mật yêu cầu giữ emulator riêng tư và không mở cổng ra internet. Code Lambda chạy với quyền của user trên máy chủ. Mọi người dùng chung một tài khoản, và các cổng tài nguyên không kiểm tra chữ ký. Chứng chỉ TLS chỉ cấp cho localhost. URL tài nguyên luôn trỏ về `127.0.0.1`, và không có tùy chọn đổi tên host. Hướng an toàn là mỗi người đọc một môi trường riêng, ví dụ devcontainer kèm GitHub Codespaces. Phân tích đầy đủ: [docs/specs/2026-12-07-aws-emulator-lab-hosting-research.md](../../docs/specs/2026-12-07-aws-emulator-lab-hosting-research.md).

# Liên quan
[AWS programs](aws-programs.md) · [ADR 0002 — xương sống](../decisions/0002-single-technical-spine.md)
