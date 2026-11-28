---
name: video-brief-script-shots
description: Turn a video ask into three files before anything is recorded or paid for - a video brief, an outcome-first script, and a shot list where every spoken instruction has a matching real shot (where it lives, the click, the result). Covers script rules (say what the viewer will be able to do first, no unavailable features, speech spelling apart from screen spelling), the approval steps before any paid voice, avatar or AI clip, immutable versions, and a production manifest with a checker script. Load it first for any tutorial, walkthrough, product demo, explainer, setup video, sales film or video ad, and whenever someone says "make a video", "script this", "shot list", "storyboard", "plan the tutorial" or asks why a finished film shows the wrong screen while the voice talks.
metadata:
  license: AGPL-3.0-or-later
  copyright: "2026 DevTribe Labs"
  homepage: https://github.com/DevDadTribe/toolbox
---

# Video brief, script and shot list

Most bad product videos are lost before the first frame. The voice says "click Save" while the
screen shows a pop-up covering Save. A feature gets narrated that does not work yet. A paid avatar
take is made from a script line that changed an hour later. Each of these is a planning miss, and
each one costs a full re-render or a paid retake.

This skill makes three small files first: a **brief**, a **script**, and a **shot list** that
pairs every spoken step with a real shot. Nothing paid happens until the person you make it for
has read the script.

The examples use an invented product, **Acme Bookings** (a scheduling app), and an invented
presenter, **Sam**. Swap in your own.

| File | What it holds |
|---|---|
| `references/script-rules.md` | how to write the words: outcome first, one step per line, what never to say |
| `references/shot-list.md` | the shot list format, the context-action-result rule, framing and zoom math |
| `references/approvals-and-versions.md` | what needs a yes, spending caps, receipts, versions, failures seen in real productions |
| `assets/production-manifest.json` | the blank manifest you fill as you go |
| `examples/acme-bookings-manifest.json` | a filled example |
| `scripts/verify_manifest.py` | checks the manifest (and the film, with ffprobe) |

## When to use it

Every video that teaches, demos or sells a product: long tutorials, setup videos, integration
demos, walkthroughs, explainers, sales films, short ads. Skip it for a raw screen recording sent
to one teammate.

## The order

1. **Read the real product first.** Open the app. Click through the flow you will teach. Note
   which controls exist today, their exact labels, and what each one does. Do not plan from a
   help article or a memory; both drift from the product.
2. **Write the brief** (shape below). If the `brief-builder` skill is installed, use its format
   and add the video fields here.
3. **Write the script** by `references/script-rules.md`. Run it through `anti-ai-slop-copy`.
4. **Write the shot list** by `references/shot-list.md`. Every line that teaches gets a shot.
5. **Get the script approved.** The person you make it for reads the script and the shot list
   before any paid narration, avatar or AI clip. See `references/approvals-and-versions.md`.
6. **Hand off** to the production skills: `narration-and-presenter` for the voice and face,
   `captions-and-chapters` for captions and chapter maps, `motion-design` for anything that
   moves, `long-tutorial-pipeline` for long chaptered films, `video-ads` or `ad-film-director`
   for ads, `stock-music-thumbnails` for the bed and the thumbnail, `review-and-publish` for the
   review cut and going live.
7. **Fill the manifest as you go.** Run `scripts/verify_manifest.py` before every review cut.

## The brief: twelve lines

Write it in `brief.md` beside the project. Keep the asker's own words in line 1.

```
1. The ask, in their words: "..."
2. Kind: long tutorial | setup video | integration demo | walkthrough | explainer | ad
3. Viewer: who watches, what they already know
4. Outcome: after this video the viewer can ... (one sentence, a real task)
5. Frame and length: 1920x1080 30 fps, about 3 min (or 1080x1920 under 60 s, etc.)
6. Presenter: none | narrator only | on-camera presenter "Sam" (one voice, one face)
7. Demo data: which demo account, which fake contacts, what must never be on screen
8. In scope: the features shown (each one works today)
9. Out of scope: features that are not ready, said out loud so nobody films them
10. Brand: logo file, colours, fonts, where the end card points
11. Paid steps and cap: voice, avatar, AI clips, music; the spending cap; who says yes
12. Destination: where it goes live, and who gives the publish word
```

Line 9 matters more than it looks. A tutorial that shows a feature labelled "beta" or "coming
soon", or narrates it, teaches the viewer to click something that fails. Cut the shot instead.

## Hard rules

1. **Outcome first.** The first sentence says what the viewer will be able to do. Not who you
   are, not what the product is.
2. **Every instruction has a real shot.** Context (where the control lives), action (the click,
   the scroll, the typing), result (what changed on screen). No still card stands in for a
   procedure.
3. **Only working features.** Never narrate "beta", "pilot" or "coming soon", and never show a
   feature that does not work today. Status words that help the viewer stay safe (Draft, Off,
   Paused) are fine; availability labels are not.
4. **Demo data only.** A purpose-made demo account, invented contacts, test numbers you own.
   Never a real customer, a real inbox, a payment page, or browser bookmarks and tab titles.
5. **One voice, one face, the whole film.** Decide it in the brief. The `narration-and-presenter`
   skill holds the voice and avatar rules.
6. **The script is locked before anything is paid for.** A paid take made from a draft line is
   wasted when the line changes.
7. **Every revision is a new version** (v1, v2, v3). Never overwrite an approved master.
8. **Credit only the tools you used.** "Made with X" needs a real X step and a receipt.
9. **Publish only on an explicit word**, separate from approval of the cut. Then prove the
   served file plays.

## Default numbers

Starting points that held up in real productions. Change them in the brief when the job needs
it, not silently.

| Kind | Frame | Length | Speech loudness |
|---|---|---|---|
| Long tutorial | 1920x1080, 30 fps | 8 to 30 min, chapters | -16 LUFS, -1.5 dBTP |
| Setup video | 1920x1080, 30 fps | 1 to 5 min | -14 to -16 LUFS |
| Integration demo | 1920x1080, 30 fps | 60 to 90 s, music throughout | -14 LUFS |
| Walkthrough | 1920x1080, 30 or 60 fps | 1.5 to 3 min | -14 to -16 LUFS |
| Social ad | 1080x1920, plus 1080x1350 and 1080x1080 | 15 to 30 s | about -18 LUFS, -2 dBTP |

Check the destination's own loudness and safe-zone guidance before you trust this table.

## The manifest and its checker

`assets/production-manifest.json` records the film, its frame size, chapters, sources with
hashes, captions, shots, tool credits and review gates. The checker reads only the files the
manifest names; it never scans folders.

```bash
python3 -I scripts/verify_manifest.py --help
python3 -I scripts/verify_manifest.py --structure-only examples/acme-bookings-manifest.json
python3 -I scripts/verify_manifest.py path/to/manifest.json   # also probes the film with ffprobe
python3 -I scripts/verify_manifest.py --self-test             # builds a 2 s test film with ffmpeg and checks it
```

It fails on: a film whose size, fps or frame count differs from the manifest; chapters with gaps
or that do not cover the film; a changed source file (sha256); an upscaled source; captions
outside the timeline or overlapping; availability-label words in captions; a teaching shot
missing its context, action or result; no tool credits. A pass is structural only. It does not
prove the picture reads, the voice sounds right, or the lips match. Those are human gates, and the
manifest's `review` block keeps them `pending` until someone has looked and listened.

## Say what you checked

End every hand-off with what was checked and what is **NOT VERIFIED**, in those words. "The
checker passed" is not "the film is good".
