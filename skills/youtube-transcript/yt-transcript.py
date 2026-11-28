#!/usr/bin/env python3
"""Get the full transcript of a public YouTube video, with timestamps and chapters.

Usage:  yt-transcript.py <youtube-url-or-id> [outdir]
        yt-transcript.py --help
Writes: <outdir>/<id>.md   title, chapter list with links, transcript as [hh:mm:ss] lines
        <outdir>/<id>.json raw segments + chapters, for scripts
Prints: the .md path, the line count and the first transcript line, so the caller can check it.

How: yt-dlp asks YouTube for ONE English caption track (the uploader's own track first,
the automatic one only if there is none). YouTube answers 429 after a few fast track requests,
so the script lists the tracks once and downloads one. If yt-dlp is refused, it falls back to
youtube-transcript-api (no chapters). Both live in a private venv under the cache folder:
$YT_TRANSCRIPT_CACHE if set, else ~/.cache/yt-transcript.

License: AGPL-3.0-or-later (c) 2026 DevTribe Labs. https://github.com/DevDadTribe/toolbox
"""
import json, os, re, subprocess, sys
from pathlib import Path

CACHE = Path(os.environ.get("YT_TRANSCRIPT_CACHE") or (Path.home() / ".cache" / "yt-transcript")).expanduser()
VENV = CACHE / "venv"
PKGS = ["yt-dlp", "youtube-transcript-api"]


def die(msg):
    print(f"yt-transcript: {msg}", file=sys.stderr)
    sys.exit(1)


def video_id(arg):
    m = re.search(r"(?:v=|youtu\.be/|shorts/|live/|embed/)([A-Za-z0-9_-]{11})", arg)
    if m:
        return m.group(1)
    if re.fullmatch(r"[A-Za-z0-9_-]{11}", arg):
        return arg
    die(f"not a YouTube link or id: {arg}")


def ensure_venv():
    py = VENV / "bin" / "python"
    if not py.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        # yt-dlp needs Python 3.10+; some systems ship an older python3, so pick the newest one found
        import shutil
        base = next((p for p in (shutil.which(f"python3.{n}") for n in (14, 13, 12, 11, 10)) if p), sys.executable)
        subprocess.run([base, "-m", "venv", str(VENV)], check=True)
        subprocess.run([str(py), "-m", "pip", "install", "-q", "--disable-pip-version-check", "--upgrade", *PKGS], check=True)
    else:
        # refresh at most once a week: YouTube changes often and old yt-dlp breaks
        stamp = CACHE / ".updated"
        import time
        if not stamp.exists() or time.time() - stamp.stat().st_mtime > 7 * 86400:
            subprocess.run([str(py), "-m", "pip", "install", "-q", "--disable-pip-version-check", "--upgrade", *PKGS], check=False)
            stamp.touch()
    return py


def hms(sec):
    s = int(sec)
    return f"{s // 3600:02d}:{s % 3600 // 60:02d}:{s % 60:02d}"


def via_ytdlp(py, vid, work):
    url = f"https://www.youtube.com/watch?v={vid}"
    ytdlp = [str(py), "-m", "yt_dlp", "--no-warnings"]
    info = subprocess.run(ytdlp + ["-J", "--skip-download", url], capture_output=True, text=True)
    if info.returncode != 0:
        return None, info.stderr.strip()[-300:]
    meta = json.loads(info.stdout)
    manual = [k for k in (meta.get("subtitles") or {}) if k.startswith("en")]
    auto = [k for k in (meta.get("automatic_captions") or {}) if k in ("en-orig", "en")]
    if manual:
        lang, flag = sorted(manual, key=lambda k: (k != "en-US", k != "en", k))[0], "--write-subs"
    elif auto:
        lang, flag = sorted(auto, key=lambda k: k != "en-orig")[0], "--write-auto-subs"
    else:
        return None, "no English captions on this video"
    r = subprocess.run(ytdlp + ["--skip-download", flag, "--sub-langs", lang, "--sub-format", "json3",
                                "-o", str(work / "%(id)s.%(ext)s"), url], capture_output=True, text=True)
    files = list(work.glob(f"{vid}.*.json3"))
    if r.returncode != 0 or not files:
        return None, (r.stderr.strip() or "caption download failed")[-300:]
    segs = []
    for e in json.load(open(files[0])).get("events", []):
        t = "".join(s.get("utf8", "") for s in e.get("segs") or []).replace("\n", " ").strip()
        if t:
            segs.append({"start": e.get("tStartMs", 0) / 1000, "text": t})
    return {"title": meta.get("title"), "channel": meta.get("channel"), "track": lang,
            "track_kind": "uploader" if flag == "--write-subs" else "automatic",
            "chapters": [{"start": c["start_time"], "title": c["title"]} for c in meta.get("chapters") or []],
            "segments": segs}, None


