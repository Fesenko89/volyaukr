/* =====================================================================================================
   86. STEALTH. One rule for every guard in the game instead of five different ones.
   What a guard sees depends on the light on Argis (the night, a fire, the guard's own torch), on how he moves, on what he hides behind;
   what a guard hears, on the speed and the ground. A guard does not know at once: he stops, turns his head, goes to look, and only then shouts,
   and the shout takes a breath: it can still be stopped. A body left in the open is found. A stone thrown aside leads them away.
   SH.watch: who is on guard now. e.aw 0..1: how sure he is. SH.cover: tall grass where a man bent low cannot be seen.
   ===================================================================================================== */
const SH={watch:[],wt:0,night:0,lit:1,cov:0,noise:0,obs:[],ot:0,cover:[],sites:[],bodies:[],haul:null,act:null,stones:[],toss:null,tossCd:0,say:0,told:{},max:0,ep:null,eyes:new Set()};
const shFree=()=>G.state==='play'&&!P.dead&&!NET.on&&!G.duelOn&&!D.on&&!SCN.on;
const _shd=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

/* ---------- who is watching ---------- */
function shList(){ if(NET.on||G.duelOn) return []; if(SH.ep) return SH.ep.alarm?[]:SH.ep.men.filter(e=>!e.dead&&!e.broken);
  if(G.night&&!NIGHT.alarmed&&!G.alarm) return NIGHT.sentries.filter(e=>!e.dead);
  if(stealth()) return ents.filter(e=>campFoe(e)&&e.camp&&e.kind!=='rider'); return []; }

/* ---------- light, cover, noise ---------- */
function shLight(x,z,e){ let l=1-0.64*SH.night; for(const f of fires){ if(!f.g.visible) continue; const R=5+7*Math.min(1,f.scale*1.4), d=Math.hypot(f.x-x,f.z-z); if(d<R) l+=0.75*(1-d/R); } for(const w of SH.watch){ if(!w.torch||w.dead) continue; const d=Math.hypot(w.pos.x-x,w.pos.z-z); if(d<6.5) l+=0.55*(1-d/6.5); } return Math.min(1,l); }
function shCover(x,z){ for(const c of SH.cover){ const dx=x-c.x, dz=z-c.z; if(dx*dx+dz*dz<c.r*c.r) return 1; } return 0; }
/* what stands between two places: wagons, trees, big stones. The list is made anew a few times a second, only of what is near */
function shNear(){ const L=SH.obs; L.length=0; for(const o of obstacles){ if(o.r<0.62||o.np&&o.r<1||o.ghost||Math.abs(o.x-P.pos.x)>34||Math.abs(o.z-P.pos.z)>34) continue; L.push(o); } }
function shHid(a,b){ if(FR.on) return forHid(a,b); const dx=b.x-a.x, dz=b.z-a.z, L=Math.hypot(dx,dz)||1; for(const o of SH.obs){ const t=((o.x-a.x)*dx+(o.z-a.z)*dz)/L; if(t<0.6||t>L-0.25) continue; if(Math.abs((o.x-a.x)*dz-(o.z-a.z)*dx)/L<Math.max(0.35,o.r*0.86)) return true; } return false; }
/* a sound at a place: everybody within r turns to it. how: 1 goes and looks, less only listens */
function shNoise(x,z,r,how,src){ for(const e of SH.watch){ if(e.dead||e.state==='shout') continue; const d=Math.hypot(e.pos.x-x,e.pos.z-z); if(d>r) continue; const k=1-0.55*d/r; if(src==='stone'){ e.fooled=(e.fooled||0)+1; if(e.fooled>3){ e.aw=Math.min(0.97,Math.max(e.aw,0.72)); shSend(e,P.pos.x+rand(-3,3),P.pos.z+rand(-3,3)); shSay(e,'known'); continue; } }
    e.aw=Math.min(0.95,Math.max(e.aw||0,(how||0.5)*k+0.16)); e.lp={x:x+rand(-1,1)*d*0.08,z:z+rand(-1,1)*d*0.08}; e.quiet=0; if(e.aw>=0.5) shSend(e,e.lp.x,e.lp.z); } }
const SH_SAY={who:()=>[LINE('stealth.vartovyi.01'),LINE('stealth.vartovyi.02')],go:()=>[LINE('stealth.vartovyi.03'),LINE('stealth.vartovyi.04')],none:()=>[LINE('stealth.vartovyi.05'),LINE('stealth.vartovyi.06')],body:()=>[LINE('stealth.vartovyi.07')],cry:()=>[LINE('stealth.vartovyi.08'),LINE('stealth.vartovyi.09')],known:()=>[LINE('stealth.vartovyi.10')]};
function shSay(e,k){ const t=G.clock; if(t<SH.say&&k!=='cry'&&k!=='body') return; if(_shd(e.pos,P.pos)>38) return; SH.say=t+2.6; const L=SH_SAY[k](); bark('Вартовий',L[(Math.random()*L.length)|0],2.2); }

