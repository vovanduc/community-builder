#!/usr/bin/env python3
"""Ghi snapshot views/reactions/comments của mọi bài DEV.to đã publish vào devto-stats.csv.

Chạy: DEV_TO_API_KEY=$(security find-generic-password -s devto -w) python3 evidence/blog/devto-stats.py
Rồi: python3 checks/devto_stats_sync.py --write  (./init.sh fail nếu README/evidence còn số cũ)
(views chỉ đọc được qua API có key; key nằm trong Keychain, không bao giờ ghi vào repo)
"""
import csv, datetime, json, os, pathlib, urllib.request

CSV = pathlib.Path(__file__).with_name("devto-stats.csv")
FIELDS = ["date", "id", "views", "reactions", "comments", "url"]

req = urllib.request.Request(
    "https://dev.to/api/articles/me/published?per_page=1000",
    headers={"api-key": os.environ["DEV_TO_API_KEY"], "accept": "application/vnd.forem.api-v1+json",
             "user-agent": "community-builder-stats"},
)
today = datetime.date.today().isoformat()
rows = [{"date": today, "id": a["id"], "views": a["page_views_count"], "reactions": a["public_reactions_count"],
         "comments": a["comments_count"], "url": a["url"]} for a in json.load(urllib.request.urlopen(req))]

new = not CSV.exists()
with CSV.open("a", newline="") as f:
    w = csv.DictWriter(f, FIELDS)
    if new:
        w.writeheader()
    w.writerows(rows)
for r in rows:
    print(f"{r['date']}  views={r['views']}  reactions={r['reactions']}  comments={r['comments']}  {r['url']}")
