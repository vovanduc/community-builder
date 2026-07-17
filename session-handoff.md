# Session Handoff

**Last Updated:** 2026-07-16

## Current Objective
**F004 (in-progress) — Khởi động content engine (Bậc 1).** Chủ đề đã chốt: series 4 bài **"Cloudflare Drop teardown + clone open-source"** — #1 teardown+clone local, #2 deploy Cloudflare, #3 deploy AWS serverless + benchmark, #4 agent-first (llms.txt/API/MCP, kéo về ngăn AI Engineering). Waitlist AWS CB đã vào (2026-07-16).

## Recommended Next Step
**User đang nợ review spec bài #1** (`docs/specs/2026-07-16-bai-1-drop-teardown-clone-design.md`, hẹn 2026-07-17). Duyệt xong → `superpowers:writing-plans` (plan vào `docs/plans/`) → implement clone + viết bài. Điểm cần chốt trong/sau review: tên repo clone (check trùng GitHub/npm), hub blog (Hashnode custom domain hay DEV.to canonical tạm).

## Files
- `feature_list.json` — trạng thái feature (F004 not-started, deps F002+F003)
- `roadmap/roadmap.md` + `roadmap/application-calendar.md` — lộ trình + lịch mở đơn
- `knowledge/runbooks/content-engine.md` · `content-intake.md` · `distribution.md` — quy trình nội dung
- `content/intake/` — phễu nguồn · `evidence/` — nơi log bằng chứng

## Ngữ cảnh cần nhớ
- Xương sống cố định: "đưa sản phẩm AI lên production trên cloud — build cloud-native, vận hành đáng tin cậy" (AWS-first). Chốt lại 2026-07-16 theo profile thật (dev→devops→cloud infra→lead product); không đổi trục ≥12 tháng.
- Mỗi nội dung = 3 lớp (blog→repo→talk); xuất bản hub trước rồi spoke (rel=canonical) — xem knowledge/runbooks/distribution.md.
- Nguồn tham khảo qua phễu intake (content/intake) + guardrail nguyên gốc (knowledge/gotchas/originality-attribution.md).

## Blockers / cần user
- Xác nhận lịch mở đơn CNCF/HashiCorp/GCP trên trang chính thức.
- (Tùy chọn) connect ~/Code/dcnet/flow nếu muốn đối chiếu cấu trúc harness mẫu.
- Push GitHub: cần user tự chạy `git push` (agent không có quyền xác thực).
