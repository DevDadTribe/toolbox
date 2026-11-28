# Guided screen zooms

Use for instructional recordings of a real interface. The viewer should understand where a
control lives, what to click and what changed. Preserve the app's geometry and readable text.

## Plan a complete camera beat

1. **Context.** Show the whole working app or relevant panel with its navigation visible.
   Start with a settled view, usually 1.5–2 seconds. Full context fills the usable picture;
   avoid putting the app in a small card surrounded by empty space.
2. **Approach.** Glide toward the control named by the narration. Use one camera, an eased
   move of at least 1.5 seconds and log-space scale interpolation. Start with a modest
   1.25–1.8× zoom relative to the context view, subject to the pixel budget below.
3. **Action and result.** Let the viewer identify the target before the click, then show the
   actual click, scroll or edit and its result. A 3–6 second settled detail is a useful start;
   let the instruction determine the hold. Keep menus and changed values visible.
4. **Return.** Pull back smoothly before navigating elsewhere. Show the route to the next
   control, rather than cutting between isolated details. Adjacent controls in the same
   established panel can share a close view when their relationship remains clear.

These are starting timings for tutorials, not a fixed template for every ad. Flag a detail
held more than 10 seconds for review: justify it with a continuous task or return to context.
Do not add movement simply to avoid a still frame. A readable result can hold still.

## Keep the click and camera aligned

- Record the click time and point in source coordinates. Convert CSS/viewport coordinates
  using the measured capture mapping, including browser chrome removal, source crop and DPR.
  Never assume a Retina multiplier or use coordinates from a differently sized screenshot.
- Use that point as the camera anchor. Compose the settled view so the control and its
  resulting menu/panel sit comfortably near the center. Clamp the camera at source edges;
  offset from center when needed to show the result without exposing outside pixels.
- Keep the anchor's screen position stable during the scale move, or use one continuous,
  eased pan toward the planned destination. Do not independently animate a wrapper, a
  recording and the cursor. Apply the same transform to the picture and its click metadata.
- Read labels while the camera is settled. Scroll at a readable pace, pause at the narrated
  section, then zoom if needed. Avoid zooming, scrolling and switching layouts together.
- Use a restrained cursor. Turn off agent click rings/overlays when the recording tools
  support it. Hiding a drawn cursor cannot remove a ring already burned into the footage;
  recapture affected footage. Verify a test export before the full batch.

## Calculate sharpness from the decoded source

Capture enough real detail for the strongest intended close-up. A larger export, AI upscale
or sharpening pass cannot restore interface detail absent from the original recording.
Inspect a short encoded capture before recording the complete lesson.

Use dimensions in **physical pixels**, after any destructive crop or downscale:

- `W × H`: usable source raster entering the camera transform.
- `Sx × Sy`: available picture stage in the final encoded frame, after titles/padding.
- `b = min(1, Sx/W, Sy/H)`: context-fit scale. Center/letterbox instead of enlarging.
- `z`: camera zoom relative to that context view.
- `g`: any later magnification, including an enclosing card, crop or aspect-ratio conversion.
- `effectiveScale = b × z × g`; require `effectiveScale <= 1` on both axes.
- Therefore `zMax = 1 / (b × g)`. Use the actual timeline's transforms, not a UI zoom label.

This assumes square pixels and uniform scaling. For a different source aspect ratio or
nonuniform transform, check each axis separately and preserve geometry. Recompute for each
delivery ratio; do not turn the landscape render into the vertical source.

| Usable source | Final stage | Later magnification | Maximum relative zoom |
| --- | --- | --- | --- |
| 3840×2160 | 1920×1080 | 1× | 2× |
| 2560×1440 | 1920×1080 | 1× | 1.333× |
| 1920×1080 | 1920×1080 | 1× | 1× |
| 3840×2160 | 1920×1080 | 1.25× | 1.6× |

A 4K file alone does not prove 4K detail. Verify the actual app raster was captured at that
size, with legible text and no earlier low-resolution composite. Reuse the original recording,
not a screenshot extracted from a review player. If the budget fails or the text is soft,
recapture at a suitable resolution/UI size, use a smaller stage, or reduce the zoom. Keep the
source's aspect ratio through every pass. Never cover a failed capture with blur or a scrim.

## Proof before review

For each instructional beat, keep a row in the shot list with:

`source + hash | decoded W/H | navigation path | click point/time | context in/out |
zoom in/hold/out | stage Sx/Sy | b/zMax/actual z/g | effectiveScale | result | proof files`

Record exceptions and their reason. Missing source dimensions or an unmeasured transform is
**not verified**, not an assumed pass. A pixel-budget pass does not prove perceptual quality.

Review the final encoded delivery file, not only the editor preview:

- Extract full-resolution frames at context, maximum zoom, visible result and return. Inspect
  each at 100% pixels for crisp labels, preserved aspect ratio, clean edges and absent rings.
- Watch that entire camera beat at normal speed for smooth movement and a stable click anchor.
  A contact sheet proves composition; it cannot prove smooth motion.
- Watch on the intended player size too. If controls become unreadable on mobile, recompose
  the shot from the original source rather than increasing the zoom beyond its pixel budget.
- Check the chapter strip for repeated tight crops and confirm the viewer can follow each
  navigation change. Review one representative complete beat before generating the full film.

Keep these receipts with the production manifest. A film is ready for review only when the
required checks are observed or their specific gaps are stated. This guide does not authorize
recording private data, paid generation, uploads, publication or changes to an existing master.
