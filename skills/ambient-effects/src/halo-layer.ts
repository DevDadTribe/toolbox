// The halo field engine: a blue-noise scatter of small marks (dashes, dots, needles, shards) that
// stay tiny and nearly invisible until a soft halo passes over them. The halo eases after the
// mouse, wanders on its own when the mouse is away, breathes in and out, pushes the marks it
// crosses outward, and turns them to face away from (or around) its centre. Colour comes from a
// slow three-stop gradient laid over the page. Clicks send a ring (every third: a heart) outward.
// Same rules as every effect in this kit: power, sleep, reduced motion, forced colours, fallback.
import { decorationForbidden, prefersStill } from './core/a11y';
import { acquireGL, awaitPrograms, startProgram } from './core/gl';
import { Hand, TAP_LIFE, TAP_MAX } from './core/input';
import { Power } from './core/power';
import { isDarkTheme, parseCssColor, readInk, watchTheme, type RGB, type ThemeMode } from './core/theme';
import { HALO_FS, HALO_VS } from './core/halo-shaders';
import type { AmbientHandle, AmbientStats, AmbientStatus, CalmZone } from './types';

export type HaloShape = 'dash' | 'dot' | 'needle' | 'shard' | 'ring' | 'plus' | 'star' | 'heart' | 'chevron' | 'hex' | 'mixed';
export type HaloTurn = 'radial' | 'orbit' | 'flow' | 'heading' | 'inward' | 'dipole' | 'spin' | 'along';
/** The outline the light follows. */
export type HaloOutline = 'ring' | 'heart' | 'star' | 'square' | 'line' | 'cross' | 'wave';
/** How the halos move: follow the mouse, a comet trail, orbiters, four mirrors, the scroll, or a fixed anchor (for dipole). */
export type HaloMode = 'follow' | 'trail' | 'orbit' | 'mirror' | 'scroll' | 'anchor';
export type HaloLayout = 'scatter' | 'grid' | 'hex' | 'spiral';
export type HaloColorMode = 'noise' | 'angle' | 'distance' | 'cycle' | 'seed' | 'across' | 'strand' | 'fade';

/** The 'wave' outline: a ribbon of light across the whole pane that bends toward the mouse. */
export interface HaloWave {
  /** Height of the swell, share of the pane height (0.1). */
  amp?: number;
  /** Crests across the width (1.2). */
  cycles?: number;
  /** How fast the crests travel left to right, radians per second (0.35). */
  speed?: number;
  /** One to five ribbons (1). */
  strands?: number;
  /** Space between ribbons, share of the height (0.06). 0 with two or more strands makes a braid. */
  gap?: number;
  /** How far the wave bends to the mouse, 0..1 (0.6). */
  bend?: number;
  /** Width of the bend, share of the pane width (0.22). */
  spread?: number;
  /** Light on the far parts of the wave, 0..1 (0.3). */
  floor?: number;
  /** Where the wave rests, share of the height (0.5). */
  base?: number;
  /** Rise from left to right, share of the height; negative climbs to the right (0). */
  tilt?: number;
  /** Second, faster wave mixed in, 0..1 (0.35). */
  harmonic?: number;
  /** How much the swell breathes, 0..1 (0.25). */
  breathe?: number;
}

/** Three CSS colours per theme; 'ink' anywhere means the host's text colour. */
export interface HaloPalette { dark: [string, string, string]; light: [string, string, string]; mid?: number }

