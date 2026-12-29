/* ======================================================================
   45. A LIVING CAMPAIGN
   - three ways to the Persian train: fire arrows, a silent night, a mounted charge
   - orders to the squad (1-4); riders can be hurt, picked up, or taken by the Persians and freed at night
   - what the war takes from the Persians is felt: thirst slows them, hunger weakens their arm,
     lost horses thin the pursuit, broken spirit makes them run
   - spearmen leave their posts and close in side by side instead of waiting to be beaten one by one
   ====================================================================== */
const PLAN={k:-1,open:false,sus:0,lit:0,signal:false,heldHerd:false,chargeT:0,confT:0,quiet:true};
const SQ={ord:'follow',sub:null,taken:[],lost:[],saved:0,fire:0,lureT:0,lureCd:0,lureA:0,moon:null};
const SQ_HP=100, SQ_DOWN_T=120;
const mateOk=e=>e.ord!=='down'&&!e.dead;
const cmdOk=()=>G.state==='play'&&!NET.on&&!G.duelOn&&!G.cine&&!D.on&&G.squad.length>0&&['scout','raid','retreat','ambush','prisoner','dusk','night','burn','flee','wagons'].includes(G.phase);
const campFoe=e=>e.hostile&&!e.dead&&!e.champ&&!e.net&&!e.broken;
const stealth=()=>PLAN.k===1&&G.phase==='raid'&&!G.alarm;
const tinders=()=>pWagons.filter(w=>w.tinder&&!w.burned).length;

// ---------- the choice of a plan ----------
/* the quiet way stands first: number on the card -> plan */
const PLAN_ORD=[1,0,2];
const planEl=(()=>{ const d=document.createElement('div'); d.id='planBox'; d.hidden=true;
  const st=document.createElement('style'); st.textContent='#planBox{position:fixed;inset:0;z-index:9;display:flex;align-items:flex-end;justify-content:center;padding:16px 16px calc(32px + env(safe-area-inset-bottom,0px));background:linear-gradient(0deg,rgba(14,10,15,.92),rgba(14,10,15,0) 80%)}#planBox[hidden]{display:none}'+
    '#squadBox{position:fixed;left:16px;bottom:calc(108px + env(safe-area-inset-bottom,0px));z-index:4;display:flex;flex-direction:column;gap:6px;font-size:12px;color:var(--ink);text-shadow:0 1px 3px #000;pointer-events:none}#squadBox[hidden]{display:none}'+
    '#squadBox .m{display:flex;gap:10px}#squadBox .m div{width:62px}#squadBox .m i{display:block;height:4px;margin-top:3px;background:#d9a441;transform-origin:left;border-radius:2px}#squadBox .m .dn{color:#ff8a70}'+
    '#squadBox .o{display:flex;gap:6px}#squadBox .o button{pointer-events:auto;font:600 12px/1.2 var(--body);color:var(--ink);background:rgba(20,15,22,.62);border:1px solid rgba(240,200,120,.22);border-radius:6px;padding:5px 8px;touch-action:none}#squadBox .o button.on{border-color:var(--gold);color:#f6d890}#squadBox .o kbd{margin-right:5px}'+
    '@media (pointer:coarse){#squadBox{left:50%;transform:translateX(-50%);bottom:calc(10px + env(safe-area-inset-bottom,0px))}#squadBox .o kbd{display:none}#squadBox .o button{padding:9px 10px}#squadBox .m{justify-content:center}}'+
    '#armyFx{grid-column:1/-1;font-size:12px;color:#e8c08a}#armyFx:empty{display:none}';
  document.head.appendChild(st);
  const opt=(k,t,s)=>'<button type="button" data-p="'+k+'"><kbd>'+(PLAN_ORD.indexOf(k)+1)+'</kbd><span>'+t+'<small>'+s+'</small></span></button>';
  d.innerHTML='<div class="choice-box"><h3>Як узяти обоз?</h3><p>Загін чекає твого слова. Спалити треба чотири вози.</p>'+
    opt(1,'Нічна вилазка','Токсаріс: дочекатися темряви, підкласти трут під вози й запалити всі разом. Помітять, і доведеться битись')+
    opt(0,'Вогняні стріли','Аршак: бий здалеку, з п\'ятдесяти кроків. Десять стріл, варта лишиться живою й погониться за вами')+
    opt(2,'Удар верхи','Борт: влетіти всім загоном зі смолоскипами. Перси розгубляться, але побратими ризикують')+'</div>';
  document.body.appendChild(d); d.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>pickPlan(+b.dataset.p))); return d; })();
