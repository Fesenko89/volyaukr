// ---------- faces: brows, a nose, eyelids that blink, moustache and long hair for the men ----------
const FACE={tpl:null,list:[]}, LIDM={};
function faceTemplate(h){ try{ h.root.updateMatrixWorld(true); let white=null; h.root.traverse(o=>{ if(!white&&o.isSkinnedMesh&&o.material&&o.material.name==='White') white=o; }); if(!white||!white.boneTransform) return null; white.skeleton.update();
  const pos=white.geometry.attributes.position, v=new V(), Ls=[], Rs=[]; for(let i=0;i<pos.count;i++){ v.fromBufferAttribute(pos,i); white.boneTransform(i,v); white.localToWorld(v); h.headH.worldToLocal(v); (v.x>0?Ls:Rs).push(v.clone()); }
  if(Ls.length<4||Rs.length<4) return null; const cen=a=>{ const c=new V(); a.forEach(p=>c.add(p)); c.multiplyScalar(1/a.length); let r=0, zm=-9; a.forEach(p=>{ r=Math.max(r,Math.hypot(p.x-c.x,p.y-c.y)); zm=Math.max(zm,p.z); }); return {c,r,zm}; };
  const L=cen(Ls), R=cen(Rs); if(!(Math.abs(L.c.x)<0.4&&L.r>0.02&&L.r<0.25&&L.zm>-0.1)) return null; return {L,R}; }catch(err){ return null; } }
function mergedMesh(parts,m){ const P2=[], N2=[]; for(const q of parts){ let g=q.geo.clone(); q.o.updateMatrix(); g.applyMatrix4(q.o.matrix); if(g.index) g=g.toNonIndexed(); g.computeVertexNormals(); P2.push(...g.attributes.position.array); N2.push(...g.attributes.normal.array); }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(P2,3)); g.setAttribute('normal',new T3.Float32BufferAttribute(N2,3)); g.computeBoundingSphere(); const mesh=new T3.Mesh(g,m); mesh.castShadow=false; return mesh; }
function addFace(h,look){ if(!h||!h.skel||!h.headH||h._face||!FACE.tpl||!look) return; h._face=true; const fg=new T3.Group(); fg.add(fg); const T=FACE.tpl, r=(T.L.r+T.R.r)/2, ey=(T.L.c.y+T.R.c.y)/2, ez=Math.max(T.L.zm,T.R.zm), ex=Math.abs(T.L.c.x-T.R.c.x)/2;
  const skin=mat(look.skin||'#d9a27a'), hairC=new T3.Color(look.beard||look.hair||'#3a2414'), brow=mat('#'+hairC.clone().multiplyScalar(look.beard&&new T3.Color(look.beard).getHSL({}).l>0.6?0.95:0.7).getHexString());
  const man=!!look.beard, hairParts=[], skinParts=[], put=(arr,geo,x,y,z,rx,ry,rz,sx,sy,sz)=>{ const o=new T3.Object3D(); o.position.set(x,y,z); o.rotation.set(rx||0,ry||0,rz||0); o.scale.set(sx||1,sy||1,sz||1); arr.push({geo,o}); };
  const box=new T3.BoxGeometry(1,1,1);
  for(const sg of [-1,1]){ const cx=sg*ex; put(hairParts,box,cx,ey+r*1.35,ez-r*0.15,0.15,0,sg*(man?-0.18:0.1),r*2.1,r*(man?0.42:0.28),r*0.45); }
  put(skinParts,new T3.ConeGeometry(1,1,4),0,ey-r*1.25,ez-r*0.05,Math.PI/2,Math.PI/4,0,r*0.42,r*1.0,r*0.55);
  if(man){ for(const sg of [-1,1]) put(hairParts,box,sg*r*0.55,ey-r*1.95,ez-r*0.2,0,0,sg*0.55,r*1.25,r*0.32,r*0.4);
    if(look.hat==='hood') for(const sg of [-1,1]) put(hairParts,box,sg*ex*1.55,ey-r*1.6,-ex*0.6,0.15,0,0,r*0.75,r*4.2,r*0.6); }
  else put(skinParts,box,0,ey-r*2.15,ez-r*0.25,0,0,0,r*1.3,r*0.22,r*0.3);
  const hm=mergedMesh(hairParts,brow); fg.add(hm); const sm2=mergedMesh(skinParts,man?skin:mat('#'+new T3.Color(look.skin||'#d9a27a').multiplyScalar(0.92).getHexString())); fg.add(sm2);
  if(!man){ const lip=new T3.Mesh(box,mat('#9a4a40')); lip.position.set(0,ey-r*2.15,ez-r*0.18); lip.scale.set(r*1.0,r*0.16,r*0.2); fg.add(lip); }
  const lidG=new T3.BoxGeometry(1,1,1).translate(0,-0.5,0), lids=[]; for(const sg of [-1,1]){ const o=new T3.Object3D(); o.position.set(sg*ex,0,0); o.scale.set(r*2.3,1,r*0.7); lids.push({geo:lidG,o}); }
  // smooth-shaded and hidden between blinks: a flat-shaded sliver this thin gives NaN normals on the GPU and the bloom spreads them over the whole screen
  const lidM=LIDM[look.skin||'#d9a27a']||(LIDM[look.skin||'#d9a27a']=new T3.MeshStandardMaterial({color:look.skin||'#d9a27a',roughness:0.85})); const lid=mergedMesh(lids,lidM); lid.position.set(0,ey+r*1.08,ez-r*0.25); lid.scale.set(1,1,1); lid.visible=false; lid.userData.full=r*2.2; fg.add(lid);
  FACE.list.push({h,lid,fg,t:0,next:rand(1,5)}); }
let faceLodT=0;
function faceTick(dt){ const cx=camera.position.x, cz=camera.position.z; faceLodT-=dt; const lod=faceLodT<=0; if(lod) faceLodT=0.3;
  for(const F of FACE.list){ const r=F.h.root; if(!r) continue; if(lod){ const m=r.matrixWorld.elements, near=r.visible&&Math.hypot(m[12]-cx,m[14]-cz)<24; F.fg.visible=near; } if(!F.fg.visible) continue;
  F.next-=dt; if(F.next<=0){ F.t=0.14; F.next=rand(2.5,6)*(Math.random()<0.15?0.15:1); }
  if(F.t>0){ F.t-=dt; const k=Math.max(0.15,Math.sin((1-Math.max(0,F.t)/0.14)*Math.PI)); F.lid.visible=F.t>0; F.lid.scale.y=k*F.lid.userData.full; } else if(F.lid.visible) F.lid.visible=false; } }
{ const f=P.h.hero?ents.find(e=>e.h&&e.h.skel&&e.look&&!e.scale):null; FACE.tpl=faceTemplate(f?f.h:P.h); }
if(FACE.tpl){ try{ addFace(P.h,{skin:'#d9a27a',beard:'#4a2c18',hat:'hood'}); }catch(err){ console.warn('face',err); } for(const e of ents) if(e.h&&e.look) try{ addFace(e.h,e.look); }catch(err){ console.warn('face',err); }
  const _mk31=mkEnt; mkEnt=function(kind,x,z,facing,o){ const e=_mk31(kind,x,z,facing,o); try{ if(e.h&&e.look) addFace(e.h,e.look); }catch(err){} return e; };
  { const _p40=FEAT.post; FEAT.post=function(real){ _p40(real); faceTick(real); }; } }
FEAT.FACE=FACE; FEAT.BARROWS=BARROWS; FEAT.art=weaponArt; FEAT.addFace=addFace; FEAT.faceTick=faceTick;

