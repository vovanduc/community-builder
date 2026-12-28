---
type: domain
title: Nguồn của bản đồ các nền tảng
description: Cổng vào, cộng đồng, nơi đăng bài, chỗ chạy app và danh hiệu của AWS, Google, Cloudflare, Microsoft và các đảo nhỏ, kèm câu trích.
when: chọn nền tảng tiếp theo cho app màn hình bếp; kiểm cách vào một danh hiệu; cập nhật roadmap/ban-do-nen-tang.html
tags: [multi-platform, aws, google, cloudflare, microsoft, badges]
timestamp: 2026-12-28T00:00:00Z
---
**Kim chỉ nam (anh Đức chốt 2026-12-28):** mọi việc thêm hoặc đổi nền tảng, danh hiệu, cộng đồng, nơi đăng bài đều dựa vào bản đồ này. Cập nhật file này và bản HTML trong cùng commit, kèm link nguồn và ngày đọc. Ngày mở đơn chi tiết nằm ở [application-calendar](../../roadmap/application-calendar.md).

Bản đồ để xem: [roadmap/ban-do-nen-tang.html](../../roadmap/ban-do-nen-tang.html). Luật mở rộng: [ADR 0002](../decisions/0002-single-technical-spine.md). Mọi trang dưới đây đọc ngày 2026-12-28, trừ chỗ ghi khác.

# So sánh bốn đảo lớn

| | AWS | Google | Cloudflare | Microsoft |
|---|---|---|---|---|
| Cổng vào miễn phí | Builder Center | Builders Hub (Google Developer Program) | Tài khoản Workers Free | Hồ sơ Microsoft Learn |
| Cộng đồng | re:Post, User Groups | GDG, Discord, discuss.google.dev | Discord, diễn đàn, user group | Microsoft Q&A, Global Azure |
| Tự đăng bài | Được, ở Builder Center | Không thấy; Medium phải qua biên tập | Không thấy chương trình đang mở | Có vẻ không |
| Chạy app bếp | Amplify Gen 3 | Firestore | Durable Objects | SignalR, Cosmos DB |
| Danh hiệu | Community Builders | Google Developer Experts | Ambassador | MVP |
| Cách vào danh hiệu | Tự nộp đơn | Cần người giới thiệu | Tự nộp đơn theo đợt | Cần người đề cử |

AWS và Google: xem [aws-programs](aws-programs.md), [google-programs](google-programs.md) và [báo cáo Google](../../docs/specs/2026-12-28-google-expansion-research.md).

