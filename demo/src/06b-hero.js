/* ================= Argis: his own model (models/hero.glb, made by tools/hero/build.mjs) =================
   Body and movement: Quaternius, Universal Base Characters + Universal Animation Library (CC0).
   Same handles as makeHumanoidSK (arms, legs, holders, clip names), so poses, riding, IK and weapons work unchanged. */
const HERO=SKEL&&MODELS.hero&&MODELS.hero.scene?MODELS.hero:null, HERO_K=1.1, HERO_HIT=0.42;
const HERO_SEAT=SEAT_Y+0.99*C_SCALE-0.975*HERO_K+0.03;
// ground speed of each gait at time scale 1, metres per second
const HERO_GAIT=[['Stroll',0.92*HERO_K,1.7],['Walk',3.4*HERO_K,4.7],['Run',5.86*HERO_K,8],['Sprint',9.1*HERO_K,99]];
function makeHero(){
  const mats=[], root=new T3.Group(), body=new T3.Group(); root.add(body);
  const model=T3.SkeletonUtils.clone(HERO.scene); model.scale.setScalar(HERO_K); body.add(model);
  model.traverse(o=>{ if(!o.isMesh) return; o.material=o.material.clone(); mats.push(o.material); o.castShadow=!/eyes/.test(o.name); o.receiveShadow=false; o.frustumCulled=false; });
  { let sk=null; model.traverse(o=>{ if(!o.isSkinnedMesh) return; if(!sk) sk=o.skeleton; else o.bind(sk,o.bindMatrix); }); }   // one skeleton for the whole outfit: its bones are computed once a frame
  const B=n=>findBone(model,n), clips=clipsOf(HERO), hold={}, drive=[];
  const rest=new Map(); model.traverse(o=>{ if(o.isBone) rest.set(o,o.quaternion.clone()); });
  const LIMB=[['upper','Torso'],['armL','UpperArm.L'],['armR','UpperArm.R'],['legL','UpperLeg.L'],['legR','UpperLeg.R'],['kneeL','LowerLeg.L'],['kneeR','LowerLeg.R'],['headD','Head'],['elbowL','LowerArm.L'],['elbowR','LowerArm.R']];
  model.updateMatrixWorld(true); const Wrest=LIMB.map(q=>B(q[1]).getWorldQuaternion(new T3.Quaternion()));   // legs hang straight here: the base of the riding seat
  const seatBones=['Hips','UpperLeg.L','UpperLeg.R','LowerLeg.L','LowerLeg.R','Foot.L','Foot.R'].map(B).map(b=>({b,q:b.quaternion.clone(),p:b.position.clone()}));
  const mixer=new T3.AnimationMixer(model), play=makePlayer(mixer,clips); play('Idle',0); mixer.update(0); model.updateMatrixWorld(true);
  LIMB.forEach((q,i)=>{ const b=B(q[1]), Wi=b.getWorldQuaternion(new T3.Quaternion()), leg=/leg|knee/.test(q[0]); hold[q[0]]=new T3.Object3D();
    drive.push({b,h:hold[q[0]],Wi,WiInv:Wi.clone().invert(),Wr:leg?Wrest[i]:null,WrInv:leg?Wrest[i].clone().invert():null,bind:rest.get(b),last:b.quaternion.clone()}); });
  const wp=n=>B(n).getWorldPosition(new V());
  const handL=holderOn(model,B('Fist.L'),body), handR=holderOn(model,B('Fist.R'),body), headH=holderOn(model,B('Head'),body), hipsH=holderOn(model,B('Hips'),body), footL=holderOn(model,B('Foot.L'),body), footR=holderOn(model,B('Foot.R'),body);
  // the weapon sits in the closed palm and leaves the fist on the thumb side: holder -y is the blade
  { const D=wp('index_01_r').sub(wp('pinky_01_r')).normalize(), W=wp('Fist.R'), F=wp('middle_01_r').sub(W), c=W.clone().addScaledVector(F,0.72); F.normalize(); const X=F.addScaledVector(D,-F.dot(D)).normalize(), Y=D.clone().negate(), Z=new V().crossVectors(X,Y);
    const q=new T3.Quaternion().setFromRotationMatrix(new T3.Matrix4().makeBasis(X,Y,Z)), b=B('Fist.R'); handR.quaternion.copy(b.getWorldQuaternion(new T3.Quaternion()).invert().multiply(q)); handR.position.copy(b.worldToLocal(c)); }
  { const b=B('Fist.L'), c=wp('Fist.L').lerp(wp('middle_01_l'),0.72); handL.position.copy(b.worldToLocal(c)); }
  const tri=s=>[B('UpperArm.'+s),B('LowerArm.'+s),B('Fist.'+s)];
  const h={hero:true,skirt:null,sheath:null,root,body,headD:hold.headD,upper:hold.upper,armL:hold.armL,armR:hold.armR,legL:hold.legL,legR:hold.legR,kneeL:hold.kneeL,kneeR:hold.kneeR,elbowL:hold.elbowL,elbowR:hold.elbowR,
    handL,handR,headH,hipsH,footL,footR,armMount:handL,ikB:{L:tri('L'),R:tri('R')},mats,flashC:new T3.Color(),skel:true,anim:'Idle',ts:1,_face:true,_gold:true,_gear:true};
  // the clip the game asks for -> the one this body plays and where in it
  const pick=()=>{ const n=h.anim, C=h.clip;
    if(n==='Walk'||n==='Run'){ const v=P.speed||0; if(v<0.3) return {n,ts:h.ts*(h.walkDir||1)}; const g=HERO_GAIT.find(q=>v<q[2]); return {n:g[0],ts:clamp(v/g[1],0.55,1.5)*(h.walkDir||1)}; }
    const od=SK.charClips[n]?SK.charClips[n].duration:1;
    if(C&&C.hs&&C.name===n&&clips['S_'+P.sDir]){ const hf=HITF[n]||0.45, f=clamp((h.clipTime||0)/od,0,1); return {n:'S_'+P.sDir,f:f<hf?f/hf*HERO_HIT:HERO_HIT+(f-hf)/(1-hf)*(1-HERO_HIT)}; }
    if(!clips[n]) return {n:'Idle',ts:1}; const nd=clips[n].duration;
    return h.clipTime!=null?{n,f:h.clipTime/od}:{n,ts:h.clip?h.ts*nd/od:h.ts}; };
  h.sync=function(dt){
    for(const d of drive) d.b.quaternion.copy(d.last);
    const w=pick(), staged=w.n.startsWith('S_'); play(w.n,h.fade,h.restart); h.restart=false; const A=play.acts[w.n];
    if(w.f!=null){ A.setEffectiveTimeScale(0); A.time=clamp(w.f,0,0.9995)*A.getClip().duration; mixer.update(dt); } else { A.setEffectiveTimeScale(w.ts||1); mixer.update(dt); }
    for(const d of drive) d.last.copy(d.b.quaternion);
    if(h.riding) for(const r of seatBones){ r.b.quaternion.copy(r.q); r.b.position.copy(r.p); }
    for(const d of drive){ if(staged&&d.h===hold.upper) continue; const r=d.h.rotation; if(r.x||r.y||r.z){ const ride=h.riding&&d.Wr; _e.set(r.x,r.y,r.z); _q.setFromEuler(_e); _q2.copy(ride?d.WrInv:d.WiInv).multiply(_q).multiply(ride?d.Wr:d.Wi); d.b.quaternion.multiply(_q2); } }
    for(const d of drive){ const q=d.b.quaternion; if(!(isFinite(q.x)&&isFinite(q.y)&&isFinite(q.z)&&isFinite(q.w))) q.copy(d.bind); }
    if(FEAT.heroArms) FEAT.heroArms(h,dt);
  };
  return h;
}
