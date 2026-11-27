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
const RESTS=()=>{ const L=[{x:CAMP.x,z:CAMP.z},DUELS.spar.bonfire,DUELS.amazon.bonfire]; if(G.champ&&!G.champ.dead) L.push(DUELS.persian.bonfire); return L; };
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
FEAT.blockDown=function(){ if(G.state!=='play'||P.dead||P.mounted||!(G.duelOn||NET.on)||P.drinkT>0) return; if(P.strikeT>=0&&P.strikeT/(P.strikeDur||0.35)<0.6) return; if(P.exh){ floatText(P.pos.x,P.pos.y+2.8,P.pos.z,'Видихся','block'); return; } if(!P.block){ P.block=true; P.blockT=0; FEAT.trainLate('block'); } };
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
    intro:[['Аршама','Скіф! Ви кусаєте, як степові мухи, і тікаєте. Стань і бийся, як воїн.',4],['Аргіс','Я стою. Підходь.',2]],
    p2:['Аршама відкидає щит','Тепер швидший. Остерігайся обманних випадів і замаху навколо: стрибай',['Аршама','Досить! Без щита я вб\'ю тебе швидше.',3]],
    p3:['Лють безсмертного','Він кидає пісок в очі й б\'є без зупину',['Аршама','Я не впаду перед пастухом!',2.8]]},
  spar:{key:'spar',lethal:false,arena:{x:CAMP.x-28,z:CAMP.z-84,R:8.6},who:'Наставник Скопасій',title:'Скопасій, наставник мечників',weapon:'wood',hp:220,dmg:0.6,A:A_PERS,shield:true,
    phases:['','Урок I · щит і меч','Урок II · без щита: обманні випади й замах','Урок III · бій без правил'],spd:[0,0.95,1.15,1.3],
    table:[null,[['thrust',0.45],['combo',0.35],['bash',0.2]],[['thrust',0.22],['combo',0.28],['bash',0.15],['sweep',0.15],['feint',0.2]],[['combo',0.3],['sweep',0.2],['feint',0.2],['bash',0.15],['thrust',0.15]]],
    far:ph=>ph>=2&&Math.random()<0.4?'javelin':'charge', sand:true, finisher:'Точний удар', want:[0,3.4,3.1,3.0],
    hint:'ЛКМ удар · затисни: важкий · ПКМ блок, вчасно: парирування · C ухил · Пробіл стрибок · E добити',
    intro:[['Скопасій','Дерев\'яний меч не вбиває, Аргісе, але синці лишає. Покажи, чого навчився.',4],['Аргіс','Не жалій мене, наставнику.',2.4]],
    p2:['Урок другий','Наставник відкладає щит: стережися обманних випадів і замаху, стрибай',['Скопасій','Добре. Тепер без щита, як у справжньому бою.',3]],
    p3:['Урок третій','Ворог не грає чесно. Пильнуй пісок',['Скопасій','А тепер як перс, коли програє!',2.6]]},
  fist:{key:'fist',lethal:false,ringOut:true,arena:{x:CAMP.x-56,z:CAMP.z-78,R:7.2},who:'Борець Тавр',title:'Тавр, найдужчий у роді',weapon:'fists',hp:200,dmg:1,A:A_FIST,shield:false,
    phases:['','Сутичка I · розминка','Сутичка II · Тавр розлютився: захвати','Сутичка III · останні сили'],spd:[0,1,1.15,1.3],
    table:[null,[['thrust',0.45],['combo',0.3],['bash',0.25]],[['thrust',0.25],['combo',0.25],['bash',0.15],['grab',0.2],['feint',0.15]],[['combo',0.3],['grab',0.25],['feint',0.2],['bash',0.15],['thrust',0.1]]],
    far:()=> 'charge', sand:false, finisher:'Кидок', want:[0,2.3,2.1,2.0],
    hint:'ЛКМ удар · затисни: розмашистий · ПКМ блок, вчасно: зустрічний · C ухил · E кидок · виштовхни його з кола!',
    intro:[['Тавр','Без мечів, без луків. Хто вилетить з кола або впаде, той і програв.',4],['Аргіс','Тоді тримайся на ногах, Тавре.',2.4]],
    p2:['Тавр розлютився','Тепер хапає: синє коло, ухиляйся, бо кине',['Тавр','Ну все, жарти скінчились!',2.4]],
    p3:['Останні сили','Він тисне до краю кола. Тримайся центру',['Тавр','Я ще стою!',2]]}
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
  intro:[['Аміта','Савроматки йдуть за тими, хто сильніший за нас. Покажи, що ти такий, скіфе.',4.2],['Аргіс','Покажу. Але без образ, вождине.',2.6]],
  p2:['Ножі й ривки','Аміта кидає ножі здалеку й робить ривки: ухиляйся вбік',['Аміта','Добре! Тепер не стій на місці.',2.6]],
  p3:['Танець вітру','Серії по п\'ять ударів, ривки й замахи',['Аміта','Тепер побачиш, як танцюють наші матері!',3]]};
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
  if(c.key==='persian'){ G.duel='won'; G.champBlade=true; addWill(15,'переміг безсмертного'); hitRes('morale',10); banner('Безсмертний упав','Акінак Аршами тепер твій: удари сильніші',4); setTimeout(()=>bark('Аргіс','Безсмертний... А впав, як усі.',3),1500);
    for(const s of c.spect) s.job='flee'; setTimeout(()=>{ for(const s of c.spect) removeEnt(s); c.spect=[]; },9000); return; }
  e.cstate='yield'; e.t=0; e.hostile=false; P.hp=100;
  if(D.ng){ c.ngBest=Math.max(c.ngBest||0,D.ng); addWill(4,'Виклик+ '+D.ng); banner('Виклик+ '+D.ng+' пройдено',c.who+' визнає твою силу. Наступний виклик буде ще важчим',4); return; }
  if(c.key==='veteran'){ setOpt('vet','done'); P.flaskMax=4; P.flask=4; addWill(8,'вистояв проти старого Савмака'); banner('Шрам ветерана','Савмак віддав тобі свою флягу: тепер чотири ковтки кумису',4.5); lines([['Савмак','Добре. Ти чекав, коли я засапаюсь, і бив. Візьми мою флягу, мені вона вже не знадобиться.',4.6]]); return; }
  if(c.key==='amazon'){ G.sauro=true; addWill(10,'здобув повагу савроматок'); banner('Савроматки з вами','Аміта визнала Аргіса: її вершниці підуть з родом проти персів',4.5); lines([['Аміта','Ти б\'єшся, як наші матері. Мої вершниці підуть з тобою, скіфе.',4.2]]); return; }
  if(c.key==='spar'){ if(c.won===1){ G.trained=true; addWill(6,'переміг наставника'); banner('Наставник задоволений','Парирувати легше, сили в бою відновлюються швидше',4); }
    lines([['Скопасій',c.won===1?'Ось тепер я спокійний. Іди, і хай перс побачить, чого вчать у нашому роду.':'Знову моя спина в пилу. Досить, Аргісе, бережи сили для персів.',4.2]]); }
  else { if(c.won===1){ G.fistWin=true; addWill(5,'поборов Тавра'); banner('Тавр визнає силу','Аргіс найдужчий у роді: менше шкоди від ударів',4); }
    lines([['Тавр',c.won===1?'Ох... Рука в тебе важка, Аргісе. Визнаю, ти дужчий.':'Ще раз мене кинув! Ну, бережи цю силу для персів.',3.8]]); } }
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
      if(D.blockedRow>=3&&e.cstate!=='atk'){ D.blockedRow=0; startAtk(e,'bash',0.5); bark(c.who.split(' ').pop(),c.key==='persian'?'Б\'єш у щит, як у бубон!':'У щит бити марно, Аргісе! Шукай відкриття.',2.4); } } }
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
      if(dist<(c.lethal?28:9)&&!e.called&&G.state==='play'&&!P.dead&&!P.mounted){ e.called=true; bark(c.who.split(' ').pop(),c.key==='persian'?'Гей, скіфе! Злізь з коня й увійди в коло, якщо не боїшся.':c.key==='spar'?'Аргісе! Візьми дерев\'яний меч, перевіримо твою руку.':'Гей, Аргісе! Поборемось на кулаках? Хто вилетить з кола, той програв.',4); }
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

