/* ======================================================================
   47. A CALM SCREEN: the steppe fills the screen, not the panels
   Nothing stands on it all the time but the distance to the goal. Everything else comes when it matters and goes away:
   the bars in danger or when they are not full, the task when it changes, Will and Darius' army when they change.
   Hold Z (a tap on the task on a phone) to see all of it. Can be switched off in the settings.
   ====================================================================== */
const CALM={t:{},peek:0,hold:false,q:[],last:{},hinted:false};
if(SETS.calm===undefined) SETS.calm=true;
{ const st=document.createElement('style'); const F='transition:opacity .35s;', C='body.calm ';
  st.textContent=C+'.cz{'+F+'}'+C+'.cz.off{opacity:0!important;pointer-events:none!important}'+
    C+'.cz.gone{display:none!important}'+
    C+'.vitals{top:auto;bottom:calc(14px + env(safe-area-inset-bottom,0px));width:200px;padding:0;background:none;grid-template-columns:1fr;gap:4px}'+
    C+'.vitals .who,'+C+'.vitals .lbl{display:none}'+C+'.vitals .bar{height:5px;box-shadow:0 0 4px rgba(0,0,0,.6)}'+C+'.vitals .bar.hp{height:8px}'+C+'.vitals .ammo{font-size:13px;text-shadow:0 1px 3px #000}'+
    C+'.right{width:min(230px,44vw);gap:6px}'+
    C+'.objective,'+C+'.will,'+C+'.army{background:none;border:0;padding:0;text-shadow:0 1px 3px #000,0 0 8px rgba(0,0,0,.7);text-align:right}'+C+'.objective .tag{display:none}'+C+'.objective .main{font-size:15px}'+C+'.objective .dist{font-size:13px;color:#f6d890}'+C+'.objective .dist:not(:empty)::before{content:"◆ "}'+
    C+'.will{justify-content:flex-end}'+C+'.will svg{width:30px;height:30px}'+C+'.army{width:170px;justify-self:end}'+C+'.army .bar{height:4px}'+
    C+'.toast{background:rgba(15,11,16,.55);border:0;font-size:13px;max-width:230px;text-align:right}'+C+'.toast.red{background:rgba(70,20,16,.6)}'+
    C+'.cflask{bottom:68px!important}'+C+'.cspirit{bottom:88px!important}body.calm:not(.cweap) .cflask .w,body.calm:not(.cweap) .cspirit>:last-child{display:none}'+
    C+'#squadBox{bottom:calc(112px + env(safe-area-inset-bottom,0px))}'+C+'#keyhint{display:none}'+
    '@media (pointer:coarse){'+C+'.vitals{top:calc(12px + env(safe-area-inset-top,0px));bottom:auto;width:36vw}'+C+'.objective{pointer-events:auto}'+C+'#squadBox{bottom:calc(10px + env(safe-area-inset-bottom,0px))}}';
  document.head.appendChild(st); combatHud.classList.add('cflask'); spEl.classList.add('cspirit'); }
const CZ={vit:document.querySelector('.vitals'),corner:document.querySelector('.corner'),obj:document.querySelector('.right .objective'),will:ui.willBox,army:ui.army,main:ui.objMain,opt:ui.objOpt,
  hp:ui.hp.parentNode,st:ui.st.parentNode,fr:ui.frBar,ammo:ui.ammo,flask:combatHud,spirit:spEl,clock:clockEl,mates:squadEl.children[0],orders:squadEl.children[1]};
for(const k in CZ) if(CZ[k]) CZ[k].classList.add('cz');
function calmShow(k,sec){ CALM.t[k]=Math.max(CALM.t[k]||0,G.clock+sec); }
function calmVis(k,on,fold){ const el=CZ[k]; if(!el) return; on=on||CALM.t[k]>G.clock; if(el._cv!==on){ el._cv=on; el.classList.toggle('off',!on); if(fold){ clearTimeout(el._ct); if(on) el.classList.remove('gone'); else el._ct=setTimeout(()=>el.classList.add('gone'),360); } } }
// at most two messages at a time, the rest wait for their turn
{ const _t=toast; toast=function(text,red){ if(!SETS.calm||NET.on){ _t(text,red); return; } if(CALM.q.some(q=>q[0]===text)) return; CALM.q.push([text,red]); if(CALM.q.length>5) CALM.q.splice(CALM.q.findIndex(q=>!q[1])>=0?CALM.q.findIndex(q=>!q[1]):0,1); calmToasts(); };
  CALM.toast=_t; }
