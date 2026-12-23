// ---------- weapon trails ----------
function Trail(col){ const N=16, pos=new Float32Array(N*2*3), colr=new Float32Array(N*2*3), idx=[]; for(let i=0;i<N-1;i++){ const a=i*2; idx.push(a,a+1,a+2, a+1,a+3,a+2); }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.BufferAttribute(pos,3)); g.setAttribute('color',new T3.BufferAttribute(colr,3)); g.setIndex(idx);
  const m=new T3.Mesh(g,new T3.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T3.AdditiveBlending,depthWrite:false,side:T3.DoubleSide,fog:false})); m.frustumCulled=false; m.renderOrder=5; scene.add(m);
  const pts=[]; let live=0; const c0=new T3.Color(col);
  return { push(tip,base,on,col2){ if(on){ pts.unshift([tip.x,tip.y,tip.z,base.x,base.y,base.z]); live=0.25; } else if(pts.length) pts.pop(); if(pts.length>N) pts.length=N; live-=1/60;
      const c=col2?_tc.set(col2):c0; m.visible=pts.length>1;
      for(let i=0;i<N;i++){ const q=pts[Math.min(i,pts.length-1)]||[0,-99,0,0,-99,0], f=pts.length>1?Math.pow(1-i/(N-1),1.6):0; pos.set(q.slice(0,3),i*6); pos.set(q.slice(3,6),i*6+3); colr.set([c.r*f,c.g*f,c.b*f],i*6); colr.set([c.r*f*0.15,c.g*f*0.15,c.b*f*0.15],i*6+3); }
      g.attributes.position.needsUpdate=true; g.attributes.color.needsUpdate=true; } }; }
const _tc=new T3.Color(), _t1=new V(), _t2=new V();
const heroTrail=Trail('#fff2d8'), foeTrail=Trail('#ffd2a0');
FEAT.swingArc=function(){ };   // replaced by the blade trail
function heroBlade(){ const k=curWeapKey(); const o=k==='sagaris'?P.axe:k==='spear'?P.spear:k==='wood'?P.wood:k==='fists'?null:P.sword; if(!o) return null;
  const tip=k==='spear'?[0,0,1.55]:k==='sagaris'?[0.24,-0.68,0]:[0,-0.72,0], base=k==='spear'?[0,0,1.05]:k==='sagaris'?[0,-0.42,0]:[0,-0.14,0]; return {o,tip,base}; }
function foeBlade(e){ if(!e||!e.h||e.dcfg.weapon==='fists') return null; if(!e._wpn){ const ch=e.h.handR.children; e._wpn=ch[ch.length-1]||null; } if(!e._wpn) return null;
  return e.dcfg.key==='persian'?{o:e._wpn,tip:[0,0,2.2],base:[0,0,1.5]}:{o:e._wpn,tip:[0,-0.72,0],base:[0,-0.14,0]}; }
function trailTick(){ const hb=heroBlade(); let on=false;
  if(hb&&!P.mounted&&P.strikeT>=0){ const k=P.strikeT/(P.strikeDur||0.35); on=k>(P.hitK||0.4)*0.55&&k<(P.hitK||0.4)+0.28; }
  if(hb&&on){ try{ hb.o.updateMatrixWorld(true); _t1.set(...hb.tip); hb.o.localToWorld(_t1); _t2.set(...hb.base); hb.o.localToWorld(_t2); heroTrail.push(_t1,_t2,true,P.heavyNow?'#ffb060':'#fff2d8'); }catch(err){ heroTrail.push(null,null,false); } } else heroTrail.push(null,null,false);
  const e=D.on?D.foe:null, fb=foeBlade(e); let fo=false;
  if(fb&&e.cstate==='atk'&&e.atk&&e.atk.stage==='wind'){ fo=e.t>e.atk.wind*0.82+(e.atk.delay||0); } else if(fb&&e.cstate==='recover'&&e.t<0.18) fo=true;
  if(fb&&fo){ try{ fb.o.updateMatrixWorld(true); _t1.set(...fb.tip); fb.o.localToWorld(_t1); _t2.set(...fb.base); fb.o.localToWorld(_t2); foeTrail.push(_t1,_t2,true); }catch(err){ foeTrail.push(null,null,false); } } else foeTrail.push(null,null,false); }
// ---------- impacts: blood, wood chips, dust ----------
FEAT.impact=function(x,y,z,kind,dir){ const n=kind==='crit'?26:kind==='heavy'?16:9;
  if(kind==='wood'){ for(let i=0;i<10;i++) chips.emit(x,y,z,rand(-2.4,2.4)+(dir?dir.x*2:0),rand(0.5,3),rand(-2.4,2.4)+(dir?dir.z*2:0),rand(0.5,1),0.42,0.3,0.18,9); return; }
  if(kind==='dust'){ for(let i=0;i<6;i++) smoke.emit(x+rand(-0.3,0.3),y,z+rand(-0.3,0.3),rand(-0.8,0.8),rand(0.4,1),rand(-0.8,0.8),rand(0.4,0.8),0.82,0.72,0.56,0); return; }
  if(POL.blood&&kind!=='soft'){ for(let i=0;i<n;i++) chips.emit(x,y,z,rand(-2,2)+(dir?dir.x*2.5:0),rand(0.4,2.6),rand(-2,2)+(dir?dir.z*2.5:0),rand(0.35,0.75),0.38,0.04,0.03,10); }
  else for(let i=0;i<6;i++) chips.emit(x,y,z,rand(-1.5,1.5),rand(0.5,2),rand(-1.5,1.5),rand(0.3,0.6),0.85,0.78,0.62,6); };
