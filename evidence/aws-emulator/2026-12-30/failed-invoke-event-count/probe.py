"""One SQS batch of ten, only b-3 fails: what do the event source mapping metrics show on the first attempt?

Run from 08-payment-webhook/ of vovanduc/aws-emulator-labs (commit in README.md), after ./deploy.sh on a fresh emulator:
  ../.venv/bin/python <this file>
"""
import datetime as dt
import json
import sys
import time

import boto3

sys.path.insert(0, ".")
import lab

lab.set_mode('fixed'); lab.set_mapping(False)
url=lab.queue_url(); lab.sqs.set_queue_attributes(QueueUrl=url,Attributes={'VisibilityTimeout':'300'})
mid=lab.mapping()['UUID']; lab.lam.update_event_source_mapping(UUID=mid,MetricsConfig={'Metrics':['EventCount']})
ids=[f'b-{i}' for i in range(10)]
res=lab.sqs.send_message_batch(QueueUrl=url,Entries=[{'Id':pid,'MessageBody':json.dumps({'paymentId':pid,'orderId':'o-404' if i==3 else ('o-4','o-5')[i%2],'amount':10000})} for i,pid in enumerate(ids)])
assert len(res['Successful'])==10 and not res.get('Failed')
start=dt.datetime.now(dt.timezone.utc); lab.set_mapping(True)
print('mapping', {k:lab.mapping().get(k) for k in ('BatchSize','MetricsConfig','FunctionResponseTypes')},flush=True)
seen=lab.wait('10 records',lambda: recs if all(recs:=[lab.runs(pid) for pid in ids]) else None,timeout=45)
assert all(len(rr)==1 and rr[0]['receiveCount']['N']=='1' for rr in seen),seen
groups={rr[0]['runId']['S'].split('#',1)[0] for rr in seen}
assert len(groups)==1,groups
assert {rr[0]['position']['N'] for rr in seen}=={str(i) for i in range(10)}
lab.wait('9 credits',lambda: lab.points('c-2','fixed')==9,timeout=15)
assert lab.entry('c-2','b-3','fixed') is None
print('invocations=1; records=10; every receiveCount=1; credits=9; b-3 not credited; visibility=300s',flush=True)
cw=boto3.client('cloudwatch'); names=('FailedInvokeEventCount','InvokedEventCount','PolledEventCount','DeletedEventCount')
for delay in (0, 30, 30):
    time.sleep(delay)
    for name in names:
        metrics=cw.list_metrics(Namespace='AWS/Lambda',MetricName=name)['Metrics']
        matching=[m['Dimensions'] for m in metrics if any(dim['Value']==mid for dim in m['Dimensions'])]
        dims=(matching or [[{'Name':'EventSourceMappingUUID','Value':mid}]])[0]
        points=cw.get_metric_statistics(Namespace='AWS/Lambda',MetricName=name,Dimensions=dims,StartTime=start-dt.timedelta(minutes=1),EndTime=dt.datetime.now(dt.timezone.utc)+dt.timedelta(minutes=1),Period=60,Statistics=['Sum'])['Datapoints']
        print(name,'dimension names',[dim['Name'] for dim in dims],'mapping time series',len(matching),'sums',[point['Sum'] for point in points],flush=True)
