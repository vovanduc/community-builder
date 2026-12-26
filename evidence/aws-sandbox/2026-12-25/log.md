# Nhật ký: sandbox AWS miễn phí từ Builder Center Workshops (2026-12-25)

Mục đích: lấy bằng chứng cho bài "8 giờ AWS thật, không cần thẻ" (anh Đức duyệt hướng bài ngày 2026-12-25). Giờ là giờ Việt Nam (UTC+7). Số tài khoản AWS được che thành `<acct>`. Credential tạm chỉ nằm trong `/tmp`, không có trong repo hay trong ảnh. Ảnh gốc ở `raw-shots/` (gitignore, vì ảnh có email); bản đã che sẽ đưa vào bài sau.

## Dòng thời gian
| Giờ | Việc | Kết quả |
|---|---|---|
| trước 14:55 | Anh Đức bấm "Request free sandbox environment" ở workshop "AWS Quick for Energy & Utilities" | Builder Center hiện "Time remaining: 7 hours, 48 minutes" lúc anh nhắn |
| 14:55 | Trang sự kiện ghi Start time | `12/25/2026 02:55 PM`, Duration 8 hours, Accessible Regions `us-east-1` |
| trước 15:24 | Anh Đức tick Terms and Conditions, bấm "Join event" | Trang Event dashboard lúc 15:24: "Event ends in 7 hours 33 minutes"; khung "AWS account access" có "Open AWS console (us-east-1)" và "Get AWS CLI credentials" (ảnh `01-event-dashboard.png`) |
| ~15:25 | Lấy credential CLI | Khóa tạm loại `ASIA…` (STS), region `us-east-1` |
| ~15:25 | `aws sts get-caller-identity` | `arn:aws:sts::<acct>:assumed-role/WSParticipantRole/Participant` |
| 15:27–15:28 | Mở AWS Console từ trang sự kiện, gõ "Quick" vào ô tìm kiếm | Console Home `us-east-1`; mục "AWS Quick" dẫn tới `quicksight.aws.amazon.com`, tài khoản Quick có sẵn tên `QuickSight-Workshop-<acct>-us-east-1-…` (ảnh 02–05) |
| 15:29–15:33 | Tạo connector AWS MCP Server trong AWS Quick | Xem mục dưới (ảnh 06–21) |
| 15:33–15:37 | Hai câu hỏi trong chat Quick | Xem mục dưới (ảnh 22–26) |
| 15:52–15:56 | Phần 4 chạy lại với embedding Titan v2 thật | Xem mục so sánh (`bge-vs-titan-run1.txt`, `bge-vs-titan-run2.txt`) |
| 16:36–16:38 | Đo lại sạch theo plan Task 1, chụp đồng hồ hết hạn | `bge-vs-titan-run3.txt`, `run4.txt`; lúc 16:37:51 trang ghi "Event ends in 6 hours 18 minutes" (ảnh `27-event-dashboard-expiry.png`), tức hết hạn khoảng 22:55 = 14:55 + 8 giờ |

## Quyền của role trong sandbox (lệnh chỉ đọc, `probe-readonly.txt`)
Role `WSParticipantRole` có 3 policy: `IAMReadOnlyAccess` (AWS quản lý), `ws-default-policy` và `iam_policy-0` (policy riêng của workshop; nội dung đã che số tài khoản ở `policy-ws-default.json`, `policy-workshop.json`).

- Bị từ chối với lý do "because no identity-based policy allows": `lambda:ListFunctions`, `dynamodb:ListTables`, `sqs:ListQueues`, `states:ListStateMachines`, `apigateway` (HTTP API), `cloudformation:ListStacks`, `ec2:DescribeVpcs`, `events:ListRules`, cả ở `us-east-1` lẫn `us-west-2`.
- Được phép: `s3:ListAllMyBuckets` (0 bucket), `iam:ListRoles` (18 role, gồm `WSParticipantRole`, `WSOpsRole`, `WSReaperRole`, `WSRestrictedActionsRole`, `WSLambdaCurtailerRole`).
- `iam_policy-0` chỉ mở những gì workshop cần: QuickSight (đọc mọi thứ, tạo hoặc sửa tài nguyên tên `workshop*`), DynamoDB và S3 trên tài nguyên tên `Workshop*`/`workshop*`, Secrets Manager `workshop/*`, Cognito, CloudWatch Logs, `signin:AuthorizeOAuth2Access` và `signin:CreateOAuth2Token` (để đăng nhập AWS MCP Server), và `bedrock:InvokeModel`, `bedrock:InvokeModelWithResponseStream` trên mọi foundation model và inference profile.
- `ws-default-policy` có câu `DenyAllOutsideAllowedRegions`: Deny khi `aws:RequestedRegion` khác `us-east-1`, với `NotAction` gồm 49 action được loại trừ (IAM, STS, S3, CloudFront, Route 53… và cả `bedrock:Invoke*`). Câu này không chặn các action được loại trừ ở region khác; nó cũng không tự cấp quyền, quyền vẫn phải đến từ câu Allow. Chưa thử gọi Bedrock ở region khác. (Sửa sau góp ý của GPT-6.1 Sol và Fable, 2026-12-25; bản trước ghi sai là "ngoài `us-east-1`, mọi lệnh khác bị chặn".)
- Các dòng "bị từ chối" ở trên là kết quả của đúng operation đã gọi, không chứng minh mọi operation của dịch vụ đó đều bị chặn.

