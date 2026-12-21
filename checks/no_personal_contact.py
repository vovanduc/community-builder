#!/usr/bin/env python3
"""Fail when a tracked text file contains an email or a phone number.

Organization mailboxes live in checks/contact-allowlist.txt, one exact
address per line. Freemail domains are rejected even if listed there.
Phone numbers are rejected; there is no phone allowlist.

The report is file paths and counts. Matched text is never printed.

Fix: delete the address or number. Add a public organization mailbox to
checks/contact-allowlist.txt only when it is that organization's published
contact. Do not commit a home address or a family circumstance.
"""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
import tempfile
from pathlib import Path

EMAIL_RE = re.compile(r"[A-Za-z0-9][A-Za-z0-9._%+-]*@[A-Za-z0-9][A-Za-z0-9.-]*\.[A-Za-z]{2,}")
# Separators stay on one line: a version at a line end plus a date below is not a phone number.
PHONE_INTL_RE = re.compile(r"(?<!\w)\+(?!0)\d{1,3}(?:[ \t.\-]\d{2,4}){2,3}(?!\d)")
PHONE_LOCAL_RE = re.compile(r"(?<!\d)(?:\+84|0)(?:[ \t.\-]?\d){8,10}(?!\d)")
TEXT_EXT = {".md", ".json", ".csv", ".py", ".sh", ".txt", ".html", ".yml", ".yaml", ".css", ".js", ".mjs"}
# SSH remote form in old push snippets, not a mailbox.
IGNORED_EMAILS = {"git@github.com"}
FREEMAIL = {
    "gmail.com",
    "googlemail.com",
    "yahoo.com",
    "yahoo.com.vn",
    "hotmail.com",
    "outlook.com",
    "live.com",
    "icloud.com",
    "me.com",
    "proton.me",
    "protonmail.com",
    "aol.com",
}
FIX = (
    "Fix: delete the address or phone number. A public organization mailbox "
    "can be added, exactly, to checks/contact-allowlist.txt. Freemail domains "
    "cannot be allowlisted. Do not commit a home address or a family circumstance."
)


def allowlist_path(explicit: str | None) -> Path:
    if explicit:
        return Path(explicit)
    return Path(__file__).resolve().with_name("contact-allowlist.txt")


def load_allowlist(path: Path):
    """Return (addresses, errors). Errors are for a freemail entry. No address is echoed."""
    addresses = set()
    errors = []
    if not path.is_file():
        return addresses, [f"  FAIL missing allowlist {path.name}. {FIX}"]
    for raw in path.read_text().splitlines():
        line = raw.split("#", 1)[0].strip().lower()
        if not line:
            continue
        if "@" not in line or EMAIL_RE.fullmatch(line) is None:
            errors.append(f"  FAIL allowlist line is not an exact mailbox ({path.name}). {FIX}")
            continue
        domain = line.rsplit("@", 1)[1]
        if domain in FREEMAIL:
            errors.append(f"  FAIL allowlist rejects freemail domain {domain}. {FIX}")
            continue
        addresses.add(line)
    return addresses, errors


def iter_text_files(root: Path):
    inside = False
    try:
        subprocess.check_output(["git", "-C", str(root), "rev-parse", "--is-inside-work-tree"], stderr=subprocess.DEVNULL)
        inside = True
    except (subprocess.CalledProcessError, FileNotFoundError):
        inside = False
    if inside:
        names = subprocess.check_output(["git", "-C", str(root), "ls-files"], text=True).splitlines()
        for name in names:
            path = root / name
            if path.suffix.lower() in TEXT_EXT and path.is_file():
                yield path
        return
    for path in root.rglob("*"):
        if path.is_file() and path.suffix.lower() in TEXT_EXT:
            yield path


def scan(root: Path, addresses: set):
    """Return {relative path: (email_count, phone_count)} for hits outside the allowlist."""
    findings = {}
    for path in iter_text_files(root):
        try:
            text = path.read_text(errors="ignore")
        except OSError:
            continue
        emails = [
            m.group(0).lower()
            for m in EMAIL_RE.finditer(text)
            if m.group(0).lower() not in addresses and m.group(0).lower() not in IGNORED_EMAILS
        ]
        phones = PHONE_INTL_RE.findall(text) + PHONE_LOCAL_RE.findall(text)
        if emails or phones:
            rel = str(path.relative_to(root))
            findings[rel] = (len(emails), len(phones))
    return findings


def format_findings(findings):
    lines = []
    for rel in sorted(findings):
        emails, phones = findings[rel]
        bits = []
        if emails:
            bits.append(f"emails={emails}")
        if phones:
            bits.append(f"phones={phones}")
        lines.append(f"  {rel}  {' '.join(bits)}")
    lines.append(f"  {len(findings)} file(s). {FIX}")
    return lines


def self_test():
    secret_email = "ada.lovelace" + "@" + "example.com"
    freemail = "ada" + "@" + "gmail.com"
    org = "desk" + "@" + "example.org"
    secret_phone = "+1" + " 555" + " 010 0199"
    local_phone = "09" + "12345678"
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        allow = root / "allow.txt"
        allow.write_text(org + "\n" + freemail + "\n")
        _, errors = load_allowlist(allow)
        if not any("freemail domain gmail.com" in e for e in errors):
            raise SystemExit("self-test: freemail allowlist entry was accepted")
        allow.write_text("# org contact\n" + org + "\n")
        addresses, errors = load_allowlist(allow)
        if errors or org not in addresses:
            raise SystemExit("self-test: organization mailbox was rejected")
        (root / "ok.md").write_text("Write to " + org + " about the form.\n")
        (root / "tz.md").write_text(
            "created_at Sat Oct 24 03:44:26 +0000 2026\n"
            "version 30fad5ed-fd7f-42b6-80b5-e60bbc15533c\n"
            "git remote add origin git@github.com:example/repo.git\n"
            "newest: v1.0.1344\n2026-12-14 4\n"
        )
        (root / "bad.md").write_text("ping " + secret_email + " or " + secret_phone + " or " + local_phone + "\n")
        findings = scan(root, addresses)
        if "ok.md" in findings or "tz.md" in findings or "allow.txt" in findings:
            raise SystemExit("self-test: safe files were flagged: " + ",".join(findings))
        if findings.get("bad.md") != (1, 2):
            raise SystemExit(f"self-test: expected bad.md emails=1 phones=2, got {findings.get('bad.md')}")
        rendered = "\n".join(format_findings(findings))
        for secret in (secret_email, secret_phone, local_phone, "555", "ada.lovelace"):
            if secret in rendered:
                raise SystemExit("self-test: report leaked a matched value")


def main(argv):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", default=".")
    parser.add_argument("--allowlist", default=None)
    parser.add_argument("--skip-self-test", action="store_true")
    args = parser.parse_args(argv)
    if not args.skip_self_test:
        self_test()
    addresses, errors = load_allowlist(allowlist_path(args.allowlist))
    findings = {} if errors else scan(Path(args.root), addresses)
    if errors or findings:
        print("personal_contact FAIL")
        print("\n".join(errors + (format_findings(findings) if findings else [])))
        return 1
    print("  personal_contact ok files_with_hits=0")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