function openPlan(){ PLAN.open=true; G.state='choice'; unlockMouse(); planEl.hidden=false; bannerTimer=0; ui.banner.classList.remove('on'); P.speed=0; if(P.drawing){ P.drawing=false; aimLine.visible=false; } }
function pickPlan(k){ if(!PLAN.open||!(k>=0&&k<3)) return; PLAN.open=false; PLAN.k=k; planEl.hidden=true; G.state='play'; canvas.focus(); lockMouse(); squadFollow(); setOrder('follow',true);
  if(k===0){ P.fireArrows=10; SQ.fire=2; lines([['Аршак',LINE('living-campaign.arshak.01'),4]]); banner('Вогняні стріли','Підійди кроків на п\'ятдесят і цілься у вози',3.4); toast('Стріли з вогнем: 10. Лук натягуй, як завжди'); }
  else if(k===1){ fadeEl.style.opacity=1; PLAN.sus=0; if(!P.mounted) HS.pos.set(P.pos.x+2,0,P.pos.z);
    setTimeout(()=>{ TOD.cur=0.95; fadeEl.style.opacity=0; banner('Глуха ніч','Підклади трут під чотири вози',3.4); lines([['Токсаріс',LINE('living-campaign.toksaris.01'),4.6]]); planGoal(); setOrder('wait',true); },900); }
  else { PLAN.chargeT=60; hitRes('morale',8); P.stamina=100; P.tired=false; lines([['Борт',LINE('living-campaign.bort.01'),3.8]]); banner('Удар верхи','На повному скаку, крізь табір',3.2); toast('На скаку тисни дію біля воза: смолоскип полетить сам'); }
  if(PLAN.heldHerd&&k!==1){ PLAN.heldHerd=false; setTimeout(()=>{ if(G.phase==='raid'&&G.herd==='none') startHerdEvent(); },6000); } }
{ const _ch=choose; choose=function(c){ if(PLAN.open){ pickPlan(PLAN_ORD[c]); return; } _ch(c); }; }
/* the herders' fight waits until the plan is chosen, and does not happen at all in the dark */
{ const _sh=startHerdEvent; startHerdEvent=function(){ if(PLAN.k<0){ PLAN.heldHerd=true; return; } if(PLAN.k===1) return; _sh(); }; }
{ const _tt=todTargetForPhase; todTargetForPhase=function(){ if(PLAN.k===1&&!G.night){ if(G.phase==='raid') return 0.95; if(['champion','retreat','ambush','prisoner'].includes(G.phase)) return 0.2; } return _tt(); }; }
function planGoal(){ if(G.phase!=='raid') return; if(stealth()){ const n=tinders(); setObjective(n<4?'Підклади трут під вози: '+n+' / 4':'Трут готовий: дай знак загону',n<4?{x:PCAMP.x,z:PCAMP.z}:null); } }

// ---------- fire arrows ----------
{ const _bu=bowUp; bowUp=function(){ const n=projectiles.length; const r=_bu(); const p=projectiles[projectiles.length-1];
    if(projectiles.length>n&&p&&p.owner==='player'&&!p.mini&&P.fireArrows>0&&G.phase==='raid'&&!NET.on){ P.fireArrows--; p.fire=true; p.life+=0.4; p.pierce=9;/* it flies on over the guards to the wagon */ if(!P.fireArrows) toast('Вогняні стріли скінчились. Смолоскип завжди з тобою: підійди до воза або запали нові біля вогнища'); }
    return r; }; }
function heatWagon(w,t){ if(w.burned||w.heatT>0) return; w.heatT=t; floatText(w.x,3.4,w.z,'Зайнявся!','heavy'); sfx.fire(); }
function fireArrowTick(dt){
  for(let i=projectiles.length-1;i>=0;i--){ const p=projectiles[i]; if(!p.fire) continue; const q=p.g.position;
    for(let k=0;k<2;k++) sparks.emit(q.x+rand(-0.06,0.06),q.y+rand(-0.06,0.06),q.z+rand(-0.06,0.06),rand(-0.4,0.4),rand(0.2,1),rand(-0.4,0.4),0.4,1,0.55,0.15,0);
    if(!p.v3) q.y+=(groundH(q.x,q.z)+1.9-q.y)*Math.min(1,dt*3); /* a flat shot from the saddle or a hill comes down to the wagons instead of passing over */
    for(const w of pWagons){ if(w.burned||Math.hypot(w.x-q.x,w.z-q.z)>2.7||(p.v3&&q.y>groundH(w.x,w.z)+4.4)) continue; heatWagon(w,2.2); scene.remove(p.g); projectiles.splice(i,1); break; } }
  for(const w of pWagons) if(w.heatT>0){ w.heatT-=dt; if(Math.random()<dt*30) sparks.emit(w.x+rand(-1,1),groundH(w.x,w.z)+rand(1,2.6),w.z+rand(-1,1),rand(-0.5,0.5),rand(0.8,2),rand(-0.5,0.5),0.6,1,0.5,0.12,0);
    if(w.heatT<=0&&!w.burned&&G.phase==='raid') burnWagon(w); } }

