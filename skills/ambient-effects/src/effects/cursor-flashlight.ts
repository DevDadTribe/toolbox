// cursor-flashlight: the plain 2D-canvas look, for when WebGL2 is refused (or wanted on purpose).
// A still grid of dim characters; a soft round beam follows the mouse and brightens what is under
// it; a click on empty ground sends one ring (every third, a heart). Draws nothing while idle:
// a frame is drawn only when the mouse moves or a ring runs. Our own description; no vendor code.
import { decorationForbidden, prefersStill } from '../core/a11y';
import { Hand } from '../core/input';
import { isDarkTheme, readFontFamily, type ThemeMode } from '../core/theme';
import { CHARSETS, NoopHandle, hash01, pickColor, type ThemedColor } from '../glyph-layer';
import type { AmbientHandle, AmbientStats, AmbientStatus, CalmZone } from '../types';

export interface FlashlightOptions {
  charset?: string;
  /** Cell width, CSS px (9); height is twice the width. */
  cellCss?: number;
  /** Type size, CSS px (11). */
  fontSizeCss?: number;
  /** Beam radius, CSS px (150). */
  beam?: number;
  /** How bright the resting grid is, 0..1 (0.16). */
  fill?: number;
  /** Base strength 0..0.3; the layer shows at 3x this, capped at 0.9 (0.25). */
  strength?: number;
  seed?: number;
  theme?: ThemeMode;
  color?: ThemedColor;
  glow?: ThemedColor;
  tapSpeed?: number;
  idleSleepS?: number;
  heartEvery?: number;
  zIndex?: number;
  onStatus?: (status: AmbientStatus) => void;
}

export function mountCursorFlashlight(host: HTMLElement, opts: FlashlightOptions = {}): AmbientHandle {
  try {
    if (decorationForbidden()) return new NoopHandle('forced-colors');
    return new Flashlight(host, opts);
  } catch {
    return new NoopHandle('mount-error');
  }
}

const RING_LIFE = 2.6;

function heartPath(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.beginPath();
  g.moveTo(x, y + s * 0.75);
  g.bezierCurveTo(x - s * 1.25, y - s * 0.1, x - s * 0.7, y - s * 0.95, x, y - s * 0.4);
  g.bezierCurveTo(x + s * 0.7, y - s * 0.95, x + s * 1.25, y - s * 0.1, x, y + s * 0.75);
  g.closePath();
}

class Flashlight implements AmbientHandle {
  status: AmbientStatus = 'mounting';
  private wrap: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  private base = document.createElement('canvas');
  private bright = document.createElement('canvas');
  private mask = document.createElement('canvas');
  private still: boolean;
  private seed: number;
  private hand: Hand | null = null;
  private dpr = 1;
  private cssW = 0;
  private cssH = 0;
  private cols = 0;
  private rows = 0;
  private pointer: { x: number; y: number } | null = null;
  private lastInput: number;
  private clock = 0;
  private manual = false;
  private timer = 0;
  private pending = false;
  private destroyed = false;
  private paused = false;
  private frames = 0;
  private drawMs: number[] = [];
  private resizeTimer = 0;
  private cleanups: Array<() => void> = [];

  constructor(private host: HTMLElement, private o: FlashlightOptions) {
    this.still = prefersStill();
    this.seed = (o.seed ?? crypto.getRandomValues(new Uint32Array(1))[0]) >>> 0;
    this.lastInput = performance.now() / 1000;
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
    const g = this.canvas.getContext('2d');
    if (!g) throw new Error('no 2d');
    this.g = g;
    host.insertBefore(this.wrap, host.firstChild);
    this.rebuild();
    if (this.cols === 0) {
      this.status = 'grid-too-small';
      this.wrap.remove();
      this.destroyed = true;
      o.onStatus?.(this.status);
      return;
    }
    this.wire();
    this.status = this.still ? 'still' : 'running';
    this.draw();
    this.wrap.style.opacity = String(Math.min(0.9, Math.min(0.3, o.strength ?? 0.25) * 3));
    o.onStatus?.(this.status);
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.status = 'destroyed';
    clearTimeout(this.timer);
    clearTimeout(this.resizeTimer);
    this.hand?.destroy();
    for (const c of this.cleanups) c();
    this.cleanups = [];
    this.wrap.remove();
    this.o.onStatus?.(this.status);
  }
  wake() { this.lastInput = performance.now() / 1000; if (this.status === 'asleep') this.setStatus('running'); this.request(); }
  redraw() { if (!this.destroyed) this.draw(); }
  advance(seconds: number) { this.clock += Math.max(0, seconds); this.draw(true); }
  seek(seconds: number) { this.manual = true; clearTimeout(this.timer); this.clock = Math.max(0, Number.isFinite(seconds) ? seconds : 0); this.draw(true); }
  tap(x: number, y: number, force = 1) {
    if (!this.hand) return;
    this.hand.tap(x, y, force, performance.now() / 1000);
    this.wake();
  }
  setCalm(_zone: CalmZone | null) { /* the beam has no calm zone: it is only where the mouse is */ }
  stats(): AmbientStats {
    const n = this.drawMs.length;
    return {
      status: this.status, cols: this.cols, rows: this.rows, frames: this.frames,
      avgDrawMs: n ? this.drawMs.reduce((a, b) => a + b, 0) / n : 0, avgGpuMs: -1,
      cadenceMs: 16, windTime: this.clock, taps: this.hand?.taps.length ?? 0, wakes: 0,
    };
  }

