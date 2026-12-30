/* ===== Hidden archers' contest at the camp target (never announced; starts when Argis hits the target on foot) ===== */
const CT={ring:null,line:null,perp:null,dummy:null,dummyBase:null,bundles:[],props:false};
/* straw: every stalk is a thin blade of its own, laid along a bundle and sticking out at its ends; ties of twine, a face of sackcloth, an old felt cap */
const strawMat=new T3.MeshStandardMaterial({vertexColors:true,roughness:0.95,side:T3.DoubleSide});
function strawGeo(fill){ const Ps=[], Cs=[], c=new T3.Color(), v=[new V(),new V(),new V(),new V()]; let sd=7; const R=()=>{ sd=(sd*16807)%2147483647; return sd/2147483647; };
  const tri=(a,b,e,h,l)=>{ c.set(h).multiplyScalar(l); for(const q of [a,b,e]){ Ps.push(q.x,q.y,q.z); Cs.push(c.r,c.g,c.b); } };
  const K={R,tri,
    /* a bundle about the line from A along D: r(t) its half width, 0..1; n stalks; out: how far they stick out at the ends */
    bundle(A,D,len,r,n,out,tone){ const X=new V(D.y||D.z?1:0,0,D.y||D.z?0:1), Y=new V().crossVectors(D,X).normalize(), P_=(t,a,k,o)=>o.copy(A).addScaledVector(D,t*len).addScaledVector(X,Math.cos(a)*r(clamp(t,0,1))*k).addScaledVector(Y,Math.sin(a)*r(clamp(t,0,1))*k), S=12, L=7;
      for(let i=0;i<L;i++) for(let j=0;j<S;j++){ const t0=i/L, t1=(i+1)/L, a0=j/S*TAU, a1=(j+1)/S*TAU, l=0.42+0.10*R(); P_(t0,a0,0.95,v[0]); P_(t0,a1,0.95,v[1]); P_(t1,a1,0.95,v[2]); P_(t1,a0,0.95,v[3]); tri(v[0],v[1],v[2],tone,l); tri(v[0],v[2],v[3],tone,l); }
      for(const t of [0,1]) for(let j=0;j<S;j++){ P_(t,j/S*TAU,0.95,v[0]); P_(t,(j+1)/S*TAU,0.95,v[1]); v[2].copy(A).addScaledVector(D,t*len); tri(v[0],v[1],v[2],tone,0.34); }
      for(let i=0;i<n;i++){ const a=R()*TAU, h=R(), w=0.006+0.007*R(), e=(R()-0.5)*0.35, t0=R()<0.4?-out*R():R()*0.7, t1=Math.min(1+out*R(),t0+0.35+0.5*R()), k0=1+0.05*R()+(t0<0?0.10*R():0), k1=1+0.05*R()+(t1>1?0.22*R():0), l=0.48+0.36*R(), tn=R()<0.18?'#b08a48':R()<0.3?'#efd592':tone;
        P_(t0,a,k0,v[0]); P_(t0,a+w/0.2,k0,v[1]); P_(t1,a+e+w/0.2,k1,v[2]); P_(t1,a+e,k1+0.01,v[3]); tri(v[0],v[1],v[2],tn,l); tri(v[0],v[2],v[3],tn,l*0.92); } },
    ring(A,D,r,h,col){ const X=new V(D.y?1:0,0,D.y?0:1), Y=new V().crossVectors(D,X), S=14; for(let j=0;j<S;j++) for(const [z0,r0,z1,r1,l] of [[-h,0.98,0,1.08,0.8],[0,1.08,h,0.98,1.05]]){ const f=(z,k,q,o)=>o.copy(A).addScaledVector(D,z).addScaledVector(X,Math.cos(q/S*TAU)*r*k).addScaledVector(Y,Math.sin(q/S*TAU)*r*k); f(z0,r0,j,v[0]); f(z0,r0,j+1,v[1]); f(z1,r1,j+1,v[2]); f(z1,r1,j,v[3]); tri(v[0],v[1],v[2],col,l); tri(v[0],v[2],v[3],col,l); } },
    /* a skin turned about the upright line: rows of [y, half width, half depth, shift forward] */
    skin(row,col,wr){ const S=22, f=(q,j,o)=>{ const a=j/S*TAU, k=1+wr*Math.sin(a*3+q[0]*31)+wr*0.6*Math.sin(a*7-q[0]*47); return o.set(Math.cos(a)*q[1]*k,q[0],Math.sin(a)*q[2]*k+(q[3]||0)); }; for(let i=1;i<row.length;i++) for(let j=0;j<S;j++){ f(row[i-1],j,v[0]); f(row[i-1],j+1,v[1]); f(row[i],j+1,v[2]); f(row[i],j,v[3]); const l=0.62+0.09*Math.sin(j*2.3+i*1.7); tri(v[0],v[1],v[2],col,l); tri(v[0],v[2],v[3],col,l); } } };
  fill(K); const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(Ps,3)); g.setAttribute('color',new T3.Float32BufferAttribute(Cs,3)); g.computeVertexNormals(); { const n=g.attributes.normal, M=new Map(), ks=[]; for(let i=0;i<n.count;i++){ const k=Math.round(Ps[i*3]*2e3)+','+Math.round(Ps[i*3+1]*2e3)+','+Math.round(Ps[i*3+2]*2e3); ks.push(k); let q=M.get(k); if(!q) M.set(k,q=new V()); q.x+=n.getX(i); q.y+=n.getY(i); q.z+=n.getZ(i); } for(let i=0;i<n.count;i++){ const q=M.get(ks[i]), l=q.length()||1; n.setXYZ(i,q.x/l,q.y/l,q.z/l); } } return g; }
