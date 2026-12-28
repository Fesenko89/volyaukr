/* ================= Argis: his own model (models/hero.glb, made by tools/hero/build.mjs) =================
   Body and movement: Quaternius, Universal Base Characters + Universal Animation Library (CC0).
   Same handles as makeHumanoidSK (arms, legs, holders, clip names), so poses, riding, IK and weapons work unchanged. */
const HERO=SKEL&&MODELS.hero&&MODELS.hero.scene?MODELS.hero:null, HERO_K=1.1, HERO_HIT=0.42;
const HERO_SEAT=SEAT_Y+0.99*C_SCALE-0.975*HERO_K+0.03;
// ground speed of each gait at time scale 1, metres per second
const HERO_GAIT=[['Stroll',0.92*HERO_K,1.7],['Walk',3.4*HERO_K,4.7],['Run',5.86*HERO_K,8],['Sprint',9.1*HERO_K,99]];
const HEAD_UP=-0.24;   // the library's stance looks at the ground; people at peace look ahead
const HERO_GRIP={R:null,L:null};   // how the fists hold things, measured on Argis's fingers and used for everybody
function makeHero(){ return rigBody(T3.SkeletonUtils.clone(HERO.scene),HERO_K,null); }
// one builder for Argis and for all the others; o = the look of an ordinary person (null for Argis)
// the staged blow for a weapon and a direction; a move may name its own. With a shield on the arm the two-handed blows of the axe are struck with one hand
const STAGE={akinak:{r:'S_a_r',l:'S_a_l',u:'S_a_u',o:'S_a_o',H:'S_a_H',t:'S_a_t',J:'S_a_J'}, sagaris:{r:'S_g_r',l:'S_a_u',u:'S_a_u',o:'S_g_o',H:'S_g_H',t:'S_a_t',J:'S_g_J'}, spear:{r:'S_p_r',l:'S_p_k',u:'S_p_k',o:'S_a_o',H:'S_p_H',t:'S_p_t',k:'S_p_k',J:'S_a_J'}};
function stageOf(w,dir,st,shield){ const T=STAGE[w==='wood'?'akinak':w]; let n=st||(T&&T[dir])||'S_'+dir; if(shield){ if(n==='S_g_r') n='S_a_r'; else if(n==='S_g_H') n='S_a_H'; } return n; }
function rigBody(model,K,o){ const me=!o;
  const mats=[], root=new T3.Group(), body=new T3.Group(); root.add(body);
  model.scale.setScalar(K); body.add(model);
  model.traverse(o=>{ if(!o.isMesh) return; o.material=o.material.clone(); if(/^(Hair|Mane)$/.test(o.material.name)){ hairLight(o.material); o.material.userData.rim=true; } mats.push(o.material); o.castShadow=!/eyes/.test(o.name); o.receiveShadow=false; o.frustumCulled=!me; });
  { let sk=null; model.traverse(o=>{ if(!o.isSkinnedMesh) return; if(!sk) sk=o.skeleton; else if(o.skeleton!==sk) o.bind(sk,o.bindMatrix); }); }   // one skeleton for the whole outfit: its bones are computed once a frame
  const B=n=>findBone(model,n), clips=me?Object.assign(MODELS.moves&&PEOPLE?{C_SitWarm:peopleClips().C_SitWarm}:{},clipsOf(HERO),MODELS.fight?clipsOf(MODELS.fight):{}):peopleClips(), hold={}, drive=[];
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
  if(!me){ handR.quaternion.copy(HERO_GRIP.R.q); handR.position.copy(HERO_GRIP.R.p); handL.position.copy(HERO_GRIP.L.p); } else {
  { const D=wp('index_01_r').sub(wp('pinky_01_r')).normalize(), W=wp('Fist.R'), F=wp('middle_01_r').sub(W), c=W.clone().addScaledVector(F,0.72); F.normalize(); const X=F.addScaledVector(D,-F.dot(D)).normalize(), Y=D.clone().negate(), Z=new V().crossVectors(X,Y);
    const q=new T3.Quaternion().setFromRotationMatrix(new T3.Matrix4().makeBasis(X,Y,Z)), b=B('Fist.R'); handR.quaternion.copy(b.getWorldQuaternion(new T3.Quaternion()).invert().multiply(q)); handR.position.copy(b.worldToLocal(c)); }
  { const b=B('Fist.L'), c=wp('Fist.L').lerp(wp('middle_01_l'),0.72); handL.position.copy(b.worldToLocal(c)); }
  HERO_GRIP.R={q:handR.quaternion.clone(),p:handR.position.clone()}; HERO_GRIP.L={p:handL.position.clone()}; }
  const tri=s=>[B('UpperArm.'+s),B('LowerArm.'+s),B('Fist.'+s)];
  const h={hero:me,real:true,seatY:SEAT_Y+0.99*C_SCALE-0.975*K+0.03,skirt:null,sheath:null,root,body,headD:hold.headD,upper:hold.upper,armL:hold.armL,armR:hold.armR,legL:hold.legL,legR:hold.legR,kneeL:hold.kneeL,kneeR:hold.kneeR,elbowL:hold.elbowL,elbowR:hold.elbowR,
    handL,handR,headH,hipsH,footL,footR,armMount:handL,ikB:{L:tri('L'),R:tri('R')},mats,flashC:new T3.Color(),skel:true,anim:'Idle',ts:1,_face:true,_gold:true,_gear:true};
  let gv=0, gx=0, gz=0, first=true; const headB=B('Head');
  // an ordinary person's speed is read from how far the body has moved, so the feet do not slide
  const goV=dt=>{ if(me) return P.speed||0; const p=root.position, d=Math.hypot(p.x-gx,p.z-gz); gx=p.x; gz=p.z; if(first||d>2){ first=false; return gv; } if(dt>0.001){ const q=Math.min(9,d/dt/(root.scale.x||1)); gv=lerp(gv,q,q<0.05||gv<0.3?Math.min(1,dt*8):Math.min(0.12,dt*3.5)); } return gv; };
  // a gait is kept until the speed is clearly another one: a body that moves right at the border would start its step anew every frame and never finish it
  let gi=-1, gAge=0; const gaitOf=(v,dt)=>{ gAge+=dt; const n=HERO_GAIT.findIndex(q=>v<q[2]); if(gi<0||Math.abs(n-gi)>1) { gi=n; gAge=0; } else if(n!==gi&&gAge>0.5){ const edge=HERO_GAIT[Math.min(n,gi)][2]; if(n>gi?v>edge*1.12:v<edge*0.88){ gi=n; gAge=0; } } return HERO_GAIT[gi]; };
  // sideways and backward steps with the weapon ready: the way the body really moves against the way it looks
  let sx=0, sz=0, wx=0, wz=0; const stepOf=dt=>{ const p=root.position, x=p.x-sx, z=p.z-sz; sx=p.x; sz=p.z; if(dt>0.001&&Math.hypot(x,z)<1.5){ const a=root.rotation.y, c=Math.cos(a), s=Math.sin(a), k=Math.min(1,dt*9); wx=lerp(wx,(x*c-z*s)/dt,k); wz=lerp(wz,(x*s+z*c)/dt,k); } };
  const armOf=()=>me?curWeapKey():h.arm||(handR.children.some(o=>o.userData.shaft&&o.visible)?'spear':handR.children.some(o=>o.userData.axe&&o.visible)?'sagaris':'akinak');
  // the clip the game asks for -> the one this body plays and where in it
  const pick=dt=>{ const n=h.anim, C=h.clip, v0=goV(dt); let dir=me?P.sDir:h.sDir; stepOf(dt);
    if(n==='Walk'||n==='Run'){ const v=v0; if(v<0.3) return {n:me?n:'Idle',ts:h.ts*(h.walkDir||1)}; if(h.stance&&clips.W_l&&!h.riding&&v<4.2&&(Math.abs(wx)>Math.abs(wz)*1.15||wz<-0.4)){ const side=Math.abs(wx)>Math.abs(wz)*1.15; return {n:side?(wx>0?'W_l':'W_r'):'W_b',ts:clamp((side?Math.abs(wx)/0.85:-wz/1.0)*HERO_K/K,0.6,2.3)}; } const g=gaitOf(v,dt); return {n:g[0],ts:clamp(v/g[1]*HERO_K/K,0.55,1.5)*(h.walkDir||1)}; }
    const od=SK.charClips[n]?SK.charClips[n].duration:1;
    if(!me&&!dir&&C&&!C.camp&&clips.S_a_r&&/^Dagger/.test(n)&&handR.children.some(o=>o.visible&&(o.userData.sword||o.userData.shaft==='z'||o.userData.axe))) dir=C.sd||(C.sd=armOf()==='spear'?'t':['r','l','o','u'][(Math.random()*4)|0]);
    if(C&&(me?C.hs||C.st:/^Dagger/.test(n)&&dir)&&C.name===n&&(clips['S_'+dir]||clips.S_a_r)){ const sn=stageOf(armOf(),dir,C.st||(me?P.move&&P.move.st:h.mst),me&&PSHIELD.visible); const hf=HITF[n]||0.45, f=clamp((h.clipTime!=null?h.clipTime:me&&!C.st?0:C.t*C.ts)/od,0,1); return {n:clips[sn]?sn:'S_'+dir,f:f<hf?f/hf*HERO_HIT:HERO_HIT+(f-hf)/(1-hf)*(1-HERO_HIT)}; }
    if(n==='Attacking_Idle'&&clips.G_a&&!(me&&FIST.on)&&!h.bare){ const g=armOf(); if(g!=='fists') return {n:g==='spear'?'G_p':'G_a',ts:1}; }
    if(n==='Death'&&clips.Death_b&&!me){ if(!h.deathN) h.deathN=['Death','Death_b','Death_c'][(Math.random()*3)|0]; return h.clipTime!=null?{n:h.deathN,f:h.clipTime/od}:{n:h.deathN,ts:h.clip?h.ts*clips[h.deathN].duration/od:h.ts}; }
    if(!clips[n]) return {n:'Idle',ts:1}; const nd=clips[n].duration;
    return h.clipTime!=null?{n,f:h.clipTime/od}:{n,ts:h.clip?h.ts*nd/od:h.ts}; };
  h.sync=function(dt){
    if(h.wristQ){ for(const s in h.wristQ) h.ikB[s][2].quaternion.copy(h.wristQ[s]); h.wristQ=null; }   // a wrist turned by hand goes back: a clip in which it does not move would never write it again
    for(const d of drive) d.b.quaternion.copy(d.last);
    const w=pick(dt), staged=w.n.startsWith('S_'); play(w.n,h.fade,h.restart); h.restart=false; const A=play.acts[w.n];
    if(w.f!=null){ A.setEffectiveTimeScale(0); A.time=clamp(w.f,0,0.9995)*A.getClip().duration; mixer.update(dt); } else { A.setEffectiveTimeScale(w.ts||1); mixer.update(dt); }
    for(const d of drive) d.last.copy(d.b.quaternion);
    if(h.riding) for(const r of seatBones){ r.b.quaternion.copy(r.q); r.b.position.copy(r.p); }
    for(const d of drive){ if(staged&&d.h===hold.upper) continue; const r=d.h.rotation, up=d.h===hold.headD&&!h.stance&&/^(Idle|Stroll|Talk|Fold)/.test(w.n)?HEAD_UP:0; if(r.x||r.y||r.z||up){ const ride=h.riding&&d.Wr; _e.set(r.x+up,r.y,r.z); _q.setFromEuler(_e); _q2.copy(ride?d.WrInv:d.WiInv).multiply(_q).multiply(ride?d.Wr:d.Wi); d.b.quaternion.multiply(_q2); } }
    for(const d of drive){ const q=d.b.quaternion; if(!(isFinite(q.x)&&isFinite(q.y)&&isFinite(q.z)&&isFinite(q.w))) q.copy(d.bind); }
    if(me){ if(FEAT.heroArms) FEAT.heroArms(h,dt); faceLive(h,dt,{shut:P.dead,frown:h.stance||P.block?0.75:0,pain:P.flash>0||P.stagger>0?0.9:0,open:h.clip&&h.clip.hs?0.14:saysNow('Аргіс')?mouthAt(P.time||performance.now()/1000):0}); } else { model.position.y=Math.min(0,h.body.position.y)*(0.975*K/0.71-1); headB.scale.setScalar(root.scale.x<0.8?1.24:1); if(handR.children.length) holdShaft(h); }   // the older poses were made for shorter legs: sit lower; a child's head is larger
  };
  return h;
}
