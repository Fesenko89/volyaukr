/* ======================================================================
   98. INTO THE SADDLE, OUT OF IT, AND THE WHISTLE. There were no stirrups yet: a Scythian took the mane at the withers, laid the other hand
   on the pad, sprang, lay over the back on his belly for a moment and swung the far leg over the croup. The body is led by key places
   given in the measures of the horse (o: out from its side, f: towards the head, y: above the ground); hands and feet are solved to them.
   ====================================================================== */
const MNT={m:null,call:null,fade:null,undo:[],B:null};
/* u: time 0..1; hip: [out,forward,up]; yaw: how far he is turned from the way of the horse towards its flank (1 = square to it); lean, near foot, far foot, hands */
const MKEY=[
  {u:0,   hip:[.86,.10,1.00],yaw:.72,lean:.05,n:[.80,.26,.10],fr:[.98,-.02,.10],gn:1,gf:1,hm:0,hb:0,hp:[0.1,-0.16,1.76]},
  {u:.17, hip:[.66,.14,.98],yaw:.92,lean:.16,n:[.62,.34,.10],fr:[.72,-.06,.10],gn:1,gf:1,hm:1,hb:1,hp:[0.1,-0.16,1.76]},
  {u:.31, hip:[.70,.10,.74],yaw:.90,lean:.34,n:[.62,.34,.10],fr:[.74,-.10,.10],gn:1,gf:1,hm:1,hb:1,hp:[0.1,-0.16,1.76]},
  {u:.40, hip:[.62,.10,1.06],yaw:.88,lean:.30,n:[.62,.30,.20],fr:[.78,-.12,.22],gn:.2,gf:.2,hm:1,hb:1,hp:[0.1,-0.16,1.76]},
  {u:.54, hip:[.40,.02,1.70],yaw:.80,lean:.80,n:[.52,.02,.92],fr:[.80,-.42,1.06],gn:0,gf:0,hm:1,hb:1,hp:[0.1,-0.16,1.76]},
  {u:.67, hip:[.20,-.02,1.99],yaw:.48,lean:.86,n:[.42,-.12,1.20],fr:[.34,-.88,1.98],gn:0,gf:0,hm:1,hb:1,hp:[0.04,-0.1,1.8]},
  {u:.79, hip:[.05,-.05,2.03],yaw:.18,lean:.62,n:[.41,-.12,1.20],fr:[-.34,-.72,1.98],gn:0,gf:0,hm:1,hb:1,hp:[-0.16,0.14,1.86]},
  {u:.90, hip:[0,-.06,1.93],yaw:.03,lean:.34,n:[.414,-.10,1.17],fr:[-.45,-.26,1.36],gn:0,gf:0,hm:1,hb:0.9,hp:[-0.16,0.26,1.88]},
  {u:1,   hip:[0,-.067,1.853],yaw:0,lean:.10,n:[.414,-.093,1.16],fr:[-.414,-.093,1.16],gn:0,gf:0,hm:.5,hb:0.4,hp:[-0.16,0.26,1.9]}];
