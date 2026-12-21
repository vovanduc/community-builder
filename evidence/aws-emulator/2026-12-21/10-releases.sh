#!/usr/bin/env bash
# Release cadence of aws/aws-emulator from the GitHub API (public, no token).
for page in 1 2 3 4 5 6 7 8 9 10; do
  curl -s "https://api.github.com/repos/aws/aws-emulator/releases?per_page=100&page=$page"
done | python3 -c '
import json,sys,collections
dec=json.JSONDecoder(); s=sys.stdin.read(); i=0; rel=[]
while i<len(s):
    while i<len(s) and s[i].isspace(): i+=1
    if i>=len(s): break
    o,i=dec.raw_decode(s,i)
    if isinstance(o,list): rel+=o
    else: print("api message:",o.get("message")); break
days=collections.Counter(r["published_at"][:10] for r in rel)
print("releases listed:",len(rel))
print("oldest:",min(r["published_at"] for r in rel),min(rel,key=lambda r:r["published_at"])["tag_name"])
print("newest:",max(r["published_at"] for r in rel),max(rel,key=lambda r:r["published_at"])["tag_name"])
for d in sorted(days)[-8:]: print(d,days[d])
print("days with a release:",len(days))
'
