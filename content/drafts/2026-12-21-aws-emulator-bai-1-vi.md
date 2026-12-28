---
title: "AWS Emulator trên Mac của mình: build 49 giây, đạt 80,1% fidelity, dừng là mất hết state"
date: 2026-12-21
topic: AWS Emulator: cài bằng Docker và gói Linux, trỏ CLI và SDK vào emulator, smoke test, số liệu fidelity, xử lý lỗi
status: published
published: 2026-12-21
url: https://viblo.asia/p/aws-emulator-tren-mac-cua-minh-build-49-giay-dat-801-fidelity-dung-la-mat-het-state-QyJKzn3Q4Me
serves: [aws-cb]
canonical_hub: DEV.to
series: "AWS Emulator series, part 1"
tags: [aws, devops, testing, docker]
code_rev:
---

# AWS Emulator trên Mac của mình: build 49 giây, đạt 80,1% fidelity, dừng là mất hết state

AWS Emulator là chương trình trả lời các API call của AWS ngay trên máy bạn. Hôm nay mình cài bản v1.0.1344 (phát hành 2026-12-20) và đo thử:

- Docker image build trong 49 giây, nặng 457 MB.
- Gói `.deb` cài trong khoảng 6 giây. Health check thành công ở lần poll thứ hai, mỗi lần cách nhau một giây.
- 80,1% fidelity test công bố của nó đạt (55.752 trên 69.622). Bedrock Runtime đạt 62,6%.
- State nằm trong RAM. Process dừng là mất hết tài nguyên.

Bài này đi qua cách cài, các biến môi trường để kết nối, một smoke test đầu tiên, số liệu fidelity và những lỗi mình gặp. Code nằm ở [aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), thư mục `01-getting-started/`.

## Nó là gì, ai làm ra

