# Captions

## Where the words and times come from

- **Times:** word timestamps from the final audio. faster-whisper (`word_timestamps=True`) or
  Whisper's word-level output both work. Use `small.en` or larger for product names.
- **Words:** the approved script, screen spelling. Walk the transcript word by word against the
  script and replace every wrong spelling ("acme booking" becomes "Acme Bookings", "a p i" becomes
  "API"). Keep the transcript's times.
- If the voice and the script differ (an ad-lib that was kept), caption what is said, and fix the
  script so the next version agrees.
- A speech-to-text match is not proof the voice said the word right. Listen.

## Building cues

- **Break at phrase ends,** not mid-phrase. Keep an article with its noun, a verb with its
  particle ("click on"), a number with its unit.
- **End a cue at a sentence end** when the cue is already long enough to read.
- **Start a new cue after a pause** of about 0.6 s or more.
- **Two lines at most** on 16:9, split near the middle at a word gap, bottom line not much longer
  than the top.
- **Duration:** at least about 1 s (short words can be held into the gap after them), at most about
  6 s. Extend a short cue into silence after it, never into the next cue.
- **Reading speed:** about 17 to 20 characters a second at most. Faster than that, split or trim.
- **Clamp each end to the next start.** Some players stack overlapping cues.
- **Snap to frames** when burning in, so a cue never starts between frames.

`scripts/captions_from_words.py` applies these rules and warns on reading speed.

## Word-group captions for social

Short-form captions show 2 to 4 words at a time, large, with the spoken word tinted or lifted.
Rules that hold:

- Every cue still comes from the corrected word list.
- At most two text pieces on screen at once (a caption and one callout).
- Mark the face, hands and action in three frames per shot first, then place captions only in
  free space.

## Safe zones

- **16:9 tutorial:** lower third by default. Move the caption when the click target or a pop-up
  sits there; never cover what the voice names. Keep clear of footer text burned into captures.
- **9:16:** the platform draws buttons, a caption of its own and a profile row over the bottom and
  right side. Keep text inside the central area (for a 1080x1920 frame, roughly x 90 to 990 and
  y 250 to 1500 is a safe starting box). Check each platform's current overlay; they change.
- **Text size:** at least 30 px at 1080p for tutorials; about 48 to 60 px for vertical social.
- High contrast: an outline or soft shadow behind light text, or a solid panel if the picture
  is busy.

## Burned-in versus sidecar

| | Burned-in (open captions) | Sidecar SRT or VTT (closed captions) |
|---|---|---|
| Viewer can turn off | no | yes |
| Works when the platform autoplays muted | yes | only if the player shows them |
| Searchable, translatable, screen-reader friendly | no | yes |
| Fix a typo | re-render the picture | edit the file and upload again |
| Best for | social, ads, short loops | YouTube, web players, long tutorials, accessibility |

For any film with speech, ship a sidecar. Add burned-in captions for social and ads. When both
exist, they must say the same words, and the burned-in ones must be re-rendered after any edit.

## File formats

**SRT**

```
1
00:00:00,000 --> 00:00:02,400
In three minutes you'll connect

2
00:00:02,400 --> 00:00:05,100
your calendar and take your first booking.
```

Numbered cues, comma before milliseconds, blank line between cues, UTF-8.

**WebVTT**

```
WEBVTT

00:00:00.000 --> 00:00:02.400
In three minutes you'll connect

00:00:02.400 --> 00:00:05.100 line:85%
your calendar and take your first booking.
```

`WEBVTT` header, dot before milliseconds, optional cue settings (`line:`, `position:`, `align:`).

## Serving sidecar files on the web

- Serve VTT as `text/vtt`, UTF-8.
- Keep the file on the same origin as the page, or send the right CORS headers; a cross-origin
  track without them silently does not load.
- A strict Content Security Policy can block a `data:` VTT; serve a real file.
- Use versioned file names (`acme-calendar-v3.en.vtt`) so a cached old file never plays with a
  new cut.
- Load the page in a real browser, turn captions on, and watch the first and last cue.
