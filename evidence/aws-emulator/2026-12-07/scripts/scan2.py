"""Second pass: re-probe operations whose first pass failed client-side
(missing URI members) with dummy values for every required member."""
import json, sys, datetime, concurrent.futures as cf
import boto3, botocore
from botocore.config import Config
from botocore.exceptions import ClientError

cfg = Config(parameter_validation=False, retries={"max_attempts": 1, "mode": "standard"},
             connect_timeout=5, read_timeout=15, inject_host_prefix=False)
session = boto3.Session()
clients = {}


def dummy(shape, depth=0):
    t = shape.type_name
    if t == "structure":
        if depth > 4:
            return {}
        return {n: dummy(shape.members[n], depth + 1) for n in shape.required_members}
    if t == "string":
        return shape.enum[0] if shape.enum else "emuprobe1"
    if t in ("integer", "long"):
        return 1
    if t in ("float", "double"):
        return 1.0
    if t == "boolean":
        return False
    if t == "timestamp":
        return datetime.datetime(2026, 1, 1)
    if t == "blob":
        return b"x"
    if t == "list":
        return []
    if t == "map":
        return {}
    return "emuprobe1"


def probe(rec):
    svc, op = rec["service"], rec["op"]
    c = clients.setdefault(svc, session.client(svc, config=cfg))
    om = c.meta.service_model.operation_model(op)
    params = dummy(om.input_shape) if om.input_shape is not None else {}
    out = {"service": svc, "op": op, "pass": 2}
    try:
        getattr(c, botocore.xform_name(op))(**params)
        out.update(result="ok", http=200)
    except ClientError as e:
        meta = e.response.get("ResponseMetadata", {})
        code = e.response.get("Error", {}).get("Code", "")
        out.update(http=meta.get("HTTPStatusCode"), code=code,
                   msg=(e.response.get("Error", {}).get("Message") or "")[:160])
        out["result"] = "not_implemented" if (out["http"] == 501 or code == "NotImplemented") else "handled_error"
    except Exception as e:
        out.update(result="transport_error", code=type(e).__name__, msg=str(e)[:160])
    return out


todo = [json.loads(l) for l in open(sys.argv[1])]
todo = [r for r in todo if r["result"] == "transport_error"]
print("re-probing", len(todo), flush=True)
with open(sys.argv[2], "w") as f, cf.ThreadPoolExecutor(16) as ex:
    for r in ex.map(probe, todo):
        f.write(json.dumps(r) + "\n")
print("done", flush=True)
