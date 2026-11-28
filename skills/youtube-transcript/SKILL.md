---
name: youtube-transcript
description: Get the full transcript of any public YouTube video, with timestamps and its chapter list, from just the link, with no copying by hand. Use when someone shares a YouTube link and wants it read, summarised, quoted, turned into a plan or saved, or says "pull the transcript", "what does this video say" or "get the script from this video".
metadata:
  license: AGPL-3.0-or-later
  copyright: "2026 DevTribe Labs"
  homepage: https://github.com/DevDadTribe/toolbox
---

# YouTube transcript

Run the script that sits next to this file with the link. It saves a clean Markdown file and
prints where it went.

```bash
python3 <this skill's folder>/yt-transcript.py "<youtube link or 11-character id>" <outdir>
python3 <this skill's folder>/yt-transcript.py --help
```

- Use a scratch or temp folder for `<outdir>` unless the user asked to keep the file
  somewhere.
- Output: `<id>.md` (title, chapter list with time links, then `[hh:mm:ss]` lines grouped
  under each chapter) and `<id>.json` (the same data for scripts).
- The script prints the line count and the first line. Check that the first line looks like
  real speech before you trust the file.
- Needs Python 3.10 or newer somewhere on the machine. The first run builds a private Python
  folder in `~/.cache/yt-transcript` (set `YT_TRANSCRIPT_CACHE` to move it). This takes about
  a minute. It updates `yt-dlp` once a week, because YouTube changes often and old versions
  break.
- No API key and no account. It only reads public captions.

## Why it works this way

- It takes the uploader's own caption track first. Automatic captions often get product
  names and jargon wrong; the uploader's track is usually right.
- It asks for one track per video. YouTube starts answering HTTP 429 (too many requests)
  after a few fast caption requests. Do not loop it over many videos quickly; space the runs
  out.
- Chapters come from the video's own chapter list, with start times, when the uploader made
  one.

## When it fails

1. The script falls back to `youtube-transcript-api` by itself (no chapters in that case).
2. If both are refused (common from a server or datacenter IP, with a "confirm you're not a
   bot" message), run it from a normal home or office connection, or use a hosted scraping
   service that offers a YouTube transcript tool. Those usually cost credits, so say so first.
3. Never ask the user to copy the transcript by hand.

Copyright: use the transcript to answer, summarise and plan. Do not republish it.

---

*`youtube-transcript` from [DevDad's Toolbox](https://github.com/DevDadTribe/toolbox). AGPL-3.0-or-later (c) 2026 DevTribe Labs.*
