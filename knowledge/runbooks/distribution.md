---
type: runbook
title: Kênh xuất bản & chiến lược phân phối (hub-and-spoke)
description: Đăng nội dung ở đâu để phủ rộng + làm dày bằng chứng, không dính trùng lặp SEO và không loãng.
tags: [runbook, distribution, publishing, channels]
timestamp: 2026-07-16T00:00:00Z
verified: 2026-07-16 (web research — canonical support DEV/Hashnode/Medium, Viblo active, AWS CB 2026 evidence rules)
---
# Yêu cầu bằng chứng AWS CB 2026 (verify 2026-07-16)
- Đơn cần **3 link công khai** showcase đóng góp — phần quan trọng nhất của hồ sơ.
- Cần **≥2 đóng góp thật, trong vòng 12 tháng gần nhất** (đánh giá momentum, không phải thành tích cũ).
- Mọi bằng chứng phải **public** — không tính private repo, nội dung sau paywall.
- Loại được tính: blog post/tutorial (có code + architecture diagram), video, OSS, talk, trả lời forum, meetup.

# Nguyên tắc hub-and-spoke
- **HUB (canonical):** blog trên **tên miền riêng** = bản gốc, nguồn sự thật để nộp hồ sơ. Sở hữu hoàn toàn, không mất khi nền tảng đổi chính sách.
- **SPOKES (đồng bộ):** đăng lại ở nơi khác **có `rel=canonical` trỏ về hub** → phủ rộng mà không bị Google phạt trùng lặp.
- **AMPLIFY:** mạng xã hội kéo người về hub/spoke.
> Đa dạng là tốt, nhưng **chọn 4–6 kênh làm đều** hơn là 15 kênh bỏ bê. Ưu tiên kênh vừa phủ rộng vừa **tính làm bằng chứng cho danh hiệu**.

# Bản đồ kênh (theo xương sống Cloud × AI agent × DevOps)

## 1. Hub — sở hữu
- **Blog tên miền riêng** (Hashnode/Astro/Next/Hugo tùy thích) — canonical, ưu tiên #1.
- **GitHub** — repo demo + README là "bằng chứng chạy được" mạnh nhất.

## 2. Nền tảng dev đa lĩnh vực (spoke, phủ rộng)
- **DEV.to** — cộng đồng dev lớn, hỗ trợ canonical, dễ lan.
- **Hashnode** — có thể vừa làm hub (custom domain) vừa spoke.
- **Medium** — reach rộng ngoài giới dev; dùng **"Import a story"** (tự set canonical về hub). Publication đáng nhắm: AWS in Plain English.
- **Hackernoon / freeCodeCamp News** — biên tập, uy tín cao (freeCodeCamp cần pitch).

## 3. Kênh CHÍNH CHỦ hãng (spoke — tính bằng chứng trực tiếp cho danh hiệu)
- **AWS:** viết trên **AWS Builder Center (builder.aws.com)** + trả lời **re:Post** → bằng chứng thẳng cho AWS Community Builders.
- **Microsoft:** **Microsoft Tech Community blogs** + **Microsoft Q&A** → bằng chứng cho MVP.
- **Google Cloud:** **Google Cloud Community** / **Medium – Google Cloud Community publication** + hoạt động **GDG** → bằng chứng cho Champion Innovators/GDE.

## 4. Cộng đồng Việt Nam (spoke — đúng định vị "giúp dev Việt")
- **Viblo** (viblo.asia) — nền tảng kỹ thuật lớn nhất của dev Việt, còn hoạt động mạnh (verify 2026-07).
- **AWS Study Group / First Cloud Journey** (~41k thành viên) — cộng đồng AWS lớn nhất VN; đóng góp ở đây (bài, mentor, talk) = bằng chứng cộng đồng mạnh cho AWS CB.
- **AWS Community Day Vietnam** (awscommunitydayvn.com) — nộp CFP nói talk = bằng chứng lớp 3 (presentation).
- **devops.vn** — cộng đồng DevOps VN, đăng event/bài.
- **Facebook groups / Discord** dev VN, **GDG/AWS UG/Azure UG** địa phương.
- **Facebook cá nhân**: không có API đăng (Meta bỏ `publish_actions` từ 2018) → đăng tay. Mẫu: video upload trực tiếp + nội dung tiếng Việt, link để ở bình luận đầu, Reel từ video 9:16 (ví dụ `content/x/2026-10-24-stage-drop-part-1/facebook.md`).

## 5. Video & social (amplify)
- **YouTube** — clip demo/talk (lớp 3 của content engine).
- **LinkedIn** (chính, cho hồ sơ chuyên môn) · **X**: **kênh xuất bản chính từ 2026-10-24** ([ADR 0005](../decisions/0005-x-first-distribution.md), [x-playbook](../runbooks/x-playbook.md)). Mỗi bài có X Article + video native + thread; DEV.to/Viblo giữ bản đầy đủ để làm bằng chứng · **Reddit** (r/aws, r/devops, r/MachineLearning) kéo về hub.

# Tool quản lý tập trung (chọn 2026-07-16)
- **Postiz** (github.com/gitroomhq/postiz-app) — open-source AGPL-3.0, self-host không giới hạn tính năng, ~32k sao. Post/schedule tập trung: **DEV.to, Hashnode, WordPress + LinkedIn/X/Reddit/Discord/YouTube** (33 nền tảng). Stack: NestJS + Next.js + Postgres + Redis (docker-compose).
- **Giới hạn biết trước:** **Medium không còn API công khai** → luôn đăng tay bằng "Import a story" (tự canonical). **Viblo, AWS Builder Center** không có trong Postiz → đăng tay.
- Alternative nhẹ: CLI `cross-post` / GitHub Actions từ repo blog (Astro/Hugo) tự đẩy DEV+Hashnode kèm canonical — đủ nếu chỉ cần spoke, không cần lịch + social.

# Quy trình mỗi bài
1. Xuất bản trên **hub** trước (canonical).
2. Sau 2–3 ngày, đăng spoke (DEV/Hashnode/Medium) với `rel=canonical` → hub.
3. Đăng kênh chính chủ hãng phù hợp trục bài (AWS/MS/GCP).
4. Đăng Viblo cho cộng đồng VN nếu hợp.
5. **Xuất bản chính trên X** theo [x-playbook](x-playbook.md) (Article + video + thread); amplify LinkedIn + 1–2 subreddit/Discord.
6. Ghi tất cả link vào `evidence/` + `content/index.md`.

# Liên quan
[Content engine](content-engine.md) · [Content intake](content-intake.md) · [Nguyên gốc & ghi nguồn](../gotchas/originality-attribution.md) · [How to apply](how-to-apply.md)
