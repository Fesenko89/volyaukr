// ===================== 39. ARMS THAT AIM: two-bone IK for bare-hand fighters (skinned bodies only) =====================
// The fist is given a place to be — by the chin in guard, on the other man's jaw or ribs at the peak of a blow —
// and the shoulder and elbow are solved to put it there; hooks travel round the outside, uppercuts come from below.
const _ik={S:new V(),E:new V(),W:new V(),T:new V(),Pl:new V(),d:new V(),n:new V(),a:new V(),b:new V(),q:new T3.Quaternion(),pq:new T3.Quaternion(),bq:new T3.Quaternion(),hd:new V(),hp:new V(),o:new V(),c:new V(),g:new V()};
function ikRot(bone,from,to){ // turn bone (in world) so that direction `from` becomes `to`
  _ik.q.setFromUnitVectors(from,to); bone.getWorldQuaternion(_ik.bq); _ik.bq.premultiply(_ik.q);
  if(bone.parent){ bone.parent.getWorldQuaternion(_ik.pq); _ik.pq.invert(); bone.quaternion.copy(_ik.pq.multiply(_ik.bq)); } else bone.quaternion.copy(_ik.bq);
  bone.updateMatrixWorld(true); }
function ik2(up,lo,fi,T,poleDir,maxF){ const S=up.getWorldPosition(_ik.S), E=lo.getWorldPosition(_ik.E), W=fi.getWorldPosition(_ik.W);
  const a=S.distanceTo(E), b=E.distanceTo(W); if(a<1e-3||b<1e-3) return;
  _ik.d.subVectors(T,S); let d=_ik.d.length(); if(d<1e-3) return; _ik.d.multiplyScalar(1/d); d=clamp(d,Math.abs(a-b)+0.01,(a+b)*(maxF||1)-0.002);
  const cosA=clamp((a*a+d*d-b*b)/(2*a*d),-1,1), sinA=Math.sqrt(1-cosA*cosA);
  _ik.n.copy(poleDir).addScaledVector(_ik.d,-poleDir.dot(_ik.d)); if(_ik.n.lengthSq()<1e-6) _ik.n.set(0,-1,0); _ik.n.normalize();
  const elbow=_ik.Pl.copy(S).addScaledVector(_ik.d,a*cosA).addScaledVector(_ik.n,a*sinA);
  ikRot(up,_ik.a.subVectors(E,S).normalize(),_ik.b.subVectors(elbow,S).normalize());
  lo.getWorldPosition(_ik.E); fi.getWorldPosition(_ik.W); const tgt=_ik.c.copy(_ik.S).addScaledVector(_ik.d,d);
  ikRot(lo,_ik.a.subVectors(_ik.W,_ik.E).normalize(),_ik.b.subVectors(tgt,_ik.E).normalize()); }
function fistOppOf(e){ // whom this figure is squaring up to
  if(e===P) return FIST.opp||null; let best=null, bd=4.5; const cand=[P]; if(NET.dummy) cand.push(NET.dummy); for(const x of NET.av.values()) cand.push(x); if(D.on&&D.foe) cand.push(D.foe);
  for(const x of cand){ if(!x||x===e||x.dead||!x.pos) continue; const d=Math.hypot(x.pos.x-e.pos.x,x.pos.z-e.pos.z); if(d<bd){ bd=d; best=x; } } return best; }
const bez=(o,a,c,b,t)=>{ const u=1-t; return o.set(a.x*u*u+2*c.x*u*t+b.x*t*t,a.y*u*u+2*c.y*u*t+b.y*t*t,a.z*u*u+2*c.z*u*t+b.z*t*t); };
// smaller, wrapped fists while fighting bare-handed (the model's mitten hands read as paddles)
const wrapGeo=new T3.CylinderGeometry(0.072,0.066,0.1,8,1,true), wrapMat=new T3.MeshStandardMaterial({color:'#e9dfc6',roughness:0.95,side:T3.DoubleSide});
function fistLook(h,on){ h._fs=on; for(const side of ['L','R']){ const B=h.ikB&&h.ikB[side]; if(B){ B[2].scale.setScalar(on&&!h.real?0.74:1); B[2].updateMatrixWorld(true); } }
  if(on&&!h._wraps&&h.handL&&h.handR){ h._wraps=[h.handL,h.handR].map(hd=>{ const m=new T3.Mesh(wrapGeo,wrapMat); m.position.set(0,-0.015,0); m.castShadow=false; hd.add(m); return m; }); }
  if(h._wraps) for(const m of h._wraps) m.visible=on; }