def via_api(py, vid):
    code = (
        "import json,sys\n"
        "from youtube_transcript_api import YouTubeTranscriptApi\n"
        "t=YouTubeTranscriptApi().fetch(sys.argv[1], languages=['en-US','en','en-GB'])\n"
        "print(json.dumps([{'start':s.start,'text':s.text} for s in t]))\n"
    )
    r = subprocess.run([str(py), "-c", code, vid], capture_output=True, text=True)
    if r.returncode != 0:
        return None, r.stderr.strip()[-300:]
    return {"title": None, "channel": None, "track": "en", "track_kind": "unknown",
            "chapters": [], "segments": json.loads(r.stdout)}, None


def write_md(vid, d, out):
    url = f"https://www.youtube.com/watch?v={vid}"
    lines = [f"# {d['title'] or vid}", "", f"Source: {url}"]
    if d.get("channel"):
        lines.append(f"Channel: {d['channel']}")
    lines.append(f"Captions: {d['track']} ({d['track_kind']})")
    chapters = d["chapters"]
    if chapters:
        lines += ["", "## Chapters", ""]
        lines += [f"- [{hms(c['start'])}]({url}&t={int(c['start'])}s) {c['title']}" for c in chapters]
    lines += ["", "## Transcript", ""]
    ci = 0
    for s in d["segments"]:
        while ci < len(chapters) and s["start"] >= chapters[ci]["start"]:
            lines += ["", f"### {chapters[ci]['title']}", ""]
            ci += 1
        lines.append(f"[{hms(s['start'])}] {s['text']}")
    out.write_text("\n".join(lines) + "\n")


def main():
    if len(sys.argv) < 2:
        die("usage: yt-transcript.py <youtube-url-or-id> [outdir]  (see --help)")
    if sys.argv[1] in ("-h", "--help"):
        print(__doc__.strip())
        return
    vid = video_id(sys.argv[1])
    outdir = Path(sys.argv[2] if len(sys.argv) > 2 else ".").expanduser().resolve()
    outdir.mkdir(parents=True, exist_ok=True)
    work = CACHE / "work" / vid
    work.mkdir(parents=True, exist_ok=True)
    py = ensure_venv()
    d, err = via_ytdlp(py, vid, work)
    if d is None:
        print(f"yt-transcript: yt-dlp refused ({err}); trying youtube-transcript-api", file=sys.stderr)
        d, err2 = via_api(py, vid)
        if d is None:
            die(f"both methods failed. yt-dlp: {err} | api: {err2}. "
                "From a server or datacenter IP YouTube often blocks both: try from a home connection, "
                "or use a hosted scraping service that offers a YouTube transcript tool.")
    if not d["segments"]:
        die("the caption track came back empty")
    md = outdir / f"{vid}.md"
    write_md(vid, d, md)
    (outdir / f"{vid}.json").write_text(json.dumps(d, indent=1))
    print(md)
    print(f"{len(d['segments'])} lines, {len(d['chapters'])} chapters, captions {d['track']} ({d['track_kind']})")
    print(f"first line: {d['segments'][0]['text']}")


if __name__ == "__main__":
    main()
