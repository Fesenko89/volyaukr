/* ================= On foot & the horse ================= */
const HS={pos:new V(),heading:0,speed:0,called:false};
function updateFoot(dt,inp,p,ox,oz){
  P.fear=Math.max(0,P.fear-30*dt); P.stamina=Math.min(100,P.stamina+12*dt); P.rearT=0; P.boltT=0;
  if(P.dead){
    P.deadT+=dt; P.speed=0; p.bx=-1.5;
    if(P.deadT>1.6&&G.state==='play') showDead();
  } else {
    const locked=!!G.cine||G.phase==='talk'||(G.talk&&!G.talk.until);
    if(G.talk&&!G.talk.until){ const S=G.talk.e.pos; P.heading=turnTo(P.heading,Math.atan2(S.x-P.pos.x,S.z-P.pos.z),4*dt); }
    const run=keys.ShiftLeft||keys.ShiftRight||gallopTouch;
    let target=0;
    if(fpMode()) P.heading=CAM.yaw;
    if(inp.len>0&&!locked){ if(!fpMode()&&!(P.lock&&!P.mounted)) P.heading=turnTo(P.heading,Math.atan2(inp.x,inp.z),11*dt); target=inp.len*(run?6.2:3.3); }
    if(P.drawing) target=Math.min(target,2.2);
    target=FEAT.footMove(target,dt,run);
    if(waterDepth(P.pos.x,P.pos.z)>0.3){ target=Math.min(target,2.6); if(P.speed>1&&Math.random()<dt*4) splash(P.pos,2); }
    if(fpMode()) target=Math.min(target,1.6);
    P.speed+=clamp(target-P.speed,-14*dt,10*dt);
    if(P.speed>0.05){ P.pos.x+=inp.len>0?inp.x/inp.len*P.speed*dt:Math.sin(P.heading)*P.speed*dt; P.pos.z+=inp.len>0?inp.z/inp.len*P.speed*dt:Math.cos(P.heading)*P.speed*dt; }
    if(P.speed>0.3){ P.phase=(P.phase||0)+dt*P.speed*2.4; walkInto(p,P.phase,P.speed>4.5?1.3:clamp(P.speed/3.0,0.45,1.12)); }
    if(P.air){ p.walk=0; const up=P.jv>0; p.lL=up?-1.1:-0.6; p.lR=up?-0.5:-0.9; p.aLx=-1.3; p.aRx=-1.1; p.aLz=0.6; p.aRz=-0.6; p.ux=up?0.15:-0.05; }
    combatPose(p,dt); FEAT.footPose(p,dt);
  }
  yurtCollide(P.pos,P.pos.y);
  pushOut(P.pos,0.5,true); kibCollide(P.pos); bodyCollide(P.pos,0.4);
  clampWorld(P.pos);
  jumpStep(dt,floorAt(P.pos.x,P.pos.z));
  P.vx=(P.pos.x-ox)/Math.max(dt,1e-4); P.vz=(P.pos.z-oz)/Math.max(dt,1e-4);
  P.h.root.position.copy(P.pos); P.h.root.rotation.y=P.heading;
  applyPose(P.h,p,dt);
  bowVis();
  setFlash(P.h,P.flash*0.8,true);
  updateFreeHorse(dt);
}
function jumpStep(dt,fl){
  if(P.jv!==0||P.pos.y>fl+0.02){ P.jv-=17*dt; P.pos.y+=P.jv*dt; P.air=true;
    if(P.pos.y<=fl){ const hard=P.jv<-5; P.pos.y=fl; P.jv=0; P.air=false; if(hard){ G.shake=Math.max(G.shake,P.mounted?0.25:0.12); if(!playSample('land',P.mounted?0.9:0.55,P.mounted?0.85:rand(0.95,1.08))) noise(0.12,200,600,1,P.mounted?0.25:0.12); if(P.mounted) hoofDust(P.pos,P.heading,10); } } }
  else { P.pos.y=fl; P.air=false; } }
