---
channel: X (@leebin89)
status: posted 2026-12-24 (Article, Post A, reply 1, VI quote, Viblo reply; Post A, reply 1 and the VI post shortened to fit 280 characters); Post B and Thread C pending — see evidence/blog/2026-12-24-aws-emulator-parts-5-7-x.md
assets: article.md, article.html, cover.png, video-16x9.mp4, video-9x16.mp4, part-7-architecture.png, part-7-event-states.png, part-7-review-sequence.png
---

# Posting plan: AWS Emulator part 7 on X

Same rules as parts 1 to 6: links go in the first reply (ADR 0005), times are ICT. Part 7 starts after the Part 6 thread (Sun 2027-01-17). The dates are my proposal, move them if you want.

**The DEV.to and Viblo links do not exist yet.** Publish the English article on DEV.to and the Vietnamese one on Viblo first, then replace every bracketed placeholder below and the `[PASTE DEV.TO URL, PART 7]` line at the end of `article.md` and `article.html`. Do not post while a placeholder is still in the text.

| # | When (ICT) | What |
|---|---|---|
| 1 | Day 29, Tue 2027-01-19, 21:00 | Publish the Article with `cover.png` |
| 2 | Day 29, 21:05 | Post A: 16:9 video + hook. Reply 1 carries the links. Pin the Article (replaces the Part 6 pin). |
| 3 | Day 29, 21:10 | Vietnamese post quoting Post A, reply with the Viblo link |
| 4 | Fri 2027-01-22, 20:30 | Post B: 9:16 video, different hook |
| 5 | Sun 2027-01-24, 20:30 | Thread C: five technical decisions |

Before publishing: pick a thumbnail frame for each video in Media Studio.

---

## 1 · Article

Title: `61 Kinesis records, two replays, still one event: locked evidence and human review on AWS Emulator` (98 characters; X caps Article titles at 100). Cover: `cover.png`. Body: `article.md` (paste `article.html`, insert images, the video and code blocks at the markers). The DEV.to title is "One event from 61 Kinesis records, still one after two replays: a pipeline with locked evidence and human review on AWS Emulator".

## 2 · Post A: 16:9 video (pin the Article)

```
61 Kinesis records, then the same 61 again, then the whole stream replayed from TRIM_HORIZON on AWS Emulator.

Still one event. A person had confirmed it (240,000 VND estimated cost) and no replay reset that. Its clip could not be deleted under retention. 42 s 👇
```

Attach: `video-16x9.mp4`

**Reply 1 (right after):**

```
Full write-up, part 7: derived event IDs, a DynamoDB transaction, a Step Functions task token, S3 Object Lock, and forced replays.

Article: [Article link]
DEV.to: https://dev.to/vovanduc/one-event-from-61-kinesis-records-still-one-after-two-replays-a-pipeline-with-locked-evidence-and-4c2a
Lab repo: https://github.com/vovanduc/aws-emulator-labs
```

## 3 · Vietnamese post quoting Post A

```
61 bản ghi Kinesis, gửi lại lần hai, rồi phát lại cả stream trên AWS Emulator: vẫn chỉ một sự kiện, và trạng thái đã duyệt không bị đặt lại.

Bài trên Viblo, link ở reply 👇
```

**Reply:** `https://viblo.asia/p/61-ban-ghi-kinesis-ra-1-su-kien-phat-lai-hai-lan-van-chi-1-pipeline-co-clip-bi-khoa-va-nguoi-duyet-tren-aws-emulator-1j4lQl6MJwl`

## 4 · Post B: 9:16 video (Day 32)

```
The review step is one Step Functions state. It sends a message with a task token to SQS and waits.

The reviewer script reads the queue, puts back every message that isn't its own, calls SendTaskSuccess, and deletes the message only after that call worked. A confirmed event then gets a cost: 1 hour x 3 workers x 80,000 = 240,000 VND.

Synthetic data and a rate I made up. 42 s 👇
```

Attach: `video-9x16.mp4`. Reply: link to the Article.

## 5 · Thread C: five decisions (Day 34)

**C1**

```
Five things from an event pipeline lab on AWS Emulator (Kinesis, Lambda, DynamoDB, Step Functions, S3 Object Lock). One crane, 61 records, all synthetic. Notes from my own run, release v1.0.1348 🧵
```

**C2** (attach `part-7-architecture.png`)

```
1/ Derive the event ID from the data.

Kinesis delivers at least once. The ID is a hash of site, zone, resource and the start time of the idle span, so whichever record or delivery closes the span produces the same ID.
```

**C3** (attach `part-7-review-sequence.png`)

```
2/ Close a span in one transaction.

TransactWriteItems puts the event with attribute_not_exists and resets the span state together. On a replay the condition fails and the whole transaction is cancelled. That is the expected outcome, so the handler logs "already exists" and moves on. Any other cancellation reason is re-raised.
```

**C4** (attach `part-7-event-states.png`)

```
3/ Count log lines as well as rows.

A row count would also pass if the new mapping delivered nothing. The test waits for four "already exists" lines in CloudWatch Logs, so a replay that never ran fails by timeout instead of passing by default.
```

**C5**

```
4/ The emulator gave me no real duplicates.

Before I forced replays I saw zero duplicate-event conflicts. I forced two: the same records sent again, and a new mapping at TRIM_HORIZON. Disable then enable replayed nothing. Don't count on the emulator to test your idempotency.
```

**C6**

```
5/ A locked bucket slows teardown.

With a COMPLIANCE retention of 60 s, destroy took 60.7 s in total, almost all of it waiting. Deleting the locked version returned AccessDenied. The Object Lock page says no user, root included, can delete a version under COMPLIANCE before the date. I ran none of this on real AWS.

Code and logs: github.com/vovanduc/aws-emulator-labs
```

---

## After publishing

- Write the Article and post URLs into `evidence/blog/` and `content/index.md`.
- After 48h, check X Analytics and log the numbers.
