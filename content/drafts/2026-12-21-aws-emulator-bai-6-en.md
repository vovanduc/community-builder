---
title: "A job abort cancels only the robot that hadn't started: an OTA rollout to 5 robots with IoT Jobs on AWS Emulator, and four places it differs from the docs"
date: 2026-12-21
topic: IoT Core × AWS Emulator — Device Shadow and IoT Jobs push a new walking policy to 5 simulated robots, with a SHA-256 check, an abort rule and a restore, plus four emulator-vs-docs differences
status: draft
serves: [aws-cb]
canonical_hub: DEV.to
series: "AWS Emulator series, part 6"
tags: [aws, iot, devops, python]
code_rev: ""
---

# A job abort cancels only the robot that hadn't started: an OTA rollout to 5 robots with IoT Jobs on AWS Emulator, and four places it differs from the docs

*Part 6 of a series on [AWS Emulator](https://docs.aws.amazon.com/emulator/latest/userguide/), the official local emulator of the AWS APIs. [Part 1](https://dev.to/vovanduc/aws-emulator-on-my-mac-49-s-to-build-801-fidelity-and-all-state-lost-on-stop-5f3p) sets it up, [part 2](https://dev.to/vovanduc/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator-5cj1) builds an Orders API, [part 3](https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4) makes it event-driven and breaks it on purpose, and [part 4](https://dev.to/vovanduc/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-4ph8) builds semantic search. This part pushes a new walking policy to five simulated robots.*

I wanted to see what an over-the-air update does when it goes wrong halfway. So I made five robots, `duck-01` to `duck-05`, and sent them a new version, `walk-v3`, on a schedule I fixed in advance: two robots succeed, two fail, and one hasn't started. The job aborts on the second failure. Here is the fleet right after that:

```text
job rollout-20261221T162316-walk-v3: CANCELED  canceled=1 succeeded=2 failed=2
robot    battery  reported  desired   delta     execution    reason
duck-01      92%  walk-v3   walk-v3   -         SUCCEEDED    
duck-02      88%  walk-v3   walk-v3   -         SUCCEEDED    
duck-03      75%  walk-v2   walk-v3   walk-v3   FAILED       policy failed to boot, kept the old one
duck-04      64%  walk-v2   walk-v3   walk-v3   FAILED       policy failed to boot, kept the old one
duck-05      51%  walk-v2   walk-v3   walk-v3   CANCELED     
```

Three things in that table are easy to get wrong. The abort canceled exactly one execution, `duck-05`'s, because it was the only one still `QUEUED`. The two robots that had already installed `walk-v3` kept it, so an abort is not a rollback. And the two that failed still report `walk-v2`, which the job didn't do. My robot script just never writes the new version into its shadow unless the policy boots.

![Terminal: fleet_table.py before a walk-v2 rollout, after it, then the walk-v3 rollout that gets canceled](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/06-robot-fleet-ota.gif)

*Both rollouts from this post, recorded with [vhs](https://github.com/charmbracelet/vhs) in a separate run on a fresh emulator, so the job names differ from the tables in the text.*

I ran everything on 2026-12-21 against AWS Emulator `1.0.1348`, in the Docker image on an Apple-silicon Mac. The code is in [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), folder `06-robot-fleet-ota/`. The robots are Python scripts inspired by small open-source biped robots that run an ONNX walking policy and keep the old release when a new one fails to boot. The `.onnx` files are a few fake bytes such as `FAKE-ONNX walk-v2`. Nothing here says anything about a real robot or a real product.

Along the way I found four places where the emulator does something different from what the AWS docs describe. Each one has a command you can run, and I put them near the end.

## The pieces

Two AWS IoT features do the work. A [Device Shadow](https://docs.aws.amazon.com/iot/latest/developerguide/iot-device-shadows.html) is a JSON document per thing with a `reported` part (what the robot says it runs) and a `desired` part (what the operator wants). When they differ, the shadow adds a `delta` with the values that differ. IoT Jobs hands out one-off tasks. A job has a document, a list of targets and one execution per target, and each execution moves through `QUEUED`, `IN_PROGRESS` and a final status.

```mermaid
flowchart LR
  OP["rollout.py<br/>operator<br/>presigns the URL locally"] -->|"desired = walk-v3"| SH[("Device Shadow<br/>per robot")]
  OP -->|"version, SHA-256,<br/>signed URL"| JOB["IoT Job<br/>rollout + abort config"]
  S3[("S3<br/>robot-policies")] -. "file read<br/>to compute the hash" .-> OP
  JOB -->|"start-next-pending-<br/>job-execution"| R["robot.py<br/>duck-01 ... duck-05"]
  R -->|"download, SHA-256,<br/>boot test"| S3
  R -->|"SUCCEEDED or FAILED<br/>+ reason"| JOB
  R -->|"reported = new policy<br/>only on success"| SH
  SH --> T["fleet_table.py<br/>reads shadows and executions"]
  JOB --> T
```

`deploy.sh` has three steps. It creates the bucket `robot-policies-000000000000` with `walk-v1.onnx`, `walk-v2.onnx` and `walk-v3.onnx`, then the thing group `ducks` with five things, then one shadow per robot that reports `walk-v1` and a battery level. The script prints the first 16 hex digits of each file's SHA-256, and `walk-v2` starts with `be5daec9eb020702`. There is no Lambda and no HTTP API in this lab. `fleet_table.py` reads shadows and job executions with the SDK, which is also what produced the tables in this post.

## One rollout, step by step

`rollout.py` does three things. It writes `desired` into every shadow. It reads the file from S3 and hashes it. And it creates a job for the group with this rollout and abort configuration:

```python
ABORT = {"criteriaList": [{"failureType": "FAILED", "action": "CANCEL",
                           "thresholdPercentage": 35, "minNumberOfExecutedThings": 4}]}
ROLLOUT = {"maximumPerMinute": 2}
```

The robot side is `robot.py`. It asks for the next pending job, downloads the file, compares the hash, runs a boot check, and reports. The part that matters is the end:

```python
        digest = hashlib.sha256(r.content).hexdigest()
        if digest != doc["sha256"]:
            status, reason = "FAILED", f"sha256 mismatch: expected {doc['sha256'][:12]}, got {digest[:12]}"
        elif fail or not r.content.startswith(b"FAKE-ONNX"):  # the lab's "policy boots" check
            status, reason = "FAILED", "policy failed to boot, kept the old one"
...
    if status == "SUCCEEDED":
        fleet.put_state(thing, reported={"policy": doc["policy"]})
```

That `if` is the whole "keep the old release" behavior. The job knows nothing about it. `--fail` makes the boot check fail, which is how I get a deterministic bad robot.

The first scenario is the easy one. `walk-v2` goes out and every robot succeeds:

```text
job rollout-20261221T162313-walk-v2: COMPLETED  succeeded=5
robot    battery  reported  desired   delta     execution    reason
duck-01      92%  walk-v2   walk-v2   -         SUCCEEDED    
duck-02      88%  walk-v2   walk-v2   -         SUCCEEDED    
duck-03      75%  walk-v2   walk-v2   -         SUCCEEDED    
duck-04      64%  walk-v2   walk-v2   -         SUCCEEDED    
duck-05      51%  walk-v2   walk-v2   -         SUCCEEDED    
```

The pytest test `test_walk_v2_reaches_every_robot` checks the same things and one more: the battery level in each shadow is still there, because a shadow update merges into the document and doesn't replace it.

## The abort

The abort rule says: cancel the job when `FAILED` reaches 35% of the executions, once at least 4 robots have executed. I scripted the order so the numbers are deterministic. After `duck-01` and `duck-02` succeed and `duck-03` fails, the table says this:

```text
job rollout-20261221T162316-walk-v3: IN_PROGRESS  succeeded=2 failed=1 queued=2
```

One failure out of three finished executions is 33%, below the threshold, so the job carries on. Then `duck-04` fails, which makes 2 of 4, or 50%, and the job is `CANCELED` by the time I read the table one second later. `duck-05` was never started, and when I ran its script it said:

```text
duck-05: no pending job
```

```mermaid
sequenceDiagram
  participant O as rollout.py
  participant J as IoT Job
  participant R1 as duck-01, duck-02
  participant R3 as duck-03, duck-04
  participant R5 as duck-05
  O->>J: create job (abort: FAILED >= 35%, min 4 executed)
  J-->>R1: SUCCEEDED, SUCCEEDED
  Note over R1: reported = walk-v3
  J-->>R3: FAILED (1 of 3 finished, 33%)
  J-->>R3: FAILED (2 of 4 finished, 50%)
  J->>J: abort fires, job CANCELED
  J-->>R5: execution QUEUED -> CANCELED
  Note over R3: reported stays walk-v2
```

The docs word the denominator two ways. The [API reference for `AbortCriteria`](https://docs.aws.amazon.com/iot/latest/apireference/API_AbortCriteria.html) describes `minNumberOfExecutedThings` as the minimum number of things which must "receive job execution notifications" before the job can be aborted. The [job configuration guide](https://docs.aws.amazon.com/iot/latest/developerguide/job-configurations-api.html) talks about "completed job executions" and computes the percentage over the completed executions. This lab can't tell the two readings apart. With 35%, the first failure is 33% of three finished executions and the second is 50% of four, so the first stays under the threshold and the second goes over it either way. I can say what the emulator did. I did not check what AWS does, with these numbers or any others.

The abort only touched `QUEUED` executions. For the case where a robot is mid-update, the [job configuration page](https://docs.aws.amazon.com/iot/latest/developerguide/jobs-configurations-details.html) says that when the abort criteria are met, only `QUEUED` executions are canceled and `IN_PROGRESS` ones are not. The test `test_abort_does_not_cancel_an_execution_already_in_progress` stages `duck-05` as `IN_PROGRESS` before the failures and asserts it still is afterwards. It passed, so the emulator agrees with the docs on this point.

## Delta, and putting the fleet back

After the abort, `desired` is still `walk-v3` on every robot. I left it there on purpose. The three robots that never installed it, `duck-03`, `duck-04` and `duck-05`, show `walk-v3` in their `delta`:

```text
{"desired":{"policy":"walk-v3"},"reported":{"policy":"walk-v2","battery_pct":75},"delta":{"policy":"walk-v3"}}
```

That's the shadow of `duck-03`. A non-empty delta means "this robot hasn't reached what the operator asked for", which is true, and it stays true until someone decides what to do. I did not copy `walk-v3` into `reported` to make the table look clean.

`rollout.py --restore walk-v2` is the decision. It sets `desired` back to `walk-v2` for the whole fleet, and `duck-03` to `duck-05` have an empty delta immediately, because they never left. `duck-01` and `duck-02` took `walk-v3`, so they now differ from `desired`. The script creates a second job, only for those two:

```text
job restore-20261221T162321-walk-v2: IN_PROGRESS  queued=2
robot    battery  reported  desired   delta     execution    reason
duck-01      92%  walk-v3   walk-v2   walk-v2   QUEUED       
duck-02      88%  walk-v3   walk-v2   walk-v2   QUEUED       
duck-03      75%  walk-v2   walk-v2   -         -            
duck-04      64%  walk-v2   walk-v2   -         -            
duck-05      51%  walk-v2   walk-v2   -         -            
```

After the two robots ran it, the job was `COMPLETED  succeeded=2` and every delta was empty. The restore job has no abort config, since it shouldn't cancel itself halfway.

## Two ways a robot refuses a file

A wrong hash is the first. I created a job whose document carries 64 zeros as the SHA-256 and ran `duck-01`:

```text
duck-01: FAILED sha256 mismatch: expected 000000000000, got be5daec9eb02
```

Its shadow stayed on `walk-v2`. The second is an expired URL, and it comes from a workaround. The docs say a job document can contain a placeholder, and AWS IoT replaces it with a presigned S3 URL when the robot asks for the document. The emulator doesn't do that, as the next section shows. So `rollout.py` signs the URL itself, with a default lifetime of one hour, and that URL has to outlive the whole rollout. I made one that lives one second and waited two:

```text
duck-01: FAILED download failed: HTTP 403
```

The emulator checks the expiry, which is how a slow rollout would start failing robots. My first version of this message was the exception text, and it copied the entire signed URL, credentials and signature included, into the job execution's status details. The robot now reports only `HTTP 403`.

## Four differences from the docs

`./emulator-gaps.sh` reproduces the first three and cleans up after itself. The fourth is one command after the walk-v3 rollout.

**1. The placeholder is not replaced.** The [jobs documentation](https://docs.aws.amazon.com/iot/latest/developerguide/create-manage-jobs.html) gives `${aws:iot:s3-presigned-url-v2:https://s3.region.amazonaws.com/bucket/key}` as the placeholder and says that when a device requests the job document, AWS IoT generates the presigned URL and replaces it. I created a job with that placeholder and a `presignedUrlConfig`, then called `start-next-pending-job-execution` as the robot would:

```text
{"policy":"walk-v2","url":"${aws:iot:s3-presigned-url-v2:https://s3.us-east-1.amazonaws.com/robot-policies-000000000000/walk-v2.onnx}"}
RESULT: placeholder was NOT replaced
```

**2. Rollout settings are accepted but not returned by `describe-job`.** The [API reference](https://docs.aws.amazon.com/iot/latest/apireference/API_JobExecutionsRolloutConfig.html) describes `maximumPerMinute` as the maximum number of things notified of a pending job per minute. I created a job for the five robots with `maximumPerMinute=1` and listed the executions three seconds later. All five existed, with the same timestamp:

```text
   5 2026-12-21T23:23:37+07:00
```

`describe-job` returned `{}` for `jobExecutionsRolloutConfig`. In the first check it returned `{}` for `presignedUrlConfig` as well. I only measured the timestamps, and I can't tell whether the emulator would apply a rate in some other way. What I can say is that the rate I asked for left no trace in either place.

**3. Rules don't see shadow topics.** The [shadow MQTT page](https://docs.aws.amazon.com/iot/latest/developerguide/device-shadow-mqtt.html) says AWS IoT publishes a state document to `$aws/things/<thing>/shadow/update/delta` when `desired` and `reported` differ, and the [FROM clause page](https://docs.aws.amazon.com/iot/latest/developerguide/iot-sql-from.html) says a rule fires for each message on a topic that matches its filter. I made three rules that send to one SQS queue, one on the delta topic, one on `update/accepted` and one on a plain topic `robots/+/hello`. The shadow did get a delta. The queue got one message:

```text
the shadow itself has a delta:
{"desired":{"policy":"walk-v2"},"reported":{"policy":"walk-v1"},"delta":{"policy":"walk-v2"}}
messages that reached the queue in 8 s, by rule (count, rule):
   1 custom
```

The plain-topic rule is the control, and it fired. I did not run this on AWS, so the docs are what I'm comparing against. It's why the fleet table reads shadows directly instead of waiting for a delta event.

**4. An abort leaves no reason.** The [CLI page for jobs](https://docs.aws.amazon.com/iot/latest/developerguide/manage-job-cli.html) says that when a job is canceled because it met the criteria of an `AbortConfig`, the service adds auto-populated values for `comment` and `reasonCode`. After the walk-v3 job was `CANCELED`:

```text
{"status":"CANCELED","reasonCode":null,"comment":null,"abortConfig":{"criteriaList":[{"failureType":"FAILED","action":"CANCEL","thresholdPercentage":35.0,"minNumberOfExecutedThings":4}]}}
```

If your tooling decides what to do from `reasonCode`, it has nothing to read on the emulator.

## Tests

The seven tests passed in 4.28 s against the emulator. Each one resets the fleet first (deletes every `rollout-*` and `restore-*` job and re-seeds the shadows), so none depends on another. They cover scenario A, the walk-v3 schedule, the delta after it, the staged `IN_PROGRESS` robot, the restore, the wrong hash and the expired URL. `./destroy.sh` removes the jobs, shadows, things, group and bucket, and afterwards `list-things`, `list-thing-groups`, `list-jobs`, `list-topic-rules`, `list-buckets` and `list-queues` all came back empty. The only roles left in `list-roles` are the two service-linked ones the emulator starts with.

## What this does not show

The robots are scripts, and they talk to the HTTP data plane (`iot-data`, `iot-jobs-data`) instead of MQTT. The boot check is a flag plus a check for the string `FAKE-ONNX`, so it says nothing about whether a real policy would load. I didn't sign the artifact, so the only integrity check is the SHA-256 that travels in the same job document as the URL. Anyone who can edit the document can change both. I did not attach IoT policies to the robots, and AWS says not to use the emulator for security testing in any case.

With `maximumPerMinute: 2` the walk-v3 schedule would stretch over a few minutes on a service that applies the rate, so I haven't shown the same test passing on AWS. The abort numbers hold under both readings of the docs, but I only ran them here.

<!-- sources:
evidence/aws-emulator/2026-12-21/lab-06/03-scenario-b.log (walk-v3 table before and after the abort, duck-05 no pending job, describe-job reasonCode null and comment null, duck-03 shadow with delta)
evidence/aws-emulator/2026-12-21/lab-06/02-scenario-a.log (walk-v2 table, COMPLETED succeeded=5)
evidence/aws-emulator/2026-12-21/lab-06/04-restore.log (restore job, two QUEUED robots, COMPLETED succeeded=2)
evidence/aws-emulator/2026-12-21/lab-06/05-wrong-sha256.log (sha256 mismatch message)
evidence/aws-emulator/2026-12-21/lab-06/06-expired-url.log (download failed: HTTP 403)
evidence/aws-emulator/2026-12-21/lab-06/07-emulator-gaps.log (placeholder, rollout rate, shadow topics)
evidence/aws-emulator/2026-12-21/lab-06/08-pytest.log (7 passed in 4.28s)
evidence/aws-emulator/2026-12-21/lab-06/09-destroy.log and 10-leftovers.log
-->

## This post on other sites

* [AWS Builder Center](https://builder.aws.com/content/3NxT2QtL3m0leJSTPBP90V6LAyv/a-job-abort-cancels-only-the-robot-that-hadnt-started-an-ota-rollout-to-5-robots-with-iot-jobs-on-aws-emulator-and-four-places-it-differs-from-the-docs)
* [Viblo](https://viblo.asia/p/abort-mot-job-chi-huy-con-robot-chua-kip-chay-ota-cho-5-robot-bang-iot-jobs-tren-aws-emulator-va-bon-cho-no-khac-tai-lieu-AWVpXpMaV05): Vietnamese version
* [X Article](https://x.com/leebin89/article/2135932052520525993)
