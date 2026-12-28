---
title: "Real Bedrock embeddings in a free AWS workshop sandbox"
date: 2026-12-26
topic: AI engineering × AWS — real Titan Text Embeddings V2 from a temporary workshop account, vectors on AWS Emulator, compared with a local model
status: published
serves: [aws-cb]
canonical_hub: AWS Builder Center
tags: [amazon-bedrock, amazon-s3-vectors, vector-search, generative-ai, python]
code_rev: "f8b2ef4"
---

# Real Bedrock embeddings in a free AWS workshop sandbox

In [part 4 of my AWS Emulator series](https://builder.aws.com/content/3NxL76cZHXy16sVWrnMrgOFkmsz/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-cant-fake-bedrock-embeddings) (also on [DEV.to](https://dev.to/vovanduc/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-4ph8)) I built product search on my laptop and got stuck on one call. The emulator would not turn text into a vector:

```text
ModelErrorException - No model runs in this Amazon Bedrock Runtime emulator, so it serves no embedding inference for amazon.titan-embed-text-v2:0.
```

So I used a small local model and wrote that the Bedrock path was "not tested at all". On 2026-12-25 I tested it. The account came from an AWS workshop, lasted 8 hours, and never asked for a credit card. It could call Bedrock and was refused almost everywhere else my lab needed to go, which was fine, because only one step was missing.

## Getting the temporary account

Some workshops on [AWS Builder Center](https://builder.aws.com/build/workshops) come with a sandbox. When I looked, 12 of 214 did. The [FAQ](https://builder.aws.com/faq#workshops) (read on 2026-12-25) describes it as "a free, pre-provisioned, time-limited AWS account for you to safely complete hands-on workshop exercises, write code, and experiment without the need of a personal AWS account, credit card, or concerns about unexpected charges."

You request it from the workshop page, accept the terms and join the event, and the event page then has a link called "Get AWS CLI credentials" that gives you temporary keys.

Two limits matter for planning. You get one sandbox per week, reset on Sunday. After 8 hours it's gone, with everything in it. If you want to do the workshop itself, do it first, because an experiment like mine uses up the same weekly slot.

I took the "AWS Quick for Energy & Utilities" workshop. What follows isn't part of its material, and AWS had no part in this post. I read the public terms before writing it and found nothing that restricts the account to the workshop's exercises. That is my reading, so check the terms you accept.

## Ask what the role can do before you plan

My first idea was to deploy the whole lab there. A few read-only calls ended that idea:

| Operation | Result in the sandbox |
|---|---|
| `bedrock:InvokeModel` (Titan Text Embeddings V2) | works |
| `iam:ListRoles` | works, 18 roles |
| `s3:ListAllMyBuckets` | works, 0 buckets |
| `lambda:ListFunctions` | denied |
| `dynamodb:ListTables` | denied |
| `sqs:ListQueues` | denied |
| `cloudformation:ListStacks` | denied |
| API Gateway `GetApis` | denied |
| `bedrock:ListFoundationModels` | denied |

A denied `ListFunctions` only proves that `ListFunctions` is denied. The role could read IAM, though, so I read its own policies too. None of them allows a Lambda action, and my lab needs a Lambda. Other workshops may grant different permissions.

The last row nearly misled me. If you test Bedrock access with `aws bedrock list-foundation-models`, you'll conclude that this account has none. The workshop policy does list that action, but on specific resources:

```json
{
  "Sid": "BedrockWorkshopAccess",
  "Effect": "Allow",
  "Action": ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream",
             "bedrock:ListFoundationModels", "bedrock:GetFoundationModel"],
  "Resource": ["arn:aws:bedrock:*::foundation-model/*",
               "arn:aws:bedrock:*:*:inference-profile/*"]
}
```

`ListFoundationModels` [has no resource type](https://docs.aws.amazon.com/service-authorization/latest/reference/list_bedrock.html), and for such actions IAM [needs `"*"`](https://docs.aws.amazon.com/service-authorization/latest/reference/reference_policies_actions-resources-contextkeys.html). With an ARN there, the Allow has no effect on it. `InvokeModel` does take a model ARN, so it works.

It's the exact opposite of the emulator, which listed 126 models and ran none of them. Test the call you're going to make.

## Replace one step, keep the rest

Only the embedding step goes to AWS. Bedrock receives each product's name and description, and each query, as text. Both vector indexes and every vector search stay on the emulator on my Mac.

```mermaid
flowchart LR
  subgraph mac["My Mac"]
    C["catalog.json, 40 products<br/>8 queries"]
    P["bedrock_compare.py"]
    B["BGE small<br/>local CPU model"]
    subgraph emu["AWS Emulator"]
      V1[("S3 Vectors index<br/>products, 384 dims")]
      V2[("S3 Vectors index<br/>products-titan, 1024 dims")]
    end
  end
  subgraph aws["AWS sandbox account, us-east-1"]
    T["Bedrock InvokeModel<br/>Titan Text Embeddings V2"]
  end
  C --> P
  P <-->|"text in, 384 floats out"| B
  P <-->|"text in, 1024 floats out"| T
  P -->|"QueryVectors"| V1
  P -->|"PutVectors, QueryVectors"| V2
```

One script now talks to two "AWS" endpoints. That's easy to get wrong, because the emulator setup exports `AWS_ENDPOINT_URL` and `AWS_CA_BUNDLE`, and boto3 applies them to every client. The Bedrock client therefore gets its endpoint, its CA bundle and its keys spelled out:

```python
bedrock = boto3.Session(
    aws_access_key_id=os.environ["SANDBOX_AWS_ACCESS_KEY_ID"],
    aws_secret_access_key=os.environ["SANDBOX_AWS_SECRET_ACCESS_KEY"],
    aws_session_token=os.environ["SANDBOX_AWS_SESSION_TOKEN"],
    region_name="us-east-1",
).client("bedrock-runtime", endpoint_url="https://bedrock-runtime.us-east-1.amazonaws.com", verify=certifi.where())
s3v = boto3.client("s3vectors")  # the emulator, via env.sh
```

The request has the same shape as the one the emulator refused in part 4, with a different text and 1,024 dimensions instead of 256:

```json
{"inputText": "shoes for muddy forest paths", "dimensions": 1024, "normalize": true}
```

This time it came back with 1,024 floats and `"inputTextTokenCount": 7`. An index has a fixed dimension, so Titan gets its own. Each query then goes through both models:

```mermaid
sequenceDiagram
  participant P as bedrock_compare.py
  participant B as BGE small (local)
  participant T as Titan V2 (AWS)
  participant V as S3 Vectors (emulator)
  P->>B: embed the query
  B-->>P: 384 floats
  P->>T: InvokeModel
  T-->>P: 1024 floats
  P->>V: QueryVectors on products
  V-->>P: BGE top 3
  P->>V: QueryVectors on products-titan
  V-->>P: Titan top 3
```

## What came back

I wrote down 8 queries and the products I expected before the first run. Three came from part 4 and five were new.

![Terminal output of bedrock_compare.py: for each of 8 queries, the top 3 products and cosine distances from BGE and from Titan. Expected product in the top 3: 8 of 8 for both. Ranked first: BGE 6 of 8, Titan 7 of 8](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/04-bge-vs-titan.png)

*Output of the run on 2026-12-25, typeset as an image without the header lines. Expected products are in green.*

Both models put an expected product in the top 3 every time. They disagreed on first place three times:

| Query | BGE small, first | Titan V2, first | Expected |
|---|---|---|---|
| shoes for muddy forest paths | trail-runners | hiking-boots | hiking-boots |
| sleep warm under the stars in the mountains | throw-blanket | sleeping-bag | sleeping-bag |
| light to see the trail at night | headlamp | trail-runners | headlamp |

A blanket for a night in the mountains is a poor answer, and Titan fixed it. Then, asked for a light, Titan offered running shoes ahead of the headlamp. I'd guess "trail" pulled them up, but I didn't test that.

This isn't a benchmark. Eight queries over 40 products that I wrote myself can't rank two models, and one different answer would change the score. Compare the order only. The distances sit on different scales, 0.28 to 0.44 for BGE and 0.56 to 0.88 for Titan.

Time was the bigger difference. The median for one query was 362 ms with Titan (357 to 388) and 16 ms with BGE (4 to 23). The Titan figure is a round trip from Vietnam to `us-east-1`, network included, so it says little about the model or about a Lambda running next to it. The 16 ms is also slower than the 2.3 ms median in part 4, where I ran 50 queries back to back. I don't know why.

Embedding the 40 products took 16.2 s, one `InvokeModel` call after another. The whole run used 953 input tokens. A second run gave the same ranking.

## Before the account disappears

Copy out what you need while the clock is running: the script, its output, and the policies if you plan to write about them. My final runs finished about 6 hours before the end, which left time to repeat them.

Then look for account numbers and keys before anything goes into a public repo, because ARNs carry the account number and error messages carry ARNs.

```bash
grep -rnE '[0-9]{12}|ASIA[A-Z0-9]{12}' my-notes/
```

The script also stops with a clear message when Bedrock rejects the temporary keys, before it compares anything. I tested that with wrong keys, not with expired ones.

## Run it yourself

The code is `bedrock_compare.py` in [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), folder `04-semantic-search/`, and the README has the commands. I ran it at commit `f8b2ef4` with AWS Emulator `1.0.1344`, `amazon.titan-embed-text-v2:0` and the ONNX build of BGE small, `Qdrant/bge-small-en-v1.5-onnx-Q@aa8f8b06`. The SHA-256 of `catalog.json` starts with `53991054c7ff6488`. Any account that allows `bedrock:InvokeModel` in `us-east-1` will do, but a personal account pays for the calls.

I still haven't seen the full application run on AWS. The Lambda, the HTTP API and S3 Vectors itself were never touched there. What I can say now is that the Titan request format from part 4 works, and that the vectors it returns can be stored and searched in an S3 Vectors index on the emulator.

<!-- Nguồn số liệu:
evidence/aws-sandbox/2026-12-25/bge-vs-titan-run3.txt (thứ hạng, 6/8 và 7/8, 362 ms, 16 ms, 16198 ms, 953 token, 7 token)
evidence/aws-sandbox/2026-12-25/bge-vs-titan-run4.txt (chạy lại, cùng thứ hạng)
evidence/aws-sandbox/2026-12-25/probe-readonly.txt (các operation bị từ chối, 18 role, 0 bucket)
evidence/aws-sandbox/2026-12-25/policy-workshop.json, policy-ws-default.json (câu BedrockWorkshopAccess; không có Allow cho Lambda)
evidence/aws-sandbox/2026-12-25/log.md (mốc giờ, emulator 1.0.1344, InvokeModel chạy được, giờ hết hạn)
evidence/aws-sandbox/2026-12-25/terms.md (trích FAQ, điều khoản, ListFoundationModels không nhận resource)
knowledge/domain/aws-programs.md (12 trong 214 workshop có sandbox, ngày 2026-12-25)
content/drafts/2026-12-21-aws-emulator-bai-4-en.md (lỗi 424, 126 model, 2,3 ms, "not tested at all")
https://builder.aws.com/faq#workshops
https://docs.aws.amazon.com/service-authorization/latest/reference/list_bedrock.html
https://docs.aws.amazon.com/service-authorization/latest/reference/reference_policies_actions-resources-contextkeys.html
-->

## This post on other sites

* [AWS Builder Center](https://builder.aws.com/content/3O0AKDpjFW9VGHYaLqkKExReGwB/real-bedrock-embeddings-in-a-free-aws-workshop-sandbox)
* [Viblo](https://viblo.asia/p/lay-embedding-bedrock-that-bang-sandbox-aws-mien-phi-cua-workshop-13VM9z9QVY7): Vietnamese version
* [X Article](https://x.com/leebin89/article/2136727393549025301)
