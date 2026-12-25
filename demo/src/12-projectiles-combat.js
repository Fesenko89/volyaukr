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
/* an arrow goes two metres in a slow frame and would jump over a bird or a man: the way is cut into steps shorter than the smallest mark */
function updateProjectiles(dt){ if(!projectiles.length) return; let v=0; for(const p of projectiles) v=Math.max(v,Math.hypot(p.vx,p.vz)); const n=clamp(Math.ceil(v*dt/0.45),1,8); for(let k=0;k<n&&projectiles.length;k++) stepProjectiles(dt/n,k===n-1); }
function stepProjectiles(dt,last){
  for(let i=projectiles.length-1;i>=0;i--){
    const p=projectiles[i]; p.life-=dt; p.g.position.x+=p.vx*dt; p.g.position.z+=p.vz*dt; if(last) FEAT.arrowTrail(p);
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
      if(last&&p.owner==='player') sparks.emit(x,p.g.position.y,z,0,0,0,0.25,1,0.8,0.4,0);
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
function addFear(n){ P.fear=clamp(P.fear+n*P.ride.f*(P.horseFed>0?0.75:1)*(1-P.will/150)*(G.blessed?0.75:1)*(G.amulet?0.85:1)*(G.oath?0.85:1),0,100); }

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

