#!/usr/bin/env python3
"""Check a video production manifest, and optionally the film it names.

Reads only the files the manifest names; never scans folders. Standard library only.
Probing the film needs ffprobe on PATH; --self-test also needs ffmpeg.

A pass is structural. It does not prove the picture reads, the voice sounds right or the lips
match: those are human gates, kept in the manifest's "review" block.

Exit codes: 0 pass, 1 fail, 2 bad input or missing tool.
"""
import argparse
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
from fractions import Fraction
from pathlib import Path

REQUIRED = ["title", "version", "fps", "width", "height", "film", "durationInFrames",
            "toolCredits", "chapters", "shots", "sources", "captions", "review"]
AVAILABILITY = re.compile(
    r"\b(coming soon|beta|pilot|labell?ed beta|not (yet )?available)\b", re.I)
SHA256 = re.compile(r"^[0-9a-f]{64}$")
MAX_LINE = 42
MAX_LINES = 2


def sha256_of(path):
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def probe(film):
    if not shutil.which("ffprobe"):
        raise RuntimeError("ffprobe not found on PATH (install ffmpeg), or use --structure-only")
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-count_frames",
        "-show_entries", "stream=width,height,nb_frames,nb_read_frames,r_frame_rate",
        "-of", "json", str(film)])
    streams = json.loads(out).get("streams", [])
    if not streams:
        raise RuntimeError("no video stream in " + str(film))
    info = streams[0]
    frames = info.get("nb_frames")
    if not frames or frames == "N/A":
        frames = info.get("nb_read_frames")
    info["frames"] = int(frames)
    return info


def check_caption_text(text, warnings, label):
    lines = text.split("\n")
    if len(lines) > MAX_LINES:
        warnings.append(f"{label}: more than {MAX_LINES} lines")
    for line in lines:
        if len(line) > MAX_LINE:
            warnings.append(f"{label}: line longer than {MAX_LINE} characters")


def verify(path, structure_only=False):
    data = json.loads(path.read_text(encoding="utf-8"))
    errors, warnings = [], []
    missing = [k for k in REQUIRED if k not in data]
    if missing:
        return {"status": "fail", "errors": ["missing keys: " + ", ".join(missing)],
                "warnings": [], "review": data.get("review", {})}
    root = path.parent
    total = data["durationInFrames"]
    if not isinstance(total, int) or total <= 0:
        errors.append("durationInFrames must be a positive whole number")

    if not structure_only:
        film = (root / data["film"]).resolve()
        if not film.is_file():
            errors.append("film not found: " + data["film"])
        else:
            info = probe(film)
            if int(info["width"]) != data["width"]:
                errors.append(f"film width {info['width']} differs from manifest {data['width']}")
            if int(info["height"]) != data["height"]:
                errors.append(f"film height {info['height']} differs from manifest {data['height']}")
            if info["frames"] != total:
                errors.append(f"film has {info['frames']} frames, manifest says {total}")
            if Fraction(info["r_frame_rate"]) != Fraction(data["fps"]):
                errors.append(f"film fps {info['r_frame_rate']} differs from manifest {data['fps']}")

    cursor = 0
    ids = set()
    for chapter in data["chapters"]:
        cid = chapter.get("id", "?")
        if cid in ids:
            errors.append("duplicate chapter id: " + cid)
        ids.add(cid)
        if not chapter.get("title"):
            errors.append("chapter without a title: " + cid)
        if chapter.get("startFrame") != cursor or chapter.get("endFrame", 0) <= cursor:
            errors.append("chapter gap, overlap or empty span: " + cid)
        cursor = chapter.get("endFrame", cursor)
    if data["chapters"] and cursor != total:
        errors.append(f"chapters end at frame {cursor}, film has {total}")

    shot_ids = set()
    for shot in data["shots"]:
        sid = shot.get("id", "?")
        if sid in shot_ids:
            errors.append("duplicate shot id: " + sid)
        shot_ids.add(sid)
        if shot.get("kind") == "teach":
            for part in ("context", "action", "result"):
                if not str(shot.get(part, "")).strip():
                    errors.append(f"teaching shot {sid} has no {part}")
        if not shot.get("source"):
            errors.append(f"shot {sid} has no source recording")

    for source in data["sources"]:
        name = source.get("file", "?")
        if source.get("scale", 1) > 1:
            errors.append("upscaled source pixels: " + name)
        expected = source.get("sha256", "")
        if not SHA256.match(expected):
            errors.append("source has no valid sha256: " + name)
            continue
        if structure_only:
            continue
        file = (root / name).resolve()
        if not file.is_file():
            errors.append("source not found: " + name)
        elif sha256_of(file) != expected:
            errors.append("source checksum changed: " + name)

    previous_end = 0
    for index, cue in enumerate(data["captions"], 1):
        label = f"caption {index}"
        start, end = cue.get("startFrame", -1), cue.get("endFrame", -1)
        if not 0 <= start < end <= total:
            errors.append(f"{label} outside the timeline")
        if start < previous_end:
            errors.append(f"{label} starts before the previous caption ends")
        previous_end = max(previous_end, end)
        text = cue.get("text", "")
        if AVAILABILITY.search(text):
            errors.append(f"{label} narrates an availability label: {text!r}")
        check_caption_text(text, warnings, label)

    if not data["toolCredits"]:
        errors.append("record the tools actually used in toolCredits")

    pending = [k for k, v in data["review"].items() if v != "pass"]
    status = "fail" if errors else "structural-pass"
    return {
        "status": status,
        "errors": errors,
        "warnings": warnings,
        "review": data["review"],
        "humanGatesPending": pending,
        "note": "Structural checks only. Picture, listening and lip sync need a person."
                + (" Film and source files were not opened (--structure-only)." if structure_only else ""),
    }


