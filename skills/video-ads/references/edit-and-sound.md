# Edit, captions, sound and export

## Scene grammar for a presenter or narrator ad

1. Hook: the presenter's first line with word-timed type, or a headline card over the most
   striking frame.
2. The problem in one picture.
3. Real product footage, moving: the screen in a slow 3D drift or a push-in, labels landing on
   their spoken cue.
4. Cutaways (B-roll) between product shots, so no single shot holds past about 3 s.
5. One proof beat: a number you can source, a before and after, a real result on screen.
6. The close (the presenter's last line, or the narrator's) and the closing card.

## Cutaways and B-roll

- A cutaway is a metaphor for the line it sits under, or it is cut. Pick it for the word, not
  for looking nice.
- Sources, cheapest first: your own product captures, your own filmed B-roll, licensed stock,
  generated clips. A generated clip under a narrator can be bought silent and given foley.
- Keep a small shared library of cutaways and start each ad from a different second of each clip
  so two ads never show the same frames.
- Real footage stays real: never pass a generated clip off as a real customer's video.

## Motion and transitions

Take durations, curves and stagger from `motion-design`, so the ad moves like the brand's site.
Cuts: zoom-through, masked wipe, push, eased dissolve. No white flashes, nothing linear. In
Remotion, drive every animation from the frame number (`useCurrentFrame()` with `spring()` or
`interpolate()`), never CSS transitions; render stills at every beat and look at them before you
render video. Start clips on whole frames: seconds as floats drift a frame by the later scenes.

## Captions

- Burned in on every size, timed from the final audio with word timestamps. A caption cue ends
  where the next one starts.
- 2 to 5 words a line, the spoken word highlighted if the style allows, a clean edge or shadow
  instead of a box.
- Inside the safe zone of each size (`formats.md`), never over the face or the product action.
- Ship the caption file as well where the platform takes one.
- `captions-and-chapters` covers styles and timing in depth.

## Sound design

- Voice first and finished alone, then effects, then music, then one master.
- Effects: a whoosh on a cut, a pop when a label lands, a riser into the card, an impact on the
  logo. One effect per visible event, each trimmed short, landed 2 to 3 frames before its
  picture, and ducked under the voice. Measure each file first (`volumedetect`) so a long chime
  never sits under a word.
- Music: quiet under speech (about 9 to 12 LU below the voice), up a little in the gaps, ducked
  by a sidechain. Never a stock bed nobody picked. Ship a version without music too.
- Room tone under every shot so cuts never drop to digital silence.
- Read every spoken line back with a speech-to-text model in the full mix, and fix any word it
  misreads.

## The master

Two passes, never one. Pass 1 measures, pass 2 applies a linear loudnorm with those values, then
measure the result again.

```bash
# pass 1: measure
ffmpeg -hide_banner -nostats -i mix.wav -af loudnorm=I=-18:TP=-2:LRA=11:print_format=json -f null -
# pass 2: fill in the measured_* values and offset from pass 1
ffmpeg -y -i mix.wav -af "loudnorm=I=-18:TP=-2:LRA=11:measured_I=..:measured_TP=..:measured_LRA=..:measured_thresh=..:offset=..:linear=true" -ar 48000 master.wav
# check it
ffmpeg -hide_banner -nostats -i master.wav -af loudnorm=I=-18:TP=-2:print_format=json -f null -
```

`ad-film-director/scripts/master_audio.py` does all three and fails outside 0.5 LU:
`python3 -I master_audio.py mix.wav master.wav --lufs -18 --tp -2`.

Targets: about -18 LUFS / -2 dBTP for paid social; about -14 LUFS / -1 dBTP for YouTube and the
web. Check the platform's current spec. Mux the master onto the picture with `-c:v copy`.

Measure your render chain's audio offset once with a test clip (a white flash and a click on the
same frame) and trim it in the master. Measure again after any upgrade.

## Export

- Render each size from its own layout, not a crop of another size.
- H.264, yuv420p, AAC 48 kHz, fast-start (`-movflags +faststart`). Keep to the platform's size
  limit; some upload paths want a copy under about 10 MB.
- Check for HDR tags and very bright whites if the source was HDR; many feeds tone-map badly.
- Every version is a new file (`draft1`, `v1`, `v2`). Never overwrite an approved master.
- For review in a chat, make a preview copy: no spaces in the path, about 720 px wide, CRF about
  24, fast-start, under about 20 MB.
- Keep the source project (edit, scripts, assets) in git or on a backed-up drive and write the
  path down.
