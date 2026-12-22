// movement comes from the CC0 animation library; sword blows are staged here: a path for the hand and the blade, the arm solved to follow it
import * as T from 'three'; import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'; import fs from 'fs';
globalThis.self=globalThis; const V=T.Vector3, Q=T.Quaternion, lerp=(a,b,t)=>a+(b-a)*t, cl=(x,a,b)=>Math.max(a,Math.min(b,x));
export const GUARD={h:[-0.27,1.10,0.30],b:[0.18,0.78,0.6],y:-0.1,l:0.04,d:0,z:0};
export const HIT=0.42; // moment of impact as a share of every blow
const S={ // [time, hand, blade direction, chest turn, lean, hip drop, hip shift]; the right hand is on -x, forward is +z
  S_r:[[.24,[-.56,1.44,-.12],[-.55,.55,-.62],-.75,-.05,-.03,-.06],[.36,[-.40,1.38,.38],[-.75,.12,.64],-.1,.08,-.07,.05],[.42,[-.06,1.27,.64],[.12,.0,1],.32,.14,-.09,.1],[.52,[.36,1.05,.40],[.96,-.22,.12],.75,.16,-.09,.1],[.7,[.26,.98,.32],[.75,.35,.55],.5,.1,-.05,.05]],
  S_l:[[.24,[.34,1.40,.20],[.72,.52,-.45],.8,.0,-.04,-.03],[.36,[.18,1.34,.52],[.86,.1,.5],.4,.08,-.07,.05],[.42,[-.12,1.26,.66],[-.05,.02,1],-.02,.12,-.08,.1],[.52,[-.54,1.12,.34],[-.95,-.12,.25],-.5,.1,-.07,.08],[.7,[-.46,1.02,.28],[-.6,.45,.66],-.35,.06,-.04,.04]],
  S_o:[[.24,[-.24,1.80,-.02],[.08,.42,-.9],-.4,-.16,.0,-.08],[.35,[-.16,1.74,.38],[.03,.85,.5],-.05,.1,-.03,.05],[.42,[-.07,1.30,.66],[.02,-.02,1],.25,.28,-.1,.12],[.53,[.03,.84,.52],[.12,-.78,.6],.4,.38,-.13,.12],[.7,[-.05,.90,.40],[.1,-.1,1],.2,.2,-.07,.06]],
  S_H:[[.26,[-.34,1.78,-.14],[-.15,.2,-.97],-.75,-.2,-.05,-.12],[.35,[-.26,1.72,.34],[-.25,.85,.46],-.2,.12,-.08,.06],[.42,[-.06,1.18,.70],[.12,-.12,1],.4,.4,-.18,.2],[.54,[.24,.68,.48],[.5,-.75,.42],.75,.52,-.23,.2],[.74,[.02,.86,.40],[.3,-.05,.95],.35,.28,-.12,.1]],
  S_J:[[.26,[-.18,1.88,-.10],[.0,.15,-.98],-.2,-.26,.02,-.06],[.35,[-.13,1.80,.36],[0,.9,.44],0,.1,-.05,.05],[.42,[-.04,1.16,.70],[0,-.15,1],.15,.45,-.24,.16],[.54,[.0,.62,.56],[0,-.72,.69],.2,.6,-.32,.16],[.76,[-.1,.84,.42],[.1,.1,1],.1,.32,-.16,.08]],
  S_t:[[.26,[-.38,1.18,-.26],[.1,.06,1],-.85,.0,-.09,-.14],[.36,[-.22,1.26,.30],[.05,.03,1],-.1,.1,-.1,.1],[.42,[-.02,1.31,.80],[.0,.02,1],.62,.2,-.14,.24],[.53,[-.02,1.30,.78],[.0,.0,1],.6,.2,-.14,.24],[.72,[-.2,1.14,.32],[.1,.45,.88],.1,.08,-.07,.08]],
  S_u:[[.24,[-.44,.74,-.18],[-.25,-.62,-.74],-.7,.2,-.14,-.02],[.35,[-.26,.80,.38],[-.1,-.45,.88],-.15,.14,-.12,.06],[.42,[-.06,1.18,.66],[.05,.22,.97],.3,.02,-.04,.1],[.53,[.22,1.70,.34],[.45,.88,.12],.65,-.14,.02,.06],[.72,[.08,1.3,.34],[.35,.8,.48],.3,-.02,-.02,.03]],
  S_k:[[.24,[-.58,.94,-.08],[-.8,-.05,-.6],-.8,.3,-.26,.0],[.36,[-.42,.74,.40],[-.78,-.3,.55],-.15,.45,-.36,.06],[.42,[.0,.66,.62],[.15,-.32,.93],.35,.5,-.38,.1],[.53,[.42,.76,.30],[.96,-.2,.1],.8,.42,-.34,.08],[.74,[.2,.92,.34],[.6,.35,.7],.4,.2,-.15,.04]],
  S_b:[[.22,[-.52,1.34,.0],[-.6,.6,-.5],-.6,.05,-.05,.0],[.36,[-.36,1.30,.46],[-.6,.12,.8],-.05,.02,-.06,-.04],[.42,[-.04,1.2,.62],[.2,-.02,.98],.3,-.06,-.07,-.08],[.53,[.36,1.02,.3],[.95,-.15,.2],.6,-.14,-.08,-.1],[.72,[.1,1.02,.32],[.5,.55,.65],.25,-.04,-.05,-.05]],
  S_B:[[.24,[-.36,1.02,.10],[-.1,.7,.7],.6,.12,-.12,-.08,[.34,1.18,.10]],[.36,[-.40,1.04,.0],[-.2,.75,.6],-.1,.22,-.12,.1,[.16,1.24,.44]],[.42,[-.42,1.06,-.06],[-.2,.8,.55],-.55,.25,-.12,.22,[.0,1.28,.66]],[.55,[-.40,1.06,.0],[-.15,.8,.55],-.5,.22,-.12,.2,[.02,1.27,.62]],[.76,[-.32,1.08,.18],[.05,.8,.6],-.2,.1,-.06,.08,[.2,1.18,.36]]]};
