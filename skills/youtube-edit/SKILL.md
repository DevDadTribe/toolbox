---
name: youtube-edit
description: Edit your own on-camera footage into a finished YouTube video, tutorial or set of Shorts, on your own Mac. The front door that chains the kit in order - best take of each line and dead air out (ghost-editor), a word-timed transcript with your names fixed (whisper.cpp, local), graphics landed on the exact words (talking-head-b-roll, lower-thirds, chart-animation), Shorts picked by score, snapped to sentence edges and cropped to follow the face, then YouTube finishing (hook, end screen, chapters, loudness, export). Three stops for you to check; it never uploads. Use when someone hands over a camera, OBS or phone recording and says "edit my YouTube video", "cut my takes", "remove the pauses", "add graphics", "make Shorts from this" or "edit this talking head". Mac with Apple silicon only.
metadata:
  license: AGPL-3.0-or-later
  source: https://github.com/AgriciDaniel/claude-shorts
  pinned: a369fad9d8 (2026-04-10)
---

# YouTube edit

AI does the rough cut, the graphics and the clips. You make the final taste pass.

In this file, `KIT` means the folder this SKILL.md is in, and `SKILLS` means the folder the
helper skills live in: `~/.agents/skills` (or `$YOUTUBE_EDIT_SKILLS_DIR` if the person set it).
Claude Code sees them through links in `~/.claude/skills`.

## 0. Once per Mac

Run `bash KIT/scripts/install.sh --plan` before setup. Review the listed commits, helper
scripts, licenses, network access, package sources and files they can change. Show the person
the plan and get their permission. Never treat the printed ID as permission. Full setup runs
third-party code and can download changing packages (about 4.5 GB, 10 to 30 minutes).
If you cannot vet those tools, use `--skills-only --plan` for just the pinned helpers or stop.
After review use `bash KIT/scripts/install.sh --reviewed <ID>` with the matching ID. For
helpers alone put `--skills-only` before `--reviewed`. Review again if the ID changes.

Settings live in `~/.config/youtube-edit/settings.json` (the installer makes it):

- `output_dir`: where every render goes. Default `~/Movies/YouTube edits`.
- `names`: your own names that speech-to-text gets wrong, as `["heard", "meant"]` pairs. See
  `KIT/settings.example.json`. On the first edit, ask the person for their name, brand and product
  names, and add them.

## What stays private

- Speech-to-text runs on the Mac. Video never leaves it.
- Gemini stays off unless the person adds their own key. ghost-editor would send video frames to
  Google for its B-roll vision check, so say that plainly before anyone sets `GEMINI_API_KEY`.
- HyperFrames sends usage reports by default. The installer switches them off in
  `~/.hyperframes/config.json` and inside ghost-editor. Run HyperFrames through
  `KIT/scripts/hf-quiet.sh` too. If a HyperFrames skill offers to send a usage note
  (`hyperframes events`), skip it.
- Never upload anything. The person publishes.

## 1. Bring the footage in

- Make a folder for this video inside `output_dir`. Keep the original untouched.
- Probe it first: `ffprobe -v error -show_entries stream=width,height,avg_frame_rate:format=duration -of compact in.mp4`.
- Never re-encode the master until the final render.

## 2. Takes and dead air (ghost-editor)

- **One clean take**: `~/.venvs/media/bin/python SKILLS/ghost-editor/scripts/autocut.py in.mp4 --vad --min 0.35`
  prints the speech islands with pauses removed. Cut them with ffmpeg; keep 0.10 s of breath at each edge.
- **Many takes** (retakes, false starts): ghost-editor's raw-cut steps pick the best take of each
  sentence: `rawcut_prep.sh -> vad_pauses.py -> islands_tx.py -> facescan.py --pts -> takes.py -> plan_cut.py -> subcheck.py`.
  Read `SKILLS/ghost-editor/references/take-selection.md` first. Stop there: ghost-editor's own
  assemble step makes a vertical reel, not a YouTube video.
- **Stop 1:** `python3 KIT/scripts/cut_from_plan.py build/plan.json in.mp4 --sheet takes/` makes
  `takes/index.html` with the first and last frame and the words of every kept piece. Show it and
  wait for the person's OK. Best-take picking is new in this kit: tell them to check every pick.
- Then cut the 16:9 master at the camera's own size, at 30 fps (ghost-editor plans every cut on a 30 fps grid):
  `python3 KIT/scripts/cut_from_plan.py build/plan.json in.mp4 --out cut.mp4`.
- ghost-editor's 19 styles make vertical reels. Use them only for a reel, never for the long video.

## 3. Transcript with word times

`node SKILLS/talking-head-b-roll/scripts/transcribe.mjs cut.mp4 transcript.json --engine whisper`
(local whisper.cpp; keep `--engine whisper`, the other engines upload the audio). Then always `python3 KIT/scripts/fix_names.py transcript.json`.

Transcribe the CUT file, not the raw one, so every time matches the edit.

## 4. Graphics: Speaker, Overlay or Cover

Plan line by line with `talking-head-b-roll` (its SKILL.md is the method): A Speaker (the person is
the point), B Overlay (one fact beside the face), C Cover (full frame, 3 to 8 s, for steps,
numbers, how it works). Open and close on the speaker; no speaker-only stretch over about 8 s.

- Timing: structure leads by about 6 frames, a key number lands on its word, a punchline waits for the reveal.
- Run `render.mjs page.html --check` until it says nothing, then look at a still of every scene
  yourself: the check cannot see text running through a line.
- Name straps and subscribe reminders: `lower-thirds`. Real numbers as a chart: `chart-animation`.
- Words on screen come from what was said. Never invent a figure.

## 5. Shorts from the long video

1. Score candidates with `KIT/references/clip-scoring.md`. **Stop 2:** show the person the top
   picks with scores and wait for their choice before rendering any.
2. Write them as `{"segments":[{"id","start","end"}]}` and snap:
   `python3 KIT/scripts/to_whisper_json.py transcript.json whisper.json`, then
   `~/.venvs/media/bin/python KIT/scripts/snap_boundaries.py --segments picks.json --transcript whisper.json --input-video cut.mp4 --output snapped.json`.
3. Cut each to `clips/clip_NN.mp4` (that name is required), then
   `~/.venvs/media/bin/python KIT/scripts/compute_reframe.py --clips-dir clips --content-type talking-head --output reframe.json`
   (`screen` follows the mouse on a screen recording). Apply its crop and scale to 1080x1920.
4. Captions: `captions-and-chapters`, from the snapped transcript.

## 6. Finish

Follow `KIT/references/youtube-finish.md`: payoff in the first 10 s, a calm last 20 s for the end
screen, chapters from the transcript, speech at -14 LUFS, 1080p or 4K export, thumbnail with
`stock-music-thumbnails`. **Stop 3:** the person watches the final cut before it counts as done.

## Rules for the whole kit

- Every helper skill has a `NOTICE.md` with its source, licence and the kit's changes. Keep its LICENSE.
- Titles, descriptions and words on screen go through `anti-ai-slop-copy`.
- Three stops belong to the person: the take picks, the Shorts list, the final watch.
