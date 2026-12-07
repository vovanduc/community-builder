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


