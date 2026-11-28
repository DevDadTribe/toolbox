function z(){return typeof window>"u"||!window.matchMedia?!0:window.matchMedia("(forced-colors: active)").matches||window.matchMedia("(prefers-contrast: more)").matches}function U(){return typeof window>"u"||!window.matchMedia?!0:window.matchMedia("(prefers-reduced-motion: reduce)").matches}var re='a,button,input,textarea,select,label,summary,[contenteditable],[draggable="true"],[tabindex],[role="button"],[role="link"],[role="checkbox"],[role="radio"],[role="switch"],[role="tab"],[role="menuitem"],[role="option"],[role="slider"],[role="textbox"],[role="combobox"]';function X(l,e){if(!(l instanceof Element))return!1;let s=l.closest(re);return!!s&&e.contains(s)}var ne=/swiftshader|llvmpipe|warp|basic render|software/i;function Y(l){let e=null;try{e=l.getContext("webgl2",{alpha:!0,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:!1,powerPreference:"low-power",failIfMajorPerformanceCaveat:!0})}catch{e=null}if(!e)return"no-webgl2";let s="";try{let t=e.getExtension("WEBGL_debug_renderer_info");s=String(t?e.getParameter(t.UNMASKED_RENDERER_WEBGL):e.getParameter(e.RENDERER))}catch{s=""}if(ne.test(s))return"software-renderer";let a=!!e.getExtension("KHR_parallel_shader_compile");return{gl:e,parallel:a}}function q(l,e,s){let a=l.createShader(l.VERTEX_SHADER),t=l.createShader(l.FRAGMENT_SHADER),i=l.createProgram();return!a||!t||!i?null:(l.shaderSource(a,e),l.shaderSource(t,s),l.compileShader(a),l.compileShader(t),l.attachShader(i,a),l.attachShader(i,t),l.linkProgram(i),{program:i,vs:a,fs:t})}function j(l,e,s,a,t){let i=s?l.getExtension("KHR_parallel_shader_compile"):null,o=performance.now();return new Promise(n=>{let f=()=>{if(l.isContextLost())return n("shader-link-failed");if(i&&e.some(r=>!l.getProgramParameter(r.program,i.COMPLETION_STATUS_KHR))){if(performance.now()-o>a)return n("shader-link-timeout");setTimeout(f,50);return}for(let u of e)if(!l.getProgramParameter(u.program,l.LINK_STATUS))return t?.((l.getProgramInfoLog(u.program)||"")+`
`+(l.getShaderInfoLog(u.vs)||"")+`
`+(l.getShaderInfoLog(u.fs)||"")),n("shader-link-failed");n(!0)};f()})}var B=48,oe=2.4,k=6,_=3.6,C=class{constructor(e){this.o=e;this.wakes=[];this.taps=[];this.lastX=NaN;this.lastY=NaN;this.lastT=0;this.speed=0;this.clicks=0;this.off=[];let s=i=>{i.pointerType==="mouse"&&(this.o.onWake(),this.move(i.clientX,i.clientY,i.timeStamp/1e3))},a=i=>{if(this.o.onWake(),i.button!==0||i.pointerType!=="mouse"||X(i.target,this.o.clickTarget))return;let o=this.o.rect();this.clicks++;let n=this.o.heartEvery??3,f=n>0&&this.clicks%n===0;this.tap(i.clientX-o.left,i.clientY-o.top,f?-1.15:1,i.timeStamp/1e3)},t=()=>this.o.onWake();window.addEventListener("pointermove",s,{passive:!0}),this.o.clickTarget.addEventListener("pointerdown",a),window.addEventListener("keydown",t,{passive:!0}),this.off.push(()=>window.removeEventListener("pointermove",s),()=>this.o.clickTarget.removeEventListener("pointerdown",a),()=>window.removeEventListener("keydown",t))}destroy(){for(let e of this.off)e();this.off=[]}tap(e,s,a,t){this.taps.push({x:e,y:s,t0:t,force:a}),this.taps.length>k&&this.taps.splice(0,this.taps.length-k)}move(e,s,a){if(Number.isNaN(this.lastX)){this.lastX=e,this.lastY=s,this.lastT=a,this.speed=0;return}let t=a-this.lastT;if(t>.25){this.lastX=e,this.lastY=s,this.lastT=a,this.speed=0;return}let i=e-this.lastX,o=s-this.lastY,n=Math.hypot(i,o);if(n<18||t<.035)return;let f=n/Math.max(t,.001),u=1-Math.exp(-t/.08);this.speed+=(f-this.speed)*u;let r=Math.min(1,Math.max(0,(this.speed-60)/740)),x=r*r*(3-2*r)*(this.o.stirAmount??1)*n/(n+90),m=this.o.rect();x>=.04&&(this.wakes.push({mx:(this.lastX+e)/2-m.left,my:(this.lastY+s)/2-m.top,dx:i/n,dy:o/n,half:n/2,force:x,t0:a}),this.wakes.length>B&&this.wakes.splice(0,this.wakes.length-B)),this.lastX=e,this.lastY=s,this.lastT=a}prune(e){return this.taps=this.taps.filter(s=>e-s.t0<_),this.wakes=this.wakes.filter(s=>e-s.t0<oe),{taps:this.taps.length>0,wakes:this.wakes.length>0}}pack(e,s,a,t){for(let o=0;o<this.taps.length;o++){let n=this.taps[o];s.set([n.x,n.y,e-n.t0,n.force],o*4)}let i=this.wakes.length;for(let o=0;o<i;o++){let n=this.wakes[o],f=Math.max(0,e-n.t0),u=n.force*Math.min(1,(o+1+B-i)/8)*(1-Math.exp(-f/.05))*Math.exp(-f/.65);a.set([n.mx,n.my,n.dx,n.dy],o*4),t.set([n.half,u,50+40*f],o*3)}return{taps:this.taps.length,wakes:i}}};var L=class{constructor(e,s){this.o=e;this.wind=0;this.reveal=0;this.resume=1;this.calm=0;this.slowed=!1;this.asleep=!1;this.hidden=!1;this.firstDraw=-1;this.lateFlags=[];this.stallRun=0;this.slowStrikes=0;this.fadeMs=6e4;this.resumeStart=-1;this.fence=null;this.fenceBehind=0;this.frameNo=0;this.lastInteraction=s}wake(e){this.lastInteraction=e,(this.asleep||this.calm>0)&&(this.resumeStart=e,this.resume=0),this.asleep=!1}cadence(e){return e?10:this.slowed?83:40}step(e,s,a){this.firstDraw<0&&(this.firstDraw=e);let t=Math.min(s,.25),i=Math.min(1,(e-this.firstDraw)/this.o.revealS);if(this.reveal=i*i*(3-2*i),this.resumeStart>=0){let u=Math.min(1,(e-this.resumeStart)/this.o.resumeEaseS);this.resume=u*u*(3-2*u),u>=1&&(this.resumeStart=-1)}let o=e-this.lastInteraction,n=Math.min(1,Math.max(0,(o-this.o.idleSleepS)/this.o.calmEaseS));this.calm=n*n*(3-2*n);let f=t*this.reveal*this.resume*(1-this.calm);return this.wind+=f,this.calm>=1&&!a&&(this.asleep=!0),f}observe(e,s){this.frameNo++;let a=s>17;this.fence&&(e.getSyncParameter(this.fence,e.SYNC_STATUS)===e.UNSIGNALED?(this.fenceBehind++,this.fenceBehind>=2&&(a=!0)):(this.fenceBehind=0,e.deleteSync(this.fence),this.fence=null)),!this.fence&&this.frameNo%4===0&&(this.fence=e.fenceSync(e.SYNC_GPU_COMMANDS_COMPLETE,0)),this.lateFlags.push(a),this.lateFlags.length>10&&this.lateFlags.shift();let t=this.lateFlags.filter(Boolean).length;t>=5?(this.slowed?this.slowStrikes++:(this.slowed=!0,this.slowStrikes=1),this.lateFlags=[],this.slowStrikes>=2&&this.fadeOut()):t===0&&this.lateFlags.length===10&&(this.slowed=!1),this.stallRun=s>50?this.stallRun+1:0,this.stallRun>=3&&this.fadeOut()}fadeOut(){this.lateFlags=[],this.stallRun=0,this.slowStrikes=0;let e=this.fadeMs;this.fadeMs=Math.min(48e4,this.fadeMs*2),this.o.onFade(e)}injectLate(e,s){for(let a=0;a<s;a++)this.observe(e,30)}};var S=null;function H(l){if(!S){let s=document.createElement("canvas");s.width=1,s.height=1,S=s.getContext("2d",{willReadFrequently:!0})}if(!S)return[.5,.5,.5];S.clearRect(0,0,1,1),S.fillStyle="#000",S.fillStyle=l,S.fillRect(0,0,1,1);let e=S.getImageData(0,0,1,1).data;return[e[0]/255,e[1]/255,e[2]/255]}function V(l){if(l!=="auto")return l==="dark";let e=document.documentElement,s=e.getAttribute("data-mode")||e.getAttribute("data-theme");return s==="dark"?!0:s==="light"?!1:e.classList.contains("dark")?!0:e.classList.contains("light")?!1:!!window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches}function K(l){let e=window.matchMedia?window.matchMedia("(prefers-color-scheme: dark)"):null,s=new MutationObserver(l);return s.observe(document.documentElement,{attributes:!0,attributeFilter:["data-mode","data-theme","class","style"]}),e?.addEventListener("change",l),()=>{s.disconnect(),e?.removeEventListener("change",l)}}function J(l,e){if(e)return H(e);let s=getComputedStyle(l).color||"rgb(128,128,128)";return H(s)}var Z=`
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
`,$=`#version 300 es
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

${Z}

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
}`,Q=`#version 300 es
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

${Z}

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
}`;var le={dash:0,dot:1,needle:2,shard:3,ring:4,plus:5,star:6,heart:7,chevron:8,hex:9,mixed:10},ue={radial:0,orbit:1,flow:2,heading:3,inward:4,dipole:5,spin:6,along:7},he={ring:0,heart:1,star:2,square:3,line:4,cross:5,wave:6},ce={noise:0,angle:1,distance:2,cycle:3,seed:4,across:5,strand:6,fade:7},ee={dark:["#8ea6ff","#4f7dff","#b38cff"],light:["#2f5bea","#f04e64","#f5b301"],mid:.55};function te(l){let e=l>>>0;return()=>{e=e+1831565813>>>0;let s=e;return s=Math.imul(s^s>>>15,s|1),s^=s+Math.imul(s^s>>>7,s|61),((s^s>>>14)>>>0)/4294967296}}function se(l,e,s,a,t=12e3){let i=s/Math.SQRT2,o=Math.ceil(l/i),n=Math.ceil(e/i),f=new Int32Array(o*n).fill(-1),u=[],r=[],h=(p,y)=>{let g=u.length/2;u.push(p,y),r.push(g),f[Math.floor(y/i)*o+Math.floor(p/i)]=g};h(a()*l,a()*e);let x=s*s;for(;r.length&&u.length/2<t;){let p=Math.floor(a()*r.length),y=r[p],g=u[y*2],M=u[y*2+1],c=!1;for(let v=0;v<18;v++){let d=a()*Math.PI*2,w=s*(1+a()),T=g+Math.cos(d)*w,E=M+Math.sin(d)*w;if(T<0||E<0||T>=l||E>=e)continue;let O=Math.floor(T/i),G=Math.floor(E/i),R=!0;for(let W=Math.max(0,G-2);R&&W<=Math.min(n-1,G+2);W++)for(let P=Math.max(0,O-2);P<=Math.min(o-1,O+2);P++){let F=f[W*o+P];if(F<0)continue;let D=u[F*2]-T,I=u[F*2+1]-E;if(D*D+I*I<x){R=!1;break}}if(R){h(T,E),c=!0;break}}c||(r[p]=r[r.length-1],r.pop())}let m=u.length/2,b=new Float32Array(m*4);for(let p=0;p<m;p++)b.set([u[p*2],u[p*2+1],a(),a()],p*4);return b}function ae(l,e,s,a,t,i=12e3){if(a==="scatter")return se(l,e,s,t,i);let o=[];if(a==="spiral"){let u=l/2,r=e/2,h=Math.hypot(l,e)/2+s,x=Math.min(i,Math.ceil(Math.PI*h*h/(s*s*.86)));for(let m=0;m<x;m++){let b=s*.55*Math.sqrt(m),p=m*2.39996323,y=u+Math.cos(p)*b,g=r+Math.sin(p)*b;y>-s&&g>-s&&y<l+s&&g<e+s&&o.push(y,g)}}else{let u=a==="hex"?s*.866:s;for(let r=0,h=s/2;h<e+s/2&&o.length/2<i;r++,h+=u){let x=a==="hex"&&r%2?s/2:0;for(let m=s/2+x;m<l+s/2;m+=s)o.push(m,h)}}let n=Math.min(i,o.length/2),f=new Float32Array(n*4);for(let u=0;u<n;u++)f.set([o[u*2],o[u*2+1],t(),t()],u*4);return f}var A=class{constructor(e){this.status=e}destroy(){}wake(){}redraw(){}advance(){}seek(){}tap(){}setCalm(){}stats(){return{status:this.status,cols:0,rows:0,frames:0,avgDrawMs:0,avgGpuMs:-1,cadenceMs:0,windTime:0,taps:0,wakes:0}}};function ie(l){try{return z()?new A("forced-colors"):new N(l)}catch{return new A("mount-error")}}var N=class{constructor(e){this.o=e;this.status="mounting";this.prog=null;this.u={};this.vao=null;this.buf=null;this.count=0;this.hand=null;this.cssW=0;this.cssH=0;this.colors=[[.5,.5,.5],[.5,.5,.5],[.5,.5,.5]];this.swatchBuf=new Float32Array(18);this.swatchN=0;this.haloBuf=new Float32Array(24);this.halo=Array.from({length:6},()=>({x:NaN,y:NaN}));this.swing={vx:0,vy:0};this.nextPulse=0;this.pointer=null;this.tapBuf=new Float32Array(k*4);this.wakeA=new Float32Array(192);this.wakeB=new Float32Array(144);this.timer=0;this.lastNow=-1;this.lastFrameAt=-1/0;this.cadenceMs=40;this.userTapUntil=-1;this.destroyed=!1;this.paused=!1;this.manual=!1;this.faded=!1;this.ready=!1;this.frames=0;this.drawMs=[];this.resizeTimer=0;this.cleanups=[];this.still=U(),this.seed=(e.seed??crypto.getRandomValues(new Uint32Array(1))[0])>>>0,this.rnd=te(this.seed^1751215215),this.lattice=Float32Array.from({length:256},()=>this.rnd()*2-1);let s=e.host;getComputedStyle(s).position==="static"&&(s.style.position="relative"),this.wrap=document.createElement("div"),this.wrap.className="ambient-layer",this.wrap.setAttribute("aria-hidden","true"),Object.assign(this.wrap.style,{position:"absolute",inset:"0",pointerEvents:"none",overflow:"hidden",contain:"strict",zIndex:String(e.zIndex??0),opacity:"0",transition:"opacity 500ms ease"}),this.canvas=document.createElement("canvas"),Object.assign(this.canvas.style,{position:"absolute",inset:"0",width:"100%",height:"100%",display:"block"}),this.wrap.appendChild(this.canvas),s.insertBefore(this.wrap,s.firstChild),this.power=new L({idleSleepS:e.idleSleepS??180,calmEaseS:8,resumeEaseS:3,revealS:2.5,pauseOnBlur:e.pauseOnBlur??!1,onFade:n=>this.fadeFor(n)},performance.now()/1e3);let a=Y(this.canvas);if(typeof a=="string"){this.refuse(a);return}this.gl=a.gl;let t=this.gl,i=q(t,$,Q);if(!i){this.refuse("shader-link-failed");return}let o=n=>{n.preventDefault(),this.wrap.style.opacity="0",this.destroy()};this.canvas.addEventListener("webglcontextlost",o),this.cleanups.push(()=>this.canvas.removeEventListener("webglcontextlost",o)),j(t,[i],a.parallel,2e4,n=>console.warn("[ambient] halo shader",n)).then(n=>{if(!this.destroyed){if(n!==!0){this.refuse(n);return}this.prog=i.program;for(let f of["uCanvas","uT","uHalo","uHaloCount","uHaloShape","uBand","uEdge","uPush","uPull","uSwirl","uInner","uPatch","uRest","uDrift","uTwinkle","uSize","uAspect","uTurn","uHeading","uWobble","uSpin","uGlow","uShape","uFall","uCalm","uReveal","uTapCount","uTap","uTapSpeed","uTapPush","uColorMode","uColorScale","uHueSpeed","uC0","uC1","uC2","uMid","uAlpha","uRainbow","uSw","uSwN","uSwWheel","uWave","uWaveB","uWaveC"])this.u[f]=t.getUniformLocation(this.prog,f);this.vao=t.createVertexArray(),this.buf=t.createBuffer(),t.bindVertexArray(this.vao),t.bindBuffer(t.ARRAY_BUFFER,this.buf),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,4,t.FLOAT,!1,16,0),t.vertexAttribDivisor(0,1),t.bindVertexArray(null),this.ready=!0,this.readTheme(),this.rebuild(),this.wire(),this.still?(this.status="still",this.power.reveal=1,this.drawFrame(performance.now()/1e3,0,!0)):(this.status="running",this.schedule()),this.wrap.style.opacity=this.opacityCss(),this.o.onStatus?.(this.status)}})}destroy(){if(!this.destroyed){this.destroyed=!0,this.status="destroyed",clearTimeout(this.timer),clearTimeout(this.resizeTimer),this.hand?.destroy();for(let e of this.cleanups)e();this.cleanups=[];try{let e=this.gl;e&&(e.deleteBuffer(this.buf),e.deleteVertexArray(this.vao),e.deleteProgram(this.prog),e.getExtension("WEBGL_lose_context")?.loseContext())}catch{}this.wrap.remove(),this.o.onStatus?.(this.status)}}wake(){this.onWake()}redraw(){this.ready&&this.drawFrame(performance.now()/1e3,0,!0)}advance(e){this.ready&&(this.power.reveal=1,this.power.wind+=Math.max(0,e),this.drawFrame(performance.now()/1e3,0,!0))}seek(e){this.ready&&(this.manual=!0,clearTimeout(this.timer),this.power.reveal=1,this.power.wind=Math.max(0,Number.isFinite(e)?e:0),this.drawFrame(performance.now()/1e3,0,!0))}tap(e,s,a=1){this.hand&&(this.hand.tap(e,s,a,performance.now()/1e3),this.onWake())}setCalm(e){this.o.calm=e,(this.still||this.power.asleep)&&this.redraw()}stats(){let e=this.drawMs.length;return{status:this.status,cols:this.count,rows:1,frames:this.frames,avgDrawMs:e?this.drawMs.reduce((s,a)=>s+a,0)/e:0,avgGpuMs:-1,cadenceMs:this.cadenceMs,windTime:this.power.wind,taps:this.hand?.taps.length??0,wakes:0}}refuse(e){this.status=e,this.o.onStatus?.(e),this.destroyed=!0,this.wrap.remove()}opacityCss(){return String(Math.min(.9,(this.o.strength??.3)*3))}readTheme(){let e=V(this.o.theme??"auto"),s=this.o.palette??ee,a=e?s.dark:s.light,t=J(this.o.host);this.colors=a.map(o=>o==="ink"?t:H(o));let i=this.o.swatches?(e?this.o.swatches.dark:this.o.swatches.light).slice(0,6):[];this.swatchN=i.length,i.forEach((o,n)=>this.swatchBuf.set(o==="ink"?t:H(o),n*3))}wire(){let e=this.o.host;if(!this.still){this.hand=new C({clickTarget:e,rect:()=>this.canvas.getBoundingClientRect(),onWake:()=>this.onWake(),heartEvery:this.o.heartEvery??3});let t=()=>{this.userTapUntil=performance.now()/1e3+_};e.addEventListener("pointerdown",t,{passive:!0}),this.cleanups.push(()=>e.removeEventListener("pointerdown",t));let i=n=>{if(n.pointerType!=="mouse")return;let f=this.canvas.getBoundingClientRect(),u=n.clientX-f.left,r=n.clientY-f.top;if(u<0||r<0||u>f.width||r>f.height){this.pointer=null;return}this.pointer={x:u,y:r,at:performance.now()/1e3}},o=()=>{this.pointer=null};window.addEventListener("pointermove",i,{passive:!0}),document.addEventListener("pointerleave",o),this.cleanups.push(()=>window.removeEventListener("pointermove",i),()=>document.removeEventListener("pointerleave",o))}let s=new ResizeObserver(()=>{clearTimeout(this.resizeTimer),this.resizeTimer=window.setTimeout(()=>this.rebuild(),150)});s.observe(e),this.cleanups.push(()=>s.disconnect()),this.cleanups.push(K(()=>{this.readTheme(),this.redraw()}));let a=()=>{let t=document.visibilityState!=="visible"||(this.o.pauseOnBlur??!1)&&!document.hasFocus();t&&!this.paused?(this.paused=!0,clearTimeout(this.timer),this.status==="running"&&(this.status="hidden",this.o.onStatus?.(this.status))):!t&&this.paused&&(this.paused=!1,this.lastNow=-1,this.status==="hidden"&&(this.status="running",this.o.onStatus?.(this.status)),this.schedule())};document.addEventListener("visibilitychange",a),window.addEventListener("focus",a),window.addEventListener("blur",a),this.cleanups.push(()=>{document.removeEventListener("visibilitychange",a),window.removeEventListener("focus",a),window.removeEventListener("blur",a)})}rebuild(){if(!this.ready||this.destroyed)return;let e=this.gl,s=this.o.host.clientWidth,a=this.o.host.clientHeight;if(s<40||a<40){this.count=0;return}let t=Math.min(2,Math.max(1,window.devicePixelRatio||1));this.cssW=s,this.cssH=a,this.canvas.width=Math.round(s*t),this.canvas.height=Math.round(a*t);let i=ae(s,a,Math.max(8,this.o.spacing??20),this.o.layout??"scatter",te(this.seed^29539),12e3);this.count=i.length/4,e.bindBuffer(e.ARRAY_BUFFER,this.buf),e.bufferData(e.ARRAY_BUFFER,i,e.STATIC_DRAW),(this.still||this.power.asleep||this.manual)&&this.redraw()}noise1(e,s){let a=Math.floor(e),t=e-a,i=this.lattice[((a+s)%256+256)%256],o=this.lattice[((a+1+s)%256+256)%256],n=t*t*(3-2*t);return i+(o-i)*n}wanderAt(e,s){let a=Math.min(this.cssW,this.cssH),t=this.o.home??[.5,.45],i=(this.o.halos??1)===2,o=i?e===0?t[0]-.2:t[0]+.2:t[0],n=i?e===0?t[1]-.05:t[1]+.08:t[1],f=(this.o.wander??.18)*a;return[o*this.cssW+(this.noise1(s*.33,17+e*71)+.5*this.noise1(s*.71,5+e*43))*f,n*this.cssH+(this.noise1(s*.37,113+e*29)+.5*this.noise1(s*.83,59+e*11))*f*.7]}placeHalos(e,s,a){let t=this.o,i=t.mode??"follow",o=Math.min(this.cssW,this.cssH),n=t.home??[.5,.45],f=1-Math.exp(-(t.follow??1.6)*Math.min(s,.25)*(1-this.power.calm)),u=a||this.manual,r=t.breathe??.12,h=c=>(t.radius??.28)*o*(1+r*(.65*Math.sin(e*1.05+c*2.1)+.35*Math.cos(e*2.7+c))),x=(c,v,d,w=f)=>{Number.isNaN(c.x)||u?(c.x=v,c.y=d):(c.x+=(v-c.x)*w,c.y+=(d-c.y)*w)},[m,b]=this.wanderAt(0,e);if(this.pointer&&!this.manual&&(m=this.pointer.x+(m-this.cssW*n[0])*.25,b=this.pointer.y+(b-this.cssH*n[1])*.25),i==="scroll"){let c=this.o.host.getBoundingClientRect(),v=window.innerHeight||this.cssH;b=Math.min(this.cssH,Math.max(0,v*.5-c.top)),m=this.pointer&&!this.manual?this.pointer.x:this.cssW*n[0]+Math.sin(e*.4)*o*.08}let p=this.halo[0],y=Math.min(.8,Math.max(0,t.spring??0));if(y>0&&!u&&!Number.isNaN(p.x)&&i!=="trail"){let c=(t.follow??1.6)*2.2*(1-this.power.calm*.9),v=1-y,d=Math.min(s,.25);for(;d>1e-4;){let w=Math.min(d,.016666666666666666);this.swing.vx+=(c*c*(m-p.x)-2*v*c*this.swing.vx)*w,this.swing.vy+=(c*c*(b-p.y)-2*v*c*this.swing.vy)*w,p.x+=this.swing.vx*w,p.y+=this.swing.vy*w,d-=w}}else x(p,m,b,i==="trail"?1-Math.exp(-4*Math.min(s,.25)):f),this.swing.vx=0,this.swing.vy=0;let g=h(0);if(this.haloBuf.set([p.x,p.y,g,1],0),i==="follow"){if((t.halos??1)===2){let c=this.halo[1],[v,d]=this.wanderAt(1,e);return x(c,v,d),this.haloBuf.set([c.x,c.y,h(1),.85],4),2}return 1}let M=Math.max(2,Math.min(6,t.count??(i==="mirror"?4:i==="orbit"?3:5)));if(i==="trail"){for(let c=1;c<M;c++){let v=this.halo[c],d=this.halo[c-1];x(v,d.x,d.y,1-Math.exp(-5*Math.min(s,.25))),this.haloBuf.set([v.x,v.y,g*(1-c*.14),1-c*.15],c*4)}return M}if(i==="orbit"){let c=g*(t.orbitSize??1.6),v=(t.orbitSpeed??.12)*Math.PI*2;for(let d=0;d<M;d++){let w=e*v+d/M*Math.PI*2;this.haloBuf.set([p.x+Math.cos(w)*c,p.y+Math.sin(w)*c,g*.55,1],d*4)}return M}if(i==="mirror"){let c=this.cssW,v=this.cssH,d=[[p.x,p.y],[c-p.x,p.y],[p.x,v-p.y],[c-p.x,v-p.y]];for(let w=0;w<4;w++)this.haloBuf.set([d[w][0],d[w][1],g*.7,1],w*4);return 4}if(i==="anchor"){let c=this.halo[1],[v,d]=this.wanderAt(1,e*.3);return x(c,v,d),this.haloBuf.set([c.x,c.y,g,-1],4),2}return 1}onWake(){if(this.destroyed||this.still)return;let e=this.power.asleep;this.power.wake(performance.now()/1e3),e&&!this.paused&&!this.faded&&(this.status="running",this.o.onStatus?.(this.status),this.schedule())}schedule(){if(this.destroyed||this.paused||this.faded||this.still||this.manual||!this.ready)return;clearTimeout(this.timer);let e=Math.max(0,this.lastFrameAt+this.cadenceMs-performance.now());this.timer=window.setTimeout(()=>this.tick(performance.now()/1e3),e)}tick(e){if(this.destroyed||this.paused||this.faded||this.manual)return;let s=this.lastNow<0?0:e-this.lastNow;this.lastNow=e,this.lastFrameAt=performance.now();let a=this.o.pulse;if(a&&this.hand&&this.power.calm<1&&e>=this.nextPulse){let f=this.halo[0],u=(a.at??"halo")==="halo"&&!Number.isNaN(f.x);this.hand.tap(u?f.x:this.rnd()*this.cssW,u?f.y:this.rnd()*this.cssH,a.force??.8,e),this.nextPulse=e+a.everyS*(u?1:.6+.8*this.rnd())}let t=performance.now(),i=this.drawFrame(e,s,!1),o=performance.now()-t;this.drawMs.push(o),this.drawMs.length>50&&this.drawMs.shift(),this.power.observe(this.gl,o);let n=!!this.pointer&&e-this.pointer.at<1.5;if(this.cadenceMs=this.power.slowed?83:e<this.userTapUntil?10:n?16:40,this.power.asleep&&!i){this.status="asleep",this.o.onStatus?.(this.status);return}this.schedule()}drawFrame(e,s,a){let t=this.gl;if(!this.ready||this.count===0||t.isContextLost())return!1;let i=!1,o=0;this.hand&&(i=this.hand.prune(e).taps,{taps:o}=this.hand.pack(e,this.tapBuf,this.wakeA,this.wakeB)),a||this.power.step(e,s,i);let n=this.power.wind,f=this.placeHalos(n,s,a),u=Math.min(this.cssW,this.cssH);t.viewport(0,0,this.canvas.width,this.canvas.height),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA),t.useProgram(this.prog);let r=this.u,h=this.o,x=h.size??14;t.uniform2f(r.uCanvas,this.cssW,this.cssH),t.uniform1f(r.uT,n),t.uniform4fv(r.uHalo,this.haloBuf),t.uniform1i(r.uHaloCount,f),t.uniform1i(r.uHaloShape,he[h.outline??"ring"]);let m=h.wave??{};t.uniform4f(r.uWave,(m.amp??.1)*this.cssH,m.cycles??1.2,m.speed??.35,m.strands??1),t.uniform4f(r.uWaveB,(m.base??.5)*this.cssH,m.bend??.6,Math.max(20,(m.spread??.22)*this.cssW),m.floor??.3),t.uniform4f(r.uWaveC,(m.gap??.06)*this.cssH,(m.tilt??0)*this.cssH,m.harmonic??.35,m.breathe??.25),t.uniform1f(r.uPull,h.pull??0),t.uniform1f(r.uSwirl,h.swirl??0),t.uniform1f(r.uRest,h.rest??0),t.uniform1f(r.uTwinkle,h.twinkle??0),t.uniform1f(r.uGlow,h.glow??0),t.uniform2f(r.uFall,(h.fall??[0,0])[0],(h.fall??[0,0])[1]),t.uniform1f(r.uTapSpeed,h.tapSpeed??380),t.uniform1f(r.uTapPush,h.tapPush??1),t.uniform1i(r.uColorMode,ce[h.colorMode??"noise"]),t.uniform1f(r.uHueSpeed,h.hueSpeed??.05),t.uniform1i(r.uRainbow,h.rainbow?1:0),t.uniform1f(r.uBand,h.band??u*.16),t.uniform1f(r.uEdge,h.edge??u*.06),t.uniform1f(r.uPush,h.push??18),t.uniform1f(r.uInner,h.inner??.3),t.uniform1f(r.uPatch,h.patch??.55),t.uniform1f(r.uDrift,h.drift??5),t.uniform1f(r.uSize,x),t.uniform1f(r.uAspect,h.aspect??.27),t.uniform1i(r.uTurn,ue[h.turn??"radial"]),t.uniform1f(r.uHeading,(h.heading??0)*Math.PI/180),t.uniform1f(r.uWobble,h.wobble??.5),t.uniform1f(r.uSpin,h.spin??0);let b=h.calm===void 0?null:h.calm;if(b?t.uniform4f(r.uCalm,b.x*this.cssW,b.y*this.cssH,b.rx,b.ry):t.uniform4f(r.uCalm,0,0,0,0),t.uniform1f(r.uReveal,this.power.reveal),t.uniform1i(r.uTapCount,o),o&&t.uniform4fv(r.uTap,this.tapBuf,0,o*4),t.uniform1f(r.uColorScale,h.colorScale??1),t.uniform1i(r.uShape,le[h.shape??"dash"]),t.uniform3fv(r.uC0,this.colors[0]),t.uniform3fv(r.uC1,this.colors[1]),t.uniform3fv(r.uC2,this.colors[2]),t.uniform1f(r.uMid,(h.palette??ee).mid??.55),t.uniform1i(r.uSwN,this.swatchN),this.swatchN&&(t.uniform3fv(r.uSw,this.swatchBuf),t.uniform1i(r.uSwWheel,h.colorMode==="angle"||h.colorMode==="cycle"?1:0)),t.uniform1f(r.uAlpha,1),t.bindVertexArray(this.vao),t.drawArraysInstanced(t.TRIANGLES,0,6,this.count),t.bindVertexArray(null),this.frames++,this.pointer){let p=this.halo[0];(Math.hypot(p.x-this.pointer.x,p.y-this.pointer.y)>3||Math.hypot(this.swing.vx,this.swing.vy)>2)&&(i=!0)}return i}fadeFor(e){this.destroyed||(this.faded=!0,this.status="faded",this.o.onStatus?.(this.status),this.wrap.style.opacity="0",clearTimeout(this.timer),window.setTimeout(()=>{this.destroyed||(this.faded=!1,this.lastNow=-1,this.wrap.style.opacity=this.opacityCss(),this.status="running",this.o.onStatus?.(this.status),this.schedule())},e))}};function ke(l,e={}){return ie({host:l,...e})}export{ae as arrange,ke as mountHaloField,se as scatter};
