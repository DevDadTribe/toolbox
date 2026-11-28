// glyph-water: no wind at all. A still grid of characters (or dots, or small shapes) that lights
// only where rings pass: one from every click on empty ground, and a slow drip somewhere random
// every few seconds. Every third click draws a heart. Our own description; no vendor code.
import { mountGlyphLayer, type GlyphOptions } from '../glyph-layer';
import type { AmbientHandle } from '../types';

export type GlyphWaterOptions = Omit<GlyphOptions, 'host' | 'field'>;

export function mountGlyphWater(host: HTMLElement, opts: GlyphWaterOptions = {}): AmbientHandle {
  return mountGlyphLayer({ host, charset: '01', ...opts, field: 'water' });
}
