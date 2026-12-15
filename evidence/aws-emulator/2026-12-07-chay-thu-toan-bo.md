# Chạy thử toàn bộ AWS Emulator v1.0.1111 (2026-12-07)

**Kết quả chính:** AWS Emulator v1.0.1111 trả lời cả 456 dịch vụ mà boto3 1.44.19 biết. Trong 20.572 thao tác kiểm được, 18.073 thao tác (87,9%) có code xử lý. 185 dịch vụ có đủ 100% thao tác, 332 dịch vụ đạt từ 90% trở lên. Trong 21 kịch bản đầu-cuối cho các dịch vụ dùng trong lab, 17 kịch bản đạt trọn vẹn khi cấp đúng quyền như AWS yêu cầu. ECS và EC2 chỉ đạt ở mức API. Step Functions gọi Lambda lỗi đúng như AWS sẽ lỗi. Bedrock trả về khung câu trả lời nhưng không chạy mô hình AI nào. Mọi URL tài nguyên do emulator sinh ra đều trỏ về `127.0.0.1`.

"Có code xử lý" nghĩa là emulator không trả HTTP 501 `NotImplemented`. Nó không có nghĩa là thao tác đó cư xử giống AWS. Độ khớp với AWS đo bằng bộ fidelity test của AWS. Ở bản này, 85,8% trong 53.816 bài fidelity test đạt (file `scores.json` đính kèm bản phát hành).

## Môi trường

| Mục | Giá trị |
|---|---|
| Emulator | v1.0.1111, ngày phát hành 2026-12-07, commit `7d0260587a02c6a9e6674cc59cf5a1d07cc170dc` |
| Gói cài | `aws-emulator-aarch64.rpm` (tải 219 MB, cài ra 1,2 GB trong `/opt/aws-emulator/`) |
| Máy chạy | Kiri machine `awsemu`, Fedora 42 aarch64, 2 vCPU, chạy trên macOS (Apple silicon) |
| Client | boto3/botocore 1.44.19, AWS CLI 2.34.29, Python 3.13 |
| Cờ chạy | `aws-emulator --telemetry off` (cổng mặc định `127.0.0.1:9297`, bật xác thực SigV4) |

Kiri machine là một VM Linux có systemd, tạo bằng `kiri machine create awsemu --distro fedora --systemd`. Lệnh `dnf install` lần đầu lỗi vì xung đột gói `expat` có sẵn trong image. Chạy `sudo dnf upgrade -y --refresh` trước thì cài được.

## Cách quét toàn bộ thao tác

Script [`scripts/scan.py`](2026-12-07/scripts/scan.py) gọi mọi thao tác của mọi dịch vụ boto3 một lần, với input rỗng, và tắt bước kiểm tham số phía client. Emulator trả 501 `NotImplemented` cho thao tác chưa làm và 404 `UnknownService` cho dịch vụ không có. Mọi câu trả lời khác, kể cả lỗi validation, được tính là "có code xử lý". Lượt hai, [`scripts/scan2.py`](2026-12-07/scripts/scan2.py), điền giá trị giả cho mọi tham số bắt buộc. Lượt hai dành cho 7.164 thao tác mà boto3 không dựng được URL vì thiếu tham số trong đường dẫn.

Hai lượt chạy hết 36 giây và 47 giây. Emulator chạy trong một VM dùng một lần, nên việc gọi cả thao tác ghi cũng không ảnh hưởng gì.

| Chỉ số | Giá trị |
|---|---|
| Dịch vụ trong boto3 | 456 |
| Thao tác | 20.756 |
| Thao tác kiểm được | 20.572 |
| Có code xử lý | 18.073 (87,9%) |
| Trả 501 `NotImplemented` | 2.499 ([danh sách](2026-12-07/not-implemented-ops.csv)) |
| Không kiểm được bằng cách quét này | 184 |
| Trả 200 ngay với input rỗng | 1.988 |

Bảng theo từng dịch vụ (số thao tác, tỉ lệ có code xử lý, và điểm fidelity chính thức nếu có) nằm ở [`services.csv`](2026-12-07/services.csv).

Phân bố trên 452 dịch vụ có thao tác kiểm được:

| Tỉ lệ thao tác có code xử lý | Số dịch vụ |
|---|---|
| 100% | 185 |
| từ 95% | 264 |
| từ 90% | 332 |
| từ 75% | 403 |
| từ 50% | 429 |

Ba dịch vụ có 0% thao tác được xử lý: `cloudsearchdomain`, `cloudtrail-data`, `sagemakerjobruntime`. Bốn dịch vụ không kiểm được bằng cách quét này: `codecatalyst` (cần bearer token), `cloudfront-keyvaluestore` (cần ARN hợp lệ để dựng endpoint), `importexport`, và `account-access-runtime`. S3 Control bị tách ra khỏi phép tính vì SDK luôn gắn account ID vào hostname (`000000000000.127.0.0.1`). Tài liệu của emulator cũng ghi rằng request S3 Control không tới được emulator.