function doJump(){ if(G.state!=='play'||P.dead||P.air||P.jv!==0||G.cine||(G.talk&&!G.talk.until)||P.rearT>0) return; P.jv=P.mounted?5.7:6.2; P.air=true; noise(0.1,400,900,1,0.08); }
function bowVis(){ const out=P.drawing||P.shootPose>0; P.bow.visible=out; P.nock.visible=P.drawing; if(P.stowBow) P.stowBow.visible=!out; }
function updateFreeHorse(dt){
  let tgt=0;
  if(HS.called){ const dx=P.pos.x-HS.pos.x, dz=P.pos.z-HS.pos.z, d=Math.hypot(dx,dz);
    if(d>2.8){ HS.heading=turnTo(HS.heading,Math.atan2(dx,dz),3*dt); tgt=d>14?14:Math.min(6,d*1.2); } else HS.called=false; }
  HS.speed+=clamp(tgt-HS.speed,-10*dt,8*dt);
  HS.pos.x+=Math.sin(HS.heading)*HS.speed*dt; HS.pos.z+=Math.cos(HS.heading)*HS.speed*dt;
  pushOut(HS.pos,1.0); HS.pos.y=groundH(HS.pos.x,HS.pos.z);
  P.H.root.position.copy(HS.pos); P.H.root.rotation.y=HS.heading;
  P.H.rig.rotation.x=lerp(P.H.rig.rotation.x,0,Math.min(1,dt*8));
  animHorse(P.H,dt,HS.speed,!HS.called&&HS.speed<0.3);
}
const horseDist=()=>Math.hypot(HS.pos.x-P.pos.x,HS.pos.z-P.pos.z);
/* the day begins in the saddle, so the horse may be called at once; only the talk with the father itself is heard out on foot */
const canRide=()=>G.phase!=='talk'||(G.race&&G.race.state!=='none');
const contestBusy=()=>['offer','ready','walk','count','round','between'].includes(G.arch.state);
function mountHorse(){
  if(P.mounted||P.dead) return;
  P.mounted=true; P.drawing=false; aimLine.visible=false; P.strikeT=-1;
  P.pos.copy(HS.pos); P.heading=HS.heading; P.speed=0; HS.called=false;
  scene.remove(P.h.root); seatRider(P.h,P.H);
  noise(0.3,300,900,1,0.2);
  if(G.phase==='mount'){ G.phase='scout'; setObjective('Веди загін до кургану предків за рікою',{x:LOOK.x,z:LOOK.z}); G.checkpoint={x:CAMP.x,z:CAMP.z-20}; squadFollow(); banner('Довга дорога','Курган предків за рікою, на півдні',3); }
}
function dismountHorse(){
  if(!P.mounted||P.dead) return;
  if(P.speed>3){ toast('Спершу зупини коня'); return; }
  P.mounted=false; P.drawing=false; aimLine.visible=false; P.strikeT=-1;
  HS.pos.copy(P.pos); HS.heading=P.heading; HS.speed=0;
  P.H.rig.rotation.x=0;
  if(P.h.root.parent) P.h.root.parent.remove(P.h.root);
  P.h.legL.rotation.z=0; P.h.legR.rotation.z=0; P.h.root.position.set(0,0,0); P.h.riding=false; if(P.h.skirt) P.h.skirt.scale.set(1,1,1);
  scene.add(P.h.root);
  P.pos.x+=Math.cos(P.heading)*1.6; P.pos.z-=Math.sin(P.heading)*1.6; P.speed=0;
}
function toggleHorse(){
  if(G.state!=='play') return;
  if(G.duelOn){ toast('Двобій триває: тільки пішки'); return; }
  if(NET.on){ toast('На арені б\'ються пішки'); return; }
  if(P.mounted){ dismountHorse(); if(!P.mounted&&FEAT.dismountAnim) FEAT.dismountAnim(); return; }
  if(!canRide()){ toast('Спершу дослухай батька'); return; }
  if(contestBusy()){ toast('Змагаються пішки. Кінь почекає.'); return; }
  if(horseDist()<3.6){ if(FEAT.mountAnim) FEAT.mountAnim(); else mountHorse(); }
  else { HS.called=true; tone('sine',1400,2100,0.18,0.12); tone('sine',2100,1500,0.22,0.1,0.2); toast('Аргіс свистом кличе коня'); }
}

