# Session Handoff

**Last Updated:** 2026-12-07

## Current Objective
**F004 (in-progress). Bài #2 có draft EN + VI (2026-12-07), `status: draft`, chưa publish.** X vẫn là kênh xuất bản chính từ 2026-10-24 ([ADR 0005](knowledge/decisions/0005-x-first-distribution.md)). Bài #1 đã có trên DEV.to, Viblo và X (Article ghim https://x.com/leebin89/article/2113839004202520780). Còn mở trên X: Post B video dọc (26/10), Thread C (28/10). Series: #1 teardown+clone local → #2 Cloudflare → #3 AWS → #4 agent-first/MCP.

**Đầu phiên tới (agent bất kỳ: Claude Code, Grok Bot, omp):** đọc [knowledge/runbooks/x-publish.md](knowledge/runbooks/x-publish.md) trước khi đăng X; lịch + nội dung từng post ở `content/x/2026-10-24-stage-drop-part-1/posts.md`. User đã có gói The X Subscription – Premium (22/10); không dùng X API (tính phí riêng). Grok Bot: user sẽ hỏi lại khi chuyển sang app; tin nhắn dán sẵn ở [grok-bot-handoff](knowledge/runbooks/grok-bot-handoff.md).

## Done / verified context
- **2026-11-24 — F012 done:** Agent SDK project `agents/community-guide` (Community Guide). Đọc journey, không đăng bài. `validate` và tool call xanh; `run` fail chỉ vì chưa có `CURSOR_API_KEY` / `agent-sdk login`. Runbook: knowledge/runbooks/agent-sdk-community-guide.md. F004 vẫn là việc nội dung đang dở.
- Portable CF agent-setup on stage-drop: [docs/agent-setup.md](https://github.com/vovanduc/stage-drop/blob/master/docs/agent-setup.md)
- `stage-drop` Workers lab scaffold + deploy (2026-10-01): Worker `lab`, path `/stage-drop`, R2 `stage-drop-blobs`, KV META (id trong `wrangler.jsonc`, `cf4d24e`), `LAB.md`, `.github/workflows/deploy-lab.yml`
- Deploy version `30fad5ed-fd7f-42b6-80b5-e60bbc15533c`; health verified `{"ok":true}` at `/stage-drop/health`
- GitHub Pages vẫn tách riêng: branch `master`, folder `/docs`, không deploy API lên Pages
- Auto-deploy workflow: **push to `master`** (path filters on src/public/wrangler/package), **not** on PR open; also `workflow_dispatch`. Needs secrets `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` or CI stays idle.
- Bài #1 EN: https://dev.to/vovanduc/instant-static-staging-without-an-account-tearing-down-cloudflare-drop-and-building-stage-drop-46ep — **published 2026-10-06** (nguồn: [content/drafts/2026-09-23-stage-drop-bai-1-en.md](content/drafts/2026-09-23-stage-drop-bai-1-en.md))
- Bài #1 VI: https://viblo.asia/p/staging-web-tinh-tuc-thi-khong-can-tai-khoan-mo-xe-cloudflare-drop-va-tu-dung-stage-drop-OXLA0xmwJGr — **public 2026-10-06**; Viblo không render mermaid (đã kiểm) nên 2 sơ đồ là PNG từ `content/drafts/assets/`.

**Done 2026-09-28 (ngoài F004 — demo v4 theo yêu cầu user, commit 2026-10-01):**
- Demo v4 + tri thức + hợp đồng build: đã chuyển sang repo [`bang-phan-ti-hon`](https://github.com/vovanduc/bang-phan-ti-hon) (2026-10-13).

## Recommended Next Step
Duyệt draft bài #2 rồi đăng theo `docs/plans/publish-checklist.md`: [EN](content/drafts/2026-12-07-stage-drop-bai-2-en.md) → DEV.to (nháp → preview → publish) → [VI](content/drafts/2026-12-07-stage-drop-bai-2-vi.md) Viblo với sơ đồ PNG trong `content/drafts/assets/`. **Không auto-publish.** Điền `source_en` của bản VI sau khi có URL DEV.to.

**Theo dõi số liệu bài (user yêu cầu 2026-10-06), mỗi tuần:** `DEV_TO_API_KEY=$(security find-generic-password -s devto -w) python3 evidence/blog/devto-stats.py` → nối dòng vào `evidence/blog/devto-stats.csv`, rồi `python3 checks/devto_stats_sync.py --write` để README và evidence khớp CSV. Key nằm trong Keychain service `devto` (đã cất 2026-10-06, đã gọi API thử thành công), không bao giờ ghi vào repo.

Optional CI: add GitHub Actions secrets on `vovanduc/stage-drop`, then future `git push origin master` (đụng path trong workflow) sẽ auto `wrangler deploy`. Manual deploy vẫn: `npm run deploy` sau `wrangler login`.

## Files
- `docs/plans/2026-09-30-bai-2-lab-workers.md` — plan/knowledge bài #2
- `content/drafts/2026-12-07-stage-drop-bai-2-en.md` — F004 bài #2 EN draft (DEV.to)
- `content/drafts/2026-12-07-stage-drop-bai-2-vi.md` — F004 bài #2 VI draft (Viblo)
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
- Game Bảng phấn tí hon: đã chuyển sang repo [`bang-phan-ti-hon`](https://github.com/vovanduc/bang-phan-ti-hon) (2026-10-13) — mọi việc về game làm ở repo đó.

## Blockers / cần user
- **Public release (2026-12-05):** HEAD đã được redact trong PR chuẩn bị mở public. Visibility **chưa** đổi. Git history vẫn còn email cá nhân (blob cũ và author email trên 66 commit) — không rewrite, không force-push. Trước khi bật public: merge PR này, rồi đọc PR đang mở #1 #4 #6 #7 #8 #9 (draft/snapshot chưa merge vẫn lộ bản cũ). Không có credential sống cần rotate từ lần scan 2026-12-05.
- Optional: GitHub secrets for auto-deploy CI (không bắt buộc nếu deploy tay bằng Wrangler).
- Publish DEV.to (no agent credentials); agent không tự publish.
- Demo v4 (nay thuộc repo bang-phan-ti-hon): nghe thử âm thanh (agent chỉ đo tín hiệu headless, chưa nghe bằng tai; `chirp`/`clover` đỉnh 0,049 — có thể khó nghe, suy luận).
- F007 (AI Riser): hạn nộp 30/08/2026 đã qua, status vẫn `not-started`, evidence demo v4 đang gắn vào F007 → demo đã tách sang repo `bang-phan-ti-hon` (2026-10-13); còn lại: đóng F007?

## Đơn đang chờ (không đổi WIP)
Ghi 2026-10-31. Cả hai **chờ phản hồi** — chưa có chấp thuận, không auto-publish, không có secret trong repo:
- SpaceXSI Ambassador, nộp ~2026-10-29 (Asia/Saigon) — [evidence/spacexsi-ambassador-2026-10-29.md](evidence/spacexsi-ambassador-2026-10-29.md)
- Grok for Builders, nộp 2026-10-31, vai trò Builder or creator — [evidence/grok-for-builders-2026-10-31.md](evidence/grok-for-builders-2026-10-31.md)

**F004** vẫn là feature in-progress duy nhất. **F011** vẫn `not-started` (chỉ gắn bằng chứng vào evidence của feature đó).

## Ngữ cảnh cần nhớ
- Xương sống: "đưa sản phẩm AI lên production trên cloud — build cloud-native, vận hành đáng tin cậy" (AWS-first).
- 3 lớp: blog→repo→talk; hub rồi spoke (rel=canonical).
- Clone: **stage-drop**; hub tạm: **DEV.to**.
- Pages skin: **Custom polish** only; không restyle `docs/index.html` / `styles.css`.
- CF tooling: official agent-setup + skills/MCP, portable across agents.
- Không commit token; không tạo DNS record thứ hai cho custom domain `lab`.
- Game Bảng phấn tí hon: đã chuyển sang repo [`bang-phan-ti-hon`](https://github.com/vovanduc/bang-phan-ti-hon) (2026-10-13).
