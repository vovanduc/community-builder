---
type: runbook
title: Content Intake — phân tích nguồn → biến tấu thành nội dung gốc
description: Quy trình nạp bài viết/YouTube, phân tích, lưu, và chuyển thành ý tưởng gốc của mình.
tags: [runbook, content, intake, learning]
timestamp: 2026-07-16T00:00:00Z
when:
  - "Đã có bài viết hoặc video tham khảo và muốn chuyển thành một ý bài gốc"
  - "Đang gom nguồn cho một bài kỹ thuật và chưa biết lưu phân tích ở đâu"
---
# Mục tiêu
Biến việc đọc/xem nội dung hay thành **đầu vào có hệ thống** cho content engine — học, làm lại theo cách hiểu của mình, hoặc biến tấu theo góc nhìn riêng. KHÔNG tóm tắt/chép lại.

Nếu cần tìm nguồn mới trên mạng xã hội, dùng [Treg để tìm thảo luận kỹ thuật](treg-research.md). Ưu tiên Reddit cho thảo luận và X cho tin mới.

# Luồng
1. **Nạp:** đưa link + (video) transcript/ghi chú, hoặc dán nội dung. Với URL: tôi thử đọc; trang JS-heavy hoặc video → bạn cung cấp transcript/tóm tắt.
2. **Phân tích:** rút ý cốt lõi (ngắn, không nguyên văn) · chấm `spine_fit` 0–5 · nêu điểm mới · gợi ≥1 góc biến tấu · cảnh báo ranh giới sao chép.
3. **Lưu:** `content/intake/YYYY-MM-DD-<slug>.md` (từ `_source-analysis-template.md`) + 1 dòng vào `content/intake/index.md`.
4. **Chuyển hóa:** verdict `learn-rebuild`/`remix` → tạo idea trong `content/index.md`, luôn gắn nguồn để ghi công.

# Verdict
`learn-rebuild` (tự làm lại hands-on) · `remix` (đổi góc: AWS/VN/benchmark/phản biện/PO-lens) · `reference` (chỉ trích dẫn) · `skip`.

# Nguyên tắc chống loãng
- Chỉ giữ nguồn `spine_fit >= 3`. Nguồn hay nhưng lệch trục → `reference` hoặc `skip`.
- Mỗi nội dung xuất bản phải có **đóng góp gốc** đo được (thí nghiệm/dữ liệu/kết luận riêng), không phải kể lại.

# Liên quan
[Ranh giới nguyên gốc (gotcha)](../gotchas/originality-attribution.md) · [Content engine](content-engine.md) · [ADR 0002 — một xương sống](../decisions/0002-single-technical-spine.md)
