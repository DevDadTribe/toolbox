// Unit tests for the pure maths. Build first (node scripts/build.mjs), then:
//   node --test tests/
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  TILINGS, affineFrom3, applyAffine, approach, buildTiling, cameraPosition, edgeNormal, fieldTarget,
  gradientLine, inset, makeCamera, parseColor, parseLinearGradient, project, signedArea, smoothstep,
  unproject, visibleRect,
} from '../dist/plate-math.js';

const close = (a, b, eps = 1e-6, msg) => assert.ok(Math.abs(a - b) <= eps, msg ?? `${a} != ${b}`);

test('the camera puts the plate centre at the screen centre, at scale 1', () => {
  const cam = makeCamera(1440, 900, 24, 1.28);
  const [x, y] = project(cam, 0, 0, 0);
  close(x, 720); close(y, 450);
  const [x1] = project(cam, 10, 0, 0);
  close(x1 - x, 10, 1e-9);
});

test('the bottom tile is `ratio` times the top tile', () => {
  for (const ratio of [1.1, 1.28, 2]) {
    const cam = makeCamera(1440, 900, 30, ratio);
    const top = unproject(cam, 720, 0), bot = unproject(cam, 720, 900);
    const wTop = project(cam, top[0] + 10, top[1], 0)[0] - project(cam, top[0], top[1], 0)[0];
    const wBot = project(cam, bot[0] + 10, bot[1], 0)[0] - project(cam, bot[0], bot[1], 0)[0];
    close(wBot / wTop, ratio, 1e-6, `ratio ${ratio}: got ${wBot / wTop}`);
  }
});

test('unproject inverts project on the plate', () => {
  const cam = makeCamera(800, 600, 40, 1.8);
  for (const [sx, sy] of [[0, 0], [800, 0], [400, 300], [13, 577], [790, 599]]) {
    const w = unproject(cam, sx, sy);
    const [px, py] = project(cam, w[0], w[1], 0);
    close(px, sx, 1e-6); close(py, sy, 1e-6);
  }
});

test('a lift moves a tile up the screen when the plate leans back, and not at all sideways at x = 0', () => {
  const cam = makeCamera(1440, 900, 24, 1.28);
  const [x0, y0] = project(cam, 0, 100, 0);
  const [x1, y1] = project(cam, 0, 100, 30);
  close(x1, x0, 1e-9);
  assert.ok(y1 < y0, 'lifted point should sit higher');
});

test('the camera is in front of and above the plate', () => {
  const cam = makeCamera(1440, 900, 24, 1.28);
  const [x, y, z] = cameraPosition(cam);
  close(x, 0); assert.ok(y > 0); assert.ok(z > 0);
  const flat = makeCamera(1440, 900, 0, 1);
  close(cameraPosition(flat)[1], 0, 1e-9);
});

function inside(pts, x, y) {
  let sign = 0;
  for (let i = 0; i < pts.length; i += 2) {
    const j = (i + 2) % pts.length;
    const c = (pts[j] - pts[i]) * (y - pts[i + 1]) - (pts[j + 1] - pts[i + 1]) * (x - pts[i]);
    if (Math.abs(c) < 1e-9) continue;
    const s = Math.sign(c);
    if (sign && s !== sign) return false;
    sign = s;
  }
  return true;
}

test('every tiling covers the plate exactly once (capsules leave gaps by design)', () => {
  const rect = [-600, -400, 600, 400];
  for (const name of TILINGS) {
    const tiles = buildTiling(name, rect, 120, 0);
    assert.ok(tiles.length > 10, `${name}: too few tiles`);
    for (const t of tiles) for (const v of t.pts) assert.ok(Number.isFinite(v), `${name}: bad vertex`);
    let empty = 0;
    for (let k = 0; k < 400; k++) {
      // a fixed spread of probe points inside the rect, off any exact vertex
      const x = -500 + ((k * 137.31) % 1000), y = -330 + ((k * 61.77) % 660);
      const hits = tiles.filter((t) => inside(t.pts, x, y)).length;
      assert.ok(hits <= 1, `${name}: ${hits} tiles overlap at ${x},${y}`);
      if (hits === 0) empty++;
    }
    if (name === 'capsule') assert.ok(empty > 80 && empty < 320, `capsule: ${empty} of 400 probes in gaps`);
    else assert.equal(empty, 0, `${name}: ${empty} probes fell in a hole`);
  }
});

