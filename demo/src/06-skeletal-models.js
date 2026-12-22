/* ================= Skeletal models (Quaternius, CC0) ================= */
const SKEL=!!(MODELS&&MODELS.char&&MODELS.horse&&T3.SkeletonUtils);
// the animals were made of flat facets: average the normals of facets that meet at a gentle angle, so the hide looks round
function smoothHide(g){ if(!g) return; g.scene.traverse(o=>{ if(!o.isMesh||o.geometry._smooth) return; const G0=o.geometry; G0._smooth=true; const p=G0.attributes.position, n=G0.attributes.normal; if(!p||!n) return; const M=new Map(), N=[]; for(let i=0;i<p.count;i++){ const k=Math.round(p.getX(i)*2e3)+','+Math.round(p.getY(i)*2e3)+','+Math.round(p.getZ(i)*2e3); let a=M.get(k); if(!a) M.set(k,a=[]); a.push(i); N.push(new V(n.getX(i),n.getY(i),n.getZ(i))); }
    const out=new Float32Array(p.count*3), s=new V(); for(const a of M.values()) for(const i of a){ s.set(0,0,0); for(const j of a) if(N[i].dot(N[j])>0.35) s.add(N[j]); s.normalize().toArray(out,i*3); } G0.setAttribute('normal',new T3.BufferAttribute(out,3)); }); }