const strawMan=()=>strawGeo(K=>{ const U=new V(0,1,0), X=new V(1,0,0), T='#d9b566';
  K.bundle(new V(0,0.42,0),U,1.22,t=>t<0.45?0.33-0.34*t:0.177+0.11*Math.sin((t-0.45)/0.55*2.6),260,0.13,T); K.bundle(new V(-0.62,1.50,0),X,1.24,t=>0.075+0.05*Math.sin(t*Math.PI),120,0.10,T);
  K.ring(new V(0,1.10,0),U,0.262,0.022,'#7a2a1e'); for(const s of [-1,1]) K.ring(new V(s*0.50,1.50,0),X,0.10,0.016,'#6d5636'); K.ring(new V(0,1.665,0),U,0.105,0.02,'#6d5636');
  K.skin([[1.66,0.085,0.085],[1.72,0.125,0.13,0.01],[1.82,0.165,0.175,0.02],[1.93,0.170,0.180,0.02],[2.03,0.130,0.140,0.01],[2.09,0.02,0.02]],'#b9a27c',0.02);
  /* the marks of coal: eyes and mouth */ const v=[0,1,2,3].map(()=>new V()); for(const [x,y,w,h] of [[-0.060,1.912,0.015,0.017],[0.064,1.918,0.017,0.014],[0.006,1.812,0.044,0.006]]){ const z=0.209-(Math.abs(x)*0.25); v[0].set(x-w,y-h,z); v[1].set(x+w,y-h*1.2,z); v[2].set(x+w,y+h,z); v[3].set(x-w,y+h,z); K.tri(v[0],v[1],v[2],'#1d1814',1); K.tri(v[0],v[2],v[3],'#1d1814',1); }
  K.skin([[1.955,0.192,0.200,0.01],[1.985,0.190,0.196,0.01],[2.07,0.160,0.165,0.0],[2.17,0.095,0.10,-0.03],[2.26,0.045,0.05,-0.09],[2.29,0.005,0.005,-0.13]],'#5d4634',0.03);
  /* the cord to the rope above */ K.bundle(new V(0,2.10,0),U,0.36,()=>0.010,0,0,'#8a744c'); });
