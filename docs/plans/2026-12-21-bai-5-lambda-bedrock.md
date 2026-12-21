# Kế hoạch bài 5: Lambda gọi Bedrock thật

> Soạn 2026-12-21. Bài 5 là bài tiếp nối series AWS Emulator, và là bài đầu tiên chạy trên tài khoản AWS thật. Mục tiêu: có bằng chứng "serverless gọi AI thật" cho hồ sơ AWS Community Builders. Năm nay hồ sơ nộp Serverless (tạm thời, F005, chốt 2026-12-21); bài này cũng là bằng chứng đầu tiên để sau này chuyển lên AI Engineering.

## 1. Bài nói về gì

Bài 4 dừng ở chỗ emulator không chạy model: Bedrock trả HTTP 424, nên phải dùng model embedding chạy local. Bài 5 đưa đúng lab đó lên AWS thật và thêm một bước sinh câu trả lời:

1. Embedding dùng **Amazon Titan Text Embeddings V2** trên Bedrock, thay cho model BGE small chạy local.
2. Một Lambda nhận câu hỏi, gọi Titan để lấy vector, tìm trong **S3 Vectors**, rồi gọi **Amazon Nova Micro** qua Converse API để viết câu trả lời ngắn chỉ từ các sản phẩm tìm được (RAG nhỏ).
3. Cùng một code chạy được trên emulator (đường cũ, model local, Bedrock trả 424) và trên AWS thật (Bedrock thật). Chỉ biến môi trường khác nhau.

Tiêu đề nháp (anh sửa): "My Lambda calls Bedrock for real: what changed from the emulator, the IAM it needs, and what 500 questions cost".

Các điểm kỹ thuật bài phải đo và kể, mỗi điểm có log thật:
- **IAM quyền tối thiểu:** Converse dùng action `bedrock:InvokeModel`, không có action `bedrock:Converse` riêng [N3]. Policy chỉ cho đúng ARN của hai model. Cố ý gọi một model khác để thấy `AccessDeniedException`.
- **Chi phí đo từ chính response:** Converse trả trường `usage` (số token vào và ra). Lambda ghi log số token, script cộng lại và nhân với giá chính thức [N2].
- **Độ trễ:** Lambda khởi động lạnh và chạy ấm; thời gian embedding và thời gian gọi Nova được tách riêng.
- **Timeout và thử lại:** Lambda mặc định timeout 3 giây là quá ngắn cho một lần gọi model (suy luận, phải đo). Đặt timeout, và xử lý `ThrottlingException` bằng retry của SDK.
- **So với emulator:** đặt cạnh nhau cùng một request trên emulator (424) và trên AWS thật (200 kèm `usage`).

## 2. Dữ kiện đã kiểm (2026-12-21)

- **N1. Không cần xin quyền model** (trừ model Anthropic). Thông báo AWS ngày 2025-10-15: "Amazon Bedrock now provides immediate access to all serverless foundation models by default for users in all commercial AWS regions." Model Anthropic thì "still require you to submit a one-time usage form before first use". Nguồn: https://aws.amazon.com/about-aws/whats-new/2025/10/amazon-bedrock-automatic-enablement-serverless-foundation-models/ . Vì vậy bài dùng Nova và Titan để người đọc khỏi phải điền form.
- **N2. Giá chính thức, us-east-1, theo AWS Price List** (`pricing.us-east-1.amazonaws.com/.../AmazonBedrock/current/us-east-1/index.csv`, ngày xuất bản 2026-12-11):
  - Nova Micro: "$ 0.000035 per 1K tokens for Nova Micro-input-tokens", "$ 0.00014 per 1K tokens for Nova Micro-output-tokens".
  - Titan Text Embeddings V2: "$0.00002 per 1K tokens for TitanEmbeddingsV2-Text-input-tokens".
- **N3. Converse cần `bedrock:InvokeModel`.** Blog AWS Industries: "The Converse API requires the bedrock:InvokeModel IAM action." https://aws.amazon.com/blogs/industries/build-an-ai-powered-5g-signaling-trace-analyzer-using-amazon-bedrock/
- **N4. S3 Vectors có ở us-east-1** (và ap-southeast-1), theo trang Regions and quotas: https://docs.aws.amazon.com/AmazonS3/latest/userguide/s3-vectors-regions-quotas.html . GA ngày 2025-12-02: https://aws.amazon.com/about-aws/whats-new/2025/12/amazon-s3-vectors-generally-available/
- **N5. Máy này chưa có thông tin đăng nhập AWS thật.** `aws sts get-caller-identity` trả `NoCredentials` (chạy 2026-12-21).

