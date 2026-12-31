#!/usr/bin/env python3
"""Inventory local multi-camera video/audio feeds with ffprobe before editing.

Reports rational frame rates, start offsets, dimensions, rotation, audio sample rates,
and variable frame rate (VFR) warnings across all selected feeds so sync mismatches
(such as 29.97 vs 30 fps or VFR phone recordings) are caught before cutting. Local files only.
"""

from __future__ import annotations

import argparse
from fractions import Fraction
import json
from pathlib import Path
import subprocess
import sys


def parse_fraction(value: str | None) -> Fraction | None:
    if not value or value in ("0/0", "N/A"):
        return None
    try:
        frac = Fraction(value)
        return frac if frac > 0 else None
    except (ValueError, ZeroDivisionError):
        return None


def extract_rotation(video_stream: dict) -> int:
    tags = video_stream.get("tags") or {}
    if "rotate" in tags:
        try:
            return int(float(tags["rotate"])) % 360
        except (ValueError, TypeError):
            pass
    for item in video_stream.get("side_data_list") or []:
        if "rotation" in item:
            try:
                return int(float(item["rotation"])) % 360
            except (ValueError, TypeError):
                pass
    return 0


def parse_float(value: object) -> float | None:
    if value in (None, "", "N/A"):
        return None
    try:
        num = float(value)
        return num if num == num and abs(num) != float("inf") else None
    except (ValueError, TypeError):
        return None


def run_ffprobe(path: Path, extra_args: list[str]) -> dict:
    resolved = path.resolve()
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-protocol_whitelist",
        "file",
        "-of",
        "json",
        *extra_args,
        "-i",
        str(resolved),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        detail = res.stderr.strip() or f"ffprobe exited with status {res.returncode}"
        raise ValueError(detail)
    if res.stderr.strip():
        raise ValueError(f"ffprobe reported stream/container errors: {res.stderr.strip()}")
    return json.loads(res.stdout)


