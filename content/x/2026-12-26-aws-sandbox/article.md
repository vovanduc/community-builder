---
channel: X Article (@leebin89)
source: ../../drafts/2026-12-26-aws-sandbox-bedrock-embeddings-en.md
cover: cover.png (1500x600)
status: published
---

# Real Bedrock embeddings in a free AWS workshop sandbox

In [part 4 of my AWS Emulator series](https://builder.aws.com/content/3NxL76cZHXy16sVWrnMrgOFkmsz/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-cant-fake-bedrock-embeddings) (also on [DEV.to](https://dev.to/vovanduc/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-4ph8)) I built product search on my laptop and got stuck on one call. The emulator would not turn text into a vector:

[VIDEO: video-16x9.mp4]

[CODE: text]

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

- **Works:** `bedrock:InvokeModel` with Titan Text Embeddings V2, `iam:ListRoles` (18 roles), `s3:ListAllMyBuckets` (0 buckets).
- **Denied:** `lambda:ListFunctions`, `dynamodb:ListTables`, `sqs:ListQueues`, `cloudformation:ListStacks`, API Gateway `GetApis`, and `bedrock:ListFoundationModels`.

A denied `ListFunctions` only proves that `ListFunctions` is denied. The role could read IAM, though, so I read its own policies too. None of them allows a Lambda action, and my lab needs a Lambda. Other workshops may grant different permissions.

That last one nearly misled me. If you test Bedrock access with `aws bedrock list-foundation-models`, you'll conclude that this account has none. The workshop policy does list that action, but on specific resources:

[CODE: json]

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

[IMAGE: 04-titan-architecture.png]

One script now talks to two "AWS" endpoints. That's easy to get wrong, because the emulator setup exports `AWS_ENDPOINT_URL` and `AWS_CA_BUNDLE`, and boto3 applies them to every client. The Bedrock client therefore gets its endpoint, its CA bundle and its keys spelled out:

[CODE: python]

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

[CODE: json]

```json
{"inputText": "shoes for muddy forest paths", "dimensions": 1024, "normalize": true}
```

This time it came back with 1,024 floats and `"inputTextTokenCount": 7`. An index has a fixed dimension, so Titan gets its own. Each query then goes through both models:

[IMAGE: 04-titan-sequence.png]

## What came back

I wrote down 8 queries and the products I expected before the first run. Three came from part 4 and five were new.

[IMAGE: 04-bge-vs-titan.png]

*Output of the run on 2026-12-25, typeset as an image without the header lines. Expected products are in green.*

Both models put an expected product in the top 3 every time. They disagreed on first place three times:

- **"shoes for muddy forest paths"**: BGE put trail-runners first. Titan put hiking-boots first, the one I expected.
- **"sleep warm under the stars in the mountains"**: BGE put throw-blanket first. Titan put sleeping-bag first, the one I expected.
- **"light to see the trail at night"**: BGE put headlamp first, the one I expected. Titan put trail-runners first.

A blanket for a night in the mountains is a poor answer, and Titan fixed it. Then, asked for a light, Titan offered running shoes ahead of the headlamp. I'd guess "trail" pulled them up, but I didn't test that.

This isn't a benchmark. Eight queries over 40 products that I wrote myself can't rank two models, and one different answer would change the score. Compare the order only. The distances sit on different scales, 0.28 to 0.44 for BGE and 0.56 to 0.88 for Titan.

Time was the bigger difference. The median for one query was 362 ms with Titan (357 to 388) and 16 ms with BGE (4 to 23). The Titan figure is a round trip from Vietnam to `us-east-1`, network included, so it says little about the model or about a Lambda running next to it. The 16 ms is also slower than the 2.3 ms median in part 4, where I ran 50 queries back to back. I don't know why.

Embedding the 40 products took 16.2 s, one `InvokeModel` call after another. The whole run used 953 input tokens. A second run gave the same ranking.

## Before the account disappears

Copy out what you need while the clock is running: the script, its output, and the policies if you plan to write about them. My final runs finished about 6 hours before the end, which left time to repeat them.

Then look for account numbers and keys before anything goes into a public repo, because ARNs carry the account number and error messages carry ARNs.

[CODE: bash]

```bash
grep -rnE '[0-9]{12}|ASIA[A-Z0-9]{12}' my-notes/
```

The script also stops with a clear message when Bedrock rejects the temporary keys, before it compares anything. I tested that with wrong keys, not with expired ones.

## Run it yourself

The code is `bedrock_compare.py` in [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), folder `04-semantic-search/`, and the README has the commands. I ran it at commit `f8b2ef4` with AWS Emulator `1.0.1344`, `amazon.titan-embed-text-v2:0` and the ONNX build of BGE small, `Qdrant/bge-small-en-v1.5-onnx-Q@aa8f8b06`. The SHA-256 of `catalog.json` starts with `53991054c7ff6488`. Any account that allows `bedrock:InvokeModel` in `us-east-1` will do, but a personal account pays for the calls.

I still haven't seen the full application run on AWS. The Lambda, the HTTP API and S3 Vectors itself were never touched there. What I can say now is that the Titan request format from part 4 works, and that the vectors it returns can be stored and searched in an S3 Vectors index on the emulator.

Original on AWS Builder Center: https://builder.aws.com/content/3O0AKDpjFW9VGHYaLqkKExReGwB/real-bedrock-embeddings-in-a-free-aws-workshop-sandbox
