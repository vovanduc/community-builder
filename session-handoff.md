# Session Handoff

**Last Updated:** 2026-09-30

## Current Objective
**F004 (in-progress) — Bài #2 lab Workers cho stage-drop.** Bài #1 đã có repo + Pages landing; bài #2 nối local-first Hono vào Worker `lab` tại `lab.vovanduc.tech/stage-drop/`. Hub blog: DEV.to. Series: #1 teardown+clone local → #2 Cloudflare → #3 AWS → #4 agent-first/MCP.

## Done / verified context
- Portable CF agent-setup on stage-drop: [docs/agent-setup.md](https://github.com/vovanduc/stage-drop/blob/master/docs/agent-setup.md)
- `stage-drop` master HEAD `d8e02f2` đã có Workers lab scaffold: Worker name `lab`, path `/stage-drop`, R2 + KV adapters, `wrangler.jsonc`, `LAB.md`, `.github/workflows/deploy-lab.yml`
- GitHub Pages vẫn tách riêng: branch `master`, folder `/docs`, không deploy API lên Pages
- Custom Domain `lab.vovanduc.tech` đã live; có thể vẫn là Hello World cho tới khi deploy
- EN blog draft: [content/drafts/2026-09-23-stage-drop-bai-1-en.md](content/drafts/2026-09-23-stage-drop-bai-1-en.md) — **not published**

## Recommended Next Step
User chạy one-time setup trong `stage-drop`:

```bash
npm install
npx wrangler r2 bucket create stage-drop-blobs
npx wrangler kv namespace create META
# copy KV namespace id vào wrangler.jsonc -> kv_namespaces[0].id
npx wrangler deploy
```

Sau đó verify:
- `https://lab.vovanduc.tech/stage-drop/`
- `https://lab.vovanduc.tech/stage-drop/health` → `{"ok":true}`
- `https://lab.vovanduc.tech/` → lab hub JSON

Nếu dùng CI, set `CLOUDFLARE_API_TOKEN` và `CLOUDFLARE_ACCOUNT_ID` trong GitHub Actions secrets; không commit secrets. Sau khi lab live, user review EN draft → publish DEV.to (canonical tạm) → Viblo VI. **Không auto-publish.**

## Files
- `docs/plans/2026-09-30-bai-2-lab-workers.md` — plan/knowledge bài #2
- `docs/plans/2026-09-23-bai-1-stage-drop.md` — bài #1 decisions
- `content/drafts/2026-09-23-stage-drop-bai-1-en.md` — F004 bài #1 EN draft
- `feature_list.json` — F004 in-progress
- `progress.md` — current verified state
- https://github.com/vovanduc/stage-drop — demo (+ agent-setup + lab scaffold)
- https://vovanduc.github.io/stage-drop/ — Pages landing
- `knowledge/runbooks/cloudflare-agent-setup.md`
- `roadmap/roadmap.md` + `roadmap/application-calendar.md`
- `knowledge/runbooks/content-engine.md` · `content-intake.md` · `distribution.md`
- `content/intake/` · `evidence/`

## Blockers / cần user
- Tạo R2 bucket `stage-drop-blobs`, tạo KV namespace `META`, điền KV ID vào `wrangler.jsonc` và deploy; trước đó live app/health chưa verified.
- Publish DEV.to (no agent credentials); agent không tự publish.

## Ngữ cảnh cần nhớ
- Xương sống: "đưa sản phẩm AI lên production trên cloud — build cloud-native, vận hành đáng tin cậy" (AWS-first).
- 3 lớp: blog→repo→talk; hub rồi spoke (rel=canonical).
- Clone: **stage-drop**; hub tạm: **DEV.to**.
- Pages skin: **Custom polish** only; không restyle `docs/index.html` / `styles.css`.
- CF tooling: official agent-setup + skills/MCP, portable across agents.
- R2/KV binding là lab prerequisites; không commit token/account ID và không tạo DNS record thứ hai cho custom domain.