/* ---------- what one guard makes of Argis in this moment: the rate his certainty grows, per second ---------- */
function shSense(e,o){ const dx=P.pos.x-e.pos.x, dz=P.pos.z-e.pos.z, d=Math.hypot(dx,dz)||0.01; e.sees=false; if(d>60) return 0; const a=Math.abs(angDiff(e.facing+(e.lookY||0),Math.atan2(dx,dz)));
  const low=P.sneak&&!P.mounted, inG=SH.cov>0, R=(o&&o.R||27)*SH.lit*(P.mounted?1.55:low?0.44:1)*(P.speed<0.3?0.72:P.speed>4.2?1.3:1)*(inG?(low?0.16:0.62):1)*(RAIN.wet>0.4?0.8:1);
  let r=0; if(d<Math.max(R,low?1.5:2.6)&&(a<0.72||a<1.3&&d<R*0.5||d<1.0)&&!shHid(e.pos,P.pos)){ const k=clamp(1-d/Math.max(R,0.1),0,1); r=(0.22+2.1*k*k)*(a<0.72?1:0.55); if(d<2.2&&a<1.3&&!(inG&&low)) r+=2.4; e.sees=true; }
  if(!r&&d<SH.noise){ r=0.16+0.5*(1-d/SH.noise); }
  return r; }
/* the ones who are not soldiers at a post (the Neuri by their fire, riders on the road): only the looking, without the walking */
function shEye(e,dt,o){ const r=shSense(e,o); if(e.aw===undefined) e.aw=0; e.aw=clamp(e.aw+(r>0?r*(o.k||1):-0.16)*dt,0,1); SH.eyes.add(e); return e.aw; }
function shSend(e,x,z){ e.lp={x,z}; if(e.state!=='check'&&e.state!=='shout'){ e.state='check'; e.t=0; e.ct=0; } }

/* ---------- a guard ---------- */
function shGuard(e,dt){ const p=basePose(); e.flash=Math.max(0,e.flash-dt*7); e.t+=dt; e.cd-=dt; if(e.ring) e.ring.visible=false; if(e.aw===undefined) e.aw=0; if(!e.wps) e.wps=[{x:e.post.x,z:e.post.z}]; if(e.wi===undefined) e.wi=0;
  let mx=0, mz=0, sp=0, want=null; e.lookY=0;
  const r=G.endT>=0||P.dead||G.talk?0:shSense(e,e.shO); if(r>0){ e.quiet=0; if(e.sees||e.aw<0.62){ e.aw=Math.min(1,e.aw+r*dt); } if(e.sees||!e.lp||e.state!=='check') e.lp={x:P.pos.x,z:P.pos.z}; else if(e.aw>0.5) e.lp={x:P.pos.x,z:P.pos.z}; } else { e.quiet=(e.quiet||0)+dt; if(e.quiet>1.1&&e.state!=='check'&&e.state!=='shout') e.aw=Math.max(e.wary||0,e.aw-dt*0.13); }
  /* a man lying where he should be standing */
  if(e.state!=='shout'&&(e.bt=(e.bt||rand(0,0.4))-dt)<=0){ e.bt=0.35; for(const b of SH.bodies){ if(b.seen||b===SH.haul&&false||b.t<2.2||b.hid) continue; const dx=b.pos.x-e.pos.x, dz=b.pos.z-e.pos.z, d=Math.hypot(dx,dz); if(d>4+9*shLight(b.pos.x,b.pos.z)||Math.abs(angDiff(e.facing,Math.atan2(dx,dz)))>1.1||shHid(e.pos,b.pos)) continue; e.found=b; b.seen=true; e.aw=Math.max(e.aw,0.7); shSend(e,b.pos.x,b.pos.z); break; } }
  if(e.aw>=1&&e.state!=='shout'){ e.state='shout'; e.t=0; e.shoutT=e.found?0.5:0.85; }
  if(e.state==='shout'){ want=Math.atan2(e.lp.x-e.pos.x,e.lp.z-e.pos.z); const k=clamp(e.t/e.shoutT,0,1); p.aLx=lerp(-1.25,-2.5,k); p.ux=-0.12*k; p.hx=-0.2*k; if(e.t>=e.shoutT){ shSay(e,'cry'); shAlarm(e); } }
  else if(e.state==='check'){ const fx=e.lp.x-e.pos.x, fz=e.lp.z-e.pos.z, l=Math.hypot(fx,fz); want=Math.atan2(fx,fz); p.aLx=-1.75; p.aLz=0.35;
    if(e.t<0.7){ if(!e.asked){ e.asked=true; shSay(e,'go'); } } else if(l>(e.found?1.7:1.5)&&e.ct<14){ e.ct+=dt; const w=steerRound(e,fx/l,fz/l,l,dt); mx=w.x; mz=w.z; sp=e.found||e.aw>0.8?2.3:1.35; want=Math.atan2(mx,mz); e.lt=0; }
    else { if(e.found){ shSay(e,'body'); e.found=null; e.aw=1; } e.lt=(e.lt||0)+dt; want=null; e.facing+=Math.cos(e.lt*1.5)*dt*1.25; e.lookY=0.5*Math.sin(e.lt*2.1); p.hy=e.lookY; if(e.lt>4.6&&!e.sees){ shSay(e,'none'); e.state='patrol'; e.asked=false; e.aw=Math.min(e.aw,0.3); e.wary=0.12; e.lt=0; } } }
  else if(e.aw>0.62){ shSend(e,e.lp.x,e.lp.z); }
  else if(e.aw>0.28){ if(e.state!=='turn'){ e.state='turn'; e.t=0; shSay(e,'who'); } want=Math.atan2(e.lp.x-e.pos.x,e.lp.z-e.pos.z); p.aLx=-1.55; }
  else { if(e.state==='turn') e.state='patrol'; const w=e.wps[e.wi%e.wps.length], fx=w.x-e.pos.x, fz=w.z-e.pos.z, l=Math.hypot(fx,fz), alone=e.wps.length<2;
    if(e.state==='look'){ e.lookY=0.75*Math.sin(e.t*1.25); p.hy=e.lookY; if(alone) want=e.baseFacing; else e.facing+=Math.sin(e.t*1.1)*dt*0.5; if(e.t>(e.rest||3.4)&&(!alone||l>1.2)){ e.state='patrol'; e.wi=(e.wi+1)%e.wps.length; } }
    else if(l<0.75){ e.state='look'; e.t=0; e.rest=rand(2.6,5); } else { e.state='patrol'; const s=steerRound(e,fx/l,fz/l,l,dt); mx=s.x; mz=s.z; sp=1.25; want=Math.atan2(mx,mz); e.lookY=0.3*Math.sin(G.clock*0.9+e.phase0); p.hy=e.lookY; } }
  if(e.sitF!==undefined){ const q=e.wps[0], at=Math.hypot(q.x-e.pos.x,q.z-e.pos.z)<0.8&&(e.state==='patrol'||e.state==='look'||e.state==='turn'&&e.job); e.job=at?'sit':null; if(!at&&e.h.clip&&e.h.clip.camp) e.h.clip=null; }
  if(!e.torch){ p.aLx=e.kind==='spear'?-0.9:0; p.aLz=0.1; }
  if(want!==null) e.facing=turnTo(e.facing,want,(e.state==='patrol'?3:2.3)*dt); if(e.phase0===undefined) e.phase0=e.phase;
  e.goV=sp; if(sp){ e.pos.x+=mx*sp*dt; e.pos.z+=mz*sp*dt; e.phase+=dt*sp*2.2; walkInto(p,e.phase,sp>2?1.1:0.8); }
  e.pos.x+=e.kb.x*dt; e.pos.z+=e.kb.z*dt; e.kb.multiplyScalar(Math.exp(-7*dt)); e.pos.y=floorAt(e.pos.x,e.pos.z); if(FEAT.entPose) FEAT.entPose(e,p,dt); applyPose(e.h,p,dt); e.root.position.copy(e.pos); e.root.rotation.y=e.facing; setFlash(e.h,e.flash*0.9,false); if(e.torch&&e.torch.userData.gl) e.torch.userData.gl.material.opacity=0.75+0.25*Math.sin(G.clock*13+e.phase); }
