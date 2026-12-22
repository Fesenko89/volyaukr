/* ================= Everyone else: models/people.glb, made by tools/hero/people.mjs =================
   Pieces of body, dress, caps and hair on two small skeletons. For each look they are joined into one mesh with the colours in the
   vertices, so a person costs two draw calls instead of a dozen. Movements are Argis's own (models/hero.glb). */
const PEOPLE=HERO&&MODELS.people&&MODELS.people.scene&&T3.SkeletonUtils?(()=>{ const P1={m:{},f:{},root:{}}; MODELS.people.scene.updateMatrixWorld(true);
  MODELS.people.scene.traverse(o=>{ if(/^(Man|Woman)$/.test(o.name)) P1.root[o.name==='Man'?'m':'f']=o; if(o.isSkinnedMesh){ P1[o.name[0]][o.name.slice(2)]=o; P1[o.material.name]=o.material; } });
  if(P1.root.f) P1.root.f.traverse(o=>{ if(o.isBone) o.name=o.name.replace(/_\d+$/,''); });   // the loader numbers the second skeleton's bones; the clips look for the plain names
  for(const k of ['cloth','atlas']){ const t=P1[k]&&P1[k].map; if(t){ t.wrapS=t.wrapT=T3.RepeatWrapping; t.anisotropy=2; } } return P1.root.m&&P1.root.f&&P1.cloth&&P1.atlas?P1:null; })():null;
const PERSON_K=1.05, WOMAN_K=1.02, PERSON_CACHE=new Map();
let _pclips=null;
function peopleClips(){ if(_pclips) return _pclips; _pclips={}; const have=new Set(); PEOPLE.root.m.traverse(o=>have.add(nmz(o.name)));
  const all=clipsOf(HERO); for(const n in all){ const c=all[n]; _pclips[n]=new T3.AnimationClip(c.name,c.duration,c.tracks.filter(t=>have.has(nmz(t.name.slice(0,t.name.lastIndexOf('.')))))); } return _pclips; }
const WOMAN_RE=/Жінка|мати|Мати|Баба|Стара |Дівчинка|Учениця|Танцівниц|Дружина|Віщунка|Доярка|Аміта/;
// which pieces and in what colours
function personParts(c){ const f=c.sex==='f'||(c.sex!=='m'&&WOMAN_RE.test(c.who||'')), C=x=>new T3.Color(x), tun=C(c.tunic), L=[], put=(n,col)=>L.push([n,col||C('#ffffff')]);
  { const g=tun.r*0.3+tun.g*0.59+tun.b*0.11; tun.lerp(new T3.Color(g*1.15,g,g*0.8),0.28); }   // plant dyes, not paint
  const base=C('#d9a27a'), sk=C(c.skin||'#d9a27a'); sk.setRGB(Math.min(1,sk.r/base.r*0.92),Math.min(1,sk.g/base.g*0.84),Math.min(1,sk.b/base.b*0.78)); const hair=C(typeof c.beard==='string'?c.beard:c.hair||['#3a2414','#5a3a22','#241a14','#7a5230'][(c.tunic.charCodeAt(2)+c.tunic.charCodeAt(4))%4]);
  const pers=c.hat==='tiara'||c.hat==='kidaris', long=pers&&!f, rich=/c9a227|e0b04a|d9a441/i.test(c.belt||'');
  put('skin',sk); put('eyes'); put('brows',hair.clone().multiplyScalar(0.8)); put(long?'caftan_long':'caftan',tun); put('trousers',C(c.pants)); put('leather',C(c.boots||'#6b442a')); put(long?'trim_long':'trim',c.plain?tun.clone().multiplyScalar(0.7):null); if(rich) put('gold',C('#e8b84a'));
  const cap=C(c.hatC||'#8a6238');
  if(f){ if(c.hat==='hood'){ put('felt_hood',cap); put('captrim_hood'); } else if(c.kid||(c.tunic.charCodeAt(3)%3===0)) put(c.kid?'buns':'hair',hair); else { put('felt',cap); put('captrim'); } }
  else { if(c.hat==='hood'){ put('felt',cap); put('captrim'); } else if(c.hat==='tiara'){ put('felt_tiara',cap); put('captrim_tiara'); } else if(c.hat==='kidaris'){ put('felt_kidaris',cap); put('captrim_kidaris'); } else put(c.kid?'buzz':'hair',hair); if(c.beard&&!c.kid) put('beard',hair); }
  return {f,L}; }
