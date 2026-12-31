/* ===== Scenery from the Quaternius packs: pine groves, wispy grass near the camera, stone paving at the ford and the shrine ===== */
const TEX_CACHE={};
// the Quaternius scenery textures, one file each in textures/ (the material names in the .glb files point here)
const TEX_FILES={Bark_NormalTree:'textures/Bark_NormalTree.jpg',Leaves_Pine:'textures/Leaves_Pine.png',PathRocks:'textures/PathRocks.jpg'};
function texByName(name){ if(TEX_CACHE[name]!==undefined) return TEX_CACHE[name]; const url=TEX_FILES[name]; if(!url){ TEX_CACHE[name]=null; return null; }
  const t=new T3.Texture(); t.flipY=false; t.colorSpace=T3.SRGBColorSpace; t.wrapS=t.wrapT=T3.RepeatWrapping; t.anisotropy=4; TEX_CACHE[name]=t;
  const done=img=>{ t.image=img; t.needsUpdate=true; }, viaImg=()=>{ const im=new Image(); im.onload=()=>done(im); im.src=url; };
  if(window.createImageBitmap&&window.fetch) fetch(url).then(r=>r.ok?r.blob():Promise.reject(r.status)).then(bl=>createImageBitmap(bl)).then(done).catch(viaImg); else viaImg();
  return t; }
function modelParts(g){ const out=[]; if(!g||!g.scene) return out; g.scene.updateMatrixWorld(true);
  g.scene.traverse(o=>{ if(!o.isMesh) return; const geo=o.geometry.clone(); geo.applyMatrix4(o.matrixWorld); const m=o.material.clone(); m.metalness=0; m.roughness=1; const tx=texByName(m.name); if(tx) m.map=tx;
    if(/leaf|leaves/i.test(m.name||'')) m.transparent=true;
    if(m.transparent||/leaf|leaves/i.test(m.name||'')){ m.transparent=false; m.alphaTest=0.45; m.side=T3.DoubleSide; m.depthWrite=true; }
    out.push({geo,mat:m}); }); return out; }
// split a static instanced group into cells with honest bounds: what is off screen or lost in the haze is skipped
function chunkStatic(im,cell){ cell=cell||96; const n=im.count, made=[]; if(!n) return made;
  const src=im.geometry; if(!src.boundingSphere) src.computeBoundingSphere(); const bs=src.boundingSphere, m4=new T3.Matrix4(), c=new V(), col=new T3.Color(), cells=new Map();
  for(let i=0;i<n;i++){ im.getMatrixAt(i,m4); const k=Math.floor(m4.elements[12]/cell)+'|'+Math.floor(m4.elements[14]/cell); let a=cells.get(k); if(!a){ a=[]; cells.set(k,a); } a.push(i); }
  for(const idx of cells.values()){ const g=new T3.BufferGeometry(); if(src.index) g.setIndex(src.index); for(const k in src.attributes) g.setAttribute(k,src.attributes[k]); for(const gr of src.groups) g.addGroup(gr.start,gr.count,gr.materialIndex);
    const part=new T3.InstancedMesh(g,im.material,idx.length), box=new T3.Box3(); let rMax=0;
    idx.forEach((i,j)=>{ im.getMatrixAt(i,m4); part.setMatrixAt(j,m4); if(im.instanceColor){ im.getColorAt(i,col); part.setColorAt(j,col); } c.copy(bs.center).applyMatrix4(m4); rMax=Math.max(rMax,bs.radius*m4.getMaxScaleOnAxis()); box.expandByPoint(c); });
    const sp=new T3.Sphere(); box.getBoundingSphere(sp); sp.radius+=rMax; g.boundingSphere=sp; part.boundingSphere=sp.clone();/* already in the world: left to itself three.js would move it by every instance again, and walls and roofs vanished with the view */
    part.castShadow=im.castShadow; part.receiveShadow=im.receiveShadow; part.renderOrder=im.renderOrder; part.position.copy(im.position); part.quaternion.copy(im.quaternion); part.scale.copy(im.scale);
    part.frustumCulled=true; part.userData.chunkR=sp.radius; scene.add(part); made.push(part); } return made; }
