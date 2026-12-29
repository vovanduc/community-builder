# Quét năm ý bài Google bằng Treg

Ngày 2026-12-29, Treg CLI 1.5.1 tìm mỗi cụm một lần trên X, Reddit và Threads bằng các lệnh `:free` trong [runbook](../../knowledge/runbooks/treg-research.md). Đây là mẫu kết quả tìm kiếm, không phải phép đo nhu cầu hay lượng bài trên mỗi kênh.

## Kết quả gọi

| Từ khóa | Bài X | Bài Reddit | Bài Threads |
|---|---:|---:|---:|
| `firestore realtime` | 20 | 25 | 0 |
| `firebase security rules` | 18 | 25 | 0 |
| `gemini decisions api` | 20 | 25 | 0 |
| `google ai studio cloud run free` | 20 | 25 | 0 |
| `cloud run sandbox` | 20 | 25 | 0 |

Nguồn: phản hồi `treg --json call`, đếm `.result.output.posts` trên X và Reddit, `.result.posts` trên Threads. Cả 15 kết quả cuối trả `http_status: 200`, `charged_micro: 0`. Ba lượt của cụm cuối ban đầu bị từ chối với `429`; phản hồi X ghi “Too many free calls are running at once. Wait 5 seconds, then send free calls one at a time.” Gọi lại tuần tự thì thành công. Ba lượt đối chứng trên Threads trả 20 bài cho `firebase`, 19 cho `gemini`, 19 cho `AI agent`, đều không tính phí. `treg balance` vẫn trả `Balance  $1.00` sau lượt đối chứng.

## Tín hiệu và góc viết

Điểm và bình luận dưới đây là trường `score` và `comments` Treg trả tại thời điểm quét.

| Ý | Tín hiệu | Góc viết hoặc lý do để sau |
|---|---|---|
| Màn hình bếp: Amplify và Firestore | [App gọi món theo thời gian thực trên r/Firebase](https://www.reddit.com/r/Firebase/comments/ismy8r/thats_why_i_love_firestore_restaurant_realtime/) có 63 điểm, 11 bình luận, từ 2020 | Giữ bài so sánh đầu tiên. Mở bằng câu hỏi quán A có đọc được đơn quán B không, rồi đo cách nhận đơn mới. |
| Kiểm thử phân quyền Firestore | [Câu hỏi bảo vệ app Firebase](https://www.reddit.com/r/Firebase/comments/1twdpti/how_to_secure_your_firebase_app/) có 71 điểm, 9 bình luận. [Bài giới thiệu công cụ kiểm tra luật](https://www.reddit.com/r/Firebase/comments/1oqqqfj/i_built_a_free_opensource_tool_to_help_you_find/) có 58 điểm, 17 bình luận. | Sau bài so sánh, xem xét bài về các ca kiểm thử phân quyền cho app màn hình bếp. Dùng dữ liệu giả và tập trung vào cách xác nhận các luật từ chối đúng. |
| Gemini Decisions API | [Tin ra mắt Gemini Decision 2](https://www.reddit.com/r/GeminiAI/comments/1yltip3/gemini_decision_2_a_frontier_decision_model/) có 834 điểm, 124 bình luận. [Bài tự đo Decision 1](https://www.reddit.com/r/GeminiAI/comments/1xtv78f/tested_gemini_decision_1_on_the_free_tier_3030/) có 6 điểm và không có tiếng Việt trong năm ngôn ngữ được nêu. | Thử phân loại ghi chú đơn hàng tiếng Việt bằng dữ liệu giả. Đo cả ca đáng ra phải chuyển người kiểm tra. Không lấy điểm tin ra mắt làm kỳ vọng cho bài thực hành. |
| Publish lên Cloud Run từ AI Studio | [Thảo luận đưa app lên AI Studio từ Antigravity](https://www.reddit.com/r/google_antigravity/comments/1yuykqp/deploy_to_ai_studio_from_agy/) có 275 điểm, 27 bình luận. | Có thể làm bài ngắn nếu chạy được trên tài khoản ở Việt Nam. [Tài liệu Starter Tier](https://docs.cloud.google.com/docs/starter-tier#eligibility) yêu cầu tài khoản cá nhân, không có lịch sử Cloud Billing trả phí, đủ hoạt động và ở khu vực hỗ trợ. Chưa kiểm được tài khoản Việt Nam. |
| Sandbox Cloud Run | [Cuộc thảo luận về cô lập agent](https://www.reddit.com/r/claude/comments/1xjb4es/how_do_you_sandbox_your_ai_coding_agent_looking/) có 25 điểm, 56 bình luận, không riêng Cloud Run. | Để sau. Mẫu quét chưa có bằng chứng người đọc đang tìm bài riêng về Cloud Run. |

Không đổi điều kiện bắt đầu bài Firestore trong [nghiên cứu mở rộng Google](../../docs/specs/2026-12-28-google-expansion-research.md): chỉ bắt đầu sau khi đã nộp đơn AWS Community Builders và đăng bài 4 Amplify. Các ý sau đó chỉ nằm trong danh sách chờ.
