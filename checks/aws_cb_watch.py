#!/usr/bin/env python3
"""Report whether the AWS Community Builders application has opened.

Reads the call-to-action links on the program page. Today the only one is
"Join the waitlist" (pulse.aws/application/BM2AKLSX). When that text is gone,
the page changed: either applications opened or the page was redesigned, and
both need a human look.

Exit codes: 0 still the waitlist, 1 changed (links printed), 2 page unreadable.
--self-test checks the parser offline.
"""
from __future__ import annotations

import html
import re
import sys
import time
import urllib.request

URL = "https://builder.aws.com/community/community-builders"
ANCHOR_RE = re.compile(r"<a\b[^>]*?href=\"([^\"]*)\"[^>]*>(.*?)</a>", re.S | re.I)
CTA_RE = re.compile(r"waitlist|apply|application|nộp đơn", re.I)


def call_to_actions(page: str) -> list[tuple[str, str]]:
    out = []
    for href, inner in ANCHOR_RE.findall(page):
        text = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", inner)).split())
        if CTA_RE.search(text) or "pulse.aws/application" in href:
            out.append((text, html.unescape(href)))
    return out


def status(ctas: list[tuple[str, str]]) -> str:
    return "waitlist" if any("waitlist" in t.lower() for t, _ in ctas) else "changed"


def fetch() -> str:
    req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0 (aws-cb-watch)"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read().decode("utf-8", "replace")
        except OSError as e:
            if attempt == 2:
                raise
            print(f"retry after: {e}", file=sys.stderr)
            time.sleep(10)
    raise AssertionError("unreachable")


def self_test() -> None:
    now = '<a class="x" href="https://pulse.aws/application/BM2AKLSX?p=0"><span>Join the waitlist</span></a><a href="/faq">FAQs</a>'
    assert call_to_actions(now) == [("Join the waitlist", "https://pulse.aws/application/BM2AKLSX?p=0")]
    assert status(call_to_actions(now)) == "waitlist"
    opened = '<a href="https://pulse.aws/application/NEW?p=0&amp;x=1">Apply now</a>'
    assert call_to_actions(opened) == [("Apply now", "https://pulse.aws/application/NEW?p=0&x=1")]
    assert status(call_to_actions(opened)) == "changed"
    assert status(call_to_actions("<p>redesigned</p>")) == "changed"
    print("aws_cb_watch self-test OK")


def main() -> int:
    if "--self-test" in sys.argv:
        self_test()
        return 0
    try:
        ctas = call_to_actions(fetch())
    except OSError as e:
        print(f"cannot read {URL}: {e}")
        return 2
    state = status(ctas)
    print(f"{state}: {URL}")
    for text, href in ctas:
        print(f"- {text} -> {href}")
    return 0 if state == "waitlist" else 1


if __name__ == "__main__":
    sys.exit(main())
