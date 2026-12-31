#!/usr/bin/env python3
"""Sync one canonical review rule section across agent start-up files.

Safe by default: runs in --plan (read-only) mode unless --apply or --verify is passed.
Before writing any file:
  - validates the rule file, every target file, and write permissions up front
  - resolves symlinks so linked rule files stay linked and update the real target
  - refuses unclosed code fences, duplicate sections, or overwriting an existing backup
  - preserves raw line endings and proves byte-for-byte that everything outside the section
    stayed identical before finalizing, rolling back earlier files if any write fails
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

QUOTE_PREFIX_RE = re.compile(r"^(?: {0,3}>[ \t]?)*")
LIST_MARKER_RE = re.compile(r"^([ \t]{0,3})(?:[-+*]|\d{1,9}[.)])([ \t]+|$)")
# Backtick info strings cannot contain another backtick, so inline triple-backtick spans like
# ```code``` on one line are never misread as opening a fenced code block.
FENCE_BT_BODY_RE = re.compile(r"^(`{3,})([^`]*)$")
FENCE_TILDE_BODY_RE = re.compile(r"^(~{3,})(.*)$")
FENCE_CLOSE_BODY_RE = re.compile(r"^(`{3,}|~{3,})[ \t]*$")
ANY_ATX_HEADING_RE = re.compile(r"^ {0,3}#{1,6}(?:[ \t]|$)")
ATX_H1_H2_RE = re.compile(r"^ {0,3}(#{1,2})(?:[ \t]+(.*?)[ \t]*#*[ \t]*|[ \t]*)$")
SETEXT_UNDERLINE_RE = re.compile(r"^ {0,3}(=+|-+)[ \t]*$")
THEMATIC_BREAK_RE = re.compile(r"^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$")


@dataclass
class Heading:
    line_idx: int
    end_line_idx: int  # exclusive
    level: int
    title_line: str


@dataclass
class SectionSpan:
    start_byte: int
    end_byte: int
    heading_line: str


@dataclass
class FenceState:
    char: str
    length: int
    start_line: int  # 1-based
    quote_depth: int
    min_indent: int  # container baseline column (0 for top-level/quote, content col for list)
    in_list: bool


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


def split_quote_prefix(line: str) -> tuple[int, str]:
    match = QUOTE_PREFIX_RE.match(line)
    prefix = match.group(0) if match else ""
    return prefix.count(">"), line[len(prefix) :]


def leading_spaces(text: str) -> int:
    cols = 0
    for ch in text:
        if ch == " ":
            cols += 1
        elif ch == "\t":
            cols += 4 - (cols % 4)
        else:
            break
    return cols


def text_width(text: str) -> int:
    """Total display column width of a prefix (including list markers like '- ' or '1. ')."""
    cols = 0
    for ch in text:
        if ch == "\t":
            cols += 4 - (cols % 4)
        else:
            cols += 1
    return cols


def parse_top_headings(
    raw_bytes: bytes,
) -> tuple[list[bytes], list[int], list[Heading], list[tuple[int, int]]]:
    """Split raw bytes into lines with byte offsets and extract all H1/H2 headings outside fences.

    Returns (raw_lines, byte_offsets, headings, closed_fence_line_spans).
    Container-aware fence tracking refuses unclosed fences (including fences inside lists or
    blockquotes whose container ended before the fence closed) and prevents indented inner fences
    from prematurely closing outer fences.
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
    closed_fences: list[tuple[int, int]] = []  # (start_idx, end_idx inclusive)
    fence: FenceState | None = None
    para_start_idx: int | None = None
    in_list_item = False
    list_content_col = 0
    saw_blank_in_list = False

    idx = 0
    # Skip leading YAML frontmatter so its closing `---` is never misread as a Setext heading.
    if text_lines and text_lines[0].strip() == "---":
        for end_fm in range(1, len(text_lines)):
            if text_lines[end_fm].strip() in ("---", "..."):
                idx = end_fm + 1
                break

    while idx < len(text_lines):
        line = text_lines[idx]
        q_depth, rest = split_quote_prefix(line)
        indent = leading_spaces(rest)
        trimmed = rest.lstrip(" \t")

        if fence is not None:
            # If the blockquote container dropped away, the fence was never closed inside it.
            if q_depth < fence.quote_depth:
                raise ValueError(f"unclosed code fence starting on line {fence.start_line}")

            if trimmed:
                # If a list-contained fence sees a non-blank line outside its list indentation,
                # the list container ended without closing the fence.
                if fence.in_list and indent < fence.min_indent:
                    raise ValueError(f"unclosed code fence starting on line {fence.start_line}")

                # A closing fence must sit in the same container and within 0..3 spaces of the
                # container's baseline indent so an indented inner code block cannot close it.
                if q_depth == fence.quote_depth and indent <= fence.min_indent + 3:
                    close = FENCE_CLOSE_BODY_RE.match(trimmed)
                    if close:
                        marker = close.group(1)
                        if marker[0] == fence.char and len(marker) >= fence.length:
                            closed_fences.append((fence.start_line - 1, idx))
                            fence = None
                            idx += 1
                            continue
                    # Protect against a forgotten fence colliding with a later opener carrying a
                    # language info string (e.g. ```bash) at the same container level.
                    reopen_bt = FENCE_BT_BODY_RE.match(trimmed)
                    reopen_tl = FENCE_TILDE_BODY_RE.match(trimmed)
                    reopen = reopen_bt or reopen_tl
                    if reopen:
                        r_mark, r_info = reopen.group(1), reopen.group(2).strip()
                        if r_mark[0] == fence.char and len(r_mark) >= fence.length and r_info:
                            raise ValueError(
                                f"unclosed code fence starting on line {fence.start_line} (met new opener on line {idx + 1})"
                            )
            idx += 1
            continue

        # Blank line ends any open paragraph, but keeps list state alive so indented continuations
        # (fences, paragraphs, or `---` after a blank line inside a list) stay bound to the list.
        if not line.strip():
            para_start_idx = None
            if in_list_item:
                saw_blank_in_list = True
            idx += 1
            continue

        # Before handling a new non-blank line, update list continuation state.
        if in_list_item:
            if q_depth > 0 or indent < list_content_col:
                starts_block = bool(
                    q_depth > 0
                    or saw_blank_in_list
                    or ANY_ATX_HEADING_RE.match(line)
                    or THEMATIC_BREAK_RE.match(line)
                    or (indent <= 3 and (FENCE_BT_BODY_RE.match(trimmed) or FENCE_TILDE_BODY_RE.match(trimmed)))
                )
                if starts_block:
                    in_list_item = False
                    list_content_col = 0
                    saw_blank_in_list = False
            else:
                saw_blank_in_list = False

        # Check for a list item line (may also open a fenced code block directly, e.g. `- ```bash`).
        list_match = LIST_MARKER_RE.match(rest)
        if list_match:
            after_marker = rest[list_match.end() :]
            marker_col = text_width(rest[: list_match.end()])
            after_indent = leading_spaces(after_marker)
            after_trimmed = after_marker.lstrip(" \t")
            if after_indent <= 3:
                bt_open = FENCE_BT_BODY_RE.match(after_trimmed)
                tl_open = FENCE_TILDE_BODY_RE.match(after_trimmed)
                marker_hit = bt_open.group(1) if bt_open else (tl_open.group(1) if tl_open else None)
                if marker_hit:
                    fence = FenceState(
                        char=marker_hit[0],
                        length=len(marker_hit),
                        start_line=idx + 1,
                        quote_depth=q_depth,
                        min_indent=marker_col,
                        in_list=True,
                    )
                    para_start_idx = None
                    in_list_item = True
                    list_content_col = marker_col
                    saw_blank_in_list = False
                    idx += 1
                    continue
            para_start_idx = None
            in_list_item = True
            list_content_col = marker_col
            saw_blank_in_list = False
            idx += 1
            continue

        # Compute container baseline AFTER list state has been updated.
        opened_in_list = in_list_item
        base_col = list_content_col if in_list_item else 0

        # Check for fence opening at current container baseline (0..3 spaces inside container).
        if indent <= base_col + 3:
            bt_open = FENCE_BT_BODY_RE.match(trimmed)
            tl_open = FENCE_TILDE_BODY_RE.match(trimmed)
            marker_hit = bt_open.group(1) if bt_open else (tl_open.group(1) if tl_open else None)
            if marker_hit:
                fence = FenceState(
                    char=marker_hit[0],
                    length=len(marker_hit),
                    start_line=idx + 1,
                    quote_depth=q_depth,
                    min_indent=base_col,
                    in_list=opened_in_list,
                )
                para_start_idx = None
                idx += 1
                continue

        # Inside a blockquote: never a top-level heading.
        if q_depth > 0:
            para_start_idx = None
            idx += 1
            continue

        # ATX H1 or H2 heading (0..3 leading spaces, allows empty `#` / `##`).
        atx = ATX_H1_H2_RE.match(line)
        if atx:
            headings.append(
                Heading(
                    line_idx=idx,
                    end_line_idx=idx + 1,
                    level=len(atx.group(1)),
                    title_line=line.lstrip(" "),
                )
            )
            para_start_idx = None
            in_list_item = False
            list_content_col = 0
            saw_blank_in_list = False
            idx += 1
            continue

        # Setext H1 (===) or H2 (---) underline for an open top-level paragraph (never a list item).
        if para_start_idx is not None and not in_list_item:
            underline = SETEXT_UNDERLINE_RE.match(line)
            if underline:
                level = 1 if underline.group(1).startswith("=") else 2
                headings.append(
                    Heading(
                        line_idx=para_start_idx,
                        end_line_idx=idx + 1,
                        level=level,
                        title_line=text_lines[para_start_idx].strip(),
                    )
                )
                para_start_idx = None
                idx += 1
                continue

        # Thematic break (`---`, `***`, `___`) ends any paragraph/list item.
        if THEMATIC_BREAK_RE.match(line):
            para_start_idx = None
            in_list_item = False
            list_content_col = 0
            saw_blank_in_list = False
            idx += 1
            continue

        # Indented code block (4+ spaces outside a paragraph/list) does not start a paragraph.
        if para_start_idx is None and not in_list_item and indent >= 4:
            idx += 1
            continue

        # Regular paragraph line (only when not inside a list item).
        if not in_list_item and para_start_idx is None:
            para_start_idx = idx
        idx += 1

    if fence is not None:
        raise ValueError(f"unclosed code fence starting on line {fence.start_line}")

    return raw_lines, offsets, headings, closed_fences


