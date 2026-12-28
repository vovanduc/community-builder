#!/usr/bin/env python3
"""Tương tác của mọi bài đã đăng trên X, Viblo, DEV.to và AWS Builder Center: views, like, share, reply/bình luận.

Chạy:  DEV_TO_API_KEY=$(security find-generic-password -s devto -w) python3 evidence/blog/engagement-stats.py
       (không có key vẫn chạy, chỉ thiếu views DEV.to)
       Views Builder Center chỉ hiện cho tác giả đã đăng nhập, nên bình thường chạy qua evidence/blog/check-engagement.sh:
       script đó lấy views từ trình duyệt Orca, truyền vào biến BUILDER_VIEWS, và like bình luận mới.
Ghi:   engagement-stats.csv    mỗi ngày một snapshot cho mỗi bài (chạy lại trong ngày thì ghi đè ngày đó)
       engagement-comments.csv mọi bình luận của người khác đã thấy; lần chạy sau chỉ báo bình luận mới
Danh sách bài: link x.com/leebin89/..., viblo.asia/p/... và builder.aws.com/content/... có trong evidence/ + content/
(link Builder Center của tác giả khác tự bị loại); DEV.to lấy qua API.
Không thấy được: reply của người khác dưới post mình đăng mà repo không ghi link (vd. reply vào post người khác),
mention. Hai loại đó xem ở https://x.com/notifications (cần đăng nhập).
"""
import csv, datetime, json, os, pathlib, re, sys, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = pathlib.Path(__file__).parent
ROOT = HERE.parent.parent
STATS, COMMENTS = HERE / "engagement-stats.csv", HERE / "engagement-comments.csv"
STAT_FIELDS = ["date", "platform", "id", "views", "likes", "reposts", "quotes", "bookmarks", "replies", "comments", "url", "title"]
COMMENT_FIELDS = ["platform", "post_id", "comment_id", "author", "created_at", "url", "text"]
X_HANDLE, DEVTO_USER = "leebin89", "vovanduc"
X_RE = re.compile(rf"x\.com/{X_HANDLE}/(?:status|article)/(\d+)")
VIBLO_RE = re.compile(r"viblo\.asia/p/([A-Za-z0-9-]+)")
BUILDER_RE = re.compile(r"builder\.aws\.com/content/([A-Za-z0-9]+)")
BUILDER_API = "https://api.builder.aws.com/cs/v2"
BUILDER_ME = "a5d79899-953b-43a2-9a57-71806ef6620a"  # creatorId of "Duc Vo"


def get(url, headers=None):
    req = urllib.request.Request(url, headers={"user-agent": "community-builder-stats", **(headers or {})})
    for wait in (3, 10, None):  # fxtwitter returns 404 for live posts now and then
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except urllib.error.URLError:
            if wait is None:
                raise
            time.sleep(wait)


def inventory():
    xs, vs, bs = set(), set(), set()
    for p in [*ROOT.glob("evidence/**/*.md"), *ROOT.glob("content/**/*.md")]:
        t = p.read_text(errors="ignore")
        xs.update(X_RE.findall(t))
        bs.update(BUILDER_RE.findall(t))
        vs.update(slug.rsplit("-", 1)[-1] for slug in VIBLO_RE.findall(t))  # the post id is the slug's last segment
    return sorted(xs), sorted(vs), sorted(bs)


def x_posts(ids):
    def one(i):
        s = get(f"https://api.fxtwitter.com/2/status/{i}")["status"]
        title = (s.get("article") or {}).get("title") or (s.get("raw_text") or {}).get("text") or s.get("text") or ""
        return {"platform": "x", "id": i, "views": s.get("views") or 0, "likes": s["likes"], "reposts": s["reposts"],
                "quotes": s["quotes"], "bookmarks": s["bookmarks"], "replies": s["replies"],
                "url": f"https://x.com/{X_HANDLE}/status/{i}", "title": title}
    with ThreadPoolExecutor(8) as ex:
        return list(ex.map(one, ids))


