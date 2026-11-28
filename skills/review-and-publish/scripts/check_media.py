#!/usr/bin/env python3
"""check_media.py: encode checks for a finished video, and a read-back of the served copy.

Usage:
  python3 check_media.py FILE [options]
  python3 check_media.py FILE --served-url URL      also download the served copy and compare
  python3 check_media.py --help

What it reads (one full decode with ffmpeg, plus ffprobe):
  container, size, sha256, duration
  video: codec, profile, pixel format, width x height, frame rate, frame count, HDR transfer
  audio: codec, sample rate, channels
  decode errors (any line ffmpeg logs at error level while decoding the whole file)
  loudness: integrated LUFS, loudness range, true peak (EBU R128, ebur128 filter)
  black stretches (blackdetect) and silent stretches (silencedetect)

Checks that FAIL the run (exit 1):
  any decode error
  a black stretch that does not touch the first or last --edge-seconds of the file
  a silent stretch longer than --max-silence (only when the file has audio)
  any --expect-* value that does not match, a size over --max-mb,
  loudness outside --lufs +/- --lufs-tol, true peak above --max-tp
  with --served-url: a sha256 that differs from the local file, or a failed download

Exit codes: 0 all checks pass, 1 a check failed, 2 the tools or the file could not be read.
Needs ffmpeg and ffprobe on PATH. Standard library only. Run it with python3 -I.
"""

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.request

FLOAT = r"(-?(?:\d+(?:\.\d+)?|inf))"


