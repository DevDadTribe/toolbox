#!/usr/bin/env python3
"""Cut a 16:9 YouTube master from ghost-editor's plan, and make a page to check the takes first.
    python3 cut_from_plan.py build/plan.json in.mp4 --sheet takes/          a picture of each piece + takes/index.html
    python3 cut_from_plan.py build/plan.json in.mp4 --out cut.mp4           the cut, at the source's own size
plan.json is plan_cut.py's output: pieces with the voice at a/b and the picture at va/vb (raw seconds).
ghost-editor's own assemble step makes a vertical reel; this keeps the original frame for a long video.
The cut defaults to 30 fps (matching plan_cut.py's 30 fps grid); pass --fps 30000/1001 (or any positive rational) to preserve a different conformed frame rate."""
import argparse, html, json, os, subprocess, sys
from fractions import Fraction

DEFAULT_FPS = "30"


def parse_fps(raw):
    try:
        frac = Fraction(str(raw))
    except (ValueError, ZeroDivisionError):
        sys.exit(f"invalid --fps value: {raw}")
    if frac <= 0:
        sys.exit(f"--fps must be positive: {raw}")
    expr = str(frac.numerator) if frac.denominator == 1 else f"{frac.numerator}/{frac.denominator}"
    return expr, frac


def snap_pieces(ps, fps_frac):
    """Snap picture and audio cut edges to the target integer frame grid so non-30 fps cuts stay in sync."""
    snapped = []
    for p in ps:
        a0 = Fraction(str(p["a"]))
        a1 = Fraction(str(p["b"]))
        va0 = Fraction(str(p["va"]))
        va1 = Fraction(str(p["vb"]))
        af0 = round(a0 * fps_frac)
        af1 = round(a1 * fps_frac)
        # Round split offsets to 4 decimals before frame conversion so tiny float noise
        # on unrounded hand-made split plans cannot tip symmetric half-frame splits apart.
        split_start = Fraction(f"{float(a0 - va0):.4f}")
        split_end = Fraction(f"{float(a1 - va1):.4f}")
        vf0 = af0 - round(split_start * fps_frac)
        vf1 = af1 - round(split_end * fps_frac)
        if af1 <= af0 or vf1 <= vf0:
            sys.exit(f"piece {p['n']} is shorter than one frame at {fps_frac} fps")
        if af0 < 0 or vf0 < 0:
            sys.exit(f"piece {p['n']} snaps before frame 0")
        snapped.append({**p, "af0": af0, "af1": af1, "vf0": vf0, "vf1": vf1})
    return snapped


def pieces(plan_path):
    plan = json.load(open(plan_path))
    out = []
    for i, q in enumerate(plan.get("pieces", []), 1):
        a, b = float(q["a"]), float(q["b"])
        va, vb = float(q.get("va", a)), float(q.get("vb", b))
        if b <= a or vb <= va:
            sys.exit(f"piece {i} has an end before its start")
        out.append({"n": i, "a": a, "b": b, "va": va, "vb": vb,
                    "words": q.get("words") if isinstance(q.get("words"), str) else q.get("note", "")})
    if not out:
        sys.exit("the plan has no pieces")
    return out


def ffmpeg(args):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def sheet(ps, src, folder):
    os.makedirs(folder, exist_ok=True)
    rows = []
    for p in ps:
        for edge, t in (("start", p["va"] + 0.05), ("end", max(p["va"], p["vb"] - 0.05))):
            ffmpeg(["-ss", f"{t:.3f}", "-i", src, "-frames:v", "1", "-vf", "scale=480:-2",
                    os.path.join(folder, f"piece{p['n']:02d}-{edge}.jpg")])
        rows.append(f"<tr><td>{p['n']}</td><td>{p['a']:.2f} to {p['b']:.2f} s</td>"
                    f"<td><img src='piece{p['n']:02d}-start.jpg'></td><td><img src='piece{p['n']:02d}-end.jpg'></td>"
                    f"<td>{html.escape(str(p['words']))}</td></tr>")
    page = ("<!doctype html><meta charset=utf-8><title>Check the takes</title>"
            "<style>body{font:15px system-ui;margin:16px}img{width:240px;border-radius:6px}"
            "td{padding:6px;vertical-align:top;border-bottom:1px solid #ddd}</style>"
            "<h1>Check the takes</h1><p>Each row is one kept piece: its first and last frame and its words. "
            "Say which ones to swap before the cut is made.</p><table>" + "".join(rows) + "</table>")
    open(os.path.join(folder, "index.html"), "w").write(page)
    print(f"{len(ps)} pieces -> {os.path.join(folder, 'index.html')}")


def cut(ps, src, out, fps=DEFAULT_FPS):
    # Picture and voice are two separate chains snapped to the same integer frame grid.
    # Cumulative audio sample rounding keeps total audio and picture aligned within 1 sample
    # across arbitrary piece counts and rational frame rates (such as 30000/1001 or 25 fps).
    fps_expr, fps_frac = parse_fps(fps)
    snapped = snap_pieces(ps, fps_frac)
    sr = 48000
    v = []
    a = []
    cum_a_frames = 0
    for i, p in enumerate(snapped):
        v.append(
            f"[0:v]fps={fps_expr}:start_time=0,"
            f"trim=start_frame={p['vf0']}:end_frame={p['vf1']},setpts=PTS-STARTPTS[v{i}]"
        )
        a_frames = p["af1"] - p["af0"]
        next_cum = cum_a_frames + a_frames
        piece_samples = round(next_cum * sr / fps_frac) - round(cum_a_frames * sr / fps_frac)
        cum_a_frames = next_cum
        s0 = round(p["af0"] * sr / fps_frac)
        s1 = s0 + piece_samples
        a.append(
            f"[0:a]aresample={sr}:async=1:first_pts=0,"
            f"atrim=start_sample={s0}:end_sample={s1},asetpts=PTS-STARTPTS[a{i}]"
        )
    n = len(snapped)
    graph = ";".join(v + a + ["".join(f"[v{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=0[v]",
                              "".join(f"[a{i}]" for i in range(n)) + f"concat=n={n}:v=0:a=1[a]"])
    ffmpeg(["-i", src, "-filter_complex", graph, "-map", "[v]", "-map", "[a]",
            "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "256k", "-ar", str(sr), out])
    total = float(cum_a_frames / fps_frac)
    print(f"{n} pieces, {total:.1f} s -> {out}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("plan"); ap.add_argument("src")
    ap.add_argument("--sheet"); ap.add_argument("--out")
    ap.add_argument("--fps", default=DEFAULT_FPS, help="Output constant frame rate (default: 30; accepts rationals like 30000/1001).")
    a = ap.parse_args()
    if not (a.sheet or a.out):
        ap.error("give --sheet, --out or both")
    ps = pieces(a.plan)
    if a.sheet:
        sheet(ps, a.src, a.sheet)
    if a.out:
        cut(ps, a.src, a.out, fps=a.fps)
