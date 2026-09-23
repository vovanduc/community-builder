# Plan — Bài #1: Teardown Cloudflare Drop + stage-drop (local)

**Ngày:** 2026-09-23 · **Feature:** F004 · **Spec:** [docs/specs/2026-07-16-bai-1-drop-teardown-clone-design.md](../specs/2026-07-16-bai-1-drop-teardown-clone-design.md)

## Quyết định đã chốt (PO + user)
- **Repo demo:** `vovanduc/stage-drop` (public). Tên = stage (vùng tạm) + drop (kéo-thả). README: *inspired by Cloudflare Drop*, không dùng thương hiệu Cloudflare trong tên package.
- **Hub blog:** DEV.to làm canonical tạm; bản Việt trên Viblo; spoke Hashnode/AWS Builder Center sau.
- **Stack:** TypeScript + Hono + Vitest. Core portable + adapter local (FS + SQLite/in-memory). Chưa deploy cloud (#2/#3).
- **Cloudflare tooling (2026-09-23):** official [agent-setup prompt](https://developers.cloudflare.com/agent-setup/prompt.md) + `cloudflare/skills` (`npx -y skills add cloudflare/skills --skill '*' --yes --global`) + Wrangler in-repo ở **bài #2**. Setup **portable** across Claude / OpenCode / Orca / Cursor / Windsurf — host-specific plugins are optional convenience only (not the primary path). Doc shipped: `stage-drop` → [docs/agent-setup.md](https://github.com/vovanduc/stage-drop/blob/master/docs/agent-setup.md). Runbook: [knowledge/runbooks/cloudflare-agent-setup.md](../../knowledge/runbooks/cloudflare-agent-setup.md).
- **CF account check (2026-09-23, Vovanduc1989@gmail.com):** **0 Workers**; zone **`vovanduc.tech` NOT on account yet** — lab DNS/Workers remains bài #2 unblocker.
- **GitHub Pages (static docs only):**
  - Source = **Deploy from a branch** (không dùng GitHub Actions / `actions/deploy-pages`).
  - Branch = `master`, Folder = **`/docs`**.
  - Live docs: https://vovanduc.github.io/stage-drop/
  - Nội dung: `docs/index.html` + `docs/styles.css` (+ gallery `docs/shot-*.js`). Thêm `docs/.nojekyll` để Pages serve HTML tĩnh (tránh Jekyll README).
  - **Bật "Use your GitHub Pages website"** trong Settings → Pages (checkbox) — bắt buộc để site được serve/hiển thị đúng; đừng bỏ qua sau khi chọn branch `/docs`.
  - **Không** chạy upload/claim API trên Pages — API chỉ `npm run dev` / sau này Workers (bài #2).
  - Nếu Source = branch mà vẫn có workflow `deploy-pages` → Actions fail ~9s; xóa workflow (đã làm commit `96de48c`).
- **Lab domain (live demo — bài #2+):**
  - Base: **`https://lab.vovanduc.tech/`** (domain `vovanduc.tech`).
  - stage-drop: **`https://lab.vovanduc.tech/stage-drop/`**.
  - Tương lai: thêm lab khác dưới **`lab.vovanduc.tech/<name>/`** (path-based multi-demo).
  - Hosting: Cloudflare Workers (hoặc tương đương) — **không** GitHub Pages.
  - **CI/CD từ GitHub:**
    - **Pages docs:** giữ nguyên (branch `/docs`, không Actions deploy-pages) — lab domain **không ảnh hưởng** pipeline docs.
    - **Lab API:** pipeline **riêng** (ví dụ GitHub Actions + `wrangler deploy`) trên push `master`; route Worker gắn `lab.vovanduc.tech/stage-drop/*`. DNS/SSL `lab` trỏ Cloudflare một lần.
    - Path `/stage-drop/` cần base path / route prefix trong app (Hono `basePath`) + có thể một Worker router hoặc nhiều Worker routes theo path — thiết kế chi tiết ở bài #2, không chặn CI GitHub.
- **Landing UX (Pages):**
  - Theme: **default sáng**, nút sáng/tối (localStorage `stage-drop-theme`).
  - Ngôn ngữ: **VI + EN**, **default tiếng Việt** (audience VN), nút VI/EN (localStorage `stage-drop-lang`).
  - Architecture diagram: **Mermaid** + SVG fallback + nút **Phóng to** (modal).
  - **Skin chốt: Custom polish** (reviewed 7 options 2026-09-23; keep current hand-rolled `docs/index.html` + `styles.css`). Do not restyle to other skins.
  - Layout/lang fix đã ship trên remote (commits ~`9fa3953` styles, `3a7d3c2` index).

## Mục tiêu
Người đọc hiểu Drop (product + kiến trúc suy luận), chạy được clone local ≤5 phút, muốn đón bài #2/#3.

## Workstreams

### A. Repo `stage-drop` (Lớp 2) — làm trước
1. Tạo repo public + MIT.
2. Layout:
   - `src/core` — Hono app: upload / serve / claim / expire; interfaces `BlobStore`, `MetaStore`
   - `src/adapters/local` — FS blob + memory/SQLite meta
   - `src/server` — bootstrap local + sweep TTL
   - `public` — 1 trang kéo-thả tối giản
   - `fixtures/sample-site` — site mẫu cho E2E
3. Bảo mật scope #1: zip ≤10MB, ≤500 files, chặn zip-slip, content-type allowlist, rate limit IP in-memory, claim token ≥128-bit chỉ lưu hash, one-shot.
4. Tests Vitest (bắt buộc xanh):
   - claim đúng một lần + hết hạn
   - TTL → 410 Gone
   - zip-slip bị chặn; vượt size bị từ chối
   - serve đúng content-type
   - E2E: upload → mở URL → claim sống sau sweep; không claim → 410
5. README: quickstart ≤5 phút, architecture diagram (mermaid), inspired-by + link Drop + llms.txt.
6. GitHub Pages companion site dưới `docs/` (cấu hình như mục Quyết định).
7. Portable agent-setup doc (`docs/agent-setup.md`) — done 2026-09-23.

### B. Blog (Lớp 1) — sau khi repo xanh
1. Draft EN theo outline spec §3 → publish DEV.to (canonical tạm).
2. Bản VI → Viblo.
3. Architecture diagram + đoạn code trong bài.
4. Ghi `evidence/blog/` + `evidence/demos/` + cập nhật `content/index.md` → `published`.

### C. State harness (community-builder)
1. Cập nhật spec status → approved.
2. `progress.md` / `session-handoff.md` / `feature_list.json` evidence sau mỗi milestone.
3. `./init.sh` vẫn xanh.

## Thứ tự thực thi
1. Push plan này + đánh dấu spec approved.
2. Scaffold `stage-drop` + tests xanh (milestone A).
3. Draft blog EN (milestone B) — publish cần account DEV.to của user.
4. Evidence + flush knowledge.

## Ngoài scope (bài #1)
Deploy CF/AWS live · lab.vovanduc.tech DNS/Workers (bài #2) · llms.txt/MCP (#4) · talk/clip · Postiz (F006).

## Definition of Done (bài #1)
Khớp spec §6: repo public + README reproduce + tests xanh · blog hub+spoke+Viblo · evidence logged · `./init.sh` xanh.

## Rủi ro
- Publish blog phụ thuộc tài khoản DEV.to/Viblo của user → repo+draft có thể xong trước.
- Drop thay đổi UI → teardown ghi ngày quan sát + screenshot khi viết bài.
- Zone `vovanduc.tech` chưa trên CF account → chặn lab deploy đến khi DNS/zone gắn (bài #2).
