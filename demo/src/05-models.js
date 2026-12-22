/* ================= Models ================= */
var _MATC, STATIC_G;
function matU(c){return new T3.MeshStandardMaterial({color:c,roughness:0.88,metalness:0,flatShading:true});}
// shared materials: one material per colour, so the GPU switches state less and static props can be merged by colour
function mat(c){ if(!_MATC) _MATC=new Map(); const k=typeof c==='number'?c:String(c).toLowerCase(); let m=_MATC.get(k); if(!m){ m=matU(c); _MATC.set(k,m); } return m; }
const geo={
  torso:new T3.CylinderGeometry(0.3,0.43,0.95,7).translate(0,0.47,0), head:new T3.IcosahedronGeometry(0.24,1),
  arm:new T3.CylinderGeometry(0.085,0.075,0.7,6).translate(0,-0.35,0), hand:new T3.IcosahedronGeometry(0.085,0),
  leg:new T3.CylinderGeometry(0.11,0.09,0.9,6).translate(0,-0.45,0), boot:new T3.BoxGeometry(0.2,0.16,0.34),
  hood:new T3.ConeGeometry(0.27,0.66,7), wrap:new T3.IcosahedronGeometry(0.27,1), tiara:new T3.CylinderGeometry(0.2,0.25,0.42,8),
  belt:new T3.CylinderGeometry(0.34,0.34,0.1,7), beard:new T3.BoxGeometry(0.26,0.2,0.12),
  hTorso:new T3.CapsuleGeometry(0.37,1.12,4,10).rotateX(Math.PI/2).scale(0.92,1.1,1), hRump:new T3.IcosahedronGeometry(0.42,1),
  hNeck:new T3.CylinderGeometry(0.15,0.25,1.0,8).translate(0,0.45,0), hHead:new T3.CylinderGeometry(0.085,0.16,0.7,7).rotateX(Math.PI/2).translate(0,0,0.27), hSkull:new T3.IcosahedronGeometry(0.17,1),
  hThigh:new T3.CylinderGeometry(0.11,0.07,0.56,7).translate(0,-0.28,0), hShin:new T3.CylinderGeometry(0.055,0.048,0.48,6).translate(0,-0.24,0),
  hHoof:new T3.CylinderGeometry(0.06,0.08,0.11,6), hTail:new T3.CylinderGeometry(0.04,0.15,0.95,6).translate(0,-0.47,0),
  hEar:new T3.ConeGeometry(0.05,0.16,4), cloth:new T3.BoxGeometry(0.72,0.08,0.8)
};
function makeHumanoidProc(cfg){
  const mats=[]; const M=c=>{const m=matU(c); mats.push(m); return m;};
  const root=new T3.Group(), body=new T3.Group(), upper=new T3.Group(); root.add(body); upper.position.y=0.95; body.add(upper);
  const add=(parent,g,m,x,y,z)=>{const o=new T3.Mesh(g,m); o.position.set(x||0,y||0,z||0); o.castShadow=true; parent.add(o); return o;};
  const skin=M(cfg.skin), tunic=M(cfg.tunic), pants=M(cfg.pants), boots=M(cfg.boots||'#2a1d14');
  add(upper,geo.torso,tunic); add(upper,geo.belt,M(cfg.belt),0,0.14,0);
  add(upper,geo.head,skin,0,1.15,0);
  if(cfg.beard) add(upper,geo.beard,M(cfg.beard),0,1.0,0.14);
  const hm=M(cfg.hatC);
  if(cfg.hat==='hood'){const h=add(upper,geo.hood,hm,0,1.38,-0.04); h.rotation.x=-0.38;}
  else if(cfg.hat==='wrap'){const h=add(upper,geo.wrap,hm,0,1.27,-0.02); h.scale.set(1,0.72,1);}
  else if(cfg.hat==='tiara'){add(upper,geo.tiara,hm,0,1.4,0);}
  const mkArm=side=>{const g=new T3.Group(); g.position.set(side*0.41,0.82,0); upper.add(g); add(g,geo.arm,tunic); add(g,geo.hand,skin,0,-0.72,0); const hand=new T3.Group(); hand.position.y=-0.72; g.add(hand); return {g,hand};};
  const aR=mkArm(-1), aL=mkArm(1);
  const mkLeg=side=>{const g=new T3.Group(); g.position.set(side*0.16,0.95,0); body.add(g); add(g,geo.leg,pants); add(g,geo.boot,boots,0,-0.9,0.06); return g;};
  const legR=mkLeg(-1), legL=mkLeg(1);
  return {root,body,upper,armR:aR.g,armL:aL.g,handR:aR.hand,handL:aL.hand,legR,legL,mats,flashC:new T3.Color()};
}
function makeHorseProc(coat,mane,cloth){
  const mats=[]; const M=c=>{const m=matU(c); mats.push(m); return m;};
  const root=new T3.Group(), rig=new T3.Group(), body=new T3.Group();
  root.add(rig); rig.position.z=-0.8; rig.add(body); body.position.z=0.8;
  const add=(parent,g,m,x,y,z)=>{const o=new T3.Mesh(g,m); o.position.set(x||0,y||0,z||0); o.castShadow=true; parent.add(o); return o;};
  const cm=M(coat), mm=M(mane);
  add(body,geo.hTorso,cm,0,1.42,0); add(body,geo.hRump,cm,0,1.46,-0.62).scale.set(0.95,0.95,1.05); add(body,geo.hRump,cm,0,1.44,0.6).scale.set(0.92,1.0,0.95);
  const neck=new T3.Group(); neck.position.set(0,1.58,0.78); neck.rotation.x=0.85; body.add(neck);
  add(neck,geo.hNeck,cm);
  const mn=add(neck,new T3.BoxGeometry(0.07,0.95,0.16),mm,0,0.5,-0.17); mn.rotation.x=-0.08;
  const head=new T3.Group(); head.position.set(0,0.95,0.04); head.rotation.x=-0.1; head.scale.setScalar(1.15); neck.add(head);
  add(head,geo.hSkull,cm); add(head,geo.hHead,cm); add(head,geo.hEar,cm,0.08,0.17,-0.04); add(head,geo.hEar,cm,-0.08,0.17,-0.04);
  const tail=new T3.Group(); tail.position.set(0,1.6,-0.95); tail.rotation.x=-0.5; body.add(tail); add(tail,geo.hTail,mm);
  if(cloth){ add(body,geo.cloth,M(cloth),0,1.78,0.05); }
  const hoofM=M('#2a2018'); const knees=[];
  const legs=[[0.2,0.66],[-0.2,0.66],[0.2,-0.66],[-0.2,-0.66]].map(q=>{ const g=new T3.Group(); g.position.set(q[0],1.12,q[1]); body.add(g); add(g,geo.hThigh,cm);
    const k=new T3.Group(); k.position.y=-0.56; g.add(k); add(k,geo.hShin,cm); add(k,geo.hHoof,hoofM,0,-0.5,0.01); knees.push(k); return g; });
  return {root,rig,body,neck,head,tail,legs,knees,mats,flashC:new T3.Color(),phase:rand(0,6)};
}
function animHorseProc(Hs,dt,speed,grazing){
  const s=clamp(speed/17,0,1);
  Hs.phase+=dt*(4+speed*0.85);
  const a=0.12+0.6*s, p=Hs.phase;
  if(speed<0.3){ Hs.legs.forEach(l=>l.rotation.x=lerp(l.rotation.x,0,0.2)); Hs.knees.forEach(k=>k.rotation.x=lerp(k.rotation.x,0,0.2)); }
  else { const off=[0,0.6,Math.PI,Math.PI+0.6];
    for(let i=0;i<4;i++){ const ph=p+off[i]; Hs.legs[i].rotation.x=Math.sin(ph)*a; const bend=Math.max(0,Math.cos(ph))*(0.4+0.8*s); Hs.knees[i].rotation.x=i<2?bend:-bend*0.8; } }
  Hs.body.position.y=Math.abs(Math.sin(p))*0.14*s;
  const nk=grazing?1.7:0.85+Math.sin(p)*0.08*s+0.1*s;
  Hs.neck.rotation.x=lerp(Hs.neck.rotation.x,nk,Math.min(1,dt*5));
  Hs.tail.rotation.x=-0.5-0.5*s+Math.sin(p*0.5)*0.1;
}
function setFlash(h,f,red){
  if(red) h.flashC.setRGB(f*0.9,f*0.12,f*0.08); else h.flashC.setRGB(f,f*0.95,f*0.8);
  for(const m of h.mats){ if(!m.userData.base) m.userData.base=m.emissive.clone(); m.emissive.copy(m.userData.base).add(h.flashC); }
}
function seatRiderProc(h,Hs){ Hs.body.add(h.root); h.root.position.set(0,0.83,-0.05); h.legL.rotation.z=0.5; h.legR.rotation.z=-0.5; }
// an akinak: a double-edged blade with a ridge, narrowing to a sharp point, a butterfly guard and a crossbar pommel
let AKINAK_GEO=null;
function akinakGeo(){ if(AKINAK_GEO) return AKINAK_GEO; const P0=[], I=[], rows=[[-0.075,0.036,0.011],[-0.2,0.038,0.011],[-0.42,0.034,0.0095],[-0.6,0.027,0.008],[-0.72,0.016,0.006],[-0.8,0.0008,0.0008]];
  for(const [y,w,t] of rows) P0.push(w,y,0, 0,y,t, -w,y,0, 0,y,-t); for(let r=0;r<rows.length-1;r++) for(let k=0;k<4;k++){ const a=r*4+k,b=r*4+(k+1)%4; I.push(a,b,b+4,a,b+4,a+4); }
  let g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(P0,3)); g.setIndex(I); g=g.toNonIndexed(); g.computeVertexNormals(); return AKINAK_GEO=g; }
