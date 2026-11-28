// Pure maths for the tile plate: the camera, the tilings, the pointer field, easing, polygon
// helpers and the CSS gradient reader. No DOM here, so it runs under node for the unit tests.
// Written by DevTribe Labs. AGPL-3.0-or-later.

/* ----------------------------------------------------------------- camera ---------------- */

// The plate lies in the world plane z = 0. World x runs right and world y runs down, in pixels
// at the centre of the screen. z points out of the plate toward the viewer (a lift).
// The camera sits in front of the screen centre; the plate is tilted back about the screen's
// x axis by `tilt`, so its top edge goes away from the viewer.
export interface Camera {
  W: number; H: number; cx: number; cy: number;
  D: number;        // distance from the camera to the plate centre (also the focal length)
  s: number; c: number; // sin and cos of the tilt
}

// `ratio` is how much bigger a tile looks at the bottom edge than at the top edge.
// Closed form: at screen offset b = (sy - cy) / D the plate's scale is c / (c + b s) relative
// to the centre, so bottom / top = (c + k) / (c - k) with k = s H / (2 D). Solve for D.
export function makeCamera(W: number, H: number, tiltDeg: number, ratio: number): Camera {
  const t = (tiltDeg * Math.PI) / 180;
  const s = Math.sin(t), c = Math.cos(t);
  let D: number;
  if (s < 1e-4 || ratio <= 1.0001) D = Math.max(W, H) * 2.2; // seen straight on
  else {
    const k = (c * (ratio - 1)) / (ratio + 1);
    D = (s * H) / (2 * k);
  }
  return { W, H, cx: W / 2, cy: H / 2, D, s, c };
}

/** World point to screen pixel. Writes into `out` to avoid garbage in the frame loop. */
export function project(cam: Camera, x: number, y: number, z: number, out: number[] = [0, 0]): number[] {
  const depth = Math.max(cam.D - y * cam.s - z * cam.c, 1);
  const y1 = y * cam.c - z * cam.s;
  out[0] = cam.cx + (cam.D * x) / depth;
  out[1] = cam.cy + (cam.D * y1) / depth;
  return out;
}

/** Screen pixel back onto the plate (z = 0). Returns null above the horizon. */
export function unproject(cam: Camera, sx: number, sy: number): [number, number] | null {
  const a = (sx - cam.cx) / cam.D, b = (sy - cam.cy) / cam.D;
  const den = cam.c + b * cam.s;
  if (den <= 1e-6) return null;
  const y = (b * cam.D) / den;
  return [a * (cam.D - y * cam.s), y];
}

/** Where the camera sits, in world coordinates. Used to decide which side walls face it. */
export function cameraPosition(cam: Camera): [number, number, number] {
  return [0, cam.D * cam.s, cam.D * cam.c];
}

/** World rectangle the screen (plus a margin) sees on the plate. */
export function visibleRect(cam: Camera, pad: number, padBottom: number): [number, number, number, number] {
  const pts = [
    [-pad, -pad], [cam.W + pad, -pad], [cam.W / 2, -pad],
    [-pad, cam.H + padBottom], [cam.W + pad, cam.H + padBottom],
  ];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [sx, sy] of pts) {
    const w = unproject(cam, sx, sy);
    if (!w) continue;
    x0 = Math.min(x0, w[0]); x1 = Math.max(x1, w[0]);
    y0 = Math.min(y0, w[1]); y1 = Math.max(y1, w[1]);
  }
  return [x0, y0, x1, y1];
}

/* ----------------------------------------------------------------- tilings --------------- */

export type TilingName = 'hex' | 'longhex' | 'octagon' | 'cube' | 'tri' | 'square' | 'slant' | 'capsule';
export const TILINGS: TilingName[] = ['hex', 'longhex', 'octagon', 'cube', 'tri', 'square', 'slant', 'capsule'];

export interface Tile {
  pts: number[];    // flat list x0,y0,x1,y1,... in world units, convex, consistent winding
  cx: number; cy: number;
  shade: number;    // -1..1, a fixed tone change for this tile (cube faces, octagon squares, jitter)
  kind: number;     // which prototile it came from
}

interface Proto { pts: number[]; shade: number }

