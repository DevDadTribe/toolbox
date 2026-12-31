# Multi-camera, webinar, and podcast sync guide

Use this guide whenever a video has more than one video feed or more than one filmed speaker:
webinars, podcasts, interviews, panel talks, and screen shares with a live camera.

A second-pass cut can look sharp while quietly leaving one guest's mouth out of sync. Check every
camera feed before handoff, not just the host.

---

## 1. Capture clean multi-stream footage

Good capture prevents most sync headaches:

- **Record separate tracks when you can.** Turn on isolated camera and audio recording per speaker
  (for example Zoom separate audio files, Riverside/SquadCast ISO tracks, or separate OBS sources).
- **Use one constant frame rate (CFR).** Lock cameras and screen captures to the same rate (30 fps
  or 29.97 fps) before hitting record. Never assume `29.97` (`30000/1001`) equals `30`.
- **Give separate devices a sync mark.** If two cameras record independently, clap once on camera
  at the start and once at the end so constant offset and slow drift are easy to spot.
- **Keep originals untouched.** Work in a separate copy folder and never overwrite source files.
- **Flattened gallery recordings.** If you only have one combined Zoom or Meet gallery recording,
  crop each speaker's moving tile once from the best original while keeping the full program mix
  on the primary audio track.

---

## 2. Establish the clocks before editing

Before making any cuts, inventory every video and audio file with `scripts/probe_streams.py`:

```bash
python3 -I KIT/scripts/probe_streams.py host.mp4 guest.mp4 screen.mp4
```

Pass `--json` for machine-readable output or `--scan-frames 120` (any positive frame count) to
check real frame timestamps for variable frame rate (VFR) when container headers look clean.
Separate audio-only files (such as `.wav` or `.m4a` voice tracks) are checked for sample-rate and
start-time alignment without triggering a missing-video warning.

Resolve every warning before cutting:

1. **Normalize VFR once.** If any camera or phone recording is VFR, conform it once to the target
   constant frame rate against presentation timestamps before frame-accurate editing (for example
   `-vf fps=30000/1001 -fps_mode cfr`).
2. **Match audio sample rate.** Conform mixed audio sample rates (such as 44.1 kHz and 48 kHz) to
   one program rate (48 kHz recommended) and choose **one program audio clock**.
3. **Keep a source-to-output edit map.** Record camera ID, audio ID, source in/out, output in/out,
   frame rate, and crop for every kept segment. Quantize cut boundaries once on the conformed grid
   so captions, chapters, speaker switches, and graphics all read the same clock.
4. **Build speaker turns from the voices.** Make the speaker turn list from the audio and corrected
   transcript, including interruptions, laughter with speech, goodbyes, and both sides of overlap.
   Never build the turn list from whichever face happened to stay visible in an auto-cut.

---

## 3. Keep live speakers visible and synced

- **Live video during speech.** Keep the speaking person visible in matching live video. During a
  slide or screen share, place a live camera inset beside the graphic instead of covering the
  speaker with a full-screen still.
- **Both faces during overlap.** When two people speak over each other, keep both live cameras on
  screen in separate, non-overlapping tiles so neither voice comes from a closed mouth.
- **Never fake missing coverage.** Never substitute a headshot, slow zoom on a photo, looped clip,
  listener reaction from another moment, or synthetic mouth. If a speaker truly has no usable video
  for a range, list the exact timecodes and sources checked, request the original file first, and
  only with explicit owner approval use relevant moving material labeled honestly as off-camera
  audio (record it as an exception, never as a lip-sync pass).

---

## 4. Check and repair lip sync on EVERY camera feed

Apply this pass on the source before cutting, and again on the exported master after any edit or
second-pass recut:

1. **Aim for zero offset (at most 1 frame error, at most 1 frame drift).**
2. **Inspect clear plosives (`p`, `b`, `m`, `t`, `k`) with audio waveform and frame stepping.**
   Record signed offset as `picture_frame - sound_frame`:
   - Positive (`+2`) means the picture is **late** (lips move after the sound).
   - Negative (`-2`) means the picture is **early** (lips move before the sound).
3. **Check every speaker and every cut:**
   - Watch each full speaking turn at normal speed with sound on.
   - Sample the first phrase, middle phrase, and last phrase of every turn, plus anchors at most
     10 seconds apart.
   - Check **both sides of every edit/cut** and check the final line separately (an average near
     zero can hide equal and opposite errors).
