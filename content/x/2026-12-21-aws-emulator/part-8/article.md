---
channel: X Article (@leebin89)
source: ../../../drafts/2026-12-24-aws-emulator-bai-8-en.md
cover: cover.png (1500x600)
status: published
---

# 6 good payments hit the dead-letter queue without running once: SQS batches on AWS Emulator

[VIDEO: video-16x9.mp4]

I queued ten payment webhooks and made the fourth one point at an order that doesn't exist. The worker raised on it. Fine. Then all ten messages showed up in the dead-letter queue. Six of them, the ones behind the bad record, had never run at all, and their customer's points were never written. Of 9 points owed, 3 arrived.

This lab is about an Orders app that receives "order paid" webhooks and credits loyalty points, 1 point for every 10,000 VND. Duplicates reach it from three places. The gateway sends again. SQS hands a batch back. Or two runs ask "have I seen this?" at the same moment. I measured each one twice, once with a broken worker and once with a fixed one, on the same emulator and with the same inputs.

This is part 8 of a series on AWS Emulator, the official local emulator of the AWS APIs. Everything ran on 2026-12-24 against AWS Emulator `1.0.1344` in Docker on my Mac. The gateway is a script. Orders and customers are made up, and there's no AWS account. `./deploy.sh` took 17.4 s, and the 20 tests passed in 242.32 s.

The terminal part of the video was recorded in a separate run on a fresh emulator, so its payment ids differ from the output quoted below. The batch run spends about two and a half minutes waiting for redeliveries, and the recording cuts that wait.

## The path of one webhook

**The receiver does very little.**

[IMAGE: part-8-architecture.png]

It checks the signature and the body, sends the message to SQS and answers 202, so the gateway isn't left waiting while somebody's points get added up. If `SendMessage` fails, the exception escapes and the function returns an error, which the Lambda docs say API Gateway answers with a 502, so the gateway has a reason to try again. I didn't make the queue fail in this lab, so that path is the documented behavior, not something I ran.

The signature is an HMAC-SHA256 with a shared key, computed over the raw bytes of the body. Parsing the JSON and serializing it again would change spacing or escape Vietnamese names, and a valid request would fail. API Gateway may hand the body over as base64, so the receiver decodes first:

[CODE: python]

```python
    raw = event.get("body") or ""
    raw = base64.b64decode(raw) if event.get("isBase64Encoded") else raw.encode()
    # The HMAC is over the bytes as received, never over re-serialized JSON.
    expected = "sha256=" + hmac.new(SECRET, raw, hashlib.sha256).hexdigest()
    given = (event.get("headers") or {}).get("x-signature", "")
    if not hmac.compare_digest(given.encode(), expected.encode()):
        return reply(401, message="bad signature")
```

Add one space to a signed body: 401.

## Source 1: the gateway sends again

**Sending the same payment again did not break either worker.** I sent one 120,000 VND payment three times in a row. The naive worker ran three times and credited 12 points once. So did the fixed one.

So "check, then write" survives polite retries. It reads `SEEN#<paymentId>`, and if nothing is there it adds to a balance and writes the marker. Copies that arrive one after another find the marker. That's how the bug gets past a manual test.

## Source 2: one bad message sends the batch back

**By default, a function error makes all messages in the batch visible again.** The worker is fed by an event source mapping with batch size 10. The queue allows 3 receives before moving a message to the dead-letter queue. Here is what each message did in naive mode:

[CODE: text]

```text
paymentId        runs  receiveCount  credited  in DLQ
b-0-n1203a5         3             3       yes     yes
b-1-n1203a5         3             3       yes     yes
b-2-n1203a5         3             3       yes     yes
b-3-n1203a5         3             3        no     yes  <- order o-404
b-4-n1203a5         0             0        no     yes
b-5-n1203a5         0             0        no     yes
b-6-n1203a5         0             0        no     yes
b-7-n1203a5         0             0        no     yes
b-8-n1203a5         0             0        no     yes
b-9-n1203a5         0             0        no     yes
```

No points were doubled, because the reruns of `b-0` to `b-2` hit the `SEEN#` marker. The damage is elsewhere. `b-4` to `b-9` are good payments that the loop never reached, because it died at `b-3` every time, and after the third receive SQS moved them out. A `receiveCount` of 0 in the table means the message never got a run, so there was nothing to read it from.

These run counts come from a table where the worker writes one row per message before doing anything else. I didn't count log lines. A missing line proves nothing. The exact pattern also isn't a promise: the SQS docs say a standard queue can deliver more than once and out of order. A second test invokes the worker directly with a fixed order of ten records, and there the first 3 are credited and the other 7 aren't.

