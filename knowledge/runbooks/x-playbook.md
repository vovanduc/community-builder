---
type: runbook
title: X playbook — tận dụng toàn bộ gói Premium (The X Subscription)
description: Checklist áp dụng mọi quyền lợi của gói Premium $30 (gồm toàn bộ quyền lợi X Premium+) cho kênh chính @leebin89, kèm routine hằng ngày/tuần và cách dùng Grok/Grok Bot an toàn.
tags: [runbook, x, premium, grok, grok-bot, distribution, video, articles]
timestamp: 2026-10-24T00:00:00Z
verified: 2026-10-24 (help.x.com: x-premium, articles, communities; TechCrunch 2026-04-23 về việc đóng Communities; docs.x.ai grok-bot + x-subscription)
---
# Bối cảnh
- Gói: **The X Subscription – Premium** (đăng ký 2026-10-22), gồm toàn bộ quyền lợi X Premium+ cộng SuperGrok, Grok Bot, Cursor Pro.
- Kênh chính: **X**, theo [ADR 0005](../decisions/0005-x-first-distribution.md). DEV.to và Viblo giữ bản đầy đủ và bằng chứng.
- Dữ kiện về gói, đổi handle, kiếm tiền: [x-premium-grok](../domain/x-premium-grok.md).

# 1. Hồ sơ (đổi một lần duy nhất)
Đổi ảnh, tên hiển thị hoặc handle khi có tích → mất tích cho tới khi review xong, và bị khóa đổi tiếp. Vì vậy gom mọi thay đổi vào **một lần**:
- [ ] Tên hiển thị: `Duc Vo · AI to production` (tên + định vị).
- [ ] Bio (≤160 ký tự): `Helping devs ship AI products to production on cloud — not just demos. Cloudflare/AWS. Building in public: stage-drop.`
- [ ] Ảnh header theo series (có thể dùng `content/x/*/cover.png`).
- [ ] Website: link trang tổng hợp series (DEV.to profile hoặc repo).
- [ ] **Pin** post video mới nhất (đổi theo mỗi bài).
- [ ] ID verification (nhãn "ID verified", chống mạo danh): Settings → Premium → Verification.
- Handle `@vovanduc`: để sau (người khác đang giữ; user quyết không đụng 2026-10-24).

# 2. Xuất bản (mỗi bài trong series)
| Quyền lợi | Cách dùng |
|---|---|
| **Articles** | Bài chính đăng native trên X. Ảnh bìa tỷ lệ **5:2** (editor ghi "We recommend an image with a 5:2 aspect ratio"; dùng 1500×600). Editor không nhận markdown khi gõ, nhưng **dán HTML thì giữ được** heading/list/đậm/link. Code: **Insert → Code** (có chọn ngôn ngữ, tối đa 10.000 ký tự); dán `<pre>` thì chỉ ra chữ thường và `@foo` bị biến thành mention. Insert còn có Media, GIF, Posts, Link preview, Divider, LaTeX, Table. Lưu ý pandoc phải chạy với `-f markdown-smart`, nếu không `--flag` sẽ bị đổi thành dấu gạch dài |
| **Video** | Upload native (không dùng link YouTube). Làm 2 bản: 16:9 cho desktop và 9:16 cho feed dọc trên mobile. Phụ đề đã in sẵn trong video, vì feed autoplay ở chế độ tắt tiếng. Đặt thumbnail trong Media Studio |
| **Bài dài 25k ký tự + định dạng chữ** | Các thread "3 quyết định" có thể gộp thành 1 bài dài nếu ít ảnh |
| **Sửa bài trong 1 giờ** | Sửa lỗi chính tả/link sau khi đăng, không cần xóa đăng lại |
| **Lên lịch native** | Lên lịch trên web cho post đơn. Thread thì chỉ lên lịch được post đầu, phần còn lại đăng tay |
| **Media Studio** (studio.x.com) | Kho video/ảnh, thumbnail |
| **Analytics** | Sau 48h ghi impressions/profile visits/link clicks vào evidence |

Quy trình chi tiết, lấy bài #1 làm mẫu: `content/x/2026-10-24-stage-drop-part-1/posts.md`.

# 3. Tăng trưởng
- **Ưu tiên reply** (Premium+ được mức lớn nhất): mỗi ngày 15 phút reply có nội dung vào 5–10 post của @Cloudflare, @CloudflareDev, @awscloud, @AWSstartups, @xai, các kỹ sư serverless/AI-infra. Mỗi reply phải thêm dữ kiện hoặc kinh nghiệm thật, không reply kiểu "great post".
- **X Pro** (pro.x.com) dựng các cột: (1) Mentions/notifications, (2) search `cloudflare workers OR r2 OR durable objects`, (3) search `"AI in production" OR "LLM production" lang:en`, (4) search `serverless lang:vi OR "devops" lang:vi`, (5) danh sách tài khoản mục tiêu để reply.
- **Radar Search** (Premium+): theo dõi xu hướng realtime quanh các chủ đề trên để bắt sóng tin mới (ví dụ Cloudflare/AWS ra tính năng → viết post phân tích trong vài giờ).
- **Custom Timelines** (Premium, ra mắt 04/2026): ghim feed chủ đề "Cloudflare/serverless" và "AI infra" lên tab Home.
- **Bookmark folders**: `ideas`, `reply-later`, `sources` → nối vào content intake (`content/intake/`).
- **Spaces**: mỗi tháng 1 buổi 30 phút "AI to production VN" sau mỗi bài (tối đa 13 người nói), ghi âm lại.

