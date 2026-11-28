---
name: ambient-effects
description: Living backgrounds for websites, sign-in screens and video, in two families plus 119 ready-made mixes. Glyph backgrounds - a fine grid of tiny characters lit by glyph wind (soft gusts that travel and curl), glyph water (rings from clicks and slow drips), glyph rain (hex columns drifting down), flow-field strokes and dots, five-shape grids, and a 2D-canvas cursor flashlight that also stands in when WebGL2 is refused. Halo backgrounds - a soft halo of light follows the mouse and lights tiny dashes, dots, hearts, stars or arrows, plus comets, black holes, magnets, sonar, snow, scanners, kaleidoscopes, multicolor confetti and full-width colour waves. 87 named presets, a gallery to pick by eye, dark and light screenshots, original WebGL2 code you mount in one line, and the power and accessibility rules each one keeps. Use when a hero, landing page, sign-in screen, empty state, ad frame or video background wants a quiet animated texture, or when someone says "glyph wind", "glyph background", "code rain", "flashlight cursor", "halo background", "particles that follow the mouse", "cursor effect", "animated background", "ambient background", "colour wave" or "confetti background".
metadata:
  license: AGPL-3.0-or-later
  copyright: "2026 DevTribe Labs"
  homepage: https://github.com/DevDadTribe/toolbox
---

# Ambient effects: glyph and halo backgrounds

Two families share one kit. **Glyph backgrounds** are a fine grid of tiny characters (or dots,
strokes or small shapes) that light where a slow field passes: wind, water, rain. **Halo
backgrounds** are a scatter of marks lit by a soft halo that follows the mouse. Both follow the
same rules below, mount the same way, and hand back the same handle.

A scatter of tiny marks behind the page. Almost all of them are too small to notice. A soft
halo of light moves across the page; where it passes, the marks grow, turn outward and glow. The
halo eases after the mouse, wanders when the mouse is away, and breathes. It is decoration: the
page is complete without it, and it switches off for anyone who asked the browser for less
motion or more contrast.

**Pick one by eye first.** Serve this folder, open the gallery, click through the presets, move
the mouse, click empty space three times (the third click draws a heart):

```bash
node scripts/serve.mjs 8120      # run inside this skill's folder
```

Then open `http://127.0.0.1:8120/gallery/`. The 14 glyph presets and the 39 classic halo presets
have a dark and a light screenshot in `screenshots/`; costs are in
[references/catalogue.md](references/catalogue.md).

## Glyph backgrounds (say the name)

A full-pane grid of tiny monospace characters, about 6.5 by 13 CSS px a cell, type about 9 px, drawn
in the host's own font. Nearly every cell is dark. Where the field passes, characters light dimly in
the host's text colour and the brightest turn faintly blue; each lit cell steps to a new character
about once a second, so it shimmers. The mouse leaves a short warm trail, a click on empty ground
sends one blue-tinted ring (every third click, a small heart), and a soft calm zone a little above
the centre runs at a third of the strength so a sign-in card sits on quiet ground.

| Preset | What it is | When |
|---|---|---|
| `wind-mixed` | The reference look: letters and digits, slow diagonal gusts that bend and curl, thin streaks | Developer, AI and product heroes, sign-in |
| `wind-figured` | Ones and zeros with a few letters, a little sparser | Data, code, "under the hood" |
| `wind-azure` | Letters only, glow in a strong blue (`#5b82fa`) | Blue heroes and sign-in screens |
| `wind-chunky` | Cells and type about twice the size, slower flicker | A terminal seen across a room; big screens, video |
| `water-binary` | No wind: ones and zeros lit only by rings from clicks and a slow drip every few seconds | Calm pages, empty states |
| `water-dots` | The same rings over a faint grid of dots | The calmest water |
| `rain-hex` | Thin columns of hex digits drift slowly down in vertical streaks | Security, infrastructure, "always running" |
| `rain-sparse` | A few falling columns, larger type, lots of dark | Quiet sections, video backgrounds |
| `flow-strokes` | The wind drawn as short strokes along the local flow; they shimmer as the flow turns | Motion, automation, "it all flows" |
| `flow-dots` | The wind lighting a dot grid; the quietest of the family | Settings, reading pages |
| `shapes-wind` | Five tiny shapes (circle, rounded square, triangle, diamond, ring) that step on the flicker and face the flow | Playful product pages |
| `shapes-water` | The same shapes, lit only by rings | Playful empty states |
| `flashlight-grid` | 2D canvas, no WebGL: a still grid of dim characters, a soft beam follows the mouse; a click sends one ring. Draws nothing while idle | The fallback; old or locked-down machines |
| `flashlight-binary` | The flashlight over a denser binary grid with a wider beam | The same, for data pages |