function instancedParts(parts,list,shadow){ if(!list.length) return; parts.forEach(p=>{ const im=new T3.InstancedMesh(p.geo,p.mat,list.length), o=new T3.Object3D();
  list.forEach((q,i)=>{ o.position.set(q.x,q.y,q.z); o.rotation.set(q.rx||0,q.ry||0,q.rz||0); o.scale.set(q.s,q.sy||q.s,q.s); o.updateMatrix(); im.setMatrixAt(i,o.matrix); if(q.c) im.setColorAt(i,q.c); });
  im.castShadow=shadow!==false; im.receiveShadow=true; chunkStatic(im); }); }
function windify(m,H){ m.onBeforeCompile=sh=>{ sh.uniforms.uWindT=WIND_T; sh.uniforms.uStorm=STORM_U; sh.uniforms.uBurn=BURN_U.uBurn; sh.vertexShader='uniform float uWindT; uniform float uStorm; uniform sampler2D uBurn;\n'+sh.vertexShader.replace('#include <project_vertex>',`
  vec4 mvPosition = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
  #endif
  float hgt = clamp( position.y / ${H.toFixed(2)}, 0.0, 1.0 );
  float wave = sin( uWindT*1.8 + mvPosition.x*0.11 + mvPosition.z*0.07 );
  float gust = 0.5 + 0.5*sin( uWindT*0.42 + mvPosition.x*0.022 - mvPosition.z*0.017 );
  float bend = ( 0.08 + 0.42*gust*(0.65+0.35*wave) ) * hgt * hgt * (1.0+uStorm*1.3);
  ${H<3?'mvPosition.y -= 2.4*smoothstep(0.25,0.9,dot(texture2D(uBurn,'+BURN_UV('mvPosition.xz')+').rb,vec2(1.0)));':''}
  mvPosition.x += bend*0.85; mvPosition.z += bend*0.5; mvPosition.y -= bend*0.25;
  mvPosition = modelViewMatrix * mvPosition;
  gl_Position = projectionMatrix * mvPosition;`); }; }
function grassFree(x,z){ return !(inArena(x,z)||Math.hypot(x-SELO.x,z-SELO.z)<33||riverVd(x,z)<12||Math.hypot(x-CAMP.x-80,z-CAMP.z+12)<19||Math.hypot(x-CAMP.x+85,z-CAMP.z-55)<10.5||scorchAt(x,z)>0.3||Math.hypot(x-CAMP.x,z-CAMP.z)<72||Math.hypot(x-PCAMP.x,z-PCAMP.z)<20||trailDist(x,z)<1.8||Math.hypot(x-SHRINE.x,z-SHRINE.z)<8.5); }
// groves of the river valley and the ravines, as in Herodotus' Hylaea: oaks on the slopes, white willows and black poplars by the water. No firs grow in this steppe
{ const T=['oak','willow','poplar'].map((k,i)=>[treeParts(k,11+i),treeParts(k,31+i)]), L=[[[],[]],[[],[]],[[],[]]];
  [{x:-125,z:268,n:14,r:26},{x:98,z:276,n:12,r:22},{x:-72,z:204,n:8,r:14},{x:152,z:196,n:10,r:22},{x:-160,z:352,n:10,r:24},{x:48,z:500,n:6,r:16},{x:-150,z:470,n:7,r:18},{x:170,z:80,n:7,r:16}].forEach(gr=>{
    for(let i=0;i<gr.n;i++){ const a=rand(0,TAU), r=Math.sqrt(Math.random())*gr.r, x=gr.x+Math.sin(a)*r, z=gr.z+Math.cos(a)*r, wet=Math.abs(z-riverZ(x));
      if(wet<13||inArena(x,z)||trailDist(x,z)<9||Math.hypot(x-CAMP.x,z-CAMP.z)<125||Math.hypot(x-SHRINE.x,z-SHRINE.z)<14) continue;
      const k=wet<34?(Math.random()<0.62?1:2):Math.random()<0.75?0:2; L[k][(Math.random()*2)|0].push({x,y:groundH(x,z)-0.12,z,ry:rand(0,TAU),s:rand(0.8,1.25)}); obstacles.push({x,z,r:0.6}); } });
  L.forEach((q,k)=>q.forEach((l,v)=>instancedParts(T[k][v],l))); }
