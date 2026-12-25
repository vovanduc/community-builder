#!/usr/bin/env bash
# Baseline verify cho repo tri thức/kế hoạch (không phải codebase).
set -euo pipefail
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
import re,os,sys
bad=[]
skip_dirs={"node_modules",".git",".agent-serve"}
for root, dirs, files in os.walk("."):
    dirs[:]=[d for d in dirs if d not in skip_dirs]
    for name in files:
        if not name.endswith(".md"): continue
        f=os.path.join(root,name)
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

echo "== 4. DEV.to figures match evidence/blog/devto-stats.csv =="
if command -v python3 >/dev/null; then
  python3 checks/devto_stats_sync.py || fail=1
else
  echo "  MISSING python3 — install python3, then rerun ./init.sh"
  fail=1
fi

echo "== 5. No personal email or phone number =="
if command -v python3 >/dev/null; then
  python3 checks/no_personal_contact.py || fail=1
else
  echo "  MISSING python3 — install python3, then rerun ./init.sh"
  fail=1
fi

echo "== 6. Cited view counts have a dated evidence record =="
if command -v python3 >/dev/null; then
  python3 checks/cited_figures.py || fail=1
  python3 checks/aws_cb_watch.py --self-test || fail=1
else
  echo "  MISSING python3 — install python3, then rerun ./init.sh"
  fail=1
fi

echo "== 7. No secrets (gitleaks: git history + uncommitted files) =="
if command -v gitleaks >/dev/null; then
  # .gitleaks.toml extends the default rules; the uncommitted pass reads modified and untracked, non-ignored files.
  if gitleaks git --no-banner --redact --log-level error -c .gitleaks.toml . && \
     { git ls-files -m -o --exclude-standard -z | while IFS= read -r -d '' f; do [ -f "$f" ] && cat "$f"; done; true; } \
       | gitleaks stdin --no-banner --redact --log-level error -c .gitleaks.toml; then
    echo "  secrets ok"
  else
    echo "  secrets FAIL — run: gitleaks git -v --redact . (history) and fix or allowlist in .gitleaks.toml only if it is not a secret"
    fail=1
  fi
else
  echo "  MISSING gitleaks — install it (brew install gitleaks), then rerun ./init.sh"
  fail=1
fi

if [ "$fail" = 0 ]; then
  echo "== BASELINE OK — repo restartable =="
  echo "Next steps:"
  echo "1. Đọc feature_list.json — feature đang in-progress"
  echo "2. Đọc progress.md + session-handoff.md"
  echo "3. Làm đúng 1 feature; chạy lại ./init.sh trước khi tuyên bố done"
else
  echo "== BASELINE FAIL =="
fi
exit $fail
