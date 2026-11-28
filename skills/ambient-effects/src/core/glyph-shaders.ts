// Shaders for the glyph layer: one instanced quad per grid cell. The vertex shader works out how
// lit the cell is (wind gusts, water rings, falling rain, the mouse trail and click rings), which
// character or shape it shows and which way it faces; a dark cell collapses to nothing so the
// fragment shader only runs where something shows. Written for this kit from our own description.

export const GLYPH_VS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uCanvas;      // CSS px
uniform vec2 uCell;        // cell size, CSS px
uniform int uCols;
uniform float uT;          // wind clock, seconds
uniform uint uSeed;
uniform int uField;        // 0 wind, 1 water, 2 rain
uniform int uMark;         // 0 glyph, 1 dot, 2 stroke, 3 shape
uniform float uFill;       // 0..1, share of the pane the gusts reach
uniform float uFlick;      // character steps per second
uniform float uGlyphs;     // characters in the atlas
uniform float uRest;       // light everywhere, 0..1
uniform float uSpeed;      // wind travel / rain fall multiplier
uniform vec4 uRain;        // column share, min speed, max speed, streak length (CSS px)
uniform vec4 uCalm;        // centre (CSS px), radii (CSS px); rx 0 = none
uniform float uCalmK;      // strength inside the calm zone
uniform float uReveal;
uniform int uTapCount;
uniform vec4 uTap[14];     // x, y, age, force (negative = heart)
uniform float uTapSpeed;   // ring speed, CSS px per second
uniform int uWakeCount;
uniform vec4 uWakeA[48];   // mid x, y, dir x, y
uniform vec3 uWakeB[48];   // half length, warmth, radius

out vec2 vUv;
out float vLight;
out float vTint;
flat out float vGlyph;
flat out float vAngle;
flat out float vShape;

uint mixu(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v.x ^ v.y ^ v.z;
}
float rnd(ivec3 p) { return float(mixu(uvec3(p) ^ uvec3(uSeed, uSeed * 7u, uSeed * 13u)) & 0xffffffu) / 16777215.0; }

float vnoise(vec2 p, int k) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  ivec2 c = ivec2(i);
  float a = rnd(ivec3(c, k)), b = rnd(ivec3(c + ivec2(1, 0), k));
  float d = rnd(ivec3(c + ivec2(0, 1), k)), e = rnd(ivec3(c + ivec2(1, 1), k));
  return mix(mix(a, b, u.x), mix(d, e, u.x), u.y);
}
float fbm(vec2 p, int k) {
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  return 0.55 * vnoise(p, k) + 0.3 * vnoise(r * p * 2.03 + 5.1, k + 1) + 0.15 * vnoise(r * r * p * 4.1 + 1.7, k + 2);
}

// A heart outline in a unit box (y up): a diamond with two round lobes.
float heartDist(vec2 p) {
  p.x = abs(p.x);
  vec2 q = vec2(p.x + p.y + 0.07, p.y - p.x + 0.07) * 0.70710678; // into the diamond's frame
  vec2 b = abs(q) - vec2(0.5);
  float box = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0);
  float lobe = length(p - vec2(0.3536, 0.2836)) - 0.5;
  return min(box, lobe);
}

