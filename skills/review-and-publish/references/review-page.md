# The review page

Reviewers tire of many checkpoints and few watchable cuts. Send one page per round that lets
them watch the whole thing and point at a moment.

## What goes on it

- The version label, in the page heading, outside the video ("acme-bookings-setup v3").
  Never burn a review label into the release picture.
- The full film in a player with sound and captions.
- Chapter buttons that seek to each chapter start.
- The transcript, each line with its time, so a reviewer can write "at 4:12".
- "What changed since v2", three to six lines.
- What you checked, and what is NOT VERIFIED.
- For ads: each aspect ratio side by side, plus a muted preview, since feeds start muted.
- For thumbnails: the candidates at full size and at 168x94 among real neighbours.

Short cuts (under a minute) can go straight into the chat as a file. A long film needs the
page.

## Serving it

Browser tools usually refuse `file://` pages. Serve the folder on loopback:

```bash
python3 -m http.server 4208 --bind 127.0.0.1 --directory versions/v3/review
```

A loopback address only works on that computer. If the reviewer is elsewhere, use a private
link on a host they can open (an unlisted video, a private page, a shared drive link), and
open that link yourself first. Keep it private until publishing is approved.

## Before you send it, watch it

- The whole film, start to end, at normal speed, with sound.
- A frame strip every 10 seconds and the first and last frame of each chapter: look at them.
- Pause on every privacy blur and zoom in. Still unreadable?
- Lip sync at the start, middle and end of each presenter clip, on words with p, b and m.
- Every chapter button lands on its chapter.
- The film on a phone-sized window too.

## Reading feedback

- Treat feedback as the go-ahead for the next version. Make it; do not stop to acknowledge.
- Quote the reviewer's own words in the version log next to what you changed.
- If two notes conflict, ask one short question, with your recommended answer.
