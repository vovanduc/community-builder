---
type: intake-analysis
title: "Cloudflare mở miễn phí gửi email bằng tên miền riêng (5 bước nối SMTP vào n8n)"
source_url: https://x.com/nmyx888/status/2137097315467010476
source_author: nmyx888 (bản tiếng Việt do anh Đức dán vào phiên; bài X bị chặn đăng nhập nên chưa đọc được bản gốc)
source_type: blog
date_analyzed: 2026-12-29
spine_fit: 4
verdict: remix
tags: [cloudflare, email, workers, queues, cron, dmarc, aws, ses, sqs, n8n]
---

> **Kết luận:** không viết lại bài hướng dẫn 5 bước, vì loại bài đó đã có nhiều. Nguồn này tách ra được 14 ý, giữ lại 3 bài và 1 bài thử nhỏ (mục 4). Các bài Cloudflare đợi tới lượt Cloudflare. Chưa có lab nào được chạy.

# 1. Tóm tắt cốt lõi
- Từ 2026-11-24, gói Workers Free gửi được email bằng tên miền riêng, nhưng chỉ tới địa chỉ nhận đã xác minh trong tài khoản ([changelog](https://developers.cloudflare.com/changelog/post/2026-11-24-email-sending-workers-free)).
- Bài gốc hướng dẫn 5 bước: thêm tên miền, xác minh địa chỉ nhận, tạo token, điền SMTP, nối node Send Email của n8n. Ví dụ dùng: bản tin AI lúc 8 giờ sáng.

# 2. Đối chiếu với tài liệu Cloudflare (đọc ngày 2026-12-29)
**Đúng:** đường vào menu, thời gian chờ 5–15 phút, máy chủ `smtp.mx.cloudflare.net`, cổng 465, tên đăng nhập `api_token`, quyền Email Sending: Edit, giới hạn địa chỉ nhận, thư tới địa chỉ đã xác minh không tính hạn mức ngày.

**Bài gốc bỏ sót:**

| # | Điều bị bỏ sót | Câu trích | Nguồn |
|---|---|---|---|
| T1 | Cloudflare còn thêm bản ghi DMARC `p=reject` nếu tên miền chưa có. DMARC là chính sách nói máy nhận xử lý thư không xác thực ra sao. | "Cloudflare adds this record only if no DMARC record already exists" | [domains](https://developers.cloudflare.com/email-service/configuration/domains/) |
| T2 | Nếu dịch vụ khác cũng gửi thư cho tên miền thì phải nới chính sách. | "If other services also send email for the domain, change the policy to `p=none` until their mail passes SPF or DKIM alignment." | như T1 |
| T3 | Gỡ tên miền khỏi Email Sending không gỡ bản ghi DMARC. | "Email Service leaves any DMARC record on `_dmarc.<DOMAIN>` intact." | như T1 |
| T4 | Một token gửi được từ mọi tên miền đã bật trong tài khoản. | "Anyone with it can send email from any onboarded domain on the matching account." | [smtp](https://developers.cloudflare.com/email-service/api/send-emails/smtp/) |
| T5 | SMTP có thể báo thành công mà không giao thư. Chỉ xảy ra khi bật "Drop suppressed recipients" (mặc định tắt) và mọi người nhận đều nằm trong danh sách chặn. | "SMTP may return `250 2.0.0 Ok` without a Message-ID and deliver nothing" | như T4 |
| T6 | Không có tên miền vẫn gửi được từ Worker. SMTP thì cần tên miền. | "To send email from a Worker without a domain, use an address at `<YOUR_SUBDOMAIN>.workers.dev`." | [send-emails](https://developers.cloudflare.com/email-service/get-started/send-emails/) |
| T7 | Dịch vụ còn nhãn Beta. | "**Email Sending** Beta" | [overview](https://developers.cloudflare.com/email-service/) |

**Người dùng thật than gì (diễn đàn Cloudflare, tháng 11–12/2026, đọc qua trích đoạn tìm kiếm vì trang chặn bot):** thư vào [spam của Gmail](https://community.cloudflare.com/t/989972), [Gmail từ chối 550 5.7.1](https://community.cloudflare.com/t/989901), [Microsoft 365 xếp vào thư rác](https://community.cloudflare.com/t/990308), [Outlook.com xếp vào thư rác](https://community.cloudflare.com/t/984782), và [một tài khoản bị khóa gửi](https://community.cloudflare.com/t/989723) sau một đợt gửi có khoảng 21% thất bại.

**Bài đã có:** worker tìm thấy nhiều bài hướng dẫn cài đặt bằng tiếng Anh, Trung, Nhật. Bài gần nhất có đo là [Classmethod](https://dev.classmethod.jp/articles/cloudflare-email-sending-workers-free) (vài thư thử, đều qua xác thực). Không thấy bài Viblo nào về Email Sending. Đây là kết quả tìm kiếm trong một phiên, không phải khảo sát đầy đủ.

# 3. Độ hợp xương sống
Hợp 4/5: gửi thông báo là việc mọi sản phẩm lên cloud đều gặp. Phần đáng viết là lúc nó hỏng, không phải lúc cài xong.

# 4. Bài đề xuất, theo thứ tự
**Thời điểm:** [ADR 0002](../../knowledge/decisions/0002-single-technical-spine.md) (anh Đức chốt 2026-12-28) quy định mỗi lúc một nền tảng, theo thứ tự AWS, Google, Cloudflare, Microsoft, và dùng chung app màn hình bếp. Vì vậy ba bài dưới đây đợi tới lượt Cloudflare; anh Đức xác nhận giữ thứ tự này ngày 2026-12-29. Khi làm, dùng đơn hàng của app bếp làm dữ liệu thay cho ví dụ rời. Ý về cảnh báo thanh toán ở cuối mục này thuộc AWS nên không phải đợi Cloudflare.

Mã "ý N" là số thứ tự trong mục 5.

**Bài 1. Một tin nhắn hỏng thì bao nhiêu tin bị xử lý lại? Cloudflare Queues so với SQS (ý 6).**
- Thí nghiệm: gửi 10 tin, một mã sự kiện cố định luôn lỗi. So ba cách: không chống trùng, `INSERT OR IGNORE`, và `ack()` từng tin. Phía SQS dùng lại lab 08 của `aws-emulator-labs`.
- Con số: số lần xử lý và số dòng trùng ở mỗi cách. Phải ghi thành phần thật của từng batch, vì thứ tự giao tin không cố định. Lặp lại nhiều lần.
- Vì sao đứng đầu: nối tiếp phần 8, bài duy nhất có bình luận kỹ thuật. Không cần tài khoản AWS. Phục vụ cả hai mục tiêu AWS (Serverless) và Cloudflare.
- Giới hạn: SQS chạy trên emulator, bài phải nói rõ.

**Bài 2. 8 giờ sáng mà không có thư: bản tin tự động chết thì ai báo? (ý 4, gộp ý 14)**
- Thí nghiệm: Worker chạy theo lịch, tóm tắt tin bằng Workers AI rồi gửi thư. Cố tình gây lỗi: ném exception, vượt 10 ms CPU, hết hạn mức AI. Mỗi lỗi lặp 10 lần, kèm nhóm chạy bình thường.
- Con số: thời gian từ lúc lỗi tới lúc có cảnh báo, số lần bỏ sót, số lần báo nhầm. Phụ: chạy trễ bao nhiêu giây so với lịch, và số neuron đo được so với ước tính.
- Bộ canh phải nằm ngoài tài khoản Cloudflare, vì hết hạn mức thì cả hai cùng chết. Đề xuất GitHub Actions `schedule`, nhưng phải đo cả độ trễ của nó ("The schedule event can be delayed during periods of high loads", [docs](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)).
- Chi phí 0 đồng, không cần tên miền.

**Bài 3. Bật Cloudflare Email Sending có làm hỏng thư SES đang chạy không, và app có biết không? (gộp ý 1, 3, 9)**
- Thí nghiệm: 4 tên miền con chạy song song: (a) không DMARC; (b) tự viết `p=reject`, không dùng Cloudflare; (c) để Cloudflare tự thêm `p=reject`; (d) như c nhưng sửa thành `p=none`. SES gửi bằng địa chỉ email đã xác minh, không có DKIM của tên miền. Sau đó bật Easy DKIM và gửi lại.
- Con số: số thư nhận, vào spam, bị từ chối ở từng nhóm; số giây từ lúc gửi tới lúc sự kiện Bounce của SES về tới SQS.
- Nếu b và c cho kết quả như nhau thì nguyên nhân là DMARC, không phải Cloudflare. Kết luận theo `Authentication-Results` và mã trả về, không theo thư mục.
- Không được khẳng định trước kết quả: RFC 9989 viết "Mail Receivers MUST NOT reject incoming messages solely on the basis of a "p=reject" policy".
- Phải tránh: DKIM kế thừa từ tên miền cha trong SES, và MAIL FROM tùy chỉnh. Tên miền con cần nhận được thư để xác minh địa chỉ SES.
- **Đang bị chặn:** cần tài khoản AWS thật. Ngày 2026-12-29 máy chưa có credentials (`aws sts get-caller-identity` báo `NoCredentials`).

**Bài thử nhỏ, để sau. Mô hình AI nào lỡ tay cất mất thư khẩn tiếng Việt? (ý 5)**
- Thí nghiệm: 100 thư có nhãn. So Clef-flash (mô hình ra quyết định, chỉ tính tiền đầu vào), GLM-4.7-flash và một bộ luật từ khóa.
- Con số chính: số thư khẩn bị xếp nhầm. 100 thư chỉ đủ cho một lượt thử, chưa đủ để kết luận về độ chính xác.

**Ý thuộc AWS, không đến từ nguồn này: cảnh báo nào bắt được một thanh toán lỗi?** Ý này đến từ bình luận của Ahmed dưới phần 8 (đã trả lời ngày 2026-12-28). Gây lỗi một phần, crash và timeout, rồi so ba cảnh báo: metric `Errors` của Lambda, metric filter trên log, và DLQ. Con số: số sự cố bị bỏ sót và số giây tới lúc phát hiện. Cần chạy thử xem emulator có hỗ trợ CloudWatch alarm không.

# 5. Toàn bộ 14 ý và quyết định
| Ý | Nội dung | Dịch vụ | Quyết định |
|---|---|---|---|
| 1 | Bản ghi `p=reject` tự thêm và thư từ dịch vụ khác | CF Email Sending, DNS, SES | Gộp vào bài 3 |
| 2 | Thư miễn phí rơi vào đâu ở Gmail, Outlook, Yahoo, Zoho | CF Email Sending, SES | Để sau: mẫu nhỏ, nhiễu do uy tín tên miền mới |
| 3 | Token gửi được từ mọi tên miền, binding thì khóa được | SMTP, Workers binding | Một đoạn trong bài 3 |
| 4 | Bản tin theo lịch chết âm thầm | Cron, Workers Logs, Email | Bài 2 |
| 5 | Phân loại thư đến bằng mô hình ra quyết định | Email Routing, Workers AI, D1 | Bài thử nhỏ |
| 6 | Tin trùng: Queues so với SQS | Queues, D1, SQS, Lambda | Bài 1 |
| 7 | Một dịch vụ thông báo trên hai cloud | Lambda, SES, Worker | Bỏ: "bao lâu gửi được thư đầu tiên" chỉ là một lần đo của một người |
| 8 | Ra khỏi sandbox của SES | SES | Để sau: thời gian duyệt chỉ là một trường hợp |
| 9 | Thư hỏng thì app có biết không | SES, SNS, SQS | Gộp vào bài 3 |
| 10 | Hạn mức miễn phí nào chết trước | KV, Queues, D1 | Bỏ: làm nghẽn lab đang chạy trong cùng tài khoản |
| 11 | n8n có đang mở ra internet không | Tunnel, Access | Để sau: gần giống hướng dẫn sẵn có |
| 12 | Diễn tập khôi phục D1 | D1, R2 | Để sau |
| 13 | Báo qua Zalo và Telegram thay email | Zalo OA, Telegram Bot | Để sau: gửi qua API Zalo cần OA doanh nghiệp đã xác thực và gói trả phí ([bảng giá](https://zalo.solutions/oa/pricing)) |
| 14 | Bao nhiêu bản tin AI vừa gói miễn phí | Workers AI, AI Gateway | Một đoạn trong bài 2. Ước tính 157 lượt/ngày với GLM-4.7-flash (8.200 token vào, 500 token ra, hạn mức 10.000 neuron/ngày); chưa đo |

# 6. Phản biện đã nhận và cách xử lý
Ba lượt phản biện độc lập trên cùng bản nháp: Fable 5.2, GPT-6.3 Astra với vai Codex, và GPT-6.3 Astra lần hai. Lượt thứ ba đáng lẽ là GLM-5.4, nhưng FPT báo hết tín dụng (`402 Payment required`) nên hệ thống tự đổi mô hình. **Chưa có phản biện của GLM.**

- Bản nháp xếp bài DMARC đầu tiên với tiêu đề "Free email switched my domain to p=reject". Cả ba lượt nói tiêu đề không công bằng, vì trước đó tên miền không có chính sách nào và Cloudflare có ghi rõ mặc định này. Đã đổi thành câu hỏi.
- Bản nháp xếp ý 6 và ý 9 sau. Codex và Fable đều đưa ý 6 lên đầu; cả ba lượt đưa ý 9 vào ba hạng đầu. Đã đổi.
- Chỗ các lượt không đồng ý: hai lượt GPT muốn bài DMARC đứng riêng, Fable muốn gộp với theo dõi thư hỏng của SES. Chọn gộp, vì bài chỉ nói DNS không khớp hạng mục Serverless.
- Codex và lượt GPT thứ hai nói 100 thư không đủ để so độ chính xác, Fable ước sai số khoảng ±10 điểm. Đã hạ ý 5 xuống bài thử nhỏ.

# 7. Ranh giới nguyên gốc
- Không chép 5 bước, thứ tự trình bày, ví dụ hay câu chữ của bài gốc.
- Đóng góp gốc là lab chạy thật và số đo ở mục 4.
- Ghi công: dẫn bài của nmyx888 khi bài 2 nhắc tới ý tưởng bản tin 8 giờ sáng.

# 8. Chưa có nguồn
- Outlook.com từ chối hay chỉ xếp vào thư rác khi thư trượt DMARC `p=reject`.
- Bản emulator hiện tại có phát sự kiện SES và CloudWatch alarm đúng như AWS không. Worker chỉ đọc mã nguồn, chưa chạy.
- Hạn mức gửi ngày của tài khoản Cloudflare mới ("conservative daily quota", tài liệu không ghi số).
- Clef xử lý tiếng Việt tốt tới đâu.
