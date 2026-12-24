---
channel: X (@leebin89)
status: day 0 published 2026-10-24 (Article, Post A, Reply 1, VI quote + Viblo reply) — evidence/blog/2026-10-24-stage-drop-part-1-x-article.md; Post B and Thread C posted 2026-12-24 — evidence/blog/2026-12-24-x-post-b-thread-c.md
assets: video-16x9.mp4, video-9x16.mp4, video-thumbnail.png, cover.png, stage-drop-part-1-*.png
---

# Posting plan: stage-drop Part 1 on X

The X Article is the main piece. The posts below send people to it. Keep links out of post bodies and put them in the first reply. Reason (inference, not an official rule): the ranking model in xai-org/x-algorithm optimizes time spent on X, and an external link takes the reader away.

| # | When (ICT) | What | Premium feature used |
|---|---|---|---|
| 0 | Day 0, 20:00 | Teaser post (text only) | Long post, formatting |
| 1 | Day 0, 21:00 | Publish the Article (cover.png) | Articles |
| 2 | Day 0, 21:05 | Post A: 16:9 video + hook; reply with the Article link. **Pin the Article** (help.x.com: "Pin new Articles to your profile") | Video upload, Media Studio thumbnail, edit within 1h |
| 3 | Day 0, 21:10 | Vietnamese post quoting Post A | Long post |
| 4 | Day 2, 20:30 | Post B: 9:16 video for the mobile feed, different hook | Video, native scheduling |
| 5 | Day 4, 20:30 | Thread C: 3 design decisions + 2 diagrams | Long post, scheduling (first post only) |
| — | Daily, 15 min | Reply to 5–10 posts from Cloudflare/AWS/serverless/AI-infra accounts with something substantive | Reply prioritization |

21:00 ICT = 07:00 PT / 10:00 ET: Vietnam's evening overlaps the US morning (inference: a good window for both audiences; adjust once Analytics has data).

Before publishing: open the video in Media Studio (studio.x.com) and set `video-thumbnail.png` as the thumbnail. The video already has captions burned in, so no SRT file is needed.

---

## 0 · Teaser (Day 0, 20:00)

```
Cloudflare Drop: upload a zip, get a live URL, no account. Unclaimed after 60 min → gone.

I rebuilt it from scratch to see what "no account" really costs.

Write-up + live demo in an hour.
```

## 2 · Post A: 16:9 video (pin)

```
Instant static staging. No account.

I tore down Cloudflare Drop and rebuilt it open source:
→ upload a zip, get a live URL
→ one-shot claim link (only its SHA-256 is stored)
→ unclaimed for 60 min → 410 Gone, swept by cron
→ Workers + R2 + KV, the same core runs on a laptop

40s demo of the live lab 👇
```

Attach: `video-16x9.mp4`

**Reply 1 (right after):**
```
Full teardown, 3 design decisions, and how to run it locally in 5 minutes:
[Article link]

Code (MIT): github.com/vovanduc/stage-drop
Try it: lab.vovanduc.tech/stage-drop
```

## 3 · Vietnamese post quoting Post A

```
Mổ xẻ Cloudflare Drop rồi tự dựng lại bản open source: kéo thả file zip → có ngay URL live, không cần tài khoản. Không claim trong 60 phút thì site tự xoá.

Bài này nói về 3 quyết định thiết kế: token claim dùng một lần (chỉ lưu hash), TTL + cron dọn dẹp, và mức chặn lạm dụng tối thiểu.

Bản tiếng Việt đầy đủ trên Viblo, link ở reply 👇
```

**Reply:** `https://viblo.asia/p/staging-web-tinh-tuc-thi-khong-can-tai-khoan-mo-xe-cloudflare-drop-va-tu-dung-stage-drop-OXLA0xmwJGr`

## 4 · Post B: 9:16 video (Day 2)

```
The one thing to get right in a "no account" deploy tool: the claim link.

Mine: 128-bit random token → stored only as SHA-256 → consumed once → hash rotated.
Click it a second time and you get "Claim failed".

Watch it happen 👇
```

Attach: `video-9x16.mp4`. Reply: link to the Article (quote the Article post).

## 5 · Thread C: design decisions (Day 4)

**C1**
```
3 decisions behind stage-drop, my open-source clone of Cloudflare Drop 🧵
```
**C2** (attach `stage-drop-part-1-request-flow.png`)
```
1/ One core, swappable storage.

Hono for HTTP. BlobStore + MetaStore interfaces.
Laptop: disk + memory. Cloudflare: R2 + KV. AWS: S3 + DynamoDB TTL.

So "Cloudflare vs AWS" is a fair fight: same behavior, different adapters.
```
**C3** (attach `stage-drop-part-1-state-machine.png`)
```
2/ Expiry is a lifecycle, not a timer.

LiveUnclaimed → Claimed (kept)
LiveUnclaimed → Expired (410 Gone) → swept by a cron every 5 min

Claiming clears expiresAt and deletes the sweep index entry.
```
**C4**
```
3/ An abuse floor I state out loud.

10 MB, 500 files, zip-slip blocked, content types by allowlist, rate limit per IP.

Not included: malware scan, phishing detection, CAPTCHA. Pretending a weekend clone is a CDN is how you end up hosting phishing.
```
**C5**
```
The same core runs on Cloudflare (R2 + KV) and could run on AWS (S3 + DynamoDB TTL).

Which one do you expect to be cheaper at 1M deploys/month?

Code: github.com/vovanduc/stage-drop
```

---

## After publishing

- Write the Article and post URLs into `evidence/blog/` and `content/index.md`.
- After 48h, check X Analytics (impressions, profile visits, link clicks) and log the numbers in the evidence file.
