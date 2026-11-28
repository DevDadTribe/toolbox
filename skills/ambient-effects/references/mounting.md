# Mounting an ambient effect

## Plain HTML

```html
<section class="hero" id="hero" style="position:relative; background:#0b0f1a">
  <div class="content" style="position:relative; z-index:1; color:#e8ecf5">…</div>
</section>
<script src="/ambient-effects.iife.js"></script>
<script>Ambient.mountAmbient('halo-confetti', document.getElementById('hero'));</script>
```

Copy `dist/ambient-effects.iife.js` (about 21 KB gzipped) next to the page, or inline it as the
demos do.

## React + Vite

Copy `src/` into the project (for example `src/lib/ambient/`), then:

```tsx
import { useEffect, useRef } from 'react';
import { mountAmbient } from '@/lib/ambient';

export function HeroTexture({ preset = 'halo-confetti' }: { preset?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current?.parentElement;
    if (!host) return;
    const handle = mountAmbient(preset, host);
    return () => handle.destroy();
  }, [preset]);
  return <div ref={ref} hidden />;
}
```

Put `<HeroTexture />` as the first child of the hero section. The real content goes in a child
with `position: relative; z-index: 1`. A `mono` palette uses the hero's own text colour.

Vite bundles the TypeScript as-is; nothing else to install.

## Options (all optional)

The full list, with a note on each, is `HaloOptions` in `src/halo-layer.ts`. The ones you reach
for most:

| Option | Meaning |
|---|---|
| `palette` | Three colour stops for dark and light: `{ dark: [a, b, c], light: [a, b, c], mid }`. `'ink'` means the host's text colour. |
| `swatches` | Two to six flat colours per theme; each mark takes one, never a blend. |
| `shape` | `dash`, `dot`, `needle`, `shard`, `ring`, `plus`, `star`, `heart`, `chevron`, `hex` or `mixed`. |
| `turn` | How marks point: outward from the halo, along a flow, round an orbit, or a fixed heading. |
| `layout` | Scatter, grid, honeycomb or sunflower. |
| `spacing`, `size`, `aspect` | Gap between marks, mark length at full light, and width as a share of length (CSS px). |
| `radius`, `breathe` | Halo size as a share of the shorter side, and how much it breathes. |
| `outline` | The shape of the light: ring, heart, star, square, scan line, crosshair or `wave`. |
| `mode`, `count` | Follow, trail, orbit, mirror, scroll or magnet; how many halos for a trail or orbit. |
| `spring` | 0 eases straight to the mouse; 0.2 to 0.6 swings past it and settles. |
| `rest`, `twinkle`, `glow` | Light everywhere, per-mark blinking, soft glow round each mark (0 to 1). |
| `pulse` | Rings that fire by themselves: `{ everyS, at: 'halo' | 'random', force }`. |
| `strength` | Base strength up to 0.3; the canvas shows at three times this, capped at 0.9. |
| `calm` | A quiet zone behind a card; `null` to turn it off. |
| `seed` | Fix the randomness for a repeatable still or a video. |
| `theme` | `'dark'` or `'light'` to force one. |
| `idleSleepS` | Seconds without input before the still frame (180). |
| `heartEvery` | Which click draws a heart (3); 0 for never. |

Handle: `destroy()`, `wake()`, `redraw()`, `seek(seconds)` (set the clock to that time and draw once;
the same time always draws the same picture, so use it for video), `advance(seconds)` (step the clock and
draw once; for quick captures), `tap(x, y, force?)` (a programmatic ripple: typing in a field, a CTA pulse), `setCalm(zone | null)` (move the calm zone when the card or headline moves, for example on resize),
`status`, `stats()`.

## Behind a card

The default calm zone is an ellipse where the field runs at 30% strength, centred a little above
the middle, sized for a sign-in card. Move it to your card: `calm: { x: 0.5, y: 0.5, rx: 320, ry: 140 }`
(x, y as fractions of the host; radii in CSS px). Pages with no card pass `calm: null`.

## Video and graphics (Remotion, ad frames)

The engine draws from a clock you control. Mount with a fixed `seed`, then call `handle.seek(frame / fps)` for every frame. The
first `seek` stops the layer's own clock, and the same time always draws the same picture, in any page
and in any order. That matters because a video renderer draws frames in several pages at once and not
in order. Never step it with `advance(1 / fps)` for video: a step clock keeps running between frames,
so the same frame comes out different. Or mount it once with `prefers-reduced-motion`
and capture the still. Read the result from a page screenshot, as a renderer does: Brave adds a little
per-page noise to JavaScript canvas readback, so a hash taken from `toDataURL` in Brave differs per page
even when nothing is wrong. The gallery's `__capture(name)` shows the capture
path (a synchronous draw, then `drawImage` from the WebGL canvas in the same task).
