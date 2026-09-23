# Session Handoff

**Last Updated:** 2026-09-23

## Current Objective
**F004 (in-progress) — Scaffolding stage-drop.** Spec bài #1 đã **approved 2026-09-23**. Repo public: https://github.com/vovanduc/stage-drop (portable Hono core + local FS/memory adapters + Vitest). Hub blog: DEV.to. Series vẫn: #1 teardown+clone local → #2 Cloudflare → #3 AWS → #4 agent-first.

## Recommended Next Step
Finish tests polish if needed + **blog draft** (teardown Cloudflare Drop + local clone demo, link repo). Do **not** publish to DEV.to from the agent (no publish credentials). Sau draft: user review → publish hub DEV.to → spoke.

## Files
- `feature_list.json` — F004 in-progress; evidence includes stage-drop URL + approval 2026-09-23
- `docs/specs/2026-07-16-bai-1-drop-teardown-clone-design.md` — approved 2026-09-23
- https://github.com/vovanduc/stage-drop — demo repo
- `roadmap/roadmap.md` + `roadmap/application-calendar.md` — lộ trình + lịch mở đơn
- `knowledge/runbooks/content-engine.md` · `content-intake.md` · `distribution.md` — quy trình nội dung
- `content/intake/` — phễu nguồn · `evidence/` — nơi log bằng chứng

## Ngữ cảnh cần nhớ
- Xương sống cố định: "đưa sản phẩm AI lên production trên cloud — build cloud-native, vận hành đáng tin cậy" (AWS-first). Chốt lại 2026-07-16 theo profile thật (dev→devops→cloud infra→lead product); không đổi trục ≥12 tháng.
- Mỗi nội dung = 3 lớp (blog→repo→talk); xuất bản hub trước rồi spoke (rel=canonical) — xem knowledge/runbooks/distribution.md.
- Nguồn tham khảo qua phễu intake (content/intake) + guardrail nguyên gốc (knowledge/gotchas/originality-attribution.md).
- Repo clone tên: **stage-drop**; hub tạm: **DEV.to**.

## Blockers / cần user
- Xác nhận lịch mở đơn CNCF/HashiCorp/GCP trên trang chính thức.
- Blog publish: user tự đăng DEV.to (agent không có credentials).
- (Tùy chọn) connect ~/Code/dcnet/flow nếu muốn đối chiếu cấu trúc harness mẫu.