function shAlarm(e){ for(const m of SH.watch){ m.aw=0; m.state='idle'; m.asked=false; } if(SH.ep){ SH.ep.alarm=true; SH.ep.onAlarm(e); } else if(G.night){ G.sus=1; } else raiseAlarm(); }
/* the old counters inside the camp gave way to the guards themselves; a dog's bark is only a sound for them, but a loud one */
stealthTick=function(dt){ if(!stealth()) return; if(SQ.ord==='lure'){ const m=G.squad.find(e=>e.ord==='lure'); if(m&&(SH.lure=(SH.lure||0)-dt)<=0){ SH.lure=3; shNoise(m.pos.x,m.pos.z,46,0.45); } } susEl.hidden=true; };
{ const _u=updateEnt; updateEnt=function(e,dt){ if(e.body){ shBody(e,dt); return; } if(e.held){ shHeld(e,dt); return; } if(!e.dead&&!e.net&&SH.watch.includes(e)&&!(e.stun>0)&&!e.down){ shGuard(e,dt); return; } return _u(e,dt); }; }

/* ---------- from behind: the hand over the mouth ---------- */
const SZ_T=2.3, SZ_HIT=0.32;
const shBehind=e=>Math.abs(angDiff(e.facing,Math.atan2(P.pos.x-e.pos.x,P.pos.z-e.pos.z)))>1.7;
function shSeize(e){ if(SH.act||SH.haul||P.mounted||e.dead) return; const a=Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z); P.block=false; P.strikeT=-1; P.speed=0; P.drawing=false; aimLine.visible=false; if(!P.sneak) setSneak(true);
  SH.act={k:'seize',e,t:0,a,hit:false,x:P.pos.x,z:P.pos.z,ex:e.pos.x,ez:e.pos.z,f0:e.facing}; e.held=true; e.state='held'; e.aw=0; if(e.ring) e.ring.visible=false; P.h.clip={name:'C_Seize',t:0,ts:1,dur:SZ_T-0.05,hold:false,pure:true,fade:0.16,shad:true}; P.h.restart=true; e.h.clip={name:'C_Seized',t:0,ts:1,dur:1e9,hold:true,pure:true,fade:0.18,at:0}; e.h.restart=true; noise(0.1,300,700,0.7,0.06); }