def self_test():
    for tool in ("ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            print(f"self-test needs {tool} on PATH", file=sys.stderr)
            return 2
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        film = tmp / "test-film.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i",
                        "testsrc2=size=320x180:rate=30:duration=2", "-pix_fmt", "yuv420p",
                        "-c:v", "libx264", str(film)], check=True)
        source = tmp / "take.mp4"
        shutil.copy(film, source)
        manifest = {
            "title": "self test", "version": "v1", "fps": 30, "width": 320, "height": 180,
            "film": film.name, "durationInFrames": 60, "toolCredits": ["ffmpeg"],
            "chapters": [{"id": "a", "title": "A", "startFrame": 0, "endFrame": 30},
                         {"id": "b", "title": "B", "startFrame": 30, "endFrame": 60}],
            "shots": [{"id": "S1", "line": 1, "kind": "teach", "context": "page",
                       "action": "click", "result": "badge", "source": source.name}],
            "sources": [{"file": source.name, "sha256": sha256_of(source), "scale": 1}],
            "captions": [{"startFrame": 0, "endFrame": 30, "text": "Click Save."}],
            "review": {"picture": "pending"},
        }
        good = tmp / "good.json"
        good.write_text(json.dumps(manifest))
        first = verify(good)
        manifest["durationInFrames"] = 61
        manifest["captions"].append({"startFrame": 20, "endFrame": 40, "text": "Coming soon"})
        bad = tmp / "bad.json"
        bad.write_text(json.dumps(manifest))
        second = verify(bad)
    ok = first["status"] == "structural-pass" and second["status"] == "fail"
    print(json.dumps({"selfTest": "pass" if ok else "fail",
                      "goodManifest": first["status"], "goodErrors": first["errors"],
                      "planted": second["status"], "plantedErrors": second["errors"]}, indent=2))
    return 0 if ok else 1


def main():
    parser = argparse.ArgumentParser(
        description="Check a video production manifest (and its film with ffprobe).")
    parser.add_argument("manifest", nargs="?", type=Path, help="path to the manifest JSON")
    parser.add_argument("--structure-only", action="store_true",
                        help="check the manifest alone; do not open the film or source files")
    parser.add_argument("--self-test", action="store_true",
                        help="build a 2 s test film with ffmpeg, check a good and a planted-bad manifest")
    args = parser.parse_args()
    if args.self_test:
        return self_test()
    if not args.manifest:
        parser.error("give a manifest path, or --self-test")
    try:
        result = verify(args.manifest.resolve(), args.structure_only)
    except (OSError, ValueError, RuntimeError, subprocess.CalledProcessError) as error:
        print(json.dumps({"status": "error", "error": str(error)}, indent=2))
        return 2
    print(json.dumps(result, indent=2))
    return 1 if result["errors"] else 0


if __name__ == "__main__":
    sys.exit(main())
