# Shot list

One row per spoken line that teaches, sells or claims. The rule: **a statement about a control
plays while that control is on screen; a statement about a result shows the result.**

## The three parts of a teaching shot

| Part | What the viewer sees | Typical length |
|---|---|---|
| **Context** | enough of the app to know where you are: the page, the menu, the panel | 1 to 2 s |
| **Action** | the pointer moves to the control and clicks, scrolls or types | 1 to 3 s |
| **Result** | the changed state, held long enough to read | 1.5 to 3 s |

Then **return to context** before the next part of the app. Jumping between tight crops leaves
the viewer lost.

## Row format

```
id: S03
line: 3                      # the script line it plays under
kind: teach                  # teach | claim | intro | b-roll | card
context: Settings > Calendars page, full view
action: click "Connect Google"
result: green "Connected" badge on the Google row
source: take-calendars-01.mov   # the real recording
framing: full view, ease to the Google row (focus 0.55,0.30 0.40x0.18), hold, ease out
notes: demo account only; sidebar hides chat titles
```

`kind: teach` rows must have all of `context`, `action`, `result` filled. The manifest checker
fails a teach row with an empty one. `intro`, `b-roll` and `card` rows may leave them empty.

## Real shots only for procedures

- Record the real product. A still card or a drawn mock-up never stands in for a click path.
- Use purpose-made demo data. Filter any list that could also hold real people.
- Record one window, never a whole display while someone works on it. A display take can catch a
  payment page or a private message.
- Crop browser chrome and bookmarks out. Crop the chrome, never the subject.
- If a feature is not ready, the shot does not exist. Do not film around a "beta" label.

## Framing and zoom

- Record at native resolution and write down the real pixel size of the capture. Check one raw
  frame before cutting: a headless browser can send frames shorter than the viewport you asked
  for, and every click box then sits off.
- Make screen takes constant frame rate (`ffmpeg -i in.mov -vf fps=30 out.mp4`) before any edit
  tool reads them. Screen recordings are usually variable frame rate, and a time map built on them
  lands on the wrong frames.
- **Never enlarge source pixels.** Zoom scale for a focus box:

  `scale = min(1, stageWidth / focusPixelWidth, stageHeight / focusPixelHeight)`

  Centre the box with a translation and keep the source aspect ratio. If the text still cannot be
  read, record a better take (bigger window, larger text) instead of upscaling.
- One deliberate eased move at a time: ease in, hold, ease out. No move on every sentence.
- A recorded action plays once. Hold the last frame rather than looping a click.
- Avoid bright flashes between shots. A short eased dissolve between text-free shots, a wipe or
  push between two shots that both carry text (a dissolve ghosts one headline through the other).

## Click timing comes from the clip, not the log

Take every click time from the recorded clip itself: find the frame where the screen changes and
set the click one frame before it. Then pull a still 0.2 s before every click and look at it. The
target must be sharp and on screen while the voice names it. A recorder's own event log can run
seconds ahead of the picture, so by the time the voice said "Install", the button was already gone.

## Privacy pass before anyone outside sees a cut

1. Run a text reader (Apple Vision, tesseract) over every raw clip at about 2 frames a second.
2. List every name, email, phone number, street address and city it finds, with its pixel box.
3. Cover each one with a light feathered blur sized to the text, starting a full feather-width
   outside the text. A solid black box looks worse; a feather that starts inside the box leaves the
   tops of letters sharp.
4. Run the reader again on the cleaned clips and prove zero hits, using the raw clips as the control.

## Storyboard check for ads and films

Before any build, show a strip that marks each shot **FILMED**, **STILL** or **CARD** and names
who is on screen. Say plainly "N of M shots are real video". A "cinematic" ask means people or the
product moving in most shots, with cards as a light overlay only.