const strawSheaf=()=>strawGeo(K=>{ K.bundle(new V(0,-0.42,0),new V(0,1,0),0.84,t=>0.17+0.20*Math.pow(Math.abs(t-0.5)*2,1.7),150,0.16,'#dcb865'); K.ring(new V(0,0,0),new V(0,1,0),0.185,0.025,'#7a5a30'); });
function initContest(){
  const T=G.target; const toCamp=G.rangeDir?new V(G.rangeDir.x,0,G.rangeDir.z).normalize():new V(CAMP.x-T.x,0,CAMP.z-T.z).normalize();
  CT.line={x:T.x+toCamp.x*21,z:T.z+toCamp.z*21};
  CT.perp={x:-toCamp.z,z:toCamp.x};
  CT.to=toCamp; CT.ring=makeRing('#f2c65c',0.8); CT.ring.scale.setScalar(2.2); CT.ring.position.set(CT.line.x,groundH(CT.line.x,CT.line.z)+0.06,CT.line.z);
  // straw dummy on a rope between two posts, beside the target
  { const fx=T.x-CT.perp.x*2.2+toCamp.x*0.6, fz=T.z-CT.perp.z*2.2+toCamp.z*0.6; const pole=new T3.Mesh(new T3.CylinderGeometry(0.05,0.06,4.2,5),mat('#5a3e26')); pole.position.set(fx,groundH(fx,fz)+2.1,fz); pole.castShadow=true; scene.add(pole);
    const rib=new T3.Mesh(new T3.PlaneGeometry(1.4,0.28).translate(0.7,0,0),new T3.MeshStandardMaterial({color:'#d8301e',side:T3.DoubleSide,roughness:0.8,emissive:new T3.Color('#4a0a04')})); rib.position.set(fx,groundH(fx,fz)+4.0,fz); scene.add(rib); CT.ribbon=rib; }
  const dOff=G.rangeDir?-15:7, bx=T.x+CT.perp.x*dOff, bz=T.z+CT.perp.z*dOff; CT.dummyBase={x:bx,z:bz};
  const wood=mat('#5a3e26');
  for(const sgn of [-1,1]){ const px=bx+CT.perp.x*6*sgn, pz=bz+CT.perp.z*6*sgn; const post=new T3.Mesh(new T3.CylinderGeometry(0.07,0.09,2.6,5),wood); post.position.set(px,groundH(px,pz)+1.3,pz); post.castShadow=true; scene.add(post); }
  const rope=new T3.Mesh(new T3.CylinderGeometry(0.015,0.015,12,4),mat('#c9b48a')); rope.rotation.z=Math.PI/2; rope.rotation.y=Math.atan2(CT.perp.x,CT.perp.z)-Math.PI/2; rope.position.set(bx,groundH(bx,bz)+2.45,bz); scene.add(rope);
  const d=new T3.Group(), straw=mat('#d8b46c'); { const m=new T3.Mesh(strawMan(),strawMat); m.rotation.y=Math.atan2(toCamp.x,toCamp.z); d.add(m); }
  d.traverse(o=>{if(o.isMesh)o.castShadow=true;}); d.position.set(bx,groundH(bx,bz),bz); scene.add(d); CT.dummy=d;
  let SP; for(let i=0;i<2;i++){ const sp=throwSpot(i); for(let k=0;k<4;k++){ const pm=new T3.Mesh(k?SP:(SP=strawSheaf()),strawMat); const ox=sp.x+CT.perp.x*sp.s*1.2+rand(-0.5,0.5), oz=sp.z+CT.perp.z*sp.s*1.2+rand(-0.5,0.5); pm.position.set(ox,groundH(ox,oz)+0.28+(k===3?0.45:0),oz); pm.rotation.set(rand(0,3),rand(0,3),0); pm.castShadow=true; scene.add(pm); } }
  const SH=strawSheaf(); for(let i=0;i<BUNDLES;i++){ const m=new T3.Mesh(SH,strawMat); m.visible=false; m.castShadow=true; scene.add(m); CT.bundles.push({m,live:false,x:0,y:0,z:0,vx:0,vy:0,vz:0}); }
}
const ROUNDS=[null,{name:'Мішень на вітрі',arrows:3,wind:0.55,info:'Три стріли. Вітер зносить стрілу: дивись на червону стрічку і бери поправку.'},
  {name:'Опудало на мотузці',arrows:4,wind:0.8,info:'Опудало бігає швидко. П\'ятнадцять секунд, чотири стріли. Влучання в голову дає 3 очки.'},
  {name:'В\'язанки в небі',arrows:5,wind:1,info:'Діти підкидають п\'ять в\'язанок соломи з обох боків. П\'ять стріл, жодної зайвої.'}];
