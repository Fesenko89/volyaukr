/* ================= Entities ================= */
const ents=[];
const PERS_LOOK={tunic:'#30508f',pants:'#d8c79a',skin:'#c99070',hat:'tiara',hatC:'#ece3cf',belt:'#c9a227',beard:'#1d1712'};
function mkEnt(kind,x,z,facing,o){
  o=o||{};
  const e=Object.assign({kind,pos:new V(x,typeof floorAt==='function'?floorAt(x,z):groundH(x,z),z),facing:facing||0,hp:30,maxHp:30,hostile:false,state:'idle',t:0,cd:rand(0.5,1.5),kb:new V(),flash:0,phase:rand(0,6),dead:false,deadT:0,radius:0.6,speed:0,hurtShown:false},o);
  e.maxHp=e.hp;
  if(kind==='scy'){
    e.H=makeHorse(o.coat||'#6b4428','#1a120c',null); scene.add(e.H.root);
    e.h=makeHumanoid(o.look||SCY[0]); seatRider(e.h,e.H); e.h.handL.add(weaponBow('#7a4a28'));
    e.root=e.H.root; e.radius=1.1; e.speed=0;
  } else if(kind==='rider'){
    e.H=makeHorse(o.coat||'#3a2c22','#120d09',o.cloth||'#2f4f8f'); scene.add(e.H.root);
    e.h=makeHumanoid(Object.assign({who:o.who,kid:kind==='kid'},o.look||PERS_LOOK)); seatRider(e.h,e.H); e.h.handR.add(weaponSpear(2.2,'#b9bec2','#c8ccd0'));
    e.root=e.H.root; e.radius=1.1;
  } else {
    e.h=makeHumanoid(Object.assign({who:o.who,kid:kind==='kid'},o.look||PERS_LOOK)); scene.add(e.h.root); e.root=e.h.root;
    if(o.scale) e.h.root.scale.setScalar(o.scale);
    if(kind==='spear'){ e.h.handR.add(weaponSpear(2.2,'#b9bec2',o.champ?'#e0b04a':'#c8ccd0')); const sh=shield('#b08a4a',true); if(e.h.armMount){ sh.position.set(0.06,0.27,0.18); e.h.armMount.add(sh); } else e.h.armL.add(sh); }
    if(kind==='archer'||kind==='hunter') e.h.handL.add(weaponBow(kind==='hunter'?'#6b4024':'#5a3a1e'));
    if(kind==='elder'){ const st=new T3.Mesh(new T3.CylinderGeometry(0.04,0.04,2.0,5),mat('#5a3e26')); st.position.set(0,0.2,0.15); st.userData.shaft='y'; e.h.handR.add(st); }
  }
  if(e.hostile){ e.bar=document.createElement('div'); e.bar.className='ebar'; e.bar.innerHTML='<i></i>'; e.bar.hidden=true; fxLayer.appendChild(e.bar);
    e.ind=document.createElement('div'); e.ind.className='ind'; e.ind.hidden=true; fxLayer.appendChild(e.ind); }
  if(kind==='spear'||kind==='archer'||kind==='rider'||kind==='sentry'||kind==='officer') e.ring=makeRing('#ff3a22',0.8);
  if(o.tool==='hammer'){ const hm=new T3.Group(); const hd=new T3.Mesh(new T3.CylinderGeometry(0.025,0.03,0.5,6),mat('#5a3e26')); hd.position.y=-0.18; hm.add(hd);
    const hh=new T3.Mesh(new T3.BoxGeometry(0.2,0.1,0.1),new T3.MeshStandardMaterial({color:'#4a4a4e',metalness:0.7,roughness:0.4})); hh.position.y=-0.42; hm.add(hh); hm.traverse(m=>{if(m.isMesh)m.castShadow=true;}); e.h.handR.add(hm); }
  if(o.jug){ const j=new T3.Mesh(new T3.CylinderGeometry(0.12,0.2,0.45,8),mat('#a8643a')); j.position.set(0,-0.15,0); e.h.handL.add(j); }
  e.post={x,z}; e.baseFacing=facing||0;
  e.root.position.copy(e.pos); if(e.jy) e.root.position.y+=e.jy; e.root.rotation.y=e.facing;
  ents.push(e); return e;
}
function removeEnt(e){ scene.remove(e.root); if(e.ring) scene.remove(e.ring); if(e.bar) e.bar.remove(); if(e.ind) e.ind.remove(); const i=ents.indexOf(e); if(i>=0) ents.splice(i,1); }
const hostiles=()=>ents.filter(e=>e.hostile&&!e.dead);
const combatants=()=>ents.filter(e=>e.hostile&&!e.dead&&(e.kind==='rider'||e.kind==='spear'||e.kind==='archer'||e.kind==='officer'));

/* --- Scythian camp --- */
const campNPC=[];
let elder=null, cattleList=[], prisoner=null;
const SCY=[
  {tunic:'#7a3a2a',pants:'#4a3d30',skin:'#d9a27a',hat:'hood',hatC:'#8a5a32',belt:'#c9a227'},
  {tunic:'#a85a2c',pants:'#3a4650',skin:'#e0ad86',hat:'wrap',hatC:'#d8c7a3',belt:'#6a4426'},
  {tunic:'#5e6e3a',pants:'#4a3d30',skin:'#d9a27a',hat:'hood',hatC:'#5a3a22',belt:'#c9a227'},
  {tunic:'#8a4a5a',pants:'#5a4a3a',skin:'#e0ad86',hat:'wrap',hatC:'#b8443a',belt:'#e0b04a'}
];
const BURLAP=canvasTex(64,64,(c,w,h)=>{ c.fillStyle='#ffffff'; c.fillRect(0,0,w,h); for(let y=0;y<h;y+=2) for(let x=0;x<w;x+=2){ const v=200+((x*7+y*13)%5)*10+(Math.random()*30|0); c.fillStyle='rgb('+v+','+(v-6)+','+(v-18)+')'; c.fillRect(x+((y/2)%2),y,1.6,1.6); } });
BURLAP.wrapS=BURLAP.wrapT=T3.RepeatWrapping; BURLAP.repeat.set(3,2);
const SACK_GEOS=[0,1,2].map(v=>{ const prof=[[0,0],[0.26,0],[0.34,0.03],[0.38,0.1],[0.39,0.2],[0.37,0.31],[0.31,0.42],[0.22,0.5],[0.13,0.55],[0.1,0.58],[0.14,0.62],[0.2,0.67],[0.17,0.7],[0.08,0.66],[0,0.64]].map(q=>new T3.Vector2(q[0],q[1]));
  const geo=new T3.LatheGeometry(prof,14), p=geo.attributes.position;
  for(let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), z=p.getZ(i), a=Math.atan2(z,x); if(y<0.005) continue;
    const k=1+0.07*Math.sin(a*3+v*2+y*9)+0.04*Math.sin(a*7-v+y*20)*(y>0.55?2:1), sag=y<0.35?1+0.06*Math.max(0,0.35-y):1;
    p.setX(i,x*k*sag); p.setZ(i,z*k*sag); p.setY(i,y-(y>0.2?0.03*Math.sin(a*2+v):0)); }
  geo.computeVertexNormals(); return geo; });
const prop={
  cauldron(x,z){ const g=new T3.Group(); const w=mat('#4a3424');
    for(let i=0;i<3;i++){ const a=i/3*TAU; const l=new T3.Mesh(new T3.CylinderGeometry(0.04,0.04,2.2,4),w); l.position.set(Math.sin(a)*0.5,1.0,Math.cos(a)*0.5); l.rotation.set(Math.cos(a)*0.25,0,-Math.sin(a)*0.25); g.add(l); }
    const pot=new T3.Mesh(new T3.SphereGeometry(0.42,10,6,0,TAU,Math.PI*0.35,Math.PI*0.65),new T3.MeshStandardMaterial({color:'#6a5a48',metalness:0.5,roughness:0.5,flatShading:true,side:T3.DoubleSide})); pot.position.y=1.15; g.add(pot);
    g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); scene.add(g); obstacles.push({x,z,r:0.7}); },
  anvil(x,z){ const g=new T3.Group(); const st=new T3.Mesh(new T3.CylinderGeometry(0.35,0.42,0.6,7),mat('#5a3e26')); st.position.y=0.3; g.add(st);
    const an=new T3.Mesh(new T3.BoxGeometry(0.32,0.22,0.7),new T3.MeshStandardMaterial({color:'#3a3a3e',metalness:0.7,roughness:0.4,flatShading:true})); an.position.y=0.72; g.add(an);
    const fg=new T3.Mesh(new T3.CylinderGeometry(0.7,0.8,0.5,8),mat('#7a6a5a')); fg.position.set(1.6,0.25,0.8); g.add(fg);
    g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}}); g.position.set(x,groundH(x,z),z); scene.add(g); obstacles.push({x,z,r:0.6},{x:x+1.6,z:z+0.8,r:0.9}); },
  rack(x,z){ const g=new T3.Group(); const w=mat('#5a3e26');
    [-1.2,1.2].forEach(dx=>{ const p=new T3.Mesh(new T3.CylinderGeometry(0.05,0.05,2.2,5),w); p.position.set(dx,1.1,0); g.add(p); });
    const bar=new T3.Mesh(new T3.CylinderGeometry(0.04,0.04,2.6,5).rotateZ(Math.PI/2),w); bar.position.y=2.1; g.add(bar);
    ['#b08a5a','#8a6a4a'].forEach((c,i)=>{ const h=new T3.Mesh(new T3.PlaneGeometry(0.9,1.2),new T3.MeshStandardMaterial({color:c,side:T3.DoubleSide,roughness:1})); h.position.set(i?0.55:-0.55,1.45,0); g.add(h); });
    g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); scene.add(g); obstacles.push({x,z,r:1.0}); },
  target(x,z){ const g=new T3.Group();
    const t=canvasTex(64,64,(c,w,h)=>{ c.fillStyle='#d8c08a'; c.fillRect(0,0,w,h); [[30,'#c9a86a'],[22,'#e8dcc0'],[14,'#b8443a'],[6,'#e8dcc0']].forEach(q=>{c.fillStyle=q[1]; c.beginPath(); c.arc(32,32,q[0],0,TAU); c.fill();}); });
    const face=new T3.MeshStandardMaterial({map:t,roughness:1});
    const d=new T3.Mesh(new T3.CylinderGeometry(0.75,0.75,0.3,16),[mat('#b89a62'),face,face]); d.rotation.x=Math.PI/2; d.position.y=1.3; g.add(d);
    const l=new T3.Mesh(new T3.CylinderGeometry(0.05,0.05,1.4,4),mat('#5a3e26')); l.position.set(0,0.6,-0.3); l.rotation.x=0.3; g.add(l);
    g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); g.rotation.y=Math.atan2(CAMP.x-x,CAMP.z-z); scene.add(g); obstacles.push({x,z,r:0.9}); },
  sack(x,z){ // a leather bag of grain tied at the neck, sometimes with a second one leaning on it
    const g=new T3.Group(), lea=new T3.MeshStandardMaterial({color:['#b89a6a','#a88a5a','#c4a878','#9a7a50'][(Math.random()*4)|0],map:BURLAP,roughness:1}), cord=mat('#3a2414');
    const n=Math.random()<0.5?2:1;
    for(let i=0;i<n;i++){ const b=new T3.Group(); const body=new T3.Mesh(SACK_GEOS[(Math.random()*3)|0],lea); body.scale.set(rand(1,1.12),rand(0.9,1.1),rand(0.92,1.05)); body.position.y=-0.02; b.add(body);
      const tie=new T3.Mesh(new T3.TorusGeometry(0.11,0.022,4,10).rotateX(Math.PI/2),cord); tie.position.y=0.555; b.add(tie);
      b.position.set(i*0.68,0,i*0.14); b.rotation.set(0,rand(0,TAU),0); g.add(b); }
    g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); g.rotation.y=rand(0,TAU); scene.add(g); }
};
const dogs=[];
function makeDogSK(color,follow,off){
  const g=new T3.Group(), mats=[]; const model=T3.SkeletonUtils.clone(ANIM.dog.scene); model.scale.setScalar(0.24); g.add(model);
  const c=new T3.Color(color); recolor(model,mats,{Main:c,Main_Light:c.clone().lerp(new T3.Color('#efe6d2'),0.65)});
  scene.add(g);
  const mixer=new T3.AnimationMixer(model), play=makePlayer(mixer,clipsOf(ANIM.dog)); play('Idle',0);
  const pos=new V(CAMP.x+rand(-6,6),0,CAMP.z+rand(-6,6));
  return {skel:true,g,mixer,play,follow,off,pos,phase:0,facing:rand(0,TAU),wander:{x:pos.x,z:pos.z},t:0,legs:[],tail:new T3.Object3D()};
}
const cats=[];
function makeCat(x,y,z,face,color){
  if(!ANIM.cat) return null;
  const g=new T3.Group(), inner=new T3.Group(); g.add(inner); inner.rotation.y=-Math.PI/2;
  const model=T3.SkeletonUtils.clone(ANIM.cat.scene); model.scale.setScalar(0.11); inner.add(model);
  const mats=[]; recolor(model,mats,{}); if(color) mats.forEach(m=>{ m.color.set(color); });
  g.position.set(x,y,z); g.rotation.y=face; scene.add(g);
  const mixer=new T3.AnimationMixer(model); const clip=ANIM.cat.animations[0]; if(clip){ const a=mixer.clipAction(clip); a.play(); a.time=rand(0,clip.duration); }
  const c={g,mixer,ts:rand(0.8,1.1)}; cats.push(c); return c;
}
function makeDog(color,follow,off){ if(ANIM.dog) return makeDogSK(color,follow,off); return makeDogProc(color,follow,off); }
function makeDogProc(color,follow,off){
  const g=new T3.Group(), m=mat(color);
  const b=new T3.Mesh(new T3.CapsuleGeometry(0.16,0.5,3,6).rotateX(Math.PI/2),m); b.position.y=0.5; g.add(b);
  const hd=new T3.Mesh(new T3.BoxGeometry(0.22,0.22,0.32),m); hd.position.set(0,0.68,0.42); g.add(hd);
  const ear=new T3.Mesh(new T3.ConeGeometry(0.05,0.12,4),m); ear.position.set(0.07,0.82,0.38); g.add(ear); const ear2=ear.clone(); ear2.position.x=-0.07; g.add(ear2);
  const tail=new T3.Mesh(new T3.CylinderGeometry(0.03,0.02,0.35,4),m); tail.position.set(0,0.65,-0.42); tail.rotation.x=-0.8; g.add(tail);
  const legs=[[0.1,0.25],[-0.1,0.25],[0.1,-0.25],[-0.1,-0.25]].map(q=>{ const l=new T3.Group(); l.position.set(q[0],0.42,q[1]); const lm=new T3.Mesh(new T3.CylinderGeometry(0.04,0.035,0.42,4).translate(0,-0.21,0),m); l.add(lm); g.add(l); return l; });
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); scene.add(g);
  const pos=new V(CAMP.x+rand(-6,6),0,CAMP.z+rand(-6,6));
  return {g,legs,tail,follow,off,pos,phase:0,facing:0,wander:{x:pos.x,z:pos.z},t:0};
}
function updateDogs(dt){
  for(const c of cats) c.mixer.update(dt*c.ts);
  for(const d of dogs){
    let tx,tz;
    if(d.chase>0){ d.chase-=dt; tx=P.pos.x+Math.cos(P.heading)*2.5; tz=P.pos.z-Math.sin(P.heading)*2.5; }
    else if(d.follow){ const f=d.follow; tx=f.pos.x-Math.sin(f.facing)*d.off; tz=f.pos.z-Math.cos(f.facing)*d.off; }
    else if(d.stay){ tx=d.stay.x; tz=d.stay.z; }
    else { d.t-=dt; if(d.t<=0){ d.t=rand(2,5); d.wander={x:CAMP.x+rand(-10,10),z:CAMP.z+rand(-10,10)}; } tx=d.wander.x; tz=d.wander.z; }
    const dx=tx-d.pos.x, dz=tz-d.pos.z, l=Math.hypot(dx,dz); let sp=0;
    if(l>0.4){ sp=Math.min(l*2,d.chase>0?11:d.follow?4.5:2.2); d.pos.x+=dx/l*sp*dt; d.pos.z+=dz/l*sp*dt; d.facing=turnTo(d.facing,Math.atan2(dx,dz),6*dt); }
    if(d.skel){ d.play(d.barkT>0?'Attack':sp<0.25?(d.lie?'Idle_2_HeadLow':(d.idleAnim||'Idle')):sp<2.4?'Walk':'Gallop'); if(d.barkT>0) d.barkT-=dt; d.mixer.update(dt*(sp<0.25?1:sp<2.4?clamp(sp/1.4,0.6,1.8):clamp(sp/4,0.7,1.5))); d.g.position.set(d.pos.x,groundH(d.pos.x,d.pos.z),d.pos.z); d.g.rotation.y=d.facing; continue; }
    d.phase+=dt*sp*4; const a=Math.min(1,sp/3)*0.8;
    d.legs[0].rotation.x=Math.sin(d.phase)*a; d.legs[1].rotation.x=Math.sin(d.phase+Math.PI)*a; d.legs[2].rotation.x=Math.sin(d.phase+Math.PI)*a; d.legs[3].rotation.x=Math.sin(d.phase)*a;
    d.tail.rotation.z=Math.sin(G.clock*12)*0.5;
    d.g.position.set(d.pos.x,groundH(d.pos.x,d.pos.z),d.pos.z); d.g.rotation.y=d.facing;
  }
}
const stuckArrows=[];
function yurt(x,z,felt,band,face){
  const g=new T3.Group(); const fm=mat(felt), bm=mat(band);
  const w=new T3.Mesh(new T3.CylinderGeometry(2.9,3.0,2.0,14),fm); w.position.y=1.0; g.add(w);
  const r=new T3.Mesh(new T3.ConeGeometry(3.25,1.7,14),fm); r.position.y=2.85; g.add(r);
  const b1=new T3.Mesh(new T3.CylinderGeometry(3.02,3.02,0.22,14),bm); b1.position.y=1.55; g.add(b1);
  const top=new T3.Mesh(new T3.CylinderGeometry(0.45,0.45,0.25,8),mat('#5a3e26')); top.position.y=3.65; g.add(top);
  const door=new T3.Mesh(new T3.BoxGeometry(1.1,1.6,0.1),mat('#3a2418')); door.position.set(0,0.8,2.95); g.add(door);
  const dc=new T3.Mesh(new T3.BoxGeometry(1.3,0.18,0.12),bm); dc.position.set(0,1.66,2.97); g.add(dc);
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  g.position.set(x,groundH(x,z),z); g.rotation.y=face; scene.add(g); obstacles.push({x,z,r:3.0}); return g;
}
function standard(x,z,tail){ const g=new T3.Group(); const p=new T3.Mesh(new T3.CylinderGeometry(0.07,0.1,4.6,6),mat('#5a3e26')); p.position.y=2.3; g.add(p);
  const gold=new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.75,roughness:0.3,emissive:new T3.Color('#3a2400')});
  const top=new T3.Mesh(new T3.ConeGeometry(0.2,0.5,4),gold); top.position.y=4.85; g.add(top);
  const bell=new T3.Mesh(new T3.SphereGeometry(0.12,6,4),gold); bell.position.set(0,4.45,0.18); g.add(bell);
  const t=new T3.Mesh(new T3.ConeGeometry(0.22,1.4,6),mat(tail)); t.position.set(0,3.8,0); t.rotation.x=Math.PI; g.add(t);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:0.3}); return g; }