def find_section_spans(raw_bytes: bytes, heading_prefix: str) -> tuple[list[SectionSpan], list[Heading]]:
    """Return all byte spans for H2 sections whose heading line starts with heading_prefix."""
    _, offsets, headings, _ = parse_top_headings(raw_bytes)
    prefix_title = heading_prefix[3:].strip() if heading_prefix.startswith("## ") else heading_prefix

    spans: list[SectionSpan] = []
    for pos_idx, heading in enumerate(headings):
        matches_atx = heading.level == 2 and heading.title_line.startswith(heading_prefix)
        matches_setext = (
            heading.level == 2
            and heading.end_line_idx - heading.line_idx >= 2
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
    _, _, headings, _ = parse_top_headings(raw_bytes)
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


def check_removed_section_independent(existing_body: bytes) -> None:
    """Verify the removed section slice on its own has exactly one heading and no unfenced extra headings."""
    _, _, sub_headings, closed_fences = parse_top_headings(existing_body)
    if len(sub_headings) > 1:
        raise ValueError(
            f"refusing replacement: removed span contains an extra heading ({sub_headings[1].title_line!r})"
        )
    lines = existing_body.decode("utf-8").splitlines()
    for line_idx in range(1, len(lines)):
        if ATX_H1_H2_RE.match(lines[line_idx]):
            inside_closed = any(start < line_idx < end for start, end in closed_fences)
            if not inside_closed:
                raise ValueError(
                    f"refusing replacement: removed span contains a heading-like line on section line {line_idx + 1}: {lines[line_idx].strip()!r}"
                )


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
    check_removed_section_independent(existing_body)

    replacement_chunk = rule_bytes + trailing_blanks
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
        # Phase 1: pre-flight every target (parsing, backup collision, directory writability) before writing anything.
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
                if not os.access(real.parent, os.W_OK | os.X_OK):
                    staged.append((display, real, original_bytes, plan, f"error: directory is not writable: {real.parent}"))
                    preflight_failed = True
                    continue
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

        # Phase 2: emit plan or apply writes with accurate rollback reporting if any write fails mid-batch.
        applied_history: list[tuple[Path, Path, dict[str, str]]] = []
        batch_failed = False

        for display, real, original_bytes, plan, err_msg in staged:
            if err_msg is not None:
                results.append({"path": str(display), "real_path": str(real), "status": err_msg, "before": "", "after": ""})
                continue
            if plan is None:
                results.append({"path": str(display), "real_path": str(real), "status": "missing-file", "before": "", "after": ""})
                continue

            updated_bytes = plan["updated_bytes"]
            if args.plan or preflight_failed or batch_failed or updated_bytes is None:
                status = str(plan["status"])
                if args.apply and (preflight_failed or batch_failed) and updated_bytes is not None:
                    status = "aborted (preflight)" if preflight_failed else "aborted (rolled back)"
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
            backup_created = False
            try:
                create_exclusive_backup(real, backup_path)
                backup_created = True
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
                    raise RuntimeError("post-write byte-exact verification failed")
                row = {
                    "path": str(display),
                    "real_path": str(real),
                    "status": "appended" if plan["was_appended"] else "updated",
                    "before": str(plan["before_fp"]),
                    "after": rule_fp,
                    "matched_heading": str(plan["matched_heading"]),
                    "backup": str(backup_path),
                    "rest": "unchanged (byte-exact)",
                }
                results.append(row)
                applied_history.append((real, backup_path, row))
            except Exception as err:
                current_status = f"error: {err}"
                current_after = str(plan["before_fp"])
                current_backup: str | None = None
                if backup_created and backup_path.exists():
                    try:
                        shutil.copy2(backup_path, real)
                        backup_path.unlink(missing_ok=True)
                    except OSError as cur_rb_err:
                        current_status = f"rollback-failed: {err} (restore error: {cur_rb_err})"
                        current_after = ""
                        current_backup = str(backup_path)
                # Roll back every earlier file updated in this batch and report exact outcome per row.
                for prev_real, prev_backup, prev_row in reversed(applied_history):
                    try:
                        shutil.copy2(prev_backup, prev_real)
                        prev_backup.unlink(missing_ok=True)
                        prev_row["status"] = "rolled-back"
                        prev_row["after"] = prev_row["before"]
                        prev_row.pop("backup", None)
                        prev_row.pop("rest", None)
                    except OSError as rb_err:
                        prev_row["status"] = f"rollback-failed: {rb_err}"
                        prev_row["backup"] = str(prev_backup)
                        prev_row.pop("rest", None)
                err_row: dict[str, str] = {
                    "path": str(display),
                    "real_path": str(real),
                    "status": current_status,
                    "before": str(plan["before_fp"]),
                    "after": current_after,
                }
                if current_backup is not None:
                    err_row["backup"] = current_backup
                results.append(err_row)
                exit_code = 1
                batch_failed = True
                continue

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
                extra = f" (backup: {row['backup']}, rest: {row['rest']})" if "backup" in row and "rest" in row else (
                    f" (backup: {row['backup']})" if "backup" in row else ""
                )
                print(f"{row['status']:<20} {before:<12} -> {after:<12} {row['path']}{link_note}{extra}")
                if args.plan and row.get("matched_heading"):
                    print(f"  matched heading: {row['matched_heading']}")
                if args.plan and row.get("diff"):
                    for diff_line in row["diff"].splitlines():
                        print(f"  {diff_line}")
    return exit_code


if __name__ == "__main__":
    sys.exit(main())
