---
name: long-tutorial-pipeline
description: Make a long software tutorial, setup guide or product walkthrough end to end, from the real app to a reviewed master. Inspect the working product first, write a script where every taught sentence has a matching real shot, capture the real UI at native resolution (navigate, click, show the result), frame it with smooth zooms that never enlarge source pixels, hide browser tabs and private data, then build, render and review in immutable versions. Use when someone asks for "a tutorial", "a walkthrough", "a setup video", "a screen recording with narration", "a how-to video for our app", "a product demo with chapters", or a 5 to 30 minute lesson of any software.
metadata:
  license: AGPL-3.0-or-later
  copyright: "2026 DevTribe Labs"
  homepage: https://github.com/DevDadTribe/toolbox
---

# Long tutorial pipeline

A tutorial teaches one job in a real app. The viewer should finish able to do it alone. That
only works when every sentence that teaches comes with a shot of the real screen doing it:
where the control lives, the click, and what changed.

The examples use an invented product, **Acme Bookings**, a scheduling app. Swap in your own.

| File | What it holds |
|---|---|
| `references/capture-and-privacy.md` | how to record a real screen cleanly and keep private data out |
| `references/framing-and-zooms.md` | the zoom rule that keeps text sharp, cursor and click timing |
| `references/pipeline-and-versions.md` | folders, version numbers, sound assembly, render, chapters |
| `references/failure-lessons.md` | symptoms seen on real productions, the cause and the fix |
| `references/checks.md` | the check list a cut must pass before anyone reviews it |
| `assets/shot-plan.example.json` | one chapter of a shot plan, the shape to copy |

Load with it: `video-brief-script-shots` (brief, script and shot list), `narration-and-presenter`
(voice and presenter), `captions-and-chapters` (captions, chapter map), `stock-music-thumbnails`
(music bed and thumbnail), `review-and-publish` (review page, encode checks, publishing),
`motion-design` (every number that moves; its `references/guided-screen-zooms.md` owns the
zoom timings), and `anti-ai-slop-copy` on the script and every on-screen word.

## Sizes and sound to start from

| Kind | Frame | Length | Speech loudness |
|---|---|---|---|
| Long tutorial | 1920x1080, 30 fps | 8 to 30 min, chapters | -16 LUFS integrated, true peak under -1.5 dBTP |
| Setup tutorial | 1920x1080, 30 fps | 1 to 5 min | -14 to -16 LUFS |
| Product walkthrough | 1920x1080, 30 or 60 fps | 1.5 to 3 min | -14 to -16 LUFS |
| Vertical cut | 1080x1920 | under 60 s | -14 LUFS |

A music bed sits about 11 to 13 LU under the speech, steady. Captions at least 30 px tall at
1080p. These are starting points from shipped work, not laws; measure the delivery platform.

## The order

1. **Inspect the real product.** Open the app you will film. Click through the whole job once,
   on the version people will use. Note the exact button and menu names as they read on
   screen. Note anything labelled Beta, Pilot or Coming Soon: it stays out of the lesson.
2. **Script and shot plan.** Open with what the viewer will be able to do. For every spoken
   step, write: chapter, navigation path, target control, the action, the result, which
   recording it comes from, and the framing. If a sentence has no shot, cut the sentence or
   get the shot. Use the button's real name in the voice and the callout.
3. **Get the script approved** by the person you make it for, before any paid step
   (narration, presenter, generated music). Paid steps need their own yes, with a spend cap.
4. **Demo data.** Use a demo workspace with invented contacts and records. Turn off anything
   that could send to a real person. Undo anything you switched on, in the same session.
5. **Final narration first.** Record or generate the whole voice track from the approved
   script, then check it (one voice throughout, every product name said right). A presenter
   or lip sync is made from that exact audio, never the other way round.
6. **Capture.** Record the real UI at native size, one window, chrome cropped, private data
   hidden at the source. See `references/capture-and-privacy.md`.
7. **Build.** Assemble pictures to the measured narration. Each beat: context, approach the
   control, the real click and result, return to context. See `references/framing-and-zooms.md`.
8. **Sound.** One continuous speech track, one continuous music bed, encoded once at the end.
9. **Render a new version.** Every render gets a new version number and its own folder. Never
   overwrite a version someone has seen. See `references/pipeline-and-versions.md`.
10. **Check it yourself** against `references/checks.md`. Then hand it to `review-and-publish`
    for the review page, the approval and the publish.

## Hard rules

- Real screens only for a procedure. A drawn mock-up or a still card never stands in for how
  the real app works. Use generated visuals only for moods a real screen cannot show.
- Never show or say a feature that does not work today. Cut the shot.
- Never record a whole display while someone works on that computer. Record one window, or a
  spare display nobody uses.
- Never let keys, tokens, card numbers or a real customer's details reach a frame. Hide them
  at the source, before any footage is made publishable.
- Never enlarge source pixels. If the text is too small at the framing you want, capture again
  at a bigger size or frame wider. An upscale or a sharpen pass adds no real detail.
- Never retime an old presenter clip onto new words. New words, new lip sync.
- Every change is a new version. The approved master stays untouched.
- Credit only the tools you really used.
- Publish only where the person said, after they said so. Approval of a cut is not approval
  to publish.

## Hand-off

End with: the version folder, the master file and its sha256, the source projects and where
they live, the chapter map, what was checked, and what is NOT VERIFIED, in those words.
