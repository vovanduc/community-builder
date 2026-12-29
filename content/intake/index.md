# Content Intake — phễu nạp & phân tích nguồn

Nơi lưu phân tích các nguồn bạn đọc/xem (bài viết, YouTube, talk...). Mỗi nguồn → 1 file phân tích (dùng `_source-analysis-template.md`) → cho ra **verdict** và (nếu hợp) một ý tưởng đẩy vào `../index.md` (content pipeline).

## Quy trình 4 bước
1. **Nạp:** bạn đưa link + (nếu là video) transcript/ghi chú, hoặc dán nội dung.
2. **Phân tích:** tôi rút ý cốt lõi, chấm độ hợp với xương sống, gợi góc "biến tấu" thành của bạn, và cảnh báo ranh giới sao chép.
3. **Lưu:** copy template thành `YYYY-MM-DD-<slug>.md` trong thư mục này.
4. **Chuyển hóa:** nếu verdict = Learn&rebuild / Remix → tạo idea trong `../index.md`, gắn nguồn để ghi công.

## Verdict
| Verdict | Nghĩa |
|---|---|
| `learn-rebuild` | Đáng học + tự làm lại hands-on theo cách hiểu của bạn |
| `remix` | Biến tấu sang góc nhìn khác (VN context / cloud khác / benchmark sâu hơn / phản biện) |
| `reference` | Chỉ trích dẫn làm tài liệu, không làm lại |
| `skip` | Không hợp xương sống / chất lượng thấp |

## Nhật ký nguồn
| Ngày | Nguồn | Loại | Hợp xương sống? | Verdict | Góc biến tấu | Đã thành idea? |
|---|---|---|---|---|---|---|
| _(ví dụ)_ 2026-07-18 | (url bài/video) | Blog/YouTube | 4/5 | remix | Chạy trên AWS + benchmark chi phí | [ ] |
| 2026-07-16 | [Cloudflare Drop](https://www.cloudflare.com/drop/) ([phân tích](2026-07-16-cloudflare-drop.md)) | Docs/Product | 4/5 | learn-rebuild | Clone open-source + deploy CF & AWS + agent-first (MCP) | [x] |
| 2026-07-28 | [Lambda Self-Managed S3 Buckets](https://aws.amazon.com/blogs/compute/introducing-self-managed-amazon-s3-buckets-for-aws-lambda-function-code/) ([phân tích](2026-07-28-lambda-self-managed-s3.md)) | Blog | 4/5 | remix | Bedrock AI API + benchmark + chaos test + auto-rollback + IaC | [x] |
| 2026-08-04 | [@cloudflare/computer](https://blog.cloudflare.com/cloudflare-computer/) ([phân tích](2026-08-04-cloudflare-computer.md)) | Blog | 5/5 | remix | Benchmark isolate-first vs container-per-agent, so sánh CF vs AWS AgentCore vs E2B, đâm giới hạn just-bash | [x] |
| 2026-12-29 | [Cloudflare mở miễn phí gửi email](https://x.com/nmyx888/status/2137097315467010476) ([phân tích](2026-12-29-cloudflare-email-sending-free.md)) | Social | 4/5 | remix | Đo lúc hỏng thay vì hướng dẫn cài: tin trùng Queues vs SQS, bản tin theo lịch chết âm thầm, DMARC `p=reject` và thư SES | [x] |
| | | | | | | |
