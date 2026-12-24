# Spike 2026-12-24: WebSocket push and Lambda loop stop on AWS Emulator

Throwaway check before choosing the next serverless articles. Emulator 1.0.1344 (release 2026-12-20, commit `9561e08`), Docker on port 9411, boto3 1.45.8 on the host. Script: `spike.py` (`python spike.py ws`, `python spike.py loop`). Each run started on a freshly restarted emulator.

## 1. WebSocket (`ws.log`): works like AWS

- `apigatewayv2` WEBSOCKET API with `$connect`, `$disconnect`, `$default` routes to one Lambda. Endpoint `wss://127.0.0.1:9412/prod`.
- `$connect` wrote the connection id to DynamoDB; `$disconnect` deleted it when the client closed.
- `post_to_connection` from inside the Lambda (endpoint `https://<domainName>/<stage>`) and from the host both reached the client.
- `get_connection` returned `ConnectedAt`, `Identity.SourceIp`, `LastActiveAt`.
- After close: `post_to_connection` → `GoneException`, HTTP 410. A made-up id → `BadRequestException`, HTTP 400.
- Mistake made during the spike, not an emulator issue: the first run wrote to the table before it was `ACTIVE` and the `$connect` Lambda failed with `ResourceNotFoundException`; the handshake then returned HTTP 500 and the emulator log said "the connection request's integration produced no reply".

## 2. Lambda → SQS → same Lambda (`loop.log`): emulator does NOT stop the loop

- `get_function_recursion_config` returns `Terminate` (the AWS default).
- The loop ran without stopping: 832 invocations at 5 s, 15,444 at 60 s. The event source mapping stayed `Enabled`. The emulator log has no line about recursion.
- AWS docs (https://docs.aws.amazon.com/lambda/latest/dg/invocation-recursion.html): Lambda stops the chain after "approximately 16" invocations for loops through SQS, S3, SNS and EventBridge custom buses, and emits `RecursiveInvocationsDropped`. Loops through DynamoDB are not detected even on AWS.
- Side note: an environment variable named `Q` was rejected (`[a-zA-Z]([a-zA-Z0-9_])+`, at least 2 characters), same rule as AWS.

## 3. SQS batch with one bad message (`batch.log`, `python spike.py batch`): works like AWS docs describe

Queue with `VisibilityTimeout` 5 s, redrive to a DLQ after `maxReceiveCount` 3. Ten messages sent before the mapping was created (`BatchSize` 10, window 1 s); message `m3` is bad. The Lambda counts each run per message in DynamoDB.
- **Without `ReportBatchItemFailures`** (the Lambda raises on `m3`): `m0`–`m3` ran 3 times each, `m4`–`m9` never ran, and all 10 messages ended in the DLQ.
- **With `ReportBatchItemFailures`** (returns `m3` in `batchItemFailures`): every good message ran once, `m3` ran 3 times, DLQ holds 1 message.
- The mapping echoes `FunctionResponseTypes: ['ReportBatchItemFailures']`.

## 4. Lambda concurrency (`batch.log`, `python spike.py race`)
20 parallel `invoke` calls of a function that sleeps 1 s: wall time 3.1 s, peak overlap 18. Two simultaneous invocations really run at the same time, so a check-then-write race can be reproduced.

## Consequence for the article list
- Article "duplicate webhook" can run fully on the emulator, centered on the batch result and the race. The conditional write itself was already taught in part 7 (lab 07), so it is only linked there.
- Article "kitchen screen via WebSocket" can run fully on the emulator.
- Article "sync loop" can run on the emulator, but the emulator shows the unprotected behavior. The ~16-call stop on AWS can only be cited from the docs, not shown.