// ---------- hit reactions: direction and strength ----------
FEAT.react=function(e,fromX,fromZ,str){ const a=Math.atan2(fromX-e.pos.x,fromZ-e.pos.z), side=Math.sign(angDiff(e===P?P.heading:e.facing,a))||1; e.react={t:0.45,str,side}; };
function reactPose(o,p){ const R=o.react; if(!R) return; R.t-=1/60; if(R.t<=0){ o.react=null; return; } const r=Math.sin(R.t/0.45*Math.PI*0.5); p.ux-=0.5*R.str*r; p.bry=(p.bry||0)-R.side*0.55*R.str*r; p.by-=0.1*R.str*r; p.bz-=0.12*R.str*r; }
// ---------- footprints and dust on the sand ----------
const FP_N=200, fpMesh=new T3.InstancedMesh(new T3.CircleGeometry(0.1,8).rotateX(-Math.PI/2),new T3.MeshBasicMaterial({color:'#6a5236',transparent:true,opacity:0.32,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),FP_N);
fpMesh.frustumCulled=false; fpMesh.renderOrder=-3; scene.add(fpMesh); const FP=[]; let fpI=0; const _fo=new T3.Object3D();
for(let i=0;i<FP_N;i++){ _fo.scale.set(0,0,0); _fo.updateMatrix(); fpMesh.setMatrixAt(i,_fo.matrix); }
function footprint(x,z,rot,len){ const i=fpI; fpI=(fpI+1)%FP_N; FP[i]={x,z,rot,len:len||1,t:G.clock}; _fo.position.set(x,groundH(x,z)+(onSand(x,z)?0.1:0.055),z); _fo.rotation.set(0,rot,0); _fo.scale.set(0.9,1,1.7*(len||1)); _fo.updateMatrix(); fpMesh.setMatrixAt(i,_fo.matrix); fpMesh.instanceMatrix.needsUpdate=true; }
function fpFade(){ if((G.clock*4|0)%4) return; let ch=false; for(let i=0;i<FP_N;i++){ const f=FP[i]; if(!f) continue; const age=G.clock-f.t; if(age>24){ const s=Math.max(0,1-(age-24)/8); _fo.position.set(f.x,groundH(f.x,f.z)+(onSand(f.x,f.z)?0.1:0.055),f.z); _fo.rotation.set(0,f.rot,0); _fo.scale.set(0.9*s,1,1.7*f.len*s); _fo.updateMatrix(); fpMesh.setMatrixAt(i,_fo.matrix); ch=true; if(s<=0) FP[i]=null; } } if(ch) fpMesh.instanceMatrix.needsUpdate=true; }
function onSand(x,z){ for(const k in DUELS){ const A=DUELS[k].arena; if(Math.hypot(x-A.x,z-A.z)<A.R+0.4) return true; } return false; }
function stepFx(o,phase,heading,pos,run){ const s=Math.sin(phase); const side=s>0?1:-1; if(o._ss===side) return; o._ss=side; if(!onSand(pos.x,pos.z)) return;
  const px=pos.x+Math.cos(heading)*0.16*side, pz=pos.z-Math.sin(heading)*0.16*side; footprint(px,pz,heading); if(run||Math.random()<0.5) smoke.emit(px,groundH(px,pz)+0.1,pz,rand(-0.4,0.4),rand(0.2,0.6),rand(-0.4,0.4),rand(0.35,0.6),0.84,0.74,0.58,0); }
// ---------- arena light, rim light and dressing ----------
const ARENA_LIGHT=mkPointLight(0xffa860,0,22,1.6); scene.add(ARENA_LIGHT);
function decorArena(c){ const A=c.arena, g=c.ring||new T3.Group(); if(c._decor) return; c._decor=true; const y0=groundH(A.x,A.z);
  const pole=(x,z,h,col)=>{ const m=new T3.Mesh(new T3.CylinderGeometry(0.05,0.06,h,6),mat(col||'#4a3020')); m.position.set(x,groundH(x,z)+h/2,z); m.castShadow=true; g.add(m); obstacles.push({x,z,r:0.2,np:true}); return m; };
  if(c.key==='persian'){ for(let i=0;i<4;i++){ const a=i/4*TAU+0.4, x=A.x+Math.sin(a)*(A.R+1.6), z=A.z+Math.cos(a)*(A.R+1.6); pole(x,z,4.2,'#3a2a1a');
      const fl=new T3.Mesh(new T3.PlaneGeometry(0.9,1.3,4,1),new T3.MeshStandardMaterial({color:i%2?'#8a1e22':'#2a3f8a',side:T3.DoubleSide,roughness:0.9})); fl.position.set(x+0.46,groundH(x,z)+3.5,z); fl.userData.flag=true; fl.userData.ph=i; g.add(fl);
      const sk=new T3.Group(); const cr=new T3.Mesh(new T3.BoxGeometry(0.22,0.24,0.62),mat('#e8e0cc')); sk.add(cr); const sn=new T3.Mesh(new T3.BoxGeometry(0.16,0.12,0.3),mat('#d8d0bc')); sn.position.set(0,-0.08,0.38); sk.add(sn);
      const s2=A.R+3.2, sx=A.x+Math.sin(a+0.39)*s2, sz=A.z+Math.cos(a+0.39)*s2; pole(sx,sz,1.8,'#5a3e26'); sk.position.set(sx,groundH(sx,sz)+1.95,sz); sk.rotation.y=a+Math.PI; g.add(sk); } }
  else if(c.key==='amazon'){ for(let i=0;i<5;i++){ const a=i/5*TAU, x=A.x+Math.sin(a)*(A.R+1.8), z=A.z+Math.cos(a)*(A.R+1.8), y=groundH(x,z);
      for(let k=0;k<3;k++){ const s=new T3.Mesh(new T3.CylinderGeometry(0.16-k*0.02,0.18-k*0.02,0.7,7),mat(['#6a4a2a','#8a5a32','#5a3a22'][k])); s.position.set(x,y+0.35+k*0.72,z); s.castShadow=true; g.add(s); }
      const head=new T3.Mesh(new T3.ConeGeometry(0.2,0.4,6),mat('#c9a227')); head.position.set(x,y+2.45,z); g.add(head);
      const tas=new T3.Mesh(new T3.ConeGeometry(0.12,0.6,6,1,true),new T3.MeshStandardMaterial({color:'#1e1612',side:T3.DoubleSide})); tas.position.set(x,y+1.95,z); tas.rotation.x=Math.PI; tas.userData.flag=true; tas.userData.ph=i; g.add(tas);
      const rb=new T3.Mesh(new T3.PlaneGeometry(0.08,0.9),new T3.MeshStandardMaterial({color:'#c02a2a',side:T3.DoubleSide})); rb.position.set(x+0.18,y+1.8,z); rb.userData.flag=true; rb.userData.ph=i+2; g.add(rb); obstacles.push({x,z,r:0.3,np:true}); } }
  else { // camp rings: wattle fence segments with gaps
    const segs=c.key==='fist'?0:6; for(let i=0;i<segs;i++){ const a0=i/segs*TAU+0.2, a1=a0+TAU/segs*0.62, R=A.R+4.4, st=6;
      for(let k=0;k<=st;k++){ const a=lerp(a0,a1,k/st), x=A.x+Math.sin(a)*R, z=A.z+Math.cos(a)*R; const s=new T3.Mesh(new T3.CylinderGeometry(0.035,0.04,0.95,4),mat('#6a4a2a')); s.position.set(x,groundH(x,z)+0.52,z); g.add(s); }
      for(let k=1;k<=st;k++){ const q0=lerp(a0,a1,(k-1)/st), q1=lerp(a0,a1,k/st), x0=A.x+Math.sin(q0)*R, z0=A.z+Math.cos(q0)*R, x1=A.x+Math.sin(q1)*R, z1=A.z+Math.cos(q1)*R, L=Math.hypot(x1-x0,z1-z0), mx=(x0+x1)/2, mz=(z0+z1)/2;
        for(const hh of [0.38,0.72]){ const b=new T3.Mesh(new T3.CylinderGeometry(0.028,0.028,L+0.06,4).rotateZ(Math.PI/2),mat('#8a6a42')); b.position.set(mx,groundH(mx,mz)+hh,mz); b.rotation.y=Math.atan2(-(z1-z0),x1-x0); g.add(b); } } }
    if(c.key==='veteran'){ const x=A.x-A.R-2.4, z=A.z; const st=new T3.Mesh(new T3.CylinderGeometry(0.32,0.42,2.2,7),mat('#8a8070')); st.position.set(x,groundH(x,z)+1.1,z); st.castShadow=true; g.add(st); const hd=new T3.Mesh(new T3.SphereGeometry(0.34,7,5),mat('#8a8070')); hd.position.set(x,groundH(x,z)+2.4,z); g.add(hd); obstacles.push({x,z,r:0.5}); } }
  if(!c.ring){ scene.add(g); } }
for(const k in DUELS){ const c=DUELS[k]; if(c.ring) decorArena(c); }
{ const _ba=buildArena; buildArena=function(c){ const g=_ba(c); c.ring=g; decorArena(c); return g; }; }
// ---------- swaying braids and belt tassels ----------
function Dangle(parent,x,y,z,n,len,col,thick){ const segs=[]; let par=parent; const m=mat(col);
  for(let i=0;i<n;i++){ const s=new T3.Group(); s.position.set(i?0:x,i?-len:y,i?0:z); const b=new T3.Mesh(new T3.CylinderGeometry(thick*(1-i*0.18),thick*(1-(i+1)*0.18),len,5).translate(0,-len/2,0),m); b.castShadow=true; s.add(b); par.add(s); segs.push(s); par=s; }
  return {segs,ax:0,az:0,vx:0,vz:0}; }
function dangleTick(D2,ownerRoot,dt,prev){ if(!D2) return; const p=ownerRoot.position; let vx=0,vz=0; if(prev.x!==undefined){ vx=(p.x-prev.x)/Math.max(dt,1e-3); vz=(p.z-prev.z)/Math.max(dt,1e-3); } prev.x=p.x; prev.z=p.z;
  const ry=ownerRoot.rotation.y, c=Math.cos(ry), s=Math.sin(ry), fwd=vx*s+vz*c, side=vx*c-vz*s;
  const tx=clamp(fwd*0.09,-0.9,0.9)+Math.sin(G.clock*2.1)*0.05*(1+STORM_U.value*3), tz=clamp(-side*0.09,-0.7,0.7)+Math.sin(G.clock*1.7+1)*0.04;
  D2.vx+=((tx-D2.ax)*40-D2.vx*7)*dt; D2.vz+=((tz-D2.az)*40-D2.vz*7)*dt; D2.ax+=D2.vx*dt; D2.az+=D2.vz*dt;
  D2.segs.forEach((g,i)=>{ g.rotation.x=D2.ax*(i?0.55:1); g.rotation.z=D2.az*(i?0.55:1); }); }
function addDangles(h,hair,belt){ const out={prev:{}}; if(h.real) return out; try{ if(h.headH) out.braid=Dangle(h.headH,0,0.18,-0.2,3,0.2,hair||'#3a2414',0.045); if(h.hipsH) out.tassel=Dangle(h.hipsH,-0.18,-0.05,0.17,2,0.16,belt||'#c9a227',0.02); }catch(err){} return out; }
P.dangles=addDangles(P.h,'#4a2c18','#e0b04a');
for(const k in DUELS){ const e=DUELS[k].foe; if(e&&e.h) e.dangles=addDangles(e.h,'#2a1d14',k==='amazon'?'#c02a2a':'#c9a227'); }
// ---------- battle dirt and shield nicks ----------
function dirtInit(h){ if(h._orig) return; h._orig=(h.mats||[]).map(m=>m&&m.color?m.color.clone():null); h.dirt=0; }
const DUSTC=new T3.Color('#8a7656');
function dirtAdd(h,n){ if(!h||!h.mats) return; dirtInit(h); h.dirt=clamp(h.dirt+n,0,1); h.mats.forEach((m,i)=>{ const o=h._orig[i]; if(o&&m.color) m.color.copy(o).lerp(DUSTC,0.25*h.dirt); }); }
function dirtClear(h){ if(!h||!h._orig) return; h.dirt=0; h.mats.forEach((m,i)=>{ const o=h._orig[i]; if(o&&m.color) m.color.copy(o); }); }
const NICKS=[]; function shieldNick(){ if(NICKS.length>=14) return; const a=rand(0,TAU), r=rand(0.08,0.36); const n=new T3.Mesh(new T3.CircleGeometry(rand(0.03,0.06),5),new T3.MeshBasicMaterial({color:'#3a2a1a',polygonOffset:true,polygonOffsetFactor:-2})); n.position.set(Math.cos(a)*r,Math.sin(a)*r,0.036); n.rotation.z=rand(0,TAU); n.scale.set(rand(1.5,2.6),0.5,1); PSHIELD.children[0].add(n); NICKS.push(n); }
function nicksClear(){ NICKS.forEach(n=>n.parent&&n.parent.remove(n)); NICKS.length=0; }
// ---------- hats knocked off in the last phase ----------
function knockHat(e){ const hh=e.h&&e.h.headH; if(!hh||e._hat) return; const hat=hh.children.find(o=>o.isMesh&&o.geometry&&/Cone|Cylinder|Icosahedron/.test(o.geometry.type)); if(!hat) return;
  const p0=hat.position.clone(), r0=hat.rotation.clone(), s0=hat.scale.clone(); const wp=new V(); hat.getWorldPosition(wp); const ws=new V(); hat.getWorldScale(ws); hh.remove(hat); scene.add(hat); hat.position.copy(wp); hat.scale.copy(ws); e._hat={m:hat,v:new V(rand(-2,2),4,rand(-2,2)),spin:rand(4,8),home:hh,p0,r0,s0}; }
function hatTick(e,dt){ const H=e._hat; if(!H||H.rest) return; H.v.y-=12*dt; H.m.position.addScaledVector(H.v,dt); H.m.rotation.x+=H.spin*dt; const gy=groundH(H.m.position.x,H.m.position.z)+0.15; if(H.m.position.y<gy){ H.m.position.y=gy; H.rest=true; FEAT.impact(H.m.position.x,gy,H.m.position.z,'dust'); } }
function hatBack(e){ const H=e._hat; if(!H) return; scene.remove(H.m); H.home.add(H.m); H.m.position.copy(H.p0); H.m.rotation.copy(H.r0); H.m.scale.copy(H.s0); e._hat=null; }
// ---------- livelier crowd ----------
const THROWN=[];
function crowdThrow(){ if(!D.on||!D.spect.length) return; const s=D.spect[(Math.random()*D.spect.length)|0]; if(!s||s.dead) return; const A=D.cfg.arena;
  const m=new T3.Mesh(Math.random()<0.5?new T3.SphereGeometry(0.09,6,4):new T3.ConeGeometry(0.1,0.22,5),mat(['#c02a2a','#e8c860','#5a8a3a','#e0d0b0'][(Math.random()*4)|0])); m.position.set(s.pos.x,s.pos.y+1.9,s.pos.z); scene.add(m);
  const tx=A.x+rand(-A.R*0.6,A.R*0.6), tz=A.z+rand(-A.R*0.6,A.R*0.6), T=1.1; THROWN.push({m,v:new V((tx-s.pos.x)/T,6,(tz-s.pos.z)/T),t:0}); s.cheerT=1; }
function thrownTick(dt){ for(let i=THROWN.length-1;i>=0;i--){ const o=THROWN[i]; o.t+=dt; if(!o.rest){ o.v.y-=11*dt; o.m.position.addScaledVector(o.v,dt); o.m.rotation.x+=dt*6; const gy=groundH(o.m.position.x,o.m.position.z)+0.08; if(o.m.position.y<gy){ o.m.position.y=gy; o.rest=true; } } if(o.t>14){ scene.remove(o.m); THROWN.splice(i,1); } } }
const _cheer=FJOBS.cheer;
FJOBS.cheer=(e,p,dt,ck,dist)=>{ _cheer(e,p,dt,ck,dist); if(!D.on||!e.arena) return;
  const v=((e.phase*7)|0)%3, t=G.clock+e.phase;
  if(!e.cheerT&&!e.groanT){ if(v===0){ p.aLx=-1.0+Math.sin(t*6)*0.5; p.aRx=-1.0-Math.sin(t*6)*0.5; } else if(v===1&&D.phase>=2){ p.by=Math.abs(Math.sin(t*5))*0.12; p.aRx=-2.6; } else { p.ux=0.25; } }
  // lean in when the opponent is down, step back when a fighter is thrown to the edge
  if(D.foe&&D.foe.cstate==='broken') p.ux=0.45;
  let near=false; for(const f of [P.pos,D.foe&&D.foe.pos]){ if(f&&Math.hypot(f.x-e.pos.x,f.z-e.pos.z)<2.4) near=true; }
  e._back=lerp(e._back||0,near?1.4:0,0.1); { const h0=e._home0||(e._home0={x:e.pos.x,z:e.pos.z}); const A=e.arena, ax=h0.x-A.x, az=h0.z-A.z, al=Math.hypot(ax,az)||1; e.pos.x=h0.x+ax/al*e._back; e.pos.z=h0.z+az/al*e._back; } };
// ---------- cinematic camera extras ----------
D.push=0; let camRollV=0;
FEAT.camRoll=function(){ if(!D.on||P.mounted) { camRollV*=0.85; return camRollV; } const want=P.dodgeT>0?Math.sin(P.dodgeT/0.42*Math.PI)*0.06*(angDiff(CAM.yaw,P.dodgeA)>0?1:-1):0; camRollV=lerp(camRollV,want,0.2); return camRollV; };
const _camDuel=FEAT.camDuel;
FEAT.camDuel=function(){ const r=_camDuel(); if(!r) return r; const e=D.foe; let dm=r.dm*(1-0.08*D.push); if(e&&e.cstate==='atk'&&e.atk&&e.atk.type==='sweep'&&e.atk.stage==='wind') dm*=1.14; r.dm=dm; return r; };
function finaleCam(e){ const c0=e.pos.clone(), a0=Math.atan2(camera.position.x-c0.x,camera.position.z-c0.z); G.slow=Math.max(G.slow,1.6); const F={t:0,dur:2.6};
  G.cine={t:0,dur:2.6,pos:new V(c0.x+Math.sin(a0)*4,c0.y+1.6,c0.z+Math.cos(a0)*4),look:new V(c0.x,c0.y+1.2,c0.z),finale:{c0,a0}}; }
// ---------- hooks into the duel flow ----------
const _champHit=FEAT.champHit;
FEAT.champHit=function(e,dmg,fx,fz,src,proj){ const hp0=e.hp, st0=e.cstate; _champHit(e,dmg,fx,fz,src,proj); const lost=hp0-e.hp;
  if(lost>0){ const heavy=proj&&proj.guardBreak; const dx=e.pos.x-fx, dz=e.pos.z-fz, dl=Math.hypot(dx,dz)||1, dir={x:dx/dl,z:dz/dl};
    FEAT.react(e,fx,fz,heavy?1.1:0.55); FEAT.impact(e.pos.x,e.pos.y+1.4,e.pos.z,e.dcfg.weapon==='fists'||e.dcfg.weapon==='wood'?'soft':heavy?'heavy':'light',dir); dirtAdd(e.h,heavy?0.08:0.04); if(heavy){ D.push=1; } }
  else if(st0!=='evade'&&e.dcfg.shield&&!e.noShield) FEAT.impact(e.pos.x+Math.sin(e.facing)*0.6,e.pos.y+1.3,e.pos.z+Math.cos(e.facing)*0.6,'wood'); };
const _onHurt=FEAT.onHurt;
FEAT.onHurt=function(dmg){ _onHurt(dmg); dirtAdd(P.h,0.05); const f=D.on&&D.foe?D.foe.pos:null; if(f){ FEAT.react(P,f.x,f.z,dmg>=14?1:0.55); P.react.t=0.45; } FEAT.impact(P.pos.x,P.pos.y+1.4,P.pos.z,D.on&&D.cfg&&(D.cfg.weapon==='fists'||D.cfg.weapon==='wood')?'soft':dmg>=14?'heavy':'light'); };
const _duelBlock=FEAT.duelBlock;
FEAT.duelBlock=function(dmg,fx,fz,o){ const r=_duelBlock(dmg,fx,fz,o); if(r){ shieldNick(); const sx=P.pos.x+Math.sin(P.heading)*0.55, sz=P.pos.z+Math.cos(P.heading)*0.55; FEAT.impact(sx,P.pos.y+1.3,sz,'wood',{x:Math.sin(P.heading),z:Math.cos(P.heading)}); } return r; };
const _toPhase=toPhase; toPhase=function(e,n){ _toPhase(e,n); if(n===3&&['persian','veteran','spar','amazon'].includes(e.dcfg.key)) knockHat(e); };
const _foeReset=foeReset; foeReset=function(e){ _foeReset(e); hatBack(e); dirtClear(e.h); e.react=null; };
const _duelWin=duelWin; duelWin=function(e){ _duelWin(e); finaleCam(e); };
const _onKill=FEAT.onKill; FEAT.onKill=function(e){ if(e.champ&&e.dcfg&&e.dcfg.key==='persian') finaleCam(e); _onKill(e); };
const _rest=restAt; restAt=function(b){ _rest(b); setTimeout(()=>{ dirtClear(P.h); nicksClear(); },700); };
// weighty strikes: lean into the blow, dip at impact, follow through; reactions on top
const _footPose=FEAT.footPose;
FEAT.footPose=function(p,dt){ _footPose(p,dt);
  if(P.strikeT>=0&&!P.mounted){ const k=P.strikeT/(P.strikeDur||0.35), hk=P.hitK||0.4, pre=Math.min(1,k/hk), post=k>hk?(k-hk)/(1-hk):0;
    p.bz=(p.bz||0)+0.18*Math.sin(pre*Math.PI/2)*(1-post); p.by=(p.by||0)-0.08*Math.sin(Math.min(1,k)*Math.PI); p.bry=(p.bry||0)+(k<hk?-0.38*Math.sin(pre*Math.PI):0.32*Math.sin(post*Math.PI)); }
  if(P.dodgeT>0) dirtAdd(P.h,0.004);
  reactPose(P,p);
  if(D.on&&!P.mounted) stepFx(P,P.phase||0,P.heading,P.pos,P.speed>4);
  if(P.dodgeT>0&&onSand(P.pos.x,P.pos.z)&&Math.random()<0.5) footprint(P.pos.x,P.pos.z,P.dodgeA,1.6); };
const _foeAnim=FEAT.foeAnim;
FEAT.foeAnim=function(e,p){ _foeAnim(e,p); if(!D.on||D.foe!==e) return;
  if(e.cstate==='recover'&&e.t<0.3&&!e.tired){ const r=1-e.t/0.3; p.bz=(p.bz||0)+0.16*r; p.by=(p.by||0)-0.06*r; }
  reactPose(e,p);
  if((e._sp||0)>0.5) stepFx(e,e.phase,Math.atan2(e._mx||0,e._mz||1),e.pos,(e._sp||0)>5);
  const kb=Math.hypot(e.kb.x,e.kb.z); if(kb>2.2&&Math.random()<0.6) footprint(e.pos.x,e.pos.z,Math.atan2(e.kb.x,e.kb.z),1.8); };
// per-frame upkeep
FEAT.polish=function(dt,real){
  trailTick(); chips.update(dt); thrownTick(dt); fpFade(); D.push*=Math.exp(-6*real);
  // arena light and rim light that pull the fighters out of the background
  if(D.on&&D.cfg){ const A=D.cfg.arena, S=todSample(TOD.cur); ARENA_LIGHT.position.set(A.x+Math.sin(G.clock*0.3)*2,groundH(A.x,A.z)+5.2,A.z+Math.cos(G.clock*0.3)*2);
    ARENA_LIGHT.intensity=lerp(ARENA_LIGHT.intensity,ARENA_LIGHT.userData.k*(0.5+1.6*S.night+(TOD.cur>0.66?0.6:0))*(0.9+0.1*Math.sin(G.clock*17)+0.05*Math.sin(G.clock*31)),0.2);
    const mx=(P.pos.x+D.foe.pos.x)/2, mz=(P.pos.z+D.foe.pos.z)/2, cx=mx-camera.position.x, cz=mz-camera.position.z, cl=Math.hypot(cx,cz)||1;
    rim.position.set(mx+cx/cl*18,groundH(mx,mz)+9,mz+cz/cl*18); rim.target.position.set(mx,groundH(mx,mz)+1.2,mz); rim.intensity=0.95*LUX; rim.color.set('#ffd8a8'); }
  else ARENA_LIGHT.intensity=lerp(ARENA_LIGHT.intensity,0,0.1);
  // flags and tassels in the wind
  for(const k in DUELS){ const g=DUELS[k].ring; if(!g||!g.visible) continue; if(Math.hypot(DUELS[k].arena.x-camera.position.x,DUELS[k].arena.z-camera.position.z)>80) continue; for(const o of g.children){ if(o.userData.flag){ o.rotation.y=Math.sin(G.clock*2.3+o.userData.ph)*0.35*(1+STORM_U.value*2); o.rotation.z=Math.sin(G.clock*3.1+o.userData.ph)*0.08; } } }
  // braids and tassels
  if(!P.mounted) dangleTick(P.dangles.braid,P.h.root,real,P.dangles.prev), dangleTick(P.dangles.tassel,P.h.root,real,P.dangles.tp||(P.dangles.tp={}));
  if(D.on&&D.foe&&D.foe.dangles){ const f=D.foe; dangleTick(f.dangles.braid,f.root,real,f.dangles.prev); dangleTick(f.dangles.tassel,f.root,real,f.dangles.tp||(f.dangles.tp={})); }
  if(D.on&&D.foe) hatTick(D.foe,dt); for(const k in DUELS){ const f=DUELS[k].foe; if(f&&f._hat&&!f._hat.rest) hatTick(f,dt); }
  // the crowd throws things at the big moments
  if(D.on&&D.spect.length>3&&(D.foe.cstate==='broken'||D.beat&&D.beat.t>0)&&Math.random()<real*1.5) crowdThrow();
  // the finale shot orbits the fallen opponent
  if(G.cine&&G.cine.finale){ const F=G.cine.finale, a=F.a0+G.cine.t*0.55; G.cine.pos.set(F.c0.x+Math.sin(a)*4.2,F.c0.y+1.3+G.cine.t*0.25,F.c0.z+Math.cos(a)*4.2); if(G.cine.t>=G.cine.dur) G.cine=null; } };
(function bloodButton(){ const box=document.querySelector('#pause .actions'); if(!box) return; const b=document.createElement('button'); b.className='btn ghost'; b.type='button';
  const lab=()=>{ b.textContent='Кров: '+(POL.blood?'увімкнено':'вимкнено'); }; b.addEventListener('click',()=>{ POL.blood=!POL.blood; try{ localStorage.setItem('volya_blood',POL.blood?'1':'0'); }catch(err){} lab(); }); lab(); box.insertBefore(b,box.lastElementChild); })();

/* ---------- stances read on the body: aggressive leans in with the blade high, defensive stands behind the shield ---------- */
const _fp2=FEAT.footPose;
FEAT.footPose=function(p,dt){ _fp2(p,dt);
  if(stRing.visible){ stRing.userData.t-=dt; stRing.position.set(P.pos.x,P.pos.y+0.06,P.pos.z); stRing.scale.setScalar(1.2+(0.9-stRing.userData.t)*2.4); stRing.material.opacity=Math.max(0,stRing.userData.t); if(stRing.userData.t<=0) stRing.visible=false; }
  if(P.mounted||P.h.clip||P.strikeT>=0||P.dodgeT>0||P.block||P.drinkT>0) return;
  const fight=D.on||!!P.lock; if(!fight) return;
  if(P.stance===1){ p.ux+=0.2; p.by-=0.07; p.aRx=-1.25; p.aRz=-0.35; p.uy+=-0.15; }
  else if(P.stance===2){ p.ux-=0.04; p.by-=0.02; p.aRx=-0.45; p.aRz=-0.15; p.uy+=0.12; if(curWeapKey()!=='fists'){ p.aLx=-1.05; p.aLz=-0.05; } }
  if(P.stanceT>0){ P.stanceT-=dt; const k=Math.sin((0.5-P.stanceT)/0.5*Math.PI); p.aRx=-2.2*k+p.aRx*(1-k); p.uy+=0.5*k; } };
/* ---------- arena dressing, second pass: a clear ring edge, entrance posts, props that tell whose ring it is ---------- */
const GATE_BANNERS=[];
function decorMore(c){ if(c._decor2) return; c._decor2=true; const A=c.arena, g=c.ring||new T3.Group(), y0=groundH(A.x,A.z);
  const at=(a,r)=>({x:A.x+Math.sin(a)*r,z:A.z+Math.cos(a)*r});
  const put=(o,x,z,dy,ry)=>{ o.position.set(x,groundH(x,z)+(dy||0),z); if(ry!=null) o.rotation.y=ry; o.traverse(m=>{ if(m.isMesh) m.castShadow=true; }); g.add(o); return o; };
  // darker trodden rim of the sand and a few stones
  const edge=new T3.Mesh(new T3.RingGeometry(A.R-0.15,A.R+0.45,48).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:'#7a6242',roughness:1,polygonOffset:true,polygonOffsetFactor:-1}));
  edge.position.set(A.x,y0+0.05,A.z); edge.receiveShadow=true; g.add(edge);
  for(let i=0;i<10;i++){ const p=at(rand(0,TAU),A.R+rand(0.3,1.2)); const st=new T3.Mesh(new T3.DodecahedronGeometry(rand(0.08,0.18),0),mat('#8a8070')); put(st,p.x,p.z,0.05); }
  // entrance: two posts and a crossbar facing the camp (or the Persian camp)
  const src=c.key==='persian'?PCAMP:CAMP, ea=Math.atan2(src.x-A.x,src.z-A.z);
  for(const sd of [-1,1]){ const p=at(ea+sd*0.16,A.R+1.2); const po=new T3.Mesh(new T3.CylinderGeometry(0.09,0.11,2.8,6),mat('#4a3020')); put(po,p.x,p.z,1.4); }
  { const p=at(ea,A.R+1.2); const bar=new T3.Mesh(new T3.CylinderGeometry(0.06,0.06,(A.R+1.2)*0.36,5).rotateZ(Math.PI/2),mat('#5a3e26')); put(bar,p.x,p.z,2.7,ea);
    const bt=animalFeltTex(c.key==='persian'?'#2a3f8a':c.key==='amazon'?'#7a1e16':'#5a2a1c','#d9a441','#e8dcc0'); bt.wrapS=T3.RepeatWrapping; bt.repeat.set(1,1);
    const cloth=new T3.Mesh(new T3.PlaneGeometry(A.R*0.3,0.62,3,1).translate(0,-0.31,0),new T3.MeshStandardMaterial({map:bt,side:T3.DoubleSide,roughness:0.95})); cloth.rotation.order='YXZ'; put(cloth,p.x,p.z,2.62,ea); cloth.userData.banner=true; GATE_BANNERS.push(cloth);
    for(const sd of [-1,1]){ const fr=new T3.Mesh(new T3.CylinderGeometry(0.012,0.012,0.35,3),mat('#c9a227')); fr.position.set(sd*A.R*0.13,-0.78,0); cloth.add(fr); } }
  const brazier=(a,r)=>{ const p=at(a,r); const b=new T3.Group(); for(let k=0;k<3;k++){ const l=new T3.Mesh(new T3.CylinderGeometry(0.03,0.03,0.9,4),mat('#3a2a1a')); const la=k/3*TAU; l.position.set(Math.sin(la)*0.18,0.42,Math.cos(la)*0.18); l.rotation.set(Math.cos(la)*0.25,0,-Math.sin(la)*0.25); b.add(l); }
    const bowl=new T3.Mesh(new T3.CylinderGeometry(0.32,0.18,0.22,10),new T3.MeshStandardMaterial({color:'#8a6a3a',metalness:0.6,roughness:0.45})); bowl.position.y=0.95; b.add(bowl); put(b,p.x,p.z,0); addFire(p.x,p.z,0.22,{lift:1.05,smoke:false}); obstacles.push({x:p.x,z:p.z,r:0.4,np:true}); };
  if(c.key==='persian'){ brazier(ea+1.2,A.R+2.2); brazier(ea-1.2,A.R+2.2);
    const cp=at(ea+Math.PI,A.R+2.6); const rug=new T3.Mesh(new T3.PlaneGeometry(2.4,1.5),new T3.MeshStandardMaterial({color:'#7a1e22',roughness:1})); rug.rotation.x=-Math.PI/2; put(rug,cp.x,cp.z,0.06); const rb=new T3.Mesh(new T3.PlaneGeometry(2.0,1.1),new T3.MeshStandardMaterial({color:'#c9a227',roughness:1})); rb.rotation.x=-Math.PI/2; put(rb,cp.x,cp.z,0.065);
    const sp=at(ea+Math.PI+0.5,A.R+2.4); const std=new T3.Group(); const pl=new T3.Mesh(new T3.CylinderGeometry(0.05,0.06,3.6,6),mat('#3a2a1a')); pl.position.y=1.8; std.add(pl); const disk=new T3.Mesh(new T3.CylinderGeometry(0.32,0.32,0.06,12).rotateX(Math.PI/2),new T3.MeshStandardMaterial({color:'#e0b04a',metalness:0.8,roughness:0.3})); disk.position.y=3.5; std.add(disk); put(std,sp.x,sp.z,0); }
  else if(c.key==='amazon'){ brazier(ea+1.3,A.R+2.3);
    const dp=at(ea-1.0,A.R+2.4); const drum=new T3.Mesh(new T3.CylinderGeometry(0.38,0.38,0.45,14),mat('#8a5a32')); put(drum,dp.x,dp.z,0.22); const top=new T3.Mesh(new T3.CircleGeometry(0.37,14).rotateX(-Math.PI/2),mat('#e0c8a0')); put(top,dp.x,dp.z,0.46);
    try{ const hp=at(ea+Math.PI,A.R+4); const H=makeHorse('#6a4428','#1a120c','#a02a2a'); H.root.position.set(hp.x,groundH(hp.x,hp.z),hp.z); H.root.rotation.y=ea; scene.add(H.root); grazers&&grazers.push&&grazers.push(H); obstacles.push({x:hp.x,z:hp.z,r:1}); }catch(err){} }
  else if(c.key==='veteran'){ const rp=at(ea+1.1,A.R+2.2); const rack=new T3.Group(); for(const sx of [-0.8,0.8]){ const po=new T3.Mesh(new T3.CylinderGeometry(0.05,0.06,1.5,5),mat('#4a3020')); po.position.set(sx,0.75,0); rack.add(po); }
      const bar=new T3.Mesh(new T3.CylinderGeometry(0.04,0.04,1.8,5).rotateZ(Math.PI/2),mat('#4a3020')); bar.position.y=1.4; rack.add(bar);
      for(let k=0;k<3;k++){ const sh=new T3.Mesh(new T3.CylinderGeometry(0.3,0.3,0.05,12).rotateX(Math.PI/2),mat(['#6a4a2a','#7a5634','#5a3e26'][k])); sh.position.set(-0.55+k*0.55,1.05,0.06); sh.rotation.z=rand(-0.2,0.2); rack.add(sh); }
      put(rack,rp.x,rp.z,0,ea+1.1+Math.PI); obstacles.push({x:rp.x,z:rp.z,r:0.8});
    const mp=at(ea-1.3,A.R+5); const mound=new T3.Mesh(new T3.SphereGeometry(2.2,12,6,0,TAU,0,Math.PI/2),mat('#8a7a50')); mound.scale.y=0.45; put(mound,mp.x,mp.z,-0.1); }
  else { // camp rings: hay bales, a bench, a water barrel, a shade cloth
    for(let i=0;i<3;i++){ const p=at(ea+Math.PI*0.6+i*0.35,A.R+3.0); const bale=new T3.Mesh(new T3.CylinderGeometry(0.45,0.45,0.9,10).rotateZ(Math.PI/2),mat('#c9a860')); put(bale,p.x,p.z,0.45,ea+i); obstacles.push({x:p.x,z:p.z,r:0.55,np:true}); }
    const bp=at(ea-0.9,A.R+3.2); const bench=new T3.Group(); const top=new T3.Mesh(new T3.BoxGeometry(2,0.08,0.35),mat('#7a5634')); top.position.y=0.45; bench.add(top); for(const sx of [-0.8,0.8]){ const l=new T3.Mesh(new T3.BoxGeometry(0.08,0.45,0.3),mat('#5a3e26')); l.position.set(sx,0.22,0); bench.add(l); } put(bench,bp.x,bp.z,0,ea-0.9);
    const wp=at(ea+0.9,A.R+2.4); const barrel=new T3.Mesh(new T3.CylinderGeometry(0.32,0.28,0.75,10),mat('#6a4a2a')); put(barrel,wp.x,wp.z,0.37); obstacles.push({x:wp.x,z:wp.z,r:0.4,np:true});
  }

  if(!c.ring) scene.add(g); }