if(MODELS) for(const k of ['horse','cow','sheep','dog']) try{ smoothHide(MODELS[k]); }catch(err){ console.warn('smooth',k,err); }
const nmz=s=>String(s||'').replace(/[^A-Za-z0-9]/g,'').toLowerCase();
function findBone(root,name){ let r=null; const t=nmz(name); root.traverse(o=>{ if(!r&&o.isBone&&nmz(o.name)===t) r=o; }); return r; }
function clipsOf(g){ const m={}; (g.animations||[]).forEach(c=>{ if(c.name.indexOf('|')<0) m[c.name]=c; }); return m; }
const ANIM={dog:MODELS&&MODELS.dog&&T3.SkeletonUtils?MODELS.dog:null,cat:MODELS&&MODELS.cat&&T3.SkeletonUtils?MODELS.cat:null};
const SK=SKEL?{char:MODELS.char.scene,horse:MODELS.horse.scene,charClips:clipsOf(MODELS.char),horseClips:clipsOf(MODELS.horse)}:null;
const C_SCALE=0.72, H_SCALE=0.53, SEAT_Y=3.42*H_SCALE-0.99*C_SCALE+0.04;
const _q=new T3.Quaternion(), _q2=new T3.Quaternion(), _e=new T3.Euler(), _wp=new V();
function shade(hex,f){ const c=new T3.Color(hex); c.multiplyScalar(f); return c; }
function recolor(model,mats,colorFor){
  model.traverse(o=>{ if(!o.isMesh) return; o.castShadow=true; o.receiveShadow=false; o.frustumCulled=!o.isSkinnedMesh; if(o.isSkinnedMesh&&o.geometry){ try{ const g=o.geometry; if(!g._bsBig){ g.computeBoundingSphere(); if(g.boundingSphere&&isFinite(g.boundingSphere.radius)&&g.boundingSphere.radius>0){ g.boundingSphere.radius*=1.9; g._bsBig=true; } } if(g._bsBig) o.frustumCulled=true; }catch(err){} }
    const fix=m=>{ const c=m.clone(); const want=colorFor[m.name]; if(want!==undefined&&want!==null) c.color.copy(want instanceof T3.Color?want:new T3.Color(want)); c.roughness=0.85; c.metalness=0; mats.push(c); return c; };
    o.material=Array.isArray(o.material)?o.material.map(fix):fix(o.material); });
}
function makePlayer(mixer,clips){
  const acts={}; for(const n in clips) acts[n]=mixer.clipAction(clips[n]);
  let cur=null;
  const fn=function(name,fade,once){
    if(!acts[name]) return; const a=acts[name];
    if(cur===name){ if(once){ a.reset(); a.setEffectiveTimeScale(1); a.setLoop(T3.LoopOnce,1); a.clampWhenFinished=true; a.play(); } return; }
    a.reset(); a.enabled=true; a.setEffectiveWeight(1); a.setEffectiveTimeScale(1);
    if(name==='Death'||once){ a.setLoop(T3.LoopOnce,1); a.clampWhenFinished=true; } else a.setLoop(T3.LoopRepeat,Infinity);
    a.play(); if(cur&&acts[cur]) acts[cur].crossFadeTo(a,fade==null?0.25:fade,false); cur=name;
  };
  fn.acts=acts; return fn;
}
function holderOn(model,bone,parentFallback){
  const h=new T3.Group();
  if(!bone){ parentFallback.add(h); return h; }
  const q=new T3.Quaternion(); bone.getWorldQuaternion(q); h.quaternion.copy(q.invert());
  const s=new V(); bone.getWorldScale(s); h.scale.set(1/s.x,1/s.y,1/s.z);
  bone.add(h); return h;
}
function makeHumanoidSK(cfg){
  const mats=[];
  const root=new T3.Group(), body=new T3.Group(); root.add(body);
  const model=T3.SkeletonUtils.clone(SK.char); model.scale.setScalar(C_SCALE); body.add(model);
  const tun=new T3.Color(cfg.tunic);
  recolor(model,mats,{Skin:cfg.skin,Shirt:cfg.tunic,UnderShirt:tun.clone().multiplyScalar(0.7),Pants:cfg.pants,Boots:cfg.boots||'#2a1d14',Detail:cfg.belt,'Material.006':cfg.belt,Material006:cfg.belt,Hair:cfg.hair||cfg.beard||'#3a2414'});
  const B=n=>findBone(model,n);
  const drive=[], hold={};
  // align everything to the Idle pose (arms down), not the bind pose
  const binds=new Map(); model.traverse(o=>{ if(o.isBone) binds.set(o,o.quaternion.clone()); });
  const mixer=new T3.AnimationMixer(model), play=makePlayer(mixer,SK.charClips);
  play('Idle',0); mixer.update(0); model.updateMatrixWorld(true);
  [['upper','Torso'],['armL','UpperArm.L'],['armR','UpperArm.R'],['legL','UpperLeg.L'],['legR','UpperLeg.R'],['kneeL','LowerLeg.L'],['kneeR','LowerLeg.R'],['headD','Head'],['elbowL','LowerArm.L'],['elbowR','LowerArm.R']].forEach(q=>{
    const b=B(q[1]); hold[q[0]]=new T3.Object3D(); if(!b) return;
    const Wi=new T3.Quaternion(); b.getWorldQuaternion(Wi);
    drive.push({b,h:hold[q[0]],Wi,WiInv:Wi.clone().invert(),bind:binds.get(b).clone()});
  });
  const s1=new V(); model.getWorldScale(s1);
  const handL=holderOn(model,B('Fist.L'),body), handR=holderOn(model,B('Fist.R'),body), headH=holderOn(model,B('Head'),body), hipsH=holderOn(model,B('Hips'),body), footL=holderOn(model,B('Foot.L'),body), footR=holderOn(model,B('Foot.R'),body);
  // hats and beards sit on the head bone
  const add=(g,m,x,y,z)=>{ m.polygonOffset=true; m.polygonOffsetFactor=-2; m.polygonOffsetUnits=-2; const o=new T3.Mesh(g,m); o.position.set(x,y,z); o.castShadow=true; headH.add(o); mats.push(m); return o; };
  const hm=matU(cfg.hatC||'#6a4426');
  if(cfg.hat==='hood'){ const o=add(new T3.ConeGeometry(0.29,0.6,8),hm,0,0.62,-0.05); o.rotation.x=-0.32;
  }
  else if(cfg.hat==='wrap'){ const o=add(new T3.IcosahedronGeometry(0.33,1),hm,0,0.5,-0.02); o.scale.set(1.05,0.72,1.05); }
  else if(cfg.hat==='tiara'){ const cap=add(new T3.SphereGeometry(0.31,10,7,0,TAU,0,Math.PI*0.55),hm,0,0.36,-0.02); cap.scale.set(1,1.15,1.08);
    const tip=add(new T3.ConeGeometry(0.17,0.34,8),hm,0,0.78,0.02); tip.rotation.x=0.55; tip.position.z=0.08;
    for(const sg of [-1,1]){ const lp=add(new T3.BoxGeometry(0.07,0.36,0.2),hm,sg*0.27,0.12,0.02); lp.rotation.z=sg*0.12; }
    const chin=add(new T3.TorusGeometry(0.22,0.05,4,10,Math.PI),hm,0,0.02,0.05); chin.rotation.set(Math.PI/2+0.25,0,Math.PI); chin.scale.set(1.15,1,0.9);
    const back=add(new T3.BoxGeometry(0.4,0.3,0.06),hm,0,0.18,-0.27); back.rotation.x=0.15; }
  else if(cfg.hat==='kidaris'){ add(new T3.CylinderGeometry(0.27,0.29,0.55,12),hm,0,0.68,0); const gm=new T3.MeshStandardMaterial({color:'#e0b04a',metalness:0.85,roughness:0.28});
    for(let i=0;i<12;i++){ const a=i/12*TAU, c=add(new T3.BoxGeometry(0.1,0.12,0.04),gm,Math.sin(a)*0.27,0.99,Math.cos(a)*0.27); c.rotation.y=a; } add(new T3.TorusGeometry(0.29,0.025,4,16),gm,0,0.45,0).rotation.x=Math.PI/2; }
  if(cfg.beard){ const bd=add(new T3.SphereGeometry(0.1,8,6),matU(cfg.beard),0,-0.07,0.2); bd.scale.set(1.15,0.75,0.6); }
  const goldM=new T3.MeshStandardMaterial({color:'#e0b04a',metalness:0.8,roughness:0.28,emissive:new T3.Color('#2a1a00')});
  if(cfg.torque||((cfg.belt==='#c9a227'||cfg.belt==='#e0b04a'||cfg.belt==='#d9a441')&&cfg.hat!=='tiara')){ const tq=new T3.Mesh(new T3.TorusGeometry(0.17,0.035,6,16),goldM); tq.rotation.x=Math.PI/2; tq.position.set(0,-0.02,0.02); headH.add(tq); for(const sg of [-1,1]){ const k=new T3.Mesh(new T3.SphereGeometry(0.045,6,4),goldM); k.position.set(sg*0.07,-0.02,0.18); headH.add(k); } }
  let skirt=null, sheathG=null;
  if(cfg.hat==='hood'&&!cfg.noDress){ const sc=new T3.Color(cfg.tunic).multiplyScalar(0.85), cm=new T3.MeshStandardMaterial({color:sc,roughness:0.95,flatShading:true}), hm=new T3.MeshStandardMaterial({color:new T3.Color(cfg.tunic).multiplyScalar(0.5),roughness:1});
    // no skirt or tails: plain tunic with belt reads best on this model
    if(!cfg.noAkinak){ const ak=new T3.Group(); const sb=new T3.Mesh(new T3.BoxGeometry(0.08,0.36,0.035),matU('#4a2a18')); sb.position.y=-0.16; ak.add(sb); const tip=new T3.Mesh(new T3.SphereGeometry(0.06,6,4),goldM); tip.scale.set(1.3,0.6,0.7); tip.position.y=-0.34; ak.add(tip);
      const hilt=new T3.Mesh(new T3.CylinderGeometry(0.022,0.022,0.13,6),matU('#2a1d14')); hilt.position.y=0.08; ak.add(hilt); const pm=new T3.Mesh(new T3.BoxGeometry(0.13,0.03,0.04),goldM); pm.position.y=0.15; ak.add(pm); const gd=new T3.Mesh(new T3.BoxGeometry(0.12,0.04,0.05),goldM); gd.position.y=0.02; ak.add(gd);
      ak.position.set(-0.32,-0.08,0.06); ak.rotation.set(0.15,0,0.35); hipsH.add(ak); ak.userData.hilt=[hilt,pm,gd]; sheathG=ak; } }
  const h={skirt,sheath:sheathG,root,body,headD:hold.headD,upper:hold.upper,armL:hold.armL,armR:hold.armR,legL:hold.legL,legR:hold.legR,kneeL:hold.kneeL,kneeR:hold.kneeR,elbowL:hold.elbowL,elbowR:hold.elbowR,
    handL,handR,headH,hipsH,footL,footR,armMount:handL,ikB:{L:[B('UpperArm.L'),B('LowerArm.L'),B('Fist.L')].every(Boolean)?[B('UpperArm.L'),B('LowerArm.L'),B('Fist.L')]:null,R:[B('UpperArm.R'),B('LowerArm.R'),B('Fist.R')].every(Boolean)?[B('UpperArm.R'),B('LowerArm.R'),B('Fist.R')]:null},mats,flashC:new T3.Color(),skel:true,anim:'Idle',ts:1};
  const seatBones=['Hips','UpperLeg.L','UpperLeg.R','LowerLeg.L','LowerLeg.R','Foot.L','Foot.R'].map(n=>B(n)).filter(Boolean).map(b=>({b,q:b.quaternion.clone(),p:b.position.clone()}));
  h.sync=function(dt){
    // the mixer writes a bone only when its value changes: put back its last output, or a frozen clip would leave the bones in the bind pose
    for(const d of drive) d.b.quaternion.copy(d.last||d.bind);
    play(h.anim,h.fade,h.restart); h.restart=false;
    { const A=play.acts&&play.acts[h.anim]; if(A){ if(h.clipTime!=null){ if(A.timeScale!==0) A.setEffectiveTimeScale(0); A.time=Math.max(0,Math.min(h.clipTime,A.getClip().duration-0.001)); } else if(h.anim==='Walk'||h.anim==='Run'){ const d=h.walkDir||1; if(A.timeScale!==d) A.setEffectiveTimeScale(d); } else if(A.timeScale!==1) A.setEffectiveTimeScale(1); } }
    mixer.update(dt*(h.ts||1)); for(const d of drive) (d.last||(d.last=new T3.Quaternion())).copy(d.b.quaternion);
    if(h.riding) for(const r of seatBones){ r.b.quaternion.copy(r.q); r.b.position.copy(r.p); }
    for(const d of drive){ const r=d.h.rotation; if(r.x||r.y||r.z){ _e.set(r.x,r.y,r.z); _q.setFromEuler(_e); _q2.copy(d.WiInv).multiply(_q).multiply(d.Wi); d.b.quaternion.multiply(_q2); } }
    for(const d of drive){ const q=d.b.quaternion; if(!(isFinite(q.x)&&isFinite(q.y)&&isFinite(q.z)&&isFinite(q.w))) q.copy(d.bind); }
  };
  return h;
}
function makeHorseSK(coat,mane,cloth){
  const mats=[];
  const root=new T3.Group(), rig=new T3.Group(), body=new T3.Group();
  root.add(rig); rig.position.z=-0.8; rig.add(body); body.position.z=0.8;
  const model=T3.SkeletonUtils.clone(SK.horse); model.scale.setScalar(H_SCALE); body.add(model);
  const c=new T3.Color(coat);
  recolor(model,mats,{Main:c,Main_Dark:c.clone().multiplyScalar(0.62),Main_Light:c.clone().multiplyScalar(1.35),Hair:mane,Muzzle:c.clone().multiplyScalar(0.35)});
  model.updateMatrixWorld(true);
  const torso=findBone(model,'Torso2')||findBone(model,'Torso');
  const saddle=new T3.Group(); body.add(saddle);
  let restY=0; if(torso){ torso.getWorldPosition(_wp); restY=_wp.y; }
  if(false&&cloth){ const cm=matU(cloth); mats.push(cm); const cl=new T3.Mesh(new T3.BoxGeometry(0.86,0.07,0.95),cm); cl.position.set(0,3.42*H_SCALE+0.02,0.02); cl.castShadow=true; saddle.add(cl);
    const fr=new T3.Mesh(new T3.BoxGeometry(0.9,0.04,0.12),matU('#e0b04a')); fr.position.set(0,3.42*H_SCALE+0.03,0.5); saddle.add(fr); }
  const mixer=new T3.AnimationMixer(model), play=makePlayer(mixer,SK.horseClips);
  play('Idle',0);
  const dummy=new T3.Object3D();
  return {root,rig,body,saddle,model,torso,restY,mixer,play,mats,flashC:new T3.Color(),phase:rand(0,6),skel:true,dead:false,cur:'Idle',
    neck:dummy,head:dummy,tail:dummy,legs:[],knees:[]};
}
function makeHumanoid(cfg){ return cfg.hero&&HERO?makeHero():PEOPLE&&HERO_GRIP.R?makePerson(cfg):SKEL?makeHumanoidSK(cfg):makeHumanoidProc(cfg); }
function makeHorse(coat,mane,cloth){ return SKEL?makeHorseSK(coat,mane,cloth):makeHorseProc(coat,mane,cloth); }
function animHorse(Hs,dt,speed,grazing){
  if(!Hs.skel) return animHorseProc(Hs,dt,speed,grazing);
  if(Hs.actT>0) Hs.actT-=dt;
  const want=Hs.dead?'Death':Hs.jumping?'Gallop_Jump':Hs.actT>0?Hs.actAnim:speed<0.3?(grazing?'Eating':(Hs.idleAnim||'Idle')):speed<7?'Walk':'Gallop';
  Hs.play(want);
  const ts=want==='Walk'?clamp(speed/2.6,0.5,2.2):want==='Gallop'?clamp(speed/13,0.65,1.5):want==='Gallop_Jump'?1.5:1;
  Hs.mixer.update(dt*ts);
  if(Hs.torso){ Hs.torso.getWorldPosition(_wp); Hs.body.worldToLocal(_wp); Hs.saddle.position.y=(_wp.y-Hs.restY)*0.9; }
}
function seatRider(h,Hs){
  if(!Hs.skel){ seatRiderProc(h,Hs); return; }
  Hs.saddle.add(h.root); h.root.position.set(0,h.seatY!=null?h.seatY:SEAT_Y,-0.02); h.root.rotation.set(0,0,0); h.legL.rotation.z=0.5; h.legR.rotation.z=-0.5; h.riding=true; if(h.skirt) h.skirt.scale.set(1.1,0.55,1.3);
}
function horseDie(Hs,on){ if(Hs.skel){ Hs.dead=on; return true; } return false; }
function wagon(x,z,rot,cover,persian){
  const g=new T3.Group(); const wood=mat('#6b4a2a'), felt=mat(cover);
  const base=new T3.Mesh(new T3.BoxGeometry(1.8,0.25,3.2),wood); base.position.y=0.85; g.add(base);
  const top=new T3.Mesh(new T3.CylinderGeometry(1.0,1.0,3.0,8,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateY(Math.PI/2),felt); top.position.y=0.98; top.scale.set(0.9,persian?1.0:1.25,1); g.add(top);
  const wg=new T3.CylinderGeometry(0.5,0.5,0.12,10).rotateZ(Math.PI/2);
  [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(q=>{const w=new T3.Mesh(wg,mat('#3e2c1c')); w.position.set(q[0]*0.98,0.5,q[1]*1.0); g.add(w);});
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  g.position.set(x,groundH(x,z),z); g.rotation.y=rot; g.userData.landmark=true; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g);
  obstacles.push({x,z,r:1.9}); return g;
}
function tent(x,z,c1,c2){
  const g=new T3.Group();
  const b=new T3.Mesh(new T3.CylinderGeometry(2.4,2.4,1.8,4).rotateY(Math.PI/4),mat(c1)); b.position.y=0.9; g.add(b);
  const r=new T3.Mesh(new T3.ConeGeometry(2.6,1.8,4).rotateY(Math.PI/4),mat(c2)); r.position.y=2.7; g.add(r);
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  g.position.set(x,groundH(x,z),z); g.userData.landmark=true; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:2.6}); return g;
}
const COW_SK=(function(){ if(!MODELS||!MODELS.cow||!T3.SkeletonUtils) return null; const clips={}; (MODELS.cow.animations||[]).forEach(c=>{ clips[c.name.split('|').pop()]=c; });
  const sc=MODELS.cow.scene; sc.updateMatrixWorld(true); const b=new T3.Box3(), wp=new V(); sc.traverse(o=>{ if(o.isBone){ o.getWorldPosition(wp); b.expandByPoint(wp); } }); const sz=new V(); b.getSize(sz); const m=Math.max(sz.x,sz.y,sz.z); return {scene:sc,clips,k:m>1e-6?2.3/m:1}; })();
