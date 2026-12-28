---
title: "AWS Emulator on my Mac: 49 s to build, 80.1% fidelity, and all state lost on stop"
date: 2026-12-21
topic: AWS Emulator: install with Docker and Linux packages, point the CLI and SDKs at it, smoke test, fidelity numbers, troubleshooting
status: published
published: 2026-12-21
url: https://dev.to/vovanduc/aws-emulator-on-my-mac-49-s-to-build-801-fidelity-and-all-state-lost-on-stop-5f3p
serves: [aws-cb]
canonical_hub: DEV.to
series: "AWS Emulator series, part 1"
tags: [aws, devops, testing, docker]
code_rev:
---

# AWS Emulator on my Mac: 49 s to build, 80.1% fidelity, and all state lost on stop

AWS Emulator is a program that answers AWS API calls on your own machine. I installed release v1.0.1344 (2026-12-20) today and measured it:

- The Docker image builds in 49 s and is 457 MB.
- The `.deb` package installs in about 6 s. The health check succeeded on the second poll, with one second between polls.
- 80.1% of its published fidelity tests pass (55,752 of 69,622). Bedrock Runtime passes 62.6%.
- State lives in RAM. When the process stops, every resource is gone.

This post covers the install, the connection settings, a first smoke test, the fidelity numbers, and the errors I hit. The code is in [aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), folder `01-getting-started/`.

---

## What it is, and who made it

