---
name: motion-design
description: Make things move like a studio made them, on web pages (Motion, CSS, GSAP) and in code-made video (HyperFrames, Remotion, canvas renders). One set of motion numbers (durations, curves, springs, stagger, holds) for the site and the video, plus how to pick a video stack and its licence, word-locked voiceover sync, captions, sound and loudness, export settings, and a frame-level review. Use when adding animation to a page or component, or when building a product demo, launch video, explainer, reel, animated captions, a footage edit or any HyperFrames or Remotion composition.
metadata:
  license: AGPL-3.0-or-later
  copyright: "2026 DevTribe Labs"
  homepage: https://github.com/DevDadTribe/toolbox
---

# Motion design: one set of numbers, for the site and the video

Motion that looks like AI made it has three tells. Everything moves at once. Everything moves
at the same speed. Everything starts and stops like a machine. Studio motion has a lead, a
rhythm and weight. You get those from a few numbers, used the same way every time. So keep
the numbers in one place (the project's `DESIGN.md`, Components section), and use them in both
the web code and the video code. Then the brand moves the same way everywhere.

`resources.md` in this folder rates the outside motion skills and tools, with their licences.

## The numbers (use these if the project has none)

| Job | Web | Video at 30 fps |
|---|---|---|
| Hover, press, toggle | 120–180 ms | 4–5 frames |
| Menu, tooltip, small panel | 200–300 ms | 6–9 frames |
| Card or section enters | 350–500 ms | 11–15 frames |
| Hero, scene change, camera move | 600–900 ms | 18–27 frames |
| Stagger between list items | 30–60 ms, total under 400 ms | 1–2 frames |
| Hold a line of text | (it stays) | see "Holds" below |

**Respond fast, move slower.** The first visible change after a hover must come within 100 ms,
after a press within 150 ms, after a drag starts within 50 ms. The move itself can then take
the time in the table.

**Longer trips take longer.** The table is for a move of about 100 px. Scale it: 50 px × 0.8,
200 px × 1.3, 400 px × 1.6, the whole screen × 1.8–2. On phones, use about 0.8 of the desktop
time and cut stagger totals by a third.

**Curves.** Never use linear, except for loops that never stop (marquee, spinner), progress bars
and a camera pan inside a scroll-driven timeline.

- Enter: `cubic-bezier(0.16, 1, 0.3, 1)`. It is fast at first, then settles slowly.
- Exit: `cubic-bezier(0.7, 0, 0.84, 0)`. Make an exit about 70% as long as its entrance.
- Move across the screen: `cubic-bezier(0.65, 0, 0.35, 1)`.

**Springs.** Motion and Remotion both take `stiffness`, `damping` and `mass`, so the same three
numbers make the same feel in each:

| Feel | stiffness | damping | Use for |
|---|---|---|---|
| Snappy, no bounce | 380 | 30 | UI: switches, tabs, menus |
| Soft entrance | 200 | 20 | cards, images |
| Playful, one small overshoot | 300 | 15 | icons, mascots, a celebration |

**Overshoot budget.** How far past the target a thing may go, by what it means: an error 0%
(shake it instead: ±10–15 px, 2–3 times, 300–400 ms), feedback 2–5%, success 5–10%, a
celebration 15–25%.

**Distance.** Enter from 8–24 px away, not 100 px. Scale from 0.96, not from 0. Small moves look
expensive. Big moves look like a slideshow.

**Stagger direction.** Top to bottom on entry, the reverse on exit, and from the centre out for a
hero grid. With three or more things on screen, at most a third of them move at the same time.

## The principles that matter, as rules

1. **Slow in, slow out.** Nothing starts or stops at full speed. Use the curves above.
2. **Staging.** One thing moves where the eye should go, and everything else holds still. If two
   things want attention, put them one after the other.
3. **Follow-through and overlap.** Parts settle at different times. Stagger the children, and let
   a badge land 1–2 frames after its card.
4. **Arcs.** In video, a thing that travels moves on a curve, not a straight diagonal. Give x and
   y different curves, or move it on a path.
5. **Anticipation.** Before a big move, wind up a little: 3–6% the other way, for 4–6 frames. Use
   it in video and for big reveals only. Never use it on a button.
6. **Timing shows weight.** Small things move fast and big things move slower. A whole-screen move
   faster than 400 ms feels cheap.
7. **Secondary action.** Small motion that supports the main move: a click ripple under the
   cursor, a shadow that grows as a card lifts.
8. **Squash and stretch.** Use it only for a playful brand. On UI, the most you need is a press at
   scale 0.98.
9. **Hold.** Let people read. In video, never move text while it must be read.

A flat fade is the commonest AI tell. Make an entrance out of two or three properties at once:
opacity, a rise of 8–24 px, and a scale from 0.96.

## On the web

- **Motion** (the library that was framer-motion) is the default. Import from `motion/react`, not
  `framer-motion`. Its official agent route is `npx motion-ai` (see `resources.md`).
- Animate only `transform` and `opacity`. Never animate width, height, top, left or `box-shadow`.
  Never animate `filter: blur()` on a large element, because iPhone Safari flashes it black.
- `prefers-reduced-motion`: use fades instead of moves, and stop the loops. In Motion, wrap the
  app in `<MotionConfig reducedMotion="user">`, and check `useReducedMotion()` for anything custom.
  Give a pause control to any motion that plays for more than 5 seconds.
- Animate on scroll once (Motion: `viewport={{ once: true }}`), not every time it scrolls back.
- Never start the main headline at `opacity: 0`. The page must show its point with no JavaScript.
- Use `layout` and `AnimatePresence` (Motion) to reorder and remove things. Do not hand-time them.
- One animation library and at most one smooth-scroll library per project. Use Lenis, set up as
  in `web-design` section 5.
- **If the project already uses GSAP**, stay on GSAP and do not add Motion. In React, put every
  tween inside `useGSAP(() => { … }, { scope: ref })` so it is cleaned up on unmount. Register
  plugins once at the top of a module. Use `gsap.matchMedia()` for reduced motion. Use
  `autoAlpha`, not `opacity`, so a hidden thing cannot be clicked. With ScrollTrigger, animate the
  children of a pinned element, not the element, and call `ScrollTrigger.refresh()` after fonts
  and images load. All GSAP plugins (SplitText, MorphSVG and the rest) are now free, so never add
  an auth token or `.npmrc` for them.

## In video

### Pick the stack first

| Stack | Use it for | Licence |
|---|---|---|
| **HyperFrames** (HTML + GSAP, rendered by headless Chrome and FFmpeg) | Launch videos, explainers, client work, anything the client may later own | Apache-2.0. No fees, no headcount rule |
| **Remotion** (React) | Data-driven templates and many personalised renders | Free only for a company of up to 3 people. Paid from 4 (freelancers and part-timers count). If the client owns or edits the project, both companies' headcounts are added |
| **Canvas + your own renderer** | Fully drawn styles (cut paper, riso, pixel art) | Yours |

**Licences in practice:**

- **Remotion for client work: render it yourself and hand over the MP4.** Never hand a client the
  Remotion project or let them edit it, because then their headcount counts too.
- **In a product where each customer runs Remotion themselves**, each
  customer brings their own Remotion licence. Say so plainly in that product's docs and setup
  screen. If your servers render for customers instead, those renders are yours and need
  Remotion's per-render plan: read it before you build that.
- **Anything a client will own or edit** is built in HyperFrames.

Never install two video stacks in one project.

**Telemetry.** The HyperFrames command line sends usage data by default. Set
`HYPERFRAMES_NO_TELEMETRY=1` in the shell and in CI. Pin versions: never let a skill run
`@latest upgrade` on its own.

### Build rules (any stack)

For screen tutorials and product walkthroughs, read [guided screen zooms](references/guided-screen-zooms.md)
before capturing or planning crops. It defines the context/zoom/result/return sequence, the
source-pixel budget and the rendered proof. It takes precedence over decorative camera rules
for these shots: keep UI flat and readable, with no anticipation, overshoot or click ripple
unless the brief asks for it.

1. **Write the beat sheet before any code.** Each beat gets its start frame, length, what moves,
   what the viewer must read or understand, and the sound cue. Long, exact briefs beat one-liners.
2. **Drive everything from the frame number or the timeline's time.** No CSS transitions, no CSS
   or Tailwind animation classes, no timers, no clocks, no `Math.random()` without a seed. A
   render must come out the same every time.
3. **Wait for fonts.** Load every font locally and start the timeline only after
   `document.fonts.ready` (Remotion: `loadFont()` from `@remotion/google-fonts`). Never fetch an
   asset over the network during a render. Vendor GSAP; do not load it from a CDN.
4. **Write time in seconds × fps** (`4 * fps`), not raw frame counts, so a change of fps keeps the
   timing.
5. **Frame 0 must be a finished picture.** Feeds autoplay muted and use the first frame as the
   thumbnail. The same holds for a looping GIF: shift the loop so frame 1 is the payoff.
6. **Camera moves are slow and come one at a time**: 1.5 seconds or more, eased, never two at
   once. Zoom in log space, so a push feels even. Put the scale origin on the thing being
   clicked, so it stays still while the camera pushes in.
7. **Do not scale text that has `will-change` on it,** or it renders blurry. Never call
   `getBoundingClientRect()` while tweening: measure layout once before the timeline starts.

HyperFrames: one paused `gsap.timeline` per composition, registered on `window.__timelines` under
the root's `data-composition-id`, and only after fonts are ready (otherwise the render is blank).
The root's `data-duration` sets the length. Never tween `display` or `visibility` on a `.clip`.
Every `<audio>` needs an `id`, or the render is silent. Run `npx hyperframes check` to zero
findings before you render.

Remotion: `<OffthreadVideo>` for footage. `premountFor={fps}` on every `<Sequence>`. Transitions
overlap the scenes, so the total is shorter than the sum of the scenes. Add packages with
`npx remotion add` so versions match.

### Lock motion to the voice

Get word timings first (Whisper or the voice tool's own timings). Then:

- A thing that must be read starts 0.02–0.06 s **before** its word. A click or a number landing
  starts **on** its word.
- No more than two cues on one word.
- A scene lasts its voiceover, plus a 0.2–0.5 s hold, plus the transition. The next scene starts
  at the hold, not at the end.
- Start a new beat about 0.3 s after the last sentence ends.
- A sound effect starts 2–3 frames before the visual lands.
- Word times guessed from an SRT are only good to ±0.2 s. Put key changes on the first or last
  word of a cue, or measure.

### Holds (no voiceover)

About 0.35 s per word, plus 0.3 s, and never under 1.2 s. Flag any still stretch over 3 seconds
that is not a deliberate hold.

### Captions and safe areas

- Show a caption within 2 frames of its word. 2–4 words per caption, at most about 17 characters
  a second, and at least 0.7 s on screen.
- Use `tabular-nums` on counting numbers, so the digits do not jitter.
- For 9:16 (1080 × 1920): keep text inside x 90–930 and y 250–1500. Keep it out of the right
  120 px, where the like and share buttons sit.
- Sizes at 1080 wide: captions at least 50 px tall, labels at least 34 px, hero type at least
  120 px, and at most 5 words on screen at once.
- The key message must still read when the frame is shown 360 px wide.

### Editing your own footage

- Cut pauses of 0.55 s or more. Leave a breath: 0.24 s after a pause of 2 s or more, 0.20 s after
  a sentence ends, 0.14 s otherwise. Keep 0.22 s before the first word and 0.34 s after the last.
- A script cannot tell a stutter from emphasis ("never, never"). Show the list of mistake cuts
  to a person before you apply it.
- B-roll cutaways last 3–10 s. Never in the first second of the hook, never over an emotional
  line, and keep about 2 s of face between cutaways. Aim for 2–4 cutaways a minute (light) or
  4–7 (busy).
- Never invent a number for a chart. Use a skeleton bar until the real figure arrives.

### Sound

- One key for every tonal sound. One riser and one impact per video, not one per scene.
- Levels: the hero hit at gain 0.25–0.35, supporting sounds 0.08–0.2, the pad about 0.03. Duck
  the music bed 14–20 dB under the voice.
- Before the payoff, drop to near silence for 0.5–4 s, then play the single loudest hit. Put the
  payoff sound in the pause before the line that names it, not under the line.
- "The music is too loud" means lower the bed against the voice. A quieter master is not a fix.
- Measure each sound effect in the delivered file. A quiet source cannot be fixed by a volume
  setting.

### Export

- **Loudness:** two-pass `loudnorm` to −14 LUFS for social (−16 for a talking head), with the
  true peak at −2 dBTP before the AAC encode, so the MP4 lands under −1 dBTP.
- **Video:** H.264, `yuv420p`, limited (TV) range, BT.709 tags, `-crf 19 -tune film`, and an
  audio track even when it is silent. Check the result with `ffprobe`.
- **Grain:** change the grain pattern 12 times a second, not every frame. Grain on every frame
  made files 7–9 times bigger. No `mix-blend-mode` in overlays (it can render the frame white).
  Check contrast with the grade turned off.
- **Motion blur:** 4–8 sub-frames per frame over a 180° shutter, blended with FFmpeg `tmix`.
  Never blend across a hard cut.
- **GIF:** `paletteuse=dither=none`, frame 1 is the finished picture, and check the loop seam.

## Check renders, not code

Code that reads well can still look wrong. Look at frames.

1. Render a still 0.3 s after each beat starts (so the motion has settled), then a short preview.
2. Review in three separate passes: sync (does it land on the word?), motion (one lead, eased,
   staggered), and read (can every line be read in time?).
3. Catch pops and flashes with frame differences: a jump more than 3 times its neighbours is a
   pop; a frame that differs from both neighbours while they match each other is a one-frame
   flash. For a loop, check that position and speed both match at the seam.
4. Treat a note from the client as a symptom. Find the cause before you change anything, and
   never overwrite a render: number each version.

## Review checklist (web and video)

- [ ] Does each moment have ONE thing leading?
- [ ] Is anything moving at linear speed that should ease?
- [ ] Do children stagger, or do they all land on the same frame?
- [ ] Are the exits faster than the entrances?
- [ ] Does any text move while someone must read it, or leave too soon?
- [ ] Is anything traveling more than 24 px when it enters? Could it be smaller?
- [ ] Web: with reduced motion on, does it still make sense?
- [ ] Web: is it smooth on a real phone, not only on a desktop?
- [ ] Video: is frame 0 a finished picture?
- [ ] Video: do stills at the beat boundaries look finished on their own?
- [ ] Video: does it read at 360 px wide, with text inside the safe area?
- [ ] Video: is the loudness −14 LUFS (or −16) with the peak under −1 dBTP, checked with `ffprobe`?
- [ ] Video: is the stack's licence right for this client and this team size?