/* down: the same road back, but the feet come to the ground softly, the knees give, and he straightens with a hand still on the mane */
const DKEY=[
  {u:0,   hip:[0,-.067,1.853],yaw:0,lean:.10,n:[.414,-.093,1.16],fr:[-.414,-.093,1.16],gn:0,gf:0,hm:.4,hb:0.4,hp:[-0.16,0.26,1.9]},
  {u:.16, hip:[.02,-.05,1.93],yaw:.04,lean:.44,n:[.41,-.12,1.18],fr:[-.46,-.34,1.46],gn:0,gf:0,hm:1,hb:1,hp:[-0.16,0.24,1.88]},
  {u:.31, hip:[.08,-.04,2.02],yaw:.18,lean:.68,n:[.41,-.12,1.20],fr:[-.26,-.80,2.00],gn:0,gf:0,hm:1,hb:1,hp:[-0.12,0.16,1.86]},
  {u:.44, hip:[.26,-.02,1.93],yaw:.52,lean:.76,n:[.46,-.08,1.12],fr:[.40,-.74,1.80],gn:0,gf:0,hm:1,hb:1,hp:[0.02,-0.06,1.8]},
  {u:.58, hip:[.46,.04,1.52],yaw:.84,lean:.52,n:[.56,.20,.62],fr:[.66,-.16,.74],gn:0,gf:0,hm:1,hb:1,hp:[0.1,-0.16,1.76]},
  {u:.70, hip:[.62,.10,1.00],yaw:.92,lean:.26,n:[.62,.32,.12],fr:[.74,-.06,.13],gn:.9,gf:.9,hm:1,hb:1,hp:[0.12,-0.14,1.7]},
  {u:.79, hip:[.68,.10,.78],yaw:.88,lean:.30,n:[.62,.32,.10],fr:[.76,-.08,.10],gn:1,gf:1,hm:1,hb:0.7,hp:[0.2,-0.1,1.62]},
  {u:1,   hip:[.95,.10,1.00],yaw:.55,lean:.03,n:[.90,.26,.10],fr:[1.06,-.02,.10],gn:1,gf:1,hm:0,hb:0,hp:[0.3,-0.1,1.5]}];
/* a smooth way through the keys: each value keeps its speed at a key */
function mntAt(K,u){ let i=0; while(i<K.length-2&&u>K[i+1].u) i++; const a=K[i], b=K[i+1], p=K[i-1]||a, n=K[i+2]||b, d=b.u-a.u, t=clamp((u-a.u)/d,0,1), t2=t*t, t3=t2*t;
  const H=(P0,A,B,N)=>{ const m0=p===a?0:(B-P0)/(b.u-p.u)*d, m1=n===b?0:(N-A)/(n.u-a.u)*d; return (2*t3-3*t2+1)*A+(t3-2*t2+t)*m0+(3*t2-2*t3)*B+(t3-t2)*m1; }, o={};
  for(const k in a){ if(k==='u') continue; o[k]=Array.isArray(a[k])?a[k].map((v,j)=>H(p[k][j],v,b[k][j],n[k][j])):H(p[k],a[k],b[k],n[k]); } for(const k of ['gn','gf','hm','hb']) o[k]=clamp(o[k],0,1); return o; }