// shrubs grown by rule (03b-trees.js): hazel thickets on the damp terraces along the river and on the rims of the ravine,
// low bushes on the river banks and down the ravine slopes; both sway with the feather-grass wind
{ const HZ=[hazelParts(1),hazelParts(2)], GB=[hazelParts(3)];
  const bad=x=>(x.x<WB.x0+6||x.x>WB.x1-6||x.z<WB.z0+6||x.z>WB.z1-6||Math.abs(x.z-riverZ(x.x))<x.riv||inArena(x.x,x.z)||Math.hypot(x.x+30,x.z+150)<25||Math.hypot(x.x-RAVSPOT.x,x.z-RAVSPOT.z)<7||Math.hypot(x.x-150,x.z-riverZ(150)+16)<21||trailDist(x.x,x.z)<6||Math.hypot(x.x-CAMP.x,x.z-CAMP.z)<95||Math.hypot(x.x-PCAMP.x,x.z-PCAMP.z)<28
    ||Math.hypot(x.x-FORD.x,x.z-FORD.z)<18||Math.hypot(x.x-SHRINE.x,x.z-SHRINE.z)<14||scorchAt(x.x,x.z)>0.3);
  // late-summer leaves: each bush a little drier and warmer than the next
  const tint=()=>new T3.Color().setRGB(rand(0.86,1),rand(0.84,0.96),rand(0.66,0.82));
  const rv=RAV_B, ru=RAV_A, rl=Math.hypot(rv.x-ru.x,rv.z-ru.z), rnx=-(rv.z-ru.z)/rl, rnz=(rv.x-ru.x)/rl;
  const ravine=(off0,off1)=>{ const t=Math.random(), side=Math.random()<0.5?-1:1, o=rand(off0,off1)*side; return {x:lerp(ru.x,rv.x,t)+rnx*o, z:lerp(ru.z,rv.z,t)+rnz*o}; };
  const bank=(d0,d1)=>{ const x=rand(WB.x0+10,WB.x1-10), side=Math.random()<0.5?-1:1; return {x, z:riverZ(x)+side*rand(d0,d1)}; };
  if(HZ.length){ const L=[];
    // a few thickets along each bank, plus single trees on the ravine rims
    for(let k=0;k<9;k++){ const c=bank(15,26); for(let i=0;i<4;i++){ const p={x:c.x+rand(-7,7),z:c.z+rand(-4,4),riv:14}; if(bad(p)) continue; L.push({x:p.x,y:groundH(p.x,p.z)-0.1,z:p.z,ry:rand(0,TAU),s:rand(0.7,1.05),c:tint()}); obstacles.push({x:p.x,z:p.z,r:0.8}); } }
    for(let i=0;i<7;i++){ const q=ravine(10,14), p={x:q.x,z:q.z,riv:14}; if(bad(p)) continue; L.push({x:p.x,y:groundH(p.x,p.z)-0.1,z:p.z,ry:rand(0,TAU),s:rand(0.6,0.9),c:tint()}); obstacles.push({x:p.x,z:p.z,r:0.8}); }
    HZ.forEach((h,v)=>instancedParts(h,L.filter((_,i)=>i%2===v))); }
  if(GB.length){ const L=[];
    for(let i=0;i<34;i++){ const q=bank(12.5,30), p={x:q.x,z:q.z,riv:12}; if(bad(p)) continue; L.push({x:p.x,y:groundH(p.x,p.z)-0.05,z:p.z,ry:rand(0,TAU),s:rand(0.34,0.5),c:tint()}); obstacles.push({x:p.x,z:p.z,r:0.5}); }
    for(let i=0;i<16;i++){ const q=ravine(5.5,10), p={x:q.x,z:q.z,riv:12}; if(bad(p)) continue; L.push({x:p.x,y:groundH(p.x,p.z)-0.05,z:p.z,ry:rand(0,TAU),s:rand(0.32,0.46),c:tint()}); obstacles.push({x:p.x,z:p.z,r:0.5}); }
    GB.forEach(h=>instancedParts(h,L)); }
  /* lone trees and bushes on the slopes of the ravine and along the road */
  { const O=[treeParts('oak',71),treeParts('oak',88)], A=[[],[]], B=[[],[]]; LONE.trees.forEach((t,i)=>A[i%2].push({x:t.x,y:groundH(t.x,t.z)-0.1,z:t.z,ry:rand(0,TAU),s:rand(0.55,0.75)})); LONE.bushes.forEach((b,i)=>B[i%2].push({x:b.x,y:groundH(b.x,b.z)-0.08,z:b.z,ry:rand(0,TAU),s:b.w*0.42,sy:b.h*0.62,c:tint()})); O.forEach((o,i)=>instancedParts(o,A[i])); HZ.forEach((h,i)=>instancedParts(h,B[i])); } }