**Fallback.** `mountAmbient(name, host, overrides, fallback = true)` swaps in `flashlight-grid` on
the same host whenever a WebGL preset reports a refusal (`no-webgl2`, `software-renderer`,
`shader-link-failed`, `shader-link-timeout`, `mount-error`), whether the refusal comes at once or
after the shader fails to link. `theme`, `seed`, `strength`, `zIndex`, `idleSleepS`, `heartEvery`,
`color`, `glow` and `onStatus` carry over. Pass `false` as the fourth argument to keep the refusal
instead (the handle reports why and draws nothing). Forced colours and more contrast never fall
back: they draw nothing at all.

Options for the glyph family (`charset`, `cellCss`, `fontSizeCss`, `flick`, `fill`, `strength`,
`calm`, `seed`, `theme`, `color`, `glow` and a few more) are in
[references/mounting.md](references/mounting.md).

## The classic halo presets (say the name)

| Preset | What it is | When |
|---|---|---|
| `halo-confetti` | Tiny dashes grow and turn outward where a soft halo passes; the halo follows the mouse and breathes; blue, coral, gold | Any light hero or sign-in screen that wants colour and play |
| `halo-azure` | The same halo in blues only | Blue product heroes, sign-in, launch pages |
| `halo-orbit` | Dashes run around the halo with a slow spin: a vortex | Product pages about flow, automation, AI |
| `halo-dots` | Round dots, a lens of colour over a dot field | Quiet pages, settings, empty states |
| `halo-sparks` | Long needles on a slow flow field, ember colours | Heat, energy, "fast" messaging |
| `halo-shards` | Small triangles bursting outward, aurora colours | Launch and announcement pages |
| `halo-twin` | Two halos wander apart; the mouse leads one | Wide heroes, big screens, video |
| `halo-starfield` | White and ice dots, a wide slow halo, soft patches | Dark night-sky sections |
| `halo-mono` | The confetti halo in the host's text colour | Pages where colour would compete |
| `halo-heart` | The light runs a heart outline; heart marks | Love, thank-you, Valentine |
| `halo-comet` | Six halos chase the mouse: a comet tail | Speed, "fast" messaging |
| `halo-black-hole` | Marks pulled in and spun round, glowing | "Everything in one place" |
| `halo-supernova` | Shards blown outward; clicks are big shockwaves | Launch day |
| `halo-rainbow` | Colour wheel round the halo, slowly turning | Creative tools, playful pages |
| `halo-sonar` | Green dot grid; a ring fires by itself every 2 s | Monitoring, uptime |
| `halo-sunflower` | Sunflower-spiral dots, coloured by distance | Growth, calm, organic |
| `halo-lens` | Dot grid bulges under the halo like a magnifier | "Look closer", detail |
| `halo-hive` | Hexagons on a honeycomb, honey colours | Teams, communities |
| `halo-plus-grid` | Swiss grid of plus signs | Clean product and pricing pages |
| `halo-snow` | Dots fall and wrap; the halo pushes them aside | Winter, holidays |
| `halo-bubbles` | Hollow rings rise and wrap | Water, freshness |
| `halo-fireflies` | Glowing dots blink at their own pace | Warm, cosy, evening |
| `halo-twinkle` | Twinkling five-point stars | Rewards, night sections |
| `halo-vortex` | Dashes swirl round the halo like a drain | Automation, flow |
| `halo-magnet` | Mouse and a drifting point are two poles; dashes trace the field | "Connecting two sides" |
| `halo-iron-filings` | The magnet field in dense grey needles | Engineering, B2B |
| `halo-party` | Mixed spinning shapes in shifting rainbow; clicks throw them | Celebrations, sign-up success |
| `halo-scanner` | A line of light follows the mouse up and down | Reading, checking, AI review |
| `halo-crosshair` | Two lines cross at the mouse over plus signs | Precision, analytics |
| `halo-square` | Rounded-square outline, like an app icon | Apps, product tiles |
| `halo-starburst` | Five-point star outline with shards | Five-star reviews |
| `halo-rain` | Raindrops land at random and ring outward | Calm, wellness |
| `halo-scroll` | The halo travels down the section as you scroll | Long landing and story pages |
| `halo-kaleido` | The halo mirrored into four corners | Creative, "every side" |
| `halo-orbiters` | Three small halos circle the mouse | Integrations, ecosystems |
| `halo-arrows` | Chevrons all point at the halo | Behind a call-to-action |
| `halo-heatmap` | Dots hot at the halo, cool far away | Analytics, attention |
| `halo-neon` | Glowing dashes cycling cyan, violet, pink | Dark pages, gaming, creators |
| `halo-azure-pulse` | Azure halo sends a ring every 3 s | Sign-in, "message sent" |

