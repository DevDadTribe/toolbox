# Recipes

Each recipe is the shortest path that still gives a finished, checked video. Start every one
with the "Work in this order" steps in `SKILL.md`.

## Quick share (the Loom job)

1. Record screen and camera in BluCaster.
2. Agent: transcribe, cut the false starts, clear ums and long pauses.
3. Add a zoom on the one step that matters.
4. Captions from the transcript.
5. Export and share. Copy the link, and the animated preview for email if wanted.
6. Open the link yourself and press play.

Ask: "Clean up my last recording, cut the pauses, caption it and give me a share link."

## Tutorial

1. Load `video-brief-script-shots`. Write the outcome line ("After this, you can book a client in
   Acme Bookings") and a shot for every spoken step.
2. Make demo data in the app. No real people.
3. Record each task in BluCaster at full size. Start wide enough to show where the control lives,
   move to it, click, hold the result two seconds.
4. Narrate: your own voice, or load `narration-and-presenter` for one AI voice.
5. Edit: cut by words, zoom with the maths in `production-format.md`, never upscale.
6. Load `captions-and-chapters`. Build chapters from the final cut only.
7. `review-and-publish`, then share.

Long tutorials (over five minutes, many screens): load `long-tutorial-pipeline`.

## Training series

A tutorial per task, the same intro, voice, presenter, music and brand in every one. Keep one
manifest per video and one style file for the series (voice id, presenter portrait, music track,
caption style, intro and outro). A new video copies the style file; it never re-picks a voice.

## Presenter film

1. Load `narration-and-presenter`.
2. Final script, then final narration, checked by ear.
3. One portrait for the presenter, approved before any paid lip sync. Reuse it for every film.
4. Lip sync from the exact narration file. See `presenter-and-ugc.md` for timing.
5. Cut presenter shots with real screen shots from BluCaster. The face opens, guides between
   sections and closes; the screen does the teaching.
6. Watch every presenter line at full size for lip timing.

## UGC ad

1. Load `video-ads` and the UGC part of `presenter-and-ugc.md`.
2. Pick a cast member with a fixed face and a matching conversational voice.
3. Build a start picture of the whole room first, then animate from it.
4. Sound like a phone: room echo sized to the place, the place's own sound under the voice.
5. Real BluCaster screens of the product, captions inside the safe band, three sizes.
6. Hook in the first 1.5 seconds. End on the end card.

## Ad film

Load `ad-film-director`. It holds the shot pack, the cost check before any paid clip, and the
sound master. Record the product shots in BluCaster.

## YouTube edit

1. Record or import the takes.
2. Agent: cut by words, arrange camera and screen, balance sound, zoom on key moments.
3. Load `captions-and-chapters` and `stock-music-thumbnails`.
4. Export MP4, then upload with your normal YouTube flow.

## Fix a video

1. Import the file into BluCaster (the original stays unchanged).
2. Save a checkpoint.
3. Make the fix: cut words, re-caption, reframe.
4. Export as a new version with a new name.
5. If captions were burned into the picture, the picture must be rendered again; a new caption
   file does not fix burned-in text.

## Live

Set up presenter mode, add the YouTube or Facebook destination, prepare the next layout in
private and apply it as a clean cut. Test the stream to a private destination first.
