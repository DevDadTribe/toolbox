# Chapters and timestamps

## The chapter map

Plan the chapter list with the script (title, the settings each chapter covers, its first spoken
words). After the final edit, measure each chapter's real start frame:

1. The chapter starts on its section intro if there is one, else on the first frame of its first
   spoken word (from the final word timings), or on the cut into that section if the cut comes
   first.
2. Chapters run back to back: each one ends where the next starts. The last one ends at the
   film's final frame.
3. Store frames, not seconds: `{"id", "title", "startFrame", "endFrame"}` with the film's fps. Turn
   frames into seconds only when writing an output.
4. Check: no gaps, no overlap, the map covers the whole film (the `video-brief-script-shots`
   manifest checker does this), and each chapter's first frame shows what its title says.

## YouTube chapters

YouTube builds chapters from timestamps in the description. Its rules (check YouTube's help page,
they can change):

- the first timestamp is `0:00`;
- at least three timestamps;
- each chapter is at least 10 seconds long;
- timestamps go in rising order, one per line, time first, then the title.

```
0:00 What you'll set up
0:10 Connect your calendar
0:40 Share your booking link
```

YouTube works in whole seconds, so a chapter that starts at 10.4 s shows as 0:10.
`scripts/chapters_to_youtube.py` rounds down and checks all four rules. If rounding down lands
inside the end of the previous section's last word, move the cut, or start the chapter a beat
earlier in the edit.

Chapter titles: short, the task in the viewer's words ("Share your booking link"), not internal
names. Run them through `anti-ai-slop-copy`.

## Setting and feature timestamps

A long tutorial is easier to use when each setting it explains has its own link (a "jump to
Reminder timing" button, or `?t=` in a link).

- Take each setting's time from the final word timing of the line that names it, as a frame.
- Each setting link must land inside its chapter. Check by frame: `chapter.startFrame <=
  setting.frame < chapter.endFrame`.
- Play every link after upload. A seek that lands one frame early shows the previous chapter.

## Player data

Keep chapters and settings in a generated file next to the film, for example
`acme-calendar-v3.chapters.json`, with a header line saying which film version it belongs to:
"generated from acme-calendar-v3; keep with that film". Regenerate it for every new version.
Never hand-edit times in it.

A WebVTT chapters track (`kind="chapters"`) lets web players show chapter names on the scrub bar.
`scripts/chapters_to_youtube.py --vtt` writes one.

## After any cut

A trim of half a second moves every later caption, chapter and setting link. After any change in
length, rebuild all three from the new edit and play-test the chapter links again. Old player data
with a new film is the most common chapter bug.