silentKill=shSeize;
function shHeld(e,dt){ const A=SH.act; if(!A||A.e!==e){ e.held=false; return; } const p=basePose(); if(e.h.clip) e.h.clip.at=Math.min(0.999,A.t/SZ_T); applyPose(e.h,p,dt); e.pos.y=floorAt(e.pos.x,e.pos.z); e.root.position.copy(e.pos); e.root.rotation.y=e.facing; setFlash(e.h,0,false); }
function shActTick(dt){ const A=SH.act; if(!A) return; A.t+=dt; const e=A.e, f=A.t/SZ_T; if(P.dead||!ents.includes(e)){ e.held=false; SH.act=null; if(P.h.clip&&P.h.clip.shad) P.h.clip=null; return; }
  /* he steps in behind the man: both are brought to one line, the distance of the two clips */
  const k=smooth(0,0.14,f), D0=0.47*(P.h.root.scale.x||1); P.heading=turnTo(P.heading,A.a,9*dt); e.facing=turnTo(e.facing,A.a,9*dt); const sx=Math.sin(A.a), cz=Math.cos(A.a); P.pos.x=lerp(A.x,A.ex-sx*D0,k); P.pos.z=lerp(A.z,A.ez-cz*D0,k); const push=0.42*smooth(0.42,0.9,f); e.pos.x=A.ex+sx*push; e.pos.z=A.ez+cz*push; P.speed=0; P.vx=P.vz=0;
  if(!A.hit&&f>=SZ_HIT){ A.hit=true; const tr=e.torch; e.hp=0; e.silent=true; const hn=e.h.clip; killEnt(e); e.h.clip=hn; NIGHT.silent=(NIGHT.silent||0)+1; if(tr){ if(tr.parent) tr.parent.remove(tr); e.torch=null; } G.shake=Math.max(G.shake,0.12); shNoise(e.pos.x,e.pos.z,3.2,0.4); }
  if(f>=0.98){ SH.act=null; e.held=false; shLay(e); } }
function shLay(e){ e.body=true; e.dead=true; e.t=0; e.hid=false; if(e.ring) e.ring.visible=false; if(e.bar) e.bar.hidden=true; if(e.ind) e.ind.hidden=true; if(!SH.bodies.includes(e)) SH.bodies.push(e); }
/* the fallen stay: they can be dragged into the grass, and they can be found */
function shBody(e,dt){ e.deadT+=dt; e.t+=dt; const p=basePose(); if(SH.haul===e){ const s=P.speed; e.pos.x=P.pos.x+Math.sin(P.heading)*0.56; e.pos.z=P.pos.z+Math.cos(P.heading)*0.56; e.facing=P.heading; const c=e.h.clip; if(!c||c.name!=='C_Hauled') e.h.clip={name:'C_Hauled',t:0,ts:1,dur:1e9,hold:true,pure:true,fade:0.3}; e.h.clip.ts=0.25+s; }
  else if(!e.arrowed){ const c=e.h.clip; if(!c||c.name!=='C_Seized') e.h.clip={name:'C_Seized',t:0,ts:1,dur:1e9,hold:true,pure:true,fade:0.45,at:0.999}; else c.at=0.999; }
  else { p.bx=-1.5; }
  if(e.t<6||SH.haul===e||e.arrowed){ applyPose(e.h,p,dt); } e.pos.x+=e.kb.x*dt; e.pos.z+=e.kb.z*dt; e.kb.multiplyScalar(Math.exp(-6*dt)); e.pos.y=floorAt(e.pos.x,e.pos.z); e.root.position.copy(e.pos); e.root.rotation.y=e.facing; setFlash(e.h,0,false); }
function shHaul(e){ if(SH.haul===e){ SH.haul=null; CRA.haul=false; e.hid=shCover(e.pos.x,e.pos.z)>0||shLight(e.pos.x,e.pos.z)<0.4&&SH.obs.some(o=>o.r>1&&_shd(o,e.pos)<o.r+1.2); if(e.hid) toast('Сховано: тут його не знайдуть'); e.t=0; return; } if(P.mounted||SH.act) return; e.seen=false; SH.haul=e; if(!P.sneak) setSneak(true); CRA.haul=true; SH.hd=P.heading=Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z); P.speed=0; if(!SH.told.haul){ SH.told.haul=true; toast('Тягни в траву або за віз. E: опустити'); } }

