---
type: runbook
title: OSS contribution — sẵn sàng tạo PR vào hệ sinh thái Cloudflare
description: Quy trình biến việc build F004 (Drop clone) thành issue/PR chất lượng trên Hono / workers-sdk / Agents SDK — nền hồ sơ cho Cloudflare Community Engineer.
tags: [runbook, oss, contribution, hono, workers-sdk, agents-sdk, cloudflare]
timestamp: 2026-08-17T00:00:00Z
verified: 2026-08-17 (chiến lược; chi tiết CONTRIBUTING từng repo ⚠️ verify khi bắt đầu)
---
# Nguyên tắc
- **1 repo chính, không rải.** Contributor graph + maintainer nhớ mặt chỉ hình thành khi đóng góp lặp lại trên cùng repo.
- **Contribution mọc từ việc thật (F004)**, không bịa việc để có PR. Gặp docs thiếu / edge case / bug khi build clone Drop → đó là nguyên liệu.
- **Issue có repro tối thiểu ≈ giá trị gần bằng PR.** Không fix được vẫn ghi điểm.
- **PR nhỏ thắng PR to:** docs, test, bugfix 1 hàm. PR to đầu tiên thường bị treo review.

# Repo mục tiêu (ưu tiên theo thứ tự)
| Repo | Vì sao | Ghi chú |
|---|---|---|
| `honojs/hono` (+ `honojs/website` cho docs) | Workers-native, dùng ngay trong Drop clone; cộng đồng thân thiện, nhiều good-first-issue | Trong "quỹ đạo" Community Engineer (blog nêu tên) |
| `cloudflare/workers-sdk` (wrangler, miniflare) | Chạm hằng ngày khi build F004; repo chính chủ Cloudflare | Monorepo lớn — bắt đầu từ docs/test |
| `cloudflare/agents` (Agents SDK) | Khớp trục "AI agent lên production" | Trẻ hơn → nhiều gap docs, dễ có chỗ đóng góp |

# Quy trình mỗi lần gặp vấn đề (khi build F004)
1. **Ghi lại ngay:** lỗi gì, phiên bản, config, expected vs actual. Đừng để trôi qua rồi quên.
2. **Repro tối thiểu:** tách khỏi codebase clone Drop → repo/gist nhỏ nhất tái hiện được lỗi.
3. **Search issue cũ trước** (open + closed). Trùng → comment bổ sung repro thay vì mở mới.
4. **Mở issue** theo template của repo, đính repro. Tiếng Anh, ngắn, đủ.
5. **Fix được → PR:** đọc `CONTRIBUTING.md` của repo TRƯỚC (setup, test, convention commit/changeset — mỗi repo khác nhau, ⚠️ verify tại chỗ, đừng đoán); PR link tới issue; kèm test cho bugfix.
6. **Ghi evidence:** link issue/PR vào `evidence/open-source/` + tracker.

# Mục tiêu đo được (trước khi đơn Community Engineer mở)
- **3–5 merged PR + vài issue chất lượng trên 1 repo** (đủ xuất hiện contributor graph).
- Nhịp đều > dồn cục: 1–2 contribution/tháng bền hơn 5 PR một tuần rồi biến mất.

# Liên quan
[Cloudflare programs](../domain/cloudflare-programs.md) · [How to apply](how-to-apply.md) · [Gotcha: lỡ cửa mở đơn](../gotchas/application-windows.md)
