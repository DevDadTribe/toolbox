#!/usr/bin/env python3
"""Sync one canonical review rule section across agent start-up files.

Safe by default: runs in --plan (read-only) mode unless --apply or --verify is passed.
Before writing any file:
  - validates the rule file and every target file up front (no partial runs)
  - resolves symlinks so linked rule files stay linked and update the real target
  - refuses unclosed code fences, duplicate sections, or overwriting an existing backup
  - preserves raw line endings and proves byte-for-byte that everything outside the section
    stayed identical before finalizing
"""

from __future__ import annotations

import argparse
import datetime as dt
import difflib
import hashlib
import json
import os
import re
import shutil
import sys
import tempfile
from dataclasses import dataclass
from pathlib import Path

DEFAULT_TARGETS = [
    "~/.claude/CLAUDE.md",
    "~/.codex/AGENTS.md",
    "~/.gemini/GEMINI.md",
    "~/.grok/AGENTS.md",
]

# Matches CommonMark fenced code openings even when indented or inside a list/blockquote item.
# Backtick info strings cannot contain another backtick, so inline triple-backtick spans like
# ```code``` on one line are never misread as opening a fenced block.
FENCE_OPEN_BT_RE = re.compile(
    r"^[ \t]*(?:>[ \t]*)*(?:(?:[-+*]|\d+[.)])[ \t]+)?[ \t]*(`{3,})([^`]*)$"
)
FENCE_OPEN_TILDE_RE = re.compile(
    r"^[ \t]*(?:>[ \t]*)*(?:(?:[-+*]|\d+[.)])[ \t]+)?[ \t]*(~{3,})(.*)$"
)
FENCE_CLOSE_RE = re.compile(r"^[ \t]*(?:>[ \t]*)*(`{3,}|~{3,})[ \t]*$")
ATX_H1_H2_RE = re.compile(r"^(#{1,2})[ \t]+(.+?)[ \t]*#*[ \t]*$")
SETEXT_UNDERLINE_RE = re.compile(r"^[ \t]{0,3}(=+|-+)[ \t]*$")


@dataclass
class Heading:
    line_idx: int
    end_line_idx: int  # exclusive (2 lines for Setext, 1 line for ATX)
    level: int
    title_line: str


@dataclass
class SectionSpan:
    start_byte: int
    end_byte: int
    heading_line: str


def fingerprint(text: str) -> str:
    """Short SHA-256 fingerprint of a normalized markdown section."""
    normalized = text.replace("\r\n", "\n").strip() + "\n"
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()[:12]


def detect_eol(raw: bytes) -> bytes:
    crlf = raw.count(b"\r\n")
    lf_only = raw.count(b"\n") - crlf
    return b"\r\n" if crlf > lf_only else b"\n"


def convert_eol(text: str, eol: bytes) -> bytes:
    lf = text.replace("\r\n", "\n").replace("\r", "\n")
    if eol == b"\r\n":
        lf = lf.replace("\n", "\r\n")
    return lf.encode("utf-8")


