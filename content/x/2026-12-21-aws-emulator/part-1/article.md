---
channel: X Article (@leebin89)
source: ../../../drafts/2026-12-21-aws-emulator-bai-1-en.md
cover: cover.png (1500x600)
status: draft
---

# AWS Emulator on my Mac: 49 s to build, 80.1% fidelity, and all state lost on stop

[VIDEO: video-16x9.mp4]

AWS Emulator is a program that answers AWS API calls on your own machine. I installed release v1.0.1344 (2026-12-20) on an Apple-silicon Mac today and measured it.

The Docker image builds in 49 s and is 457 MB. The .deb package installs in about 6 s. 80.1% of its published fidelity tests pass (55,752 of 69,622), and Bedrock Runtime passes 62.6%. State lives in RAM, so when the process stops, every resource is gone.

This is part 1 of the series. Part 2 builds a serverless Orders API on it. Part 3 breaks an event-driven version on purpose. Every command and log is in the lab repo.

## What it is, and where it differs from real AWS

**AWS announced the emulator on 2026-11-11, and the docs say you need no AWS account and pay no extra service fee.** The AWS CLI and the SDKs reach it over a local HTTPS endpoint. I checked a few facts myself: the GitHub API reports the license as CC0-1.0, and the releases API lists 214 releases between 2026-11-07 and 2026-12-21, seven of them on 2026-12-20.

**Read the differences before you trust a green test.** These are the ones I hit or confirmed:

- State sits in memory. I created a bucket, ran `docker stop`, started it again, and the bucket count was 0.
- It does not evaluate IAM and resource policies the way AWS does. The docs say: do not use it to test security.
- There is one account, `000000000000`. It accepts any Region but does not keep resources apart by Region.
- I called Bedrock `Converse` and got a stub: "No language model runs in this emulator."
- A Python Lambda reported `platform.machine()` as `x86_64` on my arm64 Mac.

Unimplemented operations return HTTP 501 `NotImplemented`, per the docs. Implemented ones can still return stubs, as the Bedrock call shows.

## How a request reaches it

**Your CLI calls the container over HTTPS on 127.0.0.1, signed with keys that exist only for this run.**

[IMAGE: part-1-request-path.png]

The container listens on 0.0.0.0 and Docker publishes the ports only on 127.0.0.1. At every start the emulator writes a new set of keys and a new CA certificate, and a bind mount carries them to your host. Resources with their own endpoint, such as API Gateway, use extra ports and check no signature.

The process has two states. Everything you create exists while it runs and is discarded when it stops.

[IMAGE: part-1-lifecycle.png]

## Build and run it in Docker

**AWS publishes no prebuilt image, so you build one from the Dockerfile in its guide.** On my Mac the build took 49.38 s.

[CODE: dockerfile]

```dockerfile
FROM public.ecr.aws/amazonlinux/amazonlinux:2023-minimal
RUN curl -fsSL "https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/aws-emulator-$(uname -m).rpm" \
      -o /tmp/aws-emulator.rpm \
    && rpm -i /tmp/aws-emulator.rpm && rm /tmp/aws-emulator.rpm \
    && mkdir -p /home/emulator && chown 1000 /home/emulator
USER 1000
ENV HOME=/home/emulator EMULATOR_BIND_ADDRESS=0.0.0.0
ENTRYPOINT ["aws-emulator"]
```

Run it in one terminal and leave it there:

[CODE: bash]

```bash
PORT=9297
RANGE=$((PORT+1))-$((PORT+20))
mkdir -p ~/.aws/emulator
docker run --rm --memory=2g --memory-swap=2g \
  -p 127.0.0.1:$PORT:$PORT -p 127.0.0.1:$RANGE:$RANGE \
  -e EMULATOR_LISTENER_PORT_RANGE=$RANGE \
  -e HOME="$HOME" -v "$HOME/.aws/emulator:$HOME/.aws/emulator" \
  aws-emulator -p $PORT --telemetry off
```

**The `127.0.0.1:` in each `-p` is the flag that matters most.** Without it, the docs say Docker opens the emulator to your whole network, and the resource ports check no signature. The startup log warns about 0.0.0.0, which is expected in a container. The memory flags cap it at 2 GiB with no swap, and `--telemetry off` turns off the telemetry that is on by default.

## Point the CLI at it

**One block of environment variables does it, and the `unset` line is the one people skip.** I source this in a second terminal before every lab:

[CODE: bash]