**Multicolor halos (14).** `swatches: { dark: [...], light: [...] }` (two to six colours) gives
every mark one flat colour, never a blend. `colorMode: 'seed'` scatters them per mark, `'noise'`
makes drifting patches, `'angle'` slices them round the halo. Presets `halo-multi`, `-arc`,
`-patches`, `-dots`, `-sunset`, `-tropic`, `-devtribe`, `-pastel`, `-comet`, `-orbit`, `-stars`,
`-grid`, `-ocean`, `-spectrum`.

**Waves (20).** `outline: 'wave'` lays the light on a ribbon across the whole pane instead of a
circle. Crests travel left to right, and the ribbon bends toward the mouse inside a soft window
(`wave: { amp, cycles, speed, strands, gap, bend, spread, floor, base, tilt, harmonic, breathe }`).
`spring: 0.2..0.6` makes it swing past the mouse and settle like a pendulum. `turn: 'along'` lays
marks along the current. `colorMode: 'across'` paints colours left to right, `'strand'` gives each
ribbon its own colour, and `'fade'` with a three-stop `palette` gives one smooth gradient. Presets
`halo-wave`, `-silk`, `-tide`, `-aurora`, `-swing`, `-light`, `-sweep`, `-braid`, `-pulse`, `-ink`,
`-ember`, `-grid`, `-frost`, `-silver`, `-chrome-silk`, `-moon-tide`, `-mist`, `-steel-swing`,
`-champagne-braid`, `-graphite-grid`. All are quiet by design.

## Mixes: footage, plates, code and halos stacked (119 named backgrounds)

`mountMix(host, 'forge-even-mix')` (bundle `dist/mix.iife.js`, global `AmbientMix`) stacks up to ten
layers that all answer the same mouse: ground, **photo** (a slowly drifting still), **video** (a
muted loop), tint, **veil** (a second loop blended on top), **plate** (a tile plate from the
`plate-effects` tool in this repo), **texture** (a glyph preset), **halo** (any halo preset),
**shade** (a top-and-bottom fade, a bottom fade or a vignette) and **grain**. Clicks on empty space
ripple every layer that takes them; every third is a heart. Live viewer: `gallery/mix.html`
(serve this folder, then open `/gallery/mix.html`).

Families: `devtribe-*`, `cobalt-*` (blue capsules, voice), `forge-*` (code and triangles, builder
tools), `nova-*` (footage under a fade with grain), `azure-*` (light, silk, blue), `blend-*`,
`nature-*` (real nature footage, see below), `multi-*`, `wave-*` and `mono-*` (black and white).
Each recipe in `src/mix-recipes.ts` names the job it is for. A new mix is one object in that file.

**Footage.** `footage/` holds eight seamless 8-second loops we made ourselves in
`footage/src/studio.html` (aurora, bokeh, horizon grid, ink smoke, light leak, liquid chrome,
nebula, silk); rebuild them with `node footage/src/render.mjs`. The `nature-*` mixes use real
clips from Pexels, which are not shipped in this repo: run `zsh footage/src/nature.sh` (and
`--tall` for phone cuts) to download and cut them yourself under the Pexels licence. Until then
those mixes show their other layers over the ground colour. Any muted loop works as a `src` URL.

