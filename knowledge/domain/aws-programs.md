---
type: domain
title: AWS — Builder Center, Community Builders, Heroes
description: Ba tầng cộng đồng AWS; Community Builders là tầng nộp đơn mục tiêu.
tags: [aws, community-builders, heroes]
timestamp: 2026-07-16T00:00:00Z
resource: https://builder.aws.com/community/community-builders
---
# Tầng
1. **AWS Builder Center + User Groups + re:Post** — mở, ai cũng tham gia. Trả lời Q&A trên re:Post, tham gia user group.
2. **AWS Community Builders** — **nộp đơn, xét 1 lần/năm**, thành viên theo chu kỳ 1 năm (tái nộp mỗi năm). Miễn phí.
3. **AWS Heroes** — **chỉ được mời** (invite-only), số lượng nhỏ. Là Community Builder không loại trừ khả năng được mời Hero về sau.

# Community Builders — tiêu chí (đọc trực tiếp 2026-07-16)
- Nhấn mạnh **bằng chứng & độ chính xác của nội dung kỹ thuật** giúp builder khác: blog, video, đóng góp open source, thuyết trình. **Link phải công khai.**
- ≥18 tuổi, mở toàn cầu.
- Kỳ vọng thành viên: tham gia webinar, tiếp tục tạo nội dung, giúp xây cộng đồng.
- Quyền lợi: tiếp cận service team & thông tin sản phẩm mới, webinar hằng tuần, AWS Promotional Credits, hỗ trợ CFP/speaking.
- **Hạng mục hiện có:** AI Engineering, Containers, Data (databases/analytics), Developer Tools, Cloud Ops, Machine Learning, Network Content & Delivery, Security, Serverless.

# Hạng mục — ĐÃ CHỐT LẠI (2026-12-21): nộp Serverless tạm thời, đích lâu dài AI Engineering
Mục tiêu trước mắt là được nhận làm Builder. Serverless là hạng mục để nộp năm nay, không phải định vị lâu dài.
Anh Đức chốt ngày 2026-12-21. Lý do: hai bài mạnh nhất (AWS Emulator phần 2 và 3) và repo lab khớp danh sách dịch vụ của Serverless; hạng mục AI Engineering đòi "regularly using Amazon Bedrock", mà đến ngày đó chưa có bài nào gọi Bedrock thật. Hướng đi: viết serverless gọi AI thật (Lambda/Step Functions gọi Bedrock) để có bằng chứng cho cả hai hạng mục. Chưa có nguồn nào nói về việc đổi hạng mục khi gia hạn. Đoạn dưới là lựa chọn cũ, giữ lại làm lịch sử.

# Hạng mục — lựa chọn cũ (2026-07-16)
**AI Engineering** là hạng mục chính. Lưu ý phân biệt: AI Engineering = build sản phẩm SỬ DỤNG AI (Bedrock/API, RAG, agent — việc của software engineer), KHÔNG phải Machine Learning (training/SageMaker). Các lớp phụ trợ (Serverless, Containers, Cloud Ops) là "vệ sinh xung quanh" để đẩy sản phẩm lên production — xuất hiện tự nhiên trong content, và là phương án đổi ngăn lúc nộp nếu hồ sơ nghiêng hẳn về vận hành.

