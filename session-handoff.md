# Session Handoff

**Last Updated:** 2026-07-16

## Current Objective
**F004 — Khởi động content engine (Bậc 1).** Mục tiêu: 3–4 bài kỹ thuật có demo thật + repo, log bằng chứng vào evidence/, vào waitlist AWS CB.

## Recommended Next Step
Flip F004 → in-progress, chọn đề tài bài #1 theo `roadmap/roadmap.md` (xương sống: đưa sản phẩm AI lên production trên cloud, AWS-first), brainstorm spec vào `docs/specs/`.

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