function mntBones(){ if(!MNT.B){ MNT.B=[]; P.h.root.traverse(o=>{ if(o.isBone) MNT.B.push(o); }); const f=n=>findBone(P.h.root,n); MNT.L={L:['UpperLeg.L','LowerLeg.L','Foot.L'].map(f),R:['UpperLeg.R','LowerLeg.R','Foot.R'].map(f)}; MNT.hips=f('Hips'); MNT.sp=['Abdomen','Torso','Chest'].map(f).filter(Boolean); MNT.neck=f('Neck'); MNT.head=f('Head'); } return MNT.B; }
/* what was turned by hand goes back before the clips write again */
{ const h=P.h, _s=h.sync; if(_s) h.sync=function(dt){ if(MNT.undo.length){ for(const [b,q0,q1] of MNT.undo) if(b.quaternion.equals(q1)) b.quaternion.copy(q0); MNT.undo.length=0; } return _s.call(this,dt); }; }
const mntSnap=()=>mntBones().map(b=>b.quaternion.clone());
function mntKeep(S){ MNT.undo.length=0; MNT.B.forEach((b,i)=>{ if(!b.quaternion.equals(S[i])) MNT.undo.push([b,S[i],b.quaternion.clone()]); }); }
function mntPlace(K,u,side){ const h=P.h, k=mntAt(K,u), a=HS.heading, F=fwd3(a), O=side3(a).multiplyScalar(side), W=(q,g)=>{ const v=HS.pos.clone().addScaledVector(O,q[0]).addScaledVector(F,q[1]); const fl=g>0?lerp(HS.pos.y,floorAt(v.x,v.z),g):HS.pos.y; v.y=fl+q[2]; return v; };
  const near=side>0?'L':'R', far=side>0?'R':'L', yaw=a-side*Math.PI/2*k.yaw, hip=W(k.hip,Math.min(k.gn,k.gf)); mntBones();
  /* the body: turned, leant, and carried so that the hips lie in their place */
  const r=h.root; MNT.tilt=true; r.rotation.set(0,yaw,0); r.position.copy(P.pos); r.updateMatrixWorld(true); const Fd=fwd3(yaw), ax=side3(yaw), hb=MNT.hips.getWorldPosition(new V()).sub(r.position), q=new T3.Quaternion().setFromAxisAngle(ax,k.lean*0.62); hb.applyQuaternion(q); r.quaternion.premultiply(q); r.position.copy(hip).sub(hb); r.updateMatrixWorld(true);
  for(const b of MNT.sp) actTurn(b,ax,k.lean*0.38/MNT.sp.length); if(MNT.neck) actTurn(MNT.neck,ax,-k.lean*0.42); if(MNT.head) actTurn(MNT.head,ax,-k.lean*0.25);
  const leg=(s,t,g)=>{ const B=MNT.L[s], T=W(t,g), out=s==='L'?1:-1, pole=Fd.clone().addScaledVector(ax,out*(g>0.5?0.15:0.75)).add(new V(0,g>0.5?0:0.25,0)); const q0=B[2].getWorldQuaternion(new T3.Quaternion()); ik2(B[0],B[1],B[2],T,pole,1);
    if(g>0.02&&CRL.rest&&CRL.rest[s]){ const Q=new T3.Quaternion().setFromAxisAngle(new V(0,1,0),yaw).multiply(CRL.rest[s].q), l=B[1].getWorldQuaternion(new T3.Quaternion()).invert().multiply(Q); B[2].quaternion.slerp(l,g); B[2].updateMatrixWorld(true); } };
  leg(near,k.n,k.gn); leg(far,k.fr,k.gf);
  const M=mntSkin(), up=new V(0,1,0), mane=touch(M,W([.03,.42,1.45],0),up,.12,.02), pad=W(k.hp,0);
  if(k.hm>.02) handTo(near,mane,k.hm,{fist:true,out:.5,yaw}); if(k.hb>.02) handTo(far,pad,k.hb,{out:.6,yaw}); }
/* the hide of the horse alone: the rider hangs on the same root while he sits */
const mntSkin=()=>P.H.Q&&P.H.Q.body||null;
const mntHurry=()=>keys.ShiftLeft||keys.ShiftRight||gallopTouch||ents.some(e=>!e.dead&&e.hostile&&(e.alert||e.state==='chase'||e.state==='fight')&&dP(e.pos)<26);
FEAT.mountAnim=function(){ if(P.mounted||P.mA||P.dA||P.dead||P.air) return; if(P.sneak) setSneak(false); clipOff(P.h); HS.speed=0; HS.called=false; MNT.call=null; const side=Math.sign(angDiff(HS.heading,Math.atan2(P.pos.x-HS.pos.x,P.pos.z-HS.pos.z)))||1, a=HS.heading, g={x:HS.pos.x+Math.cos(a)*.92*side+Math.sin(a)*.1,z:HS.pos.z-Math.sin(a)*.92*side+Math.cos(a)*.1};
  P.mA={t:0,walk:0,from:P.pos.clone(),side,g,T:mntHurry()?0.95:1.55,u:-1}; P.speed=0; };
