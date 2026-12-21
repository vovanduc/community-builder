---
channel: X Article (@leebin89)
source: ../../../drafts/2026-12-21-aws-emulator-bai-2-en.md
cover: cover.png (1500x600)
status: draft
---

# A serverless Orders API in 8 seconds, no AWS account: Lambda, HTTP API and DynamoDB on AWS Emulator

[VIDEO: video-16x9.mp4]

`deploy.sh` created an IAM role, a DynamoDB table, a Lambda function, an HTTP API with three routes and a permission in 8.0 seconds wall-clock on my Mac. No AWS account, no AWS credentials, nothing billed.

Then `curl` returned a 201. The whole pytest suite (10 tests, over HTTPS, against the real endpoint) finished in 0.15 seconds.

This is part 2 of a series on AWS Emulator, the official local emulator of the AWS APIs. Part 1 installs it. I ran everything here on 2026-12-21 against version 1.0.1344, in the Docker image, on an Apple-silicon Mac. One section deserves a careful read if you plan to depend on the emulator: the Lambda runtime. I probed it, and it is not what I assumed.

## What we build

**One Lambda function, `orders-api` (Python 3.12), sits behind an API Gateway HTTP API and stores orders in a DynamoDB table called `orders`.**

[IMAGE: part-2-architecture.png]

There are three routes. `POST /orders` returns 201 plus the new order with `status=PENDING`, or 400 with a message. `GET /orders` returns the list. `GET /orders/{orderId}` returns the order or a 404.

The dotted arrow from the resource policy is the easy one to forget. Here is `POST /orders` end to end:

[IMAGE: part-2-post-orders.png]

## What deploy.sh does

**It is plain AWS CLI in five steps: role, table, function, HTTP API, permission.** The permission is the step that bites, so here it is:

[CODE: bash]

```bash
aws lambda add-permission --function-name "$FN" --statement-id apigw-invoke \
  --action lambda:InvokeFunction --principal apigateway.amazonaws.com \
  --source-arn "arn:aws:execute-api:$REGION:$ACCOUNT:$API_ID/*/*"
```

Two details are worth a note. From the CLI you cannot leave out `--payload-format-version` on the integration. The API Gateway docs say you must specify it (`1.0` or `2.0`) when you create a Lambda integration with the CLI, CloudFormation or an SDK. I use `2.0`, so the handler reads `event["routeKey"]`.

The other detail is the `$default` stage. It is why the URL has no stage prefix: it is just `https://127.0.0.1:9402/orders`. Each HTTP API takes its own port from the range you published, and mine got 9402.

About the IAM role: I wrote the policy as I would for real AWS, and I did not test whether the emulator enforces it. In part 1, `create-function` accepted `arn:aws:iam::000000000000:role/any`, a role I never created. So the role here is practice. The emulator did not demand it.

## Try it

**`curl` ignores `AWS_CA_BUNDLE`, so pass the emulator's CA yourself.**

[CODE: bash]

```bash
API=$(cat 02-serverless-api/.api-url)
curl -i --cacert "$AWS_CA_BUNDLE" -X POST "$API/orders" -H 'content-type: application/json' \
  -d '{"customer":"an","items":[{"sku":"A1","qty":2,"price":9.5},{"sku":"B2","qty":1,"price":5}]}'
```

[CODE: text]

```text
HTTP/1.1 201 Created
Content-Type: application/json

{"customer": "an", "items": [...], "total": 24, "orderId": "a58cefc0-93ee-4405-9828-970243ac2c14", "status": "PENDING", "createdAt": "2026-12-21T03:35:40Z"}
```

The Lambda computed `total`: 2 x 9.5 + 1 x 5 = 24. `GET /orders/does-not-exist` returns `404 {"message": "order not found"}`, and a body without `items` returns `400 {"message": "items must be a non-empty list"}`.

One detail helps when you debug. My 404 has a space after the colon, because that is what Python's `json.dumps` writes. A request to a route that does not exist, `DELETE /orders/x`, returns `{"message":"Not Found"}` without the space. The gateway answered that one and never called the Lambda. So the body format tells you who answered.

## The failure on purpose: forget the permission

**Deploy without the last step and every route returns 500 with a body that says nothing.**

[CODE: bash]

```bash
SKIP_PERMISSION=1 02-serverless-api/deploy.sh
curl -i --cacert "$AWS_CA_BUNDLE" "$(cat 02-serverless-api/.api-url)/orders"
```

[CODE: text]

```text
HTTP/1.1 500 Internal Server Error
{"message":"Internal Server Error"}
```

Two places hold the real answer. First, the function's resource policy is empty:

[CODE: text]

```text
$ aws lambda get-policy --function-name orders-api
An error occurred (ResourceNotFoundException) when calling the GetPolicy operation: The resource you requested does not exist.
```

Second, the emulator's own log has one line for that request. It names the route, the function and the reason:

[CODE: text]

```text
refusing an invoke: this route's function allows the gateway no invocation for it, so none was made
route_key: GET /orders
function: arn:aws:lambda:us-east-1:000000000000:function:orders-api
```