  private setStatus(s: AmbientStatus) { this.status = s; this.o.onStatus?.(s); }

  private wire() {
    const host = this.host;
    if (!this.still) {
      this.hand = new Hand({ clickTarget: host, rect: () => this.canvas.getBoundingClientRect(), onWake: () => this.wake(), heartEvery: this.o.heartEvery ?? 3 });
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        const r = this.canvas.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        this.pointer = x < 0 || y < 0 || x > r.width || y > r.height ? null : { x, y };
        this.wake();
      };
      const onLeave = () => { this.pointer = null; this.request(); };
      window.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('pointerleave', onLeave);
      this.cleanups.push(() => window.removeEventListener('pointermove', onMove), () => document.removeEventListener('pointerleave', onLeave));
    }
    const ro = new ResizeObserver(() => { clearTimeout(this.resizeTimer); this.resizeTimer = window.setTimeout(() => { this.rebuild(); this.draw(); }, 150); });
    ro.observe(host);
    this.cleanups.push(() => ro.disconnect());
    const stopTheme = (() => {
      const mql = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
      const mo = new MutationObserver(() => { this.paint(); this.draw(); });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode', 'data-theme', 'class', 'style'] });
      const f = () => { this.paint(); this.draw(); };
      mql?.addEventListener('change', f);
      return () => { mo.disconnect(); mql?.removeEventListener('change', f); };
    })();
    this.cleanups.push(stopTheme);
    const onVis = () => {
      const hide = document.visibilityState !== 'visible';
      if (hide && !this.paused) { this.paused = true; clearTimeout(this.timer); this.pending = false; if (this.status === 'running') this.setStatus('hidden'); }
      else if (!hide && this.paused) { this.paused = false; if (this.status === 'hidden') this.setStatus('running'); this.request(); }
    };
    document.addEventListener('visibilitychange', onVis);
    this.cleanups.push(() => document.removeEventListener('visibilitychange', onVis));
  }

  private rebuild() {
    const W = this.host.clientWidth, H = this.host.clientHeight;
    if (W < 40 || H < 40) { this.cols = 0; return; }
    this.dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    this.cssW = W; this.cssH = H;
    for (const c of [this.canvas, this.base, this.bright, this.mask]) { c.width = Math.round(W * this.dpr); c.height = Math.round(H * this.dpr); }
    const cw = Math.max(4, this.o.cellCss ?? 9);
    this.cols = Math.ceil(W / cw);
    this.rows = Math.ceil(H / (cw * 2));
    this.paint();
  }

  /** The two pre-drawn grids: dim (always shown) and bright (shown through the beam and rings). */
  private paint() {
    if (!this.cols) return;
    const dark = isDarkTheme(this.o.theme ?? 'auto');
    const ink = pickColor(this.o.color, dark) ?? (getComputedStyle(this.host).color || '#888');
    const glow = pickColor(this.o.glow, dark) ?? (dark ? '#8aa6ff' : '#3d63e6');
    const chars = Array.from(this.o.charset || CHARSETS.mixed);
    const cw = Math.max(4, this.o.cellCss ?? 9), ch = cw * 2, d = this.dpr;
    const font = `${(this.o.fontSizeCss ?? 11) * d}px ${readFontFamily(this.host)}`;
    const rest = Math.min(1, Math.max(0, this.o.fill ?? 0.16));
    const draw = (cv: HTMLCanvasElement, fill: string, alpha: (i: number) => number) => {
      const g = cv.getContext('2d');
      if (!g) return;
      g.clearRect(0, 0, cv.width, cv.height);
      g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fill;
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const i = r * this.cols + c;
          g.globalAlpha = alpha(i);
          g.fillText(chars[Math.floor(hash01(i, 7, this.seed) * chars.length)], (c + 0.5) * cw * d, (r + 0.5) * ch * d);
        }
      }
      g.globalAlpha = 1;
    };
    draw(this.base, ink, (i) => rest * (0.45 + 0.55 * hash01(i, 9, this.seed)));
    draw(this.bright, ink, () => 1);
    // a blue tint over the bright grid's brightest middle comes from the glow colour
    const b = this.bright.getContext('2d');
    if (b) { b.globalCompositeOperation = 'source-atop'; b.globalAlpha = 0.35; b.fillStyle = glow; b.fillRect(0, 0, this.bright.width, this.bright.height); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; }
  }

  private request() {
    if (this.destroyed || this.paused || this.still || this.manual || this.pending) return;
    this.pending = true;
    this.timer = window.setTimeout(() => { this.pending = false; this.frame(); }, 16);
  }

  private frame() {
    if (this.destroyed || this.paused || this.manual) return;
    const now = performance.now() / 1000;
    if (now - this.lastInput > (this.o.idleSleepS ?? 180)) { this.pointer = null; this.draw(); this.setStatus('asleep'); return; }
    this.draw();
    if (this.liveTaps(now).length) this.request();
  }

  private liveTaps(now: number) {
    if (!this.hand || this.manual) return [];
    this.hand.prune(now);
    return this.hand.taps.filter((tp) => now - tp.t0 < RING_LIFE);
  }

  private draw(forced = false) {
    if (!this.cols || this.destroyed) return;
    const t0 = performance.now();
    const g = this.g, d = this.dpr, now = t0 / 1000;
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.drawImage(this.base, 0, 0);
    let beam = this.pointer && !this.still && !this.manual ? this.pointer : null;
    if (forced && !beam) {
      // captures and video: the beam rests on a slow path that depends only on the clock
      const t = this.clock;
      beam = { x: this.cssW * (0.3 + 0.12 * Math.sin(t * 0.21 + 1)), y: this.cssH * (0.5 + 0.12 * Math.sin(t * 0.17)) };
    }
    const taps = this.liveTaps(now);
    if (beam || taps.length) {
      const m = this.mask.getContext('2d');
      if (!m) return;
      m.globalCompositeOperation = 'source-over';
      m.clearRect(0, 0, this.mask.width, this.mask.height);
      if (beam) {
        const R = (this.o.beam ?? 150) * d;
        const gr = m.createRadialGradient(beam.x * d, beam.y * d, 0, beam.x * d, beam.y * d, R);
        gr.addColorStop(0, 'rgba(0,0,0,0.95)');
        gr.addColorStop(0.45, 'rgba(0,0,0,0.5)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        m.fillStyle = gr;
        m.fillRect(beam.x * d - R, beam.y * d - R, R * 2, R * 2);
      }
      for (const tp of taps) {
        const age = now - tp.t0;
        const fade = Math.pow(1 - age / RING_LIFE, 2) * Math.min(1, age / 0.1);
        m.strokeStyle = `rgba(0,0,0,${(0.9 * fade).toFixed(3)})`;
        m.lineWidth = (14 + age * 10) * d;
        if (tp.force < 0) {
          heartPath(m, tp.x * d, tp.y * d, (34 + 28 * Math.min(1, age / 0.7)) * d);
        } else {
          m.beginPath();
          m.arc(tp.x * d, tp.y * d, Math.max(1, age * (this.o.tapSpeed ?? 220) * d), 0, Math.PI * 2);
        }
        m.stroke();
      }
      m.globalCompositeOperation = 'source-in';
      m.drawImage(this.bright, 0, 0);
      m.globalCompositeOperation = 'source-over';
      g.drawImage(this.mask, 0, 0);
    }
    this.frames++;
    this.drawMs.push(performance.now() - t0);
    if (this.drawMs.length > 50) this.drawMs.shift();
  }
}