for(const k in DUELS){ const c=DUELS[k]; if(c.ring) decorMore(c); }
{ const _ba2=buildArena; buildArena=function(c){ const g=_ba2(c); decorMore(c); return g; }; }

/* ======================================================================
   17. FIGHT FEEL: anticipation and follow-through, directional blows, directional reactions,
   turning steps, breathing and fatigue, blade clashes, cloth, metal and sweat, graded parries,
   using the ring (fence and props), running and jumping attacks, transformations, duel summary
   ====================================================================== */
const AD=(p,k,v)=>{ const a=p.ad||(p.ad={}); a[k]=(a[k]||0)+v; };
const S17={st:null};
function stNew(){ return {parry:0,block:0,deflect:0,dodge:0,hit:0,dmg:0,crit:0,exec:0,clash:0,flask:0,run:0,jump:0,props:0,t0:G.clock}; }
function stAdd(k,n){ if(D.on&&S17.st&&!(D.cfg&&D.cfg.train)) S17.st[k]=(S17.st[k]||0)+(n||1); }

// ---------- swing curve: backswing, a held beat, a fast strike onto the impact frame, then follow-through ----------
function swingCurve(f,hk){ if(f<hk){ const u=f/hk; return hk*(u<0.55?0.62*Math.sin(u/0.55*Math.PI/2):0.62+0.38*Math.pow((u-0.55)/0.45,1.7)); }
  const u=(f-hk)/(1-hk); return hk+(1-hk)*(1-(1-u)*(1-u)); }
// value that swings from -1 (wound up) to +1 (through the target) and settles back to 0
function swingV(k,hk){ const pre=Math.min(1,k/hk); if(k<hk) return pre<0.7?-Math.sin(pre/0.7*Math.PI/2):-1+2*Math.pow((pre-0.7)/0.3,1.5); const post=(k-hk)/(1-hk); return Math.pow(1-post,2); }
const SDIR={ // additive offsets per unit of swing value (negative v = wound up)
  r:{uy:0.42,aRz:0.45,bry:0.18}, l:{uy:-0.42,aRz:-0.4,bry:-0.18,by:0.05}, o:{ux:0.32,aRx:0.55,by:-0.04},
  H:{ux:0.42,aRx:0.6,by:-0.1,bz:0.1}, t:{bz:0.16,ux:0.14,uy:0.12}, J:{ux:0.5,aRx:0.7,by:-0.18} };
function applyDir(p,dir,v,amp){ const D2=SDIR[dir]; if(!D2) return; for(const k in D2) AD(p,k,D2[k]*v*(amp||1)); }
const _hsc=FEAT.heroStrikeClip;
FEAT.heroStrikeClip=function(heavy){ _hsc(heavy); const w=curWeapKey();
  P.sDir=heavy?'H':w==='spear'?'t':w==='sagaris'?'o':w==='fists'?(P.chain%2?'r':'l'):['r','o','l'][((P.chain||1)-1)%3];
  if(P.h.clip&&P.h.clip.name!=='Roll'){ P.h.clip.hs=true; P.h.clip.at=0; } };

// ---------- hit reactions with a direction and a weight ----------
FEAT.react=function(o,fromX,fromZ,str){ const a=Math.atan2(fromX-o.pos.x,fromZ-o.pos.z), face=o===P?P.heading:o.facing, d=angDiff(face,a), side=Math.sign(d)||1;
  let kind=Math.abs(d)>2.2?'back':str>=1?'heavy':'side';
  if(o!==P&&o.dcfg&&o.dcfg.shield&&!o.noShield&&Math.abs(d)<1.2&&str>=1) kind='guard';
  const T=kind==='heavy'?0.75:kind==='guard'?0.6:0.45; o.react={t:T,T,str,side,kind}; };
reactPose=function(o,p){ const R=o.react; if(!R) return; R.t-=1/60; if(R.t<=0){ o.react=null; return; } const T=R.T||0.45, r=Math.sin(R.t/T*Math.PI*0.5), s=R.str;
  if(R.kind==='back'){ AD(p,'ux',0.45*s*r); AD(p,'bz',0.14*s*r); AD(p,'aLx',0.4*r); AD(p,'aRx',0.4*r); }
  else if(R.kind==='heavy'){ const kn=Math.min(1,r*1.6); AD(p,'by',-0.36*kn); AD(p,'lL',-0.95*kn); AD(p,'lR',0.3*kn); AD(p,'ux',0.32*kn); AD(p,'bry',-R.side*0.3*r); AD(p,'aLz',0.4*r); }
  else if(R.kind==='guard'){ AD(p,'ux',-0.42*r); AD(p,'aLz',1.15*r); AD(p,'aLx',0.5*r); AD(p,'bry',-R.side*0.42*r); AD(p,'bz',-0.16*r); AD(p,'aRz',-0.5*r); }
  else { AD(p,'ux',-0.5*s*r); AD(p,'bry',-R.side*0.55*s*r); AD(p,'by',-0.1*s*r); AD(p,'bz',-0.12*s*r); } };
const _onHurt17=FEAT.onHurt;
FEAT.onHurt=function(dmg){ _onHurt17(dmg); if(P.react&&P.react.kind){ P.react.t=P.react.T; if(P.react.kind==='heavy'){ P.hitStun=Math.max(P.hitStun||0,0.5); FEAT.impact(P.pos.x,P.pos.y+0.1,P.pos.z,'dust'); } }
  stAdd('hit'); stAdd('dmg',dmg);
  // pinned against the fence: the blow drives Argis into it
  if(D.on&&!D.cfg.ringOut&&!D.cfg.train){ const A=D.cfg.arena; if(Math.hypot(P.pos.x-A.x,P.pos.z-A.z)>A.R-1.2&&dmg>=6){ P.hitStun=Math.max(P.hitStun||0,0.45); G.shake=Math.max(G.shake,0.45); noise(0.18,160,90,1,0.18); floatText(P.pos.x,P.pos.y+3.4,P.pos.z,'Притиснули до огорожі!','hurt'); P.fst=Math.max(0,P.fst-8); } } };

// ---------- graded block: perfect parry, deflect, plain block; pressing block again too soon spoils the parry ----------
const _bd17=FEAT.blockDown;
FEAT.blockDown=function(){ const was=P.block; _bd17(); if(!was&&P.block){ P.spam=(G.clock-(P.lastBlockAt||-9))<0.55; P.lastBlockAt=G.clock; } };
const _db17=FEAT.duelBlock;
FEAT.duelBlock=function(dmg,fx,fz,o){ const e=o.src; if(!P.block) return _db17(dmg,fx,fz,o);
  const a=Math.atan2(fx-P.pos.x,fz-P.pos.z), facing=Math.abs(angDiff(P.heading,a))<=1.6, PW=parryWin(), g0=P.guardT||0;
  const would=facing&&!o.unblockable&&P.blockT<PW;
  if(would&&P.spam&&!c0train()){ const bt=P.blockT; P.blockT=99; const r=_db17(dmg,fx,fz,o); P.blockT=bt; if(r){ floatText(P.pos.x,P.pos.y+3.6,P.pos.z,'Поспішив: лише блок','block'); stAdd('block'); } return r; }
  const f0=P.fst, r=_db17(dmg,fx,fz,o);
  if(r&&would){ stAdd('parry'); if(e&&!e.dead){ e.react={t:0.5,T:0.5,str:1,side:1,kind:'guard'}; }
    const sx=P.pos.x+Math.sin(P.heading)*0.7, sz=P.pos.z+Math.cos(P.heading)*0.7; for(let i=0;i<14;i++) sparks.emit(sx,P.pos.y+1.4,sz,rand(-3,3),rand(0,2.5),rand(-3,3),rand(0.15,0.3),2,2,2.1,0); tone('sine',2400,2200,0.35,0.06); }
  else if(r&&facing&&!o.unblockable&&P.blockT<PW*2.4){ P.fst=Math.min(100,P.fst+(f0-P.fst)*0.6); D.post=Math.min(100,D.post+6); stAdd('deflect'); floatText(P.pos.x,P.pos.y+3.6,P.pos.z,'Відбив','info'); tone('triangle',900,600,0.1,0.06); if(e) checkBreak(e); }
  else if(r) stAdd('block');
  if(!r&&(P.guardT||0)>0.5&&g0<=0){ P.react={t:0.6,T:0.6,str:1,side:1,kind:'guard'}; }
  return r; };

// ---------- running attack and jumping attack ----------
const _au17=FEAT.atkUp;
FEAT.atkUp=function(){ if(!P.charging) return _au17();
  if(P.air&&!P.mounted&&(G.duelOn||NET.on)&&P.strikeT<0&&!P.jumpAtk){ P.charging=false; if(dSpend(curWeap().hst*1.1)){ P.jumpAtk=true; tone('sine',380,620,0.12,0.06); } return; }
  const run=!P.mounted&&(G.duelOn||NET.on)&&(keys.ShiftLeft||keys.ShiftRight)&&P.speed>3.6&&P.chargeT<0.45&&!P.exh;
  _au17();
  if(run&&P.strikeT===0&&dSpend(6)){ P.runAtk=true; P.heavyNow=true; P.chainMul=0.62; P.strikeDur*=1.1; P.strikeCd=P.strikeDur+0.28; P.sDir='t'; stAdd('run'); floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'Удар з розбігу','info'); } };
const _dg17=FEAT.dodge; FEAT.dodge=function(){ if((P.overT||0)>0) return; _dg17(); };
const _fm17=FEAT.footMove; FEAT.footMove=function(target,dt,run){ let t=_fm17(target,dt,run); if((P.overT||0)>0) t=0; return t; };

// ---------- fatigue: the foe tires with every attack ----------
const _sa17=startAtk;
startAtk=function(e,type,windMul){ const c=e.dcfg;
  if(!c.train&&(e.fat||0)>0.95&&e.cstate!=='atk'){ e.cstate='recover'; e.t=0; e.atk=null; e.tired=true; e.rec=1.8; e.fat=0.5; if(e.ring) e.ring.visible=false; return; }
  _sa17(e,type,windMul); const a=e.atk; if(!a) return;
  if(!c.train){ e.fat=Math.min(1,(e.fat||0)+0.16+0.06*Math.max(0,(a.n||1)-1)); }
  const T=D.tf; if(T&&D.foe===e){ a.wind*=T.wind; if(a.real) a.real*=T.wind; if(a.type==='combo') a.n+=T.comboAdd; } };
