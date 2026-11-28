---
name: video-ads
description: Make short paid social video ads (Reels, Stories, TikTok, Shorts, feed ads) from brief to three finished sizes - 9:16, 4:5 or 1:1 and 16:9 frames and safe zones, a hook in the first 1.5 s, choosing an AI presenter, a UGC look or a narrator over picture, cutaways and B-roll, burned-in captions, sound design, a two-pass loudness master (about -18 LUFS / -2 dBTP for paid social), and the checks to run before you pay for any generated clip. Tool-neutral, with public tools such as ElevenLabs, Veo, Remotion and ffmpeg as examples. Load when someone asks for a video ad, a Meta, TikTok or YouTube ad, a UGC ad, an avatar or presenter ad, an ad in three sizes, "make this a Reel", or when a video ad looks or sounds like AI.
metadata:
  license: AGPL-3.0-or-later
  copyright: "2026 DevTribe Labs"
  homepage: https://github.com/DevDadTribe/toolbox
---

# Video ads

A short paid video ad has one job: stop a thumb, say one true thing, and leave the viewer with
one next step. Most AI-made ads fail on the same few things: a slow first second, a face that
snaps into speech, captions under the platform's buttons, a chime over the voice, and a loudness
that the platform squashes. This skill is the order of work and the checks that catch those.

The examples use an invented product, **Acme Bookings**, a scheduling app: the claim is "clients
book themselves, so you stop texting back and forth". Swap in your own product and claim.

Load with it:

| Need | Skill |
|---|---|
| Brief, script and shot list | `brief-builder`, `video-brief-script-shots` |
| Every word on screen and in the voice | `anti-ai-slop-copy` |
| The narrator or presenter voice and face | `narration-and-presenter` |
| Captions and chapters | `captions-and-chapters` |
| Type, cuts and motion numbers | `motion-design` |
| A living background behind a card | `ambient-effects` |
| Music, stock clips, thumbnails | `stock-music-thumbnails` |
| Review page and upload | `review-and-publish` |
| A funny, cinematic narrator-led spot cut from AI clips | `ad-film-director` |

## The order of work

1. **Brief.** One claim, one audience, one call to action, the platforms, the length (15 to 30 s),
   the sizes. Write down where every claim comes from. No source, no claim.
2. **Pick the lane** (table below). Say it out loud with the reason.
3. **Script.** About 2.5 spoken words a second. The hook line is the first thing heard and the
   first thing read. One idea per shot.
4. **Storyboard strip.** Each shot marked FILMED, GENERATED, STILL or CARD, with who is on screen
   and the size of each frame. Show it before any money moves.
5. **Cheap proof.** Voice read over stills or cards, with the track: an animatic. Get a yes.
6. **Paid generation**, under a cap, one test take first (`references/paid-generation.md`).
7. **Edit.** Cutaways, captions, sound, then one master (`references/edit-and-sound.md`).
8. **Three sizes**, each laid out for its own frame, not cropped blind
   (`references/formats.md`).
9. **QA** (`references/qa.md`), then show the cut in the chat with one line on what changed.

## Pick the lane

| Lane | What it is | Use when | Watch for |
|---|---|---|---|
| Narrator over picture | one voice over product footage, B-roll, cards | the product shows well; you want the lowest AI risk | a flat read; picture that does not change on the words |
| AI presenter | a lip-synced face that talks to camera | a person explaining builds trust; you have one approved face and voice | lips, the first frame of speech, short lines, eyes off the lens |
| UGC look | a person filmed "on a phone" in a real place | the platform rewards native-looking posts | a studio sheen, a voice that sounds read, a room that sounds empty |
| Kinetic type | words and product UI only, no face | the claim is visual or the budget is small | text too small on a phone; too many words per card |

Rules that hold in every lane:

- **The hook lands in 1.5 s.** Frame 0 is also the feed thumbnail, so it is a finished frame with
  the hook readable, not a fade from black.
- **Faces speak rarely.** Every on-camera line is a place the AI can show. A narrator with
  cutaways is the safe default; a presenter speaks only lines of about 5 s or more.
- **One voice per film**, picked for the audience. A library voice described as conversational
  or "off-the-cuff" reads more human than a default voice.
- **No "AI presenter" label in the picture.** Use the platform's own AI disclosure tick, which
  is required on most ad platforms. Never present an AI person as a real customer, and never put
  a quote in their mouth that a real customer did not say.
- **No fake buttons, fake scarcity, invented stats or seat counts** you cannot prove today.

## Captions

Burn captions into every size: most feed video plays muted. Keep them short (2 to 5 words a
line), in the safe zone above the platform's bottom bar, high contrast, and timed from the final
audio, not the draft script. Ship a caption file (VTT or SRT) too where the platform takes one.
At most two text pieces on screen at a time. Place text only in measured free space: pull three
frames per shot, mark the face, hands and action, and keep words off all three.

## Sound

Sound is half the ad: clean voice, a quiet bed or none, one effect per visible event, nothing
long under a word. Master once, in two passes, to the platform's target. For paid social a
conservative target is about -18 LUFS integrated and -2 dBTP true peak; the platform may process
again, and a hot master gets squashed. Check the current spec of each platform before you
deliver. Commands in `references/edit-and-sound.md`.

## Money

Generated clips, lip sync and voices cost real money and the prices change. Never write a price
into a plan from memory: **check the current price** at the vendor on the day, state the total
with retakes, set a cap, and get a yes. Write a receipt before every paid call and never resend a
job that has one. Full checks in `references/paid-generation.md`.

## Files

- `references/formats.md` - sizes, safe zones, lengths and the shape of each kind of ad.
- `references/presenter-and-ugc.md` - presenters and the UGC look: portraits, lip sync timing,
  identity records, rooms, phones on screen.
- `references/edit-and-sound.md` - cutaways and B-roll, transitions, captions, sound design, the
  two-pass master, exporting three sizes, preview copies.
- `references/paid-generation.md` - every check before money moves.
- `references/qa.md` - the checks on the final file before anyone sees it.
