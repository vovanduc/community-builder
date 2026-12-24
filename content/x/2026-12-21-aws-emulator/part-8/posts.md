---
channel: X (@leebin89)
status: posted 2026-12-24 (Article, Post A, reply 1, VI quote, Viblo reply, Post B + reply, Thread C) — see evidence/blog/2026-12-24-aws-emulator-part-8.md
assets: article.md, article.html, cover.png, video-16x9.mp4, video-9x16.mp4, part-8-architecture.png, part-8-race-sequence.png
---

# Posting plan: AWS Emulator part 8 on X

Same rules as parts 1 to 7: links go in the first reply (ADR 0005), times are ICT. Part 8 starts after the Part 7 thread (Sun 2027-01-24). The dates are my proposal, move them if you want.

DEV.to and Viblo are live (2026-12-24). `[Article link]` in reply 1 is filled in by `xPostsAfterArticle`.

Every post fits 280 weighted characters (no active Premium): a URL or bare domain counts 23, Vietnamese letters with diacritics count 2.

| # | When (ICT) | What |
|---|---|---|
| 1 | Day 36, Tue 2027-01-26, 21:00 | Publish the Article with `cover.png` |
| 2 | Day 36, 21:05 | Post A: 16:9 video + hook. Reply 1 carries the links. Pin the Article (replaces the Part 7 pin). |
| 3 | Day 36, 21:10 | Vietnamese post quoting Post A, reply with the Viblo link |
| 4 | Fri 2027-01-29, 20:30 | Post B: 9:16 video, different hook |
| 5 | Sun 2027-01-31, 20:30 | Thread C: five technical decisions |

Before publishing: pick a thumbnail frame for each video in Media Studio.

---

## 1 · Article

Title: `6 good payments hit the dead-letter queue without running once: SQS batches on AWS Emulator` (91 characters; X caps Article titles at 100). Cover: `cover.png`. Body: `article.md` (paste `article.html`, insert images, the video and code blocks at the markers). The DEV.to title is the same.

## 2 · Post A: 16:9 video (pin the Article)

```
10 payment webhooks, 1 for a missing order. All 10 hit the dead-letter queue; 6 never ran. 3 of 9 points arrived.

With partial batch response: 9 of 9, and only the bad one in the DLQ. On AWS Emulator. 45 s 👇
```

Attach: `video-16x9.mp4`

**Reply 1 (right after):**

```
Full write-up, part 8: signed webhook, SQS, Lambda, DynamoDB, partial batch response, a points ledger and a forced race.

Article: [Article link]
DEV.to: https://dev.to/vovanduc/6-good-payments-hit-the-dead-letter-queue-without-running-once-sqs-batches-on-aws-emulator-3jho
Lab repo: https://github.com/vovanduc/aws-emulator-labs
```

## 3 · Vietnamese post quoting Post A

```
10 webhook thanh toán, 1 cái trỏ tới đơn không tồn tại: cả 10 vào DLQ, 6 cái chưa chạy lần nào, chỉ cộng 3 trên 9 điểm.

Bài trên Viblo, link ở reply 👇
```

**Reply:** `https://viblo.asia/p/6-thanh-toan-hop-le-roi-vao-dlq-ma-chua-chay-lan-nao-batch-sqs-tren-aws-emulator-Nj4vgjvvJ6r`

## 4 · Post B: 9:16 video (Day 39)

```
"Check, then write" survived 3 sends of one payment: 12 points once.

Two runs at the same moment broke it: 20 points for a 10 point payment. A conditional write gave 10.

I forced the overlap with a barrier, on AWS Emulator. 45 s 👇
```

Attach: `video-9x16.mp4`. Reply: link to the Article (added by `xPostB`).

## 5 · Thread C: five decisions (Day 41)

**C1**

```
Five things from a payment webhook lab on AWS Emulator (HTTP API, SQS, Lambda, DynamoDB). Orders and customers are made up. Notes from my own run, release 1.0.1344 🧵
```

**C2** (attach `part-8-architecture.png`)

```
1/ Keep the receiver small.

It checks an HMAC over the raw body bytes, sends the message to SQS and answers 202. Parsing and re-serializing the JSON would change the bytes and fail a valid request.
```

**C3**

```
2/ Return the failed messages, not an error.

With ReportBatchItemFailures the worker catches errors per record and lists the failed messageIds. The 9 good messages ran once each. The bad one ran 3 times and went to the DLQ.
```

**C4** (attach `part-8-race-sequence.png`)

```
3/ Put the check inside the write.

Both runs can read "not seen", then both add points. The fix drops the read: one ledger item per payment, written with attribute_not_exists. The balance is the sum of the items.
```

**C5**

```
4/ Know where the fix stops.

Marking the order PAID and writing the ledger item are two writes. A forced error between them left PAID without points until redelivery. If they must change together, use TransactWriteItems.
```

**C6**

```
5/ Don't read AWS from emulator concurrency.

20 waiting messages, 1 s function: up to 18 runs overlapped at batch size 1, 2 at batch size 10. That says nothing about a real account.

Code: github.com/vovanduc/aws-emulator-labs
```

---

## After publishing

- Write the Article and post URLs into `evidence/blog/` and `content/index.md`.
- After 48h, check X Analytics and log the numbers.
