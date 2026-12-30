/* ================= Models ================= */
var _MATC, STATIC_G;
function matU(c){return grainify(new T3.MeshStandardMaterial({color:c,roughness:0.88,metalness:0}));}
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
function akinakGeo(){ if(AKINAK_GEO) return AKINAK_GEO; const P0=[], I=[], rows=[[-0.075,0.036,0.011],[-0.2,0.038,0.011],[-0.36,0.034,0.0095],[-0.5,0.027,0.008],[-0.59,0.016,0.006],[-0.65,0.0008,0.0008]];
  for(const [y,w,t] of rows) P0.push(w,y,0, 0,y,t, -w,y,0, 0,y,-t); for(let r=0;r<rows.length-1;r++) for(let k=0;k<4;k++){ const a=r*4+k,b=r*4+(k+1)%4; I.push(a,b,b+4,a,b+4,a+4); }
  let g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(P0,3)); g.setIndex(I); g=g.toNonIndexed(); g.computeVertexNormals(); return AKINAK_GEO=g; }
function weaponSword(color,guard){
  const g=new T3.Group(); g.userData.sword=true; const gold=new T3.MeshStandardMaterial({color:guard,metalness:0.55,roughness:0.35}), lea=mat('#3a2616');
  const grip=new T3.Mesh(new T3.CylinderGeometry(0.019,0.022,0.13,8),lea); grip.scale.z=0.8; grip.position.y=0.0; g.add(grip);
  for(const y of [-0.035,0,0.035]){ const r=new T3.Mesh(new T3.TorusGeometry(0.021,0.004,4,8).rotateX(Math.PI/2),gold); r.position.y=y; g.add(r); }
  for(const s of [-1,1]){ const b=new T3.Mesh(new T3.SphereGeometry(0.036,8,6),gold); b.scale.set(1.15,0.75,0.5); b.position.set(s*0.026,-0.075,0); b.rotation.z=s*0.5; g.add(b); }
  const pm=new T3.Mesh(new T3.CapsuleGeometry(0.016,0.07,3,8).rotateZ(Math.PI/2),gold); pm.position.y=0.078; g.add(pm);
  const bl=new T3.Mesh(akinakGeo(),new T3.MeshStandardMaterial({color,metalness:0.45,roughness:0.28,flatShading:true})); g.add(bl);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); return g;
}
// the sagaris: a long thin haft and a small head of iron, a narrow blade on one side and a pick on the other, bound on with rawhide
function weaponSagaris(col){ const g=new T3.Group(); g.userData.axe=true; const wood=mat('#6b4a2c'), iron=new T3.MeshStandardMaterial({color:col||'#8d9094',metalness:0.72,roughness:0.36}), lea=mat('#4a2c1a'), add=(geo,m,x,y,z)=>{ const o=new T3.Mesh(geo,m); o.position.set(x||0,y||0,z||0); o.castShadow=true; g.add(o); return o; };
  add(new T3.CylinderGeometry(0.0155,0.0135,0.86,8),wood,0,-0.27); add(new T3.SphereGeometry(0.02,8,6),wood,0,0.165); for(let i=0;i<9;i++) add(new T3.TorusGeometry(0.0165,0.0035,4,9).rotateX(Math.PI/2),lea,0,0.05-i*0.0125);
  // the eye round the haft
  add(new T3.CylinderGeometry(0.024,0.024,0.07,10),iron,0,-0.64); for(const y of [-0.598,-0.682]) add(new T3.TorusGeometry(0.0175,0.0045,4,9).rotateX(Math.PI/2),lea,0,y);
  const S=new T3.Shape(); S.moveTo(0.015,0.022); S.quadraticCurveTo(0.075,0.014,0.118,0.036); S.quadraticCurveTo(0.132,-0.002,0.112,-0.046); S.quadraticCurveTo(0.07,-0.018,0.015,-0.022); S.closePath();
  const bg=new T3.ExtrudeGeometry(S,{depth:0.02,bevelEnabled:false,curveSegments:10}).translate(0,0,-0.01), A=bg.attributes.position; for(let i=0;i<A.count;i++) A.setZ(i,A.getZ(i)*Math.max(0.05,1-Math.max(0,A.getX(i)-0.03)/0.095)); bg.computeVertexNormals(); add(bg,iron,0,-0.64);
  add(new T3.ConeGeometry(0.0145,0.135,6),iron,-0.085,-0.645).rotation.z=Math.PI/2+0.12; return g; }