The fix is partial batch response. Turn on `ReportBatchItemFailures` on the mapping, catch errors per record, and return the failed ones:

[CODE: python]

```python
    failed = []
    for position, record in enumerate(records):
        try:
            process(record, position, context.aws_request_id)
        except Exception as e:
            if MODE == "naive":
                raise  # the whole batch goes back to the queue
            print(f"failed paymentId={peek_id(record)} {type(e).__name__}")
            failed.append({"itemIdentifier": record["messageId"]})  # the SQS messageId, not the paymentId
    return {"batchItemFailures": failed}
```

`itemIdentifier` is the SQS `messageId`. An escaped exception still fails the whole batch. With the fix, the nine good messages ran once each, all 9 points arrived, `b-3` ran 3 times and was the only message in the dead-letter queue. Both modes made 12 message runs. The naive one credited 3 of the 9 points.

I set `maxReceiveCount` to 3. Shorter wait. The Lambda docs recommend at least 5. The visibility timeout is 19 s: six times the 3 s function timeout, plus the 1 s batch window, as the same page suggests.

Messages in a DLQ can go back with `aws sqs start-message-move-task --source-arn <dlq-arn>`. On the emulator it moved my test message to its source queue and reported `COMPLETED`. Fix the cause first, and keep the worker safe to run again, because the DLQ from the naive run holds three payments that were already credited.

## Source 3: check, then write

**Both runs read "not seen". Then both write.**

[IMAGE: part-8-race-sequence.png]

The read is strongly consistent. No stale data here, only timing.

It didn't happen on its own. I sent one payment 20 times in parallel through the API, three attempts, and each time it was credited once: the mapping gathered the copies into 2 or 3 invocations, which mostly work through them one by one. So the lab adds a stop point. With `RACE_BARRIER=2`, a run that has passed its check waits until a second run of the same payment gets there too. Then I invoke the worker twice in parallel with the same SQS-shaped event. This imitates two pollers holding the same message. On AWS the gap is real but you don't get to choose when it opens.

Naive mode credited 20 points for a 10 point payment, in every test run I made.

The fix drops the read. Each credit is one ledger item, and the condition is part of the write:

[CODE: python]

```python
    try:
        ddb.put_item(TableName="wh-points", ConditionExpression="attribute_not_exists(entryId)",
                     Item={"customerId": s(customer), "entryId": s(f"PAY#{payment_id}"),
                           "points": {"N": str(points)}, "orderId": s(order_id)})
    except ddb.exceptions.ConditionalCheckFailedException:
        print(f"duplicate payment skipped paymentId={payment_id}")
```

The customer's balance is the sum of the `PAY#` items. With the same barrier and the same two parallel calls, the result is 10 points and one "duplicate payment skipped" line. Two payment ids for one order still count twice. Someone paid twice.

## Where the fix stops

**Marking the order `PAID` and writing the ledger item are two separate writes.** I added a switch that raises once between them. The order was `PAID` without points until SQS delivered the message again, and then the points were written exactly once. That is recovery through retry, with the dead-letter queue behind it. If the two must always change together, use `TransactWriteItems`, as in part 7.

The ledger has a blind spot. Same `paymentId`, different amount: it won't notice.

## What the emulator did

**`./behavior-checks.sh` reproduces all of these.** Creating a mapping for a 3 s function on a queue with a 2 s visibility timeout failed with `Queue visibility timeout: 2 seconds is less than Function timeout: 3 seconds`, which matches the validation the Lambda docs describe. Switching `ReportBatchItemFailures` off and on with `update-event-source-mapping` took effect without recreating the mapping.

Be careful with concurrency. With batch size 1, 20 waiting messages and a function that sleeps 1 s, up to 18 runs overlapped. With batch size 10: 2. AWS says Lambda starts with five concurrent batches and adds up to 300 per minute, so the 18 tells you nothing about a real account. The same goes for timing: my tests wait up to 15 s for a single webhook here, while on AWS the Lambda docs say a low-traffic queue can take up to 20 s to invoke.

The emulator is for development. Don't test security on it, and treat the HMAC check as application code that happens to run there.

To try it, start the emulator, run `./deploy.sh` and then `./scenarios.sh`. The last table it prints has both modes next to the expected values.

## Full write-up

The long version has the full code and the doc links:

- DEV.to: https://dev.to/vovanduc/6-good-payments-hit-the-dead-letter-queue-without-running-once-sqs-batches-on-aws-emulator-3jho
- Lab repo (folder `08-payment-webhook/`): https://github.com/vovanduc/aws-emulator-labs
