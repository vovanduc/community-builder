# Design spec — Bài #1: Teardown Cloudflare Drop + dựng clone open-source

> **Approval note (2026-09-23):** Spec **approved**. Repo clone chốt tên **`stage-drop`** — https://github.com/vovanduc/stage-drop. Hub blog tạm: **DEV.to** (canonical). Scaffolding core đã đẩy lên GitHub; tiếp theo: finish tests polish + blog draft.

**Ngày:** 2026-07-16 · **Feature:** F004 (Bậc 1 — khởi động content engine) · **Trạng thái:** approved 2026-09-23

## 1. Bối cảnh & mục tiêu

Bài #1 của series 4 bài quanh một chủ đề — **Cloudflare Drop** (instant deploy site tĩnh, không cần tài khoản, TTL 60 phút + claim flow; nguồn: [trang chính](https://www.cloudflare.com/drop/) + [llms.txt](https://www.cloudflare.com/drop/llms.txt), phân tích intake: [2026-07-16-cloudflare-drop.md](../../content/intake/2026-07-16-cloudflare-drop.md)):

| Bài | Nội dung | Bằng chứng cho | Trục |
|---|---|---|---|
| **#1 (spec này)** | Teardown Drop (product + kiến trúc) + dựng clone lõi portable, chạy local | AWS CB + Cloudflare | Product × Serverless |
| #2 | Deploy clone lên Cloudflare (Workers + R2 + KV) | Cloudflare Champs/MVP | Serverless |
| #3 | Deploy clone lên AWS serverless + benchmark so sánh #2 | AWS CB | Serverless |
| #4 | Agent-first: llms.txt + API + MCP server cho clone | AWS CB (AI Engineering) | AI Engineering |

Mục tiêu kép của series: (a) học service thật của 2 hãng qua một bài toán; (b) một công nghiên cứu → bằng chứng cho cả AWS CB (cửa 01/2027) lẫn Cloudflare Champs. Bài #4 kéo series về ngăn **AI Engineering** đã chốt.

**Mục tiêu riêng bài #1:** dựng nền cho cả series — người đọc hiểu Drop là gì và vì sao nó hay, thấy clone chạy được trên máy họ, và muốn đón bài #2/#3.

## 2. Sản phẩm bàn giao (3 lớp theo content engine)

1. **Blog (Lớp 1):** bài teardown + build log, bản chính **tiếng Anh** đăng hub (blog tên miền riêng) → spoke DEV.to/Hashnode (canonical) + AWS Builder Center; bản **tiếng Việt** trên Viblo. Theo đúng [runbook distribution](../../knowledge/runbooks/distribution.md) (blog cần code + architecture diagram để tính bằng chứng AWS CB).
2. **Repo demo (Lớp 2):** repo public, clone chạy local được, README reproduce ≤ 5 phút.
3. **Talk/clip (Lớp 3):** *ngoài scope bài #1* — dồn cho cuối series (1 talk tổng về cả hành trình 4 bài).

## 3. Outline bài viết

