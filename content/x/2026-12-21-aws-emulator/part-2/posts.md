---
channel: X (@leebin89)
status: posted 2026-12-21 (Article, Post A, reply 1, VI quote, Viblo reply); Post B and Thread C posted 2026-12-24 (evidence/blog/2026-12-24-x-post-b-thread-c.md) — see evidence/blog/2026-12-21-aws-emulator-parts-2-4-x.md
assets: article.md, article.html, cover.png, video-16x9.mp4, video-9x16.mp4, part-2-architecture.png, part-2-post-orders.png
---

# Posting plan: AWS Emulator part 2 on X

Same rules as part 1: links go in the first reply (ADR 0005), times are ICT, and Part 2 starts the day after Part 1.

| # | When (ICT) | What |
|---|---|---|
| 1 | Day 1, Tue 2026-12-22, 21:00 | Publish the Article with `cover.png` |
| 2 | Day 1, 21:05 | Post A: 16:9 video + hook. Reply 1 carries the links. Pin the Article (replaces the Part 1 pin). |
| 3 | Day 1, 21:10 | Vietnamese post quoting Post A, reply with the Viblo link |
| 4 | Thu 2026-12-24, 20:30 | Post B: 9:16 video, different hook |
| 5 | Sat 2026-12-26, 20:30 | Thread C: five technical decisions |

Before publishing: pick a thumbnail frame for each video in Media Studio.

---

## 1 · Article

Title: `A serverless Orders API in 8 seconds, no AWS account: Lambda, HTTP API and DynamoDB on AWS Emulator`. Cover: `cover.png`. Body: `article.md` (paste `article.html`, insert images, videos and code blocks at the markers).

## 2 · Post A: 16:9 video (pin the Article)

```
A serverless API in 8 seconds, no AWS account.

On AWS Emulator, deploy.sh built an IAM role, a DynamoDB table, a Lambda, an HTTP API and the permission that ties them.

Then curl got a 201 and 10 pytest tests passed over HTTPS.

44 s, with the step I skipped on purpose 👇
```

Attach: `video-16x9.mp4`

**Reply 1 (right after):**

```
Full write-up, part 2: the five deploy steps, the 500 you get without add-permission, money as Decimal, and what the Lambda runtime really is.

Article: [Article link]
DEV.to: https://dev.to/vovanduc/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator-5cj1
Lab repo: https://github.com/vovanduc/aws-emulator-labs
```

## 3 · Vietnamese post quoting Post A

```
Dựng một API serverless trong 8 giây, không cần tài khoản AWS.

Trên AWS Emulator, deploy.sh tạo IAM role, bảng DynamoDB, Lambda, HTTP API và permission nối chúng. Sau đó curl nhận 201 và 10 test pytest đều đạt.

Bài tiếng Việt đầy đủ trên Viblo, link ở reply 👇
```

**Reply:** `https://viblo.asia/p/orders-api-serverless-trong-8-giay-khong-can-tai-khoan-aws-lambda-http-api-va-dynamodb-tren-aws-emulator-ZoJjea7Z4Y7`

## 4 · Post B: 9:16 video (Day 3)

```
The 500 that says nothing.

I skipped one step on purpose, lambda add-permission. Every route of the API answered:

{"message":"Internal Server Error"}

The reason was in the emulator log: one line, naming the route.

Watch it 👇
```

Attach: `video-9x16.mp4`. Reply: link to the Article.

## 5 · Thread C: five decisions (Day 5)

**C1**

```
Five decisions behind a small Orders API (Lambda + HTTP API + DynamoDB) that I deployed in 8 s on AWS Emulator. Notes from my own run 🧵
```

**C2** (attach `part-2-architecture.png`)

```
1/ Test the real endpoint.

10 pytest tests call the HTTPS API and trust the emulator's CA. Nothing is mocked, so a missing permission or a wrong route key turns the suite red. A unit test of parse_order alone would pass either way.
```

**C3**

```
2/ Money is Decimal, and the server decides the total.

In Python 3 * 0.1 is 0.30000000000000004, and 3 * Decimal('0.1') is 0.3. json.loads(parse_float=Decimal) keeps it exact. A total or status sent by the client is dropped.
```

**C4** (attach `part-2-post-orders.png`)

```
3/ The response body tells you who answered.

My 404 has a space after the colon, because json.dumps writes it. The gateway's own {"message":"Not Found"} has none. So you know whether the Lambda ran.
```

**C5**

```
4/ Don't assume the Lambda runtime is real Lambda.

My probe: platform.machine() = x86_64 on an arm64 Mac, boto3 1.0.0 in /var/runtime, no requests or numpy, and os.listdir('/') raises Errno 38.

Observed, not documented.
```

**C6**

```
5/ The loop is the point.

First POST after deploy: 238 ms. The next ones: 8 to 9.4 ms. One laptop, one run each, so not a benchmark. But edit, deploy, call fits in seconds.

Part 3: three permission mistakes that pass the first call.
```

---

## After publishing

- Write the Article and post URLs into `evidence/blog/` and `content/index.md`.
- After 48h, check X Analytics and log the numbers.
