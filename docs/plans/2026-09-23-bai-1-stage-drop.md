# Plan — Bài #1: Teardown Cloudflare Drop + stage-drop (local)

**Ngày:** 2026-09-23 · **Feature:** F004 · **Spec:** [docs/specs/2026-07-16-bai-1-drop-teardown-clone-design.md](../specs/2026-07-16-bai-1-drop-teardown-clone-design.md)

## Quyết định đã chốt (PO + user)
- **Repo demo:** `vovanduc/stage-drop` (public). Tên = stage (vùng tạm) + drop (kéo-thả). README: *inspired by Cloudflare Drop*, không dùng thương hiệu Cloudflare trong tên package.
- **Hub blog:** DEV.to làm canonical tạm; bản Việt trên Viblo; spoke Hashnode/AWS Builder Center sau.
- **Stack:** TypeScript + Hono + Vitest. Core portable + adapter local (FS + SQLite/in-memory). Lab Workers (#2) live.
- **GitHub Pages (redirect only):**
  - Source = **Deploy from a branch** (không dùng GitHub Actions / `actions/deploy-pages`).
  - Branch = `master`, Folder = **`/docs`**.
  - Live: https://vovanduc.github.io/stage-drop/ → **https://github.com/vovanduc/stage-drop** (meta refresh + JS + noscript).
  - Keep `docs/.nojekyll`. Intro landing retired (2026-10-01). Architecture mermaid canonical in README.
- **Lab domain:** https://lab.vovanduc.tech/stage-drop/ (Worker, not Pages). Health OK.

## Mục tiêu
Người đọc hiểu Drop + chạy clone / thử lab; muốn đón bài #2/#3.

## Blog tip (locked 2026-10-01) — tip section = **two links only**
1. Pages → repo: https://vovanduc.github.io/stage-drop/
2. Live lab: https://lab.vovanduc.tech/stage-drop/
Optional health: https://lab.vovanduc.tech/stage-drop/health  
Do **not** promote a separate Pages landing essay.

## Publish rules (durable)
See **[docs/plans/publish-checklist.md](./publish-checklist.md)**:
- Always include mermaid architecture diagrams in the post body
- Tip = Pages→repo + lab demo
- Body from `.md` in community-builder
- DEV.to EN then Viblo VI later
- Don’t skip diagrams on later posts (bài #2/#3/…)

## Workstreams
### A. Repo — done (Pages redirect `e085845` / tip `2a42d33`)
### B. Blog — EN draft updated with mermaid + tip (2026-10-01); publish DEV.to when auth available
### C. Harness — progress + publish-checklist (2026-10-01)

## Recommended next
Publish DEV.to with `published: true` (user asked đăng). Record live URL. Viblo VI after.