const flock=[];
const SHEEP_SK=(function(){ if(!MODELS||!MODELS.sheep||!T3.SkeletonUtils) return null; const clips={}; (MODELS.sheep.animations||[]).forEach(c=>{ clips[c.name.split('|').pop()]=c; });
  const sc=MODELS.sheep.scene; sc.updateMatrixWorld(true); const b=new T3.Box3(), wp=new V(); sc.traverse(o=>{ if(o.isBone){ o.getWorldPosition(wp); b.expandByPoint(wp); } }); const sz=new V(); b.getSize(sz); const m=Math.max(sz.x,sz.y,sz.z); return {scene:sc,clips,k:m>1e-6?1.25/m:1}; })();
function sheep(x,z,col){
  if(SHEEP_SK){ const g=new T3.Group(), model=T3.SkeletonUtils.clone(SHEEP_SK.scene); model.scale.multiplyScalar(SHEEP_SK.k*rand(0.9,1.1)); g.add(model);
    const mats=[]; recolor(model,mats,{White:col||'#e8e0cc',Black:'#2a221c'});
    const mixer=new T3.AnimationMixer(model), play=makePlayer(mixer,SHEEP_SK.clips); play('Idle',0); mixer.update(rand(0,2));
    g.position.set(x,groundH(x,z),z); g.rotation.y=rand(0,TAU); scene.add(g);
    const o={g,mixer,play,legs:[],head:null,pos:new V(x,0,z),home:{x,z},facing:g.rotation.y,t:rand(0,4),tx:x,tz:z,phase:rand(0,6)}; flock.push(o); return o; }
  const g=new T3.Group(), wool=mat(col||'#e8e0cc'), dark=mat('#3a2e26');
  const b=new T3.Mesh(new T3.IcosahedronGeometry(0.42,1),wool); b.scale.set(0.85,0.75,1.2); b.position.y=0.62; g.add(b);
  const h=new T3.Mesh(new T3.BoxGeometry(0.2,0.24,0.32),dark); h.position.set(0,0.78,0.52); g.add(h);
  const legs=[]; [[-0.16,0.25],[0.16,0.25],[-0.16,-0.25],[0.16,-0.25]].forEach(q=>{ const l=new T3.Group(); l.position.set(q[0],0.4,q[1]); const m=new T3.Mesh(new T3.CylinderGeometry(0.04,0.035,0.4,4).translate(0,-0.2,0),dark); l.add(m); g.add(l); legs.push(l); });
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); g.rotation.y=rand(0,TAU); scene.add(g);
  const o={g,legs,head:h,pos:new V(x,0,z),home:{x,z},facing:g.rotation.y,t:rand(0,4),tx:x,tz:z,phase:rand(0,6)}; flock.push(o); return o; }
function updateFlock(dt){
  for(const sh of flock){ if(Math.hypot(sh.pos.x-camera.position.x,sh.pos.z-camera.position.z)>170) continue;
    sh.t-=dt; if(sh.t<=0){ sh.t=rand(3,8); const c=sh.home; sh.tx=c.x+rand(-6,6); sh.tz=c.z+rand(-6,6); }
    let fx=sh.tx-sh.pos.x, fz=sh.tz-sh.pos.z, sp=0;
    const px=sh.pos.x-P.pos.x, pz=sh.pos.z-P.pos.z, pd=Math.hypot(px,pz);
    if(pd<5&&G.state==='play'){ fx=px; fz=pz; sp=3.2; sh.tx=sh.pos.x+px/pd*4; sh.tz=sh.pos.z+pz/pd*4; }
    const l=Math.hypot(fx,fz); if(l>0.4&&!sp) sp=0.7;
    if(sp>0&&l>0.01){ sh.pos.x+=fx/l*sp*dt; sh.pos.z+=fz/l*sp*dt; sh.facing=turnTo(sh.facing,Math.atan2(fx,fz),4*dt); }
    if(sh.mixer){ sh.play(sp>2?'Jump':'Idle'); sh.mixer.update(dt*(sp>2?1.3:1)); }
    else { sh.phase+=dt*sp*5; const a=Math.min(1,sp/2)*0.6; sh.legs.forEach((lg,k)=>lg.rotation.x=Math.sin(sh.phase+(k===0||k===3?0:Math.PI))*a);
    sh.head.position.y=sp<0.1?0.55+Math.sin(G.clock*0.7+sh.phase)*0.05:0.78; }
    sh.g.position.set(sh.pos.x,groundH(sh.pos.x,sh.pos.z),sh.pos.z); sh.g.rotation.y=sh.facing; }
}
const CAMP_WAGONS=[];

/* big wagon-yurts: you walk up a plank ramp onto the platform and step inside through the door */
const YURTS=[], Y_HALF=6.8, Y_TOP=1.6, Y_WALL=5.9, Y_RAMP=5.8, Y_GAP=0.2, Y_WH=3.4;
function yLocal(Y,x,z){ const dx=x-Y.x, dz=z-Y.z, c=Math.cos(Y.f), s=Math.sin(Y.f); return {lx:dx*c-dz*s, lz:dx*s+dz*c}; }
function yWorld(Y,lx,lz){ const c=Math.cos(Y.f), s=Math.sin(Y.f); return {x:Y.x+lx*c+lz*s, z:Y.z-lx*s+lz*c}; }
function floorAt(x,z){ let h=groundH(x,z);
  for(const Y of YURTS){ if(Math.abs(x-Y.x)>15||Math.abs(z-Y.z)>15) continue; const l=yLocal(Y,x,z);
    if(Math.abs(l.lx)<Y_HALF&&Math.abs(l.lz)<Y_HALF) h=Math.max(h,Y.top);
    else if(Math.abs(l.lx)<1.35&&l.lz>=Y_HALF&&l.lz<Y_HALF+Y_RAMP) h=Math.max(h,Y.base+Y_TOP*(1-(l.lz-Y_HALF)/Y_RAMP)); }
  return h; }
function yurtCollide(pos,y){
  for(const Y of YURTS){ if(Math.abs(pos.x-Y.x)>15||Math.abs(pos.z-Y.z)>15) continue; const l=yLocal(Y,pos.x,pos.z); let ch=false;
    if(y<Y.top-0.45){ const E=Y_HALF+0.4; if(Math.abs(l.lx)<E&&Math.abs(l.lz)<E&&!(Math.abs(l.lx)<1.3&&l.lz>Y_HALF-0.3)){ const ex=E-Math.abs(l.lx), ez=E-Math.abs(l.lz); if(ex<ez) l.lx=Math.sign(l.lx||1)*E; else l.lz=Math.sign(l.lz||1)*E; ch=true; } }
    else { const d=Math.hypot(l.lx,l.lz), ang=Math.atan2(l.lx,l.lz);
      if(Math.abs(d-Y_WALL)<0.45&&Math.abs(ang)>Y_GAP-0.05){ const nd=d<Y_WALL?Y_WALL-0.45:Y_WALL+0.45; l.lx*=nd/Math.max(d,1e-4); l.lz*=nd/Math.max(d,1e-4); ch=true; }
      if(d>=Y_WALL-0.2){ const E=Y_HALF-0.45; if(!(Math.abs(l.lx)<1.25&&l.lz>0)){ if(Math.abs(l.lx)>E){ l.lx=Math.sign(l.lx)*E; ch=true; } if(Math.abs(l.lz)>E){ l.lz=Math.sign(l.lz)*E; ch=true; } } }
      if(Y.parts) for(const q of Y.parts){ const sx=q[2]-q[0], sz=q[3]-q[1], L2=sx*sx+sz*sz, u=clamp(((l.lx-q[0])*sx+(l.lz-q[1])*sz)/L2,0,1), px=q[0]+sx*u, pz=q[1]+sz*u, ex=l.lx-px, ez=l.lz-pz, ed=Math.hypot(ex,ez); if(ed<0.35){ const k=(0.35-ed)/Math.max(ed,1e-4); l.lx+=ex*k; l.lz+=ez*k; ch=true; } }
      if(Y.hearth){ const hz=l.lz-0.4, hd=Math.hypot(l.lx,hz); if(hd<1.0){ l.lx*=1.0/Math.max(hd,1e-4); l.lz=0.4+hz*1.0/Math.max(hd,1e-4); ch=true; } } }
    if(ch){ const w=yWorld(Y,l.lx,l.lz); pos.x=w.x; pos.z=w.z; } } }
function insideYurt(pos,y){ for(const Y of YURTS){ const l=yLocal(Y,pos.x,pos.z); if(Math.hypot(l.lx,l.lz)<Y_WALL&&y>Y.top-0.4) return Y; } return null; }
function furnish(g,kind){
  const T=Y_TOP, R0=Y_WALL, add=(m,x,y,z,ry)=>{ m.position.set(x,T+y,z); if(ry) m.rotation.y=ry; m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}}); g.add(m); return m; };
  const wood=mat('#6a4426'), gold=new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.75,roughness:0.3});
  // cushions and rolled felts along the wall
  for(let i=0;i<7;i++){ const a=Math.PI*0.62+i*0.27; const cu=new T3.Mesh(new T3.SphereGeometry(0.45,10,6),mat(['#b8443a','#d9a441','#30508f','#5e6e3a','#8a5a2c','#7a1e16','#e8dcc0'][i])); cu.scale.set(1.3,0.42,0.95); add(cu,Math.sin(a)*(R0-1.0),0.18,Math.cos(a)*(R0-1.0),a); }
  for(let i=0;i<3;i++){ const a=Math.PI*0.35+i*0.2; const rl=new T3.Mesh(new T3.CylinderGeometry(0.3,0.3,1.6,10).rotateZ(Math.PI/2),mat(['#c9b896','#8e2f22','#5a3a24'][i])); add(rl,Math.sin(a)*(R0-0.7),0.3+i*0.02,Math.cos(a)*(R0-0.7),a+Math.PI/2); }
  // chests, a low table with bowls, an amphora from the Greek towns, a saddle on its stand
  const ch=new T3.Group(); const cb=new T3.Mesh(new T3.BoxGeometry(1.4,0.7,0.75),wood); cb.position.y=0.35; ch.add(cb); const cl=new T3.Mesh(new T3.BoxGeometry(1.46,0.12,0.8),mat('#4a2e1a')); cl.position.y=0.74; ch.add(cl);
  for(const xx of [-0.5,0.5]){ const b=new T3.Mesh(new T3.BoxGeometry(0.08,0.72,0.8),gold); b.position.set(xx,0.36,0); ch.add(b); } add(ch,R0*0.62,0,-R0*0.55,-0.8);
  const tb=new T3.Group(); const top=new T3.Mesh(new T3.CylinderGeometry(0.75,0.75,0.08,16),wood); top.position.y=0.42; tb.add(top); for(let i=0;i<3;i++){ const a=i/3*TAU; const l=new T3.Mesh(new T3.CylinderGeometry(0.05,0.05,0.4,5),wood); l.position.set(Math.sin(a)*0.5,0.2,Math.cos(a)*0.5); tb.add(l); }
  for(let i=0;i<3;i++){ const bw=new T3.Mesh(new T3.SphereGeometry(0.16,10,6,0,TAU,Math.PI/2,Math.PI/2),new T3.MeshStandardMaterial({color:i?'#9a6a3a':'#d9a441',metalness:i?0.4:0.75,roughness:0.4,side:T3.DoubleSide})); bw.position.set(-0.3+i*0.3,0.62,0.1*i); tb.add(bw); }
  add(tb,2.0,0,-1.9);
  const amph=new T3.Mesh(new T3.LatheGeometry([[0,0],[0.08,0.02],[0.14,0.15],[0.3,0.5],[0.32,0.75],[0.22,1.0],[0.09,1.15],[0.08,1.35],[0.12,1.4],[0,1.4]].map(q=>new T3.Vector2(q[0],q[1])),12),mat('#b8643a')); add(amph,-R0*0.7,0,-R0*0.35);
  const amph2=amph.clone(); amph2.rotation.z=0.25; add(amph2,-R0*0.62,0,-R0*0.5);
  const sd=new T3.Group(); const st=new T3.Mesh(new T3.BoxGeometry(0.15,0.8,0.9),wood); st.position.y=0.4; sd.add(st); const sa=new T3.Mesh(new T3.CylinderGeometry(0.45,0.45,0.9,10,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateY(Math.PI/2),mat('#7a3a24')); sa.position.y=0.8; sd.add(sa);
  const ph=new T3.Mesh(new T3.CylinderGeometry(0.14,0.14,0.03,12).rotateZ(Math.PI/2),gold); ph.position.set(0.45,0.75,0); sd.add(ph); add(sd,R0*0.72,0,R0*0.15,0.4);
  // weapons and harness hang on the lattice wall
  const wb=weaponBow('#9a6434'); wb.scale.setScalar(1.4); const wa=-2.0; wb.position.set(Math.sin(wa)*(R0-0.22),T+2.1,Math.cos(wa)*(R0-0.22)); wb.rotation.set(0,wa+Math.PI/2,0); g.add(wb);
  const gor=new T3.Mesh(new T3.BoxGeometry(0.34,0.85,0.1),mat('#7a2a1c')); const ga=-2.55; gor.position.set(Math.sin(ga)*(R0-0.12),T+1.7,Math.cos(ga)*(R0-0.12)); gor.rotation.y=ga; g.add(gor);
  const shd=new T3.Mesh(new T3.CylinderGeometry(0.55,0.55,0.08,14).rotateX(Math.PI/2),mat('#8a6a3a')); const sa2=2.4; shd.position.set(Math.sin(sa2)*(R0-0.15),T+1.9,Math.cos(sa2)*(R0-0.15)); shd.rotation.y=sa2; g.add(shd);
  const boss=new T3.Mesh(new T3.SphereGeometry(0.12,8,6),gold); boss.position.copy(shd.position).multiplyScalar(0.985); boss.position.y=T+1.9; g.add(boss);
  for(let i=0;i<2;i++){ const sp=weaponSpear(2.8,'#b9bec2'); const a=2.7+i*0.12; sp.position.set(Math.sin(a)*(R0-0.25),T+0.1,Math.cos(a)*(R0-0.25)); sp.rotation.z=0.12; g.add(sp); }
  if(kind==='seer'){ for(let i=0;i<6;i++){ const a=-1+i*0.35; const hb=new T3.Mesh(new T3.ConeGeometry(0.14,0.5,5),mat(['#7a8a4a','#a89a5a','#6a5a3a'][i%3])); hb.rotation.x=Math.PI; hb.position.set(Math.sin(a+Math.PI)*(R0-0.5),T+Y_WH-0.4,Math.cos(a+Math.PI)*(R0-0.5)); g.add(hb); }
    const sk=new T3.Mesh(new T3.IcosahedronGeometry(0.22,0),mat('#e2d8c0')); sk.scale.set(1,0.8,1.3); add(sk,1.4,0.2,-2.6); }
  if(kind==='elder'){ const thr=new T3.Mesh(new T3.BoxGeometry(2.2,0.3,1.4),mat('#5a2a1c')); add(thr,0,0.15,-4.1); const pelt=new T3.Mesh(new T3.PlaneGeometry(2.0,1.3).rotateX(-Math.PI/2),mat('#c9a06a')); add(pelt,0,0.025,-2.8); }
}
/* ---- historical wagon-houses (kibitkas): felt over a lattice frame, conical roof with a smoke hole, solid plank wheels ---- */
const TEXC={};
function feltTex(){ if(TEXC.felt) return TEXC.felt; const t=canvasTex(256,256,(x,w,h)=>{ x.fillStyle='#ffffff'; x.fillRect(0,0,w,h);
    for(let i=0;i<900;i++){ const v=200+Math.random()*55|0; x.fillStyle='rgba('+v+','+(v-4)+','+(v-12)+',0.35)'; x.beginPath(); x.arc(Math.random()*w,Math.random()*h,1+Math.random()*5,0,TAU); x.fill(); }
    for(let i=0;i<14;i++){ x.fillStyle='rgba(150,130,100,0.12)'; x.beginPath(); x.ellipse(Math.random()*w,Math.random()*h,10+Math.random()*30,5+Math.random()*12,Math.random()*3,0,TAU); x.fill(); }
    x.strokeStyle='rgba(90,70,50,0.55)'; x.lineWidth=2; for(const yy of [84,170]){ x.beginPath(); x.moveTo(0,yy+Math.random()*4); x.lineTo(w,yy+Math.random()*4); x.stroke(); }
    for(const xx of [60,190]){ x.beginPath(); x.moveTo(xx,0); x.lineTo(xx+6,h); x.stroke(); }
    x.strokeStyle='rgba(70,50,35,0.6)'; x.lineWidth=1; for(const yy of [84,170]) for(let k=0;k<w;k+=8){ x.beginPath(); x.moveTo(k,yy-3); x.lineTo(k+4,yy+3); x.stroke(); } });
  t.wrapS=t.wrapT=T3.RepeatWrapping; TEXC.felt=t; return t; }