P.pos.set(CAMP.x+3,groundH(CAMP.x+3,CAMP.z+16),CAMP.z+16); P.heading=Math.PI*0.95;
P.mounted=false; HS.pos.set(CAMP.x+9,groundH(CAMP.x+9,CAMP.z+18),CAMP.z+18); HS.heading=-0.6;
if(P.h.root.parent) P.h.root.parent.remove(P.h.root); P.h.legL.rotation.z=0; P.h.legR.rotation.z=0; P.h.root.position.set(0,0,0); P.h.riding=false; scene.add(P.h.root);
P.H.root.position.copy(HS.pos); P.H.root.rotation.y=HS.heading;
/* photo mode: #camp #rider #pcamp #persians #steppe #ravine open a fixed shot instead of the title (for screenshots and trailers) */
const SHOT=(location.hash||'').slice(1);
const gh=(x,z)=>groundH(x,z);
const SHOTS={
  argis:()=>[P.pos.x+1.6,P.pos.y+1.5,P.pos.z+1.9,P.pos.x,P.pos.y+0.9,P.pos.z],
  play:()=>[P.pos.x,P.pos.y+10,P.pos.z+16,P.pos.x,P.pos.y+1.5,P.pos.z-3],
  camp:()=>[CAMP.x+20,gh(CAMP.x,CAMP.z)+7,CAMP.z+24,CAMP.x,1.5,CAMP.z],
  campwide:()=>[CAMP.x+95,gh(CAMP.x,CAMP.z)+46,CAMP.z-104,CAMP.x,0,CAMP.z],
  plaza:()=>[CAMP.x+14,gh(CAMP.x,CAMP.z)+6,CAMP.z-16,CAMP.x-2,1,CAMP.z+4],
  wagons:()=>[CAMP.x+26,gh(CAMP.x,CAMP.z)+3,CAMP.z-58,CAMP.x+4,2,CAMP.z-36],
  ford:()=>[FORD.x+22,gh(FORD.x,FORD.z)+6,FORD.z-26,FORD.x,0,FORD.z],
  shrine:()=>[SHRINE.x+12,gh(SHRINE.x,SHRINE.z)+4,SHRINE.z-14,SHRINE.x,gh(SHRINE.x,SHRINE.z)+2,SHRINE.z],
  refugees:()=>[REFUGE.x+14,gh(REFUGE.x,REFUGE.z)+4,REFUGE.z-12,REFUGE.x,1,REFUGE.z],
  tarpans:()=>[tarp.c.x+18,gh(tarp.c.x,tarp.c.z)+5,tarp.c.z-16,tarp.c.x,1,tarp.c.z],
  saigas:()=>[SAIGA.x-16,gh(SAIGA.x,SAIGA.z)+4,SAIGA.z-14,SAIGA.x,1,SAIGA.z],
  sheep:()=>[CAMP.x-10,gh(CAMP.x-10,CAMP.z+52)+3,CAMP.z+52,CAMP.x-20,0.6,CAMP.z+62],
  range:()=>[CAMP.x+38,gh(CAMP.x+38,CAMP.z+80)+5,CAMP.z+80,CAMP.x+74,1.2,CAMP.z+88],
  pines:()=>[-104,gh(-104,250)+3,250,-125,4,268],
  riders:()=>[PCAMP.x-13,gh(PCAMP.x-13,PCAMP.z+4)+2.4,PCAMP.z+4.5,PCAMP.x-13,1.6,PCAMP.z-2],
  yurt:()=>{ const Y=G.elderYurt, w=yWorld(Y,6,20); return [w.x,Y.base+4.5,w.z,Y.x,Y.base+2.5,Y.z]; },
  inyurt:()=>{ const Y=G.elderYurt, w=yWorld(Y,1.8,3.6), e=yWorld(Y,0,-2.7); return [w.x,Y.top+2.4,w.z,e.x,Y.top+0.9,e.z]; },
  race:()=>[CAMP.x+14,gh(CAMP.x,CAMP.z-70)+7,CAMP.z-66,CAMP.x-14,0,CAMP.z-100],
  smith:()=>[CAMP.x+12,gh(CAMP.x,CAMP.z)+2.4,CAMP.z+2,CAMP.x+8,1.2,CAMP.z+6.5],
  nightpl:()=>[PL.x+16,gh(PL.x,PL.z)+5,PL.z+18,PL.x,1,PL.z],
  pen:()=>[G.pen.x+16,gh(G.pen.x,G.pen.z)+6,G.pen.z-14,G.pen.x,1,G.pen.z],
  rider:()=>[P.pos.x+3.2,P.pos.y+2.3,P.pos.z-3.4,P.pos.x,P.pos.y+1.6,P.pos.z],
  pcamp:()=>[PCAMP.x+12,gh(PCAMP.x,PCAMP.z)+15,PCAMP.z+42,PCAMP.x,1,PCAMP.z],
  persians:()=>[PCAMP.x+5,gh(PCAMP.x,PCAMP.z+26)+3.2,PCAMP.z+26,PCAMP.x-2,1.4,PCAMP.z+14],
  steppe:()=>[LOOK.x+2,gh(LOOK.x,LOOK.z)+6,LOOK.z+8,PCAMP.x,0,PCAMP.z],
  ravine:()=>[RAVINE.x+26,gh(RAVINE.x+26,RAVINE.z+18)+9,RAVINE.z+18,RAVINE.x,-2,RAVINE.z]
};
/* ======================================================================
   32. ONLINE ARENA: fight the people who have the game open right now.
   Everything travels through the page's room presence (no event topics), so any
   signed-in viewer of the artifact can play. Each player owns his own state:
   the attacker decides what his blow touched, the defender decides whether he
   blocked, parried or dodged it, and publishes the result for everyone.
   ====================================================================== */
/* ======================================================================
   33. A WIDER ARSENAL: weapon combos with finishers, attacks out of a roll, a step back or to the side,
   a full-charge crushing blow, a quick cut from behind the shield, a shield bash or shove in the arena.
   Built on the few clips the rig has, shaped by procedural body motion.
   ====================================================================== */
Object.assign(SDIR,{
  u:{aRx:-0.8,ux:-0.22,uy:-0.25,by:0.05},          // rising cut
  k:{by:-0.32,ux:0.4,aRx:0.6,uy:0.55,lL:-0.5},     // low sweep at the legs
  b:{ux:-0.25,aRx:0.5,uy:0.45,bz:-0.1},            // slash while hopping back
  B:{aLx:-0.9,uy:-0.55,ux:0.3,bz:0.25}});          // shield bash or shove (seen on other players)
const MOVES={
  a1:{dir:'r',clip:'Dagger_Attack',dmg:1,dur:1},
  a2:{dir:'l',clip:'Dagger_Attack2',dmg:1,dur:1},
  a3:{dir:'u',clip:'Dagger_Attack',dmg:1.1,dur:1.05,name:'Знизу вгору'},
  a4:{dir:'t',clip:'Dagger_Attack',dmg:1.55,dur:1.25,reach:1.2,arc:0.8,lunge:6,lk:0.45,stag:1,fin:1,name:'Подвійний випад'},
  s1:{dir:'o',clip:'Dagger_Attack2',dmg:1,dur:1},
  s2:{dir:'r',clip:'Dagger_Attack2',dmg:0.95,dur:1,arc:1.8,name:'Широкий замах'},
  s3:{dir:'r',clip:'Dagger_Attack2',dmg:1.45,dur:1.3,arc:9,spin:1,stag:1,fin:1,name:'Оберт сокири'},
  p1:{dir:'t',clip:'Dagger_Attack',dmg:1,dur:1},
  p2:{dir:'t',clip:'Dagger_Attack',dmg:1,dur:0.9,reach:1.1},
  p3:{dir:'k',clip:'Dagger_Attack2',dmg:0.8,dur:1.05,arc:1.6,low:1,stag:1,name:'Підсічка'},
  p4:{dir:'t',clip:'Dagger_Attack',dmg:1.6,dur:1.2,reach:1.3,arc:0.6,lunge:8,lk:0.4,gb:1,fin:1,name:'Пробій'},
  back:{dir:'b',clip:'Dagger_Attack2',dmg:0.8,dur:0.95,hop:-11,lk:0.4,ifr:0.22,st:6,name:'Відскок з ударом'},
  sideL:{dir:'l',clip:'Dagger_Attack',dmg:1.05,dur:0.95,side:-10,lk:0.4,st:6,name:'Обхід зліва'},
  sideR:{dir:'r',clip:'Dagger_Attack',dmg:1.05,dur:0.95,side:10,lk:0.4,st:6,name:'Обхід справа'},
  roll:{dir:'k',clip:'Dagger_Attack2',dmg:0.95,dur:0.85,low:1,arc:1.5,lunge:4,lk:0.3,name:'Удар з перекату'},
  crush:{dir:'H',clip:'Dagger_Attack2',dmg:1.35,dur:1.15,gb:1,stag:1,st:8,fin:1,name:'Нищівний удар'},
  poke:{dir:'t',clip:'Dagger_Attack',dmg:0.55,dur:0.7,reach:0.9,name:'Удар з-за щита'},
  bash:{dir:'B',dur:0.62,hk:0.45},
  art_akinak:{dir:'r',dur:0.95,pulses:3}, art_sagaris:{dir:'J',dur:1.05,hk:0.6}, art_spear:{dir:'r',dur:0.8,spin:1,hk:0.45},
  // ---- the onslaught stance: fast, costly, part of every blocked blow still gets through the shield
  ao1:{dir:'t',clip:'Dagger_Attack',dmg:0.85,dur:0.75,reach:1.05,lunge:2.5,lk:0.35},
  ao2:{dir:'t',clip:'Dagger_Attack',dmg:0.85,dur:0.75,reach:1.05,lunge:2.5,lk:0.35},
  ao3:{dir:'r',clip:'Dagger_Attack2',dmg:0.95,dur:0.85},
  ao4:{dir:'r',clip:'Dagger_Attack2',dmg:1.4,dur:1.15,arc:9,spin:1,stag:1,fin:1,name:'Розворот'},
  so1:{dir:'o',clip:'Dagger_Attack2',dmg:1.1,dur:0.95},
  so2:{dir:'o',clip:'Dagger_Attack2',dmg:1.1,dur:0.95,lunge:3.5,lk:0.4},
  so3:{dir:'J',clip:'Dagger_Attack2',dmg:1.6,dur:1.3,lunge:7,lk:0.45,leap:5,gb:1,stag:1,fin:1,name:'Розкол'},
  po1:{dir:'t',clip:'Dagger_Attack',dmg:0.8,dur:0.7},
  po2:{dir:'t',clip:'Dagger_Attack',dmg:0.8,dur:0.7},
  po3:{dir:'t',clip:'Dagger_Attack',dmg:0.85,dur:0.7},
  po4:{dir:'t',clip:'Dagger_Attack',dmg:1.5,dur:1.15,reach:1.4,arc:0.55,lunge:10,lk:0.45,fin:1,name:'Кидок уперед'},
  // ---- the guarded stance: weaker blows struck from behind the raised shield, which catches a blow from the front early in the swing
  ad1:{dir:'l',clip:'Dagger_Attack',dmg:0.85,dur:0.9,reach:0.95,gd:1},
  ad2:{dir:'r',clip:'Dagger_Attack',dmg:0.9,dur:0.9,reach:0.95,gd:1},
  ad3:{dir:'k',clip:'Dagger_Attack2',dmg:1.1,dur:1.1,low:1,arc:1.5,stag:1,fin:1,name:'Підріз'},
  sd1:{dir:'t',clip:'Dagger_Attack',dmg:0.6,dur:0.7,reach:0.8,stag:1,gd:1,name:'Удар руків\'ям'},
  sd2:{dir:'r',clip:'Dagger_Attack2',dmg:0.8,dur:1,gb:1,gd:1,name:'Гак: зриває щит'},
  sd3:{dir:'B',clip:'Dagger_Attack2',dmg:0.9,dur:1,stag:1,fin:1,name:'Відштовх'},
  pd1:{dir:'t',clip:'Dagger_Attack',dmg:0.8,dur:0.95,reach:1.3,arc:0.5,gd:1},
  pd2:{dir:'t',clip:'Dagger_Attack',dmg:0.8,dur:0.95,reach:1.3,arc:0.5,gd:1},
  pd3:{dir:'k',clip:'Dagger_Attack2',dmg:0.9,dur:1.05,arc:1.6,low:1,stag:1,fin:1,name:'Підсічка'},
  // ---- full-charge blows by stance
  leap:{dir:'J',clip:'Dagger_Attack2',dmg:1.25,dur:1.2,lunge:8,lk:0.45,leap:5.5,gb:1,stag:1,st:8,fin:1,name:'Удар у стрибку'},
  shove:{dir:'B',clip:'Dagger_Attack2',dmg:0.6,dur:1,gb:1,stag:1,st:6,gd:1,fin:1,name:'Щитом уперед'}};