// Every tiling here is a lattice (two basis vectors) times a small set of prototiles.
function lattice(rect: number[], a: number[], b: number[], protos: Proto[], reach: number, jitter: number): Tile[] {
  const [x0, y0, x1, y1] = rect;
  const det = a[0] * b[1] - a[1] * b[0];
  // lattice coordinates of the rect corners give the index range
  let iMin = Infinity, iMax = -Infinity, jMin = Infinity, jMax = -Infinity;
  for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) {
    const i = (x * b[1] - y * b[0]) / det;
    const j = (a[0] * y - a[1] * x) / det;
    iMin = Math.min(iMin, i); iMax = Math.max(iMax, i);
    jMin = Math.min(jMin, j); jMax = Math.max(jMax, j);
  }
  const out: Tile[] = [];
  for (let i = Math.floor(iMin) - 2; i <= Math.ceil(iMax) + 1; i++) {
    for (let j = Math.floor(jMin) - 2; j <= Math.ceil(jMax) + 1; j++) {
      const ox = i * a[0] + j * b[0], oy = i * a[1] + j * b[1];
      protos.forEach((p, k) => {
        const pts = new Array<number>(p.pts.length);
        let cx = 0, cy = 0;
        for (let n = 0; n < p.pts.length; n += 2) {
          pts[n] = p.pts[n] + ox; pts[n + 1] = p.pts[n + 1] + oy;
          cx += pts[n]; cy += pts[n + 1];
        }
        const m = p.pts.length / 2;
        cx /= m; cy /= m;
        if (cx < x0 - reach || cx > x1 + reach || cy < y0 - reach || cy > y1 + reach) return;
        out.push({ pts, cx, cy, kind: k, shade: p.shade + (hash2(i * 7 + k, j) - 0.5) * 2 * jitter });
      });
    }
  }
  return out;
}

function ring(n: number, rx: number, ry: number, start: number): number[] {
  const p: number[] = [];
  for (let k = 0; k < n; k++) {
    const t = start + (k * 2 * Math.PI) / n;
    p.push(Math.cos(t) * rx, Math.sin(t) * ry);
  }
  return p;
}

/** Builds the tiles of one tiling that cover `rect`. `size` is about one tile's width. */
export function buildTiling(name: TilingName, rect: number[], size: number, jitter = 0.03): Tile[] {
  const r3 = Math.sqrt(3);
  switch (name) {
    case 'hex':
    case 'longhex': {
      const st = name === 'longhex' ? 1.75 : 1;
      const r = size / (2 * st);
      return lattice(rect, [1.5 * r * st, (r3 / 2) * r], [0, r3 * r], [{ pts: ring(6, r * st, r, 0), shade: 0 }], size * 2, jitter);
    }
    case 'octagon': {
      const A = size, t = A / (1 + Math.SQRT2), d = (A - t) / 2, h = A / 2;
      const oct = [h, -t / 2, h, t / 2, t / 2, h, -t / 2, h, -h, t / 2, -h, -t / 2, -t / 2, -h, t / 2, -h];
      const dia = [h, h - d, h + d, h, h, h + d, h - d, h];
      return lattice(rect, [A, 0], [0, A], [{ pts: oct, shade: 0 }, { pts: dia, shade: -0.32 }], size * 2, jitter);
    }
    case 'cube': {
      const r = size / r3, hx = (r3 / 2) * r;
      // pointy-top hexagon split into three rhombi meeting at the centre
      const top = [0, 0, hx, -r / 2, 0, -r, -hx, -r / 2];
      const left = [0, 0, -hx, -r / 2, -hx, r / 2, 0, r];
      const right = [0, 0, 0, r, hx, r / 2, hx, -r / 2];
      return lattice(rect, [r3 * r, 0], [hx, 1.5 * r],
        [{ pts: top, shade: 0.07 }, { pts: left, shade: 0 }, { pts: right, shade: -0.16 }], size * 2, jitter * 0.5);
    }
    case 'tri': {
      const L = size * 1.15, h = (L * r3) / 2;
      return lattice(rect, [L, 0], [L / 2, h],
        [{ pts: [0, 0, L, 0, L / 2, h], shade: 0.03 }, { pts: [L, 0, 1.5 * L, h, L / 2, h], shade: -0.03 }], size * 2, jitter);
    }
    case 'square':
      return lattice(rect, [size, 0], [0, size], [{ pts: [0, 0, size, 0, size, size, 0, size], shade: 0 }], size * 2, jitter);
    case 'slant': {
      const w = size * 1.3, h = size * 0.5, k = -h * 0.95;
      return lattice(rect, [w, 0], [k, h], [{ pts: [0, 0, w, 0, w + k, h, k, h], shade: 0 }], size * 2, jitter);
    }
    case 'capsule': {
      const w = size * 0.36, len = size * 1.05, rad = w / 2;
      const cap: number[] = [];
      for (let k = 0; k <= 6; k++) { const t = Math.PI + (k * Math.PI) / 6; cap.push(Math.cos(t) * rad, -len / 2 + rad + Math.sin(t) * rad); }
      for (let k = 0; k <= 6; k++) { const t = (k * Math.PI) / 6; cap.push(Math.cos(t) * rad, len / 2 - rad + Math.sin(t) * rad); }
      // top cap runs left, over, right; bottom cap runs right, under, left: one ring
      return lattice(rect, [size * 0.6, 0], [0, size * 1.38], [{ pts: cap, shade: 0 }], size * 2, jitter);
    }
  }
}

