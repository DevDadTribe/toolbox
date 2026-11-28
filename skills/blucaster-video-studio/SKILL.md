---
name: blucaster-video-studio
description: The front door for making any video with BluCaster and your own AI agent (Claude Code, Codex, Grok Build or another MCP client) - quick share videos that replace Loom, software tutorials and training videos, AI presenter and avatar films, UGC-style ads, cinematic ad films, YouTube edits, fixing a video you already recorded, and live streams. Connects the agent to BluCaster's MCP server on your Mac, picks the right recipe, records real screens, edits by the words, adds zooms and captions, and shares a link, then hands each special job to the matching Video pack tool. Includes the presenter and UGC lessons, a failure table, a production manifest and its checker. Load when someone says "make a video", "BluCaster", "record a tutorial", "training video", "avatar video", "AI presenter", "UGC ad", "Loom video", "edit my recording", "make a YouTube video" or "use BluCaster with Claude".
metadata:
  license: AGPL-3.0-or-later
  copyright: "2026 DevTribe Labs"
  homepage: https://github.com/DevDadTribe/toolbox
---

# BluCaster video studio

BluCaster records your screen, camera and phone, edits the take, and shares a link. Its built-in
MCP server lets your AI agent run the app on your Mac: record, cut words, add zooms and captions,
export and share. This skill is the plan your agent follows to turn that into a finished video,
and the map of the other toolbox tools it calls for special jobs.

The examples use an invented product, **Acme Bookings**, and an invented presenter, **Sam**.

## What you need

| Need | Why | Required |
|---|---|---|
| [BluCaster](https://blucaster.com) | records, edits, captions, shares | yes |
| An MCP agent on the same Mac | runs BluCaster for you | yes, for agent control |
| [ElevenLabs](https://elevenlabs.io) account | narration, AI presenter, music, AI scenes | only for voice or presenter jobs |
| Remotion or DaVinci Resolve | motion graphics, heavy finishing | only when BluCaster cannot do a step |
| `ffmpeg` and `python3` | checks and loudness | yes, for the checks |

Setup and connection: [`references/connect.md`](references/connect.md).

## Pick the recipe

Ask what the viewer must be able to do after watching, and where the video goes. Then pick one
row. Full steps for each are in [`references/recipes.md`](references/recipes.md).

| Job | Recipe | Also load |
|---|---|---|
| A quick video to a client or a team (the Loom job) | Quick share | none |
| Show how to do a task in an app | Tutorial | `video-brief-script-shots`, `long-tutorial-pipeline`, `captions-and-chapters` |
| Training course or onboarding series | Training series | the tutorial tools, plus `review-and-publish` |
| A face that talks: guide, host or avatar | Presenter film | `narration-and-presenter` |
| A phone-filmed creator ad (UGC) | UGC ad | `video-ads`, `narration-and-presenter` |
| A funny or cinematic commercial | Ad film | `ad-film-director`, `video-ads` |
| A YouTube video from your own takes | YouTube edit | `captions-and-chapters`, `stock-music-thumbnails` |
| Fix or reuse a video you already have | Fix a video | none |
| A live webinar or session | Live | none |

Every recipe uses `review-and-publish` before anything is posted or paid for.

## Work in this order

1. **Look first.** Open the real app, the brand kit and BluCaster. Ask the MCP server what tools
   it offers and read their schemas. Never invent a call. If another agent holds BluCaster, wait;
   never take its session.
2. **Plan.** Write the outcome, the script and a shot list. Every spoken step needs a real shot
   that shows it: where the control is, the action, and the result. Leave out anything that is
   not built yet.
3. **Lock the voice and the face** (presenter jobs only). Make the final narration first, check
   it, then make the presenter from that exact audio. One voice for the whole film.
4. **Record real screens.** Use made-up demo data. Record at full size. Show the path to a
   control, the click, and the result long enough to read.
5. **Edit in BluCaster.** Cut by the transcript, clear ums and long pauses, add zooms on the
   step that matters, set captions from the transcript, save a checkpoint before each big change.
   Use Remotion or DaVinci only for a step BluCaster cannot do, and write that gap down.
6. **Sound.** One continuous music bed under the voice, measured, never set by ear alone.
7. **Export a new version.** Never overwrite an approved one. Check the file, then watch and
   listen to all of it. Build chapters and captions from the final cut.
8. **Review, then share.** Show the person the cut before it goes anywhere. After publishing,
   open the link and play it; an upload that finished is not proof it plays.

## Hard rules

- **Money:** before any paid generation (voice, presenter, AI scene, music), say the cost and get
  a yes for that batch. Write down credits before and after. Never resubmit a job that may
  already be running.
- **Privacy:** no real customer data, passwords, keys or private messages on screen. Fix it at
  the source and record again; a blur added later can miss a frame.
- **Truth:** show only what works today. No made-up numbers or reviews. A presenter never claims
  to be a customer. Credit only the tools you really used: "Built with BluCaster" needs a real
  BluCaster step.
- **Versions:** keep every approved master. A small change gets a new version, not a full redo.
  Never regenerate every presenter clip for one changed line.
- **AI disclosure:** follow each platform's AI label rules when a video has an AI face, voice or
  scene.

## Files

| File | What it holds |
|---|---|
| [`references/connect.md`](references/connect.md) | install BluCaster, connect Claude Code, Codex or Grok Build, first test |
| [`references/recipes.md`](references/recipes.md) | step lists for every job in the table above |
| [`references/presenter-and-ugc.md`](references/presenter-and-ugc.md) | casting, portraits, voices, lip sync, UGC sound, identity records, AI scenes |
| [`references/production-format.md`](references/production-format.md) | capture recipe, zoom maths, sound targets, revisions, acceptance gates |
| [`references/failures.md`](references/failures.md) | symptoms seen on real productions and their fixes |
| [`assets/production-manifest.json`](assets/production-manifest.json) | the record of one film: version, size, chapters, sources, credits, review |
| [`scripts/verify_manifest.py`](scripts/verify_manifest.py) | checks the film against its manifest: size, frames, chapters, source hashes |

Run `python3 scripts/verify_manifest.py path/to/manifest.json`. It is a structure check only. You
still have to watch and listen before you call a film done.
