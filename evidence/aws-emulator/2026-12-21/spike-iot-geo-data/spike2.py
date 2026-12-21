import json, time, boto3
c=boto3.client
ddb=c("dynamodb"); print("ddb items now:", ddb.scan(TableName="telemetry")["Count"])
fh=c("firehose")
for _ in range(20):
    st=fh.describe_delivery_stream(DeliveryStreamName="imu")["DeliveryStreamDescription"]["DeliveryStreamStatus"]
    if st=="ACTIVE": break
    time.sleep(2)
print("firehose", st)
for i in range(50): fh.put_record(DeliveryStreamName="imu", Record={"Data": (json.dumps({"t": i, "pitch": i*0.7})+"\n").encode()})
t0=time.time()
while time.time()-t0<80:
    objs=c("s3").list_objects_v2(Bucket="lake",Prefix="imu/").get("Contents",[])
    if objs: print("s3 after %.0fs"%(time.time()-t0),[o["Key"] for o in objs]); break
    time.sleep(5)
else: print("no s3 objects in 80s")
r=c("rekognition").detect_labels(Image={"Bytes":open("img.jpg","rb").read()},MaxLabels=5)
print("rek", [(l["Name"],round(l["Confidence"])) for l in r["Labels"]])