for(const k in MOVES) MOVES[k].id=k;
const CHAINS={akinak:['a1','a2','a3','a4'],wood:['a1','a2','a3','a4'],sagaris:['s1','s2','s3'],spear:['p1','p2','p3','p4']};
// a chain for every stance: 0 balance, 1 onslaught, 2 guard
const SCHAINS={akinak:[CHAINS.akinak,['ao1','ao2','ao3','ao4'],['ad1','ad2','ad3']],wood:[CHAINS.wood,['ao1','ao2','ao3','ao4'],['ad1','ad2','ad3']],
  sagaris:[CHAINS.sagaris,['so1','so2','so3'],['sd1','sd2','sd3']],spear:[CHAINS.spear,['po1','po2','po3','po4'],['pd1','pd2','pd3']]};
const chainFor=w=>{ const S=SCHAINS[w]; return S?S[P.stance|0]||S[0]:CHAINS[w]; };
/* ---- the flow of a series: which blow comes next is decided by the feet. The step that goes with the press (towards the foe, away from him, to either side),
   the stance and the weapon choose it, and three steps in a certain order open a master blow. In an arena a series runs to seven blows, in the field to four. */
const FLOW={};
{ const F=(w,k,list)=>{ FLOW[w]=FLOW[w]||{}; FLOW[w][k]=list.map(([dir,st,dmg,dur,o],i)=>{ const id='f_'+w.slice(0,2)+'_'+k+i; MOVES[id]=Object.assign({id,dir,st,clip:dir==='t'||dir==='l'?'Dagger_Attack':'Dagger_Attack2',dmg,dur},o); return id; }); };
  const go={lunge:4,lk:0.38}, L={side:-8,lk:0.4}, R={side:8,lk:0.4}, bk={hop:-9,lk:0.4,ifr:0.18};
  // akinak. s: standing, by stance (0 balance, 1 onslaught, 2 guard); f, l, r, b: the way of the step
  F('akinak','s0',[['r','S_a_r',1,1],['l','S_a_l',1,1],['u','S_a_u',1.1,1.05],['o','S_a_o',1.1,1.05]]);
  F('akinak','s1',[['t','S_a_t',0.85,0.75,{lunge:2.5,lk:0.35}],['t','S_a_t2',0.95,0.95,{lunge:2.5,lk:0.35}],['r','S_a_r',0.9,0.8],['l','S_a_l',0.9,0.8]]);
  F('akinak','s2',[['l','S_a_u',0.85,0.9,{reach:0.95,gd:1}],['t','S_a_t',0.8,0.8,{gd:1}],['r','S_a_o',0.95,1,{gd:1}],['B','S_B2',0.5,0.85,{gb:1,stag:1,gd:1}]]);
  F('akinak','f',[['t','S_a_t',1,0.95,Object.assign({reach:1.1},go)],['o','S_a_o',1.05,1,go],['t','S_a_t2',1.1,1.1,go],['r','S_a_r',1,0.95,go]]);
  F('akinak','l',[['l','S_a_u',1,0.95,L],['r','S_a_r',1,0.95,L],['l','S_a_l',1,0.95,L]]);
  F('akinak','r',[['r','S_a_r',1,0.95,R],['l','S_a_l',1,0.95,R],['o','S_a_o',1.05,1,R]]);
  F('akinak','b',[['u','S_a_u',0.85,0.95,bk],['t','S_a_t',0.9,0.9,Object.assign({},bk,{hop:-6,reach:1.15})]]);
  F('sagaris','s0',[['o','S_g_o',1,1],['r','S_g_r',1,1,{arc:1.8}],['l','S_a_u',0.95,0.95],['H','S_g_H',1.2,1.1]]);
  F('sagaris','s1',[['o','S_g_o',1.1,0.95],['H','S_g_H',1.15,1,{lunge:3.5,lk:0.4}],['r','S_g_r',1.05,0.9,{arc:1.8}],['o','S_g_o',1.1,0.9]]);
  F('sagaris','s2',[['t','S_a_t',0.6,0.7,{reach:0.8,stag:1,gd:1}],['r','S_g_r',0.8,1,{gb:1,gd:1}],['l','S_a_u',0.8,0.95,{gd:1}],['B','S_B2',0.6,0.9,{stag:1,gb:1,gd:1}]]);
  F('sagaris','f',[['o','S_g_o',1.05,1,go],['H','S_g_H',1.2,1.1,go],['r','S_g_r',1,1,go]]);
  F('sagaris','l',[['r','S_g_r',1,1,Object.assign({arc:1.7},L)],['o','S_g_o',1.05,1,L]]);
  F('sagaris','r',[['l','S_a_u',0.95,0.95,R],['r','S_g_r',1,1,Object.assign({arc:1.7},R)],['o','S_g_o',1.05,1,R]]);
  F('sagaris','b',[['r','S_g_r',0.85,1,bk],['l','S_a_u',0.8,0.95,bk]]);
  F('spear','s0',[['t','S_p_t',1,1],['t','S_p_H',1.05,0.95,{reach:1.1}],['r','S_p_r',0.9,1,{arc:1.7}],['k','S_p_k',0.8,1.05,{arc:1.6,low:1,stag:1}]]);
  F('spear','s1',[['t','S_p_t',0.8,0.7],['t','S_p_t',0.8,0.7],['t','S_p_H',0.9,0.75],['r','S_p_r',0.9,0.8,{arc:1.7}]]);
  F('spear','s2',[['t','S_p_t',0.8,0.95,{reach:1.3,arc:0.5,gd:1}],['t','S_p_t',0.8,0.95,{reach:1.3,arc:0.5,gd:1}],['B','S_B2',0.5,0.85,{gb:1,stag:1,gd:1}],['k','S_p_k',0.85,1,{arc:1.6,low:1,stag:1,gd:1}]]);
  F('spear','f',[['t','S_p_t',1,0.95,Object.assign({reach:1.2},go)],['t','S_p_H',1.1,1,Object.assign({reach:1.25},go)],['k','S_p_k',0.8,1,Object.assign({arc:1.5,low:1},go)]]);
  F('spear','l',[['r','S_p_r',0.9,0.95,Object.assign({arc:1.7},L)],['t','S_p_t',1,0.95,L]]);
  F('spear','r',[['k','S_p_k',0.85,1,Object.assign({arc:1.6,low:1},R)],['t','S_p_t',1,0.95,R]]);
  F('spear','b',[['t','S_p_t',0.85,0.95,Object.assign({},bk,{reach:1.25})],['r','S_p_r',0.8,0.95,bk]]);
  // the last blow of a series, by the last step
  F('akinak','end',[['H','S_a_c',1.6,1.35,{arc:9,stag:1,fin:1,lunge:3,name:'Повний оберт'}]]); F('sagaris','end',[['H','S_g_H',1.55,1.25,{gb:1,stag:1,fin:1,lunge:3,name:'Нищівний удар'}]]); F('spear','end',[['t','S_p_t',1.6,1.2,{reach:1.35,arc:0.6,lunge:8,lk:0.4,gb:1,fin:1,name:'Пробій'}]]);
  // master blows: the three last steps
  F('akinak','x',[['t','S_a_t2',1.7,1.2,{reach:1.25,lunge:9,lk:0.45,gb:1,fin:1,name:'Клин'}],['J','S_a_J',1.8,1.3,{leap:5,lunge:9,lk:0.5,gb:1,stag:1,fin:1,name:'Удаваний відступ'}],['r','S_a_c',1.6,1.3,{arc:9,stag:1,fin:1,name:'Вихор'}],['r','S_a_r',1.4,1.05,{arc:9,spin:1,side:12,lk:0.5,stag:1,fin:1,name:'Скіфське коло'}]]);
  F('sagaris','x',[['H','S_g_H',1.7,1.2,{lunge:9,lk:0.45,gb:1,stag:1,fin:1,name:'Клин'}],['J','S_g_J',1.8,1.3,{leap:5,lunge:9,lk:0.5,gb:1,stag:1,fin:1,name:'Удаваний відступ'}],['r','S_g_r',1.55,1.25,{arc:9,spin:1,stag:1,fin:1,name:'Вихор'}],['r','S_g_r',1.45,1.15,{arc:9,spin:1,side:12,lk:0.5,stag:1,fin:1,name:'Скіфське коло'}]]);
  F('spear','x',[['t','S_p_H',1.75,1.15,{reach:1.4,arc:0.6,lunge:11,lk:0.45,gb:1,fin:1,name:'Клин'}],['J','S_p_t',1.75,1.25,{reach:1.3,leap:4.5,lunge:9,lk:0.5,gb:1,stag:1,fin:1,name:'Удаваний відступ'}],['r','S_p_r',1.4,1.1,{arc:9,spin:1,stag:1,fin:1,name:'Вихор'}],['k','S_p_k',1.35,1.1,{arc:9,spin:1,side:12,lk:0.5,low:1,stag:1,fin:1,name:'Скіфське коло'}]]); FLOW.wood=FLOW.akinak; }
