/* ======================================================================
   65. VIEWS. The camera on one key (O): behind the back, over the shoulder, from the eyes, a long view, a slow film camera.
   The screen on another (U): an empty one for the film, a calm one for the road, a full one for the fight.
   In a fight the calm screen fills up by itself, and the camera leaves the eyes for the shoulder.
   ====================================================================== */
const VIEWS={
  back:{n:'За спиною',d:1,side:0,up:0,lag:14,fov:55},
  shoulder:{n:'Через плече',d:0.42,side:0.62,up:0.12,lag:16,fov:58},
  eyes:{n:'Очима Аргіса',d:0.42,side:0.4,up:0.1,lag:16,fov:62,eyes:1},
  far:{n:'Здалеку',d:1.75,side:0,up:0.4,lag:9,fov:50},
  film:{n:'Кінокамера',d:1.3,side:1.5,up:-0.35,lag:2.6,fov:34}}, VKEYS=Object.keys(VIEWS);
const SCREENS=[['film','Екран: кіно','Нічого зайвого'],['road','Екран: дорога','У бою показники з\'являться самі'],['fight','Екран: бій','Усе на видноті']];
if(!VIEWS[SETS.view]) SETS.view='back'; if(!SCREENS.some(s=>s[0]===SETS.scr)) SETS.scr='road';
const viewCard=(()=>{ const st=document.createElement('style');
  st.textContent='#vcard{position:fixed;left:50%;top:11%;transform:translate(-50%,-6px);z-index:9;pointer-events:none;opacity:0;transition:opacity .25s,transform .25s;text-align:center;color:#f2e6cc;font:600 17px Georgia,serif;text-shadow:0 1px 4px #000,0 0 14px rgba(0,0,0,.6)}#vcard.on{opacity:1;transform:translate(-50%,0)}#vcard small{display:block;font:500 13px var(--body,system-ui);opacity:.8;margin-top:2px}#vcard .r{display:flex;gap:7px;justify-content:center;margin-top:8px}#vcard .r i{width:18px;height:3px;background:rgba(242,230,204,.32)}#vcard .r i.s{background:#f0c868}'+
    'body.scr-film #hud,body.scr-film #fx,body.scr-film #keyhint,body.scr-film #reticle,body.scr-film .cflask,body.scr-film .cspirit,body.scr-film .qmark,body.scr-film .talkmk,body.scr-film .ind,body.scr-film .sidemk,body.scr-film #compass,body.scr-film #nameplate{opacity:0!important}'+
    'body.scr-film #prompt{background:none;border:0;box-shadow:none;opacity:.6;font-size:13px;text-shadow:0 1px 4px #000}'+
    'body.in-kib .qmark,body.in-kib .talkmk,body.in-kib .ind,body.in-kib .sidemk{opacity:0!important}body.film-bars::before,body.film-bars::after{content:"";position:fixed;left:0;right:0;height:9vh;background:#000;z-index:3;pointer-events:none}body.film-bars::before{top:0}body.film-bars::after{bottom:0}'+
    '#compass{position:fixed;top:calc(10px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);width:min(380px,46vw);height:34px;z-index:3;pointer-events:none;opacity:0;transition:opacity .35s}#compass.on{opacity:1}'+
    '#vbtns{position:fixed;left:50%;top:calc(8px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:6;display:none;gap:8px}@media (pointer:coarse){#vbtns.on{display:flex}#compass{top:calc(52px + env(safe-area-inset-top,0px))}}#vbtns button{width:40px;height:36px;background:rgba(15,11,16,.5);border:1px solid rgba(242,232,213,.3);border-radius:6px;color:#f2e6cc;padding:0;display:flex;align-items:center;justify-content:center}';
  document.head.appendChild(st); const d=document.createElement('div'); d.id='vcard'; d.innerHTML='<span></span><small></small><div class="r"></div>'; document.body.appendChild(d); return d; })();