const WIN_PTS=22, MAX_PTS=36, BUNDLES=5;
const inRing=()=>!P.mounted&&Math.hypot(P.pos.x-CT.line.x,P.pos.z-CT.line.z)<2.4;
const miniActive=()=>G.arch.state==='round'&&inRing();
/* every round is shot from its own mark: before the target, before the dummy on its rope, and close under the thrown sheaves. The round begins when Argis has walked there */
function ctStation(n){ const T=G.target, c=CT.to; let x=T.x+c.x*21, z=T.z+c.z*21; if(n===2){ x=CT.dummyBase.x+c.x*17; z=CT.dummyBase.z+c.z*17; } else if(n===3){ x=T.x+c.x*16-CT.perp.x*2.2; z=T.z+c.z*16-CT.perp.z*2.2; } CT.line.x=x; CT.line.z=z; CT.ring.position.set(x,groundH(x,z)+0.06,z); CT.ring.visible=true; contestCrowd(true); }
const CT_GO=[null,'Стань на рубіж, у золоте коло','Перейди до опудала на мотузці: воно збоку від мішені','Перейди ближче до мішені: в\'язанки летітимуть над нею'];
function trialUI(){
  const el=$('#trial'); if(!el) return; const A=G.arch;
  const on=['ready','walk','count','round','between'].includes(A.state); el.hidden=!on; if(!on) return;
  el.querySelector('.tag').textContent='Змагання лучників';
  let t;
  if(A.state==='ready') t=CT_GO[1];
  else if(A.state==='walk'||A.state==='between') t='Коло '+(A.round+1)+' з 3 · Очки '+A.pts+' з '+WIN_PTS+' · '+CT_GO[A.round+1]+(A.state==='walk'?' · '+Math.max(1,Math.round(Math.hypot(P.pos.x-CT.line.x,P.pos.z-CT.line.z)))+' м':'');
  else if(A.state==='count') t='Приготуйся…';
  else t='Коло '+A.round+' з 3 · Очки '+A.pts+' з '+WIN_PTS+' · Стріли '+A.arrows+' · Вітер '+(A.wind>0?'→ ':'← ')+(Math.abs(A.wind)>0.7?'сильний':Math.abs(A.wind)>0.4?'помірний':'слабкий')+(A.round===2&&A.state==='round'?' · '+Math.max(0,Math.ceil(A.t))+' с':'')+(fpMode()?' · ЛКМ: натягнути':' · Q: режим лучника');
  if(A.state==='round'&&!inRing()) t+=' · повернись у коло';
  $('#trialMain').textContent=t;
}
function contestCrowd(on){
  const A=G.archer, kids=G.kids||[], L=CT.line, back={x:(CAMP.x-L.x),z:(CAMP.z-L.z)}; const bl=Math.hypot(back.x,back.z)||1; back.x/=bl; back.z/=bl;
  const aim=G.arch.state!=='idle'&&(G.arch.round===1&&['walk','between'].includes(G.arch.state)||G.arch.round===2&&['count','round'].includes(G.arch.state))?CT.dummyBase:G.target, face=Math.atan2(aim.x-L.x,aim.z-L.z);
  if(on){
    if(A){ if(A.job!=='watch') A.savedJob=A.job; A.job='watch'; A.watchPos={x:L.x+CT.perp.x*3.2,z:L.z+CT.perp.z*3.2}; A.watchFace=face; }
    kids.forEach((k,i)=>{ if(k.job!=='watch') k.savedJob=k.job; k.job='watch'; k.watchPos={x:L.x+back.x*3.5+CT.perp.x*(i?-1.8:-0.4),z:L.z+back.z*3.5+CT.perp.z*(i?-1.8:-0.4)}; k.watchFace=face;
      /* they come running from the camp: one who is still far away starts from behind the shooters' backs */
      if(Math.hypot(k.pos.x-L.x,k.pos.z-L.z)>26){ const x=L.x+back.x*15+CT.perp.x*(i?-2:2), z=L.z+back.z*15+CT.perp.z*(i?-2:2); k.pos.set(x,groundH(x,z),z); k.asleep=false; } });
  } else {
    if(A&&A.savedJob){ A.job=A.savedJob; }
    kids.forEach(k=>{ if(k.savedJob){ k.job=k.savedJob; } });
  }
}
function cheer(big){ const all=[G.archer,...(G.kids||[])]; all.forEach(e=>{ if(e) e.cheerT=big?1.6:0.8; }); noise(0.5,600,1600,0.8,big?0.25:0.12); tone('triangle',520,780,0.25,0.08,0.05); }
function startOffer(){
  const A=G.arch, ar=G.archer; A.state='offer';
  if(ar){ ar.talking=true; G.talk={e:ar}; }
  P.drawing=false; aimLine.visible=false; sfx.horn();
  lines([
    ['Лучник',LINE('archery-contest.luchnyk.01'),2.8],
    ['Лучник',LINE('archery-contest.luchnyk.02'),5],
    ['Лучник',LINE('archery-contest.luchnyk.03',WIN_PTS,MAX_PTS),4.4],
    ['Лучник',LINE('archery-contest.luchnyk.04'),3.4],
    ['Аргіс',LINE('archery-contest.arhis.01'),2.6]
  ],()=>{ if(ar) ar.talking=false; G.talk=null; A.state='ready'; A.round=0; A.pts=0; ctStation(1); banner('Змагання лучників','Стань у золоте коло',2.6); trialUI(); });
}
function startRound(n){
  const A=G.arch; A.round=n; A.state='count'; A.t=2.4; A.pend=null; A.arrows=ROUNDS[n].arrows; A.thrown=0; A.tt=0;
  A.wind=(Math.random()<0.5?-1:1)*ROUNDS[n].wind*rand(0.6,1);
  banner('Коло '+n+' · '+ROUNDS[n].name,ROUNDS[n].info,2.4);
  if(n===2){ CT.dummy.userData.t=0; }
  trialUI();
}
function addPts(n,x,y,z,label){ const A=G.arch; A.pts+=n; floatText(x,y,z,'+'+n+(label?' · '+label:''),'heavy'); cheer(n>=3); trialUI(); }
function endRound(){
  const A=G.arch;
  if(A.round<3){ A.state='between'; A.t=2.2; ctStation(A.round+1); banner('Коло '+A.round+' завершено','Очки: '+A.pts,2);
    if(A.round===2){ (G.kids||[]).forEach((k,i)=>{ const sp=throwSpot(i); k.watchPos={x:sp.x,z:sp.z}; k.watchFace=Math.atan2(CT.line.x-sp.x,CT.line.z-sp.z); }); bark('Лучник',LINE('archery-contest.luchnyk.05'),3.2); }
    trialUI(); return; }
  CT.ring.visible=false; contestCrowd(false);
  if(A.pts>=WIN_PTS){ A.state='done'; P.arrowLvl=2; MAXA+=6; P.arrows=MAXA; sfx.will(); cheer(true);
    banner('Перемога!','Очки: '+A.pts+' з '+MAX_PTS,3);
    toast('Стріли II: тригранні наконечники, сагайдак +6 (тепер '+MAXA+')');
    lines([['Лучник',LINE('archery-contest.luchnyk.06'),5.5],['Аргіс',LINE('archery-contest.arhis.02'),3]]);
  } else { A.state='lost'; banner('Майже','Очки: '+A.pts+' з '+WIN_PTS,2.6);
    lines([['Лучник',LINE('archery-contest.luchnyk.07'),3.6]]); }
  trialUI();
}
function onTargetHit(p,d){
  const A=G.arch, tg=G.target, ty=groundH(tg.x,tg.z)+2.4;
  tone('sine',240,90,0.12,0.35); noise(0.06,1800,800,1,0.2);
  if(A.state==='round'&&p.mini){
    if(A.round===1){ const pts=d<0.22?3:d<0.48?2:1; addPts(pts,tg.x,ty,tg.z,pts===3?'яблучко':''); }
    else floatText(tg.x,ty,tg.z,'Не та ціль','block');
    return;
  }
  if(A.state==='done'){ floatText(tg.x,ty,tg.z,'В ціль','info'); return; }
  if(P.mounted) return;
  if(A.state==='idle') startOffer();
}
function miniHit3D(p){
  const A=G.arch, gp=p.g.position;
  const T=G.target, ty=groundH(T.x,T.z)+1.3, dxz=Math.hypot(T.x-gp.x,T.z-gp.z), dy=gp.y-ty;
  if(dxz<0.9&&Math.abs(dy)<0.85){ const d=Math.hypot(dxz*0.85,dy);
    if(d<0.85){ const l=Math.hypot(p.vx,p.vz)||1; gp.set(T.x-p.vx/l*0.62,gp.y,T.z-p.vz/l*0.62); stuckArrows.push(p.g); if(stuckArrows.length>10) scene.remove(stuckArrows.shift()); onTargetHit(p,d*1.1); return true; } }
  if(A.state==='round'&&A.round===2){ const D=CT.dummy.position; if(Math.hypot(D.x-gp.x,D.z-gp.z)<0.5&&gp.y>D.y+0.55&&gp.y<D.y+2.3){ scene.remove(p.g);
      for(let i=0;i<14;i++) sparks.emit(D.x,gp.y,D.z,rand(-2,2),rand(0.5,3),rand(-2,2),rand(0.3,0.6),0.95,0.8,0.45,6);
      CT.dummy.rotation.z=0.5*(Math.random()<0.5?-1:1); addPts(gp.y>D.y+1.8?3:1,D.x,D.y+2.6,D.z,gp.y>D.y+1.8?'в голову':'опудало'); return true; } }
  if(A.state==='round'&&A.round===3){ for(const b of CT.bundles){ if(!b.live) continue; if(Math.hypot(b.x-gp.x,b.y-gp.y,b.z-gp.z)<0.68){ b.live=false; b.m.visible=false; scene.remove(p.g);
      for(let i=0;i<26;i++) sparks.emit(b.x,b.y,b.z,rand(-3,3),rand(-1,3),rand(-3,3),rand(0.4,0.9),0.95,0.82,0.45,6);
      addPts(3,b.x,b.y+0.8,b.z,'в\'язанка'); return true; } } }
  return false;
}
function miniHitTest(p,x,z){
  const A=G.arch; if(A.state!=='round'||!p.mini) return false;
  if(A.round===2){ const D=CT.dummy.position; if(Math.hypot(D.x-x,D.z-z)<0.75){ for(let i=0;i<14;i++) sparks.emit(D.x,D.y+1.3,D.z,rand(-2,2),rand(0.5,3),rand(-2,2),rand(0.3,0.6),0.95,0.8,0.45,6);
      CT.dummy.rotation.z=0.5*(Math.random()<0.5?-1:1); addPts(2,D.x,D.y+2.6,D.z,'опудало'); return true; } }
  if(A.round===3){ for(const b of CT.bundles){ if(!b.live) continue; if(Math.hypot(b.x-x,b.z-z)<1.35){ b.live=false; b.m.visible=false;
      for(let i=0;i<22;i++) sparks.emit(b.x,b.y,b.z,rand(-3,3),rand(-1,3),rand(-3,3),rand(0.4,0.8),0.95,0.82,0.45,6);
      addPts(3,b.x,b.y+0.8,b.z,'в\'язанка'); return true; } } }
  return false;
}
function throwSpot(i){ const T=G.target, s=i?1:-1, tc={x:CAMP.x-T.x,z:CAMP.z-T.z}, l=Math.hypot(tc.x,tc.z); return {x:T.x+CT.perp.x*8.5*s+tc.x/l*2.5,z:T.z+CT.perp.z*8.5*s+tc.z/l*2.5,s}; }
function throwBundleFrom(kid,s){ const b=CT.bundles.find(q=>!q.live); if(!b) return;
  b.x=kid.pos.x; b.z=kid.pos.z; b.y=kid.pos.y+1.0;
  const sp=rand(4.8,6.2); b.vx=-CT.perp.x*sp*s; b.vz=-CT.perp.z*sp*s; b.vy=rand(7.6,9.2); b.live=true; b.m.visible=true; noise(0.2,300,700,1,0.12); }