## Bedrock chạy thật (~15:26, từ máy local bằng credential sandbox)
- `bedrock-runtime invoke-model`, model `amazon.titan-embed-text-v2:0`, input "insulated water bottle", `dimensions: 256`: trả vector 256 chiều, `inputTextTokenCount` 5. Đây là model mà phần 4 của series nhận lỗi 424 trên emulator.
- `bedrock-runtime converse`, model `us.amazon.nova-micro-v1:0`, `maxTokens` 10: trả "sandbox ok", 6 token vào, 3 token ra, `latencyMs` 293.
- `bedrock list-foundation-models` bị từ chối, dù policy có `bedrock:ListFoundationModels`. Lý do: action này không nhận resource nên phải cấp trên `"*"`, còn policy chỉ cấp trên ARN `foundation-model/*` và `inference-profile/*`. Đã đối chiếu Service Authorization Reference ngày 2026-12-25 ([terms.md](terms.md), N5).

## Connector AWS MCP Server trong AWS Quick (15:29–15:33)
Làm theo module "Connecting to the AWS MCP Server" của workshop.
1. Customize → Connectors → Create → hộp "Create cloud connector" → tìm "MCP" → "Model Context Protocol" (ảnh 07–11). Lần đầu bấm theo toạ độ trúng nhầm thẻ "HG Insights Agent"; đã bấm Cancel, không tạo gì (ảnh 08).
2. Name `AWS MCP Server`, endpoint `https://aws-mcp.us-east-1.api.aws/mcp`, Connection type và Auth connection type để "Public network" (ảnh 12). Auth configuration để "Default OAuth app" (ảnh 13).
3. Bấm "Sign in": cửa sổ AWS Sign-in "Connect MCP Client to AWS MCP Server", redirect về `https://us-east-1.quicksight.aws.amazon.com/sn/oauthcallback`, mục "Authorize using an active session" có phiên `WSParticipantRole/Participant` của sandbox (ảnh 15). Chọn phiên đó, cửa sổ tự đóng, Quick báo "AWS MCP Server connected" (ảnh 16). Danh sách connector phía sau có lúc hiện "Couldn't load your connections".
4. Tools & permissions: **7/7 read tools, 4/4 write tools**, trong khi trang workshop ghi 6/6 và 2/2 (ảnh 17–19).
   - Đọc: `aws___get_regional_availability`, `aws___retrieve_skill`, `aws___visualize`, `aws___search_documentation`, `aws___read_documentation`, `aws___list_regions`, `aws___get_tasks`.
   - Ghi: `aws___get_presigned_url`, `aws___run_script` (Python với boto3 trong môi trường cô lập, "No network"), `aws___report_feedback`, `aws___visualize_render`.
5. Bấm Continue rồi Done: "Created AWS MCP Server", trạng thái "Connected and ready to use with your agents", mặc định "Always ask" cho cả hai nhóm (ảnh 21).

## Phần 4 với embedding thật: BGE local và Titan v2 trong sandbox (15:52–15:56)
Script `aws-emulator-labs/04-semantic-search/bedrock_compare.py`. Emulator 1.0.1344 chạy ở port 9341, lab 04 deploy bằng `./deploy.sh` như cũ (BGE small 384 chiều, index `products`). Script tạo thêm index `products-titan` (1024 chiều, cosine) trên S3 Vectors của emulator, gọi `amazon.titan-embed-text-v2:0` thật ở `us-east-1` bằng credential sandbox (truyền qua biến `SANDBOX_*`, endpoint và CA bundle ghi rõ để không đi qua cấu hình emulator), rồi hỏi cả hai index bằng `QueryVectors` trực tiếp. Lambda của lab không dùng ở đây, vì sandbox không cho Lambda.

8 câu hỏi và đáp án mong đợi được viết trong script trước lần chạy đầu: 3 câu của test phần 4, cộng 5 câu mới.

Số dưới đây lấy từ lần đo lại sạch (lần 3 trên emulator mới, lần 4 chạy lại trên cùng emulator khi index `products-titan` đã có). Lần 1–2 dùng `sorted(...)[n // 2]` thay cho trung vị (giá trị thứ 5 trong 8), nên chỉ giữ làm tham khảo.

