"""Throwaway probe for nexus-lab ideas: S3 Object Lock, Kinesis->Lambda ESM, SFN task token, MediaConvert, DDB idempotency."""
import json, time, io, zipfile, boto3
c = boto3.client
s3, iam, lam, sqs, sfn, ddb, kin = c("s3"), c("iam"), c("lambda"), c("sqs"), c("stepfunctions"), c("dynamodb"), c("kinesis")
R = {}
def check(name):
    def deco(fn):
        try: R[name] = ("OK", fn())
        except Exception as e: R[name] = ("ERR", f"{type(e).__name__}: {e}"[:400])
        print(name, R[name], flush=True)
    return deco
def role(name, principal):
    arn = iam.create_role(RoleName=name, AssumeRolePolicyDocument=json.dumps({"Version": "2012-10-17", "Statement": [
        {"Effect": "Allow", "Principal": {"Service": principal}, "Action": "sts:AssumeRole"}]}))["Role"]["Arn"]
    iam.put_role_policy(RoleName=name, PolicyName="p", PolicyDocument=json.dumps({"Version": "2012-10-17", "Statement": [
        {"Effect": "Allow", "Action": "*", "Resource": "*"}]}))
    return arn

@check("s3.object-lock.compliance")
def _():
    s3.create_bucket(Bucket="evidence", ObjectLockEnabledForBucket=True)
    v = s3.put_object(Bucket="evidence", Key="CAM-07-CLIP-128.mp4", Body=b"clip", ObjectLockMode="COMPLIANCE",
                      ObjectLockRetainUntilDate=time.time() + 3600)["VersionId"]
    out = {"retention": s3.get_object_retention(Bucket="evidence", Key="CAM-07-CLIP-128.mp4")["Retention"]["Mode"]}
    try:
        s3.delete_object(Bucket="evidence", Key="CAM-07-CLIP-128.mp4", VersionId=v); out["delete_version"] = "ALLOWED (bad)"
    except Exception as e: out["delete_version"] = f"{type(e).__name__}: {e}"[:200]
    try:
        s3.put_object_retention(Bucket="evidence", Key="CAM-07-CLIP-128.mp4", VersionId=v,
                                Retention={"Mode": "COMPLIANCE", "RetainUntilDate": time.time() + 10}); out["shorten"] = "ALLOWED (bad)"
    except Exception as e: out["shorten"] = f"{type(e).__name__}: {e}"[:200]
    return out

@check("ddb.idempotent-put")
def _():
    ddb.create_table(TableName="events", BillingMode="PAY_PER_REQUEST", KeySchema=[{"AttributeName": "event_id", "KeyType": "HASH"}],
                     AttributeDefinitions=[{"AttributeName": "event_id", "AttributeType": "S"}])
    item = {"event_id": {"S": "EVT-000128"}, "duration_seconds": {"N": "3600"}}
    ddb.put_item(TableName="events", Item=item, ConditionExpression="attribute_not_exists(event_id)")
    try: ddb.put_item(TableName="events", Item=item, ConditionExpression="attribute_not_exists(event_id)"); return "second put ALLOWED (bad)"
    except Exception as e: return f"second put: {type(e).__name__}"

