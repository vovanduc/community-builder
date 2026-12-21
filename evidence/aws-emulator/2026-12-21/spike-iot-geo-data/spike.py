"""Throwaway feasibility probe: IoT Core, Location geofences, Kinesis/Firehose/Athena, Timestream."""
import json, time, traceback, boto3

c = lambda s: boto3.client(s)
iot, data, jobs, sqs, s3, iam = c("iot"), c("iot-data"), c("iot-jobs-data"), c("sqs"), c("s3"), c("iam")
R = {}

def check(name):
    def deco(fn):
        try:
            R[name] = ("OK", fn())
        except Exception as e:
            R[name] = ("ERR", f"{type(e).__name__}: {e}"[:400])
        print(name, R[name], flush=True)
    return deco

def role(name, principal, actions="*"):
    arn = iam.create_role(RoleName=name, AssumeRolePolicyDocument=json.dumps({"Version": "2012-10-17", "Statement": [
        {"Effect": "Allow", "Principal": {"Service": principal}, "Action": "sts:AssumeRole"}]}))["Role"]["Arn"]
    iam.put_role_policy(RoleName=name, PolicyName="p", PolicyDocument=json.dumps({"Version": "2012-10-17", "Statement": [
        {"Effect": "Allow", "Action": actions, "Resource": "*"}]}))
    return arn

def queue(name, src_service=None):
    url = sqs.create_queue(QueueName=name)["QueueUrl"]
    arn = sqs.get_queue_attributes(QueueUrl=url, AttributeNames=["QueueArn"])["Attributes"]["QueueArn"]
    if src_service:
        sqs.set_queue_attributes(QueueUrl=url, Attributes={"Policy": json.dumps({"Version": "2012-10-17", "Statement": [
            {"Effect": "Allow", "Principal": {"Service": src_service}, "Action": "sqs:SendMessage", "Resource": arn}]})})
    return url, arn

def drain(url, wait=5):
    out, end = [], time.time() + wait
    while time.time() < end:
        for m in sqs.receive_message(QueueUrl=url, MaxNumberOfMessages=10, WaitTimeSeconds=1).get("Messages", []):
            out.append(m["Body"]); sqs.delete_message(QueueUrl=url, ReceiptHandle=m["ReceiptHandle"])
    return out

# ---------- IoT Core ----------
thing_arn = iot.create_thing(thingName="duck-01")["thingArn"]
iot.create_thing(thingName="duck-02")

@check("iot.endpoint")
def _(): return iot.describe_endpoint(endpointType="iot:Data-ATS")["endpointAddress"]

q_url, q_arn = queue("alerts")
iot_role = role("iot-rule", "iot.amazonaws.com")
ddb = c("dynamodb")
ddb.create_table(TableName="telemetry", BillingMode="PAY_PER_REQUEST",
                 KeySchema=[{"AttributeName": "drone", "KeyType": "HASH"}, {"AttributeName": "ts", "KeyType": "RANGE"}],
                 AttributeDefinitions=[{"AttributeName": "drone", "AttributeType": "S"}, {"AttributeName": "ts", "AttributeType": "N"}])

@check("iot.rule.create")
def _():
    iot.create_topic_rule(ruleName="altitude", topicRulePayload={
        "sql": "SELECT *, topic(2) AS drone FROM 'drone/+/telemetry' WHERE alt > 120", "awsIotSqlVersion": "2016-03-23",
        "actions": [{"sqs": {"queueUrl": q_url, "roleArn": iot_role, "useBase64": False}}]})
    iot.create_topic_rule(ruleName="all", topicRulePayload={
        "sql": "SELECT *, topic(2) AS drone FROM 'drone/+/telemetry'", "awsIotSqlVersion": "2016-03-23",
        "actions": [{"dynamoDBv2": {"roleArn": iot_role, "putItem": {"tableName": "telemetry"}}}]})
    return "created"

@check("iot.publish->rule(sqs filter, ddb all)")
def _():
    for ts, alt in [(1, 80), (2, 130), (3, 150)]:
        data.publish(topic="drone/d1/telemetry", qos=1, payload=json.dumps({"ts": ts, "alt": alt, "lat": 10.8, "lon": 106.6}))
    msgs = drain(q_url, 6)
    items = ddb.scan(TableName="telemetry")["Items"]
    return {"sqs_msgs": msgs, "ddb_items": len(items)}

@check("iot.shadow.delta")
def _():
    data.update_thing_shadow(thingName="duck-01", payload=json.dumps({"state": {"reported": {"policy": "walk-v1"}}}))
    data.update_thing_shadow(thingName="duck-01", payload=json.dumps({"state": {"desired": {"policy": "walk-v2"}}}))
    return json.loads(data.get_thing_shadow(thingName="duck-01")["payload"].read())