/* ---------- a stone thrown aside ---------- */
const TOSS_G=new T3.DodecahedronGeometry(0.045,0), TOSS_M=mat('#8a8378');
function shToss(){ if(!shFree()||P.mounted||SH.act||SH.haul||P.strikeT>=0||SH.tossCd>0||SWIM.on||G.talk||G.cine||!canArm()) return false; SH.tossCd=2.2; const yaw=CAM.yaw, d=clamp(15+(CAM.pitch!=null?(0.30-CAM.pitch)*14:0),8,22); P.heading=yaw; SH.toss={t:0,yaw,d}; P.h.clip={name:'C_Toss',t:0,ts:1,dur:0.92,hold:false,pure:true,fade:0.1,shad:true}; P.h.restart=true; return true; }
const canArm=()=>!P.dead&&!(P.drinkT>0);
function shStones(dt){ SH.tossCd-=dt; const T=SH.toss; if(T){ T.t+=dt; P.speed=0; if(T.t>0.44){ SH.toss=null; const m=new T3.Mesh(TOSS_G,TOSS_M); m.castShadow=true; P.h.handR.getWorldPosition(m.position); const tf=0.75+T.d*0.022, x=P.pos.x+Math.sin(T.yaw)*T.d, z=P.pos.z+Math.cos(T.yaw)*T.d, y=groundH(x,z); scene.add(m); SH.stones.push({m,t:0,tf,b:0,vx:(x-m.position.x)/tf,vz:(z-m.position.z)/tf,vy:(y-m.position.y)/tf+4.9*tf}); noise(0.08,900,1600,1,0.05); } }
  for(let i=SH.stones.length-1;i>=0;i--){ const s=SH.stones[i]; s.t+=dt; if(s.b<3){ s.m.position.x+=s.vx*dt; s.m.position.z+=s.vz*dt; s.vy-=9.8*dt; s.m.position.y+=s.vy*dt; s.m.rotation.x+=9*dt; const g=groundH(s.m.position.x,s.m.position.z)+0.03; if(s.m.position.y<g){ s.m.position.y=g; s.b++; if(s.b===1){ const wet=waterDepth(s.m.position.x,s.m.position.z)>0.1; if(wet) splash(s.m.position,4); SPOS=s.m.position; if(!play('thud',0.55,{rate:1.5})) noise(0.08,500,1500,1.4,0.16); SPOS=null; shNoise(s.m.position.x,s.m.position.z,15,0.62,'stone'); } s.vy=Math.abs(s.vy)*0.32; s.vx*=0.45; s.vz*=0.45; } } if(s.t>14){ scene.remove(s.m); SH.stones.splice(i,1); } } }
