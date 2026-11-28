# Connect BluCaster to your agent

## Install

1. Get BluCaster at [blucaster.com](https://blucaster.com). The Mac app needs Apple silicon and
   macOS 14 or later. On another computer it runs in desktop Chrome or Edge, but agent control
   needs the Mac app, because the MCP server runs on the Mac.
2. Open BluCaster once and give it the Mac permissions it asks for (Screen Recording,
   Microphone, Camera). Only the person at the Mac can grant these.
3. Install this toolbox in your agent (see the toolbox README).

## Connect

- **Claude Code:** in BluCaster open the Agents menu, choose Copy Setup for Claude Code, paste it
  in Terminal.
- **Grok Build:** same command, with both words `claude` changed to `grok`. Grok Bot and the Grok
  app cannot reach your Mac, because they run on xAI's computers.
- **Codex or another MCP client:** add BluCaster as an MCP server with the address and header
  that BluCaster's Agents menu shows.

Never paste the connection key into a script, a skill, a manifest, a screenshot or a chat. The
server listens only on your Mac.

## First test (two minutes)

Ask your agent:

> Use the blucaster-video-studio skill. Check BluCaster's status, list what it can record, record
> 10 seconds of my main display, cut the first second, export it, and give me the file.

If that works, the full workflow works. If BluCaster says another agent has control, finish or
close that other session first; do not take it over.

## What your agent can ask BluCaster to do

Tools change with each version, so your agent should list them first. Today they cover:

- record up to four sources in one take: displays, windows, iPhones and iPads over USB, a camera
- import an MP4, MOV, WebM or MKV you already have
- transcribe on the Mac, cut by deleting words, clear ums and long pauses
- crop, trim, arrange sources, zooms, pointer style and click effects, transitions, audio mix
- captions from the transcript, SRT and WebVTT export
- checkpoints to save and restore an edit
- export MP4 up to 4K, upload, and copy a share link with chapters, transcript and summary
- stream live to YouTube or Facebook

## Optional accounts

| Tool | Use | Note |
|---|---|---|
| ElevenLabs | voice, AI presenter lip sync, music, sound effects, AI scenes | your own account and its own prices; check them before each paid batch |
| Remotion | motion graphics and repeatable layouts in code | read its license before commercial use |
| DaVinci Resolve | colour, heavy timeline finishing | free and Studio editions differ |
| Pexels, Mixkit | free stock footage and music | keep the source link and license for every file |

Keep every account key in that tool's own sign-in or a key store, never in project files.
