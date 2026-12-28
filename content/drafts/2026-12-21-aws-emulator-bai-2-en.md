---
title: "A serverless Orders API in 8 seconds, no AWS account: Lambda, HTTP API and DynamoDB on AWS Emulator"
date: 2026-12-21
topic: serverless × AWS Emulator — Lambda + API Gateway HTTP API + DynamoDB, deployed with the AWS CLI and tested with pytest
status: published
published: 2026-12-21
url: https://dev.to/vovanduc/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator-5cj1
serves: [aws-cb]
canonical_hub: DEV.to
series: "AWS Emulator series, part 2"
tags: [aws, serverless, python, testing]
code_rev: ""
---

# A serverless Orders API in 8 seconds, no AWS account: Lambda, HTTP API and DynamoDB on AWS Emulator

*Part 2 of a series on [AWS Emulator](https://docs.aws.amazon.com/emulator/latest/userguide/), the official local emulator of the AWS APIs. [Part 1](https://dev.to/vovanduc/aws-emulator-on-my-mac-49-s-to-build-801-fidelity-and-all-state-lost-on-stop-5f3p) installs it. This part builds a small serverless API on it and tests it.*

`deploy.sh` created an IAM role, a DynamoDB table, a Lambda function, an HTTP API with three routes and a permission in **8.0 seconds** wall-clock on my Mac. No AWS account, no AWS credentials, nothing billed. Then `curl` returned a `201`, and the whole pytest suite (10 tests, over HTTPS, against the real endpoint) finished in 0.15 seconds.

I ran everything below on 2026-12-21 against AWS Emulator `1.0.1344` (released 2026-12-20), in the Docker image, on an Apple-silicon Mac. The code is in the lab repo: [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), folder `02-serverless-api/`.

One section deserves a careful read if you plan to depend on the emulator: the Lambda runtime. I probed it, and it is not what I assumed.

## What we build

An Orders API. One Lambda function, `orders-api` (Python 3.12), sits behind an API Gateway **HTTP API** and stores orders in a DynamoDB table called `orders`.

| Route | Result |
|---|---|
| `POST /orders` | `201` + the new order (`status=PENDING`), or `400` with a `message` |
| `GET /orders` | `200` + list of orders |
| `GET /orders/{orderId}` | `200` + order, or `404` |

```mermaid
flowchart LR
    C["Client<br/>curl / pytest"] -->|"HTTPS :9402"| A["HTTP API<br/>orders-api<br/>stage $default"]
    A -->|"AWS_PROXY<br/>payload 2.0"| L["Lambda<br/>orders-api<br/>python3.12"]
    L -->|"PutItem / GetItem / Scan"| D[("DynamoDB<br/>orders")]
    R["IAM role<br/>orders-api-role"] -. "Lambda runs as" .-> L
    P["Resource policy<br/>apigw-invoke"] -. "lets the API call" .-> L
```

The dotted arrow from the resource policy is the easy one to forget. Here is `POST /orders` end to end:

```mermaid
sequenceDiagram
    participant C as Client
    participant A as HTTP API (port 9402)
    participant L as Lambda orders-api
    participant D as DynamoDB orders
    C->>A: POST /orders {customer, items}
    A->>A: match route key "POST /orders"
    A->>A: function allows the gateway to invoke it?
    A->>L: event (payload 2.0, routeKey, body)
    L->>L: validate body, total = sum(qty * price) as Decimal
    L->>D: put_item(orderId = uuid4, status = PENDING)
    D-->>L: ok
    L-->>A: {statusCode: 201, body}
    A-->>C: 201 + order JSON
```

## Start the emulator

Start it in its own terminal. The image comes from part 1:

```bash
emulator/start.sh 9400      # state lives in memory; Ctrl+C drops all of it
source emulator/env.sh 9400 # in the working terminal: endpoint, CA bundle, region
```

I used port 9400 because another emulator was already on the default 9297. Any port works. The script publishes it plus the next 20 ports, and each HTTP API takes its own port from that range. Mine got `9402`.

## What deploy.sh does, and why

`deploy.sh` is plain AWS CLI in five steps. To run all of it, work from the lab repository root with Docker, AWS CLI v2, `zip`, `curl` and the repo's `.venv` installed. Source `emulator/env.sh`, then run the script:

```bash
source emulator/env.sh 9400
02-serverless-api/deploy.sh   # prints the API endpoint, saves it in 02-serverless-api/.api-url
```

The five sections below explain excerpts from the script. They are not a separate copy-and-paste deployment procedure.

**1. The IAM role the function runs as.** It trusts the Lambda service, may write logs, and may use the `orders` table:

```bash
aws iam create-role --role-name orders-api-role \
  --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
aws iam attach-role-policy --role-name orders-api-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
aws iam put-role-policy --role-name orders-api-role --policy-name orders-table ...  # PutItem, GetItem, Scan on table/orders
```

I wrote the policy as I would for real AWS, and I did not test whether the emulator enforces it. In my part 1 probe, `create-function` accepted `arn:aws:iam::000000000000:role/any`, a role I never created. So the role here is practice. The emulator did not demand it.

**2. The table.** Partition key `orderId` (string), on-demand billing. `wait table-exists` blocks until the table is usable:

```bash
aws dynamodb create-table --table-name orders \
  --attribute-definitions AttributeName=orderId,AttributeType=S \
  --key-schema AttributeName=orderId,KeyType=HASH --billing-mode PAY_PER_REQUEST
aws dynamodb wait table-exists --table-name orders
```

**3. The function.** Zip one file, create the function, wait until it is active before anything points at it:

```bash
(cd src && zip -q ../build/function.zip app.py)
aws lambda create-function --function-name orders-api --runtime python3.12 \
  --handler app.handler --zip-file fileb://build/function.zip \
  --role "arn:aws:iam::$ACCOUNT:role/orders-api-role" \
  --environment 'Variables={TABLE_NAME=orders}'
aws lambda wait function-active-v2 --function-name orders-api
```

**4. The HTTP API.** An `AWS_PROXY` integration to the function, three routes, and a `$default` stage with auto-deploy:

```bash
aws apigatewayv2 create-integration --api-id "$API_ID" --integration-type AWS_PROXY \
  --integration-uri "arn:aws:lambda:$REGION:$ACCOUNT:function:$FN" --payload-format-version 2.0
for route in 'POST /orders' 'GET /orders' 'GET /orders/{orderId}'; do
  aws apigatewayv2 create-route --api-id "$API_ID" --route-key "$route" \
    --target "integrations/$INTEGRATION_ID"
done
aws apigatewayv2 create-stage --api-id "$API_ID" --stage-name '$default' --auto-deploy
```

From the CLI you cannot leave out `--payload-format-version`. The [API Gateway docs](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-develop-integrations-lambda.html) say that if you create a Lambda integration with the AWS CLI, CloudFormation or an SDK, you must specify it (`1.0` or `2.0`). I use `2.0`, so the handler reads `event["routeKey"]` and `event["pathParameters"]`. The `$default` stage is why the URL has no stage prefix: it is just `https://127.0.0.1:9402/orders`.

**5. Permission for the API to call the function.** This is the step that bites, and the failure section below skips it on purpose.

```bash
aws lambda add-permission --function-name "$FN" --statement-id apigw-invoke \
  --action lambda:InvokeFunction --principal apigateway.amazonaws.com \
  --source-arn "arn:aws:execute-api:$REGION:$ACCOUNT:$API_ID/*/*"
```

## Try it

![Terminal: deploy.sh prints the API URL, curl POST returns 201 with total 19, curl GET returns the order, pytest reports 10 passed](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/02-orders-api.gif)

*Deploy, one order, one read, the test suite. Recorded with [vhs](https://github.com/charmbracelet/vhs) on a fresh emulator.*

`deploy.sh` saved the API URL in `02-serverless-api/.api-url`. `curl` ignores `AWS_CA_BUNDLE`, so pass the emulator's CA yourself:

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

The Lambda computed `total`: 2 × 9.5 + 1 × 5 = 24. `GET /orders/a58cefc0-...` returns the same order. `GET /orders/does-not-exist` returns `404 {"message": "order not found"}`, and a body without `items` returns `400 {"message": "items must be a non-empty list"}`.

One detail helps when debugging. The `404` from my code is `{"message": "order not found"}`, with a space after the colon because that is what Python's `json.dumps` writes. A request to a route that does not exist, `DELETE /orders/x`, returns `{"message":"Not Found"}` without the space. The gateway answered that one and never called the Lambda. So the body format tells you who answered.

## The failure on purpose: forget the permission

Wipe the emulator (`destroy.sh`, or restart it), then deploy without the last step:

```bash
SKIP_PERMISSION=1 02-serverless-api/deploy.sh
curl -i --cacert "$AWS_CA_BUNDLE" "$(cat 02-serverless-api/.api-url)/orders"
```

```text
HTTP/1.1 500 Internal Server Error
{"message":"Internal Server Error"}
```

Every route returns `500` and the response says nothing more. Two places hold the real answer.

First, the function's resource policy is empty:

```text
$ aws lambda get-policy --function-name orders-api
aws: [ERROR]: An error occurred (ResourceNotFoundException) when calling the GetPolicy operation: The resource you requested does not exist.
```

Second, the emulator's own log (the terminal where `start.sh` runs) has one line for that request:

```json
{"level":"INFO","fields":{"message":"refusing an invoke: this route's function allows the gateway no invocation for it, so none was made","api_id":"e77k44w5b0","stage":"$default","route_key":"GET /orders","function":"arn:aws:lambda:us-east-1:000000000000:function:orders-api"}, ...}
```

It names the route, the function and the reason. No invocation was made.

To repair it, go back to the shell where you sourced `emulator/env.sh`. `deploy.sh` set `API_ID` and `ACCOUNT` inside its own process, so this shell does not have them. Look them up, then add the permission:

```bash
API_ID=$(aws apigatewayv2 get-apis --query "Items[?Name=='orders-api'].ApiId | [0]" --output text)
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
aws lambda add-permission --function-name orders-api --statement-id apigw-invoke \
  --action lambda:InvokeFunction --principal apigateway.amazonaws.com \
  --source-arn "arn:aws:execute-api:$AWS_REGION:$ACCOUNT:$API_ID/*/*"
```

Repeat the `GET` and it returns `200` with `[]`.

## Tests against the real endpoint

Nothing in the tests is mocked. They read `.api-url`, trust the emulator's CA and call the API over HTTPS:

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

The ten tests cover create, get, list, `404` for an unknown id, and `400` for five bad bodies plus a non-JSON body. Every request goes through HTTPS, API Gateway, the integration, the Lambda and DynamoDB, so a missing permission or a wrong route key turns the suite red. A unit test of `parse_order` alone would pass in both cases.

## Money: Decimal, and the server decides the total

`app.py` follows two rules: do not trust floats, and do not trust the client.

```python
data = json.loads(raw or "", parse_float=Decimal)
...
total += item["qty"] * item["price"]
return {"customer": customer, "items": items, "total": total}, None
```

Money goes through `Decimal`. I ran the check: `3 * 0.1` in Python is `0.30000000000000004`, and `3 * Decimal('0.1')` is `0.3`. `parse_float=Decimal` keeps `0.1` exact from the first byte. boto3's serializer refuses floats anyway (`TypeError: Float types are not supported. Use Decimal types instead.`), and the order for 3 × 0.1 came back with `"total": 0.3`. On the way out, `respond()` turns DynamoDB's `Decimal` back into `int` or `float`, because `json.dumps` cannot encode `Decimal`.

The server computes the total. `parse_order` returns only `customer`, `items` and `total`, so a `total` or `status` sent by the client is dropped. `qty` must be an integer above 0 and `price` a number of 0 or more. Booleans are rejected, because in Python `True` is an `int`.

## What the Lambda runtime really is

The code works, but I wanted to know what it ran on. `probe/run.sh` deploys a throwaway function that reports its own environment. I grepped the five user-guide pages I checked for `lambda`, `runtime` and `filesystem` and got 0 matches, so none of them describe the Lambda runtime. The table below is what I observed, not documented behavior.

| What I looked at | What the function reported |
|---|---|
| Python | `3.12.0 ... [CPython 3.12.0 with rustc 1.99.1 (58cf8f9c3 2026-10-13)]`, at `/var/lang/bin/python3.12` |
| CPU | `platform.machine()` = `x86_64`, while `uname -m` on my Mac says `arm64` |
| `boto3` | version `1.0.0`, from `/var/runtime/boto3`. Public names: `Session`, `client`, `resource`, `session`, `setup_default_session` |
| Libraries in `/var/runtime` | `boto3`, `botocore`, `dateutil`, `jmespath`, `s3transfer`, `urllib3` |
| `requests`, `numpy` | `ModuleNotFoundError` |
| `os.listdir('/var/task')` | works, shows only my file |
| `os.listdir('/')`, `open('/etc/passwd')` | `OSError: [Errno 38] a Lambda function in this emulator has no host filesystem to reach` |
| Environment | `AWS_LAMBDA_FUNCTION_NAME`, `AWS_LAMBDA_FUNCTION_MEMORY_SIZE=128`, `AWS_LAMBDA_RUNTIME_API=127.0.0.1:9001`, `LAMBDA_TASK_ROOT=/var/task` |

A third-party post on AWS Builder Center describes the SDK as a shim: the runtimes inside the emulator ["are not the real interpreters, and the AWS SDK inside them is a shim"](https://builder.aws.com/content/3MVTQ98tCPXlTbUlAS6JPLKMNQN/how-to-test-aws-lambda-locally-using-aws-emulator). My probe reported `boto3` version `1.0.0` at `/var/runtime/boto3/__init__.py`, and I did not check its implementation. My handler only needs `boto3.resource("dynamodb").Table(...)` with `put_item`, `get_item` and `scan`, and those work, but I tried nothing beyond that, such as `boto3.dynamodb.conditions`.

Dependencies are the next question. The probe could not import `requests` or `numpy`, and it reported `/var/task`, where the zip is unpacked, first on `sys.path`. My inference is that packaging a pure-Python dependency into the zip is worth trying, though I did not test packaged dependencies or native extensions.

The probe reported `x86_64`, while the Mac host reported `arm64`. I did not test native extensions or any architecture-dependent behavior, so those two strings alone do not tell you how such code runs.

For the filesystem, the [security guide](https://docs.aws.amazon.com/emulator/latest/userguide/security.html) warns that function code is not isolated from your machine. In my Docker-on-macOS probe, `os.listdir('/')` and `open('/etc/passwd')` returned `Errno 38`, while listing `/var/task` succeeded. Two failed calls do not make a security boundary. Run only code you trust. Do not use the emulator to test security.

## Latency, with a warning

Numbers from `curl` (`time_total`, a new TLS connection each time) and from the probe, one run each:

| Call | Time |
|---|---|
| First request after deploy (`POST /orders`) | 238 ms |
| Next `POST /orders` | 9.4 ms |
| `GET /orders`, 10 warm calls | 8.0 to 9.4 ms |
| `GET /orders/{id}` | 7.6 ms |
| `400` from validation | 5.7 ms |
| Route that does not exist (answered by the gateway) | 1.9 ms |
| Direct `lambda invoke`: first / next four / after `update-function-code` | 267 ms / 9.1 to 10.1 ms / 264 ms |

The probe reports module age. It rose from 0.231 s on the first invoke to 0.270 s on the fifth, which fits a loaded module being reused. After the code update the age was 0.234 s and the log-stream name changed, which fits a fresh initialization. Both readings are my inference. Neither shows that AWS cold starts behave the same way.

These are local numbers on one laptop, one run each, not a benchmark. Do not compare them with AWS. They are good for one thing: feeling the loop of edit, deploy, call in seconds.

## Clean up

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

State lives in memory, so `Ctrl+C` on the emulator also drops everything. `deploy.sh` expects a fresh emulator, so run `destroy.sh` before running it again.

## Where it differs, as far as my logs show

I did not run the same steps on real AWS, so I compare only what my logs show:

1. The Lambda runtime reported a shim `boto3` 1.0.0 and `x86_64` on an arm64 host. The two host-filesystem operations I tried returned `Errno 38` (runtime section above).
2. The API endpoint is a local HTTPS URL on its own port, signed by the emulator's own CA, so `curl` needs `--cacert`.

One limit is in my code, not the emulator: `GET /orders` is a DynamoDB `Scan` that returns one page. That is fine for a lab. Once the table grows, follow `LastEvaluatedKey` or switch to a Query.

<!-- sources:
evidence/aws-emulator/2026-12-21/00-version.txt (emulator 1.0.1344, 2026.12.20)
evidence/aws-emulator/2026-12-21/20-deploy.log (deploy 8.04 s real)
evidence/aws-emulator/2026-12-21/20-curl.log (201/404/400 outputs, cold 0.238 s, warm timings)
evidence/aws-emulator/2026-12-21/20-pytest.log (10 passed)
evidence/aws-emulator/2026-12-21/20-destroy.log
evidence/aws-emulator/2026-12-21/20-failure-no-permission.log (500, get-policy, emulator log line, 200 after add-permission)
evidence/aws-emulator/2026-12-21/20-lambda-runtime.log (probe output, invoke timings, docs grep, security page quote)
evidence/aws-emulator/2026-12-21/20-decimal-check.log (float vs Decimal, boto3 TypeError)
evidence/aws-emulator/2026-12-21/10-lambda-observation.log (role/any accepted, host uname -m arm64)
Lab code: ~/Code/aws-emulator-labs/02-serverless-api/ (README.md, deploy.sh, destroy.sh, src/app.py, tests/test_api.py, probe/)
https://docs.aws.amazon.com/emulator/latest/userguide/
https://docs.aws.amazon.com/emulator/latest/userguide/security.html
https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-develop-integrations-lambda.html
https://builder.aws.com/content/3MVTQ98tCPXlTbUlAS6JPLKMNQN/how-to-test-aws-lambda-locally-using-aws-emulator
-->

## This post on other sites

* [AWS Builder Center](https://builder.aws.com/content/3NxKf5zpzaMq4gb5UnJp9Yi8ZnR/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator)
* [Viblo](https://viblo.asia/p/orders-api-serverless-trong-8-giay-khong-can-tai-khoan-aws-lambda-http-api-va-dynamodb-tren-aws-emulator-ZoJjea7Z4Y7): Vietnamese version
* [X Article](https://x.com/leebin89/article/2134909376527995111)
