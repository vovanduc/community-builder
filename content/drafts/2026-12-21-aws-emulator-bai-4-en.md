---
title: "Semantic search in 13 ms with no AWS account: S3 Vectors on AWS Emulator, and the one thing it can't fake, Bedrock embeddings"
date: 2026-12-21
topic: AI engineering × AWS Emulator — product semantic search on Amazon S3 Vectors, local embedding model, Bedrock Runtime probed and stubbed, one IAM mistake reproduced
status: draft
serves: [aws-cb]
canonical_hub: DEV.to
series: "AWS Emulator series, part 4"
tags: [aws, ai, machinelearning, python]
code_rev: ""
---

# Semantic search in 13 ms with no AWS account: S3 Vectors on AWS Emulator, and the one thing it can't fake, Bedrock embeddings

*Part 4 of a series on [AWS Emulator](https://docs.aws.amazon.com/emulator/latest/userguide/), the official local emulator of the AWS APIs. [Part 1](https://dev.to/vovanduc/aws-emulator-on-my-mac-49-s-to-build-801-fidelity-and-all-state-lost-on-stop-5f3p) sets it up, [part 2](https://dev.to/vovanduc/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator-5cj1) builds an Orders API, and [part 3](https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4) makes it event-driven and breaks it on purpose. This part builds semantic product search.*

I started this lab by asking the emulator for an embedding. The call to `amazon.titan-embed-text-v2:0` came back as HTTP 424:

```text
ModelErrorException - No model runs in this Amazon Bedrock Runtime emulator, so it serves no embedding inference for amazon.titan-embed-text-v2:0.
```

`cohere.embed-english-v3` got the same answer. `Converse` on `us.amazon.nova-micro-v1:0` returned HTTP 200 with this stub response: "No language model runs in this emulator. amazon.nova-micro-v1:0 generated no text for this request. The request carried 1 message(s) and 6 input token(s)." Its usage block reported 39 output tokens for the complete response. The same call with the plain model ID `amazon.nova-micro-v1:0` was rejected with a 400 that asks for an inference profile. Meanwhile `aws bedrock list-foundation-models` lists 126 models, 13 of them embedding models. So the control plane looks complete, and nothing behind it computes anything.

![Terminal: an InvokeModel call to amazon.titan-embed-text-v2:0 on the emulator ends in the 424 ModelErrorException](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/04-bedrock-stub.gif)

*The Titan Text Embeddings V2 call from above. Recorded with [vhs](https://github.com/charmbracelet/vhs) on a fresh emulator.*

That decides the design. If Bedrock can't turn text into numbers here, something else has to. I ran a small open model on my own CPU, put the vectors in [Amazon S3 Vectors](https://docs.aws.amazon.com/AmazonS3/latest/userguide/s3-vectors.html) on the emulator, and put a Lambda and an HTTP API in front. A search for "shoes for muddy forest paths" returns trail shoes and hiking boots, and the median round trip (embed, HTTP API, Lambda, `QueryVectors`) was 12.6 ms over 50 runs. That number comes from an emulator, a 40-item catalog and my laptop. It says nothing about AWS.

I ran everything on 2026-12-21 against AWS Emulator `1.0.1344` (released 2026-12-20), in the Docker image, on an Apple-silicon Mac. The code is in [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), folder `04-semantic-search/`. No AWS account is involved.

## The split: what runs where

The model is `BAAI/bge-small-en-v1.5`, run through [fastembed](https://github.com/qdrant/fastembed) as an int8 ONNX file. It has 384 dimensions and weighs 65 MB on disk, and `embed.py` pins the exact revision so every machine gets the same weights. Everything that is an AWS API call goes to the emulator. Everything that needs the model stays on the Mac.

```mermaid
flowchart LR
  subgraph mac["My Mac"]
    M["BGE small<br/>local CPU model"]
    C["catalog.json<br/>40 products"]
    S["search.py"]
  end
  subgraph emu["AWS Emulator"]
    V[("S3 Vectors<br/>index: products")]
    G["HTTP API<br/>POST /search"] --> L["Lambda<br/>search-api"]
  end
  C -->|"ingest.py: embed"| M
  M -->|"PutVectors + metadata"| V
  S -->|"embed the query"| M
  S -->|"vector + optional filter"| G
  L -->|"QueryVectors<br/>topK + metadata filter"| V
```

The Lambda never sees text. The client sends a ready query vector with an optional category and maximum price, and the Lambda turns those two fields into a metadata filter. One search request looks like this:

```mermaid
sequenceDiagram
  participant U as search.py
  participant M as BGE small (local)
  participant G as HTTP API
  participant L as Lambda search-api
  participant V as S3 Vectors
  U->>M: embed the query text
  M-->>U: 384 floats
  U->>G: POST /search (vector, topK, category, maxPrice)
  G->>L: invoke
  L->>L: validate, build the filter
  L->>V: QueryVectors(topK, filter, returnMetadata)
  V-->>L: keys, distances, metadata
  L-->>G: 200 results
  G-->>U: JSON
```

I did not try to run the model inside the Lambda. The virtual environment with fastembed and onnxruntime is 201 MB, which is a lot for a function package in a lab that should stay small, so whether it would work on the emulator's Lambda runtime is open.

## Build it

The catalog is 40 products in 8 categories, each with an id, name, description, category and price. The name of each expected product in the test queries below shares no word with its query. The descriptions do overlap a little: the boots say "for" and the bottle says "hot". `deploy.sh` is plain AWS CLI in five steps. Step 1 creates the vector bucket and the index:

```bash
aws s3vectors create-vector-bucket --vector-bucket-name "$VECTOR_BUCKET" --query vectorBucketArn --output text
# description is stored with each vector but not filterable; category and price are
aws s3vectors create-index --vector-bucket-name "$VECTOR_BUCKET" --index-name "$VECTOR_INDEX" \
  --data-type float32 --dimension 384 --distance-metric cosine \
  --metadata-configuration '{"nonFilterableMetadataKeys":["description"]}' --query indexArn --output text
```

The dimension and the distance metric are fixed at creation, and so is the list of non-filterable keys. The [metadata filtering page](https://docs.aws.amazon.com/AmazonS3/latest/userguide/s3-vectors-metadata-filtering.html) says a key designated non-filterable at creation can't be made filterable later. Descriptions are long and I never filter on them, so they go in that list. On the emulator, a filter on a non-filterable key returns `ValidationException: Invalid filter` and nothing more, which makes a wrong guess here slow to debug. `get-index` also reports `"indexMode": "ENHANCED"`, which matches the docs for buckets created on or after 30 September 2026.

Steps 2 to 4 create an IAM role, the Lambda and an HTTP API with one route, `POST /search`, the same way part 2 does. Step 5 runs `ingest.py`, which embeds each product as its name plus its description and stores the vectors with metadata:

```python
vectors = embed.embed_docs(model, [f"{i['name']}. {i['description']}" for i in items])
...
records = [
    {"key": i["id"], "data": {"float32": v},
     # category and price are filterable; description is declared non-filterable on the index
     "metadata": {"name": i["name"], "description": i["description"], "category": i["category"], "price": i["price"]}}
    for i, v in zip(items, vectors)
]
...
for start in range(0, len(records), 500):  # PutVectors takes at most 500 vectors per call
    s3v.put_vectors(vectorBucketName=BUCKET, indexName=INDEX, vectors=records[start:start + 500])
```

The first deploy, with no model cached, took 10.0 s wall time in total. The model download and load accounted for 4.09 s of that. Embedding the 40 texts took 104 ms. Creating the S3 Vectors client and putting all 40 vectors in one request took 91 ms.

The Lambda is 48 lines, most of them request validation. The part that matters builds the filter and asks S3 Vectors:

```python
def build_filter(category, max_price):
    conds = []
    if category is not None:
        conds.append({"category": {"$eq": category}})
    if max_price is not None:
        conds.append({"price": {"$lte": max_price}})
    return {"$and": conds} if len(conds) > 1 else conds[0] if conds else None
```

```python
    args = dict(vectorBucketName=BUCKET, indexName=INDEX, queryVector={"float32": vec},
                topK=top_k, returnMetadata=True, returnDistance=True)
    flt = build_filter(category, max_price)
    if flt:
        args["filter"] = flt
    out = s3v.query_vectors(**args)
    return respond(200, {"results": [
        {"id": v["key"], "distance": v["distance"], **v["metadata"]} for v in out["vectors"]]})
```

The handler rejects a vector that isn't a list of 384 numbers and a `topK` outside 1 to 30 with a 400. The cap of 30 is my choice. The client side is shorter still:

```python
vector = embed.embed_query(model, text)
body = {"vector": vector, "topK": top, "category": category, "maxPrice": max_price}
r = requests.post(f"{api_url()}/search", json={k: v for k, v in body.items() if v is not None},
                  verify=os.environ["AWS_CA_BUNDLE"])
```

To run it, start the emulator, source `emulator/env.sh` with its port, create the virtual environment from `requirements.txt`, then `./deploy.sh` and `.venv/bin/python search.py "shoes for muddy forest paths"`. The lab README has the exact commands, and `./destroy.sh` removes everything it created.

## Results

![Terminal: the drink query returns the insulated bottle first, then the same query with a kitchen category and a maximum price of 30](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/04-semantic-search.gif)

*The drink query, then the same query with a category and a price filter. Each `search.py` run is a fresh process, so the end-to-end time it prints (about 80 to 90 ms) is not comparable with the 12.6 ms `bench.py` median below. Recorded with [vhs](https://github.com/charmbracelet/vhs) on a fresh emulator.*

I wrote the three queries and their expected products before the first run, and the test file says so. The distances below are cosine distances from `QueryVectors`, so lower means closer:

| Query | 1 | 2 | 3 |
|---|---|---|---|
| shoes for muddy forest paths | Trail running shoes 0.277 | **Waterproof hiking boots** 0.323 | Rubber rain boots 0.345 |
| something to keep my drink cold on a hot day | **Insulated steel bottle** 0.280 | Ultrasonic humidifier 0.353 | Gooseneck kettle 0.378 |
| a quiet way to listen to music on a long flight | **Noise cancelling headphones** 0.325 | Portable Bluetooth speaker 0.332 | USB studio microphone 0.394 |

All three expected products (in bold) are in the top 3, and the 8 pytest tests passed in 0.56 s. But the ranks are less flattering than "all hits" suggests. The boots are second, behind a pair of trail running shoes that is arguably just as good an answer. The bottle and the headphones are first. After the first hit the results get weak fast. My reading is that a small model has nothing else close to "keep my drink cold", so it returns a humidifier and a kettle.

I also ran a fourth query that was not in the tests: "a present for a friend who loves making coffee", top 5. The first three were a French press, a pour-over dripper and a hand burr grinder. The fifth was an LED desk lamp at distance 0.394, the same distance as the microphone that came third for the headphones query. A distance doesn't tell you where relevance ends. You'd need a threshold you tune on real queries, and with 40 products I have nothing to tune on.

Filters behave as you'd expect, with one trap. `--category shoes --max-price 100` on the first query dropped the 140 boots and returned trail shoes (89), rain boots (55) and canvas sneakers (45). A `garden` category, which doesn't exist in the catalog, returned an empty list with HTTP 200. But the same query with `--category audio` returned earbuds, a speaker and headphones, at distances of 0.437 to 0.520. A filter narrows the candidates, and the search then returns the nearest of whatever is left, however far away that is. The handler adds no distance cutoff.

### Latency

I measured each step 50 times with `bench.py`:

| Step | Median | p95 |
|---|---|---|
| Embed one query (local CPU) | 2.3 ms | 2.5 ms |
| `QueryVectors` direct, no filter | 2.7 ms | 4.5 ms |
| `QueryVectors` direct, category and price filter | 4.7 ms | 6.7 ms |
| Embed, then `POST /search` (HTTP API, Lambda, `QueryVectors`) | 12.6 ms | 17.7 ms |

In the original run the filter cost about 2 ms at the median, and a later run on a fresh emulator did not reproduce that gap. Every figure is an emulator figure on 40 vectors, so none of them predicts S3 Vectors latency on AWS, and the docs themselves say a filtered query's cost depends on index size, filter and constraint count.

These measurements need two qualifications. The first call after deploy took 155 ms in a fresh process, and later one-shot runs of `search.py` took 73 to 84 ms each. `search.py` resolves the API endpoint inside the timed region, and `bench.py` does it outside, so those numbers are not comparable with the 12.6 ms. I did not separate Lambda cold start from the process's own setup.

And when I redeployed later the same day, the same 40 texts took 1,716 ms to embed instead of 104 ms. I don't know why. My guess is that other jobs were using the machine, but I did not check.

## The permission mistake: GetVectors

The IAM role in `deploy.sh` grants two actions on the index:

```bash
aws iam put-role-policy --role-name search-api-role --policy-name vectors \
  --policy-document "{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Action\":[\"s3vectors:QueryVectors\",\"s3vectors:GetVectors\"],\"Resource\":\"$INDEX_ARN\"}]}"
```

The second action looks redundant. I removed it to see. With only `s3vectors:QueryVectors` on the role, the HTTP API answered 500 with `{"message":"Internal Server Error"}`, and the emulator log had one warning: "this route's function ended in an unhandled error, so the integration produced no response". The cause was only visible when I invoked the function directly:

```text
AccessDeniedException: An error occurred (AccessDeniedException) when calling the QueryVectors operation: User: arn:aws:sts::000000000000:assumed-role/search-api-role/search-api is not authorized to perform: s3vectors:GetVectors on resource: arn:aws:s3vectors:us-east-1:000000000000:bucket/products-vectors/index/products because no identity-based policy allows the s3vectors:GetVectors action
```

The [QueryVectors API reference](https://docs.aws.amazon.com/AmazonS3/latest/API/API_S3VectorBuckets_QueryVectors.html) explains it. To use `queryTexts`, a metadata filter, or `returnMetadata` set to true, you need both `s3vectors:QueryVectors` and `s3vectors:GetVectors`, and without `GetVectors` the service returns `AccessDeniedException`. The emulator follows that rule. My handler always sets `returnMetadata=True`, so the unfiltered query failed the same way. I had assumed that only filtered queries needed the second permission, and that was wrong for this handler. `test_filtered_query_needs_get_vectors_permission` swaps the role policy to `QueryVectors` alone, asserts the 500, and restores the policy.

This is the mirror image of [part 3](https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4). There, three calls succeeded and the failure was silent, so you had to look for it. Here the failure is loud but gives no cause. The caller sees a bare 500, and the cause sits in the function's own output. If you wire a search Lambda behind an HTTP API, log the exception in the handler. The emulator can't tell you whether your policy is right for real AWS either. Its own guide says it [does not evaluate policies the way AWS does](https://docs.aws.amazon.com/emulator/latest/userguide/what-is-service.html), which is why I checked this rule against the API reference rather than trusting the emulator alone.

## What changes on real AWS

On AWS the Lambda would embed the query itself with a Bedrock model. The [Titan Text Embeddings page](https://docs.aws.amazon.com/bedrock/latest/userguide/titan-embedding-models.html) lists the output vector size for `amazon.titan-embed-text-v2:0` as 1,024 by default, with 512 and 256 as the other options. The [request parameters page](https://docs.aws.amazon.com/bedrock/latest/userguide/model-parameters-titan-embed-text.html) lists `inputText` as required and `dimensions` and `normalize` as optional. This is the same body shape that `bedrock_probe.py` sends to the emulator. It is a request I could only get a 424 for, so I haven't seen it work on either side.

Three changes follow.

1. Replace `embed.embed_query` with a Bedrock call and move it into the Lambda, so the client sends text instead of a vector. `embed_docs` in `ingest.py` becomes a Bedrock call too.
2. Rebuild the index. The index dimension is fixed at creation, so 384 becomes 256, 512 or 1024. All three fit inside the [S3 Vectors limit](https://docs.aws.amazon.com/AmazonS3/latest/userguide/s3-vectors-limitations.html) of 1 to 4,096. The emulator enforces the same range: dimension 5000 was rejected with "Member must be between 1 and 4096, inclusive". Re-embed the catalog with the same model, since vectors from two models don't belong in one index. That last part is my inference and I did not test it.
3. Give the Lambda role permission to call the model. I haven't checked the Bedrock action names, so I won't list them.

The batch limits also match the docs where I probed them. 501 vectors in one `PutVectors` call was rejected with "Member must have length between 1 and 500", and the limits page says up to 500. A `topK` of 1000 was accepted on a 60-vector index and returned all 60, and the page allows up to 10,000. I did not try 10,001.

I measured local embedding, but not a successful Bedrock embedding request, so I can't quantify the latency change. The local embed takes 2.3 ms at the median, and a Bedrock call adds a network round trip on top of whatever the model itself costs.

## What this does not show

This is the emulator, running a small English model on a catalog I wrote myself. Retrieval quality here belongs to BGE small and to 40 short descriptions. It tells you nothing about Titan embeddings, about your data, or about how S3 Vectors ranks a large index. I did not compare the emulator's results with the real service.

The latencies are emulator numbers on 40 vectors. The Bedrock path, the one thing that changes on AWS, is not tested at all: the Titan V2 and Cohere embedding requests I tried returned 424, and I never saw an embedding come back from Bedrock.

One portability check did pass. A `linux/amd64` container (Python 3.12) and the Mac (arm64, Python 3.13) gave the same top 3 and the same distances to three decimals for all three queries. The checksum the script printed over the catalog vectors differed slightly, 4.5081 on x86_64 and 4.5064 on arm64. I read that as the vectors being close but not bit-identical, which is my inference. What the check shows is that the ranking held across architectures for these three queries. It doesn't show that the vectors match exactly.

The lab is a worked example of the wiring. It has no pagination, no distance threshold, no authentication on the API route, and the Lambda role covers a single index.

<!-- sources:
evidence/aws-emulator/2026-12-21/40-bedrock-probe.log (424 ModelErrorException titan v2 and cohere v3; Converse nova-micro 400 for the plain ID and 200 fixed sentence for us.amazon.nova-micro-v1:0 with outputTokens 39; list-foundation-models 126 and 13 embedding models)
evidence/aws-emulator/2026-12-21/40-spike.log (get-index: ENHANCED, nonFilterableMetadataKeys description)
evidence/aws-emulator/2026-12-21/40-deploy.log (5 steps, real 10.024 s, model load 4.09 s, 40 items in 104 ms, put-vectors 91 ms)
evidence/aws-emulator/2026-12-21/40-search.log (three queries with ranks and distances, category audio, category shoes + max-price 100, garden empty, coffee gift top 5, first call 155 ms and later 73 to 84 ms)
evidence/aws-emulator/2026-12-21/40-pytest.log (8 passed in 0.56s)
evidence/aws-emulator/2026-12-21/40-latency.log (50 runs: 2.3 / 2.7 / 4.7 / 12.6 ms medians, p95 2.5 / 4.5 / 6.7 / 17.7)
evidence/aws-emulator/2026-12-21/40-edge-cases.log (501 vectors rejected, dimension 5000 rejected, topK 1000 returned 60, filter on non-filterable key: Invalid filter)
evidence/aws-emulator/2026-12-21/40-cross-arch.log (x86_64 container vs arm64, identical top 3 to 3 decimals, checksums 4.5081 vs 4.5064)
evidence/aws-emulator/2026-12-21/40-getvectors-denied.log (QueryVectors-only role: HTTP 500 filtered and unfiltered, emulator WARN, direct lambda invoke AccessDeniedException text; also the later redeploy: 40 items in 1716 ms)
evidence/aws-emulator/2026-12-21/30-emulator-version.txt (1.0.1344, release 2026.12.20)
Lab code: ~/Code/aws-emulator-labs/04-semantic-search/ (deploy.sh, embed.py, ingest.py, search.py, src/handler.py, catalog.json, bench.py, bedrock_probe.py, probe_edges.py, tests/test_search.py); du of .venv: 201M, .cache: 65M
Independent review rerun on a fresh emulator (agent://ReviewArticle4, not archived in evidence/): 8 passed, ranks and distances matched, bench medians 2.5 / 3.2 / 3.1 / 16.1 ms (filter gap not reproduced)
https://docs.aws.amazon.com/bedrock/latest/userguide/titan-embedding-models.html (Titan v2 output vector size 1,024 default, 512, 256)
https://docs.aws.amazon.com/bedrock/latest/userguide/model-parameters-titan-embed-text.html (inputText required, dimensions and normalize optional)
https://docs.aws.amazon.com/AmazonS3/latest/userguide/s3-vectors-limitations.html (dimension 1 to 4,096; 500 vectors per PutVectors; top-K up to 10,000)
https://docs.aws.amazon.com/AmazonS3/latest/userguide/s3-vectors-metadata-filtering.html (non-filterable keys set at creation; ENHANCED for buckets on or after 2026-09-30; filtered-query cost depends on index size, filter and constraint count)
https://docs.aws.amazon.com/AmazonS3/latest/API/API_S3VectorBuckets_QueryVectors.html (queryTexts, filter or returnMetadata need QueryVectors and GetVectors, else AccessDeniedException)
https://docs.aws.amazon.com/emulator/latest/userguide/what-is-service.html (policies are not evaluated as AWS does)
-->

## This post on other sites

* [AWS Builder Center](https://builder.aws.com/content/3NxL76cZHXy16sVWrnMrgOFkmsz/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-cant-fake-bedrock-embeddings)
* [Viblo](https://viblo.asia/p/semantic-search-13-ms-khong-can-tai-khoan-aws-s3-vectors-tren-aws-emulator-va-thu-duy-nhat-no-khong-gia-duoc-la-bedrock-embeddings-kY4gDanqJAe): Vietnamese version
* [X Article](https://x.com/leebin89/article/2134912242923774269)
