# Catalogue: presets, screenshots and measured cost

Screenshots are the effect layer alone at 1440x900 CSS px (device pixel ratio 2), captured with
the gallery's `__capture()` helper: `screenshots/<preset>-dark.jpg` and
`screenshots/<preset>-light.jpg`. The page card is not in them.

The 14 multicolor and 20 wave presets were added after these screenshots; open the gallery to see
them.

## The classic presets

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