// a light spear about as long as a man is tall: an ash shaft a thumb thick, a slim leaf of iron on a socket, a spike (or a Persian apple) at the butt
const SPEAR_K=0.80;
const spearLeaf=(()=>{ let g=null; return ()=>{ if(g) return g; const R=[[0,0.0125,0.0125],[0.09,0.0115,0.0115],[0.125,0.024,0.007],[0.165,0.030,0.008],[0.23,0.020,0.007],[0.30,0.001,0.001]], P0=[], I=[]; for(const [z,w,t] of R) for(let a=0;a<8;a++){ const f=a/8*TAU; P0.push(Math.cos(f)*w*(z>0.1&&a%4===0?1.12:1),Math.sin(f)*t,z); }
  for(let r=0;r<R.length-1;r++) for(let a=0;a<8;a++){ const q=r*8+a, n=r*8+(a+1)%8; I.push(q,n,q+8,n,n+8,q+8); } g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(P0,3)); g.setIndex(I); g=g.toNonIndexed(); g.computeVertexNormals(); return g; }; })();
function weaponSpear(len,tip,pome){ len*=SPEAR_K;
  const g=new T3.Group(); g.userData.shaft='z'; const z0=len*0.22-len/2, z1=len*0.72, iron=new T3.MeshStandardMaterial({color:tip,metalness:0.6,roughness:0.42});
  const sh=new T3.Mesh(new T3.CylinderGeometry(0.0115,0.0145,len,8),mat('#7a5836')); sh.rotation.x=Math.PI/2; sh.position.z=len*0.22; g.add(sh);
  const tp=new T3.Mesh(spearLeaf(),iron); tp.position.z=z1-0.05; g.add(tp);
  if(pome){ const pm=new T3.MeshStandardMaterial({color:pome,metalness:0.85,roughness:0.28}), b=new T3.Mesh(new T3.SphereGeometry(0.028,10,8),pm); b.position.z=z0-0.02; g.add(b); }
  else { const b=new T3.Mesh(new T3.ConeGeometry(0.013,0.09,8),iron); b.rotation.x=-Math.PI/2; b.position.z=z0-0.04; g.add(b); }
  const bd=new T3.Mesh(new T3.CylinderGeometry(0.0145,0.015,0.05,8),mat('#4a2a1a')); bd.rotation.x=Math.PI/2; bd.position.z=z1-0.075; g.add(bd);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); return g;
}
/* the Scythian bow: short, built of wood, horn and sinew. The grip lies deep, the shoulders bulge away from the archer, the ears turn forward again.
   Along z: the limbs; +y: towards the archer. The string is two straight halves that meet at the fingers (bowPull). */
const BOW_L=[[0,0],[0.002,0.05],[-0.045,0.105],[-0.092,0.175],[-0.098,0.245],[-0.06,0.325],[0.02,0.405],[0.105,0.47],[0.15,0.515],[0.148,0.55],[0.112,0.585]], BOW_T=[0.149,0.535], BOW_GEO=new Map();
function bowLimb(color,from){ const C=new T3.CatmullRomCurve3(BOW_L.map(q=>new V(0,q[0],q[1]))), N=44, K=8, P0=[], CL=[], I=[], horn=new T3.Color('#6f6246'), wood=new T3.Color(color), sinew=new T3.Color('#a68d62'), lea=new T3.Color('#5a1f16'), bone=new T3.Color('#cdb98c'), gold=new T3.Color('#d8a23c'), c=new T3.Color();
  for(let i=0;i<=N;i++){ const u=from+(1-from)*i/N, p=C.getPointAt(u), t=C.getTangentAt(u), ny=-t.z, nz=t.y, ear=smooth(0.8,0.93,u), w=lerp(lerp(0.0165,0.0215,smooth(0.05,0.35,u)),0.0095,smooth(0.4,0.85,u)), d=lerp(0.0175,0.0085,smooth(0.1,0.85,u))+0.003*ear, end=u>0.985?0.45:1;
    for(let k=0;k<K;k++){ const a=k/K*TAU, sx=Math.sin(a), cy=Math.cos(a); P0.push(sx*w*end,p.y+ny*cy*d*end,p.z+nz*cy*d*end);
      const band=[0.17,0.36,0.6,0.79].some(q=>Math.abs(u-q)<0.016); c.copy(u<0.13?lea:band?sinew:u>0.96?gold:u>0.82?bone:cy<-0.2?horn:wood); if(u<0.13) c.multiplyScalar(i%2?0.8:1.1); CL.push(c.r,c.g,c.b); }
    if(i) for(let k=0;k<K;k++){ const a=(i-1)*K+k, b=(i-1)*K+(k+1)%K, e=i*K+k, f=i*K+(k+1)%K; I.push(a,e,b,b,e,f); } }
  return {P0,CL,I}; }
