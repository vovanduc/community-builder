#!/usr/bin/env bash
# Baseline verify cho repo tri thức/kế hoạch (không phải codebase).
set -uo pipefail
cd "$(dirname "$0")"
fail=0

echo "== 1. File bắt buộc =="
for f in README.md CLAUDE.md feature_list.json progress.md roadmap/roadmap.md \
         roadmap/application-calendar.md tracker/Community_Builder_Tracker.xlsx knowledge/index.md; do
  if [ -e "$f" ]; then echo "  ok  $f"; else echo "  MISSING  $f"; fail=1; fi
done

echo "== 2. feature_list.json hợp lệ + chỉ 1 in-progress =="
if command -v python3 >/dev/null; then
  python3 - <<'PY' || fail=1
import json,sys
d=json.load(open("feature_list.json"))
ip=[f for f in d["features"] if f["status"]=="in-progress"]
print(f"  features={len(d['features'])} in-progress={len(ip)}")
sys.exit(0 if len(ip)<=1 else 1)
PY
else echo "  (python3 không có, bỏ qua)"; fi

echo "== 3. Link markdown nội bộ =="
if command -v python3 >/dev/null; then
  python3 - <<'PY' || fail=1
import re,os,glob,sys
bad=[]
for f in glob.glob("**/*.md",recursive=True):
    d=os.path.dirname(f)
    for m in re.findall(r'\]\(([^)]+\.md)\)',open(f).read()):
        if m.startswith("http"): continue
        chk=m.lstrip("/") if m.startswith("/") else os.path.normpath(os.path.join(d,m))
        if not os.path.exists(chk): bad.append((f,m))
print(f"  broken_md_links={len(bad)}")
[print("   ",b) for b in bad[:20]]
sys.exit(0 if not bad else 1)
PY
fi

[ "$fail" = 0 ] && echo "== BASELINE OK ==" || echo "== BASELINE FAIL =="
exit $fail
