#!/usr/bin/env python3
"""Measure a narration file across its whole length.

Decodes with ffmpeg to mono 16 kHz PCM, then reports:
  - speech level (median RMS dBFS of speech-active 50 ms windows) per block of N seconds
  - blocks whose level sits more than --drop dB below the opening third, for 2+ blocks in a row
  - gaps of silence longer than --gap seconds inside the speech
  - the quiet lead before the first sound and the quiet tail after the last

A clean report is a measurement, not a listening pass. Listen to the whole file as well.
Standard library only; needs ffmpeg on PATH. Exit codes: 0 no flags, 1 flags, 2 error.
"""
import argparse
import array
import json
import math
import shutil
import subprocess
import sys

RATE = 16000
WINDOW = 800  # 50 ms at 16 kHz


def decode(path):
    if not shutil.which("ffmpeg"):
        raise RuntimeError("ffmpeg not found on PATH")
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"],
        check=True, capture_output=True).stdout
    samples = array.array("h")
    samples.frombytes(raw[: len(raw) - len(raw) % 2])
    if sys.byteorder == "big":
        samples.byteswap()
    return samples


def window_levels(samples):
    levels = []
    for start in range(0, len(samples) - WINDOW + 1, WINDOW):
        chunk = samples[start:start + WINDOW]
        mean_square = sum(s * s for s in chunk) / WINDOW
        levels.append(-120.0 if mean_square == 0 else 10 * math.log10(mean_square / 32768.0 ** 2))
    return levels


def median(values):
    ordered = sorted(values)
    mid = len(ordered) // 2
    return ordered[mid] if len(ordered) % 2 else (ordered[mid - 1] + ordered[mid]) / 2


def analyse(path, block_s, drop_db, gap_s, quiet_db):
    levels = window_levels(decode(path))
    if not levels:
        raise RuntimeError("file is empty or shorter than 50 ms")
    step = WINDOW / RATE
    active = [i for i, level in enumerate(levels) if level > quiet_db]
    if not active:
        return {"file": path, "durationS": round(len(levels) * step, 2), "flags": ["no speech found"]}
    first, last = active[0], active[-1]

    per_block = max(1, int(round(block_s / step)))
    blocks = []
    for start in range(first, last + 1, per_block):
        speech = [levels[i] for i in range(start, min(start + per_block, last + 1)) if levels[i] > quiet_db]
        if len(speech) >= max(3, per_block // 10):
            blocks.append({"startS": round(start * step, 1), "speechDb": round(median(speech), 1)})

    flags = []
    if blocks:
        opening = blocks[: max(1, len(blocks) // 3)]
        reference = median([b["speechDb"] for b in opening])
        run = []
        for block in blocks:
            if block["speechDb"] < reference - drop_db:
                run.append(block)
            else:
                if len(run) >= 2:
                    flags.append(f"level drop from {run[0]['startS']} s to {run[-1]['startS'] + block_s} s "
                                 f"({run[0]['speechDb']} dB vs opening {round(reference, 1)} dB)")
                run = []
        if len(run) >= 2:
            flags.append(f"level drop from {run[0]['startS']} s to the end "
                         f"({run[-1]['speechDb']} dB vs opening {round(reference, 1)} dB)")
    else:
        reference = None

    gaps = []
    previous = first
    for index in active[1:]:
        if (index - previous) * step > gap_s:
            gaps.append({"fromS": round((previous + 1) * step, 2), "toS": round(index * step, 2)})
        previous = index
    if gaps:
        flags.append(f"{len(gaps)} silence gap(s) longer than {gap_s} s inside the speech")

    return {
        "file": path,
        "durationS": round(len(levels) * step, 2),
        "leadSilenceS": round(first * step, 2),
        "tailSilenceS": round((len(levels) - 1 - last) * step, 2),
        "openingSpeechDb": None if reference is None else round(reference, 1),
        "blocks": blocks,
        "gaps": gaps,
        "flags": flags,
        "note": "Measurement only. A clean report is not a listening pass, and it cannot tell one speaker from another.",
    }


def main():
    parser = argparse.ArgumentParser(description="Measure a narration file across its whole length.")
    parser.add_argument("files", nargs="+", help="audio or video files to measure")
    parser.add_argument("--block", type=float, default=10.0, help="block length in seconds (default 10)")
    parser.add_argument("--drop", type=float, default=6.0, help="flag a sustained drop of this many dB (default 6)")
    parser.add_argument("--gap", type=float, default=1.5, help="flag silences longer than this inside speech (default 1.5 s)")
    parser.add_argument("--quiet", type=float, default=-50.0, help="windows at or below this dBFS count as quiet (default -50)")
    args = parser.parse_args()
    results, flagged = [], False
    try:
        for path in args.files:
            result = analyse(path, args.block, args.drop, args.gap, args.quiet)
            flagged = flagged or bool(result["flags"])
            results.append(result)
    except (RuntimeError, subprocess.CalledProcessError) as error:
        print(json.dumps({"status": "error", "error": str(error)}, indent=2))
        return 2
    print(json.dumps(results if len(results) > 1 else results[0], indent=2))
    return 1 if flagged else 0


if __name__ == "__main__":
    sys.exit(main())