def scan_frame_vfr(path: Path, max_frames: int, time_base: str | None = None) -> tuple[bool, int, float | None, str]:
    """Inspect decoded video frame presentation timestamps to catch VFR hidden behind CFR headers."""
    # Read 16 extra packets past max_frames so H.264/HEVC B-frame reordering never leaves
    # missing B-frames at the artificial -read_intervals cutoff (max DPB reorder depth is 16).
    read_limit = max_frames + 16
    data = run_ffprobe(
        path,
        [
            "-select_streams",
            "v:0",
            "-show_entries",
            "frame=best_effort_timestamp_time",
            "-read_intervals",
            f"%+#{read_limit}",
        ],
    )
    times: list[float] = []
    for frame in data.get("frames") or []:
        val = parse_float(frame.get("best_effort_timestamp_time"))
        if val is not None:
            times.append(val)
    if len(times) > max_frames:
        times = times[:max_frames]
    if len(times) < 3:
        return False, len(times), None, ""
    raw_deltas = [b - a for a, b in zip(times, times[1:])]
    if any(d <= 0 for d in raw_deltas):
        return True, len(times), None, f"non-monotonic or duplicate frame timestamps across {len(times)} frames"
    sorted_deltas = sorted(raw_deltas)
    median = sorted_deltas[len(sorted_deltas) // 2]
    if median <= 0:
        return True, len(times), None, f"zero median frame interval across {len(times)} frames"
    tb_frac = parse_fraction(time_base)
    tb_sec = float(tb_frac) if tb_frac is not None else 0.0
    # Allow either 5% of median duration OR 1.5 container time-base ticks (e.g. 1 ms MKV rounding at 60 fps).
    tol = max(0.05 * median, 1.5 * tb_sec)
    max_abs_dev = max(abs(d - median) for d in raw_deltas)
    max_rel_dev = max_abs_dev / median
    if max_abs_dev > tol:
        return True, len(times), round(max_rel_dev, 4), f"frame timestamp jitter {max_rel_dev:.1%} across {len(times)} frames"
    return False, len(times), round(max_rel_dev, 4), ""


def probe_file(path: Path, scan_frames: int) -> dict:
    if not path.is_file():
        raise ValueError(f"local file not found: {path}")

    meta = run_ffprobe(path, ["-show_format", "-show_streams"])
    fmt = meta.get("format") or {}
    streams = meta.get("streams") or []
    videos = [s for s in streams if s.get("codec_type") == "video"]
    audios = [s for s in streams if s.get("codec_type") == "audio"]

    fmt_tags = fmt.get("tags") or {}
    timecode = fmt_tags.get("timecode")
    if not timecode:
        for s in streams:
            tc = (s.get("tags") or {}).get("timecode")
            if tc:
                timecode = tc
                break

    video_info = None
    vfr_suspected = False
    vfr_reason = ""
    if videos:
        v = videos[0]
        avg_fps = parse_fraction(v.get("avg_frame_rate"))
        r_fps = parse_fraction(v.get("r_frame_rate"))
        if avg_fps and r_fps:
            diff_ratio = abs(avg_fps - r_fps) / max(avg_fps, r_fps)
            if diff_ratio > Fraction(1, 200):
                vfr_suspected = True
                vfr_reason = f"avg_frame_rate ({v.get('avg_frame_rate')}) differs from r_frame_rate ({v.get('r_frame_rate')})"
        scanned_count = 0
        if scan_frames > 0:
            scanned_vfr, scanned_count, _, scanned_reason = scan_frame_vfr(path, scan_frames, v.get("time_base"))
            if scanned_vfr:
                vfr_suspected = True
                vfr_reason = scanned_reason
        v_start = parse_float(v.get("start_time"))
        video_info = {
            "count": len(videos),
            "codec": v.get("codec_name"),
            "width": v.get("width"),
            "height": v.get("height"),
            "rotation": extract_rotation(v),
            "avg_frame_rate": v.get("avg_frame_rate"),
            "r_frame_rate": v.get("r_frame_rate"),
            "fps_decimal": round(float(avg_fps), 4) if avg_fps else None,
            "time_base": v.get("time_base"),
            "start_time": v_start if v_start is not None else 0.0,
            "duration": parse_float(v.get("duration")),
            "vfr_suspected": vfr_suspected,
            "vfr_reason": vfr_reason,
            "scanned_frames": scanned_count,
        }

    audio_info = None
    if audios:
        audio_tracks = []
        for idx, a in enumerate(audios):
            a_start = parse_float(a.get("start_time"))
            a_sr = parse_float(a.get("sample_rate"))
            audio_tracks.append(
                {
                    "index": idx,
                    "codec": a.get("codec_name"),
                    "sample_rate": int(a_sr) if a_sr is not None else None,
                    "channels": a.get("channels"),
                    "time_base": a.get("time_base"),
                    "start_time": a_start if a_start is not None else 0.0,
                    "duration": parse_float(a.get("duration")),
                }
            )
        first = audio_tracks[0]
        audio_info = {
            "count": len(audios),
            "codec": first["codec"],
            "sample_rate": first["sample_rate"],
            "channels": first["channels"],
            "time_base": first["time_base"],
            "start_time": first["start_time"],
            "duration": first["duration"],
            "tracks": audio_tracks,
        }

    fmt_start = parse_float(fmt.get("start_time"))
    return {
        "file": str(path),
        "duration": parse_float(fmt.get("duration")),
        "start_time": fmt_start if fmt_start is not None else 0.0,
        "timecode": timecode,
        "video": video_info,
        "audio": audio_info,
    }


def analyze_inventory(items: list[dict]) -> list[str]:
    warnings: list[str] = []
    fps_set: set[str] = set()
    sample_rates: set[int] = set()
    start_times: list[tuple[str, float]] = []

    for item in items:
        name = Path(item["file"]).name
        v = item["video"]
        a = item["audio"]
        if v is None and a is None:
            warnings.append(f"{name}: no video or audio stream found")
            continue
        if v is not None:
            if v["vfr_suspected"]:
                warnings.append(f"{name}: possible VFR ({v['vfr_reason']}); normalize to CFR before frame cutting")
            avg = parse_fraction(v["avg_frame_rate"])
            if avg is not None:
                fps_set.add(f"{avg.numerator}/{avg.denominator}")
            if abs(v["start_time"]) > 0.04:
                warnings.append(f"{name}: non-zero video start_time ({v['start_time']:.4f}s)")
            start_times.append((name, v["start_time"]))
        if a is None:
            warnings.append(f"{name}: no audio stream found (camera-only feed needs external sync mark)")
        else:
            tracks = a.get("tracks") or [a]
            file_rates: set[int] = set()
            for t_idx, track in enumerate(tracks):
                track_label = f"{name}[a:{t_idx}]" if len(tracks) > 1 else name
                if track["sample_rate"] is not None:
                    sample_rates.add(track["sample_rate"])
                    file_rates.add(track["sample_rate"])
                if abs(track["start_time"]) > 0.04:
                    warnings.append(f"{track_label}: non-zero audio start_time ({track['start_time']:.4f}s)")
                if v is not None and abs(v["start_time"] - track["start_time"]) > 0.04:
                    warnings.append(
                        f"{track_label}: internal audio/video start offset ({v['start_time'] - track['start_time']:+.4f}s)"
                    )
            if len(file_rates) > 1:
                warnings.append(
                    f"{name}: multiple audio tracks with mismatched sample rates ({', '.join(str(r) for r in sorted(file_rates))} Hz)"
                )

    if len(fps_set) > 1:
        warnings.append(
            f"mismatched video frame rates across feeds: {', '.join(sorted(fps_set))} (conform to one exact rational rate; never treat 29.97 as 30)"
        )
    if len(sample_rates) > 1:
        warnings.append(
            f"mismatched audio sample rates across feeds: {', '.join(str(r) for r in sorted(sample_rates))} Hz (resample to one program audio clock)"
        )
    if len(start_times) > 1:
        lo = min(t for _, t in start_times)
        hi = max(t for _, t in start_times)
        if hi - lo > 0.04:
            warnings.append(
                f"video feeds start at different timestamps (spread {hi - lo:.4f}s); align on one program audio clock"
            )
    return warnings


def parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", nargs="+", help="Local media files to inventory.")
    parser.add_argument(
        "--scan-frames",
        type=int,
        default=0,
        help="Inspect up to N decoded video frames per file for hidden VFR jitter (e.g. 120).",
    )
    parser.add_argument("--json", action="store_true", dest="as_json", help="Print JSON output.")
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Exit with status 1 if any sync, VFR, or rate-mismatch warning is found.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(sys.argv[1:] if argv is None else argv)
    if args.scan_frames < 0:
        print("Error: --scan-frames must be >= 0", file=sys.stderr)
        return 2

    items: list[dict] = []
    errors: list[dict[str, str]] = []
    for raw in args.files:
        if "://" in raw:
            print(f"Error: network URLs are not allowed; pass a local file path: {raw}", file=sys.stderr)
            return 2
        try:
            items.append(probe_file(Path(raw).expanduser(), args.scan_frames))
        except (ValueError, OSError, subprocess.CalledProcessError) as err:
            errors.append({"file": raw, "error": str(err)})

    warnings = analyze_inventory(items) if items else []
    payload = {"sources": items, "warnings": warnings, "errors": errors}
    if args.as_json:
        print(json.dumps(payload, indent=2))
    else:
        for item in items:
            v = item["video"]
            a = item["audio"]
            v_desc = (
                f"{v['width']}x{v['height']} {v['avg_frame_rate']} ({v['fps_decimal']} fps) "
                f"start={v['start_time']:.3f}s rot={v['rotation']} vfr={'YES' if v['vfr_suspected'] else 'no'}"
                if v
                else "audio-only"
            )
            a_desc = (
                f"{a['codec']} {a['sample_rate']}Hz {a['channels']}ch start={a['start_time']:.3f}s"
                if a
                else "no audio"
            )
            tc = f" tc={item['timecode']}" if item["timecode"] else ""
            print(f"{Path(item['file']).name}: {v_desc} | {a_desc}{tc}")
        if warnings:
            print("\nWarnings:")
            for w in warnings:
                print(f"- {w}")
        elif items and not errors:
            print("\nOK: all inventoried feeds share matching rates and zero-based starts.")

    if errors:
        for err_row in errors:
            print(f"Error probing {err_row['file']}: {err_row['error']}", file=sys.stderr)
        return 2

    if args.strict and warnings:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
