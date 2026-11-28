# Publish and verify

## Before the upload

1. Confirm the yes names this version, this destination and the visibility (public,
   unlisted, private, members).
2. Package from the approved, privacy-checked copy: the web MP4, a poster image, the caption
   file, the chapter list, the thumbnail.
3. Read the destination's own limits page: size, length, codecs, caption formats, thumbnail
   size. Check the file against them with `scripts/check_media.py`.
4. Use a versioned path or name (`acme-bookings-setup-v3.mp4`, `/v3/`). Never replace a live
   file in place; caches and players can keep the old one, and you lose the rollback.
5. Write the title and description, pass them through `anti-ai-slop-copy`, and add every
   credit line the licences require (see `stock-music-thumbnails`).

## Hosting your own files

- Serve video from a path with normal cache rules. A path set to never cache makes every play
  refetch from the origin.
- Make sure the host honours range requests (HTTP 206). Players seek with them; without them,
  seeking and some phones fail.
- Keep caption files on the same origin as the page when the browser would otherwise block
  them, and check the page's content security policy allows them.
- Set the right `Content-Type` (`video/mp4`, `text/vtt`).

## Read it back (the step people skip)

An upload reply, a job status or a dashboard tick says the system accepted something. It does
not say the right file plays for a viewer.

1. Wait until the host says the file is ready (processing done, deploy finished).
2. Download the served file and compare it to the master:

   ```bash
   python3 -I scripts/check_media.py master.mp4 --served-url https://example.com/v/acme-bookings-setup-v3.mp4
   ```

   Some hosts refuse a script's default user agent; the checker sends a browser-like one, and
   `--user-agent` changes it. Video platforms re-encode uploads, so their file will not match
   your hash; there, check the platform's player instead.
3. Open the real page in a normal browser, signed out if the audience is the public. Press
   play. Hear the sound. Turn captions on. Click two chapter links. Check a phone width.
4. Check the thumbnail and title as they show in the feed or the page, not in the upload form.
5. For a download link, check it downloads the right file with the right name.
6. Try a made-up path on the same host as a control: it should fail. If it "works", your check
   is reading something else.

## If something is wrong

Take the broken version down or point the page back to the last good version (it is still at
its own path), then fix and publish a new version. Tell the person what happened in one line.

## Record it

Add the published URL, the served hash (or "re-encoded by host"), the time, and every check
you did to the version log. Name anything NOT VERIFIED.
