---
name: ad-film-director
description: Direct commercial-grade AI ad films (text-to-video clips such as Veo cut into a funny, cinematic spot) for any brand - concept formulas (the deadpan chain, hook-question-montage, the unhinged montage), spectacle shots (stunts, animals, vehicles, slow motion), a shot pack with timed beats, face and body direction, per-beat sound, a narrator-led script, a custom track, foley, a two-pass master, and gates that stop a weak idea before you pay for clips. Includes a pack linter and a loudness script. Load when someone asks for a commercial, a funny or cinematic ad, a montage ad, a Veo or AI video ad, "production grade", "blow people away", or when an AI ad came out flat, badly acted or with bad music.
metadata:
  license: AGPL-3.0-or-later
  copyright: "2026 DevTribe Labs"
  homepage: https://github.com/DevDadTribe/toolbox
---

# Ad film director

One job: an ad a stranger watches to the end and remembers, made with AI clips, at a quality a
real production house would sign. The usual failure is a flat ad: weak delivery from an
on-camera face, one wrong word in a generated line, and a stock bed nobody chose. Every rule
below exists to stop one of those.

The examples use an invented product, **Acme Notes**, a notes app whose one claim is "every note
is on every device before you look up". Swap in your own product, claim and cast.

Load with it: `anti-ai-slop-copy` (every word), `video-brief-script-shots` (brief and shot list),
`narration-and-presenter` (the voice), `captions-and-chapters`, `motion-design` (type and cuts
around the footage), `review-and-publish` (the review page). For short paid social ads with a
presenter or UGC look, load `video-ads` instead of, or beside, this skill.

## The seven rules that decide the result

1. **The idea carries the ad, not the model.** Crazy people doing crazy things while the product
   stays the calm constant. A reasonable scene with a joke line reads as a video call.
2. **Narrator first. Faces rarely speak.** On-camera lines are where AI shows: wrong words, weak
   delivery, lips. Default to one confident narrator voice over picture. At most one spoken line
   on camera, and it is the button.
3. **The first shot is the ad.** If shot 1 does not stop a thumb in 1.5 s, nothing after it
   matters.
4. **Short shots, many of them.** A spectacle shot is on screen 1.5 to 3 s. One 8 s generation
   holds 2 or 3 timed beats, so one paid clip can give 2 or 3 shots. When one beat fails,
   regenerate only that beat, never the whole clip.
5. **Every prompt stands alone.** The video model remembers nothing. Each prompt names the
   camera, the person, the place, the light, the action per beat, the face cue and the sound per
   beat.
6. **Sound is half the film.** Clean voice, foley on every hit, a track made for this cut, cuts on
   the beat, one master. Never a stock bed nobody picked.
7. **Prove cheap before paying.** Words, then stills, then one clip, then the batch. Each gate
   where money moves gets a yes from the person you make it for.

## The gates, in order

| # | Gate | Output | Cost | Stop if |
|---|---|---|---|---|
| 0 | Brief | product truth, one claim, audience, length, sizes | free | no single claim |
| 1 | Concepts | 3 concepts from `references/formulas.md`, one line plus shot list each | free | none passes the bar test |
| 2 | Script | narrator script plus shot pack JSON; `scripts/lint_pack.py` passes | free | lint fails |
| 3 | Review | one independent reviewer (or several) on the script and pack | review time | score under 9 of 10 |
| 4 | Animatic | the script read by the real voice over stills or cards, with the track | voice plus stills | the person does not laugh |
| 5 | Test clip | ONE paid clip: the hook shot | 1 clip | they say no |
| 6 | Batch | all clips, under a cap that includes retakes | the cap | cap reached |
| 7 | Cut and sound | edit, foley, music, master (`references/sound.md`) | free to small | QA fails |
| 8 | QA and show | `references/qa.md`, a preview in the chat | free | any fail |

Gates 1, 4, 5 and 6 need the person's yes. Show them pictures or sound at each one, in the chat,
not a folder path.

## Budget truth

A strong AI ad can take hundreds of generations for a dozen usable clips. Most teams cannot buy
that, so cut risk before the paid step: narrator instead of lip sync, stills first, timed beats,
short shots. Plan 2 takes per clip and say so in the quote.

Prices change often. Check the current price of each model at the vendor (or the gateway you buy
through) the day you quote, and pass it to the linter: `lint_pack.py pack.json --price-silent N
--price-native M --cap C`. Two patterns hold across vendors: a clip with generated sound costs
more than a silent one, often about double, and spectacle shots under a narrator can be bought
SILENT and get foley, which is cheaper and sounds better. State the exact total and get a yes.
Never retry a paid call that may have gone through; read the account's newest generations first.

## Files

- `references/formulas.md` - three ad structures, the bar test, spectacle a video model does well
  and badly.
- `references/asset-prep.md` - build every face, outfit, place and prop sheet before any video
  (one face per sheet, paste back the sharpest face, three-quarter places, `@name` handles), then
  shoot like coverage: multi-cut clips, keep good cuts, regenerate only the bad ones. Read at gate 2.
- `references/shot-pack.md` - the pack format, the prompt template, a worked shot, and the
  whole-scene start still.
- `references/performance-direction.md` - what the face and body do: open at the peak, a face cue
  per beat, one action with real cause and effect, takes that differ, and an identity record
  before the second clip of a person. Read before any prompt with a person in it.
- `references/sound.md` - voice, foley, music, mix and master, with the commands.
- `references/qa.md` - the checks before anyone sees a cut.
- `references/research.md` - public sources and what each one taught.
- `scripts/lint_pack.py <pack.json> [--price-native N --price-silent N --cap C]` - refuses a weak
  or unsafe pack. Exit 1 on any fail. `--help` for details.
- `scripts/master_audio.py <mix.wav> <out.wav> [--lufs -14 --tp -1.0]` - two-pass master, reads
  the result back, exit 1 outside 0.5 LU.
- `examples/pack-example.json` - a sample pack for Acme Notes that passes the lint. A sample, not
  an approved ad.

Both scripts need only Python 3 (and ffmpeg for the master). Run them with `python3 -I`.

## Hard limits

- No real brands, logos, film characters or real people in a prompt: write "a red Italian-style
  supercar, no badges", never a maker's name; "a slow-motion backward lean as objects fly past",
  never a film title. Put your own competitors in `ad.competitors` so the lint catches them.
- No prices, no income claims, no invented stats, no fake scarcity in the ad.
- Say "an adult" in a video prompt, never an age number or "young": safety filters block age
  words, and they are a casting risk anyway.
- Follow each platform's AI disclosure rule; that disclosure is where you say the video uses AI.
- Paid outputs go in a folder that is backed up, never a temp folder.
- When the person corrects a cut, write the fix into your own checks file the same turn, so the
  next ad does not repeat it.


