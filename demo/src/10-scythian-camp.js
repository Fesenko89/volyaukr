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
    if(kind==='spear'){ e.h.handR.add(weaponSpear(2.2,'#b9bec2',o.champ?'#e0b04a':'#c8ccd0')); const sh=shield('#b08a4a',true); sh.userData.of=e.h; if(e.h.armMount){ sh.position.set(0.06,0.27,0.18); e.h.armMount.add(sh); } else e.h.armL.add(sh); }
    if(kind==='archer'||kind==='hunter') e.h.handL.add(weaponBow(kind==='hunter'?'#6b4024':'#5a3a1e'));
    if(kind==='elder'){ const st=new T3.Mesh(new T3.CylinderGeometry(0.04,0.04,2.0,5),mat('#5a3e26')); st.position.set(0,0.2,0.15); st.userData.shaft='y'; e.h.handR.add(st); }
  }
  if(e.hostile){ e.bar=document.createElement('div'); e.bar.className='ebar'; e.bar.innerHTML='<i></i>'; e.bar.hidden=true; fxLayer.appendChild(e.bar);
    e.ind=document.createElement('div'); e.ind.className='ind'; e.ind.hidden=true; fxLayer.appendChild(e.ind); }
  if(kind==='spear'||kind==='archer'||kind==='rider'||kind==='sentry'||kind==='officer') e.ring=makeRing('#ff3a22',0.8);
  if(o.tool==='hammer'){ const hm=new T3.Group(); const hd=new T3.Mesh(new T3.CylinderGeometry(0.025,0.03,0.5,6),mat('#5a3e26')); hd.position.y=-0.18; hm.add(hd);
    const hh=new T3.Mesh(new T3.BoxGeometry(0.2,0.1,0.1),new T3.MeshStandardMaterial({color:'#4a4a4e',metalness:0.7,roughness:0.4})); hh.position.y=-0.42; hm.add(hh); hm.traverse(m=>{if(m.isMesh)m.castShadow=true;}); e.h.handR.add(hm); }
  if(o.jug){ const j=new T3.Mesh(new T3.LatheGeometry([[0,0],[0.07,0.005],[0.13,0.09],[0.16,0.18],[0.13,0.27],[0.06,0.33],[0.055,0.37],[0.08,0.4]].map(q=>new T3.Vector2(q[0],q[1])),14),mat('#a8643a')); j.material=j.material.clone(); j.material.side=T3.DoubleSide; j.rotation.x=Math.PI; j.position.set(0,-0.06,0); e.h.handL.add(j); e.potM=j; }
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
  /* the smithy: a clay hearth with a wind wall, bellows, an anvil on an oak stump, a water trough, tools on a rail, finished work on a felt, a felt roof over the fire */
  anvil(x,z){ const g=new T3.Group(), wood=mat('#5a3e26'), oak=mat('#6e4c2e'), clay=mat('#8d6a4c'), clay2=mat('#6f5139'), iron=new T3.MeshStandardMaterial({color:'#4c4e54',metalness:0.75,roughness:0.42}), steel=new T3.MeshStandardMaterial({color:'#9aa0a6',metalness:0.8,roughness:0.3}), bronze=new T3.MeshStandardMaterial({color:'#b08038',metalness:0.75,roughness:0.35}), lea=mat('#7a4a2a');
    const M=(geo,m,X,Y,Z,rx,ry,rz)=>{ const o=new T3.Mesh(geo,m); o.position.set(X,Y,Z); o.rotation.set(rx||0,ry||0,rz||0); g.add(o); return o; }, L=(q,n)=>new T3.LatheGeometry(q.map(v=>new T3.Vector2(v[0],v[1])),n||18);
    const rough=(geo,k)=>{ const p=geo.attributes.position; for(let i=0;i<p.count;i++){ const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i), w=1+k*(Math.sin(X*9+Y*7)+Math.sin(Z*11-Y*5)+Math.sin(X*4-Z*6)); p.setXYZ(i,X*w,Y,Z*w); } geo.computeVertexNormals(); return geo; };
    M(rough(L([[0.36,0],[0.34,0.1],[0.31,0.3],[0.32,0.56],[0.3,0.6],[0,0.6]],16),0.02),oak,0,0,0); for(const y of [0.14,0.47]) M(new T3.TorusGeometry(0.335,0.018,5,22),iron,0,y,0,Math.PI/2);
    { const s=new T3.Shape(); s.moveTo(-0.24,0.26); s.lineTo(0.2,0.26); s.quadraticCurveTo(0.34,0.25,0.42,0.2); s.quadraticCurveTo(0.24,0.17,0.17,0.12); s.lineTo(0.15,0.05); s.lineTo(0.2,0); s.lineTo(-0.2,0); s.lineTo(-0.15,0.06); s.lineTo(-0.16,0.14); s.lineTo(-0.24,0.18); s.closePath(); const e=new T3.ExtrudeGeometry(s,{depth:0.16,bevelEnabled:true,bevelSize:0.012,bevelThickness:0.012,bevelSegments:1}); e.translate(0,0,-0.08); M(e,iron,0,0.61,0); }
    /* hearth: the bowl, the wall against the wind, charcoal and embers */
    const hx=1.6, hz=0.8; M(rough(L([[0.84,0],[0.8,0.16],[0.72,0.42],[0.66,0.56],[0.56,0.6],[0.5,0.54],[0.42,0.47],[0,0.45]],22),0.022),clay,hx,0,hz);
    { const w=new T3.CylinderGeometry(0.74,0.8,1.02,24,4,true,-0.1,Math.PI*0.95), q=w.attributes.position; for(let i=0;i<q.count;i++) if(q.getY(i)>0.5) q.setY(i,0.5-0.07*(1+Math.sin(q.getX(i)*8+q.getZ(i)*5))-0.12*Math.abs(Math.sin(Math.atan2(q.getX(i),q.getZ(i))*0.5+0.6)));
      for(const s of [1,0.86]){ const c=M(rough(w.clone(),0.03),new T3.MeshStandardMaterial({color:s<1?'#4a372a':'#8d6a4c',roughness:1,side:T3.DoubleSide}),hx,0.51,hz,0,-0.35); c.scale.set(s,1,s); } }
    const coal=mat('#1c1714'), ember=new T3.MeshBasicMaterial({color:new T3.Color(0.95,0.17,0.02)}); for(let i=0;i<34;i++){ const a=i*2.4, r=0.46*Math.sqrt(i/34); M(new T3.DodecahedronGeometry(rand(0.05,0.09),0),i%3?coal:ember,hx+Math.sin(a)*r,0.5+rand(0,0.05),hz+Math.cos(a)*r,rand(0,3),rand(0,3)); }
    for(let i=0;i<9;i++) M(new T3.DodecahedronGeometry(rand(0.12,0.2),0),mat('#857a6a'),hx+Math.sin(i*0.7)*0.9,0.07,hz+Math.cos(i*0.7)*0.9,rand(0,3),rand(0,3));
    /* the blast pipe and the stand of the bellows; the bags themselves are made in 54-camp-life.js, they breathe */
    M(new T3.CylinderGeometry(0.05,0.09,0.75,10),clay2,hx+1.02,0.36,hz,0,0,Math.PI/2-0.22); M(new T3.BoxGeometry(0.5,0.1,0.62),oak,hx+1.52,0.12,hz);
    /* charcoal heap and basket */
    for(let i=0;i<26;i++){ const a=i*2.4, r=0.42*Math.sqrt(i/26); M(new T3.DodecahedronGeometry(rand(0.05,0.1),0),coal,hx+0.1+Math.sin(a)*r,0.05+0.16*(1-r/0.42),hz+1.35+Math.cos(a)*r,rand(0,3),rand(0,3)); }
    /* water trough hollowed from a log */
    { const s=new T3.Shape(); s.absarc(0,0.27,0.27,Math.PI,TAU,false); s.lineTo(0.2,0.27); s.absarc(0,0.27,0.2,0,Math.PI,true); s.closePath(); const e=new T3.ExtrudeGeometry(s,{depth:1.2,bevelEnabled:false,curveSegments:10}); e.translate(0,0.06,-0.6); M(e,oak,-0.85,0,0.75,0,0.25);
      const cap=new T3.Shape(); cap.absarc(0,0.27,0.26,Math.PI,TAU,false); cap.closePath(); for(const q of [-0.6,0.56]){ const c=new T3.ExtrudeGeometry(cap,{depth:0.04,bevelEnabled:false}); c.translate(0,0.06,q); M(c,wood,-0.85,0,0.75,0,0.25); M(new T3.BoxGeometry(0.5,0.12,0.1),wood,-0.85+Math.sin(0.25)*q*0.6,0.05,0.75+Math.cos(0.25)*q*0.6,0,0.25); }
      M(new T3.PlaneGeometry(0.37,1.14).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:'#2e4148',metalness:0.1,roughness:0.12}),-0.85,0.27,0.75,0,0.25); }
    /* tools on a rail */
    const T=new T3.Group(); T.position.set(-0.35,0,1.95); T.rotation.y=Math.PI-0.12; g.add(T); const t=(geo,m,X,Y,Z,rx,ry,rz)=>{ const o=new T3.Mesh(geo,m); o.position.set(X,Y,Z); o.rotation.set(rx||0,ry||0,rz||0); T.add(o); return o; };
    for(const s of [-0.85,0.85]) t(new T3.CylinderGeometry(0.045,0.06,1.55,7),wood,s,0.77,0); t(new T3.CylinderGeometry(0.035,0.035,1.95,7),wood,0,1.42,0,0,0,Math.PI/2);
    const hang=(X,f)=>{ t(new T3.CylinderGeometry(0.006,0.006,0.12,4),lea,X,1.35,0.05); f(X); };
    hang(-0.65,X=>{ t(new T3.CylinderGeometry(0.016,0.02,0.44,6),oak,X,1.08,0.05); t(new T3.BoxGeometry(0.17,0.075,0.075),iron,X,0.87,0.05); }); hang(-0.4,X=>{ t(new T3.CylinderGeometry(0.014,0.016,0.36,6),oak,X,1.12,0.05); t(new T3.BoxGeometry(0.11,0.05,0.05),iron,X,0.94,0.05); });
    hang(-0.12,X=>{ for(const s of [-1,1]) t(new T3.CylinderGeometry(0.009,0.011,0.62,5),iron,X+s*0.02,1.0,0.05,0,0,s*0.07); });
    const blade=(X,l,w)=>{ const s=new T3.Shape(); s.moveTo(-w,0); s.lineTo(w,0); s.lineTo(w*0.8,-l*0.8); s.lineTo(0,-l); s.lineTo(-w*0.8,-l*0.8); s.closePath(); const e=new T3.ExtrudeGeometry(s,{depth:0.008,bevelEnabled:false}); t(e,steel,X,1.16,0.045); t(new T3.BoxGeometry(w*4.4,0.035,0.035),bronze,X,1.17,0.05); t(new T3.CylinderGeometry(0.015,0.015,0.11,6),lea,X,1.24,0.05); t(new T3.BoxGeometry(w*3.6,0.03,0.03),bronze,X,1.3,0.05); }; blade(0.2,0.42,0.028); blade(0.46,0.36,0.026); blade(0.68,0.56,0.03);
    /* finished work laid out on a felt: arrowheads, spearheads */
    M(new T3.BoxGeometry(1.0,0.34,0.5),oak,-1.55,0.17,-0.35,0,0.5); M(new T3.BoxGeometry(0.92,0.02,0.44),mat('#7a2a20'),-1.55,0.35,-0.35,0,0.5); for(let i=0;i<14;i++){ const u=(i%7)*0.12-0.36, v=((i/7)|0)*0.11-0.1, c=Math.cos(0.5), s=Math.sin(0.5); M(new T3.ConeGeometry(0.016,0.075,3),bronze,-1.55+u*c+v*s,0.372,-0.35-u*s+v*c,Math.PI/2,0.5); }
    for(let i=0;i<3;i++){ const v=0.1+i*0.045; M(new T3.ConeGeometry(0.024,0.26,4),steel,-1.55+(-0.1+i*0.2)*0.88+0.15*0.48,0.375,-0.35-(-0.1+i*0.2)*0.48+0.15*0.88,Math.PI/2,0.5); }
    /* the roof: felt on poles, the high side to the anvil */
    const P0=[[1.0,2.7,-0.85],[3.75,2.05,-0.85],[1.0,2.7,2.45],[3.75,2.05,2.45]]; for(const q of P0) M(new T3.CylinderGeometry(0.045,0.06,q[1],7),wood,q[0],q[1]/2,q[2]); g.add(poleAB(new V(...P0[0]),new V(...P0[1]),0.035,wood)); g.add(poleAB(new V(...P0[2]),new V(...P0[3]),0.035,wood)); g.add(poleAB(new V(...P0[0]),new V(...P0[2]),0.035,wood)); g.add(poleAB(new V(...P0[1]),new V(...P0[3]),0.035,wood));
    { const n=12, geo=new T3.PlaneGeometry(3.3,3.8,n,n).rotateX(-Math.PI/2), p=geo.attributes.position; for(let i=0;i<p.count;i++){ const X=p.getX(i), Z=p.getZ(i), u=(X+1.65)/3.3, v=(Z+1.9)/3.8; p.setY(i,lerp(2.86,1.98,u)-0.17*Math.sin(Math.PI*clamp(u,0,1))*Math.sin(Math.PI*v)-(Math.max(0,Math.abs(v-0.5)-0.43)*2.4)+0.015*Math.sin(X*9+Z*4)); } geo.computeVertexNormals(); M(geo,new T3.MeshStandardMaterial({color:'#a8977a',map:feltTex(),roughness:1,side:T3.DoubleSide}),2.4,0,0.8); }
    g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}}); g.position.set(x,groundH(x,z),z); scene.add(g); obstacles.push({x,z,r:0.6},{x:x+1.6,z:z+0.8,r:0.9},{x:x+3.1,z:z+0.8,r:0.35},{x:x-0.85,z:z+0.75,r:0.55},{x:x-0.35,z:z+1.95,r:0.6},{x:x-1.55,z:z-0.35,r:0.6}); for(const q of P0) obstacles.push({x:x+q[0],z:z+q[2],r:0.12}); },
  rack(x,z){ const g=new T3.Group(); const w=mat('#5a3e26');
    [-1.2,1.2].forEach(dx=>{ const p=new T3.Mesh(new T3.CylinderGeometry(0.05,0.05,2.2,5),w); p.position.set(dx,1.1,0); g.add(p); });
    const bar=new T3.Mesh(new T3.CylinderGeometry(0.04,0.04,2.6,5).rotateZ(Math.PI/2),w); bar.position.y=2.1; g.add(bar);
    ['#c09a68','#94704c'].forEach((c,i)=>{ const h=new T3.Mesh(hideGeo(),new T3.MeshStandardMaterial({color:c,map:hideTex(),side:T3.DoubleSide,roughness:1})); h.scale.set(0.92,0.98,1); h.position.set(i?0.57:-0.57,1.42,0.02); h.rotation.z=i?0.06:-0.05; g.add(h); for(const sx of [-0.27,0,0.27]) g.add(poleAB(new V((i?0.57:-0.57)+sx,1.98,0.02),new V((i?0.57:-0.57)+sx,2.12,0),0.008,mat('#c8b48a'))); });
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
/* the herdsmen's dogs: models/dog.glb, made by tools/look/dog.py; the coat's pattern is in the points, the colour is the dog's own */
const DOGLOD=[], DOG_FACE={m:null};
/* the long coat of a herdsman's dog lies in locks: each grows from the ridge backwards and down, covers the root of the next one and ends in a point.
   dogLock gives x: how high this lock stands here (root to tip), y: its own shade, z: how near the middle of the lock */
const DOG_LOCK=`vec3 dogLock(vec3 P,vec3 N,float across,float along){ const vec3 L=vec3(0.0,0.59,-0.807), C=vec3(0.0,0.807,0.59); vec2 a=vec2(P.x,dot(P,C)), n=vec2(N.x,dot(N,C)); float l=dot(P,L); n/=max(length(n),0.3); vec2 t=vec2(-n.y,n.x); a+=t*0.00045*sin(l*900.0+a.x*700.0); a*=across; vec2 c=floor(a), f=fract(a)-0.5; float h=fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453), u=l*along+h*7.0, k=floor(u), v=fract(u), h2=fract(sin(k*17.3+h*91.7)*24634.6); float d=abs(dot(f,t))+0.25*(1.0-min(1.0,length(n))); return vec3(smoothstep(0.0,0.45,v)*(1.0-0.55*smoothstep(0.62,1.0,v)),h2,1.0-2.0*d); }\n`;
function dogCoat(color){ const c=new T3.Color(color), y=(c.r+c.g+c.b)/3; c.lerp(new T3.Color(y*0.98,y*1.02,y*0.85),0.28).multiplyScalar(1.7); c.r=c.r*0.86+0.020; c.g+=0.019; c.b+=0.016; const m=new T3.MeshStandardMaterial({vertexColors:true,side:T3.DoubleSide,color:c}); furry(m,2600,0); const prev=m.onBeforeCompile; m.onBeforeCompile=function(sh,r){ prev.call(this,sh,r); sh.fragmentShader=DOG_LOCK+sh.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n { float w=1.0-smoothstep(0.25,0.9,length(fwidth(vFP))*1500.0); vec3 q=dogLock(vFP,normalize(vFN),1500.0,420.0); diffuseColor.rgb*=mix(1.0,(0.72+0.42*q.x)*(0.86+0.28*q.y)*(0.80+0.30*q.z),w); }'); }; m.customProgramCacheKey=()=>'dogcoat'; return m; }
/* hair on the dogs near the eye: thin skins of the same coat one above another, each keeping only the hairs that reach that high; the hair lies back and hangs */
const DOG_SHELLS=LITE?0:7;
function dogHair(color,k){ const m=dogCoat(color), t=(k+1)/DOG_SHELLS, prev=m.onBeforeCompile; m.side=T3.FrontSide; m.onBeforeCompile=function(sh,r){ prev.call(this,sh,r); sh.uniforms.uShell={value:t};
    sh.vertexShader='uniform float uShell; varying float vLen;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vLen=color.a; { vec3 lay=vec3(0.0,0.55,-0.75); lay-=normal*min(0.0,dot(lay,normal)); transformed+=normal*0.00010+(normal*uShell*0.85+lay*uShell*uShell*1.35)*0.00125*color.a; }');
    sh.fragmentShader='uniform float uShell; varying float vLen;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n { vec3 N=normalize(vFN), A=dogLock(vFP,N,1500.0,420.0), B=dogLock(vFP,N,6200.0,900.0); float top=0.30+0.62*A.x*(0.55+0.45*A.z)+0.22*(B.y-0.5); if(vLen<0.17||top<uShell||B.z<uShell*0.75-0.05) discard; diffuseColor.rgb*=0.70+0.42*uShell+0.16*(B.y-0.5); }'); };
  m.customProgramCacheKey=()=>'doghair'; return m; }
function makeDogSK(color,follow,off){
  const g=new T3.Group(), model=T3.SkeletonUtils.clone(ANIM.dog.scene); model.scale.setScalar(0.30); g.add(model);
  if(!DOG_FACE.m) DOG_FACE.m=new T3.MeshStandardMaterial({vertexColors:true,roughness:0.28}); const coat=dogCoat(color), hi=[], lo=[], rest=[];
  model.traverse(o=>{ if(!o.isSkinnedMesh) return; o.skeleton.pose(); for(let p=o;p&&p!==model;p=p.parent) if(/^dog(Hi|Lo)$/.test(p.name)) (p.name==='dogHi'?hi:lo).push(o); o.material=o.material.name==='Coat'?coat:DOG_FACE.m; o.castShadow=o.material===coat; o.receiveShadow=true; if(!o.geometry._big){ o.geometry.computeBoundingSphere(); o.geometry.boundingSphere.radius*=1.5; o.geometry._big=true; } });
  model.traverse(o=>{ if(o.isBone&&/^Tail\d/.test(o.name)) rest.push([o,o.quaternion.clone()]); }); const hair=[]; for(const o of lo) if(o.material===coat) for(let k=0;k<DOG_SHELLS;k++){ const q=new T3.SkinnedMesh(o.geometry,dogHair(color,k)); q.bind(o.skeleton,o.bindMatrix); q.position.copy(o.position); q.quaternion.copy(o.quaternion); q.scale.copy(o.scale); q.receiveShadow=true; q.visible=false; o.parent.add(q); hair.push(q); }
  for(const o of hi) o.visible=false; DOGLOD.push({g,hi,lo,hair,far:true,h:false});
  scene.add(g);
  const mixer=new T3.AnimationMixer(model), play=makePlayer(mixer,clipsOf(ANIM.dog)); play('Idle',0);
  const pos=new V(CAMP.x+rand(-6,6),0,CAMP.z+rand(-6,6));
  return {skel:true,g,mixer,play,follow,off,pos,phase:0,facing:rand(0,TAU),wander:{x:pos.x,z:pos.z},t:0,legs:[],tail:new T3.Object3D(),rest};
}
function dogLod(){ for(const d of DOGLOD){ const q=d.g.visible?d.g.position.distanceTo(camera.position):1e9, far=q>(d.far?11:13), near=q<(d.h?12:11); if(far!==d.far){ d.far=far; for(const o of d.hi) o.visible=!far; for(const o of d.lo) o.visible=far; } if(near!==d.h){ d.h=near; for(const o of d.hair) o.visible=near; } } }
const cats=[];
function makeCat(x,y,z,face,color){ const c=faunaCat(x,y,z,face,color); if(c){ if(!color) c.g.position.y+=0.12; cats.push(c); } return c; }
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
function updateDogs(dt){ dogLod();
  for(const c of cats) c.mixer.update(dt*c.ts);
  for(const d of dogs){
    let tx,tz;
    if(d.act){ tx=d.pos.x; tz=d.pos.z; }   /* he is being stroked or fed: he stays where he is */
    else if(d.chase>0){ d.chase-=dt; tx=P.pos.x+Math.cos(P.heading)*2.5; tz=P.pos.z-Math.sin(P.heading)*2.5; }
    else if(d.follow){ const f=d.follow; tx=f.pos.x-Math.sin(f.facing)*d.off; tz=f.pos.z-Math.cos(f.facing)*d.off; }
    else if(d.stay){ tx=d.stay.x; tz=d.stay.z; }
    else { d.t-=dt; if(d.t<=0){ d.t=rand(2,5); d.wander={x:CAMP.x+rand(-10,10),z:CAMP.z+rand(-10,10)}; } tx=d.wander.x; tz=d.wander.z; }
    const dx=tx-d.pos.x, dz=tz-d.pos.z, l=Math.hypot(dx,dz); let sp=0;
    if(l>0.4){ sp=Math.min(l*2,d.chase>0?11:d.follow?4.5:2.2); d.pos.x+=dx/l*sp*dt; d.pos.z+=dz/l*sp*dt; d.facing=turnTo(d.facing,Math.atan2(dx,dz),6*dt); }
    if(d.skel){ d.play(d.act?d.act:d.barkT>0?'Attack':sp<0.25?(d.lie?'Idle_2_HeadLow':(d.idleAnim||'Idle')):sp<2.4?'Walk':'Gallop'); if(d.barkT>0) d.barkT-=dt; d.mixer.update(dt*(sp<0.25?1:sp<2.4?clamp(sp/1.4,0.6,1.8):clamp(sp/4,0.7,1.5))); d.g.position.set(d.pos.x,groundH(d.pos.x,d.pos.z),d.pos.z); d.g.rotation.y=d.facing; continue; }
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
const YURTS=[], Y_HALF=8.6, Y_TOP=1.6, Y_WALL=7.6, Y_RAMP=5.8, Y_GAP=0.17, Y_WH=3.1, Y_CR=0.95;
const yRoofH=Y=>Y.kind==='elder'?4.3:3.8;
// height of the roof felt above the platform at the distance r from the middle of the house
const Y_PROF=RH=>[[Y_WALL+0.35,-0.25],[Y_WALL*0.82,RH*0.25],[Y_WALL*0.58,RH*0.5],[Y_WALL*0.34,RH*0.74],[Y_CR+0.08,RH-0.04],[Y_CR,RH]];
function yRoofY(Y,r){ const p=Y_PROF(yRoofH(Y)); for(let i=0;i<p.length-1;i++) if(r>=p[i+1][0]) return Y_WH+lerp(p[i][1],p[i+1][1],clamp((p[i][0]-r)/(p[i][0]-p[i+1][0]),0,1)); return Y_WH+yRoofH(Y); }
function yLocal(Y,x,z){ const dx=x-Y.x, dz=z-Y.z, c=Math.cos(Y.f), s=Math.sin(Y.f); return {lx:dx*c-dz*s, lz:dx*s+dz*c}; }
function yWorld(Y,lx,lz){ const c=Math.cos(Y.f), s=Math.sin(Y.f); return {x:Y.x+lx*c+lz*s, z:Y.z-lx*s+lz*c}; }
function floorAt(x,z){ let h=groundH(x,z);
  for(const Y of YURTS){ if(Math.abs(x-Y.x)>17||Math.abs(z-Y.z)>17) continue; const l=yLocal(Y,x,z);
    if(Math.abs(l.lx)<Y_HALF&&Math.abs(l.lz)<Y_HALF) h=Math.max(h,Y.top);
    else if(Math.abs(l.lx)<1.35&&l.lz>=Y_HALF&&l.lz<Y_HALF+Y_RAMP) h=Math.max(h,Y.base+Y_TOP*(1-(l.lz-Y_HALF)/Y_RAMP)); }
  return kibFloor(x,z,h); }
function yurtCollide(pos,y){
  for(const Y of YURTS){ if(Math.abs(pos.x-Y.x)>17||Math.abs(pos.z-Y.z)>17) continue; const l=yLocal(Y,pos.x,pos.z); let ch=false;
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
  add(tb,2.6,0,-2.3);
  const amph=new T3.Mesh(new T3.LatheGeometry([[0,0],[0.08,0.02],[0.14,0.15],[0.3,0.5],[0.32,0.75],[0.22,1.0],[0.09,1.15],[0.08,1.35],[0.12,1.4],[0,1.4]].map(q=>new T3.Vector2(q[0],q[1])),18),mat('#b8643a')); amph.scale.setScalar(0.7); add(amph,-R0*0.7,0,-R0*0.35);
  const amph2=amph.clone(); amph2.rotation.z=0.25; add(amph2,-R0*0.62,0,-R0*0.5);
  const sd=new T3.Group(); const st=new T3.Mesh(new T3.BoxGeometry(0.15,0.8,0.9),wood); st.position.y=0.4; sd.add(st); const sa=new T3.Mesh(new T3.CylinderGeometry(0.45,0.45,0.9,10,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateY(Math.PI/2),mat('#7a3a24')); sa.position.y=0.8; sd.add(sa);
  const ph=new T3.Mesh(new T3.CylinderGeometry(0.14,0.14,0.03,12).rotateZ(Math.PI/2),gold); ph.position.set(0.45,0.75,0); sd.add(ph); add(sd,R0*0.72,0,R0*0.15,0.4);
  // weapons and harness hang on the lattice wall
  const wb=weaponBow('#9a6434'); wb.scale.setScalar(1.4); const wa=-2.0; wb.position.set(Math.sin(wa)*(R0-0.22),T+1.55,Math.cos(wa)*(R0-0.22)); wb.rotation.set(0,wa+Math.PI/2,0); g.add(wb);
  const gor=new T3.Mesh(new T3.BoxGeometry(0.34,0.85,0.1),mat('#7a2a1c')); const ga=-2.55; gor.position.set(Math.sin(ga)*(R0-0.12),T+1.55,Math.cos(ga)*(R0-0.12)); gor.rotation.y=ga; g.add(gor);
  const shd=new T3.Mesh(new T3.CylinderGeometry(0.55,0.55,0.08,14).rotateX(Math.PI/2),mat('#8a6a3a')); const sa2=2.4; shd.position.set(Math.sin(sa2)*(R0-0.15),T+1.5,Math.cos(sa2)*(R0-0.15)); shd.rotation.y=sa2; g.add(shd);
  const boss=new T3.Mesh(new T3.SphereGeometry(0.12,8,6),gold); boss.position.copy(shd.position).multiplyScalar(0.985); boss.position.y=T+1.5; g.add(boss);
  for(let i=0;i<2;i++){ const sp=weaponSpear(2.3,'#b9bec2'); const a=2.7+i*0.12; sp.position.set(Math.sin(a)*(R0-0.25),T+0.1,Math.cos(a)*(R0-0.25)); sp.rotation.z=0.12; g.add(sp); }
  if(kind==='seer'){ for(let i=0;i<6;i++){ const a=-1+i*0.35; const hb=new T3.Mesh(new T3.ConeGeometry(0.14,0.5,5),mat(['#7a8a4a','#a89a5a','#6a5a3a'][i%3])); hb.rotation.x=Math.PI; hb.position.set(Math.sin(a+Math.PI)*(R0-0.5),T+Y_WH-0.4,Math.cos(a+Math.PI)*(R0-0.5)); g.add(hb); }
    const sk=new T3.Mesh(new T3.IcosahedronGeometry(0.22,0),mat('#e2d8c0')); sk.scale.set(1,0.8,1.3); add(sk,1.4,0.2,-2.6); }
  if(kind==='elder'){ const thr=new T3.Mesh(new T3.BoxGeometry(2.2,0.3,1.4),mat('#5a2a1c')); add(thr,0,0.15,-5.6); const pelt=new T3.Mesh(new T3.PlaneGeometry(2.0,1.3).rotateX(-Math.PI/2),mat('#c9a06a')); add(pelt,0,0.025,-2.8); }
}
/* ---- historical wagon-houses (kibitkas): felt over a lattice frame, conical roof with a smoke hole, solid plank wheels ---- */
const TEXC={};
function feltTex(){ return clothTex(); }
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
let _bigWheel=null;
function solidWheel(r,w){ if(!_bigWheel) _bigWheel=wheelKit().geo(); const m=new T3.Mesh(_bigWheel,wagonMats().wood); m.scale.set(w/0.15*0.8,r/0.72,r/0.72); return m; }
// a pole from a to b
function poleAB(a,b,r,m){ const d=new V().subVectors(b,a), L=d.length(); const p=new T3.Mesh(new T3.CylinderGeometry(r,r,L,5),m); p.position.copy(a).addScaledVector(d,0.5); p.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize()); return p; }
function bigYurt(x,z,face,felt,bandBg,opts){
  opts=opts||{}; const base=groundH(x,z), Y={x,z,f:face,base,top:base+Y_TOP,hearth:!!opts.hearth,kind:opts.kind||'family',parts:[]}; YURTS.push(Y);
  const chief=opts.kind==='elder';
  const g=new T3.Group(), wood=mat('#5e4026'), dark=mat('#3a281a'), rope=mat('#4a3a28');
  const ft=feltTex().clone(); ft.needsUpdate=true; ft.repeat.set(9,1);
  const fm=new T3.MeshStandardMaterial({color:felt,map:ft,roughness:0.78,side:T3.DoubleSide});
  // platform: plank deck on a frame of beams, axles, solid wheels (six under the chief's house, four under the others)
  const dt=deckTex().clone(); dt.needsUpdate=true; dt.repeat.set(3,3);
  const pl=new T3.Mesh(new T3.BoxGeometry(Y_HALF*2,0.3,Y_HALF*2),[wood,wood,new T3.MeshStandardMaterial({map:dt,roughness:0.95}),wood,wood,wood]); pl.position.y=Y_TOP-0.15; g.add(pl);
  for(const s of [-1,1]){ const bm=new T3.Mesh(new T3.BoxGeometry(0.34,0.34,Y_HALF*2+0.6),dark); bm.position.set(s*(Y_HALF-0.6),Y_TOP-0.45,0); g.add(bm); }
  const wz=chief?[-5.8,0,5.8]:[-5.2,5.2], WR=1.3;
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
  const y0=Y_TOP+Y_WH, RH=yRoofH(Y), CR=Y_CR;
  const prof=Y_PROF(RH).map(q=>new T3.Vector2(q[0],q[1]));
  const rt=feltTex().clone(); rt.needsUpdate=true; rt.repeat.set(8,1.4);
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
  // a pile carpet in the manner of Pazyryk: a border of riders' lozenges, a frieze of deer, a field of crosses
  const cTex=TEXC.carpet||(TEXC.carpet=canvasTex(1024,1024,(c,w,h)=>{ const m=w/2; c.fillStyle='#7c2218'; c.fillRect(0,0,w,h); const ringAt=(r,wd,col)=>{ c.strokeStyle=col; c.lineWidth=wd; c.beginPath(); c.arc(m,m,r,0,TAU); c.stroke(); };
    ringAt(470,52,'#2a1a14'); ringAt(441,6,'#dca744'); ringAt(499,6,'#dca744'); for(let i=0;i<64;i++){ const a=i/64*TAU; c.save(); c.translate(m+Math.cos(a)*470,m+Math.sin(a)*470); c.rotate(a); c.fillStyle=i%2?'#c9b48a':'#a8402c'; c.beginPath(); c.moveTo(-18,0); c.lineTo(0,-15); c.lineTo(18,0); c.lineTo(0,15); c.fill(); c.restore(); }
    ringAt(392,70,'#a5653a'); for(let i=0;i<36;i++){ const a=i/36*TAU; c.save(); c.translate(m+Math.cos(a)*392,m+Math.sin(a)*392); c.rotate(a+Math.PI/2); c.fillStyle='#ead9b4'; c.strokeStyle='#ead9b4'; c.lineWidth=4; c.beginPath(); c.ellipse(0,4,19,8,0,0,TAU); c.fill(); c.beginPath(); c.ellipse(22,-8,8,5,-0.5,0,TAU); c.fill(); for(const q of [-13,-6,9,15]){ c.beginPath(); c.moveTo(q,8); c.lineTo(q+3,24); c.stroke(); } c.beginPath(); c.moveTo(20,-12); c.quadraticCurveTo(4,-32,-16,-20); c.stroke(); c.restore(); }
    ringAt(350,8,'#dca744'); ringAt(334,14,'#2c3f58'); c.save(); c.beginPath(); c.arc(m,m,324,0,TAU); c.clip(); for(let y=-6;y<=6;y++) for(let x=-6;x<=6;x++){ const px=m+x*66+(y%2?33:0), py=m+y*58; c.fillStyle='#5c160f'; c.fillRect(px-25,py-23,50,46); c.fillStyle='#dca744'; c.fillRect(px-3,py-18,6,36); c.fillRect(px-18,py-3,36,6); c.fillStyle='#ead9b4'; for(const q of [[-11,-11],[11,-11],[-11,11],[11,11]]) c.fillRect(px+q[0]-4,py+q[1]-4,8,8); } c.restore();
    for(let i=0;i<26000;i++){ c.fillStyle=Math.random()<0.5?'rgba(20,8,4,.10)':'rgba(255,220,180,.07)'; c.fillRect(Math.random()*w,Math.random()*h,1.5,5); } }));
  const carpet=new T3.Mesh(new T3.CircleGeometry(Y_WALL-0.2,32).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({map:cTex,roughness:1})); carpet.position.y=Y_TOP+0.01; g.add(carpet);
  const curtain=(x1,z1,x2,z2)=>{ const L=Math.hypot(x2-x1,z2-z1), H=2.4; const ct=feltTex().clone(); ct.needsUpdate=true; ct.repeat.set(L/2,1);
    const c=new T3.Mesh(new T3.PlaneGeometry(L,H),new T3.MeshStandardMaterial({color:bandBg==='#2a1c16'?'#8a3a24':'#9a4a2a',map:ct,roughness:0.9,side:T3.DoubleSide})); c.position.set((x1+x2)/2,Y_TOP+H/2+0.02,(z1+z2)/2); c.rotation.y=Math.atan2(-(z2-z1),x2-x1); g.add(c);
    const bar=poleAB(new V(x1,Y_TOP+H+0.12,z1),new V(x2,Y_TOP+H+0.12,z2),0.05,wood); g.add(bar);
    const trim=new T3.Mesh(new T3.PlaneGeometry(L,0.22),new T3.MeshStandardMaterial({map:t,roughness:0.9,side:T3.DoubleSide})); trim.position.set(c.position.x,Y_TOP+H-0.15,c.position.z); trim.rotation.y=c.rotation.y; g.add(trim);
    Y.parts.push([x1,z1,x2,z2]); };
  const bz=-4.4, wx=Math.sqrt(Y_WALL*Y_WALL-bz*bz)-0.15; curtain(-wx,bz,-1.15,bz); curtain(1.15,bz,wx,bz);
  if(chief){ curtain(-4.6,bz,-4.6,-2.6); curtain(-4.6,-1.2,-4.6,0.6); }
  // hides and leather bags hung on the lattice, chests
  for(let i=0;i<3;i++){ const hide=new T3.Mesh(hideGeo().rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:['#a8865a','#8a6844','#d9c4a0'][i],map:hideTex(),roughness:1})); hide.scale.set(1.5,1,1.3); hide.position.set(-1.6+i*1.6,Y_TOP+0.025,1.9+(i%2)*0.5); hide.rotation.y=rand(-0.5,0.5); g.add(hide); }
  for(let i=0;i<7;i++){ const a=-1.9+i*0.55+(i>3?0.9:0); const bag=new T3.Mesh(new T3.SphereGeometry(0.3,8,6),mat(['#7a4a2a','#5a3a22','#8a5a32'][i%3])); bag.scale.set(1,1.35,0.7); bag.position.set(Math.sin(a+Math.PI)*(Y_WALL-0.32),Y_TOP+1.25+(i%2)*0.3,Math.cos(a+Math.PI)*(Y_WALL-0.32)); bag.rotation.y=a; g.add(bag);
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
function animalFeltTex(bg,fg,fg2,K){ K=K||1; return canvasTex(1024*K,128*K,(x,w,h)=>{ x.scale(K,K); w/=K; h/=K; x.lineCap=x.lineJoin='round';
  // a felt frieze in the Scythian animal style (after the Pazyryk felts, the Kelermes and Kostromska golds): stags with folded legs and antlers
  // that run back in curls, a griffin, a panther. Every figure is cut from felt, edged with a dark cord and marked with a comma on shoulder and haunch
  const dk='rgba(24,10,6,.78)'; x.fillStyle=bg; x.fillRect(0,0,w,h);
  const spline=(p,closed)=>{ const n=p.length, at=i=>p[closed?(i+n)%n:clamp(i,0,n-1)]; x.beginPath(); x.moveTo(p[0][0],p[0][1]); for(let i=0;i<(closed?n:n-1);i++){ const a=at(i-1), b=at(i), c=at(i+1), d=at(i+2); x.bezierCurveTo(b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6,c[0],c[1]); } if(closed) x.closePath(); };
  // shape: {o: outline points, l: [[points,width],…]} drawn first as cord, then as felt
  const figure=(ox,oy,sx,k,col,S)=>{ x.save(); x.translate(ox,oy); x.scale(sx*k,k); for(const pass of [0,1]){ x.strokeStyle=x.fillStyle=pass?col:dk; const g=pass?0:3.4; for(const q of S.l){ spline(q[0]); x.lineWidth=q[1]+g; x.stroke(); } if(S.o){ spline(S.o,true); x.lineWidth=pass?0.6:g; x.stroke(); x.fill(); } }
    x.strokeStyle=bg; x.fillStyle=bg; for(const q of S.cut||[]){ spline(q[0]); x.lineWidth=q[1]; x.stroke(); } if(S.eye){ x.beginPath(); x.arc(S.eye[0],S.eye[1],1.9,0,TAU); x.fill(); } x.restore(); };
  const hook=(a,b,r)=>[[a+r*1.5,b+r*1.6],[a+r*0.9,b-r*0.3],[a-r*0.1,b-r],[a-r*0.95,b-r*0.2],[a-r*0.35,b+r*0.55],[a+r*0.15,b+r*0.05]];
  const STAG={o:[[66,-27],[56,-37],[47,-40],[34,-28],[22,-15],[2,-12],[-24,-13],[-44,-11],[-53,-2],[-50,10],[-36,15],[-14,8],[8,11],[24,13],[35,3],[43,-15],[54,-21],[64,-23]],
    l:[[[[-42,6],[-37,18],[-24,24],[-6,23],[4,19]],5.5],[[[24,6],[33,17],[22,25],[4,27],[-8,26]],5.5],[[[-51,-6],[-59,-11]],4],[[[46,-39],[41,-48]],4],[[[48,-38],[34,-40],[14,-34],[-10,-29],[-34,-27],[-54,-30]],4.2],[hook(24,-46,7),3.6],[hook(5,-43,7),3.6],[hook(-14,-39,7),3.6],[hook(-33,-37,7),3.6],[hook(-52,-37,6),3.6],[[[52,-38],[58,-46],[66,-47]],3.4]],
    cut:[[[[27,4],[18,4],[15,-4],[21,-9],[27,-5]],2.6],[[[-32,8],[-42,6],[-44,-3],[-37,-7],[-31,-3]],2.6],[[[4,-3],[0,3]],2.2],[[[-7,-4],[-11,3]],2.2]], eye:[53,-31]};
  const GRIF={o:[[58,-22],[52,-33],[42,-36],[33,-28],[24,-16],[2,-11],[-26,-11],[-44,-8],[-50,4],[-42,12],[-20,5],[6,8],[24,10],[36,0],[43,-15],[50,-19],[55,-15]],
    l:[[[[-44,6],[-36,17],[-44,27],[-36,28]],6],[[[-34,7],[-22,18],[-26,27],[-18,28]],5],[[[26,6],[36,16],[32,27],[41,28]],5.5],[[[16,6],[14,18],[8,27],[16,28]],5],[[[-49,-4],[-60,-14],[-56,-28],[-47,-27]],3.6],[[[41,-35],[36,-47],[30,-45]],4],[[[14,-9],[6,-28],[-14,-41],[-36,-42]],6],[[[8,-8],[-4,-24],[-22,-32],[-42,-32]],5.5],[[[0,-8],[-12,-19],[-28,-23],[-45,-22]],5]],
    cut:[[[[26,3],[18,2],[17,-5],[23,-8]],2.4],[[[-34,5],[-42,3],[-42,-4],[-35,-5]],2.4],[[[46,-22],[52,-24]],1.6]], eye:[46,-28]};
  const PAN={o:[[60,-10],[56,-22],[44,-27],[30,-20],[10,-14],[-18,-14],[-40,-12],[-49,-2],[-44,10],[-24,6],[4,8],[24,11],[36,2],[48,0]],
    l:[[[[-42,4],[-32,14],[-38,24],[-28,26]],7],[[[-30,6],[-16,14],[-18,24],[-8,26]],6],[[[28,4],[42,12],[44,22],[54,23]],7],[[[18,6],[20,17],[14,25],[24,26]],6],[[[-47,-4],[-60,-8],[-66,-22],[-56,-30],[-50,-23]],4.4],[[[42,-25],[38,-33],[45,-33]],4]],
    cut:[[[[28,4],[19,3],[17,-6],[24,-10],[29,-6]],2.6],[[[-31,5],[-41,3],[-42,-5],[-35,-8],[-30,-4]],2.6],[[[50,-8],[57,-8]],1.6],[[[8,-6],[6,0]],2.4],[[[-4,-7],[-7,-1]],2.4],[[[-16,-7],[-19,-1]],2.4]], eye:[50,-18]};
  // the border: a cord, then a row of running hooks
  for(const [y,d] of [[5,1],[h-5,-1]]){ x.strokeStyle=fg2; x.lineWidth=2.6; x.beginPath(); x.moveTo(0,y); x.lineTo(w,y); x.stroke(); x.lineWidth=2.4; for(let a=0;a<w;a+=16){ x.beginPath(); x.moveTo(a,y+d*1.5); x.quadraticCurveTo(a+5,y+d*10,a+11,y+d*8.5); x.quadraticCurveTo(a+14,y+d*4.5,a+9,y+d*4.5); x.stroke(); } }
  const row=[[STAG,fg],[GRIF,fg2],[STAG,fg],[PAN,fg2],[STAG,fg],[GRIF,fg2],[PAN,fg]], st=w/row.length; row.forEach((q,i)=>figure(st*(i+0.5)-2,68,1,0.86,q[1],q[0]));
  for(let i=0;i<row.length;i++){ const a=i*st, b=66; for(const X of [a,a+w]){ x.fillStyle=dk; x.beginPath(); x.moveTo(X,b-20); x.lineTo(X+7,b); x.lineTo(X,b+20); x.lineTo(X-7,b); x.fill(); x.fillStyle='#8a3a24'; x.beginPath(); x.moveTo(X,b-15); x.lineTo(X+4.6,b); x.lineTo(X,b+15); x.lineTo(X-4.6,b); x.fill(); } } }); }
function buildWagenburg(R,gaps){
  const spots=[]; let a=0;
  while(a<TAU-0.01){ const six=Math.random()<0.4, L=six?6.5:5.0, WS=1.3, da=(L*WS+1.5)/R; const mid=a+da/2;
    if(!gaps.some(g=>Math.abs(angDiff(mid,g[0]))<g[1]+da*0.5)){ const r=Math.random(); spots.push({a:mid,L,six,ws:WS,ring:true,type:r<0.4?'arch':r<0.7?'dome':'house',band:Math.random()<0.6,light:Math.random()<0.4,x:CAMP.x+Math.sin(mid)*R,z:CAMP.z+Math.cos(mid)*R,rot:mid+Math.PI/2+rand(-0.04,0.04)}); }
    a+=da; }
  wagonHomes(spots);
  // the gaps between wagons are stuffed with thorn and brushwood: a rampart riders cannot break through
  const brush=[]; const o=new T3.Object3D();
  for(let i=0;i<spots.length;i++){ const A=spots[i], B=spots[(i+1)%spots.length]; if(angDiff(A.a,B.a)>(A.L+B.L)*1.3/R+0.05) continue;
    const ea=A.a+(A.L*1.3/2-0.3)/R, eb=B.a-(B.L*1.3/2-0.3)/R; const x1=CAMP.x+Math.sin(ea)*R, z1=CAMP.z+Math.cos(ea)*R, x2=CAMP.x+Math.sin(eb)*R, z2=CAMP.z+Math.cos(eb)*R;
    for(const t of [0.12,0.5,0.88]){ const bx=lerp(x1,x2,t)+rand(-0.3,0.3), bz=lerp(z1,z2,t)+rand(-0.3,0.3), sc=rand(0.9,1.35); o.position.set(bx,groundH(bx,bz)-0.05,bz); o.rotation.set(0,rand(0,TAU),0); o.scale.set(sc,sc*rand(0.85,1.15),sc); o.updateMatrix(); brush.push({m:o.matrix.clone(),c:new T3.Color().setHSL(rand(0.07,0.12),rand(0.15,0.3),rand(0.55,0.8))}); }
    obstacles.push({x:(x1+x2)/2,z:(z1+z2)/2,r:Math.max(1.2,Math.hypot(x2-x1,z2-z1)*0.55)}); }
  const brushGeo=(function(){ const pos=[], nrm=[]; const m=new T3.Matrix4(), q=new T3.Quaternion(), e=new T3.Euler();
    for(let i=0;i<64;i++){ const L=rand(0.7,2.0), r=i<12?rand(0.035,0.06):rand(0.012,0.028); let geo=new T3.CylinderGeometry(r*0.45,r,L,3,1,true); e.set(rand(-1.3,1.3),rand(0,TAU),rand(-1.3,1.3)); q.setFromEuler(e); m.compose(new V(rand(-0.7,0.7),rand(0.15,0.75),rand(-0.45,0.45)),q,new V(1,1,1)); geo.applyMatrix4(m); if(geo.index) geo=geo.toNonIndexed(); pos.push(...geo.attributes.position.array); nrm.push(...geo.attributes.normal.array); }
    const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new T3.Float32BufferAttribute(nrm,3)); return g; })();
  BRUSH_GEO=brushGeo;
  if(brush.length){ const im=new T3.InstancedMesh(brushGeo,new T3.MeshStandardMaterial({color:'#8a6c48',roughness:1,flatShading:true}),brush.length); brush.forEach((p,i)=>{ im.setMatrixAt(i,p.m); im.setColorAt(i,p.c); }); im.castShadow=true; im.receiveShadow=true; chunkStatic(im); } }
let BRUSH_GEO=null;
/* light tents on poles for the warriors and the youth */
function poleTent(x,z,face,col){
  const g=new T3.Group(); const c=new T3.Mesh(new T3.ConeGeometry(1.75,2.5,9,1,true),new T3.MeshStandardMaterial({color:col,roughness:1,side:T3.DoubleSide,flatShading:true})); c.position.y=1.25; g.add(c);
  const pm=mat('#5a3e26'); for(let i=0;i<5;i++){ const a=i/5*TAU; const p=new T3.Mesh(new T3.CylinderGeometry(0.03,0.04,3.3,4),pm); p.position.set(Math.sin(a)*0.45,1.6,Math.cos(a)*0.45); p.rotation.set(Math.cos(a)*0.33,0,-Math.sin(a)*0.33); g.add(p); }
  const d=new T3.Mesh(new T3.PlaneGeometry(0.7,1.05).translate(0,0.52,0),mat('#2a1d14')); d.position.set(0,0.02,1.79); d.rotation.x=-0.61; g.add(d);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.scale.setScalar(2.2); g.position.set(x,groundH(x,z),z); g.rotation.y=face; scene.add(g); obstacles.push({x,z,r:3.8}); return g;
}
/* a big Scythian bronze cauldron on a tall conical foot, with two upright handles */
function bronzeCauldron(x,z,sc){
  const g=new T3.Group(), br=new T3.MeshStandardMaterial({color:'#8f6336',metalness:0.7,roughness:0.42,side:T3.DoubleSide});
  const L=(p,s)=>new T3.LatheGeometry(p.map(q=>new T3.Vector2(q[0],q[1])),s||28);
  g.add(new T3.Mesh(L([[0.4,0],[0.41,0.03],[0.33,0.1],[0.17,0.34],[0.13,0.52],[0.17,0.66]]),br));
  g.add(new T3.Mesh(L([[0.02,0.63],[0.3,0.68],[0.55,0.86],[0.69,1.1],[0.72,1.32],[0.7,1.4],[0.76,1.43],[0.75,1.46],[0.67,1.45],[0.66,1.3],[0.62,1.12]]),br));
  // the cast cord running round the belly, the zigzag below the rim, upright handles with three knobs
  const cord=new T3.Mesh(new T3.TorusGeometry(0.725,0.018,5,36).rotateX(Math.PI/2),br); cord.position.y=1.25; g.add(cord);
  { const P0=[]; for(let i=0;i<=40;i++){ const a=i/40*TAU, y=i%2?1.2:1.04, rr=i%2?0.722:0.683; P0.push(new V(Math.sin(a)*rr,y,Math.cos(a)*rr)); } g.add(new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(P0,false,'catmullrom',0),80,0.011,4),br)); }
  const stew=new T3.Mesh(new T3.CircleGeometry(0.65,24).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:'#5e3c1e',roughness:0.35})); stew.position.y=1.27; g.add(stew);
  for(const sg of [-1,1]){ const h=new T3.Mesh(new T3.TorusGeometry(0.14,0.03,6,14,Math.PI),br); h.position.set(sg*0.71,1.44,0); h.rotation.y=Math.PI/2; g.add(h); for(const a of [-0.75,0,0.75]){ const k=new T3.Mesh(new T3.SphereGeometry(0.036,8,6),br); k.position.set(sg*0.71,1.44+Math.cos(a)*0.18,Math.sin(a)*0.18); g.add(k); } }
  g.scale.setScalar(sc||1); g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:0.8*(sc||1)}); return g;
}
/* sacrificial place (Herodotus IV.62, IV.70): a square stack of brushwood laid crosswise on a footing of field stones, an old iron akinakes
   planted in its top, two poles with horse tails behind; on the camp side a flat stone where oaths are sworn over a bowl */