function wheelTex(){ if(TEXC.wheel) return TEXC.wheel; TEXC.wheel=canvasTex(256,256,(x,w,h)=>{ const c=w/2;
    x.fillStyle='#5a3c22'; x.fillRect(0,0,w,h);
    const pl=['#6e4a2a','#634226','#76502e']; for(let i=0;i<3;i++){ x.fillStyle=pl[i]; x.fillRect(i*w/3,0,w/3,h); }
    x.strokeStyle='rgba(30,18,10,0.8)'; x.lineWidth=4; for(const xx of [w/3,2*w/3]){ x.beginPath(); x.moveTo(xx,0); x.lineTo(xx,h); x.stroke(); }
    x.strokeStyle='rgba(40,25,14,0.35)'; x.lineWidth=1; for(let i=0;i<40;i++){ const xx=Math.random()*w; x.beginPath(); x.moveTo(xx,0); x.bezierCurveTo(xx+6,h*0.3,xx-6,h*0.6,xx+3,h); x.stroke(); }
    x.fillStyle='#3e2a18'; for(const yy of [c-62,c+50]) x.fillRect(18,yy,w-36,14);
    x.fillStyle='#2a1c10'; for(const yy of [c-55,c+57]) for(let k=30;k<w-20;k+=36){ x.beginPath(); x.arc(k,yy,3,0,TAU); x.fill(); }
    x.strokeStyle='#2e1e12'; x.lineWidth=14; x.beginPath(); x.arc(c,c,c-8,0,TAU); x.stroke();
    x.fillStyle='#3a2616'; x.beginPath(); x.arc(c,c,30,0,TAU); x.fill(); x.fillStyle='#1e140c'; x.beginPath(); x.arc(c,c,12,0,TAU); x.fill(); }); return TEXC.wheel; }
function deckTex(){ if(TEXC.deck) return TEXC.deck; const t=canvasTex(256,256,(x,w,h)=>{ for(let i=0;i<8;i++){ const v=[ '#6a4a2c','#634428','#70502f','#5e4126'][i%4]; x.fillStyle=v; x.fillRect(0,i*32,w,32); x.fillStyle='rgba(20,12,6,0.7)'; x.fillRect(0,i*32,w,2); }
    x.strokeStyle='rgba(30,18,8,0.3)'; for(let i=0;i<50;i++){ const yy=Math.random()*h; x.beginPath(); x.moveTo(0,yy); x.lineTo(w,yy+Math.random()*4-2); x.stroke(); } });
  t.wrapS=t.wrapT=T3.RepeatWrapping; TEXC.deck=t; return t; }
function latticeTex(col){ const t=canvasTex(64,64,(c,w,h)=>{ c.clearRect(0,0,w,h); c.strokeStyle=col||'#8a6a40'; c.lineWidth=5; for(let i=-64;i<128;i+=16){ c.beginPath(); c.moveTo(i,0); c.lineTo(i+64,64); c.stroke(); c.beginPath(); c.moveTo(i+64,0); c.lineTo(i,64); c.stroke(); } });
  t.wrapS=t.wrapT=T3.RepeatWrapping; return t; }
function solidWheel(r,w){ const side=mat('#3e2a18'), face=new T3.MeshStandardMaterial({map:wheelTex(),roughness:0.95}); const m=new T3.Mesh(new T3.CylinderGeometry(r,r,w,20).rotateZ(Math.PI/2),[side,face,face]); return m; }
// a pole from a to b
function poleAB(a,b,r,m){ const d=new V().subVectors(b,a), L=d.length(); const p=new T3.Mesh(new T3.CylinderGeometry(r,r,L,5),m); p.position.copy(a).addScaledVector(d,0.5); p.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize()); return p; }
function bigYurt(x,z,face,felt,bandBg,opts){
  opts=opts||{}; const base=groundH(x,z), Y={x,z,f:face,base,top:base+Y_TOP,hearth:!!opts.hearth,kind:opts.kind||'family',parts:[]}; YURTS.push(Y);
  const chief=opts.kind==='elder';
  const g=new T3.Group(), wood=mat('#5e4026'), dark=mat('#3a281a'), rope=mat('#4a3a28');
  const ft=feltTex().clone(); ft.needsUpdate=true; ft.repeat.set(5,1.2);
  const fm=new T3.MeshStandardMaterial({color:felt,map:ft,roughness:0.78,side:T3.DoubleSide});
  // platform: plank deck on a frame of beams, axles, solid wheels (six under the chief's house, four under the others)
  const dt=deckTex().clone(); dt.needsUpdate=true; dt.repeat.set(3,3);
  const pl=new T3.Mesh(new T3.BoxGeometry(Y_HALF*2,0.3,Y_HALF*2),[wood,wood,new T3.MeshStandardMaterial({map:dt,roughness:0.95}),wood,wood,wood]); pl.position.y=Y_TOP-0.15; g.add(pl);
  for(const s of [-1,1]){ const bm=new T3.Mesh(new T3.BoxGeometry(0.34,0.34,Y_HALF*2+0.6),dark); bm.position.set(s*(Y_HALF-0.6),Y_TOP-0.45,0); g.add(bm); }
  const wz=chief?[-4.6,0,4.6]:[-4.2,4.2], WR=1.2;
  for(const zz of wz){ const ax=new T3.Mesh(new T3.CylinderGeometry(0.16,0.16,Y_HALF*2+1.2,8).rotateZ(Math.PI/2),dark); ax.position.set(0,WR,zz); g.add(ax);
    for(const xx of [-Y_HALF-0.3,Y_HALF+0.3]){ const w=solidWheel(WR,0.34); w.position.set(xx,WR,zz); g.add(w); const hb=new T3.Mesh(new T3.CylinderGeometry(0.24,0.28,0.6,10).rotateZ(Math.PI/2),wood); hb.position.set(xx*1.03,WR,zz); g.add(hb);
      const pin=new T3.Mesh(new T3.BoxGeometry(0.08,0.4,0.08),dark); pin.position.set(xx*1.075,WR,zz); g.add(pin); } }
  // draught pole at the back with the yoke for the oxen lying on the ground (two pairs for a family house, three for the chief)
  { const a=new V(0,Y_TOP-0.5,-Y_HALF+0.2), b=new V(0,0.25,-Y_HALF-6.5); g.add(poleAB(a,b,0.11,wood)); const n=chief?3:2;
    for(let i=0;i<n;i++){ const zz=-Y_HALF-2.2-i*1.9, yy=lerp(a.y,b.y,(2.0+i*1.9)/6.7); const yk=new T3.Mesh(new T3.BoxGeometry(2.4,0.14,0.16),wood); yk.position.set(0,Math.max(0.14,yy-0.05),zz); yk.rotation.z=0.05; g.add(yk);
      for(const s of [-0.75,0.75]){ const bow=new T3.Mesh(new T3.TorusGeometry(0.28,0.04,4,10,Math.PI),dark); bow.position.set(s,Math.max(0.14,yy-0.05),zz); bow.rotation.set(0,0,Math.PI); g.add(bow); } } }
  // railing round the deck: posts, a top rail and low lattice panels, open at the stairs
  { const lt=latticeTex('#5e4026'); const panel=(cx,cz,len,ry)=>{ const tex=lt.clone(); tex.needsUpdate=true; tex.repeat.set(len/0.9,1); const p=new T3.Mesh(new T3.PlaneGeometry(len,0.62),new T3.MeshStandardMaterial({map:tex,transparent:true,alphaTest:0.4,side:T3.DoubleSide,roughness:1}));
      p.position.set(cx,Y_TOP+0.36,cz); p.rotation.y=ry; g.add(p); const rl=new T3.Mesh(new T3.BoxGeometry(len,0.09,0.12),wood); rl.position.set(cx,Y_TOP+0.72,cz); rl.rotation.y=ry; g.add(rl); };
    const E=Y_HALF-0.12; panel(0,-E,E*2,0); panel(-E,0,E*2,Math.PI/2); panel(E,0,E*2,Math.PI/2); panel(-(E+1.4)/2,E,E-1.4,0); panel((E+1.4)/2,E,E-1.4,0);
    for(let i=0;i<=12;i++){ const t=-E+i*(E*2/12); for(const q of [[t,-E],[-E,t],[E,t]].concat(Math.abs(t)>1.3?[[t,E]]:[])){ const po=new T3.Mesh(new T3.BoxGeometry(0.14,0.85,0.14),dark); po.position.set(q[0],Y_TOP+0.42,q[1]); g.add(po); } } }
  // lattice walls (outside: felt, ropes; inside: the lattice shows)
  const wall=new T3.Mesh(new T3.CylinderGeometry(Y_WALL,Y_WALL+0.08,Y_WH,40,1,true,Y_GAP,TAU-2*Y_GAP),fm); wall.position.y=Y_TOP+Y_WH/2; g.add(wall);
  const latT=latticeTex('#8a6a40'); latT.repeat.set(22,2);
  const lat=new T3.Mesh(new T3.CylinderGeometry(Y_WALL-0.08,Y_WALL-0.08,Y_WH-0.1,40,1,true,Y_GAP+0.05,TAU-2*Y_GAP-0.1),new T3.MeshStandardMaterial({map:latT,transparent:true,alphaTest:0.4,side:T3.BackSide,roughness:1})); lat.position.y=Y_TOP+Y_WH/2; g.add(lat);
  for(const hh of [0.35,0.5,0.93]){ const rp=new T3.Mesh(new T3.TorusGeometry(Y_WALL+0.07,0.04,4,48,TAU-2*Y_GAP),rope); rp.rotation.set(Math.PI/2,0,Math.PI/2+Y_GAP); rp.position.y=Y_TOP+Y_WH*hh; g.add(rp); }
  const t=animalFeltTex(bandBg,'#d9a441','#b8443a'); t.wrapS=T3.RepeatWrapping; t.repeat.set(8,1);
  const band=new T3.Mesh(new T3.CylinderGeometry(Y_WALL+0.06,Y_WALL+0.06,0.75,40,1,true,Y_GAP,TAU-2*Y_GAP),new T3.MeshStandardMaterial({map:t,roughness:0.85,side:T3.DoubleSide})); band.position.y=Y_TOP+Y_WH-0.42; g.add(band);
  // conical roof of felt over roof poles, a wooden crown ring as the smoke hole, a felt flap half over it
  const y0=Y_TOP+Y_WH, RH=chief?3.3:2.9, CR=0.85;
  const prof=[[Y_WALL+0.35,-0.25],[Y_WALL*0.82,0.75],[Y_WALL*0.58,1.55],[Y_WALL*0.34,2.25],[CR+0.08,RH-0.04],[CR,RH]].map(q=>new T3.Vector2(q[0],q[1]));
  const rt=feltTex().clone(); rt.needsUpdate=true; rt.repeat.set(6,1);
  const roof=new T3.Mesh(new T3.LatheGeometry(prof,40),new T3.MeshStandardMaterial({color:new T3.Color(felt).multiplyScalar(0.93),map:rt,roughness:0.75,side:T3.DoubleSide})); roof.position.y=y0; g.add(roof);
  const crown=new T3.Mesh(new T3.TorusGeometry(CR,0.11,6,20).rotateX(Math.PI/2),wood); crown.position.y=y0+RH; g.add(crown);
  for(const r of [0,Math.PI/2]){ const cb=new T3.Mesh(new T3.CylinderGeometry(0.05,0.05,CR*2,5).rotateZ(Math.PI/2),wood); cb.rotation.y=r; cb.position.y=y0+RH+0.12; g.add(cb); }
  const flap=new T3.Mesh(new T3.PlaneGeometry(CR*2.2,CR*1.6),fm); flap.rotation.x=-Math.PI/2+0.5; flap.position.set(0,y0+RH+0.25,-CR*0.55); g.add(flap);
  { const pm=[mat('#a0442a'),mat('#8a5a32')]; for(let i=0;i<28;i++){ const a=i/28*TAU; const pa=new V(Math.sin(a)*(Y_WALL-0.12),y0-0.05,Math.cos(a)*(Y_WALL-0.12)), pb=new V(Math.sin(a)*(CR-0.05),y0+RH-0.05,Math.cos(a)*(CR-0.05)); g.add(poleAB(pa,pb,0.045,pm[i%2])); } }
  for(let i=0;i<8;i++){ const a=i/8*TAU+0.2, sa=Math.sin(a), ca=Math.cos(a); for(let k=0;k<prof.length-1;k++){ const A=prof[k], B=prof[k+1]; g.add(poleAB(new V(sa*(A.x+0.05),y0+A.y+0.04,ca*(A.x+0.05)),new V(sa*(B.x+0.05),y0+B.y+0.04,ca*(B.x+0.05)),0.03,rope)); } }
  // door: painted frame and lintel, the felt door flap rolled up
  const dz=Math.cos(Y_GAP)*Y_WALL, dx=Math.sin(Y_GAP)*Y_WALL, red=mat('#a0442a');
  [-dx,dx].forEach(xx=>{ const p=new T3.Mesh(new T3.BoxGeometry(0.24,Y_WH,0.24),red); p.position.set(xx,Y_TOP+Y_WH/2,dz); g.add(p); });
  const lint=new T3.Mesh(new T3.BoxGeometry(dx*2+0.5,0.3,0.26),red); lint.position.set(0,Y_TOP+Y_WH-0.1,dz); g.add(lint);
  const orn=new T3.Mesh(new T3.PlaneGeometry(dx*2+0.4,0.26),new T3.MeshStandardMaterial({map:t,roughness:0.9})); orn.position.set(0,Y_TOP+Y_WH-0.1,dz+0.135); g.add(orn);
  const roll=new T3.Mesh(new T3.CylinderGeometry(0.24,0.24,dx*2,10).rotateZ(Math.PI/2),fm); roll.position.set(0,Y_TOP+Y_WH-0.42,dz+0.2); g.add(roll);
  for(const s of [-1,1]){ const tie=new T3.Mesh(new T3.BoxGeometry(0.04,0.5,0.04),rope); tie.position.set(s*dx*0.7,Y_TOP+Y_WH-0.4,dz+0.42); g.add(tie); }
  // stairs down to the ground
  const rl=Math.hypot(Y_RAMP,Y_TOP), ra=Math.atan2(Y_TOP,Y_RAMP);
  for(const s of [-1.3,1.3]){ const st=new T3.Mesh(new T3.BoxGeometry(0.14,0.32,rl),dark); st.position.set(s,Y_TOP/2-0.05,Y_HALF+Y_RAMP/2); st.rotation.x=ra; g.add(st);
    const hr=new T3.Mesh(new T3.BoxGeometry(0.08,0.08,rl),wood); hr.position.set(s,Y_TOP/2+0.85,Y_HALF+Y_RAMP/2); hr.rotation.x=ra; g.add(hr);
    for(let k=0;k<=3;k++){ const zz=Y_HALF+Y_RAMP*k/3, yy=Y_TOP*(1-k/3); const po=new T3.Mesh(new T3.BoxGeometry(0.08,0.9,0.08),wood); po.position.set(s,yy+0.42,zz); g.add(po); } }
  for(let i=0;i<9;i++){ const k=(i+0.5)/9; const tr=new T3.Mesh(new T3.BoxGeometry(2.5,0.09,Y_RAMP/9+0.06),new T3.MeshStandardMaterial({map:dt,roughness:0.95})); tr.position.set(0,Y_TOP*(1-k)+0.02,Y_HALF+Y_RAMP*k); g.add(tr); }
  // inside: carpets, hides, cushions; felt curtains split the house into two rooms (three for the chief)
  const cTex=canvasTex(128,128,(c,w,h)=>{ c.fillStyle='#7a1e16'; c.fillRect(0,0,w,h); c.strokeStyle='#d9a441'; c.lineWidth=6; c.strokeRect(10,10,w-20,h-20); c.lineWidth=3; c.strokeStyle='#e8dcc0';
    for(let i=0;i<4;i++){ c.beginPath(); c.arc(w/2,h/2,12+i*12,0,TAU); c.stroke(); } c.fillStyle='#2a1d14'; for(let i=0;i<8;i++){ const a=i/8*TAU; c.fillRect(w/2+Math.cos(a)*46-4,h/2+Math.sin(a)*46-4,8,8); } });
  const carpet=new T3.Mesh(new T3.CircleGeometry(Y_WALL-0.2,32).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({map:cTex,roughness:1})); carpet.position.y=Y_TOP+0.01; g.add(carpet);
  const curtain=(x1,z1,x2,z2)=>{ const L=Math.hypot(x2-x1,z2-z1), H=2.7; const ct=feltTex().clone(); ct.needsUpdate=true; ct.repeat.set(L/2,1);
    const c=new T3.Mesh(new T3.PlaneGeometry(L,H),new T3.MeshStandardMaterial({color:bandBg==='#2a1c16'?'#8a3a24':'#9a4a2a',map:ct,roughness:0.9,side:T3.DoubleSide})); c.position.set((x1+x2)/2,Y_TOP+H/2+0.02,(z1+z2)/2); c.rotation.y=Math.atan2(-(z2-z1),x2-x1); g.add(c);
    const bar=poleAB(new V(x1,Y_TOP+H+0.12,z1),new V(x2,Y_TOP+H+0.12,z2),0.05,wood); g.add(bar);
    const trim=new T3.Mesh(new T3.PlaneGeometry(L,0.22),new T3.MeshStandardMaterial({map:t,roughness:0.9,side:T3.DoubleSide})); trim.position.set(c.position.x,Y_TOP+H-0.15,c.position.z); trim.rotation.y=c.rotation.y; g.add(trim);
    Y.parts.push([x1,z1,x2,z2]); };
  const bz=-3.2, wx=Math.sqrt(Y_WALL*Y_WALL-bz*bz)-0.15; curtain(-wx,bz,-1.15,bz); curtain(1.15,bz,wx,bz);
  if(chief){ curtain(-3.4,bz,-3.4,-1.7); curtain(-3.4,-0.3,-3.4,0.9); }
  // hides and leather bags hung on the lattice, chests
  for(let i=0;i<3;i++){ const hide=new T3.Mesh(new T3.CircleGeometry(0.75,7).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:['#a8865a','#7a5a3a','#c9b08a'][i],roughness:1})); hide.scale.set(1.4,1,1); hide.position.set(-1.6+i*1.6,Y_TOP+0.025,1.9+(i%2)*0.5); hide.rotation.y=rand(-0.5,0.5); g.add(hide); }
  for(let i=0;i<7;i++){ const a=-1.9+i*0.55+(i>3?0.9:0); const bag=new T3.Mesh(new T3.SphereGeometry(0.3,8,6),mat(['#7a4a2a','#5a3a22','#8a5a32'][i%3])); bag.scale.set(1,1.35,0.7); bag.position.set(Math.sin(a+Math.PI)*(Y_WALL-0.32),Y_TOP+1.6+(i%2)*0.35,Math.cos(a+Math.PI)*(Y_WALL-0.32)); bag.rotation.y=a; g.add(bag);
    const strap=new T3.Mesh(new T3.BoxGeometry(0.04,0.4,0.04),rope); strap.position.copy(bag.position); strap.position.y+=0.5; g.add(strap); }
  furnish(g,opts.kind||'family');
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}}); carpet.castShadow=false;
  g.position.set(x,base,z); g.rotation.y=face; scene.add(g);
  obstacles.push({x,z,r:Y_HALF*1.25,np:true});
  if(opts.hearth){ const w=yWorld(Y,0,0.4); const f=addFire(w.x,w.z,0.24,{pit:true,smoke:false,lift:Y_TOP}); f.y=Y.top;
    const L=mkPointLight(0xff9a4a,1.6,14,2); L.position.set(w.x,Y.top+1.3,w.z); scene.add(L); }
  Y.crownY=y0+RH; Y.g=g; return Y;
}
/* animal-style appliqué on felt: golden deer with curled legs and griffins, Scythian style */
function animalFeltTex(bg,fg,fg2){ return canvasTex(1024,128,(x,w,h)=>{
  // a felt frieze in the Scythian animal style (after the Pazyryk felts and the Kelermes and Kostromskaya golds):
  // a stag with folded legs and a long spray of antler curls, a panther curled into a ring, a griffin, a horse head; a running-wave border
  x.fillStyle=bg; x.fillRect(0,0,w,h);
  const wave=(y0,dir)=>{ x.strokeStyle=fg2; x.lineWidth=3; x.beginPath(); for(let px=0;px<=w;px+=2){ const t=px/22*Math.PI; const py=y0+Math.sin(t)*4*dir; if(px===0) x.moveTo(px,py); else x.lineTo(px,py); } x.stroke();
    x.fillStyle=fg2; for(let px=11;px<w;px+=44){ x.beginPath(); x.arc(px,y0+dir*1,2.4,0,TAU); x.fill(); } };
  x.fillStyle=fg2; x.fillRect(0,4,w,3); x.fillRect(0,h-7,w,3); wave(14,1); wave(h-15,-1);
  const stag=(ox)=>{ x.save(); x.translate(ox,70); x.fillStyle=fg; x.strokeStyle=fg; x.lineCap='round';
    x.beginPath(); x.moveTo(-58,4); x.bezierCurveTo(-50,-16,10,-18,30,-8); x.bezierCurveTo(40,-4,44,8,36,14); x.bezierCurveTo(10,20,-40,22,-58,12); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(28,-8); x.lineTo(46,-26); x.lineTo(60,-24); x.lineTo(62,-16); x.lineTo(44,-6); x.closePath(); x.fill();
    x.lineWidth=4; x.beginPath(); x.moveTo(46,-26); x.bezierCurveTo(30,-44,-10,-46,-50,-34); x.stroke();
    for(let k=0;k<6;k++){ const ax=40-k*16, ay=-34-Math.sin(k*0.5)*4; x.lineWidth=3; x.beginPath(); x.arc(ax,ay-6,6,Math.PI*0.6,Math.PI*2.2); x.stroke(); }
    x.lineWidth=4; for(const lx of [-40,-14,14]){ x.beginPath(); x.moveTo(lx,14); x.quadraticCurveTo(lx+10,24,lx+18,18); x.stroke(); }
    x.fillStyle=bg; x.beginPath(); x.arc(52,-20,2.5,0,TAU); x.fill(); x.restore(); };
  const panther=(ox)=>{ x.save(); x.translate(ox,64); x.strokeStyle=fg; x.fillStyle=fg; x.lineWidth=11; x.lineCap='round';
    x.beginPath(); x.arc(0,0,26,Math.PI*0.15,Math.PI*1.75); x.stroke(); x.beginPath(); x.arc(22,-14,10,0,TAU); x.fill();
    x.lineWidth=3; x.beginPath(); x.arc(0,0,13,0,TAU); x.stroke(); for(let k=0;k<5;k++){ const a=k/5*TAU; x.beginPath(); x.arc(Math.cos(a)*26,Math.sin(a)*26,3,0,TAU); x.fillStyle=bg; x.fill(); }
    x.fillStyle=fg; for(const a of [0.6,1.6,2.6,3.6]){ x.beginPath(); x.arc(Math.cos(a)*36,Math.sin(a)*36,5,0,TAU); x.fill(); } x.restore(); };
  const griffin=(ox)=>{ x.save(); x.translate(ox,72); x.fillStyle=fg2; x.strokeStyle=fg2; x.lineCap='round';
    x.beginPath(); x.ellipse(0,4,30,11,0,0,TAU); x.fill(); x.beginPath(); x.moveTo(22,-2); x.lineTo(38,-24); x.lineTo(50,-22); x.lineTo(46,-14); x.lineTo(40,-12); x.lineTo(30,4); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(40,-24); x.lineTo(36,-36); x.lineTo(44,-28); x.fill(); x.lineWidth=4; for(let k=0;k<4;k++){ x.beginPath(); x.moveTo(-6+k*6,-4); x.quadraticCurveTo(-22+k*6,-34,-38+k*8,-30); x.stroke(); }
    x.lineWidth=4; for(const lx of [-18,14]){ x.beginPath(); x.moveTo(lx,12); x.lineTo(lx+2,26); x.stroke(); } x.beginPath(); x.moveTo(-28,4); x.quadraticCurveTo(-44,-4,-40,-16); x.stroke(); x.restore(); };
  const horse=(ox)=>{ x.save(); x.translate(ox,68); x.fillStyle=fg; x.beginPath(); x.moveTo(-14,26); x.quadraticCurveTo(-18,-6,4,-22); x.lineTo(20,-14); x.lineTo(24,-2); x.lineTo(12,0); x.quadraticCurveTo(6,14,10,26); x.closePath(); x.fill();
    x.strokeStyle=fg2; x.lineWidth=3; for(let k=0;k<5;k++){ x.beginPath(); x.moveTo(-14+k*1,-4+k*6); x.lineTo(-22,-8+k*6); x.stroke(); } x.fillStyle=bg; x.beginPath(); x.arc(8,-12,2.5,0,TAU); x.fill(); x.restore(); };
  for(let i=0;i<4;i++){ const ox=i*256; stag(ox+80); if(i%2) griffin(ox+200); else panther(ox+200); if(i===3) horse(ox+236); }
  for(let i=0;i<8;i++){ x.fillStyle=fg2; x.beginPath(); const px=i*128+128-2; x.moveTo(px,40); x.lineTo(px+5,64); x.lineTo(px,88); x.lineTo(px-5,64); x.closePath(); x.fill(); } }); }
