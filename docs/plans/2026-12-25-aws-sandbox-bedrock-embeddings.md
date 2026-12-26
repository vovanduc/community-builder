# Bài sandbox: embedding Bedrock thật trong sandbox AWS miễn phí — plan

> **Cho agent thi công:** Task 1 phải xong trước khi sandbox hết hạn (khoảng 22:55 ngày 2026-12-25, giờ Việt Nam); các task khác làm sau cũng được. Đánh dấu `- [ ]` khi xong. Worker **không commit**; điều phối viên commit và push.

**Mục tiêu:** một bài EN + VI, đăng Builder Center trước, kể việc dùng sandbox workshop miễn phí để lấy embedding Titan v2 thật cho đúng bước phần 4 không làm được trên emulator, với mọi con số lấy từ lần đo lại sạch.
**Kiến trúc của phép thử:** máy local chạy emulator (S3 Vectors, hai index `products` 384 chiều và `products-titan` 1024 chiều); embedding BGE chạy local; embedding Titan gọi `bedrock-runtime` thật ở `us-east-1` bằng credential tạm của sandbox.
**Spec:** [docs/specs/2026-12-25-aws-sandbox-bedrock-embeddings-design.md](../specs/2026-12-25-aws-sandbox-bedrock-embeddings-design.md). Bằng chứng đã có: [evidence/aws-sandbox/2026-12-25/log.md](../../evidence/aws-sandbox/2026-12-25/log.md). Góp ý: [reviews/](../../evidence/aws-sandbox/2026-12-25/reviews/). Quy trình: [article-pipeline](../../knowledge/runbooks/article-pipeline.md).

## Ràng buộc chung
- Repo lab: `~/Code/aws-emulator-labs`, nhánh `main`, thư mục `04-semantic-search/`. Emulator: `emulator/start.sh 9341`, `source emulator/env.sh 9341`, rồi `./deploy.sh` như lab 04 hiện có.
- Credential sandbox chỉ nằm trong `/tmp/bc/.sandbox.env` (quyền 600), truyền vào script qua biến `SANDBOX_AWS_*`. Không in, không ghi vào log, không chụp. Hết hạn thì lấy lại ở trang Event dashboard → "Get AWS CLI credentials".
- Mọi file đưa vào repo phải qua lệnh quét `grep -E '[0-9]{12}|ASIA[A-Z0-9]{12}|<email>'` sạch, và `./init.sh` xanh.
- Bài không nhắc tên công cụ AI, "worker", "coordinator" hay cổng riêng. Giọng văn theo [ai-voice](../../knowledge/gotchas/ai-voice.md).
- Câu chữ về quyền: theo operation đã gọi. Câu chữ về mô hình: "embedding đi tới AWS, phần còn lại ở emulator".

## Review Focus
1. Credential sandbox hết hạn giữa lần chạy: script phải dừng với thông báo rõ (`ExpiredTokenException`), không ghi một nửa index rồi so tiếp.
2. Biến môi trường của emulator (`AWS_ENDPOINT_URL`, `AWS_CA_BUNDLE`) không được rò sang client Bedrock: client Bedrock phải có endpoint và CA bundle ghi rõ. Kiểm bằng một lần chạy có in hostname của endpoint Bedrock (không in key).
3. Index `products-titan` đã có từ lần chạy trước: chạy lại không được tạo trùng hay báo lỗi; vector ghi đè theo khóa.
4. Ảnh đưa vào bài còn sót số tài khoản trong ARN hoặc tên tài khoản Quick (`QuickSight-Workshop-<acct>-…`).
5. Trung vị với số câu hỏi chẵn phải là trung bình hai giá trị giữa.

---

### Task 1: Đo lại sạch trước khi sandbox hết hạn (gấp)
**Files:** sửa `aws-emulator-labs/04-semantic-search/bedrock_compare.py`; log vào `~/Code/community-builder/evidence/aws-sandbox/2026-12-25/bge-vs-titan-run3.txt` (và `run4.txt`).
- [x] Đổi phép tính độ trễ sang `statistics.median`. In thêm độ trễ của từng câu hỏi cho cả hai model, giá trị nhỏ nhất và lớn nhất.
- [x] In đầu ra: phiên bản emulator (`/__admin/health` hoặc ghi tay từ image), commit của repo lab (`git rev-parse --short HEAD`), sha256 của `catalog.json`, model id và tham số Titan (`dimensions` 1024, `normalize` true), hostname endpoint Bedrock (Review Focus 2).
- [x] Bắt `ExpiredTokenException` / `UnrecognizedClientException` từ Bedrock: in một dòng hướng dẫn lấy lại credential rồi thoát mã khác 0 (Review Focus 1).
- [x] Lưu một request và response Titan hoàn chỉnh cho một câu hỏi (body gửi đi, `inputTextTokenCount`, độ dài vector, 5 số đầu), không có header ký.
- [x] Chạy 2 lần trên emulator mới, lưu `run3`, `run4`. Kiểm hai lần cho cùng thứ hạng.
- [x] Chụp Event dashboard (dòng "Event ends in…") vào `raw-shots/`, ghi giờ hết hạn chính xác vào `log.md`.
- [x] Cập nhật bảng số liệu trong `log.md` bằng số của `run3`/`run4`, bỏ chú thích "chưa phải trung vị chuẩn".