# 4. Cộng đồng: thay cho Communities
**X đã đóng Communities ngày 06/05/2026** (hạn chuyển nhóm 30/05). Lý do: dưới 0,4% người dùng nhưng chiếm 80% báo cáo spam (TechCrunch 2026-04-23, dẫn post của Nikita Bier). Trang help.x.com/communities vẫn còn nhưng là trang cũ. Thay thế: **XChat group chat có link tham gia công khai**, tối đa 500 người (X nói sẽ nâng lên 1.000), ghim được link lên timeline.
- Tên: `AI → Production · VN`
- Mô tả: `Dev Việt đưa sản phẩm AI ra production: deploy, chi phí, vận hành, bảo mật. Chia sẻ thật, có số liệu. Không spam, không quảng cáo khóa học.`
- Luật: (1) chia sẻ có dữ kiện/link nguồn, (2) không bán khóa học/tuyển dụng hàng loạt, (3) tiếng Việt hoặc tiếng Anh.
- Cách tạo: app X → Chat → New group → bật joinable link → đăng post giới thiệu kèm link rồi ghim. (Đường đi trong UI suy từ bài báo, chưa thấy tận mắt.)

# 5. Grok + Grok Bot
- **Grok trong X**: tóm tắt thread dài, dịch post Việt ↔ Anh, gợi ý hook. Người viết vẫn là user.
- **Grok Bot** (cách cấu hình và các tin nhắn dán sẵn: [grok-bot-handoff](grok-bot-handoff.md)); routine luôn hỏi duyệt trước khi gửi:
  1. Mỗi sáng: đọc các cột X Pro và search, liệt kê 10 post đáng reply kèm gợi ý góc trả lời.
  2. Mỗi tuần: tổng hợp số liệu (X Analytics, DEV.to API) vào bảng evidence.
  3. Mỗi tháng: kiểm các trang chương trình cộng đồng (AWS CB, Cloudflare) và báo khi có thay đổi.
  4. Tag `@bot` dưới một post để giao việc nghiên cứu nhanh.
- **Không để Bot tự đăng**. Original Content Rewards loại bài "created or posted using automated means", và quy định tự động hóa của X cũng hạn chế việc này.
- **Grok Imagine**: chỉ dùng cho ảnh minh họa. Nếu ảnh/video là AI tạo ra, ghi rõ trong post.

# 6. Kiếm tiền (khi đạt ngưỡng)
- **Original Content Rewards**: cần 500 follower đã xác minh + 500.000 impression trong 90 ngày. Việt Nam đủ điều kiện, nhận tiền qua Stripe.
- **Creator Subscriptions** → **Articles chỉ cho subscriber**: chỉ cân nhắc khi đã có lượng đọc ổn định. Series chính luôn để public, vì bài public mới tính là bằng chứng cho AWS CB.

# 7. Routine
| Nhịp | Việc |
|---|---|
| Hằng ngày (15–20 phút) | Reply theo danh sách của Bot, trả lời mọi reply trên post của mình trong 24h đầu |
| Mỗi bài | Article → post video 16:9 (ghim) → post VI quote lại → video 9:16 sau 2 ngày → thread quyết định sau 4 ngày |
| Hằng tuần | Ghi số liệu vào evidence, chọn 1 nguồn intake mới |
| Hằng tháng | 1 buổi Spaces, xem lại chiến lược từ Analytics |

# 8. Cách đăng: bằng tay hoặc agent điều khiển trình duyệt, không dùng X API
- **Không dùng X API.** Docs.x.com ghi API tính phí theo lượt dùng, không thuộc gói nào: "pay-per-usage pricing with no subscriptions" (post $0.015, post có URL $0.20). Gói Premium không kèm credit API. User quyết định 2026-10-24: không trả thêm tiền.
- **Cách 1, tự đăng:** làm theo `posts.md` của từng bài. Article đăng tại x.com/compose/articles: dán rich text từ `article.html`, chèn ảnh/video ở các mốc. Video thì upload trong ô soạn post.
- **Cách 2, agent điều khiển trình duyệt** (Claude Code, Grok Bot, omp… đều được): agent mở một trình duyệt có cửa sổ, user **tự đăng nhập** (agent không bao giờ gõ mật khẩu), agent soạn post, đính kèm file và dừng ở nút Post để user xem. User nói "đăng" thì agent bấm. Từng bước và selector: [x-publish](x-publish.md). Không tự reply người khác, không đăng hàng loạt (theo X Automation Rules).
- Rủi ro kiếm tiền: Original Content Rewards loại bài "posted using automated means". Bài do agent bấm đăng có thể bị tính là tự động [INFERENCE]. Hiện còn xa ngưỡng nên chưa ảnh hưởng; khi gần ngưỡng thì user tự bấm.
