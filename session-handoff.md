# Session Handoff

**Last Updated:** 2026-10-06

## Current Objective
**F004 (in-progress) — Bài #1 đã đăng cả DEV.to (EN) và Viblo (VI, công khai) ngày 2026-10-06; tiếp theo bài #2.** Lab Workers bài #2 đã live tại `lab.vovanduc.tech/stage-drop/`. Hub blog: DEV.to. Series: #1 teardown+clone local → #2 Cloudflare → #3 AWS → #4 agent-first/MCP.

## Done / verified context
- Portable CF agent-setup on stage-drop: [docs/agent-setup.md](https://github.com/vovanduc/stage-drop/blob/master/docs/agent-setup.md)
- `stage-drop` Workers lab scaffold + deploy (2026-10-01): Worker `lab`, path `/stage-drop`, R2 `stage-drop-blobs`, KV META `057096fc08454841a23fbef8243a9344`, `wrangler.jsonc` (`cf4d24e`), `LAB.md`, `.github/workflows/deploy-lab.yml`
- Deploy version `30fad5ed-fd7f-42b6-80b5-e60bbc15533c`; health verified `{"ok":true}` at `/stage-drop/health`
- GitHub Pages vẫn tách riêng: branch `master`, folder `/docs`, không deploy API lên Pages
- Auto-deploy workflow: **push to `master`** (path filters on src/public/wrangler/package), **not** on PR open; also `workflow_dispatch`. Needs secrets `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` or CI stays idle.
- Bài #1 EN: https://dev.to/vovanduc/instant-static-staging-without-an-account-tearing-down-cloudflare-drop-and-building-stage-drop-46ep — **published 2026-10-06** (nguồn: [content/drafts/2026-09-23-stage-drop-bai-1-en.md](content/drafts/2026-09-23-stage-drop-bai-1-en.md))
- Bài #1 VI: https://viblo.asia/p/staging-web-tinh-tuc-thi-khong-can-tai-khoan-mo-xe-cloudflare-drop-va-tu-dung-stage-drop-OXLA0xmwJGr — **public 2026-10-06**; Viblo không render mermaid (đã kiểm) nên 2 sơ đồ là PNG từ `content/drafts/assets/`.

**Done 2026-09-28 (ngoài F004 — demo v4 theo yêu cầu user, commit 2026-10-01):**
- `demos/bang-lang/v4-ban-goc/` — dựng lại sát bản gốc teamLab (cơ chế 4 nhóm chức năng) + âm thanh Web Audio; user: "bản giống thật nhất mà tôi thấy".
- Tri thức: `knowledge/domain/bang-phan-ti-hon.md` (mọi cơ chế + mẹo chơi), `knowledge/runbooks/bang-phan-ti-hon-van-hanh.md`, ADR `0004`, gotcha `knowledge/gotchas/demo-web-agent.md`.
- Hợp đồng build: `docs/plans/2026-09-28-bang-phan-v4-contract.md` + `docs/plans/2026-09-28-bang-phan-v4-sound-contract.md`.

## Recommended Next Step
Viết bài #2 (Workers lab) theo `docs/plans/publish-checklist.md`: draft EN → DEV.to (nháp → preview → publish) → bản VI Viblo với sơ đồ PNG. **Không auto-publish.**

**Theo dõi số liệu bài (user yêu cầu 2026-10-06), mỗi tuần:** `DEV_TO_API_KEY=$(security find-generic-password -s devto -w) python3 evidence/blog/devto-stats.py` → nối dòng vào `evidence/blog/devto-stats.csv`; cập nhật cột Tác động ở `evidence/index.md`. Key nằm trong Keychain service `devto` (đã cất 2026-10-06, đã gọi API thử thành công), không bao giờ ghi vào repo.

Optional CI: add GitHub Actions secrets on `vovanduc/stage-drop`, then future `git push origin master` (đụng path trong workflow) sẽ auto `wrangler deploy`. Manual deploy vẫn: `npm run deploy` sau `wrangler login`.

## Files
- `docs/plans/2026-09-30-bai-2-lab-workers.md` — plan/knowledge bài #2
- `docs/plans/2026-09-23-bai-1-stage-drop.md` — bài #1 decisions
- `content/drafts/2026-09-23-stage-drop-bai-1-en.md` — F004 bài #1 EN draft
- `feature_list.json` — F004 in-progress
- `progress.md` — current verified state
- https://github.com/vovanduc/stage-drop — demo (+ agent-setup + lab live)
- https://lab.vovanduc.tech/stage-drop/ — live lab
- https://vovanduc.github.io/stage-drop/ — Pages landing
- `knowledge/runbooks/cloudflare-agent-setup.md`
- `roadmap/roadmap.md` + `roadmap/application-calendar.md`
- `knowledge/runbooks/content-engine.md` · `content-intake.md` · `distribution.md`
- `content/intake/` · `evidence/`
- `demos/bang-lang/v4-ban-goc/` — demo dựng lại sát bản gốc teamLab (2026-09-28; spec `docs/specs/2026-07-27-demo-bang-lang-trau.md` mục v4)
- `knowledge/domain/bang-phan-ti-hon.md` — danh mục cơ chế + mẹo chơi demo v4 (đọc trước khi sửa demo)
- `docs/plans/2026-09-28-bang-phan-v4-contract.md` · `…-sound-contract.md` — hợp đồng build v4 (design intent)

## Blockers / cần user
- Optional: GitHub secrets for auto-deploy CI (không bắt buộc nếu deploy tay bằng Wrangler).
- Publish DEV.to (no agent credentials); agent không tự publish.
- Demo v4: nghe thử âm thanh (agent chỉ đo tín hiệu headless, chưa nghe bằng tai; `chirp`/`clover` đỉnh 0,049 — có thể khó nghe, suy luận).
- F007 (AI Riser): hạn nộp 30/08/2026 đã qua, status vẫn `not-started`, evidence demo v4 đang gắn vào F007 → đóng F007 hay chuyển demo sang feature mới?

## Ngữ cảnh cần nhớ
- Xương sống: "đưa sản phẩm AI lên production trên cloud — build cloud-native, vận hành đáng tin cậy" (AWS-first).
- 3 lớp: blog→repo→talk; hub rồi spoke (rel=canonical).
- Clone: **stage-drop**; hub tạm: **DEV.to**.
- Pages skin: **Custom polish** only; không restyle `docs/index.html` / `styles.css`.
- CF tooling: official agent-setup + skills/MCP, portable across agents.
- Không commit token; không tạo DNS record thứ hai cho custom domain `lab`.
- Demo v4: mở thẳng `demos/bang-lang/v4-ban-goc/index.html` (chạy được qua `file://`) hoặc `python3 -m http.server 8765 -d demos/bang-lang`; link localhost do agent bật mất khi tiến trình omp kết thúc.
