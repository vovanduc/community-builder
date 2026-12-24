# Throwaway spike: does AWS Emulator (1) push to WebSocket clients via
# apigatewaymanagementapi and raise GoneException after disconnect, and
# (2) stop a Lambda -> SQS -> same Lambda loop like AWS recursive loop detection?
import asyncio, io, json, os, ssl, sys, time, zipfile
import boto3, websockets

acct = "000000000000"
iam, lam, ddb = boto3.client("iam"), boto3.client("lambda"), boto3.client("dynamodb")
apigw, sqs = boto3.client("apigatewayv2"), boto3.client("sqs")
print("boto3", boto3.__version__)

def zip_code(src):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("index.py", src)
    return buf.getvalue()

trust = {"Version": "2012-10-17", "Statement": [{"Effect": "Allow", "Principal": {"Service": "lambda.amazonaws.com"}, "Action": "sts:AssumeRole"}]}
role = iam.create_role(RoleName="spike-role", AssumeRolePolicyDocument=json.dumps(trust))["Role"]["Arn"]
iam.attach_role_policy(RoleName="spike-role", PolicyArn="arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole")
iam.put_role_policy(RoleName="spike-role", PolicyName="all", PolicyDocument=json.dumps({"Version": "2012-10-17", "Statement": [
    {"Effect": "Allow", "Action": ["dynamodb:*", "sqs:*", "execute-api:ManageConnections"], "Resource": "*"}]}))

for t in ("ws-conns", "loop-count"):
    ddb.create_table(TableName=t, BillingMode="PAY_PER_REQUEST",
                     AttributeDefinitions=[{"AttributeName": "id", "AttributeType": "S"}],
                     KeySchema=[{"AttributeName": "id", "KeyType": "HASH"}])
    ddb.get_waiter("table_exists").wait(TableName=t)
print("tables:", {t: ddb.describe_table(TableName=t)["Table"]["TableStatus"] for t in ("ws-conns", "loop-count")})

