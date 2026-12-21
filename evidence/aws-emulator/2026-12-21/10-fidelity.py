#!/usr/bin/env python3
"""Fidelity numbers from the scores.json.gz asset of an aws/aws-emulator release.
Usage: python3 10-fidelity.py [TAG]   (default v1.0.1344)
Overall rate counts each fidelity test (unit) once. Per-service rate counts a unit
once for every service it lists, so rows do not add up to the overall total.
Rate = pass / (pass + fail). Skipped units (runner tool missing) are listed apart.
"""
import collections, gzip, hashlib, json, sys, urllib.request

tag = sys.argv[1] if len(sys.argv) > 1 else "v1.0.1344"
url = f"https://github.com/aws/aws-emulator/releases/download/{tag}/scores.json.gz"
raw = urllib.request.urlopen(url).read()
print(f"asset      {url}")
print(f"gzip size  {len(raw)} bytes   sha256 {hashlib.sha256(raw).hexdigest()}")
d = json.loads(gzip.decompress(raw))
print(f"commit     {d['commit']}   scoredAt {d['scoredAt']}   schemaVersion {d['schemaVersion']}")
units = d["units"]
c = collections.Counter(u["outcome"] for u in units)
p, f, s = c["pass"], c["fail"], c["skipped"]
print(f"\nOVERALL    units {len(units)}  pass {p}  fail {f}  skipped {s}")
print(f"           pass rate (pass / (pass+fail))        {100*p/(p+f):.1f}%  ({p} of {p+f})")
print(f"           pass rate (pass / all incl. skipped)  {100*p/len(units):.1f}%")

# Smithy namespace -> name used in the articles
wanted = {
    "lambda": "lambda", "apigatewayv2": "apigatewayv2", "dynamodb": "dynamodb",
    "eventbridge": "events (eventbridge)", "sfn": "stepfunctions (sfn)", "sns": "sns",
    "sqs": "sqs", "iam": "iam", "s3": "s3", "bedrockruntime": "bedrock-runtime",
}
per = {k: collections.Counter() for k in wanted}
for u in units:
    for ns in {x.split("#")[0].removeprefix("com.amazonaws.") for x in u["services"]}:
        if ns in per:
            per[ns][u["outcome"]] += 1
print(f"\n{'service':24}{'pass':>7}{'of':>8}{'rate':>8}{'skipped':>9}")
for ns, name in wanted.items():
    pp, ff, ss = per[ns]["pass"], per[ns]["fail"], per[ns]["skipped"]
    print(f"{name:24}{pp:>7}{pp+ff:>8}{100*pp/(pp+ff):>7.1f}%{ss:>9}")
