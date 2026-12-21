---
channel: X Article (@leebin89)
source: ../../../drafts/2026-12-21-aws-emulator-bai-4-en.md
cover: cover.png (1500x600)
status: draft
---

# Semantic search in 13 ms with no AWS account: S3 Vectors on AWS Emulator

[VIDEO: video-16x9.mp4]

I started this lab by asking the emulator for an embedding. The call to `amazon.titan-embed-text-v2:0` came back as HTTP 424:

[CODE: text]

```text
ModelErrorException - No model runs in this Amazon Bedrock Runtime emulator, so it serves no embedding inference for amazon.titan-embed-text-v2:0.
```

`cohere.embed-english-v3` got the same answer. `aws bedrock list-foundation-models` lists 126 models, 13 of them embedding models, so the control plane looks complete and nothing behind it computes anything.

That decides the design. If Bedrock can't turn text into numbers here, something else has to. I ran a small open model on my own CPU, put the vectors in Amazon S3 Vectors on the emulator, and put a Lambda and an HTTP API in front. A search for "shoes for muddy forest paths" returns trail shoes and hiking boots. The median round trip (embed, HTTP API, Lambda, `QueryVectors`) was 12.6 ms over 50 runs. That number comes from an emulator, a 40-item catalog and my laptop. It says nothing about AWS.

This is part 4 of a series on AWS Emulator, the official local emulator of the AWS APIs. I ran everything on 2026-12-21 against version 1.0.1344, in the Docker image, on an Apple-silicon Mac. No AWS account is involved.

## The split: what runs where

**Everything that is an AWS API call goes to the emulator, and everything that needs the model stays on the Mac.** The model is `BAAI/bge-small-en-v1.5`, run through fastembed as an int8 ONNX file. It has 384 dimensions and weighs 65 MB on disk.

[IMAGE: part-4-architecture.png]

The Lambda never sees text. The client sends a ready query vector with an optional category and maximum price, and the Lambda turns those two fields into a metadata filter.

[IMAGE: part-4-search-sequence.png]

I did not try to run the model inside the Lambda. The virtual environment with fastembed and onnxruntime is 201 MB, which is a lot for a function package in a lab that should stay small, so whether it would work on the emulator's Lambda runtime is open.

## Build it

**`deploy.sh` is plain AWS CLI in five steps.** The catalog is 40 products in 8 categories. Step 1 creates the vector bucket and the index:

[CODE: bash]

```bash
aws s3vectors create-vector-bucket --vector-bucket-name "$VECTOR_BUCKET" --query vectorBucketArn --output text
# description is stored with each vector but not filterable; category and price are
aws s3vectors create-index --vector-bucket-name "$VECTOR_BUCKET" --index-name "$VECTOR_INDEX" \
  --data-type float32 --dimension 384 --distance-metric cosine \
  --metadata-configuration '{"nonFilterableMetadataKeys":["description"]}' --query indexArn --output text
```

The dimension, the distance metric and the list of non-filterable keys are fixed at creation. The metadata filtering page says a key designated non-filterable at creation can't be made filterable later. On the emulator, a filter on a non-filterable key returns `ValidationException: Invalid filter` and nothing more, which makes a wrong guess here slow to debug.

Steps 2 to 4 create an IAM role, the Lambda and an HTTP API with one route, `POST /search`, the same way part 2 does. Step 5 runs `ingest.py`. The first deploy, with no model cached, took 10.0 s wall time in total, and the model download and load accounted for 4.09 s of that. Embedding the 40 texts took 104 ms, and putting all 40 vectors in one request took 91 ms.

The part of the Lambda that matters builds the filter and asks S3 Vectors:

[CODE: python]

```python
def build_filter(category, max_price):
    conds = []
    if category is not None:
        conds.append({"category": {"$eq": category}})
    if max_price is not None:
        conds.append({"price": {"$lte": max_price}})
    return {"$and": conds} if len(conds) > 1 else conds[0] if conds else None
```

## Results

**I wrote three queries and their expected products before the first run.** The distances are cosine distances from `QueryVectors`, so lower means closer:

| Query | 1 | 2 | 3 |
|---|---|---|---|
| shoes for muddy forest paths | Trail running shoes 0.277 | **Waterproof hiking boots** 0.323 | Rubber rain boots 0.345 |
| something to keep my drink cold on a hot day | **Insulated steel bottle** 0.280 | Ultrasonic humidifier 0.353 | Gooseneck kettle 0.378 |
| a quiet way to listen to music on a long flight | **Noise cancelling headphones** 0.325 | Portable Bluetooth speaker 0.332 | USB studio microphone 0.394 |

All three expected products (in bold) are in the top 3, and the 8 pytest tests passed in 0.56 s. The ranks are less flattering than that sounds. The boots are second, behind a pair of trail running shoes that is arguably just as good an answer. After the first hit the results get weak fast. My reading is that a small model has nothing else close to "keep my drink cold", so it returns a humidifier and a kettle.

