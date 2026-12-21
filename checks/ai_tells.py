#!/usr/bin/env python3
"""Count measurable AI-writing tells in English markdown drafts, outside code, frontmatter and comments.

Rules come from knowledge/gotchas/ai-voice.md (sources: harshaneel/humanize, blader/humanizer).
Vietnamese drafts use viet-humanize's scripts/vi_scan.py instead (it deliberately bans no words).
Usage: python3 checks/ai_tells.py FILE.md [...]   exit 1 if a hard limit fails
       python3 checks/ai_tells.py --self-test
"""
import re
import statistics
import sys

BANNED_EN = [
    "delve", "leverage", "utilize", "robust", "comprehensive", "streamline", "foster",
    "facilitate", "pivotal", "nuanced", "multifaceted", "crucial", "seamless", "tapestry",
    "testament", "intricate", "landscape", "showcase", "underscore", "furthermore", "moreover",
    "additionally", "it is important to note", "it's worth noting", "worth noting", "notably",
    "in conclusion", "in summary", "at its core", "under the hood", "let's dive", "dive in",
    "let's explore", "let's break", "here's what you need to know", "without further ado",
    "game-changer", "game changer", "unlock", "supercharge", "the real win", "the real question",
    "turns out", "it turns out", "plays a vital role", "a myriad of", "a plethora of",
    "in today's", "i hope this helps", "powerful", "effortless", "elevate", "empower",
]
NEGATION_PIVOT = [
    r"\bnot (?:just|only|merely)\b", r"\bisn't just\b", r"\bit's not about\b",
    r"\bnot \w+(?: \w+)?, (?:it's|but)\b",
]
CURLY = "\u201c\u201d\u2018\u2019"


def prose(text: str) -> str:
    text = re.sub(r"\A---\n.*?\n---\n", "", text, flags=re.S)      # frontmatter
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)              # comments
    text = re.sub(r"^(```|~~~).*?^\1", "", text, flags=re.S | re.M)  # fenced code
    text = re.sub(r"`[^`\n]+`", "CODE", text)                       # inline code
    text = re.sub(r"\]\([^)]*\)", "]", text)                        # link targets
    text = re.sub(r"https?://\S+", "URL", text)
    lines = [l for l in text.splitlines() if not l.lstrip().startswith(("|", "#", "<"))]
    return "\n".join(lines)


def sentences(p: str) -> list[int]:
    out = []
    for block in re.split(r"\n\s*\n", p):
        block = re.sub(r"^\s*(?:[-*]|\d+\.)\s+", "", block, flags=re.M).replace("\n", " ")
        for s in re.split(r"(?<=[.!?])\s+", block):
            n = len(re.findall(r"\w+", s))
            if n:
                out.append(n)
    return out


def report(path: str, text: str) -> tuple[list[str], list[str]]:
    p = prose(text)
    low = p.lower()
    words = len(re.findall(r"\w+", p))
    fails, notes = [], []
    dashes = p.count("\u2014") + p.count(" -- ")
    limit = words // 300
    if dashes > limit:
        fails.append(f"em dashes {dashes} > {limit} (1 per 300 words)")
    if p.count(";"):
        fails.append(f"semicolons {p.count(';')}")
    curly = sum(p.count(c) for c in CURLY)
    if curly:
        fails.append(f"curly quotes {curly}")
    hits = [w for w in BANNED_EN if re.search(r"(?<!\w)" + re.escape(w) + r"(?!\w)", low)]
    if hits:
        fails.append("banned phrases: " + ", ".join(hits))
    piv = [m.group(0) for r in NEGATION_PIVOT for m in re.finditer(r, low)]
    if piv:
        fails.append("negation pivots: " + " | ".join(piv[:5]))
    lens = sentences(p)
    if len(lens) >= 8:
        band = sum(10 <= n <= 20 for n in lens) / len(lens)
        sd = statistics.pstdev(lens)
        notes.append(f"sentences {len(lens)}, stdev {sd:.1f}, 10-20 band {band:.0%}, max {max(lens)}, min {min(lens)}")
        if band >= 0.5:
            fails.append(f"{band:.0%} of sentences sit in the 10-20 word band (keep under 50%)")
    bold_labels = len(re.findall(r"^\s*[-*]\s+\*\*[^*]+\*\*\s*[:.]", p, flags=re.M))
    if bold_labels > 3:
        notes.append(f"bold-label bullets {bold_labels} (prefer prose)")
    print(f"{path}: {words} words, " + ("OK" if not fails else "FAIL"))
    for f in fails:
        print("  FAIL", f)
    for n in notes:
        print("  note", n)
    return fails, notes


def self_test() -> None:
    bad = ("---\ntitle: x\n---\nIt's not just a tool, it's a robust platform; let's dive in \u2014 now.\n"
           "```\nrobust; code \u2014 ok\n```\n")
    fails, _ = report("self-test-bad", bad)
    joined = " ".join(fails)
    assert "semicolons 1" in joined and "robust" in joined and "dive in" in joined, fails
    assert "negation pivots" in joined and "em dashes 1 > 0" in joined, fails
    good = "The emulator started in 2 s. I ran `aws sts get-caller-identity; echo` and got 000000000000.\n"
    assert report("self-test-good", good)[0] == []
    print("self-test passed")


if __name__ == "__main__":
    if sys.argv[1:] == ["--self-test"]:
        self_test()
        sys.exit(0)
    failed = False
    for path in sys.argv[1:]:
        failed |= bool(report(path, open(path, encoding="utf-8").read())[0])
    sys.exit(1 if failed else 0)