const _lh17=landHit;
landHit=function(e,A,type){ const r=_lh17(e,A,type); if(r==='evade') stAdd('dodge'); else if(r==='miss'&&!e.dcfg.train&&!A.unb) e.missed=true; return r; };
const _ch17=critHit; critHit=function(e,kind,heavy){ stAdd('crit'); _ch17(e,kind,heavy); };
const _ex17=execute; execute=function(e){ const r=_ex17(e); if(r) stAdd('exec'); return r; };
const _dr17=FEAT.drink; FEAT.drink=function(){ const f=P.flask; _dr17(); if(P.flask<f) stAdd('flask'); };

// ---------- props inside the ring ----------
const PROPS=[];
// ring props: a straw bale tied with rope, a barrel, a plank crate with a dark frame and a cross brace
const PROP_TEX={};
function propTex(kind){ if(PROP_TEX[kind]) return PROP_TEX[kind];
  const t=kind==='straw'?canvasTex(128,128,(x,w,h)=>{ x.fillStyle='#c9a860'; x.fillRect(0,0,w,h); for(let i=0;i<500;i++){ const v=Math.random(); x.strokeStyle=v<0.5?'rgba(150,115,50,0.55)':'rgba(235,210,140,0.6)'; x.lineWidth=0.8+Math.random(); const px=Math.random()*w, py=Math.random()*h, l=6+Math.random()*16; x.beginPath(); x.moveTo(px,py); x.lineTo(px+l,py+rand(-2,2)); x.stroke(); } })
    :canvasTex(128,128,(x,w,h)=>{ x.fillStyle='#8a6438'; x.fillRect(0,0,w,h); const n=5; for(let i=0;i<n;i++){ const y0=i*h/n; x.fillStyle=i%2?'#93693c':'#835c33'; x.fillRect(0,y0+1,w,h/n-2);
        for(let k=0;k<14;k++){ x.strokeStyle='rgba(60,38,18,0.35)'; x.lineWidth=0.7; const yy=y0+2+Math.random()*(h/n-4); x.beginPath(); x.moveTo(0,yy); x.bezierCurveTo(w*0.3,yy+rand(-1.5,1.5),w*0.7,yy+rand(-1.5,1.5),w,yy+rand(-1,1)); x.stroke(); }
        x.fillStyle='#3a2614'; x.fillRect(0,y0,w,1.5); x.fillStyle='#4a3020'; x.fillRect(5,y0+h/n/2-1.5,3,3); x.fillRect(w-8,y0+h/n/2-1.5,3,3); } });
  return PROP_TEX[kind]=t; }
function crateMesh(){ const g=new T3.Group(), W=0.8, H=0.7, wood=new T3.MeshStandardMaterial({map:propTex('planks'),roughness:0.95}), dark=mat('#4a3220'), b=0.075;
  const body=new T3.Mesh(new T3.BoxGeometry(W-0.04,H-0.04,W-0.04),wood); body.position.y=H/2; g.add(body);
  // the frame: four posts and eight rails along the edges
  for(const sx of [-1,1]) for(const sz of [-1,1]){ const post=new T3.Mesh(new T3.BoxGeometry(b,H,b),dark); post.position.set(sx*(W/2-b/2),H/2,sz*(W/2-b/2)); g.add(post); }
  for(const y of [b/2,H-b/2]) for(const s of [-1,1]){ const r1=new T3.Mesh(new T3.BoxGeometry(W,b,b),dark); r1.position.set(0,y,s*(W/2-b/2)); g.add(r1); const r2=new T3.Mesh(new T3.BoxGeometry(b,b,W),dark); r2.position.set(s*(W/2-b/2),y,0); g.add(r2); }
  // a diagonal brace on each side face
  const dl=Math.hypot(W-2*b,H-2*b), da=Math.atan2(H-2*b,W-2*b);
  for(let i=0;i<4;i++){ const br=new T3.Mesh(new T3.BoxGeometry(dl,b*0.8,0.03),dark); const a=i*Math.PI/2; br.position.set(Math.sin(a)*(W/2+0.005),H/2,Math.cos(a)*(W/2+0.005)); br.rotation.set(0,a+Math.PI/2,(i%2?1:-1)*da); g.add(br); }
  return g; }
function propMake(kind,x,z){ let m; if(kind==='bale'){ m=new T3.Group(); const straw=new T3.MeshStandardMaterial({map:propTex('straw'),roughness:1});
    const body=new T3.Mesh(new T3.CylinderGeometry(0.48,0.48,0.95,14).rotateZ(Math.PI/2),straw); m.add(body);
    for(const sx of [-0.26,0.26]){ const rope=new T3.Mesh(new T3.TorusGeometry(0.485,0.022,4,18).rotateY(Math.PI/2),mat('#6a5232')); rope.position.x=sx; m.add(rope); }
    m.position.set(x,groundH(x,z)+0.48,z); }
  else if(kind==='barrel'){ m=new T3.Group(); const b=new T3.Mesh(new T3.CylinderGeometry(0.36,0.32,0.85,10),mat('#6a4a2a')); b.position.y=0.42; m.add(b); for(const y of [0.15,0.7]){ const r=new T3.Mesh(new T3.TorusGeometry(0.355,0.025,4,14).rotateX(Math.PI/2),mat('#3a3028')); r.position.y=y; m.add(r); } m.position.set(x,groundH(x,z),z); }
  else { m=crateMesh(); m.position.set(x,groundH(x,z),z); }
  m.rotation.y=rand(0,TAU); m.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); scene.add(m);
  const P2={kind,x,z,r:kind==='bale'?0.6:kind==='barrel'?0.42:0.55,hp:3,m}; PROPS.push(P2); return P2; }
function propBreak(q,why){ const i=PROPS.indexOf(q); if(i<0) return; PROPS.splice(i,1); scene.remove(q.m); stAdd('props');
  for(let k=0;k<3;k++) FEAT.impact(q.x+rand(-0.3,0.3),groundH(q.x,q.z)+0.5,q.z+rand(-0.3,0.3),q.kind==='bale'?'dust':'wood');
  if(q.kind==='bale') for(let k=0;k<26;k++) chips.emit(q.x,groundH(q.x,q.z)+0.5,q.z,rand(-2.5,2.5),rand(0.5,3),rand(-2.5,2.5),rand(0.6,1.2),0.78,0.66,0.36,8);
  noise(0.3,q.kind==='bale'?900:500,q.kind==='bale'?400:160,1,0.25); G.shake=Math.max(G.shake,0.3); if(why) floatText(q.x,groundH(q.x,q.z)+2.2,q.z,why,'heavy'); }
function propsClear(){ while(PROPS.length){ const q=PROPS.pop(); scene.remove(q.m); } }
function propsSpawn(c,a0){ propsClear(); if(c.train||c.ringOut) return; const A=c.arena, kinds=c.key==='persian'?['crate','barrel']:c.key==='amazon'?['bale','barrel']:['bale','crate'];
  [a0+Math.PI/2+rand(-0.3,0.3),a0-Math.PI/2+rand(-0.3,0.3)].forEach((a,i)=>{ const r=A.R*rand(0.5,0.62); propMake(kinds[i],A.x+Math.sin(a)*r,A.z+Math.cos(a)*r); }); }
function propPush(pos,rad){ for(const q of PROPS){ const dx=pos.x-q.x, dz=pos.z-q.z, d=Math.hypot(dx,dz), m=q.r+rad; if(d<m&&d>1e-4){ pos.x=q.x+dx/d*m; pos.z=q.z+dz/d*m; } } }

// ---------- transformations in the last phase ----------
const TF_CFG={persian:{ph:3,kind:'dual',txt:'Аршама вихоплює другий акінак!'},spar:{ph:3,kind:'dual',txt:'Наставник бере другий меч!'},fist:{ph:3,kind:'strip',txt:'Тавр зриває сорочку!'},amazon:{ph:3,kind:'paint',txt:'Аміта малює бойові знаки!'},veteran:{ph:3,kind:'axe',txt:'Савмак береться за сокиру!'}};
function foeAxe(){ const g=new T3.Group(); const h=new T3.Mesh(new T3.CylinderGeometry(0.03,0.035,0.95,6),mat('#4a3020')); h.position.y=-0.32; g.add(h);
  const b=new T3.Mesh(new T3.BoxGeometry(0.3,0.17,0.045),new T3.MeshStandardMaterial({color:'#8a8a90',metalness:0.75,roughness:0.32})); b.position.set(0.14,-0.72,0); g.add(b); g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); return g; }
function doTransform(e){ const c=e.dcfg, T=TF_CFG[c.key]; if(!T||e.tf) return; e.tf=T.kind; e.tfPending=false; const h=e.h;
  D.tf={wind:1,comboAdd:0};
  if(T.kind==='dual'){ const cl=c.weapon==='wood'?woodSword():weaponSword('#cfd3d6','#e0b04a'); h.handL.add(cl); e._tfObj=cl; D.tf.comboAdd=1; D.tf.wind=0.9; }
  else if(T.kind==='strip'){ const sk=h.mats.find(m=>m.name==='Skin'); e._shirt=[]; h.mats.forEach((m,i)=>{ if(/Shirt/.test(m.name)&&sk){ e._shirt.push([m,m.color.clone(),i]); m.color.copy(sk.color); if(h._orig&&h._orig[i]) h._orig[i]=sk.color.clone(); } }); D.dmgMul*=1.15; D.tf.wind=0.94; }
  else if(T.kind==='paint'){ const pm=new T3.MeshBasicMaterial({color:'#b01818'}); const g=new T3.Group(); for(const sx of [-1,1]) for(const dy of [0,0.05]){ const s=new T3.Mesh(new T3.BoxGeometry(0.1,0.018,0.01),pm); s.position.set(sx*0.11,0.1-dy,0.2); s.rotation.z=sx*0.25; g.add(s); } if(h.headH){ h.headH.add(g); e._tfObj=g; } D.tf.wind=0.9; }
  else if(T.kind==='axe'){ const w=foeBlade(e); if(w&&w.o){ w.o.visible=false; e._tfHid=w.o; } const ax=foeAxe(); h.handR.add(ax); e._tfObj=ax; e._wpn=ax; D.dmgMul*=1.3; D.tf.wind=1.12; }
  metalize(h.root);
  floatText(e.pos.x,e.pos.y+3.6,e.pos.z,T.txt,'heavy'); FEAT.impact(e.pos.x,e.pos.y+0.1,e.pos.z,'dust'); dustAt(e.pos.x,e.pos.z,16,2.2); G.shake=Math.max(G.shake,0.4); noise(0.4,220,90,1,0.2); tone('sawtooth',110,70,0.5,0.06); crowd('cheer'); }
function tfUndo(e){ if(!e||!e.tf) return; if(e._tfObj&&e._tfObj.parent) e._tfObj.parent.remove(e._tfObj); if(e._tfHid){ e._tfHid.visible=true; e._wpn=e._tfHid; } if(e._shirt){ e._shirt.forEach(q=>{ q[0].color.copy(q[1]); if(e.h._orig&&e.h._orig[q[2]]) e.h._orig[q[2]]=q[1].clone(); }); }
  e.tf=null; e._tfObj=null; e._tfHid=null; e._shirt=null; e.tfPending=false; }
const _tp17=toPhase; toPhase=function(e,n){ _tp17(e,n); const T=TF_CFG[e.dcfg.key]; if(T&&T.ph===n&&!e.tf) e.tfPending=true; };
const _fr17=foeReset; foeReset=function(e){ tfUndo(e); _fr17(e); e.fat=0; e.missed=false; e.sweat=0; skinSweat(e.h,0); };

// ---------- metal sheen and sweat ----------
let ENV17=null;
try{ const es=new T3.Scene(); const sg=new T3.SphereGeometry(10,24,12), cols=[]; const pa=sg.attributes.position, top=new T3.Color('#8fb0dc'), hor=new T3.Color('#ffe6c0'), gnd=new T3.Color('#6a5438');
  for(let i=0;i<pa.count;i++){ const y=pa.getY(i)/10, c=y>0?hor.clone().lerp(top,Math.pow(y,0.5)):hor.clone().multiplyScalar(0.5).lerp(gnd,Math.min(1,-y*6)); cols.push(c.r,c.g,c.b); }
  sg.setAttribute('color',new T3.Float32BufferAttribute(cols,3)); es.add(new T3.Mesh(sg,new T3.MeshBasicMaterial({vertexColors:true,side:T3.BackSide})));
  const sun=new T3.Mesh(new T3.SphereGeometry(1.2,8,6),new T3.MeshBasicMaterial({color:new T3.Color(16,13.5,10)})); sun.position.set(5,6,4); es.add(sun);
  const pm=new T3.PMREMGenerator(renderer); ENV17=pm.fromScene(es,0.02).texture; pm.dispose(); }catch(err){ ENV17=null; }
function metalize(root){ if(!ENV17||!root) return; root.traverse(o=>{ if(!o.isMesh) return; const ms=Array.isArray(o.material)?o.material:[o.material]; for(const m of ms){ if(m&&m.isMeshStandardMaterial&&m.metalness>=0.5&&m.envMap!==ENV17){ m.envMap=ENV17; m.envMapIntensity=0.9; m.roughness=Math.min(m.roughness,0.34); m.needsUpdate=true; } } }); }
function skinPrep(h){ if(!ENV17||!h||!h.mats||h._skin) return; h._skin=h.mats.filter(m=>m.name==='Skin'); h._skin.forEach(m=>{ m.envMap=ENV17; m.envMapIntensity=0; m.needsUpdate=true; }); }
function skinSweat(h,s){ if(!h||!h._skin) return; h._skin.forEach(m=>{ m.roughness=0.85-0.42*s; m.envMapIntensity=0.45*s; }); }
metalize(P.h.root); metalize(PSHIELD); skinPrep(P.h);
for(const k in DUELS){ const e=DUELS[k].foe; if(e&&e.h){ metalize(e.h.root); skinPrep(e.h); } }

// ---------- cloth: capes, sashes and ribbons that trail the movement ----------
function torsoHolder(h){ if(h._torsoH) return h._torsoH; const bone=findBone(h.root,'Torso'); if(!bone) return null; h.root.updateMatrixWorld(true);
  const g=new T3.Group(), qb=new T3.Quaternion(), qr=new T3.Quaternion(), sb=new V(); bone.getWorldQuaternion(qb); h.root.getWorldQuaternion(qr); g.quaternion.copy(qb.invert().multiply(qr)); bone.getWorldScale(sb); g.scale.set(1/sb.x,1/sb.y,1/sb.z); bone.add(g); g.updateMatrixWorld(true);
  const aL=findBone(h.root,'UpperArm.L'), aR=findBone(h.root,'UpperArm.R'); const sh=new V(); if(aL&&aR){ const v1=new V(), v2=new V(); aL.getWorldPosition(v1); aR.getWorldPosition(v2); sh.copy(v1).add(v2).multiplyScalar(0.5); g.worldToLocal(sh); } else sh.set(0,0.45,0);
  h._torsoH={g,sh}; return h._torsoH; }
function Strip(parent,x,y,z,n,len,w0,w1,col,cape){ const segs=[]; let par=parent; const m=new T3.MeshStandardMaterial({color:col,roughness:0.95,side:T3.DoubleSide});
  for(let i=0;i<n;i++){ const s=new T3.Group(); s.position.set(i?0:x,i?-len:y,i?0:z); const w=lerp(w0,w1,i/Math.max(1,n-1)); const b=new T3.Mesh(new T3.BoxGeometry(w,len*1.08,cape?0.022:0.008).translate(0,-len/2,0),m); b.castShadow=true; s.add(b); par.add(s); segs.push(s); par=s; }
  return {segs,ax:0,az:0,vx:0,vz:0,cape:!!cape,base:cape?0.1:0}; }
function clothTick(C,root,dt,st){ if(!C||dt<=0) return; const p=root.position; let vx=0,vz=0,yr=0; if(st.x!==undefined){ vx=(p.x-st.x)/dt; vz=(p.z-st.z)/dt; yr=angDiff(st.ry,root.rotation.y)/dt; } st.x=p.x; st.z=p.z; st.ry=root.rotation.y;
  const ry=root.rotation.y, c=Math.cos(ry), s=Math.sin(ry), fwd=clamp(vx*s+vz*c,-12,12), side=clamp(vx*c-vz*s,-12,12), wind=1+STORM_U.value*3;
  for(const S of C){ const tx=S.base+clamp(fwd*(S.cape?0.11:0.09),-1.1,1.2)+Math.abs(yr)*0.04+Math.sin(G.clock*2.3+S.base*9)*0.04*wind, tz=clamp(-side*0.08+yr*0.12,-0.8,0.8)+Math.sin(G.clock*1.9+1)*0.035*wind;
    S.vx+=((tx-S.ax)*38-S.vx*6.5)*dt; S.vz+=((tz-S.az)*38-S.vz*6.5)*dt; S.ax+=S.vx*dt; S.az+=S.vz*dt; if(S.cape&&S.ax<0.04){ S.ax=0.04; if(S.vx<0) S.vx=0; }
    S.segs.forEach((g,i)=>{ g.rotation.x=S.ax*(i?0.5:1)+(S.cape&&i?0.04:0); g.rotation.z=S.az*(i?0.5:1); }); } }
function addCloth(h,o){ const out=[]; try{
  if(o.cape){ const T=torsoHolder(h); if(T){ out.push(Strip(T.g,T.sh.x,T.sh.y+0.02,T.sh.z-0.17,o.cape[1],o.cape[2],o.cape[3],o.cape[4],o.cape[0],true)); } }
  if(o.sash&&h.hipsH){ for(const sx of [-1,1]){ const S=Strip(h.hipsH,-0.2+sx*0.035,-0.04,0.12,3,o.sash[1],0.06,0.045,o.sash[0]); S.base=0.02*sx; out.push(S); } }
  if(o.ribbon&&h.headH){ for(const sx of [-1,1]){ const S=Strip(h.headH,sx*0.08,0.2,-0.2,3,0.16,0.045,0.03,o.ribbon); S.base=0.18; out.push(S); } }
  }catch(err){} return out; }
