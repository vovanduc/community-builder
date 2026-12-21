---
channel: X Article (@leebin89)
source: ../../../drafts/2026-12-21-aws-emulator-bai-3-en.md
cover: cover.png (1500x600)
status: draft
---

# Three permission mistakes that pass the first call on AWS Emulator

[VIDEO: video-16x9.mp4]

Three mistakes I made on purpose in this lab returned success on the call that caused them. `sns publish` printed a message ID. `events put-events` reported `FailedEntryCount: 0`. `stepfunctions create-state-machine` printed an ARN.

In the SNS and EventBridge cases the message never arrived. SNS logged a warning. EventBridge logged one too, plus a `FailedInvocations` datapoint of 1.0. The state machine failed later, when an execution tried to use its role and the emulator refused the assume-role call.

This is part 3 of a series on AWS Emulator, the official local emulator of the AWS APIs. Part 2 built a small Orders API on it. This part makes the same app event-driven and breaks it. I ran everything on 2026-12-21 against version 1.0.1344, in the Docker image, on an Apple-silicon Mac.

## What changes from part 2

**After saving the order as PENDING, the Lambda puts an `OrderPlaced` event on an EventBridge bus, and a chain of services takes it from there.** A rule sends the event to an SQS queue, `order-intake`. An EventBridge Pipe reads the queue and starts a Step Functions state machine, `order-workflow`. The workflow calls two Lambdas, updates the order in DynamoDB to CONFIRMED or REJECTED, then publishes to an SNS topic that fans out to two queues.

[IMAGE: part-3-event-flow.png]

The rules are small on purpose. The server computes `total` and ignores any `total` the client sends. `charge-payment` declines a total above 1000. `reserve-stock` touches no stock and only marks the step.

[IMAGE: part-3-order-status.png]

The two self-loops are the idempotency story, and I come back to them below.

## The limit I hit: three calls deep

**My first design wired an EventBridge rule straight to a Step Functions state machine, and every task failed.** I probed two task types, a Lambda invocation and a DynamoDB update. Both executions ended like this:

[CODE: text]

```text
{"status":"FAILED","error":"States.Runtime","cause":"the 'Invoke' call of Lambda would be made from a chain of in-process calls already 3 deep, which is as deep as this emulator carries one, so nothing was run for it"}
```

That chain started at the HTTP API: HTTP API, `orders-api`, `PutEvents`, rule, state machine, task. When I invoked `orders-api` directly with `aws lambda invoke`, there was one call less, and both executions ended SUCCEEDED. Because the DynamoDB task failed the same way, the limit is not about Lambda.

I fetched all 15 pages of the user guide's table of contents. None contains "depth", "nested", "in-process" or "chain of", and I found no setting for it. So treat it as an observation about version 1.0.1344, not as documented behavior. I did not test what real AWS does here.

The design that works puts a queue between the rule and the state machine. The Pipe reads the queue and starts the workflow. My reading is that the Pipe starts a fresh chain on the emulator, which is an inference because I did not look inside it. One side effect: the Pipe hands the state machine a batch, so the execution input is an array and the first state takes element 0.

## Run it

**`deploy.sh` is plain AWS CLI in eight steps, and `demo.sh` posts two orders.**

[CODE: bash]

```bash
cd 03-event-driven
./deploy.sh
./demo.sh
```

An order of 39.98 went PENDING on the first poll and CONFIRMED on the second. It passed through ExtractOrder, ReserveStock, ChargePayment, PaymentOk?, Confirm and NotifyConfirmed, and both queues got `{"orderId":"df0729ad-...","status":"CONFIRMED"}`. An order of 1501 ended REJECTED, and both queues got `"reason":"total 1501 is above the 1000 limit"`.

These are single runs. They sketch the flow and do not measure latency.

**Idempotency is a conditional update.** A standard SQS queue delivers every message at least once, so the workflow could start twice for the same order. `Confirm` only updates an order that is still PENDING:

[CODE: json]

```json
"UpdateExpression": "SET #s = :s",
"ConditionExpression": "attribute_exists(orderId) AND #s = :pending",
"Catch": [{ "ErrorEquals": ["DynamoDB.ConditionalCheckFailedException"], "Next": "AlreadyProcessed" }]
```

To test it, `demo.sh` starts the workflow a second time by hand for the confirmed order. I did not see SQS redeliver anything, so this tests the guard and not the redelivery:

[CODE: text]

```text
{"status":"SUCCEEDED"}
    TaskFailed: DynamoDB.ConditionalCheckFailedException
    ended in: AlreadyProcessed
{"status":"CONFIRMED"}
```

The `Catch` routes the second run to `AlreadyProcessed` and the order stays CONFIRMED. Two shortcuts are in the code and the README: the ASL has no `Retry` blocks, and `orders-api` saves the order and then calls `PutEvents` without an outbox, so a failure between the two leaves the order PENDING.

## Break and fix: three permission mistakes

