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
      const q=edgePoint(s); e.ind.hidden=false; e.ind.classList.add('atk'); e.ind.classList.toggle('unb',e.sw?!!(e.sw.atk&&e.sw.atk.unb):e.kind==='officer'&&e.atk==='heavy');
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