const CLOTH={persian:{cape:['#8a1e22',4,0.24,0.5,0.6],sash:['#e0b04a',0.15]},spar:{sash:['#c9a227',0.14]},fist:{sash:['#8a5a32',0.17]},amazon:{ribbon:'#c02a2a',sash:['#c02a2a',0.15]},veteran:{cape:['#5a4a38',3,0.22,0.46,0.52]}};
P.cloth=P.h.hero?[]:addCloth(P.h,{cape:['#5a2a1c',3,0.19,0.42,0.48],sash:['#e0b04a',0.13]}); P.clothSt={};
function foeCloth(e){ if(!e||!e.h||e.cloth) return; const k=e.dcfg&&e.dcfg.key; e.cloth=e.h.real?[]:addCloth(e.h,CLOTH[k]||{}); e.clothSt={}; metalize(e.h.root); skinPrep(e.h); }
for(const k in DUELS){ const e=DUELS[k].foe; if(e) foeCloth(e); }

// ---------- duel summary ----------
const sumEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);min-width:min(340px,88vw);max-width:92vw;padding:18px 22px 16px;background:rgba(20,14,8,.88);border:1px solid rgba(240,200,120,.45);border-radius:10px;color:#f2e6cc;font:600 13px/1.5 system-ui,sans-serif;text-shadow:0 1px 2px #000;z-index:9;display:none;cursor:pointer;box-shadow:0 8px 40px rgba(0,0,0,.6)';
  d.addEventListener('click',()=>{ d.style.display='none'; }); document.body.appendChild(d); return d; })();
const GRADE_RANK={S:5,A:4,B:3,C:2,D:1};
function showSummary(c,won){ const s=S17.st; if(!s||!c||c.train) return; S17.st=null; const t=Math.max(1,G.clock-s.t0);
  let sc=55+s.parry*6+s.deflect*2+s.crit*7+s.exec*6+s.clash*5+s.dodge*2+s.props*2-s.hit*5-s.flask*9; if(!won) sc=Math.min(sc,45); const gr=sc>=100?'S':sc>=80?'A':sc>=62?'B':sc>=45?'C':'D';
  if(won&&(!c.bestGrade||GRADE_RANK[gr]>GRADE_RANK[c.bestGrade])) c.bestGrade=gr;
  const tip=!won?(s.parry<2?'Не тримай блок наперед: тисни його, коли спалахне клинок':s.hit>8?'Менше розмінюйся ударами: бий після його серій':'Майже! Бережи кумис на третю фазу'):s.hit>6?'Більше парирувань, менше пропущених ударів':s.flask>1?'Спробуй без кумису':s.crit<2?'Шукай рипости й удари в спину':'Майстерно';
  const row=(a,b)=>'<div style="display:flex;justify-content:space-between;gap:24px"><span style="opacity:.8">'+a+'</span><b>'+b+'</b></div>';
  const col={S:'#ffd860',A:'#9fe07a',B:'#8fc8ff',C:'#e8c8a0',D:'#e07a6a'}[gr];
  sumEl.innerHTML='<div style="text-align:center;letter-spacing:.14em;font-size:11px;opacity:.75">'+(won?'ПЕРЕМОГА':'ПОРАЗКА')+' · '+c.title+'</div>'+
    '<div style="text-align:center;font:800 52px/1.1 Georgia,serif;color:'+col+';margin:4px 0 8px">'+gr+'</div>'+
    row('Час',Math.floor(t/60)+':'+String(Math.round(t%60)).padStart(2,'0'))+row('Парирування',s.parry)+row('Відбиті удари',s.deflect)+row('Блоки',s.block)+row('Ухили',s.dodge)+row('Зіткнення клинків',s.clash)+row('Рипости й удари в спину',s.crit)+row('Добивання',s.exec)+row('Пропущено ударів',s.hit+' ('+Math.round(s.dmg)+' шкоди)')+row('Кумис',s.flask)+
    (s.run||s.jump?row('Удари з розбігу / у стрибку',s.run+' / '+s.jump):'')+
    '<div style="margin-top:8px;text-align:center;color:#f6d890">'+tip+'</div>'+(c.bestGrade?'<div style="text-align:center;font-size:11px;opacity:.7;margin-top:2px">Найкраща оцінка: '+c.bestGrade+'</div>':'')+
    '<div style="text-align:center;font-size:11px;opacity:.55;margin-top:6px">Клацни, щоб закрити</div>';
  sumEl.style.display='block'; clearTimeout(sumEl._t); sumEl._t=setTimeout(()=>{ sumEl.style.display='none'; },11000); }

// ---------- duel start / end ----------
const _sd17=startDuel;
startDuel=function(c){ const was=D.on; _sd17(c); if(D.on&&!was){ const e=D.foe; S17.st=stNew(); sumEl.style.display='none'; D.tf=null; P.jumpAtk=false; P.runAtk=false; P.overT=0; if(e){ tfUndo(e); e.fat=0; foeCloth(e); }
  const A=D.cfg.arena; propsSpawn(D.cfg,Math.atan2(P.pos.x-A.x,P.pos.z-A.z)); } };
FEAT.startDuel=startDuel;
const _de17=duelEnd; duelEnd=function(){ _de17(); setTimeout(()=>{ if(!D.on) propsClear(); },6000); P.jumpAtk=false; };
const _dw17=duelWin; duelWin=function(e){ const c=e.dcfg; _dw17(e); setTimeout(()=>showSummary(c,true),2800); };
const _dl17=FEAT.duelLose; FEAT.duelLose=function(why){ const c=D.cfg; _dl17(why); if(c&&!c.train) setTimeout(()=>showSummary(c,false),2300); };

// ---------- the foe: clashes, misses, pins, props, fatigue, transformation ----------
const _champ17=FEAT.champ;
FEAT.champ=function(e,dt){ const active=D.on&&D.foe===e, c=e.dcfg;
  if(active&&!c.train&&e.cstate==='atk'&&e.atk&&e.atk.stage==='wind'&&['thrust','combo'].includes(e.atk.type)&&c.weapon!=='fists'&&curWeapKey()!=='fists'&&P.strikeT>=0&&!P.struck){
    const a=e.atk, A=c.A[a.type], left=(a.wind+(a.delay||0))-e.t, k=P.strikeT/(P.strikeDur||0.4), hk=P.hitK||0.4, dist=dP(e.pos), toP=Math.atan2(P.pos.x-e.pos.x,P.pos.z-e.pos.z);
    if(left<0.14&&k>hk-0.28&&k<hk&&dist<Math.min(FEAT.reach(),A.range)+0.4&&FEAT.inArc(e)&&Math.abs(angDiff(e.facing,toP))<0.9){
      P.strikeT=-1; P.struck=true; P.heavyNow=false; P.runAtk=false; e.cstate='recover'; e.t=0; e.rec=0.6; e.atk=null; if(e.ring) e.ring.visible=false;
      const ux=(P.pos.x-e.pos.x)/(dist||1), uz=(P.pos.z-e.pos.z)/(dist||1); P.kb.x+=ux*3; P.kb.z+=uz*3; e.kb.x-=ux*3; e.kb.z-=uz*3;
      const mx=(P.pos.x+e.pos.x)/2, mz=(P.pos.z+e.pos.z)/2, my=(P.pos.y+e.pos.y)/2+1.5; sparkBurst(mx,my,mz,30,1,0.85,0.45,6); for(let i=0;i<10;i++) sparks.emit(mx,my,mz,rand(-4,4),rand(-1,3),rand(-4,4),rand(0.1,0.25),2,1.9,1.6,0);
      tone('square',1750,900,0.18,0.12); tone('sine',2600,2300,0.4,0.05); noise(0.1,2500,1200,2,0.2); G.hitstop=0.1; G.slow=Math.max(G.slow,0.35); G.shake=Math.max(G.shake,0.4);
      P.react={t:0.4,T:0.4,str:0.8,side:1,kind:'guard'}; e.react={t:0.45,T:0.45,str:1,side:-1,kind:'guard'}; P.fst=Math.max(0,P.fst-6); D.post=Math.min(100,D.post+10); checkBreak(e);
      floatText(mx,my+1.6,mz,'Клинки зіткнулись!','heavy'); FEAT.beat(0.6,'parry'); stAdd('clash'); crowd('cheer'); } }
  const ev0=e.cstate;
  _champ17(e,dt);
  if(!active) return;
  if(e.cstate==='evade'&&!e._ev){ e._ev=true; e.fat=Math.min(1,(e.fat||0)+0.1); if(e.pinned){ e.cstate='circle'; e.t=0; e.cd=0.3; floatText(e.pos.x,e.pos.y+3,e.pos.z,'Нікуди тікати!','info'); } }
  if(e.cstate!=='evade') e._ev=false;
  if(e.cstate!=='recover') e.missed=false;
  else if(e.missed&&!e.missRec){ e.missRec=true; e.rec*=1.3; } if(!e.missed) e.missRec=false;
  // pinned: near the fence with Argis between him and the centre
  if(!c.ringOut&&!c.train){ const A=c.arena, ox=e.pos.x-A.x, oz=e.pos.z-A.z, ol=Math.hypot(ox,oz)||1, hx=e.pos.x-P.pos.x, hz=e.pos.z-P.pos.z, hl=Math.hypot(hx,hz)||1;
    const pin=ol>A.R-1.5&&(ox*hx+oz*hz)/(ol*hl)>0.55&&hl<4.5; if(pin&&!e.pinned){ floatText(e.pos.x,e.pos.y+3.2,e.pos.z,'Притиснутий до огорожі','info'); } e.pinned=pin; }
  // props: the foe walks round them, a charge into one knocks him silly
  for(const q of PROPS){ const d=Math.hypot(e.pos.x-q.x,e.pos.z-q.z); if(e.cstate==='atk'&&e.atk&&e.atk.stage==='run'&&d<q.r+0.7){ propBreak(q,'Врізався!'); e.cstate='stun'; e.t=0; e.atk=null; if(e.ring) e.ring.visible=false; e.kb.set(0,0,0); D.post=Math.min(100,D.post+18); crowd('cheer'); break; } }
  propPush(e.pos,0.45); e.pos.y=floorAt(e.pos.x,e.pos.z); e.root.position.copy(e.pos);
  if(e.tfPending&&e.cstate==='phase'&&e.t>0.9) doTransform(e);
  if(e.cloth) clothTick(e.cloth,e.root,dt,e.clothSt);
  e.sweat=Math.min(1,(e.sweat||0)+dt*(0.004+(e.fat||0)*0.01)); skinSweat(e.h,e.sweat); };
const _chHit17=FEAT.champHit;
FEAT.champHit=function(e,dmg,fx,fz,src,proj){ const hp0=e.hp; _chHit17(e,dmg,fx,fz,src,proj); if(!D.on||D.foe!==e) return;
  if(e.pinned&&hp0>e.hp){ const heavy=proj&&proj.guardBreak; D.post=Math.min(100,D.post+(heavy?15:6)); e.kb.set(0,0,0); if(heavy&&e.cstate!=='broken'&&e.cstate!=='phase'){ e.cstate='stun'; e.t=0.35; e.atk=null; if(e.ring) e.ring.visible=false; floatText(e.pos.x,e.pos.y+3.6,e.pos.z,'Об огорожу!','heavy'); noise(0.2,180,90,1,0.2); } checkBreak(e); } };

// ---------- the hero, every frame ----------
const _fp17=FEAT.footPose;
FEAT.footPose=function(p,dt){ const struck0=P.struck, air0=P._air17;
  _fp17(p,dt);
  P._air17=P.air;
  if(P.mounted) { if(P.cloth) clothTick(P.cloth,P.h.root,dt,P.clothSt); return; }
  if(P.overT>0) P.overT-=dt;
  // anticipation and follow-through on the strike clip, plus the direction of the blow
  if(P.strikeT>=0){ const k=clamp(P.strikeT/(P.strikeDur||0.4),0,1), hk=P.hitK||0.4, C=P.h.clip;
    if(C&&C.hs){ const n=C.name, hf=HITF[n]||0.45, dur=cd(n); C.at=dur*(k<hk?hf*swingCurve(k,hk)/hk:hf+(1-hf)*(swingCurve(k,hk)-hk)/(1-hk)); }
    if(!(P.h.hero&&C&&C.hs)) applyDir(p,P.sDir,swingV(k,hk),P.runAtk?1.2:1); // Argis has a staged blow for every direction
    if(P.runAtk&&k<0.45){ P.pos.x+=Math.sin(P.heading)*4.2*dt; P.pos.z+=Math.cos(P.heading)*4.2*dt; if(Math.random()<0.5) dustAt(P.pos.x,P.pos.z,1,0.8); } }
  else { if(P.runAtk){ P.runAtk=false; P.overT=Math.max(P.overT||0,0.35); }
    const s=1-(G.clock-(P.lastStrikeEnd||-9))/0.32; if(s>0&&s<1){ AD(p,'aRx',0.35*s); AD(p,'ux',0.07*s); } }
  // jumping attack: blade raised in the air, slam on landing
  if(P.jumpAtk){ if(P.air){ AD(p,'aRx',-1.4); AD(p,'ux',-0.22); AD(p,'aLz',0.4); }
    else { P.jumpAtk=false; P.strikeCd=0; P.heavyNow=true; strike(); if(P.strikeT===0){ P.strikeDur=0.42; P.strikeCd=0.5; P.hitK=0.14; P.lockHeading=P.heading; P.chainMul=0.7; FEAT.heroStrikeClip(true); P.sDir='J'; P.overT=0.5; stAdd('jump');
        G.shake=Math.max(G.shake,0.5); noise(0.25,200,80,1,0.25); for(let i=0;i<22;i++){ const an=i/22*TAU; smoke.emit(P.pos.x+Math.sin(an)*0.6,P.pos.y+0.15,P.pos.z+Math.cos(an)*0.6,Math.sin(an)*3,0.4,Math.cos(an)*3,0.6,0.82,0.7,0.52,0); } floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'Удар у стрибку','info'); } } }
  // a blow that lands on a prop
  if(!struck0&&P.struck&&P.strikeT>=0&&PROPS.length){ for(const q of PROPS.slice()){ const d=Math.hypot(q.x-P.pos.x,q.z-P.pos.z), a=Math.atan2(q.x-P.pos.x,q.z-P.pos.z); if(d<FEAT.reach()+q.r*0.5&&Math.abs(angDiff(P.heading,a))<curWeap().arc){ q.hp-=(P.heavyNow||P.sDir==='H'||P.sDir==='J')?3:1; if(q.hp<=0) propBreak(q); else { FEAT.impact(q.x,groundH(q.x,q.z)+0.6,q.z,q.kind==='bale'?'dust':'wood'); q.m.rotation.y+=rand(-0.2,0.2); sfx.block(); } } } }
  if(D.on) propPush(P.pos,0.4);
  // turning on the spot: the feet step instead of sliding
  const dh=angDiff(P._lh17===undefined?P.heading:P._lh17,P.heading)/Math.max(dt,1e-3); P._lh17=P.heading;
  if(Math.abs(dh)>1.4&&P.speed<0.4&&!P.air&&P.strikeT<0&&P.dodgeT<=0&&!P.h.clip) P.shufT=0.32;
  if(P.shufT>0){ P.shufT-=dt; P.shufPh=(P.shufPh||0)+dt*9; const s=Math.sin(P.shufPh); AD(p,'lL',-0.6*Math.max(0,s)); AD(p,'lR',-0.6*Math.max(0,-s)); AD(p,'by',-0.03); }
  // breathing: heavier the lower the stamina; an exhausted fighter lets the blade drop
  if(!isFinite(P.fst)) P.fst=100; if(!isFinite(P.heading)) P.heading=0;
  if(D.on||P.lock){ const fat=clamp(1-P.fst/100,0,1)+(P.exh?0.3:0), br=Math.sin(G.clock*(1.6+2.4*fat)*TAU*0.5);
    AD(p,'ux',br*0.03*(0.4+fat)); AD(p,'aLz',br*0.04*fat); AD(p,'aRz',-br*0.04*fat); AD(p,'by',br*0.012*(0.4+fat));
    if(fat>0.55&&P.strikeT<0&&!P.block&&!P.charging&&!P.h.clip){ const d=Math.min(1,(fat-0.55)/0.45); AD(p,'aRx',0.55*d); AD(p,'ux',0.14*d); AD(p,'aLx',0.3*d); }
    if(P.exh&&Math.random()<dt*0.9) noise(0.5,500,250,0.8,0.035);
    if(D.on){ P.h.sweat=Math.min(1,(P.h.sweat||0)+dt*(0.004+fat*0.01)); skinSweat(P.h,P.h.sweat); } }
  if(P.cloth) clothTick(P.cloth,P.h.root,dt,P.clothSt); };
const _rest17=restAt; restAt=function(b){ _rest17(b); setTimeout(()=>{ P.h.sweat=0; skinSweat(P.h,0); },700); };