| Đo | BGE small (local CPU) | Titan v2 (Bedrock thật) |
|---|---|---|
| Sản phẩm mong đợi nằm trong top 3 | 8/8 (cả 4 lần) | 8/8 (cả 4 lần) |
| Sản phẩm mong đợi đứng thứ nhất | 6/8 (cả 4 lần) | 7/8 (cả 4 lần) |
| Embedding một câu hỏi, trung vị (min–max) | 16 ms (4–23) lần 3; 15 ms (4–23) lần 4 | 362 ms (357–388) lần 3; 365 ms (361–373) lần 4; đo từ máy ở Việt Nam tới `us-east-1`, gồm cả đường mạng |
| Embedding 40 sản phẩm | 117 ms lúc deploy (lần 3) | 16.198 ms lần 3, 15.841 ms lần 4 (một `InvokeModel` mỗi sản phẩm, gọi tuần tự) |
| Token | không tính | 876 cho danh mục, 953 tổng cả 8 câu hỏi |

Thông tin tái lập in ở đầu `run3`/`run4`: emulator 1.0.1344 (`docker exec aws-emulator-9341 aws-emulator --version`, health trả `ok`), lab commit `f8b2ef4`, sha256 của `catalog.json` bắt đầu bằng `53991054c7ff6488`, BGE `Qdrant/bge-small-en-v1.5-onnx-Q@aa8f8b06`, Titan `dimensions` 1024 và `normalize` true, endpoint Bedrock `https://bedrock-runtime.us-east-1.amazonaws.com`, endpoint S3 Vectors `https://127.0.0.1:9341`.

Một lời gọi Titan mẫu (câu "shoes for muddy forest paths"): request `{"inputText": "shoes for muddy forest paths", "dimensions": 1024, "normalize": true}`; response có các khóa `embedding`, `embeddingsByType`, `inputTextTokenCount`; 7 token; vector dài 1024; 5 số đầu `-0.07627, -0.03111, -0.03561, 0.05416, 0.01815` (giống nhau ở lần 3 và 4).

Kiểm thêm:
- Thứ hạng top 3 của lần 3 trùng lần 1; lần 3 và lần 4 trùng nhau cả khoảng cách.
- Credential sai: script in "Bedrock: UnrecognizedClientException. The temporary credentials expired or are wrong; get new ones…" và thoát mã 1, không so tiếp.

- Chỗ khác nhau: "shoes for muddy forest paths": BGE xếp `trail-runners` trước `hiking-boots`, Titan xếp `hiking-boots` thứ nhất. "sleep warm under the stars in the mountains": BGE xếp `throw-blanket` trước `sleeping-bag`, Titan xếp `sleeping-bag` thứ nhất. "light to see the trail at night": BGE xếp `headlamp` thứ nhất, Titan xếp `trail-runners` trước `headlamp`.
- Khoảng cách cosine của hai model không so với nhau được (BGE 0,28–0,44; Titan 0,56–0,88); chỉ so thứ hạng.
- Hai lần chạy cho cùng top 3 và cùng khoảng cách tới 3 chữ số thập phân.

## Hai câu hỏi trong chat Quick (15:33–15:37)
- Câu 1 (ảnh 22–23): "Using the AWS MCP Server, check whether Amazon Bedrock, AWS Lambda and Amazon S3 Vectors are available in ap-southeast-1 (Singapore)…". Quick "Loaded 1 skill, used 3 tools" (3 lần `aws___get_regional_availability`), không hỏi duyệt. Kết quả: cả ba có ở `ap-southeast-1`; S3 Vectors không có trong danh sách dịch vụ nên Quick kiểm theo operation ("All 24 of its operations are available").
- Câu 2 (ảnh 24–26, script ở `quick-q2-run-script.txt`): yêu cầu kiểm chỉ đọc policy của `WSParticipantRole`, `lambda list_functions` và `bedrock list_foundation_models`. Quick "Used 2 tools": lần `aws___run_script` đầu lỗi `NameError: name 'boto3' is not defined`, lần hai chạy được. Trên lần hai có dòng **"Smart approvals approved this"**: chế độ "Smart" của Quick tự duyệt script, nên không có bước hỏi người dùng dù connector để "Always ask". Kết quả khớp lệnh CLI ở trên: IAM đọc được (3 policy), Lambda và Bedrock list bị `AccessDeniedException` "because no identity-based policy allows".

## Soát độc lập bản nháp (2026-12-26)
Reviewer GPT-6.3 Astra đối chiếu hai bản nháp, README lab 04 và ba hình với bằng chứng trong thư mục này. Số đo và giải thích IAM khớp. Các điểm đã sửa ở cả bản EN và VI:
- Câu "truy vấn vẫn ở emulator" sai: tên, mô tả sản phẩm và nội dung câu hỏi được gửi tới Bedrock dạng văn bản.
- Request không phải bản y hệt phần 4 (phần 4 dùng 256 chiều và văn bản khác), chỉ cùng cấu trúc.
- Thêm ngày đọc FAQ, định danh bản ONNX của BGE và sha256 của catalog.
- "Workshop khác sẽ có bộ quyền khác" đổi thành "có thể". Nhánh key hết hạn ghi rõ là mới thử với key sai.

Bài không dùng ảnh Workshop Studio (theo ràng buộc trong [terms.md](terms.md)), chỉ dùng hình terminal dựng từ `bge-vs-titan-run3.txt` và hai sơ đồ. Tên workshop được nêu một lần, vì quyền của role phụ thuộc vào workshop.
