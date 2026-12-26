---
channel: X (@leebin89)
status: posted 2026-12-26 — see evidence/blog/2026-12-26-aws-sandbox-bedrock-embeddings.md
assets: article.md, cover.png, video-16x9.mp4, video-9x16.mp4, 04-titan-architecture.png, 04-titan-sequence.png, 04-bge-vs-titan.png
---

# Posts: real Bedrock embeddings in a free AWS sandbox

Links go in the first reply (ADR 0005). Every post fits 280 weighted characters (no active Premium). `[Article link]` is filled in by `xPostsAfterArticle`.

## 1 · Article

Title: `Real Bedrock embeddings in a free AWS workshop sandbox`. Cover: `cover.png`. Body: `article.md`.

## 2 · Post A: 16:9 video (pin the Article)

```
AWS Emulator can't run a Bedrock model. A free 8-hour AWS workshop account can, with no credit card.

I sent 40 products and 8 queries to Titan V2, then compared it with a small model on my Mac. They disagreed on first place 3 times. 37 s 👇
```

Attach: `video-16x9.mp4`

**Reply 1 (right after):**

```
Full write-up: getting the account, what its role allows, and why ListFoundationModels is denied while InvokeModel works.

Article: [Article link]
AWS Builder Center: https://builder.aws.com/content/3O0AKDpjFW9VGHYaLqkKExReGwB/real-bedrock-embeddings-in-a-free-aws-workshop-sandbox
Code: https://github.com/vovanduc/aws-emulator-labs
```

## 3 · Vietnamese post quoting Post A

```
Một số workshop của AWS cho mượn tài khoản 8 giờ, miễn phí, không cần thẻ. Mình dùng nó để gọi Titan V2 thật, bước mà AWS Emulator không chạy được.

Bài trên Viblo, link ở reply 👇
```

**Reply:** `https://viblo.asia/p/lay-embedding-bedrock-that-bang-sandbox-aws-mien-phi-cua-workshop-13VM9z9QVY7`

## 4 · Post B: 9:16 video

```
Asked for "light to see the trail at night", Titan V2 ranked running shoes above the headlamp. The small model on my Mac got it right.

Titan won two other queries. 8 queries on 40 products is an illustration, not a benchmark. 37 s 👇
```

Attach: `video-9x16.mp4`. Reply: link to the Article (added by `xPostB`).

## 5 · Thread C: four notes

**C1**

```
Four notes from calling real Bedrock with a free AWS workshop sandbox while the rest of my lab stayed on AWS Emulator 🧵
```

**C2**

```
1/ Test the call you are going to make.

In this account, ListFoundationModels was denied and InvokeModel worked. The emulator does the opposite: it lists 126 models and runs none.
```

**C3**

```
2/ Why the list call was denied.

The policy allows bedrock:ListFoundationModels on model ARNs. That action has no resource type, so IAM needs "*". With an ARN there, the Allow does nothing for it.
```

**C4** (attach `04-titan-architecture.png`)

```
3/ One script, two "AWS" endpoints.

The emulator setup exports AWS_ENDPOINT_URL, and boto3 applies it to every client. So the Bedrock client gets its endpoint, CA bundle and keys spelled out.
```

**C5**

```
4/ Copy your results out early.

The account is deleted after 8 hours, with everything in it. Then search your notes for account numbers and keys before you push: ARNs carry the account number.
```

## After publishing

- Write the Article and post URLs into `evidence/blog/` and `content/index.md`.
