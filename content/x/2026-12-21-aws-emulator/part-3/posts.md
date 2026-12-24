---
channel: X (@leebin89)
status: posted 2026-12-21 (Article, Post A, reply 1, VI quote, Viblo reply); Post B and Thread C posted 2026-12-24 (evidence/blog/2026-12-24-x-post-b-thread-c.md) — see evidence/blog/2026-12-21-aws-emulator-parts-2-4-x.md
assets: article.md, article.html, cover.png, video-16x9.mp4, video-9x16.mp4, part-3-event-flow.png, part-3-order-status.png
---

# Posting plan: AWS Emulator part 3 on X

Same rules as parts 1 and 2: links go in the first reply (ADR 0005), times are ICT. Part 3 starts two days after Part 1.

| # | When (ICT) | What |
|---|---|---|
| 1 | Day 2, Wed 2026-12-23, 21:00 | Publish the Article with `cover.png` |
| 2 | Day 2, 21:05 | Post A: 16:9 video + hook. Reply 1 carries the links. Pin the Article (replaces the Part 2 pin). |
| 3 | Day 2, 21:10 | Vietnamese post quoting Post A, reply with the Viblo link |
| 4 | Fri 2026-12-25, 20:30 | Post B: 9:16 video, different hook |
| 5 | Sun 2026-12-27, 20:30 | Thread C: five technical decisions |

Before publishing: pick a thumbnail frame for each video in Media Studio.

---

## 1 · Article

Title: `Three permission mistakes that pass the first call on AWS Emulator`. Cover: `cover.png`. Body: `article.md` (paste `article.html`, insert images, the video and code blocks at the markers). The DEV.to title adds ": an event-driven Orders app with EventBridge, Step Functions and SNS". Use it here too if you want the series titles to match.

## 2 · Post A: 16:9 video (pin the Article)

```
3 permission mistakes I made on purpose on AWS Emulator. Each one returned success on the call that caused it:

sns publish → a MessageId
events put-events → FailedEntryCount: 0
create-state-machine → an ARN

The messages never arrived. 49 s walkthrough 👇
```

Attach: `video-16x9.mp4`

**Reply 1 (right after):**

```
Full write-up, part 3: the event-driven Orders app, the three cases with the exact log lines, and a call-chain limit I hit.

Article: [Article link]
DEV.to: https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4
Lab repo: https://github.com/vovanduc/aws-emulator-labs
```

## 3 · Vietnamese post quoting Post A

```
Ba lỗi permission mình cố ý gây ra trên AWS Emulator đều báo thành công ngay ở lệnh gây lỗi.

sns publish in MessageId. put-events báo FailedEntryCount: 0. create-state-machine in ARN. Message thì không bao giờ tới.

Bài tiếng Việt đầy đủ trên Viblo, link ở reply 👇
```

**Reply:** `https://viblo.asia/p/ba-loi-permission-van-qua-duoc-lenh-dau-tien-tren-aws-emulator-app-orders-event-driven-voi-eventbridge-step-functions-va-sns-gjLN07bj432`

## 4 · Post B: 9:16 video (Day 4)

```
The fix for a silent SNS → SQS failure is one queue policy.

Without it: publish prints a MessageId, receive-message prints null.
With it, limited to the topic by aws:SourceArn: the next message arrives.

before-fix never did.

Watch it 👇
```

Attach: `video-9x16.mp4`. Reply: link to the Article.

## 5 · Thread C: five decisions (Day 6)

**C1**

```
Five things from an event-driven Orders lab on AWS Emulator (EventBridge, SQS, Pipes, Step Functions, SNS). Notes from my own run, release v1.0.1344 🧵
```

**C2** (attach `part-3-event-flow.png`)

```
1/ A limit I hit: "a chain of in-process calls already 3 deep".

HTTP API → Lambda → PutEvents → rule → state machine → task failed, for a Lambda task and a DynamoDB task alike. Invoke the Lambda directly, one call less, and both SUCCEEDED.
```

**C3**

```
2/ I found nothing about it in the 15 pages of the user guide I fetched, so it is an observation of 1.0.1344, not documented behavior.

The design that works: rule → SQS → EventBridge Pipe → Step Functions. My reading (inference): the Pipe starts a fresh chain.
```

**C4** (attach `part-3-order-status.png`)

```
3/ Idempotency is a conditional update.

SQS standard queues deliver at least once. Confirm only updates an order that is still PENDING: attribute_exists(orderId) AND #s = :pending. A second run ends in AlreadyProcessed and the order stays CONFIRMED.
```

**C5**

```
4/ A role that trusts the wrong service fails late.

create-state-machine worked. The execution failed: "The principal states.amazonaws.com is not authorized to assume the provided role."

Fix: iam update-assume-role-policy with states.amazonaws.com.
```

**C6**

```
5/ Test the delivery, not the call.

PutEvents said FailedEntryCount 0 while the rule's FailedInvocations metric said Sum 1.0. I ran none of this on real AWS, so none of it shows my policies are right there.

Code and logs: github.com/vovanduc/aws-emulator-labs
```

---

## After publishing

- Write the Article and post URLs into `evidence/blog/` and `content/index.md`.
- After 48h, check X Analytics and log the numbers.
