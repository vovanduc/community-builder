---
channel: X (@leebin89)
status: draft, nothing published. Dates are proposals. DEV.to and Viblo links do not exist yet and are filled in after publishing
assets: article.md, article.html, cover.png, video-16x9.mp4, video-9x16.mp4, part-6-architecture.png, part-6-abort-sequence.png
---

# Posting plan: AWS Emulator part 6 on X

Same rules as parts 1 to 5: links go in the first reply (ADR 0005), times are ICT. Part 6 starts after the Part 5 thread (Sun 2027-01-10). The dates are my proposal, move them if you want.

**The DEV.to and Viblo links do not exist yet.** Publish the English article on DEV.to and the Vietnamese one on Viblo first, then replace every bracketed placeholder below and the `[PASTE DEV.TO URL, PART 6]` line at the end of `article.md` and `article.html`. Do not post while a placeholder is still in the text.

| # | When (ICT) | What |
|---|---|---|
| 1 | Day 22, Tue 2027-01-12, 21:00 | Publish the Article with `cover.png` |
| 2 | Day 22, 21:05 | Post A: 16:9 video + hook. Reply 1 carries the links. Pin the Article (replaces the Part 5 pin). |
| 3 | Day 22, 21:10 | Vietnamese post quoting Post A, reply with the Viblo link |
| 4 | Fri 2027-01-15, 20:30 | Post B: 9:16 video, different hook |
| 5 | Sun 2027-01-17, 20:30 | Thread C: five technical decisions |

Before publishing: pick a thumbnail frame for each video in Media Studio.

---

## 1 · Article

Title: `A job abort cancels only the robot that hadn't started: an OTA rollout with IoT Jobs on AWS Emulator`. Cover: `cover.png`. Body: `article.md` (paste `article.html`, insert images, the video and code blocks at the markers). The DEV.to title says "an OTA rollout to 5 robots with IoT Jobs on AWS Emulator, and four places it differs from the docs". Use it here too if you want the series titles to match.

## 2 · Post A: 16:9 video (pin the Article)

```
I rolled an over-the-air update out to 5 simulated robots with IoT Jobs on the AWS Emulator, and made it go wrong on purpose: two succeed, two fail, and one never starts.

The abort canceled exactly one execution, the robot that was still QUEUED. The two that had succeeded kept the new version. 52 s walkthrough 👇
```

Attach: `video-16x9.mp4`

**Reply 1 (right after):**

```
Full write-up, part 6: the shadow delta, the SHA-256 check, the restore job, and four places where the emulator differs from the docs.

Article: [Article link]
DEV.to: https://dev.to/vovanduc/a-job-abort-cancels-only-the-robot-that-hadnt-started-an-ota-rollout-to-5-robots-with-iot-jobs-on-6g0
Lab repo: https://github.com/vovanduc/aws-emulator-labs
```

## 3 · Vietnamese post quoting Post A

```
Mình đẩy một bản cập nhật OTA xuống 5 con robot giả lập bằng IoT Jobs trên AWS Emulator, và cố ý làm nó hỏng giữa chừng: hai con thành công, hai con thất bại, một con chưa kịp chạy.

Abort chỉ hủy đúng một execution, của con robot còn QUEUED. Hai con đã thành công vẫn giữ bản mới, nên abort không phải rollback.

Bài tiếng Việt đầy đủ trên Viblo, link ở reply 👇
```

**Reply:** `https://viblo.asia/p/abort-mot-job-chi-huy-con-robot-chua-kip-chay-ota-cho-5-robot-bang-iot-jobs-tren-aws-emulator-va-bon-cho-no-khac-tai-lieu-AWVpXpMaV05`

## 4 · Post B: 9:16 video (Day 25)

```
After the abort, desired was still walk-v3 on all five robots.

The three that never installed it showed walk-v3 as their delta, and I left it that way on purpose. One restore command then put the fleet back to walk-v2, with a second job for only the two robots that had taken v3.

The emulator numbers only. 52 s 👇
```

Attach: `video-9x16.mp4`. Reply: link to the Article.

## 5 · Thread C: five decisions (Day 27)

**C1**

```
Five things from an OTA rollout lab on AWS Emulator (IoT Jobs, Device Shadow, S3). Five simulated robots, one abort rule. Notes from my own run, release v1.0.1348 🧵
```

**C2** (attach `part-6-architecture.png`)

```
1/ An abort is not a rollback.

The rule: cancel when FAILED reaches 35%, once at least 4 robots have executed. After 2 failures out of 4 (50%) the job was CANCELED, and only duck-05, still QUEUED, was canceled. duck-01 and duck-02 kept walk-v3.
```

**C3** (attach `part-6-abort-sequence.png`)

```
2/ Two readings of the denominator.

One docs page counts things that "receive job execution notifications", another counts completed executions. With 35% the first failure is 33% of 3 and the second is 50% of 4, so both readings give the same result here. This lab can't tell them apart.
```

**C4**

```
3/ The robot keeps the old release, not the job.

The job knows nothing about it. My robot script writes the new version into its shadow only when the policy boots, so the two failed robots still report walk-v2 and carry a delta of walk-v3 until someone decides what to do.
```

**C5**

```
4/ The emulator differs from the docs in four places.

The presigned-URL placeholder in a job document is not replaced. describe-job returns {} for the rollout config I set. Rules on shadow topics don't fire. A job canceled by an abort has reasonCode null and comment null. Each one has a command in the repo.
```

**C6**

```
5/ A signed URL in a status message is a leak.

My first robot copied the exception text into the job execution's status details, and that text held the whole signed URL with credentials and signature. It now reports only HTTP 403. I ran none of this on real AWS.

Code and logs: github.com/vovanduc/aws-emulator-labs
```

---

## After publishing

- Write the Article and post URLs into `evidence/blog/` and `content/index.md`.
- After 48h, check X Analytics and log the numbers.
