#!/usr/bin/env python3
"""DEV.to figures cited in the repo must match evidence/blog/devto-stats.csv.

The CSV is the only hand-edited copy of those numbers. README.md (both
language tables), the DEV.to row in evidence/index.md, and the "Tác động"
line in the DEV.to evidence file are generated views of that CSV.

Fix a failure with: python3 checks/devto_stats_sync.py --write
"""
from __future__ import annotations

import argparse
import csv
import re
import sys
import tempfile
from pathlib import Path

CSV_REL = "evidence/blog/devto-stats.csv"
README_REL = "README.md"
INDEX_REL = "evidence/index.md"
DETAIL_REL = "evidence/blog/2026-10-06-stage-drop-part-1-devto.md"

STATS_BEGIN = "<!-- devto-stats:begin -->"
STATS_END = "<!-- devto-stats:end -->"
LATEST_BEGIN = "<!-- devto-latest:begin -->"
LATEST_END = "<!-- devto-latest:end -->"

TABLE_RE = re.compile(
    r"\| Snapshot \| Views \| Reactions \| Comments \|\n"
    r"\|---\|---:\|---:\|---:\|\n"
    r"(?:\| \d{4}-\d{2}-\d{2} \| \d+ \| \d+ \| \d+ \|\n)+"
)
ROW_RE = re.compile(r"^\| (\d{4}-\d{2}-\d{2}) \| (\d+) \| (\d+) \| (\d+) \|$")
IMPACT_RE = re.compile(
    r"(?P<views>\d+) views · (?P<reactions>\d+) reactions · "
    r"(?P<comments>\d+) comments \((?P<date>\d{4}-\d{2}-\d{2})[^)\n]*\)"
)
DETAIL_RE = re.compile(
    r"snapshot mới nhất (?P<date>\d{4}-\d{2}-\d{2}): "
    r"(?P<views>\d+) views · (?P<reactions>\d+) reactions · "
    r"(?P<comments>\d+) comments"
)
DETAIL_PAREN_RE = re.compile(
    r"(\[devto-stats\.csv\]\(devto-stats\.csv\) \()(.*?)(\))",
    re.S,
)
FIX = "Fix: python3 checks/devto_stats_sync.py --write"


class Row(tuple):
    __slots__ = ()

    @property
    def date(self):
        return self[0]

    @property
    def views(self):
        return self[1]

    @property
    def reactions(self):
        return self[2]

    @property
    def comments(self):
        return self[3]


def load_rows(root: Path):
    path = root / CSV_REL
    if not path.is_file():
        return None, [f"  FAIL missing {CSV_REL}. {FIX}"]
    rows = []
    with path.open(newline="") as fh:
        for rec in csv.DictReader(fh):
            rows.append(Row((rec["date"], int(rec["views"]), int(rec["reactions"]), int(rec["comments"]))))
    if not rows:
        return None, [f"  FAIL {CSV_REL} has no data rows. {FIX}"]
    dates = [r.date for r in rows]
    if dates != sorted(dates):
        return None, [f"  FAIL {CSV_REL} dates are not in ascending order; the latest snapshot is the last row. {FIX}"]
    return rows, []


def render_table(rows):
    lines = [
        "| Snapshot | Views | Reactions | Comments |",
        "|---|---:|---:|---:|",
    ]
    for r in rows:
        lines.append(f"| {r.date} | {r.views} | {r.reactions} | {r.comments} |")
    return "\n".join(lines)


def render_index(rows):
    last = rows[-1]
    if len(rows) > 1 and rows[-2].views == last.views:
        tail = f"không đổi từ {rows[-2].date}"
    elif len(rows) > 1:
        tail = f"trước đó {rows[-2].date}: {rows[-2].views} views"
    else:
        tail = "snapshot đầu"
    return (
        f"{last.views} views · {last.reactions} reactions · {last.comments} comments "
        f"({last.date}; {tail})"
    )


def render_detail(rows):
    last = rows[-1]
    prev = ""
    if len(rows) > 1:
        prev = f"; trước đó {rows[-2].date}: {rows[-2].views} views"
    return (
        f"snapshot mới nhất {last.date}: {last.views} views · "
        f"{last.reactions} reactions · {last.comments} comments{prev}"
    )


def wrap(begin, body, end):
    return f"{begin}\n{body}\n{end}" if "\n" in body else f"{begin}{body}{end}"


def marker_bodies(text, begin, end):
    bodies = []
    start = 0
    while True:
        i = text.find(begin, start)
        if i < 0:
            break
        j = text.find(end, i + len(begin))
        if j < 0:
            return None
        bodies.append(text[i + len(begin):j].strip("\n"))
        start = j + len(end)
    return bodies


