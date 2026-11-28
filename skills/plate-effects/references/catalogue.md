# Plate presets: the catalogue

Fifteen named plates. Each has two posters in `../posters/` at 1440 x 900: `<name>-rest.jpg`
(nothing moving) and `<name>-hover.jpg` (pointer held at about (250, 450) for 1.2 s).

| Preset | Tiling | Tilt (deg) | Bottom/top size | Dot floor | Lift (of a tile) | Field | Prints heading | Ground | Use it for |
|---|---|---|---|---|---|---|---|---|---|
| `graphite-violet` | hex | 24 | 1.28 | yes | 0.24 | far | yes | dark | The flagship: a product or tool hero on a dark page, violet and cyan accents. |
| `slate-amber` | hex | 24 | 1.28 | yes | 0.24 | far | yes | dark | A warm, quiet dark hero for craft, hardware or a studio page. |
| `bone-ink` | hex | 24 | 1.28 | yes | 0.24 | far | yes | light | A light, paper-like hero with ink lines, for editorial or calm product pages. |
| `navy-aqua` | hex | 30 | 1.38 | yes | 0.24 | far | yes | dark | A deep blue hero for data, finance or developer tools. |
| `forest-brass` | hex | 24 | 1.28 | yes | 0.24 | far | yes | dark | An earthy dark green hero for outdoor, food or sustainability pages. |
| `octagon-tile-floor` | octagon | 24 | 1.28 | no | 0.24 | far | yes | dark | A tiled-floor look for interiors, architecture or a showroom. |
| `cube-field` | cube | 24 | 1.28 | no | 0.16 | far | yes | dark | Stacked-cube depth even at rest, for building, blocks or platform pages. |
| `triangle-facets` | tri | 24 | 1.28 | no | 0.12 | far | yes | dark | A faceted, gem-cut look for launches and creative tools; the gentlest lift. |
| `long-hex-runway` | longhex | 42 | 1.9 | yes | 0.24 | far | yes | dark | Wide hexes running away like a runway, for speed, travel or launches. |
| `square-grid-steep` | square | 50 | 2.05 | no | 0.24 | far | yes | dark | A hard-tilted grid with depth, for games, events or bold launches. |
| `flat-plate` | hex | 0 | 1 | yes | 0.24 | far | yes | dark | The flagship hex plate seen straight on, for layouts that want no perspective. |
| `quiet-signin` | hex | 12 | 1.1 | no | 0.17 | far | no | dark | A calm sign-in or settings screen: big tiles, faint seams, half the lift, no print. |
| `plum-slant` | slant | 24 | 1.28 | yes | 0.24 | far | yes | dark | Slanted panels in plum, rose and gold, for fashion, beauty or music. |
| `frost-square` | square | 26 | 1.3 | yes | 0.24 | far | yes | light | A cool, light grid for health, science or a clean dashboard landing. |
| `cobalt-capsules` | capsule | 22 | 1.25 | no | 0.3 | near | yes | dark | Spaced metal bars like level meters, for audio, voice or streaming; the pointer lifts them. |

## What the columns mean

- **Tilt** is how far the plate leans back about the screen's x axis. 0 is straight on.
- **Bottom/top size** is how much bigger a tile looks at the bottom edge of the hero than at the
  top edge. The camera distance is solved from it, so tilt and ratio are independent knobs.
- **Lift** is the rise height as a fraction of one tile's width. On screen it shows as about
  `lift x tile width x sin(tilt)` pixels, so a low tilt needs a larger lift to read.
- **Field `far`**: every tile whose centre is further than `reach x hero diagonal` from the
  pointer stands up (one block, stair-stepped along tile edges). **`near`**: the tiles inside
  that radius stand up instead.
- **Prints heading**: the preset paints the `print` element's words onto the tiles. Off for
  sign-in screens, where a moving heading would distract.

## Tilings

| Name | Shape |
|---|---|
| `hex` | Regular hexagons, flat side up |
| `longhex` | Hexagons stretched 1.75x wide |
| `octagon` | Octagons with small diamond squares in the corners, the squares a shade darker |
| `cube` | Rhombille: each hexagon split into three rhombi with three fixed tones, so it reads as stacked cubes at rest |
| `tri` | Equilateral triangles, up and down rows a touch apart in tone |
| `square` | Plain squares |
| `slant` | Wide parallelograms leaning one way |
| `capsule` | Spaced rounded vertical bars with a brushed sheen; the ground shows between them |

## Cost

The tile count grows with smaller `size` (the capsule preset has the most). A frame redraws
every tile, but only while something is moving: about half a second after the pointer enters,
moves or leaves. At rest the canvas is drawn once and nothing runs. Bundle: about 10.6 KB gzip
for the whole library and all presets (`dist/sizes.json`).