def ws_test():
    print("\n=== 1. WebSocket ===")
    src = '''
import json, boto3
ddb = boto3.client("dynamodb")
def handler(event, context):
    rc = event["requestContext"]
    cid, route = rc["connectionId"], rc["routeKey"]
    print("route", route, "cid", cid, "domain", rc.get("domainName"), "stage", rc.get("stage"))
    if route == "$connect":
        ddb.put_item(TableName="ws-conns", Item={"id": {"S": cid}})
    elif route == "$disconnect":
        ddb.delete_item(TableName="ws-conns", Key={"id": {"S": cid}})
    else:
        ep = "https://%s/%s" % (rc["domainName"], rc["stage"])
        try:
            api = boto3.client("apigatewaymanagementapi", endpoint_url=ep)
            api.post_to_connection(ConnectionId=cid, Data=json.dumps({"from": "lambda", "echo": event.get("body")}).encode())
            print("lambda post ok", ep)
        except Exception as e:
            print("lambda post ERR", ep, repr(e))
    return {"statusCode": 200}
'''
    fn = lam.create_function(FunctionName="ws-handler", Runtime="python3.12", Role=role, Handler="index.handler",
                             Code={"ZipFile": zip_code(src)}, Timeout=15)["FunctionArn"]
    lam.get_waiter("function_active_v2").wait(FunctionName="ws-handler")
    api = apigw.create_api(Name="spike-ws", ProtocolType="WEBSOCKET", RouteSelectionExpression="$request.body.action")
    api_id = api["ApiId"]
    print("ApiEndpoint", api.get("ApiEndpoint"))
    integ = apigw.create_integration(ApiId=api_id, IntegrationType="AWS_PROXY",
                                     IntegrationUri=f"arn:aws:apigateway:us-east-1:lambda:path/2015-03-31/functions/{fn}/invocations")["IntegrationId"]
    for rk in ("$connect", "$disconnect", "$default"):
        apigw.create_route(ApiId=api_id, RouteKey=rk, Target=f"integrations/{integ}")
    apigw.create_stage(ApiId=api_id, StageName="prod", AutoDeploy=True)
    apigw.create_deployment(ApiId=api_id, StageName="prod")
    lam.add_permission(FunctionName="ws-handler", StatementId="apigw", Action="lambda:InvokeFunction",
                       Principal="apigateway.amazonaws.com", SourceArn=f"arn:aws:execute-api:us-east-1:{acct}:{api_id}/*")
    url = apigw.get_api(ApiId=api_id)["ApiEndpoint"].rstrip("/") + "/prod"
    print("connect url", url)
    ctx = ssl.create_default_context(cafile=os.environ["AWS_CA_BUNDLE"])

    async def run():
        async with websockets.connect(url, ssl=ctx if url.startswith("wss") else None) as ws:
            await asyncio.sleep(1)
            items = ddb.scan(TableName="ws-conns")["Items"]
            print("conns in DynamoDB after connect:", [i["id"]["S"] for i in items])
            cid = items[0]["id"]["S"] if items else None
            await ws.send(json.dumps({"action": "hello", "msg": "hi"}))
            try:
                print("client got (lambda push):", await asyncio.wait_for(ws.recv(), 5))
            except Exception as e:
                print("client got nothing from lambda push:", repr(e))
            mgmt_ep = url.replace("wss://", "https://").replace("ws://", "http://")
            mgmt = boto3.client("apigatewaymanagementapi", endpoint_url=mgmt_ep)
            try:
                mgmt.post_to_connection(ConnectionId=cid, Data=b'{"from":"host"}')
                print("host post ok; client got:", await asyncio.wait_for(ws.recv(), 5))
            except Exception as e:
                print("host post ERR", repr(e))
            try:
                print("get_connection:", {k: str(v) for k, v in mgmt.get_connection(ConnectionId=cid).items() if k != "ResponseMetadata"})
            except Exception as e:
                print("get_connection ERR", repr(e))
            return cid, mgmt
    cid, mgmt = asyncio.run(run())
    time.sleep(2)
    print("conns in DynamoDB after close:", [i["id"]["S"] for i in ddb.scan(TableName="ws-conns")["Items"]])
    for label, call in (("post after close", lambda: mgmt.post_to_connection(ConnectionId=cid, Data=b"x")),
                        ("post to made-up id", lambda: mgmt.post_to_connection(ConnectionId="AAAAAAAAAAAAAAA=", Data=b"x"))):
        try:
            call(); print(label, ": no error")
        except Exception as e:
            print(label, ":", type(e).__name__, getattr(e, "response", {}).get("ResponseMetadata", {}).get("HTTPStatusCode"), e)
    logs = boto3.client("logs")
    try:
        for ev in logs.filter_log_events(logGroupName="/aws/lambda/ws-handler")["events"]:
            print("  log:", ev["message"].rstrip())
    except Exception as e:
        print("logs ERR", repr(e))

def loop_test():
    print("\n=== 2. Lambda -> SQS -> same Lambda loop ===")
    q = sqs.create_queue(QueueName="loop-q")["QueueUrl"]
    src = '''
import os, boto3
sqs, ddb = boto3.client("sqs"), boto3.client("dynamodb")
def handler(event, context):
    for r in event["Records"]:
        ddb.update_item(TableName="loop-count", Key={"id": {"S": "n"}}, UpdateExpression="ADD c :one",
                        ExpressionAttributeValues={":one": {"N": "1"}})
        sqs.send_message(QueueUrl=os.environ["QURL"], MessageBody="again")
'''
    lam.create_function(FunctionName="loop-fn", Runtime="python3.12", Role=role, Handler="index.handler",
                        Code={"ZipFile": zip_code(src)}, Environment={"Variables": {"QURL": q}}, Timeout=15)
    lam.get_waiter("function_active_v2").wait(FunctionName="loop-fn")
    try:
        print("recursion config:", lam.get_function_recursion_config(FunctionName="loop-fn").get("RecursiveLoop"))
    except Exception as e:
        print("get_function_recursion_config ERR", repr(e))
    qarn = sqs.get_queue_attributes(QueueUrl=q, AttributeNames=["QueueArn"])["Attributes"]["QueueArn"]
    lam.create_event_source_mapping(FunctionName="loop-fn", EventSourceArn=qarn, BatchSize=1)
    sqs.send_message(QueueUrl=q, MessageBody="start")
    t0 = time.time()
    for _ in range(12):
        time.sleep(5)
        it = ddb.get_item(TableName="loop-count", Key={"id": {"S": "n"}}).get("Item")
        print(f"  t={time.time()-t0:4.0f}s invocations={it['c']['N'] if it else 0}")

ws_test() if "ws" in sys.argv else None
loop_test() if "loop" in sys.argv else None