```bash
export AWS_ENDPOINT_URL=https://127.0.0.1:9297
export AWS_SHARED_CREDENTIALS_FILE=~/.aws/emulator/9297/emulator_credentials
export AWS_CONFIG_FILE=~/.aws/emulator/9297/config
export AWS_CA_BUNDLE=~/.aws/emulator/9297/ca.pem
export NODE_EXTRA_CA_CERTS=~/.aws/emulator/9297/ca.pem
export AWS_EC2_METADATA_DISABLED=true
export AWS_DISABLE_HOST_PREFIX_INJECTION=true
export AWS_REGION=us-east-1 AWS_DEFAULT_REGION=us-east-1
unset AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN AWS_PROFILE
```

Environment credentials beat the credentials file, so leftover keys would sign your calls with the wrong identity. I tried it with a made-up key pair:

[CODE: text]

```text
An error occurred (InvalidClientTokenId) when calling the GetCallerIdentity operation: The security token included in the request is invalid.
An error occurred (InvalidAccessKeyId) when calling the ListBuckets operation: The AWS Access Key Id you provided does not exist in our records.
```

Then check where you are talking to:

[CODE: bash]

```bash
curl --cacert ~/.aws/emulator/9297/ca.pem https://127.0.0.1:9297/__admin/health
aws sts get-caller-identity
```

I got `ok`, then account `000000000000` with the ARN `arn:aws:iam::000000000000:user/emulator`. If you see your own account ID, you are talking to AWS. Stop and fix the variables.

**Use 127.0.0.1, not `localhost`.** With `localhost`, the Node.js SDK moves the bucket name into the host name, and `CreateBucket` failed with `Host: node-check-1797824128603.localhost. is not in the cert's altnames`. The AWS CLI listed buckets through `localhost` without trouble in my run, so the problem depends on the SDK. And with `NODE_EXTRA_CA_CERTS` unset, both STS and S3 failed with `self-signed certificate`.

## The smoke test

**The smoke script runs STS, S3, a presigned URL fetched with curl, and DynamoDB, and deletes only what it created.** The run ended like this:

[CODE: text]

```text
$ aws s3 presign s3://smoke-1797824034/hello.txt --expires-in 60
https://127.0.0.1:9297/smoke-1797824034/hello.txt?<signature omitted>

$ curl --cacert "$AWS_CA_BUNDLE" "<presigned url>"
hello from the emulator
...
SMOKE OK
```

The presigned URL points at 127.0.0.1:9297, and curl needs `--cacert` because of the private certificate.

## What "fidelity" means, and the numbers

**A fidelity test is a short SDK program, checked against real AWS, that passes only if the emulator matches on every call.** That includes the status code and the exact error code. AWS publishes a "k of n" score per service with each release.

I downloaded `scores.json.gz` from v1.0.1344 and computed the numbers myself. Overall, 69,723 test units: 55,752 pass, 13,870 fail, 101 are skipped. The pass rate over pass and fail is 80.1%. For the services this series uses:

[CODE: text]

```text
dynamodb         93.7%   3,641 of 3,885
stepfunctions    93.0%   1,665 of 1,791
sns              92.6%     877 of   947
events           91.8%   1,375 of 1,498
apigatewayv2     90.4%     600 of   664
sqs              89.1%   2,082 of 2,338
lambda           83.7%   3,871 of 4,624
s3               82.9%   3,790 of 4,570
iam              82.7%   1,645 of 1,988
bedrock-runtime  62.6%     166 of   265
```

Two cautions. On 2026-12-07 I measured v1.0.1111 at 85.8% of 53,816 tests, which is higher than today's number. A lower percentage alone does not show a regression, because the docs say to compare scores only for the same fidelity-test version, and adding tests can lower the percentage. And the counting rule (pass over pass plus fail) is mine. Even dynamodb at 93.7% fails some tests, so check a service before you build on it.

## Errors I hit

**Most failures were timing or a stale environment, not the emulator being wrong.**

- A function name with a dot, `orders.api`, is rejected with `ValidationException`, as on AWS. Use `orders-api`.
- `put-item` right after `create-table` fails with `ResourceNotFoundException`, because the table is still `CREATING`. Run `aws dynamodb wait table-exists` first. Lambda behaves the same way: `invoke` right after `create-function` returns `ResourceConflictException ... Pending`.
- A second container on the same port gives `Bind for 127.0.0.1:9297 failed: port is already allocated`. Pick another port and change it in all three places.
- State is lost on stop, and so are the credentials and certificate files for that port. New ones are written at the next start. If you copied the certificate somewhere, such as a Java trust store, copy it again.

## Full write-up

The long version has the Linux package install with a signature check, the Windows notes, the SDK trust table and the uninstall steps:

- Full post: https://dev.to/vovanduc/aws-emulator-on-my-mac-49-s-to-build-801-fidelity-and-all-state-lost-on-stop-5f3p
- Lab repo: https://github.com/vovanduc/aws-emulator-labs

I ran everything on one Mac with release v1.0.1344. I did not test Windows, and I ran none of this on real AWS.
