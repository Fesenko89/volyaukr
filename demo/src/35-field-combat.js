/* ======================================================================
   35. FIELD COMBAT: the duel's guard in the whole mission, Arshama as the boss of Part I,
       a death that costs something, fires to rest at on the road, new foes
   ====================================================================== */

// ---------- the guard in the field: block, parry and riposte work against every foe ----------
FEAT.fieldGuard=false;
let fgT=0;
function fieldFoeNear(r){ for(const e of ents){ if(!e.hostile||e.dead||e.champ||e.net) continue; const dx=e.pos.x-P.pos.x, dz=e.pos.z-P.pos.z; if(Math.abs(dx)<r&&Math.abs(dz)<r&&Math.hypot(dx,dz)<r) return true; } return false; }
// the shield shows on the arm whenever a fight is close, as in the duels
{ const _ns=netShield; netShield=function(){ return _ns()||(FEAT.fieldGuard&&!P.mounted&&!P.sneak&&!P.archer&&curWeapKey()!=='fists'); }; }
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
    const dd=Math.hypot(d.pos.x-P.pos.x,d.pos.z-P.pos.z), R=P.mounted?11:P.sneak?2.8:5.5;
    if(dd<R&&d.barkCd<=0){ d.barkCd=3; d.lie=false; d.barkT=1.0; d.chase=2.5; G.sus=Math.min(1,G.sus+(d.woke?0.25:0.3)); d.woke=true;
      floatText(d.pos.x,groundH(d.pos.x,d.pos.z)+1.4,d.pos.z,'Гав!','hurt'); noise(0.09,420,900,1.4,0.22); setTimeout(()=>noise(0.08,400,850,1.4,0.18),180);
      if(!G.dogHint){ G.dogHint=true; bark('Аргіс',LINE('field-combat.arhis.04'),3.2); } } }
}
{ const _fu=FEAT.update; FEAT.update=function(dt,real){ _fu(dt,real); fieldTick(dt); }; }