window.addEventListener('keydown',e=>{ if(e.code==='KeyG'&&!e.repeat&&(P.sneak||SH.watch.length&&!P.mounted)&&G.state==='play'&&!LORE.open){ if(shToss()) e.stopImmediatePropagation(); } },true);
const stoneBtn=document.createElement('button'); stoneBtn.type='button'; stoneBtn.textContent='Камінь'; stoneBtn.style.cssText=sneakBtn.style.cssText.replace('178px','224px'); stoneBtn.hidden=true; stoneBtn.addEventListener('pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); shToss(); }); document.body.appendChild(stoneBtn);

/* ---------- the hero ---------- */
{ const _fm=FEAT.footMove; FEAT.footMove=function(t,dt,run){ if(SH.act||SH.toss) return 0; if(SH.haul){ if(!P.sneak){ shHaul(SH.haul); } else { const v=Math.hypot(P.vx||0,P.vz||0); if(v>0.12) SH.hd=turnTo(SH.hd,Math.atan2(-P.vx,-P.vz),2.6*dt); P.heading=SH.hd; return Math.min(_fm(t,dt,false),0.95); } } let r=_fm(t,dt,run);
    /* behind a man's back the step slows down by itself */
    if(P.sneak&&SH.watch.length){ for(const e of SH.watch) if(!e.dead&&_shd(e.pos,P.pos)<3&&shBehind(e)){ r=Math.min(r,(e.goV||0)+0.95); break; } } return r; };
  const _d=FEAT.dodge; FEAT.dodge=function(){ if(SH.act) return; if(SH.haul) shHaul(SH.haul); return _d.apply(this,arguments); };
  const _a=FEAT.atkDown; FEAT.atkDown=function(){ if(SH.act) return; if(SH.haul){ shHaul(SH.haul); return; } if(shFree()&&!P.mounted&&SH.watch.length&&!P.archer){ const e=SH.watch.find(q=>!q.dead&&_shd(q.pos,P.pos)<2.5&&shBehind(q)&&Math.abs(angDiff(P.heading,Math.atan2(q.pos.x-P.pos.x,q.pos.z-P.pos.z)))<1.2); if(e){ shSeize(e); return; } } return _a.apply(this,arguments); };
  /* an arrow or a blow that a man did not expect */
  const _de=damageEnt; damageEnt=function(e,dmg,fx,fz,src,proj){ if(e&&!e.dead&&src==='player'&&SH.watch.includes(e)&&(e.aw||0)<0.9){ if(e.held) return; const front=e.kind==='spear'&&Math.abs(angDiff(e.facing,Math.atan2(fx-e.pos.x,fz-e.pos.z)))<1.1; if(proj&&!proj.heavy&&!front||proj&&proj.v3&&!front){ e.silent=true; e.hp=0; e.arrowed=true; if(e.torch&&e.torch.parent){ e.torch.parent.remove(e.torch); e.torch=null; } sparkBurst(e.pos.x,e.pos.y+1.5,e.pos.z,5,0.7,0.2,0.12,2); killEnt(e); shLay(e); shNoise(e.pos.x,e.pos.z,7.5,0.55); return; }
      e.aw=1; e.lp={x:P.pos.x,z:P.pos.z}; return _de(e,dmg*2.2,fx,fz,src,proj); } return _de(e,dmg,fx,fz,src,proj); }; }
{ const _i=FEAT.inter; FEAT.inter=function(list){ _i(list); if(SH.act){ list.length=0; return; } if(SH.haul){ list.length=0; list.push({x:P.pos.x,z:P.pos.z,r:2,label:'Опустити тіло',go:()=>shHaul(SH.haul)}); return; } if(P.mounted||P.dead||SCN.on||G.talk) return;
    if(SH.ep) for(const e of SH.watch){ const d=_shd(e.pos,P.pos); if(d<2.5&&shBehind(e)&&!e.sick) list.push({x:e.pos.x,z:e.pos.z,r:2.5,label:'Тихо зняти вартового',go:()=>shSeize(e)}); }
    if(SH.watch.length) for(const b of SH.bodies) if(!b.hid&&b.t>0.6&&_shd(b.pos,P.pos)<2.1) list.push({x:b.pos.x,z:b.pos.z,r:2.1,label:'Відтягти тіло',go:()=>shHaul(b)}); }; }
{ const _r=respawn; respawn=function(){ SH.act=null; SH.toss=null; if(SH.haul){ SH.haul=null; CRA.haul=false; } for(const e of ents) if(e.aw) { e.aw=0; e.state='patrol'; e.asked=false; } return _r(); }; }

/* ---------- tall feather grass: a place where a man bent low is not seen ---------- */
const TG={geo:null,mat:null,U:{uHero:{value:new T3.Vector3(0,-99,0)}}};
function tgGeo(){ if(TG.geo) return TG.geo; const P0=[],N=[],C=[],I=[], r=mulberry(911), c=new T3.Color(), base=new T3.Color('#4c4a24'), mid=new T3.Color('#8c8347'), tip=new T3.Color('#d3c79a'); for(let b=0;b<15;b++){ const a=r()*TAU, d=Math.sqrt(r())*0.27, x0=Math.sin(a)*d, z0=Math.cos(a)*d, h=0.78+r()*0.62, ln=(0.10+r()*0.30), la=a+(r()-0.5)*1.6, w=0.009+r()*0.008, wa=r()*TAU, plume=r()<0.4, S=4, o=P0.length/3;
    for(let j=0;j<=S;j++){ const v=j/S, y=h*v*(1-0.10*v*v), out=ln*v*v, ww=w*(plume&&j===S-1?1.9:j===S?0.15:1-0.55*v); c.copy(base).lerp(mid,Math.min(1,v*1.7)).lerp(tip,plume?Math.max(0,v-0.55)*1.9:Math.max(0,v-0.7)*0.8); for(const s of [-1,1]){ P0.push(x0+Math.sin(la)*out+Math.sin(wa)*ww*s,y,z0+Math.cos(la)*out+Math.cos(wa)*ww*s); N.push(0.25*Math.sin(la),0.95,0.25*Math.cos(la)); C.push(c.r,c.g,c.b); } } for(let j=0;j<S;j++){ const q=o+j*2; I.push(q,q+1,q+2,q+1,q+3,q+2); } }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(P0,3)); g.setAttribute('normal',new T3.Float32BufferAttribute(N,3)); g.setAttribute('color',new T3.Float32BufferAttribute(C,3)); g.setIndex(I); TG.geo=g;
  const m=TG.mat=new T3.MeshLambertMaterial({vertexColors:true,side:T3.DoubleSide}); m.onBeforeCompile=sh=>{ sh.uniforms.uHero=TG.U.uHero; sh.uniforms.uWindT=WIND_T; sh.uniforms.uStorm=STORM_U; sh.vertexShader='uniform vec3 uHero; uniform float uWindT; uniform float uStorm;\n'+sh.vertexShader.replace('#include <project_vertex>',`vec4 mvPosition=instanceMatrix*vec4(transformed,1.0); { float hh=transformed.y*transformed.y; float w=sin(uWindT*1.9+mvPosition.x*0.35+mvPosition.z*0.22)+0.5*sin(uWindT*4.3+mvPosition.x*1.7); mvPosition.xz+=vec2(0.86,0.5)*w*(0.05+0.13*uStorm)*hh;
    vec2 dh=mvPosition.xz-uHero.xz; float L=length(dh)+0.001; float k=(1.0-smoothstep(0.15,0.85,L))*step(uHero.y-1.5,mvPosition.y); mvPosition.xz+=dh/L*k*0.42*transformed.y; mvPosition.y-=k*0.30*transformed.y; }
    mvPosition=modelViewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;`); }; return g; }
