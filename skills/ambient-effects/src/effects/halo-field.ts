// halo-field: a scatter of small marks that light up where a soft halo passes. The halo eases
// after the mouse, wanders when the mouse is away, breathes, and pushes the marks it crosses.
// Our own halo field, written from our own
// description of the mechanism; no vendor code.
import { mountHaloLayer, type HaloOptions } from '../halo-layer';
import type { AmbientHandle } from '../types';

export type HaloFieldOptions = Omit<HaloOptions, 'host'>;

export function mountHaloField(host: HTMLElement, opts: HaloFieldOptions = {}): AmbientHandle {
  return mountHaloLayer({ host, ...opts });
}
export { scatter, arrange } from '../halo-layer';
export type { HaloOptions, HaloPalette, HaloShape, HaloTurn, HaloOutline, HaloMode, HaloLayout, HaloColorMode } from '../halo-layer';