// ---------- the foe's body: direction of blows, breathing, misses, transformations, turning steps ----------
const _fa17=FEAT.foeAnim;
FEAT.foeAnim=function(e,p){ _fa17(e,p); if(!D.on||D.foe!==e) return; const c=e.dcfg, st=e.cstate, a=e.atk;
  const dt=clamp(G.clock-(e._fc||G.clock),0,0.1); e._fc=G.clock;
  if(p.walk===1) p.walk=clamp((e._sp||0)/3.0,0.45,1.12);
  // direction of the blow: combo blows alternate right, left, overhead; thrusts lunge
  if(st==='atk'&&a&&a.stage==='wind'){ const W=a.wind+(a.delay||0), f=clamp(e.t/W,0,1), v=f<0.85?-Math.sin(f/0.85*Math.PI/2):-1+2*(f-0.85)/0.15;
    const dir=a.type==='combo'?['r','l','o'][a.i%3]:a.type==='thrust'||a.type==='feint'?'t':null; e.h.sDir=dir; if(dir&&!e.h.real) applyDir(p,dir,v,0.8); e._lastDir=dir; }
  else if((st==='recover'||(st==='atk'&&a&&a.stage==='hit'))&&e.t<0.3&&e._lastDir&&!e.h.real){ applyDir(p,e._lastDir,1-e.t/0.3,0.8); }
  // a missed blow drags him forward off balance
  if(st==='recover'&&e.missed&&e.t<0.5){ const r=1-e.t/0.5; AD(p,'ux',0.4*r); AD(p,'bz',0.2*r); AD(p,'aRx',0.4*r); if(e.t<0.05&&!e._mt){ e._mt=true; dustAt(e.pos.x,e.pos.z,5,1); } } else e._mt=false;
  // fatigue
  if(!c.train){ e.fat=Math.max(0,(e.fat||0)-dt*(st==='circle'?0.035:st==='recover'?0.05:0.01)); const fat=e.fat, br=Math.sin(G.clock*(1.4+2.6*fat)*Math.PI+e.phase);
    AD(p,'ux',br*0.03*(0.4+fat)); AD(p,'aLz',br*0.04*fat); AD(p,'by',br*0.012*(0.4+fat));
    if(fat>0.6&&st==='circle'&&!e.h.clip){ const d=(fat-0.6)/0.4; AD(p,'aRx',0.5*d); AD(p,'ux',0.12*d); }
    if(fat>0.8&&Math.random()<dt*0.8) noise(0.45,450,220,0.8,0.03); }
  // second weapon held ready
  if(e.tf==='dual'&&(st==='circle'||st==='recover')&&!e.h.clip){ AD(p,'aLx',-0.7); AD(p,'aLz',0.15); }
  // turning on the spot
  const dh=angDiff(e._lf===undefined?e.facing:e._lf,e.facing)/Math.max(dt,1e-3); e._lf=e.facing;
  if(Math.abs(dh)>1.4&&(e._sp||0)<0.4&&!e.h.clip) e.shufT=0.3;
  if(e.shufT>0){ e.shufT-=dt; e.shufPh=(e.shufPh||0)+dt*9; const s=Math.sin(e.shufPh); AD(p,'lL',-0.6*Math.max(0,s)); AD(p,'lR',-0.6*Math.max(0,-s)); } };
const _pol17=FEAT.polish; const _rideRoot={position:P.pos,rotation:{y:0}};
FEAT.polish=function(dt,real){ _pol17(dt,real); if(P.mounted&&P.cloth){ _rideRoot.rotation.y=P.heading; clothTick(P.cloth,_rideRoot,real,P.clothSt); } };
FEAT.S17=S17; FEAT.PROPS=PROPS;

/* ======================================================================
   18. PERFORMANCE: a fixed set of four real point lights shared by all fires and torches
   (every extra light costs on every pixel), and cheaper skeletons for far or off-screen people
   ====================================================================== */
const LMGR={real:[],virt:[],t:0};
(function lightMgr(){ try{ scene.updateMatrixWorld(true); const list=[]; scene.traverse(o=>{ if(o.isPointLight) list.push(o); });
  for(const l of list){ l.visible=false; LMGR.virt.push(l); }
  for(let i=0;i<4;i++){ const r=mkPointLight(0xff7a2a,0,20,2); r.position.set(0,-80,0); scene.add(r); LMGR.real.push(r); } }catch(err){} })();
const _lw=new V();
FEAT.lightTick=function(){ if(!LMGR.real.length) return; const cx=camera.position.x, cz=camera.position.z, cand=[];
  for(const l of LMGR.virt){ if(!(l.intensity>0.01)) continue; let p=l.parent, on=true, dd=0; while(p&&dd++<24){ if(p.visible===false&&p!==l){ on=false; break; } p=p.parent; } if(!on) continue;
    l.getWorldPosition(_lw); const d=Math.hypot(_lw.x-cx,_lw.z-cz); if(d>(l.distance||30)+30) continue; cand.push({l,d,x:_lw.x,y:_lw.y,z:_lw.z}); }
  cand.sort((a,b)=>a.d-b.d);
  for(let i=0;i<LMGR.real.length;i++){ const r=LMGR.real[i], c=cand[i]; if(!c){ r.intensity=0; continue; } const fade=clamp(1-(c.d-(c.l.distance||30))/30,0,1);
    r.position.set(c.x,c.y,c.z); r.color.copy(c.l.color); r.intensity=c.l.intensity*fade; r.distance=c.l.distance; r.decay=c.l.decay; } };
const _post18=FEAT.post; FEAT.post=function(real){ _post18(real); FEAT.lightTick(); };
// skeleton level of detail: people far from the camera or behind it animate at a lower rate
const _fwd18=new V();
FEAT.animLod=function(h,dt){ if(!h||h===P.h||!h.root) return dt; const p=h.root.position, dx=p.x-camera.position.x, dz=p.z-camera.position.z, d=Math.hypot(dx,dz);
  camera.getWorldDirection(_fwd18); const behind=(dx*_fwd18.x+dz*_fwd18.z)<-2&&d>6;
  const every=behind?(d>20?8:4):d>70?4:d>40?2:1; if(every===1){ h._lacc=0; return dt; }
  h._lacc=(h._lacc||0)+dt; h._lfr=((h._lfr||0)+1)%every; if(h._lfr) return -1; const a=h._lacc; h._lacc=0; return a; };

/* ======================================================================
   19. MORE LIFE AND MORE FIGHT: eyes that follow, a camp that talks, a horse with weight,
   victory and defeat, opponents' entrances, quickstep, shield bash, flanking, wounds,
   new tricks, two against one, rematch and best scores
   ====================================================================== */
// ---------- where people look ----------
const _lk=new V(); let heroLookT=0, heroLook=null;
FEAT.lookPose=function(h,p){ if(!h.root||h.riding) return; const rp=h.root.position; if(Math.hypot(rp.x-camera.position.x,rp.z-camera.position.z)>45) return;
  let tx=null,ty=0,tz=0;
  if(h===P.h){ if(P.mounted) return;
    const L=(P.lock&&!P.lock.dead)?P.lock:(D.on?D.foe:null);
    if(L){ tx=L.pos.x; ty=L.pos.y+1.55; tz=L.pos.z; }
    else if(G.talk&&G.talk.e){ const t=G.talk.e.pos; tx=t.x; ty=t.y+1.5; tz=t.z; }
    else { heroLookT-=1/60; if(heroLookT<=0){ heroLookT=0.6; heroLook=null; let bd=6; for(const e of ents){ if(e===P||e.dead||!e.h||e.hostile) continue; const d=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(d<bd&&Math.abs(angDiff(P.heading,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)))<1.5){ bd=d; heroLook=e; } } }
      if(heroLook){ tx=heroLook.pos.x; ty=heroLook.pos.y+1.4; tz=heroLook.pos.z; } } }
  else { const d=Math.hypot(P.pos.x-rp.x,P.pos.z-rp.z); const duel=D.on&&D.pair?D.pair.some(x=>x&&x.h===h):D.on&&D.foe&&D.foe.h===h;
    if(duel||(d<7&&G.state==='play'&&!P.dead)){ tx=P.pos.x; ty=P.pos.y+(P.mounted?2.6:1.55); tz=P.pos.z; } }
  if(tx===null) return;
  const base=h.root.rotation.y+(p.bry||0)+(p.uy||0)*0.8, dx=tx-rp.x, dz=tz-rp.z, rel=angDiff(base,Math.atan2(dx,dz)); if(Math.abs(rel)>2.1) return;
  const dist=Math.hypot(dx,dz)||1, w=h.clip?0.5:1; p.hy=(p.hy||0)+clamp(rel,-1.05,1.05)*w; p.hx=(p.hx||0)+clamp(-Math.atan2(ty-(rp.y+1.55),dist)*0.8,-0.4,0.45)*w; };

// ---------- the camp talks, and people get up instead of popping up ----------
const _job19=FEAT.job;
FEAT.job=function(job,e,p,dt,ck,dist){ const ox=e.pos.x, oz=e.pos.z; const r=_job19(job,e,p,dt,ck,dist); if(!r) return r;
  const sitting=p.by<-0.3; e._sitK=clamp((e._sitK===undefined?(sitting?1:0):e._sitK)+(sitting?1:-1)*dt*1.6,0,1);
  if(!sitting&&e._sitK>0){ const k=e._sitK; p.by=lerp(p.by,-0.5,k); p.lL=lerp(p.lL,-1.4,k); p.lR=lerp(p.lR,-1.3,k); p.ux=lerp(p.ux,0.35,k); p.walk=(p.walk||0)*(1-k); e.pos.x=lerp(e.pos.x,ox,k); e.pos.z=lerp(e.pos.z,oz,k); }
  if(job==='eat'||(job==='sched'&&sitting&&e.sched&&e.sched.some(s=>s.job==='eat'))){ const t=G.clock*0.35+e.phase*2.1, talk=Math.sin(t)>0.55;
    if(talk&&p.aRx>-1.5){ p.aLx=-1.1+Math.sin(G.clock*3.1+e.phase)*0.35; p.aLz=0.35; p.uy+=Math.sin(G.clock*1.3)*0.15; p.hy=(p.hy||0)+Math.sin(G.clock*0.9+e.phase)*0.3; }
    else p.hx=(p.hx||0)+Math.max(0,Math.sin(G.clock*2.2+e.phase))*0.18; }
  return r; };

// ---------- opponents enter the ring each in their own way; victory, defeat, the defeated bows ----------
const _fa19=FEAT.foeAnim;
FEAT.foeAnim=function(e,p){ _fa19(e,p); const c=e.dcfg; if(!c) return; const t=e.t, st=e.cstate;
  if(st==='intro'){ const k=c.key; if(e.h.clip) clipOff(e.h);
    if(k==='persian'){ if(t<1.2){ p.aRx=-0.2; p.aLx=-1.25; p.ux=-0.05; } else if(t<2.0){ const u=(t-1.2)/0.8; p.aRx=lerp(-0.2,-2.9,u); p.aLx=-1.25; p.ux=-0.15*u; p.hx=-0.25*u; } else { p.aRx=lerp(-2.9,-1.2,Math.min(1,(t-2)/0.6)); p.aLx=-1.1; p.ux=0.1; } }
    else if(k==='spar'||k==='pair'){ if(t<1.4){ p.aRx=-2.35; p.aRz=0.55; p.uy=0.1; } else if(t<2.3){ const u=Math.sin((t-1.4)/0.9*Math.PI); p.ux=0.5*u; p.hx=0.35*u; p.aRx=-0.6; p.aLx=-0.3; } else { p.aRx=-1.0; } }
    else if(k==='fist'){ if(t<2.2){ p.aLz=0.3+0.3*Math.sin(t*6); p.aRz=-0.3-0.3*Math.sin(t*6+1.5); p.uy=0.28*Math.sin(t*3); p.by=0.03*Math.sin(t*6); p.aLx=-0.4; p.aRx=-0.4; p.hy=0.35*Math.sin(t*2.5); } else { const b=Math.abs(Math.sin(t*9)); p.aLx=-1.45; p.aRx=-1.45; p.aLz=-0.45*b; p.aRz=0.45*b; p.ux=0.15; if(b>0.97&&!e._clap){ e._clap=true; noise(0.06,300,120,1,0.1); } if(b<0.5) e._clap=false; } }
    else if(k==='amazon'){ if(t<2.4){ const w=t*11; p.aRx=-1.3+Math.sin(w)*0.9; p.aRz=-0.4+Math.cos(w)*0.5; p.aLx=-1.3+Math.sin(w+Math.PI)*0.9; p.aLz=0.4-Math.cos(w)*0.5; p.uy=0.15*Math.sin(t*2); } else { p.aRx=-2.0; p.aLx=-2.0; p.aRz=0.55; p.aLz=-0.55; p.ux=-0.1; } }
    else if(k==='veteran'){ if(t<1.2){ p.ux=-0.35; p.aRx=-2.6; p.aLx=-2.6; p.aLz=0.3; p.aRz=-0.3; } else if(t<2.2){ p.hy=Math.sin(t*9)*0.45; p.hx=0.15; p.aRx=-0.5; p.aLx=-0.4; } else { p.ux=0.12; p.aRx=-1.1; } } }
  if(st==='yield'&&!c.lethal&&(e.yT||0)>1.8){ if(e.h.clip) clipOff(e.h); const u=e.yT-1.8; p.lL=0; p.lR=0; p.by=0; p.ux=u<1.0?0.55*Math.sin(Math.min(1,u)*Math.PI):0.05; p.hx=u<1?0.35:0; p.aRx=u>1.0?-1.3:-0.3; p.aLx=-0.2; }
  if(e.tauntT>0){ if(e.h.clip) clipOff(e.h); p.aRx=-2.8; p.aLx=-2.8; p.aLz=0.4; p.aRz=-0.4; p.ux=-0.15; p.by=Math.abs(Math.sin(G.clock*8))*0.06; }
  // wounds show in the gait and the guard
  const I=e.inj; if(I&&D.on){ if(I.leg&&(e._sp||0)>0.5){ AD(p,'by',-0.06*I.leg*Math.max(0,Math.sin(e.phase*2))); AD(p,'ux',0.05*I.leg); } if(I.arm&&st==='circle') AD(p,'aRx',0.25*I.arm); }
  if(st==='atk'&&e.atk&&e.atk.type==='retreat'){ AD(p,'ux',-0.12); AD(p,'aRx',0.5); } };

// ---------- quickstep (C), roll on a double tap ----------
const _dg19=FEAT.dodge;
FEAT.dodge=function(){ if(!(D.on||P.lock)||P.mounted) return _dg19();
  if(G.clock-(P.qsAt||-9)<0.38){ P.qsT=0; P.qsAt=-9; return _dg19(); }
  if(G.state!=='play'||P.dead||P.air||G.cine||P.drinkT>0||(P.overT||0)>0||(P.qsCd||0)>0||P.bashT>0||P.loseT>0) return;
  if(P.strikeT>=0){ const k=P.strikeT/(P.strikeDur||0.35); if(k<0.55) return; P.strikeT=-1; }
  if(!dSpend(10)) return; const inp=readMove(); P.qsA=inp.len>0.2?Math.atan2(inp.x,inp.z):P.heading+Math.PI; P.qsT=0.2; P.qsAt=G.clock; P.qsCd=0.26; P.iframes=Math.max(P.iframes,0.17); P.dodgeAt=G.clock; P.block=false; FEAT.trainLate('dodge');
  noise(0.1,900,2000,1.4,0.07); for(let i=0;i<4;i++) smoke.emit(P.pos.x+rand(-0.3,0.3),P.pos.y+0.15,P.pos.z+rand(-0.3,0.3),rand(-0.8,0.8),rand(0.2,0.6),rand(-0.8,0.8),rand(0.35,0.6),0.8,0.68,0.52,0); };

// ---------- shield bash (G) ----------
FEAT.bash=function(){ if(G.state!=='play'||P.dead||P.mounted||!(D.on||NET.on)||P.bashT>0||P.strikeT>=0||P.dodgeT>0||P.drinkT>0||P.air||P.loseT>0) return;
  if((P.bashCd||0)>0){ floatText(P.pos.x,P.pos.y+2.8,P.pos.z,'Щит ще не готовий','block'); return; }
  if(P.exh){ floatText(P.pos.x,P.pos.y+2.8,P.pos.z,'Видихся','block'); return; } if(!dSpend(26)) return; P.bashT=0.62; P.bashHit=false; P.bashCd=2.4; P.block=false; P.charging=false; noise(0.12,500,250,1,0.06); };
function bashImpact(){ const fists=curWeapKey()==='fists'; let tgt=null, bd=2.8; for(const e of (D.pair||[D.foe])){ if(!e||e.out||e.dead) continue; const d=dP(e.pos); if(d<bd&&Math.abs(angDiff(P.heading,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)))<0.95){ bd=d; tgt=e; } }
  if(!tgt){ noise(0.1,300,150,1,0.05); return; } const e=tgt, ux=(e.pos.x-P.pos.x)/(bd||1), uz=(e.pos.z-P.pos.z)/(bd||1); if(D.pair) D.foe=e;
  const sx=P.pos.x+ux*0.7, sz=P.pos.z+uz*0.7; FEAT.impact(sx,P.pos.y+1.2,sz,fists?'dust':'wood',{x:ux,z:uz}); for(let i=0;i<10;i++){ const an=i/10*TAU; smoke.emit(e.pos.x+Math.sin(an)*0.5,e.pos.y+0.15,e.pos.z+Math.cos(an)*0.5,Math.sin(an)*1.5+ux*1.5,0.4,Math.cos(an)*1.5+uz*1.5,0.5,0.82,0.7,0.52,0); }
  pTone('sine',120,60,0.22,0.12); noise(0.16,220,90,1,0.22); G.shake=Math.max(G.shake,0.4); G.hitstop=0.07; stAdd('bash');
  // the same trick works less each time: a foe bashed again within a few seconds braces for it, the third time he catches the shield
  const recent=G.clock-(e.bashedAt||-99)<6; e.bashN=recent?(e.bashN||0)+1:1; e.bashedAt=G.clock;
  if(e.bashN>=3&&e.cstate!=='broken'&&e.cstate!=='stun'){ e.bashN=0; floatText(e.pos.x,e.pos.y+3.2,e.pos.z,'Перехопив щит!','hurt'); P.react={t:0.6,T:0.6,str:1,side:1,kind:'guard'}; P.hitStun=Math.max(P.hitStun||0,0.6); P.fst=Math.max(0,P.fst-15); P.kb.x-=ux*3; P.kb.z-=uz*3; if(e.cstate==='circle'||e.cstate==='recover') startAtk(e,'thrust',0.45); crowd(e.dcfg.key==='persian'?'cheer':'groan'); return; }
  const weak=e.bashN>=2;
  if(e.cstate==='atk'&&e.atk&&e.atk.stage==='wind'&&e.atk.type!=='charge'){ e.cstate='recover'; e.t=0; e.rec=weak?0.5:0.85; e.atk=null; if(e.ring) e.ring.visible=false; D.post=Math.min(100,D.post+(weak?6:16)); e.kb.x+=ux*3; e.kb.z+=uz*3; e.react={t:0.55,T:0.55,str:1,side:1,kind:'guard'}; floatText(e.pos.x,e.pos.y+3.2,e.pos.z,weak?'Збив, але він готовий':'Збив атаку!','heavy'); if(!weak) crowd('cheer'); }
  else if(['circle','recover','evade'].includes(e.cstate)){ const k=(fists||e.dcfg.ringOut?7:4.5)*(weak?0.5:1); e.kb.x+=ux*k; e.kb.z+=uz*k; D.post=Math.min(100,D.post+(weak?2:5)); e.react={t:0.45,T:0.45,str:weak?0.5:0.8,side:1,kind:'side'}; floatText(e.pos.x,e.pos.y+3,e.pos.z,weak?'Встояв':fists?'Поштовх!':'Удар щитом','info'); }
  else { e.kb.x+=ux*2; e.kb.z+=uz*2; }
  checkBreak(e); }