const FLOWX=[/ffff$/,/bbf$/,/(lrl|rlr)$/,/(lll|rrr)$/];
// the step against the nearest foe: f towards him, b away, l and r round him, s when standing
function stepKey(){ const m=readMove(); if(m.len<0.3) return 's'; let t=P.lock&&!P.lock.dead?P.lock:null, bd=9; if(!t) for(const e of ents){ if(!e.hostile||e.dead) continue; const d=dist2(e.pos,P.pos); if(d<bd){ bd=d; t=e; } }
  const a=angDiff(t?Math.atan2(t.pos.x-P.pos.x,t.pos.z-P.pos.z):CAM.yaw,Math.atan2(m.x,m.z)), q=Math.abs(a); return q<0.75?'f':q>2.35?'b':a>0?'l':'r'; }
const flowLen=()=>D.on||NET.on?7:4;
function flowMove(w){ const T=FLOW[w]; if(!T||!MODELS.fight) return null; const n=P.cmb||0, k=stepKey(), len=flowLen(); if(n%len===0) P.steps=''; P.steps=((P.steps||'')+k).slice(-6);
  const x=n%len>=2?FLOWX.findIndex(r=>r.test(P.steps)):-1; if(x>=0){ P.cmb=-1; P.cmbLen=len; return MOVES[T.x[x]]; }
  P.cmbLen=len; if(n%len===len-1) return MOVES[T.end[0]]; const L=T[k==='s'?'s'+(P.stance|0):k], u=P.fk===k?(P.fi||0)+1:n===0?0:(n*2+1); P.fk=k; P.fi=u; let M=MOVES[L[u%L.length]];
  if(M===P.lastMv&&L.length>1) M=MOVES[L[(++P.fi)%L.length]]; P.lastMv=M;
  // the stance colours a blow struck on the move
  if(k==='s') return M; const st=P.stance|0; if(!st) return M; const id=M.id+'_'+st; if(!MOVES[id]) MOVES[id]=Object.assign({},M,{id},st===1?{dur:M.dur*0.86,dmg:M.dmg*0.94,lunge:(M.lunge||0)+1.5}:{dur:M.dur*1.04,dmg:M.dmg*0.9,gd:1}); return MOVES[id]; }
const HEAVY_FULL=[null,'leap','shove'];
const nearFoe=r=>ents.some(e=>e.hostile&&!e.dead&&Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<r);
function aimAssist(){ if(P.lock&&!P.lock.dead&&P.lock.pos){ P.heading=Math.atan2(P.lock.pos.x-P.pos.x,P.lock.pos.z-P.pos.z); return; } if(fpMode()) return;
  let best=null,bs=1e9; for(const e of ents){ if(!e.hostile||e.dead) continue; const d=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(d>5.5) continue; const a=Math.abs(angDiff(P.heading,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z))); if(a>1.3) continue; const s=d+a*3; if(s<bs){ bs=s; best=e; } }
  if(best) P.heading=Math.atan2(best.pos.x-P.pos.x,best.pos.z-P.pos.z); }
function startMove(M,heavy){ const W=curWeap(); P.move=M; aimAssist();
  P.strikeDur=(heavy?W.hdur:W.dur)*STANCE[P.stance].spd*(M.dur||1); P.strikeCd=P.strikeDur*0.95; P.lockHeading=P.heading;
  P.chainMul=M.dmg||1; P.sDir=M.dir;
  if(M.clip&&P.h.skel){ clipOn(P.h,M.clip,{ts:cd(M.clip)/P.strikeDur,dur:P.strikeDur}); if(P.h.clip){ P.h.clip.hs=true; P.h.clip.at=0; } P.hitK=HITF[M.clip]||0.4; }
  if(M.hk) P.hitK=M.hk;
  if(M.ifr) P.iframes=Math.max(P.iframes,M.ifr);
  if(M.leap&&!P.air){ P.jv=M.leap; P.air=true; }
  if(M.name) floatText(P.pos.x,P.pos.y+3.1,P.pos.z,M.name,M.fin?'heavy':'info');
  if(M.fin) shout(130,'a',0.22,0.08); }
// which move a release of the attack button becomes
{ const _au=FEAT.atkUp; FEAT.atkUp=function(){
    if(P.charging&&!P.mounted&&!P.block&&(P.chargeT||0)<0.45&&(P.strikeT>=0||P.strikeCd>0)&&CHAINS[curWeapKey()]){ P.charging=false;
      // a press while the blow is still travelling used to break the series, so players who simply clicked never saw one:
      // now it is queued and the next blow follows; pressing after the blow has landed is the skill, rewarded below
      P.onBeat=!!(P.strikeT>=0&&P.struck); P.atkBuf=G.clock; return; }
    const wasCh=P.charging, cT=P.chargeT||0, since=G.clock-Math.max(P.dodgeAt||-9,P.qsAt||-9), inAir=P.air, rolling=P.dodgeT>0||P.qsT>0;
    let saved=null; if(wasCh&&rolling&&!P.mounted){ saved=[P.dodgeT,P.qsT]; P.dodgeT=0; P.qsT=0; }
    _au();
    if(!(wasCh&&P.strikeT===0&&!P.mounted)){ if(saved&&P.strikeT!==0){ P.dodgeT=saved[0]; P.qsT=saved[1]; } return; }
    if(P.runAtk||P.jumpAtk||inAir) return;
    const w=curWeapKey(); if(!CHAINS[w]) return;
    const FL=FLOW[w]&&MODELS.fight, heavy=cT>=0.45, back=keys.KeyS&&!keys.KeyW, sd=(keys.KeyD?1:0)-(keys.KeyA?1:0); let M=null, series=false;
    if(heavy){ P.cmb=0; if(cT>=1.05) M=MOVES[HEAVY_FULL[P.stance|0]||'crush']||MOVES.crush; }
    else if(since<0.55) M=MOVES.roll;
    else if(!FL&&back&&nearFoe(7)) M=MOVES.back;
    else if(!FL&&sd&&!keys.KeyW&&!keys.KeyS&&nearFoe(7)) M=sd>0?MOVES.sideR:MOVES.sideL;
    else { if(G.clock-(P.lastStrikeEnd||-9)>0.6||P.rhythmBroken){ P.cmb=0; P.rhythmBroken=false; } const ch=chainFor(w);
      // changing stance in the middle of a series carries it on in the new stance, and the switch itself is a skill
      if(P.cmb>0&&P.cmbSt!==undefined&&P.cmbSt!==(P.stance|0)) P.stSwitch=true;
      if(FL) M=flowMove(w); else { M=MOVES[ch[(P.cmb||0)%ch.length]]; P.cmbLen=ch.length; } P.cmb=(P.cmb||0)+1; P.cmbSt=P.stance|0; series=true; }
    if(M&&M.st&&!dSpend(M.st)) M=heavy?null:MOVES[chainFor(w)[0]];
    if(M){ startMove(M,heavy);
      // the series made visible: its step over the hero, and a beat bonus for a press after the previous blow landed
      if(!heavy&&P.cmb>1&&series){ const n=((P.cmb-1)%P.cmbLen)+1;
        if(P.onBeat){ P.chainMul*=1.15; netSpirit(2); if(flowLen()>4) P.fst=Math.min(100,P.fst+4); } if(!M.name) floatText(P.pos.x,P.pos.y+3.3,P.pos.z,(P.onBeat?'В ритм · ':'')+'Серія '+n+'/'+P.cmbLen,P.onBeat?'heavy':'info'); }
      P.onBeat=false;
      if(P.stSwitch){ P.stSwitch=false; P.chainMul*=1.15; floatText(P.pos.x,P.pos.y+3.5,P.pos.z,'Зміна стійки!','info'); netSpirit(4); } } }; }
