#!/usr/bin/env python3
"""Turn talking-head-b-roll's transcript.json (words + lines) into the openai-whisper shape
(segments[].words[].word/start/end) that snap_boundaries.py reads.
    python3 to_whisper_json.py transcript.json whisper.json"""
import json, sys
d = json.load(open(sys.argv[1])); words = d["words"]; segs = []; j = 0
for ln in d["lines"]:
    ws = []
    while j < len(words) and words[j]["start"] < ln["end"] - 0.01:
        ws.append({"word": " " + words[j]["text"], "start": words[j]["start"], "end": words[j]["end"]}); j += 1
    segs.append({"start": ln["start"], "end": ln["end"], "text": ln["text"], "words": ws})
json.dump({"text": " ".join(s["text"] for s in segs), "segments": segs}, open(sys.argv[2], "w"), indent=1)
print(f"{len(segs)} segments, {j} of {len(words)} words placed")
