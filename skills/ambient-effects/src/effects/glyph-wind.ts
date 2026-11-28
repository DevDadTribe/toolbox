// glyph-wind: a fine grid of tiny characters, nearly all dark, lit by slow soft gusts that travel
// across the pane on a diagonal, bending and curling, with thin streaks along the way. The mouse
// leaves a warm trail; a click on empty ground sends a ring; every third click a heart.
// Our own field, written from our own description of the look; no vendor code.
import { mountGlyphLayer, type GlyphOptions } from '../glyph-layer';
import type { AmbientHandle } from '../types';

export type GlyphWindOptions = Omit<GlyphOptions, 'host' | 'field'>;

export function mountGlyphWind(host: HTMLElement, opts: GlyphWindOptions = {}): AmbientHandle {
  return mountGlyphLayer({ host, ...opts, field: 'wind' });
}
export { CHARSETS } from '../glyph-layer';
export type { GlyphOptions, GlyphMark, GlyphField, ThemedColor } from '../glyph-layer';
