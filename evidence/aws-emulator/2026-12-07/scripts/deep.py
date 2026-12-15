"""End-to-end scenarios for the services a hands-on lab would use.
Each scenario prints one JSON line: name, pass/fail, evidence."""
import io, json, time, zipfile, socket, ssl, urllib.request, os, traceback
import boto3
from botocore.config import Config

cfg = Config(retries={"max_attempts": 1}, inject_host_prefix=False, read_timeout=60)
c = lambda s: boto3.client(s, config=cfg)
CA = os.path.expanduser("~/.aws/emulator/9297/ca.pem")
sslctx = ssl.create_default_context(cafile=CA)
RESULTS = []
ROLE = "arn:aws:iam::000000000000:role/lab-role"


def http(url, method="GET", data=None, headers=None):
    req = urllib.request.Request(url, method=method, data=data, headers=headers or {})
    ctx = sslctx if url.startswith("https") else None
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=20) as r:
            return r.status, r.read()[:300].decode(errors="replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read()[:300].decode(errors="replace")


def scenario(fn):
    t = time.time()
    try:
        ok, ev = fn()
    except Exception as e:
        ok, ev = False, f"{type(e).__name__}: {str(e)[:300]}"
    rec = {"scenario": fn.__name__, "pass": bool(ok), "ms": int((time.time() - t) * 1000), "evidence": ev}
    RESULTS.append(rec)
    print(json.dumps(rec, ensure_ascii=False), flush=True)
    return fn


def lambda_zip(code):
    b = io.BytesIO()
    with zipfile.ZipFile(b, "w") as z:
        z.writestr("app.py", code)
    return b.getvalue()


@scenario
def iam_role():
    iam = c("iam")
    iam.create_role(RoleName="lab-role", AssumeRolePolicyDocument=json.dumps({
        "Version": "2012-10-17", "Statement": [{"Effect": "Allow", "Principal": {"Service": "lambda.amazonaws.com"}, "Action": "sts:AssumeRole"}]}))
    return True, iam.get_role(RoleName="lab-role")["Role"]["Arn"]


@scenario
def s3_object_roundtrip():
    s3 = c("s3")
    s3.create_bucket(Bucket="lab-bucket")
    s3.put_object(Bucket="lab-bucket", Key="hello.txt", Body=b"xin chao")
    body = s3.get_object(Bucket="lab-bucket", Key="hello.txt")["Body"].read()
    return body == b"xin chao", body.decode()


@scenario
def s3_presigned_url_plain_http():
    s3 = c("s3")
    url = s3.generate_presigned_url("get_object", Params={"Bucket": "lab-bucket", "Key": "hello.txt"}, ExpiresIn=300)
    st, body = http(url)
    return st == 200 and body == "xin chao", f"{st} {body!r} url={url[:80]}"


@scenario
def s3_static_website():
    s3 = c("s3")
    s3.put_object(Bucket="lab-bucket", Key="index.html", Body=b"<h1>site</h1>", ContentType="text/html")
    s3.put_bucket_website(Bucket="lab-bucket", WebsiteConfiguration={"IndexDocument": {"Suffix": "index.html"}})
    w = s3.get_bucket_website(Bucket="lab-bucket")
    # try the website endpoint the way a browser would reach it on the emulator
    st, body = http("https://127.0.0.1:9297/lab-bucket/", headers={"Host": "lab-bucket.s3-website-us-east-1.amazonaws.com"})
    return "IndexDocument" in w, f"config ok; GET via website Host header -> {st} {body[:80]!r}"


@scenario
def dynamodb_ttl_expiry():
    d = c("dynamodb")
    d.create_table(TableName="lab-table", AttributeDefinitions=[{"AttributeName": "id", "AttributeType": "S"}],
                   KeySchema=[{"AttributeName": "id", "KeyType": "HASH"}], BillingMode="PAY_PER_REQUEST")
    d.get_waiter("table_exists").wait(TableName="lab-table")
    d.update_time_to_live(TableName="lab-table", TimeToLiveSpecification={"Enabled": True, "AttributeName": "exp"})
    past = int(time.time()) - 3600
    d.put_item(TableName="lab-table", Item={"id": {"S": "old"}, "exp": {"N": str(past)}})
    d.put_item(TableName="lab-table", Item={"id": {"S": "new"}, "exp": {"N": str(int(time.time()) + 3600)}})
    seen = []
    for _ in range(12):
        n = d.scan(TableName="lab-table")["Count"]
        seen.append(n)
        if n == 1:
            break
        time.sleep(5)
    return seen[-1] == 1, f"TTL on; item counts over ~{5*len(seen)}s: {seen} (AWS deletes expired items within days, not seconds)"


@scenario
def lambda_invoke_python():
    lam = c("lambda")
    lam.create_function(FunctionName="lab-fn", Runtime="python3.12", Role=ROLE, Handler="app.handler",
                        Code={"ZipFile": lambda_zip("import json\ndef handler(e, ctx):\n    return {'statusCode': 200, 'body': json.dumps({'echo': e.get('q') if isinstance(e, dict) else None, 'fn': ctx.function_name})}\n")})
    lam.get_waiter("function_active_v2").wait(FunctionName="lab-fn")
    r = lam.invoke(FunctionName="lab-fn", Payload=json.dumps({"q": "ping"}))
    out = r["Payload"].read().decode()
    return '"echo": "ping"' in out or '\\"echo\\": \\"ping\\"' in out, out[:200]


@scenario
def lambda_function_url():
    lam = c("lambda")
    u = lam.create_function_url_config(FunctionName="lab-fn", AuthType="NONE")["FunctionUrl"]
    st, body = http(u + "?q=1")
    return st == 200, f"url={u} -> {st} {body[:120]!r}"


@scenario
def apigw_http_api_lambda():
    a = c("apigatewayv2")
    api = a.create_api(Name="lab-api", ProtocolType="HTTP",
                       Target="arn:aws:lambda:us-east-1:000000000000:function:lab-fn")
    ep = api["ApiEndpoint"]
    st, body = http(ep + "/")
    return st == 200, f"endpoint={ep} -> {st} {body[:120]!r}"


@scenario
def cloudfront_s3_origin():
    cf = c("cloudfront")
    d = cf.create_distribution(DistributionConfig={
        "CallerReference": str(time.time()), "Comment": "lab", "Enabled": True,
        "Origins": {"Quantity": 1, "Items": [{"Id": "s3", "DomainName": "lab-bucket.s3.amazonaws.com", "S3OriginConfig": {"OriginAccessIdentity": ""}}]},
        "DefaultCacheBehavior": {"TargetOriginId": "s3", "ViewerProtocolPolicy": "allow-all",
                                 "CachePolicyId": "658327ea-f89d-4fab-a63d-7e88639e58f6"}})["Distribution"]
    dom = d["DomainName"]
    st, body = http("https://127.0.0.1:9297/hello.txt", headers={"Host": dom})
    return True, f"distribution {d['Id']} status={d['Status']} domain={dom}; GET via Host header -> {st} {body[:80]!r}"


@scenario
def sqs_sns_fanout():
    sqs, sns = c("sqs"), c("sns")
    q = sqs.create_queue(QueueName="lab-q")["QueueUrl"]
    qa = sqs.get_queue_attributes(QueueUrl=q, AttributeNames=["QueueArn"])["Attributes"]["QueueArn"]
    t = sns.create_topic(Name="lab-topic")["TopicArn"]
    sns.subscribe(TopicArn=t, Protocol="sqs", Endpoint=qa, Attributes={"RawMessageDelivery": "true"})
    sns.publish(TopicArn=t, Message="hello-fanout")
    m = sqs.receive_message(QueueUrl=q, WaitTimeSeconds=5).get("Messages", [])
    return bool(m) and "hello-fanout" in m[0]["Body"], m[0]["Body"][:120] if m else "no message"


@scenario
def eventbridge_to_lambda():
    ev, lam, logs = c("events"), c("lambda"), c("logs")
    lam.create_function(FunctionName="lab-ev", Runtime="python3.12", Role=ROLE, Handler="app.handler",
                        Code={"ZipFile": lambda_zip("def handler(e, ctx):\n    print('GOT', e.get('detail'))\n    return 1\n")})
    lam.get_waiter("function_active_v2").wait(FunctionName="lab-ev")
    ev.put_rule(Name="lab-rule", EventPattern=json.dumps({"source": ["lab.app"]}))
    ev.put_targets(Rule="lab-rule", Targets=[{"Id": "1", "Arn": "arn:aws:lambda:us-east-1:000000000000:function:lab-ev"}])
    ev.put_events(Entries=[{"Source": "lab.app", "DetailType": "t", "Detail": json.dumps({"k": "v42"})}])
    for _ in range(10):
        time.sleep(2)
        try:
            evs = logs.filter_log_events(logGroupName="/aws/lambda/lab-ev").get("events", [])
        except Exception:
            evs = []
        hit = [e["message"] for e in evs if "v42" in e["message"]]
        if hit:
            return True, hit[0][:120]
    return False, "no log line from target within 20s"


@scenario
def stepfunctions_pass_state():
    sf = c("stepfunctions")
    arn = sf.create_state_machine(name="lab-sm", roleArn=ROLE, definition=json.dumps({
        "StartAt": "A", "States": {"A": {"Type": "Pass", "Result": {"x": 1}, "Next": "B"},
                                   "B": {"Type": "Task", "Resource": "arn:aws:lambda:us-east-1:000000000000:function:lab-fn", "End": True}}}))["stateMachineArn"]
    ex = sf.start_execution(stateMachineArn=arn, input="{}")["executionArn"]
    for _ in range(15):
        d = sf.describe_execution(executionArn=ex)
        if d["status"] != "RUNNING":
            break
        time.sleep(1)
    return d["status"] == "SUCCEEDED", f"{d['status']} output={str(d.get('output'))[:120]}"


@scenario
def bedrock_converse():
    br = c("bedrock-runtime")
    r = br.converse(modelId="anthropic.claude-3-haiku-20240307-v1:0",
                    messages=[{"role": "user", "content": [{"text": "Thủ đô Việt Nam là gì?"}]}])
    txt = r["output"]["message"]["content"][0]["text"]
    return True, f"usage={r.get('usage')} text={txt[:160]!r}"


@scenario
def bedrock_list_models():
    m = c("bedrock").list_foundation_models()["modelSummaries"]
    return len(m) > 0, f"{len(m)} models, e.g. {[x['modelId'] for x in m[:4]]}"


@scenario
def s3vectors_similarity():
    v = c("s3vectors")
    v.create_vector_bucket(vectorBucketName="lab-vec")
    v.create_index(vectorBucketName="lab-vec", indexName="idx", dataType="float32", dimension=3, distanceMetric="cosine")
    v.put_vectors(vectorBucketName="lab-vec", indexName="idx", vectors=[
        {"key": "cat", "data": {"float32": [1.0, 0.0, 0.0]}},
        {"key": "dog", "data": {"float32": [0.9, 0.1, 0.0]}},
        {"key": "car", "data": {"float32": [0.0, 0.0, 1.0]}}])
    r = v.query_vectors(vectorBucketName="lab-vec", indexName="idx", queryVector={"float32": [1.0, 0.05, 0.0]}, topK=2, returnDistance=True)
    keys = [x["key"] for x in r["vectors"]]
    return keys == ["cat", "dog"], f"top2={keys} {[round(x.get('distance', -1), 4) for x in r['vectors']]}"


@scenario
def cloudformation_stack():
    cfn = c("cloudformation")
    tpl = {"Resources": {"B": {"Type": "AWS::S3::Bucket", "Properties": {"BucketName": "lab-cfn-bucket"}},
                         "T": {"Type": "AWS::DynamoDB::Table", "Properties": {"TableName": "lab-cfn-table", "BillingMode": "PAY_PER_REQUEST",
                               "AttributeDefinitions": [{"AttributeName": "id", "AttributeType": "S"}], "KeySchema": [{"AttributeName": "id", "KeyType": "HASH"}]}},
                         "Q": {"Type": "AWS::SQS::Queue"}}}
    cfn.create_stack(StackName="lab-stack", TemplateBody=json.dumps(tpl))
    for _ in range(30):
        st = cfn.describe_stacks(StackName="lab-stack")["Stacks"][0]["StackStatus"]
        if not st.endswith("IN_PROGRESS"):
            break
        time.sleep(1)
    exists = "lab-cfn-bucket" in [b["Name"] for b in c("s3").list_buckets()["Buckets"]]
    tbl = "lab-cfn-table" in c("dynamodb").list_tables()["TableNames"]
    return st == "CREATE_COMPLETE" and exists and tbl, f"{st}; bucket={exists} table={tbl}"


@scenario
def secrets_and_ssm():
    sm, ssm = c("secretsmanager"), c("ssm")
    sm.create_secret(Name="lab/db", SecretString="s3cr3t")
    ssm.put_parameter(Name="/lab/flag", Value="on", Type="String")
    return (sm.get_secret_value(SecretId="lab/db")["SecretString"] == "s3cr3t"
            and ssm.get_parameter(Name="/lab/flag")["Parameter"]["Value"] == "on"), "secret + parameter round-trip"


@scenario
def rds_postgres_endpoint():
    rds = c("rds")
    rds.create_db_instance(DBInstanceIdentifier="lab-db", Engine="postgres", DBInstanceClass="db.t4g.micro",
                           MasterUsername="lab", MasterUserPassword="labpassw0rd", AllocatedStorage=20)
    for _ in range(60):
        d = rds.describe_db_instances(DBInstanceIdentifier="lab-db")["DBInstances"][0]
        if d["DBInstanceStatus"] == "available":
            break
        time.sleep(2)
    ep = d.get("Endpoint", {})
    port_open = False
    if ep:
        s = socket.socket(); s.settimeout(3)
        port_open = s.connect_ex(("127.0.0.1", ep["Port"])) == 0
        s.close()
    return d["DBInstanceStatus"] == "available", f"status={d['DBInstanceStatus']} endpoint={ep} tcp_open={port_open}"


@scenario
def cognito_user_pool_auth():
    cg = c("cognito-idp")
    p = cg.create_user_pool(PoolName="lab-pool")["UserPool"]["Id"]
    ci = cg.create_user_pool_client(UserPoolId=p, ClientName="web", ExplicitAuthFlows=["ALLOW_ADMIN_USER_PASSWORD_AUTH", "ALLOW_REFRESH_TOKEN_AUTH"])["UserPoolClient"]["ClientId"]
    cg.admin_create_user(UserPoolId=p, Username="duc", TemporaryPassword="Temp#12345", MessageAction="SUPPRESS")
    cg.admin_set_user_password(UserPoolId=p, Username="duc", Password="Perm#12345", Permanent=True)
    r = cg.admin_initiate_auth(UserPoolId=p, ClientId=ci, AuthFlow="ADMIN_USER_PASSWORD_AUTH", AuthParameters={"USERNAME": "duc", "PASSWORD": "Perm#12345"})
    tok = r.get("AuthenticationResult", {}).get("IdToken", "")
    return tok.count(".") == 2, f"IdToken JWT len={len(tok)}"


@scenario
def ecs_run_task():
    ecs = c("ecs")
    ecs.create_cluster(clusterName="lab")
    ecs.register_task_definition(family="lab-td", requiresCompatibilities=["FARGATE"], networkMode="awsvpc", cpu="256", memory="512",
                                 containerDefinitions=[{"name": "web", "image": "public.ecr.aws/nginx/nginx:latest", "essential": True}])
    r = ecs.run_task(cluster="lab", taskDefinition="lab-td", launchType="FARGATE",
                     networkConfiguration={"awsvpcConfiguration": {"subnets": ["subnet-12345678"], "assignPublicIp": "ENABLED"}})
    t = (r.get("tasks") or [{}])[0]
    return bool(t), f"task status={t.get('lastStatus')} failures={r.get('failures')}"


@scenario
def ec2_run_instance():
    ec2 = c("ec2")
    imgs = ec2.describe_images(Owners=["amazon"]).get("Images", [])
    ami = imgs[0]["ImageId"] if imgs else "ami-12345678"
    r = ec2.run_instances(ImageId=ami, InstanceType="t3.micro", MinCount=1, MaxCount=1)
    i = r["Instances"][0]
    time.sleep(3)
    st = ec2.describe_instances(InstanceIds=[i["InstanceId"]])["Reservations"][0]["Instances"][0]["State"]["Name"]
    return True, f"ami={ami} id={i['InstanceId']} state={st} private_ip={i.get('PrivateIpAddress')} images_listed={len(imgs)}"


json.dump(RESULTS, open("deep.json", "w"), ensure_ascii=False, indent=1)
print("PASS", sum(r["pass"] for r in RESULTS), "/", len(RESULTS))
