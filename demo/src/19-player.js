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
      target=inp.len*(gallop?17:11)*align*P.ride.v;
    }
    const acc=target>P.speed?8:13; P.speed+=clamp(target-P.speed,-acc*dt,acc*dt);
    if(gallop&&P.speed>11.5){ P.stamina-=(G.horseLvl===2?14:22)*(P.horseFed>0?0.7:1)*P.ride.st*dt; if(P.stamina<=0){ P.stamina=0; P.tired=true; toast('Кінь видихся',true); } }
    else P.stamina=Math.min(100,P.stamina+(P.speed<11.5?13:6)*dt);
    if(P.tired&&P.stamina>30) P.tired=false;
    // fear
    let gain=0;
    let best=0;
    for(const f of fires){ if(!f.fear||G.time-f.born<1.5) continue; const d=Math.hypot(f.x-P.pos.x,f.z-P.pos.z); if(d<7){ const gg=(1-d/7)*40+8; gain+=gg; if(gg>best){best=gg; P.fearSrc={x:f.x,z:f.z};} } }
    let crowd=0, cx=0, cz=0; for(const e of combatants()){ if(dist2(e.pos,P.pos)<8){ crowd++; cx+=e.pos.x; cz+=e.pos.z; } }
    if(crowd>=3){ gain+=(crowd-2)*10; if(best===0) P.fearSrc={x:cx/crowd,z:cz/crowd}; }
    gain*=(1-P.will/150)*P.ride.f; if(G.blessed) gain*=0.75; if(G.amulet) gain*=0.85;
    if(DNK.length){ const f=donkeyFear(P.pos); if(f>0){ gain+=f*34; if(best===0&&crowd<3){ const q=DNK[0]; P.fearSrc={x:q.x,z:q.z}; } } }   // Herodotus IV.129
    if(P.fearCalm>0){ P.fearCalm-=dt; gain=0; }
    if(gain>0) P.fear=Math.min(100,P.fear+gain*dt); else P.fear=Math.max(0,P.fear-(P.fearCalm>0?30:14)*(1+P.will/60)*dt);
    if(P.fear>=100&&P.rearT<=0&&P.boltT<=0){ P.rearT=1.0; P.fear=60; P.speed*=0.15; sfx.neigh(); toast('Кінь стає дибки!',true); if(P.drawing){P.drawing=false;aimLine.visible=false;}
      if(!G.fearHint){ G.fearHint=true; bark('Аргіс',LINE('player.arhis.01'),3.2); } }
    combatPose(p,dt);
  }
  finishRide(p,dt,ox,oz);
}
// an archer turns with the hips as well, not only at the waist; in the saddle the hips stay with the horse
function archerTurn(p,rel,ride){ const b=ride?0:-0.62; p.bry=b; p.uy=clamp(rel-(ride?1.1:1.32)-b,-2.8,2.8); p.hy=ride?1.0:1.2; }
function combatPose(p,dt){
    // bow
    if(P.drawing){ P.drawT+=dt; P.aimAng=aimAngle(); const k=clamp(P.drawT/drawFull(),0,1);
      aimLine.visible=!fpMode(); aimLine.position.set(P.pos.x,P.pos.y+0.08,P.pos.z); aimLine.rotation.y=P.aimAng; aimLine.scale.set(1+k*1.5,1,8+k*14); aimLine.material.opacity=0.25+0.5*k;
      const rel=angDiff(P.heading,P.aimAng); archerTurn(p,rel,P.mounted); p.aLx=-1.57; p.aRx=-1.45; p.aRz=0.35; }   // an archer stands side on: the left shoulder looks at the target, the head over it
    else if(P.shootPose>0){ P.shootPose-=dt; const rel=angDiff(P.heading,P.lastAim||P.heading); archerTurn(p,rel,P.mounted); p.aLx=-1.57; p.aRx=-1.0; }
    // strike
    if(P.strikeT>=0){ P.strikeT+=dt; const k=P.strikeT/(P.strikeDur||0.35); p.uy=(P.strikeSide||-1)*-0.9; p.aRx=k<0.35?lerp(-0.5,-2.6,k/0.35):lerp(-2.6,-0.4,clamp((k-0.35)/0.3,0,1)); p.aRz=-0.6; FEAT.strikePose(p,k);
      if(!P.struck&&k>=(P.hitK||0.38)){ P.struck=true; doStrikeHit(); } if(k>=1) P.strikeT=-1; }
}
function splash(pos,n){ for(let i=0;i<n;i++) embers.emit(pos.x+rand(-0.8,0.8),WATER_Y+0.05,pos.z+rand(-0.8,0.8),rand(-1.5,1.5),rand(2,4),rand(-1.5,1.5),rand(0.4,0.8),0.55,0.62,0.66,9); }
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
  P.H.rig.rotation.x=lerp(P.H.rig.rotation.x,P.rearT>0?-0.75:P.stopRearT>0?-0.55*Math.sin(P.stopRearT/0.8*Math.PI):(P.air?-clamp(P.jv*0.04,-0.18,0.2):0),Math.min(1,dt*8));
  if(!horseDie(P.H,P.dead)) P.H.rig.rotation.z=lerp(P.H.rig.rotation.z,P.dead?0.25:(P.leanZ||0),Math.min(1,dt*3));
  P.H.root.position.copy(P.pos); P.H.root.rotation.y=P.heading;
  setFlash(P.h,P.flash*0.8,true);
  // hooves
  if(P.speed>2){ P.hoofAcc+=dt*(P.speed*0.55); if(P.hoofAcc>1){ P.hoofAcc=0; sfx.hoof(P.speed/17); hoofDust(P.pos,P.heading,P.speed); if(false) smoke.emit(P.pos.x,P.pos.y+0.2,P.pos.z,rand(-0.5,0.5),rand(0.3,0.8),rand(-0.5,0.5),0.8,0.75,0.6,0.4,0); } }
}