// a quick cut from behind the raised shield; the guard comes back up while the button is still held
{ const _bd=FEAT.blockDown, _bu=FEAT.blockUp;
  FEAT.blockDown=function(){ P.blockHeld=true;
    if(P.charging&&(P.chargeT||0)>0.15&&!P.mounted&&(NET.on||D.on)){ P.charging=false; P.chargeT=0; if(dSpend(8)){ floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'Фінт','info'); noise(0.08,1200,600,1,0.05); } }
    _bd(); };
  FEAT.blockUp=function(){ P.blockHeld=false; P.reblock=false; _bu(); }; }
{ const _ad=FEAT.atkDown; FEAT.atkDown=function(){
    if(P.block&&(NET.on||D.on)&&!P.mounted&&!P.dead&&G.state==='play'&&CHAINS[curWeapKey()]&&P.strikeT<0&&P.strikeCd<=0){
      if(!dSpend(curWeap().st*0.7)) return; P.block=false; P.reblock=true; strike(); if(P.strikeT===0) startMove(MOVES.poke,false); else P.block=true; return; }
    _ad(); }; }
// per frame: the body carries the move
{ const _fp=FEAT.footPose; FEAT.footPose=function(p,dt){ _fp(p,dt); if(P.mounted){ P.move=null; P.atkBuf=0; return; }
    if(P.atkBuf){ if(G.clock-P.atkBuf>1.0||P.dead||P.block||P.hitStun>0) P.atkBuf=0; else if(P.strikeT<0&&P.strikeCd<=0&&!P.art&&!(P.bashT>0)){ P.atkBuf=0; P.move=null; P.charging=true; P.chargeT=0; FEAT.atkUp(); } }
    const M=P.move; if(!M) return;
    if(P.strikeT<0){ P.move=null; if(P.reblock&&P.blockHeld&&!P.dead){ FEAT.blockDown(); P.blockT=0.5; } P.reblock=false; return; }
    const k=clamp(P.strikeT/(P.strikeDur||0.5),0,1), f=Math.sin(P.heading), c=Math.cos(P.heading), lk=M.lk||0.4;
    if(k<lk){ const s=1-k/lk;
      if(M.lunge){ P.pos.x+=f*M.lunge*s*dt*1.6; P.pos.z+=c*M.lunge*s*dt*1.6; if(Math.random()<0.4) dustAt(P.pos.x,P.pos.z,1,0.8); }
      if(M.hop){ P.pos.x+=f*M.hop*s*dt*1.6; P.pos.z+=c*M.hop*s*dt*1.6; AD(p,'by',0.1*s); if(Math.random()<0.3) dustAt(P.pos.x,P.pos.z,1,0.6); }
      if(M.side){ P.pos.x+=-c*M.side*s*dt*1.6; P.pos.z+=f*M.side*s*dt*1.6; AD(p,'bry',-Math.sign(M.side)*0.3*s); } }
    if(M.spin){ const hk=P.hitK||0.45, u=clamp((k-hk*0.5)/(1-hk*0.5),0,1); AD(p,'bry',-TAU*(1-Math.pow(1-u,2))); }
    if(M.low) AD(p,'by',-0.14*Math.sin(k*Math.PI));
    if(M.gd&&k<0.5) AD(p,'aLx',-0.7); }; }
// where the move lands: its own reach and arc, and the flags that make it break guards or stagger
{ const _dsh=doStrikeHit; doStrikeHit=function(){ const M=P.move; if(!M||P.mounted) return _dsh();
    sfx.swing(); let any=false; const R=FEAT.reach()*(M.reach||1), arc=M.arc!=null?M.arc:curWeap().arc;
    for(const e of ents){ if(!e.hostile||e.dead) continue; const d=dist2(e.pos,P.pos); if(d>=R+e.radius*0.5) continue;
      if(arc<3&&Math.abs(angDiff(P.heading,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)))>=arc) continue;
      const dmg=(8+P.speed*1.7)*FEAT.strikeMul(); damageEnt(e,dmg,P.pos.x,P.pos.z,'player',{heavy:P.heavyNow||!!M.fin,guardBreak:P.heavyNow||!!M.gb,move:M}); any=true;
      if(e.hp>0&&!e.champ&&!e.net&&(e.kind!=='spear'||e.noShield)){ const kb=M.stag?7:P.heavyNow?8:4, a=Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z); e.kb.x+=Math.sin(a)*kb; e.kb.z+=Math.cos(a)*kb; } }
    if(any&&(P.heavyNow||M.fin)){ G.hitstop=0.1; G.shake=Math.max(G.shake,0.45); }
    if(any){ G.hitstop=Math.max(G.hitstop,0.05); G.shake=Math.max(G.shake,0.25); sfx.hit(); }
    if(M.spin||M.low) dustAt(P.pos.x,P.pos.z,M.spin?10:6,1.4);
    P.heavyNow=false; }; }

// ---------- Spirit in the arena: every successful action feeds it ----------
let spPulseT=0;
function netSpirit(n){ if(!NET.on||P.art||P.dead||!(n>0)) return; const was=P.spirit; P.spirit=Math.min(100,P.spirit+n); spPulseT=0.45;
  if(was<SP_COST&&P.spirit>=SP_COST){ const A=ARTS[curWeapKey()]; if(A) toast('Дух готовий: '+(isTouch?'кнопка «Дух»':'T')+' · '+A.name); tone('sine',660,990,0.25,0.06); } }


// the controls screen lists the new moves
{ const box=document.querySelector('#ctlDesk'); if(box){ for(const d of box.querySelectorAll('div')){ const sp=d.querySelector('span'); if(!sp) continue;
      if(sp.textContent.startsWith('у двобої: удар щитом')) sp.textContent='у двобої й на арені: удар щитом (збиває атаку, валить з ніг, ламає блок)';
      if(sp.textContent.startsWith('блок щитом, лише в двобоях')) sp.textContent='блок щитом у двобоях і на арені; натисни в останню мить, щоб парирувати; з затиснутим блоком ЛКМ — удар з-за щита'; }
    const rows=[['V · 1 / 2 / 3','стійка (1, 2, 3 — на арені): рівновага, натиск (швидкі удари, частина шкоди крізь щит), оборона (удари з-за щита, шире парирування); у кожної стійки своя серія'],
      ['Ритм','наступний удар серії тисни, коли попередній уже влучив; поспіх зриває серію. Зміна стійки посеред серії: +15% шкоди'],
      ['Затисни ЛКМ, тоді ПКМ','фінт: скасувати важкий удар'],
      ['W / S / A / D + ЛКМ','кожен удар серії залежить від кроку: до ворога — випад, назад — відскок з ударом, убік — обхід; стоячи на місці — удари твоєї стійки. На арені серія довга, до семи ударів, у полі — чотири'],
      ['Майстерні удари','S, S, W — «Удаваний відступ»; W ×4 — «Клин»; A, D, A — «Вихор»; A ×3 або D ×3 — «Скіфське коло». Щоразу з ЛКМ у ритм'],['C, тоді ЛКМ','удар з перекату по ногах (від нього рятує стрибок)'],['Затисни ЛКМ довше','нищівний удар: пробиває блок, валить з ніг']];
    for(const r of rows){ const d=document.createElement('div'); const k=document.createElement('kbd'); k.textContent=r[0]; const sp=document.createElement('span'); sp.textContent=r[1]; d.append(k,sp); box.appendChild(d); } } }

// two mouse buttons at once: browsers send no second pointerdown/pointerup for a chord, so listen to the mouse events for the second button
canvas.addEventListener('mousedown',e=>{ if(G.state!=='play'||isTouch) return; const other=e.buttons&~(e.button===0?1:e.button===2?2:0); if(!other) return;
  if(e.button===0){ if(P.archer||contestAim()) bowDown(); else FEAT.atkDown(); } else if(e.button===2) FEAT.blockDown(); });
