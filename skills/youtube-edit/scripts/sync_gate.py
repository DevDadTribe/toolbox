#!/usr/bin/env python3
"""Hard export sync gate for single-camera and multi-camera MP4 renders.

Checks rendered clocks (zero-based CFR, audio packet continuity, clean decode),
speaking-turn live video coverage, non-overlapping mouth crops during speaker overlap,
mouth-crop motion (freezedetect veto), and human-measured per-turn lip-sync anchors
(<= 1 frame signed error, <= 1 frame drift). Local files only; zero uploads.
"""

from __future__ import annotations

import argparse
from fractions import Fraction
import hashlib
import json
import math
from pathlib import Path
import subprocess
import sys


def require(condition: object, message: str) -> None:
    if not condition:
        raise ValueError(message)


def is_strict_int(value: object) -> bool:
    return type(value) is int


def is_finite_number(value: object) -> bool:
    if type(value) not in (int, float):
        return False
    try:
        return math.isfinite(float(value))
    except OverflowError:
        return False


def extract_rotation(video_stream: dict) -> int:
    tags = video_stream.get("tags") or {}
    if "rotate" in tags:
        try:
            return int(float(tags["rotate"])) % 360
        except (ValueError, TypeError, OverflowError):
            pass
    for item in video_stream.get("side_data_list") or []:
        if "rotation" in item:
            try:
                return int(float(item["rotation"])) % 360
            except (ValueError, TypeError, OverflowError):
                pass
    return 0


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1048576), b""):
            h.update(chunk)
    return h.hexdigest()


def inspect_audio_packets(resolved: Path, audio: dict, fps: Fraction) -> None:
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-protocol_whitelist",
        "file",
        "-f",
        "mov",
        "-select_streams",
        "a:0",
        "-show_entries",
        "packet=pts,duration",
        "-of",
        "csv=p=0",
        "-i",
        str(resolved),
    ]
    rows = subprocess.check_output(cmd, text=True).splitlines()
    first_start: int | None = None
    prev_end: int | None = None
    packets: list[tuple[int, int]] = []
    for row in rows:
        if not row.strip():
            continue
        parts = row.split(",")
        require(len(parts) >= 2, f"malformed audio packet row: {row}")
        start, duration = int(parts[0]), int(parts[1])
        if first_start is None:
            first_start = start
        require(
            duration > 0 and (prev_end is None or abs(start - prev_end) <= 1),
            f"audio discontinuity near tick {start}",
        )
        packets.append((start, duration))
        prev_end = start + duration
    require(prev_end is not None and first_start is not None and bool(packets), "no audio packets found")
    tb = Fraction(audio["time_base"])
    durations = sorted(dur for _, dur in packets)
    nominal = durations[(len(durations) - 1) // 2]
    require(nominal * tb <= Fraction(1, 10), f"oversized nominal audio packet duration ({float(nominal * tb):.4f}s)")
    for start, duration in packets:
        require(
            duration <= nominal + 1,
            f"oversized audio packet near tick {start} ({duration} ticks vs nominal {nominal}); possible audio hole",
        )
    first_sec = first_start * tb
    require(
        Fraction(-1, 10) <= first_sec <= Fraction(1, 1) / fps,
        f"audio packets start too early or late ({float(first_sec):+.4f}s)",
    )
    audio_span = prev_end * tb
    declared = Fraction(audio["duration"])
    require(abs(audio_span - declared) <= Fraction(1, 30), "audio packets end early or late")


def inspect_media(path: Path) -> dict:
    require(path.is_file(), f"master file not found: {path}")
    resolved = path.resolve()
    base = ["ffprobe", "-v", "error", "-protocol_whitelist", "file", "-f", "mov", "-of", "json"]

    def probe(*extra: str) -> dict:
        return json.loads(subprocess.check_output(base + list(extra) + ["-i", str(resolved)], text=True))

    streams_meta = probe("-show_streams", "-show_chapters")
    all_streams = streams_meta.get("streams") or []

    def single_track(kind: str) -> dict:
        found = [s for s in all_streams if s.get("codec_type") == kind]
        require(len(found) == 1, f"expected exactly one program {kind} stream (found {len(found)})")
        return found[0]

    video = single_track("video")
    audio = single_track("audio")
    require(
        extract_rotation(video) == 0,
        f"rotated export ({extract_rotation(video)} deg); bake rotation into pixels before gating",
    )
    fps = Fraction(video["avg_frame_rate"])
    require(fps > 0, "missing or invalid video frame rate")
    tick = Fraction(video["time_base"])
    pts_rows = probe("-select_streams", "v:0", "-show_entries", "frame=best_effort_timestamp").get("frames") or []
    require(pts_rows and tick <= Fraction(1, 1) / fps, "missing frames or coarse video time base")

    for idx, frame in enumerate(pts_rows):
        ts = frame.get("best_effort_timestamp")
        require(ts is not None, f"missing timestamp at frame {idx}")
        expected = Fraction(idx, 1) / fps
        require(
            abs(Fraction(int(ts), 1) * tick - expected) <= tick / 2,
            f"non-zero start, VFR, or timestamp jump at frame {idx}",
        )

    for stream in (audio, video):
        start = Fraction(stream["start_time"])
        end = start + Fraction(stream["duration"])
        require(
            abs(start * fps) <= 1 and abs(end * fps - len(pts_rows)) <= 1,
            f"{stream['codec_type']} start or tail drifts outside one frame",
        )

    inspect_audio_packets(resolved, audio, fps)

    # Embedded MP4 mov_text tracks emit 2-byte empty gap packets; inspect real cues only.
    captions = None
    subs = [s for s in all_streams if s.get("codec_type") == "subtitle"]
    if subs:
        require(len(subs) == 1 and subs[0].get("codec_name") == "mov_text", "expected one mov_text subtitle track")
        packets = probe("-select_streams", "s:0", "-show_entries", "packet=pts,duration,size").get("packets") or []
        scale = Fraction(subs[0]["time_base"]) * fps
        captions = [
            [round(int(c["pts"]) * scale), round((int(c["pts"]) + int(c["duration"])) * scale)]
            for c in packets
            if int(c.get("size", 0)) > 2
        ]

    # Full decode check catches corrupt frames or broken audio packets.
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-xerror",
            "-nostdin",
            "-protocol_whitelist",
            "file",
            "-f",
            "mov",
            "-i",
            str(resolved),
            "-map",
            "0:v:0",
            "-map",
            "0:a:0",
            "-f",
            "null",
            "-",
        ],
        check=True,
    )

    chapters = [round(Fraction(c["start_time"]) * fps) for c in (streams_meta.get("chapters") or [])]
    return {
        "fps": fps,
        "frames": len(pts_rows),
        "width": int(video["width"]),
        "height": int(video["height"]),
        "captions": captions,
        "chapters": chapters,
    }


