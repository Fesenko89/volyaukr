/* ================= Input ================= */
const keys={}, mouse={x:0,y:0,t:-1e9};
let actHeld=false, actPressed=-9, gallopTouch=false;
window.addEventListener('keydown',e=>{
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  if(e.code==='Escape'&&performance.now()-(CAM.unlockT||0)<400) return;
  if(e.code==='Escape'||e.code==='KeyP'){ if(G.state==='play') pause(); else if(G.state==='paused') resume(); return; }
  if(G.state==='choice'){ if(e.code==='Digit1') choose(0); else if(e.code==='Digit2') choose(1); else if(e.code==='Digit3') choose(2); return; }
  if(G.state!=='play'||e.repeat){ keys[e.code]=true; return; }
  keys[e.code]=true;
  if(e.code==='KeyR'){ toggleHorse(); return; }
  if(e.code==='KeyQ'){ if(!e.repeat) toggleArcher(); } else if(e.code==='Space') doJump(); else if(e.code==='KeyJ') FEAT.atkDown(); else if(e.code==='KeyK') FEAT.blockDown(); else if(e.code==='KeyC') FEAT.dodge(); else if(e.code==='KeyG'){ if(FEAT.bash) FEAT.bash(); } else if(e.code==='Enter'){ if(FEAT.rematch) FEAT.rematch(); } else if(e.code==='KeyE'||e.code==='KeyF'){ actHeld=true; actPressed=G.time; }
});
window.addEventListener('keyup',e=>{ keys[e.code]=false; if(e.code==='KeyJ') FEAT.atkUp(); if(e.code==='KeyK') FEAT.blockUp(); if(e.code==='KeyE'||e.code==='KeyF') actHeld=false; });
window.addEventListener('blur',()=>{ for(const k in keys) keys[k]=false; actHeld=false; if(P.drawing) bowUp(); if(G.state==='play') pause(); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&G.state==='play') pause(); });
canvas.addEventListener('contextmenu',e=>e.preventDefault());
/* RPG orbit camera: mouse look via pointer lock, arrows as fallback, finger drag on touch */
const CAM={fpPitch:0.05,fpBlend:0,yaw:Math.PI,pitch:0.38,lastInput:-1e9,locked:false,soft:0,pos:new V(),look:new V(),init:false,mode:'follow'};
function lockMouse(){ if(isTouch||document.pointerLockElement===canvas||!canvas.requestPointerLock) return; try{ const r=canvas.requestPointerLock(); if(r&&r.catch) r.catch(()=>{}); }catch(err){} }
function unlockMouse(){ if(document.pointerLockElement&&document.exitPointerLock) document.exitPointerLock(); }
document.addEventListener('pointerlockchange',()=>{ CAM.locked=document.pointerLockElement===canvas; if(!CAM.locked){ CAM.unlockT=performance.now(); if(G.state==='play') pause(); } });
canvas.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'){ if(G.state==='play'&&dragTouch.id===null){ dragTouch.id=e.pointerId; dragTouch.x=e.clientX; dragTouch.y=e.clientY; } return; }
  if(G.state!=='play') return;
  if(!CAM.locked){ lockMouse(); }
  if(e.button===0){ if(P.archer||contestAim()) bowDown(); else FEAT.atkDown(); }
  if(e.button===2) FEAT.blockDown();
});
window.addEventListener('pointerup',e=>{ if(e.pointerType==='mouse'&&e.button===0){ if(P.drawing) bowUp(); else FEAT.atkUp(); } if(e.pointerType==='mouse'&&e.button===2) FEAT.blockUp(); if(e.pointerId===dragTouch.id) dragTouch.id=null; });
window.addEventListener('pointercancel',e=>{ if(e.pointerId===dragTouch.id) dragTouch.id=null; });
const dragTouch={id:null,x:0,y:0};
function turnCam(dx,dy){ CAM.yaw-=dx; CAM.pitch=clamp(CAM.pitch+dy,0.06,1.15); CAM.lastInput=performance.now(); }
document.addEventListener('mousemove',e=>{ if(G.state!=='play'||isTouch) return; if(!CAM.locked){ if(e.movementX||e.movementY){ if(fpMode()){ CAM.yaw-=e.movementX*MSENS*0.003; CAM.fpPitch=clamp(CAM.fpPitch-e.movementY*MSENS*0.0026,-0.35,0.75); CAM.lastInput=performance.now(); } else turnCam(e.movementX*MSENS*0.004,e.movementY*MSENS*0.003); } return; } if(fpMode()){ CAM.yaw-=e.movementX*MSENS*0.0016; CAM.fpPitch=clamp(CAM.fpPitch-e.movementY*MSENS*0.0014,-0.35,0.75); CAM.lastInput=performance.now(); } else turnCam(e.movementX*MSENS*0.0024,e.movementY*MSENS*0.0018); });
canvas.addEventListener('pointermove',e=>{ if(e.pointerType!=='mouse'&&e.pointerId===dragTouch.id&&G.state==='play'&&fpMode()){ CAM.yaw-=(e.clientX-dragTouch.x)*MSENS*0.004; CAM.fpPitch=clamp(CAM.fpPitch-(e.clientY-dragTouch.y)*MSENS*0.003,-0.35,0.75); dragTouch.x=e.clientX; dragTouch.y=e.clientY; return; } if(e.pointerType!=='mouse'&&e.pointerId===dragTouch.id&&G.state==='play'){ turnCam((e.clientX-dragTouch.x)*MSENS*0.006,(e.clientY-dragTouch.y)*MSENS*0.004); dragTouch.x=e.clientX; dragTouch.y=e.clientY; } });
const stick={x:0,y:0,id:null};
(function(){
  const base=$('#stick'), knob=$('#knob');
  const upd=e=>{ const r=base.getBoundingClientRect(); let dx=e.clientX-(r.left+r.width/2), dy=e.clientY-(r.top+r.height/2); const l=Math.hypot(dx,dy), m=50; if(l>m){dx*=m/l;dy*=m/l;} stick.x=dx/m; stick.y=dy/m; knob.style.transform='translate('+dx+'px,'+dy+'px)'; };
  base.addEventListener('pointerdown',e=>{ stick.id=e.pointerId; base.setPointerCapture(e.pointerId); upd(e); e.preventDefault(); });
  base.addEventListener('pointermove',e=>{ if(e.pointerId===stick.id) upd(e); });
  const end=e=>{ if(e.pointerId===stick.id){ stick.id=null; stick.x=stick.y=0; knob.style.transform=''; } };
  base.addEventListener('pointerup',end); base.addEventListener('pointercancel',end);
  document.querySelectorAll('.tbtns button').forEach(b=>{
    b.addEventListener('pointerdown',e=>{ e.preventDefault(); b.setPointerCapture(e.pointerId); if(G.state!=='play') return; const a=b.dataset.a;
      if(a==='bow') bowDown(); else if(a==='strike') strike(); else if(a==='gallop') gallopTouch=true; else if(a==='horse') toggleHorse(); else if(a==='act'){ actHeld=true; actPressed=G.time; } });
    const up=()=>{ const a=b.dataset.a; if(a==='bow') bowUp(); else if(a==='gallop') gallopTouch=false; else if(a==='act') actHeld=false; };
    b.addEventListener('pointerup',up); b.addEventListener('pointercancel',up);
  });
})();
function readMove(){
  let x=(keys.KeyD?1:0)-(keys.KeyA?1:0)+stick.x;
  let z=(keys.KeyS?1:0)-(keys.KeyW?1:0)+stick.y;
  let l=Math.hypot(x,z); if(l>1){x/=l;z/=l;l=1;} if(l<0.12){x=0;z=0;l=0;}
  // camera-relative: W is where the camera looks
  const fx=Math.sin(CAM.yaw), fz=Math.cos(CAM.yaw), rx=-Math.cos(CAM.yaw), rz=Math.sin(CAM.yaw);
  return {x:fx*(-z)+rx*x, z:fz*(-z)+rz*x, len:l};
}
const raycaster=new T3.Raycaster(), groundPlane=new T3.Plane(new V(0,1,0),0), _hit=new V();
function mouseGround(){ groundPlane.constant=-(P.pos.y+1.5); raycaster.setFromCamera({x:(mouse.x/W)*2-1,y:-(mouse.y/H)*2+1},camera); return raycaster.ray.intersectPlane(groundPlane,_hit); }
const mouseActive=()=>!isTouch&&performance.now()-mouse.t<4000;
function autoTarget(maxD){ let best=null,bd=maxD; for(const e of ents){ if(!e.hostile||e.dead) continue; const d=dist2(e.pos,P.pos); if(d<bd){bd=d;best=e;} } return best; }
function leadAngle(t){ const d=dist2(t.pos,P.pos), tt=d/40, sp=t.kind==='rider'?(t.speed||0):0; const tx=t.pos.x+Math.sin(t.facing)*sp*tt, tz=t.pos.z+Math.cos(t.facing)*sp*tt; return Math.atan2(tx-P.pos.x,tz-P.pos.z); }
function aimAngle(){
  if(miniActive()){ // contest: gentle assist toward the active contest target
    const c=[]; const A=G.arch; if(A.round===1) c.push(G.target); if(A.round===2){ const v=CT.dVel||{x:0,z:0}; c.push({x:CT.dummy.position.x+v.x*0.38,z:CT.dummy.position.z+v.z*0.38}); } if(A.round===3) CT.bundles.forEach(b=>{ if(b.live) c.push({x:b.x+b.vx*0.35,z:b.z+b.vz*0.35}); });
    const base=isTouch?P.heading:CAM.yaw; let best=null,bd=isTouch?1.2:0.1; for(const t of c){ const ad=Math.abs(angDiff(base,Math.atan2(t.x-P.pos.x,t.z-P.pos.z))); if(ad<bd){bd=ad;best=t;} }
    if(best) return base+angDiff(base,Math.atan2(best.x-P.pos.x,best.z-P.pos.z))*(isTouch?1:0.6); return base; }
  if(!isTouch){ // aim where the camera looks, with a light assist toward a target near the crosshair
    let best=null,bd=0.2; for(const e of ents){ if(!e.hostile||e.dead) continue; const d=dist2(e.pos,P.pos); if(d>48) continue; const ad=Math.abs(angDiff(CAM.yaw,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z))); if(ad<bd){bd=ad;best=e;} }
    return best?leadAngle(best):CAM.yaw; }
  const t=autoTarget(46);
  if(t){ const d=dist2(t.pos,P.pos), tt=d/40, sp=t.kind==='rider'?(t.speed||0):0; const tx=t.pos.x+Math.sin(t.facing)*sp*tt, tz=t.pos.z+Math.cos(t.facing)*sp*tt; return Math.atan2(tx-P.pos.x,tz-P.pos.z); }
  return P.heading;
}
const drawFull=()=>0.9-P.will*0.003;
function contestAim(){ return !P.mounted&&typeof CT!=='undefined'&&CT.line&&inRing()&&['ready','count','round'].includes(G.arch.state); }
function toggleArcher(){ if(G.state!=='play'||P.dead) return; if(NET.on&&!(NET.lo==='bow')){ toast('Лук є лише у вибраній зброї «Лук і акінак»'); return; } if(G.duelOn){ toast('У двобої тільки акінак'); return; } if(isTouch){ return; } P.archer=!P.archer; if(!P.archer&&P.drawing){ P.drawing=false; aimLine.visible=false; }
  ui.archerTag&&(ui.archerTag.hidden=!P.archer); toast(P.archer?'Режим лучника: ЛКМ натягнути й відпустити, Q вийти':'Меч у руці: ЛКМ удар'); if(P.archer) CAM.fpPitch=0.04; }