1. **Trải nghiệm 10 giây** — thử Drop thật, screenshot, đo thời gian từ kéo-thả tới URL sống.
2. **Góc product (lens: lead product):** vì sao Cloudflare làm free tool không cần tài khoản — giả thuyết funnel về Workers, và tín hiệu `llms.txt`/`wrangler --temporary`: AI agent là người dùng hạng nhất (AX — Agent Experience).
3. **Đoán kiến trúc từ hành vi public:** temporary deploy + claim URL (nhạy cảm, TTL 60'), suy luận Workers + storage + metadata TTL. Nói rõ đây là suy luận, không phải tài liệu nội bộ.
4. **Thiết kế clone:** yêu cầu rút ra từ teardown → kiến trúc portable core + adapter (mục 4), đi sâu 3 quyết định khó: claim token, vòng đời TTL, chống abuse.
5. **Demo chạy local** + link repo + hướng dẫn reproduce.
6. **Teaser:** bài #2 (Cloudflare) và #3 (AWS) sẽ deploy chính codebase này, so sánh bằng số đo.

## 4. Thiết kế clone

**Tên repo:** chốt **`stage-drop`** (2026-09-23) — https://github.com/vovanduc/stage-drop. README ghi "inspired by Cloudflare Drop" + link. (Ứng viên cũ: `sitedrop`, `webdrop`, `dropkit`.)

**Nguyên tắc:** cloud-native by design — lõi thuần TypeScript chạy được mọi runtime, hạ tầng nói chuyện qua interface adapter. Đây chính là luận điểm kỹ thuật trung tâm của cả series (một codebase, hai cloud).

**Stack:** TypeScript + **Hono** (framework HTTP chạy được trên Node local, Cloudflare Workers, AWS Lambda — lý do chọn nêu rõ trong bài) + Vitest.

**Kiến trúc:**

```
[Web UI kéo-thả]──┐
[CLI/API upload]──┤
                  ▼
            ┌───────────────┐     ┌──────────────────────┐
            │  Core (Hono)  │────▶│ BlobStore (interface) │  local FS │ R2 (#2) │ S3 (#3)
            │  upload/claim │     ├──────────────────────┤
            │  serve/expire │────▶│ MetaStore (interface) │  SQLite/mem │ KV (#2) │ DynamoDB TTL (#3)
            └───────────────┘     └──────────────────────┘
```

**Luồng chính:**
- **Upload:** nhận zip/folder → validate (mục 5) → giải nén → lưu BlobStore theo `siteId` (nanoid) → ghi MetaStore `{siteId, createdAt, expiresAt=+60', claimTokenHash, claimed:false}` → trả `{liveUrl, claimUrl}`.
- **Serve:** `GET /s/:siteId/*` → tra MetaStore (hết hạn & chưa claim → 410 Gone) → trả file đúng content-type; local dùng path-based routing, subdomain routing để bài #2/#3 xử lý theo nền tảng.
- **Claim:** `POST /claim/:token` — token một lần, chỉ lưu **hash** trong MetaStore, dùng xong vô hiệu; claim thành công → `claimed=true`, bỏ expiry.
- **Expire/cleanup:** local chạy sweep định kỳ trong process; #2 dùng Workers Cron, #3 dùng DynamoDB TTL + S3 lifecycle — spec bài sau.

**Scope bài #1:** core + adapter local (FS + SQLite hoặc in-memory) + web UI kéo-thả tối giản (1 trang) + tests. **Chưa deploy cloud nào** — đó là bài #2/#3 (giữ ranh giới để mỗi bài có "thịt" riêng).

## 5. Chống abuse & bảo mật (phần "production" của bài)

- Giới hạn: kích thước zip (mặc định 10MB), số file (500), độ sâu thư mục; chặn path traversal khi giải nén (zip-slip).
- Chỉ phục vụ file tĩnh — không thực thi gì phía server; sanitize content-type theo allowlist đuôi file.
- Rate limit theo IP (local: in-memory bucket; cloud: bài sau).
- Claim token: sinh ngẫu nhiên ≥128 bit, chỉ lưu hash, một lần dùng, hết hạn cùng deploy.
- Nêu rõ trong bài: những gì bản production thật cần thêm (quét malware, chặn phishing, CAPTCHA khi nghi ngờ) mà demo không làm — trung thực về khoảng cách demo↔production.

## 6. Testing & Definition of Done

**Tests (Vitest):** claim token đúng một lần + hết hạn; site hết TTL trả 410; zip-slip bị chặn; vượt size limit bị từ chối; serve đúng content-type. **E2E local:** upload zip mẫu → mở URL → claim → vẫn sống sau expiry sweep; không claim → 410 sau TTL.

**DoD bài #1 (khớp Definition of Done của repo):**
1. Repo public, README reproduce được, tests xanh.
2. Blog publish hub + ≥1 spoke (canonical) + bản Viblo; có architecture diagram + code.
3. Link + số liệu ghi vào `evidence/` (blog/ + demos/) và `content/index.md` → `published`.
4. `./init.sh` xanh.

## 7. Ngoài scope bài #1

Deploy Cloudflare/AWS (#2/#3) · llms.txt/MCP/API cho agent (#4) · custom domain, account system, dashboard · benchmark chi phí (#3) · talk/clip (cuối series).

## 8. Rủi ro & giảm thiểu

- **Phình scope clone** → khóa scope theo mục 4; tính năng phát sinh ghi vào backlog content/index.md.
- **Drop thay đổi/biến mất** (sản phẩm mới) → teardown chụp screenshot + ghi ngày quan sát; clone vẫn đứng độc lập.
- **Hub blog chưa tồn tại** (Bậc 0 roadmap mới là kế hoạch) → trước khi publish phải chốt hub: nhanh nhất là Hashnode + custom domain; nếu chưa kịp, đăng DEV.to làm canonical tạm rồi dời canonical về hub sau. Việc dựng hub là task trong plan bài #1. **Chốt 2026-09-23: hub tạm = DEV.to.**
- **Trùng tên repo** → check GitHub/npm trước khi tạo. **Đã chốt: stage-drop.**
- **Lệch ngăn AI Engineering** nếu dừng giữa series → cam kết bài #4; nếu tới 12/2026 hồ sơ nghiêng serverless, đổi ngăn lúc nộp (đã ghi ở F005).
