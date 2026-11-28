// Halo field shaders. One draw call: six vertices per particle (instanced), no vertex buffer for the
// quad. Every particle is stateless: its place, size, push, turn and colour are worked out fresh
// each frame from its resting place, the clock and the halo uniforms, so seek(t) always draws the
// same picture. Written for this kit (2026-11-22); written from our own description.

const NOISE = `
float h31(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(h31(i), h31(i + vec3(1,0,0)), u.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), u.x), u.y);
  float b = mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), u.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), u.x), u.y);
  return mix(a, b, u.z) * 2.0 - 1.0;
}
float heartDist(vec2 p) {
  p.y = -p.y + 0.6;
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return length(p - vec2(0.25, 0.75)) - 0.3536;
  vec2 b = p - 0.5 * max(p.x + p.y, 0.0);
  return sqrt(min(dot(p - vec2(0.0, 1.0), p - vec2(0.0, 1.0)), dot(b, b))) * sign(p.x - p.y);
}
`;

export const HALO_VS = `#version 300 es
precision highp float;

layout(location=0) in vec4 aRest;   // x, y in CSS px; two seeds in 0..1
uniform vec2 uCanvas;               // CSS px
uniform float uT;                   // field clock, seconds
uniform vec4 uHalo[6];              // x, y (CSS px), radius (CSS px), strength (negative = opposite charge)
uniform int uHaloCount;
uniform int uHaloShape;             // 0 ring, 1 heart, 2 star, 3 square, 4 line, 5 cross, 6 wave
uniform vec4 uWave;                 // wave: amplitude px, cycles across the width, speed rad/s, strands 1..5
uniform vec4 uWaveB;                // wave: resting line y px, bend toward the halo 0..1, bend spread px, far light 0..1
uniform vec4 uWaveC;                // wave: strand gap px, tilt px, second harmonic 0..1, amplitude breathing 0..1
uniform float uBand, uEdge, uPush, uPull, uSwirl, uInner, uPatch, uRest, uDrift, uTwinkle;
uniform float uSize, uAspect, uHeading, uWobble, uSpin, uGlow;
uniform int uTurn;                  // 0 radial, 1 orbit, 2 flow, 3 heading, 4 inward, 5 dipole, 6 spin, 7 along the wave
uniform int uShape;                 // mark shape; 10 = mixed (picked per mark)
uniform vec2 uFall;                 // constant drift, CSS px per second, wraps at the edges
uniform vec4 uCalm;
uniform float uReveal;
uniform int uTapCount;
uniform vec4 uTap[6];               // x, y, age, force (negative = heart)
uniform float uTapSpeed, uTapPush;
uniform int uColorMode;             // 0 noise, 1 angle, 2 distance, 3 cycle, 4 per mark, 5 across the width, 6 per wave strand, 7 smooth fade across the width
uniform float uColorScale, uHueSpeed;

out vec2 vPx;
out vec2 vHalf;
out float vLight;
out float vHue;
out float vWheel;
flat out int vShape;

${NOISE}

float haloOff(vec2 d, float r, out vec2 dir) {
  float len = length(d);
  dir = len > 0.001 ? d / len : vec2(0.0, 1.0);
  if (uHaloShape == 1) return heartDist(d / max(r, 1.0)) * r;
  if (uHaloShape == 2) {
    float a = atan(d.y, d.x);
    float k = mix(0.55, 1.0, pow(0.5 + 0.5 * cos(5.0 * (a + 1.5708)), 2.0));
    return (len - r * k) * 0.8;
  }
  if (uHaloShape == 3) {
    vec2 q = abs(d) - vec2(r * 0.82);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r * 0.18;
  }
  if (uHaloShape == 4) { dir = vec2(0.0, d.y >= 0.0 ? 1.0 : -1.0); return abs(d.y) - r * 0.06; }
  if (uHaloShape == 5) {
    if (abs(d.x) < abs(d.y)) { dir = vec2(d.x >= 0.0 ? 1.0 : -1.0, 0.0); return abs(d.x) - r * 0.05; }
    dir = vec2(0.0, d.y >= 0.0 ? 1.0 : -1.0); return abs(d.y) - r * 0.05;
  }
  return len - r;
}

// A ribbon of light across the whole pane. Each strand is two sine waves plus slow noise, with
// crests that travel left to right, and it bends toward the halo point (the mouse) inside a soft
// window, so moving the mouse swings the wave rather than moving a circle.
float waveY(float x, float s, float n, vec2 hc) {
  float W = max(uCanvas.x, 1.0);
  float k = 6.2832 * uWave.y / W;
  float ph = s * 1.9;
  float amp = uWave.x * (1.0 + uWaveC.w * sin(uT * 0.23 + s * 1.3));
  float lane = (s - (n - 1.0) * 0.5) * uWaveC.x;
  float y = uWaveB.x + uWaveC.y * (x / W - 0.5) + lane
    + amp * ((1.0 - uWaveC.z) * sin(k * x - uT * uWave.z + ph) + uWaveC.z * sin(k * 2.31 * x + uT * uWave.z * 0.63 + ph * 1.7))
    + vnoise(vec3(x * 0.0021, s * 3.1, uT * 0.09)) * amp * 0.35;
  float dx = x - hc.x;
  float near = exp(-dx * dx / (2.0 * uWaveB.z * uWaveB.z));
  return mix(y, hc.y + lane * 0.35, uWaveB.y * near);
}
float waveOff(vec2 p, vec2 hc, out vec2 dir, out float gain, out float slope, out float strand) {
  float n = clamp(floor(uWave.w + 0.5), 1.0, 5.0);
  float best = 1e9, bs = 0.0, bi = 0.0;
  for (int i = 0; i < 5; i++) {
    float fs = float(i);
    if (fs >= n) break;
    float y0 = waveY(p.x, fs, n, hc);
    float sl = (waveY(p.x + 3.0, fs, n, hc) - waveY(p.x - 3.0, fs, n, hc)) / 6.0;
    float sd = (p.y - y0) * inversesqrt(1.0 + sl * sl);
    if (abs(sd) < abs(best)) { best = sd; bs = sl; bi = fs; }
  }
  vec2 nrm = normalize(vec2(-bs, 1.0));
  dir = best >= 0.0 ? nrm : -nrm;
  slope = bs;
  strand = (bi + 0.5) / n;
  float dx = p.x - hc.x;
  float sp = uWaveB.z * 1.4;
  gain = mix(uWaveB.w, 1.0, exp(-dx * dx / (2.0 * sp * sp)));
  return abs(best);
}

void main() {
  int corner = gl_VertexID;
  vec2 q = vec2(corner == 1 || corner == 2 || corner == 4 ? 1.0 : -1.0, corner == 2 || corner == 4 || corner == 5 ? 1.0 : -1.0);
  float s0 = aRest.z, s1 = aRest.w;
  float t = uT;

  // falling or rising marks wrap round the pane
  vec2 margin = vec2(24.0);
  vec2 rest = mod(aRest.xy + uFall * t * (0.7 + 0.6 * s0) + margin, uCanvas + 2.0 * margin) - margin;

  vec2 n = rest * 0.004;
  vec2 drift = vec2(vnoise(vec3(n, t * 0.18)), vnoise(vec3(n + 17.3, t * 0.18))) * uDrift;
  drift += vec2(vnoise(vec3(n * 5.0, t * 0.25 + 4.0)), vnoise(vec3(n * 5.0 + 9.1, t * 0.25))) * uDrift * 0.18;

  float light = 0.0;
  vec2 push = vec2(0.0);
  vec2 nearest = rest + vec2(0.0, 1.0);
  float best = 1e9, bestR = 1.0;
  vec2 field = vec2(0.0);
  float waveSlope = 0.0, waveStrand = 0.5;
  for (int i = 0; i < 6; i++) {
    if (i >= uHaloCount) break;
    vec4 h = uHalo[i];
    vec2 d = rest - h.xy;
    vec2 dir;
    float jitter = vnoise(vec3(rest * 0.03, t * 0.4)) * uEdge * 0.6;
    float wg = 1.0;
    float off;
    if (uHaloShape == 6) {
      float sl, st;
      off = waveOff(rest, h.xy, dir, wg, sl, st) + jitter;
      if (i == 0) { waveSlope = sl; waveStrand = st; }
    } else off = haloOff(d, h.z, dir) + jitter;
    float soft = 1.0 - smoothstep(0.0, uBand, abs(off));
    float sharp = 1.0 - smoothstep(0.0, uEdge, abs(off));
    float inside = 1.0 - smoothstep(-uEdge, uEdge, off);
    float w = abs(h.w) * wg;
    light = max(light, (soft * soft * 0.7 + sharp * sharp * sharp * 1.2 + inside * uInner) * w);
    push += dir * pow(sharp, 0.75) * uPush * w;
    float dist = length(d);
    // a pull toward the centre, and a swirl round it, fading out past twice the radius
    float near = 1.0 - smoothstep(0.0, h.z * 2.0, dist);
    push -= dir * near * uPull * w;
    push += vec2(-dir.y, dir.x) * near * uSwirl * w;
    drift *= 1.0 + clamp(dist / max(uCanvas.x, 1.0), 0.0, 1.0) * 0.6;
    field += sign(h.w) * d / max(dot(d, d), 400.0);
    if (dist < best) { best = dist; nearest = h.xy; bestR = h.z; }
  }
  float pn = vnoise(vec3(rest * 0.0016 + 3.7, t * 0.12));
  light += pow(clamp((pn + 0.55) * 0.62, 0.0, 1.0), 2.0) * uPatch;

  for (int i = 0; i < 6; i++) {
    if (i >= uTapCount) break;
    vec4 tp = uTap[i];
    float age = tp.z;
    float r = age * uTapSpeed;
    vec2 d = rest - tp.xy;
    float dist = tp.w < 0.0 ? r * (1.0 + heartDist(d / max(r, 1.0))) : length(d);
    float front = 1.0 - smoothstep(0.0, 34.0, abs(dist - r));
    float fade = exp(-age * 1.1) * (1.0 - smoothstep(2.6, 3.6, age)) * min(abs(tp.w), 1.5);
    light = max(light, front * fade * 1.4);
    float dl = max(length(d), 0.001);
    push += d / dl * front * fade * uPush * 0.8 * uTapPush;
  }

  float tw = 0.5 + 0.5 * sin(t * (1.3 + s0 * 3.1) + s1 * 6.2832);
  light = max(light, uRest);
  light *= mix(1.0, 0.25 + 0.75 * tw, uTwinkle);

  if (uCalm.z > 0.0) {
    vec2 c = (rest - uCalm.xy) / uCalm.zw;
    light *= smoothstep(0.75, 1.15, length(c));
  }
  light *= uReveal;
  light = clamp(light, 0.0, 1.6);

  vec2 pos = rest + drift + push;

  float ang;
  vec2 away = pos - nearest;
  if (uTurn == 0) ang = atan(away.y, away.x);
  else if (uTurn == 1) ang = atan(away.y, away.x) + 1.5708;
  else if (uTurn == 2) ang = vnoise(vec3(rest * 0.0025, t * 0.15)) * 3.1416;
  else if (uTurn == 3) ang = uHeading;
  else if (uTurn == 4) ang = atan(-away.y, -away.x);
  else if (uTurn == 5) ang = atan(field.y, field.x);
  else if (uTurn == 7) ang = atan(waveSlope, 1.0);
  else ang = s1 * 6.2832 + t * (0.4 + s0) * max(uSpin, 0.3);
  if (uTurn != 6) ang += vnoise(vec3(rest * 0.02, t * 0.42)) * uWobble + uSpin * t + (s1 - 0.5) * uWobble * 0.4;

  int shape = uShape;
  if (uShape == 10) {
    int pick = int(floor(s1 * 6.0));
    shape = pick == 0 ? 0 : pick == 1 ? 1 : pick == 2 ? 4 : pick == 3 ? 5 : pick == 4 ? 6 : 8;
  }
  float aspect = (shape == 0 || shape == 2 || shape == 3) ? uAspect : 1.0;
  if (uShape == 10 && shape == 0) aspect = 0.3;

  float len = uSize * smoothstep(0.08, 1.0, light) * (0.75 + 0.5 * s0);
  float wid = len * aspect;
  vec2 ax = vec2(cos(ang), sin(ang));
  vec2 ay = vec2(-ax.y, ax.x);
  vec2 half_ = vec2(len * 0.5, max(wid * 0.5, 0.6));
  float pad = 1.0 + uGlow * max(half_.y, 1.5) * 4.0;
  vec2 corner2 = q * (half_ + pad);
  vec2 world = pos + ax * corner2.x + ay * corner2.y;

  vPx = corner2;
  vHalf = half_;
  vLight = light;
  vShape = shape;

  float noiseHue = clamp(vnoise(vec3(rest * (0.0012 / max(uColorScale, 0.05)) + 41.3, t * 0.16)) * 0.95 + 0.5 + (s1 - 0.5) * 0.12, 0.0, 1.0);
  float a = atan(rest.y - nearest.y, rest.x - nearest.x) / 6.2832 + 0.5;
  float wheel = noiseHue;
  float h = noiseHue;
  if (uColorMode == 1) { wheel = fract(a + t * uHueSpeed); h = abs(wheel * 2.0 - 1.0); }
  else if (uColorMode == 2) { h = clamp(best / max(bestR * 2.2, 1.0), 0.0, 1.0); wheel = h * 0.8; }
  else if (uColorMode == 3) { wheel = fract(noiseHue * 0.6 + t * uHueSpeed); h = abs(wheel * 2.0 - 1.0); }
  else if (uColorMode == 4) { h = s1; wheel = s1; }
  else if (uColorMode == 5) { wheel = fract(rest.x / max(uCanvas.x, 1.0) * uColorScale - t * uHueSpeed + (s1 - 0.5) * 0.06); h = wheel; }
  else if (uColorMode == 7) { h = 0.5 - 0.5 * cos(6.2832 * (rest.x / max(uCanvas.x, 1.0) * uColorScale * 0.5 - t * uHueSpeed) + (s1 - 0.5) * 0.3); wheel = h; }
  else if (uColorMode == 6) { h = clamp(waveStrand + (s1 - 0.5) * 0.04, 0.0, 0.9999); wheel = h; }
  vHue = h;
  vWheel = wheel;

  vec2 clip = world / uCanvas * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  if (len < 0.35) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

export const HALO_FS = `#version 300 es
precision highp float;
in vec2 vPx;
in vec2 vHalf;
in float vLight;
in float vHue;
in float vWheel;
flat in int vShape;
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uC2;
uniform float uMid;
uniform float uAlpha;
uniform float uGlow;
uniform int uRainbow;
uniform vec3 uSw[6];                 // swatches: up to six flat colours, no blending between them
uniform int uSwN;
uniform int uSwWheel;                // 1: pick by the turning wheel (angle, cycle); 0: by hue
out vec4 outColor;