AWS announced the emulator on 2026-11-11. The [AWS News Blog post](https://aws.amazon.com/blogs/aws/test-your-applications-against-aws-locally-with-aws-emulator/) describes a local emulator that the AWS CLI, the AWS SDKs and coding agents reach over a local HTTPS endpoint. The [docs](https://docs.aws.amazon.com/emulator/latest/userguide/what-is-service.html) say you need no AWS account, and that there is no additional service fee.

Amazon's engineering post states who wrote it: ["AWS Emulator is a local emulator of AWS services, 100% written by autonomous AI agents."](https://www.aboutamazon.com/news/aws/how-autonomous-ai-agents-built-aws-emulator) The same post says the team did not write or review the code, and describes three agent teams: one writes fidelity tests, one finds failures, one fixes them.

I checked a few facts myself. The GitHub API reports `CC0-1.0` for [aws/aws-emulator](https://github.com/aws/aws-emulator), and the docs add that the `vendor/` directory is under Apache 2.0. The releases API lists 214 releases, from v1.0.250 on 2026-11-07 to v1.0.1344 on 2026-12-21, with seven published on 2026-12-20. The docs say updates come "many times a day". The AWS News Blog says the emulator is written in Rust.

## Where it differs from real AWS

Read this part before you trust a green test. Sources are the docs unless I say I ran it.

| Area | What happens |
|---|---|
| State | Kept in memory. The emulator deletes all resources when it stops. I confirmed it (see Troubleshooting). |
| Accounts and Regions | One account, `000000000000`. It accepts any Region but does not keep resources apart by Region. Use one Region. |
| IAM and policies | It does not evaluate IAM and resource policies the way AWS does. The docs say: do not use it to test security. |
| Verification | AWS checks behavior in `us-west-2` (global services in `us-east-1`). Other Regions are not reflected. |
| Long runs | Not tested for long-running use or load. Start it for a test run, then stop it. |
| Resource endpoints | Some resources get their own port. In Docker you must publish a port range for them. |
| Bedrock | I called `Converse` and got a stub text: "No language model runs in this emulator." |
| Lambda | Functions run. In my run, a Python function reported `platform.machine()` as `x86_64` on an arm64 Mac, for 3.12.0 and 3.13.0. The container has no `python3` binary. |

Unimplemented operations return HTTP 501 `NotImplemented`, per the docs. Implemented operations can still return stubs or differ from AWS, as the Bedrock row shows.

Coding agents are a use case AWS calls out. The AWS News Blog says an agent ["can create resources, check the result, and iterate again without waiting on a deployment in a Region."](https://aws.amazon.com/blogs/aws/test-your-applications-against-aws-locally-with-aws-emulator/) The emulator makes its own credentials at each start, so that loop needs no real AWS credentials. The docs tell you to keep real ones out of the environment.

## How a request reaches the emulator

```mermaid
flowchart LR
  subgraph Host["Your Mac or Windows PC"]
    SDK["AWS CLI or SDK<br/>AWS_ENDPOINT_URL=https://127.0.0.1:9297"]
    Files["~/.aws/emulator/9297/<br/>emulator_credentials, config,<br/>ca.pem, truststore.p12"]
    Curl["curl or browser<br/>127.0.0.1:9298-9317"]
  end
  subgraph Docker["Docker container, image aws-emulator"]
    API["API port 9297<br/>HTTPS, SigV4 required"]
    Res["Resource endpoints 9298-9317<br/>no signature check"]
    Mem[("State in RAM")]
  end
  SDK -->|"signed with this run's keys, trusts ca.pem"| API
  Files -.->|"bind mount: container writes, SDK reads"| SDK
  Curl --> Res
  API --- Mem
  Res --- Mem
```

The container listens on `0.0.0.0`, and Docker publishes the ports only on `127.0.0.1`. The emulator writes new keys and a new certificate at every start, and the bind mount carries them to your host. Resource endpoints (API Gateway, Function URLs) use extra ports and check no signature.

The process has two states. Everything you create exists while it runs and is discarded when it stops:

```mermaid
stateDiagram-v2
  [*] --> Stopped
  Stopped --> Running: Start and generate credentials
  Running --> Running: Create and use resources
  Running --> Stopped: Stop and discard state
```

---

## Before you start

You need Docker running, Bash, the AWS CLI and curl. The emulator runs in the foreground, so keep it in one terminal and open a second terminal for the environment settings and the smoke test. The Lambda probes in the lab repo also need `zip`. On Linux, the signature check needs GnuPG and CA certificates. The Linux commands below select the arm64 package, so on Intel or AMD machines use the amd64 package.

## Install, path 1: Docker (macOS and Windows)

The emulator runs natively only on Linux. On macOS and Windows you use Docker. AWS publishes no prebuilt image, so you build one from the Dockerfile in the [Docker guide](https://docs.aws.amazon.com/emulator/latest/userguide/getting-started-docker.html):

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

```bash
docker build -t aws-emulator .
```

On my Apple silicon Mac the build took `real 49.38` seconds. `docker image ls` shows 457 MB. The same Dockerfile works on Intel and Arm, because `uname -m` picks the matching package.

Run it in the first terminal and leave it there:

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

Why each part is there:

- `127.0.0.1:` in `-p`. Without it, the docs say Docker opens the emulator to your whole network. The resource ports do not check signatures.
- The second `-p` and `EMULATOR_LISTENER_PORT_RANGE`. Resources with their own endpoint can only use ports that you publish.
- `-v` plus `-e HOME`. The SDK reads the credentials and certificate from your host, and the paths inside `config` are the same on both sides.
- `--memory=2g --memory-swap=2g`. This limits the container to 2 GiB of memory, with no swap. If it goes over, it stops with exit code 137.
- `--telemetry off`. The docs say telemetry is on by default. With the flag, the startup log reports it as disabled.

The startup log prints a warning:

```text
"message":"the emulator listens on 0.0.0.0, port 9297, so other machines on your network can reach it, and the ports it opens for resource endpoints, which check no request signature. This is expected in a container. Otherwise, bind 127.0.0.1 (-b 127.0.0.1) unless other machines should reach it"
```

Inside a container this is expected, because Docker needs `0.0.0.0` to forward the port. The `127.0.0.1` in `-p` is what keeps other machines out.

**Windows.** I did not test Windows. The Dockerfile is the same, and the command below publishes only the API port. For resources with their own endpoints, use the docs' [PowerShell resource-endpoint command](https://docs.aws.amazon.com/emulator/latest/userguide/getting-started-docker.html#getting-started-docker-resource-ports). The environment block later in this post is Bash, so PowerShell users should follow the [PowerShell environment instructions](https://docs.aws.amazon.com/emulator/latest/userguide/point-sdk-to-emulator.html#point-sdk-env).

```powershell
$port = 9297
docker run --rm --memory=2g --memory-swap=2g `
  -p "127.0.0.1:${port}:${port}" `
  -v "$env:USERPROFILE\.aws\emulator:/home/emulator/.aws/emulator" `
  aws-emulator -p $port
```

On Windows the paths in `config` are container paths. The docs say you may also have to import `ca.pem` into the Windows certificate store, depending on your SDK.

## Install, path 2: Linux package with a signature check

On Linux you install a package. I ran this on arm64 in a container that uses `apt`. Download the package and its signature, import the AWS key, check the fingerprint, then verify:

```bash
PACKAGE_FILE=aws-emulator_arm64.deb
curl -fsSLO https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/$PACKAGE_FILE
curl -fsSLO https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/$PACKAGE_FILE.sig
curl -fsSLo aws-publishing.asc https://downloads.aws.com/keys/gpg/current.asc
gpg --import aws-publishing.asc
gpg --fingerprint ssm-publishing@amazon.com
gpg --verify $PACKAGE_FILE.sig $PACKAGE_FILE
```

The docs say the fingerprint must be `98BC F336 A3BE 53B7 34E9 67C5 2E5B F49B D940 F624`. Mine was:

```text
pub   rsa4096 2026-07-20 [SC]
      98BC F336 A3BE 53B7 34E9  67C5 2E5B F49B D940 F624
...
gpg: Good signature from "SSM Publishing <ssm-publishing@amazon.com>" [unknown]
gpg: WARNING: This key is not certified with a trusted signature!
```

The warning is expected. The docs say to ignore it once you have compared the fingerprint. Then install:

```bash
sudo apt-get install -y ./aws-emulator_arm64.deb
aws-emulator -v
```

```text
Version: 1.0.1344
Release date: 2026.12.20
Commit: 9561e0825f9f5417d1781b919ac3f0d4862f9285
```

The install took 6.0 s. The package is 270 MB (270,367,760 bytes), and `du -sh` reported `1.3G` for `/opt/aws-emulator`. I started it with `aws-emulator --telemetry off`. My health check polled once a second and returned `ok` on the second try.

For RPM systems the docs give `sudo dnf install -y https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/aws-emulator-x86_64.rpm` (or `-aarch64.rpm`). I did not run the RPM path today. To pin a version, the docs point to a `versions.json` file next to the packages.

---

## Point the AWS CLI and SDKs at it

This is the block I source in the second terminal before every lab. Each variable has a reason:

```bash
export AWS_ENDPOINT_URL=https://127.0.0.1:9297                          # send every call here
export AWS_SHARED_CREDENTIALS_FILE=~/.aws/emulator/9297/emulator_credentials  # this run's keys
export AWS_CONFIG_FILE=~/.aws/emulator/9297/config                      # region, endpoint, CA
export AWS_CA_BUNDLE=~/.aws/emulator/9297/ca.pem                        # CLI, Boto3, Go trust the cert
export NODE_EXTRA_CA_CERTS=~/.aws/emulator/9297/ca.pem                  # Node.js SDK needs this one
export AWS_EC2_METADATA_DISABLED=true                                   # never ask EC2 for real creds
export AWS_DISABLE_HOST_PREFIX_INJECTION=true                           # no "data-127.0.0.1" hosts
export AWS_REGION=us-east-1 AWS_DEFAULT_REGION=us-east-1
unset AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN AWS_PROFILE
```

The `unset` line matters. Environment credentials beat the credentials file, so leftover keys would sign your calls with the wrong identity. Keep `AWS_ENDPOINT_URL` set in the shell that runs your tests. The generated `config` also contains an emulator endpoint, but a client that does not load these settings can call AWS with whatever credentials it finds.

Setting `AWS_CONFIG_FILE` replaces your own config for that shell. The emulator rewrites its `config` at each start, so copy it if you need extra settings.

Other SDKs need their own trust setting (from the [docs](https://docs.aws.amazon.com/emulator/latest/userguide/point-sdk-to-emulator.html)):

| SDK | Setting |
|---|---|
| AWS CLI v2, Boto3, Go v2 | `AWS_CA_BUNDLE` is enough |
| JavaScript v3 (Node.js) | `NODE_EXTRA_CA_CERTS` = path of `ca.pem` |
| Java 2.x | `JAVA_TOOL_OPTIONS="-Djavax.net.ssl.trustStore=$HOME/.aws/emulator/9297/truststore.p12 -Djavax.net.ssl.trustStoreType=PKCS12"` |
| Rust, .NET | `SSL_CERT_FILE` = path of `ca.pem` |

I tested the Node.js row with SDK v3. With `NODE_EXTRA_CA_CERTS` set, `GetCallerIdentity` returned `000000000000`. With it unset, both STS and S3 failed with `self-signed certificate`.

Then check where you are talking to:

```bash
curl --cacert ~/.aws/emulator/9297/ca.pem https://127.0.0.1:9297/__admin/health
aws sts get-caller-identity
```

```text
ok
{
    "UserId": "AIDAH5I7GEMO7ADXNFAZU",
    "Account": "000000000000",
    "Arn": "arn:aws:iam::000000000000:user/emulator"
}
```

If you see your own account ID, you are talking to AWS. Stop and fix the variables.

**Use `127.0.0.1`, not `localhost`.** The endpoint is an IP address, so the SDK puts the bucket name in the path. With `localhost`, the docs say the JavaScript, Java and Go SDKs move it into the host name. I confirmed it in Node: `CreateBucket` failed with `Host: node-check-1797824128603.localhost. is not in the cert's altnames`. The AWS CLI listed buckets through `localhost` without trouble in my run, so the problem depends on the SDK.

## First smoke test

![Terminal: source env.sh, sts get-caller-identity returns account 000000000000, smoke.sh ends with SMOKE OK](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/01-getting-started.gif)

*Recorded on my Mac with [vhs](https://github.com/charmbracelet/vhs). The tape is in the lab repo under `docs/media/`.*

[`smoke.sh`](https://github.com/vovanduc/aws-emulator-labs/blob/main/01-getting-started/smoke.sh) runs STS, S3, a presigned URL fetched with `curl`, and DynamoDB. It deletes only what it created. Output from my run, shortened:

```text
$ aws s3 mb s3://smoke-1797824034
make_bucket: smoke-1797824034

$ aws s3 ls s3://smoke-1797824034/
2026-12-21 10:33:55         24 hello.txt

$ aws s3 presign s3://smoke-1797824034/hello.txt --expires-in 60
https://127.0.0.1:9297/smoke-1797824034/hello.txt?<signature omitted>

$ curl --cacert "$AWS_CA_BUNDLE" "<presigned url>"
hello from the emulator

$ aws dynamodb create-table --table-name smoke-1797824034 ...
smoke-1797824034	CREATING

$ aws dynamodb wait table-exists --table-name smoke-1797824034
$ aws dynamodb put-item ...
$ aws dynamodb get-item --table-name smoke-1797824034 --key {"id": {"S": "item-1"}}
{ "Item": { "id": { "S": "item-1" }, "msg": { "S": "hello from dynamodb" } } }
...
SMOKE OK
```

The presigned URL points at `127.0.0.1:9297`, and `curl` needs `--cacert` because of the private certificate. The bucket name is in the path, as the docs predict.

---

## What "fidelity" means, and the numbers

The [fidelity page](https://docs.aws.amazon.com/emulator/latest/userguide/fidelity.html) defines it. A fidelity test is a short SDK program that runs a workflow and asserts how AWS behaves: the result, the resulting state and, for invalid calls, the exact error. AWS verifies each test against real AWS. A test passes only if the emulator matches on every call, including status code and error code. A score is "k of n" per service, published with each release as the asset `scores.json.gz`. A test the emulator fails is a known gap, published on purpose.

I downloaded `scores.json.gz` from release v1.0.1344. Its `commit` field is `9561e082...`, the same commit that `aws-emulator -v` printed above. I computed every number below from that file.

Overall: 69,723 test units. 55,752 pass, 13,870 fail, 101 are skipped (the runner tool was missing). Pass rate over pass and fail: **80.1%**.

Services used in this series. A test that lists several services counts once for each, so rows do not add up to the total. "events" is the `eventbridge` namespace:

| Service | Pass | Of | Rate |
|---|---:|---:|---:|
| dynamodb | 3,641 | 3,885 | 93.7% |
| stepfunctions | 1,665 | 1,791 | 93.0% |
| sns | 877 | 947 | 92.6% |
| events | 1,375 | 1,498 | 91.8% |
| apigatewayv2 | 600 | 664 | 90.4% |
| sqs | 2,082 | 2,338 | 89.1% |
| lambda | 3,871 | 4,624 | 83.7% |
| s3 | 3,790 | 4,570 | 82.9% |
| iam | 1,645 | 1,988 | 82.7% |
| bedrock-runtime | 166 | 265 | 62.6% |

Two cautions:

- On 2026-12-07 I measured v1.0.1111 at 85.8% of 53,816 tests, higher than today's 80.1%. A lower percentage alone does not establish a regression. The docs say to compare scores only when they use the same fidelity-test version, and adding tests can lower the percentage.
- The counting rule (pass over pass plus fail, skipped apart) is mine. A number on a release page may use another rule.

Even dynamodb at 93.7% fails some tests. bedrock-runtime at 62.6% returned stub text for my `Converse` call, so check it before you build on it.

---

## Troubleshooting: errors I hit

The scripts in the [lab folder](https://github.com/vovanduc/aws-emulator-labs/tree/main/01-getting-started) reproduce these. `troubleshoot.sh` covers the validation, readiness, credentials, port-conflict and AWS CLI hostname examples. `lifecycle.sh` covers state loss, and `node/run.sh` covers the Node.js TLS and hostname examples.

**A function name with a dot.** `orders.api` is rejected, as on AWS:

```text
An error occurred (ValidationException) when calling the CreateFunction operation: 1 validation error detected: Value 'orders.api' at 'functionName' failed to satisfy constraint: Member must satisfy regular expression pattern: ...([a-zA-Z0-9-_]+)...
```

Use `orders-api`.

**Calling a resource before it is ready.** `create-table` returns `CREATING`. A `put-item` right after it fails with `ResourceNotFoundException`. Run `aws dynamodb wait table-exists` first. Lambda behaves the same: `invoke` right after `create-function` returns `ResourceConflictException ... currently in the following state: Pending`. Run `aws lambda wait function-active-v2`.

**The 0.0.0.0 warning.** Covered above. It is normal in a container, and it is a real problem if you publish the port without `127.0.0.1`.

**Port in use.** Starting a second container on the same port gives this from Docker:

```text
docker: Error response from daemon: Bind for 127.0.0.1:9297 failed: port is already allocated
```

Pick another port, and change it in all three places (`-p` on both sides and the emulator's `-p`), so each emulator keeps its own `~/.aws/emulator/<port>/`. For the native package the docs show `emulator serve failed: server I/O error: Address already in use` (I did not trigger that one). `-p 0` picks a free port for a native process, but the docs say not to use it in a container.

**State is lost on stop.** I started a throwaway emulator on port 9370, created a bucket, stopped it with `docker stop`, and started it again:

```text
$ aws s3 ls
2026-12-21 10:36:19 lifecycle-demo
$ docker stop aws-emulator-9370
...
(bucket count after restart: 0)
```

The credentials and certificate files in `~/.aws/emulator/9370/` (9370 is just the port of that run) were deleted at the stop, and new ones were written at the restart. Variables that point at those paths keep working. If you copied the certificate somewhere (a Java trust store, for example), copy it again.

**Wrong credentials in the environment.** I exported a made-up key pair and called STS and S3:

```text
An error occurred (InvalidClientTokenId) when calling the GetCallerIdentity operation: The security token included in the request is invalid.
An error occurred (InvalidAccessKeyId) when calling the ListBuckets operation: The AWS Access Key Id you provided does not exist in our records.
```

A made-up key stands in here for a real one: the emulator rejects any key it did not issue, and `AWS_ACCESS_KEY_ID` in the environment beats the credentials file. Do not put real keys anywhere near it.

**TLS errors in Node.js.** In my Node.js test, unsetting `NODE_EXTRA_CA_CERTS` caused `self-signed certificate` errors. Before you start Node.js, check that the variable points to the `ca.pem` of the emulator that is running now, because each start creates a new certificate.

---

## Stop and uninstall

Stop the emulator with Ctrl+C in its terminal, or `docker stop aws-emulator-9297` if you named the container. A clean stop deletes its files for that port and all state. The docs add `--idle-timeout <seconds>` so a forgotten emulator stops by itself.

I did not run the uninstall steps. They come from the docs:

```bash
# Docker
docker image rm aws-emulator
# Debian/Ubuntu package
sudo apt-get remove -y aws-emulator
# RPM systems
sudo dnf remove -y aws-emulator
# Optional, deletes everything the emulator keeps in your home directory
rm -rf ~/.aws/emulator
```

---

## Links

| | |
|--|--|
| Lab code | https://github.com/vovanduc/aws-emulator-labs |
| AWS Emulator repo | https://github.com/aws/aws-emulator |
| User guide | https://docs.aws.amazon.com/emulator/latest/userguide/ |
| AWS News Blog | https://aws.amazon.com/blogs/aws/test-your-applications-against-aws-locally-with-aws-emulator/ |
| Amazon engineering post | https://www.aboutamazon.com/news/aws/how-autonomous-ai-agents-built-aws-emulator |
| Fidelity tests | https://github.com/aws/aws-emulator-evaluation-suite |

<!-- sources: evidence/aws-emulator/2026-12-21/00-version.txt, 01-docker-build.log, 02-emulator-start.log, 03-linux-deb-install.log, 10-smoke.log, 10-fidelity.py, 10-fidelity.txt, 10-releases.sh, 10-releases.txt, 10-troubleshoot.log, 10-lifecycle.log, 10-node-sdk.log, 10-docker-image.log, 10-lambda-observation.log, 10-bedrock.log; evidence/aws-emulator/2026-12-07-chay-thu-toan-bo.md (85.8% of 53,816, v1.0.1111); https://docs.aws.amazon.com/emulator/latest/userguide/ pages what-is-service, setting-up, getting-started, getting-started-docker, getting-started-linux, point-sdk-to-emulator, fidelity, security, cli-reference, versioning (read 2026-12-21); https://aws.amazon.com/blogs/aws/test-your-applications-against-aws-locally-with-aws-emulator/ ; https://www.aboutamazon.com/news/aws/how-autonomous-ai-agents-built-aws-emulator ; https://api.github.com/repos/aws/aws-emulator (license) ; https://github.com/aws/aws-emulator/releases/tag/v1.0.1344 (scores.json.gz) -->

## This post on other sites

* [AWS Builder Center](https://builder.aws.com/content/3NxHlhlvV8YhXcAYJ3SuacskhQb/aws-emulator-on-my-mac-49-s-to-build-801percent-fidelity-and-all-state-lost-on-stop)
* [Viblo](https://viblo.asia/p/aws-emulator-tren-mac-cua-minh-build-49-giay-dat-801-fidelity-dung-la-mat-het-state-QyJKzn3Q4Me): Vietnamese version
* [X Article](https://x.com/leebin89/article/2134897110504100301)