const FELT=['#5a4434','#6e4a2e','#8a5a2a','#a87a3e','#54443a','#7a5434','#7a6a52'];
/* the wagon fortress and the family wagons: kibitkas on four or six solid wheels, felt houses on top
   (an arched felt hood, a little round felt house, or a square felt house with a gable roof), all instanced */
const COVER_GEO=new T3.CylinderGeometry(1.15,1.15,4,10,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateY(Math.PI/2);
function wagonHomes(list){
  const parts={plat:[],board:[],wheel:[],hub:[],axle:[],cover:[],hoop:[],drum:[],dome:[],wall:[],roof:[],door:[],shaft:[],yoke:[],band:[],step:[],crown:[],dband:[]};
  const o=new T3.Object3D(), W=new T3.Matrix4();
  const put=(arr,px,py,pz,rx,ry,rz,sx,sy,sz,col)=>{ o.position.set(px,py,pz); o.rotation.set(rx||0,ry||0,rz||0); o.scale.set(sx||1,sy||1,sz||1); o.updateMatrix(); arr.push({m:new T3.Matrix4().multiplyMatrices(W,o.matrix),c:col}); };
  for(const sp of list){ const y=groundH(sp.x,sp.z), WS=sp.ws||1.3; W.compose(new V(sp.x,y,sp.z),new T3.Quaternion().setFromEuler(new T3.Euler(0,sp.rot,0)),new V(WS,WS,WS));
    const L=sp.L, felt=new T3.Color(FELT[(Math.random()*FELT.length)|0]).lerp(new T3.Color(sp.light?'#ece4d4':'#b8aa90'),sp.light?0.75:0.35).multiplyScalar(rand(0.88,1.06));
    put(parts.plat,0,0.95,0,0,0,0,1,1,L); put(parts.board,1.27,1.2,0,0,0,0,1,1,L); put(parts.board,-1.27,1.2,0,0,0,0,1,1,L);
    const wz=sp.six?[-L/2+0.95,0,L/2-0.95]:[-L/2+0.95,L/2-0.95];
    wz.forEach(zz=>{ put(parts.axle,0,0.62,zz); [-1.45,1.45].forEach(xx=>{ put(parts.wheel,xx,0.62,zz); put(parts.hub,xx*1.08,0.62,zz); }); });
    if(sp.type==='dome'){ const ez=(L-0.2)/2.76; put(parts.drum,0,1.86,0,0,0,0,1.06,1.1,ez,felt); if(sp.band) put(parts.dband,0,2.35,0,0,0,0,1.07,1,ez); put(parts.dome,0,2.65,0,0,0,0,1.02,1.2,L/3.1,felt); put(parts.crown,0,4.15,0); put(parts.door,-1.44,1.72,0,0,0,0,1,1,1); }
    else if(sp.type==='house'){ put(parts.wall,0,1.81,0,0,0,0,1,1,L-0.4,felt); put(parts.roof,0,2.97,0,0,0,0,1.06,0.55,L-0.1,felt.clone().multiplyScalar(0.92)); put(parts.door,-1.27,1.72,0,0,0,0,1,1,1); if(sp.band) put(parts.band,-1.275,2.3,0,0,-Math.PI/2,0,(L-1.2)/4,0.7,1); }
    else { put(parts.cover,0,1.06,0,0,0,0,1.15,1.4,(L-0.3)/4,felt); for(const zz of [-L/2+0.6,0,L/2-0.6]) put(parts.hoop,0,1.06,zz*0.95,0,0,0,1.15,1.4,1); put(parts.door,0,1.7,L/2-0.12,0,Math.PI/2,0,1,1,1); if(sp.band) put(parts.band,-1.33,1.9,0,0,-Math.PI/2,0,(L-1)/4,1,1); }
    if(sp.type!=='arch') put(parts.step,-1.7,0.48,0,0,0,0.5);
    // the draught pole, turned in and resting on the ground, with the yoke for two pairs of oxen
    if(!sp.yoked){ put(parts.shaft,0.95,0.5,L/2+0.95,0.22,0.75,0); put(parts.yoke,0.95+1.2,0.12,L/2+0.95+1.3,0,0.75+Math.PI/2,0); }
    if(sp.ring) CAMP_WAGONS.push({x:sp.x,z:sp.z,a:sp.a,top:(sp.type==='dome'?4.2:sp.type==='house'?3.6:2.65)*WS});
    const fx=Math.sin(sp.rot), fz=Math.cos(sp.rot); obstacles.push({x:sp.x,z:sp.z,r:2.3},{x:sp.x+fx*L*WS*0.3,z:sp.z+fz*L*WS*0.3,r:2.2},{x:sp.x-fx*L*WS*0.3,z:sp.z-fz*L*WS*0.3,r:2.2}); }
  const wood=new T3.MeshStandardMaterial({color:'#5e4026',roughness:0.95,flatShading:true}), dark=new T3.MeshStandardMaterial({color:'#3a281a',roughness:1,flatShading:true});
  const feltM=new T3.MeshStandardMaterial({color:'#ffffff',map:feltTex(),roughness:0.8,side:T3.DoubleSide});
  const wheelFace=new T3.MeshStandardMaterial({map:wheelTex(),color:'#9a8a7c',roughness:0.95}), wheelM=[dark,wheelFace,wheelFace];
  const bandT=animalFeltTex('#2a1c16','#d9a441','#b8443a'); bandT.wrapS=T3.RepeatWrapping;
  const G_={plat:[new T3.BoxGeometry(2.62,0.2,1),wood],board:[new T3.BoxGeometry(0.1,0.32,1),wood],axle:[new T3.CylinderGeometry(0.08,0.08,3.1,6).rotateZ(Math.PI/2),dark],
    wheel:[new T3.CylinderGeometry(0.62,0.62,0.16,16).rotateZ(Math.PI/2),wheelM],hub:[new T3.CylinderGeometry(0.13,0.16,0.3,8).rotateZ(Math.PI/2),wood],
    cover:[COVER_GEO,feltM],hoop:[new T3.TorusGeometry(1.17,0.035,4,12,Math.PI),new T3.MeshStandardMaterial({color:'#4a3a28',roughness:1})],
    drum:[new T3.CylinderGeometry(1.35,1.38,1.45,16),feltM],dome:[new T3.ConeGeometry(1.55,1.25,16,1,true).translate(0,0.625,0),feltM],crown:[new T3.TorusGeometry(0.2,0.05,4,8).rotateX(Math.PI/2),wood],
    wall:[new T3.BoxGeometry(2.5,1.5,1),feltM],roof:[new T3.CylinderGeometry(1.5,1.5,1,3).rotateX(-Math.PI/2),feltM],
    door:[new T3.BoxGeometry(0.06,1.3,0.8),new T3.MeshStandardMaterial({color:'#5a2418',roughness:1})],step:[new T3.BoxGeometry(0.7,0.1,0.8),wood],
    shaft:[new T3.CylinderGeometry(0.06,0.08,3.4,5).rotateX(Math.PI/2),wood],yoke:[new T3.BoxGeometry(2.2,0.12,0.14),wood],
    band:[new T3.PlaneGeometry(4,0.5),new T3.MeshStandardMaterial({map:bandT,roughness:1,side:T3.DoubleSide})],
    dband:[new T3.CylinderGeometry(1.36,1.36,0.42,24,1,true),new T3.MeshStandardMaterial({map:(()=>{ const t=animalFeltTex('#5a1e16','#d9a441','#e8dcc0'); t.wrapS=T3.RepeatWrapping; t.repeat.set(2,1); return t; })(),roughness:0.9,side:T3.DoubleSide})]};
  for(const k in parts){ const lst=parts[k]; if(!lst.length) continue; const im=new T3.InstancedMesh(G_[k][0],G_[k][1],lst.length);
    lst.forEach((p,i)=>{ im.setMatrixAt(i,p.m); if(p.c) im.setColorAt(i,p.c); }); im.castShadow=k!=='band'&&k!=='door'&&k!=='dband'; im.receiveShadow=true; chunkStatic(im); } }
function buildWagenburg(R,gaps){
  const spots=[]; let a=0;
  while(a<TAU-0.01){ const six=Math.random()<0.4, L=six?5.6:4.3, WS=1.3, da=(L*WS+1.5)/R; const mid=a+da/2;
    if(!gaps.some(g=>Math.abs(angDiff(mid,g[0]))<g[1]+da*0.5)){ const r=Math.random(); spots.push({a:mid,L,six,ws:WS,ring:true,type:r<0.4?'arch':r<0.7?'dome':'house',band:Math.random()<0.6,light:Math.random()<0.4,x:CAMP.x+Math.sin(mid)*R,z:CAMP.z+Math.cos(mid)*R,rot:mid+Math.PI/2+rand(-0.04,0.04)}); }
    a+=da; }
  wagonHomes(spots);
  // the gaps between wagons are stuffed with thorn and brushwood: a rampart riders cannot break through
  const brush=[]; const o=new T3.Object3D();
  for(let i=0;i<spots.length;i++){ const A=spots[i], B=spots[(i+1)%spots.length]; if(angDiff(A.a,B.a)>(A.L+B.L)*1.3/R+0.05) continue;
    const ea=A.a+(A.L*1.3/2-0.3)/R, eb=B.a-(B.L*1.3/2-0.3)/R; const x1=CAMP.x+Math.sin(ea)*R, z1=CAMP.z+Math.cos(ea)*R, x2=CAMP.x+Math.sin(eb)*R, z2=CAMP.z+Math.cos(eb)*R;
    for(const t of [0.12,0.5,0.88]){ const bx=lerp(x1,x2,t)+rand(-0.3,0.3), bz=lerp(z1,z2,t)+rand(-0.3,0.3), sc=rand(0.9,1.35); o.position.set(bx,groundH(bx,bz)-0.05,bz); o.rotation.set(0,rand(0,TAU),0); o.scale.set(sc,sc*rand(0.85,1.15),sc); o.updateMatrix(); brush.push({m:o.matrix.clone(),c:new T3.Color().setHSL(rand(0.07,0.12),rand(0.25,0.4),rand(0.2,0.3))}); }
    obstacles.push({x:(x1+x2)/2,z:(z1+z2)/2,r:Math.max(1.2,Math.hypot(x2-x1,z2-z1)*0.55)}); }
  const brushGeo=(function(){ const pos=[], nrm=[]; const m=new T3.Matrix4(), q=new T3.Quaternion(), e=new T3.Euler();
    for(let i=0;i<26;i++){ const L=rand(0.8,2.0), r=rand(0.025,0.07); let geo=new T3.CylinderGeometry(r*0.6,r,L,4); e.set(rand(-1.3,1.3),rand(0,TAU),rand(-1.3,1.3)); q.setFromEuler(e); m.compose(new V(rand(-0.7,0.7),rand(0.15,0.75),rand(-0.45,0.45)),q,new V(1,1,1)); geo.applyMatrix4(m); if(geo.index) geo=geo.toNonIndexed(); pos.push(...geo.attributes.position.array); nrm.push(...geo.attributes.normal.array); }
    for(let i=0;i<5;i++){ let geo=new T3.IcosahedronGeometry(rand(0.3,0.5),0); m.compose(new V(rand(-0.6,0.6),rand(0.25,0.5),rand(-0.3,0.3)),q.setFromEuler(e.set(0,rand(0,3),0)),new V(1.4,0.8,1)); geo.applyMatrix4(m); if(geo.index) geo=geo.toNonIndexed(); pos.push(...geo.attributes.position.array); nrm.push(...geo.attributes.normal.array); }
    const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new T3.Float32BufferAttribute(nrm,3)); return g; })();
  BRUSH_GEO=brushGeo;
  if(brush.length){ const im=new T3.InstancedMesh(brushGeo,new T3.MeshStandardMaterial({color:'#ffffff',roughness:1,flatShading:true}),brush.length); brush.forEach((p,i)=>{ im.setMatrixAt(i,p.m); im.setColorAt(i,p.c); }); im.castShadow=true; im.receiveShadow=true; chunkStatic(im); } }