function weaponSword(color,guard){
  const g=new T3.Group(), gold=new T3.MeshStandardMaterial({color:guard,metalness:0.55,roughness:0.35}), lea=mat('#3a2616');
  const grip=new T3.Mesh(new T3.CylinderGeometry(0.019,0.022,0.13,8),lea); grip.scale.z=0.8; grip.position.y=0.0; g.add(grip);
  for(const y of [-0.035,0,0.035]){ const r=new T3.Mesh(new T3.TorusGeometry(0.021,0.004,4,8).rotateX(Math.PI/2),gold); r.position.y=y; g.add(r); }
  for(const s of [-1,1]){ const b=new T3.Mesh(new T3.SphereGeometry(0.036,8,6),gold); b.scale.set(1.15,0.75,0.5); b.position.set(s*0.026,-0.075,0); b.rotation.z=s*0.5; g.add(b); }
  const pm=new T3.Mesh(new T3.CapsuleGeometry(0.016,0.07,3,8).rotateZ(Math.PI/2),gold); pm.position.y=0.078; g.add(pm);
  const bl=new T3.Mesh(akinakGeo(),new T3.MeshStandardMaterial({color,metalness:0.45,roughness:0.28,flatShading:true})); g.add(bl);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); return g;
}
function weaponSpear(len,tip,pome){
  const g=new T3.Group(); g.userData.shaft='z';
  if(pome){ const pm=new T3.MeshStandardMaterial({color:pome,metalness:0.85,roughness:0.28}); const b=new T3.Mesh(new T3.SphereGeometry(0.07,8,6),pm); b.scale.set(1,1,0.9); b.position.z=len*0.22-len/2-0.05; g.add(b); const cr=new T3.Mesh(new T3.CylinderGeometry(0.03,0.045,0.06,6).rotateX(Math.PI/2),pm); cr.position.z=b.position.z-0.08; g.add(cr); }
  const sh=new T3.Mesh(new T3.CylinderGeometry(0.035,0.035,len,5),mat('#6b4a2a')); sh.rotation.x=Math.PI/2; sh.position.z=len*0.22; g.add(sh);
  const tp=new T3.Mesh(new T3.ConeGeometry(0.08,0.36,4),new T3.MeshStandardMaterial({color:tip,metalness:0.6,roughness:0.35,flatShading:true})); tp.rotation.x=Math.PI/2; tp.position.z=len*0.72+0.16; g.add(tp);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); return g;
}
function weaponBow(color){
  const g=new T3.Group(); const r=0.56;
  const tg=new T3.TorusGeometry(r,0.045,5,16,Math.PI); tg.rotateZ(Math.PI); tg.translate(0,r,0); tg.rotateY(-Math.PI/2);
  g.add(new T3.Mesh(tg,mat(color)));
  const tipM=new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.7,roughness:0.35}); [-1,1].forEach(sg=>{ const t=new T3.Mesh(new T3.SphereGeometry(0.055,6,4),tipM); t.position.set(0,r,sg*r); g.add(t); });
  const grip=new T3.Mesh(new T3.CylinderGeometry(0.055,0.055,0.16,6).rotateX(Math.PI/2),mat('#3a2414')); g.add(grip);
  const sg=new T3.CylinderGeometry(0.007,0.007,r*2,3); sg.rotateX(Math.PI/2);
  const st=new T3.Mesh(sg,new T3.MeshBasicMaterial({color:'#e8dcc0'})); st.position.y=r; g.add(st);
  return g;
}
let WICKER_TEX=null;
function shield(color,wicker){
  if(wicker&&!WICKER_TEX) WICKER_TEX=canvasTex(64,128,(c,w,h)=>{ c.fillStyle='#8a6a3a'; c.fillRect(0,0,w,h); for(let y=0;y<h;y+=4){ for(let x=0;x<w;x+=8){ const o=((y/4)|0)%2?4:0; c.fillStyle=((x+o)/8|0)%2?'#a8844a':'#6e5230'; c.fillRect(x+o,y,7,3); } } c.fillStyle='rgba(40,25,10,0.5)'; for(let x=4;x<w;x+=8) c.fillRect(x,0,1.5,h); c.strokeStyle='#4a2e18'; c.lineWidth=5; c.strokeRect(2,2,w-4,h-4); });
  const s=new T3.Mesh(new T3.BoxGeometry(0.62,1.0,0.07),wicker?new T3.MeshStandardMaterial({map:WICKER_TEX,roughness:0.95}):mat(color)); s.position.set(0.05,-0.45,0.2); s.castShadow=true;
  const b=new T3.Mesh(new T3.IcosahedronGeometry(0.1,0),mat('#c9a227')); b.position.z=0.05; s.add(b); return s;
}
function basePose(){return {aLx:0,aLz:0.1,aRx:-0.35,aRz:-0.1,uy:0,ux:0,bx:0,by:0,bz:0,lL:0,lR:0,bry:0};}
function walkInto(p,phase,amt){ if(SKEL){ p.walk=amt; return; } const s=Math.sin(phase); p.lL=s*0.75*amt; p.lR=-s*0.75*amt; p.aLx+=-s*0.5*amt; p.by=Math.abs(Math.cos(phase))*0.07*amt; p.ux+=0.1*amt;}
function applyPose(h,p,dt){
  if(h.skel){
    const C=h.clip; if(C){ C.t+=dt; if(!C.hold&&C.t>=C.dur) h.clip=null; }
    if(p.bx<-0.8){ h.anim='Death'; h.ts=1; h.clip=null; h.clipTime=null; for(const key in p) p[key]=0; }
    else if(h.clip){ const c=h.clip; h.anim=c.name; const fr=c.freeze||(c.freezeAt&&c.t>=c.freezeAt); h.ts=c.at!=null?1:(fr?1:c.ts); h.clipTime=c.at!=null?c.at:(fr?(c.frozenAt!=null?c.frozenAt:(c.frozenAt=Math.min(c.t,c.freezeAt||c.t)*c.ts)):null); if(!fr) c.frozenAt=null; h.fade=c.fade==null?0.1:c.fade;
      if(c.pure!==false){ p.aLx=0; p.aLz=0.1; p.aRx=0; p.aRz=-0.1; if(!c.keepBody){ p.uy*=0.35; p.ux*=0.3; } p.lL=0; p.lR=0; p.walk=0; } }
    else { const w=p.walk||0; h.anim=w>1.15?'Run':w>0.05?'Walk':(h.stance?'Attacking_Idle':'Idle'); h.ts=w>1.15?clamp(w/1.3,0.8,1.4):w>0.05?clamp(w,0.5,1.15):1; h.fade=0.22; h.clipTime=null; }
  }
  if(FEAT.idlePose&&h.headD) FEAT.idlePose(h,p);
  if(FEAT.lookPose&&h.headD) FEAT.lookPose(h,p);
  if(p.ad){ for(const key in p.ad) p[key]=(p[key]||0)+p.ad[key]; p.ad=null; }
  for(const key in p){ if(typeof p[key]==='number'&&!isFinite(p[key])) p[key]=0; }
  for(const o of [h.upper,h.armL,h.armR,h.legL,h.legR,h.kneeL,h.kneeR,h.headD]){ if(o&&o.rotation&&!(isFinite(o.rotation.x)&&isFinite(o.rotation.y)&&isFinite(o.rotation.z))) o.rotation.set(0,0,0); }
  if(h.body&&!(isFinite(h.body.position.y)&&isFinite(h.body.position.z)&&isFinite(h.body.rotation.x))){ h.body.position.set(0,0,0); h.body.rotation.set(0,0,0); }
  if(h.clipTime!=null&&!isFinite(h.clipTime)) h.clipTime=0;
  const k=1-Math.exp(-20*dt);
  h.armL.rotation.x=lerp(h.armL.rotation.x,p.aLx,k); h.armL.rotation.z=lerp(h.armL.rotation.z,p.aLz,k);
  h.armR.rotation.x=lerp(h.armR.rotation.x,p.aRx,k); h.armR.rotation.z=lerp(h.armR.rotation.z,p.aRz,k);
  h.upper.rotation.y=lerp(h.upper.rotation.y,p.uy,k); h.upper.rotation.x=lerp(h.upper.rotation.x,p.ux,k);
  h.body.rotation.x=lerp(h.body.rotation.x,p.bx,k); h.body.position.y=lerp(h.body.position.y,p.by,k); h.body.position.z=lerp(h.body.position.z,p.bz,k);
  h.legL.rotation.x=lerp(h.legL.rotation.x,p.lL,Math.min(1,k*1.5)); h.legR.rotation.x=lerp(h.legR.rotation.x,p.lR,Math.min(1,k*1.5));
  const lzL=p.lzL!=null?p.lzL+(h.riding?0.5:0):(h.riding?0.5:0), lzR=p.lzR!=null?p.lzR-(h.riding?0.5:0):(h.riding?-0.5:0); // a rider's thighs stay spread round the horse's barrel
  h.legL.rotation.z=lerp(h.legL.rotation.z,lzL,Math.min(1,k*1.5)); h.legR.rotation.z=lerp(h.legR.rotation.z,lzR,Math.min(1,k*1.5));
  h.body.rotation.y=p.bry;
  if(h.headD){ const kh=Math.min(1,k*0.45); h.headD.rotation.y=lerp(h.headD.rotation.y,clamp(p.hy||0,-1.1,1.1),kh); h.headD.rotation.x=lerp(h.headD.rotation.x,clamp(p.hx||0,-0.5,0.55),kh); }
  if(h.kneeL){ h.kneeL.rotation.x=lerp(h.kneeL.rotation.x,(p.lL<-0.5?1.2:0)+(p.kL||0),k); h.kneeR.rotation.x=lerp(h.kneeR.rotation.x,(p.lR<-0.5?1.2:0)+(p.kR||0),k); }
  if(h.elbowL){ h.elbowL.rotation.x=lerp(h.elbowL.rotation.x,p.eL||0,k); h.elbowR.rotation.x=lerp(h.elbowR.rotation.x,p.eR||0,k); }
  if(h.sync){ const sd=FEAT.animLod?FEAT.animLod(h,dt):dt; if(sd>=0){ h.sync(sd); if(h.ik) fistIKSolve(h); else if(h._fs) fistLook(h,false); } else h.ik=null; }
}
