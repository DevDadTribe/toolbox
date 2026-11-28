// flow-field: the wind field without characters. Each cell draws a short stroke pointing along the
// local flow (strokes facing the light catch a little more of it, so they shimmer as the flow
// turns), or a dot. The mouse warms it, clicks ring, every third click a heart.
import { mountGlyphLayer, type GlyphOptions } from '../glyph-layer';
import type { AmbientHandle } from '../types';

export type FlowFieldOptions = Omit<GlyphOptions, 'host' | 'field' | 'charset' | 'fontSizeCss'>;

export function mountFlowField(host: HTMLElement, opts: FlowFieldOptions = {}): AmbientHandle {
  return mountGlyphLayer({ host, mark: 'stroke', ...opts, field: 'wind' });
}