function personGeo(cfg,far){ const {f,L}=personParts(cfg), key=(far?'far ':'')+(f?'f':'m')+L.map(q=>q[0]+q[1].getHexString()).join('|'); let r=PERSON_CACHE.get(key); if(r) return r;
  const src=PEOPLE[f?'f':'m'], use=L.filter(q=>src[q[0]+(far?'__lo':'')]).map(q=>[src[q[0]+(far?'__lo':'')],q[1]]).sort((a,b)=>(a[0].material===PEOPLE.cloth?0:1)-(b[0].material===PEOPLE.cloth?0:1)); let nv=0,ni=0,cut=0; for(const [o] of use){ const g=o.geometry; nv+=g.attributes.position.count; ni+=g.index.count; if(o.material===PEOPLE.cloth) cut=ni; }
  const A={position:new Float32Array(nv*3),normal:new Int8Array(nv*4),uv:new Float32Array(nv*2),color:new Uint8Array(nv*4),skinIndex:new Uint8Array(nv*4),skinWeight:new Uint8Array(nv*4)}, idx=new Uint16Array(ni); let v=0,i=0;
  for(const [o,c] of use){ const g=o.geometry, a=g.attributes, n=a.position.count; for(let k=0;k<n;k++){ const w=v+k; A.position[w*3]=a.position.getX(k); A.position[w*3+1]=a.position.getY(k); A.position[w*3+2]=a.position.getZ(k); A.normal[w*4]=a.normal.getX(k)*127; A.normal[w*4+1]=a.normal.getY(k)*127; A.normal[w*4+2]=a.normal.getZ(k)*127; A.uv[w*2]=a.uv.getX(k); A.uv[w*2+1]=a.uv.getY(k);
      const s=a.color?a.color.getX(k):1; A.color[w*4]=c.r*s*255; A.color[w*4+1]=c.g*s*255; A.color[w*4+2]=c.b*s*255; A.color[w*4+3]=255; for(let q=0;q<4;q++){ A.skinIndex[w*4+q]=a.skinIndex.getComponent(k,q); A.skinWeight[w*4+q]=Math.round(a.skinWeight.getComponent(k,q)*255); } }
    for(let k=0;k<g.index.count;k++) idx[i++]=g.index.getX(k)+v; v+=n; }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.BufferAttribute(A.position,3)); g.setAttribute('normal',new T3.BufferAttribute(A.normal,4,true)); g.setAttribute('uv',new T3.BufferAttribute(A.uv,2)); g.setAttribute('color',new T3.BufferAttribute(A.color,4,true)); g.setAttribute('skinIndex',new T3.BufferAttribute(A.skinIndex,4)); g.setAttribute('skinWeight',new T3.BufferAttribute(A.skinWeight,4,true)); g.setIndex(new T3.BufferAttribute(idx,1));
  g.addGroup(0,cut,0); g.addGroup(cut,ni-cut,1); g.boundingSphere=new T3.Sphere(new V(0,0.95,0),1.7); r={g,f}; PERSON_CACHE.set(key,r); return r; }
// a spear or a staff stands upright beside a person at ease and lies along the fist in a fight
const _sq=new T3.Quaternion(), _sz=new T3.Quaternion().setFromAxisAngle(new V(1,0,0),-Math.PI/2), _sg=new T3.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2);
function holdShaft(h){ for(const s of h.handR.children){ const ax=s.userData.shaft; if(!ax) continue; const fight=h.stance||h.clip||h.anim==='Death'||(h.armR.rotation.x<-0.9);
    if(fight){ s.quaternion.slerp(ax==='z'?_sg:_sq.identity(),0.25); s.position.set(0,0.1,0); }
    else { h.handR.updateWorldMatrix(true,false); h.handR.getWorldQuaternion(_sq).invert(); h.root.getWorldQuaternion(_q2); _sq.multiply(_q2); if(ax==='z') _sq.multiply(_sz); s.quaternion.slerp(_sq,0.35); s.position.set(0,0,0); } } }
const PERSON_PROTO={};
function personProto(f){ const k=f?'f':'m'; if(PERSON_PROTO[k]) return PERSON_PROTO[k]; const src=PEOPLE.root[k], any=PEOPLE[k].caftan, keep=new T3.Group(), c=T3.SkeletonUtils.clone(src); let sk=null; for(const o of c.children.slice()){ if(o.isSkinnedMesh){ if(o.name===any.name) sk=o; else c.remove(o); } } c.position.set(0,0,0); keep.add(c); sk.name='person'; sk.boundingSphere=new T3.Sphere(new V(0,0.95,0),1.7); return PERSON_PROTO[k]=keep; }
function makePerson(cfg){ const {g,f}=personGeo(cfg), model=T3.SkeletonUtils.clone(personProto(f)); let m=null; model.traverse(o=>{ if(o.isSkinnedMesh) m=o; }); m.geometry=g; m.boundingSphere=new T3.Sphere(new V(0,0.95,0),1.7);
  const mt=[PEOPLE.cloth,PEOPLE.atlas].map(q=>{ const c=q.clone(); c.vertexColors=true; c.side=T3.DoubleSide; return c; }); m.material=mt[0]; const h=rigBody(model,f?WOMAN_K:PERSON_K,cfg); m.material=mt; h.mats.length=0; h.mats.push(...mt); h.woman=f; h.mesh=m; h.cfg=cfg; h.far=false; CROWD.push(h); return h; }
// people beyond a few steps from the camera are drawn with a quarter of the triangles
const CROWD=[], _cw=new V(); let crowdI=0;
function crowdLod(){ const n=Math.min(CROWD.length,30); for(let k=0;k<n;k++){ if(crowdI>=CROWD.length) crowdI=0; const h=CROWD[crowdI]; if(!h.root.parent){ h.gone=(h.gone||0)+1; if(h.gone>200){ CROWD[crowdI]=CROWD[CROWD.length-1]; CROWD.pop(); } else crowdI++; continue; } h.gone=0; crowdI++;
    _cw.setFromMatrixPosition(h.root.matrixWorld); const d=_cw.distanceTo(camera.position)/((h.root.scale.x||1)*(QUAL.level>=2?0.7:1)), far=d>(h.far?12:14); if(far!==h.far){ h.far=far; h.mesh.geometry=personGeo(h.cfg,far).g; } } }