# Cập nhật 2026-12-21 (đọc trực tiếp + bên thứ ba)
- when: kiểm tra cửa mở đơn AWS CB 2027. Trang chính thức vẫn chỉ có nút "Join the waitlist" (https://pulse.aws/application/BM2AKLSX?p=0, cần đăng nhập), không có ngày. "Mở đầu 01/2027" chỉ là dự đoán của người dùng (https://builder.aws.com/content/3MrtyL4l4jFSyAk9XnNHlk4TFwN/how-to-become-an-aws-community-builder-in-a-practical-playbook-for-dev-ops-and-cloud-engineers, 2026-12-02). Đợt 2026 đóng 21/01/2026, kết quả đầu tháng 3 (cùng nguồn, bên thứ ba).
- when: chọn hạng mục. Thư mục thành viên (3.027 thẻ, đếm 2026-12-21): Serverless 553, AI Engineering 413, Containers 391, Dev Tools 390, Security 355, Cloud Operations 326, Networking 227, Data 216, ML 155. Việt Nam: ≥26 người ghi địa điểm (1.157 thẻ không ghi). Nguồn: https://builder.aws.com/community/community-builders.
- when: soạn câu trả lời form. Người của AWS nói không dùng generative AI để viết câu trả lời; tỷ lệ đỗ thường dưới 15%; 2,6k thành viên/112 nước; link mạng xã hội không tính là đóng góp (Shafraz Rahim, AWS, 2025-11-18: https://builder.aws.com/content/35c9eBOBVhurX9sjp3YEyMtbOxU/future-aws-community-builder-step-by-step-guide). Hồ sơ đầy đủ: [roadmap/aws-community-builders-2027-application.md](../../roadmap/aws-community-builders-2027-application.md).

# Sandbox AWS miễn phí trong Builder Center Workshops (đọc 2026-12-25)
- when: cần chạy thật trên AWS mà không dùng tài khoản cá nhân (ví dụ Bedrock, thứ emulator không giả được). Nguồn: https://builder.aws.com/faq#workshops và trang https://builder.aws.com/build/workshops.
- Sandbox là "a free, pre-provisioned, time-limited AWS account", không cần thẻ. Mỗi lần dùng được 8 giờ, tính từ email báo sẵn sàng (chuẩn bị khoảng 15 phút, có khi tới 1 giờ), hết giờ thì tài khoản và mọi tài nguyên bị xóa. Giới hạn: mỗi lúc 1 sandbox, mỗi tuần 1 sandbox, tính lại vào Chủ nhật. Nếu tạo sandbox lỗi thì không mất lượt.
- Mỗi sandbox gắn với một workshop. Ngày 2026-12-25, 12 trong 214 workshop có sandbox: Strands Agents SDK, AWS Quick for Energy & Utilities, AWS Transform custom, Claude Code on Amazon Bedrock, Once Upon Agentic AI (Strands), Getting started with AgentCore, Storytelling with AWS Quick, Amazon Redshift, The AWS Step Functions Workshop, Building with Amazon Bedrock (Claude Code, Kiro, AgentCore, Strands), Amazon Connect, Building and scaling Agentic AI workflows (Lambda + Bedrock + Step Functions).
- Vào sandbox qua Workshop Studio (`catalog.us-east-1.prod.workshops.aws/join?access-code=...`); người dùng phải tự tick đồng ý Terms and Conditions rồi bấm "Join event". Agent không tick thay.
- Quyền IAM bị giới hạn theo workshop (đã kiểm với "AWS Quick for Energy & Utilities", 2026-12-25): `bedrock:InvokeModel` chạy được, còn `lambda:ListFunctions`, `dynamodb:ListTables`, `sqs:ListQueues` bị từ chối. Workshop khác có thể khác, nên đọc policy của role `WSParticipantRole` ngay sau khi join. Đừng thử quyền Bedrock bằng `list-foundation-models`: lệnh đó bị từ chối dù `InvokeModel` được phép ([log](../../evidence/aws-sandbox/2026-12-25/log.md)).
- Điều khoản: FAQ cho phép "write code, and experiment"; AWS Event Terms không nói gì về việc dùng tài khoản tạm. Ràng buộc khi viết bài nằm ở [terms.md](../../evidence/aws-sandbox/2026-12-25/terms.md).
- Lượt tuần 2026-12-21 đã dùng cho "AWS Quick for Energy & Utilities" (hết hạn khoảng 23:00 ngày 2026-12-25 giờ VN). Workshop gần nhất với bài "Lambda gọi Bedrock" là "Building and scaling Agentic AI workflows".

# Liên quan
[Landscape](community-builder-landscape.md) · [ADR 0001 — AWS-first](../decisions/0001-aws-first.md) · [Lịch mở đơn](../../roadmap/application-calendar.md)