A distance doesn't tell you where relevance ends. A fourth query, "a present for a friend who loves making coffee", returned an LED desk lamp fifth at distance 0.394, the same distance as the microphone that came third for the headphones query. You'd need a threshold you tune on real queries, and with 40 products I have nothing to tune on.

Filters behave as you'd expect, with one trap. `--category shoes --max-price 100` on the first query dropped the 140 boots and returned trail shoes (89), rain boots (55) and canvas sneakers (45). A `garden` category, which doesn't exist in the catalog, returned an empty list with HTTP 200. But the same query with `--category audio` returned earbuds, a speaker and headphones, at distances of 0.437 to 0.520. A filter narrows the candidates, and the search then returns the nearest of whatever is left, however far away that is.

### Latency

I measured each step 50 times with `bench.py`:

| Step | Median | p95 |
|---|---|---|
| Embed one query (local CPU) | 2.3 ms | 2.5 ms |
| `QueryVectors` direct, no filter | 2.7 ms | 4.5 ms |
| `QueryVectors` direct, category and price filter | 4.7 ms | 6.7 ms |
| Embed, then `POST /search` (HTTP API, Lambda, `QueryVectors`) | 12.6 ms | 17.7 ms |

In the original run the filter cost about 2 ms at the median, and a later run on a fresh emulator did not reproduce that gap. A one-shot `search.py` run took 73 to 84 ms because it resolves the endpoint inside the timed region, so it is not comparable with the 12.6 ms. When I redeployed later the same day, the same 40 texts took 1,716 ms to embed instead of 104 ms. I don't know why, and I did not check.

## The permission mistake: GetVectors

**The role grants two actions on the index, and the second one looks redundant.** I removed `s3vectors:GetVectors` to see:

[CODE: bash]

```bash
aws iam put-role-policy --role-name search-api-role --policy-name vectors \
  --policy-document "{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Action\":[\"s3vectors:QueryVectors\",\"s3vectors:GetVectors\"],\"Resource\":\"$INDEX_ARN\"}]}"
```

With only `s3vectors:QueryVectors` on the role, the HTTP API answered 500 with `{"message":"Internal Server Error"}`, and the emulator log had one warning: "this route's function ended in an unhandled error, so the integration produced no response". The cause was only visible when I invoked the function directly:

[CODE: text]

```text
AccessDeniedException: An error occurred (AccessDeniedException) when calling the QueryVectors operation: User: arn:aws:sts::000000000000:assumed-role/search-api-role/search-api is not authorized to perform: s3vectors:GetVectors on resource: arn:aws:s3vectors:us-east-1:000000000000:bucket/products-vectors/index/products because no identity-based policy allows the s3vectors:GetVectors action
```

The QueryVectors API reference explains it. To use `queryTexts`, a metadata filter, or `returnMetadata` set to true, you need both actions. My handler always sets `returnMetadata=True`, so the unfiltered query failed the same way. I had assumed only filtered queries needed the second permission, and that was wrong for this handler.

This is the mirror image of part 3. There, three calls succeeded and the failure was silent. Here the failure is loud but gives no cause: the caller sees a bare 500 and the cause sits in the function's own output. If you put a search Lambda behind an HTTP API, log the exception in the handler. The emulator can't tell you whether your policy is right for real AWS either, which is why I checked this rule against the API reference.

## What changes on real AWS

**The Lambda would embed the query itself with a Bedrock model, and the index would be rebuilt.** The Titan Text Embeddings page lists the output vector size for `amazon.titan-embed-text-v2:0` as 1,024 by default, with 512 and 256 as the other options. The index dimension is fixed at creation, so 384 becomes 256, 512 or 1024, and the catalog has to be re-embedded with the same model. That last part is my inference and I did not test it.

I measured local embedding, but not a successful Bedrock embedding request, so I can't quantify the latency change.

## What this does not show

**This is the emulator, running a small English model on a catalog I wrote myself.** Retrieval quality here belongs to BGE small and to 40 short descriptions. It tells you nothing about Titan embeddings, about your data, or about how S3 Vectors ranks a large index. I did not compare the emulator's results with the real service.

The Bedrock path, the one thing that changes on AWS, is not tested at all: the Titan V2 and Cohere embedding requests I tried returned 424. One portability check did pass. A `linux/amd64` container and the Mac gave the same top 3 and the same distances to three decimals for all three queries, though the vector checksums differed slightly, 4.5081 on x86_64 and 4.5064 on arm64.

The lab has no pagination, no distance threshold and no authentication on the API route, and the Lambda role covers a single index.

## Full write-up

The long version has the full code, the latency method and the other three parts of the series:

- DEV.to: https://dev.to/vovanduc/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-4ph8
- Lab repo (folder `04-semantic-search/`): https://github.com/vovanduc/aws-emulator-labs
