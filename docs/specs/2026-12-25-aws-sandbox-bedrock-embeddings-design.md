# Bài sandbox: dùng sandbox AWS miễn phí để lấy embedding Bedrock thật cho phần 4 — design

**Trạng thái:** anh Đức duyệt hướng bài ngày 2026-12-25 («ok đồng ý»), sau đó yêu cầu hỏi Codex và Fable trước khi viết spec. Hai bản góp ý (GPT-6.1 Sol và Claude Fable 5.1, cùng đề bài [prompt.md](../../evidence/aws-sandbox/2026-12-25/reviews/prompt.md)) nằm ở [reviews/](../../evidence/aws-sandbox/2026-12-25/reviews/). Cả hai đề nghị thu hẹp bài về một ý; spec này theo đề nghị đó. Thuộc F004 (series AWS trước đợt nộp AWS Community Builders).

## Mục đích
Phần 4 của series ([nháp EN](../../content/drafts/2026-12-21-aws-emulator-bai-4-en.md)) dựng semantic search trên AWS Emulator, nhưng không gọi được Bedrock embeddings: emulator trả HTTP 424 "No model runs in this Amazon Bedrock Runtime emulator". Bài này lấp đúng chỗ đó: dùng sandbox AWS miễn phí 8 giờ của Builder Center Workshops để lấy embedding Titan Text Embeddings v2 thật, giữ phần còn lại trên emulator, rồi so với embedding chạy local.

**Người đọc:** dev Việt Nam muốn thử Bedrock thật mà không có thẻ tín dụng, hoặc không muốn rủi ro bị tính tiền.

**Một ý chính:** sandbox workshop là một tài khoản AWS thật nhưng hẹp quyền; đủ để gọi Bedrock cho đúng bước emulator không làm được, không đủ để deploy cả ứng dụng.

## Dàn bài (theo đề nghị của hai model, mỗi mục có bằng chứng)
1. **Lời gọi đã thất bại ở phần 4:** câu lỗi 424 của emulator ([nháp phần 4](../../content/drafts/2026-12-21-aws-emulator-bai-4-en.md)).
2. **Lấy tài khoản tạm từ workshop:** cách xin, 8 giờ, 1 lượt mỗi tuần, chọn workshop nào. Dẫn nguyên văn từ trang FAQ của Builder Center, ghi ngày đọc ([aws-programs.md](../../knowledge/domain/aws-programs.md), mục sandbox; trang FAQ gốc).
3. **Kiểm quyền của role trước khi lên kế hoạch:** operation nào được, operation nào bị từ chối, policy cho phép gì ([probe-readonly.txt](../../evidence/aws-sandbox/2026-12-25/probe-readonly.txt), [policy-workshop.json](../../evidence/aws-sandbox/2026-12-25/policy-workshop.json), [policy-ws-default.json](../../evidence/aws-sandbox/2026-12-25/policy-ws-default.json)).
4. **Chỉ thay bước embedding:** sơ đồ mô hình lai: máy local gọi Bedrock thật ở `us-east-1`, vector nằm trên S3 Vectors của emulator ([log.md](../../evidence/aws-sandbox/2026-12-25/log.md), mục so sánh; script `aws-emulator-labs/04-semantic-search/bedrock_compare.py`).
5. **Kết quả, và điều chưa chứng minh được:** thứ hạng của 8 câu hỏi, độ trễ đo từ máy khách, giới hạn của phép thử ([bge-vs-titan-run1.txt](../../evidence/aws-sandbox/2026-12-25/bge-vs-titan-run1.txt), [run2](../../evidence/aws-sandbox/2026-12-25/bge-vs-titan-run2.txt), và lần đo lại của plan Task 1).
6. **Trước khi tài khoản bị xóa:** lưu code và bằng chứng đã che thông tin ra ngoài sandbox.

## Số liệu có sẵn (2026-12-25; sẽ đo lại ở plan Task 1)
- 8 câu hỏi, đáp án mong đợi viết trước lần chạy đầu. Top 3: BGE 8/8, Titan 8/8. Sản phẩm mong đợi đứng thứ nhất: BGE 6/8, Titan 7/8. Có cả trường hợp ngược: câu "light to see the trail at night", Titan xếp giày chạy trail trước đèn đội đầu.
- Embedding một câu hỏi: BGE 13–15 ms trên CPU máy local; Titan 356–372 ms, đo từ máy ở Việt Nam tới `us-east-1`, gồm cả đường mạng. Số này tính bằng `sorted(...)[n // 2]`, chưa phải trung vị chuẩn; phải đo lại.
- 40 sản phẩm: BGE 126 ms; Titan khoảng 16 giây vì gọi `InvokeModel` tuần tự từng sản phẩm. 953 token cho cả lần chạy.