def sha256_of(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def run(cmd):
    p = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    return p.returncode, p.stdout.decode("utf-8", "replace"), p.stderr.decode("utf-8", "replace")


def parse_rate(text):
    if not text or text in ("0/0", "N/A"):
        return None
    if "/" in text:
        num, den = text.split("/", 1)
        try:
            return float(num) / float(den) if float(den) else None
        except ValueError:
            return None
    try:
        return float(text)
    except ValueError:
        return None


def probe(path):
    code, out, err = run([
        "ffprobe", "-v", "error", "-print_format", "json",
        "-show_format", "-show_streams", path,
    ])
    if code != 0:
        raise RuntimeError("ffprobe could not read the file: " + err.strip()[:400])
    data = json.loads(out)
    fmt = data.get("format", {})
    video = next((s for s in data.get("streams", []) if s.get("codec_type") == "video"
                  and not s.get("disposition", {}).get("attached_pic")), None)
    audio = next((s for s in data.get("streams", []) if s.get("codec_type") == "audio"), None)
    info = {
        "container": fmt.get("format_name"),
        "duration_s": float(fmt["duration"]) if fmt.get("duration") else None,
        "bitrate_kbps": round(int(fmt["bit_rate"]) / 1000) if fmt.get("bit_rate") else None,
        "video": None,
        "audio": None,
    }
    if video:
        frames = video.get("nb_frames")
        info["video"] = {
            "codec": video.get("codec_name"),
            "profile": video.get("profile"),
            "pix_fmt": video.get("pix_fmt"),
            "width": video.get("width"),
            "height": video.get("height"),
            "fps": parse_rate(video.get("avg_frame_rate")) or parse_rate(video.get("r_frame_rate")),
            "frames": int(frames) if frames and frames.isdigit() else None,
            "color_transfer": video.get("color_transfer"),
        }
    if audio:
        info["audio"] = {
            "codec": audio.get("codec_name"),
            "sample_rate": int(audio["sample_rate"]) if audio.get("sample_rate") else None,
            "channels": audio.get("channels"),
        }
    return info


def decode_pass(path, has_video, has_audio, black_min, silence_db, silence_min):
    """One full decode. Returns errors, loudness, black and silent stretches."""
    parts, maps = [], []
    if has_video:
        parts.append("[0:v:0]blackdetect=d=%s:pix_th=0.10[v]" % black_min)
        maps += ["-map", "[v]"]
    if has_audio:
        parts.append("[0:a:0]ebur128=peak=true,silencedetect=n=%sdB:d=%s[a]" % (silence_db, silence_min))
        maps += ["-map", "[a]"]
    cmd = ["ffmpeg", "-hide_banner", "-nostats", "-loglevel", "level+info", "-i", path]
    if parts:
        cmd += ["-filter_complex", ";".join(parts)] + maps
    cmd += ["-f", "null", "-"]
    _code, _out, err = run(cmd)
    lines = err.splitlines()
    errors = [ln for ln in lines if ln.startswith("[error]") or "] [error]" in ln]
    result = {"errors": errors[:20], "error_count": len(errors),
              "lufs": None, "lra": None, "true_peak_dbtp": None,
              "black": [], "silence": []}
    summary = err[err.rfind("Summary:"):] if "Summary:" in err else ""
    m = re.search(r"I:\s+" + FLOAT + r" LUFS", summary)
    if m:
        result["lufs"] = float(m.group(1))
    m = re.search(r"LRA:\s+" + FLOAT + r" LU", summary)
    if m:
        result["lra"] = float(m.group(1))
    m = re.search(r"Peak:\s+" + FLOAT + r" dBFS", summary)
    if m:
        result["true_peak_dbtp"] = float(m.group(1))
    for m in re.finditer(r"black_start:\s*" + FLOAT + r"\s+black_end:\s*" + FLOAT, err):
        result["black"].append([float(m.group(1)), float(m.group(2))])
    start = None
    for ln in lines:
        m = re.search(r"silence_start:\s*" + FLOAT, ln)
        if m:
            start = float(m.group(1))
        m = re.search(r"silence_end:\s*" + FLOAT, ln)
        if m and start is not None:
            result["silence"].append([max(0.0, start), float(m.group(1))])
            start = None
    if start is not None:
        result["silence"].append([max(0.0, start), None])
    return result


def fetch(url, user_agent, dest):
    req = urllib.request.Request(url, headers={"User-Agent": user_agent})
    with urllib.request.urlopen(req, timeout=60) as resp, open(dest, "wb") as f:
        ctype = resp.headers.get("Content-Type", "")
        shutil.copyfileobj(resp, f, 1 << 20)
    ranged = None
    try:
        req = urllib.request.Request(url, headers={"User-Agent": user_agent, "Range": "bytes=0-1"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            ranged = resp.status == 206
    except Exception:  # noqa: BLE001 - a refused range request is reported, not fatal
        ranged = False
    return ctype, ranged


def main(argv=None):
    ap = argparse.ArgumentParser(
        description="Encode checks for a finished video, and a read-back of the served copy.",
        epilog="Example: python3 -I check_media.py master.mp4 --expect-size 1920x1080 "
               "--expect-fps 30 --lufs -16 --max-tp -1.5 --json receipt.json")
    ap.add_argument("file", help="the local video or audio file to check")
    ap.add_argument("--expect-size", metavar="WxH", help="required frame size, e.g. 1920x1080")
    ap.add_argument("--expect-fps", type=float, help="required frame rate, e.g. 30")
    ap.add_argument("--expect-vcodec", help="required video codec name, e.g. h264")
    ap.add_argument("--expect-acodec", help="required audio codec name, e.g. aac")
    ap.add_argument("--max-mb", type=float, help="largest allowed file size in MB")
    ap.add_argument("--lufs", type=float, help="target integrated loudness, e.g. -16")
    ap.add_argument("--lufs-tol", type=float, default=1.0, help="allowed distance from --lufs (default 1.0)")
    ap.add_argument("--max-tp", type=float, help="highest allowed true peak in dBTP, e.g. -1.5")
    ap.add_argument("--black-min", type=float, default=0.5, help="shortest black stretch to report, s (default 0.5)")
    ap.add_argument("--edge-seconds", type=float, default=1.0,
                    help="black touching this many seconds at the start or end is allowed (fades), default 1.0")
    ap.add_argument("--silence-db", type=float, default=-50.0, help="silence threshold in dB (default -50)")
    ap.add_argument("--max-silence", type=float, default=4.0,
                    help="longest allowed silent stretch, s (default 4.0); 0 turns the check off")
    ap.add_argument("--served-url", help="download the published copy and compare its sha256")
    ap.add_argument("--user-agent", default="Mozilla/5.0 (media-check)",
                    help="User-Agent for --served-url; some hosts refuse script defaults")
    ap.add_argument("--json", metavar="OUT", help="also write every number to this JSON file")
    args = ap.parse_args(argv)

    for tool in ("ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            print("ERROR: %s is not on PATH" % tool, file=sys.stderr)
            return 2
    if not os.path.isfile(args.file):
        print("ERROR: no such file: %s" % args.file, file=sys.stderr)
        return 2

    try:
        info = probe(args.file)
    except RuntimeError as exc:
        print("ERROR: %s" % exc, file=sys.stderr)
        return 2
    info["file"] = os.path.basename(args.file)
    info["size_mb"] = round(os.path.getsize(args.file) / 1e6, 2)
    info["sha256"] = sha256_of(args.file)
    min_silence = args.max_silence if args.max_silence > 0 else 2.0
    dec = decode_pass(args.file, bool(info["video"]), bool(info["audio"]),
                      args.black_min, args.silence_db, min_silence)
    info["decode"] = dec

    checks = []

    def add(name, ok, detail):
        checks.append({"check": name, "result": "PASS" if ok else "FAIL", "detail": detail})

    def note(name, detail):
        checks.append({"check": name, "result": "INFO", "detail": detail})

    dur = info["duration_s"] or 0.0
    v, a = info["video"], info["audio"]
    note("file", "%s, %.2f MB, %s, %.2f s" % (info["file"], info["size_mb"], info["container"], dur))
    note("sha256", info["sha256"])
    if v:
        note("video", "%s %s %s %sx%s @ %s fps, %s frames, transfer %s" % (
            v["codec"], v["profile"] or "", v["pix_fmt"], v["width"], v["height"],
            round(v["fps"], 3) if v["fps"] else "?", v["frames"] if v["frames"] is not None else "?",
            v["color_transfer"] or "unset"))
    else:
        note("video", "no video stream")
    note("audio", "%s %s Hz, %s ch" % (a["codec"], a["sample_rate"], a["channels"]) if a else "no audio stream")

    add("decode", dec["error_count"] == 0,
        "no errors in a full decode" if dec["error_count"] == 0
        else "%d error lines, first: %s" % (dec["error_count"], dec["errors"][0][:160]))

    if args.expect_size:
        want = args.expect_size.lower()
        got = "%sx%s" % (v["width"], v["height"]) if v else "none"
        add("frame size", got == want, "got %s, want %s" % (got, want))
    if args.expect_fps is not None:
        got = v["fps"] if v else None
        add("frame rate", got is not None and abs(got - args.expect_fps) < 0.01,
            "got %s, want %s" % (got, args.expect_fps))
    if args.expect_vcodec:
        got = v["codec"] if v else None
        add("video codec", got == args.expect_vcodec, "got %s, want %s" % (got, args.expect_vcodec))
    if args.expect_acodec:
        got = a["codec"] if a else None
        add("audio codec", got == args.expect_acodec, "got %s, want %s" % (got, args.expect_acodec))
    if args.max_mb is not None:
        add("file size", info["size_mb"] <= args.max_mb, "%.2f MB, limit %.2f MB" % (info["size_mb"], args.max_mb))

    if v:
        inner = [b for b in dec["black"]
                 if b[0] > args.edge_seconds and (dur - b[1]) > args.edge_seconds]
        edge = [b for b in dec["black"] if b not in inner]
        add("black frames", not inner,
            "none in the middle" if not inner else
            "%d stretch(es) in the middle, first %.2f-%.2f s" % (len(inner), inner[0][0], inner[0][1]))
        if edge:
            note("black at edges", ", ".join("%.2f-%.2f s" % (b[0], b[1]) for b in edge))

    if a:
        if dec["lufs"] is None:
            add("loudness", False, "could not read integrated loudness")
        else:
            detail = "I %.1f LUFS, LRA %s LU, true peak %s dBTP" % (dec["lufs"], dec["lra"], dec["true_peak_dbtp"])
            if args.lufs is not None:
                add("loudness", abs(dec["lufs"] - args.lufs) <= args.lufs_tol,
                    detail + "; target %.1f +/- %.1f" % (args.lufs, args.lufs_tol))
            else:
                note("loudness", detail)
            if args.max_tp is not None and dec["true_peak_dbtp"] is not None:
                add("true peak", dec["true_peak_dbtp"] <= args.max_tp,
                    "%.1f dBTP, limit %.1f" % (dec["true_peak_dbtp"], args.max_tp))
        if args.max_silence > 0:
            long_gaps = [s for s in dec["silence"]
                         if (s[1] if s[1] is not None else dur) - s[0] > args.max_silence]
            add("silence", not long_gaps,
                "no gap over %.1f s" % args.max_silence if not long_gaps else
                "%d gap(s) over %.1f s, first starts %.2f s" % (len(long_gaps), args.max_silence, long_gaps[0][0]))

    if args.served_url:
        tmpdir = tempfile.mkdtemp(prefix="served-")
        dest = os.path.join(tmpdir, "served.bin")
        try:
            ctype, ranged = fetch(args.served_url, args.user_agent, dest)
            served_sha = sha256_of(dest)
            info["served"] = {"url": args.served_url, "content_type": ctype,
                              "range_206": ranged, "sha256": served_sha,
                              "size_mb": round(os.path.getsize(dest) / 1e6, 2)}
            add("served copy", served_sha == info["sha256"],
                "sha256 matches the local file" if served_sha == info["sha256"]
                else "sha256 differs: served %s" % served_sha)
            note("served headers", "Content-Type %s, range request %s" % (
                ctype or "missing", "206 OK" if ranged else "not honoured"))
        except Exception as exc:  # noqa: BLE001 - report any network failure as a failed check
            add("served copy", False, "download failed: %s" % exc)
        finally:
            shutil.rmtree(tmpdir, ignore_errors=True)

    info["checks"] = checks
    width = max(len(c["check"]) for c in checks)
    for c in checks:
        print("%-4s  %s  %s" % (c["result"], c["check"].ljust(width), c["detail"]))
    failed = [c for c in checks if c["result"] == "FAIL"]
    print("\n%s: %d check(s) failed. A pass here is structural; still watch and listen to the whole film."
          % ("FAIL" if failed else "PASS", len(failed)))
    if args.json:
        with open(args.json, "w", encoding="utf-8") as f:
            json.dump(info, f, indent=2)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
