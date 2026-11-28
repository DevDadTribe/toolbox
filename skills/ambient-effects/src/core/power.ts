// Pacing, sleep and the fallback ladder. Half of why the effect feels good is that it knows when to stop.

export interface PowerOptions {
  idleSleepS: number; // 180
  calmEaseS: number; // 8
  resumeEaseS: number; // 3
  revealS: number; // 4
  pauseOnBlur: boolean;
  onFade: (ms: number) => void; // fade out for this long (performance ladder)
}

export class Power {
  wind = 0; // wind time, seconds; advances only while awake
  reveal = 0;
  resume = 1;
  calm = 0;
  slowed = false;
  asleep = false;
  hidden = false;
  private lastInteraction: number;
  private firstDraw = -1;
  private lateFlags: boolean[] = [];
  private stallRun = 0;
  private slowStrikes = 0;
  private fadeMs = 60_000;
  private resumeStart = -1;
  private fence: WebGLSync | null = null;
  private fenceBehind = 0;
  private frameNo = 0;

  constructor(private o: PowerOptions, now: number) {
    this.lastInteraction = now;
  }

  /** Any pointer, click or key. */
  wake(now: number) {
    this.lastInteraction = now;
    if (this.asleep || this.calm > 0) {
      this.resumeStart = now;
      this.resume = 0;
    }
    this.asleep = false;
  }

  /** Frame cadence in ms: fast while a ripple runs, slow when late frames pile up. */
  cadence(ripple: boolean): number {
    if (ripple) return 10;
    return this.slowed ? 83 : 40;
  }

  /** Advance the clocks; returns the wind-time delta applied. */
  step(now: number, dtReal: number, interacting: boolean): number {
    if (this.firstDraw < 0) this.firstDraw = now;
    const dt = Math.min(dtReal, 0.25);
    const r = Math.min(1, (now - this.firstDraw) / this.o.revealS);
    this.reveal = r * r * (3 - 2 * r);
    if (this.resumeStart >= 0) {
      const u = Math.min(1, (now - this.resumeStart) / this.o.resumeEaseS);
      this.resume = u * u * (3 - 2 * u);
      if (u >= 1) this.resumeStart = -1;
    }
    const awakeFor = now - this.lastInteraction;
    const c = Math.min(1, Math.max(0, (awakeFor - this.o.idleSleepS) / this.o.calmEaseS));
    this.calm = c * c * (3 - 2 * c);
    const adv = dt * this.reveal * this.resume * (1 - this.calm);
    this.wind += adv;
    if (this.calm >= 1 && !interacting) this.asleep = true;
    return adv;
  }

  /** Call after each draw with the CPU time it took; sets slowed / fade. */
  observe(gl: WebGL2RenderingContext, drawMs: number) {
    this.frameNo++;
    let late = drawMs > 17;
    // GPU fence every 4th frame; still unsignalled twice in a row = GPU behind.
    if (this.fence) {
      const st = gl.getSyncParameter(this.fence, gl.SYNC_STATUS);
      if (st === gl.UNSIGNALED) {
        this.fenceBehind++;
        if (this.fenceBehind >= 2) late = true;
      } else {
        this.fenceBehind = 0;
        gl.deleteSync(this.fence);
        this.fence = null;
      }
    }
    if (!this.fence && this.frameNo % 4 === 0) this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);

    this.lateFlags.push(late);
    if (this.lateFlags.length > 10) this.lateFlags.shift();
    const lateCount = this.lateFlags.filter(Boolean).length;
    if (lateCount >= 5) {
      if (this.slowed) {
        this.slowStrikes++;
      } else {
        this.slowed = true;
        this.slowStrikes = 1;
      }
      this.lateFlags = [];
      if (this.slowStrikes >= 2) this.fadeOut();
    } else if (lateCount === 0 && this.lateFlags.length === 10) {
      this.slowed = false;
    }
    this.stallRun = drawMs > 50 ? this.stallRun + 1 : 0;
    if (this.stallRun >= 3) this.fadeOut();
  }

  private fadeOut() {
    this.lateFlags = [];
    this.stallRun = 0;
    this.slowStrikes = 0;
    const ms = this.fadeMs;
    this.fadeMs = Math.min(480_000, this.fadeMs * 2);
    this.o.onFade(ms);
  }

  /** For tests and the gallery: pretend frames were late. */
  injectLate(gl: WebGL2RenderingContext, count: number) {
    for (let i = 0; i < count; i++) this.observe(gl, 30);
  }
}
