# Điều khoản của sandbox workshop AWS (đọc 2026-12-25)

**Kết luận: bài được hướng dẫn người đọc làm theo** (phương án a của Task 2 trong [plan](../../../docs/plans/2026-12-25-aws-sandbox-bedrock-embeddings.md)). Trang FAQ của AWS nói sandbox dùng để làm bài workshop, viết code và thử nghiệm. Các điều khoản đã đọc không có câu nào giới hạn tài khoản trong nội dung workshop. Đây là cách đọc của người viết, không phải tư vấn pháp lý, và còn một điểm chưa kiểm ở mục «Chưa có nguồn».

## Trích nguyên văn

Nguồn đọc ngày 2026-12-25, khoảng 22:30 giờ Việt Nam.

**[Q1]** https://builder.aws.com/faq#workshops, câu "What is an AWS sandbox environment?":
> An AWS sandbox environment is a free, pre-provisioned, time-limited AWS account for you to safely complete hands-on workshop exercises, write code, and experiment without the need of a personal AWS account, credit card, or concerns about unexpected charges. Each environment is time-boxed to 8 hours, starting from when the environment is prepared and you are notified that it is ready, after which it is automatically de-provisioned.

**[Q2]** Cùng trang, câu về giới hạn:
> **One active sandbox environment at a time:** You cannot request a new sandbox environment while you have one already active.

> **One sandbox environment per week limit:** You can request 1 sandbox environment per week. The weekly limit resets every **Sunday.**

**[Q3]** Cùng trang, câu "How long is my free sandbox environment active?":
> After 8 hours, the provisioned AWS account powering the sandbox environment along with any resources in it are automatically de-provisioned.

> We recommend completing the workshop or saving any code, configurations, or outputs to a location outside the sandbox account (such as your local machine or a personal AWS account) before your session expires.

**[Q4]** https://builder.aws.com/terms (AWS Builder Terms, "Last updated: July 9, 2025"), mục 2:
> If you participate in a Builder Offering that is an AWS event, you agree to comply with the AWS Event Terms and Conditions.

**[Q5]** Cùng trang, mục 4 (Conduct):
> You will not copy, modify, distribute, display, or create derivative works from Builder Offerings, or content made available through Builder Offerings, without authorization;

> You will not imply or state that you are an employee or otherwise affiliated with or endorsed by AWS or any other user (without authorization) or otherwise misrepresent your participation in or use of any Builder Offering; and

> You will not transfer, license, or otherwise monetize any Builder Offering, including any items provided by AWS in connection with Builder Offerings.

**[Q6]** https://aws.amazon.com/service-terms/ ("Last Updated: December 4, 2026"), mục 1.8:
> You may perform benchmarks or comparative tests or evaluations (each, a “Benchmark”) of the Services. If you perform or disclose, or direct or permit any third party to perform or disclose, any Benchmark of any of the Services, you (i) will include in any disclosure, and will disclose to us, all information necessary to replicate such Benchmark

**[Q7]** https://servicereference.us-east-1.amazonaws.com/v1/bedrock/bedrock.json (bản máy đọc của Service Authorization Reference), trường `Resources` của hai action:
> `ListFoundationModels`: `null` · `GetFoundationModel`: `[{"Name":"foundation-model"}]`

**[Q8]** https://docs.aws.amazon.com/service-authorization/latest/reference/reference_policies_actions-resources-contextkeys.md:
> If the column is empty, then the action does not support resource-level permissions and you must specify all resources ("\*") in your policy.

> If you specify a resource that is not valid for the action, any request to use that action fails, and the statement's `Effect` does not apply.

**[Q9]** [policy-workshop.json](policy-workshop.json), câu `BedrockWorkshopAccess`: cho phép `bedrock:ListFoundationModels` với `Resource` là `arn:aws:bedrock:*::foundation-model/*` và `arn:aws:bedrock:*:*:inference-profile/*`.

## Nhận định

- N1. AWS mô tả sandbox là nơi làm bài workshop, viết code và thử nghiệm, không cần thẻ. [Q1]
- N2. Mỗi lúc một sandbox, mỗi tuần một lượt, tính lại vào Chủ nhật. [Q2]
- N3. Sau 8 giờ, tài khoản và tài nguyên bị xóa. AWS khuyên lưu code và kết quả ra ngoài trước đó. [Q3]
- N4. AWS Event Terms and Conditions (https://aws.amazon.com/events/terms/, "Last Updated: January 7, 2026") nói về đăng ký, an toàn, ghi hình, thuế, hủy và trách nhiệm. Đã đọc mục 1–12: không có điều khoản nào về việc dùng tài khoản AWS tạm. Áp dụng qua [Q4].
- N5. `bedrock:ListFoundationModels` không nhận resource, nên phải cấp trên `"*"`. [Q7, Q8] Policy của workshop cấp action này trên ARN cụ thể [Q9], nên câu Allow đó không có tác dụng với nó. Điều này khớp với lỗi bị từ chối đã ghi trong [log.md](log.md). Bài được nêu đây là nguyên nhân.

## Ràng buộc cho bài viết

- Không chép nội dung workshop và không dùng ảnh chụp trang hướng dẫn của workshop. [Q5] Đề xuất: hạn chế ảnh giao diện Workshop Studio, ưu tiên hình terminal và sơ đồ tự dựng.
- Không viết như thể AWS bảo trợ bài. Nói rõ thí nghiệm này không thuộc bài workshop. [Q5]
- Bài có số đo so sánh, nên phải kèm đủ thông tin để chạy lại: commit của lab, phiên bản emulator, sha256 của catalog, model và tham số. [Q6] Các thông tin này nằm ở đầu [run3](bge-vs-titan-run3.txt) và trong [log.md](log.md).
- Nhắc giới hạn một lượt mỗi tuần, để người đọc không tốn lượt nếu họ định làm chính workshop đó. [Q2]

## Chưa có nguồn

- **Trang "Review and join" của Workshop Studio có điều khoản riêng không.** Trang này cần đăng nhập và access code, nên chưa đọc lại được. Bản đã đọc là AWS Event Terms công khai mà Builder Terms dẫn tới. Cần mở link "Terms and Conditions" trên trang đó và so URL, ở lần xin sandbox kế tiếp hoặc khi anh Đức còn mở được trang.
- **Nghĩa vụ "will disclose to us" trong [Q6]** có cần gửi riêng cho AWS hay công bố công khai là đủ: chưa có nguồn.