def parse_top_headings(raw_bytes: bytes) -> tuple[list[bytes], list[int], list[Heading]]:
    """Split raw bytes into lines with byte offsets and extract all H1/H2 headings outside fences.

    Raises ValueError if the file is not valid UTF-8 or contains an unclosed fenced code block.
    """
    try:
        raw_bytes.decode("utf-8")
    except UnicodeDecodeError as err:
        raise ValueError(f"file is not valid UTF-8: {err}") from err

    raw_lines = raw_bytes.splitlines(keepends=True)
    offsets: list[int] = []
    pos = 0
    for line in raw_lines:
        offsets.append(pos)
        pos += len(line)
    offsets.append(pos)

    text_lines = [line.decode("utf-8").rstrip("\r\n") for line in raw_lines]
    headings: list[Heading] = []
    fence: tuple[str, int, int] | None = None  # (char, length, start_line_1based)

    idx = 0
    # Skip leading YAML frontmatter so its closing `---` is never misread as a Setext heading.
    if text_lines and text_lines[0].strip() == "---":
        for end_fm in range(1, len(text_lines)):
            if text_lines[end_fm].strip() in ("---", "..."):
                idx = end_fm + 1
                break

    while idx < len(text_lines):
        line = text_lines[idx]
        if fence is not None:
            close = FENCE_CLOSE_RE.match(line)
            if close:
                marker = close.group(1)
                if marker[0] == fence[0] and len(marker) >= fence[1]:
                    fence = None
            idx += 1
            continue

        open_bt = FENCE_OPEN_BT_RE.match(line)
        if open_bt:
            marker = open_bt.group(1)
            fence = (marker[0], len(marker), idx + 1)
            idx += 1
            continue

        open_tilde = FENCE_OPEN_TILDE_RE.match(line)
        if open_tilde:
            marker = open_tilde.group(1)
            fence = (marker[0], len(marker), idx + 1)
            idx += 1
            continue

        atx = ATX_H1_H2_RE.match(line)
        if atx:
            headings.append(
                Heading(
                    line_idx=idx,
                    end_line_idx=idx + 1,
                    level=len(atx.group(1)),
                    title_line=line,
                )
            )
            idx += 1
            continue

        # Setext H1 (===) or H2 (---) heading: non-blank paragraph line followed by underline.
        if (
            line.strip()
            and not re.match(r"^[ \t]{0,3}(?:>|[-+*][ \t]+|\d+[.)][ \t]+|#)", line)
            and idx + 1 < len(text_lines)
        ):
            underline = SETEXT_UNDERLINE_RE.match(text_lines[idx + 1])
            if underline:
                level = 1 if underline.group(1).startswith("=") else 2
                headings.append(
                    Heading(
                        line_idx=idx,
                        end_line_idx=idx + 2,
                        level=level,
                        title_line=line.strip(),
                    )
                )
                idx += 2
                continue

        idx += 1

    if fence is not None:
        raise ValueError(f"unclosed code fence starting on line {fence[2]}")

    return raw_lines, offsets, headings


def find_section_spans(raw_bytes: bytes, heading_prefix: str) -> tuple[list[SectionSpan], list[Heading]]:
    """Return all byte spans for H2 sections whose heading line starts with heading_prefix."""
    _, offsets, headings = parse_top_headings(raw_bytes)
    prefix_title = heading_prefix[3:].strip() if heading_prefix.startswith("## ") else heading_prefix

    spans: list[SectionSpan] = []
    for pos_idx, heading in enumerate(headings):
        matches_atx = heading.level == 2 and heading.title_line.startswith(heading_prefix)
        matches_setext = (
            heading.level == 2
            and heading.end_line_idx - heading.line_idx == 2
            and heading.title_line.startswith(prefix_title)
        )
        if not (matches_atx or matches_setext):
            continue

        next_line = headings[pos_idx + 1].line_idx if pos_idx + 1 < len(headings) else len(offsets) - 1
        spans.append(
            SectionSpan(
                start_byte=offsets[heading.line_idx],
                end_byte=offsets[next_line],
                heading_line=heading.title_line,
            )
        )
    return spans, headings


def load_rule(rule_path: Path, heading_prefix: str) -> str:
    if not rule_path.is_file():
        raise ValueError(f"Rule file not found: {rule_path}")
    raw_bytes = rule_path.read_bytes()
    _, _, headings = parse_top_headings(raw_bytes)
    raw = raw_bytes.decode("utf-8").replace("\r\n", "\n").replace("\r", "\n").strip()
    if not raw:
        raise ValueError(f"Rule file is empty: {rule_path}")
    first_line = raw.splitlines()[0]
    if not first_line.startswith(heading_prefix):
        raise ValueError(
            f"Rule file must start with heading prefix '{heading_prefix}', got: {first_line!r}"
        )
    if len(headings) != 1 or headings[0].line_idx != 0 or headings[0].level != 2:
        raise ValueError(
            f"Rule file must contain exactly one top-level H2 heading on line 1 (found {len(headings)} H1/H2 headings)."
        )
    return raw + "\n"


def split_trailing_blank_lines(section_bytes: bytes) -> tuple[bytes, bytes]:
    """Separate trailing blank lines at the end of a section so original spacing before the next heading is kept."""
    lines = section_bytes.splitlines(keepends=True)
    cut = len(lines)
    while cut > 0 and lines[cut - 1].strip() == b"":
        cut -= 1
    return b"".join(lines[:cut]), b"".join(lines[cut:])


