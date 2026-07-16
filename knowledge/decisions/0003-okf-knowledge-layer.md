---
type: decision
title: Dùng OKF làm lớp tri thức của repo
description: Áp Open Knowledge Format (Google Cloud) cho knowledge/ để tri thức lâu bền, vendor-neutral, sống trong git.
tags: [adr, okf, knowledge]
timestamp: 2026-07-16T00:00:00Z
resource: https://cloud.google.com/blog/products/data-analytics/how-the-open-knowledge-format-can-improve-data-sharing
---
# Quyết định
Tổ chức `knowledge/` theo **OKF v0.1** (Google Cloud, 2026-06-12): thư mục markdown + YAML frontmatter (`type` bắt buộc), liên kết graph, sống trong version control.

# Lý do
- Vendor-neutral, không SDK/runtime — chỉ markdown + git, hợp một repo cá nhân.
- Tách bạch **State** (roadmap/tracker: "đang ở đâu") khỏi **Knowledge** ("chương trình *là gì*").
- Tri thức về chương trình đổi ít theo năm nhưng cần cập nhật chính xác → hợp lớp knowledge có `timestamp` + `log.md`.

# Đánh đổi
- Cần kỷ luật "Knowledge Flush" cuối mỗi lần cập nhật (ghi `log.md`).

# Nguồn
[Google Cloud — Introducing OKF](https://cloud.google.com/blog/products/data-analytics/how-the-open-knowledge-format-can-improve-data-sharing) · [OKF spec & samples](https://github.com/GoogleCloudPlatform/knowledge-catalog/tree/main/okf)
