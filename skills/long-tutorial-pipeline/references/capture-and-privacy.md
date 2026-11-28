# Capture and privacy

## Before the first take

- Know your recorder. List its real tools or menu items before you use them; never assume a
  call or a setting exists. If an agent drives the recorder, keep one control session for the
  whole job and never take control from another session.
- Open the app at the size you will film. Write down the viewport and the source pixel size.
  A Retina screen records twice the points in each direction; measure, never assume.
- Make a short test take, export it, and look at it at 100% before you record the lesson.
  An export labelled 4K does not prove the source was captured at 4K.

## One clean window

- Record one window, not a whole display, unless the display is a spare nobody uses. A
  display take once caught a person's own browser on a payment page.
- Give production its own browser window. Other tabs or other people sharing a window can
  switch the active tab, and a hidden tab stops loading media.
- Before every take, list windows again (ids change) and keep one window per title. Clicks
  have landed in a second window with the same title.
- Look at the preview picture before you press record.
- Record with the mic and system sound off when the narration comes later.

## Hide what must not show

- Crop browser chrome, tabs, bookmarks and the address bar. Check the crop does not also cut
  off part of the app; a too-tight crop once took a third of the window.
- Collapse sidebars that hold chat titles, inbox subjects or customer names.
- Use demo records only. If a list also holds real customer rows, filter it to the demo
  records before recording.
- Never film keys, tokens, card data or a real person's details. Mask them at the source.
- When text must be hidden on a real screen, a light, feathered blur that matches the
  background looks better than a solid block. It must stay unreadable when paused and zoomed:
  on 18 px text at 1080p a very light blur kept digits readable, a medium one showed a number
  was there but not its digits, a heavy one read as a grey bar. Start the blur box a full
  feather-width outside the text, or the tops of the letters stay sharp.
- Run a text reader (for example tesseract, or the system OCR) over every raw clip at about 2
  frames a second. List every street address, city, phone number, email and name with its
  box. Cover each one. Then run it again on the cleaned clips and prove zero hits, with the
  raw clips as the control. A careful human read has missed an address on screen for 19
  seconds across several versions.

## The cursor and overlays

- A real pointer helps a viewer follow a click. Keep it visible on the target.
- Tell apart the native pointer, the recorder's cursor data, drawn click rings and any
  browser debugging overlay. Turning one off does not remove the others.
- A ring burned into the footage cannot be turned off later. Record a clean take.

## Capturing the step

1. Start with enough of the app visible to show where you are.
2. Move to the control, click or scroll, and hold the result long enough to read.
3. Go back to context before the next part of the app.
4. Let each recorded action play once. Holding the end state beats replaying a loop.

## Frame rate

Screen recordings often have a variable frame rate. Convert each clip to a constant rate
(`ffmpeg -i in.mov -vf fps=30 -c:v libx264 -crf 14 out.mp4`) before an editor maps time onto
it, or clicks land on the wrong frames. Give each scene its own clip file rather than reading
one long clip from two places.

## Headless and scripted capture

- Check one raw frame's pixel size before cutting clips. A headless browser once sent frames
  shorter than the viewport it was asked for, so every clip was stretched and every click box
  sat about 80 px off. Set the window size and device scale factor explicitly.
- A filming script must never press a button by a name that also appears on other cards. One
  pressed the wrong "Send". Use the exact element, or the keyboard, and never let a take press
  a button that acts on real data.

## Read the code, not only the help page

Before you narrate how a screen behaves, check what actually decides it: the app, a test, or
the code. Help articles go stale. A script once said a list showed items it never showed, and
the help article said the same wrong thing.
