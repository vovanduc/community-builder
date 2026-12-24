---
channel: X (@leebin89)
status: posted 2026-12-21 (Article, Post A, reply 1, VI quote, Viblo reply); Post B and Thread C posted 2026-12-24 (evidence/blog/2026-12-24-x-post-b-thread-c.md) — see evidence/blog/2026-12-21-aws-emulator-part-1-x.md
assets: article.md, article.html, cover.png, video-16x9.mp4, video-9x16.mp4, part-1-request-path.png, part-1-lifecycle.png
---

# Posting plan: AWS Emulator part 1 on X

The X Article is the main piece. The posts send people to it. Keep links out of post bodies and put them in the first reply (ADR 0005). Times are ICT. 21:00 ICT is 07:00 PT, so Vietnam's evening overlaps the US morning (inference, adjust once Analytics has data).

| # | When (ICT) | What |
|---|---|---|
| 1 | Day 0, Mon 2026-12-21, 21:00 | Publish the Article with `cover.png` |
| 2 | Day 0, 21:05 | Post A: 16:9 video + hook. Reply 1 carries the links. Pin the Article. |
| 3 | Day 0, 21:10 | Vietnamese post quoting Post A, reply with the Viblo link |
| 4 | Wed 2026-12-23, 20:30 | Post B: 9:16 video, different hook |
| 5 | Fri 2026-12-25, 20:30 | Thread C: five technical decisions |

Parts 2 and 3 start on 2026-12-22 and 2026-12-23 at 21:00. Their own `posts.md` list the follow-up slots. Part 1's Post B (12-23, 20:30) lands before Part 3's Article (21:00), so they never collide.

Before publishing: open each video in Media Studio and pick a thumbnail frame. The captions are burned in, so no SRT is needed.

---

## 1 · Article

Title: `AWS Emulator on my Mac: 49 s to build, 80.1% fidelity, and all state lost on stop`. Cover: `cover.png`. Body: `article.md` (paste `article.html`, insert images, videos and code blocks at the markers).

## 2 · Post A: 16:9 video (pin the Article)

```
I ran AWS's local emulator on my Mac and measured it.

49 s to build the Docker image (457 MB)
80.1% of its fidelity tests pass (55,752 of 69,622)
Bedrock Runtime: 62.6%
State lives in RAM. Stop it and every resource is gone.

40 s walkthrough 👇
```

Attach: `video-16x9.mp4`

**Reply 1 (right after):**

```
Full write-up, part 1: install in Docker, point the CLI at it, read the fidelity score, and the errors I hit.

Article: [Article link]
DEV.to: https://dev.to/vovanduc/aws-emulator-on-my-mac-49-s-to-build-801-fidelity-and-all-state-lost-on-stop-5f3p
Lab repo: https://github.com/vovanduc/aws-emulator-labs
```

## 3 · Vietnamese post quoting Post A

```
Mình chạy thử AWS Emulator (giả lập AWS ngay trên máy) và đo từng con số.

Build Docker image 49 giây (457 MB). 80,1% fidelity test đạt (55.752/69.622). Dừng process là mất hết tài nguyên vì state nằm trong RAM.

Bài tiếng Việt đầy đủ trên Viblo, link ở reply 👇
```

**Reply:** `https://viblo.asia/p/aws-emulator-tren-mac-cua-minh-build-49-giay-dat-801-fidelity-dung-la-mat-het-state-QyJKzn3Q4Me`

## 4 · Post B: 9:16 video (Day 2)

```
Before you trust a green test on a local AWS emulator, run one command:

aws sts get-caller-identity

Account 000000000000 means you're on the emulator. Your own account ID means your calls are going to real AWS.

Watch the check, then the smoke test 👇
```

Attach: `video-9x16.mp4`. Reply: link to the Article (quote the Article post).

## 5 · Thread C: five decisions (Day 4)

**C1**

```
Five things I'd tell anyone before they trust a green test on AWS Emulator. All from my own run on a Mac, release v1.0.1344 🧵
```

**C2** (attach `part-1-request-path.png`)

```
1/ Bind every published port to 127.0.0.1.

In docker run, each -p starts with 127.0.0.1:. Without it, the docs say Docker opens the emulator to your whole network, and the resource ports (9298-9317) check no signature.
```

**C3**

```
2/ Unset your AWS keys.

Environment credentials beat the credentials file. A made-up key pair gave InvalidClientTokenId on STS and InvalidAccessKeyId on S3.

Then sts get-caller-identity: 000000000000 is the emulator, your own ID means stop.
```

**C4**

```
3/ Use 127.0.0.1, not localhost.

With localhost the Node SDK moves the bucket name into the host name, and CreateBucket failed: "Host: node-check-1797824128603.localhost. is not in the cert's altnames".

The AWS CLI was fine. It depends on the SDK.
```

**C5**

```
4/ Read the score per service, not the headline.

80.1% overall. dynamodb 93.7%, lambda 83.7%, bedrock-runtime 62.6%.

My Bedrock Converse call returned a stub: "No language model runs in this emulator."
```

**C6** (attach `part-1-lifecycle.png`)

```
5/ State lives in RAM.

I created a bucket, ran docker stop, started it again: bucket count 0. The keys and the CA cert are regenerated at each start, so copy the cert again if you pasted it into a Java trust store.

Part 2: a serverless Orders API in 8 seconds.
```

---

## After publishing

- Write the Article and post URLs into `evidence/blog/` and `content/index.md`.
- After 48h, check X Analytics (impressions, profile visits, link clicks) and log the numbers.
