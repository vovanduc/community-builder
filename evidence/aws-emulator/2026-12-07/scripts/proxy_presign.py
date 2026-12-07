import os, ssl, urllib.request, boto3
from botocore.config import Config
os.environ["AWS_CA_BUNDLE"] = "/tmp/caddy-data/pki/authorities/local/root.crt"
creds = dict(l.split("=",1) for l in open(os.path.expanduser("~/.aws/emulator/9297/emulator_credentials")).read().replace(" ","").splitlines() if "=" in l)
s = boto3.Session(aws_access_key_id=creds["aws_access_key_id"], aws_secret_access_key=creds["aws_secret_access_key"])
ctx = ssl.create_default_context(cafile=os.environ["AWS_CA_BUNDLE"])
for ep in ("https://emu.lab.test:8443",):
    s3 = s.client("s3", endpoint_url=ep, region_name="us-east-1", config=Config(s3={"addressing_style": "path"}, signature_version="s3v4"))
    url = s3.generate_presigned_url("get_object", Params={"Bucket": "lab-bucket", "Key": "via-proxy.txt"})
    print(url[:90])
    try: print("OK", urllib.request.urlopen(url, context=ctx).read())
    except urllib.error.HTTPError as e: print(e.code, e.read()[:300])
a = s.client("apigatewayv2", endpoint_url="https://emu.lab.test:8443", region_name="us-east-1")
print("ApiEndpoint:", a.create_api(Name="proxy-api", ProtocolType="HTTP", Target="arn:aws:lambda:us-east-1:000000000000:function:lab-fn")["ApiEndpoint"])
print("FunctionUrl:", s.client("lambda", endpoint_url="https://emu.lab.test:8443", region_name="us-east-1").get_function_url_config(FunctionName="lab-fn")["FunctionUrl"])