function fistIKSolve(h){ const I=h.ik; h.ik=null; if(!I||!h.ikB) return; if(!h._fs) fistLook(h,true); else for(const side of ['L','R']){ const B=h.ikB[side]; if(B&&!h.real) B[2].scale.setScalar(0.74); } if(h.clip) return; const root=h.root; root.updateMatrixWorld(true);
  const yaw=root.rotation.y, fx=Math.sin(yaw), fz=Math.cos(yaw), rp=root.getWorldPosition(_ik.hp).clone();
  const F=new V(fx,0,fz), Lft=new V(fz,0,-fx); // +Lft: towards the fighter's left hand
  const head=h.headH.getWorldPosition(_ik.hd).clone(), hips=h.hipsH.getWorldPosition(new V());
  const o=I.opp; let oHead=null, oBody=null; if(o&&o.h&&o.h.headH){ oHead=o.h.headH.getWorldPosition(new V()); oHead.y+=0.12; oBody=o.h.hipsH?o.h.hipsH.getWorldPosition(new V()):o.pos.clone(); oBody.y+=0.42; }
  const A=I.act, M=A&&A.M; let k=0,hk=0.5,e=0,wind=0; if(A){ k=clamp(A.t/A.dur,0,1); hk=A.hk||M.hk||0.5; e=M.arm||M.kind==='push'?fistE(k,hk):k<hk?Math.pow(Math.sin(k/hk*Math.PI/2),1.4):Math.pow(1-(k-hk)/(1-hk),1.2); wind=fistW(k,hk); }
  for(const side of ['L','R']){ const B=h.ikB[side]; if(!B) continue; const sg=side==='L'?1:-1, lead=side==='L';
    // guard: lead fist out in front of the chin, rear fist tight by the cheek
    const G=_ik.g.copy(head).addScaledVector(F,lead?0.25:0.14).addScaledVector(Lft,sg*(lead?0.12:0.14)); G.y=head.y+(lead?0.02:-0.03);
    if(I.rocked){ G.y-=0.18; G.addScaledVector(F,-0.06); }
    let mf=1; const T=_ik.T.copy(G), pole=new V(0,-1,0).addScaledVector(Lft,sg*0.55).addScaledVector(F,-0.25);
    if(I.blk){ if(I.low){ T.copy(hips).addScaledVector(F,0.28).addScaledVector(Lft,sg*0.12); T.y=hips.y+0.32; }
      else { T.copy(head).addScaledVector(F,0.3).addScaledVector(Lft,sg*0.07); T.y=head.y+0.2; pole.set(0,-1,0).addScaledVector(Lft,sg*0.2); } }
    if(M&&!I.blk){ const mine=M.arm===side;
      let X=null; if(mine){ X=(A.body?oBody:oHead); if(!X){ X=head.clone().addScaledVector(F,0.9); if(A.body) X.y=hips.y+0.4; } else X=X.clone(); }
      if(mine) G.addScaledVector(F,-0.13*wind).addScaledVector(Lft,sg*0.05*wind);
      if(mine&&(M.kind==='jab'||M.kind==='cross')){ G.y-=0.05*wind; X.addScaledVector(F,0.12); T.lerpVectors(G,X,e); pole.set(0,-1,0).addScaledVector(Lft,sg*(0.35+0.4*e)); }
      else if(mine&&M.kind==='hook'){ const C=G.clone().addScaledVector(Lft,sg*0.55).addScaledVector(F,0.05); C.y+=0.04; const t=e; bez(T,G,C,X,t);
        pole.set(0,-0.25,0).addScaledVector(Lft,sg*1).addScaledVector(F,-0.2); mf=1-0.13*e; }
      else if(mine&&M.kind==='upper'){ const C=G.clone().addScaledVector(F,0.12); C.y=hips.y+0.12; G.y-=0.34*wind; const t=e; const Xu=X.clone(); Xu.y+=0.06; bez(T,G,C,Xu,t);
        pole.set(0,-1,0).addScaledVector(F,0.3).addScaledVector(Lft,sg*0.2); mf=1-0.1*e; }
      else if(M.kind==='push'){ const X2=(oBody?oBody.clone():head.clone().addScaledVector(F,0.8)); X2.addScaledVector(Lft,sg*0.15); X2.y+=0.25; T.lerpVectors(G,X2,e); }
      else if(M.leg){ if(side==='R'){ T.copy(hips).addScaledVector(Lft,sg*0.35).addScaledVector(F,-0.2); T.y=hips.y+0.25; T.lerpVectors(G,T,e); } }
      else if(!mine&&e>0){ T.addScaledVector(F,-0.04*e); T.y+=0.03*e; } }   // the other hand stays home, guarding the chin
    ik2(B[0],B[1],B[2],T,pole.normalize(),mf); } }