const COWS=[];
function updateCows(dt){ for(const c of COWS){ if(Math.hypot(c.g.position.x-camera.position.x,c.g.position.z-camera.position.z)>170) continue; const mv=G.clock-(c.moved||-9)<0.25; c.play(mv?'Run':(c.walk?'Walk':'Idle')); c.mixer.update(dt*(mv?1.2:1)); } }
function cow(x,z,col){
  if(COW_SK){ const g=new T3.Group(), model=T3.SkeletonUtils.clone(COW_SK.scene); model.scale.multiplyScalar(COW_SK.k*rand(0.92,1.06)); g.add(model);
    const c=new T3.Color(col), mats=[]; recolor(model,mats,{White:c.getHex()===new T3.Color('#e0d6c0').getHex()?'#efe8dc':'#f0ebe2',Black:c,Pink:'#d8a090'});
    const mixer=new T3.AnimationMixer(model), play=makePlayer(mixer,COW_SK.clips); play('Idle',0); mixer.update(rand(0,3));
    g.position.set(x,groundH(x,z),z); scene.add(g); const o={g,legs:[],phase:rand(0,6),mixer,play}; COWS.push(o); return o; }
  const g=new T3.Group(); const m=mat(col);
  const b=new T3.Mesh(new T3.BoxGeometry(0.8,0.75,1.6),m); b.position.y=0.95; g.add(b);
  const h=new T3.Mesh(new T3.BoxGeometry(0.4,0.4,0.55),m); h.position.set(0,1.15,0.95); g.add(h);
  const horn=new T3.Mesh(new T3.BoxGeometry(0.7,0.06,0.06),mat('#e8dcc0')); horn.position.set(0,1.38,0.85); g.add(horn);
  const legs=[];
  [[-0.28,0.6],[0.28,0.6],[-0.28,-0.6],[0.28,-0.6]].forEach(q=>{const l=new T3.Group(); l.position.set(q[0],0.6,q[1]); const lm=new T3.Mesh(new T3.CylinderGeometry(0.08,0.07,0.6,5).translate(0,-0.3,0),m); l.add(lm); g.add(l); legs.push(l);});
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  g.position.set(x,groundH(x,z),z); scene.add(g); return {g,legs,phase:rand(0,6)};
}
/* ground decals: opaque-list additive, no depth test, drawn right after the ground */
function decalMat(color,op){return new T3.MeshBasicMaterial({color,transparent:false,opacity:op,blending:T3.AdditiveBlending,depthTest:false,depthWrite:false,side:T3.DoubleSide});}
const ringGeo=new T3.RingGeometry(0.86,1,40).rotateX(-Math.PI/2);
function makeRing(color,op){const m=new T3.Mesh(ringGeo,decalMat(color,op)); m.renderOrder=-4; m.visible=false; scene.add(m); return m;}
const aimLine=new T3.Mesh(new T3.PlaneGeometry(0.25,1).rotateX(-Math.PI/2).translate(0,0,0.5),decalMat('#f2c65c',0.5)); aimLine.renderOrder=-4; aimLine.visible=false; scene.add(aimLine);
const beamTex=canvasTex(4,64,(x,w,h)=>{ const g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(0.75,'rgba(255,255,255,.55)'); g.addColorStop(1,'rgba(255,255,255,1)'); x.fillStyle=g; x.fillRect(0,0,w,h); });
const beam=new T3.Mesh(new T3.CylinderGeometry(0.28,0.28,60,8,1,true),new T3.MeshBasicMaterial({color:'#ffd77a',map:beamTex,transparent:true,opacity:0.2,blending:T3.AdditiveBlending,depthWrite:false,side:T3.DoubleSide,fog:false}));
beam.visible=false; scene.add(beam);

