---
channel: X Article (@leebin89)
source: ../../../drafts/2026-12-21-aws-emulator-bai-6-en.md
cover: cover.png (1500x600)
status: draft
---

# A job abort cancels only the robot that hadn't started: an OTA rollout with IoT Jobs on AWS Emulator

[VIDEO: video-16x9.mp4]

I wanted to see what an over-the-air update does when it goes wrong halfway. So I made five robots, `duck-01` to `duck-05`, and sent them a new version, `walk-v3`, on a schedule I fixed in advance: two robots succeed, two fail, and one hasn't started. The job aborts on the second failure. Here is the fleet right after that:

[CODE: text]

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

The robots are Python scripts inspired by small open-source biped robots that run an ONNX walking policy and keep the old release when a new one fails to boot. The `.onnx` files are a few fake bytes such as `FAKE-ONNX walk-v2`. Nothing here says anything about a real robot or a real product.

This is part 6 of a series on AWS Emulator, the official local emulator of the AWS APIs. I ran everything on 2026-12-21 against version 1.0.1348, in the Docker image, on an Apple-silicon Mac. No AWS account is involved. Along the way I found four places where the emulator does something different from what the AWS docs describe. Each one has a command you can run, and I put them near the end.

## The pieces

**A shadow says what a robot runs and what you want, and a job hands out the task.** A Device Shadow is a JSON document per thing with a `reported` part and a `desired` part. When they differ, the shadow adds a `delta` with the values that differ. IoT Jobs hands out one-off tasks. A job has a document, a list of targets and one execution per target, and each execution moves through `QUEUED`, `IN_PROGRESS` and a final status.

[IMAGE: part-6-architecture.png]

`deploy.sh` has three steps. It creates the bucket `robot-policies-000000000000` with three policy files, then the thing group `ducks` with five things, then one shadow per robot that reports `walk-v1` and a battery level. There is no Lambda and no HTTP API in this lab. `fleet_table.py` reads shadows and job executions with the SDK, which is also what produced the tables in this article.

## One rollout, step by step

**`rollout.py` writes `desired`, hashes the file, and creates a job with an abort rule.** The abort rule is the part to read:

[CODE: python]

```python
ABORT = {"criteriaList": [{"failureType": "FAILED", "action": "CANCEL",
                           "thresholdPercentage": 35, "minNumberOfExecutedThings": 4}]}
ROLLOUT = {"maximumPerMinute": 2}
```

The robot side is `robot.py`. It asks for the next pending job, downloads the file, compares the hash, runs a boot check, and reports. The end of it is the whole "keep the old release" behavior, and the job knows nothing about it:

[CODE: python]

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

The first scenario is the easy one. `walk-v2` goes out and all five robots succeed: the job ends `COMPLETED succeeded=5` and every shadow reports `walk-v2`. The pytest test for it also checks that the battery level in each shadow is still there, because a shadow update merges into the document and doesn't replace it.

## The abort

**The rule cancels the job when FAILED reaches 35%, once at least 4 robots have executed.** After `duck-01` and `duck-02` succeed and `duck-03` fails, the table says this:

[CODE: text]

```text
job rollout-20261221T162316-walk-v3: IN_PROGRESS  succeeded=2 failed=1 queued=2
```

One failure out of three finished executions is 33%, below the threshold, so the job carries on. Then `duck-04` fails, which makes 2 of 4, or 50%, and the job was `CANCELED` by the time I read the table one second later. `duck-05` was never started. When I ran its script it said `duck-05: no pending job`.

[IMAGE: part-6-abort-sequence.png]

The docs word the denominator two ways. One page counts things that "receive job execution notifications", another talks about "completed job executions". This lab can't tell the two readings apart. With 35%, the first failure stays under the threshold and the second goes over it either way.

The abort only touched `QUEUED` executions. The docs say `IN_PROGRESS` ones are not canceled. A test stages `duck-05` as `IN_PROGRESS` before the failures and asserts it still is afterwards. It passed, so the emulator agrees with the docs on this point.

## Delta, and putting the fleet back

**After the abort, `desired` is still `walk-v3` everywhere, on purpose.** `duck-03`, `duck-04` and `duck-05` never installed it, so their `delta` says `walk-v3`:

[CODE: text]

```text
{"desired":{"policy":"walk-v3"},"reported":{"policy":"walk-v2","battery_pct":75},"delta":{"policy":"walk-v3"}}
```

That is the shadow of `duck-03`. A non-empty delta means this robot hasn't reached what the operator asked for, which is true, and it stays true until someone decides what to do. I did not copy `walk-v3` into `reported` to make the table look clean.

