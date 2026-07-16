# Progress

**Last Updated:** 2026-07-16

## Current Verified State (2026-07-16)
- Repo khởi tạo: roadmap, tracker (5 sheet), content engine + intake, evidence, knowledge/ (OKF).
- Harness hoàn chỉnh theo dcnet-workflow: **validate-harness.mjs 100/100** (25/25 checks PASS).
- Verify: `./init.sh` BASELINE OK (cấu trúc + JSON + 0 broken md links) — fail-fast (`set -euo pipefail`).

## Đã xong
- F001 Lộ trình + tracker + OKF knowledge — done.
- F002 Content intake + distribution — done.
- F003 Harness + CLAUDE.md (dcnet-workflow) — done (evidence: audit 100/100, 2026-07-16).

## Đang làm
- (không có — chọn F004 để bắt đầu)

## Recommended Next Step
F004 Bậc 1: brainstorm spec bài kỹ thuật #1 (`docs/specs/`) theo xương sống "đưa sản phẩm AI lên production trên cloud" (AWS-first); flip F004 → in-progress.

## Ghi chú
- harness-creator ĐÃ có tại `~/.claude/skills/harness-creator` → audit bằng `node .../validate-harness.mjs --target .`.
- Lịch mở đơn CNCF/HashiCorp/GCP còn ⚠️ cần xác nhận (xem roadmap/application-calendar.md).
- **AWS CB:** đã vào waitlist (2026-07-16 22:14, evidence/aws-cb-waitlist-2026-07-16.md). Đợt 2026 đã đóng 21/01/2026; đợt sau dự kiến **đầu tháng 1/2027** — sẽ nhận 1 email báo mở đơn (không có email xác nhận waitlist). Check trang chính thức dày hơn từ tháng 12/2026.
