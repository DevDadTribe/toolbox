---
name: stock-music-thumbnails
description: Pick licensed music and B-roll for a video and keep a credits file, set music under a voice so speech stays clear (steady bed level, gentle ducking, loudness targets, loop seams), and make YouTube thumbnails that get clicked (one idea, one big face or object, 2 to 4 big words, strong contrast, tested at sidebar size, A/B tested). Use when someone asks for "background music", "royalty-free music", "stock footage", "B-roll", "music is too loud", "duck the music", "a credits list", "a thumbnail", "a YouTube cover", "a Short cover", or "test two thumbnails".
metadata:
  license: AGPL-3.0-or-later
  copyright: "2026 DevTribe Labs"
  homepage: https://github.com/DevDadTribe/toolbox
---

# Stock media, music and thumbnails

Three jobs that every video needs and that go wrong quietly: a track you were not allowed to
use, music that buries the voice, and a thumbnail nobody can read at the size people see it.

| File | What it holds |
|---|---|
| `references/licensed-media.md` | where to find music and B-roll, what common licences allow, what to check |
| `references/music-under-voice.md` | levels, ducking, loop seams, measured ffmpeg recipes |
| `references/thumbnails.md` | sizes, layout by video type, the small-size test, A/B testing |
| `assets/credits.example.md` | the credits file shape, one row per asset |

Load with it: `anti-ai-slop-copy` for thumbnail words and credit lines, `motion-design` for any
moving cover, `review-and-publish` for the final loudness check, and `ad-film-director` or
`video-ads` when the music is for an ad.

This skill ships no music, footage or images. You bring them from a source whose licence you
have read.

## Music and B-roll, in short

1. Decide what the asset must do (a calm bed under 20 minutes of talk, a 3-second cutaway of
   hands typing) before searching.
2. Search a source with a published licence page. Read that page for the exact asset before
   you download. Some sites carry free and restricted items side by side.
3. Write a credits row the moment you download: source, asset id, creator, URL, licence URL,
   date, file hash, where it may be used, any credit line it needs.
4. Prefer real product footage over stock for anything the product does. Stock B-roll is for
   mood and context, never as proof of how a product works.
5. Generate a clip only when no stock shot can show the idea, and only after the person you
   make it for approves the spend. Record the model, settings and cost.

## Music under voice, in short

- Speech is the job. The bed sits about 11 to 13 LU under it, at one steady level set by
  measurement, never by ear one pass at a time.
- Duck gently under speech and lift a little in real pauses. No pumping.
- One continuous bed with a short equal-power seam at each loop. Do not restart the track at
  every cut.
- Measure the encoded file, not only the mix: integrated loudness, true peak, and loudness per
  chapter so no section jumps.
- Listen to the whole thing once at a normal volume on speakers and once on headphones.

## Thumbnails, in short

- 1280x720, 16:9, under 2 MB for YouTube (check its current help page). Short covers 1080x1920.
- One idea. One big face with a clear feeling, or one big object. Not both stacked.
- 2 to 4 heavy words that add to the title, never repeat it.
- One accent colour, strong contrast, a stroke or plate behind words that sit on a photo.
- Nothing that matters in the bottom-right corner, where the duration badge sits.
- Test it at 168x94 next to real competitor thumbnails. If you cannot read it there, it fails.
- Never ship a plain mid-video frame as the thumbnail.
- Two videos in one series must never look the same side by side.
- Run an A/B test when the platform offers one, and change one thing at a time.

## Hard rules

- No asset enters a film without a credits row and a licence you read for that exact asset.
- Never state a licence term you did not read on the provider's page. Terms change; link the
  page and the date you read it.
- A licence for your finished video does not let you resell or share the source file.
- Do not build a mirror or scraper of a stock library; most terms forbid it.
- Paid generation waits for an explicit yes with a cap.
