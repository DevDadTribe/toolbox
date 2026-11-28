// The glyph engine: a fine grid of tiny monospace characters (or dots, strokes or small shapes)
// behind the page. Nearly every cell is dark. A field decides which cells light: slow wind gusts
// that travel and curl, water rings from clicks and drips, or slow rain down a few columns. The
// mouse leaves a warm trail, a click on empty ground sends a ring, every third click a heart.
// Characters come from an atlas drawn at mount time in the host's own font: no font files.
// Same rules as every effect in this kit: power, sleep, reduced motion, forced colours, refusal.
import { decorationForbidden, prefersStill } from './core/a11y';
import { acquireGL, awaitPrograms, makeTexture, startProgram } from './core/gl';
import { GLYPH_FS, GLYPH_VS } from './core/glyph-shaders';
import { Hand, TAP_LIFE, TAP_MAX, WAKE_MAX } from './core/input';
import { Power } from './core/power';
import { isDarkTheme, parseCssColor, readFontFamily, readInk, watchTheme, type RGB, type ThemeMode } from './core/theme';
import type { AmbientHandle, AmbientStats, AmbientStatus, CalmZone } from './types';

export type GlyphField = 'wind' | 'water' | 'rain';
export type GlyphMark = 'glyph' | 'dot' | 'stroke' | 'shape';
/** One CSS colour, or one per theme. */
export type ThemedColor = string | { dark: string; light: string };

export interface GlyphOptions {
  host: HTMLElement;
  /** What lights the cells: wind gusts, water rings, or falling rain. */
  field?: GlyphField;
  /** What a lit cell draws: a character, a dot, a stroke along the flow, or one of five small shapes. */
  mark?: GlyphMark;
  /** Characters to pick from (repeat one to make it more common). */
  charset?: string;
  /** Cell width, CSS px (6.5). */
  cellCss?: number;
  /** Cell height as a share of its width (2 for characters, 1 for dots, strokes and shapes). */
  cellAspect?: number;
  /** Type size, CSS px (9). */
  fontSizeCss?: number;
  /** Character steps per second for each lit cell (1). */
  flick?: number;
  /** How much of the pane the gusts reach, 0..1 (0.55). */
  fill?: number;
  /** Light on every cell, 0..1 (0): a faint grid at rest. */
  rest?: number;
  /** Wind travel or rain fall speed multiplier (1). */
  speed?: number;
  /** Water: seconds between automatic drips (2.6); 0 for none. */
  drip?: number;
  /** Rain: share of columns that carry a streak (0.22). */
  density?: number;
  /** Rain: streak length, CSS px (160). */
  rainLength?: number;
  /** Click ring speed, CSS px per second (170). */
  tapSpeed?: number;
  /** Base strength 0..0.3; the layer shows at 3x this, capped at 0.9 (0.22). */
  strength?: number;
  /** The quiet patch behind a card; x, y as shares of the host, radii in CSS px. null = none. */
  calm?: CalmZone | null;
  /** Strength inside the calm zone (0.33). */
  calmStrength?: number;
  seed?: number;
  theme?: ThemeMode;
  /** Ink for lit cells (default: the host's text colour). */
  color?: ThemedColor;
  /** Tint for the brightest cells and the click rings (default a soft blue). */
  glow?: ThemedColor;
  idleSleepS?: number;
  pauseOnBlur?: boolean;
  heartEvery?: number;
  zIndex?: number;
  onStatus?: (status: AmbientStatus) => void;
}

const FIELDS: Record<GlyphField, number> = { wind: 0, water: 1, rain: 2 };
const MARKS: Record<GlyphMark, number> = { glyph: 0, dot: 1, stroke: 2, shape: 3 };
export const CHARSETS = {
  mixed: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
  letters: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
  figured: '0101010101010101010101010101aex',
  binary: '01',
  hex: '0123456789ABCDEF',
};
const DEFAULT_CALM: CalmZone = { x: 0.5, y: 0.42, rx: 300, ry: 170 };
const DEFAULT_GLOW = { dark: '#7c9cff', light: '#3d63e6' };
const DRIP_MAX = 8;

export function pickColor(c: ThemedColor | undefined, dark: boolean): string | undefined {
  if (c === undefined) return undefined;
  return typeof c === 'string' ? c : dark ? c.dark : c.light;
}