4. **Optional local mouth meter (second opinion only).** If `ghost-editor` installed the local
   MediaPipe face landmarker in `~/.venvs/media`, you can run `scripts/lipsync_check.py` on a
   steady single-mouth crop. On macOS, the script runs MediaPipe inside a no-network sandbox
   (`sandbox-exec` denying `network*`) so MediaPipe cannot send usage telemetry to Google; video
   never leaves the device. On non-macOS systems where that sandbox is unavailable, it refuses to
   run unless you pass `--allow-mediapipe-network` explicitly.

   ```bash
   ~/.venvs/media/bin/python -I KIT/scripts/lipsync_check.py take.mp4 \
     --times 15,75,150 --window 30 --crop 480:270:200:100
   ```

   **Coordinate order warning:** `--crop` takes `W:H:X:Y` (ffmpeg order: width, height, x, y),
   whereas `mouth` in `review.json` below takes `[X, Y, W, H]`.

   Confirm each time window contains only that speaker, use windows of at least 15 seconds (30 s
   recommended), and sanity-check on a known-good clip plus a deliberately shifted copy. A flat
   peak, short window, low visibility, occlusion, or overlapping speech returns `confidence=low`
   and cannot prove sync; step frames manually and leave unresolved anchors empty rather than
   entering `0`.
5. **Repair only the camera that is off:**
   - **Constant offset:** shift ONLY that camera stream (`-itsoffset` or trim/pad on that single
     video feed). Never shift the entire audio mix to fix one guest.
   - **Slow drift over a long webinar:** measure two clean anchors `(P0, A0)` and `(P1, A1)` and
     resample that camera at `P0 + (t - A0) * (P1 - P0) / (A1 - A0)`. Verify an independent middle
     point between the anchors, and split/refit across any layout change or dropped-frame jump.

---

## 5. Run the hard export sync gate before handoff

Before calling a multi-camera or webinar export done, run `scripts/sync_gate.py` on the final
zero-based CFR MP4.

### Step 1: Write `plan.json` (integer output frames)

```json
{
  "fps": "30",
  "frames": 120,
  "speakers": ["host", "guest"],
  "turns": [["host", 0, 90], ["guest", 75, 120]],
  "caption_mode": "none",
  "chapter_mode": "none",
  "captions": [],
  "chapters": []
}
```

`caption_mode` and `chapter_mode` each accept `embedded` (verified against actual MP4 tracks),
`external`, `none`, or `burned` (captions only). External or burned modes require
`caption_checked: true` or `chapter_checked: true` in `review.json` after manual review.

- `captions`: ordered, non-overlapping list of `[start_frame, end_frame]` integer pairs (for
  example `[[0, 45], [45, 90]]`).
- `chapters`: sorted unique integer frame numbers; when non-empty, the first chapter must be `0`
  (for example `[0, 60]`).
- Rotated exports are refused; bake rotation into the pixels before gating.

### Step 2: Inspect the export and get its hashes

```bash
python3 -I KIT/scripts/sync_gate.py export.mp4 plan.json
```

This checks video/audio clocks, VFR, packet continuity, and full decode, prints the SHA-256 hashes
of `export.mp4` and `plan.json`, and exits `HOLD` until a human reviews the actual file.

### Step 3: Watch, measure every feed, and run the full gate

Save `review.json` beside the media (never commit personal media or reviews into a shared skill):

```json
{
  "reviewer": "Your Name",
  "render": "<sha256-of-export.mp4>",
  "plan": "<sha256-of-plan.json>",
  "timeline_checked": true,
  "shots": [
    {
      "speaker": "host",
      "camera": "cam-host",
      "start": 0,
      "end": 90,
      "kind": "live",
      "mouth": [310, 282, 100, 56],
      "watched": true,
      "anchors": [[5, 0], [45, 0], [85, 0]]
    },
    {
      "speaker": "guest",
      "camera": "cam-guest",
      "start": 75,
      "end": 120,
      "kind": "live",
      "mouth": [920, 282, 100, 56],
      "watched": true,
      "anchors": [[78, 0], [97, 0], [116, 0]]
    }
  ]
}
```

Run the gate:

```bash
python3 -I KIT/scripts/sync_gate.py export.mp4 plan.json review.json
```

Any clock error, VFR jump, audio gap or oversized audio packet, rotated export, stale hash,
uncovered speaking turn, reused tile during overlap, frozen mouth crop, missing
start/middle/end/10-second anchor, error above 1 frame, or drift above 1 frame across a speaking
turn exits non-zero (`HOLD`). Fix the affected feed, re-export, and re-run.

Note on pauses: the freeze veto flags any mouth box that stays motionless for about 0.5 seconds. If
a speaker truly holds completely still during a long silent pause inside a turn, split the speaking
turn around the pause or verify the `mouth` `[X, Y, W, H]` box covers the moving mouth.

**Honest limit:** `sync_gate.py` checks clocks, decode, packet continuity, turn coverage, crop
motion, and evidence consistency. **It cannot hear words, verify speaker identity, or catch a
forged sign-off.** A real watch and listen always has the final veto.