@check("iot.shadow.named")
def _():
    data.update_thing_shadow(thingName="duck-01", shadowName="battery", payload=json.dumps({"state": {"reported": {"pct": 42}}}))
    return data.list_named_shadows_for_thing(thingName="duck-01")["results"]

@check("iot.shadow-topic->rule")
def _():
    u, a = queue("shadowq")
    iot.create_topic_rule(ruleName="shadowdelta", topicRulePayload={
        "sql": "SELECT * FROM '$aws/things/+/shadow/update/delta'", "awsIotSqlVersion": "2016-03-23",
        "actions": [{"sqs": {"queueUrl": u, "roleArn": iot_role, "useBase64": False}}]})
    data.update_thing_shadow(thingName="duck-02", payload=json.dumps({"state": {"desired": {"policy": "walk-v2"}}}))
    return drain(u, 5)

@check("iot.jobs.flow")
def _():
    s3.create_bucket(Bucket="policies")
    s3.put_object(Bucket="policies", Key="walk-v2.onnx", Body=b"fake-onnx")
    t2 = iot.describe_thing(thingName="duck-02")["thingArn"]
    iot.create_job(jobId="rollout-v2", targets=[thing_arn, t2], document=json.dumps({"policy": "walk-v2", "url": "s3://policies/walk-v2.onnx"}),
                   abortConfig={"criteriaList": [{"failureType": "FAILED", "action": "CANCEL", "thresholdPercentage": 50, "minNumberOfExecutedThings": 1}]})
    out = {}
    out["pending"] = jobs.get_pending_job_executions(thingName="duck-01")
    s = jobs.start_next_pending_job_execution(thingName="duck-01")
    out["start"] = s.get("execution", {}).get("status")
    out["doc"] = s.get("execution", {}).get("jobDocument")
    jobs.update_job_execution(thingName="duck-01", jobId="rollout-v2", status="FAILED", statusDetails={"reason": "fell over"})
    time.sleep(3)
    out["job"] = iot.describe_job(jobId="rollout-v2")["job"].get("status")
    out["exec2"] = iot.describe_job_execution(jobId="rollout-v2", thingName="duck-02")["execution"]["status"]
    return json.loads(json.dumps(out, default=str))

@check("iot.presign-artifact(jobs placeholder)")
def _():
    iot.create_job(jobId="rollout-v3", targets=[thing_arn],
                   document=json.dumps({"url": "${aws:iot:s3-presigned-url:https://s3.amazonaws.com/policies/walk-v2.onnx}"}),
                   presignedUrlConfig={"roleArn": role("iot-presign", "iot.amazonaws.com"), "expiresInSec": 300})
    return jobs.describe_job_execution(thingName="duck-01", jobId="rollout-v3", includeJobDocument=True)["execution"].get("jobDocument")

# ---------- Location ----------
geo, ev = c("location"), c("events")
@check("geo.geofence+eventbridge")
def _():
    geo.create_geofence_collection(CollectionName="nofly")
    # rough box around Tan Son Nhat airport
    poly = [[106.640, 10.800], [106.680, 10.800], [106.680, 10.830], [106.640, 10.830], [106.640, 10.800]]
    geo.put_geofence(CollectionName="nofly", GeofenceId="SGN", Geometry={"Polygon": [poly]})
    u, a = queue("geoq", "events.amazonaws.com")
    ev.put_rule(Name="geo", EventPattern=json.dumps({"source": ["aws.geo"]}))
    ev.put_targets(Rule="geo", Targets=[{"Id": "q", "Arn": a}])
    now = time.time()
    r1 = geo.batch_evaluate_geofences(CollectionName="nofly", DevicePositionUpdates=[
        {"DeviceId": "d1", "Position": [106.60, 10.78], "SampleTime": now}])
    r2 = geo.batch_evaluate_geofences(CollectionName="nofly", DevicePositionUpdates=[
        {"DeviceId": "d1", "Position": [106.66, 10.815], "SampleTime": now + 5}])
    return {"errors": [r1["Errors"], r2["Errors"]], "events": drain(u, 6)}

@check("geo.tracker+consumer")
def _():
    geo.create_tracker(TrackerName="fleet")
    arn = geo.describe_geofence_collection(CollectionName="nofly")["CollectionArn"]
    geo.associate_tracker_consumer(TrackerName="fleet", ConsumerArn=arn)
    u, a = queue("trackq", "events.amazonaws.com")
    ev.put_rule(Name="geo2", EventPattern=json.dumps({"source": ["aws.geo"], "detail-type": ["Location Geofence Event"]}))
    ev.put_targets(Rule="geo2", Targets=[{"Id": "q", "Arn": a}])
    now = time.time()
    geo.batch_update_device_position(TrackerName="fleet", Updates=[{"DeviceId": "d9", "Position": [106.60, 10.78], "SampleTime": now}])
    time.sleep(1)
    geo.batch_update_device_position(TrackerName="fleet", Updates=[{"DeviceId": "d9", "Position": [106.66, 10.815], "SampleTime": now + 40}])
    hist = geo.get_device_position_history(TrackerName="fleet", DeviceId="d9")["DevicePositions"]
    return {"history": len(hist), "events": drain(u, 6)}