export interface HaloOptions {
  host: HTMLElement;
  palette?: HaloPalette;
  shape?: HaloShape;
  turn?: HaloTurn;
  /** Degrees, for turn 'heading' (0 = right, 90 = down). */
  heading?: number;
  /** Average gap between marks, CSS px. */
  spacing?: number;
  /** Mark length at full light, CSS px. */
  size?: number;
  /** Mark width as a share of its length. */
  aspect?: number;
  /** Halo radius as a share of the pane's shorter side. */
  radius?: number;
  /** How much the radius breathes, share of itself. */
  breathe?: number;
  /** Soft band and sharp band widths, CSS px. */
  band?: number;
  edge?: number;
  /** How far the sharp band pushes marks outward, CSS px. */
  push?: number;
  /** Light inside the halo, 0..1. */
  inner?: number;
  /** Light from slow patches anywhere, 0..1. */
  patch?: number;
  /** Idle drift, CSS px. */
  drift?: number;
  /** Radians of noisy turn on each mark. */
  wobble?: number;
  /** Extra turn per second, radians. */
  spin?: number;
  /** One halo, or two that wander apart (the mouse leads the first). */
  halos?: 1 | 2;
  /** The outline of the light: a ring, heart, star, square, scan line or crosshair. */
  outline?: HaloOutline;
  /** Settings for outline 'wave'. */
  wave?: HaloWave;
  /** 0 eases straight to the mouse; 0.2..0.6 swings past it and settles, like a pendulum. */
  spring?: number;
  mode?: HaloMode;
  /** Halos in a trail or orbit (2..6). */
  count?: number;
  /** Orbit radius as a share of the halo radius, and turns per second. */
  orbitSize?: number;
  orbitSpeed?: number;
  layout?: HaloLayout;
  /** Pull toward the halo centre, CSS px (a black hole), and swirl round it, CSS px. */
  pull?: number;
  swirl?: number;
  /** Light everywhere, 0..1, so every mark shows a little. */
  rest?: number;
  /** Per-mark blinking 0..1. */
  twinkle?: number;
  /** Constant drift, CSS px per second: [0, 30] falls like snow, [0, -25] rises like bubbles. */
  fall?: [number, number];
  /** Soft glow round each mark, 0..1. */
  glow?: number;
  colorMode?: HaloColorMode;
  /** Palette or wheel turns per second for 'angle' and 'cycle'. */
  hueSpeed?: number;
  /** Full colour wheel instead of the three-stop palette. */
  rainbow?: boolean;
  /** Two to six flat colours per theme; each mark takes one, never a blend.
   *  colorMode 'seed' = every mark its own colour, 'noise' = drifting patches, 'angle' = round the halo. */
  swatches?: { dark: string[]; light: string[] };
  /** Rings that fire by themselves: every N seconds, from the halo or a random spot. */
  pulse?: { everyS: number; at?: 'halo' | 'random'; force?: number } | null;
  /** Click ring speed (CSS px per second) and how hard it pushes. */
  tapSpeed?: number;
  tapPush?: number;
  /** How fast the halo catches the mouse, per second. */
  follow?: number;
  /** Where the halo rests, as shares of the pane. */
  home?: [number, number];
  /** How far it wanders when the mouse is away, share of the shorter side. */
  wander?: number;
  /** Colour patch size; bigger = broader bands of colour. */
  colorScale?: number;
  /** Base strength 0..0.3; the canvas shows at 3x this, capped at 0.9. */
  strength?: number;
  calm?: CalmZone | null;
  seed?: number;
  theme?: ThemeMode;
  idleSleepS?: number;
  pauseOnBlur?: boolean;
  heartEvery?: number;
  zIndex?: number;
  onStatus?: (status: AmbientStatus) => void;
}

const SHAPES: Record<HaloShape, number> = { dash: 0, dot: 1, needle: 2, shard: 3, ring: 4, plus: 5, star: 6, heart: 7, chevron: 8, hex: 9, mixed: 10 };
const TURNS: Record<HaloTurn, number> = { radial: 0, orbit: 1, flow: 2, heading: 3, inward: 4, dipole: 5, spin: 6, along: 7 };
const OUTLINES: Record<HaloOutline, number> = { ring: 0, heart: 1, star: 2, square: 3, line: 4, cross: 5, wave: 6 };
const COLOR_MODES: Record<HaloColorMode, number> = { noise: 0, angle: 1, distance: 2, cycle: 3, seed: 4, across: 5, strand: 6, fade: 7 };
const DEFAULT_PALETTE: HaloPalette = { dark: ['#8ea6ff', '#4f7dff', '#b38cff'], light: ['#2f5bea', '#f04e64', '#f5b301'], mid: 0.55 };

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Blue-noise points (Bridson's dart throwing on a grid) over w x h; 4 floats each: x, y, seed, seed. */
export function scatter(w: number, h: number, gap: number, rnd: () => number, cap = 12000): Float32Array {
  const cell = gap / Math.SQRT2;
  const gw = Math.ceil(w / cell), gh = Math.ceil(h / cell);
  const grid = new Int32Array(gw * gh).fill(-1);
  const pts: number[] = [];
  const active: number[] = [];
  const put = (x: number, y: number) => {
    const i = pts.length / 2;
    pts.push(x, y);
    active.push(i);
    grid[Math.floor(y / cell) * gw + Math.floor(x / cell)] = i;
  };
  put(rnd() * w, rnd() * h);
  const g2 = gap * gap;
  while (active.length && pts.length / 2 < cap) {
    const k = Math.floor(rnd() * active.length);
    const pi = active[k];
    const px = pts[pi * 2], py = pts[pi * 2 + 1];
    let placed = false;
    for (let tries = 0; tries < 18; tries++) {
      const a = rnd() * Math.PI * 2, r = gap * (1 + rnd());
      const x = px + Math.cos(a) * r, y = py + Math.sin(a) * r;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
      let ok = true;
      for (let yy = Math.max(0, cy - 2); ok && yy <= Math.min(gh - 1, cy + 2); yy++) {
        for (let xx = Math.max(0, cx - 2); xx <= Math.min(gw - 1, cx + 2); xx++) {
          const j = grid[yy * gw + xx];
          if (j < 0) continue;
          const dx = pts[j * 2] - x, dy = pts[j * 2 + 1] - y;
          if (dx * dx + dy * dy < g2) { ok = false; break; }
        }
      }
      if (ok) { put(x, y); placed = true; break; }
    }
    if (!placed) { active[k] = active[active.length - 1]; active.pop(); }
  }
  const n = pts.length / 2;
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) out.set([pts[i * 2], pts[i * 2 + 1], rnd(), rnd()], i * 4);
  return out;
}

