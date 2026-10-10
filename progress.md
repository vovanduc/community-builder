# Progress

**Last Updated:** 2026-10-06

## Current Verified State (2026-10-06)
- Repo khởi tạo: roadmap, tracker (5 sheet), content engine + intake, evidence, knowledge/ (OKF).
- Harness hoàn chỉnh theo dcnet-workflow: **validate-harness.mjs 100/100** (25/25 checks PASS).
- Verify: `./init.sh` BASELINE OK (cấu trúc + JSON + 0 broken md links) — fail-fast (`set -euo pipefail`).
- **stage-drop** scaffolded: https://github.com/vovanduc/stage-drop (local-first Hono core + Vitest green).
- **Pages → repo redirect (2026-10-01):** https://vovanduc.github.io/stage-drop/ is now a minimal meta-refresh + JS redirect to https://github.com/vovanduc/stage-drop (`master` / `docs/`, keep `.nojekyll`; **no** Actions deploy-pages). Intro landing retired (`e085845` + asset cleanup → tip `2a42d33`). README mermaid remains canonical for architecture.
- **Blog tip (locked):** tip section = **Pages→repo redirect + live lab demo** only (intro Pages landing retired; source repo still linked in body).
- **Cloudflare agent setup (2026-09-23):** portable docs on stage-drop (`docs/agent-setup.md`); official prompt + cloudflare/skills + MCP URLs; CF MCPs connected.
- **Bài #2 Workers lab LIVE (2026-10-01):** Worker `lab` deployed (version `30fad5ed-fd7f-42b6-80b5-e60bbc15533c`). Bindings: KV `META` id `057096fc08454841a23fbef8243a9344` (`stage-drop-kv-namespace`), R2 `stage-drop-blobs`, ASSETS. Verified `https://lab.vovanduc.tech/stage-drop/health` → `{"ok":true}`. UI at `/stage-drop/`. Workflow `deploy-lab.yml` fires on **push to master** (path filters), not on PR open; needs GitHub secrets for CI. KV wired in stage-drop `wrangler.jsonc` (`cf4d24e`).
- **Bài #1 PUBLISHED trên DEV.to (2026-10-06):** https://dev.to/vovanduc/instant-static-staging-without-an-account-tearing-down-cloudflare-drop-and-building-stage-drop-46ep (id `4805499`). Đăng qua Articles API: tạo `published:false` → user duyệt preview → `PUT published:true`. Đã kiểm: URL công khai HTTP 200, HTML có 2 khối `<pre data-lang="mermaid">`. Nguồn: [content/drafts/2026-09-23-stage-drop-bai-1-en.md](content/drafts/2026-09-23-stage-drop-bai-1-en.md) (`status: published`). Bằng chứng: [evidence/blog/2026-10-06-stage-drop-part-1-devto.md](evidence/blog/2026-10-06-stage-drop-part-1-devto.md).
- **Demo v4 Bảng phấn tí hon (verify 2026-09-28):** `demos/bang-lang/v4-ban-goc/` — 0 lỗi console qua http và `file://`; đủ cơ chế 4 nhóm chức năng gốc (số đo: spec mục v4); âm thanh: 19/19 tiếng có tín hiệu khi render offline, nút tắt tiếng chạy, **chưa nghe bằng tai**.
- **Demo v4 deploy công khai (2026-10-10):** https://vovanduc.github.io/bang-phan-ti-hon/ — repo public riêng `vovanduc/bang-phan-ti-hon` (bản sao 7 file của `v4-ban-goc` + `.nojekyll`, GitHub Pages từ `main` /). Đã kiểm: Pages `built`, 7 file HTTP 200, headless browser vẽ nét được, 0 lỗi console. Cập nhật: copy lại file vào repo đó rồi push (Pages tự build lại).