Add the permission with `aws lambda add-permission`, repeat the GET, and it returns 200 with `[]`.

## Tests against the real endpoint

**Nothing in the tests is mocked.** They read `.api-url`, trust the emulator's CA and call the API over HTTPS:

[CODE: python]

```python
@pytest.fixture(scope="session")
def api():
    base = URL_FILE.read_text().strip()  # written by deploy.sh
    session = requests.Session()
    session.verify = os.environ["AWS_CA_BUNDLE"]  # the emulator's self-signed CA
    session.base_url = base
    return session
```

[CODE: text]

```text
$ .venv/bin/pytest 02-serverless-api/tests -q
..........                                                               [100%]
10 passed in 0.15s
```

The ten tests cover create, get, list, a 404 for an unknown id, and 400 for five bad bodies plus a non-JSON body. Every request goes through HTTPS, API Gateway, the integration, the Lambda and DynamoDB. A missing permission or a wrong route key turns the suite red. A unit test of `parse_order` alone would pass in both cases.

## Money: Decimal, and the server decides the total

**`app.py` follows two rules: do not trust floats, and do not trust the client.**

In Python, `3 * 0.1` is `0.30000000000000004` and `3 * Decimal('0.1')` is `0.3`. So the handler uses `json.loads(raw, parse_float=Decimal)`, which keeps `0.1` exact from the first byte. boto3's serializer refuses floats anyway (`TypeError: Float types are not supported. Use Decimal types instead.`), and the order for 3 x 0.1 came back with `"total": 0.3`.

The server computes the total. `parse_order` returns only `customer`, `items` and `total`, so a `total` or `status` sent by the client is dropped. `qty` must be an integer above 0 and `price` a number of 0 or more. Booleans are rejected, because in Python `True` is an `int`.

## What the Lambda runtime really is

**I grepped the five user-guide pages I checked for `lambda`, `runtime` and `filesystem` and got 0 matches, so the table below is what I observed, not documented behavior.** `probe/run.sh` deploys a throwaway function that reports its own environment.

[CODE: text]

```text
Python      3.12.0, CPython with rustc 1.99.1, at /var/lang/bin/python3.12
CPU         platform.machine() = x86_64   (uname -m on my Mac says arm64)
boto3       version 1.0.0, from /var/runtime/boto3
/var/runtime  boto3, botocore, dateutil, jmespath, s3transfer, urllib3
requests, numpy   ModuleNotFoundError
os.listdir('/')   OSError: [Errno 38] a Lambda function in this emulator has no host filesystem to reach
env         AWS_LAMBDA_FUNCTION_MEMORY_SIZE=128, AWS_LAMBDA_RUNTIME_API=127.0.0.1:9001
```

A third-party post on AWS Builder Center describes the SDK inside the runtimes as a shim. My probe reported `boto3` version `1.0.0`, and I did not check its implementation. My handler only needs `put_item`, `get_item` and `scan` on a table resource, and those work. I tried nothing beyond that, such as `boto3.dynamodb.conditions`.

I did not test packaged dependencies or native extensions. The probe showed `/var/task`, where the zip is unpacked, first on `sys.path`, so packaging a pure-Python dependency into the zip is worth trying. That is an inference.

The security guide warns that function code is not isolated from your machine. In my probe, `os.listdir('/')` and an `open()` of the host's password file returned `Errno 38`, while listing `/var/task` worked. Two failed calls do not make a security boundary. Run only code you trust.

## Latency, with a warning

**These are local numbers on one laptop, one run each. They are not a benchmark and you should not compare them with AWS.**

[CODE: text]

```text
First POST /orders after deploy      238 ms
Next POST /orders                    9.4 ms
GET /orders, 10 warm calls           8.0 to 9.4 ms
GET /orders/{id}                     7.6 ms
400 from validation                  5.7 ms
Unknown route (gateway answers)      1.9 ms
lambda invoke, first / next four     267 ms / 9.1 to 10.1 ms
after update-function-code           264 ms
```

The probe's module age rose from 0.231 s on the first invoke to 0.270 s on the fifth, which fits a loaded module being reused. After the code update it dropped to 0.234 s and the log-stream name changed. I read both as inference. Neither shows that AWS cold starts behave the same way. What these numbers do show is the loop: edit, deploy, call, all in seconds.

## Where it differs, as far as my logs show

I did not run the same steps on real AWS, so I compare only what my logs show. The Lambda runtime reported a shim `boto3` and `x86_64` on an arm64 host. The API endpoint is a local HTTPS URL on its own port, signed by the emulator's own CA.

One limit is in my code, not the emulator: `GET /orders` is a DynamoDB `Scan` that returns one page. That is fine for a lab. Once the table grows, follow `LastEvaluatedKey` or switch to a Query.

## Full write-up

The long version has all five deploy steps, the money checks and the cleanup output:

- DEV.to: https://dev.to/vovanduc/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator-5cj1
- Lab repo (folder `02-serverless-api/`): https://github.com/vovanduc/aws-emulator-labs

Next in the series: three permission mistakes that pass the first call.
