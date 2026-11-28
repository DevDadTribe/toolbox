"use strict";var Ambient=(()=>{var le=Object.defineProperty;var Fe=Object.getOwnPropertyDescriptor;var Ge=Object.getOwnPropertyNames;var ze=Object.prototype.hasOwnProperty;var Pe=(t,e)=>{for(var s in e)le(t,s,{get:e[s],enumerable:!0})},Oe=(t,e,s,i)=>{if(e&&typeof e=="object"||typeof e=="function")for(let a of Ge(e))!ze.call(t,a)&&a!==s&&le(t,a,{get:()=>e[a],enumerable:!(i=Fe(e,a))||i.enumerable});return t};var Be=t=>Oe(le({},"__esModule",{value:!0}),t);var Qe={};Pe(Qe,{CHARSETS:()=>C,PRESETS:()=>fe,mountAmbient:()=>We,mountCursorFlashlight:()=>j,mountFlowField:()=>Y,mountGlyphRain:()=>X,mountGlyphWater:()=>N,mountGlyphWind:()=>R,mountHaloField:()=>c,presetByName:()=>se,scatter:()=>ae});function z(){return typeof window>"u"||!window.matchMedia?!0:window.matchMedia("(forced-colors: active)").matches||window.matchMedia("(prefers-contrast: more)").matches}function P(){return typeof window>"u"||!window.matchMedia?!0:window.matchMedia("(prefers-reduced-motion: reduce)").matches}var _e='a,button,input,textarea,select,label,summary,[contenteditable],[draggable="true"],[tabindex],[role="button"],[role="link"],[role="checkbox"],[role="radio"],[role="switch"],[role="tab"],[role="menuitem"],[role="option"],[role="slider"],[role="textbox"],[role="combobox"]';function ve(t,e){if(!(t instanceof Element))return!1;let s=t.closest(_e);return!!s&&e.contains(s)}var De=/swiftshader|llvmpipe|warp|basic render|software/i;function K(t){let e=null;try{e=t.getContext("webgl2",{alpha:!0,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:!1,powerPreference:"low-power",failIfMajorPerformanceCaveat:!0})}catch{e=null}if(!e)return"no-webgl2";let s="";try{let a=e.getExtension("WEBGL_debug_renderer_info");s=String(a?e.getParameter(a.UNMASKED_RENDERER_WEBGL):e.getParameter(e.RENDERER))}catch{s=""}if(De.test(s))return"software-renderer";let i=!!e.getExtension("KHR_parallel_shader_compile");return{gl:e,parallel:i}}function Z(t,e,s){let i=t.createShader(t.VERTEX_SHADER),a=t.createShader(t.FRAGMENT_SHADER),r=t.createProgram();return!i||!a||!r?null:(t.shaderSource(i,e),t.shaderSource(a,s),t.compileShader(i),t.compileShader(a),t.attachShader(r,i),t.attachShader(r,a),t.linkProgram(r),{program:r,vs:i,fs:a})}function $(t,e,s,i,a){let r=s?t.getExtension("KHR_parallel_shader_compile"):null,o=performance.now();return new Promise(n=>{let d=()=>{if(t.isContextLost())return n("shader-link-failed");if(r&&e.some(l=>!t.getProgramParameter(l.program,r.COMPLETION_STATUS_KHR))){if(performance.now()-o>i)return n("shader-link-timeout");setTimeout(d,50);return}for(let u of e)if(!t.getProgramParameter(u.program,t.LINK_STATUS))return a?.((t.getProgramInfoLog(u.program)||"")+`
`+(t.getShaderInfoLog(u.vs)||"")+`
`+(t.getShaderInfoLog(u.fs)||"")),n("shader-link-failed");n(!0)};d()})}function ge(t,e){let s=t.createTexture();return t.bindTexture(t.TEXTURE_2D,s),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,e),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,e),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),s}var O=48,Ie=2.4,B=6,_=3.6,E=class{constructor(e){this.o=e;this.wakes=[];this.taps=[];this.lastX=NaN;this.lastY=NaN;this.lastT=0;this.speed=0;this.clicks=0;this.off=[];let s=r=>{r.pointerType==="mouse"&&(this.o.onWake(),this.move(r.clientX,r.clientY,r.timeStamp/1e3))},i=r=>{if(this.o.onWake(),r.button!==0||r.pointerType!=="mouse"||ve(r.target,this.o.clickTarget))return;let o=this.o.rect();this.clicks++;let n=this.o.heartEvery??3,d=n>0&&this.clicks%n===0;this.tap(r.clientX-o.left,r.clientY-o.top,d?-1.15:1,r.timeStamp/1e3)},a=()=>this.o.onWake();window.addEventListener("pointermove",s,{passive:!0}),this.o.clickTarget.addEventListener("pointerdown",i),window.addEventListener("keydown",a,{passive:!0}),this.off.push(()=>window.removeEventListener("pointermove",s),()=>this.o.clickTarget.removeEventListener("pointerdown",i),()=>window.removeEventListener("keydown",a))}destroy(){for(let e of this.off)e();this.off=[]}tap(e,s,i,a){this.taps.push({x:e,y:s,t0:a,force:i}),this.taps.length>B&&this.taps.splice(0,this.taps.length-B)}move(e,s,i){if(Number.isNaN(this.lastX)){this.lastX=e,this.lastY=s,this.lastT=i,this.speed=0;return}let a=i-this.lastT;if(a>.25){this.lastX=e,this.lastY=s,this.lastT=i,this.speed=0;return}let r=e-this.lastX,o=s-this.lastY,n=Math.hypot(r,o);if(n<18||a<.035)return;let d=n/Math.max(a,.001),u=1-Math.exp(-a/.08);this.speed+=(d-this.speed)*u;let l=Math.min(1,Math.max(0,(this.speed-60)/740)),w=l*l*(3-2*l)*(this.o.stirAmount??1)*n/(n+90),b=this.o.rect();w>=.04&&(this.wakes.push({mx:(this.lastX+e)/2-b.left,my:(this.lastY+s)/2-b.top,dx:r/n,dy:o/n,half:n/2,force:w,t0:i}),this.wakes.length>O&&this.wakes.splice(0,this.wakes.length-O)),this.lastX=e,this.lastY=s,this.lastT=i}prune(e){return this.taps=this.taps.filter(s=>e-s.t0<_),this.wakes=this.wakes.filter(s=>e-s.t0<Ie),{taps:this.taps.length>0,wakes:this.wakes.length>0}}pack(e,s,i,a){for(let o=0;o<this.taps.length;o++){let n=this.taps[o];s.set([n.x,n.y,e-n.t0,n.force],o*4)}let r=this.wakes.length;for(let o=0;o<r;o++){let n=this.wakes[o],d=Math.max(0,e-n.t0),u=n.force*Math.min(1,(o+1+O-r)/8)*(1-Math.exp(-d/.05))*Math.exp(-d/.65);i.set([n.mx,n.my,n.dx,n.dy],o*4),a.set([n.half,u,50+40*d],o*3)}return{taps:this.taps.length,wakes:r}}};var D=class{constructor(e,s){this.o=e;this.wind=0;this.reveal=0;this.resume=1;this.calm=0;this.slowed=!1;this.asleep=!1;this.hidden=!1;this.firstDraw=-1;this.lateFlags=[];this.stallRun=0;this.slowStrikes=0;this.fadeMs=6e4;this.resumeStart=-1;this.fence=null;this.fenceBehind=0;this.frameNo=0;this.lastInteraction=s}wake(e){this.lastInteraction=e,(this.asleep||this.calm>0)&&(this.resumeStart=e,this.resume=0),this.asleep=!1}cadence(e){return e?10:this.slowed?83:40}step(e,s,i){this.firstDraw<0&&(this.firstDraw=e);let a=Math.min(s,.25),r=Math.min(1,(e-this.firstDraw)/this.o.revealS);if(this.reveal=r*r*(3-2*r),this.resumeStart>=0){let u=Math.min(1,(e-this.resumeStart)/this.o.resumeEaseS);this.resume=u*u*(3-2*u),u>=1&&(this.resumeStart=-1)}let o=e-this.lastInteraction,n=Math.min(1,Math.max(0,(o-this.o.idleSleepS)/this.o.calmEaseS));this.calm=n*n*(3-2*n);let d=a*this.reveal*this.resume*(1-this.calm);return this.wind+=d,this.calm>=1&&!i&&(this.asleep=!0),d}observe(e,s){this.frameNo++;let i=s>17;this.fence&&(e.getSyncParameter(this.fence,e.SYNC_STATUS)===e.UNSIGNALED?(this.fenceBehind++,this.fenceBehind>=2&&(i=!0)):(this.fenceBehind=0,e.deleteSync(this.fence),this.fence=null)),!this.fence&&this.frameNo%4===0&&(this.fence=e.fenceSync(e.SYNC_GPU_COMMANDS_COMPLETE,0)),this.lateFlags.push(i),this.lateFlags.length>10&&this.lateFlags.shift();let a=this.lateFlags.filter(Boolean).length;a>=5?(this.slowed?this.slowStrikes++:(this.slowed=!0,this.slowStrikes=1),this.lateFlags=[],this.slowStrikes>=2&&this.fadeOut()):a===0&&this.lateFlags.length===10&&(this.slowed=!1),this.stallRun=s>50?this.stallRun+1:0,this.stallRun>=3&&this.fadeOut()}fadeOut(){this.lateFlags=[],this.stallRun=0,this.slowStrikes=0;let e=this.fadeMs;this.fadeMs=Math.min(48e4,this.fadeMs*2),this.o.onFade(e)}injectLate(e,s){for(let i=0;i<s;i++)this.observe(e,30)}};var H=null;function W(t){if(!H){let s=document.createElement("canvas");s.width=1,s.height=1,H=s.getContext("2d",{willReadFrequently:!0})}if(!H)return[.5,.5,.5];H.clearRect(0,0,1,1),H.fillStyle="#000",H.fillStyle=t,H.fillRect(0,0,1,1);let e=H.getImageData(0,0,1,1).data;return[e[0]/255,e[1]/255,e[2]/255]}function I(t){if(t!=="auto")return t==="dark";let e=document.documentElement,s=e.getAttribute("data-mode")||e.getAttribute("data-theme");return s==="dark"?!0:s==="light"?!1:e.classList.contains("dark")?!0:e.classList.contains("light")?!1:!!window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches}function J(t){let e=window.matchMedia?window.matchMedia("(prefers-color-scheme: dark)"):null,s=new MutationObserver(t);return s.observe(document.documentElement,{attributes:!0,attributeFilter:["data-mode","data-theme","class","style"]}),e?.addEventListener("change",t),()=>{s.disconnect(),e?.removeEventListener("change",t)}}function Q(t,e){if(e)return W(e);let s=getComputedStyle(t).color||"rgb(128,128,128)";return W(s)}function ee(t){let e=getComputedStyle(t).fontFamily;return e&&e.trim()?e:"ui-monospace, Menlo, Consolas, monospace"}var ye=`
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
`,xe=`#version 300 es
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

${ye}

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
}`,Se=`#version 300 es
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

${ye}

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
}`;var Ne={dash:0,dot:1,needle:2,shard:3,ring:4,plus:5,star:6,heart:7,chevron:8,hex:9,mixed:10},Ue={radial:0,orbit:1,flow:2,heading:3,inward:4,dipole:5,spin:6,along:7},qe={ring:0,heart:1,star:2,square:3,line:4,cross:5,wave:6},Ve={noise:0,angle:1,distance:2,cycle:3,seed:4,across:5,strand:6,fade:7},ke={dark:["#8ea6ff","#4f7dff","#b38cff"],light:["#2f5bea","#f04e64","#f5b301"],mid:.55};function Me(t){let e=t>>>0;return()=>{e=e+1831565813>>>0;let s=e;return s=Math.imul(s^s>>>15,s|1),s^=s+Math.imul(s^s>>>7,s|61),((s^s>>>14)>>>0)/4294967296}}function ae(t,e,s,i,a=12e3){let r=s/Math.SQRT2,o=Math.ceil(t/r),n=Math.ceil(e/r),d=new Int32Array(o*n).fill(-1),u=[],l=[],h=(f,T)=>{let x=u.length/2;u.push(f,T),l.push(x),d[Math.floor(T/r)*o+Math.floor(f/r)]=x};h(i()*t,i()*e);let w=s*s;for(;l.length&&u.length/2<a;){let f=Math.floor(i()*l.length),T=l[f],x=u[T*2],A=u[T*2+1],m=!1;for(let y=0;y<18;y++){let v=i()*Math.PI*2,S=s*(1+i()),U=x+Math.cos(v)*S,q=A+Math.sin(v)*S;if(U<0||q<0||U>=t||q>=e)continue;let pe=Math.floor(U/r),me=Math.floor(q/r),ie=!0;for(let re=Math.max(0,me-2);ie&&re<=Math.min(n-1,me+2);re++)for(let oe=Math.max(0,pe-2);oe<=Math.min(o-1,pe+2);oe++){let ne=d[re*o+oe];if(ne<0)continue;let be=u[ne*2]-U,we=u[ne*2+1]-q;if(be*be+we*we<w){ie=!1;break}}if(ie){h(U,q),m=!0;break}}m||(l[f]=l[l.length-1],l.pop())}let b=u.length/2,M=new Float32Array(b*4);for(let f=0;f<b;f++)M.set([u[f*2],u[f*2+1],i(),i()],f*4);return M}function Te(t,e,s,i,a,r=12e3){if(i==="scatter")return ae(t,e,s,a,r);let o=[];if(i==="spiral"){let u=t/2,l=e/2,h=Math.hypot(t,e)/2+s,w=Math.min(r,Math.ceil(Math.PI*h*h/(s*s*.86)));for(let b=0;b<w;b++){let M=s*.55*Math.sqrt(b),f=b*2.39996323,T=u+Math.cos(f)*M,x=l+Math.sin(f)*M;T>-s&&x>-s&&T<t+s&&x<e+s&&o.push(T,x)}}else{let u=i==="hex"?s*.866:s;for(let l=0,h=s/2;h<e+s/2&&o.length/2<r;l++,h+=u){let w=i==="hex"&&l%2?s/2:0;for(let b=s/2+w;b<t+s/2;b+=s)o.push(b,h)}}let n=Math.min(r,o.length/2),d=new Float32Array(n*4);for(let u=0;u<n;u++)d.set([o[u*2],o[u*2+1],a(),a()],u*4);return d}var te=class{constructor(e){this.status=e}destroy(){}wake(){}redraw(){}advance(){}seek(){}tap(){}setCalm(){}stats(){return{status:this.status,cols:0,rows:0,frames:0,avgDrawMs:0,avgGpuMs:-1,cadenceMs:0,windTime:0,taps:0,wakes:0}}};function Ce(t){try{return z()?new te("forced-colors"):new he(t)}catch{return new te("mount-error")}}var he=class{constructor(e){this.o=e;this.status="mounting";this.prog=null;this.u={};this.vao=null;this.buf=null;this.count=0;this.hand=null;this.cssW=0;this.cssH=0;this.colors=[[.5,.5,.5],[.5,.5,.5],[.5,.5,.5]];this.swatchBuf=new Float32Array(18);this.swatchN=0;this.haloBuf=new Float32Array(24);this.halo=Array.from({length:6},()=>({x:NaN,y:NaN}));this.swing={vx:0,vy:0};this.nextPulse=0;this.pointer=null;this.tapBuf=new Float32Array(B*4);this.wakeA=new Float32Array(192);this.wakeB=new Float32Array(144);this.timer=0;this.lastNow=-1;this.lastFrameAt=-1/0;this.cadenceMs=40;this.userTapUntil=-1;this.destroyed=!1;this.paused=!1;this.manual=!1;this.faded=!1;this.ready=!1;this.frames=0;this.drawMs=[];this.resizeTimer=0;this.cleanups=[];this.still=P(),this.seed=(e.seed??crypto.getRandomValues(new Uint32Array(1))[0])>>>0,this.rnd=Me(this.seed^1751215215),this.lattice=Float32Array.from({length:256},()=>this.rnd()*2-1);let s=e.host;getComputedStyle(s).position==="static"&&(s.style.position="relative"),this.wrap=document.createElement("div"),this.wrap.className="ambient-layer",this.wrap.setAttribute("aria-hidden","true"),Object.assign(this.wrap.style,{position:"absolute",inset:"0",pointerEvents:"none",overflow:"hidden",contain:"strict",zIndex:String(e.zIndex??0),opacity:"0",transition:"opacity 500ms ease"}),this.canvas=document.createElement("canvas"),Object.assign(this.canvas.style,{position:"absolute",inset:"0",width:"100%",height:"100%",display:"block"}),this.wrap.appendChild(this.canvas),s.insertBefore(this.wrap,s.firstChild),this.power=new D({idleSleepS:e.idleSleepS??180,calmEaseS:8,resumeEaseS:3,revealS:2.5,pauseOnBlur:e.pauseOnBlur??!1,onFade:n=>this.fadeFor(n)},performance.now()/1e3);let i=K(this.canvas);if(typeof i=="string"){this.refuse(i);return}this.gl=i.gl;let a=this.gl,r=Z(a,xe,Se);if(!r){this.refuse("shader-link-failed");return}let o=n=>{n.preventDefault(),this.wrap.style.opacity="0",this.destroy()};this.canvas.addEventListener("webglcontextlost",o),this.cleanups.push(()=>this.canvas.removeEventListener("webglcontextlost",o)),$(a,[r],i.parallel,2e4,n=>console.warn("[ambient] halo shader",n)).then(n=>{if(!this.destroyed){if(n!==!0){this.refuse(n);return}this.prog=r.program;for(let d of["uCanvas","uT","uHalo","uHaloCount","uHaloShape","uBand","uEdge","uPush","uPull","uSwirl","uInner","uPatch","uRest","uDrift","uTwinkle","uSize","uAspect","uTurn","uHeading","uWobble","uSpin","uGlow","uShape","uFall","uCalm","uReveal","uTapCount","uTap","uTapSpeed","uTapPush","uColorMode","uColorScale","uHueSpeed","uC0","uC1","uC2","uMid","uAlpha","uRainbow","uSw","uSwN","uSwWheel","uWave","uWaveB","uWaveC"])this.u[d]=a.getUniformLocation(this.prog,d);this.vao=a.createVertexArray(),this.buf=a.createBuffer(),a.bindVertexArray(this.vao),a.bindBuffer(a.ARRAY_BUFFER,this.buf),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,4,a.FLOAT,!1,16,0),a.vertexAttribDivisor(0,1),a.bindVertexArray(null),this.ready=!0,this.readTheme(),this.rebuild(),this.wire(),this.still?(this.status="still",this.power.reveal=1,this.drawFrame(performance.now()/1e3,0,!0)):(this.status="running",this.schedule()),this.wrap.style.opacity=this.opacityCss(),this.o.onStatus?.(this.status)}})}destroy(){if(!this.destroyed){this.destroyed=!0,this.status="destroyed",clearTimeout(this.timer),clearTimeout(this.resizeTimer),this.hand?.destroy();for(let e of this.cleanups)e();this.cleanups=[];try{let e=this.gl;e&&(e.deleteBuffer(this.buf),e.deleteVertexArray(this.vao),e.deleteProgram(this.prog),e.getExtension("WEBGL_lose_context")?.loseContext())}catch{}this.wrap.remove(),this.o.onStatus?.(this.status)}}wake(){this.onWake()}redraw(){this.ready&&this.drawFrame(performance.now()/1e3,0,!0)}advance(e){this.ready&&(this.power.reveal=1,this.power.wind+=Math.max(0,e),this.drawFrame(performance.now()/1e3,0,!0))}seek(e){this.ready&&(this.manual=!0,clearTimeout(this.timer),this.power.reveal=1,this.power.wind=Math.max(0,Number.isFinite(e)?e:0),this.drawFrame(performance.now()/1e3,0,!0))}tap(e,s,i=1){this.hand&&(this.hand.tap(e,s,i,performance.now()/1e3),this.onWake())}setCalm(e){this.o.calm=e,(this.still||this.power.asleep)&&this.redraw()}stats(){let e=this.drawMs.length;return{status:this.status,cols:this.count,rows:1,frames:this.frames,avgDrawMs:e?this.drawMs.reduce((s,i)=>s+i,0)/e:0,avgGpuMs:-1,cadenceMs:this.cadenceMs,windTime:this.power.wind,taps:this.hand?.taps.length??0,wakes:0}}refuse(e){this.status=e,this.o.onStatus?.(e),this.destroyed=!0,this.wrap.remove()}opacityCss(){return String(Math.min(.9,(this.o.strength??.3)*3))}readTheme(){let e=I(this.o.theme??"auto"),s=this.o.palette??ke,i=e?s.dark:s.light,a=Q(this.o.host);this.colors=i.map(o=>o==="ink"?a:W(o));let r=this.o.swatches?(e?this.o.swatches.dark:this.o.swatches.light).slice(0,6):[];this.swatchN=r.length,r.forEach((o,n)=>this.swatchBuf.set(o==="ink"?a:W(o),n*3))}wire(){let e=this.o.host;if(!this.still){this.hand=new E({clickTarget:e,rect:()=>this.canvas.getBoundingClientRect(),onWake:()=>this.onWake(),heartEvery:this.o.heartEvery??3});let a=()=>{this.userTapUntil=performance.now()/1e3+_};e.addEventListener("pointerdown",a,{passive:!0}),this.cleanups.push(()=>e.removeEventListener("pointerdown",a));let r=n=>{if(n.pointerType!=="mouse")return;let d=this.canvas.getBoundingClientRect(),u=n.clientX-d.left,l=n.clientY-d.top;if(u<0||l<0||u>d.width||l>d.height){this.pointer=null;return}this.pointer={x:u,y:l,at:performance.now()/1e3}},o=()=>{this.pointer=null};window.addEventListener("pointermove",r,{passive:!0}),document.addEventListener("pointerleave",o),this.cleanups.push(()=>window.removeEventListener("pointermove",r),()=>document.removeEventListener("pointerleave",o))}let s=new ResizeObserver(()=>{clearTimeout(this.resizeTimer),this.resizeTimer=window.setTimeout(()=>this.rebuild(),150)});s.observe(e),this.cleanups.push(()=>s.disconnect()),this.cleanups.push(J(()=>{this.readTheme(),this.redraw()}));let i=()=>{let a=document.visibilityState!=="visible"||(this.o.pauseOnBlur??!1)&&!document.hasFocus();a&&!this.paused?(this.paused=!0,clearTimeout(this.timer),this.status==="running"&&(this.status="hidden",this.o.onStatus?.(this.status))):!a&&this.paused&&(this.paused=!1,this.lastNow=-1,this.status==="hidden"&&(this.status="running",this.o.onStatus?.(this.status)),this.schedule())};document.addEventListener("visibilitychange",i),window.addEventListener("focus",i),window.addEventListener("blur",i),this.cleanups.push(()=>{document.removeEventListener("visibilitychange",i),window.removeEventListener("focus",i),window.removeEventListener("blur",i)})}rebuild(){if(!this.ready||this.destroyed)return;let e=this.gl,s=this.o.host.clientWidth,i=this.o.host.clientHeight;if(s<40||i<40){this.count=0;return}let a=Math.min(2,Math.max(1,window.devicePixelRatio||1));this.cssW=s,this.cssH=i,this.canvas.width=Math.round(s*a),this.canvas.height=Math.round(i*a);let r=Te(s,i,Math.max(8,this.o.spacing??20),this.o.layout??"scatter",Me(this.seed^29539),12e3);this.count=r.length/4,e.bindBuffer(e.ARRAY_BUFFER,this.buf),e.bufferData(e.ARRAY_BUFFER,r,e.STATIC_DRAW),(this.still||this.power.asleep||this.manual)&&this.redraw()}noise1(e,s){let i=Math.floor(e),a=e-i,r=this.lattice[((i+s)%256+256)%256],o=this.lattice[((i+1+s)%256+256)%256],n=a*a*(3-2*a);return r+(o-r)*n}wanderAt(e,s){let i=Math.min(this.cssW,this.cssH),a=this.o.home??[.5,.45],r=(this.o.halos??1)===2,o=r?e===0?a[0]-.2:a[0]+.2:a[0],n=r?e===0?a[1]-.05:a[1]+.08:a[1],d=(this.o.wander??.18)*i;return[o*this.cssW+(this.noise1(s*.33,17+e*71)+.5*this.noise1(s*.71,5+e*43))*d,n*this.cssH+(this.noise1(s*.37,113+e*29)+.5*this.noise1(s*.83,59+e*11))*d*.7]}placeHalos(e,s,i){let a=this.o,r=a.mode??"follow",o=Math.min(this.cssW,this.cssH),n=a.home??[.5,.45],d=1-Math.exp(-(a.follow??1.6)*Math.min(s,.25)*(1-this.power.calm)),u=i||this.manual,l=a.breathe??.12,h=m=>(a.radius??.28)*o*(1+l*(.65*Math.sin(e*1.05+m*2.1)+.35*Math.cos(e*2.7+m))),w=(m,y,v,S=d)=>{Number.isNaN(m.x)||u?(m.x=y,m.y=v):(m.x+=(y-m.x)*S,m.y+=(v-m.y)*S)},[b,M]=this.wanderAt(0,e);if(this.pointer&&!this.manual&&(b=this.pointer.x+(b-this.cssW*n[0])*.25,M=this.pointer.y+(M-this.cssH*n[1])*.25),r==="scroll"){let m=this.o.host.getBoundingClientRect(),y=window.innerHeight||this.cssH;M=Math.min(this.cssH,Math.max(0,y*.5-m.top)),b=this.pointer&&!this.manual?this.pointer.x:this.cssW*n[0]+Math.sin(e*.4)*o*.08}let f=this.halo[0],T=Math.min(.8,Math.max(0,a.spring??0));if(T>0&&!u&&!Number.isNaN(f.x)&&r!=="trail"){let m=(a.follow??1.6)*2.2*(1-this.power.calm*.9),y=1-T,v=Math.min(s,.25);for(;v>1e-4;){let S=Math.min(v,.016666666666666666);this.swing.vx+=(m*m*(b-f.x)-2*y*m*this.swing.vx)*S,this.swing.vy+=(m*m*(M-f.y)-2*y*m*this.swing.vy)*S,f.x+=this.swing.vx*S,f.y+=this.swing.vy*S,v-=S}}else w(f,b,M,r==="trail"?1-Math.exp(-4*Math.min(s,.25)):d),this.swing.vx=0,this.swing.vy=0;let x=h(0);if(this.haloBuf.set([f.x,f.y,x,1],0),r==="follow"){if((a.halos??1)===2){let m=this.halo[1],[y,v]=this.wanderAt(1,e);return w(m,y,v),this.haloBuf.set([m.x,m.y,h(1),.85],4),2}return 1}let A=Math.max(2,Math.min(6,a.count??(r==="mirror"?4:r==="orbit"?3:5)));if(r==="trail"){for(let m=1;m<A;m++){let y=this.halo[m],v=this.halo[m-1];w(y,v.x,v.y,1-Math.exp(-5*Math.min(s,.25))),this.haloBuf.set([y.x,y.y,x*(1-m*.14),1-m*.15],m*4)}return A}if(r==="orbit"){let m=x*(a.orbitSize??1.6),y=(a.orbitSpeed??.12)*Math.PI*2;for(let v=0;v<A;v++){let S=e*y+v/A*Math.PI*2;this.haloBuf.set([f.x+Math.cos(S)*m,f.y+Math.sin(S)*m,x*.55,1],v*4)}return A}if(r==="mirror"){let m=this.cssW,y=this.cssH,v=[[f.x,f.y],[m-f.x,f.y],[f.x,y-f.y],[m-f.x,y-f.y]];for(let S=0;S<4;S++)this.haloBuf.set([v[S][0],v[S][1],x*.7,1],S*4);return 4}if(r==="anchor"){let m=this.halo[1],[y,v]=this.wanderAt(1,e*.3);return w(m,y,v),this.haloBuf.set([m.x,m.y,x,-1],4),2}return 1}onWake(){if(this.destroyed||this.still)return;let e=this.power.asleep;this.power.wake(performance.now()/1e3),e&&!this.paused&&!this.faded&&(this.status="running",this.o.onStatus?.(this.status),this.schedule())}schedule(){if(this.destroyed||this.paused||this.faded||this.still||this.manual||!this.ready)return;clearTimeout(this.timer);let e=Math.max(0,this.lastFrameAt+this.cadenceMs-performance.now());this.timer=window.setTimeout(()=>this.tick(performance.now()/1e3),e)}tick(e){if(this.destroyed||this.paused||this.faded||this.manual)return;let s=this.lastNow<0?0:e-this.lastNow;this.lastNow=e,this.lastFrameAt=performance.now();let i=this.o.pulse;if(i&&this.hand&&this.power.calm<1&&e>=this.nextPulse){let d=this.halo[0],u=(i.at??"halo")==="halo"&&!Number.isNaN(d.x);this.hand.tap(u?d.x:this.rnd()*this.cssW,u?d.y:this.rnd()*this.cssH,i.force??.8,e),this.nextPulse=e+i.everyS*(u?1:.6+.8*this.rnd())}let a=performance.now(),r=this.drawFrame(e,s,!1),o=performance.now()-a;this.drawMs.push(o),this.drawMs.length>50&&this.drawMs.shift(),this.power.observe(this.gl,o);let n=!!this.pointer&&e-this.pointer.at<1.5;if(this.cadenceMs=this.power.slowed?83:e<this.userTapUntil?10:n?16:40,this.power.asleep&&!r){this.status="asleep",this.o.onStatus?.(this.status);return}this.schedule()}drawFrame(e,s,i){let a=this.gl;if(!this.ready||this.count===0||a.isContextLost())return!1;let r=!1,o=0;this.hand&&(r=this.hand.prune(e).taps,{taps:o}=this.hand.pack(e,this.tapBuf,this.wakeA,this.wakeB)),i||this.power.step(e,s,r);let n=this.power.wind,d=this.placeHalos(n,s,i),u=Math.min(this.cssW,this.cssH);a.viewport(0,0,this.canvas.width,this.canvas.height),a.clearColor(0,0,0,0),a.clear(a.COLOR_BUFFER_BIT),a.enable(a.BLEND),a.blendFunc(a.ONE,a.ONE_MINUS_SRC_ALPHA),a.useProgram(this.prog);let l=this.u,h=this.o,w=h.size??14;a.uniform2f(l.uCanvas,this.cssW,this.cssH),a.uniform1f(l.uT,n),a.uniform4fv(l.uHalo,this.haloBuf),a.uniform1i(l.uHaloCount,d),a.uniform1i(l.uHaloShape,qe[h.outline??"ring"]);let b=h.wave??{};a.uniform4f(l.uWave,(b.amp??.1)*this.cssH,b.cycles??1.2,b.speed??.35,b.strands??1),a.uniform4f(l.uWaveB,(b.base??.5)*this.cssH,b.bend??.6,Math.max(20,(b.spread??.22)*this.cssW),b.floor??.3),a.uniform4f(l.uWaveC,(b.gap??.06)*this.cssH,(b.tilt??0)*this.cssH,b.harmonic??.35,b.breathe??.25),a.uniform1f(l.uPull,h.pull??0),a.uniform1f(l.uSwirl,h.swirl??0),a.uniform1f(l.uRest,h.rest??0),a.uniform1f(l.uTwinkle,h.twinkle??0),a.uniform1f(l.uGlow,h.glow??0),a.uniform2f(l.uFall,(h.fall??[0,0])[0],(h.fall??[0,0])[1]),a.uniform1f(l.uTapSpeed,h.tapSpeed??380),a.uniform1f(l.uTapPush,h.tapPush??1),a.uniform1i(l.uColorMode,Ve[h.colorMode??"noise"]),a.uniform1f(l.uHueSpeed,h.hueSpeed??.05),a.uniform1i(l.uRainbow,h.rainbow?1:0),a.uniform1f(l.uBand,h.band??u*.16),a.uniform1f(l.uEdge,h.edge??u*.06),a.uniform1f(l.uPush,h.push??18),a.uniform1f(l.uInner,h.inner??.3),a.uniform1f(l.uPatch,h.patch??.55),a.uniform1f(l.uDrift,h.drift??5),a.uniform1f(l.uSize,w),a.uniform1f(l.uAspect,h.aspect??.27),a.uniform1i(l.uTurn,Ue[h.turn??"radial"]),a.uniform1f(l.uHeading,(h.heading??0)*Math.PI/180),a.uniform1f(l.uWobble,h.wobble??.5),a.uniform1f(l.uSpin,h.spin??0);let M=h.calm===void 0?null:h.calm;if(M?a.uniform4f(l.uCalm,M.x*this.cssW,M.y*this.cssH,M.rx,M.ry):a.uniform4f(l.uCalm,0,0,0,0),a.uniform1f(l.uReveal,this.power.reveal),a.uniform1i(l.uTapCount,o),o&&a.uniform4fv(l.uTap,this.tapBuf,0,o*4),a.uniform1f(l.uColorScale,h.colorScale??1),a.uniform1i(l.uShape,Ne[h.shape??"dash"]),a.uniform3fv(l.uC0,this.colors[0]),a.uniform3fv(l.uC1,this.colors[1]),a.uniform3fv(l.uC2,this.colors[2]),a.uniform1f(l.uMid,(h.palette??ke).mid??.55),a.uniform1i(l.uSwN,this.swatchN),this.swatchN&&(a.uniform3fv(l.uSw,this.swatchBuf),a.uniform1i(l.uSwWheel,h.colorMode==="angle"||h.colorMode==="cycle"?1:0)),a.uniform1f(l.uAlpha,1),a.bindVertexArray(this.vao),a.drawArraysInstanced(a.TRIANGLES,0,6,this.count),a.bindVertexArray(null),this.frames++,this.pointer){let f=this.halo[0];(Math.hypot(f.x-this.pointer.x,f.y-this.pointer.y)>3||Math.hypot(this.swing.vx,this.swing.vy)>2)&&(r=!0)}return r}fadeFor(e){this.destroyed||(this.faded=!0,this.status="faded",this.o.onStatus?.(this.status),this.wrap.style.opacity="0",clearTimeout(this.timer),window.setTimeout(()=>{this.destroyed||(this.faded=!1,this.lastNow=-1,this.wrap.style.opacity=this.opacityCss(),this.status="running",this.o.onStatus?.(this.status),this.schedule())},e))}};function c(t,e={}){return Ce({host:t,...e})}var Ae=`#version 300 es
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
`,Ee=`#version 300 es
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
`;var Xe={wind:0,water:1,rain:2},Ye={glyph:0,dot:1,stroke:2,shape:3},C={mixed:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",letters:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",figured:"0101010101010101010101010101aex",binary:"01",hex:"0123456789ABCDEF"},je={x:.5,y:.42,rx:300,ry:170},He={dark:"#7c9cff",light:"#3d63e6"},Ke=8;function V(t,e){if(t!==void 0)return typeof t=="string"?t:e?t.dark:t.light}function F(t,e,s){let i=(Math.imul(t|0,668265261)^Math.imul(e|0,374761393)^s)>>>0;return i=Math.imul(i^i>>>15,2246822507)>>>0,i=Math.imul(i^i>>>13,3266489909)>>>0,((i^i>>>16)>>>0)/4294967296}var G=class{constructor(e){this.status=e}destroy(){}wake(){}redraw(){}advance(){}seek(){}tap(){}setCalm(){}stats(){return{status:this.status,cols:0,rows:0,frames:0,avgDrawMs:0,avgGpuMs:-1,cadenceMs:0,windTime:0,taps:0,wakes:0}}};function L(t){try{return z()?new G("forced-colors"):new ue(t)}catch{return new G("mount-error")}}var Ze=["uCanvas","uCell","uCols","uT","uSeed","uField","uMark","uFill","uFlick","uGlyphs","uRest","uSpeed","uRain","uCalm","uCalmK","uReveal","uTapCount","uTap","uTapSpeed","uWakeCount","uWakeA","uWakeB","uAtlas","uInk","uGlow","uAA"],ue=class{constructor(e){this.o=e;this.status="mounting";this.prog=null;this.u={};this.vao=null;this.atlas=null;this.glyphCount=1;this.cols=0;this.rows=0;this.cellW=6.5;this.cellH=13;this.dpr=1;this.cssW=0;this.cssH=0;this.hand=null;this.ink=[.5,.5,.5];this.glow=[.4,.5,1];this.tapBuf=new Float32Array(56);this.wakeA=new Float32Array(O*4);this.wakeB=new Float32Array(O*3);this.pointerAt=-1/0;this.timer=0;this.lastNow=-1;this.lastFrameAt=-1/0;this.cadenceMs=40;this.userTapUntil=-1;this.destroyed=!1;this.paused=!1;this.manual=!1;this.faded=!1;this.ready=!1;this.frames=0;this.drawMs=[];this.resizeTimer=0;this.cleanups=[];this.still=P(),this.seed=(e.seed??crypto.getRandomValues(new Uint32Array(1))[0])>>>0;let s=e.host;getComputedStyle(s).position==="static"&&(s.style.position="relative"),this.wrap=document.createElement("div"),this.wrap.className="ambient-layer",this.wrap.setAttribute("aria-hidden","true"),Object.assign(this.wrap.style,{position:"absolute",inset:"0",pointerEvents:"none",overflow:"hidden",contain:"strict",zIndex:String(e.zIndex??0),opacity:"0",transition:"opacity 500ms ease"}),this.canvas=document.createElement("canvas"),Object.assign(this.canvas.style,{position:"absolute",inset:"0",width:"100%",height:"100%",display:"block"}),this.wrap.appendChild(this.canvas),s.insertBefore(this.wrap,s.firstChild),this.power=new D({idleSleepS:e.idleSleepS??180,calmEaseS:8,resumeEaseS:3,revealS:3,pauseOnBlur:e.pauseOnBlur??!1,onFade:n=>this.fadeFor(n)},performance.now()/1e3);let i=K(this.canvas);if(typeof i=="string"){this.refuse(i);return}this.gl=i.gl;let a=this.gl,r=Z(a,Ae,Ee);if(!r){this.refuse("shader-link-failed");return}let o=n=>{n.preventDefault(),this.wrap.style.opacity="0",this.destroy()};this.canvas.addEventListener("webglcontextlost",o),this.cleanups.push(()=>this.canvas.removeEventListener("webglcontextlost",o)),$(a,[r],i.parallel,2e4,n=>console.warn("[ambient] glyph shader",n)).then(n=>{if(!this.destroyed){if(n!==!0){this.refuse(n);return}this.prog=r.program;for(let d of Ze)this.u[d]=a.getUniformLocation(this.prog,d);if(this.vao=a.createVertexArray(),this.atlas=ge(a,a.LINEAR),this.ready=!0,this.readTheme(),this.rebuild(),this.cols===0){this.refuse("grid-too-small");return}this.wire(),this.still?(this.status="still",this.power.reveal=1,this.power.wind=12+this.seed%97,this.drawFrame(performance.now()/1e3,0,!0)):(this.status="running",this.schedule()),this.wrap.style.opacity=this.opacityCss(),this.o.onStatus?.(this.status)}})}destroy(){if(!this.destroyed){this.destroyed=!0,this.status="destroyed",clearTimeout(this.timer),clearTimeout(this.resizeTimer),this.hand?.destroy();for(let e of this.cleanups)e();this.cleanups=[];try{let e=this.gl;e&&(e.deleteTexture(this.atlas),e.deleteVertexArray(this.vao),e.deleteProgram(this.prog),e.getExtension("WEBGL_lose_context")?.loseContext())}catch{}this.wrap.remove(),this.o.onStatus?.(this.status)}}wake(){this.onWake()}redraw(){this.ready&&!this.destroyed&&this.drawFrame(performance.now()/1e3,0,!0)}advance(e){this.ready&&(this.power.reveal=1,this.power.wind+=Math.max(0,e),this.drawFrame(performance.now()/1e3,0,!0))}seek(e){this.ready&&(this.manual=!0,clearTimeout(this.timer),this.power.reveal=1,this.power.wind=Math.max(0,Number.isFinite(e)?e:0),this.drawFrame(performance.now()/1e3,0,!0))}tap(e,s,i=1){this.hand&&(this.hand.tap(e,s,i,performance.now()/1e3),this.userTapUntil=performance.now()/1e3+_,this.onWake())}setCalm(e){this.o.calm=e,(this.still||this.power.asleep||this.manual)&&this.redraw()}stats(){let e=this.drawMs.length;return{status:this.status,cols:this.cols,rows:this.rows,frames:this.frames,avgDrawMs:e?this.drawMs.reduce((s,i)=>s+i,0)/e:0,avgGpuMs:-1,cadenceMs:this.cadenceMs,windTime:this.power.wind,taps:this.hand?.taps.length??0,wakes:this.hand?.wakes.length??0}}refuse(e){this.status=e,this.destroyed=!0,clearTimeout(this.timer);for(let s of this.cleanups)s();this.cleanups=[],this.wrap.remove(),this.o.onStatus?.(e)}opacityCss(){return String(Math.min(.9,Math.min(.3,this.o.strength??.22)*3))}mark(){return this.o.mark??"glyph"}readTheme(){let e=I(this.o.theme??"auto");this.ink=Q(this.o.host,V(this.o.color,e)),this.glow=W(V(this.o.glow,e)??(e?He.dark:He.light))}buildAtlas(){let e=this.gl,s=Array.from(this.mark()==="glyph"?this.o.charset||C.mixed:" ");this.glyphCount=s.length;let i=Math.max(2,Math.round(this.cellW*this.dpr)),a=Math.max(2,Math.round(this.cellH*this.dpr)),r=document.createElement("canvas");r.width=i*s.length,r.height=a;let o=r.getContext("2d");o&&(o.clearRect(0,0,r.width,r.height),o.fillStyle="#fff",o.textAlign="center",o.textBaseline="middle",o.font=`${(this.o.fontSizeCss??9)*this.dpr}px ${ee(this.o.host)}`,s.forEach((n,d)=>o.fillText(n,d*i+i/2,a/2+.5*this.dpr)),e.bindTexture(e.TEXTURE_2D,this.atlas),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,r))}wire(){let e=this.o.host;if(!this.still){this.hand=new E({clickTarget:e,rect:()=>this.canvas.getBoundingClientRect(),onWake:()=>this.onWake(),heartEvery:this.o.heartEvery??3});let a=()=>{this.userTapUntil=performance.now()/1e3+_};e.addEventListener("pointerdown",a,{passive:!0});let r=o=>{o.pointerType==="mouse"&&(this.pointerAt=performance.now()/1e3)};window.addEventListener("pointermove",r,{passive:!0}),this.cleanups.push(()=>e.removeEventListener("pointerdown",a),()=>window.removeEventListener("pointermove",r))}let s=new ResizeObserver(()=>{clearTimeout(this.resizeTimer),this.resizeTimer=window.setTimeout(()=>this.rebuild(),150)});s.observe(e),this.cleanups.push(()=>s.disconnect()),this.cleanups.push(J(()=>{this.readTheme(),this.buildAtlas(),this.redraw()}));let i=()=>{let a=document.visibilityState!=="visible"||(this.o.pauseOnBlur??!1)&&!document.hasFocus();a&&!this.paused?(this.paused=!0,clearTimeout(this.timer),this.status==="running"&&(this.status="hidden",this.o.onStatus?.(this.status))):!a&&this.paused&&(this.paused=!1,this.lastNow=-1,this.status==="hidden"&&(this.status="running",this.o.onStatus?.(this.status)),this.schedule())};document.addEventListener("visibilitychange",i),window.addEventListener("focus",i),window.addEventListener("blur",i),this.cleanups.push(()=>{document.removeEventListener("visibilitychange",i),window.removeEventListener("focus",i),window.removeEventListener("blur",i)})}rebuild(){if(!this.ready||this.destroyed)return;let e=this.o.host.clientWidth,s=this.o.host.clientHeight;if(e<40||s<40){this.cols=0,this.rows=0;return}this.dpr=Math.min(2,Math.max(1,window.devicePixelRatio||1)),this.cssW=e,this.cssH=s,this.canvas.width=Math.round(e*this.dpr),this.canvas.height=Math.round(s*this.dpr);let i=this.mark()==="glyph",a=Math.max(3,this.o.cellCss??(i?6.5:10)),r=this.o.cellAspect??(i?2:1);for(;e/a*(s/(a*r))>9e4;)a*=1.15;this.cellW=a,this.cellH=a*r,this.cols=Math.ceil(e/this.cellW),this.rows=Math.ceil(s/this.cellH),this.buildAtlas(),(this.still||this.power.asleep||this.manual)&&this.redraw()}onWake(){if(this.destroyed||this.still)return;let e=this.power.asleep;this.power.wake(performance.now()/1e3),e&&!this.paused&&!this.faded&&(this.status="running",this.o.onStatus?.(this.status),this.schedule())}schedule(){if(this.destroyed||this.paused||this.faded||this.still||this.manual||!this.ready)return;clearTimeout(this.timer);let e=Math.max(0,this.lastFrameAt+this.cadenceMs-performance.now());this.timer=window.setTimeout(()=>this.tick(performance.now()/1e3),e)}tick(e){if(this.destroyed||this.paused||this.faded||this.manual)return;let s=this.lastNow<0?0:e-this.lastNow;this.lastNow=e,this.lastFrameAt=performance.now();let i=performance.now(),a=this.drawFrame(e,s,!1),r=performance.now()-i;this.drawMs.push(r),this.drawMs.length>50&&this.drawMs.shift(),this.power.observe(this.gl,r);let o=e-this.pointerAt<1.5;if(this.cadenceMs=this.power.slowed?83:e<this.userTapUntil?16:o?20:40,this.power.asleep&&!a){this.status="asleep",this.o.onStatus?.(this.status);return}this.schedule()}packDrips(e,s){let i=this.o.drip??2.6;if((this.o.field??"wind")!=="water"||i<=0)return s;let a=s,r=3.4;for(let o=Math.floor((e-r)/i)-1;o<=Math.floor(e/i)&&a<B+Ke;o++){if(o<0)continue;let n=o*i+F(o,1,this.seed)*i*.4,d=e-n;if(d<0||d>=r)continue;let u=(.06+.88*F(o,2,this.seed))*this.cssW,l=(.06+.88*F(o,3,this.seed))*this.cssH;this.tapBuf.set([u,l,d,.55+.25*F(o,4,this.seed)],a*4),a++}return a}drawFrame(e,s,i){let a=this.gl;if(!this.ready||this.cols===0||a.isContextLost())return!1;let r=!1,o=0,n=0;if(this.hand&&!this.manual){let b=this.hand.prune(e);r=b.taps||b.wakes,{taps:o,wakes:n}=this.hand.pack(e,this.tapBuf,this.wakeA,this.wakeB)}i||this.power.step(e,s,r);let d=this.power.wind;o=this.packDrips(d,o);let u=this.o,l=this.mark();a.viewport(0,0,this.canvas.width,this.canvas.height),a.clearColor(0,0,0,0),a.clear(a.COLOR_BUFFER_BIT),a.enable(a.BLEND),a.blendFunc(a.ONE,a.ONE_MINUS_SRC_ALPHA),a.useProgram(this.prog);let h=this.u;a.uniform2f(h.uCanvas,this.cssW,this.cssH),a.uniform2f(h.uCell,this.cellW,this.cellH),a.uniform1i(h.uCols,this.cols),a.uniform1f(h.uT,d),a.uniform1ui(h.uSeed,this.seed),a.uniform1i(h.uField,Xe[u.field??"wind"]),a.uniform1i(h.uMark,Ye[l]),a.uniform1f(h.uFill,u.fill??.55),a.uniform1f(h.uFlick,u.flick??1),a.uniform1f(h.uGlyphs,this.glyphCount),a.uniform1f(h.uRest,u.rest??0),a.uniform1f(h.uSpeed,u.speed??1),a.uniform4f(h.uRain,u.density??.22,16,46,u.rainLength??160);let w=u.calm===void 0?je:u.calm;return w?a.uniform4f(h.uCalm,w.x*this.cssW,w.y*this.cssH,Math.max(1,w.rx),Math.max(1,w.ry)):a.uniform4f(h.uCalm,0,0,0,0),a.uniform1f(h.uCalmK,u.calmStrength??.33),a.uniform1f(h.uReveal,this.power.reveal),a.uniform1i(h.uTapCount,o),o&&a.uniform4fv(h.uTap,this.tapBuf,0,o*4),a.uniform1f(h.uTapSpeed,u.tapSpeed??170),a.uniform1i(h.uWakeCount,n),n&&(a.uniform4fv(h.uWakeA,this.wakeA,0,n*4),a.uniform3fv(h.uWakeB,this.wakeB,0,n*3)),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,this.atlas),a.uniform1i(h.uAtlas,0),a.uniform3fv(h.uInk,this.ink),a.uniform3fv(h.uGlow,this.glow),a.uniform1f(h.uAA,2/Math.max(2,Math.min(this.cellW,this.cellH)*this.dpr)),a.bindVertexArray(this.vao),a.drawArraysInstanced(a.TRIANGLES,0,6,this.cols*this.rows),a.bindVertexArray(null),this.frames++,r}fadeFor(e){this.destroyed||(this.faded=!0,this.status="faded",this.o.onStatus?.(this.status),this.wrap.style.opacity="0",clearTimeout(this.timer),window.setTimeout(()=>{this.destroyed||(this.faded=!1,this.lastNow=-1,this.wrap.style.opacity=this.opacityCss(),this.status="running",this.o.onStatus?.(this.status),this.schedule())},e))}};function R(t,e={}){return L({host:t,...e,field:"wind"})}function N(t,e={}){return L({host:t,charset:"01",...e,field:"water"})}function X(t,e={}){return L({host:t,charset:"0123456789ABCDEF",flick:.6,...e,field:"rain"})}function Y(t,e={}){return L({host:t,mark:"stroke",...e,field:"wind"})}function j(t,e={}){try{return z()?new G("forced-colors"):new de(t,e)}catch{return new G("mount-error")}}var Le=2.6;function $e(t,e,s,i){t.beginPath(),t.moveTo(e,s+i*.75),t.bezierCurveTo(e-i*1.25,s-i*.1,e-i*.7,s-i*.95,e,s-i*.4),t.bezierCurveTo(e+i*.7,s-i*.95,e+i*1.25,s-i*.1,e,s+i*.75),t.closePath()}var de=class{constructor(e,s){this.host=e;this.o=s;this.status="mounting";this.base=document.createElement("canvas");this.bright=document.createElement("canvas");this.mask=document.createElement("canvas");this.hand=null;this.dpr=1;this.cssW=0;this.cssH=0;this.cols=0;this.rows=0;this.pointer=null;this.clock=0;this.manual=!1;this.timer=0;this.pending=!1;this.destroyed=!1;this.paused=!1;this.frames=0;this.drawMs=[];this.resizeTimer=0;this.cleanups=[];this.still=P(),this.seed=(s.seed??crypto.getRandomValues(new Uint32Array(1))[0])>>>0,this.lastInput=performance.now()/1e3,getComputedStyle(e).position==="static"&&(e.style.position="relative"),this.wrap=document.createElement("div"),this.wrap.className="ambient-layer",this.wrap.setAttribute("aria-hidden","true"),Object.assign(this.wrap.style,{position:"absolute",inset:"0",pointerEvents:"none",overflow:"hidden",contain:"strict",zIndex:String(s.zIndex??0),opacity:"0",transition:"opacity 500ms ease"}),this.canvas=document.createElement("canvas"),Object.assign(this.canvas.style,{position:"absolute",inset:"0",width:"100%",height:"100%",display:"block"}),this.wrap.appendChild(this.canvas);let i=this.canvas.getContext("2d");if(!i)throw new Error("no 2d");if(this.g=i,e.insertBefore(this.wrap,e.firstChild),this.rebuild(),this.cols===0){this.status="grid-too-small",this.wrap.remove(),this.destroyed=!0,s.onStatus?.(this.status);return}this.wire(),this.status=this.still?"still":"running",this.draw(),this.wrap.style.opacity=String(Math.min(.9,Math.min(.3,s.strength??.25)*3)),s.onStatus?.(this.status)}destroy(){if(!this.destroyed){this.destroyed=!0,this.status="destroyed",clearTimeout(this.timer),clearTimeout(this.resizeTimer),this.hand?.destroy();for(let e of this.cleanups)e();this.cleanups=[],this.wrap.remove(),this.o.onStatus?.(this.status)}}wake(){this.lastInput=performance.now()/1e3,this.status==="asleep"&&this.setStatus("running"),this.request()}redraw(){this.destroyed||this.draw()}advance(e){this.clock+=Math.max(0,e),this.draw(!0)}seek(e){this.manual=!0,clearTimeout(this.timer),this.clock=Math.max(0,Number.isFinite(e)?e:0),this.draw(!0)}tap(e,s,i=1){this.hand&&(this.hand.tap(e,s,i,performance.now()/1e3),this.wake())}setCalm(e){}stats(){let e=this.drawMs.length;return{status:this.status,cols:this.cols,rows:this.rows,frames:this.frames,avgDrawMs:e?this.drawMs.reduce((s,i)=>s+i,0)/e:0,avgGpuMs:-1,cadenceMs:16,windTime:this.clock,taps:this.hand?.taps.length??0,wakes:0}}setStatus(e){this.status=e,this.o.onStatus?.(e)}wire(){let e=this.host;if(!this.still){this.hand=new E({clickTarget:e,rect:()=>this.canvas.getBoundingClientRect(),onWake:()=>this.wake(),heartEvery:this.o.heartEvery??3});let r=n=>{if(n.pointerType!=="mouse")return;let d=this.canvas.getBoundingClientRect(),u=n.clientX-d.left,l=n.clientY-d.top;this.pointer=u<0||l<0||u>d.width||l>d.height?null:{x:u,y:l},this.wake()},o=()=>{this.pointer=null,this.request()};window.addEventListener("pointermove",r,{passive:!0}),document.addEventListener("pointerleave",o),this.cleanups.push(()=>window.removeEventListener("pointermove",r),()=>document.removeEventListener("pointerleave",o))}let s=new ResizeObserver(()=>{clearTimeout(this.resizeTimer),this.resizeTimer=window.setTimeout(()=>{this.rebuild(),this.draw()},150)});s.observe(e),this.cleanups.push(()=>s.disconnect());let i=(()=>{let r=window.matchMedia?window.matchMedia("(prefers-color-scheme: dark)"):null,o=new MutationObserver(()=>{this.paint(),this.draw()});o.observe(document.documentElement,{attributes:!0,attributeFilter:["data-mode","data-theme","class","style"]});let n=()=>{this.paint(),this.draw()};return r?.addEventListener("change",n),()=>{o.disconnect(),r?.removeEventListener("change",n)}})();this.cleanups.push(i);let a=()=>{let r=document.visibilityState!=="visible";r&&!this.paused?(this.paused=!0,clearTimeout(this.timer),this.pending=!1,this.status==="running"&&this.setStatus("hidden")):!r&&this.paused&&(this.paused=!1,this.status==="hidden"&&this.setStatus("running"),this.request())};document.addEventListener("visibilitychange",a),this.cleanups.push(()=>document.removeEventListener("visibilitychange",a))}rebuild(){let e=this.host.clientWidth,s=this.host.clientHeight;if(e<40||s<40){this.cols=0;return}this.dpr=Math.min(2,Math.max(1,window.devicePixelRatio||1)),this.cssW=e,this.cssH=s;for(let a of[this.canvas,this.base,this.bright,this.mask])a.width=Math.round(e*this.dpr),a.height=Math.round(s*this.dpr);let i=Math.max(4,this.o.cellCss??9);this.cols=Math.ceil(e/i),this.rows=Math.ceil(s/(i*2)),this.paint()}paint(){if(!this.cols)return;let e=I(this.o.theme??"auto"),s=V(this.o.color,e)??(getComputedStyle(this.host).color||"#888"),i=V(this.o.glow,e)??(e?"#8aa6ff":"#3d63e6"),a=Array.from(this.o.charset||C.mixed),r=Math.max(4,this.o.cellCss??9),o=r*2,n=this.dpr,d=`${(this.o.fontSizeCss??11)*n}px ${ee(this.host)}`,u=Math.min(1,Math.max(0,this.o.fill??.16)),l=(w,b,M)=>{let f=w.getContext("2d");if(f){f.clearRect(0,0,w.width,w.height),f.font=d,f.textAlign="center",f.textBaseline="middle",f.fillStyle=b;for(let T=0;T<this.rows;T++)for(let x=0;x<this.cols;x++){let A=T*this.cols+x;f.globalAlpha=M(A),f.fillText(a[Math.floor(F(A,7,this.seed)*a.length)],(x+.5)*r*n,(T+.5)*o*n)}f.globalAlpha=1}};l(this.base,s,w=>u*(.45+.55*F(w,9,this.seed))),l(this.bright,s,()=>1);let h=this.bright.getContext("2d");h&&(h.globalCompositeOperation="source-atop",h.globalAlpha=.35,h.fillStyle=i,h.fillRect(0,0,this.bright.width,this.bright.height),h.globalAlpha=1,h.globalCompositeOperation="source-over")}request(){this.destroyed||this.paused||this.still||this.manual||this.pending||(this.pending=!0,this.timer=window.setTimeout(()=>{this.pending=!1,this.frame()},16))}frame(){if(this.destroyed||this.paused||this.manual)return;let e=performance.now()/1e3;if(e-this.lastInput>(this.o.idleSleepS??180)){this.pointer=null,this.draw(),this.setStatus("asleep");return}this.draw(),this.liveTaps(e).length&&this.request()}liveTaps(e){return!this.hand||this.manual?[]:(this.hand.prune(e),this.hand.taps.filter(s=>e-s.t0<Le))}draw(e=!1){if(!this.cols||this.destroyed)return;let s=performance.now(),i=this.g,a=this.dpr,r=s/1e3;i.clearRect(0,0,this.canvas.width,this.canvas.height),i.drawImage(this.base,0,0);let o=this.pointer&&!this.still&&!this.manual?this.pointer:null;if(e&&!o){let d=this.clock;o={x:this.cssW*(.3+.12*Math.sin(d*.21+1)),y:this.cssH*(.5+.12*Math.sin(d*.17))}}let n=this.liveTaps(r);if(o||n.length){let d=this.mask.getContext("2d");if(!d)return;if(d.globalCompositeOperation="source-over",d.clearRect(0,0,this.mask.width,this.mask.height),o){let u=(this.o.beam??150)*a,l=d.createRadialGradient(o.x*a,o.y*a,0,o.x*a,o.y*a,u);l.addColorStop(0,"rgba(0,0,0,0.95)"),l.addColorStop(.45,"rgba(0,0,0,0.5)"),l.addColorStop(1,"rgba(0,0,0,0)"),d.fillStyle=l,d.fillRect(o.x*a-u,o.y*a-u,u*2,u*2)}for(let u of n){let l=r-u.t0,h=Math.pow(1-l/Le,2)*Math.min(1,l/.1);d.strokeStyle=`rgba(0,0,0,${(.9*h).toFixed(3)})`,d.lineWidth=(14+l*10)*a,u.force<0?$e(d,u.x*a,u.y*a,(34+28*Math.min(1,l/.7))*a):(d.beginPath(),d.arc(u.x*a,u.y*a,Math.max(1,l*(this.o.tapSpeed??220)*a),0,Math.PI*2)),d.stroke()}d.globalCompositeOperation="source-in",d.drawImage(this.bright,0,0),d.globalCompositeOperation="source-over",i.drawImage(this.mask,0,0)}this.frames++,this.drawMs.push(performance.now()-s),this.drawMs.length>50&&this.drawMs.shift()}};var p={confetti:{dark:["#8ea6ff","#4f7dff","#b38cff"],light:["#2f5bea","#f04e64","#f5b301"],mid:.55},brand:{dark:["#9db4ff","#5b82fa","#2f5bea"],light:["#5b82fa","#315dd5","#1d3b9a"],mid:.5},ember:{dark:["#ffd27a","#ff7a45","#ff3d6e"],light:["#f59e0b","#ea580c","#e11d48"],mid:.5},aurora:{dark:["#5eead4","#60a5fa","#c084fc"],light:["#0d9488","#2563eb","#9333ea"],mid:.5},frost:{dark:["#ffffff","#cfe0ff","#8fb2ff"],light:["#64748b","#334155","#0f172a"],mid:.5},mono:{dark:["ink","ink","ink"],light:["ink","ink","ink"],mid:.5},love:{dark:["#ff8fb1","#ff4d7d","#c2185b"],light:["#f472b6","#e11d48","#9f1239"],mid:.5},neon:{dark:["#22d3ee","#a855f7","#f43f5e"],light:["#0891b2","#7c3aed","#db2777"],mid:.5},honey:{dark:["#fde68a","#f59e0b","#b45309"],light:["#f59e0b","#d97706","#92400e"],mid:.5},ocean:{dark:["#a5f3fc","#38bdf8","#2563eb"],light:["#06b6d4","#0284c7","#1e40af"],mid:.5},garden:{dark:["#fde047","#a3e635","#22c55e"],light:["#eab308","#65a30d","#15803d"],mid:.5},radar:{dark:["#bbf7d0","#4ade80","#15803d"],light:["#16a34a","#15803d","#14532d"],mid:.5},heat:{dark:["#fef08a","#fb923c","#7c3aed"],light:["#ef4444","#f59e0b","#3b82f6"],mid:.45},candy:{dark:["#f9a8d4","#c4b5fd","#93c5fd"],light:["#ec4899","#8b5cf6","#3b82f6"],mid:.5},ice:{dark:["#ffffff","#e0f2fe","#bae6fd"],light:["#94a3b8","#64748b","#475569"],mid:.5},fire:{dark:["#fef3c7","#fb923c","#dc2626"],light:["#f59e0b","#ea580c","#b91c1c"],mid:.45},frostBlue:{dark:["#ffffff","#bcd4ff","#3b82f6"],light:["#0a0a0c","#1e3a8a","#3b82f6"],mid:.5},silver:{dark:["#ffffff","#a1a1aa","#3f3f46"],light:["#0a0a0a","#52525b","#a1a1aa"],mid:.5},chrome:{dark:["#ffffff","#d4d8de","#7b8494"],light:["#0b0c0e","#5b6270","#b6bcc6"],mid:.45},steel:{dark:["#f8fafc","#94a3b8","#1e40af"],light:["#0b0f17","#334155","#7f93ad"],mid:.5},champagne:{dark:["#ffffff","#e8d9b5","#a8874e"],light:["#0c0a07","#6b5634","#b8975a"],mid:.5}},g={prism:{dark:["#5b9bff","#ff6257","#ffc53d","#3ddc84"],light:["#1a73e8","#d93025","#e8a200","#188038"]},prism5:{dark:["#5b9bff","#ff6257","#ffc53d","#3ddc84","#b388ff"],light:["#1a73e8","#d93025","#e8a200","#188038","#7c3aed"]},sunset:{dark:["#ff7a59","#ffb347","#ff5fa2","#a78bfa"],light:["#e8552f","#d98200","#db2777","#7c3aed"]},tropic:{dark:["#2dd4bf","#a3e635","#38bdf8","#f472b6"],light:["#0d9488","#4d7c0f","#0284c7","#db2777"]},devtribe:{dark:["#22d3ee","#8b5cf6","#f472b6","#e0e7ff"],light:["#0891b2","#7c3aed","#db2777","#334155"]},pastel:{dark:["#f9a8d4","#a5b4fc","#86efac","#fde68a"],light:["#ec4899","#6366f1","#16a34a","#d97706"]},neon:{dark:["#00f5d4","#f15bb5","#fee440","#9b5de5","#00bbf9"],light:["#0f9d8a","#d6338f","#c9a800","#7c3aed","#0284c7"]},jewel:{dark:["#34d399","#60a5fa","#a78bfa","#f472b6","#fbbf24"],light:["#059669","#2563eb","#7c3aed","#db2777","#d97706"]},spectrum:{dark:["#f87171","#fb923c","#facc15","#4ade80","#60a5fa","#c084fc"],light:["#dc2626","#ea580c","#ca8a04","#16a34a","#2563eb","#9333ea"]},ocean:{dark:["#22d3ee","#38bdf8","#818cf8","#5eead4"],light:["#0891b2","#0284c7","#4f46e5","#0d9488"]}},k={outline:"wave",wave:{amp:.1,cycles:1.2,bend:.6,spread:.24,floor:.3},spring:.3,follow:1.4,wander:.45,home:[.5,.5],band:115,edge:30,inner:0,patch:.12,rest:.025,size:13,spacing:17,push:16,drift:4,strength:.24},fe=[{name:"halo-confetti",effect:"halo-field",title:"Halo field, confetti",blurb:"The reference look: a scatter of tiny dashes that grow and turn outward where a soft halo passes. The halo follows the mouse and breathes; blue to coral to gold.",mount:(t,e)=>c(t,{palette:p.confetti,...e})},{name:"halo-azure",effect:"halo-field",title:"Halo field, azure",blurb:"The confetti halo in our blues only. For a blue hero or sign-in screen.",mount:(t,e)=>c(t,{palette:p.brand,...e})},{name:"halo-orbit",effect:"halo-field",title:"Halo orbit",blurb:"The dashes turn to run around the halo instead of away from it, with a slow spin: a vortex that follows the mouse.",mount:(t,e)=>c(t,{palette:p.aurora,turn:"orbit",spin:.15,push:10,wobble:.3,...e})},{name:"halo-dots",effect:"halo-field",title:"Halo dots",blurb:"Round dots instead of dashes, a little denser. The quietest halo: a lens of colour moving over a dot field.",mount:(t,e)=>c(t,{palette:p.confetti,shape:"dot",size:6,aspect:1,spacing:16,push:12,...e})},{name:"halo-sparks",effect:"halo-field",title:"Halo sparks",blurb:"Long thin needles pointed by a slow flow field, warm ember colours. Reads as heat or energy.",mount:(t,e)=>c(t,{palette:p.ember,shape:"needle",turn:"flow",size:20,aspect:.16,spacing:22,wobble:.9,...e})},{name:"halo-shards",effect:"halo-field",title:"Halo shards",blurb:"Small triangles that point away from the halo like a burst; aurora colours. For launch and announcement pages.",mount:(t,e)=>c(t,{palette:p.aurora,shape:"shard",size:11,aspect:.7,spacing:22,push:26,...e})},{name:"halo-twin",effect:"halo-field",title:"Halo twins",blurb:"Two halos wander apart; the mouse leads the first. Where they cross, both light. For wide heroes and big screens.",mount:(t,e)=>c(t,{palette:p.confetti,halos:2,radius:.2,wander:.22,...e})},{name:"halo-starfield",effect:"halo-field",title:"Halo starfield",blurb:"White and ice-blue dots, a wide slow halo and soft patches everywhere. A night sky that brightens where you look.",mount:(t,e)=>c(t,{palette:p.frost,shape:"dot",size:4.5,aspect:1,spacing:13,radius:.36,patch:.6,inner:.45,follow:.9,push:8,...e})},{name:"halo-mono",effect:"halo-field",title:"Halo field, ink",blurb:"The confetti halo drawn in the host text colour only. For quiet pages where colour would compete.",mount:(t,e)=>c(t,{palette:p.mono,strength:.22,...e})},{name:"halo-heart",effect:"halo-field",title:"Heart halo",blurb:"The light follows a heart-shaped outline instead of a ring, and the marks are little hearts. Love pages, thank-you screens, Valentine offers.",mount:(t,e)=>c(t,{palette:p.love,outline:"heart",shape:"heart",size:14,spacing:20,radius:.44,band:110,push:14,rest:.06,...e})},{name:"halo-comet",effect:"halo-field",title:"Comet trail",blurb:"Five halos chase the mouse in a line, each smaller and fainter, so a fast move leaves a comet tail of dashes.",mount:(t,e)=>c(t,{palette:p.fire,mode:"trail",count:6,radius:.16,band:60,edge:26,...e})},{name:"halo-black-hole",effect:"halo-field",title:"Black hole",blurb:'The halo pulls the marks in and spins them round it. Dark, violet, a little ominous. Good for "everything in one place" messages.',mount:(t,e)=>c(t,{palette:p.neon,turn:"orbit",pull:40,swirl:46,push:0,inner:.7,radius:.18,glow:.4,...e})},{name:"halo-supernova",effect:"halo-field",title:"Supernova",blurb:"Shards blow outward hard from the halo; every click is a big shockwave. Launch day, big announcements.",mount:(t,e)=>c(t,{palette:p.fire,shape:"shard",size:12,aspect:.7,push:42,tapPush:2.6,tapSpeed:520,breathe:.25,...e})},{name:"halo-rainbow",effect:"halo-field",title:"Rainbow wheel",blurb:"Colour follows the angle round the halo, a full slowly turning colour wheel. Playful, creative-tool pages.",mount:(t,e)=>c(t,{rainbow:!0,colorMode:"angle",hueSpeed:.04,...e})},{name:"halo-sonar",effect:"halo-field",title:"Sonar",blurb:'A green grid of dots; the halo sends a ring out on its own every two seconds, like a radar sweep. Monitoring, uptime, "always watching".',mount:(t,e)=>c(t,{palette:p.radar,layout:"grid",shape:"dot",size:5,spacing:18,rest:.12,pulse:{everyS:2.2,at:"halo",force:.9},tapSpeed:300,push:6,...e})},{name:"halo-sunflower",effect:"halo-field",title:"Sunflower",blurb:"Dots laid out in a sunflower spiral from the centre, coloured by distance from the halo. Organic, calm, growth stories.",mount:(t,e)=>c(t,{palette:p.garden,layout:"spiral",shape:"dot",size:6,spacing:17,colorMode:"distance",rest:.1,push:10,...e})},{name:"halo-lens",effect:"halo-field",title:"Magnifier",blurb:'A plain dot grid that bulges outward under the halo like a lens, with every dot inside lit. Zoom, detail, "look closer".',mount:(t,e)=>c(t,{palette:p.brand,layout:"grid",shape:"dot",size:6,spacing:20,rest:.22,inner:.95,push:34,band:60,edge:30,...e})},{name:"halo-hive",effect:"halo-field",title:"Hive",blurb:'Hexagon marks on a honeycomb layout in honey colours. Teams, communities, "your hive".',mount:(t,e)=>c(t,{palette:p.honey,layout:"hex",shape:"hex",size:10,spacing:22,rest:.1,push:12,wobble:0,turn:"heading",heading:30,...e})},{name:"halo-plus-grid",effect:"halo-field",title:"Plus grid",blurb:"A Swiss grid of plus signs that light where the halo passes. Clean, technical, product and pricing pages.",mount:(t,e)=>c(t,{palette:p.mono,layout:"grid",shape:"plus",size:11,spacing:26,rest:.3,push:8,wobble:0,turn:"heading",heading:0,...e})},{name:"halo-snow",effect:"halo-field",title:"Snowfall",blurb:"White dots drift down and wrap round; under the halo they brighten and get pushed aside. Winter and holiday pages.",mount:(t,e)=>c(t,{palette:p.ice,shape:"dot",size:6.5,spacing:16,fall:[6,34],rest:.34,push:26,twinkle:.3,...e})},{name:"halo-bubbles",effect:"halo-field",title:"Bubbles",blurb:'Hollow rings rise and wrap; the halo inflates the ones it passes. Water, freshness, "fizz".',mount:(t,e)=>c(t,{palette:p.ocean,shape:"ring",size:11,spacing:24,fall:[0,-26],rest:.14,push:18,...e})},{name:"halo-fireflies",effect:"halo-field",title:"Fireflies",blurb:"Warm glowing dots blink on and off at their own pace; the halo gathers a cloud of them. Evening, cosy, warm brands.",mount:(t,e)=>c(t,{palette:p.honey,shape:"dot",size:5,spacing:30,twinkle:1,glow:.8,rest:.08,patch:.7,inner:.5,follow:.8,...e})},{name:"halo-twinkle",effect:"halo-field",title:"Twinkle stars",blurb:'Small five-point stars that twinkle; the halo makes them bloom. Night sections, rewards, "you are a star".',mount:(t,e)=>c(t,{palette:p.candy,shape:"star",size:13,spacing:22,twinkle:.8,rest:.22,push:12,...e})},{name:"halo-vortex",effect:"halo-field",title:"Vortex",blurb:'Dashes swirl hard round the halo like water down a drain, tails pointing along the spin. Automation, "it all flows".',mount:(t,e)=>c(t,{palette:p.ocean,turn:"orbit",swirl:60,pull:12,push:4,spin:.25,radius:.22,...e})},{name:"halo-magnet",effect:"halo-field",title:"Magnet field",blurb:'The mouse is one pole and a slow drifting point is the other; every dash lines up along the field lines between them. Science, "connecting two sides".',mount:(t,e)=>c(t,{palette:p.neon,mode:"anchor",turn:"dipole",rest:.3,wobble:.05,push:6,...e})},{name:"halo-iron-filings",effect:"halo-field",title:"Iron filings",blurb:"The magnet field drawn in thin grey needles, dense, like filings on paper. Serious, engineering, B2B.",mount:(t,e)=>c(t,{palette:p.mono,mode:"anchor",turn:"dipole",shape:"needle",size:15,aspect:.16,spacing:13,rest:.7,wobble:.03,push:4,...e})},{name:"halo-party",effect:"halo-field",title:"Party confetti",blurb:"Mixed shapes (dashes, dots, rings, plus signs, stars, arrows) spinning in shifting rainbow colours; clicks throw them. Celebrations, sign-up success.",mount:(t,e)=>c(t,{shape:"mixed",rainbow:!0,colorMode:"cycle",hueSpeed:.08,turn:"spin",spin:1.2,size:11,tapPush:2.2,...e})},{name:"halo-scanner",effect:"halo-field",title:"Scanner",blurb:"The light is a horizontal line that follows the mouse up and down, like a document scanner. Reading, checking, AI review.",mount:(t,e)=>c(t,{palette:p.brand,outline:"line",layout:"grid",shape:"dash",spacing:16,size:10,band:90,edge:20,turn:"heading",heading:90,wobble:.1,push:10,...e})},{name:"halo-crosshair",effect:"halo-field",title:"Crosshair",blurb:"Two lines of light cross at the mouse over a grid of plus signs. Targeting, precision, analytics.",mount:(t,e)=>c(t,{palette:p.radar,outline:"cross",layout:"grid",shape:"plus",size:7,spacing:22,band:50,edge:14,rest:.08,follow:4,push:6,wobble:0,turn:"heading",heading:0,...e})},{name:"halo-square",effect:"halo-field",title:"Square halo",blurb:"A rounded-square outline of light, like an app icon frame, with dashes pointing out. Apps, product tiles, tech.",mount:(t,e)=>c(t,{palette:p.aurora,outline:"square",radius:.24,...e})},{name:"halo-starburst",effect:"halo-field",title:"Starburst",blurb:"A five-point star outline that breathes, with shards pushed outward from it. Rewards, five-star reviews.",mount:(t,e)=>c(t,{palette:p.honey,outline:"star",shape:"shard",size:11,aspect:.7,radius:.32,push:22,...e})},{name:"halo-rain",effect:"halo-field",title:"Rain on a pond",blurb:'Raindrops land at random and send small rings across a calm dot field; the halo is a soft lit patch. Calm, wellness, "a fresh start".',mount:(t,e)=>c(t,{palette:p.ocean,shape:"dot",size:5,spacing:15,rest:.08,inner:.25,pulse:{everyS:.9,at:"random",force:.6},tapSpeed:160,push:8,...e})},{name:"halo-scroll",effect:"halo-field",title:"Scroll light",blurb:"The halo sits at the middle of the screen and travels down the section as you scroll; the mouse moves it sideways. Long landing pages, story pages.",mount:(t,e)=>c(t,{palette:p.confetti,mode:"scroll",radius:.24,...e})},{name:"halo-kaleido",effect:"halo-field",title:"Kaleidoscope",blurb:'Your halo is copied into all four corners, mirrored, so one mouse draws a symmetric pattern. Creative, playful, "see it from every side".',mount:(t,e)=>c(t,{palette:p.candy,mode:"mirror",rainbow:!0,colorMode:"angle",hueSpeed:.03,radius:.18,...e})},{name:"halo-orbiters",effect:"halo-field",title:"Orbiters",blurb:'Three small halos circle the mouse like moons. Integrations, "everything around you", ecosystems.',mount:(t,e)=>c(t,{palette:p.aurora,mode:"orbit",count:3,radius:.2,orbitSize:1.3,orbitSpeed:.1,...e})},{name:"halo-arrows",effect:"halo-field",title:"Point to it",blurb:"Chevrons all point toward the halo, so the page points at whatever the mouse is on. Put it behind a call-to-action.",mount:(t,e)=>c(t,{palette:p.brand,shape:"chevron",turn:"inward",size:13,spacing:24,rest:.38,push:-10,wobble:.1,...e})},{name:"halo-heatmap",effect:"halo-field",title:"Heat map",blurb:'Dots coloured hot at the halo and cool far away, a live heat map following the mouse. Analytics, "see where attention goes".',mount:(t,e)=>c(t,{palette:p.heat,shape:"dot",layout:"grid",size:7,spacing:16,colorMode:"distance",rest:.35,inner:.8,push:6,radius:.26,...e})},{name:"halo-neon",effect:"halo-field",title:"Neon",blurb:"Glowing dashes whose colours slowly cycle cyan, violet and pink. Best on dark. Nightlife, gaming, creators.",mount:(t,e)=>c(t,{palette:p.neon,glow:.9,colorMode:"cycle",hueSpeed:.06,aspect:.22,...e})},{name:"halo-azure-pulse",effect:"halo-field",title:"Azure pulse",blurb:'The azure halo sends a soft ring out every three seconds, like a message going out. Sign-in, onboarding, "message sent".',mount:(t,e)=>c(t,{palette:p.brand,pulse:{everyS:3,at:"halo",force:.7},tapSpeed:260,...e})},{name:"halo-multi",effect:"halo-field",title:"Multicolor halo",blurb:"The halo in full colour: every dash is blue, red, yellow or green, and grows and turns outward where the halo passes.",mount:(t,e)=>c(t,{swatches:g.prism,colorMode:"seed",...e})},{name:"halo-multi-arc",effect:"halo-field",title:"Colour arc",blurb:"Four colours in slices round the halo, slowly turning, so the light reads like a spinning colour ring.",mount:(t,e)=>c(t,{swatches:g.prism,colorMode:"angle",hueSpeed:.05,...e})},{name:"halo-multi-patches",effect:"halo-field",title:"Colour patches",blurb:"Big soft areas of one colour drift across the field; the halo lights whichever patch it is over.",mount:(t,e)=>c(t,{swatches:g.prism5,colorMode:"noise",colorScale:1.6,...e})},{name:"halo-multi-dots",effect:"halo-field",title:"Multicolor dots",blurb:"Round dots in five colours, pushed out by the halo like beads on a table.",mount:(t,e)=>c(t,{swatches:g.prism5,colorMode:"seed",shape:"dot",size:6,aspect:1,spacing:16,push:14,...e})},{name:"halo-multi-sunset",effect:"halo-field",title:"Sunset confetti",blurb:"Coral, amber, pink and violet dashes. Warm and friendly for offers and events.",mount:(t,e)=>c(t,{swatches:g.sunset,colorMode:"seed",...e})},{name:"halo-multi-tropic",effect:"halo-field",title:"Tropic confetti",blurb:"Teal, lime, sky and pink shards. Fresh and summery.",mount:(t,e)=>c(t,{swatches:g.tropic,colorMode:"seed",shape:"shard",size:11,aspect:.7,spacing:22,push:24,...e})},{name:"halo-multi-devtribe",effect:"halo-field",title:"DevTribe multicolor",blurb:"Cyan, violet, pink and white dashes with a soft glow: the DevTribe Labs colours, one per mark.",mount:(t,e)=>c(t,{swatches:g.devtribe,colorMode:"seed",glow:.45,...e})},{name:"halo-multi-pastel",effect:"halo-field",title:"Pastel confetti",blurb:"Soft pink, lilac, mint and butter. Gentle on light pages.",mount:(t,e)=>c(t,{swatches:g.pastel,colorMode:"seed",rest:.08,...e})},{name:"halo-multi-comet",effect:"halo-field",title:"Multicolor comet",blurb:"A comet tail of six halos chases the mouse, each mark its own colour.",mount:(t,e)=>c(t,{swatches:g.neon,colorMode:"seed",mode:"trail",count:6,radius:.16,band:60,edge:26,...e})},{name:"halo-multi-orbit",effect:"halo-field",title:"Multicolor orbiters",blurb:"Three halos circle the mouse, lighting jewel-coloured dashes as they go.",mount:(t,e)=>c(t,{swatches:g.jewel,colorMode:"seed",mode:"orbit",count:3,radius:.2,orbitSize:1.3,orbitSpeed:.1,...e})},{name:"halo-multi-stars",effect:"halo-field",title:"Multicolor stars",blurb:"Twinkling stars in six colours. Celebrations, launches, sign-up success.",mount:(t,e)=>c(t,{swatches:g.spectrum,colorMode:"seed",shape:"star",size:13,spacing:22,twinkle:.8,rest:.18,push:12,...e})},{name:"halo-multi-grid",effect:"halo-field",title:"Multicolor grid",blurb:"A tidy grid of short dashes; the halo pushes them aside in four colours. Calm and techy.",mount:(t,e)=>c(t,{swatches:g.prism,colorMode:"seed",layout:"grid",spacing:18,size:10,push:16,wobble:.15,...e})},{name:"halo-multi-ocean",effect:"halo-field",title:"Ocean multicolor",blurb:"Cyan, sky, indigo and sea green, in slow drifting patches. Cool and calm.",mount:(t,e)=>c(t,{swatches:g.ocean,colorMode:"noise",colorScale:1.4,...e})},{name:"halo-multi-spectrum",effect:"halo-field",title:"Spectrum ring",blurb:"Six colours in slices round the halo that turn as you move. Bold and playful.",mount:(t,e)=>c(t,{swatches:g.spectrum,colorMode:"angle",hueSpeed:.03,radius:.3,...e})},{name:"halo-wave",effect:"halo-field",title:"Colour wave",blurb:"One soft wave of light runs across the whole screen. The mouse pulls it up or down, and it swings past and settles. Four flat colours, very quiet.",mount:(t,e)=>c(t,{...k,swatches:g.prism,colorMode:"seed",...e})},{name:"halo-wave-silk",effect:"halo-field",title:"Silk ribbons",blurb:"Three thin ribbons of needles flow side by side across the screen, each its own colour, all lying along the current.",mount:(t,e)=>c(t,{...k,wave:{amp:.09,cycles:1.1,strands:3,gap:.08,bend:.55,spread:.26,floor:.35},swatches:g.prism,colorMode:"strand",shape:"needle",aspect:.16,size:16,spacing:14,turn:"along",wobble:.12,band:30,edge:10,glow:.18,...e})},{name:"halo-wave-tide",effect:"halo-field",title:"Tide lines",blurb:"Five far-apart waves stacked down the page like contour lines on a chart. Barely there until the mouse comes near.",mount:(t,e)=>c(t,{...k,wave:{amp:.06,cycles:1.6,speed:.22,strands:5,gap:.17,bend:.4,spread:.3,floor:.22,harmonic:.45},swatches:g.ocean,colorMode:"across",colorScale:1.2,shape:"dot",size:4.5,aspect:1,spacing:15,band:22,edge:8,push:6,...e})},{name:"halo-wave-aurora",effect:"halo-field",title:"Aurora wave",blurb:"A wide, soft band of glowing dashes, cyan to violet left to right, that drifts like the northern lights.",mount:(t,e)=>c(t,{...k,wave:{amp:.13,cycles:.8,speed:.18,bend:.45,spread:.32,floor:.45,harmonic:.5,breathe:.4},swatches:g.devtribe,colorMode:"across",colorScale:.9,hueSpeed:.01,band:120,edge:30,glow:.4,size:11,...e})},{name:"halo-wave-swing",effect:"halo-field",title:"Pendulum wave",blurb:"Full width: a diagonal wave that swings hard past the mouse and rocks back. Four colours.",mount:(t,e)=>c(t,{...k,wave:{amp:.11,cycles:1,bend:.9,spread:.3,floor:.25,tilt:-.22},spring:.55,swatches:g.prism,colorMode:"seed",push:22,...e})},{name:"halo-wave-light",effect:"halo-field",title:"Paper wave",blurb:"Made for white pages: small deep-coloured dashes, lots of air, one gentle wave.",mount:(t,e)=>c(t,{...k,swatches:g.prism,colorMode:"seed",spacing:22,size:10,rest:.05,strength:.26,...e})},{name:"halo-wave-sweep",effect:"halo-field",title:"Spectrum sweep",blurb:"Six colours laid left to right across the wave, sliding slowly to the right as the crests travel.",mount:(t,e)=>c(t,{...k,wave:{amp:.1,cycles:1.4,speed:.4,bend:.6,floor:.32},swatches:g.spectrum,colorMode:"across",colorScale:1.5,hueSpeed:.02,...e})},{name:"halo-wave-braid",effect:"halo-field",title:"Braid",blurb:"Two waves on the same line, out of step, so they cross and part again across the screen. Cyan and violet.",mount:(t,e)=>c(t,{...k,wave:{amp:.09,cycles:1.3,strands:2,gap:0,bend:.6,harmonic:.55,floor:.32},swatches:{dark:["#22d3ee","#a78bfa"],light:["#0891b2","#7c3aed"]},colorMode:"strand",turn:"along",shape:"needle",aspect:.18,size:14,wobble:.1,band:40,edge:14,glow:.25,...e})},{name:"halo-wave-pulse",effect:"halo-field",title:"Wave and pulse",blurb:"A wave of five-colour dots, and every few seconds a ring of light rolls out from where it bends.",mount:(t,e)=>c(t,{...k,swatches:g.prism5,colorMode:"seed",shape:"dot",size:5.5,aspect:1,spacing:17,push:10,pulse:{everyS:5,at:"halo",force:.55},tapSpeed:240,...e})},{name:"halo-wave-ink",effect:"halo-field",title:"Ink wave",blurb:"The wave in the page text colour only. For editorial pages where colour would shout.",mount:(t,e)=>c(t,{...k,palette:p.mono,rest:.04,strength:.22,...e})},{name:"halo-wave-ember",effect:"halo-field",title:"Ember current",blurb:"Two warm currents of coral, amber, pink and violet, the marks lying along the flow like sparks on a river.",mount:(t,e)=>c(t,{...k,wave:{amp:.1,cycles:1.2,strands:2,gap:.08,bend:.6,floor:.3},swatches:g.sunset,colorMode:"seed",turn:"along",shape:"shard",size:9,aspect:.5,wobble:.3,...e})},{name:"halo-wave-grid",effect:"halo-field",title:"Grid wave",blurb:"A tidy grid of short dashes; the wave rolls through it and pushes them aside. Calm and techy.",mount:(t,e)=>c(t,{...k,swatches:g.prism,colorMode:"across",colorScale:1,layout:"grid",spacing:18,size:9,wobble:.12,push:12,...e})},{name:"halo-wave-frost",effect:"halo-field",title:"Frost wave",blurb:"White on black that fades to blue across the screen. On a white page: black fading to blue.",mount:(t,e)=>c(t,{...k,palette:p.frostBlue,colorMode:"fade",colorScale:1,hueSpeed:.008,...e})},{name:"halo-wave-silver",effect:"halo-field",title:"Silver wave",blurb:"White on black that fades into the dark at the far side. On white: black fading to silver.",mount:(t,e)=>c(t,{...k,palette:p.silver,colorMode:"fade",colorScale:1,hueSpeed:.008,...e})},{name:"halo-wave-chrome-silk",effect:"halo-field",title:"Chrome silk",blurb:"Three thin ribbons in chrome tones, bright white to cool metal, lying along the current.",mount:(t,e)=>c(t,{...k,wave:{amp:.09,cycles:1.1,strands:3,gap:.08,bend:.55,spread:.26,floor:.35},palette:p.chrome,colorMode:"fade",colorScale:1.4,hueSpeed:.01,shape:"needle",aspect:.16,size:16,spacing:14,turn:"along",wobble:.12,band:30,edge:10,glow:.12,twinkle:.2,strength:.3,...e})},{name:"halo-wave-moon-tide",effect:"halo-field",title:"Moon tide",blurb:"Five faint tide lines of white dots that cool to blue. Almost nothing until the mouse comes near.",mount:(t,e)=>c(t,{...k,wave:{amp:.06,cycles:1.6,speed:.22,strands:5,gap:.17,bend:.4,spread:.3,floor:.22,harmonic:.45},palette:p.frostBlue,colorMode:"fade",colorScale:1.2,shape:"dot",size:4.5,aspect:1,spacing:15,band:22,edge:8,push:6,...e})},{name:"halo-wave-mist",effect:"halo-field",title:"Mist band",blurb:"A wide, soft band of glowing dashes, white to smoke grey. Like breath on glass.",mount:(t,e)=>c(t,{...k,wave:{amp:.13,cycles:.8,speed:.18,bend:.45,spread:.32,floor:.45,harmonic:.5,breathe:.4},palette:p.silver,colorMode:"fade",colorScale:.9,band:120,edge:30,glow:.35,size:11,...e})},{name:"halo-wave-steel-swing",effect:"halo-field",title:"Steel pendulum",blurb:"The diagonal pendulum wave in steel: white to slate to deep blue, swinging past the mouse.",mount:(t,e)=>c(t,{...k,wave:{amp:.11,cycles:1,bend:.9,spread:.3,floor:.25,tilt:-.22},spring:.55,palette:p.steel,colorMode:"fade",colorScale:1,push:22,...e})},{name:"halo-wave-champagne-braid",effect:"halo-field",title:"Champagne braid",blurb:"Two waves that cross and part, fading from white to champagne and bronze. On white: black to gold.",mount:(t,e)=>c(t,{...k,wave:{amp:.09,cycles:1.3,strands:2,gap:0,bend:.6,harmonic:.55,floor:.32},palette:p.champagne,colorMode:"fade",colorScale:1.2,hueSpeed:.01,turn:"along",shape:"needle",aspect:.18,size:14,wobble:.1,band:40,edge:14,glow:.2,twinkle:.2,strength:.3,...e})},{name:"halo-wave-graphite-grid",effect:"halo-field",title:"Graphite grid",blurb:"A tidy grid of short dashes in silver tones that the wave rolls through. Quiet and exact.",mount:(t,e)=>c(t,{...k,palette:p.silver,colorMode:"fade",colorScale:1,layout:"grid",spacing:18,size:9,wobble:.12,push:12,...e})},{name:"wind-mixed",effect:"glyph-wind",title:"Glyph wind",blurb:"A fine grid of tiny letters and digits, nearly all dark. Soft gusts of light travel across on a slight diagonal, bending and curling, with thin streaks; the brightest spots turn faintly blue. Like wind over water.",mount:(t,e)=>R(t,{charset:C.mixed,...e})},{name:"wind-figured",effect:"glyph-wind",title:"Glyph wind, figured",blurb:"The same wind over ones and zeros with a few letters mixed in, a little sparser. For data, AI and developer pages.",mount:(t,e)=>R(t,{charset:C.figured,fill:.4,...e})},{name:"wind-azure",effect:"glyph-wind",title:"Glyph wind, azure",blurb:"The wind over letters only, with the glow in a strong blue. For blue heroes and sign-in screens.",mount:(t,e)=>R(t,{charset:C.letters,glow:{dark:"#5b82fa",light:"#3a63f0"},...e})},{name:"wind-chunky",effect:"glyph-wind",title:"Glyph wind, chunky",blurb:"Cells and type about twice the size, a slower flicker: a terminal seen across a room.",mount:(t,e)=>R(t,{charset:C.mixed,cellCss:13,fontSizeCss:18,flick:.5,...e})},{name:"water-binary",effect:"glyph-water",title:"Glyph water",blurb:"No wind. Ones and zeros that light only where rings pass: one from every click, and a slow drip somewhere random every few seconds.",mount:(t,e)=>N(t,{charset:C.binary,...e})},{name:"water-dots",effect:"glyph-water",title:"Water dots",blurb:"The same rings lighting a grid of small dots instead of characters.",mount:(t,e)=>N(t,{mark:"dot",cellCss:9,rest:.14,...e})},{name:"rain-hex",effect:"glyph-rain",title:"Hex rain",blurb:"No gusts. Thin columns of hex digits drift slowly downward, lit in vertical streaks with a brighter head.",mount:(t,e)=>X(t,{charset:C.hex,...e})},{name:"rain-sparse",effect:"glyph-rain",title:"Sparse rain",blurb:"A few falling columns, larger type, lots of dark between. The calmest rain.",mount:(t,e)=>X(t,{charset:C.hex,cellCss:11,fontSizeCss:15,density:.1,rainLength:220,...e})},{name:"flow-strokes",effect:"flow-field",title:"Flow strokes",blurb:"The wind field drawn as short strokes, each pointing along the local flow; strokes facing the light catch a little more of it, so they shimmer as the flow turns. No characters.",mount:(t,e)=>Y(t,{mark:"stroke",cellCss:10,...e})},{name:"flow-dots",effect:"flow-field",title:"Flow dots",blurb:"The wind field lighting a grid of dots. The quietest of the family.",mount:(t,e)=>Y(t,{mark:"dot",cellCss:9,strength:.18,...e})},{name:"shapes-wind",effect:"glyph-wind",title:"Shapes in the wind",blurb:"Each cell shows one of five tiny shapes (circle, rounded square, triangle, diamond, ring), stepping through them on the flicker and turned to face the flow.",mount:(t,e)=>R(t,{mark:"shape",cellCss:10,...e})},{name:"shapes-water",effect:"glyph-water",title:"Shapes on water",blurb:"The same five shapes, lit only by rings from clicks and slow drips.",mount:(t,e)=>N(t,{mark:"shape",cellCss:10,...e})},{name:"flashlight-grid",effect:"cursor-flashlight",title:"Flashlight grid",blurb:"A plain 2D-canvas look, no WebGL: a still grid of dim characters, and a soft round beam follows the mouse and brightens what is under it. A click sends one ring. Draws nothing while idle. The fallback when WebGL2 is refused.",mount:(t,e)=>j(t,{...e})},{name:"flashlight-binary",effect:"cursor-flashlight",title:"Flashlight, binary",blurb:"The flashlight over a denser grid of ones and zeros, with a wider beam.",mount:(t,e)=>j(t,{charset:C.binary,cellCss:7,fontSizeCss:9,beam:220,...e})}];function se(t){return fe.find(e=>e.name===t)}var Re=new Set(["no-webgl2","software-renderer","shader-link-failed","shader-link-timeout","mount-error"]),Je=["theme","seed","strength","zIndex","idleSleepS","heartEvery","color","glow"],ce=class{constructor(e,s,i,a){this.host=e;this.p=s;this.overrides=i;this.fallback=a;this.swapped=!1;let r=i.onStatus,o=n=>{r?.(n),Re.has(n)&&queueMicrotask(()=>this.swap())};this.inner=s.mount(e,{...i,onStatus:o}),Re.has(this.inner.status)&&this.swap()}swap(){if(this.swapped||this.inner.status==="destroyed")return;this.swapped=!0;let e={};for(let s of Je)s in this.overrides&&(e[s]=this.overrides[s]);this.overrides.onStatus&&(e.onStatus=this.overrides.onStatus),this.inner=this.fallback.mount(this.host,e)}get preset(){return this.swapped?this.fallback.name:this.p.name}get status(){return this.inner.status}destroy(){this.swapped=!0,this.inner.destroy()}wake(){this.inner.wake()}redraw(){this.inner.redraw()}advance(e){this.inner.advance(e)}seek(e){this.inner.seek(e)}tap(e,s,i){this.inner.tap(e,s,i)}setCalm(e){this.inner.setCalm(e)}stats(){return this.inner.stats()}};function We(t,e,s={},i=!0){let a=se(t);if(!a)throw new Error(`unknown ambient preset: ${t}`);return!i||a.effect==="cursor-flashlight"?a.mount(e,s):new ce(e,a,s,se("flashlight-grid"))}return Be(Qe);})();
