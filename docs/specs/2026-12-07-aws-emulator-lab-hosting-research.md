# Nghiên cứu: host AWS Emulator để người đọc thực hành lab

**Ngày:** 2026-12-07 · **Feature:** F004 (chuỗi bài, phần AWS) · **Trạng thái:** nghiên cứu, chờ anh Đức duyệt hướng. Đây chưa phải spec đã duyệt.

## Kết luận

Không nên dựng một emulator chung trên một VM public cho mọi người dùng. Với tháng 12, đề xuất là mỗi bài lab kèm một **devcontainer** và nút **"Open in GitHub Codespaces"**. Người đọc bấm nút thì GitHub cấp cho họ một VM Linux riêng, có VS Code trên trình duyệt, emulator, AWS CLI và boto3. Họ thao tác thật trên máy đó, và giờ dùng tính vào hạn mức miễn phí của chính họ. Nền tảng lab riêng (mỗi học viên một VM dùng một lần, có đăng nhập) để sau khi nộp đơn AWS Community Builders.

Ba mô hình phản biện (Fable, Grok, Codex) đọc cùng một bản dữ kiện và đều chọn hướng này một cách độc lập.

## Câu hỏi

Anh Đức muốn dựng emulator trên một VM "xem như một dịch vụ AWS chạy thật". Mục tiêu là để người đọc kết nối và thao tác thật trên lab, thay vì chạy trên localhost của chính họ.

## Ràng buộc từ tài liệu chính thức

Trích từ https://docs.aws.amazon.com/emulator/latest/userguide/ (đọc ngày 2026-12-07):

- [Q1] security: *"Keep the emulator private. Run it on your own machine, and don't run it on a machine that other people can sign in to… Don't open the emulator's ports to the internet."*
- [Q2] security: *"Ports for resources with their own endpoint don't check request signatures."*
- [Q3] security: *"When the emulator runs code for you, such as function code, it doesn't isolate that code from your machine. The code runs with your user's permissions and can read and change your files."*
- [Q4] security: *"The emulator never denies a request signed with its own key."*
- [Q5] cli-reference: *"Each emulator acts as one AWS account, `000000000000`."*
- [Q6] what-is-service: *"We haven't tested the emulator for long-running use or load testing."*
- [Q7] cli-reference: *"It keeps all state in memory. To start with empty state, restart the emulator."*

## Phát hiện khi chạy thử

Chi tiết và script: [evidence/aws-emulator/2026-12-07-chay-thu-toan-bo.md](../../evidence/aws-emulator/2026-12-07-chay-thu-toan-bo.md).

- [F1] Chứng chỉ TLS chỉ cấp cho `localhost`, `127.0.0.1` và `::1`, và sinh mới mỗi lần khởi động.
- [F2] URL của Lambda Function URL, API Gateway, CloudFront và RDS luôn là `127.0.0.1:<cổng ngẫu nhiên>`, kể cả khi client gọi emulator bằng tên miền qua proxy. Emulator không có tùy chọn nào để đổi tên host này.
- [F3] Reverse proxy (Caddy) giữ nguyên Host header thì SigV4 vẫn hợp lệ: STS, S3 và presigned URL qua tên miền đều đạt.
- [F4] RAM khoảng 366 MiB lúc rảnh và 1,4 GiB sau khi dùng nặng.
- [F5] Lambda chạy code handler thật, ngay trong tiến trình emulator.

Dữ kiện từ tài liệu GitHub (đọc ngày 2026-12-07):