let BRUSH_GEO=null;
/* the rich families' wagon-yurts: big felt domes on six-wheel platforms, with animal appliqué */
function wagonYurt(x,z,face,felt,bandBg){
  const g=new T3.Group(), wood=mat('#5e4026'), dark=mat('#3a281a'), fm=mat(felt);
  const pl=new T3.Mesh(new T3.BoxGeometry(4.4,0.26,6),wood); pl.position.y=1.32; g.add(pl);
  for(const zz of [-2.1,0,2.1]) for(const xx of [-2.3,2.3]){ const w=new T3.Mesh(new T3.CylinderGeometry(0.86,0.86,0.22,14).rotateZ(Math.PI/2),dark); w.position.set(xx,0.86,zz); g.add(w); }
  const drum=new T3.Mesh(new T3.CylinderGeometry(2.05,2.15,1.3,16),fm); drum.position.y=2.1; g.add(drum);
  const t=animalFeltTex(bandBg,'#d9a441','#b8443a'); t.wrapS=T3.RepeatWrapping; t.repeat.set(3,1);
  const band=new T3.Mesh(new T3.CylinderGeometry(2.17,2.17,0.55,24,1,true),new T3.MeshStandardMaterial({map:t,roughness:1})); band.position.y=2.25; g.add(band);
  const dome=new T3.Mesh(new T3.SphereGeometry(2.15,16,8,0,TAU,0,Math.PI/2),fm); dome.scale.y=0.8; dome.position.y=2.75; g.add(dome);
  const ring=new T3.Mesh(new T3.TorusGeometry(0.42,0.08,5,12).rotateX(Math.PI/2),wood); ring.position.y=4.45; g.add(ring);
  const door=new T3.Mesh(new T3.BoxGeometry(1.0,1.15,0.08),mat('#7a2a1c')); door.position.set(0,2.05,2.12); g.add(door);
  const step=new T3.Mesh(new T3.BoxGeometry(1.0,0.12,0.9),wood); step.position.set(0,0.7,3.3); step.rotation.x=0.5; g.add(step);
  const sh=new T3.Mesh(new T3.CylinderGeometry(0.07,0.09,3.8,5).rotateX(Math.PI/2),wood); sh.position.set(0,0.62,4.6); sh.rotation.x=-0.25; g.add(sh);
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  g.position.set(x,groundH(x,z),z); g.rotation.y=face; g.userData.landmark=true; scene.add(g); obstacles.push({x,z,r:3.2},{x:x+Math.sin(face)*2.4,z:z+Math.cos(face)*2.4,r:1.6},{x:x-Math.sin(face)*2.4,z:z-Math.cos(face)*2.4,r:1.6}); return g;
}
/* light tents on poles for the warriors and the youth */
function poleTent(x,z,face,col){
  const g=new T3.Group(); const c=new T3.Mesh(new T3.ConeGeometry(1.75,2.5,9,1,true),new T3.MeshStandardMaterial({color:col,roughness:1,side:T3.DoubleSide,flatShading:true})); c.position.y=1.25; g.add(c);
  const pm=mat('#5a3e26'); for(let i=0;i<5;i++){ const a=i/5*TAU; const p=new T3.Mesh(new T3.CylinderGeometry(0.03,0.04,3.3,4),pm); p.position.set(Math.sin(a)*0.45,1.6,Math.cos(a)*0.45); p.rotation.set(Math.cos(a)*0.33,0,-Math.sin(a)*0.33); g.add(p); }
  const d=new T3.Mesh(new T3.PlaneGeometry(0.7,1.05).translate(0,0.52,0),mat('#2a1d14')); d.position.set(0,0.02,1.79); d.rotation.x=-0.61; g.add(d);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.scale.setScalar(2.2); g.position.set(x,groundH(x,z),z); g.rotation.y=face; scene.add(g); obstacles.push({x,z,r:3.8}); return g;
}
/* a big Scythian bronze cauldron on a tall conical foot, with two upright handles */
function bronzeCauldron(x,z,sc){
  const g=new T3.Group(), br=new T3.MeshStandardMaterial({color:'#9a6a3a',metalness:0.75,roughness:0.38,flatShading:true});
  const foot=new T3.Mesh(new T3.CylinderGeometry(0.16,0.42,0.75,10),br); foot.position.y=0.37; g.add(foot);
  const bowl=new T3.Mesh(new T3.SphereGeometry(0.72,14,8,0,TAU,Math.PI*0.42,Math.PI*0.58),new T3.MeshStandardMaterial({color:'#9a6a3a',metalness:0.75,roughness:0.38,flatShading:true,side:T3.DoubleSide})); bowl.position.y=1.38; g.add(bowl);
  const stew=new T3.Mesh(new T3.CircleGeometry(0.66,14).rotateX(-Math.PI/2),mat('#6a4a2a')); stew.position.y=1.12; g.add(stew);
  [-1,1].forEach(sg=>{ const h=new T3.Mesh(new T3.TorusGeometry(0.16,0.04,5,10,Math.PI),br); h.position.set(sg*0.5,1.36,0); h.rotation.y=Math.PI/2; g.add(h); const k=new T3.Mesh(new T3.SphereGeometry(0.05,6,4),br); k.position.set(sg*0.5,1.53,0); g.add(k); });
  g.scale.setScalar(sc||1); g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:0.8*(sc||1)}); return g;
}
/* sacrificial place: a square brushwood stack with an iron akinakes driven into it */
function altar(x,z){
  const g=new T3.Group(), bw=mat('#6a4e30'), bw2=mat('#8a6a42');
  // a small sanctuary in the Scythian manner: a heap of brushwood with a flat top and an iron akinakes planted in it, a ring of stones, a bowl for the oath
  const core=new T3.Mesh(new T3.CylinderGeometry(0.75,1.15,0.7,9),bw); core.position.y=0.35; g.add(core);
  if(BRUSH_GEO){ const bm=new T3.MeshStandardMaterial({color:'#6a5236',roughness:1,flatShading:true}); for(let i=0;i<9;i++){ const a=i/9*TAU+rand(-0.2,0.2), r=rand(0.55,0.95), b=new T3.Mesh(BRUSH_GEO,bm); b.position.set(Math.sin(a)*r,rand(0,0.15),Math.cos(a)*r); b.rotation.y=rand(0,TAU); b.scale.setScalar(rand(0.55,0.75)); g.add(b); } }
  const top=new T3.Mesh(new T3.CylinderGeometry(0.78,0.78,0.08,9),bw2); top.position.y=0.72; g.add(top);
  for(let i=0;i<11;i++){ const a=i/11*TAU, st=new T3.Mesh(new T3.DodecahedronGeometry(rand(0.14,0.22),0),mat('#8a8070')); st.position.set(Math.sin(a)*1.55,0.08,Math.cos(a)*1.55); st.rotation.set(rand(0,3),rand(0,3),0); g.add(st); }
  const bowl=new T3.Mesh(new T3.SphereGeometry(0.16,10,6,0,TAU,Math.PI/2,Math.PI/2),new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.75,roughness:0.3,side:T3.DoubleSide})); bowl.position.set(0.4,0.92,0.2); bowl.rotation.x=Math.PI; g.add(bowl);
  const iron=new T3.MeshStandardMaterial({color:'#8a9096',metalness:0.85,roughness:0.3});
  const bl=new T3.Mesh(new T3.BoxGeometry(0.09,0.95,0.02),iron); bl.position.y=1.2; g.add(bl);
  const gd=new T3.Mesh(new T3.BoxGeometry(0.3,0.06,0.07),iron); gd.position.y=1.68; g.add(gd);
  const hd=new T3.Mesh(new T3.CylinderGeometry(0.035,0.035,0.3,6),mat('#3a2414')); hd.position.y=1.86; g.add(hd);
  const pm=new T3.Mesh(new T3.BoxGeometry(0.22,0.06,0.06),iron); pm.position.y=2.02; g.add(pm);
  const cloth=new T3.Mesh(new T3.PlaneGeometry(0.5,0.25),new T3.MeshStandardMaterial({color:'#9a2a1c',side:T3.DoubleSide})); cloth.position.set(0.02,1.6,0.05); g.add(cloth);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); g.rotation.y=0.6; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:1.4}); return g;
}
/* a vertical loom with a half-woven striped cloth */
function loom(x,z,face){
  const g=new T3.Group(), w=mat('#5a3e26');
  [-0.8,0.8].forEach(xx=>{ const p=new T3.Mesh(new T3.CylinderGeometry(0.05,0.06,2.3,5),w); p.position.set(xx,1.15,0); g.add(p); });
  [2.15,0.35].forEach(yy=>{ const b=new T3.Mesh(new T3.CylinderGeometry(0.04,0.04,1.8,5).rotateZ(Math.PI/2),w); b.position.y=yy; g.add(b); });
  const t=canvasTex(64,128,(c,W2,H2)=>{ c.fillStyle='rgba(232,220,192,0.55)'; for(let i=0;i<W2;i+=3) c.fillRect(i,0,1,H2);
    const cols=['#8e2f22','#d9a441','#2a1d14','#e8dcc0','#30508f']; for(let y=H2*0.45;y<H2;y+=6){ c.fillStyle=cols[((y/6)|0)%cols.length]; c.fillRect(0,y,W2,5); } });
  const cl=new T3.Mesh(new T3.PlaneGeometry(1.55,1.75),new T3.MeshStandardMaterial({map:t,transparent:true,alphaTest:0.1,side:T3.DoubleSide,roughness:1})); cl.position.y=1.25; g.add(cl);
  for(let i=0;i<6;i++){ const wt=new T3.Mesh(new T3.SphereGeometry(0.05,5,4),mat('#7a6a5a')); wt.position.set(-0.7+i*0.28,0.28,0.02); g.add(wt); }
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); g.rotation.y=face; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:0.9}); return g;
}
/* a horse-gear corner: a soft Scythian saddle with its felt cloth on a trestle, a bridle with gold cheek-plates on a peg post,
   and a fresh hide laced into a drying frame */
