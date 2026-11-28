# The version log

One file per film, `versions/LOG.md`, newest at the bottom. A later session, or another
person, should be able to pick the film up from this file alone.

```markdown
## v3 (2026-01-14)

- Master: versions/v3/master.mp4, sha256 9b1e...c2, 1920x1080, 30 fps, 12:41
- Built from: script v2, narration take 1, sources take-01..take-09, project path <where it lives>
- Changed since v2: chapter 4 recut on the new Settings screen; music bed 2 LU quieter;
  caption typo "calender" fixed
- Reviewer notes acted on: "the calendar step is too fast" -> held the result 2 s longer
- Encode receipt: versions/v3/encode-receipt.json (PASS; -16.2 LUFS, -1.7 dBTP, no black, no gaps)
- Checked by watching: whole film at normal speed, every chapter link, every blur paused
- Approved: cut approved 2026-01-14 ("approved, ship it"); publish approved for the Help page, public
- Published: https://example.com/help/acme-bookings-setup (2026-01-14 16:20 UTC)
- Read-back: served file sha256 matches; plays signed out on desktop and phone; captions on
- Credits: credits.md rows 1-3
- NOT VERIFIED: playback on an older Android phone
```

## Rules

- A row per version that anyone watched, even if it was rejected. Say why it was rejected.
- Quote approvals in the person's own words, with the date.
- Never edit an old row except to add a later note under it, dated.
- Keep the receipt files (encode JSON, review page) in the version folder.

## The hand-off

When the job ends, the last row (or a short summary under it) holds: the live URL, the master
and its hash, where the sources and projects live, the rollback path, and what is still open.
