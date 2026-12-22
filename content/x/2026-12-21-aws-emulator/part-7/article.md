---
channel: X Article (@leebin89)
source: ../../../drafts/2026-12-21-aws-emulator-bai-7-en.md
cover: cover.png (1500x600)
status: draft
---

# One event from 61 Kinesis records, still one after two replays: locked evidence and human review on AWS Emulator

[VIDEO: video-16x9.mp4]

I put 61 records on a Kinesis stream: a crane idle for an hour, one observation a minute, then moving. One row came out in DynamoDB, with `duration_seconds` 3600. Then I sent the same 61 records again, and after that I deleted the stream's event source mapping and created a new one at `TRIM_HORIZON`, so Kinesis delivered everything from the start. I counted rows. Still one. The row had also kept its decision: a person had confirmed it, with an estimated cost of 240,000 VND, and neither replay put it back to `PENDING`.

The lab is about trust in a pipeline's output, and I mean three narrow things. No duplicate events when Kinesis delivers at least once. A clip version that can't be deleted while its retention runs. No cost number until a human has confirmed the event. Everything here is synthetic: the camera is a script, the clip is three seconds of ffmpeg test video, there are no people in the data, and the cost is a rate I made up (80,000 VND per worker-hour).

This is part 7 of a series on AWS Emulator, the official local emulator of the AWS APIs. I ran everything on 2026-12-21 against version 1.0.1348, in the Docker image, on an Apple-silicon Mac. No AWS account is involved.

## The shape

**A camera script feeds Kinesis and S3, and one event waits for one person.**

[IMAGE: part-7-architecture.png]

The camera sends one record per synthetic minute with a site, a zone, a resource ID, a state (`IDLE` or `MOVING`) and the number of workers nearby. It does not wait between records: the timestamps are made up, so an hour of crane time takes well under a second to send. The partition key is `site/resource` and the producer calls `PutRecord` one record at a time, so one resource stays in order on the one shard.

A crane counts as waiting when it stays `IDLE` in one zone for at least 600 seconds and then moves. "Stays idle" means the observations are no more than 120 seconds apart. A new zone or a longer silence starts a new span. The event carries the start, the end, the duration, the largest worker count in the span and a reference to the clip as `bucket/key#versionId`. Its `verification_status` starts as `PENDING`.

[IMAGE: part-7-event-states.png]

## One key, one event

**The event ID is derived from the data, so the same span always gets the same ID.** Kinesis delivers a record at least once. The Kinesis duplicates page names two causes, producer retries and consumer retries, and says applications that need strict guarantees should embed a primary key.

[CODE: python]

```python
def event_id(site, zone, resource, started_at):
    return "EVT-" + hashlib.sha256(f"{site}|{zone}|{resource}|{started_at}".encode()).hexdigest()[:16]
```

Closing a span has two writes: create the event and reset the span state. If they were separate calls, a crash between them could lose or repeat work, so they go in one `TransactWriteItems`:

[CODE: python]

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

On a replay the condition fails and the whole transaction is cancelled, including the reset. That is the expected outcome, not an error. The handler logs it, clears the span itself and moves on. Any other cancellation reason is re-raised, so Lambda retries the batch.

## One workflow per event, waiting for a person

**The events table has a stream, and only an `INSERT` starts a workflow.** A new row starts `review-starter`, which starts one Step Functions execution named after the event ID. The state machine is `STANDARD`, and its first state sends a message to an SQS queue and stops until someone calls back with the task token:

[CODE: json]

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

`ResultPath: "$.review"` keeps the event in the state. Without it the answer would replace the whole input and the later steps would lose `duration_seconds`. A `Choice` state has three ways out: `CONFIRMED` goes to a Lambda that computes the cost, `REJECTED` goes to a DynamoDB update that adds nothing, and any other answer goes to a `Fail` state. Both updates are conditional on the event still being `PENDING`.

[IMAGE: part-7-review-sequence.png]

`review.py` is the reviewer's side. The queue holds a message for every pending event, so it has to find its own. A message for another event goes straight back with a visibility timeout of 0. The message for this event is deleted only after `SendTaskSuccess` worked, so a failed call leaves the request where it was.

The cost is `duration_seconds / 3600 × affected_workers × HOURLY_RATE_VND`, in whole VND, rounded down. Only the `CONFIRMED` branch writes it. A rejected event never gets a cost field.

## Run it

**Deploying took 13.4 s, and the script waits until every consumer exists before it finishes.** That includes the tables, the table stream, the Kinesis stream and both mappings, so nothing is sent into a consumer that isn't there yet. The camera goes next:

[CODE: text]

```text
clip     evidence-000000000000/clips/CAM-07-crane-01-20261221T132400Z.mp4#RbNpOBRKn3qpDN9FVPlxz88NiB7CV3Li  (locked 60 s)
sent     61 records, 2026-12-21T13:24:00Z .. 2026-12-21T14:24:00Z, resource crane-01
```

The whole command, with the ffmpeg clip, the upload and 61 `PutRecord` calls, took 0.488 s. The event as `show-events.sh` prints it before review has 3 workers, because one observation in the hour reported 3 nearby and the others reported 2. There is no cost field:

[CODE: text]

```text
{"event_id":"EVT-0f44cd1b80b980d7","resource_id":"crane-01","verification_status":"PENDING","duration_seconds":"3600","affected_workers":"3"}
```

After `review.py EVT-0f44cd1b80b980d7 approve`:

[CODE: text]

