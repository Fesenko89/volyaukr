/* ================= Main loop ================= */
let last=performance.now();
const grazers=campNPC.filter(n=>n.grazeHorse).map(n=>n.grazeHorse);
const _sd=new V(), _sr=new V(), _su=new V(), _ss=new V();
function frame(now){
  requestAnimationFrame(frame);
  TOPK.raw=(now-last)/1000; const real=clamp(TOPK.raw,0,0.05); last=now; G.clock+=real;
  let dt=real;
  if(G.state==='play'){
    if(G.hitstop>0){ G.hitstop-=real; dt*=0.08; } else if(G.slow>0){ G.slow-=real; dt*=0.4; }
    dt*=FEAT.timeScale(real);
    G.time+=dt;
    updatePlayer(dt);
    for(let i=ents.length-1;i>=0;i--){ const e=ents[i]; if(!e) continue; if(e.asleep){ e.root.visible=false; continue; } if(!e.riding&&e.kind!=='scy'&&!e.dead){ const far=Math.hypot(e.pos.x-camera.position.x,e.pos.z-camera.position.z)>DIET.entFar; e.root.visible=!far; if(far) continue; } updateEnt(e,dt); }
    separate(); updateProjectiles(dt); updateHerd(dt); updateLostCattle(dt); updatePhases(dt); updateJourney(dt); updateRace(dt); updateLostKid(dt); updatePlaques(dt); updateNight(dt); updateInteract(dt);
    updateTrial(dt); FEAT.update(dt,real);
    if(G.endT>=0){ G.endT-=real; if(G.endT<0){ G.endT=-1; showWin(); } }
    if(bannerTimer>0){ bannerTimer-=real; if(bannerTimer<=0) ui.banner.classList.remove('on'); }
    updateSay(real); updateHUD();
  } else if(G.state==='title'){
    P.h.root.position.copy(P.pos); P.h.root.rotation.y=P.heading; applyPose(P.h,basePose(),real); updateFreeHorse(real);
  }
  if(G.state==='play'||G.state==='title'){ const cx=camera.position.x, cz=camera.position.z; const camNear=inLand(cx)||Math.hypot(CAMP.x-cx,CAMP.z-cz)<190; if(camNear){ for(const g of grazers) animHorse(g,real,0,true); updateDogs(real); } updateFlock(real); updateCows(real); updateSaigas(real); updateTarpans(real); }
  if(G.state==='title'){ for(let i=ents.length-1;i>=0;i--){ const e=ents[i]; if(e&&(e.kind==='npc'||e.kind==='kid'||e.kind==='elder'||e.kind==='scy')){ const far=Math.hypot(e.pos.x-camera.position.x,e.pos.z-camera.position.z)>DIET.entFar; e.root.visible=!far; if(!far) updateEnt(e,real); } } updateProjectiles(real); }
  WIND_T.value=G.clock; CLOUD_OFF.value.x+=WIND_DIR.x*real*0.024; CLOUD_OFF.value.y+=WIND_DIR.z*real*0.024; windMotes(real); updateTOD(real); updateMusic(real); FEAT.post(real);
  updateFires(real,G.clock); sparks.update(real); smoke.update(real);
  updateCamera(real);
  GRASS_UPDATE(camera.position.x,camera.position.z); WISPY_UPDATE(camera.position.x,camera.position.z); if(RIDGE) RIDGE.position.set(camera.position.x,0,camera.position.z);
  sky.position.copy(camera.position); sunSprite.position.copy(camera.position).addScaledVector(SUN_DIR,330);
  { const src=G.cine?G.cine.look:P.pos, d=_sd.copy(SUN_OFF).normalize(), r=_sr.set(0,1,0).cross(d).normalize(), u=_su.copy(d).cross(r), tx=(sun.shadow.camera.right*2)/sun.shadow.mapSize.x;
    const ra=Math.round((src.x*r.x+src.y*r.y+src.z*r.z)/tx)*tx, ua=Math.round((src.x*u.x+src.y*u.y+src.z*u.z)/tx)*tx, da=src.x*d.x+src.y*d.y+src.z*d.z;
    _ss.set(r.x*ra+u.x*ua+d.x*da, r.y*ra+u.y*ua+d.y*da, r.z*ra+u.z*ua+d.z*da); sun.position.copy(_ss).add(SUN_OFF); sun.target.position.copy(_ss); }
  qualityTick(real);
  if(!renderer.shadowMap.autoUpdate){ QUAL.shF=((QUAL.shF||0)+1)%(QUAL.shEvery||1); if(!QUAL.shF) renderer.shadowMap.needsUpdate=true; }
  if(!CTX_LOST&&!window.__NORENDER&&!filmCover()){ if(composer&&!DIET.weak) composer.render(); else renderer.render(scene,camera); }
}
/* ======================================================================
   FEATURES PACK: steppe flowers, live weather, combat effects, world sounds,
   living camp, legends & the blood oath, voices, melee duels, mounted archery
   ====================================================================== */
const FEAT={};
const _fr=s=>()=>{ s=(Math.imul(s,1664525)+1013904223)|0; return (s>>>0)/4294967296; };

