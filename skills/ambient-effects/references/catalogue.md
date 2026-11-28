# Catalogue: presets, screenshots and measured cost

## Glyph backgrounds (14)

Screenshots: `screenshots/<preset>-dark.jpg` and `-light.jpg`, the effect layer alone at 1440x900
CSS px (device pixel ratio 2, saved at 1440x900), `seed: 7`, drawn with `seek(40)` (`seek(41.3)` for
the water presets, so a drip ring is running) in Brave with a GPU renderer. No mouse, no clicks, so
they show the resting look; the calm zone above the centre is in every one. Grid sizes at
1440x900. Cost read in the same browser: about 0.12 to 0.15 ms of JavaScript per frame for the
WebGL presets. NOT VERIFIED: GPU time and renderer CPU over a blank page.

| Preset | Effect bundle (gzip) | Field and mark | Grid at 1440x900 | Notes |
|---|---|---|---|---|
| wind-mixed | glyph-wind, ~10 KB | wind, characters (letters and digits) | 222 x 70 | the reference look |
| wind-figured | glyph-wind | wind, `0`/`1` with a few letters, `fill: 0.4` | 222 x 70 | sparser |
| wind-azure | glyph-wind | wind, letters, glow `#5b82fa` | 222 x 70 | strong blue tint |
| wind-chunky | glyph-wind | wind, characters, 13 px cells, 18 px type, `flick: 0.5` | 111 x 35 | big and slow |
| water-binary | glyph-water, ~10 KB | rings only, `0`/`1` | 222 x 70 | a drip every ~2.6 s |
| water-dots | glyph-water | rings only, dots, `rest: 0.14` | 160 x 100 | faint dot grid |
| rain-hex | glyph-rain, ~10 KB | falling streaks, hex digits | 222 x 70 | 22% of columns |
| rain-sparse | glyph-rain | falling streaks, hex, 11 px cells, 15 px type | 131 x 41 | 10% of columns |
| flow-strokes | flow-field, ~10 KB | wind, strokes along the flow | 144 x 90 | strokes shimmer as they turn |
| flow-dots | flow-field | wind, dots, `strength: 0.18` | 160 x 100 | quietest |
| shapes-wind | glyph-wind | wind, five shapes facing the flow | 144 x 90 | shapes step on the flicker |
| shapes-water | glyph-water | rings only, five shapes | 144 x 90 | |
| flashlight-grid | cursor-flashlight, ~4.5 KB | 2D canvas, beam 150 px | 160 x 50 | the WebGL fallback; no frames while idle |
| flashlight-binary | cursor-flashlight | 2D canvas, `0`/`1`, 7 px cells, beam 220 px | 206 x 65 | denser, wider beam |

## Halo backgrounds

Screenshots are the effect layer alone at 1440x900 CSS px (device pixel ratio 2), captured with
the gallery's `__capture()` helper: `screenshots/<preset>-dark.jpg` and
`screenshots/<preset>-light.jpg`. The page card is not in them.

The 14 multicolor and 20 wave presets were added after these screenshots; open the gallery to see
them.

### The classic presets

Screenshots: `screenshots/halo-*-dark.jpg` and `-light.jpg`, the effect layer alone at 1440x900
(dpr 2), captured with the gallery's `__capture()` in headless Brave (Metal GPU), 3.5 s
after mount with no mouse, so the halo sits on its wander path. Cost read from the gallery stats
line at 1280x800: about 1,300 to 3,750 marks, 0.04 to 0.09 ms of JavaScript per frame, 25 fps
idle, 60 fps only while the mouse moves, 100 fps while a click ring runs. Bundle `dist/halo-field.js`
about 10 KB gzipped. NOT VERIFIED: renderer and GPU CPU over blank (run the gallery with `#bench=1` to
measure them on your machine).

| Preset | Marks at 1280x800 | Shape and turn | Palette |
|---|---|---|---|
| halo-confetti | ~1,600 | dash, radial | blue, coral, gold (dark: periwinkle, blue, violet) |
| halo-azure | ~1,600 | dash, radial | blues |
| halo-orbit | ~1,600 | dash, orbit + spin | teal, blue, purple |
| halo-dots | ~2,450 | dot | confetti |
| halo-sparks | ~1,330 | needle, flow | ember |
| halo-shards | ~1,310 | shard, radial | aurora |
| halo-twin | ~1,600 | dash, radial, two halos | confetti |
| halo-starfield | ~3,750 | dot, wide slow halo | frost |
| halo-mono | ~1,600 | dash, radial | host text colour |

### Wave two: thirty more (2026-11-22)

`halo-heart`, `halo-comet`, `halo-black-hole`, `halo-supernova`, `halo-rainbow`, `halo-sonar`,
`halo-sunflower`, `halo-lens`, `halo-hive`, `halo-plus-grid`, `halo-snow`, `halo-bubbles`,
`halo-fireflies`, `halo-twinkle`, `halo-vortex`, `halo-magnet`, `halo-iron-filings`, `halo-party`,
`halo-scanner`, `halo-crosshair`, `halo-square`, `halo-starburst`, `halo-rain`, `halo-scroll`,
`halo-kaleido`, `halo-orbiters`, `halo-arrows`, `halo-heatmap`, `halo-neon`, `halo-azure-pulse`.
Screenshots captured the same way (headless Brave, 1440x900, dpr 2, mouse resting left of centre),
all 78 frames rendered with no shader error. Bundle `dist/halo-field.js` 12 KB gzipped. Same NOT
VERIFIED line as above for renderer and GPU cost.