```text
EVT-0f44cd1b80b980d7 -> CONFIRMED
{"event_id":"EVT-0f44cd1b80b980d7","resource_id":"crane-01","verification_status":"CONFIRMED","duration_seconds":"3600","affected_workers":"3","estimated_cost":"240000","currency":"VND"}
```

3,600 s is one hour, times 3 workers, times 80,000, gives 240,000. The execution reports `SUCCEEDED`.

## Replays

**The test file has 9 tests and they passed in 67.89 s.** Four scenarios go out first, one short idle (300 s) and three full hours. Two tests matter for duplicates.

The first sends the same 61 records, with the same clip reference, a second time. Kinesis gives them new sequence numbers, which is the producer-retry case from the docs. The test waits until `dwell-engine` has logged that the event already exists, then checks three things: one row for that resource, the decision still `CONFIRMED` with 240,000, and the same list of executions as before.

The second deletes the mapping and creates a new one with `StartingPosition=TRIM_HORIZON`, so the Lambda gets every record on the stream from the beginning. It waits for four more "already exists" log lines, one per closing record. Then it checks that every resource still has exactly one event, the confirmed event still costs 240,000, the rejected one is still `REJECTED`, and again no new execution exists.

I wait for the log lines on purpose. If the test only checked row counts, it would also pass when the new mapping delivered nothing. The Lambda's `print` goes to CloudWatch Logs on the emulator and the test counts those lines with `filter-log-events`, so a replay that was never processed fails by timeout instead of passing by default.

Two more tests cover the neighbors. `review-starter` invoked by hand with an `INSERT` record of an event whose workflow already exists answers `{"started": 0, "already_started": 1}`. And a review answer of `MAYBE`, sent straight to the task token, ends the execution `FAILED` with `InvalidReviewDecision` while the event stays `PENDING`. The short idle of 300 s creates no event.

## The clip

**The bucket has Object Lock, and the camera sets a COMPLIANCE lock on each object.** The retain-until date is 60 s ahead (120 s in the tests). Deleting the version the event points to:

[CODE: text]

```text
deleting evidence-000000000000/clips/CAM-07-crane-01-20261221T132400Z.mp4#RbNpOBRKn3qpDN9FVPlxz88NiB7CV3Li

aws: [ERROR]: An error occurred (AccessDenied) when calling the DeleteObject operation: Access Denied because object protected by object lock.
```

The 60 s retention is a lab choice. The Object Lock page says that under COMPLIANCE a protected version can't be deleted by any user including root, the retention can't be shortened, and the only way around it before the date is deleting the AWS account. I'd use 60 s or less on a real account until I trusted the setup.

A locked bucket also changes teardown. `destroy.sh` removes the functions, mappings, tables, queue and roles first, then retries the bucket every 10 s until the locks end, deletes every version and delete marker, and only then the bucket. It took 60.7 s in total, almost all of it waiting. Afterwards tables, functions, streams, state machines, buckets and non-service roles all counted zero.

## Where the emulator matched the docs, and where I can't say

**`behavior-checks.sh` reproduces these one command at a time.** The COMPLIANCE retention and simple-delete behavior matched the cited documentation. Deleting a version under COMPLIANCE and shortening its retention both returned `AccessDenied`. A plain `DELETE` with no version ID returned a delete marker, and the locked version stayed readable by its version ID. After the retention ended, the same delete worked. The validation error codes (`InvalidRequest`, `InvalidArgument`, `InvalidBucketState`) are emulator observations, not verified AWS parity.

`StartExecution` matched the reference too. The same name and input as a running execution returned the same ARN, and the same name with different input, or after the execution was stopped, returned `ExecutionAlreadyExists`. That is why `review-starter` has to accept the error. By the time a stream record is delivered again, the first execution may be closed.

Two observations from this emulator run. Before forced replay, I observed zero duplicate-event conflicts. This counter does not detect every duplicate record delivery, so I forced both replay cases explicitly. The docs describe real duplicates, so don't count on the emulator to test your idempotency for you. And disabling and enabling the same mapping did not replay anything (still 0 lines 15 s later), while deleting it and creating a new one at `TRIM_HORIZON` did, 4 s after the create call. The Kinesis mapping page says polling after a create or update is eventually consistent and can take several minutes to start, so 4 s tells you nothing about a real account.

Part 3 ran into the emulator's limit of three in-process calls in a row and needed a queue to cut the chain. Here nothing needed one, and the emulator's log has no line about call depth. I don't know which hop resets the count.

## What this does not show

**This is the emulator, one shard and one producer that sends records in order.** The engine assumes records of one resource arrive in time order. If old records are replayed while a newer span is open, that span restarts, and I did not test that case. A record that can't be parsed is logged and skipped, with no dead-letter queue. `WaitForReview` has no application-defined timeout, and the workflow has no `Retry` blocks. I replayed the Kinesis side with a new mapping but did not replay the table stream the same way. I covered that hop only with the by-hand `review-starter` call.

The estimated cost is a lab assumption, and the lock only keeps one version of one synthetic file from being deleted for a set time. It says nothing about whether a clip is genuine, and none of this is legal advice. None of the timings (13.4 s deploy, 0.488 s send, 4 s to the first replayed record) predicts anything about AWS.

## Full write-up

The long version has the full code, the state machine and the doc links:

- DEV.to: https://dev.to/vovanduc/one-event-from-61-kinesis-records-still-one-after-two-replays-a-pipeline-with-locked-evidence-and-4c2a
- Lab repo (folder `07-evidence-pipeline/`): https://github.com/vovanduc/aws-emulator-labs