AWS công bố emulator ngày 2026-11-11. [Bài trên AWS News Blog](https://aws.amazon.com/blogs/aws/test-your-applications-against-aws-locally-with-aws-emulator/) mô tả một emulator chạy local, để AWS CLI, AWS SDK và coding agent gọi qua một endpoint HTTPS trên máy. [Tài liệu](https://docs.aws.amazon.com/emulator/latest/userguide/what-is-service.html) nói bạn không cần tài khoản AWS và không tốn phí dịch vụ thêm.

Bài kỹ thuật của Amazon nói rõ ai viết code: ["AWS Emulator is a local emulator of AWS services, 100% written by autonomous AI agents."](https://www.aboutamazon.com/news/aws/how-autonomous-ai-agents-built-aws-emulator) Cùng bài đó cho biết nhóm kỹ sư không viết và không review dòng code nào, và mô tả ba nhóm agent: một nhóm viết fidelity test, một nhóm tìm chỗ sai, một nhóm sửa.

Mình tự kiểm vài điều. GitHub API trả về `CC0-1.0` cho [aws/aws-emulator](https://github.com/aws/aws-emulator), và tài liệu bổ sung rằng thư mục `vendor/` theo Apache 2.0. Releases API liệt kê 214 bản, từ v1.0.250 ngày 2026-11-07 đến v1.0.1344 ngày 2026-12-21, riêng ngày 2026-12-20 có 7 bản. Tài liệu viết là cập nhật "nhiều lần mỗi ngày". Theo AWS News Blog, emulator viết bằng Rust.

## Nó khác AWS thật ở đâu

Đọc phần này trước khi tin một bài test xanh. Nguồn là tài liệu, trừ chỗ mình ghi là đã chạy.

| Mục | Điều xảy ra |
|---|---|
| State | Giữ trong bộ nhớ. Emulator xóa mọi tài nguyên khi dừng. Mình đã xác nhận (xem phần xử lý lỗi). |
| Account và Region | Một account, `000000000000`. Nó nhận mọi Region nhưng không tách tài nguyên theo Region. Hãy dùng một Region. |
| IAM và policy | Không đánh giá IAM policy và resource policy giống AWS. Tài liệu viết: đừng dùng nó để test bảo mật. |
| Kiểm chứng | AWS đối chiếu hành vi ở `us-west-2` (dịch vụ global ở `us-east-1`). Các Region khác không được phản ánh. |
| Chạy lâu | Chưa test chạy dài hạn hay load test. Bật cho đợt test, xong thì tắt. |
| Endpoint của tài nguyên | Một số tài nguyên có cổng riêng. Trong Docker bạn phải publish một dải cổng cho chúng. |
| Bedrock | Mình gọi `Converse` và nhận văn bản giả: "No language model runs in this emulator." |
| Lambda | Function chạy được. Trong lần chạy của mình, hàm Python báo `platform.machine()` là `x86_64` trên Mac arm64, với 3.12.0 và 3.13.0. Container không có binary `python3`. |

Thao tác chưa được implement sẽ trả HTTP 501 `NotImplemented`, theo tài liệu. Thao tác đã implement vẫn có thể trả stub hoặc khác AWS, như hàng Bedrock ở trên.

Coding agent là một use case AWS nhắc tới. AWS News Blog viết rằng agent ["can create resources, check the result, and iterate again without waiting on a deployment in a Region."](https://aws.amazon.com/blogs/aws/test-your-applications-against-aws-locally-with-aws-emulator/) Emulator tự sinh credential mới mỗi lần khởi động, nên vòng lặp đó không cần credential AWS thật. Tài liệu dặn giữ credential thật ra khỏi môi trường.

## Một request đi tới emulator như thế nào

```mermaid
flowchart LR
  subgraph Host["Máy Mac hoặc Windows của bạn"]
    SDK["AWS CLI hoặc SDK<br/>AWS_ENDPOINT_URL=https://127.0.0.1:9297"]
    Files["~/.aws/emulator/9297/<br/>emulator_credentials, config,<br/>ca.pem, truststore.p12"]
    Curl["curl hoặc trình duyệt<br/>127.0.0.1:9298-9317"]
  end
  subgraph Docker["Docker container, image aws-emulator"]
    API["Cổng API 9297<br/>HTTPS, bắt buộc SigV4"]
    Res["Endpoint tài nguyên 9298-9317<br/>không kiểm tra chữ ký"]
    Mem[("State trong RAM")]
  end
  SDK -->|"ký bằng key của lần chạy này, tin ca.pem"| API
  Files -.->|"bind mount: container ghi, SDK đọc"| SDK
  Curl --> Res
  API --- Mem
  Res --- Mem
```

Container lắng nghe ở `0.0.0.0`, còn Docker chỉ publish cổng ra `127.0.0.1`. Mỗi lần khởi động, emulator ghi key và chứng chỉ mới, và bind mount mang chúng ra máy host. Endpoint tài nguyên (API Gateway, Function URL) dùng thêm cổng và không kiểm tra chữ ký.

Process chỉ có hai trạng thái. Mọi thứ bạn tạo tồn tại khi nó chạy và bị bỏ đi khi nó dừng:

```mermaid
stateDiagram-v2
  [*] --> Stopped
  Stopped --> Running: Start and generate credentials
  Running --> Running: Create and use resources
  Running --> Stopped: Stop and discard state
```

## Trước khi bắt đầu

Bạn cần Docker đang chạy, Bash, AWS CLI và curl. Emulator chạy ở foreground, nên hãy để nó trong một terminal và mở terminal thứ hai cho phần biến môi trường và smoke test. Các probe Lambda trong repo lab cần thêm `zip`. Trên Linux, bước kiểm chữ ký cần GnuPG và CA certificates. Các lệnh Linux bên dưới chọn gói arm64, nên máy Intel hoặc AMD hãy dùng gói amd64.

## Cài đặt, cách 1: Docker (macOS và Windows)

Emulator chỉ chạy native trên Linux. Trên macOS và Windows bạn dùng Docker. AWS không phát hành image dựng sẵn, nên bạn tự build từ Dockerfile trong [hướng dẫn Docker](https://docs.aws.amazon.com/emulator/latest/userguide/getting-started-docker.html):

```dockerfile
FROM public.ecr.aws/amazonlinux/amazonlinux:2023-minimal
RUN curl -fsSL "https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/aws-emulator-$(uname -m).rpm" \
      -o /tmp/aws-emulator.rpm \
    && rpm -i /tmp/aws-emulator.rpm && rm /tmp/aws-emulator.rpm \
    && mkdir -p /home/emulator && chown 1000 /home/emulator
USER 1000
ENV HOME=/home/emulator EMULATOR_BIND_ADDRESS=0.0.0.0
ENTRYPOINT ["aws-emulator"]
```

```bash
docker build -t aws-emulator .
```

Trên Mac Apple silicon của mình, build mất `real 49.38` giây. `docker image ls` báo 457 MB. Cùng một Dockerfile chạy được trên Intel lẫn Arm, vì `uname -m` chọn đúng gói.

Chạy trong terminal thứ nhất và để nó ở đó:

```bash
PORT=9297
RANGE=$((PORT+1))-$((PORT+20))
mkdir -p ~/.aws/emulator
docker run --rm --memory=2g --memory-swap=2g \
  -p 127.0.0.1:$PORT:$PORT -p 127.0.0.1:$RANGE:$RANGE \
  -e EMULATOR_LISTENER_PORT_RANGE=$RANGE \
  -e HOME="$HOME" -v "$HOME/.aws/emulator:$HOME/.aws/emulator" \
  aws-emulator -p $PORT --telemetry off
```

Vì sao có từng phần:

- `127.0.0.1:` trong `-p`. Thiếu nó, tài liệu nói Docker mở emulator ra cả mạng của bạn. Các cổng tài nguyên không kiểm tra chữ ký.
- `-p` thứ hai và `EMULATOR_LISTENER_PORT_RANGE`. Tài nguyên có endpoint riêng chỉ dùng được những cổng bạn đã publish.
- `-v` cùng `-e HOME`. SDK đọc credential và chứng chỉ từ máy host, và đường dẫn trong `config` giống nhau ở hai phía.
- `--memory=2g --memory-swap=2g`. Giới hạn container ở 2 GiB bộ nhớ, không có swap. Vượt giới hạn thì nó dừng với exit code 137.
- `--telemetry off`. Tài liệu nói telemetry bật mặc định. Với cờ này, log khởi động báo nó đã tắt.

Log khởi động in ra một cảnh báo:

```text
"message":"the emulator listens on 0.0.0.0, port 9297, so other machines on your network can reach it, and the ports it opens for resource endpoints, which check no request signature. This is expected in a container. Otherwise, bind 127.0.0.1 (-b 127.0.0.1) unless other machines should reach it"
```

Trong container thì cảnh báo này là bình thường, vì Docker cần `0.0.0.0` để chuyển tiếp cổng. Chính `127.0.0.1` trong `-p` mới giữ máy khác ở ngoài.

**Windows.** Mình không test Windows. Dockerfile giữ nguyên, và lệnh dưới đây chỉ publish cổng API. Với tài nguyên có endpoint riêng, hãy dùng [lệnh PowerShell cho resource endpoint](https://docs.aws.amazon.com/emulator/latest/userguide/getting-started-docker.html#getting-started-docker-resource-ports) trong tài liệu. Khối biến môi trường ở phần sau là Bash, nên người dùng PowerShell làm theo [hướng dẫn biến môi trường cho PowerShell](https://docs.aws.amazon.com/emulator/latest/userguide/point-sdk-to-emulator.html#point-sdk-env).

```powershell
$port = 9297
docker run --rm --memory=2g --memory-swap=2g `
  -p "127.0.0.1:${port}:${port}" `
  -v "$env:USERPROFILE\.aws\emulator:/home/emulator/.aws/emulator" `
  aws-emulator -p $port
```

Trên Windows, đường dẫn trong `config` là đường dẫn trong container. Tài liệu cũng nói tùy SDK, bạn có thể phải import `ca.pem` vào kho chứng chỉ của Windows.

## Cài đặt, cách 2: gói Linux, có kiểm chữ ký

Trên Linux bạn cài một gói. Mình chạy trên arm64, trong một container dùng `apt`. Tải gói và file chữ ký, import key của AWS, so fingerprint, rồi verify:

```bash
PACKAGE_FILE=aws-emulator_arm64.deb
curl -fsSLO https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/$PACKAGE_FILE
curl -fsSLO https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/$PACKAGE_FILE.sig
curl -fsSLo aws-publishing.asc https://downloads.aws.com/keys/gpg/current.asc
gpg --import aws-publishing.asc
gpg --fingerprint ssm-publishing@amazon.com
gpg --verify $PACKAGE_FILE.sig $PACKAGE_FILE
```

Tài liệu nói fingerprint phải là `98BC F336 A3BE 53B7 34E9 67C5 2E5B F49B D940 F624`. Của mình:

```text
pub   rsa4096 2026-07-20 [SC]
      98BC F336 A3BE 53B7 34E9  67C5 2E5B F49B D940 F624
...
gpg: Good signature from "SSM Publishing <ssm-publishing@amazon.com>" [unknown]
gpg: WARNING: This key is not certified with a trusted signature!
```

Cảnh báo này là bình thường. Tài liệu bảo cứ bỏ qua sau khi đã so fingerprint. Rồi cài:

```bash
sudo apt-get install -y ./aws-emulator_arm64.deb
aws-emulator -v
```

```text
Version: 1.0.1344
Release date: 2026.12.20
Commit: 9561e0825f9f5417d1781b919ac3f0d4862f9285
```

Cài mất 6,0 giây. Gói nặng 270 MB (270.367.760 byte), còn `du -sh` báo `1.3G` cho `/opt/aws-emulator`. Mình khởi động bằng `aws-emulator --telemetry off`. Health check của mình poll mỗi giây một lần và trả `ok` ở lần thứ hai.

Với hệ RPM, tài liệu đưa lệnh `sudo dnf install -y https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/aws-emulator-x86_64.rpm` (hoặc `-aarch64.rpm`). Hôm nay mình không chạy nhánh RPM. Muốn ghim một phiên bản, tài liệu chỉ tới file `versions.json` nằm cạnh các gói.

## Trỏ AWS CLI và SDK vào emulator

Đây là khối mình `source` ở terminal thứ hai trước mỗi lab. Mỗi biến có một lý do:

```bash
export AWS_ENDPOINT_URL=https://127.0.0.1:9297                          # mọi call gửi về đây
export AWS_SHARED_CREDENTIALS_FILE=~/.aws/emulator/9297/emulator_credentials  # key của lần chạy này
export AWS_CONFIG_FILE=~/.aws/emulator/9297/config                      # region, endpoint, CA
export AWS_CA_BUNDLE=~/.aws/emulator/9297/ca.pem                        # CLI, Boto3, Go tin chứng chỉ
export NODE_EXTRA_CA_CERTS=~/.aws/emulator/9297/ca.pem                  # Node.js SDK cần biến này
export AWS_EC2_METADATA_DISABLED=true                                   # không hỏi EC2 lấy credential thật
export AWS_DISABLE_HOST_PREFIX_INJECTION=true                           # không sinh host "data-127.0.0.1"
export AWS_REGION=us-east-1 AWS_DEFAULT_REGION=us-east-1
unset AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN AWS_PROFILE
```

Dòng `unset` rất quan trọng. Credential trong biến môi trường thắng file credentials, nên key còn sót sẽ ký call của bạn bằng danh tính sai. Hãy giữ `AWS_ENDPOINT_URL` được đặt trong shell chạy test. File `config` sinh ra cũng chứa endpoint của emulator, nhưng client không nạp các cài đặt này vẫn có thể gọi AWS bằng bất kỳ credential nào nó tìm thấy.

Đặt `AWS_CONFIG_FILE` sẽ thay config của bạn trong shell đó. Emulator ghi lại `config` mỗi lần khởi động, nên muốn thêm cài đặt thì copy file ra rồi sửa bản copy.

Các SDK khác cần cách tin chứng chỉ riêng (theo [tài liệu](https://docs.aws.amazon.com/emulator/latest/userguide/point-sdk-to-emulator.html)):

| SDK | Cài đặt |
|---|---|
| AWS CLI v2, Boto3, Go v2 | Chỉ cần `AWS_CA_BUNDLE` |
| JavaScript v3 (Node.js) | `NODE_EXTRA_CA_CERTS` = đường dẫn `ca.pem` |
| Java 2.x | `JAVA_TOOL_OPTIONS="-Djavax.net.ssl.trustStore=$HOME/.aws/emulator/9297/truststore.p12 -Djavax.net.ssl.trustStoreType=PKCS12"` |
| Rust, .NET | `SSL_CERT_FILE` = đường dẫn `ca.pem` |

Mình đã test hàng Node.js với SDK v3. Đặt `NODE_EXTRA_CA_CERTS` thì `GetCallerIdentity` trả `000000000000`. Bỏ biến đó đi thì cả STS và S3 đều lỗi `self-signed certificate`.

Sau đó kiểm tra xem mình đang nói chuyện với ai:

```bash
curl --cacert ~/.aws/emulator/9297/ca.pem https://127.0.0.1:9297/__admin/health
aws sts get-caller-identity
```

```text
ok
{
    "UserId": "AIDAH5I7GEMO7ADXNFAZU",
    "Account": "000000000000",
    "Arn": "arn:aws:iam::000000000000:user/emulator"
}
```

Nếu bạn thấy account ID của chính mình, bạn đang gọi AWS thật. Dừng lại và sửa biến.

**Dùng `127.0.0.1`, đừng dùng `localhost`.** Endpoint là một địa chỉ IP, nên SDK đặt tên bucket vào path. Với `localhost`, tài liệu nói SDK JavaScript, Java và Go chuyển tên bucket lên host name. Mình xác nhận trên Node: `CreateBucket` lỗi `Host: node-check-1797824128603.localhost. is not in the cert's altnames`. AWS CLI thì liệt kê bucket qua `localhost` bình thường trong lần chạy của mình, nên vấn đề phụ thuộc vào SDK.

## Smoke test đầu tiên

![Terminal: source env.sh, sts get-caller-identity trả account 000000000000, smoke.sh kết thúc bằng SMOKE OK](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/01-getting-started.gif)

*Quay trên Mac của mình bằng [vhs](https://github.com/charmbracelet/vhs). File kịch bản nằm trong repo lab, thư mục `docs/media/`.*

[`smoke.sh`](https://github.com/vovanduc/aws-emulator-labs/blob/main/01-getting-started/smoke.sh) chạy STS, S3, một presigned URL lấy bằng `curl`, và DynamoDB. Nó chỉ xóa những gì nó tạo. Output lần chạy của mình, rút gọn:

```text
$ aws s3 mb s3://smoke-1797824034
make_bucket: smoke-1797824034

$ aws s3 ls s3://smoke-1797824034/
2026-12-21 10:33:55         24 hello.txt

$ aws s3 presign s3://smoke-1797824034/hello.txt --expires-in 60
https://127.0.0.1:9297/smoke-1797824034/hello.txt?<signature omitted>

$ curl --cacert "$AWS_CA_BUNDLE" "<presigned url>"
hello from the emulator

$ aws dynamodb create-table --table-name smoke-1797824034 ...
smoke-1797824034	CREATING

$ aws dynamodb wait table-exists --table-name smoke-1797824034
$ aws dynamodb put-item ...
$ aws dynamodb get-item --table-name smoke-1797824034 --key {"id": {"S": "item-1"}}
{ "Item": { "id": { "S": "item-1" }, "msg": { "S": "hello from dynamodb" } } }
...
SMOKE OK
```

Presigned URL trỏ về `127.0.0.1:9297`, và `curl` cần `--cacert` vì chứng chỉ là chứng chỉ riêng. Tên bucket nằm trong path, đúng như tài liệu dự đoán.

## "Fidelity" nghĩa là gì, và các con số

[Trang fidelity](https://docs.aws.amazon.com/emulator/latest/userguide/fidelity.html) định nghĩa nó. Một fidelity test là một chương trình SDK ngắn chạy một workflow và khẳng định AWS cư xử ra sao: kết quả, trạng thái sau đó, và với call không hợp lệ thì cả lỗi chính xác. AWS kiểm từng test với AWS thật. Test chỉ đạt khi emulator khớp ở mọi call, kể cả status code và error code. Điểm số có dạng "k trên n" cho từng dịch vụ, công bố kèm mỗi bản phát hành dưới dạng asset `scores.json.gz`. Test mà emulator trượt là một lỗ hổng đã biết, được công bố có chủ đích.

Mình tải `scores.json.gz` của bản v1.0.1344. Trường `commit` của nó là `9561e082...`, trùng commit mà `aws-emulator -v` in ra ở trên. Mọi con số bên dưới do mình tính từ file đó.

Tổng: 69.723 test unit. 55.752 đạt, 13.870 trượt, 101 bị bỏ qua (thiếu công cụ của runner). Tỉ lệ đạt tính trên đạt cộng trượt: **80,1%**.

Các dịch vụ dùng trong series này. Một test liệt kê nhiều dịch vụ thì được tính cho từng dịch vụ, nên các hàng không cộng lại thành tổng. "events" là namespace `eventbridge`:

| Dịch vụ | Đạt | Trên | Tỉ lệ |
|---|---:|---:|---:|
| dynamodb | 3.641 | 3.885 | 93,7% |
| stepfunctions | 1.665 | 1.791 | 93,0% |
| sns | 877 | 947 | 92,6% |
| events | 1.375 | 1.498 | 91,8% |
| apigatewayv2 | 600 | 664 | 90,4% |
| sqs | 2.082 | 2.338 | 89,1% |
| lambda | 3.871 | 4.624 | 83,7% |
| s3 | 3.790 | 4.570 | 82,9% |
| iam | 1.645 | 1.988 | 82,7% |
| bedrock-runtime | 166 | 265 | 62,6% |

Hai lưu ý:

- Ngày 2026-12-07 mình đo bản v1.0.1111 được 85,8% trên 53.816 test, cao hơn 80,1% hôm nay. Tỉ lệ thấp hơn một mình nó không chứng minh có thụt lùi. Tài liệu dặn chỉ so điểm khi cùng phiên bản fidelity test, và thêm test có thể làm tỉ lệ giảm.
- Cách đếm (đạt chia cho đạt cộng trượt, bỏ qua tách riêng) là do mình chọn. Con số trên trang release có thể dùng quy tắc khác.

Ngay cả dynamodb ở mức 93,7% vẫn trượt một số test. bedrock-runtime ở mức 62,6% trả văn bản stub cho call `Converse` của mình, nên hãy kiểm tra trước khi xây trên nó.

## Xử lý lỗi: những gì mình gặp

Các script trong [thư mục lab](https://github.com/vovanduc/aws-emulator-labs/tree/main/01-getting-started) tái hiện được những lỗi này. `troubleshoot.sh` có các ví dụ về validation, readiness, credential, xung đột cổng và hostname của AWS CLI. `lifecycle.sh` có việc mất state, còn `node/run.sh` có các ví dụ TLS và hostname của Node.js.

**Tên function có dấu chấm.** `orders.api` bị từ chối, giống AWS:

```text
An error occurred (ValidationException) when calling the CreateFunction operation: 1 validation error detected: Value 'orders.api' at 'functionName' failed to satisfy constraint: Member must satisfy regular expression pattern: ...([a-zA-Z0-9-_]+)...
```

Hãy dùng `orders-api`.

**Gọi tài nguyên khi nó chưa sẵn sàng.** `create-table` trả `CREATING`. `put-item` ngay sau đó lỗi `ResourceNotFoundException`. Chạy `aws dynamodb wait table-exists` trước. Lambda cũng vậy: `invoke` ngay sau `create-function` trả `ResourceConflictException ... currently in the following state: Pending`. Chạy `aws lambda wait function-active-v2`.

**Cảnh báo 0.0.0.0.** Đã nói ở trên. Trong container là bình thường, còn nếu bạn publish cổng mà quên `127.0.0.1` thì là vấn đề thật.

**Cổng đã bị dùng.** Khởi động container thứ hai trên cùng cổng, Docker báo:

```text
docker: Error response from daemon: Bind for 127.0.0.1:9297 failed: port is already allocated
```

Chọn cổng khác và đổi ở cả ba chỗ (hai vế của `-p` và `-p` của emulator), để mỗi emulator giữ thư mục `~/.aws/emulator/<port>/` riêng. Với gói native, tài liệu ghi lỗi `emulator serve failed: server I/O error: Address already in use` (mình không gây ra lỗi này). `-p 0` để hệ điều hành chọn cổng trống cho process native, nhưng tài liệu dặn đừng dùng trong container.

**State mất khi dừng.** Mình khởi động một emulator tạm ở cổng 9370, tạo một bucket, dừng bằng `docker stop`, rồi khởi động lại:

```text
$ aws s3 ls
2026-12-21 10:36:19 lifecycle-demo
$ docker stop aws-emulator-9370
...
(bucket count after restart: 0)
```

Các file credential và chứng chỉ trong `~/.aws/emulator/9370/` (9370 chỉ là cổng của lần chạy đó) bị xóa lúc dừng, và file mới được ghi lúc khởi động lại. Biến môi trường trỏ tới các đường dẫn đó vẫn dùng được. Nếu bạn đã copy chứng chỉ đi nơi khác (ví dụ vào Java trust store) thì copy lại.

**Credential sai trong môi trường.** Mình export một cặp key bịa rồi gọi STS và S3:

```text
An error occurred (InvalidClientTokenId) when calling the GetCallerIdentity operation: The security token included in the request is invalid.
An error occurred (InvalidAccessKeyId) when calling the ListBuckets operation: The AWS Access Key Id you provided does not exist in our records.
```

Key bịa ở đây đóng vai key thật: emulator từ chối mọi key nó không cấp, và `AWS_ACCESS_KEY_ID` trong môi trường thắng file credentials. Đừng để key thật ở gần nó.

**Lỗi TLS trong Node.js.** Trong test Node.js của mình, bỏ `NODE_EXTRA_CA_CERTS` thì sinh lỗi `self-signed certificate`. Trước khi chạy Node.js, hãy kiểm tra biến này trỏ tới `ca.pem` của emulator đang chạy, vì mỗi lần khởi động emulator tạo chứng chỉ mới.

## Tắt và gỡ

Tắt emulator bằng Ctrl+C trong terminal của nó, hoặc `docker stop aws-emulator-9297` nếu bạn đặt tên container. Một lần tắt sạch sẽ xóa các file của cổng đó và toàn bộ state. Tài liệu còn có `--idle-timeout <giây>` để emulator bị bỏ quên tự dừng.

Mình không chạy các bước gỡ. Chúng lấy từ tài liệu:

```bash
# Docker
docker image rm aws-emulator
# Gói Debian/Ubuntu
sudo apt-get remove -y aws-emulator
# Hệ RPM
sudo dnf remove -y aws-emulator
# Tùy chọn, xóa mọi thứ emulator giữ trong thư mục home
rm -rf ~/.aws/emulator
```

## Liên kết

| | |
|--|--|
| Code lab | https://github.com/vovanduc/aws-emulator-labs |
| Repo AWS Emulator | https://github.com/aws/aws-emulator |
| Tài liệu | https://docs.aws.amazon.com/emulator/latest/userguide/ |
| AWS News Blog | https://aws.amazon.com/blogs/aws/test-your-applications-against-aws-locally-with-aws-emulator/ |
| Bài kỹ thuật của Amazon | https://www.aboutamazon.com/news/aws/how-autonomous-ai-agents-built-aws-emulator |
| Fidelity test | https://github.com/aws/aws-emulator-evaluation-suite |

<!-- sources: evidence/aws-emulator/2026-12-21/00-version.txt, 01-docker-build.log, 02-emulator-start.log, 03-linux-deb-install.log, 10-smoke.log, 10-fidelity.py, 10-fidelity.txt, 10-releases.sh, 10-releases.txt, 10-troubleshoot.log, 10-lifecycle.log, 10-node-sdk.log, 10-docker-image.log, 10-lambda-observation.log, 10-bedrock.log; evidence/aws-emulator/2026-12-07-chay-thu-toan-bo.md (85,8% trên 53.816, v1.0.1111); https://docs.aws.amazon.com/emulator/latest/userguide/ pages what-is-service, setting-up, getting-started, getting-started-docker, getting-started-linux, point-sdk-to-emulator, fidelity, security, cli-reference, versioning (đọc 2026-12-21); https://aws.amazon.com/blogs/aws/test-your-applications-against-aws-locally-with-aws-emulator/ ; https://www.aboutamazon.com/news/aws/how-autonomous-ai-agents-built-aws-emulator ; https://api.github.com/repos/aws/aws-emulator (license) ; https://github.com/aws/aws-emulator/releases/tag/v1.0.1344 (scores.json.gz) -->

## Bài này trên các nền tảng khác

* [DEV.to](https://dev.to/vovanduc/aws-emulator-on-my-mac-49-s-to-build-801-fidelity-and-all-state-lost-on-stop-5f3p): bản tiếng Anh
* [AWS Builder Center](https://builder.aws.com/content/3NxHlhlvV8YhXcAYJ3SuacskhQb/aws-emulator-on-my-mac-49-s-to-build-801percent-fidelity-and-all-state-lost-on-stop): bản tiếng Anh
* [X Article](https://x.com/leebin89/article/2134897110504100301): bản tiếng Anh
