# Lộ trình Community Builder — AWS-first → mở rộng

> Nguyên tắc vàng: **một xương sống, một app, nhiều nền tảng.** Không xây 3 thương hiệu cá nhân song song. Xem [bản đồ các nền tảng](ban-do-nen-tang.html).

## 1. Xương sống kỹ thuật (chọn 1, giữ nguyên ≥12 tháng)

**Trục chính:** *Đưa sản phẩm lên cloud và kết hợp AI — build cloud-native, vận hành đáng tin cậy.* (đổi từ "đưa sản phẩm AI lên production trên cloud" ngày 2026-12-07, xem [ADR 0002](../knowledge/decisions/0002-single-technical-spine.md))
(AI agent, RAG, GenAI feature… là phần AI kết hợp vào sản phẩm; bài thực hành dịch vụ cloud không có AI vẫn nằm trong trục. Góc nhìn độc quyền: dev → devops → cloud infra → lead product — người đã ship và vận hành sản phẩm thật có tích hợp AI.)
- **Lớp phụ trợ 1 — DevOps/IaC:** cách triển khai, vận hành, bảo mật sản phẩm AI (Terraform, CI/CD, observability).
- **Lớp phụ trợ 2 — Cloud nền:** kiến trúc **cloud-native by design** (container, IaC, OpenTelemetry, chuẩn mở) — deploy target #1 là **AWS** (Bedrock/AgentCore, Lambda, ECS), sau đó dựng lại cùng app trên Google, Cloudflare rồi Azure (ADR 0002, 2026-12-28).

> Người ta phải nhớ bạn vì **một câu**, không phải ba từ khóa rời rạc.

## 2. Content Engine — một nội dung, ba lớp

Mỗi chủ đề đi qua 3 lớp, tái sử dụng cho **mọi** danh hiệu:

| Lớp | Sản phẩm | Phục vụ danh hiệu |
|---|---|---|
| 1. Giải thích | Bài blog kỹ thuật có demo thật (không tóm tắt tài liệu) | Tất cả |
| 2. Chứng minh | Repo demo chạy được trên GitHub | AWS CB, GitHub Stars, tất cả |
| 3. Lan tỏa | Talk/workshop/clip ngắn + slide + recording | AWS CB, GDE, MVP, tất cả |

**Nhịp mục tiêu / tháng:** 1 bài kỹ thuật · 1 workshop hoặc meetup · 1 repo demo · 10–20 câu trả lời chất lượng · mentoring đều đặn.

## 3. Lộ trình dễ → khó

### Bậc 0 — Nền tảng (Tuần 1–4) · ĐẠT NGAY khi đăng ký
- Lập portfolio công khai: **GitHub + blog + LinkedIn**.
- Vào tầng miễn phí của cả 3 hãng: AWS Builder Center (+ **join waitlist** Community Builders), Google Developer Program + GDG địa phương, Microsoft Learn/Q&A.
- Chốt xương sống + định vị một câu.

### Bậc 1 — Khởi động content engine (Tháng 2–4)
- Xuất bản **3–4 bài kỹ thuật có demo thật**.
- Làm **1 workshop miễn phí** hoặc co-host meetup — lưu slide, recording, phản hồi.
- Trả lời câu hỏi đều đặn trong cộng đồng AWS re:Post / DEV / Discord.
- Gom mọi link + số liệu tác động vào `evidence/`.

### Bậc 2 — Nộp danh hiệu "Community Builder" (chủ động nộp)
Ưu tiên **AWS Community Builders** trước (điểm khởi đầu). Khi content engine đã đều, mở rộng có chủ đích:
- **AWS Community Builders** (nộp *Serverless* tạm thời, chốt 2026-12-21; đích lâu dài *AI Engineering*).
- **CNCF / Docker** nếu đi sâu cloud-native/DevOps (cùng bằng chứng).
- **Google:** không có danh hiệu tự nộp đơn; GDE cần người giới thiệu, nên thuộc Bậc 3 (Champion Innovators đã gộp vào GDE từ 03/2025).
- **Microsoft MVP** — mục tiêu trung hạn; cần hồ sơ rộng-sâu-đều hơn và một MVP hoặc nhân viên Microsoft đề cử.

### Bậc 3 — Danh hiệu "hệ quả" (chỉ được mời/đề cử — không nộp)
Không "phấn đấu nộp"; đây là kết quả của việc làm tốt bậc 1–2:
- **GitHub Stars**, **AWS Heroes**, **Google Developer Expert (GDE)** (referral + phỏng vấn).

## 4. Kế hoạch 90 ngày (càng nhanh càng tốt)

| Ngày | Việc | "Đủ điều kiện" khi |
|---|---|---|
| 1–15 | Chọn 1 ngách duy nhất; dựng portfolio công khai (GitHub/LinkedIn/blog); join AWS CB waitlist | Portfolio online, đã vào waitlist |
| 16–45 | Xuất bản 2 bài kỹ thuật có demo thật + 2 repo | ≥2 bài + 2 repo public |
| 46–70 | 1 workshop/co-host meetup; lưu slide + recording + phản hồi | Có bằng chứng sự kiện |
| 55–90 | Trả lời câu hỏi kỹ thuật đều đặn (AWS re:Post/DEV/Discord) | ≥30 câu trả lời chất lượng |
| 80–90 | Gom toàn bộ link + số liệu tác động thành "community portfolio" → nộp AWS Community Builders khi cửa mở | Hồ sơ nộp hoàn chỉnh |

## 5. Nguyên tắc đo lường

**Bằng chứng cộng đồng > số follower.** Tác động đo được, nội dung đúng kỹ thuật, nhất quán, giúp người khác giải quyết vấn đề thật. Với mỗi đóng góp, ghi lại: link công khai, ngày, và **tác động** (lượt xem, số người tham dự, sao/PR, phản hồi).

---
*Chi tiết từng chương trình: xem `knowledge/domain/`. Lịch mở đơn: `roadmap/application-calendar.md`.*
