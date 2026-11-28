// The tile plate: a 2D canvas behind a hero. It draws nothing while nothing moves.
// Written by DevTribe Labs. AGPL-3.0-or-later.
import {
  affineFrom3, approach, buildTiling, cameraPosition, edgeNormal, fieldTarget, hash2, inset,
  makeCamera, parseColor, project, rgba, smoothstep, tone, visibleRect, type Camera,
} from './math';
import { getPreset, type Preset } from './presets';
import { createPrinter, type Printer } from './print';

export interface MountOptions {
  /** The heading to print onto the tiles (usually the hero's H1). Ignored when the preset has print off. */
  print?: HTMLElement | null;
  /** 'manual' draws only when step() or pointer() is called: for tests, posters and video capture. */
  clock?: 'auto' | 'manual';
  /** Override the device pixel ratio (it is capped at 2 either way). */
  dpr?: number;
  /** Force the reduced-motion behaviour on or off (default: read the user's setting). */
  reducedMotion?: boolean;
}

export interface PlateInstance {
  readonly preset: Preset;
  /** Resolves once fonts are in and the heading has been printed (or skipped). */
  readonly ready: Promise<void>;
  /** Pointer position in CSS pixels relative to the host. */
  pointer(x: number, y: number): void;
  /** As if the pointer left the host: everything settles flat. */
  leave(): void;
  /** Advance the animation by ms and draw (works in either clock). */
  step(ms: number): void;
  /** Draw one frame now. */
  render(): void;
  /** Remove the canvas, listeners and every style change, and give the heading its colour back. */
  destroy(): void;
}

interface TileState {
  pts: number[];          // world polygon
  rest: number[];         // screen polygon at rest
  restInset: number[];
  lifted: number[];       // screen polygon at the current lift
  sx: number; sy: number; // rest centre on screen
  bbox: number[];         // rest screen bbox
  fill: string;
  rgb: number[];
  rest3: number[];        // three anchor points (rest) for the print and dot pieces
  edgeLight: Int8Array;   // per edge: 1 highlight, -1 shadow, 0 none
  wallFill: (string | null)[]; // per edge: fill when it faces the camera, else null
  l: number; t: number;   // lift 0..1 and its target
  z: number;              // current height in world units
  nbr: Int32Array;        // per edge: the tile on the other side, or -1
  walls: number[][];      // this frame's visible wall quads (screen, 8 numbers each)
  metalRest: CanvasGradient | null;
}

const LIGHT = (() => { const x = -0.45, y = -0.9, n = Math.hypot(x, y); return [x / n, y / n]; })();

function poly(ctx: CanvasRenderingContext2D, p: number[]) {
  ctx.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
  ctx.closePath();
}

function media(q: string): MediaQueryList | null {
  return typeof matchMedia === 'function' ? matchMedia(q) : null;
}

