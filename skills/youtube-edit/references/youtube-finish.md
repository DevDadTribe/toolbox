# Finishing a YouTube video

Checked against YouTube's own help pages; re-read them if a number here looks wrong.

## The first 30 seconds

- Say the payoff in the first 10 seconds: what the viewer will have at the end.
- No logo sting, no "hey guys, welcome back". A 2 to 3 second title card at most, after the hook.
- Show the result early (the finished thing, working), then explain how.

## End screen (last 5 to 20 seconds)

- YouTube lets you add an end screen in the last 5 to 20 seconds of a video that is at least 25 seconds long.
- Leave room for the clickable elements: keep the last 20 seconds calm, with the face or a plain branded background, no captions or busy graphics in the middle and right of the frame.
- Say the next step out loud ("watch this one next"), because many viewers never look at the elements.

## Chapters

- Write them from the transcript times. The first chapter starts at 0:00, you need at least 3, and each is at least 10 seconds long.
- Plain names a viewer would search for ("Set up the camera", "Edit the first cut"), not "Part 2".

## Sound

- Speech at about -14 LUFS integrated, peaks under -1 dBTP (YouTube turns louder videos down anyway).
  `ffmpeg -i in.mp4 -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:v copy out.mp4`
- Music under speech sits 18 to 24 dB below the voice. No music under the hook line.

## Export

- Long form: 1920x1080 or 3840x2160, H.264 High, 30 or 60 fps (match the camera), yuv420p, AAC 48 kHz.
- Shorts: 1080x1920, same settings, keep text inside the middle area (the bottom fifth is covered by the caption and buttons; the right edge by the like and share column).
- Thumbnail: 1280x720 JPG or PNG under 2 MB. Make it with `stock-music-thumbnails` (one face, three words at most, your own colours).

## Before upload

- Watch it once at full speed. Look for: a cut mid-word, a jump in sound level, a graphic over the face, text that runs off a phone screen, a figure the transcript misheard.
- Description: first two lines say what the video does; then chapters; then links.
- Keep the master, the cut and every render in the output folder from `settings.json`.
