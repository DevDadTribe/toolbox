# Builds the mix viewer page: python3 scripts/mix-viewer.py <out.html> <footage-base>
# footage-base: '../footage/' when served from gallery/, 'footage/' for a published page.
import sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
out, base = sys.argv[1], sys.argv[2]
bundle = (root / 'dist/mix.iife.js').read_text().replace('</script', '<\\/script')
page = r'''<title>Mix Library</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600&family=Inter:wght@400;500&display=swap">
<style>
/* Layout: the mix fills the stage; a filter row, a picker row and one card sit on top. */
:root { --bg:#05070f; --fg:#eef2ff; --muted:#a3acc4; --card:rgba(8,11,22,.62); --line:rgba(160,180,240,.18); --accent:#8ea6ff; --chip:rgba(14,18,34,.7);
  --display:"Space Grotesk",ui-sans-serif,system-ui,sans-serif; --body:"Inter",ui-sans-serif,system-ui,sans-serif; color-scheme:dark; }
html,body { height:100%; }
body { background:var(--bg); color:var(--fg); font-family:var(--body); }
.stage { position:relative; min-height:100%; display:flex; flex-direction:column; gap:12px; padding-block:18px 24px;
  padding-left:max(16px, env(safe-area-inset-left, 0px)); padding-right:max(16px, env(safe-area-inset-right, 0px)); box-sizing:border-box; overflow:hidden; color:var(--fg); }
.stage[data-look="light"] { --fg:#141c30; --muted:#4b556c; --card:rgba(255,255,255,.7); --line:rgba(40,60,110,.16); --accent:#2f5bea; --chip:rgba(255,255,255,.78); }
.row, .card { position:relative; z-index:1; }
.row { display:flex; gap:8px; overflow-x:auto; padding-bottom:4px; scrollbar-width:thin; }
.row button { flex:0 0 auto; font:500 13px/1 var(--body); color:var(--fg); background:var(--chip); border:1px solid var(--line); border-radius:999px; padding:9px 13px; cursor:pointer; backdrop-filter:blur(8px); }
.row button[aria-pressed="true"] { background:var(--accent); border-color:var(--accent); color:#05070f; }
.stage[data-look="light"] .row button[aria-pressed="true"] { color:#fff; }
.row button:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
.card { margin:auto; max-width:480px; width:100%; box-sizing:border-box; background:var(--card); border:1px solid var(--line); border-radius:16px; padding:20px 22px; backdrop-filter:blur(10px); }
.card .fam { font:500 11px/1 var(--body); letter-spacing:.08em; text-transform:uppercase; color:var(--accent); }
.card h1 { font:600 26px/1.15 var(--display); margin:8px 0 6px; text-wrap:balance; }
.card .use { font-size:14px; margin:0 0 8px; color:var(--fg); }
.card p { margin:0; font-size:14px; line-height:1.55; color:var(--muted); }
.card .meta { margin-top:10px; font-size:12.5px; color:var(--muted); }
.card code { font:500 12.5px ui-monospace,Menlo,monospace; color:var(--fg); }
.card .warn { margin-top:8px; font-size:12.5px; color:#fbbf24; }
@media (max-width: 600px) { .card { margin:auto 0 0; padding:16px 18px; } .card h1 { font-size:22px; } }
</style>
<div class="stage" id="stage">
  <nav class="row" id="families" aria-label="Pick a family"></nav>
  <nav class="row" id="picker" aria-label="Pick a mix"></nav>
  <div class="card"><div class="fam" id="fam"></div><h1 id="name"></h1><p class="use" id="use"></p><p id="blurb"></p>
    <p class="meta">Layers: <span id="layers"></span><br>Ask for it by name: <code id="code"></code></p><p class="warn" id="warn" hidden></p></div>
</div>
<script>__BUNDLE__</script>
<script>
(function(){
  var FOOTAGE='__BASE__';
  var stage=document.getElementById('stage'), picker=document.getElementById('picker'), fams=document.getElementById('families');
  var R=AmbientMix.MIX_RECIPES, handle=null, family='all';
  var NAMES={all:'All',devtribe:'DevTribe Labs',cobalt:'Cobalt',forge:'Forge',nova:'Nova',azure:'Azure',blend:'Every moment',nature:'Real nature',multicolor:'Multicolor',wave:'Waves',mono:'Black and white'};
  Object.keys(NAMES).forEach(function(k){ var b=document.createElement('button'); b.type='button'; b.textContent=NAMES[k]+(k==='all'?' ('+R.length+')':''); b.dataset.k=k;
    b.addEventListener('click',function(){ family=k; fill(); }); fams.appendChild(b); });
  function fill(){
    Array.prototype.forEach.call(fams.children,function(b){ b.setAttribute('aria-pressed',String(b.dataset.k===family)); });
    picker.innerHTML='';
    R.filter(function(r){return family==='all'||r.family===family;}).forEach(function(r){
      var b=document.createElement('button'); b.type='button'; b.textContent=r.title; b.dataset.name=r.name;
      b.addEventListener('click',function(){show(r.name);}); picker.appendChild(b); });
    mark();
  }
  function mark(){ Array.prototype.forEach.call(picker.children,function(b){ b.setAttribute('aria-pressed',String(handle&&b.dataset.name===handle.recipe.name)); }); }
  function show(name){
    var r=R.find(function(x){return x.name===name;})||R[0];
    if(handle){handle.destroy();handle=null;}
    stage.dataset.look=r.theme;
    handle=AmbientMix.mountMix(stage,r,{footageBase:FOOTAGE});
    document.getElementById('fam').textContent=NAMES[r.family];
    document.getElementById('name').textContent=r.title;
    document.getElementById('use').textContent=r.use;
    document.getElementById('blurb').textContent=r.blurb;
    document.getElementById('layers').textContent=handle.layers.filter(function(l){return l!=='ground';}).join(', ');
    document.getElementById('code').textContent=r.name;
    var w=document.getElementById('warn'); w.hidden=!r.restricted; w.textContent=r.restricted?('Footage note: '+r.restricted+'.'):'';
    mark();
    if(location.hash.slice(1)!==r.name){ try{history.replaceState(null,'','#'+r.name);}catch(e){} }
  }
  fill();
  show(location.hash.slice(1)||'devtribe-violet-halo');
  window.addEventListener('hashchange',function(){show(location.hash.slice(1));});
})();
</script>
'''
pathlib.Path(out).write_text(page.replace('__BUNDLE__', bundle).replace('__BASE__', base))
print('wrote', out)