// ---------- hero, every frame: quickstep, bash, wounds, victory and defeat ----------
P.inj={leg:0,arm:0};
const _fp19=FEAT.footPose;
FEAT.footPose=function(p,dt){ _fp19(p,dt); if(P.mounted) return;
  if(P.qsCd>0) P.qsCd-=dt;
  if(P.qsT>0){ P.qsT-=dt; const k=Math.max(0,P.qsT/0.2), sp=13*Math.pow(k,0.7); P.pos.x+=Math.sin(P.qsA)*sp*dt; P.pos.z+=Math.cos(P.qsA)*sp*dt;
    const rel=angDiff(P.heading,P.qsA), side=Math.sin(rel), back=-Math.cos(rel); AD(p,'by',-0.1*k); AD(p,'ux',-0.18*back*k+0.08); AD(p,'uy',-side*0.3*k); AD(p,'bry',side*0.15*k); AD(p,'lzL',0.25*k); AD(p,'lzR',-0.25*k); AD(p,'aLz',0.3*k); }
  if(P.bashCd>0) P.bashCd-=dt;
  if(P.bashT>0){ P.bashT-=dt; const k=1-P.bashT/0.62; if(P.h.clip) clipOff(P.h); const L=P.lock&&!P.lock.dead?P.lock:D.foe; if(L&&k<0.3) P.heading=turnTo(P.heading,Math.atan2(L.pos.x-P.pos.x,L.pos.z-P.pos.z),14*dt);
    if(k<0.32){ const u=Math.sin(k/0.32*Math.PI/2); p.aLx=-1.25; p.aLz=-0.35*u; p.uy=0.55*u; p.ux=0.18*u; p.by=-0.14*u; p.bz=-0.12*u; p.aRx=-0.6; p.aRz=-0.5*u; p.lL=-0.35*u; p.lR=0.15*u; }
    else if(k<0.55){ const u=(k-0.32)/0.23, s=Math.sin(Math.min(1,u*1.3)*Math.PI/2); p.aLx=-1.25-0.45*s; p.aLz=-0.35+0.45*s; p.uy=0.55-1.0*s; p.ux=0.18+0.32*s; p.by=-0.14+0.04*s; p.bz=-0.12+0.42*s; p.aRx=-0.6+0.3*s; p.aRz=-0.5; p.lL=-0.35-0.45*s; p.lR=0.15+0.3*s;
      P.pos.x+=Math.sin(P.heading)*5.2*dt; P.pos.z+=Math.cos(P.heading)*5.2*dt; if(Math.random()<0.5) dustAt(P.pos.x,P.pos.z,1,0.8); }
    else { const u=(k-0.55)/0.45, r=1-u; p.aLx=-1.7*r-0.6*u; p.aLz=0.1*r; p.uy=-0.45*r; p.ux=0.5*r; p.bz=0.3*r; p.by=-0.1*r; p.lL=-0.8*r; p.lR=0.45*r; p.aRx=-0.3; }
    if(k>=0.45&&!P.bashHit){ P.bashHit=true; bashImpact(); } }
  if(D.on&&P.inj.leg&&P.speed>0.5){ AD(p,'by',-0.05*P.inj.leg*Math.max(0,Math.sin((P.phase||0)*2))); AD(p,'ux',0.04*P.inj.leg); }
  if(P.victT>0){ P.victT-=dt; const u=3.2-P.victT; if(P.h.clip) clipOff(P.h); const fists=curWeapKey()==='fists';
    if(u<1.5||!P.victFoe){ const s=Math.min(1,u/0.35); p.aRx=-2.95*s; p.aRz=0.15; p.uy=0.15; p.ux=-0.12*s; p.hx=-0.3*s; if(fists){ p.aLx=-2.8*s; p.aLz=0.3; } }
    else { const f=P.victFoe; P.heading=turnTo(P.heading,Math.atan2(f.pos.x-P.pos.x,f.pos.z-P.pos.z),6*dt); p.aLx=-1.35; p.aLz=0; p.aRx=-0.3; p.ux=0.15; } }
  if(P.loseT>0){ P.loseT-=dt; if(P.h.clip) clipOff(P.h); const b=Math.sin(G.clock*5); p.walk=0; p.lL=-1.5; p.lR=-0.2; p.by=-0.42+b*0.015; p.ux=0.45+b*0.06; p.aRx=0.1; p.aLx=-0.6; p.hx=0.35; } };
const _fm19=FEAT.footMove; FEAT.footMove=function(target,dt,run){ let t=_fm19(target,dt,run); if(P.bashT>0||P.qsT>0||P.loseT>0||P.victT>0) t=0; if(D.on&&P.inj.leg) t*=1-0.12*P.inj.leg; return t; };

// ---------- new tricks for each opponent ----------
A_PERS.lunge={col:'#ff3a22',sign:'Блок / убік',wind:0.75,dmg:17,range:3.0,arc:0.7,rec:1.15,pose:'thrust',dash:6.5};
A_VET.lunge={col:'#ff3a22',sign:'Блок / убік',wind:0.7,dmg:14,range:3.0,arc:0.7,rec:1.0,pose:'thrust',dash:5.5};
A_VET.retreat={col:'#ffd030',sign:'Відступає… обережно',wind:0.9,dmg:0,range:0,arc:0.1,rec:0.4,pose:'thrust',retreat:true};
A_FIST.drag={col:'#2ad8ff',sign:'Ухил: тягне до краю',wind:0.62,dmg:8,range:2.6,arc:0.9,rec:1.0,unb:true,grab:true,drag:true,pose:'grab'};
A_AMAZON.knifeDash={col:'#ff8a22',sign:'Ніж, потім ривок',wind:0.5,dmg:8,rec:0.3,pose:'throw',knife1:true};
Object.assign(FOE_CLIP,{lunge:'Dagger_Attack',drag:'PickUp',knifeDash:'Dagger_Attack2'});
const _cA19=chooseAtk;
chooseAtk=function(e,dist){ const c=e.dcfg, ph=D.phase, r=Math.random();
  if(!c.train){ if(c.key==='persian'&&ph>=2&&dist>4.2&&dist<9.5&&r<0.4) return 'lunge';
    if(c.key==='veteran'&&ph>=2&&dist<5&&r<0.18) return 'retreat';
    if(c.key==='fist'&&ph>=2&&dist<3.2&&r<0.22) return 'drag';
    if(c.key==='amazon'&&ph>=2&&dist>3.8&&dist<9&&r<0.35) return 'knifeDash'; }
  return _cA19(e,dist); };
function specialAtk(e,dt){ const a=e.atk, c=e.dcfg; if(!a||a.stage!=='wind') return; const A=c.A[a.type]||{}, W=a.wind+(a.delay||0), left=W-e.t, dx=P.pos.x-e.pos.x, dz=P.pos.z-e.pos.z, dist=Math.hypot(dx,dz)||1;
  const dash=A.dash||a.dash; if(dash){ if(left<0.28){ if(a.dir===undefined) a.dir=Math.atan2(dx,dz); const want=Math.max(0,dist-1.7), step=Math.min(want,dash/0.28*dt); e.pos.x+=Math.sin(a.dir)*step; e.pos.z+=Math.cos(a.dir)*step; e.facing=a.dir; if(Math.random()<0.6) dustAt(e.pos.x,e.pos.z,2,1.2); } }
  if(A.retreat){ e.pos.x-=dx/dist*3.6*dt; e.pos.z-=dz/dist*3.6*dt; if(left<=dt*1.5){ startAtk(e,'lunge',0.42); } }
  if(A.knife1&&left<=dt*1.5){ const an=Math.atan2(dx,dz); spawnArrow('enemy',e.pos.x+Math.sin(an),e.pos.y+1.6,e.pos.z+Math.cos(an),Math.sin(an),Math.cos(an),34,Math.round(A.dmg*c.dmg*D.dmgMul)); noise(0.12,1500,3000,1,0.12); startAtk(e,'thrust',0.45); if(e.atk) e.atk.dash=5; } }

// ---------- wounds: arms and legs ----------
function injure(o,part,who){ const I=o.inj||(o.inj={leg:0,arm:0}); if(I[part]>=2) return; I[part]++; const pos=o.pos;
  floatText(pos.x,pos.y+3.6,pos.z,(o===P?'Аргіс: ':'')+(part==='leg'?'поранена нога':'поранена рука')+(I[part]>1?' ×2':''),o===P?'hurt':'info'); }
const _lh19=landHit;
landHit=function(e,A,type){ const I=e.inj, m0=D.dmgMul; if(I&&I.arm) D.dmgMul*=1-0.15*I.arm; const hp0=P.hp, blk=P.block, g0=P.guardT||0; const r=_lh19(e,A,type); D.dmgMul=m0;
  if(r==='hit'&&A.drag&&!P.block){ const Ar=e.dcfg.arena, ox=P.pos.x-Ar.x, oz=P.pos.z-Ar.z, ol=Math.hypot(ox,oz)||1; P.kb.x+=ox/ol*8; P.kb.z+=oz/ol*8; e.kb.x+=ox/ol*5; e.kb.z+=oz/ol*5; floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'Тягне до краю!','hurt'); }
  if(r==='hit'&&P.hp<hp0&&!e.dcfg.train){ const legHit=['sweep','charge','grab','drag'].includes(type)||A.pose==='kick'; if(legHit&&(type==='sweep'||Math.random()<0.5)) injure(P,'leg'); else if(blk&&A.unb&&Math.random()<0.6) injure(P,'arm'); }
  return r; };
const _db19=FEAT.duelBlock;
FEAT.duelBlock=function(dmg,fx,fz,o){ const f0=P.fst, r=_db19(dmg,fx,fz,o); if(r&&P.inj.arm&&P.fst<f0) P.fst=Math.max(0,P.fst-(f0-P.fst)*0.3*P.inj.arm); return r; };

// ---------- flanking: a blow into the side of a committed attacker ----------
const _chH19=FEAT.champHit;
FEAT.champHit=function(e,dmg,fx,fz,src,proj){ const c=e.dcfg; if(src!=='player'||!D.on) return _chH19(e,dmg,fx,fz,src,proj);
  if(D.pair&&D.pair.includes(e)&&!e.out) D.foe=e;
  if(D.foe!==e) return _chH19(e,dmg,fx,fz,src,proj);
  const a=Math.atan2(fx-e.pos.x,fz-e.pos.z), rel=Math.abs(angDiff(e.facing,a)), committed=e.cstate==='atk'&&e.atk&&(e.atk.stage==='wind'||e.atk.stage==='run'), qs=G.clock-(P.qsAt||-9)<0.8, flank=rel>1.0&&rel<2.3&&(committed||qs);
  if(flank) dmg*=committed?1.4:1.2;
  const hp0=e.hp, wasAtk=committed; _chH19(e,dmg,fx,fz,src,proj); const lost=hp0-e.hp;
  if(lost>0&&!c.train){ if(flank){ floatText(e.pos.x,e.pos.y+3.9,e.pos.z,committed?'З флангу!':'Обхід!','heavy'); D.post=Math.min(100,D.post+(committed?12:6)); stAdd('flank');
      if(wasAtk&&e.cstate==='atk'&&e.atk&&e.atk.stage==='wind'){ e.cstate='recover'; e.t=0; e.rec=0.7; e.atk=null; if(e.ring) e.ring.visible=false; } checkBreak(e); }
    const heavy=proj&&proj.guardBreak; if(rel>1.2){ if(heavy||Math.random()<0.4) injure(e,'leg'); } else if(wasAtk&&(heavy||Math.random()<0.4)) injure(e,'arm'); } };
const _injHud=(()=>{ const d=document.createElement('div'); d.style.cssText='font-size:11px;color:#ffb08a;margin-top:2px;min-height:13px'; duelHud.appendChild(d); return d; })();
const _dhu19=duelHudUpdate;
duelHudUpdate=function(){ _dhu19(); if(!D.on||!D.foe) return; const I=D.foe.inj, J=P.inj, parts=[];
  if(I&&I.leg) parts.push(D.foe.who.split(' ').pop()+' кульгає'); if(I&&I.arm) parts.push('рука поранена'); if(J.leg) parts.push('Аргіс: нога'); if(J.arm) parts.push('Аргіс: рука');
  if(D.pair){ const o=D.pair.find(x=>x!==D.foe); if(o) parts.push(o.out?o.who+' вибув':o.who+': '+Math.max(0,Math.round(o.hp/o.maxHp*100))+'%'); }
  setT(_injHud,parts.join(' · ')); };

// ---------- two against one: the master's students ----------
DUELS.pair={key:'pair',pair:true,lethal:false,arena:{x:CAMP.x-44,z:CAMP.z-116,R:8.2},who:'Учні наставника',title:'Ольбій і Мадак, учні Скопасія',weapon:'wood',hp:150,dmg:0.55,A:A_PERS,shield:false,
  label:'ДВОЄ НА ОДНОГО',bannerT:'Двоє на одного',bannerS:'Тримай обох у полі зору: атакує той, під ким коло',phases:['','Двоє на одного','Учні розлютились','Останній натиск'],spd:[0,0.9,1.0,1.1],
  table:[null,[['thrust',0.5],['combo',0.3],['bash',0.2]],[['thrust',0.35],['combo',0.35],['feint',0.15],['bash',0.15]],[['combo',0.4],['thrust',0.3],['feint',0.15],['charge',0.15]]],
  far:()=> 'charge',sand:false,finisher:'Точний удар',want:[0,3.6,3.3,3.1],
  hint:'ЛКМ удар · ПКМ блок, вчасно: парирування · C відскок, 2×C перекат · G щит · обходь їх, щоб не стояти між двома',
  intro:[['Ольбій',LINE('duel-polish.olbii.01'),3.4],['Аргіс',LINE('duel-polish.arhis.01'),2.4]],
  p2:['Учні розлютились','Вони атакують частіше: не давай себе оточити',['Мадак',LINE('duel-polish.madak.01'),2.6]],
  p3:['Останній натиск','Обидва йдуть до кінця',['Ольбій',LINE('duel-polish.olbii.02'),2.4]]};
LOSE_LINES.pair=['Двоє завжди сильніші за одного, Аргісе. Ставай так, щоб ми заважали один одному.','Ти дивився на одного, а бив тебе другий!'];
(function pairFoes(){ const c=DUELS.pair, A=c.arena;
  const e1=spawnFoe(c,{tunic:'#5a6a3a',pants:'#3a3028',skin:'#d9a27a',hat:'wrap',hatC:'#8a6a42',belt:'#6a4426'},{}); e1.hostile=false; e1.who='Ольбій'; e1.h.handR.add(woodSword()); e1.home={x:A.x-1.3,z:A.z}; e1.pos.set(A.x-1.3,e1.pos.y,A.z);
  const e2=mkEnt('npc',A.x+1.3,A.z,Math.PI,{hostile:true,hp:c.hp,champ:true,look:{tunic:'#6a4a3a',pants:'#4a3d30',skin:'#c99070',hat:'hood',hatC:'#5a4a3a',belt:'#c9a227'}});
  e2.hostile=false; e2.dcfg=c; e2.home={x:A.x+1.3,z:A.z}; e2.cstate='wait'; e2.t=0; e2.who='Мадак'; e2.ring=makeRing('#ff3a22',0.8); e2.h.handR.add(woodSword()); c.foe2=e2; c.spect=[]; c.bonfire=DUELS.spar.bonfire;
  for(const e of [e1,e2]){ e.called=true; e.dangles=addDangles(e.h,'#2a1d14','#c9a227'); } })();
