#!/usr/bin/env bash
# Kiểm số liệu mọi kênh, đồng thời like các bình luận của người khác trên AWS Builder Center mà mình chưa like.
# Chạy: evidence/blog/check-engagement.sh   (cần app Orca đang mở và trình duyệt Orca đã đăng nhập Builder Center)
# Chỉ chạy khi có người yêu cầu kiểm số liệu, không đặt lịch chạy ngầm (knowledge/runbooks/x-publish.md mục 6).
set -euo pipefail
cd "$(dirname "$0")/../.."

page=$(orca browser tab create --url https://builder.aws.com/notifications --json | jq -er .result.browserPageId)
trap 'orca browser tab close --page "$page" --json >/dev/null' EXIT
js() { orca browser eval --page "$page" --expression "$1" --json | jq -er .result.result; }
sleep 6

ids=$(grep -rhoE 'builder\.aws\.com/content/[A-Za-z0-9]+' evidence content --include='*.md' | sed 's#.*/##' | sort -u | jq -R . | jq -sc .)
# viewsCount chỉ có trong API khi đang đăng nhập và bài là của mình.
arts=$(js "(async()=>{const o=[];for(const i of $ids){const r=await fetch('https://api.builder.aws.com/cs/v2/articles?articleId=%2Fcontent%2F'+i,{credentials:'include'});const a=await r.json();if(a.viewsCount!==undefined)o.push({i,v:a.viewsCount,c:a.commentsCount||0})}return JSON.stringify(o)})()")
[ "$(jq length <<<"$arts")" -gt 0 ] || { echo "Chưa đăng nhập Builder Center trong trình duyệt Orca" >&2; exit 1; }

# Nút like của mỗi bình luận có aria-pressed; bỏ qua cái đã like và bình luận của chính mình.
buttons='[...document.querySelectorAll("button[aria-label^=\"Like comment\"]")].map(b=>{let e=b;while(e&&!e.querySelector("h3"))e=e.parentElement;return {b,who:e?e.querySelector("h3").innerText.trim():""}}).filter(x=>x.who&&x.who!=="Duc Vo"&&x.b.getAttribute("aria-pressed")==="false")'
for id in $(jq -r '.[]|select(.c>0)|.i' <<<"$arts"); do
  orca browser goto --page "$page" --url "https://builder.aws.com/content/$id" --json >/dev/null
  sleep 5; js 'window.scrollTo(0,document.body.scrollHeight);"ok"' >/dev/null; sleep 4
  liked=$(js "(async()=>{const n=[];for(const x of $buttons){x.b.click();n.push(x.who);await new Promise(r=>setTimeout(r,1500))}return JSON.stringify(n)})()")
  left=$(js "JSON.stringify($buttons.map(x=>x.who))")
  echo "like $id: mới $liked, còn sót $left"
done

DEV_TO_API_KEY=$(security find-generic-password -s devto -w) BUILDER_VIEWS=$(jq -c 'map({(.i):.v})|add' <<<"$arts") \
  python3 evidence/blog/engagement-stats.py
