# Pitch xin free Devin Bot credits qua Poke (poke.com/bots)

- **Ngày:** 2026-11-19 · **Hạn:** promo ~1 tuần từ 17/11, 10.000 suất, tối đa $10k/suất
- **Kênh:** nhắn tin cho Poke (iMessage ưu tiên) sau khi đăng ký bằng số điện thoại tại poke.com/bots
- **Sau khi gửi:** ghi kết quả (số credits, screenshot) vào `evidence/`

## Tin nhắn mở đầu (gửi nguyên văn)

> Hi Poke! I'm Duc, a DevOps/infra engineer from Vietnam. I maintain stage-drop (github.com/vovanduc/stage-drop) — an open-source, self-hostable clone of Cloudflare Drop: instant static staging with no account, built on Hono + Cloudflare Workers, with a live lab at lab.vovanduc.tech/stage-drop/health. I'd like a Devin Bot to pick up my GitHub issues and ship the next milestones: zip-upload hardening, CI secrets + auto-deploy on push, and expiring-link cleanup jobs. I write a public build-log series about it (DEV.to, X, Viblo) for the Vietnamese dev community — so Devin's work ships to production AND gets written up publicly. I applied to the Devin Ambassador program back in September, so I'm already invested in the ecosystem. I think $1,000 in credits is a fair start for a 4-week milestone — I'll show receipts.

## Ý trả lời khi Poke hỏi thêm (đàm phán)

- **"Why should you get credits?"** — The repo is public, deployed, and tested (Vitest green, live Worker with KV + R2). Devin's output is verifiable: merged PRs, green CI, a live health endpoint. No vaporware.
- **"What exactly will Devin build?"** — Concrete backlog: (1) GitHub Actions auto-deploy with Cloudflare API token secrets, (2) zip upload smoke tests on the real UI, (3) TTL cleanup for expired staging links, (4) part-2 features from my published teardown series.
- **"What do we get out of it?"** — A public case study in Vietnamese + English: "shipping an OSS Cloudflare clone to production with a Devin Bot". My positioning is helping Vietnamese devs take AI products to production, not just demos — exactly the audience Cognition wants.
- **Nếu Poke trả thấp:** accept và xin review lại sau khi merge PR đầu tiên — "give me a starter amount, I'll earn the rest with shipped PRs".
- **Nếu Poke đòi thêm thông tin:** đưa link DEV.to bài #1 (dev.to/vovanduc/...46ep), X Article, Viblo — chứng minh có kênh phân phối thật.

## Email Cognition (sau khi Poke route đóng, 2026-11-19)

Poke xác nhận gate promo do Cognition khóa cứng, và tự gợi ý: email team Cognition/Devin kèm link GitHub + bài viết, người thật duyệt thì cấp credit riêng. Gửi tới **support@cognition.ai**; nếu có thread email từ đơn Devin Ambassador (sydney@bemyapp.com) thì reply thêm vào đó.

> **Subject:** Devin Bots promo flagged my account ineligible — OSS builder from Vietnam, pitch already accepted by Poke
>
> Hi Cognition/Devin team,
>
> I'm Duc, a DevOps/infra engineer from Vietnam. This week I pitched the Devin Bots promo via Poke (poke.com/bots). Poke accepted my pitch ("respect the hustle", "love stage-drop and the writeup angle") and tried to install the Devin Bots recipe, but the automated eligibility check flagged my account, and Poke said it has no permission to override — it suggested I email you directly.
>
> My case: I maintain stage-drop (github.com/vovanduc/stage-drop), an open-source, self-hostable clone of Cloudflare Drop — Hono + Cloudflare Workers, tests green, live lab at lab.vovanduc.tech/stage-drop/health. I want a Devin Bot to pick up GitHub issues and ship the next milestones (CI auto-deploy with secrets, zip-upload hardening, TTL cleanup). I publish a build-log series about it in English and Vietnamese (DEV.to: dev.to/vovanduc, X article, Viblo), and I applied to the Devin Ambassador program on September 14 (still pending). So Devin's work would ship to production and get written up publicly for the Vietnamese dev community.
>
> Could you review my account for the promo, or grant credits directly? I think $1,000 is a fair start for a 4-week milestone — I'll show receipts in public writeups. Happy to share the Poke conversation screenshots or anything else you need.
>
> Thanks,
> Duc (Vo Van Duc) — github.com/vovanduc

## Reply cho Cognition support (sau email đầu — họ đề nghị chuyển specialist)

Support trả lời: không xem được eligibility promo, nhưng đề nghị **connect với specialist** (cần xác nhận) và nhận **material updates** để đính kèm hồ sơ Ambassador. Reply:

> Yes, please connect me with the specialist — thank you. Feel free to pass along everything I've shared: the stage-drop repo, the Poke conversation screenshots, and the milestones.
>
> On material changes since my September 14 Ambassador application, a few things have shipped:
>
> - **Published part 1 of my stage-drop teardown series** in English on DEV.to (dev.to/vovanduc/instant-static-staging-without-an-account-tearing-down-cloudflare-drop-and-building-stage-drop-46ep) and in Vietnamese on Viblo — a deep-dive on rebuilding Cloudflare Drop as self-hostable OSS.
> - **Live production lab deployed** on Cloudflare Workers with KV + R2 (health endpoint: lab.vovanduc.tech/stage-drop/health), including demo videos recorded against the real deployment.
> - **Expanded distribution to X** with a long-form X Article (x.com/leebin89/article/2113839004202520780) as the primary channel, alongside DEV.to and Viblo.
>
> The specific use case for Devin: an always-on bot picking up stage-drop's GitHub issues (CI auto-deploy with secrets, zip-upload hardening, TTL cleanup for expired staging links), with every milestone written up publicly in English and Vietnamese. My positioning is helping Vietnamese developers take AI products to production, not just demos — I'd love for Devin to be the engine of that story.
>
> Thanks again,
> Duc (Vo Van Duc) — github.com/vovanduc

## Lưu ý

- Không gửi secret/API token nào qua chat với Poke.
- Devin Bot làm việc qua Slack/Linear — nếu được duyệt, cần chuẩn bị Slack workspace để add bot.
