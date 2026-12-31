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
    return str(frac.numerator) if frac.denominator == 1 else f"{frac.numerator}/{frac.denominator}"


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
    # Picture and voice are two separate chains. In a split edit a piece's picture (va/vb) and voice (a/b)
    # differ by a few frames; joined piece by piece they would leave gaps and drift. Joined as two whole
    # chains, the totals match and every cut lines up, as in ghost-editor's own assemble step.
    fps_expr = parse_fps(fps)
    v = [f"[0:v]fps={fps_expr},trim=start={p['va']:.4f}:end={p['vb']:.4f},setpts=PTS-STARTPTS[v{i}]" for i, p in enumerate(ps)]
    a = [f"[0:a]atrim=start={p['a']:.4f}:end={p['b']:.4f},asetpts=PTS-STARTPTS[a{i}]" for i, p in enumerate(ps)]
    n = len(ps)
    graph = ";".join(v + a + ["".join(f"[v{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=0[v]",
                              "".join(f"[a{i}]" for i in range(n)) + f"concat=n={n}:v=0:a=1[a]"])
    ffmpeg(["-i", src, "-filter_complex", graph, "-map", "[v]", "-map", "[a]",
            "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "256k", "-ar", "48000", out])
    total = sum(p["b"] - p["a"] for p in ps)
    print(f"{len(ps)} pieces, {total:.1f} s -> {out}")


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
