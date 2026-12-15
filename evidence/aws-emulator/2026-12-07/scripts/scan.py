"""Probe every operation of every boto3 service against a running AWS Emulator.

Each operation is called once with an empty input and client-side parameter
validation off. The emulator answers 501 NotImplemented for operations it does
not implement and 404 UnknownService for services it does not know; any other
answer (success or a modelled error such as ValidationException) means the
operation has a handler. Output: one JSON line per operation.
"""
import json, os, sys, time, concurrent.futures as cf
import boto3, botocore
from botocore.config import Config
from botocore.exceptions import ClientError

OUT = sys.argv[1] if len(sys.argv) > 1 else "scan.jsonl"
cfg = Config(parameter_validation=False, retries={"max_attempts": 1, "mode": "standard"},
             connect_timeout=5, read_timeout=15, inject_host_prefix=False)
session = boto3.Session()
SKIP_STREAM = {"eventstream"}


def probe(svc, op_name, op_model):
    client = CLIENTS[svc]
    method = getattr(client, botocore.xform_name(op_name), None)
    rec = {"service": svc, "op": op_name}
    if method is None:
        rec["result"] = "no_client_method"; return rec
    out = op_model.output_shape
    if out is not None and any(getattr(m, "serialization", {}).get("eventstream") for m in out.members.values()):
        rec["result"] = "skipped_eventstream"; return rec
    t = time.time()
    try:
        method()
        rec.update(result="ok", http=200)
    except ClientError as e:
        meta = e.response.get("ResponseMetadata", {})
        code = e.response.get("Error", {}).get("Code", "")
        rec.update(http=meta.get("HTTPStatusCode"), code=code,
                   msg=(e.response.get("Error", {}).get("Message") or "")[:160])
        if rec["http"] == 501 or code == "NotImplemented":
            rec["result"] = "not_implemented"
        elif code == "UnknownService" or (rec["http"] == 404 and "UnknownService" in str(e)):
            rec["result"] = "unknown_service"
        else:
            rec["result"] = "handled_error"
    except Exception as e:  # transport, parsing, timeouts
        rec.update(result="transport_error", code=type(e).__name__, msg=str(e)[:160])
    rec["ms"] = int((time.time() - t) * 1000)
    return rec


services = session.get_available_services()
CLIENTS = {s: session.client(s, config=cfg) for s in services}
jobs = []
for s in services:
    sm = CLIENTS[s].meta.service_model
    for op in sm.operation_names:
        jobs.append((s, op, sm.operation_model(op)))
print(f"boto3 {boto3.__version__} botocore {botocore.__version__}: {len(services)} services, {len(jobs)} operations", flush=True)
done = 0
with open(OUT, "w") as f, cf.ThreadPoolExecutor(max_workers=int(os.environ.get("WORKERS", "16"))) as ex:
    for rec in ex.map(lambda j: probe(*j), jobs):
        f.write(json.dumps(rec) + "\n"); done += 1
        if done % 2000 == 0:
            print(done, flush=True)
print("done", done, flush=True)