function throwBundle(){ const b=CT.bundles.find(q=>!q.live); if(!b) return; const T=G.target, s=Math.random()<0.5?-1:1;
  b.x=T.x+CT.perp.x*8*s+rand(-1,1); b.z=T.z+CT.perp.z*8*s+rand(-1,1); b.y=groundH(b.x,b.z)+1.2;
  const sp=rand(4.2,5.4); b.vx=-CT.perp.x*sp*s; b.vz=-CT.perp.z*sp*s; b.vy=rand(7,8.5); b.live=true; b.m.visible=true; noise(0.2,300,700,1,0.12); }
function updateTrial(dt){
  const A=G.arch;
  // dummy sways on the rope during round 2, rests otherwise
  if(CT.dummy){ const B=CT.dummyBase; let off=0; if(A.state==='round'&&A.round===2){ CT.dummy.userData.t=(CT.dummy.userData.t||0)+dt; off=Math.sin(CT.dummy.userData.t*1.7+Math.sin(CT.dummy.userData.t*0.6)*0.8)*5.4; }
    const x=B.x+CT.perp.x*off, z=B.z+CT.perp.z*off; CT.dVel={x:(x-CT.dummy.position.x)/Math.max(dt,1e-4),z:(z-CT.dummy.position.z)/Math.max(dt,1e-4)}; CT.dummy.position.set(x,groundH(x,z),z); CT.dummy.rotation.z*=Math.exp(-4*dt); }
  if(CT.ribbon){ const w=['count','round'].includes(A.state)?A.wind:Math.sin(G.clock*0.3)*0.3; const base=Math.atan2(CT.perp.x,CT.perp.z)-Math.PI/2;
    CT.ribbon.rotation.y=(w>=0?base:base+Math.PI)+Math.sin(G.clock*7)*0.12*(0.4+Math.abs(w)); CT.ribbon.rotation.z=-(1-Math.min(1,Math.abs(w)))*0.9+Math.sin(G.clock*9)*0.06; }
  for(const b of CT.bundles){ if(!b.live) continue; b.vy-=9.8*dt; b.x+=b.vx*dt; b.y+=b.vy*dt; b.z+=b.vz*dt; b.m.position.set(b.x,b.y,b.z); b.m.rotation.x+=dt*4; if(b.y<groundH(b.x,b.z)+0.3){ b.live=false; b.m.visible=false; } }
  if(A.state==='ready'){ if(inRing()) startRound(1); else if(Math.hypot(P.pos.x-CT.line.x,P.pos.z-CT.line.z)>60){ A.state='lost'; CT.ring.visible=false; contestCrowd(false); bark('Лучник',LINE('archery-contest.luchnyk.08'),3); } }
  else if(A.state==='count'){ A.t-=dt; if(A.t<=0){ A.state='round'; A.t=ROUNDS[A.round].arrows&&A.round===2?15:99; floatText(CT.line.x,P.pos.y+2.6,CT.line.z,'Стріляй!','info'); } }
  else if(A.state==='round'){
    A.t-=dt; A.tt+=dt;
    if(A.round===3&&A.thrown<BUNDLES){ const side=[0,1,1,0,1][A.thrown]; const kids=G.kids||[]; const kid=kids[side]; const sp=throwSpot(side);
      const ready=kid&&Math.hypot(kid.pos.x-kid.watchPos.x,kid.pos.z-kid.watchPos.z)<0.8;
      if(!A.pend&&A.tt>1.0+A.thrown*2.1&&(ready||!kid||A.tt>9)){ if(kid&&ready){ kid.throwT=0.75; A.pend={kid,s:sp.s,at:A.tt+0.45}; } else { A.thrown++; throwBundle(); } }
      if(A.pend&&A.tt>=A.pend.at){ throwBundleFrom(A.pend.kid,A.pend.s); A.pend=null; A.thrown++; bark('Діти',[LINE('camp.dity.01'),LINE('camp.dity.02'),LINE('camp.dity.03'),LINE('camp.dity.04'),LINE('camp.dity.05')][A.thrown-1]||LINE('archery-contest.dity.01'),1.4); } }
    const inflight=projectiles.some(q=>q.mini), bundlesLive=CT.bundles.some(b=>b.live);
    const done = A.round===3 ? (A.thrown>=BUNDLES&&!bundlesLive&&!inflight&&(A.arrows===0||A.tt>12)) : ((A.arrows===0&&!inflight)||A.t<=0);
    if(done){ A.doneT=(A.doneT||0)+dt; if(A.doneT>0.7){ A.doneT=0; endRound(); } }
  }
  else if(A.state==='between'){ A.t-=dt; if(A.t<=0){ A.state='walk'; banner('Коло '+(A.round+1)+' · '+ROUNDS[A.round+1].name,CT_GO[A.round+1],3); } }
  else if(A.state==='walk'){ if(inRing()) startRound(A.round+1); else if(Math.hypot(P.pos.x-CT.line.x,P.pos.z-CT.line.z)>60){ A.state='lost'; CT.ring.visible=false; contestCrowd(false); bark('Лучник',LINE('archery-contest.luchnyk.08'),3); } }
  trialUI();
}
function strike(){
  if(G.state!=='play'||P.dead||P.rearT>0||P.strikeCd>0) return;
  P.strikeT=0; P.struck=false; P.strikeCd=0.75;
  const t=autoTarget(4.2); P.strikeSide=t? (angDiff(P.heading,Math.atan2(t.pos.x-P.pos.x,t.pos.z-P.pos.z))>0?1:-1) : -1;
}
function doStrikeHit(){
  sfx.swing(); let any=false;
  for(const e of ents){ if(!e.hostile||e.dead) continue; const d=dist2(e.pos,P.pos); if(d<FEAT.reach()+e.radius*0.5&&FEAT.inArc(e)){
    const dmg=(8+P.speed*1.7)*FEAT.strikeMul(); damageEnt(e,dmg,P.pos.x,P.pos.z,'player',{heavy:P.speed>12||P.heavyNow,guardBreak:P.heavyNow}); any=true;
    if(e.hp>0 && (e.kind!=='spear'||e.noShield) && !e.champ){ const kb=P.heavyNow?8:4; e.kb.x+=Math.sin(P.heading)*kb; e.kb.z+=Math.cos(P.heading)*kb; } } }
  if(any&&P.heavyNow){ G.hitstop=0.1; G.shake=Math.max(G.shake,0.45); }
  P.heavyNow=false;
  if(any){ G.hitstop=Math.max(G.hitstop,0.05); G.shake=Math.max(G.shake,0.25); sfx.hit(); if(P.speed>12) floatText(P.pos.x,P.pos.y+3.4,P.pos.z,'Удар з розгону','info'); }
}

