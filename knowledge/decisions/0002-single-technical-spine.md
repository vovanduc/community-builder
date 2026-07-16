---
type: decision
title: Một xương sống kỹ thuật duy nhất
description: Một trục "AI agent lên production trên cloud" thay vì ba thương hiệu cá nhân song song.
tags: [adr, positioning, content]
timestamp: 2026-07-16T00:00:00Z
---
# Quyết định
Giữ **một xương sống**: *đưa AI agent lên production trên cloud*; DevOps/IaC là lớp vận hành, cloud là nền (AWS trước). Định vị một câu: *"người giúp dev Việt Nam xây & vận hành hệ thống cloud/AI đáng tin cậy."*

# Lý do
- "Cloud + AI + DevOps" là 3 từ khóa dễ loãng; người ta cần nhớ bạn vì **một câu**.
- Chiều sâu 1 mảng thắng dàn trải — đủ để qua phỏng vấn GDE và thuyết phục hội đồng MVP.
- Một trục → một content engine → bằng chứng dùng chung cho mọi danh hiệu.

# Đánh đổi
- Từ chối cám dỗ chạy theo nhiều chủ đề hot cùng lúc.
- Mở rộng sang Azure/GCP **chỉ khi** có góc nhìn kỹ thuật thật, không mở rộng để "gom danh hiệu".

# Liên quan
[Landscape](../domain/community-builder-landscape.md) · [Content engine runbook](../runbooks/content-engine.md)
