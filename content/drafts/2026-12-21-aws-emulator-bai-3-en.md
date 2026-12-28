---
title: "Three permission mistakes that pass the first call on AWS Emulator: an event-driven Orders app with EventBridge, Step Functions and SNS"
date: 2026-12-21
topic: event-driven × AWS Emulator — EventBridge, SQS, EventBridge Pipes, Step Functions, SNS, plus three IAM/resource-policy mistakes reproduced and fixed
status: published
published: 2026-12-21
url: https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4
serves: [aws-cb]
canonical_hub: DEV.to
series: "AWS Emulator series, part 3"
tags: [aws, serverless, eventdriven, python]
code_rev: ""
---

# Three permission mistakes that pass the first call on AWS Emulator: an event-driven Orders app with EventBridge, Step Functions and SNS

*Part 3 of a series on [AWS Emulator](https://docs.aws.amazon.com/emulator/latest/userguide/), the official local emulator of the AWS APIs. [Part 2](https://dev.to/vovanduc/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator-5cj1) built a small Orders API on it. This part makes the same app event-driven and breaks it on purpose.*

Three mistakes I made on purpose in this lab returned success on the call that caused them. `sns publish` printed a message ID. `events put-events` reported `FailedEntryCount: 0`. `stepfunctions create-state-machine` printed an ARN. In the SNS and EventBridge cases the message never arrived. SNS logged a warning. EventBridge logged one too, plus a `FailedInvocations` datapoint of `1.0`. The state machine failed later, when an execution tried to use its role and the emulator refused the assume-role call.

I found the call-chain limit while trying a simpler design. My first design wired an EventBridge rule straight to a Step Functions state machine. Both task types I probed (a Lambda invocation and a DynamoDB update) failed with a message about "a chain of in-process calls already 3 deep". That limit is why the final design has an SQS queue and an EventBridge Pipe in the middle.

I ran everything below on 2026-12-21 against AWS Emulator `1.0.1344` (released 2026-12-20), in the Docker image, on an Apple-silicon Mac. The code is in the lab repo: [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), folder `03-event-driven/`. Nothing here needs an AWS account.

## What changes from part 2

The HTTP API, the `orders-api` Lambda and the `orders` table stay. After saving the order as `PENDING`, the Lambda now calls `PutEvents` with an `OrderPlaced` event on a custom bus called `orders`. A rule sends that event to an SQS queue, `order-intake`. An EventBridge Pipe reads the queue and starts a Step Functions state machine, `order-workflow`. The workflow calls two Lambdas, then updates the order in DynamoDB to `CONFIRMED` or `REJECTED`, then publishes to an SNS topic that fans out to two queues.

```mermaid
flowchart LR
    C["Client<br/>curl / pytest"] -->|"POST /orders"| G["HTTP API<br/>orders-api"]
    G --> L["Lambda<br/>orders-api"]
    L -->|"PutItem<br/>status PENDING"| D[("DynamoDB<br/>orders")]
    L -->|"PutEvents<br/>OrderPlaced"| B["EventBridge bus<br/>orders"]
    B -->|"rule order-placed"| I["SQS<br/>order-intake"]
    I -->|"EventBridge Pipe<br/>intake-to-workflow"| S["Step Functions<br/>order-workflow"]
    S --> R["Lambda<br/>reserve-stock"] --> P["Lambda<br/>charge-payment"] --> Q{"paid = true?"}
    Q -->|"yes"| OK["DynamoDB updateItem<br/>CONFIRMED"]
    Q -->|"no"| NO["DynamoDB updateItem<br/>REJECTED"]
    OK --> N["SNS<br/>order-events"]
    NO --> N
    N --> E["SQS<br/>order-email"]
    N --> A["SQS<br/>order-analytics"]
```

The business rules are small on purpose. The server computes `total` from `items` and ignores any `total` the client sends. `charge-payment` declines a total above 1000. `reserve-stock` touches no stock and only marks the step. Here is how the order status moves, including the case where a Lambda step fails:

```mermaid
stateDiagram-v2
    [*] --> PENDING: POST /orders saves the order
    PENDING --> CONFIRMED: paid, conditional update
    PENDING --> REJECTED: total above 1000 or a step failed
    CONFIRMED --> CONFIRMED: second run, AlreadyProcessed
    REJECTED --> REJECTED: second run, AlreadyProcessed
    CONFIRMED --> [*]
    REJECTED --> [*]
```

The two self-loops are the idempotency story. More on them below.

## The limit I hit: three calls deep

`chain-depth-limit.sh` reproduces it on a deployed app. It adds a rule that sends the same `OrderPlaced` event straight to two one-step state machines, one with a Lambda task and one with a DynamoDB `updateItem` task. Then it tries two chains.

Chain A starts from the HTTP API: HTTP API, `orders-api`, `PutEvents`, rule, state machine, task. Both executions failed:

```text
depth-probe-lambda     {"status":"FAILED","error":"States.Runtime","cause":"the 'Invoke' call of Lambda would be made from a chain of in-process calls already 3 deep, which is as deep as this emulator carries one, so nothing was run for it"}
depth-probe-dynamodb   {"status":"FAILED","error":"States.Runtime","cause":"the 'UpdateItem' call of DynamoDB would be made from a chain of in-process calls already 3 deep, which is as deep as this emulator carries one, so nothing was run for it"}
```

Chain B is the same, except I invoke `orders-api` directly with `aws lambda invoke`, so there is no HTTP API in front. One call less, and both executions ended `SUCCEEDED`. Because the DynamoDB task fails the same way, the limit is not about Lambda.

I searched for this. The user guide lists 15 pages in its table of contents, and I fetched all of them today. None contains "depth", "nested", "in-process" or "chain of". I also found no setting for it. So treat it as an observation about version `1.0.1344`, not as documented behavior. I did not test what real AWS does here, and I make no claim about it.

The design that works on the emulator puts a queue between the rule and the state machine. The rule writes to `order-intake`, and an [EventBridge Pipe](https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-pipes.html) reads the queue and starts `order-workflow`. With that in place the full workflow ran from a request that came through the HTTP API, which is the same entry point that failed in chain A. My reading is that the Pipe starts a fresh chain on the emulator. That is an inference, since I did not look inside the emulator.

A side effect: the Pipe hands the state machine a batch, an array. The execution input in my log is `[{"orderId":"df0729ad-...","customer":"an","total":39.98}]`, so the first state, `ExtractOrder`, takes element 0.

## Deploy and run

![Terminal: an order of 39.98 goes from PENDING to CONFIRMED and lands in the email queue, an order of 1501 ends REJECTED with the reason](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/03-event-driven.gif)

*Two orders through the workflow. Recorded with [vhs](https://github.com/charmbracelet/vhs) on a fresh emulator.*

You need Docker, Bash, AWS CLI v2, curl, jq, zip and the repo's Python virtual environment. The repository README covers the setup. From the lab repo root, run `emulator/start.sh 9297` in one terminal and leave it running. In another terminal, run `source emulator/env.sh 9297` with the same port. Then:

```bash
cd 03-event-driven
./deploy.sh
./demo.sh
```

`deploy.sh` is plain AWS CLI in eight steps, and its output shows the order:

```text
== 1. IAM roles
== 2. DynamoDB table orders
== 3. SNS topic order-events -> SQS order-email, order-analytics
== 4. Lambda functions (python3.12)
== 5. Step Functions state machine order-workflow
== 6. EventBridge bus orders + rule -> SQS order-intake
== 7. EventBridge Pipe order-intake -> state machine (breaks the call chain, see README)
== 8. HTTP API orders-api

Done. API endpoint: https://127.0.0.1:9342
```

The roles come first because every later step names one. There are four, each trusted by one service: `orders-api-role` and `workflow-lambda-role` for Lambda, `order-workflow-role` for Step Functions, and `intake-pipe-role` for Pipes, which the Pipe uses to read the queue and start executions.

`demo.sh` posts a 39.98 order and a 1501 order, polls until the status leaves `PENDING`, and prints the execution history and the contents of both queues. Trimmed output for the first order:

```text
$ POST https://127.0.0.1:9342/orders   {"customer":"an","items":[{"sku":"A1","qty":2,"price":19.99}]}
{"orderId":"df0729ad-cb36-45c9-bdb2-20bc394ca235",... "total":39.98,"status":"PENDING",...}
  poll 1: PENDING
  poll 2: CONFIRMED
-- states it went through:
    ExtractOrder
    ReserveStock
    ChargePayment
    PaymentOk?
    Confirm
    NotifyConfirmed
  order-email:
    {"orderId":"df0729ad-cb36-45c9-bdb2-20bc394ca235","status":"CONFIRMED"}
  order-analytics:
    {"orderId":"df0729ad-cb36-45c9-bdb2-20bc394ca235","status":"CONFIRMED"}
```

The first poll returned `PENDING` and the second returned `CONFIRMED`. The script sleeps one second between polls that still show `PENDING`. The log does not measure end-to-end latency. The 1501 order went `PENDING` then `REJECTED` the same way. It passed through `Reject` and `NotifyRejected`, and both queues got `"reason":"total 1501 is above the 1000 limit"`. Single runs. A sketch of the flow, not a latency figure.

## The state machine

The workflow is one ASL file, `statemachine.asl.json`. `deploy.sh` fills in the region and account with `sed`. It uses service integrations instead of glue code: Lambda `invoke`, DynamoDB `updateItem` and SNS `publish` are all tasks in the definition. A Lambda step, trimmed:

```json
"ReserveStock": {
  "Type": "Task",
  "Resource": "arn:aws:states:::lambda:invoke",
  "Parameters": {
    "FunctionName": "arn:aws:lambda:__REGION__:__ACCOUNT__:function:reserve-stock",
    "Payload.$": "$"
  },
  "OutputPath": "$.Payload",
  "Next": "ChargePayment",
  "Catch": [
    {
      "ErrorEquals": [
        "States.ALL"
      ],
      "ResultPath": "$.error",
      "Next": "RejectOnError"
    }
  ]
}
```

If a Lambda step fails, `RejectOnError` sends the order to `Reject`, so it does not sit in `PENDING` forever. I did not trigger that path in any run, so it is in the definition and untested.

The part I did exercise is idempotency. A standard SQS queue [delivers every message at least once, and more than one copy might arrive](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues.html). The Pipe reads from one, so the workflow could start twice for the same order. `Confirm` is a conditional update:

```json
"Confirm": {
  "Type": "Task",
  "Resource": "arn:aws:states:::dynamodb:updateItem",
  "Parameters": {
    "TableName": "orders",
    ...
    "UpdateExpression": "SET #s = :s",
    "ConditionExpression": "attribute_exists(orderId) AND #s = :pending",
    ...
  },
  "ResultPath": null,
  "Next": "NotifyConfirmed",
  "Catch": [
    {
      "ErrorEquals": [
        "DynamoDB.ConditionalCheckFailedException"
      ],
      "Next": "AlreadyProcessed"
    }
  ]
}
```

`Reject` has the same condition. To test it, `demo.sh` starts the workflow a second time by hand for the confirmed order. I did not see SQS redeliver anything, so this tests the guard and not the redelivery:

```text
{"status":"SUCCEEDED"}
    TaskFailed: DynamoDB.ConditionalCheckFailedException
    ended in: AlreadyProcessed
{"status":"CONFIRMED"}
```

The second run fails the condition, the `Catch` routes it to `AlreadyProcessed`, and the order stays `CONFIRMED`. By the definition it never reaches the SNS publish, so no second notification should go out. I did not count the queue messages after the duplicate run. Two shortcuts are in the code and the README: the ASL has no `Retry` blocks, and `orders-api` saves the order and then calls `PutEvents` without an outbox, so a failure between the two leaves the order `PENDING`.

## Break and fix: three permission mistakes

![Terminal: sns publish succeeds but receive-message prints null, then the queue policy is added and the next message arrives](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/03-break-and-fix.gif)

*Case 1 below, recorded: the publish succeeds both times, and only the second message arrives.*

`break-and-fix.sh` uses its own `bf-*` resources, so it does not touch the deployed app. Each case builds a working path with one piece of permission missing, shows what happens, then adds the piece.

| # | Mistake | What the caller sees | Where the evidence is |
|---|---|---|---|
| 1 | SQS queue has no policy for `sns.amazonaws.com` | `subscribe` and `publish` succeed | emulator log WARN |
| 2 | State machine role does not trust `states.amazonaws.com` | `create-state-machine` succeeds | the execution: `FAILED` |
| 3 | SQS queue has no policy for `events.amazonaws.com` | `PutEvents` returns `FailedEntryCount: 0` | emulator log WARN and the rule's `FailedInvocations` metric |

**Case 1, SNS to SQS.** I subscribed a queue to a topic, published `before-fix`, and received nothing. The script's receive call printed `"nothing arrived"`. The emulator log has the reason:

```text
the subscribed queue's policy does not allow this service to send it a message, so the notification is withheld
```

The fix is a queue policy that lets the SNS service principal send, limited to this topic. The same helper in the script builds the policy for cases 1 and 3:

```bash
queue_policy() { jq -nc --arg q "$1" --arg s "$2" --arg src "$3" \
  '{Policy:({Version:"2012-10-17",Statement:[{Effect:"Allow",Principal:{Service:$s},Action:"sqs:SendMessage",Resource:$q,Condition:{ArnEquals:{"aws:SourceArn":$src}}}]}|tojson)}'; }
```

After the fix, `after-fix` arrived. `before-fix` never did. The script's own comment says SNS does not retry it, and I saw no retry in this run.

**Case 2, the state machine role.** I made a role that trusted `lambda.amazonaws.com` and gave it to a one-task state machine. Creation worked. Starting an execution failed when the first task needed the role:

```text
{"status":"FAILED","error":"States.TaskFailed","cause":"The principal states.amazonaws.com is not authorized to assume the provided role. (role: arn:aws:iam::000000000000:role/bf-sfn-role)"}
```

This case is late rather than silent. Nothing complains at creation. The fix is `iam update-assume-role-policy` with `states.amazonaws.com` as the trusted service, after which a new execution returned `SUCCEEDED`.

**Case 3, EventBridge to SQS.** Same shape as case 1, with a different failure message. A rule on a custom bus targets a queue that has no policy for `events.amazonaws.com`. `PutEvents` returned `FailedEntryCount` 0, which means the bus accepted the event. Delivery to the target comes later, and nothing arrived. Two places show the failure. The first is the metric:

```text
$ aws cloudwatch get-metric-statistics --namespace AWS/Events --metric-name FailedInvocations ...
[{"Sum":1.0,"Timestamp":"2026-12-21T10:53:00+07:00"}]
```

The second is the emulator log: `an EventBridge delivery was withheld: the queue's own policy does not allow this service to send it a message`. Same fix as case 1, with `events.amazonaws.com` as the principal and the rule's ARN as `aws:SourceArn`. The event sent before the fix is gone.

If you build anything like this, the habit I take from the three cases is to add an alarm or a test on delivery, because the API call that creates the mistake will not tell you. The `deploy.sh` for the deployed app contains the working policies, with a comment pointing at these cases.

### How far to trust this

The user guide is direct on this point. It says the emulator [does not evaluate IAM and resource-based policies the way AWS does](https://docs.aws.amazon.com/emulator/latest/userguide/what-is-service.html). The [security page](https://docs.aws.amazon.com/emulator/latest/userguide/security.html) adds that a request AWS denies might succeed in the emulator and a request AWS allows might fail, and that passing tests in the emulator do not show your permissions are correct. In part 2, `create-function` accepted a role that did not exist.

On version `1.0.1344`, the SNS and EventBridge cases withheld delivery and logged a warning, while the state-machine case failed its execution with a role-assumption error. None of this shows that my policies are right for real AWS. I did not run any of it there. Use the emulator to learn where to look, then check permissions on real AWS.

## Tests with bounded polling

The pytest file has six tests: a small order is confirmed, an order above 1000 is rejected, a forged `total=1` is replaced by the server's 1500, each queue gets exactly one message per order (two parametrized tests), and a bad body gets `400`. They place three orders once in a module fixture and reuse the results.

The workflow is asynchronous, so a test cannot assert right after `POST`. A bare `while status == "PENDING"` loop would hang the job if the workflow broke, so the wait has a deadline:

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

The queue check reads until a receive call returns nothing for three seconds, so a duplicate message would show up as a count of 2:

```text
$ ../.venv/bin/pytest tests -q
......                                                                   [100%]
6 passed in 7.52s
```

## CI

The repo has a GitHub Actions workflow, `.github/workflows/ci.yml`, that runs on `push` and `pull_request`. On `ubuntu-latest` it downloads the amd64 `.deb` of the emulator, installs it and starts it in the background. It points the CLI and SDKs at `https://127.0.0.1:9297`, waits for the health endpoint, then checks that `aws sts get-caller-identity` returns account `000000000000`, because any other account would mean the job is talking to real AWS. It then runs `deploy.sh` and `pytest` for lab 02 and lab 03, each with `destroy.sh` on exit, since both labs create a table named `orders`. If a step fails, the last step prints the tail of the emulator log.

A [CI run of that workflow](https://github.com/vovanduc/aws-emulator-labs/actions/runs/50724394324) passed. The `labs` job took 2m12s on `ubuntu-latest` (x86_64). It installed AWS Emulator `1.0.1344` from the amd64 `.deb`, then lab 02 reported `10 passed in 0.57s` and lab 03 reported `6 passed in 8.13s`. That is one run, and it shows the same version and the same six tests passing on Linux x86_64 as on my Mac.

## Clean up

```bash
./destroy.sh
```

It deletes the API, the Pipe, the rule, the bus, the state machine, the functions, the subscriptions, the topic, the queues, the table and the four roles. My run ended with empty lists for tables, functions, queues, topics, state machines, pipes, APIs and custom roles. Only the `default` event bus was left. State lives in memory, so stopping the emulator drops everything too.

## What this does not show

This is the emulator, not AWS. The interactive demos above ran on version `1.0.1344` on one Mac, and the CI section records the application tests passing on Linux x86_64. I ran none of this on real AWS. The three-deep limit and the permission failures are what I saw on the emulator, and I don't know how real AWS behaves in those spots. The emulator is also the wrong tool for security testing, as its own guide says, so I made no security claims. The three permission cases show where a failure surfaces on the emulator, not that a policy is safe.

On the app side, `reserve-stock` is a placeholder, there is no `Retry`, there is no outbox between the save and `PutEvents`, and `GET /orders` reads one `Scan` page. The lab is a worked example of the wiring, and it is not production code.

<!-- sources:
evidence/aws-emulator/2026-12-21/30-emulator-version.txt (1.0.1344, release 2026.12.20)
evidence/aws-emulator/2026-12-21/30-deploy.log (8 steps, endpoint https://127.0.0.1:9342)
evidence/aws-emulator/2026-12-21/30-flow.log (39.98 -> CONFIRMED, 1501 -> REJECTED, state history, queues, duplicate run AlreadyProcessed)
evidence/aws-emulator/2026-12-21/30-pytest.log (6 passed in 7.52s)
evidence/aws-emulator/2026-12-21/30-break-and-fix.log (three cases, emulator WARN lines, FailedInvocations Sum 1.0)
evidence/aws-emulator/2026-12-21/30-chain-depth-limit.log (chain A fails, chain B succeeds)
evidence/aws-emulator/2026-12-21/30-destroy.log (empty lists after destroy)
https://github.com/vovanduc/aws-emulator-labs/actions/runs/50724394324 (CI run log: labs job 2m12s, emulator 1.0.1344, 10 passed in 0.57s, 6 passed in 8.13s)
Doc search run 2026-12-21: fetched the 15 pages in the user guide's toc-contents.json, grep for depth/nested/in-process/chain of: 0 matches
Lab code: ~/Code/aws-emulator-labs/03-event-driven/ (README.md, deploy.sh, demo.sh, break-and-fix.sh, chain-depth-limit.sh, destroy.sh, statemachine.asl.json, src/, tests/test_flow.py), .github/workflows/ci.yml
https://docs.aws.amazon.com/emulator/latest/userguide/what-is-service.html (Policies limitation)
https://docs.aws.amazon.com/emulator/latest/userguide/security.html (Don't use AWS Emulator to test security)
https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-pipes.html
https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues.html
-->

## This post on other sites

* [AWS Builder Center](https://builder.aws.com/content/3NxKtuLdqpuyyWFsdJ7Isf2E8lV/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-eventbridge-step-functions-and-sns)
* [Viblo](https://viblo.asia/p/ba-loi-permission-van-qua-duoc-lenh-dau-tien-tren-aws-emulator-app-orders-event-driven-voi-eventbridge-step-functions-va-sns-gjLN07bj432): Vietnamese version
* [X Article](https://x.com/leebin89/article/2134911266204643653)