let HIDE_TEX=null, SADDLE_TEX=null;
function harnessRack(x,z,face){
  const g=new T3.Group(), w=mat('#5a3e26'), lea=mat('#6a3a20'), gold=new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.8,roughness:0.3});
  // trestle: two crossed-leg supports and a log
  for(const xx of [-1.75,-0.35]) for(const s of [-1,1]){ const l=poleAB(new V(xx,0,s*0.4),new V(xx,1.0,-s*0.12),0.05,w); g.add(l); }
  const log=new T3.Mesh(new T3.CylinderGeometry(0.08,0.09,1.8,7).rotateZ(Math.PI/2),w); log.position.set(-1.05,0.92,0); g.add(log);
  // the saddle: two stuffed felt cushions with raised pommels, over a red felt cloth with an animal frieze hanging down both sides
  if(!SADDLE_TEX) SADDLE_TEX=animalFeltTex('#8e2f22','#d9a441','#e8dcc0');
  const clothM=new T3.MeshStandardMaterial({map:SADDLE_TEX,roughness:0.95,side:T3.DoubleSide});
  for(const s of [-1,1]){ const c=new T3.Mesh(new T3.PlaneGeometry(1.15,0.62),clothM); c.position.set(-1.05,0.7,s*0.24); c.rotation.x=-s*0.3; g.add(c); }
  const cush=new T3.MeshStandardMaterial({color:'#c9a77a',roughness:1,flatShading:true});
  for(const s of [-1,1]){ const k=new T3.Mesh(new T3.SphereGeometry(0.5,10,6),cush); k.scale.set(1,0.22,0.36); k.position.set(-1.05,1.0,s*0.15); k.rotation.x=s*0.4; g.add(k); }
  for(const e of [-1,1]){ const pm=new T3.Mesh(new T3.SphereGeometry(0.14,8,6),cush); pm.scale.set(0.8,1,1.4); pm.position.set(-1.05+e*0.44,1.08,0); g.add(pm); const gp=new T3.Mesh(new T3.CylinderGeometry(0.06,0.06,0.015,10).rotateX(Math.PI/2),gold); gp.position.set(-1.05+e*0.52,1.1,0); gp.rotation.y=Math.PI/2; g.add(gp); }
  for(let i=0;i<5;i++){ const pd=new T3.Mesh(new T3.ConeGeometry(0.04,0.1,5),gold); pd.rotation.x=Math.PI; pd.position.set(-1.5+i*0.22,0.38,0.33); g.add(pd); const pd2=pd.clone(); pd2.position.z=-0.33; g.add(pd2); }
  // girth strap hanging loose
  const gs=new T3.Mesh(new T3.BoxGeometry(0.07,0.7,0.015),lea); gs.position.set(-0.75,0.55,0.36); gs.rotation.x=0.2; g.add(gs);
  // peg post with a bridle: headstall straps, browband, bit rings, gold S-shaped cheek plates, the reins looping down
  const post=new T3.Mesh(new T3.CylinderGeometry(0.06,0.07,1.9,6),w); post.position.set(0.35,0.95,0); g.add(post);
  const peg=new T3.Mesh(new T3.CylinderGeometry(0.03,0.03,0.3,5).rotateX(Math.PI/2),w); peg.position.set(0.35,1.7,0.15); g.add(peg);
  const strap=(ax,ay,bx,by,zz)=>{ const m=poleAB(new V(ax,ay,zz),new V(bx,by,zz),0.018,lea); g.add(m); };
  const bz=0.26; strap(0.22,1.72,0.2,1.2,bz); strap(0.48,1.72,0.5,1.2,bz); strap(0.2,1.45,0.5,1.45,bz+0.01); strap(0.22,1.72,0.48,1.72,bz);
  for(const xx of [0.2,0.5]){ const cp=new T3.Mesh(new T3.TorusGeometry(0.06,0.014,4,10,Math.PI*1.2),gold); cp.position.set(xx,1.2,bz+0.02); cp.rotation.z=xx<0.3?0.6:2.6; g.add(cp); const rg=new T3.Mesh(new T3.TorusGeometry(0.045,0.01,4,10),mat('#6a6a70')); rg.position.set(xx,1.12,bz+0.02); g.add(rg); }
  const rein=new T3.Mesh(new T3.TorusGeometry(0.35,0.015,4,16,Math.PI),lea); rein.rotation.z=Math.PI; rein.position.set(0.35,1.12,bz+0.02); g.add(rein);
  const phal=new T3.Mesh(new T3.CylinderGeometry(0.07,0.07,0.015,12).rotateX(Math.PI/2),gold); phal.position.set(0.35,1.6,bz+0.03); g.add(phal);
  // a fresh hide laced into a pole frame to dry
  const fx=1.75, fw=1.5, fh=1.5, fy=0.35;
  for(const xx of [fx-fw/2,fx+fw/2]){ const p=new T3.Mesh(new T3.CylinderGeometry(0.05,0.06,fy+fh+0.35,5),w); p.position.set(xx,(fy+fh+0.35)/2,0); g.add(p); }
  for(const yy of [fy,fy+fh]){ const p=new T3.Mesh(new T3.CylinderGeometry(0.04,0.04,fw+0.3,5).rotateZ(Math.PI/2),w); p.position.set(fx,yy,0); g.add(p); }
  if(!HIDE_TEX) HIDE_TEX=canvasTex(128,128,(c,W,H)=>{ c.fillStyle='#9a7048'; c.fillRect(0,0,W,H); for(let i=0;i<500;i++){ c.fillStyle=Math.random()<0.5?'rgba(70,45,25,0.18)':'rgba(200,160,110,0.18)'; c.fillRect(Math.random()*W,Math.random()*H,2,2); } const gr=c.createRadialGradient(64,64,10,64,64,70); gr.addColorStop(0,'rgba(220,190,140,0.35)'); gr.addColorStop(1,'rgba(60,35,20,0.4)'); c.fillStyle=gr; c.fillRect(0,0,W,H); });
  const sh=new T3.Shape(), pts=[[0,0.62],[0.18,0.55],[0.3,0.66],[0.36,0.5],[0.42,0.2],[0.58,0.08],[0.46,-0.05],[0.4,-0.35],[0.5,-0.58],[0.3,-0.5],[0.1,-0.6],[0,-0.68]];
  const all=pts.concat(pts.slice(1,-1).reverse().map(q=>[-q[0],q[1]])); sh.moveTo(all[0][0],all[0][1]); for(const q of all.slice(1)) sh.lineTo(q[0],q[1]);
  const hg=new T3.ShapeGeometry(sh); hg.computeBoundingBox(); const bb=hg.boundingBox, uv=hg.attributes.uv, ps=hg.attributes.position; for(let i=0;i<uv.count;i++) uv.setXY(i,(ps.getX(i)-bb.min.x)/(bb.max.x-bb.min.x),(ps.getY(i)-bb.min.y)/(bb.max.y-bb.min.y));
  const hide=new T3.Mesh(hg,new T3.MeshStandardMaterial({map:HIDE_TEX,roughness:1,side:T3.DoubleSide})); hide.scale.set(1.05,1.0,1); hide.position.set(fx,fy+fh/2,0.02); g.add(hide);
  for(const q of [[0.3,0.66],[0.58,0.08],[0.5,-0.58],[-0.3,0.66],[-0.58,0.08],[-0.5,-0.58],[0,0.62],[0,-0.68]]){ const hx=fx+q[0]*1.05, hy=fy+fh/2+q[1]; const tx=Math.abs(q[0])>0.2?fx+Math.sign(q[0])*fw/2:hx, ty=Math.abs(q[0])>0.2?hy:(q[1]>0?fy+fh:fy); g.add(poleAB(new V(hx,hy,0.02),new V(tx,ty,0.02),0.008,mat('#c8b48a'))); }
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); g.rotation.y=face; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g);
  for(const lx of [-1.05,0.35,1.75]) obstacles.push({x:x+Math.cos(face)*lx,z:z-Math.sin(face)*lx,r:0.75}); return g;
}
/* family wagons inside the ring, their hearths and work places; a horse line; holy places outside */
const TETHER=[];
function familyWagons(R){
  const skip=[[0.84,0.32],[2.27,0.32],[4.03,0.32],[6.0,0.32],[0,0.2],[Math.PI,0.2],[1.72,0.2],[2.75,0.07],[5.5,0.07],[1.45,0.07],[4.75,0.07],[0.28,0.16]];
  const list=[], spots=[]; let a=0.05, k=0;
  while(a<TAU){ const six=Math.random()<0.25, L=six?5.2:4.0, WS=1.2, da=(L*WS+rand(1.2,3.5))/R; const mid=a+da/2;
    if(!skip.some(q=>Math.abs(angDiff(mid,q[0]))<q[1]+da*0.45)){ const rr=R+rand(-1.2,1.2), r=Math.random(); const sp={a:mid,L,six,ws:WS,x:CAMP.x+Math.sin(mid)*rr,z:CAMP.z+Math.cos(mid)*rr,rot:mid+Math.PI/2+rand(-0.08,0.08),type:r<0.35?'arch':r<0.65?'dome':'house',band:Math.random()<0.6,light:Math.random()<0.5}; list.push(sp); spots.push(sp); }
    a+=da; if(k++%3===2) a+=rand(0.05,0.12); }
  wagonHomes(list);
  // in front of every second or third wagon: a family hearth, a tripod with a cauldron, sacks, hides pegged out to dry, a rolled felt
  spots.forEach((sp,i)=>{ const inx=CAMP.x+Math.sin(sp.a)*(R-5), inz=CAMP.z+Math.cos(sp.a)*(R-5), t=Math.cos(sp.a), u=-Math.sin(sp.a);
    if(i%3===0){ addFire(inx,inz,0.22,{small:true,smoke:true}); obstacles.push({x:inx,z:inz,r:0.8}); if(i%6===0) prop.cauldron(inx+t*1.8,inz+u*1.8); }
    else if(i%3===1){ prop.sack(inx+rand(-1,1),inz+rand(-1,1)); if(Math.random()<0.5) prop.sack(inx+rand(-1,1),inz+rand(-1,1)); }
    else { const hide=new T3.Mesh(new T3.CircleGeometry(0.8,7).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:['#a8865a','#8a6a4a','#c9b08a'][i%3],roughness:1})); hide.scale.set(1.4,1,1); hide.position.set(inx,groundH(inx,inz)+0.03,inz); hide.rotation.y=sp.a; hide.receiveShadow=true; scene.add(hide);
      for(let p=0;p<4;p++){ const pg=new T3.Mesh(new T3.CylinderGeometry(0.02,0.02,0.25,4),mat('#4a3020')); const pa=p/4*TAU+0.4; pg.position.set(inx+Math.cos(pa+sp.a)*1.05,groundH(inx,inz)+0.1,inz+Math.sin(pa+sp.a)*0.75); scene.add(pg); }
      const fr=new T3.Mesh(new T3.CylinderGeometry(0.28,0.28,1.6,10).rotateZ(Math.PI/2),new T3.MeshStandardMaterial({color:'#d8ccb4',map:feltTex(),roughness:0.9})); fr.position.set(inx+t*2,groundH(inx+t*2,inz+u*2)+0.28,inz+u*2); fr.rotation.y=sp.a; fr.castShadow=true; scene.add(fr); } });
  // a horse line: a hitching rail by the north gate with saddled horses
  { const a=0.28, rr=R+0.5, x=CAMP.x+Math.sin(a)*rr, z=CAMP.z+Math.cos(a)*rr, tx=Math.cos(a), tz=-Math.sin(a), wd=mat('#5a3e26'), g=new T3.Group();
    for(const s of [-4.5,4.5]){ const po=new T3.Mesh(new T3.CylinderGeometry(0.09,0.11,1.5,6),wd); po.position.set(s,0.75,0); g.add(po); } const bar=new T3.Mesh(new T3.CylinderGeometry(0.06,0.06,9.4,6).rotateZ(Math.PI/2),wd); bar.position.y=1.35; g.add(bar);
    g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); g.position.set(x,groundH(x,z),z); g.rotation.y=a+Math.PI/2; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x:x+tx*3,z:z+tz*3,r:0.5},{x:x-tx*3,z:z-tz*3,r:0.5},{x,z,r:0.5});
    [['#7a4a28','#2a1a10'],['#3a2a20','#1a120c'],['#a8865a','#5a4030'],['#5a3a22','#e8dcc0']].forEach((c,i)=>{ const off=-3.6+i*2.4; const hx=x+tx*off-Math.sin(a)*2.6, hz=z+tz*off-Math.cos(a)*2.6;
      const H=makeHorse(c[0],c[1],i%2?'#8e2f22':'#30508f'); H.root.position.set(hx,groundH(hx,hz),hz); H.root.rotation.y=a+rand(-0.15,0.15); scene.add(H.root); TETHER.push({H,graze:i%2===0,t:rand(0,5)}); obstacles.push({x:hx,z:hz,r:1.1}); }); } }
function holyPlaces(){
  // the sanctuary of Ares (Herodotus IV.62): a great heap of brushwood, flat on top, an ancient iron akinakes planted on it
  { const c={x:CAMP.x-86,z:CAMP.z-40}, y=groundH(c.x,c.z), g=new T3.Group();
    if(BRUSH_GEO){ const m=new T3.MeshStandardMaterial({color:'#6a5236',roughness:1,flatShading:true}); for(let i=0;i<46;i++){ const r=rand(0,4.2), an=rand(0,TAU), h=r<2.6?rand(1.4,2.2):rand(0,1.2); const b=new T3.Mesh(BRUSH_GEO,m); b.position.set(Math.sin(an)*r,h*0.9,Math.cos(an)*r); b.rotation.y=rand(0,TAU); const s=rand(1.2,1.8); b.scale.set(s,s,s); g.add(b); } }
    const core=new T3.Mesh(new T3.CylinderGeometry(3.2,4.6,2.4,10),mat('#5a4630')); core.position.y=1.2; g.add(core);
    const top=new T3.Mesh(new T3.CylinderGeometry(3.25,3.25,0.2,10),mat('#6a5438')); top.position.y=2.45; g.add(top);
    const iron=new T3.MeshStandardMaterial({color:'#6a6a6e',metalness:0.75,roughness:0.45});
    const bl=new T3.Mesh(new T3.BoxGeometry(0.12,1.3,0.03),iron); bl.position.y=3.1; g.add(bl); const gd=new T3.Mesh(new T3.BoxGeometry(0.34,0.08,0.08),iron); gd.position.y=3.78; g.add(gd);
    const hl=new T3.Mesh(new T3.CylinderGeometry(0.035,0.035,0.28,6),mat('#3a2616')); hl.position.y=3.95; g.add(hl); const pm=new T3.Mesh(new T3.BoxGeometry(0.26,0.06,0.07),iron); pm.position.y=4.1; g.add(pm);
    for(let i=0;i<4;i++){ const an=i/4*TAU+0.4, px=Math.sin(an)*6, pz=Math.cos(an)*6; const po=new T3.Mesh(new T3.CylinderGeometry(0.06,0.08,2.6,5),mat('#4a3020')); po.position.set(px,1.3,pz); g.add(po);
      const sk=new T3.Mesh(new T3.BoxGeometry(0.22,0.24,0.6),mat('#e8e0cc')); sk.position.set(px,2.7,pz); sk.rotation.y=an; g.add(sk); }
    g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); g.position.set(c.x,y,c.z); (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x:c.x,z:c.z,r:4.8}); G.ares=c; }
  // the felt hut on three poles for the hemp vapour bath (Herodotus IV.73-75)
  { const c={x:CAMP.x-84,z:CAMP.z-22}, y=groundH(c.x,c.z), g=new T3.Group(), fm=new T3.MeshStandardMaterial({color:'#9a8a70',map:feltTex(),roughness:0.85,side:T3.DoubleSide});
    const cone=new T3.Mesh(new T3.ConeGeometry(1.7,2.7,10,1,true),fm); cone.position.y=1.35; g.add(cone);
    for(let i=0;i<3;i++){ const an=i/3*TAU; const p=poleAB(new V(Math.sin(an)*1.8,0,Math.cos(an)*1.8),new V(-Math.sin(an)*0.25,3.3,-Math.cos(an)*0.25),0.05,mat('#4a3020')); g.add(p); }
    const fl=new T3.Mesh(new T3.PlaneGeometry(0.8,1.2),fm); fl.position.set(0,0.6,1.55); fl.rotation.x=-0.5; g.add(fl);
    const bowl=new T3.Mesh(new T3.CylinderGeometry(0.4,0.3,0.25,10),new T3.MeshStandardMaterial({color:'#7a5a3a',metalness:0.5,roughness:0.5})); bowl.position.y=0.12; g.add(bowl);
    for(let i=0;i<5;i++){ const st=new T3.Mesh(new T3.DodecahedronGeometry(0.1,0),new T3.MeshStandardMaterial({color:'#ff6a28',emissive:new T3.Color('#ff4a10'),emissiveIntensity:1.5})); st.position.set(rand(-0.2,0.2),0.28,rand(-0.2,0.2)); g.add(st); }
    g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); g.position.set(c.x,y,c.z); g.rotation.y=0.9; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x:c.x,z:c.z,r:1.9}); G.hempHut=c; }
  // stone warriors (kurgan stelae) on the burial mounds near the camp
  for(const q of KURGANS){ const d=Math.hypot(q[0]-CAMP.x,q[1]-CAMP.z); if(d>260) continue; const x=q[0], z=q[1], y=groundH(x,z), g=new T3.Group(), st=new T3.MeshStandardMaterial({color:'#9a9282',roughness:0.95,flatShading:true});
    const body=new T3.Mesh(new T3.CylinderGeometry(0.34,0.4,1.9,7),st); body.position.y=0.95; g.add(body); const hd=new T3.Mesh(new T3.SphereGeometry(0.3,7,5),st); hd.scale.y=1.15; hd.position.y=2.15; g.add(hd);
    const rh=new T3.Mesh(new T3.TorusGeometry(0.3,0.06,4,10,Math.PI*0.9),st); rh.rotation.set(0,Math.PI/2,0); rh.position.set(0.25,1.25,0.15); g.add(rh); const rh2=rh.clone(); rh2.position.x=-0.25; rh2.rotation.y=-Math.PI/2; g.add(rh2);
    const rh3=new T3.Mesh(new T3.BoxGeometry(0.36,0.1,0.08),st); rh3.position.set(0,1.05,0.36); g.add(rh3); const rhy=new T3.Mesh(new T3.CylinderGeometry(0.12,0.08,0.5,6),st); rhy.position.set(0.05,1.55,0.36); rhy.rotation.z=0.3; g.add(rhy);
    const ak=new T3.Mesh(new T3.BoxGeometry(0.08,0.55,0.04),st); ak.position.set(0.28,0.55,0.34); ak.rotation.z=0.15; g.add(ak);
    g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); g.position.set(x,y-0.1,z); g.rotation.y=Math.atan2(CAMP.x-x,CAMP.z-z); (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:0.6}); } }
