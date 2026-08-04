---
type: intake-analysis
title: Lambda Self-Managed S3 Buckets (REFERENCE mode) — quản mã nguồn Lambda bằng bucket riêng
source_url: https://aws.amazon.com/blogs/compute/introducing-self-managed-amazon-s3-buckets-for-aws-lambda-function-code/
source_author: AWS Compute Blog (bản user dán là bản dịch/viết lại tiếng Việt — ghi công blog AWS gốc)
source_type: blog
date_analyzed: 2026-07-28
spine_fit: 4
verdict: remix
tags: [lambda, s3, serverless, ci-cd, rollback, terraform, bedrock, kms]
---

# 1. Tóm tắt cốt lõi (ngắn — KHÔNG chép nguyên văn)
- Feature mới 07/2026: `S3ObjectStorageMode=REFERENCE` — Lambda đọc deployment package thẳng từ bucket của user, không copy vào Lambda-managed storage.
- Yêu cầu S3 Versioning; Lambda ghim Version ID → rollback = trỏ lại version cũ, không cần rebuild.
- Không tính vào quota 75GB; user tự chủ mã hóa/Object Lock/audit; rủi ro mới: xóa object / revoke KMS → function `Inactive`.

# 2. Điểm thật sự mới / đáng giá
- Feature ~2 tuần tuổi, cửa sổ timeliness đang mở; coverage hiện có chủ yếu rewrite blog AWS (builder.aws.com có 1 bài COPY vs REFERENCE).
- Khoảng trống chưa ai làm: **benchmark số thật + chaos test `Inactive` + auto-rollback pipeline + góc Terraform**.

# 3. Độ hợp xương sống & tính học được
- Hợp trục 4/5: deployment governance, rollback, vận hành đáng tin cậy. Nâng lên 5/5 nếu function demo là **AI API gọi Bedrock** → đúng chữ "đưa sản phẩm AI lên production".
- Hands-on: **AWS thật, gần $0** (Lambda free tier + vài MB S3; KMS ~$1/key/tháng nếu test chaos KMS).
- **LocalStack: KHÔNG** — chưa hỗ trợ param, và emulator không có managed storage/quota/Inactive state thật để đo (đã verify 2026-07-28).
- **Terraform: provider `hashicorp/aws` CHƯA hỗ trợ** `s3_object_storage_mode` tại thời điểm ra mắt. Đường vòng để bài vẫn "IaC-first":
  1. `awscc` provider (Cloud Control API, schema sinh từ CloudFormation — AWS đã confirm CFN support) → khả năng cao dùng được sớm nhất, CẦN VERIFY khi viết bài.
  2. CloudFormation/SAM thuần.
  3. Tạm thời: `hashicorp/aws` + `null_resource`/CLI cho riêng param mới → chính khoảng hở này là material cho bài ("khi provider chưa theo kịp feature mới").

# 4. Góc "biến tấu thành của bạn" (chọn ≥1)
- [x] Đào **sâu hơn**: benchmark COPY vs REFERENCE (update speed, zip lớn) — số đo riêng.
- [x] **Phản biện / góc ngược**: chaos test — xóa object / revoke KMS key → chụp `Inactive` state, quy trình khôi phục; "quyền kiểm soát lớn hơn = trách nhiệm lớn hơn" bằng chứng thật.
- [x] **Tích hợp**: Bedrock (function = AI API, khớp spine) + auto-rollback (CloudWatch Alarm errors → EventBridge → operator Lambda trỏ lại Version ID cũ) + CloudTrail audit ai đọc package.
- [x] Triển khai bằng **IaC** (awscc/SAM) + ghi rõ gap của hashicorp/aws.

# 5. Ranh giới nguyên gốc (bắt buộc)
- KHÔNG sao chép: đoạn văn, cấu trúc bài, hình, code nguyên khối (kể cả bản dịch tiếng Việt user dán).
- Đóng góp GỐC: repo IaC chạy được + bảng benchmark tự đo + chaos test `Inactive` + auto-rollback demo.
- Ghi công: dẫn AWS Compute Blog gốc + docs.

# 6. Verdict & hành động tiếp
- Verdict: **remix — user chốt LÀM (2026-07-28)**, quick-win trong F004 (đề bài "3–4 bài kỹ thuật có demo thật"). Bài #1 Drop giữ nguyên, spec vẫn chờ duyệt.
- Idea đã tạo trong ../index.md? [x] tiêu đề dự kiến: "Deploy AI API lên Lambda với Self-Managed S3 Code Storage: benchmark, chaos test và auto-rollback"