void main() {
  int id = gl_InstanceID;
  int col = id % uCols, row = id / uCols;
  vec2 c = (vec2(col, row) + 0.5) * uCell;
  float t = uT;
  float L = uRest;
  float tint = 0.0;
  vec2 flow = vec2(1.0, 0.0);
  float drift = 0.0; // rows a rain column has moved (characters ride the streak)

  if (uField == 0) {
    // wind: broad soft gusts that travel left to right on a slight diagonal, bend and curl
    vec2 dir = normalize(vec2(1.0, 0.36));
    vec2 dn = vec2(-dir.y, dir.x);
    // gusts are longer along the wind than across it
    vec2 p = vec2(dot(c, dir) / 380.0, dot(c, dn) / 210.0);
    vec2 q = p - vec2(t * 0.075 * uSpeed, 0.0);
    vec2 w = vec2(vnoise(q * 0.6 + vec2(3.1, 7.7) + t * 0.03, 11), vnoise(q * 0.6 + vec2(9.2, 1.3) - t * 0.025, 12)) - 0.5;
    q += w * 1.3;
    float g = fbm(q, 1);
    float thr = mix(0.70, 0.42, clamp(uFill, 0.0, 1.0));
    float gust = smoothstep(thr, thr + 0.3, g);
    gust *= gust * (3.0 - 2.0 * gust);
    // thin streaks along the travel, moving a little faster than the gust
    vec2 r = vec2(dot(c, dir), dot(c, dn)) + w * 70.0;
    float s = vnoise(vec2(r.x / 110.0 - t * 0.7 * uSpeed, r.y / 6.5), 21);
    float streak = smoothstep(0.38, 0.95, s);
    L += gust * (0.22 + 1.05 * streak);
    tint = smoothstep(0.35, 0.9, gust * streak);
    flow = normalize(dir + vec2(w.x * dir.x + w.y * dn.x, w.x * dir.y + w.y * dn.y) * 3.2);
  } else if (uField == 2) {
    // rain: some columns carry a slow streak of light falling down them
    float colOn = rnd(ivec3(col, 901, 3));
    if (colOn < uRain.x) {
      float sp = mix(uRain.y, uRain.z, rnd(ivec3(col, 902, 3))) * uSpeed;
      float len = uRain.w * mix(0.6, 1.4, rnd(ivec3(col, 903, 3)));
      float span = uCanvas.y + len * 1.5;
      for (int k = 0; k < 2; k++) {
        float head = mod(t * sp + rnd(ivec3(col, 904 + k, 3)) * span, span) - len * 0.5;
        float dy = head - c.y;
        if (dy >= 0.0 && dy < len) {
          float u = 1.0 - dy / len;
          L += u * u * 0.9 + smoothstep(uCell.y * 1.5, 0.0, dy) * 0.5;
          tint = max(tint, smoothstep(uCell.y * 2.0, 0.0, dy));
        }
      }
      drift = floor(t * sp / uCell.y);
    }
  }

  // the mouse leaves a warm, short-lived trail
  for (int i = 0; i < 48; i++) {
    if (i >= uWakeCount) break;
    vec4 a = uWakeA[i];
    vec3 b = uWakeB[i];
    vec2 d = c - a.xy;
    float along = clamp(dot(d, a.zw), -b.x, b.x);
    float dist = length(d - a.zw * along);
    L += b.y * 0.5 * exp(-(dist * dist) / (b.z * b.z * 0.5));
  }

  // click rings (every third a heart) and water drips
  for (int i = 0; i < 14; i++) {
    if (i >= uTapCount) break;
    vec4 tp = uTap[i];
    float age = tp.z;
    float fade = smoothstep(0.0, 0.12, age) * pow(max(0.0, 1.0 - age / 3.4), 1.5);
    if (fade <= 0.0) continue;
    vec2 d = c - tp.xy;
    float ring;
    if (tp.w < 0.0) {
      float S = 30.0 + 34.0 * smoothstep(0.0, 0.7, age);
      float hd = abs(heartDist(vec2(d.x, -d.y) / S)) * S;
      ring = exp(-(hd * hd) / 60.0) * 1.2;
    } else {
      float R = age * uTapSpeed;
      float bw = 9.0 + age * 7.0;
      float x = (length(d) - R) / bw;
      ring = exp(-x * x) * abs(tp.w);
      if (uField == 1) { // water: a weaker ring follows the first
        float x2 = (length(d) - R * 0.62) / (bw * 0.8);
        ring += exp(-x2 * x2) * abs(tp.w) * 0.45;
      }
    }
    L += ring * fade;
    tint = max(tint, min(1.0, ring * fade * 2.0));
  }

  // the calm zone behind a card runs at a third of the strength
  if (uCalm.z > 0.0) {
    float e = length((c - uCalm.xy) / uCalm.zw);
    L *= mix(uCalmK, 1.0, smoothstep(0.75, 1.35, e));
  }
  L *= uReveal;

  // which character, shape and heading this cell shows; each cell steps at its own time
  float rate = uFlick * mix(0.7, 1.3, rnd(ivec3(col, row, 41)));
  float stepN = floor(t * rate + rnd(ivec3(col, row, 42)) * 4.0);
  int grow = row - int(drift);
  vGlyph = floor(rnd(ivec3(col, grow, 100 + int(stepN))) * uGlyphs);
  vShape = mod(floor(rnd(ivec3(col, row, 43)) * 5.0) + stepN, 5.0);
  vAngle = uField == 0 ? atan(flow.y, flow.x) : rnd(ivec3(col, row, 44)) * 6.2831853;
  if (uMark == 2) {
    // strokes facing the light catch a little more of it, so they shimmer as the flow turns
    L *= 1.25 + 0.4 * dot(flow, vec2(0.6, -0.8));
  } else if (uMark == 1) {
    L *= 1.3; // a dot covers less of its cell than a character does
  }
  vLight = min(L, 1.15);
  vTint = clamp(tint, 0.0, 1.0);

  vec2 corner = vec2(float(gl_VertexID == 1 || gl_VertexID == 2 || gl_VertexID == 4), float(gl_VertexID >= 2 && gl_VertexID != 3));
  vUv = corner;
  if (vLight < 0.012) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec2 px = c + (corner - 0.5) * uCell;
  gl_Position = vec4(px.x / uCanvas.x * 2.0 - 1.0, 1.0 - px.y / uCanvas.y * 2.0, 0.0, 1.0);
}
`;

export const GLYPH_FS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uAtlas;
uniform float uGlyphs;
uniform int uMark;
uniform vec3 uInk;
uniform vec3 uGlow;
uniform float uAA;   // one device pixel in the -1..1 cell frame
in vec2 vUv;
in float vLight;
in float vTint;
flat in float vGlyph;
flat in float vAngle;
flat in float vShape;
out vec4 outColor;

float shapeDist(vec2 p, float s) {
  if (s < 0.5) return length(p) - 0.42;                                     // circle
  if (s < 1.5) { vec2 b = abs(p) - vec2(0.27); return length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.12; } // rounded square
  if (s < 2.5) {                                                            // triangle, pointing along its heading
    vec2 q = vec2(p.y, -p.x);
    q.x = abs(q.x);
    float k = 0.8660254;
    return max(q.x * k + q.y * 0.5, -q.y) - 0.22;
  }
  if (s < 3.5) return (abs(p.x) + abs(p.y)) * 0.7071 - 0.33;               // diamond
  return abs(length(p) - 0.36) - 0.08;                                      // ring
}

void main() {
  float a;
  if (uMark == 0) {
    a = texture(uAtlas, vec2((vGlyph + vUv.x) / uGlyphs, vUv.y)).a;
  } else {
    vec2 p = (vUv - 0.5) * 2.0;
    float cs = cos(vAngle), sn = sin(vAngle);
    vec2 r = vec2(cs * p.x + sn * p.y, -sn * p.x + cs * p.y);
    float d;
    float shade = 1.0;
    if (uMark == 1) d = length(p) - 0.3;
    else if (uMark == 2) {
      vec2 q = vec2(r.x - clamp(r.x, -0.66, 0.66), r.y);
      d = length(q) - 0.16;
      shade = 0.75 + 0.6 * smoothstep(-0.66, 0.66, r.x); // the head of the stroke is brighter
    } else d = shapeDist(r, vShape);
    a = (1.0 - smoothstep(-uAA, uAA, d)) * shade;
  }
  float alpha = clamp(a * vLight * 0.85, 0.0, 1.0);
  vec3 col = mix(uInk, uGlow, vTint * 0.75);
  outColor = vec4(col * alpha, alpha);
}
`;