/* the archery ground north-east of the camp, between the ring and the race course:
   a shooting line with a bow rack, three straw targets at 20, 30 and 40 paces with bales behind them,
   lanes marked by rope and ribbons, poles with targets for shooting from horseback */
function rangeTarget(x,z,face,s){ const g=new T3.Group(); s=s||1;
  if(MODELS&&MODELS.archeryTarget){
    // archeryTarget.glb: disk about 0.66 m across with its centre 0.55 m up, facing +Z; scale it to this target's 1.7 m face
    const k=2.58*s, m=MODELS.archeryTarget.scene.clone(true); m.scale.setScalar(k); m.position.z=-0.2*k; g.add(m);
  } else {
  const t=canvasTex(128,128,(c,w,h)=>{ c.fillStyle='#d8c08a'; c.fillRect(0,0,w,h); for(let i=0;i<300;i++){ c.strokeStyle='rgba(150,120,60,0.5)'; c.beginPath(); const a=Math.random()*TAU, r=Math.random()*60; c.moveTo(64+Math.cos(a)*r,64+Math.sin(a)*r); c.lineTo(64+Math.cos(a)*(r+6),64+Math.sin(a)*(r+6)); c.stroke(); }
    [[56,'#c9a86a'],[44,'#e8dcc0'],[32,'#b8443a'],[20,'#e8dcc0'],[9,'#2a1d14']].forEach(q=>{ c.fillStyle=q[1]; c.beginPath(); c.arc(64,64,q[0],0,TAU); c.fill(); }); });
  const face_=new T3.MeshStandardMaterial({map:t,roughness:1});
  const d=new T3.Mesh(new T3.CylinderGeometry(0.85*s,0.85*s,0.34,20),[mat('#b89a62'),face_,face_]); d.rotation.x=Math.PI/2; d.position.y=1.35*s; g.add(d);
  for(const sx of [-0.55,0.55]){ const l=new T3.Mesh(new T3.CylinderGeometry(0.05,0.06,1.9*s,5),mat('#5a3e26')); l.position.set(sx*s,0.8*s,-0.35); l.rotation.x=0.28; g.add(l); }
  for(let i=0;i<4;i++){ const ar=new T3.Mesh(new T3.CylinderGeometry(0.012,0.012,0.7,4),mat('#7a5a3a')); ar.rotation.x=Math.PI/2+rand(-0.2,0.2); ar.rotation.y=rand(-0.2,0.2); ar.position.set(rand(-0.4,0.4)*s,(1.35+rand(-0.4,0.4))*s,0.45); g.add(ar); }
  }
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); g.position.set(x,groundH(x,z),z); g.rotation.y=face; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:0.9}); return g; }
/* Tavr's stone maul (stoneHammer.glb, about 1.2 m long, modelled lying flat): left on the grass beside his wrestling ring, on the side facing the camp */
function strongmanMaul(){ if(!MODELS||!MODELS.stoneHammer) return null;
  const A={x:CAMP.x-56,z:CAMP.z-78,R:7.2}, dx=CAMP.x-A.x, dz=CAMP.z-A.z, dl=Math.hypot(dx,dz)||1, x=A.x+dx/dl*(A.R+2.4), z=A.z+dz/dl*(A.R+2.4);
  const m=MODELS.stoneHammer.scene.clone(true); m.scale.setScalar(1.6); m.rotation.y=Math.atan2(dx,dz)+0.9; m.updateMatrixWorld(true);
  const b=new T3.Box3().setFromObject(m); m.position.set(x,groundH(x,z)-b.min.y-0.02,z);
  m.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); (STATIC_G||(STATIC_G=[])).push(m); scene.add(m); obstacles.push({x,z,r:0.7}); return m; }
function archeryRange(){
  const C=(dx,dz)=>({x:CAMP.x+dx,z:CAMP.z+dz}), line=C(46,88), dir={x:1,z:0}, face=Math.atan2(-dir.x,-dir.z), wd=mat('#5a3e26'), dk=mat('#3a281a');
  // trodden ground of the range
  const dirtT=canvasTex(128,128,(x,w,h)=>{ x.fillStyle='#a88a5a'; x.fillRect(0,0,w,h); for(let i=0;i<600;i++){ const v=Math.random(); x.fillStyle=v<0.5?'rgba(120,95,60,0.35)':'rgba(200,175,130,0.3)'; x.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*4,1+Math.random()*2); } });
  dirtT.wrapS=dirtT.wrapT=T3.RepeatWrapping; dirtT.repeat.set(6,2);
  const gr=new T3.Mesh(new T3.PlaneGeometry(44,16).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({map:dirtT,roughness:1,transparent:true,opacity:0.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  gr.position.set(line.x+19,groundH(line.x+19,line.z)+0.03,line.z); gr.renderOrder=-3; gr.receiveShadow=true; scene.add(gr);
  // the shooting line: a log laid across, a rack with bows and gorytoi, arrow bundles and quivers stuck in the ground
  { const lg=new T3.Mesh(new T3.CylinderGeometry(0.16,0.18,12,8).rotateX(Math.PI/2),wd); lg.position.set(line.x,groundH(line.x,line.z)+0.16,line.z); lg.castShadow=true; scene.add(lg); }
  { const g=new T3.Group(); for(const sx of [-1.4,1.4]){ const p=new T3.Mesh(new T3.CylinderGeometry(0.06,0.07,1.9,5),wd); p.position.set(sx,0.95,0); g.add(p); } const bar=new T3.Mesh(new T3.CylinderGeometry(0.05,0.05,3.2,5).rotateZ(Math.PI/2),wd); bar.position.y=1.75; g.add(bar);
    for(let i=0;i<4;i++){ const b=weaponBow(['#6b4024','#7a4a2a','#5a3a20','#8a5a32'][i]); b.position.set(-1.05+i*0.7,1.25,0.05); g.add(b); }
    for(let i=0;i<2;i++){ const gor=new T3.Mesh(new T3.BoxGeometry(0.3,0.75,0.1),mat('#7a2a1c')); gor.position.set(-0.6+i*1.2,0.7,0.12); gor.rotation.z=0.1; g.add(gor); const pl=new T3.Mesh(new T3.BoxGeometry(0.2,0.25,0.02),new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.75,roughness:0.3})); pl.position.set(-0.6+i*1.2,0.75,0.18); g.add(pl); }
    g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); const rx=line.x-3, rz=line.z-6.5; g.position.set(rx,groundH(rx,rz),rz); g.rotation.y=Math.PI/2; scene.add(g); obstacles.push({x:rx,z:rz,r:1.4}); }
  for(let i=0;i<5;i++){ const x=line.x-1.4, z=line.z-4+i*2; const q=new T3.Group(); for(let k=0;k<7;k++){ const ar=new T3.Mesh(new T3.CylinderGeometry(0.012,0.012,0.8,4),mat('#8a6a42')); ar.position.set(rand(-0.06,0.06),0.3,rand(-0.06,0.06)); ar.rotation.set(rand(-0.15,0.15),0,rand(-0.15,0.15)); q.add(ar); const fl=new T3.Mesh(new T3.BoxGeometry(0.02,0.1,0.05),mat(['#e8dcc0','#2a1d14','#b8443a'][k%3])); fl.position.copy(ar.position); fl.position.y=0.66; q.add(fl); } q.position.set(x,groundH(x,z),z); scene.add(q); }
  // lanes: posts with a rope and red ribbons; three targets at 20, 30 and 40 paces with straw bales behind
  const dists=[18,28,38], lanes=[-4.5,0,4.5]; let main=null;
  lanes.forEach((lz,i)=>{ const tx=line.x+dists[i], tz=line.z+lz; const t=rangeTarget(tx,tz,face,i===1?1.1:1); if(i===1) main={x:tx,z:tz};
    for(let b=0;b<3;b++){ const bx=tx+2.2, bz=tz-1.2+b*1.2; const bale=new T3.Mesh(new T3.CylinderGeometry(0.5,0.5,1.0,10).rotateZ(Math.PI/2),mat('#c9a860')); bale.position.set(bx,groundH(bx,bz)+0.5,bz); bale.rotation.y=Math.PI/2; bale.castShadow=true; scene.add(bale); }
    obstacles.push({x:tx+2.2,z:tz,r:1.4}); });
  for(const lz of [-6.8,-2.25,2.25,6.8]){ for(let k=0;k<=5;k++){ const px=line.x+2+k*7.5, pz=line.z+lz; const po=new T3.Mesh(new T3.CylinderGeometry(0.04,0.05,1.2,5),dk); po.position.set(px,groundH(px,pz)+0.6,pz); po.castShadow=true; scene.add(po);
      if(Math.abs(lz)>6||k%2===0){ const rb=new T3.Mesh(new T3.PlaneGeometry(0.1,0.5),new T3.MeshStandardMaterial({color:'#c0281c',side:T3.DoubleSide})); rb.position.set(px+0.06,groundH(px,pz)+1.0,pz); rb.userData.ribbon=true; scene.add(rb); RIBBONS.push(rb); }
      if(k<5){ const rp=new T3.Mesh(new T3.CylinderGeometry(0.012,0.012,7.5,3).rotateZ(Math.PI/2),mat('#c9b48a')); rp.position.set(px+3.75,groundH(px+3.75,pz)+1.05,pz); scene.add(rp); } } }
  // a lane for shooting from horseback: tall poles with small round targets along a track south of the range
  for(let k=0;k<6;k++){ const px=line.x+2+k*7, pz=line.z-12; const po=new T3.Mesh(new T3.CylinderGeometry(0.06,0.08,2.6,5),wd); po.position.set(px,groundH(px,pz)+1.3,pz); po.castShadow=true; scene.add(po);
    const tg=new T3.Mesh(new T3.CylinderGeometry(0.35,0.35,0.1,14).rotateX(Math.PI/2),new T3.MeshStandardMaterial({color:k%2?'#e8dcc0':'#b8443a',roughness:1})); tg.position.set(px,groundH(px,pz)+2.4,pz-0.1); scene.add(tg); obstacles.push({x:px,z:pz,r:0.25}); }
  // a horse-tail standard at the head of the range and a bench for those who wait their turn
  standard(line.x-2,line.z+7.5,'#8e2f22');
  { const b=new T3.Group(); const top=new T3.Mesh(new T3.BoxGeometry(2.4,0.1,0.45),wd); top.position.y=0.45; b.add(top); for(const sx of [-1,1]){ const l=new T3.Mesh(new T3.BoxGeometry(0.1,0.45,0.4),dk); l.position.set(sx,0.22,0); b.add(l); } b.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); const bx=line.x-4, bz=line.z+4; b.position.set(bx,groundH(bx,bz),bz); b.rotation.y=Math.PI/2; scene.add(b); obstacles.push({x:bx,z:bz-0.7,r:0.45},{x:bx,z:bz+0.7,r:0.45}); }
  G.rangeDir={x:-dir.x,z:-dir.z}; G.rangeLine=line; G.rangeTargets=lanes.map((lz,i)=>({x:line.x+dists[i],z:line.z+lz}));
  return main; }
