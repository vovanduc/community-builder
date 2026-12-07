#!/usr/bin/env python3
"""View counts in the catalogs must come from a dated evidence record.

README.md and evidence/index.md may say "N views" only when N is a views
cell in evidence/blog/devto-stats.csv, or the same line links to a dated
file under evidence/ that contains that same "N views".

example rows, a bare (url) placeholder, and a k-suffix count such as a
made-up "Nk views" are rejected anywhere in README.md or evidence/**/*.md.

Fix: delete the example row. Put the measured count in the CSV or in a
dated file under evidence/, and link that file from the catalog line.
"""
from __future__ import annotations

import argparse
import csv
import re
import subprocess
import sys
import tempfile
from pathlib import Path

CSV_REL = "evidence/blog/devto-stats.csv"
K_VIEWS_RE = re.compile(r"\d+(?:\.\d+)?k\s+views", re.I)
EXAMPLE_RE = re.compile(r"_\(ví dụ\)_")
PLACEHOLDER_RE = re.compile(r"\(url\)")
N_VIEWS_RE = re.compile(r"(?<![\d.])(\d{1,9})\s+views\b", re.I)
LINK_RE = re.compile(r"\[[^\]]*\]\(([^)\s]+)")
DATE_RE = re.compile(r"\d{4}-\d{2}-\d{2}")
FIX = (
    "Fix: delete example rows, (url) placeholders, and k-suffix view counts. "
    "A plain view count in README.md or evidence/index.md must be a views cell in "
    "evidence/blog/devto-stats.csv, or the same line must link to a dated file under "
    "evidence/ that contains that count."
)


def md_files(root: Path):
    try:
        subprocess.check_output(
            ["git", "-C", str(root), "rev-parse", "--is-inside-work-tree"],
            stderr=subprocess.DEVNULL,
        )
        names = subprocess.check_output(["git", "-C", str(root), "ls-files"], text=True).splitlines()
        for name in names:
            if name == "README.md" or (name.startswith("evidence/") and name.endswith(".md")):
                path = root / name
                if path.is_file():
                    yield path
        return
    except (subprocess.CalledProcessError, FileNotFoundError):
        pass
    readme = root / "README.md"
    if readme.is_file():
        yield readme
    evidence = root / "evidence"
    if evidence.is_dir():
        yield from evidence.rglob("*.md")


def csv_views(root: Path):
    path = root / CSV_REL
    if not path.is_file():
        return set()
    with path.open(newline="") as fh:
        return {int(rec["views"]) for rec in csv.DictReader(fh) if rec.get("views", "").isdigit()}


def linked_dated_files(root: Path, src: Path, line: str):
    found = []
    for match in LINK_RE.finditer(line):
        url = match.group(1).split("#", 1)[0]
        if url.startswith(("http://", "https://", "mailto:")) or not url.endswith(".md"):
            continue
        candidate = (src.parent / url).resolve()
        try:
            rel = candidate.relative_to(root.resolve()).as_posix()
        except ValueError:
            continue
        if rel.startswith("evidence/") and rel.endswith(".md") and DATE_RE.search(rel) and candidate.is_file():
            found.append(candidate)
    return found


def check(root: Path):
    root = root.resolve()
    known = csv_views(root)
    errors = []
    catalogs = { (root / "README.md").resolve(), (root / "evidence" / "index.md").resolve() }
    for path in sorted(md_files(root)):
        rel = path.resolve().relative_to(root).as_posix()
        text = path.read_text(errors="ignore")
        example = len(EXAMPLE_RE.findall(text))
        placeholder = len(PLACEHOLDER_RE.findall(text))
        k_suffix = len(K_VIEWS_RE.findall(text))
        if example:
            errors.append(f"  {rel}  example_row={example}")
        if placeholder:
            errors.append(f"  {rel}  placeholder_url={placeholder}")
        if k_suffix:
            errors.append(f"  {rel}  k_suffix_views={k_suffix}")
        if path.resolve() not in catalogs:
            continue
        for lineno, line in enumerate(text.splitlines(), 1):
            for match in N_VIEWS_RE.finditer(line):
                n = int(match.group(1))
                if n in known:
                    continue
                backed = False
                for target in linked_dated_files(root, path, line):
                    body = target.read_text(errors="ignore")
                    if re.search(rf"(?<![\d.]){n}\s+views\b", body, re.I):
                        backed = True
                        break
                if not backed:
                    errors.append(f"  {rel}:{lineno}  unsourced_views={n}")
    return errors


def self_test():
    fake = "1.2" + "k views"
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        (root / "evidence" / "blog").mkdir(parents=True)
        (root / CSV_REL).write_text("date,id,views,reactions,comments,url\n2026-01-01,1,44,0,0,https://dev.to/example/one\n")
        (root / "evidence" / "blog" / "2026-01-02-note.md").write_text("No count yet.\n")
        (root / "evidence" / "index.md").write_text(
            "| _(ví dụ)_ 2026-01-01 | Blog | x | x | (url) | " + fake + " | x |\n"
            "| 2026-01-01 | Blog | real | x | [post](blog/2026-01-02-note.md) | 20 views | x |\n"
            "| 2026-01-01 | Blog | devto | x | [post](blog/2026-01-02-note.md) | 44 views | x |\n"
        )
        (root / "README.md").write_text("See the catalog.\n")
        errs = check(root)
        kinds = " ".join(errs)
        for needle in ("example_row=1", "placeholder_url=1", "k_suffix_views=1", "unsourced_views=20"):
            if needle not in kinds:
                raise SystemExit("self-test: missing " + needle + " in:\n" + kinds)
        if "unsourced_views=44" in kinds:
            raise SystemExit("self-test: CSV-backed 44 views was rejected")
        if fake in kinds:
            raise SystemExit("self-test: report echoed the fabricated token")
        (root / "evidence" / "blog" / "2026-01-02-note.md").write_text("20 views on 2026-01-02.\n")
        (root / "evidence" / "index.md").write_text(
            "| 2026-01-01 | Blog | real | x | [post](blog/2026-01-02-note.md) | 20 views | x |\n"
            "| 2026-01-01 | Blog | devto | x | [csv](blog/devto-stats.csv) | 44 views | x |\n"
        )
        errs = check(root)
        if errs:
            raise SystemExit("self-test: sourced catalog still failed:\n" + "\n".join(errs))


def main(argv):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", default=".")
    parser.add_argument("--skip-self-test", action="store_true")
    args = parser.parse_args(argv)
    if not args.skip_self_test:
        self_test()
    errors = check(Path(args.root))
    if errors:
        print("cited_figures FAIL")
        print("\n".join(errors))
        print("  " + FIX)
        return 1
    print("  cited_figures ok")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
