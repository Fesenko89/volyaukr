/* =====================================================================================================
   STORY SCENES: a small director over the cinematic camera (G.cine). A scene is a list of shots:
   {d: seconds, p:[from,to], l:[from,to], on(), each(dt,k), say:[[who,text,dur],...]}, points are [x, height over the ground, z]
   or functions of k (0..1). Black bars, no panels; Space, Enter, E or a click skips the whole scene, and whatever
   the scene had to change is done by its end function, which always runs once.
   ===================================================================================================== */
const SCN={on:null,i:0,t:0,cine:null};
{ const st=document.createElement('style'); st.textContent='#bars{position:fixed;inset:0;z-index:4;pointer-events:none}#bars i{position:absolute;left:0;right:0;height:0;background:#000;transition:height .5s}#bars i:first-child{top:0}#bars i:nth-child(2){bottom:0}#bars span{position:absolute;right:18px;bottom:10px;font:600 13px var(--body);color:#a89a84;opacity:0;transition:opacity .4s}body.scene #bars i{height:11vh}body.scene #bars span{opacity:1}body.scene #hud,body.scene #combatHud,body.scene #susp,body.scene #spirit,body.scene #touch,body.scene .qmark,body.scene .talkmk,body.scene .ind,body.scene .sidemk,body.scene #vignette,body.scene #fearveil,body.scene #reticle{opacity:0!important;pointer-events:none!important}'; document.head.appendChild(st); }
const barsEl=(()=>{ const d=document.createElement('div'); d.id='bars'; d.innerHTML='<i></i><i></i><span></span>'; d.lastChild.textContent=isTouch?'Торкнись, щоб пропустити':'Пробіл: пропустити'; document.body.appendChild(d); return d; })();

function camPt(q,k,out){ const a=q.map?q[0]:q(k), b=q.map?q[q.length-1]:a, s=k*k*(3-2*k), x=lerp(a[0],b[0],s), z=lerp(a[2],b[2],s); const g=q.map?lerp(floorAt(a[0],a[2]),floorAt(b[0],b[2]),s):floorAt(x,z); return out.set(x,g+lerp(a[1],b[1],s),z); }
function hush(){ sayQ=[]; sayDone=null; sayTimer=0; ui.say.classList.remove('on'); }
function playScene(shots,end){ if(SCN.on) sceneEnd(); hush(); SCN.on={shots,end}; SCN.i=-1; SCN.t=0; SCN.at=performance.now(); document.body.classList.add('scene'); bannerTimer=0; ui.banner.classList.remove('on'); P.speed=0; for(const k in keys) keys[k]=false; if(P.drawing){ P.drawing=false; aimLine.visible=false; } nextShot(); }
function nextShot(){ const S=SCN.on; SCN.i++; SCN.t=0; const s=S.shots[SCN.i]; if(!s){ sceneEnd(); return; } CAM.init=false; SCN.cine=G.cine={t:0,dur:99,pos:new V(),look:new V()}; if(s.on) try{ s.on(); }catch(err){ console.error(err); } camPt(s.p,0,G.cine.pos); camPt(s.l,0,G.cine.look); if(s.say&&s.say.length) lines(s.say); }
function sceneEnd(){ const S=SCN.on; if(!S) return; SCN.on=null; document.body.classList.remove('scene'); if(G.cine===SCN.cine) G.cine=null; SCN.cine=null; CAM.init=false; CAM.soft=0; hush(); if(S.end) S.end(); }
function sceneDrop(){ if(!SCN.on) return; SCN.on=null; document.body.classList.remove('scene'); if(G.cine===SCN.cine) G.cine=null; SCN.cine=null; }
function sceneSkip(){ if(SCN.on&&G.state==='play'&&performance.now()-SCN.at>700) sceneEnd(); }
window.addEventListener('keydown',e=>{ if(SCN.on&&G.state==='play'&&!e.repeat&&['Space','Enter','KeyE'].includes(e.code)){ e.stopImmediatePropagation(); e.preventDefault(); sceneSkip(); } },true);
window.addEventListener('pointerdown',e=>{ if(SCN.on&&G.state==='play'&&!(e.target.closest&&e.target.closest('button'))){ e.stopImmediatePropagation(); if(!isTouch&&!CAM.locked){ lockMouse(); } sceneSkip(); } },true);
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); const S=SCN.on; if(!S||G.state!=='play') return; if(G.cine!==SCN.cine){ sceneDrop(); return; } /* somebody else took the camera */
    beam.visible=false; for(const q of sideUI) if(q.bm) q.bm.visible=false; P.iframes=Math.max(P.iframes,0.3); P.speed=0; const s=S.shots[SCN.i]; SCN.t+=real; const k=clamp(SCN.t/s.d,0,1); if(s.each) s.each(real,k); camPt(s.p,k,G.cine.pos); camPt(s.l,k,G.cine.look); const g=floorAt(G.cine.pos.x,G.cine.pos.z)+0.4; if(G.cine.pos.y<g) G.cine.pos.y=g;
    if(SCN.t>=s.d&&(sayTimer<=0&&!sayQ.length||SCN.t>s.d+6)) nextShot(); }; }

/* ---------- the opening: a new game only (a loaded one drops it) ---------- */
document.querySelector('#startBtn').addEventListener('click',()=>{ if(SCN.seen||G.phase!=='camp') return; SCN.seen=true; const h=()=>P.heading, open=()=>
  playScene([
    {d:5.2,p:[[112,3.2,268],[118,5.5,276]],l:[[130,3,300],[128,4,302]],say:[['Літопис',LINE('scenes.litopys.01'),5]]},
    {d:5.4,p:[[CAMP.x-92,30,CAMP.z-96],[CAMP.x-62,17,CAMP.z-70]],l:[[CAMP.x,3,CAMP.z],[CAMP.x,2,CAMP.z]],say:[['Літопис',LINE('scenes.litopys.02'),5.2]]},
    {d:4.6,p:[k=>[P.pos.x+Math.sin(h()+0.5)*lerp(6,3.4,k),1.7,P.pos.z+Math.cos(h()+0.5)*lerp(6,3.4,k)]][0],l:[k=>[P.pos.x,1.5,P.pos.z]][0],say:[['Літопис',LINE('scenes.litopys.03'),4.2]]}
  ],()=>{ if(FEAT.act1&&!(window.NO_PROLOGUE&&!window.HILL)&&!DEEDS.steppe) FEAT.act1(); else lines([['Аргіс',LINE('camera-hud-flow.arhis.01'),4]]); }); if(FEAT.prologue) FEAT.prologue(open); else open(); });
{ const _as=applySave; applySave=function(s){ SCN.seen=true; sceneDrop(); hush(); _as(s); }; }
{ const _b=bark; bark=function(...a){ if(!SCN.on) return _b(...a); }; }
FEAT.scene={play:playScene,skip:sceneEnd,SCN};