def plan_target(
    original_bytes: bytes,
    rule_text: str,
    heading_prefix: str,
    append_missing: bool,
) -> dict[str, object]:
    spans, orig_headings = find_section_spans(original_bytes, heading_prefix)
    if len(spans) > 1:
        raise ValueError(
            f"found {len(spans)} sections starting with '{heading_prefix}'; resolve duplicates first"
        )

    eol = detect_eol(original_bytes)
    rule_fp = fingerprint(rule_text)
    rule_bytes = convert_eol(rule_text, eol)

    if not spans:
        if not append_missing:
            return {
                "status": "missing-section",
                "updated_bytes": None,
                "before_fp": "",
                "after_fp": "",
                "matched_heading": "",
                "diff": "",
                "before_slice": original_bytes,
                "after_slice": b"",
                "expected_other_headings": len(orig_headings),
                "was_appended": False,
            }
        # Preserve original bytes exactly; append only separator + rule.
        if not original_bytes:
            sep = b""
        elif original_bytes.endswith(eol + eol):
            sep = b""
        elif original_bytes.endswith(eol):
            sep = eol
        else:
            sep = eol + eol
        updated_bytes = original_bytes + sep + rule_bytes
        diff_text = "".join(
            difflib.unified_diff(
                [],
                rule_text.splitlines(keepends=True),
                fromfile="existing",
                tofile="replacement",
            )
        )
        return {
            "status": "would-append",
            "updated_bytes": updated_bytes,
            "before_fp": "",
            "after_fp": rule_fp,
            "matched_heading": "(appended at end of file)",
            "diff": diff_text,
            "before_slice": original_bytes,
            "after_slice": b"",
            "expected_other_headings": len(orig_headings),
            "was_appended": True,
        }

    span = spans[0]
    before_slice = original_bytes[: span.start_byte]
    section_full = original_bytes[span.start_byte : span.end_byte]
    after_slice = original_bytes[span.end_byte :]

    existing_body, trailing_blanks = split_trailing_blank_lines(section_full)
    # Keep exact trailing blank lines between this section and the following section.
    # If there is a following section and no blank line separated them, keep exact original bytes (empty trailing_blanks)
    # unless the existing body lacked a final newline.
    replacement_chunk = rule_bytes + trailing_blanks
    if after_slice and not trailing_blanks and not existing_body.endswith((b"\n", b"\r\n")):
        replacement_chunk = rule_bytes

    updated_bytes = before_slice + replacement_chunk + after_slice
    existing_text = existing_body.decode("utf-8").replace("\r\n", "\n")
    existing_fp = fingerprint(existing_text)

    if existing_fp == rule_fp and updated_bytes == original_bytes:
        return {
            "status": "unchanged",
            "updated_bytes": None,
            "before_fp": existing_fp,
            "after_fp": existing_fp,
            "matched_heading": span.heading_line,
            "diff": "",
            "before_slice": before_slice,
            "after_slice": after_slice,
            "expected_other_headings": len(orig_headings) - 1,
            "was_appended": False,
        }

    diff_text = "".join(
        difflib.unified_diff(
            (existing_text.rstrip("\n") + "\n").splitlines(keepends=True),
            rule_text.splitlines(keepends=True),
            fromfile=f"existing ({span.heading_line})",
            tofile="replacement",
        )
    )
    return {
        "status": "would-update",
        "updated_bytes": updated_bytes,
        "before_fp": existing_fp,
        "after_fp": rule_fp,
        "matched_heading": span.heading_line,
        "diff": diff_text,
        "before_slice": before_slice,
        "after_slice": after_slice,
        "expected_other_headings": len(orig_headings) - 1,
        "was_appended": False,
    }


def verify_byte_exact_outside(
    updated_bytes: bytes,
    before_slice: bytes,
    after_slice: bytes,
    heading_prefix: str,
    expected_other_headings: int,
    expected_fp: str,
) -> bool:
    """Prove byte-for-byte that bytes before and after the section are identical and heading count is preserved."""
    if not updated_bytes.startswith(before_slice):
        return False
    if after_slice and not updated_bytes.endswith(after_slice):
        return False
    middle_end = len(updated_bytes) - len(after_slice)
    if middle_end < len(before_slice):
        return False

    spans, new_headings = find_section_spans(updated_bytes, heading_prefix)
    if len(spans) != 1:
        return False
    if len(new_headings) != expected_other_headings + 1:
        return False

    span = spans[0]
    if span.start_byte < len(before_slice) or span.end_byte != middle_end:
        return False
    # For appended sections, only separator newlines may sit between before_slice and span.start_byte.
    between = updated_bytes[len(before_slice) : span.start_byte]
    if between.strip(b"\r\n") != b"":
        return False

    written_fp = fingerprint(updated_bytes[span.start_byte : span.end_byte].decode("utf-8"))
    return written_fp == expected_fp