const OATH_STONE={dz:-2.55,h:0.86};
function altar(x,z){
  const g=new T3.Group(), r=mulberry(41), R2=(a,b)=>a+(b-a)*r(), add=(geo,m,X,Y,Z,rx,ry,rz)=>{ const o=new T3.Mesh(geo,m); o.position.set(X,Y,Z); o.rotation.set(rx||0,ry||0,rz||0); o.castShadow=true; g.add(o); return o; };
  const stones=['#736b5c','#635b4e','#7e7565'].map(mat), rod=['#6a5038','#7c6244','#5a4330'].map(mat), stone=(X,Y,Z,a,b,c)=>{ const o=add(new T3.DodecahedronGeometry(0.5,0),stones[(r()*3)|0],X,Y,Z,R2(-0.12,0.12),R2(0,6),R2(-0.12,0.12)); o.scale.set(a,b,c); return o; };
  // the footing: two courses of field stones round a square
  for(const [H,S,n] of [[0.1,1.12,6],[0.27,1.0,5]]) for(let k=0;k<4;k++) for(let i=0;i<n;i++){ const t=(i+R2(0.35,0.65))/n*2-1, c=k*Math.PI/2, X=t*S, Z=S; stone(X*Math.cos(c)+Z*Math.sin(c),H,Z*Math.cos(c)-X*Math.sin(c),R2(0.36,0.5),R2(0.2,0.28),R2(0.34,0.46)); }
  add(new T3.BoxGeometry(1.95,0.34,1.95),mat('#5a4a36'),0,0.17,0);
  // the stack: bundles of poles, every layer across the one below
  for(let l=0;l<7;l++){ const L=1.86-l*0.05, n=9; for(let i=0;i<n;i++){ const o=(i/(n-1)*2-1)*(L/2-0.05)+R2(-0.03,0.03), len=L+R2(0.02,0.3), q=R2(0.038,0.062); add(new T3.CylinderGeometry(q*0.8,q,len,6),rod[(r()*3)|0],l%2?o:R2(-0.06,0.06),0.41+l*0.098,l%2?R2(-0.06,0.06):o,l%2?Math.PI/2:0,R2(-0.05,0.05),l%2?R2(-0.05,0.05):Math.PI/2+R2(-0.05,0.05)); } }
  if(BRUSH_GEO) for(let i=0;i<8;i++){ const a=i/8*TAU+0.3, b=add(BRUSH_GEO,rod[i%3],Math.sin(a)*0.8,R2(0.22,0.5),Math.cos(a)*0.8,0,R2(0,6),0); b.scale.setScalar(R2(0.38,0.52)); }
  add(new T3.BoxGeometry(1.2,0.05,1.2),mat('#6e5a40'),0,1.1,0,0,0.05,0); for(let i=0;i<9;i++) stone(R2(-0.24,0.24),1.15,R2(-0.24,0.24),R2(0.16,0.26),R2(0.12,0.2),R2(0.16,0.26));
  // the god himself: an ancient iron akinakes, ribbons of the oaths sworn before
  const ak=weaponSword('#7c7a76','#b98a3a'); ak.scale.setScalar(1.55); ak.position.set(0,2.0,0); ak.rotation.set(0.04,0.5,-0.05); g.add(ak);
  for(let i=0;i<5;i++){ const p=new T3.PlaneGeometry(0.055,0.5,1,5), q=p.attributes.position; for(let k=0;k<q.count;k++){ const v=(0.25-q.getY(k))/0.5; q.setX(k,q.getX(k)+Math.sin(v*4+i)*0.05*v); q.setZ(k,0.04+v*0.13); } p.computeVertexNormals(); add(p,new T3.MeshStandardMaterial({color:['#8a2a1c','#c9b48a','#8a2a1c','#3c4a5e','#b07a30'][i],roughness:0.95,side:T3.DoubleSide}),0,1.64,0,0,i*1.26,0); }
  // horse tails on poles
  const tailM=new T3.MeshStandardMaterial({color:'#2a1c14',roughness:0.95}), gold=new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.8,roughness:0.35});
  for(const s of [-1,1]){ const X=s*1.3, Z=1.05; add(new T3.CylinderGeometry(0.032,0.045,3.1,7),rod[2],X,1.55,Z,0.03,0,s*-0.03); add(new T3.SphereGeometry(0.075,10,7),gold,X+s*0.045,3.13,Z+0.045); add(new T3.TorusGeometry(0.075,0.018,6,14).rotateX(Math.PI/2),gold,X+s*0.04,2.98,Z+0.04); for(let i=0;i<9;i++){ const a=i/9*TAU, c=add(new T3.ConeGeometry(0.035,R2(0.75,1.0),5).translate(0,-0.45,0),tailM,X+s*0.04+Math.sin(a)*0.05,2.95,Z+0.04+Math.cos(a)*0.05); c.rotation.set(-0.1*Math.cos(a),0,0.1*Math.sin(a)); } }
  // the skull of a sacrificed ox at the foot
  { const b=mat('#d6cbb0'), k=new T3.Group(); const S=(geo,X,Y,Z,rx,ry,rz,sx,sy,sz)=>{ const o=new T3.Mesh(geo,b); o.position.set(X,Y,Z); o.rotation.set(rx||0,ry||0,rz||0); if(sx) o.scale.set(sx,sy,sz); o.castShadow=true; k.add(o); }; S(new T3.SphereGeometry(0.13,10,8),0,0.16,0,0,0,0,1.05,0.8,0.95); S(new T3.CylinderGeometry(0.055,0.11,0.32,8),0,0.12,0.21,Math.PI/2-0.12); for(const s of [-1,1]){ const C=new T3.CatmullRomCurve3([[0.1,0.2,0],[0.24,0.24,-0.02],[0.33,0.34,0.02],[0.31,0.46,0.06]].map(q=>new V(q[0]*s,q[1],q[2]))); S(new T3.TubeGeometry(C,8,0.026,6),0,0,0); } k.position.set(0.95,0.02,-1.45); k.rotation.y=Math.PI-0.5; g.add(k); }
  // the oath stone
  stone(-0.3,0.34,OATH_STONE.dz,0.48,0.86,0.62); stone(0.3,0.34,OATH_STONE.dz,0.46,0.86,0.6); { const o=add(new T3.CylinderGeometry(0.54,0.58,0.15,9),stones[0],0,OATH_STONE.h-0.075,OATH_STONE.dz,0,0.3,0); o.scale.z=0.7; }
  g.position.set(x,groundH(x,z),z); (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:1.55},{x,z:z+OATH_STONE.dz,r:0.72}); return g;
}
/* an upright loom: the warp hangs from the top beam and is pulled straight by clay rings, the cloth grows from the top down;
   wool in a basket, balls of dyed yarn, finished cloth on a stand */
