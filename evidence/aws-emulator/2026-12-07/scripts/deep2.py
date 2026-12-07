"""Re-run the failed scenarios with the permissions AWS itself requires."""
import json, time
from deep_lib import c, http, scenario, lambda_zip, ROLE, RESULTS

lam = c("lambda")
FN = "arn:aws:lambda:us-east-1:000000000000:function:lab-fn"


@scenario
def lambda_function_url_with_policy():
    lam.add_permission(FunctionName="lab-fn", StatementId="url", Action="lambda:InvokeFunctionUrl",
                       Principal="*", FunctionUrlAuthType="NONE")
    lam.add_permission(FunctionName="lab-fn", StatementId="url2", Action="lambda:InvokeFunction",
                       Principal="*")
    u = lam.get_function_url_config(FunctionName="lab-fn")["FunctionUrl"]
    st, body = http(u + "?q=1")
    return st == 200, f"{u} -> {st} {body[:120]!r}"


@scenario
def apigw_http_api_with_permission():
    a = c("apigatewayv2")
    api = [x for x in a.get_apis()["Items"] if x["Name"] == "lab-api"][0]
    lam.add_permission(FunctionName="lab-fn", StatementId="apigw", Action="lambda:InvokeFunction",
                       Principal="apigateway.amazonaws.com",
                       SourceArn=f"arn:aws:execute-api:us-east-1:000000000000:{api['ApiId']}/*")
    st, body = http(api["ApiEndpoint"] + "/hello?q=2")
    return st == 200, f"{api['ApiEndpoint']} -> {st} {body[:120]!r}"


@scenario
def sns_sqs_with_queue_policy():
    sqs, sns = c("sqs"), c("sns")
    q = sqs.get_queue_url(QueueName="lab-q")["QueueUrl"]
    qa = sqs.get_queue_attributes(QueueUrl=q, AttributeNames=["QueueArn"])["Attributes"]["QueueArn"]
    t = sns.create_topic(Name="lab-topic")["TopicArn"]
    sqs.set_queue_attributes(QueueUrl=q, Attributes={"Policy": json.dumps({"Version": "2012-10-17", "Statement": [{
        "Effect": "Allow", "Principal": {"Service": "sns.amazonaws.com"}, "Action": "sqs:SendMessage", "Resource": qa,
        "Condition": {"ArnEquals": {"aws:SourceArn": t}}}]})})
    sns.publish(TopicArn=t, Message="hello-fanout-2")
    m = sqs.receive_message(QueueUrl=q, WaitTimeSeconds=5).get("Messages", [])
    return bool(m) and "hello-fanout" in m[0]["Body"], m[0]["Body"][:120] if m else "no message"


@scenario
def eventbridge_with_permission():
    ev, logs = c("events"), c("logs")
    lam.add_permission(FunctionName="lab-ev", StatementId="ev", Action="lambda:InvokeFunction",
                       Principal="events.amazonaws.com", SourceArn="arn:aws:events:us-east-1:000000000000:rule/lab-rule")
    ev.put_events(Entries=[{"Source": "lab.app", "DetailType": "t", "Detail": json.dumps({"k": "v43"})}])
    for _ in range(10):
        time.sleep(2)
        try:
            evs = logs.filter_log_events(logGroupName="/aws/lambda/lab-ev").get("events", [])
        except Exception as e:
            evs = []
        hit = [e["message"] for e in evs if "v43" in e["message"]]
        if hit:
            return True, hit[0][:120]
    return False, "no log line from target within 20s"


@scenario
def stepfunctions_failure_cause():
    sf = c("stepfunctions")
    arn = [m for m in sf.list_state_machines()["stateMachines"] if m["name"] == "lab-sm"][0]["stateMachineArn"]
    ex = sf.list_executions(stateMachineArn=arn)["executions"][0]["executionArn"]
    h = sf.get_execution_history(executionArn=ex)["events"]
    fails = [e for e in h if "Failed" in e["type"]]
    detail = json.dumps(fails[-1], default=str)[:300] if fails else "no failed event"
    return False, detail


@scenario
def stepfunctions_pass_only():
    sf = c("stepfunctions")
    arn = sf.create_state_machine(name="lab-sm-pass", roleArn=ROLE, definition=json.dumps({
        "StartAt": "A", "States": {"A": {"Type": "Pass", "Result": {"x": 1}, "Next": "W"},
                                   "W": {"Type": "Wait", "Seconds": 1, "Next": "C"},
                                   "C": {"Type": "Choice", "Choices": [{"Variable": "$.x", "NumericEquals": 1, "Next": "Done"}], "Default": "Done"},
                                   "Done": {"Type": "Succeed"}}}))["stateMachineArn"]
    ex = sf.start_execution(stateMachineArn=arn, input="{}")["executionArn"]
    for _ in range(15):
        d = sf.describe_execution(executionArn=ex)
        if d["status"] != "RUNNING":
            break
        time.sleep(1)
    return d["status"] == "SUCCEEDED", f"{d['status']} output={d.get('output')}"


@scenario
def ecs_run_task_default_vpc():
    ec2, ecs = c("ec2"), c("ecs")
    subnets = ec2.describe_subnets()["Subnets"]
    sn = subnets[0]["SubnetId"] if subnets else None
    if not sn:
        vpc = ec2.create_vpc(CidrBlock="10.0.0.0/16")["Vpc"]["VpcId"]
        sn = ec2.create_subnet(VpcId=vpc, CidrBlock="10.0.1.0/24")["Subnet"]["SubnetId"]
    r = ecs.run_task(cluster="lab", taskDefinition="lab-td", launchType="FARGATE",
                     networkConfiguration={"awsvpcConfiguration": {"subnets": [sn], "assignPublicIp": "ENABLED"}})
    t = (r.get("tasks") or [{}])[0]
    time.sleep(5)
    if t:
        t = ecs.describe_tasks(cluster="lab", tasks=[t["taskArn"]])["tasks"][0]
    return bool(t), f"subnet={sn} lastStatus={t.get('lastStatus')} stopped={t.get('stoppedReason')} failures={r.get('failures')}"


@scenario
def cloudfront_public_object():
    s3, cf = c("s3"), c("cloudfront")
    s3.delete_public_access_block(Bucket="lab-bucket")
    s3.put_bucket_policy(Bucket="lab-bucket", Policy=json.dumps({"Version": "2012-10-17", "Statement": [{
        "Effect": "Allow", "Principal": "*", "Action": "s3:GetObject", "Resource": "arn:aws:s3:::lab-bucket/*"}]}))
    d = cf.list_distributions()["DistributionList"]["Items"][0]
    st, body = http(f"https://{d['DomainName']}/hello.txt")
    st2, body2 = http("https://127.0.0.1:9297/lab-bucket/index.html", headers={"Host": "lab-bucket.s3-website-us-east-1.amazonaws.com"})
    return st == 200, f"cloudfront https://{d['DomainName']}/hello.txt -> {st} {body[:60]!r}; website-host -> {st2} {body2[:40]!r}"


json.dump(RESULTS, open("deep2.json", "w"), ensure_ascii=False, indent=1)
print("PASS", sum(r["pass"] for r in RESULTS), "/", len(RESULTS))