## Các dịch vụ dùng cho lab

Cột "Có code xử lý" lấy từ lần quét này. Cột "Fidelity" lấy từ `scores.json` của bản v1.0.1111.

| Dịch vụ (boto3) | Có code xử lý | Fidelity |
|---|---|---|
| s3 | 115/118 (97,5%) | 89,1% |
| cloudfront | 161/167 (96,4%) | 91,8% |
| lambda | 89/90 (98,9%) | 85,3% |
| apigateway | 122/124 (98,4%) | 94,9% |
| apigatewayv2 | 100/103 (97,1%) | 91,3% |
| dynamodb | 62/62 (100%) | 94,5% |
| sqs | 23/23 (100%) | 91,6% |
| sns | 42/42 (100%) | 94,0% |
| events | 57/57 (100%) | 92,3% |
| stepfunctions | 37/37 (100%) | 92,8% |
| iam | 206/210 (98,1%) | 87,2% |
| cognito-idp | 153/153 (100%) | 90,3% |
| secretsmanager | 26/26 (100%) | 95,4% |
| cloudformation | 92/92 (100%) | 36,3% |
| ecs | 87/88 (98,9%) | 87,4% |
| ec2 | 836/862 (97,0%) | 79,7% |
| rds | 183/193 (94,8%) | 87,6% |
| bedrock | 112/133 (84,2%) | 84,7% |
| bedrock-runtime | 8/8 (100%) | 69,2% |
| bedrock-agent-runtime | 28/29 (96,6%) | 96,7% |
| bedrock-agentcore | 73/79 (92,4%) | 74,8% |
| s3vectors | 21/22 (95,5%) | 95,6% |
| opensearchserverless | 54/54 (100%) | 95,2% |
| sagemaker | 403/453 (89,0%) | 85,9% |
| textract | 38/38 (100%) | 76,4% |
| rekognition | 72/75 (96,0%) | 80,2% |
| athena | 75/76 (98,7%) | 97,0% |
| apprunner | 32/37 (86,5%) | không có fidelity test |

CloudFormation có đủ thao tác nhưng fidelity chỉ 36,3%. 2.031 bài trượt là kiểm tra schema `DescribeType`. Phần còn lại trượt chủ yếu ở các kịch bản deploy tài nguyên Lambda, EC2 và S3 qua CloudFormation.

## Kịch bản đầu-cuối

Các script: [`deep.py`](2026-12-07/scripts/deep.py), [`deep2.py`](2026-12-07/scripts/deep2.py), [`deep3_eventbridge_logs.py`](2026-12-07/scripts/deep3_eventbridge_logs.py). Kết quả thô: [`scenarios.json`](2026-12-07/scenarios.json).

| Kịch bản | Kết quả | Bằng chứng |
|---|---|---|
| IAM tạo role | đạt | trả về ARN của role |
| S3 put/get object | đạt | đọc lại đúng nội dung |
| S3 presigned URL, gọi bằng HTTP thường | đạt | HTTP 200, đúng nội dung |
| DynamoDB TTL | đạt | item hết hạn bị xóa sau khoảng 10 giây; AWS có thể mất đến vài ngày |
| Lambda python3.12 invoke | đạt | code handler chạy thật, trả về input |
| Lambda Function URL | đạt sau khi thêm quyền | thiếu `lambda:InvokeFunctionUrl` thì 403, giống AWS |
| HTTP API Gateway gọi Lambda | đạt sau khi thêm quyền | thiếu quyền cho `apigateway.amazonaws.com` thì 500, giống AWS |
| SNS sang SQS | đạt sau khi thêm queue policy | thiếu policy thì không có message, giống AWS |
| EventBridge sang Lambda | đạt sau khi role có quyền ghi log | không có `AWSLambdaBasicExecutionRole` thì không có log group |
| Step Functions Pass/Wait/Choice | đạt | `SUCCEEDED` |
| Step Functions gọi Lambda | lỗi đúng như AWS | role không tin `states.amazonaws.com`, nên emulator từ chối |
| CloudFront với S3 origin công khai | đạt | phân phối được object trên cổng riêng; bucket private thì 403 |
| CloudFormation (S3 + DynamoDB + SQS) | đạt | `CREATE_COMPLETE`, tài nguyên được tạo thật |
| Secrets Manager + SSM Parameter Store | đạt | đọc lại đúng giá trị |
| RDS PostgreSQL | đạt | trạng thái `available`, cổng TCP mở thật |
| Cognito: admin đăng nhập | đạt | trả IdToken dạng JWT |
| ECS Fargate RunTask | đạt ở mức API | `RUNNING`; chưa kiểm container có chạy thật không |
| EC2 RunInstances | đạt ở mức API | `running`, có IP private; máy ảo là mô phỏng |
| Bedrock Converse | trả về khung, không có mô hình | text: "No language model runs in this emulator…", có đếm token |
| Bedrock ListFoundationModels | đạt | 123 model trong danh mục |
| S3 Vectors truy vấn cosine | đạt | top 2 đúng thứ tự (`cat`, `dog`) |

