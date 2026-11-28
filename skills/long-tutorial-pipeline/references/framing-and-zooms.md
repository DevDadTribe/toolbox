# Framing and zooms

The full camera standard (timings, easing, the pixel budget per axis, the proof receipts) is
`motion-design/references/guided-screen-zooms.md` in this toolbox. Read it before you plan
crops. This page keeps what a tutorial maker needs every day.

## One beat per step

1. **Context.** The whole working app or panel, navigation visible, settled for about 1.5 to 2
   seconds. Fill the picture with it; a small app in a big empty card reads as unfinished.
2. **Approach.** One eased move toward the control the voice names, at least about 1.5
   seconds, a modest zoom.
3. **Action and result.** Let the viewer find the target, then show the real click and what
   changed. Hold long enough to read.
4. **Return.** Pull back before going elsewhere, so the viewer sees the route.

Read labels while the camera is still. Never zoom, scroll and switch layout at once. Do not
move the camera only to avoid a still frame.

## Never enlarge source pixels

With source size `W x H` in physical pixels and a picture stage `Sx x Sy`:

```
fit  = min(1, Sx / W, Sy / H)          # context view, never above 1
zoom = camera zoom relative to that context view
g    = any later magnification (a card, a crop, an aspect change)
require fit * zoom * g <= 1 on both axes
```

So the biggest allowed zoom is `1 / (fit * g)`. Keep one uniform scale per shot, keep the
source aspect ratio, and center the focus with a translation. If text is still too small,
capture bigger or frame wider. Recompute for every delivery ratio; never make the vertical cut
by enlarging the landscape render.

## Click timing comes from the clip

- Take every click time from the clip itself, not the capture log. List the clip's change
  moments (frame-to-frame difference) and set each click one frame before its change. One
  clip ran 2.2 seconds ahead of its log, so three targets were already gone when named.
- Then pull one frame 0.2 seconds before every click and look: the target must be sharp and on
  screen while the voice names it, not covered by a pop-up.
- Apply the same transform to the picture and its click points. Never animate a wrapper, the
  recording and the cursor separately.

## Transitions

- Between two boards that both carry text, use a masked wipe, a push or a zoom-through. A
  dissolve between two headlines ghosts the old words through the new ones.
- Dissolves suit text-free cutaways and the end card. Use short eased dissolves, no flashes.

## On-screen words

- Step callouts name the button exactly as it reads on screen.
- A capability line says what it covers and for whom, not a vague claim.
- No orphan word alone on a last line of a callout.