`rollout.py --restore walk-v2` is the decision. It sets `desired` back to `walk-v2` for the whole fleet. `duck-03` to `duck-05` have an empty delta immediately, because they never left. `duck-01` and `duck-02` took `walk-v3`, so the script creates a second job only for those two. After they ran it, the job was `COMPLETED succeeded=2` and every delta was empty. The restore job has no abort rule, since it shouldn't cancel itself halfway.

## Two ways a robot refuses a file

**A wrong hash and an expired URL both fail the robot and keep the old policy.** For the first I created a job whose document carries 64 zeros as the SHA-256:

[CODE: text]

```text
duck-01: FAILED sha256 mismatch: expected 000000000000, got be5daec9eb02
```

The second comes from a workaround. The docs say AWS IoT replaces a placeholder in the job document with a presigned S3 URL, and the emulator doesn't, as the next section shows. So `rollout.py` signs the URL itself, and that URL has to outlive the whole rollout. I made one that lives one second and waited two. The robot reported `download failed: HTTP 403`, so the emulator checks the expiry. My first version of that message was the exception text, which copied the entire signed URL, credentials and signature included, into the job execution's status details. The robot now reports only `HTTP 403`.

## Four differences from the docs

**Each of these has a command in `emulator-gaps.sh`.** The fourth is one command after the walk-v3 rollout.

1. The placeholder is not replaced. I created a job with the documented presigned-URL placeholder and a `presignedUrlConfig`, then called `start-next-pending-job-execution` as the robot would:

[CODE: text]

```text
{"policy":"walk-v2","url":"${aws:iot:s3-presigned-url-v2:https://s3.us-east-1.amazonaws.com/robot-policies-000000000000/walk-v2.onnx}"}
RESULT: placeholder was NOT replaced
```

2. Rollout settings are accepted but not returned by `describe-job`. The docs describe `maximumPerMinute` as the most things notified per minute. I created a job for the five robots with `maximumPerMinute=1` and listed the executions three seconds later. All five existed, with the same timestamp, and `describe-job` returned `{}` for `jobExecutionsRolloutConfig`. I only measured timestamps, so I can't tell whether the emulator applies a rate in some other way. The rate I asked for left no trace in either place.

3. Rules don't see shadow topics. I made three rules that send to one SQS queue: one on the shadow delta topic, one on `update/accepted`, and one on a plain topic as the control. The shadow did get a delta, and the queue got one message, from the control rule only. I did not run this on AWS, so the docs are what I'm comparing against. It is why the fleet table reads shadows directly instead of waiting for a delta event.

4. An abort leaves no reason. The CLI docs say a job canceled by an `AbortConfig` gets auto-populated `comment` and `reasonCode`. After the walk-v3 job was `CANCELED`:

[CODE: text]

```text
{"status":"CANCELED","reasonCode":null,"comment":null,"abortConfig":{"criteriaList":[{"failureType":"FAILED","action":"CANCEL","thresholdPercentage":35.0,"minNumberOfExecutedThings":4}]}}
```

If your tooling decides what to do from `reasonCode`, it has nothing to read on the emulator.

## Tests

The seven tests passed in 4.28 s against the emulator. Each one resets the fleet first, so none depends on another. They cover scenario A, the walk-v3 schedule, the delta after it, the staged `IN_PROGRESS` robot, the restore, the wrong hash and the expired URL. `destroy.sh` removes the jobs, shadows, things, group and bucket, and afterwards the list commands for things, groups, jobs, rules, buckets and queues all came back empty.

## What this does not show

**The robots are scripts, and the boot check is a flag plus a check for the string `FAKE-ONNX`.** They talk to the HTTP data plane instead of MQTT, so none of this says whether a real policy would load. I didn't sign the artifact, so the only integrity check is the SHA-256 that travels in the same job document as the URL. Anyone who can edit the document can change both. I attached no IoT policies to the robots, and AWS says not to use the emulator for security testing in any case.

With `maximumPerMinute: 2` the walk-v3 schedule would stretch over a few minutes on a service that applies the rate, so I haven't shown the same test passing on AWS. The abort numbers hold under both readings of the docs, but I only ran them here.

## Full write-up

The long version has the full code, the doc links and the other parts of the series:

- DEV.to: https://dev.to/vovanduc/a-job-abort-cancels-only-the-robot-that-hadnt-started-an-ota-rollout-to-5-robots-with-iot-jobs-on-6g0
- Lab repo (folder `06-robot-fleet-ota/`): https://github.com/vovanduc/aws-emulator-labs
