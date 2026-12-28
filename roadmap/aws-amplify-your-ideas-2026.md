# Hackathon AWS Amplify Your Ideas (12/2026 – 01/2027)

**Kết luận (2026-12-28): không dự thi được vì thể lệ loại người đang sống ở Việt Nam, nhưng nên học Amplify mới và viết một bài về nó.** Không bấm Join: đăng ký là đồng ý với thể lệ, còn nơi sinh sống khai sai là lý do bị loại. Vào team nước ngoài cũng không thay đổi nơi mình sống.

## Trích thể lệ (bản cập nhật 2026-12-09, đọc 2026-12-28)
Nguồn: [Rules](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas?tab=rules).
- **[T1]** "Excludes individuals living in Afghanistan, Argentina, Australia, Brazil, Brunei, Croatia, Hong Kong, Indonesia, Italy, Kuwait, Malta, Philippines, Portugal, Qatar, Thailand, Uruguay, Vietnam, Saudi Arabia, Singapore, …"
- **[T2]** "Participants may be disqualified at any stage, including after winner announcement … residence in an excluded country … or misrepresentation of identity or eligibility."
- **[T3]** "By registering for the Amplify your Ideas Competition … you agree to be bound by these Terms and Conditions and the AWS Builder Terms."

Ngày 2026-12-28, trang [Hackathons](https://builder.aws.com/build/hackathons) chỉ có một cuộc thi này.

## Học được gì
1. **Amplify mới (Gen 3) khác bản cũ.** Backend là PostgreSQL, Better Auth và PostgREST, không phải Cognito, AppSync hay DynamoDB ([AWS News Blog](https://aws.amazon.com/blogs/aws/aws-builds-new-paths-from-idea-to-app-for-developers/)). Bản tóm tắt anh Đức có sẵn vẽ kiến trúc theo kiểu cũ.
2. **Backend chạy được trên máy, không cần tài khoản AWS.** `aws amplifygen3 local init --type fullstack` rồi `local run` dựng Postgres, đăng nhập và API trong Docker. Tài liệu của skill ghi image tải từ ECR Public "with no login" và vẫn chạy khi không có credentials ([backend-local-run.md](https://github.com/aws/agent-toolkit-for-aws/blob/main/plugins/aws-core/skills/aws-amplify/references/backend-local-run.md)). Chưa chạy thử. Lệnh `deploy` thì cần tài khoản AWS.
3. **Skill cho coding agent:** `aws agent-toolkit add-skill --skill-name aws-amplify` ([docs](https://docs.aws.amazon.com/amplify/latest/userguide/deploy-with-ai-agents.html)). Skill bắt agent xin phép trước khi deploy production, xóa dữ liệu, hoặc tạo tài nguyên IAM và tài nguyên tính phí. Đây là mẫu tốt để học cách viết skill.
4. **Gói Basic 0 USD/tháng:** 25 app, 5 vCPU-giờ (tính cả build), 100 GB truyền tải, 1 triệu request. Vượt mức thì website ngừng phục vụ chứ không tính thêm tiền; backend tạm dừng sau 7 ngày không dùng ([pricing](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html)). Bedrock, S3 và CloudWatch tính riêng.
5. **Khung bài viết của cuộc thi dùng lại được cho bài của mình:** vấn đề, khoảnh khắc nhận ra, mẹo cho cộng đồng, điều sẽ làm khác, chi phí chạy.
6. **Dự án đã nộp thường hẹp và có người dùng cụ thể,** ví dụ "Still Cold" (tủ lạnh khi mất điện ba lần một ngày) và "Stand Relieved" (phân ca trông người bệnh).

## Đề xuất (chờ anh Đức chốt)
- **Làm:** một bài lab "full-stack Amplify trên máy, không cần tài khoản AWS", tập trung vào lỗi thật như quên cấp quyền bảng (`42501`) hoặc thiếu policy nên đọc ra `[]`. Hợp giọng series AWS Emulator và chưa vướng việc thiếu tài khoản AWS.
- **Chưa làm:** nền tảng "Serverless Failure Lab" 10 tình huống trong 19 ngày. Nó trùng mục tiêu với F013 (nền tảng lab có host), vốn đã xếp sau khi nộp AWS Community Builders, và sẽ lấy hết thời gian đúng lúc đơn có thể mở.
- **Cần trước:** nâng AWS CLI. Bản trên máy là 2.42.6, chưa có lệnh `amplifygen3`.

## Chưa có nguồn
- Lý do Việt Nam bị loại; các cuộc thi sau có mở cho Việt Nam không.
- `amplifygen3 local` có chạy trọn trên máy này không.