let LOOM_TEX=null;
function loomTex(){ return LOOM_TEX||(LOOM_TEX=canvasTex(512,640,(c,W,H)=>{ c.clearRect(0,0,W,H); const cl=['#7a241b','#b98a3c','#241a16','#cfc0a0','#2f4560'], fell=H*0.47;
    for(let i=0;i<W;i+=6){ c.fillStyle=i%12?'#d9ccb0':'#c4b594'; c.fillRect(i,fell-4,2.6,H-fell+4); }
    c.fillStyle=cl[0]; c.fillRect(0,0,W,fell); const band=(y,h,k)=>{ c.fillStyle=cl[k]; c.fillRect(0,y,W,h); };
    let y=0; const rh=(yy,h,n,a,b)=>{ for(let i=0;i<n;i++){ const w=W/n, x=(i+0.5)*w; for(const [s,k] of [[1,a],[0.62,b],[0.28,a]]){ c.fillStyle=cl[k]; c.beginPath(); c.moveTo(x-w/2*s,yy+h/2); c.lineTo(x,yy+h/2-h/2*s); c.lineTo(x+w/2*s,yy+h/2); c.lineTo(x,yy+h/2+h/2*s); c.fill(); } } };
    const zz=(yy,h,n,k)=>{ c.strokeStyle=cl[k]; c.lineWidth=6; c.beginPath(); for(let i=0;i<=n*2;i++) c.lineTo(i*W/n/2,yy+(i%2?4:h-4)); c.stroke(); };
    band(0,14,2); band(14,8,1); zz(24,30,12,3); band(58,8,1); band(66,64,4); rh(68,60,7,1,0); band(130,8,1); zz(142,30,12,1); band(176,8,3); band(184,70,2); rh(187,64,6,0,3); band(254,8,1); zz(265,28,12,3);
    for(let i=0;i<14000;i++){ const a=Math.random()*W, b=Math.random()*fell; c.fillStyle=Math.random()<0.5?'rgba(0,0,0,0.10)':'rgba(255,240,210,0.08)'; c.fillRect(a,b,5,1.4); } })); }
