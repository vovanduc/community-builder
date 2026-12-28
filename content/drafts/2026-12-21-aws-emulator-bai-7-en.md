---
title: "One event from 61 Kinesis records, still one after two replays: a pipeline with locked evidence and human review on AWS Emulator"
date: 2026-12-21
topic: Serverless × AWS Emulator — synthetic crane-idle observations through Kinesis, Lambda, DynamoDB transactions and Streams, Step Functions waitForTaskToken and S3 Object Lock, with replay and delete tests
status: draft
serves: [aws-cb]
canonical_hub: DEV.to
series: "AWS Emulator series, part 7"
tags: [aws, serverless, python, devops]
code_rev: ""
---

# One event from 61 Kinesis records, still one after two replays: a pipeline with locked evidence and human review on AWS Emulator

*Part 7 of a series on [AWS Emulator](https://docs.aws.amazon.com/emulator/latest/userguide/), the official local emulator of the AWS APIs. [Part 1](https://dev.to/vovanduc/aws-emulator-on-my-mac-49-s-to-build-801-fidelity-and-all-state-lost-on-stop-5f3p) sets it up, [part 2](https://dev.to/vovanduc/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator-5cj1) builds an Orders API, [part 3](https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4) makes it event-driven and breaks it on purpose, and [part 4](https://dev.to/vovanduc/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-4ph8) builds semantic search. This part builds an event pipeline that can be replayed safely.*

I put 61 records on a Kinesis stream: a crane idle for an hour, one observation a minute, then moving. One row came out in DynamoDB, with `duration_seconds` 3600. Then I sent the same 61 records again, and after that I deleted the stream's event source mapping and created a new one at `TRIM_HORIZON`, so Kinesis delivered everything from the start. I counted rows. Still one. The row had also kept its decision: a person had confirmed it, with an estimated cost of 240,000 VND, and neither replay put it back to `PENDING`.

The lab is about trust in a pipeline's output, and I mean three narrow things. No duplicate events when Kinesis delivers at least once. A clip version that can't be deleted while its retention runs. No cost number until a human has confirmed the event. Everything here is synthetic: the camera is a script, the clip is three seconds of ffmpeg test video, there are no people in the data, and the cost is a rate I made up (80,000 VND per worker-hour).

![Terminal: camera_sim.py sends 61 records, the event appears as PENDING, review.py approves it, the event becomes CONFIRMED with a cost, and deleting its evidence version is denied](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/07-evidence-pipeline.gif)

*One event from send to a denied delete, recorded with [vhs](https://github.com/charmbracelet/vhs) in a separate run on a fresh emulator. The event ID and clip key differ from the output quoted below.*

I ran everything on 2026-12-21 against AWS Emulator `1.0.1348`, in the Docker image, on an Apple-silicon Mac. The code is in [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), folder `07-evidence-pipeline/`. No AWS account is involved.

## The shape

```mermaid
flowchart LR
  CAM["camera_sim.py<br/>synthetic camera"] -->|"PutRecord, key site/resource"| K[Kinesis detections]
  CAM -->|"clip, COMPLIANCE lock"| S3[("S3 evidence bucket<br/>Object Lock")]
  K -->|"event source mapping"| D["Lambda dwell-engine"]
  D <-->|"open span per resource"| ST[("DynamoDB dwell-state")]
  D -->|"TransactWriteItems:<br/>put event if new + reset span"| EV[("DynamoDB operational-events")]
  EV -->|"Streams, INSERT only"| R["Lambda review-starter"]
  R -->|"StartExecution name=event_id"| SF["Step Functions verify-event<br/>WaitForReview"]
  SF -->|"waitForTaskToken message"| Q[SQS review-queue]
  H["review.py<br/>approve or reject"] -->|"reads the message"| Q
  H -->|"SendTaskSuccess"| SF
  SF -->|"CONFIRMED"| C["Lambda settle-event<br/>cost"] --> EV
  SF -->|"REJECTED"| EV
```

The camera sends `{"camera_id","ts","site_id","zone_id","track_id","resource_type":"CRANE","resource_id","state":"IDLE"|"MOVING","workers_nearby"}`, one record per synthetic minute. It does not wait between records: the timestamps are made up, so an hour of crane time takes well under a second to send. The partition key is `site/resource`, and the producer calls `PutRecord` one record at a time, so one resource stays in order on the one shard.

A crane counts as waiting when it stays `IDLE` in one zone for at least `DWELL_SECONDS` (600) and then moves. "Stays idle" means the observations are no more than `MAX_GAP_SECONDS` (120) apart. A new zone or a longer silence starts a new span. The event carries `started_at` (the first `IDLE`), `ended_at` (the `MOVING` record), `duration_seconds`, `affected_workers` (the largest `workers_nearby` in the span) and `evidence_ids`, a reference to the clip as `bucket/key#versionId`. Its `verification_status` starts as `PENDING`.

```mermaid
stateDiagram-v2
  [*] --> PENDING: dwell-engine creates the event
  PENDING --> CONFIRMED: reviewer approves, cost is added
  PENDING --> REJECTED: reviewer rejects, no cost
  PENDING --> PENDING: any other answer fails the workflow
  CONFIRMED --> [*]
  REJECTED --> [*]
```

## One key, one event

Kinesis delivers a record at least once. The [duplicates page](https://docs.aws.amazon.com/streams/latest/dev/kinesis-record-processor-duplicates.html) names two causes, producer retries (two `PutRecord` calls with the same data become two records with different sequence numbers) and consumer retries (a processor restarts from its last checkpoint). It also says that applications needing strict guarantees should embed a primary key. So the event id is derived from the data:

```python
def event_id(site, zone, resource, started_at):
    return "EVT-" + hashlib.sha256(f"{site}|{zone}|{resource}|{started_at}".encode()).hexdigest()[:16]
```

The same span always hashes to the same id, whichever record or delivery closed it. Closing a span has two writes: create the event and reset the span state. If they were separate calls, a crash between them could lose or repeat work, so they go in one `TransactWriteItems`:

```python
    try:  # close the span and create the event together, or neither
        db.transact_write_items(TransactItems=[
            {"Put": {"TableName": EVENTS, "Item": event, "ConditionExpression": "attribute_not_exists(event_id)"}},
            {"Delete": {"TableName": STATE, "Key": {"resource": {"S": key}}}}])
        print(f"event {eid} created, {duration} s")
    except db.exceptions.TransactionCanceledException as e:
        if e.response["CancellationReasons"][0]["Code"] != "ConditionalCheckFailed":
            raise
        # expected: this span already produced its event (a replay). Nothing was written, so drop the span ourselves.
        clear_span(key)
        print(f"event {eid} already exists, skipped")
```

On a replay the condition fails and the whole transaction is cancelled, including the reset. That is the expected outcome, not an error. The handler logs it, clears the span itself and moves on to the next record in the batch. Any other cancellation reason is re-raised, so Lambda retries the batch.

## One workflow per event, waiting for a person

The events table has a stream, and the event source mapping on it has a filter that passes only `INSERT`. A new row starts `review-starter`, which starts one Step Functions execution named after the event id:

```python
        try:
            sfn.start_execution(stateMachineArn=SM_ARN, name=item["event_id"], input=json.dumps(item))
            started += 1
        except sfn.exceptions.ExecutionAlreadyExists:
            already += 1
```

The state machine is `STANDARD`, and its first state sends a message to an SQS queue and stops until someone calls back with the task token:

```json
"WaitForReview": {
  "Type": "Task",
  "Resource": "arn:aws:states:::sqs:sendMessage.waitForTaskToken",
  "Parameters": {
    "QueueUrl": "__QUEUE_URL__",
    "MessageBody": { "event_id.$": "$.event_id", "taskToken.$": "$$.Task.Token" }
  },
  "ResultPath": "$.review",
  "Next": "ReviewDecision"
}
```

`ResultPath: "$.review"` keeps the event in the state, because without it the answer would replace the whole input and the later steps would lose `duration_seconds`. A `Choice` state has three ways out: `CONFIRMED` goes to a Lambda that computes the cost, `REJECTED` goes to a DynamoDB update that adds nothing, and any other answer goes to a `Fail` state. Both updates are conditional on the event still being `PENDING`.

```mermaid
sequenceDiagram
  participant W as verify-event
  participant Q as review-queue
  participant H as review.py
  participant E as operational-events
  W->>Q: {event_id, taskToken}
  Note over W: waits, RUNNING
  H->>Q: receive messages
  Q-->>H: messages of several events
  H->>Q: other events: visibility timeout 0
  H->>W: SendTaskSuccess(token, CONFIRMED)
  H->>Q: delete the message, only after success
  W->>E: settle-event: cost, status CONFIRMED
```

`review.py` is the reviewer's side. The queue holds a message for every pending event, so it has to find its own:

```python
for m in sqs.receive_message(QueueUrl=queue, MaxNumberOfMessages=10, WaitTimeSeconds=2).get("Messages", []):
    body = json.loads(m["Body"])
    if body["event_id"] != event_id:
        sqs.change_message_visibility(QueueUrl=queue, ReceiptHandle=m["ReceiptHandle"], VisibilityTimeout=0)
        continue
    sfn.send_task_success(taskToken=body["taskToken"], output=json.dumps({"verification_status": DECISION[decision]}))
    sqs.delete_message(QueueUrl=queue, ReceiptHandle=m["ReceiptHandle"])
    return DECISION[decision]
```

A message for another event goes straight back to the queue. The message for this event is deleted only after `SendTaskSuccess` worked, so a failed call leaves the request where it was.

The cost is `duration_seconds / 3600 × affected_workers × HOURLY_RATE_VND`, in whole VND, rounded down, and it is written only by the `CONFIRMED` branch. A rejected event never gets a cost field.

## Run it

Deploying took 13.4 s wall time. The script waits until the tables, the table stream, the Kinesis stream and both mappings are ready before it finishes, so nothing is sent into a consumer that isn't there yet. The camera goes next:

```text
clip     evidence-000000000000/clips/CAM-07-crane-01-20261221T132400Z.mp4#RbNpOBRKn3qpDN9FVPlxz88NiB7CV3Li  (locked 60 s)
sent     61 records, 2026-12-21T13:24:00Z .. 2026-12-21T14:24:00Z, resource crane-01
```

The whole command, including the ffmpeg clip, the upload and 61 `PutRecord` calls, took 0.488 s. The event, as `show-events.sh` prints it before review:

```text
{"event_id":"EVT-0f44cd1b80b980d7","resource_id":"crane-01","verification_status":"PENDING","duration_seconds":"3600","affected_workers":"3"}
```

It has 3 workers because one observation in the hour reported `workers_nearby` 3 and the others reported 2. There is no cost field. After `review.py EVT-0f44cd1b80b980d7 approve`:

```text
EVT-0f44cd1b80b980d7 -> CONFIRMED
{"event_id":"EVT-0f44cd1b80b980d7","resource_id":"crane-01","verification_status":"CONFIRMED","duration_seconds":"3600","affected_workers":"3","estimated_cost":"240000","currency":"VND"}
```

3,600 s is one hour, times 3 workers, times 80,000, gives 240,000. The execution reports `SUCCEEDED`.

## Replays

The test file has 9 tests and they passed in 67.89 s. Four scenarios go out first, one short idle (300 s) and three full hours, and the tests then work on them in file order. The two that matter for duplicates:

**Same payloads again.** The test sends the same 61 records, with the same clip reference, a second time. Kinesis gives them new sequence numbers, which is the producer-retry case from the docs. The test then waits until `dwell-engine` has logged that the event already exists, and checks three things: one row for that resource, the decision still `CONFIRMED` with 240,000, and the same list of executions as before.

**The stream, delivered again.** The test deletes the mapping and creates a new one with `StartingPosition=TRIM_HORIZON`, so the Lambda gets every record on the stream from the beginning. It waits for four more "already exists" log lines, one per closing record from that run (the approved crane twice, the rejected one, the one with the unknown answer). Then it checks that every resource still has exactly one event, the confirmed event still costs 240,000, the rejected one is still `REJECTED`, and again no new execution exists.

I wait for the log lines on purpose. If the test only checked row counts, it would also pass when the new mapping delivered nothing. The Lambda's `print` goes to CloudWatch Logs on the emulator, and the test counts those lines with `filter-log-events`, so a replay that was never processed fails by timeout instead of passing by default.

Two more tests cover the neighbors. `review-starter` is invoked by hand with an `INSERT` record of an event whose workflow already exists, and answers `{"started": 0, "already_started": 1}`. And a review answer of `MAYBE`, sent straight to the task token, ends the execution `FAILED` with `InvalidReviewDecision` while the event stays `PENDING`. A short idle of 300 s creates no event. The test for it relies on the shard's order: the short scenario is sent first, so once the last full-hour event exists, the short one has been processed too.

## The clip

The bucket was created with Object Lock, and the camera sets the lock on each object, in COMPLIANCE mode with a retain-until date 60 s ahead (120 s in the tests). Deleting the version the event points to:

```text
deleting evidence-000000000000/clips/CAM-07-crane-01-20261221T132400Z.mp4#RbNpOBRKn3qpDN9FVPlxz88NiB7CV3Li

aws: [ERROR]: An error occurred (AccessDenied) when calling the DeleteObject operation: Access Denied because object protected by object lock.
```

The 60 s retention is a lab choice. The [Object Lock page](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html) says that under COMPLIANCE a protected version can't be deleted by any user including root, the retention can't be shortened, and the only way around it before the date is deleting the AWS account. I'd use 60 s or less on a real account until I trusted the setup.

A locked bucket also changes teardown. `destroy.sh` removes the functions, mappings, tables, queue and roles first, then retries the bucket every 10 s until the locks end, deletes every version and delete marker, and only then the bucket. Its output after the pytest run:

```text
waiting: 4 versions are still under retention
waiting: 4 versions are still under retention
waiting: 4 versions are still under retention
waiting: 4 versions are still under retention
deleted: clips/CAM-07-crane-4a7a48-approve-20261221T132600Z.mp4#UGf8TMJaRrv6f1GXRCBG0gxFtLtZ9m43
```

The script took 60.7 s in total, almost all of it waiting. Once the bucket was gone, tables, functions, streams, state machines, buckets and non-service roles all counted zero.

## Where the emulator matched the docs, and where I can't say

`behavior-checks.sh` in the lab reproduces these one command at a time.

The COMPLIANCE retention and simple-delete behavior matched the cited documentation. The validation error codes below are emulator observations, not verified AWS parity. Deleting a version under COMPLIANCE and shortening its retention both returned `AccessDenied`. A plain `DELETE` with no version id returned a delete marker, and the locked version stayed readable by its version id, which is what the Object Lock page says about simple deletes. Lock headers on a bucket without Object Lock gave `InvalidRequest`, a retain-until date in the past gave `InvalidArgument`, and suspending versioning gave `InvalidBucketState` (the [docs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock-managing.html) say versioning can't be suspended once Object Lock is on). After the retention ended, the same delete worked.

`StartExecution` matched the [reference](https://docs.aws.amazon.com/step-functions/latest/apireference/API_StartExecution.html) too: the same name and input as a running execution returned the same ARN, and the same name with different input, or after the execution was stopped, returned `ExecutionAlreadyExists`. That is why `review-starter` has to accept the error. By the time a stream record is delivered again, the first execution may be closed.

Two observations from this emulator run. Before forced replay, I observed zero duplicate-event conflicts. This counter does not detect every duplicate record delivery, so I forced both replay cases explicitly. The docs describe real duplicates, so don't count on the emulator to test your idempotency for you. And disabling and enabling the same mapping did not replay anything (still 0 lines 15 s later), while deleting it and creating a new one at `TRIM_HORIZON` did, 4 s after the create call. The [Kinesis mapping page](https://docs.aws.amazon.com/lambda/latest/dg/services-kinesis-create.html) says polling after a create or update is eventually consistent and can take several minutes to start, so 4 s tells you nothing about a real account. I found no AWS page that says what disable and enable does to the read position, so I'm not comparing that.

Part 3 ran into the emulator's limit of three in-process calls in a row and needed a queue to cut the chain. Here nothing needed one. The path from Kinesis to the Lambda to DynamoDB, from the table stream to Lambda to Step Functions to SQS, and from `SendTaskSuccess` to a Lambda and DynamoDB all ran, and the emulator's log has no line about call depth. I don't know which hop resets the count.

## What this does not show

This is the emulator, one shard and one producer that sends records in order. The engine assumes records of one resource arrive in time order: if old records are replayed while a newer span is open, that span restarts, and I did not test that case. A record that can't be parsed is logged and skipped, with no dead-letter queue. `WaitForReview` has no application-defined review timeout. On AWS, an unanswered callback remains bounded by the execution's one-year maximum duration ([source](https://docs.aws.amazon.com/step-functions/latest/dg/connect-to-resource.html#wait-token-hearbeat)). The workflow has no `Retry` blocks.

I replayed the Kinesis side with a new mapping. I did not replay the table stream the same way, and covered that hop only with the by-hand `review-starter` call above.

The estimated cost is a lab assumption and the lock only keeps one version of one synthetic file from being deleted for a set time. It says nothing about whether a clip is genuine, and none of this is legal advice. The camera is a script and the clip is test video, so the lab says nothing about detecting anything in real footage. None of the timings (13.4 s deploy, 0.488 s send, 4 s to the first replayed record) predicts anything about AWS.

<!-- sources:
evidence/aws-emulator/2026-12-21/lab-07/00-emulator-version.txt (1.0.1348, release 2026.12.21)
evidence/aws-emulator/2026-12-21/lab-07/10-deploy.log (real 13.428 s, 8 steps, mappings Enabled)
evidence/aws-emulator/2026-12-21/lab-07/20-send-idle-short.log, 21-send-idle-hour.log (61 records, clip ref, real 0.488 s)
evidence/aws-emulator/2026-12-21/lab-07/22-events-pending.log, 23-review-approve.log, 24-events-confirmed.log (EVT-0f44cd1b80b980d7, 3600, 3 workers, 240000 VND)
evidence/aws-emulator/2026-12-21/lab-07/25-delete-evidence-denied.log (AccessDenied, object lock message)
evidence/aws-emulator/2026-12-21/lab-07/26-execution.log (SUCCEEDED)
evidence/aws-emulator/2026-12-21/lab-07/30-pytest.log (9 passed in 67.89s)
evidence/aws-emulator/2026-12-21/lab-07/40-behavior-checks.log (Object Lock cases, StartExecution cases, 0 duplicates before forced replay, disable/enable no replay, replay 4 s after create)
evidence/aws-emulator/2026-12-21/lab-07/50-destroy.log (4 waiting lines, real 1m0.713s) and 51-after-destroy.log (all zero)
evidence/aws-emulator/2026-12-21/lab-07/60-emulator-log.log (0 lines about States.Runtime or in-process chains)
Lab code: aws-emulator-labs/07-evidence-pipeline/ (deploy.sh, destroy.sh, src/dwell_engine.py, src/review_starter.py, src/settle_event.py, statemachine.asl.json, camera_sim.py, review.py, tests/test_pipeline.py, behavior-checks.sh)
https://docs.aws.amazon.com/streams/latest/dev/kinesis-record-processor-duplicates.html (producer retries and consumer retries cause duplicates; embed a primary key)
https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html (COMPLIANCE: no delete by any user incl. root, retention can't be shortened, only deleting the account; simple DELETE inserts a delete marker; permanent DELETE gets 403)
https://docs.aws.amazon.com/step-functions/latest/apireference/API_StartExecution.html (idempotent for STANDARD: same name and input as a running execution succeeds; closed or different input gives ExecutionAlreadyExists)
https://docs.aws.amazon.com/lambda/latest/dg/services-kinesis-create.html (polling after create or update is eventually consistent, may take several minutes)
https://docs.aws.amazon.com/emulator/latest/userguide/ (the emulator)
-->

## This post on other sites

* [AWS Builder Center](https://builder.aws.com/content/3NxTFHLpj9rr7IIsD3GIS0Crbhj/one-event-from-61-kinesis-records-still-one-after-two-replays-a-pipeline-with-locked-evidence-and-human-review-on-aws-emulator)
* [Viblo](https://viblo.asia/p/61-ban-ghi-kinesis-ra-1-su-kien-phat-lai-hai-lan-van-chi-1-pipeline-co-clip-bi-khoa-va-nguoi-duyet-tren-aws-emulator-1j4lQl6MJwl): Vietnamese version
* [X Article](https://x.com/leebin89/article/2135933140887912864)
