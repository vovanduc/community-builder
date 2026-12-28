# AWS Community Builders 2027: hồ sơ nộp đơn

> Soạn 2026-12-21 (F005). Đọc trực tiếp trang chính thức, đếm thư mục thành viên, đối chiếu với `evidence/`. Phần tiếng Anh là bản nháp trả lời cho form (form bằng tiếng Anh). Mọi nguồn truy cập ngày 2026-12-21.

> **Cập nhật 2026-12-28:** đã có 9 bài AWS (8 phần series AWS Emulator và 1 bài gọi Bedrock thật), đăng đủ trên AWS Builder Center với 305 lượt xem, 125 like, 19 bình luận của người khác ([số từng bài](../evidence/blog/2026-12-25-aws-emulator-builder-center.md)). Trang chính thức vẫn chỉ có nút "Join the waitlist". Mục 1, 4, 5, 6 đã sửa theo số mới; mục 2, 3, 7, 8 giữ nguyên như ngày 2026-12-21.

## 1. Tóm tắt

1. **Ngày mở cửa:** trang chính thức chưa công bố ngày. Hôm nay trang vẫn chỉ có nút "Join the waitlist" (https://builder.aws.com/community/community-builders). "Đầu tháng 1/2027" là dự đoán của bên thứ ba: Gwei Michael Wawa, 2026-12-02: "Based on past cycles, the 2027 window is expected to open in early January 2027" (https://builder.aws.com/content/3MrtyL4l4jFSyAk9XnNHlk4TFwN/how-to-become-an-aws-community-builder-in-a-practical-playbook-for-dev-ops-and-cloud-engineers). Đợt 2026 đóng 21/01/2026 và kết quả đầu tháng 3 (cùng nguồn). Đây là suy từ chu kỳ cũ, chưa phải thông báo của AWS.
2. **Hạng mục ĐÃ CHỐT (anh Đức, 2026-12-21): nộp Serverless tạm thời để được nhận trước, chuyển lên AI Engineering sau.** Phần dưới giữ nguyên lập luận lúc đề xuất. Lý do: 2 trong 4 bài AWS (bài 2, 3) và repo lab đúng với mô tả hạng mục Serverless; AI Engineering mới có 1 bài (bài 4) và bài đó không chạy được Bedrock. Chi tiết và đánh đổi ở mục 3. Đây là đề xuất khác với F005 (đã chốt AI Engineering), anh quyết.
3. **Bằng chứng tác động: đã có, còn mỏng.** Builder Center có 125 like và 19 bình luận của người khác trên 9 bài (2026-12-28), nhưng phần lớn bình luận chỉ một hai từ; bình luận kỹ thuật chỉ có hai, đều ở phần 8. DEV.to và Viblo vẫn 0 reaction, 0 bình luận. Mọi bài AWS đều đăng trong tháng 12/2026, trong khi người trong chương trình khuyên nộp bài đã đăng vài tháng.
4. **Khoảng trống số 2: không có bằng chứng cộng đồng ngoài blog.** `evidence/talks/`, `community/`, `open-source/`, `demos/` chỉ có README rỗng. Chưa có talk, meetup, câu trả lời re:Post, PR.
5. **Khoảng trống số 3: mới có một bài chạy Bedrock thật.** Bài ngày 2026-12-26 gọi Titan Text Embeddings V2 trong sandbox workshop miễn phí của AWS. Một bài chưa đủ để đổi sang AI Engineering, nên vẫn nộp Serverless. Ngoài ra: không dùng AI để viết câu trả lời trong form (xem mục 4).

## 2. Chương trình nói gì (nguyên văn)

Nguồn của mục này: https://builder.aws.com/community/community-builders, đọc 2026-12-21 (trang render bằng JS, đã mở từng FAQ và đối chiếu với bản `read` tĩnh).

**Mô tả:** "The AWS Community Builders program offers technical resources, education, and networking opportunities to AWS technical enthusiasts and emerging thought leaders who are passionate about sharing knowledge and connecting with the technical community. Interested AWS builders should apply to the program to build relationships with AWS product teams, AWS Heroes, and the AWS community."
"Throughout the program, AWS subject matter experts will provide informative sessions, share insights — including information about the latest services — as well as best practices for creating technical content, increasing reach, and sharing AWS knowledge across online and in-person communities. The program will accept a limited number of members per year. All AWS builders are welcome and encouraged to apply."

**Nút trên trang:** "Join the waitlist" → https://pulse.aws/application/BM2AKLSX?p=0 (mở ra trang "AWS Community Builders Waitlist", yêu cầu đăng nhập; ngoài ra không có form nộp đơn nào đang mở).

**FAQ (đủ 9 mục, nguyên văn):**

- **What are the benefits of joining the AWS Community Builders program?** (mục đầu) "Hear from AWS service teams and get information about new services and features / Learn from AWS subject matter experts on a variety of topics via weekly webinars / AWS Promotional Credits and other helpful resources to support content creation / Opportunities to connect with and learn from like-minded developers"
- **Who can apply to the AWS Community Builders program?** "Any individual who is 18 or older and passionate about building on AWS can apply to join the AWS Community Builders program. The application process is open to AWS builders worldwide, and all interested individuals are welcome and encouraged to apply. The AWS Community Builders program seeks applicants from all regions, demographics, and underrepresented communities."
- **What are the criteria for becoming a member of the AWS Community Builders program?** "Applications will be reviewed once a year, and applicants who are accepted into the program will be invited on a yearly basis. While there is no single specific criterion for being accepted into the program, the main emphasis is placed on evidence and accuracy of technical content that helps other AWS-focused builders, such as blog posts, videos, open source contributions, and presentations. Links must be viewable to the public to be valid."
- **What are the expectations for members of the AWS Community Builders program?** "Program members are encouraged to join virtual calls, participate in learning opportunities, continue to share or produce educational and technical content, actively engage with and help build the AWS community, and demonstrate continued interest in learning more about AWS."
- **How long does the AWS Community Builders program last?** "The AWS Community Builders program is an ongoing initiative built in one-year intervals for program members. Some members will feel like the skills they've gained after one year are sufficient and exit, while others may re-apply to remain in the program for another year. Part of the re-application process is showing examples of content or contributions that help other AWS Builders in the preceding 12 months."
- **How is the AWS Community Builders program different from the AWS Heroes program?** "The AWS Community Builders program accepts applications, while the AWS Heroes program is an invitation-only recognition program. The Community Builders program focuses on offering education and community engagement opportunities to a larger number of interested and active AWS builders, whereas the Heroes program has fewer members. Being a part of the Community Builders program does not exclude you from future nomination to the Heroes program."
- **Does the AWS Community Builders program cost anything for members?** "No, the program is free for all members."
- **What are the benefits of joining the AWS Community Builders program?** (mục thứ hai, trùng tiêu đề) "Members of the program will receive: Access to AWS service teams and information about new services and features via weekly webinars / Learning from AWS subject matter experts on a variety of non-technical topics, including content creation and support for submitting Call for Proposals (CFP) and securing speaking engagements / AWS Promotional Credits and other helpful resources to support content creation and community-based work / Some surprises!"
- **What service categories are represented in the program?** "Currently, the program covers the following technology areas: AI Engineering, Containers, Data (databases and/or analytics), Developer Tools, Cloud Ops, Machine Learning, Network Content & Delivery, Security, and Serverless."

**Chi phí / thời hạn / khác Heroes:** miễn phí; chu kỳ 1 năm, tái nộp hằng năm kèm bằng chứng 12 tháng qua; Heroes chỉ mời (trích ở trên).

**Số liệu từ người của AWS (bên thứ ba có chức danh AWS, không phải trang chương trình):** Shafraz Rahim, Senior Program Manager AWS, bài đăng 2025-11-18 (sửa 2026-01-08): "As of today, there are 2.6k members across 112 countries worldwide." và "The program selection has a high bar and typically less than 15% of those who apply are accepted to the program." Danh sách lỗi hay gặp trong bài này: "Do not use generative AI to write answers for you or write the blogs", "The content that you have created for technical builders should have the same name as yours", "Links you provide should be able to be accessed publicly", "Blog posts or articles written by you as part of your day job are not considered community contributions", "Links to social media posts and/or links to your certifications are not considered as community contributions." (https://builder.aws.com/content/35c9eBOBVhurX9sjp3YEyMtbOxU/future-aws-community-builder-step-by-step-guide)

**Điều trang hiện tại KHÔNG nói, repo đang ghi như đã xác nhận (cần sửa nhãn "✅" ở `roadmap/application-calendar.md`):** "mở tuần đầu tháng 1, cửa ~2 tuần, đóng 21/01/2026" chỉ có từ bài của người dùng (Gwei 2026-12-02, Vishal Patil 2026-10-28 "applications opened in January and closed on January 21", Suraj 2026-07-07). Trang chính thức không có ngày nào. Quyền lợi cụ thể ($500 credit, voucher chứng chỉ, giảm giá re:Invent, QA/Cloud Academy) cũng chỉ có ở bài của thành viên, trang chính thức chỉ nói "AWS Promotional Credits". Hạng mục "Front-End Web and Mobile Development" có trong danh sách 2025–2026 của bài thành viên (https://dev.to/surajkumar00/how-to-become-an-aws-community-builder-from-someone-inside-the-program-ac7) nhưng không còn trong FAQ hiện tại và bộ lọc thư mục chỉ có 9 giá trị.

## 3. Hạng mục (category)

**9 hạng mục** theo FAQ. Nhãn trong thư mục thành viên: AI Engineering, Containers, Data, Dev Tools, Cloud Operations, Machine Learning, Networking and Content Delivery, Security, Serverless. Mô tả từng hạng mục (bên thứ ba, chép từ danh sách 2025–2026, https://builder.aws.com/content/2piEm4hzHPFpV3JFvlCpL4ooH2w/aws-community-builders-everything-you-need-to-know): AI Engineering "building generative AI applications with foundation models ... regularly using Amazon Bedrock ... advanced prompt engineering, fine-tuning, and RAG ... Agents"; Serverless "any developer focused on compute at scale. You regularly use services such as Lambda, Step Functions, EventBridge, SQS, or SNS"; Dev Tools "CI/CD, CDK, build pipelines, and IDEs"; Data "DynamoDB, RDS, S3, OpenSearch, Redshift, Athena".

**Số thành viên theo hạng mục** (tôi bấm "Load more" tới hết thư mục trong trình duyệt ngày 2026-12-21, nhận 3.027 thẻ thành viên, đếm theo nhãn trên thẻ; chưa đối chiếu với con số chính thức):

| Hạng mục | Thành viên | Tỷ lệ |
|---|---|---|
| Serverless | 553 | 18,3% |
| AI Engineering | 413 | 13,6% |
| Containers | 391 | 12,9% |
| Dev Tools | 390 | 12,9% |
| Security | 355 | 11,7% |
| Cloud Operations | 326 | 10,8% |
| Networking and Content Delivery | 227 | 7,5% |
| Data | 216 | 7,1% |
| Machine Learning | 155 | 5,1% |

Một thẻ có nhãn hạng mục bị lỗi (tên hiển thị dính chữ "Container"), nên tổng các hàng là 3.026. Số này không cho biết tỷ lệ đỗ theo hạng mục, nên không dùng làm lý do chọn.

**Việt Nam:** thư mục có 26 thành viên ghi địa điểm "Vietnam" (1.157 trong 3.027 thẻ không ghi địa điểm nên số thật có thể cao hơn): AI Engineering 5, Containers 5, Security 4, Serverless 4, Data 3, Dev Tools 2, Networking 2, Machine Learning 1. Cả AI Engineering lẫn Serverless đã có người Việt; chưa có dữ liệu cho thấy hạng mục nào "thiếu" người Việt theo cách có lợi khi nộp.

**Đếm bài AWS đã đăng công khai (theo nhãn chủ đề trong `content/index.md`):**

| Chủ đề | Bài | Ghi chú |
|---|---|---|
| Serverless × AWS | 2 (bài 2, 3) | Lambda, HTTP API, DynamoDB, EventBridge, SQS + Pipes, Step Functions, SNS |
| AWS × Local dev | 1 (bài 1) | Cài, đo fidelity (80,1%), vòng đời emulator; gần Dev Tools hơn Serverless |
| AI Engineering × AWS | 1 (bài 4) | S3 Vectors + embedding cục bộ; Bedrock chỉ được thử và trả 424 |
| Cloudflare (không phải AWS) | 1 bài × 3 kênh | stage-drop, không tính cho đơn AWS |

Lưu ý: ghi chú đầu việc nói "3 trong 4 bài là serverless". Theo nhãn trong repo thì 2 bài gắn Serverless, bài 1 gắn "AWS × Local dev"; `evidence/blog/2026-12-21-aws-emulator-series-devto.md` gắn cả series là "Serverless × AWS". Con số trung thực là 2 bài thuần serverless và repo lab (lab 02, 03) bao trọn nhóm dịch vụ trong mô tả hạng mục.

**Đề xuất: nộp Serverless.** Lý do:
- Người của AWS nói chuẩn là khớp nội dung với hạng mục: "a mismatch between your chosen category and your contributions is an easy reason for a rejection" (Vishal Patil, 2026-10-28, bên thứ ba); Jason Dunn: "Your content should usually match the category you're trying to join" (qua Chandra Prakash Reddy, 2025-12-23).
- Hai link mạnh nhất (bài 2, 3) và lab repo nằm đúng danh sách dịch vụ của Serverless.
- AI Engineering trong mô tả yêu cầu "regularly using Amazon Bedrock". Bằng chứng hiện có không có lần gọi Bedrock thật nào.

**Đánh đổi:** F005 và ADR 0001/0002 chọn AI Engineering vì khớp trục "đưa sản phẩm lên cloud và kết hợp AI". Chọn Serverless hy sinh phần định vị AI trong đơn, và Serverless là hạng mục đông nhất (553), nên không có lợi thế "ít người". Nếu trước khi nộp có thêm 2 bài chạy Bedrock/AgentCore thật trên tài khoản AWS và đủ thời gian có tương tác, chuyển sang AI Engineering. Phương án dự phòng còn lại: Dev Tools (bài 1 + CI) yếu hơn, repo dùng script bash chứ không phải CDK/CodePipeline.

## 4. Câu hỏi trong form và bản nháp trả lời

**Cảnh báo quan trọng:** chính người duyệt đơn của AWS nói không dùng AI viết câu trả lời: Shafraz Rahim: "Do not use generative AI to write answers for you or write the blogs." Jason Dunn (qua Chandra, 2025-12-23): "Don't use AI to write anything in the form ... AWS can tell if responses are made by AI, and that could hurt your chances." Các nháp dưới đây do agent viết để gom đúng dữ kiện và link. Anh phải **tự viết lại bằng giọng của mình**; chỉ giữ dữ kiện và link. Đừng dán nguyên.

**Câu hỏi đã biết (đều từ bên thứ ba, chưa có bản form chính thức công khai):**

| # | Câu hỏi | Nguồn | Giới hạn |
|---|---|---|---|
| Q1 | Thông tin cơ bản, link mạng xã hội/nội dung, hạng mục | Suraj 2026-07-07 (https://dev.to/surajkumar00/how-to-become-an-aws-community-builder-from-someone-inside-the-program-ac7); Gwei 2026-12-02 | không rõ |
| Q2 | 2–3 đóng góp công khai tốt nhất (link) | Suraj; Gwei: "your best two or three public contributions"; Jason Dunn: chọn 2 bài hay nhất, link trực tiếp, không dán trang chủ blog | link công khai, không cần đăng nhập |
| Q3 | Câu chuyện "why you want to be part of the community" | Suraj: "roughly a thousand characters"; Gwei: "around 1,000 characters" | ~1.000 ký tự (bên thứ ba, không phải số chính thức) |
| Q4 | "What have you done to increase knowledge sharing among people?" | Paloma Lataliza, đợt 2025 (https://builder.aws.com/content/2piEm4hzHPFpV3JFvlCpL4ooH2w/aws-community-builders-everything-you-need-to-know) | không rõ |
| Q5 | "What's your interest area in technology?" | cùng nguồn Q4 | không rõ |
| Q6 | "Why do you want to join?" | cùng nguồn Q4 | không rõ |
| Q7 | "What are your interests in AWS, and where do you see yourself in the future?" | cùng nguồn Q4 | không rõ |
| Q8 | Câu hỏi pháp lý/đồng ý nhận email ở cuối | Jason Dunn qua Chandra; durrello 2026-08-23 (https://dev.to/durrello/how-to-become-an-aws-community-builder-complete-guide-for-2027-applications-2911): nếu không đồng ý email, AWS không báo được kết quả | bắt buộc trả lời hết |

Q4–Q7 là từ đợt 2025. Q1–Q3 là mô tả đợt 2026 của người đã làm. Form 2027 có thể khác. **Giả định:** tôi giữ Q4–Q7 làm bài tập chuẩn bị vì chúng buộc anh nghĩ về cùng dữ kiện; nếu form 2027 chỉ có Q1–Q3, chỉ A1, A2 cần dùng. Chưa tìm thấy bản chụp form chính thức nào, và trang `pulse.aws` bắt đăng nhập nên chưa xem được.

Câu trả lời dưới đây đã chạy `python3 checks/ai_tells.py` trên file tạm chỉ chứa phần tiếng Anh (kết quả ở cuối mục). Chỗ tôi đặt cam kết tương lai (talk, mỗi tháng một lab, trả lời re:Post) là **việc anh phải tự quyết có làm hay không**; xóa nếu không định làm. Câu "lead product work" lấy từ định vị trong ADR 0002, anh xác nhận cho đúng với hồ sơ thật.

### A1. Your story with AWS (Q3, ~1,000 characters; this draft: 870)

I started as a developer. I moved into DevOps and cloud infrastructure, and now I lead product work that includes AI features. On AWS I mostly build serverless backends. In December 2026 I published an eight-part series on AWS Emulator, and every lab is in one public repo with CI. Part 3 shows three permission mistakes where the first call passes and the failure shows up later. Part 8 shows how one bad SQS message sends good payments to the dead-letter queue. A reader found an alarm I had missed. I also publish each part in Vietnamese on Viblo, because hands-on AWS material in Vietnamese is hard to find. As a Community Builder I would keep publishing tested labs, join the calls, and give a talk at a Vietnamese AWS user group. I would use the service team sessions to learn what changes in Lambda and Step Functions, then write labs that other people can rerun.

### A2. Your best public contributions (Q2, 2 to 3 links)

1. 6 good payments hit the dead-letter queue without running once: SQS batches on AWS Emulator. https://builder.aws.com/content/3NxTT7cO9Fa3fGavFRtQ3b1dG0E/6-good-payments-hit-the-dead-letter-queue-without-running-once-sqs-batches-on-aws-emulator
2. Three permission mistakes that pass the first call on AWS Emulator: an event-driven Orders app with EventBridge, Step Functions and SNS. https://builder.aws.com/content/3NxKtuLdqpuyyWFsdJ7Isf2E8lV/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-eventbridge-step-functions-and-sns
3. The lab repository behind the series, with eight labs and a passing GitHub Actions run. https://github.com/vovanduc/aws-emulator-labs

**Anh Đức đã chốt ba link này ngày 2026-12-28.** Phần 8 thay phần 2 vì có nhiều like nhất (31) và có trao đổi kỹ thuật thật; dùng link Builder Center vì tương tác nằm ở đó.

Nếu chọn AI Engineering: thay link 1 bằng bài gọi Bedrock thật (https://builder.aws.com/content/3O0AKDpjFW9VGHYaLqkKExReGwB/real-bedrock-embeddings-in-a-free-aws-workshop-sandbox). Không đưa X Article làm link chính: Shafraz Rahim nói link mạng xã hội không tính là đóng góp (xem mục 2), dù X Article là bài dài.

### A3. What have you done to increase knowledge sharing? (Q4)

I wrote nine hands-on AWS posts in December 2026: an eight-part series on AWS Emulator, and one on real Bedrock embeddings in a free workshop sandbox. The labs are public, with CI. Every command and error message comes from my own runs. Part 4 reports what failed: the emulator returned HTTP 424 for a Bedrock embedding request, so I used a local model, then ran the same comparison on real Titan embeddings later. I publish in English on AWS Builder Center and DEV.to, and in Vietnamese on Viblo. A reader asked about alarms under part 8. I told him what I knew, and what I had not tested. No talks or meetups yet.

### A4. What is your interest area in technology? (Q5)

Serverless on AWS: Lambda, HTTP API, DynamoDB, EventBridge, SQS, Step Functions and SNS, and how they fail. See posts 2, 3 and 8. Part 3 shows IAM errors that return success on the first call. Part 8 shows good messages landing in a dead-letter queue because one message in their batch was bad.

### A5. Why do you want to join? (Q6)

I want direct access to the people who build Lambda and Step Functions, so that my labs match how the services behave now. I also want a regular audience of builders who will rerun my labs and tell me where they break. The best comment so far told me that my SQS fix silences the Lambda Errors alarm. I want more of those.

### A6. What are your interests in AWS, and where do you see yourself in the future? (Q7)

Today I build and test serverless backends. I have called Bedrock once, in a workshop sandbox. Next: a Lambda function that calls it from my own account. In a year I want to have published at least one lab a month, spoken at one Vietnamese AWS user group, and answered questions on AWS re:Post.

**Soát giọng văn (2026-12-28):** `python3 checks/ai_tells.py` trên file tạm chỉ chứa A1–A6 báo `506 words, OK`. Luật giọng văn ở `knowledge/gotchas/ai-voice.md`. Đây vẫn là nháp của agent, anh phải tự viết lại trước khi nộp.

## 5. Bảng bằng chứng (link công khai)

**AWS Builder Center, 2026-12-28.** Đây là bảng dùng khi điền form; bình luận tính cả 1 câu trả lời của mình ở phần 8. Cập nhật lại ngay trước khi nộp bằng `evidence/blog/check-engagement.sh`.

| Bài | Xem | Like | Bình luận |
|---|---|---|---|
| [AWS Emulator on my Mac: 49 s to build, 80.1% fidelity, and all state lost on stop](https://builder.aws.com/content/3NxHlhlvV8YhXcAYJ3SuacskhQb/aws-emulator-on-my-mac-s-to-build-fidelity-and-all-state-lost-on-stop) | 55 | 12 | 4 |
| [A serverless Orders API in 8 seconds, no AWS account: Lambda, HTTP API and DynamoDB on AWS Emulator](https://builder.aws.com/content/3NxKf5zpzaMq4gb5UnJp9Yi8ZnR/a-serverless-orders-api-in-seconds-no-aws-account-lambda-http-api-and-dynamo-db-on-aws-emulator) | 27 | 11 | 1 |
| [Three permission mistakes that pass the first call on AWS Emulator: an event-driven Orders app with ](https://builder.aws.com/content/3NxKtuLdqpuyyWFsdJ7Isf2E8lV/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-event-bridge-step-functions-and-sns) | 30 | 11 | 1 |
| [Semantic search in 13 ms with no AWS account: S3 Vectors on AWS Emulator, and the one thing it can't](https://builder.aws.com/content/3NxL76cZHXy16sVWrnMrgOFkmsz/semantic-search-in-ms-with-no-aws-account-s-vectors-on-aws-emulator-and-the-one-thing-it-cant-fake-bedrock-embeddings) | 44 | 17 | 3 |
| [123 drone positions in, 9 stored: IoT Core and Location geofences on AWS Emulator, and the IoT actio](https://builder.aws.com/content/3NxPDruxw0etAgFnZHqNqE14SQT/drone-positions-in-stored-io-t-core-and-location-geofences-on-aws-emulator-and-the-io-t-action-that-does-nothing) | 15 | 5 | 0 |
| [A job abort cancels only the robot that hadn't started: an OTA rollout to 5 robots with IoT Jobs on ](https://builder.aws.com/content/3NxT2QtL3m0leJSTPBP90V6LAyv/a-job-abort-cancels-only-the-robot-that-hadnt-started-an-ota-rollout-to-robots-with-io-t-jobs-on-aws-emulator-and-four-places-it-differs-from-the-docs) | 27 | 11 | 1 |
| [One event from 61 Kinesis records, still one after two replays: a pipeline with locked evidence and ](https://builder.aws.com/content/3NxTFHLpj9rr7IIsD3GIS0Crbhj/one-event-from-kinesis-records-still-one-after-two-replays-a-pipeline-with-locked-evidence-and-human-review-on-aws-emulator) | 22 | 11 | 0 |
| [6 good payments hit the dead-letter queue without running once: SQS batches on AWS Emulator](https://builder.aws.com/content/3NxTT7cO9Fa3fGavFRtQ3b1dG0E/good-payments-hit-the-dead-letter-queue-without-running-once-sqs-batches-on-aws-emulator) | 47 | 31 | 7 |
| [Real Bedrock embeddings in a free AWS workshop sandbox](https://builder.aws.com/content/3O0AKDpjFW9VGHYaLqkKExReGwB/real-bedrock-embeddings-in-a-free-aws-workshop-sandbox) | 38 | 16 | 3 |

Cùng ngày: DEV.to 10 bài có 152 lượt xem, Viblo 10 bài có 206 lượt xem, X 128 post có 1.679 lượt xem; cả ba chưa có bình luận của người khác.

**Các link khác, kiểm ngày 2026-12-21** (chỉ gồm 4 phần đầu của series):

Tất cả link dưới đây đã trả HTTP 200 hoặc có `published_at` qua API công khai ngày 2026-12-21 (DEV.to qua `dev.to/api/articles`, X và GitHub qua `curl`; Viblo bài 4 trả 200). Số liệu DEV.to ghi nhận 0 reaction, 0 comment cho mọi bài. Lượt xem DEV.to chỉ có khi đăng nhập; số 54 views của bài #1 lấy từ `evidence/blog/devto-stats.csv` (2026-12-14).

| Tiêu đề | Nền tảng | Ngày | Chủ đề | Chỉ số ghi trong evidence | Link |
|---|---|---|---|---|---|
| AWS Emulator on my Mac: 49 s to build, 80.1% fidelity, and all state lost on stop | DEV.to | 2026-12-21 | AWS local dev | build 49 s, fidelity 80,1% (trong tiêu đề) | https://dev.to/vovanduc/aws-emulator-on-my-mac-49-s-to-build-801-fidelity-and-all-state-lost-on-stop-5f3p |
| A serverless Orders API in 8 seconds, no AWS account: Lambda, HTTP API and DynamoDB on AWS Emulator | DEV.to | 2026-12-21 | Serverless | lab 02: 10 passed in 0.57 s (CI run 50724394324) | https://dev.to/vovanduc/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator-5cj1 |
| Three permission mistakes that pass the first call on AWS Emulator: an event-driven Orders app with EventBridge, Step Functions and SNS | DEV.to | 2026-12-21 | Serverless / IAM | lab 03: 6 passed in 8.13 s | https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4 |
| Semantic search in 13 ms with no AWS account: S3 Vectors on AWS Emulator, and the one thing it can't fake, Bedrock embeddings | DEV.to | 2026-12-21 (04:55Z) | AI Engineering / S3 Vectors | 13 ms; embed cục bộ 2,3 ms (median); Bedrock embed trả HTTP 424 | https://dev.to/vovanduc/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-4ph8 |
| Bản tiếng Việt bài 1, 2, 3 | Viblo | 2026-12-21 | như trên | chưa có số liệu | [bài 1](https://viblo.asia/p/aws-emulator-tren-mac-cua-minh-build-49-giay-dat-801-fidelity-dung-la-mat-het-state-QyJKzn3Q4Me) · [bài 2](https://viblo.asia/p/orders-api-serverless-trong-8-giay-khong-can-tai-khoan-aws-lambda-http-api-va-dynamodb-tren-aws-emulator-ZoJjea7Z4Y7) · [bài 3](https://viblo.asia/p/ba-loi-permission-van-qua-duoc-lenh-dau-tien-tren-aws-emulator-app-orders-event-driven-voi-eventbridge-step-functions-va-sns-gjLN07bj432) |
| Bản tiếng Việt bài 4 | Viblo | 2026-12-21 | AI Engineering | chưa có số liệu | https://viblo.asia/p/semantic-search-13-ms-khong-can-tai-khoan-aws-s3-vectors-tren-aws-emulator-va-thu-duy-nhat-no-khong-gia-duoc-la-bedrock-embeddings-kY4gDanqJAe |
| aws-emulator-labs (4 lab, MIT) | GitHub | 2026-12-21 | AWS labs | CI xanh (run 50731481773, 2026-12-21T04:55Z) | https://github.com/vovanduc/aws-emulator-labs |
| AWS Emulator on my Mac: 49 s to build, 80.1% fidelity, and all state lost on stop (bản X Article của bài 1) | X Article | 2026-12-21 | AWS local dev | chưa đo | https://x.com/leebin89/article/2134897110504100301 |
| Instant static staging without an account: tearing down Cloudflare Drop ... (stage-drop #1) | DEV.to | 2026-10-06 | Serverless × Cloudflare (không phải AWS) | 54 views, 0 reactions, 0 comments (2026-12-14) | https://dev.to/vovanduc/instant-static-staging-without-an-account-tearing-down-cloudflare-drop-and-building-stage-drop-46ep |

Nguồn chi tiết trong repo: [evidence/index.md](../evidence/index.md), [DEV.to series](../evidence/blog/2026-12-21-aws-emulator-series-devto.md), [Viblo series](../evidence/blog/2026-12-21-aws-emulator-series-viblo.md), [content/index.md](../content/index.md). Bài #1 Cloudflare ghi để đầy đủ, **không nên dùng cho đơn AWS** (không phải nội dung AWS; Jason Dunn cũng khuyên giữ nội dung khớp hạng mục). Bài 4 và bản Viblo bài 4 chưa có dòng nào trong `evidence/index.md` (chỉ có 3 bài); cần thêm khi agent đang làm bài 4 xong.

## 6. Khoảng trống và việc nên làm trước khi cửa mở

Xếp theo mức tác động lên tiêu chí trích ở FAQ ("evidence and accuracy of technical content that helps other AWS-focused builders", "actively engage with and help build the AWS community"). Cột "Nguồn" cho biết ý nào là của AWS và ý nào là của bên thứ ba.

| # | Hạn | Việc | Tác động / vì sao | Nguồn |
|---|---|---|---|---|
| 1 | 2026-12-22 | Kiểm tên: Builder ID, tên hiển thị DEV.to/Viblo/GitHub phải trùng nhau. Tạo Builder ID tại https://builder.aws.com nếu chưa có, đăng nhập vào pulse.aws để chắc đã vào waitlist (repo ghi đã vào 2026-07-16, AWS không gửi email xác nhận). | Rẻ, loại lỗi hay gặp | Shafraz Rahim; Jason Dunn qua Chandra |
| 2 | 2026-12-22 → 2027-01-04 | **Xong phần đăng Builder Center (2026-12-25, 9 bài); còn mời 2–3 người chạy lại lab.** Tạo bằng chứng tương tác thật cho 4 bài AWS: đăng lại bản dài trên AWS Builder Center (Builder Center cũng là nơi người duyệt đọc), chia sẻ vào các nhóm dev Việt, hỏi 2–3 người chạy lại lab và để lại nhận xét. Không nhờ ai bấm giả. | Hiện 0 reaction/0 comment; người trong chương trình khuyên chọn bài đã có tương tác | Suraj 2026-07-07; Gwei 2026-12-02 (bên thứ ba) |
| 3 | 2026-12-22 → 2027-01-10 | Trả lời câu hỏi serverless trên AWS re:Post (đặt mục tiêu 10 câu có giải thích vì sao, không chỉ cách làm), lưu link vào `evidence/community/`. Hiện chưa có câu nào trong repo. | Tiêu chí "actively engage with and help build the AWS community"; roadmap.md đã đặt mục tiêu ≥30 câu | FAQ; roadmap §4 |
| 4 | 2027-01-10 | Quay 1 video walkthrough 5–10 phút lab 03 và đăng YouTube hoặc DEV.to embed (bằng chứng dạng presentation). Còn thời gian thì đăng ký lightning talk ở một AWS User Group Việt Nam. | Chưa có bằng chứng talk; không thể tạo kịp meetup trước tháng 1 | FAQ ("presentations"); Gwei ý 7 |
| 5 | trước khi nộp | **Đã chốt Serverless.** Quyết hạng mục. Nếu vẫn muốn AI Engineering, cần ≥1 bài chạy Bedrock thật (tài khoản AWS thật, có chi phí) được đăng ít nhất vài tuần trước ngày nộp. Gwei cảnh báo đăng dồn sát ngày nộp trông như làm cho đủ. | Quyết định quan trọng nhất của đơn | Vishal Patil; Gwei |
| 6 | trước khi nộp | **Số liệu đã cập nhật 2026-12-28; làm lại ngay trước khi nộp.** Ghi bài 4 và Viblo bài 4 vào `evidence/index.md`; cập nhật số reaction/comment trước ngày nộp. | Để copy link trực tiếp | repo |
| 7 | trước khi nộp | Hồ sơ nhất quán: LinkedIn, GitHub README, bio DEV.to cùng một câu định vị. Tự viết A1–A6 lại, không dán nháp trong file này. | Chống lỗi "AI-written" và "generic" | Shafraz Rahim; Gwei |
| 8 | khi cửa mở | Nộp sớm, không chờ ngày cuối; trả lời hết phần pháp lý, nhớ đồng ý email. | Nếu không đồng ý email thì AWS không thể báo kết quả | durrello 2026-08-23; Chandra |

Chưa làm được trong vòng 2–3 tuần và nên chấp nhận: đóng góp open-source vào repo AWS, chương trình meetup tự tổ chức, số liệu views/engagement đủ dày. Nếu thiếu, nộp vẫn có giá trị lấy phản hồi (Gwei: "apply anyway for the feedback loop"), nhưng xác suất đỗ thấp: tỷ lệ chung dưới 15% theo Shafraz Rahim.

## 7. Chưa có nguồn

- Ngày mở đơn 2027 và độ dài cửa: AWS chưa công bố; chỉ có dự đoán của bên thứ ba.
- Văn bản form chính thức, giới hạn từ/ký tự của từng câu: chưa tìm thấy bản AWS công bố; "~1.000 ký tự" cho câu chuyện là lời kể của thành viên.
- Tỷ lệ đỗ theo hạng mục và thứ tự ưu tiên hạng mục của người duyệt.
- Nhãn "Dev Tools" của hạng mục: FAQ ghi "Developer Tools", thư mục ghi "Dev Tools"; cả hai là cùng một hạng mục (suy luận, chưa có xác nhận).
- Danh sách tùy chọn trong ô lọc "Category" của thư mục: không mở được dropdown trong trình duyệt tự động, nên chín nhãn lấy từ nhãn thực trên 3.027 thẻ.
- Quyền lợi đợt 2027 (credit, voucher): chỉ có số liệu đợt 2026 từ thành viên.
- Có AWS User Group nào ở Việt Nam đang nhận lightning talk vào tháng 1/2027 hay không: chưa tra.

## 8. Nguồn (truy cập 2026-12-21)

- https://builder.aws.com/community/community-builders (FAQ, nút waitlist, thư mục; đọc bằng `read` tĩnh và trình duyệt)
- https://pulse.aws/application/BM2AKLSX?p=0 (waitlist, yêu cầu đăng nhập)
- https://aws.amazon.com/developer/community/community-builders/ (HTTP 200, chỉ kiểm tồn tại)
- https://builder.aws.com/content/35c9eBOBVhurX9sjp3YEyMtbOxU/future-aws-community-builder-step-by-step-guide (Shafraz Rahim, AWS, 2025-11-18)
- https://builder.aws.com/content/37Er38QKaP6KdPeQftRiHgp1Kk4/aws-community-builders-program-what-you-need-to-know (Chandra Prakash Reddy, 2025-12-23, tóm tắt Jason Dunn 2025-05-23)
- https://builder.aws.com/content/3MrtyL4l4jFSyAk9XnNHlk4TFwN/how-to-become-an-aws-community-builder-in-a-practical-playbook-for-dev-ops-and-cloud-engineers (Gwei Michael Wawa, 2026-12-02)
- https://builder.aws.com/content/3LKhoR1Tj0T1pkg0YILWdM9IMhO/aws-community-builders-what-it-is-and-how-to-prepare-to-apply (Vishal Patil, 2026-10-28)
- https://builder.aws.com/content/2piEm4hzHPFpV3JFvlCpL4ooH2w/aws-community-builders-everything-you-need-to-know (Paloma Lataliza, 2025-01-06; câu hỏi form đợt 2025)
- https://dev.to/surajkumar00/how-to-become-an-aws-community-builder-from-someone-inside-the-program-ac7 (Suraj, 2026-07-07)
- https://dev.to/durrello/how-to-become-an-aws-community-builder-complete-guide-for-2027-applications-2911 (durrello, 2026-08-23)
- Link bài, repo, X trong mục 5 (kiểm bằng `curl` và `dev.to/api/articles`).
- Nội bộ: [aws-programs.md](../knowledge/domain/aws-programs.md) · [how-to-apply.md](../knowledge/runbooks/how-to-apply.md) · [application-windows.md](../knowledge/gotchas/application-windows.md) · [application-calendar.md](application-calendar.md) · [roadmap.md](roadmap.md) · [ADR 0001](../knowledge/decisions/0001-aws-first.md) · [ADR 0002](../knowledge/decisions/0002-single-technical-spine.md) · [ai-voice.md](../knowledge/gotchas/ai-voice.md) · [evidence/index.md](../evidence/index.md) · [content/index.md](../content/index.md)