@check("kinesis->lambda ESM")
def _():
    code = ("import json,base64,boto3\n"
            "def handler(e,c):\n"
            "  d=boto3.client('dynamodb')\n"
            "  for r in e['Records']:\n"
            "    x=json.loads(base64.b64decode(r['kinesis']['data']))\n"
            "    d.put_item(TableName='events',Item={'event_id':{'S':x['id']}})\n"
            "  return len(e['Records'])\n")
    buf = io.BytesIO(); z = zipfile.ZipFile(buf, "w"); z.writestr("app.py", code); z.close()
    lam.create_function(FunctionName="dwell", Runtime="python3.12", Handler="app.handler", Code={"ZipFile": buf.getvalue()},
                        Role=role("lam", "lambda.amazonaws.com"), Timeout=30)
    kin.create_stream(StreamName="detections", ShardCount=1); time.sleep(2)
    sarn = kin.describe_stream(StreamName="detections")["StreamDescription"]["StreamARN"]
    lam.create_event_source_mapping(FunctionName="dwell", EventSourceArn=sarn, StartingPosition="TRIM_HORIZON", BatchSize=10)
    time.sleep(3)
    for i in range(3): kin.put_record(StreamName="detections", Data=json.dumps({"id": f"DET-{i}"}).encode(), PartitionKey="cam7")
    end = time.time() + 30
    while time.time() < end:
        n = [i["event_id"]["S"] for i in ddb.scan(TableName="events")["Items"] if i["event_id"]["S"].startswith("DET")]
        if len(n) == 3: return n
        time.sleep(2)
    return f"after 30s: {n}"

@check("sfn.waitForTaskToken (human review)")
def _():
    q = sqs.create_queue(QueueName="review")["QueueUrl"]
    defn = {"StartAt": "AskHuman", "States": {"AskHuman": {"Type": "Task", "Resource": "arn:aws:states:::sqs:sendMessage.waitForTaskToken",
            "Parameters": {"QueueUrl": q, "MessageBody": {"event_id.$": "$.event_id", "token.$": "$$.Task.Token"}}, "End": True}}}
    sm = sfn.create_state_machine(name="review", definition=json.dumps(defn), roleArn=role("sfn", "states.amazonaws.com"))["stateMachineArn"]
    ex = sfn.start_execution(stateMachineArn=sm, input=json.dumps({"event_id": "EVT-000128"}))["executionArn"]
    body = None
    for _ in range(10):
        m = sqs.receive_message(QueueUrl=q, WaitTimeSeconds=1).get("Messages")
        if m: body = json.loads(m[0]["Body"]); break
    st1 = sfn.describe_execution(executionArn=ex)["status"]
    sfn.send_task_success(taskToken=body["token"], output=json.dumps({"verification_status": "CONFIRMED"}))
    time.sleep(2)
    d = sfn.describe_execution(executionArn=ex)
    return {"while_waiting": st1, "after": d["status"], "output": d.get("output")}

@check("mediaconvert.job->s3 output")
def _():
    import subprocess
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc=duration=6:size=320x240:rate=25",
                    "-pix_fmt", "yuv420p", "/tmp/spike-labs/in.mp4"], check=True)
    s3.create_bucket(Bucket="footage"); s3.upload_file("/tmp/spike-labs/in.mp4", "footage", "raw/match.mp4")
    mc = c("mediaconvert")
    job = mc.create_job(Role=role("mc", "mediaconvert.amazonaws.com"), Settings={
        "Inputs": [{"FileInput": "s3://footage/raw/match.mp4", "InputClippings": [{"StartTimecode": "00:00:01:00", "EndTimecode": "00:00:03:00"}]}],
        "OutputGroups": [{"OutputGroupSettings": {"Type": "FILE_GROUP_SETTINGS", "FileGroupSettings": {"Destination": "s3://footage/highlights/"}},
                          "Outputs": [{"ContainerSettings": {"Container": "MP4"}, "VideoDescription": {"CodecSettings": {"Codec": "H_264",
                              "H264Settings": {"RateControlMode": "QVBR", "MaxBitrate": 1000000}}}}]}]})["Job"]["Id"]
    for _ in range(20):
        st = mc.get_job(Id=job)["Job"]["Status"]
        if st in ("COMPLETE", "ERROR", "CANCELED"): break
        time.sleep(2)
    objs = [(o["Key"], o["Size"]) for o in s3.list_objects_v2(Bucket="footage", Prefix="highlights/").get("Contents", [])]
    return {"status": st, "outputs": objs}

json.dump(R, open("spike3-result.json", "w"), indent=1, default=str)
