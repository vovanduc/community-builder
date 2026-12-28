# CLAUDE.md — Community Builder Journey

> Con trỏ điều hướng cho agent. Repo này theo **dcnet-workflow** (harness state + lớp tri thức OKF).
> Đây là repo **tri thức & kế hoạch** (không phải codebase) — "feature" = hạng mục nội dung/kế hoạch.

## Mục đích repo
Tổng hợp **nội dung + lộ trình + bằng chứng** để trở thành Community Builder (AWS-first → mở rộng).
Xương sống: *đưa sản phẩm lên cloud và kết hợp AI — build cloud-native, vận hành đáng tin cậy*. Định vị: *"người giúp dev Việt Nam đưa sản phẩm lên cloud và kết hợp AI — không chỉ demo."*

## Startup workflow (đầu phiên)
1. Đọc `feature_list.json` (feature đang `in-progress`) + `progress.md` + `session-handoff.md`.
2. Đọc `knowledge/index.md` (OKF) — progressive disclosure, chỉ mở concept liên quan.
3. Chạy `./init.sh` (verify/test nhanh: file bắt buộc + JSON hợp lệ + link markdown). Hỏng → sửa baseline trước.

## Nguyên tắc
- **One feature at a time:** chỉ 1 feature `in-progress`.
- **Stay in scope:** không mở rộng ngoài feature đang làm; ý mới → ghi vào backlog (`feature_list.json` status=not-started).
- **Bản đồ nền tảng là kim chỉ nam:** trước khi thêm hoặc đổi nền tảng, danh hiệu, cộng đồng hay nơi đăng bài, đọc `knowledge/domain/platform-map.md` (nguồn) và `roadmap/ban-do-nen-tang.html` (bản để xem). Có thay đổi thì cập nhật cả hai trong cùng commit, kèm link nguồn và ngày đọc.
- **State ở file, không ở chat:** cập nhật `feature_list.json`/`progress.md`.

## Definition of Done (khép 1 feature)
1. Hành vi/nội dung đã hoàn thành · 2. Đã verify thật lần này (`./init.sh` xanh) · 3. `evidence` ghi vào `feature_list.json`/`progress.md` · 4. Repo restart được từ `./init.sh` · 5. (mềm) tri thức lâu bền đã ghi vào `knowledge/` hoặc ghi "no new knowledge" vào `knowledge/log.md`.

## End of session (trước khi dừng)
1. Cập nhật `progress.md` (Current Verified State + đã xong + next).
2. Cập nhật status + `evidence` trong `feature_list.json`.
3. Ghi blocker/risk vào `session-handoff.md` nếu việc lớn.
4. **Knowledge Flush** (OKF): rà tri thức mới → ghi `knowledge/` + append `knowledge/log.md`.
5. Commit khi ở trạng thái an toàn.

## Bản đồ file
- State: `feature_list.json` · `progress.md` · `init.sh` · `session-handoff.md`
- Design intent: `docs/specs/` · `docs/plans/`
- Knowledge (OKF): `knowledge/` (đọc `knowledge/index.md` trước)
- Nội dung: `content/` (+ `content/intake/`) · Bằng chứng: `evidence/` · Kế hoạch: `roadmap/` · Tracker: `tracker/`
- Viết bài mới: bắt buộc theo `knowledge/runbooks/article-pipeline.md` (lab chạy thật, soát độc lập, giọng văn, video ngắn, duyệt trước khi đăng)
- Agent học tập (Agent SDK): `agents/community-guide/` — runbook `knowledge/runbooks/agent-sdk-community-guide.md`