FEAT.dismountAnim=function(){ const side=1; P.kb.set(0,0,0); P.jv=0; P.air=false; P.dA={t:0,side,T:mntHurry()?0.8:1.35,u:0,S:null}; P.speed=0; };
/* how he gets to the flank: a few steps on his own feet, round the horse when he comes from the other end */
FEAT.footPose=(function(){ const base=FEAT.footPose; return function(p,dt){ const A=P.mA, D_=P.dA; if(!A&&!D_){ if(MNT.tilt){ MNT.tilt=false; P.h.root.rotation.set(0,P.heading,0); } base(p,dt); return; } P.mA=null; P.dA=null; base(p,dt); P.mA=A; P.dA=D_; if(P.h.clip) clipOff(P.h);
  if(A){ if(P.dead||G.cine){ P.mA=null; return; } HS.speed=0;
    if(A.u<0){ A.walk+=dt; const a=HS.heading, rx=P.pos.x-HS.pos.x, rz=P.pos.z-HS.pos.z, o=(rx*Math.cos(a)-rz*Math.sin(a))*A.side; let gx=A.g.x, gz=A.g.z; if(o<.62){ const f=Math.sign(rx*Math.sin(a)+rz*Math.cos(a))||-1; gx=HS.pos.x+Math.cos(a)*1.0*A.side+Math.sin(a)*f*1.5; gz=HS.pos.z-Math.sin(a)*1.0*A.side+Math.cos(a)*f*1.5; }
      const dx=gx-P.pos.x, dz=gz-P.pos.z, d=Math.hypot(dx,dz), v=Math.min(A.T<1?4.6:3.1,Math.max(.8,d*4)), end=Math.hypot(A.g.x-P.pos.x,A.g.z-P.pos.z);
      if(end<.14||A.walk>2.6){ A.u=0; A.t=0; P.speed=0; A.S=null; } else { P.pos.x+=dx/d*Math.min(d,v*dt); P.pos.z+=dz/d*Math.min(d,v*dt); P.speed=v; P.phase=(P.phase||0)+dt*v*2.4; walkInto(p,P.phase,clamp(v/3,.45,1.1)); P.heading=turnTo(P.heading,end<.5?HS.heading-A.side*Math.PI/2*.72:Math.atan2(dx,dz),9*dt); } }
    else { A.t+=dt; A.u=Math.min(1,A.t/A.T); P.speed=0; P.heading=turnTo(P.heading,HS.heading-A.side*Math.PI/2*mntAt(MKEY,A.u).yaw,14*dt); const k=smooth(.35,.85,A.u); P.pos.x=lerp(A.g.x,HS.pos.x,k); P.pos.z=lerp(A.g.z,HS.pos.z,k);
      if(!A.j&&A.u>.33){ A.j=true; noise(.12,350,800,1,.05); } if(A.u>=1){ P.mA=null; P.jv=0; P.air=false; A.done=true; P.mountPending=true; } } }
  else { D_.t+=dt; D_.u=Math.min(1,D_.t/D_.T); P.speed=0; HS.speed=0; const a=HS.heading, k=smooth(.25,.75,D_.u), o=lerp(0,.95,k)*D_.side; P.pos.x=HS.pos.x+Math.cos(a)*o+Math.sin(a)*.1; P.pos.z=HS.pos.z-Math.sin(a)*o+Math.cos(a)*.1; P.heading=a-D_.side*Math.PI/2*mntAt(DKEY,D_.u).yaw;
    if(!D_.l&&D_.u>.68){ D_.l=true; if(!playSample('land',.35,1.05)) noise(.1,200,500,1,.08); } if(D_.u>=1){ P.dA=null; MNT.fade={t:0,T:.22}; } } }; })();
{ const _fm=FEAT.footMove; FEAT.footMove=function(target,dt,run){ const t=_fm(target,dt,run); return P.mA||P.dA?0:t; }; }
{ const _j=doJump; doJump=function(){ if(!P.mA&&!P.dA) _j(); }; const _t=toggleHorse; toggleHorse=function(){ if(P.mA||P.dA) return; const far=!P.mounted&&horseDist()>=3.6; _t(); if(far&&HS.called) callHorse(); }; }
{ const _a=animHorse; animHorse=function(H,dt,sp,g){ if(H===P.H&&(P.mA||P.dA)){ H.actT=.25; H.actAnim='Idle'; } _a(H,dt,sp,g); }; }   // he stands while a man climbs on him, and does not graze
/* fingers bent into the palm, the first one held out a little: that one goes to the lips */
function mntFist(s,w){ const l=s.toLowerCase(), ax=new V(), L=MNT['f'+s]||(MNT['f'+s]=['index','middle','ring','pinky'].flatMap((n,i)=>[1,2,3].map(j=>{ const b=findBone(P.h.root,n+'_0'+j+'_'+l); return b?[b,(i?[0,.75,1.25,.8]:[0,.35,.75,.45])[j]]:null; })).filter(Boolean)); const kn=n=>findBone(P.h.root,n+'_01_'+l).getWorldPosition(new V()); ax.copy(kn('pinky')).sub(kn('index')).normalize(); if(s==='R') ax.negate(); for(const [b,a] of L) actTurn(b,ax,a*w*MNT.fs); }
MNT.fs=1; MNT.lip=(T,F,S)=>T.addScaledVector(F,.17).addScaledVector(S,.03).add(new V(0,-.004,0)); MNT.dir=(F,S)=>F.clone().multiplyScalar(-1).addScaledVector(S,-.2).add(new V(0,.45,0));
/* the call: two fingers to the lips, the head up and towards the horse, a long whistle with a break in it. He may do it walking or at a run */
function callHorse(){ if(P.mounted||P.dead||P.drawing) return; MNT.call={t:0}; }
function mntWhistle(){ if(playSample('whistle',.7,1)) return; if(!AC||muted) return; const t=AC.currentTime+.01, o=AC.createOscillator(), o2=AC.createOscillator(), g=AC.createGain(), nz=AC.createBufferSource(), nf=AC.createBiquadFilter(), ng=AC.createGain(), vib=AC.createOscillator(), vg=AC.createGain();
  const f=[[0,1500],[.09,2250],[.34,2320],[.42,1750],[.50,2050],[.62,2850],[.98,2700],[1.10,1900]], amp=[[0,.0001],[.05,.10],[.33,.11],[.41,.012],[.47,.03],[.58,.13],[.95,.10],[1.12,.0001]]; o.type='sine'; o2.type='sine'; for(const [x,v] of f){ const at=t+x; if(!x){ o.frequency.setValueAtTime(v,at); o2.frequency.setValueAtTime(v*2.01,at); nf.frequency.setValueAtTime(v,at); } else { o.frequency.linearRampToValueAtTime(v,at); o2.frequency.linearRampToValueAtTime(v*2.01,at); nf.frequency.linearRampToValueAtTime(v,at); } } for(const [x,v] of amp){ if(!x) g.gain.setValueAtTime(v,t); else g.gain.exponentialRampToValueAtTime(v,t+x); }
  const N=AC.createBuffer(1,AC.sampleRate*1.2,AC.sampleRate), D=N.getChannelData(0); for(let i=0;i<D.length;i++) D[i]=Math.random()*2-1; nz.buffer=N; nf.type='bandpass'; nf.Q.value=9; ng.gain.value=1.3; const h=AC.createGain(); h.gain.value=.10; vib.frequency.value=23; vg.gain.value=26; vib.connect(vg); vg.connect(o.frequency); o.connect(g); o2.connect(h); h.connect(g); nz.connect(nf); nf.connect(ng); ng.connect(g); g.connect(master); for(const n of [o,o2,nz,vib]){ n.start(t); n.stop(t+1.18); } }
{ const T=new V(), _p=FEAT.post; FEAT.post=function(real){ const pend=P.mountPending, h=P.h; let S=null, was=null; if(pend&&MNT.B&&!MNT.fade){ was={q:mntSnap()}; }
    _p(real); if(!h.ikB||!h.root) return;
    if(pend&&P.mounted){ MNT.fade={t:0,T:.26,q:was&&was.q}; }
    if(P.mA&&P.mA.u>=0&&!P.mounted){ S=mntSnap(); const rp=h.root.position.clone(), rq=h.root.quaternion.clone(); mntPlace(MKEY,P.mA.u,P.mA.side); if(P.mA.t<.16){ const w0=smooth(0,.16,P.mA.t); h.root.position.lerpVectors(rp,h.root.position.clone(),w0); h.root.quaternion.copy(rq.slerp(h.root.quaternion,w0)); /* out of the step into the first key */ const w=smooth(0,.16,P.mA.t); MNT.B.forEach((b,i)=>{ if(b!==MNT.hips) b.quaternion.copy(S[i].clone().slerp(b.quaternion,w)); }); } h.root.updateMatrixWorld(true); mntKeep(S); MNT.last=MNT.B.map(b=>b.quaternion.clone()); MNT.lh=MNT.hips.getWorldPosition(new V()).sub(HS.pos); return; }
    if(P.dA&&!P.mounted){ S=mntSnap(); mntPlace(DKEY,P.dA.u,P.dA.side); if(P.dA.t<.14&&MNT.ride){ const w=smooth(0,.14,P.dA.t); MNT.B.forEach((b,i)=>b.quaternion.copy(MNT.ride[i].clone().slerp(b.quaternion,w))); } h.root.updateMatrixWorld(true); mntKeep(S); MNT.last=MNT.B.map(b=>b.quaternion.clone()); return; }
    if(P.mounted&&MNT.B) MNT.ride=mntSnap(); else if(P.mounted) mntBones();
    if(MNT.fade){ const f=MNT.fade; f.t+=real; const L=MNT.last; if(f.t>=f.T||!L||P.dead) MNT.fade=null; else { S=mntSnap(); const w=smooth(0,f.T,f.t); if(P.mounted&&MNT.lh){ h.root.updateMatrixWorld(true); const c=MNT.hips.getWorldPosition(new V()), d=MNT.lh.clone().add(P.pos).sub(c).multiplyScalar(1-w); if(d.length()<.5){ c.add(d); MNT.hips.position.copy(MNT.hips.parent.worldToLocal(c)); } } MNT.B.forEach((b,i)=>b.quaternion.copy(L[i].clone().slerp(b.quaternion,w))); h.root.updateMatrixWorld(true); mntKeep(S); } return; }
    const C=MNT.call; if(!C) return; C.t+=real; if(C.t>1.75||P.mounted||P.dead||P.drawing||P.strikeT>=0||h.clip||SWIM.on||G.cine){ MNT.call=null; return; }
    if(!C.w&&C.t>.30){ C.w=true; mntWhistle(); } const w=smooth(0,.28,C.t)*(1-smooth(1.42,1.75,C.t)); S=mntSnap(); h.root.updateMatrixWorld(true); const ya=h.root.rotation.y, ax=side3(ya), up=new V(0,1,0), to=clamp(angDiff(ya,Math.atan2(HS.pos.x-P.pos.x,HS.pos.z-P.pos.z)),-1.05,1.05), puff=Math.sin(clamp((C.t-.3)/1.1,0,1)*Math.PI);
    if(MNT.sp[1]) actTurn(MNT.sp[1],up,to*.22*w); if(MNT.neck) actTurn(MNT.neck,up,to*.36*w); if(MNT.head){ actTurn(MNT.head,up,to*.36*w); actTurn(MNT.head,ax,-.10*w-.05*puff*w); }
    MNT.head.getWorldPosition(T); const hy=ya+to*.94*w, Fh=fwd3(hy), Sh=side3(hy); MNT.lip(T,Fh,Sh); mntFist('L',w); osHand(h,'L',T,{w,out:.6,yaw:hy,dir:MNT.dir(Fh,Sh)}); mntKeep(S); }; }
