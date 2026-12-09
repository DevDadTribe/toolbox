#!/usr/bin/env python3
"""Fix the names speech-to-text gets wrong, in a transcript.json from talking-head-b-roll's transcribe.mjs.
    python3 fix_names.py transcript.json        (rewrites it in place, prints each change)
Your own names live in the settings file (see settings.example.json): "names": [["heard", "meant"], ...].
"heard" is a regular expression matched on whole words, case ignored. A few common tech names are built in."""
import json, os, re, sys

BUILT_IN = [  # (heard, meant)
    (r"you ?tube", "YouTube"), (r"chat ?g ?p ?t", "ChatGPT"), (r"i ?message", "iMessage"),
    (r"hub ?spot", "HubSpot"), (r"go ?high ?level", "GoHighLevel"), (r"pipe ?drive", "Pipedrive"),
]

def settings_path():
    return os.environ.get("YOUTUBE_EDIT_SETTINGS") or os.path.join(
        os.path.expanduser("~"), ".config", "youtube-edit", "settings.json")

def load_fixes(path):
    fixes = list(BUILT_IN)
    if os.path.exists(path):
        for pair in json.load(open(path)).get("names", []):
            if isinstance(pair, list) and len(pair) == 2 and all(isinstance(x, str) and x for x in pair):
                fixes.insert(0, (pair[0], pair[1]))  # your own names win over the built-in ones
    return fixes

def fix(text, fixes, log):
    for pat, good in fixes:
        new = re.sub(rf"\b{pat}\b", good, text, flags=re.I)
        if new != text:
            log.add(f"{pat} -> {good}"); text = new
    return text

def main(p):
    fixes = load_fixes(settings_path())
    d = json.load(open(p)); log = set()
    for ln in d.get("lines", []):
        ln["text"] = fix(ln["text"], fixes, log)
    # words: fix single words, and two-word splits ("hub spot") by joining the pair into the first word
    w = d.get("words", []); i = 0
    while i < len(w):
        pair = (w[i]["text"] + " " + w[i + 1]["text"]) if i + 1 < len(w) else None
        joined = fix(pair, fixes, set()) if pair else None
        if pair and joined != pair and " " not in joined.strip(" .,?!"):
            w[i]["text"] = fix(pair, fixes, log); w[i]["end"] = w[i + 1]["end"]; del w[i + 1]
        else:
            w[i]["text"] = fix(w[i]["text"], fixes, log)
        i += 1
    json.dump(d, open(p, "w"), indent=1)
    print("\n".join(sorted(log)) or "no changes")

if __name__ == "__main__":
    main(sys.argv[1])