@check("georoutes.calculate")
def _():
    r = c("geo-routes").calculate_routes(Origin=[106.70, 10.77], Destination=[106.66, 10.80], TravelMode="Car")
    return {k: (str(v)[:200]) for k, v in r.items() if k != "ResponseMetadata"}

# ---------- Kinesis / Firehose / Athena ----------
@check("firehose->s3")
def _():
    s3.create_bucket(Bucket="lake")
    fh = c("firehose")
    fh.create_delivery_stream(DeliveryStreamName="imu", DeliveryStreamType="DirectPut", ExtendedS3DestinationConfiguration={
        "RoleARN": role("fh", "firehose.amazonaws.com"), "BucketARN": "arn:aws:s3:::lake", "Prefix": "imu/",
        "BufferingHints": {"IntervalInSeconds": 60, "SizeInMBs": 1}})
    for i in range(50):
        fh.put_record(DeliveryStreamName="imu", Record={"Data": (json.dumps({"t": i, "pitch": i * 0.1}) + "\n").encode()})
    end = time.time() + 75
    while time.time() < end:
        objs = s3.list_objects_v2(Bucket="lake", Prefix="imu/").get("Contents", [])
        if objs: return [o["Key"] for o in objs]
        time.sleep(5)
    return "no objects after 75s"

@check("kinesis.put/get")
def _():
    k = c("kinesis"); k.create_stream(StreamName="tele", ShardCount=1); time.sleep(1)
    k.put_record(StreamName="tele", Data=b'{"x":1}', PartitionKey="d1")
    sh = k.list_shards(StreamName="tele")["Shards"][0]["ShardId"]
    it = k.get_shard_iterator(StreamName="tele", ShardId=sh, ShardIteratorType="TRIM_HORIZON")["ShardIterator"]
    return [r["Data"] for r in k.get_records(ShardIterator=it)["Records"]]

@check("athena.sql-over-s3")
def _():
    s3.put_object(Bucket="lake", Key="raw/imu.json", Body=b'{"t":1,"pitch":0.5}\n{"t":2,"pitch":9.5}\n{"t":3,"pitch":31.0}\n')
    s3.create_bucket(Bucket="athena-out")
    a = c("athena")
    def run(q):
        qid = a.start_query_execution(QueryString=q, ResultConfiguration={"OutputLocation": "s3://athena-out/"})["QueryExecutionId"]
        for _ in range(30):
            st = a.get_query_execution(QueryExecutionId=qid)["QueryExecution"]["Status"]
            if st["State"] in ("SUCCEEDED", "FAILED", "CANCELLED"): break
            time.sleep(1)
        if st["State"] != "SUCCEEDED": return st
        return [[d.get("VarCharValue") for d in r["Data"]] for r in a.get_query_results(QueryExecutionId=qid)["ResultSet"]["Rows"]]
    run("CREATE DATABASE robo")
    run("CREATE EXTERNAL TABLE robo.imu (t int, pitch double) ROW FORMAT SERDE 'org.openx.data.jsonserde.JsonSerDe' LOCATION 's3://lake/raw/'")
    return run("SELECT t, pitch FROM robo.imu WHERE pitch > 30")

@check("timestream.write/query")
def _():
    w, q = c("timestream-write"), c("timestream-query")
    w.create_database(DatabaseName="robo"); w.create_table(DatabaseName="robo", TableName="imu")
    now = str(int(time.time() * 1000))
    w.write_records(DatabaseName="robo", TableName="imu", Records=[
        {"Dimensions": [{"Name": "robot", "Value": "ballbot"}], "MeasureName": "pitch", "MeasureValue": "12.5", "MeasureValueType": "DOUBLE", "Time": now}])
    return q.query(QueryString='SELECT robot, measure_value::double FROM "robo"."imu"')["Rows"]

@check("rekognition.detect_labels")
def _():
    r = c("rekognition").detect_labels(Image={"Bytes": open("/System/Library/Desktop Pictures/.thumbnails/Sonoma.heic", "rb").read()[:100000] if False else b"\xff\xd8\xff" + b"0" * 1000})
    return str(r.get("Labels"))[:300]

json.dump(R, open("spike-result.json", "w"), indent=1, default=str)