const RIBBONS=[];
function buildCamp(){
  const C=(dx,dz)=>({x:CAMP.x+dx,z:CAMP.z+dz});
  // wagon fortress: a dense chained ring of covered wagons, three gates (south road, north, the archery lane east)
  buildWagenburg(66,[[Math.PI,0.06],[0,0.05],[1.72,0.06]]);
  familyWagons(57); holyPlaces();
  // (oxen are made in the camp-life pass)
  // wagon-yurts of the leading families inside the ring
  const BY=[[0.84,'#a87a3e','#4a2a18',true,'elder'],[2.27,'#5c4636','#2a1c16',true,'seer'],[4.03,'#8a5a2a','#3a2418',true,'family'],[6.0,'#5a3a24','#2a1c16',false,'family']].map(q=>{ const x=CAMP.x+Math.sin(q[0])*40, z=CAMP.z+Math.cos(q[0])*40; return bigYurt(x,z,q[0]+Math.PI,q[1],q[2],{hearth:q[3],kind:q[4]}); });
  G.yurts=BY;
  G.elderYurt=BY[0]; G.seerYurt=BY[1];
  // light pole tents for warriors and youths
  // (no conical tents: the families live in their wagons)
  // horse-tail standards at the gates
  [-0.13,0.13].forEach(d=>{ const a=Math.PI+d; standard(CAMP.x+Math.sin(a)*70,CAMP.z+Math.cos(a)*70,d<0?'#e8dcc0':'#2a1d14'); });
  [-0.12,0.12].forEach(d=>{ const a=d; standard(CAMP.x+Math.sin(a)*70,CAMP.z+Math.cos(a)*70,'#8e2f22'); });
  addFire(CAMP.x,CAMP.z,0.5,{light:true,pit:true});
  altar(CAMP.x-2,CAMP.z+11);
  // weaving and harness corners by the wagons
  { const l1=C(Math.sin(2.75)*45,Math.cos(2.75)*45); loom(l1.x,l1.z,2.75+Math.PI); const l2=C(Math.sin(5.5)*45,Math.cos(5.5)*45); loom(l2.x,l2.z,5.5+Math.PI);
    const h1=C(Math.sin(1.45)*45,Math.cos(1.45)*45); harnessRack(h1.x,h1.z,1.45+Math.PI); const h2=C(Math.sin(4.75)*45,Math.cos(4.75)*45); harnessRack(h2.x,h2.z,4.75+Math.PI); }
  obstacles.push({x:CAMP.x,z:CAMP.z,r:1.2});
  { const w=yWorld(G.elderYurt,0,-2.7); elder=mkEnt('elder',w.x,w.z,G.elderYurt.f,{job:'sit',look:{tunic:'#e0d6c0',pants:'#7a6a5a',skin:'#cf9a76',hat:'hood',hatC:'#e8dcc0',belt:'#c9a227',beard:'#d8d2c4'},bark:null}); }
  const WL=[
    {sex:'f',tunic:'#8a4a5a',pants:'#6a4a3a',skin:'#e0ad86',hat:'wrap',hatC:'#b8443a',belt:'#e0b04a'},
    {sex:'f',tunic:'#a8743a',pants:'#5a4a3a',skin:'#e6b48e',hat:'wrap',hatC:'#e8dcc0',belt:'#8a3a2a'},
    {sex:'f',tunic:'#6a5a8a',pants:'#5a4a3a',skin:'#d9a27a',hat:'wrap',hatC:'#d8c7a3',belt:'#e0b04a'}
  ];
  const npc=(kind,pos,facing,look,o)=>{ const e=mkEnt(kind,pos.x,pos.z,facing,Object.assign({look},o||{})); campNPC.push(e); return e; };
  // men by the central fire
  [[0.4,'Воїн','Кажуть, коли перські коні п\'ють, річки міліють.','Річки міліють, а степ лишається. Ми переживемо їх.'],[2.4,null,null,null],[4.3,null,null,null]].forEach((q,k)=>{
    const a=q[0]; const pos=C(Math.sin(a)*2.7,Math.cos(a)*2.7); npc('npc',pos,a+Math.PI,SCY[k%4],{job:'sit',who:q[1],line:q[2],reply:q[3]}); });
  // cooking: cauldron on a tripod (the cook asks for saiga meat)
  const kz=C(-7,5); bronzeCauldron(kz.x,kz.z,1.25); addFire(kz.x,kz.z,0.3,{pit:true});
  G.cook=npc('npc',C(-7,6.6),Math.PI,WL[0],{job:'stir',who:'Жінка біля казана',line:'Аргісе! Підійди, маю до тебе справу.',quest:questSaiga});
  npc('kid',C(-5.6,6.4),-2.2,SCY[2],{scale:0.55,job:'sit'});
  // water carrier walking out through the north gate and back
  npc('npc',C(-8,8),0,WL[1],{job:'walk',path:[C(-8,8),C(-3,20),C(0,36),C(2,54),C(0,36),C(-3,20)],spd:1.5,jug:true,who:'Жінка з глеком',line:'Криниці на півдні вже засипали. Води лишилось на два дні.',reply:'Беріть воду з річки, поки можна. Південь лишимо персам сухим.'});
  // smith at the anvil
  const sm=C(8,7); prop.anvil(sm.x,sm.z); addFire(sm.x+1.6,sm.z+0.8,0.28,{small:true,smoke:false});
  npc('npc',C(8,5.9),0,{tunic:'#4a3a30',pants:'#3a3028',skin:'#c99070',hat:'hood',hatC:'#3a2a20',belt:'#2a1d14',beard:'#2a1a10'},{job:'hammer',tool:'hammer',anvil:sm,who:'Коваль',line:'Наконечники вже гострі. Бери скільки треба.',reply:'Візьму. Сьогодні вони знадобляться.'});
  npc('kid',C(10,4.6),-0.8,SCY[1],{scale:0.58,who:'Хлопчик',line:'Я теж буду ковалем. А потім вершником!',reply:'Спершу навчись тримати молот. Кінь почекає.'});
  // hide scraping at a drying rack
  const rk=C(-9,-6); prop.rack(rk.x,rk.z);
  npc('npc',C(-9,-4.6),Math.PI,WL[2],{job:'stir'});
  // archery practice outside the wagons
  const tg=archeryRange(); G.target=tg; strongmanMaul();
  G.archer=npc('npc',C(46.6,88.6),Math.PI/2,SCY[0],{job:'archery',target:tg,who:'Лучник',line:'Три з трьох. Перс не встигне й щита підняти.',reply:'Стріляй так само, коли перс стрілятиме у відповідь.'});
  G.archer.h.handL.add(weaponBow('#6b4024'));
  // two more archers practising at the near and the far target
  [[0,-4.5],[2,4.5]].forEach((q,i)=>{ const T=G.rangeTargets[q[0]]; const a2=npc('npc',C(46.6,88+q[1]),Math.PI/2,SCY[i+1],{job:'archery',target:T}); a2.h.handL.add(weaponBow(i?'#7a4a2a':'#5a3a20')); });
  // children chasing each other, with a dog
  const kc=C(-1,-6.5);
  const k1=npc('kid',kc,0,SCY[2],{scale:0.6,job:'circle',center:kc,rad:3.6,spd:3.4,ang:0,who:'Хлопчик',line:'Аргісе, привези мені перську стрілу!',reply:'Привезу. Якщо не застрягне в їхньому щиті.'});
  const k2=npc('kid',kc,0,SCY[3],{scale:0.55,job:'circle',center:kc,rad:3.6,spd:3.4,ang:2.4,who:'Дівчинка',line:'А перси справді носять золото на голові?',reply:'Носять. Але золото не зупиняє стріл.'});
  G.kids=[k1,k2];
  dogs.push(makeDog('#a8642c',k1,1.6)); dogs.push(makeDog('#2e2620',null,0));
  { const d=makeDog('#c9a06a',null,0); d.stay={x:CAMP.x+3.4,z:CAMP.z+1.6}; d.pos.set(d.stay.x,0,d.stay.z); d.facing=-2.2; d.lie=true; dogs.push(d); }
  // the seer by her yurt, with willow rods
  { const SY=G.seerYurt, sw=yWorld(SY,0,-2.4), sx=sw.x, sz=sw.z;
    G.seer=npc('npc',{x:sx,z:sz},SY.f,{tunic:'#3e3a4a',pants:'#2a2630',skin:'#d0a07c',hat:'wrap',hatC:'#5a2a3a',belt:'#d9a441'},{job:'sit',who:'Віщунка',line:'Табіті шепоче твоє ім\'я, Аргісе. Сядь біля мого вогню.',quest:questSeer});
    { const fw=yWorld(SY,0,0.4); G.seerFire={x:fw.x,z:fw.z,y:SY.top}; } }
  // elders' fire on the west side
  { const ef=C(-15,-1); addFire(ef.x,ef.z,0.3,{pit:true});
    npc('npc',C(-15,1.4),Math.PI,{tunic:'#7a6a5a',pants:'#4a3d30',skin:'#c99070',hat:'hood',hatC:'#a89a80',belt:'#6a4426',beard:'#c8c0b0'},{job:'sit',who:'Старий воїн',line:'Я бачив, як мій батько гнав кіммерійців. Тепер твоя черга, Аргісе.',reply:'Я пам\'ятаю твої історії, діду.'});
    npc('npc',C(-17.3,-2.2),0.9,{tunic:'#5a4a3a',pants:'#3a3028',skin:'#c99070',hat:'hood',hatC:'#5a4a3a',belt:'#2a1d14',beard:'#d8d2c4'},{job:'sit'}); }
  // the worried mother
  G.mother=npc('npc',C(-6,-15),0.4,{tunic:'#7a3a4a',pants:'#5a4a3a',skin:'#e0ad86',hat:'wrap',hatC:'#e8dcc0',belt:'#c9a227'},{who:'Мати',line:'Аргісе, допоможи! Мій син пропав.',quest:questKid});
  // two warriors sparring, a fletcher at work
  npc('npc',C(5,-19),-0.6,SCY[3],{job:'spar',phase:0}); npc('npc',C(3.6,-17.2),2.55,SCY[0],{job:'spar',phase:1.4});
  npc('npc',C(-9,-20),0.6,SCY[2],{job:'sit',who:'Майстер стріл',line:'Пір\'я з орлиного крила. Така стріла сама знає, куди летіти.',reply:'Дай мені десяток таких.'});
  // cats: on a wagon cover, by the cauldron, by the smithy, by the elder's fire
  { const w=CAMP_WAGONS[3]; makeCat(w.x,groundH(w.x,w.z)+w.top,w.z,w.a,null); }
  makeCat(CAMP.x-5.8,groundH(CAMP.x-5.8,CAMP.z+4.2),CAMP.z+4.2,0.8,'#d8b48a');
  makeCat(CAMP.x+11,groundH(CAMP.x+11,CAMP.z+9.5),CAMP.z+9.5,2.6,'#5a5048');
  makeCat(CAMP.x-0.42,groundH(CAMP.x-0.42,CAMP.z-2.57),CAMP.z-2.57,0.2,null);
  // herdsman leading a horse from the pen out through the north gate to the herd and back
  const ring=[C(-17,8),C(-4,18),C(1,34),C(0,48),C(0,62),C(10,72),C(0,62),C(0,48),C(1,34),C(-4,18)];
  const hd=npc('npc',ring[0],0,SCY[1],{job:'walk',path:ring,spd:1.7,who:'Пастух',line:'Стадо відженемо на північ, за річку. Перси його не знайдуть.',reply:'Женіть швидко. Їхні вершники вже близько.'});
  hd.led=makeHorse('#8a6038','#2a1a10',null); hd.led.root.position.set(ring[0].x,groundH(ring[0].x,ring[0].z),ring[0].z-2); scene.add(hd.led.root);
  // props
  [C(-9.6,7.6),C(-10.8,5.8),C(-4.6,8.8),C(-11.6,3.4)].forEach(q=>prop.sack(q.x,q.z));
  for(let i=0;i<CAMP_WAGONS.length;i+=4){ const w=CAMP_WAGONS[i], ix=CAMP.x+(w.x-CAMP.x)*0.9, iz=CAMP.z+(w.z-CAMP.z)*0.9; prop.sack(ix,iz); if(i%8===0) prop.sack(ix+rand(-1,1),iz+rand(-1,1)); }
  [C(12,-41),C(12.6,-38.6)].forEach(q=>prop.sack(q.x,q.z));
  [C(-17,2),C(-16.4,-0.4)].forEach(q=>prop.sack(q.x,q.z));
  { const r2=C(13,-2); prop.rack(r2.x,r2.z); const c2=C(-14,-8); bronzeCauldron(c2.x,c2.z,0.9); addFire(c2.x,c2.z,0.22,{pit:true,smoke:false}); }
  // pen for the most valuable horses and oxen on the central square
  const pen=C(-25,4); G.pen=pen; const wood=mat('#5a3e26');
  for(let i=0;i<14;i++){ const a=i/14*TAU, a2=(i+1)/14*TAU; if(i===3) continue; const x=pen.x+Math.sin(a)*7, z=pen.z+Math.cos(a)*7, x2=pen.x+Math.sin(a2)*7, z2=pen.z+Math.cos(a2)*7;
    const p=new T3.Mesh(new T3.CylinderGeometry(0.08,0.1,1.5,5),wood); p.position.set(x,groundH(x,z)+0.75,z); p.castShadow=true; scene.add(p);
    const len=Math.hypot(x2-x,z2-z); [0.55,1.15].forEach(hh=>{ const rl=new T3.Mesh(new T3.CylinderGeometry(0.04,0.04,len,4),wood); rl.rotation.z=Math.PI/2; rl.rotation.y=-Math.atan2(z2-z,x2-x); rl.position.set((x+x2)/2,(groundH(x,z)+groundH(x2,z2))/2+hh,(z+z2)/2); scene.add(rl); }); }
  for(let i=0;i<3;i++){ const c=cow(pen.x+rand(-3,3),pen.z+rand(-3,3),['#5a4030','#e0d6c0','#3a2a20'][i]); c.g.rotation.y=rand(0,TAU); }
  for(let i=0;i<5;i++){ const H=makeHorse(['#7a5232','#3a2a20','#a07850','#c9a27a','#2a201a'][i],'#1a120c',null); const a=rand(0,TAU), r=rand(1,4.8), x=pen.x+Math.sin(a)*r, z=pen.z+Math.cos(a)*r; H.root.position.set(x,groundH(x,z),z); H.root.rotation.y=rand(0,TAU); scene.add(H.root); campNPC.push({grazeHorse:H,at:{x,z}}); }
  // racers: two young riders by the pen
  G.racers=[]; [['Колаксай','#8a3a2a','#6b4428'],['Ліпоксай','#5e6e3a','#a07850']].forEach((q,k)=>{ const p=C(-2+k*3.2,-24-k*1.5);
    const e=mkEnt('scy',p.x,p.z,Math.PI*0.85,{look:Object.assign({},SCY[k*2],{tunic:q[1],beard:null}),coat:q[2],mode:'idle',who:'Юний '+q[0],name:q[0]}); G.racers.push(e); });
  G.racers[0].who='Юний Колаксай'; G.racers[0].line='Аргісе! Маю до тебе виклик.'; G.racers[0].quest=questRace; campNPC.push(G.racers[0]);
  // ---- more people: inside the yurts and around the camp ----
  { const inY=(Y,lx,lz)=>{ const w=yWorld(Y,lx,lz); return {x:w.x,z:w.z}; }, Yf=Y=>Y.f;
    const [Y1,Y2,Y3,Y4]=G.yurts;
    npc('npc',inY(Y1,-2.2,-2.0),Yf(Y1)+0.5,{tunic:'#8a4a5a',pants:'#5a4a3a',skin:'#e0ad86',hat:'wrap',hatC:'#e8dcc0',belt:'#d9a441'},{job:'stir',who:'Дружина Спаргапіса',line:'Він не спав усю ніч. Думає про персів.',reply:'Я принесу йому добрі вісті.'});
    const guard=npc('npc',inY(Y1,2.3,3.6),Yf(Y1)+Math.PI*0.75,{tunic:'#5a3a24',pants:'#3e4b57',skin:'#d0a07c',hat:'hood',hatC:'#3a2a20',belt:'#c9a227',beard:'#2a1a10'},{who:'Охоронець',line:'Батько чекає тебе, Аргісе. Заходь.',reply:'Дякую, брате.'}); guard.h.handR.add(weaponSpear(2.6,'#b9bec2'));
    npc('kid',inY(Y2,1.6,-2.2),Yf(Y2)-0.5,{tunic:'#5a2a3a',pants:'#3a3028',skin:'#e0ad86',hat:'wrap',hatC:'#3e3a4a',belt:'#d9a441'},{scale:0.72,job:'sit',who:'Учениця віщунки',line:'Я вже вмію читати дим. Він каже, що ти повернешся.',reply:'Хай твій дим не бреше.'});
    npc('npc',inY(Y3,-2.0,-2.6),Yf(Y3)+0.4,{sex:'f',tunic:'#6a5a8a',pants:'#5a4a3a',skin:'#d9a27a',hat:'wrap',hatC:'#d8c7a3',belt:'#e0b04a'},{job:'sit',who:'Молода мати',line:'Тихо, мала спить. Перси її не розбудять, правда?',reply:'Не розбудять. Обіцяю.'});
    npc('npc',inY(Y3,2.4,-2.2),Yf(Y3)-0.6,{tunic:'#7a6a5a',pants:'#4a3d30',skin:'#c99070',hat:'hood',hatC:'#a89a80',belt:'#6a4426',beard:'#d8d2c4'},{job:'sit',who:'Дід Табіта',line:'Мій онук Табіт уперше їде так далеко від дому. Пильнуй його, він гарячий.',reply:'Пильнуватиму, діду.'});
    const kc=inY(Y4,0,-0.8); npc('kid',kc,0,SCY[3],{scale:0.58,job:'circle',center:kc,rad:1.9,spd:2.2,ang:0}); npc('kid',kc,0,SCY[1],{scale:0.55,job:'circle',center:kc,rad:1.9,spd:2.2,ang:3.1,who:'Дівчинка',line:'Ми граємо в персів і скіфів! Я завжди скіф.',reply:'Правильно робиш.'});
    // outside
    const gr=C(9,-40); npc('npc',gr,Math.PI*0.9,{tunic:'#d8c7a3',pants:'#8a7a5a',skin:'#d9a27a',hat:'wrap',hatC:'#30508f',belt:'#30508f',beard:'#3a2414'},{who:'Грек Ніканор',line:'Вино з Ольвії, олія, мальовані чаші! Для героя ціна особлива.',reply:'Після походу, Ніканоре. Тепер не до вина.'});
    for(let i=0;i<4;i++){ const ax=gr.x+1.6+(i%2)*0.7, az=gr.z-1.2+(i>>1)*0.8; const am=new T3.Mesh(new T3.LatheGeometry([[0,0],[0.08,0.02],[0.14,0.15],[0.3,0.5],[0.32,0.75],[0.22,1.0],[0.09,1.15],[0.08,1.35],[0.12,1.4],[0,1.4]].map(q=>new T3.Vector2(q[0],q[1])),12),mat('#b8643a')); am.position.set(ax,groundH(ax,az),az); am.castShadow=true; scene.add(am); }
    npc('npc',C(-12,-31),0.6,SCY[0],{job:'spar'}); npc('npc',C(-10.4,-29.4),3.75,SCY[2],{job:'spar'});
    npc('npc',C(-2,46),0,WL[2],{job:'walk',path:[C(-2,46),C(-1,30),C(-3,8),C(-1,30)],spd:1.4,jug:true,who:'Жінка з кізяками',line:'Кізяки сухі, вогонь буде гарячий.',reply:'Добре, що хоч гній у нас не забере перс.'});
    const pr=[]; for(let i=0;i<8;i++){ const a=i/8*TAU; pr.push(C(-25+Math.sin(a)*9.2,4+Math.cos(a)*9.2)); } npc('npc',pr[0],0,{tunic:'#4e5e34',pants:'#3a4650',skin:'#d9a27a',hat:'hood',hatC:'#5a3a22',belt:'#c9a227'},{job:'walk',path:pr,spd:1.6,who:'Об\'їждчик',line:'Цей сивий жеребець ще дикий. Через тиждень буде як вітер.',reply:'Через тиждень ми будемо далеко, брате.'});
    const pk=C(14,26); const boy=npc('kid',pk,0,SCY[0],{scale:0.56,job:'circle',center:pk,rad:2.4,spd:2.6,ang:1,who:'Малий Скіл',line:'Дивись, Аргісе, моє цуценя вже гарчить на персів!',reply:'Справжній вовкодав виросте.'}); dogs.push(makeDog('#d8b48a',boy,1.1));
    // the blind singer: a hidden quest, no marker over his head
    const bp=C(-36,64); addFire(bp.x+1.6,bp.z+0.6,0.2,{pit:true,smoke:false});
    G.bard=npc('npc',bp,0.9,{tunic:'#5a4a3a',pants:'#3a3028',skin:'#c99070',hat:'hood',hatC:'#2a1d14',belt:'#6a4426',beard:'#e2d8c0'},{job:'sit',who:'Сліпий співець',quest:questBard}); }
  // sheep flock with a shepherd boy, cattle by the south-west
  for(let i=0;i<16;i++) sheep(CAMP.x-30+rand(-8,8),CAMP.z+90+rand(-5,5),Math.random()<0.2?'#4a3e34':'#e8e0cc');
  // the clan's horse herd grazing outside the ring
  for(let i=0;i<5;i++){ const H=makeHorse(['#6b4428','#8a6a48','#3a2a20','#a07850','#5a4030'][i],'#1a120c',null); const x=CAMP.x+18+rand(-9,9), z=CAMP.z+78+rand(-6,6); H.root.position.set(x,groundH(x,z),z); H.root.rotation.y=rand(0,TAU); scene.add(H.root); campNPC.push({grazeHorse:H}); }
  npc('kid',C(-22,85),0.9,SCY[1],{scale:0.62,job:'sit',who:'Пастушок',line:'Вівці бояться твого коня, Аргісе. Об\'їжджай нас.',reply:'Добре, малий. Пильнуй отару.'});
  dogs.push((()=>{ const d=makeDog('#e8dcc0',null,0); d.stay={x:CAMP.x-14,z:CAMP.z+70}; d.pos.set(d.stay.x,0,d.stay.z); return d; })());
}