/* L: [x,z,r]; returns a handle: on(true/false) */
function tgSite(L,seed){ const g=tgGeo(), r=mulberry(seed||5), M=new T3.Matrix4(), Q=new T3.Quaternion(), U=new V(0,1,0), S=new V(), W=new V(), mats=[], c=new T3.Color(), cols=[], K=LITE||isTouch?0.55:1; for(const [x,z,R] of L){ const n=Math.round(R*R*5.2*K); for(let i=0;i<n;i++){ const a=r()*TAU, d=R*1.06*Math.sqrt(r()), px=x+Math.sin(a)*d, pz=z+Math.cos(a)*d; if(obstacles.some(o=>o.r<4&&Math.hypot(o.x-px,o.z-pz)<o.r*0.8)) continue; const s=(1.02-0.34*Math.pow(d/R,3))*(0.85+r()*0.3); Q.setFromAxisAngle(U,r()*TAU); mats.push(new T3.Matrix4().compose(W.set(px,groundH(px,pz)-0.03,pz),Q,S.set(s,s,s))); c.setHSL(0.13+r()*0.03,0.16+r()*0.12,0.78+r()*0.2); cols.push(c.r,c.g,c.b); } }
  const m=new T3.InstancedMesh(g,TG.mat,mats.length); mats.forEach((q,i)=>m.setMatrixAt(i,q)); m.instanceColor=new T3.InstancedBufferAttribute(new Float32Array(cols),3); m.computeBoundingSphere(); m.receiveShadow=true; m.visible=false; m.userData.landmark=true; scene.add(m); const cv=L.map(q=>({x:q[0],z:q[1],r:q[2]}));
  const site={m,cv,shown:false,on(v){ if(site.shown===v) return; site.shown=m.visible=v; if(v) SH.cover.push(...cv); else SH.cover=SH.cover.filter(q=>!cv.includes(q)); }}; SH.sites.push(site); return site; }
/* the grass round the Persian camp and the horse lines, and round the wagons of the starless night. Made when first needed */
const TGS={}; function tgWant(k,on,make){ if(on&&!TGS[k]) TGS[k]=tgSite(make(),k.length*37+11); if(TGS[k]) TGS[k].on(!!on); }
const tgRing=(c,L)=>L.map(([a,b,r])=>[c.x+a,c.z+b,r]);
function tgTick(){ const raid=G.phase==='raid'&&PLAN.k===1||G.night&&!OR.on&&!SH.ep;
  tgWant('horses',raid,()=>tgRing(PL,[[-3,22,3.6],[-20,14,3.2],[-24,-2,3],[-13,-17,2.8],[8,17,2.6],[1,-19,2.6],[20,-9,2.4]]));
  tgWant('camp',raid,()=>tgRing(PCAMP,[[-22,30,3.4],[-6,34,3.2],[14,32,3.2],[30,18,3],[33,-6,3],[-14,20,2.4],[9,19,2.3],[26,-22,2.8]]));
  tgWant('ring',NB.on&&OR.on,()=>tgRing(NC,[[-13,24,3.2],[8,26,3],[17,16,2.8],[-18,12,2.8],[19,-3,2.6],[-17,-7,2.6],[3,20.6,2.2]])); }

/* ---------- what the player sees of it: thin arcs that point at the one who is looking, and one quiet word ---------- */
const shUI=(()=>{ const s=document.createElement('style'); s.textContent='#shArc{position:fixed;left:50%;top:50%;width:300px;height:300px;margin:-150px 0 0 -150px;pointer-events:none;z-index:5;overflow:visible}#shArc path{fill:none;stroke-linecap:round;filter:drop-shadow(0 1px 2px rgba(0,0,0,.7))}#shWord{position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:5;pointer-events:none;font:600 13px/1.2 var(--body);letter-spacing:.03em;color:#efe2c4;text-shadow:0 1px 4px #000;opacity:0;transition:opacity .4s}#shWord.on{opacity:.85}#shWord::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:8px;background:var(--c,#7f9a6a);box-shadow:0 0 0 1px rgba(0,0,0,.4)}'; document.head.appendChild(s);
  const v=document.createElementNS('http://www.w3.org/2000/svg','svg'); v.id='shArc'; v.setAttribute('viewBox','-150 -150 300 300'); v.setAttribute('aria-hidden','true'); const R=128, W=0.30, q=a=>(Math.sin(a)*R).toFixed(1)+' '+(-Math.cos(a)*R).toFixed(1), d='M'+q(-W)+'A'+R+' '+R+' 0 0 1 '+q(W), len=2*W*R, A=[]; for(let i=0;i<4;i++){ const g=document.createElementNS(v.namespaceURI,'g'), a=document.createElementNS(v.namespaceURI,'path'), b=a.cloneNode(); for(const [o,w,c] of [[a,3,'rgba(240,226,196,.28)'],[b,4.5,'#f2c65c']]){ o.setAttribute('d',d); o.setAttribute('stroke-width',w); o.setAttribute('stroke',c); g.appendChild(o); } b.style.strokeDasharray='0 '+len; g.style.display='none'; v.appendChild(g); A.push({g,b,on:false}); } document.body.appendChild(v);
  const w=document.createElement('div'); w.id='shWord'; w.setAttribute('role','status'); document.body.appendChild(w); return {A,len,w,t:''}; })();
