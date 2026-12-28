---
type: decision
title: Một xương sống kỹ thuật, một app, nhiều nền tảng
description: Một trục "đưa sản phẩm lên cloud và kết hợp AI"; cùng một app lần lượt ghé nhiều nền tảng thay vì nhiều thương hiệu cá nhân song song.
tags: [adr, positioning, content, multi-platform]
timestamp: 2026-12-28T00:00:00Z
---
# Quyết định
Giữ **một xương sống**: *đưa sản phẩm lên cloud và kết hợp AI — build cloud-native, vận hành đáng tin cậy*; DevOps/IaC là lớp vận hành, cloud là nền (AWS trước). Định vị một câu: *"người giúp dev Việt Nam đưa sản phẩm lên cloud và kết hợp AI — không chỉ demo."*

> **Cập nhật 2026-12-28 — một app, nhiều nền tảng.** Anh Đức muốn mở rộng ra nhiều nền tảng, không chỉ AWS và Google. Xương sống giữ nguyên; cách mở rộng đổi như sau:
> - Cùng một app (màn hình bếp cho quán nhỏ) được dựng lại trên từng nền tảng. Mỗi bản trả lời cùng ba câu hỏi: đơn mới tới bếp bằng cách nào, quán này có đọc được đơn quán kia không, tốn bao nhiêu.
> - Thứ tự: AWS → Google (Firestore, F014) → Cloudflare (Durable Objects) → Microsoft (Azure). Azure đi sau cùng vì tài khoản cần thẻ.
> - Mỗi lúc một nền tảng. Bài Google chỉ bắt đầu khi đơn AWS Community Builders đã nộp và bài 4 của series màn hình bếp đã đăng.
> - Tạo tài khoản miễn phí và tham gia nhóm trên mọi nền tảng thì làm lúc nào cũng được.
> - Bản đồ: [roadmap/ban-do-nen-tang.html](../../roadmap/ban-do-nen-tang.html). Nguồn: [platform-map](../domain/platform-map.md).

> **Cập nhật 2026-12-07:** đổi từ "đưa sản phẩm AI lên production trên cloud" sang "**đưa sản phẩm lên cloud và kết hợp AI**". Anh Đức chốt: cloud là phần chắc chắn, AI là một phần của sản phẩm chứ không phải trục xoay quanh. Câu mới bao quát và rộng hơn, nên bài thực hành các dịch vụ AWS không có AI vẫn nằm trong trục. Hạng mục nộp AWS Community Builders vẫn giữ **AI Engineering**.

> **Cập nhật 2026-07-16 (cùng ngày, trước khi publish nội dung nào):** đổi từ "AI agent" → "**sản phẩm AI**". Lý do: khớp profile thật của tác giả (dev → devops → cloud infra → **lead product** xây sản phẩm tích hợp AI). "AI agent" là kỹ thuật con, không phải công việc hằng ngày → giữ 12 tháng sẽ dễ rơi vào content tóm-tắt-tài-liệu. "Sản phẩm AI lên production" bao trùm agent/RAG/GenAI feature và tận dụng góc nhìn hiếm: người đã ship + vận hành sản phẩm AI thật. Kèm nguyên tắc **cloud-native by design** (lõi portable, AWS là deploy target #1) để không phụ thuộc một hãng — xem [ADR 0001](0001-aws-first.md).

# Lý do
- "Cloud + AI + DevOps" là 3 từ khóa dễ loãng; người ta cần nhớ bạn vì **một câu**.
- Chiều sâu 1 mảng thắng dàn trải — đủ để qua phỏng vấn GDE và thuyết phục hội đồng MVP.
- Một trục → một content engine → bằng chứng dùng chung cho mọi danh hiệu.

# Đánh đổi
- Từ chối cám dỗ chạy theo nhiều chủ đề hot cùng lúc.
- Sang nền tảng mới bằng app chung và số đo thật, không mở rộng để "gom danh hiệu". (Trước 2026-12-28: chỉ mở sang Azure/GCP khi có góc nhìn kỹ thuật thật; app chung là cách bảo đảm điều đó.)

# Liên quan
[Landscape](../domain/community-builder-landscape.md) · [Content engine runbook](../runbooks/content-engine.md)