/* ----------------------------------------------------------------- polygons -------------- */

export function signedArea(pts: number[]): number {
  let a = 0;
  for (let i = 0, n = pts.length; i < n; i += 2) {
    const j = (i + 2) % n;
    a += pts[i] * pts[j + 1] - pts[j] * pts[i + 1];
  }
  return a / 2;
}

export function centroid(pts: number[]): [number, number] {
  let x = 0, y = 0;
  const m = pts.length / 2;
  for (let i = 0; i < pts.length; i += 2) { x += pts[i]; y += pts[i + 1]; }
  return [x / m, y / m];
}

/** Moves every vertex of a convex polygon toward its centre by about `d` pixels. */
export function inset(pts: number[], d: number, out: number[] = []): number[] {
  const [cx, cy] = centroid(pts);
  out.length = pts.length;
  for (let i = 0; i < pts.length; i += 2) {
    const dx = pts[i] - cx, dy = pts[i + 1] - cy;
    const len = Math.hypot(dx, dy) || 1;
    const k = Math.max(0, 1 - d / len);
    out[i] = cx + dx * k; out[i + 1] = cy + dy * k;
  }
  return out;
}

/** Outward normal (unit) of the edge from vertex i to vertex i+1. */
export function edgeNormal(pts: number[], i: number, cx: number, cy: number): [number, number] {
  const n = pts.length, j = (i + 2) % n;
  const ex = pts[j] - pts[i], ey = pts[j + 1] - pts[i + 1];
  let nx = ey, ny = -ex;
  const len = Math.hypot(nx, ny) || 1;
  nx /= len; ny /= len;
  const mx = (pts[i] + pts[j]) / 2 - cx, my = (pts[i + 1] + pts[j + 1]) / 2 - cy;
  if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
  return [nx, ny];
}

/**
 * The affine map [a, b, c, d, e, f] (canvas setTransform order) that sends three source points
 * onto three destination points. Used to carry a tile's piece of the print when it lifts.
 */
export function affineFrom3(src: number[], dst: number[]): number[] {
  const [x0, y0, x1, y1, x2, y2] = src;
  const [u0, v0, u1, v1, u2, v2] = dst;
  const ax = x1 - x0, ay = y1 - y0, bx = x2 - x0, by = y2 - y0;
  const det = ax * by - bx * ay;
  if (Math.abs(det) < 1e-9) return [1, 0, 0, 1, u0 - x0, v0 - y0];
  const pu = u1 - u0, pv = v1 - v0, qu = u2 - u0, qv = v2 - v0;
  // [a c; b d] * [ax bx; ay by] = [pu qu; pv qv]
  const a = (pu * by - qu * ay) / det;
  const c = (qu * ax - pu * bx) / det;
  const b = (pv * by - qv * ay) / det;
  const d = (qv * ax - pv * bx) / det;
  return [a, b, c, d, u0 - a * x0 - c * y0, v0 - b * x0 - d * y0];
}

