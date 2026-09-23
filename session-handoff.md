# Session Handoff

**Last Updated:** 2026-09-23

## Current Objective
**F004 (in-progress) — Bài #1 stage-drop.** Spec approved 2026-09-23. Repo: https://github.com/vovanduc/stage-drop. Pages: https://vovanduc.github.io/stage-drop/ (VI default + EN, light theme, Mermaid+expand). **Skin locked: Custom polish** (2026-09-23; do not restyle). Layout/lang fix already on remote. Hub blog: DEV.to. Series: #1 teardown+clone local → #2 Cloudflare → #3 AWS → #4 agent-first.

**Agent-setup (2026-09-23):** Portable Cloudflare agent doc on stage-drop — [docs/agent-setup.md](https://github.com/vovanduc/stage-drop/blob/master/docs/agent-setup.md) (official prompt + skills + MCP URLs; Claude/OpenCode/Orca/Cursor-ready). CF MCPs connected. Account note: zone `vovanduc.tech` **not** on CF account yet; **0 Workers**. Next = **blog EN draft**.

## Recommended Next Step
**Blog EN draft** (teardown Cloudflare Drop + local clone demo; link repo + Pages). Do **not** publish from agent. User review → publish hub DEV.to → spoke (Viblo VI, Hashnode/Builder Center). Do not overwrite Pages `docs/index.html` / `styles.css` casually.

## Files
- `feature_list.json` — F004 in-progress; evidence includes stage-drop + Pages URL + approval 2026-09-23
- `docs/plans/2026-09-23-bai-1-stage-drop.md` — skin Custom polish + CF tooling/account decisions
- `docs/specs/2026-07-16-bai-1-drop-teardown-clone-design.md` — approved 2026-09-23
- https://github.com/vovanduc/stage-drop — demo repo (+ `docs/agent-setup.md`)
- https://vovanduc.github.io/stage-drop/ — Pages landing
- `knowledge/runbooks/cloudflare-agent-setup.md` — pointer to official prompt + stage-drop doc
- `roadmap/roadmap.md` + `roadmap/application-calendar.md` — lộ trình + lịch mở đơn
- `knowledge/runbooks/content-engine.md` · `content-intake.md` · `distribution.md` — quy trình nội dung
- `content/intake/` — phễu nguồn · `evidence/` — nơi log bằng chứng

## Ngữ cảnh cần nhớ
- Xương sống cố định: "đưa sản phẩm AI lên production trên cloud — build cloud-native, vận hành đáng tin cậy" (AWS-first). Chốt lại 2026-07-16 theo profile thật (dev→devops→cloud infra→lead product); không đổi trục ≥12 tháng.
- Mỗi nội dung = 3 lớp (blog→repo→talk); xuất bản hub trước rồi spoke (rel=canonical) — xem knowledge/runbooks/distribution.md.
- Nguồn tham khảo qua phễu intake (content/intake) + guardrail nguyên gốc (knowledge/gotchas/originality-attribution.md).
- Repo clone tên: **stage-drop**; hub tạm: **DEV.to**.
- Pages skin: **Custom polish** only going forward.
- CF tooling: official agent-setup + skills + Wrangler (bài #2); portable across agents.

## Blockers / cần user
- Xác nhận lịch mở đơn CNCF/HashiCorp/GCP trên trang chính thức.
- Blog publish: user tự đăng DEV.to (agent không có credentials).
- Zone `vovanduc.tech` chưa trên CF account — cần gắn DNS trước lab Workers (bài #2).
- (Tùy chọn) connect ~/Code/dcnet/flow nếu muốn đối chiếu cấu trúc harness mẫu.