// ask for IK every frame from the fist poses (player and every other bare-hand figure)
{ const _fp=FEAT.footPose; FEAT.footPose=function(p,dt){ _fp(p,dt); if(!FIST.on||P.mounted||P.dead||!P.h.ikB) return; const A=FIST.act;
    P.h.ik={act:A?{M:A.M,t:A.t,dur:A.dur,hk:A.hk,body:A.body,power:A.power}:null,blk:FIST.block,low:FIST.low,rocked:FIST.head<30,opp:FIST.opp}; }; }
{ const _fap=fistAvatarPose; fistAvatarPose=function(e,p,dt){ _fap(e,p,dt); if(!e.h||!e.h.ikB||e.dead) return; const N=e.net, f=N.f|0;
    e.h.ik={act:N.fmv?{M:N.fmv.M,t:N.fmv.t,dur:N.fmv.dur,hk:N.fmv.hk,body:N.fmv.body,power:N.fmv.power}:null,blk:!!(f&1),low:!!(f&256),rocked:!!(f&512),opp:fistOppOf(e)}; }; }

// ===================== 40. QUIET TELEMETRY: errors and progress go to the site's Google Analytics (no-op elsewhere) =====================
(function(){
  const has=()=>typeof window.gtag==='function';
  let sent=0; const once={};
  function ev(name,params){ if(!has()||sent>40) return; sent++; try{ window.gtag('event',name,params||{}); }catch(e){} }
  function where(){ try{ return {phase:String(G.phase||''),state:String(G.state||''),duel:D&&D.on&&D.cfg?String(D.cfg.key||''):'',arena:!!(NET&&NET.on)}; }catch(e){ return {}; } }
  function errEv(desc){ const k=desc.slice(0,120); if(once[k]) return; once[k]=1; const w=where(); ev('exception',{description:(k+' | '+w.phase+'/'+w.state).slice(0,150),fatal:false}); ev('game_error',Object.assign({msg:k},w)); }
  window.addEventListener('error',e=>{ if(e&&e.message) errEv(String(e.message)+' @'+(e.lineno||0)); });
  try{ const _dw=duelWin; duelWin=function(e){ try{ ev('game_duel',{duel:String(D.cfg&&D.cfg.key||''),result:'win'}); }catch(err){} return _dw.apply(this,arguments); }; }catch(err){}
  try{ const _dl=FEAT.duelLose; FEAT.duelLose=function(){ try{ ev('game_duel',{duel:String(D.cfg&&D.cfg.key||''),result:'lose'}); }catch(err){} return _dl.apply(this,arguments); }; }catch(err){}
  window.addEventListener('unhandledrejection',e=>{ errEv('promise: '+String(e.reason&&e.reason.message||e.reason)); });
  let lastPhase=null, lastState=null, deaths=0, cineT=0, lastT=performance.now();
  setInterval(()=>{ try{
    const now=performance.now(), dt=(now-lastT)/1000; lastT=now;
    if(G.phase!==lastPhase){ lastPhase=G.phase; ev('game_phase',{phase:String(G.phase)}); }
    if(G.state!==lastState){ if(G.state==='dead'){ deaths++; ev('game_death',Object.assign({n:deaths},where())); } if(G.state==='win') ev('game_win',{will:Math.round(P.will||0),deaths}); lastState=G.state; }
    if(!isFinite(P.pos.x)||!isFinite(P.pos.z)) errEv('anomaly: player position NaN');
    if(G.cine&&G.state==='play'&&!document.hidden){ cineT+=dt; if(cineT>90) errEv('anomaly: cutscene stuck'); } else cineT=0;
  }catch(e){} },1000);
})();

// developer handle for the console and automated checks: open the demo with ?debug
if(/[?&]debug\b/.test(location.search)) window.VOLYA_DEBUG={P,G,scene,camera,renderer,CAMP,groundH,SAMPLES,QUAL,REFRESH,DIET,applyQuality,FEAT,TOD,frame,ents,propMake};