export function applyAffine(m: number[], x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

/* ----------------------------------------------------------------- field and easing ------ */

export type FieldMode = 'far' | 'near';

/** 1 when the tile should stand up for a pointer at (px, py), else 0. */
export function fieldTarget(mode: FieldMode, tx: number, ty: number, px: number, py: number, radius: number): number {
  const d = Math.hypot(tx - px, ty - py);
  return mode === 'far' ? (d > radius ? 1 : 0) : (d < radius ? 1 : 0);
}

/** One step of the lift toward its target: exponential approach with time constant tau (s). */
export function approach(value: number, target: number, dtMs: number, tau = 0.13): number {
  const k = 1 - Math.exp(-dtMs / 1000 / tau);
  const v = value + (target - value) * k;
  return Math.abs(target - v) < 1e-3 ? target : v;
}

export function smoothstep(x: number): number {
  const t = x < 0 ? 0 : x > 1 ? 1 : x;
  return t * t * (3 - 2 * t);
}

export function hash2(i: number, j: number): number {
  let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/* ----------------------------------------------------------------- colour and gradients -- */

export function parseColor(input: string): [number, number, number, number] | null {
  const s = input.trim().toLowerCase();
  if (s === 'transparent') return [0, 0, 0, 0];
  let m = s.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = h.split('').map((ch) => ch + ch).join('');
    const n = parseInt(h.slice(0, 6), 16);
    const a = h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
  }
  m = s.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
    if (p.length < 3) return null;
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }
  return null;
}

export function rgba(c: number[], alpha = c[3] ?? 1): string {
  return `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${+alpha.toFixed(3)})`;
}

/** Lightens (k > 0) or darkens (k < 0) a colour. */
export function tone(c: number[], k: number): number[] {
  return k >= 0
    ? [c[0] + (255 - c[0]) * k, c[1] + (255 - c[1]) * k, c[2] + (255 - c[2]) * k, c[3] ?? 1]
    : [c[0] * (1 + k), c[1] * (1 + k), c[2] * (1 + k), c[3] ?? 1];
}

export interface GradientSpec { angle: number; stops: { color: string; at: number }[] }

function splitTop(s: string): string[] {
  const out: string[] = [];
  let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const SIDES: Record<string, number> = {
  'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270,
  'to top right': 45, 'to right top': 45, 'to bottom right': 135, 'to right bottom': 135,
  'to bottom left': 225, 'to left bottom': 225, 'to top left': 315, 'to left top': 315,
};

/** Reads the first linear-gradient(...) in a computed background-image. */
export function parseLinearGradient(bg: string): GradientSpec | null {
  const at = bg.indexOf('linear-gradient(');
  if (at < 0) return null;
  let depth = 0, end = -1;
  for (let i = at + 15; i < bg.length; i++) {
    if (bg[i] === '(') depth++;
    else if (bg[i] === ')') { depth--; if (depth === 0) { end = i; break; } }
  }
  if (end < 0) return null;
  const parts = splitTop(bg.slice(at + 16, end));
  let angle = 180;
  const first = parts[0];
  if (/^to /.test(first)) { angle = SIDES[first.replace(/\s+/g, ' ')] ?? 180; parts.shift(); }
  else if (/^-?[\d.]+(deg|turn|rad|grad)$/.test(first)) {
    const v = parseFloat(first);
    angle = first.endsWith('turn') ? v * 360 : first.endsWith('grad') ? v * 0.9 : first.endsWith('rad') ? (v * 180) / Math.PI : v;
    parts.shift();
  }
  const stops: { color: string; at: number }[] = [];
  parts.forEach((p) => {
    const m = p.match(/^(.*?)(?:\s+(-?[\d.]+)%)?$/);
    if (!m) return;
    stops.push({ color: m[1].trim(), at: m[2] === undefined ? NaN : parseFloat(m[2]) / 100 });
  });
  if (stops.length < 2) return null;
  if (isNaN(stops[0].at)) stops[0].at = 0;
  if (isNaN(stops[stops.length - 1].at)) stops[stops.length - 1].at = 1;
  // fill missing positions evenly between known ones
  for (let i = 1; i < stops.length - 1; i++) {
    if (!isNaN(stops[i].at)) continue;
    let j = i; while (isNaN(stops[j].at)) j++;
    const a = stops[i - 1].at, b = stops[j].at;
    for (let k = i; k < j; k++) stops[k].at = a + ((b - a) * (k - i + 1)) / (j - i + 1);
  }
  return { angle, stops };
}

/** The CSS gradient line for a box of w x h at (x, y): [x0, y0, x1, y1]. */
export function gradientLine(angleDeg: number, x: number, y: number, w: number, h: number): number[] {
  const t = (angleDeg * Math.PI) / 180;
  const dx = Math.sin(t), dy = -Math.cos(t);
  const L = Math.abs(w * dx) + Math.abs(h * dy);
  const cx = x + w / 2, cy = y + h / 2;
  return [cx - (dx * L) / 2, cy - (dy * L) / 2, cx + (dx * L) / 2, cy + (dy * L) / 2];
}