**Each case builds a working path with one piece of permission missing, shows what happens, then adds the piece.** `break-and-fix.sh` uses its own `bf-*` resources, so it does not touch the deployed app.

**Case 1: SNS to SQS.** I subscribed a queue to a topic, published `before-fix`, and received nothing. The emulator log has the reason:

[CODE: text]

```text
the subscribed queue's policy does not allow this service to send it a message, so the notification is withheld
```

The fix is a queue policy that lets the SNS service principal send, limited to this topic:

[CODE: bash]

```bash
queue_policy() { jq -nc --arg q "$1" --arg s "$2" --arg src "$3" \
  '{Policy:({Version:"2012-10-17",Statement:[{Effect:"Allow",Principal:{Service:$s},Action:"sqs:SendMessage",Resource:$q,Condition:{ArnEquals:{"aws:SourceArn":$src}}}]}|tojson)}'; }
```

After the fix, `after-fix` arrived. `before-fix` never did.

**Case 2: the state machine role.** I made a role that trusted `lambda.amazonaws.com` and gave it to a one-task state machine. Creation worked. Starting an execution failed when the first task needed the role:

[CODE: text]

```text
{"status":"FAILED","error":"States.TaskFailed","cause":"The principal states.amazonaws.com is not authorized to assume the provided role. (role: arn:aws:iam::000000000000:role/bf-sfn-role)"}
```

This case is late rather than silent. The fix is `iam update-assume-role-policy` with `states.amazonaws.com` as the trusted service, after which a new execution returned SUCCEEDED.

**Case 3: EventBridge to SQS.** A rule on a custom bus targets a queue that has no policy for `events.amazonaws.com`. `PutEvents` returned `FailedEntryCount` 0, which means the bus accepted the event. Delivery to the target comes later, and nothing arrived. The metric shows it:

[CODE: text]

```text
$ aws cloudwatch get-metric-statistics --namespace AWS/Events --metric-name FailedInvocations ...
[{"Sum":1.0,"Timestamp":"2026-12-21T10:53:00+07:00"}]
```

The emulator log says: `an EventBridge delivery was withheld: the queue's own policy does not allow this service to send it a message`. The fix is the same as case 1, with `events.amazonaws.com` as the principal and the rule's ARN as `aws:SourceArn`. The event sent before the fix is gone.

The habit I take from these cases: add an alarm or a test on delivery, because the API call that creates the mistake will not tell you.

## How far to trust this

**The user guide says the emulator does not evaluate IAM and resource-based policies the way AWS does.** The security page adds that a request AWS denies might succeed in the emulator and a request AWS allows might fail. In part 2, `create-function` accepted a role that did not exist.

On version 1.0.1344, the SNS and EventBridge cases withheld delivery and logged a warning, while the state-machine case failed its execution with a role-assumption error. None of this shows that my policies are right for real AWS, because I did not run any of it there. Use the emulator to learn where to look, then check permissions on real AWS.

## Tests with bounded polling

**The workflow is asynchronous, so a test cannot assert right after the POST, and a bare `while` loop would hang the job if the workflow broke.** The wait has a deadline:

[CODE: python]

```python
TIMEOUT = 30  # seconds to wait for the workflow to leave PENDING

def wait_for_final_status(api, order_id):
    deadline, seen = time.time() + TIMEOUT, None
    while time.time() < deadline:
        seen = requests.get(f"{api}/orders/{order_id}", verify=CA).json()["status"]
        if seen != "PENDING":
            return seen
        time.sleep(1)
    pytest.fail(f"order {order_id} still {seen} after {TIMEOUT}s")
```

Six tests: a small order is confirmed, an order above 1000 is rejected, a forged `total=1` is replaced by the server's 1500, each queue gets exactly one message per order, and a bad body gets 400. The run:

[CODE: text]

```text
$ ../.venv/bin/pytest tests -q
......                                                                   [100%]
6 passed in 7.52s
```

The repo also has a GitHub Actions workflow. On `ubuntu-latest` it installs the amd64 `.deb`, starts the emulator, checks that `aws sts get-caller-identity` returns account `000000000000` (any other account would mean the job is talking to real AWS), then runs labs 02 and 03. One run passed: the `labs` job took 2m12s, lab 02 reported `10 passed in 0.57s` and lab 03 reported `6 passed in 8.13s`.

## What this does not show

**This is the emulator, not AWS.** The demos ran on version 1.0.1344 on one Mac, and CI shows the tests passing on Linux x86_64. I ran none of this on real AWS. The three-deep limit and the permission failures are what I saw on the emulator, and I don't know how real AWS behaves in those spots.

On the app side, `reserve-stock` is a placeholder, there is no `Retry`, there is no outbox between the save and `PutEvents`, and `GET /orders` reads one `Scan` page. The lab is a worked example of the wiring and it is not production code.

## Full write-up

The long version has the full ASL, the cleanup output and the other two parts of the series:

- DEV.to: https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4
- Lab repo (folder `03-event-driven/`): https://github.com/vovanduc/aws-emulator-labs