function bowGeo(color,half){ const key=color+(half?'h':''); if(BOW_GEO.has(key)) return BOW_GEO.get(key); const L=bowLimb(color,half?0.1:0), n=L.P0.length/3, P1=L.P0.slice(), C1=L.CL.slice(), I1=L.I.slice(); if(!half){ for(let i=0;i<n;i++) P1.push(L.P0[i*3],L.P0[i*3+1],-L.P0[i*3+2]); C1.push(...L.CL); for(let i=0;i<L.I.length;i+=3) I1.push(L.I[i]+n,L.I[i+2]+n,L.I[i+1]+n); }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(P1,3)); g.setAttribute('color',new T3.Float32BufferAttribute(C1,3)); g.setIndex(I1); g.computeVertexNormals(); BOW_GEO.set(key,g); return g; }
let BOW_M=null, BOW_STR=null;
function bowMat(){ if(!BOW_M){ BOW_M=new T3.MeshStandardMaterial({vertexColors:true,roughness:0.5}); BOW_M.userData.grain=0; } return BOW_M; }
function weaponBow(color){ const g=new T3.Group(), b=new T3.Mesh(bowGeo(color),bowMat()); b.castShadow=true; g.add(b); if(!BOW_STR) BOW_STR=[new T3.CylinderGeometry(0.0022,0.0022,1,4).translate(0,0.5,0),new T3.MeshStandardMaterial({color:'#e4d8ba',roughness:0.8})]; g.userData.str=[1,-1].map(()=>{ const s=new T3.Mesh(BOW_STR[0],BOW_STR[1]); g.add(s); return s; }); g.userData.limbs=b; bowPull(g,0); return g; }
/* d: 0 at rest, 1 fully drawn; returns how far behind the grip the fingers hold the string */
const _bpA=new V(0,1,0), _bpD=new V(); function bowPull(g,d,full){ const U=g.userData, sy=1+0.45*d, sz=1-0.1*d; U.limbs.scale.set(1,sy,sz); const ty=BOW_T[0]*sy, tz=BOW_T[1]*sz, y=lerp(BOW_T[0],full||0.6,d); U.str.forEach((s,i)=>{ const z=i?-tz:tz; s.position.set(0,ty,z); _bpD.set(0,y-ty,d*(U.kz||0)-z); const l=_bpD.length(); s.quaternion.setFromUnitVectors(_bpA,_bpD.multiplyScalar(1/l)); s.scale.set(1,l,1); }); return y; }
/* the Persian spara: rods of osier drawn through one hide, tall as a man's chest (as on the reliefs and in the find from Dura-Europos); round it nothing of gold.
   It hangs from the arm but stays upright, whatever the arm does */
