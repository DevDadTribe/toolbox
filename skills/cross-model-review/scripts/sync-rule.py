#!/usr/bin/env python3
"""Sync one canonical review rule section across agent start-up files.

Safe by default: runs in --plan (read-only) mode unless --apply or --verify is passed.
Before writing any file, creates a timestamped backup, swaps only the targeted H2 section,
and proves byte-for-byte that everything outside that section did not change.
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import os
import re
import shutil
import sys
import tempfile
from pathlib import Path

DEFAULT_TARGETS = [
    "~/.claude/CLAUDE.md",
    "~/.codex/AGENTS.md",
    "~/.gemini/GEMINI.md",
    "~/.grok/AGENTS.md",
]

FENCE_RE = re.compile(r"^[ \t]{0,3}(`{3,}|~{3,})")


def fingerprint(text: str) -> str:
    """Short SHA-256 fingerprint of a normalized markdown section."""
    normalized = text.replace("\r\n", "\n").strip() + "\n"
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()[:12]


def find_sections(text: str, heading_prefix: str) -> list[tuple[int, int]]:
    """Return (start_offset, end_offset) spans for every H2 section matching heading_prefix.

    Ignores headings inside fenced code blocks so code examples cannot split a section.
    """
    lines = text.splitlines(keepends=True)
    offsets: list[int] = []
    pos = 0
    for line in lines:
        offsets.append(pos)
        pos += len(line)
    offsets.append(pos)

    fence: tuple[str, int] | None = None
    h2_starts: list[int] = []
    h1_or_h2_starts: list[int] = []

    for idx, raw in enumerate(lines):
        stripped = raw.rstrip("\r\n")
        if fence is not None:
            close_match = re.match(r"^[ \t]{0,3}(`{3,}|~{3,})[ \t]*$", stripped)
            if close_match:
                marker = close_match.group(1)
                if marker[0] == fence[0] and len(marker) >= fence[1]:
                    fence = None
            continue

        open_match = FENCE_RE.match(stripped)
        if open_match:
            marker = open_match.group(1)
            fence = (marker[0], len(marker))
            continue

        if re.match(r"^#{1,2} ", stripped):
            h1_or_h2_starts.append(idx)
            if stripped.startswith(heading_prefix):
                h2_starts.append(idx)

    spans: list[tuple[int, int]] = []
    for start_idx in h2_starts:
        end_idx = len(lines)
        for boundary in h1_or_h2_starts:
            if boundary > start_idx:
                end_idx = boundary
                break
        spans.append((offsets[start_idx], offsets[end_idx]))
    return spans


def load_rule(rule_path: Path, heading_prefix: str) -> str:
    if not rule_path.is_file():
        raise ValueError(f"Rule file not found: {rule_path}")
    raw = rule_path.read_text(encoding="utf-8").replace("\r\n", "\n").strip()
    if not raw:
        raise ValueError(f"Rule file is empty: {rule_path}")
    first_line = raw.splitlines()[0]
    if not first_line.startswith(heading_prefix):
        raise ValueError(
            f"Rule file must start with heading prefix '{heading_prefix}', got: {first_line!r}"
        )
    return raw + "\n"


def build_updated_content(
    original: str,
    rule_text: str,
    heading_prefix: str,
    append_missing: bool,
) -> tuple[str, str | None, str]:
    """Return (status, updated_text_or_None, existing_fingerprint_or_empty)."""
    normalized = original.replace("\r\n", "\n")
    spans = find_sections(normalized, heading_prefix)
    if len(spans) > 1:
        raise ValueError(
            f"Found {len(spans)} sections starting with '{heading_prefix}'; resolve duplicates first"
        )

    rule_fp = fingerprint(rule_text)
    if not spans:
        if not append_missing:
            return ("missing-section", None, "")
        prefix = normalized.rstrip("\n")
        updated = (prefix + "\n\n" if prefix else "") + rule_text
        return ("would-append", updated, "")

    start, end = spans[0]
    existing_section = normalized[start:end]
    existing_fp = fingerprint(existing_section)

    before = normalized[:start]
    after = normalized[end:]
    separator = "\n" if after else ""
    updated = before + rule_text + separator + after

    if existing_fp == rule_fp and updated == normalized:
        return ("unchanged", None, existing_fp)
    return ("would-update", updated, existing_fp)


def verify_outside_unchanged(
    original: str,
    updated: str,
    heading_prefix: str,
    was_appended: bool,
) -> bool:
    """Prove that every character outside the replaced/appended section stayed identical."""
    orig_norm = original.replace("\r\n", "\n")
    upd_norm = updated.replace("\r\n", "\n")
    upd_spans = find_sections(upd_norm, heading_prefix)
    if len(upd_spans) != 1:
        return False
    u_start, u_end = upd_spans[0]
    upd_before = upd_norm[:u_start]
    upd_after = upd_norm[u_end:]

    if was_appended:
        return upd_before.rstrip("\n") == orig_norm.rstrip("\n") and upd_after == ""

    orig_spans = find_sections(orig_norm, heading_prefix)
    if len(orig_spans) != 1:
        return False
    o_start, o_end = orig_spans[0]
    return (
        orig_norm[:o_start] == upd_before
        and orig_norm[o_end:].lstrip("\n") == upd_after.lstrip("\n")
    )


def atomic_write(target: Path, content: str) -> None:
    fd, tmp_name = tempfile.mkstemp(prefix=".sync-rule-", dir=str(target.parent))
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as handle:
            handle.write(content)
        shutil.copymode(target, tmp_path)
        os.replace(tmp_path, target)
    except Exception:
        tmp_path.unlink(missing_ok=True)
        raise


def parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Sync one review rule section across agent start-up files with backups and fingerprint verification."
    )
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--plan", action="store_true", help="Preview changes without modifying files (default).")
    mode.add_argument("--apply", action="store_true", help="Back up files, replace only the section, and verify the rest.")
    mode.add_argument("--verify", action="store_true", help="Read-only check that all existing targets match.")

    parser.add_argument("--rule", type=Path, help="Path to the markdown file containing the canonical rule section.")
    parser.add_argument(
        "--heading",
        default="## Independent reviews",
        help="H2 heading prefix identifying the section to swap (default: '## Independent reviews').",
    )
    parser.add_argument(
        "--target",
        action="append",
        dest="targets",
        help="Target file path (repeatable). Defaults to ~/.claude/CLAUDE.md, ~/.codex/AGENTS.md, ~/.gemini/GEMINI.md, ~/.grok/AGENTS.md.",
    )
    parser.add_argument(
        "--append-missing",
        action="store_true",
        help="With --plan or --apply, append the rule section to existing files that do not have it yet.",
    )
    parser.add_argument(
        "--backup-suffix",
        help="Override backup suffix (default: .bak-YYYYMMDD-HHMMSS).",
    )
    parser.add_argument("--json", action="store_true", dest="as_json", help="Emit JSON summary.")
    args = parser.parse_args(argv)
    if not (args.plan or args.apply or args.verify):
        args.plan = True
    return args


def main(argv: list[str] | None = None) -> int:
    args = parse_args(sys.argv[1:] if argv is None else argv)
    if not args.heading.startswith("## "):
        print("Error: --heading must start with '## '.", file=sys.stderr)
        return 2

    target_paths = [Path(t).expanduser() for t in (args.targets or DEFAULT_TARGETS)]

    rule_text: str | None = None
    rule_fp: str | None = None
    if args.rule is not None:
        try:
            rule_text = load_rule(args.rule.expanduser(), args.heading)
            rule_fp = fingerprint(rule_text)
        except ValueError as err:
            print(f"Error: {err}", file=sys.stderr)
            return 2
    elif args.plan or args.apply:
        print("Error: --rule is required for --plan and --apply.", file=sys.stderr)
        return 2

    stamp = args.backup_suffix or dt.datetime.now(dt.timezone.utc).strftime(".bak-%Y%m%d-%H%M%S")
    results: list[dict[str, str]] = []
    exit_code = 0

    if args.verify:
        seen_fps: set[str] = set()
        existing_count = 0
        for target in target_paths:
            if not target.is_file():
                results.append({"path": str(target), "status": "missing-file", "fingerprint": ""})
                continue
            existing_count += 1
            text = target.read_text(encoding="utf-8").replace("\r\n", "\n")
            spans = find_sections(text, args.heading)
            if len(spans) == 0:
                results.append({"path": str(target), "status": "missing-section", "fingerprint": ""})
                exit_code = 1
                continue
            if len(spans) > 1:
                results.append({"path": str(target), "status": "duplicate-section", "fingerprint": ""})
                exit_code = 1
                continue
            fp = fingerprint(text[spans[0][0] : spans[0][1]])
            seen_fps.add(fp)
            if rule_fp is not None and fp != rule_fp:
                status = "mismatch"
                exit_code = 1
            else:
                status = "ok"
            results.append({"path": str(target), "status": status, "fingerprint": fp})

        if existing_count == 0:
            exit_code = 1
        elif len(seen_fps) > 1:
            exit_code = 1
            for row in results:
                if row["status"] == "ok":
                    row["status"] = "drift"
    else:
        assert rule_text is not None and rule_fp is not None
        for target in target_paths:
            if not target.is_file():
                results.append({"path": str(target), "status": "missing-file", "before": "", "after": ""})
                continue
            original = target.read_text(encoding="utf-8")
            try:
                status, updated, old_fp = build_updated_content(
                    original, rule_text, args.heading, args.append_missing
                )
            except ValueError as err:
                results.append({"path": str(target), "status": f"error: {err}", "before": "", "after": ""})
                exit_code = 1
                continue

            if args.plan or updated is None:
                results.append(
                    {
                        "path": str(target),
                        "status": status,
                        "before": old_fp,
                        "after": rule_fp if updated is not None else old_fp,
                    }
                )
                continue

            was_appended = status == "would-append"
            if not verify_outside_unchanged(original, updated, args.heading, was_appended):
                results.append(
                    {
                        "path": str(target),
                        "status": "aborted: outside-section check failed",
                        "before": old_fp,
                        "after": old_fp,
                    }
                )
                exit_code = 1
                continue

            backup_path = target.with_name(target.name + stamp)
            shutil.copy2(target, backup_path)
            try:
                atomic_write(target, updated)
                reread = target.read_text(encoding="utf-8")
                if not verify_outside_unchanged(original, reread, args.heading, was_appended):
                    shutil.copy2(backup_path, target)
                    raise RuntimeError("post-write outside-section verification failed; restored backup")
                spans = find_sections(reread.replace("\r\n", "\n"), args.heading)
                written_fp = fingerprint(reread.replace("\r\n", "\n")[spans[0][0] : spans[0][1]])
                if written_fp != rule_fp:
                    shutil.copy2(backup_path, target)
                    raise RuntimeError("post-write fingerprint mismatch; restored backup")
            except Exception as err:
                results.append(
                    {
                        "path": str(target),
                        "status": f"error: {err}",
                        "before": old_fp,
                        "after": old_fp,
                        "backup": str(backup_path),
                    }
                )
                exit_code = 1
                continue

            results.append(
                {
                    "path": str(target),
                    "status": "appended" if was_appended else "updated",
                    "before": old_fp,
                    "after": written_fp,
                    "backup": str(backup_path),
                    "rest": "unchanged",
                }
            )

    if args.as_json:
        print(json.dumps({"mode": "verify" if args.verify else ("apply" if args.apply else "plan"), "rule_fingerprint": rule_fp, "results": results}, indent=2))
    else:
        if rule_fp:
            print(f"Rule fingerprint: {rule_fp}")
        for row in results:
            if args.verify:
                fp_display = row["fingerprint"] or "-"
                print(f"{row['status']:<18} {fp_display:<12} {row['path']}")
            else:
                before = row.get("before") or "-"
                after = row.get("after") or "-"
                extra = f" (backup: {row['backup']}, rest: {row['rest']})" if "backup" in row and "rest" in row else ""
                print(f"{row['status']:<18} {before:<12} -> {after:<12} {row['path']}{extra}")
    return exit_code


if __name__ == "__main__":
    sys.exit(main())