# Cloudflare
- **Miễn phí:** Workers Free có "100,000 requests" mỗi ngày ([giới hạn](https://developers.cloudflare.com/workers/platform/limits/)). Không thấy câu chính thức nào nói có cần thẻ hay không.
- **Chạy app bếp:** "Durable Objects can act as WebSocket servers" ([docs](https://developers.cloudflare.com/durable-objects/best-practices/websockets/)); "available both on Workers Free and Workers Paid plans", gói miễn phí chỉ dùng được bản SQLite ([giá](https://developers.cloudflare.com/durable-objects/platform/pricing/)). Khi phát triển, Durable Objects "will always run locally" ([docs](https://developers.cloudflare.com/workers/local-development/)).
- **Ambassador:** đợt 2026–27 nhận đơn "through September 6", báo kết quả "by October 5" ([blog](https://blog.cloudflare.com/community-program-refresh/)). Nhiệm kỳ một năm, không trả lương ([trang cộng đồng](https://www.cloudflare.com/community/)). Các trang này không nêu giới hạn quốc gia.
- **Hỗ trợ:** "Free plan customers can only submit cases for billing, account, and registrar issues." ([docs](https://developers.cloudflare.com/support/contacting-cloudflare-support/)). Câu hỏi kỹ thuật thì hỏi trên Discord và diễn đàn.

# Microsoft
- **Miễn phí:** "You need a Microsoft account to create a profile." ([Learn](https://learn.microsoft.com/en-us/training/support/learn-profile-manage)). Hồ sơ này cũng cần để trả lời trên [Microsoft Q&A](https://learn.microsoft.com/en-us/answers/support/welcome).
- **Azure cần thẻ:** "All you need is a phone number, a credit card or a debit card (non-prepaid), and a Microsoft account or a GitHub account." ([tài khoản Azure](https://azure.microsoft.com/en-us/pricing/purchase-options/azure-account)).
- **Chạy trên máy:** có [emulator SignalR](https://learn.microsoft.com/en-us/azure/azure-signalr/signalr-howto-emulator) cho chế độ serverless. [Emulator Cosmos DB](https://learn.microsoft.com/en-us/azure/cosmos-db/emulator) dùng được "without creating an Azure subscription", nhưng bản Linux cũ "doesn't support developer machines running on Apple silicon"; trang đó chỉ sang bản Linux mới. Chưa chạy thử trên máy Mac này.
- **MVP:** "A nomination referral must be first submitted on your behalf by either a Microsoft Full Time Employee (FTE) or a current Microsoft MVP."; cần "impactful contributions to Microsoft technology communities in the past twelve (12) months" ([FAQ](https://mvp.microsoft.com/en-US/faq?section=mvp)). FAQ không nhắc tới quốc gia trong mục điều kiện.
- **Đăng bài:** chỉ có lời một MVP trên Tech Community rằng blog dành cho nhân viên Microsoft. Chưa có quy định chính thức.
- **Ở Việt Nam:** [Global Azure 2026 Vietnam](https://devcafevn.github.io/globalazure2026) do DEV Cafe tổ chức, online ngày 18/04/2026.
- **Hỗ trợ trả phí:** 29, 100 hoặc 1.000 USD mỗi tháng tùy gói ([gói hỗ trợ](https://azure.microsoft.com/en-us/support/plans/)).

# Đảo nhỏ

| Danh hiệu | Cách vào | Tình trạng |
|---|---|---|
| [Docker Captains](https://www.docker.com/community/captains/) | Tự nộp; "This program is open internationally" | Không thấy hạn. Hợp một trong ba nhóm: người của Docker giới thiệu, "At least 5,000 monthly views", hoặc "5+ years" dẫn dắt cộng đồng |
| [CNCF Ambassador](https://www.cncf.io/people/ambassadors/application-process/) | Tự nộp; xét "two or more" nhóm đóng góp | Đóng 12/07/2026; chưa có ngày 2027 |
| [GitHub Stars](https://stars.github.com/program) | "Anyone can nominate anyone, but you can't nominate yourself." | Không thấy hạn |
| [Alibaba Cloud MVP](https://www.alibabacloud.com/blog/meet-autumn-2026-alibaba-cloud-mvps_603604) | "You can nominate yourself, your colleagues, or your friends!" | Có đợt mùa thu 2026; chưa thấy hạn đợt tới |
| [Oracle ACE](https://ace.oracle.com/ords/r/ace/oracle-aces/oracle-ace-program-faq) | Tự đề cử được | Xét "up to 10 weeks"; không nhận nhân viên khu vực công |
| [HashiCorp Ambassador](https://www.hashicorp.com/en/ambassador) | Tự nộp hoặc đề cử | Trang ghi "December 1 - January 5"; [một cựu Ambassador](https://nedinthecloud.com/2026/12/22/ambassador-emeritus/) viết rằng đã gộp vào IBM Champions |

Worker cũng xem GitLab, MongoDB, Supabase, Vercel, Snowflake và Databricks. Em không đưa vào bản đồ vì chưa tự mở lại nguồn, và theo worker thì phần lớn đang đóng, tạm dừng hoặc cần người đề cử.

# Chưa có nguồn
- Kết quả đơn Cloudflare Ambassador nộp ngày 2026-08-17: repo chưa ghi, hạn báo 05/10/2026 đã qua.
- Anh Đức đã có hồ sơ Google Developer Program hoặc Microsoft Learn chưa.
- Ngày mở đơn 2027 của AWS Community Builders, Cloudflare Ambassador và CNCF.
