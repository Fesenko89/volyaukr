
function VOLYA_MAIN(MODELS){
'use strict';
const $=s=>document.querySelector(s);
if(!window.THREE){ $('#fail').hidden=false; $('#fail').append(' [three.js не завантажився]'); $('#title').hidden=true; return; }
const T3=THREE, V=T3.Vector3;
const rand=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const TAU=Math.PI*2;
// spoken lines live in dialogue/<lang>.json, loaded by boot before the world is built: LINE('id', ...args) fills {0}, {1}...
const DLG=window.VOLYA_DLG||{names:{},lines:{}};
function LINE(id,...a){ const t=DLG.lines&&DLG.lines[id]; if(typeof t!=='string'){ console.warn('dialogue: no line',id); return '…'; }
  return a.length?t.replace(/\{(\d+)\}/g,(m,i)=>a[+i]!==undefined?String(a[+i]):m):t; }
const nameOf=who=>(DLG.names&&DLG.names[who])||who;
/* Lights in physical units (three.js r155+). The scene was tuned when three.js multiplied every light by π and point lights
   faded linearly to their range. LUX turns those tuned numbers into today's units; a point light uses decay 0.5 with a
   strength fitted to its old curve over 8–75 % of its range. Decay 2, the textbook inverse square, burned out the ground
   under each fire and left the camp dark a few steps away; decay 1 fitted as well but blew a torch-bearer's own body to
   white, since a torch's light sits in his hand and the falloff has no floor. Write point-light brightness with setGlow(). */
const LUX=Math.PI, POINT_DECAY=0.5;
function pointGlowK(range,oldDecay){ let s=0; const fs=[0.08,0.15,0.25,0.35,0.45,0.55,0.65,0.75];
  for(const f of fs) s+=Math.log(Math.pow(1-f,oldDecay)*Math.pow(range*f,POINT_DECAY)/Math.pow(1-f*f*f*f,2)); return Math.exp(s/fs.length)*Math.PI; }
function mkPointLight(color,glow,range,oldDecay){ const l=new T3.PointLight(color,0,range,POINT_DECAY); l.userData.k=pointGlowK(range,oldDecay); l.intensity=glow*l.userData.k; return l; }
function setGlow(l,glow){ l.intensity=glow*(l.userData.k||LUX); }
function angDiff(a,b){let d=(b-a)%TAU; if(d>Math.PI)d-=TAU; if(d<-Math.PI)d+=TAU; return d;}
function turnTo(cur,target,rate){return cur+clamp(angDiff(cur,target),-rate,rate);}
function smooth(e0,e1,x){const t=clamp((x-e0)/(e1-e0),0,1);return t*t*(3-2*t);}
const dist2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const isTouch=window.matchMedia&&window.matchMedia('(pointer: coarse)').matches;

/* ================= Renderer ================= */
let canvas=$('#scene');
// Every texture the game paints itself (ground, felt, grass) must live in ordinary memory: a canvas kept on the graphics card is wiped
// when the driver resets, and after the game recovers the whole camp is black. This also saves video memory.
{ const P2=HTMLCanvasElement.prototype, g0=P2.getContext; if(!g0.volya){ const g1=function(type,o){ return type==='2d'?g0.call(this,type,Object.assign({willReadFrequently:true},o)):g0.call(this,type,o); }; g1.volya=true; P2.getContext=g1; } }
let renderer, RENDER_FB=0;
// some drivers and browsers refuse the heavy settings: try lighter ones, each on a fresh canvas, before giving up
{ const tries=[{antialias:true,powerPreference:'high-performance'},{antialias:false,powerPreference:'default'},{antialias:false,powerPreference:'low-power',precision:'mediump'},{antialias:false,powerPreference:'default',webgl1:true}];
  let lastErr=null;
  for(let i=0;i<tries.length&&!renderer;i++){ const o=tries[i];
    if(i>0){ const c=document.createElement('canvas'); c.id='scene'; c.tabIndex=0; c.setAttribute('aria-label',canvas.getAttribute('aria-label')||'Ігрова сцена'); canvas.replaceWith(c); canvas=c; }
    try{ const R=o.webgl1&&T3.WebGL1Renderer?T3.WebGL1Renderer:T3.WebGLRenderer; renderer=new R({canvas,antialias:o.antialias,powerPreference:o.powerPreference,precision:o.precision||'highp',failIfMajorPerformanceCaveat:false}); RENDER_FB=i; }
    catch(err){ lastErr=err; renderer=null; } }
  if(!renderer){ const f=$('#fail'); f.hidden=false; $('#title').hidden=true; f.innerHTML=''; f.style.overflowY='auto'; f.style.placeItems='safe center'; f.style.touchAction='auto';
    const box=document.createElement('div'); box.style.cssText='max-width:560px;display:grid;gap:12px;text-align:left;font-size:16px;line-height:1.45';
    const h=document.createElement('b'); h.style.cssText='font-size:20px'; h.textContent='Браузер не дає грі доступу до відеокарти'; box.appendChild(h);
    const p=document.createElement('p'); p.style.margin='0'; p.textContent='Найчастіше це минає після одного з кроків:'; box.appendChild(p);
    const ol=document.createElement('ol'); ol.style.cssText='margin:0;padding-left:22px;display:grid;gap:6px';
    ['Повністю закрий і знову відкрий браузер: після кількох збоїв відеокарти Chrome і Edge вимикають 3D для сайту до перезапуску.',
     'Увімкни апаратне прискорення: у Chrome чи Edge — Налаштування → Система → «Використовувати графічне прискорення», у Firefox — Налаштування → Загальні → Швидкодія.',
     'Закрий інші вкладки з іграми чи 3D-сторінками.',
     'Онови драйвер відеокарти або спробуй інший браузер.'].forEach(t=>{ const li=document.createElement('li'); li.textContent=t; ol.appendChild(li); }); box.appendChild(ol);
    const b=document.createElement('button'); b.type='button'; b.className='btn'; b.textContent='Спробувати ще раз'; b.style.justifySelf='start'; b.addEventListener('click',()=>location.reload()); box.appendChild(b);
    const d=document.createElement('small'); d.style.opacity='.6'; d.textContent='Технічно: '+String(lastErr&&lastErr.message||lastErr||'немає WebGL'); box.appendChild(d);
    f.appendChild(box); return; } }
// the graphics card can take the canvas away (too little video memory, two tabs of the game, a MacBook switching GPUs):
// stop drawing, pause, wait for it to come back, then continue at a lighter quality; offer a restart if it never does
let CTX_LOST=false, CTX_FLOOR=0, CTX_T=0;
try{ CTX_FLOOR=+(sessionStorage.getItem('volya_ctxfloor')||0)||0; }catch(e){}
if(RENDER_FB) CTX_FLOOR=Math.max(CTX_FLOOR,RENDER_FB>=2?3:2);
function ctxMsg(text,btn){ try{ const f=$('#fail'); f.hidden=false; let p=f.querySelector('p'); if(!p){ p=document.createElement('p'); f.appendChild(p); } p.textContent=text;
    let b=f.querySelector('button'); if(btn&&!b){ b=document.createElement('button'); b.type='button'; b.className='btn'; b.textContent='Перезапустити гру'; b.style.marginTop='14px';
      b.addEventListener('click',()=>{ try{ if(window.__volyaArena) sessionStorage.setItem('volya_rejoin','1'); }catch(e){} location.reload(); }); f.appendChild(b); }
    if(b) b.hidden=!btn; }catch(e){} }
canvas.addEventListener('webglcontextlost',ev=>{ ev.preventDefault(); CTX_LOST=true; const t0=++CTX_T;
  CTX_FLOOR=Math.min(4,Math.max(CTX_FLOOR,2)+(CTX_T>1?1:0)); try{ sessionStorage.setItem('volya_ctxfloor',String(CTX_FLOOR)); localStorage.setItem('volya_qlevel2',String(CTX_FLOOR)); }catch(e){}
  try{ if(window.__volyaPause) window.__volyaPause(); }catch(e){}
  ctxMsg('Відеокарта на мить забрала графіку в гри. Зачекай кілька секунд: гра відновиться сама й продовжить у легшій якості.',false);
  setTimeout(()=>{ if(CTX_LOST&&CTX_T===t0) ctxMsg('Відеокарта не повертає графіку. Закрий інші вкладки з грою та перезапусти її.',true); },7000); },false);
canvas.addEventListener('webglcontextrestored',()=>{ CTX_LOST=false; try{ $('#fail').hidden=true; }catch(e){} try{ if(window.__volyaRestored) window.__volyaRestored(); }catch(e){} },false);
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,isTouch?1.5:2));
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T3.PCFShadowMap; // soft since r182
if(T3.ColorManagement) T3.ColorManagement.legacyMode=false;
renderer.outputColorSpace=T3.SRGBColorSpace; renderer.toneMapping=T3.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
const scene=new T3.Scene();
const FOG=new T3.Color('#d9a07a');
scene.fog=new T3.Fog(FOG,60,240); scene.background=FOG.clone();
const camera=new T3.PerspectiveCamera(55,1,0.1,600);
let W=1,H=1;
function resize(){ W=window.innerWidth; H=window.innerHeight; renderer.setSize(W,H,false); camera.aspect=W/H; camera.updateProjectionMatrix(); }
let composer=null, bloomPass=null, FIN=null;
function setupBloom(){
  if(isTouch||!T3.EffectComposer||!T3.RenderPass||!T3.UnrealBloomPass||!T3.ShaderPass) return;
  try{
    renderer.toneMapping=T3.NoToneMapping;
    let rt=null; try{ const pr=Math.min(window.devicePixelRatio||1,1.5); const gl2=renderer.capabilities&&renderer.capabilities.isWebGL2!==false, hf=gl2&&renderer.extensions&&renderer.extensions.has('EXT_color_buffer_float'); rt=new T3.WebGLRenderTarget(Math.max(1,W*pr),Math.max(1,H*pr),{type:hf?T3.HalfFloatType:T3.UnsignedByteType}); if(gl2) rt.samples=4; }catch(err){ rt=null; }
    composer=rt?new T3.EffectComposer(renderer,rt):new T3.EffectComposer(renderer);
    composer.addPass(new T3.RenderPass(scene,camera));
    bloomPass=new T3.UnrealBloomPass(new T3.Vector2(W,H),0.55,0.55,rt&&rt.texture.type===T3.HalfFloatType?2.1:1.35); composer.addPass(bloomPass);
    const fin=new T3.ShaderPass({uniforms:{tDiffuse:{value:null},uExp:{value:1.05},uShadow:{value:new T3.Vector3(0.94,0.98,1.06)},uHigh:{value:new T3.Vector3(1.05,1.0,0.94)},uSat:{value:1.06},uRes:{value:new T3.Vector2(1280,720)},uPaint:{value:1},uSharp:{value:0.12}},
      vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader:`uniform sampler2D tDiffuse; uniform float uExp; uniform vec3 uShadow; uniform vec3 uHigh; uniform float uSat; uniform vec2 uRes; uniform float uPaint; uniform float uSharp; varying vec2 vUv;
        vec3 tex(vec2 o){ vec3 c=texture2D(tDiffuse,vUv+o/uRes).rgb; return c/(1.0+c*0.25); }
        vec3 kuwahara(){ vec3 m0=vec3(0.),m1=vec3(0.),m2=vec3(0.),m3=vec3(0.),s0=vec3(0.),s1=vec3(0.),s2=vec3(0.),s3=vec3(0.);
          for(int j=0;j<=1;j++){ for(int i=0;i<=1;i++){ float x=float(i), y=float(j);
            vec3 a=tex(vec2(-x,-y)); m0+=a; s0+=a*a; vec3 b=tex(vec2(x,-y)); m1+=b; s1+=b*b; vec3 c=tex(vec2(-x,y)); m2+=c; s2+=c*c; vec3 d=tex(vec2(x,y)); m3+=d; s3+=d*d; } }
          m0/=4.; m1/=4.; m2/=4.; m3/=4.; float v0=dot(s0/4.-m0*m0,vec3(1.)), v1=dot(s1/4.-m1*m1,vec3(1.)), v2=dot(s2/4.-m2*m2,vec3(1.)), v3=dot(s3/4.-m3*m3,vec3(1.));
          vec3 r=m0; float v=v0; if(v1<v){v=v1;r=m1;} if(v2<v){v=v2;r=m2;} if(v3<v){v=v3;r=m3;} return r/(1.0-min(r*0.25,vec3(0.95))); }
        float lumA(vec2 o){ vec3 c=texture2D(tDiffuse,vUv+o/uRes).rgb; return log(1.0+dot(c,vec3(0.299,0.587,0.114))*4.0); }
        float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
        vec3 RRT(vec3 v){ vec3 a=v*(v+0.0245786)-0.000090537; vec3 b=v*(0.983729*v+0.4329510)+0.238081; return a/b; }
        vec3 aces(vec3 c){ const mat3 I=mat3(vec3(0.59719,0.07600,0.02840),vec3(0.35458,0.90834,0.13383),vec3(0.04823,0.01566,0.83777));
          const mat3 O=mat3(vec3(1.60475,-0.10208,-0.00327),vec3(-0.53108,1.10813,-0.07276),vec3(-0.07367,-0.00605,1.07602));
          c*=uExp/0.6; c=I*c; c=RRT(c); c=O*c; return clamp(c,0.,1.); }
        vec3 srgb(vec3 c){ return mix(c*12.92, pow(c,vec3(1./2.4))*1.055-0.055, step(vec3(0.0031308),c)); }
        void main(){ vec3 raw=texture2D(tDiffuse,vUv).rgb; if(uSharp>0.01){ vec3 nb=texture2D(tDiffuse,vUv+vec2(1.,0.)/uRes).rgb+texture2D(tDiffuse,vUv-vec2(1.,0.)/uRes).rgb+texture2D(tDiffuse,vUv+vec2(0.,1.)/uRes).rgb+texture2D(tDiffuse,vUv-vec2(0.,1.)/uRes).rgb; raw=max(raw+(raw-nb*0.25)*uSharp,vec3(0.)); } vec3 base=raw; if(uPaint>0.01) base=mix(raw,kuwahara(),0.65*uPaint); vec2 d=vUv-0.5; float vig=1.-dot(d,d)*0.32;
          vec3 c=aces(base); float l=dot(c,vec3(0.299,0.587,0.114)); c=mix(c*uShadow,c*uHigh,smoothstep(0.05,0.8,l)); c=mix(vec3(l),c,uSat); c=clamp((c-0.5)*1.03+0.5,0.,1.); c=c+(0.07-c*0.07)*(1.-smoothstep(0.,0.35,l));
          float edge=0.; if(uPaint>0.01){ float gx=lumA(vec2(1.,0.))-lumA(vec2(-1.,0.)), gy=lumA(vec2(0.,1.))-lumA(vec2(0.,-1.)); edge=smoothstep(0.16,0.42,length(vec2(gx,gy)))*uPaint; }
          c=mix(c,c*vec3(0.42,0.32,0.26),edge*0.32);
          vec3 q=floor(c*12.0+0.5)/12.0; c=mix(c,q,0.1*uPaint); c=pow(c,vec3(0.94))*1.04;
          vec2 pp=vUv*uRes; float paper=hash(floor(pp/2.0))*0.5+0.5*sin(pp.x*0.9+sin(pp.y*0.21)*3.0)*sin(pp.y*0.85); c*=1.0+(paper-0.25)*0.045*uPaint;
          c=mix(c,c*vec3(1.03,1.0,0.94),0.5*uPaint);
          gl_FragColor=vec4(srgb(clamp(c,0.,1.))*vig,1.); }`});
    composer.addPass(fin); FIN=fin;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5)); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(W,H);
  }catch(err){ console.warn('bloom off',err); composer=null; renderer.toneMapping=T3.ACESFilmicToneMapping; }
}
const QUAL={mode:'auto',level:0,win:[],t:0,grace:0,bad:0,good:0,held:0,prob:null,down:null,ceil:0,ceilT:0,lastFps:0};
try{ const m=localStorage.getItem('volya_quality'); if(m) QUAL.mode=m; }catch(err){}
function setMSAA(n){ if(!composer) return; for(const rt of [composer.renderTarget1,composer.renderTarget2]){ if(rt&&rt.samples!==undefined&&rt.samples!==n&&renderer.capabilities.isWebGL2!==false){ rt.samples=n; rt.dispose(); } } }
function applyQuality(level){ level=clamp(level,0,4); const prev=QUAL.level; QUAL.level=level; const base=Math.min(window.devicePixelRatio||1,isTouch?1.5:2);
  let pr=[Math.min(base,1.5),Math.min(base,1.1),0.85,0.72,0.6][level];
  // big Retina screens: keep the frame under about 3.2 million pixels, the post-processing buffers grow with it and can exhaust video memory
  { const px=Math.max(1,W*H), cap=3.2e6; if(px*pr*pr>cap) pr=Math.max(0.6,Math.sqrt(cap/px)); }
  renderer.setPixelRatio(pr); if(composer){ composer.setPixelRatio(pr); composer.setSize(W,H); }
  setMSAA(level>=2?0:level===1?2:4);
  if(bloomPass) bloomPass.enabled=level<3; if(FIN){ FIN.uniforms.uPaint.value=0;   /* the painted filter hid the new models and cost 20 texture reads a pixel */ if(FIN.uniforms.uSharp) FIN.uniforms.uSharp.value=[0.12,0.22,0.38,0.5,0.6][level]; }
  const ms=level>=2?1024:2048; if(sun.shadow.mapSize.x!==ms){ sun.shadow.mapSize.set(ms,ms); if(sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map=null; } }
  // geometry follows the quality too: the levels used to change only pixels, post and shadows, so a weak laptop drew
  // the same ~1.5 M triangles even at the lowest level. Feather grass thins out (alpha cards cost the most fill on
  // integrated GPUs) and the FoliMesh shrubs stop casting shadows below the top two levels.
  { const gd=[1,1,0.75,0.55,0.4][level]; if(QUAL.grassDens!==gd){ QUAL.grassDens=gd; if(QUAL.onGrass) QUAL.onGrass(); }
    if(level!==prev||!QUAL.shrubSh){ QUAL.shrubSh=true; const cs=level<2; scene.traverse(o=>{ if(o.isInstancedMesh&&o.material&&/^(hazel|gooseberry)_/.test(o.material.name||'')) o.castShadow=cs; }); } }
  const sh=level<4; if(sun.castShadow!==sh) sun.castShadow=sh; QUAL.shEvery=level<=2?2:3; renderer.shadowMap.autoUpdate=QUAL.shEvery===1; renderer.shadowMap.needsUpdate=true;
  if(level!==prev) QUAL.held=0;
  finRes(); }
// the display's refresh rate, read from the title screen's frames: on a 60 Hz screen 60 fps is the ceiling, on 144 Hz it is not
const REFRESH={dts:[],hz:60};
function noteRefresh(real){ if(G.state!=='title'||REFRESH.capped||REFRESH.dts.length>=300||!(real>0.003&&real<0.05)) return; REFRESH.dts.push(real);
  if(REFRESH.dts.length%30===0){ const s=REFRESH.dts.slice().sort((a,b)=>a-b), m=1/s[s.length>>1]; REFRESH.hz=[30,60,72,75,90,100,120,144,165,180,240].find(h=>h>=m*0.95)||240; } }
// auto quality: measure only settled play (not the first seconds, cutscenes or a hidden tab), judge the typical frame rather than the
// average so a single hitch is not a slow minute, step one level at a time, and climb back up when there is headroom
const QWIN=2, QGRACE=6, QBAD=2, QGOOD=10, QSAVE=30;
function qualityTick(real){ noteRefresh(real);
  if(QUAL.mode!=='auto'||G.state!=='play'||document.hidden){ QUAL.grace=0; QUAL.win.length=0; QUAL.t=0; return; }
  if(G.cine){ QUAL.win.length=0; QUAL.t=0; return; }
  QUAL.grace+=real; if(QUAL.grace<QGRACE) return;      // shaders, textures and shadow maps are still arriving
  if(real>0.25) return;                                // a stall (tab switch, loading, GC) says nothing about steady speed
  QUAL.win.push(real); QUAL.t+=real; if(QUAL.t<QWIN) return;
  const s=QUAL.win.sort((a,b)=>a-b), med=s[s.length>>1], p90=s[Math.min(s.length-1,Math.floor(s.length*0.9))]; QUAL.win.length=0; QUAL.t=0;
  const fps=1/med, hz=REFRESH.hz, lv=QUAL.level; QUAL.lastFps=fps;
  if(QUAL.ceilT>0){ QUAL.ceilT-=QWIN; if(QUAL.ceilT<=0) QUAL.ceil=0; }
  // just stepped up: if that made it slow, go back and do not try that level again for a while (90 s, then longer after each failed try)
  if(QUAL.prob){ QUAL.prob.t+=QWIN;
    if(fps<Math.min(hz*0.8,50)){ applyQuality(QUAL.prob.from); QUAL.ceil=QUAL.prob.from; QUAL.fails=(QUAL.fails||0)+1; QUAL.ceilT=Math.min(600,90*Math.pow(2,QUAL.fails-1)); QUAL.prob=null; QUAL.good=0; QUAL.bad=0; return; }
    if(QUAL.prob.t>=8) QUAL.prob=null; }
  // just stepped down: did it help? If the frame rate barely moved, the limit is not the picture at all (a 30 fps cap from battery
  // saver or the screen, or a busy CPU): put the quality back and treat this frame rate as the ceiling from now on
  if(QUAL.down){ QUAL.down.t+=QWIN; if(QUAL.down.t<QWIN*2) return; const d=QUAL.down; QUAL.down=null;
    if(fps<d.fps*1.1){
      // below 24 fps one step may simply be too small on a weak GPU: try two levels lower once before blaming something else
      if(d.fps<24&&!d.deep&&d.from+2<=4){ QUAL.down={from:d.from,fps:d.fps,t:0,deep:true}; applyQuality(d.from+2); return; }
      REFRESH.hz=Math.max(20,Math.round(Math.max(fps,d.fps))); REFRESH.capped=true; applyQuality(d.from); QUAL.bad=0; QUAL.good=0; QUAL.ceil=0; return; } }
  if(fps<24&&!REFRESH.capped) QUAL.bad+=2; else if(fps<Math.min(hz*0.7,42)) QUAL.bad++; else QUAL.bad=0;
  if(QUAL.bad>=QBAD&&lv<4){ QUAL.down={from:lv,fps,t:0}; applyQuality(lv+1); QUAL.bad=0; QUAL.good=0; QUAL.prob=null; return; }
  if(fps>=hz*0.92&&1/p90>=hz*0.6) QUAL.good+=QWIN; else QUAL.good=0;
  if(QUAL.good>=QGOOD&&lv>Math.max(CTX_FLOOR,QUAL.ceil)){ QUAL.prob={from:lv,t:0}; QUAL.good=0; applyQuality(lv-1); return; }
  // remember the level the game actually held, so the next visit starts there instead of at a level picked during loading
  QUAL.held+=QWIN; if(QUAL.held>=QSAVE&&!QUAL.prob){ QUAL.held=-1e9; try{ localStorage.setItem('volya_qlevel2',String(lv)); }catch(err){} } }
function finRes(){ if(FIN){ const v=new T3.Vector2(); renderer.getDrawingBufferSize(v); FIN.uniforms.uRes.value.copy(v); } }
window.addEventListener('resize',()=>{ resize(); if(composer){ composer.setSize(W,H); finRes(); } try{ applyQuality(QUAL.level); }catch(err){} }); resize(); setupBloom(); finRes();
const hemi=new T3.HemisphereLight(0xb4cbe8,0x5a4a34,1.2*LUX); scene.add(hemi);
const rim=new T3.DirectionalLight(0x9fb8ff,0.45*LUX); scene.add(rim); scene.add(rim.target);
const sun=new T3.DirectionalLight(0xffdcb4,2.4*LUX); const SUN_OFF=new V(34,30,-34);
sun.castShadow=true; sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:150}); sun.shadow.bias=-0.0006;
scene.add(sun); scene.add(sun.target);
let SKY_COLS=null;
const sky=(function(){
  const g=new T3.SphereGeometry(400,32,16), p=g.attributes.position, c=new Float32Array(p.count*3);
  const top=new T3.Color('#3a4f86'), mid=new T3.Color('#c98a8a'), hor=FOG.clone(), t=new T3.Color();
  for(let i=0;i<p.count;i++){ const y=p.getY(i)/400;
    if(y<0.02) t.copy(hor); else if(y<0.16) t.copy(hor).lerp(mid,(y-0.02)/0.14); else t.copy(mid).lerp(top,clamp((y-0.16)/0.5,0,1));
    c[i*3]=t.r;c[i*3+1]=t.g;c[i*3+2]=t.b; }
  g.setAttribute('color',new T3.BufferAttribute(c,3)); SKY_COLS=g;
  const m=new T3.Mesh(g,new T3.MeshBasicMaterial({vertexColors:true,side:T3.BackSide,fog:false,depthWrite:false})); m.renderOrder=-10; scene.add(m); return m;
})();
function radialTex(stops){ const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d'); const g=x.createRadialGradient(64,64,0,64,64,64); stops.forEach(s=>g.addColorStop(s[0],s[1])); x.fillStyle=g; x.fillRect(0,0,128,128); const t=new T3.CanvasTexture(c); t.colorSpace=T3.SRGBColorSpace; return t; }
const dotTex=radialTex([[0,'rgba(255,255,255,1)'],[0.35,'rgba(255,255,255,.75)'],[1,'rgba(255,255,255,0)']]);
const sunSprite=new T3.Sprite(new T3.SpriteMaterial({map:radialTex([[0,'rgba(255,240,200,1)'],[0.12,'rgba(255,214,140,1)'],[0.3,'rgba(255,170,90,.45)'],[1,'rgba(255,140,80,0)']]),fog:false,depthWrite:false,blending:T3.AdditiveBlending,transparent:true}));
sunSprite.scale.set(120,120,1); scene.add(sunSprite); sunSprite.material.color.setRGB(2.2,1.9,1.5);
const SUN_DIR=new V(0.5,0.035,-1).normalize();

/* ================= World layout ================= */
/* Compass: north is +z, WEST is +x (three.js is right-handed: facing north, +x lies on the left hand). */
const CAMP={x:-10,z:430}, LOOK={x:-30,z:10}, PCAMP={x:32,z:-80}, WELL={x:4,z:-44}, RAVINE={x:-80,z:-50}, FIELD={x:80,z:-44};
const NETA={x:-186,z:514,R:18};
const ARENA_EXCL=[{x:NETA.x,z:NETA.z,R:25},{x:CAMP.x-28,z:CAMP.z-84,R:9.6},{x:CAMP.x-56,z:CAMP.z-78,R:8.2},{x:PCAMP.x-26,z:PCAMP.z+40,R:10.4},{x:CAMP.x+86,z:CAMP.z+50,R:9.8},{x:CAMP.x-8,z:CAMP.z-102,R:6.6},{x:CAMP.x-90,z:CAMP.z+14,R:9.4},{x:CAMP.x-44,z:CAMP.z-116,R:9.2},{x:CAMP.x+58,z:CAMP.z+86,R:13},{x:CAMP.x+74,z:CAMP.z+86,R:11}];
const inArena=(x,z)=>ARENA_EXCL.some(a=>Math.hypot(x-a.x,z-a.z)<a.R);
const RAV_A={x:-104,z:-26}, RAV_B={x:-62,z:-80};
/* the long road: the home camp is far to the north, across a river, the Persians far to the south */
function riverZ(x){ return 236+Math.sin(x*0.017)*14+Math.sin(x*0.051+1)*4; }
const FORD={x:-20,z:riverZ(-20)};
const SHRINE={x:46,z:326}, REFUGE={x:-36,z:168}, TARP={x:-100,z:110}, DOZOR={x:4,z:74}, SAIGA={x:CAMP.x+150,z:CAMP.z+92}, LOSTK={x:CAMP.x-130,z:CAMP.z+30};
const TRAIL=[{x:CAMP.x,z:CAMP.z-28},{x:-4,z:350},{x:-14,z:290},{x:FORD.x,z:FORD.z+16},{x:FORD.x,z:FORD.z-16},{x:-16,z:190},{x:-26,z:130},{x:-20,z:70},{x:-26,z:30}];
const KURGANS=[[LOOK.x,LOOK.z,16,8],[62,42,10,3.5],[-72,72,12,4],[100,-118,14,5],[-130,-90,12,4],[SHRINE.x,SHRINE.z,24,6.5,7.5],[78,250,11,4],[-118,300,14,5],[70,410,10,3],[-150,160,12,4],[120,140,10,3.5],[-60,520,12,4]];
const SCORCH=[[-125,-15],[118,18],[-40,-150],[148,-92],[60,120],[-150,40],[130,300],[-160,230],[160,470],[-170,420]];
const WB={x0:-215,x1:215,z0:-210,z1:548};
function clampWorld(p){ p.x=clamp(p.x,WB.x0,WB.x1); p.z=clamp(p.z,WB.z0,WB.z1); }
function trailDist(x,z){ let d=1e9; for(let i=0;i<TRAIL.length-1;i++){ const a=TRAIL[i], b=TRAIL[i+1]; if(Math.abs(z-(a.z+b.z)/2)>Math.abs(a.z-b.z)/2+10) continue; d=Math.min(d,segDist(x,z,a,b)); } return d; }
function segDist(x,z,a,b){const vx=b.x-a.x,vz=b.z-a.z,wx=x-a.x,wz=z-a.z;const t=clamp((wx*vx+wz*vz)/(vx*vx+vz*vz),0,1);return Math.hypot(wx-vx*t,wz-vz*t);}
function groundH(x,z){ let h=groundH0(x,z);
  for(const a of ARENA_EXCL){ const d=Math.hypot(x-a.x,z-a.z); if(d<a.R+16){ if(a.h0===undefined) a.h0=groundH0(a.x,a.z); h=lerp(a.h0,h,smooth(a.R+1.8,a.R+16,d)); } }
  return h; }
function groundH0(x,z){
  let h=Math.sin(x*0.045)*Math.cos(z*0.04)*2.2+Math.sin(x*0.13+z*0.09)*0.7+Math.cos(z*0.17-x*0.07)*0.45;
  h+=Math.sin(x*0.011+1.3)*Math.cos(z*0.009)*3.2;
  const flat=Math.min(smooth(66,112,Math.hypot(x-CAMP.x,z-CAMP.z)),smooth(12,34,Math.hypot(x-PCAMP.x,z-PCAMP.z)));
  h*=0.2+0.8*flat;
  for(const q of KURGANS){const dd=Math.hypot(x-q[0],z-q[1]); if(dd<q[2]){const pl=q[4]||0; if(dd<=pl){ h=h*(pl?0.15:1)+q[3]; } else { const u=(dd-pl)/(q[2]-pl), c=Math.cos(u*Math.PI/2), s=pl?smooth(0,1,u):1; h=h*(pl?lerp(0.15,1,s):1)+q[3]*c*c; }}}
  const rd=segDist(x,z,RAV_A,RAV_B); if(rd<9){ const c=Math.cos(rd/9*Math.PI/2); h-=4.5*c*c; }
  const vd=Math.abs(z-riverZ(x));
  if(vd<26){ const near=1-smooth(8,26,vd); h=lerp(h,0.45+h*0.25,near);
    const fk=1-smooth(7,15,Math.abs(x-FORD.x)), bed=lerp(-2.1,-0.85,fk), w=1-smooth(3.5,12,vd); h=lerp(h,bed,w);
    h-=1.7*(1-fk)*(1-smooth(2.5,8.5,vd)); }
  const ex=Math.max(0,Math.abs(x)-222)/18, ez=Math.max(0,Math.max(-232-z,z-548))/10; h*=1-clamp(Math.max(ex,ez),0,1);
  return h;
}
const WATER_Y=-0.55; let RIVER=null;
function waterDepth(x,z){ return Math.abs(z-riverZ(x))<11?WATER_Y-groundH(x,z):-1; }
const inField=(x,z)=>x>-40&&x<-14&&z>60&&z<92;
function scorchAt(x,z){let b=0; for(const f of SCORCH){const dd=Math.hypot(x-f[0],z-f[1]); b=Math.max(b,1-smooth(6,22,dd));} return b;}


function canvasTex(w,h,draw,srgb){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new T3.CanvasTexture(c); if(srgb!==false) t.colorSpace=T3.SRGBColorSpace; t.anisotropy=4; return t; }
// trodden steppe: fine dust, pebbles, dry stems and small tufts, drawn so that the tile meets itself at the edges
function groundTex(){
  const t=canvasTex(512,512,(x,w,h)=>{ x.fillStyle='#d0c8b6'; x.fillRect(0,0,w,h); const wrap=(px,py,r,f)=>{ for(const dx of [0,-w,w]) for(const dy of [0,-h,h]) if(px+dx>-r&&px+dx<w+r&&py+dy>-r&&py+dy<h+r) f(px+dx,py+dy); };
    for(let i=0;i<150;i++){ const r=rand(20,75), v=Math.random()<0.5?[150,140,110]:[232,224,204]; wrap(Math.random()*w,Math.random()*h,r,(a,b)=>{ const g=x.createRadialGradient(a,b,0,a,b,r); g.addColorStop(0,'rgba('+v+',.16)'); g.addColorStop(1,'rgba('+v+',0)'); x.fillStyle=g; x.fillRect(a-r,b-r,r*2,r*2); }); }
    for(let i=0;i<9000;i++){ const v=120+Math.random()*130|0; x.fillStyle='rgba('+v+','+(v-7)+','+(v-20)+','+(0.12+Math.random()*0.25)+')'; const s=0.6+Math.random()*1.5; x.fillRect(Math.random()*w,Math.random()*h,s,s); }
    for(let i=0;i<150;i++){ const r=rand(1.2,3.4), v=140+Math.random()*90|0; wrap(Math.random()*w,Math.random()*h,6,(a,b)=>{ x.fillStyle='rgba(70,56,40,.35)'; x.beginPath(); x.ellipse(a+0.8,b+1,r,r*0.75,0,0,TAU); x.fill(); x.fillStyle='rgb('+v+','+(v-6)+','+(v-16)+')'; x.beginPath(); x.ellipse(a,b,r,r*0.75,0,0,TAU); x.fill(); }); }
    x.lineCap='round'; for(let i=0;i<1500;i++){ const l=3+Math.random()*9, a=Math.random()*TAU, k=Math.random(), c=k<0.45?'240,228,190':k<0.8?'128,118,78':'104,112,62', lw=0.5+Math.random()*0.8, al=0.25+Math.random()*0.35; wrap(Math.random()*w,Math.random()*h,14,(px,py)=>{ x.strokeStyle='rgba('+c+','+al+')'; x.lineWidth=lw; x.beginPath(); x.moveTo(px,py); x.quadraticCurveTo(px+Math.cos(a)*l*0.5+1.5,py+Math.sin(a)*l*0.5,px+Math.cos(a)*l,py+Math.sin(a)*l); x.stroke(); }); } });
  t.wrapS=t.wrapT=T3.RepeatWrapping; t.repeat.set(96,160); t.anisotropy=8; return t;
}
function grassTex(){
  return canvasTex(128,128,(x,w,h)=>{
    x.clearRect(0,0,w,h); x.lineCap='round';
    for(let i=0;i<26;i++){
      const bx=w*0.5+rand(-30,30), lean=rand(-26,26), top=rand(10,46);
      const v=Math.random(); x.strokeStyle=v<0.5?'#cdb47a':v<0.8?'#a99a5c':'#e9dcb6'; x.lineWidth=rand(1.4,2.6);
      x.beginPath(); x.moveTo(bx,h); x.quadraticCurveTo(bx+lean*0.3,h*0.55,bx+lean,top); x.stroke();
      if(Math.random()<0.45){ x.strokeStyle='rgba(250,245,232,.9)'; x.lineWidth=rand(2.5,4); x.beginPath(); x.moveTo(bx+lean,top); x.quadraticCurveTo(bx+lean*1.4,top-6,bx+lean*1.9+rand(-4,4),top-rand(6,14)); x.stroke(); }
    }
  });
}
function tuftGeo(){
  const parts=[0,Math.PI/3,2*Math.PI/3,Math.PI,4*Math.PI/3,5*Math.PI/3].map(r=>{ const g=new T3.PlaneGeometry(1.3,1.1); g.translate(0,0.55,0); g.rotateY(r); return g.toNonIndexed(); });
  const pos=[],uv=[],nor=[];
  for(const g of parts){ pos.push(...g.attributes.position.array); uv.push(...g.attributes.uv.array); for(let i=0;i<g.attributes.position.count;i++) nor.push(0,1,0); }
  const out=new T3.BufferGeometry(); out.setAttribute('position',new T3.Float32BufferAttribute(pos,3)); out.setAttribute('uv',new T3.Float32BufferAttribute(uv,2)); out.setAttribute('normal',new T3.Float32BufferAttribute(nor,3));
  return out;
}
const WIND_T={value:0}, STORM_U={value:0}, CLOUD_OFF={value:new T3.Vector2(0,0)}, CLOUD_K={value:0.3};
// shadows of drifting clouds over the steppe: a soft noise field scrolled with the wind, darkening ground and grass alike
// a tileable noise texture drawn once on a canvas: two lookups per pixel instead of procedural noise, light on weak GPUs
const CLOUD_TEX=(function(){ const N=128, d=new Float32Array(N*N); for(let k=0;k<14;k++){ const fx=1+((Math.random()*4)|0), fy=1+((Math.random()*4)|0), sx=Math.random()<0.5?-1:1, ph=Math.random()*TAU, am=1/(1+k*0.35); for(let y=0;y<N;y++) for(let x=0;x<N;x++) d[y*N+x]+=am*Math.sin((x*fx*sx+y*fy)/N*TAU+ph); }
  let mn=1e9,mx=-1e9; for(const v of d){ mn=Math.min(mn,v); mx=Math.max(mx,v); } const t=canvasTex(N,N,(c,w,h)=>{ const im=c.createImageData(w,h); for(let i=0;i<w*h;i++){ const v=((d[i]-mn)/(mx-mn))*255; im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=v; im.data[i*4+3]=255; } c.putImageData(im,0,0); },false);
  t.wrapS=t.wrapT=T3.RepeatWrapping; return t; })();
const CLOUD_GLSL=`uniform vec2 uCloudOff; uniform float uCloudK; uniform sampler2D uCloudTex; varying vec2 vCloudP;
float cloudShade(vec2 w){ vec2 p=w*0.0045+uCloudOff; float n=texture2D(uCloudTex,p).r*0.68+texture2D(uCloudTex,p*2.3+0.37).r*0.32; return smoothstep(0.55,0.75,n)*uCloudK; }`;
function cloudify(sh,instanced){ sh.uniforms.uCloudOff=CLOUD_OFF; sh.uniforms.uCloudK=CLOUD_K; sh.uniforms.uCloudTex={value:CLOUD_TEX};
  sh.vertexShader='varying vec2 vCloudP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(instanced?'#ifdef USE_INSTANCING\n vCloudP=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xz;\n#else\n vCloudP=(modelMatrix*vec4(transformed,1.0)).xz;\n#endif':' vCloudP=(modelMatrix*vec4(transformed,1.0)).xz;'));
  sh.fragmentShader=CLOUD_GLSL+'\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb*=1.0-cloudShade(vCloudP);'); }
let GRASS_UPDATE=()=>{}, RIDGE=null, GROUND_MESH=null;
const WIND_DIR=new V(0.86,0,0.5).normalize();
const obstacles=[];
const ROCK_GEO=(function(){ try{ if(!MODELS||!MODELS.rock) return null; let mesh=null; MODELS.rock.scene.updateMatrixWorld(true); MODELS.rock.scene.traverse(o=>{ if(!mesh&&o.isMesh) mesh=o; }); if(!mesh) return null;
  const g=mesh.geometry.clone(); g.applyMatrix4(mesh.matrixWorld); g.computeBoundingBox(); const b=g.boundingBox, c=new V(), sz=new V(); b.getCenter(c); b.getSize(sz);
  g.translate(-c.x,-b.min.y-0.25*sz.y,-c.z); const k=2/Math.max(sz.x,sz.y,sz.z); g.scale(k,k,k); g.computeVertexNormals(); return g; }catch(err){ return null; } })();
(function buildWorld(){
  const g=new T3.PlaneGeometry(480,800,isTouch?160:240,isTouch?266:400); g.rotateX(-Math.PI/2); g.translate(0,0,160);
  const p=g.attributes.position, c=new Float32Array(p.count*3);
  const cA=new T3.Color('#a08a58'), cB=new T3.Color('#6e7a44'), cC=new T3.Color('#c2a874'), cBurn=new T3.Color('#2b211b'), cEarth=new T3.Color('#5a3b24'), cSprout=new T3.Color('#6f8a3a'), cRav=new T3.Color('#6e6a34'), cMud=new T3.Color('#5a4c36'), cTrail=new T3.Color('#8c7250'), t=new T3.Color();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), z=p.getZ(i); p.setY(i,groundH(x,z));
    const n=0.5+0.5*Math.sin(x*0.13+Math.cos(z*0.11)*2)*Math.cos(z*0.09);
    const n2=0.5+0.5*Math.sin(x*0.031-z*0.027+Math.sin(z*0.05)*1.5);
    t.copy(cA).lerp(cB,n*0.75*n2).lerp(cC,clamp(Math.sin(x*0.5+z*0.3)*0.5,0,1)*0.3);
    const rd=segDist(x,z,RAV_A,RAV_B); if(rd<14) t.lerp(cRav,(1-rd/14)*0.7);
    const vd=Math.abs(z-riverZ(x)); if(vd<22) t.lerp(vd<9?cMud:cSprout,vd<9?0.75*(1-smooth(5,9,vd)):(1-smooth(9,22,vd))*0.55);
    const td=trailDist(x,z); if(td<3.4) t.lerp(cTrail,(1-td/3.4)*0.6);
    t.lerp(cBurn,scorchAt(x,z)*0.85);
    c[i*3]=t.r;c[i*3+1]=t.g;c[i*3+2]=t.b;
  }
  g.setAttribute('color',new T3.BufferAttribute(c,3)); g.computeVertexNormals();
  const gm=new T3.MeshStandardMaterial({vertexColors:true,map:groundTex(),roughness:1,metalness:0}); gm.onBeforeCompile=sh=>{ cloudify(sh,false);
    // large patches of greener and barer soil, and a second, coarser reading of the same texture so the tiles never show
    sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n { vec3 far=texture2D(map,vMapUv*0.137).rgb; float n=texture2D(uCloudTex,vCloudP*0.019).r, n2=texture2D(uCloudTex,vCloudP*0.071+0.31).r; float v=n*0.6+n2*0.4; diffuseColor.rgb*=0.55+0.55*far.g; diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.0,0.97,0.90),diffuseColor.rgb*vec3(0.70,0.86,0.60),smoothstep(0.38,0.66,v)); }'); }; const m=new T3.Mesh(g,gm); m.receiveShadow=true; m.renderOrder=-5; scene.add(m); GROUND_MESH=m;
  { const sh=new T3.Shape([new T3.Vector2(-1800,-1900),new T3.Vector2(1800,-1900),new T3.Vector2(1800,1500),new T3.Vector2(-1800,1500)]); sh.holes.push(new T3.Path([new T3.Vector2(-239,-559),new T3.Vector2(-239,239),new T3.Vector2(239,239),new T3.Vector2(239,-559)]));
    const ag=new T3.ShapeGeometry(sh); ag.rotateX(-Math.PI/2); const ap=new T3.Mesh(ag,new T3.MeshStandardMaterial({color:'#a08a58',roughness:1})); ap.position.y=-0.02; ap.renderOrder=-5; scene.add(ap); }
  // feather grass (ковила): crossed alpha-cards with up-facing normals so backlight never turns them black
  const N=isTouch?7000:14000;
  const gmat=new T3.MeshStandardMaterial({map:grassTex(),alphaTest:0.45,side:T3.FrontSide,roughness:1});
  gmat.onBeforeCompile=sh=>{ sh.uniforms.uWindT=WIND_T; sh.uniforms.uStorm=STORM_U; cloudify(sh,true);
    sh.fragmentShader='varying float vSheen;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.98,0.96,0.9),vSheen);');
    sh.vertexShader='uniform float uWindT; uniform float uStorm; varying float vSheen;\n'+sh.vertexShader.replace('#include <project_vertex>',`
      vec4 mvPosition = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
      mvPosition = instanceMatrix * mvPosition;
      #endif
      float hgt = clamp( position.y / 1.1, 0.0, 1.0 );
      float wave = sin( uWindT*(1.8+uStorm*2.2) + mvPosition.x*0.11 + mvPosition.z*0.07 );
      float gust = 0.5 + 0.5*sin( uWindT*(0.42+uStorm*0.9) + mvPosition.x*0.022 - mvPosition.z*0.017 );
      float roll = sin( dot(mvPosition.xz, vec2(0.86,0.5))*0.085 - uWindT*(1.5+uStorm*1.5) + sin(mvPosition.x*0.013+mvPosition.z*0.021)*1.7 );
      float bend = ( 0.1 + 0.55*gust*(0.65+0.35*wave) + 0.32*max(roll,0.0) ) * hgt * hgt * (1.0+uStorm*1.3);
      vSheen = smoothstep(0.35,1.0,roll) * hgt * 0.42 * (1.0-uStorm*0.6);
      mvPosition.x += bend*0.85; mvPosition.z += bend*0.5; mvPosition.y -= bend*0.3;
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`); };
  // grass is streamed in 16 m cells around the camera, so the whole long steppe stays covered without a huge instance count
  const GR=7, CELL=16, SLOTS=(GR*2+1)*(GR*2+1), PER=Math.floor(N/SLOTS);
  const grass=new T3.InstancedMesh(tuftGeo(),gmat,SLOTS*PER); grass.frustumCulled=false;
  const d=new T3.Object3D(); const gc=[new T3.Color('#e8d3a0'),new T3.Color('#c9c08a'),new T3.Color('#f2e2b4'),new T3.Color('#d8b878')], gReed=[new T3.Color('#8a9a4a'),new T3.Color('#6f8a3a')];
  const zero=new T3.Matrix4().makeScale(0,0,0);
  const seeded=sd=>()=>{ sd=(Math.imul(sd,1664525)+1013904223)|0; return (sd>>>0)/4294967296; };
  // every cell keeps its tufts here; only those of the cells in front of the camera go to the graphics card
  const GM=new Float32Array(SLOTS*PER*16), GCOL=new Float32Array(SLOTS*PER*3), GCNT=new Uint16Array(SLOTS), _gd=new V(); let packKey='';
  function packGrass(px,pz,force){ camera.getWorldDirection(_gd); const st=Math.PI/9, sec=Math.abs(_gd.y)>0.75?-1:Math.round(Math.atan2(_gd.x,_gd.z)/st), half=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect), key=sec+'|'+Math.round(half*10);
    if(!force&&key===packKey) return; packKey=key; const dst=grass.instanceMatrix.array, dc=grass.instanceColor.array, a0=sec*st; let n=0;
    for(let i=0;i<SLOTS;i++){ const c=slotCell[i], m=GCNT[i]; if(c===null||!m) continue; const q=c.split(','), dx=(+q[0]+0.5)*CELL-px, dz=(+q[1]+0.5)*CELL-pz, D=Math.hypot(dx,dz);
      if(sec!==-1&&D>CELL*2){ let da=Math.atan2(dx,dz)-a0; da=Math.abs(Math.atan2(Math.sin(da),Math.cos(da))); if(da>half+st*0.5+0.1+Math.asin(Math.min(1,CELL*1.5/D))) continue; }
      dst.set(GM.subarray(i*PER*16,(i*PER+m)*16),n*16); dc.set(GCOL.subarray(i*PER*3,(i*PER+m)*3),n*3); n+=m; }
    grass.count=n; grass.instanceMatrix.clearUpdateRanges(); grass.instanceColor.clearUpdateRanges(); if(n){ grass.instanceMatrix.addUpdateRange(0,n*16); grass.instanceColor.addUpdateRange(0,n*3); } grass.instanceMatrix.needsUpdate=true; grass.instanceColor.needsUpdate=true; }
  function fillCell(slot,cx,cz){ const r=seeded((cx*73856093)^(cz*19349663)); const base=slot*PER; let cnt=0;
    const keep=Math.round(PER*(QUAL.grassDens||1));
    for(let k=0;k<PER;k++){ const x=(cx+r())*CELL, z=(cz+r())*CELL, i=base+cnt; const ra=r(), rb=r(), rc=r(), rd=r(), re=r(), rf=r();
      if(k>=keep) continue;   // thinned by the quality level (same seeds, so the kept tufts stay put)
      const vd=Math.abs(z-riverZ(x)), reed=vd>7.5&&vd<11.5&&Math.abs(x-FORD.x)>8;
      if(!reed&&(vd<12||scorchAt(x,z)>0.3||Math.hypot(x-CAMP.x,z-CAMP.z)<72||Math.hypot(x-CAMP.x-80,z-CAMP.z+12)<19||Math.hypot(x-PCAMP.x,z-PCAMP.z)<20||trailDist(x,z)<1.8||Math.hypot(x-SHRINE.x,z-SHRINE.z)<8.5||inArena(x,z))) continue;
      d.position.set(x,groundH(x,z)-0.05,z); d.rotation.set((ra-0.5)*0.24,rb*TAU,(rc-0.5)*0.24);
      const ts=(reed?1.25:0.7)+rd*0.7; d.scale.set(ts*(0.9+re*0.4),ts*(reed?1.3:0.8+rf*0.45),ts*(0.9+re*0.4)); d.updateMatrix(); d.matrix.toArray(GM,i*16);
      t.copy(reed?gReed[k%2]:gc[k%4]).multiplyScalar(0.85+rf*0.25).toArray(GCOL,i*3); cnt++; } GCNT[slot]=cnt; }
  const slotCell=new Array(SLOTS).fill(null), cellSlot=new Map(); let lastC=null;
  QUAL.onGrass=()=>{ slotCell.fill(null); cellSlot.clear(); lastC=null; };   // refill every cell at the new density on the next update
  GRASS_UPDATE=function(px,pz){ const cx=Math.floor(px/CELL), cz=Math.floor(pz/CELL), key=cx+','+cz; if(key===lastC){ packGrass(px,pz); return; } lastC=key;
    const need=new Set(); for(let a=-GR;a<=GR;a++) for(let b=-GR;b<=GR;b++) need.add((cx+a)+','+(cz+b));
    const free=[]; for(let i=0;i<SLOTS;i++){ const c=slotCell[i]; if(c===null||!need.has(c)){ if(c!==null) cellSlot.delete(c); slotCell[i]=null; free.push(i); } }
    let ch=false; for(const c of need){ if(cellSlot.has(c)) continue; const i=free.pop(); const q=c.split(','); fillCell(i,+q[0],+q[1]); slotCell[i]=c; cellSlot.set(c,i); ch=true; }
    packGrass(px,pz,true); };
  grass.setColorAt(0,t.set('#fff')); GRASS_UPDATE(CAMP.x,CAMP.z);
  grass.receiveShadow=true; scene.add(grass);
  // the river: a flat sheet of water following the carved channel
  // the river: a sheet of water with depth-tinted vertex colours, light shallows at the banks, and a scrolling normal map for ripples
  { const segs=240, L=12, pos=[], col=[], uvs=[], idx=[], cD=new T3.Color('#2f5560'), cS=new T3.Color('#7d9a8a'), cF=new T3.Color('#dfe8e2'), t=new T3.Color();
    for(let i=0;i<=segs;i++){ const x=-240+i*2, zc=riverZ(x); for(let j=0;j<=L;j++){ const z=zc-10.5+21*j/L, d=WATER_Y-groundH(x,z); pos.push(x,WATER_Y,z); uvs.push(x/9,z/9);
      const k=clamp(d/0.9,0,1); t.copy(cS).lerp(cD,k); if(d<0.12) t.lerp(cF,clamp(1-d/0.12,0,1)*0.55); col.push(t.r,t.g,t.b); }
      if(i<segs) for(let j=0;j<L;j++){ const a=i*(L+1)+j, b2=a+L+1; idx.push(a,a+1,b2, a+1,b2+1,b2); } }
    const wg=new T3.BufferGeometry(); wg.setAttribute('position',new T3.Float32BufferAttribute(pos,3)); wg.setAttribute('color',new T3.Float32BufferAttribute(col,3)); wg.setAttribute('uv',new T3.Float32BufferAttribute(uvs,2)); wg.setIndex(idx); wg.computeVertexNormals();
    const nTex=canvasTex(128,128,(c,w,h)=>{ const hgt=new Float32Array(w*h); for(let k=0;k<26;k++){ const fx=(1+(Math.random()*4|0)), fy=(1+(Math.random()*4|0)), ph=Math.random()*TAU, am=Math.random(); for(let y=0;y<h;y++) for(let x=0;x<w;x++) hgt[y*w+x]+=am*Math.sin((x*fx/w+y*fy/h)*TAU*(1+(k%3))+ph); }
      const im=c.createImageData(w,h); for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const gx=hgt[y*w+((x+1)%w)]-hgt[y*w+((x-1+w)%w)], gy=hgt[((y+1)%h)*w+x]-hgt[((y-1+h)%h)*w+x], nx=-gx*0.06, ny=-gy*0.06, l=Math.hypot(nx,ny,1), i=(y*w+x)*4; im.data[i]=(nx/l*0.5+0.5)*255; im.data[i+1]=(ny/l*0.5+0.5)*255; im.data[i+2]=(1/l*0.5+0.5)*255; im.data[i+3]=255; } c.putImageData(im,0,0); },false);
    nTex.wrapS=nTex.wrapT=T3.RepeatWrapping;
    const wm=new T3.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:0.08,metalness:0.4,transparent:true,opacity:0.86,depthWrite:false,normalMap:nTex,normalScale:new T3.Vector2(0.45,0.45)});
    const water=new T3.Mesh(wg,wm); water.renderOrder=1; scene.add(water); RIVER={mesh:water,tex:nTex}; }
  // distant ridges for depth
  { const seg=256, pos=[], col=[], cNear=new T3.Color('#8a6a6a').lerp(FOG,0.45), cFar=new T3.Color('#9a7c86').lerp(FOG,0.7), tc=new T3.Color();
    for(let ring=0;ring<2;ring++){ const R0=ring?300:255; const cc=ring?cFar:cNear;
      for(let i=0;i<seg;i++){ const a0=i/seg*TAU, a1=(i+1)/seg*TAU; const hf=a=>(ring?14:9)+Math.sin(a*5+ring)*6+Math.sin(a*13+ring*2)*3+Math.sin(a*29)*1.5;
        const p=(a,y)=>[Math.sin(a)*R0,y,Math.cos(a)*R0];
        const q=[p(a0,-5),p(a1,-5),p(a1,hf(a1)),p(a0,-5),p(a1,hf(a1)),p(a0,hf(a0))];
        q.forEach(v=>{pos.push(...v); tc.setScalar((ring?1:0.82)*(v[1]>0?1:1.12)); col.push(tc.r,tc.g,tc.b);}); } }
    const rg=new T3.BufferGeometry(); rg.setAttribute('position',new T3.Float32BufferAttribute(pos,3)); rg.setAttribute('color',new T3.Float32BufferAttribute(col,3));
    const ridge=new T3.Mesh(rg,new T3.MeshBasicMaterial({vertexColors:true,fog:false,side:T3.DoubleSide})); ridge.renderOrder=-9; scene.add(ridge); RIDGE=ridge; }
  // forest-steppe near the ravine
  const trunk=mat('#4a3424'), CROWNS=[], TRUNKS=[], ROCKS=[];
  // a crown: leafy sprays standing out of a dark round heart; every normal looks away from the centre, so the light rolls over it softly
  const crownGeo=(()=>{ const P0=[], N0=[], U0=[], C0=[], n=new V(), a=new V(), b=new V(), c=new V(), up=new V(0,1,0);
    for(let k=0;k<46;k++){ const y=1-2*(k+0.5)/46, th=k*2.39996, rr=Math.sqrt(1-y*y); n.set(Math.cos(th)*rr,y,Math.sin(th)*rr); const lump=0.86+0.2*Math.sin(th*2+y*3), sz=rand(0.34,0.5);
      c.copy(n).multiplyScalar(0.72*lump); c.y=c.y*0.78+0.16; a.crossVectors(up,n).normalize(); b.crossVectors(n,a); const tw=rand(0,TAU), ax=a.clone().multiplyScalar(Math.cos(tw)).addScaledVector(b,Math.sin(tw)), bx=b.clone().multiplyScalar(Math.cos(tw)).addScaledVector(a,-Math.sin(tw)).addScaledVector(n,rand(-0.5,0.5)).normalize();
      const sh=(0.62+0.38*clamp((n.y+0.7)/1.4,0,1))*rand(0.88,1.08), q=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
      for(const [u,v] of q){ P0.push(c.x+(ax.x*u+bx.x*v)*sz,c.y+(ax.y*u+bx.y*v)*sz,c.z+(ax.z*u+bx.z*v)*sz); N0.push(n.x,n.y*0.8+0.25,n.z); U0.push(u*0.5+0.5,v*0.5+0.5); C0.push(sh,sh,sh); } }
    const core=new T3.IcosahedronGeometry(0.6,1), cp=core.attributes.position; for(let i=0;i<cp.count;i++){ P0.push(cp.getX(i),cp.getY(i)*0.78+0.14,cp.getZ(i)); N0.push(cp.getX(i),cp.getY(i),cp.getZ(i)); U0.push(0.5,0.5); C0.push(0.38,0.4,0.36); }
    const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(P0,3)); g.setAttribute('normal',new T3.Float32BufferAttribute(N0,3)); g.setAttribute('uv',new T3.Float32BufferAttribute(U0,2)); g.setAttribute('color',new T3.Float32BufferAttribute(C0,3)); return g; })();
  const crownTex=canvasTex(128,128,(x,w,h)=>{ x.clearRect(0,0,w,h); for(let i=0;i<120;i++){ const a=Math.random()*TAU, r=Math.sqrt(Math.random())*w*0.43, px=w/2+Math.cos(a)*r, py=h/2+Math.sin(a)*r, v=Math.random(); x.save(); x.translate(px,py); x.rotate(a+rand(-0.8,0.8)); x.fillStyle=v<0.35?'#6f7f3a':v<0.75?'#8a9a48':'#a5ad5c'; x.beginPath(); x.ellipse(0,0,rand(6,10),rand(2.6,4.2),0,0,TAU); x.fill(); x.strokeStyle='rgba(50,60,24,.45)'; x.lineWidth=0.7; x.beginPath(); x.moveTo(-7,0); x.lineTo(7,0); x.stroke(); x.restore(); }
    x.fillStyle='#8a9a48'; x.beginPath(); x.arc(w/2,h/2,7,0,TAU); x.fill(); });
  // the balls of leaves are drawn together, so a grove costs a few draw calls rather than hundreds
  function bushMesh(){ const g=new T3.Object3D(); g.rotation.y=rand(0,TAU); g.isCrown=true; CROWNS.push(g); return g; }
  function sideCrowns(c){ const a0=rand(0,TAU); for(let k=0;k<3;k++){ const q=bushMesh(), a=a0+k*2.1+rand(-0.4,0.4), r=c.scale.x*rand(0.45,0.7); q.scale.copy(c.scale).multiplyScalar(rand(0.5,0.72)); q.position.set(c.position.x+Math.sin(a)*r,c.position.y+(k===0?0.75:rand(-0.5,0.1))*c.scale.y,c.position.z+Math.cos(a)*r); } }
  function instAll(L,geo,m,tint,shadow){ if(!L.length) return; const im=new T3.InstancedMesh(geo,m,L.length); L.forEach((o,i)=>{ o.updateMatrix(); im.setMatrixAt(i,o.matrix); if(tint) im.setColorAt(i,tint()); }); im.castShadow=shadow; im.receiveShadow=true; chunkStatic(im); }
  // a bush blocks the way about as wide as its leaves reach: the leaf balls spread ~0.6 m from the centre, ~0.6 m in radius
  const bushR=b=>0.75*Math.max(b.scale.x,b.scale.z);
  for(let i=0;i<46;i++){
    const k=Math.random(), side=Math.random()<0.5?-1:1;
    const bx=lerp(RAV_A.x,RAV_B.x,k), bz=lerp(RAV_A.z,RAV_B.z,k);
    const nx=0.79*side, nz=0.61*side; const off=rand(9,16);
    const x=bx+nx*off+rand(-2,2), z=bz+nz*off+rand(-2,2), y=groundH(x,z);
    if(Math.random()<0.35){ const tr=new T3.Object3D(); TRUNKS.push(tr); tr.position.set(x,y+1.3,z); 
      const cr=bushMesh(); cr.scale.set(1.8,1.6,1.8); cr.position.set(x,y+3.2,z); sideCrowns(cr);  obstacles.push({x,z,r:0.5}); }
    else { const b=bushMesh(); b.scale.set(rand(0.9,1.6),rand(0.6,1.0),rand(0.9,1.6)); b.position.set(x,y+0.4,z);  obstacles.push({x,z,r:bushR(b)}); }
  }
  // stone idols: on the lookout kurgan and on the ancestors' shrine by the road
  const stone=mat('#8f887b');
  function idolAt(x,z,sc){ const idol=new T3.Group();
    const parts=[[new T3.BoxGeometry(1.3,0.4,1.1),0.2],[new T3.CylinderGeometry(0.46,0.56,1.9,6),1.3],[new T3.IcosahedronGeometry(0.42,0),2.55],[new T3.ConeGeometry(0.4,0.5,6),2.95]];
    parts.forEach(q=>{const o=new T3.Mesh(q[0],stone); o.position.y=q[1]; o.castShadow=true; idol.add(o);});
    idol.scale.setScalar(sc||1); idol.position.set(x,groundH(x,z),z); scene.add(idol); obstacles.push({x,z,r:1.2*(sc||1)}); return idol; }
  idolAt(LOOK.x+2.5,LOOK.z-2);
  { const id=idolAt(SHRINE.x,SHRINE.z,1.25); id.rotation.y=Math.PI*0.9;
    const gold=new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.7,roughness:0.35});
    for(let i=0;i<3;i++){ const a=i/3*TAU+0.4, x=SHRINE.x+Math.sin(a)*2.2, z=SHRINE.z+Math.cos(a)*2.2; const b=new T3.Mesh(new T3.CylinderGeometry(0.22,0.14,0.18,8),i?mat('#8a5a32'):gold); b.position.set(x,groundH(x,z)+0.1,z); scene.add(b); }
    for(let i=0;i<4;i++){ const a=i/4*TAU+0.8, x=SHRINE.x+Math.sin(a)*5, z=SHRINE.z+Math.cos(a)*5; const p=new T3.Mesh(new T3.CylinderGeometry(0.07,0.09,3.2,5),mat('#5a3e26')); p.position.set(x,groundH(x,z)+1.6,z); p.castShadow=true; scene.add(p);
      const tl=new T3.Mesh(new T3.ConeGeometry(0.18,0.9,5),mat(i%2?'#2a1d14':'#e8dcc0')); tl.position.set(x,groundH(x,z)+2.9,z); tl.rotation.x=Math.PI; scene.add(tl); } }
  // groves and willows along the river banks
  for(let i=0;i<110;i++){ const x=rand(-230,230); if(Math.abs(x-FORD.x)<12) continue; const side=Math.random()<0.5?-1:1, z=riverZ(x)+side*rand(11,19), y=groundH(x,z);
    if(Math.random()<0.4){ const tr=new T3.Object3D(); TRUNKS.push(tr); tr.position.set(x,y+1.4,z); 
      const cr=bushMesh(); cr.scale.set(rand(1.6,2.4),rand(1.5,2.2),rand(1.6,2.4)); cr.position.set(x,y+3.4,z); sideCrowns(cr);  obstacles.push({x,z,r:0.5}); }
    else { const b=bushMesh(); b.scale.set(rand(1,1.8),rand(0.6,1.1),rand(1,1.8)); b.position.set(x,y+0.4,z);  obstacles.push({x,z,r:bushR(b)}); } }
  // a few lonely trees and bushes in the steppe
  for(let i=0;i<0;i++){ const x=rand(-200,200), z=rand(-180,530); if(Math.hypot(x-CAMP.x,z-CAMP.z)<100||Math.hypot(x-PCAMP.x,z-PCAMP.z)<40||trailDist(x,z)<6||Math.abs(z-riverZ(x))<14) continue; const y=groundH(x,z);
    const b=bushMesh(); b.scale.set(rand(1.2,2.2),rand(0.7,1.3),rand(1.2,2.2)); b.position.set(x,y+0.5,z);  }
  const rock=ROCK_GEO||new T3.DodecahedronGeometry(1,0);
  for(let i=0;i<150;i++){ const x=rand(-210,210), z=rand(-200,540); if(Math.hypot(x-CAMP.x,z-CAMP.z)<60||Math.hypot(x-CAMP.x-80,z-CAMP.z+12)<26||Math.hypot(x-PCAMP.x,z-PCAMP.z)<24||Math.abs(z-riverZ(x))<10) continue;
    const s=new T3.Object3D(); ROCKS.push(s); s.scale.set(rand(0.3,0.9),rand(0.2,0.5),rand(0.3,0.8)); s.position.set(x,groundH(x,z),z); s.rotation.y=rand(0,TAU); }
  { const cm=new T3.MeshLambertMaterial({map:crownTex,vertexColors:true,alphaTest:0.42,side:T3.DoubleSide}); windify(cm,5); instAll(CROWNS,crownGeo,cm,()=>new T3.Color().setHSL(rand(0.12,0.24),rand(0.2,0.45),rand(0.62,0.8)),true); }
  instAll(TRUNKS,new T3.CylinderGeometry(0.14,0.23,2.8,8),trunk,null,true); instAll(ROCKS,rock,stone,null,true);
})();

/* ================= Particles ================= */
function PSys(max,size,additive,opacity){
  const g=new T3.BufferGeometry(), pos=new Float32Array(max*3), col=new Float32Array(max*3);
  for(let i=0;i<max;i++) pos[i*3+1]=-999;
  g.setAttribute('position',new T3.BufferAttribute(pos,3)); g.setAttribute('color',new T3.BufferAttribute(col,3));
  const m=new T3.PointsMaterial({size,map:dotTex,vertexColors:true,transparent:true,depthWrite:false,opacity:opacity||1,blending:additive?T3.AdditiveBlending:T3.NormalBlending});
  const pts=new T3.Points(g,m); pts.frustumCulled=false; scene.add(pts);
  const P={x:new Float32Array(max),y:new Float32Array(max),z:new Float32Array(max),vx:new Float32Array(max),vy:new Float32Array(max),vz:new Float32Array(max),life:new Float32Array(max),max:new Float32Array(max),r:new Float32Array(max),g:new Float32Array(max),b:new Float32Array(max),grav:new Float32Array(max)};
  let next=0;
  return {
    emit(x,y,z,vx,vy,vz,life,r,gg,b,grav){const i=next; next=(next+1)%max; P.x[i]=x;P.y[i]=y;P.z[i]=z;P.vx[i]=vx;P.vy[i]=vy;P.vz[i]=vz;P.life[i]=life;P.max[i]=life;P.r[i]=r;P.g[i]=gg;P.b[i]=b;P.grav[i]=grav||0;},
    update(dt){
      for(let i=0;i<max;i++){
        if(P.life[i]<=0){ pos[i*3+1]=-999; continue; }
        P.life[i]-=dt; P.vy[i]-=P.grav[i]*dt; P.x[i]+=P.vx[i]*dt; P.y[i]+=P.vy[i]*dt; P.z[i]+=P.vz[i]*dt;
        const f=clamp(P.life[i]/P.max[i],0,1);
        pos[i*3]=P.x[i]; pos[i*3+1]=P.y[i]; pos[i*3+2]=P.z[i];
        if(additive){ col[i*3]=P.r[i]*f; col[i*3+1]=P.g[i]*f; col[i*3+2]=P.b[i]*f; }
        else { col[i*3]=lerp(FOG.r,P.r[i],f); col[i*3+1]=lerp(FOG.g,P.g[i],f); col[i*3+2]=lerp(FOG.b,P.b[i],f); }
      }
      g.attributes.position.needsUpdate=true; g.attributes.color.needsUpdate=true;
    }
  };
}
const sparks=PSys(700,0.35,true);
const smoke=PSys(isTouch?320:520,6.5,false,0.38);

/* fires: distant scorched pastures + camp fire + burning wagons */
const fires=[];
const FIRE_T={value:0};
const flameGeo=new T3.PlaneGeometry(1,1.7).translate(0,0.8,0);
const FIRE_WIND={value:new T3.Vector2(0.4,0.2)};
// flame cards lean with the wind (tips more than the base) and sway; the fragment shader builds tongues from warped noise
const FIRE_VS='varying vec2 vUv; uniform float uT; uniform float uSeed; uniform vec2 uWind; void main(){ vUv=uv; vec4 wp=modelMatrix*vec4(position,1.0); float k=uv.y*uv.y; float sw=sin(uT*2.3+uSeed*5.0)*0.12+sin(uT*5.1+uSeed)*0.05; wp.xz+=(uWind*(0.55+sw)+vec2(sw*0.3,-sw*0.2))*k*1.2; gl_Position=projectionMatrix*viewMatrix*wp; }';
const FIRE_FS=`varying vec2 vUv; uniform float uT; uniform float uSeed;
float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float nz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y); }
float fbm(vec2 p){ float v=0.,a=.5; for(int k=0;k<4;k++){ v+=a*nz(p); p*=2.03; a*=.5; } return v; }
void main(){
  vec2 uv=vUv; float t=uT*1.6+uSeed*13.;
  vec2 q=vec2(fbm(vec2(uv.x*2.4+uSeed,uv.y*1.7-t*1.3)),fbm(vec2(uv.x*2.4+5.2,uv.y*1.7-t*1.3+1.3)));
  float n=fbm(vec2(uv.x*4.+q.x*1.7,uv.y*3.1-t*2.6+q.y*1.3));
  float x=(uv.x-.5)*2.+(q.x-.5)*.75*uv.y;
  float tong=.5+.5*sin(x*6.5+uSeed*4.+n*5.5);
  float w=mix(.92,.05,pow(uv.y,.72));
  float body=1.-smoothstep(w*.35,w,abs(x));
  float hh=uv.y+(n-.5)*.55+(1.-tong)*.3*uv.y;
  float top=1.-smoothstep(.28,.95,hh);
  float base=smoothstep(.0,.06,uv.y);
  float I=clamp(body*top*base*(.42+1.15*n),0.,1.);
  float wisp=smoothstep(.6,.8,fbm(vec2(uv.x*5.+uSeed*2.,uv.y*3.2-t*3.6)))*smoothstep(.42,.72,uv.y)*(1.-smoothstep(.82,1.,uv.y))*(1.-smoothstep(.15,.5,abs(x)));
  I=max(I,wisp*.75);
  vec3 c=mix(vec3(.55,.07,.01),vec3(1.,.4,.05),smoothstep(.1,.5,I));
  c=mix(c,vec3(1.,.86,.52),smoothstep(.55,.9,I)*(1.-uv.y*.7));
  float blue=(1.-smoothstep(.0,.15,uv.y))*(1.-smoothstep(.0,.3,abs(x)));
  c=mix(c,vec3(.3,.42,1.),blue*.55);
  gl_FragColor=vec4(c*I*2.6,I);
}`;
function flameMat(seed){ return new T3.ShaderMaterial({uniforms:{uT:FIRE_T,uSeed:{value:seed},uWind:FIRE_WIND},vertexShader:FIRE_VS,fragmentShader:FIRE_FS,transparent:true,blending:T3.AdditiveBlending,depthWrite:false,side:T3.DoubleSide}); }
const logGeo=new T3.CylinderGeometry(0.09,0.11,1.3,6).rotateZ(Math.PI/2);
const logMat=new T3.MeshStandardMaterial({color:'#2a1a10',roughness:1,emissive:new T3.Color('#4a1a04'),emissiveIntensity:0.6});
const stoneGeo=new T3.DodecahedronGeometry(0.2,0);
const stoneMat=new T3.MeshStandardMaterial({color:'#6f675c',roughness:1,flatShading:true});
let fireLights=0, COAL_TEX=null;
const pitMat=new T3.MeshStandardMaterial({color:'#1e1712',roughness:1}), rimMat=new T3.MeshStandardMaterial({color:'#4a3626',roughness:1,flatShading:true});
const boneGeo=new T3.CylinderGeometry(0.03,0.04,0.38,5), boneMat=new T3.MeshStandardMaterial({color:'#e2d8c0',roughness:0.9}), dungGeo=new T3.CylinderGeometry(0.16,0.18,0.07,7);
const lightPool=[]; for(let i=0;i<4;i++){ const l=mkPointLight(0xff7a2a,0,22,2); l.position.set(0,-50,0); scene.add(l); lightPool.push(l); }
const glowMat=new T3.SpriteMaterial({map:radialTex([[0,'rgba(255,190,90,.75)'],[0.4,'rgba(255,120,40,.25)'],[1,'rgba(255,90,20,0)']]),blending:T3.AdditiveBlending,transparent:true,depthWrite:false});
function addFire(x,z,scale,opts){
  opts=opts||{};
  const g=new T3.Group(); let gy0=groundH(x,z); if(!opts.lift){ for(let i=0;i<6;i++){ const a=i/6*TAU; gy0=Math.max(gy0,groundH(x+Math.sin(a)*1.4*Math.max(1,scale*2),z+Math.cos(a)*1.4*Math.max(1,scale*2))); } gy0+=0.05; } g.position.set(x,gy0+(opts.lift||0),z);
  const flames=[];
  const glow=new T3.Sprite(glowMat); glow.scale.setScalar(7*scale); glow.position.y=1.4*scale; g.add(glow);
  // camera-facing flame cards with a noise shader; a few cards at different widths read as a volume
  const fl=new T3.Group(); g.add(fl);
  const n=opts.small?3:5;
  for(let k=0;k<n;k++){ const m=new T3.Mesh(flameGeo,flameMat(Math.random()*10)); const w=(k===0?1.7:rand(0.9,1.4))*scale, hh=(k===0?1.9:rand(1.1,1.7))*scale;
    m.scale.set(w,hh,1); m.position.set(rand(-0.45,0.45)*scale*(k?1:0),0,rand(-0.2,0.2)*scale); m.rotation.y=k===0?0:rand(-0.6,0.6); m.renderOrder=2; fl.add(m); flames.push(m); }
  if(opts.pit){ // a round pit dug in the ground, burning dried dung, reeds and bones
    const ps=scale*2.2; const pit=new T3.Mesh(new T3.CircleGeometry(1.15*ps,14).rotateX(-Math.PI/2),pitMat); pit.position.y=0.03; g.add(pit);
    const rim=new T3.Mesh(new T3.TorusGeometry(1.2*ps,0.16*ps,4,16).rotateX(Math.PI/2),rimMat); rim.position.y=0.02; rim.scale.y=0.6; g.add(rim);
    for(let k=0;k<5;k++){ const b=new T3.Mesh(boneGeo,boneMat); b.scale.setScalar(ps); b.position.set(rand(-0.5,0.5)*ps,0.08,rand(-0.5,0.5)*ps); b.rotation.set(Math.PI/2,0,rand(0,3)); g.add(b); }
    for(let k=0;k<4;k++){ const d=new T3.Mesh(dungGeo,logMat); d.scale.setScalar(ps); const a=k/4*TAU+0.4; d.position.set(Math.sin(a)*0.35*ps,0.07,Math.cos(a)*0.35*ps); d.rotation.set(rand(-0.4,0.4),0,rand(-0.4,0.4)); g.add(d); }
  } else if(opts.small){ // hearth: crossed logs and a stone ring
    for(let k=0;k<4;k++){ const lg=new T3.Mesh(logGeo,logMat); lg.scale.setScalar(scale*2.2); lg.rotation.y=k*Math.PI/4+0.3; lg.position.y=0.08*scale*2.2; lg.castShadow=true; g.add(lg); }
    for(let k=0;k<9;k++){ const a=k/9*TAU, st=new T3.Mesh(stoneGeo,stoneMat); st.scale.setScalar(scale*2.4*rand(0.8,1.2)); st.position.set(Math.sin(a)*1.25*scale*2.2,0.05,Math.cos(a)*1.25*scale*2.2); st.rotation.y=rand(0,TAU); g.add(st); } }
  scene.add(g);
  let light=null;
  if(opts.light && opts.fear && lightPool.length){ light=lightPool.shift(); light.position.set(x,g.position.y+2.5,z); }
  else if(opts.light && fireLights<1){ fireLights++; light=mkPointLight(0xff7a2a,2,24*scale,2); light.position.set(0,2.5,0); g.add(light); }
  let ember=null; if(opts.pit||opts.small){ if(!COAL_TEX) COAL_TEX=canvasTex(128,128,(c,w,h)=>{ c.fillStyle='#000'; c.fillRect(0,0,w,h); for(let i=0;i<70;i++){ const x=64+rand(-50,50), y=64+rand(-50,50), r=rand(4,11), d=Math.hypot(x-64,y-64)/64, g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,'rgba(255,'+((200-d*120)|0)+',60,'+(0.95-d*0.6)+')'); g.addColorStop(1,'rgba(120,20,0,0)'); c.fillStyle=g; c.beginPath(); c.arc(x,y,r,0,TAU); c.fill(); } c.strokeStyle='rgba(0,0,0,0.85)'; c.lineWidth=2.5; for(let i=0;i<26;i++){ c.beginPath(); let x=64+rand(-50,50), y=64+rand(-50,50); c.moveTo(x,y); for(let k=0;k<3;k++){ x+=rand(-14,14); y+=rand(-14,14); c.lineTo(x,y); } c.stroke(); } const fade=c.createRadialGradient(64,64,30,64,64,64); fade.addColorStop(0,'rgba(0,0,0,0)'); fade.addColorStop(1,'rgba(0,0,0,1)'); c.fillStyle=fade; c.fillRect(0,0,w,h); });
    ember=new T3.Mesh(new T3.CircleGeometry(0.62*scale*2.2,16).rotateX(-Math.PI/2),new T3.MeshBasicMaterial({map:COAL_TEX,color:'#ffffff',transparent:true,opacity:0.9,blending:T3.AdditiveBlending,depthWrite:false})); ember.position.y=0.06; ember.renderOrder=1; g.add(ember); }
  const f={g,fl,flames,light,ember,x,z,y:g.position.y,scale,acc:0,sacc:0,smoke:opts.smoke!==false,fear:!!opts.fear,born:-99};
  fires.push(f); return f;
}
SCORCH.forEach(s=>addFire(s[0],s[1],1.3,{}));
// lost boy's spot: a few rocks and a bush on the western steppe
{ const st=mat('#8f887b'), rk=ROCK_GEO||new T3.DodecahedronGeometry(1,0); for(let i=0;i<5;i++){ const x=LOSTK.x+rand(-4,4), z=LOSTK.z+rand(-4,4); const r=new T3.Mesh(rk,st); r.scale.set(rand(0.6,1.3),rand(0.4,0.9),rand(0.6,1.2)); r.position.set(x,groundH(x,z),z); r.castShadow=true; scene.add(r); } }
function updateFires(dt,time){
  FIRE_T.value=time; FIRE_WIND.value.set(WIND_DIR.x,WIND_DIR.z).multiplyScalar(0.45+0.6*(STORM_U?STORM_U.value:0)); logMat.emissiveIntensity=0.55+0.25*Math.sin(time*3.1)+0.12*Math.sin(time*11.3);
  for(const f of fires){
    f.fl.rotation.y=Math.atan2(camera.position.x-f.x,camera.position.z-f.z);
    if(f.light) setGlow(f.light,Math.min(1,(G.time-f.born)/0.6)*(1.9+0.6*Math.sin(time*13+f.x)+0.4*Math.sin(time*29)));
    const cd=Math.hypot(f.x-camera.position.x,f.z-camera.position.z); if(cd>140) continue; const near=cd<60, gust=1+0.6*Math.max(0,Math.sin(time*0.37+f.x*0.1))+0.3*Math.sin(time*1.7);
    if(f.ember){ f.ember.material.opacity=0.7+0.2*Math.sin(time*2.3+f.z)+0.1*Math.sin(time*7.7+f.x); f.ember.rotation.y+=dt*0.02; }
    f.acc+=dt*(near?12:5)*f.scale; while(f.acc>1){f.acc--; const w=rand(0.6,1.6)*gust; sparks.emit(f.x+rand(-1.0,1.0)*f.scale,f.y+rand(0.4,1.8)*f.scale,f.z+rand(-1.0,1.0)*f.scale,WIND_DIR.x*w+rand(-0.5,0.5),rand(1.6,3.6),WIND_DIR.z*w+rand(-0.5,0.5),rand(0.5,1.3),1,rand(0.45,0.7),0.15,-0.25);}
    if(near&&Math.random()<dt*0.9*f.scale){ for(let i=0;i<8;i++) sparks.emit(f.x,f.y+0.4*f.scale,f.z,rand(-1.5,1.5)+WIND_DIR.x*gust,rand(3,6),rand(-1.5,1.5)+WIND_DIR.z*gust,rand(0.4,0.9),1,0.75,0.3,-0.3); }
    if(f.smoke){ f.sacc+=dt*(near?2.6:1.2)*f.scale; while(f.sacc>1){f.sacc--; const w=rand(1.2,2.4)*gust; smoke.emit(f.x+rand(-0.6,0.6),f.y+2.2*f.scale,f.z+rand(-0.6,0.6),WIND_DIR.x*w+rand(-0.3,0.3),rand(1.4,2.4),WIND_DIR.z*w+rand(-0.3,0.3),rand(5,8.5),0.19,0.15,0.13,0);} }
  }
}

/* ===== Scenery from the Quaternius packs: pine groves, wispy grass near the camera, stone paving at the ford and the shrine ===== */
const TEX_CACHE={};
// the Quaternius scenery textures, one file each in textures/ (the material names in the .glb files point here)
const TEX_FILES={Bark_NormalTree:'textures/Bark_NormalTree.jpg',Leaves_Pine:'textures/Leaves_Pine.png',Grass:'textures/Grass.jpg',PathRocks:'textures/PathRocks.jpg'};
function texByName(name){ if(TEX_CACHE[name]!==undefined) return TEX_CACHE[name]; const url=TEX_FILES[name]; if(!url){ TEX_CACHE[name]=null; return null; }
  const t=new T3.Texture(); t.flipY=false; t.colorSpace=T3.SRGBColorSpace; t.wrapS=t.wrapT=T3.RepeatWrapping; t.anisotropy=4; TEX_CACHE[name]=t;
  const done=img=>{ t.image=img; t.needsUpdate=true; }, viaImg=()=>{ const im=new Image(); im.onload=()=>done(im); im.src=url; };
  if(window.createImageBitmap&&window.fetch) fetch(url).then(r=>r.ok?r.blob():Promise.reject(r.status)).then(bl=>createImageBitmap(bl)).then(done).catch(viaImg); else viaImg();
  return t; }
function modelParts(g){ const out=[]; if(!g||!g.scene) return out; g.scene.updateMatrixWorld(true);
  g.scene.traverse(o=>{ if(!o.isMesh) return; const geo=o.geometry.clone(); geo.applyMatrix4(o.matrixWorld); const m=o.material.clone(); m.metalness=0; m.roughness=1; const tx=texByName(m.name); if(tx) m.map=tx;
    if(/leaf|leaves/i.test(m.name||'')) m.transparent=true;
    if(m.transparent||/leaf|leaves/i.test(m.name||'')){ m.transparent=false; m.alphaTest=0.45; m.side=T3.DoubleSide; m.depthWrite=true; }
    out.push({geo,mat:m}); }); return out; }
// split a static instanced group into cells with honest bounds: what is off screen or lost in the haze is skipped
function chunkStatic(im,cell){ cell=cell||96; const n=im.count; if(!n) return;
  const src=im.geometry; if(!src.boundingSphere) src.computeBoundingSphere(); const bs=src.boundingSphere, m4=new T3.Matrix4(), c=new V(), col=new T3.Color(), cells=new Map();
  for(let i=0;i<n;i++){ im.getMatrixAt(i,m4); const k=Math.floor(m4.elements[12]/cell)+'|'+Math.floor(m4.elements[14]/cell); let a=cells.get(k); if(!a){ a=[]; cells.set(k,a); } a.push(i); }
  for(const idx of cells.values()){ const g=new T3.BufferGeometry(); if(src.index) g.setIndex(src.index); for(const k in src.attributes) g.setAttribute(k,src.attributes[k]); for(const gr of src.groups) g.addGroup(gr.start,gr.count,gr.materialIndex);
    const part=new T3.InstancedMesh(g,im.material,idx.length), box=new T3.Box3(); let rMax=0;
    idx.forEach((i,j)=>{ im.getMatrixAt(i,m4); part.setMatrixAt(j,m4); if(im.instanceColor){ im.getColorAt(i,col); part.setColorAt(j,col); } c.copy(bs.center).applyMatrix4(m4); rMax=Math.max(rMax,bs.radius*m4.getMaxScaleOnAxis()); box.expandByPoint(c); });
    const sp=new T3.Sphere(); box.getBoundingSphere(sp); sp.radius+=rMax; g.boundingSphere=sp; part.boundingSphere=sp.clone();/* already in the world: left to itself three.js would move it by every instance again, and walls and roofs vanished with the view */
    part.castShadow=im.castShadow; part.receiveShadow=im.receiveShadow; part.renderOrder=im.renderOrder; part.position.copy(im.position); part.quaternion.copy(im.quaternion); part.scale.copy(im.scale);
    part.frustumCulled=true; part.userData.chunkR=sp.radius; scene.add(part); } }
function instancedParts(parts,list,shadow){ if(!list.length) return; parts.forEach(p=>{ const im=new T3.InstancedMesh(p.geo,p.mat,list.length), o=new T3.Object3D();
  list.forEach((q,i)=>{ o.position.set(q.x,q.y,q.z); o.rotation.set(q.rx||0,q.ry||0,q.rz||0); o.scale.set(q.s,q.sy||q.s,q.s); o.updateMatrix(); im.setMatrixAt(i,o.matrix); if(q.c) im.setColorAt(i,q.c); });
  im.castShadow=shadow!==false; im.receiveShadow=true; chunkStatic(im); }); }
function windify(m,H){ m.onBeforeCompile=sh=>{ sh.uniforms.uWindT=WIND_T; sh.uniforms.uStorm=STORM_U; sh.vertexShader='uniform float uWindT; uniform float uStorm;\n'+sh.vertexShader.replace('#include <project_vertex>',`
  vec4 mvPosition = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
  #endif
  float hgt = clamp( position.y / ${H.toFixed(2)}, 0.0, 1.0 );
  float wave = sin( uWindT*1.8 + mvPosition.x*0.11 + mvPosition.z*0.07 );
  float gust = 0.5 + 0.5*sin( uWindT*0.42 + mvPosition.x*0.022 - mvPosition.z*0.017 );
  float bend = ( 0.08 + 0.42*gust*(0.65+0.35*wave) ) * hgt * hgt * (1.0+uStorm*1.3);
  mvPosition.x += bend*0.85; mvPosition.z += bend*0.5; mvPosition.y -= bend*0.25;
  mvPosition = modelViewMatrix * mvPosition;
  gl_Position = projectionMatrix * mvPosition;`); }; }
function grassFree(x,z){ return !(inArena(x,z)||Math.abs(z-riverZ(x))<12||Math.hypot(x-CAMP.x-80,z-CAMP.z+12)<19||scorchAt(x,z)>0.3||Math.hypot(x-CAMP.x,z-CAMP.z)<72||Math.hypot(x-PCAMP.x,z-PCAMP.z)<20||trailDist(x,z)<1.8||Math.hypot(x-SHRINE.x,z-SHRINE.z)<8.5); }
// pine groves on the sandy terraces along the river and in the north
{ const PA=modelParts(MODELS&&MODELS.pineA), PB=modelParts(MODELS&&MODELS.pineB);
  if(PA.length&&PB.length){ const la=[], lb=[];
    [{x:-125,z:268,n:16,r:24},{x:98,z:276,n:13,r:20},{x:-72,z:204,n:8,r:13},{x:152,z:196,n:11,r:20},{x:-160,z:352,n:12,r:22},{x:48,z:500,n:8,r:16},{x:-150,z:470,n:9,r:18},{x:170,z:80,n:8,r:16}].forEach(gr=>{
      for(let i=0;i<gr.n;i++){ const a=rand(0,TAU), r=Math.sqrt(Math.random())*gr.r, x=gr.x+Math.sin(a)*r, z=gr.z+Math.cos(a)*r;
        if(Math.abs(z-riverZ(x))<13||inArena(x,z)||trailDist(x,z)<9||Math.hypot(x-CAMP.x,z-CAMP.z)<125||Math.hypot(x-SHRINE.x,z-SHRINE.z)<14) continue;
        (Math.random()<0.5?la:lb).push({x,y:groundH(x,z)-0.15,z,ry:rand(0,TAU),s:rand(0.85,1.3)}); obstacles.push({x,z,r:0.6}); } });
    instancedParts(PA,la); instancedParts(PB,lb); } }
// FoliMesh shrubs (one LOD each, see tools/glb-lab.html): hazel thickets on the damp terraces along the river and on the rims of the ravine,
// gooseberry bushes on the river banks and down the ravine slopes; both sway with the feather-grass wind
{ const HZ=modelParts(MODELS&&MODELS.hazel), GB=modelParts(MODELS&&MODELS.gooseberry);
  const bad=x=>(x.x<WB.x0+6||x.x>WB.x1-6||x.z<WB.z0+6||x.z>WB.z1-6||Math.abs(x.z-riverZ(x.x))<x.riv||inArena(x.x,x.z)||trailDist(x.x,x.z)<6||Math.hypot(x.x-CAMP.x,x.z-CAMP.z)<95||Math.hypot(x.x-PCAMP.x,x.z-PCAMP.z)<28
    ||Math.hypot(x.x-FORD.x,x.z-FORD.z)<18||Math.hypot(x.x-SHRINE.x,x.z-SHRINE.z)<14||scorchAt(x.x,x.z)>0.3);
  // late-summer leaves: each bush a little drier and warmer than the next
  const tint=()=>new T3.Color().setRGB(rand(0.86,1),rand(0.84,0.96),rand(0.66,0.82));
  const rv=RAV_B, ru=RAV_A, rl=Math.hypot(rv.x-ru.x,rv.z-ru.z), rnx=-(rv.z-ru.z)/rl, rnz=(rv.x-ru.x)/rl;
  const ravine=(off0,off1)=>{ const t=Math.random(), side=Math.random()<0.5?-1:1, o=rand(off0,off1)*side; return {x:lerp(ru.x,rv.x,t)+rnx*o, z:lerp(ru.z,rv.z,t)+rnz*o}; };
  const bank=(d0,d1)=>{ const x=rand(WB.x0+10,WB.x1-10), side=Math.random()<0.5?-1:1; return {x, z:riverZ(x)+side*rand(d0,d1)}; };
  if(HZ.length){ const L=[];
    // a few thickets along each bank, plus single trees on the ravine rims
    for(let k=0;k<9;k++){ const c=bank(15,26); for(let i=0;i<4;i++){ const p={x:c.x+rand(-7,7),z:c.z+rand(-4,4),riv:14}; if(bad(p)) continue; L.push({x:p.x,y:groundH(p.x,p.z)-0.1,z:p.z,ry:rand(0,TAU),s:rand(0.7,1.05),c:tint()}); obstacles.push({x:p.x,z:p.z,r:0.8}); } }
    for(let i=0;i<7;i++){ const q=ravine(10,14), p={x:q.x,z:q.z,riv:14}; if(bad(p)) continue; L.push({x:p.x,y:groundH(p.x,p.z)-0.1,z:p.z,ry:rand(0,TAU),s:rand(0.6,0.9),c:tint()}); obstacles.push({x:p.x,z:p.z,r:0.8}); }
    HZ.forEach(p=>windify(p.mat,6.5)); instancedParts(HZ,L); }
  if(GB.length){ const L=[];
    for(let i=0;i<34;i++){ const q=bank(12.5,30), p={x:q.x,z:q.z,riv:12}; if(bad(p)) continue; L.push({x:p.x,y:groundH(p.x,p.z)-0.05,z:p.z,ry:rand(0,TAU),s:rand(0.8,1.25),c:tint()}); obstacles.push({x:p.x,z:p.z,r:0.5}); }
    for(let i=0;i<16;i++){ const q=ravine(5.5,10), p={x:q.x,z:q.z,riv:12}; if(bad(p)) continue; L.push({x:p.x,y:groundH(p.x,p.z)-0.05,z:p.z,ry:rand(0,TAU),s:rand(0.8,1.2),c:tint()}); obstacles.push({x:p.x,z:p.z,r:0.5}); }
    GB.forEach(p=>windify(p.mat,1.4)); instancedParts(GB,L); } }
// stone paving: stepping stones across the ford, a paved square around the ancestors' idol
{ const PT=modelParts(MODELS&&MODELS.path); if(PT.length){ const L=[];
    for(let z=FORD.z-13;z<=FORD.z+13;z+=2) for(const dx of [-1,1]){ const x=FORD.x+dx; L.push({x,y:groundH(x,z)-0.04,z,ry:((Math.random()*4)|0)*Math.PI/2,s:1}); }
    for(let i=-1;i<=1;i++) for(let k=-1;k<=1;k++){ if(!i&&!k) continue; const x=SHRINE.x+i*2.05, z=SHRINE.z+k*2.05; L.push({x,y:groundH(x,z)-0.08,z,ry:((Math.random()*4)|0)*Math.PI/2,s:1}); }
    instancedParts(PT,L,false); } }
// wispy grass clumps streamed close around the camera, swaying with the same wind as the feather grass
let WISPY_UPDATE=()=>{};
{ const GS=modelParts(MODELS&&MODELS.grassS), GT=modelParts(MODELS&&MODELS.grassT);
  if(GS.length&&GT.length){ const CELL=16, GR=3, SL=(GR*2+1)*(GR*2+1), PER=isTouch?2:4, zero=new T3.Matrix4().makeScale(0,0,0), o=new T3.Object3D(), col=new T3.Color();
    const tint=['#e6d39a','#d9c27e','#c9c48a','#efdcae'];
    const mk=(p,H)=>{ const m=p.mat; m.color.set('#ffffff'); windify(m,H); const im=new T3.InstancedMesh(p.geo,m,SL*PER); im.frustumCulled=false; im.receiveShadow=true; im.castShadow=false; im.setColorAt(0,col.set('#fff')); scene.add(im); return im; };
    const meshes=[mk(GS[0],1.0),mk(GT[0],1.6)];
    const seeded=sd=>()=>{ sd=(Math.imul(sd,1664525)+1013904223)|0; return (sd>>>0)/4294967296; };
    const slotCell=new Array(SL).fill(null), cellSlot=new Map(); let lastC=null;
    function fill(slot,cx,cz){ meshes.forEach((im,t)=>{ const r=seeded((cx*91815541)^(cz*2654435761)^(t*7919)); for(let k=0;k<PER;k++){ const i=slot*PER+k, x=(cx+r())*CELL, z=(cz+r())*CELL, a=r(), b=r(), c=r();
      if(!grassFree(x,z)){ im.setMatrixAt(i,zero); continue; } o.position.set(x,groundH(x,z)-0.06,z); o.rotation.set(0,a*TAU,0); const s=0.8+b*0.7; o.scale.set(s,s*(0.85+c*0.4),s); o.updateMatrix(); im.setMatrixAt(i,o.matrix);
      im.setColorAt(i,col.set(tint[(k+t)%4]).multiplyScalar(0.85+c*0.25)); } }); }
    WISPY_UPDATE=function(px,pz){ const cx=Math.floor(px/CELL), cz=Math.floor(pz/CELL), key=cx+','+cz; if(key===lastC) return; lastC=key;
      const need=new Set(); for(let a=-GR;a<=GR;a++) for(let b=-GR;b<=GR;b++) need.add((cx+a)+','+(cz+b));
      const free=[]; for(let i=0;i<SL;i++){ const c=slotCell[i]; if(c===null||!need.has(c)){ if(c!==null) cellSlot.delete(c); slotCell[i]=null; free.push(i); } }
      for(const c of need){ if(cellSlot.has(c)) continue; const i=free.pop(), q=c.split(','); fill(i,+q[0],+q[1]); slotCell[i]=c; cellSlot.set(c,i); }
      meshes.forEach(im=>{ im.instanceMatrix.needsUpdate=true; if(im.instanceColor) im.instanceColor.needsUpdate=true; }); };
    WISPY_UPDATE(CAMP.x,CAMP.z); } }

/* ================= Models ================= */
var _MATC, STATIC_G;
function matU(c){return new T3.MeshStandardMaterial({color:c,roughness:0.88,metalness:0,flatShading:true});}
// shared materials: one material per colour, so the GPU switches state less and static props can be merged by colour
function mat(c){ if(!_MATC) _MATC=new Map(); const k=typeof c==='number'?c:String(c).toLowerCase(); let m=_MATC.get(k); if(!m){ m=matU(c); _MATC.set(k,m); } return m; }
const geo={
  torso:new T3.CylinderGeometry(0.3,0.43,0.95,7).translate(0,0.47,0), head:new T3.IcosahedronGeometry(0.24,1),
  arm:new T3.CylinderGeometry(0.085,0.075,0.7,6).translate(0,-0.35,0), hand:new T3.IcosahedronGeometry(0.085,0),
  leg:new T3.CylinderGeometry(0.11,0.09,0.9,6).translate(0,-0.45,0), boot:new T3.BoxGeometry(0.2,0.16,0.34),
  hood:new T3.ConeGeometry(0.27,0.66,7), wrap:new T3.IcosahedronGeometry(0.27,1), tiara:new T3.CylinderGeometry(0.2,0.25,0.42,8),
  belt:new T3.CylinderGeometry(0.34,0.34,0.1,7), beard:new T3.BoxGeometry(0.26,0.2,0.12),
  hTorso:new T3.CapsuleGeometry(0.37,1.12,4,10).rotateX(Math.PI/2).scale(0.92,1.1,1), hRump:new T3.IcosahedronGeometry(0.42,1),
  hNeck:new T3.CylinderGeometry(0.15,0.25,1.0,8).translate(0,0.45,0), hHead:new T3.CylinderGeometry(0.085,0.16,0.7,7).rotateX(Math.PI/2).translate(0,0,0.27), hSkull:new T3.IcosahedronGeometry(0.17,1),
  hThigh:new T3.CylinderGeometry(0.11,0.07,0.56,7).translate(0,-0.28,0), hShin:new T3.CylinderGeometry(0.055,0.048,0.48,6).translate(0,-0.24,0),
  hHoof:new T3.CylinderGeometry(0.06,0.08,0.11,6), hTail:new T3.CylinderGeometry(0.04,0.15,0.95,6).translate(0,-0.47,0),
  hEar:new T3.ConeGeometry(0.05,0.16,4), cloth:new T3.BoxGeometry(0.72,0.08,0.8)
};
function makeHumanoidProc(cfg){
  const mats=[]; const M=c=>{const m=matU(c); mats.push(m); return m;};
  const root=new T3.Group(), body=new T3.Group(), upper=new T3.Group(); root.add(body); upper.position.y=0.95; body.add(upper);
  const add=(parent,g,m,x,y,z)=>{const o=new T3.Mesh(g,m); o.position.set(x||0,y||0,z||0); o.castShadow=true; parent.add(o); return o;};
  const skin=M(cfg.skin), tunic=M(cfg.tunic), pants=M(cfg.pants), boots=M(cfg.boots||'#2a1d14');
  add(upper,geo.torso,tunic); add(upper,geo.belt,M(cfg.belt),0,0.14,0);
  add(upper,geo.head,skin,0,1.15,0);
  if(cfg.beard) add(upper,geo.beard,M(cfg.beard),0,1.0,0.14);
  const hm=M(cfg.hatC);
  if(cfg.hat==='hood'){const h=add(upper,geo.hood,hm,0,1.38,-0.04); h.rotation.x=-0.38;}
  else if(cfg.hat==='wrap'){const h=add(upper,geo.wrap,hm,0,1.27,-0.02); h.scale.set(1,0.72,1);}
  else if(cfg.hat==='tiara'){add(upper,geo.tiara,hm,0,1.4,0);}
  const mkArm=side=>{const g=new T3.Group(); g.position.set(side*0.41,0.82,0); upper.add(g); add(g,geo.arm,tunic); add(g,geo.hand,skin,0,-0.72,0); const hand=new T3.Group(); hand.position.y=-0.72; g.add(hand); return {g,hand};};
  const aR=mkArm(-1), aL=mkArm(1);
  const mkLeg=side=>{const g=new T3.Group(); g.position.set(side*0.16,0.95,0); body.add(g); add(g,geo.leg,pants); add(g,geo.boot,boots,0,-0.9,0.06); return g;};
  const legR=mkLeg(-1), legL=mkLeg(1);
  return {root,body,upper,armR:aR.g,armL:aL.g,handR:aR.hand,handL:aL.hand,legR,legL,mats,flashC:new T3.Color()};
}
function makeHorseProc(coat,mane,cloth){
  const mats=[]; const M=c=>{const m=matU(c); mats.push(m); return m;};
  const root=new T3.Group(), rig=new T3.Group(), body=new T3.Group();
  root.add(rig); rig.position.z=-0.8; rig.add(body); body.position.z=0.8;
  const add=(parent,g,m,x,y,z)=>{const o=new T3.Mesh(g,m); o.position.set(x||0,y||0,z||0); o.castShadow=true; parent.add(o); return o;};
  const cm=M(coat), mm=M(mane);
  add(body,geo.hTorso,cm,0,1.42,0); add(body,geo.hRump,cm,0,1.46,-0.62).scale.set(0.95,0.95,1.05); add(body,geo.hRump,cm,0,1.44,0.6).scale.set(0.92,1.0,0.95);
  const neck=new T3.Group(); neck.position.set(0,1.58,0.78); neck.rotation.x=0.85; body.add(neck);
  add(neck,geo.hNeck,cm);
  const mn=add(neck,new T3.BoxGeometry(0.07,0.95,0.16),mm,0,0.5,-0.17); mn.rotation.x=-0.08;
  const head=new T3.Group(); head.position.set(0,0.95,0.04); head.rotation.x=-0.1; head.scale.setScalar(1.15); neck.add(head);
  add(head,geo.hSkull,cm); add(head,geo.hHead,cm); add(head,geo.hEar,cm,0.08,0.17,-0.04); add(head,geo.hEar,cm,-0.08,0.17,-0.04);
  const tail=new T3.Group(); tail.position.set(0,1.6,-0.95); tail.rotation.x=-0.5; body.add(tail); add(tail,geo.hTail,mm);
  if(cloth){ add(body,geo.cloth,M(cloth),0,1.78,0.05); }
  const hoofM=M('#2a2018'); const knees=[];
  const legs=[[0.2,0.66],[-0.2,0.66],[0.2,-0.66],[-0.2,-0.66]].map(q=>{ const g=new T3.Group(); g.position.set(q[0],1.12,q[1]); body.add(g); add(g,geo.hThigh,cm);
    const k=new T3.Group(); k.position.y=-0.56; g.add(k); add(k,geo.hShin,cm); add(k,geo.hHoof,hoofM,0,-0.5,0.01); knees.push(k); return g; });
  return {root,rig,body,neck,head,tail,legs,knees,mats,flashC:new T3.Color(),phase:rand(0,6)};
}
function animHorseProc(Hs,dt,speed,grazing){
  const s=clamp(speed/17,0,1);
  Hs.phase+=dt*(4+speed*0.85);
  const a=0.12+0.6*s, p=Hs.phase;
  if(speed<0.3){ Hs.legs.forEach(l=>l.rotation.x=lerp(l.rotation.x,0,0.2)); Hs.knees.forEach(k=>k.rotation.x=lerp(k.rotation.x,0,0.2)); }
  else { const off=[0,0.6,Math.PI,Math.PI+0.6];
    for(let i=0;i<4;i++){ const ph=p+off[i]; Hs.legs[i].rotation.x=Math.sin(ph)*a; const bend=Math.max(0,Math.cos(ph))*(0.4+0.8*s); Hs.knees[i].rotation.x=i<2?bend:-bend*0.8; } }
  Hs.body.position.y=Math.abs(Math.sin(p))*0.14*s;
  const nk=grazing?1.7:0.85+Math.sin(p)*0.08*s+0.1*s;
  Hs.neck.rotation.x=lerp(Hs.neck.rotation.x,nk,Math.min(1,dt*5));
  Hs.tail.rotation.x=-0.5-0.5*s+Math.sin(p*0.5)*0.1;
}
function setFlash(h,f,red){
  if(red) h.flashC.setRGB(f*0.9,f*0.12,f*0.08); else h.flashC.setRGB(f,f*0.95,f*0.8);
  for(const m of h.mats){ if(!m.userData.base) m.userData.base=m.emissive.clone(); m.emissive.copy(m.userData.base).add(h.flashC); }
}
function seatRiderProc(h,Hs){ Hs.body.add(h.root); h.root.position.set(0,0.83,-0.05); h.legL.rotation.z=0.5; h.legR.rotation.z=-0.5; }
// an akinak: a double-edged blade with a ridge, narrowing to a sharp point, a butterfly guard and a crossbar pommel
let AKINAK_GEO=null;
function akinakGeo(){ if(AKINAK_GEO) return AKINAK_GEO; const P0=[], I=[], rows=[[-0.075,0.036,0.011],[-0.2,0.038,0.011],[-0.42,0.034,0.0095],[-0.6,0.027,0.008],[-0.72,0.016,0.006],[-0.8,0.0008,0.0008]];
  for(const [y,w,t] of rows) P0.push(w,y,0, 0,y,t, -w,y,0, 0,y,-t); for(let r=0;r<rows.length-1;r++) for(let k=0;k<4;k++){ const a=r*4+k,b=r*4+(k+1)%4; I.push(a,b,b+4,a,b+4,a+4); }
  let g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(P0,3)); g.setIndex(I); g=g.toNonIndexed(); g.computeVertexNormals(); return AKINAK_GEO=g; }
function weaponSword(color,guard){
  const g=new T3.Group(), gold=new T3.MeshStandardMaterial({color:guard,metalness:0.55,roughness:0.35}), lea=mat('#3a2616');
  const grip=new T3.Mesh(new T3.CylinderGeometry(0.019,0.022,0.13,8),lea); grip.scale.z=0.8; grip.position.y=0.0; g.add(grip);
  for(const y of [-0.035,0,0.035]){ const r=new T3.Mesh(new T3.TorusGeometry(0.021,0.004,4,8).rotateX(Math.PI/2),gold); r.position.y=y; g.add(r); }
  for(const s of [-1,1]){ const b=new T3.Mesh(new T3.SphereGeometry(0.036,8,6),gold); b.scale.set(1.15,0.75,0.5); b.position.set(s*0.026,-0.075,0); b.rotation.z=s*0.5; g.add(b); }
  const pm=new T3.Mesh(new T3.CapsuleGeometry(0.016,0.07,3,8).rotateZ(Math.PI/2),gold); pm.position.y=0.078; g.add(pm);
  const bl=new T3.Mesh(akinakGeo(),new T3.MeshStandardMaterial({color,metalness:0.45,roughness:0.28,flatShading:true})); g.add(bl);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); return g;
}
function weaponSpear(len,tip,pome){
  const g=new T3.Group(); g.userData.shaft='z';
  if(pome){ const pm=new T3.MeshStandardMaterial({color:pome,metalness:0.85,roughness:0.28}); const b=new T3.Mesh(new T3.SphereGeometry(0.07,8,6),pm); b.scale.set(1,1,0.9); b.position.z=len*0.22-len/2-0.05; g.add(b); const cr=new T3.Mesh(new T3.CylinderGeometry(0.03,0.045,0.06,6).rotateX(Math.PI/2),pm); cr.position.z=b.position.z-0.08; g.add(cr); }
  const sh=new T3.Mesh(new T3.CylinderGeometry(0.035,0.035,len,5),mat('#6b4a2a')); sh.rotation.x=Math.PI/2; sh.position.z=len*0.22; g.add(sh);
  const tp=new T3.Mesh(new T3.ConeGeometry(0.08,0.36,4),new T3.MeshStandardMaterial({color:tip,metalness:0.6,roughness:0.35,flatShading:true})); tp.rotation.x=Math.PI/2; tp.position.z=len*0.72+0.16; g.add(tp);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); return g;
}
function weaponBow(color){
  const g=new T3.Group(); const r=0.56;
  const tg=new T3.TorusGeometry(r,0.045,5,16,Math.PI); tg.rotateZ(Math.PI); tg.translate(0,r,0); tg.rotateY(-Math.PI/2);
  g.add(new T3.Mesh(tg,mat(color)));
  const tipM=new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.7,roughness:0.35}); [-1,1].forEach(sg=>{ const t=new T3.Mesh(new T3.SphereGeometry(0.055,6,4),tipM); t.position.set(0,r,sg*r); g.add(t); });
  const grip=new T3.Mesh(new T3.CylinderGeometry(0.055,0.055,0.16,6).rotateX(Math.PI/2),mat('#3a2414')); g.add(grip);
  const sg=new T3.CylinderGeometry(0.007,0.007,r*2,3); sg.rotateX(Math.PI/2);
  const st=new T3.Mesh(sg,new T3.MeshBasicMaterial({color:'#e8dcc0'})); st.position.y=r; g.add(st);
  return g;
}
let WICKER_TEX=null;
function shield(color,wicker){
  if(wicker&&!WICKER_TEX) WICKER_TEX=canvasTex(64,128,(c,w,h)=>{ c.fillStyle='#8a6a3a'; c.fillRect(0,0,w,h); for(let y=0;y<h;y+=4){ for(let x=0;x<w;x+=8){ const o=((y/4)|0)%2?4:0; c.fillStyle=((x+o)/8|0)%2?'#a8844a':'#6e5230'; c.fillRect(x+o,y,7,3); } } c.fillStyle='rgba(40,25,10,0.5)'; for(let x=4;x<w;x+=8) c.fillRect(x,0,1.5,h); c.strokeStyle='#4a2e18'; c.lineWidth=5; c.strokeRect(2,2,w-4,h-4); });
  const s=new T3.Mesh(new T3.BoxGeometry(0.62,1.0,0.07),wicker?new T3.MeshStandardMaterial({map:WICKER_TEX,roughness:0.95}):mat(color)); s.position.set(0.05,-0.45,0.2); s.castShadow=true;
  const b=new T3.Mesh(new T3.IcosahedronGeometry(0.1,0),mat('#c9a227')); b.position.z=0.05; s.add(b); return s;
}
function basePose(){return {aLx:0,aLz:0.1,aRx:-0.35,aRz:-0.1,uy:0,ux:0,bx:0,by:0,bz:0,lL:0,lR:0,bry:0};}
function walkInto(p,phase,amt){ if(SKEL){ p.walk=amt; return; } const s=Math.sin(phase); p.lL=s*0.75*amt; p.lR=-s*0.75*amt; p.aLx+=-s*0.5*amt; p.by=Math.abs(Math.cos(phase))*0.07*amt; p.ux+=0.1*amt;}
function applyPose(h,p,dt){
  if(h.skel){
    const C=h.clip; if(C){ C.t+=dt; if(!C.hold&&C.t>=C.dur) h.clip=null; }
    if(p.bx<-0.8){ h.anim='Death'; h.ts=1; h.clip=null; h.clipTime=null; for(const key in p) p[key]=0; }
    else if(h.clip){ const c=h.clip; h.anim=c.name; const fr=c.freeze||(c.freezeAt&&c.t>=c.freezeAt); h.ts=c.at!=null?1:(fr?1:c.ts); h.clipTime=c.at!=null?c.at:(fr?(c.frozenAt!=null?c.frozenAt:(c.frozenAt=Math.min(c.t,c.freezeAt||c.t)*c.ts)):null); if(!fr) c.frozenAt=null; h.fade=c.fade==null?0.1:c.fade;
      if(c.pure!==false){ p.aLx=0; p.aLz=0.1; p.aRx=0; p.aRz=-0.1; if(!c.keepBody){ p.uy*=0.35; p.ux*=0.3; } p.lL=0; p.lR=0; p.walk=0; } }
    else { const w=p.walk||0; h.anim=w>1.15?'Run':w>0.05?'Walk':(h.stance?'Attacking_Idle':'Idle'); h.ts=w>1.15?clamp(w/1.3,0.8,1.4):w>0.05?clamp(w,0.5,1.15):1; h.fade=0.22; h.clipTime=null; }
  }
  if(FEAT.idlePose&&h.headD) FEAT.idlePose(h,p);
  if(FEAT.lookPose&&h.headD) FEAT.lookPose(h,p);
  if(p.ad){ for(const key in p.ad) p[key]=(p[key]||0)+p.ad[key]; p.ad=null; }
  for(const key in p){ if(typeof p[key]==='number'&&!isFinite(p[key])) p[key]=0; }
  for(const o of [h.upper,h.armL,h.armR,h.legL,h.legR,h.kneeL,h.kneeR,h.headD]){ if(o&&o.rotation&&!(isFinite(o.rotation.x)&&isFinite(o.rotation.y)&&isFinite(o.rotation.z))) o.rotation.set(0,0,0); }
  if(h.body&&!(isFinite(h.body.position.y)&&isFinite(h.body.position.z)&&isFinite(h.body.rotation.x))){ h.body.position.set(0,0,0); h.body.rotation.set(0,0,0); }
  if(h.clipTime!=null&&!isFinite(h.clipTime)) h.clipTime=0;
  const k=1-Math.exp(-20*dt);
  h.armL.rotation.x=lerp(h.armL.rotation.x,p.aLx,k); h.armL.rotation.z=lerp(h.armL.rotation.z,p.aLz,k);
  h.armR.rotation.x=lerp(h.armR.rotation.x,p.aRx,k); h.armR.rotation.z=lerp(h.armR.rotation.z,p.aRz,k);
  h.upper.rotation.y=lerp(h.upper.rotation.y,p.uy,k); h.upper.rotation.x=lerp(h.upper.rotation.x,p.ux,k);
  h.body.rotation.x=lerp(h.body.rotation.x,p.bx,k); h.body.position.y=lerp(h.body.position.y,p.by,k); h.body.position.z=lerp(h.body.position.z,p.bz,k);
  h.legL.rotation.x=lerp(h.legL.rotation.x,p.lL,Math.min(1,k*1.5)); h.legR.rotation.x=lerp(h.legR.rotation.x,p.lR,Math.min(1,k*1.5));
  const lzL=p.lzL!=null?p.lzL+(h.riding?0.5:0):(h.riding?0.5:0), lzR=p.lzR!=null?p.lzR-(h.riding?0.5:0):(h.riding?-0.5:0); // a rider's thighs stay spread round the horse's barrel
  h.legL.rotation.z=lerp(h.legL.rotation.z,lzL,Math.min(1,k*1.5)); h.legR.rotation.z=lerp(h.legR.rotation.z,lzR,Math.min(1,k*1.5));
  h.body.rotation.y=p.bry;
  if(h.headD){ const kh=Math.min(1,k*0.45); h.headD.rotation.y=lerp(h.headD.rotation.y,clamp(p.hy||0,-1.1,1.1),kh); h.headD.rotation.x=lerp(h.headD.rotation.x,clamp(p.hx||0,-0.5,0.55),kh); }
  if(h.kneeL){ h.kneeL.rotation.x=lerp(h.kneeL.rotation.x,(p.lL<-0.5?1.2:0)+(p.kL||0),k); h.kneeR.rotation.x=lerp(h.kneeR.rotation.x,(p.lR<-0.5?1.2:0)+(p.kR||0),k); }
  if(h.elbowL){ h.elbowL.rotation.x=lerp(h.elbowL.rotation.x,p.eL||0,k); h.elbowR.rotation.x=lerp(h.elbowR.rotation.x,p.eR||0,k); }
  if(h.sync){ const sd=FEAT.animLod?FEAT.animLod(h,dt):dt; if(sd>=0){ h.sync(sd); if(h.ik) fistIKSolve(h); else if(h._fs) fistLook(h,false); } else h.ik=null; }
}
/* ================= Skeletal models (Quaternius, CC0) ================= */
const SKEL=!!(MODELS&&MODELS.char&&MODELS.horse&&T3.SkeletonUtils);
// the animals were made of flat facets: average the normals of facets that meet at a gentle angle, so the hide looks round
function smoothHide(g){ if(!g) return; g.scene.traverse(o=>{ if(!o.isMesh||o.geometry._smooth) return; const G0=o.geometry; G0._smooth=true; const p=G0.attributes.position, n=G0.attributes.normal; if(!p||!n) return; const M=new Map(), N=[]; for(let i=0;i<p.count;i++){ const k=Math.round(p.getX(i)*2e3)+','+Math.round(p.getY(i)*2e3)+','+Math.round(p.getZ(i)*2e3); let a=M.get(k); if(!a) M.set(k,a=[]); a.push(i); N.push(new V(n.getX(i),n.getY(i),n.getZ(i))); }
    const out=new Float32Array(p.count*3), s=new V(); for(const a of M.values()) for(const i of a){ s.set(0,0,0); for(const j of a) if(N[i].dot(N[j])>0.35) s.add(N[j]); s.normalize().toArray(out,i*3); } G0.setAttribute('normal',new T3.BufferAttribute(out,3)); }); }
if(MODELS) for(const k of ['horse','cow','sheep','dog']) try{ smoothHide(MODELS[k]); }catch(err){ console.warn('smooth',k,err); }
const nmz=s=>String(s||'').replace(/[^A-Za-z0-9]/g,'').toLowerCase();
function findBone(root,name){ let r=null; const t=nmz(name); root.traverse(o=>{ if(!r&&o.isBone&&nmz(o.name)===t) r=o; }); return r; }
function clipsOf(g){ const m={}; (g.animations||[]).forEach(c=>{ if(c.name.indexOf('|')<0) m[c.name]=c; }); return m; }
const ANIM={dog:MODELS&&MODELS.dog&&T3.SkeletonUtils?MODELS.dog:null,cat:MODELS&&MODELS.cat&&T3.SkeletonUtils?MODELS.cat:null};
const SK=SKEL?{char:MODELS.char.scene,horse:MODELS.horse.scene,charClips:clipsOf(MODELS.char),horseClips:clipsOf(MODELS.horse)}:null;
const C_SCALE=0.72, H_SCALE=0.53, SEAT_Y=3.42*H_SCALE-0.99*C_SCALE+0.04;
const _q=new T3.Quaternion(), _q2=new T3.Quaternion(), _e=new T3.Euler(), _wp=new V();
function shade(hex,f){ const c=new T3.Color(hex); c.multiplyScalar(f); return c; }
function recolor(model,mats,colorFor){
  model.traverse(o=>{ if(!o.isMesh) return; o.castShadow=true; o.receiveShadow=false; o.frustumCulled=!o.isSkinnedMesh; if(o.isSkinnedMesh&&o.geometry){ try{ const g=o.geometry; if(!g._bsBig){ g.computeBoundingSphere(); if(g.boundingSphere&&isFinite(g.boundingSphere.radius)&&g.boundingSphere.radius>0){ g.boundingSphere.radius*=1.9; g._bsBig=true; } } if(g._bsBig) o.frustumCulled=true; }catch(err){} }
    const fix=m=>{ const c=m.clone(); const want=colorFor[m.name]; if(want!==undefined&&want!==null) c.color.copy(want instanceof T3.Color?want:new T3.Color(want)); c.roughness=0.85; c.metalness=0; mats.push(c); return c; };
    o.material=Array.isArray(o.material)?o.material.map(fix):fix(o.material); });
}
function makePlayer(mixer,clips){
  const acts={}; for(const n in clips) acts[n]=mixer.clipAction(clips[n]);
  let cur=null;
  const fn=function(name,fade,once){
    if(!acts[name]) return; const a=acts[name];
    if(cur===name){ if(once){ a.reset(); a.setEffectiveTimeScale(1); a.setLoop(T3.LoopOnce,1); a.clampWhenFinished=true; a.play(); } return; }
    a.reset(); a.enabled=true; a.setEffectiveWeight(1); a.setEffectiveTimeScale(1);
    if(name==='Death'||once){ a.setLoop(T3.LoopOnce,1); a.clampWhenFinished=true; } else a.setLoop(T3.LoopRepeat,Infinity);
    a.play(); if(cur&&acts[cur]) acts[cur].crossFadeTo(a,fade==null?0.25:fade,false); cur=name;
  };
  fn.acts=acts; return fn;
}
function holderOn(model,bone,parentFallback){
  const h=new T3.Group();
  if(!bone){ parentFallback.add(h); return h; }
  const q=new T3.Quaternion(); bone.getWorldQuaternion(q); h.quaternion.copy(q.invert());
  const s=new V(); bone.getWorldScale(s); h.scale.set(1/s.x,1/s.y,1/s.z);
  bone.add(h); return h;
}
function makeHumanoidSK(cfg){
  const mats=[];
  const root=new T3.Group(), body=new T3.Group(); root.add(body);
  const model=T3.SkeletonUtils.clone(SK.char); model.scale.setScalar(C_SCALE); body.add(model);
  const tun=new T3.Color(cfg.tunic);
  recolor(model,mats,{Skin:cfg.skin,Shirt:cfg.tunic,UnderShirt:tun.clone().multiplyScalar(0.7),Pants:cfg.pants,Boots:cfg.boots||'#2a1d14',Detail:cfg.belt,'Material.006':cfg.belt,Material006:cfg.belt,Hair:cfg.hair||cfg.beard||'#3a2414'});
  const B=n=>findBone(model,n);
  const drive=[], hold={};
  // align everything to the Idle pose (arms down), not the bind pose
  const binds=new Map(); model.traverse(o=>{ if(o.isBone) binds.set(o,o.quaternion.clone()); });
  const mixer=new T3.AnimationMixer(model), play=makePlayer(mixer,SK.charClips);
  play('Idle',0); mixer.update(0); model.updateMatrixWorld(true);
  [['upper','Torso'],['armL','UpperArm.L'],['armR','UpperArm.R'],['legL','UpperLeg.L'],['legR','UpperLeg.R'],['kneeL','LowerLeg.L'],['kneeR','LowerLeg.R'],['headD','Head'],['elbowL','LowerArm.L'],['elbowR','LowerArm.R']].forEach(q=>{
    const b=B(q[1]); hold[q[0]]=new T3.Object3D(); if(!b) return;
    const Wi=new T3.Quaternion(); b.getWorldQuaternion(Wi);
    drive.push({b,h:hold[q[0]],Wi,WiInv:Wi.clone().invert(),bind:binds.get(b).clone()});
  });
  const s1=new V(); model.getWorldScale(s1);
  const handL=holderOn(model,B('Fist.L'),body), handR=holderOn(model,B('Fist.R'),body), headH=holderOn(model,B('Head'),body), hipsH=holderOn(model,B('Hips'),body), footL=holderOn(model,B('Foot.L'),body), footR=holderOn(model,B('Foot.R'),body);
  // hats and beards sit on the head bone
  const add=(g,m,x,y,z)=>{ m.polygonOffset=true; m.polygonOffsetFactor=-2; m.polygonOffsetUnits=-2; const o=new T3.Mesh(g,m); o.position.set(x,y,z); o.castShadow=true; headH.add(o); mats.push(m); return o; };
  const hm=matU(cfg.hatC||'#6a4426');
  if(cfg.hat==='hood'){ const o=add(new T3.ConeGeometry(0.29,0.6,8),hm,0,0.62,-0.05); o.rotation.x=-0.32;
  }
  else if(cfg.hat==='wrap'){ const o=add(new T3.IcosahedronGeometry(0.33,1),hm,0,0.5,-0.02); o.scale.set(1.05,0.72,1.05); }
  else if(cfg.hat==='tiara'){ const cap=add(new T3.SphereGeometry(0.31,10,7,0,TAU,0,Math.PI*0.55),hm,0,0.36,-0.02); cap.scale.set(1,1.15,1.08);
    const tip=add(new T3.ConeGeometry(0.17,0.34,8),hm,0,0.78,0.02); tip.rotation.x=0.55; tip.position.z=0.08;
    for(const sg of [-1,1]){ const lp=add(new T3.BoxGeometry(0.07,0.36,0.2),hm,sg*0.27,0.12,0.02); lp.rotation.z=sg*0.12; }
    const chin=add(new T3.TorusGeometry(0.22,0.05,4,10,Math.PI),hm,0,0.02,0.05); chin.rotation.set(Math.PI/2+0.25,0,Math.PI); chin.scale.set(1.15,1,0.9);
    const back=add(new T3.BoxGeometry(0.4,0.3,0.06),hm,0,0.18,-0.27); back.rotation.x=0.15; }
  else if(cfg.hat==='kidaris'){ add(new T3.CylinderGeometry(0.27,0.29,0.55,12),hm,0,0.68,0); const gm=new T3.MeshStandardMaterial({color:'#e0b04a',metalness:0.85,roughness:0.28});
    for(let i=0;i<12;i++){ const a=i/12*TAU, c=add(new T3.BoxGeometry(0.1,0.12,0.04),gm,Math.sin(a)*0.27,0.99,Math.cos(a)*0.27); c.rotation.y=a; } add(new T3.TorusGeometry(0.29,0.025,4,16),gm,0,0.45,0).rotation.x=Math.PI/2; }
  if(cfg.beard){ const bd=add(new T3.SphereGeometry(0.1,8,6),matU(cfg.beard),0,-0.07,0.2); bd.scale.set(1.15,0.75,0.6); }
  const goldM=new T3.MeshStandardMaterial({color:'#e0b04a',metalness:0.8,roughness:0.28,emissive:new T3.Color('#2a1a00')});
  if(cfg.torque||((cfg.belt==='#c9a227'||cfg.belt==='#e0b04a'||cfg.belt==='#d9a441')&&cfg.hat!=='tiara')){ const tq=new T3.Mesh(new T3.TorusGeometry(0.17,0.035,6,16),goldM); tq.rotation.x=Math.PI/2; tq.position.set(0,-0.02,0.02); headH.add(tq); for(const sg of [-1,1]){ const k=new T3.Mesh(new T3.SphereGeometry(0.045,6,4),goldM); k.position.set(sg*0.07,-0.02,0.18); headH.add(k); } }
  let skirt=null, sheathG=null;
  if(cfg.hat==='hood'&&!cfg.noDress){ const sc=new T3.Color(cfg.tunic).multiplyScalar(0.85), cm=new T3.MeshStandardMaterial({color:sc,roughness:0.95,flatShading:true}), hm=new T3.MeshStandardMaterial({color:new T3.Color(cfg.tunic).multiplyScalar(0.5),roughness:1});
    // no skirt or tails: plain tunic with belt reads best on this model
    if(!cfg.noAkinak){ const ak=new T3.Group(); const sb=new T3.Mesh(new T3.BoxGeometry(0.08,0.36,0.035),matU('#4a2a18')); sb.position.y=-0.16; ak.add(sb); const tip=new T3.Mesh(new T3.SphereGeometry(0.06,6,4),goldM); tip.scale.set(1.3,0.6,0.7); tip.position.y=-0.34; ak.add(tip);
      const hilt=new T3.Mesh(new T3.CylinderGeometry(0.022,0.022,0.13,6),matU('#2a1d14')); hilt.position.y=0.08; ak.add(hilt); const pm=new T3.Mesh(new T3.BoxGeometry(0.13,0.03,0.04),goldM); pm.position.y=0.15; ak.add(pm); const gd=new T3.Mesh(new T3.BoxGeometry(0.12,0.04,0.05),goldM); gd.position.y=0.02; ak.add(gd);
      ak.position.set(-0.32,-0.08,0.06); ak.rotation.set(0.15,0,0.35); hipsH.add(ak); ak.userData.hilt=[hilt,pm,gd]; sheathG=ak; } }
  const h={skirt,sheath:sheathG,root,body,headD:hold.headD,upper:hold.upper,armL:hold.armL,armR:hold.armR,legL:hold.legL,legR:hold.legR,kneeL:hold.kneeL,kneeR:hold.kneeR,elbowL:hold.elbowL,elbowR:hold.elbowR,
    handL,handR,headH,hipsH,footL,footR,armMount:handL,ikB:{L:[B('UpperArm.L'),B('LowerArm.L'),B('Fist.L')].every(Boolean)?[B('UpperArm.L'),B('LowerArm.L'),B('Fist.L')]:null,R:[B('UpperArm.R'),B('LowerArm.R'),B('Fist.R')].every(Boolean)?[B('UpperArm.R'),B('LowerArm.R'),B('Fist.R')]:null},mats,flashC:new T3.Color(),skel:true,anim:'Idle',ts:1};
  const seatBones=['Hips','UpperLeg.L','UpperLeg.R','LowerLeg.L','LowerLeg.R','Foot.L','Foot.R'].map(n=>B(n)).filter(Boolean).map(b=>({b,q:b.quaternion.clone(),p:b.position.clone()}));
  h.sync=function(dt){
    // the mixer writes a bone only when its value changes: put back its last output, or a frozen clip would leave the bones in the bind pose
    for(const d of drive) d.b.quaternion.copy(d.last||d.bind);
    play(h.anim,h.fade,h.restart); h.restart=false;
    { const A=play.acts&&play.acts[h.anim]; if(A){ if(h.clipTime!=null){ if(A.timeScale!==0) A.setEffectiveTimeScale(0); A.time=Math.max(0,Math.min(h.clipTime,A.getClip().duration-0.001)); } else if(h.anim==='Walk'||h.anim==='Run'){ const d=h.walkDir||1; if(A.timeScale!==d) A.setEffectiveTimeScale(d); } else if(A.timeScale!==1) A.setEffectiveTimeScale(1); } }
    mixer.update(dt*(h.ts||1)); for(const d of drive) (d.last||(d.last=new T3.Quaternion())).copy(d.b.quaternion);
    if(h.riding) for(const r of seatBones){ r.b.quaternion.copy(r.q); r.b.position.copy(r.p); }
    for(const d of drive){ const r=d.h.rotation; if(r.x||r.y||r.z){ _e.set(r.x,r.y,r.z); _q.setFromEuler(_e); _q2.copy(d.WiInv).multiply(_q).multiply(d.Wi); d.b.quaternion.multiply(_q2); } }
    for(const d of drive){ const q=d.b.quaternion; if(!(isFinite(q.x)&&isFinite(q.y)&&isFinite(q.z)&&isFinite(q.w))) q.copy(d.bind); }
  };
  return h;
}
function makeHorseSK(coat,mane,cloth){
  const mats=[];
  const root=new T3.Group(), rig=new T3.Group(), body=new T3.Group();
  root.add(rig); rig.position.z=-0.8; rig.add(body); body.position.z=0.8;
  const model=T3.SkeletonUtils.clone(SK.horse); model.scale.setScalar(H_SCALE); body.add(model);
  const c=new T3.Color(coat);
  recolor(model,mats,{Main:c,Main_Dark:c.clone().multiplyScalar(0.62),Main_Light:c.clone().multiplyScalar(1.35),Hair:mane,Muzzle:c.clone().multiplyScalar(0.35)});
  model.updateMatrixWorld(true);
  const torso=findBone(model,'Torso2')||findBone(model,'Torso');
  const saddle=new T3.Group(); body.add(saddle);
  let restY=0; if(torso){ torso.getWorldPosition(_wp); restY=_wp.y; }
  if(false&&cloth){ const cm=matU(cloth); mats.push(cm); const cl=new T3.Mesh(new T3.BoxGeometry(0.86,0.07,0.95),cm); cl.position.set(0,3.42*H_SCALE+0.02,0.02); cl.castShadow=true; saddle.add(cl);
    const fr=new T3.Mesh(new T3.BoxGeometry(0.9,0.04,0.12),matU('#e0b04a')); fr.position.set(0,3.42*H_SCALE+0.03,0.5); saddle.add(fr); }
  const mixer=new T3.AnimationMixer(model), play=makePlayer(mixer,SK.horseClips);
  play('Idle',0);
  const dummy=new T3.Object3D();
  return {root,rig,body,saddle,model,torso,restY,mixer,play,mats,flashC:new T3.Color(),phase:rand(0,6),skel:true,dead:false,cur:'Idle',
    neck:dummy,head:dummy,tail:dummy,legs:[],knees:[]};
}
function makeHumanoid(cfg){ return cfg.hero&&HERO?makeHero():PEOPLE&&HERO_GRIP.R?makePerson(cfg):SKEL?makeHumanoidSK(cfg):makeHumanoidProc(cfg); }
function makeHorse(coat,mane,cloth){ return SKEL?makeHorseSK(coat,mane,cloth):makeHorseProc(coat,mane,cloth); }
function animHorse(Hs,dt,speed,grazing){
  if(!Hs.skel) return animHorseProc(Hs,dt,speed,grazing);
  if(Hs.actT>0) Hs.actT-=dt;
  const want=Hs.dead?'Death':Hs.jumping?'Gallop_Jump':Hs.actT>0?Hs.actAnim:speed<0.3?(grazing?'Eating':(Hs.idleAnim||'Idle')):speed<7?'Walk':'Gallop';
  Hs.play(want);
  const ts=want==='Walk'?clamp(speed/2.6,0.5,2.2):want==='Gallop'?clamp(speed/13,0.65,1.5):want==='Gallop_Jump'?1.5:1;
  Hs.mixer.update(dt*ts);
  if(Hs.torso){ Hs.torso.getWorldPosition(_wp); Hs.body.worldToLocal(_wp); Hs.saddle.position.y=(_wp.y-Hs.restY)*0.9; }
}
function seatRider(h,Hs){
  if(!Hs.skel){ seatRiderProc(h,Hs); return; }
  Hs.saddle.add(h.root); h.root.position.set(0,h.seatY!=null?h.seatY:SEAT_Y,-0.02); h.root.rotation.set(0,0,0); h.legL.rotation.z=0.5; h.legR.rotation.z=-0.5; h.riding=true; if(h.skirt) h.skirt.scale.set(1.1,0.55,1.3);
}
function horseDie(Hs,on){ if(Hs.skel){ Hs.dead=on; return true; } return false; }
function wagon(x,z,rot,cover,persian){
  const g=new T3.Group(); const wood=mat('#6b4a2a'), felt=mat(cover);
  const base=new T3.Mesh(new T3.BoxGeometry(1.8,0.25,3.2),wood); base.position.y=0.85; g.add(base);
  const top=new T3.Mesh(new T3.CylinderGeometry(1.0,1.0,3.0,8,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateY(Math.PI/2),felt); top.position.y=0.98; top.scale.set(0.9,persian?1.0:1.25,1); g.add(top);
  const wg=new T3.CylinderGeometry(0.5,0.5,0.12,10).rotateZ(Math.PI/2);
  [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(q=>{const w=new T3.Mesh(wg,mat('#3e2c1c')); w.position.set(q[0]*0.98,0.5,q[1]*1.0); g.add(w);});
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  g.position.set(x,groundH(x,z),z); g.rotation.y=rot; g.userData.landmark=true; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g);
  obstacles.push({x,z,r:1.9}); return g;
}
function tent(x,z,c1,c2){
  const g=new T3.Group();
  const b=new T3.Mesh(new T3.CylinderGeometry(2.4,2.4,1.8,4).rotateY(Math.PI/4),mat(c1)); b.position.y=0.9; g.add(b);
  const r=new T3.Mesh(new T3.ConeGeometry(2.6,1.8,4).rotateY(Math.PI/4),mat(c2)); r.position.y=2.7; g.add(r);
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  g.position.set(x,groundH(x,z),z); g.userData.landmark=true; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:2.6}); return g;
}
const COW_SK=(function(){ if(!MODELS||!MODELS.cow||!T3.SkeletonUtils) return null; const clips={}; (MODELS.cow.animations||[]).forEach(c=>{ clips[c.name.split('|').pop()]=c; });
  const sc=MODELS.cow.scene; sc.updateMatrixWorld(true); const b=new T3.Box3(), wp=new V(); sc.traverse(o=>{ if(o.isBone){ o.getWorldPosition(wp); b.expandByPoint(wp); } }); const sz=new V(); b.getSize(sz); const m=Math.max(sz.x,sz.y,sz.z); return {scene:sc,clips,k:m>1e-6?2.3/m:1}; })();
const COWS=[];
function updateCows(dt){ for(const c of COWS){ if(Math.hypot(c.g.position.x-camera.position.x,c.g.position.z-camera.position.z)>170) continue; const mv=G.clock-(c.moved||-9)<0.25; c.play(mv?'Run':(c.walk?'Walk':'Idle')); c.mixer.update(dt*(mv?1.2:1)); } }
function cow(x,z,col){
  if(COW_SK){ const g=new T3.Group(), model=T3.SkeletonUtils.clone(COW_SK.scene); model.scale.multiplyScalar(COW_SK.k*rand(0.92,1.06)); g.add(model);
    const c=new T3.Color(col), mats=[]; recolor(model,mats,{White:c.getHex()===new T3.Color('#e0d6c0').getHex()?'#efe8dc':'#f0ebe2',Black:c,Pink:'#d8a090'});
    const mixer=new T3.AnimationMixer(model), play=makePlayer(mixer,COW_SK.clips); play('Idle',0); mixer.update(rand(0,3));
    g.position.set(x,groundH(x,z),z); scene.add(g); const o={g,legs:[],phase:rand(0,6),mixer,play}; COWS.push(o); return o; }
  const g=new T3.Group(); const m=mat(col);
  const b=new T3.Mesh(new T3.BoxGeometry(0.8,0.75,1.6),m); b.position.y=0.95; g.add(b);
  const h=new T3.Mesh(new T3.BoxGeometry(0.4,0.4,0.55),m); h.position.set(0,1.15,0.95); g.add(h);
  const horn=new T3.Mesh(new T3.BoxGeometry(0.7,0.06,0.06),mat('#e8dcc0')); horn.position.set(0,1.38,0.85); g.add(horn);
  const legs=[];
  [[-0.28,0.6],[0.28,0.6],[-0.28,-0.6],[0.28,-0.6]].forEach(q=>{const l=new T3.Group(); l.position.set(q[0],0.6,q[1]); const lm=new T3.Mesh(new T3.CylinderGeometry(0.08,0.07,0.6,5).translate(0,-0.3,0),m); l.add(lm); g.add(l); legs.push(l);});
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  g.position.set(x,groundH(x,z),z); scene.add(g); return {g,legs,phase:rand(0,6)};
}
/* ground decals: opaque-list additive, no depth test, drawn right after the ground */
function decalMat(color,op){return new T3.MeshBasicMaterial({color,transparent:false,opacity:op,blending:T3.AdditiveBlending,depthTest:false,depthWrite:false,side:T3.DoubleSide});}
const ringGeo=new T3.RingGeometry(0.86,1,40).rotateX(-Math.PI/2);
function makeRing(color,op){const m=new T3.Mesh(ringGeo,decalMat(color,op)); m.renderOrder=-4; m.visible=false; scene.add(m); return m;}
const aimLine=new T3.Mesh(new T3.PlaneGeometry(0.25,1).rotateX(-Math.PI/2).translate(0,0,0.5),decalMat('#f2c65c',0.5)); aimLine.renderOrder=-4; aimLine.visible=false; scene.add(aimLine);
const beamTex=canvasTex(4,64,(x,w,h)=>{ const g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(0.75,'rgba(255,255,255,.55)'); g.addColorStop(1,'rgba(255,255,255,1)'); x.fillStyle=g; x.fillRect(0,0,w,h); });
const beam=new T3.Mesh(new T3.CylinderGeometry(0.28,0.28,60,8,1,true),new T3.MeshBasicMaterial({color:'#ffd77a',map:beamTex,transparent:true,opacity:0.2,blending:T3.AdditiveBlending,depthWrite:false,side:T3.DoubleSide,fog:false}));
beam.visible=false; scene.add(beam);

/* ================= Argis: his own model (models/hero.glb, made by tools/hero/build.mjs) =================
   Body and movement: Quaternius, Universal Base Characters + Universal Animation Library (CC0).
   Same handles as makeHumanoidSK (arms, legs, holders, clip names), so poses, riding, IK and weapons work unchanged. */
const HERO=SKEL&&MODELS.hero&&MODELS.hero.scene?MODELS.hero:null, HERO_K=1.1, HERO_HIT=0.42;
const HERO_SEAT=SEAT_Y+0.99*C_SCALE-0.975*HERO_K+0.03;
// ground speed of each gait at time scale 1, metres per second
const HERO_GAIT=[['Stroll',0.92*HERO_K,1.7],['Walk',3.4*HERO_K,4.7],['Run',5.86*HERO_K,8],['Sprint',9.1*HERO_K,99]];
const HERO_GRIP={R:null,L:null};   // how the fists hold things, measured on Argis's fingers and used for everybody
function makeHero(){ return rigBody(T3.SkeletonUtils.clone(HERO.scene),HERO_K,null); }
// one builder for Argis and for all the others; o = the look of an ordinary person (null for Argis)
function rigBody(model,K,o){ const me=!o;
  const mats=[], root=new T3.Group(), body=new T3.Group(); root.add(body);
  model.scale.setScalar(K); body.add(model);
  model.traverse(o=>{ if(!o.isMesh) return; o.material=o.material.clone(); mats.push(o.material); o.castShadow=!/eyes/.test(o.name); o.receiveShadow=false; o.frustumCulled=!me; });
  { let sk=null; model.traverse(o=>{ if(!o.isSkinnedMesh) return; if(!sk) sk=o.skeleton; else if(o.skeleton!==sk) o.bind(sk,o.bindMatrix); }); }   // one skeleton for the whole outfit: its bones are computed once a frame
  const B=n=>findBone(model,n), clips=me?clipsOf(HERO):peopleClips(), hold={}, drive=[];
  const rest=new Map(); model.traverse(o=>{ if(o.isBone) rest.set(o,o.quaternion.clone()); });
  const LIMB=[['upper','Torso'],['armL','UpperArm.L'],['armR','UpperArm.R'],['legL','UpperLeg.L'],['legR','UpperLeg.R'],['kneeL','LowerLeg.L'],['kneeR','LowerLeg.R'],['headD','Head'],['elbowL','LowerArm.L'],['elbowR','LowerArm.R']];
  model.updateMatrixWorld(true); const Wrest=LIMB.map(q=>B(q[1]).getWorldQuaternion(new T3.Quaternion()));   // legs hang straight here: the base of the riding seat
  const seatBones=['Hips','UpperLeg.L','UpperLeg.R','LowerLeg.L','LowerLeg.R','Foot.L','Foot.R'].map(B).map(b=>({b,q:b.quaternion.clone(),p:b.position.clone()}));
  const mixer=new T3.AnimationMixer(model), play=makePlayer(mixer,clips); play('Idle',0); mixer.update(0); model.updateMatrixWorld(true);
  LIMB.forEach((q,i)=>{ const b=B(q[1]), Wi=b.getWorldQuaternion(new T3.Quaternion()), leg=/leg|knee/.test(q[0]); hold[q[0]]=new T3.Object3D();
    drive.push({b,h:hold[q[0]],Wi,WiInv:Wi.clone().invert(),Wr:leg?Wrest[i]:null,WrInv:leg?Wrest[i].clone().invert():null,bind:rest.get(b),last:b.quaternion.clone()}); });
  const wp=n=>B(n).getWorldPosition(new V());
  const handL=holderOn(model,B('Fist.L'),body), handR=holderOn(model,B('Fist.R'),body), headH=holderOn(model,B('Head'),body), hipsH=holderOn(model,B('Hips'),body), footL=holderOn(model,B('Foot.L'),body), footR=holderOn(model,B('Foot.R'),body);
  // the weapon sits in the closed palm and leaves the fist on the thumb side: holder -y is the blade
  if(!me){ handR.quaternion.copy(HERO_GRIP.R.q); handR.position.copy(HERO_GRIP.R.p); handL.position.copy(HERO_GRIP.L.p); } else {
  { const D=wp('index_01_r').sub(wp('pinky_01_r')).normalize(), W=wp('Fist.R'), F=wp('middle_01_r').sub(W), c=W.clone().addScaledVector(F,0.72); F.normalize(); const X=F.addScaledVector(D,-F.dot(D)).normalize(), Y=D.clone().negate(), Z=new V().crossVectors(X,Y);
    const q=new T3.Quaternion().setFromRotationMatrix(new T3.Matrix4().makeBasis(X,Y,Z)), b=B('Fist.R'); handR.quaternion.copy(b.getWorldQuaternion(new T3.Quaternion()).invert().multiply(q)); handR.position.copy(b.worldToLocal(c)); }
  { const b=B('Fist.L'), c=wp('Fist.L').lerp(wp('middle_01_l'),0.72); handL.position.copy(b.worldToLocal(c)); }
  HERO_GRIP.R={q:handR.quaternion.clone(),p:handR.position.clone()}; HERO_GRIP.L={p:handL.position.clone()}; }
  const tri=s=>[B('UpperArm.'+s),B('LowerArm.'+s),B('Fist.'+s)];
  const h={hero:me,real:true,seatY:SEAT_Y+0.99*C_SCALE-0.975*K+0.03,skirt:null,sheath:null,root,body,headD:hold.headD,upper:hold.upper,armL:hold.armL,armR:hold.armR,legL:hold.legL,legR:hold.legR,kneeL:hold.kneeL,kneeR:hold.kneeR,elbowL:hold.elbowL,elbowR:hold.elbowR,
    handL,handR,headH,hipsH,footL,footR,armMount:handL,ikB:{L:tri('L'),R:tri('R')},mats,flashC:new T3.Color(),skel:true,anim:'Idle',ts:1,_face:true,_gold:true,_gear:true};
  let gv=0, gx=0, gz=0, first=true; const headB=B('Head');
  // an ordinary person's speed is read from how far the body has moved, so the feet do not slide
  const goV=dt=>{ if(me) return P.speed||0; const p=root.position, d=Math.hypot(p.x-gx,p.z-gz); gx=p.x; gz=p.z; if(first||d>2){ first=false; return gv; } if(dt>0.001) gv=lerp(gv,Math.min(9,d/dt/(root.scale.x||1)),Math.min(1,dt*8)); return gv; };
  // the clip the game asks for -> the one this body plays and where in it
  const pick=dt=>{ const n=h.anim, C=h.clip, v0=goV(dt), dir=me?P.sDir:h.sDir;
    if(n==='Walk'||n==='Run'){ const v=v0; if(v<0.3) return {n:me?n:'Idle',ts:h.ts*(h.walkDir||1)}; const g=HERO_GAIT.find(q=>v<q[2]); return {n:g[0],ts:clamp(v/g[1]*HERO_K/K,0.55,1.5)*(h.walkDir||1)}; }
    const od=SK.charClips[n]?SK.charClips[n].duration:1;
    if(C&&(me?C.hs:/^Dagger/.test(n)&&dir)&&C.name===n&&clips['S_'+dir]){ const hf=HITF[n]||0.45, f=clamp((h.clipTime!=null?h.clipTime:me?0:C.t*C.ts)/od,0,1); return {n:'S_'+dir,f:f<hf?f/hf*HERO_HIT:HERO_HIT+(f-hf)/(1-hf)*(1-HERO_HIT)}; }
    if(!clips[n]) return {n:'Idle',ts:1}; const nd=clips[n].duration;
    return h.clipTime!=null?{n,f:h.clipTime/od}:{n,ts:h.clip?h.ts*nd/od:h.ts}; };
  h.sync=function(dt){
    for(const d of drive) d.b.quaternion.copy(d.last);
    const w=pick(dt), staged=w.n.startsWith('S_'); play(w.n,h.fade,h.restart); h.restart=false; const A=play.acts[w.n];
    if(w.f!=null){ A.setEffectiveTimeScale(0); A.time=clamp(w.f,0,0.9995)*A.getClip().duration; mixer.update(dt); } else { A.setEffectiveTimeScale(w.ts||1); mixer.update(dt); }
    for(const d of drive) d.last.copy(d.b.quaternion);
    if(h.riding) for(const r of seatBones){ r.b.quaternion.copy(r.q); r.b.position.copy(r.p); }
    for(const d of drive){ if(staged&&d.h===hold.upper) continue; const r=d.h.rotation; if(r.x||r.y||r.z){ const ride=h.riding&&d.Wr; _e.set(r.x,r.y,r.z); _q.setFromEuler(_e); _q2.copy(ride?d.WrInv:d.WiInv).multiply(_q).multiply(ride?d.Wr:d.Wi); d.b.quaternion.multiply(_q2); } }
    for(const d of drive){ const q=d.b.quaternion; if(!(isFinite(q.x)&&isFinite(q.y)&&isFinite(q.z)&&isFinite(q.w))) q.copy(d.bind); }
    if(me){ if(FEAT.heroArms) FEAT.heroArms(h,dt); } else { model.position.y=Math.min(0,h.body.position.y)*(0.975*K/0.71-1); headB.scale.setScalar(root.scale.x<0.8?1.24:1); if(handR.children.length) holdShaft(h); }   // the older poses were made for shorter legs: sit lower; a child's head is larger
  };
  return h;
}
/* ================= Everyone else: models/people.glb, made by tools/hero/people.mjs =================
   Pieces of body, dress, caps and hair on two small skeletons. For each look they are joined into one mesh with the colours in the
   vertices, so a person costs two draw calls instead of a dozen. Movements are Argis's own (models/hero.glb). */
const PEOPLE=HERO&&MODELS.people&&MODELS.people.scene&&T3.SkeletonUtils?(()=>{ const P1={m:{},f:{},root:{}}; MODELS.people.scene.updateMatrixWorld(true);
  MODELS.people.scene.traverse(o=>{ if(/^(Man|Woman)$/.test(o.name)) P1.root[o.name==='Man'?'m':'f']=o; if(o.isSkinnedMesh){ P1[o.name[0]][o.name.slice(2)]=o; P1[o.material.name]=o.material; } });
  if(P1.root.f) P1.root.f.traverse(o=>{ if(o.isBone) o.name=o.name.replace(/_\d+$/,''); });   // the loader numbers the second skeleton's bones; the clips look for the plain names
  for(const k of ['cloth','atlas']){ const t=P1[k]&&P1[k].map; if(t){ t.wrapS=t.wrapT=T3.RepeatWrapping; t.anisotropy=2; } } return P1.root.m&&P1.root.f&&P1.cloth&&P1.atlas?P1:null; })():null;
const PERSON_K=1.05, WOMAN_K=1.02, PERSON_CACHE=new Map();
let _pclips=null;
function peopleClips(){ if(_pclips) return _pclips; _pclips={}; const have=new Set(); PEOPLE.root.m.traverse(o=>have.add(nmz(o.name)));
  const all=clipsOf(HERO); for(const n in all){ const c=all[n]; _pclips[n]=new T3.AnimationClip(c.name,c.duration,c.tracks.filter(t=>have.has(nmz(t.name.slice(0,t.name.lastIndexOf('.')))))); } return _pclips; }
const WOMAN_RE=/Жінка|мати|Мати|Баба|Стара |Дівчинка|Учениця|Танцівниц|Дружина|Віщунка|Доярка|Аміта/;
// which pieces and in what colours
function personParts(c){ const f=c.sex==='f'||(c.sex!=='m'&&WOMAN_RE.test(c.who||'')), C=x=>new T3.Color(x), tun=C(c.tunic), L=[], put=(n,col)=>L.push([n,col||C('#ffffff')]);
  { const g=tun.r*0.3+tun.g*0.59+tun.b*0.11; tun.lerp(new T3.Color(g*1.15,g,g*0.8),0.28); }   // plant dyes, not paint
  const base=C('#d9a27a'), sk=C(c.skin||'#d9a27a'); sk.setRGB(Math.min(1,sk.r/base.r*0.92),Math.min(1,sk.g/base.g*0.84),Math.min(1,sk.b/base.b*0.78)); const hair=C(typeof c.beard==='string'?c.beard:c.hair||['#3a2414','#5a3a22','#241a14','#7a5230'][(c.tunic.charCodeAt(2)+c.tunic.charCodeAt(4))%4]);
  const pers=c.hat==='tiara'||c.hat==='kidaris', long=pers&&!f, rich=/c9a227|e0b04a|d9a441/i.test(c.belt||'');
  put('skin',sk); put('eyes'); put('brows',hair.clone().multiplyScalar(0.8)); put(long?'caftan_long':'caftan',tun); put('trousers',C(c.pants)); put('leather',C(c.boots||'#6b442a')); put(long?'trim_long':'trim',c.plain?tun.clone().multiplyScalar(0.7):null); if(rich) put('gold',C('#e8b84a'));
  const cap=C(c.hatC||'#8a6238');
  if(f){ if(c.hat==='hood'){ put('felt_hood',cap); put('captrim_hood'); } else if(c.kid||(c.tunic.charCodeAt(3)%3===0)) put(c.kid?'buns':'hair',hair); else { put('felt',cap); put('captrim'); } }
  else { if(c.hat==='hood'){ put('felt',cap); put('captrim'); } else if(c.hat==='tiara'){ put('felt_tiara',cap); put('captrim_tiara'); } else if(c.hat==='kidaris'){ put('felt_kidaris',cap); put('captrim_kidaris'); } else put(c.kid?'buzz':'hair',hair); if(c.beard&&!c.kid) put('beard',hair); }
  return {f,L}; }
function personGeo(cfg,far){ const {f,L}=personParts(cfg), key=(far?'far ':'')+(f?'f':'m')+L.map(q=>q[0]+q[1].getHexString()).join('|'); let r=PERSON_CACHE.get(key); if(r) return r;
  const src=PEOPLE[f?'f':'m'], use=L.filter(q=>src[q[0]+(far?'__lo':'')]).map(q=>[src[q[0]+(far?'__lo':'')],q[1]]).sort((a,b)=>(a[0].material===PEOPLE.cloth?0:1)-(b[0].material===PEOPLE.cloth?0:1)); let nv=0,ni=0,cut=0; for(const [o] of use){ const g=o.geometry; nv+=g.attributes.position.count; ni+=g.index.count; if(o.material===PEOPLE.cloth) cut=ni; }
  const A={position:new Float32Array(nv*3),normal:new Int8Array(nv*4),uv:new Float32Array(nv*2),color:new Uint8Array(nv*4),skinIndex:new Uint8Array(nv*4),skinWeight:new Uint8Array(nv*4)}, idx=new Uint16Array(ni); let v=0,i=0;
  for(const [o,c] of use){ const g=o.geometry, a=g.attributes, n=a.position.count; for(let k=0;k<n;k++){ const w=v+k; A.position[w*3]=a.position.getX(k); A.position[w*3+1]=a.position.getY(k); A.position[w*3+2]=a.position.getZ(k); A.normal[w*4]=a.normal.getX(k)*127; A.normal[w*4+1]=a.normal.getY(k)*127; A.normal[w*4+2]=a.normal.getZ(k)*127; A.uv[w*2]=a.uv.getX(k); A.uv[w*2+1]=a.uv.getY(k);
      const s=a.color?a.color.getX(k):1; A.color[w*4]=c.r*s*255; A.color[w*4+1]=c.g*s*255; A.color[w*4+2]=c.b*s*255; A.color[w*4+3]=255; for(let q=0;q<4;q++){ A.skinIndex[w*4+q]=a.skinIndex.getComponent(k,q); A.skinWeight[w*4+q]=Math.round(a.skinWeight.getComponent(k,q)*255); } }
    for(let k=0;k<g.index.count;k++) idx[i++]=g.index.getX(k)+v; v+=n; }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.BufferAttribute(A.position,3)); g.setAttribute('normal',new T3.BufferAttribute(A.normal,4,true)); g.setAttribute('uv',new T3.BufferAttribute(A.uv,2)); g.setAttribute('color',new T3.BufferAttribute(A.color,4,true)); g.setAttribute('skinIndex',new T3.BufferAttribute(A.skinIndex,4)); g.setAttribute('skinWeight',new T3.BufferAttribute(A.skinWeight,4,true)); g.setIndex(new T3.BufferAttribute(idx,1));
  g.addGroup(0,cut,0); g.addGroup(cut,ni-cut,1); g.boundingSphere=new T3.Sphere(new V(0,0.95,0),1.7); r={g,f}; PERSON_CACHE.set(key,r); return r; }
// a spear or a staff stands upright beside a person at ease and lies along the fist in a fight
const _sq=new T3.Quaternion(), _sz=new T3.Quaternion().setFromAxisAngle(new V(1,0,0),-Math.PI/2), _sg=new T3.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2);
function holdShaft(h){ for(const s of h.handR.children){ const ax=s.userData.shaft; if(!ax) continue; const fight=h.stance||h.clip||h.anim==='Death'||(h.armR.rotation.x<-0.9);
    if(fight){ s.quaternion.slerp(ax==='z'?_sg:_sq.identity(),0.25); s.position.set(0,0.1,0); }
    else { h.handR.updateWorldMatrix(true,false); h.handR.getWorldQuaternion(_sq).invert(); h.root.getWorldQuaternion(_q2); _sq.multiply(_q2); if(ax==='z') _sq.multiply(_sz); s.quaternion.slerp(_sq,0.35); s.position.set(0,0,0); } } }
const PERSON_PROTO={};
function personProto(f){ const k=f?'f':'m'; if(PERSON_PROTO[k]) return PERSON_PROTO[k]; const src=PEOPLE.root[k], any=PEOPLE[k].caftan, keep=new T3.Group(), c=T3.SkeletonUtils.clone(src); let sk=null; for(const o of c.children.slice()){ if(o.isSkinnedMesh){ if(o.name===any.name) sk=o; else c.remove(o); } } c.position.set(0,0,0); keep.add(c); sk.name='person'; sk.boundingSphere=new T3.Sphere(new V(0,0.95,0),1.7); return PERSON_PROTO[k]=keep; }
function makePerson(cfg){ const {g,f}=personGeo(cfg), model=T3.SkeletonUtils.clone(personProto(f)); let m=null; model.traverse(o=>{ if(o.isSkinnedMesh) m=o; }); m.geometry=g; m.boundingSphere=new T3.Sphere(new V(0,0.95,0),1.7);
  const mt=[PEOPLE.cloth,PEOPLE.atlas].map(q=>{ const c=q.clone(); c.vertexColors=true; c.side=T3.DoubleSide; return c; }); m.material=mt[0]; const h=rigBody(model,f?WOMAN_K:PERSON_K,cfg); m.material=mt; h.mats.length=0; h.mats.push(...mt); h.woman=f; h.mesh=m; h.cfg=cfg; h.far=false; CROWD.push(h); return h; }
// people beyond a few steps from the camera are drawn with a quarter of the triangles
const CROWD=[], _cw=new V(); let crowdI=0;
function crowdLod(){ const n=Math.min(CROWD.length,30); for(let k=0;k<n;k++){ if(crowdI>=CROWD.length) crowdI=0; const h=CROWD[crowdI]; if(!h.root.parent){ h.gone=(h.gone||0)+1; if(h.gone>200){ CROWD[crowdI]=CROWD[CROWD.length-1]; CROWD.pop(); } else crowdI++; continue; } h.gone=0; crowdI++;
    _cw.setFromMatrixPosition(h.root.matrixWorld); const d=_cw.distanceTo(camera.position)/((h.root.scale.x||1)*(QUAL.level>=2?0.7:1)), far=d>(h.far?12:14); if(far!==h.far){ h.far=far; h.mesh.geometry=personGeo(h.cfg,far).g; } } }
/* ================= Audio ================= */
let AC=null, master=null, noiseBuf=null, muted=false, wind=null, MSENS=1, MUSVOL=1, SFXVOL=1;
function ac(){ if(AC) return AC; try{ AC=new (window.AudioContext||window.webkitAudioContext)(); master=AC.createGain(); master.gain.value=0.7*SFXVOL; master.connect(AC.destination);
  noiseBuf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate); const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; loadSample('land','sfx/land.wav'); }catch(err){AC=null;} return AC; }
/* recorded one-shots from sfx/; until a file has decoded (or if it fails) callers fall back to their synthesized sound */
const SAMPLES={};
function loadSample(name,url){ fetch(url).then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(b=>AC.decodeAudioData(b)).then(buf=>{ SAMPLES[name]=buf; }).catch(err=>console.warn('sfx',name,err)); }
function playSample(name,vol,rate){ if(!AC||muted||!SAMPLES[name]) return false; const s=AC.createBufferSource(), g=AC.createGain(); s.buffer=SAMPLES[name]; s.playbackRate.value=rate||1; g.gain.value=vol; s.connect(g); g.connect(master); s.start(); return true; }
function tone(type,f0,f1,dur,vol,delay){ if(!AC||muted) return; const t=AC.currentTime+(delay||0); const o=AC.createOscillator(), g=AC.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+0.01); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+0.05); }
function noise(dur,f0,f1,q,vol){ if(!AC||muted) return; const t=AC.currentTime; const s=AC.createBufferSource(); s.buffer=noiseBuf; const f=AC.createBiquadFilter(); f.type='bandpass'; f.Q.value=q; f.frequency.setValueAtTime(f0,t); f.frequency.exponentialRampToValueAtTime(f1,t+dur); const g=AC.createGain(); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); s.connect(f); f.connect(g); g.connect(master); s.start(t,Math.random()); s.stop(t+dur+0.05); }
const sfx={
  swing:()=>noise(0.16,900,2600,1.4,0.35), hit:()=>{tone('sine',150,50,0.16,0.5); noise(0.07,3200,1200,0.9,0.28);},
  bow:k=>{tone('triangle',300+k*120,140,0.2,0.3); noise(0.1,2000,4000,2,0.12);}, draw:()=>noise(0.35,400,900,3,0.08),
  block:()=>{tone('square',900,600,0.08,0.08); noise(0.05,4000,2500,2,0.15);},
  hurt:()=>{tone('sawtooth',190,80,0.28,0.2); noise(0.12,600,300,1,0.3);},
  neigh:()=>{tone('sawtooth',720,420,0.55,0.07); tone('sawtooth',760,380,0.5,0.05,0.05);},
  will:()=>{[392,494,587].forEach((f,i)=>tone('sine',f,f,0.9,0.09,i*0.08));},
  kill:()=>tone('sine',100,40,0.35,0.35), fire:()=>noise(0.6,300,1500,0.6,0.3),
  horn:()=>{tone('sawtooth',110,98,1.4,0.1); tone('sawtooth',165,147,1.4,0.05);},
  hoof:v=>noise(0.05,260,120,1.2,0.07*v), dig:()=>noise(0.12,500,300,1,0.15)
};
function startWind(){ if(!AC||wind) return; const s=AC.createBufferSource(); s.buffer=noiseBuf; s.loop=true; const f=AC.createBiquadFilter(); f.type='lowpass'; f.frequency.value=420; const g=AC.createGain(); g.gain.value=0.06; const lfo=AC.createOscillator(), lg=AC.createGain(); lfo.frequency.value=0.13; lg.gain.value=0.035; lfo.connect(lg); lg.connect(g.gain); s.connect(f); f.connect(g); g.connect(master); s.start(); lfo.start(); wind=s; }

/* ================= UI ================= */
const ui={hp:$('#hpFill'),st:$('#stFill'),fr:$('#frFill'),frBar:$('#frBar'),ammo:$('#ammo'),objMain:$('#objMain'),objDist:$('#objDist'),objOpt:$('#objOpt'),willArc:$('#willArc'),willNum:$('#willNum'),willTier:$('#willTier'),willBox:$('#willBox'),army:$('#army'),
  rFood:$('#rFood'),rWater:$('#rWater'),rHorses:$('#rHorses'),rMorale:$('#rMorale'),toasts:$('#toasts'),prompt:$('#prompt'),promptText:$('#promptText'),promptProg:$('#promptProg'),
  banner:$('#banner'),say:$('#say'),vig:$('#vignette'),fearveil:$('#fearveil'),reticle:$('#reticle'),choice:$('#choice'),tAct:$('#tAct'),tGallop:$('#tGallop')};
const fxLayer=$('#fx');
const _v=new V();
function toScreen(x,y,z){ _v.set(x,y,z).project(camera); return {x:(_v.x*0.5+0.5)*W,y:(-_v.y*0.5+0.5)*H,z:_v.z,nx:_v.x,ny:_v.y}; }
function floatText(x,y,z,text,cls){ const s=toScreen(x,y,z); if(s.z>1) return; const d=document.createElement('div'); d.className='num '+(cls||''); d.textContent=text; d.style.left=s.x+'px'; d.style.top=s.y+'px'; fxLayer.appendChild(d); setTimeout(()=>d.remove(),950); }
function toast(text,red){ const d=document.createElement('div'); d.className='toast'+(red?' red':''); d.textContent=text; ui.toasts.prepend(d); setTimeout(()=>d.remove(),3700); while(ui.toasts.children.length>4) ui.toasts.lastChild.remove(); }
let bannerTimer=0;
function banner(title,sub,dur){ ui.banner.querySelector('b').textContent=title; ui.banner.querySelector('span').textContent=sub||''; ui.banner.classList.add('on'); bannerTimer=dur||3; }
let sayQ=[], sayTimer=0, sayDone=null;
function sayShow(who,text,dur){ ui.say.innerHTML=''; const em=document.createElement('em'); em.textContent=nameOf(who); ui.say.appendChild(em); ui.say.appendChild(document.createTextNode(text)); ui.say.classList.add('on'); sayTimer=dur||Math.max(3,text.length*0.06); FEAT.voice(who,text,sayTimer); }
function lines(arr,done){ if(sayDone){ const d=sayDone; sayDone=null; try{ d(); }catch(err){} } sayQ=arr.slice(); sayDone=done||null; const f=sayQ.shift(); sayShow(f[0],f[1],f[2]); }
function bark(who,text,dur){ if(sayQ.length||sayDone) return; sayShow(who,text,dur); }
function updateSay(dt){ if(G.talk&&G.talk.until&&G.time>G.talk.until+0.5){ if(G.talk.e) G.talk.e.talking=false; G.talk=null; } if(G.talk&&!G.talk.until&&G.state==='play'&&sayTimer<=0&&!sayQ.length&&!sayDone&&G.phase!=='talk'){ G.talkIdle=(G.talkIdle||0)+dt; if(G.talkIdle>0.8){ if(G.talk.e) G.talk.e.talking=false; G.talk=null; G.talkIdle=0; } } else G.talkIdle=0;
  if(sayTimer>0){ sayTimer-=dt; if(sayTimer<=0){ if(sayQ.length){ const f=sayQ.shift(); sayShow(f[0],f[1],f[2]); } else { ui.say.classList.remove('on'); if(sayDone){ const d=sayDone; sayDone=null; d(); } } } } }
function flashDeny(el){ el.classList.remove('deny'); void el.offsetWidth; el.classList.add('deny'); }

/* ================= Game state ================= */
const G={arch:{state:'idle',t:0,pts:0},state:'title',phase:'camp',time:0,clock:0,hitstop:0,slow:0,shake:0,alarm:false,pursuit:false,cine:null,checkpoint:{x:0,z:96},
  burned:0,herd:'none',well:false,foragersDone:false,hunters:0,choice:-1,kills:0,backShots:0,willLog:[],endT:-1};
const R={food:100,water:100,horses:100,morale:100};
const NET={on:false};
const DIET={view:1,entFar:140,weak:false,list:[],i:0,scanT:0};
const P={jv:0,pos:new V(0,0,96),heading:Math.PI,speed:0,hp:100,stamina:100,tired:false,fear:0,arrows:24,arrowT:0,drawing:false,drawT:0,aimAng:Math.PI,
  strikeCd:0,strikeT:-1,struck:false,rearT:0,boltT:0,fearCalm:0,fearSrc:{x:0,z:0},iframes:0,flash:0,dead:false,deadT:0,will:10,lastDealt:-99,lastClose:-99,hurtSince:false,hrCd:0,hrCount:0,vx:0,vz:0,hoofAcc:0};
let MAXA=24;
P.H=makeHorse('#6b4428','#2a1a10','#8e2f22'); scene.add(P.H.root);
P.h=makeHumanoid({hero:true,tunic:'#8e3b24',pants:'#3e4b57',skin:'#d9a27a',hat:'hood',hatC:'#6a4426',belt:'#e0b04a',beard:'#4a2c18'});
seatRider(P.h,P.H);
P.sword=weaponSword('#cfd3d6','#e0b04a'); P.h.handR.add(P.sword);
P.bow=weaponBow('#9a6434'); P.h.handL.add(P.bow);
P.nock=new T3.Group(); { const sh=new T3.Mesh(new T3.CylinderGeometry(0.015,0.015,0.95,4).rotateX(Math.PI/2),mat('#d9c08a')); sh.position.z=0.3; P.nock.add(sh); const tp=new T3.Mesh(new T3.ConeGeometry(0.035,0.12,4).rotateX(Math.PI/2),mat('#9aa0a4')); tp.position.z=0.82; P.nock.add(tp); }
P.bow.visible=false; P.nock.visible=false;
P.nock.position.set(0,0.56,0); P.nock.rotation.x=Math.PI/2; P.bow.add(P.nock);
(function(){ // gorytos: Scythian bow-and-arrow case on the left hip
  const g=new T3.Group(), leather=mat('#7a2a1c'), gold=new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.75,roughness:0.3,emissive:new T3.Color('#3a2400')});
  // slim tapered case, so it reads as a quiver and not as a shield
  const cs=new T3.Mesh(new T3.CylinderGeometry(0.075,0.05,0.6,8),leather); cs.scale.z=0.75; cs.position.y=0.05; g.add(cs);
  const pl=new T3.Mesh(new T3.CylinderGeometry(0.078,0.078,0.08,8,1,true),gold); pl.scale.z=0.75; pl.position.y=0.12; g.add(pl);
  const rim=new T3.Mesh(new T3.CylinderGeometry(0.085,0.08,0.04,8),gold); rim.scale.z=0.75; rim.position.y=0.36; g.add(rim);
  for(let i=0;i<5;i++){ const f=new T3.Mesh(new T3.BoxGeometry(0.025,0.12,0.04),mat(i%2?'#e8dcc0':'#8e2f22')); f.position.set(-0.05+i*0.025,0.46,rand(-0.02,0.02)); f.rotation.z=rand(-0.15,0.15); g.add(f); }
  const sb=new T3.Mesh(new T3.TorusGeometry(0.3,0.03,4,10,Math.PI*0.55),mat('#9a6434')); sb.rotation.set(0,Math.PI/2,0.9); sb.position.set(0.02,0.28,-0.04); g.add(sb); P.stowBow=sb;
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
  const mount=P.h.hipsH||P.h.body;
  if(P.h.hero){ g.position.set(0.25,-0.1,-0.04); g.rotation.set(0.35,0,-0.16); } else if(P.h.hipsH){ g.position.set(0.3,-0.14,-0.05); g.rotation.set(0.3,0,-0.22); } else { g.position.set(0.36,0.72,-0.06); g.rotation.z=0.3; }
  mount.add(g); P.gorytos=g; })();

function addWill(n,reason){
  P.will=Math.min(100,P.will+n); G.willLog.push(reason);
  toast('+'+n+' Воля: '+reason); sfx.will();
  ui.willBox.classList.remove('up'); void ui.willBox.offsetWidth; ui.willBox.classList.add('up');
}
function willTier(w){ return w<25?'Воїн без мети':w<50?'Воїн свого роду':w<75?'Захисник':'Той, хто обирає життя'; }
function hitRes(k,n){ R[k]=Math.max(0,R[k]-n); }

/* ================= Entities ================= */
const ents=[];
const PERS_LOOK={tunic:'#30508f',pants:'#d8c79a',skin:'#c99070',hat:'tiara',hatC:'#ece3cf',belt:'#c9a227',beard:'#1d1712'};
function mkEnt(kind,x,z,facing,o){
  o=o||{};
  const e=Object.assign({kind,pos:new V(x,typeof floorAt==='function'?floorAt(x,z):groundH(x,z),z),facing:facing||0,hp:30,maxHp:30,hostile:false,state:'idle',t:0,cd:rand(0.5,1.5),kb:new V(),flash:0,phase:rand(0,6),dead:false,deadT:0,radius:0.6,speed:0,hurtShown:false},o);
  e.maxHp=e.hp;
  if(kind==='scy'){
    e.H=makeHorse(o.coat||'#6b4428','#1a120c',null); scene.add(e.H.root);
    e.h=makeHumanoid(o.look||SCY[0]); seatRider(e.h,e.H); e.h.handL.add(weaponBow('#7a4a28'));
    e.root=e.H.root; e.radius=1.1; e.speed=0;
  } else if(kind==='rider'){
    e.H=makeHorse(o.coat||'#3a2c22','#120d09',o.cloth||'#2f4f8f'); scene.add(e.H.root);
    e.h=makeHumanoid(Object.assign({who:o.who,kid:kind==='kid'},o.look||PERS_LOOK)); seatRider(e.h,e.H); e.h.handR.add(weaponSpear(2.2,'#b9bec2','#c8ccd0'));
    e.root=e.H.root; e.radius=1.1;
  } else {
    e.h=makeHumanoid(Object.assign({who:o.who,kid:kind==='kid'},o.look||PERS_LOOK)); scene.add(e.h.root); e.root=e.h.root;
    if(o.scale) e.h.root.scale.setScalar(o.scale);
    if(kind==='spear'){ e.h.handR.add(weaponSpear(2.2,'#b9bec2',o.champ?'#e0b04a':'#c8ccd0')); const sh=shield('#b08a4a',true); if(e.h.armMount){ sh.position.set(0.06,0.27,0.18); e.h.armMount.add(sh); } else e.h.armL.add(sh); }
    if(kind==='archer'||kind==='hunter') e.h.handL.add(weaponBow(kind==='hunter'?'#6b4024':'#5a3a1e'));
    if(kind==='elder'){ const st=new T3.Mesh(new T3.CylinderGeometry(0.04,0.04,2.0,5),mat('#5a3e26')); st.position.set(0,0.2,0.15); st.userData.shaft='y'; e.h.handR.add(st); }
  }
  if(e.hostile){ e.bar=document.createElement('div'); e.bar.className='ebar'; e.bar.innerHTML='<i></i>'; e.bar.hidden=true; fxLayer.appendChild(e.bar);
    e.ind=document.createElement('div'); e.ind.className='ind'; e.ind.hidden=true; fxLayer.appendChild(e.ind); }
  if(kind==='spear'||kind==='archer'||kind==='rider'||kind==='sentry'||kind==='officer') e.ring=makeRing('#ff3a22',0.8);
  if(o.tool==='hammer'){ const hm=new T3.Group(); const hd=new T3.Mesh(new T3.CylinderGeometry(0.025,0.03,0.5,6),mat('#5a3e26')); hd.position.y=-0.18; hm.add(hd);
    const hh=new T3.Mesh(new T3.BoxGeometry(0.2,0.1,0.1),new T3.MeshStandardMaterial({color:'#4a4a4e',metalness:0.7,roughness:0.4})); hh.position.y=-0.42; hm.add(hh); hm.traverse(m=>{if(m.isMesh)m.castShadow=true;}); e.h.handR.add(hm); }
  if(o.jug){ const j=new T3.Mesh(new T3.CylinderGeometry(0.12,0.2,0.45,8),mat('#a8643a')); j.position.set(0,-0.15,0); e.h.handL.add(j); }
  e.post={x,z}; e.baseFacing=facing||0;
  e.root.position.copy(e.pos); if(e.jy) e.root.position.y+=e.jy; e.root.rotation.y=e.facing;
  ents.push(e); return e;
}
function removeEnt(e){ scene.remove(e.root); if(e.ring) scene.remove(e.ring); if(e.bar) e.bar.remove(); if(e.ind) e.ind.remove(); const i=ents.indexOf(e); if(i>=0) ents.splice(i,1); }
const hostiles=()=>ents.filter(e=>e.hostile&&!e.dead);
const combatants=()=>ents.filter(e=>e.hostile&&!e.dead&&(e.kind==='rider'||e.kind==='spear'||e.kind==='archer'||e.kind==='officer'));

/* --- Scythian camp --- */
const campNPC=[];
let elder=null, cattleList=[], prisoner=null;
const SCY=[
  {tunic:'#7a3a2a',pants:'#4a3d30',skin:'#d9a27a',hat:'hood',hatC:'#8a5a32',belt:'#c9a227'},
  {tunic:'#a85a2c',pants:'#3a4650',skin:'#e0ad86',hat:'wrap',hatC:'#d8c7a3',belt:'#6a4426'},
  {tunic:'#5e6e3a',pants:'#4a3d30',skin:'#d9a27a',hat:'hood',hatC:'#5a3a22',belt:'#c9a227'},
  {tunic:'#8a4a5a',pants:'#5a4a3a',skin:'#e0ad86',hat:'wrap',hatC:'#b8443a',belt:'#e0b04a'}
];
const BURLAP=canvasTex(64,64,(c,w,h)=>{ c.fillStyle='#ffffff'; c.fillRect(0,0,w,h); for(let y=0;y<h;y+=2) for(let x=0;x<w;x+=2){ const v=200+((x*7+y*13)%5)*10+(Math.random()*30|0); c.fillStyle='rgb('+v+','+(v-6)+','+(v-18)+')'; c.fillRect(x+((y/2)%2),y,1.6,1.6); } });
BURLAP.wrapS=BURLAP.wrapT=T3.RepeatWrapping; BURLAP.repeat.set(3,2);
const SACK_GEOS=[0,1,2].map(v=>{ const prof=[[0,0],[0.26,0],[0.34,0.03],[0.38,0.1],[0.39,0.2],[0.37,0.31],[0.31,0.42],[0.22,0.5],[0.13,0.55],[0.1,0.58],[0.14,0.62],[0.2,0.67],[0.17,0.7],[0.08,0.66],[0,0.64]].map(q=>new T3.Vector2(q[0],q[1]));
  const geo=new T3.LatheGeometry(prof,14), p=geo.attributes.position;
  for(let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), z=p.getZ(i), a=Math.atan2(z,x); if(y<0.005) continue;
    const k=1+0.07*Math.sin(a*3+v*2+y*9)+0.04*Math.sin(a*7-v+y*20)*(y>0.55?2:1), sag=y<0.35?1+0.06*Math.max(0,0.35-y):1;
    p.setX(i,x*k*sag); p.setZ(i,z*k*sag); p.setY(i,y-(y>0.2?0.03*Math.sin(a*2+v):0)); }
  geo.computeVertexNormals(); return geo; });
const prop={
  cauldron(x,z){ const g=new T3.Group(); const w=mat('#4a3424');
    for(let i=0;i<3;i++){ const a=i/3*TAU; const l=new T3.Mesh(new T3.CylinderGeometry(0.04,0.04,2.2,4),w); l.position.set(Math.sin(a)*0.5,1.0,Math.cos(a)*0.5); l.rotation.set(Math.cos(a)*0.25,0,-Math.sin(a)*0.25); g.add(l); }
    const pot=new T3.Mesh(new T3.SphereGeometry(0.42,10,6,0,TAU,Math.PI*0.35,Math.PI*0.65),new T3.MeshStandardMaterial({color:'#6a5a48',metalness:0.5,roughness:0.5,flatShading:true,side:T3.DoubleSide})); pot.position.y=1.15; g.add(pot);
    g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); scene.add(g); obstacles.push({x,z,r:0.7}); },
  anvil(x,z){ const g=new T3.Group(); const st=new T3.Mesh(new T3.CylinderGeometry(0.35,0.42,0.6,7),mat('#5a3e26')); st.position.y=0.3; g.add(st);
    const an=new T3.Mesh(new T3.BoxGeometry(0.32,0.22,0.7),new T3.MeshStandardMaterial({color:'#3a3a3e',metalness:0.7,roughness:0.4,flatShading:true})); an.position.y=0.72; g.add(an);
    const fg=new T3.Mesh(new T3.CylinderGeometry(0.7,0.8,0.5,8),mat('#7a6a5a')); fg.position.set(1.6,0.25,0.8); g.add(fg);
    g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}}); g.position.set(x,groundH(x,z),z); scene.add(g); obstacles.push({x,z,r:0.6},{x:x+1.6,z:z+0.8,r:0.9}); },
  rack(x,z){ const g=new T3.Group(); const w=mat('#5a3e26');
    [-1.2,1.2].forEach(dx=>{ const p=new T3.Mesh(new T3.CylinderGeometry(0.05,0.05,2.2,5),w); p.position.set(dx,1.1,0); g.add(p); });
    const bar=new T3.Mesh(new T3.CylinderGeometry(0.04,0.04,2.6,5).rotateZ(Math.PI/2),w); bar.position.y=2.1; g.add(bar);
    ['#b08a5a','#8a6a4a'].forEach((c,i)=>{ const h=new T3.Mesh(new T3.PlaneGeometry(0.9,1.2),new T3.MeshStandardMaterial({color:c,side:T3.DoubleSide,roughness:1})); h.position.set(i?0.55:-0.55,1.45,0); g.add(h); });
    g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); scene.add(g); obstacles.push({x,z,r:1.0}); },
  target(x,z){ const g=new T3.Group();
    const t=canvasTex(64,64,(c,w,h)=>{ c.fillStyle='#d8c08a'; c.fillRect(0,0,w,h); [[30,'#c9a86a'],[22,'#e8dcc0'],[14,'#b8443a'],[6,'#e8dcc0']].forEach(q=>{c.fillStyle=q[1]; c.beginPath(); c.arc(32,32,q[0],0,TAU); c.fill();}); });
    const face=new T3.MeshStandardMaterial({map:t,roughness:1});
    const d=new T3.Mesh(new T3.CylinderGeometry(0.75,0.75,0.3,16),[mat('#b89a62'),face,face]); d.rotation.x=Math.PI/2; d.position.y=1.3; g.add(d);
    const l=new T3.Mesh(new T3.CylinderGeometry(0.05,0.05,1.4,4),mat('#5a3e26')); l.position.set(0,0.6,-0.3); l.rotation.x=0.3; g.add(l);
    g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); g.rotation.y=Math.atan2(CAMP.x-x,CAMP.z-z); scene.add(g); obstacles.push({x,z,r:0.9}); },
  sack(x,z){ // a leather bag of grain tied at the neck, sometimes with a second one leaning on it
    const g=new T3.Group(), lea=new T3.MeshStandardMaterial({color:['#b89a6a','#a88a5a','#c4a878','#9a7a50'][(Math.random()*4)|0],map:BURLAP,roughness:1}), cord=mat('#3a2414');
    const n=Math.random()<0.5?2:1;
    for(let i=0;i<n;i++){ const b=new T3.Group(); const body=new T3.Mesh(SACK_GEOS[(Math.random()*3)|0],lea); body.scale.set(rand(1,1.12),rand(0.9,1.1),rand(0.92,1.05)); body.position.y=-0.02; b.add(body);
      const tie=new T3.Mesh(new T3.TorusGeometry(0.11,0.022,4,10).rotateX(Math.PI/2),cord); tie.position.y=0.555; b.add(tie);
      b.position.set(i*0.68,0,i*0.14); b.rotation.set(0,rand(0,TAU),0); g.add(b); }
    g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); g.rotation.y=rand(0,TAU); scene.add(g); }
};
const dogs=[];
function makeDogSK(color,follow,off){
  const g=new T3.Group(), mats=[]; const model=T3.SkeletonUtils.clone(ANIM.dog.scene); model.scale.setScalar(0.24); g.add(model);
  const c=new T3.Color(color); recolor(model,mats,{Main:c,Main_Light:c.clone().lerp(new T3.Color('#efe6d2'),0.65)});
  scene.add(g);
  const mixer=new T3.AnimationMixer(model), play=makePlayer(mixer,clipsOf(ANIM.dog)); play('Idle',0);
  const pos=new V(CAMP.x+rand(-6,6),0,CAMP.z+rand(-6,6));
  return {skel:true,g,mixer,play,follow,off,pos,phase:0,facing:rand(0,TAU),wander:{x:pos.x,z:pos.z},t:0,legs:[],tail:new T3.Object3D()};
}
const cats=[];
function makeCat(x,y,z,face,color){
  if(!ANIM.cat) return null;
  const g=new T3.Group(), inner=new T3.Group(); g.add(inner); inner.rotation.y=-Math.PI/2;
  const model=T3.SkeletonUtils.clone(ANIM.cat.scene); model.scale.setScalar(0.11); inner.add(model);
  const mats=[]; recolor(model,mats,{}); if(color) mats.forEach(m=>{ m.color.set(color); });
  g.position.set(x,y,z); g.rotation.y=face; scene.add(g);
  const mixer=new T3.AnimationMixer(model); const clip=ANIM.cat.animations[0]; if(clip){ const a=mixer.clipAction(clip); a.play(); a.time=rand(0,clip.duration); }
  const c={g,mixer,ts:rand(0.8,1.1)}; cats.push(c); return c;
}
function makeDog(color,follow,off){ if(ANIM.dog) return makeDogSK(color,follow,off); return makeDogProc(color,follow,off); }
function makeDogProc(color,follow,off){
  const g=new T3.Group(), m=mat(color);
  const b=new T3.Mesh(new T3.CapsuleGeometry(0.16,0.5,3,6).rotateX(Math.PI/2),m); b.position.y=0.5; g.add(b);
  const hd=new T3.Mesh(new T3.BoxGeometry(0.22,0.22,0.32),m); hd.position.set(0,0.68,0.42); g.add(hd);
  const ear=new T3.Mesh(new T3.ConeGeometry(0.05,0.12,4),m); ear.position.set(0.07,0.82,0.38); g.add(ear); const ear2=ear.clone(); ear2.position.x=-0.07; g.add(ear2);
  const tail=new T3.Mesh(new T3.CylinderGeometry(0.03,0.02,0.35,4),m); tail.position.set(0,0.65,-0.42); tail.rotation.x=-0.8; g.add(tail);
  const legs=[[0.1,0.25],[-0.1,0.25],[0.1,-0.25],[-0.1,-0.25]].map(q=>{ const l=new T3.Group(); l.position.set(q[0],0.42,q[1]); const lm=new T3.Mesh(new T3.CylinderGeometry(0.04,0.035,0.42,4).translate(0,-0.21,0),m); l.add(lm); g.add(l); return l; });
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); scene.add(g);
  const pos=new V(CAMP.x+rand(-6,6),0,CAMP.z+rand(-6,6));
  return {g,legs,tail,follow,off,pos,phase:0,facing:0,wander:{x:pos.x,z:pos.z},t:0};
}
function updateDogs(dt){
  for(const c of cats) c.mixer.update(dt*c.ts);
  for(const d of dogs){
    let tx,tz;
    if(d.chase>0){ d.chase-=dt; tx=P.pos.x+Math.cos(P.heading)*2.5; tz=P.pos.z-Math.sin(P.heading)*2.5; }
    else if(d.follow){ const f=d.follow; tx=f.pos.x-Math.sin(f.facing)*d.off; tz=f.pos.z-Math.cos(f.facing)*d.off; }
    else if(d.stay){ tx=d.stay.x; tz=d.stay.z; }
    else { d.t-=dt; if(d.t<=0){ d.t=rand(2,5); d.wander={x:CAMP.x+rand(-10,10),z:CAMP.z+rand(-10,10)}; } tx=d.wander.x; tz=d.wander.z; }
    const dx=tx-d.pos.x, dz=tz-d.pos.z, l=Math.hypot(dx,dz); let sp=0;
    if(l>0.4){ sp=Math.min(l*2,d.chase>0?11:d.follow?4.5:2.2); d.pos.x+=dx/l*sp*dt; d.pos.z+=dz/l*sp*dt; d.facing=turnTo(d.facing,Math.atan2(dx,dz),6*dt); }
    if(d.skel){ d.play(d.barkT>0?'Attack':sp<0.25?(d.lie?'Idle_2_HeadLow':(d.idleAnim||'Idle')):sp<2.4?'Walk':'Gallop'); if(d.barkT>0) d.barkT-=dt; d.mixer.update(dt*(sp<0.25?1:sp<2.4?clamp(sp/1.4,0.6,1.8):clamp(sp/4,0.7,1.5))); d.g.position.set(d.pos.x,groundH(d.pos.x,d.pos.z),d.pos.z); d.g.rotation.y=d.facing; continue; }
    d.phase+=dt*sp*4; const a=Math.min(1,sp/3)*0.8;
    d.legs[0].rotation.x=Math.sin(d.phase)*a; d.legs[1].rotation.x=Math.sin(d.phase+Math.PI)*a; d.legs[2].rotation.x=Math.sin(d.phase+Math.PI)*a; d.legs[3].rotation.x=Math.sin(d.phase)*a;
    d.tail.rotation.z=Math.sin(G.clock*12)*0.5;
    d.g.position.set(d.pos.x,groundH(d.pos.x,d.pos.z),d.pos.z); d.g.rotation.y=d.facing;
  }
}
const stuckArrows=[];
function yurt(x,z,felt,band,face){
  const g=new T3.Group(); const fm=mat(felt), bm=mat(band);
  const w=new T3.Mesh(new T3.CylinderGeometry(2.9,3.0,2.0,14),fm); w.position.y=1.0; g.add(w);
  const r=new T3.Mesh(new T3.ConeGeometry(3.25,1.7,14),fm); r.position.y=2.85; g.add(r);
  const b1=new T3.Mesh(new T3.CylinderGeometry(3.02,3.02,0.22,14),bm); b1.position.y=1.55; g.add(b1);
  const top=new T3.Mesh(new T3.CylinderGeometry(0.45,0.45,0.25,8),mat('#5a3e26')); top.position.y=3.65; g.add(top);
  const door=new T3.Mesh(new T3.BoxGeometry(1.1,1.6,0.1),mat('#3a2418')); door.position.set(0,0.8,2.95); g.add(door);
  const dc=new T3.Mesh(new T3.BoxGeometry(1.3,0.18,0.12),bm); dc.position.set(0,1.66,2.97); g.add(dc);
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  g.position.set(x,groundH(x,z),z); g.rotation.y=face; scene.add(g); obstacles.push({x,z,r:3.0}); return g;
}
function standard(x,z,tail){ const g=new T3.Group(); const p=new T3.Mesh(new T3.CylinderGeometry(0.07,0.1,4.6,6),mat('#5a3e26')); p.position.y=2.3; g.add(p);
  const gold=new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.75,roughness:0.3,emissive:new T3.Color('#3a2400')});
  const top=new T3.Mesh(new T3.ConeGeometry(0.2,0.5,4),gold); top.position.y=4.85; g.add(top);
  const bell=new T3.Mesh(new T3.SphereGeometry(0.12,6,4),gold); bell.position.set(0,4.45,0.18); g.add(bell);
  const t=new T3.Mesh(new T3.ConeGeometry(0.22,1.4,6),mat(tail)); t.position.set(0,3.8,0); t.rotation.x=Math.PI; g.add(t);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:0.3}); return g; }
const flock=[];
const SHEEP_SK=(function(){ if(!MODELS||!MODELS.sheep||!T3.SkeletonUtils) return null; const clips={}; (MODELS.sheep.animations||[]).forEach(c=>{ clips[c.name.split('|').pop()]=c; });
  const sc=MODELS.sheep.scene; sc.updateMatrixWorld(true); const b=new T3.Box3(), wp=new V(); sc.traverse(o=>{ if(o.isBone){ o.getWorldPosition(wp); b.expandByPoint(wp); } }); const sz=new V(); b.getSize(sz); const m=Math.max(sz.x,sz.y,sz.z); return {scene:sc,clips,k:m>1e-6?1.25/m:1}; })();
function sheep(x,z,col){
  if(SHEEP_SK){ const g=new T3.Group(), model=T3.SkeletonUtils.clone(SHEEP_SK.scene); model.scale.multiplyScalar(SHEEP_SK.k*rand(0.9,1.1)); g.add(model);
    const mats=[]; recolor(model,mats,{White:col||'#e8e0cc',Black:'#2a221c'});
    const mixer=new T3.AnimationMixer(model), play=makePlayer(mixer,SHEEP_SK.clips); play('Idle',0); mixer.update(rand(0,2));
    g.position.set(x,groundH(x,z),z); g.rotation.y=rand(0,TAU); scene.add(g);
    const o={g,mixer,play,legs:[],head:null,pos:new V(x,0,z),home:{x,z},facing:g.rotation.y,t:rand(0,4),tx:x,tz:z,phase:rand(0,6)}; flock.push(o); return o; }
  const g=new T3.Group(), wool=mat(col||'#e8e0cc'), dark=mat('#3a2e26');
  const b=new T3.Mesh(new T3.IcosahedronGeometry(0.42,1),wool); b.scale.set(0.85,0.75,1.2); b.position.y=0.62; g.add(b);
  const h=new T3.Mesh(new T3.BoxGeometry(0.2,0.24,0.32),dark); h.position.set(0,0.78,0.52); g.add(h);
  const legs=[]; [[-0.16,0.25],[0.16,0.25],[-0.16,-0.25],[0.16,-0.25]].forEach(q=>{ const l=new T3.Group(); l.position.set(q[0],0.4,q[1]); const m=new T3.Mesh(new T3.CylinderGeometry(0.04,0.035,0.4,4).translate(0,-0.2,0),dark); l.add(m); g.add(l); legs.push(l); });
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); g.rotation.y=rand(0,TAU); scene.add(g);
  const o={g,legs,head:h,pos:new V(x,0,z),home:{x,z},facing:g.rotation.y,t:rand(0,4),tx:x,tz:z,phase:rand(0,6)}; flock.push(o); return o; }
function updateFlock(dt){
  for(const sh of flock){ if(Math.hypot(sh.pos.x-camera.position.x,sh.pos.z-camera.position.z)>170) continue;
    sh.t-=dt; if(sh.t<=0){ sh.t=rand(3,8); const c=sh.home; sh.tx=c.x+rand(-6,6); sh.tz=c.z+rand(-6,6); }
    let fx=sh.tx-sh.pos.x, fz=sh.tz-sh.pos.z, sp=0;
    const px=sh.pos.x-P.pos.x, pz=sh.pos.z-P.pos.z, pd=Math.hypot(px,pz);
    if(pd<5&&G.state==='play'){ fx=px; fz=pz; sp=3.2; sh.tx=sh.pos.x+px/pd*4; sh.tz=sh.pos.z+pz/pd*4; }
    const l=Math.hypot(fx,fz); if(l>0.4&&!sp) sp=0.7;
    if(sp>0&&l>0.01){ sh.pos.x+=fx/l*sp*dt; sh.pos.z+=fz/l*sp*dt; sh.facing=turnTo(sh.facing,Math.atan2(fx,fz),4*dt); }
    if(sh.mixer){ sh.play(sp>2?'Jump':'Idle'); sh.mixer.update(dt*(sp>2?1.3:1)); }
    else { sh.phase+=dt*sp*5; const a=Math.min(1,sp/2)*0.6; sh.legs.forEach((lg,k)=>lg.rotation.x=Math.sin(sh.phase+(k===0||k===3?0:Math.PI))*a);
    sh.head.position.y=sp<0.1?0.55+Math.sin(G.clock*0.7+sh.phase)*0.05:0.78; }
    sh.g.position.set(sh.pos.x,groundH(sh.pos.x,sh.pos.z),sh.pos.z); sh.g.rotation.y=sh.facing; }
}
const CAMP_WAGONS=[];

/* big wagon-yurts: you walk up a plank ramp onto the platform and step inside through the door */
const YURTS=[], Y_HALF=6.8, Y_TOP=1.6, Y_WALL=5.9, Y_RAMP=5.8, Y_GAP=0.2, Y_WH=3.4;
function yLocal(Y,x,z){ const dx=x-Y.x, dz=z-Y.z, c=Math.cos(Y.f), s=Math.sin(Y.f); return {lx:dx*c-dz*s, lz:dx*s+dz*c}; }
function yWorld(Y,lx,lz){ const c=Math.cos(Y.f), s=Math.sin(Y.f); return {x:Y.x+lx*c+lz*s, z:Y.z-lx*s+lz*c}; }
function floorAt(x,z){ let h=groundH(x,z);
  for(const Y of YURTS){ if(Math.abs(x-Y.x)>15||Math.abs(z-Y.z)>15) continue; const l=yLocal(Y,x,z);
    if(Math.abs(l.lx)<Y_HALF&&Math.abs(l.lz)<Y_HALF) h=Math.max(h,Y.top);
    else if(Math.abs(l.lx)<1.35&&l.lz>=Y_HALF&&l.lz<Y_HALF+Y_RAMP) h=Math.max(h,Y.base+Y_TOP*(1-(l.lz-Y_HALF)/Y_RAMP)); }
  return h; }
function yurtCollide(pos,y){
  for(const Y of YURTS){ if(Math.abs(pos.x-Y.x)>15||Math.abs(pos.z-Y.z)>15) continue; const l=yLocal(Y,pos.x,pos.z); let ch=false;
    if(y<Y.top-0.45){ const E=Y_HALF+0.4; if(Math.abs(l.lx)<E&&Math.abs(l.lz)<E&&!(Math.abs(l.lx)<1.3&&l.lz>Y_HALF-0.3)){ const ex=E-Math.abs(l.lx), ez=E-Math.abs(l.lz); if(ex<ez) l.lx=Math.sign(l.lx||1)*E; else l.lz=Math.sign(l.lz||1)*E; ch=true; } }
    else { const d=Math.hypot(l.lx,l.lz), ang=Math.atan2(l.lx,l.lz);
      if(Math.abs(d-Y_WALL)<0.45&&Math.abs(ang)>Y_GAP-0.05){ const nd=d<Y_WALL?Y_WALL-0.45:Y_WALL+0.45; l.lx*=nd/Math.max(d,1e-4); l.lz*=nd/Math.max(d,1e-4); ch=true; }
      if(d>=Y_WALL-0.2){ const E=Y_HALF-0.45; if(!(Math.abs(l.lx)<1.25&&l.lz>0)){ if(Math.abs(l.lx)>E){ l.lx=Math.sign(l.lx)*E; ch=true; } if(Math.abs(l.lz)>E){ l.lz=Math.sign(l.lz)*E; ch=true; } } }
      if(Y.parts) for(const q of Y.parts){ const sx=q[2]-q[0], sz=q[3]-q[1], L2=sx*sx+sz*sz, u=clamp(((l.lx-q[0])*sx+(l.lz-q[1])*sz)/L2,0,1), px=q[0]+sx*u, pz=q[1]+sz*u, ex=l.lx-px, ez=l.lz-pz, ed=Math.hypot(ex,ez); if(ed<0.35){ const k=(0.35-ed)/Math.max(ed,1e-4); l.lx+=ex*k; l.lz+=ez*k; ch=true; } }
      if(Y.hearth){ const hz=l.lz-0.4, hd=Math.hypot(l.lx,hz); if(hd<1.0){ l.lx*=1.0/Math.max(hd,1e-4); l.lz=0.4+hz*1.0/Math.max(hd,1e-4); ch=true; } } }
    if(ch){ const w=yWorld(Y,l.lx,l.lz); pos.x=w.x; pos.z=w.z; } } }
function insideYurt(pos,y){ for(const Y of YURTS){ const l=yLocal(Y,pos.x,pos.z); if(Math.hypot(l.lx,l.lz)<Y_WALL&&y>Y.top-0.4) return Y; } return null; }
function furnish(g,kind){
  const T=Y_TOP, R0=Y_WALL, add=(m,x,y,z,ry)=>{ m.position.set(x,T+y,z); if(ry) m.rotation.y=ry; m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}}); g.add(m); return m; };
  const wood=mat('#6a4426'), gold=new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.75,roughness:0.3});
  // cushions and rolled felts along the wall
  for(let i=0;i<7;i++){ const a=Math.PI*0.62+i*0.27; const cu=new T3.Mesh(new T3.SphereGeometry(0.45,10,6),mat(['#b8443a','#d9a441','#30508f','#5e6e3a','#8a5a2c','#7a1e16','#e8dcc0'][i])); cu.scale.set(1.3,0.42,0.95); add(cu,Math.sin(a)*(R0-1.0),0.18,Math.cos(a)*(R0-1.0),a); }
  for(let i=0;i<3;i++){ const a=Math.PI*0.35+i*0.2; const rl=new T3.Mesh(new T3.CylinderGeometry(0.3,0.3,1.6,10).rotateZ(Math.PI/2),mat(['#c9b896','#8e2f22','#5a3a24'][i])); add(rl,Math.sin(a)*(R0-0.7),0.3+i*0.02,Math.cos(a)*(R0-0.7),a+Math.PI/2); }
  // chests, a low table with bowls, an amphora from the Greek towns, a saddle on its stand
  const ch=new T3.Group(); const cb=new T3.Mesh(new T3.BoxGeometry(1.4,0.7,0.75),wood); cb.position.y=0.35; ch.add(cb); const cl=new T3.Mesh(new T3.BoxGeometry(1.46,0.12,0.8),mat('#4a2e1a')); cl.position.y=0.74; ch.add(cl);
  for(const xx of [-0.5,0.5]){ const b=new T3.Mesh(new T3.BoxGeometry(0.08,0.72,0.8),gold); b.position.set(xx,0.36,0); ch.add(b); } add(ch,R0*0.62,0,-R0*0.55,-0.8);
  const tb=new T3.Group(); const top=new T3.Mesh(new T3.CylinderGeometry(0.75,0.75,0.08,16),wood); top.position.y=0.42; tb.add(top); for(let i=0;i<3;i++){ const a=i/3*TAU; const l=new T3.Mesh(new T3.CylinderGeometry(0.05,0.05,0.4,5),wood); l.position.set(Math.sin(a)*0.5,0.2,Math.cos(a)*0.5); tb.add(l); }
  for(let i=0;i<3;i++){ const bw=new T3.Mesh(new T3.SphereGeometry(0.16,10,6,0,TAU,Math.PI/2,Math.PI/2),new T3.MeshStandardMaterial({color:i?'#9a6a3a':'#d9a441',metalness:i?0.4:0.75,roughness:0.4,side:T3.DoubleSide})); bw.position.set(-0.3+i*0.3,0.62,0.1*i); tb.add(bw); }
  add(tb,2.0,0,-1.9);
  const amph=new T3.Mesh(new T3.LatheGeometry([[0,0],[0.08,0.02],[0.14,0.15],[0.3,0.5],[0.32,0.75],[0.22,1.0],[0.09,1.15],[0.08,1.35],[0.12,1.4],[0,1.4]].map(q=>new T3.Vector2(q[0],q[1])),12),mat('#b8643a')); add(amph,-R0*0.7,0,-R0*0.35);
  const amph2=amph.clone(); amph2.rotation.z=0.25; add(amph2,-R0*0.62,0,-R0*0.5);
  const sd=new T3.Group(); const st=new T3.Mesh(new T3.BoxGeometry(0.15,0.8,0.9),wood); st.position.y=0.4; sd.add(st); const sa=new T3.Mesh(new T3.CylinderGeometry(0.45,0.45,0.9,10,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateY(Math.PI/2),mat('#7a3a24')); sa.position.y=0.8; sd.add(sa);
  const ph=new T3.Mesh(new T3.CylinderGeometry(0.14,0.14,0.03,12).rotateZ(Math.PI/2),gold); ph.position.set(0.45,0.75,0); sd.add(ph); add(sd,R0*0.72,0,R0*0.15,0.4);
  // weapons and harness hang on the lattice wall
  const wb=weaponBow('#9a6434'); wb.scale.setScalar(1.4); const wa=-2.0; wb.position.set(Math.sin(wa)*(R0-0.22),T+2.1,Math.cos(wa)*(R0-0.22)); wb.rotation.set(0,wa+Math.PI/2,0); g.add(wb);
  const gor=new T3.Mesh(new T3.BoxGeometry(0.34,0.85,0.1),mat('#7a2a1c')); const ga=-2.55; gor.position.set(Math.sin(ga)*(R0-0.12),T+1.7,Math.cos(ga)*(R0-0.12)); gor.rotation.y=ga; g.add(gor);
  const shd=new T3.Mesh(new T3.CylinderGeometry(0.55,0.55,0.08,14).rotateX(Math.PI/2),mat('#8a6a3a')); const sa2=2.4; shd.position.set(Math.sin(sa2)*(R0-0.15),T+1.9,Math.cos(sa2)*(R0-0.15)); shd.rotation.y=sa2; g.add(shd);
  const boss=new T3.Mesh(new T3.SphereGeometry(0.12,8,6),gold); boss.position.copy(shd.position).multiplyScalar(0.985); boss.position.y=T+1.9; g.add(boss);
  for(let i=0;i<2;i++){ const sp=weaponSpear(2.8,'#b9bec2'); const a=2.7+i*0.12; sp.position.set(Math.sin(a)*(R0-0.25),T+0.1,Math.cos(a)*(R0-0.25)); sp.rotation.z=0.12; g.add(sp); }
  if(kind==='seer'){ for(let i=0;i<6;i++){ const a=-1+i*0.35; const hb=new T3.Mesh(new T3.ConeGeometry(0.14,0.5,5),mat(['#7a8a4a','#a89a5a','#6a5a3a'][i%3])); hb.rotation.x=Math.PI; hb.position.set(Math.sin(a+Math.PI)*(R0-0.5),T+Y_WH-0.4,Math.cos(a+Math.PI)*(R0-0.5)); g.add(hb); }
    const sk=new T3.Mesh(new T3.IcosahedronGeometry(0.22,0),mat('#e2d8c0')); sk.scale.set(1,0.8,1.3); add(sk,1.4,0.2,-2.6); }
  if(kind==='elder'){ const thr=new T3.Mesh(new T3.BoxGeometry(2.2,0.3,1.4),mat('#5a2a1c')); add(thr,0,0.15,-4.1); const pelt=new T3.Mesh(new T3.PlaneGeometry(2.0,1.3).rotateX(-Math.PI/2),mat('#c9a06a')); add(pelt,0,0.025,-2.8); }
}
/* ---- historical wagon-houses (kibitkas): felt over a lattice frame, conical roof with a smoke hole, solid plank wheels ---- */
const TEXC={};
function feltTex(){ if(TEXC.felt) return TEXC.felt; const t=canvasTex(256,256,(x,w,h)=>{ x.fillStyle='#ffffff'; x.fillRect(0,0,w,h);
    for(let i=0;i<900;i++){ const v=200+Math.random()*55|0; x.fillStyle='rgba('+v+','+(v-4)+','+(v-12)+',0.35)'; x.beginPath(); x.arc(Math.random()*w,Math.random()*h,1+Math.random()*5,0,TAU); x.fill(); }
    for(let i=0;i<14;i++){ x.fillStyle='rgba(150,130,100,0.12)'; x.beginPath(); x.ellipse(Math.random()*w,Math.random()*h,10+Math.random()*30,5+Math.random()*12,Math.random()*3,0,TAU); x.fill(); }
    x.strokeStyle='rgba(90,70,50,0.55)'; x.lineWidth=2; for(const yy of [84,170]){ x.beginPath(); x.moveTo(0,yy+Math.random()*4); x.lineTo(w,yy+Math.random()*4); x.stroke(); }
    for(const xx of [60,190]){ x.beginPath(); x.moveTo(xx,0); x.lineTo(xx+6,h); x.stroke(); }
    x.strokeStyle='rgba(70,50,35,0.6)'; x.lineWidth=1; for(const yy of [84,170]) for(let k=0;k<w;k+=8){ x.beginPath(); x.moveTo(k,yy-3); x.lineTo(k+4,yy+3); x.stroke(); } });
  t.wrapS=t.wrapT=T3.RepeatWrapping; TEXC.felt=t; return t; }
function wheelTex(){ if(TEXC.wheel) return TEXC.wheel; TEXC.wheel=canvasTex(256,256,(x,w,h)=>{ const c=w/2;
    x.fillStyle='#5a3c22'; x.fillRect(0,0,w,h);
    const pl=['#6e4a2a','#634226','#76502e']; for(let i=0;i<3;i++){ x.fillStyle=pl[i]; x.fillRect(i*w/3,0,w/3,h); }
    x.strokeStyle='rgba(30,18,10,0.8)'; x.lineWidth=4; for(const xx of [w/3,2*w/3]){ x.beginPath(); x.moveTo(xx,0); x.lineTo(xx,h); x.stroke(); }
    x.strokeStyle='rgba(40,25,14,0.35)'; x.lineWidth=1; for(let i=0;i<40;i++){ const xx=Math.random()*w; x.beginPath(); x.moveTo(xx,0); x.bezierCurveTo(xx+6,h*0.3,xx-6,h*0.6,xx+3,h); x.stroke(); }
    x.fillStyle='#3e2a18'; for(const yy of [c-62,c+50]) x.fillRect(18,yy,w-36,14);
    x.fillStyle='#2a1c10'; for(const yy of [c-55,c+57]) for(let k=30;k<w-20;k+=36){ x.beginPath(); x.arc(k,yy,3,0,TAU); x.fill(); }
    x.strokeStyle='#2e1e12'; x.lineWidth=14; x.beginPath(); x.arc(c,c,c-8,0,TAU); x.stroke();
    x.fillStyle='#3a2616'; x.beginPath(); x.arc(c,c,30,0,TAU); x.fill(); x.fillStyle='#1e140c'; x.beginPath(); x.arc(c,c,12,0,TAU); x.fill(); }); return TEXC.wheel; }
function deckTex(){ if(TEXC.deck) return TEXC.deck; const t=canvasTex(256,256,(x,w,h)=>{ for(let i=0;i<8;i++){ const v=[ '#6a4a2c','#634428','#70502f','#5e4126'][i%4]; x.fillStyle=v; x.fillRect(0,i*32,w,32); x.fillStyle='rgba(20,12,6,0.7)'; x.fillRect(0,i*32,w,2); }
    x.strokeStyle='rgba(30,18,8,0.3)'; for(let i=0;i<50;i++){ const yy=Math.random()*h; x.beginPath(); x.moveTo(0,yy); x.lineTo(w,yy+Math.random()*4-2); x.stroke(); } });
  t.wrapS=t.wrapT=T3.RepeatWrapping; TEXC.deck=t; return t; }
function latticeTex(col){ const t=canvasTex(64,64,(c,w,h)=>{ c.clearRect(0,0,w,h); c.strokeStyle=col||'#8a6a40'; c.lineWidth=5; for(let i=-64;i<128;i+=16){ c.beginPath(); c.moveTo(i,0); c.lineTo(i+64,64); c.stroke(); c.beginPath(); c.moveTo(i+64,0); c.lineTo(i,64); c.stroke(); } });
  t.wrapS=t.wrapT=T3.RepeatWrapping; return t; }
function solidWheel(r,w){ const side=mat('#3e2a18'), face=new T3.MeshStandardMaterial({map:wheelTex(),roughness:0.95}); const m=new T3.Mesh(new T3.CylinderGeometry(r,r,w,20).rotateZ(Math.PI/2),[side,face,face]); return m; }
// a pole from a to b
function poleAB(a,b,r,m){ const d=new V().subVectors(b,a), L=d.length(); const p=new T3.Mesh(new T3.CylinderGeometry(r,r,L,5),m); p.position.copy(a).addScaledVector(d,0.5); p.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize()); return p; }
function bigYurt(x,z,face,felt,bandBg,opts){
  opts=opts||{}; const base=groundH(x,z), Y={x,z,f:face,base,top:base+Y_TOP,hearth:!!opts.hearth,kind:opts.kind||'family',parts:[]}; YURTS.push(Y);
  const chief=opts.kind==='elder';
  const g=new T3.Group(), wood=mat('#5e4026'), dark=mat('#3a281a'), rope=mat('#4a3a28');
  const ft=feltTex().clone(); ft.needsUpdate=true; ft.repeat.set(5,1.2);
  const fm=new T3.MeshStandardMaterial({color:felt,map:ft,roughness:0.78,side:T3.DoubleSide});
  // platform: plank deck on a frame of beams, axles, solid wheels (six under the chief's house, four under the others)
  const dt=deckTex().clone(); dt.needsUpdate=true; dt.repeat.set(3,3);
  const pl=new T3.Mesh(new T3.BoxGeometry(Y_HALF*2,0.3,Y_HALF*2),[wood,wood,new T3.MeshStandardMaterial({map:dt,roughness:0.95}),wood,wood,wood]); pl.position.y=Y_TOP-0.15; g.add(pl);
  for(const s of [-1,1]){ const bm=new T3.Mesh(new T3.BoxGeometry(0.34,0.34,Y_HALF*2+0.6),dark); bm.position.set(s*(Y_HALF-0.6),Y_TOP-0.45,0); g.add(bm); }
  const wz=chief?[-4.6,0,4.6]:[-4.2,4.2], WR=1.2;
  for(const zz of wz){ const ax=new T3.Mesh(new T3.CylinderGeometry(0.16,0.16,Y_HALF*2+1.2,8).rotateZ(Math.PI/2),dark); ax.position.set(0,WR,zz); g.add(ax);
    for(const xx of [-Y_HALF-0.3,Y_HALF+0.3]){ const w=solidWheel(WR,0.34); w.position.set(xx,WR,zz); g.add(w); const hb=new T3.Mesh(new T3.CylinderGeometry(0.24,0.28,0.6,10).rotateZ(Math.PI/2),wood); hb.position.set(xx*1.03,WR,zz); g.add(hb);
      const pin=new T3.Mesh(new T3.BoxGeometry(0.08,0.4,0.08),dark); pin.position.set(xx*1.075,WR,zz); g.add(pin); } }
  // draught pole at the back with the yoke for the oxen lying on the ground (two pairs for a family house, three for the chief)
  { const a=new V(0,Y_TOP-0.5,-Y_HALF+0.2), b=new V(0,0.25,-Y_HALF-6.5); g.add(poleAB(a,b,0.11,wood)); const n=chief?3:2;
    for(let i=0;i<n;i++){ const zz=-Y_HALF-2.2-i*1.9, yy=lerp(a.y,b.y,(2.0+i*1.9)/6.7); const yk=new T3.Mesh(new T3.BoxGeometry(2.4,0.14,0.16),wood); yk.position.set(0,Math.max(0.14,yy-0.05),zz); yk.rotation.z=0.05; g.add(yk);
      for(const s of [-0.75,0.75]){ const bow=new T3.Mesh(new T3.TorusGeometry(0.28,0.04,4,10,Math.PI),dark); bow.position.set(s,Math.max(0.14,yy-0.05),zz); bow.rotation.set(0,0,Math.PI); g.add(bow); } } }
  // railing round the deck: posts, a top rail and low lattice panels, open at the stairs
  { const lt=latticeTex('#5e4026'); const panel=(cx,cz,len,ry)=>{ const tex=lt.clone(); tex.needsUpdate=true; tex.repeat.set(len/0.9,1); const p=new T3.Mesh(new T3.PlaneGeometry(len,0.62),new T3.MeshStandardMaterial({map:tex,transparent:true,alphaTest:0.4,side:T3.DoubleSide,roughness:1}));
      p.position.set(cx,Y_TOP+0.36,cz); p.rotation.y=ry; g.add(p); const rl=new T3.Mesh(new T3.BoxGeometry(len,0.09,0.12),wood); rl.position.set(cx,Y_TOP+0.72,cz); rl.rotation.y=ry; g.add(rl); };
    const E=Y_HALF-0.12; panel(0,-E,E*2,0); panel(-E,0,E*2,Math.PI/2); panel(E,0,E*2,Math.PI/2); panel(-(E+1.4)/2,E,E-1.4,0); panel((E+1.4)/2,E,E-1.4,0);
    for(let i=0;i<=12;i++){ const t=-E+i*(E*2/12); for(const q of [[t,-E],[-E,t],[E,t]].concat(Math.abs(t)>1.3?[[t,E]]:[])){ const po=new T3.Mesh(new T3.BoxGeometry(0.14,0.85,0.14),dark); po.position.set(q[0],Y_TOP+0.42,q[1]); g.add(po); } } }
  // lattice walls (outside: felt, ropes; inside: the lattice shows)
  const wall=new T3.Mesh(new T3.CylinderGeometry(Y_WALL,Y_WALL+0.08,Y_WH,40,1,true,Y_GAP,TAU-2*Y_GAP),fm); wall.position.y=Y_TOP+Y_WH/2; g.add(wall);
  const latT=latticeTex('#8a6a40'); latT.repeat.set(22,2);
  const lat=new T3.Mesh(new T3.CylinderGeometry(Y_WALL-0.08,Y_WALL-0.08,Y_WH-0.1,40,1,true,Y_GAP+0.05,TAU-2*Y_GAP-0.1),new T3.MeshStandardMaterial({map:latT,transparent:true,alphaTest:0.4,side:T3.BackSide,roughness:1})); lat.position.y=Y_TOP+Y_WH/2; g.add(lat);
  for(const hh of [0.35,0.5,0.93]){ const rp=new T3.Mesh(new T3.TorusGeometry(Y_WALL+0.07,0.04,4,48,TAU-2*Y_GAP),rope); rp.rotation.set(Math.PI/2,0,Math.PI/2+Y_GAP); rp.position.y=Y_TOP+Y_WH*hh; g.add(rp); }
  const t=animalFeltTex(bandBg,'#d9a441','#b8443a'); t.wrapS=T3.RepeatWrapping; t.repeat.set(8,1);
  const band=new T3.Mesh(new T3.CylinderGeometry(Y_WALL+0.06,Y_WALL+0.06,0.75,40,1,true,Y_GAP,TAU-2*Y_GAP),new T3.MeshStandardMaterial({map:t,roughness:0.85,side:T3.DoubleSide})); band.position.y=Y_TOP+Y_WH-0.42; g.add(band);
  // conical roof of felt over roof poles, a wooden crown ring as the smoke hole, a felt flap half over it
  const y0=Y_TOP+Y_WH, RH=chief?3.3:2.9, CR=0.85;
  const prof=[[Y_WALL+0.35,-0.25],[Y_WALL*0.82,0.75],[Y_WALL*0.58,1.55],[Y_WALL*0.34,2.25],[CR+0.08,RH-0.04],[CR,RH]].map(q=>new T3.Vector2(q[0],q[1]));
  const rt=feltTex().clone(); rt.needsUpdate=true; rt.repeat.set(6,1);
  const roof=new T3.Mesh(new T3.LatheGeometry(prof,40),new T3.MeshStandardMaterial({color:new T3.Color(felt).multiplyScalar(0.93),map:rt,roughness:0.75,side:T3.DoubleSide})); roof.position.y=y0; g.add(roof);
  const crown=new T3.Mesh(new T3.TorusGeometry(CR,0.11,6,20).rotateX(Math.PI/2),wood); crown.position.y=y0+RH; g.add(crown);
  for(const r of [0,Math.PI/2]){ const cb=new T3.Mesh(new T3.CylinderGeometry(0.05,0.05,CR*2,5).rotateZ(Math.PI/2),wood); cb.rotation.y=r; cb.position.y=y0+RH+0.12; g.add(cb); }
  const flap=new T3.Mesh(new T3.PlaneGeometry(CR*2.2,CR*1.6),fm); flap.rotation.x=-Math.PI/2+0.5; flap.position.set(0,y0+RH+0.25,-CR*0.55); g.add(flap);
  { const pm=[mat('#a0442a'),mat('#8a5a32')]; for(let i=0;i<28;i++){ const a=i/28*TAU; const pa=new V(Math.sin(a)*(Y_WALL-0.12),y0-0.05,Math.cos(a)*(Y_WALL-0.12)), pb=new V(Math.sin(a)*(CR-0.05),y0+RH-0.05,Math.cos(a)*(CR-0.05)); g.add(poleAB(pa,pb,0.045,pm[i%2])); } }
  for(let i=0;i<8;i++){ const a=i/8*TAU+0.2, sa=Math.sin(a), ca=Math.cos(a); for(let k=0;k<prof.length-1;k++){ const A=prof[k], B=prof[k+1]; g.add(poleAB(new V(sa*(A.x+0.05),y0+A.y+0.04,ca*(A.x+0.05)),new V(sa*(B.x+0.05),y0+B.y+0.04,ca*(B.x+0.05)),0.03,rope)); } }
  // door: painted frame and lintel, the felt door flap rolled up
  const dz=Math.cos(Y_GAP)*Y_WALL, dx=Math.sin(Y_GAP)*Y_WALL, red=mat('#a0442a');
  [-dx,dx].forEach(xx=>{ const p=new T3.Mesh(new T3.BoxGeometry(0.24,Y_WH,0.24),red); p.position.set(xx,Y_TOP+Y_WH/2,dz); g.add(p); });
  const lint=new T3.Mesh(new T3.BoxGeometry(dx*2+0.5,0.3,0.26),red); lint.position.set(0,Y_TOP+Y_WH-0.1,dz); g.add(lint);
  const orn=new T3.Mesh(new T3.PlaneGeometry(dx*2+0.4,0.26),new T3.MeshStandardMaterial({map:t,roughness:0.9})); orn.position.set(0,Y_TOP+Y_WH-0.1,dz+0.135); g.add(orn);
  const roll=new T3.Mesh(new T3.CylinderGeometry(0.24,0.24,dx*2,10).rotateZ(Math.PI/2),fm); roll.position.set(0,Y_TOP+Y_WH-0.42,dz+0.2); g.add(roll);
  for(const s of [-1,1]){ const tie=new T3.Mesh(new T3.BoxGeometry(0.04,0.5,0.04),rope); tie.position.set(s*dx*0.7,Y_TOP+Y_WH-0.4,dz+0.42); g.add(tie); }
  // stairs down to the ground
  const rl=Math.hypot(Y_RAMP,Y_TOP), ra=Math.atan2(Y_TOP,Y_RAMP);
  for(const s of [-1.3,1.3]){ const st=new T3.Mesh(new T3.BoxGeometry(0.14,0.32,rl),dark); st.position.set(s,Y_TOP/2-0.05,Y_HALF+Y_RAMP/2); st.rotation.x=ra; g.add(st);
    const hr=new T3.Mesh(new T3.BoxGeometry(0.08,0.08,rl),wood); hr.position.set(s,Y_TOP/2+0.85,Y_HALF+Y_RAMP/2); hr.rotation.x=ra; g.add(hr);
    for(let k=0;k<=3;k++){ const zz=Y_HALF+Y_RAMP*k/3, yy=Y_TOP*(1-k/3); const po=new T3.Mesh(new T3.BoxGeometry(0.08,0.9,0.08),wood); po.position.set(s,yy+0.42,zz); g.add(po); } }
  for(let i=0;i<9;i++){ const k=(i+0.5)/9; const tr=new T3.Mesh(new T3.BoxGeometry(2.5,0.09,Y_RAMP/9+0.06),new T3.MeshStandardMaterial({map:dt,roughness:0.95})); tr.position.set(0,Y_TOP*(1-k)+0.02,Y_HALF+Y_RAMP*k); g.add(tr); }
  // inside: carpets, hides, cushions; felt curtains split the house into two rooms (three for the chief)
  const cTex=canvasTex(128,128,(c,w,h)=>{ c.fillStyle='#7a1e16'; c.fillRect(0,0,w,h); c.strokeStyle='#d9a441'; c.lineWidth=6; c.strokeRect(10,10,w-20,h-20); c.lineWidth=3; c.strokeStyle='#e8dcc0';
    for(let i=0;i<4;i++){ c.beginPath(); c.arc(w/2,h/2,12+i*12,0,TAU); c.stroke(); } c.fillStyle='#2a1d14'; for(let i=0;i<8;i++){ const a=i/8*TAU; c.fillRect(w/2+Math.cos(a)*46-4,h/2+Math.sin(a)*46-4,8,8); } });
  const carpet=new T3.Mesh(new T3.CircleGeometry(Y_WALL-0.2,32).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({map:cTex,roughness:1})); carpet.position.y=Y_TOP+0.01; g.add(carpet);
  const curtain=(x1,z1,x2,z2)=>{ const L=Math.hypot(x2-x1,z2-z1), H=2.7; const ct=feltTex().clone(); ct.needsUpdate=true; ct.repeat.set(L/2,1);
    const c=new T3.Mesh(new T3.PlaneGeometry(L,H),new T3.MeshStandardMaterial({color:bandBg==='#2a1c16'?'#8a3a24':'#9a4a2a',map:ct,roughness:0.9,side:T3.DoubleSide})); c.position.set((x1+x2)/2,Y_TOP+H/2+0.02,(z1+z2)/2); c.rotation.y=Math.atan2(-(z2-z1),x2-x1); g.add(c);
    const bar=poleAB(new V(x1,Y_TOP+H+0.12,z1),new V(x2,Y_TOP+H+0.12,z2),0.05,wood); g.add(bar);
    const trim=new T3.Mesh(new T3.PlaneGeometry(L,0.22),new T3.MeshStandardMaterial({map:t,roughness:0.9,side:T3.DoubleSide})); trim.position.set(c.position.x,Y_TOP+H-0.15,c.position.z); trim.rotation.y=c.rotation.y; g.add(trim);
    Y.parts.push([x1,z1,x2,z2]); };
  const bz=-3.2, wx=Math.sqrt(Y_WALL*Y_WALL-bz*bz)-0.15; curtain(-wx,bz,-1.15,bz); curtain(1.15,bz,wx,bz);
  if(chief){ curtain(-3.4,bz,-3.4,-1.7); curtain(-3.4,-0.3,-3.4,0.9); }
  // hides and leather bags hung on the lattice, chests
  for(let i=0;i<3;i++){ const hide=new T3.Mesh(new T3.CircleGeometry(0.75,7).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:['#a8865a','#7a5a3a','#c9b08a'][i],roughness:1})); hide.scale.set(1.4,1,1); hide.position.set(-1.6+i*1.6,Y_TOP+0.025,1.9+(i%2)*0.5); hide.rotation.y=rand(-0.5,0.5); g.add(hide); }
  for(let i=0;i<7;i++){ const a=-1.9+i*0.55+(i>3?0.9:0); const bag=new T3.Mesh(new T3.SphereGeometry(0.3,8,6),mat(['#7a4a2a','#5a3a22','#8a5a32'][i%3])); bag.scale.set(1,1.35,0.7); bag.position.set(Math.sin(a+Math.PI)*(Y_WALL-0.32),Y_TOP+1.6+(i%2)*0.35,Math.cos(a+Math.PI)*(Y_WALL-0.32)); bag.rotation.y=a; g.add(bag);
    const strap=new T3.Mesh(new T3.BoxGeometry(0.04,0.4,0.04),rope); strap.position.copy(bag.position); strap.position.y+=0.5; g.add(strap); }
  furnish(g,opts.kind||'family');
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}}); carpet.castShadow=false;
  g.position.set(x,base,z); g.rotation.y=face; scene.add(g);
  obstacles.push({x,z,r:Y_HALF*1.25,np:true});
  if(opts.hearth){ const w=yWorld(Y,0,0.4); const f=addFire(w.x,w.z,0.24,{pit:true,smoke:false,lift:Y_TOP}); f.y=Y.top;
    const L=mkPointLight(0xff9a4a,1.6,14,2); L.position.set(w.x,Y.top+1.3,w.z); scene.add(L); }
  Y.crownY=y0+RH; Y.g=g; return Y;
}
/* animal-style appliqué on felt: golden deer with curled legs and griffins, Scythian style */
function animalFeltTex(bg,fg,fg2){ return canvasTex(1024,128,(x,w,h)=>{
  // a felt frieze in the Scythian animal style (after the Pazyryk felts and the Kelermes and Kostromskaya golds):
  // a stag with folded legs and a long spray of antler curls, a panther curled into a ring, a griffin, a horse head; a running-wave border
  x.fillStyle=bg; x.fillRect(0,0,w,h);
  const wave=(y0,dir)=>{ x.strokeStyle=fg2; x.lineWidth=3; x.beginPath(); for(let px=0;px<=w;px+=2){ const t=px/22*Math.PI; const py=y0+Math.sin(t)*4*dir; if(px===0) x.moveTo(px,py); else x.lineTo(px,py); } x.stroke();
    x.fillStyle=fg2; for(let px=11;px<w;px+=44){ x.beginPath(); x.arc(px,y0+dir*1,2.4,0,TAU); x.fill(); } };
  x.fillStyle=fg2; x.fillRect(0,4,w,3); x.fillRect(0,h-7,w,3); wave(14,1); wave(h-15,-1);
  const stag=(ox)=>{ x.save(); x.translate(ox,70); x.fillStyle=fg; x.strokeStyle=fg; x.lineCap='round';
    x.beginPath(); x.moveTo(-58,4); x.bezierCurveTo(-50,-16,10,-18,30,-8); x.bezierCurveTo(40,-4,44,8,36,14); x.bezierCurveTo(10,20,-40,22,-58,12); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(28,-8); x.lineTo(46,-26); x.lineTo(60,-24); x.lineTo(62,-16); x.lineTo(44,-6); x.closePath(); x.fill();
    x.lineWidth=4; x.beginPath(); x.moveTo(46,-26); x.bezierCurveTo(30,-44,-10,-46,-50,-34); x.stroke();
    for(let k=0;k<6;k++){ const ax=40-k*16, ay=-34-Math.sin(k*0.5)*4; x.lineWidth=3; x.beginPath(); x.arc(ax,ay-6,6,Math.PI*0.6,Math.PI*2.2); x.stroke(); }
    x.lineWidth=4; for(const lx of [-40,-14,14]){ x.beginPath(); x.moveTo(lx,14); x.quadraticCurveTo(lx+10,24,lx+18,18); x.stroke(); }
    x.fillStyle=bg; x.beginPath(); x.arc(52,-20,2.5,0,TAU); x.fill(); x.restore(); };
  const panther=(ox)=>{ x.save(); x.translate(ox,64); x.strokeStyle=fg; x.fillStyle=fg; x.lineWidth=11; x.lineCap='round';
    x.beginPath(); x.arc(0,0,26,Math.PI*0.15,Math.PI*1.75); x.stroke(); x.beginPath(); x.arc(22,-14,10,0,TAU); x.fill();
    x.lineWidth=3; x.beginPath(); x.arc(0,0,13,0,TAU); x.stroke(); for(let k=0;k<5;k++){ const a=k/5*TAU; x.beginPath(); x.arc(Math.cos(a)*26,Math.sin(a)*26,3,0,TAU); x.fillStyle=bg; x.fill(); }
    x.fillStyle=fg; for(const a of [0.6,1.6,2.6,3.6]){ x.beginPath(); x.arc(Math.cos(a)*36,Math.sin(a)*36,5,0,TAU); x.fill(); } x.restore(); };
  const griffin=(ox)=>{ x.save(); x.translate(ox,72); x.fillStyle=fg2; x.strokeStyle=fg2; x.lineCap='round';
    x.beginPath(); x.ellipse(0,4,30,11,0,0,TAU); x.fill(); x.beginPath(); x.moveTo(22,-2); x.lineTo(38,-24); x.lineTo(50,-22); x.lineTo(46,-14); x.lineTo(40,-12); x.lineTo(30,4); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(40,-24); x.lineTo(36,-36); x.lineTo(44,-28); x.fill(); x.lineWidth=4; for(let k=0;k<4;k++){ x.beginPath(); x.moveTo(-6+k*6,-4); x.quadraticCurveTo(-22+k*6,-34,-38+k*8,-30); x.stroke(); }
    x.lineWidth=4; for(const lx of [-18,14]){ x.beginPath(); x.moveTo(lx,12); x.lineTo(lx+2,26); x.stroke(); } x.beginPath(); x.moveTo(-28,4); x.quadraticCurveTo(-44,-4,-40,-16); x.stroke(); x.restore(); };
  const horse=(ox)=>{ x.save(); x.translate(ox,68); x.fillStyle=fg; x.beginPath(); x.moveTo(-14,26); x.quadraticCurveTo(-18,-6,4,-22); x.lineTo(20,-14); x.lineTo(24,-2); x.lineTo(12,0); x.quadraticCurveTo(6,14,10,26); x.closePath(); x.fill();
    x.strokeStyle=fg2; x.lineWidth=3; for(let k=0;k<5;k++){ x.beginPath(); x.moveTo(-14+k*1,-4+k*6); x.lineTo(-22,-8+k*6); x.stroke(); } x.fillStyle=bg; x.beginPath(); x.arc(8,-12,2.5,0,TAU); x.fill(); x.restore(); };
  for(let i=0;i<4;i++){ const ox=i*256; stag(ox+80); if(i%2) griffin(ox+200); else panther(ox+200); if(i===3) horse(ox+236); }
  for(let i=0;i<8;i++){ x.fillStyle=fg2; x.beginPath(); const px=i*128+128-2; x.moveTo(px,40); x.lineTo(px+5,64); x.lineTo(px,88); x.lineTo(px-5,64); x.closePath(); x.fill(); } }); }
const FELT=['#5a4434','#6e4a2e','#8a5a2a','#a87a3e','#54443a','#7a5434','#7a6a52'];
/* the wagon fortress and the family wagons: kibitkas on four or six solid wheels, felt houses on top
   (an arched felt hood, a little round felt house, or a square felt house with a gable roof), all instanced */
const COVER_GEO=new T3.CylinderGeometry(1.15,1.15,4,10,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateY(Math.PI/2);
function wagonHomes(list){
  const parts={plat:[],board:[],wheel:[],hub:[],axle:[],cover:[],hoop:[],drum:[],dome:[],wall:[],roof:[],door:[],shaft:[],yoke:[],band:[],step:[],crown:[],dband:[]};
  const o=new T3.Object3D(), W=new T3.Matrix4();
  const put=(arr,px,py,pz,rx,ry,rz,sx,sy,sz,col)=>{ o.position.set(px,py,pz); o.rotation.set(rx||0,ry||0,rz||0); o.scale.set(sx||1,sy||1,sz||1); o.updateMatrix(); arr.push({m:new T3.Matrix4().multiplyMatrices(W,o.matrix),c:col}); };
  for(const sp of list){ const y=groundH(sp.x,sp.z), WS=sp.ws||1.3; W.compose(new V(sp.x,y,sp.z),new T3.Quaternion().setFromEuler(new T3.Euler(0,sp.rot,0)),new V(WS,WS,WS));
    const L=sp.L, felt=new T3.Color(FELT[(Math.random()*FELT.length)|0]).lerp(new T3.Color(sp.light?'#ece4d4':'#b8aa90'),sp.light?0.75:0.35).multiplyScalar(rand(0.88,1.06));
    put(parts.plat,0,0.95,0,0,0,0,1,1,L); put(parts.board,1.27,1.2,0,0,0,0,1,1,L); put(parts.board,-1.27,1.2,0,0,0,0,1,1,L);
    const wz=sp.six?[-L/2+0.95,0,L/2-0.95]:[-L/2+0.95,L/2-0.95];
    wz.forEach(zz=>{ put(parts.axle,0,0.62,zz); [-1.45,1.45].forEach(xx=>{ put(parts.wheel,xx,0.62,zz); put(parts.hub,xx*1.08,0.62,zz); }); });
    if(sp.type==='dome'){ const ez=(L-0.2)/2.76; put(parts.drum,0,1.86,0,0,0,0,1.06,1.1,ez,felt); if(sp.band) put(parts.dband,0,2.35,0,0,0,0,1.07,1,ez); put(parts.dome,0,2.65,0,0,0,0,1.02,1.2,L/3.1,felt); put(parts.crown,0,4.15,0); put(parts.door,-1.44,1.72,0,0,0,0,1,1,1); }
    else if(sp.type==='house'){ put(parts.wall,0,1.81,0,0,0,0,1,1,L-0.4,felt); put(parts.roof,0,2.97,0,0,0,0,1.06,0.55,L-0.1,felt.clone().multiplyScalar(0.92)); put(parts.door,-1.27,1.72,0,0,0,0,1,1,1); if(sp.band) put(parts.band,-1.275,2.3,0,0,-Math.PI/2,0,(L-1.2)/4,0.7,1); }
    else { put(parts.cover,0,1.06,0,0,0,0,1.15,1.4,(L-0.3)/4,felt); for(const zz of [-L/2+0.6,0,L/2-0.6]) put(parts.hoop,0,1.06,zz*0.95,0,0,0,1.15,1.4,1); put(parts.door,0,1.7,L/2-0.12,0,Math.PI/2,0,1,1,1); if(sp.band) put(parts.band,-1.33,1.9,0,0,-Math.PI/2,0,(L-1)/4,1,1); }
    if(sp.type!=='arch') put(parts.step,-1.7,0.48,0,0,0,0.5);
    // the draught pole, turned in and resting on the ground, with the yoke for two pairs of oxen
    if(!sp.yoked){ put(parts.shaft,0.95,0.5,L/2+0.95,0.22,0.75,0); put(parts.yoke,0.95+1.2,0.12,L/2+0.95+1.3,0,0.75+Math.PI/2,0); }
    if(sp.ring) CAMP_WAGONS.push({x:sp.x,z:sp.z,a:sp.a,top:(sp.type==='dome'?4.2:sp.type==='house'?3.6:2.65)*WS});
    const fx=Math.sin(sp.rot), fz=Math.cos(sp.rot); obstacles.push({x:sp.x,z:sp.z,r:2.3},{x:sp.x+fx*L*WS*0.3,z:sp.z+fz*L*WS*0.3,r:2.2},{x:sp.x-fx*L*WS*0.3,z:sp.z-fz*L*WS*0.3,r:2.2}); }
  const wood=new T3.MeshStandardMaterial({color:'#5e4026',roughness:0.95,flatShading:true}), dark=new T3.MeshStandardMaterial({color:'#3a281a',roughness:1,flatShading:true});
  const feltM=new T3.MeshStandardMaterial({color:'#ffffff',map:feltTex(),roughness:0.8,side:T3.DoubleSide});
  const wheelFace=new T3.MeshStandardMaterial({map:wheelTex(),color:'#9a8a7c',roughness:0.95}), wheelM=[dark,wheelFace,wheelFace];
  const bandT=animalFeltTex('#2a1c16','#d9a441','#b8443a'); bandT.wrapS=T3.RepeatWrapping;
  const G_={plat:[new T3.BoxGeometry(2.62,0.2,1),wood],board:[new T3.BoxGeometry(0.1,0.32,1),wood],axle:[new T3.CylinderGeometry(0.08,0.08,3.1,6).rotateZ(Math.PI/2),dark],
    wheel:[new T3.CylinderGeometry(0.62,0.62,0.16,16).rotateZ(Math.PI/2),wheelM],hub:[new T3.CylinderGeometry(0.13,0.16,0.3,8).rotateZ(Math.PI/2),wood],
    cover:[COVER_GEO,feltM],hoop:[new T3.TorusGeometry(1.17,0.035,4,12,Math.PI),new T3.MeshStandardMaterial({color:'#4a3a28',roughness:1})],
    drum:[new T3.CylinderGeometry(1.35,1.38,1.45,16),feltM],dome:[new T3.ConeGeometry(1.55,1.25,16,1,true).translate(0,0.625,0),feltM],crown:[new T3.TorusGeometry(0.2,0.05,4,8).rotateX(Math.PI/2),wood],
    wall:[new T3.BoxGeometry(2.5,1.5,1),feltM],roof:[new T3.CylinderGeometry(1.5,1.5,1,3).rotateX(-Math.PI/2),feltM],
    door:[new T3.BoxGeometry(0.06,1.3,0.8),new T3.MeshStandardMaterial({color:'#5a2418',roughness:1})],step:[new T3.BoxGeometry(0.7,0.1,0.8),wood],
    shaft:[new T3.CylinderGeometry(0.06,0.08,3.4,5).rotateX(Math.PI/2),wood],yoke:[new T3.BoxGeometry(2.2,0.12,0.14),wood],
    band:[new T3.PlaneGeometry(4,0.5),new T3.MeshStandardMaterial({map:bandT,roughness:1,side:T3.DoubleSide})],
    dband:[new T3.CylinderGeometry(1.36,1.36,0.42,24,1,true),new T3.MeshStandardMaterial({map:(()=>{ const t=animalFeltTex('#5a1e16','#d9a441','#e8dcc0'); t.wrapS=T3.RepeatWrapping; t.repeat.set(2,1); return t; })(),roughness:0.9,side:T3.DoubleSide})]};
  for(const k in parts){ const lst=parts[k]; if(!lst.length) continue; const im=new T3.InstancedMesh(G_[k][0],G_[k][1],lst.length);
    lst.forEach((p,i)=>{ im.setMatrixAt(i,p.m); if(p.c) im.setColorAt(i,p.c); }); im.castShadow=k!=='band'&&k!=='door'&&k!=='dband'; im.receiveShadow=true; chunkStatic(im); } }
function buildWagenburg(R,gaps){
  const spots=[]; let a=0;
  while(a<TAU-0.01){ const six=Math.random()<0.4, L=six?5.6:4.3, WS=1.3, da=(L*WS+1.5)/R; const mid=a+da/2;
    if(!gaps.some(g=>Math.abs(angDiff(mid,g[0]))<g[1]+da*0.5)){ const r=Math.random(); spots.push({a:mid,L,six,ws:WS,ring:true,type:r<0.4?'arch':r<0.7?'dome':'house',band:Math.random()<0.6,light:Math.random()<0.4,x:CAMP.x+Math.sin(mid)*R,z:CAMP.z+Math.cos(mid)*R,rot:mid+Math.PI/2+rand(-0.04,0.04)}); }
    a+=da; }
  wagonHomes(spots);
  // the gaps between wagons are stuffed with thorn and brushwood: a rampart riders cannot break through
  const brush=[]; const o=new T3.Object3D();
  for(let i=0;i<spots.length;i++){ const A=spots[i], B=spots[(i+1)%spots.length]; if(angDiff(A.a,B.a)>(A.L+B.L)*1.3/R+0.05) continue;
    const ea=A.a+(A.L*1.3/2-0.3)/R, eb=B.a-(B.L*1.3/2-0.3)/R; const x1=CAMP.x+Math.sin(ea)*R, z1=CAMP.z+Math.cos(ea)*R, x2=CAMP.x+Math.sin(eb)*R, z2=CAMP.z+Math.cos(eb)*R;
    for(const t of [0.12,0.5,0.88]){ const bx=lerp(x1,x2,t)+rand(-0.3,0.3), bz=lerp(z1,z2,t)+rand(-0.3,0.3), sc=rand(0.9,1.35); o.position.set(bx,groundH(bx,bz)-0.05,bz); o.rotation.set(0,rand(0,TAU),0); o.scale.set(sc,sc*rand(0.85,1.15),sc); o.updateMatrix(); brush.push({m:o.matrix.clone(),c:new T3.Color().setHSL(rand(0.07,0.12),rand(0.25,0.4),rand(0.2,0.3))}); }
    obstacles.push({x:(x1+x2)/2,z:(z1+z2)/2,r:Math.max(1.2,Math.hypot(x2-x1,z2-z1)*0.55)}); }
  const brushGeo=(function(){ const pos=[], nrm=[]; const m=new T3.Matrix4(), q=new T3.Quaternion(), e=new T3.Euler();
    for(let i=0;i<26;i++){ const L=rand(0.8,2.0), r=rand(0.025,0.07); let geo=new T3.CylinderGeometry(r*0.6,r,L,4); e.set(rand(-1.3,1.3),rand(0,TAU),rand(-1.3,1.3)); q.setFromEuler(e); m.compose(new V(rand(-0.7,0.7),rand(0.15,0.75),rand(-0.45,0.45)),q,new V(1,1,1)); geo.applyMatrix4(m); if(geo.index) geo=geo.toNonIndexed(); pos.push(...geo.attributes.position.array); nrm.push(...geo.attributes.normal.array); }
    for(let i=0;i<5;i++){ let geo=new T3.IcosahedronGeometry(rand(0.3,0.5),0); m.compose(new V(rand(-0.6,0.6),rand(0.25,0.5),rand(-0.3,0.3)),q.setFromEuler(e.set(0,rand(0,3),0)),new V(1.4,0.8,1)); geo.applyMatrix4(m); if(geo.index) geo=geo.toNonIndexed(); pos.push(...geo.attributes.position.array); nrm.push(...geo.attributes.normal.array); }
    const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new T3.Float32BufferAttribute(nrm,3)); return g; })();
  BRUSH_GEO=brushGeo;
  if(brush.length){ const im=new T3.InstancedMesh(brushGeo,new T3.MeshStandardMaterial({color:'#ffffff',roughness:1,flatShading:true}),brush.length); brush.forEach((p,i)=>{ im.setMatrixAt(i,p.m); im.setColorAt(i,p.c); }); im.castShadow=true; im.receiveShadow=true; chunkStatic(im); } }
let BRUSH_GEO=null;
/* the rich families' wagon-yurts: big felt domes on six-wheel platforms, with animal appliqué */
function wagonYurt(x,z,face,felt,bandBg){
  const g=new T3.Group(), wood=mat('#5e4026'), dark=mat('#3a281a'), fm=mat(felt);
  const pl=new T3.Mesh(new T3.BoxGeometry(4.4,0.26,6),wood); pl.position.y=1.32; g.add(pl);
  for(const zz of [-2.1,0,2.1]) for(const xx of [-2.3,2.3]){ const w=new T3.Mesh(new T3.CylinderGeometry(0.86,0.86,0.22,14).rotateZ(Math.PI/2),dark); w.position.set(xx,0.86,zz); g.add(w); }
  const drum=new T3.Mesh(new T3.CylinderGeometry(2.05,2.15,1.3,16),fm); drum.position.y=2.1; g.add(drum);
  const t=animalFeltTex(bandBg,'#d9a441','#b8443a'); t.wrapS=T3.RepeatWrapping; t.repeat.set(3,1);
  const band=new T3.Mesh(new T3.CylinderGeometry(2.17,2.17,0.55,24,1,true),new T3.MeshStandardMaterial({map:t,roughness:1})); band.position.y=2.25; g.add(band);
  const dome=new T3.Mesh(new T3.SphereGeometry(2.15,16,8,0,TAU,0,Math.PI/2),fm); dome.scale.y=0.8; dome.position.y=2.75; g.add(dome);
  const ring=new T3.Mesh(new T3.TorusGeometry(0.42,0.08,5,12).rotateX(Math.PI/2),wood); ring.position.y=4.45; g.add(ring);
  const door=new T3.Mesh(new T3.BoxGeometry(1.0,1.15,0.08),mat('#7a2a1c')); door.position.set(0,2.05,2.12); g.add(door);
  const step=new T3.Mesh(new T3.BoxGeometry(1.0,0.12,0.9),wood); step.position.set(0,0.7,3.3); step.rotation.x=0.5; g.add(step);
  const sh=new T3.Mesh(new T3.CylinderGeometry(0.07,0.09,3.8,5).rotateX(Math.PI/2),wood); sh.position.set(0,0.62,4.6); sh.rotation.x=-0.25; g.add(sh);
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  g.position.set(x,groundH(x,z),z); g.rotation.y=face; g.userData.landmark=true; scene.add(g); obstacles.push({x,z,r:3.2},{x:x+Math.sin(face)*2.4,z:z+Math.cos(face)*2.4,r:1.6},{x:x-Math.sin(face)*2.4,z:z-Math.cos(face)*2.4,r:1.6}); return g;
}
/* light tents on poles for the warriors and the youth */
function poleTent(x,z,face,col){
  const g=new T3.Group(); const c=new T3.Mesh(new T3.ConeGeometry(1.75,2.5,9,1,true),new T3.MeshStandardMaterial({color:col,roughness:1,side:T3.DoubleSide,flatShading:true})); c.position.y=1.25; g.add(c);
  const pm=mat('#5a3e26'); for(let i=0;i<5;i++){ const a=i/5*TAU; const p=new T3.Mesh(new T3.CylinderGeometry(0.03,0.04,3.3,4),pm); p.position.set(Math.sin(a)*0.45,1.6,Math.cos(a)*0.45); p.rotation.set(Math.cos(a)*0.33,0,-Math.sin(a)*0.33); g.add(p); }
  const d=new T3.Mesh(new T3.PlaneGeometry(0.7,1.05).translate(0,0.52,0),mat('#2a1d14')); d.position.set(0,0.02,1.79); d.rotation.x=-0.61; g.add(d);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.scale.setScalar(2.2); g.position.set(x,groundH(x,z),z); g.rotation.y=face; scene.add(g); obstacles.push({x,z,r:3.8}); return g;
}
/* a big Scythian bronze cauldron on a tall conical foot, with two upright handles */
function bronzeCauldron(x,z,sc){
  const g=new T3.Group(), br=new T3.MeshStandardMaterial({color:'#9a6a3a',metalness:0.75,roughness:0.38,flatShading:true});
  const foot=new T3.Mesh(new T3.CylinderGeometry(0.16,0.42,0.75,10),br); foot.position.y=0.37; g.add(foot);
  const bowl=new T3.Mesh(new T3.SphereGeometry(0.72,14,8,0,TAU,Math.PI*0.42,Math.PI*0.58),new T3.MeshStandardMaterial({color:'#9a6a3a',metalness:0.75,roughness:0.38,flatShading:true,side:T3.DoubleSide})); bowl.position.y=1.38; g.add(bowl);
  const stew=new T3.Mesh(new T3.CircleGeometry(0.66,14).rotateX(-Math.PI/2),mat('#6a4a2a')); stew.position.y=1.12; g.add(stew);
  [-1,1].forEach(sg=>{ const h=new T3.Mesh(new T3.TorusGeometry(0.16,0.04,5,10,Math.PI),br); h.position.set(sg*0.5,1.36,0); h.rotation.y=Math.PI/2; g.add(h); const k=new T3.Mesh(new T3.SphereGeometry(0.05,6,4),br); k.position.set(sg*0.5,1.53,0); g.add(k); });
  g.scale.setScalar(sc||1); g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:0.8*(sc||1)}); return g;
}
/* sacrificial place: a square brushwood stack with an iron akinakes driven into it */
function altar(x,z){
  const g=new T3.Group(), bw=mat('#6a4e30'), bw2=mat('#8a6a42');
  // a small sanctuary in the Scythian manner: a heap of brushwood with a flat top and an iron akinakes planted in it, a ring of stones, a bowl for the oath
  const core=new T3.Mesh(new T3.CylinderGeometry(0.75,1.15,0.7,9),bw); core.position.y=0.35; g.add(core);
  if(BRUSH_GEO){ const bm=new T3.MeshStandardMaterial({color:'#6a5236',roughness:1,flatShading:true}); for(let i=0;i<9;i++){ const a=i/9*TAU+rand(-0.2,0.2), r=rand(0.55,0.95), b=new T3.Mesh(BRUSH_GEO,bm); b.position.set(Math.sin(a)*r,rand(0,0.15),Math.cos(a)*r); b.rotation.y=rand(0,TAU); b.scale.setScalar(rand(0.55,0.75)); g.add(b); } }
  const top=new T3.Mesh(new T3.CylinderGeometry(0.78,0.78,0.08,9),bw2); top.position.y=0.72; g.add(top);
  for(let i=0;i<11;i++){ const a=i/11*TAU, st=new T3.Mesh(new T3.DodecahedronGeometry(rand(0.14,0.22),0),mat('#8a8070')); st.position.set(Math.sin(a)*1.55,0.08,Math.cos(a)*1.55); st.rotation.set(rand(0,3),rand(0,3),0); g.add(st); }
  const bowl=new T3.Mesh(new T3.SphereGeometry(0.16,10,6,0,TAU,Math.PI/2,Math.PI/2),new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.75,roughness:0.3,side:T3.DoubleSide})); bowl.position.set(0.4,0.92,0.2); bowl.rotation.x=Math.PI; g.add(bowl);
  const iron=new T3.MeshStandardMaterial({color:'#8a9096',metalness:0.85,roughness:0.3});
  const bl=new T3.Mesh(new T3.BoxGeometry(0.09,0.95,0.02),iron); bl.position.y=1.2; g.add(bl);
  const gd=new T3.Mesh(new T3.BoxGeometry(0.3,0.06,0.07),iron); gd.position.y=1.68; g.add(gd);
  const hd=new T3.Mesh(new T3.CylinderGeometry(0.035,0.035,0.3,6),mat('#3a2414')); hd.position.y=1.86; g.add(hd);
  const pm=new T3.Mesh(new T3.BoxGeometry(0.22,0.06,0.06),iron); pm.position.y=2.02; g.add(pm);
  const cloth=new T3.Mesh(new T3.PlaneGeometry(0.5,0.25),new T3.MeshStandardMaterial({color:'#9a2a1c',side:T3.DoubleSide})); cloth.position.set(0.02,1.6,0.05); g.add(cloth);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); g.rotation.y=0.6; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:1.4}); return g;
}
/* a vertical loom with a half-woven striped cloth */
function loom(x,z,face){
  const g=new T3.Group(), w=mat('#5a3e26');
  [-0.8,0.8].forEach(xx=>{ const p=new T3.Mesh(new T3.CylinderGeometry(0.05,0.06,2.3,5),w); p.position.set(xx,1.15,0); g.add(p); });
  [2.15,0.35].forEach(yy=>{ const b=new T3.Mesh(new T3.CylinderGeometry(0.04,0.04,1.8,5).rotateZ(Math.PI/2),w); b.position.y=yy; g.add(b); });
  const t=canvasTex(64,128,(c,W2,H2)=>{ c.fillStyle='rgba(232,220,192,0.55)'; for(let i=0;i<W2;i+=3) c.fillRect(i,0,1,H2);
    const cols=['#8e2f22','#d9a441','#2a1d14','#e8dcc0','#30508f']; for(let y=H2*0.45;y<H2;y+=6){ c.fillStyle=cols[((y/6)|0)%cols.length]; c.fillRect(0,y,W2,5); } });
  const cl=new T3.Mesh(new T3.PlaneGeometry(1.55,1.75),new T3.MeshStandardMaterial({map:t,transparent:true,alphaTest:0.1,side:T3.DoubleSide,roughness:1})); cl.position.y=1.25; g.add(cl);
  for(let i=0;i<6;i++){ const wt=new T3.Mesh(new T3.SphereGeometry(0.05,5,4),mat('#7a6a5a')); wt.position.set(-0.7+i*0.28,0.28,0.02); g.add(wt); }
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); g.rotation.y=face; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:0.9}); return g;
}
/* a horse-gear corner: a soft Scythian saddle with its felt cloth on a trestle, a bridle with gold cheek-plates on a peg post,
   and a fresh hide laced into a drying frame */
let HIDE_TEX=null, SADDLE_TEX=null;
function harnessRack(x,z,face){
  const g=new T3.Group(), w=mat('#5a3e26'), lea=mat('#6a3a20'), gold=new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.8,roughness:0.3});
  // trestle: two crossed-leg supports and a log
  for(const xx of [-1.75,-0.35]) for(const s of [-1,1]){ const l=poleAB(new V(xx,0,s*0.4),new V(xx,1.0,-s*0.12),0.05,w); g.add(l); }
  const log=new T3.Mesh(new T3.CylinderGeometry(0.08,0.09,1.8,7).rotateZ(Math.PI/2),w); log.position.set(-1.05,0.92,0); g.add(log);
  // the saddle: two stuffed felt cushions with raised pommels, over a red felt cloth with an animal frieze hanging down both sides
  if(!SADDLE_TEX) SADDLE_TEX=animalFeltTex('#8e2f22','#d9a441','#e8dcc0');
  const clothM=new T3.MeshStandardMaterial({map:SADDLE_TEX,roughness:0.95,side:T3.DoubleSide});
  for(const s of [-1,1]){ const c=new T3.Mesh(new T3.PlaneGeometry(1.15,0.62),clothM); c.position.set(-1.05,0.7,s*0.24); c.rotation.x=-s*0.3; g.add(c); }
  const cush=new T3.MeshStandardMaterial({color:'#c9a77a',roughness:1,flatShading:true});
  for(const s of [-1,1]){ const k=new T3.Mesh(new T3.SphereGeometry(0.5,10,6),cush); k.scale.set(1,0.22,0.36); k.position.set(-1.05,1.0,s*0.15); k.rotation.x=s*0.4; g.add(k); }
  for(const e of [-1,1]){ const pm=new T3.Mesh(new T3.SphereGeometry(0.14,8,6),cush); pm.scale.set(0.8,1,1.4); pm.position.set(-1.05+e*0.44,1.08,0); g.add(pm); const gp=new T3.Mesh(new T3.CylinderGeometry(0.06,0.06,0.015,10).rotateX(Math.PI/2),gold); gp.position.set(-1.05+e*0.52,1.1,0); gp.rotation.y=Math.PI/2; g.add(gp); }
  for(let i=0;i<5;i++){ const pd=new T3.Mesh(new T3.ConeGeometry(0.04,0.1,5),gold); pd.rotation.x=Math.PI; pd.position.set(-1.5+i*0.22,0.38,0.33); g.add(pd); const pd2=pd.clone(); pd2.position.z=-0.33; g.add(pd2); }
  // girth strap hanging loose
  const gs=new T3.Mesh(new T3.BoxGeometry(0.07,0.7,0.015),lea); gs.position.set(-0.75,0.55,0.36); gs.rotation.x=0.2; g.add(gs);
  // peg post with a bridle: headstall straps, browband, bit rings, gold S-shaped cheek plates, the reins looping down
  const post=new T3.Mesh(new T3.CylinderGeometry(0.06,0.07,1.9,6),w); post.position.set(0.35,0.95,0); g.add(post);
  const peg=new T3.Mesh(new T3.CylinderGeometry(0.03,0.03,0.3,5).rotateX(Math.PI/2),w); peg.position.set(0.35,1.7,0.15); g.add(peg);
  const strap=(ax,ay,bx,by,zz)=>{ const m=poleAB(new V(ax,ay,zz),new V(bx,by,zz),0.018,lea); g.add(m); };
  const bz=0.26; strap(0.22,1.72,0.2,1.2,bz); strap(0.48,1.72,0.5,1.2,bz); strap(0.2,1.45,0.5,1.45,bz+0.01); strap(0.22,1.72,0.48,1.72,bz);
  for(const xx of [0.2,0.5]){ const cp=new T3.Mesh(new T3.TorusGeometry(0.06,0.014,4,10,Math.PI*1.2),gold); cp.position.set(xx,1.2,bz+0.02); cp.rotation.z=xx<0.3?0.6:2.6; g.add(cp); const rg=new T3.Mesh(new T3.TorusGeometry(0.045,0.01,4,10),mat('#6a6a70')); rg.position.set(xx,1.12,bz+0.02); g.add(rg); }
  const rein=new T3.Mesh(new T3.TorusGeometry(0.35,0.015,4,16,Math.PI),lea); rein.rotation.z=Math.PI; rein.position.set(0.35,1.12,bz+0.02); g.add(rein);
  const phal=new T3.Mesh(new T3.CylinderGeometry(0.07,0.07,0.015,12).rotateX(Math.PI/2),gold); phal.position.set(0.35,1.6,bz+0.03); g.add(phal);
  // a fresh hide laced into a pole frame to dry
  const fx=1.75, fw=1.5, fh=1.5, fy=0.35;
  for(const xx of [fx-fw/2,fx+fw/2]){ const p=new T3.Mesh(new T3.CylinderGeometry(0.05,0.06,fy+fh+0.35,5),w); p.position.set(xx,(fy+fh+0.35)/2,0); g.add(p); }
  for(const yy of [fy,fy+fh]){ const p=new T3.Mesh(new T3.CylinderGeometry(0.04,0.04,fw+0.3,5).rotateZ(Math.PI/2),w); p.position.set(fx,yy,0); g.add(p); }
  if(!HIDE_TEX) HIDE_TEX=canvasTex(128,128,(c,W,H)=>{ c.fillStyle='#9a7048'; c.fillRect(0,0,W,H); for(let i=0;i<500;i++){ c.fillStyle=Math.random()<0.5?'rgba(70,45,25,0.18)':'rgba(200,160,110,0.18)'; c.fillRect(Math.random()*W,Math.random()*H,2,2); } const gr=c.createRadialGradient(64,64,10,64,64,70); gr.addColorStop(0,'rgba(220,190,140,0.35)'); gr.addColorStop(1,'rgba(60,35,20,0.4)'); c.fillStyle=gr; c.fillRect(0,0,W,H); });
  const sh=new T3.Shape(), pts=[[0,0.62],[0.18,0.55],[0.3,0.66],[0.36,0.5],[0.42,0.2],[0.58,0.08],[0.46,-0.05],[0.4,-0.35],[0.5,-0.58],[0.3,-0.5],[0.1,-0.6],[0,-0.68]];
  const all=pts.concat(pts.slice(1,-1).reverse().map(q=>[-q[0],q[1]])); sh.moveTo(all[0][0],all[0][1]); for(const q of all.slice(1)) sh.lineTo(q[0],q[1]);
  const hg=new T3.ShapeGeometry(sh); hg.computeBoundingBox(); const bb=hg.boundingBox, uv=hg.attributes.uv, ps=hg.attributes.position; for(let i=0;i<uv.count;i++) uv.setXY(i,(ps.getX(i)-bb.min.x)/(bb.max.x-bb.min.x),(ps.getY(i)-bb.min.y)/(bb.max.y-bb.min.y));
  const hide=new T3.Mesh(hg,new T3.MeshStandardMaterial({map:HIDE_TEX,roughness:1,side:T3.DoubleSide})); hide.scale.set(1.05,1.0,1); hide.position.set(fx,fy+fh/2,0.02); g.add(hide);
  for(const q of [[0.3,0.66],[0.58,0.08],[0.5,-0.58],[-0.3,0.66],[-0.58,0.08],[-0.5,-0.58],[0,0.62],[0,-0.68]]){ const hx=fx+q[0]*1.05, hy=fy+fh/2+q[1]; const tx=Math.abs(q[0])>0.2?fx+Math.sign(q[0])*fw/2:hx, ty=Math.abs(q[0])>0.2?hy:(q[1]>0?fy+fh:fy); g.add(poleAB(new V(hx,hy,0.02),new V(tx,ty,0.02),0.008,mat('#c8b48a'))); }
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); g.rotation.y=face; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g);
  for(const lx of [-1.05,0.35,1.75]) obstacles.push({x:x+Math.cos(face)*lx,z:z-Math.sin(face)*lx,r:0.75}); return g;
}
/* family wagons inside the ring, their hearths and work places; a horse line; holy places outside */
const TETHER=[];
function familyWagons(R){
  const skip=[[0.84,0.32],[2.27,0.32],[4.03,0.32],[6.0,0.32],[0,0.2],[Math.PI,0.2],[1.72,0.2],[2.75,0.07],[5.5,0.07],[1.45,0.07],[4.75,0.07],[0.28,0.16]];
  const list=[], spots=[]; let a=0.05, k=0;
  while(a<TAU){ const six=Math.random()<0.25, L=six?5.2:4.0, WS=1.2, da=(L*WS+rand(1.2,3.5))/R; const mid=a+da/2;
    if(!skip.some(q=>Math.abs(angDiff(mid,q[0]))<q[1]+da*0.45)){ const rr=R+rand(-1.2,1.2), r=Math.random(); const sp={a:mid,L,six,ws:WS,x:CAMP.x+Math.sin(mid)*rr,z:CAMP.z+Math.cos(mid)*rr,rot:mid+Math.PI/2+rand(-0.08,0.08),type:r<0.35?'arch':r<0.65?'dome':'house',band:Math.random()<0.6,light:Math.random()<0.5}; list.push(sp); spots.push(sp); }
    a+=da; if(k++%3===2) a+=rand(0.05,0.12); }
  wagonHomes(list);
  // in front of every second or third wagon: a family hearth, a tripod with a cauldron, sacks, hides pegged out to dry, a rolled felt
  spots.forEach((sp,i)=>{ const inx=CAMP.x+Math.sin(sp.a)*(R-5), inz=CAMP.z+Math.cos(sp.a)*(R-5), t=Math.cos(sp.a), u=-Math.sin(sp.a);
    if(i%3===0){ addFire(inx,inz,0.22,{small:true,smoke:true}); obstacles.push({x:inx,z:inz,r:0.8}); if(i%6===0) prop.cauldron(inx+t*1.8,inz+u*1.8); }
    else if(i%3===1){ prop.sack(inx+rand(-1,1),inz+rand(-1,1)); if(Math.random()<0.5) prop.sack(inx+rand(-1,1),inz+rand(-1,1)); }
    else { const hide=new T3.Mesh(new T3.CircleGeometry(0.8,7).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:['#a8865a','#8a6a4a','#c9b08a'][i%3],roughness:1})); hide.scale.set(1.4,1,1); hide.position.set(inx,groundH(inx,inz)+0.03,inz); hide.rotation.y=sp.a; hide.receiveShadow=true; scene.add(hide);
      for(let p=0;p<4;p++){ const pg=new T3.Mesh(new T3.CylinderGeometry(0.02,0.02,0.25,4),mat('#4a3020')); const pa=p/4*TAU+0.4; pg.position.set(inx+Math.cos(pa+sp.a)*1.05,groundH(inx,inz)+0.1,inz+Math.sin(pa+sp.a)*0.75); scene.add(pg); }
      const fr=new T3.Mesh(new T3.CylinderGeometry(0.28,0.28,1.6,10).rotateZ(Math.PI/2),new T3.MeshStandardMaterial({color:'#d8ccb4',map:feltTex(),roughness:0.9})); fr.position.set(inx+t*2,groundH(inx+t*2,inz+u*2)+0.28,inz+u*2); fr.rotation.y=sp.a; fr.castShadow=true; scene.add(fr); } });
  // a horse line: a hitching rail by the north gate with saddled horses
  { const a=0.28, rr=R+0.5, x=CAMP.x+Math.sin(a)*rr, z=CAMP.z+Math.cos(a)*rr, tx=Math.cos(a), tz=-Math.sin(a), wd=mat('#5a3e26'), g=new T3.Group();
    for(const s of [-4.5,4.5]){ const po=new T3.Mesh(new T3.CylinderGeometry(0.09,0.11,1.5,6),wd); po.position.set(s,0.75,0); g.add(po); } const bar=new T3.Mesh(new T3.CylinderGeometry(0.06,0.06,9.4,6).rotateZ(Math.PI/2),wd); bar.position.y=1.35; g.add(bar);
    g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); g.position.set(x,groundH(x,z),z); g.rotation.y=a+Math.PI/2; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x:x+tx*3,z:z+tz*3,r:0.5},{x:x-tx*3,z:z-tz*3,r:0.5},{x,z,r:0.5});
    [['#7a4a28','#2a1a10'],['#3a2a20','#1a120c'],['#a8865a','#5a4030'],['#5a3a22','#e8dcc0']].forEach((c,i)=>{ const off=-3.6+i*2.4; const hx=x+tx*off-Math.sin(a)*2.6, hz=z+tz*off-Math.cos(a)*2.6;
      const H=makeHorse(c[0],c[1],i%2?'#8e2f22':'#30508f'); H.root.position.set(hx,groundH(hx,hz),hz); H.root.rotation.y=a+rand(-0.15,0.15); scene.add(H.root); TETHER.push({H,graze:i%2===0,t:rand(0,5)}); obstacles.push({x:hx,z:hz,r:1.1}); }); } }
function holyPlaces(){
  // the sanctuary of Ares (Herodotus IV.62): a great heap of brushwood, flat on top, an ancient iron akinakes planted on it
  { const c={x:CAMP.x-86,z:CAMP.z-40}, y=groundH(c.x,c.z), g=new T3.Group();
    if(BRUSH_GEO){ const m=new T3.MeshStandardMaterial({color:'#6a5236',roughness:1,flatShading:true}); for(let i=0;i<46;i++){ const r=rand(0,4.2), an=rand(0,TAU), h=r<2.6?rand(1.4,2.2):rand(0,1.2); const b=new T3.Mesh(BRUSH_GEO,m); b.position.set(Math.sin(an)*r,h*0.9,Math.cos(an)*r); b.rotation.y=rand(0,TAU); const s=rand(1.2,1.8); b.scale.set(s,s,s); g.add(b); } }
    const core=new T3.Mesh(new T3.CylinderGeometry(3.2,4.6,2.4,10),mat('#5a4630')); core.position.y=1.2; g.add(core);
    const top=new T3.Mesh(new T3.CylinderGeometry(3.25,3.25,0.2,10),mat('#6a5438')); top.position.y=2.45; g.add(top);
    const iron=new T3.MeshStandardMaterial({color:'#6a6a6e',metalness:0.75,roughness:0.45});
    const bl=new T3.Mesh(new T3.BoxGeometry(0.12,1.3,0.03),iron); bl.position.y=3.1; g.add(bl); const gd=new T3.Mesh(new T3.BoxGeometry(0.34,0.08,0.08),iron); gd.position.y=3.78; g.add(gd);
    const hl=new T3.Mesh(new T3.CylinderGeometry(0.035,0.035,0.28,6),mat('#3a2616')); hl.position.y=3.95; g.add(hl); const pm=new T3.Mesh(new T3.BoxGeometry(0.26,0.06,0.07),iron); pm.position.y=4.1; g.add(pm);
    for(let i=0;i<4;i++){ const an=i/4*TAU+0.4, px=Math.sin(an)*6, pz=Math.cos(an)*6; const po=new T3.Mesh(new T3.CylinderGeometry(0.06,0.08,2.6,5),mat('#4a3020')); po.position.set(px,1.3,pz); g.add(po);
      const sk=new T3.Mesh(new T3.BoxGeometry(0.22,0.24,0.6),mat('#e8e0cc')); sk.position.set(px,2.7,pz); sk.rotation.y=an; g.add(sk); }
    g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); g.position.set(c.x,y,c.z); (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x:c.x,z:c.z,r:4.8}); G.ares=c; }
  // the felt hut on three poles for the hemp vapour bath (Herodotus IV.73-75)
  { const c={x:CAMP.x-84,z:CAMP.z-22}, y=groundH(c.x,c.z), g=new T3.Group(), fm=new T3.MeshStandardMaterial({color:'#9a8a70',map:feltTex(),roughness:0.85,side:T3.DoubleSide});
    const cone=new T3.Mesh(new T3.ConeGeometry(1.7,2.7,10,1,true),fm); cone.position.y=1.35; g.add(cone);
    for(let i=0;i<3;i++){ const an=i/3*TAU; const p=poleAB(new V(Math.sin(an)*1.8,0,Math.cos(an)*1.8),new V(-Math.sin(an)*0.25,3.3,-Math.cos(an)*0.25),0.05,mat('#4a3020')); g.add(p); }
    const fl=new T3.Mesh(new T3.PlaneGeometry(0.8,1.2),fm); fl.position.set(0,0.6,1.55); fl.rotation.x=-0.5; g.add(fl);
    const bowl=new T3.Mesh(new T3.CylinderGeometry(0.4,0.3,0.25,10),new T3.MeshStandardMaterial({color:'#7a5a3a',metalness:0.5,roughness:0.5})); bowl.position.y=0.12; g.add(bowl);
    for(let i=0;i<5;i++){ const st=new T3.Mesh(new T3.DodecahedronGeometry(0.1,0),new T3.MeshStandardMaterial({color:'#ff6a28',emissive:new T3.Color('#ff4a10'),emissiveIntensity:1.5})); st.position.set(rand(-0.2,0.2),0.28,rand(-0.2,0.2)); g.add(st); }
    g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); g.position.set(c.x,y,c.z); g.rotation.y=0.9; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x:c.x,z:c.z,r:1.9}); G.hempHut=c; }
  // stone warriors (kurgan stelae) on the burial mounds near the camp
  for(const q of KURGANS){ const d=Math.hypot(q[0]-CAMP.x,q[1]-CAMP.z); if(d>260) continue; const x=q[0], z=q[1], y=groundH(x,z), g=new T3.Group(), st=new T3.MeshStandardMaterial({color:'#9a9282',roughness:0.95,flatShading:true});
    const body=new T3.Mesh(new T3.CylinderGeometry(0.34,0.4,1.9,7),st); body.position.y=0.95; g.add(body); const hd=new T3.Mesh(new T3.SphereGeometry(0.3,7,5),st); hd.scale.y=1.15; hd.position.y=2.15; g.add(hd);
    const rh=new T3.Mesh(new T3.TorusGeometry(0.3,0.06,4,10,Math.PI*0.9),st); rh.rotation.set(0,Math.PI/2,0); rh.position.set(0.25,1.25,0.15); g.add(rh); const rh2=rh.clone(); rh2.position.x=-0.25; rh2.rotation.y=-Math.PI/2; g.add(rh2);
    const rh3=new T3.Mesh(new T3.BoxGeometry(0.36,0.1,0.08),st); rh3.position.set(0,1.05,0.36); g.add(rh3); const rhy=new T3.Mesh(new T3.CylinderGeometry(0.12,0.08,0.5,6),st); rhy.position.set(0.05,1.55,0.36); rhy.rotation.z=0.3; g.add(rhy);
    const ak=new T3.Mesh(new T3.BoxGeometry(0.08,0.55,0.04),st); ak.position.set(0.28,0.55,0.34); ak.rotation.z=0.15; g.add(ak);
    g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); g.position.set(x,y-0.1,z); g.rotation.y=Math.atan2(CAMP.x-x,CAMP.z-z); (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:0.6}); } }
/* the archery ground north-east of the camp, between the ring and the race course:
   a shooting line with a bow rack, three straw targets at 20, 30 and 40 paces with bales behind them,
   lanes marked by rope and ribbons, poles with targets for shooting from horseback */
function rangeTarget(x,z,face,s){ const g=new T3.Group(); s=s||1;
  if(MODELS&&MODELS.archeryTarget){
    // archeryTarget.glb: disk about 0.66 m across with its centre 0.55 m up, facing +Z; scale it to this target's 1.7 m face
    const k=2.58*s, m=MODELS.archeryTarget.scene.clone(true); m.scale.setScalar(k); m.position.z=-0.2*k; g.add(m);
  } else {
  const t=canvasTex(128,128,(c,w,h)=>{ c.fillStyle='#d8c08a'; c.fillRect(0,0,w,h); for(let i=0;i<300;i++){ c.strokeStyle='rgba(150,120,60,0.5)'; c.beginPath(); const a=Math.random()*TAU, r=Math.random()*60; c.moveTo(64+Math.cos(a)*r,64+Math.sin(a)*r); c.lineTo(64+Math.cos(a)*(r+6),64+Math.sin(a)*(r+6)); c.stroke(); }
    [[56,'#c9a86a'],[44,'#e8dcc0'],[32,'#b8443a'],[20,'#e8dcc0'],[9,'#2a1d14']].forEach(q=>{ c.fillStyle=q[1]; c.beginPath(); c.arc(64,64,q[0],0,TAU); c.fill(); }); });
  const face_=new T3.MeshStandardMaterial({map:t,roughness:1});
  const d=new T3.Mesh(new T3.CylinderGeometry(0.85*s,0.85*s,0.34,20),[mat('#b89a62'),face_,face_]); d.rotation.x=Math.PI/2; d.position.y=1.35*s; g.add(d);
  for(const sx of [-0.55,0.55]){ const l=new T3.Mesh(new T3.CylinderGeometry(0.05,0.06,1.9*s,5),mat('#5a3e26')); l.position.set(sx*s,0.8*s,-0.35); l.rotation.x=0.28; g.add(l); }
  for(let i=0;i<4;i++){ const ar=new T3.Mesh(new T3.CylinderGeometry(0.012,0.012,0.7,4),mat('#7a5a3a')); ar.rotation.x=Math.PI/2+rand(-0.2,0.2); ar.rotation.y=rand(-0.2,0.2); ar.position.set(rand(-0.4,0.4)*s,(1.35+rand(-0.4,0.4))*s,0.45); g.add(ar); }
  }
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); g.position.set(x,groundH(x,z),z); g.rotation.y=face; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:0.9}); return g; }
/* Tavr's stone maul (stoneHammer.glb, about 1.2 m long, modelled lying flat): left on the grass beside his wrestling ring, on the side facing the camp */
function strongmanMaul(){ if(!MODELS||!MODELS.stoneHammer) return null;
  const A={x:CAMP.x-56,z:CAMP.z-78,R:7.2}, dx=CAMP.x-A.x, dz=CAMP.z-A.z, dl=Math.hypot(dx,dz)||1, x=A.x+dx/dl*(A.R+2.4), z=A.z+dz/dl*(A.R+2.4);
  const m=MODELS.stoneHammer.scene.clone(true); m.scale.setScalar(1.6); m.rotation.y=Math.atan2(dx,dz)+0.9; m.updateMatrixWorld(true);
  const b=new T3.Box3().setFromObject(m); m.position.set(x,groundH(x,z)-b.min.y-0.02,z);
  m.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); (STATIC_G||(STATIC_G=[])).push(m); scene.add(m); obstacles.push({x,z,r:0.7}); return m; }
function archeryRange(){
  const C=(dx,dz)=>({x:CAMP.x+dx,z:CAMP.z+dz}), line=C(46,88), dir={x:1,z:0}, face=Math.atan2(-dir.x,-dir.z), wd=mat('#5a3e26'), dk=mat('#3a281a');
  // trodden ground of the range
  const dirtT=canvasTex(128,128,(x,w,h)=>{ x.fillStyle='#a88a5a'; x.fillRect(0,0,w,h); for(let i=0;i<600;i++){ const v=Math.random(); x.fillStyle=v<0.5?'rgba(120,95,60,0.35)':'rgba(200,175,130,0.3)'; x.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*4,1+Math.random()*2); } });
  dirtT.wrapS=dirtT.wrapT=T3.RepeatWrapping; dirtT.repeat.set(6,2);
  const gr=new T3.Mesh(new T3.PlaneGeometry(44,16).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({map:dirtT,roughness:1,transparent:true,opacity:0.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  gr.position.set(line.x+19,groundH(line.x+19,line.z)+0.03,line.z); gr.renderOrder=-3; gr.receiveShadow=true; scene.add(gr);
  // the shooting line: a log laid across, a rack with bows and gorytoi, arrow bundles and quivers stuck in the ground
  { const lg=new T3.Mesh(new T3.CylinderGeometry(0.16,0.18,12,8).rotateX(Math.PI/2),wd); lg.position.set(line.x,groundH(line.x,line.z)+0.16,line.z); lg.castShadow=true; scene.add(lg); }
  { const g=new T3.Group(); for(const sx of [-1.4,1.4]){ const p=new T3.Mesh(new T3.CylinderGeometry(0.06,0.07,1.9,5),wd); p.position.set(sx,0.95,0); g.add(p); } const bar=new T3.Mesh(new T3.CylinderGeometry(0.05,0.05,3.2,5).rotateZ(Math.PI/2),wd); bar.position.y=1.75; g.add(bar);
    for(let i=0;i<4;i++){ const b=weaponBow(['#6b4024','#7a4a2a','#5a3a20','#8a5a32'][i]); b.position.set(-1.05+i*0.7,1.25,0.05); g.add(b); }
    for(let i=0;i<2;i++){ const gor=new T3.Mesh(new T3.BoxGeometry(0.3,0.75,0.1),mat('#7a2a1c')); gor.position.set(-0.6+i*1.2,0.7,0.12); gor.rotation.z=0.1; g.add(gor); const pl=new T3.Mesh(new T3.BoxGeometry(0.2,0.25,0.02),new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.75,roughness:0.3})); pl.position.set(-0.6+i*1.2,0.75,0.18); g.add(pl); }
    g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); const rx=line.x-3, rz=line.z-6.5; g.position.set(rx,groundH(rx,rz),rz); g.rotation.y=Math.PI/2; scene.add(g); obstacles.push({x:rx,z:rz,r:1.4}); }
  for(let i=0;i<5;i++){ const x=line.x-1.4, z=line.z-4+i*2; const q=new T3.Group(); for(let k=0;k<7;k++){ const ar=new T3.Mesh(new T3.CylinderGeometry(0.012,0.012,0.8,4),mat('#8a6a42')); ar.position.set(rand(-0.06,0.06),0.3,rand(-0.06,0.06)); ar.rotation.set(rand(-0.15,0.15),0,rand(-0.15,0.15)); q.add(ar); const fl=new T3.Mesh(new T3.BoxGeometry(0.02,0.1,0.05),mat(['#e8dcc0','#2a1d14','#b8443a'][k%3])); fl.position.copy(ar.position); fl.position.y=0.66; q.add(fl); } q.position.set(x,groundH(x,z),z); scene.add(q); }
  // lanes: posts with a rope and red ribbons; three targets at 20, 30 and 40 paces with straw bales behind
  const dists=[18,28,38], lanes=[-4.5,0,4.5]; let main=null;
  lanes.forEach((lz,i)=>{ const tx=line.x+dists[i], tz=line.z+lz; const t=rangeTarget(tx,tz,face,i===1?1.1:1); if(i===1) main={x:tx,z:tz};
    for(let b=0;b<3;b++){ const bx=tx+2.2, bz=tz-1.2+b*1.2; const bale=new T3.Mesh(new T3.CylinderGeometry(0.5,0.5,1.0,10).rotateZ(Math.PI/2),mat('#c9a860')); bale.position.set(bx,groundH(bx,bz)+0.5,bz); bale.rotation.y=Math.PI/2; bale.castShadow=true; scene.add(bale); }
    obstacles.push({x:tx+2.2,z:tz,r:1.4}); });
  for(const lz of [-6.8,-2.25,2.25,6.8]){ for(let k=0;k<=5;k++){ const px=line.x+2+k*7.5, pz=line.z+lz; const po=new T3.Mesh(new T3.CylinderGeometry(0.04,0.05,1.2,5),dk); po.position.set(px,groundH(px,pz)+0.6,pz); po.castShadow=true; scene.add(po);
      if(Math.abs(lz)>6||k%2===0){ const rb=new T3.Mesh(new T3.PlaneGeometry(0.1,0.5),new T3.MeshStandardMaterial({color:'#c0281c',side:T3.DoubleSide})); rb.position.set(px+0.06,groundH(px,pz)+1.0,pz); rb.userData.ribbon=true; scene.add(rb); RIBBONS.push(rb); }
      if(k<5){ const rp=new T3.Mesh(new T3.CylinderGeometry(0.012,0.012,7.5,3).rotateZ(Math.PI/2),mat('#c9b48a')); rp.position.set(px+3.75,groundH(px+3.75,pz)+1.05,pz); scene.add(rp); } } }
  // a lane for shooting from horseback: tall poles with small round targets along a track south of the range
  for(let k=0;k<6;k++){ const px=line.x+2+k*7, pz=line.z-12; const po=new T3.Mesh(new T3.CylinderGeometry(0.06,0.08,2.6,5),wd); po.position.set(px,groundH(px,pz)+1.3,pz); po.castShadow=true; scene.add(po);
    const tg=new T3.Mesh(new T3.CylinderGeometry(0.35,0.35,0.1,14).rotateX(Math.PI/2),new T3.MeshStandardMaterial({color:k%2?'#e8dcc0':'#b8443a',roughness:1})); tg.position.set(px,groundH(px,pz)+2.4,pz-0.1); scene.add(tg); obstacles.push({x:px,z:pz,r:0.25}); }
  // a horse-tail standard at the head of the range and a bench for those who wait their turn
  standard(line.x-2,line.z+7.5,'#8e2f22');
  { const b=new T3.Group(); const top=new T3.Mesh(new T3.BoxGeometry(2.4,0.1,0.45),wd); top.position.y=0.45; b.add(top); for(const sx of [-1,1]){ const l=new T3.Mesh(new T3.BoxGeometry(0.1,0.45,0.4),dk); l.position.set(sx,0.22,0); b.add(l); } b.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); const bx=line.x-4, bz=line.z+4; b.position.set(bx,groundH(bx,bz),bz); b.rotation.y=Math.PI/2; scene.add(b); obstacles.push({x:bx,z:bz-0.7,r:0.45},{x:bx,z:bz+0.7,r:0.45}); }
  G.rangeDir={x:-dir.x,z:-dir.z}; G.rangeLine=line; G.rangeTargets=lanes.map((lz,i)=>({x:line.x+dists[i],z:line.z+lz}));
  return main; }
const RIBBONS=[];
function buildCamp(){
  const C=(dx,dz)=>({x:CAMP.x+dx,z:CAMP.z+dz});
  // wagon fortress: a dense chained ring of covered wagons, three gates (south road, north, the archery lane east)
  buildWagenburg(66,[[Math.PI,0.06],[0,0.05],[1.72,0.06]]);
  familyWagons(57); holyPlaces();
  // (oxen are made in the camp-life pass)
  // wagon-yurts of the leading families inside the ring
  const BY=[[0.84,'#a87a3e','#4a2a18',true,'elder'],[2.27,'#5c4636','#2a1c16',true,'seer'],[4.03,'#8a5a2a','#3a2418',true,'family'],[6.0,'#5a3a24','#2a1c16',false,'family']].map(q=>{ const x=CAMP.x+Math.sin(q[0])*40, z=CAMP.z+Math.cos(q[0])*40; return bigYurt(x,z,q[0]+Math.PI,q[1],q[2],{hearth:q[3],kind:q[4]}); });
  G.yurts=BY;
  G.elderYurt=BY[0]; G.seerYurt=BY[1];
  // light pole tents for warriors and youths
  // (no conical tents: the families live in their wagons)
  // horse-tail standards at the gates
  [-0.13,0.13].forEach(d=>{ const a=Math.PI+d; standard(CAMP.x+Math.sin(a)*70,CAMP.z+Math.cos(a)*70,d<0?'#e8dcc0':'#2a1d14'); });
  [-0.12,0.12].forEach(d=>{ const a=d; standard(CAMP.x+Math.sin(a)*70,CAMP.z+Math.cos(a)*70,'#8e2f22'); });
  addFire(CAMP.x,CAMP.z,0.5,{light:true,pit:true});
  altar(CAMP.x-2,CAMP.z+11);
  // weaving and harness corners by the wagons
  { const l1=C(Math.sin(2.75)*45,Math.cos(2.75)*45); loom(l1.x,l1.z,2.75+Math.PI); const l2=C(Math.sin(5.5)*45,Math.cos(5.5)*45); loom(l2.x,l2.z,5.5+Math.PI);
    const h1=C(Math.sin(1.45)*45,Math.cos(1.45)*45); harnessRack(h1.x,h1.z,1.45+Math.PI); const h2=C(Math.sin(4.75)*45,Math.cos(4.75)*45); harnessRack(h2.x,h2.z,4.75+Math.PI); }
  obstacles.push({x:CAMP.x,z:CAMP.z,r:1.2});
  { const w=yWorld(G.elderYurt,0,-2.7); elder=mkEnt('elder',w.x,w.z,G.elderYurt.f,{job:'sit',look:{tunic:'#e0d6c0',pants:'#7a6a5a',skin:'#cf9a76',hat:'hood',hatC:'#e8dcc0',belt:'#c9a227',beard:'#d8d2c4'},bark:null}); }
  const WL=[
    {sex:'f',tunic:'#8a4a5a',pants:'#6a4a3a',skin:'#e0ad86',hat:'wrap',hatC:'#b8443a',belt:'#e0b04a'},
    {sex:'f',tunic:'#a8743a',pants:'#5a4a3a',skin:'#e6b48e',hat:'wrap',hatC:'#e8dcc0',belt:'#8a3a2a'},
    {sex:'f',tunic:'#6a5a8a',pants:'#5a4a3a',skin:'#d9a27a',hat:'wrap',hatC:'#d8c7a3',belt:'#e0b04a'}
  ];
  const npc=(kind,pos,facing,look,o)=>{ const e=mkEnt(kind,pos.x,pos.z,facing,Object.assign({look},o||{})); campNPC.push(e); return e; };
  // men by the central fire
  [[0.4,'Воїн','Кажуть, коли перські коні п\'ють, річки міліють.','Річки міліють, а степ лишається. Ми переживемо їх.'],[2.4,null,null,null],[4.3,null,null,null]].forEach((q,k)=>{
    const a=q[0]; const pos=C(Math.sin(a)*2.7,Math.cos(a)*2.7); npc('npc',pos,a+Math.PI,SCY[k%4],{job:'sit',who:q[1],line:q[2],reply:q[3]}); });
  // cooking: cauldron on a tripod (the cook asks for saiga meat)
  const kz=C(-7,5); bronzeCauldron(kz.x,kz.z,1.25); addFire(kz.x,kz.z,0.3,{pit:true});
  G.cook=npc('npc',C(-7,6.6),Math.PI,WL[0],{job:'stir',who:'Жінка біля казана',line:'Аргісе! Підійди, маю до тебе справу.',quest:questSaiga});
  npc('kid',C(-5.6,6.4),-2.2,SCY[2],{scale:0.55,job:'sit'});
  // water carrier walking out through the north gate and back
  npc('npc',C(-8,8),0,WL[1],{job:'walk',path:[C(-8,8),C(-3,20),C(0,36),C(2,54),C(0,36),C(-3,20)],spd:1.5,jug:true,who:'Жінка з глеком',line:'Криниці на півдні вже засипали. Води лишилось на два дні.',reply:'Беріть воду з річки, поки можна. Південь лишимо персам сухим.'});
  // smith at the anvil
  const sm=C(8,7); prop.anvil(sm.x,sm.z); addFire(sm.x+1.6,sm.z+0.8,0.28,{small:true,smoke:false});
  npc('npc',C(8,5.9),0,{tunic:'#4a3a30',pants:'#3a3028',skin:'#c99070',hat:'hood',hatC:'#3a2a20',belt:'#2a1d14',beard:'#2a1a10'},{job:'hammer',tool:'hammer',anvil:sm,who:'Коваль',line:'Наконечники вже гострі. Бери скільки треба.',reply:'Візьму. Сьогодні вони знадобляться.'});
  npc('kid',C(10,4.6),-0.8,SCY[1],{scale:0.58,who:'Хлопчик',line:'Я теж буду ковалем. А потім вершником!',reply:'Спершу навчись тримати молот. Кінь почекає.'});
  // hide scraping at a drying rack
  const rk=C(-9,-6); prop.rack(rk.x,rk.z);
  npc('npc',C(-9,-4.6),Math.PI,WL[2],{job:'stir'});
  // archery practice outside the wagons
  const tg=archeryRange(); G.target=tg; strongmanMaul();
  G.archer=npc('npc',C(46.6,88.6),Math.PI/2,SCY[0],{job:'archery',target:tg,who:'Лучник',line:'Три з трьох. Перс не встигне й щита підняти.',reply:'Стріляй так само, коли перс стрілятиме у відповідь.'});
  G.archer.h.handL.add(weaponBow('#6b4024'));
  // two more archers practising at the near and the far target
  [[0,-4.5],[2,4.5]].forEach((q,i)=>{ const T=G.rangeTargets[q[0]]; const a2=npc('npc',C(46.6,88+q[1]),Math.PI/2,SCY[i+1],{job:'archery',target:T}); a2.h.handL.add(weaponBow(i?'#7a4a2a':'#5a3a20')); });
  // children chasing each other, with a dog
  const kc=C(-1,-6.5);
  const k1=npc('kid',kc,0,SCY[2],{scale:0.6,job:'circle',center:kc,rad:3.6,spd:3.4,ang:0,who:'Хлопчик',line:'Аргісе, привези мені перську стрілу!',reply:'Привезу. Якщо не застрягне в їхньому щиті.'});
  const k2=npc('kid',kc,0,SCY[3],{scale:0.55,job:'circle',center:kc,rad:3.6,spd:3.4,ang:2.4,who:'Дівчинка',line:'А перси справді носять золото на голові?',reply:'Носять. Але золото не зупиняє стріл.'});
  G.kids=[k1,k2];
  dogs.push(makeDog('#a8642c',k1,1.6)); dogs.push(makeDog('#2e2620',null,0));
  { const d=makeDog('#c9a06a',null,0); d.stay={x:CAMP.x+3.4,z:CAMP.z+1.6}; d.pos.set(d.stay.x,0,d.stay.z); d.facing=-2.2; d.lie=true; dogs.push(d); }
  // the seer by her yurt, with willow rods
  { const SY=G.seerYurt, sw=yWorld(SY,0,-2.4), sx=sw.x, sz=sw.z;
    G.seer=npc('npc',{x:sx,z:sz},SY.f,{tunic:'#3e3a4a',pants:'#2a2630',skin:'#d0a07c',hat:'wrap',hatC:'#5a2a3a',belt:'#d9a441'},{job:'sit',who:'Віщунка',line:'Табіті шепоче твоє ім\'я, Аргісе. Сядь біля мого вогню.',quest:questSeer});
    { const fw=yWorld(SY,0,0.4); G.seerFire={x:fw.x,z:fw.z,y:SY.top}; } }
  // elders' fire on the west side
  { const ef=C(-15,-1); addFire(ef.x,ef.z,0.3,{pit:true});
    npc('npc',C(-15,1.4),Math.PI,{tunic:'#7a6a5a',pants:'#4a3d30',skin:'#c99070',hat:'hood',hatC:'#a89a80',belt:'#6a4426',beard:'#c8c0b0'},{job:'sit',who:'Старий воїн',line:'Я бачив, як мій батько гнав кіммерійців. Тепер твоя черга, Аргісе.',reply:'Я пам\'ятаю твої історії, діду.'});
    npc('npc',C(-17.3,-2.2),0.9,{tunic:'#5a4a3a',pants:'#3a3028',skin:'#c99070',hat:'hood',hatC:'#5a4a3a',belt:'#2a1d14',beard:'#d8d2c4'},{job:'sit'}); }
  // the worried mother
  G.mother=npc('npc',C(-6,-15),0.4,{tunic:'#7a3a4a',pants:'#5a4a3a',skin:'#e0ad86',hat:'wrap',hatC:'#e8dcc0',belt:'#c9a227'},{who:'Мати',line:'Аргісе, допоможи! Мій син пропав.',quest:questKid});
  // two warriors sparring, a fletcher at work
  npc('npc',C(5,-19),-0.6,SCY[3],{job:'spar',phase:0}); npc('npc',C(3.6,-17.2),2.55,SCY[0],{job:'spar',phase:1.4});
  npc('npc',C(-9,-20),0.6,SCY[2],{job:'sit',who:'Майстер стріл',line:'Пір\'я з орлиного крила. Така стріла сама знає, куди летіти.',reply:'Дай мені десяток таких.'});
  // cats: on a wagon cover, by the cauldron, by the smithy, by the elder's fire
  { const w=CAMP_WAGONS[3]; makeCat(w.x,groundH(w.x,w.z)+w.top,w.z,w.a,null); }
  makeCat(CAMP.x-5.8,groundH(CAMP.x-5.8,CAMP.z+4.2),CAMP.z+4.2,0.8,'#d8b48a');
  makeCat(CAMP.x+11,groundH(CAMP.x+11,CAMP.z+9.5),CAMP.z+9.5,2.6,'#5a5048');
  makeCat(CAMP.x-0.42,groundH(CAMP.x-0.42,CAMP.z-2.57),CAMP.z-2.57,0.2,null);
  // herdsman leading a horse from the pen out through the north gate to the herd and back
  const ring=[C(-17,8),C(-4,18),C(1,34),C(0,48),C(0,62),C(10,72),C(0,62),C(0,48),C(1,34),C(-4,18)];
  const hd=npc('npc',ring[0],0,SCY[1],{job:'walk',path:ring,spd:1.7,who:'Пастух',line:'Стадо відженемо на північ, за річку. Перси його не знайдуть.',reply:'Женіть швидко. Їхні вершники вже близько.'});
  hd.led=makeHorse('#8a6038','#2a1a10',null); hd.led.root.position.set(ring[0].x,groundH(ring[0].x,ring[0].z),ring[0].z-2); scene.add(hd.led.root);
  // props
  [C(-9.6,7.6),C(-10.8,5.8),C(-4.6,8.8),C(-11.6,3.4)].forEach(q=>prop.sack(q.x,q.z));
  for(let i=0;i<CAMP_WAGONS.length;i+=4){ const w=CAMP_WAGONS[i], ix=CAMP.x+(w.x-CAMP.x)*0.9, iz=CAMP.z+(w.z-CAMP.z)*0.9; prop.sack(ix,iz); if(i%8===0) prop.sack(ix+rand(-1,1),iz+rand(-1,1)); }
  [C(12,-41),C(12.6,-38.6)].forEach(q=>prop.sack(q.x,q.z));
  [C(-17,2),C(-16.4,-0.4)].forEach(q=>prop.sack(q.x,q.z));
  { const r2=C(13,-2); prop.rack(r2.x,r2.z); const c2=C(-14,-8); bronzeCauldron(c2.x,c2.z,0.9); addFire(c2.x,c2.z,0.22,{pit:true,smoke:false}); }
  // pen for the most valuable horses and oxen on the central square
  const pen=C(-25,4); G.pen=pen; const wood=mat('#5a3e26');
  for(let i=0;i<14;i++){ const a=i/14*TAU, a2=(i+1)/14*TAU; if(i===3) continue; const x=pen.x+Math.sin(a)*7, z=pen.z+Math.cos(a)*7, x2=pen.x+Math.sin(a2)*7, z2=pen.z+Math.cos(a2)*7;
    const p=new T3.Mesh(new T3.CylinderGeometry(0.08,0.1,1.5,5),wood); p.position.set(x,groundH(x,z)+0.75,z); p.castShadow=true; scene.add(p);
    const len=Math.hypot(x2-x,z2-z); [0.55,1.15].forEach(hh=>{ const rl=new T3.Mesh(new T3.CylinderGeometry(0.04,0.04,len,4),wood); rl.rotation.z=Math.PI/2; rl.rotation.y=-Math.atan2(z2-z,x2-x); rl.position.set((x+x2)/2,(groundH(x,z)+groundH(x2,z2))/2+hh,(z+z2)/2); scene.add(rl); }); }
  for(let i=0;i<3;i++){ const c=cow(pen.x+rand(-3,3),pen.z+rand(-3,3),['#5a4030','#e0d6c0','#3a2a20'][i]); c.g.rotation.y=rand(0,TAU); }
  for(let i=0;i<5;i++){ const H=makeHorse(['#7a5232','#3a2a20','#a07850','#c9a27a','#2a201a'][i],'#1a120c',null); const a=rand(0,TAU), r=rand(1,4.8), x=pen.x+Math.sin(a)*r, z=pen.z+Math.cos(a)*r; H.root.position.set(x,groundH(x,z),z); H.root.rotation.y=rand(0,TAU); scene.add(H.root); campNPC.push({grazeHorse:H,at:{x,z}}); }
  // racers: two young riders by the pen
  G.racers=[]; [['Колаксай','#8a3a2a','#6b4428'],['Ліпоксай','#5e6e3a','#a07850']].forEach((q,k)=>{ const p=C(-2+k*3.2,-24-k*1.5);
    const e=mkEnt('scy',p.x,p.z,Math.PI*0.85,{look:Object.assign({},SCY[k*2],{tunic:q[1],beard:null}),coat:q[2],mode:'idle',who:'Юний '+q[0],name:q[0]}); G.racers.push(e); });
  G.racers[0].who='Юний Колаксай'; G.racers[0].line='Аргісе! Маю до тебе виклик.'; G.racers[0].quest=questRace; campNPC.push(G.racers[0]);
  // ---- more people: inside the yurts and around the camp ----
  { const inY=(Y,lx,lz)=>{ const w=yWorld(Y,lx,lz); return {x:w.x,z:w.z}; }, Yf=Y=>Y.f;
    const [Y1,Y2,Y3,Y4]=G.yurts;
    npc('npc',inY(Y1,-2.2,-2.0),Yf(Y1)+0.5,{tunic:'#8a4a5a',pants:'#5a4a3a',skin:'#e0ad86',hat:'wrap',hatC:'#e8dcc0',belt:'#d9a441'},{job:'stir',who:'Дружина Спаргапіса',line:'Він не спав усю ніч. Думає про персів.',reply:'Я принесу йому добрі вісті.'});
    const guard=npc('npc',inY(Y1,2.3,3.6),Yf(Y1)+Math.PI*0.75,{tunic:'#5a3a24',pants:'#3e4b57',skin:'#d0a07c',hat:'hood',hatC:'#3a2a20',belt:'#c9a227',beard:'#2a1a10'},{who:'Охоронець',line:'Батько чекає тебе, Аргісе. Заходь.',reply:'Дякую, брате.'}); guard.h.handR.add(weaponSpear(2.6,'#b9bec2'));
    npc('kid',inY(Y2,1.6,-2.2),Yf(Y2)-0.5,{tunic:'#5a2a3a',pants:'#3a3028',skin:'#e0ad86',hat:'wrap',hatC:'#3e3a4a',belt:'#d9a441'},{scale:0.72,job:'sit',who:'Учениця віщунки',line:'Я вже вмію читати дим. Він каже, що ти повернешся.',reply:'Хай твій дим не бреше.'});
    npc('npc',inY(Y3,-2.0,-2.6),Yf(Y3)+0.4,{sex:'f',tunic:'#6a5a8a',pants:'#5a4a3a',skin:'#d9a27a',hat:'wrap',hatC:'#d8c7a3',belt:'#e0b04a'},{job:'sit',who:'Молода мати',line:'Тихо, мала спить. Перси її не розбудять, правда?',reply:'Не розбудять. Обіцяю.'});
    npc('npc',inY(Y3,2.4,-2.2),Yf(Y3)-0.6,{tunic:'#7a6a5a',pants:'#4a3d30',skin:'#c99070',hat:'hood',hatC:'#a89a80',belt:'#6a4426',beard:'#d8d2c4'},{job:'sit',who:'Дід Табіта',line:'Мій онук Табіт уперше їде так далеко від дому. Пильнуй його, він гарячий.',reply:'Пильнуватиму, діду.'});
    const kc=inY(Y4,0,-0.8); npc('kid',kc,0,SCY[3],{scale:0.58,job:'circle',center:kc,rad:1.9,spd:2.2,ang:0}); npc('kid',kc,0,SCY[1],{scale:0.55,job:'circle',center:kc,rad:1.9,spd:2.2,ang:3.1,who:'Дівчинка',line:'Ми граємо в персів і скіфів! Я завжди скіф.',reply:'Правильно робиш.'});
    // outside
    const gr=C(9,-40); npc('npc',gr,Math.PI*0.9,{tunic:'#d8c7a3',pants:'#8a7a5a',skin:'#d9a27a',hat:'wrap',hatC:'#30508f',belt:'#30508f',beard:'#3a2414'},{who:'Грек Ніканор',line:'Вино з Ольвії, олія, мальовані чаші! Для героя ціна особлива.',reply:'Після походу, Ніканоре. Тепер не до вина.'});
    for(let i=0;i<4;i++){ const ax=gr.x+1.6+(i%2)*0.7, az=gr.z-1.2+(i>>1)*0.8; const am=new T3.Mesh(new T3.LatheGeometry([[0,0],[0.08,0.02],[0.14,0.15],[0.3,0.5],[0.32,0.75],[0.22,1.0],[0.09,1.15],[0.08,1.35],[0.12,1.4],[0,1.4]].map(q=>new T3.Vector2(q[0],q[1])),12),mat('#b8643a')); am.position.set(ax,groundH(ax,az),az); am.castShadow=true; scene.add(am); }
    npc('npc',C(-12,-31),0.6,SCY[0],{job:'spar'}); npc('npc',C(-10.4,-29.4),3.75,SCY[2],{job:'spar'});
    npc('npc',C(-2,46),0,WL[2],{job:'walk',path:[C(-2,46),C(-1,30),C(-3,8),C(-1,30)],spd:1.4,jug:true,who:'Жінка з кізяками',line:'Кізяки сухі, вогонь буде гарячий.',reply:'Добре, що хоч гній у нас не забере перс.'});
    const pr=[]; for(let i=0;i<8;i++){ const a=i/8*TAU; pr.push(C(-25+Math.sin(a)*9.2,4+Math.cos(a)*9.2)); } npc('npc',pr[0],0,{tunic:'#4e5e34',pants:'#3a4650',skin:'#d9a27a',hat:'hood',hatC:'#5a3a22',belt:'#c9a227'},{job:'walk',path:pr,spd:1.6,who:'Об\'їждчик',line:'Цей сивий жеребець ще дикий. Через тиждень буде як вітер.',reply:'Через тиждень ми будемо далеко, брате.'});
    const pk=C(14,26); const boy=npc('kid',pk,0,SCY[0],{scale:0.56,job:'circle',center:pk,rad:2.4,spd:2.6,ang:1,who:'Малий Скіл',line:'Дивись, Аргісе, моє цуценя вже гарчить на персів!',reply:'Справжній вовкодав виросте.'}); dogs.push(makeDog('#d8b48a',boy,1.1));
    // the blind singer: a hidden quest, no marker over his head
    const bp=C(-36,64); addFire(bp.x+1.6,bp.z+0.6,0.2,{pit:true,smoke:false});
    G.bard=npc('npc',bp,0.9,{tunic:'#5a4a3a',pants:'#3a3028',skin:'#c99070',hat:'hood',hatC:'#2a1d14',belt:'#6a4426',beard:'#e2d8c0'},{job:'sit',who:'Сліпий співець',quest:questBard}); }
  // sheep flock with a shepherd boy, cattle by the south-west
  for(let i=0;i<16;i++) sheep(CAMP.x-30+rand(-8,8),CAMP.z+90+rand(-5,5),Math.random()<0.2?'#4a3e34':'#e8e0cc');
  // the clan's horse herd grazing outside the ring
  for(let i=0;i<5;i++){ const H=makeHorse(['#6b4428','#8a6a48','#3a2a20','#a07850','#5a4030'][i],'#1a120c',null); const x=CAMP.x+18+rand(-9,9), z=CAMP.z+78+rand(-6,6); H.root.position.set(x,groundH(x,z),z); H.root.rotation.y=rand(0,TAU); scene.add(H.root); campNPC.push({grazeHorse:H}); }
  npc('kid',C(-22,85),0.9,SCY[1],{scale:0.62,job:'sit',who:'Пастушок',line:'Вівці бояться твого коня, Аргісе. Об\'їжджай нас.',reply:'Добре, малий. Пильнуй отару.'});
  dogs.push((()=>{ const d=makeDog('#e8dcc0',null,0); d.stay={x:CAMP.x-14,z:CAMP.z+70}; d.pos.set(d.stay.x,0,d.stay.z); return d; })());
}
/* --- Persian camp --- */
const pWagons=[];
function buildPersians(){
  tent(PCAMP.x-14,PCAMP.z-12,'#e8dcc0','#30508f'); tent(PCAMP.x+2,PCAMP.z-18,'#e8dcc0','#b8443a'); tent(PCAMP.x+16,PCAMP.z-10,'#e8dcc0','#30508f');
  for(let i=0;i<6;i++){ const a=i/6*TAU; const x=PCAMP.x+Math.sin(a)*8, z=PCAMP.z+2+Math.cos(a)*8; const w=wagon(x,z,a,'#e8dcc0',true); pWagons.push({g:w,x,z,burned:false}); }
  for(let i=0;i<5;i++){ const c=cow(PCAMP.x-6+i*3,PCAMP.z-4,'#7a6a5a'); c.g.rotation.y=Math.PI/2; }
  addFire(PCAMP.x+5,PCAMP.z-6,0.45,{light:false,small:true,smoke:true});
  for(let i=0;i<5;i++) mkEnt('spear',PCAMP.x-10+i*5,PCAMP.z+16,0,{hostile:true,hp:45,camp:true});
  for(let i=0;i<4;i++) mkEnt('spear',PCAMP.x+17,PCAMP.z-6+i*4.5,Math.PI/2,{hostile:true,hp:45,camp:true});
  for(let i=0;i<4;i++) mkEnt('archer',PCAMP.x-7+i*4.5,PCAMP.z+11,0,{hostile:true,hp:25,camp:true,look:Object.assign({},PERS_LOOK,{tunic:'#4d6a3a',hat:'wrap',hatC:'#d6c39a'})});
  for(let i=0;i<3;i++) mkEnt('rider',PCAMP.x-16+i*3,PCAMP.z-2,0,{hostile:true,hp:40,camp:true});
  for(let i=0;i<4;i++) mkEnt('forager',FIELD.x+rand(-8,8),FIELD.z+rand(-8,8),rand(0,TAU),{hostile:true,hp:15,look:Object.assign({},PERS_LOOK,{tunic:'#8a7a5a',hat:'wrap',hatC:'#e6dcc4'})});
  const w=new T3.Group(); const ring=new T3.Mesh(new T3.CylinderGeometry(1.2,1.3,0.8,10,1,true),matU('#8f887b')); ring.material.side=T3.DoubleSide; ring.position.y=0.4; w.add(ring);
  const water=new T3.Mesh(new T3.CircleGeometry(1.15,12).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:'#3b5a6a',roughness:0.2,metalness:0.2})); water.position.y=0.5; w.add(water);
  const sweep=new T3.Mesh(new T3.CylinderGeometry(0.06,0.06,4,5),mat('#5a3e26')); sweep.position.set(1.4,1.6,0); sweep.rotation.z=0.9; w.add(sweep);
  w.position.set(WELL.x,groundH(WELL.x,WELL.z),WELL.z); scene.add(w); obstacles.push({x:WELL.x,z:WELL.z,r:1.4});
  G.wellWater=water;
}
buildCamp(); buildPersians();

/* ================= Projectiles ================= */
const arrowGeoS=new T3.CylinderGeometry(0.022,0.022,1,4).rotateX(Math.PI/2);
const arrowGeoT=new T3.ConeGeometry(0.06,0.2,4).rotateX(Math.PI/2).translate(0,0,0.58);
const projectiles=[];
const arrowMats={bronze:new T3.MeshStandardMaterial({color:'#c98a3a',metalness:0.7,roughness:0.35,flatShading:true}),player:mat('#d9c08a'),ally:mat('#c9a86a'),enemy:mat('#6b5a3a'),tip:mat('#9aa0a4')};
function spawnArrow(owner,x,y,z,dx,dz,speed,dmg,opts){
  const g=new T3.Group(); g.add(new T3.Mesh(arrowGeoS,arrowMats[owner])); g.add(new T3.Mesh(arrowGeoT,arrowMats.tip));
  g.position.set(x,y,z); g.lookAt(x+dx,y,z+dz); scene.add(g);
  projectiles.push(Object.assign({g,owner,vx:dx*speed,vz:dz*speed,dmg,life:1.8,ox:x,oz:z},opts||{}));
}
function updateProjectiles(dt){
  for(let i=projectiles.length-1;i>=0;i--){
    const p=projectiles[i]; p.life-=dt; p.g.position.x+=p.vx*dt; p.g.position.z+=p.vz*dt; FEAT.arrowTrail(p);
    if(p.v3){ p.vy-=p.grav*dt; if(p.wind){ p.vx+=p.wind.x*dt; p.vz+=p.wind.z*dt; } p.g.position.y+=p.vy*dt; const gp=p.g.position; p.g.lookAt(gp.x+p.vx,gp.y+p.vy,gp.z+p.vz);
      if(!p.mini){ if(saigaHit(gp.x,gp.y,gp.z)){ scene.remove(p.g); projectiles.splice(i,1); continue; }
        let hitE=null; for(const e of ents){ if(!e.hostile||e.dead||(p.hitSet&&p.hitSet.has(e))) continue; const rr=e.kind==='rider'?1.3:0.75;
          if(Math.hypot(e.pos.x-gp.x,e.pos.z-gp.z)<rr&&gp.y>e.pos.y+0.2&&gp.y<e.pos.y+(e.kind==='rider'?3.5:2.4)){ hitE=e; break; } }
        if(hitE){ damageEnt(hitE,p.dmg,p.ox,p.oz,'player',p); if(p.pierce>0){ p.pierce--; (p.hitSet||(p.hitSet=new Set())).add(hitE); } else { scene.remove(p.g); projectiles.splice(i,1); continue; } } }
      if(miniHit3D(p)){ projectiles.splice(i,1); continue; }
      if(gp.y<groundH(gp.x,gp.z)+0.05||p.life<=0){ gp.y=Math.max(gp.y,groundH(gp.x,gp.z)+0.05); FEAT.arrowGround(gp); stuckArrows.push(p.g); if(stuckArrows.length>10) scene.remove(stuckArrows.shift()); projectiles.splice(i,1); continue; }
      continue; }
    const x=p.g.position.x, z=p.g.position.z; let hit=false;
    if(p.owner!=='enemy'){
      if(p.owner==='player') sparks.emit(x,p.g.position.y,z,0,0,0,0.25,1,0.8,0.4,0);
      if(p.owner==='player'&&p.mini&&miniHitTest(p,x,z)){ scene.remove(p.g); projectiles.splice(i,1); continue; }
      if(p.owner==='player'&&G.target&&Math.hypot(G.target.x-x,G.target.z-z)<0.95){ const tdist=Math.hypot(G.target.x-x,G.target.z-z);
        const l=Math.hypot(p.vx,p.vz)||1; p.g.position.set(G.target.x-p.vx/l*0.62,groundH(G.target.x,G.target.z)+1.3+rand(-0.35,0.35),G.target.z-p.vz/l*0.62);
        stuckArrows.push(p.g); if(stuckArrows.length>8) scene.remove(stuckArrows.shift()); projectiles.splice(i,1); onTargetHit(p,tdist); continue; }
      if(p.owner==='player'&&!p.mini&&saigaHit(x,p.g.position.y,z)){ scene.remove(p.g); projectiles.splice(i,1); continue; }
      if(!p.harmless) for(const e of ents){ if(!e.hostile||e.dead) continue; if(p.owner==='ally'&&e.kind!=='rider'&&!p.any) continue; if(p.hitSet&&p.hitSet.has(e)) continue;
        if(Math.hypot(e.pos.x-x,e.pos.z-z)<(e.kind==='rider'?1.3:0.85)){ damageEnt(e,p.dmg,p.ox,p.oz,p.owner,p); if(p.pierce>0){ p.pierce--; (p.hitSet||(p.hitSet=new Set())).add(e); } else hit=true; break; } }
    } else if(!P.dead && Math.hypot(P.pos.x-x,P.pos.z-z)<1.2){ if(hurtPlayer(p.dmg,8,x-p.vx,z-p.vz,{arrow:true})) hit=true; }
    if(!hit&&p.life<=0&&p.stick){ if(p.stickY!==undefined) p.g.position.y=p.stickY; stuckArrows.push(p.g); if(stuckArrows.length>6) scene.remove(stuckArrows.shift()); projectiles.splice(i,1); continue; }
    if(hit||p.life<=0){ scene.remove(p.g); projectiles.splice(i,1); }
  }
}

/* ================= Combat ================= */
function sparkBurst(x,y,z,n,r,g,b,sp){ for(let i=0;i<n;i++) sparks.emit(x,y,z,rand(-1,1)*sp,rand(0.2,1.4)*sp,rand(-1,1)*sp,rand(0.25,0.5),r,g,b,9); }
function raiseAlarm(){ if(G.alarm) return; G.alarm=true; toast('Перси підняли тривогу',true); sfx.horn();
  for(const e of ents) if(e.camp&&e.kind==='rider'&&!e.dead&&e.state==='idle') { e.state='chase'; } }
function damageEnt(e,dmg,fx,fz,src,proj){
  if(e.dead) return;
  if(e.net){ NET.dealHit(e,dmg,fx,fz,src,proj); return; }
  if(e.champ){ FEAT.champHit(e,dmg,fx,fz,src,proj); return; }
  const hy=e.pos.y+(e.kind==='rider'?2.9:2.2);
  if(e.kind==='spear'){ const sm=FEAT.shieldCheck(e,fx,fz,src,proj); if(sm!==0.2) dmg*=sm; else { dmg*=0.2; floatText(e.pos.x,hy+0.4,e.pos.z,'Щит','block'); sfx.block(); sparkBurst(e.pos.x+Math.sin(e.facing)*0.6,e.pos.y+1.3,e.pos.z+Math.cos(e.facing)*0.6,6,0.9,0.9,1,3);
    if(src==='player'&&!G.shieldHint){ G.shieldHint=true; bark('Аргіс',LINE('projectiles-combat.arhis.01'),3.5);} } }
  dmg=FEAT.dmgMod(e,dmg,fx,fz,src,proj); dmg=Math.round(dmg);
  e.hp-=dmg; if(src==='player') FEAT.onDeal(dmg); e.flash=1; e.hurtShown=true;
  if(dmg>=4){ sparkBurst(e.pos.x,hy-0.6,e.pos.z,8,1,0.75,0.35,4); floatText(e.pos.x,hy,e.pos.z,String(dmg),(proj&&proj.heavy)||dmg>=28?'heavy':''); }
  if(src==='player'){ P.lastDealt=G.time; P.hurtSince=false; }
  if(e.camp && src==='player') raiseAlarm();
  if(e.kind==='rider'&&e.state==='hunt'&&src==='player'&&!e.refRider) herdAggro();
  if(e.refRider&&src!=='enemy') refAggro();
  if(e.dozor&&e.state==='patrol') e.state='warn';
  if(e.hp<=0){ killEnt(e); return; }
  if(e.kind==='sentry'&&G.night) G.sus=1;
  const l=Math.hypot(e.pos.x-fx,e.pos.z-fz)||1; e.kb.x+=(e.pos.x-fx)/l*2.5; e.kb.z+=(e.pos.z-fz)/l*2.5;
  if(e.kind==='forager'){ e.state='flee'; }
  if(e.kind==='rider'&&(e.state==='idle'||e.state==='return')) e.state='chase';
  if(e.state==='windup'&&e.kind!=='spear'&&e.kind!=='officer'){ e.state='idle'; if(e.ring) e.ring.visible=false; }
}
function killEnt(e){
  e.dead=true; e.deadT=0; if(e.ring) e.ring.visible=false; if(e.bar) e.bar.hidden=true; if(e.ind) e.ind.hidden=true;
  G.kills++; sfx.kill(); FEAT.onKill(e);
  if(e.kind==='rider'){ hitRes('horses',7); hitRes('morale',2); }
  else if(e.kind==='forager'){ hitRes('food',4); }
  else hitRes('morale',2);
}
function hurtPlayer(dmg,fear,fx,fz,o){
  if(P.iframes>0||P.dead||G.state!=='play'||G.endT>=0) return false;
  if(G.fistWin) dmg=Math.round(dmg*0.9);
  if(P.stance===2&&!P.mounted&&o&&o.src){ const a=Math.atan2(fx-P.pos.x,fz-P.pos.z); if(Math.abs(angDiff(P.heading,a))<1.2) dmg=Math.round(dmg*0.85); }
  if(FEAT.blockHit(dmg,fx,fz,o)) return true;
  P.hp-=dmg; FEAT.onHurt(dmg); P.flash=1; P.iframes=0.35; G.shake=Math.max(G.shake,0.4); sfx.hurt(); P.hurtSince=true;
  ui.vig.style.transition='none'; ui.vig.style.opacity=1; requestAnimationFrame(()=>{ui.vig.style.transition='opacity .6s'; ui.vig.style.opacity=0;});
  floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'-'+dmg,'hurt');
  addFear(fear);
  if(P.hp<=0){ P.hp=0; P.dead=true; P.deadT=0; P.drawing=false; G.slow=0.8; }
  return true;
}
function addFear(n){ P.fear=clamp(P.fear+n*(P.horseFed>0?0.75:1)*(1-P.will/150)*(G.blessed?0.75:1)*(G.amulet?0.85:1)*(G.oath?0.85:1),0,100); }

/* ================= Herd event ================= */
let herders=[], herdRiders=[], herdT=0;
function startHerdEvent(){
  G.herd='active'; herdT=0;
  for(let i=0;i<2;i++) herders.push(mkEnt('herder',-8+i*3,-26,0,{look:SCY[i+1]}));
  for(let i=0;i<5;i++){ const c=cow(-10+rand(-3,4),-30+rand(-3,3),['#5a4030','#e0d6c0','#3a2a20'][i%3]); cattleList.push({c,pos:new V(c.g.position.x,0,c.g.position.z)}); }
  for(let i=0;i<3;i++){ const r=mkEnt('rider',18+i*3,-60,0,{hostile:true,hp:40}); r.state='hunt'; herdRiders.push(r); }
  G.herdStart={x:-8,z:-26};
  addOpt('herd','Прикрий пастухів від вершників');
  lines([['Аргіс',LINE('projectiles-combat.arhis.02'),3]]);
}
function herdAggro(){ if(G.herd!=='active'||G.herdAggro) return; G.herdAggro=true; herdT=0; for(const r of herdRiders) if(!r.dead){ r.state='chase'; } bark('Пастух',LINE('projectiles-combat.pastukh.01'),3); }
function updateHerd(dt){
  if(G.herd!=='active') return;
  herdT+=dt;
  for(const h of herders){ if(h.state!=='caught'){ h.state='run'; } }
  // herders and cattle run toward the camp
  for(const c of cattleList){ const dx=CAMP.x-c.pos.x, dz=CAMP.z-c.pos.z, l=Math.hypot(dx,dz)||1; c.pos.x+=dx/l*4.6*dt; c.pos.z+=dz/l*4.6*dt;
    c.c.g.position.set(c.pos.x,groundH(c.pos.x,c.pos.z),c.pos.z); c.c.g.rotation.y=Math.atan2(dx,dz); c.c.moved=G.clock; c.c.phase=(c.c.phase||0)+dt*9; c.c.legs.forEach((lg,k)=>lg.rotation.x=Math.sin(c.c.phase+(k%2?Math.PI:0))*0.5); }
  const lead=herders[0];
  const moved=lead?Math.hypot(lead.pos.x-G.herdStart.x,lead.pos.z-G.herdStart.z):0;
  if((G.herdAggro&&(herdT>9||moved>62)) || herdRiders.every(r=>r.dead)){
    G.herd='saved'; setOpt('herd','done'); addWill(20,'прикрив пастухів'); bark('Пастух',LINE('projectiles-combat.pastukh.02'),3.5);
    for(const r of herdRiders) if(!r.dead&&r.state==='hunt') r.state='return';
    return;
  }
  if(!G.herdAggro){
    for(const r of herdRiders){ if(r.dead) continue; for(const h of herders){ if(Math.hypot(r.pos.x-h.pos.x,r.pos.z-h.pos.z)<3){
      G.herd='lost'; setOpt('herd','fail'); hitRes('food',-8); R.food=Math.min(100,R.food); toast('Стадо дісталося персам',true);
      bark('Аргіс',LINE('projectiles-combat.arhis.03'),3.5);
      herders.forEach(x=>x.state='caught'); herdRiders.forEach(x=>{ if(!x.dead) x.state='return'; });
      cattleList.forEach(c=>{ c.lost=true; });
      return; } } }
  }
}
function updateLostCattle(dt){
  if(G.herd!=='lost') return;
  for(const c of cattleList){ const dx=PCAMP.x-c.pos.x, dz=PCAMP.z-c.pos.z, l=Math.hypot(dx,dz); if(l<12) continue; c.pos.x+=dx/l*3*dt; c.pos.z+=dz/l*3*dt; c.c.g.position.set(c.pos.x,groundH(c.pos.x,c.pos.z),c.pos.z); c.c.g.rotation.y=Math.atan2(dx,dz); c.c.moved=G.clock; }
}

/* ================= Entity AI ================= */
function updateEnt(e,dt){
  if(e.net){ NET.updAvatar(e,dt); return; }
  const h=e.h, p=basePose();
  e.flash=Math.max(0,e.flash-dt*7);
  if(e.dead){
    if(e.kind==='rider'&&e.h&&e.H){ e.deadT+=dt; FEAT.deadRider(e,dt); return; }
    e.deadT+=dt;
    if(e.kind==='rider'){ if(!horseDie(e.H,true)) e.H.rig.rotation.z=lerp(e.H.rig.rotation.z,1.4,Math.min(1,dt*4)); animHorse(e.H,dt,0,false); p.bx=-1.2; }
    else { p.bx=-1.5; p.aLx=-2.4; p.aRx=-2.6; }
    e.pos.x+=e.kb.x*dt; e.pos.z+=e.kb.z*dt; e.kb.multiplyScalar(Math.exp(-6*dt));
    applyPose(h,p,dt); setFlash(h,e.flash,false);
    e.root.position.set(e.pos.x,groundH(e.pos.x,e.pos.z)-Math.max(0,e.deadT-3)*0.6,e.pos.z);
    if(e.deadT>5) removeEnt(e);
    return;
  }
  if(e.down&&FEAT.entDown&&!e.champ){ FEAT.entDown(e,dt); return; }
  if(G.duelOn&&e.hostile&&!e.champ){ FEAT.spectate(e,dt); return; }
  if(e.stun>0&&!e.H){ FEAT.stunned(e,dt); return; }
  if(e.champ){ FEAT.champ(e,dt); return; }
  if(e.riding){ p.lL=-1.2; p.lR=-1.2; p.aLx=-0.9; p.aRx=-0.9; p.aLz=0.4; p.aRz=-0.4; applyPose(h,p,dt); return; }
  const dx=P.pos.x-e.pos.x, dz=P.pos.z-e.pos.z, dist=Math.hypot(dx,dz)||0.001, toA=Math.atan2(dx,dz);
  e.t+=dt; e.cd-=dt;
  let mvx=0,mvz=0,sp=0;
  const pOk=!P.dead && G.endT<0;
  switch(e.kind){
    case 'spear':{
      const active=(G.alarm||dist<30)&&pOk;
      if(active && dist<26) e.facing=turnTo(e.facing,toA,1.3*dt); else e.facing=turnTo(e.facing,e.baseFacing,1*dt);
      const back=Math.hypot(e.post.x-e.pos.x,e.post.z-e.pos.z); if(back>0.8){ mvx=(e.post.x-e.pos.x)/back; mvz=(e.post.z-e.pos.z)/back; sp=2; }
      p.aLx=-0.9;
      if(e.state==='idle'){ if(active && dist<4.4 && Math.abs(angDiff(e.facing,toA))<0.9 && e.cd<=0){ e.state='windup'; e.t=0; e.ring.visible=true; } }
      else if(e.state==='windup'){ const k=clamp(e.t/0.55,0,1); p.aRx=lerp(-0.2,0.6,k); p.bz=-0.25*k; e.ring.scale.setScalar(3.6*(0.5+0.5*k)); e.ring.material.opacity=0.35+0.6*k;
        if(e.t>=0.55){ e.state='strike'; e.t=0; e.ring.visible=false; noise(0.12,700,1800,1.2,0.18);
          if(dist<4.8 && Math.abs(angDiff(e.facing,toA))<1.0) hurtPlayer(16,32,e.pos.x,e.pos.z,{src:e}); } }
      else if(e.state==='strike'){ p.aRx=-0.35; p.bz=0.45; p.ux=0.25; if(e.t>=0.3){ e.state='idle'; e.cd=1.3; } }
      break;}
    case 'archer':{
      const active=(G.alarm||dist<26)&&pOk;
      if(active&&!G.alarm&&dist<26) raiseAlarm();
      if(e.state==='idle'){ e.facing=turnTo(e.facing,active?toA:e.baseFacing,3*dt); if(active && dist<36 && e.cd<=0){ e.state='aim'; e.t=0; } }
      else if(e.state==='aim'){ e.facing=turnTo(e.facing,toA,5*dt); p.aLx=-1.57; p.aRx=-1.45; p.aRz=-0.35; p.uy=-0.25;
        if(e.t>=1.0){ const tt=dist/26; const tx=P.pos.x+P.vx*tt*0.8, tz=P.pos.z+P.vz*tt*0.8; const ax=tx-e.pos.x, az=tz-e.pos.z, al=Math.hypot(ax,az)||1;
          spawnArrow('enemy',e.pos.x+ax/al*0.8,e.pos.y+1.6,e.pos.z+az/al*0.8,ax/al,az/al,26,9); tone('triangle',260,120,0.15,0.1);
          e.state='idle'; e.cd=rand(2.4,3.6); } }
      break;}
    case 'forager':{
      if(e.state==='idle'){ e.facing+=Math.sin(G.clock*0.5+e.phase)*dt*0.5; p.ux=0.6; p.aRx=-1.2+Math.sin(G.clock*4+e.phase)*0.4; if(dist<17&&pOk){ e.state='flee'; bark('Аргіс',LINE('entity-ai.arhis.01'),3); } }
      else if(e.state==='flee'){ const fx=PCAMP.x-e.pos.x, fz=PCAMP.z-e.pos.z, fl=Math.hypot(fx,fz)||1; mvx=fx/fl; mvz=fz/fl; sp=5.2; e.facing=Math.atan2(mvx,mvz);
        if(fl<14){ e.dead=true; removeEnt(e); return; } }
      break;}
    case 'rider':{
      let tx=e.post.x, tz=e.post.z, want=null;
      if(e.state==='hunt'){ const h0=(e.huntList||herders).find(x=>x.state!=='caught'&&!x.dead); if(h0){ tx=h0.pos.x; tz=h0.pos.z; } sp=8.5; want=Math.atan2(tx-e.pos.x,tz-e.pos.z); }
      else if(e.state==='patrol'){ const w=e.wps[e.wi||0]; if(Math.hypot(w.x-e.pos.x,w.z-e.pos.z)<4) e.wi=((e.wi||0)+1)%e.wps.length; sp=5.5; want=Math.atan2(w.x-e.pos.x,w.z-e.pos.z); }
      else if(e.state==='warn'){ sp=12.6; want=Math.atan2(PCAMP.x-e.pos.x,PCAMP.z-e.pos.z); }
      else if(e.state==='chase'){
        if(!pOk){ e.state='return'; break; }
        const lead=Math.min(1,dist/14); tx=P.pos.x+P.vx*lead*0.6; tz=P.pos.z+P.vz*lead*0.6; sp=e.pursuer?13:12.3;
        want=Math.atan2(tx-e.pos.x,tz-e.pos.z);
        if(!G.pursuit && !e.free && Math.hypot(e.pos.x-PCAMP.x,e.pos.z-PCAMP.z)>78){ e.state='return'; }
        if(dist<3.6 && e.cd<=0 && Math.abs(angDiff(e.facing,toA))<1.3){ e.state='windup'; e.t=0; e.ring.visible=true; }
      }
      else if(e.state==='windup'){ sp=11; want=toA; const k=clamp(e.t/0.32,0,1); p.aRx=lerp(-0.2,0.7,k); e.ring.scale.setScalar(3.2*(0.5+0.5*k)); e.ring.material.opacity=0.4+0.5*k;
        if(e.t>=0.32){ e.ring.visible=false; noise(0.12,700,1800,1.2,0.18); if(dist<4.2) hurtPlayer(12,16,e.pos.x,e.pos.z,{src:e,rider:true}); e.state='pass'; e.t=0; e.cd=1.8; } }
      else if(e.state==='pass'){ sp=12; p.aRx=-0.3; if(e.t>1.1) e.state=e.flee?'flee':'chase'; }
      else if(e.state==='return'){ sp=7; want=Math.atan2(e.post.x-e.pos.x,e.post.z-e.pos.z); if(Math.hypot(e.post.x-e.pos.x,e.post.z-e.pos.z)<3){ e.state='idle'; e.facing=e.baseFacing; }
        if(G.alarm&&e.camp&&pOk&&dist<40) e.state='chase'; }
      else if(e.state==='flee'){ sp=12; want=Math.atan2(PCAMP.x-e.pos.x,PCAMP.z-e.pos.z); if(Math.hypot(e.pos.x-PCAMP.x,e.pos.z-PCAMP.z)<20){ e.dead=true; removeEnt(e); return; } }
      else if(e.state==='idle'){ sp=0; if(G.alarm&&e.camp&&pOk&&dist<60) e.state='chase'; }
      if(want!==null) e.facing=turnTo(e.facing,want,2.6*dt);
      e.speed=lerp(e.speed||0,sp,Math.min(1,dt*3));
      e.pos.x+=Math.sin(e.facing)*e.speed*dt; e.pos.z+=Math.cos(e.facing)*e.speed*dt;
      sp=0; mvx=0; mvz=0;
      animHorse(e.H,dt,e.speed,false);
      p.lL=-0.7; p.lR=-0.7; p.ux=0.1+e.speed*0.012;
      if(e.speed>8){ e.dustT=(e.dustT||0)+dt*e.speed*0.5; if(e.dustT>1){ e.dustT=0; hoofDust(e.pos,e.facing,e.speed); } }
      break;}
    case 'scy':{
      let tx=e.pos.x, tz=e.pos.z, spd=0, want=null;
      if(e.mode==='follow'&&pOk&&!e.riding){
        const hx=Math.sin(P.heading), hz=Math.cos(P.heading), s=e.slot;
        tx=P.pos.x-hx*s.back+hz*s.side; tz=P.pos.z-hz*s.back-hx*s.side;
        const d=Math.hypot(tx-e.pos.x,tz-e.pos.z);
        if(d>75&&!G.cine){ const bx=P.pos.x-hx*40, bz=P.pos.z-hz*40; e.pos.set(bx+rand(-6,6),0,bz+rand(-6,6)); e.facing=P.heading; e.speed=P.speed; }
        spd=d<2?Math.min(P.speed,19):clamp(d*1.4+P.speed*0.6,0,19.5); if(d<2&&P.speed<0.8) spd=0;
        want=d>1.2?Math.atan2(tx-e.pos.x,tz-e.pos.z):(P.speed>1?P.heading:null);
      } else if(e.mode==='hold'){ const d=Math.hypot(e.hold.x-e.pos.x,e.hold.z-e.pos.z); if(d>2.5){ spd=Math.min(d*1.4,13); want=Math.atan2(e.hold.x-e.pos.x,e.hold.z-e.pos.z); } else if(e.holdFace!==undefined) want=e.holdFace; }
      else if(e.mode==='race'&&G.race&&G.race.state==='run'){ const tgt=raceTarget(e.ri); const d=Math.hypot(tgt.x-e.pos.x,tgt.z-e.pos.z);
        if(d<7) e.ri++; spd=e.raceSpd*(e.ri>=RACE_POSTS.length?1.04:1)*(e.trip>0?0.35:1); want=Math.atan2(tgt.x-e.pos.x,tgt.z-e.pos.z);
        if(!(e.jy>0)){ const ax=e.pos.x+Math.sin(e.facing)*3.2, az=e.pos.z+Math.cos(e.facing)*3.2; if(hurdleCross(e.pos.x,e.pos.z,ax,az,false)){ if(Math.random()<0.8) e.jv=6.6; else e.willTrip=true; } }
        const hc=hurdleCross(e.lx||e.pos.x,e.lz||e.pos.z,e.pos.x,e.pos.z,e.jy>0.4); if(hc==='hit'){ e.trip=1.2; noise(0.15,200,500,1,0.12); } e.lx=e.pos.x; e.lz=e.pos.z; if(e.trip>0) e.trip-=dt; }
      else if(e.mode==='race'){ spd=0; want=e.holdFace; }
      else { if(dist<9&&pOk) want=toA; }
      if(want!==null) e.facing=turnTo(e.facing,want,(e.mode==='race'?2.4:3.2)*dt);
      e.speed=lerp(e.speed||0,spd,Math.min(1,dt*2.4));
      e.pos.x+=Math.sin(e.facing)*e.speed*dt; e.pos.z+=Math.cos(e.facing)*e.speed*dt;
      if(e.jv||e.jy>0){ e.jv=(e.jv||0)-17*dt; e.jy=Math.max(0,(e.jy||0)+e.jv*dt); if(e.jy<=0){ e.jy=0; e.jv=0; } } e.H.jumping=e.jy>0.05;
      animHorse(e.H,dt,e.speed,e.mode==='idle'&&e.speed<0.3);
      p.lL=-0.7; p.lR=-0.7; p.ux=0.1+e.speed*0.012;
      if(e.speed>8&&waterDepth(e.pos.x,e.pos.z)<0){ e.dustT=(e.dustT||0)+dt*e.speed*0.5; if(e.dustT>1){ e.dustT=0; hoofDust(e.pos,e.facing,e.speed); } }
      // the squad shoots at Persians who are already fighting
      if(e.mode==='follow'&&pOk&&e.cd<=0){ let best=null,bd=34;
        for(const t of ents){ if(!t.hostile||t.dead) continue; const ok=(t.kind==='rider'&&['chase','hunt','windup','pass','warn','flee'].includes(t.state))||((t.kind==='spear'||t.kind==='archer'||t.kind==='officer')&&G.alarm)||(t.kind==='forager'&&t.state==='flee'); if(!ok) continue;
          const dd=Math.hypot(t.pos.x-e.pos.x,t.pos.z-e.pos.z); if(dd<bd){bd=dd;best=t;} }
        if(best){ const tt=bd/30, sp2=best.kind==='rider'?(best.speed||0):0, txx=best.pos.x+Math.sin(best.facing)*sp2*tt, tzz=best.pos.z+Math.cos(best.facing)*sp2*tt, ax=txx-e.pos.x, az=tzz-e.pos.z, al=Math.hypot(ax,az)||1;
          spawnArrow('ally',e.pos.x+ax/al,e.pos.y+2.4,e.pos.z+az/al,ax/al,az/al,30,best.kind==='spear'?14:11,{any:true}); tone('triangle',300,140,0.12,0.06); e.shootT=0.5; e.cd=rand(2.0,3.2); }
        else e.cd=0.4; }
      if(e.shootT>0){ e.shootT-=dt; p.aLx=-1.57; p.aRx=-1.45; p.aRz=-0.35; }
      sp=0; mvx=0; mvz=0;
      break;}
    case 'sentry':{
      p.aLx=-1.25; p.aLz=0.25;
      if(!G.alarm&&!NIGHT.alarmed){
        if(e.state==='patrol'){ const w=e.wps[e.wi], fx=w.x-e.pos.x, fz=w.z-e.pos.z, fl=Math.hypot(fx,fz); if(fl<0.8){ e.wi=(e.wi+1)%e.wps.length; e.state='look'; e.t=0; } else { mvx=fx/fl; mvz=fz/fl; sp=1.3; e.facing=turnTo(e.facing,Math.atan2(fx,fz),3*dt); } }
        else if(e.state==='look'){ e.facing+=Math.sin(e.t*1.3)*dt*1.1; if(e.t>3.2) e.state='patrol'; }
        else if(e.state==='suspect'){ e.facing=turnTo(e.facing,toA,2*dt); if(e.t>3&&G.sus<0.45) e.state='patrol'; }
        const R0=P.mounted?21:13, ang=Math.abs(angDiff(e.facing,toA));
        if(pOk&&dist<R0&&ang<0.95){ const k=(1-dist/R0)*(P.mounted?1.7:1)*(P.speed>4.5?1.6:P.speed<0.6?0.45:1); G.sus=Math.min(1,G.sus+dt*(0.35+1.5*k));
          if(G.sus>0.55&&e.state!=='suspect'){ e.state='suspect'; e.t=0; bark('Вартовий',LINE('entity-ai.vartovyi.01'),1.8); } }
        if(pOk&&dist<1.6) G.sus=1;
      } else { e.facing=turnTo(e.facing,toA,4*dt);
        if(e.state==='windup'){ const k=clamp(e.t/0.5,0,1); p.aRx=lerp(-0.4,-2.6,k); if(e.ring){ e.ring.visible=true; e.ring.scale.setScalar(3*(0.5+0.5*k)); e.ring.material.opacity=0.35+0.6*k; }
          if(e.t>=0.5){ e.state='hunt'; e.cd=1.3; if(e.ring) e.ring.visible=false; noise(0.1,700,1800,1.2,0.15); if(pOk&&dist<2.6&&Math.abs(angDiff(e.facing,toA))<1.0) hurtPlayer(9,10,e.pos.x,e.pos.z,{src:e}); } }
        else if(dist>1.8&&pOk){ mvx=dx/dist; mvz=dz/dist; sp=3.4; } else if(pOk&&e.cd<=0){ e.state='windup'; e.t=0; } }
      break;}
    case 'herder':{
      if(e.state==='run'){ const tg=e.runTo||CAMP; const fx=tg.x-e.pos.x, fz=tg.z-e.pos.z, fl=Math.hypot(fx,fz)||1; if(fl>12){ mvx=fx/fl; mvz=fz/fl; sp=4.6; e.facing=Math.atan2(mvx,mvz); } }
      else if(e.state==='caught'){ p.aLx=-2.8; p.aRx=-2.8; }
      break;}
    case 'hunter':{
      e.facing=turnTo(e.facing,toA,3*dt); p.aLx=-1.57; p.aRx=-1.45; p.aRz=-0.35;
      if(e.cd<=0){ let best=null,bd=40; for(const r of ents){ if(r.kind!=='rider'||r.dead||!r.pursuer) continue; const d=Math.hypot(r.pos.x-e.pos.x,r.pos.z-e.pos.z); if(d<bd){bd=d;best=r;} }
        if(best){ const tt=bd/30, tx=best.pos.x+Math.sin(best.facing)*best.speed*tt, tz=best.pos.z+Math.cos(best.facing)*best.speed*tt, ax=tx-e.pos.x, az=tz-e.pos.z, al=Math.hypot(ax,az)||1;
          e.facing=Math.atan2(ax,az); spawnArrow('ally',e.pos.x+ax/al,e.pos.y+1.6,e.pos.z+az/al,ax/al,az/al,30,16); }
        e.cd=rand(1.5,2.3); }
      break;}
    case 'prisoner':{ p.lL=-1.4; p.lR=-1.3; p.by=-0.55; p.ux=0.3; p.aLx=-0.6; p.aRx=-0.4; break;}
    case 'elder': case 'npc': case 'kid':{
      const job=e.talking?null:e.job, ck=G.clock+e.phase;
      if(job==='sit'){ p.lL=-1.45; p.lR=-1.35; p.by=-0.52; p.ux=0.18; p.aLx=-0.5; p.aRx=-0.5;
        if(Math.sin(ck*0.6)>0.55){ p.aRx=-1.3+Math.sin(ck*5)*0.35; p.uy=Math.sin(ck*0.9)*0.3; } e.facing=turnTo(e.facing,e.baseFacing,2*dt); }
      else if(job==='stir'){ p.aRx=-1.15+Math.sin(ck*2.2)*0.18; p.aRz=-0.25+Math.cos(ck*2.2)*0.3; p.aLx=-0.8; p.ux=0.35; e.facing=e.baseFacing; }
      else if(job==='hammer'&&(ck%18)>12.5){ const r=(ck%18)-12.5; p.aRx=-0.15; p.aRz=-0.05; p.aLx=r<2.2?-2.7:-0.25; p.aLz=r<2.2?-0.3:0.1; p.uy=r>2.2?Math.sin(ck*0.9)*0.55:0; p.ux=-0.08; e.facing=turnTo(e.facing,e.baseFacing+(r>2.2?0.9:0),2*dt);
        if(r<0.05&&G.state==='play'&&dist<14&&!e.sighed){ e.sighed=true; bark('Коваль',['Ух... Перепочину трохи.','Руки гудуть. Ще трохи, і за роботу.','Спека біля горна, як у пеклі.'][(Math.random()*3)|0],2.4); } if(r>1) e.sighed=false; }
      else if(job==='hammer'){ const c=(ck*1.5)%1; p.aRx=c<0.62?lerp(-0.5,-2.7,c/0.62):lerp(-2.7,-0.5,clamp((c-0.62)/0.1,0,1)); p.ux=0.35; p.aLx=-0.9; e.facing=e.baseFacing;
        if(c>=0.72&&!e.hit){ e.hit=true; const a=e.anvil; for(let i=0;i<6;i++) sparks.emit(a.x,groundH(a.x,a.z)+0.9,a.z,rand(-2,2),rand(1,3),rand(-2,2),rand(0.2,0.45),1,0.7,0.3,9);
          if(G.state==='play'&&dist<26) tone('square',1200+rand(-80,80),900,0.09,0.05*(1-dist/26)); }
        if(c<0.6) e.hit=false; }
      else if(job==='walk'){
        if(e.wait>0){ e.wait-=dt; } else { const tg=e.path[e.wp||0], fx=tg.x-e.pos.x, fz=tg.z-e.pos.z, fl=Math.hypot(fx,fz);
          if(fl<0.6){ e.wp=((e.wp||0)+1)%e.path.length; if(!e.led) e.wait=rand(1,3); } else { mvx=fx/fl; mvz=fz/fl; sp=e.spd; e.facing=turnTo(e.facing,Math.atan2(fx,fz),4*dt); } }
        if(e.jug){ p.aLx=-2.9; p.aLz=-0.3; }
        if(e.led){ p.aLx=-0.9; p.aLz=0.5; const L=e.led; const bx=e.pos.x-Math.sin(e.facing)*2.4+Math.cos(e.facing)*0.6, bz=e.pos.z-Math.cos(e.facing)*2.4-Math.sin(e.facing)*0.6;
          const lx=bx-L.root.position.x, lz=bz-L.root.position.z, ll=Math.hypot(lx,lz); let hs=0; if(ll>0.15){ hs=Math.min(ll*3,e.spd*1.4); L.root.position.x+=lx/ll*hs*dt; L.root.position.z+=lz/ll*hs*dt; L.root.rotation.y=turnTo(L.root.rotation.y,Math.atan2(lx,lz),3*dt); }
          L.root.position.y=groundH(L.root.position.x,L.root.position.z); animHorse(L,dt,hs*0.9,false); } }
      else if(job==='circle'){ e.ang+=dt*e.spd/e.rad; e.pos.x=e.center.x+Math.sin(e.ang)*e.rad; e.pos.z=e.center.z+Math.cos(e.ang)*e.rad;
        e.facing=e.ang+Math.PI/2; e.phase+=dt*e.spd*2.6; walkInto(p,e.phase,1.3); p.aRx=-0.6+Math.sin(e.phase)*0.6; }
      else if(job==='watch'){ const tg=e.watchPos, fx=tg.x-e.pos.x, fz=tg.z-e.pos.z, fl=Math.hypot(fx,fz);
        if(fl>0.5){ mvx=fx/fl; mvz=fz/fl; sp=e.kind==='kid'?3.4:2.4; e.facing=turnTo(e.facing,Math.atan2(fx,fz),6*dt); } else e.facing=turnTo(e.facing,e.watchFace,4*dt);
        if(e.throwT>0){ e.throwT-=dt; const q=e.throwT; if(q>0.3){ p.aLx=0.9; p.aRx=0.9; p.ux=-0.25; } else { p.aLx=-2.9; p.aRx=-2.9; p.ux=0.2; } }
        else if(e.cheerT>0){ e.cheerT-=dt; p.aLx=-2.8; p.aRx=-2.8; p.aLz=0.4; p.aRz=-0.4; p.by=Math.abs(Math.sin(G.clock*11))*0.22; } }
      else if(job==='spar'){ const c=(ck*0.9)%1; p.aRx=c<0.5?lerp(-0.4,-2.4,c/0.5):lerp(-2.4,-0.4,(c-0.5)/0.5); p.aRz=-0.5; p.aLx=-0.9; p.ux=0.2; p.bz=Math.sin(ck*1.8)*0.15; e.facing=e.baseFacing+Math.sin(ck*0.9)*0.2;
        if(c>0.45&&c<0.5&&!e.hit){ e.hit=true; if(G.state==='play'&&dist<20) tone('square',900+rand(-60,60),600,0.06,0.04*(1-dist/20)); } if(c<0.4) e.hit=false; }
      else if(job==='follow'){ const tx=P.pos.x-Math.sin(P.heading)*1.6, tz=P.pos.z-Math.cos(P.heading)*1.6, fx=tx-e.pos.x, fz=tz-e.pos.z, fl=Math.hypot(fx,fz);
        if(fl>1){ mvx=fx/fl; mvz=fz/fl; sp=Math.min(fl*1.8,7.5); e.facing=turnTo(e.facing,Math.atan2(fx,fz),6*dt); } }
      else if(job==='lost'){ p.lL=-1.45; p.lR=-1.35; p.by=-0.52; p.ux=0.5; p.aLx=-2.2; p.aRx=-2.2; }
      else if(job==='archery'){ const tg=e.target, c=(ck*0.3)%1; e.facing=Math.atan2(tg.x-e.pos.x,tg.z-e.pos.z);
        if(c<0.55){ p.aLx=-1.57; p.aRx=-1.45; p.aRz=0.35; p.uy=0.2; }
        if(c>=0.5&&!e.shot){ e.shot=true; const ax=tg.x-e.pos.x, az=tg.z-e.pos.z, al=Math.hypot(ax,az); spawnArrow('ally',e.pos.x+ax/al,e.pos.y+1.35,e.pos.z+az/al,ax/al,az/al,32,0,{life:(al-1.62)/32,stick:true,harmless:true,stickY:groundH(tg.x,tg.z)+1.3+rand(-0.3,0.3)}); }
        if(c<0.4) e.shot=false; }
      else if(job&&FEAT.job(job,e,p,dt,ck,dist)){}
      else { e.facing=turnTo(e.facing,(G.talk&&G.talk.e===e)?toA:e.baseFacing,2*dt); }
      if(e.kind==='kid'&&!job){ p.by=Math.abs(Math.sin(G.clock*5+e.phase))*0.15; }
      if(G.state==='play'&&e.line&&!e.reply&& !e.barked && dist<7 && !P.dead){ e.barked=true; bark(e.who,e.line,3.5); }
      break;}
  }
  if(sp){ e.pos.x+=mvx*sp*dt; e.pos.z+=mvz*sp*dt; e.phase+=dt*sp*2.2; walkInto(p,e.phase,sp>3.2?1.3:1); }
  e.pos.x+=e.kb.x*dt; e.pos.z+=e.kb.z*dt; e.kb.multiplyScalar(Math.exp(-7*dt));
  e.pos.y=floorAt(e.pos.x,e.pos.z);
  if(FEAT.entPose) FEAT.entPose(e,p,dt);
  applyPose(h,p,dt);
  e.root.position.copy(e.pos); if(e.jy) e.root.position.y+=e.jy; e.root.rotation.y=e.facing;
  setFlash(h,e.flash*0.9,false); if(e.H) setFlash(e.H,e.flash*0.6,false);
  if(e.ring&&e.ring.visible) e.ring.position.set(e.pos.x,e.pos.y+0.06,e.pos.z);
}
// solid bodies: people, animals and the camp pen fence block the hero
function _pc(o,x,z,m){ const dx=o.x-x, dz=o.z-z, d=Math.hypot(dx,dz); if(d<m&&d>0.001){ o.x+=dx/d*(m-d); o.z+=dz/d*(m-d); } }
function _pLong(o,x,z,ry,half,rr,r){ const fx=Math.sin(ry), fz=Math.cos(ry); let t=(o.x-x)*fx+(o.z-z)*fz; t=clamp(t,-half,half); _pc(o,x+fx*t,z+fz*t,rr+r); }
function bodyCollide(o,r){
  for(const e of ents){ if(e.dead||e.hostile||e.riding===P||e.asleep) continue; if(Math.abs(e.pos.x-o.x)>4||Math.abs(e.pos.z-o.z)>4) continue; if(Math.abs((e.pos.y||0)-(o.y||0))>1.2) continue;
    if(e.H) _pLong(o,e.pos.x,e.pos.z,e.facing||0,0.7,0.5,r); else _pc(o,e.pos.x,e.pos.z,(e.scale&&e.scale<0.8?0.3:0.4)+r); }
  for(const c of COWS){ const g=c.g.position; if(Math.abs(g.x-o.x)<4&&Math.abs(g.z-o.z)<4) _pLong(o,g.x,g.z,c.g.rotation.y,0.55,0.45,r); }
  if(typeof OXEN!=='undefined') for(const x of OXEN){ const g=x.g.position; if(Math.abs(g.x-o.x)<4&&Math.abs(g.z-o.z)<4) _pLong(o,g.x,g.z,x.g.rotation.y,0.7,0.55,r); }
  for(const n of campNPC){ const H=n.grazeHorse; if(!H) continue; const g=H.root.position; if(Math.abs(g.x-o.x)<4&&Math.abs(g.z-o.z)<4) _pLong(o,g.x,g.z,H.root.rotation.y,0.7,0.45,r); }
  if(typeof flock!=='undefined') for(const sh of flock){ const g=sh.g.position; if(Math.abs(g.x-o.x)<3&&Math.abs(g.z-o.z)<3) _pc(o,g.x,g.z,0.45+r); }
  for(const d of dogs){ if(d.pos&&Math.abs(d.pos.x-o.x)<2&&Math.abs(d.pos.z-o.z)<2) _pc(o,d.pos.x,d.pos.z,0.3+r); }
  if(!P.mounted&&P.H&&P.H.root.visible&&P.H.root.parent) _pLong(o,HS.pos.x,HS.pos.z,HS.heading||0,0.7,0.45,r);
  const pen=G.pen; if(pen){ const dx=o.x-pen.x, dz=o.z-pen.z, d=Math.hypot(dx,dz); if(Math.abs(d-7)<r+0.15&&d>0.01){
      let a=Math.atan2(dx,dz); if(a<0) a+=TAU; const gap=a>3/14*TAU&&a<4/14*TAU; if(!gap){ const tgt=d<7?7-r-0.15:7+r+0.15; o.x=pen.x+dx/d*tgt; o.z=pen.z+dz/d*tgt; } } } }
function pushOut(o,r,foot){
  for(const ob of obstacles){ if(foot&&ob.np) continue; const dx=o.x-ob.x, dz=o.z-ob.z, d=Math.hypot(dx,dz), m=ob.r+r; if(d<m&&d>0.001){ o.x+=dx/d*(m-d); o.z+=dz/d*(m-d); } }
}
function separate(){
  const list=ents.filter(e=>!e.dead&&!e.riding&&(e.kind==='rider'||e.kind==='scy'||e.kind==='sentry'||e.kind==='spear'||e.kind==='archer'||e.kind==='officer'||e.kind==='forager'||e.kind==='herder'));
  for(let i=0;i<list.length;i++){ const a=list[i];
    for(let j=i+1;j<list.length;j++){ const b=list[j]; const dx=b.pos.x-a.pos.x, dz=b.pos.z-a.pos.z, m=a.radius+b.radius; if(dx>=m||dx<=-m||dz>=m||dz<=-m) continue; const d=Math.hypot(dx,dz);
      if(d<m&&d>0.0001){ const push=(m-d)/2; a.pos.x-=dx/d*push; a.pos.z-=dz/d*push; b.pos.x+=dx/d*push; b.pos.z+=dz/d*push; } }
    if(a.hostile && !P.dead){ const dx=a.pos.x-P.pos.x, dz=a.pos.z-P.pos.z, d=Math.hypot(dx,dz), m=a.radius+1.1;
      if(d<m&&d>0.0001){ const k=a.kind==='spear'?0.15:0.6; a.pos.x+=dx/d*(m-d)*k; a.pos.z+=dz/d*(m-d)*k; P.pos.x-=dx/d*(m-d)*(1-k); P.pos.z-=dz/d*(m-d)*(1-k);
        if(a.kind==='spear'&&P.speed>9){ P.speed*=0.4; addFear(18); } } }
    if(a.kind==='scy'&&!P.dead){ const dx=a.pos.x-P.pos.x, dz=a.pos.z-P.pos.z, d=Math.hypot(dx,dz), m=a.radius+(P.mounted?1.4:0.7); if(d<m&&d>0.0001){ a.pos.x+=dx/d*(m-d); a.pos.z+=dz/d*(m-d); } }
    if(a.kind!=='rider') pushOut(a.pos,a.radius);
  }
}

/* ================= Input ================= */
const keys={}, mouse={x:0,y:0,t:-1e9};
let actHeld=false, actPressed=-9, gallopTouch=false;
window.addEventListener('keydown',e=>{
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  if(e.code==='Escape'&&performance.now()-(CAM.unlockT||0)<400) return;
  if(e.code==='Escape'||e.code==='KeyP'){ if(G.state==='play') pause(); else if(G.state==='paused') resume(); return; }
  if(G.state==='choice'){ if(e.code==='Digit1') choose(0); else if(e.code==='Digit2') choose(1); else if(e.code==='Digit3') choose(2); return; }
  if(G.state!=='play'||e.repeat){ keys[e.code]=true; return; }
  keys[e.code]=true;
  if(e.code==='KeyR'){ toggleHorse(); return; }
  if(e.code==='KeyQ'){ if(!e.repeat) toggleArcher(); } else if(e.code==='Space') doJump(); else if(e.code==='KeyJ') FEAT.atkDown(); else if(e.code==='KeyK') FEAT.blockDown(); else if(e.code==='KeyC') FEAT.dodge(); else if(e.code==='KeyG'){ if(FEAT.bash) FEAT.bash(); } else if(e.code==='Enter'){ if(FEAT.rematch) FEAT.rematch(); } else if(e.code==='KeyE'||e.code==='KeyF'){ actHeld=true; actPressed=G.time; }
});
window.addEventListener('keyup',e=>{ keys[e.code]=false; if(e.code==='KeyJ') FEAT.atkUp(); if(e.code==='KeyK') FEAT.blockUp(); if(e.code==='KeyE'||e.code==='KeyF') actHeld=false; });
window.addEventListener('blur',()=>{ for(const k in keys) keys[k]=false; actHeld=false; if(P.drawing) bowUp(); if(G.state==='play') pause(); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&G.state==='play') pause(); });
canvas.addEventListener('contextmenu',e=>e.preventDefault());
/* RPG orbit camera: mouse look via pointer lock, arrows as fallback, finger drag on touch */
const CAM={fpPitch:0.05,fpBlend:0,yaw:Math.PI,pitch:0.38,lastInput:-1e9,locked:false,soft:0,pos:new V(),look:new V(),init:false,mode:'follow'};
function lockMouse(){ if(isTouch||document.pointerLockElement===canvas||!canvas.requestPointerLock) return; try{ const r=canvas.requestPointerLock(); if(r&&r.catch) r.catch(()=>{}); }catch(err){} }
function unlockMouse(){ if(document.pointerLockElement&&document.exitPointerLock) document.exitPointerLock(); }
document.addEventListener('pointerlockchange',()=>{ CAM.locked=document.pointerLockElement===canvas; if(!CAM.locked){ CAM.unlockT=performance.now(); if(G.state==='play') pause(); } });
canvas.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'){ if(G.state==='play'&&dragTouch.id===null){ dragTouch.id=e.pointerId; dragTouch.x=e.clientX; dragTouch.y=e.clientY; } return; }
  if(G.state!=='play') return;
  if(!CAM.locked){ lockMouse(); }
  if(e.button===0){ if(P.archer||contestAim()) bowDown(); else FEAT.atkDown(); }
  if(e.button===2) FEAT.blockDown();
});
window.addEventListener('pointerup',e=>{ if(e.pointerType==='mouse'&&e.button===0){ if(P.drawing) bowUp(); else FEAT.atkUp(); } if(e.pointerType==='mouse'&&e.button===2) FEAT.blockUp(); if(e.pointerId===dragTouch.id) dragTouch.id=null; });
window.addEventListener('pointercancel',e=>{ if(e.pointerId===dragTouch.id) dragTouch.id=null; });
const dragTouch={id:null,x:0,y:0};
function turnCam(dx,dy){ CAM.yaw-=dx; CAM.pitch=clamp(CAM.pitch+dy,0.06,1.15); CAM.lastInput=performance.now(); }
document.addEventListener('mousemove',e=>{ if(G.state!=='play'||isTouch) return; if(!CAM.locked){ if(e.movementX||e.movementY){ if(fpMode()){ CAM.yaw-=e.movementX*MSENS*0.003; CAM.fpPitch=clamp(CAM.fpPitch-e.movementY*MSENS*0.0026,-0.35,0.75); CAM.lastInput=performance.now(); } else turnCam(e.movementX*MSENS*0.004,e.movementY*MSENS*0.003); } return; } if(fpMode()){ CAM.yaw-=e.movementX*MSENS*0.0016; CAM.fpPitch=clamp(CAM.fpPitch-e.movementY*MSENS*0.0014,-0.35,0.75); CAM.lastInput=performance.now(); } else turnCam(e.movementX*MSENS*0.0024,e.movementY*MSENS*0.0018); });
canvas.addEventListener('pointermove',e=>{ if(e.pointerType!=='mouse'&&e.pointerId===dragTouch.id&&G.state==='play'&&fpMode()){ CAM.yaw-=(e.clientX-dragTouch.x)*MSENS*0.004; CAM.fpPitch=clamp(CAM.fpPitch-(e.clientY-dragTouch.y)*MSENS*0.003,-0.35,0.75); dragTouch.x=e.clientX; dragTouch.y=e.clientY; return; } if(e.pointerType!=='mouse'&&e.pointerId===dragTouch.id&&G.state==='play'){ turnCam((e.clientX-dragTouch.x)*MSENS*0.006,(e.clientY-dragTouch.y)*MSENS*0.004); dragTouch.x=e.clientX; dragTouch.y=e.clientY; } });
const stick={x:0,y:0,id:null};
(function(){
  const base=$('#stick'), knob=$('#knob');
  const upd=e=>{ const r=base.getBoundingClientRect(); let dx=e.clientX-(r.left+r.width/2), dy=e.clientY-(r.top+r.height/2); const l=Math.hypot(dx,dy), m=50; if(l>m){dx*=m/l;dy*=m/l;} stick.x=dx/m; stick.y=dy/m; knob.style.transform='translate('+dx+'px,'+dy+'px)'; };
  base.addEventListener('pointerdown',e=>{ stick.id=e.pointerId; base.setPointerCapture(e.pointerId); upd(e); e.preventDefault(); });
  base.addEventListener('pointermove',e=>{ if(e.pointerId===stick.id) upd(e); });
  const end=e=>{ if(e.pointerId===stick.id){ stick.id=null; stick.x=stick.y=0; knob.style.transform=''; } };
  base.addEventListener('pointerup',end); base.addEventListener('pointercancel',end);
  document.querySelectorAll('.tbtns button').forEach(b=>{
    b.addEventListener('pointerdown',e=>{ e.preventDefault(); b.setPointerCapture(e.pointerId); if(G.state!=='play') return; const a=b.dataset.a;
      if(a==='bow') bowDown(); else if(a==='strike') strike(); else if(a==='gallop') gallopTouch=true; else if(a==='horse') toggleHorse(); else if(a==='act'){ actHeld=true; actPressed=G.time; } });
    const up=()=>{ const a=b.dataset.a; if(a==='bow') bowUp(); else if(a==='gallop') gallopTouch=false; else if(a==='act') actHeld=false; };
    b.addEventListener('pointerup',up); b.addEventListener('pointercancel',up);
  });
})();
function readMove(){
  let x=(keys.KeyD?1:0)-(keys.KeyA?1:0)+stick.x;
  let z=(keys.KeyS?1:0)-(keys.KeyW?1:0)+stick.y;
  let l=Math.hypot(x,z); if(l>1){x/=l;z/=l;l=1;} if(l<0.12){x=0;z=0;l=0;}
  // camera-relative: W is where the camera looks
  const fx=Math.sin(CAM.yaw), fz=Math.cos(CAM.yaw), rx=-Math.cos(CAM.yaw), rz=Math.sin(CAM.yaw);
  return {x:fx*(-z)+rx*x, z:fz*(-z)+rz*x, len:l};
}
const raycaster=new T3.Raycaster(), groundPlane=new T3.Plane(new V(0,1,0),0), _hit=new V();
function mouseGround(){ groundPlane.constant=-(P.pos.y+1.5); raycaster.setFromCamera({x:(mouse.x/W)*2-1,y:-(mouse.y/H)*2+1},camera); return raycaster.ray.intersectPlane(groundPlane,_hit); }
const mouseActive=()=>!isTouch&&performance.now()-mouse.t<4000;
function autoTarget(maxD){ let best=null,bd=maxD; for(const e of ents){ if(!e.hostile||e.dead) continue; const d=dist2(e.pos,P.pos); if(d<bd){bd=d;best=e;} } return best; }
function leadAngle(t){ const d=dist2(t.pos,P.pos), tt=d/40, sp=t.kind==='rider'?(t.speed||0):0; const tx=t.pos.x+Math.sin(t.facing)*sp*tt, tz=t.pos.z+Math.cos(t.facing)*sp*tt; return Math.atan2(tx-P.pos.x,tz-P.pos.z); }
function aimAngle(){
  if(miniActive()){ // contest: gentle assist toward the active contest target
    const c=[]; const A=G.arch; if(A.round===1) c.push(G.target); if(A.round===2){ const v=CT.dVel||{x:0,z:0}; c.push({x:CT.dummy.position.x+v.x*0.38,z:CT.dummy.position.z+v.z*0.38}); } if(A.round===3) CT.bundles.forEach(b=>{ if(b.live) c.push({x:b.x+b.vx*0.35,z:b.z+b.vz*0.35}); });
    const base=isTouch?P.heading:CAM.yaw; let best=null,bd=isTouch?1.2:0.1; for(const t of c){ const ad=Math.abs(angDiff(base,Math.atan2(t.x-P.pos.x,t.z-P.pos.z))); if(ad<bd){bd=ad;best=t;} }
    if(best) return base+angDiff(base,Math.atan2(best.x-P.pos.x,best.z-P.pos.z))*(isTouch?1:0.6); return base; }
  if(!isTouch){ // aim where the camera looks, with a light assist toward a target near the crosshair
    let best=null,bd=0.2; for(const e of ents){ if(!e.hostile||e.dead) continue; const d=dist2(e.pos,P.pos); if(d>48) continue; const ad=Math.abs(angDiff(CAM.yaw,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z))); if(ad<bd){bd=ad;best=e;} }
    return best?leadAngle(best):CAM.yaw; }
  const t=autoTarget(46);
  if(t){ const d=dist2(t.pos,P.pos), tt=d/40, sp=t.kind==='rider'?(t.speed||0):0; const tx=t.pos.x+Math.sin(t.facing)*sp*tt, tz=t.pos.z+Math.cos(t.facing)*sp*tt; return Math.atan2(tx-P.pos.x,tz-P.pos.z); }
  return P.heading;
}
const drawFull=()=>0.9-P.will*0.003;
function contestAim(){ return !P.mounted&&typeof CT!=='undefined'&&CT.line&&inRing()&&['ready','count','round'].includes(G.arch.state); }
function toggleArcher(){ if(G.state!=='play'||P.dead) return; if(NET.on&&!(NET.lo==='bow')){ toast('Лук є лише у вибраній зброї «Лук і акінак»'); return; } if(G.duelOn){ toast('У двобої тільки акінак'); return; } if(isTouch){ return; } P.archer=!P.archer; if(!P.archer&&P.drawing){ P.drawing=false; aimLine.visible=false; }
  ui.archerTag&&(ui.archerTag.hidden=!P.archer); toast(P.archer?'Режим лучника: ЛКМ натягнути й відпустити, Q вийти':'Меч у руці: ЛКМ удар'); if(P.archer) CAM.fpPitch=0.04; }
function bowDown(){ if(G.state!=='play'||P.dead||P.rearT>0||G.duelOn||(NET.on&&NET.lo!=='bow')) return; if(miniActive()){ if(G.arch.arrows<1){ floatText(P.pos.x,P.pos.y+2.4,P.pos.z,'Стріли скінчились','block'); return; } } else if(P.arrows<1){ flashDeny(ui.ammo); return; } if(!P.drawing){ P.drawing=true; P.drawT=0; sfx.draw(); } }
function bowUp(){
  if(!P.drawing) return; P.drawing=false; aimLine.visible=false;
  const mini=miniActive();
  if(G.state!=='play'||P.dead||(mini?G.arch.arrows<1:P.arrows<1)) return;
  const k=clamp(P.drawT/drawFull(),0,1);
  let a=aimAngle();
  const spread=(1-k)*0.09+(P.fear/100)*0.1; a+=rand(-spread,spread);
  let dmg=lerp(10,30,k);
  const back=Math.abs(angDiff(P.heading,a))>2.0 && P.speed>5;
  if(back){ dmg*=1.5; G.backShots++; floatText(P.pos.x,P.pos.y+3.4,P.pos.z,'Скіфський постріл','heavy'); FEAT.shout(125,'a',0.25,0.06); }
  const dx=Math.sin(a), dz=Math.cos(a);
  const lv2=P.arrowLvl===2; if(lv2) dmg*=1.4;
  if(fpMode()){ const dir=new V(); camera.getWorldDirection(dir); const sp2=(1-k)*0.035; dir.x+=rand(-sp2,sp2); dir.y+=rand(-sp2,sp2); dir.normalize();
    const o=camera.position.clone().addScaledVector(dir,0.7); o.y-=0.08; const spd=lerp(26,50,k)*(lv2&&!mini?1.15:1);
    const bk=!mini&&P.mounted&&P.speed>5&&Math.abs(angDiff(P.heading,CAM.yaw))>2.0; if(bk&&!back){ dmg*=1.5; G.backShots++; floatText(P.pos.x,P.pos.y+3.4,P.pos.z,'Скіфський постріл','heavy'); FEAT.shout(125,'a',0.25,0.06); }
    spawnArrow('player',o.x,o.y,o.z,dir.x,dir.z,spd,dmg,{mini,v3:true,vy:dir.y*spd,grav:3.2,wind:mini?{x:CT.perp.x*(G.arch.wind||0)*6,z:CT.perp.z*(G.arch.wind||0)*6}:null,heavy:k>0.95||bk,pierce:lv2&&!mini?1:0,fromX:P.pos.x,fromZ:P.pos.z,moving:P.speed>4,life:2.6});
    const pr=projectiles[projectiles.length-1]; pr.vx=dir.x*spd; pr.vz=dir.z*spd; if(lv2) pr.g.children[1].material=arrowMats.bronze;
    if(mini) G.arch.arrows--; else P.arrows--; P.shootPose=0.35; P.lastAim=CAM.yaw; sfx.bow(k); return; }
  spawnArrow('player',P.pos.x+dx*1.2,P.pos.y+(P.mounted?2.5:1.5),P.pos.z+dz*1.2,dx,dz,lerp(30,48,k)*(lv2?1.2:1),dmg,{heavy:k>0.95||back,pierce:lv2?1:0,fromX:P.pos.x,fromZ:P.pos.z,moving:P.mounted?P.speed>6:P.speed>4,life:lv2?2.2:1.8,mini});
  if(lv2) projectiles[projectiles.length-1].g.children[1].material=arrowMats.bronze;
  if(mini) G.arch.arrows--; else P.arrows--; P.shootPose=0.25; P.lastAim=a; sfx.bow(k);
}
/* ===== Hidden archers' contest at the camp target (never announced; starts when Argis hits the target on foot) ===== */
const CT={ring:null,line:null,perp:null,dummy:null,dummyBase:null,bundles:[],props:false};
function initContest(){
  const T=G.target; const toCamp=G.rangeDir?new V(G.rangeDir.x,0,G.rangeDir.z).normalize():new V(CAMP.x-T.x,0,CAMP.z-T.z).normalize();
  CT.line={x:T.x+toCamp.x*21,z:T.z+toCamp.z*21};
  CT.perp={x:-toCamp.z,z:toCamp.x};
  CT.ring=makeRing('#f2c65c',0.8); CT.ring.scale.setScalar(2.2); CT.ring.position.set(CT.line.x,groundH(CT.line.x,CT.line.z)+0.06,CT.line.z);
  // straw dummy on a rope between two posts, beside the target
  { const fx=T.x-CT.perp.x*2.2+toCamp.x*0.6, fz=T.z-CT.perp.z*2.2+toCamp.z*0.6; const pole=new T3.Mesh(new T3.CylinderGeometry(0.05,0.06,4.2,5),mat('#5a3e26')); pole.position.set(fx,groundH(fx,fz)+2.1,fz); pole.castShadow=true; scene.add(pole);
    const rib=new T3.Mesh(new T3.PlaneGeometry(1.4,0.28).translate(0.7,0,0),new T3.MeshStandardMaterial({color:'#d8301e',side:T3.DoubleSide,roughness:0.8,emissive:new T3.Color('#4a0a04')})); rib.position.set(fx,groundH(fx,fz)+4.0,fz); scene.add(rib); CT.ribbon=rib; }
  const dOff=G.rangeDir?-15:7, bx=T.x+CT.perp.x*dOff, bz=T.z+CT.perp.z*dOff; CT.dummyBase={x:bx,z:bz};
  const wood=mat('#5a3e26');
  for(const sgn of [-1,1]){ const px=bx+CT.perp.x*6*sgn, pz=bz+CT.perp.z*6*sgn; const post=new T3.Mesh(new T3.CylinderGeometry(0.07,0.09,2.6,5),wood); post.position.set(px,groundH(px,pz)+1.3,pz); post.castShadow=true; scene.add(post); }
  const rope=new T3.Mesh(new T3.CylinderGeometry(0.015,0.015,12,4),mat('#c9b48a')); rope.rotation.z=Math.PI/2; rope.rotation.y=Math.atan2(CT.perp.x,CT.perp.z)-Math.PI/2; rope.position.set(bx,groundH(bx,bz)+2.45,bz); scene.add(rope);
  const d=new T3.Group(); const straw=mat('#d8b46c');
  const b=new T3.Mesh(new T3.CylinderGeometry(0.32,0.38,1.2,7),straw); b.position.y=1.2; d.add(b);
  const hd=new T3.Mesh(new T3.IcosahedronGeometry(0.26,0),straw); hd.position.y=2.0; d.add(hd);
  const arm=new T3.Mesh(new T3.CylinderGeometry(0.06,0.06,1.3,4),straw); arm.rotation.z=Math.PI/2; arm.position.y=1.5; d.add(arm);
  const tie=new T3.Mesh(new T3.CylinderGeometry(0.33,0.33,0.08,7),mat('#8e2f22')); tie.position.y=1.4; d.add(tie);
  d.traverse(o=>{if(o.isMesh)o.castShadow=true;}); d.position.set(bx,groundH(bx,bz),bz); scene.add(d); CT.dummy=d;
  for(let i=0;i<2;i++){ const sp=throwSpot(i); for(let k=0;k<4;k++){ const pm=new T3.Mesh(new T3.IcosahedronGeometry(0.4,0),straw); const ox=sp.x+CT.perp.x*sp.s*1.2+rand(-0.5,0.5), oz=sp.z+CT.perp.z*sp.s*1.2+rand(-0.5,0.5); pm.position.set(ox,groundH(ox,oz)+0.28+(k===3?0.45:0),oz); pm.rotation.set(rand(0,3),rand(0,3),0); pm.castShadow=true; scene.add(pm); } }
  for(let i=0;i<BUNDLES;i++){ const m=new T3.Mesh(new T3.IcosahedronGeometry(0.36,0),straw); m.visible=false; m.castShadow=true; scene.add(m); CT.bundles.push({m,live:false,x:0,y:0,z:0,vx:0,vy:0,vz:0}); }
}
const ROUNDS=[null,{name:'Мішень на вітрі',arrows:3,wind:0.55,info:'Три стріли. Вітер зносить стрілу: дивись на червону стрічку і бери поправку.'},
  {name:'Опудало на мотузці',arrows:4,wind:0.8,info:'Опудало бігає швидко. П\'ятнадцять секунд, чотири стріли. Влучання в голову дає 3 очки.'},
  {name:'В\'язанки в небі',arrows:5,wind:1,info:'Діти підкидають п\'ять в\'язанок соломи з обох боків. П\'ять стріл, жодної зайвої.'}];
const WIN_PTS=22, MAX_PTS=36, BUNDLES=5;
const inRing=()=>!P.mounted&&Math.hypot(P.pos.x-CT.line.x,P.pos.z-CT.line.z)<2.4;
const miniActive=()=>G.arch.state==='round'&&inRing();
function trialUI(){
  const el=$('#trial'); if(!el) return; const A=G.arch;
  const on=['ready','count','round','between'].includes(A.state); el.hidden=!on; if(!on) return;
  el.querySelector('.tag').textContent='Змагання лучників';
  let t;
  if(A.state==='ready') t='Стань на рубіж, у золоте коло';
  else if(A.state==='count') t='Приготуйся…';
  else t='Коло '+A.round+' з 3 · Очки '+A.pts+' з '+WIN_PTS+' · Стріли '+A.arrows+' · Вітер '+(A.wind>0?'→ ':'← ')+(Math.abs(A.wind)>0.7?'сильний':Math.abs(A.wind)>0.4?'помірний':'слабкий')+(A.round===2&&A.state==='round'?' · '+Math.max(0,Math.ceil(A.t))+' с':'')+(fpMode()?' · ЛКМ: натягнути':' · Q: режим лучника');
  if(A.state==='round'&&!inRing()) t+=' · повернись у коло';
  $('#trialMain').textContent=t;
}
function contestCrowd(on){
  const A=G.archer, kids=G.kids||[], L=CT.line, back={x:(CAMP.x-L.x),z:(CAMP.z-L.z)}; const bl=Math.hypot(back.x,back.z)||1; back.x/=bl; back.z/=bl;
  const face=Math.atan2(G.target.x-L.x,G.target.z-L.z);
  if(on){
    if(A){ A.savedJob=A.job; A.job='watch'; A.watchPos={x:L.x+CT.perp.x*3.2,z:L.z+CT.perp.z*3.2}; A.watchFace=face; }
    kids.forEach((k,i)=>{ k.savedJob=k.job; k.job='watch'; k.watchPos={x:L.x+back.x*3.5+CT.perp.x*(i?-1.8:-0.4),z:L.z+back.z*3.5+CT.perp.z*(i?-1.8:-0.4)}; k.watchFace=face; });
  } else {
    if(A&&A.savedJob){ A.job=A.savedJob; }
    kids.forEach(k=>{ if(k.savedJob){ k.job=k.savedJob; } });
  }
}
function cheer(big){ const all=[G.archer,...(G.kids||[])]; all.forEach(e=>{ if(e) e.cheerT=big?1.6:0.8; }); noise(0.5,600,1600,0.8,big?0.25:0.12); tone('triangle',520,780,0.25,0.08,0.05); }
function startOffer(){
  const A=G.arch, ar=G.archer; A.state='offer';
  if(ar){ ar.talking=true; G.talk={e:ar}; }
  P.drawing=false; aimLine.visible=false; sfx.horn();
  lines([
    ['Лучник',LINE('archery-contest.luchnyk.01'),2.8],
    ['Лучник',LINE('archery-contest.luchnyk.02'),5],
    ['Лучник',LINE('archery-contest.luchnyk.03',WIN_PTS,MAX_PTS),4.4],
    ['Лучник',LINE('archery-contest.luchnyk.04'),3.4],
    ['Аргіс',LINE('archery-contest.arhis.01'),2.6]
  ],()=>{ if(ar) ar.talking=false; G.talk=null; A.state='ready'; A.round=0; A.pts=0; CT.ring.visible=true; contestCrowd(true); banner('Змагання лучників','Стань у золоте коло',2.6); trialUI(); });
}
function startRound(n){
  const A=G.arch; A.round=n; A.state='count'; A.t=2.4; A.pend=null; A.arrows=ROUNDS[n].arrows; A.thrown=0; A.tt=0;
  A.wind=(Math.random()<0.5?-1:1)*ROUNDS[n].wind*rand(0.6,1);
  banner('Коло '+n+' · '+ROUNDS[n].name,ROUNDS[n].info,2.4);
  if(n===2){ CT.dummy.userData.t=0; }
  trialUI();
}
function addPts(n,x,y,z,label){ const A=G.arch; A.pts+=n; floatText(x,y,z,'+'+n+(label?' · '+label:''),'heavy'); cheer(n>=3); trialUI(); }
function endRound(){
  const A=G.arch;
  if(A.round<3){ A.state='between'; A.t=A.round===2?4.5:2.2; banner('Коло '+A.round+' завершено','Очки: '+A.pts,2);
    if(A.round===2){ (G.kids||[]).forEach((k,i)=>{ const sp=throwSpot(i); k.watchPos={x:sp.x,z:sp.z}; k.watchFace=Math.atan2(CT.line.x-sp.x,CT.line.z-sp.z); }); bark('Лучник',LINE('archery-contest.luchnyk.05'),3.2); }
    trialUI(); return; }
  CT.ring.visible=false; contestCrowd(false);
  if(A.pts>=WIN_PTS){ A.state='done'; P.arrowLvl=2; MAXA+=6; P.arrows=MAXA; sfx.will(); cheer(true);
    banner('Перемога!','Очки: '+A.pts+' з '+MAX_PTS,3);
    toast('Стріли II: тригранні наконечники, сагайдак +6 (тепер '+MAXA+')');
    lines([['Лучник',LINE('archery-contest.luchnyk.06'),5.5],['Аргіс',LINE('archery-contest.arhis.02'),3]]);
  } else { A.state='lost'; banner('Майже','Очки: '+A.pts+' з '+WIN_PTS,2.6);
    lines([['Лучник',LINE('archery-contest.luchnyk.07'),3.6]]); }
  trialUI();
}
function onTargetHit(p,d){
  const A=G.arch, tg=G.target, ty=groundH(tg.x,tg.z)+2.4;
  tone('sine',240,90,0.12,0.35); noise(0.06,1800,800,1,0.2);
  if(A.state==='round'&&p.mini){
    if(A.round===1){ const pts=d<0.22?3:d<0.48?2:1; addPts(pts,tg.x,ty,tg.z,pts===3?'яблучко':''); }
    else floatText(tg.x,ty,tg.z,'Не та ціль','block');
    return;
  }
  if(A.state==='done'){ floatText(tg.x,ty,tg.z,'В ціль','info'); return; }
  if(P.mounted) return;
  if(A.state==='idle') startOffer();
}
function miniHit3D(p){
  const A=G.arch, gp=p.g.position;
  const T=G.target, ty=groundH(T.x,T.z)+1.3, dxz=Math.hypot(T.x-gp.x,T.z-gp.z), dy=gp.y-ty;
  if(dxz<0.9&&Math.abs(dy)<0.85){ const d=Math.hypot(dxz*0.85,dy);
    if(d<0.85){ const l=Math.hypot(p.vx,p.vz)||1; gp.set(T.x-p.vx/l*0.62,gp.y,T.z-p.vz/l*0.62); stuckArrows.push(p.g); if(stuckArrows.length>10) scene.remove(stuckArrows.shift()); onTargetHit(p,d*1.1); return true; } }
  if(A.state==='round'&&A.round===2){ const D=CT.dummy.position; if(Math.hypot(D.x-gp.x,D.z-gp.z)<0.5&&gp.y>D.y+0.55&&gp.y<D.y+2.3){ scene.remove(p.g);
      for(let i=0;i<14;i++) sparks.emit(D.x,gp.y,D.z,rand(-2,2),rand(0.5,3),rand(-2,2),rand(0.3,0.6),0.95,0.8,0.45,6);
      CT.dummy.rotation.z=0.5*(Math.random()<0.5?-1:1); addPts(gp.y>D.y+1.8?3:1,D.x,D.y+2.6,D.z,gp.y>D.y+1.8?'в голову':'опудало'); return true; } }
  if(A.state==='round'&&A.round===3){ for(const b of CT.bundles){ if(!b.live) continue; if(Math.hypot(b.x-gp.x,b.y-gp.y,b.z-gp.z)<0.68){ b.live=false; b.m.visible=false; scene.remove(p.g);
      for(let i=0;i<26;i++) sparks.emit(b.x,b.y,b.z,rand(-3,3),rand(-1,3),rand(-3,3),rand(0.4,0.9),0.95,0.82,0.45,6);
      addPts(3,b.x,b.y+0.8,b.z,'в\'язанка'); return true; } } }
  return false;
}
function miniHitTest(p,x,z){
  const A=G.arch; if(A.state!=='round'||!p.mini) return false;
  if(A.round===2){ const D=CT.dummy.position; if(Math.hypot(D.x-x,D.z-z)<0.75){ for(let i=0;i<14;i++) sparks.emit(D.x,D.y+1.3,D.z,rand(-2,2),rand(0.5,3),rand(-2,2),rand(0.3,0.6),0.95,0.8,0.45,6);
      CT.dummy.rotation.z=0.5*(Math.random()<0.5?-1:1); addPts(2,D.x,D.y+2.6,D.z,'опудало'); return true; } }
  if(A.round===3){ for(const b of CT.bundles){ if(!b.live) continue; if(Math.hypot(b.x-x,b.z-z)<1.35){ b.live=false; b.m.visible=false;
      for(let i=0;i<22;i++) sparks.emit(b.x,b.y,b.z,rand(-3,3),rand(-1,3),rand(-3,3),rand(0.4,0.8),0.95,0.82,0.45,6);
      addPts(3,b.x,b.y+0.8,b.z,'в\'язанка'); return true; } } }
  return false;
}
function throwSpot(i){ const T=G.target, s=i?1:-1, tc={x:CAMP.x-T.x,z:CAMP.z-T.z}, l=Math.hypot(tc.x,tc.z); return {x:T.x+CT.perp.x*8.5*s+tc.x/l*2.5,z:T.z+CT.perp.z*8.5*s+tc.z/l*2.5,s}; }
function throwBundleFrom(kid,s){ const b=CT.bundles.find(q=>!q.live); if(!b) return;
  b.x=kid.pos.x; b.z=kid.pos.z; b.y=kid.pos.y+1.0;
  const sp=rand(4.8,6.2); b.vx=-CT.perp.x*sp*s; b.vz=-CT.perp.z*sp*s; b.vy=rand(7.6,9.2); b.live=true; b.m.visible=true; noise(0.2,300,700,1,0.12); }
function throwBundle(){ const b=CT.bundles.find(q=>!q.live); if(!b) return; const T=G.target, s=Math.random()<0.5?-1:1;
  b.x=T.x+CT.perp.x*8*s+rand(-1,1); b.z=T.z+CT.perp.z*8*s+rand(-1,1); b.y=groundH(b.x,b.z)+1.2;
  const sp=rand(4.2,5.4); b.vx=-CT.perp.x*sp*s; b.vz=-CT.perp.z*sp*s; b.vy=rand(7,8.5); b.live=true; b.m.visible=true; noise(0.2,300,700,1,0.12); }
function updateTrial(dt){
  const A=G.arch;
  // dummy sways on the rope during round 2, rests otherwise
  if(CT.dummy){ const B=CT.dummyBase; let off=0; if(A.state==='round'&&A.round===2){ CT.dummy.userData.t=(CT.dummy.userData.t||0)+dt; off=Math.sin(CT.dummy.userData.t*1.7+Math.sin(CT.dummy.userData.t*0.6)*0.8)*5.4; }
    const x=B.x+CT.perp.x*off, z=B.z+CT.perp.z*off; CT.dVel={x:(x-CT.dummy.position.x)/Math.max(dt,1e-4),z:(z-CT.dummy.position.z)/Math.max(dt,1e-4)}; CT.dummy.position.set(x,groundH(x,z),z); CT.dummy.rotation.z*=Math.exp(-4*dt); }
  if(CT.ribbon){ const w=['count','round'].includes(A.state)?A.wind:Math.sin(G.clock*0.3)*0.3; const base=Math.atan2(CT.perp.x,CT.perp.z)-Math.PI/2;
    CT.ribbon.rotation.y=(w>=0?base:base+Math.PI)+Math.sin(G.clock*7)*0.12*(0.4+Math.abs(w)); CT.ribbon.rotation.z=-(1-Math.min(1,Math.abs(w)))*0.9+Math.sin(G.clock*9)*0.06; }
  for(const b of CT.bundles){ if(!b.live) continue; b.vy-=9.8*dt; b.x+=b.vx*dt; b.y+=b.vy*dt; b.z+=b.vz*dt; b.m.position.set(b.x,b.y,b.z); b.m.rotation.x+=dt*4; if(b.y<groundH(b.x,b.z)+0.3){ b.live=false; b.m.visible=false; } }
  if(A.state==='ready'){ if(inRing()) startRound(1); else if(Math.hypot(P.pos.x-CT.line.x,P.pos.z-CT.line.z)>60){ A.state='lost'; CT.ring.visible=false; contestCrowd(false); bark('Лучник',LINE('archery-contest.luchnyk.08'),3); } }
  else if(A.state==='count'){ A.t-=dt; if(A.t<=0){ A.state='round'; A.t=ROUNDS[A.round].arrows&&A.round===2?15:99; floatText(CT.line.x,P.pos.y+2.6,CT.line.z,'Стріляй!','info'); } }
  else if(A.state==='round'){
    A.t-=dt; A.tt+=dt;
    if(A.round===3&&A.thrown<BUNDLES){ const side=[0,1,1,0,1][A.thrown]; const kids=G.kids||[]; const kid=kids[side]; const sp=throwSpot(side);
      const ready=kid&&Math.hypot(kid.pos.x-kid.watchPos.x,kid.pos.z-kid.watchPos.z)<0.8;
      if(!A.pend&&A.tt>1.0+A.thrown*2.1&&(ready||!kid)){ if(kid){ kid.throwT=0.75; A.pend={kid,s:sp.s,at:A.tt+0.45}; } else { A.thrown++; throwBundle(); } }
      if(A.pend&&A.tt>=A.pend.at){ throwBundleFrom(A.pend.kid,A.pend.s); A.pend=null; A.thrown++; bark('Діти',['Лови!','Тримай!','Ось тобі!','Стріляй!','Остання!'][A.thrown-1]||LINE('archery-contest.dity.01'),1.4); } }
    const inflight=projectiles.some(q=>q.mini), bundlesLive=CT.bundles.some(b=>b.live);
    const done = A.round===3 ? (A.thrown>=BUNDLES&&!bundlesLive&&!inflight&&(A.arrows===0||A.tt>12)) : ((A.arrows===0&&!inflight)||A.t<=0);
    if(done){ A.doneT=(A.doneT||0)+dt; if(A.doneT>0.7){ A.doneT=0; endRound(); } }
  }
  else if(A.state==='between'){ A.t-=dt; if(A.t<=0) startRound(A.round+1); }
  trialUI();
}
function strike(){
  if(G.state!=='play'||P.dead||P.rearT>0||P.strikeCd>0) return;
  P.strikeT=0; P.struck=false; P.strikeCd=0.75;
  const t=autoTarget(4.2); P.strikeSide=t? (angDiff(P.heading,Math.atan2(t.pos.x-P.pos.x,t.pos.z-P.pos.z))>0?1:-1) : -1;
}
function doStrikeHit(){
  sfx.swing(); let any=false;
  for(const e of ents){ if(!e.hostile||e.dead) continue; const d=dist2(e.pos,P.pos); if(d<FEAT.reach()+e.radius*0.5&&FEAT.inArc(e)){
    const dmg=(8+P.speed*1.7)*FEAT.strikeMul(); damageEnt(e,dmg,P.pos.x,P.pos.z,'player',{heavy:P.speed>12||P.heavyNow,guardBreak:P.heavyNow}); any=true;
    if(e.hp>0 && (e.kind!=='spear'||e.noShield) && !e.champ){ const kb=P.heavyNow?8:4; e.kb.x+=Math.sin(P.heading)*kb; e.kb.z+=Math.cos(P.heading)*kb; } } }
  if(any&&P.heavyNow){ G.hitstop=0.1; G.shake=Math.max(G.shake,0.45); }
  P.heavyNow=false;
  if(any){ G.hitstop=Math.max(G.hitstop,0.05); G.shake=Math.max(G.shake,0.25); sfx.hit(); if(P.speed>12) floatText(P.pos.x,P.pos.y+3.4,P.pos.z,'Удар з розгону','info'); }
}

/* ================= Interactions & objectives ================= */
let opts=[];
function addOpt(id,text){ if(!opts.find(o=>o.id===id)){ opts.push({id,text,state:'open'}); renderOpts(); } }
function setOpt(id,state){ const o=opts.find(o=>o.id===id); if(o){ o.state=state; renderOpts(); } }
function renderOpts(){ ui.objOpt.innerHTML=''; for(const o of opts){ const li=document.createElement('li'); li.textContent=o.text; if(o.state!=='open') li.className=o.state; ui.objOpt.appendChild(li); } }
let objTarget=null;
function setObjective(text,target){ ui.objMain.textContent=text; objTarget=target; }
const ELDER_LATER={
  mount:['Борт, Аршак, Табіт і Токсаріс чекають біля твого коня. Не барися, сину.','Вже їду, батьку.'],
  camp:['Рід готується до кочівлі. Іди, коли будеш готовий.','Я готовий.'],
  free:['Ти повернувся живим, і це найкраща вість для роду. Відпочинь.','Дякую, батьку. Степ ще неспокійний.']};
function interactables(){
  const list=[];
  if(G.phase==='camp'&&G.race.state==='none') list.push({x:elder.pos.x,z:elder.pos.z,r:5,label:'Говорити з батьком',go:talkElder});
  else if(elder&&!elder.dead&&!G.talk&&!sayDone&&G.phase!=='talk'&&!elder.talking) list.push({x:elder.pos.x,z:elder.pos.z,r:4.2,label:'Говорити: Спаргапіс',go:()=>{ const L=ELDER_LATER[G.phase]||ELDER_LATER.free; elder.line=L[0]; elder.reply=L[1]; elder.who='Спаргапіс'; startTalk(elder); }});
  if(G.arch.state==='lost'&&G.archer&&!P.mounted) list.push({x:G.archer.pos.x,z:G.archer.pos.z,r:4.8,label:'Позмагатися з лучником ще раз',go:()=>{ G.arch.state='ready'; G.arch.pts=0; CT.ring.visible=true; contestCrowd(true); bark('Лучник',LINE('objectives.luchnyk.01'),2.8); trialUI(); }});
  if(G.phase==='scout') list.push({x:LOOK.x,z:LOOK.z,r:8,label:'Оглянути степ з кургану',go:scoutReveal});
  if(G.phase==='raid'||G.phase==='retreat'){ for(const w of pWagons) if(!w.burned && G.phase==='raid') list.push({x:w.x,z:w.z,r:4.6,label:'Підпалити віз',go:()=>burnWagon(w)}); }
  if(!G.well && ['raid','retreat','ambush','prisoner'].includes(G.phase)) list.push({x:WELL.x,z:WELL.z,r:4.5,label:'Засипати криницю',hold:2.2,go:fillWell});
  if(G.phase==='prisoner'&&prisoner) list.push({x:prisoner.pos.x,z:prisoner.pos.z,r:5,label:'Підійти до полоненого',go:openChoice});
  if(G.night&&!NIGHT.alarmed&&!P.mounted) for(const e of NIGHT.sentries){ if(e.dead) continue; const d=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); const behind=Math.abs(angDiff(e.facing,Math.atan2(P.pos.x-e.pos.x,P.pos.z-e.pos.z)))>1.9; if(d<2.6&&behind) list.push({x:e.pos.x,z:e.pos.z,r:2.6,label:'Тихо зняти вартового',go:()=>silentKill(e)}); }
  if(G.night&&!NIGHT.cut&&!P.mounted&&dP(PL)<7) list.push({x:PL.x,z:PL.z,r:7,label:'Перерізати прив\'язь',hold:2.4,go:cutTether});
  for(const p of PLAQUES) if(!p.taken&&dP(p)<2.6&&Math.abs(P.pos.y-p.y)<1.6) list.push({x:p.x,z:p.z,r:2.6,label:'Підняти золоту бляшку',go:()=>takePlaque(p)});
  if(!J.shrineDone&&dP(SHRINE)<7.5) list.push({x:SHRINE.x,z:SHRINE.z,r:7.5,label:'Вшанувати предків',hold:1.6,go:honorShrine});
  if(P.mounted&&waterDepth(P.pos.x,P.pos.z)>0.05) list.push({x:P.pos.x,z:P.pos.z,r:1,label:'Напоїти коня',hold:1.4,go:drinkHorse});
  if(lostKid&&(G.q.kid==='none'||G.q.kid==='active')&&!lostKid.dead) list.push({x:lostKid.pos.x,z:lostKid.pos.z,r:5,label:'Забрати хлопця додому',go:kidFound});
  if(!G.talk&&!sayDone) for(const e of campNPC){ if(e.quest&&e.pos&&!e.dead&&!e.talking&&(e.mode===undefined||e.mode==='idle')) { list.push({x:e.pos.x,z:e.pos.z,r:e.kind==='scy'?5.5:4.8,label:'Говорити: '+e.who.toLowerCase(),go:()=>e.quest()}); continue; }
    if(e.reply&&e.pos&&!e.dead&&!e.asleep&&!(e===G.archer&&G.arch.state!=='idle'&&G.arch.state!=='done')) list.push({x:e.pos.x,z:e.pos.z,r:4.8,label:'Говорити: '+e.who.toLowerCase(),go:()=>startTalk(e)}); }
  FEAT.inter(list);
  return list;
}
let holdT=0, curAct=null;
function updateInteract(dt){
  let best=null,bd=1e9;
  if(!P.dead && !G.cine){ const look=(typeof NAMEP!=='undefined'&&NAMEP.e&&NAMEP.e.pos)?NAMEP.e.pos:null;
    for(const it of interactables()){ const d=Math.hypot(it.x-P.pos.x,it.z-P.pos.z); if(d>=it.r) continue;
      let sc=d; if(d>0.6){ const a=Math.atan2(it.x-P.pos.x,it.z-P.pos.z), fa=Math.min(Math.abs(angDiff(P.heading,a)),Math.abs(angDiff(CAM.yaw,a))); sc=d*(1+1.4*fa/Math.PI); }
      if(look&&Math.hypot(it.x-look.x,it.z-look.z)<0.4) sc*=0.45;
      if(sc<bd){bd=sc;best=it;} } }
  if(!best||(curAct&&best.label!==curAct.label)) holdT=0;
  curAct=best;
  ui.prompt.hidden=!best; ui.tAct.classList.toggle('on',!!best);
  if(!best){ ui.promptProg.hidden=true; return; }
  ui.promptText.textContent=(isTouch?'Дія: ':'[E] ')+best.label+(best.hold&&P.speed>3?' (зупинись)':'');
  if(best.hold){
    ui.promptProg.hidden=false;
    if(actHeld && P.speed<3){ holdT+=dt; if(Math.random()<dt*6) sfx.dig(); } else holdT=Math.max(0,holdT-dt*2);
    ui.promptProg.firstChild.style.transform='scaleX('+clamp(holdT/best.hold,0,1)+')';
    if(holdT>=best.hold){ holdT=0; best.go(); }
  } else { ui.promptProg.hidden=true; if(G.time-actPressed<0.25){ actPressed=-9; best.go(); } }
}
function startTalk(e){
  G.talk={e}; e.talking=true; P.speed=0; if(P.drawing){P.drawing=false;aimLine.visible=false;}
  lines([[e.who,e.line,Math.max(3,e.line.length*0.06)],['Аргіс',e.reply,Math.max(2.6,e.reply.length*0.06)]],()=>{ e.talking=false; G.talk=null; });
}
function talkElder(){
  G.phase='talk'; G.talk={e:elder}; setObjective('Слухай батька',null);
  lines([
    ['Спаргапіс',LINE('objectives.sparhapis.01'),4.5],
    ['Спаргапіс',LINE('objectives.sparhapis.02'),4.8],
    ['Спаргапіс',LINE('objectives.sparhapis.03'),4],
    ['Спаргапіс',LINE('objectives.sparhapis.04'),4],
    ['Аргіс',LINE('objectives.arhis.01'),2.5]
  ],()=>{ G.talk=null; G.phase='mount'; spawnSquad(); setObjective(isTouch?'Сідай на коня: кнопка коня':'Сідай на коня: клавіша R',HS.pos); toast(isTouch?'Кнопка коня: сісти в сідло або покликати коня':'R: сісти на коня або свистом покликати його'); toast('У таборі ще є кому допомогти: шукай знак «!»'); });
}
function scoutReveal(){
  G.phase='reveal'; setObjective('Огляд',null);
  const d=new V(PCAMP.x-LOOK.x,0,PCAMP.z-LOOK.z).normalize();
  G.cine={t:0,dur:7,pos:new V(LOOK.x-d.x*4+6,groundH(LOOK.x,LOOK.z)+18,LOOK.z-d.z*4+4),look:new V(PCAMP.x,0,PCAMP.z)};
  G.squad.forEach((e,k)=>{ e.pos.set(LOOK.x+12+k*3,0,LOOK.z+16+k*2); e.speed=0; });
  P.speed=0;
  lines([
    ['Аргіс',LINE('objectives.arhis.02'),3.6],
    ['Аргіс',LINE('objectives.arhis.03'),3.6]
  ].concat(G.warned?[['Табіт',LINE('objectives.tabit.01'),3.6]]:[]),()=>{
    G.cine=null; ui.army.hidden=false; G.phase='raid'; G.checkpoint={x:LOOK.x+6,z:LOOK.z-12};
    banner('Обоз Дарія','Хліб, вода і коні',3);
    setObjective('Підпали перський обоз: 0 / 4',{x:PCAMP.x,z:PCAMP.z});
    addOpt('well','Засип криницю на шляху персів'); addOpt('forage','Розжени фуражирів у полі');
    setTimeout(()=>{ if(G.phase==='raid') startHerdEvent(); },2500);
    if(G.warned){ for(let i=0;i<3;i++) mkEnt('spear',PCAMP.x-24+i*5,PCAMP.z+8,-0.6,{hostile:true,hp:45,camp:true}); for(let i=0;i<2;i++) mkEnt('rider',PCAMP.x+10+i*3,PCAMP.z+6,0,{hostile:true,hp:40,camp:true}); }
  });
}
function burnWagon(w){
  w.burned=true; G.burned++; sfx.fire(); FEAT.smokeColumn(w.x,w.z);
  const wf=addFire(w.x,w.z,0.9,{light:true,fear:true,lift:0.6}); wf.born=G.time;
  w.g.traverse(o=>{ if(o.isMesh){ o.material=o.material.clone(); o.material.color.multiplyScalar(0.35); } });
  hitRes('food',15); hitRes('morale',3); raiseAlarm();
  floatText(w.x,3,w.z,'Обоз горить','info');
  if(G.burned>=4){ startRetreat(); }
  else setObjective('Підпали перський обоз: '+G.burned+' / 4',{x:PCAMP.x,z:PCAMP.z});
}
function fillWell(){
  G.well=true; setOpt('well','done'); hitRes('water',35);
  G.wellWater.material.color.set('#5a3b24');
  addWill(10,'пожертвував криницею');
  bark('Аргіс',LINE('objectives.arhis.04'),4);
}
function startRetreat(){
  G.phase='retreat'; G.pursuit=true; G.checkpoint={x:-40,z:-30};
  banner('Перси женуться','Заведи погоню в балку',3);
  lines([['Аргіс',LINE('objectives.arhis.05'),3.8]]);
  setObjective('Заведи погоню в балку',{x:RAVINE.x,z:RAVINE.z});
  for(const e of ents) if(e.kind==='rider'&&!e.dead){ e.pursuer=true; e.state='chase'; }
  for(let i=0;i<2;i++){ const r=mkEnt('rider',PCAMP.x-14+i*3,PCAMP.z+4,0,{hostile:true,hp:40,camp:true,coat:'#2a2018',cloth:'#b8443a'}); r.pursuer=true; r.state='chase'; }
}
function startAmbush(){
  G.phase='ambush';
  const n=clamp(1+Math.floor(P.will/25),1,4); G.hunters=n;
  const spots=[[-70,-30],[-92,-60],[-60,-56],[-96,-36]];
  for(let i=0;i<n;i++) mkEnt('hunter',spots[i][0],spots[i][1],0,{look:SCY[i]});
  if(n>=3) lines([['Мисливець',LINE('objectives.myslyvets.01'),3.5]]);
  else if(n===2) lines([['Мисливець',LINE('objectives.myslyvets.02'),3.2]]);
  else lines([['Мисливець',LINE('objectives.myslyvets.03'),3.2]]);
  toast('У засідці мисливців: '+n);
  setObjective('Розбий переслідувачів',null);
}
function updatePhases(dt){
  if(G.nightT>0){ G.nightT-=dt; if(G.nightT<=0){ G.nightT=0; startNight(); } }
  if(G.phase==='retreat'){
    if(Math.hypot(P.pos.x-RAVINE.x,P.pos.z-RAVINE.z)<18) startAmbush();
  }
  if(G.phase==='retreat'||G.phase==='ambush'){
    const left=ents.filter(e=>e.pursuer&&!e.dead&&e.state!=='flee');
    if(G.phase==='ambush' && left.length<=1 && left.length>0){ left.forEach(e=>{ e.state='flee'; e.flee=true; }); }
    if(left.length===0 || (G.phase==='ambush'&&left.every(e=>e.state==='flee'))){
      G.phase='prisoner'; G.pursuit=false;
      lines([['Аргіс',LINE('objectives.arhis.06'),3.4]]);
      const px=RAVINE.x+6, pz=RAVINE.z+4;
      prisoner=mkEnt('prisoner',px,pz,rand(0,TAU),{look:Object.assign({},PERS_LOOK,{tunic:'#8a7a5a',hat:'wrap',hatC:'#e6dcc4',beard:null})});
      setObjective('У балці лишився поранений перс',{x:px,z:pz});
    }
  }
  if(!['camp','talk','mount','scout','reveal'].includes(G.phase)){
    const fl=ents.filter(e=>e.kind==='forager'&&!e.dead);
    if(!G.foragersDone && fl.every(e=>e.state==='flee') ){ G.foragersDone=true; setOpt('forage','done'); }
  }
  // hit-and-retreat: dealt damage up close, then broke contact without being hurt
  const cb=combatants(); let nd=1e9; for(const e of cb){ const d=dist2(e.pos,P.pos); if(d<nd) nd=d; }
  if(nd<11) P.lastClose=G.time;
  P.hrCd-=dt;
  if(P.hrCd<=0 && P.hrCount<6 && G.time-P.lastDealt<7 && G.time-P.lastClose<7 && !P.hurtSince && nd>24 && P.lastDealt>0){
    P.hrCount++; P.hrCd=9; P.lastDealt=-99; hitRes('morale',2); addWill(4,'удар і відхід');
  }
}
function openChoice(){
  G.state='choice'; G.talk={e:prisoner}; unlockMouse(); ui.choice.hidden=false; P.speed=0; if(P.drawing){ P.drawing=false; aimLine.visible=false; }
  const ok=P.will>=50; const b=$('#choiceMsg'); b.disabled=!ok; $('#choiceMsgNote').textContent=ok?'Твоя Воля дозволяє цей вибір':'Потрібна Воля 50, зараз '+Math.round(P.will);
}
function choose(c){
  if(G.state!=='choice') return;
  if(c===2 && P.will<50) return;
  ui.choice.hidden=true; G.state='play'; G.choice=c; G.talk.until=G.time+3.5; canvas.focus(); lockMouse();
  if(c===0){ lines([['Аргіс',LINE('objectives.arhis.07'),2.6]]); if(prisoner){ killEnt(prisoner); } }
  else if(c===1){ addWill(15,'відпустив полоненого'); lines([['Аргіс',LINE('objectives.arhis.08'),3.2]]); if(prisoner){ prisoner.kind='herder'; prisoner.state='run'; prisoner.runTo=PCAMP; } }
  else { addWill(25,'відпустив із посланням'); hitRes('morale',15); lines([['Аргіс',LINE('objectives.arhis.09'),3.8]]); if(prisoner){ prisoner.kind='herder'; prisoner.state='run'; prisoner.runTo=PCAMP; } }
  G.phase='dusk'; setObjective('Повертайся до кургану, до загону',{x:RV.x,z:RV.z}); G.nightT=7;
}

/* ================= The long road: squad, journey events, camp side quests ================= */
const J={}; G.q={saiga:'none',saigaN:0,race:'none',kid:'none',seer:'none',bard:'none'}; G.race={state:'none'};
let sideTarget=null;
function optText(id,t){ const o=opts.find(o=>o.id===id); if(o){ o.text=t; renderOpts(); } }
const dP=q=>Math.hypot(q.x-P.pos.x,q.z-P.pos.z);
/* --- the squad: four riders who go with Argis --- */
G.squad=[];
const SQUAD_DEF=[['Табіт',{tunic:'#6a3a24',pants:'#3e4b57',skin:'#d9a27a',hat:'hood',hatC:'#4a3020',belt:'#c9a227',beard:'#3a2414'},'#5a3a22',{side:-3.4,back:3.2}],
  ['Борт',{tunic:'#4e5e34',pants:'#4a3d30',skin:'#e0ad86',hat:'wrap',hatC:'#d8c7a3',belt:'#6a4426',beard:'#6a4426'},'#a07850',{side:3.4,back:3.2}],
  ['Аршак',{tunic:'#8a5a2c',pants:'#3a4650',skin:'#d0a07c',hat:'hood',hatC:'#8e2f22',belt:'#e0b04a',beard:'#2a1a10'},'#2e2420',{side:0,back:6.8}],
  ['Токсаріс',{tunic:'#3a3430',pants:'#4a3d30',skin:'#c99070',hat:'hood',hatC:'#5a4a3a',belt:'#2a1d14',beard:'#2a1a10'},'#4a3a2c',{side:0,back:10.2}]];
function spawnSquad(){
  if(G.squad.length) return;
  SQUAD_DEF.forEach((q,k)=>{ const x=CAMP.x+[-12,-15,-10,-13][k], z=CAMP.z+[19,15.5,14,12][k];
    const e=mkEnt('scy',x,z,2.4,{look:q[1],coat:q[2],mode:'hold',hold:{x,z},holdFace:2.6,slot:q[3],who:q[0]}); G.squad.push(e); });
}
function squadFollow(){ for(const e of G.squad) e.mode='follow'; }
/* --- refugees on the road, hunted by a Persian patrol --- */
let refugees=[], refRiders=[];
function buildRefugees(){
  const w=wagon(REFUGE.x,REFUGE.z,0.5,'#9a8a6a',false); w.rotation.z=0.18; w.position.y-=0.25;
  refugees.push(mkEnt('herder',REFUGE.x+2.5,REFUGE.z+1,2.2,{look:{tunic:'#7a3a4a',pants:'#5a4a3a',skin:'#e0ad86',hat:'wrap',hatC:'#e8dcc0',belt:'#c9a227'}}));
  refugees.push(mkEnt('herder',REFUGE.x+1.6,REFUGE.z+3,2.6,{look:{tunic:'#6a5a4a',pants:'#4a3d30',skin:'#c99070',hat:'hood',hatC:'#a89a80',belt:'#6a4426',beard:'#c8c0b0'}}));
  refugees.push(mkEnt('herder',REFUGE.x+3.4,REFUGE.z+2.6,2.0,{look:SCY[3],scale:0.56}));
  const c=cow(REFUGE.x-3,REFUGE.z+2,'#e0d6c0'); c.g.rotation.y=1.2;
}
function startRefugees(){
  J.ref='active';
  for(let i=0;i<4;i++){ const x=REFUGE.x+82+i*3, z=REFUGE.z-26+i*4; const r=mkEnt('rider',x,z,-1.6,{hostile:true,hp:40,free:true,refRider:true,coat:'#2a2018',cloth:'#b8443a'}); r.state='hunt'; r.huntList=refugees; refRiders.push(r); }
  addOpt('ref','Захисти біженців від перського роз\'їзду');
  lines([['Біженка',LINE('long-road.bizhenka.01'),2.8],['Табіт',LINE('long-road.tabit.01'),3.4]]);
}
function refAggro(){ if(J.ref!=='active'||J.refAggro) return; J.refAggro=true; for(const r of refRiders) if(!r.dead&&r.state==='hunt') r.state='chase'; }
function updateRefugees(dt){
  if(J.ref!=='active') return;
  if(!J.refAggro) for(const r of refRiders) if(!r.dead&&dP(r.pos)<24) refAggro();
  if(!J.refAggro) for(const r of refRiders){ if(r.dead) continue; for(const f of refugees) if(Math.hypot(r.pos.x-f.pos.x,r.pos.z-f.pos.z)<2.8){
    J.ref='lost'; setOpt('ref','fail'); toast('Перси захопили біженців',true); bark('Аргіс',LINE('long-road.arhis.01'),3.4);
    refugees.forEach(x=>x.state='caught'); refRiders.forEach(x=>{ if(!x.dead) x.state='return'; });
    setTimeout(()=>{ refugees.forEach(x=>{ if(!x.dead) removeEnt(x); }); },3000); return; } }
  const alive=refRiders.filter(r=>!r.dead&&r.state!=='flee');
  if(J.refAggro&&alive.length===1){ alive[0].state='flee'; alive[0].flee=true; }
  if(alive.length===0||(J.refAggro&&alive.length<=1&&alive.every(r=>r.state==='flee'))){
    J.ref='saved'; setOpt('ref','done'); addWill(15,'захистив біженців'); P.arrows=MAXA; G.checkpoint={x:REFUGE.x,z:REFUGE.z-8};
    lines([['Біженка',LINE('long-road.bizhenka.02'),3],['Старий біженець',LINE('long-road.staryi-bizhenets.01'),4.4],['Аргіс',LINE('long-road.arhis.02'),3.6]]);
    refugees.forEach(f=>{ f.state='run'; f.runTo=CAMP; });
  }
}
/* --- Persian scouts: if they see the squad and reach their camp, the raid gets harder --- */
let dozor=[];
function buildDozor(){
  const wps=[{x:DOZOR.x+46,z:DOZOR.z+10},{x:DOZOR.x-52,z:DOZOR.z-4}];
  for(let i=0;i<2;i++){ const e=mkEnt('rider',wps[0].x+i*3,wps[0].z+i*2,-1.5,{hostile:true,hp:35,free:true,dozor:true,cloth:'#c9a227',look:Object.assign({},PERS_LOOK,{tunic:'#7a5a2a',hat:'wrap',hatC:'#d6c39a'})}); e.state='patrol'; e.wps=wps; e.wi=1; dozor.push(e); }
}
function updateDozor(dt){
  if(J.dozorDone) return;
  for(const e of dozor){ if(e.dead) continue;
    if(e.state==='patrol'&&G.phase==='scout'&&dP(e.pos)<46) e.state='warn';
    if(e.state==='warn'&&!J.dozorWarn){ J.dozorWarn=true; addOpt('dozor','Не дай дозору дістатися перського табору'); bark('Табіт',LINE('long-road.tabit.02'),3.4); }
    if(e.state==='warn'&&(Math.hypot(e.pos.x-PCAMP.x,e.pos.z-PCAMP.z)<40||dP(e.pos)>170)){ G.warned=true; J.dozorDone=true; setOpt('dozor','fail'); toast('Дозор доніс про вас у перський табір',true); dozor.forEach(x=>{ if(!x.dead) removeEnt(x); }); return; } }
  if(dozor.every(e=>e.dead)){ J.dozorDone=true; if(J.dozorWarn){ setOpt('dozor','done'); } else addOpt('dozor','Не дай дозору дістатися перського табору'), setOpt('dozor','done');
    addWill(10,'перехопив дозор'); bark('Борт',LINE('long-road.bort.01'),3.4); }
}
/* --- a herd of wild tarpans --- */
const tarp={horses:[],c:new V(TARP.x,0,TARP.z),heading:rand(0,TAU),speed:0,panic:0,rideT:0,turn:0};
function buildTarpans(){
  ['#8a6a48','#7a5a3a','#9a7a52','#6a4a30','#8f704c','#a08058','#5e4430'].forEach((col,i)=>{ const H=makeHorse(col,'#2a1d14',null); const off={x:rand(-7,7),z:rand(-7,7)};
    const pos=new V(TARP.x+off.x,0,TARP.z+off.z); H.root.position.set(pos.x,groundH(pos.x,pos.z),pos.z); scene.add(H.root); tarp.horses.push({H,off,pos,facing:rand(0,TAU),speed:0}); });
}
function updateTarpans(dt){
  if(Math.hypot(tarp.c.x-camera.position.x,tarp.c.z-camera.position.z)>200){ tarp.horses.forEach(h=>h.H.root.visible=false); return; }
  const d=dP(tarp.c);
  if(G.state==='play'&&d<28){ if(tarp.panic<=0){ tarp.heading=Math.atan2(tarp.c.x-P.pos.x,tarp.c.z-P.pos.z); tarp.arc=Math.random()<0.5?-0.22:0.22; } tarp.panic=Math.max(tarp.panic,d<14?6:4.5); }
  tarp.panic-=dt;
  let want=tarp.heading;
  if(tarp.panic>0) want=tarp.heading+tarp.arc*dt*0.8/Math.max(dt,1e-4)*dt;
  else { tarp.turn-=dt; if(tarp.turn<=0){ tarp.turn=rand(4,9); tarp.heading+=rand(-1,1); } }
  if(Math.hypot(tarp.c.x-TARP.x,tarp.c.z-TARP.z)>85) want=Math.atan2(TARP.x-tarp.c.x,TARP.z-tarp.c.z);
  tarp.heading=turnTo(tarp.heading,want,(tarp.panic>0?1.3:0.4)*dt);
  tarp.speed=lerp(tarp.speed,tarp.panic>0?12.5:0.9,Math.min(1,dt*(tarp.panic>0?1.6:0.6)));
  tarp.c.x+=Math.sin(tarp.heading)*tarp.speed*dt; tarp.c.z+=Math.cos(tarp.heading)*tarp.speed*dt; clampWorld(tarp.c);
  const cs=Math.cos(tarp.heading), sn=Math.sin(tarp.heading);
  for(const h of tarp.horses){ h.H.root.visible=true;
    const tx=tarp.c.x+h.off.x*cs+h.off.z*sn, tz=tarp.c.z-h.off.x*sn+h.off.z*cs, fx=tx-h.pos.x, fz=tz-h.pos.z, fl=Math.hypot(fx,fz);
    const sp=fl>0.5?Math.min(tarp.speed+fl*0.9,18):tarp.speed; if(fl>0.3) h.facing=turnTo(h.facing,Math.atan2(fx,fz),3*dt); else if(tarp.speed>1) h.facing=turnTo(h.facing,tarp.heading,2*dt);
    h.speed=lerp(h.speed,sp,Math.min(1,dt*3)); h.pos.x+=Math.sin(h.facing)*h.speed*dt; h.pos.z+=Math.cos(h.facing)*h.speed*dt;
    h.H.root.position.set(h.pos.x,groundH(h.pos.x,h.pos.z),h.pos.z); h.H.root.rotation.y=h.facing; animHorse(h.H,dt,h.speed,h.speed<0.4);
    if(h.speed>9){ h.dust=(h.dust||0)+dt*h.speed*0.35; if(h.dust>1){ h.dust=0; hoofDust(h.pos,h.facing,h.speed); } } }
  if(G.state==='play'&&!J.tarpDone&&P.mounted&&d<22&&P.speed>8&&tarp.panic>0){ tarp.rideT+=dt;
    if(!tarp.cheer&&tarp.rideT>1.2){ tarp.cheer=true; bark('Аршак',LINE('long-road.arshak.01'),2.4); }
    if(tarp.rideT>4){ J.tarpDone=true; if(!J.tarpSeen) addOpt('tarp','Проскач разом із табуном тарпанів'); setOpt('tarp','done'); addWill(6,'скакав із тарпанами'); bark('Аргіс',LINE('long-road.arhis.03'),3); } }
}
/* --- saigas east of the camp, for the cook's cauldron --- */
const saigas=[];
function buildSaigas(){
  const fur=mat('#c8a878'), belly=mat('#ece0c4'), dark=mat('#5a4430'), horn=mat('#e8dcb0');
  for(let i=0;i<7;i++){ const g=new T3.Group(), body=new T3.Group(); g.add(body);
    const b=new T3.Mesh(new T3.CapsuleGeometry(0.26,0.62,3,8).rotateX(Math.PI/2),fur); b.position.y=0.78; body.add(b);
    const bl=new T3.Mesh(new T3.BoxGeometry(0.34,0.12,0.7),belly); bl.position.y=0.6; body.add(bl);
    const nk=new T3.Mesh(new T3.CylinderGeometry(0.09,0.13,0.45,6),fur); nk.position.set(0,1.0,0.48); nk.rotation.x=0.7; body.add(nk);
    const hd=new T3.Group(); hd.position.set(0,1.18,0.66); body.add(hd);
    const sk=new T3.Mesh(new T3.BoxGeometry(0.18,0.2,0.3),fur); hd.add(sk); const ns=new T3.Mesh(new T3.SphereGeometry(0.11,6,5),fur); ns.scale.set(1,0.9,1.2); ns.position.set(0,-0.03,0.2); hd.add(ns);
    if(i%3===0) [-1,1].forEach(sg=>{ const h=new T3.Mesh(new T3.ConeGeometry(0.03,0.3,4),horn); h.position.set(sg*0.06,0.22,-0.04); h.rotation.x=-0.3; hd.add(h); });
    const legs=[]; [[-0.12,0.32],[0.12,0.32],[-0.12,-0.3],[0.12,-0.3]].forEach(q=>{ const l=new T3.Group(); l.position.set(q[0],0.62,q[1]); const m=new T3.Mesh(new T3.CylinderGeometry(0.035,0.025,0.62,4).translate(0,-0.31,0),dark); l.add(m); body.add(l); legs.push(l); });
    g.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
    const pos=new V(SAIGA.x+rand(-10,10),0,SAIGA.z+rand(-10,10)); g.position.set(pos.x,groundH(pos.x,pos.z),pos.z); scene.add(g);
    saigas.push({g,body,hd,legs,pos,facing:rand(0,TAU),speed:0,flee:0,zig:rand(0,6),dead:false,deadT:0,phase:rand(0,6),wt:0}); }
}
function saigaHit(x,y,z){ for(const s of saigas){ if(s.dead) continue; if(Math.hypot(s.pos.x-x,s.pos.z-z)<1.0&&y<groundH(s.pos.x,s.pos.z)+2.2){ killSaiga(s); return true; } } return false; }
function killSaiga(s){ s.dead=true; s.deadT=0; sfx.kill(); G.q.saigaN++; const n=Math.min(2,G.q.saigaN);
  floatText(s.pos.x,s.pos.y+1.6,s.pos.z,'Сайгак '+n+' / 2','info');
  if(G.q.saiga==='active'){ optText('saiga','Вполюй двох сайгаків на заході ('+n+'/2)'); if(G.q.saigaN>=2) saigaReady(); }
  for(const o of saigas) if(!o.dead) o.flee=4; }
function saigaReady(){ G.q.saiga='ret'; setOpt('saiga','done'); addOpt('saiga2','Віднеси здобич до казана'); sideTarget=G.cook; bark('Аргіс',LINE('long-road.arhis.04'),2.6); }
function updateSaigas(dt){
  for(const s of saigas){
    if(Math.hypot(s.pos.x-camera.position.x,s.pos.z-camera.position.z)>190){ s.g.visible=false; continue; } s.g.visible=true;
    if(s.dead){ s.deadT+=dt; s.body.rotation.z=lerp(s.body.rotation.z,1.45,Math.min(1,dt*6)); s.body.position.y=lerp(s.body.position.y,-0.2,Math.min(1,dt*6)); if(s.deadT>4) s.g.visible=false; continue; }
    const px=s.pos.x-P.pos.x, pz=s.pos.z-P.pos.z, pd=Math.hypot(px,pz);
    if(G.state==='play'&&pd<(P.mounted?32:20)) s.flee=Math.max(s.flee,2.5); s.flee-=dt;
    let want=s.facing, sp=0;
    if(s.flee>0){ s.zig+=dt*2.2; want=Math.atan2(px,pz)+Math.sin(s.zig)*0.6; sp=12.8; }
    else { s.wt-=dt; if(s.wt<=0){ s.wt=rand(2,6); s.wander=Math.random()<0.5; s.wa=s.facing+rand(-1.2,1.2); } if(s.wander){ want=s.wa; sp=1.1; } }
    if(Math.hypot(s.pos.x-SAIGA.x,s.pos.z-SAIGA.z)>42) want=Math.atan2(SAIGA.x-s.pos.x,SAIGA.z-s.pos.z);
    s.facing=turnTo(s.facing,want,(s.flee>0?3.2:1.2)*dt); s.speed=lerp(s.speed,sp,Math.min(1,dt*3));
    s.pos.x+=Math.sin(s.facing)*s.speed*dt; s.pos.z+=Math.cos(s.facing)*s.speed*dt; clampWorld(s.pos); pushOut(s.pos,0.5);
    s.phase+=dt*(s.speed>5?s.speed*1.1:s.speed*4); const a=s.speed>5?0.9:Math.min(1,s.speed)*0.5;
    s.legs[0].rotation.x=Math.sin(s.phase)*a; s.legs[1].rotation.x=Math.sin(s.phase+(s.speed>5?0.3:Math.PI))*a; s.legs[2].rotation.x=Math.sin(s.phase+Math.PI)*a; s.legs[3].rotation.x=Math.sin(s.phase+(s.speed>5?Math.PI+0.3:0))*a;
    s.body.position.y=s.speed>5?Math.abs(Math.sin(s.phase))*0.2:0; s.hd.rotation.x=s.speed<0.3?0.9:0;
    s.pos.y=groundH(s.pos.x,s.pos.z); s.g.position.copy(s.pos); s.g.rotation.y=s.facing; }
}
/* --- the lost boy --- */
let lostKid=null;
function buildLostKid(){ lostKid=mkEnt('kid',LOSTK.x,LOSTK.z,1.2,{look:SCY[1],scale:0.55,job:'lost',who:'Скілак'}); sheep(LOSTK.x+2.5,LOSTK.z+1.5,'#e8e0cc'); }
function kidFound(){ G.q.kid='found'; lostKid.job='follow'; sideTarget=G.mother; optText('kid','Поверни Скілака матері');
  lines([['Скілак',LINE('long-road.skilak.01'),3.2],['Аргіс',LINE('long-road.arhis.05'),3]]); }
function updateLostKid(dt){
  if(!lostKid||G.q.kid!=='found') return;
  const k=lostKid;
  if(P.mounted&&!k.riding&&dP(k.pos)<6){ const seat=P.H.saddle||P.H.body; seat.add(k.h.root); k.h.root.position.set(0,(k.h.seatY!=null?SEAT_Y+0.99*C_SCALE*0.55-0.975*PERSON_K*0.55+0.03:P.H.saddle?SEAT_Y:0.83)+0.04,-0.6); k.h.root.rotation.set(0,0,0); k.riding=true; k.h.riding=true; k.h.legL.rotation.z=0.45; k.h.legR.rotation.z=-0.45; }
  if(!P.mounted&&k.riding){ scene.add(k.h.root); k.riding=false; k.h.riding=false; k.h.legL.rotation.z=0; k.h.legR.rotation.z=0; k.pos.set(P.pos.x+Math.cos(P.heading)*1.4,0,P.pos.z-Math.sin(P.heading)*1.4); k.h.root.scale.setScalar(0.55); }
  if(k.riding) k.pos.copy(P.pos);
  if(dP(G.mother.pos)<9){
    if(k.riding){ scene.add(k.h.root); k.riding=false; k.h.riding=false; k.h.legL.rotation.z=0; k.h.legR.rotation.z=0; k.pos.set(G.mother.pos.x+1.2,0,G.mother.pos.z+0.8); }
    k.job=null; k.baseFacing=0; G.q.kid='done'; setOpt('kid','done'); sideTarget=null; G.amulet=true;
    lines([['Мати',LINE('long-road.maty.01'),2.2],['Мати',LINE('long-road.maty.02'),4.4]],()=>{ toast('Оберіг матері: страх наростає повільніше'); });
    addWill(8,'повернув дитину');
  }
}
/* --- the blind singer's lost gold (hidden quest) --- */
const PLAQUES=[];
function buildPlaques(){
  const Y3=G.yurts[2], p1=yWorld(Y3,3.8,1.8), spots=[{x:p1.x,z:p1.z,y:Y3.top},{x:SHRINE.x+0.4,z:SHRINE.z-2.8},{x:FORD.x+5,z:FORD.z-15}];
  const gold=new T3.MeshStandardMaterial({color:'#e0b04a',metalness:0.85,roughness:0.25,emissive:new T3.Color('#4a3000')});
  spots.forEach((sp,i)=>{ const y=sp.y!==undefined?sp.y:groundH(sp.x,sp.z); const g=new T3.Group(); const m=new T3.Mesh(new T3.CylinderGeometry(0.16,0.16,0.03,14),gold); m.rotation.x=0.35; g.add(m);
    const deer=new T3.Mesh(new T3.BoxGeometry(0.16,0.02,0.07),gold); deer.position.y=0.03; deer.rotation.x=0.35; g.add(deer);
    const gl=new T3.Sprite(glowMat.clone()); gl.scale.setScalar(0.9); gl.position.y=0.15; g.add(gl);
    g.position.set(sp.x,y+0.06,sp.z); scene.add(g); PLAQUES.push({g,gl,x:sp.x,z:sp.z,y,taken:false,i}); }); }
function plaqueCount(){ return PLAQUES.filter(p=>p.taken).length; }
function takePlaque(p){ p.taken=true; scene.remove(p.g); sfx.will(); const n=plaqueCount();
  floatText(p.x,p.y+1.6,p.z,'Золота бляшка '+n+' / 3','info');
  if(G.q.bard==='active'){ optText('bard','Тайне: знайди три золоті бляшки співця ('+n+'/3)'); if(n>=3){ setOpt('bard','done'); addOpt('bard2','Тайне: віднеси золото сліпому співцеві'); } }
  else if(n===1) bark('Аргіс',LINE('long-road.arhis.06'),3); }
function updatePlaques(dt){ for(const p of PLAQUES){ if(p.taken) continue; const k=0.7+0.3*Math.sin(G.clock*3+p.i); p.gl.material.opacity=k; p.g.rotation.y+=dt*0.8; } }
function questBard(){ const e=G.bard, q=G.q;
  if(q.bard==='done'){ bark('Сліпий співець',LINE('long-road.slipyi-spivets.01'),3.2); return; }
  if(q.bard==='active'&&plaqueCount()<3){ bark('Сліпий співець',LINE('long-road.slipyi-spivets.02'),4.6); return; }
  if(plaqueCount()>=3){ questTalk(e,[['Сліпий співець',LINE('long-road.slipyi-spivets.03'),3.8],['Сліпий співець',LINE('long-road.slipyi-spivets.04'),4.4],['Аргіс',LINE('long-road.arhis.07'),3]],()=>{
      q.bard='done'; setOpt('bard2','done'); G.song=true; addWill(12,'повернув золото співцеві'); toast('Пісня про Аргіса: рід вірить у тебе'); R.morale=Math.min(100,R.morale+10); }); return; }
  questTalk(e,[['Сліпий співець',LINE('long-road.slipyi-spivets.05'),4.8],
    ['Сліпий співець',LINE('long-road.slipyi-spivets.06'),5.4],
    ['Сліпий співець',LINE('long-road.slipyi-spivets.07'),6],
    ['Аргіс',LINE('long-road.arhis.08'),2.4]],()=>{ q.bard='active'; const n=plaqueCount(); addOpt('bard','Тайне: знайди три золоті бляшки співця ('+n+'/3)'); if(n>=3){ setOpt('bard','done'); addOpt('bard2','Тайне: віднеси золото сліпому співцеві'); } toast('Знайдено тайне завдання'); });
}
/* --- camp quest givers --- */
function questTalk(e,arr,done){ G.talk={e}; e.talking=true; P.speed=0; if(P.drawing){P.drawing=false;aimLine.visible=false;} lines(arr,()=>{ e.talking=false; G.talk=null; if(done) done(); }); }
function questSaiga(){ const e=G.cook, q=G.q;
  if(q.saiga==='none') questTalk(e,[['Жінка біля казана',LINE('long-road.zhinka-bilia-kazana.01'),3.6],['Жінка біля казана',LINE('long-road.zhinka-bilia-kazana.02'),4.6],['Аргіс',LINE('long-road.arhis.09'),3]],()=>{
    q.saiga='active'; addOpt('saiga','Вполюй двох сайгаків на заході ('+Math.min(2,q.saigaN)+'/2)'); sideTarget=SAIGA; if(q.saigaN>=2) saigaReady(); });
  else if(q.saiga==='active') bark('Жінка біля казана',LINE('long-road.zhinka-bilia-kazana.03'),4);
  else if(q.saiga==='ret') questTalk(e,[['Жінка біля казана',LINE('long-road.zhinka-bilia-kazana.04'),3.2],['Жінка біля казана',LINE('long-road.zhinka-bilia-kazana.05'),4]],()=>{
    q.saiga='done'; setOpt('saiga2','done'); sideTarget=null; MAXA+=6; P.arrows=MAXA; addWill(6,'нагодував рід'); toast('Сагайдак +6: тепер '+MAXA+' стріл'); });
  else bark('Жінка біля казана',LINE('long-road.zhinka-bilia-kazana.06'),3);
}
function questKid(){ const e=G.mother, q=G.q;
  if(q.kid==='none') questTalk(e,[['Мати',LINE('long-road.maty.03'),4],['Мати',LINE('long-road.maty.04'),3.6],['Аргіс',LINE('long-road.arhis.10'),2.2]],()=>{ q.kid='active'; addOpt('kid','Знайди Скілака в степу на сході'); sideTarget=lostKid; });
  else if(q.kid==='active') bark('Мати',LINE('long-road.maty.05'),3.2);
  else if(q.kid==='found') bark('Мати',LINE('long-road.maty.06'),2.4);
  else bark('Мати',LINE('long-road.maty.07'),2.8);
}
let seerRods=[];
function questSeer(){ const e=G.seer, q=G.q;
  if(q.seer==='done'){ bark('Віщунка',LINE('long-road.vishchunka.01'),3); return; }
  q.seer='busy';
  const f=G.seerFire; for(let i=0;i<3;i++){ const r=new T3.Mesh(new T3.CylinderGeometry(0.02,0.02,0.9,4),mat('#a89a5a')); const x=f.x+(i-1)*0.35+0.6, z=f.z+0.9; r.position.set(x,floorAt(x,z)+0.03,z); r.rotation.set(Math.PI/2,0,rand(-0.3,0.3)); scene.add(r); seerRods.push(r); }
  questTalk(e,[['Віщунка',LINE('long-road.vishchunka.02'),3.6],
    ['Віщунка',LINE('long-road.vishchunka.03'),4],
    ['Віщунка',LINE('long-road.vishchunka.04'),4.8],
    ['Аргіс',LINE('long-road.arhis.11'),2.8],
    ['Віщунка',LINE('long-road.vishchunka.05'),4]],()=>{
    q.seer='done'; G.blessed=true; addWill(6,'вислухав віщунку'); toast('Благословення Табіті: кінь менше боїться'); });
}
/* --- horse race around the camp --- */
const RC=(dx,dz)=>({x:CAMP.x+dx,z:CAMP.z+dz});
const RACE_START=RC(0,-78);
// a long cross-country course over the whole northern bank: serpentine legs east and west of the camp (~3.3 km)
const RACE_POSTS=[[40,350],[80,298],[80,515],[110,515],[110,282],[140,282],[140,515],[170,515],[170,282],[200,282],[200,515],[150,541],[-60,541],[-200,538],[-200,282],[-170,282],[-170,515],[-140,515],[-140,282],[-110,282],[-110,515],[-80,515],[-80,282],[-30,278],[15,290]].map(q=>({x:q[0],z:q[1]}));
function raceTarget(i){ return i<RACE_POSTS.length?RACE_POSTS[i]:RACE_START; }
const HURDLES=[];
(function buildRaceCourse(){ const wood=mat('#5a3e26'), bark=mat('#6e4e30'), red=new T3.MeshStandardMaterial({color:'#c23a2a',roughness:0.9,side:T3.DoubleSide});
  const pts=[RACE_START].concat(RACE_POSTS).concat([RACE_START]);
  // gates: a pair of posts with ribbons at every turn
  for(let i=1;i<pts.length-1;i++){ const p=pts[i], q0=pts[i-1], q1=pts[i+1]; const dx=q1.x-q0.x, dz=q1.z-q0.z, l=Math.hypot(dx,dz)||1, nx=-dz/l, nz=dx/l;
    for(const sg of [-1,1]){ const x=p.x+nx*3.6*sg, z=p.z+nz*3.6*sg, y=groundH(x,z); const po=new T3.Mesh(new T3.CylinderGeometry(0.09,0.12,3.4,5),wood); po.position.set(x,y+1.7,z); po.castShadow=true; scene.add(po);
      const rb=new T3.Mesh(new T3.PlaneGeometry(0.9,0.32),red); rb.position.set(x+0.45,y+3.1,z); scene.add(rb); obstacles.push({x,z,r:0.3}); } }
  for(const sg of [-1,1]){ const x=RACE_START.x+sg*6, z=RACE_START.z, y=groundH(x,z); const po=new T3.Mesh(new T3.CylinderGeometry(0.09,0.12,3.4,5),wood); po.position.set(x,y+1.7,z); scene.add(po); const rb=new T3.Mesh(new T3.PlaneGeometry(0.9,0.32),red); rb.position.set(x+0.45,y+3.1,z); scene.add(rb); }
  // log hurdles across the track on some legs
  [[2,0.5],[6,0.5],[10,0.5],[16,0.5],[20,0.5]].forEach(q=>{ const A=pts[q[0]], B=pts[q[0]+1], t=q[1]; const cx=lerp(A.x,B.x,t), cz=lerp(A.z,B.z,t), dx=B.x-A.x, dz=B.z-A.z, l=Math.hypot(dx,dz)||1, ux=-dz/l, uz=dx/l, y=groundH(cx,cz);
    const g=new T3.Group(); const log=new T3.Mesh(new T3.CylinderGeometry(0.22,0.24,7,8).rotateZ(Math.PI/2),bark); log.position.y=0.8; g.add(log);
    for(const sg of [-1,1]){ const xs=new T3.Group(); for(const r of [0.5,-0.5]){ const lg=new T3.Mesh(new T3.CylinderGeometry(0.07,0.08,1.6,5),wood); lg.rotation.z=r; xs.add(lg); } xs.position.set(sg*3.3,0.6,0); g.add(xs); }
    g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(cx,y,cz); g.rotation.y=Math.atan2(ux,uz)+Math.PI/2; scene.add(g);
    HURDLES.push({x:cx,z:cz,ux,uz,nx:dx/l,nz:dz/l,half:3.6}); });
  // slalom poles on the long leg through the dip
  for(let i=1;i<9;i++){ const A=pts[13], B=pts[14], t=0.3+i*0.04, dx=B.x-A.x, dz=B.z-A.z, l=Math.hypot(dx,dz), nx=-dz/l, nz=dx/l, x=lerp(A.x,B.x,t)+nx*1.8*(i%2?1:-1), z=lerp(A.z,B.z,t)+nz*1.8*(i%2?1:-1);
    const po=new T3.Mesh(new T3.CylinderGeometry(0.06,0.08,2.2,5),i%2?red:wood); po.position.set(x,groundH(x,z)+1.1,z); po.castShadow=true; scene.add(po); obstacles.push({x,z,r:0.25}); }
  { const st=[]; for(let i=0;i<pts.length-1;i++){ const A=pts[i], B=pts[i+1], dx=B.x-A.x, dz=B.z-A.z, l=Math.hypot(dx,dz), nx=-dz/l, nz=dx/l; const n=Math.floor(l/18);
      for(let k=1;k<n;k++){ const t=k/n; for(const sg of [-1,1]){ const x=lerp(A.x,B.x,t)+nx*5.5*sg, z=lerp(A.z,B.z,t)+nz*5.5*sg; st.push([x,groundH(x,z),z]); } } }
    const sg=new T3.CylinderGeometry(0.05,0.06,1.4,4).translate(0,0.7,0), rg=new T3.PlaneGeometry(0.5,0.18).translate(0.25,1.3,0);
    const im=new T3.InstancedMesh(sg,wood,st.length), ir=new T3.InstancedMesh(rg,red,st.length), m4=new T3.Matrix4();
    st.forEach((q,i)=>{ m4.makeTranslation(q[0],q[1],q[2]); im.setMatrixAt(i,m4); ir.setMatrixAt(i,m4); }); chunkStatic(im); chunkStatic(ir); }
})();
// crossing a log without jumping trips the horse
function hurdleCross(ox,oz,nx2,nz2,air){ for(const h of HURDLES){ const s0=(ox-h.x)*h.nx+(oz-h.z)*h.nz, s1=(nx2-h.x)*h.nx+(nz2-h.z)*h.nz; if(s0*s1>0) continue;
    const lat=(nx2-h.x)*h.ux+(nz2-h.z)*h.uz; if(Math.abs(lat)>h.half) continue; return air?'over':'hit'; } return null; }
const raceRing=makeRing('#ff8a3a',0.9);
function questRace(){ const e=G.racers[0];
  if(['wait','count','run'].includes(G.race.state)){ bark('Колаксай',LINE('long-road.kolaksai.01'),3); return; }
  if(G.q.race==='done'){ bark('Колаксай',LINE('long-road.kolaksai.02'),3.2); return; }
  if(G.phase!=='camp'){ bark('Колаксай',LINE('long-road.kolaksai.03'),3.6); return; }
  questTalk(e,[['Колаксай',G.q.race==='lost'?LINE('long-road.kolaksai.04'):LINE('long-road.kolaksai.05'),3.4],
    ['Колаксай',LINE('long-road.kolaksai.06'),5],['Колаксай',LINE('long-road.kolaksai.07'),4.4],['Аргіс',LINE('long-road.arhis.12'),2.4]],raceSetup);
}
function raceSetup(){
  G.race={state:'wait',prev:[ui.objMain.textContent,objTarget],pi:0,t:0};
  G.racers.forEach((e,k)=>{ e.mode='race'; e.ri=0; e.raceSpd=k?12.2:11.7; e.home=e.home||{x:e.post.x,z:e.post.z}; e.pos.set(RACE_START.x+(k?3.5:-3.5),0,RACE_START.z-1.5); e.speed=0;
    e.holdFace=Math.atan2(RACE_POSTS[0].x-e.pos.x,RACE_POSTS[0].z-e.pos.z); e.facing=e.holdFace; });
  setObjective('Скачки: сідай на коня і стань між двома віхами на півдні',RACE_START);
  if(!P.mounted){ if(horseDist()>45){ const a=P.heading+Math.PI; HS.pos.set(P.pos.x+Math.sin(a)*12,0,P.pos.z+Math.cos(a)*12); clampWorld(HS.pos); } HS.called=true; tone('sine',1400,2100,0.18,0.12); tone('sine',2100,1500,0.22,0.1,0.2); }
  raceRing.visible=true; raceRing.scale.setScalar(6); raceRing.position.set(RACE_START.x,groundH(RACE_START.x,RACE_START.z)+0.06,RACE_START.z);
}
function raceEnd(win){
  const R0=G.race; G.race={state:'none'}; raceRing.visible=false; setObjective(R0.prev[0],R0.prev[1]);
  if(P.mounted&&G.phase==='camp'){ P.speed=0; dismountHorse(); HS.called=false; }
  G.racers.forEach(e=>{ e.mode='hold'; e.hold=e.home; e.holdFace=Math.PI*0.85; setTimeout(()=>{ if(e.mode==='hold') e.mode='idle'; },15000); });
  if(win===null) return;
  if(win){ G.q.race='done'; G.horseLvl=2; addOpt('race','Перемогти в скачках з перешкодами'); setOpt('race','done'); addWill(5,'переміг у скачках'); toast('Кінь II: галоп триває довше');
    lines([['Колаксай',LINE('long-road.kolaksai.08'),3.4]]); }
  else { G.q.race='lost'; lines([['Колаксай',LINE('long-road.kolaksai.09'),4]]); }
}
function updateRace(dt){
  const R0=G.race; if(R0.state==='none') return;
  if(R0.state==='run'&&dP(raceTarget(R0.pi))>320){ toast('Скачки скасовано: ти зійшов з траси'); raceEnd(null); return; }
  if(R0.state==='wait'&&!P.mounted){ if(horseDist()<3.6) mountHorse(); else if(!HS.called) HS.called=true; }
  if(R0.state==='wait'){ if(P.mounted&&dP(RACE_START)<7){ R0.state='count'; R0.t=3.2; banner('Скачки',RACE_POSTS.length+' воріт через увесь степ. Колоди: Пробіл, щоб стрибнути',3); } return; }
  if(R0.state==='count'){ const before=Math.ceil(R0.t); R0.t-=dt; P.speed=Math.min(P.speed,1); const after=Math.ceil(R0.t);
    if(after!==before&&after>0){ floatText(P.pos.x,P.pos.y+3.6,P.pos.z,String(after),'heavy'); tone('sine',660,660,0.12,0.12); }
    if(R0.t<=0){ R0.state='run'; R0.t=0; floatText(P.pos.x,P.pos.y+3.6,P.pos.z,'Гайда!','heavy'); sfx.horn(); }
    return; }
  if(R0.state==='run'){ R0.t+=dt;
    const tgt=raceTarget(R0.pi); if(dP(tgt)<8.5){ R0.pi++; tone('sine',880,1320,0.12,0.12); }
    const nt=raceTarget(R0.pi); raceRing.position.set(nt.x,groundH(nt.x,nt.z)+0.06,nt.z);
    setObjective(R0.pi<RACE_POSTS.length?'Скачки: ворота '+(R0.pi+1)+' з '+RACE_POSTS.length:'Скачки: до фінішу!',nt);
    let other=false; for(const e of G.racers){ if(e.ri>RACE_POSTS.length&&!e.fin){ e.fin=R0.t; } if(e.fin) other=true; }
    if(R0.pi>RACE_POSTS.length){ G.racers.forEach(e=>e.fin=0); raceEnd(!other); return; }
    if(other&&!R0.warned){ R0.warned=true; bark('Колаксай',LINE('long-road.kolaksai.10'),2.6); }
    if(other&&!R0.otherT) R0.otherT=R0.t;
    if(other&&R0.t-R0.otherT>40){ G.racers.forEach(e=>e.fin=0); raceEnd(false); } }
}
/* --- ancestors' shrine, the ford --- */
function honorShrine(){ J.shrineDone=true; if(!J.shrineSeen) addOpt('shrine','Вшануй предків на кургані біля шляху'); setOpt('shrine','done'); P.hp=100; P.arrows=MAXA; addWill(6,'вшанував предків');
  lines([['Аргіс',LINE('long-road.arhis.13'),4.4],[G.squad.length?'Аршак':'Аргіс',G.squad.length?'Чуєш? Вітер стих. Предки слухають.':'Вітер стих. Предки слухають.',3]]); }
function drinkHorse(){ P.stamina=100; P.tired=false; sfx.dig(); if(!J.drunk){ J.drunk=true; if(!J.ford) addOpt('drink','Напої коня біля броду'); setOpt('drink','done'); toast('Кінь напився: сили повні'); bark('Табіт',LINE('long-road.tabit.03'),3); } }
/* --- journey triggers --- */
function updateJourney(dt){
  const sq=G.squad.length>0;
  if(G.phase==='scout'){
    if(!J.leave&&dP(CAMP)>50){ J.leave=true; G.checkpoint={x:CAMP.x,z:CAMP.z-46}; if(sq) lines([['Табіт',LINE('long-road.tabit.04'),4],['Борт',LINE('long-road.bort.02'),3.4],['Токсаріс',LINE('long-road.toksaris.01'),3.2]]); }
    if(!J.shrineSeen&&dP(SHRINE)<80){ J.shrineSeen=true; addOpt('shrine','Вшануй предків на кургані біля шляху'); if(sq) bark('Аршак',LINE('long-road.arshak.02'),4.4); }
    if(!J.ford&&P.pos.z>FORD.z&&P.pos.z-riverZ(P.pos.x)<45){ J.ford=true; addOpt('drink','Напої коня біля броду'); if(sq) bark('Табіт',LINE('long-road.tabit.05'),4); }
    if(!J.crossed&&P.pos.z<riverZ(P.pos.x)-14){ J.crossed=true; G.checkpoint={x:FORD.x,z:FORD.z-24}; if(sq) bark('Борт',LINE('long-road.bort.03'),3.6); }
    if(!J.ref&&dP(REFUGE)<80) startRefugees();
    if(!J.tarpSeen&&dP(tarp.c)<75){ J.tarpSeen=true; addOpt('tarp','Проскач разом із табуном тарпанів'); if(sq) bark('Аршак',LINE('long-road.arshak.03'),3.6); }
    if(!J.dozorSeen){ for(const e of dozor) if(!e.dead&&dP(e.pos)<95){ J.dozorSeen=true; if(sq&&e.state==='patrol') bark('Табіт',LINE('long-road.tabit.06'),4.2); break; } }
    if(J.crossed&&!J.lookLine&&dP(LOOK)<90){ J.lookLine=true; G.checkpoint={x:LOOK.x+10,z:LOOK.z+30}; bark('Аргіс',LINE('long-road.arhis.14'),3.4); }
  }
  updateRefugees(dt); updateDozor(dt);
}
buildRefugees(); buildDozor(); buildTarpans(); buildSaigas(); buildLostKid(); buildPlaques();
/* quest markers over people who have something to ask */
const qMarks=new Map();
function questOpen(e){ if(e===G.cook) return G.q.saiga==='none'||G.q.saiga==='ret'; if(e===G.seer) return G.q.seer==='none'; if(e===G.mother) return G.q.kid==='none'||G.q.kid==='found'; if(G.racers&&e===G.racers[0]) return G.phase==='camp'&&G.q.race!=='done'&&G.race.state==='none'; return false; }
const beam2=new T3.Mesh(beam.geometry,new T3.MeshBasicMaterial({color:'#9fd4ff',map:beamTex,transparent:true,opacity:0.13,blending:T3.AdditiveBlending,depthWrite:false,side:T3.DoubleSide,fog:false})); beam2.visible=false; scene.add(beam2);
function updateQuestHUD(){
  for(const e of campNPC){ if(!e.quest) continue; let m=qMarks.get(e); if(!m){ m=document.createElement('div'); m.className='qmark'; m.textContent='!'; fxLayer.appendChild(m); qMarks.set(e,m); }
    const on=G.state==='play'&&questOpen(e)&&!G.talk&&dP(e.pos)<70; if(!on){ m.hidden=true; continue; }
    const s=toScreen(e.pos.x,e.pos.y+(e.kind==='scy'?3.9:(e.h.root.scale.y||1)*2.5+0.3),e.pos.z); m.hidden=!(s.z<1&&s.nx>-1&&s.nx<1&&s.ny>-1&&s.ny<1); if(!m.hidden){ m.style.left=s.x+'px'; m.style.top=s.y+'px'; } }
  // side quests get their own pale-blue beams, on-screen markers with distance, and edge arrows when off-screen
  const ST=G.state==='play'&&!G.cine?sideTargets():[];
  for(let i=0;i<Math.max(ST.length,sideUI.length);i++){
    if(!sideUI[i]){ const mk=document.createElement('div'); mk.className='sidemk'; mk.innerHTML='<i>◆</i><span></span>'; fxLayer.appendChild(mk);
      const ar=document.createElement('div'); ar.className='ind side'; fxLayer.appendChild(ar);
      const bm=new T3.Mesh(beam.geometry,beam2.material); scene.add(bm); sideUI.push({mk,ar,bm}); }
    const u=sideUI[i], t=ST[i];
    if(!t){ u.mk.hidden=true; u.ar.hidden=true; u.bm.visible=false; continue; }
    const d=dP(t), gy=groundH(t.x,t.z); u.bm.visible=d>8; const k=Math.max(1,d/70); u.bm.scale.set(k,1,k); u.bm.position.set(t.x,gy+30,t.z);
    const sc=toScreen(t.x,gy+(t.h||3),t.z), on=sc.z<1&&sc.nx>-0.95&&sc.nx<0.95&&sc.ny>-0.95&&sc.ny<0.95;
    if(on){ u.ar.hidden=true; u.mk.hidden=d<5; u.mk.style.left=sc.x+'px'; u.mk.style.top=sc.y+'px'; u.mk.lastChild.textContent=t.label+' · '+Math.round(d)+' м'; }
    else { u.mk.hidden=true; const q=edgePoint(sc); u.ar.hidden=false; u.ar.style.left=q.x+'px'; u.ar.style.top=q.y+'px'; u.ar.style.transform='rotate('+q.rot+'rad)'; u.ar.title=t.label; }
  }
}
const sideUI=[];
function sideTargets(){
  const L=[], q=G.q;
  if(q.saiga==='active'){ const a=saigas.filter(x=>!x.dead); if(a.length){ let x=0,z=0; a.forEach(o=>{x+=o.pos.x;z+=o.pos.z;}); L.push({x:x/a.length,z:z/a.length,label:'Сайгаки',h:2}); } }
  if(q.saiga==='ret') L.push({x:G.cook.pos.x,z:G.cook.pos.z,label:'До казана'});
  if(q.kid==='active') L.push({x:lostKid.pos.x,z:lostKid.pos.z,label:'Скілак',h:1.8});
  if(q.kid==='found') L.push({x:G.mother.pos.x,z:G.mother.pos.z,label:'Мати Скілака'});
  if(J.shrineSeen&&!J.shrineDone) L.push({x:SHRINE.x,z:SHRINE.z,label:'Святилище предків',h:5});
  if(J.ford&&!J.drunk&&G.phase==='scout') L.push({x:FORD.x,z:FORD.z,label:'Брід',h:1});
  if(J.ref==='active') L.push({x:REFUGE.x,z:REFUGE.z,label:'Біженці'});
  if(G.q.bard==='active'){ if(plaqueCount()>=3) L.push({x:G.bard.pos.x,z:G.bard.pos.z,label:'Сліпий співець'}); else for(const p of PLAQUES) if(!p.taken) L.push({x:p.x,z:p.z,label:'Золота бляшка',h:1}); }
  if(J.tarpSeen&&!J.tarpDone&&G.phase==='scout') L.push({x:tarp.c.x,z:tarp.c.z,label:'Тарпани',h:2.5});
  if(J.dozorWarn&&!J.dozorDone){ const r=dozor.find(e=>!e.dead); if(r) L.push({x:r.pos.x,z:r.pos.z,label:'Дозор',h:3.5}); }
  FEAT.sideMarks(L);
  return L.slice(0,5);
}


/* ================= Chapter II: the night raid on the Persian horse lines ================= */
const PL={x:PCAMP.x-34,z:PCAMP.z-6}, RV={x:LOOK.x+10,z:LOOK.z+30};
const NIGHT={horses:[],sentries:[],dogs:[],built:false,cut:false,done:false,barkT:0,dogWarn:false};
G.sus=0;
const fadeEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity 1.2s;z-index:50'; document.body.appendChild(d); return d; })();
const susEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;top:70px;left:50%;transform:translateX(-50%);width:220px;text-align:center;font:600 12px/1.2 sans-serif;color:#e8dcc0;text-shadow:0 1px 3px #000;pointer-events:none;z-index:5';
  d.innerHTML='<div>Пильність варти</div><div style="margin-top:4px;height:7px;background:rgba(0,0,0,.45);border-radius:4px;overflow:hidden"><i style="display:block;height:100%;width:0;background:#e0b04a;transition:width .1s"></i></div>'; d.hidden=true; document.body.appendChild(d); return d; })();
function torch(){ const g=new T3.Group(); const st=new T3.Mesh(new T3.CylinderGeometry(0.035,0.04,0.8,5),mat('#4a3020')); st.position.y=0.15; g.add(st);
  const hd=new T3.Mesh(new T3.CylinderGeometry(0.07,0.05,0.16,6),new T3.MeshStandardMaterial({color:'#ffb050',emissive:new T3.Color('#ff7a20'),emissiveIntensity:2.5})); hd.position.y=0.6; g.add(hd);
  const gl=new T3.Sprite(glowMat.clone()); gl.scale.setScalar(1.3); gl.position.y=0.75; g.add(gl); g.userData.gl=gl; return g; }
function buildNight(){
  if(NIGHT.built) return; NIGHT.built=true;
  const wood=mat('#4a3424'), rope=mat('#b8a07a');
  // tether line: posts and a rope, horses tied along it
  for(const r of [-1,1]){ const z=PL.z+r*3.2; for(const x of [PL.x-9,PL.x+9]){ const p=new T3.Mesh(new T3.CylinderGeometry(0.1,0.12,1.8,6),wood); p.position.set(x,groundH(x,z)+0.9,z); p.castShadow=true; scene.add(p); obstacles.push({x,z,r:0.3}); }
    const rp=new T3.Mesh(new T3.CylinderGeometry(0.03,0.03,18,4).rotateZ(Math.PI/2),rope); rp.position.set(PL.x,groundH(PL.x,z)+1.45,z); scene.add(rp); }
  const coats=['#3a2c22','#5a4030','#2a201a','#7a5a3a','#c9a27a','#4a3020','#8a6a48','#1a1410'];
  for(let i=0;i<8;i++){ const r=i<4?-1:1, x=PL.x-6+(i%4)*4, z=PL.z+r*3.2+r*1.6; const H=makeHorse(coats[i],'#120d09',null); H.root.position.set(x,groundH(x,z),z); scene.add(H.root);
    NIGHT.horses.push({H,pos:new V(x,0,z),facing:r<0?0:Math.PI,speed:0,state:'tied',slot:i,home:{x,z}}); }
  // sentries with torches walk their rounds, dogs sleep by the line
  const P0=(dx,dz)=>({x:PL.x+dx,z:PL.z+dz});
  [[P0(-14,-9),P0(14,-9)],[P0(14,9),P0(-14,9)],[P0(-16,0),P0(-16,-12),P0(0,-14),P0(16,-12),P0(16,0),P0(0,12)]].forEach((wps,k)=>{
    const e=mkEnt('sentry',wps[0].x,wps[0].z,0,{hostile:true,hp:20,look:Object.assign({},PERS_LOOK,{tunic:['#30508f','#4d6a3a','#7a5a2a'][k],hat:k===1?'wrap':'tiara',hatC:'#d6c39a'})});
    e.state='patrol'; e.wps=wps; e.wi=1; const t=torch(); e.h.handL.add(t); e.torch=t; NIGHT.sentries.push(e); });
  for(let i=0;i<2;i++){ const d=makeDog(i?'#2a2420':'#5a4a3a',null,0); d.stay={x:PL.x+(i?11:-11),z:PL.z+rand(-1,1)}; d.pos.set(d.stay.x,0,d.stay.z); d.lie=true; dogs.push(d); NIGHT.dogs.push(d); }
}
function startNight(){
  fadeEl.style.opacity=1;
  setTimeout(()=>{
    buildNight(); G.night=true; G.phase='night'; TOD.cur=0.93; G.sus=0;
    G.alarm=false; G.pursuit=false;
    for(let i=ents.length-1;i>=0;i--){ const e=ents[i]; if(e.kind==='rider'&&e.hostile&&!e.camp) removeEnt(e); else if(e.kind==='rider'&&e.camp&&!e.dead){ e.state='idle'; e.pos.set(e.post.x,0,e.post.z); e.speed=0; } }
    if(prisoner&&!prisoner.dead) removeEnt(prisoner);
    for(const e of ents) if(e.kind==='hunter') removeEnt(e);
    if(!P.mounted){ HS.pos.set(RV.x+2,0,RV.z); mountHorse(); }
    P.pos.set(RV.x,0,RV.z); P.heading=Math.atan2(PL.x-RV.x,PL.z-RV.z); P.speed=0; CAM.yaw=P.heading; P.hp=100; P.fear=0;
    G.squad.forEach((e,k)=>{ e.mode='hold'; e.hold={x:RV.x-4+k*4,z:RV.z+5}; e.holdFace=P.heading; e.pos.set(e.hold.x,0,e.hold.z); });
    G.checkpoint={x:RV.x,z:RV.z};
    fadeEl.style.opacity=0; susEl.hidden=false;
    banner('Глава II · Ніч','Перські коні на прив\'язі',4);
    setObjective('Підкрадися до перських коней',PL); addOpt('n_silent','Не підніми тривоги');
    lines([['Табіт',LINE('night-raid.tabit.01'),4.2],['Аргіс',LINE('night-raid.arhis.01'),3.8],['Борт',LINE('night-raid.bort.01'),4.4]]);
  },1300);
}
function nightAlarm(){ if(NIGHT.alarmed) return; NIGHT.alarmed=true; G.sus=1; raiseAlarm(); setOpt('n_silent','fail'); bark('Вартовий',LINE('night-raid.vartovyi.01'),3);
  for(let i=0;i<4;i++){ const r=mkEnt('rider',PCAMP.x-20+i*3,PCAMP.z-14,-1.5,{hostile:true,hp:40,free:true,coat:'#2a2018',cloth:'#b8443a'}); r.state='chase'; r.pursuer=true; } }
function silentKill(e){ e.hp=0; e.silent=true; killEnt(e); NIGHT.silent=(NIGHT.silent||0)+1; floatText(e.pos.x,e.pos.y+2.4,e.pos.z,'Тихо','info'); }
function cutTether(){ NIGHT.cut=true; NIGHT.horses.forEach(h=>h.state='free'); sfx.dig(); toast('Прив\'язь перерізано');
  setObjective(P.mounted?'Жени табун до кургану':'Свисни коня (R) і жени табун до кургану',RV); bark('Аргіс',LINE('night-raid.arhis.02'),2.8); }
function updateNight(dt){
  if(!G.night||NIGHT.done) return;
  G.sus=Math.max(0,G.sus-dt*0.12);
  // dogs smell a rider or a running man from far, a creeping one only up close
  for(const d of NIGHT.dogs){ const dd=Math.hypot(d.pos.x-P.pos.x,d.pos.z-P.pos.z), R0=(P.mounted||P.speed>4.5)?16:6; if(dd<R0&&!P.dead){ G.sus=Math.min(1,G.sus+dt*0.55); NIGHT.barkT-=dt; d.lie=false; if(NIGHT.barkT<=0){ NIGHT.barkT=0.6; noise(0.12,500,1400,2,0.18); } if(!NIGHT.dogWarn){ NIGHT.dogWarn=true; bark('Аргіс',LINE('night-raid.arhis.03'),2.8); } } else d.lie=true; }
  if(G.alarm&&!NIGHT.alarmed) nightAlarm();
  if(G.sus>=0.98&&!NIGHT.alarmed) nightAlarm(); // the meter decays a hair every frame, so a strict 1 was never reached
  susEl.hidden=NIGHT.alarmed||NIGHT.cut&&dP(PL)>60; const bar=susEl.lastChild.firstChild; bar.style.width=(G.sus*100).toFixed(0)+'%'; bar.style.background=G.sus>0.6?'#d8452c':'#e0b04a';
  for(const e of NIGHT.sentries){ if(e.torch) e.torch.userData.gl.material.opacity=0.75+0.25*Math.sin(G.clock*13+e.phase); }
  // freed horses follow Argis in a loose bunch; riders can win some back
  const hx=Math.sin(P.heading), hz=Math.cos(P.heading);
  for(const h of NIGHT.horses){
    if(h.state==='free'){ const back=6+((h.slot/3)|0)*3.4, side=((h.slot%3)-1)*3.2; const tx=P.pos.x-hx*back+hz*side, tz=P.pos.z-hz*back-hx*side, fx=tx-h.pos.x, fz=tz-h.pos.z, fl=Math.hypot(fx,fz);
      if(fl>70){ h.speed=lerp(h.speed,0,dt*2); } else { const sp=fl>1.5?Math.min(fl*1.3,17.5):Math.min(P.speed,17); if(fl>0.6) h.facing=turnTo(h.facing,Math.atan2(fx,fz),3*dt); h.speed=lerp(h.speed,sp,Math.min(1,dt*2.5)); }
      for(const e of ents){ if(e.kind==='rider'&&!e.dead&&e.hostile&&Math.hypot(e.pos.x-h.pos.x,e.pos.z-h.pos.z)<3){ h.state='taken'; toast('Перси відбили коня',true); break; } } }
    else if(h.state==='taken'){ const fx=h.home.x-h.pos.x, fz=h.home.z-h.pos.z, fl=Math.hypot(fx,fz); if(fl>1){ h.facing=turnTo(h.facing,Math.atan2(fx,fz),3*dt); h.speed=lerp(h.speed,5,dt*2); } else h.speed=0; }
    h.pos.x+=Math.sin(h.facing)*h.speed*dt; h.pos.z+=Math.cos(h.facing)*h.speed*dt;
    h.H.root.position.set(h.pos.x,groundH(h.pos.x,h.pos.z),h.pos.z); h.H.root.rotation.y=h.facing; animHorse(h.H,dt,h.speed,h.state==='tied');
    if(h.speed>9){ h.dust=(h.dust||0)+dt*h.speed*0.3; if(h.dust>1){ h.dust=0; hoofDust(h.pos,h.facing,h.speed); } } }
  if(NIGHT.cut&&P.mounted&&dP(RV)<24){ const n=NIGHT.horses.filter(h=>h.state==='free'&&Math.hypot(h.pos.x-P.pos.x,h.pos.z-P.pos.z)<45).length; if(n>0) finishNight(n); }
  if(!NIGHT.cut&&P.mounted&&dP(PL)<45&&!NIGHT.mountWarn){ NIGHT.mountWarn=true; bark('Аргіс',LINE('night-raid.arhis.04'),2.6); }
}
function finishNight(n){
  NIGHT.done=true; G.nightDone=true; G.nightHorses=n; susEl.hidden=true; hitRes('horses',n*5); addWill(6+n*2,'вивів перських коней'); if(!NIGHT.alarmed){ setOpt('n_silent','done'); addWill(10,'жодної тривоги'); }
  lines([['Табіт',LINE('night-raid.tabit.02',n),3],['Борт',LINE('night-raid.bort.02',n),3.6],['Аргіс',LINE('night-raid.arhis.05'),3.4]]);
  G.phase='end'; setObjective('Місію виконано',null); G.endT=8; }
/* ================= Player update ================= */
const ARENA_R=165;
function updatePlayer(dt){
  const inp=readMove(), p=basePose();
  P.iframes-=dt; P.flash=Math.max(0,P.flash-dt*5); P.strikeCd-=dt;
  if(P.arrows<MAXA){ P.arrowT+=dt; if(P.arrowT>=2.5){ P.arrowT=0; P.arrows++; } }
  const ox=P.pos.x, oz=P.pos.z;
  if(!P.mounted){ P.H.jumping=false; updateFoot(dt,inp,p,ox,oz); return; }
  if(P.dead){
    P.deadT+=dt; P.speed=lerp(P.speed,0,Math.min(1,dt*3));
    p.bx=-0.9; p.ux=-0.4; p.aLx=-2; p.aRx=-2;
    if(P.deadT>1.6 && G.state==='play') showDead();
  } else {
    const locked=!!G.cine||G.phase==='talk'||(G.talk&&!G.talk.until);
    if(G.talk&&!G.talk.until){ const S=G.talk.e.pos; P.heading=turnTo(P.heading,Math.atan2(S.x-P.pos.x,S.z-P.pos.z),2*dt); }
    const gallop=(keys.ShiftLeft||keys.ShiftRight||gallopTouch)&&!P.tired;
    let target=0;
    if(P.rearT>0){ P.rearT-=dt; target=0; if(P.rearT<=0){ P.boltT=0.9; P.fearCalm=4; P.heading=Math.atan2(P.pos.x-P.fearSrc.x,P.pos.z-P.fearSrc.z); } }
    else if(P.boltT>0){ P.boltT-=dt; target=14; const want=Math.atan2(P.pos.x-P.fearSrc.x,P.pos.z-P.fearSrc.z); P.heading=turnTo(P.heading,want,4*dt); }
    else if(inp.len>0&&!locked){
      const want=Math.atan2(inp.x,inp.z);
      const turn=lerp(3.8,2.3,clamp(P.speed/17,0,1))*(1-P.fear/250);
      P.heading=turnTo(P.heading,want,turn*dt);
      const align=Math.max(0.25,Math.cos(angDiff(P.heading,want)));
      target=inp.len*(gallop?17:11)*align;
    }
    const acc=target>P.speed?8:13; P.speed+=clamp(target-P.speed,-acc*dt,acc*dt);
    if(gallop&&P.speed>11.5){ P.stamina-=(G.horseLvl===2?14:22)*(P.horseFed>0?0.7:1)*dt; if(P.stamina<=0){ P.stamina=0; P.tired=true; toast('Кінь видихся',true); } }
    else P.stamina=Math.min(100,P.stamina+(P.speed<11.5?13:6)*dt);
    if(P.tired&&P.stamina>30) P.tired=false;
    // fear
    let gain=0;
    let best=0;
    for(const f of fires){ if(!f.fear||G.time-f.born<1.5) continue; const d=Math.hypot(f.x-P.pos.x,f.z-P.pos.z); if(d<7){ const gg=(1-d/7)*40+8; gain+=gg; if(gg>best){best=gg; P.fearSrc={x:f.x,z:f.z};} } }
    let crowd=0, cx=0, cz=0; for(const e of combatants()){ if(dist2(e.pos,P.pos)<8){ crowd++; cx+=e.pos.x; cz+=e.pos.z; } }
    if(crowd>=3){ gain+=(crowd-2)*10; if(best===0) P.fearSrc={x:cx/crowd,z:cz/crowd}; }
    gain*=(1-P.will/150); if(G.blessed) gain*=0.75; if(G.amulet) gain*=0.85;
    if(P.fearCalm>0){ P.fearCalm-=dt; gain=0; }
    if(gain>0) P.fear=Math.min(100,P.fear+gain*dt); else P.fear=Math.max(0,P.fear-(P.fearCalm>0?30:14)*(1+P.will/60)*dt);
    if(P.fear>=100&&P.rearT<=0&&P.boltT<=0){ P.rearT=1.0; P.fear=60; P.speed*=0.15; sfx.neigh(); toast('Кінь стає дибки!',true); if(P.drawing){P.drawing=false;aimLine.visible=false;}
      if(!G.fearHint){ G.fearHint=true; bark('Аргіс',LINE('player.arhis.01'),3.2); } }
    combatPose(p,dt);
  }
  finishRide(p,dt,ox,oz);
}
function combatPose(p,dt){
    // bow
    if(P.drawing){ P.drawT+=dt; P.aimAng=aimAngle(); const k=clamp(P.drawT/drawFull(),0,1);
      aimLine.visible=!fpMode(); aimLine.position.set(P.pos.x,P.pos.y+0.08,P.pos.z); aimLine.rotation.y=P.aimAng; aimLine.scale.set(1+k*1.5,1,8+k*14); aimLine.material.opacity=0.25+0.5*k;
      const rel=angDiff(P.heading,P.aimAng); p.uy=clamp(rel,-2.8,2.8); p.aLx=-1.57; p.aRx=-1.45; p.aRz=0.35; }
    else if(P.shootPose>0){ P.shootPose-=dt; const rel=angDiff(P.heading,P.lastAim||P.heading); p.uy=clamp(rel,-2.8,2.8); p.aLx=-1.57; p.aRx=-1.0; }
    // strike
    if(P.strikeT>=0){ P.strikeT+=dt; const k=P.strikeT/(P.strikeDur||0.35); p.uy=(P.strikeSide||-1)*-0.9; p.aRx=k<0.35?lerp(-0.5,-2.6,k/0.35):lerp(-2.6,-0.4,clamp((k-0.35)/0.3,0,1)); p.aRz=-0.6; FEAT.strikePose(p,k);
      if(!P.struck&&k>=(P.hitK||0.38)){ P.struck=true; doStrikeHit(); } if(k>=1) P.strikeT=-1; }
}
function splash(pos,n){ for(let i=0;i<n;i++) sparks.emit(pos.x+rand(-0.8,0.8),WATER_Y+0.05,pos.z+rand(-0.8,0.8),rand(-1.5,1.5),rand(2,4),rand(-1.5,1.5),rand(0.4,0.8),0.55,0.62,0.66,9); }
function finishRide(p,dt,ox,oz){
  { const dep=waterDepth(P.pos.x,P.pos.z); if(dep>0.1){ const cap=dep>0.7?6.5:10.5; if(P.speed>cap) P.speed=lerp(P.speed,cap,Math.min(1,dt*5)); if(P.speed>2&&Math.random()<dt*P.speed*1.2){ splash(P.pos,4); if(Math.random()<0.3) noise(0.15,500,1500,0.8,0.06); } } }
  P.pos.x+=Math.sin(P.heading)*P.speed*dt; P.pos.z+=Math.cos(P.heading)*P.speed*dt;
  pushOut(P.pos,1.0); bodyCollide(P.pos,0.8);
  if(waterDepth(P.pos.x,P.pos.z)>0.6) P.jv=Math.min(P.jv,0);
  clampWorld(P.pos);
  jumpStep(dt,groundH(P.pos.x,P.pos.z)); P.H.jumping=P.air;
  { const hc=hurdleCross(ox,oz,P.pos.x,P.pos.z,P.pos.y-groundH(P.pos.x,P.pos.z)>0.35); if(hc==='hit'&&P.speed>4){ P.speed*=0.25; addFear(14); G.shake=Math.max(G.shake,0.35); noise(0.2,150,500,1,0.25); sfx.neigh(); toast('Кінь зачепив колоду!',true); } else if(hc==='over'&&G.race.state==='run') floatText(P.pos.x,P.pos.y+3.4,P.pos.z,'Чистий стрибок','info'); }
  P.vx=(P.pos.x-ox)/Math.max(dt,1e-4); P.vz=(P.pos.z-oz)/Math.max(dt,1e-4);
  // rider pose
  p.lL=-0.7; p.lR=-0.7; p.ux+=0.05+P.speed*0.012;
  { const tr=angDiff(P._hh===undefined?P.heading:P._hh,P.heading)/Math.max(dt,1e-3); P._hh=P.heading; P.leanZ=lerp(P.leanZ||0,clamp(-tr*P.speed*0.011,-0.24,0.24),Math.min(1,dt*5));
    const dv=(P.speed-(P._hsp===undefined?P.speed:P._hsp))/Math.max(dt,1e-3); P._hsp=P.speed; if(dv<-22&&P.speed<9&&(P._hspMax||0)>12&&!(P.stopRearT>0)&&P.rearT<=0&&!P.air){ P.stopRearT=0.8; if(Math.random()<0.6) sfx.neigh(); }
    P._hspMax=Math.max(P.speed,(P._hspMax||0)-dt*8); if(P.stopRearT>0) P.stopRearT-=dt;
    const gait=P.speed<0.3?0:P.speed<7?P.speed*1.6:P.speed*0.62; P.gaitPh=(P.gaitPh||0)+dt*gait; const amp=Math.min(1,P.speed/9);
    p.by+=Math.sin(P.gaitPh*2)*0.035*amp; p.ux+=Math.sin(P.gaitPh*2+0.6)*0.05*amp; p.uy+=Math.sin(P.gaitPh)*0.04*amp-P.leanZ*0.4;
    if(P.stopRearT>0){ const r=Math.sin(P.stopRearT/0.8*Math.PI); p.ux+=0.35*r; p.aLx-=0.4*r; } }
  applyPose(P.h,p,dt);
  bowVis();
  animHorse(P.H,dt,P.speed,false);
  P.H.rig.rotation.x=lerp(P.H.rig.rotation.x,P.rearT>0?-0.75:P.stopRearT>0?-0.55*Math.sin(P.stopRearT/0.8*Math.PI):(P.air?-clamp(P.jv*0.05,-0.25,0.3):0),Math.min(1,dt*8));
  if(!horseDie(P.H,P.dead)) P.H.rig.rotation.z=lerp(P.H.rig.rotation.z,P.dead?0.25:(P.leanZ||0),Math.min(1,dt*3));
  P.H.root.position.copy(P.pos); P.H.root.rotation.y=P.heading;
  setFlash(P.h,P.flash*0.8,true);
  // hooves
  if(P.speed>2){ P.hoofAcc+=dt*(P.speed*0.55); if(P.hoofAcc>1){ P.hoofAcc=0; sfx.hoof(P.speed/17); hoofDust(P.pos,P.heading,P.speed); if(false) smoke.emit(P.pos.x,P.pos.y+0.2,P.pos.z,rand(-0.5,0.5),rand(0.3,0.8),rand(-0.5,0.5),0.8,0.75,0.6,0.4,0); } }
}


/* ================= On foot & the horse ================= */
const HS={pos:new V(),heading:0,speed:0,called:false};
function updateFoot(dt,inp,p,ox,oz){
  P.fear=Math.max(0,P.fear-30*dt); P.stamina=Math.min(100,P.stamina+12*dt); P.rearT=0; P.boltT=0;
  if(P.dead){
    P.deadT+=dt; P.speed=0; p.bx=-1.5;
    if(P.deadT>1.6&&G.state==='play') showDead();
  } else {
    const locked=!!G.cine||G.phase==='talk'||(G.talk&&!G.talk.until);
    if(G.talk&&!G.talk.until){ const S=G.talk.e.pos; P.heading=turnTo(P.heading,Math.atan2(S.x-P.pos.x,S.z-P.pos.z),4*dt); }
    const run=keys.ShiftLeft||keys.ShiftRight||gallopTouch;
    let target=0;
    if(fpMode()) P.heading=CAM.yaw;
    if(inp.len>0&&!locked){ if(!fpMode()&&!(P.lock&&!P.mounted)) P.heading=turnTo(P.heading,Math.atan2(inp.x,inp.z),11*dt); target=inp.len*(run?6.2:3.3); }
    if(P.drawing) target=Math.min(target,2.2);
    target=FEAT.footMove(target,dt,run);
    if(waterDepth(P.pos.x,P.pos.z)>0.3){ target=Math.min(target,2.6); if(P.speed>1&&Math.random()<dt*4) splash(P.pos,2); }
    if(fpMode()) target=Math.min(target,1.6);
    P.speed+=clamp(target-P.speed,-14*dt,10*dt);
    if(P.speed>0.05){ P.pos.x+=inp.len>0?inp.x/inp.len*P.speed*dt:Math.sin(P.heading)*P.speed*dt; P.pos.z+=inp.len>0?inp.z/inp.len*P.speed*dt:Math.cos(P.heading)*P.speed*dt; }
    if(P.speed>0.3){ P.phase=(P.phase||0)+dt*P.speed*2.4; walkInto(p,P.phase,P.speed>4.5?1.3:clamp(P.speed/3.0,0.45,1.12)); }
    if(P.air){ p.walk=0; const up=P.jv>0; p.lL=up?-1.1:-0.6; p.lR=up?-0.5:-0.9; p.aLx=-1.3; p.aRx=-1.1; p.aLz=0.6; p.aRz=-0.6; p.ux=up?0.15:-0.05; }
    combatPose(p,dt); FEAT.footPose(p,dt);
  }
  yurtCollide(P.pos,P.pos.y);
  pushOut(P.pos,0.5,true); bodyCollide(P.pos,0.4);
  clampWorld(P.pos);
  jumpStep(dt,floorAt(P.pos.x,P.pos.z));
  P.vx=(P.pos.x-ox)/Math.max(dt,1e-4); P.vz=(P.pos.z-oz)/Math.max(dt,1e-4);
  P.h.root.position.copy(P.pos); P.h.root.rotation.y=P.heading;
  applyPose(P.h,p,dt);
  bowVis();
  setFlash(P.h,P.flash*0.8,true);
  updateFreeHorse(dt);
}
function jumpStep(dt,fl){
  if(P.jv!==0||P.pos.y>fl+0.02){ P.jv-=17*dt; P.pos.y+=P.jv*dt; P.air=true;
    if(P.pos.y<=fl){ const hard=P.jv<-5; P.pos.y=fl; P.jv=0; P.air=false; if(hard){ G.shake=Math.max(G.shake,P.mounted?0.25:0.12); if(!playSample('land',P.mounted?0.9:0.55,P.mounted?0.85:rand(0.95,1.08))) noise(0.12,200,600,1,P.mounted?0.25:0.12); if(P.mounted) hoofDust(P.pos,P.heading,10); } } }
  else { P.pos.y=fl; P.air=false; } }
function doJump(){ if(G.state!=='play'||P.dead||P.air||P.jv!==0||G.cine||(G.talk&&!G.talk.until)||P.rearT>0) return; P.jv=P.mounted?7.2:6.2; P.air=true; noise(0.1,400,900,1,0.08); }
function bowVis(){ const out=P.drawing||P.shootPose>0; P.bow.visible=out; P.nock.visible=P.drawing; if(P.stowBow) P.stowBow.visible=!out; }
function updateFreeHorse(dt){
  let tgt=0;
  if(HS.called){ const dx=P.pos.x-HS.pos.x, dz=P.pos.z-HS.pos.z, d=Math.hypot(dx,dz);
    if(d>2.8){ HS.heading=turnTo(HS.heading,Math.atan2(dx,dz),3*dt); tgt=d>14?14:Math.min(6,d*1.2); } else HS.called=false; }
  HS.speed+=clamp(tgt-HS.speed,-10*dt,8*dt);
  HS.pos.x+=Math.sin(HS.heading)*HS.speed*dt; HS.pos.z+=Math.cos(HS.heading)*HS.speed*dt;
  pushOut(HS.pos,1.0); HS.pos.y=groundH(HS.pos.x,HS.pos.z);
  P.H.root.position.copy(HS.pos); P.H.root.rotation.y=HS.heading;
  P.H.rig.rotation.x=lerp(P.H.rig.rotation.x,0,Math.min(1,dt*8));
  animHorse(P.H,dt,HS.speed,!HS.called&&HS.speed<0.3);
}
const horseDist=()=>Math.hypot(HS.pos.x-P.pos.x,HS.pos.z-P.pos.z);
const canRide=()=>!['camp','talk'].includes(G.phase)||(G.race&&G.race.state!=='none');
const contestBusy=()=>['offer','ready','count','round','between'].includes(G.arch.state);
function mountHorse(){
  if(P.mounted||P.dead) return;
  P.mounted=true; P.drawing=false; aimLine.visible=false; P.strikeT=-1;
  P.pos.copy(HS.pos); P.heading=HS.heading; P.speed=0; HS.called=false;
  scene.remove(P.h.root); seatRider(P.h,P.H);
  noise(0.3,300,900,1,0.2);
  if(G.phase==='mount'){ G.phase='scout'; setObjective('Веди загін до кургану предків за рікою',{x:LOOK.x,z:LOOK.z}); G.checkpoint={x:CAMP.x,z:CAMP.z-20}; squadFollow(); banner('Довга дорога','Курган предків за рікою, на півдні',3); }
}
function dismountHorse(){
  if(!P.mounted||P.dead) return;
  if(P.speed>3){ toast('Спершу зупини коня'); return; }
  P.mounted=false; P.drawing=false; aimLine.visible=false; P.strikeT=-1;
  HS.pos.copy(P.pos); HS.heading=P.heading; HS.speed=0;
  P.H.rig.rotation.x=0;
  if(P.h.root.parent) P.h.root.parent.remove(P.h.root);
  P.h.legL.rotation.z=0; P.h.legR.rotation.z=0; P.h.root.position.set(0,0,0); P.h.riding=false; if(P.h.skirt) P.h.skirt.scale.set(1,1,1);
  scene.add(P.h.root);
  P.pos.x+=Math.cos(P.heading)*1.6; P.pos.z-=Math.sin(P.heading)*1.6; P.speed=0;
}
function toggleHorse(){
  if(G.state!=='play') return;
  if(G.duelOn){ toast('Двобій триває: тільки пішки'); return; }
  if(NET.on){ toast('На арені б\'ються пішки'); return; }
  if(P.mounted){ dismountHorse(); if(!P.mounted&&FEAT.dismountAnim) FEAT.dismountAnim(); return; }
  if(!canRide()){ toast('Спершу поговори з батьком'); return; }
  if(contestBusy()){ toast('Змагаються пішки. Кінь почекає.'); return; }
  if(horseDist()<3.6){ if(FEAT.mountAnim) FEAT.mountAnim(); else mountHorse(); }
  else { HS.called=true; tone('sine',1400,2100,0.18,0.12); tone('sine',2100,1500,0.22,0.1,0.2); toast('Аргіс свистом кличе коня'); }
}

function hoofDust(pos,heading,speed){
  if(speed<5||waterDepth(pos.x,pos.z)>-0.25) return; const n=speed>12?4:2, bx=-Math.sin(heading), bz=-Math.cos(heading);
  for(let i=0;i<n;i++){ const sx=rand(-0.5,0.5), sz=rand(-0.8,0.6);
    smoke.emit(pos.x+bx*0.8+sx,pos.y+0.15,pos.z+bz*0.8+sz,bx*rand(1,2.4)+WIND_DIR.x*1.2+rand(-0.4,0.4),rand(0.5,1.4),bz*rand(1,2.4)+WIND_DIR.z*1.2+rand(-0.4,0.4),rand(1.1,1.9),0.86,0.74,0.56,-0.15); }
}
function windMotes(dt){
  W_ACC+=dt*(isTouch?3:6); while(W_ACC>1){ W_ACC--; const a=rand(0,TAU), r=rand(6,26);
    const x=camera.position.x+Math.sin(a)*r, z=camera.position.z+Math.cos(a)*r, y=groundH(x,z)+rand(0.3,3);
    sparks.emit(x,y,z,WIND_DIR.x*rand(3,5),rand(-0.1,0.25),WIND_DIR.z*rand(3,5),rand(2,3.5),0.38,0.33,0.24,0); }
}
let W_ACC=0;
const fpMode=()=>G.state!=='title'&&!P.dead&&((!isTouch&&P.archer&&G.state==='play')||(!P.mounted&&['count','round'].includes(G.arch.state)&&typeof CT!=='undefined'&&CT.line&&inRing()));
/* first-person bow: what Argis sees while he draws in the contest */
const VM={g:new T3.Group()};
(function(){
  const g=VM.g; g.visible=false; camera.add(g); scene.add(camera);
  const vmMat=c=>{ const m=new T3.MeshStandardMaterial({color:c,roughness:0.7,metalness:0}); m.depthTest=false; return m; };
  const r=0.42; const tg=new T3.TorusGeometry(r,0.022,6,24,Math.PI); tg.rotateZ(-Math.PI/2); // arc bulging forward (-x before we turn it)
  const bow=new T3.Group(); const arc=new T3.Mesh(tg,vmMat('#9a6434')); arc.rotation.y=Math.PI/2; bow.add(arc);
  const goldM=vmMat('#d9a441'); [-1,1].forEach(sg=>{ const t=new T3.Mesh(new T3.SphereGeometry(0.03,8,6),goldM); t.position.set(0,sg*r,0); bow.add(t); });
  const grip=new T3.Mesh(new T3.CylinderGeometry(0.03,0.03,0.11,8),vmMat('#3a2414')); grip.position.set(0,0,-r); bow.add(grip);
  const hand=new T3.Mesh(new T3.BoxGeometry(0.045,0.075,0.05),vmMat('#b8805a')); hand.position.set(0.012,-0.01,-r+0.035); bow.add(hand);
  const strM=new T3.MeshBasicMaterial({color:'#efe6d2'}); strM.depthTest=false;
  const s1=new T3.Mesh(new T3.CylinderGeometry(0.004,0.004,1,4),strM), s2=s1.clone(); bow.add(s1); bow.add(s2);
  const arrow=new T3.Group(); const shaft=new T3.Mesh(new T3.CylinderGeometry(0.008,0.008,0.82,6).rotateX(Math.PI/2),vmMat('#d9c08a')); shaft.position.z=-0.41; arrow.add(shaft);
  const head=new T3.Mesh(new T3.ConeGeometry(0.02,0.07,3).rotateX(-Math.PI/2),vmMat('#9aa0a4')); head.position.z=-0.85; arrow.add(head);
  const fl1=new T3.Mesh(new T3.BoxGeometry(0.002,0.03,0.09),vmMat('#8e2f22')); fl1.position.z=-0.05; arrow.add(fl1); const fl2=fl1.clone(); fl2.rotation.z=Math.PI/2; arrow.add(fl2);
  bow.add(arrow);
  const rhand=new T3.Mesh(new T3.BoxGeometry(0.035,0.05,0.045),vmMat('#5a3a22')); bow.add(rhand);
  bow.traverse(o=>{ if(o.isMesh) o.renderOrder=999; });
  g.add(bow); g.position.set(-0.08,-0.05,-0.7); g.scale.setScalar(0.75); bow.rotation.z=0.18;
  Object.assign(VM,{bow,s1,s2,arrow,rhand,r,headM:head});
})();
function updateViewModel(dt,k){
  const r=VM.r, pull=0.06+0.3*k, nz=pull; // nock point moves toward the eye (+z)
  const t=G.clock, sway=(1-k*0.7)*0.006;
  const f=Math.tan(camera.fov*Math.PI/360)/Math.tan(55*Math.PI/360); // keep the bow the same size on screen while the view zooms
  VM.g.scale.setScalar(0.62*f);
  VM.g.position.set((-0.1+Math.sin(t*1.3)*sway)*f,(-0.1+Math.sin(t*2.1)*sway-(P.speed>0.5?Math.abs(Math.sin(t*9))*0.01:0))*f,-0.72+0.04*k);
  const top=new V(0,r,0), bot=new V(0,-r,0), nock=new V(0,0,nz);
  const setStr=(m,a,b)=>{ const mid=a.clone().add(b).multiplyScalar(0.5), d=b.clone().sub(a); m.position.copy(mid); m.scale.set(1,d.length(),1); m.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize()); };
  setStr(VM.s1,top,nock); setStr(VM.s2,nock,bot);
  const showArrow=P.drawing||(G.arch.arrows>0&&P.shootPose<=0);
  VM.arrow.visible=showArrow; VM.arrow.position.set(0,0,nz); VM.rhand.position.set(0.0,-0.02,nz+0.04); VM.rhand.visible=P.drawing;
  VM.headM.material.color.set(P.arrowLvl===2?'#c98a3a':'#9aa0a4');
}
/* ================= Camera ================= */
const camLook=new V(0,1,0); let camInit=false;
function camScale(){ const a=W/H; return a<0.8?1.5:a<1.2?1.2:1; }
function camInterior(dp){ const Y=insideYurt(P.pos,P.pos.y); if(!Y) return;
  for(let k=0;k<12;k++){ const l=yLocal(Y,dp.x,dp.z); if(Math.hypot(l.lx,l.lz)<Y_WALL-0.6) break; dp.x=lerp(dp.x,P.pos.x,0.25); dp.z=lerp(dp.z,P.pos.z,0.25); }
  dp.y=clamp(dp.y,Y.top+1.4,Y.top+Y_WH+1.0); }
function updateCamera(real){
  if(G.state==='title'&&SHOT==='tour'){ const ks=Object.keys(SHOTS); const q=SHOTS[ks[Math.floor(G.clock/4)%ks.length]](); camera.position.set(q[0],q[1],q[2]); camLook.set(q[3],q[4],q[5]); camera.lookAt(camLook); return; }
  if(G.state==='title'&&SHOTS[SHOT]){ const q=SHOTS[SHOT](); camera.position.set(q[0],q[1],q[2]); camLook.set(q[3],q[4],q[5]); camera.lookAt(camLook); return; }
  if(G.state==='title'||G.state==='win'){
    const a=G.clock*0.04+0.6, c=G.state==='win'?new V(PCAMP.x,0,PCAMP.z+10):new V(CAMP.x,0,CAMP.z+4), rr=G.state==='win'?34:78;
    camera.position.set(c.x+Math.sin(a)*rr,c.y+(G.state==='win'?16:24),c.z+Math.cos(a)*rr); camLook.set(c.x,c.y+1.5,c.z); camera.lookAt(camLook); CAM.pos.copy(camera.position); CAM.look.copy(camLook); return;
  }
  // arrows turn the camera when the mouse is not captured
  if(G.state==='play'){ const kx=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0), ky=(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0); if(kx||ky) turnCam(kx*1.9*real,-ky*0.9*real); }
  // gentle recentre behind the horse when riding and the camera is left alone
  if(G.state==='play'&&P.mounted&&!G.talk&&performance.now()-CAM.lastInput>2500&&P.speed>4) { if(!P.archer) CAM.yaw=turnTo(CAM.yaw,P.heading,0.9*real); }
  let mode='follow';
  if(G.cine) mode='cine'; else if(G.talk&&(!G.talk.until||G.time<G.talk.until)) mode='talk'; else if(fpMode()) mode='fp';
  { const nr=mode==='fp'?0.05:0.3; if(camera.near!==nr){ camera.near=nr; camera.updateProjectionMatrix(); } }
  if(mode==='fp'){ if(G.state==='play'){ const ky=(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0); if(ky) CAM.fpPitch=clamp(CAM.fpPitch-ky*0.8*real,-0.35,0.75); }
    const eye=new V(P.pos.x,P.pos.y+(P.mounted?3.0:1.72),P.pos.z), fx=Math.sin(CAM.yaw)*Math.cos(CAM.fpPitch), fy=Math.sin(CAM.fpPitch), fz=Math.cos(CAM.yaw)*Math.cos(CAM.fpPitch);
    const k=CAM.mode!=='fp'?1-Math.exp(-8*real):1; CAM.mode='fp';
    CAM.pos.lerp(eye,k===1?1:k); CAM.look.copy(eye).add(new V(fx,fy,fz));
    camera.position.copy(CAM.pos); camera.lookAt(CAM.look); camLook.copy(CAM.look);
    const dk=P.drawing?clamp(P.drawT/drawFull(),0,1):0; const fov=55-22*dk; if(Math.abs(camera.fov-fov)>0.05){ camera.fov=lerp(camera.fov,fov,1-Math.exp(-10*real)); camera.updateProjectionMatrix(); }
    P.h.root.visible=false; VM.g.visible=true; updateViewModel(real,dk); return; }
  if(VM.g.visible){ VM.g.visible=false; P.h.root.visible=true; camera.fov=55; camera.updateProjectionMatrix(); }
  if(mode!==CAM.mode){ CAM.mode=mode; CAM.soft=1.4; }
  CAM.soft=Math.max(0,CAM.soft-real);
  const dp=new V(), dl=new V();
  if(mode==='cine'){ G.cine.t+=real; dp.copy(G.cine.pos); dl.copy(G.cine.look); }
  else if(mode==='talk'){
    const S=G.talk.e.pos, sc=(G.talk.e.h&&G.talk.e.h.root.scale.y)||1, ux0=S.x-P.pos.x, uz0=S.z-P.pos.z, ul=Math.hypot(ux0,uz0)||1, ux=ux0/ul, uz=uz0/ul;
    const cx=P.pos.x-ux*2.4-uz*1.7, cz=P.pos.z-uz*2.4+ux*1.7;
    dp.set(cx,Math.max(groundH(cx,cz)+(P.mounted?2.3:1.5),P.pos.y+(P.mounted?2.4:1.6)),cz);
    dl.set(S.x,S.y+(G.talk.e.kind==='prisoner'?1.1:1.75*sc),S.z); camInterior(dp);
  } else {
    const DC=FEAT.camDuel(), s=camScale(), pit=DC?DC.pitch(CAM.pitch):CAM.pitch, yw=CAM.yaw+(DC?DC.yawOff:0), dist=(P.mounted?12.5:8)*s*(1+P.speed/90)*(DC?DC.dm:1), cp=Math.cos(pit), sp=Math.sin(pit), fx=Math.sin(yw), fz=Math.cos(yw);
    const tx=P.pos.x, ty=P.pos.y+(P.mounted?2.6:1.6)+(DC?DC.tgtY:0), tz=P.pos.z;
    dp.set(tx-fx*dist*cp, ty+dist*sp, tz-fz*dist*cp);
    { let lim=1; const vx=dp.x-tx, vz=dp.z-tz, vy=dp.y-ty;
      for(const ob of obstacles){ if(ob.r<0.85) continue; const ox=ob.x-tx, oz=ob.z-tz; if(ox*ox+oz*oz<ob.r*ob.r) continue; if(Math.abs(ox)>dist+4||Math.abs(oz)>dist+4) continue;
        const L2=vx*vx+vz*vz||1, t=clamp((ox*vx+oz*vz)/L2,0,1); if(t<0.12) continue; const cx=vx*t-ox, cz=vz*t-oz; if(cx*cx+cz*cz<ob.r*ob.r&&ty+vy*t<groundH(ob.x,ob.z)+3.3) lim=Math.min(lim,Math.max(0.3,t-0.12)); }
      CAM.lim=lerp(CAM.lim||1,lim,lim<(CAM.lim||1)?0.35:0.06); dp.set(tx+vx*CAM.lim,ty+vy*CAM.lim,tz+vz*CAM.lim); }
    camInterior(dp);
    const gmin=floorAt(dp.x,dp.z)+1.0; if(dp.y<gmin) dp.y=gmin;
    if(DC) dl.copy(DC.look); else dl.set(tx+fx*3, ty+0.4, tz+fz*3);
  }
  const k=!CAM.init?1:(CAM.soft>0?1-Math.exp(-3.2*real):1-Math.exp(-14*real)); CAM.init=true;
  CAM.pos.lerp(dp,k); CAM.look.lerp(dl,k);
  camera.position.copy(CAM.pos); camLook.copy(CAM.look); camera.lookAt(camLook); { const rr=FEAT.camRoll?FEAT.camRoll():0; if(rr) camera.rotateZ(rr); }
  if(G.shake>0.001){ const m=G.shake*0.5; camera.position.x+=rand(-m,m); camera.position.y+=rand(-m,m); G.shake*=Math.exp(-9*real); }
}

/* ================= HUD per frame ================= */
const goalInd=document.createElement('div'); goalInd.className='ind goal'; goalInd.hidden=true; fxLayer.appendChild(goalInd);
function edgePoint(s){ let vx=s.nx, vy=s.ny; if(s.z>1){vx=-vx;vy=-vy;} const m=Math.max(Math.abs(vx),Math.abs(vy))||1; vx/=m; vy/=m; return {x:(vx*0.5+0.5)*(W-60)+30,y:(-vy*0.5+0.5)*(H-60)+30,rot:Math.atan2(vx,vy)}; }
function setT(el,v){ v=String(v); if(el._t!==v){ el._t=v; el.textContent=v; } }
function setS(el,k,v){ if(el['_s'+k]!==v){ el['_s'+k]=v; el.style[k]=v; } }
function updateHUD(){
  ui.hp.style.transform='scaleX('+(P.hp/100)+')'; ui.st.style.transform='scaleX('+(P.stamina/100)+')'; ui.fr.style.transform='scaleX('+(P.fear/100)+')';
  ui.frBar.classList.toggle('hot',P.fear>70); ui.fearveil.style.opacity=P.fear>55?((P.fear-55)/45*0.9).toFixed(2):0;
  setT(ui.ammo,(P.arrowLvl===2?'II · ':'')+P.arrows+' / '+MAXA);
  ui.willArc.setAttribute('stroke-dashoffset',(119.4*(1-P.will/100)).toFixed(1)); setT(ui.willNum,Math.round(P.will)); setT(ui.willTier,willTier(P.will));
  ui.rFood.style.transform='scaleX('+R.food/100+')'; ui.rWater.style.transform='scaleX('+R.water/100+')'; ui.rHorses.style.transform='scaleX('+R.horses/100+')'; ui.rMorale.style.transform='scaleX('+R.morale/100+')';
  ui.tGallop.classList.toggle('on',gallopTouch&&!P.tired);
  for(const e of ents){
    if(!e.hostile||e.dead) continue;
    const s=toScreen(e.pos.x,e.pos.y+(e.kind==='rider'?3.4:2.7),e.pos.z);
    const on=s.z<1&&s.nx>-1&&s.nx<1&&s.ny>-1&&s.ny<1;
    e.bar.hidden=!(on&&e.hurtShown); if(!e.bar.hidden){ e.bar.style.left=s.x+'px'; e.bar.style.top=s.y+'px'; e.bar.firstChild.style.transform='scaleX('+Math.max(0,e.hp/e.maxHp)+')'; }
    const threat=(e.kind==='rider'&&(e.state==='chase'||e.state==='windup'||e.state==='pass'))||(e.kind==='archer'&&G.alarm&&dist2(e.pos,P.pos)<40);
    if(!on&&threat){ const q=edgePoint(s); e.ind.hidden=false; e.ind.style.left=q.x+'px'; e.ind.style.top=q.y+'px'; e.ind.style.transform='rotate('+q.rot+'rad)'; } else e.ind.hidden=true;
  }
  if(objTarget){
    const d=Math.hypot(objTarget.x-P.pos.x,objTarget.z-P.pos.z); setT(ui.objDist,Math.round(d)+' м');
    beam.visible=d>6; { const k=Math.max(1,d/60); beam.scale.set(k,1,k); } beam.position.set(objTarget.x,groundH(objTarget.x,objTarget.z)+30,objTarget.z);
    const s=toScreen(objTarget.x,groundH(objTarget.x,objTarget.z)+3,objTarget.z); const on=s.z<1&&s.nx>-1&&s.nx<1&&s.ny>-1&&s.ny<1;
    if(!on){ const q=edgePoint(s); goalInd.hidden=false; goalInd.style.left=q.x+'px'; goalInd.style.top=q.y+'px'; goalInd.style.transform='rotate('+q.rot+'rad)'; } else goalInd.hidden=true;
  } else { setT(ui.objDist,''); beam.visible=false; goalInd.hidden=true; }
  const showRet=(!isTouch||fpMode())&&G.state==='play'&&!G.talk&&!G.cine; ui.reticle.hidden=!showRet;
  if(showRet){ const k=P.drawing?clamp(P.drawT/drawFull(),0,1):0; const sz=36-20*k; ui.reticle.style.width=sz+'px'; ui.reticle.style.height=sz+'px'; ui.reticle.style.margin=(-sz/2)+'px 0 0 '+(-sz/2)+'px';
    ui.reticle.style.transform='translate('+(W/2)+'px,'+(fpMode()?H*0.5:H*0.42)+'px)'; ui.reticle.classList.toggle('draw',P.drawing); }
  updateQuestHUD();
}

/* ================= Flow ================= */
const screens={title:$('#title'),pause:$('#pause'),dead:$('#dead'),win:$('#win')};
const hud=$('#hud');
function showOnly(name){ for(const k in screens) screens[k].hidden=k!==name; }
function pause(){ G.state='paused'; unlockMouse(); showOnly('pause'); if(P.drawing){P.drawing=false;aimLine.visible=false;} }
function resume(){ G.state='play'; showOnly(null); canvas.focus(); lockMouse(); }
function showDead(){ if(NET.on) return; G.state='dead'; unlockMouse(); showOnly('dead'); }
function respawn(){
  P.dead=false; P.hp=100; P.fear=0; P.stamina=100; P.speed=0; P.rearT=0; P.boltT=0; P.fearCalm=3; P.iframes=2; P.H.rig.rotation.z=0; horseDie(P.H,false);
  P.pos.set(G.checkpoint.x,0,G.checkpoint.z); P.heading=Math.PI;
  for(const e of ents){ if(e.kind==='rider'&&!e.dead&&dist2(e.pos,P.pos)<35){ const a=rand(0,TAU); e.pos.x=P.pos.x+Math.sin(a)*40; e.pos.z=P.pos.z+Math.cos(a)*40; if(!G.pursuit) e.state='return'; } if(G.pursuit&&e.pursuer&&!e.dead&&e.state!=='flee') e.state='chase'; }
  for(let i=projectiles.length-1;i>=0;i--){ scene.remove(projectiles[i].g); projectiles.splice(i,1); }
  G.squad.forEach(e=>{ if(e.mode==='follow'){ e.pos.set(P.pos.x+rand(-6,6),0,P.pos.z+rand(4,9)); e.speed=0; } });
  G.state='play'; showOnly(null); canvas.focus(); lockMouse();
}
function showWin(){
  if(FEAT.beforeWin&&FEAT.beforeWin()) return;
  G.state='win'; unlockMouse(); showOnly('win'); hud.hidden=true; $('#touch').hidden=true; ui.prompt.hidden=true; ui.reticle.hidden=true; beam.visible=false;
  const w=Math.round(P.will);
  const q=w<40?'«Я вмію воювати. Чи вмію я ще жити?»':w<70?'«Ми не тікаємо від них. Ми ведемо їх туди, де їм немає життя.»':'«Ми воюємо, щоб наші діти орали цю землю. Коли перси підуть, я повернуся додому.»';
  $('#endQuote').textContent='Аргіс: '+q;
  const res=$('#endRes'); res.innerHTML='';
  [['Їжа','food'],['Вода','water'],['Коні','horses'],['Мораль','morale']].forEach(r=>{ const s=document.createElement('span'); s.textContent=r[0]; const b=document.createElement('div'); b.className='bar'; const i=document.createElement('i'); i.style.transform='scaleX('+R[r[1]]/100+')'; b.appendChild(i); const v=document.createElement('b'); v.textContent=Math.round(R[r[1]])+'%'; res.append(s,b,v); });
  $('#endWill').textContent='Воля: '+w+' · '+willTier(w);
  const L=[];
  L.push(G.herd==='saved'?'Пастухи вціліли, і стадо роду пережило похід.':G.herd==='lost'?'Стадо дісталося персам. Рід почне весну бідніше.':'Пастухи встигли відігнати стадо самі.');
  if(G.well) L.push('Криниця на старому шляху засипана. Перська колона йде без води.');
  L.push('Обоз Дарія згорів: армія лишилася без '+Math.round(100-R.food)+'% припасів.');
  L.push(G.hunters>=3?G.hunters+' мисливці пішли за Аргісом у засідку: йому довіряють.':G.hunters===2?'Лише двоє мисливців наважилися на засідку.':'У засідку пішов лише один мисливець.');
  L.push(G.choice===2?'Полонений відніс до Дарія послання степу.':G.choice===1?'Полонений повернувся живим. Можливо, колись він розповість своїм дітям про степ.':'Полонений не повернувся додому.');
  if(J.ref==='saved') L.push('Біженці дійшли до табору роду й розповіли, що Аргіс їх урятував.'); else if(J.ref==='lost') L.push('Біженців з дороги перси погнали в полон.');
  if(G.warned) L.push('Перський дозор доніс про загін, і табір зустрів Аргіса подвійною вартою.'); else if(J.dozorDone) L.push('Перський дозор не повернувся до своїх.');
  const side=[G.q.saiga==='done'&&'нагодував рід',G.q.kid==='done'&&'повернув матері сина',G.q.race==='done'&&'переміг у скачках',G.q.seer==='done'&&'вислухав віщунку',J.shrineDone&&'вшанував предків'].filter(Boolean);
  if(G.nightDone) L.push('Уночі Аргіс вивів із перського табору '+G.nightHorses+' коней'+(NIGHT.alarmed?', хоч і під свист стріл.':', і жоден вартовий не встиг крикнути.'));
  if(G.song) L.push('Сліпий співець склав пісню про Аргіса, сина степу.');
  if(side.length) L.push('Перед походом Аргіс '+side.join(', ')+'.');
  if(G.backShots) L.push('Скіфських пострілів назад на скаку: '+G.backShots+'.');
  FEAT.legacy(L);
  const ul=$('#endLegacy'); ul.innerHTML=''; L.forEach(t=>{ const li=document.createElement('li'); li.textContent=t; ul.appendChild(li); });
}
let started=false;
$('#startBtn').addEventListener('click',()=>{
  lockMouse(); ac(); if(AC&&AC.state==='suspended') AC.resume(); startWind(); musicInit();
  if(started){ return; } started=true;
  G.state='play'; showOnly(null); hud.hidden=false; $('#touch').hidden=!isTouch; $('#keyhint').hidden=isTouch;
  setObjective('Поговори з батьком, старійшиною Спаргапісом, у його кибитці',{x:elder.pos.x,z:elder.pos.z});
  lines([['Аргіс',LINE('camera-hud-flow.arhis.01'),4]]);
  canvas.focus();
});
function restartAll(){ unlockMouse(); try{ location.reload(); }catch(err){} setTimeout(()=>{ try{ location.href=location.href.split('#')[0]; }catch(err){} },600); }
$('#resumeBtn').addEventListener('click',resume);
$('#restartBtn').addEventListener('click',restartAll);
$('#restart2Btn').addEventListener('click',restartAll);
$('#retryBtn').addEventListener('click',respawn);
$('#againBtn').addEventListener('click',restartAll);
$('#pauseBtn').addEventListener('click',()=>{ if(G.state==='play') pause(); });
$('#muteBtn').addEventListener('click',e=>{ muted=!muted; if(master) master.gain.value=muted?0:0.7*SFXVOL; e.currentTarget.textContent=muted?'Звук: вимк.':'Звук: увімк.'; });
document.querySelectorAll('#choice button').forEach(b=>b.addEventListener('click',()=>choose(+b.dataset.c)));
if(isTouch){ $('#ctlDesk').hidden=true; $('#ctlTouch').hidden=false; }


/* ================= Time of day: morning in the camp, noon on the road, sunset at the kurgan, night for the raid ================= */
// az: 3π/2 is east, π south, π/2 west (see the compass note in 02): the sun rises in the east and sets in the west
const TOD_KEYS=[
 {t:0.00,top:'#070d22',mid:'#16223f',hor:'#26304a',sun:'#9fb4e8',si:0.55,hi:0.8,hs:'#5f73a8',hg:'#2c2c36',el:0.75,az:5.68,ex:1.27,fn:40,ff:230,sh:[0.82,0.92,1.25],hh:[0.95,0.98,1.08],sat:0.78,night:1},
 {t:0.14,top:'#3a68b0',mid:'#a9bbd2',hor:'#eccfa8',sun:'#ffdcae',si:2.0,hi:1.75,hs:'#c8c8d8',hg:'#75694f',el:0.34,az:4.5,ex:1.1,fn:90,ff:400,sh:[0.92,0.97,1.08],hh:[1.03,1.0,0.95],sat:1.04,night:0,mist:1},
 {t:0.36,top:'#3f72c0',mid:'#a8c6e0',hor:'#dcd6bc',sun:'#fff2dc',si:2.35,hi:1.85,hs:'#b8cdea',hg:'#86704e',el:0.95,az:3.3,ex:1.04,fn:120,ff:460,sh:[0.95,0.98,1.05],hh:[1.03,1.01,0.96],sat:1.08,night:0},
 {t:0.60,top:'#3a4f86',mid:'#c98a8a',hor:'#d9a07a',sun:'#ffdcb4',si:2.1,hi:1.7,hs:'#b4cbe8',hg:'#806a4c',el:0.28,az:2.0,ex:1.08,fn:100,ff:420,sh:[0.93,0.97,1.07],hh:[1.07,1.0,0.92],sat:1.06,night:0},
 {t:0.80,top:'#1c2550',mid:'#7a4a6a',hor:'#b8705a',sun:'#ff9a6a',si:1.2,hi:1.1,hs:'#7a7ca8',hg:'#55403a',el:0.05,az:1.5,ex:1.12,fn:70,ff:320,sh:[0.86,0.92,1.15],hh:[1.1,0.98,0.88],sat:0.98,night:0.25},
 {t:1.00,top:'#070d22',mid:'#16223f',hor:'#26304a',sun:'#9fb4e8',si:0.55,hi:0.8,hs:'#5f73a8',hg:'#2c2c36',el:0.75,az:-0.6,ex:1.27,fn:40,ff:230,sh:[0.82,0.92,1.25],hh:[0.95,0.98,1.08],sat:0.78,night:1}];
const TOD={cur:0.14,target:0.14,rate:0.05,lastSky:-1};
const _c1=new T3.Color(), _c2=new T3.Color();
function todSample(t){ t=((t%1)+1)%1; let i=0; while(i<TOD_KEYS.length-2&&TOD_KEYS[i+1].t<t) i++; const A=TOD_KEYS[i], B=TOD_KEYS[i+1], k=clamp((t-A.t)/(B.t-A.t),0,1);
  const col=n=>_c1.set(A[n]).clone().lerp(_c2.set(B[n]),k), num=n=>lerp(A[n]||0,B[n]||0,k), v3=n=>[0,1,2].map(j=>lerp(A[n][j],B[n][j],k));
  return {top:col('top'),mid:col('mid'),hor:col('hor'),sun:col('sun'),hs:col('hs'),hg:col('hg'),si:num('si'),hi:num('hi'),el:num('el'),az:lerp(A.az,B.az,k),ex:num('ex'),fn:num('fn'),ff:num('ff'),sh:v3('sh'),hh:v3('hh'),sat:num('sat'),night:num('night'),mist:num('mist')}; }
// stars and moon for the night
const STARS=(function(){ const n=700, pos=new Float32Array(n*3); for(let i=0;i<n;i++){ const u=Math.random(), v=Math.random()*0.92+0.06, th=u*TAU, ph=Math.acos(1-v); pos[i*3]=Math.sin(ph)*Math.cos(th)*370; pos[i*3+1]=Math.cos(ph)*370; pos[i*3+2]=Math.sin(ph)*Math.sin(th)*370; }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.BufferAttribute(pos,3)); const m=new T3.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}); const p=new T3.Points(g,m); p.renderOrder=-9; p.frustumCulled=false; scene.add(p); return p; })();
const MOON=new T3.Sprite(new T3.SpriteMaterial({map:radialTex([[0,'rgba(255,255,250,1)'],[0.18,'rgba(235,240,255,1)'],[0.24,'rgba(200,215,255,.35)'],[1,'rgba(160,180,255,0)']]),fog:false,depthWrite:false,transparent:true,opacity:0})); MOON.scale.set(70,70,1); scene.add(MOON);
// soft clouds drifting with the wind
const CLOUDS=(function(){ const tex=canvasTex(128,64,(c,w,h)=>{ c.clearRect(0,0,w,h); for(let i=0;i<14;i++){ const x=20+Math.random()*88, y=22+Math.random()*22, r=12+Math.random()*16; const g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,'rgba(255,255,255,.55)'); g.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=g; c.fillRect(0,0,w,h); } });
  const list=[]; for(let i=0;i<16;i++){ const m=new T3.SpriteMaterial({map:tex,fog:false,depthWrite:false,transparent:true,opacity:0.8}); const sp=new T3.Sprite(m); const sc=rand(90,170); sp.scale.set(sc,sc*0.42,1); sp.userData={ox:rand(-380,380),oz:rand(-380,380),y:rand(110,170)}; sp.renderOrder=-8; scene.add(sp); list.push(sp); } return list; })();
// morning mist lying on the river
const MIST=(function(){ const tex=radialTex([[0,'rgba(255,255,255,.5)'],[0.5,'rgba(255,255,255,.18)'],[1,'rgba(255,255,255,0)']]); const list=[];
  for(let i=0;i<46;i++){ const x=rand(-220,220), z=riverZ(x)+rand(-7,7); const m=new T3.SpriteMaterial({map:tex,depthWrite:false,transparent:true,opacity:0}); const sp=new T3.Sprite(m); const sc=rand(14,26); sp.scale.set(sc,sc*0.35,1); sp.position.set(x,WATER_Y+rand(0.8,2.2),z); sp.userData={x,ph:rand(0,6)}; scene.add(sp); list.push(sp); } return list; })();
function todTargetForPhase(){
  const ph=G.phase;
  if(G.night) return 0.985;
  if(G.state==='title') return 0.14;
  if(ph==='dusk') return 0.8;
  if(G.dayT!==undefined) return G.dayT;
  if(ph==='camp'||ph==='talk'||ph==='mount') return 0.14;
  if(ph==='scout'){ const k=clamp((CAMP.z-P.pos.z)/(CAMP.z-LOOK.z),0,1); return lerp(0.18,0.56,k); }
  if(ph==='reveal'||ph==='raid') return 0.6;
  if(ph==='retreat'||ph==='ambush'||ph==='prisoner') return 0.66;
  if(ph==='dusk') return 0.8;
  return 0.7; }
function updateTOD(dt){
  TOD.target=todTargetForPhase();
  { let d=TOD.target-TOD.cur; d-=Math.round(d); TOD.cur=((TOD.cur+d*Math.min(1,dt*(G.night?0.6:0.25)))%1+1)%1; }
  const S=todSample(TOD.cur);
  FOG.copy(S.hor); scene.fog.color.copy(FOG); scene.background.copy(FOG); scene.fog.near=S.fn; scene.fog.far=S.ff;
  if(Math.abs(TOD.cur-TOD.lastSky)>0.002&&SKY_COLS){ TOD.lastSky=TOD.cur; const p=SKY_COLS.attributes.position, c=SKY_COLS.attributes.color, t=new T3.Color();
    for(let i=0;i<p.count;i++){ const y=p.getY(i)/400; if(y<0.02) t.copy(S.hor); else if(y<0.16) t.copy(S.hor).lerp(S.mid,(y-0.02)/0.14); else t.copy(S.mid).lerp(S.top,clamp((y-0.16)/0.5,0,1)); c.setXYZ(i,t.r,t.g,t.b); } c.needsUpdate=true;
    if(RIDGE) RIDGE.material.color.copy(S.hor).lerp(S.mid,0.6).multiplyScalar(lerp(0.74,0.62,S.night));/* far hills take the colour of the air */ }
  sun.color.copy(S.sun); sun.intensity=S.si*1.22*LUX; hemi.color.copy(S.hs); hemi.groundColor.copy(S.hg); hemi.intensity=S.hi*lerp(1.25,0.8,clamp((S.el-0.12)/0.25,0,1))*LUX;/* a low sun leaves more to the light of the sky */
  const ce=Math.cos(S.el); SUN_OFF.set(Math.sin(S.az)*ce*48,Math.sin(S.el)*48,Math.cos(S.az)*ce*48); if(SUN_OFF.y<8) SUN_OFF.y=8;
  SUN_DIR.set(Math.sin(S.az)*Math.cos(Math.min(S.el,0.5)),Math.max(0.03,Math.sin(Math.min(S.el,0.5))*0.6),Math.cos(S.az)*Math.cos(Math.min(S.el,0.5))).normalize();
  rim.color.copy(S.hs); rim.intensity=(0.25+0.35*S.night)*LUX; rim.position.copy(sun.target.position).addScaledVector(SUN_OFF,-0.8); rim.position.y=Math.abs(SUN_OFF.y)+10; rim.target.position.copy(sun.target.position);
  const day=1-S.night; sunSprite.material.opacity=day; sunSprite.visible=day>0.02; sunSprite.material.color.setRGB(2.2,1.9,1.5).lerp(new T3.Color(2.4,1.2,0.8),clamp((0.35-S.el)/0.3,0,1));
  STARS.material.opacity=S.night*0.9; STARS.position.copy(camera.position);
  MOON.material.opacity=S.night; MOON.visible=S.night>0.02; MOON.position.copy(camera.position).add(new V(-0.45,0.55,0.7).normalize().multiplyScalar(330));
  for(const cl of CLOUDS){ const u=cl.userData; u.ox+=WIND_DIR.x*dt*2.2; u.oz+=WIND_DIR.z*dt*2.2; let x=u.ox, z=u.oz; if(x>420) u.ox-=840; if(x<-420) u.ox+=840; if(z>420) u.oz-=840; if(z<-420) u.oz+=840;
    cl.position.set(camera.position.x+u.ox,u.y,camera.position.z+u.oz); cl.material.color.copy(S.mid).lerp(S.hor,0.4).lerp(_c1.set('#ffffff'),0.35*day); cl.material.opacity=0.55*day+0.12*S.night; }
  const mist=(S.mist||0)*0.3+S.night*0.2; for(const m of MIST){ m.material.opacity=mist*(0.5+0.5*Math.sin(G.clock*0.3+m.userData.ph)); m.visible=m.material.opacity>0.01&&Math.hypot(m.position.x-camera.position.x,m.position.z-camera.position.z)<120; m.position.x=m.userData.x+Math.sin(G.clock*0.05+m.userData.ph)*6; m.material.color.copy(S.hor).lerp(_c1.set('#ffffff'),0.5); }
  if(FIN&&!DIET.weak){ FIN.uniforms.uExp.value=S.ex; FIN.uniforms.uShadow.value.set(S.sh[0],S.sh[1],S.sh[2]); FIN.uniforms.uHigh.value.set(S.hh[0],S.hh[1],S.hh[2]); FIN.uniforms.uSat.value=S.sat; } else renderer.toneMappingExposure=S.ex;
  if(bloomPass) bloomPass.strength=0.55+0.35*S.night;
  // dust over the Persian column on the southern horizon while they march
  if(!G.night&&['scout','reveal','raid','retreat','ambush'].includes(G.phase)){ TOD.dust=(TOD.dust||0)+dt*3; while(TOD.dust>1){ TOD.dust--; const x=rand(-40,110), z=rand(-200,-175); smoke.emit(x,groundH(x,z)+1,z,WIND_DIR.x*2,rand(1.5,3),WIND_DIR.z*2,rand(6,9),0.72,0.6,0.46,0); } }
}

/* ===== music: a short theme for the places one lingers (title, the elder's and seer's yurts, the shrine, the singer, the kurgan view, the ending) ===== */
const MUSIC={src:null,gain:null,loading:false,level:0};
function musicInit(){ if(!AC||MUSIC.loading) return; MUSIC.loading=true;
  try{ fetch('music/theme.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(buf=>AC.decodeAudioData(buf,b=>{ MUSIC.gain=AC.createGain(); MUSIC.gain.gain.value=0; MUSIC.gain.connect(AC.destination); const src=AC.createBufferSource(); src.buffer=b; src.loop=true; src.connect(MUSIC.gain); src.start(); MUSIC.src=src; },()=>{})).catch(err=>console.warn('music',err)); }catch(err){} }
function musicWanted(){
  if(G.state==='title') return 0.5; if(G.state==='win') return 0.6; if(G.state==='paused'||G.state==='choice') return MUSIC.level;
  if(G.state!=='play') return 0;
  if(G.cine) return 0.6;
  const Y=insideYurt(P.pos,P.pos.y); if(Y&&(Y===G.elderYurt||Y===G.seerYurt)) return 0.42;
  if(dP(SHRINE)<18) return 0.45;
  if(G.bard&&dP(G.bard.pos)<11) return 0.4;
  return 0; }
function updateMusic(dt){ if(!MUSIC.gain) return; const w=musicWanted(); MUSIC.level+=clamp(w-MUSIC.level,-dt*0.35,dt*0.25); MUSIC.gain.gain.value=muted?0:MUSIC.level*0.7*MUSVOL;
  if(wind&&wind.g) wind.g.gain.value=0.6*(1-MUSIC.level); }
document.addEventListener('pointerdown',()=>{ ac(); if(AC&&AC.state==='suspended') AC.resume(); musicInit(); },{once:false});
/* ================= Main loop ================= */
let last=performance.now();
const grazers=campNPC.filter(n=>n.grazeHorse).map(n=>n.grazeHorse);
const _sd=new V(), _sr=new V(), _su=new V(), _ss=new V();
function frame(now){
  requestAnimationFrame(frame);
  const real=Math.min(0.05,(now-last)/1000); last=now; G.clock+=real;
  let dt=real;
  if(G.state==='play'){
    if(G.hitstop>0){ G.hitstop-=real; dt*=0.08; } else if(G.slow>0){ G.slow-=real; dt*=0.4; }
    dt*=FEAT.timeScale(real);
    G.time+=dt;
    updatePlayer(dt);
    for(let i=ents.length-1;i>=0;i--){ const e=ents[i]; if(!e) continue; if(e.asleep){ e.root.visible=false; continue; } if(!e.riding&&e.kind!=='scy'&&!e.dead){ const far=Math.hypot(e.pos.x-camera.position.x,e.pos.z-camera.position.z)>DIET.entFar; e.root.visible=!far; if(far) continue; } updateEnt(e,dt); }
    separate(); updateProjectiles(dt); updateHerd(dt); updateLostCattle(dt); updatePhases(dt); updateJourney(dt); updateRace(dt); updateLostKid(dt); updatePlaques(dt); updateNight(dt); updateInteract(dt);
    updateTrial(dt); FEAT.update(dt,real);
    if(G.endT>=0){ G.endT-=real; if(G.endT<0){ G.endT=-1; showWin(); } }
    if(bannerTimer>0){ bannerTimer-=real; if(bannerTimer<=0) ui.banner.classList.remove('on'); }
    updateSay(real); updateHUD();
  } else if(G.state==='title'){
    P.h.root.position.copy(P.pos); P.h.root.rotation.y=P.heading; applyPose(P.h,basePose(),real); updateFreeHorse(real);
  }
  if(G.state==='play'||G.state==='title'){ const cx=camera.position.x, cz=camera.position.z; const camNear=Math.hypot(CAMP.x-cx,CAMP.z-cz)<190; if(camNear){ for(const g of grazers) animHorse(g,real,0,true); updateDogs(real); } updateFlock(real); updateCows(real); updateSaigas(real); updateTarpans(real); }
  if(G.state==='title'){ for(let i=ents.length-1;i>=0;i--){ const e=ents[i]; if(e&&(e.kind==='npc'||e.kind==='kid'||e.kind==='elder'||e.kind==='scy')){ const far=Math.hypot(e.pos.x-camera.position.x,e.pos.z-camera.position.z)>DIET.entFar; e.root.visible=!far; if(!far) updateEnt(e,real); } } updateProjectiles(real); }
  WIND_T.value=G.clock; CLOUD_OFF.value.x+=WIND_DIR.x*real*0.024; CLOUD_OFF.value.y+=WIND_DIR.z*real*0.024; windMotes(real); updateTOD(real); updateMusic(real); FEAT.post(real);
  updateFires(real,G.clock); sparks.update(real); smoke.update(real);
  updateCamera(real);
  GRASS_UPDATE(camera.position.x,camera.position.z); WISPY_UPDATE(camera.position.x,camera.position.z); if(RIDGE) RIDGE.position.set(camera.position.x,0,camera.position.z);
  sky.position.copy(camera.position); sunSprite.position.copy(camera.position).addScaledVector(SUN_DIR,330);
  { const src=G.cine?G.cine.look:P.pos, d=_sd.copy(SUN_OFF).normalize(), r=_sr.set(0,1,0).cross(d).normalize(), u=_su.copy(d).cross(r), tx=84/sun.shadow.mapSize.x;
    const ra=Math.round((src.x*r.x+src.y*r.y+src.z*r.z)/tx)*tx, ua=Math.round((src.x*u.x+src.y*u.y+src.z*u.z)/tx)*tx, da=src.x*d.x+src.y*d.y+src.z*d.z;
    _ss.set(r.x*ra+u.x*ua+d.x*da, r.y*ra+u.y*ua+d.y*da, r.z*ra+u.z*ua+d.z*da); sun.position.copy(_ss).add(SUN_OFF); sun.target.position.copy(_ss); }
  qualityTick(real);
  if(!renderer.shadowMap.autoUpdate){ QUAL.shF=((QUAL.shF||0)+1)%(QUAL.shEvery||1); if(!QUAL.shF) renderer.shadowMap.needsUpdate=true; }
  if(!CTX_LOST&&!window.__NORENDER){ if(composer&&!DIET.weak) composer.render(); else renderer.render(scene,camera); }
}
/* ======================================================================
   FEATURES PACK: steppe flowers, live weather, combat effects, world sounds,
   living camp, legends & the blood oath, voices, melee duels, mounted archery
   ====================================================================== */
const FEAT={};
const _fr=s=>()=>{ s=(Math.imul(s,1664525)+1013904223)|0; return (s>>>0)/4294967296; };

/* ---------- 1. Flowers and herbs of the spring steppe ---------- */
(function flowers(){
  function flowerTex(kind){ return canvasTex(64,128,(c,w,h)=>{ c.clearRect(0,0,w,h);
    const stem=(x,top,col)=>{ c.strokeStyle=col||'#5d7a2e'; c.lineWidth=3; c.beginPath(); c.moveTo(x,h); c.quadraticCurveTo(x+4,(h+top)/2,x,top); c.stroke(); };
    const leaf=(x,y,dx)=>{ c.fillStyle='#6a8a34'; c.beginPath(); c.ellipse(x+dx*7,y,9,3,dx*0.6,0,TAU); c.fill(); };
    if(kind==='poppy'){ [[32,30],[18,52],[46,60]].forEach((q,i)=>{ stem(q[0],q[1]+6); leaf(q[0],q[1]+40,i%2?1:-1);
        c.fillStyle=i?'#d8261c':'#e8321e'; for(let k=0;k<4;k++){ c.beginPath(); c.ellipse(q[0]+Math.cos(k*1.57)*5,q[1]+Math.sin(k*1.57)*4,7,6,k,0,TAU); c.fill(); }
        c.fillStyle='#1a1410'; c.beginPath(); c.arc(q[0],q[1],2.6,0,TAU); c.fill(); }); }
    else if(kind==='tulip'){ [[30,40,'#f2c21a'],[44,58,'#e0462a'],[18,62,'#f2c21a']].forEach((q,i)=>{ stem(q[0],q[1]+8); c.fillStyle='#5f8a34'; c.beginPath(); c.ellipse(q[0]+(i%2?6:-6),q[1]+44,4,16,i%2?0.3:-0.3,0,TAU); c.fill();
        c.fillStyle=q[2]; c.beginPath(); c.moveTo(q[0]-7,q[1]-6); c.lineTo(q[0]-3,q[1]+2); c.lineTo(q[0],q[1]-8); c.lineTo(q[0]+3,q[1]+2); c.lineTo(q[0]+7,q[1]-6); c.quadraticCurveTo(q[0]+8,q[1]+12,q[0],q[1]+12); c.quadraticCurveTo(q[0]-8,q[1]+12,q[0]-7,q[1]-6); c.fill(); }); }
    else if(kind==='sage'){ [[22,22],[36,14],[48,34]].forEach(q=>{ stem(q[0],q[1],'#5a7034'); for(let y=q[1];y<q[1]+46;y+=5){ c.fillStyle=y%10?'#7a5cc8':'#9a7ae0'; c.beginPath(); c.arc(q[0]+(y%10?-3:3),y,3,0,TAU); c.fill(); } }); }
    else { for(let i=0;i<6;i++){ const x=10+i*9+(i%2)*3, y=40+(i*17)%40; stem(x,y,'#6a8a3a'); c.fillStyle='#f6f2e4'; for(let k=0;k<8;k++){ c.beginPath(); c.ellipse(x+Math.cos(k*0.785)*4,y+Math.sin(k*0.785)*3,3,1.6,k*0.785,0,TAU); c.fill(); } c.fillStyle='#f0c020'; c.beginPath(); c.arc(x,y,2.2,0,TAU); c.fill(); } }
  }); }
  function crossGeo(wd,ht){ const g=new T3.BufferGeometry(), pos=[], uv=[], nr=[], idx=[]; for(let k=0;k<2;k++){ const a=k*Math.PI/2, cx=Math.cos(a)*wd/2, cz=Math.sin(a)*wd/2, b=k*4;
      pos.push(-cx,0,-cz, cx,0,cz, cx,ht,cz, -cx,ht,-cz); uv.push(0,0,1,0,1,1,0,1); for(let j=0;j<4;j++) nr.push(0,1,0); idx.push(b,b+1,b+2,b,b+2,b+3); }
    g.setAttribute('position',new T3.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T3.Float32BufferAttribute(uv,2)); g.setAttribute('normal',new T3.Float32BufferAttribute(nr,3)); g.setIndex(idx); return g; }
  const KINDS=[['poppy',0.55,1.1],['tulip',0.5,1.0],['sage',0.5,1.05],['daisy',0.6,0.8]];
  const CELL=16, GR=5, SL=(GR*2+1)*(GR*2+1), PER=isTouch?22:40;
  const meshes=KINDS.map(k=>{ const m=new T3.MeshStandardMaterial({map:flowerTex(k[0]),alphaTest:0.5,side:T3.DoubleSide,roughness:0.9}); windify(m,k[2]);
    const im=new T3.InstancedMesh(crossGeo(k[1],k[2]),m,SL*PER); im.frustumCulled=false; im.receiveShadow=true; scene.add(im); return im; });
  const zero=new T3.Matrix4().makeScale(0,0,0), d=new T3.Object3D();
  const patch=(x,z)=>{ const n=Math.sin(x*0.043+Math.cos(z*0.031)*2.1)*Math.cos(z*0.037-x*0.011)+0.35*Math.sin(x*0.13+z*0.11); return n; };
  const kindAt=(x,z)=>{ const k=Math.sin(x*0.011+0.7)+Math.cos(z*0.013-0.4); return k>0.9?0:k>0.1?3:k>-0.7?1:2; };
  const slotCell=new Array(SL).fill(null), cellSlot=new Map(); let last=null;
  function fill(slot,cx,cz){ const r=_fr((cx*92821)^(cz*68917)^7); const base=slot*PER;
    const cen=[0,1,2,3].map(()=>[(cx+r())*CELL,(cz+r())*CELL]);
    for(let k=0;k<PER;k++){ const c0=cen[k%4], an=r()*TAU, rr=Math.sqrt(r())*(k%8===7?7:2.6), x=c0[0]+Math.cos(an)*rr, z=c0[1]+Math.sin(an)*rr, i=base+k, ra=r(), rb=r();
      const pv=patch(c0[0],c0[1]), shrine=Math.hypot(x-SHRINE.x,z-SHRINE.z)<26, ok=grassFree(x,z)||(Math.hypot(x-CAMP.x,z-CAMP.z)>40&&Math.hypot(x-CAMP.x,z-CAMP.z)<62);
      const kind=shrine?0:kindAt(c0[0],c0[1]);
      for(let q=0;q<4;q++) meshes[q].setMatrixAt(i,zero);
      if(!ok||(pv<0.45&&!shrine)||Math.abs(z-riverZ(x))<12) continue;
      d.position.set(x,groundH(x,z)-0.03,z); d.rotation.set(0,ra*TAU,0); const s=0.75+rb*0.6; d.scale.set(s,s*(0.85+ra*0.3),s); d.updateMatrix(); meshes[kind].setMatrixAt(i,d.matrix); } }
  FEAT.flowers=function(px,pz){ const cx=Math.floor(px/CELL), cz=Math.floor(pz/CELL), key=cx+','+cz; if(key===last) return; last=key;
    const need=new Set(); for(let a=-GR;a<=GR;a++) for(let b=-GR;b<=GR;b++) need.add((cx+a)+','+(cz+b));
    const free=[]; for(let i=0;i<SL;i++){ const c=slotCell[i]; if(c===null||!need.has(c)){ if(c!==null) cellSlot.delete(c); slotCell[i]=null; free.push(i); } }
    let ch=false; for(const c of need){ if(cellSlot.has(c)) continue; const i=free.pop(); const q=c.split(','); fill(i,+q[0],+q[1]); slotCell[i]=c; cellSlot.set(c,i); ch=true; }
    if(ch) meshes.forEach(m=>m.instanceMatrix.needsUpdate=true); };
  FEAT.flowers(CAMP.x,CAMP.z);
})();

/* ---------- 2. Live weather: storm with rain and lightning, dust devils, mist in the gullies ---------- */
const WX={storm:0,target:0,flash:0,boltT:0,nextBolt:6,stormDone:false,stormT:0,devils:[],rainG:null};
(function weather(){
  // storm cloud cap: a dark dome under the sky
  const cap=new T3.Mesh(new T3.SphereGeometry(360,24,12,0,TAU,0,Math.PI*0.5),new T3.MeshBasicMaterial({color:'#4a4e58',transparent:true,opacity:0,side:T3.BackSide,fog:false,depthWrite:false}));
  cap.renderOrder=-8; scene.add(cap); WX.cap=cap;
  // rain: streaks recycled around the camera in a vertex shader
  const N=isTouch?1400:2800, pos=new Float32Array(N*2*3), ph=new Float32Array(N*2);
  for(let i=0;i<N;i++){ const x=rand(-40,40), z=rand(-40,40), p=rand(0,30); for(let j=0;j<2;j++){ pos[(i*2+j)*3]=x; pos[(i*2+j)*3+1]=j; pos[(i*2+j)*3+2]=z; ph[i*2+j]=p; } }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.BufferAttribute(pos,3)); g.setAttribute('ph',new T3.BufferAttribute(ph,1));
  const m=new T3.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:0},uCam:{value:new V()},uA:{value:0},uWind:{value:new V(2,0,1)}},
    vertexShader:`attribute float ph; uniform float uT; uniform vec3 uCam; uniform vec3 uWind; varying float vA;
      void main(){ vec3 p=position; float y=mod(ph-uT*26.0,30.0); vec3 w=vec3(mod(p.x-uCam.x+40.0,80.0)-40.0+uCam.x, uCam.y-8.0+y, mod(p.z-uCam.z+40.0,80.0)-40.0+uCam.z);
        w+=uWind*(p.y*0.04); w.y+=p.y*0.9; vA=1.0-p.y*0.6; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0); }`,
    fragmentShader:`uniform float uA; varying float vA; void main(){ gl_FragColor=vec4(0.78,0.82,0.88,uA*vA); }`});
  const rain=new T3.LineSegments(g,m); rain.frustumCulled=false; rain.renderOrder=3; scene.add(rain); WX.rain=rain;
  // lightning bolt
  const bm=new T3.MeshBasicMaterial({color:new T3.Color(3,3,3.4),transparent:true,opacity:0,fog:false,depthWrite:false});
  WX.bolt=new T3.Mesh(new T3.BufferGeometry(),bm); WX.bolt.frustumCulled=false; scene.add(WX.bolt);
  // mist in the gullies
  const tex=radialTex([[0,'rgba(255,255,255,.55)'],[0.5,'rgba(255,255,255,.2)'],[1,'rgba(255,255,255,0)']]); WX.gully=[];
  for(let i=0;i<22;i++){ const t=i/21, x=lerp(RAV_A.x,RAV_B.x,t)+rand(-4,4), z=lerp(RAV_A.z,RAV_B.z,t)+rand(-4,4); const sp=new T3.Sprite(new T3.SpriteMaterial({map:tex,transparent:true,depthWrite:false,opacity:0})); const s=rand(12,20); sp.scale.set(s,s*0.32,1); sp.position.set(x,groundH(x,z)+rand(0.6,1.6),z); sp.userData={x,ph:rand(0,6)}; scene.add(sp); WX.gully.push(sp); }
  // dust devils
  for(let i=0;i<2;i++) WX.devils.push({x:0,z:0,a:rand(0,TAU),life:0,t:0});
})();
function makeBolt(x,z){ const pts=[]; let px=x, py=150, pz=z; const pos=[]; while(py>groundH(x,z)){ const nx=px+rand(-7,7), ny=py-rand(8,16), nz=pz+rand(-7,7);
    const tx=camera.position.x-x, tz=camera.position.z-z, tl=Math.hypot(tx,tz)||1, wx=tz/tl*1.3, wz=-tx/tl*1.3;
    pos.push(px-wx,py,pz-wz, px+wx,py,pz+wz, nx+wx,ny,nz+wz, px-wx,py,pz-wz, nx+wx,ny,nz+wz, nx-wx,ny,nz-wz); px=nx; py=ny; pz=nz; }
  WX.bolt.geometry.dispose(); const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(pos,3)); WX.bolt.geometry=g; }
function thunder(delay,big){ if(!AC||muted) return; const t=AC.currentTime+delay; const s=AC.createBufferSource(); s.buffer=noiseBuf; const f=AC.createBiquadFilter(); f.type='lowpass'; f.frequency.setValueAtTime(big?260:160,t); f.frequency.exponentialRampToValueAtTime(50,t+3);
  const gg=AC.createGain(); gg.gain.setValueAtTime(0.0001,t); gg.gain.exponentialRampToValueAtTime(big?0.9:0.5,t+0.06); gg.gain.exponentialRampToValueAtTime(0.0001,t+3.4); s.connect(f); f.connect(gg); gg.connect(master); s.start(t,Math.random()); s.stop(t+3.6); }
let rainSnd=null;
function rainSound(level){ if(!AC) return; if(!rainSnd){ const s=AC.createBufferSource(); s.buffer=noiseBuf; s.loop=true; const f=AC.createBiquadFilter(); f.type='highpass'; f.frequency.value=1400; const g2=AC.createGain(); g2.gain.value=0; s.connect(f); f.connect(g2); g2.connect(master); s.start(); rainSnd=g2; } rainSnd.gain.value=muted?0:level*0.16; }
function stormWanted(real){ if(G.night||G.state!=='play') return 0;
  if(G.phase==='scout'&&J.ford&&!WX.stormDone){ WX.stormT+=real; if(WX.stormT>95) WX.stormDone=true; return 1; }
  return 0; }
FEAT.weather=function(real){
  WX.target=stormWanted(real); WX.storm+=clamp(WX.target-WX.storm,-real/14,real/12); const s=WX.storm; STORM_U.value=s;
  const cam=camera.position;
  WX.cap.position.set(cam.x,0,cam.z); WX.cap.material.opacity=s*0.82; WX.cap.visible=s>0.01;
  if(s>0.01){ FOG.lerp(_c1.set('#6e7078'),s*0.75); scene.fog.color.copy(FOG); scene.background.copy(FOG); scene.fog.far=lerp(scene.fog.far,140,s*0.8); scene.fog.near=lerp(scene.fog.near,25,s*0.8);
    sun.intensity*=1-0.78*s; sunSprite.material.opacity*=1-s; hemi.intensity*=1-0.25*s; hemi.color.lerp(_c1.set('#9aa0ae'),s*0.6);
    if(FIN){ FIN.uniforms.uSat.value*=1-0.3*s; FIN.uniforms.uExp.value*=1-0.06*s; }
    for(const cl of CLOUDS){ cl.material.color.lerp(_c1.set('#3e424c'),s*0.9); cl.material.opacity=Math.max(cl.material.opacity,0.85*s); } }
  WX.rain.visible=s>0.15; WX.rain.material.uniforms.uA.value=clamp((s-0.15)/0.5,0,1)*0.42; WX.rain.material.uniforms.uT.value=G.clock; WX.rain.material.uniforms.uCam.value.copy(cam); WX.rain.material.uniforms.uWind.value.set(WIND_DIR.x*3,0,WIND_DIR.z*3);
  rainSound(clamp((s-0.2)/0.5,0,1)); if(wind&&wind.g) wind.g.gain.value*=1+s*1.6;
  // lightning
  if(s>0.6){ WX.nextBolt-=real; if(WX.nextBolt<=0){ WX.nextBolt=rand(4,10); const a=CAM.yaw+Math.PI+rand(-0.9,0.9), dd=rand(90,200); const bx=cam.x+Math.sin(a)*dd, bz=cam.z+Math.cos(a)*dd;
      WX.bolt.position.set(0,0,0); makeBolt(bx,bz); WX.flash=1; thunder(dd/340*2.2+0.25,dd<130); if(P.mounted&&dd<150){ addFear(10); if(Math.random()<0.4) sfx.neigh(); } } }
  if(WX.flash>0){ WX.flash=Math.max(0,WX.flash-real*4.5); const f=WX.flash*(0.6+0.4*Math.sin(G.clock*60)); hemi.intensity+=f*3.2*LUX; if(FIN) FIN.uniforms.uExp.value+=f*0.5; WX.bolt.material.opacity=WX.flash>0.55?1:0; WX.cap.material.color.set('#4a4e58').lerp(_c1.set('#b8c0d8'),f*0.7); }
  else WX.bolt.material.opacity=0;
  // gully mist: mornings, dusk and night
  const S=todSample(TOD.cur), ml=clamp((S.mist||0)*0.6+S.night*0.5+(TOD.cur>0.7?0.35:0),0,0.6);
  for(const sp of WX.gully){ const vis=ml>0.02&&Math.hypot(sp.position.x-cam.x,sp.position.z-cam.z)<170; sp.visible=vis; if(vis){ sp.material.opacity=ml*(0.55+0.45*Math.sin(G.clock*0.25+sp.userData.ph)); sp.material.color.copy(S.hor).lerp(_c1.set('#ffffff'),0.4); sp.position.x=sp.userData.x+Math.sin(G.clock*0.04+sp.userData.ph)*4; } }
  // dust devils around noon on the open steppe
  const noon=TOD.cur>0.25&&TOD.cur<0.62&&s<0.1&&G.state==='play'&&!G.night;
  for(const dv of WX.devils){ if(dv.life<=0){ if(noon&&Math.random()<real*0.05){ const a=rand(0,TAU), r=rand(45,110); dv.x=cam.x+Math.sin(a)*r; dv.z=cam.z+Math.cos(a)*r; if(Math.hypot(dv.x-CAMP.x,dv.z-CAMP.z)<70||Math.abs(dv.z-riverZ(dv.x))<14){ continue; } dv.life=rand(12,22); dv.t=0; dv.a=rand(0,TAU); } continue; }
    dv.life-=real; dv.t+=real; dv.a+=real*0.15; dv.x+=Math.sin(dv.a)*real*3+WIND_DIR.x*real*2; dv.z+=Math.cos(dv.a)*real*3+WIND_DIR.z*real*2;
    const k=Math.min(1,dv.t/2,dv.life/3); if(Math.random()<real*30*k){ const h=rand(0,7), r=0.4+h*0.32, an=rand(0,TAU), y=groundH(dv.x,dv.z); smoke.emit(dv.x+Math.sin(an)*r,y+h,dv.z+Math.cos(an)*r,Math.cos(an)*6,rand(1.5,3),-Math.sin(an)*6,rand(0.8,1.4),0.82,0.7,0.52,-0.3); } }
};

/* ---------- 3. Combat effects: arrow trails, swing arcs, falling riders, tall smoke over burning wagons ---------- */
const bigSmoke=PSys(isTouch?160:260,16,false,0.5);
const SMOKECOL=[];
FEAT.smokeColumn=function(x,z){ SMOKECOL.push({x,z,t:0}); };
const trailP=PSys(isTouch?400:900,0.18,true);
FEAT.arrowTrail=function(p){ const gp=p.g.position; if(p.owner==='enemy') trailP.emit(gp.x,gp.y,gp.z,0,0,0,0.22,0.55,0.5,0.45,0); else if(p.owner==='player'&&!p.mini) trailP.emit(gp.x,gp.y,gp.z,0,0,0,0.3,1,0.85,0.5,0); };
FEAT.arrowGround=function(gp){ for(let i=0;i<5;i++) smoke.emit(gp.x,gp.y,gp.z,rand(-0.8,0.8),rand(0.4,1.2),rand(-0.8,0.8),rand(0.5,0.9),0.78,0.66,0.5,0); };
const ARC_GEO=new T3.RingGeometry(0.55,1.75,18,1,0,2.3).rotateX(-Math.PI/2);
const arcs=[];
FEAT.swingArc=function(heavy){ const m=new T3.Mesh(ARC_GEO,new T3.MeshBasicMaterial({color:heavy?'#ffb050':'#fff2d8',transparent:true,opacity:heavy?0.75:0.5,side:T3.DoubleSide,blending:T3.AdditiveBlending,depthWrite:false,fog:false}));
  m.position.set(P.pos.x,P.pos.y+(P.mounted?2.3:1.25),P.pos.z); m.rotation.order='YXZ'; m.rotation.y=P.heading-2.72; m.rotation.x=(P.strikeSide||-1)*0.22; if(heavy) m.scale.setScalar(1.35); scene.add(m); arcs.push({m,t:0}); };
FEAT.deadRider=function(e,dt){
  if(!e.fall){ e.fall={vy:3.2,vx:rand(-2,2)+Math.sin(e.facing)*e.speed*0.35,vz:rand(-2,2)+Math.cos(e.facing)*e.speed*0.35,lie:false,run:Math.random()<0.65,hs:Math.max(7,e.speed||8)};
    const r=e.h.root; r.updateMatrixWorld(true); const wp=new V(); r.getWorldPosition(wp); scene.attach(r); r.position.copy(wp); r.rotation.order='YXZ'; r.rotation.set(0,e.facing,0); r.scale.setScalar(r.scale.x||1);
    e.h.riding=false; e.h.legL.rotation.z=0; e.h.legR.rotation.z=0;
    if(e.ring) e.ring.visible=false; shout(110,'a',0.35,0.09); }
  const F=e.fall, r=e.h.root, gy=groundH(r.position.x,r.position.z);
  if(!F.lie){ F.vy-=14*dt; r.position.x+=F.vx*dt; r.position.y+=F.vy*dt; r.position.z+=F.vz*dt; r.rotation.x=Math.max(-1.45,r.rotation.x-dt*3.2);
    if(r.position.y<=gy){ r.position.y=gy; F.lie=true; smoke.emit(r.position.x,gy+0.3,r.position.z,0,1,0,1.2,0.75,0.62,0.45,0); for(let i=0;i<6;i++) smoke.emit(r.position.x+rand(-0.6,0.6),gy+0.2,r.position.z+rand(-0.6,0.6),rand(-1,1),rand(0.5,1.5),rand(-1,1),rand(0.6,1.1),0.78,0.66,0.5,0); noise(0.18,200,90,1,0.2); } }
  else { r.rotation.x=-1.45; if(e.deadT>5) r.position.y=gy-(e.deadT-5)*0.5; }
  const p=basePose(); p.aLx=-2.2; p.aRx=-2.6; p.lL=-0.3; p.lR=0.2; applyPose(e.h,p,dt); setFlash(e.h,e.flash,false);
  // the horse: bolts away riderless, or goes down
  if(F.run){ F.hs=Math.max(0,F.hs-dt*0.6); e.pos.x+=Math.sin(e.facing)*F.hs*dt; e.pos.z+=Math.cos(e.facing)*F.hs*dt; e.facing+=Math.sin(e.deadT*0.7)*dt*0.4; e.pos.y=groundH(e.pos.x,e.pos.z);
    e.H.root.position.copy(e.pos); e.H.root.rotation.y=e.facing; animHorse(e.H,dt,F.hs,false); }
  else { if(!horseDie(e.H,true)) e.H.rig.rotation.z=lerp(e.H.rig.rotation.z,1.4,Math.min(1,dt*4)); animHorse(e.H,dt,0,false); e.H.root.position.set(e.pos.x,groundH(e.pos.x,e.pos.z)-Math.max(0,e.deadT-5)*0.5,e.pos.z); }
  if(e.deadT>8){ scene.remove(e.h.root); removeEnt(e); }
};
FEAT.fxUpdate=function(dt){
  trailP.update(dt); bigSmoke.update(dt);
  for(let i=arcs.length-1;i>=0;i--){ const a=arcs[i]; a.t+=dt; a.m.material.opacity*=Math.exp(-dt*12); a.m.rotation.y+=dt*(P.strikeSide||-1)*-5; a.m.position.set(P.pos.x,P.pos.y+(P.mounted?2.3:1.25),P.pos.z); if(a.t>0.25){ scene.remove(a.m); a.m.material.dispose(); arcs.splice(i,1); } }
  for(const c of SMOKECOL){ c.t+=dt; if(Math.hypot(c.x-camera.position.x,c.z-camera.position.z)>330) continue; const k=c.t<120?1:Math.max(0,1-(c.t-120)/60); if(Math.random()<dt*7*k){ const y=groundH(c.x,c.z)+2; bigSmoke.emit(c.x+rand(-1.5,1.5),y,c.z+rand(-1.5,1.5),WIND_DIR.x*rand(1,2.5)+rand(-0.5,0.5),rand(4,6.5),WIND_DIR.z*rand(1,2.5)+rand(-0.5,0.5),rand(9,13),0.2,0.18,0.17,-0.12); } }
};

/* ---------- 4. Voices: Ukrainian speech synthesis when the system has it, otherwise murmured syllables; battle shouts ---------- */
const VOICE={mode:'auto',uk:null,ready:false};
try{ const m=localStorage.getItem('volya_voice'); if(m) VOICE.mode=m; }catch(err){}
function pickVoice(){ try{ const vs=speechSynthesis.getVoices(); VOICE.uk=vs.find(v=>/^uk/i.test(v.lang))||null; VOICE.ready=true; }catch(err){} }
try{ if(window.speechSynthesis){ pickVoice(); speechSynthesis.onvoiceschanged=pickVoice; } }catch(err){}
const FEMALE=/Аміт|савромат|вождин|віщун|мати|жінк|дружин|пастушк|бабус|дівчин|ткал|доярк|сестр|Табіті|Апі/i, KIDS=/малий|скіла|хлоп|пастушок|дит/i;
function speakerKind(who){ if(!who) return 'm'; if(KIDS.test(who)) return 'k'; if(FEMALE.test(who)) return 'f'; if(/старійшин|спаргап|старий|ойор|коваль|співець/i.test(who)) return 'o'; return 'm'; }
const VOWF={a:[800,1250],o:[500,850],u:[350,700],e:[480,1850],i:[300,2200],y:[420,1500]};
function formant(base,vowel,dur,vol,t0,pan){ if(!AC||muted) return; const t=AC.currentTime+(t0||0), f=VOWF[vowel]||VOWF.a; const o=AC.createOscillator(); o.type='sawtooth'; o.frequency.setValueAtTime(base*1.08,t); o.frequency.linearRampToValueAtTime(base*0.92,t+dur);
  const g=AC.createGain(); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+0.02); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  let out=g; if(pan&&AC.createStereoPanner){ const pn=AC.createStereoPanner(); pn.pan.value=pan; g.connect(pn); out=pn; }
  f.forEach((fr,j)=>{ const bp=AC.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=fr; bp.Q.value=j?9:6; o.connect(bp); bp.connect(g); }); out.connect(master); o.start(t); o.stop(t+dur+0.05); }
// battle cries removed: only the main cast speaks, through speech synthesis
function shout(){ }
FEAT.shout=shout;
function babble(who,text){ const k=speakerKind(who), base={m:118,o:96,f:215,k:300}[k], n=Math.min(16,Math.max(3,Math.round(text.length/7))), vs='aoeyiu';
  for(let i=0;i<n;i++){ const ch=text.charCodeAt((i*7)%text.length)||97; formant(base*(1+((ch%7)-3)*0.03),vs[ch%6],0.09+((ch>>2)%3)*0.03,0.035,i*0.13); } }
const MAIN_CAST=/^(Аргіс|Спаргапіс|Табіт|Борт|Аршак|Токсаріс|Мисливець)$/;
const ARGIS_MAIN=new Set(["Зроблю. Ведіть рід на північ.", "Ось вони. Стали на привал біля старого шляху. Обоз у колі возів.", "Попереду стіна щитів. Щити дивляться на північ, отже бити треба збоку.", "Ця криниця поїла й наших коней. Тепер вона не дасть води нікому.", "Обоз горить. Тепер вони кинуться за мною. Веду їх у балку, до лісу.", "Вони тікають. Хай розкажуть своєму цареві про степ.", "Одним ворогом менше.", "Іди. Тут тобі нічого не знайти, крім смерті.", "Іди до свого царя. Скажи йому: степ бачить кожен ваш крок.", "Ось і курган предків. Звідти буде видно весь степ.", "Без коней перс не воїн. Чекайте тут. Піду пішки, так тихіше.", "Тихо, коники, тихо... За мною.", "Собаки! Тихіше, пішки й повільно.", "Верхи мене почують. Далі пішки.", "Женемо їх до роду. На світанку будемо вдома.", "Фуражири! Без них перси залишаться без сіна й зерна.", "Звідусіль дим. Наші палять пасовища, щоб чужинцю не лишилось трави."]);
FEAT.voice=function(who,text,dur){ if(VOICE.mode==='off'||!MAIN_CAST.test(String(who||'').trim())) return; if(String(who).trim()==='Аргіс'&&!ARGIS_MAIN.has(text)) return;
  try{ if(window.speechSynthesis) speechSynthesis.cancel(); }catch(err){}
  if(VOICE.mode!=='babble'&&VOICE.uk&&window.speechSynthesis){ try{ const u=new SpeechSynthesisUtterance(text.replace(/[«»]/g,'')); u.voice=VOICE.uk; u.lang=VOICE.uk.lang; const k=speakerKind(who);
      u.pitch={m:0.72,o:0.55,f:1.15,k:1.6}[k]; u.rate=clamp(text.length/Math.max(1.5,(dur||3)-0.3)/15,0.9,1.35); u.volume=muted?0:0.9; speechSynthesis.speak(u); return; }catch(err){} }
  };
FEAT.voiceStop=function(){ try{ if(window.speechSynthesis) speechSynthesis.cancel(); }catch(err){} };
(function voiceButton(){ const box=document.querySelector('#pause .actions'); if(!box) return; const b=document.createElement('button'); b.className='btn ghost'; b.type='button';
  if(VOICE.mode==='babble') VOICE.mode='auto';
  const lab=()=>{ b.textContent='Голоси: '+(VOICE.mode==='off'?'вимкнено':VOICE.uk?'головні герої':'нема українського голосу в системі'); };
  b.addEventListener('click',()=>{ VOICE.mode=VOICE.mode==='off'?'auto':'off'; try{ localStorage.setItem('volya_voice',VOICE.mode); }catch(err){} lab(); if(VOICE.mode!=='off') FEAT.voice('Аргіс','Степ слухає.',2); });
  lab(); setInterval(lab,3000); box.insertBefore(b,box.lastElementChild); })();

/* ---------- 5. Sounds of the world ---------- */
const AMB={t:0,next:{}};
function panTo(x,z){ const a=Math.atan2(x-camera.position.x,z-camera.position.z); const rel=angDiff(CAM.yaw+Math.PI,a); return clamp(-Math.sin(rel),-0.9,0.9); }
function pTone(type,f0,f1,dur,vol,delay,pan){ if(!AC||muted) return; const t=AC.currentTime+(delay||0); const o=AC.createOscillator(), g=AC.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+0.01); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g); if(pan&&AC.createStereoPanner){ const pn=AC.createStereoPanner(); pn.pan.value=pan; g.connect(pn); pn.connect(master); } else g.connect(master); o.start(t); o.stop(t+dur+0.05); }
const SND={
  lark:(v,pn)=>{ const n=6+((Math.random()*8)|0); for(let i=0;i<n;i++){ const f=rand(3200,5200); pTone('sine',f,f*rand(0.8,1.25),0.06,0.025*v,i*rand(0.07,0.11),pn); } },
  hawk:(v,pn)=>{ pTone('sine',2100,1500,0.7,0.03*v,0,pn); pTone('sine',2300,1600,0.5,0.015*v,0.05,pn); },
  cricket:(v,pn)=>{ for(let i=0;i<4;i++) pTone('square',4300,4250,0.035,0.012*v,i*0.06,pn); },
  hopper:(v,pn)=>{ for(let i=0;i<10;i++) pTone('sawtooth',6200,6000,0.02,0.006*v,i*0.03,pn); },
  wolf:(v,pn)=>{ pTone('sine',380,620,1.2,0.04*v,0,pn); pTone('sine',620,430,1.6,0.04*v,1.15,pn); pTone('triangle',760,520,1.5,0.012*v,1.2,pn); },
  owl:(v,pn)=>{ pTone('sine',420,380,0.35,0.04*v,0,pn); pTone('sine',420,370,0.6,0.04*v,0.55,pn); },
  sheep:(v,pn)=>{ formant(rand(320,420),'e',0.55,0.03*v,0,pn); },
  cow:(v,pn)=>{ formant(rand(105,125),'u',1.1,0.05*v,0,pn); },
  dog:(v,pn)=>{ for(let i=0;i<2;i++){ formant(rand(380,460),'a',0.11,0.04*v,i*0.22,pn); } },
  laugh:()=>{},
  kids:()=>{},
  drum:(v,pn)=>{ [0,0.42,0.63,1.05,1.47,1.68].forEach((d,i)=>{ pTone('sine',i%3?95:72,48,0.28,0.12*v,d,pn); }); },
  chop:(v,pn)=>{ pTone('square',230,90,0.07,0.05*v,0,pn); noise(0.05,1400,700,1,0.05*v); },
  milk:(v,pn)=>{ for(let i=0;i<3;i++) noise(0.06,3000,1800,3,0.02*v); }
};
function ambient(name,x,z,maxD,vol,extra){ const d=Math.hypot(x-camera.position.x,z-camera.position.z); if(d>maxD) return; const v=vol*(1-d/maxD); SND[name](v,panTo(x,z),extra); }
FEAT.sound=function(real){ if(!AC||muted||G.state!=='play') return; AMB.t+=real; const S=todSample(TOD.cur), day=1-S.night, dusk=TOD.cur>0.66?1:0, storm=WX.storm;
  const cam=camera.position, dCamp=Math.hypot(cam.x-CAMP.x,cam.z-CAMP.z);
  const roll=(id,rate)=>{ AMB.next[id]=(AMB.next[id]||rand(0,3))-real; if(AMB.next[id]<=0){ AMB.next[id]=rate*rand(0.6,1.5); return true; } return false; };
  if(dCamp<140){ // camp life
    if(roll('sheep',7)) ambient('sheep',CAMP.x-24+rand(-8,8),CAMP.z+74,120,1);
    if(roll('cow',13)&&G.pen) ambient('cow',G.pen.x,G.pen.z,110,1);
    if(roll('dog',17)) ambient('dog',CAMP.x+rand(-30,30),CAMP.z+rand(-30,30),90,1);
    if(roll('neigh',21)) { const d=Math.hypot(cam.x-CAMP.x-10,cam.z-CAMP.z-70); if(d<120) sfx.neigh(); }
    if(roll('laugh',9)) ambient('laugh',CAMP.x+rand(-25,25),CAMP.z+rand(-25,25),70,1,Math.random()<0.5?'f':'m');
    if(roll('kids',8)&&G.kidsTag) ambient('kids',G.kidsTag.c.x,G.kidsTag.c.z,60,1);
    if(roll('drum',6)&&G.drummer&&!G.drummer.dead) ambient('drum',G.drummer.pos.x,G.drummer.pos.z,55,1);
  }
  if(dCamp>60&&storm<0.4){ // open steppe
    if(day>0.5&&roll('lark',5)) ambient('lark',cam.x+rand(-30,30),cam.z+rand(-30,30),60,1);
    if(day>0.5&&roll('hawk',24)) ambient('hawk',cam.x+rand(-60,60),cam.z+rand(-60,60),100,1);
    if(day>0.5&&TOD.cur>0.3&&TOD.cur<0.7&&roll('hopper',2.5)) ambient('hopper',cam.x+rand(-12,12),cam.z+rand(-12,12),30,1);
  }
  if((S.night>0.2||dusk)&&roll('cricket',0.9)) ambient('cricket',cam.x+rand(-14,14),cam.z+rand(-14,14),28,1);
  if(S.night>0.5&&roll('wolf',38)) ambient('wolf',cam.x+rand(-200,200),cam.z+rand(-200,200),320,1.6);
  if(S.night>0.5&&roll('owl',29)) ambient('owl',cam.x+rand(-60,60),cam.z+rand(-60,60),110,1);
};

/* ---------- 6. Living camp: a morning meal, then work; kids at tag, a drummer and a dancer by the fire ---------- */
const CC=(dx,dz)=>({x:CAMP.x+dx,z:CAMP.z+dz});
G.campT=0;
const FJOBS={};
function sitPose(p){ p.lL=-1.45; p.lR=-1.35; p.by=-0.52; p.ux=0.18; }
function kneelPose(p){ p.lL=-1.5; p.lR=-0.2; p.by=-0.42; p.ux=0.4; }
FJOBS.eat=(e,p,dt,ck)=>{ sitPose(p); const c=(ck*0.5)%1; p.aRx=c<0.3?-2.2:-0.7; p.aLx=-0.9; p.uy=Math.sin(ck*0.4)*0.25; e.facing=turnTo(e.facing,e.jobFace,3*dt); };
FJOBS.milk=(e,p,dt,ck)=>{ kneelPose(p); p.ux=0.55; p.aLx=-1.1+Math.sin(ck*7)*0.25; p.aRx=-1.1-Math.sin(ck*7)*0.25; e.facing=turnTo(e.facing,e.jobFace,3*dt);
  if(Math.sin(ck*7)>0.97&&!e.hit){ e.hit=true; if(Math.random()<0.4) ambient('milk',e.pos.x,e.pos.z,18,1); } if(Math.sin(ck*7)<0.5) e.hit=false; };
FJOBS.chop=(e,p,dt,ck)=>{ const c=(ck*0.7)%1; p.aRx=c<0.7?lerp(-0.4,-3.0,c/0.7):lerp(-3.0,-0.3,clamp((c-0.7)/0.08,0,1)); p.aLx=p.aRx; p.ux=c<0.7?-0.15:0.45; e.facing=turnTo(e.facing,e.jobFace,3*dt);
  if(c>=0.78&&!e.hit){ e.hit=true; const lx=e.pos.x+Math.sin(e.facing)*0.9, lz=e.pos.z+Math.cos(e.facing)*0.9; for(let i=0;i<5;i++) sparks.emit(lx,groundH(lx,lz)+0.5,lz,rand(-2,2),rand(1,3),rand(-2,2),rand(0.3,0.5),0.75,0.55,0.3,12); ambient('chop',lx,lz,40,1); }
  if(c<0.7) e.hit=false; };
FJOBS.scrape=(e,p,dt,ck)=>{ kneelPose(p); const s=Math.sin(ck*2.4); p.aRx=-1.3+s*0.35; p.aLx=-1.3+s*0.35; p.ux=0.5+s*0.1; e.facing=turnTo(e.facing,e.jobFace,3*dt); };
FJOBS.drum=(e,p,dt,ck)=>{ sitPose(p); const c=(G.clock*1.43)%1; p.aRx=c<0.12?-1.6:-1.0; p.aLx=-1.5+Math.sin(G.clock*9)*0.1; p.uy=Math.sin(G.clock*0.7)*0.2; e.facing=turnTo(e.facing,e.jobFace,3*dt); };
FJOBS.dance=(e,p,dt,ck)=>{ e.ang=(e.ang||0)+dt*0.55; const r=3.6; e.pos.x=CAMP.x+Math.sin(e.ang)*r; e.pos.z=CAMP.z+Math.cos(e.ang)*r; e.facing=e.ang+Math.PI/2;
  e.phase+=dt*4.5; walkInto(p,e.phase,1.1); const hop=Math.abs(Math.sin(G.clock*4.48)); p.by=hop*0.12; p.aLx=-2.6+Math.sin(G.clock*2.24)*0.4; p.aRx=-2.6-Math.sin(G.clock*2.24)*0.4; p.aLz=0.5; p.aRz=-0.5; };
FJOBS.tag=(e,p,dt,ck)=>{ const T=G.kidsTag; if(!T) return; const it=T.kids[T.it];
  let tx,tz; if(e===it){ let best=null,bd=1e9; for(const k of T.kids){ if(k===e) continue; const d=Math.hypot(k.pos.x-e.pos.x,k.pos.z-e.pos.z); if(d<bd){bd=d;best=k;} }
      tx=best.pos.x; tz=best.pos.z; if(bd<0.8&&T.cool<=0){ T.it=T.kids.indexOf(best); T.cool=1.2; ambient('kids',e.pos.x,e.pos.z,40,1); } }
  else { const ax=e.pos.x-it.pos.x, az=e.pos.z-it.pos.z, al=Math.hypot(ax,az)||1; tx=e.pos.x+ax/al*3+Math.sin(G.clock*0.7+e.phase)*2; tz=e.pos.z+az/al*3+Math.cos(G.clock*0.6+e.phase)*2; }
  const cx=tx-T.c.x, cz=tz-T.c.z, cl=Math.hypot(cx,cz); if(cl>6.5){ tx=T.c.x+cx/cl*6.5; tz=T.c.z+cz/cl*6.5; }
  const fx=tx-e.pos.x, fz=tz-e.pos.z, fl=Math.hypot(fx,fz); if(fl<0.3) return null;
  e.facing=turnTo(e.facing,Math.atan2(fx,fz),7*dt); const sp=(e===it?3.9:3.5)*(T.cool>0&&e===it?0.3:1); e.phase+=dt*sp*2.6; walkInto(p,e.phase,1.3); p.aRx=-0.6+Math.sin(e.phase)*0.6; p.aLx=-0.6-Math.sin(e.phase)*0.6;
  return {mvx:fx/fl,mvz:fz/fl,sp}; };
// a scheduled worker: walks to the place of the current task, then does it
FJOBS.sched=(e,p,dt,ck,dist)=>{ let cur=e.sched[0]; for(const s of e.sched){ if(G.campT>=s.from) cur=s; }
  const fx=cur.at.x-e.pos.x, fz=cur.at.z-e.pos.z, fl=Math.hypot(fx,fz);
  if(fl>0.5){ e.facing=turnTo(e.facing,Math.atan2(fx,fz),5*dt); e.phase+=dt*1.6*2.4; walkInto(p,e.phase,1); if(cur.carry){ p.aLx=-2.9; p.aLz=-0.3; } return {mvx:fx/fl,mvz:fz/fl,sp:1.6}; }
  e.jobFace=cur.face; return FJOBS[cur.job](e,p,dt,ck,dist); };
FEAT.job=function(job,e,p,dt,ck,dist){ const f=FJOBS[job]; if(!f) return false; const r=f(e,p,dt,ck,dist); if(r){ e.pos.x+=r.mvx*r.sp*dt; e.pos.z+=r.mvz*r.sp*dt; } return true; };
(function livingCamp(){
  const npc=(pos,look,o)=>{ const e=mkEnt('npc',pos.x,pos.z,0,Object.assign({look},o)); campNPC.push(e); return e; };
  const W=[{tunic:'#8a4a5a',pants:'#5a3a30',skin:'#e0ad86',hat:'wrap',hatC:'#c8b088',belt:'#6a4426'},{tunic:'#5a6a8a',pants:'#4a3d30',skin:'#d9a27a',hat:'wrap',hatC:'#e0d0b0',belt:'#c9a227'},{tunic:'#9a6a3a',pants:'#3a3028',skin:'#e0ad86',hat:'wrap',hatC:'#8a5a32',belt:'#6a4426'}];
  const meal=CC(-7,5), fa=a=>Math.atan2(meal.x-(meal.x+Math.sin(a)*2.6),meal.z-(meal.z+Math.cos(a)*2.6));
  const seat=a=>({x:meal.x+Math.sin(a)*2.6,z:meal.z+Math.cos(a)*2.6});
  // milkmaid: breakfast, then the cow in the pen
  const cw=COWS[0]?COWS[0].g.position:G.pen; const ms={x:cw.x+1.1,z:cw.z+0.6};
  const pail=new T3.Mesh(new T3.CylinderGeometry(0.16,0.13,0.28,10),mat('#8a6a42')); pail.position.set(cw.x+0.6,groundH(cw.x,cw.z)+0.14,cw.z+0.2); scene.add(pail);
  npc(seat(0.4),W[0],{job:'sched',who:'Доярка',line:'Молоко сьогодні густе. Кобилячого кумису на всю дорогу вистачить.',reply:'Бережи стадо, сестро.',sched:[{from:0,at:seat(0.4),face:fa(0.4),job:'eat'},{from:70,at:ms,face:Math.atan2(cw.x-ms.x,cw.z-ms.z),job:'milk'}]});
  // hide scraper
  const hf=CC(-19,-13); { const fr=new T3.Group(); const wd=mat('#5a3e26'); for(const sx of [-0.8,0.8]){ const po=new T3.Mesh(new T3.CylinderGeometry(0.04,0.05,1.6,5),wd); po.position.set(sx,0.8,0); fr.add(po); }
    const hide=new T3.Mesh(new T3.PlaneGeometry(1.4,1.2),new T3.MeshStandardMaterial({color:'#b08a5a',side:T3.DoubleSide,roughness:1})); hide.position.y=0.85; fr.add(hide); fr.position.set(hf.x,groundH(hf.x,hf.z),hf.z); fr.rotation.y=0.4; scene.add(fr); obstacles.push({x:hf.x,z:hf.z,r:0.8}); }
  const hs={x:hf.x+Math.sin(0.4)*0.9,z:hf.z+Math.cos(0.4)*0.9};
  npc(seat(2.0),W[1],{job:'sched',who:'Кожум\'ячка',line:'Шкура сайгака на нові горити. Ще день, і буде м\'яка, як вовна.',reply:'Добра робота.',sched:[{from:0,at:seat(2.0),face:fa(2.0),job:'eat'},{from:80,at:hs,face:0.4+Math.PI,job:'scrape'}]});
  // woodcutter with a sagaris
  const wc=CC(19,14); { const lg=new T3.Mesh(new T3.CylinderGeometry(0.3,0.32,0.5,8),mat('#6e4e30')); lg.position.set(wc.x,groundH(wc.x,wc.z)+0.25,wc.z); scene.add(lg); obstacles.push({x:wc.x,z:wc.z,r:0.5});
    for(let i=0;i<6;i++){ const l=new T3.Mesh(new T3.CylinderGeometry(0.1,0.1,0.9,6).rotateZ(Math.PI/2),mat('#7a5a38')); l.position.set(wc.x+1.4,groundH(wc.x,wc.z)+0.1+((i/3)|0)*0.2,wc.z-0.4+(i%3)*0.22); scene.add(l); } }
  const wcp={x:wc.x-0.9,z:wc.z};
  const cutter=npc(seat(3.4),{tunic:'#6a4a2a',pants:'#3a3028',skin:'#d9a27a',hat:'hood',hatC:'#5a3a22',belt:'#6a4426',beard:'#5a3a22'},{job:'sched',who:'Дроворуб',line:'Сухого терну на три ночі. Далі паліть кізяк.',reply:'Ми повернемось раніше.',sched:[{from:0,at:seat(3.4),face:fa(3.4),job:'eat'},{from:60,at:wcp,face:Math.PI/2,job:'chop'}]});
  { const ax=new T3.Group(); const hd=new T3.Mesh(new T3.CylinderGeometry(0.025,0.03,0.7,5),mat('#5a3e26')); hd.position.y=-0.25; ax.add(hd); const bl=new T3.Mesh(new T3.BoxGeometry(0.22,0.12,0.04),new T3.MeshStandardMaterial({color:'#7a7a80',metalness:0.6,roughness:0.4})); bl.position.set(0.08,-0.55,0); ax.add(bl); cutter.h.handR.add(ax); }
  // two more at breakfast who stay by the kettle
  npc(seat(5.0),W[2],{job:'eat',jobFace:fa(5.0),who:'Стара Тамі',line:'Їж, Аргісе, поки гаряче. У поході такого не буде.',reply:'Дякую, бабусю.'});
  // drummer and a dancer by the central fire
  const dp=CC(-2.4,-3.6); G.drummer=npc(dp,{tunic:'#7a2a2a',pants:'#3a3028',skin:'#d9a27a',hat:'hood',hatC:'#7a4a2a',belt:'#c9a227',beard:'#3a2a1a'},{job:'drum',jobFace:Math.atan2(CAMP.x-dp.x,CAMP.z-dp.z),who:'Бубнар',line:'Бубон кличе предків. Хай почують, що ми ще тут.',reply:'Бий голосніше.'});
  { const dr=new T3.Mesh(new T3.CylinderGeometry(0.32,0.32,0.07,16),new T3.MeshStandardMaterial({color:'#d8c090',roughness:0.9})); dr.rotation.x=Math.PI/2-0.5; dr.position.set(0,-0.1,0.15); G.drummer.h.handL.add(dr); }
  npc(CC(0,3.6),W[0],{job:'dance',who:'Танцівниця',line:'Танцюю, щоб сонце швидше пройшло небо й повернуло вас додому.',reply:'Танцюй за нас.'});
  // kids playing tag
  const tc=CC(15,-19); G.kidsTag={c:tc,kids:[],it:0,cool:0};
  for(let i=0;i<3;i++){ const k=mkEnt('kid',tc.x+rand(-3,3),tc.z+rand(-3,3),0,{look:SCY[i%3],scale:0.55+i*0.04,job:'tag',who:['Малий Ілек','Мала Зарина','Малий Тагай'][i]}); campNPC.push(k); G.kidsTag.kids.push(k); }
})();

/* ---------- 7. Legends by the fire and the blood oath ---------- */
const LEG={n:0,busy:false,props:[],t:0,kind:null};
const goldM2=new T3.MeshStandardMaterial({color:'#f0c050',metalness:0.85,roughness:0.25,emissive:new T3.Color('#8a5000'),emissiveIntensity:0.9});
function goldProp(kind){ const g=new T3.Group(); const add=(geo,x,y,z,rx,ry,rz)=>{ const m=new T3.Mesh(geo,goldM2); m.position.set(x,y,z); m.rotation.set(rx||0,ry||0,rz||0); g.add(m); return m; };
  if(kind==='plough'){ add(new T3.BoxGeometry(0.12,0.12,1.6),0,0,0); add(new T3.ConeGeometry(0.16,0.45,4),0,-0.2,0.85,Math.PI/2); add(new T3.CylinderGeometry(0.04,0.04,0.7,5),0,0.3,-0.75,0.4); }
  else if(kind==='yoke'){ add(new T3.BoxGeometry(1.6,0.1,0.12),0,0,0); for(const sx of [-0.55,0.55]) add(new T3.TorusGeometry(0.2,0.04,5,10,Math.PI),sx,-0.2,0,0,0,Math.PI); }
  else if(kind==='axe'){ add(new T3.CylinderGeometry(0.04,0.04,1.1,6),0,0,0); add(new T3.BoxGeometry(0.4,0.14,0.05),0.15,0.45,0); add(new T3.ConeGeometry(0.06,0.2,4),-0.12,0.45,0,0,0,Math.PI/2); }
  else if(kind==='cup'){ const pts=[[0,0],[0.12,0],[0.1,0.05],[0.06,0.1],[0.08,0.16],[0.22,0.32],[0.24,0.36]].map(q=>new T3.Vector2(q[0],q[1])); add(new T3.LatheGeometry(pts,14),0,-0.15,0); }
  else if(kind==='bow'){ add(new T3.TorusGeometry(0.6,0.035,5,20,Math.PI*1.2),0,0,0,0,0,-0.3); }
  else if(kind==='belt'){ add(new T3.TorusGeometry(0.45,0.05,5,20),0,0,0,Math.PI/2); const c=goldProp('cup'); c.scale.setScalar(0.6); c.position.set(0,-0.1,0.45); g.add(c); }
  g.scale.multiplyScalar(1.1); scene.add(g); return g; }
const LEGENDS=[
 {title:'Таргітай і золоті дари',props:['plough','yoke','axe','cup'],at:3,lines:[
  ['Старий Ойор',LINE('living-world.staryi-oior.01'),3.6],
  ['Старий Ойор',LINE('living-world.staryi-oior.02'),4.8],
  ['Старий Ойор',LINE('living-world.staryi-oior.03'),4.2],
  ['Старий Ойор',LINE('living-world.staryi-oior.04'),4.4],
  ['Старий Ойор',LINE('living-world.staryi-oior.05'),4.8],
  ['Старий Ойор',LINE('living-world.staryi-oior.06'),5],
  ['Старий Ойор',LINE('living-world.staryi-oior.07'),4.8],
  ['Аргіс',LINE('living-world.arhis.01'),3.2]]},
 {title:'Змієнога діва',props:['bow','belt'],at:3,lines:[
  ['Старий Ойор',LINE('living-world.staryi-oior.08'),4.6],
  ['Старий Ойор',LINE('living-world.staryi-oior.09'),5],
  ['Старий Ойор',LINE('living-world.staryi-oior.10'),4.8],
  ['Старий Ойор',LINE('living-world.staryi-oior.11'),5.4],
  ['Старий Ойор',LINE('living-world.staryi-oior.12'),4.6],
  ['Старий Ойор',LINE('living-world.staryi-oior.13'),4]]},
 {title:'Могили батьків',props:[],at:1,lines:[
  ['Старий Ойор',LINE('living-world.staryi-oior.14'),5.2],
  ['Старий Ойор',LINE('living-world.staryi-oior.15'),5],
  ['Старий Ойор',LINE('living-world.staryi-oior.16'),5.2],
  ['Аргіс',LINE('living-world.arhis.02'),3]]}];
function legendCine(){ const st=G.storyteller; const a=Math.atan2(st.pos.x-CAMP.x,st.pos.z-CAMP.z)+0.9;
  G.cine={t:0,dur:99,pos:new V(CAMP.x+Math.sin(a)*7,groundH(CAMP.x,CAMP.z)+2.6,CAMP.z+Math.cos(a)*7),look:new V(CAMP.x,groundH(CAMP.x,CAMP.z)+2.2,CAMP.z)}; }
function tellLegend(){ if(LEG.busy||LEG.n>=LEGENDS.length) return; const L=LEGENDS[LEG.n]; LEG.busy=true; LEG.t=0; LEG.kind=L; P.speed=0; if(P.drawing){P.drawing=false;aimLine.visible=false;}
  G.talk={e:G.storyteller}; G.storyteller.talking=true; legendCine(); banner('Легенда',L.title,3);
  let shown=0; const arr=L.lines.slice(); LEG.lineAt=[]; let acc=0; arr.forEach(q=>{ LEG.lineAt.push(acc); acc+=q[2]; });
  LEG.propT=LEG.lineAt[L.at]||0;
  lines(arr,()=>{ LEG.busy=false; G.cine=null; G.talk=null; G.storyteller.talking=false; LEG.props.forEach(o=>scene.remove(o.g)); LEG.props=[]; LEG.n++; addWill(4,'вислухав легенду');
    addOpt('legends','Вислухай легенди біля вогнища'); optText('legends','Легенди роду: '+LEG.n+' / '+LEGENDS.length); if(LEG.n>=LEGENDS.length) setOpt('legends','done'); }); }
FEAT.legendUpdate=function(dt){ if(!LEG.busy) return; LEG.t+=dt; const L=LEG.kind, fy=groundH(CAMP.x,CAMP.z);
  if(L.props.length&&!LEG.props.length&&LEG.t>=LEG.propT){ L.props.forEach((k,i)=>{ const g=goldProp(k); const a=i/L.props.length*TAU; g.position.set(CAMP.x+Math.sin(a)*1.2,fy+11+i*0.8,CAMP.z+Math.cos(a)*1.2); LEG.props.push({g,a,vy:0,spin:rand(0.5,1.2)}); }); sfx.will(); }
  for(const o of LEG.props){ const g=o.g; if(g.position.y>fy+2.2){ g.position.y-=dt*1.4; } else { o.burn=(o.burn||0)+dt; if(Math.random()<dt*25) sparks.emit(g.position.x+rand(-0.4,0.4),g.position.y,g.position.z+rand(-0.4,0.4),rand(-0.5,0.5),rand(1.5,3),rand(-0.5,0.5),rand(0.4,0.8),1,0.65,0.2,-1); }
    g.rotation.y+=dt*o.spin; g.rotation.z=Math.sin(G.clock+o.a)*0.3; g.position.x=CAMP.x+Math.sin(o.a+G.clock*0.2)*1.3; g.position.z=CAMP.z+Math.cos(o.a+G.clock*0.2)*1.3; }
  if(!L.props.length&&LEG.t>LEG.propT&&Math.random()<dt*40) sparks.emit(CAMP.x+rand(-0.6,0.6),fy+1,CAMP.z+rand(-0.6,0.6),rand(-1,1),rand(4,8),rand(-1,1),rand(0.8,1.4),1,0.55,0.2,1);
  if(Math.random()<dt*10) sparks.emit(CAMP.x+rand(-0.5,0.5),fy+0.9,CAMP.z+rand(-0.5,0.5),rand(-0.4,0.4),rand(1.5,3.5),rand(-0.4,0.4),rand(0.6,1.1),1,0.6,0.25,-0.5); };
(function storyteller(){ const sp=CC(3.4,-2.2); G.storyteller=mkEnt('npc',sp.x,sp.z,Math.atan2(CAMP.x-sp.x,CAMP.z-sp.z),{look:{tunic:'#6a5a4a',pants:'#3a3028',skin:'#c99070',hat:'hood',hatC:'#4a3a2a',belt:'#6a4426',beard:'#e8e0d0'},job:'sit',who:'Старий Ойор',line:'Підійди, Аргісе. Старі легенди дають сили в дорогу.'}); campNPC.push(G.storyteller); })();
// the blood oath with Ortag at the altar (Herodotus IV.70)
const OATH={busy:false,cup:null};
function bloodOath(){ if(OATH.busy||G.oath) return; OATH.busy=true; P.speed=0; const al=CC(-2,11), y=groundH(al.x,al.z);
  OATH.cup=goldProp('cup'); OATH.cup.scale.setScalar(1.3); OATH.cup.position.set(al.x,y+1.15,al.z);
  G.cine={t:0,dur:99,pos:new V(al.x+3.4,y+2.4,al.z-3.2),look:new V(al.x,y+1.1,al.z)}; G.talk={e:G.squad[0]||G.storyteller};
  lines([['Табіт',LINE('living-world.tabit.01'),3.8],
    ['Табіт',LINE('living-world.tabit.02'),3.2],
    ['Табіт',LINE('living-world.tabit.03'),4.4],
    ['Аргіс',LINE('living-world.arhis.03'),3.4],
    ['Табіт',LINE('living-world.tabit.04'),3.2]],()=>{ OATH.busy=false; G.oath=true; G.cine=null; G.talk=null; if(OATH.cup){ scene.remove(OATH.cup); OATH.cup=null; } addWill(8,'побратався з Табітом'); setOpt('oath','done'); toast('Побратимство: страх приходить повільніше'); }); }
FEAT.oathUpdate=function(dt){ if(!OATH.busy||!OATH.cup) return; const c=OATH.cup.position; if(Math.random()<dt*12) sparks.emit(c.x+rand(-0.2,0.2),c.y+0.4,c.z+rand(-0.2,0.2),rand(-0.3,0.3),rand(0.6,1.4),rand(-0.3,0.3),rand(0.5,0.9),0.9,0.12,0.08,-0.4); OATH.cup.rotation.y+=dt*0.4; };
FEAT.inter=function(list){
  const st=G.storyteller; if(st&&!LEG.busy&&LEG.n<LEGENDS.length&&!G.talk&&!G.cine&&['camp','mount','free'].includes(G.phase)&&G.race.state==='none') list.push({x:st.pos.x,z:st.pos.z,r:4.2,label:'Послухати легенду: '+LEGENDS[LEG.n].title.toLowerCase(),go:tellLegend});
  if(G.phase==='mount'&&!G.oath&&!OATH.busy&&G.squad.length&&!P.mounted){ const al=CC(-2,11); if(!G.oathOpt){ G.oathOpt=true; addOpt('oath','Поклянися на крові з Табітом біля жертовника'); bark('Табіт',LINE('living-world.tabit.05'),3.6); }
    if(dP(al)<4.2) list.push({x:P.pos.x,z:P.pos.z,r:1,label:'Скласти клятву побратимства',go:bloodOath}); }
  if(!D.on&&!P.mounted&&!G.night&&G.race.state==='none') for(const k in DUELS){ const c=DUELS[k], e=c.foe; if(!e||e.dead||e.cstate!=='wait') continue; const r=c.arena.R+2.5; if(dP(c.arena)>r) continue;
    const lab=c.train?'Тренування таймінгу':k==='veteran'?(c.won?'Виклик+ '+Math.min(5,c.won)+': Савмак':'Бій зі старим Савмаком'):k==='amazon'?(c.won?'Виклик+ '+Math.min(5,c.won)+': Аміта':'Випробування Аміти'):(c.won&&k!=='persian')?(k==='spar'?'Виклик+ '+Math.min(5,c.won)+': наставник':'Виклик+ '+Math.min(5,c.won)+': Тавр'):k==='persian'?(c.lost?'Знову кинути виклик Аршамі':'Прийняти виклик на двобій'):k==='spar'?(c.won?'Ще раз на дерев\'яних мечах':'Навчальний бій з наставником'):(c.won?'Ще раз поборотися з Тавром':'Кулачний бій з Тавром');
    list.push({x:c.arena.x,z:c.arena.z,r,label:lab,go:()=>startDuel(c)}); }
  FEAT.vetInter(list);
  if(!D.on&&!P.mounted&&dP(RACK)<3) list.push({x:RACK.x,z:RACK.z,r:3,label:'Змінити зброю ('+curWeap().name+')',go:nextWeapon});
  if(!D.on&&!P.mounted&&!G.night) for(const b of RESTS()) if(dP(b)<4) list.push({x:b.x,z:b.z,r:4,label:'Відпочити біля вогнища',go:()=>restAt(b)});
  if(D.on&&D.foe&&D.foe.cstate==='broken'&&dP(D.foe.pos)<3.4) list.push({x:D.foe.pos.x,z:D.foe.pos.z,r:3.4,label:D.cfg.finisher,go:()=>execute(D.foe)});
};
FEAT.sideMarks=function(list){ if(G.phase==='mount'&&!G.oath&&G.squad.length){ const al=CC(-2,11); list.unshift({x:al.x,z:al.z,label:"Жертовник",h:3}); }
  if(G.champ&&!G.champ.dead&&G.champ.cstate==='wait'&&G.phase==='raid') list.unshift({x:G.champ.home.x,z:G.champ.home.z,label:"Коло двобою",h:4});
  if(['camp','mount','free'].includes(G.phase)&&!D.on) for(const k of ['spar','fist','amazon']){ const c=DUELS[k]; if(!c.won&&dP(c.arena)<90&&dP(c.arena)>c.arena.R+3) list.push({x:c.arena.x,z:c.arena.z,label:k==='spar'?'Навчальний бій':k==='fist'?'Кулачний бій':'Випробування Аміти',h:2}); } };

/* ---------- 8. Melee: block and parry (RMB / K), dodge (C), heavy strike (hold LMB / J) ---------- */
P.block=false; P.blockT=0; P.dodgeT=0; P.dodgeCd=0; P.charging=false; P.chargeT=0; P.heavyNow=false; P.guardT=0;
// round wooden duel shield, carried on the left forearm and brought up in front of the chest to block
const PSHIELD=(function(){ const g=new T3.Group(), face=new T3.Group(); g.add(face);
  const wood=new T3.MeshStandardMaterial({color:'#7a5634',roughness:0.95,flatShading:true}), hide=new T3.MeshStandardMaterial({color:'#a07a4a',roughness:1}), bronze=new T3.MeshStandardMaterial({color:'#c9a227',metalness:0.75,roughness:0.32});
  const disc=new T3.Mesh(new T3.CylinderGeometry(0.44,0.44,0.06,20).rotateX(Math.PI/2),wood); face.add(disc);
  const skin=new T3.Mesh(new T3.CircleGeometry(0.38,20),hide); skin.position.z=0.032; face.add(skin);
  const rim=new T3.Mesh(new T3.TorusGeometry(0.44,0.028,5,24),bronze); face.add(rim);
  const boss=new T3.Mesh(new T3.SphereGeometry(0.1,10,8,0,TAU,0,Math.PI/2).rotateX(Math.PI/2),bronze); boss.position.z=0.03; face.add(boss);
  for(let i=0;i<8;i++){ const a=i/8*TAU, st=new T3.Mesh(new T3.SphereGeometry(0.025,6,4),bronze); st.position.set(Math.cos(a)*0.32,Math.sin(a)*0.32,0.04); face.add(st); }
  const grip=new T3.Mesh(new T3.BoxGeometry(0.06,0.24,0.05),mat('#4a2e1a')); grip.position.z=-0.06; face.add(grip);
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); P.h.root.add(g); g.visible=false; return g; })();
P.shieldKick=0; P.recoilT=0;
// the shield follows the left hand every frame (no lag), only its facing is chosen: to the front when blocking, angled out when ready
const _hw=new V();
const SH_ROT={guard:[-0.05,0.0,0],ready:[0,0.75,0.12]};
function shieldPose(dt){ const g=PSHIELD, R=((P.block||P.bashT>0)?SH_ROT.guard:P.stance===2?[0,0.35,0.05]:P.stance===1?[0.1,1.15,0.2]:SH_ROT.ready), k=1-Math.exp(-(P.block?24:12)*dt);
  try{ P.h.handL.getWorldPosition(_hw); P.h.root.worldToLocal(_hw); }catch(err){ _hw.set(0.3,1.1,0.25); }
  if(!isFinite(_hw.x)) _hw.set(0.3,1.1,0.25);
  const out=P.block?0.02:0.07, fwd=P.block?0.1:0.04;
  g.position.set(_hw.x+out,_hw.y+0.02,_hw.z+fwd-0.18*P.shieldKick);
  g.rotation.x=lerp(g.rotation.x,R[0]-0.45*P.shieldKick,k); g.rotation.y=lerp(g.rotation.y,R[1],k); g.rotation.z=lerp(g.rotation.z,R[2],k);
  P.shieldKick*=Math.exp(-9*dt); }
/* ---- souls-like core: honest stamina, committed attacks, weapons, lock-on, stances, kumis flask, rally, riposte/backstab ---- */
P.fst=100; P.fstT=0; P.exh=false; P.flaskMax=3; P.flask=3; P.drinkT=0; P.rally=0; P.rallyT=0; P.stance=0; P.lock=null; P.weapon='akinak'; P.dodgeAt=0;
const STANCE=[{name:'рівновага',dmg:1,post:1,regen:1,pw:1,blockCost:1,move:1,spd:1,st:1,col:'#f2c040'},{name:'натиск',dmg:1.25,post:1.25,regen:0.8,pw:0.8,blockCost:1.2,move:1.08,spd:0.86,st:1.15,col:'#ff5a3a'},{name:'оборона',dmg:0.8,post:0.9,regen:1.15,pw:1.45,blockCost:0.65,move:0.88,spd:1.12,st:0.9,col:'#5aa8ff'}];
const WEAP={
  akinak:{name:'Акінак',dur:0.46,hdur:0.78,dmg:1,post:1,st:9,hst:22,reach:4.2,arc:1.3},
  sagaris:{name:'Сагаріс',dur:0.72,hdur:1.08,dmg:1.55,post:1.8,st:15,hst:30,reach:4.0,arc:1.4,shieldBreak:true},
  spear:{name:'Спис',dur:0.56,hdur:0.86,dmg:1.15,post:0.9,st:11,hst:25,reach:5.6,arc:0.6},
  wood:{name:'Дерев\'яний меч',dur:0.46,hdur:0.78,dmg:1,post:1,st:9,hst:22,reach:4.2,arc:1.3},
  fists:{name:'Кулаки',dur:0.32,hdur:0.66,dmg:1,post:1,st:7,hst:18,reach:3.0,arc:1.2}};
function curWeapKey(){ if(D.on&&D.cfg.weapon!=='akinak') return D.cfg.weapon; return P.weapon; }
function curWeap(){ return WEAP[curWeapKey()]; }
function parryWin(){ return (G.trained?0.3:0.22)*STANCE[P.stance].pw; }
// weapon meshes in the right hand
P.axe=(function(){ const g=new T3.Group(); const h=new T3.Mesh(new T3.CylinderGeometry(0.025,0.03,0.85,6),mat('#5a3e26')); h.position.y=-0.3; g.add(h);
  const b=new T3.Mesh(new T3.BoxGeometry(0.26,0.14,0.04),new T3.MeshStandardMaterial({color:'#8a8a90',metalness:0.7,roughness:0.35})); b.position.set(0.12,-0.66,0); g.add(b);
  const k=new T3.Mesh(new T3.ConeGeometry(0.05,0.18,4),mat('#6a6a70')); k.rotation.z=Math.PI/2; k.position.set(-0.1,-0.66,0); g.add(k); g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); P.h.handR.add(g); g.visible=false; return g; })();
P.spear=(function(){ const g=weaponSpear(2.3,'#b9bec2'); P.h.handR.add(g); g.visible=false; return g; })();
function netShield(){ return (G.duelOn&&curWeapKey()!=='fists')||(NET.on&&NET.lo!=='bow'&&NET.lo!=='fist'&&!P.archer); }
function showWeapon(){ const k=curWeapKey(); P.sword.visible=k==='akinak'; P.wood.visible=k==='wood'; P.axe.visible=k==='sagaris'; P.spear.visible=k==='spear'; }
FEAT.reach=()=>curWeap().reach;
FEAT.inArc=e=>Math.abs(angDiff(P.heading,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)))<curWeap().arc+(P.mounted?1.6:0);
FEAT.strikePose=function(p,k){ if(P.mounted) return; const w=curWeapKey();
  if(w==='spear'){ p.aRx=k<0.4?lerp(-1.2,-1.6,k/0.4):lerp(-1.6,-1.0,(k-0.4)/0.6); p.aRz=0; p.uy=0; p.ux=k<0.4?-0.1:0.25; p.aLx=-1.3; }
  else if(w==='fists'){ const s=P.strikeSide||-1; p.aRx=-1.5; p.aLx=-1.4; p.uy=s*-0.6*Math.sin(Math.min(1,k*1.6)*Math.PI); p.ux=0.15; }
  else if(w==='sagaris'){ p.aRx=k<0.45?lerp(-0.5,-3.0,k/0.45):lerp(-3.0,-0.3,clamp((k-0.45)/0.25,0,1)); p.aLx=p.aRx*0.8; p.ux=k<0.45?-0.15:0.4; } };
// weapon rack by the camp arenas
const RACK={x:CAMP.x-30,z:CAMP.z-101};
(function rack(){ const g=new T3.Group(), wd=mat('#5a3e26'); for(const sx of [-0.9,0.9]){ const po=new T3.Mesh(new T3.CylinderGeometry(0.05,0.06,1.6,5),wd); po.position.set(sx,0.8,0); g.add(po); }
  const bar=new T3.Mesh(new T3.CylinderGeometry(0.04,0.04,2,5).rotateZ(Math.PI/2),wd); bar.position.y=1.45; g.add(bar);
  const met=new T3.MeshStandardMaterial({color:'#b8b0a0',metalness:0.7,roughness:0.35});
  const lean=(x,len,parts)=>{ const w=new T3.Group(); const sh=new T3.Mesh(new T3.CylinderGeometry(0.025,0.03,len,5),wd); sh.position.y=len/2; w.add(sh); parts(w,len); w.position.set(x,0,-0.32); w.rotation.x=0.22; g.add(w); };
  lean(-0.55,2.3,(w,l)=>{ const t=new T3.Mesh(new T3.ConeGeometry(0.05,0.28,5),met); t.position.y=l+0.14; w.add(t); });
  lean(0.0,1.0,(w,l)=>{ const b=new T3.Mesh(new T3.BoxGeometry(0.07,0.75,0.015),met); b.position.y=l+0.37; w.add(b); const gd=new T3.Mesh(new T3.BoxGeometry(0.22,0.04,0.05),wd); gd.position.y=l; w.add(gd); });
  lean(0.55,1.1,(w,l)=>{ const hd=new T3.Mesh(new T3.BoxGeometry(0.22,0.09,0.04),met); hd.position.set(0.06,l-0.05,0); w.add(hd); });
  g.position.set(RACK.x,groundH(RACK.x,RACK.z),RACK.z); g.rotation.y=0.6; scene.add(g); obstacles.push({x:RACK.x,z:RACK.z,r:0.7}); })();
function nextWeapon(){ const order=['akinak','sagaris','spear']; P.weapon=order[(order.indexOf(P.weapon)+1)%3]; showWeapon(); const w=WEAP[P.weapon];
  banner(w.name,{akinak:'Швидкий і легкий. Добрий для серій і рипостів',sagaris:'Повільна бойова сокира: важко лупить і ламає рівновагу, важкий удар трощить щит',spear:'Довгий спис: б\'є далеко, але вузько, тримай ворога на відстані'}[P.weapon],3.4); sfx.dig(); }
// HUD: flask, stance, weapon, lock marker, rally bar
const combatHud=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;left:16px;bottom:44px;pointer-events:none;z-index:6;font:600 12px/1.35 system-ui,sans-serif;color:#efe2c4;text-shadow:0 1px 3px #000';
  d.hidden=true; document.body.appendChild(d); return d; })();
const lockEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;width:14px;height:14px;margin:-7px 0 0 -7px;border:2px solid #fff;border-radius:50%;box-shadow:0 0 6px #000;pointer-events:none;z-index:7'; d.hidden=true; document.body.appendChild(d); return d; })();
const rallyEl=(()=>{ const i=document.createElement('i'); i.style.cssText='position:absolute;inset:0;transform-origin:left center;background:#e0902a;opacity:.85;transform:scaleX(0)'; const hp=document.getElementById('hpFill'); if(hp&&hp.parentElement) hp.parentElement.insertBefore(i,hp); return i; })();
const stLbl=(()=>{ const st=document.getElementById('stFill'); return st&&st.parentElement?st.parentElement.previousElementSibling:null; })();
// stamina: everything on foot costs it
function dSpend(n){ if(P.mounted) return true; if(P.exh||P.fst<n*0.5){ floatText(P.pos.x,P.pos.y+2.8,P.pos.z,P.exh?'Видихся':'Мало сил','block'); return false; } P.fst=Math.max(0,P.fst-n); P.fstT=0.6; if(P.fst<=0){ P.exh=true; floatText(P.pos.x,P.pos.y+2.8,P.pos.z,'Видихся!','hurt'); } return true; }
FEAT.onHurt=function(dmg){ P.rally=Math.min(100-Math.max(0,P.hp),P.rally+dmg); P.rallyT=1.6; FEAT.heroHurt(dmg); };
FEAT.onDeal=function(dmg){ if(P.rally<=0||P.mounted) return; const h=Math.min(P.rally,Math.round(dmg*0.6)); if(h<=0) return; P.hp=Math.min(100,P.hp+h); P.rally-=h; floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'+'+h,'info'); };
FEAT.drink=function(){ if(G.state!=='play'||P.dead||P.mounted||P.drinkT>0||P.strikeT>=0||P.dodgeT>0) return; if(P.flask<1){ floatText(P.pos.x,P.pos.y+2.8,P.pos.z,'Кумис скінчився: відпочинь біля вогнища','block'); return; }
  P.flask--; P.drinkT=1.05; P.gulped=false; P.block=false; P.charging=false; noise(0.25,600,300,2,0.06); };
function restAt(b){ const near=ents.some(e=>e.hostile&&!e.dead&&Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<30&&!e.champ); if(near){ toast('Вороги поруч: не до відпочинку',true); return; }
  fadeEl.style.opacity=1; setTimeout(()=>{ fadeEl.style.opacity=0; P.hp=100; P.flask=P.flaskMax; P.fst=100; P.exh=false; P.rally=0; G.checkpoint={x:b.x+2,z:b.z+1.5}; toast('Аргіс перепочив біля вогнища: кумис і сили відновлено'); },700); }
const RESTS=()=>{ const L=[{x:CAMP.x,z:CAMP.z},DUELS.spar.bonfire,DUELS.amazon.bonfire].concat(FEAT.extraRests||[]); if(G.champ&&!G.champ.dead) L.push(DUELS.persian.bonfire); return L; };
function toggleLock(){ if(G.state!=='play'||P.mounted) return; if(P.lock){ P.lock=null; return; }
  let best=null,bs=1e9; for(const e of ents){ if(!e.hostile||e.dead) continue; const d=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(d>24) continue; const a=Math.abs(angDiff(CAM.yaw,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z))); const sc=d+a*8; if(sc<bs){ bs=sc; best=e; } }
  P.lock=best; if(!best) floatText(P.pos.x,P.pos.y+2.8,P.pos.z,'Нема цілі','block'); else tone('sine',900,1200,0.06,0.05); }
const stRing=makeRing('#f2c040',0.85);
function cycleStance(){ if(G.state!=='play') return; P.stance=(P.stance+1)%3; P.stanceT=0.5; stRing.material.color.set(STANCE[P.stance].col); stRing.visible=true; stRing.userData.t=0.9; tone('sine',P.stance===1?520:P.stance===2?330:420,P.stance===1?700:260,0.18,0.06); floatText(P.pos.x,P.pos.y+2.9,P.pos.z,'Стійка: '+STANCE[P.stance].name,'info'); toast('Стійка: '+STANCE[P.stance].name+(P.stance===1?' (більше шкоди, менше вікно парирування)':P.stance===2?' (ширше парирування, дешевший блок, менше шкоди)':'')); }
// riposte after a parry, backstab from behind
function critHit(e,kind,heavy){ const c=e.dcfg; const base=kind==='riposte'?0.14:0.11; let dmg=Math.round(e.maxHp*base*curWeap().dmg*STANCE[P.stance].dmg*(heavy?1.25:1)*(G.champBlade&&curWeapKey()==='akinak'?1.25:1));
  P.heading=Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z); G.slow=0.7; G.hitstop=0.12; G.shake=Math.max(G.shake,0.5); shout(130,'a',0.3,0.1); sfx.hit(); FEAT.heroCrit(); FEAT.beat(1.0,kind); clipOn(e.h,'RecieveHit',{ts:0.9,dur:0.6});
  sparkBurst(e.pos.x,e.pos.y+1.6,e.pos.z,24,1,0.6,0.3,6); floatText(e.pos.x,e.pos.y+3.4,e.pos.z,(kind==='riposte'?'Рипост · ':'Удар у спину · ')+dmg,'heavy'); crowd(c.key==='persian'?'groan':'cheer');
  e.flash=1; e.hurtShown=true; const before=e.hp; FEAT.onDeal(dmg); D.post=Math.min(100,D.post+(kind==='riposte'?10:20));
  e.kb.x+=Math.sin(P.heading)*3; e.kb.z+=Math.cos(P.heading)*3; e.bsCd=G.clock+5;
  if(foeDown(e,dmg)) return; e.cstate='recover'; e.t=0; e.rec=0.9; e.atk=null; if(e.ring) e.ring.visible=false;
  if(before>e.maxHp*0.6&&e.hp<=e.maxHp*0.6) toPhase(e,2); else if(before>e.maxHp*0.25&&e.hp<=e.maxHp*0.25) toPhase(e,3); else checkBreak(e); }
// inputs
FEAT.blockDown=function(){ if(G.state!=='play'||P.dead||P.mounted||!(G.duelOn||NET.on||FEAT.fieldGuard)||P.drinkT>0) return; if(P.strikeT>=0&&P.strikeT/(P.strikeDur||0.35)<0.6) return; if(P.exh){ floatText(P.pos.x,P.pos.y+2.8,P.pos.z,'Видихся','block'); return; } if(!P.block){ P.block=true; P.blockT=0; FEAT.trainLate('block'); } };
FEAT.blockUp=function(){ P.block=false; };
FEAT.dodge=function(){ if(G.state!=='play'||P.dead||P.mounted||P.dodgeCd>0||P.air||G.cine||(G.talk&&!G.talk.until)||P.drinkT>0) return;
  if(P.strikeT>=0){ const k=P.strikeT/(P.strikeDur||0.35); if(k<0.55){ return; } P.strikeT=-1; } // committed until the blow lands
  if(!dSpend(18)) return; FEAT.trainLate('dodge'); P.dodgeAt=G.clock; const inp=readMove();
  let a; if(inp.len>0.2) a=Math.atan2(inp.x,inp.z); else a=P.heading+Math.PI; P.dodgeA=a; P.heading=a; P.dodgeT=0.42; P.dodgeCd=0.72; P.iframes=Math.max(P.iframes,0.38); FEAT.heroRoll(); P.block=false;
  noise(0.18,600,1600,1.2,0.12); for(let i=0;i<6;i++) smoke.emit(P.pos.x+rand(-0.4,0.4),P.pos.y+0.2,P.pos.z+rand(-0.4,0.4),rand(-1,1),rand(0.3,1),rand(-1,1),rand(0.4,0.8),0.8,0.68,0.52,0); };
FEAT.atkDown=function(){ if(G.state!=='play'||P.dead||P.rearT>0||P.drinkT>0||P.hitStun>0) return;
  if(G.duelOn&&D.foe&&D.foe.cstate==='broken'&&execute(D.foe)) return;
  if(G.duelOn&&D.foe&&D.foe.cstate==='stun'&&!D.cfg.train&&dP(D.foe.pos)<3.6&&P.strikeT<0){ if(dSpend(curWeap().st)){ P.strikeT=0; P.struck=true; P.strikeDur=curWeap().dur; P.strikeCd=P.strikeDur; FEAT.swingArc(true); critHit(D.foe,'riposte',false); } return; }
  P.charging=true; P.chargeT=0; };
FEAT.atkUp=function(){ if(!P.charging) return; P.charging=false; if(P.strikeCd>0||P.block||P.strikeT>=0) return; const heavy=P.chargeT>=0.45, W=curWeap();
  if(!dSpend((heavy?W.hst:W.st)*STANCE[P.stance].st)) return; P.heavyNow=heavy; strike(); if(P.strikeT===0){ P.strikeDur=P.mounted?0.35:(heavy?W.hdur:W.dur)*STANCE[P.stance].spd; P.strikeCd=P.strikeDur*0.95; P.lockHeading=P.heading; P.hitK=0.38; P.chainMul=1; FEAT.heroStrikeClip(heavy);
    if(heavy){ shout(P.mounted?120:130,'a',0.22,0.09); FEAT.vetBlow(); } FEAT.swingArc(heavy);
    const f=D.foe; if(D.on&&f&&D.cfg.evasive&&f.cstate==='circle'&&dP(f.pos)<4.5&&Math.random()<D.cfg.evasive[D.phase]){ f.cstate='evade'; f.t=0; f.atk=null; } } };
FEAT.footMove=function(target,dt,run){ const st=STANCE[P.stance];
  if(run&&target>4&&!P.exh){ P.fst=Math.max(0,P.fst-14*dt); P.fstT=0.4; if(P.fst<=0){ P.exh=true; } }
  if(P.exh&&target>3.5) target=3.3*0.8;
  if(P.block) target*=0.38; if(P.charging&&P.chargeT>0.2) target*=0.6; if(P.guardT>0) target=0; if(P.drinkT>0) target*=0.25;
  if(P.lock&&!P.mounted&&target>0){ const inp=readMove(); if(inp.len>0.1){ const rel=Math.abs(angDiff(P.heading,Math.atan2(inp.x,inp.z))); const f=rel<0.6?1:rel<2.5?0.78:0.62; target=Math.min(target,run&&!P.exh?4.6:3.1)*f; } }
  if(P.strikeT>=0&&!P.mounted) target=0; if(P.hitStun>0) target=0; return target*st.move; };
FEAT.footPose=function(p,dt){
  P.dodgeCd-=dt; if(P.guardT>0) P.guardT-=dt; if(P.hitStun>0) P.hitStun-=dt; if(P.strikeT>=0) P.lastStrikeEnd=G.clock;
  // committed swing: heading locked, small lunge
  if(P.strikeT>=0&&!P.mounted){ if(P.lockHeading!==undefined) P.heading=P.lockHeading; const k=P.strikeT/(P.strikeDur||0.35); if(k<0.4){ const l=curWeapKey()==='spear'?3:1.6; P.pos.x+=Math.sin(P.heading)*l*dt; P.pos.z+=Math.cos(P.heading)*l*dt; } }
  if(P.charging){ if(P.chargeT>0.12&&P.strikeT<0){ const k=clamp(P.chargeT/0.45,0,1); p.aRx=lerp(-0.6,-2.9,k); p.aRz=-0.3; p.uy=-0.5*k; p.ux=-0.12*k;
      if(k>=1){ const hp=new V(); (curWeapKey()==='sagaris'?P.axe:curWeapKey()==='spear'?P.spear:P.sword).getWorldPosition(hp); if(Math.random()<dt*30) sparks.emit(hp.x,hp.y,hp.z,rand(-0.5,0.5),rand(0.2,1),rand(-0.5,0.5),0.3,1,0.6,0.2,0); if(!P.chargeFull){ P.chargeFull=true; tone('sine',520,880,0.15,0.06); } } else P.chargeFull=false; } }
  else P.chargeFull=false;
  // facing: lock-on target, otherwise nearest foe while charging/blocking
  const L=P.lock&&!P.lock.dead?P.lock:null;
  if(L&&P.strikeT<0&&P.dodgeT<=0&&!fpMode()) P.heading=turnTo(P.heading,Math.atan2(L.pos.x-P.pos.x,L.pos.z-P.pos.z),16*dt);
  else if((P.block||P.charging)&&!L){ let best=null,bd=6; for(const e of ents){ if(!e.hostile||e.dead) continue; const d=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(d<bd){bd=d;best=e;} } if(best&&!fpMode()) P.heading=turnTo(P.heading,Math.atan2(best.pos.x-P.pos.x,best.pos.z-P.pos.z),8*dt); }
  if(P.block){ P.blockT+=dt; p.aLx=-1.5; p.aLz=-0.15; p.uy=0.12; p.ux=0.1; p.by=-0.06; p.aRx=-0.9; }
  else if(netShield()&&!P.mounted&&!P.h.clip&&P.strikeT<0&&!P.charging){ p.aLx=-0.7; p.aLz=0.2; }
  PSHIELD.visible=netShield(); if(PSHIELD.visible) shieldPose(dt);
  if(P.recoilT>0){ P.recoilT-=dt; const r=P.recoilT/0.28; p.ux-=0.3*r; p.bz-=0.12*r; }
  if(P.guardT>0){ p.ux=-0.3; p.aLx=-0.6; p.aRx=-0.3; p.bz=0.2; }
  if(P.drinkT>0){ P.drinkT=Math.max(0,P.drinkT-dt); p.aRx=-2.5; p.aRz=-0.5; p.uy=0.2; p.ux=-0.15; if(!P.gulped&&P.drinkT<0.5){ P.gulped=true; P.hp=Math.min(100,P.hp+40); P.rally=0; floatText(P.pos.x,P.pos.y+3,P.pos.z,'+40','info'); tone('sine',300,200,0.3,0.06); for(let i=0;i<10;i++) sparks.emit(P.pos.x+rand(-0.5,0.5),P.pos.y+rand(0.5,2),P.pos.z+rand(-0.5,0.5),0,rand(0.5,1.5),0,0.6,0.8,1,0.7,0); } }
  FEAT.heroStrafe(p);
  if(P.dodgeT>0){ P.heading=P.dodgeA; P.dodgeT-=dt; const sp=6.8*clamp(P.dodgeT/0.42+0.35,0,1); P.pos.x+=Math.sin(P.dodgeA)*sp*dt; P.pos.z+=Math.cos(P.dodgeA)*sp*dt; p.ux=0.5; p.lL=-0.9; p.lR=-0.5; p.by=-0.25; p.aLx=-0.6; p.aRx=-0.6; }
};
FEAT.strikeMul=function(){ const w=curWeapKey(), W=WEAP[w]; let m=P.heavyNow?(w==='fists'?1.6:2.1):1; if(w==='fists') m*=0.55; m*=W.dmg*STANCE[P.stance].dmg*(P.chainMul||1); if(G.champBlade&&w==='akinak') m*=1.25; return m; };
FEAT.coreUpdate=function(dt,real){
  if(!P.mounted){ P.fstT-=dt; if(P.fstT<=0&&!(P.drinkT>0)) P.fst=Math.min(100,P.fst+dt*(P.block?8:30)*STANCE[P.stance].regen*(G.trained?1.25:1)); if(P.exh&&P.fst>=30) P.exh=false; }
  if(P.rally>0){ P.rallyT-=dt; if(P.rallyT<=0) P.rally=Math.max(0,P.rally-14*dt); if(P.hp<=0||P.dead) P.rally=0; }
  if(P.lock&&(P.lock.dead||!P.lock.hostile&&!D.on||P.mounted||Math.hypot(P.lock.pos.x-P.pos.x,P.lock.pos.z-P.pos.z)>30)) P.lock=null;
  if(D.on&&!P.lock&&D.foe) P.lock=D.foe;
  if(P.lock){ const want=Math.atan2(P.lock.pos.x-P.pos.x,P.lock.pos.z-P.pos.z), d=angDiff(CAM.yaw,want); CAM.yaw+=d*(1-Math.exp(-(D.on?6:5)*real)); }
};
FEAT.coreHud=function(){ const on=G.state==='play'&&!hud.hidden; PSHIELD.visible=netShield()&&!P.mounted;
  combatHud.hidden=!on; lockEl.hidden=true;
  if(on){ const html='Кумис: <b style="color:#f6e6b0">'+'●'.repeat(P.flask)+'<span style="opacity:.35">'+'●'.repeat(Math.max(0,P.flaskMax-P.flask))+'</span></b> (X) · '+curWeap().name+' · стійка: '+STANCE[P.stance].name+' (V)'+(P.lock?' · ціль (Tab)':''); if(combatHud._h!==html){ combatHud._h=html; combatHud.innerHTML=html; }
    if(P.lock){ const s=toScreen(P.lock.pos.x,P.lock.pos.y+(P.lock.H?2.4:1.5),P.lock.pos.z); if(s.z<1){ lockEl.hidden=false; lockEl.style.left=s.x+'px'; lockEl.style.top=s.y+'px'; } } }
  if(!P.mounted){ ui.st.style.transform='scaleX('+(P.fst/100)+')'; ui.st.style.background=P.exh?'#c0503a':''; if(stLbl) stLbl.textContent='Витривалість'; }
  else { ui.st.style.background=''; if(stLbl) stLbl.textContent='Сили коня'; }
  rallyEl.style.transform='scaleX('+clamp((P.hp+P.rally)/100,0,1)+')'; };
window.addEventListener('keydown',e=>{ if(G.state!=='play'||e.repeat) return;
  if(e.code==='Tab'){ e.preventDefault(); toggleLock(); }
  else if(e.code==='KeyX') FEAT.drink();
  else if(e.code==='KeyV') cycleStance();
  else if(c0train()&&/^Digit[1-7]$/.test(e.code)){ const n=+e.code.slice(5); if(n===7){ D.trainDelay=!D.trainDelay; trainMsg('Затримка ударів: '+(D.trainDelay?'увімкнено':'вимкнено'),'#9fd0ff'); } else { D.trainType=TRAIN_KEYS[n-1]; trainMsg('Відпрацьовуємо: '+TRAIN_NAMES[D.trainType],'#9fd0ff'); } } });
// called from hurtPlayer: returns true when the blow was blocked (no damage)
FEAT.blockHit=function(dmg,fx,fz,o){ o=o||{}; if(G.duelOn&&P.hp-dmg<=0&&!(P.block&&!o.unblockable&&o.src&&o.src.champ)){ if(o.src&&o.src.champ&&FEAT.duelBlock(dmg,fx,fz,o)) return true; if(P.iframes>0) return true; FEAT.duelLose(); return true; }
  if(o.src&&o.src.champ) return FEAT.duelBlock(dmg,fx,fz,o);
  if(!P.block||P.mounted||P.dead) return false;
  const a=Math.atan2(fx-P.pos.x,fz-P.pos.z); if(Math.abs(angDiff(P.heading,a))>1.5) return false;
  if(o.unblockable){ P.block=false; P.guardT=0.75; floatText(P.pos.x,P.pos.y+3,P.pos.z,'Захист пробито','hurt'); sfx.block(); G.shake=Math.max(G.shake,0.5); return false; }
  const sx=P.pos.x+Math.sin(P.heading)*0.6, sz=P.pos.z+Math.cos(P.heading)*0.6;
  if(P.blockT<0.25&&o.src&&!o.src.dead&&!o.arrow){ const e=o.src; e.stun=o.src.champ?1.3:1.6; e.state='idle'; e.cstate=e.champ?'stun':e.cstate; if(e.ring) e.ring.visible=false;
    G.hitstop=0.12; G.slow=0.45; floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'Парирування!','heavy'); sparkBurst(sx,P.pos.y+1.3,sz,16,1,0.85,0.4,5); tone('square',1400,700,0.12,0.12); shout(140,'a',0.2,0.07); addFear(-6); return true; }
  if(!G.duelOn&&!NET.on){ const cost=Math.round(dmg*0.9*(STANCE[P.stance].blockCost||1)); if(!dSpend(cost)){ P.block=false; P.guardT=0.6; floatText(P.pos.x,P.pos.y+3,P.pos.z,'Захист пробито','hurt'); sfx.block(); G.shake=Math.max(G.shake,0.5); return false; } }
  sparkBurst(sx,P.pos.y+1.3,sz,8,0.9,0.9,1,3); sfx.block(); floatText(P.pos.x,P.pos.y+3,P.pos.z,'Блок','block'); P.speed=0; P.pos.x-=Math.sin(a)*0.25; P.pos.z-=Math.cos(a)*0.25; return true; };
// damage dealt to enemies: shields, guard breaks, stun, arrow series
const COMBO={n:0,t:-9};
FEAT.dmgMod=function(e,dmg,fx,fz,src,proj){
  if(src==='player'&&proj&&proj.g&&!proj.mini){ if(G.time-COMBO.t<4) COMBO.n++; else COMBO.n=1; COMBO.t=G.time; COMBO.best=Math.max(COMBO.best||0,COMBO.n); if(COMBO.n>=2){ floatText(e.pos.x,e.pos.y+3.6,e.pos.z,'Серія ×'+COMBO.n,'info'); dmg*=1+Math.min(0.5,(COMBO.n-1)*0.1); }
    if(COMBO.n===5) addWill(3,'п\'ять влучань поспіль'); if(COMBO.n===10) addWill(5,'десять влучань поспіль'); }
  if(e.stun>0) dmg*=1.35;
  return dmg; };
// spear shields: heavy blows break them
FEAT.shieldCheck=function(e,fx,fz,src,proj){ // returns damage multiplier for a frontal hit on a shield bearer
  if(e.noShield||e.stun>0||e.vuln) return 1; const a=Math.atan2(fx-e.pos.x,fz-e.pos.z); if(Math.abs(angDiff(e.facing,a))>=1.15) return 1;
  if(proj&&proj.guardBreak){ e.shieldHits=(e.shieldHits||0)+1; const need=e.champ?3:1; sparkBurst(e.pos.x+Math.sin(e.facing)*0.6,e.pos.y+1.3,e.pos.z+Math.cos(e.facing)*0.6,14,1,0.8,0.4,5); G.shake=Math.max(G.shake,0.35);
    if(e.shieldHits>=need){ e.noShield=true; e.h.root.traverse(o=>{ if(o.isMesh&&o.geometry&&o.geometry.parameters&&o.geometry.parameters.width===0.62) o.visible=false; }); floatText(e.pos.x,e.pos.y+3,e.pos.z,'Щит розбито!','heavy'); noise(0.3,800,200,0.8,0.3); e.stun=Math.max(e.stun||0,0.9); return 1; }
    floatText(e.pos.x,e.pos.y+3,e.pos.z,'Щит тріщить','block'); e.stun=Math.max(e.stun||0,0.5); return 0.6; }
  return 0.2; };
FEAT.stunned=function(e,dt){ e.stun-=dt; const p=basePose(); p.ux=-0.35; p.aRx=-0.2; p.aLx=-0.4; p.bz=Math.sin(G.clock*9)*0.08; e.facing+=Math.sin(G.clock*3)*dt*0.3;
  if(Math.random()<dt*6) sparks.emit(e.pos.x+rand(-0.3,0.3),e.pos.y+2.6,e.pos.z+rand(-0.3,0.3),0,0.4,0,0.4,1,0.9,0.4,0);
  e.pos.x+=e.kb.x*dt; e.pos.z+=e.kb.z*dt; e.kb.multiplyScalar(Math.exp(-7*dt)); e.pos.y=floorAt(e.pos.x,e.pos.z); applyPose(e.h,p,dt); e.root.position.copy(e.pos); e.root.rotation.y=e.facing; setFlash(e.h,e.flash*0.9,false); if(e.ring) e.ring.visible=false; };

/* ---------- 9. Duels: a self-contained melee mini-game with three opponents ----------
   persian: Arshama the Immortal at the Persian camp (to the death)
   spar:    the camp's old sword-master with wooden swords (training, no blood)
   fist:    the camp's strongman, bare fists in a small ring: knock him out or shove him out of the ring
   Every attack is telegraphed: a coloured ring under the foe and a sign over his head.
     red = block (at the last moment = parry), orange = series, block each, purple = can't block, dodge (C),
     cyan = sweep, jump (Space) / grab, dodge, yellow = charge, sidestep, green = sand, dodge.
   Parries, heavy blows, perfect dodges and jumps fill his balance bar; when it breaks he drops: E / LMB to finish. */
const D={on:false,cfg:null,foe:null,phase:1,post:0,st:100,stT:0,seen:{},blockedRow:0,blindT:0,sand:false,spect:[]};
P.kb=new V();
const A_PERS={
  thrust:{col:'#ff3a22',sign:'Блок',wind:0.72,dmg:18,range:4.6,arc:0.8,rec:0.95,pose:'thrust'},
  combo: {col:'#ff8a22',sign:'Блок ×',wind:0.5,next:0.34,dmg:9,range:4.0,arc:1.0,rec:1.0,pose:'slash'},
  bash:  {col:'#b02aff',sign:'Ухил',wind:0.62,dmg:14,range:3.4,arc:0.9,rec:0.85,unb:true,push:1.4,pose:'bash'},
  feint: {col:'#ff3a22',sign:'Блок',wind:0.42,dmg:14,range:3.6,arc:0.9,rec:0.8,unb:true,pose:'thrust'},
  sweep: {col:'#2ad8ff',sign:'Стрибай',wind:0.78,dmg:16,range:3.9,arc:9,rec:1.1,unb:true,jump:true,pose:'sweep'},
  charge:{col:'#ffd030',sign:'Убік',wind:0.45,dmg:15,range:1.9,arc:9,rec:1.2,push:2.2,pose:'charge'},
  javelin:{col:'#ff8a22',sign:'Блок / ухил',wind:0.8,dmg:14,rec:0.6,pose:'throw'},
  sand:  {col:'#5ae04a',sign:'Ухил',wind:0.7,range:6.5,arc:0.9,rec:0.5,pose:'sand'}};
const A_FIST={
  thrust:{col:'#ff3a22',sign:'Блок',wind:0.48,dmg:7,range:2.7,arc:0.8,rec:0.6,push:0.8,pose:'punch'},
  combo: {col:'#ff8a22',sign:'Блок ×',wind:0.42,next:0.28,dmg:6,range:2.6,arc:1.0,rec:0.8,push:0.6,pose:'hook'},
  bash:  {col:'#b02aff',sign:'Ухил',wind:0.55,dmg:6,range:2.7,arc:0.9,rec:0.8,unb:true,push:5,pose:'shove'},
  feint: {col:'#ff3a22',sign:'Блок',wind:0.4,dmg:6,range:2.7,arc:0.9,rec:0.7,unb:true,push:5,pose:'punch'},
  grab:  {col:'#2ad8ff',sign:'Ухил: захват',wind:0.7,dmg:12,range:2.5,arc:0.9,rec:1.0,unb:true,push:6.5,grab:true,pose:'grab'},
  charge:{col:'#ffd030',sign:'Убік',wind:0.5,dmg:10,range:1.9,arc:9,rec:1.3,push:7,pose:'charge'}};
const DUELS={
  persian:{key:'persian',lethal:true,arena:{x:PCAMP.x-26,z:PCAMP.z+40,R:9.4},who:'Аршама',title:'Аршама, безсмертний',weapon:'akinak',hp:300,dmg:1,A:A_PERS,shield:true,
    phases:['','Фаза I · щит і спис','Фаза II · без щита: швидші удари й обманні випади','Фаза III · лють безсмертного'],spd:[0,1,1.2,1.38],
    table:[null,[['thrust',0.45],['combo',0.35],['bash',0.2]],[['thrust',0.22],['combo',0.28],['bash',0.15],['sweep',0.15],['feint',0.2]],[['combo',0.3],['sweep',0.2],['feint',0.2],['bash',0.15],['thrust',0.15]]],
    far:ph=>ph>=2&&Math.random()<0.55?'javelin':'charge', sand:true, finisher:'Нищівний удар', want:[0,3.6,3.2,3.2],
    hint:'ЛКМ удар · затисни: важкий · ПКМ блок, вчасно: парирування · C ухил · Пробіл стрибок · E добити',
    intro:[['Аршама',LINE('melee-souls.arshama.01'),4],['Аргіс',LINE('melee-souls.arhis.01'),2]],
    p2:['Аршама відкидає щит','Тепер швидший. Остерігайся обманних випадів і замаху навколо: стрибай',['Аршама',LINE('melee-souls.arshama.02'),3]],
    p3:['Лють безсмертного','Він кидає пісок в очі й б\'є без зупину',['Аршама',LINE('melee-souls.arshama.03'),2.8]]},
  spar:{key:'spar',lethal:false,arena:{x:CAMP.x-28,z:CAMP.z-84,R:8.6},who:'Наставник Скопасій',title:'Скопасій, наставник мечників',weapon:'wood',hp:220,dmg:0.6,A:A_PERS,shield:true,
    phases:['','Урок I · щит і меч','Урок II · без щита: обманні випади й замах','Урок III · бій без правил'],spd:[0,0.95,1.15,1.3],
    table:[null,[['thrust',0.45],['combo',0.35],['bash',0.2]],[['thrust',0.22],['combo',0.28],['bash',0.15],['sweep',0.15],['feint',0.2]],[['combo',0.3],['sweep',0.2],['feint',0.2],['bash',0.15],['thrust',0.15]]],
    far:ph=>ph>=2&&Math.random()<0.4?'javelin':'charge', sand:true, finisher:'Точний удар', want:[0,3.4,3.1,3.0],
    hint:'ЛКМ удар · затисни: важкий · ПКМ блок, вчасно: парирування · C ухил · Пробіл стрибок · E добити',
    intro:[['Скопасій',LINE('melee-souls.skopasii.01'),4],['Аргіс',LINE('melee-souls.arhis.02'),2.4]],
    p2:['Урок другий','Наставник відкладає щит: стережися обманних випадів і замаху, стрибай',['Скопасій',LINE('melee-souls.skopasii.02'),3]],
    p3:['Урок третій','Ворог не грає чесно. Пильнуй пісок',['Скопасій',LINE('melee-souls.skopasii.03'),2.6]]},
  fist:{key:'fist',lethal:false,ringOut:true,arena:{x:CAMP.x-56,z:CAMP.z-78,R:7.2},who:'Борець Тавр',title:'Тавр, найдужчий у роді',weapon:'fists',hp:200,dmg:1,A:A_FIST,shield:false,
    phases:['','Сутичка I · розминка','Сутичка II · Тавр розлютився: захвати','Сутичка III · останні сили'],spd:[0,1,1.15,1.3],
    table:[null,[['thrust',0.45],['combo',0.3],['bash',0.25]],[['thrust',0.25],['combo',0.25],['bash',0.15],['grab',0.2],['feint',0.15]],[['combo',0.3],['grab',0.25],['feint',0.2],['bash',0.15],['thrust',0.1]]],
    far:()=> 'charge', sand:false, finisher:'Кидок', want:[0,2.3,2.1,2.0],
    hint:'ЛКМ удар · затисни: розмашистий · ПКМ блок, вчасно: зустрічний · C ухил · E кидок · виштовхни його з кола!',
    intro:[['Тавр',LINE('melee-souls.tavr.01'),4],['Аргіс',LINE('melee-souls.arhis.03'),2.4]],
    p2:['Тавр розлютився','Тепер хапає: синє коло, ухиляйся, бо кине',['Тавр',LINE('melee-souls.tavr.02'),2.4]],
    p3:['Останні сили','Він тисне до краю кола. Тримайся центру',['Тавр',LINE('melee-souls.tavr.03'),2]]}
};
// HUD
const duelHud=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;left:50%;top:14px;transform:translateX(-50%);width:min(520px,86vw);pointer-events:none;z-index:7;font:600 13px/1.2 system-ui,sans-serif;color:#f2e6cc;text-shadow:0 1px 3px #000;text-align:center';
  d.innerHTML='<div style="letter-spacing:.12em;font-size:12px;opacity:.85" data-k>ДВОБІЙ</div><div style="font-size:19px;margin:2px 0 6px" data-n></div>'+
   '<div style="height:10px;background:rgba(0,0,0,.5);border:1px solid rgba(255,220,160,.35);border-radius:3px;overflow:hidden"><i data-hp style="display:block;height:100%;width:100%;background:linear-gradient(#d84a32,#8a1e14);transition:width .15s"></i></div>'+
   '<div style="position:relative;height:6px;margin:5px auto 0;width:70%;background:rgba(0,0,0,.45);border-radius:3px;overflow:hidden"><i data-po style="position:absolute;left:50%;top:0;height:100%;width:0;transform:translateX(-50%);background:#f2c040"></i></div>'+
   '<div style="font-size:11px;opacity:.75;margin-top:3px" data-ph></div>';
  d.hidden=true; document.body.appendChild(d); return d; })();
const duelBottom=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;left:50%;bottom:58px;transform:translateX(-50%);width:min(600px,92vw);pointer-events:none;z-index:7;font:600 12px/1.3 system-ui,sans-serif;color:#f2e6cc;text-shadow:0 1px 3px #000;text-align:center';
  d.innerHTML='<div style="height:6px;width:40%;margin:0 auto 6px;background:rgba(0,0,0,.45);border-radius:3px;overflow:hidden"><i data-st style="display:block;height:100%;width:100%;background:#8fd06a"></i></div><div style="opacity:.85" data-h></div>';
  d.hidden=true; document.body.appendChild(d); return d; })();
const duelSign=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;transform:translate(-50%,-100%);pointer-events:none;z-index:7;font:800 15px/1 system-ui,sans-serif;padding:4px 9px;border-radius:12px;background:rgba(0,0,0,.55);border:2px solid currentColor;white-space:nowrap'; d.hidden=true; document.body.appendChild(d); return d; })();
const blindEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:6;opacity:0;background:radial-gradient(ellipse at center,rgba(150,120,70,.55) 0%,rgba(110,85,45,.96) 70%);transition:opacity .3s'; document.body.appendChild(d); return d; })();
function duelHudUpdate(){ const e=D.foe, c=D.cfg; const on=D.on&&e&&G.state==='play'; duelHud.hidden=!on; duelBottom.hidden=!on; if(!on){ duelSign.hidden=true; blindEl.style.opacity=0; return; }
  setT(duelHud.querySelector('[data-k]'),c.label+(D.ng?' · ВИКЛИК+ '+D.ng:'')); setT(duelHud.querySelector('[data-n]'),c.title);
  duelHud.querySelector('[data-hp]').style.width=(Math.max(0,e.hp/e.maxHp)*100)+'%'; const po=duelHud.querySelector('[data-po]'); po.style.width=Math.min(100,D.post)+'%'; po.style.background=D.post>75?'#ff7040':'#f2c040';
  setT(duelHud.querySelector('[data-ph]'),((c.train?'Тренування: '+TRAIN_NAMES[D.trainType]:c.phases[D.phase])+(e.cstate==='broken'?' · ВІДКРИТИЙ!':e.cstate==='stun'?' · РИПОСТ!':'')));
  setT(duelBottom.querySelector('[data-h]'),(c.train?trainHint():c.hint)+' · Стійка: '+STANCE[P.stance].name+' (V)');
  const sb=duelBottom.querySelector('[data-st]'); sb.style.width=P.fst+'%'; sb.style.background=P.fst<25?'#e05a3a':'#8fd06a';
  const a=e.atk; if(c.tells!=='none'&&(((a&&e.cstate==='atk'&&a.stage==='wind')&&c.tells==='full')||e.cstate==='broken'||(e.cstate==='stun'&&!c.train))){ const s=toScreen(e.pos.x,e.pos.y+3.2,e.pos.z); if(s.z<1){ duelSign.hidden=false; duelSign.style.left=s.x+'px'; duelSign.style.top=s.y+'px';
      if(e.cstate==='broken'){ duelSign.style.color='#f2c040'; setT(duelSign,'E: '+c.finisher.toLowerCase()+'!'); }
      else if(e.cstate==='stun'){ duelSign.style.color='#f2c040'; setT(duelSign,'Удар: рипост!'); }
      else { const A=c.A[a.type]; const learn=true; duelSign.style.color=a.fakeCol||A.col; setT(duelSign,learn?(a.type==='combo'?A.sign+a.n:(a.fakeSign||A.sign)):'!'); } } else duelSign.hidden=true; }
  else duelSign.hidden=true;
  blindEl.style.opacity=D.blindT>0?Math.min(1,D.blindT/0.6):0; }
function crowd(kind){ if(kind==='cheer'){ for(let i=0;i<6;i++) setTimeout(()=>noise(0.04,2200,1400,0.9,0.05),i*rand(60,110)); }
  for(const s of D.spect){ if(kind==='cheer') s.cheerT=1.4; else s.groanT=1.2; } }
FJOBS.cheer=(e,p,dt)=>{ const A=e.arena; e.facing=turnTo(e.facing,Math.atan2(A.x-e.pos.x,A.z-e.pos.z),3*dt); p.aRx=-0.5;
  if(e.cheerT>0){ e.cheerT-=dt; p.aLx=-2.8; p.aRx=-2.8; p.aLz=0.4; p.aRz=-0.4; p.by=Math.abs(Math.sin(G.clock*10+e.phase))*0.2; }
  else if(e.groanT>0){ e.groanT-=dt; p.ux=0.35; p.aLx=-0.4; p.aRx=-0.4; } else { p.aLx=-0.6+Math.sin(G.clock*1.3+e.phase)*0.15; } };
FJOBS.flee=(e,p,dt)=>{ const A=e.arena, fx=e.pos.x-A.x, fz=e.pos.z-A.z, fl=Math.hypot(fx,fz)||1; e.facing=Math.atan2(fx,fz); e.phase+=dt*12; walkInto(p,e.phase,1.3); return {mvx:fx/fl,mvz:fz/fl,sp:4.5}; };
function buildArena(c){ const A=c.arena, g=new T3.Group(), n=c.key==='fist'?24:16;
  if(c.key==='fist'){ const rope=new T3.Mesh(new T3.TorusGeometry(A.R+0.4,0.05,4,48).rotateX(Math.PI/2),mat('#8a6a42')); rope.position.set(A.x,groundH(A.x,A.z)+0.9,A.z); g.add(rope); }
  for(let i=0;i<n;i++){ const a=i/n*TAU, x=A.x+Math.sin(a)*(A.R+0.4), z=A.z+Math.cos(a)*(A.R+0.4), y=groundH(x,z);
    if(c.key==='fist'){ const st=new T3.Mesh(new T3.CylinderGeometry(0.06,0.07,1.1,5),mat('#5a3e26')); st.position.set(x,y+0.55,z); g.add(st); continue; }
    const sp=new T3.Mesh(new T3.CylinderGeometry(0.035,0.04,2.6,5),mat('#5a3e26')); sp.position.set(x,y+1.2,z); sp.rotation.z=rand(-0.12,0.12); g.add(sp);
    const tip=new T3.Mesh(new T3.ConeGeometry(0.06,0.3,4),new T3.MeshStandardMaterial({color:c.key==='spar'?'#7a5a38':'#b9bec2',metalness:c.key==='spar'?0:0.7,roughness:0.4})); tip.position.set(x,y+2.6,z); g.add(tip);
    if(i%4===0&&c.key==='persian'){ const t=torch(); t.position.set(x,y+1.6,z); g.add(t); } obstacles.push({x,z,r:0.15,np:true}); }
  const sand=new T3.Mesh(new T3.CircleGeometry(A.R+0.3,40).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:c.key==='fist'?'#a88a5a':'#b89a68',roughness:1})); sand.position.set(A.x,groundH(A.x,A.z)+0.06,A.z); sand.receiveShadow=true; g.add(sand);
  scene.add(g); return g; }
function foeShield(e,on){ e.h.root.traverse(o=>{ if(o.isMesh&&o.geometry&&o.geometry.parameters&&o.geometry.parameters.width===0.62) o.visible=on; }); e.noShield=!on; }
function woodSword(){ const g=new T3.Group(); const w=mat('#8a6a42'); const gr=new T3.Mesh(new T3.BoxGeometry(0.05,0.16,0.05),mat('#4a2e1a')); gr.position.y=0.02; g.add(gr); const gd=new T3.Mesh(new T3.BoxGeometry(0.18,0.05,0.07),w); gd.position.y=-0.07; g.add(gd);
  const bl=new T3.Mesh(new T3.BoxGeometry(0.08,0.66,0.04),w); bl.position.y=-0.42; g.add(bl); g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); return g; }
P.wood=woodSword(); P.h.handR.add(P.wood); P.wood.visible=false;
function spawnSpect(c,looks,n){ const A=c.arena, out=[]; for(let i=0;i<n;i++){ const a=i/n*TAU+0.3, x=A.x+Math.sin(a)*(A.R+2.6), z=A.z+Math.cos(a)*(A.R+2.6);
    const kid=c.key!=='persian'&&i%3===2; const s=mkEnt(kid?'kid':'npc',x,z,a+Math.PI,kid?{look:looks[i%looks.length],job:'cheer',scale:0.62}:{look:looks[i%looks.length],job:'cheer'}); s.arena=A; out.push(s); } return out; }
function spawnFoe(c,look,o){ const A=c.arena; const e=mkEnt(c.key==='persian'?'spear':'npc',A.x,A.z,0,Object.assign({hostile:true,hp:c.hp,champ:true,look,scale:o.scale||1},o));
  e.dcfg=c; e.home={x:A.x,z:A.z}; e.cstate='wait'; e.t=0; e.who=c.who; if(!e.ring) e.ring=makeRing('#ff3a22',0.8); c.foe=e; c.ring=buildArena(c); return e; }
function spawnChampion(){ const c=DUELS.persian; const e=spawnFoe(c,{tunic:'#7a1f2a',pants:'#d8c79a',skin:'#c99070',hat:'tiara',hatC:'#e8c860',belt:'#e0b04a',beard:'#1d1712',torque:true},{scale:1.12});
  e.facing=Math.atan2(LOOK.x-c.arena.x,LOOK.z-c.arena.z); G.champ=e; G.duelRing=c.ring; { const b=c.bonfire; if(b) addFire(b.x,b.z,0.35,{pit:true}); } c.spect=spawnSpect(c,[PERS_LOOK],8); G.spect=c.spect; return e; }
const A_AMAZON={
  thrust:{col:'#ff3a22',sign:'Блок',wind:0.5,dmg:12,range:3.6,arc:0.9,rec:0.7,pose:'cross'},
  combo: {col:'#ff8a22',sign:'Блок ×',wind:0.4,next:0.24,dmg:7,range:3.4,arc:1.1,rec:0.9,pose:'slash'},
  bash:  {col:'#b02aff',sign:'Ухил',wind:0.5,dmg:12,range:3.2,arc:0.9,rec:0.8,unb:true,push:1.6,pose:'kick'},
  feint: {col:'#ff3a22',sign:'Блок',wind:0.4,dmg:12,range:3.4,arc:0.9,rec:0.7,unb:true,pose:'cross'},
  sweep: {col:'#2ad8ff',sign:'Стрибай',wind:0.62,dmg:12,range:3.7,arc:9,rec:1.0,unb:true,jump:true,pose:'sweep'},
  charge:{col:'#ffd030',sign:'Убік',wind:0.35,dmg:13,range:2.2,arc:9,rec:0.8,runSpd:16,runT:0.6,push:1,pose:'charge'},
  knives:{col:'#ff8a22',sign:'Блок / ухил',wind:0.55,dmg:8,rec:0.5,pose:'throw'}};
Object.assign(DUELS.persian,{label:'ДВОБІЙ',bannerT:'Двобій',bannerS:'Аршама, безсмертний. Ніхто не втрутиться'});
Object.assign(DUELS.spar,{label:'НАВЧАЛЬНИЙ БІЙ',bannerT:'Навчальний бій',bannerS:'Дерев\'яні мечі. Наставник не жалітиме'});
Object.assign(DUELS.fist,{label:'КУЛАЧНИЙ БІЙ',bannerT:'Кулачний бій',bannerS:'Нокаут або виштовхни з кола'});
DUELS.amazon={key:'amazon',lethal:false,arena:{x:CAMP.x+86,z:CAMP.z+50,R:8.8},who:'Аміта',title:'Аміта, вождиня савроматок',weapon:'akinak',hp:240,dmg:1,A:A_AMAZON,shield:false,poise:1.3,evasive:[0,0.3,0.4,0.5],
  label:'ВИПРОБУВАННЯ',bannerT:'Випробування савроматок',bannerS:'Два мечі, швидкі ноги. Вона ухиляється від твоїх замахів: бий у відкриття',
  phases:['','Фаза I · два мечі','Фаза II · ножі й ривки','Фаза III · танець вітру'],spd:[0,1.05,1.2,1.35],comboN:ph=>ph+2,
  table:[null,[['thrust',0.3],['combo',0.4],['charge',0.15],['sweep',0.15]],[['combo',0.3],['feint',0.2],['sweep',0.15],['charge',0.15],['thrust',0.2]],[['combo',0.35],['sweep',0.2],['feint',0.2],['charge',0.25]]],
  far:ph=>ph>=2&&Math.random()<0.5?'knives':'charge', sand:false, finisher:'Удар у серце', want:[0,2.9,2.7,2.6],
  hint:'ЛКМ удар · затисни: важкий · ПКМ блок, вчасно: парирування · C ухил · Пробіл стрибок · Tab ціль · X кумис',
  intro:[['Аміта',LINE('melee-souls.amita.01'),4.2],['Аргіс',LINE('melee-souls.arhis.04'),2.6]],
  p2:['Ножі й ривки','Аміта кидає ножі здалеку й робить ривки: ухиляйся вбік',['Аміта',LINE('melee-souls.amita.02'),2.6]],
  p3:['Танець вітру','Серії по п\'ять ударів, ривки й замахи',['Аміта',LINE('melee-souls.amita.03'),3]]};
DUELS.train={key:'train',train:true,lethal:false,arena:{x:CAMP.x-8,z:CAMP.z-102,R:5.6},who:'Учень Савлак',title:'Учень Савлак, спаринг-партнер',weapon:'wood',hp:999,dmg:1,A:A_PERS,shield:false,
  label:'ТРЕНУВАННЯ',phases:['','','',''],spd:[0,1,1,1],table:[null,[],[],[]],far:()=> 'thrust',want:[0,3.2,3.2,3.2],finisher:'Удар',hint:''};
const TRAIN_NAMES={thrust:'випад (червоне): блок у останню мить',combo:'серія (помаранчеве): блок кожного удару',bash:'удар щитом (фіолетове): ухил',sweep:'замах навколо (блакитне): стрибок',feint:'обманний випад: не поспішай з блоком',charge:'розгін (жовте): ухил убік'};
const TRAIN_KEYS=['thrust','combo','bash','sweep','feint','charge'];
const TS={p:0,b:0,d:0,m:0};
function trainHint(){ return '1 випад · 2 серія · 3 удар щитом · 4 замах · 5 обманка · 6 розгін · 7 затримка: '+(D.trainDelay?'увімк.':'вимк.')+' · вийди з кола: завершити'; }
const trainHud=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;left:50%;top:38%;transform:translateX(-50%);pointer-events:none;z-index:7;font:700 18px/1.3 system-ui,sans-serif;text-shadow:0 2px 4px #000;text-align:center;white-space:nowrap';
  d.innerHTML='<div data-m style="transition:opacity .3s"></div><div data-s style="font-size:12px;font-weight:600;color:#e8dcc0;opacity:.85;margin-top:6px"></div>'; d.hidden=true; document.body.appendChild(d); return d; })();
function trainMsg(t,col){ const m=trainHud.querySelector('[data-m]'); m.textContent=t; m.style.color=col||'#f2e6cc'; trainHud.querySelector('[data-s]').textContent='Парирувань '+TS.p+' · блоків '+TS.b+' · ухилів '+TS.d+' · пропущено '+TS.m; }
function c0train(){ return D.on&&D.cfg&&D.cfg.train; }
function trainFb(kind,t,win,e){ if(kind==='block'){ const ms=Math.round(t*1000), w=Math.round(win*1000);
    if(t<win){ TS.p++; trainMsg('Парирування! Натиснув за '+ms+' мс до удару (вікно '+w+' мс)','#7af07a'); } else { TS.b++; trainMsg('Блок. Зарано на '+(ms-w)+' мс: тисни, коли коло біліє','#f2c040'); } }
  else if(kind==='dodge'){ TS.d++; const ms=Math.round(t*1000); trainMsg('Ухил вдався ('+ms+' мс до удару)','#7ad0f0'); } }
function trainMiss(e,A){ TS.m++; D.missAt=G.clock; D.missUnb=!!A.unb; const early=P.dodgeAt&&G.clock-P.dodgeAt<0.9&&G.clock-P.dodgeAt>0.38;
  trainMsg(early?'Ухил зарано на '+Math.round((G.clock-P.dodgeAt-0.38)*1000)+' мс':A.unb?'Пропустив: тут треба ухил (C)'+(A.jump?' або стрибок':''):'Пропустив удар','#ff6a5a'); }
FEAT.trainLate=function(kind){ if(!c0train()||!D.missAt) return; const dt2=G.clock-D.missAt; if(dt2<0.6){ trainMsg((kind==='block'?'Блок':'Ухил')+' запізно на '+Math.round(dt2*1000)+' мс','#ff9a5a'); D.missAt=0; } };
function trainHitFb(e,dmg,front){ floatText(e.pos.x,e.pos.y+2.8,e.pos.z,String(Math.round(dmg)),''); sparkBurst(e.pos.x,e.pos.y+2,e.pos.z,6,1,0.75,0.35,3); if(e.cstate==='atk'&&e.atk&&e.atk.stage==='wind'){ trainMsg('Удар у замах: ворог не зупиняється. Краще парируй або чекай відкриття','#f2c040'); } }
(function campFoes(){
  const sp=DUELS.spar, e=spawnFoe(sp,{tunic:'#4a5a3a',pants:'#3a3028',skin:'#c99070',hat:'hood',hatC:'#3a2a1a',belt:'#c9a227',beard:'#c8c0b0'},{});
  e.hostile=false; e.facing=Math.PI*0.2; e.h.handR.add(woodSword()); const sh=shield('#8a6a3e'); if(e.h.armMount){ sh.position.set(0.06,0.27,0.18); e.h.armMount.add(sh); } else e.h.armL.add(sh);
  sp.spect=spawnSpect(sp,[SCY[0],SCY[1],SCY[2]],5);
  const fi=DUELS.fist, t=spawnFoe(fi,{tunic:'#6a3a22',pants:'#4a3d30',skin:'#d9a27a',hat:'wrap',hatC:'#5a3a22',belt:'#6a4426',beard:'#3a2412'},{scale:1.16}); t.hostile=false; t.facing=-0.6;
  fi.spect=spawnSpect(fi,[SCY[1],SCY[2],SCY[0]],6);
  const am=DUELS.amazon, z=spawnFoe(am,{tunic:'#8a2a3a',pants:'#3a3028',skin:'#e0ad86',hat:'wrap',hatC:'#c9a227',belt:'#e0b04a'},{}); z.hostile=false; z.facing=Math.PI; z.h.handR.add(weaponSword('#cfd3d6','#e0b04a')); z.h.handL.add(weaponSword('#cfd3d6','#e0b04a'));
  am.spect=spawnSpect(am,[{tunic:'#7a3a4a',pants:'#3a3028',skin:'#e0ad86',hat:'wrap',hatC:'#8a5a32',belt:'#c9a227'},{tunic:'#5a3a5a',pants:'#4a3d30',skin:'#d9a27a',hat:'wrap',hatC:'#c8b088',belt:'#6a4426'}],6);
  const tr=DUELS.train, u=spawnFoe(tr,SCY[2],{scale:0.95}); u.hostile=false; u.h.handR.add(woodSword()); tr.spect=[];
  // bonfires by the arenas: rest refills flasks, the hero comes back here after a lost duel
  DUELS.spar.bonfire=DUELS.fist.bonfire=DUELS.train.bonfire={x:CAMP.x-42,z:CAMP.z-97}; DUELS.amazon.bonfire={x:CAMP.x+72,z:CAMP.z+52}; DUELS.persian.bonfire={x:DUELS.persian.arena.x-8,z:DUELS.persian.arena.z+14};
  for(const k of ['spar','amazon']){ const b=DUELS[k].bonfire; addFire(b.x,b.z,0.35,{pit:true}); }
})();
function foeReset(e){ const c=e.dcfg; e.hp=e.maxHp; e.cstate='wait'; e.t=0; e.atk=null; e.called=false; e.dead=false; if(c.shield) foeShield(e,true); e.pos.set(e.home.x,0,e.home.z); e.kb.set(0,0,0); if(e.ring) e.ring.visible=false; e.hostile=!!c.lethal; }
function startDuel(c){ c=c||DUELS.persian; const e=c.foe; if(!e||e.dead||e.cstate!=='wait') return; foeReset(e); e.cstate=c.train?'circle':'intro'; e.t=0; e.cd=1.2; e.hostile=true;
  D.ng=c.lethal||c.train?0:Math.min(5,c.won||0); D.dmgMul=1+0.2*D.ng; e.maxHp=Math.round(c.hp*(1+0.35*D.ng)); e.hp=e.maxHp; P.lock=e; if(c.train){ D.trainType=D.trainType||'thrust'; TS.p=TS.b=TS.d=TS.m=0; trainHud.hidden=false; }
  D.on=true; D.cfg=c; D.foe=e; D.spect=c.spect||[]; G.duelOn=true; D.phase=1; D.post=0; D.sand=false; D.blockedRow=0; D.blindT=0; P.kb.set(0,0,0);
  if(!c.lethal) P.hp=100; P.archer=false; if(P.drawing){ P.drawing=false; aimLine.visible=false; } P.block=false;
  showWeapon();
  const A=c.arena, a=Math.atan2(P.pos.x-A.x,P.pos.z-A.z), r0=c.ringOut?A.R*0.38:Math.min(5.5,A.R-2); P.pos.set(A.x+Math.sin(a)*r0,0,A.z+Math.cos(a)*r0); e.pos.set(A.x-Math.sin(a)*r0,0,A.z-Math.cos(a)*r0); e.facing=a; P.heading=a+Math.PI;
  if(c.key==='persian') G.squad.forEach((s,k)=>{ s.mode='hold'; const b=a+(k-1)*0.35; s.hold={x:A.x+Math.sin(b)*(A.R+6),z:A.z+Math.cos(b)*(A.R+6)}; s.holdFace=b+Math.PI; });
  if(c.train){ banner('Тренування','Клавіші 1–6: яку атаку відпрацьовувати, 7: із затримкою. Вийди з кола, щоб завершити',4); return; }
  banner(c.bannerT,(D.ng?'Виклик+ '+D.ng+': сильніший, швидший, із затримками ударів. ':'')+c.bannerS,3.5); crowd('cheer');
  lines(c.intro); shout(100,'o',0.5,0.1); FEAT.beat(2.6,'intro'); FEAT.crowdStart();
  if(!G.duelTut&&c.tells!=='none'){ G.duelTut=true; setTimeout(()=>toast('Червоне коло: блокуй (ПКМ) в останню мить, щоб парирувати'),4500); setTimeout(()=>toast('Фіолетове: не заблокуєш, ухиляйся (C)'),8500); setTimeout(()=>toast('Смуга під його життям: рівновага. Повна, і він відкритий: E'),12500); } }
function duelEnd(){ const wasTrain=D.cfg&&D.cfg.train; if(D.crowd&&D.crowd.length) setTimeout(crowdGo,5000); D.beat=null; D.on=false; G.duelOn=false; P.block=false; P.kb.set(0,0,0); D.blindT=0; P.lock=null; showWeapon(); if(wasTrain) trainHud.hidden=true;
  if(D.cfg&&D.cfg.key==='persian'&&G.squad.length&&!['camp','talk','mount'].includes(G.phase)) squadFollow(); duelHudUpdate(); }
const LOSE_LINES={persian:['Ляж і дивись у небо, скіфе. Іншим разом не пощаджу.','Слабко. Повертайся, коли навчишся тримати акінак.'],
  spar:['Ти дивишся на меч, а треба на плечі. Плечі кажуть, куди піде удар.','Не поспішай. Хай він ударить першим, а ти зустрінь.'],
  fist:['Ха! Земля м\'яка, Аргісе? Тримайся центру кола.','Ноги, Аргісе, ноги! Хто стоїть на краю, той летить.'],
  amazon:['Повільно, скіфе. Мої мечі вже двічі були в тебе на горлі.','Не махай наосліп: я ухиляюся від кожного довгого замаху. Бий після моїх ударів.'],
  train:['','']};
FEAT.duelLose=function(why){ const c=D.cfg, e=D.foe; if(c.train){ P.hp=100; trainMsg('Тренування: здоров\'я відновлено','#9fd0ff'); return; } c.lost=(c.lost||0)+1; duelEnd(); clipOn(P.h,'Death',{dur:1.3,ts:1}); G.slow=0.8; crowd('cheer'); setTimeout(()=>{ fadeEl.style.opacity=1; },500);
  lines([[c.who.split(' ').pop(),LOSE_LINES[c.key][c.lost%2],3.8]]);
  setTimeout(()=>{ fadeEl.style.opacity=0; P.hp=100; P.dead=false; const A=c.arena, a=Math.atan2(P.pos.x-A.x,P.pos.z-A.z); P.pos.set(A.x+Math.sin(a)*(A.R+3.5),0,A.z+Math.cos(a)*(A.R+3.5)); foeReset(e); clipOff(P.h);
    const bf=c.bonfire; if(bf){ P.pos.set(bf.x+2,0,bf.z+1.5); } P.flask=P.flaskMax; P.fst=100; P.rally=0; P.exh=false; toast(why||(c.key==='persian'?'Поразка. Аргіс отямився біля вогнища':'Програв. Аргіс відпочив біля вогнища: можна ще раз'),c.key==='persian'); },1800);
  if(c.key==='persian') addWill(-3,'програв двобій'); };
function duelWin(e){ const c=e.dcfg; c.won=(c.won||0)+1; duelEnd(); D.beat={t:2.4,max:2.4,kind:'win',side:1}; D.winCam=e; G.slow=1.4; crowd(c.key==='persian'?'groan':'cheer');
  if(c.key==='persian'){ G.duel='won'; G.champBlade=true; addWill(15,'переміг безсмертного'); hitRes('morale',10); banner('Безсмертний упав','Акінак Аршами тепер твій: удари сильніші',4); setTimeout(()=>bark('Аргіс',LINE('melee-souls.arhis.05'),3),1500);
    for(const s of c.spect) s.job='flee'; setTimeout(()=>{ for(const s of c.spect) removeEnt(s); c.spect=[]; },9000); return; }
  e.cstate='yield'; e.t=0; e.hostile=false; P.hp=100;
  if(D.ng){ c.ngBest=Math.max(c.ngBest||0,D.ng); addWill(4,'Виклик+ '+D.ng); banner('Виклик+ '+D.ng+' пройдено',c.who+' визнає твою силу. Наступний виклик буде ще важчим',4); return; }
  if(c.key==='veteran'){ setOpt('vet','done'); P.flaskMax=4; P.flask=4; addWill(8,'вистояв проти старого Савмака'); banner('Шрам ветерана','Савмак віддав тобі свою флягу: тепер чотири ковтки кумису',4.5); lines([['Савмак',LINE('melee-souls.savmak.01'),4.6]]); return; }
  if(c.key==='amazon'){ G.sauro=true; addWill(10,'здобув повагу савроматок'); banner('Савроматки з вами','Аміта визнала Аргіса: її вершниці підуть з родом проти персів',4.5); lines([['Аміта',LINE('melee-souls.amita.04'),4.2]]); return; }
  if(c.key==='spar'){ if(c.won===1){ G.trained=true; addWill(6,'переміг наставника'); banner('Наставник задоволений','Парирувати легше, сили в бою відновлюються швидше',4); }
    lines([['Скопасій',c.won===1?LINE('melee-souls.skopasii.04'):LINE('melee-souls.skopasii.05'),4.2]]); }
  else { if(c.won===1){ G.fistWin=true; addWill(5,'поборов Тавра'); banner('Тавр визнає силу','Аргіс найдужчий у роді: менше шкоди від ударів',4); }
    lines([['Тавр',c.won===1?LINE('melee-souls.tavr.04'):LINE('melee-souls.tavr.05'),3.8]]); } }
FEAT.onKill=function(e){ if(e.champ&&e.dcfg&&e.dcfg.key==='persian'){ duelWin(e); const r=e.dcfg.ring; setTimeout(()=>scene.remove(r),20000); } };

function foeDown(e,dmg){ const c=e.dcfg; if(c.train){ return false; } e.hp-=dmg; if(e.hp>0) return false; e.hp=0; if(c.lethal) killEnt(e); else duelWin(e); return true; }
FEAT.champHit=function(e,dmg,fx,fz,src,proj){
  const c=e.dcfg;
  if(src!=='player'||!D.on||D.foe!==e||['intro','phase','wait','yield'].includes(e.cstate)) return;
  if(c.weapon==='fists'&&dP(e.pos)>3.1){ floatText(e.pos.x,e.pos.y+2.6,e.pos.z,'Не дістав','block'); return; }
  const heavy=proj&&proj.guardBreak, a=Math.atan2(fx-e.pos.x,fz-e.pos.z), front=Math.abs(angDiff(e.facing,a))<1.2, hy=e.pos.y+2.8;
  if(e.cstate==='evade'){ floatText(e.pos.x,hy,e.pos.z,'Ухилилась','block'); return; }
  if(c.train){ trainHitFb(e,dmg,front); return; }
  if(c.counter&&front&&e.cstate==='circle'&&!heavy&&Math.random()<c.counter[D.phase]){ sfx.block(); sparkBurst(e.pos.x+Math.sin(e.facing)*0.7,e.pos.y+1.4,e.pos.z+Math.cos(e.facing)*0.7,12,1,0.9,0.5,4); floatText(e.pos.x,hy,e.pos.z,'Відбив і контратакує!','block'); P.hitStun=0.45; P.strikeT=-1; startAtk(e,'thrust',0.5); return; }
  if(e.cstate==='stun'&&dP(e.pos)<3.6){ critHit(e,'riposte',heavy); return; }
  const behind=Math.abs(angDiff(e.facing,a))>2.3;
  if(behind&&['circle','recover','atk'].includes(e.cstate)&&!(e.atk&&e.atk.stage==='run')&&G.clock>(e.bsCd||0)&&dP(e.pos)<3.2){ critHit(e,'backstab',heavy); return; }
  const open=['recover','broken','stun'].includes(e.cstate)||!front;
  let post=0;
  if(e.cstate==='broken'){ dmg*=1.5; }
  else if(!open&&!e.noShield&&c.shield){
    if(heavy&&curWeap().shieldBreak){ post=60; dmg*=0.6; floatText(e.pos.x,hy+0.4,e.pos.z,'Сагаріс трощить щит','heavy'); }
    else if(heavy){ post=30; dmg*=0.25; sparkBurst(e.pos.x+Math.sin(e.facing)*0.6,e.pos.y+1.3,e.pos.z+Math.cos(e.facing)*0.6,14,1,0.8,0.4,5); floatText(e.pos.x,hy,e.pos.z,'Щит тріщить','block'); G.shake=Math.max(G.shake,0.35); D.blockedRow=0; }
    else { dmg=0; post=3; D.blockedRow++; sfx.block(); sparkBurst(e.pos.x+Math.sin(e.facing)*0.6,e.pos.y+1.3,e.pos.z+Math.cos(e.facing)*0.6,6,0.9,0.9,1,3); floatText(e.pos.x,hy,e.pos.z,'Щит','block'); P.fst=Math.max(0,P.fst-6);
      if(D.blockedRow>=3&&e.cstate!=='atk'){ D.blockedRow=0; startAtk(e,'bash',0.5); bark(c.who.split(' ').pop(),c.key==='persian'?LINE('melee-souls.npc.01'):LINE('melee-souls.npc.02'),2.4); } } }
  else if(!open){
    if(!heavy&&Math.random()<(c.weapon==='fists'?(D.phase===1?0.3:0.45):(D.phase===3?0.55:D.phase===2?0.4:0.2))+(P.stance===1?0.15:0)&&e.cstate!=='atk'){ dmg=0; post=4; sfx.block(); floatText(e.pos.x,hy,e.pos.z,c.weapon==='fists'?'Закрився':'Відбив','block'); if(Math.random()<0.5) startAtk(e,'thrust',0.6); }
    else post=heavy?20:7; }
  else { post=heavy?16:6; dmg*=1.25; if(!front) floatText(e.pos.x,hy+0.4,e.pos.z,'Збоку!','info'); }
  if(c.weapon==='fists'){ const kx=e.pos.x-P.pos.x, kz=e.pos.z-P.pos.z, kl=Math.hypot(kx,kz)||1, k=dmg<=0?0.8:heavy?7:2.4; e.kb.x+=kx/kl*k; e.kb.z+=kz/kl*k; }
  post*=curWeap().post*STANCE[P.stance].post*(c.poise||1);
  if(dmg<=0){ D.post=Math.min(100,D.post+post); checkBreak(e); return; }
  dmg=Math.round(dmg); const before=e.hp; e.flash=1; e.hurtShown=true; D.post=Math.min(100,D.post+post); FEAT.onDeal(dmg);
  sparkBurst(e.pos.x,hy-0.6,e.pos.z,c.weapon==='fists'?4:8,1,0.75,0.35,4); floatText(e.pos.x,hy,e.pos.z,String(dmg),heavy||dmg>=28?'heavy':''); P.lastDealt=G.time;
  if(c.weapon!=='akinak'){ tone('sine',c.weapon==='wood'?520:140,c.weapon==='wood'?380:70,0.08,0.12); }
  if(heavy) crowd(c.key==='persian'?'groan':'cheer');
  FEAT.foeHitReact(e);
  if(foeDown(e,dmg)) return;
  if(before>e.maxHp*0.6&&e.hp<=e.maxHp*0.6) toPhase(e,2); else if(before>e.maxHp*0.25&&e.hp<=e.maxHp*0.25) toPhase(e,3); else checkBreak(e); };
function checkBreak(e){ if(D.post>=100&&e.cstate!=='broken'&&e.cstate!=='phase'){ e.cstate='broken'; e.t=0; e.atk=null; D.post=0; if(e.ring) e.ring.visible=false; G.slow=0.5; floatText(e.pos.x,e.pos.y+3.4,e.pos.z,'Відкритий!','heavy'); tone('sine',600,1200,0.25,0.1); crowd('groan'); } }
function toPhase(e,n){ const c=e.dcfg; D.phase=n; FEAT.beat(2.2,'phase'); FEAT.crowdPhase(n); e.cstate='phase'; e.t=0; e.atk=null; D.post=0; if(e.ring) e.ring.visible=false; G.slow=0.9; shout(90,'a',0.8,0.14); crowd('cheer');
  const q=n===2?c.p2:c.p3; banner(q[0],q[1],4); lines([q[2]]);
  if(n===2&&c.shield){ foeShield(e,false); const sh=new T3.Mesh(new T3.CylinderGeometry(0.45,0.45,0.06,14),mat(c.key==='spar'?'#8a6a3e':'#b08a4a')); sh.position.set(e.pos.x+Math.cos(e.facing)*1.5,groundH(e.pos.x,e.pos.z)+0.05,e.pos.z-Math.sin(e.facing)*1.5); sh.rotation.x=0.1; scene.add(sh); setTimeout(()=>scene.remove(sh),c.lethal?60000:8000); } }
function execute(e){ if(!e||!D.on||D.foe!==e||e.cstate!=='broken'||dP(e.pos)>3.4) return false; const c=e.dcfg; let dmg=Math.round(e.maxHp*0.22*(G.champBlade&&c.weapon==='akinak'?1.25:1));
  P.heading=Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z); P.strikeT=0; P.struck=true; P.strikeCd=0.9; FEAT.swingArc(true); FEAT.heroCrit(); FEAT.beat(1.4,'exec'); G.slow=1.1; G.hitstop=0.15; G.shake=Math.max(G.shake,0.7); shout(130,'a',0.35,0.12);
  const before=e.hp; e.flash=1; sparkBurst(e.pos.x,e.pos.y+1.6,e.pos.z,30,1,0.6,0.25,7); floatText(e.pos.x,e.pos.y+3.4,e.pos.z,c.finisher+' · '+dmg,'heavy'); sfx.hit(); crowd(c.key==='persian'?'groan':'cheer');
  const kk=c.weapon==='fists'?16:7; e.kb.x+=Math.sin(P.heading)*kk; e.kb.z+=Math.cos(P.heading)*kk; if(c.weapon==='fists') e.flyT=0.5;
  if(foeDown(e,dmg)) return true;
  e.cstate='recover'; e.t=0; e.rec=1.2;
  if(before>e.maxHp*0.6&&e.hp<=e.maxHp*0.6) toPhase(e,2); else if(before>e.maxHp*0.25&&e.hp<=e.maxHp*0.25) toPhase(e,3); return true; }
FEAT.execute=()=>execute(D.foe);
function startAtk(e,type,windMul){ const c=e.dcfg, A=c.A[type]; if(!A) type='thrust'; const A2=c.A[type], spd=c.spd[D.phase]; e.cstate='atk'; e.t=0;
  e.atk={type,stage:'wind',wind:A2.wind/spd*(windMul||1),n:type==='combo'?(c.comboN?c.comboN(D.phase):D.phase+1)+(D.ng>1?1:0):1,i:0,delay:0};
  if(!c.train&&['thrust','bash','sweep','combo'].includes(type)&&Math.random()<(D.ng?0.22+0.08*D.ng:D.phase===3?0.2:0.06)){ e.atk.delay=rand(0.35,0.65); }
  if(c.train&&D.trainDelay){ e.atk.delay=rand(0.3,0.6); }
  if(type==='feint'){ e.atk.fakeCol=c.A.thrust.col; e.atk.fakeSign='Блок'; e.atk.wind=0.45/spd; e.atk.real=0.36/spd; e.atk.delay=0; }
  if(type==='sand') D.sand=true;
  D.seen[c.key+type]=(D.seen[c.key+type]||0)+1; }
function chooseAtk(e,dist){ const c=e.dcfg, ph=D.phase, r=Math.random();
  if(c.train) return D.trainType;
  if(P.stance===2&&r<0.3&&dist<4.5) return c.A.grab&&r<0.15?'grab':(ph>=2&&r<0.2?'feint':'bash');
  if(dist>8) return c.far(ph);
  if(c.sand&&ph===3&&!D.sand&&dist<6) return 'sand';
  if(c.ringOut){ const A=c.arena, pe=Math.hypot(P.pos.x-A.x,P.pos.z-A.z); if(pe>A.R-2.2&&r<0.5) return ph>=2&&r<0.3?'grab':'bash'; if(dist>4.5) return 'charge'; }
  const blockingLong=P.block&&P.blockT>0.9; if(blockingLong) return ph>=2&&r<0.5?'feint':'bash';
  let acc=0; for(const q of c.table[ph]){ acc+=q[1]; if(r<acc) return q[0]; } return 'thrust'; }
function pushHero(e,amt){ const dx=P.pos.x-e.pos.x, dz=P.pos.z-e.pos.z, l=Math.hypot(dx,dz)||1; P.kb.x+=dx/l*amt*2.2; P.kb.z+=dz/l*amt*2.2; }
function landHit(e,A,type){ const c=e.dcfg, dx=P.pos.x-e.pos.x, dz=P.pos.z-e.pos.z, dist=Math.hypot(dx,dz), toA=Math.atan2(dx,dz);
  const inArc=A.arc>6||Math.abs(angDiff(e.facing,toA))<A.arc;
  if(dist>A.range+0.3||!inArc) return 'miss';
  if(A.jump&&P.air){ floatText(P.pos.x,P.pos.y+3,P.pos.z,'Перестрибнув!','info'); D.post=Math.min(100,D.post+12); checkBreak(e); return 'evade'; }
  if(P.dodgeT>0||P.iframes>0.05){ if(c.train) trainFb('dodge',G.clock-(P.dodgeAt||0),0,e); floatText(P.pos.x,P.pos.y+3,P.pos.z,'Ухилився!','info'); D.post=Math.min(100,D.post+10); G.slow=Math.max(G.slow,0.25); checkBreak(e); return 'evade'; }
  if(type==='sand'){ D.blindT=2.6; floatText(P.pos.x,P.pos.y+3,P.pos.z,'Пісок в очі!','hurt'); addFear(8); return 'hit'; }
  const dmg=Math.round(A.dmg*c.dmg*D.dmgMul*(c.train?0.3:1));
  if(c.train&&!P.block){ trainMiss(e,A); }
  const blocked=P.block, ok=hurtPlayer(dmg,type==='combo'?6:12,e.pos.x,e.pos.z,{src:e,unblockable:!!A.unb});
  if(A.push){ if(ok&&!(P.block&&!A.unb&&blocked)) pushHero(e,A.push); else if(blocked) pushHero(e,A.push*0.35); }
  if(ok&&A.grab&&!P.block){ P.guardT=1.0; floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'Кинув!','hurt'); G.shake=Math.max(G.shake,0.6); noise(0.3,200,80,1,0.3); }
  if(ok) crowd(c.key==='persian'?'cheer':'groan'); return 'hit'; }
FEAT.duelBlock=function(dmg,fx,fz,o){ const e=o.src; if(!P.block) return false;
  const a=Math.atan2(fx-P.pos.x,fz-P.pos.z); if(Math.abs(angDiff(P.heading,a))>1.6) return false;
  if(o.unblockable){ if(c0train()) trainMsg('Цю атаку не заблокуєш: ухиляйся (C)'+(e.atk&&e.atk.type==='sweep'?' або стрибай':''),'#ff6a5a'); P.block=false; P.guardT=0.8; floatText(P.pos.x,P.pos.y+3,P.pos.z,'Захист пробито','hurt'); sfx.block(); G.shake=Math.max(G.shake,0.5); return false; }
  const sx=P.pos.x+Math.sin(P.heading)*0.6, sz=P.pos.z+Math.cos(P.heading)*0.6, mid=e.atk&&e.atk.type==='combo'&&e.atk.i<e.atk.n-1;
  const PW=parryWin(); if(c0train()) trainFb('block',P.blockT,PW,e);
  if(P.blockT<PW){ G.hitstop=0.12; G.slow=0.5; P.shieldKick=-0.6; FEAT.heroParry(); FEAT.beat(0.55,'parry'); floatText(P.pos.x,P.pos.y+3.2,P.pos.z,e.dcfg.weapon==='fists'?'Зустрічний!':'Парирування!','heavy'); sparkBurst(sx,P.pos.y+1.3,sz,18,1,0.85,0.4,5); tone('square',1400,700,0.12,0.12); shout(140,'a',0.2,0.07);
    D.post=Math.min(100,D.post+(mid?14:28)); P.fst=Math.min(100,P.fst+10); crowd(e.dcfg.key==='persian'?'groan':'cheer');
    if(!mid){ e.cstate='stun'; e.t=0; e.atk=null; if(e.ring) e.ring.visible=false; if(e.dcfg.weapon==='fists'){ const kx=e.pos.x-P.pos.x, kz=e.pos.z-P.pos.z, kl=Math.hypot(kx,kz)||1; e.kb.x+=kx/kl*3; e.kb.z+=kz/kl*3; } }
    checkBreak(e); return true; }
  const cost=dmg*1.6/(e.dcfg.dmg||1)*(e.dcfg.weapon==='fists'?1.3:1)*STANCE[P.stance].blockCost; if(P.fst<cost){ P.fst=0; P.block=false; P.guardT=0.9; floatText(P.pos.x,P.pos.y+3,P.pos.z,'Сили скінчились','hurt'); G.shake=Math.max(G.shake,0.5); return false; }
  P.fst-=cost; P.fstT=0.8; D.post=Math.min(100,D.post+4); P.shieldKick=1; P.recoilT=0.28; G.shake=Math.max(G.shake,0.18); sparkBurst(sx,P.pos.y+1.3,sz,8,0.9,0.9,1,3); sfx.block(); floatText(P.pos.x,P.pos.y+3,P.pos.z,'Блок','block'); P.pos.x-=Math.sin(a)*0.3; P.pos.z-=Math.cos(a)*0.3; return true; };
const POSES={
  thrust:(p,k)=>{ p.aRx=lerp(-0.2,0.75,k); p.bz=-0.25*k; }, slash:(p,k,a)=>{ p.aRx=lerp(-0.4,-2.5,k); p.aRz=-0.5; p.uy=(a.i%2?0.5:-0.5)*k; },
  bash:(p,k)=>{ p.aLx=lerp(-0.9,-1.7,k); p.ux=-0.25*k; }, sweep:(p,k)=>{ p.aRx=-1.6; p.aRz=-1.2*k; p.uy=1.4*k; p.by=-0.15*k; }, charge:p=>{ p.aRx=0.4; p.aLx=0.4; p.ux=0.35; },
  throw:(p,k)=>{ p.aRx=lerp(-1,-3.0,k); p.uy=-0.5*k; p.ux=-0.15*k; }, sand:(p,k)=>{ p.lL=-1.5; p.lR=-0.2; p.by=-0.42*k; p.ux=0.6*k; p.aLx=-0.6; },
  punch:(p,k)=>{ p.aRx=lerp(-1.2,-1.6,k); p.aRz=lerp(0,0.3,k); p.uy=-0.5*k; p.aLx=-1.3; p.aLz=0.3; p.ux=0.1; },
  hook:(p,k,a)=>{ const s=a.i%2?1:-1; p.aRx=-1.4; p.aLx=-1.4; p.uy=s*0.7*k; p.aRz=s>0?-0.8*k:0; p.aLz=s<0?0.8*k:0; },
  shove:(p,k)=>{ p.aLx=lerp(-0.6,-1.5,k); p.aRx=lerp(-0.6,-1.5,k); p.ux=-0.2*k; },
  grab:(p,k)=>{ p.aLx=-1.3; p.aRx=-1.3; p.aLz=0.9*k; p.aRz=-0.9*k; p.ux=0.3*k; p.by=-0.12*k; } };
FEAT.champ=function(e,dt){
  const c=e.dcfg, A0=c.arena, p=basePose(), dx=P.pos.x-e.pos.x, dz=P.pos.z-e.pos.z, dist=Math.hypot(dx,dz)||0.01, toA=Math.atan2(dx,dz); e.t+=dt;
  const active=D.on&&D.foe===e, spd=c.spd[active?D.phase:1]; let mvx=0,mvz=0,sp=0;
  const ring=(on,k,col)=>{ if(!e.ring) return; if(c.tells==='none') on=false; e.ring.visible=on; if(on){ e.ring.scale.setScalar(k); e.ring.material.color.set(col); e.ring.material.opacity=0.85; } };
  if(!active&&!['wait','yield'].includes(e.cstate)) e.cstate='wait';
  if(active&&e.cstate!=='broken'&&e.cstate!=='atk') D.post=Math.max(0,D.post-dt*(e.cstate==='circle'?5:2));
  if(c.weapon==='fists'){ p.aRx=-1.3; p.aLx=-1.4; p.aLz=0.3; p.aRz=-0.3; }
  switch(e.cstate){
    case 'wait': if(dist<12) e.facing=turnTo(e.facing,toA,2*dt); if(c.weapon!=='fists') p.aLx=-0.9; else { p.aRx=-0.5; p.aLx=-0.5; p.aLz=0.1; p.aRz=-0.1; }
      if(dist<(c.lethal?28:9)&&!e.called&&G.state==='play'&&!P.dead&&!P.mounted){ e.called=true; bark(c.who.split(' ').pop(),c.key==='persian'?LINE('melee-souls.npc.03'):c.key==='spar'?LINE('melee-souls.npc.04'):LINE('melee-souls.npc.05'),4); }
      if(dist>14) e.called=false;
      { const bx=e.home.x-e.pos.x, bz=e.home.z-e.pos.z, bl=Math.hypot(bx,bz); if(bl>0.6){ mvx=bx/bl; mvz=bz/bl; sp=2.2; } } ring(false); break;
    case 'yield': p.lL=-1.5; p.lR=-0.2; p.by=-0.45; p.ux=0.4; p.aRx=-2.6; p.aLx=-0.3; e.facing=turnTo(e.facing,toA,2*dt); if(e.t>3){ foeReset(e); } ring(false); break;
    case 'intro': e.facing=turnTo(e.facing,toA,3*dt); p.aRx=-2.6; p.aLx=c.weapon==='fists'?-2.6:-0.9; p.by=Math.sin(e.t*6)*0.05; if(e.t>3.2){ e.cstate='circle'; e.t=0; e.cd=0.8; } ring(false); break;
    case 'phase': p.aRx=-2.8; p.aLx=-2.8; p.aLz=0.4; p.aRz=-0.4; p.ux=-0.2; if(Math.random()<dt*20) sparks.emit(e.pos.x+rand(-0.5,0.5),e.pos.y+rand(0.5,2.2),e.pos.z+rand(-0.5,0.5),0,rand(1,2),0,0.5,1,0.4,0.2,0); if(e.t>2.2){ e.cstate='circle'; e.t=0; e.cd=0.5; } ring(false); break;
    case 'circle':{ e.facing=turnTo(e.facing,toA,3.2*dt*spd); if(c.weapon!=='fists') p.aLx=-0.9; const want=c.want[D.phase], side=Math.sin(e.t*0.7+e.phase)>0?1:-1;
      let tx=dx/dist*(dist-want)*0.7+Math.cos(toA)*side*0.7, tz=dz/dist*(dist-want)*0.7-Math.sin(toA)*side*0.7;
      if(c.ringOut){ const ex=e.pos.x-A0.x, ez=e.pos.z-A0.z, el=Math.hypot(ex,ez); if(el>A0.R*0.55){ tx-=ex/el*0.9; tz-=ez/el*0.9; } }
      const ml=Math.hypot(tx,tz)||1; sp=Math.min(3.2*spd,ml*2.2); mvx=tx/ml; mvz=tz/ml;
      e.cd-=dt; if(e.cd<=0&&(dist<(c.weapon==='fists'?3.4:5.2)||dist>(c.weapon==='fists'?4.5:8)||c.train)&&!P.dead) startAtk(e,chooseAtk(e,dist)); ring(false); break; }
    case 'evade':{ const ax=e.pos.x-P.pos.x, az=e.pos.z-P.pos.z, al=Math.hypot(ax,az)||1; mvx=ax/al; mvz=az/al; sp=9; p.ux=-0.3; p.lL=-0.6; p.by=-0.15; e.facing=turnTo(e.facing,toA,6*dt); if(Math.random()<dt*40) smoke.emit(e.pos.x,e.pos.y+0.2,e.pos.z,rand(-1,1),0.5,rand(-1,1),0.5,0.8,0.68,0.52,0); if(e.t>0.32){ startAtk(e,'thrust',0.55); } ring(false); break; }
    case 'atk':{ const a=e.atk, A=c.A[a.type];
      if(a.stage==='wind'){ const W=a.wind+(a.delay||0), hold=a.wind*0.72, te=a.delay?(e.t<hold?e.t:e.t<hold+a.delay?hold:e.t-a.delay):e.t, k=clamp(te/a.wind,0,1);
        if(a.type!=='charge') e.facing=turnTo(e.facing,toA,(a.type==='thrust'?3:4.5)*dt);
        const col=a.fakeCol||A.col, white=(W-e.t)<0.2&&!A.unb&&a.type!=='javelin';
        ring(true,(a.type==='sweep'?A.range*2.1:3.6)*(1.6-0.9*k),white?'#ffffff':col);
        (POSES[A.pose]||POSES.thrust)(p,k,a);
        if(a.type==='feint'&&e.t>=W&&!a.switched){ a.switched=true; a.fakeCol=null; a.fakeSign=null; e.t=0; a.wind=a.real; a.type='bash'; shout(110,'o',0.2,0.06); break; }
        if(e.t>=W){ a.stage='hit'; e.t=0;
          if(a.type==='charge'){ a.stage='run'; shout(95,'a',0.5,0.1); break; }
          if(a.type==='knives'){ for(const off of [-0.16,0,0.16]){ const an=toA+off; spawnArrow('enemy',e.pos.x+Math.sin(an),e.pos.y+1.6,e.pos.z+Math.cos(an),Math.sin(an),Math.cos(an),34,Math.round(A.dmg*c.dmg*D.dmgMul)); } noise(0.15,1500,3000,1,0.15); }
          else if(a.type==='javelin'){ const tt=dist/30, tx=P.pos.x+P.vx*tt*0.7, tz=P.pos.z+P.vz*tt*0.7, ax=tx-e.pos.x, az=tz-e.pos.z, al=Math.hypot(ax,az)||1; spawnArrow('enemy',e.pos.x+ax/al,e.pos.y+1.8,e.pos.z+az/al,ax/al,az/al,30,Math.round(14*c.dmg*D.dmgMul)); const pr=projectiles[projectiles.length-1]; pr.g.scale.set(2.2,2.2,2.6); pr.duel=true; noise(0.2,500,1500,1,0.2); }
          else { if(c.weapon==='fists') noise(0.08,300,120,1,0.2); else noise(0.12,700,1800,1.2,0.2);
            if(a.type==='sweep'){ e.spinT=0.4; for(let i=0;i<24;i++){ const an=i/24*TAU; smoke.emit(e.pos.x+Math.sin(an)*3,e.pos.y+0.3,e.pos.z+Math.cos(an)*3,Math.sin(an)*3,0.5,Math.cos(an)*3,0.6,0.8,0.68,0.5,0); } }
            if(a.type==='combo'||a.type==='thrust'||a.type==='grab'){ const st=c.weapon==='fists'?0.8:1.2, mn=c.weapon==='fists'?1.5:2; e.pos.x+=dx/dist*Math.min(st,Math.max(0,dist-mn)); e.pos.z+=dz/dist*Math.min(st,Math.max(0,dist-mn)); }
            if(a.type==='sand'){ for(let i=0;i<30;i++) smoke.emit(e.pos.x+Math.sin(e.facing)*0.8,e.pos.y+1.4,e.pos.z+Math.cos(e.facing)*0.8,Math.sin(e.facing)*rand(5,9)+rand(-1.5,1.5),rand(0,1.5),Math.cos(e.facing)*rand(5,9)+rand(-1.5,1.5),rand(0.5,0.9),0.78,0.64,0.42,2); }
            if(e.cstate==='atk') landHit(e,A,a.type); }
          if(e.cstate!=='atk') break;
          if(a.type==='combo'&&++a.i<a.n){ a.stage='wind'; a.wind=A.next/spd; e.t=0; break; }
          e.atkN=(e.atkN||0)+1; e.tired=!!(c.fatigue&&e.atkN%c.fatigue===0);
          e.cstate='recover'; e.t=0; e.rec=e.tired?2.3:c.train?1.3:A.rec*(D.phase===3?0.65:D.phase===2?0.8:1)*(P.stance===1?0.9:1)/(1+0.08*(D.ng||0)); if(a.type==='sand'){ startAtk(e,'thrust',0.8); } ring(false); }
      } else if(a.stage==='run'){ e.facing=turnTo(e.facing,toA,1.5*dt); mvx=Math.sin(e.facing); mvz=Math.cos(e.facing); sp=(A.runSpd||9)*spd*(c.weapon==='fists'?0.85:1); e.phase+=dt*14; walkInto(p,e.phase,1.4); POSES.charge(p); ring(true,2.4,A.col);
        if(dist<1.9){ landHit(e,A,'charge'); if(e.cstate==='atk'){ e.cstate='recover'; e.t=0; e.rec=A.rec; ring(false); } }
        else if(e.t>(A.runT||2.4)){ if(A.runT){ landHit(e,Object.assign({},A,{range:A.range+0.8}),'charge'); } if(e.cstate==='atk'){ e.cstate='recover'; e.t=0; e.rec=0.8; ring(false); } } }
      break; }
    case 'recover': p.aRx=-0.3; p.ux=0.25; p.aLx=-0.3; p.by=-0.05; if(e.tired){ p.ux=0.6; p.by=-0.15; p.aLx=-0.9; if(!e.tiredShown){ e.tiredShown=true; floatText(e.pos.x,e.pos.y+3,e.pos.z,'Задихався!','info'); } } else e.tiredShown=false; if(e.t>=e.rec){ e.cstate='circle'; e.t=0; e.cd=rand(0.5,1.2)/spd; } ring(false); break;
    case 'stun': p.ux=-0.35; p.aRx=-0.2; p.aLx=-0.4; p.bz=Math.sin(G.clock*9)*0.1; if(Math.random()<dt*8) sparks.emit(e.pos.x+rand(-0.3,0.3),e.pos.y+2.8,e.pos.z+rand(-0.3,0.3),0,0.4,0,0.4,1,0.9,0.4,0); if(e.t>1.0){ e.cstate='recover'; e.t=0; e.rec=0.2; } ring(false); break;
    case 'broken': p.lL=-1.5; p.lR=-0.2; p.by=-0.45; p.ux=0.55; p.aRx=-0.2; p.aLx=-0.2; if(Math.random()<dt*10) sparks.emit(e.pos.x+rand(-0.3,0.3),e.pos.y+2.2,e.pos.z+rand(-0.3,0.3),0,0.5,0,0.5,1,0.85,0.3,0);
      ring(true,2.6,'#f2c040'); if(e.t>2.6){ e.cstate='recover'; e.t=0; e.rec=0.3; ring(false); } break;
  }
  e._mx=mvx*sp; e._mz=mvz*sp; e._sp=sp;
  if(sp){ e.pos.x+=mvx*sp*dt; e.pos.z+=mvz*sp*dt; e.phase+=dt*sp*2.2; if(!(e.atk&&e.atk.stage==='run')) walkInto(p,e.phase,1); }
  if(e.flyT>0){ e.flyT-=dt; p.bx=-0.6; p.ux=-0.4; }
  if(active&&!P.dead&&dist<1.3){ const push=(1.3-dist); P.pos.x+=dx/dist*push*0.7; P.pos.z+=dz/dist*push*0.7; e.pos.x-=dx/dist*push*0.3; e.pos.z-=dz/dist*push*0.3; }
  e.pos.x+=e.kb.x*dt; e.pos.z+=e.kb.z*dt; e.kb.multiplyScalar(Math.exp(-(c.weapon==='fists'?4:7)*dt));
  if(active){ const ox=e.pos.x-A0.x, oz=e.pos.z-A0.z, ol=Math.hypot(ox,oz);
    if(c.ringOut){ if(ol>A0.R+0.3&&e.cstate!=='phase'){ floatText(e.pos.x,e.pos.y+3.2,e.pos.z,'За колом!','heavy'); sparkBurst(e.pos.x,e.pos.y+0.4,e.pos.z,20,0.8,0.68,0.5,4); duelWin(e); } }
    else if(ol>A0.R-0.6){ e.pos.x=A0.x+ox/ol*(A0.R-0.6); e.pos.z=A0.z+oz/ol*(A0.R-0.6); } }
  else pushOut(e.pos,0.6);
  e.pos.y=floorAt(e.pos.x,e.pos.z); FEAT.foeAnim(e,p); applyPose(e.h,p,dt); e.root.position.copy(e.pos); e.root.rotation.y=e.facing; setFlash(e.h,e.flash*0.9,false);
  if(e.ring&&e.ring.visible) e.ring.position.set(e.pos.x,e.pos.y+0.06,e.pos.z); };
FEAT.spectate=function(e,dt){ const A=D.cfg?D.cfg.arena:{x:e.pos.x,z:e.pos.z+1}, p=basePose(); e.facing=turnTo(e.facing,Math.atan2(A.x-e.pos.x,A.z-e.pos.z),1.5*dt); if(e.ring) e.ring.visible=false; if(e.state==='windup') e.state='idle';
  if(e.H){ e.speed=0; animHorse(e.H,dt,0,false); p.lL=-1.2; p.lR=-1.2; } applyPose(e.h,p,dt); e.root.position.copy(e.pos); e.root.rotation.y=e.facing; };
FEAT.duelUpdate=function(dt,real){ duelHudUpdate(); if(!D.on) return; const e=D.foe, c=D.cfg;
  if(!e||(e.dead&&c.lethal)){ duelEnd(); return; }
  D.blindT=Math.max(0,D.blindT-dt);
  if(P.mounted) dismountHorse();
  P.pos.x+=P.kb.x*dt; P.pos.z+=P.kb.z*dt; P.kb.multiplyScalar(Math.exp(-5*dt));
  const A=c.arena, ox=P.pos.x-A.x, oz=P.pos.z-A.z, ol=Math.hypot(ox,oz);
  if(c.train){ if(ol>A.R+1.2){ duelEnd(); foeReset(e); toast('Тренування: парирувань '+TS.p+', блоків '+TS.b+', ухилів '+TS.d+', пропущено '+TS.m); } }
  else if(c.ringOut){ if(ol>A.R+0.3){ floatText(P.pos.x,P.pos.y+3,P.pos.z,'Вилетів з кола!','hurt'); FEAT.duelLose('Аргіс вилетів з кола'); return; } }
  else if(ol>A.R-0.5){ P.pos.x=A.x+ox/ol*(A.R-0.5); P.pos.z=A.z+oz/ol*(A.R-0.5); }
  if(P.archer){ P.archer=false; if(ui.archerTag) ui.archerTag.hidden=true; } };

/* ---------- 12. Combat animation layer: real clips from the character rig, synced to the game timing ---------- */
const CLIPD={}; try{ for(const n in SK.charClips) CLIPD[n]=SK.charClips[n].duration; }catch(err){}
const HITF={Dagger_Attack:0.4,Dagger_Attack2:0.57,Punch:0.44,PickUp:0.46};
const cd=n=>CLIPD[n]||1;
function clipOn(h,name,o){ if(!h||!h.skel||!CLIPD[name]) return null; o=o||{}; h.clip=Object.assign({name,t:0,ts:1,dur:o.dur||cd(name),hold:false,pure:true,fade:0.08},o); h.restart=true; return h.clip; }
function clipOff(h){ if(h) h.clip=null; }
// hero
P.chain=0; P.lastStrikeEnd=-9;
FEAT.heroStrikeClip=function(heavy){ if(P.mounted||!P.h.skel) return; const w=curWeapKey(); let name;
  if(w==='fists') name='Punch'; else if(w==='spear') name='Dagger_Attack'; else if(w==='sagaris'||heavy) name='Dagger_Attack2';
  else { if(G.clock-P.lastStrikeEnd>0.55) P.chain=0; name=['Dagger_Attack','Dagger_Attack2','Dagger_Attack'][P.chain%3]; P.chainMul=P.chain%3===2?1.2:1; P.chain++; }
  if(w==='fists'){ if(G.clock-P.lastStrikeEnd>0.55) P.chain=0; P.chain++; }
  P.hitK=HITF[name]||0.4; clipOn(P.h,name,{ts:cd(name)/P.strikeDur,dur:P.strikeDur}); };
FEAT.heroRoll=function(){ if(P.h.skel) clipOn(P.h,'Roll',{ts:cd('Roll')/0.46,dur:0.46,fade:0.05}); };
FEAT.heroHurt=function(dmg){ if(P.mounted||P.dead||!P.h.skel) return; if(dmg<6) return; P.strikeT=-1; P.charging=false; P.hitStun=0.28; clipOn(P.h,P.h.stance?'RecieveHit_Attacking':'RecieveHit',{ts:1.5,dur:0.42}); };
FEAT.heroCrit=function(){ if(P.h.skel) clipOn(P.h,'Dagger_Attack2',{ts:1.25,dur:0.75}); };
FEAT.heroParry=function(){ if(P.h.skel) clipOn(P.h,'Dagger_Attack2',{ts:2.6,dur:0.32}); };
FEAT.heroAnim=function(){ P.h.stance=!P.mounted&&(D.on||!!P.lock||P.charging||P.block); };
// opponents in a duel
const FOE_CLIP={thrust:'Dagger_Attack',combo:['Dagger_Attack','Dagger_Attack2'],bash:'Punch',feint:'Dagger_Attack',sweep:'Dagger_Attack2',javelin:'Dagger_Attack2',knives:'Dagger_Attack2',sand:'PickUp',grab:'PickUp'};
const _gl=new V();
function glint(e,big){ const h=e.h; try{ h.handR.getWorldPosition(_gl); }catch(err){ _gl.set(e.pos.x,e.pos.y+1.6,e.pos.z); } if(!isFinite(_gl.x)||(_gl.x===0&&_gl.z===0)) _gl.set(e.pos.x,e.pos.y+1.6,e.pos.z);
  for(let i=0;i<(big?18:10);i++) sparks.emit(_gl.x,_gl.y+0.15,_gl.z,rand(-1.6,1.6),rand(-0.4,1.8),rand(-1.6,1.6),rand(0.12,0.28),1.6,1.6,1.7,0);
  if(AC&&!muted) tone('sine',2900,2500,0.16,big?0.05:0.035); }
function dustAt(x,z,n,sp){ const y=groundH(x,z); for(let i=0;i<n;i++) smoke.emit(x+rand(-0.4,0.4),y+0.15,z+rand(-0.4,0.4),rand(-1,1)*(sp||1),rand(0.3,1.1),rand(-1,1)*(sp||1),rand(0.4,0.8),0.8,0.68,0.5,0); }
// anticipation curve: quick backswing, a readable hold, then a fast strike landing on the impact frame
function anticip(f){ return f<0.35?0.55*Math.sin(f/0.35*Math.PI/2):f<0.85?0.55+0.17*((f-0.35)/0.5):0.72+0.28*Math.pow((f-0.85)/0.15,1.6); }
FEAT.foeAnim=function(e,p){ const h=e.h; if(!h||!h.skel) return; h.stance=e.cstate!=='wait'&&e.cstate!=='yield'; const c=e.dcfg, st=e.cstate, a=e.atk;
  let key=st; if(st==='atk'&&a) key+=a.type+a.i+a.stage+(a.switched?'s':'');
  const enter=key!==e._ak; e._ak=key; h.walkDir=1; let bry=0;
  if(st==='atk'&&a&&a.stage==='wind'){
    const W=a.wind+(a.delay||0), hold=a.wind*0.72, te=a.delay?(e.t<hold?e.t:e.t<hold+a.delay?hold:e.t-a.delay):e.t, f=clamp(te/a.wind,0,1), k=Math.sin(f*Math.PI/2);
    const type=a.type, blockable=!(c.A[type]&&c.A[type].unb)&&type!=='javelin'&&type!=='knives'&&type!=='sand';
    let name=FOE_CLIP[type]; if(Array.isArray(name)) name=name[a.i%2]; if(c.weapon==='fists'&&type!=='grab') name='Punch'; if(a.switched) name='Punch';
    if(type==='charge'||type==='grab'){ if(enter) clipOff(h); }
    else { const hf=HITF[name]||0.45; if(enter) clipOn(h,name,{hold:true,ts:1,fade:0.1,keepBody:true}); if(h.clip) h.clip.at=cd(name)*hf*anticip(f); }
    // body language: what the opponent is about to do, readable without any interface
    if(type==='thrust'||(type==='feint'&&!a.switched)){ p.ux=-0.28*k; p.bz=-0.12*k; bry=-0.35*k; }
    else if(type==='combo'){ p.ux=-0.12*k; bry=(a.i%2?0.45:-0.45)*k; }
    else if(type==='bash'||a.switched){ p.by=-0.26*k; p.ux=0.42*k; bry=-0.6*k; if(enter){ dustAt(e.pos.x,e.pos.z,8,1.2); noise(0.1,180,90,1,0.12); } }
    else if(type==='sweep'){ p.by=-0.36*k; p.ux=0.2*k; bry=-1.5*k; if(Math.random()<0.5) dustAt(e.pos.x+Math.sin(G.clock*9)*1.2,e.pos.z+Math.cos(G.clock*9)*1.2,1,2); }
    else if(type==='charge'){ p.by=-0.22*k; p.ux=0.55*k; p.aRx=0.4; p.aLx=0.4; if(Math.random()<0.35){ const bx=e.pos.x-Math.sin(e.facing)*0.6, bz=e.pos.z-Math.cos(e.facing)*0.6; dustAt(bx,bz,2,1.4); } p.lR=Math.sin(G.clock*14)*0.5*k; }
    else if(type==='javelin'||type==='knives'){ p.ux=-0.36*k; bry=-0.7*k; }
    else if(type==='sand'){ if(f>0.5&&Math.random()<0.3){ const hx=e.pos.x+Math.sin(e.facing)*0.6, hz=e.pos.z+Math.cos(e.facing)*0.6; dustAt(hx,hz,2,0.5); } }
    else if(type==='grab'){ p.aLx=-1.25; p.aRx=-1.25; p.aLz=1.1*k; p.aRz=-1.1*k; p.by=-0.3*k; p.ux=0.35*k; }
    // the glint on the blade marks the moment to parry (only blows that can be blocked)
    if(blockable&&c.weapon!=='fists'&&f>=0.8&&!a['gl'+a.i]){ a['gl'+a.i]=true; glint(e,type==='thrust'||type==='feint'); }
    if(a.delay&&e.t>=hold&&e.t<hold+a.delay) p.by+=Math.sin(G.clock*24)*0.012;
  } else if(st==='atk'&&a&&a.stage==='run'){ clipOff(h); p.ux=0.45; }
  else if(st==='recover'||(st==='atk'&&a&&a.stage==='hit')){
    if(enter&&h.clip&&h.clip.hold){ const n=h.clip.name; h.clip.at=null; h.clip.hold=false; h.clip.freeze=false; h.clip.ts=1.15; h.clip.dur=h.clip.t+cd(n)*(1-(HITF[n]||0.45))/1.15; }
    if(e.tired){ p.ux=0.6; p.by=-0.15; }
  } else if(st==='stun'){ if(enter) clipOn(h,'RecieveHit_Attacking',{hold:true,ts:0.7,fade:0.06}); p.bz=-0.1; }
  else if(st==='broken'||st==='yield'){ if(enter) clipOn(h,'PickUp',{hold:true,ts:1.6,freezeAt:cd('PickUp')*0.46/1.6,fade:0.15}); }
  else if(st==='evade'){ if(enter) clipOn(h,'Roll',{ts:cd('Roll')/0.36,dur:0.36,fade:0.05}); bry=Math.PI; }
  else if(enter&&h.clip&&h.clip.hold) clipOff(h);
  // strafing: legs follow the movement, chest stays on the hero
  if(st==='circle'&&(e._sp||0)>0.6&&!h.clip){ const mv=Math.atan2(e._mx,e._mz), rel=angDiff(e.facing,mv);
    if(Math.abs(rel)<1.9){ bry=clamp(rel,-1.15,1.15); } else { bry=clamp(angDiff(e.facing+Math.PI,mv),-1.0,1.0); h.walkDir=-1; } p.uy=-bry*0.75; }
  if(e.spinT>0){ e.spinT-=1/60; bry=(1-Math.max(0,e.spinT)/0.4)*TAU; e._bry=bry; }
  else { e._bry=lerp(e._bry||0,bry,0.25); if(st==='evade') e._bry=bry; }
  p.bry=e._bry;
  if(!h.clip&&h.stance&&st==='circle'){ p.aLx*=0.3; p.aRx*=0.3; } };
// the hero keeps his chest on the locked target while his legs follow the input
FEAT.heroStrafe=function(p){ const h=P.h; if(!h||!h.skel) return; h.walkDir=1; P.sideStep=0;
  if(!P.lock||P.mounted||P.strikeT>=0||P.dodgeT>0||h.clip){ P._bry=lerp(P._bry||0,0,0.3); p.bry=P._bry; return; }
  const inp=readMove(); if(inp.len>0.2&&P.speed>0.4){ const mv=Math.atan2(inp.x,inp.z), rel=angDiff(P.heading,mv), ar=Math.abs(rel);
    if(ar>=0.6&&ar<=2.5){ // side step: body square to the opponent, feet open and close
      P.sideStep=Math.sign(rel); P.ssPh=(P.ssPh||0)+P.speed*0.016*3.4; const s1=Math.sin(P.ssPh*Math.PI*2), lead=P.sideStep;
      p.walk=0; p.lzL=(lead>0?0.32:0.14)*Math.max(0,s1)+0.06; p.lzR=-((lead<0?0.32:0.14)*Math.max(0,-s1)+0.06); p.lL=-0.12; p.lR=-0.12; p.by=-0.05-Math.abs(s1)*0.03; p.bz=0; p.uy=0;
      P._bry=lerp(P._bry||0,0,0.3); p.bry=P._bry; return; }
    if(ar>2.5) h.walkDir=-1; }
  P._bry=lerp(P._bry||0,0,0.3); p.bry=P._bry; };
FEAT.foeHitReact=function(e){ const h=e.h; if(!h||!h.skel) return; if(['circle','recover'].includes(e.cstate)&&!(h.clip&&h.clip.hold)) clipOn(h,'RecieveHit',{ts:1.6,dur:0.36,fade:0.05}); };

/* ---------- 13. Duel camera: lower and tighter, dramatic low angles on key moments ---------- */
const _cm=new V();
FEAT.beat=function(t,kind){ D.beat={t,max:t,kind,side:Math.random()<0.5?-1:1}; };
FEAT.camDuel=function(){ if(!D.on||!D.foe||G.state!=='play') return null; const e=D.foe; _cm.set(lerp(P.pos.x,e.pos.x,0.4),lerp(P.pos.y,e.pos.y,0.4)+1.25,lerp(P.pos.z,e.pos.z,0.4));
  const B=D.beat; if(B&&B.t>0){ const k=Math.sin(Math.min(1,(B.max-B.t)/0.25)*Math.PI/2)*Math.min(1,B.t/0.3);
    return {dm:lerp(0.82,0.55,k),pitch:q=>lerp(Math.min(q,0.24),0.05,k),yawOff:B.side*0.65*k,look:new V(_cm.x,_cm.y+0.3*k,_cm.z),tgtY:-0.5*k}; }
  return {dm:0.8,pitch:q=>Math.min(q,0.26),yawOff:0,look:_cm,tgtY:-0.15}; };

/* ---------- 14. The crowd grows with the fight: more come at each phase and for each Challenge+ level ---------- */
D.crowd=[];
FJOBS.arrive=(e,p,dt)=>{ const fx=e.dest.x-e.pos.x, fz=e.dest.z-e.pos.z, fl=Math.hypot(fx,fz); if(fl<0.5){ e.job='cheer'; return null; } e.facing=turnTo(e.facing,Math.atan2(fx,fz),6*dt); e.phase+=dt*3.4*2.4; walkInto(p,e.phase,1.25); return {mvx:fx/fl,mvz:fz/fl,sp:4}; };
FJOBS.leave=(e,p,dt)=>{ const fx=e.home0.x-e.pos.x, fz=e.home0.z-e.pos.z, fl=Math.hypot(fx,fz); if(fl<2||(e.leaveT=(e.leaveT||0)+dt)>40){ removeEnt(e); return null; } e.facing=turnTo(e.facing,Math.atan2(fx,fz),5*dt); e.phase+=dt*2.6*2.4; walkInto(p,e.phase,1); return {mvx:fx/fl,mvz:fz/fl,sp:2.6}; };
function crowdLooks(c){ return c.key==='persian'?[PERS_LOOK,{tunic:'#5a3a7a',pants:'#d8c79a',skin:'#c99070',hat:'tiara',hatC:'#ece3cf',belt:'#c9a227',beard:'#1d1712'}]:c.key==='amazon'?[{tunic:'#7a3a4a',pants:'#3a3028',skin:'#e0ad86',hat:'wrap',hatC:'#8a5a32',belt:'#c9a227'},SCY[0],SCY[1],SCY[2]]:[SCY[0],SCY[1],SCY[2],{tunic:'#8a4a5a',pants:'#5a3a30',skin:'#e0ad86',hat:'wrap',hatC:'#c8b088',belt:'#6a4426'}]; }
function crowdCome(n,why){ const c=D.cfg; if(!c||c.train) return; const A=c.arena, src=c.key==='persian'?PCAMP:CAMP, looks=crowdLooks(c); let made=0;
  for(let i=0;i<n&&D.crowd.length<22;i++){ const ring=D.crowd.length<12?A.R+3.8:A.R+5.2, a=rand(0,TAU), dest={x:A.x+Math.sin(a)*ring,z:A.z+Math.cos(a)*ring};
    const kid=c.key!=='persian'&&Math.random()<0.2, sx=src.x+rand(-8,8), sz=src.z+rand(-8,8);
    const e=mkEnt(kid?'kid':'npc',sx,sz,0,kid?{look:looks[i%looks.length],job:'arrive',scale:0.6}:{look:looks[i%looks.length],job:'arrive'}); e.dest=dest; e.arena=A; e.home0={x:sx,z:sz}; e.crowd=true;
    // start them closer so they arrive within seconds
    const k=Math.min(1,14/Math.max(1,Math.hypot(dest.x-sx,dest.z-sz))); e.pos.set(lerp(dest.x,sx,k),0,lerp(dest.z,sz,k)); D.crowd.push(e); D.spect.push(e); made++; }
  if(made&&why) toast(why); }
function crowdGo(){ for(const e of D.crowd){ if(!e.dead) e.job='leave'; } D.spect=D.spect.filter(s=>!s.crowd); D.crowd=[]; }
FEAT.crowdStart=function(){ const ng=D.ng||0; crowdCome(2+2*ng,ng?'Про Виклик+ '+ng+' прослухали в таборі: збираються глядачі':null); };
FEAT.crowdPhase=function(n){ const ng=D.ng||0; crowdCome(n===2?3+ng:4+ng*2,n===2?'Збігаються люди: бій стає видовищем':'Довкола кола вже натовп'); };
let chantT=0;
FEAT.crowdUpdate=function(dt){ if(!D.on||D.cfg.train) return; if(D.phase===3&&D.spect.length>6){ chantT-=dt; if(chantT<=0){ chantT=0.62; noise(0.05,1600,900,0.8,0.05+0.004*D.spect.length);  } } };

/* ---------- 15. Hidden duel: the old warrior by the kitchen fire (talk to him three times, or swing a heavy blow next to him) ---------- */
const A_VET={
  thrust:{col:'#ff3a22',sign:'Блок',wind:0.82,dmg:16,range:4.4,arc:0.8,rec:1.0,pose:'thrust'},
  combo: {col:'#ff8a22',sign:'Блок ×',wind:0.56,next:0.38,dmg:9,range:4.0,arc:1.0,rec:1.0,pose:'slash'},
  bash:  {col:'#b02aff',sign:'Ухил',wind:0.6,dmg:13,range:3.2,arc:0.9,rec:0.9,unb:true,push:1.4,pose:'kick'},
  feint: {col:'#ff3a22',sign:'Блок',wind:0.45,dmg:13,range:3.4,arc:0.9,rec:0.8,unb:true,pose:'thrust'},
  sweep: {col:'#2ad8ff',sign:'Стрибай',wind:0.8,dmg:14,range:3.9,arc:9,rec:1.2,unb:true,jump:true,pose:'sweep'},
  charge:{col:'#ffd030',sign:'Убік',wind:0.5,dmg:14,range:1.9,arc:9,rec:1.3,push:2,pose:'charge'}};
DUELS.veteran={key:'veteran',lethal:false,arena:{x:CAMP.x-90,z:CAMP.z+14,R:8.4},who:'Савмак',title:'Савмак, старий воїн кіммерійських походів',weapon:'akinak',hp:260,dmg:1,A:A_VET,shield:false,
  counter:[0,0.3,0.38,0.45],fatigue:3,label:'СТАРИЙ ВОЇН',bannerT:'Урок старого воїна',bannerS:'Він відбиває необачні удари й контратакує. Але після кожних трьох атак задихається: тоді бий',
  phases:['','Фаза I · старий лис: не бий наосліп','Фаза II · кіммерійська наука: замахи й обманки','Фаза III · останній урок'],spd:[0,0.95,1.05,1.2],
  table:[null,[['thrust',0.35],['combo',0.3],['feint',0.2],['bash',0.15]],[['thrust',0.2],['combo',0.25],['feint',0.2],['sweep',0.2],['bash',0.15]],[['combo',0.3],['sweep',0.2],['feint',0.2],['bash',0.15],['thrust',0.15]]],
  far:ph=>'charge', sand:false, finisher:'Удар учня', want:[0,3.4,3.2,3.0],
  hint:'ЛКМ удар · затисни: важкий · ПКМ блок, вчасно: парирування · C ухил · Пробіл стрибок · бий, коли він задихається',
  intro:[['Савмак',LINE('duel-anim-camera.savmak.01'),4.2],['Аргіс',LINE('duel-anim-camera.arhis.01'),2.4]],
  p2:['Кіммерійська наука','Старий згадав молодість: замахи навколо й обманні випади',['Савмак',LINE('duel-anim-camera.savmak.02'),2.8]],
  p3:['Останній урок','Він більше не береже сили',['Савмак',LINE('duel-anim-camera.savmak.03'),2.8]]};
LOSE_LINES.veteran=['Бачиш? Ти б\'єш, коли хочеш, а треба, коли можна. Чекай, поки я засапаюсь.','Старий лис ще кусається. Не лізь під мій меч наосліп.'];
const VET={npc:null,talks:0,inTalk:false,offered:false};
VET.npc=campNPC.find(e=>e&&e.who==='Старий воїн')||null;
function vetOffer(how){ if(VET.offered||!VET.npc) return; VET.offered=true; G.vetFound=true;
  lines([['Старий воїн',how==='blow'?LINE('duel-anim-camera.staryi-voin.01'):LINE('duel-anim-camera.staryi-voin.02'),4.4],
    ['Старий воїн',LINE('duel-anim-camera.staryi-voin.03'),3.6]]);
  addOpt('vet','Прийми виклик старого Савмака'); }
function vetGo(){ const c=DUELS.veteran; if(D.on) return;
  if(!c.foe){ const e=spawnFoe(c,{tunic:'#7a6a5a',pants:'#4a3d30',skin:'#c99070',hat:'hood',hatC:'#a89a80',belt:'#6a4426',beard:'#c8c0b0'},{}); e.hostile=false; e.h.handR.add(weaponSword('#b8bcc0','#8a6a42')); c.spect=[]; c.bonfire={x:c.arena.x+12,z:c.arena.z}; addFire(c.bonfire.x,c.bonfire.z,0.35,{pit:true});
    if(VET.npc){ const i=campNPC.indexOf(VET.npc); if(i>=0) campNPC.splice(i,1); removeEnt(VET.npc); VET.npc=null; } }
  fadeEl.style.opacity=1; setTimeout(()=>{ const A=c.arena; P.pos.set(A.x+A.R+1.5,0,A.z); if(P.mounted) dismountHorse(); fadeEl.style.opacity=0; startDuel(c); },700); }
FEAT.vetUpdate=function(){ const n=VET.npc; if(!n||VET.offered) return;
  const t=G.talk&&G.talk.e===n; if(t&&!VET.inTalk){ VET.inTalk=true; VET.talks++; } if(!t&&VET.inTalk){ VET.inTalk=false; if(VET.talks>=3) setTimeout(()=>vetOffer('talk'),600); } };
FEAT.vetBlow=function(){ const n=VET.npc; if(!n||VET.offered||D.on) return; if(Math.hypot(n.pos.x-P.pos.x,n.pos.z-P.pos.z)<3.6) vetOffer('blow'); };
FEAT.vetInter=function(list){ if(VET.offered&&VET.npc&&!D.on&&!P.mounted&&dP(VET.npc.pos)<4.5) list.push({x:VET.npc.pos.x,z:VET.npc.pos.z,r:4.5,label:'Викликати старого воїна на бій',go:vetGo}); };

/* ---------- 10. Mounted archery: Scythian shot, focus slow-motion, series ---------- */
const FOC={meter:1,on:false};
const focusEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;left:50%;top:calc(50% + 34px);transform:translateX(-50%);width:64px;height:4px;border-radius:2px;background:rgba(0,0,0,.35);pointer-events:none;z-index:6;overflow:hidden'; d.innerHTML='<i style="display:block;height:100%;width:100%;background:#9fd0ff"></i>'; d.hidden=true; document.body.appendChild(d); return d; })();
const focusVeil=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,rgba(20,40,70,.55) 100%);transition:opacity .25s'; document.body.appendChild(d); return d; })();
FEAT.timeScale=function(real){ const want=G.state==='play'&&P.mounted&&P.drawing&&P.speed>9&&P.drawT>0.15&&!P.dead;
  if(want&&FOC.meter>0){ FOC.on=true; FOC.meter=Math.max(0,FOC.meter-real/2.6); } else { FOC.on=false; if(!P.drawing) FOC.meter=Math.min(1,FOC.meter+real*0.22); }
  focusEl.hidden=!(P.mounted&&(P.drawing||FOC.meter<1))||G.state!=='play'; focusEl.firstChild.style.width=(FOC.meter*100)+'%'; focusVeil.style.opacity=FOC.on?1:0;
  if(FOC.on&&!FOC.was&&!G.focusHint){ G.focusHint=true; toast('Зосередження: на скаку час сповільнюється, поки натягуєш лук'); } FOC.was=FOC.on;
  return FOC.on?0.45:1; };

/* ---------- main hooks ---------- */
FEAT.update=function(dt,real){
  if(['camp','talk','mount'].includes(G.phase)) G.campT+=dt;
  if(G.kidsTag&&G.kidsTag.cool>0) G.kidsTag.cool-=dt;
  if(P.charging) P.chargeT+=dt;
  if(G.phase==='raid'&&!G.champ) spawnChampion();
  if(G.champ&&!G.champ.dead&&G.champ.cstate==='wait'&&['retreat','ambush','prisoner','dusk','night','end'].includes(G.phase)){ removeEnt(G.champ); G.champ=null; if(G.duelRing){ scene.remove(G.duelRing); G.duelRing=null; } G.champGone=true; }
  FEAT.vetUpdate(); FEAT.legendUpdate(dt); FEAT.oathUpdate(dt); FEAT.fxUpdate(dt); FEAT.crowdUpdate(dt); FEAT.heroAnim(); if(D.beat&&D.beat.t>0) D.beat.t-=real; FEAT.duelUpdate(dt,real); FEAT.coreUpdate(dt,real);
  if(P.mounted){ P.block=false; P.dodgeT=0; }
};
FEAT.post=function(real){ FEAT.coreHud(); if(FEAT.polish) FEAT.polish(G.state==='play'?real*(G.slow>0?0.4:1):0,real); FEAT.weather(real); FEAT.sound(real); FEAT.flowers(camera.position.x,camera.position.z); if(G.state!=='play'){ focusEl.hidden=true; focusVeil.style.opacity=0; } };
FEAT.legacy=function(L){
  if(G.oath) L.push('Аргіс і Табіт побраталися на крові біля жертовника.');
  if(DUELS.veteran.won) L.push('Старий Савмак передав Аргісу кіммерійську науку і свою флягу.');
  if(DUELS.spar.won) L.push('Аргіс переміг наставника Скопасія на дерев\'яних мечах.');
  if(DUELS.fist.won) L.push('У кулачному бою Аргіс поборов силача Тавра.');
  if(G.duel==='won') L.push('Аргіс переміг у двобої безсмертного Аршаму й забрав його акінак.'); else if(G.champGone) L.push('Виклик безсмертного Аршами лишився без відповіді.');
  if(LEG.n>=3) L.push('Аргіс вислухав усі три легенди старого Ойора.');
  if(COMBO.best>=5) L.push('Найдовша серія влучань на скаку: '+COMBO.best+'.');
};
FEAT.WX=WX; FEAT.D=D; FEAT.startDuel=startDuel; FEAT.DUELS=DUELS; FEAT.LEG=LEG; FEAT.FOC=FOC;

/* ---------- graphics: quality setting in the pause menu, shader warm-up to avoid first-use hitches ---------- */
const QNAMES={auto:'авто',high:'висока',medium:'середня',low:'низька'}, QLEVEL={high:0,medium:2,low:4};
// a first guess for the auto mode: the level the game settled on last time, or a cautious start on weak or very dense screens
(function initQuality(){ if(QUAL.mode!=='auto'){ applyQuality(Math.max(QLEVEL[QUAL.mode]||0,CTX_FLOOR)); return; }
  let lv=null; try{ const v=localStorage.getItem('volya_qlevel2'); if(v!==null&&v!=='') lv=+v; }catch(err){}
  if(lv===null||!isFinite(lv)){ lv=0; try{ const gl=renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info'), name=String(ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'');
      if(/Intel|UHD|Iris|Mali|Adreno|PowerVR|SwiftShader|llvmpipe|Radeon\(TM\) Graphics|Vega/i.test(name)) lv=2; if(/SwiftShader|llvmpipe/i.test(name)) lv=4; }catch(err){}
    if((window.devicePixelRatio||1)>=2&&W*H>2000000) lv=Math.max(lv,1); }
  applyQuality(Math.max(CTX_FLOOR,lv-1)); })();
(function qualityButton(){ const box=document.querySelector('#pause .actions'); if(!box) return; const b=document.createElement('button'); b.className='btn ghost'; b.type='button';
  const lab=()=>{ b.textContent='Графіка: '+QNAMES[QUAL.mode]+(QUAL.mode==='auto'?' ('+['висока','висока-','середня','низька','мінімальна'][QUAL.level]+')':''); };
  b.addEventListener('click',()=>{ QUAL.mode={auto:'high',high:'medium',medium:'low',low:'auto'}[QUAL.mode]; try{ localStorage.setItem('volya_quality',QUAL.mode); }catch(err){} applyQuality(QUAL.mode==='auto'?0:QLEVEL[QUAL.mode]); lab(); });
  lab(); setInterval(lab,2000); box.insertBefore(b,box.lastElementChild); })();
setTimeout(function warmShaders(){ try{ const tmp=[WX.rain,WX.bolt,WX.cap].filter(Boolean), was=tmp.map(o=>o.visible); tmp.forEach(o=>o.visible=true);
    const arc=new T3.Mesh(ARC_GEO,new T3.MeshBasicMaterial({color:'#fff2d8',transparent:true,opacity:0.5,side:T3.DoubleSide,blending:T3.AdditiveBlending,depthWrite:false,fog:false})); arc.position.copy(camera.position); scene.add(arc);
    // compile every material in the world, not just what the title camera sees: culled chunks, far groves and hidden props
    // would otherwise compile the first time they come into view, mid-game. Lights stay as they are: the light count is part of each program.
    const hid=[]; scene.traverse(o=>{ if(!o.visible&&!o.isLight){ o.visible=true; hid.push(o); } });
    const t0=performance.now(), p=renderer.compileAsync?renderer.compileAsync(scene,camera):(renderer.compile(scene,camera),Promise.resolve());
    hid.forEach(o=>o.visible=false); scene.remove(arc); tmp.forEach((o,i)=>o.visible=was[i]);
    p.then(()=>{ if(/[?&]debug/.test(location.search)) console.log('shaders warm',Math.round(performance.now()-t0)+' ms',renderer.info.programs.length+' programs'); }).catch(()=>{}).then(()=>{ if(window.VOLYA_LOAD) VOLYA_LOAD.ready(); }); }catch(err){ console.warn('warm',err); if(window.VOLYA_LOAD) VOLYA_LOAD.ready(); } },0);

/* ---------- controls menu (title and pause) ---------- */
(function controlsMenu(){ const pn=document.getElementById('controls'); if(!pn) return;
  const open=()=>{ pn.hidden=false; }, close=()=>{ pn.hidden=true; };
  ['ctrlBtn','ctrlBtn2'].forEach(id=>{ const b=document.getElementById(id); if(b) b.addEventListener('click',e=>{ e.stopPropagation(); open(); }); });
  const c=document.getElementById('ctrlClose'); if(c) c.addEventListener('click',e=>{ e.stopPropagation(); close(); });
  window.addEventListener('keydown',e=>{ if(!pn.hidden&&(e.code==='Escape'||e.code==='KeyP')){ e.stopImmediatePropagation(); e.preventDefault(); close(); } },true);
  const kh=document.getElementById('keyhint'); if(kh) setTimeout(()=>{ kh.style.transition='opacity 1.5s'; kh.style.opacity='0.55'; },20000); })();
/* alpha-tested foliage: smooth edges through the multisampled buffer instead of shimmering */
setTimeout(()=>{ try{ scene.traverse(o=>{ if(!o.isMesh&&!o.isInstancedMesh) return; const ms=Array.isArray(o.material)?o.material:[o.material]; for(const m of ms){ if(m&&m.alphaTest>0&&!m.alphaToCoverage){ m.alphaToCoverage=true; m.needsUpdate=true; } } }); }catch(err){} },1000);
/* how much the interface helps in each duel: full (text + colour) in training, colour only in the advanced rings, nothing but body language with the old warrior and the Persian */
DUELS.train.tells='full'; DUELS.spar.tells='full'; DUELS.fist.tells='color'; DUELS.amazon.tells='color'; DUELS.veteran.tells='none'; DUELS.persian.tells='none';
DUELS.persian.bannerS='Ніхто не втрутиться і ніхто не підкаже. Читай його тіло';
DUELS.veteran.bannerS='Підказок не буде. Він відбиває необачні удари, але після трьох атак задихається';
DUELS.persian.hint=DUELS.veteran.hint='ЛКМ удар · затисни: важкий · ПКМ блок · C ухил · Пробіл стрибок · E добити';
DUELS.spar.hint='Читай рухи: відблиск на клинку — парируй; присів і відвів плече — ухиляйся; закрутився низько — стрибай';

/* ======================================================================
   16. ARENA POLISH: weighty strikes, hit reactions, weapon trails, chips & blood,
   arena light and dressing, footprints and dust, livelier crowd, cinematic camera,
   swaying braids and tassels, battle dirt, shield nicks, knocked-off hats
   ====================================================================== */
const POL={blood:true};
try{ const b=localStorage.getItem('volya_blood'); if(b==='0') POL.blood=false; }catch(err){}
const chips=PSys(isTouch?260:520,0.16,false,1);
// ---------- weapon trails ----------
function Trail(col){ const N=16, pos=new Float32Array(N*2*3), colr=new Float32Array(N*2*3), idx=[]; for(let i=0;i<N-1;i++){ const a=i*2; idx.push(a,a+1,a+2, a+1,a+3,a+2); }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.BufferAttribute(pos,3)); g.setAttribute('color',new T3.BufferAttribute(colr,3)); g.setIndex(idx);
  const m=new T3.Mesh(g,new T3.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T3.AdditiveBlending,depthWrite:false,side:T3.DoubleSide,fog:false})); m.frustumCulled=false; m.renderOrder=5; scene.add(m);
  const pts=[]; let live=0; const c0=new T3.Color(col);
  return { push(tip,base,on,col2){ if(on){ pts.unshift([tip.x,tip.y,tip.z,base.x,base.y,base.z]); live=0.25; } else if(pts.length) pts.pop(); if(pts.length>N) pts.length=N; live-=1/60;
      const c=col2?_tc.set(col2):c0; m.visible=pts.length>1;
      for(let i=0;i<N;i++){ const q=pts[Math.min(i,pts.length-1)]||[0,-99,0,0,-99,0], f=pts.length>1?Math.pow(1-i/(N-1),1.6):0; pos.set(q.slice(0,3),i*6); pos.set(q.slice(3,6),i*6+3); colr.set([c.r*f,c.g*f,c.b*f],i*6); colr.set([c.r*f*0.15,c.g*f*0.15,c.b*f*0.15],i*6+3); }
      g.attributes.position.needsUpdate=true; g.attributes.color.needsUpdate=true; } }; }
const _tc=new T3.Color(), _t1=new V(), _t2=new V();
const heroTrail=Trail('#fff2d8'), foeTrail=Trail('#ffd2a0');
FEAT.swingArc=function(){ };   // replaced by the blade trail
function heroBlade(){ const k=curWeapKey(); const o=k==='sagaris'?P.axe:k==='spear'?P.spear:k==='wood'?P.wood:k==='fists'?null:P.sword; if(!o) return null;
  const tip=k==='spear'?[0,0,1.95]:k==='sagaris'?[0.24,-0.68,0]:[0,-0.72,0], base=k==='spear'?[0,0,1.3]:k==='sagaris'?[0,-0.42,0]:[0,-0.14,0]; return {o,tip,base}; }
function foeBlade(e){ if(!e||!e.h||e.dcfg.weapon==='fists') return null; if(!e._wpn){ const ch=e.h.handR.children; e._wpn=ch[ch.length-1]||null; } if(!e._wpn) return null;
  return e.dcfg.key==='persian'?{o:e._wpn,tip:[0,0,2.2],base:[0,0,1.5]}:{o:e._wpn,tip:[0,-0.72,0],base:[0,-0.14,0]}; }
function trailTick(){ const hb=heroBlade(); let on=false;
  if(hb&&!P.mounted&&P.strikeT>=0){ const k=P.strikeT/(P.strikeDur||0.35); on=k>(P.hitK||0.4)*0.55&&k<(P.hitK||0.4)+0.28; }
  if(hb&&on){ try{ hb.o.updateMatrixWorld(true); _t1.set(...hb.tip); hb.o.localToWorld(_t1); _t2.set(...hb.base); hb.o.localToWorld(_t2); heroTrail.push(_t1,_t2,true,P.heavyNow?'#ffb060':'#fff2d8'); }catch(err){ heroTrail.push(null,null,false); } } else heroTrail.push(null,null,false);
  const e=D.on?D.foe:null, fb=foeBlade(e); let fo=false;
  if(fb&&e.cstate==='atk'&&e.atk&&e.atk.stage==='wind'){ fo=e.t>e.atk.wind*0.82+(e.atk.delay||0); } else if(fb&&e.cstate==='recover'&&e.t<0.18) fo=true;
  if(fb&&fo){ try{ fb.o.updateMatrixWorld(true); _t1.set(...fb.tip); fb.o.localToWorld(_t1); _t2.set(...fb.base); fb.o.localToWorld(_t2); foeTrail.push(_t1,_t2,true); }catch(err){ foeTrail.push(null,null,false); } } else foeTrail.push(null,null,false); }
// ---------- impacts: blood, wood chips, dust ----------
FEAT.impact=function(x,y,z,kind,dir){ const n=kind==='crit'?26:kind==='heavy'?16:9;
  if(kind==='wood'){ for(let i=0;i<10;i++) chips.emit(x,y,z,rand(-2.4,2.4)+(dir?dir.x*2:0),rand(0.5,3),rand(-2.4,2.4)+(dir?dir.z*2:0),rand(0.5,1),0.42,0.3,0.18,9); return; }
  if(kind==='dust'){ for(let i=0;i<6;i++) smoke.emit(x+rand(-0.3,0.3),y,z+rand(-0.3,0.3),rand(-0.8,0.8),rand(0.4,1),rand(-0.8,0.8),rand(0.4,0.8),0.82,0.72,0.56,0); return; }
  if(POL.blood&&kind!=='soft'){ for(let i=0;i<n;i++) chips.emit(x,y,z,rand(-2,2)+(dir?dir.x*2.5:0),rand(0.4,2.6),rand(-2,2)+(dir?dir.z*2.5:0),rand(0.35,0.75),0.38,0.04,0.03,10); }
  else for(let i=0;i<6;i++) chips.emit(x,y,z,rand(-1.5,1.5),rand(0.5,2),rand(-1.5,1.5),rand(0.3,0.6),0.85,0.78,0.62,6); };
// ---------- hit reactions: direction and strength ----------
FEAT.react=function(e,fromX,fromZ,str){ const a=Math.atan2(fromX-e.pos.x,fromZ-e.pos.z), side=Math.sign(angDiff(e===P?P.heading:e.facing,a))||1; e.react={t:0.45,str,side}; };
function reactPose(o,p){ const R=o.react; if(!R) return; R.t-=1/60; if(R.t<=0){ o.react=null; return; } const r=Math.sin(R.t/0.45*Math.PI*0.5); p.ux-=0.5*R.str*r; p.bry=(p.bry||0)-R.side*0.55*R.str*r; p.by-=0.1*R.str*r; p.bz-=0.12*R.str*r; }
// ---------- footprints and dust on the sand ----------
const FP_N=200, fpMesh=new T3.InstancedMesh(new T3.CircleGeometry(0.1,8).rotateX(-Math.PI/2),new T3.MeshBasicMaterial({color:'#6a5236',transparent:true,opacity:0.32,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),FP_N);
fpMesh.frustumCulled=false; fpMesh.renderOrder=-3; scene.add(fpMesh); const FP=[]; let fpI=0; const _fo=new T3.Object3D();
for(let i=0;i<FP_N;i++){ _fo.scale.set(0,0,0); _fo.updateMatrix(); fpMesh.setMatrixAt(i,_fo.matrix); }
function footprint(x,z,rot,len){ const i=fpI; fpI=(fpI+1)%FP_N; FP[i]={x,z,rot,len:len||1,t:G.clock}; _fo.position.set(x,groundH(x,z)+(onSand(x,z)?0.1:0.055),z); _fo.rotation.set(0,rot,0); _fo.scale.set(0.9,1,1.7*(len||1)); _fo.updateMatrix(); fpMesh.setMatrixAt(i,_fo.matrix); fpMesh.instanceMatrix.needsUpdate=true; }
function fpFade(){ if((G.clock*4|0)%4) return; let ch=false; for(let i=0;i<FP_N;i++){ const f=FP[i]; if(!f) continue; const age=G.clock-f.t; if(age>24){ const s=Math.max(0,1-(age-24)/8); _fo.position.set(f.x,groundH(f.x,f.z)+(onSand(f.x,f.z)?0.1:0.055),f.z); _fo.rotation.set(0,f.rot,0); _fo.scale.set(0.9*s,1,1.7*f.len*s); _fo.updateMatrix(); fpMesh.setMatrixAt(i,_fo.matrix); ch=true; if(s<=0) FP[i]=null; } } if(ch) fpMesh.instanceMatrix.needsUpdate=true; }
function onSand(x,z){ for(const k in DUELS){ const A=DUELS[k].arena; if(Math.hypot(x-A.x,z-A.z)<A.R+0.4) return true; } return false; }
function stepFx(o,phase,heading,pos,run){ const s=Math.sin(phase); const side=s>0?1:-1; if(o._ss===side) return; o._ss=side; if(!onSand(pos.x,pos.z)) return;
  const px=pos.x+Math.cos(heading)*0.16*side, pz=pos.z-Math.sin(heading)*0.16*side; footprint(px,pz,heading); if(run||Math.random()<0.5) smoke.emit(px,groundH(px,pz)+0.1,pz,rand(-0.4,0.4),rand(0.2,0.6),rand(-0.4,0.4),rand(0.35,0.6),0.84,0.74,0.58,0); }
// ---------- arena light, rim light and dressing ----------
const ARENA_LIGHT=mkPointLight(0xffa860,0,22,1.6); scene.add(ARENA_LIGHT);
function decorArena(c){ const A=c.arena, g=c.ring||new T3.Group(); if(c._decor) return; c._decor=true; const y0=groundH(A.x,A.z);
  const pole=(x,z,h,col)=>{ const m=new T3.Mesh(new T3.CylinderGeometry(0.05,0.06,h,6),mat(col||'#4a3020')); m.position.set(x,groundH(x,z)+h/2,z); m.castShadow=true; g.add(m); obstacles.push({x,z,r:0.2,np:true}); return m; };
  if(c.key==='persian'){ for(let i=0;i<4;i++){ const a=i/4*TAU+0.4, x=A.x+Math.sin(a)*(A.R+1.6), z=A.z+Math.cos(a)*(A.R+1.6); pole(x,z,4.2,'#3a2a1a');
      const fl=new T3.Mesh(new T3.PlaneGeometry(0.9,1.3,4,1),new T3.MeshStandardMaterial({color:i%2?'#8a1e22':'#2a3f8a',side:T3.DoubleSide,roughness:0.9})); fl.position.set(x+0.46,groundH(x,z)+3.5,z); fl.userData.flag=true; fl.userData.ph=i; g.add(fl);
      const sk=new T3.Group(); const cr=new T3.Mesh(new T3.BoxGeometry(0.22,0.24,0.62),mat('#e8e0cc')); sk.add(cr); const sn=new T3.Mesh(new T3.BoxGeometry(0.16,0.12,0.3),mat('#d8d0bc')); sn.position.set(0,-0.08,0.38); sk.add(sn);
      const s2=A.R+3.2, sx=A.x+Math.sin(a+0.39)*s2, sz=A.z+Math.cos(a+0.39)*s2; pole(sx,sz,1.8,'#5a3e26'); sk.position.set(sx,groundH(sx,sz)+1.95,sz); sk.rotation.y=a+Math.PI; g.add(sk); } }
  else if(c.key==='amazon'){ for(let i=0;i<5;i++){ const a=i/5*TAU, x=A.x+Math.sin(a)*(A.R+1.8), z=A.z+Math.cos(a)*(A.R+1.8), y=groundH(x,z);
      for(let k=0;k<3;k++){ const s=new T3.Mesh(new T3.CylinderGeometry(0.16-k*0.02,0.18-k*0.02,0.7,7),mat(['#6a4a2a','#8a5a32','#5a3a22'][k])); s.position.set(x,y+0.35+k*0.72,z); s.castShadow=true; g.add(s); }
      const head=new T3.Mesh(new T3.ConeGeometry(0.2,0.4,6),mat('#c9a227')); head.position.set(x,y+2.45,z); g.add(head);
      const tas=new T3.Mesh(new T3.ConeGeometry(0.12,0.6,6,1,true),new T3.MeshStandardMaterial({color:'#1e1612',side:T3.DoubleSide})); tas.position.set(x,y+1.95,z); tas.rotation.x=Math.PI; tas.userData.flag=true; tas.userData.ph=i; g.add(tas);
      const rb=new T3.Mesh(new T3.PlaneGeometry(0.08,0.9),new T3.MeshStandardMaterial({color:'#c02a2a',side:T3.DoubleSide})); rb.position.set(x+0.18,y+1.8,z); rb.userData.flag=true; rb.userData.ph=i+2; g.add(rb); obstacles.push({x,z,r:0.3,np:true}); } }
  else { // camp rings: wattle fence segments with gaps
    const segs=c.key==='fist'?0:6; for(let i=0;i<segs;i++){ const a0=i/segs*TAU+0.2, a1=a0+TAU/segs*0.62, R=A.R+4.4, st=6;
      for(let k=0;k<=st;k++){ const a=lerp(a0,a1,k/st), x=A.x+Math.sin(a)*R, z=A.z+Math.cos(a)*R; const s=new T3.Mesh(new T3.CylinderGeometry(0.035,0.04,0.95,4),mat('#6a4a2a')); s.position.set(x,groundH(x,z)+0.52,z); g.add(s); }
      for(let k=1;k<=st;k++){ const q0=lerp(a0,a1,(k-1)/st), q1=lerp(a0,a1,k/st), x0=A.x+Math.sin(q0)*R, z0=A.z+Math.cos(q0)*R, x1=A.x+Math.sin(q1)*R, z1=A.z+Math.cos(q1)*R, L=Math.hypot(x1-x0,z1-z0), mx=(x0+x1)/2, mz=(z0+z1)/2;
        for(const hh of [0.38,0.72]){ const b=new T3.Mesh(new T3.CylinderGeometry(0.028,0.028,L+0.06,4).rotateZ(Math.PI/2),mat('#8a6a42')); b.position.set(mx,groundH(mx,mz)+hh,mz); b.rotation.y=Math.atan2(-(z1-z0),x1-x0); g.add(b); } } }
    if(c.key==='veteran'){ const x=A.x-A.R-2.4, z=A.z; const st=new T3.Mesh(new T3.CylinderGeometry(0.32,0.42,2.2,7),mat('#8a8070')); st.position.set(x,groundH(x,z)+1.1,z); st.castShadow=true; g.add(st); const hd=new T3.Mesh(new T3.SphereGeometry(0.34,7,5),mat('#8a8070')); hd.position.set(x,groundH(x,z)+2.4,z); g.add(hd); obstacles.push({x,z,r:0.5}); } }
  if(!c.ring){ scene.add(g); } }
for(const k in DUELS){ const c=DUELS[k]; if(c.ring) decorArena(c); }
{ const _ba=buildArena; buildArena=function(c){ const g=_ba(c); c.ring=g; decorArena(c); return g; }; }
// ---------- swaying braids and belt tassels ----------
function Dangle(parent,x,y,z,n,len,col,thick){ const segs=[]; let par=parent; const m=mat(col);
  for(let i=0;i<n;i++){ const s=new T3.Group(); s.position.set(i?0:x,i?-len:y,i?0:z); const b=new T3.Mesh(new T3.CylinderGeometry(thick*(1-i*0.18),thick*(1-(i+1)*0.18),len,5).translate(0,-len/2,0),m); b.castShadow=true; s.add(b); par.add(s); segs.push(s); par=s; }
  return {segs,ax:0,az:0,vx:0,vz:0}; }
function dangleTick(D2,ownerRoot,dt,prev){ if(!D2) return; const p=ownerRoot.position; let vx=0,vz=0; if(prev.x!==undefined){ vx=(p.x-prev.x)/Math.max(dt,1e-3); vz=(p.z-prev.z)/Math.max(dt,1e-3); } prev.x=p.x; prev.z=p.z;
  const ry=ownerRoot.rotation.y, c=Math.cos(ry), s=Math.sin(ry), fwd=vx*s+vz*c, side=vx*c-vz*s;
  const tx=clamp(fwd*0.09,-0.9,0.9)+Math.sin(G.clock*2.1)*0.05*(1+STORM_U.value*3), tz=clamp(-side*0.09,-0.7,0.7)+Math.sin(G.clock*1.7+1)*0.04;
  D2.vx+=((tx-D2.ax)*40-D2.vx*7)*dt; D2.vz+=((tz-D2.az)*40-D2.vz*7)*dt; D2.ax+=D2.vx*dt; D2.az+=D2.vz*dt;
  D2.segs.forEach((g,i)=>{ g.rotation.x=D2.ax*(i?0.55:1); g.rotation.z=D2.az*(i?0.55:1); }); }
function addDangles(h,hair,belt){ const out={prev:{}}; if(h.real) return out; try{ if(h.headH) out.braid=Dangle(h.headH,0,0.18,-0.2,3,0.2,hair||'#3a2414',0.045); if(h.hipsH) out.tassel=Dangle(h.hipsH,-0.18,-0.05,0.17,2,0.16,belt||'#c9a227',0.02); }catch(err){} return out; }
P.dangles=addDangles(P.h,'#4a2c18','#e0b04a');
for(const k in DUELS){ const e=DUELS[k].foe; if(e&&e.h) e.dangles=addDangles(e.h,'#2a1d14',k==='amazon'?'#c02a2a':'#c9a227'); }
// ---------- battle dirt and shield nicks ----------
function dirtInit(h){ if(h._orig) return; h._orig=(h.mats||[]).map(m=>m&&m.color?m.color.clone():null); h.dirt=0; }
const DUSTC=new T3.Color('#8a7656');
function dirtAdd(h,n){ if(!h||!h.mats) return; dirtInit(h); h.dirt=clamp(h.dirt+n,0,1); h.mats.forEach((m,i)=>{ const o=h._orig[i]; if(o&&m.color) m.color.copy(o).lerp(DUSTC,0.25*h.dirt); }); }
function dirtClear(h){ if(!h||!h._orig) return; h.dirt=0; h.mats.forEach((m,i)=>{ const o=h._orig[i]; if(o&&m.color) m.color.copy(o); }); }
const NICKS=[]; function shieldNick(){ if(NICKS.length>=14) return; const a=rand(0,TAU), r=rand(0.08,0.36); const n=new T3.Mesh(new T3.CircleGeometry(rand(0.03,0.06),5),new T3.MeshBasicMaterial({color:'#3a2a1a',polygonOffset:true,polygonOffsetFactor:-2})); n.position.set(Math.cos(a)*r,Math.sin(a)*r,0.036); n.rotation.z=rand(0,TAU); n.scale.set(rand(1.5,2.6),0.5,1); PSHIELD.children[0].add(n); NICKS.push(n); }
function nicksClear(){ NICKS.forEach(n=>n.parent&&n.parent.remove(n)); NICKS.length=0; }
// ---------- hats knocked off in the last phase ----------
function knockHat(e){ const hh=e.h&&e.h.headH; if(!hh||e._hat) return; const hat=hh.children.find(o=>o.isMesh&&o.geometry&&/Cone|Cylinder|Icosahedron/.test(o.geometry.type)); if(!hat) return;
  const p0=hat.position.clone(), r0=hat.rotation.clone(), s0=hat.scale.clone(); const wp=new V(); hat.getWorldPosition(wp); const ws=new V(); hat.getWorldScale(ws); hh.remove(hat); scene.add(hat); hat.position.copy(wp); hat.scale.copy(ws); e._hat={m:hat,v:new V(rand(-2,2),4,rand(-2,2)),spin:rand(4,8),home:hh,p0,r0,s0}; }
function hatTick(e,dt){ const H=e._hat; if(!H||H.rest) return; H.v.y-=12*dt; H.m.position.addScaledVector(H.v,dt); H.m.rotation.x+=H.spin*dt; const gy=groundH(H.m.position.x,H.m.position.z)+0.15; if(H.m.position.y<gy){ H.m.position.y=gy; H.rest=true; FEAT.impact(H.m.position.x,gy,H.m.position.z,'dust'); } }
function hatBack(e){ const H=e._hat; if(!H) return; scene.remove(H.m); H.home.add(H.m); H.m.position.copy(H.p0); H.m.rotation.copy(H.r0); H.m.scale.copy(H.s0); e._hat=null; }
// ---------- livelier crowd ----------
const THROWN=[];
function crowdThrow(){ if(!D.on||!D.spect.length) return; const s=D.spect[(Math.random()*D.spect.length)|0]; if(!s||s.dead) return; const A=D.cfg.arena;
  const m=new T3.Mesh(Math.random()<0.5?new T3.SphereGeometry(0.09,6,4):new T3.ConeGeometry(0.1,0.22,5),mat(['#c02a2a','#e8c860','#5a8a3a','#e0d0b0'][(Math.random()*4)|0])); m.position.set(s.pos.x,s.pos.y+1.9,s.pos.z); scene.add(m);
  const tx=A.x+rand(-A.R*0.6,A.R*0.6), tz=A.z+rand(-A.R*0.6,A.R*0.6), T=1.1; THROWN.push({m,v:new V((tx-s.pos.x)/T,6,(tz-s.pos.z)/T),t:0}); s.cheerT=1; }
function thrownTick(dt){ for(let i=THROWN.length-1;i>=0;i--){ const o=THROWN[i]; o.t+=dt; if(!o.rest){ o.v.y-=11*dt; o.m.position.addScaledVector(o.v,dt); o.m.rotation.x+=dt*6; const gy=groundH(o.m.position.x,o.m.position.z)+0.08; if(o.m.position.y<gy){ o.m.position.y=gy; o.rest=true; } } if(o.t>14){ scene.remove(o.m); THROWN.splice(i,1); } } }
const _cheer=FJOBS.cheer;
FJOBS.cheer=(e,p,dt,ck,dist)=>{ _cheer(e,p,dt,ck,dist); if(!D.on||!e.arena) return;
  const v=((e.phase*7)|0)%3, t=G.clock+e.phase;
  if(!e.cheerT&&!e.groanT){ if(v===0){ p.aLx=-1.0+Math.sin(t*6)*0.5; p.aRx=-1.0-Math.sin(t*6)*0.5; } else if(v===1&&D.phase>=2){ p.by=Math.abs(Math.sin(t*5))*0.12; p.aRx=-2.6; } else { p.ux=0.25; } }
  // lean in when the opponent is down, step back when a fighter is thrown to the edge
  if(D.foe&&D.foe.cstate==='broken') p.ux=0.45;
  let near=false; for(const f of [P.pos,D.foe&&D.foe.pos]){ if(f&&Math.hypot(f.x-e.pos.x,f.z-e.pos.z)<2.4) near=true; }
  e._back=lerp(e._back||0,near?1.4:0,0.1); { const h0=e._home0||(e._home0={x:e.pos.x,z:e.pos.z}); const A=e.arena, ax=h0.x-A.x, az=h0.z-A.z, al=Math.hypot(ax,az)||1; e.pos.x=h0.x+ax/al*e._back; e.pos.z=h0.z+az/al*e._back; } };
// ---------- cinematic camera extras ----------
D.push=0; let camRollV=0;
FEAT.camRoll=function(){ if(!D.on||P.mounted) { camRollV*=0.85; return camRollV; } const want=P.dodgeT>0?Math.sin(P.dodgeT/0.42*Math.PI)*0.06*(angDiff(CAM.yaw,P.dodgeA)>0?1:-1):0; camRollV=lerp(camRollV,want,0.2); return camRollV; };
const _camDuel=FEAT.camDuel;
FEAT.camDuel=function(){ const r=_camDuel(); if(!r) return r; const e=D.foe; let dm=r.dm*(1-0.08*D.push); if(e&&e.cstate==='atk'&&e.atk&&e.atk.type==='sweep'&&e.atk.stage==='wind') dm*=1.14; r.dm=dm; return r; };
function finaleCam(e){ const c0=e.pos.clone(), a0=Math.atan2(camera.position.x-c0.x,camera.position.z-c0.z); G.slow=Math.max(G.slow,1.6); const F={t:0,dur:2.6};
  G.cine={t:0,dur:2.6,pos:new V(c0.x+Math.sin(a0)*4,c0.y+1.6,c0.z+Math.cos(a0)*4),look:new V(c0.x,c0.y+1.2,c0.z),finale:{c0,a0}}; }
// ---------- hooks into the duel flow ----------
const _champHit=FEAT.champHit;
FEAT.champHit=function(e,dmg,fx,fz,src,proj){ const hp0=e.hp, st0=e.cstate; _champHit(e,dmg,fx,fz,src,proj); const lost=hp0-e.hp;
  if(lost>0){ const heavy=proj&&proj.guardBreak; const dx=e.pos.x-fx, dz=e.pos.z-fz, dl=Math.hypot(dx,dz)||1, dir={x:dx/dl,z:dz/dl};
    FEAT.react(e,fx,fz,heavy?1.1:0.55); FEAT.impact(e.pos.x,e.pos.y+1.4,e.pos.z,e.dcfg.weapon==='fists'||e.dcfg.weapon==='wood'?'soft':heavy?'heavy':'light',dir); dirtAdd(e.h,heavy?0.08:0.04); if(heavy){ D.push=1; } }
  else if(st0!=='evade'&&e.dcfg.shield&&!e.noShield) FEAT.impact(e.pos.x+Math.sin(e.facing)*0.6,e.pos.y+1.3,e.pos.z+Math.cos(e.facing)*0.6,'wood'); };
const _onHurt=FEAT.onHurt;
FEAT.onHurt=function(dmg){ _onHurt(dmg); dirtAdd(P.h,0.05); const f=D.on&&D.foe?D.foe.pos:null; if(f){ FEAT.react(P,f.x,f.z,dmg>=14?1:0.55); P.react.t=0.45; } FEAT.impact(P.pos.x,P.pos.y+1.4,P.pos.z,D.on&&D.cfg&&(D.cfg.weapon==='fists'||D.cfg.weapon==='wood')?'soft':dmg>=14?'heavy':'light'); };
const _duelBlock=FEAT.duelBlock;
FEAT.duelBlock=function(dmg,fx,fz,o){ const r=_duelBlock(dmg,fx,fz,o); if(r){ shieldNick(); const sx=P.pos.x+Math.sin(P.heading)*0.55, sz=P.pos.z+Math.cos(P.heading)*0.55; FEAT.impact(sx,P.pos.y+1.3,sz,'wood',{x:Math.sin(P.heading),z:Math.cos(P.heading)}); } return r; };
const _toPhase=toPhase; toPhase=function(e,n){ _toPhase(e,n); if(n===3&&['persian','veteran','spar','amazon'].includes(e.dcfg.key)) knockHat(e); };
const _foeReset=foeReset; foeReset=function(e){ _foeReset(e); hatBack(e); dirtClear(e.h); e.react=null; };
const _duelWin=duelWin; duelWin=function(e){ _duelWin(e); finaleCam(e); };
const _onKill=FEAT.onKill; FEAT.onKill=function(e){ if(e.champ&&e.dcfg&&e.dcfg.key==='persian') finaleCam(e); _onKill(e); };
const _rest=restAt; restAt=function(b){ _rest(b); setTimeout(()=>{ dirtClear(P.h); nicksClear(); },700); };
// weighty strikes: lean into the blow, dip at impact, follow through; reactions on top
const _footPose=FEAT.footPose;
FEAT.footPose=function(p,dt){ _footPose(p,dt);
  if(P.strikeT>=0&&!P.mounted){ const k=P.strikeT/(P.strikeDur||0.35), hk=P.hitK||0.4, pre=Math.min(1,k/hk), post=k>hk?(k-hk)/(1-hk):0;
    p.bz=(p.bz||0)+0.18*Math.sin(pre*Math.PI/2)*(1-post); p.by=(p.by||0)-0.08*Math.sin(Math.min(1,k)*Math.PI); p.bry=(p.bry||0)+(k<hk?-0.38*Math.sin(pre*Math.PI):0.32*Math.sin(post*Math.PI)); }
  if(P.dodgeT>0) dirtAdd(P.h,0.004);
  reactPose(P,p);
  if(D.on&&!P.mounted) stepFx(P,P.phase||0,P.heading,P.pos,P.speed>4);
  if(P.dodgeT>0&&onSand(P.pos.x,P.pos.z)&&Math.random()<0.5) footprint(P.pos.x,P.pos.z,P.dodgeA,1.6); };
const _foeAnim=FEAT.foeAnim;
FEAT.foeAnim=function(e,p){ _foeAnim(e,p); if(!D.on||D.foe!==e) return;
  if(e.cstate==='recover'&&e.t<0.3&&!e.tired){ const r=1-e.t/0.3; p.bz=(p.bz||0)+0.16*r; p.by=(p.by||0)-0.06*r; }
  reactPose(e,p);
  if((e._sp||0)>0.5) stepFx(e,e.phase,Math.atan2(e._mx||0,e._mz||1),e.pos,(e._sp||0)>5);
  const kb=Math.hypot(e.kb.x,e.kb.z); if(kb>2.2&&Math.random()<0.6) footprint(e.pos.x,e.pos.z,Math.atan2(e.kb.x,e.kb.z),1.8); };
// per-frame upkeep
FEAT.polish=function(dt,real){
  trailTick(); chips.update(dt); thrownTick(dt); fpFade(); D.push*=Math.exp(-6*real);
  // arena light and rim light that pull the fighters out of the background
  if(D.on&&D.cfg){ const A=D.cfg.arena, S=todSample(TOD.cur); ARENA_LIGHT.position.set(A.x+Math.sin(G.clock*0.3)*2,groundH(A.x,A.z)+5.2,A.z+Math.cos(G.clock*0.3)*2);
    ARENA_LIGHT.intensity=lerp(ARENA_LIGHT.intensity,ARENA_LIGHT.userData.k*(0.5+1.6*S.night+(TOD.cur>0.66?0.6:0))*(0.9+0.1*Math.sin(G.clock*17)+0.05*Math.sin(G.clock*31)),0.2);
    const mx=(P.pos.x+D.foe.pos.x)/2, mz=(P.pos.z+D.foe.pos.z)/2, cx=mx-camera.position.x, cz=mz-camera.position.z, cl=Math.hypot(cx,cz)||1;
    rim.position.set(mx+cx/cl*18,groundH(mx,mz)+9,mz+cz/cl*18); rim.target.position.set(mx,groundH(mx,mz)+1.2,mz); rim.intensity=0.95*LUX; rim.color.set('#ffd8a8'); }
  else ARENA_LIGHT.intensity=lerp(ARENA_LIGHT.intensity,0,0.1);
  // flags and tassels in the wind
  for(const k in DUELS){ const g=DUELS[k].ring; if(!g||!g.visible) continue; if(Math.hypot(DUELS[k].arena.x-camera.position.x,DUELS[k].arena.z-camera.position.z)>80) continue; for(const o of g.children){ if(o.userData.flag){ o.rotation.y=Math.sin(G.clock*2.3+o.userData.ph)*0.35*(1+STORM_U.value*2); o.rotation.z=Math.sin(G.clock*3.1+o.userData.ph)*0.08; } } }
  // braids and tassels
  if(!P.mounted) dangleTick(P.dangles.braid,P.h.root,real,P.dangles.prev), dangleTick(P.dangles.tassel,P.h.root,real,P.dangles.tp||(P.dangles.tp={}));
  if(D.on&&D.foe&&D.foe.dangles){ const f=D.foe; dangleTick(f.dangles.braid,f.root,real,f.dangles.prev); dangleTick(f.dangles.tassel,f.root,real,f.dangles.tp||(f.dangles.tp={})); }
  if(D.on&&D.foe) hatTick(D.foe,dt); for(const k in DUELS){ const f=DUELS[k].foe; if(f&&f._hat&&!f._hat.rest) hatTick(f,dt); }
  // the crowd throws things at the big moments
  if(D.on&&D.spect.length>3&&(D.foe.cstate==='broken'||D.beat&&D.beat.t>0)&&Math.random()<real*1.5) crowdThrow();
  // the finale shot orbits the fallen opponent
  if(G.cine&&G.cine.finale){ const F=G.cine.finale, a=F.a0+G.cine.t*0.55; G.cine.pos.set(F.c0.x+Math.sin(a)*4.2,F.c0.y+1.3+G.cine.t*0.25,F.c0.z+Math.cos(a)*4.2); if(G.cine.t>=G.cine.dur) G.cine=null; } };
(function bloodButton(){ const box=document.querySelector('#pause .actions'); if(!box) return; const b=document.createElement('button'); b.className='btn ghost'; b.type='button';
  const lab=()=>{ b.textContent='Кров: '+(POL.blood?'увімкнено':'вимкнено'); }; b.addEventListener('click',()=>{ POL.blood=!POL.blood; try{ localStorage.setItem('volya_blood',POL.blood?'1':'0'); }catch(err){} lab(); }); lab(); box.insertBefore(b,box.lastElementChild); })();

/* ---------- stances read on the body: aggressive leans in with the blade high, defensive stands behind the shield ---------- */
const _fp2=FEAT.footPose;
FEAT.footPose=function(p,dt){ _fp2(p,dt);
  if(stRing.visible){ stRing.userData.t-=dt; stRing.position.set(P.pos.x,P.pos.y+0.06,P.pos.z); stRing.scale.setScalar(1.2+(0.9-stRing.userData.t)*2.4); stRing.material.opacity=Math.max(0,stRing.userData.t); if(stRing.userData.t<=0) stRing.visible=false; }
  if(P.mounted||P.h.clip||P.strikeT>=0||P.dodgeT>0||P.block||P.drinkT>0) return;
  const fight=D.on||!!P.lock; if(!fight) return;
  if(P.stance===1){ p.ux+=0.2; p.by-=0.07; p.aRx=-1.25; p.aRz=-0.35; p.uy+=-0.15; }
  else if(P.stance===2){ p.ux-=0.04; p.by-=0.02; p.aRx=-0.45; p.aRz=-0.15; p.uy+=0.12; if(curWeapKey()!=='fists'){ p.aLx=-1.05; p.aLz=-0.05; } }
  if(P.stanceT>0){ P.stanceT-=dt; const k=Math.sin((0.5-P.stanceT)/0.5*Math.PI); p.aRx=-2.2*k+p.aRx*(1-k); p.uy+=0.5*k; } };
/* ---------- arena dressing, second pass: a clear ring edge, entrance posts, props that tell whose ring it is ---------- */
const GATE_BANNERS=[];
function decorMore(c){ if(c._decor2) return; c._decor2=true; const A=c.arena, g=c.ring||new T3.Group(), y0=groundH(A.x,A.z);
  const at=(a,r)=>({x:A.x+Math.sin(a)*r,z:A.z+Math.cos(a)*r});
  const put=(o,x,z,dy,ry)=>{ o.position.set(x,groundH(x,z)+(dy||0),z); if(ry!=null) o.rotation.y=ry; o.traverse(m=>{ if(m.isMesh) m.castShadow=true; }); g.add(o); return o; };
  // darker trodden rim of the sand and a few stones
  const edge=new T3.Mesh(new T3.RingGeometry(A.R-0.15,A.R+0.45,48).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:'#7a6242',roughness:1,polygonOffset:true,polygonOffsetFactor:-1}));
  edge.position.set(A.x,y0+0.05,A.z); edge.receiveShadow=true; g.add(edge);
  for(let i=0;i<10;i++){ const p=at(rand(0,TAU),A.R+rand(0.3,1.2)); const st=new T3.Mesh(new T3.DodecahedronGeometry(rand(0.08,0.18),0),mat('#8a8070')); put(st,p.x,p.z,0.05); }
  // entrance: two posts and a crossbar facing the camp (or the Persian camp)
  const src=c.key==='persian'?PCAMP:CAMP, ea=Math.atan2(src.x-A.x,src.z-A.z);
  for(const sd of [-1,1]){ const p=at(ea+sd*0.16,A.R+1.2); const po=new T3.Mesh(new T3.CylinderGeometry(0.09,0.11,2.8,6),mat('#4a3020')); put(po,p.x,p.z,1.4); }
  { const p=at(ea,A.R+1.2); const bar=new T3.Mesh(new T3.CylinderGeometry(0.06,0.06,(A.R+1.2)*0.36,5).rotateZ(Math.PI/2),mat('#5a3e26')); put(bar,p.x,p.z,2.7,ea);
    const bt=animalFeltTex(c.key==='persian'?'#2a3f8a':c.key==='amazon'?'#7a1e16':'#5a2a1c','#d9a441','#e8dcc0'); bt.wrapS=T3.RepeatWrapping; bt.repeat.set(1,1);
    const cloth=new T3.Mesh(new T3.PlaneGeometry(A.R*0.3,0.62,3,1).translate(0,-0.31,0),new T3.MeshStandardMaterial({map:bt,side:T3.DoubleSide,roughness:0.95})); cloth.rotation.order='YXZ'; put(cloth,p.x,p.z,2.62,ea); cloth.userData.banner=true; GATE_BANNERS.push(cloth);
    for(const sd of [-1,1]){ const fr=new T3.Mesh(new T3.CylinderGeometry(0.012,0.012,0.35,3),mat('#c9a227')); fr.position.set(sd*A.R*0.13,-0.78,0); cloth.add(fr); } }
  const brazier=(a,r)=>{ const p=at(a,r); const b=new T3.Group(); for(let k=0;k<3;k++){ const l=new T3.Mesh(new T3.CylinderGeometry(0.03,0.03,0.9,4),mat('#3a2a1a')); const la=k/3*TAU; l.position.set(Math.sin(la)*0.18,0.42,Math.cos(la)*0.18); l.rotation.set(Math.cos(la)*0.25,0,-Math.sin(la)*0.25); b.add(l); }
    const bowl=new T3.Mesh(new T3.CylinderGeometry(0.32,0.18,0.22,10),new T3.MeshStandardMaterial({color:'#8a6a3a',metalness:0.6,roughness:0.45})); bowl.position.y=0.95; b.add(bowl); put(b,p.x,p.z,0); addFire(p.x,p.z,0.22,{lift:1.05,smoke:false}); obstacles.push({x:p.x,z:p.z,r:0.4,np:true}); };
  if(c.key==='persian'){ brazier(ea+1.2,A.R+2.2); brazier(ea-1.2,A.R+2.2);
    const cp=at(ea+Math.PI,A.R+2.6); const rug=new T3.Mesh(new T3.PlaneGeometry(2.4,1.5),new T3.MeshStandardMaterial({color:'#7a1e22',roughness:1})); rug.rotation.x=-Math.PI/2; put(rug,cp.x,cp.z,0.06); const rb=new T3.Mesh(new T3.PlaneGeometry(2.0,1.1),new T3.MeshStandardMaterial({color:'#c9a227',roughness:1})); rb.rotation.x=-Math.PI/2; put(rb,cp.x,cp.z,0.065);
    const sp=at(ea+Math.PI+0.5,A.R+2.4); const std=new T3.Group(); const pl=new T3.Mesh(new T3.CylinderGeometry(0.05,0.06,3.6,6),mat('#3a2a1a')); pl.position.y=1.8; std.add(pl); const disk=new T3.Mesh(new T3.CylinderGeometry(0.32,0.32,0.06,12).rotateX(Math.PI/2),new T3.MeshStandardMaterial({color:'#e0b04a',metalness:0.8,roughness:0.3})); disk.position.y=3.5; std.add(disk); put(std,sp.x,sp.z,0); }
  else if(c.key==='amazon'){ brazier(ea+1.3,A.R+2.3);
    const dp=at(ea-1.0,A.R+2.4); const drum=new T3.Mesh(new T3.CylinderGeometry(0.38,0.38,0.45,14),mat('#8a5a32')); put(drum,dp.x,dp.z,0.22); const top=new T3.Mesh(new T3.CircleGeometry(0.37,14).rotateX(-Math.PI/2),mat('#e0c8a0')); put(top,dp.x,dp.z,0.46);
    try{ const hp=at(ea+Math.PI,A.R+4); const H=makeHorse('#6a4428','#1a120c','#a02a2a'); H.root.position.set(hp.x,groundH(hp.x,hp.z),hp.z); H.root.rotation.y=ea; scene.add(H.root); grazers&&grazers.push&&grazers.push(H); obstacles.push({x:hp.x,z:hp.z,r:1}); }catch(err){} }
  else if(c.key==='veteran'){ const rp=at(ea+1.1,A.R+2.2); const rack=new T3.Group(); for(const sx of [-0.8,0.8]){ const po=new T3.Mesh(new T3.CylinderGeometry(0.05,0.06,1.5,5),mat('#4a3020')); po.position.set(sx,0.75,0); rack.add(po); }
      const bar=new T3.Mesh(new T3.CylinderGeometry(0.04,0.04,1.8,5).rotateZ(Math.PI/2),mat('#4a3020')); bar.position.y=1.4; rack.add(bar);
      for(let k=0;k<3;k++){ const sh=new T3.Mesh(new T3.CylinderGeometry(0.3,0.3,0.05,12).rotateX(Math.PI/2),mat(['#6a4a2a','#7a5634','#5a3e26'][k])); sh.position.set(-0.55+k*0.55,1.05,0.06); sh.rotation.z=rand(-0.2,0.2); rack.add(sh); }
      put(rack,rp.x,rp.z,0,ea+1.1+Math.PI); obstacles.push({x:rp.x,z:rp.z,r:0.8});
    const mp=at(ea-1.3,A.R+5); const mound=new T3.Mesh(new T3.SphereGeometry(2.2,12,6,0,TAU,0,Math.PI/2),mat('#8a7a50')); mound.scale.y=0.45; put(mound,mp.x,mp.z,-0.1); }
  else { // camp rings: hay bales, a bench, a water barrel, a shade cloth
    for(let i=0;i<3;i++){ const p=at(ea+Math.PI*0.6+i*0.35,A.R+3.0); const bale=new T3.Mesh(new T3.CylinderGeometry(0.45,0.45,0.9,10).rotateZ(Math.PI/2),mat('#c9a860')); put(bale,p.x,p.z,0.45,ea+i); obstacles.push({x:p.x,z:p.z,r:0.55,np:true}); }
    const bp=at(ea-0.9,A.R+3.2); const bench=new T3.Group(); const top=new T3.Mesh(new T3.BoxGeometry(2,0.08,0.35),mat('#7a5634')); top.position.y=0.45; bench.add(top); for(const sx of [-0.8,0.8]){ const l=new T3.Mesh(new T3.BoxGeometry(0.08,0.45,0.3),mat('#5a3e26')); l.position.set(sx,0.22,0); bench.add(l); } put(bench,bp.x,bp.z,0,ea-0.9);
    const wp=at(ea+0.9,A.R+2.4); const barrel=new T3.Mesh(new T3.CylinderGeometry(0.32,0.28,0.75,10),mat('#6a4a2a')); put(barrel,wp.x,wp.z,0.37); obstacles.push({x:wp.x,z:wp.z,r:0.4,np:true});
  }

  if(!c.ring) scene.add(g); }
for(const k in DUELS){ const c=DUELS[k]; if(c.ring) decorMore(c); }
{ const _ba2=buildArena; buildArena=function(c){ const g=_ba2(c); decorMore(c); return g; }; }

/* ======================================================================
   17. FIGHT FEEL: anticipation and follow-through, directional blows, directional reactions,
   turning steps, breathing and fatigue, blade clashes, cloth, metal and sweat, graded parries,
   using the ring (fence and props), running and jumping attacks, transformations, duel summary
   ====================================================================== */
const AD=(p,k,v)=>{ const a=p.ad||(p.ad={}); a[k]=(a[k]||0)+v; };
const S17={st:null};
function stNew(){ return {parry:0,block:0,deflect:0,dodge:0,hit:0,dmg:0,crit:0,exec:0,clash:0,flask:0,run:0,jump:0,props:0,t0:G.clock}; }
function stAdd(k,n){ if(D.on&&S17.st&&!(D.cfg&&D.cfg.train)) S17.st[k]=(S17.st[k]||0)+(n||1); }

// ---------- swing curve: backswing, a held beat, a fast strike onto the impact frame, then follow-through ----------
function swingCurve(f,hk){ if(f<hk){ const u=f/hk; return hk*(u<0.55?0.62*Math.sin(u/0.55*Math.PI/2):0.62+0.38*Math.pow((u-0.55)/0.45,1.7)); }
  const u=(f-hk)/(1-hk); return hk+(1-hk)*(1-(1-u)*(1-u)); }
// value that swings from -1 (wound up) to +1 (through the target) and settles back to 0
function swingV(k,hk){ const pre=Math.min(1,k/hk); if(k<hk) return pre<0.7?-Math.sin(pre/0.7*Math.PI/2):-1+2*Math.pow((pre-0.7)/0.3,1.5); const post=(k-hk)/(1-hk); return Math.pow(1-post,2); }
const SDIR={ // additive offsets per unit of swing value (negative v = wound up)
  r:{uy:0.42,aRz:0.45,bry:0.18}, l:{uy:-0.42,aRz:-0.4,bry:-0.18,by:0.05}, o:{ux:0.32,aRx:0.55,by:-0.04},
  H:{ux:0.42,aRx:0.6,by:-0.1,bz:0.1}, t:{bz:0.16,ux:0.14,uy:0.12}, J:{ux:0.5,aRx:0.7,by:-0.18} };
function applyDir(p,dir,v,amp){ const D2=SDIR[dir]; if(!D2) return; for(const k in D2) AD(p,k,D2[k]*v*(amp||1)); }
const _hsc=FEAT.heroStrikeClip;
FEAT.heroStrikeClip=function(heavy){ _hsc(heavy); const w=curWeapKey();
  P.sDir=heavy?'H':w==='spear'?'t':w==='sagaris'?'o':w==='fists'?(P.chain%2?'r':'l'):['r','o','l'][((P.chain||1)-1)%3];
  if(P.h.clip&&P.h.clip.name!=='Roll'){ P.h.clip.hs=true; P.h.clip.at=0; } };

// ---------- hit reactions with a direction and a weight ----------
FEAT.react=function(o,fromX,fromZ,str){ const a=Math.atan2(fromX-o.pos.x,fromZ-o.pos.z), face=o===P?P.heading:o.facing, d=angDiff(face,a), side=Math.sign(d)||1;
  let kind=Math.abs(d)>2.2?'back':str>=1?'heavy':'side';
  if(o!==P&&o.dcfg&&o.dcfg.shield&&!o.noShield&&Math.abs(d)<1.2&&str>=1) kind='guard';
  const T=kind==='heavy'?0.75:kind==='guard'?0.6:0.45; o.react={t:T,T,str,side,kind}; };
reactPose=function(o,p){ const R=o.react; if(!R) return; R.t-=1/60; if(R.t<=0){ o.react=null; return; } const T=R.T||0.45, r=Math.sin(R.t/T*Math.PI*0.5), s=R.str;
  if(R.kind==='back'){ AD(p,'ux',0.45*s*r); AD(p,'bz',0.14*s*r); AD(p,'aLx',0.4*r); AD(p,'aRx',0.4*r); }
  else if(R.kind==='heavy'){ const kn=Math.min(1,r*1.6); AD(p,'by',-0.36*kn); AD(p,'lL',-0.95*kn); AD(p,'lR',0.3*kn); AD(p,'ux',0.32*kn); AD(p,'bry',-R.side*0.3*r); AD(p,'aLz',0.4*r); }
  else if(R.kind==='guard'){ AD(p,'ux',-0.42*r); AD(p,'aLz',1.15*r); AD(p,'aLx',0.5*r); AD(p,'bry',-R.side*0.42*r); AD(p,'bz',-0.16*r); AD(p,'aRz',-0.5*r); }
  else { AD(p,'ux',-0.5*s*r); AD(p,'bry',-R.side*0.55*s*r); AD(p,'by',-0.1*s*r); AD(p,'bz',-0.12*s*r); } };
const _onHurt17=FEAT.onHurt;
FEAT.onHurt=function(dmg){ _onHurt17(dmg); if(P.react&&P.react.kind){ P.react.t=P.react.T; if(P.react.kind==='heavy'){ P.hitStun=Math.max(P.hitStun||0,0.5); FEAT.impact(P.pos.x,P.pos.y+0.1,P.pos.z,'dust'); } }
  stAdd('hit'); stAdd('dmg',dmg);
  // pinned against the fence: the blow drives Argis into it
  if(D.on&&!D.cfg.ringOut&&!D.cfg.train){ const A=D.cfg.arena; if(Math.hypot(P.pos.x-A.x,P.pos.z-A.z)>A.R-1.2&&dmg>=6){ P.hitStun=Math.max(P.hitStun||0,0.45); G.shake=Math.max(G.shake,0.45); noise(0.18,160,90,1,0.18); floatText(P.pos.x,P.pos.y+3.4,P.pos.z,'Притиснули до огорожі!','hurt'); P.fst=Math.max(0,P.fst-8); } } };

// ---------- graded block: perfect parry, deflect, plain block; pressing block again too soon spoils the parry ----------
const _bd17=FEAT.blockDown;
FEAT.blockDown=function(){ const was=P.block; _bd17(); if(!was&&P.block){ P.spam=(G.clock-(P.lastBlockAt||-9))<0.55; P.lastBlockAt=G.clock; } };
const _db17=FEAT.duelBlock;
FEAT.duelBlock=function(dmg,fx,fz,o){ const e=o.src; if(!P.block) return _db17(dmg,fx,fz,o);
  const a=Math.atan2(fx-P.pos.x,fz-P.pos.z), facing=Math.abs(angDiff(P.heading,a))<=1.6, PW=parryWin(), g0=P.guardT||0;
  const would=facing&&!o.unblockable&&P.blockT<PW;
  if(would&&P.spam&&!c0train()){ const bt=P.blockT; P.blockT=99; const r=_db17(dmg,fx,fz,o); P.blockT=bt; if(r){ floatText(P.pos.x,P.pos.y+3.6,P.pos.z,'Поспішив: лише блок','block'); stAdd('block'); } return r; }
  const f0=P.fst, r=_db17(dmg,fx,fz,o);
  if(r&&would){ stAdd('parry'); if(e&&!e.dead){ e.react={t:0.5,T:0.5,str:1,side:1,kind:'guard'}; }
    const sx=P.pos.x+Math.sin(P.heading)*0.7, sz=P.pos.z+Math.cos(P.heading)*0.7; for(let i=0;i<14;i++) sparks.emit(sx,P.pos.y+1.4,sz,rand(-3,3),rand(0,2.5),rand(-3,3),rand(0.15,0.3),2,2,2.1,0); tone('sine',2400,2200,0.35,0.06); }
  else if(r&&facing&&!o.unblockable&&P.blockT<PW*2.4){ P.fst=Math.min(100,P.fst+(f0-P.fst)*0.6); D.post=Math.min(100,D.post+6); stAdd('deflect'); floatText(P.pos.x,P.pos.y+3.6,P.pos.z,'Відбив','info'); tone('triangle',900,600,0.1,0.06); if(e) checkBreak(e); }
  else if(r) stAdd('block');
  if(!r&&(P.guardT||0)>0.5&&g0<=0){ P.react={t:0.6,T:0.6,str:1,side:1,kind:'guard'}; }
  return r; };

// ---------- running attack and jumping attack ----------
const _au17=FEAT.atkUp;
FEAT.atkUp=function(){ if(!P.charging) return _au17();
  if(P.air&&!P.mounted&&(G.duelOn||NET.on)&&P.strikeT<0&&!P.jumpAtk){ P.charging=false; if(dSpend(curWeap().hst*1.1)){ P.jumpAtk=true; tone('sine',380,620,0.12,0.06); } return; }
  const run=!P.mounted&&(G.duelOn||NET.on)&&(keys.ShiftLeft||keys.ShiftRight)&&P.speed>3.6&&P.chargeT<0.45&&!P.exh;
  _au17();
  if(run&&P.strikeT===0&&dSpend(6)){ P.runAtk=true; P.heavyNow=true; P.chainMul=0.62; P.strikeDur*=1.1; P.strikeCd=P.strikeDur+0.28; P.sDir='t'; stAdd('run'); floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'Удар з розбігу','info'); } };
const _dg17=FEAT.dodge; FEAT.dodge=function(){ if((P.overT||0)>0) return; _dg17(); };
const _fm17=FEAT.footMove; FEAT.footMove=function(target,dt,run){ let t=_fm17(target,dt,run); if((P.overT||0)>0) t=0; return t; };

// ---------- fatigue: the foe tires with every attack ----------
const _sa17=startAtk;
startAtk=function(e,type,windMul){ const c=e.dcfg;
  if(!c.train&&(e.fat||0)>0.95&&e.cstate!=='atk'){ e.cstate='recover'; e.t=0; e.atk=null; e.tired=true; e.rec=1.8; e.fat=0.5; if(e.ring) e.ring.visible=false; return; }
  _sa17(e,type,windMul); const a=e.atk; if(!a) return;
  if(!c.train){ e.fat=Math.min(1,(e.fat||0)+0.16+0.06*Math.max(0,(a.n||1)-1)); }
  const T=D.tf; if(T&&D.foe===e){ a.wind*=T.wind; if(a.real) a.real*=T.wind; if(a.type==='combo') a.n+=T.comboAdd; } };
const _lh17=landHit;
landHit=function(e,A,type){ const r=_lh17(e,A,type); if(r==='evade') stAdd('dodge'); else if(r==='miss'&&!e.dcfg.train&&!A.unb) e.missed=true; return r; };
const _ch17=critHit; critHit=function(e,kind,heavy){ stAdd('crit'); _ch17(e,kind,heavy); };
const _ex17=execute; execute=function(e){ const r=_ex17(e); if(r) stAdd('exec'); return r; };
const _dr17=FEAT.drink; FEAT.drink=function(){ const f=P.flask; _dr17(); if(P.flask<f) stAdd('flask'); };

// ---------- props inside the ring ----------
const PROPS=[];
// ring props: a straw bale tied with rope, a barrel, a plank crate with a dark frame and a cross brace
const PROP_TEX={};
function propTex(kind){ if(PROP_TEX[kind]) return PROP_TEX[kind];
  const t=kind==='straw'?canvasTex(128,128,(x,w,h)=>{ x.fillStyle='#c9a860'; x.fillRect(0,0,w,h); for(let i=0;i<500;i++){ const v=Math.random(); x.strokeStyle=v<0.5?'rgba(150,115,50,0.55)':'rgba(235,210,140,0.6)'; x.lineWidth=0.8+Math.random(); const px=Math.random()*w, py=Math.random()*h, l=6+Math.random()*16; x.beginPath(); x.moveTo(px,py); x.lineTo(px+l,py+rand(-2,2)); x.stroke(); } })
    :canvasTex(128,128,(x,w,h)=>{ x.fillStyle='#8a6438'; x.fillRect(0,0,w,h); const n=5; for(let i=0;i<n;i++){ const y0=i*h/n; x.fillStyle=i%2?'#93693c':'#835c33'; x.fillRect(0,y0+1,w,h/n-2);
        for(let k=0;k<14;k++){ x.strokeStyle='rgba(60,38,18,0.35)'; x.lineWidth=0.7; const yy=y0+2+Math.random()*(h/n-4); x.beginPath(); x.moveTo(0,yy); x.bezierCurveTo(w*0.3,yy+rand(-1.5,1.5),w*0.7,yy+rand(-1.5,1.5),w,yy+rand(-1,1)); x.stroke(); }
        x.fillStyle='#3a2614'; x.fillRect(0,y0,w,1.5); x.fillStyle='#4a3020'; x.fillRect(5,y0+h/n/2-1.5,3,3); x.fillRect(w-8,y0+h/n/2-1.5,3,3); } });
  return PROP_TEX[kind]=t; }
function crateMesh(){ const g=new T3.Group(), W=0.8, H=0.7, wood=new T3.MeshStandardMaterial({map:propTex('planks'),roughness:0.95}), dark=mat('#4a3220'), b=0.075;
  const body=new T3.Mesh(new T3.BoxGeometry(W-0.04,H-0.04,W-0.04),wood); body.position.y=H/2; g.add(body);
  // the frame: four posts and eight rails along the edges
  for(const sx of [-1,1]) for(const sz of [-1,1]){ const post=new T3.Mesh(new T3.BoxGeometry(b,H,b),dark); post.position.set(sx*(W/2-b/2),H/2,sz*(W/2-b/2)); g.add(post); }
  for(const y of [b/2,H-b/2]) for(const s of [-1,1]){ const r1=new T3.Mesh(new T3.BoxGeometry(W,b,b),dark); r1.position.set(0,y,s*(W/2-b/2)); g.add(r1); const r2=new T3.Mesh(new T3.BoxGeometry(b,b,W),dark); r2.position.set(s*(W/2-b/2),y,0); g.add(r2); }
  // a diagonal brace on each side face
  const dl=Math.hypot(W-2*b,H-2*b), da=Math.atan2(H-2*b,W-2*b);
  for(let i=0;i<4;i++){ const br=new T3.Mesh(new T3.BoxGeometry(dl,b*0.8,0.03),dark); const a=i*Math.PI/2; br.position.set(Math.sin(a)*(W/2+0.005),H/2,Math.cos(a)*(W/2+0.005)); br.rotation.set(0,a+Math.PI/2,(i%2?1:-1)*da); g.add(br); }
  return g; }
function propMake(kind,x,z){ let m; if(kind==='bale'){ m=new T3.Group(); const straw=new T3.MeshStandardMaterial({map:propTex('straw'),roughness:1});
    const body=new T3.Mesh(new T3.CylinderGeometry(0.48,0.48,0.95,14).rotateZ(Math.PI/2),straw); m.add(body);
    for(const sx of [-0.26,0.26]){ const rope=new T3.Mesh(new T3.TorusGeometry(0.485,0.022,4,18).rotateY(Math.PI/2),mat('#6a5232')); rope.position.x=sx; m.add(rope); }
    m.position.set(x,groundH(x,z)+0.48,z); }
  else if(kind==='barrel'){ m=new T3.Group(); const b=new T3.Mesh(new T3.CylinderGeometry(0.36,0.32,0.85,10),mat('#6a4a2a')); b.position.y=0.42; m.add(b); for(const y of [0.15,0.7]){ const r=new T3.Mesh(new T3.TorusGeometry(0.355,0.025,4,14).rotateX(Math.PI/2),mat('#3a3028')); r.position.y=y; m.add(r); } m.position.set(x,groundH(x,z),z); }
  else { m=crateMesh(); m.position.set(x,groundH(x,z),z); }
  m.rotation.y=rand(0,TAU); m.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); scene.add(m);
  const P2={kind,x,z,r:kind==='bale'?0.6:kind==='barrel'?0.42:0.55,hp:3,m}; PROPS.push(P2); return P2; }
function propBreak(q,why){ const i=PROPS.indexOf(q); if(i<0) return; PROPS.splice(i,1); scene.remove(q.m); stAdd('props');
  for(let k=0;k<3;k++) FEAT.impact(q.x+rand(-0.3,0.3),groundH(q.x,q.z)+0.5,q.z+rand(-0.3,0.3),q.kind==='bale'?'dust':'wood');
  if(q.kind==='bale') for(let k=0;k<26;k++) chips.emit(q.x,groundH(q.x,q.z)+0.5,q.z,rand(-2.5,2.5),rand(0.5,3),rand(-2.5,2.5),rand(0.6,1.2),0.78,0.66,0.36,8);
  noise(0.3,q.kind==='bale'?900:500,q.kind==='bale'?400:160,1,0.25); G.shake=Math.max(G.shake,0.3); if(why) floatText(q.x,groundH(q.x,q.z)+2.2,q.z,why,'heavy'); }
function propsClear(){ while(PROPS.length){ const q=PROPS.pop(); scene.remove(q.m); } }
function propsSpawn(c,a0){ propsClear(); if(c.train||c.ringOut) return; const A=c.arena, kinds=c.key==='persian'?['crate','barrel']:c.key==='amazon'?['bale','barrel']:['bale','crate'];
  [a0+Math.PI/2+rand(-0.3,0.3),a0-Math.PI/2+rand(-0.3,0.3)].forEach((a,i)=>{ const r=A.R*rand(0.5,0.62); propMake(kinds[i],A.x+Math.sin(a)*r,A.z+Math.cos(a)*r); }); }
function propPush(pos,rad){ for(const q of PROPS){ const dx=pos.x-q.x, dz=pos.z-q.z, d=Math.hypot(dx,dz), m=q.r+rad; if(d<m&&d>1e-4){ pos.x=q.x+dx/d*m; pos.z=q.z+dz/d*m; } } }

// ---------- transformations in the last phase ----------
const TF_CFG={persian:{ph:3,kind:'dual',txt:'Аршама вихоплює другий акінак!'},spar:{ph:3,kind:'dual',txt:'Наставник бере другий меч!'},fist:{ph:3,kind:'strip',txt:'Тавр зриває сорочку!'},amazon:{ph:3,kind:'paint',txt:'Аміта малює бойові знаки!'},veteran:{ph:3,kind:'axe',txt:'Савмак береться за сокиру!'}};
function foeAxe(){ const g=new T3.Group(); const h=new T3.Mesh(new T3.CylinderGeometry(0.03,0.035,0.95,6),mat('#4a3020')); h.position.y=-0.32; g.add(h);
  const b=new T3.Mesh(new T3.BoxGeometry(0.3,0.17,0.045),new T3.MeshStandardMaterial({color:'#8a8a90',metalness:0.75,roughness:0.32})); b.position.set(0.14,-0.72,0); g.add(b); g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); return g; }
function doTransform(e){ const c=e.dcfg, T=TF_CFG[c.key]; if(!T||e.tf) return; e.tf=T.kind; e.tfPending=false; const h=e.h;
  D.tf={wind:1,comboAdd:0};
  if(T.kind==='dual'){ const cl=c.weapon==='wood'?woodSword():weaponSword('#cfd3d6','#e0b04a'); h.handL.add(cl); e._tfObj=cl; D.tf.comboAdd=1; D.tf.wind=0.9; }
  else if(T.kind==='strip'){ const sk=h.mats.find(m=>m.name==='Skin'); e._shirt=[]; h.mats.forEach((m,i)=>{ if(/Shirt/.test(m.name)&&sk){ e._shirt.push([m,m.color.clone(),i]); m.color.copy(sk.color); if(h._orig&&h._orig[i]) h._orig[i]=sk.color.clone(); } }); D.dmgMul*=1.15; D.tf.wind=0.94; }
  else if(T.kind==='paint'){ const pm=new T3.MeshBasicMaterial({color:'#b01818'}); const g=new T3.Group(); for(const sx of [-1,1]) for(const dy of [0,0.05]){ const s=new T3.Mesh(new T3.BoxGeometry(0.1,0.018,0.01),pm); s.position.set(sx*0.11,0.1-dy,0.2); s.rotation.z=sx*0.25; g.add(s); } if(h.headH){ h.headH.add(g); e._tfObj=g; } D.tf.wind=0.9; }
  else if(T.kind==='axe'){ const w=foeBlade(e); if(w&&w.o){ w.o.visible=false; e._tfHid=w.o; } const ax=foeAxe(); h.handR.add(ax); e._tfObj=ax; e._wpn=ax; D.dmgMul*=1.3; D.tf.wind=1.12; }
  metalize(h.root);
  floatText(e.pos.x,e.pos.y+3.6,e.pos.z,T.txt,'heavy'); FEAT.impact(e.pos.x,e.pos.y+0.1,e.pos.z,'dust'); dustAt(e.pos.x,e.pos.z,16,2.2); G.shake=Math.max(G.shake,0.4); noise(0.4,220,90,1,0.2); tone('sawtooth',110,70,0.5,0.06); crowd('cheer'); }
function tfUndo(e){ if(!e||!e.tf) return; if(e._tfObj&&e._tfObj.parent) e._tfObj.parent.remove(e._tfObj); if(e._tfHid){ e._tfHid.visible=true; e._wpn=e._tfHid; } if(e._shirt){ e._shirt.forEach(q=>{ q[0].color.copy(q[1]); if(e.h._orig&&e.h._orig[q[2]]) e.h._orig[q[2]]=q[1].clone(); }); }
  e.tf=null; e._tfObj=null; e._tfHid=null; e._shirt=null; e.tfPending=false; }
const _tp17=toPhase; toPhase=function(e,n){ _tp17(e,n); const T=TF_CFG[e.dcfg.key]; if(T&&T.ph===n&&!e.tf) e.tfPending=true; };
const _fr17=foeReset; foeReset=function(e){ tfUndo(e); _fr17(e); e.fat=0; e.missed=false; e.sweat=0; skinSweat(e.h,0); };

// ---------- metal sheen and sweat ----------
let ENV17=null;
try{ const es=new T3.Scene(); const sg=new T3.SphereGeometry(10,24,12), cols=[]; const pa=sg.attributes.position, top=new T3.Color('#c8d8f0'), hor=new T3.Color('#ffd8a8'), gnd=new T3.Color('#5a4630');
  for(let i=0;i<pa.count;i++){ const y=pa.getY(i)/10, c=y>0?hor.clone().lerp(top,Math.pow(y,0.6)):hor.clone().lerp(gnd,Math.min(1,-y*3)); cols.push(c.r,c.g,c.b); }
  sg.setAttribute('color',new T3.Float32BufferAttribute(cols,3)); es.add(new T3.Mesh(sg,new T3.MeshBasicMaterial({vertexColors:true,side:T3.BackSide})));
  const sun=new T3.Mesh(new T3.SphereGeometry(1.2,8,6),new T3.MeshBasicMaterial({color:new T3.Color(6,5.2,4)})); sun.position.set(5,6,4); es.add(sun);
  const pm=new T3.PMREMGenerator(renderer); ENV17=pm.fromScene(es,0.02).texture; pm.dispose(); }catch(err){ ENV17=null; }
function metalize(root){ if(!ENV17||!root) return; root.traverse(o=>{ if(!o.isMesh) return; const ms=Array.isArray(o.material)?o.material:[o.material]; for(const m of ms){ if(m&&m.isMeshStandardMaterial&&m.metalness>=0.5&&m.envMap!==ENV17){ m.envMap=ENV17; m.envMapIntensity=0.9; m.roughness=Math.min(m.roughness,0.34); m.needsUpdate=true; } } }); }
function skinPrep(h){ if(!ENV17||!h||!h.mats||h._skin) return; h._skin=h.mats.filter(m=>m.name==='Skin'); h._skin.forEach(m=>{ m.envMap=ENV17; m.envMapIntensity=0; m.needsUpdate=true; }); }
function skinSweat(h,s){ if(!h||!h._skin) return; h._skin.forEach(m=>{ m.roughness=0.85-0.42*s; m.envMapIntensity=0.45*s; }); }
metalize(P.h.root); metalize(PSHIELD); skinPrep(P.h);
for(const k in DUELS){ const e=DUELS[k].foe; if(e&&e.h){ metalize(e.h.root); skinPrep(e.h); } }

// ---------- cloth: capes, sashes and ribbons that trail the movement ----------
function torsoHolder(h){ if(h._torsoH) return h._torsoH; const bone=findBone(h.root,'Torso'); if(!bone) return null; h.root.updateMatrixWorld(true);
  const g=new T3.Group(), qb=new T3.Quaternion(), qr=new T3.Quaternion(), sb=new V(); bone.getWorldQuaternion(qb); h.root.getWorldQuaternion(qr); g.quaternion.copy(qb.invert().multiply(qr)); bone.getWorldScale(sb); g.scale.set(1/sb.x,1/sb.y,1/sb.z); bone.add(g); g.updateMatrixWorld(true);
  const aL=findBone(h.root,'UpperArm.L'), aR=findBone(h.root,'UpperArm.R'); const sh=new V(); if(aL&&aR){ const v1=new V(), v2=new V(); aL.getWorldPosition(v1); aR.getWorldPosition(v2); sh.copy(v1).add(v2).multiplyScalar(0.5); g.worldToLocal(sh); } else sh.set(0,0.45,0);
  h._torsoH={g,sh}; return h._torsoH; }
function Strip(parent,x,y,z,n,len,w0,w1,col,cape){ const segs=[]; let par=parent; const m=new T3.MeshStandardMaterial({color:col,roughness:0.95,side:T3.DoubleSide});
  for(let i=0;i<n;i++){ const s=new T3.Group(); s.position.set(i?0:x,i?-len:y,i?0:z); const w=lerp(w0,w1,i/Math.max(1,n-1)); const b=new T3.Mesh(new T3.BoxGeometry(w,len*1.08,cape?0.022:0.008).translate(0,-len/2,0),m); b.castShadow=true; s.add(b); par.add(s); segs.push(s); par=s; }
  return {segs,ax:0,az:0,vx:0,vz:0,cape:!!cape,base:cape?0.1:0}; }
function clothTick(C,root,dt,st){ if(!C||dt<=0) return; const p=root.position; let vx=0,vz=0,yr=0; if(st.x!==undefined){ vx=(p.x-st.x)/dt; vz=(p.z-st.z)/dt; yr=angDiff(st.ry,root.rotation.y)/dt; } st.x=p.x; st.z=p.z; st.ry=root.rotation.y;
  const ry=root.rotation.y, c=Math.cos(ry), s=Math.sin(ry), fwd=clamp(vx*s+vz*c,-12,12), side=clamp(vx*c-vz*s,-12,12), wind=1+STORM_U.value*3;
  for(const S of C){ const tx=S.base+clamp(fwd*(S.cape?0.11:0.09),-1.1,1.2)+Math.abs(yr)*0.04+Math.sin(G.clock*2.3+S.base*9)*0.04*wind, tz=clamp(-side*0.08+yr*0.12,-0.8,0.8)+Math.sin(G.clock*1.9+1)*0.035*wind;
    S.vx+=((tx-S.ax)*38-S.vx*6.5)*dt; S.vz+=((tz-S.az)*38-S.vz*6.5)*dt; S.ax+=S.vx*dt; S.az+=S.vz*dt; if(S.cape&&S.ax<0.04){ S.ax=0.04; if(S.vx<0) S.vx=0; }
    S.segs.forEach((g,i)=>{ g.rotation.x=S.ax*(i?0.5:1)+(S.cape&&i?0.04:0); g.rotation.z=S.az*(i?0.5:1); }); } }
function addCloth(h,o){ const out=[]; try{
  if(o.cape){ const T=torsoHolder(h); if(T){ out.push(Strip(T.g,T.sh.x,T.sh.y+0.02,T.sh.z-0.17,o.cape[1],o.cape[2],o.cape[3],o.cape[4],o.cape[0],true)); } }
  if(o.sash&&h.hipsH){ for(const sx of [-1,1]){ const S=Strip(h.hipsH,-0.2+sx*0.035,-0.04,0.12,3,o.sash[1],0.06,0.045,o.sash[0]); S.base=0.02*sx; out.push(S); } }
  if(o.ribbon&&h.headH){ for(const sx of [-1,1]){ const S=Strip(h.headH,sx*0.08,0.2,-0.2,3,0.16,0.045,0.03,o.ribbon); S.base=0.18; out.push(S); } }
  }catch(err){} return out; }
const CLOTH={persian:{cape:['#8a1e22',4,0.24,0.5,0.6],sash:['#e0b04a',0.15]},spar:{sash:['#c9a227',0.14]},fist:{sash:['#8a5a32',0.17]},amazon:{ribbon:'#c02a2a',sash:['#c02a2a',0.15]},veteran:{cape:['#5a4a38',3,0.22,0.46,0.52]}};
P.cloth=P.h.hero?[]:addCloth(P.h,{cape:['#5a2a1c',3,0.19,0.42,0.48],sash:['#e0b04a',0.13]}); P.clothSt={};
function foeCloth(e){ if(!e||!e.h||e.cloth) return; const k=e.dcfg&&e.dcfg.key; e.cloth=e.h.real?[]:addCloth(e.h,CLOTH[k]||{}); e.clothSt={}; metalize(e.h.root); skinPrep(e.h); }
for(const k in DUELS){ const e=DUELS[k].foe; if(e) foeCloth(e); }

// ---------- duel summary ----------
const sumEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);min-width:min(340px,88vw);max-width:92vw;padding:18px 22px 16px;background:rgba(20,14,8,.88);border:1px solid rgba(240,200,120,.45);border-radius:10px;color:#f2e6cc;font:600 13px/1.5 system-ui,sans-serif;text-shadow:0 1px 2px #000;z-index:9;display:none;cursor:pointer;box-shadow:0 8px 40px rgba(0,0,0,.6)';
  d.addEventListener('click',()=>{ d.style.display='none'; }); document.body.appendChild(d); return d; })();
const GRADE_RANK={S:5,A:4,B:3,C:2,D:1};
function showSummary(c,won){ const s=S17.st; if(!s||!c||c.train) return; S17.st=null; const t=Math.max(1,G.clock-s.t0);
  let sc=55+s.parry*6+s.deflect*2+s.crit*7+s.exec*6+s.clash*5+s.dodge*2+s.props*2-s.hit*5-s.flask*9; if(!won) sc=Math.min(sc,45); const gr=sc>=100?'S':sc>=80?'A':sc>=62?'B':sc>=45?'C':'D';
  if(won&&(!c.bestGrade||GRADE_RANK[gr]>GRADE_RANK[c.bestGrade])) c.bestGrade=gr;
  const tip=!won?(s.parry<2?'Не тримай блок наперед: тисни його, коли спалахне клинок':s.hit>8?'Менше розмінюйся ударами: бий після його серій':'Майже! Бережи кумис на третю фазу'):s.hit>6?'Більше парирувань, менше пропущених ударів':s.flask>1?'Спробуй без кумису':s.crit<2?'Шукай рипости й удари в спину':'Майстерно';
  const row=(a,b)=>'<div style="display:flex;justify-content:space-between;gap:24px"><span style="opacity:.8">'+a+'</span><b>'+b+'</b></div>';
  const col={S:'#ffd860',A:'#9fe07a',B:'#8fc8ff',C:'#e8c8a0',D:'#e07a6a'}[gr];
  sumEl.innerHTML='<div style="text-align:center;letter-spacing:.14em;font-size:11px;opacity:.75">'+(won?'ПЕРЕМОГА':'ПОРАЗКА')+' · '+c.title+'</div>'+
    '<div style="text-align:center;font:800 52px/1.1 Georgia,serif;color:'+col+';margin:4px 0 8px">'+gr+'</div>'+
    row('Час',Math.floor(t/60)+':'+String(Math.round(t%60)).padStart(2,'0'))+row('Парирування',s.parry)+row('Відбиті удари',s.deflect)+row('Блоки',s.block)+row('Ухили',s.dodge)+row('Зіткнення клинків',s.clash)+row('Рипости й удари в спину',s.crit)+row('Добивання',s.exec)+row('Пропущено ударів',s.hit+' ('+Math.round(s.dmg)+' шкоди)')+row('Кумис',s.flask)+
    (s.run||s.jump?row('Удари з розбігу / у стрибку',s.run+' / '+s.jump):'')+
    '<div style="margin-top:8px;text-align:center;color:#f6d890">'+tip+'</div>'+(c.bestGrade?'<div style="text-align:center;font-size:11px;opacity:.7;margin-top:2px">Найкраща оцінка: '+c.bestGrade+'</div>':'')+
    '<div style="text-align:center;font-size:11px;opacity:.55;margin-top:6px">Клацни, щоб закрити</div>';
  sumEl.style.display='block'; clearTimeout(sumEl._t); sumEl._t=setTimeout(()=>{ sumEl.style.display='none'; },11000); }

// ---------- duel start / end ----------
const _sd17=startDuel;
startDuel=function(c){ const was=D.on; _sd17(c); if(D.on&&!was){ const e=D.foe; S17.st=stNew(); sumEl.style.display='none'; D.tf=null; P.jumpAtk=false; P.runAtk=false; P.overT=0; if(e){ tfUndo(e); e.fat=0; foeCloth(e); }
  const A=D.cfg.arena; propsSpawn(D.cfg,Math.atan2(P.pos.x-A.x,P.pos.z-A.z)); } };
FEAT.startDuel=startDuel;
const _de17=duelEnd; duelEnd=function(){ _de17(); setTimeout(()=>{ if(!D.on) propsClear(); },6000); P.jumpAtk=false; };
const _dw17=duelWin; duelWin=function(e){ const c=e.dcfg; _dw17(e); setTimeout(()=>showSummary(c,true),2800); };
const _dl17=FEAT.duelLose; FEAT.duelLose=function(why){ const c=D.cfg; _dl17(why); if(c&&!c.train) setTimeout(()=>showSummary(c,false),2300); };

// ---------- the foe: clashes, misses, pins, props, fatigue, transformation ----------
const _champ17=FEAT.champ;
FEAT.champ=function(e,dt){ const active=D.on&&D.foe===e, c=e.dcfg;
  if(active&&!c.train&&e.cstate==='atk'&&e.atk&&e.atk.stage==='wind'&&['thrust','combo'].includes(e.atk.type)&&c.weapon!=='fists'&&curWeapKey()!=='fists'&&P.strikeT>=0&&!P.struck){
    const a=e.atk, A=c.A[a.type], left=(a.wind+(a.delay||0))-e.t, k=P.strikeT/(P.strikeDur||0.4), hk=P.hitK||0.4, dist=dP(e.pos), toP=Math.atan2(P.pos.x-e.pos.x,P.pos.z-e.pos.z);
    if(left<0.14&&k>hk-0.28&&k<hk&&dist<Math.min(FEAT.reach(),A.range)+0.4&&FEAT.inArc(e)&&Math.abs(angDiff(e.facing,toP))<0.9){
      P.strikeT=-1; P.struck=true; P.heavyNow=false; P.runAtk=false; e.cstate='recover'; e.t=0; e.rec=0.6; e.atk=null; if(e.ring) e.ring.visible=false;
      const ux=(P.pos.x-e.pos.x)/(dist||1), uz=(P.pos.z-e.pos.z)/(dist||1); P.kb.x+=ux*3; P.kb.z+=uz*3; e.kb.x-=ux*3; e.kb.z-=uz*3;
      const mx=(P.pos.x+e.pos.x)/2, mz=(P.pos.z+e.pos.z)/2, my=(P.pos.y+e.pos.y)/2+1.5; sparkBurst(mx,my,mz,30,1,0.85,0.45,6); for(let i=0;i<10;i++) sparks.emit(mx,my,mz,rand(-4,4),rand(-1,3),rand(-4,4),rand(0.1,0.25),2,1.9,1.6,0);
      tone('square',1750,900,0.18,0.12); tone('sine',2600,2300,0.4,0.05); noise(0.1,2500,1200,2,0.2); G.hitstop=0.1; G.slow=Math.max(G.slow,0.35); G.shake=Math.max(G.shake,0.4);
      P.react={t:0.4,T:0.4,str:0.8,side:1,kind:'guard'}; e.react={t:0.45,T:0.45,str:1,side:-1,kind:'guard'}; P.fst=Math.max(0,P.fst-6); D.post=Math.min(100,D.post+10); checkBreak(e);
      floatText(mx,my+1.6,mz,'Клинки зіткнулись!','heavy'); FEAT.beat(0.6,'parry'); stAdd('clash'); crowd('cheer'); } }
  const ev0=e.cstate;
  _champ17(e,dt);
  if(!active) return;
  if(e.cstate==='evade'&&!e._ev){ e._ev=true; e.fat=Math.min(1,(e.fat||0)+0.1); if(e.pinned){ e.cstate='circle'; e.t=0; e.cd=0.3; floatText(e.pos.x,e.pos.y+3,e.pos.z,'Нікуди тікати!','info'); } }
  if(e.cstate!=='evade') e._ev=false;
  if(e.cstate!=='recover') e.missed=false;
  else if(e.missed&&!e.missRec){ e.missRec=true; e.rec*=1.3; } if(!e.missed) e.missRec=false;
  // pinned: near the fence with Argis between him and the centre
  if(!c.ringOut&&!c.train){ const A=c.arena, ox=e.pos.x-A.x, oz=e.pos.z-A.z, ol=Math.hypot(ox,oz)||1, hx=e.pos.x-P.pos.x, hz=e.pos.z-P.pos.z, hl=Math.hypot(hx,hz)||1;
    const pin=ol>A.R-1.5&&(ox*hx+oz*hz)/(ol*hl)>0.55&&hl<4.5; if(pin&&!e.pinned){ floatText(e.pos.x,e.pos.y+3.2,e.pos.z,'Притиснутий до огорожі','info'); } e.pinned=pin; }
  // props: the foe walks round them, a charge into one knocks him silly
  for(const q of PROPS){ const d=Math.hypot(e.pos.x-q.x,e.pos.z-q.z); if(e.cstate==='atk'&&e.atk&&e.atk.stage==='run'&&d<q.r+0.7){ propBreak(q,'Врізався!'); e.cstate='stun'; e.t=0; e.atk=null; if(e.ring) e.ring.visible=false; e.kb.set(0,0,0); D.post=Math.min(100,D.post+18); crowd('cheer'); break; } }
  propPush(e.pos,0.45); e.pos.y=floorAt(e.pos.x,e.pos.z); e.root.position.copy(e.pos);
  if(e.tfPending&&e.cstate==='phase'&&e.t>0.9) doTransform(e);
  if(e.cloth) clothTick(e.cloth,e.root,dt,e.clothSt);
  e.sweat=Math.min(1,(e.sweat||0)+dt*(0.004+(e.fat||0)*0.01)); skinSweat(e.h,e.sweat); };
const _chHit17=FEAT.champHit;
FEAT.champHit=function(e,dmg,fx,fz,src,proj){ const hp0=e.hp; _chHit17(e,dmg,fx,fz,src,proj); if(!D.on||D.foe!==e) return;
  if(e.pinned&&hp0>e.hp){ const heavy=proj&&proj.guardBreak; D.post=Math.min(100,D.post+(heavy?15:6)); e.kb.set(0,0,0); if(heavy&&e.cstate!=='broken'&&e.cstate!=='phase'){ e.cstate='stun'; e.t=0.35; e.atk=null; if(e.ring) e.ring.visible=false; floatText(e.pos.x,e.pos.y+3.6,e.pos.z,'Об огорожу!','heavy'); noise(0.2,180,90,1,0.2); } checkBreak(e); } };

// ---------- the hero, every frame ----------
const _fp17=FEAT.footPose;
FEAT.footPose=function(p,dt){ const struck0=P.struck, air0=P._air17;
  _fp17(p,dt);
  P._air17=P.air;
  if(P.mounted) { if(P.cloth) clothTick(P.cloth,P.h.root,dt,P.clothSt); return; }
  if(P.overT>0) P.overT-=dt;
  // anticipation and follow-through on the strike clip, plus the direction of the blow
  if(P.strikeT>=0){ const k=clamp(P.strikeT/(P.strikeDur||0.4),0,1), hk=P.hitK||0.4, C=P.h.clip;
    if(C&&C.hs){ const n=C.name, hf=HITF[n]||0.45, dur=cd(n); C.at=dur*(k<hk?hf*swingCurve(k,hk)/hk:hf+(1-hf)*(swingCurve(k,hk)-hk)/(1-hk)); }
    if(!(P.h.hero&&C&&C.hs)) applyDir(p,P.sDir,swingV(k,hk),P.runAtk?1.2:1); // Argis has a staged blow for every direction
    if(P.runAtk&&k<0.45){ P.pos.x+=Math.sin(P.heading)*4.2*dt; P.pos.z+=Math.cos(P.heading)*4.2*dt; if(Math.random()<0.5) dustAt(P.pos.x,P.pos.z,1,0.8); } }
  else { if(P.runAtk){ P.runAtk=false; P.overT=Math.max(P.overT||0,0.35); }
    const s=1-(G.clock-(P.lastStrikeEnd||-9))/0.32; if(s>0&&s<1){ AD(p,'aRx',0.35*s); AD(p,'ux',0.07*s); } }
  // jumping attack: blade raised in the air, slam on landing
  if(P.jumpAtk){ if(P.air){ AD(p,'aRx',-1.4); AD(p,'ux',-0.22); AD(p,'aLz',0.4); }
    else { P.jumpAtk=false; P.strikeCd=0; P.heavyNow=true; strike(); if(P.strikeT===0){ P.strikeDur=0.42; P.strikeCd=0.5; P.hitK=0.14; P.lockHeading=P.heading; P.chainMul=0.7; FEAT.heroStrikeClip(true); P.sDir='J'; P.overT=0.5; stAdd('jump');
        G.shake=Math.max(G.shake,0.5); noise(0.25,200,80,1,0.25); for(let i=0;i<22;i++){ const an=i/22*TAU; smoke.emit(P.pos.x+Math.sin(an)*0.6,P.pos.y+0.15,P.pos.z+Math.cos(an)*0.6,Math.sin(an)*3,0.4,Math.cos(an)*3,0.6,0.82,0.7,0.52,0); } floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'Удар у стрибку','info'); } } }
  // a blow that lands on a prop
  if(!struck0&&P.struck&&P.strikeT>=0&&PROPS.length){ for(const q of PROPS.slice()){ const d=Math.hypot(q.x-P.pos.x,q.z-P.pos.z), a=Math.atan2(q.x-P.pos.x,q.z-P.pos.z); if(d<FEAT.reach()+q.r*0.5&&Math.abs(angDiff(P.heading,a))<curWeap().arc){ q.hp-=(P.heavyNow||P.sDir==='H'||P.sDir==='J')?3:1; if(q.hp<=0) propBreak(q); else { FEAT.impact(q.x,groundH(q.x,q.z)+0.6,q.z,q.kind==='bale'?'dust':'wood'); q.m.rotation.y+=rand(-0.2,0.2); sfx.block(); } } } }
  if(D.on) propPush(P.pos,0.4);
  // turning on the spot: the feet step instead of sliding
  const dh=angDiff(P._lh17===undefined?P.heading:P._lh17,P.heading)/Math.max(dt,1e-3); P._lh17=P.heading;
  if(Math.abs(dh)>1.4&&P.speed<0.4&&!P.air&&P.strikeT<0&&P.dodgeT<=0&&!P.h.clip) P.shufT=0.32;
  if(P.shufT>0){ P.shufT-=dt; P.shufPh=(P.shufPh||0)+dt*9; const s=Math.sin(P.shufPh); AD(p,'lL',-0.6*Math.max(0,s)); AD(p,'lR',-0.6*Math.max(0,-s)); AD(p,'by',-0.03); }
  // breathing: heavier the lower the stamina; an exhausted fighter lets the blade drop
  if(!isFinite(P.fst)) P.fst=100; if(!isFinite(P.heading)) P.heading=0;
  if(D.on||P.lock){ const fat=clamp(1-P.fst/100,0,1)+(P.exh?0.3:0), br=Math.sin(G.clock*(1.6+2.4*fat)*TAU*0.5);
    AD(p,'ux',br*0.03*(0.4+fat)); AD(p,'aLz',br*0.04*fat); AD(p,'aRz',-br*0.04*fat); AD(p,'by',br*0.012*(0.4+fat));
    if(fat>0.55&&P.strikeT<0&&!P.block&&!P.charging&&!P.h.clip){ const d=Math.min(1,(fat-0.55)/0.45); AD(p,'aRx',0.55*d); AD(p,'ux',0.14*d); AD(p,'aLx',0.3*d); }
    if(P.exh&&Math.random()<dt*0.9) noise(0.5,500,250,0.8,0.035);
    if(D.on){ P.h.sweat=Math.min(1,(P.h.sweat||0)+dt*(0.004+fat*0.01)); skinSweat(P.h,P.h.sweat); } }
  if(P.cloth) clothTick(P.cloth,P.h.root,dt,P.clothSt); };
const _rest17=restAt; restAt=function(b){ _rest17(b); setTimeout(()=>{ P.h.sweat=0; skinSweat(P.h,0); },700); };

// ---------- the foe's body: direction of blows, breathing, misses, transformations, turning steps ----------
const _fa17=FEAT.foeAnim;
FEAT.foeAnim=function(e,p){ _fa17(e,p); if(!D.on||D.foe!==e) return; const c=e.dcfg, st=e.cstate, a=e.atk;
  const dt=clamp(G.clock-(e._fc||G.clock),0,0.1); e._fc=G.clock;
  if(p.walk===1) p.walk=clamp((e._sp||0)/3.0,0.45,1.12);
  // direction of the blow: combo blows alternate right, left, overhead; thrusts lunge
  if(st==='atk'&&a&&a.stage==='wind'){ const W=a.wind+(a.delay||0), f=clamp(e.t/W,0,1), v=f<0.85?-Math.sin(f/0.85*Math.PI/2):-1+2*(f-0.85)/0.15;
    const dir=a.type==='combo'?['r','l','o'][a.i%3]:a.type==='thrust'||a.type==='feint'?'t':null; e.h.sDir=dir; if(dir&&!e.h.real) applyDir(p,dir,v,0.8); e._lastDir=dir; }
  else if((st==='recover'||(st==='atk'&&a&&a.stage==='hit'))&&e.t<0.3&&e._lastDir&&!e.h.real){ applyDir(p,e._lastDir,1-e.t/0.3,0.8); }
  // a missed blow drags him forward off balance
  if(st==='recover'&&e.missed&&e.t<0.5){ const r=1-e.t/0.5; AD(p,'ux',0.4*r); AD(p,'bz',0.2*r); AD(p,'aRx',0.4*r); if(e.t<0.05&&!e._mt){ e._mt=true; dustAt(e.pos.x,e.pos.z,5,1); } } else e._mt=false;
  // fatigue
  if(!c.train){ e.fat=Math.max(0,(e.fat||0)-dt*(st==='circle'?0.035:st==='recover'?0.05:0.01)); const fat=e.fat, br=Math.sin(G.clock*(1.4+2.6*fat)*Math.PI+e.phase);
    AD(p,'ux',br*0.03*(0.4+fat)); AD(p,'aLz',br*0.04*fat); AD(p,'by',br*0.012*(0.4+fat));
    if(fat>0.6&&st==='circle'&&!e.h.clip){ const d=(fat-0.6)/0.4; AD(p,'aRx',0.5*d); AD(p,'ux',0.12*d); }
    if(fat>0.8&&Math.random()<dt*0.8) noise(0.45,450,220,0.8,0.03); }
  // second weapon held ready
  if(e.tf==='dual'&&(st==='circle'||st==='recover')&&!e.h.clip){ AD(p,'aLx',-0.7); AD(p,'aLz',0.15); }
  // turning on the spot
  const dh=angDiff(e._lf===undefined?e.facing:e._lf,e.facing)/Math.max(dt,1e-3); e._lf=e.facing;
  if(Math.abs(dh)>1.4&&(e._sp||0)<0.4&&!e.h.clip) e.shufT=0.3;
  if(e.shufT>0){ e.shufT-=dt; e.shufPh=(e.shufPh||0)+dt*9; const s=Math.sin(e.shufPh); AD(p,'lL',-0.6*Math.max(0,s)); AD(p,'lR',-0.6*Math.max(0,-s)); } };
const _pol17=FEAT.polish; const _rideRoot={position:P.pos,rotation:{y:0}};
FEAT.polish=function(dt,real){ _pol17(dt,real); if(P.mounted&&P.cloth){ _rideRoot.rotation.y=P.heading; clothTick(P.cloth,_rideRoot,real,P.clothSt); } };
FEAT.S17=S17; FEAT.PROPS=PROPS;

/* ======================================================================
   18. PERFORMANCE: a fixed set of four real point lights shared by all fires and torches
   (every extra light costs on every pixel), and cheaper skeletons for far or off-screen people
   ====================================================================== */
const LMGR={real:[],virt:[],t:0};
(function lightMgr(){ try{ scene.updateMatrixWorld(true); const list=[]; scene.traverse(o=>{ if(o.isPointLight) list.push(o); });
  for(const l of list){ l.visible=false; LMGR.virt.push(l); }
  for(let i=0;i<4;i++){ const r=mkPointLight(0xff7a2a,0,20,2); r.position.set(0,-80,0); scene.add(r); LMGR.real.push(r); } }catch(err){} })();
const _lw=new V();
FEAT.lightTick=function(){ if(!LMGR.real.length) return; const cx=camera.position.x, cz=camera.position.z, cand=[];
  for(const l of LMGR.virt){ if(!(l.intensity>0.01)) continue; let p=l.parent, on=true, dd=0; while(p&&dd++<24){ if(p.visible===false&&p!==l){ on=false; break; } p=p.parent; } if(!on) continue;
    l.getWorldPosition(_lw); const d=Math.hypot(_lw.x-cx,_lw.z-cz); if(d>(l.distance||30)+30) continue; cand.push({l,d,x:_lw.x,y:_lw.y,z:_lw.z}); }
  cand.sort((a,b)=>a.d-b.d);
  for(let i=0;i<LMGR.real.length;i++){ const r=LMGR.real[i], c=cand[i]; if(!c){ r.intensity=0; continue; } const fade=clamp(1-(c.d-(c.l.distance||30))/30,0,1);
    r.position.set(c.x,c.y,c.z); r.color.copy(c.l.color); r.intensity=c.l.intensity*fade; r.distance=c.l.distance; r.decay=c.l.decay; } };
const _post18=FEAT.post; FEAT.post=function(real){ _post18(real); FEAT.lightTick(); };
// skeleton level of detail: people far from the camera or behind it animate at a lower rate
const _fwd18=new V();
FEAT.animLod=function(h,dt){ if(!h||h===P.h||!h.root) return dt; const p=h.root.position, dx=p.x-camera.position.x, dz=p.z-camera.position.z, d=Math.hypot(dx,dz);
  camera.getWorldDirection(_fwd18); const behind=(dx*_fwd18.x+dz*_fwd18.z)<-2&&d>6;
  const every=behind?(d>20?8:4):d>70?4:d>40?2:1; if(every===1){ h._lacc=0; return dt; }
  h._lacc=(h._lacc||0)+dt; h._lfr=((h._lfr||0)+1)%every; if(h._lfr) return -1; const a=h._lacc; h._lacc=0; return a; };

/* ======================================================================
   19. MORE LIFE AND MORE FIGHT: eyes that follow, a camp that talks, a horse with weight,
   victory and defeat, opponents' entrances, quickstep, shield bash, flanking, wounds,
   new tricks, two against one, rematch and best scores
   ====================================================================== */
// ---------- where people look ----------
const _lk=new V(); let heroLookT=0, heroLook=null;
FEAT.lookPose=function(h,p){ if(!h.root||h.riding) return; const rp=h.root.position; if(Math.hypot(rp.x-camera.position.x,rp.z-camera.position.z)>45) return;
  let tx=null,ty=0,tz=0;
  if(h===P.h){ if(P.mounted) return;
    const L=(P.lock&&!P.lock.dead)?P.lock:(D.on?D.foe:null);
    if(L){ tx=L.pos.x; ty=L.pos.y+1.55; tz=L.pos.z; }
    else if(G.talk&&G.talk.e){ const t=G.talk.e.pos; tx=t.x; ty=t.y+1.5; tz=t.z; }
    else { heroLookT-=1/60; if(heroLookT<=0){ heroLookT=0.6; heroLook=null; let bd=6; for(const e of ents){ if(e===P||e.dead||!e.h||e.hostile) continue; const d=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(d<bd&&Math.abs(angDiff(P.heading,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)))<1.5){ bd=d; heroLook=e; } } }
      if(heroLook){ tx=heroLook.pos.x; ty=heroLook.pos.y+1.4; tz=heroLook.pos.z; } } }
  else { const d=Math.hypot(P.pos.x-rp.x,P.pos.z-rp.z); const duel=D.on&&D.pair?D.pair.some(x=>x&&x.h===h):D.on&&D.foe&&D.foe.h===h;
    if(duel||(d<7&&G.state==='play'&&!P.dead)){ tx=P.pos.x; ty=P.pos.y+(P.mounted?2.6:1.55); tz=P.pos.z; } }
  if(tx===null) return;
  const base=h.root.rotation.y+(p.bry||0)+(p.uy||0)*0.8, dx=tx-rp.x, dz=tz-rp.z, rel=angDiff(base,Math.atan2(dx,dz)); if(Math.abs(rel)>2.1) return;
  const dist=Math.hypot(dx,dz)||1, w=h.clip?0.5:1; p.hy=(p.hy||0)+clamp(rel,-1.05,1.05)*w; p.hx=(p.hx||0)+clamp(-Math.atan2(ty-(rp.y+1.55),dist)*0.8,-0.4,0.45)*w; };

// ---------- the camp talks, and people get up instead of popping up ----------
const _job19=FEAT.job;
FEAT.job=function(job,e,p,dt,ck,dist){ const ox=e.pos.x, oz=e.pos.z; const r=_job19(job,e,p,dt,ck,dist); if(!r) return r;
  const sitting=p.by<-0.3; e._sitK=clamp((e._sitK===undefined?(sitting?1:0):e._sitK)+(sitting?1:-1)*dt*1.6,0,1);
  if(!sitting&&e._sitK>0){ const k=e._sitK; p.by=lerp(p.by,-0.5,k); p.lL=lerp(p.lL,-1.4,k); p.lR=lerp(p.lR,-1.3,k); p.ux=lerp(p.ux,0.35,k); p.walk=(p.walk||0)*(1-k); e.pos.x=lerp(e.pos.x,ox,k); e.pos.z=lerp(e.pos.z,oz,k); }
  if(job==='eat'||(job==='sched'&&sitting&&e.sched&&e.sched.some(s=>s.job==='eat'))){ const t=G.clock*0.35+e.phase*2.1, talk=Math.sin(t)>0.55;
    if(talk&&p.aRx>-1.5){ p.aLx=-1.1+Math.sin(G.clock*3.1+e.phase)*0.35; p.aLz=0.35; p.uy+=Math.sin(G.clock*1.3)*0.15; p.hy=(p.hy||0)+Math.sin(G.clock*0.9+e.phase)*0.3; }
    else p.hx=(p.hx||0)+Math.max(0,Math.sin(G.clock*2.2+e.phase))*0.18; }
  return r; };

// ---------- opponents enter the ring each in their own way; victory, defeat, the defeated bows ----------
const _fa19=FEAT.foeAnim;
FEAT.foeAnim=function(e,p){ _fa19(e,p); const c=e.dcfg; if(!c) return; const t=e.t, st=e.cstate;
  if(st==='intro'){ const k=c.key; if(e.h.clip) clipOff(e.h);
    if(k==='persian'){ if(t<1.2){ p.aRx=-0.2; p.aLx=-1.25; p.ux=-0.05; } else if(t<2.0){ const u=(t-1.2)/0.8; p.aRx=lerp(-0.2,-2.9,u); p.aLx=-1.25; p.ux=-0.15*u; p.hx=-0.25*u; } else { p.aRx=lerp(-2.9,-1.2,Math.min(1,(t-2)/0.6)); p.aLx=-1.1; p.ux=0.1; } }
    else if(k==='spar'||k==='pair'){ if(t<1.4){ p.aRx=-2.35; p.aRz=0.55; p.uy=0.1; } else if(t<2.3){ const u=Math.sin((t-1.4)/0.9*Math.PI); p.ux=0.5*u; p.hx=0.35*u; p.aRx=-0.6; p.aLx=-0.3; } else { p.aRx=-1.0; } }
    else if(k==='fist'){ if(t<2.2){ p.aLz=0.3+0.3*Math.sin(t*6); p.aRz=-0.3-0.3*Math.sin(t*6+1.5); p.uy=0.28*Math.sin(t*3); p.by=0.03*Math.sin(t*6); p.aLx=-0.4; p.aRx=-0.4; p.hy=0.35*Math.sin(t*2.5); } else { const b=Math.abs(Math.sin(t*9)); p.aLx=-1.45; p.aRx=-1.45; p.aLz=-0.45*b; p.aRz=0.45*b; p.ux=0.15; if(b>0.97&&!e._clap){ e._clap=true; noise(0.06,300,120,1,0.1); } if(b<0.5) e._clap=false; } }
    else if(k==='amazon'){ if(t<2.4){ const w=t*11; p.aRx=-1.3+Math.sin(w)*0.9; p.aRz=-0.4+Math.cos(w)*0.5; p.aLx=-1.3+Math.sin(w+Math.PI)*0.9; p.aLz=0.4-Math.cos(w)*0.5; p.uy=0.15*Math.sin(t*2); } else { p.aRx=-2.0; p.aLx=-2.0; p.aRz=0.55; p.aLz=-0.55; p.ux=-0.1; } }
    else if(k==='veteran'){ if(t<1.2){ p.ux=-0.35; p.aRx=-2.6; p.aLx=-2.6; p.aLz=0.3; p.aRz=-0.3; } else if(t<2.2){ p.hy=Math.sin(t*9)*0.45; p.hx=0.15; p.aRx=-0.5; p.aLx=-0.4; } else { p.ux=0.12; p.aRx=-1.1; } } }
  if(st==='yield'&&!c.lethal&&(e.yT||0)>1.8){ if(e.h.clip) clipOff(e.h); const u=e.yT-1.8; p.lL=0; p.lR=0; p.by=0; p.ux=u<1.0?0.55*Math.sin(Math.min(1,u)*Math.PI):0.05; p.hx=u<1?0.35:0; p.aRx=u>1.0?-1.3:-0.3; p.aLx=-0.2; }
  if(e.tauntT>0){ if(e.h.clip) clipOff(e.h); p.aRx=-2.8; p.aLx=-2.8; p.aLz=0.4; p.aRz=-0.4; p.ux=-0.15; p.by=Math.abs(Math.sin(G.clock*8))*0.06; }
  // wounds show in the gait and the guard
  const I=e.inj; if(I&&D.on){ if(I.leg&&(e._sp||0)>0.5){ AD(p,'by',-0.06*I.leg*Math.max(0,Math.sin(e.phase*2))); AD(p,'ux',0.05*I.leg); } if(I.arm&&st==='circle') AD(p,'aRx',0.25*I.arm); }
  if(st==='atk'&&e.atk&&e.atk.type==='retreat'){ AD(p,'ux',-0.12); AD(p,'aRx',0.5); } };

// ---------- quickstep (C), roll on a double tap ----------
const _dg19=FEAT.dodge;
FEAT.dodge=function(){ if(!(D.on||P.lock)||P.mounted) return _dg19();
  if(G.clock-(P.qsAt||-9)<0.38){ P.qsT=0; P.qsAt=-9; return _dg19(); }
  if(G.state!=='play'||P.dead||P.air||G.cine||P.drinkT>0||(P.overT||0)>0||(P.qsCd||0)>0||P.bashT>0||P.loseT>0) return;
  if(P.strikeT>=0){ const k=P.strikeT/(P.strikeDur||0.35); if(k<0.55) return; P.strikeT=-1; }
  if(!dSpend(10)) return; const inp=readMove(); P.qsA=inp.len>0.2?Math.atan2(inp.x,inp.z):P.heading+Math.PI; P.qsT=0.2; P.qsAt=G.clock; P.qsCd=0.26; P.iframes=Math.max(P.iframes,0.17); P.dodgeAt=G.clock; P.block=false; FEAT.trainLate('dodge');
  noise(0.1,900,2000,1.4,0.07); for(let i=0;i<4;i++) smoke.emit(P.pos.x+rand(-0.3,0.3),P.pos.y+0.15,P.pos.z+rand(-0.3,0.3),rand(-0.8,0.8),rand(0.2,0.6),rand(-0.8,0.8),rand(0.35,0.6),0.8,0.68,0.52,0); };

// ---------- shield bash (G) ----------
FEAT.bash=function(){ if(G.state!=='play'||P.dead||P.mounted||!(D.on||NET.on)||P.bashT>0||P.strikeT>=0||P.dodgeT>0||P.drinkT>0||P.air||P.loseT>0) return;
  if((P.bashCd||0)>0){ floatText(P.pos.x,P.pos.y+2.8,P.pos.z,'Щит ще не готовий','block'); return; }
  if(P.exh){ floatText(P.pos.x,P.pos.y+2.8,P.pos.z,'Видихся','block'); return; } if(!dSpend(26)) return; P.bashT=0.62; P.bashHit=false; P.bashCd=2.4; P.block=false; P.charging=false; noise(0.12,500,250,1,0.06); };
function bashImpact(){ const fists=curWeapKey()==='fists'; let tgt=null, bd=2.8; for(const e of (D.pair||[D.foe])){ if(!e||e.out||e.dead) continue; const d=dP(e.pos); if(d<bd&&Math.abs(angDiff(P.heading,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)))<0.95){ bd=d; tgt=e; } }
  if(!tgt){ noise(0.1,300,150,1,0.05); return; } const e=tgt, ux=(e.pos.x-P.pos.x)/(bd||1), uz=(e.pos.z-P.pos.z)/(bd||1); if(D.pair) D.foe=e;
  const sx=P.pos.x+ux*0.7, sz=P.pos.z+uz*0.7; FEAT.impact(sx,P.pos.y+1.2,sz,fists?'dust':'wood',{x:ux,z:uz}); for(let i=0;i<10;i++){ const an=i/10*TAU; smoke.emit(e.pos.x+Math.sin(an)*0.5,e.pos.y+0.15,e.pos.z+Math.cos(an)*0.5,Math.sin(an)*1.5+ux*1.5,0.4,Math.cos(an)*1.5+uz*1.5,0.5,0.82,0.7,0.52,0); }
  pTone('sine',120,60,0.22,0.12); noise(0.16,220,90,1,0.22); G.shake=Math.max(G.shake,0.4); G.hitstop=0.07; stAdd('bash');
  // the same trick works less each time: a foe bashed again within a few seconds braces for it, the third time he catches the shield
  const recent=G.clock-(e.bashedAt||-99)<6; e.bashN=recent?(e.bashN||0)+1:1; e.bashedAt=G.clock;
  if(e.bashN>=3&&e.cstate!=='broken'&&e.cstate!=='stun'){ e.bashN=0; floatText(e.pos.x,e.pos.y+3.2,e.pos.z,'Перехопив щит!','hurt'); P.react={t:0.6,T:0.6,str:1,side:1,kind:'guard'}; P.hitStun=Math.max(P.hitStun||0,0.6); P.fst=Math.max(0,P.fst-15); P.kb.x-=ux*3; P.kb.z-=uz*3; if(e.cstate==='circle'||e.cstate==='recover') startAtk(e,'thrust',0.45); crowd(e.dcfg.key==='persian'?'cheer':'groan'); return; }
  const weak=e.bashN>=2;
  if(e.cstate==='atk'&&e.atk&&e.atk.stage==='wind'&&e.atk.type!=='charge'){ e.cstate='recover'; e.t=0; e.rec=weak?0.5:0.85; e.atk=null; if(e.ring) e.ring.visible=false; D.post=Math.min(100,D.post+(weak?6:16)); e.kb.x+=ux*3; e.kb.z+=uz*3; e.react={t:0.55,T:0.55,str:1,side:1,kind:'guard'}; floatText(e.pos.x,e.pos.y+3.2,e.pos.z,weak?'Збив, але він готовий':'Збив атаку!','heavy'); if(!weak) crowd('cheer'); }
  else if(['circle','recover','evade'].includes(e.cstate)){ const k=(fists||e.dcfg.ringOut?7:4.5)*(weak?0.5:1); e.kb.x+=ux*k; e.kb.z+=uz*k; D.post=Math.min(100,D.post+(weak?2:5)); e.react={t:0.45,T:0.45,str:weak?0.5:0.8,side:1,kind:'side'}; floatText(e.pos.x,e.pos.y+3,e.pos.z,weak?'Встояв':fists?'Поштовх!':'Удар щитом','info'); }
  else { e.kb.x+=ux*2; e.kb.z+=uz*2; }
  checkBreak(e); }

// ---------- hero, every frame: quickstep, bash, wounds, victory and defeat ----------
P.inj={leg:0,arm:0};
const _fp19=FEAT.footPose;
FEAT.footPose=function(p,dt){ _fp19(p,dt); if(P.mounted) return;
  if(P.qsCd>0) P.qsCd-=dt;
  if(P.qsT>0){ P.qsT-=dt; const k=Math.max(0,P.qsT/0.2), sp=13*Math.pow(k,0.7); P.pos.x+=Math.sin(P.qsA)*sp*dt; P.pos.z+=Math.cos(P.qsA)*sp*dt;
    const rel=angDiff(P.heading,P.qsA), side=Math.sin(rel), back=-Math.cos(rel); AD(p,'by',-0.1*k); AD(p,'ux',-0.18*back*k+0.08); AD(p,'uy',-side*0.3*k); AD(p,'bry',side*0.15*k); AD(p,'lzL',0.25*k); AD(p,'lzR',-0.25*k); AD(p,'aLz',0.3*k); }
  if(P.bashCd>0) P.bashCd-=dt;
  if(P.bashT>0){ P.bashT-=dt; const k=1-P.bashT/0.62; if(P.h.clip) clipOff(P.h); const L=P.lock&&!P.lock.dead?P.lock:D.foe; if(L&&k<0.3) P.heading=turnTo(P.heading,Math.atan2(L.pos.x-P.pos.x,L.pos.z-P.pos.z),14*dt);
    if(k<0.32){ const u=Math.sin(k/0.32*Math.PI/2); p.aLx=-1.25; p.aLz=-0.35*u; p.uy=0.55*u; p.ux=0.18*u; p.by=-0.14*u; p.bz=-0.12*u; p.aRx=-0.6; p.aRz=-0.5*u; p.lL=-0.35*u; p.lR=0.15*u; }
    else if(k<0.55){ const u=(k-0.32)/0.23, s=Math.sin(Math.min(1,u*1.3)*Math.PI/2); p.aLx=-1.25-0.45*s; p.aLz=-0.35+0.45*s; p.uy=0.55-1.0*s; p.ux=0.18+0.32*s; p.by=-0.14+0.04*s; p.bz=-0.12+0.42*s; p.aRx=-0.6+0.3*s; p.aRz=-0.5; p.lL=-0.35-0.45*s; p.lR=0.15+0.3*s;
      P.pos.x+=Math.sin(P.heading)*5.2*dt; P.pos.z+=Math.cos(P.heading)*5.2*dt; if(Math.random()<0.5) dustAt(P.pos.x,P.pos.z,1,0.8); }
    else { const u=(k-0.55)/0.45, r=1-u; p.aLx=-1.7*r-0.6*u; p.aLz=0.1*r; p.uy=-0.45*r; p.ux=0.5*r; p.bz=0.3*r; p.by=-0.1*r; p.lL=-0.8*r; p.lR=0.45*r; p.aRx=-0.3; }
    if(k>=0.45&&!P.bashHit){ P.bashHit=true; bashImpact(); } }
  if(D.on&&P.inj.leg&&P.speed>0.5){ AD(p,'by',-0.05*P.inj.leg*Math.max(0,Math.sin((P.phase||0)*2))); AD(p,'ux',0.04*P.inj.leg); }
  if(P.victT>0){ P.victT-=dt; const u=3.2-P.victT; if(P.h.clip) clipOff(P.h); const fists=curWeapKey()==='fists';
    if(u<1.5||!P.victFoe){ const s=Math.min(1,u/0.35); p.aRx=-2.95*s; p.aRz=0.15; p.uy=0.15; p.ux=-0.12*s; p.hx=-0.3*s; if(fists){ p.aLx=-2.8*s; p.aLz=0.3; } }
    else { const f=P.victFoe; P.heading=turnTo(P.heading,Math.atan2(f.pos.x-P.pos.x,f.pos.z-P.pos.z),6*dt); p.aLx=-1.35; p.aLz=0; p.aRx=-0.3; p.ux=0.15; } }
  if(P.loseT>0){ P.loseT-=dt; if(P.h.clip) clipOff(P.h); const b=Math.sin(G.clock*5); p.walk=0; p.lL=-1.5; p.lR=-0.2; p.by=-0.42+b*0.015; p.ux=0.45+b*0.06; p.aRx=0.1; p.aLx=-0.6; p.hx=0.35; } };
const _fm19=FEAT.footMove; FEAT.footMove=function(target,dt,run){ let t=_fm19(target,dt,run); if(P.bashT>0||P.qsT>0||P.loseT>0||P.victT>0) t=0; if(D.on&&P.inj.leg) t*=1-0.12*P.inj.leg; return t; };

// ---------- new tricks for each opponent ----------
A_PERS.lunge={col:'#ff3a22',sign:'Блок / убік',wind:0.75,dmg:17,range:3.0,arc:0.7,rec:1.15,pose:'thrust',dash:6.5};
A_VET.lunge={col:'#ff3a22',sign:'Блок / убік',wind:0.7,dmg:14,range:3.0,arc:0.7,rec:1.0,pose:'thrust',dash:5.5};
A_VET.retreat={col:'#ffd030',sign:'Відступає… обережно',wind:0.9,dmg:0,range:0,arc:0.1,rec:0.4,pose:'thrust',retreat:true};
A_FIST.drag={col:'#2ad8ff',sign:'Ухил: тягне до краю',wind:0.62,dmg:8,range:2.6,arc:0.9,rec:1.0,unb:true,grab:true,drag:true,pose:'grab'};
A_AMAZON.knifeDash={col:'#ff8a22',sign:'Ніж, потім ривок',wind:0.5,dmg:8,rec:0.3,pose:'throw',knife1:true};
Object.assign(FOE_CLIP,{lunge:'Dagger_Attack',drag:'PickUp',knifeDash:'Dagger_Attack2'});
const _cA19=chooseAtk;
chooseAtk=function(e,dist){ const c=e.dcfg, ph=D.phase, r=Math.random();
  if(!c.train){ if(c.key==='persian'&&ph>=2&&dist>4.2&&dist<9.5&&r<0.4) return 'lunge';
    if(c.key==='veteran'&&ph>=2&&dist<5&&r<0.18) return 'retreat';
    if(c.key==='fist'&&ph>=2&&dist<3.2&&r<0.22) return 'drag';
    if(c.key==='amazon'&&ph>=2&&dist>3.8&&dist<9&&r<0.35) return 'knifeDash'; }
  return _cA19(e,dist); };
function specialAtk(e,dt){ const a=e.atk, c=e.dcfg; if(!a||a.stage!=='wind') return; const A=c.A[a.type]||{}, W=a.wind+(a.delay||0), left=W-e.t, dx=P.pos.x-e.pos.x, dz=P.pos.z-e.pos.z, dist=Math.hypot(dx,dz)||1;
  const dash=A.dash||a.dash; if(dash){ if(left<0.28){ if(a.dir===undefined) a.dir=Math.atan2(dx,dz); const want=Math.max(0,dist-1.7), step=Math.min(want,dash/0.28*dt); e.pos.x+=Math.sin(a.dir)*step; e.pos.z+=Math.cos(a.dir)*step; e.facing=a.dir; if(Math.random()<0.6) dustAt(e.pos.x,e.pos.z,2,1.2); } }
  if(A.retreat){ e.pos.x-=dx/dist*3.6*dt; e.pos.z-=dz/dist*3.6*dt; if(left<=dt*1.5){ startAtk(e,'lunge',0.42); } }
  if(A.knife1&&left<=dt*1.5){ const an=Math.atan2(dx,dz); spawnArrow('enemy',e.pos.x+Math.sin(an),e.pos.y+1.6,e.pos.z+Math.cos(an),Math.sin(an),Math.cos(an),34,Math.round(A.dmg*c.dmg*D.dmgMul)); noise(0.12,1500,3000,1,0.12); startAtk(e,'thrust',0.45); if(e.atk) e.atk.dash=5; } }

// ---------- wounds: arms and legs ----------
function injure(o,part,who){ const I=o.inj||(o.inj={leg:0,arm:0}); if(I[part]>=2) return; I[part]++; const pos=o.pos;
  floatText(pos.x,pos.y+3.6,pos.z,(o===P?'Аргіс: ':'')+(part==='leg'?'поранена нога':'поранена рука')+(I[part]>1?' ×2':''),o===P?'hurt':'info'); }
const _lh19=landHit;
landHit=function(e,A,type){ const I=e.inj, m0=D.dmgMul; if(I&&I.arm) D.dmgMul*=1-0.15*I.arm; const hp0=P.hp, blk=P.block, g0=P.guardT||0; const r=_lh19(e,A,type); D.dmgMul=m0;
  if(r==='hit'&&A.drag&&!P.block){ const Ar=e.dcfg.arena, ox=P.pos.x-Ar.x, oz=P.pos.z-Ar.z, ol=Math.hypot(ox,oz)||1; P.kb.x+=ox/ol*8; P.kb.z+=oz/ol*8; e.kb.x+=ox/ol*5; e.kb.z+=oz/ol*5; floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'Тягне до краю!','hurt'); }
  if(r==='hit'&&P.hp<hp0&&!e.dcfg.train){ const legHit=['sweep','charge','grab','drag'].includes(type)||A.pose==='kick'; if(legHit&&(type==='sweep'||Math.random()<0.5)) injure(P,'leg'); else if(blk&&A.unb&&Math.random()<0.6) injure(P,'arm'); }
  return r; };
const _db19=FEAT.duelBlock;
FEAT.duelBlock=function(dmg,fx,fz,o){ const f0=P.fst, r=_db19(dmg,fx,fz,o); if(r&&P.inj.arm&&P.fst<f0) P.fst=Math.max(0,P.fst-(f0-P.fst)*0.3*P.inj.arm); return r; };

// ---------- flanking: a blow into the side of a committed attacker ----------
const _chH19=FEAT.champHit;
FEAT.champHit=function(e,dmg,fx,fz,src,proj){ const c=e.dcfg; if(src!=='player'||!D.on) return _chH19(e,dmg,fx,fz,src,proj);
  if(D.pair&&D.pair.includes(e)&&!e.out) D.foe=e;
  if(D.foe!==e) return _chH19(e,dmg,fx,fz,src,proj);
  const a=Math.atan2(fx-e.pos.x,fz-e.pos.z), rel=Math.abs(angDiff(e.facing,a)), committed=e.cstate==='atk'&&e.atk&&(e.atk.stage==='wind'||e.atk.stage==='run'), qs=G.clock-(P.qsAt||-9)<0.8, flank=rel>1.0&&rel<2.3&&(committed||qs);
  if(flank) dmg*=committed?1.4:1.2;
  const hp0=e.hp, wasAtk=committed; _chH19(e,dmg,fx,fz,src,proj); const lost=hp0-e.hp;
  if(lost>0&&!c.train){ if(flank){ floatText(e.pos.x,e.pos.y+3.9,e.pos.z,committed?'З флангу!':'Обхід!','heavy'); D.post=Math.min(100,D.post+(committed?12:6)); stAdd('flank');
      if(wasAtk&&e.cstate==='atk'&&e.atk&&e.atk.stage==='wind'){ e.cstate='recover'; e.t=0; e.rec=0.7; e.atk=null; if(e.ring) e.ring.visible=false; } checkBreak(e); }
    const heavy=proj&&proj.guardBreak; if(rel>1.2){ if(heavy||Math.random()<0.4) injure(e,'leg'); } else if(wasAtk&&(heavy||Math.random()<0.4)) injure(e,'arm'); } };
const _injHud=(()=>{ const d=document.createElement('div'); d.style.cssText='font-size:11px;color:#ffb08a;margin-top:2px;min-height:13px'; duelHud.appendChild(d); return d; })();
const _dhu19=duelHudUpdate;
duelHudUpdate=function(){ _dhu19(); if(!D.on||!D.foe) return; const I=D.foe.inj, J=P.inj, parts=[];
  if(I&&I.leg) parts.push(D.foe.who.split(' ').pop()+' кульгає'); if(I&&I.arm) parts.push('рука поранена'); if(J.leg) parts.push('Аргіс: нога'); if(J.arm) parts.push('Аргіс: рука');
  if(D.pair){ const o=D.pair.find(x=>x!==D.foe); if(o) parts.push(o.out?o.who+' вибув':o.who+': '+Math.max(0,Math.round(o.hp/o.maxHp*100))+'%'); }
  setT(_injHud,parts.join(' · ')); };

// ---------- two against one: the master's students ----------
DUELS.pair={key:'pair',pair:true,lethal:false,arena:{x:CAMP.x-44,z:CAMP.z-116,R:8.2},who:'Учні наставника',title:'Ольбій і Мадак, учні Скопасія',weapon:'wood',hp:150,dmg:0.55,A:A_PERS,shield:false,
  label:'ДВОЄ НА ОДНОГО',bannerT:'Двоє на одного',bannerS:'Тримай обох у полі зору: атакує той, під ким коло',phases:['','Двоє на одного','Учні розлютились','Останній натиск'],spd:[0,0.9,1.0,1.1],
  table:[null,[['thrust',0.5],['combo',0.3],['bash',0.2]],[['thrust',0.35],['combo',0.35],['feint',0.15],['bash',0.15]],[['combo',0.4],['thrust',0.3],['feint',0.15],['charge',0.15]]],
  far:()=> 'charge',sand:false,finisher:'Точний удар',want:[0,3.6,3.3,3.1],
  hint:'ЛКМ удар · ПКМ блок, вчасно: парирування · C відскок, 2×C перекат · G щит · обходь їх, щоб не стояти між двома',
  intro:[['Ольбій',LINE('duel-polish.olbii.01'),3.4],['Аргіс',LINE('duel-polish.arhis.01'),2.4]],
  p2:['Учні розлютились','Вони атакують частіше: не давай себе оточити',['Мадак',LINE('duel-polish.madak.01'),2.6]],
  p3:['Останній натиск','Обидва йдуть до кінця',['Ольбій',LINE('duel-polish.olbii.02'),2.4]]};
LOSE_LINES.pair=['Двоє завжди сильніші за одного, Аргісе. Ставай так, щоб ми заважали один одному.','Ти дивився на одного, а бив тебе другий!'];
(function pairFoes(){ const c=DUELS.pair, A=c.arena;
  const e1=spawnFoe(c,{tunic:'#5a6a3a',pants:'#3a3028',skin:'#d9a27a',hat:'wrap',hatC:'#8a6a42',belt:'#6a4426'},{}); e1.hostile=false; e1.who='Ольбій'; e1.h.handR.add(woodSword()); e1.home={x:A.x-1.3,z:A.z}; e1.pos.set(A.x-1.3,e1.pos.y,A.z);
  const e2=mkEnt('npc',A.x+1.3,A.z,Math.PI,{hostile:true,hp:c.hp,champ:true,look:{tunic:'#6a4a3a',pants:'#4a3d30',skin:'#c99070',hat:'hood',hatC:'#5a4a3a',belt:'#c9a227'}});
  e2.hostile=false; e2.dcfg=c; e2.home={x:A.x+1.3,z:A.z}; e2.cstate='wait'; e2.t=0; e2.who='Мадак'; e2.ring=makeRing('#ff3a22',0.8); e2.h.handR.add(woodSword()); c.foe2=e2; c.spect=[]; c.bonfire=DUELS.spar.bonfire;
  for(const e of [e1,e2]){ e.called=true; e.dangles=addDangles(e.h,'#2a1d14','#c9a227'); } })();
for(const k in DUELS){ const c=DUELS[k]; if(c.hint) c.hint=c.hint.replace('C ухил',k==='fist'?'C відскок, 2×C перекат · G поштовх':'C відскок, 2×C перекат · G щит'); }
const _sd19=startDuel;
startDuel=function(c){ const was=D.on; c=c||DUELS.persian; if(c.pair&&c.foe2&&c.foe2.cstate!=='wait') return; _sd19(c); if(!D.on||was) return;
  P.inj={leg:0,arm:0}; for(const k in DUELS){ const f=DUELS[k].foe; if(f) f.inj=null; } P.victT=0; P.loseT=0; P.bashT=0; P.qsT=0;
  if(c.pair){ const e1=c.foe, e2=c.foe2, A=c.arena; foeReset(e2); e2.inj=null; e2.cstate='intro'; e2.t=0; e2.cd=1.8; e2.hostile=true; e2.out=false; e1.out=false; e2.maxHp=e1.maxHp; e2.hp=e2.maxHp;
    e1.home={x:A.x-1.3,z:A.z}; e2.home={x:A.x+1.3,z:A.z}; const a=Math.atan2(P.pos.x-A.x,P.pos.z-A.z), r0=Math.min(5.5,A.R-2);
    e1.pos.set(A.x-Math.sin(a+0.45)*r0,0,A.z-Math.cos(a+0.45)*r0); e2.pos.set(A.x-Math.sin(a-0.45)*r0,0,A.z-Math.cos(a-0.45)*r0); e2.facing=e1.facing=a; D.pair=[e1,e2]; foeCloth(e2); }
  else D.pair=null; };
FEAT.startDuel=startDuel;
const _tp19=toPhase; toPhase=function(e,n){ if(e.dcfg.pair&&n<=D.phase) return; _tp19(e,n); };
const _dw19=duelWin;
duelWin=function(e){ const c=e.dcfg;
  if(c.pair&&D.pair&&D.on){ e.out=true; const o=D.pair.find(x=>x!==e); if(o&&!o.out){ e.cstate='yield'; e.t=0; e.yT=0; e.hostile=false; e.atk=null; if(e.ring) e.ring.visible=false; const A=c.arena, a=Math.atan2(e.pos.x-A.x,e.pos.z-A.z);
      e.home={x:A.x+Math.sin(a)*(A.R+2),z:A.z+Math.cos(a)*(A.R+2)}; D.foe=o; P.lock=o; banner(e.who+' вибув','Лишився '+o.who,2.4); crowd('cheer'); return; } }
  _dw19(e); P.victT=3.2; P.victFoe=c.lethal?null:e; e.yT=0; };
const _dl19=FEAT.duelLose;
FEAT.duelLose=function(why){ const c=D.cfg, ps=D.pair, f=D.foe; _dl19(why); if(!c||c.train) return; clipOff(P.h); P.loseT=1.8; P.victT=0;
  for(const e of (ps||[f])){ if(e){ e.tauntT=1.6; } } if(ps) setTimeout(()=>ps.forEach(x=>{ foeReset(x); x.out=false; }),1850); };
const _de19=duelEnd; duelEnd=function(){ _de19(); P.inj={leg:0,arm:0}; P.bashT=0; P.qsT=0; };
const _ch19=FEAT.champ;
FEAT.champ=function(e,dt){ const c=e.dcfg;
  if(e.tauntT>0) e.tauntT-=dt; if(e.cstate==='yield') e.yT=(e.yT||0)+dt; else e.yT=0;
  if(e.cstate==='yield'&&!c.lethal&&!e._yExt&&e.t>2.9){ e._yExt=true; e.t-=1.4; } if(e.cstate!=='yield') e._yExt=false;
  if(c&&c.pair&&e.cstate==='wait') e.called=true;
  const pairOn=c&&c.pair&&D.on&&D.cfg===c&&D.pair&&D.pair.includes(e)&&!e.out;
  if(pairOn){ const o=D.pair.find(x=>x!==e); if(o&&!o.out&&o.cstate==='atk'&&e.cstate==='circle') e.cd=Math.max(e.cd||0,0.45);
    const f=D.foe, st0=e.cstate; D.foe=e; if(D.on) specialAtk(e,dt); _ch19(e,dt); if(D.foe===e&&f!==e) D.foe=f;
    if((e.cstate==='atk'&&st0!=='atk')||(e.cstate==='broken'&&st0!=='broken')||(e.cstate==='stun'&&st0!=='stun')){ D.foe=e; P.lock=e; }
    if(o&&!o.out){ const dx=e.pos.x-o.pos.x, dz=e.pos.z-o.pos.z, d=Math.hypot(dx,dz)||0.01; if(d<2.2){ const k=(2.2-d)*0.5; e.pos.x+=dx/d*k; e.pos.z+=dz/d*k; o.pos.x-=dx/d*k; o.pos.z-=dz/d*k; } }
  } else { if(D.on&&D.foe===e) specialAtk(e,dt); const p0x=e.pos.x, p0z=e.pos.z; _ch19(e,dt); }
  // a wounded leg slows him down
  if(D.on&&e.inj&&e.inj.leg&&(e._mx||e._mz)){ const s=0.15*e.inj.leg; e.pos.x-=(e._mx||0)*dt*s; e.pos.z-=(e._mz||0)*dt*s; e.root.position.copy(e.pos); } };
// interaction label for the pair, and only when both students are free
const _inter19=FEAT.inter;
FEAT.inter=function(list){ const n0=list.length; _inter19(list); const c=DUELS.pair, A=c.arena;
  for(let i=list.length-1;i>=n0;i--){ const it=list[i]; if(it.x===A.x&&it.z===A.z&&it.r===A.R+2.5){ if(c.foe2&&c.foe2.cstate!=='wait') list.splice(i,1); else it.label=c.won?'Виклик+ '+Math.min(5,c.won)+': двоє учнів':'Бій з двома учнями'; } } };

// ---------- rematch and best scores ----------
const BEST=(()=>{ try{ return JSON.parse(localStorage.getItem('volya_best')||'{}')||{}; }catch(err){ return {}; } })();
const BNAME={persian:'Аршама',spar:'Скопасій',fist:'Тавр',amazon:'Аміта',veteran:'Савмак',pair:'Двоє учнів'};
const _ss19=showSummary;
showSummary=function(c,won){ const s=S17.st; const t=s?Math.max(1,G.clock-s.t0):0; _ss19(c,won); if(!s||!c||c.train) return; const g=c.bestGrade;
  if(won&&g){ const b=BEST[c.key]; const rank={S:5,A:4,B:3,C:2,D:1}; if(!b||rank[g]>rank[b.g]||(rank[g]===rank[b.g]&&t<b.t)) BEST[c.key]={g,t:Math.round(t)}; try{ localStorage.setItem('volya_best',JSON.stringify(BEST)); }catch(err){} }
  const rows=Object.keys(BNAME).filter(k=>BEST[k]).map(k=>'<span style="opacity:.8">'+BNAME[k]+'</span> <b>'+BEST[k].g+'</b> <span style="opacity:.6">'+Math.floor(BEST[k].t/60)+':'+String(BEST[k].t%60).padStart(2,'0')+'</span>').join(' · ');
  const can=!(c.lethal&&won); S17.last=c; S17.canRematch=can?G.clock+25:0;
  sumEl.insertAdjacentHTML('beforeend',(rows?'<div style="margin-top:8px;padding-top:6px;border-top:1px solid rgba(240,200,120,.25);font-size:11px;text-align:center">Найкращі: '+rows+'</div>':'')+(can?'<div style="text-align:center;margin-top:6px;color:#f6d890">Enter — ще раз</div>':'')); clearTimeout(sumEl._t); sumEl._t=setTimeout(()=>{ sumEl.style.display='none'; },can?16000:11000); };
FEAT.rematch=function(){ const c=S17.last; if(!c||D.on||G.state!=='play'||!S17.canRematch||G.clock>S17.canRematch||P.dead) return; if(c.lethal&&(!c.foe||c.foe.dead)) return;
  S17.canRematch=0; sumEl.style.display='none'; fadeEl.style.opacity=1;
  setTimeout(()=>{ const A=c.arena; if(c.foe) foeReset(c.foe); if(c.foe2){ foeReset(c.foe2); c.foe2.out=false; } if(P.mounted) dismountHorse(); P.pos.set(A.x+A.R-1.2,0,A.z); P.hp=100; P.fst=100; P.exh=false; P.loseT=0; P.victT=0; clipOff(P.h); startDuel(c); fadeEl.style.opacity=0; },550); };
FEAT.PAIR=DUELS.pair;

/* ======================================================================
   20. RENDERING BUDGET: arenas baked into a few meshes, far arenas hidden, soft contact shadows
   ====================================================================== */
// merge the static pieces of a group into one mesh per material look (hundreds of draw calls become a dozen)
const _msw=new V(), VC_MATS0=new Map();
function vcMatS(m){ const key=[m.type,m.emissive?m.emissive.getHexString():'',(m.emissiveIntensity||1).toFixed(2),(m.roughness||0).toFixed(2),(m.metalness||0).toFixed(2),m.flatShading?1:0,m.side,m.polygonOffset?1:0,m.depthTest?1:0].join('|');
  let r=VC_MATS0.get(key); if(!r){ r=m.clone(); r.color.set(0xffffff); r.vertexColors=true; r.map=null; VC_MATS0.set(key,r); } return r; }
function mergeStatic(g,skipFn){ if(!g) return 0; g.updateMatrixWorld(true); const inv=new T3.Matrix4().copy(g.matrixWorld).invert(), M=new T3.Matrix4(), buckets=new Map(), dead=[];
  g.traverse(o=>{ if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||o===g||o.userData._mergedOut) return; const m=o.material; if(!m||Array.isArray(m)||m.transparent||!(m.isMeshStandardMaterial||m._matte)||!o.visible||o.renderOrder||o.morphTargetInfluences) return;
    if(m.map&&!o.geometry.attributes.uv) return;
    let a=o, skip=false; while(a&&a!==g){ if(a.userData&&a.userData.flag||a.visible===false||(a.userData&&a.userData.gl)||(skipFn&&skipFn(a))) skip=true; a=a.parent; } if(skip) return;
    // plain colours share one material per look; a textured material keeps its own, with the shading in the vertices
    const tex=!!(m.map||m.normalMap||m.emissiveMap||m.alphaMap||m.roughnessMap);
    const key=tex?'id:'+m.uuid:[m.emissive?m.emissive.getHexString():'',(m.emissiveIntensity||1).toFixed(2),m.roughness.toFixed(2),m.metalness.toFixed(2),m.flatShading?1:0,m.side,m.polygonOffset?1:0,m.depthTest?1:0,m.alphaTest||0].join('|');
    let geo=o.geometry.clone(); M.multiplyMatrices(inv,o.matrixWorld); geo.applyMatrix4(M); if(geo.index) geo=geo.toNonIndexed(); if(!geo.attributes.normal) geo.computeVertexNormals();
    // colour in the vertices, darker where the prop meets the ground (baked ambient occlusion)
    const pa=geo.attributes.position, n=pa.count, col=new Float32Array(n*3), c=tex?_white:m.color;
    for(let i=0;i<n;i++){ _msw.fromBufferAttribute(pa,i).applyMatrix4(g.matrixWorld); const hh=_msw.y-groundH(_msw.x,_msw.z), ao=0.6+0.4*smooth(0,1.1,hh); col[i*3]=c.r*ao; col[i*3+1]=c.g*ao; col[i*3+2]=c.b*ao; }
    const b=buckets.get(key)||{m,tex,pos:[],nrm:[],col:[],uv:[],cast:false}; b.pos.push(pa.array); b.nrm.push(geo.attributes.normal.array); b.col.push(col); if(tex) b.uv.push(geo.attributes.uv.array); b.cast=b.cast||o.castShadow; buckets.set(key,b); dead.push(o); geo.dispose(); });
  if(dead.length<3) return 0;
  g._merged=true;
  for(const o of dead) if(o.parent) o.parent.remove(o);
  const cat=arr=>{ const n=arr.reduce((s,a)=>s+a.length,0), out=new Float32Array(n); let off=0; for(const a of arr){ out.set(a,off); off+=a.length; } return out; };
  for(const b of buckets.values()){
    const geo=new T3.BufferGeometry(); geo.setAttribute('position',new T3.BufferAttribute(cat(b.pos),3)); geo.setAttribute('normal',new T3.BufferAttribute(cat(b.nrm),3)); geo.setAttribute('color',new T3.BufferAttribute(cat(b.col),3)); if(b.tex) geo.setAttribute('uv',new T3.BufferAttribute(cat(b.uv),2)); geo.computeBoundingSphere();
    const mesh=new T3.Mesh(geo,b.tex?vcMatT(b.m):vcMatS(b.m)); mesh.castShadow=b.cast; mesh.receiveShadow=true; mesh.userData._mergedOut=true; g.add(mesh); }
  return dead.length; }
const _white=new T3.Color(1,1,1), VC_MATT=new Map();
function vcMatT(m){ let r=VC_MATT.get(m.uuid); if(!r){ r=m.clone(); r.vertexColors=true; VC_MATT.set(m.uuid,r); } return r; }
let MERGED=0;
for(const k in DUELS){ const c=DUELS[k]; if(c.ring) try{ MERGED+=mergeStatic(c.ring); }catch(err){} }
FEAT.MERGED=()=>MERGED;
// arenas far from the camera are not drawn at all
let arenaVisT=0;
function arenaVis(real){ arenaVisT-=real; if(arenaVisT>0) return; arenaVisT=0.4; const cx=camera.position.x, cz=camera.position.z;
  for(const k in DUELS){ const c=DUELS[k], g=c.ring; if(!g||!g.parent) continue; const d=Math.hypot(c.arena.x-cx,c.arena.z-cz); const v=d<170||(D.on&&D.cfg===c); if(g.visible!==v) g.visible=v; } }
// soft contact shadows: a dark blur under every person and horse near the camera (keeps them grounded even with shadows off)
const BLOB_N=48, blobTex=radialTex([[0,'rgba(0,0,0,.55)'],[0.55,'rgba(0,0,0,.25)'],[1,'rgba(0,0,0,0)']]);
const blobs=new T3.InstancedMesh(new T3.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T3.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,fog:true}),BLOB_N);
blobs.frustumCulled=false; blobs.renderOrder=-2; scene.add(blobs); const _bo=new T3.Object3D();
function blobTick(){ let n=0; const cx=camera.position.x, cz=camera.position.z, put=(x,z,y,s,sz)=>{ if(n>=BLOB_N) return; const gy=floorAt(x,z); const h=Math.max(0,y-gy), f=Math.max(0.25,1-h*0.35); _bo.position.set(x,gy+(onSand(x,z)?0.11:0.045),z); _bo.rotation.set(0,0,0); _bo.scale.set(s*f,1,(sz||s)*f); _bo.updateMatrix(); blobs.setMatrixAt(n++,_bo.matrix); };
  if(!P.mounted) put(P.pos.x,P.pos.z,P.pos.y,1.0); else put(P.pos.x,P.pos.z,P.pos.y,1.5,2.6);
  for(const e of ents){ if(n>=BLOB_N) break; if(!e.root||!e.root.visible||e.dead) continue; const d=Math.hypot(e.pos.x-cx,e.pos.z-cz); if(d>45) continue; put(e.pos.x,e.pos.z,e.pos.y,e.H?1.5:(e.kind==='kid'?0.65:0.95),e.H?2.6:0); }
  if(typeof HS!=='undefined'&&HS.pos&&!P.mounted&&Math.hypot(HS.pos.x-cx,HS.pos.z-cz)<45) put(HS.pos.x,HS.pos.z,HS.pos.y||groundH(HS.pos.x,HS.pos.z),1.5,2.6);
  blobs.count=n; blobs.instanceMatrix.needsUpdate=true; }
// tiny cloth strips do not need to cast shadows
for(const C of [P.cloth||[]].concat(Object.values(DUELS).map(c=>c.foe&&c.foe.cloth||[]))) for(const S of C) S.segs.forEach(s=>s.traverse(o=>{ if(o.isMesh) o.castShadow=false; }));
const _post20=FEAT.post; FEAT.post=function(real){ _post20(real); arenaVis(real); blobTick(); };
{ const _ba20=buildArena; buildArena=function(c){ const g=_ba20(c); try{ MERGED+=mergeStatic(g); }catch(err){} return g; }; }

/* ======================================================================
   21. WAGON-HOUSES: smoke through the crown, baked geometry
   ====================================================================== */
for(const Y of (G.yurts||[])) try{ MERGED+=mergeStatic(Y.g); }catch(err){}
let yurtSmokeT=0;
const _post21=FEAT.post; FEAT.post=function(real){ _post21(real); yurtSmokeT-=real; if(yurtSmokeT>0) return; yurtSmokeT=0.35;
  for(const Y of YURTS){ if(!Y.hearth||!Y.crownY) continue; if(Math.hypot(Y.x-camera.position.x,Y.z-camera.position.z)>130) continue; const gust=1+0.5*Math.sin(G.clock*0.37);
    smoke.emit(Y.x+rand(-0.3,0.3),Y.base+Y.crownY+0.3,Y.z+rand(-0.3,0.3),WIND_DIR.x*rand(0.8,1.6)*gust,rand(1.0,1.8),WIND_DIR.z*rand(0.8,1.6)*gust,rand(4,6.5),0.22,0.19,0.17,0); } };
// the horse line: tethered horses graze and shift their weight
const _post22=FEAT.post; FEAT.post=function(real){ _post22(real); for(const T of TETHER){ const p=T.H.root.position; if(Math.hypot(p.x-camera.position.x,p.z-camera.position.z)>90) continue; T.t-=real; if(T.t<=0){ T.t=rand(4,10); T.graze=!T.graze; } animHorse(T.H,real,0,T.graze); } };

/* ======================================================================
   22. A LIVING NOMAD CAMP: hornless oxen, felt-making, herds outside the ring, the daily round,
   a running day-and-night clock, the sounds of the camp
   ====================================================================== */
// ---------- the clock: a full day and night in 20 minutes of play ----------
const DAY_LEN=20*60; G.dayT=0.14;
function dayPart(t){ t=((t%1)+1)%1; return t<0.06||t>=0.86?'night':t<0.13?'dawn':t<0.3?'morning':t<0.62?'day':'evening'; }
const DPNAME={night:'Ніч',dawn:'Світанок',morning:'Ранок',day:'День',evening:'Вечір'};
const clockEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;right:14px;top:12px;font:600 12px/1 system-ui,sans-serif;color:#f2e6cc;text-shadow:0 1px 3px #000;opacity:.8;pointer-events:none;z-index:6;letter-spacing:.06em'; document.body.appendChild(d); return d; })();
// ---------- hornless oxen (Herodotus IV.29; Hippocrates, Airs Waters Places 18), modelled here from simple shapes ----------
const OXEN=[];
function makeOx(col){ const g=new T3.Group(), c=new T3.Color(col);
  if(COW_SK&&T3.SkeletonUtils){ // the cattle model of the game, rebuilt as a draught ox: bigger and heavier, one dun or dark coat, a hump on the withers
    const model=T3.SkeletonUtils.clone(COW_SK.scene); model.scale.multiplyScalar(COW_SK.k*1.2); g.add(model); const mats=[];
    recolor(model,mats,{White:c,Black:c.clone().multiplyScalar(0.62),Pink:c.clone().multiplyScalar(0.45)});
    const mixer=new T3.AnimationMixer(model), play=makePlayer(mixer,COW_SK.clips); play('Idle',0); mixer.update(rand(0,2)); g.updateMatrixWorld(true);
    const hd=findBone(model,'Head'), hp=findBone(model,'Hips')||findBone(model,'root'), nb=findBone(model,'Neck'), sb=findBone(model,'Shoulders');
    if(hd&&hp){ const a=new V(), b=new V(); hd.getWorldPosition(a); hp.getWorldPosition(b); model.rotation.y=-Math.atan2(a.x-b.x,a.z-b.z); g.updateMatrixWorld(true); }
    model.scale.x*=1.12; g.updateMatrixWorld(true);
    let neck=null; if(nb){ const Wi=new T3.Quaternion(); nb.getWorldQuaternion(Wi); neck={b:nb,Wi,WiInv:Wi.clone().invert(),q:new T3.Quaternion(),ang:0}; }
    if(sb){ const h=holderOn(model,sb,g); const hm=new T3.Mesh(new T3.SphereGeometry(0.22,10,7),mats.find(m=>m.name==='White')||mat(col)); hm.scale.set(1.25,0.75,1.5); hm.position.set(0,0.2,0.05); hm.castShadow=true; h.add(hm); }
    const mkB=b=>{ if(!b) return null; const Wi=new T3.Quaternion(); b.getWorldQuaternion(Wi); return {b,Wi,WiInv:Wi.clone().invert(),q0:b.quaternion.clone()}; };
    const tail=[1,2,3,4].map(i=>mkB(findBone(model,'Tail'+i))).filter(Boolean), head=mkB(hd), body=mkB(findBone(model,'Body')||findBone(model,'Torso'));
    if(neck) neck.q0=nb.quaternion.clone(); const drv=tail.concat([head,body,neck]).filter(Boolean);
    return {g,mixer,play,neck,head,tail,body,drv,skel:true}; }
  // fallback without the model: a simple ox from shapes
  const m=new T3.MeshStandardMaterial({color:c,roughness:0.95,flatShading:true}); const body=new T3.Mesh(new T3.SphereGeometry(0.62,10,8),m); body.scale.set(1,1,2); body.position.y=1.3; g.add(body);
  return {g,legs:[],skel:false}; }
function addOx(x,z,face,col,o){ const X=makeOx(col); X.g.position.set(x,groundH(x,z),z); X.g.rotation.y=face; scene.add(X.g); const ox=Object.assign(X,{pos:new V(x,0,z),facing:face,home:{x,z},t:rand(0,5),phase:rand(0,6),graze:Math.random()<0.5,sp:0,tx:x,tz:z,r:6},o||{}); OXEN.push(ox); return ox; }
const _qx=new T3.Quaternion(), _ax=new V(1,0,0);
function oxTick(X,dt){ const p=X.pos, cd=Math.hypot(p.x-camera.position.x,p.z-camera.position.z); if(cd>110) return;
  if(!X.yoked){ X.t-=dt; if(X.t<=0){ X.t=rand(5,11); X.graze=Math.random()<0.6; X.tx=X.home.x+rand(-X.r,X.r); X.tz=X.home.z+rand(-X.r,X.r); }
    let fx=X.tx-p.x, fz=X.tz-p.z, l=Math.hypot(fx,fz), sp=0; const px=p.x-P.pos.x, pz=p.z-P.pos.z, pd=Math.hypot(px,pz); if(pd<4&&G.state==='play'){ fx=px; fz=pz; l=pd; sp=2.2; }
    else if(l>0.6&&!X.graze) sp=0.8; if(sp>0&&l>0.01){ p.x+=fx/l*sp*dt; p.z+=fz/l*sp*dt; X.facing=turnTo(X.facing,Math.atan2(fx,fz),1.5*dt); } X.sp=lerp(X.sp,sp,dt*3);
    // keep a body's width from the other beasts
    for(const o of OXEN){ if(o===X) continue; const dx=p.x-o.pos.x, dz=p.z-o.pos.z, d=Math.hypot(dx,dz); if(d<2.3&&d>1e-3){ const k=(2.3-d)*(o.yoked?1:0.5); p.x+=dx/d*k; p.z+=dz/d*k; } }
    for(const h of HERD.horses){ const dx=p.x-h.pos.x, dz=p.z-h.pos.z, d=Math.hypot(dx,dz); if(d<2.4&&d>1e-3){ const k=(2.4-d)*0.5; p.x+=dx/d*k; p.z+=dz/d*k; } } }
  if(X.skel){ const anim=X.sp>1.6?'Walk':X.sp>0.15||(X.life&&X.life.stamp>0)?'WalkSlow':'Idle'; X.play(anim); for(const B of X.drv) B.b.quaternion.copy(B.q0); X.mixer.update(dt*(anim==='Idle'?0.8:clamp(X.sp/0.8,0.6,1.6)));
    const graze=X.graze&&X.sp<0.2&&!X.yoked; if(X.neck){ X.neck.ang=lerp(X.neck.ang,graze?0.75:0,dt*1.5); if(X.neck.ang>0.01){ _qx.setFromAxisAngle(_ax,X.neck.ang); X.neck.q.copy(X.neck.WiInv).multiply(_qx).multiply(X.neck.Wi); X.neck.b.quaternion.multiply(X.neck.q); } } }
  if(X.skel) oxLife(X,dt);
  X.g.position.set(p.x,groundH(p.x,p.z),p.z); X.g.rotation.y=X.facing; }
// procedural life for the oxen, whose model has only walk and idle clips: the tail swishes at flies, the head tosses, turns to look,
// the jaw works the cud, and a yoked beast shifts its weight and stamps now and then
const _qd=new T3.Quaternion(), _qt=new T3.Quaternion(), _AY=new V(0,1,0), _AZ=new V(0,0,1);
function boneTurn(B,axis,ang){ if(!B||!ang) return; _qd.setFromAxisAngle(axis,ang); _qt.copy(B.WiInv).multiply(_qd).multiply(B.Wi); B.b.quaternion.multiply(_qt); }
function oxLife(X,dt){ const L=X.life||(X.life={sw:rand(0,6),swA:0.3,next:rand(1,5),toss:0,look:0,lookTo:0,chew:rand(0,6),stamp:0,lean:0,leanTo:0});
  L.next-=dt; if(L.next<=0){ L.next=rand(2,6); const r=Math.random(); if(r<0.3) L.toss=1; else if(r<0.65) L.lookTo=rand(-0.55,0.55); else if(r<0.85){ L.lookTo=0; L.stamp=1; } else L.leanTo=rand(-1,1); L.swA=rand(0.2,0.7); }
  L.sw+=dt*(2.2+L.swA*3); for(let i=0;i<X.tail.length;i++) boneTurn(X.tail[i],_AY,Math.sin(L.sw-i*0.7)*L.swA*(0.5+i*0.25));
  L.look=lerp(L.look,L.lookTo,dt*1.4); L.lean=lerp(L.lean,L.leanTo,dt*0.8);
  let toss=0; if(L.toss>0){ L.toss=Math.max(0,L.toss-dt*1.4); toss=Math.sin((1-L.toss)*Math.PI*3)*Math.sin(L.toss*Math.PI)*0.45; }
  const still=X.sp<0.2, chew=still&&!(X.graze&&!X.yoked)?Math.sin(G.clock*4.2+L.chew)*0.05:0;
  boneTurn(X.head,_AY,L.look*0.7+toss*0.6); boneTurn(X.head,_AZ,toss*0.5); boneTurn(X.head,_ax,chew);
  boneTurn(X.neck,_AY,L.look*0.4);
  boneTurn(X.body,_AZ,L.lean*0.035+Math.sin(G.clock*1.3+L.chew)*0.008);
  // a stamp: a short shuffle in place on the walk clip
  if(L.stamp>0) L.stamp-=dt*1.6; }
// a family's wagon yoked and ready to go, with its pair of oxen, inside the ring by the east side
{ const an=1.18, R=50, x=CAMP.x+Math.sin(an)*R, z=CAMP.z+Math.cos(an)*R, rot=an+Math.PI/2, L=4.3, WS=1.3, fx=Math.sin(rot), fz=Math.cos(rot), sx=Math.cos(rot), sz=-Math.sin(rot);
  wagonHomes([{a:an,L,six:false,ws:WS,x,z,rot,type:'dome',light:true,yoked:true}]);
  const fx0=x+fx*(L*WS/2+2.9), fz0=z+fz*(L*WS/2+2.9);
  for(const s of [-1,1]){ addOx(fx0+sx*s*0.85,fz0+sz*s*0.85,rot,s<0?'#6a5040':'#4a3a2c',{yoked:true}); }
  const wd=mat('#5e4026'), yk=new T3.Mesh(new T3.BoxGeometry(2.3,0.14,0.18),wd); yk.position.set(fx0+fx*0.85,groundH(fx0,fz0)+1.62,fz0+fz*0.85); yk.rotation.y=rot; yk.castShadow=true; scene.add(yk);
  const sh=poleAB(new V(x+fx*L*WS/2,groundH(x,z)+1.0,z+fz*L*WS/2),new V(fx0+fx*0.85,groundH(fx0,fz0)+1.55,fz0+fz*0.85),0.07,wd); sh.castShadow=true; scene.add(sh); }
// unyoked oxen resting inside the ring and grazing outside with the horses
for(const an of [2.9,5.15]){ const r=48.3, cx=CAMP.x+Math.sin(an)*r, cz=CAMP.z+Math.cos(an)*r; for(const sd of [-1,1]){ const o=addOx(cx+Math.cos(an)*sd*2.2,cz-Math.sin(an)*sd*2.2,an+Math.PI/2+rand(-0.3,0.3),['#6a5040','#8a7058','#4a3a2c','#9a8a74'][(Math.random()*4)|0]); o.r=1.2; } }
// ---------- herds outside the ring: horses and oxen north-east of the north gate, the flock to the north-west ----------
const HERD={day:{x:CAMP.x+20,z:CAMP.z+96},eve:{x:CAMP.x+8,z:CAMP.z+79},horses:[],flockDay:{x:CAMP.x-30,z:CAMP.z+90},flockEve:{x:CAMP.x-12,z:CAMP.z+80}};
for(let i=0;i<8;i++){ const c=[['#7a4a28','#2a1a10'],['#3a2a20','#1a120c'],['#a8865a','#5a4030'],['#5a3a22','#e8dcc0'],['#c8b8a0','#8a7a6a'],['#6a3a1a','#2a1a10']][i%6]; const H=makeHorse(c[0],c[1],null);
  const x=HERD.day.x+rand(-9,9), z=HERD.day.z+rand(-7,7); H.root.position.set(x,groundH(x,z),z); H.root.rotation.y=rand(0,TAU); scene.add(H.root); HERD.horses.push({H,pos:new V(x,0,z),facing:H.root.rotation.y,off:{x:x-HERD.day.x,z:z-HERD.day.z},t:rand(0,6),tx:x,tz:z,graze:true,sp:0}); }
for(let i=0;i<3;i++){ const o=addOx(HERD.day.x-6+i*5,HERD.day.z+rand(-4,4),rand(0,TAU),['#6a5040','#4a3a2c','#9a8a74'][i]); o.herd=true; o.r=7; }
const herdBoy=mkEnt('kid',HERD.day.x,HERD.day.z,0,{look:SCY[0],scale:0.62,job:'circle',center:{x:HERD.day.x,z:HERD.day.z},rad:11,spd:1.4,ang:0,who:'Табунник',line:'Коні сьогодні неспокійні. Чують вовка.',reply:'Пильнуй їх, малий.'}); campNPC.push(herdBoy);
function herdTick(dt,eve){ const hx=lerp(HERD.day.x,HERD.eve.x,eve), hz=lerp(HERD.day.z,HERD.eve.z,eve); herdBoy.center.x=hx; herdBoy.center.z=hz; herdBoy.rad=lerp(11,8,eve);
  for(const o of OXEN) if(o.herd){ o.home.x=hx+((o._ox===undefined?(o._ox=o.home.x-HERD.day.x):o._ox))*0.8; o.home.z=hz+((o._oz===undefined?(o._oz=o.home.z-HERD.day.z):o._oz))*0.8; }
  const fx=lerp(HERD.flockDay.x,HERD.flockEve.x,eve), fz=lerp(HERD.flockDay.z,HERD.flockEve.z,eve); for(const sh of flock){ if(sh._fo===undefined){ if(Math.hypot(sh.home.x-HERD.flockDay.x,sh.home.z-HERD.flockDay.z)>14){ sh._fo=null; continue; } sh._fo={x:sh.home.x-HERD.flockDay.x,z:sh.home.z-HERD.flockDay.z}; } if(sh._fo){ sh.home.x=fx+sh._fo.x*lerp(1,0.6,eve); sh.home.z=fz+sh._fo.z*lerp(1,0.6,eve); } }
  const near=Math.hypot(hx-camera.position.x,hz-camera.position.z)<140;
  for(const h of HERD.horses){ const p=h.pos; h.t-=dt; if(h.t<=0){ h.t=rand(4,10); h.graze=Math.random()<0.65; h.tx=hx+h.off.x*lerp(1,0.6,eve)+rand(-2,2); h.tz=hz+h.off.z*lerp(1,0.6,eve)+rand(-2,2); }
    let fx2=h.tx-p.x, fz2=h.tz-p.z, l=Math.hypot(fx2,fz2), sp=0; const px=p.x-P.pos.x, pz=p.z-P.pos.z, pd=Math.hypot(px,pz); if(pd<6&&G.state==='play'&&!P.mounted){ fx2=px; fz2=pz; l=pd; sp=4.5; } else if(l>1&&(!h.graze||l>6)) sp=l>6?2.4:1.2;
    if(sp>0&&l>0.01){ p.x+=fx2/l*sp*dt; p.z+=fz2/l*sp*dt; h.facing=turnTo(h.facing,Math.atan2(fx2,fz2),2*dt); } h.sp=lerp(h.sp,sp,dt*3);
    h.H.root.position.set(p.x,groundH(p.x,p.z),p.z); h.H.root.rotation.y=h.facing; if(near) animHorse(h.H,dt,h.sp,h.graze&&h.sp<0.3); } }
// ---------- felt-making: wool laid on a reed mat, wetted, rolled up and rolled back and forth ----------
const FELTW=(function(){ const an=3.55, R=46, c={x:CAMP.x+Math.sin(an)*R,z:CAMP.z+Math.cos(an)*R}, ax=an+Math.PI/2, dx=Math.sin(ax), dz=Math.cos(ax), y=groundH(c.x,c.z);
  const matT=canvasTex(256,256,(x,w,h)=>{ x.fillStyle='#cdb27a'; x.fillRect(0,0,w,h); for(let i=0;i<w;i+=3){ x.fillStyle=Math.random()<0.5?'rgba(150,120,70,0.35)':'rgba(235,215,160,0.35)'; x.fillRect(i,0,2,h); } x.strokeStyle='rgba(110,85,45,0.55)'; x.lineWidth=1; for(const yy of [40,128,216]){ x.beginPath(); x.moveTo(0,yy); x.lineTo(w,yy+2); x.stroke(); } });
  const reed=new T3.Mesh(new T3.PlaneGeometry(2.4,5.2).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({map:matT,roughness:1})); reed.position.set(c.x,y+0.03,c.z); reed.rotation.y=ax; reed.receiveShadow=true; scene.add(reed);
  const wool=new T3.Mesh(new T3.PlaneGeometry(2.1,3.0).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:'#f4efe4',map:feltTex(),roughness:1})); wool.position.set(c.x-dx*0.9,y+0.06,c.z-dz*0.9); wool.rotation.y=ax; wool.receiveShadow=true; scene.add(wool);
  for(let i=0;i<9;i++){ const tuft=new T3.Mesh(new T3.SphereGeometry(rand(0.18,0.3),7,5),new T3.MeshStandardMaterial({color:'#f6f2ea',roughness:1,flatShading:true})); tuft.scale.y=0.35; const u=rand(-1.3,1.3), v=rand(-0.9,0.9); tuft.position.set(c.x-dx*(0.9+u)+Math.cos(ax)*v,y+0.08,c.z-dz*(0.9+u)-Math.sin(ax)*v); scene.add(tuft); }
  const rollT=canvasTex(128,64,(x,w,h)=>{ x.fillStyle='#e8dcc4'; x.fillRect(0,0,w,h); x.strokeStyle='rgba(120,95,60,0.6)'; x.lineWidth=2; for(let i=0;i<w;i+=16){ x.beginPath(); x.moveTo(i,0); x.lineTo(i+8,h); x.stroke(); } x.fillStyle='#6a4a2a'; x.fillRect(18,0,5,h); x.fillRect(w-23,0,5,h); });
  const roll=new T3.Mesh(new T3.CylinderGeometry(0.26,0.26,2.1,14).rotateZ(Math.PI/2),new T3.MeshStandardMaterial({map:rollT,roughness:1})); roll.castShadow=true; scene.add(roll);
  const pile=new T3.Mesh(new T3.SphereGeometry(0.45,8,6),new T3.MeshStandardMaterial({color:'#f2ece0',roughness:1,flatShading:true})); pile.scale.set(1.2,0.6,1); pile.position.set(c.x+Math.cos(ax)*2.0,y+0.25,c.z-Math.sin(ax)*2.0); scene.add(pile);
  const jug=new T3.Mesh(new T3.LatheGeometry([[0,0],[0.12,0.02],[0.18,0.18],[0.12,0.36],[0.07,0.42],[0.09,0.48],[0,0.48]].map(q=>new T3.Vector2(q[0],q[1])),10),mat('#9a5a34')); jug.position.set(c.x+Math.cos(ax)*1.6+dx*1.8,y,c.z-Math.sin(ax)*1.6+dz*1.8); scene.add(jug);
  obstacles.push({x:c.x,z:c.z,r:1.4,np:true});
  const F={c,ax,dx,dz,roll,u:0,workers:[]}; const W=[{tunic:'#8a4a5a',pants:'#6a4a3a',skin:'#e0ad86',hat:'wrap',hatC:'#b8443a',belt:'#e0b04a'},{tunic:'#a8743a',pants:'#5a4a3a',skin:'#e6b48e',hat:'wrap',hatC:'#e8dcc0',belt:'#8a3a2a'},{tunic:'#6a5a8a',pants:'#5a4a3a',skin:'#d9a27a',hat:'wrap',hatC:'#d8c7a3',belt:'#e0b04a'}];
  for(let i=0;i<3;i++){ const e=mkEnt('npc',c.x+rand(-1,1),c.z+rand(-1,1),ax,{look:W[i],job:i<2?'feltRoll':'feltWater',felt:F,side:i?1:-1,who:i===0?'Майстриня повсті':null,line:i===0?'Повсть валяємо всі разом: вовна, вода й руки. Потім її й стріла не проб\'є.':null,reply:i===0?'Добра повсть, тепла буде кибитка.':null}); campNPC.push(e); F.workers.push(e); }
  return F; })();
FJOBS.feltRoll=(e,p,dt)=>{ const F=e.felt, u=F.u, rx=F.c.x+F.dx*u, rz=F.c.z+F.dz*u, back=-Math.sign(Math.cos(G.clock*0.75)||1);
  e.pos.x=rx-F.dx*0.75+Math.cos(F.ax)*e.side*0.55; e.pos.z=rz-F.dz*0.75-Math.sin(F.ax)*e.side*0.55; e.facing=F.ax; kneelPose(p); const push=0.5+0.5*Math.sin(G.clock*1.5); p.ux=0.55+0.15*push; p.aLx=-1.35-0.2*push; p.aRx=-1.35-0.2*push; p.aLz=0.15; p.aRz=-0.15; return null; };
FJOBS.feltWater=(e,p,dt)=>{ const F=e.felt, t=G.clock*0.25, s=Math.sin(t); e.pos.x=F.c.x-F.dx*(1.1+s*0.9)+Math.cos(F.ax)*1.5; e.pos.z=F.c.z-F.dz*(1.1+s*0.9)-Math.sin(F.ax)*1.5; e.facing=F.ax-Math.PI/2; p.ux=0.35; p.aLx=-1.0; const fl=Math.sin(G.clock*4);
  p.aRx=-0.9+fl*0.5; p.aRz=-0.3; if(fl>0.9&&Math.random()<0.5){ const hx=e.pos.x+Math.sin(e.facing)*0.7, hz=e.pos.z+Math.cos(e.facing)*0.7; for(let i=0;i<4;i++) sparks.emit(hx,groundH(hx,hz)+1.0,hz,rand(-0.8,0.8),rand(0.2,1),rand(-0.8,0.8),rand(0.12,0.2),0.55,0.75,0.95,9); } return null; };
function feltTick(dt){ const F=FELTW; if(!F) return; const working=F.workers.some(w=>!w.asleep&&w.job==='feltRoll'); if(working) F.u=Math.sin(G.clock*0.75)*1.1; const y=groundH(F.c.x,F.c.z);
  F.roll.position.set(F.c.x+F.dx*F.u,y+0.3,F.c.z+F.dz*F.u); F.roll.rotation.set(0,F.ax,0); F.roll.rotateX(F.u/0.26); }
// ---------- the daily round: up at dawn, work by day, gathering at the fires in the evening, asleep in the wagons at night ----------
const WORK_JOBS=['chop','scrape','milk','hammer','spar','archery','stir','feltRoll','feltWater','sched'];
const keepAwake=e=>!!(e.quest||e===G.cook||e===G.mother||e===G.seer||e===G.bard||e===elder||e===G.archer||(G.racers&&G.racers.includes(e))||e===G.storyteller||(VET.npc===e)||e.sentry||e.H||e.mode!==undefined||(G.squad&&G.squad.includes(e))||e===herdBoy||insideYurt(e.pos,e.pos.y+0.5));
const SENTRY=[]; for(const g of [[Math.PI,1],[0,1],[1.72,1]]){ for(const sd of [-1,1]){ const a=g[0]+sd*0.085, r=64, x=CAMP.x+Math.sin(a)*r, z=CAMP.z+Math.cos(a)*r;
  const e=mkEnt('npc',x,z,a,{look:SCY[(SENTRY.length)%4],job:'watch',watchPos:{x,z},watchFace:a,who:'Вартовий',line:sd<0?'Ворота під наглядом, Аргісе. Миша не проскочить.':null,reply:sd<0?'Не спи на варті.':null}); e.sentry=true; e.h.handR.add(weaponSpear(2.4,'#b9bec2'));
  const tr=torch(); tr.position.set(0,-0.1,0.05); tr.rotation.x=-0.3; tr.visible=false; e.h.handL.add(tr); e.torch=tr; const L=mkPointLight(0xff9a4a,0,12,2); L.position.set(x,groundH(x,z)+2.4,z); scene.add(L); e.tLight=L; campNPC.push(e); SENTRY.push(e); } }
if(typeof LMGR!=='undefined'){ for(const e of SENTRY){ e.tLight.visible=false; LMGR.virt.push(e.tLight); } }
let roundT=0;
function dailyRound(dt){ roundT-=dt; if(roundT>0) return; roundT=1.0; const part=dayPart(G.dayT), night=part==='night', eve=part==='evening', inCamp=['camp','talk','mount','free'].includes(G.phase)||G.state!=='play';
  for(const e of campNPC){ if(!e||e.dead||!e.root) continue;
    const away=Math.hypot(e.pos.x-camera.position.x,e.pos.z-camera.position.z)>38;
    if(!keepAwake(e)){ const want=night&&inCamp; if(want!==!!e.asleep&&away){ e.asleep=want; if(!want) e.root.visible=true; } }
    // in the evening the work stops: people sit down where they are, turned to the nearest fire
    if(!keepAwake(e)&&e.job&&WORK_JOBS.includes(e.job)&&eve&&!e._dayJob&&away&&!insideYurt(e.pos,e.pos.y+0.5)&&e.job!=='feltRoll'&&e.job!=='feltWater'){ e._dayJob=e.job; e.job='sit'; e.baseFacing=Math.atan2(CAMP.x-e.pos.x,CAMP.z-e.pos.z); }
    else if(e._dayJob&&!eve&&away){ e.job=e._dayJob; e._dayJob=null; } }
  for(const e of SENTRY){ const lit=night||(part==='evening'&&G.dayT>0.76)||part==='dawn'; e.torch.visible=lit; setGlow(e.tLight,lit?1.6:0); } }
// ---------- sounds of the camp: all synthesised (oscillators, filtered noise, vowel formants), nothing recorded ----------
Object.assign(SND,{
  moo:(v,pn)=>{ formant(rand(82,98),'u',1.5,0.06*v,0,pn); formant(rand(78,90),'o',0.9,0.035*v,1.2,pn); },
  snort:(v,pn)=>{ noise(0.25,500,180,0.8,0.05*v); noise(0.18,900,300,0.8,0.035*v); },
  creak:(v,pn)=>{ for(let i=0;i<5;i++) pTone('sawtooth',rand(380,520),rand(300,420),0.09,0.012*v,i*0.11,pn); },
  crackle:(v,pn)=>{ for(let i=0;i<6;i++) noise(0.02,rand(2500,5000),1500,4,0.025*v*Math.random()); },
  thump:(v,pn)=>{ pTone('sine',90,55,0.18,0.06*v,0,pn); noise(0.08,400,180,1,0.02*v); },
  song:(v,pn)=>{ const base=rand(200,230), notes=[0,2,4,2,0,-1,0,4,5,4,2,0]; notes.forEach((n,i)=>formant(base*Math.pow(2,n/12),['a','o','e','a'][i%4],0.42,0.03*v,i*0.45,pn)); },
  bleat:(v,pn)=>{ formant(rand(380,460),'e',0.5,0.03*v,0,pn); formant(rand(360,420),'e',0.35,0.02*v,0.5,pn); }
});
const _snd22=FEAT.sound;
FEAT.sound=function(real){ if(!AC||muted||G.state!=='play') return; const part=dayPart(G.dayT), night=part==='night', cam=camera.position;
  const roll=(id,rate)=>{ AMB.next[id]=(AMB.next[id]||rand(0,3))-real; if(AMB.next[id]<=0){ AMB.next[id]=rate*rand(0.6,1.5); return true; } return false; };
  // the old camp sounds only by day and in the evening
  if(!night) _snd22(real); else { AMB.t+=real; const S=todSample(TOD.cur); if(roll('cricket',0.8)) ambient('cricket',cam.x+rand(-14,14),cam.z+rand(-14,14),28,1); if(roll('owl',25)) ambient('owl',cam.x+rand(-60,60),cam.z+rand(-60,60),110,1); if(roll('wolf',34)) ambient('wolf',cam.x+rand(-200,200),cam.z+rand(-200,200),320,1.6); }
  const dCamp=Math.hypot(cam.x-CAMP.x,cam.z-CAMP.z); if(dCamp>170) return;
  if(OXEN.length&&roll('moo',night?40:16)){ const o=OXEN[(Math.random()*OXEN.length)|0]; ambient('moo',o.pos.x,o.pos.z,110,1); }
  if(roll('snort',night?30:11)){ const h=Math.random()<0.5&&TETHER.length?TETHER[(Math.random()*TETHER.length)|0].H.root.position:HERD.horses.length?HERD.horses[(Math.random()*HERD.horses.length)|0].pos:null; if(h){ ambient('snort',h.x,h.z,60,1); if(Math.random()<0.25&&Math.hypot(h.x-cam.x,h.z-cam.z)<70) sfx.neigh(); } }
  if(roll('bleat',night?30:6)){ const c=HERD.flockDay; ambient('bleat',lerp(c.x,HERD.flockEve.x,0.5)+rand(-8,8),c.z+rand(-6,6),120,1); }
  if(!night&&roll('creak',14)){ const a=rand(0,TAU); ambient('creak',CAMP.x+Math.sin(a)*60,CAMP.z+Math.cos(a)*60,70,1); }
  if(roll('crackle',1.2)){ let best=null,bd=40; for(const f of fires){ const d=Math.hypot(f.x-cam.x,f.z-cam.z); if(d<bd){ bd=d; best=f; } } if(best) ambient('crackle',best.x,best.z,24,1); }
  if(!night&&FELTW&&FELTW.workers.some(w=>!w.asleep)&&roll('thump',2.4)) ambient('thump',FELTW.c.x,FELTW.c.z,40,1);
  if(part==='evening'&&roll('song',22)) ambient('song',CAMP.x+rand(-4,4),CAMP.z+rand(-4,4),90,1); };
// ---------- per frame ----------
const _post23=FEAT.post; FEAT.post=function(real){ _post23(real);
  if(G.state==='play') G.dayT=(G.dayT+real/DAY_LEN)%1;
  const part=dayPart(G.dayT), eve=part==='evening'?clamp((G.dayT-0.62)/0.12,0,1):part==='night'?1:part==='dawn'?1-(G.dayT-0.06)/0.07:0;
  setT(clockEl,G.state==='play'&&!hud.hidden?(G.night?'Ніч':DPNAME[part]):'');
  for(const X of OXEN) oxTick(X,real); herdTick(real,clamp(eve,0,1)); feltTick(real); dailyRound(real); };

/* ======================================================================
   23. MORE OF THE STEPPE'S LIFE: a funeral feast at a new kurgan, idle habits, people talking in groups,
   leaping onto the horse and sliding off, animals with habits, rain over the camp, the Chronicle
   ====================================================================== */
// ---------- the Chronicle: short historical notes that open as Argis sees things ----------
const CODEX=[
 {id:'wagon',t:'Кибитки',s:'Гіппократ, «Про повітря, води й місцевості», 18',x:'Скіфи не мали міст і жили у возах. Найменші вози мали чотири колеса, більші шість. Їх вкривали повстю й будували, як хатки, на дві або три кімнати, що не пропускали ні дощу, ні снігу, ні вітру. Тягли вози дві-три пари безрогих волів.'},
 {id:'ring',t:'Табір із возів',s:'Реконструкція за Геродотом (IV.46) і Гіппократом',x:'На довгій стоянці вози ставили колом і закидали проміжки хмизом і терном. Таке коло захищало худобу, жінок і дітей від нічного нападу й ворожої кінноти.'},
 {id:'oxen',t:'Безрогі воли',s:'Геродот, IV.29',x:'Геродот пише, що скіфська худоба безрога, і пояснює це холодом. Гіппократ теж згадує безрогих волів, що тягли вози-житла.'},
 {id:'felt',t:'Повсть',s:'Близька аналогія: Пазирикські кургани (Алтай, IV–III ст. до н. е.)',x:'Повсть валяли з овечої вовни: розкладали на циновці, поливали гарячою водою, скручували й довго качали. З неї робили покриття кибиток, килими, сідла, одяг і навіть ляльки. Візерунки звіриного стилю нашивали аплікацією.'},
 {id:'ares',t:'Святилище Ареса',s:'Геродот, IV.62',x:'Арес був єдиним богом, якому скіфи ставили святилища: величезні купи хмизу з пласким верхом, а на них старовинний залізний меч-акінак. Йому щороку приносили в жертву коней і худобу.'},
 {id:'hemp',t:'Конопляна парна',s:'Геродот, IV.73–75',x:'Скіфи ставили курінь із трьох жердин, вкривали його повстю й кидали насіння конопель на розпечене каміння. Від пари, пише Геродот, вони «вили від радості». Таке приладдя знайшли в Пазирикських курганах.'},
 {id:'stela',t:'Кам\'яні воїни',s:'Археологія, VII–IV ст. до н.е.',x:'На вершинах курганів скіфи ставили кам\'яні стели воїнів: з ритоном у руці, з акінаком і горитом на поясі, з гривнею на шиї. Їх знаходять по всьому Північному Причорномор\'ю.'},
 {id:'kurgan',t:'Кургани і тризна',s:'Геродот, IV.71–72',x:'Знатних скіфів ховали під високими курганами. З ними клали зброю, золото, посуд, коней. Над могилою справляли тризну: їли, пили, співали плачі. Через рік поминки повторювали.'},
 {id:'cauldron',t:'Бронзовий казан',s:'Геродот, IV.61',x:'Скіфи варили м\'ясо в бронзових казанах на високій конусній ніжці. Там, де не вистачало дерева, під казаном палили кістки жертовної тварини.'},
 {id:'kumis',t:'Кобиляче молоко',s:'Геродот, IV.2',x:'Скіфи пили кобиляче молоко і робили з нього кумис, збиваючи в дерев\'яних посудинах. Геродот описує, як для цього доїли кобил.'},
 {id:'oath',t:'Клятва на крові',s:'Геродот, IV.70',x:'Укладаючи союз, скіфи наливали в чашу вино, змішане з кров\'ю обох, вмочали в неї стріли, сокиру, спис і акінак і пили разом із тими, хто був свідком.'},
 {id:'tabiti',t:'Табіті',s:'Геродот, IV.59, IV.67–68',x:'Найбільше скіфи шанували Табіті, богиню вогнища (IV.59). Найурочистішою була клятва вогнищем царя (IV.68), а віщуни ворожили на вербових прутах (IV.67).'},
 {id:'greek',t:'Торгівля з греками',s:'Геродот, IV.17–18; Ольвія',x:'Грецькі міста на узбережжі, як-от Ольвія, міняли зі скіфами вино, олію й розписний посуд на зерно, хутро, мед і рабів. Амфори часто знаходять у скіфських курганах.'},
 {id:'darius',t:'Похід Дарія',s:'Геродот, IV.87–142',x:'Близько 513 р. до н.е. перський цар Дарій переправився через Дунай. Геродот пише про 700 000 воїнів і 600 кораблів; історики вважають це перебільшенням, але військо було величезним. Скіфи не дали генеральної битви: відступали, засипали криниці, палили траву й нападали на фуражирів. Зрештою Дарій мусив повернутися.'},
 {id:'akinak',t:'Акінак',s:'Археологія',x:'Короткий залізний меч із метелико- чи серцеподібним перехрестям. Його носили на правому стегні в піхвах із золотими накладками. Акінак був і зброєю, і знаком гідності воїна.'}];
let CODEX_SEEN={}; try{ CODEX_SEEN=JSON.parse(localStorage.getItem('volya_codex')||'{}')||{}; }catch(err){}
function codexOpen(id){ if(CODEX_SEEN[id]) return; const e=CODEX.find(c=>c.id===id); if(!e) return; CODEX_SEEN[id]=1; try{ localStorage.setItem('volya_codex',JSON.stringify(CODEX_SEEN)); }catch(err){} toast('Літопис поповнено: '+e.t+' (L)'); }
FEAT.codex=codexOpen;
const codexEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;inset:0;z-index:20;display:none;align-items:center;justify-content:center;background:rgba(10,7,4,.72);font:500 14px/1.5 system-ui,sans-serif;color:#f2e6cc';
  d.innerHTML='<div style="width:min(760px,94vw);max-height:86vh;display:flex;gap:14px;background:rgba(30,22,14,.96);border:1px solid rgba(240,200,120,.4);border-radius:10px;padding:16px"><div data-l style="width:38%;overflow:auto;border-right:1px solid rgba(240,200,120,.2);padding-right:10px"></div><div style="flex:1;overflow:auto"><div data-t style="font:700 20px Georgia,serif;color:#f6d890"></div><div data-s style="font-size:12px;opacity:.65;margin:2px 0 10px"></div><div data-x></div><div style="margin-top:14px;font-size:12px;opacity:.6">L або Esc: закрити</div></div></div>';
  d.addEventListener('click',e=>{ const id=e.target&&e.target.dataset&&e.target.dataset.id; if(id) codexShow(id); else if(e.target===d) codexClose(); }); document.body.appendChild(d); return d; })();
function codexShow(id){ const e=CODEX.find(c=>c.id===id); if(!e||!CODEX_SEEN[id]) return; codexEl.querySelector('[data-t]').textContent=e.t; codexEl.querySelector('[data-s]').textContent=e.s; codexEl.querySelector('[data-x]').textContent=e.x; }
function codexRender(){ const L=codexEl.querySelector('[data-l]'); const open=CODEX.filter(c=>CODEX_SEEN[c.id]); L.innerHTML='<div style="font:700 15px Georgia,serif;color:#f6d890;margin-bottom:6px">Літопис · '+open.length+' / '+CODEX.length+'</div>'+CODEX.map(c=>CODEX_SEEN[c.id]?'<div data-id="'+c.id+'" style="cursor:pointer;padding:3px 0;color:#f2e6cc">'+c.t+'</div>':'<div style="padding:3px 0;opacity:.35">· · ·</div>').join('');
  if(open.length) codexShow(open[open.length-1].id); else { codexEl.querySelector('[data-t]').textContent='Поки порожньо'; codexEl.querySelector('[data-s]').textContent=''; codexEl.querySelector('[data-x]').textContent='Нотатки з\'являтимуться, коли Аргіс бачитиме щось важливе для історії скіфів.'; } }
function codexOpenUI(){ if(G.state==='play') pause(); codexRender(); codexEl.style.display='flex'; }
function codexClose(){ codexEl.style.display='none'; }
window.addEventListener('keydown',e=>{ if(e.code==='KeyL'){ if(codexEl.style.display==='flex') codexClose(); else if(G.state==='play'||G.state==='paused') codexOpenUI(); } else if(e.code==='Escape'&&codexEl.style.display==='flex'){ codexClose(); } });
(function codexButton(){ const box=document.querySelector('#pause .actions'); if(!box) return; const b=document.createElement('button'); b.className='btn ghost'; b.type='button'; b.textContent='Літопис'; b.addEventListener('click',codexOpenUI); box.insertBefore(b,box.children[1]||null); })();
let codexT=0;
function codexTick(dt){ codexT-=dt; if(codexT>0||G.state!=='play') return; codexT=0.8; const p=P.pos, near=(o,r)=>o&&Math.hypot(o.x-p.x,o.z-p.z)<r;
  const dc=Math.hypot(CAMP.x-p.x,CAMP.z-p.z); if(dc<90) codexOpen('wagon'); if(dc>58&&dc<80) codexOpen('ring');
  for(const o of OXEN) if(near(o.pos,9)){ codexOpen('oxen'); break; }
  if(FELTW&&near(FELTW.c,10)) codexOpen('felt'); if(near(G.ares,16)) codexOpen('ares'); if(near(G.hempHut,9)) codexOpen('hemp');
  for(const q of KURGANS) if(Math.hypot(q[0]-p.x,q[1]-p.z)<q[2]+6&&Math.hypot(q[0]-CAMP.x,q[1]-CAMP.z)<260){ codexOpen('stela'); break; }
  if(near(TRIZNA,22)) codexOpen('kurgan'); if(near({x:CAMP.x-7,z:CAMP.z+5},6)) codexOpen('cauldron'); if(TETHER.length&&near(TETHER[0].H.root.position,10)) codexOpen('kumis');
  if(G.oath) codexOpen('oath'); if(G.seer&&near(G.seer.pos,7)) codexOpen('tabiti'); if(near({x:CAMP.x+9,z:CAMP.z-40},8)) codexOpen('greek');
  if(['reveal','raid','retreat','ambush'].includes(G.phase)) codexOpen('darius'); if(G.champBlade||(D.on&&D.cfg&&D.cfg.key==='persian')) codexOpen('akinak'); }
// ---------- a funeral feast at a fresh kurgan north-west of the camp ----------
const TRIZNA=(function(){ const c={x:CAMP.x-85,z:CAMP.z+55}, y=groundH(c.x,c.z);
  const soil=canvasTex(128,128,(x,w,h)=>{ x.fillStyle='#4a3826'; x.fillRect(0,0,w,h); for(let i=0;i<500;i++){ const v=50+Math.random()*40|0; x.fillStyle='rgba('+(v+20)+','+(v+5)+','+(v-10)+',0.6)'; x.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*3,2+Math.random()*3); } });
  soil.wrapS=soil.wrapT=T3.RepeatWrapping; soil.repeat.set(4,2);
  const mound=new T3.Mesh(new T3.SphereGeometry(6.5,24,10,0,TAU,0,Math.PI/2),new T3.MeshStandardMaterial({map:soil,roughness:1})); mound.scale.y=0.42; mound.position.set(c.x,y-0.15,c.z); mound.receiveShadow=true; mound.castShadow=true; scene.add(mound);
  const ring=new T3.Mesh(new T3.TorusGeometry(7.0,0.3,4,32).rotateX(Math.PI/2),mat('#6a5a46')); ring.position.set(c.x,y+0.05,c.z); scene.add(ring);
  { const st=new T3.Mesh(new T3.CylinderGeometry(0.3,0.36,1.6,7),new T3.MeshStandardMaterial({color:'#9a9282',roughness:0.95,flatShading:true})); st.position.set(c.x,y+2.6+0.8,c.z); st.castShadow=true; scene.add(st); const hd=new T3.Mesh(new T3.SphereGeometry(0.27,7,5),st.material); hd.position.set(c.x,y+2.6+1.85,c.z); scene.add(hd); }
  for(let i=0;i<6;i++){ const an=i/6*TAU+0.3, px=c.x+Math.sin(an)*8.4, pz=c.z+Math.cos(an)*8.4; const po=new T3.Mesh(new T3.CylinderGeometry(0.06,0.08,2.8,5),mat('#4a3020')); po.position.set(px,groundH(px,pz)+1.4,pz); po.castShadow=true; scene.add(po);
    if(i%2===0){ const sk=new T3.Mesh(new T3.BoxGeometry(0.22,0.24,0.6),mat('#e8e0cc')); sk.position.set(px,groundH(px,pz)+2.9,pz); sk.rotation.y=an; scene.add(sk); }
    else { const hide=new T3.Mesh(new T3.PlaneGeometry(0.7,1.1),new T3.MeshStandardMaterial({color:'#7a5a3a',roughness:1,side:T3.DoubleSide})); hide.position.set(px,groundH(px,pz)+2.2,pz); hide.rotation.y=an; hide.userData.sway=i; scene.add(hide); } }
  obstacles.push({x:c.x,z:c.z,r:7.2});
  const fx=c.x+10.5, fz=c.z-2; addFire(fx,fz,0.3,{pit:true}); prop.cauldron(fx+1.6,fz+0.8); obstacles.push({x:fx,z:fz,r:1.2});
  const looks=[{tunic:'#3a3430',pants:'#2a2420',skin:'#d9a27a',hat:'wrap',hatC:'#2a2420',belt:'#6a4426'},{tunic:'#4a3a30',pants:'#3a3028',skin:'#c99070',hat:'hood',hatC:'#3a2a20',belt:'#6a4426',beard:'#3a2a1a'},{tunic:'#5a4a40',pants:'#3a3028',skin:'#e0ad86',hat:'wrap',hatC:'#5a4a40',belt:'#c9a227'}];
  const M=[]; for(let i=0;i<5;i++){ const an=-0.9+i*0.45, r=3.0, px=fx+Math.sin(an+Math.PI*1.5)*r, pz=fz+Math.cos(an+Math.PI*1.5)*r;
    const e=mkEnt('npc',px,pz,Math.atan2(fx-px,fz-pz),{look:looks[i%3],job:'mourn',who:i===0?'Плакальниця':null,line:i===0?'Наш Ідантірс пішов до предків. Співай з нами, Аргісе, щоб його кінь знайшов дорогу.':null,reply:i===0?'Хай степ йому буде пером.':null}); e.mi=i; e.baseFacing=e.facing; campNPC.push(e); M.push(e); }
  const pr=mkEnt('npc',fx+1.2,fz-1.6,0,{look:{tunic:'#e0d6c0',pants:'#7a6a5a',skin:'#cf9a76',hat:'hood',hatC:'#e8dcc0',belt:'#c9a227',beard:'#d8d2c4'},job:'libation',who:'Жрець',line:'Ллю вино й кумис на землю. Хай мертві п\'ють разом із нами.',reply:'Пам\'ятатимемо.'}); pr.baseFacing=Math.atan2(c.x-pr.pos.x,c.z-pr.pos.z); campNPC.push(pr);
  return {x:c.x,z:c.z,fx,fz,mourners:M}; })();
FJOBS.mourn=(e,p,dt)=>{ sitPose(p); const t=G.clock*1.3+e.mi*0.8, wail=Math.sin(G.clock*0.35+e.mi)>0.7; e.facing=turnTo(e.facing,e.baseFacing,2*dt);
  p.ux=0.35+Math.sin(t)*0.18; p.uy=Math.sin(t*0.5)*0.12; if(wail){ p.aLx=-2.5; p.aRx=-2.5; p.aLz=0.4; p.aRz=-0.4; p.hx=-0.3; } else { p.aLx=-0.9; p.aRx=-0.9; p.aLz=-0.3; p.aRz=0.3; p.hx=0.35; } return null; };
FJOBS.libation=(e,p,dt)=>{ e.facing=turnTo(e.facing,e.baseFacing,2*dt); const c=(G.clock*0.25)%1; if(c<0.4){ p.aRx=-1.6; p.aRz=-0.3; p.ux=0.2; if(c>0.15&&Math.random()<0.4){ const hx=e.pos.x+Math.sin(e.facing)*0.6, hz=e.pos.z+Math.cos(e.facing)*0.6; sparks.emit(hx,groundH(hx,hz)+1.0,hz,0,-1,0,0.2,0.55,0.15,0.2,9); } } else if(c<0.7){ p.aLx=-2.7; p.aRx=-2.7; p.hx=-0.4; } else { p.ux=0.5; p.hx=0.5; } return null; };
// ---------- idle habits: people at rest do not stand like posts ----------
const IDLE_K=['scratch','stretch','shift','look','belt','arms','hips'];
FEAT.idlePose=function(h,p){ if(h.clip||h.riding||h.stance) return; const hero=h===P.h;
  if(hero){ if(D.on||P.lock||P.mounted||P.speed>0.1||P.block||P.strikeT>=0||P.drinkT>0){ h._idleA=null; P._still=G.clock; return; } if(G.clock-(P._still||0)<4) return; }
  else { const rp=h.root.position; if(Math.hypot(rp.x-camera.position.x,rp.z-camera.position.z)>40) return; }
  if((p.walk||0)>0.05||Math.abs(p.by)>0.06||Math.abs(p.aRx+0.35)>0.25||Math.abs(p.aLx)>0.25||Math.abs(p.ux)>0.2) { h._idleA=null; return; }
  const now=G.clock; if(!h._idleA){ if(h._idleN===undefined) h._idleN=now+rand(1,8); if(now<h._idleN) return; h._idleA={k:IDLE_K[(Math.random()*IDLE_K.length)|0],t0:now,dur:rand(2.2,4.2)}; }
  const A=h._idleA, u=(now-A.t0)/A.dur; if(u>=1){ h._idleA=null; h._idleN=now+rand(5,14); return; } const k=Math.sin(Math.min(1,u*4)*Math.PI/2)*Math.sin(Math.min(1,(1-u)*4)*Math.PI/2), w=G.clock;
  const mix=(key,v)=>{ p[key]=lerp(p[key]||0,v,k); };
  if(A.k==='scratch'){ mix('aRx',-2.7); mix('aRz',-0.55+Math.sin(w*14)*0.08); mix('hx',0.2); }
  else if(A.k==='stretch'){ mix('aRx',-2.95); mix('aLx',-2.95); mix('aLz',0.35); mix('aRz',-0.35); mix('ux',-0.22); }
  else if(A.k==='shift'){ mix('lzL',0.14); mix('bz',0.05); mix('uy',0.12); mix('bry',0.15); }
  else if(A.k==='look'){ mix('hy',Math.sin(u*TAU)*0.9); }
  else if(A.k==='belt'){ mix('aLx',-0.55); mix('aRx',-0.55); mix('aLz',-0.35); mix('aRz',0.35); mix('ux',0.18); mix('hx',0.4); }
  else if(A.k==='arms'){ mix('aLx',-1.35); mix('aRx',-1.35); mix('aLz',-0.95); mix('aRz',0.95); }
  else { mix('aLz',0.95); mix('aRz',-0.95); mix('aLx',0.25); mix('aRx',0.25); } };
// ---------- people talking in little groups ----------
const CHATS=[];
function chatGroup(cx,cz,n,looks){ const G0={c:{x:cx,z:cz},m:[],seed:rand(0,10),laughT:0}; for(let i=0;i<n;i++){ const a=i/n*TAU+rand(-0.2,0.2), x=cx+Math.sin(a)*1.1, z=cz+Math.cos(a)*1.1;
    const e=mkEnt('npc',x,z,Math.atan2(cx-x,cz-z),{look:looks[i%looks.length],job:'chat',grp:G0,gi:i}); campNPC.push(e); G0.m.push(e); } CHATS.push(G0); return G0; }
FJOBS.chat=(e,p,dt)=>{ const g=e.grp, n=g.m.length, sp=((G.clock/4.5+g.seed)|0)%n, t=G.clock;
  e.facing=turnTo(e.facing,Math.atan2(g.c.x-e.pos.x,g.c.z-e.pos.z),2*dt);
  if(g.laughT>0){ p.ux=-0.12+Math.abs(Math.sin(t*9))*0.08; p.by=Math.abs(Math.sin(t*9))*0.03; p.aLx=-0.6; p.aRx=-0.6; return null; }
  if(e.gi===sp){ p.aRx=-1.0+Math.sin(t*2.7+e.gi)*0.45; p.aRz=-0.3+Math.sin(t*1.9)*0.2; p.aLx=-0.5+Math.max(0,Math.sin(t*1.3))*-0.6; p.uy=Math.sin(t*0.9)*0.15; p.hy=Math.sin(t*0.6)*0.4; }
  else { p.hx=Math.max(0,Math.sin(t*2.1+e.gi*1.7))*0.18; const o=g.m[sp]; if(o) p.hy=clamp(angDiff(e.facing,Math.atan2(o.pos.x-e.pos.x,o.pos.z-e.pos.z)),-0.9,0.9); if(e.gi%2) { p.aLx=-1.3; p.aRx=-1.3; p.aLz=-0.9; p.aRz=0.9; } }
  return null; };
chatGroup(CAMP.x+28,CAMP.z+1,3,[SCY[0],SCY[2],{tunic:'#7a5a3a',pants:'#3a3028',skin:'#d9a27a',hat:'hood',hatC:'#5a3a22',belt:'#c9a227',beard:'#3a2412'}]);
chatGroup(CAMP.x-2,CAMP.z-29,2,[{tunic:'#8a4a5a',pants:'#6a4a3a',skin:'#e0ad86',hat:'wrap',hatC:'#b8443a',belt:'#e0b04a'},{tunic:'#6a5a8a',pants:'#5a4a3a',skin:'#d9a27a',hat:'wrap',hatC:'#d8c7a3',belt:'#e0b04a'}]);
chatGroup(CAMP.x-24,CAMP.z+26,3,[SCY[1],SCY[3],{tunic:'#5a4a3a',pants:'#3a3028',skin:'#c99070',hat:'hood',hatC:'#5a4a3a',belt:'#2a1d14',beard:'#d8d2c4'}]);
SND.laugh=(v,pn)=>{ for(let i=0;i<4;i++) formant(rand(150,190)*(i%2?1.1:1),'a',0.12,0.035*v,i*0.16,pn); };
SND.lament=(v,pn)=>{ const base=rand(240,270), notes=[0,-2,-3,-5,-3,-7,-5,-8]; notes.forEach((n,i)=>formant(base*Math.pow(2,n/12),i%2?'o':'a',0.6,0.03*v,i*0.55,pn)); };
// ---------- leaping onto the horse, sliding off it ----------
FEAT.mountAnim=function(){ if(P.mounted||P.mA||P.dead) return; HS.speed=0; HS.called=false; P.mA={t:0,from:P.pos.clone(),side:Math.sign(angDiff(HS.heading,Math.atan2(P.pos.x-HS.pos.x,P.pos.z-HS.pos.z)))||1}; P.speed=0; };
FEAT.dismountAnim=function(){ P.dA={t:0}; P.pos.y+=1.35; P.jv=0.6; const sx=Math.cos(P.heading), sz=-Math.sin(P.heading); P.kb.x+=sx*1.2; P.kb.z+=sz*1.2; noise(0.15,300,700,1,0.06); };
const _fp23=FEAT.footPose;
FEAT.footPose=function(p,dt){ _fp23(p,dt);
  if(P.mA){ const A=P.mA; A.t+=dt; const T=0.62, u=Math.min(1,A.t/T); if(P.h.clip) clipOff(P.h);
    const side=A.side, hx=HS.pos.x+Math.cos(HS.heading)*0.95*side, hz=HS.pos.z-Math.sin(HS.heading)*0.95*side;
    P.heading=turnTo(P.heading,HS.heading,10*dt);
    if(u<0.35){ const k=u/0.35; P.pos.x=lerp(A.from.x,hx,k); P.pos.z=lerp(A.from.z,hz,k); p.aLx=-1.5; p.aRx=-1.5; p.ux=0.3; p.by=-0.12*k; p.lL=-0.3*k; p.lR=-0.3*k; }
    else { if(!A.jumped){ A.jumped=true; P.jv=5.2; noise(0.12,400,900,1,0.06); } const k=(u-0.35)/0.65; P.pos.x=lerp(hx,HS.pos.x,k); P.pos.z=lerp(hz,HS.pos.z,k); p.aLx=-1.2; p.aRx=-1.2; p.ux=0.45; p.lL=-1.4*Math.sin(k*Math.PI); p.lR=-0.2; p.lzL=side*0.6*k; }
    if(A.t>=T){ P.mA=null; P.jv=0; P.mountPending=true; } }
  if(P.dA){ const A=P.dA; A.t+=dt; const k=Math.min(1,A.t/0.5); if(P.h.clip) clipOff(P.h); p.lL=-1.3*(1-k); p.lzL=0.6*(1-k); p.aLx=-1.1; p.aRx=-1.1; p.ux=0.2; if(A.t>=0.5||!P.air&&A.t>0.15){ P.dA=null; p.by-=0.12; } } };
{ const _pm=FEAT.post; FEAT.post=function(real){ _pm(real); if(P.mountPending){ P.mountPending=false; mountHorse(); } }; } // seat the rider after the foot update, which would otherwise overwrite the seat with the world position
const _fm23=FEAT.footMove; FEAT.footMove=function(target,dt,run){ const t=_fm23(target,dt,run); return P.mA?0:t; };
// ---------- animals with habits ----------
let animalT=0;
function animalHabits(dt){ animalT-=dt; if(animalT>0) return; animalT=0.5;
  for(const d of dogs){ if(!d.skel) continue; d._it=(d._it||rand(2,6))-0.5; if(d._it<=0){ d._it=rand(4,10); d.idleAnim=['Idle','Idle_2','Eating','Idle','Idle_2_HeadLow'][(Math.random()*5)|0]; }
    // a mounted Argis riding past fast draws the camp dogs after him, barking
    if(P.mounted&&P.speed>9&&!d.follow&&Math.hypot(d.pos.x-P.pos.x,d.pos.z-P.pos.z)<14&&!(d.chase>0)&&Math.random()<0.4){ d.chase=rand(3,5); ambient('dog',d.pos.x,d.pos.z,60,1.2); }
    if(!P.mounted&&!d.follow&&!(d.chase>0)&&G.state==='play'&&Math.hypot(d.pos.x-P.pos.x,d.pos.z-P.pos.z)<4&&Math.random()<0.06){ d.barkT=0.6; ambient('dog',d.pos.x,d.pos.z,40,1); } }
  // horses in the herd: now and then two of them squabble, a foal skips after its mother
  const H=HERD.horses; if(H.length>1&&Math.random()<0.08){ const a=H[(Math.random()*H.length)|0]; let b=null,bd=6; for(const h of H){ if(h===a) continue; const d=Math.hypot(h.pos.x-a.pos.x,h.pos.z-a.pos.z); if(d<bd){ bd=d; b=h; } } if(b){ a.H.actT=1.1; a.H.actAnim=Math.random()<0.5?'Attack_Kick':'Attack_Headbutt'; const ang=Math.atan2(b.pos.x-a.pos.x,b.pos.z-a.pos.z); b.tx=b.pos.x+Math.sin(ang)*9; b.tz=b.pos.z+Math.cos(ang)*9; b.t=5; b.graze=false; if(Math.random()<0.5&&Math.hypot(a.pos.x-camera.position.x,a.pos.z-camera.position.z)<60) sfx.neigh(); } }
  for(const h of H.concat(TETHER)){ h._ia=(h._ia||rand(3,8))-0.5; if(h._ia<=0){ h._ia=rand(5,12); h.H.idleAnim=['Idle','Idle_2','Idle_Headlow'][(Math.random()*3)|0]; } }
  // sheep follow the bellwether
  const fl=flock.filter(s=>s._fo); if(fl.length>2){ const lead=fl[0]; for(let i=1;i<fl.length;i++){ const s=fl[i]; if(Math.hypot(s.pos.x-P.pos.x,s.pos.z-P.pos.z)<5) continue; s.t=Math.max(s.t,1); s.tx=lead.pos.x+s._fo.x*0.55; s.tz=lead.pos.z+s._fo.z*0.55; } } }
// foals: two little horses that stay near a mare and break into short gallops
for(let i=0;i<2;i++){ const m=HERD.horses[i*3]; if(!m) break; const Hf=makeHorse(['#8a5a32','#c8b8a0'][i],'#3a2a1a',null); Hf.root.scale.multiplyScalar(0.62); const x=m.pos.x+2, z=m.pos.z+1; Hf.root.position.set(x,groundH(x,z),z); scene.add(Hf.root);
  HERD.horses.push({H:Hf,pos:new V(x,0,z),facing:0,off:{x:0,z:0},t:0,tx:x,tz:z,graze:false,sp:0,foal:true,mare:m}); }
const _herd23=herdTick;
herdTick=function(dt,eve){ for(const h of HERD.horses){ if(h.foal){ const m=h.mare; h._burst=(h._burst||0)-dt; if(h._burst<=-rand(6,12)) h._burst=rand(1.2,2); const bx=h._burst>0?Math.sin(G.clock*2+1)*6:2.2, bz=h._burst>0?Math.cos(G.clock*2)*6:1.2; h.tx=m.pos.x+bx; h.tz=m.pos.z+bz; h.t=9; h.graze=false; h.off.x=h.tx-HERD.day.x; h.off.z=h.tz-HERD.day.z; } }
  _herd23(dt,eve); };
// ---------- rain over the camp now and then: people take shelter, the fires hiss, puddles stand after ----------
const RAIN={next:rand(300,600),t:0,dur:0,wet:0};
const _sw23=stormWanted;
stormWanted=function(real){ const base=_sw23(real); if(base>0) return base; if(G.night||G.state!=='play') return 0;
  RAIN.next-=real; if(RAIN.next<=0&&RAIN.t<=0){ RAIN.t=RAIN.dur=rand(70,120); RAIN.next=rand(480,900); } if(RAIN.t>0){ RAIN.t-=real; const k=Math.min(1,(RAIN.dur-RAIN.t)/15,RAIN.t/15); return 0.62*k; } return 0; };
const PUDDLE_N=40, puddles=new T3.InstancedMesh(new T3.CircleGeometry(1,14).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:'#3a4048',roughness:0.08,metalness:0.4,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,envMap:ENV17||null,envMapIntensity:1}),PUDDLE_N);
{ const o=new T3.Object3D(); let n=0; for(let i=0;i<200&&n<PUDDLE_N;i++){ const a=rand(0,TAU), r=rand(6,62), x=CAMP.x+Math.sin(a)*r, z=CAMP.z+Math.cos(a)*r; if(obstacles.some(q=>Math.hypot(q.x-x,q.z-z)<q.r+0.6)) continue; o.position.set(x,groundH(x,z)+0.04,z); o.scale.set(rand(0.6,1.8),1,rand(0.5,1.3)); o.rotation.y=rand(0,TAU); o.updateMatrix(); puddles.setMatrixAt(n++,o.matrix); } puddles.count=n; puddles.frustumCulled=false; puddles.renderOrder=-3; scene.add(puddles); }
FEAT.raining=()=>WX.storm>0.35;
// ---------- per frame ----------
const _post24=FEAT.post; FEAT.post=function(real){ _post24(real);
  codexTick(real); animalHabits(real);
  for(const g of CHATS){ g.laughT=Math.max(0,g.laughT-real); if(Math.random()<real*0.05&&g.laughT<=0&&g.m.every(e=>!e.asleep)){ g.laughT=1.4; ambient('laugh',g.c.x,g.c.z,45,1); } }
  if(G.state==='play'){ if(TRIZNA&&Math.hypot(TRIZNA.x-camera.position.x,TRIZNA.z-camera.position.z)<70&&dayPart(G.dayT)!=='night'){ AMB.next.lament=(AMB.next.lament||4)-real; if(AMB.next.lament<=0){ AMB.next.lament=rand(14,22); ambient('lament',TRIZNA.fx,TRIZNA.fz,70,1.2); } } }
  // wet ground and steam over the fires in the rain
  const s=WX.storm; RAIN.wet=clamp(RAIN.wet+(s>0.3?real/25:-real/140),0,1); puddles.material.opacity=0.55*RAIN.wet; puddles.visible=RAIN.wet>0.01;
  if(s>0.3&&Math.random()<real*6){ let best=null,bd=50; for(const f of fires){ const d=Math.hypot(f.x-camera.position.x,f.z-camera.position.z); if(d<bd&&Math.random()<0.5){ bd=d; best=f; } } if(best) smoke.emit(best.x+rand(-0.4,0.4),best.y+0.8,best.z+rand(-0.4,0.4),rand(-0.3,0.3),rand(1.2,2),rand(-0.3,0.3),rand(2,3.5),0.85,0.85,0.88,0); } };
// people take shelter from the rain the same way they go to sleep: out of sight, back into the wagons
const _round23=dailyRound;
dailyRound=function(dt){ const raining=WX.storm>0.35; if(!raining){ _round23(dt); return; } roundT-=dt; if(roundT>0) return; roundT=1.0;
  const inCamp=['camp','talk','mount','free'].includes(G.phase);
  for(const e of campNPC){ if(!e||e.dead||!e.root||keepAwake(e)) continue; const away=Math.hypot(e.pos.x-camera.position.x,e.pos.z-camera.position.z)>38; if(away&&inCamp&&!e.asleep) e.asleep=true; } };
FEAT.RAIN=RAIN; FEAT.HS=HS;

/* ======================================================================
   24. ARENA PROPS ARE SOLID: fences, posts, braziers, bales, benches and racks block the way
   ====================================================================== */
function arenaSolid(c){ if(!c||!c.arena||c._solid) return; c._solid=true; const A=c.arena;
  for(const o of obstacles){ if(o.np&&Math.hypot(o.x-A.x,o.z-A.z)<A.R+7) o.np=false; }
  // the wattle fence of the camp rings: a row of colliders along each segment
  if(c.key!=='persian'&&c.key!=='amazon'&&c.key!=='fist'){ const segs=6, R=A.R+4.4; for(let i=0;i<segs;i++){ const a0=i/segs*TAU+0.2, a1=a0+TAU/segs*0.62, n=Math.ceil(R*(a1-a0)/0.85); for(let k=0;k<=n;k++){ const a=lerp(a0,a1,k/n); obstacles.push({x:A.x+Math.sin(a)*R,z:A.z+Math.cos(a)*R,r:0.42}); } } }
  // the entrance posts and the bench by the camp rings
  const src=c.key==='persian'?PCAMP:CAMP, ea=Math.atan2(src.x-A.x,src.z-A.z);
  for(const sd of [-1,1]){ const a=ea+sd*0.16; obstacles.push({x:A.x+Math.sin(a)*(A.R+1.2),z:A.z+Math.cos(a)*(A.R+1.2),r:0.25}); }
  if(!['persian','amazon','veteran'].includes(c.key)){ const ba=ea-0.9, bx=A.x+Math.sin(ba)*(A.R+3.2), bz=A.z+Math.cos(ba)*(A.R+3.2), tx=Math.cos(ba), tz=-Math.sin(ba); obstacles.push({x:bx+tx*0.6,z:bz+tz*0.6,r:0.45},{x:bx-tx*0.6,z:bz-tz*0.6,r:0.45}); } }
for(const k in DUELS) if(DUELS[k].ring) arenaSolid(DUELS[k]);
{ const _ba24=buildArena; buildArena=function(c){ const g=_ba24(c); try{ arenaSolid(c); }catch(err){} return g; }; }
// ribbons on the archery range flutter in the wind
{ const _p25=FEAT.post; FEAT.post=function(real){ _p25(real); if(RIBBONS.length&&G.rangeLine&&Math.hypot(G.rangeLine.x-camera.position.x,G.rangeLine.z-camera.position.z)<90) for(let i=0;i<RIBBONS.length;i++){ const r=RIBBONS[i]; r.rotation.y=Math.sin(G.clock*3+i)*0.6+0.4; r.rotation.z=Math.sin(G.clock*4.3+i*1.7)*0.15; } }; }

/* ======================================================================
   25. ARENAS WITH A FACE: their own dressing, a worked sand floor, torches for the evening
   ====================================================================== */
const ARENA_TORCHES=[], ARENA_RIBBONS=[], ARENA_INCENSE=[];
function sandTex(base,dark){ const t=canvasTex(512,512,(x,w,h)=>{ const c=w/2; x.fillStyle=base; x.fillRect(0,0,w,h);
    for(let i=0;i<4000;i++){ const v=Math.random(); x.fillStyle=v<0.5?'rgba(90,70,40,0.12)':'rgba(255,240,200,0.12)'; x.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,1+Math.random()*3); }
    // the trodden middle and the darker ring where the fighters circle
    let g=x.createRadialGradient(c,c,0,c,c,c); g.addColorStop(0,'rgba(80,60,35,0.18)'); g.addColorStop(0.45,'rgba(80,60,35,0.10)'); g.addColorStop(0.62,'rgba(70,52,30,0.26)'); g.addColorStop(0.8,'rgba(80,60,35,0.06)'); g.addColorStop(1,'rgba(80,60,35,0)'); x.fillStyle=g; x.fillRect(0,0,w,h);
    // foot and hoof marks
    x.strokeStyle=dark; x.lineWidth=3; for(let i=0;i<70;i++){ const a=Math.random()*TAU, r=Math.random()*c*0.85, px=c+Math.cos(a)*r, py=c+Math.sin(a)*r, ro=Math.random()*TAU; x.save(); x.translate(px,py); x.rotate(ro); if(i%4===0){ x.beginPath(); x.arc(0,0,6,0.3,Math.PI*2-0.3); x.stroke(); } else { x.fillStyle=dark; x.beginPath(); x.ellipse(0,0,3,7,0,0,TAU); x.fill(); } x.restore(); }
    // scattered straw
    x.strokeStyle='rgba(230,200,110,0.75)'; x.lineWidth=1.5; for(let i=0;i<160;i++){ const px=Math.random()*w, py=Math.random()*h, a=Math.random()*TAU, L=6+Math.random()*12; x.beginPath(); x.moveTo(px,py); x.lineTo(px+Math.cos(a)*L,py+Math.sin(a)*L); x.stroke(); } }); return t; }
function fadeTex(col){ return canvasTex(256,8,(x,w,h)=>{ const g=x.createLinearGradient(0,0,w,0); g.addColorStop(0,col); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(0,0,w,h); }); }
function arenaDress(c){ if(!c||!c.arena||c._dress) return; const g=c.ring; if(!g) return; c._dress=true; const A=c.arena, y0=groundH(A.x,A.z), k=c.key;
  const at=(a,r)=>({x:A.x+Math.sin(a)*r,z:A.z+Math.cos(a)*r}), src=k==='persian'?PCAMP:CAMP, ea=Math.atan2(src.x-A.x,src.z-A.z);
  const put=(o,x,z,dy,ry)=>{ o.position.set(x,groundH(x,z)+(dy||0),z); if(ry!=null) o.rotation.y=ry; o.traverse(m=>{ if(m.isMesh) m.castShadow=true; }); g.add(o); return o; };
  // ---- the floor: worked sand with a soft edge into the grass ----
  const base=k==='fist'?'#a88a5a':k==='persian'?'#c2a476':k==='amazon'?'#b4986a':'#b89a68';
  const st=sandTex(base,k==='persian'?'rgba(90,70,45,0.45)':'rgba(80,60,38,0.45)');
  const floor=new T3.Mesh(new T3.CircleGeometry(A.R+0.35,48).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({map:st,roughness:1,polygonOffset:true,polygonOffsetFactor:-1})); floor.position.set(A.x,y0+0.075,A.z); floor.receiveShadow=true; floor.renderOrder=-4; g.add(floor);
  const ft=fadeTex(base); const fade=new T3.Mesh(new T3.RingGeometry(A.R+0.3,A.R+2.6,48,1),new T3.MeshStandardMaterial({map:ft,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-1}));
  { const uv=fade.geometry.attributes.uv, pos=fade.geometry.attributes.position; for(let i=0;i<uv.count;i++){ const r=Math.hypot(pos.getX(i),pos.getY(i)); uv.setXY(i,(r-(A.R+0.3))/2.3,0.5); } uv.needsUpdate=true; }
  fade.rotation.x=-Math.PI/2; fade.position.set(A.x,y0+0.07,A.z); fade.renderOrder=-4; fade.receiveShadow=true; g.add(fade);
  // ---- torches round the ring, lit from the evening on ----
  const nT=k==='fist'?6:8; for(let i=0;i<nT;i++){ const a=(i+0.5)/nT*TAU, p=at(a,A.R+1.0); const tg=new T3.Group(); const pole=new T3.Mesh(new T3.CylinderGeometry(0.05,0.07,2.2,5),mat('#3a2a1a')); pole.position.y=1.1; tg.add(pole);
    const head=new T3.Mesh(new T3.CylinderGeometry(0.11,0.07,0.28,7),new T3.MeshStandardMaterial({color:'#5a3a1a',emissive:new T3.Color('#ff6a18'),emissiveIntensity:0})); head.position.y=2.32; tg.add(head);
    const fl=new T3.Sprite(new T3.SpriteMaterial({map:glowMat.map,color:0xffb060,blending:T3.AdditiveBlending,transparent:true,depthWrite:false,opacity:0})); fl.scale.set(0.9,1.3,1); fl.position.y=2.65; tg.add(fl);
    put(tg,p.x,p.z,0); obstacles.push({x:p.x,z:p.z,r:0.2}); ARENA_TORCHES.push({c,head,fl,ph:rand(0,6),x:p.x,z:p.z,y:groundH(p.x,p.z)+2.6}); }
  { const L=mkPointLight(0xffa050,0,A.R*2.6,1.8); L.position.set(A.x,y0+4,A.z); scene.add(L); c.eveLight=L; if(typeof LMGR!=='undefined'){ L.visible=false; LMGR.virt.push(L); } }
  if(k==='persian'){
    // the commander's pavilion: striped cloth on poles under a four-sided roof
    const sT=canvasTex(128,64,(x,w,h)=>{ const cols=['#e8dcc0','#8a1e22','#e8dcc0','#2a3f8a']; for(let i=0;i<16;i++){ x.fillStyle=cols[i%4]; x.fillRect(i*8,0,8,h); } x.fillStyle='#c9a227'; x.fillRect(0,h-8,w,6); });
    sT.wrapS=T3.RepeatWrapping; sT.repeat.set(3,1); const cm=new T3.MeshStandardMaterial({map:sT,roughness:0.9,side:T3.DoubleSide});
    const tp=at(ea+Math.PI,A.R+8.5), tent=new T3.Group(); const walls=new T3.Mesh(new T3.BoxGeometry(5,2.4,3.8),[cm,cm,mat('#8a1e22'),mat('#8a1e22'),cm,cm]); walls.position.y=1.2; walls.scale.z=1; tent.add(walls);
    const roof=new T3.Mesh(new T3.ConeGeometry(3.7,1.8,4).rotateY(Math.PI/4),new T3.MeshStandardMaterial({color:'#8a1e22',roughness:0.9,flatShading:true})); roof.scale.set(1,1,0.78); roof.position.y=3.3; tent.add(roof);
    const fin=new T3.Mesh(new T3.SphereGeometry(0.2,8,6),new T3.MeshStandardMaterial({color:'#e0b04a',metalness:0.8,roughness:0.3})); fin.position.y=4.3; tent.add(fin);
    const door=new T3.Mesh(new T3.PlaneGeometry(1.6,2.0),new T3.MeshStandardMaterial({color:'#1a1410'})); door.position.set(0,1.0,1.91); tent.add(door);
    for(const sx of [-2.6,2.6]) for(const sz of [-2.0,2.0]){ const po=new T3.Mesh(new T3.CylinderGeometry(0.06,0.06,2.7,6),new T3.MeshStandardMaterial({color:'#c9a227',metalness:0.6,roughness:0.4})); po.position.set(sx,1.35,sz); tent.add(po); }
    put(tent,tp.x,tp.z,0,ea); obstacles.push({x:tp.x,z:tp.z,r:3.0});
    // a row of the Immortals' wicker shields on spears
    const wT=canvasTex(64,64,(x,w,h)=>{ x.fillStyle='#b08a50'; x.fillRect(0,0,w,h); x.strokeStyle='#7a5a30'; x.lineWidth=2; for(let i=0;i<w;i+=4){ x.beginPath(); x.moveTo(i,0); x.lineTo(i,h); x.stroke(); } for(let j=0;j<h;j+=8){ x.strokeStyle='rgba(60,40,20,0.5)'; x.beginPath(); x.moveTo(0,j); x.lineTo(w,j); x.stroke(); } });
    for(const side of [-1,1]) for(let i=0;i<4;i++){ const a=ea+Math.PI+side*(0.55+i*0.16), p=at(a,A.R+4.4); const s=new T3.Group(); const sp=weaponSpear(2.6,'#b9bec2'); sp.rotation.x=-Math.PI/2; sp.position.y=0; s.add(sp);
      const sh=new T3.Mesh(new T3.CylinderGeometry(0.45,0.45,0.06,14).rotateX(Math.PI/2),new T3.MeshStandardMaterial({map:wT,roughness:1})); sh.scale.set(0.8,1.35,1); sh.position.set(0,1.3,0.12); s.add(sh);
      put(s,p.x,p.z,0,a+Math.PI); obstacles.push({x:p.x,z:p.z,r:0.35}); }
    // tall bronze incense burners with a thin smoke
    for(const sd of [-1,1]){ const p=at(ea+sd*0.55,A.R+2.4), ib=new T3.Group(), br=new T3.MeshStandardMaterial({color:'#a8743a',metalness:0.75,roughness:0.35});
      const ft2=new T3.Mesh(new T3.CylinderGeometry(0.06,0.28,0.25,10),br); ft2.position.y=0.12; ib.add(ft2); const st2=new T3.Mesh(new T3.CylinderGeometry(0.04,0.05,1.3,8),br); st2.position.y=0.9; ib.add(st2);
      const bw=new T3.Mesh(new T3.CylinderGeometry(0.24,0.12,0.2,10),br); bw.position.y=1.62; ib.add(bw); const lid=new T3.Mesh(new T3.ConeGeometry(0.22,0.3,10),br); lid.position.y=1.86; ib.add(lid);
      put(ib,p.x,p.z,0); obstacles.push({x:p.x,z:p.z,r:0.3}); ARENA_INCENSE.push({x:p.x,z:p.z,y:groundH(p.x,p.z)+2.05}); } }
  else if(k==='amazon'){
    // a ring of standing stones round the sacred ground, with fire bowls on three of them
    for(let i=0;i<14;i++){ const a=i/14*TAU+0.11; if(Math.abs(angDiff(a,ea))<0.3||Math.abs(angDiff(a,ea+Math.PI))<0.25) continue; const p=at(a,A.R+3.6), hgt=rand(1.2,1.9);
      const stn=new T3.Mesh(new T3.BoxGeometry(0.55,hgt,0.35),new T3.MeshStandardMaterial({color:'#8a8478',roughness:0.95,flatShading:true})); stn.position.y=hgt/2-0.05; stn.rotation.set(rand(-0.06,0.06),a,rand(-0.06,0.06)); const so=new T3.Group(); so.add(stn); put(so,p.x,p.z,0); obstacles.push({x:p.x,z:p.z,r:0.4});
      if(i%5===1){ const bw=new T3.Mesh(new T3.CylinderGeometry(0.3,0.18,0.18,10),new T3.MeshStandardMaterial({color:'#7a5a3a',metalness:0.5,roughness:0.5})); bw.position.y=hgt+0.04; so.add(bw); addFire(p.x,p.z,0.14,{small:true,smoke:false,lift:hgt+0.1}); } } }
  else {
    // the camp rings: ribbons on the boundary spears and the clan totem with a golden deer
    const n=k==='fist'?24:16; for(let i=0;i<n;i++){ if(i%2) continue; const a=i/n*TAU, p=at(a,A.R+0.4); const rb=new T3.Mesh(new T3.PlaneGeometry(0.12,0.7).translate(0.06,-0.35,0),new T3.MeshStandardMaterial({color:i%4?'#e8dcc0':'#b8241c',side:T3.DoubleSide,roughness:0.9}));
      rb.position.set(p.x,groundH(p.x,p.z)+(k==='fist'?1.1:2.45),p.z); g.add(rb); ARENA_RIBBONS.push({m:rb,c,ph:i}); }
    const tp=at(ea+Math.PI,A.R+3.4), tt=new T3.Group(), gold=new T3.MeshStandardMaterial({color:'#e0b04a',metalness:0.8,roughness:0.28});
    const pole=new T3.Mesh(new T3.CylinderGeometry(0.08,0.11,4.4,6),mat('#4a3020')); pole.position.y=2.2; tt.add(pole);
    const body=new T3.Mesh(new T3.BoxGeometry(0.16,0.28,0.7),gold); body.position.set(0,4.62,0); tt.add(body); const nk=new T3.Mesh(new T3.BoxGeometry(0.12,0.3,0.14),gold); nk.position.set(0,4.85,0.3); nk.rotation.x=-0.5; tt.add(nk);
    for(let j=0;j<4;j++){ const ant=new T3.Mesh(new T3.TorusGeometry(0.11,0.03,4,8,Math.PI*1.4),gold); ant.position.set(0,5.05+j*0.02,0.22-j*0.17); ant.rotation.y=Math.PI/2; tt.add(ant); }
    for(const sz of [-0.25,0.25]){ const lg=new T3.Mesh(new T3.TorusGeometry(0.07,0.025,4,8),gold); lg.position.set(0,4.42,sz); lg.rotation.y=Math.PI/2; tt.add(lg); }
    const tail=new T3.Mesh(new T3.ConeGeometry(0.16,1.1,6),mat('#2a1d14')); tail.rotation.x=Math.PI; tail.position.y=3.7; tt.add(tail);
    put(tt,tp.x,tp.z,0,ea); obstacles.push({x:tp.x,z:tp.z,r:0.3}); }
}
for(const k in DUELS) if(DUELS[k].ring) arenaDress(DUELS[k]);
{ const _ba25=buildArena; buildArena=function(c){ const g=_ba25(c); try{ arenaDress(c); }catch(err){} return g; }; }
// evening: torches burn, a warm light over the ring; ribbons and incense live by day too
{ const _p26=FEAT.post; FEAT.post=function(real){ _p26(real); const t=G.dayT, eve=G.night?1:clamp(t>0.6?(t-0.62)/0.1:t<0.1?1:t<0.16?1-(t-0.1)/0.06:0,0,1), cx=camera.position.x, cz=camera.position.z;
  for(const T of ARENA_TORCHES){ if(Math.hypot(T.x-cx,T.z-cz)>120) continue; const f=eve*(0.85+0.15*Math.sin(G.clock*13+T.ph)+0.08*Math.sin(G.clock*29+T.ph)); T.head.material.emissiveIntensity=2.2*f; T.fl.material.opacity=f; T.fl.scale.set(0.8+0.15*f,1.1+0.35*f*Math.sin(G.clock*9+T.ph)*0.5+0.3,1);
    if(f>0.3&&Math.random()<real*3) sparks.emit(T.x,T.y,T.z,rand(-0.2,0.2)+WIND_DIR.x*0.6,rand(0.8,1.6),rand(-0.2,0.2)+WIND_DIR.z*0.6,rand(0.3,0.6),1,0.6,0.2,-0.3); }
  for(const k in DUELS){ const c=DUELS[k]; if(c.eveLight) setGlow(c.eveLight,eve*(1.4+0.15*Math.sin(G.clock*11))*(c.ring&&c.ring.visible?1:0)); }
  for(const R of ARENA_RIBBONS){ if(!R.c.ring||!R.c.ring.visible) continue; R.m.rotation.y=Math.sin(G.clock*2.6+R.ph)*0.7+0.5; R.m.rotation.x=Math.sin(G.clock*3.7+R.ph*1.3)*0.12; }
  for(const I of ARENA_INCENSE){ if(Math.hypot(I.x-cx,I.z-cz)<90&&Math.random()<real*2.5) smoke.emit(I.x,I.y,I.z,WIND_DIR.x*0.4,rand(0.6,1.0),WIND_DIR.z*0.4,rand(1.2,2),0.85,0.82,0.8,0); } }; }

// gate banners swing on their bar in the wind
{ const _p27=FEAT.post; FEAT.post=function(real){ _p27(real); for(let i=0;i<GATE_BANNERS.length;i++){ const b=GATE_BANNERS[i]; if(!b.parent||!b.parent.visible) continue; b.rotation.x=Math.sin(G.clock*1.7+i)*0.12+0.06+Math.sin(G.clock*3.1+i*2)*0.04*(1+STORM_U.value*3); } }; }

/* ======================================================================
   26. THE WARRIOR'S GEAR AND THE GOLD OF THE GREAT: gorytos and akinakes for the men,
   torques, plaques, bracelets and belt plates for the elders, the seer, the chiefs; firelight on faces at night
   ====================================================================== */
const GOLD26=new T3.MeshStandardMaterial({color:'#e2b24a',metalness:0.85,roughness:0.28,emissive:new T3.Color('#2a1a00')}); if(ENV17){ GOLD26.envMap=ENV17; GOLD26.envMapIntensity=1; }
const goryTex=canvasTex(64,96,(x,w,h)=>{ x.fillStyle='#e2b24a'; x.fillRect(0,0,w,h); x.fillStyle='#8a5a1a'; x.beginPath(); x.ellipse(32,52,18,8,-0.2,0,TAU); x.fill(); x.beginPath(); x.moveTo(44,46); x.lineTo(54,30); x.lineTo(58,34); x.lineTo(50,50); x.fill(); x.lineWidth=3; x.strokeStyle='#8a5a1a'; for(let k=0;k<4;k++){ x.beginPath(); x.arc(40-k*8,30,4,Math.PI*0.6,Math.PI*2.2); x.stroke(); } x.strokeStyle='#b8862a'; x.lineWidth=4; x.strokeRect(3,3,w-6,h-6); });
const GORY_PLATE=new T3.MeshStandardMaterial({map:goryTex,metalness:0.8,roughness:0.3,envMap:ENV17||null,envMapIntensity:0.9});
function gorytos(rich){ const g=new T3.Group(), lea=mat(rich?'#7a2a1c':'#5a3420'), dark=mat('#3a2216');
  const c=new T3.Mesh(new T3.BoxGeometry(0.26,0.5,0.08),lea); c.position.y=-0.2; g.add(c); const lip=new T3.Mesh(new T3.CylinderGeometry(0.14,0.13,0.08,8,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateY(Math.PI/2),lea); lip.position.set(0,0.05,0); lip.scale.set(1,0.6,0.6); g.add(lip);
  const pl=new T3.Mesh(new T3.PlaneGeometry(0.18,0.28),rich?GORY_PLATE:mat('#8a6a3a')); pl.position.set(0,-0.22,0.042); g.add(pl);
  // the bow sits in the front pocket, its double curve showing above the case
  const bow=new T3.Mesh(new T3.TorusGeometry(0.18,0.016,4,10,Math.PI*0.9),mat('#6b4024')); bow.position.set(0.02,0.12,0.03); bow.rotation.set(0,0,0.25); g.add(bow);
  // arrows in the back pocket, with coloured fletching
  for(let k=0;k<5;k++){ const ar=new T3.Mesh(new T3.CylinderGeometry(0.008,0.008,0.42,3),mat('#a08060')); ar.position.set(-0.07+k*0.035,0.2,-0.03); ar.rotation.z=rand(-0.08,0.08); g.add(ar); const fl=new T3.Mesh(new T3.BoxGeometry(0.012,0.08,0.04),mat(['#e8dcc0','#2a1d14','#b8443a'][k%3])); fl.position.set(ar.position.x,0.38,-0.03); g.add(fl); }
  const st=new T3.Mesh(new T3.BoxGeometry(0.03,0.32,0.03),dark); st.position.set(-0.1,0.16,0); st.rotation.z=-0.4; g.add(st);
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); return g; }
function akinakOn(h,rich){ const ak=new T3.Group(), sb=new T3.Mesh(new T3.BoxGeometry(0.08,0.36,0.035),mat('#4a2a18')); sb.position.y=-0.16; ak.add(sb);
  const lobe=new T3.Mesh(new T3.CylinderGeometry(0.07,0.07,0.035,10,1,false,0,Math.PI).rotateX(Math.PI/2),rich?GOLD26:mat('#5a3420')); lobe.position.set(0.05,0.0,0); lobe.rotation.z=-Math.PI/2; ak.add(lobe);
  const hilt=new T3.Mesh(new T3.CylinderGeometry(0.022,0.022,0.13,6),mat('#2a1d14')); hilt.position.y=0.08; ak.add(hilt); const gd=new T3.Mesh(new T3.BoxGeometry(0.12,0.04,0.05),rich?GOLD26:mat('#6a6a70')); gd.position.y=0.02; ak.add(gd); const pm=new T3.Mesh(new T3.BoxGeometry(0.13,0.03,0.04),rich?GOLD26:mat('#6a6a70')); pm.position.y=0.15; ak.add(pm);
  const tip=new T3.Mesh(new T3.SphereGeometry(0.05,6,4),rich?GOLD26:mat('#4a2a18')); tip.scale.set(1.3,0.6,0.7); tip.position.y=-0.34; ak.add(tip);
  ak.position.set(-0.32,-0.08,0.06); ak.rotation.set(0.15,0,0.35); ak.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); h.hipsH.add(ak); return ak; }
function warriorGear(h,o){ if(!h||!h.hipsH||h._gear) return; h._gear=true; o=o||{};
  const g=gorytos(o.rich); g.position.set(0.3,-0.06,-0.02); g.rotation.set(-0.15,0.2,-0.42); h.hipsH.add(g);
  if(o.akinak&&!h.sheath) akinakOn(h,o.rich); }
function goldOf(h,lvl){ if(!h||h._gold) return; h._gold=true; const parts=[];
  // a twisted torque at the neck
  if(h.headH&&lvl>=2&&!h.headH.children.some(c=>c.geometry&&c.geometry.type==='TorusGeometry')){ const tq=new T3.Mesh(new T3.TorusGeometry(0.17,0.035,6,18),GOLD26); tq.rotation.x=Math.PI/2; tq.position.set(0,-0.04,0.02); h.headH.add(tq); for(const sg of [-1,1]){ const k=new T3.Mesh(new T3.SphereGeometry(0.045,6,4),GOLD26); k.position.set(sg*0.07,-0.04,0.18); h.headH.add(k); } }
  // bracelets on both wrists
  for(const H of [h.handL,h.handR]) if(H){ const b=new T3.Mesh(new T3.TorusGeometry(0.06,0.016,4,12),GOLD26); b.rotation.x=Math.PI/2; b.position.y=0.06; H.add(b); }
  // gold plates sewn along the belt
  if(h.hipsH){ for(let i=0;i<(lvl>=2?9:5);i++){ const a=-1.1+i*(2.2/((lvl>=2?9:5)-1)); const pl=new T3.Mesh(new T3.BoxGeometry(0.06,0.06,0.012),GOLD26); pl.position.set(Math.sin(a)*0.25,0.04,Math.cos(a)*0.2); pl.rotation.y=a; h.hipsH.add(pl); } }
  // gold appliqué plaques sewn on the chest of the caftan
  if(lvl>=3){ const T=torsoHolder(h); if(T){ for(let r=0;r<3;r++) for(let c=-2;c<=2;c++){ if(Math.abs(c)===2&&r===2) continue; const pl=new T3.Mesh(new T3.BoxGeometry(0.045,0.045,0.01),GOLD26); pl.position.set(T.sh.x+c*0.065,T.sh.y-0.14-r*0.09,T.sh.z+0.205+(r*0.006)); pl.rotation.z=Math.PI/4; T.g.add(pl); } } }
  h.root.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); }
// who carries what
const isWarrior=e=>e&&e.h&&e.h.hipsH&&!e.hostile&&e.look&&e.look.hat==='hood'&&e.kind!=='elder'&&e.kind!=='kid'&&!(e.scale&&e.scale<0.8);
goldOf(P.h,1); // the hero already wears his own gorytos
for(const e of ents){ if(isWarrior(e)) warriorGear(e.h,{rich:!!e.look.beard,akinak:false}); else if(e&&e.kind==='scy'&&e.h) warriorGear(e.h,{rich:true,akinak:true}); }
for(const e of SENTRY) if(e.h&&!e.h._gear) warriorGear(e.h,{akinak:true});
if(elder&&elder.h) goldOf(elder.h,3); if(G.seer&&G.seer.h) goldOf(G.seer.h,2);
{ const am=DUELS.amazon&&DUELS.amazon.foe; if(am&&am.h){ goldOf(am.h,2); warriorGear(am.h,{rich:true}); } }
if(VET.npc&&VET.npc.h) goldOf(VET.npc.h,1);
{ const _sc26=spawnChampion; spawnChampion=function(){ const e=_sc26(); try{ if(e&&e.h) goldOf(e.h,3); }catch(err){} return e; }; }
// ---------- firelight: every fire lights the faces round it once the sun is down ----------
const FIRE_LIGHTS=[];
for(const f of fires){ if(f.light||f.fear) continue; const L=mkPointLight(0xff8a3a,0,8+f.scale*14,1.8); L.position.set(f.x,f.y+1.0+f.scale,f.z); L.updateMatrixWorld(); L.visible=false; if(typeof LMGR!=='undefined') LMGR.virt.push(L); FIRE_LIGHTS.push({L,f}); }
{ const _p28=FEAT.post; FEAT.post=function(real){ _p28(real); const t=G.dayT, dusk=G.night?1:clamp(t>0.6?(t-0.6)/0.12:t<0.08?1:t<0.15?1-(t-0.08)/0.07:0,0,1), cx=camera.position.x, cz=camera.position.z;
  for(const F of FIRE_LIGHTS){ const d=Math.hypot(F.f.x-cx,F.f.z-cz); setGlow(F.L,d<90?(0.25+1.6*dusk)*(0.85+0.12*Math.sin(G.clock*11+F.f.x)+0.08*Math.sin(G.clock*23+F.f.z)):0); } }; }

/* ======================================================================
   27. THE NIGHT SKY AND THE EAGLE: a twinkling star field with the Milky Way, falling stars, a drawn moon,
   bats round the fires and an owl at night; a golden eagle soaring over the steppe and a falconer with a hooded berkut
   ====================================================================== */
// --- stars: coloured, of many sizes, twinkling; the Milky Way as a soft band across the dome ---
const SKY27=(function(){ STARS.visible=false; STARS.material.opacity=0;
  const n=2600, pos=new Float32Array(n*3), col=new Float32Array(n*3), sz=new Float32Array(n), ph=new Float32Array(n), band=new V(0.35,0.55,-0.75).normalize();
  for(let i=0;i<n;i++){ let d; for(let k=0;k<4;k++){ d=new V(rand(-1,1),rand(0.03,1),rand(-1,1)).normalize(); if(i%3||Math.abs(d.dot(band))<0.22) break; } // a third of the stars crowd into the band
    pos[i*3]=d.x*360; pos[i*3+1]=d.y*360; pos[i*3+2]=d.z*360; const t=Math.random(), c=t<0.15?[1,0.78,0.6]:t<0.3?[0.75,0.85,1]:[1,0.97,0.92]; col.set(c,i*3); const m=Math.random(); sz[i]=m<0.9?rand(1.0,2.0):m<0.985?rand(2.2,3.2):rand(3.4,4.6); ph[i]=rand(0,TAU); }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.BufferAttribute(pos,3)); g.setAttribute('color',new T3.BufferAttribute(col,3)); g.setAttribute('size',new T3.BufferAttribute(sz,1)); g.setAttribute('ph',new T3.BufferAttribute(ph,1));
  const sm=new T3.ShaderMaterial({transparent:true,depthWrite:false,fog:false,blending:T3.AdditiveBlending,uniforms:{uA:{value:0},uT:{value:0},uPR:{value:Math.min(2,window.devicePixelRatio||1)}},
    vertexShader:'attribute float size; attribute float ph; attribute vec3 color; varying vec3 vC; varying float vA; uniform float uT,uA,uPR; void main(){ vC=color; float tw=0.65+0.35*sin(uT*(1.5+fract(ph*3.7)*3.0)+ph*7.0); vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; float h=clamp(position.y/90.0,0.0,1.0); vA=uA*tw*(0.25+0.75*h); gl_PointSize=size*uPR; }',
    fragmentShader:'varying vec3 vC; varying float vA; void main(){ vec2 q=gl_PointCoord-0.5; float d=length(q); float a=smoothstep(0.5,0.0,d); a=a*a; gl_FragColor=vec4(vC*a*vA,1.0); }'});
  const P2=new T3.Points(g,sm); P2.frustumCulled=false; P2.renderOrder=-9; scene.add(P2);
  // the Milky Way: a sky sphere lit inside the band, with dust lanes, by a procedural shader
  const mw=new T3.Mesh(new T3.SphereGeometry(365,48,24),new T3.ShaderMaterial({side:T3.BackSide,transparent:true,depthWrite:false,fog:false,blending:T3.AdditiveBlending,uniforms:{uA:{value:0},uB:{value:band}},
    vertexShader:'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:'varying vec3 vD; uniform float uA; uniform vec3 uB; float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); } float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); float a=mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); return a; } float fbm(vec3 p){ float s=0.0,a=0.5; for(int i=0;i<5;i++){ s+=a*n3(p); p*=2.03; a*=0.5; } return s; } void main(){ float d=dot(vD,uB); float w=fbm(vD*4.0); float b=exp(-d*d/(0.03+0.03*w)); float lanes=smoothstep(0.35,0.75,fbm(vD*9.0+3.1)); float glow=b*(0.55+0.6*w)*(1.0-0.65*lanes*exp(-d*d/0.006)); float hz=clamp(vD.y*4.0,0.0,1.0); vec3 c=mix(vec3(0.55,0.6,0.85),vec3(1.0,0.92,0.8),w)*glow*0.22*uA*hz; gl_FragColor=vec4(c,1.0); }'}));
  mw.renderOrder=-10; mw.frustumCulled=false; scene.add(mw);
  // the moon drawn on a canvas: grey maria and a soft halo
  const moonT=canvasTex(256,256,(x,w,h)=>{ x.clearRect(0,0,w,h); const gr=x.createRadialGradient(128,128,40,128,128,128); gr.addColorStop(0,'rgba(200,215,255,0.35)'); gr.addColorStop(0.5,'rgba(170,190,255,0.08)'); gr.addColorStop(1,'rgba(150,170,255,0)'); x.fillStyle=gr; x.fillRect(0,0,w,h);
    x.save(); x.beginPath(); x.arc(128,128,46,0,TAU); x.clip(); x.fillStyle='#f4f1e6'; x.fillRect(0,0,w,h); x.fillStyle='rgba(120,125,140,0.38)'; for(const m of [[112,110,16],[136,104,11],[122,132,14],[146,128,9],[104,140,8],[138,150,10]]){ x.beginPath(); x.ellipse(m[0],m[1],m[2],m[2]*0.8,0.4,0,TAU); x.fill(); }
    x.fillStyle='rgba(255,255,255,0.5)'; for(let i=0;i<10;i++){ x.beginPath(); x.arc(rand(90,166),rand(90,166),rand(1,2.5),0,TAU); x.fill(); } const sh=x.createRadialGradient(118,118,30,128,128,50); sh.addColorStop(0,'rgba(0,0,0,0)'); sh.addColorStop(1,'rgba(40,40,60,0.25)'); x.fillStyle=sh; x.fillRect(0,0,w,h); x.restore(); });
  MOON.material.map=moonT; MOON.material.needsUpdate=true; MOON.scale.set(60,60,1);
  // falling stars
  const FS=[]; for(let i=0;i<2;i++){ const fg=new T3.BufferGeometry(); fg.setAttribute('position',new T3.BufferAttribute(new Float32Array(12),3)); fg.setAttribute('color',new T3.BufferAttribute(new Float32Array([0,0,0,0,0,0,1,0.95,0.85,1,0.95,0.85]),3)); fg.setIndex([0,2,1,1,2,3]);
    const m=new T3.Mesh(fg,new T3.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T3.AdditiveBlending,depthWrite:false,fog:false,side:T3.DoubleSide})); m.frustumCulled=false; m.visible=false; m.renderOrder=-8; scene.add(m); FS.push({m,t:0,life:0,a:new V(),b:new V()}); }
  return {P:P2,sm,mw,FS,next:rand(4,12)}; })();
const _s1=new V(), _s2=new V(), _s3=new V(), _s4=new V();
function skyTick(dt){ const S=SKY27, night=STARS.material.opacity/0.9||0; const n=Math.max(night,G.night?1:0)*(typeof RAIN!=='undefined'&&RAIN.k?1-RAIN.k:1);
  S.P.visible=S.mw.visible=n>0.02; S.sm.uniforms.uA.value=n; S.sm.uniforms.uT.value=G.clock; S.mw.material.uniforms.uA.value=n; S.P.position.copy(camera.position); S.mw.position.copy(camera.position);
  S.next-=dt; if(n>0.5&&S.next<=0){ S.next=rand(5,16); const f=S.FS.find(q=>q.t<=0); if(f){ const az=rand(0,TAU), el=rand(0.45,0.9), dir=rand(0,TAU); f.a.set(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)).multiplyScalar(340); f.b.set(Math.cos(dir),-rand(0.3,0.6),Math.sin(dir)).normalize().multiplyScalar(rand(60,110)); f.life=f.t=rand(0.5,0.9); f.m.visible=true; } }
  for(const f of S.FS){ if(f.t<=0) continue; f.t-=dt; if(f.t<=0){ f.m.visible=false; continue; } const u=1-f.t/f.life, head=_s1.copy(f.a).addScaledVector(f.b,u), tail=_s2.copy(f.a).addScaledVector(f.b,Math.max(0,u-0.35));
    const side=_s3.subVectors(head,tail).cross(_s4.copy(head).normalize()).normalize().multiplyScalar(0.7), p=f.m.geometry.attributes.position, c=f.m.geometry.attributes.color, br=Math.sin(u*Math.PI)*n;
    p.setXYZ(0,tail.x+side.x,tail.y+side.y,tail.z+side.z); p.setXYZ(1,tail.x-side.x,tail.y-side.y,tail.z-side.z); p.setXYZ(2,head.x+side.x,head.y+side.y,head.z+side.z); p.setXYZ(3,head.x-side.x,head.y-side.y,head.z-side.z); p.needsUpdate=true;
    for(const i of [2,3]) c.setXYZ(i,br,br*0.95,br*0.85); c.needsUpdate=true; f.m.position.copy(camera.position); } }
// --- bats flitting round the fires at dusk and night, an owl gliding over the camp ---
function batMesh(){ const g=new T3.Group(), m=new T3.MeshBasicMaterial({color:'#15100c',side:T3.DoubleSide,fog:true}); const b=new T3.Mesh(new T3.SphereGeometry(0.06,5,4),m); b.scale.set(0.8,0.7,1.4); g.add(b);
  const wing=s=>{ const sh=new T3.Shape(); sh.moveTo(0,0.05); sh.lineTo(0.22,0.07); sh.lineTo(0.3,-0.02); sh.lineTo(0.22,-0.04); sh.lineTo(0.16,-0.08); sh.lineTo(0.1,-0.04); sh.lineTo(0,-0.07); const w=new T3.Mesh(new T3.ShapeGeometry(sh).rotateX(-Math.PI/2),m); const pv=new T3.Group(); pv.scale.x=s; pv.add(w); g.add(pv); return pv; };
  return {g,L:wing(1),R:wing(-1)}; }
const BATS=[]; for(let i=0;i<10;i++){ const B=batMesh(); B.g.visible=false; scene.add(B.g); BATS.push(Object.assign(B,{a:rand(0,TAU),r:rand(5,14),h:rand(4,9),sp:rand(1.4,2.4)*(Math.random()<0.5?1:-1),wob:rand(0,6),home:null})); }
const OWL=(function(){ const g=new T3.Group(), m=mat('#6a5a46'), b=new T3.Mesh(new T3.SphereGeometry(0.2,7,5),m); b.scale.set(0.8,0.7,1.3); g.add(b); const hd=new T3.Mesh(new T3.SphereGeometry(0.14,7,5),m); hd.position.set(0,0.06,0.2); g.add(hd);
  const W=[]; for(const s of [-1,1]){ const pv=new T3.Group(); pv.position.x=s*0.12; const w=new T3.Mesh(new T3.BoxGeometry(0.6,0.03,0.3),mat('#7a6a52')); w.position.x=s*0.3; pv.add(w); g.add(pv); W.push(pv); } g.visible=false; scene.add(g); return {g,W,t:0,next:rand(30,60),a:new V(),b:new V()}; })();
function nightLife(dt,n){ const near=campFires27();
  for(const B of BATS){ if(n<0.3||!near.length){ B.g.visible=false; continue; } if(!B.home||Math.random()<0.002) B.home=near[(Math.random()*near.length)|0];
    B.a+=dt*B.sp*(1+0.4*Math.sin(G.clock*3+B.wob)); const r=B.r+Math.sin(G.clock*1.7+B.wob)*2, x=B.home.x+Math.cos(B.a)*r, z=B.home.z+Math.sin(B.a)*r, y=B.home.y+B.h+Math.sin(G.clock*2.3+B.wob)*1.5;
    B.g.visible=true; B.g.position.set(x,y,z); B.g.rotation.set(0,-B.a+(B.sp>0?0:Math.PI),0); const f=Math.sin(G.clock*22+B.wob); B.L.rotation.z=f*0.9; B.R.rotation.z=-f*0.9; }
  const O=OWL; if(O.t>0){ O.t-=dt; const u=1-O.t/9; O.g.position.lerpVectors(O.a,O.b,u); O.g.position.y+=Math.sin(u*Math.PI)*2; const f=u<0.15||u>0.8?Math.sin(G.clock*8):Math.sin(G.clock*1.5)*0.15; O.W[0].rotation.z=-f*0.6; O.W[1].rotation.z=f*0.6; if(O.t<=0) O.g.visible=false; }
  else if(n>0.6){ O.next-=dt; if(O.next<=0){ O.next=rand(45,90); const c=camera.position, az=rand(0,TAU); O.a.set(c.x+Math.cos(az)*45,0,c.z+Math.sin(az)*45); O.b.set(c.x-Math.cos(az+rand(-0.5,0.5))*45,0,c.z-Math.sin(az+rand(-0.5,0.5))*45); O.a.y=groundH(O.a.x,O.a.z)+rand(9,14); O.b.y=groundH(O.b.x,O.b.z)+rand(9,14); O.t=9; O.g.visible=true; O.g.lookAt(O.b); ambient('owl',O.a.x,O.a.z,90,1); } } }
let _fireCache=[], _fireT=0; function campFires27(){ _fireT-=1; if(_fireT>0) return _fireCache; _fireT=60; const c=camera.position; _fireCache=fires.filter(f=>!f.fear&&Math.hypot(f.x-c.x,f.z-c.z)<60).slice(0,5); return _fireCache; }
// --- the golden eagle (berkut), built from shapes: dark brown body, golden nape, hooked yellow beak, broad fingered wings ---
function makeEagle(){ const g=new T3.Group(), br=mat('#3e2a18'), dk=mat('#2a1c10'), nape=mat('#b0823e'), yel=mat('#e0b040');
  const body=new T3.Mesh(new T3.SphereGeometry(0.2,9,6),br); body.scale.set(0.8,0.7,1.7); g.add(body); const hd=new T3.Mesh(new T3.SphereGeometry(0.11,8,6),nape); hd.position.set(0,0.06,0.34); g.add(hd);
  const bk=new T3.Mesh(new T3.ConeGeometry(0.035,0.11,5),yel); bk.rotation.x=Math.PI/2+0.5; bk.position.set(0,0.03,0.45); g.add(bk);
  const tail=new T3.Mesh(new T3.BoxGeometry(0.26,0.02,0.32),dk); tail.position.set(0,0,-0.45); g.add(tail);
  const W=[]; for(const s of [-1,1]){ const sh=new T3.Group(); sh.position.set(s*0.13,0.05,0.05); const inn=new T3.Mesh(new T3.BoxGeometry(0.58,0.025,0.36),br); inn.position.x=s*0.29; sh.add(inn); const cov=new T3.Mesh(new T3.BoxGeometry(0.5,0.03,0.14),mat('#5a4028')); cov.position.set(s*0.27,0.012,0.09); sh.add(cov);
    const el=new T3.Group(); el.position.x=s*0.58; sh.add(el); const out=new T3.Mesh(new T3.BoxGeometry(0.42,0.022,0.3),dk); out.position.x=s*0.21; el.add(out);
    for(let k=0;k<5;k++){ const fp=new T3.Mesh(new T3.BoxGeometry(0.26,0.012,0.05),dk); fp.position.set(s*(0.5+k*0.012),0,0.1-k*0.055); fp.rotation.y=s*(-0.25+k*0.13); el.add(fp); }
    g.add(sh); W.push({sh,el,s}); }
  const legs=[]; for(const s of [-1,1]){ const l=new T3.Mesh(new T3.CylinderGeometry(0.025,0.02,0.16,5),yel); l.position.set(s*0.06,-0.15,-0.08); l.rotation.x=0.9; g.add(l); legs.push(l); }
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
  return {g,W,flap(f,dih){ for(const w of W){ w.sh.rotation.z=w.s*(f*0.75+dih); w.el.rotation.z=w.s*(f*0.45+dih*0.5); } }}; }
// a perched, hooded berkut for the fist: upright, wings folded, a red leather hood with a plume
function perchedEagle(){ const g=new T3.Group(), br=mat('#3e2a18'), nape=mat('#b0823e'), yel=mat('#e0b040');
  const body=new T3.Mesh(new T3.SphereGeometry(0.17,8,6),br); body.scale.set(0.85,1.5,0.85); body.position.y=0.22; g.add(body);
  for(const s of [-1,1]){ const w=new T3.Mesh(new T3.SphereGeometry(0.15,7,5),mat('#33220f')); w.scale.set(0.35,1.5,0.9); w.position.set(s*0.13,0.2,-0.03); w.rotation.x=0.2; g.add(w); }
  const tail=new T3.Mesh(new T3.BoxGeometry(0.14,0.3,0.03),mat('#2a1c10')); tail.position.set(0,-0.04,-0.1); tail.rotation.x=-0.3; g.add(tail);
  const hd=new T3.Mesh(new T3.SphereGeometry(0.1,8,6),nape); hd.position.set(0,0.5,0.03); g.add(hd);
  const hood=new T3.Mesh(new T3.SphereGeometry(0.105,8,6,0,TAU,0,Math.PI*0.62),mat('#8e2f22')); hood.position.set(0,0.51,0.03); hood.rotation.x=-0.25; g.add(hood);
  const plume=new T3.Mesh(new T3.ConeGeometry(0.02,0.12,4),mat('#e8dcc0')); plume.position.set(0,0.64,0.0); g.add(plume);
  const bk=new T3.Mesh(new T3.ConeGeometry(0.03,0.08,5),yel); bk.rotation.x=Math.PI/2+0.7; bk.position.set(0,0.46,0.12); g.add(bk);
  for(const s of [-1,1]){ const l=new T3.Mesh(new T3.CylinderGeometry(0.025,0.02,0.1,5),yel); l.position.set(s*0.05,0.02,0.02); g.add(l); }
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); g.scale.setScalar(0.85); return {g,hood}; }
SND.eagle=(v,pn)=>{ pTone('sine',2600,1900,0.32,0.03*v,0,pn); pTone('sine',5200,3800,0.32,0.008*v,0,pn); pTone('sine',2300,1500,0.55,0.03*v,0.36,pn); pTone('sine',2350,1500,0.4,0.015*v,0.75,pn); };
// the wild eagle: wide circles over the camp and the steppe by day
const WILD=makeEagle(); WILD.g.scale.setScalar(1.2); scene.add(WILD.g); const WE={a:0,R:85,h:48,flapT:0,next:6,cx:CAMP.x,cz:CAMP.z};
function wildEagle(dt,day){ WILD.g.visible=day>0.2; if(!WILD.g.visible) return; WE.R=80+Math.sin(G.clock*0.03)*30; WE.a+=dt*11/WE.R; const x=WE.cx+Math.cos(WE.a)*WE.R, z=WE.cz+Math.sin(WE.a)*WE.R, y=groundH(WE.cx,WE.cz)+WE.h+Math.sin(G.clock*0.1)*8;
  WILD.g.position.set(x,y,z); WILD.g.rotation.set(0,-WE.a,0); WILD.g.rotateZ(-0.38);
  WE.next-=dt; if(WE.next<=0){ WE.next=rand(10,22); WE.flapT=rand(1.5,3); if(Math.random()<0.5) ambient('eagle',x,z,160,1.2); }
  if(WE.flapT>0){ WE.flapT-=dt; WILD.flap(Math.sin(G.clock*7),0.05); } else WILD.flap(Math.sin(G.clock*0.8)*0.04,0.14); }
// the falconer by the horse line, with a hooded berkut on his gloved left fist; now and then he unhoods and casts it off
const FALC=(function(){ if(!TETHER.length) return null; const tp=TETHER[0].H.root.position, dx=CAMP.x-tp.x, dz=CAMP.z-tp.z, dl=Math.hypot(dx,dz)||1, x=tp.x+dx/dl*6, z=tp.z+dz/dl*6;
  const e=mkEnt('npc',x,z,Math.atan2(dx,dz),{look:{tunic:'#5a3a22',pants:'#3a2a20',skin:'#d9a27a',hat:'hood',hatC:'#8a6a3a',belt:'#e0b04a',beard:true},job:'falcon',who:'Беркутник',line:'Беркут бере і лисицю, і вовка. Цього я сам вигодував із пташеняти.',reply:'Гарний птах. Хай ловить добре.'}); campNPC.push(e);
  const glove=new T3.Mesh(new T3.CylinderGeometry(0.07,0.06,0.2,6),mat('#8a6a3a')); glove.position.y=0.03; e.h.handL.add(glove);
  const per=perchedEagle(); scene.add(per.g); const fly=makeEagle(); fly.g.visible=false; scene.add(fly.g);
  return {e,per,fly,state:'perch',t:rand(15,30),T:12,a0:0,fist:new V(),call:false}; })();
FJOBS.falcon=(e,p,dt)=>{ const F=FALC; if(!F) return null; if(F.state==='perch'){ p.aLx=-1.25; p.aLz=0.25; p.uy=0.15; }
  else if(F.state==='cast'){ p.aLx=-2.9; p.aLz=0.1; p.ux=-0.1; } else { p.aLx=-1.1; p.aLz=0.2; const fp=F.fly.g.position; e.facing=turnTo(e.facing,Math.atan2(fp.x-e.pos.x,fp.z-e.pos.z),3*dt); p.hx=-0.35; }
  return null; };
const _fv=new V();
function falconTick(dt){ const F=FALC; if(!F) return; const e=F.e, far=Math.hypot(e.pos.x-camera.position.x,e.pos.z-camera.position.z)>120, hidden=e.asleep||!e.root||!e.root.visible;
  if(hidden){ F.per.g.visible=false; F.fly.g.visible=false; F.state='perch'; return; }
  try{ e.h.handL.getWorldPosition(F.fist); }catch(err){ F.fist.set(e.pos.x,e.pos.y+1.2,e.pos.z); }
  if(F.state==='perch'){ F.per.g.visible=!far; F.per.g.position.copy(F.fist).y+=0.08; F.per.g.rotation.y=e.facing+Math.sin(G.clock*0.4)*0.4; F.per.hood.visible=true; F.fly.g.visible=false;
    F.t-=dt; if(F.t<=0&&!far&&G.state==='play'){ F.state='cast'; F.t=0.9; F.per.hood.visible=false; } return; }
  if(F.state==='cast'){ F.t-=dt; F.per.g.position.copy(F.fist).y+=0.08; if(F.t<=0){ F.state='fly'; F.t=0; F.a0=e.facing; F.per.g.visible=false; F.fly.g.visible=true; F.call=false; ambient('eagle',e.pos.x,e.pos.z,90,1); } return; }
  // flight: a rising loop round the falconer, and back down to the fist
  F.t+=dt; const u=Math.min(1,F.t/F.T), pos=(uu)=>{ const a=F.a0+uu*TAU*1.25, r=16*Math.pow(Math.sin(uu*Math.PI),0.6), hh=11*Math.sin(uu*Math.PI); return _fv.set(F.fist.x+Math.sin(a)*r,F.fist.y+0.1+hh,F.fist.z+Math.cos(a)*r).clone(); };
  const cur=pos(u), nx=pos(Math.min(1,u+0.01)); F.fly.g.position.copy(cur); if(Math.abs(nx.x-cur.x)+Math.abs(nx.y-cur.y)+Math.abs(nx.z-cur.z)>1e-4){ F.fly.g.lookAt(nx); } F.fly.g.rotateZ(u>0.1&&u<0.9?-0.4:0);
  const flapping=u<0.18||u>0.82; F.fly.flap(flapping?Math.sin(G.clock*(u>0.82?14:9)):Math.sin(G.clock*0.9)*0.05,flapping?0.05:0.16);
  if(u>0.5&&!F.call){ F.call=true; ambient('eagle',cur.x,cur.z,90,0.8); }
  if(u>=1){ F.state='perch'; F.t=rand(35,60); F.fly.g.visible=false; } }
{ const _p29=FEAT.post; FEAT.post=function(real){ _p29(real); const S=todSample(TOD.cur), night=S.night, n=Math.max(night,G.night?1:0);
  skyTick(real); nightLife(real,n); wildEagle(real,1-n); falconTick(real); }; }
CODEX.push({id:'berkut',t:'Беркут: художня вільність',s:'Примітка авторів гри',x:'Прямих свідчень, що скіфи VI ст. до н. е. полювали з ловчими птахами, немає. Полювання з беркутом у євразійському степу засвідчене значно пізніше. Беркутника додано в табір для атмосфери. А от сам беркут у степу над Дніпром і Доном жив і тоді, тож птах, що кружляє над табором, цілком реальний.'});
{ const _p30=FEAT.post; FEAT.post=function(real){ _p30(real); if(FALC&&G.state==='play'&&Math.hypot(P.pos.x-FALC.e.pos.x,P.pos.z-FALC.e.pos.z)<8) codexOpen('berkut'); }; }

/* ======================================================================
   28. A HINT TO MOUNT, AND NAMES OVER THE PEOPLE WHO MATTER when the player looks at them
   ====================================================================== */
{ const _in28=FEAT.inter; FEAT.inter=function(list){ _in28(list); try{ if(G.state==='play'&&!P.mounted&&!P.dead&&!G.duelOn&&!D.on&&canRide()&&!contestBusy()&&horseDist()<3.4)
  list.push({x:HS.pos.x,z:HS.pos.z,r:3.4,label:'Сісти на коня'+(isTouch?'':' (або R)'),go:toggleHorse}); }catch(err){} }; }
const NAMEP=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;left:0;top:0;z-index:6;pointer-events:none;transform:translate(-50%,-100%);font:600 15px/1.2 Georgia,"Times New Roman",serif;color:#f2d68a;letter-spacing:.04em;text-shadow:0 1px 2px #000,0 0 6px rgba(0,0,0,.85);white-space:nowrap;opacity:0;transition:opacity .25s;text-align:center';
  const n=document.createElement('div'), r=document.createElement('div'); r.style.cssText='font:500 11px/1.2 system-ui,sans-serif;color:#e8dcc0;opacity:.85;letter-spacing:0'; d.append(n,r); document.body.appendChild(d); return {d,n,r,e:null,t:0,list:[]}; })();
const ROLE28=e=>{ if(e===elder) return 'вождь і старійшина роду, батько Аргіса'; if(e===G.seer) return 'віщунка'; if(G.squad&&G.squad.includes(e)) return 'побратим, загін Аргіса'; if(e===G.storyteller) return 'оповідач легенд'; if(e===G.bard) return 'співець';
  if(VET.npc===e) return 'старий воїн'; if(FALC&&e===FALC.e) return 'ловчий'; for(const k in DUELS) if(DUELS[k].foe===e) return DUELS[k].title&&DUELS[k].title.includes(',')?DUELS[k].title.split(',')[1].trim():''; return ''; };
const NAME28=e=>{ if(e===elder) return 'Спаргапіс'; for(const k in DUELS) if(DUELS[k].foe===e) return DUELS[k].who||BNAME[k]||e.who; return e.who; };
function nameCands(){ const L=[elder,G.seer,G.cook,G.archer,G.mother,G.bard,G.storyteller,VET.npc,G.champ,FALC&&FALC.e].concat(G.squad||[]); for(const k in DUELS){ const f=DUELS[k].foe; if(f&&k!=='persian'&&k!=='pair') L.push(f); }
  for(const e of campNPC) if(e&&e.quest) L.push(e); return [...new Set(L.filter(e=>e&&e.pos&&e.root))]; }
const _nf=new V(), _nv=new V();
function nameTick(dt){ const N=NAMEP; N.t-=dt; if(N.t<=0){ N.t=0.5; N.list=nameCands(); }
  let best=null, bs=0; const show=G.state==='play'&&!G.cine&&!D.on&&!P.dead;
  if(show){ camera.getWorldDirection(_nf); const c=camera.position, pd=Math.hypot(camera.position.x-P.pos.x,camera.position.z-P.pos.z);
    for(const e of N.list){ if(e.dead||e.asleep||!e.root.visible||(e.hostile&&e!==G.champ)) continue; const s=e.scale||1; _nv.set(e.pos.x-c.x,e.pos.y+1.6*s-c.y,e.pos.z-c.z); const d=_nv.length(), dpl=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(dpl>24||d<0.5) continue;
      const cs=_nv.dot(_nf)/d, need=1-Math.min(0.03,0.6/(d*d)+0.004)*(1+pd/12); const facing=dpl<7&&Math.abs(angDiff(P.heading,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)))<0.45; if(cs<need&&!facing) continue; const sc=Math.max(cs,facing?0.995:0)-dpl*0.0015; if(sc>bs){ bs=sc; best=e; } } }
  if(best!==N.e){ N.e=best; if(best){ N.n.textContent=NAME28(best); N.r.textContent=ROLE28(best); } }
  if(!N.e){ N.d.style.opacity='0'; return; }
  const e=N.e, s=e.scale||1; _nv.set(e.pos.x,e.pos.y+(e.H?3.3:2.25)*s,e.pos.z); try{ _nv.project(camera); }catch(err){ N.d.style.opacity='0'; return; }
  if(_nv.z>1||Math.abs(_nv.x)>1.1||Math.abs(_nv.y)>1.1){ N.d.style.opacity='0'; return; }
  N.d.style.left=((_nv.x*0.5+0.5)*innerWidth)+'px'; N.d.style.top=((-_nv.y*0.5+0.5)*innerHeight)+'px'; N.d.style.opacity='1'; }
{ const _p31=FEAT.post; FEAT.post=function(real){ _p31(real); nameTick(real); }; }

/* ======================================================================
   29. MERGED PROPS, A SETTINGS PANEL, SAVED PROGRESS, AND A SHEATHED AKINAKES
   ====================================================================== */
// ---------- static props built by the camp builders are merged by material into a few meshes each ----------
{ let n=0; for(const g of (STATIC_G||[])) try{ n+=mergeStatic(g); }catch(err){} MERGED+=n; FEAT.MERGED_PROPS=n; }

// ---------- settings: graphics, music and sound volume, mouse sensitivity, names over heads ----------
const SETS=Object.assign({q:QUAL.mode,mus:1,sfx:1,sens:1,names:true},(()=>{ try{ return JSON.parse(localStorage.getItem('volya_settings')||'{}')||{}; }catch(err){ return {}; } })());
function applySets(){ MUSVOL=SETS.mus; SFXVOL=SETS.sfx; MSENS=SETS.sens; if(master&&!muted) master.gain.value=0.7*SFXVOL; if(SETS.q!==QUAL.mode){ QUAL.mode=SETS.q; try{ localStorage.setItem('volya_quality',QUAL.mode); }catch(err){} applyQuality(QUAL.mode==='auto'?QUAL.level:QLEVEL[QUAL.mode]); }
  try{ localStorage.setItem('volya_settings',JSON.stringify(SETS)); }catch(err){} }
applySets();
const setEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;inset:0;z-index:21;display:none;align-items:center;justify-content:center;background:rgba(10,7,4,.72);font:500 14px/1.5 system-ui,sans-serif;color:#f2e6cc';
  const row=(lab,ctl)=>'<label style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding:9px 0;border-bottom:1px solid rgba(240,200,120,.15)"><span>'+lab+'</span>'+ctl+'</label>';
  const rng=(k,min,max,st)=>'<span style="display:flex;align-items:center;gap:8px"><input data-k="'+k+'" type="range" min="'+min+'" max="'+max+'" step="'+st+'" style="width:150px;accent-color:#d9a441"><b data-v="'+k+'" style="width:42px;text-align:right;font-weight:600"></b></span>';
  d.innerHTML='<div style="width:min(440px,92vw);background:rgba(30,22,14,.97);border:1px solid rgba(240,200,120,.4);border-radius:10px;padding:18px 20px"><div style="font:700 22px Georgia,serif;color:#f6d890;margin-bottom:6px">Налаштування</div>'
    +row('Графіка','<select data-k="q" style="background:#2a1f14;color:#f2e6cc;border:1px solid rgba(240,200,120,.4);border-radius:6px;padding:4px 8px"><option value="auto">авто</option><option value="high">висока</option><option value="medium">середня</option><option value="low">низька</option></select>')
    +row('Музика',rng('mus',0,1,0.05))+row('Звуки',rng('sfx',0,1,0.05))+row('Чутливість миші',rng('sens',0.3,2,0.05))+row('Імена над персонажами','<input data-k="names" type="checkbox" style="width:18px;height:18px;accent-color:#d9a441">')
    +'<div style="display:flex;justify-content:flex-end;margin-top:14px"><button data-close class="btn" type="button">Готово</button></div></div>';
  const sync=()=>{ for(const el of d.querySelectorAll('[data-k]')){ const k=el.dataset.k; if(el.type==='checkbox') el.checked=!!SETS[k]; else el.value=SETS[k]; const v=d.querySelector('[data-v="'+k+'"]'); if(v) v.textContent=k==='sens'?(+SETS[k]).toFixed(2)+'×':Math.round(SETS[k]*100)+'%'; } };
  d.addEventListener('input',e=>{ const k=e.target.dataset&&e.target.dataset.k; if(!k) return; SETS[k]=e.target.type==='checkbox'?e.target.checked:k==='q'?e.target.value:+e.target.value; applySets(); sync(); });
  d.addEventListener('change',e=>{ const k=e.target.dataset&&e.target.dataset.k; if(k==='q'||k==='names'){ SETS[k]=e.target.type==='checkbox'?e.target.checked:e.target.value; applySets(); sync(); } });
  d.addEventListener('click',e=>{ if(e.target===d||(e.target.dataset&&e.target.dataset.close!==undefined)) d.style.display='none'; });
  d.sync=sync; document.body.appendChild(d); return d; })();
function openSettings(){ SETS.q=QUAL.mode; setEl.sync(); setEl.style.display='flex'; }
window.addEventListener('keydown',e=>{ if(e.code==='Escape'&&setEl.style.display==='flex'){ setEl.style.display='none'; e.stopPropagation(); } },true);
for(const sel of ['#pause .actions','#title .actions']){ const box=document.querySelector(sel); if(!box) continue; const b=document.createElement('button'); b.className='btn ghost'; b.type='button'; b.textContent='Налаштування'; b.addEventListener('click',openSettings); box.insertBefore(b,box.lastElementChild); }
{ const _nt=nameTick; nameTick=function(dt){ if(!SETS.names){ NAMEP.d.style.opacity='0'; NAMEP.e=null; return; } _nt(dt); }; }

// ---------- saved progress: chapter, Will, the oath, legends heard, duels won, weapon ----------
const SAVE_KEY='volya_save', SAVE_PREV=SAVE_KEY+'_prev';
/* The save format is versioned. When its shape changes: bump SAVE_VERSION and add a migration from the previous version to
   SAVE_MIGRATIONS, so players keep their progress. Never delete a migration: saves of that version would be stranded. */
const SAVE_VERSION=1;
const SAVE_MIGRATIONS={
  0:s=>Object.assign({},s,{v:1}),   // saves written before the version field existed had the v1 fields already
};
let SAVE_BLOCKED=false;              // a save from a newer version of the game: leave it alone instead of overwriting it
const CHAPTERS={camp:'Табір',march:'Похід до кургану',kurgan:'Курган предків'};
function curChapter(){ const ph=G.phase; if(['camp','talk'].includes(ph)) return 'camp'; if(ph==='mount') return 'march'; if(ph==='scout') return (J.crossed||dP(LOOK)<120)?'kurgan':'march'; return 'kurgan'; }
function writeSave(){ if(NET.on) return; if(G.state!=='play'&&G.state!=='win') return; try{ const won={}; for(const k in DUELS) if(DUELS[k].won) won[k]=DUELS[k].won;
  const s={v:SAVE_VERSION,ch:curChapter(),will:Math.round(P.will),oath:!!G.oath,leg:LEG.n,won,weapon:P.weapon,trained:!!G.trained,fistWin:!!G.fistWin,shrine:!!J.shrineDone,oats:P.oats|0,fedOnce:!!(FEED.first||(LOADED&&LOADED.fedOnce)),done:G.state==='win'||!!(LOADED&&LOADED.done),t:Date.now()};
  if(SAVE_BLOCKED) return; const prev=localStorage.getItem(SAVE_KEY); if(prev) localStorage.setItem(SAVE_PREV,prev); localStorage.setItem(SAVE_KEY,JSON.stringify(s)); }catch(err){} }
// every field checked and clamped: a hand-edited or half-written save must not break the game
function sanitizeSave(s){ const won={}; if(s.won&&typeof s.won==='object') for(const k in s.won){ const n=Math.floor(+s.won[k]); if(n>0) won[k]=Math.min(99,n); }
  return {v:SAVE_VERSION,ch:CHAPTERS[s.ch]?s.ch:'camp',will:clamp(+s.will||0,0,100),oath:!!s.oath,leg:Math.max(0,Math.floor(+s.leg||0)),won,
    weapon:typeof s.weapon==='string'?s.weapon:'akinak',trained:!!s.trained,fistWin:!!s.fistWin,shrine:!!s.shrine,oats:s.oats==null?null:clamp(Math.floor(+s.oats||0),0,4),fedOnce:!!s.fedOnce,done:!!s.done,t:+s.t||0}; }
// parse, refuse a newer version, migrate an older one step by step, then sanitize; null when there is nothing usable
function readSave(key){ try{ const raw=localStorage.getItem(key); if(!raw) return null; let s=JSON.parse(raw); if(!s||typeof s!=='object'||Array.isArray(s)) return null;
    let v=Number.isInteger(s.v)?s.v:0; if(v>SAVE_VERSION) return {newer:v};
    while(v<SAVE_VERSION){ const m=SAVE_MIGRATIONS[v]; if(!m) return null; s=m(s); if(!(s.v>v)) return null; v=s.v; }
    return sanitizeSave(s); }catch(err){ console.warn('save unreadable:',key,err); return null; } }
const LOADED=(()=>{ const main=readSave(SAVE_KEY);
  if(main&&main.newer){ SAVE_BLOCKED=true; console.warn('save from a newer version of the game (v'+main.newer+'), kept untouched'); return null; }
  return main||readSave(SAVE_PREV); })();                // the previous save, when the last one is damaged
let saveT=0; { const _p32=FEAT.post; FEAT.post=function(real){ _p32(real); saveT-=real; if(saveT<=0){ saveT=15; writeSave(); } if(G.phase!==FEAT._lastPh){ FEAT._lastPh=G.phase; if(G.state==='play') writeSave(); } }; }
window.addEventListener('beforeunload',writeSave);
function applySave(s){ P.will=clamp(s.will||P.will,0,100); if(s.oath){ G.oath=true; G.oathOpt=true; } if(s.leg) LEG.n=Math.min(LEGENDS.length,s.leg); if(s.trained) G.trained=true; if(s.fistWin) G.fistWin=true; if(s.shrine) J.shrineDone=true;
  for(const k in (s.won||{})) if(DUELS[k]) DUELS[k].won=s.won[k]; if(s.weapon&&WEAP[s.weapon]){ P.weapon=s.weapon; showWeapon(); }
  if(s.ch==='march'||s.ch==='kurgan'){ G.talk=null; G.phase='mount'; spawnSquad(); setObjective(isTouch?'Сідай на коня: кнопка коня':'Сідай на коня: клавіша R',HS.pos); }
  if(s.ch==='kurgan'){ const x=LOOK.x+8, z=LOOK.z+18; P.pos.set(x,0,z); HS.pos.set(x+1.5,0,z); mountHorse(); J.leave=J.ford=J.crossed=J.drunk=true; G.checkpoint={x,z}; G.squad.forEach((e,i)=>{ e.pos.set(x-3+i*2.5,0,z+4); });
    setObjective('Оглянь степ з кургану предків',{x:LOOK.x,z:LOOK.z}); }
  banner('Продовження',CHAPTERS[s.ch]+' · Воля '+Math.round(P.will),3); }
{ const box=document.querySelector('#title .actions'), sb=document.querySelector('#startBtn');
  if(box&&sb&&LOADED&&LOADED.ch){ const b=document.createElement('button'); b.className='btn'; b.type='button'; b.textContent='Продовжити: '+CHAPTERS[LOADED.ch]; box.insertBefore(b,sb); sb.textContent='Нова гра'; sb.classList.add('ghost');
    b.addEventListener('click',()=>{ sb.click(); setTimeout(()=>{ try{ applySave(LOADED); }catch(err){ console.error(err); } },60); }); } }
FEAT.save={writeSave,applySave,curChapter,readSave,sanitizeSave,SAVE_VERSION};

// ---------- the akinakes stays in its scabbard in camp and comes out when there are enemies about ----------
const SHE={armed:false,t:0,anim:0,dir:0,calm:0};
const _sw29=showWeapon; showWeapon=function(){ _sw29(); const hide=(!SHE.armed&&!(SHE.dir<0&&SHE.anim>0.2))||(SHE.dir>0&&SHE.anim>0.2); if(hide){ P.sword.visible=false; P.wood.visible=false; P.axe.visible=false; P.spear.visible=false; } sheathHilt(); };
function sheathHilt(){ const s=P.h.sheath; if(s&&s.userData.hilt) for(const o of s.userData.hilt) o.visible=!P.sword.visible; }
function danger29(){ if(NET.on) return true; if(D.on||G.duelOn||G.night&&!G.cine) return true; if(P.lock) return true; for(const e of ents){ if(!e||e.dead||!e.hostile||!e.pos) continue; if(Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<26) return true; } return false; }
function setArmed(on,quick){ if(SHE.armed===on&&SHE.anim<=0) return; SHE.armed=on; SHE.dir=on?1:-1; SHE.anim=quick?0:0.42;
  if(on){ if(quick||SHE.anim<=0){ showWeapon(); sheathHilt(); } noise(0.22,2600,5200,3,0.05*SFXVOL); tone('triangle',2400,2900,0.25,0.015); }
  else { noise(0.25,3000,1800,3,0.045); tone('sine',1200,700,0.12,0.02,0.32); } }
FEAT.armed=()=>SHE.armed;
{ const _p33=FEAT.post; FEAT.post=function(real){ _p33(real); if(G.state!=='play'||P.dead) return;
  const busy=P.strikeT>=0||P.block||P.charging;
  if(!SHE.armed&&(busy||danger29())) setArmed(true,busy);
  if(SHE.armed&&!busy&&!danger29()){ SHE.calm+=real; if(SHE.calm>6&&!P.mounted||SHE.calm>6&&P.speed<1) { SHE.calm=0; setArmed(false); } } else SHE.calm=0;
  if(SHE.anim>0){ const prev=SHE.anim; SHE.anim-=real; // the blade appears or vanishes when the hand reaches the hip
    if(prev>0.2&&SHE.anim<=0.2){ if(SHE.dir>0){ showWeapon(); sheathHilt(); } else { showWeapon(); sheathHilt(); } } }
  if(!SHE.armed&&SHE.anim<=0){ if(P.sword.visible||P.axe.visible||P.spear.visible||P.wood.visible) showWeapon(); } }; }
{ const _fp29=FEAT.footPose; FEAT.footPose=function(p,dt){ _fp29(p,dt); if(SHE.anim>0&&!P.mounted){ const u=1-SHE.anim/0.42, k=Math.sin(u*Math.PI); p.aRx=lerp(p.aRx,0.35,k); p.aRz=lerp(p.aRz||0,0.45,k); p.uy=(p.uy||0)-0.25*k; } }; }
showWeapon(); sheathHilt();

/* ======================================================================
   30. THE FORD'S WATER, FEET ON THE SLOPE, PERSIANS AFTER HERODOTUS, THE SCYTHIAN GIFTS, AND A WORLD TO STAY IN
   ====================================================================== */
// ---------- the river: flowing ripples, sky reflection, rings round legs and hooves ----------
if(RIVER){ if(ENV17){ RIVER.mesh.material.envMap=ENV17; RIVER.mesh.material.envMapIntensity=0.8; RIVER.mesh.material.needsUpdate=true; } }
const RING_TEX=canvasTex(64,64,(c,w,h)=>{ c.clearRect(0,0,w,h); const g=c.createRadialGradient(32,32,18,32,32,31); g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(0.55,'rgba(255,255,255,0.85)'); g.addColorStop(0.75,'rgba(255,255,255,0.25)'); g.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=g; c.fillRect(0,0,w,h); });
const RIPS=[]; for(let i=0;i<28;i++){ const m=new T3.Mesh(new T3.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T3.MeshBasicMaterial({map:RING_TEX,transparent:true,opacity:0,depthWrite:false,color:'#e8f2f0'})); m.visible=false; m.renderOrder=2; scene.add(m); RIPS.push({m,t:0,life:1,s0:1,s1:3}); }
let ripI=0; function ripple(x,z,s0,s1,life,op){ const r=RIPS[ripI++%RIPS.length]; r.m.position.set(x,WATER_Y+0.02,z); r.t=r.life=life||1.4; r.s0=s0||0.6; r.s1=s1||3; r.op=op||0.55; r.m.visible=true; }
const _wadeAcc=new Map();
function waterTick(dt){ if(RIVER){ RIVER.tex.offset.x-=dt*0.045; RIVER.tex.offset.y+=Math.sin(G.clock*0.2)*dt*0.004; }
  for(const r of RIPS){ if(r.t<=0) continue; r.t-=dt; const u=1-r.t/r.life; const s=lerp(r.s0,r.s1,Math.sqrt(u)); r.m.scale.set(s,1,s); r.m.material.opacity=r.op*(1-u); if(r.t<=0) r.m.visible=false; }
  const walkers=[{o:P,pos:P.mounted?HS.pos:P.pos,sp:P.speed,big:P.mounted}]; if(!P.mounted) walkers.push({o:HS,pos:HS.pos,sp:HS.speed||0,big:true}); for(const e of (G.squad||[])) if(e&&e.pos) walkers.push({o:e,pos:e.pos,sp:e.speed||(e.H&&e.H.speed)||3,big:true});
  for(const w of walkers){ const dep=waterDepth(w.pos.x,w.pos.z); if(dep<=0.02) continue; if(Math.hypot(w.pos.x-camera.position.x,w.pos.z-camera.position.z)>70) continue; let a=(_wadeAcc.get(w.o)||0)+dt*(0.8+Math.min(w.sp,12)*0.35); if(a>1){ a=0; ripple(w.pos.x+rand(-0.3,0.3),w.pos.z+rand(-0.3,0.3),w.big?1.2:0.6,w.big?4.2:2.4,w.big?1.6:1.2,Math.min(0.6,0.25+dep*0.4)); if(w.sp>6&&Math.random()<0.6) splash(w.pos,w.big?5:2); } _wadeAcc.set(w.o,a); }
  // still water rings where a fish rose
  if(Math.random()<dt*0.5){ const x=camera.position.x+rand(-35,35), z=riverZ(x)+rand(-7,7); if(waterDepth(x,z)>0.3) ripple(x,z,0.2,1.6,1.8,0.35); } }

// ---------- feet on the ground: knees bend so both feet meet a slope; the body sinks to the lower foot ----------
const _ipIK=FEAT.idlePose;
FEAT.idlePose=function(h,p){ if(_ipIK) _ipIK(h,p); footIK(h,p); };
function footIK(h,p){ if(!h.kneeL||h.riding||!h.root||!h.root.parent||h.root.parent!==scene||p.bx<-0.8) return; const r=h.root.position;
  if(Math.hypot(r.x-camera.position.x,r.z-camera.position.z)>32) return; const g0=groundH(r.x,r.z); if(Math.abs(r.y-g0)>0.12) return; // only on open ground, not on yurt floors or wagons
  const s=h.root.scale.x||1, f=h.root.rotation.y, rx=Math.cos(f), rz=-Math.sin(f), off=0.13*s, gl=groundH(r.x+rx*off,r.z+rz*off), gr=groundH(r.x-rx*off,r.z-rz*off);
  const lo=Math.min(gl,gr,g0), drop=g0-lo, uL=gl-lo, uR=gr-lo, L=0.43*s, walk=p.walk||0, amt=walk>0.05?0.35:1;
  const I=h._ik||(h._ik={d:0,l:0,r:0}); const kk=0.25; I.d=lerp(I.d,drop,kk); I.l=lerp(I.l,Math.min(uL,0.5*L),kk); I.r=lerp(I.r,Math.min(uR,0.5*L),kk);
  const aL=Math.acos(clamp(1-I.l/(2*L),0.3,1))*amt, aR=Math.acos(clamp(1-I.r/(2*L),0.3,1))*amt;
  p.by=(p.by||0)-I.d*amt; p.lL=(p.lL||0)-aL; p.kL=(p.kL||0)+aL*2; p.lR=(p.lR||0)-aR; p.kR=(p.kR||0)+aR*2; }

// ---------- Persians as Herodotus saw them (VII.61): scale armour, a dagger on the right thigh ----------
const SCALE_TEX=canvasTex(128,128,(c,w,h)=>{ c.fillStyle='#3a3630'; c.fillRect(0,0,w,h); const R=9; for(let y=-R,row=0;y<h+R;y+=R*0.9,row++) for(let x=(row%2)*R-R;x<w+R;x+=R*2){ const g=c.createLinearGradient(x,y,x,y+R*1.6); g.addColorStop(0,'#c9b27a'); g.addColorStop(0.6,'#8a7444'); g.addColorStop(1,'#4a3c22'); c.fillStyle=g; c.beginPath(); c.moveTo(x-R,y); c.lineTo(x+R,y); c.lineTo(x+R,y+R*0.7); c.quadraticCurveTo(x,y+R*1.9,x-R,y+R*0.7); c.closePath(); c.fill(); c.strokeStyle='rgba(30,20,10,0.6)'; c.lineWidth=1; c.stroke(); } });
SCALE_TEX.wrapS=SCALE_TEX.wrapT=T3.RepeatWrapping;
const SCALE_M=new T3.MeshStandardMaterial({map:SCALE_TEX,metalness:0.55,roughness:0.45,side:T3.DoubleSide}); if(ENV17){ SCALE_M.envMap=ENV17; SCALE_M.envMapIntensity=0.7; }
const isPersian=e=>e&&e.h&&e.look&&e.look.pants==='#d8c79a';
function persGear(e){ if(!isPersian(e)||e.h._pers) return; const h=e.h; h._pers=true;
  if(h.hipsH){ const d=new T3.Group(), sb=new T3.Mesh(new T3.BoxGeometry(0.07,0.3,0.03),mat('#5a3420')); sb.position.y=-0.14; d.add(sb); const tip=new T3.Mesh(new T3.SphereGeometry(0.04,6,4),mat('#c9a227')); tip.position.y=-0.3; d.add(tip); const hl=new T3.Mesh(new T3.CylinderGeometry(0.02,0.02,0.11,6),mat('#2a1d14')); hl.position.y=0.06; d.add(hl); const pm=new T3.Mesh(new T3.BoxGeometry(0.1,0.03,0.035),mat('#c9a227')); pm.position.y=0.12; d.add(pm);
    d.position.set(-0.3,-0.2,0.07); d.rotation.set(0.1,0,0.15); h.hipsH.add(d); }
  const armoured=['spear','rider','sentry'].includes(e.kind)||e.champ; if(!armoured) return; const T=torsoHolder(h); if(!T) return;
  const aL=findBone(h.root,'UpperArm.L'), aR=findBone(h.root,'UpperArm.R'); let sd=0.42; if(aL&&aR){ const v1=new V(), v2=new V(); aL.getWorldPosition(v1); aR.getWorldPosition(v2); sd=v1.distanceTo?v1.distanceTo(v2):Math.hypot(v1.x-v2.x,v1.y-v2.y,v1.z-v2.z); }
  const sh=new T3.Mesh(new T3.CylinderGeometry(sd*0.47,sd*0.5,sd*0.95,14,1,true),SCALE_M); sh.position.set(T.sh.x,T.sh.y-sd*0.52,T.sh.z); sh.scale.z=0.82; sh.castShadow=true; T.g.add(sh); }
for(const e of ents) try{ persGear(e); }catch(err){}
{ const _mk30=mkEnt; mkEnt=function(kind,x,z,facing,o){ const e=_mk30(kind,x,z,facing,o); try{ persGear(e); }catch(err){} return e; }; }
CODEX.push({id:'persians',t:'Перське військо',s:'Геродот, VII.61, VII.41',x:'Перси носили на голові м\'які повстяні тіари, що закривали щоки й підборіддя, барвисті сорочки з рукавами, а під ними панцирі з залізної луски, схожої на риб\'ячу. Мали плетені щити, короткі списи, великі луки з очеретяними стрілами й кинджали на правому стегні. Десять тисяч «безсмертних» тримали списи з гранатами на кінці: у тисячі найзнатніших гранати були золоті, в решти срібні.'});
{ const _p34=FEAT.post; FEAT.post=function(real){ _p34(real); if(G.state==='play'&&!CODEX_SEEN.persians){ for(const e of ents){ if(isPersian(e)&&!e.dead&&Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<22){ codexOpen('persians'); break; } } } }; }

// ---------- the gifts of Idanthyrsus (Herodotus IV.131-132): a bird, a mouse, a frog and five arrows ----------
function giftProps(){ const g=new T3.Group();
  const cloth=new T3.Mesh(new T3.PlaneGeometry(1.6,1.1).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({map:SADDLE_TEX||animalFeltTex('#8e2f22','#d9a441','#e8dcc0'),roughness:1})); cloth.position.y=0.02; g.add(cloth);
  const bird=new T3.Group(), bm=mat('#7a5a3a'); const bb=new T3.Mesh(new T3.SphereGeometry(0.09,8,6),bm); bb.scale.set(0.8,0.8,1.3); bird.add(bb); const bh=new T3.Mesh(new T3.SphereGeometry(0.06,8,6),bm); bh.position.set(0,0.07,0.1); bird.add(bh); const bk=new T3.Mesh(new T3.ConeGeometry(0.018,0.05,4),mat('#3a2a1a')); bk.rotation.x=Math.PI/2; bk.position.set(0,0.065,0.17); bird.add(bk);
  const wings=[]; for(const sg of [-1,1]){ const w=new T3.Mesh(new T3.BoxGeometry(0.16,0.012,0.12),mat('#5a3e26')); w.position.set(sg*0.08,0.03,0); bird.add(w); wings.push(w); } const tl=new T3.Mesh(new T3.BoxGeometry(0.06,0.01,0.12),mat('#4a3420')); tl.position.set(0,0.02,-0.15); tl.rotation.x=-0.3; bird.add(tl); bird.position.set(-0.5,0.1,0.1); g.add(bird);
  const mouse=new T3.Group(), mm=mat('#8a8078'); const mb=new T3.Mesh(new T3.SphereGeometry(0.06,8,6),mm); mb.scale.set(0.8,0.7,1.4); mouse.add(mb); for(const sg of [-1,1]){ const ear=new T3.Mesh(new T3.SphereGeometry(0.02,6,4),mat('#c8a090')); ear.position.set(sg*0.03,0.04,0.06); mouse.add(ear); } const mt=new T3.Mesh(new T3.CylinderGeometry(0.004,0.004,0.16,3),mat('#c8a090')); mt.rotation.x=Math.PI/2; mt.position.set(0,0,-0.15); mouse.add(mt); mouse.position.set(-0.15,0.05,0.25); mouse.rotation.y=0.6; g.add(mouse);
  const frog=new T3.Group(), fm=mat('#4a6a2a'); const fb=new T3.Mesh(new T3.SphereGeometry(0.08,8,6),fm); fb.scale.set(1,0.5,1.1); frog.add(fb); for(const sg of [-1,1]){ const ey=new T3.Mesh(new T3.SphereGeometry(0.022,6,4),mat('#c8c060')); ey.position.set(sg*0.035,0.04,0.06); frog.add(ey); const lg=new T3.Mesh(new T3.BoxGeometry(0.03,0.02,0.1),fm); lg.position.set(sg*0.08,-0.02,-0.04); lg.rotation.y=sg*0.6; frog.add(lg); } frog.position.set(0.15,0.04,0.25); g.add(frog);
  for(let i=0;i<5;i++){ const ar=new T3.Group(); const shf=new T3.Mesh(new T3.CylinderGeometry(0.008,0.008,0.7,4),mat('#a08060')); shf.rotation.z=Math.PI/2; ar.add(shf); const hd=new T3.Mesh(new T3.ConeGeometry(0.018,0.06,3),new T3.MeshStandardMaterial({color:'#b88a3a',metalness:0.7,roughness:0.35})); hd.rotation.z=-Math.PI/2; hd.position.x=0.38; ar.add(hd); const fl=new T3.Mesh(new T3.BoxGeometry(0.1,0.01,0.03),mat(['#e8dcc0','#2a1d14','#b8443a'][i%3])); fl.position.x=-0.3; ar.add(fl); ar.position.set(0.3,0.02,-0.25+i*0.06); ar.rotation.y=rand(-0.1,0.1); g.add(ar); }
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); return {g,bird,wings,frog}; }
function royalTent(x,z,face){ const g=new T3.Group(), gold=new T3.MeshStandardMaterial({color:'#e0b04a',metalness:0.85,roughness:0.28}), pole=mat('#5a3e26');
  const stripe=canvasTex(128,64,(c,w,h)=>{ for(let i=0;i<8;i++){ c.fillStyle=i%2?'#e8dcc0':'#5a2a6a'; c.fillRect(i*16,0,16,h); } c.fillStyle='#d9a441'; c.fillRect(0,h-10,w,10); for(let i=0;i<16;i++){ c.beginPath(); c.moveTo(i*8,h-10); c.lineTo(i*8+4,h); c.lineTo(i*8+8,h-10); c.fill(); } });
  for(const sx of [-3,3]) for(const sz of [-2.4,2.4]){ const p2=new T3.Mesh(new T3.CylinderGeometry(0.08,0.1,3.4,8),pole); p2.position.set(sx,1.7,sz); g.add(p2); const fn=new T3.Mesh(new T3.SphereGeometry(0.14,8,6),gold); fn.position.set(sx,3.5,sz); g.add(fn); }
  const roof=new T3.Mesh(new T3.BoxGeometry(6.6,0.1,5.4),new T3.MeshStandardMaterial({map:stripe,roughness:0.9})); roof.position.y=3.4; g.add(roof);
  for(const sz of [-2.7,2.7]){ const v=new T3.Mesh(new T3.PlaneGeometry(6.6,0.7),new T3.MeshStandardMaterial({map:stripe,roughness:0.9,side:T3.DoubleSide})); v.position.set(0,3.05,sz); g.add(v); } for(const sx of [-3.3,3.3]){ const v=new T3.Mesh(new T3.PlaneGeometry(5.4,0.7),new T3.MeshStandardMaterial({map:stripe,roughness:0.9,side:T3.DoubleSide})); v.position.set(sx,3.05,0); v.rotation.y=Math.PI/2; g.add(v); }
  const back=new T3.Mesh(new T3.PlaneGeometry(6,3),new T3.MeshStandardMaterial({color:'#4a2050',roughness:0.95,side:T3.DoubleSide})); back.position.set(0,1.6,-2.4); g.add(back);
  const rug=new T3.Mesh(new T3.PlaneGeometry(5.6,4.6).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({map:canvasTex(128,128,(c,w,h)=>{ c.fillStyle='#7a1f2a'; c.fillRect(0,0,w,h); c.strokeStyle='#d9a441'; c.lineWidth=6; c.strokeRect(8,8,w-16,h-16); c.lineWidth=2; c.strokeRect(20,20,w-40,h-40); c.fillStyle='#2a3a6a'; for(let i=0;i<4;i++) for(let j=0;j<4;j++){ c.beginPath(); c.arc(34+i*20,34+j*20,6,0,TAU); c.fill(); } }),roughness:1})); rug.position.y=0.03; g.add(rug);
  const throne=new T3.Group(); const seat=new T3.Mesh(new T3.BoxGeometry(1.1,0.5,0.8),gold); seat.position.y=0.5; throne.add(seat); const bk=new T3.Mesh(new T3.BoxGeometry(1.1,1.2,0.12),gold); bk.position.set(0,1.1,-0.36); throne.add(bk); const st=new T3.Mesh(new T3.BoxGeometry(0.8,0.15,0.5),gold); st.position.set(0,0.08,0.55); throne.add(st); throne.position.set(0,0,-1.4); g.add(throne);
  g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); g.position.set(x,groundH(x,z),z); g.rotation.y=face; scene.add(g); return g; }
const GIFTS={on:false,t:0,step:0};
function giftsScene(done){ if(GIFTS.on) return; GIFTS.on=true; G.night=false; G.phase='gifts'; G.dayT=0.15; TOD.cur=0.15; TOD.target=0.15; if(typeof susEl!=='undefined') susEl.hidden=true;
  const face=Math.PI, tx=PCAMP.x, tz=PCAMP.z-30; const tent=royalTent(tx,tz,face); GIFTS.tent=tent;
  const fx=Math.sin(face), fz=Math.cos(face); // the open front of the tent, toward the herald
  const dar=mkEnt('npc',tx-fx*0.7,tz-fz*0.7,face,{look:{tunic:'#5a1f5a',pants:'#d8c79a',skin:'#c99070',hat:'kidaris',hatC:'#e8dcc0',belt:'#e0b04a',beard:'#1d1712',torque:true},who:'Дарій'});
  const gob=mkEnt('npc',tx+fx*0.8+2.0,tz+fz*0.8,face-0.5,{look:{tunic:'#30508f',pants:'#d8c79a',skin:'#c99070',hat:'tiara',hatC:'#ece3cf',belt:'#c9a227',beard:'#2a1d14'},who:'Гобрій'});
  const guards=[-2.6,2.6].map((sx,i)=>{ const e=mkEnt('npc',tx+fx*1.6+(i?2.9:-2.9),tz+fz*1.6,face,{look:Object.assign({},PERS_LOOK,{tunic:'#7a1f2a'}),who:'Безсмертний'}); e.h.handR.add(weaponSpear(2.2,'#b9bec2','#e0b04a')); const s2=shield('#b08a4a',true); e.h.armL&&e.h.armL.add(s2); try{ persGear(e); }catch(err){} return e; });
  const sx0=tx+fx*26, sz0=tz+fz*26, hx=tx+fx*5, hz=tz+fz*5;
  const her=mkEnt('npc',sx0,sz0,face+Math.PI,{look:{tunic:'#6a3a24',pants:'#3e4b57',skin:'#d9a27a',hat:'hood',hatC:'#4a3020',belt:'#c9a227',beard:'#3a2414'},job:'herald',who:'Вісник Іданфірса'}); her.herald={x:hx,z:hz,back:{x:sx0,z:sz0},state:'in'};
  const H=makeHorse('#6b4428','#1a120c','#8e2f22'); H.root.position.set(sx0+2,groundH(sx0+2,sz0),sz0); H.root.rotation.y=face+Math.PI; scene.add(H.root);
  const gp=giftProps(); gp.g.visible=false; gp.g.position.set(tx+fx*3.6,groundH(tx+fx*3.6,tz+fz*3.6)+0.02,tz+fz*3.6); gp.g.rotation.y=face; scene.add(gp.g); GIFTS.gp=gp;
  GIFTS.cast=[dar,gob,her,...guards]; GIFTS.horse=H;
  const y=groundH(tx,tz); G.cine={t:0,dur:99,pos:new V(tx+fx*9+6,y+3.2,tz+fz*9+3),look:new V(tx+fx*3,y+1.4,tz+fz*3)};
  banner('Світанок','Табір Дарія, кілька днів по тому',3.2);
  GIFTS.wait=()=>{ GIFTS.step=1;
    G.cine.pos.set(tx+fx*6.5-3.5,y+2.2,tz+fz*6.5+2.5); G.cine.look.set(tx+fx*3.6,y+0.6,tz+fz*3.6);
    lines([['Вісник Іданфірса',LINE('settings-save.visnyk-idanfirsa.01'),3.4],['Вісник Іданфірса',LINE('settings-save.visnyk-idanfirsa.02'),5],
      ['Дарій',LINE('settings-save.darii.01'),6],
      ['Дарій',LINE('settings-save.darii.02'),3.8]],()=>{
      her.herald.state='out'; G.cine.pos.set(tx+fx*4-4,y+2.0,tz+fz*4+1.5); G.cine.look.set(tx+fx*0.8+2.0,y+1.5,tz+fz*0.8);
      lines([['Гобрій',LINE('settings-save.hobrii.01'),3],['Гобрій',LINE('settings-save.hobrii.02'),6.4],['Гобрій',LINE('settings-save.hobrii.03'),4.2]],()=>{
        G.cine.pos.set(tx+fx*14,y+9,tz+fz*14+8); G.cine.look.set(tx,y+1,tz);
        lines([['Літопис',LINE('settings-save.litopys.01'),5]],()=>{ for(const e of GIFTS.cast) try{ removeEnt(e); }catch(err){} scene.remove(GIFTS.horse.root); scene.remove(gp.g); G.cine=null; GIFTS.on=false; GIFTS.done=true; obstacles.push({x:tx,z:tz,r:3.2}); G.phase='end'; done(); }); }); }); }; }
FJOBS.herald=(e,p,dt)=>{ const Hd=e.herald;
  if(Hd.state==='lay'){ Hd.t+=dt; p.ux=0.6; p.aLx=-1.2; p.aRx=-1.2; p.by=-0.25; if(Hd.t>1.4){ Hd.state='wait'; GIFTS.gp.g.visible=true; if(GIFTS.wait){ const w=GIFTS.wait; GIFTS.wait=null; w(); } } return null; }
  if(Hd.state==='wait'){ e.facing=turnTo(e.facing,Math.atan2(PCAMP.x-e.pos.x,PCAMP.z-30-e.pos.z),3*dt); return null; }
  const tg=Hd.state==='in'?Hd:Hd.back, fx=tg.x-e.pos.x, fz=tg.z-e.pos.z, fl=Math.hypot(fx,fz);
  if(fl>0.4){ e.facing=turnTo(e.facing,Math.atan2(fx,fz),5*dt); e.phase+=dt*5; walkInto(p,e.phase,1); return {mvx:fx/fl,mvz:fz/fl,sp:Hd.state==='in'?2.6:3.0}; }
  if(Hd.state==='in'){ Hd.state='lay'; Hd.t=0; } return null; };
{ const _p35=FEAT.post; FEAT.post=function(real){ _p35(real); if(!GIFTS.gp||!GIFTS.gp.g.visible) return; const B=GIFTS.gp; const f=Math.sin(G.clock*30)*(Math.sin(G.clock*1.3)>0.7?0.9:0.1); B.wings[0].rotation.z=f; B.wings[1].rotation.z=-f; B.bird.position.y=0.1+Math.max(0,Math.sin(G.clock*2.1))*0.04; B.frog.position.y=0.04+Math.max(0,Math.sin(G.clock*1.7+1))*0.05; }; }
{ const _tt=todTargetForPhase; todTargetForPhase=function(){ if(G.phase==='gifts') return 0.15; return _tt(); }; }
CODEX.push({id:'gifts',t:'Дари скіфів',s:'Геродот, IV.131–132',x:'Коли перси вже знесилилися в степу, скіфські царі надіслали Дарію птаха, мишу, жабу і п\'ять стріл. Вісник сказав лише, що мусить віддати дари й одразу повернутися. Дарій вирішив, що скіфи віддають йому землю і воду, тобто підкоряються. Але Гобрій, один із семи змовників, що привели Дарія до влади, розтлумачив інакше: якщо перси не стануть птахами, мишами чи жабами, то не повернуться додому, уражені стрілами. Невдовзі Дарій відступив до Дунаю.'});
FEAT.beforeWin=function(){ if(GIFTS.done||G.freeRoam) return false; if(GIFTS.on) return true; try{ giftsScene(()=>{ codexOpen('gifts'); showWin(); }); return true; }catch(err){ console.error(err); GIFTS.done=true; return false; } };

// ---------- after the end: stay in the world ----------
function stayInWorld(){ G.freeRoam=true; G.phase='free'; G.night=false; G.endT=-1; G.cine=null; G.talk=null; if(typeof susEl!=='undefined') susEl.hidden=true;
  const x=CAMP.x+4, z=CAMP.z-78; P.speed=0; if(P.mounted) dismountHorse(); P.pos.set(x,0,z); HS.pos.set(x+2,0,z); P.hp=100; P.fear=0; P.dead=false; G.checkpoint={x,z};
  (G.squad||[]).forEach((e,i)=>{ e.pos.set(x-4+i*3,0,z-5); });
  showOnly(null); hud.hidden=false; $('#touch').hidden=!isTouch; G.state='play'; lockMouse(); canvas.focus();
  setObjective('Вільна гра: степ твій. Рід чекає в таборі',{x:CAMP.x,z:CAMP.z}); banner('Степ твій','Двобої, скачки, легенди й життя табору чекають',3.6); writeSave(); }
{ const box=document.querySelector('#win .actions'); if(box){ const b=document.createElement('button'); b.className='btn'; b.type='button'; b.textContent='Залишитися у світі'; b.addEventListener('click',stayInWorld); box.insertBefore(b,box.firstChild); const a=document.querySelector('#againBtn'); if(a) a.classList.add('ghost'); } }
CHAPTERS.free='Вільна гра';
{ const _cc=curChapter; curChapter=function(){ return G.phase==='free'?'free':_cc(); }; }
{ const _as=applySave; applySave=function(s){ if(s.ch==='free'){ _as(Object.assign({},s,{ch:'camp'})); GIFTS.done=true; stayInWorld(); return; } _as(s); }; }
{ const _p36=FEAT.post; FEAT.post=function(real){ _p36(real); waterTick(real); }; }
FEAT.gifts=giftsScene; FEAT.stay=stayInWorld;

/* ======================================================================
   31. CLOUD SHADOWS AND STEPPE FLOWERS, BLOWS THAT LAND FROM A SIDE, BARROWS OF THE ANCESTORS, WEAPON ARTS, FACES
   ====================================================================== */
// ---------- cloud shadows follow the daylight; flowers in the grass ----------
{ const _p37=FEAT.post; FEAT.post=function(real){ _p37(real); try{ const S=todSample(TOD.cur); CLOUD_K.value=0.34*(1-S.night)*(1-0.55*(STORM_U.value||0))*clamp(S.si/1.2,0,1); }catch(err){} }; }
const FLOWERS=(function(){ try{ return (function(){ const kinds=[['#c8281e',0.07],['#7a5ab8',0.05],['#3a64c8',0.05],['#f2e6a0',0.045]], per=[], dummy=new T3.Object3D(), list=[];
  const ok=(x,z)=>{ if(Math.hypot(x-CAMP.x,z-CAMP.z)<74||Math.abs(z-riverZ(x))<13||Math.hypot(x-PCAMP.x,z-PCAMP.z)<26||trailDist(x,z)<2.2||inArena(x,z)||scorchAt(x,z)>0.2) return false; return true; };
  let tries=0; while(list.length<70&&tries<600){ tries++; const x=rand(-220,220), z=rand(-140,470); if(!ok(x,z)) continue; const k=(Math.random()*kinds.length)|0, n=14+((Math.random()*22)|0);
    for(let i=0;i<n;i++){ const a=rand(0,TAU), r=Math.sqrt(Math.random())*rand(2,6), fx=x+Math.cos(a)*r, fz=z+Math.sin(a)*r; if(!ok(fx,fz)) continue; list.push({x:fx,z:fz,k,s:rand(0.8,1.25)}); } }
  const stemG=new T3.CylinderGeometry(0.008,0.01,0.5,3).translate(0,0.25,0), headG=new T3.IcosahedronGeometry(1,0);
  const stems=new T3.InstancedMesh(stemG,new T3.MeshStandardMaterial({color:'#5a7a30',roughness:1}),list.length), heads=new T3.InstancedMesh(headG,new T3.MeshStandardMaterial({color:'#ffffff',roughness:0.8,flatShading:true}),list.length), c=new T3.Color();
  list.forEach((f,i)=>{ const y=groundH(f.x,f.z)-0.02, h=0.5*f.s; dummy.position.set(f.x,y,f.z); dummy.rotation.set(rand(-0.2,0.2),rand(0,TAU),rand(-0.2,0.2)); dummy.scale.set(1,f.s,1); dummy.updateMatrix(); stems.setMatrixAt(i,dummy.matrix);
    const r=kinds[f.k][1]*f.s; dummy.position.set(f.x+Math.sin(dummy.rotation.z)*-h*0.2,y+h,f.z+Math.sin(dummy.rotation.x)*h*0.2); dummy.rotation.set(0,rand(0,TAU),0); dummy.scale.set(r,r*(f.k===0?0.6:1.4),r); dummy.updateMatrix(); heads.setMatrixAt(i,dummy.matrix); heads.setColorAt(i,c.set(kinds[f.k][0]).multiplyScalar(rand(0.85,1.1))); });
  stems.receiveShadow=heads.receiveShadow=true; chunkStatic(stems); chunkStatic(heads); return {n:list.length}; })(); }catch(err){ console.warn('flowers',err); return null; } })();

// ---------- every foe flinches from the side the blow came from; heavy blows put men on the ground ----------
FEAT.entPose=function(e,p){ if(e.react) reactPose(e,p); };
{ const _de31=damageEnt; damageEnt=function(e,dmg,fx,fz,src,proj){ const hp0=e.hp; _de31(e,dmg,fx,fz,src,proj); if(!e||e.champ||!e.h||!e.h.skel||e.H) return; const lost=hp0-e.hp; if(lost<=0) return;
  const heavy=!!(proj&&(proj.heavy||proj.guardBreak))||lost>=24; try{ FEAT.react(e,fx,fz,heavy?1:0.6); }catch(err){}
  if(!e.dead&&heavy&&!e.down&&lost>=14&&Math.random()<0.7){ e.down={t:0}; const a=Math.atan2(e.pos.x-fx,e.pos.z-fz); e.kb.x+=Math.sin(a)*5; e.kb.z+=Math.cos(a)*5; e.facing=a+Math.PI; if(e.ring) e.ring.visible=false; noise(0.18,120,380,1,0.12); } }; }
FEAT.entDown=function(e,dt){ const D2=e.down, h=e.h, p=basePose(), fallT=0.55, lie=1.5, up=0.75, dur=cd('Death'), lyAt=dur*0.82; D2.t+=dt;
  let at; if(D2.t<fallT) at=lyAt*(D2.t/fallT); else if(D2.t<fallT+lie) at=lyAt; else at=lyAt*(1-Math.min(1,(D2.t-fallT-lie)/up));
  if(!h.clip||h.clip.name!=='Death') clipOn(h,'Death',{hold:true,dur:99,fade:0.06}); if(h.clip) h.clip.at=at;
  if(D2.t>fallT+lie+up){ e.down=null; clipOff(h); e.t=0; e.cd=Math.max(e.cd||0,0.8); }
  if(D2.t>0.4&&D2.t<0.5&&!D2.dust){ D2.dust=true; try{ FEAT.impact(e.pos.x,e.pos.y+0.1,e.pos.z,'dust'); }catch(err){} }
  e.pos.x+=e.kb.x*dt; e.pos.z+=e.kb.z*dt; e.kb.multiplyScalar(Math.exp(-5*dt)); e.pos.y=floorAt(e.pos.x,e.pos.z);
  applyPose(h,p,dt); e.root.position.copy(e.pos); e.root.rotation.y=e.facing; setFlash(h,e.flash*0.9,false); };

// ---------- barrows of the ancestors: rest, wait for morning or evening, travel between barrows already found ----------
function stela(){ const g=new T3.Group(), st=new T3.MeshStandardMaterial({color:'#a39a88',roughness:0.95,flatShading:true});
  const body=new T3.Mesh(new T3.CylinderGeometry(0.34,0.4,1.5,6),st); body.position.y=0.75; body.scale.z=0.62; g.add(body); const hd=new T3.Mesh(new T3.SphereGeometry(0.3,8,6),st); hd.position.y=1.7; hd.scale.set(0.95,1.1,0.8); g.add(hd);
  const cap=new T3.Mesh(new T3.ConeGeometry(0.3,0.36,7),st); cap.position.y=2.0; cap.rotation.x=-0.15; g.add(cap);
  for(const sg of [-1,1]){ const arm=new T3.Mesh(new T3.BoxGeometry(0.1,0.55,0.08),st); arm.position.set(sg*0.3,1.15,0.18); arm.rotation.z=sg*-0.9; g.add(arm); }
  const rh=new T3.Mesh(new T3.ConeGeometry(0.07,0.42,6),st); rh.rotation.z=1.2; rh.position.set(0.04,0.95,0.26); g.add(rh); const belt=new T3.Mesh(new T3.BoxGeometry(0.7,0.08,0.52),st); belt.position.y=0.7; g.add(belt);
  const ak=new T3.Mesh(new T3.BoxGeometry(0.08,0.4,0.05),st); ak.position.set(-0.22,0.5,0.24); ak.rotation.z=0.3; g.add(ak); const tq=new T3.Mesh(new T3.TorusGeometry(0.2,0.04,4,10),st); tq.rotation.x=Math.PI/2; tq.position.set(0,1.45,0.02); g.add(tq);
  g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); return g; }
let KURG_SEEN={}; try{ KURG_SEEN=JSON.parse(localStorage.getItem('volya_kurgans')||'{}')||{}; }catch(err){}
const BARROWS=[];
(function placeBarrows(){ try{ // rest places on real barrows of the terrain; those near the camp already carry a stela
  const want=[[1,'Курган Трьох Стріл'],[2,'Курган Сухої балки'],[9,'Курган на шляху'],[0,'Курган над степом'],[6,'Курган Вовчої криниці'],[7,'Курган Старого Вождя']];
  for(const w of want){ const q=KURGANS[w[0]]; if(!q) continue; const x=q[0], z=q[1], top=groundH(x,z), hasStela=Math.hypot(x-CAMP.x,z-CAMP.z)<=260;
    let sx=x, sz=z; if(!hasStela){ const s=stela(); s.position.set(x,top-0.05,z); s.rotation.y=Math.atan2(CAMP.x-x,CAMP.z-z)+Math.PI; scene.add(s); obstacles.push({x,z,r:0.8}); }
    const a=Math.atan2(CAMP.x-x,CAMP.z-z)+0.6, fx=x+Math.sin(a)*4.6, fz=z+Math.cos(a)*4.6; addFire(fx,fz,0.22,{small:true});
    BARROWS.push({id:'k'+w[0],name:w[1],x:fx+Math.sin(a)*1.4,z:fz+Math.cos(a)*1.4,y:top}); } }catch(err){ console.warn('barrows',err); } })();
function kurganFlaskBonus(){ return Object.keys(KURG_SEEN).filter(k=>BARROWS.some(q=>q.id===k)).length; }
P.flaskMax=3+Math.min(3,kurganFlaskBonus()); P.flask=P.flaskMax;
const kurEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;inset:0;z-index:21;display:none;align-items:center;justify-content:center;background:rgba(10,7,4,.55);font:500 14px/1.5 system-ui,sans-serif;color:#f2e6cc';
  d.innerHTML='<div style="width:min(420px,92vw);background:rgba(30,22,14,.97);border:1px solid rgba(240,200,120,.4);border-radius:10px;padding:18px 20px"><div data-t style="font:700 22px Georgia,serif;color:#f6d890"></div><div style="font-size:12px;opacity:.7;margin-bottom:10px">Стела пращура дивиться на схід. Тут можна перепочити.</div><div data-b style="display:flex;flex-direction:column;gap:8px"></div></div>';
  d.addEventListener('click',e=>{ if(e.target===d) kurClose(); }); document.body.appendChild(d); return d; })();
function kurClose(){ kurEl.style.display='none'; if(G.state==='paused'&&kurEl._p){ kurEl._p=false; resume(); } }
function travelOK(){ return ['camp','mount','scout','free'].includes(G.phase)&&!G.night&&!D.on&&!ents.some(e=>e.hostile&&!e.dead&&!e.champ&&Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<40); }
function teleportTo(x,z){ fadeEl.style.opacity=1; setTimeout(()=>{ P.pos.set(x,0,z); P.pos.y=groundH(x,z); HS.pos.set(x+2,0,z+1); P.speed=0; if(HS.called!==undefined) HS.called=false; for(const e of (G.squad||[])) if(e.mode==='follow'||G.phase==='scout'){ e.pos.set(x+rand(-5,5),0,z+rand(3,7)); }
  G.checkpoint={x,z}; CAM.pos&&CAM.pos.set(x,groundH(x,z)+6,z-8); fadeEl.style.opacity=0; },650); }
function kurOpen(K){ kurEl.querySelector('[data-t]').textContent=K.name; const box=kurEl.querySelector('[data-b]'); box.innerHTML='';
  const btn=(t,f,ghost)=>{ const b=document.createElement('button'); b.className='btn'+(ghost?' ghost':''); b.type='button'; b.textContent=t; b.addEventListener('click',()=>{ kurClose(); f(); }); box.appendChild(b); };
  btn('Перепочити',()=>restAt({x:K.x,z:K.z}));
  btn('Чекати до ранку',()=>{ fadeEl.style.opacity=1; setTimeout(()=>{ G.dayT=0.16; TOD.cur=0.16; P.hp=100; P.flask=P.flaskMax; fadeEl.style.opacity=0; toast('Світає над степом'); },700); },true);
  btn('Чекати до вечора',()=>{ fadeEl.style.opacity=1; setTimeout(()=>{ G.dayT=0.66; TOD.cur=0.66; P.hp=100; P.flask=P.flaskMax; fadeEl.style.opacity=0; toast('Сонце хилиться до заходу'); },700); },true);
  if(travelOK()){ for(const Q of BARROWS) if(Q!==K&&KURG_SEEN[Q.id]) btn('Перенестися: '+Q.name,()=>teleportTo(Q.x+3,Q.z+3),true); btn('Перенестися: табір роду',()=>teleportTo(CAMP.x+4,CAMP.z-66),true); }
  else { const n=document.createElement('div'); n.style.cssText='font-size:12px;opacity:.6'; n.textContent='Перенестися можна лише в мирний час, удень і без ворогів поруч.'; box.appendChild(n); }
  btn('Піти',()=>{},true); if(G.state==='play'){ pause(); showOnly(null); kurEl._p=true; } kurEl.style.display='flex'; }
{ const _in31=FEAT.inter; FEAT.inter=function(list){ _in31(list); if(P.mounted||G.cine) return; for(const K of BARROWS){ if(dP(K)<2.8) list.push({x:K.x,z:K.z,r:2.8,label:'Курган предків: відпочинок',go:()=>kurOpen(K)}); } }; }
{ const _p38=FEAT.post; FEAT.post=function(real){ _p38(real); if(G.state!=='play') return; for(const K of BARROWS){ if(KURG_SEEN[K.id]||dP(K)>14) continue; KURG_SEEN[K.id]=1; try{ localStorage.setItem('volya_kurgans',JSON.stringify(KURG_SEEN)); }catch(err){}
  P.flaskMax=Math.min(6,P.flaskMax+1); P.flask=P.flaskMax; banner(K.name,'Знайдено курган предків · кумису +1 ковток',3.6); sfx.will(); codexOpen('kurgan'); } }; }

// ---------- weapon arts, paid with Spirit that grows with blows landed and parries ----------
P.spirit=0; const SP_COST=50;
const spEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;left:16px;bottom:64px;pointer-events:none;z-index:6;font:600 12px/1.35 system-ui,sans-serif;color:#efe2c4;text-shadow:0 1px 3px #000;display:flex;align-items:center;gap:8px';
  d.innerHTML='<span>Дух</span><span style="width:120px;height:7px;border:1px solid rgba(240,200,120,.6);border-radius:4px;overflow:hidden;background:rgba(0,0,0,.35)"><i style="display:block;height:100%;width:0;background:linear-gradient(90deg,#c98a2a,#f6d890);transition:width .15s"></i></span><b style="font-weight:600;opacity:.85"></b>'; document.body.appendChild(d); return d; })();
{ const _od=FEAT.onDeal; FEAT.onDeal=function(dmg){ _od(dmg); if(!P.art) P.spirit=Math.min(100,P.spirit+dmg*0.9); }; }
{ const _hp=FEAT.heroParry; FEAT.heroParry=function(){ _hp(); P.spirit=Math.min(100,P.spirit+20); }; }
const ARTS={akinak:{name:'Вихор акінака',dur:0.95},sagaris:{name:'Розкол',dur:1.05},spear:{name:'Коло списа',dur:0.8}};
function artHit(range,arc,dmg,opts,kb){ let any=false; for(const e of ents){ if(!e.hostile||e.dead) continue; const d=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(d>range+(e.radius||0.6)*0.5) continue; if(arc<3&&Math.abs(angDiff(P.heading,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)))>arc) continue;
  damageEnt(e,dmg,P.pos.x,P.pos.z,'player',opts); any=true; if(kb&&!e.champ&&e.kb){ const a=Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z); e.kb.x+=Math.sin(a)*kb; e.kb.z+=Math.cos(a)*kb; } }
  if(any){ G.hitstop=Math.max(G.hitstop||0,0.07); G.shake=Math.max(G.shake||0,0.35); sfx.hit(); } return any; }
function weaponArt(){ if(G.state!=='play'||P.dead||P.mounted||P.art||P.strikeT>=0||P.dodgeT>0||P.drinkT>0||G.cine) return; const k=curWeapKey(), A=ARTS[k];
  if(!A){ toast('Ця зброя не має прийому'); return; } if(P.spirit<SP_COST){ floatText(P.pos.x,P.pos.y+2.8,P.pos.z,'Замало Духу','info'); return; } if(P.fst<15){ floatText(P.pos.x,P.pos.y+2.8,P.pos.z,'Нема сил','info'); return; }
  try{ setArmed(true,true); }catch(err){} P.spirit-=SP_COST; P.fst=Math.max(0,P.fst-15); P.art={k,t:0,dur:A.dur,hits:0}; P.strikeCd=A.dur; P.block=false; P.charging=false;
  if(P.lock&&P.lock.pos) P.heading=Math.atan2(P.lock.pos.x-P.pos.x,P.lock.pos.z-P.pos.z); floatText(P.pos.x,P.pos.y+3,P.pos.z,A.name,'heavy'); noise(0.3,900,2600,2,0.08); }
function artTick(dt){ const A=P.art; if(!A) return; A.t+=dt; const t=A.t, f=Math.sin(P.heading), c=Math.cos(P.heading), mul=FEAT.strikeMul?FEAT.strikeMul():1;
  if(A.k==='akinak'){ const marks=[0.12,0.38,0.64]; while(A.hits<3&&t>=marks[A.hits]){ clipOn(P.h,A.hits%2?'Dagger_Attack2':'Dagger_Attack',{ts:2.4,dur:0.3}); P.pos.x+=f*0.6; P.pos.z+=c*0.6; sfx.swing(); artHit(FEAT.reach()+0.5,1.3,13*mul,{},1.5); A.hits++; } }
  else if(A.k==='sagaris'){ if(A.hits===0&&t>=0.05){ A.hits=1; clipOn(P.h,'Dagger_Attack2',{ts:0.95,dur:0.9}); P.jv=4.4; } if(t<0.6){ P.pos.x+=f*dt*3.2; P.pos.z+=c*dt*3.2; }
    if(A.hits===1&&t>=0.62){ A.hits=2; const hx=P.pos.x+f*1.3, hz=P.pos.z+c*1.3; artHit(2.9,1.25,38*mul,{heavy:true,guardBreak:true},6); try{ FEAT.impact(hx,P.pos.y+0.1,hz,'dust'); }catch(err){} for(let i=0;i<14;i++) sparks.emit(hx,groundH(hx,hz)+0.2,hz,rand(-3,3),rand(2,5),rand(-3,3),rand(0.4,0.8),0.75,0.6,0.4,12); G.shake=Math.max(G.shake||0,0.6); noise(0.3,80,300,1,0.25); } }
  else if(A.k==='spear'){ if(A.hits===0){ A.hits=1; clipOn(P.h,'Dagger_Attack2',{ts:1.2,dur:0.75}); sfx.swing(); } P.heading+=dt*TAU/0.6*(t<0.6?1:0); if(A.hits===1&&t>=0.35){ A.hits=2; artHit(3.5,9,21*mul,{heavy:true},6); } }
  if(t>=A.dur){ P.art=null; P.strikeCd=0.1; } }
{ const _fm31=FEAT.footMove; FEAT.footMove=function(target,dt,run){ const t=_fm31(target,dt,run); return P.art?0:t; }; }
window.addEventListener('keydown',e=>{ if(e.code==='KeyT'&&!e.repeat) weaponArt(); if(e.code==='Escape'&&kurEl.style.display==='flex'){ e.stopImmediatePropagation(); kurClose(); } },true);
{ const _p39=FEAT.post; FEAT.post=function(real){ _p39(real); artTick(real); const on=G.state==='play'&&!hud.hidden&&!P.mounted; spEl.style.display=on?'flex':'none'; if(on){ spEl.children[1].firstChild.style.width=P.spirit+'%'; const A=ARTS[curWeapKey()]; spEl.children[2].textContent=A?(P.spirit>=SP_COST?'T: '+A.name:A.name):''; spEl.style.opacity=P.spirit>=SP_COST?'1':'0.75'; } }; }

// ---------- faces: brows, a nose, eyelids that blink, moustache and long hair for the men ----------
const FACE={tpl:null,list:[]}, LIDM={};
function faceTemplate(h){ try{ h.root.updateMatrixWorld(true); let white=null; h.root.traverse(o=>{ if(!white&&o.isSkinnedMesh&&o.material&&o.material.name==='White') white=o; }); if(!white||!white.boneTransform) return null; white.skeleton.update();
  const pos=white.geometry.attributes.position, v=new V(), Ls=[], Rs=[]; for(let i=0;i<pos.count;i++){ v.fromBufferAttribute(pos,i); white.boneTransform(i,v); white.localToWorld(v); h.headH.worldToLocal(v); (v.x>0?Ls:Rs).push(v.clone()); }
  if(Ls.length<4||Rs.length<4) return null; const cen=a=>{ const c=new V(); a.forEach(p=>c.add(p)); c.multiplyScalar(1/a.length); let r=0, zm=-9; a.forEach(p=>{ r=Math.max(r,Math.hypot(p.x-c.x,p.y-c.y)); zm=Math.max(zm,p.z); }); return {c,r,zm}; };
  const L=cen(Ls), R=cen(Rs); if(!(Math.abs(L.c.x)<0.4&&L.r>0.02&&L.r<0.25&&L.zm>-0.1)) return null; return {L,R}; }catch(err){ return null; } }
function mergedMesh(parts,m){ const P2=[], N2=[]; for(const q of parts){ let g=q.geo.clone(); q.o.updateMatrix(); g.applyMatrix4(q.o.matrix); if(g.index) g=g.toNonIndexed(); g.computeVertexNormals(); P2.push(...g.attributes.position.array); N2.push(...g.attributes.normal.array); }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(P2,3)); g.setAttribute('normal',new T3.Float32BufferAttribute(N2,3)); g.computeBoundingSphere(); const mesh=new T3.Mesh(g,m); mesh.castShadow=false; return mesh; }
function addFace(h,look){ if(!h||!h.skel||!h.headH||h._face||!FACE.tpl||!look) return; h._face=true; const fg=new T3.Group(); fg.add(fg); const T=FACE.tpl, r=(T.L.r+T.R.r)/2, ey=(T.L.c.y+T.R.c.y)/2, ez=Math.max(T.L.zm,T.R.zm), ex=Math.abs(T.L.c.x-T.R.c.x)/2;
  const skin=mat(look.skin||'#d9a27a'), hairC=new T3.Color(look.beard||look.hair||'#3a2414'), brow=mat('#'+hairC.clone().multiplyScalar(look.beard&&new T3.Color(look.beard).getHSL({}).l>0.6?0.95:0.7).getHexString());
  const man=!!look.beard, hairParts=[], skinParts=[], put=(arr,geo,x,y,z,rx,ry,rz,sx,sy,sz)=>{ const o=new T3.Object3D(); o.position.set(x,y,z); o.rotation.set(rx||0,ry||0,rz||0); o.scale.set(sx||1,sy||1,sz||1); arr.push({geo,o}); };
  const box=new T3.BoxGeometry(1,1,1);
  for(const sg of [-1,1]){ const cx=sg*ex; put(hairParts,box,cx,ey+r*1.35,ez-r*0.15,0.15,0,sg*(man?-0.18:0.1),r*2.1,r*(man?0.42:0.28),r*0.45); }
  put(skinParts,new T3.ConeGeometry(1,1,4),0,ey-r*1.25,ez-r*0.05,Math.PI/2,Math.PI/4,0,r*0.42,r*1.0,r*0.55);
  if(man){ for(const sg of [-1,1]) put(hairParts,box,sg*r*0.55,ey-r*1.95,ez-r*0.2,0,0,sg*0.55,r*1.25,r*0.32,r*0.4);
    if(look.hat==='hood') for(const sg of [-1,1]) put(hairParts,box,sg*ex*1.55,ey-r*1.6,-ex*0.6,0.15,0,0,r*0.75,r*4.2,r*0.6); }
  else put(skinParts,box,0,ey-r*2.15,ez-r*0.25,0,0,0,r*1.3,r*0.22,r*0.3);
  const hm=mergedMesh(hairParts,brow); fg.add(hm); const sm2=mergedMesh(skinParts,man?skin:mat('#'+new T3.Color(look.skin||'#d9a27a').multiplyScalar(0.92).getHexString())); fg.add(sm2);
  if(!man){ const lip=new T3.Mesh(box,mat('#9a4a40')); lip.position.set(0,ey-r*2.15,ez-r*0.18); lip.scale.set(r*1.0,r*0.16,r*0.2); fg.add(lip); }
  const lidG=new T3.BoxGeometry(1,1,1).translate(0,-0.5,0), lids=[]; for(const sg of [-1,1]){ const o=new T3.Object3D(); o.position.set(sg*ex,0,0); o.scale.set(r*2.3,1,r*0.7); lids.push({geo:lidG,o}); }
  // smooth-shaded and hidden between blinks: a flat-shaded sliver this thin gives NaN normals on the GPU and the bloom spreads them over the whole screen
  const lidM=LIDM[look.skin||'#d9a27a']||(LIDM[look.skin||'#d9a27a']=new T3.MeshStandardMaterial({color:look.skin||'#d9a27a',roughness:0.85})); const lid=mergedMesh(lids,lidM); lid.position.set(0,ey+r*1.08,ez-r*0.25); lid.scale.set(1,1,1); lid.visible=false; lid.userData.full=r*2.2; fg.add(lid);
  FACE.list.push({h,lid,fg,t:0,next:rand(1,5)}); }
let faceLodT=0;
function faceTick(dt){ const cx=camera.position.x, cz=camera.position.z; faceLodT-=dt; const lod=faceLodT<=0; if(lod) faceLodT=0.3;
  for(const F of FACE.list){ const r=F.h.root; if(!r) continue; if(lod){ const m=r.matrixWorld.elements, near=r.visible&&Math.hypot(m[12]-cx,m[14]-cz)<24; F.fg.visible=near; } if(!F.fg.visible) continue;
  F.next-=dt; if(F.next<=0){ F.t=0.14; F.next=rand(2.5,6)*(Math.random()<0.15?0.15:1); }
  if(F.t>0){ F.t-=dt; const k=Math.max(0.15,Math.sin((1-Math.max(0,F.t)/0.14)*Math.PI)); F.lid.visible=F.t>0; F.lid.scale.y=k*F.lid.userData.full; } else if(F.lid.visible) F.lid.visible=false; } }
{ const f=P.h.hero?ents.find(e=>e.h&&e.h.skel&&e.look&&!e.scale):null; FACE.tpl=faceTemplate(f?f.h:P.h); }
if(FACE.tpl){ try{ addFace(P.h,{skin:'#d9a27a',beard:'#4a2c18',hat:'hood'}); }catch(err){ console.warn('face',err); } for(const e of ents) if(e.h&&e.look) try{ addFace(e.h,e.look); }catch(err){ console.warn('face',err); }
  const _mk31=mkEnt; mkEnt=function(kind,x,z,facing,o){ const e=_mk31(kind,x,z,facing,o); try{ if(e.h&&e.look) addFace(e.h,e.look); }catch(err){} return e; };
  { const _p40=FEAT.post; FEAT.post=function(real){ _p40(real); faceTick(real); }; } }
FEAT.FACE=FACE; FEAT.BARROWS=BARROWS; FEAT.art=weaponArt; FEAT.addFace=addFace; FEAT.faceTick=faceTick;

P.pos.set(CAMP.x+3,groundH(CAMP.x+3,CAMP.z+16),CAMP.z+16); P.heading=Math.PI*0.95;
P.mounted=false; HS.pos.set(CAMP.x+9,groundH(CAMP.x+9,CAMP.z+18),CAMP.z+18); HS.heading=-0.6;
if(P.h.root.parent) P.h.root.parent.remove(P.h.root); P.h.legL.rotation.z=0; P.h.legR.rotation.z=0; P.h.root.position.set(0,0,0); P.h.riding=false; scene.add(P.h.root);
P.H.root.position.copy(HS.pos); P.H.root.rotation.y=HS.heading;
/* photo mode: #camp #rider #pcamp #persians #steppe #ravine open a fixed shot instead of the title (for screenshots and trailers) */
const SHOT=(location.hash||'').slice(1);
const gh=(x,z)=>groundH(x,z);
const SHOTS={
  argis:()=>[P.pos.x+1.6,P.pos.y+1.5,P.pos.z+1.9,P.pos.x,P.pos.y+0.9,P.pos.z],
  play:()=>[P.pos.x,P.pos.y+10,P.pos.z+16,P.pos.x,P.pos.y+1.5,P.pos.z-3],
  camp:()=>[CAMP.x+20,gh(CAMP.x,CAMP.z)+7,CAMP.z+24,CAMP.x,1.5,CAMP.z],
  campwide:()=>[CAMP.x+95,gh(CAMP.x,CAMP.z)+46,CAMP.z-104,CAMP.x,0,CAMP.z],
  plaza:()=>[CAMP.x+14,gh(CAMP.x,CAMP.z)+6,CAMP.z-16,CAMP.x-2,1,CAMP.z+4],
  wagons:()=>[CAMP.x+26,gh(CAMP.x,CAMP.z)+3,CAMP.z-58,CAMP.x+4,2,CAMP.z-36],
  ford:()=>[FORD.x+22,gh(FORD.x,FORD.z)+6,FORD.z-26,FORD.x,0,FORD.z],
  shrine:()=>[SHRINE.x+12,gh(SHRINE.x,SHRINE.z)+4,SHRINE.z-14,SHRINE.x,gh(SHRINE.x,SHRINE.z)+2,SHRINE.z],
  refugees:()=>[REFUGE.x+14,gh(REFUGE.x,REFUGE.z)+4,REFUGE.z-12,REFUGE.x,1,REFUGE.z],
  tarpans:()=>[tarp.c.x+18,gh(tarp.c.x,tarp.c.z)+5,tarp.c.z-16,tarp.c.x,1,tarp.c.z],
  saigas:()=>[SAIGA.x-16,gh(SAIGA.x,SAIGA.z)+4,SAIGA.z-14,SAIGA.x,1,SAIGA.z],
  sheep:()=>[CAMP.x-10,gh(CAMP.x-10,CAMP.z+52)+3,CAMP.z+52,CAMP.x-20,0.6,CAMP.z+62],
  range:()=>[CAMP.x+38,gh(CAMP.x+38,CAMP.z+80)+5,CAMP.z+80,CAMP.x+74,1.2,CAMP.z+88],
  pines:()=>[-104,gh(-104,250)+3,250,-125,4,268],
  riders:()=>[PCAMP.x-13,gh(PCAMP.x-13,PCAMP.z+4)+2.4,PCAMP.z+4.5,PCAMP.x-13,1.6,PCAMP.z-2],
  yurt:()=>{ const Y=G.elderYurt, w=yWorld(Y,6,20); return [w.x,Y.base+4.5,w.z,Y.x,Y.base+2.5,Y.z]; },
  inyurt:()=>{ const Y=G.elderYurt, w=yWorld(Y,1.8,3.6), e=yWorld(Y,0,-2.7); return [w.x,Y.top+2.4,w.z,e.x,Y.top+0.9,e.z]; },
  race:()=>[CAMP.x+14,gh(CAMP.x,CAMP.z-70)+7,CAMP.z-66,CAMP.x-14,0,CAMP.z-100],
  smith:()=>[CAMP.x+12,gh(CAMP.x,CAMP.z)+2.4,CAMP.z+2,CAMP.x+8,1.2,CAMP.z+6.5],
  nightpl:()=>[PL.x+16,gh(PL.x,PL.z)+5,PL.z+18,PL.x,1,PL.z],
  pen:()=>[G.pen.x+16,gh(G.pen.x,G.pen.z)+6,G.pen.z-14,G.pen.x,1,G.pen.z],
  rider:()=>[P.pos.x+3.2,P.pos.y+2.3,P.pos.z-3.4,P.pos.x,P.pos.y+1.6,P.pos.z],
  pcamp:()=>[PCAMP.x+12,gh(PCAMP.x,PCAMP.z)+15,PCAMP.z+42,PCAMP.x,1,PCAMP.z],
  persians:()=>[PCAMP.x+5,gh(PCAMP.x,PCAMP.z+26)+3.2,PCAMP.z+26,PCAMP.x-2,1.4,PCAMP.z+14],
  steppe:()=>[LOOK.x+2,gh(LOOK.x,LOOK.z)+6,LOOK.z+8,PCAMP.x,0,PCAMP.z],
  ravine:()=>[RAVINE.x+26,gh(RAVINE.x+26,RAVINE.z+18)+9,RAVINE.z+18,RAVINE.x,-2,RAVINE.z]
};
/* ======================================================================
   32. ONLINE ARENA: fight the people who have the game open right now.
   Everything travels through the page's room presence (no event topics), so any
   signed-in viewer of the artifact can play. Each player owns his own state:
   the attacker decides what his blow touched, the defender decides whether he
   blocked, parried or dodged it, and publishes the result for everyone.
   ====================================================================== */
/* ======================================================================
   33. A WIDER ARSENAL: weapon combos with finishers, attacks out of a roll, a step back or to the side,
   a full-charge crushing blow, a quick cut from behind the shield, a shield bash or shove in the arena.
   Built on the few clips the rig has, shaped by procedural body motion.
   ====================================================================== */
Object.assign(SDIR,{
  u:{aRx:-0.8,ux:-0.22,uy:-0.25,by:0.05},          // rising cut
  k:{by:-0.32,ux:0.4,aRx:0.6,uy:0.55,lL:-0.5},     // low sweep at the legs
  b:{ux:-0.25,aRx:0.5,uy:0.45,bz:-0.1},            // slash while hopping back
  B:{aLx:-0.9,uy:-0.55,ux:0.3,bz:0.25}});          // shield bash or shove (seen on other players)
const MOVES={
  a1:{dir:'r',clip:'Dagger_Attack',dmg:1,dur:1},
  a2:{dir:'l',clip:'Dagger_Attack2',dmg:1,dur:1},
  a3:{dir:'u',clip:'Dagger_Attack',dmg:1.1,dur:1.05,name:'Знизу вгору'},
  a4:{dir:'t',clip:'Dagger_Attack',dmg:1.55,dur:1.25,reach:1.2,arc:0.8,lunge:6,lk:0.45,stag:1,fin:1,name:'Подвійний випад'},
  s1:{dir:'o',clip:'Dagger_Attack2',dmg:1,dur:1},
  s2:{dir:'r',clip:'Dagger_Attack2',dmg:0.95,dur:1,arc:1.8,name:'Широкий замах'},
  s3:{dir:'r',clip:'Dagger_Attack2',dmg:1.45,dur:1.3,arc:9,spin:1,stag:1,fin:1,name:'Оберт сокири'},
  p1:{dir:'t',clip:'Dagger_Attack',dmg:1,dur:1},
  p2:{dir:'t',clip:'Dagger_Attack',dmg:1,dur:0.9,reach:1.1},
  p3:{dir:'k',clip:'Dagger_Attack2',dmg:0.8,dur:1.05,arc:1.6,low:1,stag:1,name:'Підсічка'},
  p4:{dir:'t',clip:'Dagger_Attack',dmg:1.6,dur:1.2,reach:1.3,arc:0.6,lunge:8,lk:0.4,gb:1,fin:1,name:'Пробій'},
  back:{dir:'b',clip:'Dagger_Attack2',dmg:0.8,dur:0.95,hop:-11,lk:0.4,ifr:0.22,st:6,name:'Відскок з ударом'},
  sideL:{dir:'l',clip:'Dagger_Attack',dmg:1.05,dur:0.95,side:-10,lk:0.4,st:6,name:'Обхід зліва'},
  sideR:{dir:'r',clip:'Dagger_Attack',dmg:1.05,dur:0.95,side:10,lk:0.4,st:6,name:'Обхід справа'},
  roll:{dir:'k',clip:'Dagger_Attack2',dmg:0.95,dur:0.85,low:1,arc:1.5,lunge:4,lk:0.3,name:'Удар з перекату'},
  crush:{dir:'H',clip:'Dagger_Attack2',dmg:1.35,dur:1.15,gb:1,stag:1,st:8,fin:1,name:'Нищівний удар'},
  poke:{dir:'t',clip:'Dagger_Attack',dmg:0.55,dur:0.7,reach:0.9,name:'Удар з-за щита'},
  bash:{dir:'B',dur:0.62,hk:0.45},
  art_akinak:{dir:'r',dur:0.95,pulses:3}, art_sagaris:{dir:'J',dur:1.05,hk:0.6}, art_spear:{dir:'r',dur:0.8,spin:1,hk:0.45},
  // ---- the onslaught stance: fast, costly, part of every blocked blow still gets through the shield
  ao1:{dir:'t',clip:'Dagger_Attack',dmg:0.85,dur:0.75,reach:1.05,lunge:2.5,lk:0.35},
  ao2:{dir:'t',clip:'Dagger_Attack',dmg:0.85,dur:0.75,reach:1.05,lunge:2.5,lk:0.35},
  ao3:{dir:'r',clip:'Dagger_Attack2',dmg:0.95,dur:0.85},
  ao4:{dir:'r',clip:'Dagger_Attack2',dmg:1.4,dur:1.15,arc:9,spin:1,stag:1,fin:1,name:'Розворот'},
  so1:{dir:'o',clip:'Dagger_Attack2',dmg:1.1,dur:0.95},
  so2:{dir:'o',clip:'Dagger_Attack2',dmg:1.1,dur:0.95,lunge:3.5,lk:0.4},
  so3:{dir:'J',clip:'Dagger_Attack2',dmg:1.6,dur:1.3,lunge:7,lk:0.45,leap:5,gb:1,stag:1,fin:1,name:'Розкол'},
  po1:{dir:'t',clip:'Dagger_Attack',dmg:0.8,dur:0.7},
  po2:{dir:'t',clip:'Dagger_Attack',dmg:0.8,dur:0.7},
  po3:{dir:'t',clip:'Dagger_Attack',dmg:0.85,dur:0.7},
  po4:{dir:'t',clip:'Dagger_Attack',dmg:1.5,dur:1.15,reach:1.4,arc:0.55,lunge:10,lk:0.45,fin:1,name:'Кидок уперед'},
  // ---- the guarded stance: weaker blows struck from behind the raised shield, which catches a blow from the front early in the swing
  ad1:{dir:'l',clip:'Dagger_Attack',dmg:0.85,dur:0.9,reach:0.95,gd:1},
  ad2:{dir:'r',clip:'Dagger_Attack',dmg:0.9,dur:0.9,reach:0.95,gd:1},
  ad3:{dir:'k',clip:'Dagger_Attack2',dmg:1.1,dur:1.1,low:1,arc:1.5,stag:1,fin:1,name:'Підріз'},
  sd1:{dir:'t',clip:'Dagger_Attack',dmg:0.6,dur:0.7,reach:0.8,stag:1,gd:1,name:'Удар руків\'ям'},
  sd2:{dir:'r',clip:'Dagger_Attack2',dmg:0.8,dur:1,gb:1,gd:1,name:'Гак: зриває щит'},
  sd3:{dir:'B',clip:'Dagger_Attack2',dmg:0.9,dur:1,stag:1,fin:1,name:'Відштовх'},
  pd1:{dir:'t',clip:'Dagger_Attack',dmg:0.8,dur:0.95,reach:1.3,arc:0.5,gd:1},
  pd2:{dir:'t',clip:'Dagger_Attack',dmg:0.8,dur:0.95,reach:1.3,arc:0.5,gd:1},
  pd3:{dir:'k',clip:'Dagger_Attack2',dmg:0.9,dur:1.05,arc:1.6,low:1,stag:1,fin:1,name:'Підсічка'},
  // ---- full-charge blows by stance
  leap:{dir:'J',clip:'Dagger_Attack2',dmg:1.25,dur:1.2,lunge:8,lk:0.45,leap:5.5,gb:1,stag:1,st:8,fin:1,name:'Удар у стрибку'},
  shove:{dir:'B',clip:'Dagger_Attack2',dmg:0.6,dur:1,gb:1,stag:1,st:6,gd:1,fin:1,name:'Щитом уперед'}};
for(const k in MOVES) MOVES[k].id=k;
const CHAINS={akinak:['a1','a2','a3','a4'],wood:['a1','a2','a3','a4'],sagaris:['s1','s2','s3'],spear:['p1','p2','p3','p4']};
// a chain for every stance: 0 balance, 1 onslaught, 2 guard
const SCHAINS={akinak:[CHAINS.akinak,['ao1','ao2','ao3','ao4'],['ad1','ad2','ad3']],wood:[CHAINS.wood,['ao1','ao2','ao3','ao4'],['ad1','ad2','ad3']],
  sagaris:[CHAINS.sagaris,['so1','so2','so3'],['sd1','sd2','sd3']],spear:[CHAINS.spear,['po1','po2','po3','po4'],['pd1','pd2','pd3']]};
const chainFor=w=>{ const S=SCHAINS[w]; return S?S[P.stance|0]||S[0]:CHAINS[w]; };
const HEAVY_FULL=[null,'leap','shove'];
const nearFoe=r=>ents.some(e=>e.hostile&&!e.dead&&Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<r);
function aimAssist(){ if(P.lock&&!P.lock.dead&&P.lock.pos){ P.heading=Math.atan2(P.lock.pos.x-P.pos.x,P.lock.pos.z-P.pos.z); return; } if(fpMode()) return;
  let best=null,bs=1e9; for(const e of ents){ if(!e.hostile||e.dead) continue; const d=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(d>5.5) continue; const a=Math.abs(angDiff(P.heading,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z))); if(a>1.3) continue; const s=d+a*3; if(s<bs){ bs=s; best=e; } }
  if(best) P.heading=Math.atan2(best.pos.x-P.pos.x,best.pos.z-P.pos.z); }
function startMove(M,heavy){ const W=curWeap(); P.move=M; aimAssist();
  P.strikeDur=(heavy?W.hdur:W.dur)*STANCE[P.stance].spd*(M.dur||1); P.strikeCd=P.strikeDur*0.95; P.lockHeading=P.heading;
  P.chainMul=M.dmg||1; P.sDir=M.dir;
  if(M.clip&&P.h.skel){ clipOn(P.h,M.clip,{ts:cd(M.clip)/P.strikeDur,dur:P.strikeDur}); if(P.h.clip){ P.h.clip.hs=true; P.h.clip.at=0; } P.hitK=HITF[M.clip]||0.4; }
  if(M.hk) P.hitK=M.hk;
  if(M.ifr) P.iframes=Math.max(P.iframes,M.ifr);
  if(M.leap&&!P.air){ P.jv=M.leap; P.air=true; }
  if(M.name) floatText(P.pos.x,P.pos.y+3.1,P.pos.z,M.name,M.fin?'heavy':'info');
  if(M.fin) shout(130,'a',0.22,0.08); }
// which move a release of the attack button becomes
{ const _au=FEAT.atkUp; FEAT.atkUp=function(){
    if(P.charging&&!P.mounted&&!P.block&&(P.chargeT||0)<0.45&&(P.strikeT>=0||P.strikeCd>0)&&CHAINS[curWeapKey()]){ P.charging=false;
      // a press while the blow is still travelling used to break the series, so players who simply clicked never saw one:
      // now it is queued and the next blow follows; pressing after the blow has landed is the skill, rewarded below
      P.onBeat=!!(P.strikeT>=0&&P.struck); P.atkBuf=G.clock; return; }
    const wasCh=P.charging, cT=P.chargeT||0, since=G.clock-Math.max(P.dodgeAt||-9,P.qsAt||-9), inAir=P.air, rolling=P.dodgeT>0||P.qsT>0;
    let saved=null; if(wasCh&&rolling&&!P.mounted){ saved=[P.dodgeT,P.qsT]; P.dodgeT=0; P.qsT=0; }
    _au();
    if(!(wasCh&&P.strikeT===0&&!P.mounted)){ if(saved&&P.strikeT!==0){ P.dodgeT=saved[0]; P.qsT=saved[1]; } return; }
    if(P.runAtk||P.jumpAtk||inAir) return;
    const w=curWeapKey(); if(!CHAINS[w]) return;
    const heavy=cT>=0.45, back=keys.KeyS&&!keys.KeyW, sd=(keys.KeyD?1:0)-(keys.KeyA?1:0); let M=null;
    if(heavy){ P.cmb=0; if(cT>=1.05) M=MOVES[HEAVY_FULL[P.stance|0]||'crush']||MOVES.crush; }
    else if(since<0.55) M=MOVES.roll;
    else if(back&&nearFoe(7)) M=MOVES.back;
    else if(sd&&!keys.KeyW&&!keys.KeyS&&nearFoe(7)) M=sd>0?MOVES.sideR:MOVES.sideL;
    else { if(G.clock-(P.lastStrikeEnd||-9)>0.6||P.rhythmBroken){ P.cmb=0; P.rhythmBroken=false; } const ch=chainFor(w);
      // changing stance in the middle of a series carries it on in the new stance, and the switch itself is a skill
      if(P.cmb>0&&P.cmbSt!==undefined&&P.cmbSt!==(P.stance|0)) P.stSwitch=true;
      M=MOVES[ch[(P.cmb||0)%ch.length]]; P.cmb=(P.cmb||0)+1; P.cmbSt=P.stance|0; P.cmbLen=ch.length; }
    if(M&&M.st&&!dSpend(M.st)) M=heavy?null:MOVES[chainFor(w)[0]];
    if(M){ startMove(M,heavy);
      // the series made visible: its step over the hero, and a beat bonus for a press after the previous blow landed
      if(!heavy&&P.cmb>1&&M===MOVES[chainFor(w)[(P.cmb-1)%chainFor(w).length]]){ const n=((P.cmb-1)%P.cmbLen)+1;
        if(P.onBeat){ P.chainMul*=1.15; netSpirit(2); } if(!M.name) floatText(P.pos.x,P.pos.y+3.3,P.pos.z,(P.onBeat?'В ритм · ':'')+'Серія '+n+'/'+P.cmbLen,P.onBeat?'heavy':'info'); }
      P.onBeat=false;
      if(P.stSwitch){ P.stSwitch=false; P.chainMul*=1.15; floatText(P.pos.x,P.pos.y+3.5,P.pos.z,'Зміна стійки!','info'); netSpirit(4); } } }; }
// a quick cut from behind the raised shield; the guard comes back up while the button is still held
{ const _bd=FEAT.blockDown, _bu=FEAT.blockUp;
  FEAT.blockDown=function(){ P.blockHeld=true;
    if(P.charging&&(P.chargeT||0)>0.15&&!P.mounted&&(NET.on||D.on)){ P.charging=false; P.chargeT=0; if(dSpend(8)){ floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'Фінт','info'); noise(0.08,1200,600,1,0.05); } }
    _bd(); };
  FEAT.blockUp=function(){ P.blockHeld=false; P.reblock=false; _bu(); }; }
{ const _ad=FEAT.atkDown; FEAT.atkDown=function(){
    if(P.block&&(NET.on||D.on)&&!P.mounted&&!P.dead&&G.state==='play'&&CHAINS[curWeapKey()]&&P.strikeT<0&&P.strikeCd<=0){
      if(!dSpend(curWeap().st*0.7)) return; P.block=false; P.reblock=true; strike(); if(P.strikeT===0) startMove(MOVES.poke,false); else P.block=true; return; }
    _ad(); }; }
// per frame: the body carries the move
{ const _fp=FEAT.footPose; FEAT.footPose=function(p,dt){ _fp(p,dt); if(P.mounted){ P.move=null; P.atkBuf=0; return; }
    if(P.atkBuf){ if(G.clock-P.atkBuf>1.0||P.dead||P.block||P.hitStun>0) P.atkBuf=0; else if(P.strikeT<0&&P.strikeCd<=0&&!P.art&&!(P.bashT>0)){ P.atkBuf=0; P.move=null; P.charging=true; P.chargeT=0; FEAT.atkUp(); } }
    const M=P.move; if(!M) return;
    if(P.strikeT<0){ P.move=null; if(P.reblock&&P.blockHeld&&!P.dead){ FEAT.blockDown(); P.blockT=0.5; } P.reblock=false; return; }
    const k=clamp(P.strikeT/(P.strikeDur||0.5),0,1), f=Math.sin(P.heading), c=Math.cos(P.heading), lk=M.lk||0.4;
    if(k<lk){ const s=1-k/lk;
      if(M.lunge){ P.pos.x+=f*M.lunge*s*dt*1.6; P.pos.z+=c*M.lunge*s*dt*1.6; if(Math.random()<0.4) dustAt(P.pos.x,P.pos.z,1,0.8); }
      if(M.hop){ P.pos.x+=f*M.hop*s*dt*1.6; P.pos.z+=c*M.hop*s*dt*1.6; AD(p,'by',0.1*s); if(Math.random()<0.3) dustAt(P.pos.x,P.pos.z,1,0.6); }
      if(M.side){ P.pos.x+=-c*M.side*s*dt*1.6; P.pos.z+=f*M.side*s*dt*1.6; AD(p,'bry',-Math.sign(M.side)*0.3*s); } }
    if(M.spin){ const hk=P.hitK||0.45, u=clamp((k-hk*0.5)/(1-hk*0.5),0,1); AD(p,'bry',-TAU*(1-Math.pow(1-u,2))); }
    if(M.low) AD(p,'by',-0.14*Math.sin(k*Math.PI));
    if(M.gd&&k<0.5) AD(p,'aLx',-0.7); }; }
// where the move lands: its own reach and arc, and the flags that make it break guards or stagger
{ const _dsh=doStrikeHit; doStrikeHit=function(){ const M=P.move; if(!M||P.mounted) return _dsh();
    sfx.swing(); let any=false; const R=FEAT.reach()*(M.reach||1), arc=M.arc!=null?M.arc:curWeap().arc;
    for(const e of ents){ if(!e.hostile||e.dead) continue; const d=dist2(e.pos,P.pos); if(d>=R+e.radius*0.5) continue;
      if(arc<3&&Math.abs(angDiff(P.heading,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)))>=arc) continue;
      const dmg=(8+P.speed*1.7)*FEAT.strikeMul(); damageEnt(e,dmg,P.pos.x,P.pos.z,'player',{heavy:P.heavyNow||!!M.fin,guardBreak:P.heavyNow||!!M.gb,move:M}); any=true;
      if(e.hp>0&&!e.champ&&!e.net&&(e.kind!=='spear'||e.noShield)){ const kb=M.stag?7:P.heavyNow?8:4, a=Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z); e.kb.x+=Math.sin(a)*kb; e.kb.z+=Math.cos(a)*kb; } }
    if(any&&(P.heavyNow||M.fin)){ G.hitstop=0.1; G.shake=Math.max(G.shake,0.45); }
    if(any){ G.hitstop=Math.max(G.hitstop,0.05); G.shake=Math.max(G.shake,0.25); sfx.hit(); }
    if(M.spin||M.low) dustAt(P.pos.x,P.pos.z,M.spin?10:6,1.4);
    P.heavyNow=false; }; }

// ---------- Spirit in the arena: every successful action feeds it ----------
let spPulseT=0;
function netSpirit(n){ if(!NET.on||P.art||P.dead||!(n>0)) return; const was=P.spirit; P.spirit=Math.min(100,P.spirit+n); spPulseT=0.45;
  if(was<SP_COST&&P.spirit>=SP_COST){ const A=ARTS[curWeapKey()]; if(A) toast('Дух готовий: '+(isTouch?'кнопка «Дух»':'T')+' · '+A.name); tone('sine',660,990,0.25,0.06); } }


// the controls screen lists the new moves
{ const box=document.querySelector('#ctlDesk'); if(box){ for(const d of box.querySelectorAll('div')){ const sp=d.querySelector('span'); if(!sp) continue;
      if(sp.textContent.startsWith('у двобої: удар щитом')) sp.textContent='у двобої й на арені: удар щитом (збиває атаку, валить з ніг, ламає блок)';
      if(sp.textContent.startsWith('блок щитом, лише в двобоях')) sp.textContent='блок щитом у двобоях і на арені; натисни в останню мить, щоб парирувати; з затиснутим блоком ЛКМ — удар з-за щита'; }
    const rows=[['V · 1 / 2 / 3','стійка (1, 2, 3 — на арені): рівновага, натиск (швидкі удари, частина шкоди крізь щит), оборона (удари з-за щита, шире парирування); у кожної стійки своя серія'],
      ['Ритм','наступний удар серії тисни, коли попередній уже влучив; поспіх зриває серію. Зміна стійки посеред серії: +15% шкоди'],
      ['Затисни ЛКМ, тоді ПКМ','фінт: скасувати важкий удар'],
      ['ЛКМ ×3–4','серія ударів зі своїм фінішем: акінак — подвійний випад, сагаріс — оберт, спис — підсічка й пробій'],['S + ЛКМ','відскок з ударом'],['A / D + ЛКМ','обхід збоку з ударом'],['C, тоді ЛКМ','удар з перекату по ногах (від нього рятує стрибок)'],['Затисни ЛКМ довше','нищівний удар: пробиває блок, валить з ніг']];
    for(const r of rows){ const d=document.createElement('div'); const k=document.createElement('kbd'); k.textContent=r[0]; const sp=document.createElement('span'); sp.textContent=r[1]; d.append(k,sp); box.appendChild(d); } } }

// two mouse buttons at once: browsers send no second pointerdown/pointerup for a chord, so listen to the mouse events for the second button
canvas.addEventListener('mousedown',e=>{ if(G.state!=='play'||isTouch) return; const other=e.buttons&~(e.button===0?1:e.button===2?2:0); if(!other) return;
  if(e.button===0){ if(P.archer||contestAim()) bowDown(); else FEAT.atkDown(); } else if(e.button===2) FEAT.blockDown(); });
window.addEventListener('mouseup',e=>{ if(isTouch||!e.buttons) return;
  if(e.button===0){ if(P.drawing) bowUp(); else FEAT.atkUp(); } else if(e.button===2) FEAT.blockUp(); });
/* ======================================================================
   34. RENDER DIET: one draw call per person, props merged with their colours in the vertices
   (and darkened where they meet the ground), nothing drawn beyond the haze, shadows only close by,
   and a «weak PC» preset; then rim light on people, colour grading per hour, and combat flashes.
   ====================================================================== */
// ---------- people: the seven skinned parts of the rig become one, the hats and gear on the head and hips become one per look ----------
function bakeSkinned(h){
  const all=[]; h.root.traverse(o=>{ if(o.isSkinnedMesh) all.push(o); });
  // parts that hang off the same node with the same transform can share one mesh; take the largest such set
  const sets=new Map(); for(const o of all){ const k=o.parent.uuid+'|'+o.position.toArray().map(v=>v.toFixed(4))+'|'+o.quaternion.toArray().map(v=>v.toFixed(4))+'|'+o.scale.toArray().map(v=>v.toFixed(4)); (sets.get(k)||sets.set(k,[]).get(k)).push(o); }
  let list=[]; for(const v of sets.values()) if(v.length>list.length) list=v;
  if(list.length<2) return 0; const a=list[0], par=a.parent;
  for(const o of list){ const m=o.material; if(o.parent!==par||!o.visible||Array.isArray(m)||!m||m.map||m.transparent||!o.bindMatrix.equals(a.bindMatrix)||!o.position.equals(a.position)||!o.quaternion.equals(a.quaternion)||!o.scale.equals(a.scale)||o.geometry.morphAttributes&&Object.keys(o.geometry.morphAttributes).length) return 0; }
  const bones=[], inv=[], idx=new Map();
  for(const o of list){ const S=o.skeleton; for(let i=0;i<S.bones.length;i++){ const b=S.bones[i]; if(!idx.has(b)){ idx.set(b,bones.length); bones.push(b); inv.push(S.boneInverses[i]); } else if(!inv[idx.get(b)].equals(S.boneInverses[i])){ const A=inv[idx.get(b)].elements, B=S.boneInverses[i].elements; for(let k=0;k<16;k++) if(Math.abs(A[k]-B[k])>1e-4) return 0; } } }
  let nv=0, ni=0; for(const o of list){ const g=o.geometry; nv+=g.attributes.position.count; ni+=g.index?g.index.count:g.attributes.position.count; }
  const Pp=new Float32Array(nv*3), Nn=new Float32Array(nv*3), Cc=new Float32Array(nv*3), SI=new Uint16Array(nv*4), SW=new Float32Array(nv*4), I=new Uint32Array(ni);
  let vo=0, io=0;
  for(const o of list){ const g=o.geometry, pa=g.attributes.position, na=g.attributes.normal, si=g.attributes.skinIndex, sw=g.attributes.skinWeight, c=o.material.color, map=o.skeleton.bones.map(b=>idx.get(b)), n=pa.count;
    for(let i=0;i<n;i++){ const v=vo+i; Pp[v*3]=pa.getX(i); Pp[v*3+1]=pa.getY(i); Pp[v*3+2]=pa.getZ(i);
      if(na){ Nn[v*3]=na.getX(i); Nn[v*3+1]=na.getY(i); Nn[v*3+2]=na.getZ(i); }
      Cc[v*3]=c.r; Cc[v*3+1]=c.g; Cc[v*3+2]=c.b;
      SI[v*4]=map[si.getX(i)]||0; SI[v*4+1]=map[si.getY(i)]||0; SI[v*4+2]=map[si.getZ(i)]||0; SI[v*4+3]=map[si.getW(i)]||0;
      SW[v*4]=sw.getX(i); SW[v*4+1]=sw.getY(i); SW[v*4+2]=sw.getZ(i); SW[v*4+3]=sw.getW(i); }
    if(g.index){ const ix=g.index; for(let k=0;k<ix.count;k++) I[io+k]=ix.getX(k)+vo; io+=ix.count; } else { for(let k=0;k<n;k++) I[io+k]=vo+k; io+=n; }
    vo+=n; }
  const geo=new T3.BufferGeometry(); geo.setAttribute('position',new T3.BufferAttribute(Pp,3)); geo.setAttribute('normal',new T3.BufferAttribute(Nn,3)); geo.setAttribute('color',new T3.BufferAttribute(Cc,3));
  geo.setAttribute('skinIndex',new T3.Uint16BufferAttribute(SI,4)); geo.setAttribute('skinWeight',new T3.BufferAttribute(SW,4)); geo.setIndex(new T3.BufferAttribute(I,1));
  geo.computeBoundingSphere(); if(geo.boundingSphere) geo.boundingSphere.radius*=1.9; geo._bsBig=true;
  const mat=a.material.clone(); mat.color.set(0xffffff); mat.vertexColors=true; mat.name='baked';
  const mesh=new T3.SkinnedMesh(geo,mat); mesh.name='baked'; mesh.position.copy(a.position); mesh.quaternion.copy(a.quaternion); mesh.scale.copy(a.scale);
  mesh.castShadow=true; mesh.receiveShadow=false; mesh.frustumCulled=true; par.add(mesh); mesh.bind(new T3.Skeleton(bones,inv),a.bindMatrix);
  for(const o of list){ par.remove(o); const i=h.mats.indexOf(o.material); if(i>=0) h.mats.splice(i,1); }
  h.mats.push(mat); h._orig=null; return list.length-1; }
const VC_MATS=new Map();
function vcMat(m){ const key=[m.type,m.emissive?m.emissive.getHexString():'',(m.emissiveIntensity||1).toFixed(2),(m.roughness||0).toFixed(2),(m.metalness||0).toFixed(2),m.flatShading?1:0,m.side,m.polygonOffset?1:0,m.depthTest?1:0].join('|');
  let r=VC_MATS.get(key); if(!r){ r=m.clone(); r.color.set(0xffffff); r.vertexColors=true; r.map=null; VC_MATS.set(key,r); } return r; }
// merge the plain meshes under a holder (head, hips) into one mesh per material look, colours in the vertices
function bakeAcc(h,holder,share){ if(!holder) return 0; holder.updateMatrixWorld(true); const inv=new T3.Matrix4().copy(holder.matrixWorld).invert(), M=new T3.Matrix4(), buckets=new Map(), dead=[];
  holder.traverse(o=>{ if(!o.isMesh||o.isSkinnedMesh||o===holder||!o.visible) return; const m=o.material; if(!m||Array.isArray(m)||m.map||m.transparent||!(m.isMeshStandardMaterial||m._matte)||o.renderOrder) return;
    let p=o, skip=false; while(p&&p!==holder){ if(!p.visible||(p.userData&&(p.userData.flag||p.userData.gl||p.userData.full))) skip=true; p=p.parent; } if(skip) return;
    let geo=o.geometry.clone(); M.multiplyMatrices(inv,o.matrixWorld); geo.applyMatrix4(M); if(geo.index) geo=geo.toNonIndexed(); if(!geo.attributes.normal) geo.computeVertexNormals();
    const key=vcMat(m).uuid; const b=buckets.get(key)||{m,pos:[],nrm:[],col:[],cast:false}; const n=geo.attributes.position.count, c=new Float32Array(n*3); for(let i=0;i<n;i++){ c[i*3]=m.color.r; c[i*3+1]=m.color.g; c[i*3+2]=m.color.b; }
    b.pos.push(geo.attributes.position.array); b.nrm.push(geo.attributes.normal.array); b.col.push(c); b.cast=b.cast||o.castShadow; buckets.set(key,b); dead.push(o); });
  if(dead.length<2) return 0;
  for(const o of dead){ if(o.parent) o.parent.remove(o); if(h&&h.mats){ const i=h.mats.indexOf(o.material); if(i>=0) h.mats.splice(i,1); } }
  for(const b of buckets.values()){ const cat=arr=>{ const n=arr.reduce((s,a)=>s+a.length,0), out=new Float32Array(n); let off=0; for(const a of arr){ out.set(a,off); off+=a.length; } return out; };
    const geo=new T3.BufferGeometry(); geo.setAttribute('position',new T3.BufferAttribute(cat(b.pos),3)); geo.setAttribute('normal',new T3.BufferAttribute(cat(b.nrm),3)); geo.setAttribute('color',new T3.BufferAttribute(cat(b.col),3)); geo.computeBoundingSphere();
    const mat=share?vcMat(b.m):(()=>{ const x=b.m.clone(); x.color.set(0xffffff); x.vertexColors=true; return x; })();
    const mesh=new T3.Mesh(geo,mat); mesh.castShadow=b.cast; holder.add(mesh); if(h&&h.mats&&!share) h.mats.push(mat); }
  return dead.length-buckets.size; }
let BAKED=0;
function bakeChar(e){ if(!e||!e.h||!e.h.skel||e.h._baked||e.h.real||e.h===P.h||e.champ||e.dcfg) return; const h=e.h; h._baked=true;
  try{ BAKED+=bakeSkinned(h); BAKED+=bakeAcc(h,h.headH,false); BAKED+=bakeAcc(h,h.hipsH,false); const hair=h.root&&h.root.getObjectByName('NurbsPath001'); if(hair) BAKED+=bakeAcc(h,hair,false); }catch(err){ console.warn('bake',err); } }
function bakeHorse(H){ if(!H||!H.skel||H._baked||H===P.H||!H.model) return; H._baked=true; try{ BAKED+=bakeSkinned({root:H.model,mats:H.mats}); }catch(err){ console.warn('bake horse',err); } }
const BAKE_Q=[];
for(const e of ents){ BAKE_Q.push(e); }
{ const _mk34=mkEnt; mkEnt=function(kind,x,z,facing,o){ const e=_mk34(kind,x,z,facing,o); BAKE_Q.push(e); return e; }; }
// a few people per frame, as many as fit in the frame's budget (at least one), so the first seconds do not stutter
function bakeTick(end){ let n=0; while(BAKE_Q.length&&n<12&&(n<1||performance.now()<end)){ const e=BAKE_Q.shift(); n++; if(!e||e.dead||!e.root||!e.root.parent) continue; bakeChar(e); if(e.H) bakeHorse(e.H); } }

// ---------- props: groups and loose meshes standing still are merged by look ----------
function dietRefs(){ const keep=new Set(), seen=new Set();
  const visit=(v,d)=>{ if(!v||typeof v!=='object'||seen.has(v)||d>4) return; seen.add(v); if(v.isObject3D){ keep.add(v); return; } if(v.isMaterial||v.isTexture||v.isBufferGeometry||v.isVector3||v.isColor||v.nodeType) return;
    if(Array.isArray(v)){ for(const x of v) visit(x,d+1); return; } if(v instanceof Map||v instanceof Set){ for(const x of v.values()) visit(x,d+1); return; } for(const k in v){ try{ visit(v[k],d+1); }catch(err){} } };
  const roots={G:()=>G,J:()=>J,NIGHT:()=>NIGHT,CT:()=>CT,PROPS:()=>PROPS,fires:()=>fires,pWagons:()=>pWagons,PLAQUES:()=>PLAQUES,campNPC:()=>campNPC,D:()=>D,DUELS:()=>DUELS,COWS:()=>COWS,
    ARENA_TORCHES:()=>ARENA_TORCHES,ARENA_RIBBONS:()=>ARENA_RIBBONS,ARENA_INCENSE:()=>ARENA_INCENSE,HS:()=>HS,RACK:()=>RACK,flock:()=>flock,dogs:()=>dogs,OXEN:()=>OXEN,SENTRY:()=>SENTRY,BARROWS:()=>BARROWS,
    grazers:()=>grazers,NARROWS:()=>NARROWS,stuckArrows:()=>stuckArrows,MIST:()=>MIST,CLOUDS:()=>CLOUDS,FACE:()=>FACE,LMGR:()=>LMGR,FIRE_LIGHTS:()=>FIRE_LIGHTS,VET:()=>VET,FALC:()=>FALC,NET:()=>NET,TRIZNA:()=>TRIZNA};
  for(const k in roots){ try{ visit(roots[k](),0); }catch(err){} }
  return keep; }
// runs as a job a few milliseconds per frame: merging all ~300 prop groups at once froze the game for most of a second
// at the start and again after every change of phase
function* dietMergeJob(){ const entRoots=new Set(ents.map(e=>e.root)), keep=dietRefs();
  const loose=new Map(), CELL=28;
  const holdIn=o=>{ let p=o.parent; while(p&&p!==scene){ if(keep.has(p)||entRoots.has(p)) return true; p=p.parent; } return false; };
  for(const c of scene.children.slice()){ if(c.parent!==scene||entRoots.has(c)||c===camera||!c.visible||holdIn(c)) continue; if(c.isMesh&&keep.has(c)) continue;
    if(c.isMesh){ if(c.isSkinnedMesh||c.isInstancedMesh||c.children.length||c.renderOrder) continue; const m=c.material; if(!m||Array.isArray(m)||m.map||m.transparent||!(m.isMeshStandardMaterial||m._matte)) continue; const g=c.geometry; if(!g.boundingSphere) g.computeBoundingSphere(); if(!g.boundingSphere||g.boundingSphere.radius*Math.max(c.scale.x,c.scale.y,c.scale.z)>6) continue;
      const k=Math.floor(c.position.x/CELL)+','+Math.floor(c.position.z/CELL); (loose.get(k)||loose.set(k,[]).get(k)).push(c); continue; }
    if(c.isGroup||c.type==='Object3D'){ let bad=false; c.traverse(o=>{ if(o.isSkinnedMesh||o.isInstancedMesh) bad=true; }); if(bad) continue; DIET.mergedN=(DIET.mergedN||0)+mergeStatic(c,o=>o!==c&&keep.has(o)); yield; } }
  for(const arr0 of loose.values()){ const arr=arr0.filter(o=>o.parent===scene); if(arr.length<3) continue; const g=new T3.Group(); scene.add(g); for(const o of arr){ scene.remove(o); g.add(o); } const n=mergeStatic(g); if(!n){ for(const o of arr.slice()){ g.remove(o); scene.add(o); } scene.remove(g); } else DIET.mergedN=(DIET.mergedN||0)+n; yield; }
  DIET.scanT=0; }

// ---------- nothing is drawn beyond the haze; small things only close by; small things cast no shadow ----------
const _ds=new T3.Sphere();
function* dietScanJob(){ const entRoots=new Set(ents.map(e=>e.root)), have=DIET.set||(DIET.set=new WeakSet());
  // landmarks (wagons, tents, kibitkas) are drawn out to the haze at any quality: the convoy has to be seen from the kurgan
  // a slice of the scene per step (the whole scene in one go cost a frame every four seconds)
  const stack=[[scene,false,false]]; let k=0;
  while(stack.length){ const it=stack.pop(), o=it[0]; let inEnt=it[1], mark=it[2]; if(++k%300===0) yield;
    if(o.isMesh) matteAll(o.material); if(entRoots.has(o)) inEnt=true; if(o.userData&&o.userData.landmark) mark=true; if(o===camera) continue;
    if(o.isInstancedMesh&&o.userData.chunkR&&!have.has(o)){ have.add(o); DIET.list.push({o,r:o.userData.chunkR,haze:true}); }
    if(inEnt&&o.isMesh&&!o.isSkinnedMesh&&!o.isInstancedMesh&&!have.has(o)&&o.geometry&&o.geometry.attributes&&o.geometry.attributes.position){ const g=o.geometry, tri=(g.index?g.index.count:g.attributes.position.count)/3; if(!g.boundingSphere) g.computeBoundingSphere(); o.updateMatrixWorld(); const rr=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis();
      if(rr<0.3){ o.userData._cs0=false; o.castShadow=false; } if(rr<1.5){ have.add(o); DIET.list.push({o,r:rr,ent:true}); } }
    if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!inEnt&&!have.has(o)&&o.geometry&&o.geometry.attributes&&o.geometry.attributes.position){ have.add(o); const g=o.geometry; if(!g.boundingSphere) g.computeBoundingSphere();
      if(g.boundingSphere&&isFinite(g.boundingSphere.radius)){ o.updateMatrixWorld(); const r=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis(); if(r<0.45&&o.castShadow){ o.castShadow=false; } if(r<40) DIET.list.push(mark?{o,r,haze:true}:{o,r}); } }
    for(let i=o.children.length-1;i>=0;i--) stack.push([o.children[i],inEnt,mark]); } }
// advance a job until the frame's budget is spent; at least one step, so a job always moves on
function dietRun(k,end){ const it=DIET[k]; if(!it) return; try{ do{ if(it.next().done){ DIET[k]=null; return; } }while(performance.now()<end); }catch(err){ console.warn(k,err); DIET[k]=null; } }
function dietCull(){ const L=DIET.list; if(!L.length) return; const cp=camera.position, fogFar=(scene.fog&&scene.fog.far)||300, n=Math.min(L.length,600);
  for(let k=0;k<n;k++){ if(DIET.i>=L.length) DIET.i=0; const it=L[DIET.i], o=it.o;
    if(!o.parent){ L[DIET.i]=L[L.length-1]; L.pop(); continue; } DIET.i++;
    _ds.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); const d=_ds.center.distanceTo(cp)-it.r, lim=it.haze?fogFar*1.02:it.ent?Math.min(fogFar*1.02,(70+it.r*60)*DIET.view):Math.min(fogFar*1.02,(45+it.r*30)*DIET.view);
    const cull=d>lim; if(cull!==!!it.c){ it.c=cull; o.layers.set(cull?1:0); } } }
function dietShadows(){ const px=P.pos.x, pz=P.pos.z, R=DIET.weak?0:32, NEAR=new Set();
  if(R>0){ const c=[]; for(const e of ents){ if(!e.root||e.root.visible===false) continue; const d=Math.hypot(e.pos.x-px,e.pos.z-pz); if(d<R) c.push([d,e]); } c.sort((a,b)=>a[0]-b[0]); for(let i=0;i<c.length&&i<12;i++) NEAR.add(c[i][1]); }
  for(const e of ents){ if(!e.root) continue; const near=NEAR.has(e); if(near===e._shNear) continue; e._shNear=near;
    e.root.traverse(m=>{ if(!m.isMesh) return; if(m.userData._cs0===undefined) m.userData._cs0=m.castShadow; m.castShadow=near&&m.userData._cs0; }); } }

// ---------- the «weak PC» preset ----------
function dietApply(){ const weak=QUAL.mode==='weak'||DIET.autoWeak; DIET.weak=weak; DIET.view=weak?0.6:1; DIET.entFar=weak?80:140;
  renderer.toneMapping=(composer&&!weak)?T3.NoToneMapping:T3.ACESFilmicToneMapping; if(weak){ if(QUAL.level<4) applyQuality(4); } dietShadows(); }
QLEVEL.weak=4; QNAMES.weak='слабкий ПК';
{ const sel=document.querySelector('select[data-k="q"]'); if(sel&&!sel.querySelector('option[value="weak"]')){ const o=document.createElement('option'); o.value='weak'; o.textContent='слабкий ПК'; sel.appendChild(o); } }
{ const _as=applySets; applySets=function(){ _as(); dietApply(); }; }
{ const _qt=qualityTick; qualityTick=function(real){ _qt(real); if(QUAL.mode!=='auto'||G.state!=='play'||G.cine||QUAL.grace<QGRACE||real>=0.25) return;
    if(!DIET.autoWeak){ if(QUAL.level>=4){ DIET.slowT=Math.max(0,(DIET.slowT||0)+(real>1/24?real:-real*0.5)); if(DIET.slowT>8){ DIET.autoWeak=true; DIET.okT=0; dietApply(); toast('Увімкнено режим «слабкий ПК»: без ефектів і тіней, коротший огляд'); } } else DIET.slowT=0; }
    else { DIET.okT=QUAL.lastFps>=Math.min(55,REFRESH.hz*0.92)?(DIET.okT||0)+real:0;
      if(DIET.okT>20){ DIET.autoWeak=false; DIET.slowT=0; DIET.okT=0; dietApply(); toast('Гра йде плавно: повертаю тіні й ефекти'); } } }; }

// ---------- beauty: rim light on people and horses ----------
const RIM={value:new T3.Color(0,0,0)};
function rimify(m){ if(!m||m.userData.rim||!(m.isMeshStandardMaterial||m._matte)) return; m.userData.rim=true; const prev=m.onBeforeCompile;
  m.onBeforeCompile=function(sh,r){ if(prev) prev.call(this,sh,r); sh.uniforms.uRim=RIM; sh.fragmentShader='uniform vec3 uRim;\n'+sh.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=uRim*pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),3.0);\n#include <opaque_fragment>'); };
  const pk=m.customProgramCacheKey; m.customProgramCacheKey=function(){ return (pk?pk.call(this):'')+'|rim'; }; m.needsUpdate=true; }
function rimChar(h){ if(!h||!h.mats) return; for(const m of h.mats) rimify(m); }
const _rc=new T3.Color(), _rc2=new T3.Color();
function rimTick(){ const S=todSample(TOD.cur); _rc.copy(S.sun).lerp(_rc2.set('#ffffff'),0.35); const low=clamp((0.45-S.el)/0.4,0,1); RIM.value.copy(_rc).multiplyScalar((0.10+0.28*low)*(1-S.night)); RIM.value.add(_rc2.set('#6f8cff').multiplyScalar(0.16*S.night)); }

// ---------- beauty: colour grading by hour and place (lift the blacks, tint the mids, a little contrast) ----------
if(FIN){ FIN.uniforms.uLift={value:new T3.Vector3(0.01,0.012,0.02)}; FIN.uniforms.uMid={value:new T3.Vector3(1,1,1)}; FIN.uniforms.uCon={value:1.04};
  FIN.material.uniforms=FIN.uniforms;
  FIN.material.fragmentShader=FIN.material.fragmentShader.replace('uniform float uSharp;','uniform float uSharp; uniform vec3 uLift; uniform vec3 uMid; uniform float uCon;')
    .replace('c=clamp((c-0.5)*1.03+0.5,0.,1.);','c=clamp((c-0.5)*uCon+0.5,0.,1.); { float m=4.0*l*(1.0-l); c*=mix(vec3(1.0),uMid,m); c=uLift+c*(1.0-uLift); }');
  FIN.material.needsUpdate=true; }
const GRADE=[{t:0.0,lift:[0.006,0.01,0.026],mid:[0.9,0.96,1.1],con:1.06},{t:0.14,lift:[0.01,0.011,0.02],mid:[1.05,0.99,0.95],con:1.07},{t:0.36,lift:[0.004,0.005,0.008],mid:[1.03,1.01,0.97],con:1.1},
  {t:0.6,lift:[0.01,0.007,0.015],mid:[1.08,0.99,0.88],con:1.11},{t:0.8,lift:[0.015,0.008,0.022],mid:[1.06,0.94,0.92],con:1.09},{t:1.0,lift:[0.006,0.01,0.026],mid:[0.9,0.96,1.1],con:1.06}];
function gradeTick(){ if(!FIN||!FIN.uniforms.uLift) return; let t=((TOD.cur%1)+1)%1, i=0; while(i<GRADE.length-2&&GRADE[i+1].t<t) i++; const A=GRADE[i], B=GRADE[i+1], k=clamp((t-A.t)/(B.t-A.t),0,1);
  const fight=(NET.on||D.on)?1:0, L=FIN.uniforms.uLift.value, M=FIN.uniforms.uMid.value;
  L.set(lerp(A.lift[0],B.lift[0],k),lerp(A.lift[1],B.lift[1],k),lerp(A.lift[2],B.lift[2],k)); M.set(lerp(A.mid[0],B.mid[0],k),lerp(A.mid[1],B.mid[1],k),lerp(A.mid[2],B.mid[2],k));
  FIN.uniforms.uCon.value=lerp(A.con,B.con,k)+0.04*fight; }

// ---------- beauty: the screen edge flashes with the moment of the fight ----------
const edgeEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;transition:opacity .35s ease-out'; document.body.appendChild(d); return d; })();
let edgeT=0;
function edgeFlash(col,str){ edgeEl.style.transition='none'; edgeEl.style.background='radial-gradient(ellipse at center,transparent 52%,'+col+' 100%)'; edgeEl.style.opacity=String(clamp(str,0.1,0.9)); void edgeEl.offsetWidth; edgeEl.style.transition='opacity .45s ease-out'; edgeT=0.06; }
function edgeTick(dt){ if(edgeT>0){ edgeT-=dt; if(edgeT<=0) edgeEl.style.opacity='0'; } }
FEAT.edgeFlash=edgeFlash;
{ const _hp=FEAT.heroParry; FEAT.heroParry=function(){ _hp(); edgeFlash('rgba(242,198,92,.75)',0.75); }; }
{ const _od=FEAT.onDeal; FEAT.onDeal=function(dmg){ _od(dmg); if(!P.mounted) edgeFlash(STANCE[P.stance|0].col+'99',dmg>=20?0.6:0.32); }; }
{ const _db=FEAT.duelBlock; FEAT.duelBlock=function(dmg,fx,fz,o){ const r=_db(dmg,fx,fz,o); if(r) edgeFlash('rgba(170,200,255,.6)',0.35); return r; }; }
{ const _cs=cycleStance; cycleStance=function(){ _cs(); edgeFlash(STANCE[P.stance|0].col+'aa',0.4); }; }

// ---------- wiring ----------
rimChar(P.h); for(const e of ents) if(e.h) rimChar(e.h);
{ const _mk34b=mkEnt; mkEnt=function(kind,x,z,facing,o){ const e=_mk34b(kind,x,z,facing,o); if(e&&e.h) rimChar(e.h); return e; }; }
DIET.boot=0;
{ const _p34=FEAT.post; FEAT.post=function(real){ _p34(real);
    // background work shares a budget of a few milliseconds per frame: baking people, merging props, scanning the scene
    const end=performance.now()+(DIET.jobMs||4);
    if(BAKE_Q.length){ bakeTick(end); for(const e of ents) if(e.h&&e.h._baked&&!e.h._rimB){ e.h._rimB=true; rimChar(e.h); } }
    DIET.boot+=real; const tag=G.state+'|'+G.phase; if(tag!==DIET.tag){ DIET.tag=tag; DIET.mergeAt=DIET.boot+(DIET.merged?3:2.5); }
    if(DIET.mergeAt&&DIET.boot>=DIET.mergeAt){ DIET.mergeAt=0; DIET.merged=true; DIET.mergeJob=dietMergeJob(); }
    if(DIET.mergeJob) dietRun('mergeJob',end);
    else { DIET.scanT-=real; if(DIET.scanT<=0&&!DIET.scanJob){ DIET.scanT=4; DIET.scanJob=dietScanJob(); } if(DIET.scanJob) dietRun('scanJob',end); }
    dietCull(); DIET.shT=(DIET.shT||0)-real; if(DIET.shT<=0){ DIET.shT=0.5; dietShadows(); }
    rimTick(); gradeTick(); edgeTick(real); }; }
dietApply();
FEAT.DIET=DIET; DIET.refs=dietRefs;

/* ======================================================================
   35. BARE HANDS: a fight in the manner of modern mixed martial arts, for the online ring
   (its own room, fist fighters only) and for the strongman's ring in camp.
   Low side camera, footwork always facing the opponent, no jumping, no rolling.
   LMB jab · RMB cross · Q+ hook · E+ uppercut · C+ to the body · Shift+ power
   R low kick · F high kick · C+F body kick · Space guard (C+Space body guard) · X slip · G shove
   Head, body and legs take damage apart: a beaten body tires, beaten legs slow, a rocked head goes down.
   ====================================================================== */
const FMOVES={
  fj:{n:'Джеб',arm:'L',kind:'jab',dur:0.24,hk:0.45,dmg:4,st:4,reach:1.5},
  fc:{n:'Крос',arm:'R',kind:'cross',dur:0.32,hk:0.5,dmg:7,st:6,reach:1.55},
  fhl:{n:'Хук',arm:'L',kind:'hook',dur:0.38,hk:0.55,dmg:8,st:8,reach:1.3},
  fhr:{n:'Хук',arm:'R',kind:'hook',dur:0.4,hk:0.55,dmg:9,st:8,reach:1.3},
  ful:{n:'Аперкот',arm:'L',kind:'upper',dur:0.38,hk:0.55,dmg:9,st:8,reach:1.2},
  fur:{n:'Аперкот',arm:'R',kind:'upper',dur:0.4,hk:0.55,dmg:10,st:8,reach:1.2},
  fkl:{n:'Лоу-кік',leg:'R',kind:'low',dur:0.44,hk:0.55,dmg:6,st:10,reach:2.0,zone:2},
  fkm:{n:'Мідл-кік',leg:'R',kind:'mid',dur:0.52,hk:0.58,dmg:9,st:12,reach:2.0,zone:1},
  fkh:{n:'Хай-кік',leg:'R',kind:'high',dur:0.6,hk:0.62,dmg:14,st:16,reach:2.0,zone:0},
  fpush:{n:'Поштовх',kind:'push',dur:0.45,hk:0.45,dmg:1,st:8,reach:1.5,zone:1},
  fslip:{kind:'slip',dur:0.35}, fslipl:{kind:'slip',side:-1,dur:0.35}, fslipr:{kind:'slip',side:1,dur:0.35}};
const FIST={k:{},buf:null,on:false,mode:null,head:100,body:100,legs:100,sta:100,pH:0,pB:0,pL:0,act:null,block:false,low:false,blockT:0,slipT:0,slipCd:0,counterT:0,stunT:0,opp:null,koT:0,side:1,camInit:false,cam:new V(),look:new V(),hudT:0};
const fz=(n,z,p)=>n+(z===1?'b':'')+(p?'p':'');
function fParse(id){ const m=/^(f[a-z]+?)(b?)(p?)$/.exec(String(id||'')); if(!m||!FMOVES[m[1]]) return null; return {base:m[1],M:FMOVES[m[1]],body:!!m[2],power:!!m[3]}; }
function fistActive(){ return (NET.on&&NET.lo==='fist')||(D.on&&D.cfg&&D.cfg.key==='fist'); }
function fistReset(){ Object.assign(FIST,{head:100,body:100,legs:100,sta:100,pH:0,pB:0,pL:0,act:null,stunT:0,counterT:0,slipT:0}); if(FIST.mode==='net'){ P.hp=100; P.fst=100; } }
function fistStart(mode){ try{ stHud.setAttribute('data-fisthide',''); }catch(err){} FIST.prevW=P.weapon==='fists'?FIST.prevW:P.weapon; FIST.on=true; FIST.mode=mode; fistReset(); document.body.classList.toggle('fist-duel',mode==='duel'); FIST.camInit=false; document.body.classList.add('fist-on'); P.weapon='fists'; P.archer=false; P.drawing=false; P.block=false; showWeapon();
  const kh=$('#keyhint'); if(kh){ FIST.khOld=kh.innerHTML; kh.innerHTML='<span><kbd>A</kbd><kbd>D</kbd>вперед / назад, двічі — ривок</span><span><kbd>W</kbd><kbd>S</kbd>обхід</span><span><kbd>ЛКМ</kbd>джеб</span><span><kbd>ПКМ</kbd>крос</span><span><kbd>Q</kbd>+ хук</span><span><kbd>E</kbd>+ аперкот</span><span><kbd>C</kbd>+ корпус</span><span><kbd>Shift</kbd>+ силовий</span><span><kbd>Пробіл</kbd>блок</span><span><kbd>X</kbd>нирок</span><span><kbd>Esc</kbd>меню</span>'; }
  fistHud.hidden=false; }
function fistStop(){ if(!FIST.on) return; FIST.on=false; FIST.mode=null; FIST.act=null; document.body.classList.remove('fist-on'); document.body.classList.remove('fist-duel'); if(FIST.prevW&&FIST.prevW!=='fists'){ P.weapon=FIST.prevW; showWeapon(); } fistHud.hidden=true; P.block=false; const kh=$('#keyhint'); if(kh&&FIST.khOld!==undefined) kh.innerHTML=FIST.khOld; CAM.soft=1.4; camera.fov=55; camera.updateProjectionMatrix(); }
// the opponent: in the ring the nearest bare-handed player, else the bag; in camp the strongman
function fistOpp(){ if(FIST.mode==='duel') return D.foe&&!D.foe.dead?D.foe:null; let best=null,bd=14;
  for(const e of NET.av.values()){ if(e.dead||!e.hostile||!(e.net&&e.net.fm)) continue; const d=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(d<bd){ bd=d; best=e; } }
  return best||(NET.dummy&&!NET.dummy.dead?NET.dummy:null); }
// ---------- the body: guard, punches, kicks, slips, for the hero and for the others ----------
function fistPoseSK(p,o){ const blk=o.block, low=o.low, rk=o.rocked;
  // guard: upper arms forward, elbows folded, fists by the chin; bladed, knees soft, a little bounce
  const bob=Math.sin(G.clock*5.5)*0.04;
  p.aLx=-0.8; p.aLz=-0.12; p.eL=-2.05; p.aRx=-0.62; p.aRz=0.16; p.eR=-2.25; p.ux=0.12+bob; p.uy=(p.uy||0)+0.25; p.by=0; p.hx=0.12;
  p.lL=-0.1; p.lR=0.08; p.kL=0.1+bob*0.5; p.kR=0.12+bob*0.5;
  if(blk){ if(low){ p.aLx=-0.3; p.aRx=-0.3; p.aLz=-0.32; p.aRz=0.32; p.eL=-1.8; p.eR=-1.8; p.ux=0.45; p.kL+=0.25; p.kR+=0.25; }
    else { p.aLx=-1.35; p.aRx=-1.35; p.aLz=-0.42; p.aRz=0.42; p.eL=-2.6; p.eR=-2.6; p.ux=0.3; p.hx=0.35; p.uy=0.05; p.kL+=0.15; p.kR+=0.15; } }
  if(rk){ const w=Math.sin(G.clock*4.2); p.aLx+=0.5; p.aRx+=0.5; p.eL+=0.7; p.eR+=0.7; p.uy+=w*0.25; p.bz=(p.bz||0)+w*0.06; p.hx=-0.2; p.ux-=0.1; }
  const A=o.act; if(!A) return; const M=A.M, k=clamp(A.t/A.dur,0,1), hk=A.hk||M.hk||0.5;
  const e=k<hk?Math.pow(Math.sin(k/hk*Math.PI/2),1.6):Math.pow(1-(k-hk)/(1-hk),1.2), wind=k<hk*0.6?Math.sin(k/(hk*0.6)*Math.PI):0, body=A.body, pw=A.power?1.3:1;
  if(M.kind==='slip'){ const s=Math.sin(k*Math.PI); if(M.side){ p.uy-=M.side*0.8*s; p.bry=(p.bry||0)-M.side*0.25*s; p.bz=(p.bz||0)-0.06*s; } else { p.ux=0.15+0.7*s; p.hx=0.45*s; } p.kL+=0.55*s; p.kR+=0.55*s; return; }
  if(M.kind==='push'){ p.aLx=lerp(p.aLx,-1.55,e); p.aRx=lerp(p.aRx,-1.55,e); p.eL=lerp(p.eL,-0.05,e); p.eR=lerp(p.eR,-0.05,e); p.aLz=-0.2; p.aRz=0.2; p.bz=(p.bz||0)+0.3*e; p.ux=0.35*e-0.2*wind; p.lR=lerp(p.lR,0.5,e); return; }
  if(M.arm){ const L=M.arm==='L', sx=L?1:-1, xk=L?'aLx':'aRx', zk=L?'aLz':'aRz', ek=L?'eL':'eR', lowAim=body?0.5:0, other=L?'eR':'eL';
    // wind: the shoulder draws back; strike: shoulder, hip and arm fire together
    if(M.kind==='jab'||M.kind==='cross'){ const cr=M.kind==='cross';
      p[xk]=lerp(p[xk],-1.6+lowAim,e); p[zk]=lerp(p[zk],-sx*0.1,e); p[ek]=lerp(p[ek],0,e);
      p.uy+=sx*((cr?0.35:0.15)*wind+(cr?-1.05:0.42)*e)*pw; p.bry=(p.bry||0)+sx*(cr?-0.3:0.12)*e*pw; p.bz=(p.bz||0)+(cr?0.24:0.14)*e*pw; p.ux+=0.18*e; p.hx-=0.08*e; p[other]-=0.25*e;
      if(cr){ p.lR=lerp(p.lR,0.55,e); p.kR=lerp(p.kR,0.05,e); p.kL+=0.2*e; } else { p.lL=lerp(p.lL,-0.5,e); } }
    else if(M.kind==='hook'){ const m=Math.max(e,wind);
      p[xk]=lerp(p[xk],-1.45+lowAim,m); p[zk]=sx*(1.1*wind+(-0.35)*e)+p[zk]*(1-m); p[ek]=lerp(p[ek],-1.5,m);
      p.uy+=sx*(0.6*wind-1.15*e)*pw; p.bry=(p.bry||0)+sx*(0.15*wind-0.35*e)*pw; p.kL+=0.25*m; p.kR+=0.25*m; p.ux+=0.12*e; }
    else if(M.kind==='upper'){ p[xk]=lerp(p[xk],-0.2,wind)+(-1.35+0.2)*e; p[zk]=lerp(p[zk],-sx*0.15,e); p[ek]=lerp(p[ek],-1.85,Math.max(e,wind));
      p.ux+=0.35*wind-0.45*e; p.uy+=sx*(0.3*wind-0.45*e); p.kL+=0.6*wind-0.2*e; p.kR+=0.6*wind-0.2*e; p.bry=(p.bry||0)-sx*0.15*e; }
    if(body){ const m=Math.max(e,wind); p.ux+=0.45*m; p.kL+=0.4*m; p.kR+=0.4*m; } }
  else if(M.leg){ p.walk=0; const up=M.kind==='low'?1.25:M.kind==='mid'?1.6:1.95, out=M.kind==='low'?0.1:M.kind==='mid'?0.45:0.8;
    // chamber (knee up, shin folded) → snap the shin out → recoil
    const c1=hk*0.45; let lr, kr;
    if(k<c1){ const t=Math.sin(k/c1*Math.PI/2); lr=-up*0.75*t; kr=2.0*t; }
    else if(k<hk){ const t=(k-c1)/(hk-c1); lr=-up*(0.75+0.25*t); kr=2.0*(1-t); }
    else { const t=Math.pow((k-hk)/(1-hk),0.8); lr=-up*(1-t); kr=1.4*Math.sin(t*Math.PI)*(1-t*0.5); }
    const ext=k<c1?0:k<hk?(k-c1)/(hk-c1):1-(k-hk)/(1-hk);
    p.lR=lr; p.kR=kr-(lr<-0.5?1.2:0); p.lzR=0; p.lL=0.05; p.kL=0.3;
    p.ux=0.1-(0.35+0.3*out)*ext; p.bry=(p.bry||0)-(0.1+0.2*out)*ext; p.uy+=0.25*ext; p.bz=(p.bz||0)-0.05*ext; } }
function fistPose(p,o){ if(SKEL) return fistPoseSK(p,o); const blk=o.block, low=o.low, rk=o.rocked;
  // guard: fists by the chin, chin down, knees soft, lead foot forward
  p.aLx=-1.3; p.aLz=0.42; p.aRx=-1.42; p.aRz=-0.5; p.ux=0.12; p.by=-0.09; p.lL=-0.22; p.lR=0.2; p.kL=0.25; p.kR=0.35; p.hx=0.15;
  if(blk){ if(low){ p.aLx=-0.75; p.aRx=-0.8; p.aLz=0.65; p.aRz=-0.7; p.ux=0.32; p.by=-0.16; } else { p.aLx=-1.75; p.aRx=-1.8; p.aLz=0.68; p.aRz=-0.72; p.ux=0.22; p.hx=0.3; } }
  if(rk){ const w=Math.sin(G.clock*4.2); p.aLx+=0.55; p.aRx+=0.55; p.uy=(p.uy||0)+w*0.18; p.bz=(p.bz||0)+w*0.05; p.hx=-0.1; }
  const A=o.act; if(!A) return; const M=A.M, k=clamp(A.t/A.dur,0,1), hk=A.hk||M.hk||0.5;
  const e=k<hk?Math.sin(k/hk*Math.PI/2):Math.pow(1-(k-hk)/(1-hk),1.3), wind=k<hk*0.5?Math.sin(k/(hk*0.5)*Math.PI):0, body=A.body, pw=A.power?1.25:1;
  if(M.kind==='slip'){ const s=Math.sin(k*Math.PI); if(M.side){ p.uy=(p.uy||0)-M.side*0.5*s; p.bz=(p.bz||0); p.by-=0.18*s; } else { p.ux=0.12-0.45*s; p.bz=(p.bz||0)-0.15*s; } p.by-=0.12*s; return; }
  if(M.kind==='push'){ p.aLx=-1.3-0.3*e; p.aRx=-1.3-0.3*e; p.aLz=0.1; p.aRz=-0.1; p.bz=(p.bz||0)+0.25*e; p.ux=0.25*e; return; }
  if(M.arm){ const L=M.arm==='L', sx=L?1:-1, xk=L?'aLx':'aRx', zk=L?'aLz':'aRz';
    if(M.kind==='jab'||M.kind==='cross'){ p[xk]=lerp(p[xk],-1.62,e); p[zk]=lerp(p[zk],sx*0.05,e); p.uy=(p.uy||0)+sx*(M.kind==='cross'?0.55:0.22)*e*pw; p.bz=(p.bz||0)+(M.kind==='cross'?0.16:0.1)*e;
      if(M.kind==='cross'){ p.lR=lerp(p.lR,0.35,e); p.kR=lerp(p.kR,0.1,e); } }
    else if(M.kind==='hook'){ p[xk]=lerp(p[xk],-1.5,e); p[zk]=lerp(p[zk],sx*(1.3-1.1*e),Math.max(e,wind)); p.uy=(p.uy||0)+sx*(-0.35*wind+0.75*e)*pw; p.by-=0.05*e; }
    else if(M.kind==='upper'){ p[xk]=lerp(p[xk],-0.55,wind)+(-2.0+0.55)*e; p[zk]=lerp(p[zk],sx*0.2,e); p.by+=-0.2*wind+0.06*e; p.ux=lerp(p.ux,-0.2,e); p.uy=(p.uy||0)+sx*0.3*e; }
    if(body){ p.by-=0.22*Math.max(e,wind); p.ux+=0.3*Math.max(e,wind); } }
  else if(M.leg){ p.walk=0; const up=M.kind==='low'?0.85:M.kind==='mid'?1.35:1.85, out=M.kind==='low'?0.15:M.kind==='mid'?0.45:0.7;
    p.lR=lerp(p.lR,-up,e); p.kR=lerp(p.kR,1.4,wind)*(1-e)+0.15*e; p.lzR=-out*e; p.bry=(p.bry||0)-(0.35+0.4*out)*e; p.ux+=(-0.15-0.25*out)*e; p.aLz+=0.4*e; p.aRz-=0.6*e; p.aRx+=0.6*e; p.kL=0.35; } }
function fistAvatarPose(e,p,dt){ const N=e.net, f=N.f|0; if(N.fmv){ N.fmv.t+=dt; if(N.fmv.t>=N.fmv.dur) N.fmv=null; }
  fistPose(p,{block:!!(f&1),low:!!(f&256),rocked:!!(f&512),act:N.fmv?{M:N.fmv.M,t:N.fmv.t,dur:N.fmv.dur,hk:N.fmv.hk,body:N.fmv.body,power:N.fmv.power}:null}); e.h.stance=!SKEL; }
// ---------- starting a move ----------
function fistDo(base){ if(!FIST.on||G.state!=='play'||P.dead) return; const M=FMOVES[base]; if(!M) return;
  const ca=FIST.act, flow=ca&&ca.hit&&ca.M.arm&&M.arm&&ca.M.arm!==M.arm&&ca.t>=ca.dur*ca.hk;   // 1-2, 2-3...: the other hand goes as soon as the first one lands
  if(ca&&!flow&&ca.t<ca.dur*0.8) { FIST.buf={base,t:G.clock}; return; } if(FIST.stunT>0) return;
  FIST.combo=(flow||(G.clock-(FIST.lastPunchT||-9))<0.35)&&M.arm?(FIST.combo||1)+1:1; if(M.arm) FIST.lastPunchT=G.clock;
  const k=FIST.k, kind=M.kind; let id=base;
  if(M.arm){ if(k.KeyQ) id=M.arm==='L'?'fhl':'fhr'; else if(k.KeyE) id=M.arm==='L'?'ful':'fur'; }
  if(base==='fkh'&&k.KeyC) id='fkm';
  const MM=FMOVES[id], power=!!(keys.ShiftLeft||keys.ShiftRight)&&kind!=='slip'&&kind!=='push', body=!!(k.KeyC&&MM.arm);
  const tired=FIST.sta<20, cost=(MM.st||0)*(power?1.6:1);
  if(MM.st&&FIST.sta<cost*0.5){ floatText(P.pos.x,P.pos.y+2.6,P.pos.z,'Нема сил','block'); return; }
  FIST.sta=Math.max(0,FIST.sta-cost); FIST.staT=0.7;
  const slow=(power?1.3:1)*(tired?1.2:1)*((FIST.head<30)?1.15:1)*(MM.leg&&FIST.legs<40?1.2:1);
  const wasBlock=FIST.block; FIST.block=false; P.block=false; FIST.reblock=wasBlock;
  const cmb=MM.arm?Math.min(FIST.combo||1,5):1;
  FIST.act={id:fz(id,body?1:0,power),M:MM,t:0,dur:MM.dur*slow*(cmb>1?0.85:1),hk:MM.hk,hit:false,power,body,counter:FIST.counterT>0,combo:cmb}; if(FIST.counterT>0) FIST.counterT=0;
  if(cmb>=2){ FIST.sta=Math.min(100,FIST.sta+cost*0.3); try{ TUT.ev('combo'); }catch(err){} if(cmb>=3) floatText(P.pos.x,P.pos.y+2.9,P.pos.z,'Серія ×'+cmb,'info'); }
  if(MM.kind==='slip'){ FIST.slipT=MM.dur*0.85; P.iframes=Math.max(P.iframes,MM.dur*0.8); if(FIST.mode==='duel'&&D.foe&&D.foe.cstate==='atk'){ FIST.counterT=1.0; } }
  NET.strike=[++NET.strikeSeq,0,r2(FIST.act.dur),power?1:0,FIST.act.id]; NET.dirty=true;
  if(MM.leg||power) noise(0.12,700,1500,1.2,0.07); else noise(0.06,1400,2600,1.4,0.05); }
// ---------- a blow lands (or misses) ----------
function fistHit(){ const A=FIST.act, M=A.M; const o=FIST.opp; if(M.kind==='slip') return;
  const zone=M.zone!=null?M.zone:(A.body?1:0); let dmg=M.dmg*(A.power?1.6:1)*(A.counter?1.5:1)*(1+0.08*Math.max(0,(A.combo||1)-1))*(FIST.sta<20?0.6:1)*(FIST.head<30?0.8:1)*(M.leg&&FIST.legs<40?0.75:1);
  if(!o){ FIST.sta=Math.max(0,FIST.sta-2); return; }
  const dx=o.pos.x-P.pos.x, dz=o.pos.z-P.pos.z, d=Math.hypot(dx,dz), ang=Math.abs(angDiff(P.heading,Math.atan2(dx,dz)));
  if(d>M.reach+(o.radius>0.7?0.4:0.1)||ang>0.85){ FIST.sta=Math.max(0,FIST.sta-3); floatText(P.pos.x,P.pos.y+2.4,P.pos.z,'Мимо','block'); return; }
  if(A.counter) floatText(o.pos.x,o.pos.y+3.2,o.pos.z,'Контратака!','heavy');
  if(o.dummy&&o.bot){ botFistHit(o,dmg,A,M,zone); return; }
  if(o.dummy){ const n=Math.round(dmg); floatText(o.pos.x,o.pos.y+2.6,o.pos.z,String(n),A.power||M.kind==='high'?'heavy':''); o.flash=1; clipOn(o.h,'RecieveHit',{ts:1.6,dur:0.36,fade:0.05}); fistThud(o,A.power||M.leg); edgeFlash(STANCE[P.stance|0].col+'88',0.25); return; }
  if(FIST.mode==='duel'){ // the strongman: his single health, his balance, his fatigue
    const before=o.hp; damageEnt(o,dmg*2.3,P.pos.x,P.pos.z,'player',{heavy:A.power||M.kind==='high',guardBreak:A.power&&M.leg}); fistThud(o,A.power||M.leg);
    if(o.hp<before){ if(zone===1) o.fat=Math.min(1,(o.fat||0)+0.12); if(zone===2) D.post=Math.min(100,D.post+8); if(M.kind==='push'){ o.kb.x+=dx/(d||1)*5; o.kb.z+=dz/(d||1)*5; } }
    return; }
  // a player: report the blow; he decides what it did
  const fl=512|(zone<<10)|(A.power?4096:0)|(A.counter?8192:0)|(M.leg?16384:0)|(M.kind==='push'?32768:0)|((A.power||M.kind==='high')?2:0);
  NET.hs.push({a:[++NET.hsId,o.net.peer,Math.round(clamp(dmg,1,40)),fl,r2(P.pos.x),r2(P.pos.z)],t:G.clock}); NET.dirty=true; }
function fistThud(o,heavy){ tone('sine',heavy?110:150,heavy?45:70,heavy?0.2:0.12,heavy?0.4:0.25); noise(0.06,heavy?900:1500,500,1,heavy?0.3:0.18); if(heavy){ G.hitstop=Math.max(G.hitstop,0.06); G.shake=Math.max(G.shake,0.25); }
  if(o&&o.pos) sparkBurst(o.pos.x,o.pos.y+1.5,o.pos.z,heavy?10:5,1,0.95,0.85,heavy?3:2); }
// ---------- taking a blow from another player (I decide) ----------
function fistTakeHit(att,h){ if(!FIST.on||FIST.mode!=='net'||G.state!=='play'||P.dead||NET.respawnT>0) return;
  if(Math.hypot(att.pos.x-P.pos.x,att.pos.z-P.pos.z)>5) return;
  const fl=h[3]|0, zone=(fl>>10)&3, power=!!(fl&4096), kick=!!(fl&16384), push=!!(fl&32768); let dmg=clamp(+h[2]||0,0,40), res='hit';
  const fx=att.pos.x, fzz=att.pos.z, a=Math.atan2(fx-P.pos.x,fzz-P.pos.z), front=Math.abs(angDiff(P.heading,a))<1.5;
  if(push){ if(P.kb){ P.kb.x-=Math.sin(a)*6; P.kb.z-=Math.cos(a)*6; } FIST.sta=Math.max(0,FIST.sta-8); if(FIST.block){ FIST.block=false; P.block=false; } FIST.stunT=Math.max(FIST.stunT,0.25); floatText(P.pos.x,P.pos.y+3,P.pos.z,'Відштовхнули','hurt'); res='hit'; dmg=1; }
  else if(FIST.slipT>0&&zone===0&&!kick){ res='dodge'; dmg=0; FIST.counterT=1.0; floatText(P.pos.x,P.pos.y+3,P.pos.z,'Нирок! Контратакуй','info'); edgeFlash('rgba(255,255,255,.4)',0.3); }
  else if(FIST.block&&front&&((zone===0&&!FIST.low)||(zone===1&&FIST.low))){ const perfect=FIST.blockT<0.2, cost=dmg*(power?1.8:1.2)*(kick?1.3:1);
    if(FIST.sta>=cost*0.5){ res='block'; FIST.sta=Math.max(0,FIST.sta-cost*(perfect?0.4:1)); const through=kick&&zone===0?0.3:0.1; const chip=Math.round(dmg*through); dmg=chip;
      if(perfect){ FIST.counterT=0.9; floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'Ідеальний блок!','info'); } else floatText(P.pos.x,P.pos.y+3,P.pos.z,'Блок','block'); sfx.block(); edgeFlash('rgba(170,200,255,.6)',0.3); }
    else { FIST.block=false; P.block=false; FIST.stunT=0.4; dmg*=0.7; floatText(P.pos.x,P.pos.y+3,P.pos.z,'Захист пробито','hurt'); } }
  if(res==='hit'||(res==='block'&&dmg>0)){ fistTakeDamage(zone,dmg,res==='hit'?(power||kick):false,fx,fzz,att);
    if(P.dead){ res='kill'; NET.killer={peer:att.net.peer,n:att.net.n}; } }
  NET.rs.push({a:[++NET.rsId,att.net.peer,res,Math.round(dmg)],t:G.clock}); NET.dirty=true; }
function fistTakeDamage(zone,dmg,heavy,fx,fzz,att){ if(dmg<=0) return; const perm=0.35;
  if(zone===0){ FIST.head-=dmg; FIST.pH+=dmg*perm; } else if(zone===1){ FIST.body-=dmg; FIST.pB+=dmg*perm; FIST.sta=Math.max(0,FIST.sta-dmg*0.8); } else { FIST.legs-=dmg; FIST.pL+=dmg*perm; }
  FIST.head=Math.max(0,FIST.head); FIST.body=Math.max(0,FIST.body); FIST.legs=Math.max(0,FIST.legs);
  if(FIST.act&&FIST.act.t<FIST.act.dur*(FIST.act.hk||0.5)){ FIST.act=null; floatText(P.pos.x,P.pos.y+3.4,P.pos.z,'Удар перервано','hurt'); }
  FIST.stunT=Math.max(FIST.stunT,heavy?0.45:0.2); P.flash=1; sfx.hurt(); G.shake=Math.max(G.shake,heavy?0.5:0.25);
  ui.vig.style.transition='none'; ui.vig.style.opacity=heavy?1:0.6; requestAnimationFrame(()=>{ ui.vig.style.transition='opacity .6s'; ui.vig.style.opacity=0; });
  floatText(P.pos.x,P.pos.y+3.1,P.pos.z,'-'+Math.round(dmg)+(zone===1?' корпус':zone===2?' нога':''),'hurt');
  try{ FEAT.react(P,fx,fzz,heavy?1:0.55); }catch(err){} if(P.h.skel) clipOn(P.h,'RecieveHit',{ts:1.5,dur:0.4});
  // knockout: the head is gone, or a heavy blow lands on a rocked head
  const flash=zone===0&&heavy&&FIST.head<25&&Math.random()<0.5;
  if(FIST.head<=0||flash){ FIST.head=0; P.hp=0; P.dead=true; P.deadT=0; G.slow=1.2; banner('Нокаут',att&&att.net?'Тебе поклав '+att.net.n:'',2.6); edgeFlash('rgba(200,30,20,.8)',0.85); }
  else P.hp=FIST.head; }
// ---------- input ----------
const FIST_KEYS=['Space','KeyQ','KeyE','KeyR','KeyF','KeyC','KeyX','KeyG','KeyV','KeyT','KeyJ','KeyK','Tab','Digit1','Digit2','Digit3','Enter','KeyL'];
window.addEventListener('keydown',e=>{ if(!FIST.on||G.state!=='play') return; if(!FIST_KEYS.includes(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); if(e.repeat) return; FIST.k[e.code]=true;
  if(e.code==='Space'){ FIST.block=true; FIST.blockT=0; FIST.low=!!FIST.k.KeyC; P.block=true; P.blockT=0; }
  else if(e.code==='KeyR'||e.code==='KeyF'||e.code==='KeyG'){ /* boxing: no kicks, no shove */ }
  else if(e.code==='KeyX'){ if(FIST.slipCd>0) return; FIST.slipCd=0.8; const sd=(keys.KeyD?1:0)-(keys.KeyA?1:0); fistDo(sd>0?'fslipr':sd<0?'fslipl':'fslip'); }
  else if(e.code==='KeyC'&&FIST.block) FIST.low=true; },true);
window.addEventListener('keyup',e=>{ if(!FIST.on) return; if(!FIST_KEYS.includes(e.code)) return; FIST.k[e.code]=false; e.stopImmediatePropagation();
  if(e.code==='Space'){ FIST.block=false; FIST.reblock=false; P.block=false; } if(e.code==='KeyC') FIST.low=false; },true);
const fistMouse=e=>{ if(!FIST.on||G.state!=='play') return false; return true; };
window.addEventListener('pointerdown',e=>{ if(!fistMouse(e)||e.pointerType!=='mouse') return; e.stopImmediatePropagation(); if(!CAM.locked) lockMouse(); },true);
window.addEventListener('pointerup',e=>{ if(!fistMouse(e)||e.pointerType!=='mouse') return; e.stopImmediatePropagation(); },true);
window.addEventListener('mousedown',e=>{ if(!fistMouse(e)) return; e.stopImmediatePropagation(); if(e.target!==canvas&&!CAM.locked) return;
  // the strongman down or dazed: the duel's own finisher and riposte
  if(FIST.mode==='duel'&&D.foe&&(D.foe.cstate==='broken'||D.foe.cstate==='stun')){ FEAT.atkDown(); FEAT.atkUp(); return; }
  if(e.button===0) fistDo('fj'); else if(e.button===2) fistDo('fc'); },true);
window.addEventListener('mouseup',e=>{ if(!fistMouse(e)) return; e.stopImmediatePropagation(); },true);
// ---------- every frame: the fighter ----------
{ const _fm=FEAT.footMove; FEAT.footMove=function(target,dt,run){ let t=_fm(target,dt,false); if(!FIST.on) return t;
    if(target>0) t=Math.min(Math.max(t,target>0?2.2:0),2.7); t*=(0.5+0.5*clamp(FIST.legs/80,0,1))*(FIST.head<30?0.65:1)*(FIST.block?0.55:1)*(FIST.sta<15?0.8:1);
    if(FIST.act&&!FIST.act.M.side) t*=0.25; if(FIST.stunT>0) t=0; return t; }; }
{ const _fp=FEAT.footPose; FEAT.footPose=function(p,dt){ _fp(p,dt); if(!FIST.on||P.mounted) return; P.strikeT=-1; P.charging=false; P.air=false; P.jv=0;
    const o=FIST.opp=fistOpp(); if(o){ P.lock=o; if(!P.dead&&!(FIST.act&&FIST.act.t<FIST.act.dur*0.4&&FIST.act.M.leg)) P.heading=turnTo(P.heading,Math.atan2(o.pos.x-P.pos.x,o.pos.z-P.pos.z),10*dt); }
    if(FIST.block){ FIST.blockT+=dt; FIST.low=!!FIST.k.KeyC; P.block=true; }
    if(FIST.stunT>0) FIST.stunT-=dt; if(FIST.slipT>0) FIST.slipT-=dt; if(FIST.slipCd>0) FIST.slipCd-=dt; if(FIST.counterT>0) FIST.counterT-=dt;
    const A=FIST.act; if(A){ A.t+=dt; const k=A.t/A.dur;
      if(A.M.side&&k<0.6){ const s=A.M.side, f=Math.sin(P.heading), c=Math.cos(P.heading); P.pos.x+=-c*s*2.2*dt; P.pos.z+=f*s*2.2*dt; }
      if((A.M.arm||A.M.leg)&&k<A.hk){ const o2=FIST.opp, far=!o2||Math.hypot(o2.pos.x-P.pos.x,o2.pos.z-P.pos.z)>1.15; if(far){ const lg=({jab:0.32,cross:0.42,hook:0.22,upper:0.18,low:0.15,mid:0.25,high:0.3})[A.M.kind]||0.25, v=lg*(A.power?1.5:1)/(A.dur*A.hk); P.pos.x+=Math.sin(P.heading)*v*dt; P.pos.z+=Math.cos(P.heading)*v*dt; } }
      if(!A.hit&&k>=(A.hk||0.5)){ A.hit=true; fistHit(); }
      if(k>=1){ FIST.act=null; if(FIST.reblock&&FIST.k.Space){ FIST.block=true; FIST.blockT=0.5; P.block=true; } FIST.reblock=false; } }
    if(!FIST.act&&FIST.buf){ const b=FIST.buf; FIST.buf=null; if(G.clock-b.t<0.4) fistDo(b.base); }
    // stamina and damage recover slowly; part of every blow stays for the fight
    if(FIST.mode==='net'){ FIST.staT=(FIST.staT||0)-dt; if(FIST.staT<=0&&!FIST.act) FIST.sta=Math.min(100,FIST.sta+dt*(FIST.block?5:15)*(0.35+0.65*FIST.body/100));
      if(FIST.body<=0) FIST.sta=Math.min(FIST.sta,30);
      FIST.head=Math.min(100-FIST.pH,FIST.head+dt*1.2); FIST.body=Math.min(100-FIST.pB,FIST.body+dt*0.8); FIST.legs=Math.min(100-FIST.pL,FIST.legs+dt*0.6); if(!P.dead) P.hp=Math.max(1,FIST.head); }
    else { FIST.head=P.hp; FIST.sta=P.fst; if(FIST.block&&P.kb){ const f=Math.exp(-dt*7); P.kb.x*=f; P.kb.z*=f; } }
    if(P.dead) return;
    if(P.h.clip&&P.h.clip.name!=='RecieveHit'&&P.h.clip.name!=='Death') clipOff(P.h);
    p.walk=Math.min(p.walk||0,1); fistPose(p,{block:FIST.block,low:FIST.low,rocked:FIST.head<30,act:A?{M:A.M,t:A.t,dur:A.dur,hk:A.hk,body:A.body,power:A.power}:null}); P.h.stance=!SKEL; }; }
// in the strongman's ring the duel's own stamina pays for the blows
{ const _fd=fistDo; fistDo=function(base){ if(FIST.mode==='duel'){ const M=FMOVES[base]; if(M&&M.st){ const c=M.st*((keys.ShiftLeft||keys.ShiftRight)?1.6:1); if(P.fst<c*0.5){ floatText(P.pos.x,P.pos.y+2.6,P.pos.z,'Нема сил','block'); return; } FIST.sta=P.fst; _fd(base); P.fst=Math.max(0,P.fst-c); P.fstT=0.6; return; } } _fd(base); }; }
// ---------- the low side camera ----------
{ const _uc=updateCamera; updateCamera=function(real){ if(!FIST.on||G.state!=='play'||G.cine||P.mounted) return _uc(real);
    const o=FIST.opp, px=P.pos.x, pz=P.pos.z, ox=o?o.pos.x:px+Math.sin(P.heading)*2.5, oz=o?o.pos.z:pz+Math.cos(P.heading)*2.5;
    let dx=ox-px, dz=oz-pz; const sep=Math.hypot(dx,dz)||1; dx/=sep; dz/=sep; const mx=(px+ox)/2, mz=(pz+oz)/2, gy=floorAt(mx,mz);
    const nx=dz, nz=-dx; if(!FIST.camInit){ FIST.camInit=true; FIST.side=((camera.position.x-mx)*nx+(camera.position.z-mz)*nz)>=0?1:-1; }
    const dist=4.6+sep*0.75, tx=mx+nx*FIST.side*dist-dx*1.1, tz=mz+nz*FIST.side*dist-dz*1.1, ty=gy+2.35;
    const k=1-Math.exp(-6*real); FIST.cam.lerp(_fc.set(tx,ty,tz),FIST.cam.lengthSq()?k:1); FIST.look.lerp(_fc.set(mx,gy+1.2,mz),FIST.look.lengthSq()?k:1);
    camera.position.copy(FIST.cam); camera.lookAt(FIST.look); if(camera.fov!==50){ camera.fov=50; camera.updateProjectionMatrix(); }
    if(G.shake>0.001){ const m=G.shake*0.4; camera.position.x+=rand(-m,m); camera.position.y+=rand(-m,m); G.shake*=Math.exp(-9*real); }
    CAM.pos.copy(camera.position); CAM.look.copy(FIST.look); camLook.copy(FIST.look); CAM.yaw=P.heading; CAM.mode='fist'; P.h.root.visible=true; if(window.__camOv) try{ window.__camOv(camera); }catch(err){} }; }
const _fc=new V();
// ---------- the scoreboard of the fight: head, body, legs, stamina for both ----------
try{ lockEl.id='lockMark'; }catch(err){}
{ const _dhuF=duelHudUpdate; let _inF=false; duelHudUpdate=function(){ _dhuF(); const f=!!(D.on||(NET&&NET.on)); if(f!==_inF){ _inF=f; document.body.classList.toggle('in-fight',f); } }; }
const fistHud=(()=>{ const d=document.createElement('div'); d.id='fistHud'; d.hidden=true;
  const side=c=>'<div class="fs '+c+'"><b data-n></b><div class="zr"><span>Голова</span><i><u data-h></u></i></div><div class="zr"><span>Корпус</span><i><u data-b></u></i></div><div class="zr st"><span>Сили</span><i><u data-s></u></i></div><em data-x></em></div>';
  d.innerHTML=side('me')+'<div class="vs">ПРОТИ</div>'+side('op'); document.body.appendChild(d); return d; })();
{ const st=document.createElement('style'); st.textContent=
  '.fist-on #netBoard,.fist-on .vitals,.fist-on [data-fisthide],.fist-on #hud .objective,.fist-on #willBox,.fist-on #army,.fist-on #reticle,.fist-on #lockMark,.in-fight #hud .objective,.in-fight #willBox,.in-fight #army{display:none!important}'
 +'#fistHud{position:fixed;left:16px;right:16px;top:calc(56px + env(safe-area-inset-top,0px));z-index:7;display:flex;justify-content:space-between;align-items:flex-start;pointer-events:none;font:600 12px/1.3 "Alegreya Sans",system-ui,sans-serif;color:#f2e8d5;text-shadow:0 1px 3px #000}'
 +'#fistHud .fs{width:min(190px,22vw);min-width:150px;background:rgba(20,15,22,.55);border-top:2px solid #c03b2b;padding:5px 9px 6px;display:grid;gap:2px}#fistHud .fs.op{border-top-color:#2f5f8f;text-align:right}'
 +'#fistHud b{font:400 14px/1.1 "Ruslan Display",Georgia,serif;letter-spacing:.05em}#fistHud .zr{display:grid;grid-template-columns:52px 1fr;gap:6px;align-items:center}#fistHud .op .zr{grid-template-columns:1fr 52px}#fistHud .op .zr span{order:2}'
 +'#fistHud .zr span{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#c4b293}#fistHud i{display:block;height:5px;background:rgba(0,0,0,.55)}#fistHud u{display:block;height:100%;text-decoration:none;background:#d8b04a;transform-origin:left center;transition:transform .15s}'
 +'#fistHud .op u{transform-origin:right center}#fistHud .zr.st u{background:#7fb4d8}#fistHud em{font-style:normal;font-size:11px;color:#ff9a7a;min-height:14px;letter-spacing:.08em;text-transform:uppercase}'
 +'#fistHud .vs{display:none}';
  document.head.appendChild(st);
  for(const el of [spEl,combatHud]) if(el&&el.setAttribute) el.setAttribute('data-fisthide',''); }
function zoneCol(v){ return v>60?'#d8b04a':v>30?'#e0742c':'#d0402c'; }
function fistHudTick(dt){ if(!FIST.on){ return; } FIST.hudT-=dt; if(FIST.hudT>0) return; FIST.hudT=0.08;
  const put=(root,name,h,b,l,s,note)=>{ root.querySelector('[data-n]').textContent=name; for(const [k,v] of [['h',h],['b',b],['l',l],['s',s]]){ const u=root.querySelector('[data-'+k+']'); if(!u) continue; const c=clamp(v/100,0,1); u.style.transform='scaleX('+c+')'; if(k!=='s') u.style.background=zoneCol(v); } root.querySelector('[data-x]').textContent=note||''; };
  const me=fistHud.querySelector('.me'), op=fistHud.querySelector('.op');
  put(me,NET.on?NET.name:'Аргіс',FIST.head,FIST.body,FIST.legs,FIST.sta,FIST.head<30?'Потрясіння':FIST.body<=0?'Задихається':FIST.legs<40?'Нога не тримає':FIST.counterT>0?'Контратакуй!':'');
  const o=FIST.opp; if(!o){ put(op,'—',0,0,0,0,''); return; }
  if(o.dummy) put(op,o.bot?'Наставник':'Груша',o.bot?o.hp/o.maxHp*100:100,100,100,100,o.bot&&o.bs&&o.bs.stun>0?'Відкритий':'');
  else if(o.net&&Array.isArray(o.net.fh)){ const f=o.net.fh; put(op,o.net.n||'Суперник',+f[0]||0,+f[1]||0,+f[2]||0,+f[3]||0,f[4]?'Потрясіння':''); }
  else if(FIST.mode==='duel'){ put(op,(D.cfg&&D.cfg.who)||'Тавр',o.hp/o.maxHp*100,100-(o.fat||0)*100,100-(D.post||0),100-(o.fat||0)*100,o.cstate==='broken'?'Відкритий: удар!':o.cstate==='stun'?'Приголомшений':''); } }
// ---------- networking: my fight state travels with me; others' blows and moves are read ----------
{ const _nf=netFlags; netFlags=function(){ let f=_nf(); if(FIST.on){ if(FIST.block) f|=1; if(FIST.low) f|=256; if(FIST.head<30) f|=512; } return f; }; }
{ const _ns=netSend; netSend=function(force){ NET.fistState=FIST.on&&FIST.mode==='net'?[Math.round(FIST.head),Math.round(FIST.body),Math.round(FIST.legs),Math.round(FIST.sta),FIST.head<30?1:0]:null; _ns(force); }; }
{ const _nr=netRespawn; netRespawn=function(){ _nr(); if(FIST.on&&FIST.mode==='net'){ fistReset(); P.weapon='fists'; showWeapon(); } }; }
{ const _no=netOverlay; netOverlay=function(on,txt){ if(on&&FIST.on) txt=(txt||'').replace('Тебе здолав','Нокаут! Тебе поклав').replace('Ти впав','Нокаут'); _no(on,txt); }; }
{ const _ea=enterArena; enterArena=function(){ _ea(); if(NET.lo==='fist') fistStart('net'); }; }
{ const _sd=startDuel; startDuel=function(c){ _sd(c); if(D.on&&D.cfg&&D.cfg.key==='fist'&&!c.train){ fistStart('duel'); D.cfg.hint='Нокаутуй або виштовхни його з кола'; } }; }
{ const _de=duelEnd; duelEnd=function(){ const was=FIST.on&&FIST.mode==='duel'; _de(); if(was) fistStop(); }; }
{ const _p35=FEAT.post; FEAT.post=function(real){ _p35(real); if(FIST.on&&!fistActive()){ fistStop(); } fistHudTick(real); }; }
FEAT.FIST=FIST; FIST.FM=FMOVES;

const NET_LO={
  akinak:{w:'akinak',shield:true,name:'Акінак і щит',sub:'Швидкий клинок: серія з 4 ударів, фініш — подвійний випад'},
  sagaris:{w:'sagaris',shield:true,name:'Сагаріс і щит',sub:'Повільна сокира: фініш — оберт, важкий удар пробиває блок'},
  spear:{w:'spear',shield:true,name:'Спис і щит',sub:'Найдовший удар: 3-й — підсічка, фініш — пробій щита'},
  bow:{w:'akinak',shield:false,bow:true,name:'Лук і акінак',sub:'Стріли здалеку; Q: акінак із тією ж серією'},
  fist:{w:'fists',shield:false,fist:true,name:'Без зброї',sub:'Окремий режим: кулачний бій, близький до боксу, нокаут перемагає'}};
const NET_COLS=['#8e3b24','#2f5f8f','#5e6e3a','#7a2a5a','#c9a227','#3a3a3a'];
const NET_SAVE=(()=>{ try{ return JSON.parse(localStorage.getItem('volya_net')||'{}')||{}; }catch(err){ return {}; } })();
Object.assign(NET,{on:false,status:'idle',room:null,arena:null,conn:false,me:null,
  name:String(NET_SAVE.n||'').slice(0,18)||('Воїн '+(100+Math.floor(Math.random()*900))),
  color:NET_COLS.includes(NET_SAVE.c)?NET_SAVE.c:NET_COLS[Math.floor(Math.random()*NET_COLS.length)],
  lo:NET_LO[NET_SAVE.w]?NET_SAVE.w:'akinak',
  av:new Map(),hs:[],rs:[],ar:[],hsId:0,rsId:0,arId:0,ko:null,koSeq:0,kills:0,deaths:0,
  strike:null,strikeSeq:0,dodgeSeq:0,sendT:0,dirty:true,wasDead:false,respawnT:0,killer:null,ripo:null,dummy:null,built:false,lastT:-1,lastDodge:0,boardT:0});
const r2=v=>Math.round(v*100)/100, r1=v=>Math.round(v*10)/10;
const NETA_SPAWN=()=>{ let best=null,bs=-1; for(let i=0;i<10;i++){ const a=rand(0,TAU), r=NETA.R*rand(0.45,0.75), x=NETA.x+Math.sin(a)*r, z=NETA.z+Math.cos(a)*r; let md=99;
  for(const e of NET.av.values()) if(!e.dummy&&!e.dead) md=Math.min(md,Math.hypot(e.pos.x-x,e.pos.z-z)); if(md>bs){ bs=md; best={x,z}; } } return best; };

// ---------- the ring itself: sand, a palisade of spears, torches, banners, benches ----------
function buildNetArena(){ if(NET.built) return; NET.built=true; const A=NETA, g=new T3.Group(), y0=groundH(A.x,A.z), wood=mat('#5a3e26');
  const sandTex=canvasTex(256,256,(c,w,h)=>{ c.fillStyle='#bfa071'; c.fillRect(0,0,w,h); for(let i=0;i<2600;i++){ const v=150+Math.random()*70|0; c.fillStyle='rgba('+v+','+(v-18)+','+(v-48)+','+(0.25+Math.random()*0.3)+')'; c.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2); }
    c.strokeStyle='rgba(120,90,50,.35)'; c.lineWidth=3; for(let r=30;r<128;r+=34){ c.beginPath(); c.arc(w/2,h/2,r,0,TAU); c.stroke(); } });
  // the sand follows the ground, so feet stand on it instead of sinking through a flat disc
  const sg=new T3.RingGeometry(0.001,A.R+0.6,56,14).rotateX(-Math.PI/2); { const pa=sg.attributes.position; for(let i=0;i<pa.count;i++){ pa.setY(i,groundH(A.x+pa.getX(i),A.z+pa.getZ(i))-y0); } pa.needsUpdate=true; sg.computeVertexNormals(); }
  const sand=new T3.Mesh(sg,new T3.MeshStandardMaterial({map:sandTex,roughness:1,polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-3}));
  sand.position.set(A.x,y0+0.02,A.z); sand.receiveShadow=true; g.add(sand);
  const n=44; for(let i=0;i<n;i++){ const a=i/n*TAU, x=A.x+Math.sin(a)*(A.R+0.7), z=A.z+Math.cos(a)*(A.R+0.7);
    const sp=new T3.Mesh(new T3.CylinderGeometry(0.04,0.05,2.4,5),wood); sp.position.set(x,y0+1.1,z); sp.rotation.z=rand(-0.08,0.08); sp.castShadow=true; g.add(sp);
    const tip=new T3.Mesh(new T3.ConeGeometry(0.07,0.32,4),new T3.MeshStandardMaterial({color:'#b9bec2',metalness:0.7,roughness:0.4})); tip.position.set(x,y0+2.45,z); g.add(tip); }
  for(const hy of [0.55,1.15]){ const rope=new T3.Mesh(new T3.TorusGeometry(A.R+0.7,0.035,4,72).rotateX(Math.PI/2),mat('#8a6a42')); rope.position.set(A.x,y0+hy,A.z); g.add(rope); }
  for(let i=0;i<8;i++){ const a=i/8*TAU+0.2, x=A.x+Math.sin(a)*(A.R+1.6), z=A.z+Math.cos(a)*(A.R+1.6);
    const pole=new T3.Mesh(new T3.CylinderGeometry(0.06,0.07,2.2,6),wood); pole.position.set(x,y0+1.1,z); g.add(pole);
    const t=torch(); t.position.set(x,y0+2.1,z); g.add(t);
    if(i%2===0){ const bp=new T3.Mesh(new T3.CylinderGeometry(0.05,0.06,5,6),wood); const bx=A.x+Math.sin(a+0.39)*(A.R+2.4), bz=A.z+Math.cos(a+0.39)*(A.R+2.4); bp.position.set(bx,y0+2.5,bz); g.add(bp);
      const cl=new T3.Mesh(new T3.BoxGeometry(0.05,1.6,0.9),mat(['#8e2f22','#c9a227','#2f5f8f','#8e2f22'][i/2])); cl.position.set(bx,y0+4.1,bz+0.45); g.add(cl); }
    if(i%2===1){ const bench=new T3.Mesh(new T3.BoxGeometry(3.2,0.45,0.7),wood); const bx=A.x+Math.sin(a)*(A.R+4.2), bz=A.z+Math.cos(a)*(A.R+4.2); bench.position.set(bx,y0+0.25,bz); bench.rotation.y=a+Math.PI/2; bench.castShadow=true; g.add(bench); } }
  const disc=new T3.Mesh(new T3.RingGeometry(1.6,1.9,40).rotateX(-Math.PI/2),new T3.MeshBasicMaterial({color:'#8e2f22',transparent:true,opacity:0.55,depthWrite:false})); disc.position.set(A.x,y0+0.07,A.z); g.add(disc);
  scene.add(g); NET.ring=g;
  try{ addFire(A.x+A.R+3.4,A.z-3,0.32,{pit:true}); addFire(A.x-A.R-3.4,A.z+3,0.32,{pit:true}); }catch(err){} }

// ---------- other players: an armed figure per peer ----------
function netAxe(){ const g=new T3.Group(); const h=new T3.Mesh(new T3.CylinderGeometry(0.025,0.03,0.85,6),mat('#5a3e26')); h.position.y=-0.3; g.add(h);
  const b=new T3.Mesh(new T3.BoxGeometry(0.26,0.14,0.04),new T3.MeshStandardMaterial({color:'#8a8a90',metalness:0.7,roughness:0.35})); b.position.set(0.12,-0.66,0); g.add(b);
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); return g; }
function netLook(c){ return {tunic:c||'#8e3b24',pants:'#3e4b57',skin:'#d9a27a',hat:'hood',hatC:'#5a3a22',belt:'#e0b04a',beard:'#3a2412'}; }
function setAvWeapon(e,lo){ const N=e.net; if(N.lo===lo) return; N.lo=lo; const L=NET_LO[lo]||NET_LO.akinak;
  for(const k of ['wR','bow','sh']) if(N[k]){ N[k].parent&&N[k].parent.remove(N[k]); N[k]=null; }
  N.wR=L.w==='fists'?null:L.w==='sagaris'?netAxe():L.w==='spear'?weaponSpear(2.3,'#b9bec2'):weaponSword('#cfd3d6','#e0b04a'); if(N.wR) e.h.handR.add(N.wR);
  if(L.bow){ N.bow=weaponBow('#9a6434'); e.h.handL.add(N.bow); N.bow.visible=false; }
  if(L.shield){ N.sh=shield('#8a6a3e'); if(e.h.armMount){ N.sh.position.set(0.06,0.27,0.18); e.h.armMount.add(N.sh); } else e.h.armL.add(N.sh); } }
function mkAvatar(peer,st){ const p=Array.isArray(st.p)?st.p:[NETA.x,0,NETA.z,0];
  const e=mkEnt('net',+p[0]||NETA.x,+p[2]||NETA.z,+p[3]||0,{hostile:true,hp:100,look:netLook(NET_COLS.includes(st.c)?st.c:'#8e3b24')});
  e.net={peer,lo:null,tx:e.pos.x,ty:e.pos.y,tz:e.pos.z,vx:0,vz:0,h:e.facing,at:performance.now(),f:0,hsMax:-1,rsMax:-1,arMax:-1,koSeq:-1,s:-1,dg:-1,n:'',first:true};
  e.radius=0.6; e.hurtShown=false; e.who='';
  const tag=document.createElement('div'); tag.className='netTag'; tag.innerHTML='<b></b><s></s><i><u></u></i>'; fxLayer.appendChild(tag); e.tag=tag;
  e.sring=makeRing(STANCE[0].col,0.55); e.sring.scale.setScalar(0.75); e.sring.visible=true; N_SN_INIT(e);
  setAvWeapon(e,NET_LO[st.w]?st.w:'akinak'); return e; }
function N_SN_INIT(e){ e.net.sn=-1; }
function dropAvatar(e){ if(e.sring) scene.remove(e.sring); if(e.tag) e.tag.remove(); if(P.lock===e) P.lock=null; removeEnt(e); }
const NET_CLIPN=['Dagger_Attack','Dagger_Attack2','Punch','Roll'];
function netPeerName(st){ return String((st&&st.n)||'Воїн').replace(/[\u0000-\u001f​-‏‪-‮]/g,'').slice(0,18)||'Воїн'; }
function nearCam(e){ return Math.hypot(e.pos.x-camera.position.x,e.pos.z-camera.position.z)<40; }
function netState(e,st){ const N=e.net, first=N.first; N.first=false;
  const nm=netPeerName(st); if(nm!==N.n){ N.n=nm; e.who=nm; e.tag.firstChild.textContent=nm; }
  if(NET_LO[st.w]) setAvWeapon(e,st.w);
  if(Array.isArray(st.p)&&st.p.length>=6&&st.p.every(v=>typeof v==='number'&&isFinite(v))){ const q=st.p;
    const tx=clamp(q[0],NETA.x-NETA.R-3,NETA.x+NETA.R+3), tz=clamp(q[2],NETA.z-NETA.R-3,NETA.z+NETA.R+3);
    N.tx=tx; N.ty=q[1]; N.tz=tz; N.h=q[3]; N.vx=clamp(q[4],-14,14); N.vz=clamp(q[5],-14,14); N.at=performance.now();
    if(first){ e.pos.set(tx,q[1],tz); e.facing=q[3]; } }
  const f=(st.f|0); N.f=f; const wasDead=e.dead; e.dead=!!(f&16); e.hostile=!(f&32); if(!e.hostile&&P.lock===e) P.lock=null;
  e.hp=clamp(+st.hp||0,0,100); e.maxHp=100;
  if(wasDead&&!e.dead){ clipOff(e.h); e.flash=0.6; }
  if(Array.isArray(st.s)&&st.s[0]!==N.s){ N.s=st.s[0]; if(!first&&!e.dead){ const nm2=NET_CLIPN[st.s[1]|0]||'Dagger_Attack', dur=clamp(+st.s[2]||0.5,0.2,1.6), M=Object.prototype.hasOwnProperty.call(MOVES,st.s[4])?MOVES[st.s[4]]:null, FP=fParse(st.s[4]);
      if(FP){ N.fmv={M:FP.M,t:0,dur,hk:FP.M.hk,body:FP.body,power:FP.power}; if(nearCam(e)) noise(0.06,1400,2600,1.4,0.05); }
      else if(!(M&&M.id==='bash')) clipOn(e.h,nm2,{ts:cd(nm2)/dur,dur}); N.mv=M?{M,t:0,dur}:null; if(nearCam(e)){ if(M&&M.id==='bash') noise(0.12,500,250,1,0.06); else sfx.swing(); } } }
  if(st.dg!==undefined&&st.dg!==N.dg){ N.dg=st.dg; if(!first&&!e.dead){ clipOn(e.h,'Roll',{ts:cd('Roll')/0.46,dur:0.46,fade:0.05}); dustAt(e.pos.x,e.pos.z,5,1); } }
  // blows this player says he landed: the ones aimed at me are mine to judge
  if(Array.isArray(st.hs)) for(const h of st.hs){ if(!Array.isArray(h)||typeof h[0]!=='number') continue; if(h[0]<=N.hsMax) continue; N.hsMax=h[0]; if(first) continue; if(h[1]===NET.me) netTakeHit(e,h); }
  // what happened to the blows aimed at this player
  if(Array.isArray(st.rs)) for(const r of st.rs){ if(!Array.isArray(r)||typeof r[0]!=='number') continue; if(r[0]<=N.rsMax) continue; N.rsMax=r[0]; if(first) continue; netResult(e,r); }
  if(Array.isArray(st.ar)) for(const a of st.ar){ if(!Array.isArray(a)||typeof a[0]!=='number') continue; if(a[0]<=N.arMax) continue; N.arMax=a[0]; if(first) continue; if(a.slice(1,7).every(v=>typeof v==='number'&&isFinite(v))) netVisArrow(a[1],a[2],a[3],a[4],a[5],a[6],!!a[7]); }
  if(Array.isArray(st.ko)&&st.ko[0]!==N.koSeq){ const was=N.koSeq; N.koSeq=st.ko[0]; if(!first&&was!==st.ko[0]){ const by=st.ko[1], byN=String(st.ko[2]||'').slice(0,18);
      if(by&&by===NET.me){ NET.kills++; NET.dirty=true; banner('Перемога','Ти здолав: '+nm,2.2); sfx.will(); toast('Ти здолав '+nm); }
      else toast((byN?byN+' здолав ':'Упав: ')+nm,true); } }
  N.k=+st.k||0; N.d=+st.d||0; N.c=st.c; N.fm=st.fm===1; N.fh=Array.isArray(st.fh)?st.fh.slice(0,5).map(v=>clamp(+v||0,0,100)):null;
  const sn=clamp(st.sn|0,0,2); if(sn!==N.sn){ N.sn=sn; if(e.sring){ e.sring.material.color.set(STANCE[sn].col); } const lab=e.tag&&e.tag.querySelector('s'); if(lab){ lab.textContent=STANCE[sn].name; lab.style.color=STANCE[sn].col; } } }

// ---------- damage I dealt: the attacker reports, the defender decides ----------
function N_INTERRUPT(e){ const N=e.net; if(!N) return false; if((N.f|0)&2) return true; const mv=N.mv; return !!(mv&&mv.t<mv.dur*((mv.M.hk||HITF[mv.M.clip]||0.42)));
}
function netDealHit(e,dmg,fx,fz,src,proj){
  if(e.dummy){ netDummyHit(e,dmg,fx,fz,proj); return; }
  if(src!=='player'||!NET.on||e.dead||!e.hostile) return;
  const arrow=!!(proj&&proj.g), heavy=!!(proj&&proj.heavy); let d=dmg*(arrow?0.85:1.3), rip=false;
  if(!arrow&&NET.ripo&&NET.ripo.peer===e.net.peer&&G.clock<NET.ripo.until){ d*=1.8; rip=true; NET.ripo=null; floatText(e.pos.x,e.pos.y+3.3,e.pos.z,'Рипост!','heavy'); }
  const M=!arrow&&proj&&proj.move||null, art=!arrow&&P.art?P.art.k:null, bash=!!(proj&&proj.bash);
  const gb=!arrow&&((heavy&&curWeapKey()==='sagaris')||(M&&M.gb)||art==='sagaris'||bash);
  const stag=!arrow&&((M&&M.stag)||bash||art==='sagaris'||art==='spear'), low=!!(M&&M.low), chip=!arrow&&(P.stance|0)===1;
  if(N_INTERRUPT(e)){ e.net.intr=G.clock; }
  NET.hs.push({a:[++NET.hsId,e.net.peer,Math.round(clamp(d,1,60)),(arrow?1:0)|(heavy?2:0)|(gb?4:0)|(rip?8:0)|(stag?16:0)|(low?32:0)|(chip?64:0),r2(fx),r2(fz)],t:G.clock}); NET.dirty=true;
  P.lastDealt=G.time; e.flash=Math.max(e.flash,0.35); }
function netDummyHit(e,dmg,fx,fz,proj){ const d=Math.round(dmg*((proj&&proj.g)?0.85:1.3)); e.hp-=d; e.flash=1; netSpirit(d*0.6+3);
  floatText(e.pos.x,e.pos.y+2.6,e.pos.z,String(d),(proj&&proj.heavy)?'heavy':''); sparkBurst(e.pos.x,e.pos.y+1.5,e.pos.z,8,1,0.85,0.5,3); sfx.hit();
  clipOn(e.h,'RecieveHit',{ts:1.6,dur:0.36,fade:0.05}); if(e.hp<=0){ e.hp=e.maxHp; floatText(e.pos.x,e.pos.y+3.1,e.pos.z,'Опудало впало','info'); } }
function netTakeHit(att,h){ // h=[id,target,dmg,flags,fx,fz]
  if(((h[3]|0)&512)){ fistTakeHit(att,h); return; }
  if(G.state!=='play'||P.dead||NET.respawnT>0) return;
  if(!((h[3]|0)&1)&&Math.hypot(att.pos.x-P.pos.x,att.pos.z-P.pos.z)>9) return;
  let dmg=clamp(+h[2]||0,0,60), fx=+h[4], fz=+h[5]; if(!isFinite(fx)||!isFinite(fz)){ fx=att.pos.x; fz=att.pos.z; }
  const fl=h[3]|0, arrow=!!(fl&1), heavy=!!(fl&2), gbreak=!!(fl&4), stag=!!(fl&16), low=!!(fl&32), chip=!!(fl&64); let res='hit', chipD=0;
  const a=Math.atan2(fx-P.pos.x,fz-P.pos.z), rel=Math.abs(angDiff(P.heading,a)), front=rel<1.5;
  if(low&&P.air){ res='dodge'; floatText(P.pos.x,P.pos.y+3,P.pos.z,'Перестрибнув!','info'); dmg=0; }
  else if(P.iframes>0||P.dodgeT>0||P.qsT>0){ res='dodge'; floatText(P.pos.x,P.pos.y+3,P.pos.z,'Ухил','block'); dmg=0; }
  else if(!arrow&&!gbreak&&front&&P.move&&P.move.gd&&P.strikeT>=0&&P.strikeT/(P.strikeDur||0.5)<0.5&&dSpend(dmg*0.6)){ res='block'; chipD=chip?Math.round(dmg*0.25):0; dmg=0; P.shieldKick=1; sfx.block(); floatText(P.pos.x,P.pos.y+3,P.pos.z,'Прикрився','block'); }
  else if(P.block&&front){
    if(!arrow&&P.blockT<parryWin()&&!P.spam){ res='parry'; dmg=0; NET.ripo={peer:att.net.peer,until:G.clock+1.6}; G.hitstop=0.1; FEAT.heroParry&&FEAT.heroParry();
      const sx=P.pos.x+Math.sin(P.heading)*0.7, sz=P.pos.z+Math.cos(P.heading)*0.7; sparkBurst(sx,P.pos.y+1.4,sz,18,1,0.85,0.4,5); tone('square',1400,700,0.12,0.12); floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'Парирування! Бий у відповідь','heavy'); }
    else if(gbreak){ P.block=false; P.guardT=0.75; dmg*=0.6; floatText(P.pos.x,P.pos.y+3,P.pos.z,'Захист пробито','hurt'); sfx.block(); G.shake=Math.max(G.shake,0.5); }
    else { const cost=dmg*(heavy?1.5:0.95)*STANCE[P.stance].blockCost*(arrow?0.5:1);
      if(dSpend(cost*(stag?1.4:1))){ res='block'; chipD=chip?Math.round(dmg*0.25):0; dmg=0; if(stag){ P.kb.x-=Math.sin(a)*3; P.kb.z-=Math.cos(a)*3; } const sx=P.pos.x+Math.sin(P.heading)*0.6, sz=P.pos.z+Math.cos(P.heading)*0.6; sparkBurst(sx,P.pos.y+1.3,sz,8,0.9,0.9,1,3); sfx.block(); floatText(P.pos.x,P.pos.y+3,P.pos.z,'Блок','block'); P.pos.x-=Math.sin(a)*0.3; P.pos.z-=Math.cos(a)*0.3; P.shieldKick=1; }
      else { P.block=false; P.guardT=0.6; dmg*=0.7; floatText(P.pos.x,P.pos.y+3,P.pos.z,'Щит не втримав','hurt'); } } }
  if(res==='hit'){ if(!arrow&&rel>2.3){ dmg*=1.4; floatText(P.pos.x,P.pos.y+3.5,P.pos.z,'Удар у спину','hurt'); }
    if(P.stance===2&&front) dmg*=0.85; dmg=Math.max(1,Math.round(dmg));
    const blk=P.block; if(front) P.block=false; FEAT.react&&FEAT.react(P,fx,fz,heavy?1:0.55);
    const ok=hurtPlayer(dmg,0,fx,fz,{net:true}); P.block=blk&&!front; if(ok&&!P.dead) P.iframes=Math.min(P.iframes,0.1);
    if(!ok) res='dodge'; else if(P.dead){ res='kill'; NET.killer={peer:att.net.peer,n:att.net.n}; }
    else if(stag){ P.hitStun=Math.max(P.hitStun||0,0.7); P.strikeT=-1; P.charging=false; P.art=null; P.kb.x-=Math.sin(a)*5; P.kb.z-=Math.cos(a)*5; floatText(P.pos.x,P.pos.y+3.4,P.pos.z,'Збили з ніг!','hurt'); if(P.h.skel) clipOn(P.h,'RecieveHit_Attacking',{ts:0.8,dur:0.75}); } }
  if(res==='block'&&chipD>0){ P.hp=Math.max(1,P.hp-chipD); P.flash=0.6; floatText(P.pos.x,P.pos.y+3.4,P.pos.z,'Крізь щит −'+chipD,'hurt'); dmg=chipD; }
  if(res==='block'){ netSpirit(7); edgeFlash('rgba(170,200,255,.6)',0.35); } else if(res==='dodge'){ netSpirit(10); edgeFlash('rgba(255,255,255,.35)',0.25); }
  NET.rs.push({a:[++NET.rsId,att.net.peer,res,Math.round(dmg)],t:G.clock}); NET.dirty=true; }
function netResult(victim,r){ // r=[id,attacker,result,dmg]
  const res=String(r[2]), d=+r[3]||0, mine=r[1]===NET.me, e=victim;
  if(FIST.on&&mine){ if(res==='hit'||res==='kill') fistThud(e,d>=10); if(res==='kill'){ banner('Нокаут!','Ти поклав '+(e.net.n||'суперника'),2.6); setTimeout(()=>{ if(FIST.on){ fistReset(); toast('Новий бій'); } },3000); } }
  if(res==='hit'||res==='kill'){ e.flash=1; if(e.h&&!e.dead) clipOn(e.h,'RecieveHit',{ts:1.6,dur:0.36,fade:0.05}); sparkBurst(e.pos.x,e.pos.y+1.5,e.pos.z,10,0.9,0.15,0.1,3); if(nearCam(e)) sfx.hit();
    if(mine){ floatText(e.pos.x,e.pos.y+2.8,e.pos.z,String(d),d>=24?'heavy':''); try{ FEAT.onDeal(d); }catch(err){} netSpirit(4); if(res==='kill'){ G.slow=Math.max(G.slow,0.5); netSpirit(20); }
      if(e.net.intr&&G.clock-e.net.intr<1.5){ e.net.intr=0; floatText(e.pos.x,e.pos.y+3.4,e.pos.z,'Перервав удар!','info'); netSpirit(6); } } }
  else if(res==='block'){ if(mine) netSpirit(3); sparkBurst(e.pos.x+Math.sin(e.facing)*0.6,e.pos.y+1.3,e.pos.z+Math.cos(e.facing)*0.6,8,0.9,0.9,1,3); if(nearCam(e)) sfx.block(); if(mine) floatText(e.pos.x,e.pos.y+2.8,e.pos.z,'Блок','block'); }
  else if(res==='dodge'){ if(mine) floatText(e.pos.x,e.pos.y+2.8,e.pos.z,'Ухилився','block'); }
  else if(res==='parry'){ sparkBurst(e.pos.x+Math.sin(e.facing)*0.7,e.pos.y+1.4,e.pos.z+Math.cos(e.facing)*0.7,16,1,0.85,0.4,5);
    if(mine&&!P.dead){ P.strikeT=-1; P.charging=false; P.hitStun=Math.max(P.hitStun||0,0.9); P.fst=Math.max(0,P.fst-15); G.shake=Math.max(G.shake,0.4); tone('square',700,300,0.15,0.1);
      floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'Тебе парирували!','hurt'); clipOn(P.h,'RecieveHit_Attacking',{ts:0.7,dur:0.9}); } } }

// ---------- arrows other players shot: seen, not judged (the shooter judges them) ----------
const NARROWS=[];
function netVisArrow(x,y,z,vx,vy,vz,grav){ if(NARROWS.length>30) return; if(Math.hypot(x-NETA.x,z-NETA.z)>NETA.R+12) return;
  const g=new T3.Group(); g.add(new T3.Mesh(arrowGeoS,arrowMats.enemy)); g.add(new T3.Mesh(arrowGeoT,arrowMats.tip)); g.position.set(x,y,z); g.lookAt(x+vx,y+vy,z+vz); scene.add(g);
  NARROWS.push({g,vx:clamp(vx,-60,60),vy:clamp(vy,-60,60),vz:clamp(vz,-60,60),grav,life:2.6,stuck:-1}); if(Math.hypot(x-camera.position.x,z-camera.position.z)<35) sfx.bow(0.6); }
function updNArrows(dt){ for(let i=NARROWS.length-1;i>=0;i--){ const a=NARROWS[i], p=a.g.position;
    if(a.stuck>=0){ a.stuck+=dt; if(a.stuck>4){ scene.remove(a.g); NARROWS.splice(i,1); } continue; }
    a.life-=dt; if(a.grav) a.vy-=3.2*dt; p.x+=a.vx*dt; p.y+=a.vy*dt; p.z+=a.vz*dt; a.g.lookAt(p.x+a.vx,p.y+a.vy,p.z+a.vz);
    const gy=groundH(p.x,p.z)+0.05; if(p.y<gy||a.life<=0){ p.y=Math.max(p.y,gy); a.stuck=0; } } }

// ---------- the practice dummy, for when nobody else is in the ring ----------
function netDummy(){ if(NET.dummy) return; const x=NETA.x+NETA.R*0.62, z=NETA.z;
  const e=mkEnt('net',x,z,-Math.PI/2,{hostile:true,hp:150,look:{tunic:'#c9b07a',pants:'#a8905a',skin:'#c9b07a',hat:'wrap',hatC:'#b89a5a',belt:'#6a4426',noAkinak:true}});
  e.dummy=true; e.net={peer:'dummy',n:'Опудало'}; e.who='Опудало'; e.hurtShown=false; e.radius=0.6;
  const post=new T3.Mesh(new T3.CylinderGeometry(0.06,0.07,1.2,6),mat('#5a3e26')); post.position.set(x,groundH(x,z)+0.6,z); scene.add(post);
  const tag=document.createElement('div'); tag.className='netTag dummy'; tag.innerHTML='<b>Опудало</b><i><u></u></i>'; fxLayer.appendChild(tag); e.tag=tag; NET.dummy=e; }

// per-frame update of a remote figure (called from updateEnt)
NET.updAvatar=function(e,dt){ const h=e.h, p=basePose(); e.flash=Math.max(0,(e.flash||0)-dt*6);
  if(e.dummy){ e.hp=Math.min(e.maxHp,e.hp+dt*6); p.aLz=1.25; p.aRz=-1.25; p.aLx=-0.1; p.aRx=-0.1; e.pos.y=floorAt(e.pos.x,e.pos.z); applyPose(h,p,dt); setFlash(h,e.flash,true); e.root.position.copy(e.pos); e.root.rotation.y=e.facing; return; }
  const N=e.net, age=Math.min(0.25,(performance.now()-N.at)/1000), f=N.f|0;
  const tx=N.tx+N.vx*age, tz=N.tz+N.vz*age, ox=e.pos.x, oz=e.pos.z;
  if(Math.hypot(tx-e.pos.x,tz-e.pos.z)>6){ e.pos.x=tx; e.pos.z=tz; } else { const k=1-Math.exp(-14*dt); e.pos.x=lerp(e.pos.x,tx,k); e.pos.z=lerp(e.pos.z,tz,k); }
  const fy=floorAt(e.pos.x,e.pos.z); e.pos.y=f&8?Math.max(fy,lerp(e.pos.y,N.ty,1-Math.exp(-14*dt))):fy;
  e.facing=e.facing+angDiff(e.facing,N.h)*(1-Math.exp(-16*dt));
  const sp=Math.hypot(e.pos.x-ox,e.pos.z-oz)/Math.max(dt,1e-3); N.sp=lerp(N.sp||0,sp,1-Math.exp(-10*dt));
  h.stance=!!(f&(1|2|128));
  if(e.dead){ p.bx=-1.5; }
  else { if(N.sp>0.35){ e.phase+=dt*N.sp*2.4; walkInto(p,e.phase,N.sp>4.5?1.3:clamp(N.sp/3,0.45,1.12)); if(SKEL){ const mv=Math.atan2(e.pos.x-ox,e.pos.z-oz); h.walkDir=Math.abs(angDiff(e.facing,mv))>2.2?-1:1; } }
    if(f&1){ p.aLx=-1.5; p.aLz=-0.15; p.uy=0.12; p.ux=0.1; p.by=-0.06; p.aRx=-0.9; }
    if(f&2){ p.aRx=-2.6; p.aRz=-0.3; p.uy=-0.45; }
    if(f&4){ p.aLx=-1.57; p.aRx=-1.45; p.aRz=0.35; }
    if(f&8){ p.walk=0; p.lL=-1.0; p.lR=-0.6; p.aLx=-1.2; p.aRx=-1.0; } }
  if(N.fm&&!e.dead){ N.mv=null; fistAvatarPose(e,p,dt); }
  if(N.mv&&!e.dead){ const mv=N.mv, M=mv.M; mv.t+=dt; const k=mv.t/mv.dur;
    if(k>=1) N.mv=null;
    else { const hk=M.hk||HITF[M.clip]||0.42;
      if(M.pulses){ const seg=1/M.pulses, i=Math.floor(k/seg), kk=(k-i*seg)/seg; applyDir(p,i%2?'l':'r',swingV(kk,0.45)); }
      else applyDir(p,M.dir,swingV(k,hk));
      if(M.spin){ const u=clamp((k-hk*0.5)/(1-hk*0.5),0,1); AD(p,'bry',-TAU*(1-Math.pow(1-u,2))); }
      if(M.low) AD(p,'by',-0.14*Math.sin(k*Math.PI)); } }
  else if(e.dead) N.mv=null;
  if(N.bow){ const bowOut=!!(f&64); N.bow.visible=bowOut; if(N.wR) N.wR.visible=!bowOut; }
  applyPose(h,p,dt); setFlash(h,e.flash,!e.dead&&e.flash>0.5);
  e.root.position.copy(e.pos); e.root.rotation.y=e.facing; e.root.visible=true;
  if(e.sring){ e.sring.visible=!e.dead; e.sring.position.set(e.pos.x,floorAt(e.pos.x,e.pos.z)+0.07,e.pos.z); }
  // bodies don't pass through each other
  if(!e.dead&&!P.dead&&!P.mounted){ const dx=P.pos.x-e.pos.x, dz=P.pos.z-e.pos.z, d=Math.hypot(dx,dz); if(d<1.0&&d>0.001){ P.pos.x+=dx/d*(1.0-d); P.pos.z+=dz/d*(1.0-d); } } };

// ---------- my state, sent to everyone in the ring ----------
function netFlags(){ let f=0; if(P.block) f|=1; if(P.charging&&P.chargeT>0.12) f|=2; if(P.drawing) f|=4; if(P.air) f|=8; if(P.dead||NET.respawnT>0) f|=16;
  if(G.state!=='play'||document.hidden) f|=32; if(P.archer||P.drawing||P.shootPose>0) f|=64; if(P.lock) f|=128; return f; }
function netSend(force){ const A=NET.arena; if(!A) return; const now=G.clock;
  for(const L of [NET.hs,NET.rs,NET.ar]){ while(L.length&&(now-L[0].t>2.5||L.length>8)) L.shift(); }
  const st={v:1,n:NET.name,c:NET.color,w:NET.lo,sn:P.stance|0,fm:NET.fistState?1:0,fh:NET.fistState||undefined,p:[r2(P.pos.x),r2(P.pos.y),r2(P.pos.z),r2(P.heading),r1(clamp(P.vx||0,-14,14)),r1(clamp(P.vz||0,-14,14))],f:netFlags(),hp:Math.max(0,Math.round(P.hp)),k:NET.kills,d:NET.deaths,
    s:NET.strike,dg:NET.dodgeSeq,hs:NET.hs.map(x=>x.a),rs:NET.rs.map(x=>x.a),ar:NET.ar.map(x=>x.a),ko:NET.ko};
  A.presence(st).catch(()=>{}); NET.dirty=false; }
function netWatchMe(){ // notice my own strikes and rolls so the others can see them
  if(P.strikeT>=0&&!P.art&&(NET.lastT<0||P.strikeT<NET.lastT)){ const nm=P.h.clip&&P.h.clip.name; const i=Math.max(0,NET_CLIPN.indexOf(nm)); NET.strike=[++NET.strikeSeq,i,r2(P.strikeDur||0.46),P.heavyNow?1:0,P.move?P.move.id:'']; NET.dirty=true; }
  NET.lastT=P.strikeT;
  if(P.bashT>0&&!NET.bashOn){ NET.bashOn=true; NET.strike=[++NET.strikeSeq,2,0.62,0,'bash']; NET.dirty=true; } if(!(P.bashT>0)) NET.bashOn=false;
  if(P.art&&!NET.artOn){ NET.artOn=true; NET.strike=[++NET.strikeSeq,1,r2(P.art.dur),1,'art_'+P.art.k]; NET.dirty=true; } if(!P.art) NET.artOn=false;
  if(spPulseT>0){ spPulseT-=1/60; spEl.style.filter='brightness('+(1+spPulseT*2).toFixed(2)+') drop-shadow(0 0 6px #f2c65c)'; } else if(spEl.style.filter) spEl.style.filter='';
  if(P.dodgeAt&&P.dodgeAt!==NET.lastDodge){ NET.lastDodge=P.dodgeAt; NET.dodgeSeq++; NET.dirty=true; }
  if(P.dead&&!NET.wasDead){ NET.wasDead=true; NET.deaths++; NET.koSeq++; const k=NET.killer; NET.ko=[NET.koSeq,k?k.peer:null,k?k.n:'']; NET.respawnT=4.5; NET.dirty=true;
    netOverlay(true,(k?'Тебе здолав '+k.n:'Ти впав')); NET.killer=null; } }
function netRespawn(){ const s=NETA_SPAWN(); P.spirit=Math.floor((P.spirit||0)*0.5); P.art=null; P.move=null; P.bashT=0; P.qsT=0; if(P.kb) P.kb.set(0,0,0); P.dead=false; P.deadT=0; P.hp=100; P.fst=100; P.exh=false; P.flask=P.flaskMax; P.rally=0; P.iframes=2; P.block=false; P.charging=false; P.strikeT=-1; P.hitStun=0; P.guardT=0; P.dodgeT=0; P.lock=null;
  P.pos.set(s.x,floorAt(s.x,s.z),s.z); P.heading=Math.atan2(NETA.x-s.x,NETA.z-s.z); CAM.yaw=P.heading; P.speed=0; P.jv=0; clipOff(P.h); NET.wasDead=false; NET.respawnT=0; netOverlay(false); NET.dirty=true;
  for(let i=0;i<14;i++) smoke.emit(P.pos.x+rand(-0.6,0.6),P.pos.y+0.2,P.pos.z+rand(-0.6,0.6),rand(-1,1),rand(0.4,1.4),rand(-1,1),rand(0.5,1),0.85,0.75,0.55,0); }
function netReadPeers(){ const A=NET.arena; if(!A) return; let list; try{ list=A.peers(); }catch(err){ return; } const seen=new Set();
  for(const pr of list){ if(pr.sameTab){ if(NET.me!==pr.peer){ NET.me=pr.peer; } continue; } if(pr.kind!=='viewer') continue; const st=pr.presence; if(!st||st.v!==1||!Array.isArray(st.p)) continue;
    seen.add(pr.peer); let e=NET.av.get(pr.peer); if(!e){ e=mkAvatar(pr.peer,st); NET.av.set(pr.peer,e); toast(netPeerName(st)+' вийшов на арену'); }
    if(st!==e.net.last){ e.net.last=st; try{ netState(e,st); }catch(err){ console.warn('net state',err); } } }
  for(const [peer,e] of NET.av){ if(!seen.has(peer)){ toast((e.net.n||'Суперник')+' покинув арену',true); dropAvatar(e); NET.av.delete(peer); } } }

// ---------- interface: the lobby, the scoreboard, the death overlay ----------
const netCss=document.createElement('style'); netCss.textContent=
  '.net-on .will,.net-on .army,.net-on #objOpt,.net-on .bar.fr,.net-on .lbl:has(+ .bar.fr){display:none!important}'
 +'.netTag{position:absolute;transform:translate(-50%,-100%);pointer-events:none;text-align:center;white-space:nowrap;font:700 13px/1.2 "Alegreya Sans",system-ui,sans-serif;color:#f6e2b0;text-shadow:0 1px 3px #000,0 0 6px rgba(0,0,0,.8)}'
 +'.netTag s{display:block;text-decoration:none;font:600 10px/1.2 system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;margin-top:1px}'
 +'.netTag i{display:block;width:56px;height:5px;margin:3px auto 0;background:rgba(0,0,0,.55);border:1px solid rgba(255,230,180,.25)}.netTag u{display:block;height:100%;background:linear-gradient(90deg,#7a1a14,#d84a32);transform-origin:left center;text-decoration:none}'
 +'.netTag.afk{opacity:.55}.netTag.dummy{color:#d9c79a;font-weight:600}'
 +'#netBoard{box-sizing:border-box;width:100%;pointer-events:none;background:rgba(20,15,22,.74);border-left:2px solid #c03b2b;padding:6px 12px 7px;font:600 13px/1.45 "Alegreya Sans",system-ui,sans-serif;color:#f2e8d5}'
 +'#netBoard .hd{font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#f2c65c;display:flex;justify-content:space-between;gap:14px}#netBoard .row{display:flex;gap:10px;justify-content:space-between}#netBoard .row b{font-weight:600}#netBoard .row.me b{color:#f2c65c}#netBoard .row span{font-variant-numeric:tabular-nums;color:#c4b293}'
 +'#netBoard .sw{display:inline-block;width:9px;height:9px;margin-right:6px;border-radius:2px;vertical-align:0}'
 +'#netOver{position:fixed;inset:0;z-index:8;display:flex;align-items:center;justify-content:center;pointer-events:none;background:radial-gradient(ellipse at center,rgba(40,8,6,.35),rgba(20,4,3,.75));opacity:0;transition:opacity .5s;text-align:center;color:#f2e8d5}'
 +'#netOver.on{opacity:1}#netOver b{display:block;font:400 clamp(26px,5vw,46px)/1.1 "Ruslan Display",Georgia,serif;letter-spacing:.05em;text-shadow:0 3px 14px #000}#netOver span{display:block;margin-top:8px;font:600 15px "Alegreya Sans",system-ui;letter-spacing:.18em;text-transform:uppercase;color:#f2c65c}'
 +'#arena .weaps{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}#arena .weaps button{text-align:left;background:rgba(20,15,22,.74);border:1px solid rgba(242,198,92,.3);padding:10px 12px;display:grid;gap:3px}#arena .weaps button b{font-size:16px}#arena .weaps button small{color:#c4b293;font-size:13px;line-height:1.3}'
 +'#arena .weaps button[aria-pressed=true]{border-color:#f2c65c;background:rgba(90,60,14,.55);box-shadow:inset 0 0 0 1px #f2c65c}'
 +'#arena{align-items:flex-start}#arena>*{margin-block:auto}#arena .row{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center}#arena label.nm{display:flex;gap:10px;align-items:center;font-size:15px;color:#c4b293}#arena input{font:inherit;font-size:16px;color:#f2e8d5;background:rgba(0,0,0,.35);border:1px solid rgba(242,198,92,.35);padding:7px 10px;width:min(240px,60vw)}'
 +'#arena .cols{display:flex;gap:8px}#arena .cols button{width:30px;height:30px;border:2px solid rgba(255,255,255,.2);border-radius:50%}#arena .cols button[aria-pressed=true]{border-color:#f2c65c;box-shadow:0 0 0 2px rgba(242,198,92,.4)}'
 +'#arena .moves{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:4px 18px;font-size:14px;padding:10px 0;border-top:1px solid rgba(242,198,92,.3);border-bottom:1px solid rgba(242,198,92,.3)}#arena .moves .mh{grid-column:1/-1;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#f2c65c}#arena .moves div{display:flex;gap:6px;align-items:baseline;flex-wrap:wrap;min-width:0}#arena .moves span{color:#c4b293}'
 +'#arena .st{font-size:15px;color:#c4b293;border-left:2px solid #f2c65c;padding-left:12px}#arena .st b{color:#f2e8d5}#netPill{position:fixed;right:16px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:6;pointer-events:none;font:600 12px "Alegreya Sans",system-ui;color:#c4b293;background:rgba(20,15,22,.6);padding:3px 9px;letter-spacing:.06em}';
document.head.appendChild(netCss);
const netBoard=document.createElement('div'); netBoard.id='netBoard'; netBoard.hidden=true; { const rt=document.querySelector('#hud .right'), ob=rt&&rt.querySelector('.objective'); if(ob) ob.after(netBoard); else document.body.appendChild(netBoard); }
const netPill=document.createElement('div'); netPill.id='netPill'; netPill.hidden=true; document.body.appendChild(netPill);
const netOverEl=document.createElement('div'); netOverEl.id='netOver'; netOverEl.innerHTML='<div><b></b><span></span></div>'; document.body.appendChild(netOverEl);
function netOverlay(on,txt){ netOverEl.classList.toggle('on',!!on); if(on){ netOverEl.querySelector('b').textContent=txt||''; } }
const arenaScr=document.createElement('section'); arenaScr.id='arena'; arenaScr.className='screen'; arenaScr.hidden=true;
arenaScr.innerHTML='<div class="panel"><div class="eyebrow">Онлайн · ті, хто грає зараз</div><h2>Арена степу</h2>'
 +'<p>Вийди в коло проти інших гравців, які саме зараз відкрили гру. Обери зброю, ім\'я та колір плаща.</p>'
 +'<div class="st" data-st>Підключення…</div>'
 +'<div class="row"><label class="nm">Ім\'я <input data-name maxlength="18" autocomplete="off" spellcheck="false"></label><div class="cols" data-cols></div></div>'
 +'<div class="weaps" data-weaps></div>'
 +'<div class="actions"><button class="btn" type="button" data-go>До бою</button><button class="btn ghost" type="button" data-spar title="Без навчання: наставник б\'ється одразу">Одразу спаринг</button><button class="btn ghost" type="button" data-back>Назад</button></div>'
 +'<div class="moves fmoves"><div class="mh">Без зброї · кулачний бій, близький до боксу</div>'
 +'<div><kbd>A</kbd> / <kbd>D</kbd><span>вперед і назад по лінії бою, обличчям до суперника; двічі — ривок</span></div>'+'<div><kbd>W</kbd> / <kbd>S</kbd><span>обхід: крок з лінії вглиб або до себе — прямі удари проходять повз, хуки й ноги ловлять</span></div>'
 +'<div><kbd>ЛКМ</kbd> / <kbd>ПКМ</kbd><span>джеб / крос</span></div>'
 +'<div><kbd>Q</kbd>+удар · <kbd>E</kbd>+удар<span>хук · аперкот</span></div>'
 +'<div><kbd>C</kbd>+удар<span>по корпусу: забирає сили</span></div>'
 +'<div><kbd>Shift</kbd>+удар<span>силовий: повільніший, дорожчий, сильніший</span></div>'
 +'<div><kbd>ЛКМ</kbd> → <kbd>ПКМ</kbd><span>серія: друга рука летить, щойно влучила перша — швидше й сильніше</span></div>'
 +'<div><kbd>Пробіл</kbd> · <kbd>C</kbd>+<kbd>Пробіл</kbd><span>блок голови · блок корпусу; вчасний блок відкриває контратаку</span></div>'
 +'<div><kbd>X</kbd> (+<kbd>A</kbd>/<kbd>D</kbd>)<span>нирок: ухил від удару в голову, контратака сильніша</span></div>'
 
 +'<div class="mh">Голова й корпус мають окремі шкали. Удари в корпус забирають сили й повільно відновлюються; потрясіння голови плюс сильний удар — нокаут. Удар, що не дістає, пролітає повз: відходь — і суперник промахнеться.</div>'
 +'<div class="moves wmoves"><div class="mh">Стійки · клавіші 1, 2, 3 або V</div>'
 +'<div><kbd>1</kbd> Рівновага<span>серія з фінішем, найкраще відновлення сил</span></div>'
 +'<div><kbd>2</kbd> Натиск<span>швидкі удари; частина шкоди проходить крізь щит; удари дорожчі, парирувати важче</span></div>'
 +'<div><kbd>3</kbd> Оборона<span>удари з-за щита: на початку замаху щит сам ловить удар спереду; шире вікно парирування, менше шкоди</span></div>'
 +'<div><kbd>1/2/3</kbd> посеред серії<span>серія триває в новій стійці: +15% шкоди й Дух</span></div>'
 +'<div class="mh">Прийоми</div>'
 +'<div><kbd>ЛКМ</kbd> ×3–4<span>серія зі своїм фінішем для кожної зброї</span></div>'
 +'<div><kbd>затисни ЛКМ</kbd><span>важкий удар; довше — нищівний, пробиває блок</span></div>'
 +'<div><kbd>S</kbd>+<kbd>ЛКМ</kbd><span>відскок з ударом</span></div>'
 +'<div><kbd>A</kbd>/<kbd>D</kbd>+<kbd>ЛКМ</kbd><span>обхід збоку з ударом</span></div>'
 +'<div><kbd>C</kbd>, тоді <kbd>ЛКМ</kbd><span>удар з перекату по ногах</span></div>'
 +'<div><kbd>Shift</kbd>+<kbd>ЛКМ</kbd><span>удар з розбігу</span></div>'
 +'<div><kbd>Пробіл</kbd>, тоді <kbd>ЛКМ</kbd><span>удар у стрибку; стрибок рятує від підсічки</span></div>'
 +'<div><kbd>ПКМ</kbd>+<kbd>ЛКМ</kbd><span>швидкий удар з-за щита, не опускаючи його</span></div>'
 +'<div><kbd>ПКМ</kbd> вчасно<span>парирування; потім удар — рипост</span></div>'
 +'<div><kbd>G</kbd><span>удар щитом або поштовх: збиває з ніг, ламає блок</span></div>'
 +'<div><kbd>T</kbd><span>прийом зброї за половину шкали Духу</span></div>'
 +'<div><kbd>затисни ЛКМ</kbd>, тоді <kbd>ПКМ</kbd><span>фінт: скасувати важкий удар і виманити суперника</span></div>'
 +'</div><p class="dim">Бий у ритм: наступний удар серії натискай, коли попередній уже влучив. Натиснув раніше — серія зривається. Дух росте від усього вдалого: влучань, блоків, парирувань, ухилів, перерваних ударів і перемог. Інше: Tab ціль · X кумис · Q лук.</p>'
 +'<p class="dim" data-pc hidden>Арена розрахована на комп\'ютер із клавіатурою й мишею.</p></div>';
document.body.appendChild(arenaScr); screens.arena=arenaScr;
{ const wb=arenaScr.querySelector('[data-weaps]'); for(const k in NET_LO){ const b=document.createElement('button'); b.type='button'; b.dataset.w=k; b.innerHTML='<b></b><small></small>'; b.querySelector('b').textContent=NET_LO[k].name; b.querySelector('small').textContent=NET_LO[k].sub; b.addEventListener('click',()=>{ NET.lo=k; lobbyRender(); }); wb.appendChild(b); }
  const cb=arenaScr.querySelector('[data-cols]'); for(const c of NET_COLS){ const b=document.createElement('button'); b.type='button'; b.style.background=c; b.dataset.c=c; b.setAttribute('aria-label','Колір '+c); b.addEventListener('click',()=>{ NET.color=c; lobbyRender(); }); cb.appendChild(b); }
  const ni=arenaScr.querySelector('[data-name]'); ni.value=NET.name; ni.addEventListener('input',()=>{ NET.name=ni.value.replace(/[\u0000-\u001f]/g,'').slice(0,18); });
  ni.addEventListener('keydown',e=>e.stopPropagation()); ni.addEventListener('keyup',e=>e.stopPropagation());
  arenaScr.querySelector('[data-back]').addEventListener('click',()=>{ showOnly('title'); });
  arenaScr.querySelector('[data-go]').addEventListener('click',netGo);
  arenaScr.querySelector('[data-spar]').addEventListener('click',()=>{ try{ localStorage.setItem(NET.lo==='fist'?'volya_tut_f':'volya_tut_w','1'); }catch(err){} netGo(); }); }
function arenaCount(){ const R=NET.room; if(!R) return {all:0,arena:0}; let all=0,ar=0; try{ for(const p of R.peers()){ if(p.sameTab||p.kind!=='viewer') continue; all++; if(p.presence&&p.presence.m==='arena') ar++; } }catch(err){} return {all,arena:ar}; }
function lobbyRender(){ { const pc=arenaScr.querySelector('[data-pc]'); if(pc) pc.hidden=!isTouch; const fm=arenaScr.querySelector('.fmoves'), wm=arenaScr.querySelector('.wmoves'); if(fm&&wm){ fm.hidden=NET.lo!=='fist'; wm.hidden=NET.lo==='fist'; } } for(const b of arenaScr.querySelectorAll('[data-w]')) b.setAttribute('aria-pressed',String(b.dataset.w===NET.lo)); for(const b of arenaScr.querySelectorAll('[data-c]')) b.setAttribute('aria-pressed',String(b.dataset.c===NET.color));
  const st=arenaScr.querySelector('[data-st]'), c=arenaCount();
  if(NET.status==='ready'){ st.innerHTML=''; const t=document.createElement('span'); t.textContent=c.arena?('Зараз в арені: '):'В арені поки нікого. '; st.appendChild(t);
    if(c.arena){ const b=document.createElement('b'); b.textContent=String(c.arena); st.appendChild(b); }
    st.appendChild(document.createTextNode(c.all?(' · у грі всього: '+c.all+'. '):' Відкрий гру ще в когось (поділись посиланням), і він з\'явиться тут. ')); }
  else if(NET.status==='connecting') st.textContent='Підключення до інших гравців…';
  else st.textContent='Онлайн тут недоступний: відкрий гру на claude.ai, увійшовши в обліковий запис. Поки можна потренуватися з опудалом.';
  arenaScr.querySelector('[data-go]').textContent=NET.status==='ready'?'До бою':'Тренування'; updateTitleBtn(); }
let titleBtn=null;
{ const box=document.querySelector('#title .actions'); if(box){ titleBtn=document.createElement('button'); titleBtn.className='btn'; titleBtn.type='button'; titleBtn.textContent='Онлайн-арена'; titleBtn.style.background='#7a5410';
    titleBtn.addEventListener('click',()=>{ netConnect(); showOnly('arena'); lobbyRender(); }); const sb=document.querySelector('#startBtn'); box.insertBefore(titleBtn,sb&&sb.nextSibling); } }
function updateTitleBtn(){ if(!titleBtn) return; const c=arenaCount(); titleBtn.textContent='Онлайн-арена'+(c.arena?' · '+c.arena+' в бою':''); }
function netConnect(){ if(NET.status!=='idle') return; NET.status='connecting';
  const C=window.claude; if(!C||typeof C.use!=='function'){ NET.status='none'; lobbyRender(); return; }
  C.use('room').then(r=>{ if(!r){ NET.status='none'; lobbyRender(); return; } NET.room=r; NET.status='ready';
    try{ r.onPeers(()=>{ if(!arenaScr.hidden||G.state==='title') lobbyRender(); },()=>{ NET.status='none'; lobbyRender(); }); }catch(err){}
    r.presence({m:G.state==='title'?'title':NET.on?'arena':'story'}).catch(()=>{}); lobbyRender(); }).catch(()=>{ NET.status='none'; lobbyRender(); }); }
setTimeout(netConnect,1500);
try{ if(sessionStorage.getItem('volya_rejoin')){ sessionStorage.removeItem('volya_rejoin'); setTimeout(()=>{ if(G.state==='title'){ netConnect(); showOnly('arena'); lobbyRender(); } },600); } }catch(err){}
{ const sb=document.querySelector('#startBtn'); if(sb) sb.addEventListener('click',()=>{ if(NET.room&&!NET.on) NET.room.presence({m:'story'}).catch(()=>{}); }); }
const netClean=t=>String(t||'').replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff\ue000-\uf8ff]/g,'').slice(0,18);
function netGo(){ if(NET.on) return; NET.name=netClean(NET.name).trim()||'Воїн'; try{ localStorage.setItem('volya_net',JSON.stringify({n:NET.name,c:NET.color,w:NET.lo})); }catch(err){}
  lockMouse(); ac(); if(AC&&AC.state==='suspended') AC.resume(); startWind(); musicInit();
  const go=()=>{ enterArena(); };
  if(NET.room){ arenaScr.querySelector('[data-st]').textContent='Виходимо на арену…'; NET.room.join(NET.lo==='fist'?'volya-fist':'volya-arena').then(a=>{ NET.arena=a; NET.conn=a.connected();
      try{ a.onConnection(c=>{ NET.conn=c; NET.dirty=true; },()=>{ NET.conn=false; }); }catch(err){}
      try{ a.onPeers(()=>{},err=>{ toast('Зв\'язок з ареною втрачено',true); }); }catch(err){}
      NET.room.presence({m:'arena',n:NET.name}).catch(()=>{}); go(); }).catch(err=>{ toast('Не вдалося зайти на арену: '+((err&&err.code)||'помилка')+'. Тренування офлайн',true); go(); }); }
  else go(); }
function enterArena(){ started=true; NET.on=true; window.__volyaArena=true; document.body.classList.add('net-on');
  const L=NET_LO[NET.lo]; G.phase='arena'; G.talk=null; G.cine=null; buildNetArena(); netDummy();
  G.state='play'; showOnly(null); hud.hidden=false; $('#touch').hidden=!isTouch; const kh=$('#keyhint'); kh.hidden=isTouch;
  kh.innerHTML='<span><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd>стійка</span><span><kbd>ЛКМ</kbd>серія, затисни: важкий</span><span><kbd>S</kbd><kbd>A</kbd><kbd>D</kbd>+ЛКМ відскок / обхід</span><span><kbd>ПКМ</kbd>блок / парирування</span><span><kbd>C</kbd>ухил</span><span><kbd>G</kbd>'+(L.bow?'поштовх':'щит')+'</span><span><kbd>T</kbd>прийом</span><span><kbd>Esc</kbd>меню</span>'+(L.bow?'<span><kbd>Q</kbd>лук / клинок</span>':'');
  P.weapon=L.w; P.archer=!!L.bow&&!isTouch; if(ui.archerTag) ui.archerTag.hidden=!P.archer; showWeapon();
  G.dayT=(0.3+((Date.now()/1000)%DAY_LEN)/DAY_LEN*0.45)%1; TOD.cur=G.dayT;
  setObjective(NET.arena?'Онлайн-арена: перемагає той, хто встоїть':'Офлайн-тренування з опудалом',null);
  netRespawn(); P.iframes=1;
  netBoard.hidden=false; netPill.hidden=false; banner('Арена степу',NET.arena?'Tab: обрати суперника. Ніхто не втрутиться':'Інших гравців немає: тренуйся з опудалом',3.2);
  canvas.focus(); netSend(true); }
function netBoardRender(){ const rows=[{n:NET.name,k:NET.kills,d:NET.deaths,c:NET.color,me:true}]; for(const e of NET.av.values()) if(!e.dummy) rows.push({n:e.net.n||'Воїн',k:e.net.k||0,d:e.net.d||0,c:e.net.c,afk:!e.hostile});
  rows.sort((a,b)=>b.k-a.k||a.d-b.d); const html=['<div class="hd"><span>Арена</span><span>перемоги · падіння</span></div>'];
  const esc=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
  for(const r of rows.slice(0,8)) html.push('<div class="row'+(r.me?' me':'')+'"><b><i class="sw" style="background:'+(NET_COLS.includes(r.c)?r.c:'#888')+'"></i>'+esc(r.n)+(r.me?' (ти)':'')+(r.afk?' · пауза':'')+'</b><span>'+r.k+' · '+r.d+'</span></div>');
  const h=html.join(''); if(netBoard._h!==h){ netBoard._h=h; netBoard.innerHTML=h; }
  const ps=NET.arena?(NET.conn?'онлайн · суперників: '+[...NET.av.values()].filter(e=>!e.dummy).length:'з\'єднання…'):'офлайн'; if(netPill._t!==ps){ netPill._t=ps; netPill.textContent=ps; } }
function netTags(){ for(const e of ents){ if(!e.net||!e.tag) continue; const s=toScreen(e.pos.x,e.pos.y+2.35,e.pos.z); const on=G.state==='play'&&s.z<1&&s.nx>-1.1&&s.nx<1.1&&s.ny>-1.1&&s.ny<1.1&&Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<45;
    e.tag.hidden=!on; if(!on) continue; e.tag.style.left=s.x+'px'; e.tag.style.top=s.y+'px'; e.tag.lastChild.firstChild.style.transform='scaleX('+clamp(e.hp/(e.maxHp||100),0,1)+')';
    e.tag.classList.toggle('afk',!e.dummy&&!e.hostile); } }

// ---------- hooks into the game ----------
{ const _sa=spawnArrow; spawnArrow=function(owner,x,y,z,dx,dz,speed,dmg,o){ _sa(owner,x,y,z,dx,dz,speed,dmg,o); if(!NET.on||owner!=='player'||(o&&o.mini)) return;
    const v3=!!(o&&o.v3); NET.ar.push({a:[++NET.arId,r2(x),r2(y),r2(z),r2(dx*speed),r2(v3?(o.vy||0):0),r2(dz*speed),v3?1:0],t:G.clock}); NET.dirty=true; }; }
{ const _u=FEAT.update; FEAT.update=function(dt,real){ _u(dt,real); if(!NET.on) return; updNArrows(dt);
    if(P.kb&&(P.kb.x||P.kb.z)){ P.pos.x+=P.kb.x*dt; P.pos.z+=P.kb.z*dt; P.kb.multiplyScalar(Math.exp(-5*dt)); if(Math.abs(P.kb.x)+Math.abs(P.kb.z)<0.05) P.kb.set(0,0,0); }
    const ox=P.pos.x-NETA.x, oz=P.pos.z-NETA.z, ol=Math.hypot(ox,oz), lim=NETA.R-0.5; if(ol>lim){ P.pos.x=NETA.x+ox/ol*lim; P.pos.z=NETA.z+oz/ol*lim; }
    if(P.mounted) dismountHorse(); }; }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); if(!NET.on) return;
    if(G.state==='play') netWatchMe();
    if(NET.respawnT>0){ NET.respawnT-=real; netOverEl.querySelector('span').textContent='Повернення в коло: '+Math.max(1,Math.ceil(NET.respawnT)); if(NET.respawnT<=0&&G.state==='play') netRespawn(); else if(NET.respawnT<=0) NET.respawnT=0.01; }
    netReadPeers();
    NET.sendT-=real; if(NET.sendT<=0||NET.dirty&&NET.sendT<0.03){ NET.sendT=0.05; netSend(); }
    NET.boardT-=real; if(NET.boardT<=0){ NET.boardT=0.25; netBoardRender(); }
    netTags(); stHudTick(); }; }

// HUD in the ring: stance and the step of the series
const stHud=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;left:16px;bottom:88px;pointer-events:none;z-index:6;font:600 12px/1.35 system-ui,sans-serif;color:#efe2c4;text-shadow:0 1px 3px #000;display:none;align-items:center;gap:8px'; document.body.appendChild(d); return d; })();
function stHudTick(){ const on=NET.on&&G.state==='play'&&!P.dead; stHud.style.display=on?'flex':'none'; if(!on) return; const w=curWeapKey(), ch=chainFor(w)||[], live=G.clock-(P.lastStrikeEnd||-9)<0.6||P.strikeT>=0, step=live?((P.cmb||0)%Math.max(1,ch.length)):0;
  const html='<span style="color:'+STANCE[P.stance|0].col+';letter-spacing:.12em;text-transform:uppercase">'+STANCE[P.stance|0].name+'</span><span style="opacity:.6">1·2·3</span><span>'+ch.map((id,i)=>'<i style="display:inline-block;width:8px;height:8px;margin-right:3px;border-radius:50%;border:1px solid #f2c65c;background:'+(i<step&&live?'#f2c65c':'transparent')+'"></i>').join('')+'</span>';
  if(stHud._h!==html){ stHud._h=html; stHud.innerHTML=html; } }
document.addEventListener('visibilitychange',()=>{ if(NET.on) netSend(true); });
window.addEventListener('keydown',e=>{ if(!NET.on||G.state!=='play'||e.repeat) return; const m=/^Digit([123])$/.exec(e.code); if(!m) return; const want=+m[1]-1; if(P.stance===want) return; P.stance=(want+2)%3; cycleStance(); NET.dirty=true; });
{ const _pz=pause; pause=function(){ _pz(); if(NET.on){ netSend(true); const b=document.querySelector('#netLeave'); if(b) b.hidden=false; } }; }
{ const box=document.querySelector('#pause .actions'); if(box){ const b=document.createElement('button'); b.id='netLeave'; b.className='btn ghost'; b.type='button'; b.textContent='Вийти з арени'; b.hidden=true; b.addEventListener('click',restartAll); box.appendChild(b); } }

NET.dealHit=netDealHit;

// lost graphics: pause the game; when it comes back, rebuild the frame buffers at the lighter quality
window.__volyaPause=()=>{ if(G.state==='play') pause(); };
window.__volyaRestored=()=>{ try{ if(sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map=null; } applyQuality(Math.max(QUAL.level,CTX_FLOOR)); if(composer){ composer.setSize(W,H); finRes(); } renderer.shadowMap.needsUpdate=true; toast('Графіку відновлено, якість знижено, щоб це не повторилось'); }catch(err){ console.warn('restore',err); } };

// shield bash (or a shove, for the archer) against players in the ring
{ const _bi=bashImpact; bashImpact=function(){ if(!NET.on) return _bi(); let tgt=null,bd=2.9;
    for(const e of ents){ if(!e.net||e.dead||!e.hostile) continue; const d=dP(e.pos); if(d<bd&&Math.abs(angDiff(P.heading,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)))<1.0){ bd=d; tgt=e; } }
    if(!tgt){ noise(0.1,300,150,1,0.05); return; } const e=tgt, ux=(e.pos.x-P.pos.x)/(bd||1), uz=(e.pos.z-P.pos.z)/(bd||1);
    FEAT.impact(P.pos.x+ux*0.7,P.pos.y+1.2,P.pos.z+uz*0.7,NET.lo==='bow'?'dust':'wood',{x:ux,z:uz}); pTone('sine',120,60,0.22,0.12); noise(0.16,220,90,1,0.22); G.shake=Math.max(G.shake,0.4); G.hitstop=0.07;
    floatText(e.pos.x,e.pos.y+3,e.pos.z,NET.lo==='bow'?'Поштовх':'Удар щитом','info');
    if(e.dummy) netDummyHit(e,4,P.pos.x,P.pos.z,{}); else { netDealHit(e,5,P.pos.x,P.pos.z,'player',{bash:true}); netSpirit(5); } }; }
// the archer's art: his akinak art works, but the bow is put away first
{ const _wa=weaponArt; weaponArt=function(){ if(NET.on&&P.archer){ P.archer=false; if(P.drawing){ P.drawing=false; aimLine.visible=false; } if(ui.archerTag) ui.archerTag.hidden=true; } _wa(); }; }

if(SHOTS[SHOT]||SHOT==='tour'){ $('#title').hidden=true; }
if(SHOT==='nightpl'){ buildNight(); G.night=true; TOD.cur=0.97; }
G.checkpoint={x:CAMP.x+3,z:CAMP.z+16};
initContest();
// ===================== 36. THE SPARRING MENTOR: a bot with a lesson plan, in place of the straw dummy =====================
const TUT_W=[
  {t:'Підійди й бий <kbd>ЛКМ</kbd>. Влуч у наставника',ev:'hit',n:4,bot:'still'},
  {t:'Серія: тисни <kbd>ЛКМ</kbd> у ритм — наступний удар, коли попередній уже влучив. Доведи серію до фінішу',ev:'fin',n:1,bot:'still'},
  {t:'Затисни <kbd>ЛКМ</kbd> і відпусти — важкий удар',ev:'heavy',n:2,bot:'still'},
  {t:'Наставник атакує. Тримай <kbd>ПКМ</kbd> — блок щитом',ev:'block',n:2,bot:'attack'},
  {t:'Парирування: натисни <kbd>ПКМ</kbd> саме тоді, коли його рука йде вниз',ev:'parry',n:1,bot:'attack'},
  {t:'Після парирування одразу бий <kbd>ЛКМ</kbd> — це рипост, шкода ×1,8',ev:'ripo',n:1,bot:'attack'},
  {t:'Червоний замах <b style="color:#ff6a50">!!</b> пробиває щит. Ухиляйся перекатом <kbd>C</kbd>',ev:'dodge',n:2,bot:'gb'},
  {t:'Наставник сховався за щит. Зламай блок: важкий удар (затисни <kbd>ЛКМ</kbd>) або щит <kbd>G</kbd>',ev:'break',n:1,bot:'block'},
  {t:'Стійки: <kbd>1</kbd> рівновага, <kbd>2</kbd> натиск, <kbd>3</kbd> оборона. Перемкни двічі',ev:'stance',n:2,bot:'still'},
  {t:'Вільний спаринг: поклади наставника',ev:'win',n:1,bot:'free'}];
const TUT_F=[
  {t:'Рух як у файтингу: <kbd>A</kbd>/<kbd>D</kbd> — вперед і назад, двічі — ривок. Підійди до наставника',ev:'walk',n:1,bot:'still'},
  {t:'<kbd>ЛКМ</kbd> — джеб, <kbd>ПКМ</kbd> — крос. Влуч у наставника',ev:'hit',n:4,bot:'still'},
  {t:'Хук: тримай <kbd>Q</kbd> і бий <kbd>ЛКМ</kbd>/<kbd>ПКМ</kbd>',ev:'hook',n:2,bot:'still'},
  {t:'Аперкот: тримай <kbd>E</kbd> і бий',ev:'upper',n:1,bot:'still'},
  {t:'Наставник закрив голову. Бий у корпус: тримай <kbd>C</kbd> і бий',ev:'body',n:2,bot:'block'},
  {t:'Серія: джеб і одразу крос (<kbd>ЛКМ</kbd> → <kbd>ПКМ</kbd>) — друга рука летить, щойно влучила перша',ev:'combo',n:2,bot:'still'},
  {t:'Наставник б\'є. Тримай <kbd>Пробіл</kbd> — блок голови',ev:'block',n:2,bot:'attack'},
  {t:'Нирок: натисни <kbd>X</kbd>, коли кулак уже летить у голову',ev:'dodge',n:1,bot:'attack'},
  {t:'Обхід: <kbd>W</kbd> або <kbd>S</kbd>, коли він б\'є прямим — кулак пройде повз',ev:'side',n:1,bot:'attack'},
  {t:'Ідеальний блок або нирок відкриває контратаку — одразу бий у відповідь',ev:'counter',n:1,bot:'attack'},
  {t:'<kbd>Shift</kbd> + удар — силовий: сильніший, але з\'їдає сили',ev:'power',n:1,bot:'still'},
  {t:'Вільний спаринг: нокаутуй наставника',ev:'win',n:1,bot:'free'}];
const TUT={list:null,i:0,c:0,key:'',done:false,flashT:0,
  start(fist){ this.list=fist?TUT_F:TUT_W; this.key=fist?'volya_tut_f':'volya_tut_w'; this.i=0; this.c=0; let d=false; try{ d=localStorage.getItem(this.key)==='1'; }catch(err){} this.done=d; if(d) this.i=this.list.length; this.render(); },
  mode(){ return (!this.list||this.i>=this.list.length)?'free':this.list[this.i].bot; },
  ev(name){ if(!this.list||this.i>=this.list.length) return; const s=this.list[this.i]; if(s.ev!==name) return; this.c++; this.flashT=0.5;
    if(this.c>=s.n) this.next(); else { tone('sine',880,880,0.08,0.06); this.render(); } },
  next(){ this.i++; this.c=0; tone('sine',660,990,0.18,0.1); edgeFlash('rgba(242,198,92,.45)',0.3);
    if(this.mode()==='free'&&NET.dummy){ NET.dummy.hp=NET.dummy.maxHp; }
    if(this.i>=this.list.length){ this.done=true; try{ localStorage.setItem(this.key,'1'); }catch(err){} banner('Навчання пройдено','Наставник тепер б\'ється на повну',2.8); }
    else if(this.i===this.list.length-1) banner('Останній крок','Вільний спаринг з наставником',2.2);
    this.render(); },
  restart(){ try{ localStorage.removeItem(this.key); }catch(err){} this.done=false; this.i=0; this.c=0; this.render(); toast('Навчання спочатку'); },
  render(){ const el=tutEl; if(!el) return; const L=this.list; if(!L) return;
    const B=NET.dummy&&NET.dummy.bs; const score=B?'<span class="sc">Ти '+B.won+' : '+B.lost+' Наставник</span>':'';
    if(this.i>=L.length){ el.innerHTML='<div class="h">Спаринг з наставником'+score+'</div><div class="t">Б\'ється без підказок: телеграфує замах, ставить блок, карає за помилки.</div><div class="f"><kbd>N</kbd> навчання спочатку</div>'; return; }
    const s=L[this.i]; let dots=''; for(let k=0;k<s.n;k++) dots+='<i'+(k<this.c?' class="on"':'')+'></i>';
    el.innerHTML='<div class="h">Навчання · '+(this.i+1)+' / '+L.length+score+'</div><div class="t">'+s.t+'</div><div class="f"><span class="dots">'+dots+'</span><span><kbd>N</kbd> пропустити крок</span></div>'; } };
const tutEl=(()=>{ const d=document.createElement('div'); d.id='tutPanel'; d.hidden=true; document.body.appendChild(d);
  const st=document.createElement('style'); st.textContent=
   '#tutPanel{position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:min(440px,calc(100vw - 460px));min-width:260px;z-index:7;pointer-events:none;background:rgba(20,15,22,.72);border-top:2px solid #f2c65c;padding:7px 12px 8px;font:600 14px/1.35 "Alegreya Sans",system-ui,sans-serif;color:#f2e8d5;text-shadow:0 1px 2px #000}'
  +'#tutPanel .h{display:flex;justify-content:space-between;gap:10px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#f2c65c}#tutPanel .sc{color:#c4b293;letter-spacing:.06em}'
  +'#tutPanel .t{margin:3px 0 4px;font-size:15px}#tutPanel .f{display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#c4b293}'
  +'#tutPanel kbd{font:700 11px system-ui;padding:1px 5px;border:1px solid rgba(242,198,92,.55);border-radius:3px;background:rgba(0,0,0,.4);color:#f2e8d5}'
  +'#tutPanel .dots i{display:inline-block;width:9px;height:9px;margin-right:4px;border:1px solid #f2c65c;transform:rotate(45deg)}#tutPanel .dots i.on{background:#f2c65c}'
  +'#tutPanel.pulse{border-top-color:#fff}#tutPanel.paused .t{color:#c4b293}';
  document.head.appendChild(st); return d; })();

// the mentor himself: built like any remote fighter, but his "network state" is written here, every frame
netDummy=function(){ if(NET.dummy) return; const x=NETA.x+NETA.R*0.55, z=NETA.z, fist=NET.lo==='fist', lo=NET_LO[NET.lo]&&NET_LO[NET.lo].bow?'akinak':NET.lo;
  const e=mkAvatar('bot',{p:[x,0,z,-Math.PI/2],c:'#5e6e3a',w:lo});
  e.dummy=true; e.bot=true; e.net.n='Наставник'; e.who='Наставник'; e.tag.classList.add('dummy'); e.tag.querySelector('b').textContent='Наставник'; e.tag.querySelector('s').textContent='';
  e.maxHp=fist?100:150; e.hp=e.maxHp; if(fist) e.net.fm=1;
  const w=NET_LO[lo]?NET_LO[lo].w:'akinak';
  e.bs={fist,x,z,home:{x,z},st:'idle',t:0,cd:2,atk:null,block:false,guardT:0,stun:0,seq:0,won:0,lost:0,lastSt:P.stance|0,swingSeen:-1,strafe:1,
    reach:fist?1.7:w==='spear'?2.7:w==='sagaris'?2.25:2.1,ids:fist?null:w==='spear'?['p1','p2']:w==='sagaris'?['s1','s2']:['a1','a2'],paused:false};
  NET.dummy=e; TUT.start(fist); };

function botBusy(){ return [...NET.av.values()].some(x=>!x.dummy&&!x.dead&&x.hostile); }
function botStartAtk(e,mode){ const B=e.bs, tut=mode!=='free';
  if(B.fist){ let id='fj', zone=0;
    if(mode==='free'){ const r=Math.random(); id=r<0.32?'fj':r<0.56?'fc':r<0.72?'fhr':r<0.82?'fhl':r<0.9?'fur':'fj'; zone=r>0.9?1:0; }
    else id=Math.random()<0.5?'fj':'fc';
    const M=FMOVES[id], W=tut?0.75:0.38;
    B.atk={id,M,zone,kick:false,dur:W/M.hk,hk:M.hk,dmg:M.dmg*(tut?0.6:0.85),reach:M.reach,heavy:false,gb:false,hit:false};
    e.net.fmv={M,t:0,dur:B.atk.dur,hk:M.hk,body:zone===1,power:false}; B.st='strike'; B.t=0;
    floatText(e.pos.x,e.pos.y+2.7,e.pos.z,'!','info'); return; }
  const gb=mode==='gb'||(mode==='free'&&Math.random()<0.22), id=B.ids[Math.random()<0.5?0:1], M=MOVES[id];
  B.atk={id,M,gb,heavy:gb,W:gb?(tut?1.0:0.7):(tut?0.8:0.42),dur:0.55,dmg:gb?14:(tut?7:10),reach:B.reach+0.2,hit:false};
  B.st='wind'; B.t=0; floatText(e.pos.x,e.pos.y+2.7,e.pos.z,gb?'!!':'!',gb?'hurt':'info'); if(gb) tone('sawtooth',180,120,0.25,0.06); }
function botDeliver(e){ const B=e.bs, A=B.atk; if(!A||A.hit) return; A.hit=true;
  const dx=P.pos.x-e.pos.x, dz=P.pos.z-e.pos.z, d=Math.hypot(dx,dz);
  if(d>A.reach+(B.fist?0.1:0.4)||P.dead){ floatText(e.pos.x,e.pos.y+2.4,e.pos.z,'Мимо','block'); return; }
  let dmg=A.dmg, fl=0;
  if(B.fist){ fl=512|(A.zone<<10)|(A.kick?16384:0); if(A.zone===0) dmg=Math.min(dmg,Math.max(0,FIST.head-12)); }
  else { fl=(A.heavy?2:0)|(A.gb?4:0); dmg=Math.min(dmg,Math.max(0,(P.hp-10)/1.45)); }
  dmg=Math.round(dmg);
  const n0=NET.rs.length, hp0=P.hp; netTakeHit(e,[++B.seq,NET.me,dmg,fl,r2(e.pos.x),r2(e.pos.z)]); let res='hit';
  if(NET.rs.length>n0){ const r=NET.rs.pop(); NET.rsId--; res=r.a[2]; }
  if(res==='parry'){ B.stun=1.4; B.st='idle'; B.atk=null; e.net.mv=null; floatText(e.pos.x,e.pos.y+3,e.pos.z,'Відкритий!','heavy'); TUT.ev('parry'); }
  else if(res==='block'){ TUT.ev('block'); if(B.fist&&FIST.counterT>0) B.cOpen=G.clock+1; }
  else if(res==='dodge'){ TUT.ev('dodge'); if(B.fist) B.cOpen=G.clock+1.1; }
  // in a free bout, the mentor wins on points before anyone really goes down
  if(TUT.mode()==='free'&&!P.dead&&(B.fist?FIST.head<=14:P.hp<=12)){ B.lost++; banner('Наставник переміг','Відновись — і ще раз',2.2); botReset(e); }
  if(TUT.mode()!=='free'&&!B.fist&&P.hp<40) P.hp=Math.min(100,P.hp+20); }
function botReset(e){ const B=e.bs; e.hp=e.maxHp; B.st='idle'; B.atk=null; B.stun=0; B.cd=2.2; e.net.mv=null; e.net.fmv=null;
  if(B.fist) fistReset(); else { P.hp=100; P.fst=100; } TUT.render(); }
function botDown(e){ const B=e.bs; if(TUT.mode()==='free'){ B.won++; TUT.ev('win'); banner(B.fist?'Нокаут!':'Перемога','Ти поклав наставника',2.4); netSpirit(20); botReset(e); }
  else { e.hp=e.maxHp; floatText(e.pos.x,e.pos.y+3.1,e.pos.z,'Добре б\'єш!','info'); } }
function botInterrupt(e){ const B=e.bs; if(B.st==='wind'||(B.st==='strike'&&B.atk&&!B.atk.hit&&B.t<B.atk.dur*B.atk.hk*0.85)){ B.st='idle'; B.atk=null; e.net.fmv=null; e.net.mv=null; B.stun=0.6; floatText(e.pos.x,e.pos.y+3.3,e.pos.z,'Перервав замах!','info'); netSpirit(6); } }

// the player's weapon on the mentor
function botWeaponHit(e,dmg,fx,fz,proj){ const B=e.bs; proj=proj||{}; const arrow=!!proj.g, heavy=!!proj.heavy, bash=!!proj.bash, M=proj.move||null;
  const a=Math.atan2(fx-e.pos.x,fz-e.pos.z), front=Math.abs(angDiff(e.facing,a))<1.4;
  if(B.block&&front&&!arrow&&B.stun<=0){ const sx=e.pos.x+Math.sin(e.facing)*0.6, sz=e.pos.z+Math.cos(e.facing)*0.6;
    if(heavy||bash||(M&&M.gb)){ B.block=false; B.guardT=0; B.stun=1.0; B.st='idle'; B.atk=null; floatText(e.pos.x,e.pos.y+3,e.pos.z,'Блок зламано!','heavy'); sparkBurst(sx,e.pos.y+1.3,sz,14,1,0.85,0.4,4); sfx.block(); netSpirit(8); TUT.ev('break'); return; }
    floatText(e.pos.x,e.pos.y+2.8,e.pos.z,'Блок','block'); sparkBurst(sx,e.pos.y+1.3,sz,8,0.9,0.9,1,3); sfx.block(); e.flash=0.3; return; }
  let d=Math.round(dmg*(arrow?0.85:1.3)), rip=false;
  if(!arrow&&NET.ripo&&NET.ripo.peer===e.net.peer&&G.clock<NET.ripo.until){ d=Math.round(d*1.8); rip=true; NET.ripo=null; floatText(e.pos.x,e.pos.y+3.3,e.pos.z,'Рипост!','heavy'); }
  botInterrupt(e);
  e.hp-=d; e.flash=1; netSpirit(d*0.6+3); floatText(e.pos.x,e.pos.y+2.6,e.pos.z,String(d),heavy||rip?'heavy':''); sparkBurst(e.pos.x,e.pos.y+1.5,e.pos.z,8,1,0.85,0.5,3); sfx.hit();
  clipOn(e.h,'RecieveHit',{ts:1.6,dur:0.36,fade:0.05});
  TUT.ev('hit'); if(heavy) TUT.ev('heavy'); if(M&&M.fin) TUT.ev('fin'); if(rip) TUT.ev('ripo');
  if(e.hp<=0) botDown(e); }
{ const _ndh=netDummyHit; netDummyHit=function(e,dmg,fx,fz,proj){ if(e.bot) return botWeaponHit(e,dmg,fx,fz,proj); return _ndh(e,dmg,fx,fz,proj); }; }

// the player's fists on the mentor
function botFistHit(o,dmg,A,M,zone){ const B=o.bs, a=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z), front=Math.abs(angDiff(o.facing,a))<1.4;
  if(M.kind==='push'){ const ux=-Math.sin(a), uz=-Math.cos(a); B.x+=ux*1.4; B.z+=uz*1.4; B.stun=0.5; B.block=false; botInterrupt(o); floatText(o.pos.x,o.pos.y+2.8,o.pos.z,'Відштовхнув','info'); fistThud(o,false); return; }
  if(B.block&&front&&zone===0&&B.stun<=0){ floatText(o.pos.x,o.pos.y+2.8,o.pos.z,'Блок','block'); fistThud(o,false); sfx.block(); return; }
  botInterrupt(o);
  const counter=A.counter||(B.cOpen&&G.clock<B.cOpen); if(counter){ dmg*=A.counter?1:1.5; B.cOpen=0; floatText(o.pos.x,o.pos.y+3.2,o.pos.z,'Контратака!','heavy'); }
  const n=Math.round(dmg); o.hp-=n; o.flash=1; floatText(o.pos.x,o.pos.y+2.6,o.pos.z,String(n)+(zone===1?' корпус':zone===2?' нога':''),A.power||M.kind==='high'?'heavy':'');
  clipOn(o.h,'RecieveHit',{ts:1.6,dur:0.36,fade:0.05}); fistThud(o,A.power||M.leg); netSpirit(n*0.6+2);
  if(zone===2){ B.stun=Math.max(B.stun,0.25); }
  TUT.ev('hit'); if(M.kind==='hook') TUT.ev('hook'); if(M.kind==='upper') TUT.ev('upper'); if(zone===1&&M.arm) TUT.ev('body'); if(M.leg) TUT.ev('kick'); if(A.power) TUT.ev('power'); if(counter) TUT.ev('counter');
  if(o.hp<=0) botDown(o); }

// his mind, every frame (before his figure is posed like any remote fighter)
function botTick(e,dt){ const B=e.bs, N=e.net;
  B.paused=botBusy()||G.state!=='play'||P.dead||NET.respawnT>0;
  const mode=B.paused?'still':TUT.mode(), free=mode==='free';
  if(P.stance!==B.lastSt){ B.lastSt=P.stance; if(!B.fist) TUT.ev('stance'); } if(B.fist&&!B.paused&&Math.hypot(P.pos.x-B.x,P.pos.z-B.z)<2.2&&(keys.KeyA||keys.KeyD||FW.dash)) TUT.ev('walk');
  B.t+=dt; B.cd-=dt; if(B.stun>0) B.stun-=dt; if(B.guardT>0) B.guardT-=dt;
  const dx=P.pos.x-B.x, dz=P.pos.z-B.z, d=Math.hypot(dx,dz)||1, ux=dx/d, uz=dz/d;
  let face=Math.atan2(dx,dz), sp=0, mx=0, mz=0;
  if(B.paused){ const hx=B.home.x-B.x, hz=B.home.z-B.z, hd=Math.hypot(hx,hz); if(hd>0.3){ mx=hx/hd; mz=hz/hd; sp=1.8; face=Math.atan2(hx,hz); } B.st='idle'; B.atk=null; B.block=false; }
  else {
    const want=B.fist?1.25:B.reach-0.45;
    if(B.st==='idle'&&B.stun<=0){
      if(d>want+0.3){ mx=ux; mz=uz; sp=free?2.6:1.8; }
      else if(d<want-0.55){ mx=-ux; mz=-uz; sp=1.4; }
      else if(free){ if(Math.random()<dt*0.5) B.strafe=-B.strafe; mx=uz*B.strafe; mz=-ux*B.strafe; sp=0.9; }
      // guard: always in the block lesson; in a free bout he reads your swings
      const pSwing=B.fist?(FIST.act&&FIST.act.M.kind!=='slip'&&FIST.act.t<0.12):(P.strikeT>=0&&P.strikeT<0.1)||(P.charging&&P.chargeT>0.25);
      if(free&&pSwing&&d<3.2&&B.guardT<=0&&Math.random()<(B.fist?0.3:0.35)) B.guardT=B.fist?0.7:0.9;
      if((mode==='attack'||mode==='gb'||free)&&B.cd<=0&&d<want+0.7){ botStartAtk(e,mode); B.guardT=0; } }
    B.block=B.stun<=0&&B.st==='idle'&&(mode==='block'||(free&&B.guardT>0));
    if(B.st==='wind'){ face=Math.atan2(dx,dz); if(B.t>=B.atk.W){ const A=B.atk; B.st='strike'; B.t=0; clipOn(e.h,A.M.clip,{ts:cd(A.M.clip)/A.dur,dur:A.dur}); N.mv={M:A.M,t:0,dur:A.dur}; sfx.swing(); if(A.gb&&B.fist===false){ mx=ux; mz=uz; sp=5; } } }
    else if(B.st==='strike'){ const A=B.atk, hk=B.fist?A.hk:(A.M.hk||HITF[A.M.clip]||0.42);
      if(!B.fist&&B.t<A.dur*hk&&A.gb){ mx=ux; mz=uz; sp=4; }
      if(B.fist&&B.t<A.dur*hk&&d>1.05){ mx=ux; mz=uz; sp=1.6; }   // a boxer's step into the punch — you can still step out
      if(!A.hit&&B.t>=A.dur*hk) botDeliver(e);
      if(B.atk&&B.t>=A.dur){ B.st='recover'; B.t=0; } }
    else if(B.st==='recover'){ if(B.t>=(free?0.45:0.7)){ B.st='idle'; B.atk=null; B.cd=free?0.8+Math.random()*1.4:2.0+Math.random()*0.8; } }
  }
  if(B.stun>0){ sp=0; }
  B.x+=mx*sp*dt; B.z+=mz*sp*dt;
  const cx=B.x-NETA.x, cz=B.z-NETA.z, cr=Math.hypot(cx,cz), R=NETA.R-1.2; if(cr>R){ B.x=NETA.x+cx/cr*R; B.z=NETA.z+cz/cr*R; }
  if(d<0.95&&!B.paused){ B.x-=ux*(0.95-d); B.z-=uz*(0.95-d); }
  if(!free&&!B.paused) e.hp=Math.min(e.maxHp,e.hp+dt*3);
  N.tx=B.x; N.tz=B.z; N.ty=e.pos.y; N.vx=0; N.vz=0; N.h=face; N.at=performance.now();
  N.f=(B.block?1:0)|(B.st==='wind'&&!B.fist?2:0)|(B.stun>0&&!B.fist?0:0);
  // the lesson card
  TUT.flashT=Math.max(0,TUT.flashT-dt); tutEl.classList.toggle('pulse',TUT.flashT>0);
  const show=NET.on&&G.state==='play'; if(tutEl.hidden===show) tutEl.hidden=!show;
  const pz=B.paused&&botBusy(); if(pz!==B.pzShown){ B.pzShown=pz; tutEl.classList.toggle('paused',pz); if(pz) tutEl.innerHTML='<div class="h">Навчання на паузі</div><div class="t">У колі інший боєць — наставник відійшов убік. Бийся!</div>'; else TUT.render(); } }
{ const _ua=NET.updAvatar; NET.updAvatar=function(e,dt){ if(!e.bot) return _ua(e,dt); botTick(e,dt); e.dummy=false; try{ _ua(e,dt); } finally{ e.dummy=true; } }; }
FEAT.TUT=TUT;
window.addEventListener('keydown',ev=>{ if(ev.code!=='KeyN'||ev.repeat||!NET.on||G.state!=='play'||!NET.dummy||!NET.dummy.bot) return; if(TUT.i>=TUT.list.length) TUT.restart(); else TUT.next(); });

// ===================== 37. FIGHTING-GAME FOOTWORK for bare hands: a line between two fighters, steps off it =====================
// A/D walk along the line (toward / away, whichever side of the screen he is on), facing never turns away;
// a double tap is a dash; W/S step off the line (into the screen / toward it): straight blows pass by, hooks and kicks still catch.
const FW={ss:null,dash:null,tap:{},cd:0,evadeUntil:0};
function fwAxis(){ const o=FIST.opp; let ux=Math.sin(P.heading), uz=Math.cos(P.heading);
  if(o){ const dx=o.pos.x-P.pos.x, dz=o.pos.z-P.pos.z, d=Math.hypot(dx,dz); if(d>0.05){ ux=dx/d; uz=dz/d; } }
  let fx=FIST.look.x-FIST.cam.x, fz=FIST.look.z-FIST.cam.z; const fl=Math.hypot(fx,fz); if(fl>0.01){ fx/=fl; fz/=fl; } else { fx=Math.sin(CAM.yaw); fz=Math.cos(CAM.yaw); }
  const rx=-fz, rz=fx, s=(rx*ux+rz*uz)>=0?1:-1;          // +1: he stands to the right of me on screen
  let nx=-uz, nz=ux; if(nx*fx+nz*fz<0){ nx=-nx; nz=-nz; } // n points into the screen
  return {ux,uz,s,nx,nz}; }
{ const _rm=readMove; readMove=function(){ if(!FIST.on||P.mounted||G.state!=='play') return _rm();
    if(FW.ss||FW.dash) return {x:0,z:0,len:0};
    const ax=fwAxis(), a=((keys.KeyD?1:0)-(keys.KeyA?1:0))*ax.s; if(!a) return {x:0,z:0,len:0};
    const k=a>0?1:0.72; return {x:ax.ux*a*k,z:ax.uz*a*k,len:k}; }; }
function fwCost(c){ if(FIST.mode==='duel'){ if(P.fst<c*0.5) return false; P.fst=Math.max(0,P.fst-c); P.fstT=0.5; return true; } if(FIST.sta<c*0.5) return false; FIST.sta=Math.max(0,FIST.sta-c); FIST.staT=0.6; return true; }
function fwSide(dir){ if(FW.ss||FW.dash||FW.cd>0||FIST.stunT>0||P.dead||(FIST.act&&FIST.act.t<FIST.act.dur*0.7)) return;
  if(!fwCost(6)){ floatText(P.pos.x,P.pos.y+2.6,P.pos.z,'Нема сил','block'); return; }
  FW.ss={dir,t:0,dur:0.3}; FW.cd=0.55; FW.evadeUntil=G.clock+0.27; FIST.block=false; P.block=false;
  if(FIST.mode==='duel') P.iframes=Math.max(P.iframes,0.22);
  noise(0.08,500,900,1,0.05); dustAt(P.pos.x,P.pos.z,3,0.6); }
function fwDash(sign){ if(FW.ss||FW.dash||FW.cd>0||FIST.stunT>0||P.dead||(FIST.act&&FIST.act.t<FIST.act.dur*0.7)) return;
  if(!fwCost(sign>0?5:7)) return; FW.dash={sign,t:0,dur:sign>0?0.22:0.26,dist:sign>0?1.1:1.5}; FW.cd=0.45; noise(0.07,600,1100,1,0.05); dustAt(P.pos.x,P.pos.z,3,0.6); }
window.addEventListener('keydown',e=>{ if(!FIST.on||G.state!=='play'||P.mounted||e.repeat) return;
  if(e.code==='KeyW'||e.code==='KeyS'){ fwSide(e.code==='KeyW'?1:-1); return; }
  if(e.code==='KeyA'||e.code==='KeyD'){ const now=G.clock, last=FW.tap[e.code]||-9; FW.tap[e.code]=now;
    if(now-last<0.28){ FW.tap[e.code]=-9; fwDash((e.code==='KeyD'?1:-1)*fwAxis().s); } } },true);
// the step itself, run after the fist pose each frame
{ const _fp=FEAT.footPose; FEAT.footPose=function(p,dt){ _fp(p,dt); if(!FIST.on||P.mounted) return; if(FW.cd>0) FW.cd-=dt;
    const o=FIST.opp; if(o) P.lock=o;
    if(FW.ss){ const S=FW.ss; S.t+=dt; const k=Math.min(1,S.t/S.dur), ax=fwAxis(), v=Math.sin(k*Math.PI)*Math.PI/2*1.5/S.dur;
      P.pos.x+=ax.nx*S.dir*v*dt; P.pos.z+=ax.nz*S.dir*v*dt; p.by=(p.by||0)-0.1*Math.sin(k*Math.PI); p.bz=(p.bz||0)+S.dir*0.08*Math.sin(k*Math.PI); p.lL=-0.35; p.lR=-0.2;
      if(o) P.heading=Math.atan2(o.pos.x-P.pos.x,o.pos.z-P.pos.z); if(k>=1) FW.ss=null; }
    if(FW.dash){ const D=FW.dash; D.t+=dt; const k=Math.min(1,D.t/D.dur), ax=fwAxis(), v=Math.sin(k*Math.PI)*Math.PI/2*D.dist/D.dur;
      P.pos.x+=ax.ux*D.sign*v*dt; P.pos.z+=ax.uz*D.sign*v*dt; p.by=(p.by||0)-0.06*Math.sin(k*Math.PI); p.ux=(p.ux||0)+(D.sign>0?0.12:-0.1)*Math.sin(k*Math.PI); if(k>=1) FW.dash=null; } }; }
// a step off the line beats a straight blow
{ const _ft=fistTakeHit; fistTakeHit=function(att,h){ { const mv=att&&att.net&&att.net.fmv, d=att&&att.pos?Math.hypot(att.pos.x-P.pos.x,att.pos.z-P.pos.z):0; if(mv&&mv.M&&mv.M.reach&&d>mv.M.reach+0.35&&FIST.on&&!P.dead){ floatText(att.pos.x,att.pos.y+2.4,att.pos.z,'Мимо','block'); NET.rs.push({a:[++NET.rsId,att.net.peer,'dodge',0],t:G.clock}); NET.dirty=true; return; } } if(FIST.on&&FIST.mode==='net'&&G.clock<FW.evadeUntil&&!P.dead){ const fl=h[3]|0, kick=!!(fl&16384), push=!!(fl&32768), mv=att&&att.net&&att.net.fmv, kind=mv&&mv.M?mv.M.kind:'jab';
      if(!kick&&!push&&kind!=='hook'){ FIST.counterT=0.8; try{ TUT.ev('side'); }catch(err){} floatText(P.pos.x,P.pos.y+3,P.pos.z,'Обхід! Бий','info'); edgeFlash('rgba(255,255,255,.35)',0.25); netSpirit&&netSpirit(8);
        NET.rs.push({a:[++NET.rsId,att.net.peer,'dodge',0],t:G.clock}); NET.dirty=true; return; } }
    return _ft(att,h); }; }

// ===================== 38. READABLE BLOWS: trails behind fists and feet, weight on impact, knockdowns =====================
FEAT.trails=()=>[...trailOf.values()].map(T=>T.pts.length);
const trailMat=new T3.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T3.AdditiveBlending,depthWrite:false,side:T3.DoubleSide});
const trailOf=new Map(), _tv=new V(), _tt=new V(), _ts=new V();
function mkTrail(){ const N=16, g=new T3.BufferGeometry(); g.setAttribute('position',new T3.BufferAttribute(new Float32Array(N*6),3)); g.setAttribute('color',new T3.BufferAttribute(new Float32Array(N*6),3));
  const idx=[]; for(let i=0;i<N-1;i++){ const a=i*2; idx.push(a,a+1,a+2,a+1,a+3,a+2); } g.setIndex(idx); const m=new T3.Mesh(g,trailMat); m.frustumCulled=false; m.renderOrder=6; m.visible=false; scene.add(m); return {m,g,pts:[],N,col:[1,1,1],w:0.07}; }
function trailPush(holder,on,col,w){ if(!holder) return; let T=trailOf.get(holder); if(!T){ if(!on) return; T=mkTrail(); trailOf.set(holder,T); }
  if(on){ T.col=col; T.w=w; const p=new V(); holder.getWorldPosition(p); const L=T.pts[T.pts.length-1]; if(!L||L.p.distanceToSquared(p)>1e-4) T.pts.push({p,t:G.clock}); if(T.pts.length>T.N) T.pts.shift(); } }
function trailsTick(){ for(const T of trailOf.values()){ while(T.pts.length&&G.clock-T.pts[0].t>0.16) T.pts.shift();
    const n=T.pts.length; if(n<2||!FIST.on){ T.m.visible=false; if(!FIST.on) T.pts.length=0; continue; } T.m.visible=true;
    const pa=T.g.attributes.position.array, ca=T.g.attributes.color.array;
    for(let i=0;i<T.N;i++){ const j=Math.min(i,n-1), P0=T.pts[j].p, f=i<n?clamp(1-(G.clock-T.pts[j].t)/0.16,0,1)*(j/(n-1)):0;
      const a=T.pts[Math.max(0,j-1)].p, b=T.pts[Math.min(n-1,j+1)].p; _tt.subVectors(b,a); _tv.subVectors(camera.position,P0); _ts.crossVectors(_tt,_tv); const sl=_ts.length()||1; _ts.multiplyScalar(T.w*(0.35+0.65*f)/sl);
      pa[i*6]=P0.x+_ts.x; pa[i*6+1]=P0.y+_ts.y; pa[i*6+2]=P0.z+_ts.z; pa[i*6+3]=P0.x-_ts.x; pa[i*6+4]=P0.y-_ts.y; pa[i*6+5]=P0.z-_ts.z;
      const c=f*f*0.95; for(const o of [0,3]){ ca[i*6+o]=T.col[0]*c; ca[i*6+o+1]=T.col[1]*c; ca[i*6+o+2]=T.col[2]*c; } }
    T.g.attributes.position.needsUpdate=true; T.g.attributes.color.needsUpdate=true; } }
function fistTrail(h,act){ if(!h||!h.handL) return; const M=act&&act.M; let limb=null, col=[1,0.88,0.62], w=0.06;
  if(M&&M.kind!=='slip'){ const k=act.t/act.dur, hk=act.hk||M.hk||0.5; if(k>hk*0.4&&k<hk*1.15){ if(M.leg){ limb=h.footR; w=0.1; col=[1,0.78,0.45]; } else if(M.arm) limb=M.arm==='L'?h.handL:h.handR; else if(M.kind==='push'){ limb=h.handR; } if(act.power){ col=[1,0.5,0.18]; w*=1.35; } } }
  for(const x of [h.handL,h.handR,h.footR]) if(x&&x!==limb) trailPush(x,false); if(limb) trailPush(limb,true,col,w); }
// my fighter: trails each frame (and the whole trail system ticks here while the fists are up)
{ const _fp=FEAT.footPose; FEAT.footPose=function(p,dt){ _fp(p,dt); if(!FIST.on||P.mounted) return; const A=FIST.act; fistTrail(P.h,A?{M:A.M,t:A.t,dur:A.dur,hk:A.hk,power:A.power}:null); trailsTick(); }; }
// everyone else in the ring
{ const _fap=fistAvatarPose; fistAvatarPose=function(e,p,dt){ _fap(e,p,dt); const N=e.net; fistTrail(e.h,N&&N.fmv?{M:N.fmv.M,t:N.fmv.t,dur:N.fmv.dur,hk:N.fmv.hk,power:N.fmv.power}:null); }; }
// weight: every landed blow freezes the frame for a breath and shakes the camera a little
{ const _th=fistThud; fistThud=function(o,heavy){ _th(o,heavy); G.hitstop=Math.max(G.hitstop||0,heavy?0.07:0.035); G.shake=Math.max(G.shake||0,heavy?0.3:0.13);
    if(o&&o.pos){ const y=o.pos.y+1.5; sparkBurst(o.pos.x,y,o.pos.z,heavy?16:8,1,0.95,0.8,heavy?4:2.5); } }; }
// the mentor reels back from what lands, and goes down when beaten
{ const _bfh=botFistHit; botFistHit=function(o,dmg,A,M,zone){ const B=o.bs; if(B.downT>0){ floatText(o.pos.x,o.pos.y+2.2,o.pos.z,'Лежачого не б\'ють','block'); return; }
    const hp0=o.hp; _bfh(o,dmg,A,M,zone); const lost=hp0-o.hp; if(lost>0&&o.hp>0&&B.downT<=0){ const a=Math.atan2(o.pos.x-P.pos.x,o.pos.z-P.pos.z), d=0.15+Math.min(0.5,lost*0.03)*(A.power?1.5:1); B.x+=Math.sin(a)*d; B.z+=Math.cos(a)*d; } }; }
{ const _bwh=botWeaponHit; botWeaponHit=function(e,dmg,fx,fz,proj){ if(e.bs.downT>0) return; return _bwh(e,dmg,fx,fz,proj); }; }
{ const _bd=botDown; botDown=function(e){ _bd(e); const B=e.bs; B.downT=2.6; B.stun=2.6; B.st='idle'; B.atk=null; B.block=false; e.net.fmv=null; e.net.mv=null;
    const D=cd('Death'); clipOn(e.h,'Death',{ts:1.25,dur:1.75,freezeAt:D/1.25*0.96,fade:0.05}); G.slow=Math.max(G.slow||0,0.5);
    setTimeout(()=>{ if(e.bs.downT>0) clipOn(e.h,'PickUp',{ts:0.9,dur:cd('PickUp')/0.9,fade:0.15}); },1750); }; }
{ const _bt=botTick; botTick=function(e,dt){ const B=e.bs; if(B.downT>0){ B.downT-=dt; B.stun=Math.max(B.stun,0.2); B.block=false; B.st='idle'; B.atk=null; B.cd=Math.max(B.cd,1.2); } _bt(e,dt); }; }

// ===================== 39. ARMS THAT AIM: two-bone IK for bare-hand fighters (skinned bodies only) =====================
// The fist is given a place to be — by the chin in guard, on the other man's jaw or ribs at the peak of a blow —
// and the shoulder and elbow are solved to put it there; hooks travel round the outside, uppercuts come from below.
const _ik={S:new V(),E:new V(),W:new V(),T:new V(),Pl:new V(),d:new V(),n:new V(),a:new V(),b:new V(),q:new T3.Quaternion(),pq:new T3.Quaternion(),bq:new T3.Quaternion(),hd:new V(),hp:new V(),o:new V(),c:new V(),g:new V()};
function ikRot(bone,from,to){ // turn bone (in world) so that direction `from` becomes `to`
  _ik.q.setFromUnitVectors(from,to); bone.getWorldQuaternion(_ik.bq); _ik.bq.premultiply(_ik.q);
  if(bone.parent){ bone.parent.getWorldQuaternion(_ik.pq); _ik.pq.invert(); bone.quaternion.copy(_ik.pq.multiply(_ik.bq)); } else bone.quaternion.copy(_ik.bq);
  bone.updateMatrixWorld(true); }
function ik2(up,lo,fi,T,poleDir,maxF){ const S=up.getWorldPosition(_ik.S), E=lo.getWorldPosition(_ik.E), W=fi.getWorldPosition(_ik.W);
  const a=S.distanceTo(E), b=E.distanceTo(W); if(a<1e-3||b<1e-3) return;
  _ik.d.subVectors(T,S); let d=_ik.d.length(); if(d<1e-3) return; _ik.d.multiplyScalar(1/d); d=clamp(d,Math.abs(a-b)+0.01,(a+b)*(maxF||1)-0.002);
  const cosA=clamp((a*a+d*d-b*b)/(2*a*d),-1,1), sinA=Math.sqrt(1-cosA*cosA);
  _ik.n.copy(poleDir).addScaledVector(_ik.d,-poleDir.dot(_ik.d)); if(_ik.n.lengthSq()<1e-6) _ik.n.set(0,-1,0); _ik.n.normalize();
  const elbow=_ik.Pl.copy(S).addScaledVector(_ik.d,a*cosA).addScaledVector(_ik.n,a*sinA);
  ikRot(up,_ik.a.subVectors(E,S).normalize(),_ik.b.subVectors(elbow,S).normalize());
  lo.getWorldPosition(_ik.E); fi.getWorldPosition(_ik.W); const tgt=_ik.c.copy(_ik.S).addScaledVector(_ik.d,d);
  ikRot(lo,_ik.a.subVectors(_ik.W,_ik.E).normalize(),_ik.b.subVectors(tgt,_ik.E).normalize()); }
function fistOppOf(e){ // whom this figure is squaring up to
  if(e===P) return FIST.opp||null; let best=null, bd=4.5; const cand=[P]; if(NET.dummy) cand.push(NET.dummy); for(const x of NET.av.values()) cand.push(x); if(D.on&&D.foe) cand.push(D.foe);
  for(const x of cand){ if(!x||x===e||x.dead||!x.pos) continue; const d=Math.hypot(x.pos.x-e.pos.x,x.pos.z-e.pos.z); if(d<bd){ bd=d; best=x; } } return best; }
const bez=(o,a,c,b,t)=>{ const u=1-t; return o.set(a.x*u*u+2*c.x*u*t+b.x*t*t,a.y*u*u+2*c.y*u*t+b.y*t*t,a.z*u*u+2*c.z*u*t+b.z*t*t); };
// smaller, wrapped fists while fighting bare-handed (the model's mitten hands read as paddles)
const wrapGeo=new T3.CylinderGeometry(0.072,0.066,0.1,8,1,true), wrapMat=new T3.MeshStandardMaterial({color:'#e9dfc6',roughness:0.95,side:T3.DoubleSide});
function fistLook(h,on){ h._fs=on; for(const side of ['L','R']){ const B=h.ikB&&h.ikB[side]; if(B){ B[2].scale.setScalar(on&&!h.real?0.74:1); B[2].updateMatrixWorld(true); } }
  if(on&&!h._wraps&&h.handL&&h.handR){ h._wraps=[h.handL,h.handR].map(hd=>{ const m=new T3.Mesh(wrapGeo,wrapMat); m.position.set(0,-0.015,0); m.castShadow=false; hd.add(m); return m; }); }
  if(h._wraps) for(const m of h._wraps) m.visible=on; }
function fistIKSolve(h){ const I=h.ik; h.ik=null; if(!I||!h.ikB) return; if(!h._fs) fistLook(h,true); else for(const side of ['L','R']){ const B=h.ikB[side]; if(B&&!h.real) B[2].scale.setScalar(0.74); } if(h.clip) return; const root=h.root; root.updateMatrixWorld(true);
  const yaw=root.rotation.y, fx=Math.sin(yaw), fz=Math.cos(yaw), rp=root.getWorldPosition(_ik.hp).clone();
  const F=new V(fx,0,fz), Lft=new V(fz,0,-fx); // +Lft: towards the fighter's left hand
  const head=h.headH.getWorldPosition(_ik.hd).clone(), hips=h.hipsH.getWorldPosition(new V());
  const o=I.opp; let oHead=null, oBody=null; if(o&&o.h&&o.h.headH){ oHead=o.h.headH.getWorldPosition(new V()); oHead.y+=0.12; oBody=o.h.hipsH?o.h.hipsH.getWorldPosition(new V()):o.pos.clone(); oBody.y+=0.42; }
  const A=I.act, M=A&&A.M; let k=0,hk=0.5,e=0,wind=0; if(A){ k=clamp(A.t/A.dur,0,1); hk=A.hk||M.hk||0.5; e=k<hk?Math.pow(Math.sin(k/hk*Math.PI/2),1.4):Math.pow(1-(k-hk)/(1-hk),1.2); wind=k<hk*0.6?Math.sin(k/(hk*0.6)*Math.PI):0; }
  for(const side of ['L','R']){ const B=h.ikB[side]; if(!B) continue; const sg=side==='L'?1:-1, lead=side==='L';
    // guard: lead fist out in front of the chin, rear fist tight by the cheek
    const G=_ik.g.copy(head).addScaledVector(F,lead?0.34:0.24).addScaledVector(Lft,sg*(lead?0.1:0.13)); G.y=head.y+(lead?0.06:0.02);
    if(I.rocked){ G.y-=0.18; G.addScaledVector(F,-0.06); }
    let mf=1; const T=_ik.T.copy(G), pole=new V(0,-1,0).addScaledVector(Lft,sg*0.55).addScaledVector(F,-0.25);
    if(I.blk){ if(I.low){ T.copy(hips).addScaledVector(F,0.28).addScaledVector(Lft,sg*0.12); T.y=hips.y+0.32; }
      else { T.copy(head).addScaledVector(F,0.3).addScaledVector(Lft,sg*0.07); T.y=head.y+0.2; pole.set(0,-1,0).addScaledVector(Lft,sg*0.2); } }
    if(M&&!I.blk){ const mine=M.arm===side;
      let X=null; if(mine){ X=(A.body?oBody:oHead); if(!X){ X=head.clone().addScaledVector(F,0.9); if(A.body) X.y=hips.y+0.4; } else X=X.clone(); }
      if(mine&&(M.kind==='jab'||M.kind==='cross')){ T.lerpVectors(G,X,e); pole.set(0,-1,0).addScaledVector(Lft,sg*(0.35+0.4*e)); }
      else if(mine&&M.kind==='hook'){ const C=G.clone().addScaledVector(Lft,sg*0.55).addScaledVector(F,0.05); C.y+=0.04; const t=k<hk?Math.sin(k/hk*Math.PI/2):e; bez(T,G,C,X,t);
        pole.set(0,-0.25,0).addScaledVector(Lft,sg*1).addScaledVector(F,-0.2); mf=1-0.24*e; }
      else if(mine&&M.kind==='upper'){ const C=G.clone().addScaledVector(F,0.12); C.y=hips.y+0.3; const t=k<hk?Math.sin(k/hk*Math.PI/2):e; const Xu=X.clone(); Xu.y-=0.18; bez(T,G,C,Xu,t);
        pole.set(0,-1,0).addScaledVector(F,0.3).addScaledVector(Lft,sg*0.2); mf=1-0.3*e; }
      else if(M.kind==='push'){ const X2=(oBody?oBody.clone():head.clone().addScaledVector(F,0.8)); X2.addScaledVector(Lft,sg*0.15); X2.y+=0.25; T.lerpVectors(G,X2,e); }
      else if(M.leg){ if(side==='R'){ T.copy(hips).addScaledVector(Lft,sg*0.35).addScaledVector(F,-0.2); T.y=hips.y+0.25; T.lerpVectors(G,T,e); } }
      else if(!mine&&e>0){ T.addScaledVector(F,-0.04*e); T.y+=0.03*e; } }   // the other hand stays home, guarding the chin
    ik2(B[0],B[1],B[2],T,pole.normalize(),mf); } }
// ask for IK every frame from the fist poses (player and every other bare-hand figure)
{ const _fp=FEAT.footPose; FEAT.footPose=function(p,dt){ _fp(p,dt); if(!FIST.on||P.mounted||P.dead||!P.h.ikB) return; const A=FIST.act;
    P.h.ik={act:A?{M:A.M,t:A.t,dur:A.dur,hk:A.hk,body:A.body,power:A.power}:null,blk:FIST.block,low:FIST.low,rocked:FIST.head<30,opp:FIST.opp}; }; }
{ const _fap=fistAvatarPose; fistAvatarPose=function(e,p,dt){ _fap(e,p,dt); if(!e.h||!e.h.ikB||e.dead) return; const N=e.net, f=N.f|0;
    e.h.ik={act:N.fmv?{M:N.fmv.M,t:N.fmv.t,dur:N.fmv.dur,hk:N.fmv.hk,body:N.fmv.body,power:N.fmv.power}:null,blk:!!(f&1),low:!!(f&256),rocked:!!(f&512),opp:fistOppOf(e)}; }; }

// ===================== 40. QUIET TELEMETRY: errors and progress go to the site's Google Analytics (no-op elsewhere) =====================
(function(){
  const has=()=>typeof window.gtag==='function';
  let sent=0; const once={};
  function ev(name,params){ if(!has()||sent>40) return; sent++; try{ window.gtag('event',name,params||{}); }catch(e){} }
  function where(){ try{ return {phase:String(G.phase||''),state:String(G.state||''),duel:D&&D.on&&D.cfg?String(D.cfg.key||''):'',arena:!!(NET&&NET.on)}; }catch(e){ return {}; } }
  function errEv(desc){ const k=desc.slice(0,120); if(once[k]) return; once[k]=1; const w=where(); ev('exception',{description:(k+' | '+w.phase+'/'+w.state).slice(0,150),fatal:false}); ev('game_error',Object.assign({msg:k},w)); }
  window.addEventListener('error',e=>{ if(e&&e.message) errEv(String(e.message)+' @'+(e.lineno||0)); });
  try{ const _dw=duelWin; duelWin=function(e){ try{ ev('game_duel',{duel:String(D.cfg&&D.cfg.key||''),result:'win'}); }catch(err){} return _dw.apply(this,arguments); }; }catch(err){}
  try{ const _dl=FEAT.duelLose; FEAT.duelLose=function(){ try{ ev('game_duel',{duel:String(D.cfg&&D.cfg.key||''),result:'lose'}); }catch(err){} return _dl.apply(this,arguments); }; }catch(err){}
  window.addEventListener('unhandledrejection',e=>{ errEv('promise: '+String(e.reason&&e.reason.message||e.reason)); });
  let lastPhase=null, lastState=null, deaths=0, cineT=0, lastT=performance.now();
  setInterval(()=>{ try{
    const now=performance.now(), dt=(now-lastT)/1000; lastT=now;
    if(G.phase!==lastPhase){ lastPhase=G.phase; ev('game_phase',{phase:String(G.phase)}); }
    if(G.state!==lastState){ if(G.state==='dead'){ deaths++; ev('game_death',Object.assign({n:deaths},where())); } if(G.state==='win') ev('game_win',{will:Math.round(P.will||0),deaths}); lastState=G.state; }
    if(!isFinite(P.pos.x)||!isFinite(P.pos.z)) errEv('anomaly: player position NaN');
    if(G.cine&&G.state==='play'&&!document.hidden){ cineT+=dt; if(cineT>90) errEv('anomaly: cutscene stuck'); } else cineT=0;
  }catch(e){} },1000);
})();

// developer handle for the console and automated checks: open the demo with ?debug
if(/[?&]debug\b/.test(location.search)) window.VOLYA_DEBUG={P,G,scene,camera,renderer,CAMP,groundH,SAMPLES,QUAL,REFRESH,DIET,applyQuality,FEAT,TOD,frame,ents,propMake};
/* ======================================================================
   35. FIELD COMBAT: the duel's guard in the whole mission, Arshama as the boss of Part I,
       a death that costs something, fires to rest at on the road, new foes
   ====================================================================== */

// ---------- the guard in the field: block, parry and riposte work against every foe ----------
FEAT.fieldGuard=false;
let fgT=0;
function fieldFoeNear(r){ for(const e of ents){ if(!e.hostile||e.dead||e.champ||e.net) continue; const dx=e.pos.x-P.pos.x, dz=e.pos.z-P.pos.z; if(Math.abs(dx)<r&&Math.abs(dz)<r&&Math.hypot(dx,dz)<r) return true; } return false; }
// the shield shows on the arm whenever a fight is close, as in the duels
{ const _ns=netShield; netShield=function(){ return _ns()||(FEAT.fieldGuard&&!P.mounted&&!P.archer&&curWeapKey()!=='fists'); }; }
function stunnedFoe(r){ let best=null, bd=r; for(const e of ents){ if(!e.hostile||e.dead||e.champ||e.net||!(e.stun>0)) continue; const d=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(d<bd&&Math.abs(angDiff(P.heading,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)))<1.6){ bd=d; best=e; } } return best; }
function fieldRiposte(e){ const base=e.kind==='officer'?34:30;
  const dmg=Math.round(base*curWeap().dmg*STANCE[P.stance].dmg*(G.champBlade&&curWeapKey()==='akinak'?1.25:1));
  P.heading=Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z); G.slow=0.6; G.hitstop=0.12; G.shake=Math.max(G.shake,0.5); sfx.hit(); if(FEAT.heroCrit) FEAT.heroCrit();
  sparkBurst(e.pos.x,e.pos.y+1.6,e.pos.z,20,1,0.6,0.3,6); floatText(e.pos.x,e.pos.y+3.4,e.pos.z,'Рипост','heavy');
  e.vuln=true; damageEnt(e,dmg,P.pos.x,P.pos.z,'player',{heavy:true,guardBreak:true,riposte:true}); e.vuln=false; e.stun=0;
  if(!e.dead){ e.kb.x+=Math.sin(P.heading)*3; e.kb.z+=Math.cos(P.heading)*3; } }
{ const _ad=FEAT.atkDown; FEAT.atkDown=function(){
    if(G.state==='play'&&!P.dead&&!G.duelOn&&!NET.on&&!P.mounted&&P.strikeT<0&&!(P.drinkT>0)&&!(P.hitStun>0)){ const t=stunnedFoe(3.8);
      if(t){ if(dSpend(curWeap().st)){ P.strikeT=0; P.struck=true; P.strikeDur=curWeap().dur; P.strikeCd=P.strikeDur; FEAT.swingArc(true); fieldRiposte(t); } return; } }
    return _ad.apply(this,arguments); }; }

// ---------- new foes ----------
// a wicker pavise (the Persian spara) planted in front of an archer: arrows and blows from the front stick in it
const PAVISES=[];
function makePavise(x,z,face){ const g=new T3.Group(), wick=mat('#8a6a3a'), slat=mat('#5a4228');
  const b=new T3.Mesh(new T3.BoxGeometry(1.25,1.75,0.07),wick); b.position.y=0.88; g.add(b);
  for(let i=0;i<6;i++){ const s=new T3.Mesh(new T3.BoxGeometry(0.035,1.8,0.1),slat); s.position.set(-0.55+i*0.22,0.9,0.01); g.add(s); }
  const st=new T3.Mesh(new T3.CylinderGeometry(0.03,0.03,1.5,4),slat); st.position.set(0,0.62,-0.38); st.rotation.x=0.55; g.add(st);
  g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } });
  g.position.set(x,groundH(x,z),z); g.rotation.y=face; g.rotation.x=-0.12; scene.add(g);
  const ob={x,z,r:0.7}; obstacles.push(ob); const pv={g,ob,x,z,face,down:false}; PAVISES.push(pv); return pv; }
function paviseFall(pv){ if(!pv||pv.down) return; pv.down=true; pv.g.rotation.x=-1.48; pv.g.position.y=groundH(pv.x,pv.z)+0.05; const i=obstacles.indexOf(pv.ob); if(i>=0) obstacles.splice(i,1); noise(0.25,300,120,0.8,0.25); }
function paviseRaise(pv){ if(!pv||!pv.down) return; pv.down=false; pv.g.rotation.x=-0.12; pv.g.position.y=groundH(pv.x,pv.z); if(obstacles.indexOf(pv.ob)<0) obstacles.push(pv.ob); }
const ARCHER_LOOK=Object.assign({},PERS_LOOK,{tunic:'#4d6a3a',hat:'wrap',hatC:'#d6c39a'});
function spawnPaviseArcher(def){ const e=mkEnt('archer',def.x,def.z,def.facing,{hostile:true,hp:25,camp:true,look:ARCHER_LOOK}); e.pavise=def.pav; return e; }
// the officer of the train: a sword, no shield, telegraphed blows; the purple one cannot be blocked, only dodged
const OFFICER_LOOK=Object.assign({},PERS_LOOK,{tunic:'#7a1f2a',hat:'tiara',hatC:'#d8b050',belt:'#e0b04a'});
function spawnOfficer(def){ const e=mkEnt('officer',def.x,def.z,def.facing,{hostile:true,hp:150,camp:true,scale:1.1,look:OFFICER_LOOK,who:'Сотник'}); e.h.handR.add(weaponSword('#c8ccd0','#e0b04a')); e.radius=0.7; return e; }
function officerAI(e,dt){ const p=basePose(); e.flash=Math.max(0,e.flash-dt*7);
  const dx=P.pos.x-e.pos.x, dz=P.pos.z-e.pos.z, dist=Math.hypot(dx,dz)||0.001, toA=Math.atan2(dx,dz), pOk=!P.dead&&G.endT<0; e.t+=dt; e.cd-=dt; let sp=0;
  const active=pOk&&(G.alarm||dist<24);
  if(active&&!G.officerMet){ G.officerMet=true; lines([['Сотник',LINE('field-combat.sotnyk.01'),3.4]]); }
  if(!active){ e.state='idle'; if(e.ring) e.ring.visible=false; const back=Math.hypot(e.post.x-e.pos.x,e.post.z-e.pos.z); if(back>1){ e.facing=turnTo(e.facing,Math.atan2(e.post.x-e.pos.x,e.post.z-e.pos.z),4*dt); sp=2.2; } else e.facing=turnTo(e.facing,e.baseFacing,1.5*dt); }
  else if(e.state==='idle'||e.state==='approach'){ e.facing=turnTo(e.facing,toA,3.5*dt);
    if(dist>3.0){ sp=dist>8?4.2:2.6; e.state='approach'; }
    else if(e.cd<=0){ const r=Math.random(); e.atk=r<0.3?'heavy':r<0.6?'combo':'cut'; e.hits=e.atk==='combo'?2:1; e.state='windup'; e.t=0;
      e.ring.material.color.set(e.atk==='heavy'?'#a040ff':'#ff3a22'); e.ring.visible=true; if(e.atk==='heavy') floatText(e.pos.x,e.pos.y+3.4,e.pos.z,'Не блокувати!','hurt'); }
    else { const side=Math.sin(G.clock*0.7+e.phase)>0?1:-1; e.pos.x+=Math.cos(toA)*side*1.2*dt; e.pos.z-=Math.sin(toA)*side*1.2*dt; e.phase+=dt*2.6; walkInto(p,e.phase,1); } }
  else if(e.state==='windup'){ const W=e.atk==='heavy'?0.95:0.55, k=clamp(e.t/W,0,1); e.facing=turnTo(e.facing,toA,(k<0.7?4:1)*dt);
    p.aRx=lerp(-0.4,e.atk==='heavy'?-3.0:-2.4,k); p.uy=-0.4*k; p.ux=-0.15*k; e.ring.scale.setScalar(3.4*(0.5+0.5*k)); e.ring.material.opacity=0.35+0.6*k;
    if(e.t>=W){ e.state='strike'; e.t=0; e.ring.visible=false; noise(0.14,600,1500,1.1,0.2); const l=e.atk==='heavy'?4.2:2.4; e.kb.x+=Math.sin(e.facing)*l; e.kb.z+=Math.cos(e.facing)*l;
      if(dist<3.9&&Math.abs(angDiff(e.facing,toA))<1.1) hurtPlayer(e.atk==='heavy'?30:17,e.atk==='heavy'?26:14,e.pos.x,e.pos.z,{src:e,unblockable:e.atk==='heavy'}); } }
  else if(e.state==='strike'){ p.aRx=-0.2; p.ux=0.35; p.bz=0.3; if(e.t>=0.28){ e.hits--; if(e.hits>0){ e.state='windup'; e.t=0.15; e.ring.material.color.set('#ff3a22'); e.ring.visible=true; } else { e.state='recover'; e.t=0; } } }
  else if(e.state==='recover'){ p.ux=0.25; p.aRx=-0.3; if(e.t>=(e.atk==='heavy'?1.0:0.7)){ e.state='idle'; e.cd=rand(0.6,1.2); } }
  else e.state='idle';
  if(sp){ e.pos.x+=Math.sin(e.facing)*sp*dt; e.pos.z+=Math.cos(e.facing)*sp*dt; e.phase+=dt*sp*2.2; walkInto(p,e.phase,sp>3.2?1.3:1); }
  e.pos.x+=e.kb.x*dt; e.pos.z+=e.kb.z*dt; e.kb.multiplyScalar(Math.exp(-7*dt)); e.pos.y=floorAt(e.pos.x,e.pos.z);
  if(FEAT.entPose) FEAT.entPose(e,p,dt); applyPose(e.h,p,dt); e.root.position.copy(e.pos); e.root.rotation.y=e.facing; setFlash(e.h,e.flash*0.9,false);
  if(e.ring&&e.ring.visible) e.ring.position.set(e.pos.x,e.pos.y+0.06,e.pos.z); }

// the camp guard as it stands at the start: what a rest at a fire puts back
const GUARDS=[];
for(const e of ents) if(e.camp&&e.hostile&&(e.kind==='spear'||e.kind==='archer')) GUARDS.push({kind:e.kind,x:e.post.x,z:e.post.z,facing:e.baseFacing,hp:e.maxHp,e});
{ const toLook=Math.atan2(LOOK.x-PCAMP.x,LOOK.z-PCAMP.z), fx=Math.sin(toLook), fz=Math.cos(toLook);
  for(const s of [-1,0,1]){ const x=PCAMP.x+fx*22+fz*s*9, z=PCAMP.z+2+fz*22-fx*s*9, pv=makePavise(x,z,toLook);
    const def={kind:'pavise',x:x-fx*1.1,z:z-fz*1.1,facing:toLook,pav:pv}; def.e=spawnPaviseArcher(def); GUARDS.push(def); }
  const od={kind:'officer',x:PCAMP.x,z:PCAMP.z+2,facing:toLook}; od.e=spawnOfficer(od); GUARDS.push(od); }
function respawnGuards(){ let n=0;
  for(const d of GUARDS){ if(d.e&&!d.e.dead&&ents.indexOf(d.e)>=0) continue; if(Math.hypot(d.x-P.pos.x,d.z-P.pos.z)<40) continue;
    if(d.kind==='pavise'){ paviseRaise(d.pav); d.e=spawnPaviseArcher(d); }
    else if(d.kind==='officer') d.e=spawnOfficer(d);
    else d.e=mkEnt(d.kind,d.x,d.z,d.facing,{hostile:true,hp:d.hp,camp:true,look:d.kind==='archer'?ARCHER_LOOK:undefined});
    n++; }
  if(n) toast('Перси виставили нову варту'); }

// pavise blocks from the front; heavy blows stagger the officer; a blow struck during the truce breaks it
{ const _de=damageEnt; damageEnt=function(e,dmg,fx,fz,src,proj){
    if(e&&!e.dead&&e.pavise&&!e.pavise.down&&!e.vuln){ const a=Math.atan2(fx-e.pos.x,fz-e.pos.z);
      if(Math.abs(angDiff(e.pavise.face,a))<1.05){ const pv=e.pavise, sx=pv.x, sz=pv.z;
        if(src==='player'&&proj&&proj.guardBreak&&!proj.g){ pv.hits=(pv.hits||0)+1; if(pv.hits>=2){ paviseFall(pv); floatText(sx,2.4,sz,'Щит повалено','heavy'); G.shake=Math.max(G.shake,0.4); } else floatText(sx,2.4,sz,'Щит тріщить','block'); }
        else floatText(sx,2.4,sz,'Плетений щит','block');
        sfx.block(); sparkBurst(sx,groundH(sx,sz)+1.1,sz,6,0.9,0.8,0.5,3);
        if(src==='player'&&!G.paviseHint){ G.paviseHint=true; bark('Аргіс',LINE('field-combat.arhis.01'),3.5); }
        dmg*=0.08; } }
    if(e&&e.kind==='officer'&&!e.dead&&src==='player'&&proj&&proj.guardBreak&&!proj.riposte&&e.state!=='strike'){ e.stun=Math.max(e.stun||0,0.9); if(e.ring) e.ring.visible=false; e.state='idle'; floatText(e.pos.x,e.pos.y+3.6,e.pos.z,'Похитнувся','info'); }
    if(G.truce&&src==='player'&&e&&e.hostile&&!e.champ) endTruce();
    return _de(e,dmg,fx,fz,src,proj); }; }

// ---------- Arshama: the boss of Part I ----------
// when the fourth wagon burns, the Immortal steps out; the Persians stand back until the duel is over
G.truce=false;
function endTruce(){ if(!G.truce) return; G.truce=false; G.alarm=true; }
function champChallenge(){ const c=DUELS.persian;
  G.phase='champion'; G.truce=true; G.alarm=false;
  for(const e of ents) if(e.hostile&&!e.champ&&!e.dead&&e.kind==='rider'&&e.state!=='flee') e.state='return';
  for(let i=projectiles.length-1;i>=0;i--) if(projectiles[i].owner==='enemy'){ scene.remove(projectiles[i].g); projectiles.splice(i,1); }
  G.checkpoint={x:c.bonfire.x+2,z:c.bonfire.z+1.5};
  banner('Безсмертний виходить','Аршама кличе на двобій. Перси розступаються',4);
  lines([['Аршама',LINE('field-combat.arshama.01'),4.2],['Аргіс',LINE('field-combat.arhis.02'),3.2]]);
  setObjective('Прийми виклик Аршами',{x:c.arena.x,z:c.arena.z}); }
{ const _sr=startRetreat; startRetreat=function(){ if(G.champ&&!G.champ.dead&&!G.champGone&&G.duel!=='won'&&G.phase!=='champion'){ champChallenge(); return; } G.truce=false; return _sr(); }; }

// ---------- a death costs something: Will and arrows stay where Argis fell ----------
const RELIC={g:null,ring:null,x:0,z:0,will:0,arrows:0};
function relicClear(){ if(RELIC.g){ scene.remove(RELIC.g); RELIC.g=null; } if(RELIC.ring){ RELIC.ring.visible=false; } }
function relicDrop(){ const lostOld=!!RELIC.g; relicClear();
  const will=Math.min(12,Math.round(P.will*0.15)), arrows=Math.max(0,P.arrows-6);
  P.will=Math.max(0,P.will-will); P.arrows-=arrows;
  RELIC.x=P.pos.x; RELIC.z=P.pos.z; RELIC.will=will; RELIC.arrows=arrows;
  const y=groundH(RELIC.x,RELIC.z), g=new T3.Mesh(new T3.CylinderGeometry(0.35,0.35,7,12,1,true),new T3.MeshBasicMaterial({color:'#f2c65c',transparent:true,opacity:0.32,blending:T3.AdditiveBlending,depthWrite:false,side:T3.DoubleSide,fog:false}));
  g.position.set(RELIC.x,y+3.5,RELIC.z); g.renderOrder=3; scene.add(g); RELIC.g=g;
  if(!RELIC.ring) RELIC.ring=makeRing('#f2c65c',0.8); RELIC.ring.scale.setScalar(2.2); RELIC.ring.position.set(RELIC.x,y+0.06,RELIC.z); RELIC.ring.visible=true;
  RELIC.msg=(lostOld?'Попередній слід згас. ':'')+'Там, де Аргіс упав, лишилися '+(will?will+' Волі':'')+(will&&arrows?' і ':'')+(arrows?arrows+' стріл':'')+': повернись по них'; }
function relicTake(){ if(!RELIC.g) return; P.will=Math.min(100,P.will+RELIC.will); P.arrows=Math.min(MAXA,P.arrows+RELIC.arrows); relicClear(); sfx.will();
  floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'Повернуто'+(RELIC.will?' · Воля +'+RELIC.will:''),'info'); toast('Аргіс повернув те, що втратив'); }
{ const _sd=showDead; showDead=function(){ if(!NET.on&&!G.duelOn&&G.state==='play'&&!G.night) relicDrop(); return _sd(); }; }
{ const _rs=respawn; respawn=function(){ const r=_rs(); if(RELIC.msg){ toast(RELIC.msg); RELIC.msg=null; } return r; }; }

// ---------- fires to rest at on the road; a rest during the raid puts the camp guard back ----------
FEAT.extraRests=[{x:LOOK.x+9,z:LOOK.z-12},{x:-44,z:-34}];
for(const b of FEAT.extraRests) addFire(b.x,b.z,0.35,{pit:true});
{ const _ra=restAt; restAt=function(b){ const calm=!ents.some(e=>e.hostile&&!e.dead&&Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<30&&!e.champ);
    _ra(b); if(calm&&(G.phase==='raid'||G.phase==='champion')) setTimeout(respawnGuards,900); }; }

// ---------- per frame ----------
{ const _ue=updateEnt; updateEnt=function(e,dt){
    if(G.truce&&e.hostile&&!e.champ&&!e.dead&&!e.net&&e.kind!=='rider'&&!e.down){ FEAT.spectate(e,dt); return; }
    if(e.kind==='officer'&&!e.dead&&!e.down&&!G.duelOn&&!(e.stun>0)&&!e.net){ officerAI(e,dt); return; }
    return _ue(e,dt); }; }
function fieldTick(dt){
  fgT-=dt; if(fgT<=0){ fgT=0.2; FEAT.fieldGuard=G.state==='play'&&!P.mounted&&!G.duelOn&&!NET.on&&fieldFoeNear(14);
    if(FEAT.fieldGuard&&!G.fieldHint){ G.fieldHint=true; toast(isTouch?'Бій зблизька: блок, вчасно — парирування, тоді удар — рипост':'ПКМ — блок, вчасно — парирування, тоді ЛКМ — рипост. Фіолетове коло не блокується: C — ухил'); } }
  if(!FEAT.fieldGuard&&P.block&&!G.duelOn&&!NET.on) P.block=false;
  for(const e of ents) if(e.H&&e.stun>0) e.stun-=dt;
  if(G.phase==='champion'&&G.duel==='won'&&!G.champDone){ G.champDone=true; setTimeout(()=>{ if(G.phase==='champion'){ lines([['Аргіс',LINE('field-combat.arhis.03'),3.4]]); startRetreat(); } },3200); }
  if(RELIC.g){ RELIC.g.material.opacity=0.24+0.1*Math.sin(G.clock*3); if(!P.dead&&Math.hypot(P.pos.x-RELIC.x,P.pos.z-RELIC.z)<2.4) relicTake(); }
  // the guard dogs of the night raid wake when someone comes close, bark and raise the sentries' suspicion
  if(G.night&&!NIGHT.alarmed&&NIGHT.dogs) for(const d of NIGHT.dogs){ d.barkCd=(d.barkCd||0)-dt;
    const dd=Math.hypot(d.pos.x-P.pos.x,d.pos.z-P.pos.z), R=P.mounted?11:5.5;
    if(dd<R&&d.barkCd<=0){ d.barkCd=3; d.lie=false; d.barkT=1.0; d.chase=2.5; G.sus=Math.min(1,G.sus+(d.woke?0.25:0.3)); d.woke=true;
      floatText(d.pos.x,groundH(d.pos.x,d.pos.z)+1.4,d.pos.z,'Гав!','hurt'); noise(0.09,420,900,1.4,0.22); setTimeout(()=>noise(0.08,400,850,1.4,0.18),180);
      if(!G.dogHint){ G.dogHint=true; bark('Аргіс',LINE('field-combat.arhis.04'),3.2); } } }
}
{ const _fu=FEAT.update; FEAT.update=function(dt,real){ _fu(dt,real); fieldTick(dt); }; }
/* ======================================================================
   36. COMBAT FLOW: fair fights in the field and controls that forgive a press made a moment early
   - attack tokens: no more than two foes swing at Argis at once (one when he is badly hurt), the rest keep their distance
   - a blow wound up off screen shows at the screen's edge, purple when it cannot be blocked
   - a dodge or a block pressed while a blow is still committed is remembered and happens as soon as it can
   - a dodge through a blow at the last moment: stamina back, a breath of slow time and a stronger counter
   - when the locked-on foe falls, the lock moves to the next one close by
   ====================================================================== */
const CF={max:2, near:9, t:-1, n:0, pdT:-9, pdShown:false};
const CF_MELEE={spear:1,sentry:1,officer:1};
const cfFight=()=>G.state==='play'&&!P.dead&&!P.mounted&&!G.duelOn&&!NET.on;
const cfSwinging=e=>e.state==='windup'||e.state==='strike';

// ---------- attack tokens ----------
// counted once per frame; a foe that starts its wind-up during the frame takes a token at once
function cfBusy(){ if(CF.t===G.time) return CF.n; CF.t=G.time; let n=0;
  for(const e of ents){ if(!e.hostile||e.dead||!CF_MELEE[e.kind]||!cfSwinging(e)) continue; if(Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<CF.near) n++; }
  CF.n=n; return n; }
{ const _ue=updateEnt; updateEnt=function(e,dt){
    const gate=e&&CF_MELEE[e.kind]&&e.hostile&&!e.dead&&!e.down&&!(e.stun>0)&&cfFight()&&!cfSwinging(e)&&Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<CF.near;
    if(gate){ const max=P.hp<35?1:CF.max; if(cfBusy()>=max&&e.cd<0.25) e.cd=0.25+Math.random()*0.35; }
    const was=e&&e.state; const r=_ue(e,dt);
    if(gate&&was!=='windup'&&e.state==='windup'){ cfBusy(); CF.n++; }
    return r; }; }

// ---------- off-screen wind-ups at the screen's edge ----------
{ const st=document.createElement('style');
  st.textContent='.ind.atk{border-bottom-color:#ff3a22;border-left-width:11px;border-right-width:11px;border-bottom-width:20px;margin:-10px 0 0 -11px;animation:cfPulse .22s ease-in-out infinite alternate}'+
    '.ind.atk.unb{border-bottom-color:#b050ff}@keyframes cfPulse{from{opacity:.55}to{opacity:1}}';
  document.head.appendChild(st); }
{ const _hud=updateHUD; updateHUD=function(){ _hud();
    for(const e of ents){ if(!e.ind) continue; const atk=e.hostile&&!e.dead&&e.state==='windup'&&(CF_MELEE[e.kind]||e.kind==='rider')&&Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<12;
      if(!atk){ if(e.ind.classList.contains('atk')) e.ind.classList.remove('atk','unb'); continue; }
      const s=toScreen(e.pos.x,e.pos.y+(e.kind==='rider'?3.4:2.7),e.pos.z), on=s.z<1&&s.nx>-1&&s.nx<1&&s.ny>-1&&s.ny<1;
      if(on){ if(e.ind.classList.contains('atk')){ e.ind.classList.remove('atk','unb'); e.ind.hidden=true; } continue; }
      const q=edgePoint(s); e.ind.hidden=false; e.ind.classList.add('atk'); e.ind.classList.toggle('unb',e.kind==='officer'&&e.atk==='heavy');
      e.ind.style.left=q.x+'px'; e.ind.style.top=q.y+'px'; e.ind.style.transform='rotate('+q.rot+'rad)'; } }; }

// ---------- input buffer: dodge and block ----------
{ const _dg=FEAT.dodge; FEAT.dodge=function(){ const a0=P.dodgeAt, q0=P.qsAt; const r=_dg.apply(this,arguments);
    const done=P.dodgeAt!==a0||P.qsAt!==q0;
    // remember a press that came while a blow was still committed or the last roll had not finished
    P.dodgeBuf=(!done&&!P.cfRetry&&G.state==='play'&&!P.dead&&!P.mounted&&(P.strikeT>=0||P.dodgeCd>0||(P.qsCd||0)>0||P.hitStun>0))?G.clock:0;
    return r; }; }
{ const _bd=FEAT.blockDown; FEAT.blockDown=function(){ const r=_bd.apply(this,arguments);
    P.blkPend=!P.block&&!P.cfRetry&&P.strikeT>=0&&!P.mounted&&!P.exh&&(G.duelOn||NET.on||FEAT.fieldGuard);
    return r; }; }
function cfRetry(fn){ P.cfRetry=true; try{ fn(); }finally{ P.cfRetry=false; } }
function cfBufferTick(){
  if(P.dodgeBuf){ const k=P.strikeT>=0?P.strikeT/(P.strikeDur||0.35):1;
    if(G.clock-P.dodgeBuf>0.3||P.dead||P.mounted||G.state!=='play') P.dodgeBuf=0;
    else if(k>=0.55&&P.dodgeCd<=0&&!((P.qsCd||0)>0)&&!(P.hitStun>0)){ P.dodgeBuf=0; cfRetry(()=>FEAT.dodge()); } }
  if(P.blkPend){ const k=P.strikeT>=0?P.strikeT/(P.strikeDur||0.35):1;
    if(!P.blockHeld||P.dead||P.mounted||G.state!=='play') P.blkPend=false;
    else if(k>=0.6){ P.blkPend=false; cfRetry(()=>FEAT.blockDown()); } } }

// ---------- a dodge at the last moment ----------
{ const _hp=hurtPlayer; hurtPlayer=function(dmg,fear,fx,fz,o){
    if(P.iframes>0&&o&&o.src&&!o.arrow&&cfFight()&&G.endT<0&&G.clock-(P.dodgeAt||-9)<0.45&&G.clock-CF.pdT>0.8){
      CF.pdT=G.clock; CF.pdShown=false; P.fst=Math.min(100,P.fst+20); if(P.exh&&P.fst>=30) P.exh=false;
      G.slow=Math.max(G.slow,0.35); floatText(P.pos.x,P.pos.y+3.1,P.pos.z,'Вчасний ухил','heavy'); tone('sine',760,1180,0.14,0.06);
      for(let i=0;i<8;i++) sparks.emit(P.pos.x+rand(-0.4,0.4),P.pos.y+rand(0.6,1.8),P.pos.z+rand(-0.4,0.4),rand(-1,1),rand(0.4,1.2),rand(-1,1),0.35,1,0.9,0.6,0);
      if(!G.pdHint){ G.pdHint=true; toast('Вчасний ухил: сили повертаються, а наступний удар протягом секунди б\'є сильніше'); } }
    return _hp.apply(this,arguments); }; }
{ const _sm=FEAT.strikeMul; FEAT.strikeMul=function(){ let m=_sm.apply(this,arguments);
    if(cfFight()&&G.clock-CF.pdT<1.0){ m*=1.3; if(!CF.pdShown){ CF.pdShown=true; floatText(P.pos.x,P.pos.y+3.4,P.pos.z,'Контрудар','heavy'); } }
    return m; }; }

// ---------- the lock moves on when its foe falls ----------
{ const _cu=FEAT.coreUpdate; FEAT.coreUpdate=function(dt,real){ const prev=P.lock; _cu(dt,real);
    if(prev&&prev.dead&&!P.lock&&!P.mounted&&!D.on&&G.state==='play'){ let best=null,bs=1e9;
      for(const e of ents){ if(!e.hostile||e.dead||e===prev) continue; const d=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(d>12) continue;
        const s=d+Math.abs(angDiff(P.heading,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)))*4; if(s<bs){ bs=s; best=e; } }
      if(best){ P.lock=best; tone('sine',900,1200,0.06,0.04); } } }; }

{ const _fu=FEAT.update; FEAT.update=function(dt,real){ _fu(dt,real); cfBufferTick(); }; }
/* ======================================================================
   37. VISUAL POLISH: a cleaner picture, small dust, a clock that does not sit on the buttons
   ====================================================================== */

// ---------- grading: the final pass lifted the shadows by 7 % and brightened everything again on top,
// so the darkest pixel of a sunny scene sat at a third of white and the steppe looked washed out ----------
if(FIN){ const m=FIN.material; let fs=m.fragmentShader;
  fs=fs.replace('c=c+(0.07-c*0.07)*(1.-smoothstep(0.,0.35,l));','c=c+(0.025-c*0.025)*(1.-smoothstep(0.,0.35,l));')
       .replace('c=pow(c,vec3(0.94))*1.04;','c=pow(c,vec3(0.98))*1.02;')
       .replace('c=mix(vec3(l),c,uSat);','c=mix(vec3(l),c,uSat*1.03);');
  if(fs!==m.fragmentShader){ m.fragmentShader=fs; m.needsUpdate=true; } }

// ---------- ground dust: its own small particles ----------
// rolls, steps, falls and hooves used the chimney smoke, whose every puff is 6.5 m wide: near the camera a dodge
// became a flat wall of dust that hid Argis. Short-lived puffs close to the ground now go to a 2 m system.
const dust=PSys(isTouch?260:420,2.0,false,0.34);
{ const _emit=smoke.emit; smoke.emit=function(x,y,z,vx,vy,vz,life){
    if(life<=2.2&&y-groundH(x,z)<1.6) return dust.emit.apply(dust,arguments);
    return _emit.apply(this,arguments); }; }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); dust.update(real); }; }

// ---------- the time of day sits beside the sound and pause buttons instead of on top of them ----------
{ const corner=document.querySelector('#hud .corner'); if(corner&&clockEl){
    const st=document.createElement('style'); st.textContent='#hud .corner .clock{align-self:center;padding:0 4px;font:600 12px/1 var(--body);letter-spacing:.08em;text-transform:uppercase;color:var(--muted);text-shadow:0 1px 3px #000}#hud .corner .clock:empty{display:none}';
    document.head.appendChild(st); clockEl.removeAttribute('style'); clockEl.className='clock'; corner.insertBefore(clockEl,corner.firstChild); } }
/* ======================================================================
   38. KEEPERS OF MEMORY: three people in the camp who tell the history of the Scythians after Herodotus (Histories, book IV).
   Kleon, a young Hellene from Olbia, stands marked in the camp; grandmother Ata by the felt-makers and grandfather Orik
   by the sanctuary of Ares are not marked, Argis has to come across them.
   The player types a question in his own words; the answer is picked from the keeper's stories by the words in it
   (word stems, so «скіфів», «скіфам» and «скіфський» all find «скіф»). Each answer carries its chapter of Herodotus.
   loreAnswer() is the one place that turns a question into a reply: a language model can be put there later,
   fed with the passages it finds.
   ====================================================================== */
const LORE={open:null,seen:{},asked:{},last:null,busy:false};
try{ const s=JSON.parse(localStorage.getItem('volya_lore')||'{}')||{}; LORE.seen=s.seen||{}; LORE.asked=s.asked||{}; }catch(err){}
function loreSave(){ try{ localStorage.setItem('volya_lore',JSON.stringify({seen:LORE.seen,asked:LORE.asked})); }catch(err){} }

// ---------- what they know ----------
// k: word stems (a leading = means the whole word); q: the question offered as a hint; a: the answer; more: told on «а далі?»
const KEEPERS=[
 {id:'kleon',who:'Клеон з Ольвії',stranger:'Клеон з Ольвії',role:'молодий еллін, збирач оповідей',short:'Клеон',secret:false,
  look:{tunic:'#e8e0cc',pants:'#8a6a4a',skin:'#e0b48e',hat:'wrap',hatC:'#3a5a8a',belt:'#b08a3a'},job:'watch',
  place:()=>CC(9.5,-6.5),
  hello:'Хайре, Аргісе! Так у нас в Ольвії вітаються. Я Клеон, записую, що скіфи розповідають про себе, і порівнюю з тим, що кажуть еллінські купці. Питай мене про що хочеш: звідки ви взялися, хто жив тут до вас, які народи сидять на північ, про ріки чи про перського царя.',
  again:'О, знову ти. Питай, мій віск ще не застиг.',
  dunno:['Про це мені ніхто не розповідав. А я записую лише те, що чув сам.','Ні, такого в моїх табличках немає. Може, спитаєш інакше?','Цього я не знаю, Аргісе. Я тут гість, а не мудрець.'],
  bye:'Хай боги бережуть твою дорогу. Якщо почуєш щось цікаве, розкажи мені.',
  topics:[
   {id:'origin',k:['походж','звідк','=звідки','предк','перш','виник','почат','як з\'явил','взялис','родовід'],q:'Звідки взялися скіфи?',src:'Геродот, IV.5–12',
    a:'Я чув три розповіді. Скіфи кажуть, що першою людиною на цій тоді безлюдній землі був Таргітай, син Зевса й доньки ріки Борисфен, і що від нього до походу Дарія минуло не більше тисячі років. Еллінам на Понті більше до вподоби історія про Геракла і змієногу діву. А третя, якій я вірю найбільше: скіфи-кочовики жили в Азії, масагети витіснили їх війною, і вони, перейшовши Аракс, прийшли в кіммерійську землю.',
    more:'Є й четверта, від поета Арістея з Проконнеса: ісседони витіснили скіфів, а самих ісседонів витіснили аримаспи. Та Арістей сам признається, що далі ісседонів не бував, а решту знає з чужих слів.'},
   {id:'targitai',k:['таргіта','ліпокс','арпокс','колакс','сколот','плуг','ярм','золот','паралат','авхат','катіар','трасп'],q:'Що за золоті дари впали з неба?',src:'Геродот, IV.5–7',
    a:'Ти, певно, чув це від Ойора. У Таргітая було троє синів: Ліпоксай, Арпоксай і наймолодший Колаксай. За них із неба впали золоті речі: плуг із ярмом, сокира й чаша. Старші брати підходили, і золото спалахувало вогнем. Коли ж підійшов наймолодший, вогонь згас, і він забрав дари. Тому старші віддали йому все царство.',
    more:'Від Ліпоксая, кажуть, пішли авхати, від Арпоксая катіари й траспії, а від Колаксая паралати, царський рід. Усі разом ви звете себе сколотами, а «скіфами» вас назвали ми, елліни. Царі щороку шанують те золото жертвами, а хто на святі засне під відкритим небом біля нього, той, кажуть, не доживе до кінця року.'},
   {id:'heracles',k:['геракл','змієн','змій','діва','гілея','агатирс','гелон','=скіф','пояс','лук'],q:'Яку історію розповідають про скіфів елліни?',src:'Геродот, IV.8–10',
    a:'Еллінам на Понті до вподоби інша історія. Геракл гнав биків Геріона і прийшов у ці землі. Поки він спав, зникли його коні. Шукаючи їх, він дійшов до Гілеї і знайшов у печері діву, наполовину жінку, а від стегон змію. Вона повернула коней, але спершу народила йому трьох синів.',
    more:'Ідучи, Геракл лишив їй лук і пояс із золотою чашею на пряжці. Він сказав, що в цій землі має лишитися той із синів, хто натягне лук і так підпережеться. Агатирс і Гелон не впоралися й пішли геть, а наймолодший, Скіф, зумів. Від нього, кажуть, пішли всі скіфські царі, і через це скіфи досі носять чашу на поясі.'},
   {id:'cimmer',k:['кіммер','до вас','до скіфів','раніше жив','тірас','дністер'],q:'Хто жив тут до скіфів?',src:'Геродот, IV.11–12',
    a:'До вас тут жили кіммерійці. Коли прийшли скіфи, народ хотів піти без бою, а царі хотіли битися за землю. Ніхто не поступився: царі поділилися на два рівні загони й повбивали одне одного. Народ поховав їх біля ріки Тірас, і ту могилу показують досі. А тоді кіммерійці пішли в Азію.',
    more:'Від них лишилися назви: Кіммерійські мури, Кіммерійська переправа і Кіммерійський Боспор, протока до Меотійського озера.'},
   {id:'peoples',k:['народ','сусід','плем','каліпід','алазон','оруч','хлібороб','кочов','царськ','хто живе','хто жив'],q:'Які народи живуть у Скіфії?',src:'Геродот, IV.17–20',
    a:'Якщо йти від нашої Ольвії вглиб, спершу живуть каліпіди, яких звуть еллінськими скіфами, далі алазони. Вони сіють і їдять хліб, цибулю, часник, сочевицю й просо. Над ними сидять скіфи-орачі, що сіють хліб на продаж. На схід за Пантікапом кочують скіфи-кочовики, що не сіють і не орють. А за Герросом живуть царські скіфи, найхоробріші й найчисленніші. Інших скіфів вони вважають своїми рабами.',
    more:'Північніше, за Танаїсом, уже не Скіфія: там живуть савромати, а над ними будини, народ блакитноокий і рудий. Серед будинів стоїть дерев\'яне місто Гелон. Є й андрофаги, єдині тут, хто їсть людей, і меланхлени, що ходять у чорному.'},
   {id:'far',k:['аргіпп','лис','ісседон','аримасп','край світ','далек','на схід','за горам'],q:'Що лежить на краю світу?',src:'Геродот, IV.13, 23–27',
    a:'Далеко на схід, під високими горами, живуть аргіппеї. Кажуть, вони всі лисі від народження, і чоловіки, і жінки, а живуть під деревами, взимку обтягнутими повстю. Ще далі ісседони. А про те, що за ними, кажуть самі ісседони: там живуть одноокі люди й грифи, що стережуть золото.',
    more:'Скіфи переказують це від ісседонів, а ми, елліни, від скіфів. Я записую, але не певен, що бувають люди з одним оком.'},
   {id:'rivers',k:['ріка','рік','річк','борисфен','дніпр','істр','дунай','гіпаніс','=буг','танаїс','=дон','пантікап','риб','вод'],q:'Які ріки течуть Скіфією?',src:'Геродот, IV.47–53',
    a:'Скіфія рівна, багата травою й водою, і рік тут майже як каналів у Єгипті. Найбільша з них Істр, далі Тірас, Гіпаніс, Борисфен, Пантікап, Гіпакіріс, Геррос і Танаїс. Найщедріший Борисфен: після Нілу немає ріки, що дає стільки. На його берегах найкращі пасовища, у ньому багато доброї риби, вода найсолодша, а хліб родить найкращий.',
    more:'У гирлі Борисфену сама собою осідає сіль, і там ловлять великих риб без кісток для засолювання. Звідки він тече, не знає ніхто.'},
   {id:'olbia',k:['ольві','еллін','грек','торг','купц','вино','амфор','борисфеніт','місто','міста'],q:'Що таке Ольвія?',src:'Геродот, IV.17–18; археологія',
    a:'Ольвія, моє місто, стоїть там, де Гіпаніс зливається з Борисфеном. Ми звемо себе ольвіополітами, а скіфи звуть нас борисфенітами. Ваші люди везуть до нас зерно, шкури, мед і віск, а від нас беруть вино, олію й мальований посуд. Ті амфори, що ти бачиш у таборі, приїхали звідти.'},
   {id:'anacharsis',k:['анахарс','мудр','савлі','кізик','чужі звича','чужих звича','звича'],q:'Чи був у скіфів свій мудрець?',src:'Геродот, IV.76',
    a:'Був. Анахарсис об\'їздив пів світу й прославився мудрістю. Дорогою додому, в еллінському Кізику, він побачив свято Матері богів і пообіцяв, якщо вернеться живим, шанувати її так само. У Гілеї він справив те свято з бубном. Один скіф побачив і доніс царю Савлію, і цар убив його стрілою.',
    more:'Тепер, коли питаєш про Анахарсиса, скіфи кажуть, що не знають такого: він їздив в Елладу й узяв чужі звичаї. Ви суворо бережете своє, Аргісе. Тому я, еллін, тут поводжуся дуже обережно.'},
   {id:'darius',k:['дарій','дарія','дарію','даріє','перс','похід','боспор','іоні','мандрокл','військ'],q:'Що відомо про похід Дарія?',src:'Геродот, IV.83–98, 120',
    a:'Цар Дарій звелів самосцю Мандроклу збудувати міст із кораблів через Боспор, а потім ще один через Істр. Той міст стережуть іонійські елліни. Кажуть, у нього сімсот тисяч війська й шістсот кораблів. Ваші царі вирішили не давати бою в полі: відступати, засипати криниці й джерела, нищити траву, а кибитки з жінками й дітьми відіслати на північ.',
    more:'Сили поділили на три частини: одну веде Скопасис, дві інші Іданфірс і Таксакіс. Ви весь час на кілька днів попереду персів і заманюєте їх углиб.'},
   {id:'idanthyrsus',k:['іданфірс','відповід','чому не б\'єт','чому тікає','тікаєт','могил','земл і вод','землю і вод'],q:'Що відповів цар Іданфірс Дарію?',src:'Геродот, IV.126–127',
    a:'Від вогнища до вогнища передають слова царя Іданфірса. Дарій спитав його: чого тікаєш? Бийся або визнай мене паном і принеси землю й воду. Іданфірс відповів: «Я ніколи ні від кого не тікав зі страху. Міст і садів у нас немає, то й боятися за них нічого. Але в нас є могили батьків. Знайдіть їх, спробуйте зруйнувати, тоді й побачите, чи будемо ми битися».',
    more:'Далі він сказав, що його владики лише Зевс-Папай і Табіті, цариця скіфів. А замість землі й води Дарій отримає те, чого заслуговує. За те ж, що назвав себе його паном, хай плаче.'},
   {id:'gifts',k:['дарунк','подарун','=дари','птах','миш','жаб','п\'ять стріл','пять стріл','гобрі','заєц','зайц'],q:'Яку загадку загадали Дарію?',src:'Геродот, IV.131–135',
    a:'Скіфські царі послали до Дарія вісника з дарами: птахом, мишею, жабою і п\'ятьма стрілами. Вісник нічого не пояснив. Дарій вирішив, що скіфи здаються: миша значить землю, жаба воду, птах коня, а стріли зброю. Та перс Гобрій розгадав інакше: «Якщо ви не полетите, як птахи, не сховаєтесь у землю, як миші, і не стрибнете в озера, як жаби, то не вернетеся додому, бо вас поб\'ють ці стріли».',
    more:'Кажуть, ще одного разу скіфи вишикувалися до бою, але між рядами вибіг заєць, і вони з криком кинулися за ним. Дарій тоді сказав: «Ці люди нас зневажають». Він залишив слабких і віслюків біля вогнів, щоб табір здавався повним, а сам уночі відступив до Істру.'},
   {id:'method',k:['запис','навіщ','таблич','письм','історі','правд','віриш','брешут','чи правда'],q:'Навіщо ти все записуєш?',src:'про те, як Геродот писав «Історію»',
    a:'Щоб пам\'ять не згоріла разом зі старими. Я записую, що кажуть, але не мушу всьому вірити. Коли розповіді розходяться, я записую всі й кажу, яка здається мені ймовірнішою. Колись хтось збере такі записи в одну велику книгу.'},
   {id:'keepers',k:['хто ще','ще хто','інш','старі','бабус','бабц','баба','=дід','дідус','хто знає','кого спит','=кого','розпит'],q:'Кого ще можна розпитати?',src:'',
    a:'Ойор біля вогнища знає легенди роду. Але найбільше пам\'ятають двоє. Стара Ата сидить біля жінок, що валяють повсть за колом возів, і знає все про богів, ворожіння й жіночі звичаї. А дід Орік доглядає святилище Ареса на сході від табору. Він воював ще за свого батька і знає про війну й поховання більше, ніж хочеться чути.'}]},
 {id:'ata',who:'Баба Ата',stranger:'Стара жінка',role:'найстаріша в таборі, знає богів і звичаї',short:'баба Ата',secret:true,
  look:{tunic:'#5a3a4a',pants:'#3a2e2a',skin:'#c8946e',hat:'wrap',hatC:'#ece4d2',belt:'#a07a3a'},job:'sit',
  place:()=>{ const c=FELTW&&FELTW.c?FELTW.c:CC(-30,-30); return {x:c.x+3.6,z:c.z+2.8}; },
  call:'Ей, синку! Присядь біля баби, ноги ж не казенні.',
  hello:'Ой, Аргіс, Спаргапісів синочок! Знайшов-таки стару. Я Ата, мені вже стільки зим, що й лічити перестала. Питай, поки баба пам\'ятає: про богів, про ворожок, про те, як ми жінками живемо, або про страшні казки з півночі.',
  again:'Знову прийшов? От і добре, мені нудно з самою повстю.',
  dunno:['Ой, синку, того баба не знає. Спитай про богів чи про казки.','Не чула про таке. Може, Клеон із Ольвії знає, він усе записує.','Хто його зна. Баба стара, а не всезнайка.'],
  bye:'Іди, синку, і хай Табіті береже твоє вогнище.',
  topics:[
   {id:'gods',k:['бог','табіт','папа','=апі','гойтосір','аргімпас','тагімасад','шану','моли','вір','храм','статуй'],q:'Яким богам ми молимося?',src:'Геродот, IV.59',
    a:'Найперше шануємо Табіті, богиню вогнища, а за нею Папая, батька всього, і його жінку Апі, Землю. Ще Гойтосіра, Аргімпасу, небесну любов, і Ареса. А царські скіфи приносять жертви ще й Тагімасаду, морському владиці. Статуй, вівтарів і храмів ми богам не ставимо. Окрім Ареса: йому ставимо святилище з хмизу.'},
   {id:'sacrifice',k:['жертв','бик','=кості','дров','як приносять','принос'],q:'Як приносять жертви?',src:'Геродот, IV.60–61',
    a:'Тварину ставлять зі зв\'язаними передніми ногами, жрець смикає мотузку, вона падає, а він кличе бога. Вогню не запалюють і не ллють на землю. М\'ясо варять у казані, а як казана немає, то в самому шлунку тварини. А під ним палять її ж кістки, бо дерева в степу мало. От так бик сам себе й варить, синку.'},
   {id:'oath',k:['клятв','присяг','поклял','вогнищ царя','царськ вогнищ','брехн','неправд'],q:'Яка клятва найсвятіша?',src:'Геродот, IV.68',
    a:'Найсвятіша клятва в нас вогнищами царя. Як цар занедужає, кличуть трьох найславніших віщунів, і ті кажуть: хтось із людей криво присягнув царським вогнищем. Того шукають і судять. Тож краще ніколи не клястися вогнищем, якщо не певен. Пам\'ятай це.'},
   {id:'divination',k:['ворож','віщун','верб','лоз','прут','енаре','лип','майбутн','долю','доля','передбач'],q:'Як ворожать віщуни?',src:'Геродот, IV.67',
    a:'Віщунів у нас багато, ворожать на вербових прутах. Приносять великі в\'язанки, розкладають на землі, розв\'язують і кладуть пруток за прутком, примовляючи. Тоді знову збирають і в\'яжуть докупи. А енареї, чоловіки, що живуть по-жіночому, ворожать на липовому лубі: розщеплюють його натроє й намотують на пальці. Кажуть, це вміння дала їм сама Аргімпаса.'},
   {id:'beauty',k:['краса','красун','вмива','мит','чист','кипарис','кедр','ладан','мазь','жінк','шкір'],q:'Як жінки доглядають за собою?',src:'Геродот, IV.75',
    a:'Водою ми не митимемося, синку, ще чого. Жінки товчуть на шорсткому камені кипарис, кедр і ладан, додають води й мажуть тією густою кашею все тіло й лице. Пахне на весь віз! А другого дня змивають, і шкіра чиста й блищить.'},
   {id:'hemp',k:['коноп','парн','баня','лазн','курін','дим','гаряч','камен'],q:'Що роблять у повстяному курені?',src:'Геродот, IV.73–75',
    a:'То наша баня. Ставлять три жердини, обтягують повстю, всередину ставлять миску з розпеченим камінням. На каміння кидають коноплене насіння, і йде така пара, що жодна еллінська баня не зрівняється. Чоловіки там аж виють від радості. Того куреня ти бачив біля святилища.'},
   {id:'amazons',k:['амазон','савромат','войовниц','жінки воюю','жінки б\'ют','аміт','заміж','весілл','наречен'],q:'Хто такі амазонки?',src:'Геродот, IV.110–117',
    a:'Колись елліни везли морем полонених амазонок, а ті повбивали їх і пристали до нашого берега біля Меотійського озера. Наші хлопці не стали з ними воювати, а стали біля них табором і помалу подружилися. Від тих шлюбів пішли савромати. Їхні жінки й досі полюють і воюють поряд із чоловіками, а дівчина не виходить заміж, доки не вб\'є ворога. Твоя Аміта з того ж роду, тому й така люта.'},
   {id:'neuri',k:['невр','вовк','вовкулак','перевертн','страшн','казк','=казку'],q:'Розкажи страшну казку.',src:'Геродот, IV.105',
    a:'Ой, слухай. За нашими землями живуть неври. Ще за пам\'яті моєї баби змії вигнали їх із дому, такі змії там водилися. А кажуть про них ось що: раз на рік кожен невр на кілька днів обертається вовком, а потім знову стає людиною. Еллін Клеон не вірить, а я тобі скажу: вночі за возами краще не ходити.'},
   {id:'griffins',k:['грифон','=гриф','=грифи','золото стереж','стереж','одноок'],q:'Хто стереже золото на півночі?',src:'Геродот, IV.13, 27',
    a:'Далеко-далеко, за ісседонами, грифи стережуть золото. А одноокі аримаспи весь час те золото в них крадуть. Ми навіть слово маємо: «арима» значить один, а «спу» око. От і виходить аримаспи, одноокі.'},
   {id:'feathers',k:['пір\'','пір','пух','сніг','північ','зима','зимо','холод','мороз','лід','клімат','погод'],q:'Яка зима в Скіфії?',src:'Геродот, IV.7, 28, 31',
    a:'Зима в нас вісім місяців, і такий холод, що як виллєш воду, болота не буде, хіба вогонь розпалиш. Замерзає навіть море, і ми їздимо возами по льоду. А далі на північ повітря, кажуть, повне пір\'я, так що нічого не видно й пройти не можна. Мудрі люди думають, що то сніг, а я й сама не знаю.'},
   {id:'milk',k:['молок','кумис','кобил','дої','масл','їжа','їсти','їмо','=їдять'],q:'Що ми їмо й п\'ємо?',src:'Геродот, IV.2, 46, 63',
    a:'Живемо зі своїх стад, синку, а не з плуга. Кобиляче молоко збиваємо в глибоких дерев\'яних діжках: що збирається зверху, те найсмачніше, а що лишається внизу, гірше. А свиней ми не тримаємо й не їмо, не наше то.'},
   {id:'wagons',k:['віз','воз','кибит','житл','=дім','=хата','повст','кочу','жив','міст'],q:'Чому ми живемо у возах?',src:'Геродот, IV.46; Гіппократ',
    a:'Бо так нас ніхто не подолає. Міст і мурів ми не маємо, хати возимо з собою, стріляємо з коня. Хто на нас нападе, той не втече, а нас ніхто не наздожене, якщо ми самі не захочемо. Жінки з дітьми живуть у кибитках, а чоловіки на конях.'},
   {id:'keepers',k:['хто ще','ще хто','інш','=дід','дідус','орік','кого спит','клеон','еллін'],q:'Кого ще можна розпитати?',src:'',
    a:'Дід Орік сидить біля святилища Ареса, на сході від табору. Він знає про війну, про царські поховання й про те, як наші діди воювали в Азії. А той молодий еллін, Клеон, записує все підряд. Добрий хлопець, хоч і миється водою.'}]},
 {id:'orik',who:'Дід Орік',stranger:'Старий воїн',role:'доглядає святилище Ареса',short:'дід Орік',secret:true,
  look:{tunic:'#4a4030',pants:'#2e2a22',skin:'#b98260',hat:'hood',hatC:'#3a3226',belt:'#6a4426',beard:'#ece6da'},job:'sit',
  place:()=>{ const c=G.ares||CC(-86,-40); return {x:c.x+8,z:c.z+3.5}; },
  call:'Стій, молодий. Коли підходиш до святилища, шапку знімай.',
  hello:'Аргіс? Знаю тебе, бачив малим. Я Орік. Я ходив з батьком твого батька, а тепер стережу меч Ареса. Питай про війну, про святилище, про царські поховання чи про старі походи. Тільки не про погоду, про неї питай бабу Ату.',
  again:'Знову ти. Сідай, питай.',
  dunno:['Не знаю. Я воював, а не байки збирав.','Про таке питай Клеона, він у нас письменний.','Хм. Спитай краще про війну.'],
  bye:'Іди. І б\'ї першим.',
  topics:[
   {id:'ares',k:['арес','святилищ','акінак','меч','хмиз','в\'язанк'],q:'Що це за святилище?',src:'Геродот, IV.62',
    a:'Аресові в кожній окрузі складають святилище з в\'язанок хмизу, три стадії завдовжки й завширшки, а заввишки менше. Зверху рівний майданчик, три боки стрімкі, з четвертого можна зійти. Щороку довозять сто п\'ятдесят возів хмизу, бо зими його осаджують. А нагорі стоїть старий залізний акінак. То і є Арес. Йому приносять коней і худобу, і більше, ніж іншим богам.'},
   {id:'trophies',k:['голов','череп','вбив','убив','вбит','першого','ворог','бенкет','чаш','=пити','=п\'ють','ганьб','слав'],q:'Як воїн здобуває славу?',src:'Геродот, IV.64–66',
    a:'Голову вбитого ворога воїн приносить царю. Без голови частки здобичі не дадуть. А раз на рік старший в окрузі змішує вино в чаші, і п\'ють із неї лише ті, хто вбив ворога. Хто не вбив, не куштує, сидить осторонь, і то найбільша ганьба. А хто вбив багатьох, п\'є з двох чаш одразу. Черепи найлютіших ворогів оправляють у золото й п\'ють із них.'},
   {id:'royalburial',k:['похова','похорон','хова','цар пом','помер','геррі','курган','могил','мерц','мертв'],q:'Як ховають царів?',src:'Геродот, IV.71–72',
    a:'Царів ховають у Геррах, там, де Борисфен стає судноплавним. Тіло вкривають воском, наповнюють запашними травами й возять на возі по всіх племенах. Хто зустріне, той на знак жалоби відрізає шматок вуха, стриже волосся й дряпає руки. Тоді кладуть у велику чотирикутну яму зі зброєю, кіньми й золотими чашами. А зверху насипають курган і змагаються, хто вищий насипле.',
    more:'А через рік справляють поминки, ще страшніші. Не питай мене про них, синку, я там був раз, і досить.'},
   {id:'burial',k:['прост','звичайн','сорок','=40','родич','друз'],q:'А як ховають простих людей?',src:'Геродот, IV.73',
    a:'Простого скіфа родичі кладуть на віз і сорок днів возять по друзях. Кожен частує і тих, хто везе, і самого небіжчика, кладе йому страву, як живому. А тоді вже ховають.'},
   {id:'slaves',k:['раб','батог','рів','мідії','мідій','азі','двадцять вісім','=28','повернул','кіммерійц гнал'],q:'Як наші діди воювали в Азії?',src:'Геродот, IV.1–4',
    a:'Наші предки, женучи кіммерійців, пішли в Азію й двадцять вісім років володіли нею. А вдома тим часом жінки зійшлися з рабами, і в тих виросли сини. Коли скіфи вернулися, ті сини викопали рів від Таврійських гір до Меотійського озера й виступили проти них. Билися довго, і ніхто не міг перемогти. Тоді один скіф сказав: «Киньте списи й луки, візьміть батоги. Побачать вони батіг у наших руках і згадають, що вони раби». Так і сталося: вороги кинулися тікати.'},
   {id:'cauldron',k:['казан','арійант','аріант','наконечн','перепис','скільки нас','скільки скіф','=скільки','кількіст','ексампей','гірк','джерел'],q:'Скільки всього скіфів?',src:'Геродот, IV.52, 81',
    a:'Того ніхто не лічив, але є казан. Цар Аріант захотів знати, скільки нас, і звелів кожному скіфові принести по одному наконечнику стріли. З тих наконечників відлили мідний казан на шістсот амфор, а стінки в нього завтовшки шість пальців. Стоїть він у краю Ексампей, де б\'є таке гірке джерело, що псує воду в Гіпанісі на чотири дні шляху.'},
   {id:'brother',k:['побрат','кров','клятв','присяг','союз','друж'],q:'Як ми укладаємо союз?',src:'Геродот, IV.70',
    a:'Наливають у велику глиняну чашу вина й домішують крові тих, хто укладає союз. Умочають у неї акінак, стріли, сокиру й списа. Тоді довго примовляють і п\'ють разом із найповажнішими свідками. Таку клятву не ламають, Аргісе. Ти ж знаєш, Табіт тобі побратим.'},
   {id:'tactics',k:['тактик','воюва','як воює','лук','стріл','кінн','кон','=кінь','перемаг','перемог','непереможн','бій','битв'],q:'Чому нас ніхто не може перемогти?',src:'Геродот, IV.46',
    a:'Бо ми все влаштували розумно. Міст і мурів не маємо: хто ж облягатиме степ? Хати наші на возах, ми стріляємо з коня, живемо зі стад. Хто на нас нападе, той не втече, а нас ніхто не наздожене, якщо ми самі не схочемо битися. Перс цього ще не знає. Узнає.'},
   {id:'darius',k:['дарій','дарія','дарію','перс','з перс','похід','відступ','криниц','трав','пал'],q:'Як ми воюємо з Дарієм?',src:'Геродот, IV.120–122',
    a:'Як і належить: бою в полі не даємо. Ідемо за день попереду нього, засипаємо криниці й джерела, палимо траву, щоб його коням не було чого їсти. Хай іде за нами степом, поки сили не скінчаться. А ми б\'ємо його фуражирів, коли ті розбредуться.'},
   {id:'keepers',k:['хто ще','ще хто','інш','бабус','баба','=ата','кого спит','клеон','еллін'],q:'Кого ще можна розпитати?',src:'',
    a:'Баба Ата біля повстярок знає про богів і ворожок більше за мене. А еллін Клеон у таборі все пише на табличках. Розумний, хоч і не воїн.'}]}];

// ---------- the people themselves ----------
for(const K of KEEPERS){ const p=K.place(), face=Math.atan2(CAMP.x-p.x,CAMP.z-p.z);
  const e=mkEnt('npc',p.x,p.z,face,{look:K.look,job:K.job,who:K.who,watchPos:{x:p.x,z:p.z},watchFace:face}); campNPC.push(e); e.keeper=K; K.e=e; }
const loreFound=()=>KEEPERS.filter(K=>K.secret&&LORE.seen[K.id]).length, loreSecrets=KEEPERS.filter(K=>K.secret).length;

// ---------- finding the answer ----------
const loreWords=s=>String(s||'').toLowerCase().replace(/[’`ʼ]/g,'\'').replace(/ё/g,'е').replace(/[^a-zа-яіїєґ0-9'\s]+/gi,' ').split(/\s+/).map(w=>w.replace(/^'+|'+$/g,'')).filter(Boolean);
// a key is a word stem («скіф» finds «скіфів»), a whole word after = («=дід»), or a phrase of stems in a row («земл і вод»)
function keyHit(words,k){
  if(k[0]==='=') return words.includes(k.slice(1));
  if(k.indexOf(' ')<0) return words.some(w=>w.startsWith(k));
  const ks=k.split(' '); for(let i=0;i+ks.length<=words.length;i++){ let ok=true; for(let j=0;j<ks.length;j++) if(!words[i+j].startsWith(ks[j])){ ok=false; break; } if(ok) return true; } return false; }
function loreScore(words,keys){ let sc=0; for(const k of keys) if(keyHit(words,k)) sc+=k.indexOf(' ')>=0?1.6:k[0]==='='?1.2:k.length>=5?1.2:1; return sc; }
const has=(words,list)=>list.some(k=>keyHit(words,k));
function bestTopic(K,words){ let best=null,bs=0; for(const t of K.topics){ const s=loreScore(words,t.k); if(s>bs){ bs=s; best=t; } } return best?{t:best,s:bs}:null; }
const pick=a=>Array.isArray(a)?a[(Math.random()*a.length)|0]:a;
const tKey=(K,t)=>K.id+':'+t.id;
// ---------- what the keepers know about the camp and the land around it ----------
// Places and people with a live position: the answer says where it is from where Argis stands now (x = west, z = north).
const whoPos=n=>{ for(const e of ents) if(e.who===n&&e.pos&&!e.dead) return e.pos; return null; };
const arenaPos=k=>DUELS[k]&&DUELS[k].arena;
const WORLD=[
 {id:'range',n:'стрільбище',k:['стрільб','мішен','лучник','лучни','=лук','стріля','змаганн лучн'],d:'Стрільбище на північ від табору, за кругом возів. Там Лучник б\'є по мішенях з ранку до ночі, а на свято лучники змагаються.',pos:()=>G.archer?G.archer.pos:CC(46,88)},
 {id:'smith',n:'коваль',k:['коваль','ковал','кузн','ковад'],d:'Коваль кує наконечники біля свого горна, біля самого середнього вогнища.',pos:()=>whoPos('Коваль')||CC(8,6)},
 {id:'cook',n:'казан',k:['казан','кухар','їжа','їжу','=їсти','юшк','поїсти','жінк біля казан'],d:'Казан біля середнього вогнища, там жінка куховарить на весь рід. Вона, до речі, шукала тебе зі справою.',pos:()=>G.cook?G.cook.pos:CC(-7,7)},
 {id:'elder',n:'юрта Спаргапіса',k:['спаргап','батьк','=батько','старійшин','вожд','=тато','велик юрт'],d:'Спаргапіс, твій батько і старійшина роду. Його велика юрта в серці табору.',pos:()=>elder?elder.pos:CAMP},
 {id:'wife',n:'дружина Спаргапіса',k:['дружин спаргап','=мама','=матір','=мати','=мамо'],d:'Дружина Спаргапіса порається біля юрти старійшини. Каже, що він не спав усю ніч.',pos:()=>whoPos('Дружина Спаргапіса')},
 {id:'seer',n:'Віщунка',k:['віщун','учениц віщ','=ворожка','ворожк'],d:'Віщунка сидить біля своєї юрти, поруч її учениця. Табіті шепоче їй імена.',pos:()=>G.seer?G.seer.pos:null},
 {id:'bard',n:'Сліпий співець',k:['співц','співець','співак','бард','сліп','кобз'],d:'Сліпий співець сидить при власному вогнищі на краю табору. Пісень знає більше, ніж зірок на небі.',pos:()=>G.bard?G.bard.pos:CC(-36,64)},
 {id:'oyor',n:'старий Ойор',k:['ойор','оповідач','казкар'],d:'Старий Ойор розповідає казки дітям біля середнього вогнища.',pos:()=>G.storyteller?G.storyteller.pos:whoPos('Старий Ойор')},
 {id:'greek',n:'грек Ніканор',k:['нікан','купц','купе','купит','торг','вино','олі'],d:'Грек Ніканор привіз з Ольвії вино й олію і торгує на південному краю табору.',pos:()=>whoPos('Грек Ніканор')||CC(9,-40)},
 {id:'arrows',n:'Майстер стріл',k:['майст стріл','оперенн','стрільник'],d:'Майстер стріл сидить на південь від вогнища і клеїть пір\'я з орлиного крила.',pos:()=>whoPos('Майстер стріл')||CC(-9,-20)},
 {id:'drum',n:'бубнар',k:['бубн','барабан','танц','танок'],d:'Бубнар і танцівниці там, де гуде бубон, недалеко від вогнища.',pos:()=>G.drummer?G.drummer.pos:null},
 {id:'priest',n:'Жрець',k:['жрец','жерц','жрець'],d:'Жрець ходить біля жертовника на краю табору.',pos:()=>whoPos('Жрець')},
 {id:'millet',n:'просо для коня',k:['годув','нагодув','погодув','просо','проса','корм'],d:'Мішки з просом стоять біля загону з кіньми. Набери жменю, постав миску перед мордою коня, і він їстиме. Ситий кінь менше стомлюється й не так лякається.',pos:()=>FEED.sack},
 {id:'horses',n:'табун',k:['табун','табунник','=коні','коней','пастух','отар','худоб'],d:'Табуни й отари пасуться за возами, там Табунник і пастухи.',pos:()=>whoPos('Табунник')||whoPos('Пастух')},
 {id:'eagle',n:'Беркутник',k:['беркут','беркутник'],d:'Беркутник зі своїм птахом стоїть на краю табору.',pos:()=>whoPos('Беркутник')},
 {id:'dairy',n:'Доярка',k:['дояр','доїт'],d:'Доярка біля кобилиць, там і кумис.',pos:()=>whoPos('Доярка')},
 {id:'tabit',n:'Табіт',k:['=табіт','=табіта','=табітом','=табітові','побратим'],d:'Табіт, твій побратим. Де ти, там і він, коли ведеш загін.',pos:()=>whoPos('Табіт')},
 {id:'spar',n:'коло Скопасія',k:['скопас','наставн','спаринг','двобі','поєдин','фехт','навчит битис','вчит битис'],d:'Наставник Скопасій чекає на своєму колі для двобоїв на південному сході табору, за возами.',pos:()=>arenaPos('spar')},
 {id:'fist',n:'коло Тавра',k:['тавр','кулач','борц','боротьб','борюкат'],d:'Борець Тавр тримає коло для кулачних боїв на південному сході, поруч із колом Скопасія.',pos:()=>arenaPos('fist')},
 {id:'train',n:'коло Савлака',k:['савлак','трену','=учень'],d:'Учень Савлак вправляється на малому колі на південь від табору, біля стійки зі зброєю.',pos:()=>arenaPos('train')},
 {id:'pair',n:'учні Скопасія',k:['ольбі','мадак','учні скопас','двох учн'],d:'Ольбій і Мадак, учні Скопасія, б\'ються удвох проти одного далі на південь, за колом Савлака.',pos:()=>arenaPos('pair')},
 {id:'veteran',n:'коло Савмака',k:['савмак','старий воїн','ветеран'],d:'Савмак, старий воїн, має своє коло на сході, за табором. Він ще покаже молодим.',pos:()=>arenaPos('veteran')},
 {id:'amita',n:'табір Аміти',k:['аміт','савромат'],d:'Аміта, вождиня савроматок, стала табором на північному заході, і коло її там же.',pos:()=>arenaPos('amazon')},
 {id:'rack',n:'стійка зі зброєю',k:['зброя','зброї','зброю','стійк','спис','щит','=меч','сокир'],d:'Стійка зі зброєю на південь від табору, між колами для двобоїв.',pos:()=>RACK},
 {id:'ares',n:'святилище Ареса',k:['святилищ','арес','хмиз'],d:'Святилище Ареса, купа хмизу з акінаком, на сході від табору.',pos:()=>G.ares||CC(-86,-40)},
 {id:'hemp',n:'конопляний курінь',k:['конопл','курін','лазн','парит'],d:'Конопляний курінь на сході, біля святилища Ареса. Звідти й дим.',pos:()=>G.hempHut||CC(-84,-22)},
 {id:'felt',n:'повстярня',k:['повст','валя','войлок','повстян'],d:'Жінки валяють повсть на південному краю табору, біля возів.',pos:()=>FELTW&&FELTW.c},
 {id:'net',n:'велике коло',k:['онлайн','мереж','інш гравц','живих гравц','кулачн арен'],d:'Велике коло для боїв з іншими воїнами далеко на північному сході, за табором.',pos:()=>NETA},
 {id:'shrine',n:'курган предків',k:['курган предк','предк','могил','=курган'],d:'Курган предків стоїть між табором і річкою, на південний захід звідси.',pos:()=>SHRINE},
 {id:'ford',n:'брід',k:['брід','брод','переправ','перейти','перейду','річк','=ріка','=ріки','=ріку','вода','води'],d:'Річка глибока, з вирами: і кінь, і людина там ідуть на дно. Перейти можна тільки бродом, де по коліна. Камені на дні показують дорогу.',pos:()=>FORD},
 {id:'look',n:'оглядовий курган',k:['оглядов','подивит на перс','звідки видно'],d:'З кургану за річкою, на півдні, видно перський табір.',pos:()=>LOOK},
 {id:'persians',n:'перський табір',k:['перськ табір','табір перс','табір дарі','=перси','персів','ворог'],d:'Перси стали табором далеко на півдні, за річкою. Шлях туди лише через брід.',pos:()=>PCAMP},
 {id:'well',n:'перська криниця',k:['криниц','колодяз'],d:'Криниця, з якої п\'ють перси, на південь, за річкою, біля їхнього табору.',pos:()=>WELL},
 {id:'saiga',n:'сайгаки',k:['сайгак','полюв','мисливст'],d:'Сайгаки пасуться далеко на північному заході, в голому степу.',pos:()=>SAIGA},
 {id:'camp',n:'табір',k:['=табір','табор','=дім','=дому','=додому','=юрти','повернут'],d:'Наш табір: юрти в колі возів, посередині вогнище й велика юрта старійшини.',pos:()=>CAMP},
 {id:'gate',n:'прохід у возах',k:['брам','ворот','вихід','вартов'],d:'З кола возів є три проходи, біля кожного стоїть вартовий.',pos:()=>{ let b=null,bd=1e9; for(const a of [Math.PI,0,1.72]){ const q={x:CAMP.x+Math.sin(a)*64,z:CAMP.z+Math.cos(a)*64}, d=dP(q); if(d<bd){ bd=d; b=q; } } return b; }},
];
const DIRS=['на північ','на північний схід','на схід','на південний схід','на південь','на південний захід','на захід','на північний захід'];
function dirOf(q){ const dx=q.x-P.pos.x, dz=q.z-P.pos.z, d=Math.hypot(dx,dz); return {d,dir:DIRS[((Math.round(Math.atan2(-dx,dz)/(Math.PI/4))%8)+8)%8],n:d<30?Math.round(d):Math.round(d/10)*10}; }
function loreDir(K,q){ if(!q||!P||!P.pos) return ''; const {d,dir,n}=dirOf(q);
  if(d<7) return {kleon:'Та ось воно, поруч з нами.',ata:'Та ось же, синку, під носом!',orik:'Ось тут. Розплющ очі.'}[K.id];
  const far=d>220?' Це далеко, краще верхи.':'';
  return {kleon:`Звідси це ${dir}, кроків ${n}.`,ata:`Іди, синку, ${dir}, кроків ${n} буде.`,orik:`${dir[3].toUpperCase()+dir.slice(4)}. Кроків ${n}.`}[K.id]+far; }
function bestWorld(w){ let best=null,bs=0; for(const p of WORLD){ const s=loreScore(w,p.k); if(s>bs){ bs=s; best=p; } } return best?{p:best,s:bs}:null; }
function worldAnswer(K,p){ let q=null; try{ q=p.pos(); }catch(err){} return {text:p.d+(q?' '+loreDir(K,q):''),place:p.id}; }
function nearbyAnswer(K){ const L=[]; for(const p of WORLD){ if(p.id==='gate'||p.id==='camp') continue; let q=null; try{ q=p.pos(); }catch(err){} if(q) L.push({p,q,d:dP(q)}); }
  L.sort((a,b)=>a.d-b.d); const near=L.filter(o=>o.d>=7).slice(0,4);
  return {text:'Ти в нашому краї, '+(dP(CAMP)<70?'у таборі роду Спаргапіса. ':'за '+dirOf(CAMP).n+' кроків від табору. ')+'Найближче звідси: '+near.map(o=>{ const r=dirOf(o.q); return o.p.n+' ('+r.dir+', '+r.n+')'; }).join('; ')+'.'}; }
const PEOPLE_TEXT='У таборі живе весь наш рід. Спаргапіс, твій батько, старійшина. Коваль, Лучник, Майстер стріл, Віщунка з ученицею, Сліпий співець, старий Ойор із казками, жінка біля казана, Жрець, Табунник і пастухи, Беркутник, Доярка, Бубнар із танцівницями, грек Ніканор із товаром. Наставник Скопасій та Борець Тавр тримають кола для двобоїв, а Аміта з савроматками стала табором поруч. Питай, де кого шукати.';
// ---------- everyday talk: the simple questions anyone asks first ----------
// Each intent: keys (same syntax as topics), needYou = only when the question is about the keeper («ти», «тебе»…), solo = only as a short reply.
const YOU=['=ти','=тебе','=тобі','=тобою','=твій','=твоя','=твоє','=твої','=вас','=вам','=ви','=себе','=сам'];
const SMALL=[
 {id:'name',k:['звати','звуть','=ім\'я','імен','хто ти','ти хто','хто ви','ви хто','=ти хто','як тебе'],needYou:false},
 {id:'from',k:['звідк','родом','=рідн','народив'],needYou:true},
 {id:'how',k:['як справ','як ся','як ти','як живеш','як здоров','як почуваєш','як воно','як день'],needYou:false},
 {id:'doing',k:['що робиш','що ти тут','чим займаєш','що тут робиш','що пишеш','що в\'яжеш','чого сидиш','чого стоїш','навіщо записуєш'],needYou:false},
 {id:'age',k:['скільки тобі','скільки вам','скільки років','=вік','старий ти','стара ти','молодий ти'],needYou:false},
 {id:'self',k:['про себе','=себе','твоя історія','твоє життя','хто твої','родин','=сім\'я','дружин','=діти','внук','онук'],needYou:true},
 {id:'knowme',k:['мене знаєш','знаєш мене','хто я','=я хто','що про мене','пам\'ятаєш мене'],needYou:false},
 {id:'advice',k:['порад','що мені робити','що робити','куди мені','що далі','=допоможи','=допоможіть','=підкажи','що треба'],needYou:false},
 {id:'ask',k:['про що','що можна','що знаєш','що ти знаєш','розкажи щось','щось цікав','цікав','=розкажи','=розповідай','=розповідь','історію','=оповідь'],needYou:false},
 {id:'feel',k:['=сумно','=нудно','=страшно','=боюсь','=боюся','=втомив','=втомилас','=важко','=погано'],needYou:false},
 {id:'thanksfor',k:['=молодець','=розумний','=мудрий','=мудра','=цікаво','=круто','=класно','=гарно','=добре розпов'],needYou:false},
 {id:'why',k:['=чому','=навіщо','=нащо','=чого','=як','=це','=ну','=і','=що','=а','=хіба','=справді','=невже','=серйозно','=правда'],solo:true},
 {id:'yes',k:['=так','=ок','=окей','=добре','=гаразд','=зрозумів','=зрозуміло','=ясно','=угу','=ага','=авжеж','=ладно','=згоден'],solo:true},
 {id:'no',k:['=ні','=неа','=нє','=не'],solo:true},
 {id:'rude',k:['=дурн','дурень','дурак','=тупий','=тупа','ідіот','=брешеш','=брехня','=бреше','набрехав'],needYou:false},
];
const SAY={
 kleon:{
  from:'Я з Ольвії, еллінського міста на лимані, де Гіпаніс зливається з Борисфеном. Батько мій торгує збіжжям, а я замість рахунків пишу оповіді.',
  how:['Добре, Аргісе! Віск не тане, стиль гострий, а скіфи щодня розповідають щось нове.','Як у гостя: нагодували, обігріли, та ще й розповідають. Що ще треба?'],
  doing:'Записую на воскові таблички все, що чую від ваших старих, а потім порівнюю з тим, що кажуть наші купці. Колись хтось складе з цього велику історію.',
  age:'Двадцять дві весни. Для вашого Оріка я ще хлопчисько, хоча вже бачив три моря.',
  self:'Я Клеон, син купця з Ольвії. Приїхав сюди з возами купця Ніканора і лишився, бо в степу оповідей більше, ніж в усіх бібліотеках. Записую, розпитую, вчуся триматися на коні.',
  knowme:'Ти Аргіс, син старійшини Спаргапіса. Про тебе в таборі вже говорять. Можливо, колись і я запишу твою історію.',
  advice:'Я гість, не воїн, але порада така: роби те, що велить батько, і слухай старих.',
  ask:'Я знаю те, що записав. Спитай, наприклад: ',
  feel:'Розумію. У такі дні в Ольвії кажуть: сідай і слухай історію, вона забирає печаль. Хочеш, розповім, звідки взялися скіфи?',
  thanksfor:'Дякую! Але хвали не мене, а тих, хто пам\'ятав це до мене.',
  why:['Про що саме ти питаєш? Скажи кількома словами більше, Аргісе, я не віщун, щоб угадувати.','Спитай повніше, і я спробую відповісти.'],
  yes:['Добре. Питай далі, коли захочеш.','Гаразд. Мій віск ще теплий, питай.'],
  no:['Ну, як скажеш. Якщо передумаєш, я тут.','Гаразд, не буду наполягати.'],
  rude:'Ми, елліни, звикли, що нас лають за розумування. Але я все одно тобі розповім, якщо спитаєш.',
  dunnoHint:'Цього я не знаю. Зате можу розповісти, наприклад: '},
 ata:{
  from:'Звідки ж іще, синку? Звідси, з цього степу. Народилася на возі, коли рід кочував до моря, а тепер тут і доживаю.',
  how:['Ох, синку, кістки ниють, а язик ще гострий. Жива, та й добре.','Як у старої: сонце гріє, повсть валяється, а онуки не слухаються.'],
  doing:'Валяємо повсть, синку, щоб юрти не продувало. А я більше язиком, ніж руками, бо руки вже не ті.',
  age:'Ой, синку, стільки зим, що й лічити перестала. Пам\'ятаю ще діда твого батька молодим.',
  self:'Я Ата. Чоловіка мого давно поховали, діти розійшлися по родах, а онуків повен табір. Я їм казки кажу, а дівкам показую, як ворожити й повсть валяти.',
  knowme:'Аякже, Аргіс, Спаргапісів синочок! Я тебе ще в колисці бачила, як ти кричав на весь табір.',
  advice:'Слухай батька, синку, і не лізь поперед старших у бій. А як щось болить, приходь до баби.',
  ask:'Спитай бабу, наприклад: ',
  feel:'Ой, синку, присядь біля баби. Все минеться, як мине зима. Хочеш, казку розкажу?',
  thanksfor:'Ой, та годі тобі. Баба знає, що баба знає.',
  why:['Що, синку? Скажи до ладу, баба не віщунка.','Ти питай повністю, синку, бо я вже недочуваю.'],
  yes:['От і добре, синку.','Ну то й гаразд. Питай ще, як охота.'],
  no:['Ну, ні то й ні. Баба не наполягає.','Як знаєш, синку.'],
  rude:'Ах ти ж шибеник! Ото ще я тобі вуха надеру. Питай чемно.',
  dunnoHint:'Того баба не знає, синку. А от про таке спитай: '},
 orik:{
  from:'Звідси. Мій рід кочує цим степом відтоді, як Таргітай ходив по землі.',
  how:['Живий. Для мого віку це вже багато.','Рана ниє на дощ. А так добре.'],
  doing:'Стережу святилище Ареса. Хтось мусить, а меч старому не важчий за ціпок.',
  age:'Шістдесят зим. Ходив у походи ще з батьком твого батька.',
  self:'Я Орік. Тридцять років у сідлі, три рани й жодної втечі. Мої сини лягли в боях, а я тепер стережу святилище й учу молодих.',
  knowme:'Знаю. Ти Аргіс, син Спаргапіса. Бачив тебе малим, як ти падав з коня. Тепер не падаєш?',
  advice:'Бий першим. Не стій на місці. І ніколи не давай персам бою в полі.',
  ask:'Питай про те, що я бачив. Наприклад: ',
  feel:'Страх буває в кожного. Воїн відрізняється тим, що йде вперед попри нього.',
  thanksfor:'Хм. Розумний був би, то не старів би біля хмизу.',
  why:['Кажи ясніше, молодий.','Що? Питай до ладу.'],
  yes:['Добре.','Ну.'],
  no:['Ні то й ні.','Як знаєш.'],
  rude:'Обережніше з язиком, молодий. Біля святилища Ареса за таке колись язики різали.',
  dunnoHint:'Не знаю. Питай краще про таке: '},
};
function smallTalk(K,w,greet){ const S=SAY[K.id]; if(!S) return null; const you=has(w,YOU);
  let best=null,bs=0; for(const it of SMALL){ if(it.solo&&w.length>2) continue; if(it.needYou&&!you) continue; const s=loreScore(w,it.k); if(s>bs){ bs=s; best=it; } }
  if(!best) return null; const r=smallReply(K,S,best.id,greet); return r?{r,s:bs,id:best.id,you}:null; }
function smallReply(K,S,id,greet){
  if(id==='name') return {text:K.hello};
  if(id==='ask') return {text:S.ask+suggest(K)};
  if(id==='why'&&LORE.last&&LORE.last.K===K){ const t=LORE.last.t; if(t.more&&!LORE.last.moreShown){ LORE.last.moreShown=true; return {text:t.more,src:t.src}; } }
  if(id==='advice'){ let o=''; try{ const m=ui.objMain&&ui.objMain.textContent; if(m) o=' А зараз, як я чув, тобі треба ось що: '+(t=>t[0].toLowerCase()+t.slice(1))(m.replace(/\s+/g,' ').trim()).replace(/[.!]?$/,'.')+(objTarget?' '+loreDir(K,objTarget):''); }catch(err){} return {text:S.advice+o}; }
  const t=S[id]; return t?{text:(greet?pick(['Привіт. ','Вітаю. ','']):'')+pick(t)}:null; }
function suggest(K){ const open=K.topics.filter(t=>t.id!=='keepers'&&!LORE.asked[tKey(K,t)]), list=(open.length>=2?open:K.topics.filter(t=>t.id!=='keepers'));
  const a=list.slice().sort(()=>Math.random()-0.5).slice(0,3).map(t=>'«'+t.q+'»'); return a.join(', ')+'. Або спитай, де що в таборі.'; }
// returns {text, src} for what the keeper says to a question
function loreAnswer(K,text){ const w=loreWords(text); if(!w.length) return null;
  const greet=has(w,['привіт','вітаю','здоров','добр','слава','хай']), short=w.length<=3;
  if(has(w,['бувай','=прощавай','до побач','=па','=піду','іду'])&&short) return {text:K.bye,bye:true};
  if(has(w,['дяку','спасиб','=дяк'])&&short) return {text:pick(['Нема за що.','На здоров\'я.','Питай ще, як буде охота.'])};
  const tm=bestTopic(K,w), wm=bestWorld(w), ts=tm?tm.s:0, ws=wm?wm.s:0;
  const whereQ=has(w,['=де','куди','як дійти','як дійт','як знайти','як пройти','як добратис','=шукати','де шука','в який бік','=далеко','=близько','=звідси']);
  const whoQ=has(w,['хто так','=хто']);
  if(has(w,['=ще','далі','більш','продовж','=і','=а'])&&short&&ts<1&&ws<1&&LORE.last&&LORE.last.K===K){ const t=LORE.last.t;
    if(t.more&&!LORE.last.moreShown){ LORE.last.moreShown=true; return {text:t.more,src:t.src}; }
    return {text:pick(['Більше про це я нічого не знаю.','Оце й усе, що я чув.'])}; }
  if(has(w,['де я','що поруч','що навколо','що тут є','що є поруч','куди піти','куди йти'])&&ws<1) return nearbyAnswer(K);
  if(has(w,['селищ','мешкан','хто тут','у таборі','в таборі','=люди','наш рід'])&&ws<1) return {text:PEOPLE_TEXT};
  const sm=smallTalk(K,w,greet);
  const otherS=()=>{ let m=0; for(const O of KEEPERS) if(O!==K){ const b=bestTopic(O,w); if(b&&b.s>m) m=b.s; } return m; };
  if(sm&&!(whereQ&&ws>=1)&&!(sm.id==='ask'&&otherS()>=1)&&(sm.s>Math.max(ts,ws)||(sm.you&&['from','age','self','knowme','doing','name'].includes(sm.id))||(sm.you&&sm.id!=='ask'&&sm.s>=1&&ts<1.6&&ws<1.6))) return sm.r;
  if(ws>=1&&(whereQ||ws>ts||(whoQ&&ws>=ts))) return worldAnswer(K,wm.p);
  if(tm&&ts>=1){ const t=tm.t, again=LORE.asked[tKey(K,t)]; LORE.asked[tKey(K,t)]=1; loreSave(); LORE.last={K,t,moreShown:false};
    if(again&&t.more){ LORE.last.moreShown=true; return {text:t.more,src:t.src}; }
    return {text:(again?pick(['Я вже казав, але повторю. ','Слухай ще раз. ','']):'')+t.a,src:t.src,topic:t}; }
  if(ws>=1) return worldAnswer(K,wm.p);
  if(greet&&short) return {text:K.again};
  // another keeper knows this: send Argis to them
  let other=null,os=0; for(const O of KEEPERS){ if(O===K) continue; const m=bestTopic(O,w); if(m&&m.s>os){ os=m.s; other=O; } }
  if(other&&os>=1){ const where={kleon:'у таборі, біля середнього вогнища',ata:'біля жінок, що валяють повсть за колом возів',orik:'біля святилища Ареса, на сході від табору'}[other.id];
    return {text:'Про це краще спитай '+(other.secret&&!LORE.seen[other.id]?(other.id==='ata'?'стару жінку ':'старого воїна ')+where:(({kleon:'Клеона',ata:'бабу Ату',orik:'діда Оріка'}[other.id]||other.short)+' '+where))+'.'}; }
  if(has(w,['хто ти','як тебе','=звати','=ім\'я'])&&short) return {text:K.hello};
  if(has(w,['=що','про що','=знаєш','розкаж','=теми','=тема'])&&short) return {text:'Спитай, наприклад: '+K.topics.filter(t=>t.id!=='keepers').slice(0,5).map(t=>'«'+t.q+'»').join(', ')+'. Або де що в таборі: «де стрільбище?», «де брід?»'};
  if(sm) return sm.r;
  return {text:Math.random()<0.35?pick(K.dunno):SAY[K.id].dunnoHint+suggest(K)}; }

// ---------- the conversation window ----------
const loreEl=(()=>{ const st=document.createElement('style'); st.textContent=
  '.lore{position:fixed;right:max(16px,env(safe-area-inset-right,0px));bottom:max(16px,env(safe-area-inset-bottom,0px));z-index:21;width:min(460px,calc(100vw - 32px));height:min(560px,calc(100vh - 120px));display:flex;flex-direction:column;background:rgba(24,18,14,.94);border:1px solid rgba(242,198,92,.35);box-shadow:0 10px 40px rgba(0,0,0,.55);font:400 15px/1.45 var(--body);color:var(--ink);pointer-events:auto;user-select:text;-webkit-user-select:text}'+
  '.lore[hidden]{display:none}.lore header{display:flex;align-items:baseline;gap:10px;padding:12px 14px 10px;border-bottom:1px solid rgba(242,198,92,.18)}'+
  '.lore header b{font:400 20px/1.1 var(--display);letter-spacing:.04em;color:var(--gold)}.lore header small{flex:1;color:var(--muted);font-size:12px}'+
  '.lore header button{background:none;border:0;color:var(--muted);font-size:18px;line-height:1;padding:2px 4px}'+
  '.lore .log{flex:1;overflow-y:auto;padding:12px 14px;display:flex;flex-direction:column;gap:10px;scroll-behavior:smooth}'+
  '.lore .m{max-width:88%;padding:8px 11px;white-space:pre-wrap}.lore .m.k{align-self:flex-start;background:rgba(242,232,213,.07);border-left:2px solid var(--gold)}'+
  '.lore .m.p{align-self:flex-end;background:rgba(143,180,201,.16);color:#e8f2f8}.lore .m small{display:block;margin-top:4px;font-size:11px;color:var(--muted);letter-spacing:.03em}'+
  '.lore .m.typing{color:var(--muted);letter-spacing:.2em}'+
  '.lore .chips{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 8px}.lore .chips button{background:rgba(242,198,92,.08);border:1px solid rgba(242,198,92,.3);color:var(--ink);font-size:13px;padding:4px 9px;text-align:left}'+
  '.lore .chips button:hover{background:rgba(242,198,92,.18)}'+
  '.lore form{display:flex;gap:8px;padding:10px 14px 12px;border-top:1px solid rgba(242,198,92,.18)}'+
  '.lore input{flex:1;min-width:0;background:rgba(0,0,0,.35);border:1px solid rgba(242,198,92,.3);color:var(--ink);font:inherit;padding:8px 10px;outline:none}.lore input:focus{border-color:var(--gold)}'+
  '.lore form button{background:var(--gold);border:0;color:#1a120a;font-weight:700;padding:0 14px}'+
  '.lore .note{padding:0 14px 10px;font-size:11px;color:var(--muted);opacity:.8}'+
  '.lore-on #touch{display:none!important}'+
  '.qmark.lore-q{color:#9fd4ff;text-shadow:0 0 8px rgba(80,160,255,.9),0 2px 0 #0a2a4a}';
  document.head.appendChild(st);
  const d=document.createElement('div'); d.className='lore'; d.hidden=true; d.setAttribute('role','dialog'); d.setAttribute('aria-label','Розмова');
  d.innerHTML='<header><b data-n></b><small data-r></small><button type="button" data-x aria-label="Завершити розмову">✕</button></header><div class="log" data-l aria-live="polite"></div><div class="chips" data-c></div>'+
    '<form data-f autocomplete="off"><input data-i type="text" maxlength="200" placeholder="Напиши питання своїми словами…" aria-label="Твоє питання"><button type="submit">Спитати</button></form>'+
    '<div class="note">Розповіді за «Історією» Геродота, книга IV · Esc — завершити розмову</div>';
  document.body.appendChild(d); return d; })();
const loreUI={n:loreEl.querySelector('[data-n]'),r:loreEl.querySelector('[data-r]'),l:loreEl.querySelector('[data-l]'),c:loreEl.querySelector('[data-c]'),f:loreEl.querySelector('[data-f]'),i:loreEl.querySelector('[data-i]')};
// the game listens to the keyboard on window: keep what is typed here away from it
for(const ev of ['keydown','keyup','keypress']) loreUI.i.addEventListener(ev,e=>{ e.stopPropagation(); if(ev==='keydown'&&e.code==='Escape'){ e.preventDefault(); loreClose(); } });
window.addEventListener('keydown',e=>{ if(LORE.open&&e.code==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); loreClose(); } },true);
loreEl.querySelector('[data-x]').addEventListener('click',()=>loreClose());
loreUI.f.addEventListener('submit',e=>{ e.preventDefault(); const v=loreUI.i.value.trim(); if(!v) return; loreUI.i.value=''; loreAsk(v); });
loreUI.c.addEventListener('click',e=>{ const b=e.target.closest('button'); if(b&&b.dataset.q) loreAsk(b.dataset.q); });
function loreMsg(who,text,src){ const m=document.createElement('div'); m.className='m '+who; m.textContent=text; if(src){ const s=document.createElement('small'); s.textContent=src; m.appendChild(s); } loreUI.l.appendChild(m); loreUI.l.scrollTop=loreUI.l.scrollHeight; return m; }
function loreChips(K){ const open=K.topics.filter(t=>!LORE.asked[tKey(K,t)]), list=(open.length?open:K.topics).slice(0,3);
  loreUI.c.innerHTML=''; for(const t of list){ const b=document.createElement('button'); b.type='button'; b.textContent=t.q; b.dataset.q=t.q; loreUI.c.appendChild(b); } }
function loreAsk(text){ const K=LORE.open; if(!K||LORE.busy) return; loreMsg('p',text);
  const r=loreAnswer(K,text); if(!r) return; LORE.busy=true; const dots=loreMsg('k typing','…');
  // a short pause, as if the old one is remembering
  setTimeout(()=>{ dots.remove(); LORE.busy=false; if(LORE.open!==K) return; loreMsg('k',r.text,r.src); loreChips(K); tone('sine',300,340,0.05,0.02);
    if(r.topic) loreProgress(K); if(r.bye) setTimeout(()=>{ if(LORE.open===K) loreClose(); },1400); },Math.min(1100,350+r.text.length*2)); }
function loreProgress(K){ const n=K.topics.filter(t=>LORE.asked[tKey(K,t)]).length;
  if(n===K.topics.length&&!LORE.asked[K.id+':*']){ LORE.asked[K.id+':*']=1; loreSave(); addWill(3,'вислухав усе, що знає '+K.short); toast(K.who+' розповів'+(K.id==='ata'?'а':'')+' все, що пам\'ятав'+(K.id==='ata'?'а':'')); } }
function loreOpen(K){ if(LORE.open||!K.e||G.state!=='play') return; const e=K.e; LORE.open=K; LORE.last=null;
  if(!LORE.seen[K.id]){ LORE.seen[K.id]=1; loreSave(); }
  G.talk={e}; e.talking=true; P.speed=0; P.block=false; P.charging=false; if(P.drawing){ P.drawing=false; aimLine.visible=false; } for(const k in keys) keys[k]=false; unlockMouse();
  loreUI.n.textContent=K.who; loreUI.r.textContent=K.role; loreUI.l.innerHTML=''; document.body.classList.add('lore-on'); loreEl.hidden=false;
  const first=!LORE.asked[K.id+':met']; LORE.asked[K.id+':met']=1; loreSave(); loreMsg('k',first?K.hello:K.again); loreChips(K);
  // focus a moment later, so the E that opened the window is not typed into it
  setTimeout(()=>{ if(LORE.open===K&&!isTouch) loreUI.i.focus(); },120); }
function loreClose(){ const K=LORE.open; if(!K) return; LORE.open=null; LORE.busy=false; loreEl.hidden=true; document.body.classList.remove('lore-on'); loreUI.i.blur();
  if(K.e) K.e.talking=false; if(G.talk&&G.talk.e===K.e) G.talk=null; try{ canvas.focus(); }catch(err){} if(G.state==='play') lockMouse(); }
FEAT.lore=LORE; FEAT.loreAnswer=loreAnswer;

// ---------- in the world: talk prompt, the marked keeper, finding the hidden ones, their names ----------
{ const _in=FEAT.inter; FEAT.inter=function(list){ _in(list); if(LORE.open||G.talk||G.cine||P.mounted||D.on||P.dead) return;
    for(const K of KEEPERS){ const e=K.e; if(!e||e.dead||dP(e.pos)>4.2) continue; list.push({x:e.pos.x,z:e.pos.z,r:4.2,label:'Говорити: '+(LORE.seen[K.id]||!K.secret?K.short:K.stranger.toLowerCase()),go:()=>loreOpen(K)}); } }; }
{ const _sm=FEAT.sideMarks; FEAT.sideMarks=function(list){ _sm(list); const K=KEEPERS[0];
    if(K.e&&!LORE.asked[K.id+':met']&&['camp','mount','free'].includes(G.phase)&&!D.on&&dP(K.e.pos)<120) list.push({x:K.e.pos.x,z:K.e.pos.z,label:'Клеон, історик',h:2.2}); }; }
const loreMark=(()=>{ const m=document.createElement('div'); m.className='qmark lore-q'; m.textContent='?'; m.hidden=true; fxLayer.appendChild(m); return m; })();
let loreT=0;
function loreTick(real){ const play=G.state==='play';
  if(LORE.open&&(!play||P.dead||G.cine)) loreClose();
  for(const K of KEEPERS){ const e=K.e; if(!e) continue; if(e.asleep){ e.asleep=false; e.root.visible=true; }
    if(LORE.open===K&&e.h&&e.h.root){ e.facing=turnTo(e.facing,Math.atan2(P.pos.x-e.pos.x,P.pos.z-e.pos.z),3*real); } }
  // the historian stands marked until Argis has spoken with him
  const H=KEEPERS[0].e; let on=false;
  if(H&&play&&!G.talk&&!LORE.asked['kleon:met']&&dP(H.pos)<70){ const s=toScreen(H.pos.x,H.pos.y+2.8,H.pos.z); on=s.z<1&&s.nx>-1&&s.nx<1&&s.ny>-1&&s.ny<1; if(on){ loreMark.style.left=s.x+'px'; loreMark.style.top=s.y+'px'; } }
  loreMark.hidden=!on;
  // the hidden ones call out when Argis comes close
  loreT-=real; if(loreT<=0&&play&&!P.mounted){ loreT=0.4;
    for(const K of KEEPERS){ if(!K.secret||LORE.seen[K.id]||!K.e) continue; if(dP(K.e.pos)<7.5){ LORE.seen[K.id]=1; loreSave(); bark(K.stranger,K.call,3.4); sfx.will();
        toast('Таємний хранитель пам\'яті: '+K.who+' ('+loreFound()+' / '+loreSecrets+')'); addWill(2,'знайшов хранителя пам\'яті'); } } }
  // name and role over their heads
  const N=NAMEP; if(N.e&&N.e.keeper){ const K=N.e.keeper, known=LORE.seen[K.id]||!K.secret; const nm=known?K.who:K.stranger, rl=known?K.role:''; if(N.n.textContent!==nm) N.n.textContent=nm; if(N.r.textContent!==rl) N.r.textContent=rl; } }
// freeing the mouse for typing must not pause the game (pointer-lock loss normally does)
{ const _pz=pause; pause=function(){ if(LORE.open&&!document.hidden) return; _pz(); }; }
{ const _nc=nameCands; nameCands=function(){ return _nc().concat(KEEPERS.map(K=>K.e).filter(e=>e&&e.root)); }; }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); loreTick(real); }; }
{ const _lg=FEAT.legacy; FEAT.legacy=function(L){ _lg(L); const met=KEEPERS.filter(K=>LORE.asked[K.id+':met']).length;
    if(met===KEEPERS.length) L.push('Аргіс розпитав усіх трьох хранителів пам\'яті табору: Клеона, бабу Ату й діда Оріка.'); else if(met) L.push('Аргіс розпитував хранителів пам\'яті табору ('+met+' з '+KEEPERS.length+').'); }; }
/* =====================================================================
   39. A DEEP RIVER: THE FORD IS THE ONLY WAY ACROSS
   The channel is cut ~3 m deep everywhere except the ford. Argis and
   his horse cannot enter water deeper than DEEP_RIVER; they slide along
   the edge instead and get a hint toward the ford. NPCs that stray into
   the channel wade at chest height instead of sinking out of sight.
   ===================================================================== */
const DEEP_RIVER=1.3;
function deepAt(x,z){ return Math.abs(z-riverZ(x))<9 && waterDepth(x,z)>DEEP_RIVER; }
const RIVERX={hintT:0, said:0, markT:0};
{ const _up=updatePlayer;
  updatePlayer=function(dt){
    const ox=P.pos.x, oz=P.pos.z; _up(dt);
    if(P.dead||!deepAt(P.pos.x,P.pos.z)) return;
    if(!deepAt(ox,oz)){
      // slide along the edge: keep whichever axis of the step stays shallow
      if(!deepAt(P.pos.x,oz)) P.pos.z=oz; else if(!deepAt(ox,P.pos.z)) P.pos.x=ox; else { P.pos.x=ox; P.pos.z=oz; }
      P.speed=Math.min(P.speed,P.mounted?3:2);
    } else {
      // spawned or knocked into the channel: carry back to the nearest bank
      const s=P.pos.z>riverZ(P.pos.x)?1:-1; P.pos.z+=s*Math.max(4,dt*8);
    }
    if(P.mounted&&Math.random()<dt*2) splash(P.pos,3);
    if(RIVERX.hintT<=0){
      RIVERX.hintT=6; RIVERX.markT=12;
      const d=Math.round(Math.abs(P.pos.x-FORD.x)), side=FORD.x<P.pos.x?'на схід':'на захід';
      toast(P.mounted?`Кінь хропе й не йде у вир. Брід ${side}, кроків ${d}.`:`Тут глибоко, течія зіб'є з ніг. Брід ${side}, кроків ${d}.`);
      if(!RIVERX.said++ && G.squad&&G.squad.length) bark('Табіт','Не лізь у вир! Переходимо бродом, там по коліна.',3.6);
    }
  };
}
{ const _post=FEAT.post; FEAT.post=function(real){ _post(real); RIVERX.hintT-=real; RIVERX.markT-=real; }; }
{ const _sm=FEAT.sideMarks; FEAT.sideMarks=function(list){ _sm(list);
    if(RIVERX.markT>0&&!list.some(m=>m.label==='Брід')) list.push({x:FORD.x,z:FORD.z,label:'Брід',h:1}); }; }
{ const _fa=floorAt; floorAt=function(x,z){ const h=_fa(x,z); return Math.abs(z-riverZ(x))<11?Math.max(h,WATER_Y-1.15):h; }; }
/* ================= Argis's new body: how he holds things ================= */
if(P.h.hero){
  P.spear.rotation.x=Math.PI/2; P.spear.position.y=0.1;   // the shaft lies in the fist like the sword does
  // the shield arm: the hand is brought in front of the chest and the elbow follows, instead of a stiff raised arm
  const AR={k:0,T:new V(),pole:new V(),q:[new T3.Quaternion(),new T3.Quaternion()]};
  FEAT.heroArms=function(h,dt){
    const on=PSHIELD.visible&&!P.mounted&&!P.dead&&!FIST.on, up=P.block||P.bashT>0, roll=h.clip&&h.clip.name==='Roll', want=on&&!roll&&(up||h.stance)?1:0;
    AR.k=lerp(AR.k,want,1-Math.exp(-(up?26:12)*dt)); if(AR.k<0.02) return;
    const B=h.ikB.L; AR.q[0].copy(B[0].quaternion); AR.q[1].copy(B[1].quaternion);
    const kick=P.shieldKick||0, bash=P.bashT>0?Math.sin(clamp(1-P.bashT/0.62,0,1)*Math.PI):0;
    if(up) AR.T.set(0.07,1.36,0.52-0.16*kick+0.28*bash); else AR.T.set(0.3,1.2,0.38);
    h.root.updateMatrixWorld(true); h.body.localToWorld(AR.T); AR.pole.set(0.7,-0.75,-0.1).transformDirection(h.root.matrixWorld);
    ik2(B[0],B[1],B[2],AR.T,AR.pole,1);
    for(let i=0;i<2;i++) B[i].quaternion.copy(AR.q[i].slerp(B[i].quaternion,AR.k)); };
  // the gorytos: a flat leather case for the bow and the arrows, hung low behind the left hip where the swinging hand never touches it
  { const g=P.gorytos; for(const o of g.children.slice()) g.remove(o); const lea=new T3.MeshStandardMaterial({color:'#6e2c1e',roughness:0.8}), dark=mat('#3a2216'), gold=new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.6,roughness:0.35,emissive:new T3.Color('#2a1a00')});
    const S=new T3.Shape(); S.moveTo(-0.045,-0.36); S.quadraticCurveTo(0,-0.4,0.045,-0.36); S.lineTo(0.1,0.12); S.quadraticCurveTo(0.03,0.17,-0.1,0.13); S.closePath();
    const ex=(sh,d,b)=>new T3.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:1,curveSegments:6}).translate(0,0,-d/2), add=(geo,m,x,y,z)=>{ const o=new T3.Mesh(geo,m); o.position.set(x||0,y||0,z||0); o.castShadow=true; g.add(o); return o; };
    add(ex(S,0.03,0.012),lea); const pl=add(new T3.BoxGeometry(0.12,0.2,0.008),gold,0,-0.06,0.031); pl.rotation.z=0.02; for(let i=0;i<3;i++) add(new T3.TorusGeometry(0.02,0.005,4,10),dark,0,-0.12+i*0.06,0.036);
    add(new T3.BoxGeometry(0.2,0.022,0.06),gold,0,0.115,0);
    for(let i=0;i<5;i++){ const x=-0.075+i*0.018, a=add(new T3.CylinderGeometry(0.004,0.004,0.16,4),mat('#c9a878'),x,0.2,-0.008+0.008*(i%2)); a.rotation.z=(i-2)*-0.03; const f=add(new T3.BoxGeometry(0.004,0.07,0.022),mat(i%2?'#e8dcc0':'#8e2f22'),x+(i-2)*0.003,0.25,a.position.z); f.rotation.z=a.rotation.z; }
    // the upper limb of the bow: a double curve ending in a hook
    const C=new T3.CatmullRomCurve3([[0.05,0.08],[0.09,0.2],[0.075,0.31],[0.02,0.38],[0.0,0.45],[0.035,0.49]].map(q=>new V(q[0],q[1],0))); P.stowBow=add(new T3.TubeGeometry(C,14,0.011,5),mat('#8a5a2e'));
    g.position.set(0.17,-0.1,-0.2); g.rotation.set(0.22,2.35,0.3,'YXZ'); }
}
/* ================= Feeding the horse =================
   On foot by the horse's head (E, or H anywhere near him) Argis puts down a bowl of millet; the horse eats for a few seconds,
   calms down, gets his strength back and stays fed for a while: a gallop tires him less and he fears less.
   Handfuls of millet are carried in a pouch and filled at the sacks by the pen in the camp. */
const FEED={max:4,t:-1,dur:6.2,fedFor:240,chew:0,first:false,bowl:null,grain:null,sack:null};
P.oats=LOADED&&LOADED.oats!=null?LOADED.oats:2; P.horseFed=0;
{ const wood=mat('#6b4526'), rimM=mat('#8a5c34'), millet=new T3.MeshStandardMaterial({color:'#dcb45a',roughness:1}), sackM=mat('#b89a6a'), tieM=mat('#6a4426');
  const g=new T3.Group(), b=new T3.Mesh(new T3.LatheGeometry([[0,0],[0.14,0.005],[0.22,0.06],[0.27,0.15],[0.25,0.15],[0.2,0.07],[0,0.03]].map(q=>new T3.Vector2(q[0],q[1])),16),wood); g.add(b);
  const rm=new T3.Mesh(new T3.TorusGeometry(0.26,0.014,5,18).rotateX(Math.PI/2),rimM); rm.position.y=0.15; g.add(rm);
  const gr=new T3.Mesh(new T3.SphereGeometry(0.225,14,5,0,TAU,0,Math.PI/2),millet); gr.scale.y=0.28; gr.position.y=0.1; g.add(gr);
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); g.visible=false; scene.add(g); FEED.bowl=g; FEED.grain=gr;
  // open sacks of millet by the gate of the pen
  const S={x:G.pen.x+8.3,z:G.pen.z+4.2}, sg=new T3.Group(); FEED.sack=S;
  [[0,0,1],[0.62,0.18,0.85],[0.2,-0.6,0.92]].forEach((q,i)=>{ const s=new T3.Group(); const body=new T3.Mesh(new T3.LatheGeometry([[0,0],[0.26,0.01],[0.33,0.16],[0.32,0.42],[0.25,0.6],[0.29,0.68],[0.26,0.69],[0.22,0.6]].map(v=>new T3.Vector2(v[0],v[1])),12),sackM); s.add(body);
    const top=new T3.Mesh(new T3.SphereGeometry(0.235,12,5,0,TAU,0,Math.PI/2),i===2?tieM:millet); top.scale.y=0.35; top.position.y=0.6; s.add(top); s.position.set(q[0],0,q[1]); s.scale.setScalar(q[2]); s.rotation.y=i*1.3; sg.add(s); });
  sg.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); sg.position.set(S.x,groundH(S.x,S.z),S.z); scene.add(sg); obstacles.push({x:S.x+0.25,z:S.z-0.1,r:0.8}); }
const handfuls=n=>n+' '+(n===1?'жменя':n>1&&n<5?'жмені':'жмень');
// the muzzle of a grazing horse is this far in front of him
const muzzle=()=>({x:HS.pos.x+Math.sin(HS.heading)*FEED.reach,z:HS.pos.z+Math.cos(HS.heading)*FEED.reach}); FEED.reach=1.72;
const canFeed=()=>G.state==='play'&&!P.mounted&&!P.dead&&!G.cine&&!G.talk&&!G.duelOn&&!D.on&&!NET.on&&!G.night&&!P.mA&&!P.dA&&FEED.t<0&&!contestBusy()&&horseDist()<4.2&&HS.speed<0.5;
function feedHorse(){
  if(!canFeed()) return;
  if(P.horseFed>FEED.fedFor-60){ toast('Кінь ситий, більше не хоче'); return; }
  if(P.oats<1){ toast('Просо скінчилося. Набери в мішках біля загону в таборі'); return; }
  P.oats--; FEED.t=0; FEED.chew=0.9; HS.called=false; HS.speed=0; P.speed=0; P.strikeT=-1; P.charging=false;
  const m=muzzle(); FEED.bowl.position.set(m.x,groundH(m.x,m.z),m.z); FEED.grain.scale.set(1,0.28,1); FEED.grain.visible=true;
  // he steps up beside the head, never through the horse
  const side=Math.sign(angDiff(HS.heading,Math.atan2(P.pos.x-HS.pos.x,P.pos.z-HS.pos.z)))||1, rx=Math.cos(HS.heading)*side, rz=-Math.sin(HS.heading)*side;
  FEED.from=P.pos.clone(); FEED.to={x:m.x+rx*0.95,z:m.z+rz*0.95};
}
function fillMillet(){ if(P.oats>=FEED.max){ toast('Торба вже повна'); return; } P.oats=FEED.max; sfx.dig(); toast('Торба повна проса: '+handfuls(P.oats)); }
function feedStop(){ FEED.t=-1; FEED.bowl.visible=false; }
window.addEventListener('keydown',e=>{ if(e.code==='KeyH'&&!e.repeat&&G.state==='play'&&!LORE.open) feedHorse(); });
{ const _in=FEAT.inter; FEAT.inter=function(list){ _in(list);
    if(canFeed()){ const m=muzzle(); if(P.horseFed<=FEED.fedFor-60) list.push({x:m.x,z:m.z,r:2.6,label:P.oats>0?'Нагодувати коня просом'+(isTouch?'':' (або H)'):'Нагодувати коня: торба порожня',go:feedHorse}); }
    if(!P.mounted&&!G.night&&!D.on&&P.oats<FEED.max) list.push({x:FEED.sack.x+0.25,z:FEED.sack.z-0.1,r:2.6,label:'Набрати проса для коня',go:fillMillet}); }; }
{ const _fm=FEAT.footMove; FEAT.footMove=function(t,dt,run){ const r=_fm(t,dt,run); return FEED.t>=0&&FEED.t<1.5?0:r; }; }
{ const _fp=FEAT.footPose; FEAT.footPose=function(p,dt){ _fp(p,dt); if(FEED.t<0||FEED.t>=1.5||P.mounted) return;
    const k=clamp(FEED.t/0.4,0,1), m=FEED.bowl.position; P.pos.x=lerp(FEED.from.x,FEED.to.x,k); P.pos.z=lerp(FEED.from.z,FEED.to.z,k); P.heading=turnTo(P.heading,Math.atan2(m.x-P.pos.x,m.z-P.pos.z),12*dt);
    if(FEED.t>=0.4&&!FEED.bent){ FEED.bent=true; clipOn(P.h,'PickUp',{ts:cd('PickUp')/1.1,dur:1.1,fade:0.12}); }
    if(FEED.t>=0.9&&!FEED.bowl.visible){ FEED.bowl.visible=true; noise(0.12,500,260,1,0.08); } }; }
{ const _post=FEAT.post; FEAT.post=function(real){ _post(real); if(G.state!=='play') return;
    if(P.horseFed>0) P.horseFed=Math.max(0,P.horseFed-real);
    if(FEED.t<0) return; const dt=Math.min(real,0.1); FEED.t+=dt;
    if(P.mounted||P.mA||HS.called||HS.speed>1||P.dead||G.cine){ if(FEED.t<FEED.dur*0.6) P.oats=Math.min(FEED.max,P.oats+1); FEED.bent=false; feedStop(); return; }   // called away before he has eaten: the millet goes back into the pouch
    const e=clamp((FEED.t-1.4)/(FEED.dur-1.8),0,1); FEED.grain.scale.set(1-0.35*e,0.28*(1-e)+0.01,1-0.35*e); FEED.grain.visible=e<0.97;
    FEED.chew-=dt; if(FEED.t>1.4&&FEED.chew<=0){ FEED.chew=rand(0.28,0.42); noise(0.06,900,420,1.4,0.06); if(Math.random()<0.6) chips.emit(FEED.bowl.position.x+rand(-0.15,0.15),FEED.bowl.position.y+0.2,FEED.bowl.position.z+rand(-0.15,0.15),rand(-0.5,0.5),rand(0.4,1.1),rand(-0.5,0.5),0.4,0.86,0.7,0.35,6); }
    if(FEED.t>=FEED.dur){ FEED.bent=false; feedStop(); P.horseFed=FEED.fedFor; P.fear=0; P.stamina=100; P.tired=false; sfx.neigh(); floatText(HS.pos.x,HS.pos.y+2.6,HS.pos.z,'Кінь ситий і спокійний','info');
      toast('Кінь ситий: менше стомлюється й лякається. У торбі '+(P.oats?handfuls(P.oats):'порожньо')); if(!FEED.first){ FEED.first=true; if(!(LOADED&&LOADED.fedOnce)) addWill(2,'подбав про коня'); } } }; }
/* ================= Painted textures survive a graphics driver reset =================
   When the graphics card resets, the browser wipes every canvas, and all the textures the game painted itself came back empty:
   black ground, black yurts, no grass. Small PNG copies are kept in ordinary memory and painted back when the picture returns. */
const TEXKEEP={list:[],seen:new WeakSet(),busy:false};
function texScan(){ const slots=['map','alphaMap','normalMap','roughnessMap','bumpMap','emissiveMap','aoMap'];
  const look=t=>{ if(!t||!t.isTexture||TEXKEEP.seen.has(t)||!(t.image instanceof HTMLCanvasElement)) return; TEXKEEP.seen.add(t); TEXKEEP.list.push({t,blob:null,v:-1}); };
  scene.traverse(o=>{ if(!o.material) return; for(const m of Array.isArray(o.material)?o.material:[o.material]){ for(const k of slots) look(m[k]); if(m.uniforms) for(const k in m.uniforms) look(m.uniforms[k]&&m.uniforms[k].value); } }); look(CLOUD_TEX); }
// copied right after loading, a few at a time while the title is on the screen; a texture repainted since its copy is copied again
function texSave(e){ return new Promise(done=>{ const v=e.t.version, lost=CTX_T; const end=b=>{ if(lost===CTX_T&&!CTX_LOST){ if(b) e.blob=b; e.v=v; } done(); }; try{ e.t.image.toBlob(end,'image/webp',0.92); }catch(err){ end(null); } }); }
async function texPass(){ if(TEXKEEP.busy) return; TEXKEEP.busy=true; try{ texScan(); const L=TEXKEEP.list.filter(q=>q.v!==q.t.version).sort((a,b)=>b.t.image.width*b.t.image.height-a.t.image.width*a.t.image.height); for(let i=0;i<L.length&&!CTX_LOST;i+=4){ await Promise.all(L.slice(i,i+4).map(texSave)); await new Promise(r=>setTimeout(r,G.state==='play'?60:5)); } }catch(err){ console.warn('texture copies',err); } TEXKEEP.busy=false; }
const blankCanvas=c=>{ try{ const s=document.createElement('canvas'); s.width=s.height=8; const x=s.getContext('2d'); x.drawImage(c,0,0,8,8); return !x.getImageData(0,0,8,8).data.some(v=>v); }catch(err){ return true; } };
async function texRestore(){ let n=0; for(const e of TEXKEEP.list){ if(!e.blob||!blankCanvas(e.t.image)) continue; try{ const bm=await createImageBitmap(e.blob), old=e.t.image;
      const paint=c=>{ const x=c.getContext('2d'); x.save(); x.setTransform(1,0,0,1,0,0); x.globalAlpha=1; x.globalCompositeOperation='source-over'; x.drawImage(bm,0,0); x.restore(); };
      paint(old); if(blankCanvas(old)){ const c=document.createElement('canvas'); c.width=old.width; c.height=old.height; paint(c); e.t.image=c; }   // the old canvas may stay dead for good: hand the texture a new one
      bm.close(); e.t.needsUpdate=true; e.v=e.t.version; n++; }catch(err){ console.warn('texture restore',err); } }
  TEXKEEP.restored=(TEXKEEP.restored||0)+n; return n; }
setTimeout(texPass,50); setInterval(()=>{ if(!document.hidden&&!CTX_LOST) texPass(); },20000);
{ const _r=window.__volyaRestored; window.__volyaRestored=()=>{ if(_r) _r(); for(const ms of [60,1500,5000]) setTimeout(texRestore,ms); }; }
/* ================= The look of the steppe: short grass underfoot and a real sky ================= */
// ---------- short grass: one draw call that follows the camera; height, colour and density come from textures baked from the ground ----------
const TURF={mesh:null,N:0};
if(GROUND_MESH&&!isTouch) try{ (function(){
  const pr=GROUND_MESH.geometry.parameters, nx=pr.widthSegments+1, nz=pr.heightSegments+1, pos=GROUND_MESH.geometry.attributes.position, col=GROUND_MESH.geometry.attributes.color, H=new Uint16Array(nx*nz*4), hf=T3.DataUtils.toHalfFloat;
  const noise=(x,z)=>0.5+0.28*Math.sin(x*0.21+Math.cos(z*0.17)*2.3)+0.22*Math.sin(z*0.37-x*0.29+Math.sin(x*0.11)*2);
  for(let i=0;i<nx*nz;i++){ const x=pos.getX(i), z=pos.getZ(i), dc=Math.hypot(x-CAMP.x,z-CAMP.z), vd=Math.abs(z-riverZ(x)); let k=1;
    if(dc<72) k=(dc<12?0.2:0.85)*smooth(0.3,0.75,noise(x,z)); if(Math.hypot(x-PCAMP.x,z-PCAMP.z)<22) k=0.25*noise(x,z); if(trailDist(x,z)<2.2) k=0; if(vd<9) k=0; else if(vd<12) k*=(vd-9)/3; if(scorchAt(x,z)>0.25) k=0; if(inArena(x,z)) k=0; if(Math.hypot(x-SHRINE.x,z-SHRINE.z)<5) k=0;
    // height in red, density in green, how green the turf is in blue
    H[i*4]=hf(pos.getY(i)); H[i*4+1]=hf(k); H[i*4+2]=hf(clamp((col.getY(i)-col.getX(i))*6+0.5,0,1)); H[i*4+3]=hf(1); }
  const tx=new T3.DataTexture(H,nx,nz,T3.RGBAFormat,T3.HalfFloatType); tx.magFilter=tx.minFilter=T3.LinearFilter; tx.needsUpdate=true;
  const MAXN=15000, L=46, g=new T3.InstancedBufferGeometry(), P0=[], I=[]; let v=0;   // a tuft: four bent blades of three triangles
  for(let b=0;b<4;b++){ const a=b*1.7+0.3, r=0.05+0.03*b, cx=Math.sin(a)*r, cz=Math.cos(a)*r, dx=Math.cos(a*2.1), dz=Math.sin(a*2.1), h=0.75+0.25*((b*7)%4)/3, w=0.013; for(const [s,y] of [[-1,0],[1,0],[-0.75,0.55],[0.75,0.55],[0,1]]) P0.push(cx+dx*w*s+Math.sin(a)*0.07*y*y,y*h,cz+dz*w*s+Math.cos(a)*0.07*y*y); I.push(v,v+1,v+2,v+1,v+3,v+2,v+2,v+3,v+4); v+=5; }
  g.setAttribute('position',new T3.Float32BufferAttribute(P0,3)); g.setAttribute('normal',new T3.Float32BufferAttribute(P0.map((q,i)=>i%3===1?1:0),3)); g.setIndex(I);
  const off=new Float32Array(MAXN*4); for(let i=0;i<MAXN*4;i++) off[i]=Math.random(); g.setAttribute('aOff',new T3.InstancedBufferAttribute(off,4)); g.instanceCount=MAXN; g.boundingSphere=new T3.Sphere(new V(),1e4);
  const U={uTurf:{value:tx},uCam:{value:new T3.Vector2()},uWindT:WIND_T,uStorm:STORM_U}, m=new T3.MeshLambertMaterial({color:'#ffffff',side:T3.DoubleSide});
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,U); cloudify(sh,false);
    sh.vertexShader='attribute vec4 aOff; uniform sampler2D uTurf; uniform vec2 uCam; uniform float uWindT; uniform float uStorm; varying vec3 vTurf;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      vec2 wp=uCam+mod(aOff.xy*${L.toFixed(1)}-uCam,${L.toFixed(1)})-${(L/2).toFixed(1)}; float ds=length(wp-uCam);
      vec2 tuv=vec2((wp.x+240.0)/2.0+0.5,(wp.y+240.0)/2.0+0.5)/vec2(${nx}.0,${nz}.0); vec4 gd=texture2D(uTurf,tuv);
      float on=smoothstep(aOff.z*0.9,aOff.z*0.9+0.12,gd.g)*(1.0-smoothstep(${(L*0.33).toFixed(1)},${(L*0.49).toFixed(1)},ds));
      float hg=(0.13+0.17*aOff.w)*on, an=aOff.w*43.0, ca=cos(an), sa=sin(an), wd=1.0+ds*0.075;
      vec3 q=vec3(position.x*ca-position.z*sa,position.y,position.x*sa+position.z*ca); q.xz*=wd*on;
      float sway=(0.35+uStorm)*sin(uWindT*2.1+wp.x*0.35+wp.y*0.22)+0.5*sin(uWindT*0.7+wp.x*0.05); q.xz+=vec2(0.86,0.5)*sway*0.11*position.y*position.y*on;
      vec3 transformed=vec3(wp.x+q.x,gd.r-0.015+q.y*hg,wp.y+q.z);
      float gr=clamp(gd.b*0.7+aOff.z*0.3,0.0,1.0); vTurf=mix(vec3(0.27,0.205,0.085),vec3(0.115,0.145,0.04),gr)*(0.6+0.75*position.y)+vec3(0.045,0.032,0.008)*position.y*position.y;`)
      .replace(' vCloudP=','\n vCloudP=');
    if(!/vCloudP=\(modelMatrix/.test(sh.vertexShader)) sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>','vCloudP=transformed.xz;\n#include <project_vertex>');
    sh.fragmentShader='varying vec3 vTurf;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=vTurf;').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize((viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz);'); };
  const im=new T3.Mesh(g,m); im.frustumCulled=false; im.receiveShadow=true; im.castShadow=false; im.renderOrder=0; scene.add(im); TURF.mesh=im; TURF.U=U; TURF.g=g; TURF.max=MAXN;
})(); }catch(err){ console.warn('turf',err); }
const _td=new V();
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); crowdLod(); if(TURF.mesh){ const lv=DIET.weak?4:QUAL.level, n=Math.round(TURF.max*[1,0.75,0.5,0.28,0][lv]); TURF.g.instanceCount=n; TURF.mesh.visible=n>0; camera.getWorldDirection(_td); TURF.U.uCam.value.set(camera.position.x+_td.x*14,camera.position.z+_td.z*14); } }; }

// ---------- the sky: colours of the hour, a glow round the sun and drifting clouds lit from below, all in one shader ----------
const SKYFX={U:null};
try{ (function(){ const N=256, F=new Float32Array(N*N); for(let o=0,f=4,a=1;o<6;o++,f*=2,a*=0.55){ const g=Array.from({length:f*f},Math.random), s=t=>t*t*(3-2*t); for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const u=x/N*f, v=y/N*f, i=u|0, j=v|0, p=s(u-i), q=s(v-j), G1=(m,n)=>g[(n%f)*f+m%f]; F[y*N+x]+=a*((G1(i,j)*(1-p)+G1(i+1,j)*p)*(1-q)+(G1(i,j+1)*(1-p)+G1(i+1,j+1)*p)*q); } }
  let mn=1e9,mx=-1e9; for(const v of F){ mn=Math.min(mn,v); mx=Math.max(mx,v); } const D8=new Uint8Array(N*N*4); for(let i=0;i<N*N;i++){ D8[i*4]=D8[i*4+1]=D8[i*4+2]=255*(F[i]-mn)/(mx-mn); D8[i*4+3]=255; }
  const t=new T3.DataTexture(D8,N,N,T3.RGBAFormat); t.wrapS=t.wrapT=T3.RepeatWrapping; t.magFilter=T3.LinearFilter; t.minFilter=T3.LinearMipmapLinearFilter; t.generateMipmaps=true; t.needsUpdate=true;
  const U=SKYFX.U={uN:{value:t},uTop:{value:new T3.Color()},uMid:{value:new T3.Color()},uHor:{value:new T3.Color()},uSunC:{value:new T3.Color()},uSun:{value:SUN_DIR},uT:{value:0},uNight:{value:0},uStorm:STORM_U};
  sky.material=new T3.ShaderMaterial({uniforms:U,side:T3.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:`uniform sampler2D uN; uniform vec3 uTop,uMid,uHor,uSunC,uSun; uniform float uT,uNight,uStorm; varying vec3 vD;
      void main(){ vec3 d=normalize(vD); float y=max(d.y,0.0); vec3 c=mix(uHor,uMid,smoothstep(0.0,0.2,y)); c=mix(c,uTop,smoothstep(0.1,0.75,y));
        float s=max(dot(d,normalize(uSun)),0.0), day=1.0-uNight; c+=uSunC*(pow(s,6.0)*0.16+pow(s,40.0)*0.35)*day*(1.0-uStorm*0.8);
        if(d.y>0.015){ vec2 p=d.xz/(d.y+0.16); float a=texture2D(uN,p*0.055+vec2(uT*0.0011,uT*0.0006)).r, b=texture2D(uN,p*0.19+vec2(uT*0.0021,-uT*0.0004)).r, e=texture2D(uN,p*0.055+normalize(uSun.xz+1e-4)*0.012+vec2(uT*0.0011,uT*0.0006)).r;
          float n=a*0.72+b*0.28, k=smoothstep(0.50-uStorm*0.25,0.74-uStorm*0.15,n)*smoothstep(0.015,0.16,d.y); vec3 lit=mix(uMid*0.72+uTop*0.12,uSunC*0.62+uHor*0.5,clamp(0.55+(a-e)*5.0,0.0,1.0)); lit=mix(lit,uHor*0.55,uStorm*0.7)*mix(1.0,0.45,uNight); c=mix(c,lit,k*mix(0.82,0.5,uNight)); }
        gl_FragColor=vec4(c,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}); sky.renderOrder=-10; for(const cl of CLOUDS) cl.visible=false; })();
  { const _p=FEAT.post; FEAT.post=function(real){ _p(real); const U=SKYFX.U, S=todSample(TOD.cur); U.uT.value+=real; U.uHor.value.copy(FOG); U.uMid.value.copy(S.mid); U.uTop.value.copy(S.top); U.uSunC.value.copy(S.sun); U.uNight.value=S.night; if(STORM_U.value>0.01){ U.uMid.value.lerp(FOG,STORM_U.value*0.8); U.uTop.value.lerp(FOG,STORM_U.value*0.6); } }; }
}catch(err){ console.warn('sky',err); }
/* ================= Cheaper light: matte things do not need the physical shader ================= */
// Felt, wood, earth, grass and cloth have no shine, yet every one of their pixels ran the full physically based formula. three.js picks
// the shader by the material's type, so the same object (with every reference to it) is switched to the plain diffuse shader in place.
function matteOne(m){ if(!m||m._matte||m._keep||!m.isMeshStandardMaterial||m.isMeshPhysicalMaterial) return;
  if(m.metalness>0.05||m.roughness<0.78||m.envMap||m.normalMap||m.roughnessMap||m.metalnessMap||m.name==='Skin'){ if(m.name==='Skin') m._keep=true; return; }
  m._matte=true; if(m.defines){ m.defines=Object.assign({},m.defines); delete m.defines.STANDARD; } m.type='MeshLambertMaterial'; m.isMeshStandardMaterial=false; m.isMeshLambertMaterial=true; m.specularMap=null; m.reflectivity=1; m.refractionRatio=0.98; m.combine=T3.MultiplyOperation; m.needsUpdate=true; }
function matteAll(m){ if(Array.isArray(m)) for(const x of m) matteOne(x); else matteOne(m); }
{ // a copy of a switched material has to be switched as well, not left half way between the two
  const P0=T3.MeshStandardMaterial.prototype, _clone=P0.clone; P0.clone=function(){ const c=_clone.call(this); if(this._matte){ c._matte=false; c.type='MeshStandardMaterial'; matteOne(c); } return c; }; }
scene.traverse(o=>{ if(o.isMesh) matteAll(o.material); });

// ---------- the ground in tiles: only the part in front of the camera is drawn ----------
if(GROUND_MESH) try{ (function(){ const G0=GROUND_MESH.geometry, pr=G0.parameters, nx=pr.widthSegments, nz=pr.heightSegments, ix=G0.index, CX=6, CZ=10, pos=G0.attributes.position;
  for(let a=0;a<CX;a++) for(let b=0;b<CZ;b++){ const x0=Math.floor(nx*a/CX), x1=Math.floor(nx*(a+1)/CX), z0=Math.floor(nz*b/CZ), z1=Math.floor(nz*(b+1)/CZ), I=new Uint32Array((x1-x0)*(z1-z0)*6), box=new T3.Box3(), v=new V(); let k=0;
    for(let z=z0;z<z1;z++) for(let x=x0;x<x1;x++){ const q=(z*nx+x)*6; for(let j=0;j<6;j++){ const id=ix.getX(q+j); I[k++]=id; if((x+z)%2===0||x===x0||x===x1-1||z===z0||z===z1-1) box.expandByPoint(v.fromBufferAttribute(pos,id)); } }
    const g=new T3.BufferGeometry(); for(const n in G0.attributes) g.setAttribute(n,G0.attributes[n]); g.setIndex(new T3.BufferAttribute(I,1)); g.boundingBox=box; g.boundingSphere=box.getBoundingSphere(new T3.Sphere()); g.boundingSphere.radius+=2;
    const t=new T3.Mesh(g,GROUND_MESH.material); t.receiveShadow=true; t.renderOrder=-5; t.userData.landmark=true; scene.add(t); }
  scene.remove(GROUND_MESH); })(); }catch(err){ console.warn('ground tiles',err); }
requestAnimationFrame(frame);

}
// started by the module loader in index.html once three.js r187 is ready; models are separate, cacheable .glb files in models/
window.VOLYA_BOOT=function boot(){
  const LD=window.VOLYA_LOAD||{models(){},building(){},built(){},fail(){}};
  const failed=err=>{ console.error(err); const f=document.querySelector('#fail'); if(f){ f.hidden=false; f.append(' ['+(err&&err.message||err)+' · '+String(err&&err.stack||'').split('\n')[1]+']'); } LD.fail(); };
  // let the loading screen paint "building the steppe" before the long synchronous build; a background tab draws no frames,
  // so a timer starts the build there instead of waiting for the player to come back
  const start=m=>{ LD.building(); let go=false; const run=()=>{ if(go) return; go=true; try{ VOLYA_MAIN(m); LD.built(); }catch(err){ failed(err); } };
    requestAnimationFrame(()=>requestAnimationFrame(run)); setTimeout(run,150); };
  if(!window.THREE||!THREE.GLTFLoader||!THREE.SkeletonUtils){ start(null); return; }
  const L=new THREE.GLTFLoader(), out={}; let n=0, started=false;
  // dialogue language: ?lang=en (remembered), otherwise the last choice, otherwise Ukrainian; a missing file falls back to uk.json
  let lang='uk'; try{ const q=new URLSearchParams(location.search).get('lang'); if(q&&/^[a-z]{2,3}$/.test(q)){ lang=q; localStorage.setItem('volya_lang',q); } else lang=localStorage.getItem('volya_lang')||'uk'; }catch(err){}
  const getDlg=l=>fetch('dialogue/'+l+'.json').then(r=>r.ok?r.json():Promise.reject(new Error('dialogue/'+l+'.json: '+r.status)));
  const dlg=getDlg(lang).catch(err=>{ if(lang==='uk') throw err; console.warn(err); return getDlg('uk'); }).then(d=>{ window.VOLYA_DLG=d; if(d.lang) document.documentElement.lang=d.lang; });
  const keys=['char','hero','people','horse','cat','dog','sheep','rock','cow','pineA','pineB','grassS','grassT','path','archeryTarget','stoneHammer','hazel','gooseberry'];
  const prog=new Array(keys.length).fill(0);
  const done=()=>{ if(++n<keys.length||started) return; started=true; dlg.then(()=>start(out.char&&out.horse?out:null),failed); };
  keys.forEach((k,i)=>{ L.load('models/'+k+'.glb',
    g=>{ out[k]=g; prog[i]=1; LD.models(prog); done(); },
    e=>{ if(e&&e.total){ prog[i]=Math.min(0.99,e.loaded/e.total); LD.models(prog); } },
    err=>{ console.warn('GLB',k,err); prog[i]=1; LD.models(prog); done(); }); });
};
