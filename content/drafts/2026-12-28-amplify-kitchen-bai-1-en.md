---
title: "AWS has a $100,000 Amplify hackathon. I can't enter, so I'm building along"
date: 2026-12-28
topic: Serverless × AWS — the Amplify Your Ideas hackathon explained, and a first run of Amplify Gen 3 with no AWS account
status: published
serves: [aws-cb]
canonical_hub: AWS Builder Center
series: "Building along with a hackathon I can't enter, part 1"
tags: [aws-amplify, serverless, postgresql, hackathon, web-development]
---

# AWS has a $100,000 Amplify hackathon. I can't enter, so I'm building along

AWS is running [Amplify Your Ideas](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas) until January 15, 2027, 11:59 PM PST. You build a web app on the new AWS Amplify, ship it, and write about it. Ten projects win. When I looked on December 28, the page counted 5,921 participants.

I'm not one of them. The rules exclude people living in some countries, and I live in one of them. So nothing here is an entry. I still want to learn the new Amplify, and the hackathon's checklist is a better syllabus than most tutorials, so I'm using it.

## Check this before you write any code

Open the [Rules tab](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas?tab=rules) and read "Eligibility" first. You must be 18 or older and have a Builder Center profile. Amazon employees and their households can't enter. Then there's the country list, and it goes by where you live. AWS says it verifies finalists and can disqualify someone even after winners are announced.

## What you have to hand in

- a web app live on Amplify, built on its free tier, at a public URL
- proof that you installed the Amplify skill from the AWS Agent Toolkit and used it
- a public GitHub repo with a README and an OSI-approved license
- a demo video under three minutes, public on YouTube, Vimeo, Facebook Video or Youku. It has to mention the competition out loud, and its description must start with `#AWSAmplifyCompetition`
- an article of 500 words or more on Builder Center: the problem, an "aha" moment, a tip for other builders, what you'd do differently, the running cost, and links to the app, repo and video
- one category tag, on an app that hasn't been published before

The license, the spoken mention and the hashtag are only in the rules, not in the summary on the front page. If the app isn't reachable when they check, it isn't judged at all.

```mermaid
flowchart TD
    A[Submission by January 15] --> B{App live, all parts present?}
    B -->|No| X[Not judged]
    B -->|Yes| C[AI and human scoring]
    C -->|Top 100| D[AWS experts pick 50 finalists]
    D --> E[One week to act on feedback]
    E --> F[10 winners, 2 per category]
```

Four criteria count 25% each: originality, craft, usefulness, storytelling. So how you tell the story in the article and video counts as much as how well the app is built. Each category pays $15,000 to its champion and $5,000 to the runner-up, plus $5,000 in AWS credits for both.

## What I'm building

A kitchen screen for a small restaurant. Someone at the counter types an order, the kitchen sees it and marks it done. Several restaurants share the app, and none of them may see another's orders.

It's a small app with two hard parts. The screen has to stay current, and Amplify's own docs say it [has no WebSockets or managed realtime](https://github.com/aws/agent-toolkit-for-aws/blob/main/plugins/aws-core/skills/aws-amplify/references/backend-available.md). And one wrong database rule shows restaurant A what restaurant B sold today.

## You can try the backend without an AWS account

The new Amplify has a local stack: Postgres, sign-in and a data API in one Docker container, plus a small mail catcher. My Mac had no AWS credentials on it.

```bash
npx create-next-app@latest app
cd app
aws amplifygen3 local init --type fullstack --app kitchen-screen
aws amplifygen3 local run
```

`local init` took 28.5 seconds, installing npm packages along the way. `local run` pulled the image, started everything and had the dev server ready in under 30. You need Docker or Finch, Node, and a recent AWS CLI. My 2.42.6 didn't know the `amplifygen3` command, and 2.44.8 did.

```mermaid
flowchart LR
    B[Browser, localhost:3000] --> G[Gateway, localhost:3001]
    subgraph Docker
    G --> S[Sign-in]
    G --> D[Data API]
    D --> P[(Postgres with row level security)]
    end
```

Deploying is different. That needs an account.

## The first thing I broke

I made an `orders` table and two users, one per restaurant, and called the data API at each stage of getting the permissions wrong.

| What the migration had | Restaurant A reads orders |
|---|---|
| No `grant` | `403`, code `42501`, with a hint naming the missing privilege |
| `grant`, no policy | `200` and `[]` |
| Policy `to authenticated using (true)` | `200`, and restaurant B's order is in the list |
| Policy comparing `owner_id` with `auth.uid()` | `200`, only its own order |

The first row is the kind one, since it fails loudly and tells you what to write. An empty list looks like a slow day. The third row looks perfect in a demo with a single user, so you may not notice it until a second restaurant signs up.

Updates have their own version. With an `UPDATE` policy and no `SELECT` policy, marking my own order done returned `200` and `[]`. Zero rows updated, no error.

If you're entering, sign up a second user before you record the video. Once both accounts had an order, a single read showed me the leak.

I only ran this locally. I haven't deployed it, so I can't tell you yet how the cloud backend behaves.

## Sources

The dates, prizes and rules are from the hackathon page and its terms, last updated December 9 and read on December 28. For the commands, start with [Deploy with AI coding agents](https://docs.aws.amazon.com/amplify/latest/userguide/deploy-with-ai-agents.html) and the [pricing page](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html): the Basic plan is $0 a month, and a site that passes 1 million CDN requests or 100 GB in a month stops being served until the next cycle, or until you upgrade.

## This post on other sites

* [AWS Builder Center](https://builder.aws.com/content/3O5RQ4t2A1Xs9nn8sFh05k8orQm/aws-has-a-dollar100000-amplify-hackathon-i-cant-enter-so-im-building-along): the original
* [DEV.to](https://dev.to/vovanduc/aws-has-a-100000-amplify-hackathon-i-cant-enter-so-im-building-along-4eao)
* [Viblo](https://viblo.asia/p/aws-mo-hackathon-amplify-100000-usd-minh-khong-duoc-thi-nen-minh-lam-theo-13VM9zqWVY7): Vietnamese version
* [X Article](https://x.com/leebin89/article/2137404915811246577)
