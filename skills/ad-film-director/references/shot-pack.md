# The shot pack

One JSON file holds the whole ad. The lint reads it, the generator reads it, the edit reads it.
`examples/pack-example.json` is a full sample that passes.

```json
{
  "ad": {"name": "", "brand": "Acme Notes", "format": "9:16", "length_s": 24,
         "formula": "chain | question | montage", "concept": "one sentence",
         "claim": "the one product claim", "cta": "the last line",
         "competitors": ["names the lint must refuse"], "banned_words": [],
         "narrator": {"voice_id": "", "say_as": {"Acme Notes": "ack-mee notes"}},
         "vo": [{"at_s": 0.4, "text": "Look at your notes."}],
         "music": {"plan": "custom | picked | none", "brief": "tempo, feel, where the hit lands"}},
  "shots": [{
    "id": "s1", "purpose": "hook | reaction | escalate | claim | product | button",
    "type": "spectacle | performance | product",
    "gen_s": 8, "use_s": 2.5, "sound": "silent | native", "takes": 2,
    "start_frame": "path to an approved still, or null",
    "prompt": "the full stand-alone prompt",
    "beats": [{"t": "00:00-00:03", "action": "", "emotion": "", "audio": ""}],
    "dialogue": "", "negative": "subtitles, captions, on-screen text, watermark, logo, music",
    "reuse_clip": false
  }]
}
```

`reuse_clip: true` marks a shot cut from a clip another shot already pays for, so the cost is not
counted twice. `music.plan` is `custom` (a track made for this cut), `picked` (a track the person
chose) or `none` (room tone, foley and one sting).

## Prompt template (every shot)

```
[Camera and lens]. [Who: an adult ..., full look, repeated every time]. [Where and light].
[00:00-00:03] action. Face cue: ... SFX: ...   then the next beats.
Ambient: ...   Style: ...   No subtitles, no on-screen text, no music.
```

## Rules the lint enforces

- Stand-alone: 300+ characters, a camera term, a light or style term, an ambient line.
- Beats cover the clip, 2 to 4 of them, each with an action and a sound. A performance shot also
  needs a face or body cue on every beat and one held pause or reaction beat.
- Dialogue: 18 words at most in 8 s, 8 at most on a spectacle shot. Speaking shots are at most a
  third of the ad.
- Hard names are written the way they sound in `say_as`. The lint asks for an entry for the
  brand and for any spoken word with a capital inside it (a word like "iPad" or "AcmeSync").
- Never the word "music" in a prompt (the model mixes it loud and it cannot be removed); it goes
  in `negative`. Never age words ("young", "23-year-old"): say "an adult".
- Never a mood word (happy, sad, angry, scared, excited, nervous, anxious): write the face cue.
- No real brands or film titles, no prices, no income claims, nothing in `ad.competitors` or
  `ad.banned_words`.
- The ad has a hook first (3 s or less on screen), a claim or product shot, and a button last.
- With prices and `--cap`: takes times price must fit under the cap.

## From a still (the safer path)

Make the frame first from the approved face or prop, show the person the exact file, then
animate it. From a frame, simple prompts work best: camera move plus one action per person. Long
prompts fight the frame. A continuation of a person already on screen is the exception: paste the
fine-detail lock from `performance-direction.md` section 6, in full.

## The whole scene goes in the still

A clip made from words and a face picture lets the model build the room, and it builds odd
things (a freezer between two cabinets, a second phone). So start every paid clip from a still,
and make the still prompt specific: camera position, then each part of the frame by name (LEFT
HALF, RIGHT HALF, BEHIND, ON THE TABLE), each object with a count, and a NOT IN THE PHOTO list.
Name the thing that went wrong before in plain words ("exactly two doors, one above the other;
nothing stands on top of the fridge"). The video prompt then locks the room in one line and
names one action. Look at the still at full size first; paint small marks out locally, for free.
One take per clip from a good still, a second take only where the first fails.

Check whether your video API takes a start frame at all. Some only take a picture as a "subject"
or "style" reference, which keeps the face but not the room.

## Worked shot (spectacle, silent, 2 shots from one clip)

"Wide tracking shot from a chase boat, 35mm, golden hour. An adult man in a navy suit and bare
feet, short dark hair, calm half-smile, stands on a white surfboard, holding a phone at chest
height, eyes on the lens. Open ocean, long clean swell, warm backlight, spray in the air.
[00:00-00:04] He rides the face of the wave and types with one thumb without looking down. Face
cue: half-smile, shoulders loose. SFX: board hiss, wind. [00:04-00:08] A shark fin rises beside
the board and keeps pace; he glances at it, nods once, looks back to the lens. Face cue: one small
nod. SFX: deep water surge. Ambient: open sea, gulls far off. Style: high-end commercial, crisp,
natural colour. No subtitles, no on-screen text, no music."