let cardT=0;
function showCard(t,s,i,n){ viewCard.children[0].textContent=t; viewCard.children[1].textContent=s||''; viewCard.children[2].innerHTML=Array.from({length:n},(_,k)=>'<i'+(k===i?' class="s"':'')+'></i>').join(''); viewCard.classList.add('on'); cardT=1.7; tone('sine',420,460,0.05,0.025); }
function nextView(){ const i=(VKEYS.indexOf(SETS.view)+1)%VKEYS.length; SETS.view=VKEYS[i]; applySets(); showCard('Камера: '+VIEWS[SETS.view].n.toLowerCase(),isTouch?'':'O: наступна',i,VKEYS.length); }
function nextScreen(){ const i=(SCREENS.findIndex(s=>s[0]===SETS.scr)+1)%SCREENS.length; SETS.scr=SCREENS[i][0]; applySets(); showCard(SCREENS[i][1],SCREENS[i][2],i,SCREENS.length); }
window.addEventListener('keydown',e=>{ if(e.repeat||G.state!=='play'||LORE.open||/INPUT|TEXTAREA/.test((e.target&&e.target.tagName)||'')) return; if(e.code==='KeyO') nextView(); else if(e.code==='KeyU') nextScreen(); });
const vBtns=(()=>{ const d=document.createElement('div'); d.id='vbtns'; const add=(l,p,f)=>{ const b=document.createElement('button'); b.type='button'; b.setAttribute('aria-label',l); b.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">'+p+'</svg>'; b.addEventListener('click',f); d.appendChild(b); }; add('Камера','<path d="M3 7h11v10H3zM14 11l7-4v10l-7-4z"/>',nextView); add('Екран','<path d="M3 5h18v13H3zM6 8h5M6 11h3M16 14h2"/>',nextScreen); add('Торба','<path d="M8 6h8l3 10c0 4-14 4-14 0zM9 6c0-3 6-3 6 0"/>',()=>bagOpen()); document.body.appendChild(d); return d; })();

/* ---------- the camera ---------- */
const inFray=()=>D.on||G.duelOn||!!P.lock||FIST.on;
const viewNow=()=>{ const v=VIEWS[SETS.view]; if(contestAim()||HAWK.on||TAM.ride) return VIEWS.back; if(KIB.in&&!P.mounted&&P.pos.y>KIB.cur.base+0.5&&!P.dead) return VIEWS.eyes; if(P.hut&&!P.mounted&&!P.dead) return VIEWS.eyes; if(v.eyes&&(fightK>0||P.dead||PET.t>0||G.state!=='play'&&G.state!=='paused')) return P.dead?VIEWS.back:VIEWS.shoulder; if(v===VIEWS.film&&fightK>0) return VIEWS.back; return v; };
let fightK=0, bobT=0;
camEyes=()=>CMV.eyes&&!P.dead&&G.state!=='title'&&!G.duelOn&&!D.on;
eyesCam=real=>{ if(CAM.mode!=='eyes'){ CAM.mode='eyes'; CAM.fpPitch=clamp(0.15-CAM.pitch*0.4,-0.3,0.3); } CAM.eyes=true; if(G.state==='play'){ const ky=(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0); if(ky) CAM.fpPitch=clamp(CAM.fpPitch-ky*1.7*real,-0.6,0.9); }
  const sneak=typeof sneakK!=='undefined'?sneakK:0; bobT+=real*P.speed*(P.mounted?0.9:2.1); const b=Math.min(1,P.speed/4)*(P.mounted?0.05:0.03), cp=Math.cos(CAM.fpPitch), fx=Math.sin(CAM.yaw)*cp, fz=Math.cos(CAM.yaw)*cp, ahead=P.mounted?0.1:0.14;
  CAM.pos.set(P.pos.x+Math.sin(P.heading)*ahead,P.pos.y+(P.mounted?2.95:1.72-0.5*sneak)+Math.sin(bobT*2)*b,P.pos.z+Math.cos(P.heading)*ahead); camera.position.copy(CAM.pos); CAM.look.set(CAM.pos.x+fx,CAM.pos.y+Math.sin(CAM.fpPitch),CAM.pos.z+fz); camera.lookAt(CAM.look); camLook.copy(CAM.look); P.h.root.visible=false; CAM.init=true;
  };
/* in the eyes the mouse looks up and down as with the bow */
{ const _tc=turnCam; turnCam=function(dy,dp){ if(CMV.eyes&&CAM.mode==='eyes'&&!fpMode()){ _tc(dy,0); CAM.fpPitch=clamp(CAM.fpPitch-dp,-0.6,0.9); return; } _tc(dy,dp); }; }
{ const _uc=updateCamera; updateCamera=function(real){ fightK=inFray()?1.2:Math.max(0,fightK-real); const v=viewNow(), k=1-Math.exp(-4.5*real); CMV.d=lerp(CMV.d,v.d,k); CMV.side=lerp(CMV.side,v.side,k); CMV.up=lerp(CMV.up,v.up,k); CMV.lag=lerp(CMV.lag,v.lag,k); CMV.eyes=!!v.eyes;
    _uc(real); const cut=!!G.cine||G.state==='title'||CAM.mode==='fp'||G.duelOn||D.on||G.talk||ASK.open; const f=cut?55:v.fov*(P.mounted&&P.speed>9&&v!==VIEWS.film?1+Math.min(0.09,(P.speed-9)*0.012):1);
    if(CAM.mode!=='fp'&&!cut){ if(Math.abs(camera.fov-f)>0.05){ camera.fov=lerp(camera.fov,f,cut?1:k); camera.updateProjectionMatrix(); } CMV.fov=camera.fov; } else if(G.cine&&G.cine.fov&&CAM.mode==='cine'){ CMV.fov=camera.fov=G.cine.fov; camera.updateProjectionMatrix(); } else if(CMV.fov!==55&&CAM.mode!=='fp'){ CMV.fov=55; camera.fov=55; camera.updateProjectionMatrix(); } }; }

/* ---------- the compass of the fight: the sides of the world, enemies, the goal ---------- */
const cmpEl=(()=>{ const c=document.createElement('canvas'); c.id='compass'; c.width=760; c.height=68; document.body.appendChild(c); return {c,x:c.getContext('2d'),t:0,on:false}; })();
function drawCompass(){ const x=cmpEl.x, w=760, yaw=CAM.yaw, span=1.25, X=a=>{ const d=angDiff(yaw,a); return Math.abs(d)>span?null:w/2-d/span*(w/2-20); }, fade=p=>1-Math.pow(Math.abs(p-w/2)/(w/2),3); x.clearRect(0,0,w,68); x.lineWidth=2; x.strokeStyle='rgba(242,230,204,.35)'; x.beginPath(); x.moveTo(40,40); x.lineTo(w-40,40); x.stroke(); x.textAlign='center'; x.shadowColor='#000'; x.shadowBlur=6;
  for(let i=0;i<24;i++){ const a=i*TAU/24, p=X(a); if(p==null) continue; x.globalAlpha=fade(p); const big=i%6===0; x.strokeStyle='rgba(242,230,204,.75)'; x.beginPath(); x.moveTo(p,big?32:36); x.lineTo(p,40); x.stroke(); if(big){ x.fillStyle='#f6d890'; x.font='700 25px Georgia,serif'; x.fillText(['Пн','Зх','Пд','Сх'][i/6],p,25); } }
  for(const e of ents){ if(!e.hostile||e.dead||!e.pos||e.dcfg&&!D.on) continue; const d=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(d>70) continue; const p=X(Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)); if(p==null) continue; const s=11-d*0.07; x.globalAlpha=fade(p); x.fillStyle=e===P.lock?'#ffb060':'#e0523a'; x.beginPath(); x.moveTo(p,42); x.lineTo(p+s,42+s*1.7); x.lineTo(p-s,42+s*1.7); x.fill(); }
  const g=objTarget; if(g&&g.x!=null){ const p=X(Math.atan2(g.x-P.pos.x,g.z-P.pos.z)); if(p!=null){ x.globalAlpha=1; x.fillStyle='#f0c868'; x.beginPath(); x.moveTo(p,42); x.lineTo(p+8,51); x.lineTo(p,60); x.lineTo(p-8,51); x.fill(); } } x.globalAlpha=1; }
let viewT=0;
{ const _p=FEAT.post; FEAT.post=function(real){ const full=SETS.scr==='fight'; if(full&&G.state==='play') CALM.peek=Math.max(CALM.peek,G.clock+0.5); _p(real); if(cardT>0){ cardT-=real; if(cardT<=0) viewCard.classList.remove('on'); }
    viewT-=real; if(viewT<=0){ viewT=0.2; const b=document.body.classList, play=G.state==='play'||G.state==='choice', film=SETS.scr==='film'&&play&&!NET.on&&!LORE.open; b.toggle('scr-film',film); b.toggle('in-kib',KIB.in||!!P.hut); b.toggle('film-bars',film&&!G.cine&&(SETS.view==='film')); vBtns.classList.toggle('on',isTouch&&G.state==='play'&&!G.cine);
      const on=play&&!G.cine&&!film&&!G.duelOn&&!fpMode()&&(full||SETS.scr==='road'&&danger29()&&!D.on); if(on!==cmpEl.on){ cmpEl.on=on; cmpEl.c.classList.toggle('on',on); } }
    if(cmpEl.on){ cmpEl.t-=real; if(cmpEl.t<=0){ cmpEl.t=0.05; drawCompass(); } } }; }
{ const _b=toast; toast=function(t,red){ if(SETS.scr==='film'&&!NET.on&&!red) return; _b(t,red); }; }