function calmToasts(){ while(CALM.q.length&&ui.toasts.children.length<2){ const q=CALM.q.shift(); CALM.toast(q[0],q[1]); } }
{ const _so=setOrder; setOrder=function(o,quiet){ const r=_so(o,quiet); calmShow('orders',5); calmShow('mates',5); return r; }; }
window.addEventListener('keydown',e=>{ if(e.code==='KeyZ'&&!e.repeat&&G.state==='play'&&!(typeof LORE!=='undefined'&&LORE.open)) CALM.hold=true; });
window.addEventListener('keyup',e=>{ if(e.code==='KeyZ'&&CALM.hold){ CALM.hold=false; CALM.peek=G.clock+2.5; } });
window.addEventListener('blur',()=>{ CALM.hold=false; });
CZ.obj.addEventListener('pointerdown',()=>{ CALM.peek=G.clock+6; });
function calmChanged(k,v){ const was=CALM.last[k]; CALM.last[k]=v; return was!==undefined&&was!==v; }
{ const _hud=updateHUD; updateHUD=function(){ _hud(); if(P.fireArrows>0&&G.phase==='raid') setT(ui.ammo,'вогняних '+P.fireArrows+' · '+P.arrows+' / '+MAXA); }; }
let calmT=0;
function calmTick(real){ const on=SETS.calm&&!NET.on; if(document.body.classList.contains('calm')!==on) document.body.classList.toggle('calm',on); calmToasts();
  calmT-=real; if(calmT>0||!on) return; calmT=0.1;
  const L=CALM.last, peek=CALM.hold||CALM.peek>G.clock, dng=G.state==='play'&&danger29(), near=P.mounted&&P.speed>1;
  if(calmChanged('obj',ui.objMain.textContent)||L.first===undefined){ L.first=1; calmShow('main',9); }
  if(calmChanged('opt',opts.map(o=>o.id+o.state+o.text).join())){ calmShow('opt',6); calmShow('main',6); }
  if(calmChanged('will',Math.round(P.will))) calmShow('will',5);
  if(calmChanged('army',Object.values(R).map(Math.round).join()+armyFx.textContent)) calmShow('army',5);
  if(calmChanged('flask',P.flask+curWeapKey()+P.stance)) calmShow('flask',4);
  if(calmChanged('arrows',P.arrows+'/'+(P.fireArrows|0))) calmShow('ammo',3);
  document.body.classList.toggle('cweap',peek||CALM.t.flask>G.clock);
  const st=P.mounted?P.stamina:P.fst;
  calmVis('hp',peek||dng||P.hp<99); calmVis('st',peek||st<98); calmVis('fr',peek||P.fear>6); calmVis('ammo',peek||P.archer||P.drawing);
  calmVis('main',peek,true); calmVis('opt',peek,true); calmVis('will',peek,true); calmVis('army',peek&&!ui.army.hidden,true); calmVis('corner',peek||isTouch,true); calmVis('clock',peek);
  calmVis('flask',peek||dng&&!P.mounted||P.flask<P.flaskMax&&P.hp<60); calmVis('spirit',peek||dng&&!P.mounted);
  calmVis('mates',peek||dng||G.squad.some(e=>e.ord==='down'||e.hpS<70)); calmVis('orders',peek||isTouch);
  /* the names of side places are read only up close or on request; a hurt rider is always marked */
  const N=sideUI.length; for(let i=0;i<N;i++){ const u=sideUI[i], s=u.mk.lastChild, m=/(\d+) м$/.exec(s.textContent||''), keep=peek||/^Клеон/.test(s.textContent)||/поранений|полоні/.test(s.textContent)||(m&&+m[1]<28); s.style.display=keep?'':'none'; u.ar.style.opacity=peek||/поранений|полоні|Клеон/.test(u.ar.title)?1:0; }
  if(!CALM.hinted&&G.state==='play'&&!G.talk&&G.time>12){ CALM.hinted=true; toast(isTouch?'Торкнись завдання вгорі, щоб побачити все':'Тримай Z: завдання, Воля, загін і стан персів'); } }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); calmTick(real); }; }
{ const n=setEl.querySelector('[data-k="names"]'); if(n){ const l=n.closest('label'), c=l.cloneNode(true); c.firstChild.textContent='Чистий екран (все за Z)'; c.querySelector('input').dataset.k='calm'; l.after(c); } }
