// Shared handle and status types for every effect in this kit.
import type { AmbientRefusal } from './core/a11y';

export interface CalmZone { x: number; y: number; rx: number; ry: number }

export type AmbientStatus = 'mounting' | 'running' | 'still' | 'asleep' | 'faded' | 'hidden' | 'destroyed' | AmbientRefusal;

export interface AmbientStats {
  status: AmbientStatus;
  cols: number;
  rows: number;
  frames: number;
  avgDrawMs: number;
  /** GPU time per frame from EXT_disjoint_timer_query_webgl2 when `gpuTimer` is on; -1 when unavailable. */
  avgGpuMs: number;
  cadenceMs: number;
  windTime: number;
  taps: number;
  wakes: number;
}

export interface AmbientHandle {
  destroy(): void;
  wake(): void;
  redraw(): void;
  /** Step the wind clock by `seconds` and draw once, with the reveal complete. For captures and tests. */
  advance(seconds: number): void;
  /**
   * Set the wind clock to `seconds` and draw once, with the reveal complete. The same seconds (with the
   * same seed and charset) always draw the same picture, in any page and in any order, so use this for
   * video: seek(frame / fps). The first call stops the layer's own clock; taps and the pointer play no part.
   */
  seek(seconds: number): void;
  /** A ripple at CSS px inside the host (programmatic: typing, a CTA pulse). */
  tap(x: number, y: number, force?: number): void;
  /** Move the calm zone (the quiet patch behind a card or headline); null removes it. */
  setCalm(zone: CalmZone | null): void;
  readonly status: AmbientStatus;
  stats(): AmbientStats;
}