## Đã xong
- F001 Lộ trình + tracker + OKF knowledge — done.
- F002 Content intake + distribution — done.
- F003 Harness + CLAUDE.md (dcnet-workflow) — done (evidence: audit 100/100, 2026-07-16).
- Vào waitlist AWS CB (2026-07-16 22:14) — evidence/aws-cb-waitlist-2026-07-16.md; đợt sau dự kiến 01/2027.
- Chốt trục mới (ADR 0002 update): "đưa sản phẩm AI lên production trên cloud — build cloud-native, vận hành đáng tin cậy"; hạng mục AWS CB = AI Engineering.
- Chốt chủ đề F004: series 4 bài "Cloudflare Drop teardown + clone" (intake + content/index.md); spec bài #1 **approved 2026-09-23** (repo `stage-drop`, hub DEV.to).
- Milestone Pages: landing + bilingual + theme + **skin Custom polish** locked; layout/lang fix done — **later superseded by redirect** (2026-10-01).
- Milestone agent-setup: portable Cloudflare skills/MCP doc on stage-drop + community-builder runbook (2026-09-23).
- Milestone blog EN F004 bài #1 — **published DEV.to 2026-10-06** (draft từ 2026-09-23).
- Demo v4 Bảng phấn tí hon + âm thanh + tri thức OKF (domain, runbook, ADR 0004, gotcha) + hợp đồng build trong `docs/plans/` (làm 2026-09-28, commit 2026-10-01).
- Milestone lab Workers: R2 + KV + `wrangler deploy` + health verified (2026-10-01).
- Milestone Pages arch diagrams + lab links for bài writeup (2026-10-01) — then redirect cutover.
- Milestone publish-checklist + EN draft mermaid/tip lock (2026-10-01).

## Đang làm
- **F004 (in-progress) — Bài #2:** lab live; optional GitHub Actions secrets for auto-deploy on push `master`. Smoke upload zip trên UI nếu muốn.
- **F004 (in-progress) — Bài #1: XONG cả 2 kênh (2026-10-06).** DEV.to EN + Viblo VI công khai (https://viblo.asia/p/staging-web-tinh-tuc-thi-khong-can-tai-khoan-mo-xe-cloudflare-drop-va-tu-dung-stage-drop-OXLA0xmwJGr). Đã kiểm qua `api.viblo.asia/posts/OXLA0xmwJGr`: `status: public`, 0 khối mermaid, 2 ảnh `images.viblo.asia` đúng mục, cả 2 ảnh HTTP 200. Viblo **không render mermaid** → dùng PNG trong `content/drafts/assets/`.

## Recommended Next Step
Amplify bài #1 lên X (thread ngắn, link DEV.to + Viblo, không đăng lại nguyên bài) — thuộc bước 5 runbook distribution của F004. Grok bot = hướng mới riêng, backlog **F011** (cần brainstorm + spec). Sau đó viết bài #2 (Workers lab, lab đã live) theo [docs/plans/publish-checklist.md](docs/plans/publish-checklist.md). **Theo dõi số liệu hằng tuần (user yêu cầu 2026-10-06):** `DEV_TO_API_KEY=$(security find-generic-password -s devto -w) python3 evidence/blog/devto-stats.py` → ghi views/reactions/comments vào `evidence/blog/devto-stats.csv` (snapshot đầu 2026-10-06: 0/0/0), rồi cập nhật cột Tác động trong `evidence/index.md`; Viblo xem tay (views/clip/comment trên trang bài). Key DEV.to đã cất trong Keychain service `devto` (user quyết giữ key hiện tại). Optional: `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` on stage-drop for CI.

Phụ (demo v4): user nghe thử âm thanh rồi báo tiếng cần chỉnh; quyết F007 (hạn AI Riser 30/08/2026 đã qua, status vẫn `not-started`).

