---
channel: X Article (@leebin89)
source: ../../drafts/2026-09-23-stage-drop-bai-1-en.md
cover: cover.png (1500×600)
status: draft
---

# I rebuilt Cloudflare Drop in a weekend. Here's what "no account" really costs.

[VIDEO: video-16x9.mp4]

Drop a zip. Get a live URL. Claim it within 60 minutes, or it vanishes.

That's [Cloudflare Drop](https://www.cloudflare.com/drop/): instant static staging with **no sign-up**. I wanted to know what it takes to ship that loop for real, so I tore it down and rebuilt it as an open-source clone: **stage-drop**.

You can try it right now: [lab.vovanduc.tech/stage-drop](https://lab.vovanduc.tech/stage-drop/)

This is Part 1 of 4. Next: the same code on Workers in depth, then AWS, then agent-first (llms.txt + MCP).

## The whole product is one loop

1. You upload a .zip with an index.html.
2. You get two URLs back: a **live URL** (share it) and a **claim URL** (treat it like a password).
3. Open the claim URL within 60 minutes → the site stays. Skip it → the site is gone.

That's it. **Everything hard hangs off that loop:** abuse, expiry, token theft, and docs that AI agents can follow.

## Why would Cloudflare give this away?

Looking at it as a product lead, Drop isn't a toy. It's a funnel:

- **Zero friction into Workers.** The first deploy asks for nothing. Ownership comes second, at claim time.
- **AI agents are a first-class user.** Drop ships an [llms.txt](https://www.cloudflare.com/drop/llms.txt) telling agents how to upload and what to return. Agents aren't an afterthought anymore.
- **Same model in UI and CLI.** wrangler deploy --temporary does the same thing as the drop zone.

The trade-off is brutal: **zero-auth upload vs. phishing, abuse, and stolen claim links.** A weekend clone should name that gap, not pretend to be a CDN.

## My design: one core, swappable storage

> One TypeScript core. Swap the storage adapters. Same upload / claim / serve / expire behavior on a laptop, on Cloudflare, and on AWS.

- **HTTP:** Hono, because it runs on Node, Workers, and Lambda without rewriting routes.
- **Files:** a BlobStore interface → local disk today, R2 on Cloudflare, S3 on AWS.
- **Metadata:** a MetaStore interface → memory today, KV on Cloudflare, DynamoDB TTL on AWS.

So Parts 2 and 3 are adapter work, not rewrites. **That's what makes a fair Cloudflare-vs-AWS comparison possible.**

[IMAGE: stage-drop-part-1-request-flow.png]

## Three decisions that matter

**1. Claim tokens are one-shot, and only a hash is stored.**
The token is 128+ random bits and lives only in the URL. The server keeps its SHA-256. After one use the hash rotates, so the link can't be replayed. (The video shows it: the second click gets "Claim failed".)

**2. Expiry is a lifecycle, not a timer.**
Unclaimed sites return **410 Gone** after 60 minutes. A cron every 5 minutes deletes their files and metadata. Claiming clears the expiry.

[IMAGE: stage-drop-part-1-state-machine.png]

**3. There's a floor for abuse, and I say where it stops.**
Max 10 MB, 500 files, zip-slip blocked, content types by allowlist, rate limit per IP. **Not included:** malware scanning, phishing detection, CAPTCHA. Those belong in a real edge product, and I'm saying so up front.

## What runs in the live lab

The lab at lab.vovanduc.tech/stage-drop is a Cloudflare Worker using the same core:

- **R2** holds the unzipped files (sites/{id}/…)
- **KV** holds the site record, the claim hash, and an expiry index
- **Cron */5** sweeps expired unclaimed sites
- Health check: [/stage-drop/health](https://lab.vovanduc.tech/stage-drop/health)

## Run it yourself in 5 minutes

```bash
git clone https://github.com/vovanduc/stage-drop.git
cd stage-drop
npm install
npm test        # green: claim one-shot, TTL → 410, zip-slip, limits
npm run dev     # http://localhost:8787
```

Or upload from a terminal, which is also how an AI agent would do it:

```bash
zip -r site.zip index.html style.css
curl -sS -X POST http://localhost:8787/api/upload \
  -H 'content-type: application/zip' \
  --data-binary @site.zip | jq
```

You get back JSON with liveUrl and claimUrl. Tests cover one-shot claim, TTL → 410, zip-slip, size limits, and content types.

## What building it teaches you

A screenshot of Drop won't make you answer these. Building it will:

- Where does expiry live: a sweep, a cron, or the datastore's TTL?
- How do you serve sites under /s/:id/ without breaking relative asset paths?
- What's the minimum abuse bar before you're embarrassed in public?
- How do you write docs for humans **and** agents without keeping two truths?

**Those questions are the series.** A laptop answers them one way. Cloud adapters have to answer them again, with real SLOs and real bills.

## Next

Part 2: Workers + R2 + KV in depth. Part 3: the same thing on AWS (S3 + CloudFront + Lambda + DynamoDB TTL), compared on cost, latency, and DX. Part 4: agent-first with llms.txt + MCP.

If you'd design the claim flow differently, tell me in the replies. I read every one.

- Code (MIT): [github.com/vovanduc/stage-drop](https://github.com/vovanduc/stage-drop)
- Live lab: [lab.vovanduc.tech/stage-drop](https://lab.vovanduc.tech/stage-drop/)
- Full write-up with all the details: [DEV.to](https://dev.to/vovanduc/instant-static-staging-without-an-account-tearing-down-cloudflare-drop-and-building-stage-drop-46ep) · Vietnamese: [Viblo](https://viblo.asia/p/staging-web-tinh-tuc-thi-khong-can-tai-khoan-mo-xe-cloudflare-drop-va-tu-dung-stage-drop-OXLA0xmwJGr)

*Inspired by Cloudflare Drop. An independent teardown from public behavior. No reverse-engineering, no copied UI.*