/** Regular layouts: a square grid, a honeycomb, or a sunflower spiral from the centre. */
export function arrange(w: number, h: number, gap: number, layout: HaloLayout, rnd: () => number, cap = 12000): Float32Array {
  if (layout === 'scatter') return scatter(w, h, gap, rnd, cap);
  const pts: number[] = [];
  if (layout === 'spiral') {
    const cx = w / 2, cy = h / 2, R = Math.hypot(w, h) / 2 + gap;
    const n = Math.min(cap, Math.ceil((Math.PI * R * R) / (gap * gap * 0.86)));
    for (let i = 0; i < n; i++) {
      const r = gap * 0.55 * Math.sqrt(i), a = i * 2.39996323;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (x > -gap && y > -gap && x < w + gap && y < h + gap) pts.push(x, y);
    }
  } else {
    const dy = layout === 'hex' ? gap * 0.866 : gap;
    for (let row = 0, y = gap / 2; y < h + gap / 2 && pts.length / 2 < cap; row++, y += dy) {
      const shift = layout === 'hex' && row % 2 ? gap / 2 : 0;
      for (let x = gap / 2 + shift; x < w + gap / 2; x += gap) pts.push(x, y);
    }
  }
  const n = Math.min(cap, pts.length / 2);
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) out.set([pts[i * 2], pts[i * 2 + 1], rnd(), rnd()], i * 4);
  return out;
}

class NoopHandle implements AmbientHandle {
  constructor(public status: AmbientStatus) {}
  destroy() {} wake() {} redraw() {} advance() {} seek() {} tap() {} setCalm() {}
  stats(): AmbientStats { return { status: this.status, cols: 0, rows: 0, frames: 0, avgDrawMs: 0, avgGpuMs: -1, cadenceMs: 0, windTime: 0, taps: 0, wakes: 0 }; }
}

export function mountHaloLayer(opts: HaloOptions): AmbientHandle {
  try {
    if (decorationForbidden()) return new NoopHandle('forced-colors');
    return new HaloLayer(opts);
  } catch {
    return new NoopHandle('mount-error');
  }
}

class HaloLayer implements AmbientHandle {
  status: AmbientStatus = 'mounting';
  private wrap: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private gl!: WebGL2RenderingContext;
  private prog: WebGLProgram | null = null;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private vao: WebGLVertexArrayObject | null = null;
  private buf: WebGLBuffer | null = null;
  private count = 0;
  private still: boolean;
  private seed: number;
  private rnd: () => number;
  private lattice: Float32Array;
  private hand: Hand | null = null;
  private power: Power;
  private cssW = 0;
  private cssH = 0;
  private colors: [RGB, RGB, RGB] = [[0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.5, 0.5]];
  private swatchBuf = new Float32Array(18);
  private swatchN = 0;
  private haloBuf = new Float32Array(24);
  private halo = Array.from({ length: 6 }, () => ({ x: NaN, y: NaN }));
  private swing = { vx: 0, vy: 0 };
  private nextPulse = 0;
  private pointer: { x: number; y: number; at: number } | null = null;
  private tapBuf = new Float32Array(TAP_MAX * 4);
  private wakeA = new Float32Array(48 * 4);
  private wakeB = new Float32Array(48 * 3);
  private timer = 0;
  private lastNow = -1;
  private lastFrameAt = -Infinity;
  private cadenceMs = 40;
  private userTapUntil = -1;
  private destroyed = false;
  private paused = false;
  private manual = false;
  private faded = false;
  private ready = false;
  private frames = 0;
  private drawMs: number[] = [];
  private resizeTimer = 0;
  private cleanups: Array<() => void> = [];