Emulator kiểm tra các quyền mà dịch vụ AWS kiểm tra khi gọi nhau: resource policy của Lambda, queue policy của SQS, trust policy của role, và quyền ghi log của execution role. Tuy vậy, tài liệu bảo mật ghi rằng emulator không bao giờ từ chối request ký bằng key của chính nó, và không đánh giá IAM theo đúng cách AWS làm. Vì vậy không được dùng emulator để kiểm tra bảo mật.

## Phát hiện về host và mạng

- **URL tài nguyên trỏ về 127.0.0.1.** Lambda Function URL, API Gateway, CloudFront và RDS mỗi thứ nhận một cổng riêng chọn ngẫu nhiên, ví dụ `https://127.0.0.1:36313/_aws/execute-api/<id>`. Gọi emulator bằng tên miền qua proxy thì các URL này vẫn trỏ về `127.0.0.1`. Emulator không có biến môi trường nào để đổi tên host này. Các biến tìm thấy trong source: `EMULATOR_BIND_ADDRESS`, `EMULATOR_LISTENER_PORT_RANGE`, `EMULATOR_DATA_PORT`, `EMULATOR_CONFIG`, và các biến telemetry.
- **Chứng chỉ TLS chỉ cấp cho `localhost`, `127.0.0.1` và `::1`.** Chứng chỉ do `rcgen` tự ký, sinh mới mỗi lần khởi động.
- **SigV4 vẫn hợp lệ qua reverse proxy.** Caddy 2.10 có chứng chỉ riêng, đặt ở `emu.lab.test:8443`, chuyển tiếp tới `https://127.0.0.1:9297` và giữ nguyên Host header. STS, S3 put/get và presigned URL qua proxy đều đạt. Presigned URL chỉ đạt khi client ký bằng `s3v4` và đặt bucket trong path. Script: [`proxy_presign.py`](2026-12-07/scripts/proxy_presign.py).
- **Bind `0.0.0.0`** chạy được, và emulator in cảnh báo rằng các cổng tài nguyên không kiểm tra chữ ký.
- **RAM:** khoảng 366 MiB ngay sau khi khởi động (tài liệu ghi khoảng 160 MiB), và 1,4 GiB sau lần quét 20 nghìn thao tác.
- **Kiri machine** không đưa cổng ra máy macOS. Chỉ container của Kiri mới publish được cổng.

## Chạy lại

```bash
kiri machine create awsemu --distro fedora --systemd
kiri machine shell awsemu -- bash -lc 'sudo dnf upgrade -y --refresh && sudo dnf install -y https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/aws-emulator-aarch64.rpm python3-pip && pip3 install --user boto3'
kiri machine shell awsemu -- bash -lc 'nohup aws-emulator --telemetry off >emu.log 2>&1 &'
# trong VM: đặt biến môi trường theo docs (AWS_ENDPOINT_URL, AWS_CA_BUNDLE, AWS_CONFIG_FILE,
# AWS_SHARED_CREDENTIALS_FILE, AWS_DISABLE_HOST_PREFIX_INJECTION=true), rồi chạy:
python3 scan.py scan.jsonl && python3 scan2.py scan.jsonl scan2.jsonl
python3 deep.py && python3 deep2.py && python3 deep3_eventbridge_logs.py
```

`deep2.py` và `deep3_eventbridge_logs.py` dùng lại tài nguyên mà `deep.py` tạo, và import `deep_lib.py` (phần helper của `deep.py`).

## Nguồn

- Repo: https://github.com/aws/aws-emulator (bản v1.0.1111, asset `scores.json.gz`)
- Tài liệu: https://docs.aws.amazon.com/emulator/latest/userguide/ (các trang setting-up, point-sdk-to-emulator, security, cli-reference, fidelity, getting-started-linux, getting-started-docker, what-is-service; đọc ngày 2026-12-07)
- Nghiên cứu host lab dựa trên các số liệu này: [docs/specs/2026-12-07-aws-emulator-lab-hosting-research.md](../../docs/specs/2026-12-07-aws-emulator-lab-hosting-research.md)
