# Presenter: portrait, lip sync, identity

## The portrait

- Make the portrait in the **film's aspect ratio**. A 9:16 take placed in a 16:9 film either reads
  as a phone clip or, cropped to cover, shows only eyes and hair with the mouth off screen. For a
  16:9 film, make a 16:9 portrait from the approved face first.
- Ask for clear, healthy skin with real texture ("no blemishes, real skin texture, not plastic,
  not airbrushed"). A prompt for "small imperfections" can read as breakouts.
- Ask for plain background objects (books, a plant, a speaker) and list what must not appear
  (toys, posters, logos, words). If something odd shows up, make a new portrait. Do not blur a
  patch out; soft patches are seen at once.
- **Zoom in on every new portrait before showing it:** clothing for real brand patches, screens
  and stickers for scrambled words or near-real logos, a fake phone status bar at the top of a
  "selfie", skin, whether the mouth is open or closed. Generators add these even when told not to.
- Show the person you make it for the **exact file** the lip sync will use, after every clean-up,
  and get a yes on that file. A lip sync run on a copy they never saw is money spent on a take
  they may reject.

## Lip sync

1. One generation per on-camera line, from the **exact final narration** for that line.
2. Put about **0.5 s of quiet room tone before the first word** and about **0.6 s after the last**
   in the audio you send. When speech starts on frame one, the face snaps from a still photo into
   talking in a few frames. Trim the quiet back out in the edit if needed.
3. Note the output frame rate. Many lip-sync tools return 25 fps; convert with `fps=30` (or your
   delivery rate) and keep the duration in seconds. Never reinterpret 25 fps frames as 30.
4. Wait for the job. Never resubmit while it shows pending or "failed" on a page that lags.
5. Download once, hash it, keep it next to its receipt.
6. Use the same audio in the final mix that drove the lips.

## Timing air around each on-camera line

- The face is fully on screen and settled **at least 0.5 s before** the first word.
- The cut away starts **at least 0.4 s after** the last word ends (measured sound, not the
  character time).
- Keep on-camera lines **about 5 s or longer**. Very short takes often never close the lips on
  "p", "b" or "m".
- Check the eyes on every frame of a cut away (the last second of the take through the end of the
  transition). Never cut on a blink; trim, or play open-eye frames.

## Framing

- In a chest-up 16:9 take the face can be under a fifth of the frame width, and the expression is
  lost in a small card. Crop about 1.3x from the top (eyes in the top third).
- Do not scale a 720p take up to full 1920 width; keep it in a card or crop within its pixels.
- Captions, end cards and the platform's bottom bar never cover the face on 9:16.

## Checking the lips

- **Timing:** cross-correlate the take's audio with the narration at several offsets; a peak at
  zero lag near 1.0 means the audio lines up. This proves timing only, not mouth shape.
- **Closed-lip test:** at every "p", "b" and "m", the lips must close. Pull the frames at those
  word times and look. A take can pass the correlation and fail this.
- **Full size:** watch three sentences at full size, start, middle and end of each take, and every
  changed line.

## Checking the face moves like a person

Measure each new take against takes the person you make it for already likes: blinks per 10 s,
brow travel, smile and mouth range, head travel, face width in the frame. Look at close-up frame
sheets, then show a short preview with the voice before building the full film. The lever is the
voice read, the portrait and the framing; most lip-sync tools take no expression prompt.

## The identity record (any presenter who appears in more than one clip)

Make it from the first approved take, before a second clip is bought.

1. A folder of stills from that take only: a front view with the eyes on the lens, a frame
   mid-line, the frame where the face's marks read strongest, and a tight face crop.
2. A `SET.md` that names only the marks this person really has (moles, freckles in their places,
   lines between the brows, hairline). Do not invent marks.
3. One number: the face-box height divided by width on an eyes-level front view, from a face
   detector such as OpenCV's YuNet (a three-quarter turn reads taller and is not the check). Write
   the band for this person. A later front view outside a tight band around it is a reject. The
   number belongs to this person only; never reuse it for someone else.
4. A labelled side-by-side of aligned face crops, old and new.

Brightness checks miss freckles thinning, so look at the marks themselves.

### Continuation prompts

When a new clip continues an approved face, freeze the fine detail for the whole clip: name the
marks, say no mark is added or removed, hair stays real strands and flyaways. Ban in the negative
prompt: beauty filter, airbrush, plastic skin, extra freckles, erased lines, illustrated hair, ink
edges, cartoon, painting. Never start the next clip from a frame that already lost those details.
The clear-skin portrait advice above is for a brand-new still only.

## Background people in AI clips

Every background face must read as real. Prevent it at generation: shallow-focus phone shot, few
extras, extras turned away, no second speaker. Repair tools rarely fix a melted face cheaply. Never
punch in on an extra; cut the shot instead. Show the cost per second and a zoomed before and after
on the first clip before buying more.