for(const k in DUELS){ const c=DUELS[k]; if(c.hint) c.hint=c.hint.replace('C ухил',k==='fist'?'C відскок, 2×C перекат · G поштовх':'C відскок, 2×C перекат · G щит'); }
const _sd19=startDuel;
startDuel=function(c){ const was=D.on; c=c||DUELS.persian; if(c.pair&&c.foe2&&c.foe2.cstate!=='wait') return; _sd19(c); if(!D.on||was) return;
  P.inj={leg:0,arm:0}; for(const k in DUELS){ const f=DUELS[k].foe; if(f) f.inj=null; } P.victT=0; P.loseT=0; P.bashT=0; P.qsT=0;
  if(c.pair){ const e1=c.foe, e2=c.foe2, A=c.arena; foeReset(e2); e2.inj=null; e2.cstate='intro'; e2.t=0; e2.cd=1.8; e2.hostile=true; e2.out=false; e1.out=false; e2.maxHp=e1.maxHp; e2.hp=e2.maxHp;
    e1.home={x:A.x-1.3,z:A.z}; e2.home={x:A.x+1.3,z:A.z}; const a=Math.atan2(P.pos.x-A.x,P.pos.z-A.z), r0=Math.min(5.5,A.R-2);
    e1.pos.set(A.x-Math.sin(a+0.45)*r0,0,A.z-Math.cos(a+0.45)*r0); e2.pos.set(A.x-Math.sin(a-0.45)*r0,0,A.z-Math.cos(a-0.45)*r0); e2.facing=e1.facing=a; D.pair=[e1,e2]; foeCloth(e2); }
  else D.pair=null; };
FEAT.startDuel=startDuel;
const _tp19=toPhase; toPhase=function(e,n){ if(e.dcfg.pair&&n<=D.phase) return; _tp19(e,n); };
const _dw19=duelWin;
duelWin=function(e){ const c=e.dcfg;
  if(c.pair&&D.pair&&D.on){ e.out=true; const o=D.pair.find(x=>x!==e); if(o&&!o.out){ e.cstate='yield'; e.t=0; e.yT=0; e.hostile=false; e.atk=null; if(e.ring) e.ring.visible=false; const A=c.arena, a=Math.atan2(e.pos.x-A.x,e.pos.z-A.z);
      e.home={x:A.x+Math.sin(a)*(A.R+2),z:A.z+Math.cos(a)*(A.R+2)}; D.foe=o; P.lock=o; banner(e.who+' вибув','Лишився '+o.who,2.4); crowd('cheer'); return; } }
  _dw19(e); P.victT=3.2; P.victFoe=c.lethal?null:e; e.yT=0; };
const _dl19=FEAT.duelLose;
FEAT.duelLose=function(why){ const c=D.cfg, ps=D.pair, f=D.foe; _dl19(why); if(!c||c.train) return; clipOff(P.h); P.loseT=1.8; P.victT=0;
  for(const e of (ps||[f])){ if(e){ e.tauntT=1.6; } } if(ps) setTimeout(()=>ps.forEach(x=>{ foeReset(x); x.out=false; }),1850); };
const _de19=duelEnd; duelEnd=function(){ _de19(); P.inj={leg:0,arm:0}; P.bashT=0; P.qsT=0; };
const _ch19=FEAT.champ;
FEAT.champ=function(e,dt){ const c=e.dcfg;
  if(e.tauntT>0) e.tauntT-=dt; if(e.cstate==='yield') e.yT=(e.yT||0)+dt; else e.yT=0;
  if(e.cstate==='yield'&&!c.lethal&&!e._yExt&&e.t>2.9){ e._yExt=true; e.t-=1.4; } if(e.cstate!=='yield') e._yExt=false;
  if(c&&c.pair&&e.cstate==='wait') e.called=true;
  const pairOn=c&&c.pair&&D.on&&D.cfg===c&&D.pair&&D.pair.includes(e)&&!e.out;
  if(pairOn){ const o=D.pair.find(x=>x!==e); if(o&&!o.out&&o.cstate==='atk'&&e.cstate==='circle') e.cd=Math.max(e.cd||0,0.45);
    const f=D.foe, st0=e.cstate; D.foe=e; if(D.on) specialAtk(e,dt); _ch19(e,dt); if(D.foe===e&&f!==e) D.foe=f;
    if((e.cstate==='atk'&&st0!=='atk')||(e.cstate==='broken'&&st0!=='broken')||(e.cstate==='stun'&&st0!=='stun')){ D.foe=e; P.lock=e; }
    if(o&&!o.out){ const dx=e.pos.x-o.pos.x, dz=e.pos.z-o.pos.z, d=Math.hypot(dx,dz)||0.01; if(d<2.2){ const k=(2.2-d)*0.5; e.pos.x+=dx/d*k; e.pos.z+=dz/d*k; o.pos.x-=dx/d*k; o.pos.z-=dz/d*k; } }
  } else { if(D.on&&D.foe===e) specialAtk(e,dt); const p0x=e.pos.x, p0z=e.pos.z; _ch19(e,dt); }
  // a wounded leg slows him down
  if(D.on&&e.inj&&e.inj.leg&&(e._mx||e._mz)){ const s=0.15*e.inj.leg; e.pos.x-=(e._mx||0)*dt*s; e.pos.z-=(e._mz||0)*dt*s; e.root.position.copy(e.pos); } };
// interaction label for the pair, and only when both students are free
const _inter19=FEAT.inter;
FEAT.inter=function(list){ const n0=list.length; _inter19(list); const c=DUELS.pair, A=c.arena;
  for(let i=list.length-1;i>=n0;i--){ const it=list[i]; if(it.x===A.x&&it.z===A.z&&it.r===A.R+2.5){ if(c.foe2&&c.foe2.cstate!=='wait') list.splice(i,1); else it.label=c.won?'Виклик+ '+Math.min(5,c.won)+': двоє учнів':'Бій з двома учнями'; } } };

// ---------- rematch and best scores ----------
const BEST=(()=>{ try{ return JSON.parse(localStorage.getItem('volya_best')||'{}')||{}; }catch(err){ return {}; } })();
const BNAME={persian:'Аршама',spar:'Скопасій',fist:'Тавр',amazon:'Аміта',veteran:'Савмак',pair:'Двоє учнів'};
const _ss19=showSummary;
showSummary=function(c,won){ const s=S17.st; const t=s?Math.max(1,G.clock-s.t0):0; _ss19(c,won); if(!s||!c||c.train) return; const g=c.bestGrade;
  if(won&&g){ const b=BEST[c.key]; const rank={S:5,A:4,B:3,C:2,D:1}; if(!b||rank[g]>rank[b.g]||(rank[g]===rank[b.g]&&t<b.t)) BEST[c.key]={g,t:Math.round(t)}; try{ localStorage.setItem('volya_best',JSON.stringify(BEST)); }catch(err){} }
  const rows=Object.keys(BNAME).filter(k=>BEST[k]).map(k=>'<span style="opacity:.8">'+BNAME[k]+'</span> <b>'+BEST[k].g+'</b> <span style="opacity:.6">'+Math.floor(BEST[k].t/60)+':'+String(BEST[k].t%60).padStart(2,'0')+'</span>').join(' · ');
  const can=!(c.lethal&&won); S17.last=c; S17.canRematch=can?G.clock+25:0;
  sumEl.insertAdjacentHTML('beforeend',(rows?'<div style="margin-top:8px;padding-top:6px;border-top:1px solid rgba(240,200,120,.25);font-size:11px;text-align:center">Найкращі: '+rows+'</div>':'')+(can?'<div style="text-align:center;margin-top:6px;color:#f6d890">Enter — ще раз</div>':'')); clearTimeout(sumEl._t); sumEl._t=setTimeout(()=>{ sumEl.style.display='none'; },can?16000:11000); };
FEAT.rematch=function(){ const c=S17.last; if(!c||D.on||G.state!=='play'||!S17.canRematch||G.clock>S17.canRematch||P.dead) return; if(c.lethal&&(!c.foe||c.foe.dead)) return;
  S17.canRematch=0; sumEl.style.display='none'; fadeEl.style.opacity=1;
  setTimeout(()=>{ const A=c.arena; if(c.foe) foeReset(c.foe); if(c.foe2){ foeReset(c.foe2); c.foe2.out=false; } if(P.mounted) dismountHorse(); P.pos.set(A.x+A.R-1.2,0,A.z); P.hp=100; P.fst=100; P.exh=false; P.loseT=0; P.victT=0; clipOff(P.h); startDuel(c); fadeEl.style.opacity=0; },550); };
FEAT.PAIR=DUELS.pair;

/* ======================================================================
   20. RENDERING BUDGET: arenas baked into a few meshes, far arenas hidden, soft contact shadows
   ====================================================================== */
// merge the static pieces of a group into one mesh per material look (hundreds of draw calls become a dozen)
const _msw=new V(), VC_MATS0=new Map();
function vcMatS(m){ const key=[m.type,m.emissive?m.emissive.getHexString():'',(m.emissiveIntensity||1).toFixed(2),(m.roughness||0).toFixed(2),(m.metalness||0).toFixed(2),m.flatShading?1:0,m.side,m.polygonOffset?1:0,m.depthTest?1:0].join('|');
  let r=VC_MATS0.get(key); if(!r){ r=m.clone(); r.color.set(0xffffff); r.vertexColors=true; r.map=null; grainify(r); VC_MATS0.set(key,r); } return r; }
function mergeStatic(g,skipFn){ if(!g) return 0; g.updateMatrixWorld(true); const inv=new T3.Matrix4().copy(g.matrixWorld).invert(), M=new T3.Matrix4(), buckets=new Map(), dead=[];
  g.traverse(o=>{ if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||o===g||o.userData._mergedOut) return; const m=o.material; if(!m||Array.isArray(m)||m.vertexColors||m.transparent||!(m.isMeshStandardMaterial||m._matte)||!o.visible||o.renderOrder||o.morphTargetInfluences) return;
    if(m.map&&!o.geometry.attributes.uv) return;
    let a=o, skip=false; while(a&&a!==g){ if(a.userData&&a.userData.flag||a.visible===false||(a.userData&&a.userData.gl)||(skipFn&&skipFn(a))) skip=true; a=a.parent; } if(skip) return;
    // plain colours share one material per look; a textured material keeps its own, with the shading in the vertices
    const tex=!!(m.map||m.normalMap||m.emissiveMap||m.alphaMap||m.roughnessMap);
    const key=tex?'id:'+m.uuid:[m.emissive?m.emissive.getHexString():'',(m.emissiveIntensity||1).toFixed(2),m.roughness.toFixed(2),m.metalness.toFixed(2),m.flatShading?1:0,m.side,m.polygonOffset?1:0,m.depthTest?1:0,m.alphaTest||0].join('|');
    let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(); if(!geo.attributes.normal) geo.computeVertexNormals(); _msw.setFromMatrixScale(o.matrixWorld); const ag=tex?null:geo.attributes.aG?geo.attributes.aG.array:grainOf(geo,m,_msw.x,_msw.y,_msw.z,o.geometry.type); M.multiplyMatrices(inv,o.matrixWorld); geo.applyMatrix4(M);
    // colour in the vertices, darker where the prop meets the ground (baked ambient occlusion)
    const pa=geo.attributes.position, n=pa.count, col=new Float32Array(n*3), c=tex?_white:m.color;
    for(let i=0;i<n;i++){ _msw.fromBufferAttribute(pa,i).applyMatrix4(g.matrixWorld); const hh=_msw.y-groundH(_msw.x,_msw.z), ao=0.6+0.4*smooth(0,1.1,hh); col[i*3]=c.r*ao; col[i*3+1]=c.g*ao; col[i*3+2]=c.b*ao; }
    const b=buckets.get(key)||{m,tex,pos:[],nrm:[],col:[],uv:[],ag:[],cast:false}; if(ag) b.ag.push(ag); b.pos.push(pa.array); b.nrm.push(geo.attributes.normal.array); b.col.push(col); if(tex) b.uv.push(geo.attributes.uv.array); b.cast=b.cast||o.castShadow; buckets.set(key,b); dead.push(o); geo.dispose(); });
  if(dead.length<3) return 0;
  g._merged=true;
  for(const o of dead) if(o.parent) o.parent.remove(o);
  const cat=arr=>{ const n=arr.reduce((s,a)=>s+a.length,0), out=new Float32Array(n); let off=0; for(const a of arr){ out.set(a,off); off+=a.length; } return out; };
  for(const b of buckets.values()){
    const geo=new T3.BufferGeometry(); geo.setAttribute('position',new T3.BufferAttribute(cat(b.pos),3)); geo.setAttribute('normal',new T3.BufferAttribute(cat(b.nrm),3)); geo.setAttribute('color',new T3.BufferAttribute(cat(b.col),3)); if(b.tex) geo.setAttribute('uv',new T3.BufferAttribute(cat(b.uv),2)); else geo.setAttribute('aG',new T3.BufferAttribute(cat(b.ag),3)); geo.computeBoundingSphere();
    const mesh=new T3.Mesh(geo,b.tex?vcMatT(b.m):vcMatS(b.m)); mesh.castShadow=b.cast; mesh.receiveShadow=true; mesh.userData._mergedOut=true; g.add(mesh); }
  return dead.length; }
const _white=new T3.Color(1,1,1), VC_MATT=new Map();
function vcMatT(m){ let r=VC_MATT.get(m.uuid); if(!r){ r=m.clone(); r.vertexColors=true; VC_MATT.set(m.uuid,r); } return r; }
let MERGED=0;
for(const k in DUELS){ const c=DUELS[k]; if(c.ring) try{ MERGED+=mergeStatic(c.ring); }catch(err){} }
FEAT.MERGED=()=>MERGED;
// arenas far from the camera are not drawn at all
let arenaVisT=0;
function arenaVis(real){ arenaVisT-=real; if(arenaVisT>0) return; arenaVisT=0.4; const cx=camera.position.x, cz=camera.position.z;
  for(const k in DUELS){ const c=DUELS[k], g=c.ring; if(!g||!g.parent) continue; const d=Math.hypot(c.arena.x-cx,c.arena.z-cz); const v=d<170||(D.on&&D.cfg===c); if(g.visible!==v) g.visible=v; } }
// soft contact shadows: a dark blur under every person and horse near the camera (keeps them grounded even with shadows off)
const BLOB_N=48, blobTex=radialTex([[0,'rgba(0,0,0,.55)'],[0.55,'rgba(0,0,0,.25)'],[1,'rgba(0,0,0,0)']]);
const blobs=new T3.InstancedMesh(new T3.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T3.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,fog:true}),BLOB_N);
blobs.frustumCulled=false; blobs.renderOrder=-2; scene.add(blobs); const _bo=new T3.Object3D();
function blobTick(){ let n=0; const cx=camera.position.x, cz=camera.position.z, put=(x,z,y,s,sz)=>{ if(n>=BLOB_N) return; const gy=floorAt(x,z); const h=Math.max(0,y-gy), f=Math.max(0.25,1-h*0.35); _bo.position.set(x,gy+(onSand(x,z)?0.11:0.045),z); _bo.rotation.set(0,0,0); _bo.scale.set(s*f,1,(sz||s)*f); _bo.updateMatrix(); blobs.setMatrixAt(n++,_bo.matrix); };
  if(!P.mounted) put(P.pos.x,P.pos.z,P.pos.y,1.0); else put(P.pos.x,P.pos.z,P.pos.y,1.5,2.6);
  for(const e of ents){ if(n>=BLOB_N) break; if(!e.root||!e.root.visible||e.dead) continue; const d=Math.hypot(e.pos.x-cx,e.pos.z-cz); if(d>45) continue; put(e.pos.x,e.pos.z,e.pos.y,e.H?1.5:(e.kind==='kid'?0.65:0.95),e.H?2.6:0); }
  if(typeof HS!=='undefined'&&HS.pos&&!P.mounted&&Math.hypot(HS.pos.x-cx,HS.pos.z-cz)<45) put(HS.pos.x,HS.pos.z,HS.pos.y||groundH(HS.pos.x,HS.pos.z),1.5,2.6);
  blobs.count=n; blobs.instanceMatrix.needsUpdate=true; }
// tiny cloth strips do not need to cast shadows
for(const C of [P.cloth||[]].concat(Object.values(DUELS).map(c=>c.foe&&c.foe.cloth||[]))) for(const S of C) S.segs.forEach(s=>s.traverse(o=>{ if(o.isMesh) o.castShadow=false; }));
const _post20=FEAT.post; FEAT.post=function(real){ _post20(real); arenaVis(real); blobTick(); };
{ const _ba20=buildArena; buildArena=function(c){ const g=_ba20(c); try{ MERGED+=mergeStatic(g); }catch(err){} return g; }; }

/* ======================================================================
   21. WAGON-HOUSES: smoke through the crown, baked geometry
   ====================================================================== */
for(const Y of (G.yurts||[])) try{ MERGED+=mergeStatic(Y.g); }catch(err){}
let yurtSmokeT=0;
const _post21=FEAT.post; FEAT.post=function(real){ _post21(real); yurtSmokeT-=real; if(yurtSmokeT>0) return; yurtSmokeT=0.35;
  for(const Y of YURTS){ if(!Y.hearth||!Y.crownY) continue; if(Math.hypot(Y.x-camera.position.x,Y.z-camera.position.z)>130) continue; const gust=1+0.5*Math.sin(G.clock*0.37);
    smoke.emit(Y.x+rand(-0.3,0.3),Y.base+Y.crownY+0.3,Y.z+rand(-0.3,0.3),WIND_DIR.x*rand(0.8,1.6)*gust,rand(1.0,1.8),WIND_DIR.z*rand(0.8,1.6)*gust,rand(4,6.5),0.22,0.19,0.17,0); } };
// the horse line: tethered horses graze and shift their weight
const _post22=FEAT.post; FEAT.post=function(real){ _post22(real); for(const T of TETHER){ const p=T.H.root.position; if(Math.hypot(p.x-camera.position.x,p.z-camera.position.z)>90) continue; T.t-=real; if(T.t<=0){ T.t=rand(4,10); T.graze=!T.graze; } animHorse(T.H,real,0,T.graze); } };

/* ======================================================================
   22. A LIVING NOMAD CAMP: hornless oxen, felt-making, herds outside the ring, the daily round,
   a running day-and-night clock, the sounds of the camp
   ====================================================================== */
