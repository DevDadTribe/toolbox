function T(){return typeof window>"u"||!window.matchMedia?!0:window.matchMedia("(forced-colors: active)").matches||window.matchMedia("(prefers-contrast: more)").matches}function E(){return typeof window>"u"||!window.matchMedia?!0:window.matchMedia("(prefers-reduced-motion: reduce)").matches}var O='a,button,input,textarea,select,label,summary,[contenteditable],[draggable="true"],[tabindex],[role="button"],[role="link"],[role="checkbox"],[role="radio"],[role="switch"],[role="tab"],[role="menuitem"],[role="option"],[role="slider"],[role="textbox"],[role="combobox"]';function A(s,e){if(!(s instanceof Element))return!1;let i=s.closest(O);return!!i&&e.contains(i)}var U=/swiftshader|llvmpipe|warp|basic render|software/i;function M(s){let e=null;try{e=s.getContext("webgl2",{alpha:!0,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:!1,powerPreference:"low-power",failIfMajorPerformanceCaveat:!0})}catch{e=null}if(!e)return"no-webgl2";let i="";try{let t=e.getExtension("WEBGL_debug_renderer_info");i=String(t?e.getParameter(t.UNMASKED_RENDERER_WEBGL):e.getParameter(e.RENDERER))}catch{i=""}if(U.test(i))return"software-renderer";let r=!!e.getExtension("KHR_parallel_shader_compile");return{gl:e,parallel:r}}function C(s,e,i){let r=s.createShader(s.VERTEX_SHADER),t=s.createShader(s.FRAGMENT_SHADER),a=s.createProgram();return!r||!t||!a?null:(s.shaderSource(r,e),s.shaderSource(t,i),s.compileShader(r),s.compileShader(t),s.attachShader(a,r),s.attachShader(a,t),s.linkProgram(a),{program:a,vs:r,fs:t})}function L(s,e,i,r,t){let a=i?s.getExtension("KHR_parallel_shader_compile"):null,n=performance.now();return new Promise(o=>{let u=()=>{if(s.isContextLost())return o("shader-link-failed");if(a&&e.some(c=>!s.getProgramParameter(c.program,a.COMPLETION_STATUS_KHR))){if(performance.now()-n>r)return o("shader-link-timeout");setTimeout(u,50);return}for(let l of e)if(!s.getProgramParameter(l.program,s.LINK_STATUS))return t?.((s.getProgramInfoLog(l.program)||"")+`
`+(s.getShaderInfoLog(l.vs)||"")+`
`+(s.getShaderInfoLog(l.fs)||"")),o("shader-link-failed");o(!0)};u()})}function R(s,e){let i=s.createTexture();return s.bindTexture(s.TEXTURE_2D,i),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,e),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MAG_FILTER,e),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE),i}var G=`#version 300 es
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
`,F=`#version 300 es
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
`;var m=48,H=2.4,v=6,g=3.6,w=class{constructor(e){this.o=e;this.wakes=[];this.taps=[];this.lastX=NaN;this.lastY=NaN;this.lastT=0;this.speed=0;this.clicks=0;this.off=[];let i=a=>{a.pointerType==="mouse"&&(this.o.onWake(),this.move(a.clientX,a.clientY,a.timeStamp/1e3))},r=a=>{if(this.o.onWake(),a.button!==0||a.pointerType!=="mouse"||A(a.target,this.o.clickTarget))return;let n=this.o.rect();this.clicks++;let o=this.o.heartEvery??3,u=o>0&&this.clicks%o===0;this.tap(a.clientX-n.left,a.clientY-n.top,u?-1.15:1,a.timeStamp/1e3)},t=()=>this.o.onWake();window.addEventListener("pointermove",i,{passive:!0}),this.o.clickTarget.addEventListener("pointerdown",r),window.addEventListener("keydown",t,{passive:!0}),this.off.push(()=>window.removeEventListener("pointermove",i),()=>this.o.clickTarget.removeEventListener("pointerdown",r),()=>window.removeEventListener("keydown",t))}destroy(){for(let e of this.off)e();this.off=[]}tap(e,i,r,t){this.taps.push({x:e,y:i,t0:t,force:r}),this.taps.length>v&&this.taps.splice(0,this.taps.length-v)}move(e,i,r){if(Number.isNaN(this.lastX)){this.lastX=e,this.lastY=i,this.lastT=r,this.speed=0;return}let t=r-this.lastT;if(t>.25){this.lastX=e,this.lastY=i,this.lastT=r,this.speed=0;return}let a=e-this.lastX,n=i-this.lastY,o=Math.hypot(a,n);if(o<18||t<.035)return;let u=o/Math.max(t,.001),l=1-Math.exp(-t/.08);this.speed+=(u-this.speed)*l;let c=Math.min(1,Math.max(0,(this.speed-60)/740)),d=c*c*(3-2*c)*(this.o.stirAmount??1)*o/(o+90),f=this.o.rect();d>=.04&&(this.wakes.push({mx:(this.lastX+e)/2-f.left,my:(this.lastY+i)/2-f.top,dx:a/o,dy:n/o,half:o/2,force:d,t0:r}),this.wakes.length>m&&this.wakes.splice(0,this.wakes.length-m)),this.lastX=e,this.lastY=i,this.lastT=r}prune(e){return this.taps=this.taps.filter(i=>e-i.t0<g),this.wakes=this.wakes.filter(i=>e-i.t0<H),{taps:this.taps.length>0,wakes:this.wakes.length>0}}pack(e,i,r,t){for(let n=0;n<this.taps.length;n++){let o=this.taps[n];i.set([o.x,o.y,e-o.t0,o.force],n*4)}let a=this.wakes.length;for(let n=0;n<a;n++){let o=this.wakes[n],u=Math.max(0,e-o.t0),l=o.force*Math.min(1,(n+1+m-a)/8)*(1-Math.exp(-u/.05))*Math.exp(-u/.65);r.set([o.mx,o.my,o.dx,o.dy],n*4),t.set([o.half,l,50+40*u],n*3)}return{taps:this.taps.length,wakes:a}}};var b=class{constructor(e,i){this.o=e;this.wind=0;this.reveal=0;this.resume=1;this.calm=0;this.slowed=!1;this.asleep=!1;this.hidden=!1;this.firstDraw=-1;this.lateFlags=[];this.stallRun=0;this.slowStrikes=0;this.fadeMs=6e4;this.resumeStart=-1;this.fence=null;this.fenceBehind=0;this.frameNo=0;this.lastInteraction=i}wake(e){this.lastInteraction=e,(this.asleep||this.calm>0)&&(this.resumeStart=e,this.resume=0),this.asleep=!1}cadence(e){return e?10:this.slowed?83:40}step(e,i,r){this.firstDraw<0&&(this.firstDraw=e);let t=Math.min(i,.25),a=Math.min(1,(e-this.firstDraw)/this.o.revealS);if(this.reveal=a*a*(3-2*a),this.resumeStart>=0){let l=Math.min(1,(e-this.resumeStart)/this.o.resumeEaseS);this.resume=l*l*(3-2*l),l>=1&&(this.resumeStart=-1)}let n=e-this.lastInteraction,o=Math.min(1,Math.max(0,(n-this.o.idleSleepS)/this.o.calmEaseS));this.calm=o*o*(3-2*o);let u=t*this.reveal*this.resume*(1-this.calm);return this.wind+=u,this.calm>=1&&!r&&(this.asleep=!0),u}observe(e,i){this.frameNo++;let r=i>17;this.fence&&(e.getSyncParameter(this.fence,e.SYNC_STATUS)===e.UNSIGNALED?(this.fenceBehind++,this.fenceBehind>=2&&(r=!0)):(this.fenceBehind=0,e.deleteSync(this.fence),this.fence=null)),!this.fence&&this.frameNo%4===0&&(this.fence=e.fenceSync(e.SYNC_GPU_COMMANDS_COMPLETE,0)),this.lateFlags.push(r),this.lateFlags.length>10&&this.lateFlags.shift();let t=this.lateFlags.filter(Boolean).length;t>=5?(this.slowed?this.slowStrikes++:(this.slowed=!0,this.slowStrikes=1),this.lateFlags=[],this.slowStrikes>=2&&this.fadeOut()):t===0&&this.lateFlags.length===10&&(this.slowed=!1),this.stallRun=i>50?this.stallRun+1:0,this.stallRun>=3&&this.fadeOut()}fadeOut(){this.lateFlags=[],this.stallRun=0,this.slowStrikes=0;let e=this.fadeMs;this.fadeMs=Math.min(48e4,this.fadeMs*2),this.o.onFade(e)}injectLate(e,i){for(let r=0;r<i;r++)this.observe(e,30)}};var p=null;function x(s){if(!p){let i=document.createElement("canvas");i.width=1,i.height=1,p=i.getContext("2d",{willReadFrequently:!0})}if(!p)return[.5,.5,.5];p.clearRect(0,0,1,1),p.fillStyle="#000",p.fillStyle=s,p.fillRect(0,0,1,1);let e=p.getImageData(0,0,1,1).data;return[e[0]/255,e[1]/255,e[2]/255]}function _(s){if(s!=="auto")return s==="dark";let e=document.documentElement,i=e.getAttribute("data-mode")||e.getAttribute("data-theme");return i==="dark"?!0:i==="light"?!1:e.classList.contains("dark")?!0:e.classList.contains("light")?!1:!!window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches}function W(s){let e=window.matchMedia?window.matchMedia("(prefers-color-scheme: dark)"):null,i=new MutationObserver(s);return i.observe(document.documentElement,{attributes:!0,attributeFilter:["data-mode","data-theme","class","style"]}),e?.addEventListener("change",s),()=>{i.disconnect(),e?.removeEventListener("change",s)}}function P(s,e){if(e)return x(e);let i=getComputedStyle(s).color||"rgb(128,128,128)";return x(i)}function D(s){let e=getComputedStyle(s).fontFamily;return e&&e.trim()?e:"ui-monospace, Menlo, Consolas, monospace"}var z={wind:0,water:1,rain:2},X={glyph:0,dot:1,stroke:2,shape:3},q={mixed:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",letters:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",figured:"0101010101010101010101010101aex",binary:"01",hex:"0123456789ABCDEF"},V={x:.5,y:.42,rx:300,ry:170},I={dark:"#7c9cff",light:"#3d63e6"},Y=8;function B(s,e){if(s!==void 0)return typeof s=="string"?s:e?s.dark:s.light}function y(s,e,i){let r=(Math.imul(s|0,668265261)^Math.imul(e|0,374761393)^i)>>>0;return r=Math.imul(r^r>>>15,2246822507)>>>0,r=Math.imul(r^r>>>13,3266489909)>>>0,((r^r>>>16)>>>0)/4294967296}var k=class{constructor(e){this.status=e}destroy(){}wake(){}redraw(){}advance(){}seek(){}tap(){}setCalm(){}stats(){return{status:this.status,cols:0,rows:0,frames:0,avgDrawMs:0,avgGpuMs:-1,cadenceMs:0,windTime:0,taps:0,wakes:0}}};function N(s){try{return T()?new k("forced-colors"):new S(s)}catch{return new k("mount-error")}}var K=["uCanvas","uCell","uCols","uT","uSeed","uField","uMark","uFill","uFlick","uGlyphs","uRest","uSpeed","uRain","uCalm","uCalmK","uReveal","uTapCount","uTap","uTapSpeed","uWakeCount","uWakeA","uWakeB","uAtlas","uInk","uGlow","uAA"],S=class{constructor(e){this.o=e;this.status="mounting";this.prog=null;this.u={};this.vao=null;this.atlas=null;this.glyphCount=1;this.cols=0;this.rows=0;this.cellW=6.5;this.cellH=13;this.dpr=1;this.cssW=0;this.cssH=0;this.hand=null;this.ink=[.5,.5,.5];this.glow=[.4,.5,1];this.tapBuf=new Float32Array(56);this.wakeA=new Float32Array(m*4);this.wakeB=new Float32Array(m*3);this.pointerAt=-1/0;this.timer=0;this.lastNow=-1;this.lastFrameAt=-1/0;this.cadenceMs=40;this.userTapUntil=-1;this.destroyed=!1;this.paused=!1;this.manual=!1;this.faded=!1;this.ready=!1;this.frames=0;this.drawMs=[];this.resizeTimer=0;this.cleanups=[];this.still=E(),this.seed=(e.seed??crypto.getRandomValues(new Uint32Array(1))[0])>>>0;let i=e.host;getComputedStyle(i).position==="static"&&(i.style.position="relative"),this.wrap=document.createElement("div"),this.wrap.className="ambient-layer",this.wrap.setAttribute("aria-hidden","true"),Object.assign(this.wrap.style,{position:"absolute",inset:"0",pointerEvents:"none",overflow:"hidden",contain:"strict",zIndex:String(e.zIndex??0),opacity:"0",transition:"opacity 500ms ease"}),this.canvas=document.createElement("canvas"),Object.assign(this.canvas.style,{position:"absolute",inset:"0",width:"100%",height:"100%",display:"block"}),this.wrap.appendChild(this.canvas),i.insertBefore(this.wrap,i.firstChild),this.power=new b({idleSleepS:e.idleSleepS??180,calmEaseS:8,resumeEaseS:3,revealS:3,pauseOnBlur:e.pauseOnBlur??!1,onFade:o=>this.fadeFor(o)},performance.now()/1e3);let r=M(this.canvas);if(typeof r=="string"){this.refuse(r);return}this.gl=r.gl;let t=this.gl,a=C(t,G,F);if(!a){this.refuse("shader-link-failed");return}let n=o=>{o.preventDefault(),this.wrap.style.opacity="0",this.destroy()};this.canvas.addEventListener("webglcontextlost",n),this.cleanups.push(()=>this.canvas.removeEventListener("webglcontextlost",n)),L(t,[a],r.parallel,2e4,o=>console.warn("[ambient] glyph shader",o)).then(o=>{if(!this.destroyed){if(o!==!0){this.refuse(o);return}this.prog=a.program;for(let u of K)this.u[u]=t.getUniformLocation(this.prog,u);if(this.vao=t.createVertexArray(),this.atlas=R(t,t.LINEAR),this.ready=!0,this.readTheme(),this.rebuild(),this.cols===0){this.refuse("grid-too-small");return}this.wire(),this.still?(this.status="still",this.power.reveal=1,this.power.wind=12+this.seed%97,this.drawFrame(performance.now()/1e3,0,!0)):(this.status="running",this.schedule()),this.wrap.style.opacity=this.opacityCss(),this.o.onStatus?.(this.status)}})}destroy(){if(!this.destroyed){this.destroyed=!0,this.status="destroyed",clearTimeout(this.timer),clearTimeout(this.resizeTimer),this.hand?.destroy();for(let e of this.cleanups)e();this.cleanups=[];try{let e=this.gl;e&&(e.deleteTexture(this.atlas),e.deleteVertexArray(this.vao),e.deleteProgram(this.prog),e.getExtension("WEBGL_lose_context")?.loseContext())}catch{}this.wrap.remove(),this.o.onStatus?.(this.status)}}wake(){this.onWake()}redraw(){this.ready&&!this.destroyed&&this.drawFrame(performance.now()/1e3,0,!0)}advance(e){this.ready&&(this.power.reveal=1,this.power.wind+=Math.max(0,e),this.drawFrame(performance.now()/1e3,0,!0))}seek(e){this.ready&&(this.manual=!0,clearTimeout(this.timer),this.power.reveal=1,this.power.wind=Math.max(0,Number.isFinite(e)?e:0),this.drawFrame(performance.now()/1e3,0,!0))}tap(e,i,r=1){this.hand&&(this.hand.tap(e,i,r,performance.now()/1e3),this.userTapUntil=performance.now()/1e3+g,this.onWake())}setCalm(e){this.o.calm=e,(this.still||this.power.asleep||this.manual)&&this.redraw()}stats(){let e=this.drawMs.length;return{status:this.status,cols:this.cols,rows:this.rows,frames:this.frames,avgDrawMs:e?this.drawMs.reduce((i,r)=>i+r,0)/e:0,avgGpuMs:-1,cadenceMs:this.cadenceMs,windTime:this.power.wind,taps:this.hand?.taps.length??0,wakes:this.hand?.wakes.length??0}}refuse(e){this.status=e,this.destroyed=!0,clearTimeout(this.timer);for(let i of this.cleanups)i();this.cleanups=[],this.wrap.remove(),this.o.onStatus?.(e)}opacityCss(){return String(Math.min(.9,Math.min(.3,this.o.strength??.22)*3))}mark(){return this.o.mark??"glyph"}readTheme(){let e=_(this.o.theme??"auto");this.ink=P(this.o.host,B(this.o.color,e)),this.glow=x(B(this.o.glow,e)??(e?I.dark:I.light))}buildAtlas(){let e=this.gl,i=Array.from(this.mark()==="glyph"?this.o.charset||q.mixed:" ");this.glyphCount=i.length;let r=Math.max(2,Math.round(this.cellW*this.dpr)),t=Math.max(2,Math.round(this.cellH*this.dpr)),a=document.createElement("canvas");a.width=r*i.length,a.height=t;let n=a.getContext("2d");n&&(n.clearRect(0,0,a.width,a.height),n.fillStyle="#fff",n.textAlign="center",n.textBaseline="middle",n.font=`${(this.o.fontSizeCss??9)*this.dpr}px ${D(this.o.host)}`,i.forEach((o,u)=>n.fillText(o,u*r+r/2,t/2+.5*this.dpr)),e.bindTexture(e.TEXTURE_2D,this.atlas),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,a))}wire(){let e=this.o.host;if(!this.still){this.hand=new w({clickTarget:e,rect:()=>this.canvas.getBoundingClientRect(),onWake:()=>this.onWake(),heartEvery:this.o.heartEvery??3});let t=()=>{this.userTapUntil=performance.now()/1e3+g};e.addEventListener("pointerdown",t,{passive:!0});let a=n=>{n.pointerType==="mouse"&&(this.pointerAt=performance.now()/1e3)};window.addEventListener("pointermove",a,{passive:!0}),this.cleanups.push(()=>e.removeEventListener("pointerdown",t),()=>window.removeEventListener("pointermove",a))}let i=new ResizeObserver(()=>{clearTimeout(this.resizeTimer),this.resizeTimer=window.setTimeout(()=>this.rebuild(),150)});i.observe(e),this.cleanups.push(()=>i.disconnect()),this.cleanups.push(W(()=>{this.readTheme(),this.buildAtlas(),this.redraw()}));let r=()=>{let t=document.visibilityState!=="visible"||(this.o.pauseOnBlur??!1)&&!document.hasFocus();t&&!this.paused?(this.paused=!0,clearTimeout(this.timer),this.status==="running"&&(this.status="hidden",this.o.onStatus?.(this.status))):!t&&this.paused&&(this.paused=!1,this.lastNow=-1,this.status==="hidden"&&(this.status="running",this.o.onStatus?.(this.status)),this.schedule())};document.addEventListener("visibilitychange",r),window.addEventListener("focus",r),window.addEventListener("blur",r),this.cleanups.push(()=>{document.removeEventListener("visibilitychange",r),window.removeEventListener("focus",r),window.removeEventListener("blur",r)})}rebuild(){if(!this.ready||this.destroyed)return;let e=this.o.host.clientWidth,i=this.o.host.clientHeight;if(e<40||i<40){this.cols=0,this.rows=0;return}this.dpr=Math.min(2,Math.max(1,window.devicePixelRatio||1)),this.cssW=e,this.cssH=i,this.canvas.width=Math.round(e*this.dpr),this.canvas.height=Math.round(i*this.dpr);let r=this.mark()==="glyph",t=Math.max(3,this.o.cellCss??(r?6.5:10)),a=this.o.cellAspect??(r?2:1);for(;e/t*(i/(t*a))>9e4;)t*=1.15;this.cellW=t,this.cellH=t*a,this.cols=Math.ceil(e/this.cellW),this.rows=Math.ceil(i/this.cellH),this.buildAtlas(),(this.still||this.power.asleep||this.manual)&&this.redraw()}onWake(){if(this.destroyed||this.still)return;let e=this.power.asleep;this.power.wake(performance.now()/1e3),e&&!this.paused&&!this.faded&&(this.status="running",this.o.onStatus?.(this.status),this.schedule())}schedule(){if(this.destroyed||this.paused||this.faded||this.still||this.manual||!this.ready)return;clearTimeout(this.timer);let e=Math.max(0,this.lastFrameAt+this.cadenceMs-performance.now());this.timer=window.setTimeout(()=>this.tick(performance.now()/1e3),e)}tick(e){if(this.destroyed||this.paused||this.faded||this.manual)return;let i=this.lastNow<0?0:e-this.lastNow;this.lastNow=e,this.lastFrameAt=performance.now();let r=performance.now(),t=this.drawFrame(e,i,!1),a=performance.now()-r;this.drawMs.push(a),this.drawMs.length>50&&this.drawMs.shift(),this.power.observe(this.gl,a);let n=e-this.pointerAt<1.5;if(this.cadenceMs=this.power.slowed?83:e<this.userTapUntil?16:n?20:40,this.power.asleep&&!t){this.status="asleep",this.o.onStatus?.(this.status);return}this.schedule()}packDrips(e,i){let r=this.o.drip??2.6;if((this.o.field??"wind")!=="water"||r<=0)return i;let t=i,a=3.4;for(let n=Math.floor((e-a)/r)-1;n<=Math.floor(e/r)&&t<v+Y;n++){if(n<0)continue;let o=n*r+y(n,1,this.seed)*r*.4,u=e-o;if(u<0||u>=a)continue;let l=(.06+.88*y(n,2,this.seed))*this.cssW,c=(.06+.88*y(n,3,this.seed))*this.cssH;this.tapBuf.set([l,c,u,.55+.25*y(n,4,this.seed)],t*4),t++}return t}drawFrame(e,i,r){let t=this.gl;if(!this.ready||this.cols===0||t.isContextLost())return!1;let a=!1,n=0,o=0;if(this.hand&&!this.manual){let f=this.hand.prune(e);a=f.taps||f.wakes,{taps:n,wakes:o}=this.hand.pack(e,this.tapBuf,this.wakeA,this.wakeB)}r||this.power.step(e,i,a);let u=this.power.wind;n=this.packDrips(u,n);let l=this.o,c=this.mark();t.viewport(0,0,this.canvas.width,this.canvas.height),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA),t.useProgram(this.prog);let h=this.u;t.uniform2f(h.uCanvas,this.cssW,this.cssH),t.uniform2f(h.uCell,this.cellW,this.cellH),t.uniform1i(h.uCols,this.cols),t.uniform1f(h.uT,u),t.uniform1ui(h.uSeed,this.seed),t.uniform1i(h.uField,z[l.field??"wind"]),t.uniform1i(h.uMark,X[c]),t.uniform1f(h.uFill,l.fill??.55),t.uniform1f(h.uFlick,l.flick??1),t.uniform1f(h.uGlyphs,this.glyphCount),t.uniform1f(h.uRest,l.rest??0),t.uniform1f(h.uSpeed,l.speed??1),t.uniform4f(h.uRain,l.density??.22,16,46,l.rainLength??160);let d=l.calm===void 0?V:l.calm;return d?t.uniform4f(h.uCalm,d.x*this.cssW,d.y*this.cssH,Math.max(1,d.rx),Math.max(1,d.ry)):t.uniform4f(h.uCalm,0,0,0,0),t.uniform1f(h.uCalmK,l.calmStrength??.33),t.uniform1f(h.uReveal,this.power.reveal),t.uniform1i(h.uTapCount,n),n&&t.uniform4fv(h.uTap,this.tapBuf,0,n*4),t.uniform1f(h.uTapSpeed,l.tapSpeed??170),t.uniform1i(h.uWakeCount,o),o&&(t.uniform4fv(h.uWakeA,this.wakeA,0,o*4),t.uniform3fv(h.uWakeB,this.wakeB,0,o*3)),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,this.atlas),t.uniform1i(h.uAtlas,0),t.uniform3fv(h.uInk,this.ink),t.uniform3fv(h.uGlow,this.glow),t.uniform1f(h.uAA,2/Math.max(2,Math.min(this.cellW,this.cellH)*this.dpr)),t.bindVertexArray(this.vao),t.drawArraysInstanced(t.TRIANGLES,0,6,this.cols*this.rows),t.bindVertexArray(null),this.frames++,a}fadeFor(e){this.destroyed||(this.faded=!0,this.status="faded",this.o.onStatus?.(this.status),this.wrap.style.opacity="0",clearTimeout(this.timer),window.setTimeout(()=>{this.destroyed||(this.faded=!1,this.lastNow=-1,this.wrap.style.opacity=this.opacityCss(),this.status="running",this.o.onStatus?.(this.status),this.schedule())},e))}};function ue(s,e={}){return N({host:s,charset:"0123456789ABCDEF",flick:.6,...e,field:"rain"})}export{ue as mountGlyphRain};
