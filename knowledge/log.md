# Knowledge Log (OKF)

Nhật ký thay đổi tri thức (mới nhất trên cùng).

- 2026-07-16 — Khởi tạo bundle OKF. Ghi: landscape 3 hãng + danh hiệu mở rộng (domain), 3 ADR (aws-first, single-spine, okf-layer), 2 runbook (content-engine, how-to-apply), 1 gotcha (application-windows). Nguồn AWS Community Builders & Docker Captains đã đọc trực tiếp; lịch CNCF/HashiCorp/GCP đánh dấu ⚠️ cần xác nhận.
- 2026-07-16 — Thêm chiến lược **content intake**: runbook `runbooks/content-intake.md` + gotcha `gotchas/originality-attribution.md`; tạo `content/intake/` (index + template phân tích nguồn). Nối vào content engine (verdict → idea, luôn ghi công nguồn).
- 2026-07-16 — Thêm runbook **distribution** (hub-and-spoke): blog tên miền riêng làm canonical; spoke DEV.to/Hashnode/Medium + kênh chính chủ hãng (Builder Center/Tech Community/GCP Community) tính bằng chứng trực tiếp; Viblo cho cộng đồng VN; YouTube/LinkedIn/X/Reddit amplify.
- 2026-07-16 — Init harness theo dcnet-workflow: CLAUDE.md (con trỏ), feature_list.json (F001–F005, 1 in-progress), progress.md, session-handoff.md, init.sh (baseline verify: file bắt buộc + WIP-limit + link md), docs/specs|plans. harness-creator chưa cài → tạo thủ công theo đặc tả skill (không chạy validate-harness.mjs).
- 2026-07-16 · F003 khép: no new knowledge (harness audit 100/100 là state/evidence, không phải tri thức hệ thống).
- 2026-07-16 · Verify + bổ sung runbook distribution: yêu cầu bằng chứng AWS CB 2026 (3 public links, ≥2 đóng góp trong 12 tháng), Medium Import-a-story auto-canonical, VN thêm AWS Study Group/FCJ (~41k), AWS Community Day VN, devops.vn. Viblo còn hoạt động mạnh.
- 2026-07-16 · Thêm domain/cloudflare-programs.md (Community MVP + Developer Champs: self-nominate, forum-driven, khớp mạnh spine qua Agents SDK/Workers AI — ứng viên #2 sau AWS). Distribution thêm mục tool: Postiz OSS self-hosted (DEV/Hashnode/social), Medium hết API công khai → đăng tay Import-a-story.
- 2026-07-16 — Đổi trục (ADR 0002 update): "AI agent" → "sản phẩm AI lên production trên cloud — build cloud-native, vận hành đáng tin cậy". Lý do: khớp profile thật (dev→devops→cloud infra→lead product); cloud-native by design để không phụ thuộc AWS, AWS chỉ là deploy target #1. Slogan mới: "Người giúp dev Việt Nam đưa sản phẩm AI ra production — không chỉ demo." Cập nhật đồng bộ 11 file.
