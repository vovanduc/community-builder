# Session Handoff

**Last Updated:** 2026-09-23

## Current Objective
**F004 (in-progress) — Bài #1 stage-drop.** Spec approved 2026-09-23. Repo: https://github.com/vovanduc/stage-drop. Pages: https://vovanduc.github.io/stage-drop/ (VI default + EN, light theme, Mermaid+expand). **Skin locked: Custom polish** (do not restyle). Hub blog: DEV.to. Series: #1 teardown+clone local → #2 Cloudflare → #3 AWS → #4 agent-first.

**Done this session:**
- Portable CF agent-setup on stage-drop: [docs/agent-setup.md](https://github.com/vovanduc/stage-drop/blob/master/docs/agent-setup.md)
- CF MCPs connected; zone `vovanduc.tech` **not** on account; **0 Workers**
- EN blog draft: [content/drafts/2026-09-23-stage-drop-bai-1-en.md](content/drafts/2026-09-23-stage-drop-bai-1-en.md) — **not published**

## Recommended Next Step
**User review EN draft → publish DEV.to** (canonical tạm) → Viblo VI. Do **not** publish from agent. Do not overwrite Pages `docs/index.html` / `styles.css`. Bài #2 needs zone on CF account.

## Files
- `content/drafts/2026-09-23-stage-drop-bai-1-en.md` — F004 bài #1 EN draft
- `feature_list.json` — F004 in-progress
- `docs/plans/2026-09-23-bai-1-stage-drop.md` — CF tooling + account decisions
- `docs/specs/2026-07-16-bai-1-drop-teardown-clone-design.md` — approved 2026-09-23
- https://github.com/vovanduc/stage-drop — demo (+ agent-setup)
- https://vovanduc.github.io/stage-drop/ — Pages landing
- `knowledge/runbooks/cloudflare-agent-setup.md`
- `roadmap/roadmap.md` + `roadmap/application-calendar.md`
- `knowledge/runbooks/content-engine.md` · `content-intake.md` · `distribution.md`
- `content/intake/` · `evidence/`

## Ngữ cảnh cần nhớ
- Xương sống: "đưa sản phẩm AI lên production trên cloud — build cloud-native, vận hành đáng tin cậy" (AWS-first).
- 3 lớp: blog→repo→talk; hub rồi spoke (rel=canonical).
- Clone: **stage-drop**; hub tạm: **DEV.to**.
- Pages skin: **Custom polish** only.
- CF tooling: official agent-setup + skills + Wrangler (bài #2); portable across agents.

## Blockers / cần user
- Publish DEV.to (no agent credentials).
- Zone `vovanduc.tech` chưa trên CF account — chặn lab Workers (#2).
- Xác nhận lịch mở đơn CNCF/HashiCorp/GCP.