let SPARA=null;
function sparaMesh(){ if(!SPARA){ const t=canvasTex(256,512,(c,w,h)=>{ c.fillStyle='#4a3322'; c.fillRect(0,0,w,h); const n=22; for(let i=0;i<n;i++){ const x=8+i*(w-16)/n; for(let y=14;y<h-14;y+=4){ const v=Math.abs(((y/64)%2)-1)*n*0.5, k=Math.abs(i-n/2), show=((k+v)%6)<4.1; if(!show) continue; const g=c.createLinearGradient(x,0,x+9,0); g.addColorStop(0,'#6f5836'); g.addColorStop(0.45,i%2?'#b79c6a':'#a88b58'); g.addColorStop(1,'#5a4429'); c.fillStyle=g; c.fillRect(x,y,9,4.2); } } c.fillStyle='rgba(60,38,22,.9)'; c.fillRect(0,0,w,13); c.fillRect(0,h-13,w,13); c.strokeStyle='#c9b48a'; c.lineWidth=2; c.setLineDash([7,6]); c.strokeRect(6,6,w-12,h-12); });
    const g=new T3.BoxGeometry(0.66,1.24,0.035,10,1,1), p=g.attributes.position; for(let i=0;i<p.count;i++) p.setZ(i,p.getZ(i)-0.55*p.getX(i)*p.getX(i)); g.computeVertexNormals(); SPARA=[g,new T3.MeshStandardMaterial({map:t,roughness:0.9})]; } return new T3.Mesh(SPARA[0],SPARA[1]); }
const _spA=new T3.Quaternion(), _spB=new T3.Quaternion(), _spF=new V(), _spP=new V(), _spS=new V(), _spU=new V(0,1,0), _spL=new T3.Quaternion().setFromEuler(new T3.Euler(-0.08,0.3,0.05,'YXZ'));
function shield(color,wicker){
  if(wicker){ const s=sparaMesh(); s.position.set(0.05,-0.45,0.2); s.castShadow=true; const up=s.updateMatrixWorld; s.updateMatrixWorld=function(f){ const p=this.parent, o=this.userData.of; if(o&&p){ if(o.anim==='Death') this.quaternion.identity(); else { o.root.getWorldQuaternion(_spB); p.matrixWorld.decompose(_spP,_spA,_spS); _spP.y-=0.17; _spP.addScaledVector(_spF.set(0,0,1).applyQuaternion(_spB),0.13); this.position.copy(p.worldToLocal(_spP)); this.quaternion.copy(_spA.invert().multiply(_spB)); } } up.call(this,f); }; return s; }
  const s=new T3.Mesh(new T3.BoxGeometry(0.62,1.0,0.07),mat(color)); s.position.set(0.05,-0.45,0.2); s.castShadow=true;
  const b=new T3.Mesh(new T3.IcosahedronGeometry(0.1,0),mat('#c9a227')); b.position.z=0.05; s.add(b);
  /* a board on the left forearm stands upright before the body whatever the hand does; when he is down it lies with the arm */
  const up=s.updateMatrixWorld; s.updateMatrixWorld=function(f){ const p=this.parent, o=this.userData.of; if(o&&p){ if(o.anim==='Death') this.quaternion.identity(); else { o.root.getWorldQuaternion(_spB); _spB.multiply(_spL); p.matrixWorld.decompose(_spP,_spA,_spS); _spP.y-=0.06; _spP.addScaledVector(_spF.set(0,0,1).applyQuaternion(_spB),0.1); this.position.copy(p.worldToLocal(_spP)); this.quaternion.copy(_spA.invert().multiply(_spB)); } } up.call(this,f); };
  return s;
}
function basePose(){return {aLx:0,aLz:0.1,aRx:-0.35,aRz:-0.1,uy:0,ux:0,bx:0,by:0,bz:0,lL:0,lR:0,bry:0};}
function walkInto(p,phase,amt){ if(SKEL){ p.walk=amt; return; } const s=Math.sin(phase); p.lL=s*0.75*amt; p.lR=-s*0.75*amt; p.aLx+=-s*0.5*amt; p.by=Math.abs(Math.cos(phase))*0.07*amt; p.ux+=0.1*amt;}
/* an arm asked for in one frame is raised over a fifth of a second: bowmen used to have the bow up between two pictures */
const EASE_K=['aLx','aLz','aRx','aRz','ux','uy'];
function poseEase(h,p,dt){ const L=h._pe; if(!L||h.anim==='Death'||!(dt<0.12)||G.clock-h._pt>0.3){ const n=h._pe=L||{}; for(const k of EASE_K) n[k]=p[k]||0; h._pt=G.clock; return; } h._pt=G.clock; const m=11*dt; for(const k of EASE_K){ const w=p[k]||0, d=w-L[k]; L[k]=p[k]=d>m?L[k]+m:d<-m?L[k]-m:w; } }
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
  if(h.skel&&!h.hero) poseEase(h,p,dt);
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
