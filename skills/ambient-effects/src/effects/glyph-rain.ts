// glyph-rain: no gusts. A few thin columns of characters drift slowly downward, lit in vertical
// streaks with a brighter head. Clicks still ring; every third is a heart. Our own description.
import { mountGlyphLayer, type GlyphOptions } from '../glyph-layer';
import type { AmbientHandle } from '../types';

export type GlyphRainOptions = Omit<GlyphOptions, 'host' | 'field'>;

export function mountGlyphRain(host: HTMLElement, opts: GlyphRainOptions = {}): AmbientHandle {
  return mountGlyphLayer({ host, charset: '0123456789ABCDEF', flick: 0.6, ...opts, field: 'rain' });
}
