# Knowledge — Open Knowledge Format (OKF)

> Lớp tri thức lâu bền của repo, theo chuẩn **OKF v0.1 (Google Cloud, 2026-06-12)** — vendor-neutral: tri thức = thư mục markdown + YAML frontmatter, liên kết dạng graph. Field bắt buộc duy nhất: `type`.
> **State** nói "đang ở đâu" (dùng tracker/roadmap); **Knowledge** nói "hệ thống *là gì*". Dữ kiện còn đúng ở phiên sau & việc khác → ghi vào đây.

## Bản đồ concept

### domain/ — chương trình & khái niệm
- [Bức tranh Community Builder toàn cảnh](domain/community-builder-landscape.md)
- [Nguồn của bản đồ các nền tảng — cổng vào, cộng đồng, nơi đăng, danh hiệu](domain/platform-map.md)
- [AWS — Builder Center / Community Builders / Heroes](domain/aws-programs.md)
- [Google — Developer Program / GDG / GDE](domain/google-programs.md)
- [Microsoft — Q&A / MVP / Regional Director](domain/microsoft-programs.md)
- [Cloudflare — Ambassador / Community Engineer / MVP / Champs](domain/cloudflare-programs.md)
- [Danh hiệu mở rộng — GitHub Stars, Docker, CNCF, HashiCorp…](domain/extended-badges.md)
- [X Premium + Grok — gói, Grok Bot, đổi handle, kiếm tiền](domain/x-premium-grok.md)
- [AWS Emulator — giả lập API AWS chạy local: số liệu đo, hành vi khác AWS, host lab](domain/aws-emulator.md)
- [Glossary](domain/glossary.md)

### decisions/ — ADR
- [0001 — Bắt đầu bằng AWS Community Builders](decisions/0001-aws-first.md)
- [0002 — Một xương sống kỹ thuật, một app, nhiều nền tảng](decisions/0002-single-technical-spine.md)
- [0003 — Dùng OKF làm lớp tri thức](decisions/0003-okf-knowledge-layer.md)
- [0005 — X là kênh xuất bản chính](decisions/0005-x-first-distribution.md)
- [0006 — Community Guide là bản code của Grok Bot Content Ops](decisions/0006-agent-sdk-guide.md)

### runbooks/ — quy trình
- [Vận hành content engine](runbooks/content-engine.md)
- [Content intake — phân tích nguồn → nội dung gốc](runbooks/content-intake.md)
- [Treg — tìm thảo luận kỹ thuật trên X, Reddit và Threads](runbooks/treg-research.md)
- [Kênh xuất bản & phân phối (hub-and-spoke)](runbooks/distribution.md)
- [Quy trình nộp đơn & chuẩn bị hồ sơ](runbooks/how-to-apply.md)
- [OSS contribution — sẵn sàng tạo PR (hệ Cloudflare)](runbooks/oss-contribution.md)
- [X playbook — tận dụng toàn bộ gói Premium](runbooks/x-playbook.md)
- [Đăng một bài lên X — quy trình đã chạy thật, dùng cho mọi agent](runbooks/x-publish.md)
- [Chuyển việc sang Grok Bot — tin nhắn dán sẵn](runbooks/grok-bot-handoff.md)
- [Community Guide — Agent SDK trong repo này](runbooks/agent-sdk-community-guide.md)
- [Gardening — lỗi lặp thành luật được kiểm](runbooks/gardening.md)
- [Quy trình làm một bài kỹ thuật, từ lab chạy thật tới lúc đăng](runbooks/article-pipeline.md)

### gotchas/ — cạm bẫy
- [Lỡ cửa mở đơn](gotchas/application-windows.md)
- [Ranh giới nguyên gốc & ghi nguồn](gotchas/originality-attribution.md)
- [Giọng văn lộ dấu AI trong bài đăng](gotchas/ai-voice.md)

## Đã chuyển đi
- Game **Bảng phấn tí hon** (domain cơ chế, ADR 0004, runbook vận hành, gotcha demo-web-agent) đã chuyển sang repo [`bang-phan-ti-hon`](https://github.com/vovanduc/bang-phan-ti-hon) (2026-10-13), thư mục `knowledge/`. Số ADR 0004 giữ chỗ — không tái dùng.

## Nhật ký
Xem [log.md](log.md).