// stone paving: stepping stones across the ford, a paved square around the ancestors' idol
{ const PT=modelParts(MODELS&&MODELS.path); if(PT.length){ const L=[];
    /* the ford has no paving: river stones lie there, 61-water-fire.js */
    for(let i=-1;i<=1;i++) for(let k=-1;k<=1;k++){ if(!i&&!k) continue; const x=SHRINE.x+i*2.05, z=SHRINE.z+k*2.05; L.push({x,y:groundH(x,z)-0.08,z,ry:((Math.random()*4)|0)*Math.PI/2,s:1}); }
    instancedParts(PT,L,false); } }
// wispy grass clumps streamed close around the camera, swaying with the same wind as the feather grass
/* which way the camera looks, in steps of 20 degrees; what stands behind it is not sent to the graphics card at all */
const VSEC={k:'',s:-1,h:0,v:new V()};
function viewSec(){ const d=camera.getWorldDirection(VSEC.v), st=Math.PI/9; VSEC.s=Math.abs(d.y)>0.72?-1:Math.round(Math.atan2(d.x,d.z)/st); VSEC.h=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)+st*0.5+0.12; return VSEC.s+'|'+Math.round(VSEC.h*10); }
function secSees(x,z,px,pz,r){ if(VSEC.s===-1) return true; const dx=x-px, dz=z-pz, D=Math.hypot(dx,dz); if(D<r*1.6) return true; const a=angDiff(VSEC.s*Math.PI/9,Math.atan2(dx,dz)); return Math.abs(a)<VSEC.h+Math.asin(Math.min(1,r/D)); }
let WISPY_UPDATE=()=>{}, WISPY_SET=[];
/* a tussock of the dry steppe grown here: narrow leaves that arch out of one root, darker and greener below, straw at the tips; the tall one is
   couch grass, with a few stalks that carry an ear */