- [G1] [Codespaces billing](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces): GitHub Free cho tài khoản cá nhân gồm 15 GB-month lưu trữ và 120 giờ compute mỗi tháng; GitHub Pro gồm 20 GB-month và 180 giờ. Phần dùng được tính cho *"the account that owns the codespace"*.
- [G2] [Troubleshooting included usage](https://docs.github.com/en/codespaces/troubleshooting/troubleshooting-included-usage): compute tính bằng giờ lõi, nhân theo số lõi của máy (máy 2 lõi có hệ số 2). Vậy 120 giờ lõi tương đương khoảng 60 giờ thực trên máy 2 lõi.

## Bốn phương án

### A. Một emulator chung trên VM public (ý tưởng ban đầu)

Không làm. Mọi người dùng chung một tài khoản [Q5], và emulator không bao giờ từ chối key của nó [Q4]. Vì vậy ai cũng xem, sửa và xóa được tài nguyên và secret của người khác. Code Lambda của bất kỳ ai cũng chạy với quyền của user trên VM [Q3], nghĩa là người lạ chạy được code tùy ý trên máy của anh. Họ có thể đào coin, quét mạng, hoặc làm IP bị chặn. Phương án này còn đi ngược hướng dẫn [Q1] [Q2]. Người duyệt hồ sơ đọc bài sẽ thấy ngay mâu thuẫn đó. Ngoài ra, một lần khởi động lại sẽ xóa sạch trạng thái của mọi người [Q7], và đổi luôn key lẫn chứng chỉ [F1].

### B. Mỗi học viên một sandbox dùng một lần, trên máy chủ anh vận hành

Mỗi học viên có một VM hoặc microVM riêng, đăng nhập bằng GitHub, thao tác qua terminal hoặc VS Code trên trình duyệt. Emulator bind `127.0.0.1` bên trong sandbox, và sandbox có thời hạn sống, idle-timeout và giới hạn tài nguyên. Đây là cách Instruqt và Killercoda làm. Phương án này khớp hướng dẫn [Q1], vì emulator không bao giờ lộ ra internet. Cái giá là anh phải tự xây và vận hành một nền tảng:
- đăng nhập;
- cô lập đủ mạnh cho code không tin cậy [Q3] (container thường có thể chưa đủ, theo đánh giá của các chuyên gia, chưa kiểm chứng);
- chặn lưu lượng đi ra;
- chống lạm dụng;
- RAM 1–2 GiB cho mỗi học viên [F4].

Không làm trong tháng 12.

### C. Mỗi học viên một endpoint riêng, gọi từ CLI trên máy họ

Mỗi học viên có một container emulator riêng, sau một proxy TLS với subdomain riêng. Họ dùng AWS CLI trên laptop của mình. SigV4 đi qua proxy được [F3], nhưng mọi URL tài nguyên vẫn trỏ về `127.0.0.1` [F2]. Muốn dùng được, phải map dải cổng cho từng học viên và viết lại URL trong từng câu trả lời JSON. Các cổng tài nguyên lại không kiểm tra chữ ký [Q2], nên rủi ro chạy code tùy ý [Q3] vẫn còn trong từng container. Bỏ phương án này.

### D. Devcontainer kèm nút Codespaces (đề xuất cho tháng 12)

Mỗi repo lab có `.devcontainer/` với ba thứ:
- `devcontainer.json`;
- một script cài gói Linux của emulator đã ghim phiên bản, cùng AWS CLI và boto3;
- một script khởi động emulator bằng `--idle-timeout` và nạp sẵn biến môi trường.

README có nút "Open in GitHub Codespaces". Mỗi người đọc nhận một máy riêng, nên emulator vẫn là "của riêng một người" đúng như hướng dẫn [Q1]. Anh không phải host gì, và chi phí nằm trong hạn mức miễn phí của chính người đọc [G1]. Cùng các file đó chạy được trên máy cá nhân, bằng Docker hoặc Dev Containers.

Những giới hạn đã biết:
- **Khoảng 60 giờ thực mỗi tháng** trên máy 2 lõi, với GitHub Free [G2].
- **Kiến trúc CPU của Codespaces chưa được kiểm.** Lần chạy thử của mình dùng aarch64. Cần thử một lab trên Codespaces thật trước khi đăng bài đầu tiên.
- **Gói cài 1,2 GB.** Mỗi lần tạo codespace sẽ tải lại, trừ khi dùng prebuild (prebuild tính vào giờ compute [G1]).
- **URL tài nguyên vẫn là `127.0.0.1`** [F2]. Lab phải hướng dẫn mở các URL đó bằng `curl` ngay trong terminal của codespace.
- **Dữ liệu mất khi emulator dừng** [Q7]. Mỗi lab cần một script dựng lại tài nguyên từ đầu.

## Ý kiến phản biện (2026-12-07)

Ba mô hình nhận cùng một bản dữ kiện qua omp, gọi bằng các vai trò `@fable`, `@fast` và `@reviewer`. Mình không xác minh được mô hình nào thực sự trả lời, nếu chuỗi fallback có chuyển sang mô hình khác.

- **Fable:** tháng 12 làm D, sau này làm B, không bao giờ làm A, bỏ C. Thêm ba ý. Gọi đúng tên là "emulator miễn phí, có đối chiếu với AWS", không phải "AWS thật". Chạy lại 2–3 lab chủ lực trên AWS thật và công bố chỗ khác biệt (ví dụ TTL xóa sau 10 giây so với vài ngày trên AWS), vì đó là điểm riêng của chuỗi bài. Hạng mục AI Engineering cần inference thật, qua Bedrock thật hoặc một mô hình chạy local.
- **Grok:** tháng 12 chỉ làm D. Gắn nhãn mỗi lab là "AWS Emulator, not AWS". Không dùng thương hiệu AWS như thể đây là một region (quy định thương hiệu chưa kiểm). Ghim image x86_64.
- **Codex:** tháng 12 làm D, không xây nền tảng trước khi nộp đơn. Khi chạy trong Codespaces, tránh public các cổng được forward. Ghi rõ những chỗ khác AWS: TTL xóa nhanh, EC2 là mô phỏng, ECS chưa kiểm container chạy thật, Bedrock không có mô hình. Trước khi mở rộng, xem Instruqt và Killercoda thay vì tự xây lại.

Các ý mà cả ba đánh dấu là chưa kiểm chứng: quy định thương hiệu AWS, quyền phân phối lại gói cài (mã nguồn là CC0, thư mục `vendor/` là Apache 2.0), và mức độ cô lập của container trước code không tin cậy.

## Cần anh quyết

1. Đồng ý hướng D cho tháng 12, và để B lại sau khi nộp đơn?
2. Lab đặt ở đâu: trong repo `stage-drop`, hay một repo lab riêng gồm nhiều bài?
3. Hạng mục AI Engineering cần ít nhất một bài có inference thật (Bedrock thật hoặc mô hình chạy local). Anh muốn làm bằng cách nào?

## Việc kế nếu anh duyệt D

Dựng một devcontainer mẫu, rồi chạy thử một lab trên Codespaces thật để kiểm ba điều: kiến trúc CPU, thời gian khởi tạo, và RAM. Sau đó lên plan chuỗi bài tháng 12 ở `docs/plans/`.