def parse_tables(text):
    found = []
    for match in TABLE_RE.finditer(text):
        rows = []
        for line in match.group(0).splitlines():
            m = ROW_RE.match(line)
            if m:
                rows.append(Row((m.group(1), int(m.group(2)), int(m.group(3)), int(m.group(4)))))
        found.append((match.start(), rows))
    return found


def cite_latest(label, got_date, got_views, rows):
    last = rows[-1]
    if got_date == last.date and got_views == last.views:
        return None
    return (
        f"  FAIL {label} cites {got_views} views on {got_date} but "
        f"{CSV_REL} latest row is {last.views} views on {last.date}. {FIX}"
    )


def check(root: Path):
    rows, errs = load_rows(root)
    if errs:
        return errs
    table = render_table(rows)
    index_phrase = render_index(rows)
    detail_phrase = render_detail(rows)
    errors = []

    readme_path = root / README_REL
    if readme_path.is_file():
        text = readme_path.read_text()
        tables = parse_tables(text)
        for _, got in tables:
            if got != list(rows):
                end = got[-1] if got else None
                end_bit = f"{end.views} views on {end.date}" if end else "no rows"
                errors.append(
                    f"  FAIL {README_REL} snapshot table has {len(got)} rows ending {end_bit}; "
                    f"{CSV_REL} has {len(rows)} rows ending {rows[-1].views} views on {rows[-1].date}. {FIX}"
                )
                break
        bodies = marker_bodies(text, STATS_BEGIN, STATS_END)
        if "devto-stats.csv" in text or tables:
            if bodies is None or len(bodies) != len(tables) or len(bodies) < 1:
                errors.append(
                    f"  FAIL {README_REL} snapshot table is not inside {STATS_BEGIN} ... {STATS_END} "
                    f"({len(bodies or [])} blocks, {len(tables)} tables). {FIX}"
                )
            else:
                for body in bodies:
                    if body.strip() != table:
                        errors.append(f"  FAIL {README_REL} devto-stats block is not the CSV table. {FIX}")
                        break
            # A table that sits outside the markers still has to be reported,
            # even when a wrapped copy is already correct.
            if bodies and len(tables) != len(bodies):
                errors.append(f"  FAIL {README_REL} has a DEV.to snapshot table outside the generated block. {FIX}")

    index_path = root / INDEX_REL
    if index_path.is_file():
        text = index_path.read_text()
        bare = text.replace(LATEST_BEGIN, "").replace(LATEST_END, "")
        cited = None
        for line in bare.splitlines():
            if "dev.to" not in line:
                continue
            m = IMPACT_RE.search(line)
            if m:
                cited = m
                break
        if cited:
            msg = cite_latest(
                f"{INDEX_REL} DEV.to row",
                cited.group("date"),
                int(cited.group("views")),
                rows,
            )
            if msg:
                errors.append(msg)
            elif int(cited.group("reactions")) != rows[-1].reactions or int(cited.group("comments")) != rows[-1].comments:
                errors.append(f"  FAIL {INDEX_REL} reactions/comments do not match the latest CSV row. {FIX}")
        if "dev.to" in text:
            bodies = marker_bodies(text, LATEST_BEGIN, LATEST_END)
            if not bodies or bodies[0].strip() != index_phrase:
                errors.append(
                    f"  FAIL {INDEX_REL} is missing the generated DEV.to impact "
                    f"({LATEST_BEGIN}). {FIX}"
                )

    detail_path = root / DETAIL_REL
    if detail_path.is_file():
        text = detail_path.read_text()
        bare = text.replace(LATEST_BEGIN, "").replace(LATEST_END, "")
        m = DETAIL_RE.search(bare)
        if m:
            msg = cite_latest(
                DETAIL_REL,
                m.group("date"),
                int(m.group("views")),
                rows,
            )
            if msg:
                errors.append(msg)
        if "devto-stats.csv" in text:
            bodies = marker_bodies(text, LATEST_BEGIN, LATEST_END)
            if not bodies or bodies[0].strip() != detail_phrase:
                errors.append(
                    f"  FAIL {DETAIL_REL} is missing the generated latest-snapshot sentence "
                    f"({LATEST_BEGIN}). {FIX}"
                )
    return errors