// ---------- orders ----------
const ORDERS=[['follow','За мною'],['volley','Обстріл'],['lure','Відволікти'],['wait','Чекати']];
const squadEl=(()=>{ const d=document.createElement('div'); d.id='squadBox'; d.hidden=true; d.innerHTML='<div class="m"></div><div class="o">'+ORDERS.map((o,i)=>'<button type="button" data-o="'+o[0]+'"><kbd>'+(i+1)+'</kbd>'+o[1]+'</button>').join('')+'</div>';
  hud.appendChild(d); d.querySelectorAll('button').forEach(b=>b.addEventListener('pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); setOrder(b.dataset.o); })); return d; })();
window.addEventListener('keydown',e=>{ if(e.repeat||!cmdOk()||(typeof LORE!=='undefined'&&LORE.open)) return; const i=['Digit1','Digit2','Digit3','Digit4'].indexOf(e.code); if(i>=0) setOrder(ORDERS[i][0]); });
function focusFoe(){ if(P.lock&&campFoe(P.lock)) return P.lock; let best=null,bs=1e9; const yaw=isTouch?P.heading:CAM.yaw;
  for(const e of ents){ if(!campFoe(e)) continue; const d=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(d>75) continue; const a=Math.abs(angDiff(yaw,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z))); if(a>0.7) continue; const s=d+a*70; if(s<bs){ bs=s; best=e; } } return best; }
function setOrder(o,quiet){ if(!quiet&&!cmdOk()) return;
  const M=G.squad.filter(mateOk); if(!M.length){ if(!quiet) toast('Нікому наказувати: загін поранений',true); return; }
  if(G.night&&!quiet){ if(o==='lure') nightLure(); else toast('Уночі загін чекає в яру. Можна лише відволікти варту: 3'); return; }
  if(o==='volley'&&!quiet){ if(stealth()&&tinders()>=4){ giveSignal(); return; } SQ.focus=focusFoe(); const w=SQ.fire>0&&PLAN.k===0?nearWagon(P.pos,90):null; if(!SQ.focus&&!w){ toast('Нема в кого стріляти: глянь на ворога'); return; } }
  if(o==='lure'&&!quiet&&!lureCenter()){ toast('Поруч нема кого відволікати'); return; }
  SQ.ord=o; if(o==='lure'){ SQ.lureT=28; SQ.lureA=Math.atan2(P.pos.x-lureCenter().x,P.pos.z-lureCenter().z)+Math.PI; }
  M.forEach((e,k)=>{ e.ord=o; e.slotK=k; if(o==='follow') e.mode='follow'; else { e.mode='hold'; e.hold={x:e.pos.x,z:e.pos.z}; e.holdFace=e.facing; } });
  if(!quiet){ tone('sine',o==='follow'?620:820,o==='follow'?940:1240,0.18,0.07); const who=M[(Math.random()*M.length)|0].who, S={follow:LINE('living-campaign.zahin.01'),volley:LINE('living-campaign.zahin.02'),lure:LINE('living-campaign.zahin.03'),wait:LINE('living-campaign.zahin.04')}; bark(who,S[o],1.8); } }
function nearWagon(q,r){ let b=null,bd=r; for(const w of pWagons){ if(w.burned||w.heatT>0) continue; const d=Math.hypot(w.x-q.x,w.z-q.z); if(d<bd){ bd=d; b=w; } } return b; }
function lureCenter(){ if(G.phase==='raid') return PCAMP; let n=0,x=0,z=0; for(const e of ents) if(campFoe(e)&&Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<90){ n++; x+=e.pos.x; z+=e.pos.z; } return n?{x:x/n,z:z/n}:null; }
{ const _sf=squadFollow; squadFollow=function(){ _sf(); SQ.ord='follow'; for(const e of G.squad){ if(e.ord==='down'){ e.mode='hold'; e.hold={x:e.pos.x,z:e.pos.z}; } else e.ord='follow'; } }; }
function squadTick(dt){
  if(SQ.lureT>0){ SQ.lureT-=dt; const c=lureCenter(); if(!c||SQ.lureT<=0){ SQ.lureT=0; if(SQ.ord==='lure') setOrder('follow',true); }
    else { SQ.lureA+=dt*0.36; if(G.phase==='raid'&&PLAN.k!==1&&SQ.lureT<24&&!G.alarm) raiseAlarm();
      for(const e of G.squad) if(e.ord==='lure'){ const a=SQ.lureA-(e.slotK||0)*0.22, r=33+(e.slotK||0)%2*4; e.hold={x:c.x+Math.sin(a)*r,z:c.z+Math.cos(a)*r}; } } }
  for(const e of G.squad){ if(e.hpS===undefined) e.hpS=SQ_HP;
    if(e.ord==='volley'){ const t=SQ.focus&&campFoe(SQ.focus)?SQ.focus.pos:null; if(t){ const d=Math.hypot(t.x-e.pos.x,t.z-e.pos.z); if(d>40){ const k=(d-36)/d; e.hold={x:e.pos.x+(t.x-e.pos.x)*k,z:e.pos.z+(t.z-e.pos.z)*k}; } else e.hold={x:e.pos.x,z:e.pos.z}; e.holdFace=Math.atan2(t.x-e.pos.x,t.z-e.pos.z); }
      else if(SQ.focus&&SQ.focus.dead!==false) SQ.focus=focusFoe(); }
    if(e.ord==='down'){ if(G.phase!=='champion'&&!G.duelOn) e.downT-=dt; if(e.downT<=0) takeMate(e); continue; }
    e.sinceHit=(e.sinceHit||0)+dt; if(e.sinceHit>8&&e.hpS<SQ_HP) e.hpS=Math.min(SQ_HP,e.hpS+dt*3);
    /* a rider's fire arrow in the first plan, torches in the charge */
    if(G.phase==='raid'&&e.ord==='volley'&&PLAN.k===0&&SQ.fire>0){ e.wagCd=(e.wagCd===undefined?1.5+(e.slotK||0)*2:e.wagCd)-dt; const w=e.wagCd<=0&&nearWagon(e.pos,48); if(w){ e.wagCd=6; SQ.fire--; const ax=w.x-e.pos.x, az=w.z-e.pos.z, al=Math.hypot(ax,az)||1; spawnArrow('ally',e.pos.x+ax/al,e.pos.y+2.4,e.pos.z+az/al,ax/al,az/al,34,8,{any:true,fire:true}); e.shootT=0.5; sfx.bow(0.8); } }
    if(G.phase==='raid'&&PLAN.k===2&&e.ord==='follow'&&PLAN.lit<2&&!(PLAN.torchCd>0)){ const w=nearWagon(e.pos,8); if(w&&Math.hypot(w.x-P.pos.x,w.z-P.pos.z)<28){ PLAN.lit++; PLAN.torchCd=5; heatWagon(w,1.2); bark(e.who,LINE('living-campaign.zahin.05'),2); } } }
  if(PLAN.torchCd>0) PLAN.torchCd-=dt; if(SQ.lureCd>0) SQ.lureCd-=dt; }

// ---------- a rider hurt, picked up, taken ----------
function mateHurt(e,dmg){ if(!e||e.ord==='down'||e.hurtCd>G.time) return; e.hurtCd=G.time+0.5; dmg*=e.speed>7?0.4:0.65;
  e.hpS=(e.hpS===undefined?SQ_HP:e.hpS)-dmg; e.sinceHit=0; e.flash=1; sfx.hit(); sparkBurst(e.pos.x,e.pos.y+2.3,e.pos.z,6,1,0.5,0.3,3); if(e.hpS<=0) downMate(e); }
function downMate(e){ e.hpS=0; e.ord='down'; e.mode='hold'; e.hold={x:e.pos.x,z:e.pos.z}; e.speed=0; e.downT=SQ_DOWN_T; e.h.root.visible=false;
  const def=SQUAD_DEF.find(q=>q[0]===e.who); e.body=mkEnt('prisoner',e.pos.x+Math.cos(e.facing)*1.6,e.pos.z-Math.sin(e.facing)*1.6,e.facing,{look:e.look||(def&&def[1]),who:e.who});
  toast(e.who+' поранений! Підніми його, поки не забрали перси',true); sfx.neigh(); bark(e.who,LINE('living-campaign.zahin.06'),3); if(!G.squad.some(mateOk)) SQ.ord='follow'; }
function raiseMate(e){ if(e.body){ removeEnt(e.body); e.body=null; } e.h.root.visible=true; e.hpS=55; e.ord='follow'; e.mode='follow'; e.sinceHit=0; SQ.saved++; addWill(6,'не покинув побратима'); bark(e.who,LINE('living-campaign.zahin.07'),3); }
function takeMate(e){ if(e.body){ removeEnt(e.body); e.body=null; } e.h.root.visible=true; const i=G.squad.indexOf(e); if(i>=0) G.squad.splice(i,1); removeEnt(e); SQ.taken.push(e); toast('Перси забрали: '+e.who+'. Вночі його ще можна визволити',true); }
{ const _sn=startNight; startNight=function(){ for(const e of G.squad.slice()) if(e.ord==='down') takeMate(e); SQ.ord='wait'; SQ.lureT=0; for(const e of G.squad){ e.ord='wait'; e.hpS=SQ_HP; } return _sn(); }; }
{ const _bn=buildNight; buildNight=function(){ const first=!NIGHT.built; _bn(); if(!first) return;
    SQ.taken.forEach((e,i)=>{ const def=SQUAD_DEF.find(q=>q[0]===e.who); e.body=mkEnt('prisoner',PL.x+(i%2?1:-1)*(12+i),PL.z-1.5+i,0,{look:e.look||(def&&def[1]),who:e.who}); });
    if(SQ.taken.length) setTimeout(()=>{ if(G.phase==='night'){ addOpt('free','Визволи: '+SQ.taken.map(e=>e.who).join(', ')); lines([['Аргіс',LINE('living-campaign.arhis.01'),4]]); } },13500); }; }
function freeMate(e){ if(e.body){ removeEnt(e.body); e.body=null; } SQ.taken.splice(SQ.taken.indexOf(e),1); e.dead=false; e.hpS=60; e.ord='wait'; e.mode='hold'; e.speed=0; e.pos.set(RV.x-4+G.squad.length*4,0,RV.z+5); e.hold={x:e.pos.x,z:e.pos.z}; e.root.position.copy(e.pos); scene.add(e.root); ents.push(e); G.squad.push(e); SQ.saved++;
  addWill(12,'визволив побратима'); if(!SQ.taken.length) setOpt('free','done'); bark(e.who,LINE('living-campaign.zahin.08'),3.4); }
{ const _fn=finishNight; finishNight=function(n){ if(SQ.taken.length){ setOpt('free','fail'); for(const e of SQ.taken){ if(e.body){ removeEnt(e.body); e.body=null; } SQ.lost.push(e.who); } SQ.taken=[]; } return _fn(n); }; }
// a noise on the far side draws the sentries away from the horses for a while
function nightLure(){ if(!G.night||NIGHT.done) return; if(NIGHT.alarmed){ toast('Пізно: варта вже на ногах'); return; } if(SQ.lureCd>0){ toast('Загін ще перебирається: '+Math.ceil(SQ.lureCd)+' с'); return; }
  SQ.lureCd=70; const a=Math.atan2(PL.x-P.pos.x,PL.z-P.pos.z), t={x:PL.x+Math.sin(a)*30,z:PL.z+Math.cos(a)*30}; sfx.neigh(); noise(0.3,300,900,1,0.12); bark('Вартовий',LINE('living-campaign.vartovyi.01'),2.6); toast('Загін здійняв шум з того боку: варта йде туди');
  for(const e of NIGHT.sentries){ if(e.dead||e.lureWps) continue; e.lureWps=e.wps; e.wps=[{x:t.x+rand(-3,3),z:t.z+rand(-3,3)}]; e.wi=0; e.state='patrol'; e.lureBack=G.time+22; } }

// ---------- the silent night ----------
function giveSignal(){ if(PLAN.signal) return; PLAN.signal=true; tone('sine',900,1500,0.35,0.08); const L=pWagons.filter(w=>w.tinder&&!w.burned); if(PLAN.quiet&&L.length>=4) addWill(12,'обоз згорів без жодного крику');
  lines([['Токсаріс',LINE('living-campaign.toksaris.02'),2.6]]);
  L.forEach((w,i)=>{ const m=G.squad.filter(mateOk)[i%Math.max(1,G.squad.filter(mateOk).length)], x=m?m.pos.x:LOOK.x, z=m?m.pos.z:LOOK.z, dx=w.x-x, dz=w.z-z, l=Math.hypot(dx,dz)||1, s=Math.min(l,46);
    setTimeout(()=>{ if(G.phase==='raid') spawnArrow('ally',w.x-dx/l*s,groundH(w.x,w.z)+2.6,w.z-dz/l*s,dx/l,dz/l,36,1,{fire:true,harmless:true}); },500+i*450); w.sigT=4+i*0.5; }); }
function layTinder(w){ w.tinder=true; noise(0.2,900,400,1,0.08); const n=tinders(); floatText(w.x,3,w.z,'Трут закладено','info'); if(n===4) bark('Аргіс',LINE('living-campaign.arhis.02'),3.4); planGoal(); }
const NIGHT_FAR=new V(9999,0,9999);
function stealthTick(dt){ if(!stealth()){ return; }
  let add=0; const R0=P.mounted?25:P.speed>4.5?15:P.speed<0.6?4.5:9;
  for(const e of ents){ if(!campFoe(e)||!e.camp) continue; const dx=P.pos.x-e.pos.x, dz=P.pos.z-e.pos.z, d=Math.hypot(dx,dz); if(d>=R0) continue; if(d>2.2&&Math.abs(angDiff(e.facing,Math.atan2(dx,dz)))>1.05) continue; add=Math.max(add,0.3+1.3*(1-d/R0)); }
  /* riders circling out in the dark: the guards turn to look at them */
  if(SQ.ord==='lure'){ const m=G.squad.find(e=>e.ord==='lure'); if(m) for(const e of ents) if(campFoe(e)&&e.camp&&e.kind!=='rider') e.facing=turnTo(e.facing,Math.atan2(m.pos.x-e.pos.x,m.pos.z-e.pos.z),3.2*dt); }
  if(P.dead) add=0; const was=PLAN.sus; PLAN.sus=clamp(PLAN.sus+(add>0?add*dt:-0.14*dt),0,1); susEl.hidden=false; const bar=susEl.lastChild.firstChild; bar.style.width=(PLAN.sus*100).toFixed(0)+'%'; bar.style.background=PLAN.sus>0.6?'#d8452c':'#e0b04a';
  if(was<0.5&&PLAN.sus>=0.5) bark('Вартовий',LINE('living-campaign.vartovyi.02'),2);
  if(PLAN.sus>=1) raiseAlarm(); }
{ const _ra=raiseAlarm; raiseAlarm=function(){ const was=G.alarm, dark=stealth(); _ra(); if(was||!G.alarm) return; if(PLAN.k===2) PLAN.confT=14;
    if(dark&&!PLAN.signal){ PLAN.quiet=false; const L=pWagons.filter(w=>w.tinder&&!w.burned); if(L.length){ toast('Загін палить закладений трут'); L.forEach((w,i)=>heatWagon(w,2+i*0.7)); } setObjective('Підпали перський обоз: '+G.burned+' / 4',{x:PCAMP.x,z:PCAMP.z}); }
    if(PLAN.k===1) susEl.hidden=true; }; }

// ---------- what the war takes from the Persians ----------
const WAR=()=>({thirst:clamp((100-R.water)/35,0,1),hunger:clamp((100-R.food)/60,0,1),shaken:clamp((92-R.morale)/50,0,0.55)});
const FXS={}; function warFx(id,on,text,tip){ if(on&&!FXS[id]&&G.phase!=='free'){ FXS[id]=text; toast(tip); armyFx.textContent=Object.values(FXS).join(' · '); } }
const armyFx=document.createElement('div'); armyFx.id='armyFx'; ui.army.appendChild(armyFx);
function warTick(){ if(ui.army.hidden) return; const w=WAR(); warFx('water',w.thirst>0.5,'спраглі','Криниці нема: перси спраглі й рухаються повільніше'); warFx('food',w.hunger>=0.45,'голодні','Хліб горить: голодні перси б\'ють слабше'); warFx('horses',R.horses<88,'мало коней','Коней у персів меншає: погоня буде слабша'); warFx('morale',w.shaken>=0.12,'вагаються','Дух персів падає: поруч із загиблими вони тікають'); }
{ const _sr=startRetreat; startRetreat=function(){ const r=_sr(); if(G.phase!=='retreat'||PLAN.thinned) return r; PLAN.thinned=true; if(PLAN.k===1) susEl.hidden=true;
    let n=(R.horses<88?1:0)+(R.horses<74?1:0); for(let i=ents.length-1;i>=0&&n>0;i--){ const e=ents[i]; if(e.kind==='rider'&&e.pursuer&&!e.dead){ removeEnt(e); n--; } }
    if(SQ.ord!=='follow') setOrder('follow',true); return r; }; }
function breakFoe(e){ if(e.broken||e.pavise&&!e.pavise.down&&Math.random()<0.5) return; e.broken=true; e.hostile=false; e.brT=0; e.state='idle'; e.stun=0; if(e.ring) e.ring.visible=false; if(e.bar) e.bar.hidden=true; if(e.ind) e.ind.hidden=true; if(P.lock===e) P.lock=null; floatText(e.pos.x,e.pos.y+2.8,e.pos.z,'Тікає!','info'); hitRes('morale',1); }
{ const _ke=killEnt; killEnt=function(e){ _ke(e); if(!e.camp||NET.on||!G.alarm||G.truce) return; if(e.kind==='officer') hitRes('morale',10); const p=e.kind==='officer'?0.6:WAR().shaken; let n=0;
    if(p>0.05) for(const o of ents.slice()){ if(n>=(e.kind==='officer'?3:1)) break; if(o===e||!campFoe(o)||!['spear','archer'].includes(o.kind)) continue; if(Math.hypot(o.pos.x-e.pos.x,o.pos.z-e.pos.z)<16&&Math.random()<p){ breakFoe(o); n++; } }
    if(n&&!G.fleeSaid){ G.fleeSaid=true; bark('Вартовий',LINE('living-campaign.vartovyi.03'),2.8); } }; }
function brokenAI(e,dt){ const p=basePose(); e.brT+=dt; e.flash=Math.max(0,e.flash-dt*7); const dx=e.pos.x-P.pos.x, dz=e.pos.z-P.pos.z, l=Math.hypot(dx,dz)||1; e.facing=turnTo(e.facing,Math.atan2(dx,dz),5*dt); e.pos.x+=Math.sin(e.facing)*5*dt; e.pos.z+=Math.cos(e.facing)*5*dt; e.pos.y=floorAt(e.pos.x,e.pos.z); e.phase+=dt*11; walkInto(p,e.phase,1.3); p.aLx=-0.9; p.aRx=-0.6;
  if(FEAT.entPose) FEAT.entPose(e,p,dt); applyPose(e.h,p,dt); e.root.position.copy(e.pos); e.root.rotation.y=e.facing; setFlash(e.h,e.flash*0.9,false); if((e.brT>9&&l>45)||e.brT>22) removeEnt(e); }

// ---------- whom a foe goes for, and the spearmen's line ----------
let wallT=0;
function pickMark(e){ if(!(e.markT<=G.time)&&e.markT!==undefined) return; e.markT=G.time+rand(0.5,0.9); e.mark=null; if(!G.squad.length) return;
  let bs=P.dead?1e9:Math.hypot(P.pos.x-e.pos.x,P.pos.z-e.pos.z); if(SQ.ord==='lure') bs*=1.8;
  for(const m of G.squad){ if(m.ord==='down'||!m.ord||m.riding) continue; const s=Math.hypot(m.pos.x-e.pos.x,m.pos.z-e.pos.z)*(m.ord==='lure'?0.7:1.35); if(s<bs&&s<60){ bs=s; e.mark=m; } } }
function spearLine(dt){ wallT-=dt; if(wallT>0) return; wallT=0.35; const L=[];
  for(const e of ents){ if(e.kind!=='spear'||!e.camp||!campFoe(e)) continue; if(!e.home) e.home={x:e.post.x,z:e.post.z,f:e.baseFacing}; if(!e.origFace&&e.origFace!==0) e.origFace=e.home.f;
    const d=Math.hypot(P.pos.x-e.pos.x,P.pos.z-e.pos.z), dh=Math.hypot(P.pos.x-e.home.x,P.pos.z-e.home.z);
    if(G.alarm&&!G.truce&&!P.dead&&!P.mounted&&G.phase==='raid'&&dh<27&&d<27) L.push({e,d}); else if(e.post.x!==e.home.x||e.post.z!==e.home.z){ e.post={x:e.home.x,z:e.home.z}; } }
  L.sort((a,b)=>a.d-b.d); if(!L.length) return; let cx=0,cz=0,n=Math.min(3,L.length); for(let i=0;i<n;i++){ cx+=L[i].e.pos.x; cz+=L[i].e.pos.z; } const a=Math.atan2(cx/n-P.pos.x,cz/n-P.pos.z);
  /* three shoulder to shoulder, the next two come round the sides, the rest hold their posts */
  const S=[[0,3.5],[0.42,3.7],[-0.42,3.7],[1.5,5.2],[-1.5,5.2]]; const line=L.slice(0,5); const used=new Set();
  for(const s of S.slice(0,line.length)){ const x=P.pos.x+Math.sin(a+s[0])*s[1], z=P.pos.z+Math.cos(a+s[0])*s[1]; let b=null,bd=1e9; for(const q of line){ if(used.has(q.e)) continue; const d=Math.hypot(q.e.pos.x-x,q.e.pos.z-z); if(d<bd){ bd=d; b=q.e; } } used.add(b); b.post={x,z}; }
  for(const q of L.slice(5)) q.e.post={x:q.e.home.x,z:q.e.home.z}; }
{ const _ue=updateEnt; updateEnt=function(e,dt){
    if(!e||e.net||NET.on||e.dead||e.champ||G.duelOn) return _ue(e,dt);
    if(e.broken){ brokenAI(e,dt); return; }
    if(e.kind==='scy'&&e.ord==='down'){ _ue(e,dt); e.h.root.visible=false; return; }
    if(!e.hostile||!(e.camp||e.pursuer||e.free||e.dozor)||e.kind==='forager') return _ue(e,dt);
    const w=WAR(); dt*=1-0.18*w.thirst; if(PLAN.confT>0&&e.camp) dt*=0.55;
    let pos=null, m=null;
    if(stealth()&&e.camp) pos=NIGHT_FAR;
    else if(!G.night&&e.state!=='hunt'&&e.state!=='patrol'&&!G.truce){ pickMark(e); m=e.mark; if(m&&(m.ord==='down'||G.squad.indexOf(m)<0)) m=e.mark=null; if(m) pos=m.pos; }
    if(!pos) return _ue(e,dt);
    /* the foe's own code only knows about Argis: for this call his place is taken by the one it goes for */
    const pp=P.pos, vx=P.vx, vz=P.vz, dead=P.dead; P.pos=pos; P.vx=m?Math.sin(m.facing)*(m.speed||0):0; P.vz=m?Math.cos(m.facing)*(m.speed||0):0; if(m) P.dead=false; SQ.sub=m;
    try{ return _ue(e,dt); } finally{ P.pos=pp; P.vx=vx; P.vz=vz; P.dead=dead; SQ.sub=null; } }; }
{ const _hp=hurtPlayer; hurtPlayer=function(dmg,fear,fx,fz,o){ if(SQ.sub){ mateHurt(SQ.sub,dmg); return true; } if(!NET.on&&!G.duelOn&&o&&(o.src||o.arrow)) dmg=Math.max(1,Math.round(dmg*(1-0.25*WAR().hunger))); return _hp(dmg,fear,fx,fz,o); }; }
{ const _de=damageEnt; damageEnt=function(e,dmg,fx,fz,src,proj){ if(PLAN.chargeT>0&&src==='player'&&P.mounted&&e&&e.camp) dmg*=1.35; if(src==='ally'&&e&&e.camp&&!G.alarm&&G.phase==='raid') raiseAlarm(); return _de(e,dmg,fx,fz,src,proj); }; }
function mateArrows(){ if(!G.squad.length) return; for(let i=projectiles.length-1;i>=0;i--){ const p=projectiles[i]; if(p.owner!=='enemy') continue; const q=p.g.position; for(const m of G.squad){ if(m.ord==='down'||!m.ord||Math.hypot(m.pos.x-q.x,m.pos.z-q.z)>1.2) continue; mateHurt(m,p.dmg); scene.remove(p.g); projectiles.splice(i,1); break; } } }

// ---------- actions, marks, HUD, ending ----------
{ const _in=FEAT.inter; FEAT.inter=function(list){ _in(list); if(NET.on) return;
    if(stealth()){ for(let i=list.length-1;i>=0;i--) if(list[i].label==='Підпалити віз') list.splice(i,1);
      if(tinders()<4) for(const w of pWagons) if(!w.burned&&!w.tinder) list.push({x:w.x,z:w.z,r:4.2,label:'Підкласти трут',hold:1.3,go:()=>layTinder(w)});
      if(tinders()>=4&&!PLAN.signal) list.push({x:P.pos.x,z:P.pos.z,r:1,label:'Дати знак загону',go:giveSignal});
      if(!P.mounted) for(const e of ents){ if(!campFoe(e)||!e.camp||!['spear','archer'].includes(e.kind)) continue; const d=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(d<2.6&&Math.abs(angDiff(e.facing,Math.atan2(P.pos.x-e.pos.x,P.pos.z-e.pos.z)))>1.9) list.push({x:e.pos.x,z:e.pos.z,r:2.6,label:'Тихо зняти вартового',go:()=>silentKill(e)}); } }
    if(G.phase==='raid'&&PLAN.k===0&&P.fireArrows<4) for(const b of FEAT.extraRests) if(Math.hypot(b.x-P.pos.x,b.z-P.pos.z)<4) list.push({x:b.x,z:b.z,r:3.4,label:'Запалити нові стріли',hold:1.2,go:()=>{ P.fireArrows=8; toast('Стріли з вогнем: 8'); }});
    for(const e of G.squad) if(e.ord==='down'&&e.body) list.push({x:e.body.pos.x,z:e.body.pos.z,r:4.4,label:'Підняти: '+e.who,hold:1.8,go:()=>raiseMate(e)});
    if(G.night) for(const e of SQ.taken) if(e.body&&!P.mounted) list.push({x:e.body.pos.x,z:e.body.pos.z,r:3,label:'Розв\'язати: '+e.who,hold:1.6,go:()=>freeMate(e)}); }; }
{ const _sm=FEAT.sideMarks; FEAT.sideMarks=function(list){ _sm(list); for(const e of G.squad) if(e.ord==='down'&&e.body) list.unshift({x:e.body.pos.x,z:e.body.pos.z,label:e.who+' поранений',h:2.4}); if(G.night) for(const e of SQ.taken) if(e.body) list.push({x:e.body.pos.x,z:e.body.pos.z,label:e.who+' у полоні',h:2.4}); }; }
let squadHudT=0, squadHudS='';
function squadHud(real){ squadHudT-=real; if(squadHudT>0) return; squadHudT=0.2; const on=cmdOk()&&G.phase!=='scout'&&G.phase!=='dusk'; squadEl.hidden=!on; if(!on) return;
  const s=G.squad.map(e=>{ const dn=e.ord==='down'; return '<div class="'+(dn?'dn':'')+'">'+dispName(e.who)+(dn?' '+Math.ceil(e.downT)+' с':'')+'<i style="transform:scaleX('+(dn?0:Math.max(0,(e.hpS===undefined?100:e.hpS)/SQ_HP)).toFixed(2)+')"></i></div>'; }).join('');
  if(s!==squadHudS){ squadHudS=s; squadEl.firstChild.innerHTML=s; } squadEl.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.o===SQ.ord)); }
const dispName=n=>(DLG.names&&DLG.names[n])||n;
{ const _lg=FEAT.legacy; FEAT.legacy=function(L){ _lg(L); if(PLAN.k>=0) L.push(PLAN.k===0?'Обоз спалили вогняні стріли зі степу.':PLAN.k===1?(PLAN.quiet?'Обоз спалахнув глупої ночі, і варта нічого не зрозуміла.':'Нічна вилазка обернулася боєм, та обоз згорів.'):'Загін пройшов перський табір на повному скаку.');
    if(SQ.lost.length) L.push('Не повернулися з полону: '+SQ.lost.map(dispName).join(', ')+'.'); else if(SQ.saved) L.push('Аргіс не покинув жодного побратима.'); }; }
{ const _fu=FEAT.update; FEAT.update=function(dt,real){ _fu(dt,real); if(NET.on) return;
    if(G.phase==='raid'&&PLAN.k<0&&!PLAN.open&&!G.cine&&!P.dead){ openPlan(); return; }
    if(PLAN.chargeT>0) PLAN.chargeT-=dt; if(PLAN.confT>0) PLAN.confT-=dt;
    for(const w of pWagons) if(w.sigT>0){ w.sigT-=dt; if(w.sigT<=0&&!w.burned&&!(w.heatT>0)&&G.phase==='raid') burnWagon(w); }
    if(NIGHT.sentries) for(const e of NIGHT.sentries) if(e.lureWps&&G.time>e.lureBack){ e.wps=e.lureWps; e.lureWps=null; e.wi=0; }
    squadTick(dt); fireArrowTick(dt); mateArrows(); stealthTick(dt); spearLine(dt); warTick(); }; }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); squadHud(real); }; }
FEAT.campaign={PLAN,SQ,WAR,openPlan,pickPlan,setOrder,downMate,takeMate,raiseMate};
