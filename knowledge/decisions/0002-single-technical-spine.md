---
type: decision
title: Một xương sống kỹ thuật duy nhất
description: Một trục "đưa sản phẩm lên cloud và kết hợp AI" thay vì ba thương hiệu cá nhân song song.
tags: [adr, positioning, content]
timestamp: 2026-07-16T00:00:00Z
---
# Quyết định
Giữ **một xương sống**: *đưa sản phẩm lên cloud và kết hợp AI — build cloud-native, vận hành đáng tin cậy*; DevOps/IaC là lớp vận hành, cloud là nền (AWS trước). Định vị một câu: *"người giúp dev Việt Nam đưa sản phẩm lên cloud và kết hợp AI — không chỉ demo."*

> **Cập nhật 2026-12-07:** đổi từ "đưa sản phẩm AI lên production trên cloud" sang "**đưa sản phẩm lên cloud và kết hợp AI**". Anh Đức chốt: cloud là phần chắc chắn, AI là một phần của sản phẩm chứ không phải trục xoay quanh. Câu mới bao quát và rộng hơn, nên bài thực hành các dịch vụ AWS không có AI vẫn nằm trong trục. Hạng mục nộp AWS Community Builders vẫn giữ **AI Engineering**.

> **Cập nhật 2026-07-16 (cùng ngày, trước khi publish nội dung nào):** đổi từ "AI agent" → "**sản phẩm AI**". Lý do: khớp profile thật của tác giả (dev → devops → cloud infra → **lead product** xây sản phẩm tích hợp AI). "AI agent" là kỹ thuật con, không phải công việc hằng ngày → giữ 12 tháng sẽ dễ rơi vào content tóm-tắt-tài-liệu. "Sản phẩm AI lên production" bao trùm agent/RAG/GenAI feature và tận dụng góc nhìn hiếm: người đã ship + vận hành sản phẩm AI thật. Kèm nguyên tắc **cloud-native by design** (lõi portable, AWS là deploy target #1) để không phụ thuộc một hãng — xem [ADR 0001](0001-aws-first.md).

# Lý do
- "Cloud + AI + DevOps" là 3 từ khóa dễ loãng; người ta cần nhớ bạn vì **một câu**.
- Chiều sâu 1 mảng thắng dàn trải — đủ để qua phỏng vấn GDE và thuyết phục hội đồng MVP.
- Một trục → một content engine → bằng chứng dùng chung cho mọi danh hiệu.

# Đánh đổi
- Từ chối cám dỗ chạy theo nhiều chủ đề hot cùng lúc.
- Mở rộng sang Azure/GCP **chỉ khi** có góc nhìn kỹ thuật thật, không mở rộng để "gom danh hiệu".

# Liên quan
[Landscape](../domain/community-builder-landscape.md) · [Content engine runbook](../runbooks/content-engine.md)