## Ghi chú
- **Devin (Windsurf/Cognition) Ambassador (2026-09-14): ĐÃ NỘP ĐƠN** qua devin.ai/community — evidence/devin-ambassador-2026-09-14.md. Canh email next steps từ `sydney@bemyapp.com` (check SPAM). Nếu đậu: NDA khi onboard → backlog F008.
- **Demo Bảng Làng (F007 prep, 2026-07-27):** 3 bản prototype đàn trâu phấn trắng tại `demos/bang-lang/` (v1 nông trại nhiều hàng — user thích hướng "thực tế"; v2 teamLab-style 1 mặt phẳng + chồng tầng + click mây→mưa→cỏ; v3 Three.js so sánh). Spec + tính năng user yêu cầu + so sánh Pixi/Three: `docs/specs/2026-07-27-demo-bang-lang-trau.md`. Kết luận: PixiJS thắng cho line-art 2D; sim tách renderer đã xác nhận. Chờ user lên ý tưởng tiếp từ v1.
- **Demo v4 — dựng lại sát bản gốc teamLab (2026-09-28):** `demos/bang-lang/v4-ban-goc/` (mở `index.html`). Đủ 4 nhóm chức năng chính thức (vẽ nét thành địa hình, chạm người/mây/mặt trời, bong bóng → thang/lửa/nấm/bò, sao → hạt → dâu → người ăn) + âm thanh tổng hợp (`sound.js`). Build bằng worker song song + core của điều phối; verify browser — số liệu ở spec mục v4. User: "bản giống thật nhất mà tôi thấy". Tri thức: `knowledge/domain/bang-phan-ti-hon.md` + runbook + ADR 0004 + gotcha `demo-web-agent`. Không đổi status F004/F007.
- **Cloudflare Ambassador (2026-08-17): ĐÃ NỘP ĐƠN** (refresh chương trình cộng đồng 08/2026; đơn đóng 06/09, kết quả trước 05/10) — evidence/cloudflare-ambassador-2026-08-17.md. Track 2 (Community Engineer, quỹ $2M) CHƯA mở đơn — chuẩn bị bằng contribution OSS vào Hono/workers-sdk từ nguyên liệu F004 (xem roadmap/application-calendar.md mục D).
- **Cloudflare programs (2026-07-20):** đã nộp Developer Expert (auto-reply "rolling", kỳ vọng thấp), join Innovator + Discord + forum. Track chính: **MVP & Champs** — công nhận theo đóng góp (forum/Discord/blog/meetup), khớp F004 series Drop. Evidence: evidence/cloudflare-programs-2026-07-20.md. Canh: Champions relaunch hè 2026, Birthday Week ~Q3.
- **Arcade Facilitator 2026 (Google Cloud): đã đăng ký user enrolment 2026-07-20** (evidence/arcade-facilitator-enrolment-2026-07-20.md). Chờ email 24–48h từ `googlecloudedu-noreply@google.com` (chỉ gửi 1 lần → star ngay; check SPAM/Promotions) để lấy free credits pass. KHÔNG cam kết cày milestone — trùng timeline F007 AI Riser, ưu tiên AI Riser. Dài hạn: điền facilitator interest form (closed program) cho cohort sau.
- **AI Riser Vietnam 2026 (Google): ĐÃ QUYẾT THAM GIA** (2026-07-18) → backlog F007, hồ sơ event đầy đủ tại `roadmap/ai-riser-vietnam-2026.md`. Việc user cần tự làm: đăng ký goo.gle/airiservietnam + RSVP kickoff 01/08. Cần chốt ý tưởng trước 01/08; target Gold (cần user thật + deploy Cloud Run).
- harness-creator ĐÃ có tại `~/.claude/skills/harness-creator` → audit bằng `node .../validate-harness.mjs --target .`.
- Lịch mở đơn CNCF/HashiCorp/GCP còn ⚠️ cần xác nhận (xem roadmap/application-calendar.md).
- **AWS CB:** đã vào waitlist (2026-07-16 22:14, evidence/aws-cb-waitlist-2026-07-16.md). Đợt 2026 đã đóng 21/01/2026; đợt sau dự kiến **đầu tháng 1/2027** — sẽ nhận 1 email báo mở đơn (không có email xác nhận waitlist). Check trang chính thức dày hơn từ tháng 12/2026.
