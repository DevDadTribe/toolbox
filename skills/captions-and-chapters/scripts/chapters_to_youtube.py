#!/usr/bin/env python3
"""Turn a chapter map in frames into YouTube description lines, checked against YouTube's rules.

Input: a JSON file with "fps", "durationInFrames" (optional) and "chapters":
[{"title", "startFrame", "endFrame"?}]. A production manifest from the video-brief-script-shots
skill works as it is.

Checks: first chapter at 0:00, at least three chapters, each at least --min-seconds long (YouTube
asks for 10), starts in rising order, no gap or overlap when endFrame is given. Times are rounded
DOWN to whole seconds, as YouTube shows them. Optional --vtt writes a WebVTT chapters track.
Standard library only. Exit codes: 0 ok, 1 a rule failed, 2 bad input.
"""
import argparse
import json
import sys
from pathlib import Path


def clock(seconds):
    seconds = int(seconds)
    hours, rest = divmod(seconds, 3600)
    minutes, secs = divmod(rest, 60)
    return f"{hours}:{minutes:02d}:{secs:02d}" if hours else f"{minutes}:{secs:02d}"


def vtt_stamp(seconds):
    millis = int(round(seconds * 1000))
    hours, millis = divmod(millis, 3600000)
    minutes, millis = divmod(millis, 60000)
    secs, millis = divmod(millis, 1000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d}.{millis:03d}"


def main():
    parser = argparse.ArgumentParser(description="Chapter map in frames to YouTube description lines.")
    parser.add_argument("chapters", help="JSON with fps, chapters[] (title, startFrame, endFrame) and optional durationInFrames")
    parser.add_argument("--min-seconds", type=float, default=10.0, help="shortest chapter allowed (YouTube: 10)")
    parser.add_argument("--vtt", help="also write a WebVTT chapters track to this path")
    args = parser.parse_args()
    try:
        data = json.loads(Path(args.chapters).read_text(encoding="utf-8"))
        fps = float(data["fps"])
        chapters = sorted(data["chapters"], key=lambda c: c["startFrame"])
        total = data.get("durationInFrames") or (chapters[-1].get("endFrame") if chapters else None)
    except (OSError, ValueError, KeyError, TypeError, IndexError) as error:
        print(f"bad input: {error}", file=sys.stderr)
        return 2

    errors = []
    if len(chapters) < 3:
        errors.append(f"YouTube needs at least 3 chapters, found {len(chapters)}")
    if chapters and chapters[0]["startFrame"] != 0:
        errors.append("the first chapter must start at frame 0 (0:00)")
    if [c["startFrame"] for c in data["chapters"]] != [c["startFrame"] for c in chapters]:
        errors.append("chapters are not listed in rising order")

    lines, cues = [], []
    for index, chapter in enumerate(chapters):
        start = chapter["startFrame"] / fps
        if index + 1 < len(chapters):
            end_frame = chapters[index + 1]["startFrame"]
        else:
            end_frame = total if total else chapter.get("endFrame")
        if "endFrame" in chapter and index + 1 < len(chapters) and chapter["endFrame"] != end_frame:
            errors.append(f"gap or overlap after chapter {chapter['title']!r}")
        if end_frame is not None:
            length = (end_frame - chapter["startFrame"]) / fps
            if length < args.min_seconds:
                errors.append(f"chapter {chapter['title']!r} is {length:.1f} s, under {args.min_seconds} s")
            cues.append((start, end_frame / fps, chapter["title"]))
        shown = int(start)
        if index and shown <= int(chapters[index - 1]["startFrame"] / fps):
            errors.append(f"chapter {chapter['title']!r} rounds to the same second as the one before")
        lines.append(f"{clock(shown)} {chapter['title']}")

    print("\n".join(lines))
    if args.vtt and cues:
        body = "\n\n".join(f"{vtt_stamp(s)} --> {vtt_stamp(e)}\n{t}" for s, e, t in cues)
        Path(args.vtt).write_text("WEBVTT\n\n" + body + "\n", encoding="utf-8")
    print(json.dumps({"chapters": len(chapters), "errors": errors,
                      "note": "Times round down to whole seconds. Play every chapter link after upload."},
                     indent=2), file=sys.stderr)
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
