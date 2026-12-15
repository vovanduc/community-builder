import json, time
from deep_lib import c
iam, lam, logs, ev = c("iam"), c("lambda"), c("logs"), c("events")
iam.attach_role_policy(RoleName="lab-role", PolicyArn="arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole")
ev.put_events(Entries=[{"Source": "lab.app", "DetailType": "t", "Detail": json.dumps({"k": "v45"})}])
for i in range(10):
    time.sleep(2)
    gs = [g["logGroupName"] for g in logs.describe_log_groups()["logGroups"]]
    if "/aws/lambda/lab-ev" in gs:
        msgs = [e["message"].strip() for e in logs.filter_log_events(logGroupName="/aws/lambda/lab-ev")["events"]]
        hit = [m for m in msgs if "v45" in m]
        if hit: print("PASS eventbridge->lambda via logs after", 2*(i+1), "s:", hit[0][:100]); break
else:
    print("FAIL groups:", gs)