function tussockGeo(n,ears,h0,h1,out,wd,seed){ const P0=[], N=[], C=[], I=[], r=mulberry(seed), c=new T3.Color(), K=[['#5a5531','#968b56','#cdbf92'],['#56603a','#878c50','#b9b37c'],['#64573a','#a18f61','#d6c69c']].map(q=>q.map(x=>new T3.Color(x)));
  for(let b=0;b<n+ears;b++){ const ear=b>=n, a=b*2.39996+r()*0.6, d=Math.sqrt(r())*0.11, h=(ear?1.08:h0+(h1-h0)*r())*(ear?h1*(0.9+0.2*r()):1), o=(ear?0.35:0.5+0.7*r())*out, la=a+(r()-0.5)*0.7, wa=la+Math.PI/2+(r()-0.5)*0.9, w=ear?wd*0.42:wd*(0.75+0.5*r()), S=ear?7:4, q=K[ear?2:(r()*3)|0], sx=Math.sin(a)*d, sz=Math.cos(a)*d, dr=ear?0.10:0.22+0.30*r(), v0=P0.length/3;
    for(let i=0;i<=S;i++){ const t=i/S, x=sx+Math.sin(la)*o*t*t, z=sz+Math.cos(la)*o*t*t, y=h*(t-dr*t*t*t), e=ear?(t<0.68?1:t<0.95?3.4*Math.sin((t-0.62)*8.6):0.5):1-Math.pow(t,1.7)*0.96; c.copy(q[0]).lerp(q[1],Math.min(1,t*1.8)).lerp(q[2],Math.max(0,t*1.7-0.7)).multiplyScalar(0.62+0.38*Math.min(1,t*2.2));
      for(const s of [-1,1]){ P0.push(x+Math.sin(wa)*w*e*s,y,z+Math.cos(wa)*w*e*s); N.push(Math.sin(la)*0.35,0.93,Math.cos(la)*0.35); C.push(c.r,c.g,c.b); } if(i<S){ const k=v0+i*2; I.push(k,k+1,k+2,k+1,k+3,k+2); } } }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(P0,3)); g.setAttribute('normal',new T3.Float32BufferAttribute(N,3)); g.setAttribute('color',new T3.Float32BufferAttribute(C,3)); g.setIndex(I); return g; }
{ const tm=()=>{ const m=new T3.MeshStandardMaterial({vertexColors:true,side:T3.DoubleSide,roughness:1}); return m; }, GS=[{geo:tussockGeo(46,0,0.34,0.62,0.34,0.0062,411),mat:tm()}], GT=[{geo:tussockGeo(34,7,0.55,1.02,0.42,0.0080,977),mat:tm()}];
  { const CELL=16, GR=3, SL=(GR*2+1)*(GR*2+1), PER=isTouch?2:4, zero=new T3.Matrix4().makeScale(0,0,0), o=new T3.Object3D(), col=new T3.Color();
    const tint=['#f0e8d4','#ddd5c0','#d2dabb','#fbf2de'];
    const mk=(p,H)=>{ const m=p.mat; m.color.set('#ffffff'); windify(m,H); const wd=m.onBeforeCompile; m.onBeforeCompile=function(sh,q){ wd.call(this,sh,q); sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);'); }; m.customProgramCacheKey=()=>'tussock'+H; const im=new T3.InstancedMesh(p.geo,m,SL*PER); im.frustumCulled=false; im.receiveShadow=true; im.castShadow=false; im.setColorAt(0,col.set('#fff')); im.userData.M=new Float32Array(SL*PER*16); im.userData.C=new Float32Array(SL*PER*3); scene.add(im); return im; };
    const meshes=[mk(GS[0],1.0),mk(GT[0],1.6)]; WISPY_SET=meshes;
    const seeded=sd=>()=>{ sd=(Math.imul(sd,1664525)+1013904223)|0; return (sd>>>0)/4294967296; };
    const slotCell=new Array(SL).fill(null), cellSlot=new Map(); let lastC=null;
    function fill(slot,cx,cz){ meshes.forEach((im,t)=>{ const r=seeded((cx*91815541)^(cz*2654435761)^(t*7919)); for(let k=0;k<PER;k++){ const i=slot*PER+k, x=(cx+r())*CELL, z=(cz+r())*CELL, a=r(), b=r(), c=r();
      if(!grassFree(x,z)){ zero.toArray(im.userData.M,i*16); continue; } o.position.set(x,groundH(x,z)-0.06,z); o.rotation.set(0,a*TAU,0); const s=0.8+b*0.7; o.scale.set(s,s*(0.85+c*0.4),s); o.updateMatrix(); o.matrix.toArray(im.userData.M,i*16);
      col.set(tint[(k+t)%4]).multiplyScalar(0.85+c*0.25).toArray(im.userData.C,i*3); } }); }
    let pk='';
    function pack(px,pz){ const L=[]; for(let i=0;i<SL;i++){ const c=slotCell[i]; if(c===null) continue; const q=c.split(','); if(secSees((+q[0]+0.5)*CELL,(+q[1]+0.5)*CELL,px,pz,CELL*0.75)) L.push(i); }
      for(const im of meshes){ const A=im.instanceMatrix.array, B=im.instanceColor.array, M=im.userData.M, C=im.userData.C; let n=0; for(const s of L) for(let i=s*PER;i<(s+1)*PER;i++){ if(M[i*16+5]===0) continue; for(let j=0;j<16;j++) A[n*16+j]=M[i*16+j]; B[n*3]=C[i*3]; B[n*3+1]=C[i*3+1]; B[n*3+2]=C[i*3+2]; n++; } im.count=n; im.instanceMatrix.needsUpdate=im.instanceColor.needsUpdate=true; } }
    WISPY_UPDATE=function(px,pz){ const cx=Math.floor(px/CELL), cz=Math.floor(pz/CELL), key=cx+','+cz; const vs=viewSec(); if(key===lastC){ if(vs!==pk&&meshes[0].visible){ pk=vs; pack(px,pz); } return; } lastC=key; pk=vs;
      const need=new Set(); for(let a=-GR;a<=GR;a++) for(let b=-GR;b<=GR;b++) need.add((cx+a)+','+(cz+b));
      const free=[]; for(let i=0;i<SL;i++){ const c=slotCell[i]; if(c===null||!need.has(c)){ if(c!==null) cellSlot.delete(c); slotCell[i]=null; free.push(i); } }
      for(const c of need){ if(cellSlot.has(c)) continue; const i=free.pop(), q=c.split(','); fill(i,+q[0],+q[1]); slotCell[i]=c; cellSlot.set(c,i); }
      pack(px,pz); };
    WISPY_UPDATE(CAMP.x,CAMP.z); } }

