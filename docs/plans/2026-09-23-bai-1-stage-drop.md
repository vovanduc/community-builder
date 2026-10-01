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

## Blog tip (updated 2026-10-01)
1. Source: https://github.com/vovanduc/stage-drop
2. Pages → repo redirect: https://vovanduc.github.io/stage-drop/
3. Live lab: https://lab.vovanduc.tech/stage-drop/

(Intro landing retired — tip = redirect + lab demo.)

## Workstreams
### A. Repo — done (Pages redirect `e085845` / tip `2a42d33`)
### B. Blog — EN draft ready; publish needs user DEV.to
### C. Harness — progress updated 2026-10-01 (redirect note)

## Recommended next
User review EN draft → publish DEV.to. Do **not** auto-publish.