window.addEventListener('mouseup',e=>{ if(isTouch||!e.buttons) return;
  if(e.button===0){ if(P.drawing) bowUp(); else FEAT.atkUp(); } else if(e.button===2) FEAT.blockUp(); });
/* ======================================================================
   34. RENDER DIET: one draw call per person, props merged with their colours in the vertices
   (and darkened where they meet the ground), nothing drawn beyond the haze, shadows only close by,
   and a «weak PC» preset; then rim light on people, colour grading per hour, and combat flashes.
   ====================================================================== */
// ---------- people: the seven skinned parts of the rig become one, the hats and gear on the head and hips become one per look ----------
function bakeSkinned(h){
  const all=[]; h.root.traverse(o=>{ if(o.isSkinnedMesh) all.push(o); });
  // parts that hang off the same node with the same transform can share one mesh; take the largest such set
  const sets=new Map(); for(const o of all){ const k=o.parent.uuid+'|'+o.position.toArray().map(v=>v.toFixed(4))+'|'+o.quaternion.toArray().map(v=>v.toFixed(4))+'|'+o.scale.toArray().map(v=>v.toFixed(4)); (sets.get(k)||sets.set(k,[]).get(k)).push(o); }
  let list=[]; for(const v of sets.values()) if(v.length>list.length) list=v;
  if(list.length<2) return 0; const a=list[0], par=a.parent;
  for(const o of list){ const m=o.material; if(o.parent!==par||!o.visible||Array.isArray(m)||!m||m.map||m.transparent||!o.bindMatrix.equals(a.bindMatrix)||!o.position.equals(a.position)||!o.quaternion.equals(a.quaternion)||!o.scale.equals(a.scale)||o.geometry.morphAttributes&&Object.keys(o.geometry.morphAttributes).length) return 0; }
  const bones=[], inv=[], idx=new Map();
  for(const o of list){ const S=o.skeleton; for(let i=0;i<S.bones.length;i++){ const b=S.bones[i]; if(!idx.has(b)){ idx.set(b,bones.length); bones.push(b); inv.push(S.boneInverses[i]); } else if(!inv[idx.get(b)].equals(S.boneInverses[i])){ const A=inv[idx.get(b)].elements, B=S.boneInverses[i].elements; for(let k=0;k<16;k++) if(Math.abs(A[k]-B[k])>1e-4) return 0; } } }
  let nv=0, ni=0; for(const o of list){ const g=o.geometry; nv+=g.attributes.position.count; ni+=g.index?g.index.count:g.attributes.position.count; }
  const Pp=new Float32Array(nv*3), Nn=new Float32Array(nv*3), Cc=new Float32Array(nv*3), SI=new Uint16Array(nv*4), SW=new Float32Array(nv*4), I=new Uint32Array(ni);
  let vo=0, io=0;
  for(const o of list){ const g=o.geometry, pa=g.attributes.position, na=g.attributes.normal, si=g.attributes.skinIndex, sw=g.attributes.skinWeight, c=o.material.color, map=o.skeleton.bones.map(b=>idx.get(b)), n=pa.count;
    for(let i=0;i<n;i++){ const v=vo+i; Pp[v*3]=pa.getX(i); Pp[v*3+1]=pa.getY(i); Pp[v*3+2]=pa.getZ(i);
      if(na){ Nn[v*3]=na.getX(i); Nn[v*3+1]=na.getY(i); Nn[v*3+2]=na.getZ(i); }
      Cc[v*3]=c.r; Cc[v*3+1]=c.g; Cc[v*3+2]=c.b;
      SI[v*4]=map[si.getX(i)]||0; SI[v*4+1]=map[si.getY(i)]||0; SI[v*4+2]=map[si.getZ(i)]||0; SI[v*4+3]=map[si.getW(i)]||0;
      SW[v*4]=sw.getX(i); SW[v*4+1]=sw.getY(i); SW[v*4+2]=sw.getZ(i); SW[v*4+3]=sw.getW(i); }
    if(g.index){ const ix=g.index; for(let k=0;k<ix.count;k++) I[io+k]=ix.getX(k)+vo; io+=ix.count; } else { for(let k=0;k<n;k++) I[io+k]=vo+k; io+=n; }
    vo+=n; }
  const geo=new T3.BufferGeometry(); geo.setAttribute('position',new T3.BufferAttribute(Pp,3)); geo.setAttribute('normal',new T3.BufferAttribute(Nn,3)); geo.setAttribute('color',new T3.BufferAttribute(Cc,3));
  geo.setAttribute('skinIndex',new T3.Uint16BufferAttribute(SI,4)); geo.setAttribute('skinWeight',new T3.BufferAttribute(SW,4)); geo.setIndex(new T3.BufferAttribute(I,1));
  geo.computeBoundingSphere(); if(geo.boundingSphere) geo.boundingSphere.radius*=1.9; geo._bsBig=true;
  const mat=a.material.clone(); mat.color.set(0xffffff); mat.vertexColors=true; mat.name='baked';
  const mesh=new T3.SkinnedMesh(geo,mat); mesh.name='baked'; mesh.position.copy(a.position); mesh.quaternion.copy(a.quaternion); mesh.scale.copy(a.scale);
  mesh.castShadow=true; mesh.receiveShadow=false; mesh.frustumCulled=true; par.add(mesh); mesh.bind(new T3.Skeleton(bones,inv),a.bindMatrix);
  for(const o of list){ par.remove(o); const i=h.mats.indexOf(o.material); if(i>=0) h.mats.splice(i,1); }
  h.mats.push(mat); h._orig=null; return list.length-1; }
const VC_MATS=new Map();
function vcMat(m){ const key=[m.type,m.emissive?m.emissive.getHexString():'',(m.emissiveIntensity||1).toFixed(2),(m.roughness||0).toFixed(2),(m.metalness||0).toFixed(2),m.flatShading?1:0,m.side,m.polygonOffset?1:0,m.depthTest?1:0].join('|');
  let r=VC_MATS.get(key); if(!r){ r=m.clone(); r.color.set(0xffffff); r.vertexColors=true; r.map=null; grainify(r); VC_MATS.set(key,r); } return r; }
// merge the plain meshes under a holder (head, hips) into one mesh per material look, colours in the vertices
function bakeAcc(h,holder,share){ if(!holder) return 0; holder.updateMatrixWorld(true); const inv=new T3.Matrix4().copy(holder.matrixWorld).invert(), M=new T3.Matrix4(), buckets=new Map(), dead=[];
  holder.traverse(o=>{ if(!o.isMesh||o.isSkinnedMesh||o===holder||!o.visible) return; const m=o.material; if(!m||Array.isArray(m)||m.map||m.transparent||!(m.isMeshStandardMaterial||m._matte)||o.renderOrder) return;
    let p=o, skip=false; while(p&&p!==holder){ if(!p.visible||(p.userData&&(p.userData.flag||p.userData.gl||p.userData.full))) skip=true; p=p.parent; } if(skip) return;
    let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(); if(!geo.attributes.normal) geo.computeVertexNormals(); const sc=new V().setFromMatrixScale(o.matrixWorld), ag=geo.attributes.aG?geo.attributes.aG.array:grainOf(geo,m,sc.x,sc.y,sc.z,o.geometry.type); M.multiplyMatrices(inv,o.matrixWorld); geo.applyMatrix4(M);
    const key=vcMat(m).uuid; const b=buckets.get(key)||{m,pos:[],nrm:[],col:[],ag:[],cast:false}; b.ag.push(ag); const n=geo.attributes.position.count, c=new Float32Array(n*3); for(let i=0;i<n;i++){ c[i*3]=m.color.r; c[i*3+1]=m.color.g; c[i*3+2]=m.color.b; }
    b.pos.push(geo.attributes.position.array); b.nrm.push(geo.attributes.normal.array); b.col.push(c); b.cast=b.cast||o.castShadow; buckets.set(key,b); dead.push(o); });
  if(dead.length<2) return 0;
  for(const o of dead){ if(o.parent) o.parent.remove(o); if(h&&h.mats){ const i=h.mats.indexOf(o.material); if(i>=0) h.mats.splice(i,1); } }
  for(const b of buckets.values()){ const cat=arr=>{ const n=arr.reduce((s,a)=>s+a.length,0), out=new Float32Array(n); let off=0; for(const a of arr){ out.set(a,off); off+=a.length; } return out; };
    const geo=new T3.BufferGeometry(); geo.setAttribute('position',new T3.BufferAttribute(cat(b.pos),3)); geo.setAttribute('normal',new T3.BufferAttribute(cat(b.nrm),3)); geo.setAttribute('color',new T3.BufferAttribute(cat(b.col),3)); geo.setAttribute('aG',new T3.BufferAttribute(cat(b.ag),3)); geo.computeBoundingSphere();
    const mat=share?vcMat(b.m):(()=>{ const x=b.m.clone(); x.color.set(0xffffff); x.vertexColors=true; return grainify(x); })();
    const mesh=new T3.Mesh(geo,mat); mesh.castShadow=b.cast; holder.add(mesh); if(h&&h.mats&&!share) h.mats.push(mat); }
  return dead.length-buckets.size; }