export function mount(host: HTMLElement, preset: string | Preset, opts: MountOptions = {}): PlateInstance {
  const P = typeof preset === 'string' ? getPreset(preset) : preset;
  const manual = opts.clock === 'manual';
  const rmq = media('(prefers-reduced-motion: reduce)');
  const fcq = media('(forced-colors: active)');
  const reduced = opts.reducedMotion ?? !!rmq?.matches;

  // ---- host and canvas ------------------------------------------------------------------
  const hostSaved = { position: host.style.position, isolation: host.style.isolation };
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  host.style.isolation = 'isolate';
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('data-plate', P.name);
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;display:block';
  host.insertBefore(canvas, host.firstChild);
  const ctx = canvas.getContext('2d', { alpha: false }) as CanvasRenderingContext2D;
  const dotLayer = document.createElement('canvas');
  const printLayer = document.createElement('canvas');
  const scratch = document.createElement('canvas');
  const lampLayer = document.createElement('canvas');

  const faceRGB = parseColor(P.face) ?? [30, 30, 36, 1];
  const wallRGB = parseColor(P.wall) ?? [8, 8, 10, 1];
  const hi = P.dark ? `rgba(255,255,255,${0.14 * P.bevel})` : `rgba(255,255,255,${0.75 * P.bevel})`;
  const lo = P.dark ? `rgba(0,0,0,${0.6 * P.bevel})` : `rgba(40,32,24,${0.35 * P.bevel})`;

  let W = 0, H = 0, dpr = 1, size = 0, liftH = 0;
  let cam: Camera = makeCamera(1, 1, P.tilt, P.ratio);
  let tiles: TileState[] = [];
  let printer: Printer | null = null;
  let printBox: number[] | null = null;
  let floorTop = Infinity;
  let px = -1e9, py = -1e9, inside = false;
  let raf = 0, last = 0, destroyed = false, disabled = false;
  const tmp = [0, 0];

  // ---- build ----------------------------------------------------------------------------
  function sizeCanvas(c: HTMLCanvasElement, scale = 1) {
    c.width = Math.max(1, Math.round(W * dpr * scale));
    c.height = Math.max(1, Math.round(H * dpr * scale));
  }

  function build() {
    const r = host.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    dpr = Math.min(2, Math.max(1, opts.dpr ?? (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1)));
    sizeCanvas(canvas);
    cam = makeCamera(W, H, P.tilt, P.ratio);
    size = Math.max(36, P.size * W);
    liftH = P.lift * size;
    const shiftPx = liftH * (cam.s + 0.3) * 1.6 + size;
    const rect = visibleRect(cam, size * 1.2, shiftPx);
    const [cxw, cyw] = cameraPosition(cam);
    const raw = buildTiling(P.tiling, rect, size);
    // painter's order: tiles farthest from the point under the camera first, so a side wall
    // that faces the camera is always covered by the nearer neighbour drawn after it
    const far = (t: { cx: number; cy: number }) => Math.hypot(t.cx - cxw, t.cy - cyw);
    raw.sort((a, b) => far(b) - far(a));
    tiles = [];
    for (const t of raw) {
      const n = t.pts.length;
      const rest = new Array<number>(n);
      let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
      for (let i = 0; i < n; i += 2) {
        project(cam, t.pts[i], t.pts[i + 1], 0, tmp);
        rest[i] = tmp[0]; rest[i + 1] = tmp[1];
        bx0 = Math.min(bx0, tmp[0]); bx1 = Math.max(bx1, tmp[0]);
        by0 = Math.min(by0, tmp[1]); by1 = Math.max(by1, tmp[1]);
      }
      if (bx1 < -size || bx0 > W + size || by1 < -size || by0 > H + shiftPx) continue;
      project(cam, t.cx, t.cy, 0, tmp);
      const sx = tmp[0], sy = tmp[1];
      const edges = n / 2;
      const edgeLight = new Int8Array(edges);
      const wallFill: (string | null)[] = [];
      for (let e = 0; e < edges; e++) {
        const [snx, sny] = edgeNormal(rest, e * 2, sx, sy);
        const d = snx * LIGHT[0] + sny * LIGHT[1];
        edgeLight[e] = d > 0.3 ? 1 : d < -0.3 ? -1 : 0;
        const [wnx, wny] = edgeNormal(t.pts, e * 2, t.cx, t.cy);
        const j = (e * 2 + 2) % n;
        const mx = (t.pts[e * 2] + t.pts[j]) / 2, my = (t.pts[e * 2 + 1] + t.pts[j + 1]) / 2;
        const faces = wnx * (cxw - mx) + wny * (cyw - my) > 0;
        wallFill.push(faces ? rgba(tone(wallRGB, 0.04 + 0.1 * Math.max(0, -wnx) + 0.04 * Math.max(0, -wny))) : null);
      }
      const rgb = tone(faceRGB, t.shade * (P.dark ? 1.4 : 0.6));
      const third = Math.max(2, Math.floor(edges / 3) * 2);
      tiles.push({
        pts: t.pts, rest, restInset: inset(rest, 1.1), lifted: rest.slice(), sx, sy,
        bbox: [bx0, by0, bx1, by1], fill: rgba(rgb), rgb,
        rest3: [sx, sy, rest[0], rest[1], rest[third], rest[third + 1]],
        edgeLight, wallFill, l: 0, t: 0, z: 0, nbr: new Int32Array(edges).fill(-1), walls: [], metalRest: null,
      });
    }
    // which tile shares each edge: a wall is only the part that rises above that neighbour
    const key = (x0: number, y0: number, x1: number, y1: number) => {
      const a = `${Math.round(x0 * 8)},${Math.round(y0 * 8)}`, b = `${Math.round(x1 * 8)},${Math.round(y1 * 8)}`;
      return a < b ? a + '|' + b : b + '|' + a;
    };
    const seen = new Map<string, number>();
    tiles.forEach((t, ti) => {
      const n = t.pts.length;
      for (let e = 0; e < n / 2; e++) {
        const i = e * 2, j = (i + 2) % n;
        const k = key(t.pts[i], t.pts[i + 1], t.pts[j], t.pts[j + 1]);
        const other = seen.get(k);
        if (other === undefined) { seen.set(k, ti * 64 + e); continue; }
        const oi = Math.floor(other / 64), oe = other % 64;
        t.nbr[e] = oi; tiles[oi].nbr[oe] = ti;
      }
    });
    if (P.metal) for (const t of tiles) t.metalRest = metal(t.rgb, t.bbox[0], t.bbox[2]);
    buildLamps();
    buildDots();
    paintPrint();
    retarget();
  }

  function metal(rgb: number[], x0: number, x1: number): CanvasGradient {
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, rgba(tone(rgb, -0.45)));
    g.addColorStop(0.32, rgba(tone(rgb, 0.32)));
    g.addColorStop(0.55, rgba(tone(rgb, 0.05)));
    g.addColorStop(1, rgba(tone(rgb, -0.55)));
    return g;
  }

  function buildLamps() {
    const q = 0.25;
    sizeCanvas(lampLayer, q);
    const l = lampLayer.getContext('2d') as CanvasRenderingContext2D;
    l.setTransform(dpr * q, 0, 0, dpr * q, 0, 0);
    l.globalCompositeOperation = 'source-over';
    if (P.lampBlend === 'screen') { l.fillStyle = '#000'; l.fillRect(0, 0, W, H); }
    else if (P.lampBlend === 'soft-light') { l.fillStyle = '#808080'; l.fillRect(0, 0, W, H); }
    else l.clearRect(0, 0, W, H);
    l.globalCompositeOperation = P.lampBlend === 'screen' ? 'lighter' : 'source-over';
    for (const lamp of P.lamps) {
      const c = parseColor(lamp.color) ?? [255, 255, 255, 1];
      const x = lamp.x * W, y = lamp.y * H, rad = lamp.r * W;
      const g = l.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, rgba(c, lamp.alpha));
      g.addColorStop(0.35, rgba(c, lamp.alpha * 0.55));
      g.addColorStop(0.7, rgba(c, lamp.alpha * 0.16));
      g.addColorStop(1, rgba(c, 0));
      l.fillStyle = g;
      l.fillRect(0, 0, W, H);
    }
  }

  function buildDots() {
    sizeCanvas(dotLayer);
    const d = dotLayer.getContext('2d') as CanvasRenderingContext2D;
    d.setTransform(dpr, 0, 0, dpr, 0, 0);
    d.clearRect(0, 0, W, H);
    floorTop = Infinity;
    const F = P.floor;
    if (!F) return;
    const c = parseColor(F.color) ?? [200, 200, 200, 1];
    const g = F.spacing;
    const rect = visibleRect(cam, size, liftH * 3 + size);
    const i0 = Math.floor(rect[0] / g), i1 = Math.ceil(rect[2] / g);
    const j0 = Math.floor(rect[1] / g), j1 = Math.ceil(rect[3] / g);
    const scaleRef = g;
    for (let j = j1; j >= j0; j--) {
      for (let i = i0; i <= i1; i++) {
        const wx = i * g, wy = j * g;
        project(cam, wx, wy, 0, tmp);
        const sx = tmp[0], sy = tmp[1];
        if (sx < -4 || sx > W + 4 || sy > H + liftH * 3 + 8) continue;
        const v = 1 - sy / H; // 0 at the bottom edge
        if (v > F.height) continue;
        // a frozen wave: a solid band, then skyline clusters of five columns that reach higher
        const band = F.height * (0.6 + 0.08 * Math.sin(wx * 0.0042 + 1.3) + 0.05 * Math.sin(wx * 0.013));
        const cluster = Math.floor(i / 5);
        const reach = band + (F.height - band) * Math.pow(hash2(cluster, 11), 1.4);
        const on = v < band || (hash2(cluster, 23) > 0.42 && v < reach);
        if (!on || hash2(i, j) < 0.06) continue;
        const a = F.alpha * Math.pow(Math.max(0, 1 - v / F.height), 0.7) * (0.75 + 0.25 * hash2(j, i));
        project(cam, wx + g, wy, 0, tmp);
        const sc = Math.min(2, Math.max(0.6, (tmp[0] - sx) / scaleRef));
        d.fillStyle = rgba(c, a);
        d.beginPath();
        d.arc(sx, sy, 0.95 * sc, 0, Math.PI * 2);
        d.fill();
        floorTop = Math.min(floorTop, sy - 2);
      }
    }
  }

  function paintPrint() {
    printBox = null;
    sizeCanvas(printLayer);
    sizeCanvas(scratch);
    if (!printer) return;
    const p = printLayer.getContext('2d') as CanvasRenderingContext2D;
    p.setTransform(dpr, 0, 0, dpr, 0, 0);
    p.clearRect(0, 0, W, H);
    printBox = printer.paint(p, host.getBoundingClientRect());
  }

  // ---- pointer field -------------------------------------------------------------------
  function retarget(): boolean {
    let moving = false;
    const R = P.reach * Math.hypot(W, H);
    for (const t of tiles) {
      t.t = inside && !reduced ? fieldTarget(P.field, t.sx, t.sy, px, py, R) : 0;
      if (t.t !== t.l) moving = true;
    }
    return moving;
  }

  function advance(dt: number): boolean {
    let moving = false;
    for (const t of tiles) {
      if (t.l === t.t) continue;
      t.l = approach(t.l, t.t, dt);
      if (t.l !== t.t) moving = true;
    }
    return moving;
  }

  // ---- drawing ---------------------------------------------------------------------------
  function render() {
    if (destroyed || disabled) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = P.base;
    ctx.fillRect(0, 0, W, H);

    const flat: TileState[] = [];
    const up: TileState[] = [];
    for (const t of tiles) {
      t.z = smoothstep(t.l) * liftH;
      (t.z > 0.05 ? up : flat).push(t);
    }

    // pass A: the resting plate
    for (const t of flat) {
      ctx.fillStyle = t.metalRest ?? t.fill;
      ctx.beginPath(); poly(ctx, t.rest); ctx.fill();
    }
    if (P.floor) ctx.drawImage(dotLayer, 0, 0, W, H);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = P.seam; ctx.lineWidth = P.seamWidth;
    ctx.beginPath(); for (const t of flat) poly(ctx, t.rest); ctx.stroke();
    bevel(flat, true);

    // pass B: tiles standing up, far ones first
    for (const t of up) {
      const z = t.z;
      const L = t.lifted;
      for (let i = 0; i < t.pts.length; i += 2) {
        project(cam, t.pts[i], t.pts[i + 1], z, tmp);
        L[i] = tmp[0]; L[i + 1] = tmp[1];
      }
      const n = L.length;
      t.walls.length = 0;
      for (let e = 0; e < n / 2; e++) {
        const f = t.wallFill[e];
        if (!f) continue;
        const nb = t.nbr[e];
        const zb = nb >= 0 ? tiles[nb].z : 0;
        if (zb >= z - 0.05) continue; // the neighbour stands as high: no wall shows
        const i = e * 2, j = (i + 2) % n;
        let q: number[];
        if (zb <= 0.05) q = [t.rest[i], t.rest[i + 1], t.rest[j], t.rest[j + 1], L[j], L[j + 1], L[i], L[i + 1]];
        else {
          const a = project(cam, t.pts[i], t.pts[i + 1], zb, [0, 0]), b = project(cam, t.pts[j], t.pts[j + 1], zb, [0, 0]);
          q = [a[0], a[1], b[0], b[1], L[j], L[j + 1], L[i], L[i + 1]];
        }
        t.walls.push(q);
        ctx.fillStyle = f;
        ctx.beginPath();
        ctx.moveTo(q[0], q[1]); ctx.lineTo(q[2], q[3]); ctx.lineTo(q[4], q[5]); ctx.lineTo(q[6], q[7]); ctx.closePath();
        ctx.fill();
      }
      const k = 0.02 * (t.z / liftH);
      ctx.fillStyle = P.metal ? metal(tone(t.rgb, k), Math.min(...xs(L)), Math.max(...xs(L))) : rgba(tone(t.rgb, k));
      ctx.beginPath(); poly(ctx, L); ctx.fill();
      if (P.floor && t.bbox[3] >= floorTop) piece(ctx, dotLayer, t, L, 0);
      ctx.strokeStyle = P.seam; ctx.lineWidth = P.seamWidth;
      ctx.beginPath(); poly(ctx, L); ctx.stroke();
    }
    bevel(up, false);

    // light in the air over everything
    if (P.lamps.length) {
      ctx.globalCompositeOperation = P.lampBlend;
      ctx.drawImage(lampLayer, 0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
    }

    // the printed heading goes last so its colours stay exactly as set
    if (printBox) printPass(up);
  }

  function xs(p: number[]): number[] { const o: number[] = []; for (let i = 0; i < p.length; i += 2) o.push(p[i]); return o; }

  const insetTmp: number[] = [];
  function bevel(list: TileState[], atRest: boolean) {
    if (P.bevel <= 0 || !list.length) return;
    ctx.lineWidth = 1;
    for (const want of [1, -1]) {
      ctx.strokeStyle = want === 1 ? hi : lo;
      ctx.beginPath();
      for (const t of list) {
        const p = atRest ? t.restInset : inset(t.lifted, 1.1, insetTmp);
        const n = p.length;
        for (let e = 0; e < n / 2; e++) {
          if (t.edgeLight[e] !== want) continue;
          const i = e * 2, j = (i + 2) % n;
          ctx.moveTo(p[i], p[i + 1]); ctx.lineTo(p[j], p[j + 1]);
        }
      }
      ctx.stroke();
    }
  }

  // draw the part of a screen-space layer that sat on this tile at rest, carried to where it is now
  function piece(c: CanvasRenderingContext2D, layer: HTMLCanvasElement, t: TileState, L: number[], shrink: number) {
    const third = Math.max(2, Math.floor(L.length / 6) * 2);
    project(cam, t.pts.reduce((s, v, i) => (i % 2 ? s : s + v), 0) / (t.pts.length / 2),
      t.pts.reduce((s, v, i) => (i % 2 ? s + v : s), 0) / (t.pts.length / 2), t.z, tmp);
    const m = affineFrom3(t.rest3, [tmp[0], tmp[1], L[0], L[1], L[third], L[third + 1]]);
    const [x0, y0, x1, y1] = t.bbox;
    const sx = Math.max(0, x0 - 2), sy = Math.max(0, y0 - 2);
    const sw = Math.min(W, x1 + 2) - sx, sh = Math.min(H, y1 + 2) - sy;
    if (sw <= 0 || sh <= 0) return;
    c.save();
    c.beginPath(); poly(c, shrink > 0 ? inset(L, shrink, insetTmp) : L); c.clip();
    c.setTransform(dpr * m[0], dpr * m[1], dpr * m[2], dpr * m[3], dpr * m[4], dpr * m[5]);
    c.drawImage(layer, sx * dpr, sy * dpr, sw * dpr, sh * dpr, sx, sy, sw, sh);
    c.restore();
  }

  function printPass(up: TileState[]) {
    const [bx0, by0, bx1, by1] = printBox as number[];
    const pad = size;
    const hits = up.filter((t) => t.bbox[2] > bx0 - pad && t.bbox[0] < bx1 + pad && t.bbox[3] > by0 - pad && t.bbox[1] < by1 + pad);
    if (!hits.length) {
      ctx.drawImage(printLayer, 0, 0, W, H);
      return;
    }
    const s = scratch.getContext('2d') as CanvasRenderingContext2D;
    s.setTransform(dpr, 0, 0, dpr, 0, 0);
    s.globalCompositeOperation = 'source-over';
    s.clearRect(0, 0, W, H);
    s.drawImage(printLayer, 0, 0, W, H);
    for (const t of hits) {
      // erase whatever this tile now hides (its walls and its top), then lay its own piece on top
      s.globalCompositeOperation = 'destination-out';
      s.fillStyle = '#000';
      // one fill per shape: a wall and the face can overlap with opposite windings, and a
      // single nonzero path would leave a hole there (a ghost of the resting words)
      s.beginPath(); poly(s, t.lifted); s.fill();
      for (const q of t.walls) {
        s.beginPath();
        s.moveTo(q[0], q[1]); s.lineTo(q[2], q[3]); s.lineTo(q[4], q[5]); s.lineTo(q[6], q[7]); s.closePath();
        s.fill();
      }
      s.globalCompositeOperation = 'source-over';
      piece(s, printLayer, t, t.lifted, P.seamWidth * 0.5 + 0.6 * smoothstep(t.l * 3));
    }
    ctx.drawImage(scratch, 0, 0, W, H);
  }

  // ---- loop --------------------------------------------------------------------------------
  function tick(now: number) {
    raf = 0;
    const dt = last ? Math.min(64, now - last) : 16;
    last = now;
    const moving = advance(dt);
    render();
    if (moving) raf = requestAnimationFrame(tick);
    else last = 0;
  }

  function kick() {
    if (destroyed || disabled || reduced) return;
    if (manual) { render(); return; }
    if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
  }

  // ---- events ------------------------------------------------------------------------------
  const onMove = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    api.pointer(e.clientX - r.left, e.clientY - r.top);
  };
  const onLeave = () => api.leave();
  let ro: ResizeObserver | null = null;
  let resizeRaf = 0;
  const onResize = () => {
    if (resizeRaf) return;
    // the observer also fires once on observe(); a rebuild then would drop any lift in progress
    const r = host.getBoundingClientRect();
    if (Math.round(r.width) === W && Math.round(r.height) === H) return;
    const go = () => { resizeRaf = 0; if (!destroyed && !disabled) { build(); render(); } };
    resizeRaf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(go) : (setTimeout(go, 16) as unknown as number);
  };

  function enable() {
    disabled = false;
    canvas.style.display = 'block';
    build();
    render();
  }
  function disable() {
    disabled = true;
    canvas.style.display = 'none';
    printer?.release();
    printer = null; printBox = null;
  }
  const onForced = () => {
    if (fcq?.matches) disable();
    else { enable(); startPrint(); }
  };

  async function startPrint(): Promise<void> {
    if (!opts.print || !P.print || reduced || disabled || destroyed) return;
    try { await (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts?.ready; } catch { /* no font API */ }
    // let layout settle after the fonts swap in
    await new Promise((r) => setTimeout(r, 60));
    if (destroyed || disabled || printer) return;
    printer = createPrinter(opts.print);
    paintPrint();
    if (printBox) printer.hide();
    else { printer.release(); printer = null; }
    render();
  }

  const api: PlateInstance = {
    preset: P,
    ready: Promise.resolve(),
    pointer(x: number, y: number) {
      if (reduced || disabled) return;
      px = x; py = y; inside = true;
      if (retarget()) kick();
    },
    leave() {
      inside = false;
      if (retarget()) kick();
    },
    step(ms: number) {
      for (let left = ms; left > 0; left -= 16) advance(Math.min(16, left));
      render();
    },
    render,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (raf) cancelAnimationFrame(raf);
      if (resizeRaf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(resizeRaf);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerdown', onMove);
      host.removeEventListener('pointerleave', onLeave);
      ro?.disconnect();
      fcq?.removeEventListener?.('change', onForced);
      printer?.release();
      printer = null;
      canvas.remove();
      host.style.position = hostSaved.position;
      host.style.isolation = hostSaved.isolation;
    },
  };

  // ---- start ---------------------------------------------------------------------------------
  fcq?.addEventListener?.('change', onForced);
  if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(onResize); ro.observe(host); }
  if (fcq?.matches) {
    disable();
  } else {
    build();
    render();
    if (!reduced) {
      host.addEventListener('pointermove', onMove, { passive: true });
      host.addEventListener('pointerdown', onMove, { passive: true });
      host.addEventListener('pointerleave', onLeave, { passive: true });
    }
  }
  (api as { ready: Promise<void> }).ready = disabled ? Promise.resolve() : startPrint();
  return api;
}