test('hexagons share vertices with their neighbours (a seam, not a gap)', () => {
  const tiles = buildTiling('hex', [-300, -300, 300, 300], 100, 0);
  const key = (x, y) => `${Math.round(x * 1000)}:${Math.round(y * 1000)}`;
  const count = new Map();
  for (const t of tiles) for (let i = 0; i < t.pts.length; i += 2) count.set(key(t.pts[i], t.pts[i + 1]), (count.get(key(t.pts[i], t.pts[i + 1])) ?? 0) + 1);
  const inner = tiles.filter((t) => Math.hypot(t.cx, t.cy) < 120);
  for (const t of inner) for (let i = 0; i < t.pts.length; i += 2) assert.equal(count.get(key(t.pts[i], t.pts[i + 1])), 3);
});

test('cube faces carry three different tones', () => {
  const tiles = buildTiling('cube', [-200, -200, 200, 200], 100, 0);
  assert.deepEqual([...new Set(tiles.map((t) => t.shade))].sort(), [-0.16, 0, 0.07]);
});

test('visibleRect covers all four screen corners', () => {
  const cam = makeCamera(1440, 900, 42, 1.9);
  const r = visibleRect(cam, 0, 0);
  for (const [sx, sy] of [[0, 0], [1440, 0], [0, 900], [1440, 900]]) {
    const [x, y] = unproject(cam, sx, sy);
    assert.ok(x >= r[0] - 1e-6 && x <= r[2] + 1e-6 && y >= r[1] - 1e-6 && y <= r[3] + 1e-6);
  }
});

test('affineFrom3 maps the three points exactly', () => {
  const src = [10, 10, 60, 15, 20, 70], dst = [100, 40, 155, 38, 112, 101];
  const m = affineFrom3(src, dst);
  for (let i = 0; i < 6; i += 2) {
    const [u, v] = applyAffine(m, src[i], src[i + 1]);
    close(u, dst[i], 1e-9); close(v, dst[i + 1], 1e-9);
  }
});

test('inset shrinks and edgeNormal points outward', () => {
  const sq = [0, 0, 10, 0, 10, 10, 0, 10];
  assert.ok(Math.abs(signedArea(inset(sq, 1))) < 100);
  const [nx, ny] = edgeNormal(sq, 0, 5, 5);
  close(nx, 0, 1e-9); close(ny, -1, 1e-9);
});

test('the far field stands up and the near field stays flat', () => {
  assert.equal(fieldTarget('far', 900, 450, 250, 450, 500), 1);
  assert.equal(fieldTarget('far', 300, 450, 250, 450, 500), 0);
  assert.equal(fieldTarget('near', 300, 450, 250, 450, 200), 1);
});

test('the lift eases in within about half a second and settles exactly', () => {
  let v = 0, t = 0;
  while (v < 0.95) { v = approach(v, 1, 16); t += 16; }
  assert.ok(t > 250 && t < 650, `took ${t} ms`);
  for (let i = 0; i < 200; i++) v = approach(v, 1, 16);
  assert.equal(v, 1);
  assert.equal(smoothstep(0), 0); assert.equal(smoothstep(1), 1); close(smoothstep(0.5), 0.5);
});

test('reads colours and CSS gradients', () => {
  assert.deepEqual(parseColor('#fff'), [255, 255, 255, 1]);
  assert.deepEqual(parseColor('rgba(1, 2, 3, 0.5)'), [1, 2, 3, 0.5]);
  const g = parseLinearGradient('linear-gradient(90deg, rgb(167, 139, 250), rgb(56, 189, 248))');
  assert.equal(g.angle, 90);
  assert.deepEqual(g.stops.map((s) => s.at), [0, 1]);
  const g2 = parseLinearGradient('linear-gradient(to right, red, rgb(0, 0, 255) 40%, green)');
  assert.equal(g2.angle, 90);
  assert.deepEqual(g2.stops.map((s) => s.at), [0, 0.4, 1]);
  const [x0, y0, x1, y1] = gradientLine(90, 0, 0, 200, 50);
  close(x0, 0); close(x1, 200); close(y0, 25); close(y1, 25);
});