def create_exclusive_backup(source: Path, backup_path: Path) -> None:
    """Create a backup without ever overwriting an existing backup file."""
    data = source.read_bytes()
    flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL
    try:
        fd = os.open(backup_path, flags, 0o600)
    except FileExistsError as err:
        raise FileExistsError(f"backup already exists: {backup_path}") from err
    try:
        with os.fdopen(fd, "wb") as handle:
            handle.write(data)
        shutil.copystat(source, backup_path)
    except Exception:
        backup_path.unlink(missing_ok=True)
        raise


def atomic_write_bytes(real_target: Path, content: bytes) -> None:
    fd, tmp_name = tempfile.mkstemp(prefix=".sync-rule-", dir=str(real_target.parent))
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "wb") as handle:
            handle.write(content)
        shutil.copymode(real_target, tmp_path)
        os.replace(tmp_path, real_target)
    except Exception:
        tmp_path.unlink(missing_ok=True)
        raise


def resolve_targets(raw_targets: list[str]) -> list[tuple[Path, Path]]:
    """Return (display_path, real_path) pairs, deduplicating targets that resolve to the same file."""
    seen_real: set[Path] = set()
    resolved: list[tuple[Path, Path]] = []
    for raw in raw_targets:
        display = Path(raw).expanduser()
        real = display.resolve() if display.exists() else display
        if display.exists():
            if real in seen_real:
                continue
            seen_real.add(real)
        resolved.append((display, real))
    return resolved


def parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Sync one review rule section across agent start-up files with backups and byte-exact verification."
    )
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--plan", action="store_true", help="Preview matched headings and diffs without writing (default).")
    mode.add_argument("--apply", action="store_true", help="Back up files, replace only the section, and verify byte-exact outside preservation.")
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
        help="Override backup suffix (default: .bak-YYYYMMDD-HHMMSS). Refuses to overwrite an existing backup.",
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

    target_pairs = resolve_targets(args.targets or DEFAULT_TARGETS)

    rule_text: str | None = None
    rule_fp: str | None = None
    if args.rule is not None:
        try:
            rule_text = load_rule(args.rule.expanduser(), args.heading)
            rule_fp = fingerprint(rule_text)
        except (ValueError, OSError) as err:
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
        for display, real in target_pairs:
            if not real.is_file():
                results.append({"path": str(display), "real_path": str(real), "status": "missing-file", "fingerprint": ""})
                continue
            existing_count += 1
            try:
                raw_bytes = real.read_bytes()
                spans, _ = find_section_spans(raw_bytes, args.heading)
            except (ValueError, OSError) as err:
                results.append({"path": str(display), "real_path": str(real), "status": f"error: {err}", "fingerprint": ""})
                exit_code = 1
                continue
            if len(spans) == 0:
                results.append({"path": str(display), "real_path": str(real), "status": "missing-section", "fingerprint": ""})
                exit_code = 1
                continue
            if len(spans) > 1:
                results.append({"path": str(display), "real_path": str(real), "status": "duplicate-section", "fingerprint": ""})
                exit_code = 1
                continue
            fp = fingerprint(raw_bytes[spans[0].start_byte : spans[0].end_byte].decode("utf-8"))
            seen_fps.add(fp)
            status = "mismatch" if (rule_fp is not None and fp != rule_fp) else "ok"
            if status == "mismatch":
                exit_code = 1
            results.append({"path": str(display), "real_path": str(real), "status": status, "fingerprint": fp, "matched_heading": spans[0].heading_line})

        if existing_count == 0:
            exit_code = 1
        elif len(seen_fps) > 1:
            exit_code = 1
            for row in results:
                if row["status"] == "ok":
                    row["status"] = "drift"
    else:
        assert rule_text is not None and rule_fp is not None
        # Phase 1: pre-flight every target before writing anything so one bad file never causes a partial update.
        staged: list[tuple[Path, Path, bytes | None, dict[str, object] | None, str | None]] = []
        preflight_failed = False

        for display, real in target_pairs:
            if not real.is_file():
                staged.append((display, real, None, None, None))
                continue
            try:
                original_bytes = real.read_bytes()
                plan = plan_target(original_bytes, rule_text, args.heading, args.append_missing)
            except (ValueError, OSError) as err:
                staged.append((display, real, None, None, f"error: {err}"))
                preflight_failed = True
                continue

            if args.apply and plan["updated_bytes"] is not None:
                backup_path = real.with_name(real.name + stamp)
                if backup_path.exists():
                    staged.append((display, real, original_bytes, plan, f"error: backup already exists: {backup_path}"))
                    preflight_failed = True
                    continue
                if not verify_byte_exact_outside(
                    plan["updated_bytes"],  # type: ignore[arg-type]
                    plan["before_slice"],  # type: ignore[arg-type]
                    plan["after_slice"],  # type: ignore[arg-type]
                    args.heading,
                    plan["expected_other_headings"],  # type: ignore[arg-type]
                    rule_fp,
                ):
                    staged.append((display, real, original_bytes, plan, "error: pre-write byte-exact verification failed"))
                    preflight_failed = True
                    continue

            staged.append((display, real, original_bytes, plan, None))

        if preflight_failed:
            exit_code = 1

        # Phase 2: emit plan or apply writes (only if all preflight checks passed).
        for display, real, original_bytes, plan, err_msg in staged:
            if err_msg is not None:
                results.append({"path": str(display), "real_path": str(real), "status": err_msg, "before": "", "after": ""})
                continue
            if plan is None:
                results.append({"path": str(display), "real_path": str(real), "status": "missing-file", "before": "", "after": ""})
                continue

            updated_bytes = plan["updated_bytes"]
            if args.plan or preflight_failed or updated_bytes is None:
                status = str(plan["status"])
                if args.apply and preflight_failed and updated_bytes is not None:
                    status = "aborted (preflight)"
                results.append(
                    {
                        "path": str(display),
                        "real_path": str(real),
                        "status": status,
                        "before": str(plan["before_fp"]),
                        "after": str(plan["after_fp"]),
                        "matched_heading": str(plan["matched_heading"]),
                        "diff": str(plan["diff"]),
                    }
                )
                continue

            backup_path = real.with_name(real.name + stamp)
            try:
                create_exclusive_backup(real, backup_path)
                atomic_write_bytes(real, updated_bytes)  # type: ignore[arg-type]
                reread = real.read_bytes()
                if not verify_byte_exact_outside(
                    reread,
                    plan["before_slice"],  # type: ignore[arg-type]
                    plan["after_slice"],  # type: ignore[arg-type]
                    args.heading,
                    plan["expected_other_headings"],  # type: ignore[arg-type]
                    rule_fp,
                ):
                    shutil.copy2(backup_path, real)
                    raise RuntimeError("post-write byte-exact verification failed; restored backup")
            except Exception as err:
                results.append(
                    {
                        "path": str(display),
                        "real_path": str(real),
                        "status": f"error: {err}",
                        "before": str(plan["before_fp"]),
                        "after": str(plan["before_fp"]),
                        "backup": str(backup_path),
                    }
                )
                exit_code = 1
                continue

            results.append(
                {
                    "path": str(display),
                    "real_path": str(real),
                    "status": "appended" if plan["was_appended"] else "updated",
                    "before": str(plan["before_fp"]),
                    "after": rule_fp,
                    "matched_heading": str(plan["matched_heading"]),
                    "backup": str(backup_path),
                    "rest": "unchanged (byte-exact)",
                }
            )

    if args.as_json:
        print(
            json.dumps(
                {
                    "mode": "verify" if args.verify else ("apply" if args.apply else "plan"),
                    "rule_fingerprint": rule_fp,
                    "results": results,
                },
                indent=2,
            )
        )
    else:
        if rule_fp:
            print(f"Rule fingerprint: {rule_fp}")
        for row in results:
            link_note = f" -> {row['real_path']}" if row.get("real_path") and row["real_path"] != row["path"] else ""
            if args.verify:
                fp_display = row["fingerprint"] or "-"
                print(f"{row['status']:<20} {fp_display:<12} {row['path']}{link_note}")
            else:
                before = row.get("before") or "-"
                after = row.get("after") or "-"
                extra = f" (backup: {row['backup']}, rest: {row['rest']})" if "backup" in row and "rest" in row else ""
                print(f"{row['status']:<20} {before:<12} -> {after:<12} {row['path']}{link_note}{extra}")
                if args.plan and row.get("matched_heading"):
                    print(f"  matched heading: {row['matched_heading']}")
                if args.plan and row.get("diff"):
                    for diff_line in row["diff"].splitlines():
                        print(f"  {diff_line}")
    return exit_code


if __name__ == "__main__":
    sys.exit(main())