  constructor(private o: HaloOptions) {
    this.still = prefersStill();
    this.seed = (o.seed ?? crypto.getRandomValues(new Uint32Array(1))[0]) >>> 0;
    this.rnd = mulberry(this.seed ^ 0x68616c6f);
    this.lattice = Float32Array.from({ length: 256 }, () => this.rnd() * 2 - 1);
    const host = o.host;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    this.wrap = document.createElement('div');
    this.wrap.className = 'ambient-layer';
    this.wrap.setAttribute('aria-hidden', 'true');
    Object.assign(this.wrap.style, {
      position: 'absolute', inset: '0', pointerEvents: 'none', overflow: 'hidden', contain: 'strict',
      zIndex: String(o.zIndex ?? 0), opacity: '0', transition: 'opacity 500ms ease',
    } as CSSStyleDeclaration);
    this.canvas = document.createElement('canvas');
    Object.assign(this.canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' } as CSSStyleDeclaration);
    this.wrap.appendChild(this.canvas);
    host.insertBefore(this.wrap, host.firstChild);
    this.power = new Power(
      { idleSleepS: o.idleSleepS ?? 180, calmEaseS: 8, resumeEaseS: 3, revealS: 2.5, pauseOnBlur: o.pauseOnBlur ?? false, onFade: (ms) => this.fadeFor(ms) },
      performance.now() / 1000,
    );
    const got = acquireGL(this.canvas);
    if (typeof got === 'string') { this.refuse(got); return; }
    this.gl = got.gl;
    const gl = this.gl;
    const job = startProgram(gl, HALO_VS, HALO_FS);
    if (!job) { this.refuse('shader-link-failed'); return; }
    const onLost = (e: Event) => { e.preventDefault(); this.wrap.style.opacity = '0'; this.destroy(); };
    this.canvas.addEventListener('webglcontextlost', onLost);
    this.cleanups.push(() => this.canvas.removeEventListener('webglcontextlost', onLost));
    awaitPrograms(gl, [job], got.parallel, 20_000, (m) => console.warn('[ambient] halo shader', m)).then((r) => {
      if (this.destroyed) return;
      if (r !== true) { this.refuse(r); return; }
      this.prog = job.program;
      for (const n of ['uCanvas','uT','uHalo','uHaloCount','uHaloShape','uBand','uEdge','uPush','uPull','uSwirl','uInner','uPatch','uRest','uDrift','uTwinkle','uSize','uAspect','uTurn','uHeading','uWobble','uSpin','uGlow','uShape','uFall','uCalm','uReveal','uTapCount','uTap','uTapSpeed','uTapPush','uColorMode','uColorScale','uHueSpeed','uC0','uC1','uC2','uMid','uAlpha','uRainbow','uSw','uSwN','uSwWheel','uWave','uWaveB','uWaveC'])
        this.u[n] = gl.getUniformLocation(this.prog, n);
      this.vao = gl.createVertexArray();
      this.buf = gl.createBuffer();
      gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
      gl.vertexAttribDivisor(0, 1);
      gl.bindVertexArray(null);
      this.ready = true;
      this.readTheme();
      this.rebuild();
      this.wire();
      if (this.still) {
        this.status = 'still';
        this.power.reveal = 1;
        this.drawFrame(performance.now() / 1000, 0, true);
      } else {
        this.status = 'running';
        this.schedule();
      }
      this.wrap.style.opacity = this.opacityCss();
      this.o.onStatus?.(this.status);
    });
  }

  // ---- public ----
  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.status = 'destroyed';
    clearTimeout(this.timer);
    clearTimeout(this.resizeTimer);
    this.hand?.destroy();
    for (const c of this.cleanups) c();
    this.cleanups = [];
    try {
      const gl = this.gl;
      if (gl) {
        gl.deleteBuffer(this.buf); gl.deleteVertexArray(this.vao); gl.deleteProgram(this.prog);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    } catch { /* already lost */ }
    this.wrap.remove();
    this.o.onStatus?.(this.status);
  }
  wake() { this.onWake(); }
  redraw() { if (this.ready) this.drawFrame(performance.now() / 1000, 0, true); }
  advance(seconds: number) {
    if (!this.ready) return;
    this.power.reveal = 1;
    this.power.wind += Math.max(0, seconds);
    this.drawFrame(performance.now() / 1000, 0, true);
  }
  seek(seconds: number) {
    if (!this.ready) return;
    this.manual = true;
    clearTimeout(this.timer);
    this.power.reveal = 1;
    this.power.wind = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
    this.drawFrame(performance.now() / 1000, 0, true);
  }
  tap(x: number, y: number, force = 1) {
    if (!this.hand) return;
    this.hand.tap(x, y, force, performance.now() / 1000);
    this.onWake();
  }
  setCalm(zone: CalmZone | null) {
    this.o.calm = zone;
    if (this.still || this.power.asleep) this.redraw();
  }
  stats(): AmbientStats {
    const n = this.drawMs.length;
    return {
      status: this.status, cols: this.count, rows: 1, frames: this.frames,
      avgDrawMs: n ? this.drawMs.reduce((a, b) => a + b, 0) / n : 0, avgGpuMs: -1,
      cadenceMs: this.cadenceMs, windTime: this.power.wind, taps: this.hand?.taps.length ?? 0, wakes: 0,
    };
  }

  // ---- setup ----
  private refuse(why: AmbientStatus) {
    this.status = why;
    this.o.onStatus?.(why);
    this.destroyed = true;
    this.wrap.remove();
  }
  private opacityCss() { return String(Math.min(0.9, (this.o.strength ?? 0.3) * 3)); }

  private readTheme() {
    const dark = isDarkTheme(this.o.theme ?? 'auto');
    const p = this.o.palette ?? DEFAULT_PALETTE;
    const set = dark ? p.dark : p.light;
    const ink = readInk(this.o.host);
    this.colors = set.map((c) => (c === 'ink' ? ink : parseCssColor(c))) as [RGB, RGB, RGB];
    const sw = this.o.swatches ? (dark ? this.o.swatches.dark : this.o.swatches.light).slice(0, 6) : [];
    this.swatchN = sw.length;
    sw.forEach((c, i) => this.swatchBuf.set(c === 'ink' ? ink : parseCssColor(c), i * 3));
  }

  private wire() {
    const host = this.o.host;
    if (!this.still) {
      this.hand = new Hand({ clickTarget: host, rect: () => this.canvas.getBoundingClientRect(), onWake: () => this.onWake(), heartEvery: this.o.heartEvery ?? 3 });
      const onDown = () => { this.userTapUntil = performance.now() / 1000 + TAP_LIFE; };
      host.addEventListener('pointerdown', onDown, { passive: true });
      this.cleanups.push(() => host.removeEventListener('pointerdown', onDown));
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        const r = this.canvas.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        if (x < 0 || y < 0 || x > r.width || y > r.height) { this.pointer = null; return; }
        this.pointer = { x, y, at: performance.now() / 1000 };
      };
      const onLeave = () => { this.pointer = null; };
      window.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('pointerleave', onLeave);
      this.cleanups.push(() => window.removeEventListener('pointermove', onMove), () => document.removeEventListener('pointerleave', onLeave));
    }
    const ro = new ResizeObserver(() => { clearTimeout(this.resizeTimer); this.resizeTimer = window.setTimeout(() => this.rebuild(), 150); });
    ro.observe(host);
    this.cleanups.push(() => ro.disconnect());
    this.cleanups.push(watchTheme(() => { this.readTheme(); this.redraw(); }));
    const onVis = () => {
      const hide = document.visibilityState !== 'visible' || ((this.o.pauseOnBlur ?? false) && !document.hasFocus());
      if (hide && !this.paused) { this.paused = true; clearTimeout(this.timer); if (this.status === 'running') { this.status = 'hidden'; this.o.onStatus?.(this.status); } }
      else if (!hide && this.paused) { this.paused = false; this.lastNow = -1; if (this.status === 'hidden') { this.status = 'running'; this.o.onStatus?.(this.status); } this.schedule(); }
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', onVis);
    window.addEventListener('blur', onVis);
    this.cleanups.push(() => { document.removeEventListener('visibilitychange', onVis); window.removeEventListener('focus', onVis); window.removeEventListener('blur', onVis); });
  }

  private rebuild() {
    if (!this.ready || this.destroyed) return;
    const gl = this.gl;
    const W = this.o.host.clientWidth, H = this.o.host.clientHeight;
    if (W < 40 || H < 40) { this.count = 0; return; }
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    this.cssW = W; this.cssH = H;
    this.canvas.width = Math.round(W * dpr); this.canvas.height = Math.round(H * dpr);
    // the same seed always scatters the same points for the same size (captures and video agree)
    const pts = arrange(W, H, Math.max(8, this.o.spacing ?? 20), this.o.layout ?? 'scatter', mulberry(this.seed ^ 0x7363), 12000);
    this.count = pts.length / 4;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
    if (this.still || this.power.asleep || this.manual) this.redraw();
  }

  // ---- the halo's path ----
  private noise1(x: number, off: number): number {
    const i = Math.floor(x), f = x - i;
    const a = this.lattice[(((i + off) % 256) + 256) % 256], b = this.lattice[(((i + 1 + off) % 256) + 256) % 256];
    const u = f * f * (3 - 2 * f);
    return a + (b - a) * u;
  }
  private wanderAt(i: number, t: number): [number, number] {
    const short = Math.min(this.cssW, this.cssH);
    const home = this.o.home ?? [0.5, 0.45];
    const two = (this.o.halos ?? 1) === 2;
    const hx = two ? (i === 0 ? home[0] - 0.2 : home[0] + 0.2) : home[0];
    const hy = two ? (i === 0 ? home[1] - 0.05 : home[1] + 0.08) : home[1];
    const w = (this.o.wander ?? 0.18) * short;
    return [
      hx * this.cssW + (this.noise1(t * 0.33, 17 + i * 71) + 0.5 * this.noise1(t * 0.71, 5 + i * 43)) * w,
      hy * this.cssH + (this.noise1(t * 0.37, 113 + i * 29) + 0.5 * this.noise1(t * 0.83, 59 + i * 11)) * w * 0.7,
    ];
  }

  /** Where every halo is this frame; returns how many. */
  private placeHalos(t: number, dt: number, forced: boolean): number {
    const o = this.o;
    const mode = o.mode ?? 'follow';
    const short = Math.min(this.cssW, this.cssH);
    const home = o.home ?? [0.5, 0.45];
    const k = 1 - Math.exp(-(o.follow ?? 1.6) * Math.min(dt, 0.25) * (1 - this.power.calm));
    const snap = forced || this.manual;
    const br = o.breathe ?? 0.12;
    const radius = (i: number) => (o.radius ?? 0.28) * short * (1 + br * (0.65 * Math.sin(t * 1.05 + i * 2.1) + 0.35 * Math.cos(t * 2.7 + i)));
    const ease = (h: { x: number; y: number }, tx: number, ty: number, kk = k) => {
      if (Number.isNaN(h.x) || snap) { h.x = tx; h.y = ty; } else { h.x += (tx - h.x) * kk; h.y += (ty - h.y) * kk; }
    };
    // the leader: the mouse when it is over the pane, else the wander path
    let [lx, ly] = this.wanderAt(0, t);
    if (this.pointer && !this.manual) {
      lx = this.pointer.x + (lx - this.cssW * home[0]) * 0.25;
      ly = this.pointer.y + (ly - this.cssH * home[1]) * 0.25;
    }
    if (mode === 'scroll') {
      const r = this.o.host.getBoundingClientRect();
      const vh = window.innerHeight || this.cssH;
      ly = Math.min(this.cssH, Math.max(0, vh * 0.5 - r.top));
      lx = this.pointer && !this.manual ? this.pointer.x : this.cssW * home[0] + Math.sin(t * 0.4) * short * 0.08;
    }
    const lead = this.halo[0];
    const spring = Math.min(0.8, Math.max(0, o.spring ?? 0));
    if (spring > 0 && !snap && !Number.isNaN(lead.x) && mode !== 'trail') {
      // a damped spring: the halo swings past the mouse and settles back
      const w = (o.follow ?? 1.6) * 2.2 * (1 - this.power.calm * 0.9), z = 1 - spring;
      let left = Math.min(dt, 0.25);
      while (left > 1e-4) {
        const h = Math.min(left, 1 / 60);
        this.swing.vx += (w * w * (lx - lead.x) - 2 * z * w * this.swing.vx) * h;
        this.swing.vy += (w * w * (ly - lead.y) - 2 * z * w * this.swing.vy) * h;
        lead.x += this.swing.vx * h; lead.y += this.swing.vy * h;
        left -= h;
      }
    } else {
      ease(lead, lx, ly, mode === 'trail' ? 1 - Math.exp(-4 * Math.min(dt, 0.25)) : k);
      this.swing.vx = 0; this.swing.vy = 0;
    }
    const R0 = radius(0);
    this.haloBuf.set([lead.x, lead.y, R0, 1], 0);
    if (mode === 'follow') {
      if ((o.halos ?? 1) === 2) {
        const h = this.halo[1];
        const [tx, ty] = this.wanderAt(1, t);
        ease(h, tx, ty);
        this.haloBuf.set([h.x, h.y, radius(1), 0.85], 4);
        return 2;
      }
      return 1;
    }
    const count = Math.max(2, Math.min(6, o.count ?? (mode === 'mirror' ? 4 : mode === 'orbit' ? 3 : 5)));
    if (mode === 'trail') {
      for (let i = 1; i < count; i++) {
        const h = this.halo[i], prev = this.halo[i - 1];
        ease(h, prev.x, prev.y, 1 - Math.exp(-5 * Math.min(dt, 0.25)));
        this.haloBuf.set([h.x, h.y, R0 * (1 - i * 0.14), 1 - i * 0.15], i * 4);
      }
      return count;
    }
    if (mode === 'orbit') {
      const orbR = R0 * (o.orbitSize ?? 1.6), spd = (o.orbitSpeed ?? 0.12) * Math.PI * 2;
      for (let i = 0; i < count; i++) {
        const a = t * spd + (i / count) * Math.PI * 2;
        this.haloBuf.set([lead.x + Math.cos(a) * orbR, lead.y + Math.sin(a) * orbR, R0 * 0.55, 1], i * 4);
      }
      return count;
    }
    if (mode === 'mirror') {
      const W = this.cssW, H = this.cssH;
      const spots = [[lead.x, lead.y], [W - lead.x, lead.y], [lead.x, H - lead.y], [W - lead.x, H - lead.y]];
      for (let i = 0; i < 4; i++) this.haloBuf.set([spots[i][0], spots[i][1], R0 * 0.7, 1], i * 4);
      return 4;
    }
    if (mode === 'anchor') {
      const h = this.halo[1];
      const [tx, ty] = this.wanderAt(1, t * 0.3);
      ease(h, tx, ty);
      this.haloBuf.set([h.x, h.y, R0, -1], 4);
      return 2;
    }
    return 1; // scroll
  }

  // ---- loop ----
  private onWake() {
    if (this.destroyed || this.still) return;
    const wasAsleep = this.power.asleep;
    this.power.wake(performance.now() / 1000);
    if (wasAsleep && !this.paused && !this.faded) { this.status = 'running'; this.o.onStatus?.(this.status); this.schedule(); }
  }
  private schedule() {
    if (this.destroyed || this.paused || this.faded || this.still || this.manual || !this.ready) return;
    clearTimeout(this.timer);
    const wait = Math.max(0, this.lastFrameAt + this.cadenceMs - performance.now());
    this.timer = window.setTimeout(() => this.tick(performance.now() / 1000), wait);
  }
  private tick(now: number) {
    if (this.destroyed || this.paused || this.faded || this.manual) return;
    const dt = this.lastNow < 0 ? 0 : now - this.lastNow;
    this.lastNow = now;
    this.lastFrameAt = performance.now();
    const pulse = this.o.pulse;
    if (pulse && this.hand && this.power.calm < 1 && now >= this.nextPulse) {
      const h = this.halo[0];
      const atHalo = (pulse.at ?? 'halo') === 'halo' && !Number.isNaN(h.x);
      this.hand.tap(atHalo ? h.x : this.rnd() * this.cssW, atHalo ? h.y : this.rnd() * this.cssH, pulse.force ?? 0.8, now);
      this.nextPulse = now + pulse.everyS * (atHalo ? 1 : 0.6 + 0.8 * this.rnd());
    }
    const t0 = performance.now();
    const alive = this.drawFrame(now, dt, false);
    const took = performance.now() - t0;
    this.drawMs.push(took);
    if (this.drawMs.length > 50) this.drawMs.shift();
    this.power.observe(this.gl, took);
    // a smooth 60-ish cadence only while the hand is moving or a ring is running; 25 fps otherwise
    const steering = !!this.pointer && now - this.pointer.at < 1.5;
    this.cadenceMs = this.power.slowed ? 83 : now < this.userTapUntil ? 10 : steering ? 16 : 40;
    if (this.power.asleep && !alive) { this.status = 'asleep'; this.o.onStatus?.(this.status); return; }
    this.schedule();
  }

  private drawFrame(now: number, dt: number, forced: boolean): boolean {
    const gl = this.gl;
    if (!this.ready || this.count === 0 || gl.isContextLost()) return false;
    let alive = false, taps = 0;
    if (this.hand) {
      const a = this.hand.prune(now);
      alive = a.taps;
      ({ taps } = this.hand.pack(now, this.tapBuf, this.wakeA, this.wakeB));
    }
    if (!forced) this.power.step(now, dt, alive);
    const t = this.power.wind;
    const n = this.placeHalos(t, dt, forced);
    const short = Math.min(this.cssW, this.cssH);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.prog);
    const u = this.u, o = this.o;
    const size = o.size ?? 14;
    gl.uniform2f(u.uCanvas, this.cssW, this.cssH);
    gl.uniform1f(u.uT, t);
    gl.uniform4fv(u.uHalo, this.haloBuf);
    gl.uniform1i(u.uHaloCount, n);
    gl.uniform1i(u.uHaloShape, OUTLINES[o.outline ?? 'ring']);
    const wv = o.wave ?? {};
    gl.uniform4f(u.uWave, (wv.amp ?? 0.1) * this.cssH, wv.cycles ?? 1.2, wv.speed ?? 0.35, wv.strands ?? 1);
    gl.uniform4f(u.uWaveB, (wv.base ?? 0.5) * this.cssH, wv.bend ?? 0.6, Math.max(20, (wv.spread ?? 0.22) * this.cssW), wv.floor ?? 0.3);
    gl.uniform4f(u.uWaveC, (wv.gap ?? 0.06) * this.cssH, (wv.tilt ?? 0) * this.cssH, wv.harmonic ?? 0.35, wv.breathe ?? 0.25);
    gl.uniform1f(u.uPull, o.pull ?? 0);
    gl.uniform1f(u.uSwirl, o.swirl ?? 0);
    gl.uniform1f(u.uRest, o.rest ?? 0);
    gl.uniform1f(u.uTwinkle, o.twinkle ?? 0);
    gl.uniform1f(u.uGlow, o.glow ?? 0);
    gl.uniform2f(u.uFall, (o.fall ?? [0, 0])[0], (o.fall ?? [0, 0])[1]);
    gl.uniform1f(u.uTapSpeed, o.tapSpeed ?? 380);
    gl.uniform1f(u.uTapPush, o.tapPush ?? 1);
    gl.uniform1i(u.uColorMode, COLOR_MODES[o.colorMode ?? 'noise']);
    gl.uniform1f(u.uHueSpeed, o.hueSpeed ?? 0.05);
    gl.uniform1i(u.uRainbow, o.rainbow ? 1 : 0);
    gl.uniform1f(u.uBand, o.band ?? short * 0.16);
    gl.uniform1f(u.uEdge, o.edge ?? short * 0.06);
    gl.uniform1f(u.uPush, o.push ?? 18);
    gl.uniform1f(u.uInner, o.inner ?? 0.3);
    gl.uniform1f(u.uPatch, o.patch ?? 0.55);
    gl.uniform1f(u.uDrift, o.drift ?? 5);
    gl.uniform1f(u.uSize, size);
    gl.uniform1f(u.uAspect, o.aspect ?? 0.27);
    gl.uniform1i(u.uTurn, TURNS[o.turn ?? 'radial']);
    gl.uniform1f(u.uHeading, ((o.heading ?? 0) * Math.PI) / 180);
    gl.uniform1f(u.uWobble, o.wobble ?? 0.5);
    gl.uniform1f(u.uSpin, o.spin ?? 0);
    const c = o.calm === undefined ? null : o.calm;
    if (c) gl.uniform4f(u.uCalm, c.x * this.cssW, c.y * this.cssH, c.rx, c.ry); else gl.uniform4f(u.uCalm, 0, 0, 0, 0);
    gl.uniform1f(u.uReveal, this.power.reveal);
    gl.uniform1i(u.uTapCount, taps);
    if (taps) gl.uniform4fv(u.uTap, this.tapBuf, 0, taps * 4);
    gl.uniform1f(u.uColorScale, o.colorScale ?? 1);
    gl.uniform1i(u.uShape, SHAPES[o.shape ?? 'dash']);
    gl.uniform3fv(u.uC0, this.colors[0]);
    gl.uniform3fv(u.uC1, this.colors[1]);
    gl.uniform3fv(u.uC2, this.colors[2]);
    gl.uniform1f(u.uMid, (o.palette ?? DEFAULT_PALETTE).mid ?? 0.55);
    gl.uniform1i(u.uSwN, this.swatchN);
    if (this.swatchN) {
      gl.uniform3fv(u.uSw, this.swatchBuf);
      gl.uniform1i(u.uSwWheel, o.colorMode === 'angle' || o.colorMode === 'cycle' ? 1 : 0);
    }
    gl.uniform1f(u.uAlpha, 1);
    gl.bindVertexArray(this.vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.count);
    gl.bindVertexArray(null);
    this.frames++;
    // keep drawing while the halo is still travelling to the mouse
    if (this.pointer) {
      const h = this.halo[0];
      if (Math.hypot(h.x - this.pointer.x, h.y - this.pointer.y) > 3 || Math.hypot(this.swing.vx, this.swing.vy) > 2) alive = true;
    }
    return alive;
  }

  private fadeFor(ms: number) {
    if (this.destroyed) return;
    this.faded = true;
    this.status = 'faded';
    this.o.onStatus?.(this.status);
    this.wrap.style.opacity = '0';
    clearTimeout(this.timer);
    window.setTimeout(() => {
      if (this.destroyed) return;
      this.faded = false;
      this.lastNow = -1;
      this.wrap.style.opacity = this.opacityCss();
      this.status = 'running';
      this.o.onStatus?.(this.status);
      this.schedule();
    }, ms);
  }
}
