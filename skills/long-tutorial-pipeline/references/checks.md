# Tutorial checks (before anyone reviews it)

Decode the whole file. Pull a frame strip every 10 seconds plus the first and last frame of
each chapter, and look at them. Report each miss as chapter, time, rule, fix.

1. The full file decodes with no errors (`ffmpeg -v error -i master.mp4 -f null -`).
2. Speech loudness and true peak match the format; the bed is steady under speech.
   `review-and-publish/scripts/check_media.py` measures both.
3. A transcript of the final audio matches the script; every product name is spelled right
   on screen and said right in the voice (listen; ASR is not proof).
4. Every click target is visible and on screen when the voice names it. Zooms land, hold,
   then leave. No target hidden by a pop-up or a dimmed overlay.
5. No customer data, chat titles, browser chrome, bookmarks or other apps in frame. The text
   reader finds zero names, phones, emails or addresses on the cleaned clips.
6. Captions at least 30 px at 1080p, inside the safe area, never over the thing being clicked.
7. Nothing labelled Beta, Pilot or Coming Soon is shown or said.
8. No source pixels enlarged: native text reads crisp at 100% on a paused frame.
9. Every chapter title matches a real section and starts on its first spoken word.
10. Motion passes `motion-design`'s review; words pass `anti-ai-slop-copy`.
11. If there is a presenter: lips match at start, middle and end of each clip, eyes open on
    every cut away, one voice throughout.
12. You watched and listened to the whole film at normal speed.

Say what was checked and what is NOT VERIFIED, in those words.