def write(root: Path):
    rows, errs = load_rows(root)
    if errs:
        return errs
    table = render_table(rows)
    index_phrase = render_index(rows)
    detail_phrase = render_detail(rows)
    wrapped_table = f"{STATS_BEGIN}\n{table}\n{STATS_END}\n"

    readme_path = root / README_REL
    if readme_path.is_file():
        text = readme_path.read_text()
        if STATS_BEGIN in text:
            def repl_stats(m):
                return f"{STATS_BEGIN}\n{table}\n{STATS_END}"
            text2 = re.sub(
                re.escape(STATS_BEGIN) + r".*?" + re.escape(STATS_END),
                repl_stats,
                text,
                flags=re.S,
            )
        else:
            text2 = TABLE_RE.sub(wrapped_table, text)
        if text2 != text:
            readme_path.write_text(text2)

    index_path = root / INDEX_REL
    if index_path.is_file():
        text = index_path.read_text()
        wrapped = f"{LATEST_BEGIN}{index_phrase}{LATEST_END}"
        if LATEST_BEGIN in text:
            text2 = re.sub(
                re.escape(LATEST_BEGIN) + r".*?" + re.escape(LATEST_END),
                wrapped,
                text,
                flags=re.S,
            )
        else:
            lines = []
            for line in text.splitlines(keepends=True):
                if "dev.to" in line and IMPACT_RE.search(line):
                    line = IMPACT_RE.sub(wrapped, line, count=1)
                lines.append(line)
            text2 = "".join(lines)
        if text2 != text:
            index_path.write_text(text2)

    detail_path = root / DETAIL_REL
    if detail_path.is_file():
        text = detail_path.read_text()
        wrapped = f"{LATEST_BEGIN}{detail_phrase}{LATEST_END}"
        if LATEST_BEGIN in text:
            text2 = re.sub(
                re.escape(LATEST_BEGIN) + r".*?" + re.escape(LATEST_END),
                wrapped,
                text,
                flags=re.S,
            )
        else:
            text2 = DETAIL_PAREN_RE.sub(lambda m: m.group(1) + wrapped + m.group(3), text, count=1)
        if text2 != text:
            detail_path.write_text(text2)
    return check(root)


def self_test():
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        (root / "evidence" / "blog").mkdir(parents=True)
        (root / "evidence").mkdir(exist_ok=True)
        csv_path = root / CSV_REL
        csv_path.write_text(
            "date,id,views,reactions,comments,url\n"
            "2026-01-01,1,3,0,0,https://dev.to/example/one\n"
            "2026-01-08,1,5,1,0,https://dev.to/example/one\n"
        )
        (root / README_REL).write_text(
            "From [`evidence/blog/devto-stats.csv`](evidence/blog/devto-stats.csv):\n\n"
            "| Snapshot | Views | Reactions | Comments |\n"
            "|---|---:|---:|---:|\n"
            "| 2026-01-01 | 3 | 0 | 0 |\n"
        )
        (root / INDEX_REL).write_text(
            "| 2026-01-01 | Blog | Example | x | [dev.to](https://dev.to/example/one) "
            "| 3 views · 0 reactions · 0 comments (2026-01-01; snapshot đầu) | x |\n"
        )
        (root / DETAIL_REL).write_text(
            "- **Tác động:** theo dõi hằng tuần trong [devto-stats.csv](devto-stats.csv) "
            "(snapshot mới nhất 2026-01-01: 3 views · 0 reactions · 0 comments).\n"
        )
        errs = check(root)
        joined = "\n".join(errs)
        if "README.md snapshot table has 1 rows" not in joined:
            raise SystemExit("self-test: expected README row-count failure, got:\n" + joined)
        if "cites 3 views on 2026-01-01" not in joined:
            raise SystemExit("self-test: expected stale latest-snapshot failure, got:\n" + joined)
        still = write(root)
        if still:
            raise SystemExit("self-test: --write left errors:\n" + "\n".join(still))
        again = write(root)
        if again:
            raise SystemExit("self-test: second --write was not idempotent:\n" + "\n".join(again))
        index_text = (root / INDEX_REL).read_text()
        if "snapshot đầu" in index_text or index_text.count("2026-01-08") != 1:
            raise SystemExit("self-test: impact cell kept a stale tail:\n" + index_text)
        text = (root / README_REL).read_text()
        text = text.replace("| 2026-01-08 | 5 | 1 | 0 |", "| 2026-01-08 | 9 | 1 | 0 |")
        (root / README_REL).write_text(text)
        errs = check(root)
        if not any("not the CSV table" in e for e in errs):
            raise SystemExit("self-test: edited block was not rejected:\n" + "\n".join(errs))


def main(argv):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", default=".", help="repo root to check")
    parser.add_argument("--write", action="store_true", help="rewrite generated blocks from the CSV")
    parser.add_argument("--skip-self-test", action="store_true")
    args = parser.parse_args(argv)
    if not args.skip_self_test:
        self_test()
    root = Path(args.root)
    errors = write(root) if args.write else check(root)
    if errors:
        print("devto_stats_sync FAIL")
        print("\n".join(errors))
        return 1
    rows, _ = load_rows(root)
    last = rows[-1]
    print(f"  devto_stats_sync ok rows={len(rows)} latest={last.date} views={last.views}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