function loom(x,z,face){
  const g=new T3.Group(), w=mat('#5a3e26'), w2=mat('#74522f'), clay=mat('#8a6a50'), M=(geo,m,X,Y,Z,rx,ry,rz)=>{ const o=new T3.Mesh(geo,m); o.position.set(X,Y,Z); o.rotation.set(rx||0,ry||0,rz||0); g.add(o); return o; };
  for(const s of [-1,1]){ g.add(poleAB(new V(s*0.92,0,0.16),new V(s*0.92,2.35,-0.14),0.055,w)); g.add(poleAB(new V(s*0.92,0,-0.75),new V(s*0.92,1.9,-0.1),0.04,w)); g.add(poleAB(new V(s*0.92,1.16,0.02),new V(s*0.9,1.2,0.26),0.024,w2)); }
  M(new T3.CylinderGeometry(0.065,0.065,2.1,10),w2,0,2.2,-0.1,0,0,Math.PI/2); M(new T3.CylinderGeometry(0.022,0.022,1.95,6),w2,0,1.19,0.2,0,0,Math.PI/2); M(new T3.CylinderGeometry(0.018,0.018,1.75,6),w2,0,0.62,0.09,0,0,Math.PI/2);
  const cm=new T3.MeshStandardMaterial({map:loomTex(),alphaTest:0.4,side:T3.DoubleSide,roughness:1}); M(new T3.PlaneGeometry(1.6,1.86),cm,0,1.27,0.03,-0.124); M(new T3.CylinderGeometry(0.085,0.085,1.6,12),mat('#7a241b'),0,2.2,-0.1,0,0,Math.PI/2);
  for(let i=0;i<13;i++) M(new T3.TorusGeometry(0.045,0.024,6,10),clay,-0.75+i*0.125,0.27+(i%2)*0.035,0.13+(i%2)*0.05,0,Math.PI/2+0.2*(i%3));
  /* basket with fleece, balls of yarn */
  const bk=M(new T3.LatheGeometry([[0,0],[0.2,0],[0.26,0.14],[0.27,0.26],[0.25,0.27],[0.24,0.14]].map(q=>new T3.Vector2(q[0],q[1])),14),new T3.MeshStandardMaterial({color:'#9a7442',map:BURLAP,roughness:1,side:T3.DoubleSide}),1.38,0,0.45); for(let i=0;i<6;i++) M(new T3.IcosahedronGeometry(0.12,1),mat(i%2?'#cfc4ac':'#bfb298'),1.38+Math.sin(i)*0.12,0.25+(i%2)*0.05,0.45+Math.cos(i)*0.12);
  ['#7a241b','#b98a3c','#2f4560','#cfc0a0'].forEach((c,i)=>M(new T3.IcosahedronGeometry(0.085,2),mat(c),0.98+(i%2)*0.19,0.085,0.62+((i/2)|0)*0.2));
  /* finished cloth over a trestle */
  for(const s of [-1,1]) for(const k of [-1,1]) g.add(poleAB(new V(-1.75+s*0.5,0,k*0.28),new V(-1.75+s*0.5,0.95,-k*0.05),0.028,w)); M(new T3.CylinderGeometry(0.03,0.03,1.25,6),w,-1.75,0.93,0,0,0,Math.PI/2);
  { const s=canvasTex(128,256,(c,W,H)=>{ const cl=['#2f4560','#b98a3c','#7a241b','#cfc0a0','#241a16']; for(let y=0;y<H;y+=16){ c.fillStyle=cl[((y/16)|0)%5]; c.fillRect(0,y,W,16); } for(let i=0;i<3000;i++){ c.fillStyle='rgba(0,0,0,0.12)'; c.fillRect(Math.random()*W,Math.random()*H,3,1); } }), geo=new T3.PlaneGeometry(0.85,1.3,1,14), p=geo.attributes.position; for(let i=0;i<p.count;i++){ const v=p.getY(i), a=Math.abs(v), sg=v<0?-1:1; if(a<0.06){ p.setY(i,0.97); p.setZ(i,v); } else { p.setY(i,0.97-(a-0.04)); p.setZ(i,sg*(0.06+(a-0.06)*0.16)); } } geo.computeVertexNormals(); M(geo,new T3.MeshStandardMaterial({map:s,side:T3.DoubleSide,roughness:1}),-1.75,0,0); }
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); g.rotation.y=face; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:0.75}); return g;
}
/* a horse-gear corner: a soft Scythian saddle with its felt cloth on a trestle, a bridle with gold cheek-plates on a peg post,
   and a fresh hide laced into a drying frame */