/** A tiny integer hash so drips land in the same place at the same time for the same seed. */
export function hash01(a: number, b: number, seed: number): number {
  let h = (Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ seed) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export class NoopHandle implements AmbientHandle {
  constructor(public status: AmbientStatus) {}
  destroy() {} wake() {} redraw() {} advance() {} seek() {} tap() {} setCalm() {}
  stats(): AmbientStats { return { status: this.status, cols: 0, rows: 0, frames: 0, avgDrawMs: 0, avgGpuMs: -1, cadenceMs: 0, windTime: 0, taps: 0, wakes: 0 }; }
}

export function mountGlyphLayer(opts: GlyphOptions): AmbientHandle {
  try {
    if (decorationForbidden()) return new NoopHandle('forced-colors');
    return new GlyphLayer(opts);
  } catch {
    return new NoopHandle('mount-error');
  }
}

const UNIFORMS = ['uCanvas','uCell','uCols','uT','uSeed','uField','uMark','uFill','uFlick','uGlyphs','uRest','uSpeed','uRain','uCalm','uCalmK','uReveal','uTapCount','uTap','uTapSpeed','uWakeCount','uWakeA','uWakeB','uAtlas','uInk','uGlow','uAA'];

class GlyphLayer implements AmbientHandle {
  status: AmbientStatus = 'mounting';
  private wrap: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private gl!: WebGL2RenderingContext;
  private prog: WebGLProgram | null = null;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private vao: WebGLVertexArrayObject | null = null;
  private atlas: WebGLTexture | null = null;
  private glyphCount = 1;
  private cols = 0;
  private rows = 0;
  private cellW = 6.5;
  private cellH = 13;
  private dpr = 1;
  private cssW = 0;
  private cssH = 0;
  private still: boolean;
  private seed: number;
  private hand: Hand | null = null;
  private power: Power;
  private ink: RGB = [0.5, 0.5, 0.5];
  private glow: RGB = [0.4, 0.5, 1];
  private tapBuf = new Float32Array(14 * 4);
  private wakeA = new Float32Array(WAKE_MAX * 4);
  private wakeB = new Float32Array(WAKE_MAX * 3);
  private pointerAt = -Infinity;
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

  constructor(private o: GlyphOptions) {
    this.still = prefersStill();
    this.seed = (o.seed ?? crypto.getRandomValues(new Uint32Array(1))[0]) >>> 0;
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
      { idleSleepS: o.idleSleepS ?? 180, calmEaseS: 8, resumeEaseS: 3, revealS: 3, pauseOnBlur: o.pauseOnBlur ?? false, onFade: (ms) => this.fadeFor(ms) },
      performance.now() / 1000,
    );
    const got = acquireGL(this.canvas);
    if (typeof got === 'string') { this.refuse(got); return; }
    this.gl = got.gl;
    const gl = this.gl;
    const job = startProgram(gl, GLYPH_VS, GLYPH_FS);
    if (!job) { this.refuse('shader-link-failed'); return; }
    const onLost = (e: Event) => { e.preventDefault(); this.wrap.style.opacity = '0'; this.destroy(); };
    this.canvas.addEventListener('webglcontextlost', onLost);
    this.cleanups.push(() => this.canvas.removeEventListener('webglcontextlost', onLost));
    awaitPrograms(gl, [job], got.parallel, 20_000, (m) => console.warn('[ambient] glyph shader', m)).then((r) => {
      if (this.destroyed) return;
      if (r !== true) { this.refuse(r); return; }
      this.prog = job.program;
      for (const n of UNIFORMS) this.u[n] = gl.getUniformLocation(this.prog, n);
      this.vao = gl.createVertexArray(); // no attributes: the cell comes from gl_InstanceID
      this.atlas = makeTexture(gl, gl.LINEAR);
      this.ready = true;
      this.readTheme();
      this.rebuild();
      if (this.cols === 0) { this.refuse('grid-too-small'); return; }
      this.wire();
      if (this.still) {
        this.status = 'still';
        this.power.reveal = 1;
        this.power.wind = 12 + (this.seed % 97);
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
        gl.deleteTexture(this.atlas); gl.deleteVertexArray(this.vao); gl.deleteProgram(this.prog);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    } catch { /* already lost */ }
    this.wrap.remove();
    this.o.onStatus?.(this.status);
  }
  wake() { this.onWake(); }
  redraw() { if (this.ready && !this.destroyed) this.drawFrame(performance.now() / 1000, 0, true); }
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
    this.userTapUntil = performance.now() / 1000 + TAP_LIFE;
    this.onWake();
  }
  setCalm(zone: CalmZone | null) {
    this.o.calm = zone;
    if (this.still || this.power.asleep || this.manual) this.redraw();
  }
  stats(): AmbientStats {
    const n = this.drawMs.length;
    return {
      status: this.status, cols: this.cols, rows: this.rows, frames: this.frames,
      avgDrawMs: n ? this.drawMs.reduce((a, b) => a + b, 0) / n : 0, avgGpuMs: -1,
      cadenceMs: this.cadenceMs, windTime: this.power.wind, taps: this.hand?.taps.length ?? 0, wakes: this.hand?.wakes.length ?? 0,
    };
  }

  // ---- setup ----
  private refuse(why: AmbientStatus) {
    this.status = why;
    this.destroyed = true;
    clearTimeout(this.timer);
    for (const c of this.cleanups) c();
    this.cleanups = [];
    this.wrap.remove();
    this.o.onStatus?.(why);
  }
  private opacityCss() { return String(Math.min(0.9, Math.min(0.3, this.o.strength ?? 0.22) * 3)); }
  private mark(): GlyphMark { return this.o.mark ?? 'glyph'; }

  private readTheme() {
    const dark = isDarkTheme(this.o.theme ?? 'auto');
    this.ink = readInk(this.o.host, pickColor(this.o.color, dark));
    this.glow = parseCssColor(pickColor(this.o.glow, dark) ?? (dark ? DEFAULT_GLOW.dark : DEFAULT_GLOW.light));
  }

  /** Draws every character of the charset, white, in the host's font, one per cell, in a single row. */
  private buildAtlas() {
    const gl = this.gl;
    const chars = Array.from(this.mark() === 'glyph' ? this.o.charset || CHARSETS.mixed : ' ');
    this.glyphCount = chars.length;
    const cw = Math.max(2, Math.round(this.cellW * this.dpr));
    const ch = Math.max(2, Math.round(this.cellH * this.dpr));
    const cv = document.createElement('canvas');
    cv.width = cw * chars.length;
    cv.height = ch;
    const g = cv.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, cv.width, cv.height);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `${(this.o.fontSizeCss ?? 9) * this.dpr}px ${readFontFamily(this.o.host)}`;
    chars.forEach((c, i) => g.fillText(c, i * cw + cw / 2, ch / 2 + 0.5 * this.dpr));
    gl.bindTexture(gl.TEXTURE_2D, this.atlas);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  }

  private wire() {
    const host = this.o.host;
    if (!this.still) {
      this.hand = new Hand({ clickTarget: host, rect: () => this.canvas.getBoundingClientRect(), onWake: () => this.onWake(), heartEvery: this.o.heartEvery ?? 3 });
      const onDown = () => { this.userTapUntil = performance.now() / 1000 + TAP_LIFE; };
      host.addEventListener('pointerdown', onDown, { passive: true });
      const onMove = (e: PointerEvent) => { if (e.pointerType === 'mouse') this.pointerAt = performance.now() / 1000; };
      window.addEventListener('pointermove', onMove, { passive: true });
      this.cleanups.push(() => host.removeEventListener('pointerdown', onDown), () => window.removeEventListener('pointermove', onMove));
    }
    const ro = new ResizeObserver(() => { clearTimeout(this.resizeTimer); this.resizeTimer = window.setTimeout(() => this.rebuild(), 150); });
    ro.observe(host);
    this.cleanups.push(() => ro.disconnect());
    this.cleanups.push(watchTheme(() => { this.readTheme(); this.buildAtlas(); this.redraw(); }));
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
    const W = this.o.host.clientWidth, H = this.o.host.clientHeight;
    if (W < 40 || H < 40) { this.cols = 0; this.rows = 0; return; }
    this.dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    this.cssW = W; this.cssH = H;
    this.canvas.width = Math.round(W * this.dpr); this.canvas.height = Math.round(H * this.dpr);
    const glyph = this.mark() === 'glyph';
    let cw = Math.max(3, this.o.cellCss ?? (glyph ? 6.5 : 10));
    const aspect = this.o.cellAspect ?? (glyph ? 2 : 1);
    // keep the grid under 90k cells on very large panes
    while ((W / cw) * (H / (cw * aspect)) > 90_000) cw *= 1.15;
    this.cellW = cw; this.cellH = cw * aspect;
    this.cols = Math.ceil(W / this.cellW);
    this.rows = Math.ceil(H / this.cellH);
    this.buildAtlas();
    if (this.still || this.power.asleep || this.manual) this.redraw();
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
    const t0 = performance.now();
    const alive = this.drawFrame(now, dt, false);
    const took = performance.now() - t0;
    this.drawMs.push(took);
    if (this.drawMs.length > 50) this.drawMs.shift();
    this.power.observe(this.gl, took);
    const steering = now - this.pointerAt < 1.5;
    this.cadenceMs = this.power.slowed ? 83 : now < this.userTapUntil ? 16 : steering ? 20 : 40;
    if (this.power.asleep && !alive) { this.status = 'asleep'; this.o.onStatus?.(this.status); return; }
    this.schedule();
  }

  /** Water drips are a pure function of the wind clock, so a seek always shows the same rings. */
  private packDrips(t: number, start: number): number {
    const every = this.o.drip ?? 2.6;
    if ((this.o.field ?? 'wind') !== 'water' || every <= 0) return start;
    let n = start;
    const life = 3.4;
    for (let k = Math.floor((t - life) / every) - 1; k <= Math.floor(t / every) && n < TAP_MAX + DRIP_MAX; k++) {
      if (k < 0) continue;
      const tk = k * every + hash01(k, 1, this.seed) * every * 0.4;
      const age = t - tk;
      if (age < 0 || age >= life) continue;
      const x = (0.06 + 0.88 * hash01(k, 2, this.seed)) * this.cssW;
      const y = (0.06 + 0.88 * hash01(k, 3, this.seed)) * this.cssH;
      this.tapBuf.set([x, y, age, 0.55 + 0.25 * hash01(k, 4, this.seed)], n * 4);
      n++;
    }
    return n;
  }

  private drawFrame(now: number, dt: number, forced: boolean): boolean {
    const gl = this.gl;
    if (!this.ready || this.cols === 0 || gl.isContextLost()) return false;
    let alive = false, taps = 0, wakes = 0;
    if (this.hand && !this.manual) {
      const a = this.hand.prune(now);
      alive = a.taps || a.wakes;
      ({ taps, wakes } = this.hand.pack(now, this.tapBuf, this.wakeA, this.wakeB));
    }
    if (!forced) this.power.step(now, dt, alive);
    const t = this.power.wind;
    taps = this.packDrips(t, taps);
    const o = this.o;
    const mark = this.mark();
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.prog);
    const u = this.u;
    gl.uniform2f(u.uCanvas, this.cssW, this.cssH);
    gl.uniform2f(u.uCell, this.cellW, this.cellH);
    gl.uniform1i(u.uCols, this.cols);
    gl.uniform1f(u.uT, t);
    gl.uniform1ui(u.uSeed, this.seed);
    gl.uniform1i(u.uField, FIELDS[o.field ?? 'wind']);
    gl.uniform1i(u.uMark, MARKS[mark]);
    gl.uniform1f(u.uFill, o.fill ?? 0.55);
    gl.uniform1f(u.uFlick, o.flick ?? 1);
    gl.uniform1f(u.uGlyphs, this.glyphCount);
    gl.uniform1f(u.uRest, o.rest ?? 0);
    gl.uniform1f(u.uSpeed, o.speed ?? 1);
    gl.uniform4f(u.uRain, o.density ?? 0.22, 16, 46, o.rainLength ?? 160);
    const c = o.calm === undefined ? DEFAULT_CALM : o.calm;
    if (c) gl.uniform4f(u.uCalm, c.x * this.cssW, c.y * this.cssH, Math.max(1, c.rx), Math.max(1, c.ry)); else gl.uniform4f(u.uCalm, 0, 0, 0, 0);
    gl.uniform1f(u.uCalmK, o.calmStrength ?? 0.33);
    gl.uniform1f(u.uReveal, this.power.reveal);
    gl.uniform1i(u.uTapCount, taps);
    if (taps) gl.uniform4fv(u.uTap, this.tapBuf, 0, taps * 4);
    gl.uniform1f(u.uTapSpeed, o.tapSpeed ?? 170);
    gl.uniform1i(u.uWakeCount, wakes);
    if (wakes) { gl.uniform4fv(u.uWakeA, this.wakeA, 0, wakes * 4); gl.uniform3fv(u.uWakeB, this.wakeB, 0, wakes * 3); }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.atlas);
    gl.uniform1i(u.uAtlas, 0);
    gl.uniform3fv(u.uInk, this.ink);
    gl.uniform3fv(u.uGlow, this.glow);
    gl.uniform1f(u.uAA, 2 / Math.max(2, Math.min(this.cellW, this.cellH) * this.dpr));
    gl.bindVertexArray(this.vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.cols * this.rows);
    gl.bindVertexArray(null);
    this.frames++;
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
