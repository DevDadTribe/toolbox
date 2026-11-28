#!/usr/bin/env python3
"""Turn word timings into SRT and/or WebVTT captions.

Input: a JSON file holding either a list of {"word", "start", "end"} (seconds), or Whisper-style
output {"segments": [{"words": [...]}]}. Correct the words to the approved script's screen
spelling before you run this; the script keeps the words exactly as given.

Rules applied: break at a pause or a sentence end, keep within --max-chars per line and
--max-lines per cue, keep each cue between --min-duration and --max-duration where the gaps
allow, clamp every end to the next cue's start, optionally snap to frames. Warns on reading
speed over --max-cps. Standard library only. Exit codes: 0 ok, 1 warnings, 2 bad input.
"""
import argparse
import json
import math
import sys
from pathlib import Path

SENTENCE_END = (".", "!", "?")
# Words a line should not end on: they belong with the word after them.
HOLD_WITH_NEXT = {"a", "an", "the", "your", "my", "our", "their", "to", "of", "and", "or", "in", "on", "at", "for", "with"}


def load_words(path):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    if isinstance(data, dict):
        data = [w for segment in data.get("segments", []) for w in segment.get("words", [])]
    words = []
    for item in data:
        text = str(item.get("word", "")).strip()
        if text:
            words.append({"word": text, "start": float(item["start"]), "end": float(item["end"])})
    if not words:
        raise ValueError("no words found")
    return words


def wrap(text, max_chars, max_lines):
    if len(text) <= max_chars or max_lines == 1:
        return [text]
    tokens = text.split(" ")
    best = None
    for cut in range(1, len(tokens)):
        top, bottom = " ".join(tokens[:cut]), " ".join(tokens[cut:])
        if len(top) <= max_chars and len(bottom) <= max_chars:
            score = abs(len(top) - len(bottom)) + (2 if len(bottom) > len(top) + 6 else 0)
            if tokens[cut - 1].lower() in HOLD_WITH_NEXT:
                score += 15
            if best is None or score < best[0]:
                best = (score, [top, bottom])
    return best[1] if best else [text]


def group(words, max_chars, max_lines, max_duration, min_duration, pause):
    limit = max_chars * max_lines
    cues, current = [], []
    for index, word in enumerate(words):
        if current:
            text = " ".join(w["word"] for w in current + [word])
            gap = word["start"] - current[-1]["end"]
            long_enough = current[-1]["end"] - current[0]["start"] >= min_duration
            sentence_done = current[-1]["word"].endswith(SENTENCE_END)
            fits = len(text) <= limit and len(wrap(text, max_chars, max_lines)) <= max_lines \
                and all(len(line) <= max_chars for line in wrap(text, max_chars, max_lines))
            if (not fits or gap >= pause or word["end"] - current[0]["start"] > max_duration
                    or (sentence_done and long_enough)):
                cues.append(current)
                current = []
        current.append(word)
    if current:
        cues.append(current)
    out = []
    for cue in cues:
        text = " ".join(w["word"] for w in cue)
        out.append({"start": cue[0]["start"], "end": cue[-1]["end"],
                    "lines": wrap(text, max_chars, max_lines), "text": text})
    return out


def finish(cues, min_duration, fps):
    for index, cue in enumerate(cues):
        next_start = cues[index + 1]["start"] if index + 1 < len(cues) else math.inf
        if cue["end"] - cue["start"] < min_duration:
            cue["end"] = min(cue["start"] + min_duration, next_start)
        cue["end"] = min(cue["end"], next_start)
        if fps:
            cue["start"] = round(cue["start"] * fps) / fps
            cue["end"] = round(cue["end"] * fps) / fps
    for index in range(len(cues) - 1):
        cues[index]["end"] = min(cues[index]["end"], cues[index + 1]["start"])
    return [c for c in cues if c["end"] > c["start"]]


def stamp(seconds, separator):
    millis = int(round(seconds * 1000))
    hours, millis = divmod(millis, 3600000)
    minutes, millis = divmod(millis, 60000)
    secs, millis = divmod(millis, 1000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d}{separator}{millis:03d}"


def to_srt(cues):
    blocks = [f"{i}\n{stamp(c['start'], ',')} --> {stamp(c['end'], ',')}\n" + "\n".join(c["lines"])
              for i, c in enumerate(cues, 1)]
    return "\n\n".join(blocks) + "\n"


def to_vtt(cues):
    blocks = [f"{stamp(c['start'], '.')} --> {stamp(c['end'], '.')}\n" + "\n".join(c["lines"])
              for c in cues]
    return "WEBVTT\n\n" + "\n\n".join(blocks) + "\n"


def main():
    parser = argparse.ArgumentParser(description="Turn word timings into SRT and/or WebVTT captions.")
    parser.add_argument("words", help="JSON word list, or Whisper-style output with segments[].words[]")
    parser.add_argument("--format", choices=["srt", "vtt", "both"], default="vtt")
    parser.add_argument("--out", help="output path without extension (default: print to stdout)")
    parser.add_argument("--max-chars", type=int, default=42, help="characters per line (default 42; use about 26 for 9:16)")
    parser.add_argument("--max-lines", type=int, default=2, help="lines per cue (default 2)")
    parser.add_argument("--max-duration", type=float, default=6.0, help="longest cue in seconds (default 6)")
    parser.add_argument("--min-duration", type=float, default=1.0, help="shortest cue in seconds (default 1)")
    parser.add_argument("--pause", type=float, default=0.6, help="start a new cue after a pause this long (default 0.6 s)")
    parser.add_argument("--max-cps", type=float, default=20.0, help="warn above this many characters a second (default 20)")
    parser.add_argument("--fps", type=float, default=0, help="snap cue times to this frame rate (default off)")
    args = parser.parse_args()
    try:
        words = load_words(args.words)
    except (OSError, ValueError, KeyError, TypeError) as error:
        print(f"bad input: {error}", file=sys.stderr)
        return 2
    cues = finish(group(words, args.max_chars, args.max_lines, args.max_duration,
                        args.min_duration, args.pause), args.min_duration, args.fps)
    warnings = []
    for index, cue in enumerate(cues, 1):
        cps = len(cue["text"]) / max(cue["end"] - cue["start"], 0.001)
        if cps > args.max_cps:
            warnings.append(f"cue {index}: {cps:.1f} characters a second, over {args.max_cps}")
        if any(len(line) > args.max_chars for line in cue["lines"]):
            warnings.append(f"cue {index}: a single word is longer than {args.max_chars} characters")
    outputs = {"srt": to_srt(cues), "vtt": to_vtt(cues)}
    chosen = ["srt", "vtt"] if args.format == "both" else [args.format]
    for kind in chosen:
        if args.out:
            Path(f"{args.out}.{kind}").write_text(outputs[kind], encoding="utf-8")
        else:
            sys.stdout.write(outputs[kind])
    report = {"cues": len(cues), "warnings": warnings}
    if args.out:
        report["written"] = [f"{args.out}.{kind}" for kind in chosen]
    print(json.dumps(report, indent=2), file=sys.stderr)
    return 1 if warnings else 0


if __name__ == "__main__":
    sys.exit(main())