function hideTex(){ return HIDE_TEX||(HIDE_TEX=canvasTex(128,128,(c,W,H)=>{ c.fillStyle='#d8b890'; c.fillRect(0,0,W,H); for(let i=0;i<700;i++){ c.fillStyle=Math.random()<0.5?'rgba(90,58,30,0.16)':'rgba(255,232,190,0.2)'; c.fillRect(Math.random()*W,Math.random()*H,2,2); } const gr=c.createRadialGradient(64,64,10,64,64,72); gr.addColorStop(0,'rgba(255,236,200,0.4)'); gr.addColorStop(1,'rgba(70,40,22,0.5)'); c.fillStyle=gr; c.fillRect(0,0,W,H); })); }
function hideGeo(){ const sh=new T3.Shape(), pts=[[0,0.62],[0.18,0.55],[0.3,0.66],[0.36,0.5],[0.42,0.2],[0.58,0.08],[0.46,-0.05],[0.4,-0.35],[0.5,-0.58],[0.3,-0.5],[0.1,-0.6],[0,-0.68]], all=pts.concat(pts.slice(1,-1).reverse().map(q=>[-q[0],q[1]])).map(q=>new T3.Vector2(q[0],q[1])); sh.moveTo(all[0].x,all[0].y); sh.splineThru(all.slice(1).concat([all[0]]));
  const g=new T3.ShapeGeometry(sh,2), uv=g.attributes.uv, p=g.attributes.position; for(let i=0;i<uv.count;i++) uv.setXY(i,p.getX(i)/1.24+0.5,p.getY(i)/1.4+0.5); return g; }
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
  const cush=new T3.MeshStandardMaterial({color:'#9a6238',roughness:1});
  for(const s of [-1,1]){ const k=new T3.Mesh(new T3.SphereGeometry(0.5,16,10),cush); k.scale.set(1,0.22,0.36); k.position.set(-1.05,1.0,s*0.15); k.rotation.x=s*0.4; g.add(k); }
  for(const e of [-1,1]){ const pm=new T3.Mesh(new T3.SphereGeometry(0.14,12,8),cush); pm.scale.set(0.8,1,1.4); pm.position.set(-1.05+e*0.44,1.08,0); g.add(pm); const gp=new T3.Mesh(new T3.CylinderGeometry(0.06,0.06,0.015,10).rotateX(Math.PI/2),gold); gp.position.set(-1.05+e*0.52,1.1,0); gp.rotation.y=Math.PI/2; g.add(gp); }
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
  hideTex();
  const sh=new T3.Shape(), pts=[[0,0.62],[0.18,0.55],[0.3,0.66],[0.36,0.5],[0.42,0.2],[0.58,0.08],[0.46,-0.05],[0.4,-0.35],[0.5,-0.58],[0.3,-0.5],[0.1,-0.6],[0,-0.68]];
  const all=pts.concat(pts.slice(1,-1).reverse().map(q=>[-q[0],q[1]])); sh.moveTo(all[0][0],all[0][1]); for(const q of all.slice(1)) sh.lineTo(q[0],q[1]);
  const hg=new T3.ShapeGeometry(sh); hg.computeBoundingBox(); const bb=hg.boundingBox, uv=hg.attributes.uv, ps=hg.attributes.position; for(let i=0;i<uv.count;i++) uv.setXY(i,(ps.getX(i)-bb.min.x)/(bb.max.x-bb.min.x),(ps.getY(i)-bb.min.y)/(bb.max.y-bb.min.y));
  const hide=new T3.Mesh(hg,new T3.MeshStandardMaterial({color:'#b98f60',map:HIDE_TEX,roughness:1,side:T3.DoubleSide})); hide.scale.set(1.05,1.0,1); hide.position.set(fx,fy+fh/2,0.02); g.add(hide);
  for(const q of [[0.3,0.66],[0.58,0.08],[0.5,-0.58],[-0.3,0.66],[-0.58,0.08],[-0.5,-0.58],[0,0.62],[0,-0.68]]){ const hx=fx+q[0]*1.05, hy=fy+fh/2+q[1]; const tx=Math.abs(q[0])>0.2?fx+Math.sign(q[0])*fw/2:hx, ty=Math.abs(q[0])>0.2?hy:(q[1]>0?fy+fh:fy); g.add(poleAB(new V(hx,hy,0.02),new V(tx,ty,0.02),0.008,mat('#c8b48a'))); }
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(x,groundH(x,z),z); g.rotation.y=face; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g);
  for(const lx of [-1.05,0.35,1.75]) obstacles.push({x:x+Math.cos(face)*lx,z:z-Math.sin(face)*lx,r:0.75}); return g;
}
/* family wagons inside the ring, their hearths and work places; a horse line; holy places outside */
const TETHER=[];
function familyWagons(R){
  const skip=[[0.84,0.37],[2.27,0.37],[4.03,0.37],[6.0,0.37],[0,0.2],[Math.PI,0.2],[1.72,0.2],[2.75,0.07],[5.5,0.07],[1.45,0.07],[4.75,0.07],[0.28,0.16]];
  const list=[], spots=[]; let a=0.05, k=0;
  while(a<TAU){ const six=Math.random()<0.25, L=six?6.2:4.8, WS=1.2, da=(L*WS+rand(1.2,3.5))/R; const mid=a+da/2;
    if(!skip.some(q=>Math.abs(angDiff(mid,q[0]))<q[1]+da*0.45)){ const rr=R+rand(-1.2,1.2), r=Math.random(); const sp={a:mid,L,six,ws:WS,x:CAMP.x+Math.sin(mid)*rr,z:CAMP.z+Math.cos(mid)*rr,rot:mid+Math.PI/2+rand(-0.08,0.08),type:r<0.35?'arch':r<0.65?'dome':'house',band:Math.random()<0.6,light:Math.random()<0.5}; list.push(sp); spots.push(sp); }
    a+=da; if(k++%3===2) a+=rand(0.05,0.12); }
  wagonHomes(list);
  // in front of every second or third wagon: a family hearth, a tripod with a cauldron, sacks, hides pegged out to dry, a rolled felt
  spots.forEach((sp,i)=>{ const inx=CAMP.x+Math.sin(sp.a)*(R-5), inz=CAMP.z+Math.cos(sp.a)*(R-5), t=Math.cos(sp.a), u=-Math.sin(sp.a);
    if(i%3===0){ addFire(inx,inz,0.22,{small:true,smoke:true}); obstacles.push({x:inx,z:inz,r:0.8}); if(i%6===0) prop.cauldron(inx+t*1.8,inz+u*1.8); }
    else if(i%3===1){ prop.sack(inx+rand(-1,1),inz+rand(-1,1)); if(Math.random()<0.5) prop.sack(inx+rand(-1,1),inz+rand(-1,1)); }
    else { const hide=new T3.Mesh(hideGeo().rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:['#c8a270','#a88258','#dcc49c'][i%3],map:hideTex(),roughness:1})); hide.scale.set(1.6,1,1.15); hide.position.set(inx,groundH(inx,inz)+0.03,inz); hide.rotation.y=sp.a; hide.receiveShadow=true; scene.add(hide);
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
  const BY=[[0.84,'#c0a374','#4a2a18',true,'elder'],[2.27,'#8a7460','#2a1c16',true,'seer'],[4.03,'#ab875c','#3a2418',true,'family'],[6.0,'#94765a','#2a1c16',false,'family']].map(q=>{ const x=CAMP.x+Math.sin(q[0])*40, z=CAMP.z+Math.cos(q[0])*40; return bigYurt(x,z,q[0]+Math.PI,q[1],q[2],{hearth:q[3],kind:q[4]}); });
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
  const kz=C(-7,5); bronzeCauldron(kz.x,kz.z,0.82); addFire(kz.x,kz.z,0.3,{pit:true});
  G.cook=npc('npc',C(-7,6.15),Math.PI,WL[0],{job:'stir',who:'Жінка біля казана',line:'Аргісе! Підійди, маю до тебе справу.',quest:questSaiga});
  npc('kid',C(-5.6,6.4),-2.2,SCY[2],{scale:0.55,job:'sit'});
  // water carrier walking out through the north gate and back
  npc('npc',C(-8,8),0,WL[1],{job:'walk',path:[C(-8,8),C(-3,20),C(0,36),C(2,54),C(0,36),C(-3,20)],spd:1.5,jug:true,who:'Жінка з глеком',line:'Криниці на півдні вже засипали. Води лишилось на два дні.',reply:'Беріть воду з річки, поки можна. Південь лишимо персам сухим.'});
  // smith at the anvil
  const sm=C(8,7); prop.anvil(sm.x,sm.z); addFire(sm.x+1.6,sm.z+0.8,0.28,{small:true,smoke:false});
  npc('npc',C(7.98,6.26),0,{tunic:'#4a3a30',pants:'#3a3028',skin:'#c99070',hat:'hood',hatC:'#3a2a20',belt:'#2a1d14',beard:'#2a1a10'},{job:'forge',tool:'hammer',anvil:sm,who:'Коваль',line:'Наконечники вже гострі. Бери скільки треба.',reply:'Візьму. Сьогодні вони знадобляться.'});
  npc('kid',C(11.62,7.8),-Math.PI/2,SCY[1],{scale:0.58,job:'bellows',who:'Хлопчик',line:'Я теж буду ковалем. А потім вершником!',reply:'Спершу навчись тримати молот. Кінь почекає.'});
  // hide scraping at a drying rack
  const rk=C(-9,-6); prop.rack(rk.x,rk.z);
  npc('npc',C(-8.45,-5.42),Math.PI,WL[2],{job:'groom'});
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
  dogs.push(makeDog('#7a5838',k1,1.6)); dogs.push(makeDog('#2e2620',null,0));
  { const d=makeDog('#9c8460',null,0); d.stay={x:CAMP.x+3.4,z:CAMP.z+1.6}; d.pos.set(d.stay.x,0,d.stay.z); d.facing=-2.2; d.lie=true; dogs.push(d); }
  // the seer by her yurt, with willow rods
  { const SY=G.seerYurt, sw=yWorld(SY,0,-2.4), sx=sw.x, sz=sw.z;
    G.seer=npc('npc',{x:sx,z:sz},SY.f,{tunic:'#3e3a4a',pants:'#2a2630',skin:'#d0a07c',hat:'wrap',hatC:'#5a2a3a',belt:'#d9a441'},{job:'sit',who:'Віщунка',line:'Табіті шепоче твоє ім\'я, Аргісе. Сядь біля мого вогню.',quest:questSeer});
    { const fw=yWorld(SY,0,0.4); G.seerFire={x:fw.x,z:fw.z,y:SY.top}; } }
  // elders' fire on the west side
  { const ef=C(-15,-1); addFire(ef.x,ef.z,0.3,{pit:true});
    npc('npc',C(-15,1.4),Math.PI,{tunic:'#7a6a5a',pants:'#4a3d30',skin:'#c99070',hat:'hood',hatC:'#a89a80',belt:'#6a4426',beard:'#c8c0b0'},{job:'sit',who:'Старий воїн',line:'Я бачив, як мій батько гнав таврів у гори. Тепер твоя черга, Аргісе.',reply:'Я пам\'ятаю твої історії, діду.'});
    npc('npc',C(-17.3,-2.2),0.9,{tunic:'#5a4a3a',pants:'#3a3028',skin:'#c99070',hat:'hood',hatC:'#5a4a3a',belt:'#2a1d14',beard:'#d8d2c4'},{job:'sit'}); }
  // the worried mother
  G.mother=npc('npc',C(-6,-15),0.4,{tunic:'#7a3a4a',pants:'#5a4a3a',skin:'#e0ad86',hat:'wrap',hatC:'#e8dcc0',belt:'#c9a227'},{who:'Мати',line:'Аргісе, допоможи! Мій син пропав.',quest:questKid});
  // two warriors sparring, a fletcher at work
  npc('npc',C(5,-19),-0.6,SCY[3],{job:'spar',phase:0}); npc('npc',C(3.6,-17.2),2.55,SCY[0],{job:'spar',phase:1.4});
  npc('npc',C(-9,-20),0.6,SCY[2],{job:'sew',who:'Майстер стріл',line:'Пір\'я з орлиного крила. Така стріла сама знає, куди летіти.',reply:'Дай мені десяток таких.'});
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
  { const r2=C(13,-2); prop.rack(r2.x,r2.z); const c2=C(-14,-8); bronzeCauldron(c2.x,c2.z,0.66); addFire(c2.x,c2.z,0.22,{pit:true,smoke:false}); }
  // pen for the most valuable horses and oxen on the central square
  const pen=C(-25,4); G.pen=pen; const wood=mat('#5a3e26');
  { const fg=new T3.Group(), R=7, stake=mat('#5a4028'), wi=[mat('#7a5a38'),mat('#6a4c2e'),mat('#8a6a44')], at=a=>{ const x=pen.x+Math.sin(a)*R, z=pen.z+Math.cos(a)*R; return new V(x,groundH(x,z),z); };
    const N=14*5; for(let i=0;i<=N;i++){ if(i>15&&i<20) continue; const p=at(i/N*TAU), big=i%5===0, h=big?1.42:1.18+0.07*Math.sin(i*2.3); if(i===N) break; const m=new T3.Mesh(new T3.CylinderGeometry(big?0.055:0.028,big?0.075:0.036,h+0.2,big?7:5),stake); m.position.set(p.x,p.y+h/2-0.1,p.z); m.rotation.set(0.05*Math.sin(i*1.7),0,0.05*Math.cos(i*2.9)); fg.add(m); }
    /* each withy goes in front of one stake and behind the next */
    for(let r=0;r<11;r++){ const y=0.1+r*0.098; for(let k=0;k<11;k++){ const i0=20+k*6+(r%3)*2, i1=Math.min(N+15,i0+7); if(i0>=N+15) continue; const pts=[]; for(let i=Math.max(20,i0);i<=i1;i++){ const a=i/N*TAU, q=at(a), o=((i+r)%2?1:-1)*0.045; pts.push(new V(q.x+Math.sin(a)*o,q.y+y+0.018*Math.sin(i*1.9+r*2.2),q.z+Math.cos(a)*o)); } if(pts.length<2) continue; const m=new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts),pts.length*3,0.031,4),wi[(r+k)%3]); fg.add(m); } if(r%3===0){ const pts=[]; for(let i=20;i<=22;i++){ const a=i/N*TAU, q=at(a), o=((i+r)%2?1:-1)*0.045; pts.push(new V(q.x+Math.sin(a)*o,q.y+y,q.z+Math.cos(a)*o)); } fg.add(new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts),6,0.026,4),wi[0])); } }
    /* the gate: three rails and a brace, swung outwards */
    { const gt=new T3.Group(), p=at(20/N*TAU), M=(a,b,r)=>gt.add(poleAB(new V(...a),new V(...b),r,stake)); for(const y of [0.3,0.72,1.12]) M([0,y,0],[0,y,2.5],0.036); M([0,0.15,0.03],[0,1.28,0.03],0.04); M([0,0.15,2.46],[0,1.28,2.46],0.04); M([0.02,0.28,0.05],[0.02,1.12,2.42],0.028); gt.position.copy(p); gt.rotation.y=20/N*TAU+0.35; fg.add(gt); }
    /* a trough and a heap of hay by the fence */
    { const a=2.9, q=at(a), tx=pen.x+Math.sin(a)*5.9, tz=pen.z+Math.cos(a)*5.9, ty=groundH(tx,tz), t=new T3.Group(), wd=mat('#6e4c2e'), M=(geo,m,X,Y,Z)=>{ const o=new T3.Mesh(geo,m); o.position.set(X,Y,Z); t.add(o); }; for(const s of [-1,1]){ M(new T3.BoxGeometry(2.2,0.36,0.07),wd,0,0.36,s*0.3); M(new T3.BoxGeometry(0.07,0.36,0.6),wd,s*1.08,0.36,0); M(new T3.BoxGeometry(0.12,0.2,0.75),stake,s*0.8,0.1,0); } M(new T3.BoxGeometry(2.1,0.04,0.56),new T3.MeshStandardMaterial({color:'#33505a',metalness:0.1,roughness:0.12}),0,0.44,0); t.position.set(tx,ty,tz); t.rotation.y=a; fg.add(t); }
    { const a=4.2, hx=pen.x+Math.sin(a)*5.4, hz=pen.z+Math.cos(a)*5.4, geo=new T3.SphereGeometry(1,16,8,0,TAU,0,Math.PI/2), p=geo.attributes.position; for(let i=0;i<p.count;i++){ const w=1+0.09*Math.sin(p.getX(i)*13+p.getZ(i)*9)+0.06*Math.sin(p.getY(i)*19+p.getX(i)*7); p.setXYZ(i,p.getX(i)*w*1.25,p.getY(i)*w*0.75,p.getZ(i)*w); } geo.computeVertexNormals(); const m=new T3.Mesh(geo,new T3.MeshStandardMaterial({color:'#a8893f',map:BURLAP,roughness:1})); m.position.set(hx,groundH(hx,hz)-0.03,hz); fg.add(m); for(let i=0;i<40;i++){ const s=new T3.Mesh(new T3.ConeGeometry(0.012,rand(0.3,0.55),3),mat(i%2?'#c0a050':'#94782e')), b=rand(0,TAU), rr=rand(0.7,1.35); s.position.set(hx+Math.sin(b)*rr,groundH(hx,hz)+Math.max(0.03,0.6*(1-rr/1.35)),hz+Math.cos(b)*rr); s.rotation.set(rand(0.6,1.6),rand(0,TAU),rand(-0.6,0.6)); fg.add(s); } }
    fg.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); (STATIC_G||(STATIC_G=[])).push(fg); scene.add(fg); }
  /* every animal has a place of its own, so that they do not stand inside one another */
  const stall=k=>{ const a=k/8*TAU+0.25+rand(-0.08,0.08), r=k%2?3.9:3.3; return {x:pen.x+Math.sin(a)*r,z:pen.z+Math.cos(a)*r,f:a+Math.PI/2+rand(-0.35,0.35)}; };
  for(let i=0;i<3;i++){ const q=stall([1,4,6][i]), c=cow(q.x,q.z,['#5a4030','#e0d6c0','#3a2a20'][i]); c.g.rotation.y=q.f; }
  for(let i=0;i<5;i++){ const H=makeHorse(['#7a5232','#3a2a20','#a07850','#c9a27a','#2a201a'][i],'#1a120c',null); const q=stall([0,2,3,5,7][i]), x=q.x, z=q.z; H.root.position.set(x,groundH(x,z),z); H.root.rotation.y=q.f; scene.add(H.root); campNPC.push({grazeHorse:H,at:{x,z}}); }
  // racers: two young riders by the pen
  G.racers=[]; [['Колаксай','#8a3a2a','#6b4428'],['Ліпоксай','#5e6e3a','#a07850']].forEach((q,k)=>{ const p=C(-2+k*3.2,-24-k*1.5);
    const e=mkEnt('scy',p.x,p.z,Math.PI*0.85,{look:Object.assign({},SCY[k*2],{tunic:q[1],beard:null}),coat:q[2],mode:'idle',who:'Юний '+q[0],name:q[0]}); G.racers.push(e); });
  G.racers[0].who='Юний Колаксай'; G.racers[0].line='Аргісе! Маю до тебе виклик.'; G.racers[0].quest=questRace; campNPC.push(G.racers[0]);
  // ---- more people: inside the yurts and around the camp ----
  { const inY=(Y,lx,lz)=>{ const w=yWorld(Y,lx,lz); return {x:w.x,z:w.z}; }, Yf=Y=>Y.f;
    const [Y1,Y2,Y3,Y4]=G.yurts;
    npc('npc',inY(Y1,-2.2,-2.0),Yf(Y1)+0.5,{tunic:'#8a4a5a',pants:'#5a4a3a',skin:'#e0ad86',hat:'wrap',hatC:'#e8dcc0',belt:'#d9a441'},{job:'sew',who:'Дружина Спаргапіса',line:'Він не спав усю ніч. Думає про персів.',reply:'Я принесу йому добрі вісті.'});
    const guard=npc('npc',inY(Y1,2.3,3.6),Yf(Y1)+Math.PI*0.75,{tunic:'#5a3a24',pants:'#3e4b57',skin:'#d0a07c',hat:'hood',hatC:'#3a2a20',belt:'#c9a227',beard:'#2a1a10'},{who:'Охоронець',line:'Батько чекає тебе, Аргісе. Заходь.',reply:'Дякую, брате.'}); guard.h.handR.add(weaponSpear(2.6,'#b9bec2'));
    npc('kid',inY(Y2,1.6,-2.2),Yf(Y2)-0.5,{tunic:'#5a2a3a',pants:'#3a3028',skin:'#e0ad86',hat:'wrap',hatC:'#3e3a4a',belt:'#d9a441'},{scale:0.72,job:'sit',who:'Учениця віщунки',line:'Я вже вмію читати дим. Він каже, що ти повернешся.',reply:'Хай твій дим не бреше.'});
    npc('npc',inY(Y3,-2.0,-2.6),Yf(Y3)+0.4,{sex:'f',tunic:'#6a5a8a',pants:'#5a4a3a',skin:'#d9a27a',hat:'wrap',hatC:'#d8c7a3',belt:'#e0b04a'},{job:'sit',who:'Молода мати',line:'Тихо, мала спить. Перси її не розбудять, правда?',reply:'Не розбудять. Обіцяю.'});
    npc('npc',inY(Y3,1.75,-1.7),Yf(Y3)-0.6,{tunic:'#7a6a5a',pants:'#4a3d30',skin:'#c99070',hat:'hood',hatC:'#a89a80',belt:'#6a4426',beard:'#d8d2c4'},{job:'sit',who:'Дід Табіта',line:'Мій онук Табіт уперше їде так далеко від дому. Пильнуй його, він гарячий.',reply:'Пильнуватиму, діду.'});
    const kc=inY(Y4,0,-0.8); npc('kid',kc,0,SCY[3],{scale:0.58,job:'circle',center:kc,rad:1.9,spd:2.2,ang:0}); npc('kid',kc,0,SCY[1],{scale:0.55,job:'circle',center:kc,rad:1.9,spd:2.2,ang:3.1,who:'Дівчинка',line:'Ми граємо в персів і скіфів! Я завжди скіф.',reply:'Правильно робиш.'});
    // outside
    const gr=C(9,-40); npc('npc',gr,Math.PI*0.9,{tunic:'#d8c7a3',pants:'#8a7a5a',skin:'#d9a27a',hat:'wrap',hatC:'#30508f',belt:'#30508f',beard:'#3a2414'},{who:'Грек Ніканор',line:'Вино з Ольвії, олія, мальовані чаші! Для героя ціна особлива.',reply:'Після походу, Ніканоре. Тепер не до вина.'});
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
  dogs.push((()=>{ const d=makeDog('#b0a389',null,0); d.stay={x:CAMP.x-14,z:CAMP.z+70}; d.pos.set(d.stay.x,0,d.stay.z); return d; })());
}