export async function makeClips(url,J){
  const b=fs.readFileSync(url), g=await new Promise((r,j)=>new GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'',r,j)), R=g.scene, names=J.map(q=>q.name).filter(n=>!/leaf/.test(n)), B={}; R.traverse(o=>{ if(o.isBone) B[o.name]=o; });
  for(const n of names) if(!B[n]) throw new Error('no bone '+n);
  const mx=new T.AnimationMixer(R), src=n=>g.animations.find(c=>c.name===n), rest=new Map(names.map(n=>[n,[B[n].quaternion.clone(),B[n].position.clone()]]));
  const at=(n,f)=>{ const c=src(n); if(!c) throw new Error('no clip '+n); mx.stopAllAction(); names.forEach(k=>{ const r=rest.get(k); B[k].quaternion.copy(r[0]); B[k].position.copy(r[1]); }); const a=mx.clipAction(c); a.reset().play(); a.time=cl(f,0,0.99999)*c.duration; mx.update(0); R.updateMatrixWorld(true); };
  const snap=()=>Object.fromEntries(names.map(n=>[n,B[n].quaternion.clone()]).concat([['_p',B.pelvis.position.clone()]]));
  const put=s=>{ names.forEach(n=>B[n].quaternion.copy(s[n])); B.pelvis.position.copy(s._p); R.updateMatrixWorld(true); };
  const FING=names.filter(n=>/^(index|middle|ring|pinky|thumb)_/.test(n)), FR=FING.filter(n=>/_r$/.test(n));
  at('Sword_Idle',0); const base=snap(), grip=Object.fromEntries(FR.map(n=>[n,base[n]])), wp=n=>B[n].getWorldPosition(new V()), foot={l:wp('foot_l'),r:wp('foot_r')}, footQ={l:B.foot_l.getWorldQuaternion(new Q()),r:B.foot_r.getWorldQuaternion(new Q())};
  const cPos=(n)=>rest.get(n)[1];
  const bake=(name,dur,fps,pose,o)=>{ const N=Math.max(2,Math.round(dur*fps)), times=[], fr=[]; for(let i=0;i<=N;i++){ times.push(i/N*dur); pose(i/N); if(!(o&&o.free)) for(const n of FR) B[n].quaternion.copy(grip[n]); fr.push(snap()); }
    const tracks=names.map(n=>({joint:n,path:'rotation',v:fr.flatMap((f,i)=>{ if(i&&f[n].dot(fr[i-1][n])<0) f[n].set(-f[n].x,-f[n].y,-f[n].z,-f[n].w); return f[n].toArray(); })})); tracks.push({joint:'pelvis',path:'translation',v:fr.flatMap(f=>f._p.toArray())}); return {name,times,tracks}; };
  // ---- world-space helpers
  const turn=(b,q)=>{ const w=b.getWorldQuaternion(new Q()).premultiply(q), p=b.parent.getWorldQuaternion(new Q()).invert(); b.quaternion.copy(p.multiply(w)); b.updateMatrixWorld(true); };
  const aim=(b,from,to)=>turn(b,new Q().setFromUnitVectors(from.clone().normalize(),to.clone().normalize()));
  const ik=(u,l,e,tg,pole)=>{ const A=wp(u),E=wp(l),W=wp(e),a=A.distanceTo(E),c=E.distanceTo(W),d0=tg.clone().sub(A); const d=cl(d0.length(),Math.abs(a-c)+.01,(a+c)*0.985); d0.normalize(); const ca=cl((a*a+d*d-c*c)/(2*a*d),-1,1), nn=pole.clone().addScaledVector(d0,-pole.dot(d0)).normalize(), el=A.clone().addScaledVector(d0,a*ca).addScaledVector(nn,a*Math.sqrt(1-ca*ca)); aim(B[u],E.clone().sub(A),el.clone().sub(A)); const E2=wp(l),W2=wp(e); aim(B[l],W2.sub(E2),A.clone().addScaledVector(d0,d).sub(E2)); };
  const gripAxis=()=>wp('index_01_r').sub(wp('pinky_01_r')).normalize(); // the blade leaves the fist on the thumb side
  const setHand=dir=>{ const h=B.hand_r, F=wp('hand_r').sub(wp('lowerarm_r')).normalize(), D=dir.clone().normalize(); const kn=()=>wp('middle_01_r').sub(wp('hand_r')).normalize();
    aim(h,gripAxis(),D); const want=F.clone().addScaledVector(D,-F.dot(D)); if(want.length()>0.12){ want.normalize(); const k=kn(); k.addScaledVector(D,-k.dot(D)).normalize(); let an=Math.atan2(new V().crossVectors(k,want).dot(D),k.dot(want)); turn(h,new Q().setFromAxisAngle(D,an)); } };
  const strikePose=(k)=>{ put(base); B.pelvis.position.copy(base._p); const pw=wp('pelvis'); pw.y=0.875+k.d; pw.z+=k.z; B.pelvis.position.copy(B.pelvis.parent.worldToLocal(pw)); R.updateMatrixWorld(true);
    turn(B.pelvis,new Q().setFromEuler(new T.Euler(k.l*0.3-0.05,k.y*0.3,0,'YXZ'))); for(const s of ['spine_01','spine_02','spine_03']) turn(B[s],new Q().setFromEuler(new T.Euler(k.l*0.24-0.08,k.y*0.24,0,'YXZ')));
    turn(B.neck_01,new Q().setFromEuler(new T.Euler(-k.l*0.45,-k.y*0.45,0,'YXZ'))); turn(B.Head,new Q().setFromEuler(new T.Euler(-k.l*0.35,-k.y*0.45,0,'YXZ')));
    for(const s of ['l','r']){ const f=foot[s].clone(); ik('thigh_'+s,'calf_'+s,'foot_'+s,f,new V(s==='l'?0.25:-0.25,0,1)); const w=footQ[s].clone(), p=B['foot_'+s].parent.getWorldQuaternion(new Q()).invert(); B['foot_'+s].quaternion.copy(p.multiply(w)); B['foot_'+s].updateMatrixWorld(true); }
    turn(B.clavicle_r,new Q().setFromEuler(new T.Euler(0,0,-cl((k.h.y-1.35)*0.7,0,0.35))));
    ik('upperarm_r','lowerarm_r','hand_r',k.h,new V(-0.75,-0.65,-0.25)); setHand(k.b);
    if(k.lh) ik('upperarm_l','lowerarm_l','hand_l',k.lh,new V(0.75,-0.65,-0.2)); };
  const LH=[.27,1.16,.30]; const K=(t,q)=>({t,h:new V(...q[0]),b:new V(...q[1]).normalize(),y:q[2],l:q[3],d:q[4],z:q[5],lh:new V(...(q[6]||LH))});
  const gd=[GUARD.h,GUARD.b,GUARD.y,GUARD.l,GUARD.d,GUARD.z];
  const sampler=keys=>{ const ks=[K(0,gd),...keys.map(q=>K(q[0],q.slice(1))),K(1,gd)]; const cr=(p0,p1,p2,p3,t0,t1,t2,t3,t)=>{ const m1=(p2-p0)/(t2-t0)*(t2-t1), m2=(p3-p1)/(t3-t1)*(t2-t1), u=(t-t1)/(t2-t1), u2=u*u,u3=u2*u; return (2*u3-3*u2+1)*p1+(u3-2*u2+u)*m1+(-2*u3+3*u2)*p2+(u3-u2)*m2; };
    return t=>{ let i=0; while(i<ks.length-2&&ks[i+1].t<t) i++; const a=ks[Math.max(0,i-1)],b=ks[i],c=ks[i+1],d=ks[Math.min(ks.length-1,i+2)], t0=a===b?b.t-0.1:a.t, t3=d===c?c.t+0.1:d.t, f=g=>cr(g(a),g(b),g(c),g(d),t0,b.t,c.t,t3,t), v=n=>new V(f(q=>q[n].x),f(q=>q[n].y),f(q=>q[n].z)); const lh=v('lh'), yy=f(q=>q.y), l0=lh.clone(); if(!keys[0][7]){ lh.applyAxisAngle(new V(0,1,0),cl(yy*0.45,-.3,.3)); lh.y+=f(q=>q.d)*0.8; } return {h:v('h'),b:v('b').normalize(),lh,y:f(q=>q.y),l:f(q=>q.l),d:f(q=>q.d),z:f(q=>q.z)}; }; };
  const out=[], lib=(name,s,dur,o)=>out.push(bake(name,dur||src(s).duration,(o&&o.fps)||24,f=>at(s,o&&o.map?o.map(f):f),o));
  // arms carry a weapon: the free walk keeps the wrist from flapping
  lib('Idle','Idle_Loop',0,{fps:10}); lib('Run','Jog_Fwd_Loop'); lib('Sprint','Sprint_Loop'); lib('Stroll','Walk_Loop');
  // a brisk walk at 3 m/s: between the library's stroll and its jog, stride phases matched
  { const ph=n=>{ const a=[]; for(let i=0;i<48;i++){ at(n,i/48); a.push(wp('ball_l').z-wp('ball_r').z); } return a; }, A=ph('Walk_Loop'), C=ph('Jog_Fwd_Loop'); let bs=0,bv=-1e9; for(let s=0;s<48;s++){ let v=0; for(let i=0;i<48;i++) v+=A[i]*C[(i+s)%48]; if(v>bv){ bv=v; bs=s; } }
    out.push(bake('Walk',1.0,24,f=>{ at('Walk_Loop',f%1); const a=snap(); at('Jog_Fwd_Loop',(f+bs/48)%1); const c=snap(), m={}; for(const n of names) m[n]=a[n].clone().slerp(c[n],0.42); m._p=a._p.clone().lerp(c._p,0.42); put(m); })); }
  out.push(bake('Attacking_Idle',src('Sword_Idle').duration,12,f=>{ const s=Math.sin(f*Math.PI*2); strikePose({...K(0,gd),h:new V(GUARD.h[0],GUARD.h[1]+0.012*s,GUARD.h[2]),lh:new V(LH[0],LH[1]+0.01*s,LH[2]),d:-0.02+0.008*s,l:GUARD.l+0.012*s}); }));
  lib('Death','Death01'); lib('Roll','Roll',0.9,{map:f=>0.04+f*0.8}); lib('RecieveHit','Hit_Chest',0.5); lib('RecieveHit_Attacking','Hit_Head',0.6);
  lib('Punch','Punch_Cross',0.8,{free:true}); 
  out.push(bake('PickUp',1.0,20,f=>{ const k=f<0.46?Math.sin(f/0.46*Math.PI/2):Math.cos((f-0.46)/0.54*Math.PI/2); strikePose({...K(0,gd),h:new V(lerp(-.27,-.12,k),lerp(1.1,.42,k),lerp(.3,.46,k)),b:new V(.3,lerp(.78,.1,k),.8).normalize(),lh:new V(lerp(.27,.18,k),lerp(1.16,.7,k),lerp(.3,.36,k)),y:.2*k,l:.75*k,d:-.42*k,z:-.05*k}); }));
  const poses={}; for(const n in S){ poses[n]=sampler(S[n]); out.push(bake(n,1,30,f=>strikePose(poses[n](f)))); }
  // the two blows the older code asks for by name, with the impact where that code expects it
  const warp=(f,hk)=>f<hk?f/hk*HIT:HIT+(f-hk)/(1-hk)*(1-HIT); out.push(bake('Dagger_Attack',1,30,f=>strikePose(poses.S_r(warp(f,0.4))))); out.push(bake('Dagger_Attack2',1,30,f=>strikePose(poses.S_o(warp(f,0.57)))));
  return out; }
