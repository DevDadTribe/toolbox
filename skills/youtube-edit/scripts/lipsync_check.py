#!/usr/bin/env python3
"""Optional local lip-sync second opinion: correlates mouth opening against speech level.

Positive lag (ms) means the picture is LATE (lips move after the sound).
Uses local ffmpeg + numpy + mediapipe with the local face_landmarker.task model
already installed by ghost-editor. Video never leaves the machine.

Privacy note: MediaPipe's runtime may attempt to send usage telemetry to Google
even though the video stays local. On macOS, this script automatically runs the
MediaPipe step inside a no-network sandbox (sandbox-exec denying network*). On
other platforms, pass --allow-mediapipe-network explicitly or run offline.

Treat output as supporting evidence only: a flat peak, low face visibility, occlusion,
or overlapping speech cannot prove sync. Always confirm by watching and stepping frames.
"""

from __future__ import annotations

import argparse
import array
import json
import math
import os
from pathlib import Path
import re
import socket
import subprocess
import sys
import tempfile

DEFAULT_MODEL = Path.home() / ".agents/skills/ghost-editor/library/models/face_landmarker.task"
CROP_RE = re.compile(r"^\d+:\d+:\d+:\d+$")
SANDBOX_EXEC = Path("/usr/bin/sandbox-exec")
SANDBOX_PROFILE = "(version 1)(allow default)(deny network*)"
SANDBOX_ENV = "YOUTUBE_EDIT_LIPSYNC_SANDBOXED"


