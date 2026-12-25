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

## Quyền của role trong sandbox (lệnh chỉ đọc, `probe-readonly.txt`)
Role `WSParticipantRole` có 3 policy: `IAMReadOnlyAccess` (AWS quản lý), `ws-default-policy` và `iam_policy-0` (policy riêng của workshop; nội dung đã che số tài khoản ở `policy-ws-default.json`, `policy-workshop.json`).

- Bị từ chối với lý do "because no identity-based policy allows": `lambda:ListFunctions`, `dynamodb:ListTables`, `sqs:ListQueues`, `states:ListStateMachines`, `apigateway` (HTTP API), `cloudformation:ListStacks`, `ec2:DescribeVpcs`, `events:ListRules`, cả ở `us-east-1` lẫn `us-west-2`.
- Được phép: `s3:ListAllMyBuckets` (0 bucket), `iam:ListRoles` (18 role, gồm `WSParticipantRole`, `WSOpsRole`, `WSReaperRole`, `WSRestrictedActionsRole`, `WSLambdaCurtailerRole`).
- `iam_policy-0` chỉ mở những gì workshop cần: QuickSight (đọc mọi thứ, tạo hoặc sửa tài nguyên tên `workshop*`), DynamoDB và S3 trên tài nguyên tên `Workshop*`/`workshop*`, Secrets Manager `workshop/*`, Cognito, CloudWatch Logs, `signin:AuthorizeOAuth2Access` và `signin:CreateOAuth2Token` (để đăng nhập AWS MCP Server), và `bedrock:InvokeModel`, `bedrock:InvokeModelWithResponseStream` trên mọi foundation model và inference profile.
- `ws-default-policy` có câu `DenyAllOutsideAllowedRegions` (Deny với `NotAction` là danh sách dịch vụ toàn cầu như IAM, STS, S3, CloudFront, Route 53): ngoài `us-east-1`, mọi lệnh khác bị chặn.

## Bedrock chạy thật (~15:26, từ máy local bằng credential sandbox)
- `bedrock-runtime invoke-model`, model `amazon.titan-embed-text-v2:0`, input "insulated water bottle", `dimensions: 256`: trả vector 256 chiều, `inputTextTokenCount` 5. Đây là model mà phần 4 của series nhận lỗi 424 trên emulator.
- `bedrock-runtime converse`, model `us.amazon.nova-micro-v1:0`, `maxTokens` 10: trả "sandbox ok", 6 token vào, 3 token ra, `latencyMs` 293.
- `bedrock list-foundation-models` bị từ chối, dù policy có `bedrock:ListFoundationModels`. Lý do: policy chỉ cho phép trên ARN `foundation-model/*`, còn lệnh liệt kê cần `Resource: "*"` (suy luận từ policy, chưa kiểm thêm).

## Connector AWS MCP Server trong AWS Quick (15:29–15:33)
Làm theo module "Connecting to the AWS MCP Server" của workshop.
1. Customize → Connectors → Create → hộp "Create cloud connector" → tìm "MCP" → "Model Context Protocol" (ảnh 07–11). Lần đầu bấm theo toạ độ trúng nhầm thẻ "HG Insights Agent"; đã bấm Cancel, không tạo gì (ảnh 08).
2. Name `AWS MCP Server`, endpoint `https://aws-mcp.us-east-1.api.aws/mcp`, Connection type và Auth connection type để "Public network" (ảnh 12). Auth configuration để "Default OAuth app" (ảnh 13).
3. Bấm "Sign in": cửa sổ AWS Sign-in "Connect MCP Client to AWS MCP Server", redirect về `https://us-east-1.quicksight.aws.amazon.com/sn/oauthcallback`, mục "Authorize using an active session" có phiên `WSParticipantRole/Participant` của sandbox (ảnh 15). Chọn phiên đó, cửa sổ tự đóng, Quick báo "AWS MCP Server connected" (ảnh 16). Danh sách connector phía sau có lúc hiện "Couldn't load your connections".
4. Tools & permissions: **7/7 read tools, 4/4 write tools**, trong khi trang workshop ghi 6/6 và 2/2 (ảnh 17–19).
   - Đọc: `aws___get_regional_availability`, `aws___retrieve_skill`, `aws___visualize`, `aws___search_documentation`, `aws___read_documentation`, `aws___list_regions`, `aws___get_tasks`.
   - Ghi: `aws___get_presigned_url`, `aws___run_script` (Python với boto3 trong môi trường cô lập, "No network"), `aws___report_feedback`, `aws___visualize_render`.
5. Bấm Continue rồi Done: "Created AWS MCP Server", trạng thái "Connected and ready to use with your agents", mặc định "Always ask" cho cả hai nhóm (ảnh 21).

## Hai câu hỏi trong chat Quick (15:33–15:37)
- Câu 1 (ảnh 22–23): "Using the AWS MCP Server, check whether Amazon Bedrock, AWS Lambda and Amazon S3 Vectors are available in ap-southeast-1 (Singapore)…". Quick "Loaded 1 skill, used 3 tools" (3 lần `aws___get_regional_availability`), không hỏi duyệt. Kết quả: cả ba có ở `ap-southeast-1`; S3 Vectors không có trong danh sách dịch vụ nên Quick kiểm theo operation ("All 24 of its operations are available").
- Câu 2 (ảnh 24–26, script ở `quick-q2-run-script.txt`): yêu cầu kiểm chỉ đọc policy của `WSParticipantRole`, `lambda list_functions` và `bedrock list_foundation_models`. Quick "Used 2 tools": lần `aws___run_script` đầu lỗi `NameError: name 'boto3' is not defined`, lần hai chạy được. Trên lần hai có dòng **"Smart approvals approved this"**: chế độ "Smart" của Quick tự duyệt script, nên không có bước hỏi người dùng dù connector để "Always ask". Kết quả khớp lệnh CLI ở trên: IAM đọc được (3 policy), Lambda và Bedrock list bị `AccessDeniedException` "because no identity-based policy allows".