function hoofDust(pos,heading,speed){
  if(speed<5||waterDepth(pos.x,pos.z)>-0.25) return; const n=speed>12?4:2, bx=-Math.sin(heading), bz=-Math.cos(heading);
  for(let i=0;i<n;i++){ const sx=rand(-0.5,0.5), sz=rand(-0.8,0.6);
    smoke.emit(pos.x+bx*0.8+sx,pos.y+0.15,pos.z+bz*0.8+sz,bx*rand(1,2.4)+WIND_DIR.x*1.2+rand(-0.4,0.4),rand(0.5,1.4),bz*rand(1,2.4)+WIND_DIR.z*1.2+rand(-0.4,0.4),rand(1.1,1.9),0.86,0.74,0.56,-0.15); }
}
function windMotes(dt){
  W_ACC+=dt*(isTouch?3:6); while(W_ACC>1){ W_ACC--; const a=rand(0,TAU), r=rand(6,26);
    const x=camera.position.x+Math.sin(a)*r, z=camera.position.z+Math.cos(a)*r, y=groundH(x,z)+rand(0.3,3);
    sparks.emit(x,y,z,WIND_DIR.x*rand(3,5),rand(-0.1,0.25),WIND_DIR.z*rand(3,5),rand(2,3.5),0.38,0.33,0.24,0); }
}
let W_ACC=0;
const fpMode=()=>G.state!=='title'&&!P.dead&&((!isTouch&&P.archer&&!P.mounted&&G.state==='play')||(!P.mounted&&['count','round'].includes(G.arch.state)&&typeof CT!=='undefined'&&CT.line&&inRing()));
/* first-person bow: what Argis sees while he draws in the contest */
const VM={g:new T3.Group()};
(function(){
  const g=VM.g; g.visible=false; camera.add(g); scene.add(camera);
  const vmMat=c=>{ const m=new T3.MeshStandardMaterial({color:c,roughness:0.7,metalness:0}); m.depthTest=false; return m; };
  const r=0.42; const tg=new T3.TorusGeometry(r,0.022,6,24,Math.PI); tg.rotateZ(-Math.PI/2); // arc bulging forward (-x before we turn it)
  const bow=new T3.Group(); const arc=new T3.Mesh(tg,vmMat('#9a6434')); arc.rotation.y=Math.PI/2; bow.add(arc);
  const goldM=vmMat('#d9a441'); [-1,1].forEach(sg=>{ const t=new T3.Mesh(new T3.SphereGeometry(0.03,8,6),goldM); t.position.set(0,sg*r,0); bow.add(t); });
  const grip=new T3.Mesh(new T3.CylinderGeometry(0.03,0.03,0.11,8),vmMat('#3a2414')); grip.position.set(0,0,-r); bow.add(grip);
  const hand=new T3.Mesh(new T3.BoxGeometry(0.045,0.075,0.05),vmMat('#b8805a')); hand.position.set(0.012,-0.01,-r+0.035); bow.add(hand);
  const strM=new T3.MeshBasicMaterial({color:'#efe6d2'}); strM.depthTest=false;
  const s1=new T3.Mesh(new T3.CylinderGeometry(0.004,0.004,1,4),strM), s2=s1.clone(); bow.add(s1); bow.add(s2);
  const arrow=new T3.Group(); const shaft=new T3.Mesh(new T3.CylinderGeometry(0.008,0.008,0.82,6).rotateX(Math.PI/2),vmMat('#d9c08a')); shaft.position.z=-0.41; arrow.add(shaft);
  const head=new T3.Mesh(new T3.ConeGeometry(0.02,0.07,3).rotateX(-Math.PI/2),vmMat('#9aa0a4')); head.position.z=-0.85; arrow.add(head);
  const fl1=new T3.Mesh(new T3.BoxGeometry(0.002,0.03,0.09),vmMat('#8e2f22')); fl1.position.z=-0.05; arrow.add(fl1); const fl2=fl1.clone(); fl2.rotation.z=Math.PI/2; arrow.add(fl2);
  bow.add(arrow);
  const rhand=new T3.Mesh(new T3.BoxGeometry(0.035,0.05,0.045),vmMat('#5a3a22')); bow.add(rhand);
  bow.traverse(o=>{ if(o.isMesh) o.renderOrder=999; });
  g.add(bow); g.position.set(-0.08,-0.05,-0.7); g.scale.setScalar(0.75); bow.rotation.z=0.18;
  Object.assign(VM,{bow,s1,s2,arrow,rhand,r,headM:head});
})();
function updateViewModel(dt,k){
  const r=VM.r, pull=0.06+0.3*k, nz=pull; // nock point moves toward the eye (+z)
  const t=G.clock, sway=(1-k*0.7)*0.006;
  const f=Math.tan(camera.fov*Math.PI/360)/Math.tan(55*Math.PI/360); // keep the bow the same size on screen while the view zooms
  VM.g.scale.setScalar(0.62*f);
  VM.g.position.set((-0.1+Math.sin(t*1.3)*sway)*f,(-0.1+Math.sin(t*2.1)*sway-(P.speed>0.5?Math.abs(Math.sin(t*9))*0.01:0))*f,-0.72+0.04*k);
  const top=new V(0,r,0), bot=new V(0,-r,0), nock=new V(0,0,nz);
  const setStr=(m,a,b)=>{ const mid=a.clone().add(b).multiplyScalar(0.5), d=b.clone().sub(a); m.position.copy(mid); m.scale.set(1,d.length(),1); m.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize()); };
  setStr(VM.s1,top,nock); setStr(VM.s2,nock,bot);
  const showArrow=P.drawing||(G.arch.arrows>0&&P.shootPose<=0);
  VM.arrow.visible=showArrow; VM.arrow.position.set(0,0,nz); VM.rhand.position.set(0.0,-0.02,nz+0.04); VM.rhand.visible=P.drawing;
  VM.headM.material.color.set(P.arrowLvl===2?'#c98a3a':'#9aa0a4');
}