def x_replies(posts):
    """Replies by other accounts under each post, walking down through my own replies (threads)."""
    found, seen, todo = [], set(), [p["id"] for p in posts if p["replies"]]
    root_of, fetched = {p["id"]: p["id"] for p in posts}, set(todo)
    with ThreadPoolExecutor(8) as ex:
        while todo:
            # shortcut: first page of each conversation only; add the cursor loop if a post ever gets 20+ replies.
            pages = list(ex.map(lambda i: (i, get(f"https://api.fxtwitter.com/2/conversation/{i}").get("replies") or []), todo))
            todo = []
            for parent, replies in pages:
                for r in replies:
                    if r["id"] in seen:
                        continue
                    seen.add(r["id"])
                    root_of.setdefault(r["id"], root_of.get(parent, parent))
                    author = r["author"]["screen_name"]
                    if author.lower() != X_HANDLE:
                        found.append({"platform": "x", "post_id": root_of[r["id"]], "comment_id": r["id"], "author": author,
                                      "created_at": r.get("created_at", ""), "url": f"https://x.com/{author}/status/{r['id']}",
                                      "text": (r.get("raw_text") or {}).get("text") or r.get("text") or ""})
                    if r.get("replies") and r["id"] not in fetched:
                        fetched.add(r["id"])
                        todo.append(r["id"])
    return found


def viblo_posts(ids):
    def one(i):
        p = get(f"https://viblo.asia/api/p/{i}")
        return {"platform": "viblo", "id": i, "views": p["views_count"], "likes": p["points"], "bookmarks": p["clips_count"],
                "comments": p["comments_count"], "url": f"https://viblo.asia/p/{p['transliterated']}-{p['slug']}", "title": p["title"]}
    with ThreadPoolExecutor(8) as ex:
        return list(ex.map(one, ids))


def devto_posts():
    key = os.environ.get("DEV_TO_API_KEY")
    arts = (get("https://dev.to/api/articles/me/published?per_page=1000",
                {"api-key": key, "accept": "application/vnd.forem.api-v1+json"}) if key
            else get(f"https://dev.to/api/articles?username={DEVTO_USER}&per_page=1000"))
    return [{"platform": "devto", "id": str(a["id"]), "views": a.get("page_views_count") if key else "",
             "likes": a["public_reactions_count"], "comments": a["comments_count"], "url": a["url"], "title": a["title"]}
            for a in arts]


def devto_comments(posts):
    found = []
    def walk(post_id, nodes):
        for c in nodes:
            u = (c.get("user") or {}).get("username", "")
            if u and u != DEVTO_USER:
                text = re.sub(r"<[^>]+>", "", c.get("body_html", "")).strip()
                found.append({"platform": "devto", "post_id": post_id, "comment_id": c["id_code"], "author": u,
                              "created_at": c.get("created_at", ""), "url": f"https://dev.to/{u}/comment/{c['id_code']}", "text": text})
            walk(post_id, c.get("children") or [])
    for p in posts:
        if p["comments"]:
            walk(p["id"], get(f"https://dev.to/api/comments?a_id={p['id']}"))
    return found


def builder_posts(ids):
    views = json.loads(os.environ.get("BUILDER_VIEWS") or "{}")
    with ThreadPoolExecutor(8) as ex:
        arts = list(ex.map(lambda i: (i, get(f"{BUILDER_API}/articles?articleId=%2Fcontent%2F{i}")), ids))
    return [{"platform": "builder", "id": i, "views": views.get(i, ""), "likes": a.get("likesCount", 0),
             "comments": a.get("commentsCount", 0), "url": f"https://builder.aws.com{a['uri']}", "title": a["title"]}
            for i, a in arts if a["author"]["creatorId"] == BUILDER_ME]


def builder_comments(posts):
    found = []
    def walk(post, content_id, kind):
        url = f"{BUILDER_API}/comments/public?contentId={content_id}&contentType={kind}"
        page = get(url)
        comments = page["comments"]
        while page.get("cursor"):
            page = get(f"{url}&cursor={urllib.parse.quote(page['cursor'], safe='')}")
            comments += page["comments"]
        for c in comments:
            if c["author"]["creatorId"] != BUILDER_ME and not c["isDeleted"]:
                at = datetime.datetime.fromtimestamp(c["createdAt"] / 1000, datetime.timezone.utc)
                found.append({"platform": "builder", "post_id": post["id"], "comment_id": c["commentId"],
                              "author": c["author"]["preferredName"], "created_at": at.isoformat(timespec="seconds"),
                              "url": post["url"], "text": c["markdownDescription"].strip()})
            if c.get("commentsCount"):
                walk(post, c["commentId"], "COMMENT")
    for p in posts:
        if p["comments"]:
            walk(p, f"%2Fcontent%2F{p['id']}", "ARTICLE")
    return found


def read_csv(path):
    return list(csv.DictReader(path.open())) if path.exists() else []