function bowDown(){ if(G.state!=='play'||P.dead||P.rearT>0||G.duelOn||(NET.on&&NET.lo!=='bow')) return; if(miniActive()){ if(G.arch.arrows<1){ floatText(P.pos.x,P.pos.y+2.4,P.pos.z,'Стріли скінчились','block'); return; } } else if(P.arrows<1){ flashDeny(ui.ammo); return; } if(!P.drawing){ P.drawing=true; P.drawT=0; sfx.draw(); } }
function bowUp(){
  if(!P.drawing) return; P.drawing=false; aimLine.visible=false;
  const mini=miniActive();
  if(G.state!=='play'||P.dead||(mini?G.arch.arrows<1:P.arrows<1)) return;
  const k=clamp(P.drawT/drawFull(),0,1);
  let a=aimAngle();
  const spread=(1-k)*0.09+(P.fear/100)*0.1; a+=rand(-spread,spread);
  let dmg=lerp(10,30,k);
  const back=Math.abs(angDiff(P.heading,a))>2.0 && P.speed>5;
  if(back){ dmg*=1.5; G.backShots++; floatText(P.pos.x,P.pos.y+3.4,P.pos.z,'Скіфський постріл','heavy'); FEAT.shout(125,'a',0.25,0.06); }
  const dx=Math.sin(a), dz=Math.cos(a);
  const lv2=P.arrowLvl===2; if(lv2) dmg*=1.4;
  if(fpMode()){ const dir=new V(); camera.getWorldDirection(dir); const sp2=(1-k)*0.035; dir.x+=rand(-sp2,sp2); dir.y+=rand(-sp2,sp2); dir.normalize();
    const o=camera.position.clone().addScaledVector(dir,0.7); o.y-=0.08; const spd=lerp(26,50,k)*(lv2&&!mini?1.15:1);
    const bk=!mini&&P.mounted&&P.speed>5&&Math.abs(angDiff(P.heading,CAM.yaw))>2.0; if(bk&&!back){ dmg*=1.5; G.backShots++; floatText(P.pos.x,P.pos.y+3.4,P.pos.z,'Скіфський постріл','heavy'); FEAT.shout(125,'a',0.25,0.06); }
    spawnArrow('player',o.x,o.y,o.z,dir.x,dir.z,spd,dmg,{mini,v3:true,vy:dir.y*spd,grav:3.2,wind:mini?{x:CT.perp.x*(G.arch.wind||0)*6,z:CT.perp.z*(G.arch.wind||0)*6}:null,heavy:k>0.95||bk,pierce:lv2&&!mini?1:0,fromX:P.pos.x,fromZ:P.pos.z,moving:P.speed>4,life:2.6});
    const pr=projectiles[projectiles.length-1]; pr.vx=dir.x*spd; pr.vz=dir.z*spd; if(lv2) pr.g.children[1].material=arrowMats.bronze;
    if(mini) G.arch.arrows--; else P.arrows--; P.shootPose=0.35; P.lastAim=CAM.yaw; sfx.bow(k); return; }
  spawnArrow('player',P.pos.x+dx*1.2,P.pos.y+(P.mounted?2.5:1.5),P.pos.z+dz*1.2,dx,dz,lerp(30,48,k)*(lv2?1.2:1),dmg,{heavy:k>0.95||back,pierce:lv2?1:0,fromX:P.pos.x,fromZ:P.pos.z,moving:P.mounted?P.speed>6:P.speed>4,life:lv2?2.2:1.8,mini});
  if(lv2) projectiles[projectiles.length-1].g.children[1].material=arrowMats.bronze; if(!mini&&FEAT.lowAim) FEAT.lowAim(projectiles[projectiles.length-1]);
  if(mini) G.arch.arrows--; else P.arrows--; P.shootPose=0.25; P.lastAim=a; sfx.bow(k);
}