const shAll=()=>{ const L=SH.watch.concat([...SH.eyes]); if(G.night&&!SH.ep&&!NIGHT.alarmed&&G.sus>0.06&&SH.watch.length){ const D0=(OR.on?[NB.dog]:NIGHT.dogs).filter(d=>d&&d.pos).sort((a,b)=>_shd(a.pos,P.pos)-_shd(b.pos,P.pos))[0]; if(D0) L.push({pos:D0.pos,aw:G.sus}); } return L; };
function shHud(){ const act=G.state==='play'&&!SCN.on&&!G.talk, L=act&&(SH.watch.length||SH.eyes.size)?shAll().filter(e=>!e.dead&&!e.held&&(e.aw||0)>0.05).sort((a,b)=>b.aw-a.aw).slice(0,4):[]; shUI.A.forEach((q,i)=>{ const e=L[i], on=!!e; if(q.on!==on){ q.on=on; q.g.style.display=on?'':'none'; } if(!on) return; const a=-angDiff(CAM.yaw,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)); q.g.setAttribute('transform','rotate('+(a*57.2958).toFixed(1)+')'); const l=shUI.len*Math.min(1,e.aw); q.b.style.strokeDasharray=l.toFixed(1)+' 400'; q.b.style.strokeDashoffset=(-(shUI.len-l)/2).toFixed(1); const c=e.state==='shout'?'#ff4a30':e.aw>0.62?'#e8743a':e.aw>0.28?'#f2c65c':'#efe2c4'; if(q.c!==c){ q.c=c; q.b.setAttribute('stroke',c); } });
  const near=act&&!P.mounted&&!SH.act&&(SH.watch.some(e=>_shd(e.pos,P.pos)<45)||SH.eyes.size>0), seen=near&&(SH.watch.some(e=>e.sees&&e.aw>0.08)||[...SH.eyes].some(e=>e.sees&&e.aw>0.08)), t=!near?'':seen?'Тебе видно':SH.cov&&P.sneak?'Схований у траві':SH.lit<0.5?(P.sneak?'У темряві, пригнувшись':'У темряві'):'На світлі'; if(t!==shUI.t){ shUI.t=t; if(t){ shUI.w.textContent=t; shUI.w.style.setProperty('--c',seen?'#d8523a':SH.cov&&P.sneak?'#7f9a6a':SH.lit<0.5?'#5f7a9a':'#e0b04a'); } shUI.w.classList.toggle('on',!!t); } }

/* ---------- every frame ---------- */
function shTick(dt){ SH.wt-=dt; if(SH.wt<=0){ SH.wt=0.25; SH.watch=shList(); for(const e of SH.eyes) if(!(e.aw>0)||e.dead||!ents.includes(e)||SCN.on||!(FR.st==='watch'||AS.st==='city')) SH.eyes.delete(e); SH.night=clamp(todSample(TOD.cur).night,0,1); shNear(); tgTick(); if(!SH.watch.length&&SH.bodies.length) for(let i=SH.bodies.length-1;i>=0;i--){ const b=SH.bodies[i]; if(!ents.includes(b)){ SH.bodies.splice(i,1); continue; } if(b!==SH.haul&&!(SH.act&&SH.act.e===b)&&_shd(b.pos,P.pos)>70){ SH.bodies.splice(i,1); removeEnt(b); } } }
  if(SH.watch.length||SH.eyes.size||SH.haul||SH.act||FR.st==='watch'||AS.st==='city'){ SH.lit=shLight(P.pos.x,P.pos.z); SH.cov=shCover(P.pos.x,P.pos.z); const v=P.speed, wet=waterDepth(P.pos.x,P.pos.z)>0.08; SH.noise=(P.mounted?(v>10?38:v>2?18:6):v<0.25?0:P.sneak?(v>1.3?2.6:1.3):v>4.2?16:6.5)*(wet&&!P.mounted?1.7:1)*(RAIN.wet>0.4?0.6:1); if(SWIM.on) SH.noise=SWIM.dive?0:P.speed>1.5?7:3; if(P.dodgeT>0) SH.noise=Math.max(SH.noise,9); }
  susEl.style.display=SH.watch.length&&!SH.ep||SH.ep?'none':''; TG.U.uHero.value.copy(P.mounted?HS.pos:P.pos); shActTick(dt); shStones(dt);
  if(SH.watch.length&&!SH.told.first&&!P.mounted&&shFree()&&!sayDone){ SH.told.first=true; toast(isTouch?'«Присісти»: тихий крок. «Камінь»: відвести варту. Дуги показують, хто дивиться':'B: пригнутися. G: кинути камінь. Зі спини E: зняти тихо. Дуги показують, хто дивиться'); }
  /* a dog's bark calls the men */
  if(G.night&&!SH.ep){ const D0=OR.on?[NB.dog]:NIGHT.dogs; for(const d of D0) if(d&&d.barkT>0&&!(d.shT>G.clock)){ d.shT=G.clock+3; shNoise(d.pos.x,d.pos.z,26,0.6); } }
  const sb=isTouch&&SH.watch.length>0&&!P.mounted&&G.state==='play'; if(stoneBtn.hidden===sb) stoneBtn.hidden=!sb; }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); if(G.state==='play') shTick(Math.min(real,0.05)*(G.slow>0?0.5:1)); shHud(); }; }
/* the Black Forest: the same eyes instead of a separate count */
forTick=function(dt){ if(FR.st!=='watch'||SCN.on||G.talk||BOR.busy) return; let m=0; for(const e of FR.men) m=Math.max(m,shEye(e,dt,{R:e.watch?24:17,k:0.8})); FR.sus=m; const q=FQP(0,10.5); if(m>=1){ for(const e of FR.men) e.aw=0; bark('Сивокосий',LINE('forest.syvokosyi.01'),3.4); forMeet(false); } else if(Math.hypot(P.pos.x-q.x,P.pos.z-q.z)<7.5) forMeet(forCount()>=3); };
FEAT.stealth=SH;