def estimate_lag(
    mouth_open: list[float],
    audio_env: list[float],
    fps: float = 25.0,
    max_lag_sec: float = 1.0,
) -> dict | None:
    """Estimate signed lag (ms, + = picture late) between mouth opening and audio level.

    Pure-Python + optional-math implementation so correlation tests run anywhere without
    requiring MediaPipe or NumPy. Returns None if fewer than half the frames have valid face data.
    """
    n = min(len(mouth_open), len(audio_env))
    if n < 5 or fps <= 0:
        return None

    valid_vals = [float(v) for v in mouth_open[:n] if math.isfinite(float(v))]
    visibility = len(valid_vals) / n
    if visibility < 0.5:
        return None

    sorted_valid = sorted(valid_vals)
    median_open = sorted_valid[len(sorted_valid) // 2]
    o_raw = [median_open if not math.isfinite(float(v)) else float(v) for v in mouth_open[:n]]
    e_raw = [math.log(max(float(v) if math.isfinite(float(v)) else 0.0, 1e-6)) for v in audio_env[:n]]

    def highpass_norm(series: list[float]) -> list[float]:
        win = max(3, int(round(fps * 1.2)))
        half = win // 2
        hp: list[float] = []
        for idx in range(n):
            lo = max(0, idx - half)
            hi = min(n, idx + half + 1)
            avg = sum(series[lo:hi]) / (hi - lo)
            hp.append(series[idx] - avg)
        mean = sum(hp) / n
        var = sum((x - mean) ** 2 for x in hp) / n
        std = math.sqrt(var) + 1e-9
        return [(x - mean) / std for x in hp]

    o = highpass_norm(o_raw)
    e = highpass_norm(e_raw)

    max_shift = min(int(round(fps * max_lag_sec)), max(1, n // 3))
    corrs: list[float] = []
    for k in range(-max_shift, max_shift + 1):
        if k >= 0:
            span = n - k
            val = sum(o[i + k] * e[i] for i in range(span)) / span
        else:
            span = n + k
            val = sum(o[i] * e[i - k] for i in range(span)) / span
        corrs.append(val)

    best_idx = max(range(len(corrs)), key=lambda idx: corrs[idx])
    peak = corrs[best_idx]
    k_est = float(best_idx - max_shift)
    boundary_peak = best_idx == 0 or best_idx == len(corrs) - 1
    if not boundary_peak:
        a, b, c = corrs[best_idx - 1], corrs[best_idx], corrs[best_idx + 1]
        denom = a - 2.0 * b + c
        if abs(denom) > 1e-12:
            k_est += 0.5 * (a - c) / denom

    lag_ms = round(k_est * 1000.0 / fps)
    duration_sec = n / fps
    guard_bins = max(2, int(round(fps * 0.25)))
    sidelobes = [corrs[idx] for idx in range(len(corrs)) if abs(idx - best_idx) > guard_bins]
    if sidelobes:
        bg_mean = sum(sidelobes) / len(sidelobes)
        bg_var = sum((x - bg_mean) ** 2 for x in sidelobes) / len(sidelobes)
        z_score = (peak - bg_mean) / (math.sqrt(bg_var) + 1e-9)
        peak_margin = peak - max(sidelobes)
    else:
        z_score = 0.0
        peak_margin = 0.0
    confident = (
        duration_sec >= (15.0 - 1.5 / fps)
        and visibility >= 0.7
        and peak >= 0.25
        and z_score >= 4.0
        and peak_margin >= 0.10
        and not boundary_peak
    )
    return {
        "lag_ms": lag_ms,
        "peak_corr": round(peak, 3),
        "peak_z": round(z_score, 2),
        "peak_margin": round(peak_margin, 3),
        "duration_sec": round(duration_sec, 2),
        "visibility": round(visibility, 2),
        "boundary_peak": boundary_peak,
        "confidence": "ok" if confident else "low",
    }


def extract_streams(
    video_path: Path,
    start_sec: float,
    duration_sec: float,
    fps: int,
    crop: str | None,
    width: int = 640,
    height: int = 360,
) -> tuple[bytes, bytes]:
    """Decode aligned RGB24 video frames and 16 kHz mono PCM audio in ONE ffmpeg invocation.

    Reading both streams in a single process preserves relative container offsets across
    MP4, MKV, and MPEG-TS (.ts) files while fps=N:start_time=0 and aresample async/first_pts=0
    align delayed tracks onto the shared timeline.
    """
    resolved = str(video_path.resolve())
    vf = (f"crop={crop}," if crop else "") + f"fps={fps}:start_time=0,scale={width}:{height}"
    with tempfile.TemporaryDirectory(prefix="lipsync-extract-") as tmpdir:
        v_out = Path(tmpdir) / "v.raw"
        a_out = Path(tmpdir) / "a.raw"
        subprocess.run(
            [
                "ffmpeg",
                "-v",
                "error",
                "-nostdin",
                "-protocol_whitelist",
                "file",
                "-ss",
                str(start_sec),
                "-t",
                str(duration_sec),
                "-i",
                resolved,
                "-map",
                "0:v:0",
                "-vf",
                vf,
                "-f",
                "rawvideo",
                "-pix_fmt",
                "rgb24",
                str(v_out),
                "-map",
                "0:a:0",
                "-af",
                "aresample=16000:async=1:first_pts=0",
                "-ac",
                "1",
                "-ar",
                "16000",
                "-f",
                "s16le",
                str(a_out),
            ],
            check=True,
        )
        return v_out.read_bytes(), a_out.read_bytes()


def compute_audio_envelope(raw_a: bytes, fps: int, frame_count: int) -> list[float]:
    """Compute per-frame RMS audio level using exact fractional hop boundaries (no drift at 60 fps)."""
    samples = array.array("h")
    samples.frombytes(raw_a[: len(raw_a) - (len(raw_a) % 2)])
    if sys.byteorder != "little":
        samples.byteswap()
    hop = 16000.0 / fps
    n = min(frame_count, int(len(samples) / hop))
    env: list[float] = []
    for i in range(n):
        lo = round(i * hop)
        hi = min(len(samples), round((i + 1) * hop))
        if hi <= lo:
            env.append(1.0)
            continue
        seg = samples[lo:hi]
        env.append(math.sqrt(sum(s * s for s in seg) / len(seg) + 1.0))
    return env


def measure_window(
    video_path: Path,
    start_sec: float,
    duration_sec: float,
    fps: int,
    crop: str | None,
    model_path: Path,
    max_lag_sec: float,
) -> dict | None:
    try:
        import numpy as np
        import mediapipe as mp
        from mediapipe.tasks.python import BaseOptions, vision
    except ImportError as err:
        raise RuntimeError(
            "lipsync_check.py needs numpy and mediapipe from the local media environment "
            "(for example ~/.venvs/media/bin/python)"
        ) from err

    if not model_path.is_file():
        raise RuntimeError(f"local face_landmarker.task model not found at {model_path}")

    w, h = 640, 360
    raw_v, raw_a = extract_streams(video_path, start_sec, duration_sec, fps, crop, w, h)
    frame_bytes = w * h * 3
    frame_count = len(raw_v) // frame_bytes
    frames = np.frombuffer(raw_v[: frame_count * frame_bytes], np.uint8).reshape(frame_count, h, w, 3)
    audio_env = compute_audio_envelope(raw_a, fps, frame_count)
    n = len(audio_env)
    if n < 5:
        return None

    mouth_open: list[float] = []
    with vision.FaceLandmarker.create_from_options(
        vision.FaceLandmarkerOptions(
            base_options=BaseOptions(model_asset_path=str(model_path)),
            running_mode=vision.RunningMode.VIDEO,
            num_faces=1,
        )
    ) as landmarker:
        for i in range(n):
            img = mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(frames[i]))
            res = landmarker.detect_for_video(img, int(round(i * 1000.0 / fps)))
            if res.face_landmarks:
                lm = res.face_landmarks[0]
                mouth_open.append(abs(lm[14].y - lm[13].y) / (abs(lm[152].y - lm[10].y) + 1e-6))
            else:
                mouth_open.append(float("nan"))

    return estimate_lag(mouth_open, audio_env, fps=float(fps), max_lag_sec=max_lag_sec)


def verify_network_blocked() -> bool:
    """Return True if the OS kernel blocks both outbound UDP connect and bind (no packet is sent)."""
    for op in ("connect", "bind"):
        sock = None
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            if op == "connect":
                sock.connect(("127.0.0.1", 9))
            else:
                sock.bind(("127.0.0.1", 0))
            return False
        except PermissionError:
            continue
        finally:
            if sock is not None:
                sock.close()
    return True


def ensure_network_sandbox(argv: list[str], allow_mediapipe_network: bool) -> int | None:
    """Block outbound network inside MediaPipe via macOS sandbox-exec.

    Always enforces the sandbox on macOS (ignoring --allow-mediapipe-network) and verifies
    with the kernel that network calls are actually denied so an inherited environment
    variable cannot bypass protection.
    """
    if verify_network_blocked():
        return None
    if sys.platform == "darwin" and SANDBOX_EXEC.is_file():
        if os.environ.get(SANDBOX_ENV) == "1":
            raise RuntimeError("macOS network sandbox did not block network access; refusing to run MediaPipe.")
        env = {**os.environ, SANDBOX_ENV: "1"}
        script_path = str(Path(__file__).resolve())
        cmd = [str(SANDBOX_EXEC), "-p", SANDBOX_PROFILE, sys.executable, "-I", "-B", script_path, *argv]
        return subprocess.run(cmd, env=env).returncode
    if allow_mediapipe_network:
        return None
    raise RuntimeError(
        "MediaPipe may send usage telemetry to Google and no macOS network sandbox is available here. "
        "Run offline/firewalled and pass --allow-mediapipe-network if you accept that, or step frames manually."
    )


def parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path, help="Local video file to inspect.")
    parser.add_argument("--times", required=True, help="Comma-separated start times in seconds (e.g. 15,75,150).")
    parser.add_argument("--window", type=float, default=30.0, help="Window duration in seconds (default: 30).")
    parser.add_argument("--crop", help="Single-speaker crop rectangle W:H:X:Y.")
    parser.add_argument("--fps", type=int, default=25, help="Analysis frame rate (default: 25).")
    parser.add_argument("--max-lag", type=float, default=1.0, help="Max lag search window in seconds (default: 1.0).")
    parser.add_argument("--model", type=Path, default=DEFAULT_MODEL, help="Path to local face_landmarker.task.")
    parser.add_argument(
        "--allow-mediapipe-network",
        action="store_true",
        help="Required on non-macOS systems where sandbox-exec cannot block MediaPipe telemetry.",
    )
    parser.add_argument("--json", action="store_true", dest="as_json", help="Emit JSON summary.")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    raw_argv = sys.argv[1:] if argv is None else list(argv)
    args = parse_args(raw_argv)
    if "://" in str(args.video) or not args.video.is_file():
        print(f"Error: local video file not found: {args.video}", file=sys.stderr)
        return 2
    if args.crop:
        if not CROP_RE.match(args.crop):
            print(f"Error: --crop must match W:H:X:Y (digits only), got: {args.crop}", file=sys.stderr)
            return 2
        cw, ch, _, _ = (int(part) for part in args.crop.split(":"))
        if cw <= 0 or ch <= 0:
            print(f"Error: --crop width and height must be positive, got: {args.crop}", file=sys.stderr)
            return 2
    if not math.isfinite(args.window) or args.window <= 0 or not (1 <= args.fps <= 16000) or not math.isfinite(args.max_lag) or args.max_lag <= 0:
        print("Error: --window and --max-lag must be positive finite numbers, and --fps must be between 1 and 16000.", file=sys.stderr)
        return 2

    starts = [float(t.strip()) for t in args.times.split(",") if t.strip()]
    if not starts or any(not math.isfinite(t) or t < 0 for t in starts):
        print("Error: --times must contain non-negative finite timestamps.", file=sys.stderr)
        return 2

    sandbox_rc = ensure_network_sandbox(raw_argv, args.allow_mediapipe_network)
    if sandbox_rc is not None:
        return sandbox_rc

    results = []
    for t in starts:
        res = measure_window(args.video, t, args.window, args.fps, args.crop, args.model.expanduser(), args.max_lag)
        results.append({"start_sec": t, "result": res})

    if args.as_json:
        print(json.dumps({"video": str(args.video), "window_sec": args.window, "measurements": results}, indent=2))
    else:
        for row in results:
            r = row["result"]
            if r is None:
                print(f"{row['start_sec']:8.1f}s  unreadable (low visibility or too short)")
            else:
                print(
                    f"{row['start_sec']:8.1f}s  lag={r['lag_ms']:+d}ms  corr={r['peak_corr']:.3f}  "
                    f"vis={r['visibility']:.2f}  confidence={r['confidence']}"
                )
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (ValueError, RuntimeError, OSError, subprocess.CalledProcessError) as err:
        print(f"Error: {err}", file=sys.stderr)
        sys.exit(2)
