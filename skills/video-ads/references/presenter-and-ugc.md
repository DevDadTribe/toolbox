# Presenters and the UGC look

A presenter ad lives or dies on the face. Prove the face before the build, and keep every line
the presenter speaks long enough and clean enough that nobody sees the machine.

## Casting

- Cast for the audience you sell to. A new character the brief did not ask for is a cast change:
  say so and get a yes before any face or voice is bought.
- Casting must read at a glance. Look at the frames, not the prompt.
- One approved portrait per presenter. Reuse it; never make a new face for a small change.
- Never present an AI presenter as a customer. They speak to "you" and say what the product does.

## The portrait

- Ask for clear, healthy skin with real texture ("no acne, no blemishes, real skin texture, not
  plastic and not airbrushed"). Asking for "small imperfections" can read as breakouts.
- Zoom in on every new portrait before anyone sees it: chest pockets and sleeves for real brand
  patches, stickers and screens for scrambled words, the top edge of a "phone selfie" for a drawn
  status bar, skin for breakouts, the mouth open or closed. Image models put real logos on
  clothes asked for "no logo".
- Ask for plain objects behind the person ("books, a plant, a speaker; no toys, no figurines, no
  game consoles, no posters"). Blurring objects out afterwards leaves soft patches people see.
- For a 16:9 film, make a 16:9 portrait from the approved face before lip sync. A 9:16 take
  dropped into a 16:9 card with a cover crop shows only eyes and hair.
- Show the person the EXACT image the lip sync will use, after every clean-up, and get a yes on
  that file before the paid take.

## Lip sync timing

- Put about 0.5 s of quiet room tone before the first word you send to the lip-sync model, and
  about 0.6 s after the last. A voice that starts on frame 0 makes the face snap from a still
  into speech in a few frames, and people see it at once. Trim the quiet in the edit.
- On screen, the face is settled at least 0.5 s before the first word, and the cut away starts at
  least 0.4 s after the last word ends. Cutting on the next line's start clips the mouth.
- No on-camera line shorter than about 5 s. Short takes often fail to close the lips on p, b and
  m. Check lip closure on every bilabial sound; a voice-to-mouth correlation score can pass a bad
  take.
- Many lip-sync models open the mouth a little before the sound (about 0.1 s is common). Measure
  your model's lead once and hold the face a few frames to match.
- Lip-sync models often take no expression prompt. The levers are the voice read, the portrait
  and the framing.
- Never retime an old lip sync onto new words. When one line changes, re-read only that line
  (with its neighbours for context), splice at the line's start, and redo only that take.

## Framing the face

- A chest-up 16:9 take puts the face at under a fifth of the width. In a small card the
  expression is lost: crop in from the top (eyes in the top third). Do not blow a 720p take up to
  full 1920 width.
- A 9:16 take inside a 16:9 film sits in a portrait card, not a cover crop.
- Captions, end cards and the platform's bottom bar never cover the face.
- Measure a new take against a take you already like (blinks per 10 s, brow and head movement,
  mouth range, face size in frame), look at close-up frame sheets, then show a short preview with
  the voice.

## The UGC look

"UGC" means it looks and sounds filmed on a phone by a real person in a real place.

- Picture: a specific person with two or three real styling details, an attitude instead of a
  pose (mid-thought, a half-smirk, never a model smile), a lived-in place, phone framing (arm's
  length, or a friend filming from the side). Window light and a lamp, not a lit studio.
- A "creator at a mic" look is different: a dim room seen diagonally into a corner, the corner
  off-centre behind the person, practical lights, deep shadows. A bright wall shot flat-on reads
  as a flat background.
- Sound: the voice gets a phone-mic tone, a room sized to the place (outdoors nearly dry, a
  garage rings), and the place's own sound quietly under it, well below the voice. A voice that
  is clean while the room looks busy sounds read, not filmed.
- If the person looks good but sounds like AI, the ad fails. Pick a conversational library voice
  over a default one, and listen in the full mix.

## Phones and screens on camera

- A phone or laptop screen that faces the camera is never black. Plan a lit screen in the start
  still, or lay a real page (or blank glass) over it after, every edge on the inner bezel. Check
  the corners in a zoom.
- A phone seen from the back can carry a floating notification instead.
- Text on a phone in the shot: who sent it and why must read in one glance ("Your bike is
  fixed. - Sam, Corner Cycles"). A text someone ignores looks ignorable; a text someone fears is
  visibly harmless.

## The same person in more than one clip

Freeze the fine detail. Name the marks in the approved first take (brow lines, each freckle,
moles, hairline, real hair strands) in every continuation prompt, and ban beauty filters,
airbrushed skin, added or erased freckles and drawn hair in the negative. Save an identity record
(stills from the approved take plus a short note of the marks and one face measure in that
person's own range) before the second clip, and reject a clip that does not match it.
`ad-film-director` (`references/performance-direction.md`, sections 6 and 7) has the full method.
