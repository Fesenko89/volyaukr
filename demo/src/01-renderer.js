/* ================= Renderer ================= */
let canvas=$('#scene');
/* a triangle seen edge-on can give a pixel that is not a number; the glow then smears it over the whole screen, and the picture turns
   grey for a moment. Such pixels are painted black in every material before anything else sees them */
T3.ShaderChunk.opaque_fragment+='\nif(any(isnan(gl_FragColor))||any(isinf(gl_FragColor))) gl_FragColor=vec4(0.0,0.0,0.0,1.0);\n';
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
// the browser fell while a new game was starting (67k leaves the mark): from now on a lighter picture; the two heaviest looks give way to «авто», and the player is told
let START_FELL=false; try{ START_FELL=localStorage.getItem('volya_start')==='1'; if(START_FELL){ localStorage.removeItem('volya_start'); CTX_FLOOR=Math.max(CTX_FLOOR,2); const q=/max|ultra/.test(localStorage.getItem('volya_quality')||''); START_FELL=q;
  if(q){ localStorage.setItem('volya_quality','auto'); const o=JSON.parse(localStorage.getItem('volya_settings')||'{}')||{}; o.q='auto'; localStorage.setItem('volya_settings',JSON.stringify(o)); } } }catch(e){}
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
          vec3 c=aces(base); float l=dot(c,vec3(0.299,0.587,0.114)); c=mix(c*uShadow,c*uHigh,smoothstep(0.05,0.8,l)); c=mix(vec3(l),c,uSat); c=clamp((c-0.5)*1.03+0.5,0.,1.); c=c+(0.012-c*0.012)*(1.-smoothstep(0.,0.35,l));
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
const ULTRA={on:false};   // the «ультра» look, see 55-ultra.js
const TOP=()=>QUAL.mode==='max'?2:QUAL.mode==='ultra'?1:0;   /* the two best looks: «ультра» and, for real graphics cards, «максимальна» */
const QUAL={mode:'auto',level:0,win:[],t:0,grace:0,bad:0,good:0,held:0,prob:null,down:null,ceil:0,ceilT:0,lastFps:0};
/* the best look is the first one a computer gets; whoever chose a lighter one before is moved up once and may choose again */
try{ const m=localStorage.getItem('volya_quality'); if(m) QUAL.mode=m; if(!isTouch&&!localStorage.getItem('volya_look2')&&!window.NO_TOP){ let n=''; try{ const g=document.createElement('canvas').getContext('webgl'), e=g&&g.getExtension('WEBGL_debug_renderer_info'); n=String(e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):''); const l=g&&g.getExtension('WEBGL_lose_context'); if(l) l.loseContext(); }catch(err){}
  QUAL.mode=/SwiftShader|llvmpipe|Basic Render/i.test(n)?(m||'auto'):/RTX|Radeon.{0,8}RX ?[5-9]\d{3}|Apple M[2-9]|Arc.{0,6}[AB]\d{3}/i.test(n)?'max':'ultra'; localStorage.setItem('volya_look2','1'); localStorage.setItem('volya_quality',QUAL.mode); const s=JSON.parse(localStorage.getItem('volya_settings')||'{}')||{}; s.q=QUAL.mode; localStorage.setItem('volya_settings',JSON.stringify(s)); } }catch(err){}
function setMSAA(n){ if(!composer) return; for(const rt of [composer.renderTarget1,composer.renderTarget2]){ if(rt&&rt.samples!==undefined&&rt.samples!==n&&renderer.capabilities.isWebGL2!==false){ rt.samples=n; rt.dispose(); } } }
/* the two best looks keep every effect, but a computer that cannot hold them draws fewer pixels: a Retina screen has four times
   more of them than it needs, and Safari calls every chip just "Apple GPU", so the chip cannot be known beforehand */
const TOPK={k:1,pr:1,win:[],t:0,wait:4,bad:0,told:false,was:null,stop:false,vain:0,k0:1};
try{ const k=+localStorage.getItem('volya_topk'); if(k>=0.3&&k<=1) TOPK.k=TOPK.k0=k; }catch(err){}
function topTick(real){ if(!TOP()||G.state!=='play'||document.hidden){ TOPK.wait=4; TOPK.win.length=0; TOPK.t=TOPK.bad=0; return; }
  if(real>1) return; if(TOPK.wait>0){ TOPK.wait-=real; return; }
  TOPK.win.push(real); TOPK.t+=real; if(TOPK.t<2) return;
  const w=TOPK.win.sort((a,b)=>a-b), fps=1/w[w.length>>1]; TOPK.win.length=0; TOPK.t=0; QUAL.lastFps=fps;
  /* fewer pixels and no more frames: the limit is elsewhere (30 a second on battery, the processor), so give the sharp picture back */
  if(TOPK.was){ const q=TOPK.was; TOPK.was=null; if(fps<q.fps*1.07){ if(++TOPK.vain>=2){ TOPK.stop=true; topSet(q.k0); return; } } else { TOPK.vain=0; TOPK.k0=TOPK.k; } }
  if(fps>=42||TOPK.stop){ TOPK.bad=0; return; } if(++TOPK.bad<2) return; TOPK.bad=0;
  if(TOPK.pr<=0.86){ if(fps<24&&!TOPK.told){ TOPK.told=true; toast('Графіка заважка для цього комп\'ютера: у налаштуваннях вибери «висока» або «авто»'); } return; }
  if(!TOPK.vain) TOPK.k0=TOPK.k; TOPK.was={fps,k0:TOPK.k0}; topSet(Math.max(0.3,TOPK.k*(fps<25?0.7:0.84))); }
function topSet(k){ TOPK.k=k; TOPK.wait=3; try{ localStorage.setItem('volya_topk',k.toFixed(3)); }catch(err){} applyQuality(QUAL.level); }
function topReset(){ TOPK.k=TOPK.k0=1; TOPK.vain=0; TOPK.was=null; TOPK.told=TOPK.stop=false; try{ localStorage.removeItem('volya_topk'); }catch(err){} }
function applyQuality(level){ level=clamp(level,0,4); const prev=QUAL.level; QUAL.level=level; const base=Math.min(window.devicePixelRatio||1,isTouch?1.5:2);
  let pr=[Math.min(base,1.5),Math.min(base,1.1),0.85,0.72,0.6][level];
  // big Retina screens: keep the frame under about 3.2 million pixels, the post-processing buffers grow with it and can exhaust video memory
  if(TOP()===2) pr=Math.min(2.5,Math.max(1,base)*1.5); else if(TOP()) pr=base;   /* «максимальна» is drawn one and a half times larger and then brought together: thin grass and hair stop crawling */
  { const px=Math.max(1,W*H), cap=[3.2e6,5.2e6,9.5e6][TOP()]; if(px*pr*pr>cap) pr=Math.max(0.6,Math.sqrt(cap/px)); }
  if(TOP()) pr=Math.max(Math.min(pr,0.85),pr*TOPK.k);
  TOPK.pr=pr; renderer.setPixelRatio(pr); if(composer){ composer.setPixelRatio(pr); composer.setSize(W,H); }
  setMSAA(level>=2?0:level===1||TOP()&&TOPK.k<0.99?2:4);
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
function qualityTick(real){ noteRefresh(real); topTick(TOPK.raw||real);   /* the true length of the frame: the game's own is cut at a twentieth of a second */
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