def write_csv(path, fields, rows):
    with path.open("w", newline="") as f:
        w = csv.DictWriter(f, fields, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows)


def previous(rows, today):
    """Latest snapshot before today, per (platform, id)."""
    out = {}
    for r in rows:
        if r["date"] < today:
            out[(r["platform"], r["id"])] = r
    return out


def delta(now, before, field):
    try:
        d = int(now.get(field) or 0) - int(before.get(field) or 0)
    except ValueError:
        return ""
    return f"+{d}" if d > 0 else ""


def one_line(s, n):
    return re.sub(r"\s+", " ", s)[:n]


def report(snap, prev, new_comments, viblo_more):
    cols = [("views", "views"), ("likes", "like"), ("reposts", "repost"), ("quotes", "quote"),
            ("bookmarks", "save"), ("replies", "reply"), ("comments", "cmt")]
    for plat in ("builder", "x", "viblo", "devto"):
        rows = sorted((r for r in snap if r["platform"] == plat), key=lambda r: -int(r.get("views") or 0))
        if not rows:
            continue
        used = [(f, h) for f, h in cols if any(str(r.get(f, "")) not in ("", "None") for r in rows)]
        print(f"\n== {plat}: {len(rows)} bài · " + " · ".join(f"{h} {sum(int(r.get(f) or 0) for r in rows)}" for f, h in used))
        for r in rows:
            b = prev.get((plat, r["id"]), {})
            cells = "  ".join(f"{h} {r.get(f) or 0}{('(' + delta(r, b, f) + ')') if b and delta(r, b, f) else ''}" for f, h in used)
            print(f"  {cells}  {one_line(r['title'], 60)}  {r['url']}")
    print(f"\n== Bình luận mới của người khác: {len(new_comments)}")
    for c in new_comments:
        print(f"  [{c['platform']}] @{c['author']} {c['created_at']}: {one_line(c['text'], 200)}\n      {c['url']}")
    for r, n in viblo_more:
        print(f"  [viblo] thêm {n} bình luận (API không trả nội dung): {r['url']}")


def selftest():
    assert X_RE.findall("x.com/leebin89/status/1 x.com/other/status/2 x.com/leebin89/article/3") == ["1", "3"]
    assert VIBLO_RE.findall("viblo.asia/p/abc-transliterat-QyJKzn3Q4Me)") == ["abc-transliterat-QyJKzn3Q4Me"]
    assert BUILDER_RE.findall("(https://builder.aws.com/content/3NxTT7/6-good builder.aws.com/community/x)") == ["3NxTT7"]
    rows = [{"date": "2026-12-20", "platform": "x", "id": "1", "views": "5"},
            {"date": "2026-12-23", "platform": "x", "id": "1", "views": "9"},
            {"date": "2026-12-24", "platform": "x", "id": "1", "views": "12"}]
    assert previous(rows, "2026-12-24")[("x", "1")]["views"] == "9"
    assert delta({"views": 12}, {"views": "9"}, "views") == "+3" and delta({"views": 9}, {"views": "9"}, "views") == ""
    assert delta({"views": ""}, {"views": ""}, "views") == ""
    print("selftest ok")


def main():
    today = datetime.date.today().isoformat()
    xids, vids, bids = inventory()
    xp, vp, dp, bp = x_posts(xids), viblo_posts(vids), devto_posts(), builder_posts(bids)
    found = x_replies(xp) + devto_comments(dp) + builder_comments(bp)

    old = read_csv(STATS)
    prev = previous(old, today)
    snap = [{**r, "date": today, "title": one_line(r["title"], 100)} for r in xp + vp + dp + bp]
    write_csv(STATS, STAT_FIELDS, [r for r in old if r["date"] != today] + snap)

    ledger = read_csv(COMMENTS)
    known = {(c["platform"], c["comment_id"]) for c in ledger}
    new = [c for c in found if (c["platform"], c["comment_id"]) not in known]
    write_csv(COMMENTS, COMMENT_FIELDS, ledger + new)

    viblo_more = [(r, int(r["comments"]) - int(prev[("viblo", r["id"])]["comments"] or 0)) for r in vp
                  if ("viblo", r["id"]) in prev and int(r["comments"]) > int(prev[("viblo", r["id"])]["comments"] or 0)]
    report(snap, prev, new, viblo_more)


if __name__ == "__main__":
    selftest() if "--self-test" in sys.argv else main()