let BAKED=0;
function bakeChar(e){ if(!e||!e.h||!e.h.skel||e.h._baked||e.h.real||e.h===P.h||e.champ||e.dcfg) return; const h=e.h; h._baked=true;
  try{ BAKED+=bakeSkinned(h); BAKED+=bakeAcc(h,h.headH,false); BAKED+=bakeAcc(h,h.hipsH,false); const hair=h.root&&h.root.getObjectByName('NurbsPath001'); if(hair) BAKED+=bakeAcc(h,hair,false); }catch(err){ console.warn('bake',err); } }
function bakeHorse(H){ if(!H||!H.skel||H._baked||H===P.H||!H.model) return; H._baked=true; try{ BAKED+=bakeSkinned({root:H.model,mats:H.mats}); }catch(err){ console.warn('bake horse',err); } }
const BAKE_Q=[];
for(const e of ents){ BAKE_Q.push(e); }
{ const _mk34=mkEnt; mkEnt=function(kind,x,z,facing,o){ const e=_mk34(kind,x,z,facing,o); BAKE_Q.push(e); return e; }; }
// a few people per frame, as many as fit in the frame's budget (at least one), so the first seconds do not stutter
function bakeTick(end){ let n=0; while(BAKE_Q.length&&n<12&&(n<1||performance.now()<end)){ const e=BAKE_Q.shift(); n++; if(!e||e.dead||!e.root||!e.root.parent) continue; bakeChar(e); if(e.H) bakeHorse(e.H); } }

// ---------- props: groups and loose meshes standing still are merged by look ----------
function dietRefs(){ const keep=new Set(), seen=new Set();
  const visit=(v,d)=>{ if(!v||typeof v!=='object'||seen.has(v)||d>4) return; seen.add(v); if(v.isObject3D){ keep.add(v); return; } if(v.isMaterial||v.isTexture||v.isBufferGeometry||v.isVector3||v.isColor||v.nodeType) return;
    if(Array.isArray(v)){ for(const x of v) visit(x,d+1); return; } if(v instanceof Map||v instanceof Set){ for(const x of v.values()) visit(x,d+1); return; } for(const k in v){ try{ visit(v[k],d+1); }catch(err){} } };
  const roots={G:()=>G,J:()=>J,NIGHT:()=>NIGHT,CT:()=>CT,PROPS:()=>PROPS,fires:()=>fires,pWagons:()=>pWagons,PLAQUES:()=>PLAQUES,campNPC:()=>campNPC,D:()=>D,DUELS:()=>DUELS,COWS:()=>COWS,
    ARENA_TORCHES:()=>ARENA_TORCHES,ARENA_RIBBONS:()=>ARENA_RIBBONS,ARENA_INCENSE:()=>ARENA_INCENSE,HS:()=>HS,RACK:()=>RACK,flock:()=>flock,dogs:()=>dogs,OXEN:()=>OXEN,SENTRY:()=>SENTRY,BARROWS:()=>BARROWS,
    grazers:()=>grazers,NARROWS:()=>NARROWS,stuckArrows:()=>stuckArrows,MIST:()=>MIST,CLOUDS:()=>CLOUDS,FACE:()=>FACE,LMGR:()=>LMGR,FIRE_LIGHTS:()=>FIRE_LIGHTS,VET:()=>VET,FALC:()=>FALC,NET:()=>NET,TRIZNA:()=>TRIZNA,WILD:()=>WILD,HAWK:()=>HAWK,BRG:()=>BRG,STP:()=>STP,WKEEP:()=>WKEEP,STWING:()=>ST.wing.map(o=>o.q).concat(ST.wing.flatMap(o=>o.q.children))};
  for(const k in roots){ try{ visit(roots[k](),0); }catch(err){} }
  return keep; }
// runs as a job a few milliseconds per frame: merging all ~300 prop groups at once froze the game for most of a second
// at the start and again after every change of phase
function* dietMergeJob(){ const entRoots=new Set(ents.map(e=>e.root)), keep=dietRefs();
  const loose=new Map(), CELL=28;
  const holdIn=o=>{ let p=o.parent; while(p&&p!==scene){ if(keep.has(p)||entRoots.has(p)) return true; p=p.parent; } return false; };
  for(const c of scene.children.slice()){ if(c.parent!==scene||entRoots.has(c)||c===camera||!c.visible||holdIn(c)) continue; if(c.isMesh&&keep.has(c)) continue;
    if(c.isMesh){ if(c.isSkinnedMesh||c.isInstancedMesh||c.children.length||c.renderOrder) continue; const m=c.material; if(!m||Array.isArray(m)||m.map||m.transparent||!(m.isMeshStandardMaterial||m._matte)) continue; const g=c.geometry; if(!g.boundingSphere) g.computeBoundingSphere(); if(!g.boundingSphere||g.boundingSphere.radius*Math.max(c.scale.x,c.scale.y,c.scale.z)>6) continue;
      const k=Math.floor(c.position.x/CELL)+','+Math.floor(c.position.z/CELL); (loose.get(k)||loose.set(k,[]).get(k)).push(c); continue; }
    if(c.isGroup||c.type==='Object3D'){ let bad=false; c.traverse(o=>{ if(o.isSkinnedMesh||o.isInstancedMesh) bad=true; }); if(bad) continue; DIET.mergedN=(DIET.mergedN||0)+mergeStatic(c,o=>o!==c&&keep.has(o)); yield; } }
  for(const arr0 of loose.values()){ const arr=arr0.filter(o=>o.parent===scene); if(arr.length<3) continue; const g=new T3.Group(); scene.add(g); for(const o of arr){ scene.remove(o); g.add(o); } const n=mergeStatic(g); if(!n){ for(const o of arr.slice()){ g.remove(o); scene.add(o); } scene.remove(g); } else DIET.mergedN=(DIET.mergedN||0)+n; yield; }
  DIET.scanT=0; }

// ---------- nothing is drawn beyond the haze; small things only close by; small things cast no shadow ----------
const _ds=new T3.Sphere();
function* dietScanJob(){ const entRoots=new Set(ents.map(e=>e.root)), have=DIET.set||(DIET.set=new WeakSet());
  // landmarks (wagons, tents, kibitkas) are drawn out to the haze at any quality: the convoy has to be seen from the kurgan
  // a slice of the scene per step (the whole scene in one go cost a frame every four seconds)
  const stack=[[scene,false,false]]; let k=0;
  while(stack.length){ const it=stack.pop(), o=it[0]; let inEnt=it[1], mark=it[2]; if(++k%300===0) yield;
    if(o.isMesh) matteAll(o.material); if(entRoots.has(o)) inEnt=true; if(o.userData&&o.userData.landmark) mark=true; if(o===camera) continue;
    if(o.isInstancedMesh&&o.userData.chunkR&&!have.has(o)){ have.add(o); DIET.list.push({o,r:o.userData.chunkR,haze:true}); }
    if(inEnt&&o.isMesh&&!o.isSkinnedMesh&&!o.isInstancedMesh&&!have.has(o)&&o.geometry&&o.geometry.attributes&&o.geometry.attributes.position){ const g=o.geometry, tri=(g.index?g.index.count:g.attributes.position.count)/3; if(!g.boundingSphere) g.computeBoundingSphere(); o.updateMatrixWorld(); const rr=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis();
      if(rr<0.3){ o.userData._cs0=false; o.castShadow=false; } if(rr<1.5){ have.add(o); DIET.list.push({o,r:rr,ent:true}); } }
    if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!inEnt&&!have.has(o)&&o.geometry&&o.geometry.attributes&&o.geometry.attributes.position){ have.add(o); const g=o.geometry; if(!g.boundingSphere) g.computeBoundingSphere();
      if(g.boundingSphere&&isFinite(g.boundingSphere.radius)){ o.updateMatrixWorld(); const r=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis(); if(r<0.45&&o.castShadow){ o.castShadow=false; } if(r<40) DIET.list.push(mark?{o,r,haze:true}:{o,r}); } }
    for(let i=o.children.length-1;i>=0;i--) stack.push([o.children[i],inEnt,mark]); } }