### Task 2: Điều khoản và nguồn gốc (cổng 1 của spec)
**Files:** tạo `evidence/aws-sandbox/2026-12-25/terms.md`.
- [x] Đọc AWS Event Terms and Conditions (link trên trang "Review and join" của Workshop Studio) và trang https://builder.aws.com/faq#workshops. Chép nguyên văn các câu về: mục đích sử dụng tài khoản sự kiện, chi phí, xóa tài nguyên, giới hạn mỗi tuần, "no credit card". Ghi URL và ngày đọc.
- [x] **Kết luận: (a)**, có ràng buộc ghi ở [terms.md](../../evidence/aws-sandbox/2026-12-25/terms.md); còn phải so link trên trang "Review and join", vì trang đó cần đăng nhập. Đề bài gốc: kết luận một trong hai: (a) điều khoản không cấm dùng tài khoản cho thí nghiệm ngoài nội dung workshop → bài được hướng dẫn người đọc làm theo; (b) có giới hạn → bài chỉ kể việc đã làm, kèm lưu ý, và báo anh Đức trước khi viết tiếp.
- [x] Đối chiếu `bedrock:ListFoundationModels` trên trang Service Authorization Reference của Bedrock: action này nhận resource gì. Ghi kết quả vào `terms.md`; nếu không xác định được, bài giữ câu "có thể do…".

### Task 3: README lab 04
**Files:** sửa `aws-emulator-labs/04-semantic-search/README.md`.
- [x] Thêm mục "Real Titan embeddings (optional)": cần tài khoản AWS cho phép `bedrock:InvokeModel` ở `us-east-1`; cách truyền credential qua `SANDBOX_*`; mô hình lai (embedding tới AWS, vector ở emulator); bảng kết quả lấy từ `run3`; ghi chú độ trễ đo từ máy khách.
- [x] Thêm dòng `bedrock_compare.py` vào bảng file của README.

### Task 4: Ảnh và sơ đồ
**Files:** tạo `content/x/2026-12-25-aws-sandbox/` (ảnh đã che), `docs/diagrams/` của lab (PNG sơ đồ).
- [x] Chọn tối đa 4 ảnh từ `raw-shots/`: trang Event dashboard (8 giờ, `us-east-1`, khung "AWS account access"), một ảnh lỗi AccessDenied hoặc bảng quyền (dùng ảnh terminal tự dựng thay vì ảnh Console nếu dễ che hơn). Che bằng `ffmpeg drawbox`; xem lại từng ảnh bằng mắt (Review Focus 4).
- [x] Ảnh bảng thứ hạng 8 câu hỏi dựng từ `run3` (terminal hoặc HTML chụp lại).
- [x] Sơ đồ mermaid mô hình lai, render PNG cho Viblo và Builder Center như các phần trước (trong nhãn mermaid, `#` mở mã ký tự: viết `#35;`, xem [knowledge/log.md](../../knowledge/log.md) mục 2026-12-24).

### Task 5: Nháp EN + VI
**Files:** tạo `content/drafts/2026-12-25-aws-sandbox-bedrock-en.md`, `content/drafts/2026-12-25-aws-sandbox-bedrock-vi.md`.
- [x] Theo dàn bài 6 mục của spec. Tiêu đề chọn từ hai phương án trong spec. Đoạn mở dẫn câu lỗi 424 của phần 4 và link phần 4 (DEV.to và Builder Center).
- [x] Số liệu chỉ lấy từ `run3`/`run4`, `probe-readonly.txt`, hai file policy và `terms.md`. Mỗi câu về quyền nêu đúng operation. Nêu trường hợp Titan xếp sai. Một câu nói rõ đây không phải benchmark.
- [x] Không nhắc AWS Quick / MCP. Không nêu giá. Không hứa bài sau.
- [x] `python3 checks/ai_tells.py <EN>` sạch; VI qua `vi_scan.py` như phần 8.
- [x] Cuối nháp có khối "Nguồn số liệu" liệt kê file bằng chứng và URL docs.

### Task 6: Soát độc lập
- [x] Reviewer khác họ (GPT-6.1 Sol) đối chiếu từng con số và từng câu về quyền với file bằng chứng, kiểm link HTTP 200, kiểm ảnh không lộ thông tin. Sửa theo góp ý; ghi những điểm đã sửa vào `log.md`.

### Task 7: Đăng (sau khi anh Đức duyệt preview)
- [x] Builder Center trước: không đặt Canonical URL; tag gợi ý `amazon-bedrock`, `amazon-s3-vectors`, `vector-search`, `generative-ai`, `python`; series riêng hoặc không series (chốt khi đăng); ảnh qua "Insert image"; mục "This post on other sites" thêm sau khi các bản khác lên.
- [x] DEV.to: `canonical_url` = URL Builder Center. Viblo: link về Builder Center. X: gói theo [x-publish](../../knowledge/runbooks/x-publish.md).
- [x] Ghi URL vào `evidence/blog/`, `evidence/index.md`, `content/index.md`, `progress.md`; `./init.sh`; commit, push.

## Báo cáo của worker
Kết quả trước; lệnh đã chạy kèm output; câu nào chưa kiểm ghi là suy luận; quyết định điều phối viên có thể bác; không liệt kê diff từng file.
