# Plan — Bài #1: Teardown Cloudflare Drop + stage-drop (local)

**Ngày:** 2026-09-23 · **Feature:** F004 · **Spec:** [docs/specs/2026-07-16-bai-1-drop-teardown-clone-design.md](../specs/2026-07-16-bai-1-drop-teardown-clone-design.md)

## Quyết định đã chốt (PO + user)
- **Repo demo:** `vovanduc/stage-drop` (public). Tên = stage (vùng tạm) + drop (kéo-thả). README: *inspired by Cloudflare Drop*, không dùng thương hiệu Cloudflare trong tên package.
- **Hub blog:** DEV.to làm canonical tạm; bản Việt trên Viblo; spoke Hashnode/AWS Builder Center sau.
- **Stack:** TypeScript + Hono + Vitest. Core portable + adapter local (FS + SQLite/in-memory). Lab Workers (#2) live.
- **GitHub Pages (static docs only):**
  - Source = **Deploy from a branch** (không dùng GitHub Actions / `actions/deploy-pages`).
  - Branch = `master`, Folder = **`/docs`**.
  - Live docs: https://vovanduc.github.io/stage-drop/
  - **Skin chốt: Custom polish**; VI default + EN; light default. Keep `docs/.nojekyll`.
  - **2026-10-01:** landing có architecture (mermaid flow + state machine + claim) + link lab Worker. Tip blog: **repo + Pages + lab**.
- **Lab domain:** https://lab.vovanduc.tech/stage-drop/ (Worker, not Pages). Health OK.

## Mục tiêu
Người đọc hiểu Drop + chạy clone / thử lab; muốn đón bài #2/#3.

## Blog trio (ready)
1. Source: https://github.com/vovanduc/stage-drop
2. Intro Pages: https://vovanduc.github.io/stage-drop/
3. Live lab: https://lab.vovanduc.tech/stage-drop/

## Workstreams
### A. Repo — done (incl. Pages arch 2026-10-01)
### B. Blog — EN draft ready; publish needs user DEV.to
### C. Harness — progress updated 2026-10-01

## Recommended next
User review EN draft → publish DEV.to. Do **not** auto-publish.
