---
channel: X (@leebin89)
status: posted 2026-12-21 (Article, Post A, reply 1, VI quote, Viblo reply); Post B and Thread C pending — see evidence/blog/2026-12-21-aws-emulator-parts-2-4-x.md
assets: article.md, article.html, cover.png, video-16x9.mp4, video-9x16.mp4, part-4-architecture.png, part-4-search-sequence.png
---

# Posting plan: AWS Emulator part 4 on X

Same rules as parts 1 to 3: links go in the first reply (ADR 0005), times are ICT. Part 4 starts after the Part 3 thread (Sun 2026-12-27). The dates are my proposal, move them if you want.

| # | When (ICT) | What |
|---|---|---|
| 1 | Day 8, Tue 2026-12-29, 21:00 | Publish the Article with `cover.png` |
| 2 | Day 8, 21:05 | Post A: 16:9 video + hook. Reply 1 carries the links. Pin the Article (replaces the Part 3 pin). |
| 3 | Day 8, 21:10 | Vietnamese post quoting Post A, reply with the Viblo link |
| 4 | Fri 2027-01-01, 20:30 | Post B: 9:16 video, different hook |
| 5 | Sun 2027-01-03, 20:30 | Thread C: five technical decisions |

Before publishing: pick a thumbnail frame for each video in Media Studio.

---

## 1 · Article

Title: `Semantic search in 13 ms with no AWS account: S3 Vectors on AWS Emulator`. Cover: `cover.png`. Body: `article.md` (paste `article.html`, insert images, the video and code blocks at the markers). The DEV.to title adds ", and the one thing it can't fake, Bedrock embeddings". Use it here too if you want the series titles to match.

## 2 · Post A: 16:9 video (pin the Article)

```
I asked the AWS Emulator for a Bedrock embedding. HTTP 424: no model runs in it.

So I ran a small model on my own CPU, put the vectors in S3 Vectors on the emulator, and put a Lambda and an HTTP API in front.

12.6 ms median round trip. 43 s walkthrough 👇
```

Attach: `video-16x9.mp4`

**Reply 1 (right after):**

```
Full write-up, part 4: the local-embedding split, the three queries with their distances, the latency table, and a permission mistake that returns a bare 500.

Article: [Article link]
DEV.to: https://dev.to/vovanduc/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-4ph8
Lab repo: https://github.com/vovanduc/aws-emulator-labs
```

## 3 · Vietnamese post quoting Post A

```
Mình gọi thử Bedrock embedding trên AWS Emulator và nhận HTTP 424: emulator không chạy model nào.

Nên mình chạy một model nhỏ ngay trên CPU của máy, đưa vector vào S3 Vectors trên emulator, rồi đặt Lambda và HTTP API phía trước. Trung vị cả vòng là 12,6 ms.

Bài tiếng Việt đầy đủ trên Viblo, link ở reply 👇
```

**Reply:** `https://viblo.asia/p/semantic-search-13-ms-khong-can-tai-khoan-aws-s3-vectors-tren-aws-emulator-va-thu-duy-nhat-no-khong-gia-duoc-la-bedrock-embeddings-kY4gDanqJAe`

## 4 · Post B: 9:16 video (Day 11)

```
The query: "something to keep my drink cold on a hot day".

First hit: Insulated steel bottle, distance 0.280. Next: a humidifier at 0.353.

Add category kitchen and a maximum price of 30: the humidifier drops out.

The emulator numbers only. 43 s 👇
```

Attach: `video-9x16.mp4`. Reply: link to the Article.

## 5 · Thread C: five decisions (Day 13)

**C1**

```
Five things from a semantic search lab on AWS Emulator (S3 Vectors, Lambda, HTTP API, a local embedding model). Notes from my own run, release v1.0.1344 🧵
```

**C2** (attach `part-4-architecture.png`)

```
1/ Bedrock can't embed here.

amazon.titan-embed-text-v2:0 returned HTTP 424 ModelErrorException. cohere.embed-english-v3 got the same answer, yet list-foundation-models shows 126 models, 13 of them embedding models. The control plane is complete and nothing behind it computes.
```

**C3**

```
2/ So the model stays on the Mac.

BGE small, 384 dimensions, 65 MB on disk. Every AWS call goes to the emulator. The Lambda never sees text: the client sends a ready query vector plus an optional category and maximum price.
```

**C4** (attach `part-4-search-sequence.png`)

```
3/ Index settings are fixed at creation.

Dimension, distance metric and the non-filterable keys. I marked description non-filterable. A filter on such a key returns "ValidationException: Invalid filter" and nothing more, so a wrong guess is slow to debug.
```

**C5**

```
4/ A filter narrows the candidates, it doesn't judge them.

--category audio on the muddy-paths query returned earbuds, a speaker and headphones at distances 0.437 to 0.520. A category that doesn't exist returned an empty list with HTTP 200. Nothing in the handler cuts off far results.
```

**C6**

```
5/ The permission mistake: QueryVectors alone is not enough.

With returnMetadata or a filter you also need s3vectors:GetVectors. Without it the API answered a bare 500, and the cause showed up only when I invoked the Lambda directly. I ran none of this on real AWS.

Code and logs: github.com/vovanduc/aws-emulator-labs
```

---

## After publishing

- Write the Article and post URLs into `evidence/blog/` and `content/index.md`.
- After 48h, check X Analytics and log the numbers.
