# Pipeline and versions

## A folder per film, a folder per version

```
acme-bookings-setup/
  brief.md               what the viewer will be able to do, audience, length, destination
  script.md              approved script
  shot-plan.json         one row per spoken step (see assets/shot-plan.example.json)
  sources/               raw captures, never edited in place, each with its sha256
  narration/             the approved voice track(s), original files kept
  versions/
    v1/  master.mp4  captions.vtt  chapters.json  notes.md
    v2/  ...
  credits.md             every tool, track and asset used, with licences
```

- A new render is a new version folder. Never overwrite a file someone has watched.
- Scripts that build a version write into a new folder and refuse to overwrite an old one.
  To start a new film, copy the scripts and change the paths; editing the old ones in place
  makes the old version impossible to rebuild.
- Keep the source project (editor project, composition code, mix scripts) in version control
  or on a backed-up drive, and write its path in the version's `notes.md`. A source folder that
  lived only on one laptop has been lost.

## Narration and timing

- Lock one voice, model and settings for the whole film. Check a sample with every product
  name. Listen to sentence endings.
- Get word timings from the final audio with a speech-to-text model (for example
  faster-whisper). ASR passing is not proof of pronunciation: listen.
- Cut silence from the measured sound (`ffmpeg -af silencedetect`), never from ASR gaps.
  Find each line's real first and last sound, cut in the middle of the real pause, and fade
  about 12 ms each side. Voice services can mark a line's end well after the sound stops.

## Presenter clips (if any)

- Make the lip sync from the exact final audio. Use that same audio in the mix.
- A presenter clip made at 25 fps keeps its real duration on a 30 fps timeline: convert it
  with `fps=30`, and compute lengths in seconds.
- Check the eyes and mouth on every frame where you cut away. Never cut on a blink.

## Sound assembly

- Assemble decoded PCM speech on the final timeline, then encode the audio once. Joining
  separately encoded chapter tracks leaves gaps and clicks.
- One continuous music bed with a short equal-power loop seam, at a steady level set by
  measurement (details: `stock-music-thumbnails`).
- Long films: render chapters once and cache them, build one continuous soundtrack, cut at
  exact frames.

## Render

- Render the first 60 seconds first and look at it before the full render.
- Use a high-quality encode for the master (for example H.264, CRF 14 to 18, yuv420p) and make
  smaller delivery copies from it.
- Delete temporary render bundles after use; they can copy every asset and fill a disk.

## Chapters

- Build the chapter map and caption times from the measured final frames, never from draft
  timing. Rebuild every later timestamp after any change in length.
- Compare times at fine precision. A rounded time once opened the previous chapter.
- Each chapter title names a real section and starts on its first spoken word.

## Edits after review

- Feedback on a cut authorizes the next version. Make it, do not stop to acknowledge.
- If a cut crosses a caption cue, rewrite and re-time that cue. A burned-in caption needs a
  new picture render; changing the VTT file does not fix it.
- Changing one line means one new presenter clip for that line, not all of them.