## Mount it (one line)

```ts
import { mountAmbient } from './ambient';            // copy src/ into your project as ./ambient
const handle = mountAmbient('wind-mixed', heroElement);   // or 'halo-confetti', or any preset
// later: handle.destroy()
```

- The host element gets `position: relative` if it had none. The layer goes in as its first child
  at `z-index: 0`, so give the content `position: relative; z-index: 1`.
- Theme: reads `data-mode` / `data-theme` / `.dark` on `<html>`, then `prefers-color-scheme`, and
  follows changes. Force one with `theme: 'dark' | 'light'`.
- Every option, a React recipe, and the "calm zone" behind a card:
  [references/mounting.md](references/mounting.md).
- One file for a plain HTML page: `dist/ambient-effects.iife.js` (global `Ambient`), or copy from
  a page in `demos/` (`glyph-wind.html`, `glyph-water.html`, `glyph-rain.html`, `flow-field.html`,
  `cursor-flashlight.html`, `halo-field.html`). Each effect also has its own ES module in `dist/`.
- **Video (Remotion or any frame-by-frame render):** mount with a fixed `seed`, then call
  `handle.seek(frame / fps)` for each frame. Never `advance(1 / fps)`: a step clock keeps running
  between frames, so one frame comes out different in each render page.

## Rules every effect keeps (do not trade them for a look)

1. **Decoration only.** `pointer-events: none`, `aria-hidden`, `contain: strict` on the layer. A
   click on a link, button, input or any ARIA widget never makes a ring; a click on empty space does.
2. **Strength caps.** Base strength at most 0.3; the canvas shows at three times that, capped at 0.9.
3. **WebGL2 refused means nothing, never a broken page.** No WebGL2, a software renderer, or a
   shader that fails to link: the layer removes itself and says why on `handle.status`, and
   `mountAmbient` puts the 2D flashlight in its place unless told not to.
4. **`prefers-reduced-motion: reduce` gives one still frame.** Drawn once, no listeners; it still
   redraws on theme change and resize.
5. **`forced-colors: active` or `prefers-contrast: more`: not drawn at all.**
6. **Sleep.** 180 s after the last pointer or key event it eases to a still frame and stops
   drawing; any pointer or key wakes it. Hidden tab: paused.
7. **Pacing.** 25 frames a second at rest, 60 only while the mouse moves, faster only while a
   click ring runs. Late frames back it off; a slow machine fades it out.
8. **No libraries, no fonts, no network.** Everything is in `src/`. The glyph atlas is drawn at
   mount time from the host's own font.
9. **Under 40 KB gzipped per effect,** checked by `scripts/build.mjs` (it prints the sizes).

## Make a new one

A new glyph look is a new entry in `PRESETS` that calls `mountGlyphWind`, `mountGlyphWater`,
`mountGlyphRain` or `mountFlowField` with a `charset`, a `mark` (`glyph`, `dot`, `stroke`,
`shape`) and the numbers in `GlyphOptions` (`src/glyph-layer.ts`). A new halo look is a new entry
with a palette or swatches, a shape
(`dash`, `dot`, `needle`, `shard`, `ring`, `plus`, `star`, `heart`, `chevron`, `hex`, `mixed`), a
turn, a layout, and the numbers in `HaloOptions` (`src/halo-layer.ts`). Then:

```bash
npm i -D esbuild && ESBUILD=./node_modules/.bin/esbuild node scripts/build.mjs
```

Open the gallery, look at it dark and light, and capture its two screenshots with the gallery's
`__capture(name)` helper (the serve script saves them).

## Check before you ship it on a page

- Walk the page at desktop and phone width, dark and light. The texture must be quieter than the
  content; if it competes, lower `strength` or add a `calm` zone behind the card.
- Click a button in the hero: no ring. Click empty space: a ring. Third click: a heart.
- Wait three minutes with the mouse away: the gallery's stats line shows `asleep`.
- Turn on reduced motion in the browser's rendering settings: one still frame.

## Where it came from

Written by DevTribe Labs from our own descriptions of how a cursor halo and a glyph field behave
on screen, written down by watching them run. No other product's code or shader text is in this
kit. The tile plates come from the sibling `plate-effects` tool, written the same way.
