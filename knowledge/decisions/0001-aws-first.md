---
type: decision
title: Bắt đầu bằng AWS Community Builders
description: AWS CB là điểm khởi đầu vì rào cản thấp, quy trình rõ, bằng chứng tái sử dụng được.
tags: [adr, aws, strategy]
timestamp: 2026-07-16T00:00:00Z
---
# Quyết định
Chọn **AWS Community Builders** làm danh hiệu mục tiêu đầu tiên; các danh hiệu khác mở rộng sau.

# Lý do
- Đường ứng tuyển tương đối rõ, chấp nhận người **đang trên hành trình** xây cộng đồng.
- Bằng chứng cần có (blog, demo GitHub, workshop, mentoring, Q&A, meetup) **tái sử dụng được** cho GDE/MVP/Docker/CNCF/HashiCorp.
- Hạng mục AI Engineering/Serverless khớp trục "đưa sản phẩm lên cloud và kết hợp AI". **Cập nhật 2026-12-21:** nộp Serverless (tạm thời, để được nhận trước); chuyển lên AI Engineering sau khi có đủ bài AI chạy thật (xem [aws-programs](../domain/aws-programs.md)).

# Đánh đổi
- AWS CB mở đơn ~1 lần/năm → phải canh cửa (xem [gotcha](../gotchas/application-windows.md)).
- Không nên làm nội dung "cho AWS" một cách hẹp → chọn chủ đề giao nhau (GenAI/agents, DevOps/IaC, serverless), triển khai demo trên AWS rồi mở rộng.

# Liên quan
[AWS programs](../domain/aws-programs.md) · [ADR 0002](0002-single-technical-spine.md) · [Roadmap](../../roadmap/roadmap.md)
