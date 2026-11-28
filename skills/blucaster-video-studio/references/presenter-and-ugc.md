# Presenters, avatars and UGC

These lessons come from real paid productions. Tool names and models were checked in November
2026; check your provider's current list and prices before you spend.

## The voice comes first

- One voice for the whole film. Record its id, model and settings in the manifest.
- Generate narration through the provider's API and keep the original file. Never record it by
  playing it in a browser.
- Stock "narrator" voices read as AI. For UGC, search the provider's voice library for a
  conversational or social-media voice that matches the person's age, gender and accent.
- Fill the narration from the approved script text at the moment you send it. A reworded draft
  line once reached the audio while the captions showed the approved words.
- Listen. Speech-to-text "passing" does not prove a brand name is said right.
- When one line changes, re-make only that line (with timestamps and the text before it), splice
  it at the line's start, and redo only that presenter clip.
- Put about half a second of quiet room sound before the first word you send to lip sync.
  When the voice starts in frame one, the mouth starts wrong.

## The face

- One portrait per presenter, approved by eye before any paid lip sync. Reuse it everywhere.
  Never make a new face for a small change.
- Show the person the exact image the lip sync will use, after every clean-up. A blurred copy
  nobody approved once went to a paid take.
- Zoom in on every new portrait before showing it: shirt patches and laptop stickers with real
  brand marks or scrambled words, a fake phone status bar at the top of a "selfie", skin
  problems, mouth open or closed.
- Ask for clear, healthy skin with real texture: not airbrushed, not plastic.
- Make the portrait in the shape of the film. A 9:16 take dropped into a 16:9 frame shows eyes
  and hair; make a 16:9 portrait first for a 16:9 film.
- A face that talks for under about 5 seconds rarely closes its lips on "p" and "b". Give short
  lines to the screen, not the face.
- Give every on-camera line air: face settled 0.5 s before the first word, cut away at least
  0.4 s after the last.

## Lip sync timing

- Some lip-sync models deliver 25 fps. Convert to the film's rate (`fps=30`) and keep the same
  duration; never just relabel the frame rate.
- Measured on one model: the mouth opens about 100 ms before the sound. Hold the face two or
  three frames to line it up, and check by eye at "p", "b", "t" and every cut.
- Your render tool may delay the audio. Measure once with a flash-and-click test and correct it.
- Place each face clip on whole frames. Clip starts kept as seconds drifted a frame late.

## UGC: it must sound filmed on a phone

- Sound sells or kills it. If a presenter looks real but sounds like AI, the ad fails.
- Add room echo sized to the place (a garage rings, outdoors is dry) and the place's own sound
  under the voice, about 16 to 23 dB below it.
- "UGC" still needs a set: a creator corner with lights and a mic reads better than a plain room.
- Every UGC character who appears in more than one clip gets an identity record before the second
  clip is bought: the reference picture, face shape, the fine details (freckles, lines between the
  eyebrows, moles), hair, clothes. Every later clip must match it. Name those details in every
  continuation prompt.
- Plan a walk-and-talk as one route. Each shot starts where the last one ended.
- Start every paid AI clip from a start picture that fixes the whole room, never from a text
  prompt plus a face.
- Background faces in AI video melt when small. Ask for shallow focus and few extras.
- A phone screen facing the camera must show a real page, edge to edge inside the bezel, or stay
  blank.
- Run a free local speech-to-text pass on every AI clip that speaks. One model said "pork" for
  "fork", and a voice changer keeps the wrong sound.
- Comedy needs direction of the performance, not only the words: beats, timing and emotion per
  line. Skip generic stock music under comedy; use room sound, foley and one end sting.
- End on the end card. A joke after the card reads as a second ending.

## AI scenes (B-roll)

- Make only the shots real footage cannot. AI scenes never stand in for how the product works;
  the product shots are real BluCaster recordings.
- Never use a VPN or region trick to reach a model blocked where you are.
- Record model, settings, cost and output for every clip.
- Check physics, hands, text and stray logos frame by frame.

## Money

- Video clips cost far more than voice. Say the cost of each batch and get a yes first.
- The credit counter can lag minutes behind. Do not trust a zero right after a call.
- Write a receipt before you submit a job and never resubmit a job that has one.
- After a restart, check the old job is dead before starting a new one. A second run once doubled
  a bill.
- Pending in the provider's screen is not failed. Wait; do not resubmit.