${NOISE}

float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
float sdSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
vec3 hsv(float h) { vec3 k = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); return mix(vec3(1.0), k, 0.72) * 0.95; }

void main() {
  vec2 p = vPx;
  float L = vHalf.x, W = vHalf.y;
  float d;
  if (vShape == 1) d = length(p) - min(L, W);
  else if (vShape == 2) d = (abs(p.x) / L + abs(p.y) / W - 1.0) * W;
  else if (vShape == 3) { float k = (L - p.x) / (2.0 * L); d = max(-p.x - L, abs(p.y) - k * W * 2.0) * 0.8; }
  else if (vShape == 4) { float R = L * 0.78; d = abs(length(p) - R) - L * 0.2; }
  else if (vShape == 5) d = min(sdBox(p, vec2(L, L * 0.24)), sdBox(p, vec2(L * 0.24, L)));
  else if (vShape == 6) { float a = atan(p.y, p.x); d = (length(p) - L * mix(0.42, 1.0, pow(0.5 + 0.5 * cos(5.0 * a), 3.0))) * 0.6; }
  else if (vShape == 7) d = heartDist(vec2(p.y, -p.x) / L) * L;
  else if (vShape == 8) d = min(sdSeg(p, vec2(-L * 0.45, -L * 0.8), vec2(L * 0.45, 0.0)), sdSeg(p, vec2(L * 0.45, 0.0), vec2(-L * 0.45, L * 0.8))) - L * 0.18;
  else if (vShape == 9) { vec2 k = vec2(-0.866025, 0.5); vec2 h = abs(p); h -= 2.0 * min(dot(k, h), 0.0) * k; h -= vec2(clamp(h.x, -0.57735 * L, 0.57735 * L), L); d = length(h) * sign(h.y); }
  else d = length(vec2(max(abs(p.x) - max(L - W, 0.0), 0.0), p.y)) - W;

  float aa = max(fwidth(d), 0.35);
  float cover = 1.0 - smoothstep(-aa, aa, d);
  if (uGlow > 0.0) cover = max(cover, uGlow * 0.55 * exp(-max(d, 0.0) / max(W * 1.8, 1.5)));
  float a = cover * smoothstep(0.08, 0.3, vLight) * uAlpha;
  if (a < 0.01) discard;

  vec3 col;
  if (uSwN > 0) {
    float k = uSwWheel == 1 ? vWheel : vHue;
    int i = int(clamp(k, 0.0, 0.9999) * float(uSwN));
    col = uSw[0];
    for (int j = 1; j < 6; j++) if (j == i) col = uSw[j];
  }
  else if (uRainbow == 1) col = hsv(vWheel);
  else col = vHue < uMid ? mix(uC0, uC1, vHue / uMid) : mix(uC1, uC2, (vHue - uMid) / (1.0 - uMid));
  outColor = vec4(col * a, a);
}`;
