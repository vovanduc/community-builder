---
channel: X (@leebin89)
status: draft, nothing published. Dates are proposals. DEV.to and Viblo links do not exist yet and are filled in after publishing
assets: article.md, article.html, cover.png, video-16x9.mp4, video-9x16.mp4, part-5-flight-map.png, part-5-architecture.png, part-5-flight-sequence.png
---

# Posting plan: AWS Emulator part 5 on X

Same rules as parts 1 to 4: links go in the first reply (ADR 0005), times are ICT. Part 5 starts after the Part 4 thread (Sun 2027-01-03). The dates are my proposal, move them if you want.

**The DEV.to and Viblo links do not exist yet.** Publish the English article on DEV.to and the Vietnamese one on Viblo first, then replace every bracketed placeholder below and the `[PASTE DEV.TO URL, PART 5]` line at the end of `article.md` and `article.html`. Do not post while a placeholder is still in the text.

| # | When (ICT) | What |
|---|---|---|
| 1 | Day 15, Tue 2027-01-05, 21:00 | Publish the Article with `cover.png` |
| 2 | Day 15, 21:05 | Post A: 16:9 video + hook. Reply 1 carries the links. Pin the Article (replaces the Part 4 pin). |
| 3 | Day 15, 21:10 | Vietnamese post quoting Post A, reply with the Viblo link |
| 4 | Fri 2027-01-08, 20:30 | Post B: 9:16 video, different hook |
| 5 | Sun 2027-01-10, 20:30 | Thread C: five technical decisions |

Before publishing: pick a thumbnail frame for each video in Media Studio.

---

## 1 · Article

Title: `123 drone positions in, 9 stored: IoT Core and Location geofences on AWS Emulator`. Cover: `cover.png`. Body: `article.md` (paste `article.html`, insert images, the video and code blocks at the markers). The DEV.to title adds ", and the IoT action that does nothing". Use it here too if you want the series titles to match.

## 2 · Post A: 16:9 video (pin the Article)

```
I pointed an IoT Core rule at an Amazon Location tracker with the location action. The AWS Emulator accepted the rule, 123 drone positions went in, and the tracker stored none of them.

A queue and a small relay script fixed it. Then the geofence fired one ENTER and one EXIT, and the tracker kept 9 of the 123 positions. 40 s walkthrough 👇
```

Attach: `video-16x9.mp4`

**Reply 1 (right after):**

```
Full write-up, part 5: the IoT action that does nothing, why a Lambda can't call Location either, the relay workaround, and the TimeBased filter that keeps 9 of 123 positions.

Article: [Article link]
DEV.to: https://dev.to/vovanduc/123-drone-positions-in-9-stored-iot-core-and-location-geofences-on-aws-emulator-and-the-iot-3k6k
Lab repo: https://github.com/vovanduc/aws-emulator-labs
```

## 3 · Vietnamese post quoting Post A

```
Mình nối một rule IoT Core với tracker của Amazon Location bằng action location. AWS Emulator nhận rule, 123 vị trí drone đi vào, và tracker không lưu cái nào.

Mình đưa vị trí qua một queue và một script relay. Sau đó geofence bắn một ENTER và một EXIT, còn tracker giữ 9 trong 123 vị trí.

Bài tiếng Việt đầy đủ trên Viblo, link ở reply 👇
```

**Reply:** `https://viblo.asia/p/gui-vao-123-vi-tri-drone-chi-9-duoc-luu-iot-core-va-geofence-cua-location-tren-aws-emulator-va-action-iot-chang-lam-gi-ca-1QLxnZwx4Aw`

## 4 · Post B: 9:16 video (Day 18)

```
A synthetic drone crossed a rectangle I drew over Ho Chi Minh City. 123 positions in, one ENTER, one EXIT, and 12 altitude alerts for the 12 points above 120 m.

Then I asked the tracker what it kept: 9 positions, exactly 30 seconds apart. The geofence had still fired on samples that are not in that history.

The emulator numbers only. 40 s 👇
```

Attach: `video-9x16.mp4`. Reply: link to the Article.

## 5 · Thread C: five decisions (Day 20)

**C1**

```
Five things from a drone and geofence lab on AWS Emulator (IoT Core, Amazon Location, EventBridge, Lambda, DynamoDB). Notes from my own run, release v1.0.1348 🧵
```

**C2** (attach `part-5-architecture.png`)

```
1/ The IoT location rule action is accepted and stores nothing.

One rule with three actions on one topic: the SQS control delivered 1 message, the location action with templates stored 0 positions, and with fixed values it stored 0. I found nothing in the emulator log. I did not test real AWS.
```

**C3**

```
2/ A Lambda is no fallback.

The boto3 inside the emulator's Lambda raised "UnknownServiceError: Unknown service: 'location'" at the first call, not when the client was created. The boto3 on my Mac (1.45.5) has the client.
```

**C4** (attach `part-5-flight-sequence.png`)

```
3/ Sort before you relay.

The SQS rule action docs say no FIFO support and no ordering guarantee, and a geofence decides ENTER or EXIT by comparing a position with the previous one. So the relay script sorts by timestamp before it calls BatchUpdateDevicePosition. I did not test whether the emulator reorders messages.
```

**C5** (attach `part-5-flight-map.png`)

```
4/ TimeBased filtering keeps 9 of 123.

Updates faster than every 30 s are checked against the geofence but stored once per 30 s per device. My drone sent one every 2 s. ENTER (94 s) and EXIT (152 s) fired on samples that are not in the history. A map drawn from the history would show 9 dots.
```

**C6**

```
5/ Call depth was not the problem this time.

In part 3 the emulator cut nested in-process calls after 3 levels. Here the longest chain (tracker, geofence, EventBridge, Lambda, then DynamoDB and SNS to SQS) ran end to end with no queue in between. I can't say why. I ran none of this on real AWS.

Code and logs: github.com/vovanduc/aws-emulator-labs
```

---

## After publishing

- Write the Article and post URLs into `evidence/blog/` and `content/index.md`.
- After 48h, check X Analytics and log the numbers.