## Quyết định
- **Tiêu đề:** chọn trong các phương án này, chốt ở bước viết nháp: "Real Bedrock embeddings in a free AWS workshop sandbox" (GPT-6.1 Sol); "I used a free AWS sandbox to run real Bedrock embeddings" (Fable). Không dùng tiêu đề cũ, vì nó hứa ba bài trong một.
- **Gọi đúng tên mô hình lai.** Không viết "chạy phần 4 trên AWS". Chỉ embedding đi tới AWS; vector, chỉ mục và truy vấn vẫn ở emulator. Lambda của lab không dùng được vì role không cho.
- **Nói theo operation, không theo dịch vụ.** Viết "`lambda:ListFunctions` bị từ chối", không viết "sandbox không có Lambda". Lời giải thích vì sao `bedrock:ListFoundationModels` bị từ chối là giả thuyết cho tới khi đối chiếu được trang Service Authorization Reference của Bedrock.
- **Câu Deny theo region mô tả đúng nguyên văn:** Deny khi region khác `us-east-1`, có 49 action được loại trừ, trong đó có `bedrock:Invoke*`. Không suy ra là region khác dùng được; chưa thử.
- **Không xếp hạng model.** Đây là một phép thử minh họa với 8 câu hỏi và 40 sản phẩm, không phải benchmark. Nêu cả trường hợp Titan xếp sai. Độ trễ là số đo từ máy khách, không phải tốc độ của model hay độ trễ khi chạy thật trên AWS.
- **Đăng Builder Center trước.** Bài này là nội dung gốc trên Builder Center: bản Builder Center không đặt Canonical URL; bản DEV.to đặt `canonical_url` về bản Builder Center; Viblo và X link về Builder Center. Đây là lần đầu đảo thứ tự so với các phần 1–8 (DEV.to trước), theo ý anh Đức ngày 2026-12-25.
- **Ảnh:** chỉ dùng ảnh đã che email, số tài khoản AWS, ARN có số tài khoản, access code, URL đăng nhập OAuth, và mọi khung credential. Ảnh gốc ở `raw-shots/` (gitignore) không bao giờ đưa vào bài.
- **Hình chính:** bảng thứ hạng hai model cho 8 câu hỏi, dạng ảnh terminal; một sơ đồ mermaid mô hình lai.
- **Code** thêm vào lab 04 của `vovanduc/aws-emulator-labs`, không mở lab mới.

## Cổng phải qua trước khi đăng
1. **Điều khoản:** đọc AWS Event Terms and Conditions (link trên trang "Review and join" của Workshop Studio) và trang FAQ sandbox. Nếu điều khoản không cho dùng tài khoản workshop ngoài nội dung workshop, bài đổi cách trình bày (chỉ kể việc đã làm, không hướng dẫn người đọc làm theo) hoặc dừng và hỏi anh Đức. Quyền IAM cho phép không có nghĩa là điều khoản cho phép.
2. **Đo lại sạch** (plan Task 1), trước khi sandbox hết hạn khoảng 22:55 ngày 2026-12-25.
3. **Soát độc lập** bằng model khác họ, như các phần trước.
4. **Anh Đức duyệt preview.**

## Phương án đã cân nhắc
- **Bài gộp ba ý** (sandbox, quyền IAM, so sánh embedding) với tiêu đề cũ: bỏ, cả hai model đều nói bài sẽ loãng.
- **AWS Quick và AWS MCP Server làm trọng tâm:** để sang một bài riêng. Bằng chứng đã có trong log (connector, 11 công cụ, hai câu hỏi trong chat).
- **Deploy cả lab 04 lên tài khoản sandbox:** không làm được, role bị từ chối `lambda:ListFunctions` và không có quyền tạo Lambda hay API Gateway.

## Không làm
- Không viết về AWS Quick, AWS MCP Server, danh sách công cụ, câu trả lời về region Singapore hay lời chào của Nova Micro trong bài này.
- Không đưa hành vi "Smart approvals approved this" thành phát hiện bảo mật. Nếu nhắc tới AWS Quick ở đâu đó, chỉ ghi điều đã quan sát: script chỉ đọc được tự duyệt dù connector đặt "Always ask".
- Không nêu giá Bedrock nếu chưa dẫn trang giá chính thức có ngày đọc.
- Không hứa bài sau trong thân bài.

## Để người làm plan quyết
Thứ tự task, cách che thông tin trong ảnh, định dạng ảnh bảng thứ hạng, câu chữ cụ thể của mục README lab 04.
