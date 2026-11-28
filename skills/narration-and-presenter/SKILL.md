---
name: narration-and-presenter
description: Make the voice and the face of a product video - one text-to-speech voice for the whole film, the settings and receipts to keep, pronunciation and sentence-ending checks, word timestamps, whole-track drop-out and voice-drift checks, then (only after the final narration is locked) an AI presenter portrait, lip sync from that exact audio, lip and face measurements, and an identity record that keeps the same person across clips. Also says when to skip the face and go narrator-only. Load it for any narration, voiceover, text-to-speech, AI presenter, talking head, avatar, lip sync or "make the presenter look real" job, with tools such as ElevenLabs or Creatify, and whenever a voice drifts, sounds flat, ends lines like questions, or lips miss the words.
metadata:
  license: AGPL-3.0-or-later
  copyright: "2026 DevTribe Labs"
  homepage: https://github.com/DevDadTribe/toolbox
---

# Narration and presenter

The voice carries a product video. Viewers forgive a plain picture; they leave when the voice
changes speaker halfway, fades out at minute four, or ends every line like a question. An AI
presenter raises the stakes again: a face that snaps from still to speech, or lips that miss a
"p", reads as fake in one second.

This skill sets the voice first, checks it end to end, and only then makes the face from that
exact audio. The examples use an invented product, **Acme Bookings**, and an invented presenter,
**Sam**.

| File | What it holds |
|---|---|
| `references/voice.md` | text-to-speech route, settings, receipts, pronunciation, endings, timestamps, one-line fixes, acceptance gates |
| `references/presenter.md` | narrator-only or a face, the portrait, lip sync, timing air, lip and face checks, the identity record |
| `scripts/narration_windows.py` | measures a narration file across its whole length: level by window, drop-outs, long gaps, quiet lead and tail |

Plan the film first with `video-brief-script-shots`. Captions and chapters come after, in
`captions-and-chapters`.

## The order (do not swap steps 3 and 5)

1. **Lock the script.** The approved script and its sha256 hash. No paid voice from a draft.
2. **Pick one voice and one setup** for the whole film: provider, voice id, model, settings,
   output format. Write it in the brief. Test a short sample with the brand names in it.
3. **Make the final narration** through the provider's API or an authenticated integration, and
   save the original file before you touch it. Keep a receipt.
4. **Check the whole narration** (`references/voice.md`, acceptance gates): pronunciation,
   sentence endings, level across the full length, no change of speaker. Listen to all of it.
5. **Only then make the face.** One lip-sync take per on-camera line, from that exact audio. Never
   reuse an old take under new words.
6. **Check the lips and the face** in the rendered film, not the source clip
   (`references/presenter.md`).
7. **Hand off** to `captions-and-chapters`, then `review-and-publish`.

## Hard rules

1. **One voice, the whole film.** Never two voices for one narrator, never a model change midway.
   If a line must change, re-read only that line with the same voice, model and settings.
2. **Original audio from the provider, saved as delivered.** Never record a browser playing the
   voice back. Check the download is complete: right type, not empty, full decode.
3. **Keys stay out of files.** No API key in a script, receipt, log, screenshot or chat. Use the
   provider's connector or your secret store.
4. **Final narration before lip sync.** A face made from a draft line is wasted money.
5. **A yes before every paid batch, with a cap.** Voice, portrait, lip sync, AI clips. Check the
   current price; record the balance before and after. Never resubmit a job that shows pending.
6. **Show the exact image the lip sync will use** to the person you make it for, after every
   clean-up step, and get a yes on that file.
7. **Speech-to-text proves neither pronunciation nor identity.** It hears "acmebooking" and passes.
   Listen.
8. **Loudness alone proves nothing about the voice.** A whole-file LUFS can pass while the last
   two minutes sit 14 dB down.
9. **Follow the platform's AI disclosure.** Tick the AI-content box where the platform asks for
   it. Whether the picture also carries a label is a choice for the person you make it for; ask.
10. **Say what is NOT VERIFIED.** If nobody listened to the full track, say so in those words.

## Narrator-only or a presenter

Pick narrator-only (voice over the product, maybe kinetic type) when:

- the film is mostly screen and a face would cover the product;
- most spoken lines are short (an on-camera line under about 5 seconds rarely lip-syncs cleanly);
- the budget will not cover a portrait, takes and a retake;
- nobody can check lips at full size before it ships.

Pick a presenter for a warm opening, section intros in a long tutorial, a sales film or an ad
hook, and keep the presenter's time on screen to the lines that earn it. Details in
`references/presenter.md`.

## Quick checks

```bash
# whole-file level, peaks, true peak
ffmpeg -hide_banner -i narration.mp3 -af loudnorm=print_format=summary -f null - 2>&1 | tail -12

# level across the whole length, drop-outs, gaps, quiet lead and tail
python3 -I scripts/narration_windows.py narration.mp3
python3 -I scripts/narration_windows.py --help

# every take decodes end to end
ffmpeg -v error -i narration.mp3 -f null - && echo decodes
```

Starting loudness targets: tutorials about -16 LUFS speech, -1.5 dBTP; web demos about -14;
social ads about -18 LUFS, -2 dBTP. Check the platform's own guidance.

## Tools named here

ElevenLabs (voices, timestamps, some lip-sync models), Creatify (lip sync), ffmpeg, Whisper or
faster-whisper (word times), Praat (pitch edits), OpenCV (face detection). They are examples.
Check each tool's current models, rights and price before a paid run.