def check_frame_interval(a: object, b: object, limit: int, label: str = "frame range") -> None:
    require(is_strict_int(a) and is_strict_int(b) and 0 <= a < b <= limit, f"invalid {label} [{a}, {b})")


def check_mouth_motion(path: Path, shot: dict, fps: Fraction) -> None:
    """Freeze-detection veto on each shot's mouth rectangle (motion cannot prove speech, but freeze catches stills)."""
    a, b = shot["start"], shot["end"]
    x, y, w, h = shot["mouth"]
    duration = min(0.5, (b - a - 1) / float(fps) * 0.8)
    vf = (
        f"trim=end_frame={b - a},crop={w}:{h}:{x}:{y}:exact=1,"
        f"freezedetect=n=-50dB:d={duration:.8f},metadata=print:key=lavfi.freezedetect.freeze_start"
    )
    result = subprocess.run(
        [
            "ffmpeg",
            "-v",
            "info",
            "-xerror",
            "-nostdin",
            "-protocol_whitelist",
            "file",
            "-f",
            "mov",
            "-progress",
            "pipe:1",
            "-ss",
            f"{float(a / fps):.9f}",
            "-i",
            str(path.resolve()),
            "-map",
            "0:v:0",
            "-vf",
            vf,
            "-an",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    counts = [int(line[6:]) for line in result.stdout.splitlines() if line.startswith("frame=")]
    require(
        bool(counts) and counts[-1] == b - a and "freeze_start" not in result.stderr,
        f"{shot['speaker']} near frame {a}: frozen or empty mouth crop detected",
    )


def audit(path: Path, meta: dict, plan: dict, review: dict, render_hash: str, plan_hash: str) -> None:
    fps: Fraction = meta["fps"]
    total_frames: int = meta["frames"]
    require(
        isinstance(plan.get("fps"), (int, str))
        and not isinstance(plan.get("fps"), bool)
        and Fraction(str(plan["fps"])) == fps
        and is_strict_int(plan.get("frames"))
        and plan["frames"] == total_frames,
        "edit clock or total frame count differs from master",
    )
    require(
        review.get("render") == render_hash and review.get("plan") == plan_hash,
        "stale render or plan hash; repeat review on current files",
    )
    require(
        review.get("timeline_checked") is True and isinstance(review.get("reviewer"), str) and review["reviewer"].strip(),
        "missing reviewer name or timeline_checked sign-off",
    )

    last_cap = 0
    for cap in plan["captions"]:
        require(isinstance(cap, list) and len(cap) == 2, "invalid caption cue")
        a, b = cap
        check_frame_interval(a, b, total_frames, "caption range")
        require(a >= last_cap, f"overlapping or unordered caption at frame {a}")
        last_cap = b

    chapters = plan["chapters"]
    require(
        isinstance(chapters, list)
        and all(is_strict_int(c) and 0 <= c < total_frames for c in chapters)
        and chapters == sorted(set(chapters))
        and (not chapters or chapters[0] == 0),
        "invalid chapter frame list",
    )

    for kind in ("caption", "chapter"):
        mode = plan[f"{kind}_mode"]
        expected = plan[f"{kind}s"]
        actual = meta[f"{kind}s"]
        require(isinstance(expected, list), f"invalid {kind} list")
        has_embedded = actual is not None if kind == "caption" else bool(actual)
        if mode == "embedded":
            require(has_embedded and bool(expected) and expected == actual, f"embedded {kind} track missing or mismatched")
        elif mode == "none":
            require(not has_embedded and not expected, f"unexpected {kind} entries for mode=none")
        elif mode == "external" or (mode == "burned" and kind == "caption"):
            require(
                not has_embedded and bool(expected) and review.get(f"{kind}_checked") is True,
                f"check {kind} mode, times, and {kind}_checked sign-off",
            )
        else:
            raise ValueError(f"unsupported {kind}_mode: {mode}")

    turns = plan["turns"]
    speakers_list = plan["speakers"]
    require(
        isinstance(speakers_list, list)
        and bool(speakers_list)
        and all(isinstance(s, str) and s.strip() for s in speakers_list),
        "speakers must be a non-empty list of names",
    )
    speakers = set(speakers_list)
    require(isinstance(turns, list) and bool(turns), "turns must be a non-empty list")
    turn_speakers = set()
    turns_by_speaker: dict[str, list[tuple[int, int]]] = {}
    for turn in turns:
        require(isinstance(turn, list) and len(turn) == 3 and isinstance(turn[0], str), "invalid speaking turn")
        spk, a, b = turn
        check_frame_interval(a, b, total_frames, f"{spk} turn")
        turn_speakers.add(spk)
        turns_by_speaker.setdefault(spk, []).append((a, b))
    for spk, spans in turns_by_speaker.items():
        spans.sort()
        for (_, prev_b), (next_a, _) in zip(spans, spans[1:]):
            require(prev_b <= next_a, f"{spk}: overlapping speaking turns in plan near frame {next_a}")
    require(speakers == turn_speakers, "speaker inventory differs from speaking turns")

    shots = review["shots"]
    require(isinstance(shots, list) and bool(shots), "review shots list is empty")
    for idx, shot in enumerate(shots):
        require(isinstance(shot, dict), f"shot {idx} must be an object")
        spk, a, b = shot["speaker"], shot["start"], shot["end"]
        check_frame_interval(a, b, total_frames, f"shot {idx}")
        label = f"{spk} frames {a}-{b}"
        require(
            spk in speakers
            and shot.get("kind") == "live"
            and isinstance(shot.get("camera"), str)
            and bool(shot["camera"].strip())
            and shot.get("watched") is True,
            f"{label}: requires reviewed live video shot",
        )
        require(
            any(t == spk and u <= a < b <= v for t, u, v in turns),
            f"{label}: shot must sit inside one speaking turn for {spk}",
        )

        mouth = shot["mouth"]
        require(isinstance(mouth, list) and len(mouth) == 4 and all(is_strict_int(v) for v in mouth), f"{label}: invalid mouth box")
        x, y, w, h = mouth
        require(w >= 8 and h >= 8, f"{label}: mouth box too small ({w}x{h})")
        check_frame_interval(x, x + w, meta["width"], f"{label} mouth x")
        check_frame_interval(y, y + h, meta["height"], f"{label} mouth y")

        # Concurrent shots (speaker overlap) must show distinct speakers, cameras, and non-overlapping mouths.
        for prev in shots[:idx]:
            if prev["start"] < b and a < prev["end"]:
                ox, oy, ow, oh = prev["mouth"]
                disjoint = (x + w <= ox) or (ox + ow <= x) or (y + h <= oy) or (oy + oh <= y)
                require(
                    spk != prev["speaker"] and shot["camera"].strip() != prev["camera"].strip() and disjoint,
                    f"{label}: concurrent overlap reused speaker, camera, or overlapping mouth tile",
                )

        anchors = shot["anchors"]
        require(isinstance(anchors, list) and bool(anchors) and (b - a) >= 3, f"{label}: insufficient lip-sync anchors")
        times: list[int] = []
        errors: list[float] = []
        for entry in anchors:
            require(isinstance(entry, list) and len(entry) == 2, f"{label}: invalid anchor entry")
            frame_num, err_val = entry
            require(
                is_strict_int(frame_num) and a <= frame_num < b and is_finite_number(err_val),
                f"{label}: anchor must be [int_frame, signed_error]",
            )
            err_f = float(err_val)
            require(abs(err_f) <= 1.0, f"{label}: lip-sync offset {err_f:+.2f} frames exceeds 1-frame limit")
            times.append(frame_num)
            errors.append(err_f)

        span = b - a
        edge = min(int(fps), span // 5)
        mid = (a + b - 1) / 2.0
        require(
            times == sorted(set(times))
            and len(times) >= 3
            and (times[0] - a) <= edge
            and ((b - 1) - times[-1]) <= edge
            and any(abs(t - mid) <= max(0.5, span * 0.16) for t in times)
            and all((v - u) <= float(fps) * 10 for u, v in zip(times, times[1:])),
            f"{label}: anchors must sample start, middle, end, and at least every 10 seconds",
        )
        require((max(errors) - min(errors)) <= 1.0, f"{label}: lip-sync drift across turn exceeds 1 frame")

    # Every frame of every speaking turn must be contiguously covered by reviewed live shots,
    # and drift across all shots within the same speaking turn must stay within 1 frame.
    for spk, a, b in turns:
        cursor = a
        matching_shots = sorted(
            (q for q in shots if q["speaker"] == spk and a <= q["start"] and q["end"] <= b),
            key=lambda q: (q["start"], q["end"]),
        )
        turn_errors: list[float] = []
        for q in matching_shots:
            u, v = q["start"], q["end"]
            require(u == cursor, f"{spk} uncovered or overlapping at frame {cursor}")
            cursor = v
            turn_errors.extend(float(err_val) for _, err_val in q["anchors"])
        require(cursor == b, f"{spk} missing live video coverage at frame {cursor}")
        require(
            bool(turn_errors) and (max(turn_errors) - min(turn_errors)) <= 1.0,
            f"{spk} frames {a}-{b}: lip-sync drift across speaking turn exceeds 1 frame",
        )

    for shot in shots:
        check_mouth_motion(path, shot, fps)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("master", type=Path, help="Exported zero-based CFR MP4 to verify.")
    parser.add_argument("plan", type=Path, help="Independent timeline plan JSON.")
    parser.add_argument("review", type=Path, nargs="?", help="Signed human lip-sync review JSON.")
    args = parser.parse_args(argv)

    for p in (args.master, args.plan, args.review):
        if p is not None and "://" in str(p):
            raise ValueError(f"network URLs are not allowed: {p}")

    meta = inspect_media(args.master)
    print(json.dumps({**meta, "captions": len(meta["captions"] or [])}, default=str))
    render_hash = sha256_file(args.master)
    plan_hash = sha256_file(args.plan)
    print("render", render_hash, "plan", plan_hash)
    require(args.review is not None, "inspection only; reviewed shots JSON is still required")
    audit(
        args.master,
        meta,
        json.loads(args.plan.read_text(encoding="utf-8")),
        json.loads(args.review.read_text(encoding="utf-8")),
        render_hash,
        plan_hash,
    )
    print("PASS: clocks, crop motion, and supplied lip-sync review evidence verified. Human watch still required.")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (
        ValueError,
        KeyError,
        TypeError,
        AttributeError,
        OverflowError,
        ZeroDivisionError,
        OSError,
        json.JSONDecodeError,
        subprocess.CalledProcessError,
    ) as err:
        raise SystemExit(f"HOLD: {err}")
