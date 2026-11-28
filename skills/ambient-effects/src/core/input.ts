// The hand: mouse wakes (warmth along the path) and taps (the ripple; every third is a heart).
import { isInteractiveTarget } from './a11y';

export interface Wake { mx: number; my: number; dx: number; dy: number; half: number; force: number; t0: number }
export interface Tap { x: number; y: number; t0: number; force: number }

export const WAKE_MAX = 48;
export const WAKE_LIFE = 2.4;
export const TAP_MAX = 6;
export const TAP_LIFE = 3.6;

export interface HandOptions {
  /** Clicks on this element (minus interactive children) make ripples. */
  clickTarget: HTMLElement;
  /** Canvas rect provider, CSS px. */
  rect: () => DOMRect;
  stirAmount?: number; // 1
  onWake: () => void; // any interaction wakes the layer from sleep
  /** Count user clicks for the heart rule; auto-drips pass false. */
  heartEvery?: number; // 3
}

export class Hand {
  wakes: Wake[] = [];
  taps: Tap[] = [];
  private lastX = NaN;
  private lastY = NaN;
  private lastT = 0;
  private speed = 0;
  private clicks = 0;
  private off: Array<() => void> = [];

  constructor(private o: HandOptions) {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      this.o.onWake();
      this.move(e.clientX, e.clientY, e.timeStamp / 1000);
    };
    const onDown = (e: PointerEvent) => {
      this.o.onWake();
      if (e.button !== 0 || e.pointerType !== 'mouse') return;
      if (isInteractiveTarget(e.target, this.o.clickTarget)) return;
      const r = this.o.rect();
      this.clicks++;
      const every = this.o.heartEvery ?? 3;
      const heart = every > 0 && this.clicks % every === 0;
      this.tap(e.clientX - r.left, e.clientY - r.top, heart ? -1.15 : 1, e.timeStamp / 1000);
    };
    const onKey = () => this.o.onWake();
    window.addEventListener('pointermove', onMove, { passive: true });
    this.o.clickTarget.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey, { passive: true });
    this.off.push(
      () => window.removeEventListener('pointermove', onMove),
      () => this.o.clickTarget.removeEventListener('pointerdown', onDown),
      () => window.removeEventListener('keydown', onKey),
    );
  }

  destroy() {
    for (const f of this.off) f();
    this.off = [];
  }

  /** A ripple at canvas-relative CSS px. Force +1 ring, negative = heart. */
  tap(x: number, y: number, force: number, t0: number) {
    this.taps.push({ x, y, t0, force });
    if (this.taps.length > TAP_MAX) this.taps.splice(0, this.taps.length - TAP_MAX);
  }

  private move(cx: number, cy: number, t: number) {
    if (Number.isNaN(this.lastX)) {
      this.lastX = cx; this.lastY = cy; this.lastT = t; this.speed = 0;
      return;
    }
    const dt = t - this.lastT;
    if (dt > 0.25) { // the trail restarts after a pause
      this.lastX = cx; this.lastY = cy; this.lastT = t; this.speed = 0;
      return;
    }
    const dx = cx - this.lastX, dy = cy - this.lastY;
    const len = Math.hypot(dx, dy);
    if (len < 18 || dt < 0.035) return;
    const v = len / Math.max(dt, 1e-3);
    const k = 1 - Math.exp(-dt / 0.08);
    this.speed += (v - this.speed) * k;
    const s = Math.min(1, Math.max(0, (this.speed - 60) / (800 - 60)));
    const stir = s * s * (3 - 2 * s) * (this.o.stirAmount ?? 1);
    const force = (stir * len) / (len + 90);
    const r = this.o.rect();
    if (force >= 0.04) {
      this.wakes.push({
        mx: (this.lastX + cx) / 2 - r.left,
        my: (this.lastY + cy) / 2 - r.top,
        dx: dx / len, dy: dy / len, half: len / 2, force, t0: t,
      });
      if (this.wakes.length > WAKE_MAX) this.wakes.splice(0, this.wakes.length - WAKE_MAX);
    }
    this.lastX = cx; this.lastY = cy; this.lastT = t;
  }

  /** Drop the dead; returns true when anything is alive (ripples want fast frames). */
  prune(now: number): { taps: boolean; wakes: boolean } {
    this.taps = this.taps.filter((t) => now - t.t0 < TAP_LIFE);
    this.wakes = this.wakes.filter((w) => now - w.t0 < WAKE_LIFE);
    return { taps: this.taps.length > 0, wakes: this.wakes.length > 0 };
  }

  /** Pack uniforms. tapOut: 4 per tap (x,y,age,force). wakeA: 4 per wake, wakeB: 3 per wake. */
  pack(now: number, tapOut: Float32Array, wakeA: Float32Array, wakeB: Float32Array): { taps: number; wakes: number } {
    for (let i = 0; i < this.taps.length; i++) {
      const t = this.taps[i];
      tapOut.set([t.x, t.y, now - t.t0, t.force], i * 4);
    }
    const n = this.wakes.length;
    for (let i = 0; i < n; i++) {
      const w = this.wakes[i];
      const age = Math.max(0, now - w.t0);
      const warmth =
        w.force * Math.min(1, (i + 1 + WAKE_MAX - n) / 8) * (1 - Math.exp(-age / 0.05)) * Math.exp(-age / 0.65);
      wakeA.set([w.mx, w.my, w.dx, w.dy], i * 4);
      wakeB.set([w.half, warmth, 50 + 40 * age], i * 3);
    }
    return { taps: this.taps.length, wakes: n };
  }
}
