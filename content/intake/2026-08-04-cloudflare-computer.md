---
type: intake-analysis
title: "@cloudflare/computer — máy tính ảo cho agent: isolate-first, container khi cần"
source_url: https://blog.cloudflare.com/cloudflare-computer/
source_author: Cloudflare Blog
source_type: blog
date_analyzed: 2026-08-04
spine_fit: 5
verdict: remix
tags: [cloudflare, workers, agents, sandbox, isolates, containers, sqlite, fuse, ai-engineering]
---

# 1. Tóm tắt cốt lõi (ngắn — KHÔNG chép nguyên văn)
- `@cloudflare/computer` (open-source, npm, early preview): thư viện runtime cho agent một "máy tính ảo" — filesystem + môi trường exec — KHÔNG cấp container riêng mỗi agent.
- Hybrid runtime: lệnh shell chạy qua **just-bash** (transpile bash → JS) trong Workers isolate; chỉ việc cần binary native/npm mới rơi xuống Linux container. Cloudflare nhắm container chỉ cần cho **<10% công việc**.
- Filesystem ảo backed **SQLite** (single source of truth); container mount qua **FUSE**, thay đổi sync ngược về SQLite → 2 runtime nhìn cùng một workspace.
- Model tự chọn runtime qua tool description của `exec` ("fast cheap worker" vs "full container") — không cần routing thủ công.
- API: `createAITools()` (read/write/edit/ls/exec, AI SDK-compatible), `workspace.fs.*`, `workspace.git.clone()`.

# 2. Điểm thật sự mới / đáng giá
- Đánh thẳng bài toán **chi phí sandbox cho agent**: container-per-agent (E2B, Modal, Firecracker) đắt + chậm khởi động; isolate ~ms startup, hibernate khi idle.
- just-bash là ý tưởng táo bạo: giả lập bash bằng JS — trade-off tương thích lấy tốc độ/giá.
- Khoảng trống coverage: chưa ai benchmark thật isolate-first vs container-per-agent, chưa ai so với **AWS Bedrock AgentCore Code Interpreter** — đúng thế mạnh song ngữ CF/AWS của mình.

# 3. Độ hợp xương sống & tính học được
- Hợp trục **5/5**: đây chính là câu hỏi production "code do agent sinh ra chạy ở đâu cho rẻ và an toàn?" — lõi của "đưa sản phẩm AI lên production".
- Hands-on: Workers free tier + npm package công khai, gần $0; container backend cần Cloudflare Containers (kiểm tra pricing khi làm).
- Rủi ro: early preview, API chưa ổn định (bài tự thú param `useThink` sắp bỏ) → bài viết cần ghi rõ version pin.

# 4. Góc "biến tấu thành của bạn" (chọn ≥1)
- [x] **Benchmark số thật**: cold start / chi phí / độ trễ isolate-vs-container cho cùng một agent task; kiểm chứng claim "<10% cần container".
- [x] **Phản biện**: đâm vào giới hạn just-bash — tìm lệnh shell thật làm nó vỡ (pipe phức tạp, awk/sed edge case, binary) → ranh giới thực tế của isolate-first.
- [x] **So sánh cross-cloud**: cùng use case (bug-triage agent / build-test-deploy JS) trên `@cloudflare/computer` vs AWS Bedrock AgentCore Code Interpreter vs E2B — chi phí/DX/lock-in. Khớp series Drop (CF → AWS).
- [x] **Tích hợp**: nối vào Bài #4 (agent-first/MCP) — agent dùng computer để tự deploy site lên clone.

# 5. Ranh giới nguyên gốc (bắt buộc)
- KHÔNG sao chép: đoạn văn, cấu trúc bài, hình, code nguyên khối từ blog Cloudflare.
- Đóng góp GỐC: repo demo chạy được + bảng benchmark tự đo + danh sách just-bash breaking cases + so sánh 3 nền tảng.
- Ghi công: dẫn blog gốc + repo GitHub `@cloudflare/computer`.

# 6. Verdict & hành động tiếp
- Verdict: **remix — user chốt LÀM (2026-08-04)**. Xếp sau các bài đang mở của F004; góc mạnh nhất là bài so sánh isolate-first vs container-per-agent (CF vs AWS vs E2B).
- Idea đã tạo trong ../index.md? [x] tiêu đề dự kiến: "Agent sandbox: isolate-first (@cloudflare/computer) vs container-per-agent — benchmark CF vs AWS AgentCore vs E2B"