// advance a job until the frame's budget is spent; at least one step, so a job always moves on
function dietRun(k,end){ const it=DIET[k]; if(!it) return; try{ do{ if(it.next().done){ DIET[k]=null; return; } }while(performance.now()<end); }catch(err){ console.warn(k,err); DIET[k]=null; } }
function dietCull(){ const L=DIET.list; if(!L.length) return; const cp=camera.position, fogFar=ULTRA.on?1500:(scene.fog&&scene.fog.far)||300, n=Math.min(L.length,600);
  for(let k=0;k<n;k++){ if(DIET.i>=L.length) DIET.i=0; const it=L[DIET.i], o=it.o;
    if(!o.parent){ L[DIET.i]=L[L.length-1]; L.pop(); continue; } DIET.i++;
    _ds.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); const d=_ds.center.distanceTo(cp)-it.r, lim=it.haze?fogFar*1.02:it.ent?Math.min(fogFar*1.02,(70+it.r*60)*DIET.view):Math.min(fogFar*1.02,(45+it.r*30)*DIET.view);
    const cull=d>lim; if(cull!==!!it.c){ it.c=cull; o.layers.set(cull?1:0); } } }
function dietShadows(){ const px=P.pos.x, pz=P.pos.z, R=DIET.weak?0:ULTRA.on?(TOP()===2?110:64):32, NEAR=new Set();
  if(R>0){ const c=[]; for(const e of ents){ if(!e.root||e.root.visible===false) continue; const d=Math.hypot(e.pos.x-px,e.pos.z-pz); if(d<R) c.push([d,e]); } c.sort((a,b)=>a[0]-b[0]); for(let i=0;i<c.length&&i<(ULTRA.on?(TOP()===2?70:32):12);i++) NEAR.add(c[i][1]); }
  for(const e of ents){ if(!e.root) continue; const near=NEAR.has(e); if(near===e._shNear) continue; e._shNear=near;
    e.root.traverse(m=>{ if(!m.isMesh) return; if(m.userData._cs0===undefined) m.userData._cs0=m.castShadow; m.castShadow=near&&m.userData._cs0; }); } }

// ---------- the «weak PC» preset ----------
function dietApply(){ const weak=QUAL.mode==='weak'||DIET.autoWeak; DIET.weak=weak; DIET.view=weak?0.6:1; DIET.entFar=weak?80:140;
  renderer.toneMapping=(composer&&!weak)?T3.NoToneMapping:T3.ACESFilmicToneMapping; if(weak){ if(QUAL.level<4) applyQuality(4); } dietShadows(); }
QLEVEL.weak=4; QNAMES.weak='слабкий ПК';
{ const sel=document.querySelector('select[data-k="q"]'); if(sel&&!sel.querySelector('option[value="weak"]')){ const o=document.createElement('option'); o.value='weak'; o.textContent='слабкий ПК'; sel.appendChild(o); } }
{ const _as=applySets; applySets=function(){ _as(); dietApply(); }; }
{ const _qt=qualityTick; qualityTick=function(real){ _qt(real); if(QUAL.mode!=='auto'||G.state!=='play'||G.cine||QUAL.grace<QGRACE||real>=0.25) return;
    if(!DIET.autoWeak){ if(QUAL.level>=4){ DIET.slowT=Math.max(0,(DIET.slowT||0)+(real>1/24?real:-real*0.5)); if(DIET.slowT>8){ DIET.autoWeak=true; DIET.okT=0; dietApply(); toast('Увімкнено режим «слабкий ПК»: без ефектів і тіней, коротший огляд'); } } else DIET.slowT=0; }
    else { DIET.okT=QUAL.lastFps>=Math.min(55,REFRESH.hz*0.92)?(DIET.okT||0)+real:0;
      if(DIET.okT>20){ DIET.autoWeak=false; DIET.slowT=0; DIET.okT=0; dietApply(); toast('Гра йде плавно: повертаю тіні й ефекти'); } } }; }

// ---------- beauty: rim light on people and horses ----------
const RIM={value:new T3.Color(0,0,0)};
function rimify(m){ if(!m||m.userData.rim||!(m.isMeshStandardMaterial||m._matte)) return; m.userData.rim=true; const prev=m.onBeforeCompile;
  m.onBeforeCompile=function(sh,r){ if(prev) prev.call(this,sh,r); sh.uniforms.uRim=RIM; sh.fragmentShader='uniform vec3 uRim;\n'+sh.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=uRim*pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),3.0);\n#include <opaque_fragment>'); };
  const pk=m.customProgramCacheKey; m.customProgramCacheKey=function(){ return (pk?pk.call(this):'')+'|rim'; }; m.needsUpdate=true; }
function rimChar(h){ if(!h||!h.mats) return; for(const m of h.mats) rimify(m); }
const _rc=new T3.Color(), _rc2=new T3.Color();
function rimTick(){ const S=todSample(TOD.cur); _rc.copy(S.sun).lerp(_rc2.set('#ffffff'),0.35); const low=clamp((0.45-S.el)/0.4,0,1); RIM.value.copy(_rc).multiplyScalar((0.10+0.28*low)*(1-S.night)); RIM.value.add(_rc2.set('#6f8cff').multiplyScalar(0.16*S.night)); }

// ---------- beauty: colour grading by hour and place (lift the blacks, tint the mids, a little contrast) ----------
if(FIN){ FIN.uniforms.uLift={value:new T3.Vector3(0.01,0.012,0.02)}; FIN.uniforms.uMid={value:new T3.Vector3(1,1,1)}; FIN.uniforms.uCon={value:1.04};
  FIN.material.uniforms=FIN.uniforms;
  FIN.material.fragmentShader=FIN.material.fragmentShader.replace('uniform float uSharp;','uniform float uSharp; uniform vec3 uLift; uniform vec3 uMid; uniform float uCon;')
    /* the contrast bends in the middle and leaves the ends alone: a straight line about 0.5 cut everything darker than a quarter to one flat black */
    .replace('c=clamp((c-0.5)*1.03+0.5,0.,1.);','{ vec3 g=sqrt(clamp(c,0.,1.)); g+=(uCon-1.0)*4.5*g*(1.0-g)*(2.0*g-1.0)*(0.35+0.65*g); c=g*g; } { float m=4.0*l*(1.0-l); c*=mix(vec3(1.0),uMid,m); c=uLift+c*(1.0-uLift); }');
  FIN.material.needsUpdate=true; }
const GRADE=[{t:0.0,lift:[0.002,0.003,0.008],mid:[0.9,0.96,1.1],con:1.06},{t:0.14,lift:[0.01,0.011,0.02],mid:[1.05,0.99,0.95],con:1.07},{t:0.36,lift:[0.004,0.005,0.008],mid:[1.03,1.01,0.97],con:1.1},
  {t:0.6,lift:[0.006,0.006,0.009],mid:[1.04,1.0,0.94],con:1.1},{t:0.8,lift:[0.007,0.008,0.013],mid:[1.03,0.99,0.95],con:1.09},{t:1.0,lift:[0.002,0.003,0.008],mid:[0.9,0.96,1.1],con:1.06}];
function gradeTick(){ if(!FIN||!FIN.uniforms.uLift) return; let t=((TOD.cur%1)+1)%1, i=0; while(i<GRADE.length-2&&GRADE[i+1].t<t) i++; const A=GRADE[i], B=GRADE[i+1], k=clamp((t-A.t)/(B.t-A.t),0,1);
  const fight=(NET.on||D.on)?1:0, L=FIN.uniforms.uLift.value, M=FIN.uniforms.uMid.value;
  L.set(lerp(A.lift[0],B.lift[0],k),lerp(A.lift[1],B.lift[1],k),lerp(A.lift[2],B.lift[2],k)); M.set(lerp(A.mid[0],B.mid[0],k),lerp(A.mid[1],B.mid[1],k),lerp(A.mid[2],B.mid[2],k));
  FIN.uniforms.uCon.value=lerp(A.con,B.con,k)+0.04*fight; }

// ---------- beauty: the screen edge flashes with the moment of the fight ----------
const edgeEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;transition:opacity .35s ease-out'; document.body.appendChild(d); return d; })();
let edgeT=0;
function edgeFlash(col,str){ edgeEl.style.transition='none'; edgeEl.style.background='radial-gradient(ellipse at center,transparent 52%,'+col+' 100%)'; edgeEl.style.opacity=String(clamp(str,0.1,0.9)); void edgeEl.offsetWidth; edgeEl.style.transition='opacity .45s ease-out'; edgeT=0.06; }
function edgeTick(dt){ if(edgeT>0){ edgeT-=dt; if(edgeT<=0) edgeEl.style.opacity='0'; } }
FEAT.edgeFlash=edgeFlash;
{ const _hp=FEAT.heroParry; FEAT.heroParry=function(){ _hp(); edgeFlash('rgba(242,198,92,.75)',0.75); }; }
{ const _od=FEAT.onDeal; FEAT.onDeal=function(dmg){ _od(dmg); if(!P.mounted) edgeFlash(STANCE[P.stance|0].col+'99',dmg>=20?0.6:0.32); }; }
{ const _db=FEAT.duelBlock; FEAT.duelBlock=function(dmg,fx,fz,o){ const r=_db(dmg,fx,fz,o); if(r) edgeFlash('rgba(170,200,255,.6)',0.35); return r; }; }
{ const _cs=cycleStance; cycleStance=function(){ _cs(); edgeFlash(STANCE[P.stance|0].col+'aa',0.4); }; }