def batch_test():
    print("\n=== 3. SQS batch: one bad message in a batch of 10 ===")
    src = '''
import json, os, time, boto3
ddb = boto3.client("dynamodb")
def handler(event, context):
    failed = []
    for r in event["Records"]:
        body = json.loads(r["body"])
        ddb.update_item(TableName="loop-count", Key={"id": {"S": os.environ["MODE"] + "#" + body["id"]}},
                        UpdateExpression="ADD c :one", ExpressionAttributeValues={":one": {"N": "1"}})
        if body.get("bad"):
            if os.environ["MODE"] == "partial":
                failed.append({"itemIdentifier": r["messageId"]})
            else:
                raise RuntimeError("bad message " + body["id"])
    return {"batchItemFailures": failed}
'''
    for mode in ("whole", "partial"):
        dlq = sqs.create_queue(QueueName=f"b-{mode}-dlq")["QueueUrl"]
        dlq_arn = sqs.get_queue_attributes(QueueUrl=dlq, AttributeNames=["QueueArn"])["Attributes"]["QueueArn"]
        q = sqs.create_queue(QueueName=f"b-{mode}", Attributes={"VisibilityTimeout": "5",
              "RedrivePolicy": json.dumps({"deadLetterTargetArn": dlq_arn, "maxReceiveCount": "3"})})["QueueUrl"]
        qarn = sqs.get_queue_attributes(QueueUrl=q, AttributeNames=["QueueArn"])["Attributes"]["QueueArn"]
        lam.create_function(FunctionName=f"b-{mode}", Runtime="python3.12", Role=role, Handler="index.handler",
                            Code={"ZipFile": zip_code(src)}, Environment={"Variables": {"MODE": mode}}, Timeout=5)
        lam.get_waiter("function_active_v2").wait(FunctionName=f"b-{mode}")
        # send first, then map, so all 10 land in one batch
        sqs.send_message_batch(QueueUrl=q, Entries=[{"Id": str(i), "MessageBody": json.dumps({"id": f"m{i}", "bad": i == 3})} for i in range(10)])
        kw = {"FunctionResponseTypes": ["ReportBatchItemFailures"]} if mode == "partial" else {}
        esm = lam.create_event_source_mapping(FunctionName=f"b-{mode}", EventSourceArn=qarn, BatchSize=10,
                                              MaximumBatchingWindowInSeconds=1, **kw)
        print(mode, "mapping FunctionResponseTypes:", esm.get("FunctionResponseTypes"))
    time.sleep(40)
    for mode in ("whole", "partial"):
        counts = {}
        for it in ddb.scan(TableName="loop-count")["Items"]:
            k = it["id"]["S"]
            if k.startswith(mode + "#"):
                counts[k.split("#")[1]] = int(it["c"]["N"])
        dlq = sqs.get_queue_url(QueueName=f"b-{mode}-dlq")["QueueUrl"]
        n = sqs.get_queue_attributes(QueueUrl=dlq, AttributeNames=["ApproximateNumberOfMessages"])["Attributes"]["ApproximateNumberOfMessages"]
        print(f"{mode}: runs per message {dict(sorted(counts.items()))}; total {sum(counts.values())}; DLQ {n}")

def race_test():
    print("\n=== 4. Concurrency: 20 parallel invokes, each sleeps 1 s ===")
    src = '''
import time
def handler(event, context):
    t0 = time.time(); time.sleep(1); return {"start": t0, "end": time.time()}
'''
    lam.create_function(FunctionName="sleepy", Runtime="python3.12", Role=role, Handler="index.handler",
                        Code={"ZipFile": zip_code(src)}, Timeout=10)
    lam.get_waiter("function_active_v2").wait(FunctionName="sleepy")
    from concurrent.futures import ThreadPoolExecutor
    def call(_):
        return json.loads(boto3.client("lambda").invoke(FunctionName="sleepy")["Payload"].read())
    t0 = time.time()
    with ThreadPoolExecutor(20) as ex:
        res = list(ex.map(call, range(20)))
    wall = time.time() - t0
    events = sorted([(r["start"], 1) for r in res] + [(r["end"], -1) for r in res])
    cur = peak = 0
    for _, d in events:
        cur += d; peak = max(peak, cur)
    print(f"20 invokes x 1 s: wall {wall:.1f} s, peak overlap {peak}")

batch_test() if "batch" in sys.argv else None
race_test() if "race" in sys.argv else None
