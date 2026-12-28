---
title: "Orders API serverless trong 8 giây, không cần tài khoản AWS: Lambda, HTTP API và DynamoDB trên AWS Emulator"
date: 2026-12-21
status: published
published: 2026-12-21
url: https://viblo.asia/p/orders-api-serverless-trong-8-giay-khong-can-tai-khoan-aws-lambda-http-api-va-dynamodb-tren-aws-emulator-ZoJjea7Z4Y7
lang: vi
platform: Viblo
source_en: ""
tags: [aws, serverless, python, testing]
code_rev: ""
---

*Phần 2 của series về [AWS Emulator](https://docs.aws.amazon.com/emulator/latest/userguide/), emulator chính thức chạy local cho các API của AWS. Phần 1 cài đặt emulator. Phần này dựng một API serverless nhỏ trên đó và viết test cho nó.*

`deploy.sh` tạo một IAM role, một bảng DynamoDB, một hàm Lambda, một HTTP API với ba route và một permission trong **8,0 giây** (wall-clock) trên máy Mac của mình. Không cần tài khoản AWS, không cần credentials AWS, không tốn đồng nào. Sau đó `curl` trả về `201`, và cả bộ pytest (10 test, gọi qua HTTPS vào endpoint thật) chạy xong trong 0,15 giây.

Mình chạy mọi thứ dưới đây ngày 2026-12-21 trên AWS Emulator `1.0.1344` (phát hành 2026-12-20), bản Docker image, trên Mac chip Apple silicon. Code nằm ở repo lab: [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), thư mục `02-serverless-api/`.

Có một phần bạn nên đọc kỹ nếu định dựa vào emulator: Lambda runtime. Mình đã dò thử và nó không giống như mình đoán.

## Mình dựng cái gì

Một Orders API. Một hàm Lambda `orders-api` (Python 3.12) đứng sau API Gateway **HTTP API**, lưu đơn hàng vào bảng DynamoDB `orders`.

| Route | Kết quả |
|---|---|
| `POST /orders` | `201` + đơn vừa tạo (`status=PENDING`), hoặc `400` kèm `message` |
| `GET /orders` | `200` + danh sách đơn |
| `GET /orders/{orderId}` | `200` + đơn, hoặc `404` |

```mermaid
flowchart LR
    C["Client<br/>curl / pytest"] -->|"HTTPS :9402"| A["HTTP API<br/>orders-api<br/>stage $default"]
    A -->|"AWS_PROXY<br/>payload 2.0"| L["Lambda<br/>orders-api<br/>python3.12"]
    L -->|"PutItem / GetItem / Scan"| D[("DynamoDB<br/>orders")]
    R["IAM role<br/>orders-api-role"] -. "Lambda chạy bằng role này" .-> L
    P["Resource policy<br/>apigw-invoke"] -. "cho phép API gọi hàm" .-> L
```

Mũi tên chấm từ resource policy là cái dễ quên nhất. Đây là luồng `POST /orders` từ đầu đến cuối:

```mermaid
sequenceDiagram
    participant C as Client
    participant A as HTTP API (port 9402)
    participant L as Lambda orders-api
    participant D as DynamoDB orders
    C->>A: POST /orders {customer, items}
    A->>A: khớp route key "POST /orders"
    A->>A: hàm có cho gateway gọi không?
    A->>L: event (payload 2.0, routeKey, body)
    L->>L: validate body, total = sum(qty * price) kiểu Decimal
    L->>D: put_item(orderId = uuid4, status = PENDING)
    D-->>L: ok
    L-->>A: {statusCode: 201, body}
    A-->>C: 201 + order JSON
```

## Chạy emulator

Chạy nó trong một terminal riêng. Image build từ phần 1:

```bash
emulator/start.sh 9400      # state nằm trong RAM; Ctrl+C là mất hết
source emulator/env.sh 9400 # ở terminal làm việc: endpoint, CA bundle, region
```

Mình dùng port 9400 vì lúc đó đã có một emulator khác chạy ở port mặc định 9297. Port nào cũng được. Script mở port đó cộng thêm 20 port kế tiếp, và mỗi HTTP API lấy một port riêng trong dải đó. API của mình nhận `9402`.

## deploy.sh làm gì và vì sao

`deploy.sh` chỉ là AWS CLI thuần, gồm năm bước. Muốn chạy trọn vẹn, đứng ở thư mục gốc của repo lab, cài sẵn Docker, AWS CLI v2, `zip`, `curl` và `.venv` của repo. Chạy `source emulator/env.sh` rồi chạy script:

```bash
source emulator/env.sh 9400
02-serverless-api/deploy.sh   # in ra API endpoint, lưu vào 02-serverless-api/.api-url
```

Năm mục dưới đây giải thích các đoạn trích từ script. Chúng không phải một quy trình deploy để copy-paste.

**1. IAM role để hàm chạy.** Role tin cậy dịch vụ Lambda, được ghi log, và được dùng bảng `orders`:

```bash
aws iam create-role --role-name orders-api-role \
  --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
aws iam attach-role-policy --role-name orders-api-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
aws iam put-role-policy --role-name orders-api-role --policy-name orders-table ...  # PutItem, GetItem, Scan trên table/orders
```

Mình viết policy như viết cho AWS thật, và chưa kiểm tra emulator có thực thi nó hay không. Ở bước dò của phần 1, `create-function` nhận luôn `arn:aws:iam::000000000000:role/any`, một role mình chưa từng tạo. Nên role ở đây chỉ để tập thói quen, emulator không đòi.

**2. Bảng DynamoDB.** Partition key `orderId` (string), tính phí on-demand. `wait table-exists` chặn đến khi bảng dùng được:

```bash
aws dynamodb create-table --table-name orders \
  --attribute-definitions AttributeName=orderId,AttributeType=S \
  --key-schema AttributeName=orderId,KeyType=HASH --billing-mode PAY_PER_REQUEST
aws dynamodb wait table-exists --table-name orders
```

**3. Hàm Lambda.** Zip một file, tạo hàm, rồi chờ hàm active trước khi trỏ cái gì đó vào nó:

```bash
(cd src && zip -q ../build/function.zip app.py)
aws lambda create-function --function-name orders-api --runtime python3.12 \
  --handler app.handler --zip-file fileb://build/function.zip \
  --role "arn:aws:iam::$ACCOUNT:role/orders-api-role" \
  --environment 'Variables={TABLE_NAME=orders}'
aws lambda wait function-active-v2 --function-name orders-api
```

**4. HTTP API.** Một integration `AWS_PROXY` tới hàm, ba route, và stage `$default` bật auto-deploy:

```bash
aws apigatewayv2 create-integration --api-id "$API_ID" --integration-type AWS_PROXY \
  --integration-uri "arn:aws:lambda:$REGION:$ACCOUNT:function:$FN" --payload-format-version 2.0
for route in 'POST /orders' 'GET /orders' 'GET /orders/{orderId}'; do
  aws apigatewayv2 create-route --api-id "$API_ID" --route-key "$route" \
    --target "integrations/$INTEGRATION_ID"
done
aws apigatewayv2 create-stage --api-id "$API_ID" --stage-name '$default' --auto-deploy
```

Dùng CLI thì không bỏ được `--payload-format-version`. [Tài liệu API Gateway](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-develop-integrations-lambda.html) nói rõ: nếu tạo Lambda integration bằng AWS CLI, CloudFormation hoặc SDK thì phải chỉ định (`1.0` hoặc `2.0`). Mình dùng `2.0`, nên handler đọc `event["routeKey"]` và `event["pathParameters"]`. Stage `$default` là lý do URL không có tiền tố stage: chỉ là `https://127.0.0.1:9402/orders`.

**5. Permission cho API gọi hàm.** Bước hay dính bẫy, và phần lỗi bên dưới cố ý bỏ nó.

```bash
aws lambda add-permission --function-name "$FN" --statement-id apigw-invoke \
  --action lambda:InvokeFunction --principal apigateway.amazonaws.com \
  --source-arn "arn:aws:execute-api:$REGION:$ACCOUNT:$API_ID/*/*"
```

## Gọi thử

![Terminal: deploy.sh in API URL, curl POST trả 201 với total 19, curl GET trả lại đơn, pytest báo 10 passed](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/02-orders-api.gif)

*Deploy, tạo một đơn, đọc lại, chạy test. Quay bằng [vhs](https://github.com/charmbracelet/vhs) trên một emulator mới khởi động.*

`deploy.sh` đã lưu URL của API vào `02-serverless-api/.api-url`. `curl` không đọc `AWS_CA_BUNDLE`, nên phải tự đưa CA của emulator vào:

```bash
API=$(cat 02-serverless-api/.api-url)
curl -i --cacert "$AWS_CA_BUNDLE" -X POST "$API/orders" -H 'content-type: application/json' \
  -d '{"customer":"an","items":[{"sku":"A1","qty":2,"price":9.5},{"sku":"B2","qty":1,"price":5}]}'
```

```text
HTTP/1.1 201 Created
Content-Type: application/json

{"customer": "an", "items": [{"sku": "A1", "qty": 2, "price": 9.5}, {"sku": "B2", "qty": 1, "price": 5}], "total": 24, "orderId": "a58cefc0-93ee-4405-9828-970243ac2c14", "status": "PENDING", "createdAt": "2026-12-21T03:35:40Z"}
```

Lambda tính `total`: 2 × 9,5 + 1 × 5 = 24. `GET /orders/a58cefc0-...` trả đúng đơn đó. `GET /orders/does-not-exist` trả `404 {"message": "order not found"}`, còn body thiếu `items` trả `400 {"message": "items must be a non-empty list"}`.

Có một chi tiết hữu ích khi debug. `404` do code mình trả là `{"message": "order not found"}`, có dấu cách sau dấu hai chấm vì `json.dumps` của Python viết thế. Gọi vào route không tồn tại, `DELETE /orders/x`, thì nhận `{"message":"Not Found"}` không có dấu cách. Gateway trả lời cái đó và Lambda không hề được gọi. Nên nhìn format body là biết ai trả lời.

## Cố ý gây lỗi: quên permission

Xóa sạch emulator (`destroy.sh`, hoặc khởi động lại), rồi deploy bỏ bước cuối:

```bash
SKIP_PERMISSION=1 02-serverless-api/deploy.sh
curl -i --cacert "$AWS_CA_BUNDLE" "$(cat 02-serverless-api/.api-url)/orders"
```

```text
HTTP/1.1 500 Internal Server Error
{"message":"Internal Server Error"}
```

Route nào cũng trả `500` và response không nói gì thêm. Câu trả lời thật nằm ở hai chỗ.

Thứ nhất, resource policy của hàm đang trống:

```text
$ aws lambda get-policy --function-name orders-api
aws: [ERROR]: An error occurred (ResourceNotFoundException) when calling the GetPolicy operation: The resource you requested does not exist.
```

Thứ hai, log của chính emulator (terminal đang chạy `start.sh`) có đúng một dòng cho request đó:

```json
{"level":"INFO","fields":{"message":"refusing an invoke: this route's function allows the gateway no invocation for it, so none was made","api_id":"e77k44w5b0","stage":"$default","route_key":"GET /orders","function":"arn:aws:lambda:us-east-1:000000000000:function:orders-api"}, ...}
```

Dòng này nêu route, hàm và lý do. Không có lần gọi nào được thực hiện.

Để sửa, quay lại shell đã `source emulator/env.sh`. `deploy.sh` đặt `API_ID` và `ACCOUNT` bên trong process của nó, nên shell này không có hai biến đó. Lấy chúng ra rồi thêm permission:

```bash
API_ID=$(aws apigatewayv2 get-apis --query "Items[?Name=='orders-api'].ApiId | [0]" --output text)
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
aws lambda add-permission --function-name orders-api --statement-id apigw-invoke \
  --action lambda:InvokeFunction --principal apigateway.amazonaws.com \
  --source-arn "arn:aws:execute-api:$AWS_REGION:$ACCOUNT:$API_ID/*/*"
```

Gọi lại `GET` và bạn nhận `200` với `[]`.

## Test vào endpoint thật

Trong test không có gì bị mock. Test đọc `.api-url`, tin CA của emulator và gọi API qua HTTPS:

```python
@pytest.fixture(scope="session")
def api():
    base = URL_FILE.read_text().strip()  # written by deploy.sh
    session = requests.Session()
    session.verify = os.environ["AWS_CA_BUNDLE"]  # the emulator's self-signed CA
    session.base_url = base
    return session

def test_create_order(api):
    r = call(api, "POST", "/orders", json=ORDER)
    assert r.status_code == 201
    order = r.json()
    assert order["total"] == 24
```

```text
$ .venv/bin/pytest 02-serverless-api/tests -q
..........                                                               [100%]
10 passed in 0.15s
```

Mười test gồm: tạo đơn, lấy đơn, liệt kê, `404` cho id không tồn tại, `400` cho năm body sai và một body không phải JSON. Mọi request đều đi qua HTTPS, API Gateway, integration, Lambda rồi tới DynamoDB, nên thiếu permission hay sai route key là cả bộ test đỏ. Unit test riêng cho `parse_order` thì vẫn xanh trong cả hai trường hợp.

## Tiền: Decimal, và server quyết định tổng

`app.py` theo hai quy tắc: không tin float, không tin client.

```python
data = json.loads(raw or "", parse_float=Decimal)
...
total += item["qty"] * item["price"]
return {"customer": customer, "items": items, "total": total}, None
```

Tiền đi qua `Decimal`. Mình đã chạy thử: `3 * 0.1` trong Python ra `0.30000000000000004`, còn `3 * Decimal('0.1')` ra `0.3`. `parse_float=Decimal` giữ `0.1` chính xác ngay từ byte đầu. Serializer của boto3 dù sao cũng từ chối float (`TypeError: Float types are not supported. Use Decimal types instead.`), và đơn 3 × 0,1 trả về `"total": 0.3`. Khi trả response, `respond()` đổi `Decimal` của DynamoDB về `int` hoặc `float`, vì `json.dumps` không encode được `Decimal`.

Tổng tiền do server tính. `parse_order` chỉ trả `customer`, `items` và `total`, nên `total` hay `status` do client gửi lên đều bị bỏ. `qty` phải là số nguyên lớn hơn 0, `price` là số từ 0 trở lên. Boolean bị từ chối, vì trong Python `True` là một `int`.

## Lambda runtime thật ra là gì

Code trên chạy được, nhưng mình muốn biết nó đang chạy trên cái gì. `probe/run.sh` deploy một hàm dùng một lần để báo cáo môi trường của chính nó. Mình grep `lambda`, `runtime`, `filesystem` trên năm trang user guide đã kiểm tra và ra 0 kết quả, nghĩa là không trang nào mô tả Lambda runtime. Bảng dưới là thứ mình quan sát được, không phải hành vi đã được tài liệu hóa.

| Mình xem gì | Hàm báo về |
|---|---|
| Python | `3.12.0 ... [CPython 3.12.0 with rustc 1.99.1 (58cf8f9c3 2026-10-13)]`, tại `/var/lang/bin/python3.12` |
| CPU | `platform.machine()` = `x86_64`, trong khi `uname -m` trên Mac của mình ra `arm64` |
| `boto3` | version `1.0.0`, từ `/var/runtime/boto3`. Tên public: `Session`, `client`, `resource`, `session`, `setup_default_session` |
| Thư viện trong `/var/runtime` | `boto3`, `botocore`, `dateutil`, `jmespath`, `s3transfer`, `urllib3` |
| `requests`, `numpy` | `ModuleNotFoundError` |
| `os.listdir('/var/task')` | chạy được, chỉ thấy file của mình |
| `os.listdir('/')`, `open('/etc/passwd')` | `OSError: [Errno 38] a Lambda function in this emulator has no host filesystem to reach` |
| Biến môi trường | `AWS_LAMBDA_FUNCTION_NAME`, `AWS_LAMBDA_FUNCTION_MEMORY_SIZE=128`, `AWS_LAMBDA_RUNTIME_API=127.0.0.1:9001`, `LAMBDA_TASK_ROOT=/var/task` |

Một bài của bên thứ ba trên AWS Builder Center mô tả SDK là một lớp shim: runtime trong emulator ["are not the real interpreters, and the AWS SDK inside them is a shim"](https://builder.aws.com/content/3MVTQ98tCPXlTbUlAS6JPLKMNQN/how-to-test-aws-lambda-locally-using-aws-emulator). Probe của mình báo `boto3` version `1.0.0` tại `/var/runtime/boto3/__init__.py`, và mình không kiểm tra phần implementation của nó. Handler của mình chỉ cần `boto3.resource("dynamodb").Table(...)` với `put_item`, `get_item`, `scan`, những thứ đó chạy tốt, còn ngoài đó mình không thử gì, ví dụ `boto3.dynamodb.conditions`.

Còn thư viện ngoài thì sao. Probe không import được `requests` hay `numpy`, và báo `/var/task`, nơi giải nén file zip, đứng đầu `sys.path`. Mình suy luận rằng đóng gói một thư viện pure-Python vào zip là hướng đáng thử, nhưng mình chưa thử thư viện đóng gói kèm hay native extension.

Probe báo `x86_64`, trong khi máy host Mac báo `arm64`. Mình không thử native extension hay hành vi phụ thuộc kiến trúc, nên chỉ hai chuỗi đó thì chưa nói được code kiểu đó chạy ra sao.

Về filesystem, [security guide](https://docs.aws.amazon.com/emulator/latest/userguide/security.html) cảnh báo code của hàm không được cô lập khỏi máy của bạn. Trong lần dò trên Docker ở macOS, `os.listdir('/')` và `open('/etc/passwd')` trả `Errno 38`, còn liệt kê `/var/task` thì chạy được. Hai lệnh thất bại chưa tạo nên một ranh giới bảo mật. Chỉ chạy code bạn tin tưởng. Đừng dùng emulator để kiểm thử bảo mật.

## Độ trễ, kèm cảnh báo

Số liệu từ `curl` (`time_total`, mỗi lần là một kết nối TLS mới) và từ probe, mỗi thứ chạy một lần:

| Lệnh gọi | Thời gian |
|---|---|
| Request đầu sau khi deploy (`POST /orders`) | 238 ms |
| `POST /orders` kế tiếp | 9,4 ms |
| `GET /orders`, 10 lần warm | 8,0 đến 9,4 ms |
| `GET /orders/{id}` | 7,6 ms |
| `400` do validate | 5,7 ms |
| Route không tồn tại (gateway tự trả lời) | 1,9 ms |
| `lambda invoke` trực tiếp: lần đầu / bốn lần kế tiếp / sau `update-function-code` | 267 ms / 9,1 đến 10,1 ms / 264 ms |

Probe báo tuổi của module (module age). Nó tăng từ 0,231 s ở lần invoke đầu lên 0,270 s ở lần thứ năm, khớp với việc module đã nạp được dùng lại. Sau khi cập nhật code, tuổi module là 0,234 s và tên log stream đổi, khớp với một lần khởi tạo mới. Cả hai cách đọc này là suy luận của mình, và không cái nào cho thấy cold start trên AWS chạy giống vậy.

Đây là số đo local trên một laptop, mỗi thứ một lần, không phải benchmark. Đừng so với AWS. Chúng chỉ đáng dùng để cảm nhận vòng lặp sửa, deploy, gọi trong vài giây.

## Dọn dẹp

```bash
02-serverless-api/destroy.sh
```

```text
destroyed
$ aws dynamodb list-tables        -> "TableNames": []
$ aws lambda list-functions --query 'Functions[].FunctionName'   -> []
$ aws apigatewayv2 get-apis --query 'Items[].Name'               -> []
$ aws iam list-roles --query 'Roles[].RoleName'                  -> ["AWSServiceRoleForSupport", "AWSServiceRoleForTrustedAdvisor"]
```

State nằm trong RAM, nên `Ctrl+C` emulator cũng xóa sạch. `deploy.sh` chỉ dành cho emulator mới, nên hãy chạy `destroy.sh` trước khi chạy lại.

## Chỗ khác biệt, theo đúng những gì log của mình cho thấy

Mình không chạy cùng các bước trên AWS thật, nên chỉ so sánh những gì log cho thấy:

1. Lambda runtime báo `boto3` shim 1.0.0 và `x86_64` trên host arm64. Hai thao tác filesystem của host mà mình thử đều trả `Errno 38` (phần runtime ở trên).
2. Endpoint của API là một URL HTTPS local trên port riêng, ký bởi CA của chính emulator, nên `curl` cần `--cacert`.

Có một giới hạn nằm ở code của mình, không phải của emulator: `GET /orders` là DynamoDB `Scan` chỉ trả một trang. Làm lab thì ổn. Khi bảng lớn lên, hãy đi theo `LastEvaluatedKey` hoặc chuyển sang Query.

## Bài này trên các nền tảng khác

* [DEV.to](https://dev.to/vovanduc/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator-5cj1): bản tiếng Anh
* [AWS Builder Center](https://builder.aws.com/content/3NxKf5zpzaMq4gb5UnJp9Yi8ZnR/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator): bản tiếng Anh
* [X Article](https://x.com/leebin89/article/2134909376527995111): bản tiếng Anh