## 3. Ước tính chi phí (suy luận từ N2)

| Mục | Khối lượng giả định | Chi phí |
|---|---|---|
| Embed 40 sản phẩm bằng Titan V2 | khoảng 2.000 token | dưới $0.0001 |
| 500 câu hỏi: embed câu hỏi | 500 × 20 token | dưới $0.001 |
| 500 câu hỏi: Nova Micro | 500 × (1.500 token vào + 300 token ra) | khoảng $0.05 |
| S3 Vectors, Lambda, API Gateway | vài MB, vài nghìn request | dưới $0.10 (chưa lấy giá chính thức, cần kiểm) |

Tổng dự kiến **dưới $1**. Kế hoạch vẫn đặt cảnh báo ngân sách $5 trước khi chạy, và xoá hết tài nguyên sau khi đo.

## 4. Các bước

| # | Việc | Ai | Xong khi |
|---|---|---|---|
| 1 | **Chuẩn bị tài khoản:** anh chọn tài khoản AWS (cá nhân, không dùng tài khoản công ty, vì bài viết trong giờ làm việc không tính là đóng góp cộng đồng). Bật IAM Identity Center hoặc dùng `aws login`. Tạo AWS Budget $5 có email cảnh báo. | anh Đức | `aws sts get-caller-identity` trả account ID trên máy này |
| 2 | **Lab `05-bedrock-real/`** trong repo `aws-emulator-labs`: chép từ lab 04, thêm biến `EMBEDDER=local\|bedrock`, thêm Lambda `ask` gọi Converse (Nova Micro), thêm policy IAM đúng 2 ARN model. `deploy.sh` và `destroy.sh` chạy được cả trên emulator lẫn AWS thật. | worker | pytest xanh trên emulator; CI vẫn chạy trên emulator, không gọi AWS thật |
| 3 | **Chạy thật một lần** trên us-east-1: deploy, ingest, 500 câu hỏi, ca bị chặn (`AccessDeniedException` khi gọi model khác, timeout 3 giây bị vượt), rồi destroy. Lưu log vào `evidence/aws-bedrock/2026-12-xx/`. | worker + anh duyệt trước khi chạy | log có `usage`, độ trễ, và hoá đơn trong Cost Explorer sau 24 giờ |
| 4 | **Viết bài** EN và VI theo quy trình đã chạy ở bài 1–4: soát dữ kiện bằng reviewer khác họ model, biên tập giọng văn (`checks/ai_tells.py`, `vi_scan.py`), 2 sơ đồ, clip terminal. | worker | qua cả hai máy quét, reviewer kết luận "đăng được" |
| 5 | **Đăng** DEV.to, Viblo, X (Article, video, chuỗi post) và đăng lại bản dài trên AWS Builder Center, theo [x-publish](../../knowledge/runbooks/x-publish.md). | agent, anh duyệt | URL ghi vào `evidence/` |

`done_when`: bài 5 đã đăng trên DEV.to; log cho thấy ít nhất 1 lần Lambda gọi Bedrock thật thành công (HTTP 200, có `usage`), 1 lần bị chặn vì IAM (`AccessDeniedException`), và tổng chi phí đo được ghi trong bài; mọi tài nguyên AWS đã xoá (`destroy.sh` chạy xong, Cost Explorer không còn phát sinh sau 48 giờ).

## 5. Còn mở

- **Mã model Nova Micro trên us-east-1:** gọi thẳng `amazon.nova-micro-v1:0` hay phải qua inference profile `us.amazon.nova-micro-v1:0`. Chưa kiểm. Lần gọi đầu ở bước 3 sẽ trả lời; policy IAM phải khớp loại ARN thực tế.
- **Giá chính thức của S3 Vectors, Lambda và API Gateway:** chưa lấy từ Price List; số trong bảng mục 3 là ước tính.
- **Credit AWS:** nếu được nhận vào chương trình, thành viên có AWS Promotional Credits (FAQ). Trước đó, chi phí do anh tự trả.
