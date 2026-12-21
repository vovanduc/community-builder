AWS Emulator on my Mac.

Install it, point the CLI at it, read the fidelity score.

of 69,622 fidelity tests pass.

Next: a serverless Orders API in 8 seconds.

Your CLI and SDKs call https://127.0.0.1:9297

The API port needs HTTPS and a SigV4 signature

Fresh keys and a new CA certificate at every start, shared through a bind mount

Resource ports check no signature, so publish them on 127.0.0.1 only

State lives in RAM. Stop the process and every resource is gone.

One env file points the CLI at the emulator: endpoint, CA bundle, region.

sts get-caller-identity returns account 000000000000. If you see your own ID, stop.

smoke.sh runs STS, S3, a presigned URL and DynamoDB. It deletes only what it created.

SMOKE OK. The whole loop ran with no AWS account.

Measured on an Apple-silicon Mac with release v1.0.1344

A serverless Orders API in 8 seconds.

Lambda, HTTP API and DynamoDB. No AWS account..

deploy.sh wall-clock on my Mac.

Next: three permission mistakes that pass the first call.

curl calls an HTTP API that gets its own port, 9402

An AWS_PROXY integration hands each request to one Python 3.12 function

The function stores every order in a DynamoDB table

An IAM role is what the function runs as

A resource policy lets the API call the function. It is the step that is easy to forget.

deploy.sh: role, table, function, HTTP API and permission. 8.0 s wall-clock (shown at 4x).

It prints the API endpoint. Every route lives on that port.

POST /orders returns 201. The Lambda computed total 19 from 2 x 9.5.

GET /orders/{id} returns the same order, read back from DynamoDB.

10 tests over HTTPS against the real endpoint, nothing mocked. 10 passed.

Three permission mistakes that pass the first call.

EventBridge, Step Functions and SNS on AWS Emulator.

and the event never arrived.

Every command and log is in the repo.

POST /orders saves the order as PENDING and puts an OrderPlaced event

An EventBridge rule sends the event to an SQS queue

A Pipe starts the Step Functions workflow from that queue

The workflow publishes to SNS, which fans out to two queues

Three of these links need a policy or a role trust. I left each one out on purpose.

The app: an order of 1501 goes PENDING, then REJECTED, because the limit is 1000.

Mistake 1: the queue has no policy for SNS. sns publish still prints a MessageId.

receive-message prints null. The message never arrived. The emulator log has a WARN.

The fix is a queue policy that lets sns.amazonaws.com send, limited to this topic.

Attach the policy, then publish again.

after-fix arrives. before-fix never did.
