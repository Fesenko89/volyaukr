import fs from 'fs'; import sharp from 'sharp'; import * as T from 'three'; import {Document,NodeIO} from '@gltf-transform/core'; import {KHRONOS_EXTENSIONS} from '@gltf-transform/extensions'; import {quantize,resample,prune,dedup,simplify,weld} from '@gltf-transform/functions'; import {MeshoptSimplifier} from 'meshoptimizer';
import {readGltf} from './rd.mjs'; import {outfit} from './outfit.mjs'; import {makeClips} from './moves.mjs';
const U=(process.env.UBC||'./ubc')+'/', BD=U+'Base Characters/Godot - UE/', HD=U+'Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)/';
const g=readGltf(BD+'Superhero_Male_FullBody.gltf'), beard=readGltf(HD+'Hair_Beard.gltf'), J=g.joints;
const parts=outfit(g.prims.find(p=>/Sphere/.test(p.name)),J);
const addPrim=(mat,p)=>{ const n=p.POSITION.length/3, o={mat,pos:[...p.POSITION],nrm:[...p.NORMAL],uv:[...p.TEXCOORD_0],col:new Array(n*4).fill(1),w:[],idx:p.idx}; for(let i=0;i<n;i++) o.w.push([0,1,2,3].map(c=>[p.JOINTS_0[i*4+c],p.WEIGHTS_0[i*4+c]]).filter(q=>q[1]>0)); parts.push(o); };
addPrim('eyes',g.prims.find(p=>p.mat.name==='MI_Eyes')); addPrim('hair',g.prims.find(p=>p.mat.name==='MI_Hair_1')); addPrim('hair2',beard.prims[0]);
{ const a=parts.find(p=>p.mat==='hair'), b=parts.find(p=>p.mat==='hair2'), k=a.pos.length/3; for(const f of ['pos','nrm','uv','col','w']) a[f]=a[f].concat(b[f]); a.idx=a.idx.concat(b.idx.map(i=>i+k)); parts.splice(parts.indexOf(b),1); }
// ---- textures drawn here
const svg=(s,w,h)=>sharp(Buffer.from(s)).resize(w,h).png().toBuffer();
const rnd=(()=>{ let s=7; return ()=>(s=(s*16807)%2147483647)/2147483647; })();
function heightTile(N,kind){ const H=new Float32Array(N*N), oct=(f,a)=>{ const g=Array.from({length:f*f},rnd); for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const u=x/N*f, v=y/N*f, i=u|0, j=v|0, s=t=>t*t*(3-2*t), a1=s(u-i), b1=s(v-j), q=(p,r)=>g[(r%f)*f+(p%f)]; H[y*N+x]+=a*((q(i,j)*(1-a1)+q(i+1,j)*a1)*(1-b1)+(q(i,j+1)*(1-a1)+q(i+1,j+1)*a1)*b1); } };
  if(kind==='weave'){ oct(8,0.35); oct(64,0.25); for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const a=x/N*48, b=y/N*48, o=((a|0)+(b|0))%2; H[y*N+x]+=0.75*(o?Math.sin((a%1)*Math.PI):Math.sin((b%1)*Math.PI)); } }
  else if(kind==='leather'){ oct(6,0.5); oct(24,0.5); oct(70,0.55); } else { oct(5,0.35); oct(40,0.4); oct(128,0.5); }
  return H; }
const tex=async(H,N,amp,lo)=>{ let mn=1e9,mx=-1e9; for(const v of H){ mn=Math.min(mn,v); mx=Math.max(mx,v); } const c=Buffer.alloc(N*N*3), nm=Buffer.alloc(N*N*3), at=(x,y)=>H[((y+N)%N)*N+(x+N)%N];
  for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const i=(y*N+x)*3, v=Math.round(255*(lo+(1-lo)*(at(x,y)-mn)/(mx-mn))); c[i]=c[i+1]=c[i+2]=v; const n=new T.Vector3((at(x-1,y)-at(x+1,y))*amp,(at(x,y+1)-at(x,y-1))*amp,1).normalize(); nm[i]=n.x*127+128; nm[i+1]=n.y*127+128; nm[i+2]=n.z*127+128; }
  const s=b=>sharp(b,{raw:{width:N,height:N,channels:3}}); return [await s(c).png().toBuffer(),await s(nm).webp({quality:82}).toBuffer()]; };
const [wC,wN]=await tex(heightTile(512,'weave'),512,1.1,0.72), [lC,lN]=await tex(heightTile(256,'leather'),256,1.4,0.66), [fC,fN]=await tex(heightTile(256,'felt'),256,1.2,0.74);
const tint=async(b,s,N)=>sharp(b).composite([{input:await svg(s,N,N),blend:'multiply'}]).webp({quality:86}).toBuffer();
const flat=(c)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect width="8" height="8" fill="${c}"/></svg>`;
const pantsS=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#4a5d72"/><g fill="none" stroke-width="3"><path d="M0 32L32 4L64 32L32 60Z" stroke="#c9a566"/><path d="M12 32L32 14L52 32L32 50Z" stroke="#a5462e"/></g><path d="M25 32L32 25L39 32L32 39Z" fill="#d8bd84"/><g fill="#a5462e"><path d="M0 0H7L0 7ZM64 0V7L57 0ZM0 64V57L7 64ZM64 64H57L64 57Z"/></g></svg>`;
const trimS=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 32" preserveAspectRatio="none"><rect width="64" height="32" fill="#4a1c16"/><rect width="64" height="4" fill="#d6a848"/><rect y="28" width="64" height="4" fill="#d6a848"/><path d="M0 24L16 8L32 24L48 8L64 24" fill="none" stroke="#e2bb62" stroke-width="4"/><circle cx="16" cy="21" r="3" fill="#e8d7a8"/><circle cx="48" cy="21" r="3" fill="#e8d7a8"/><circle cx="32" cy="10" r="3" fill="#e8d7a8"/><circle cx="0" cy="10" r="3" fill="#e8d7a8"/><circle cx="64" cy="10" r="3" fill="#e8d7a8"/></svg>`;
const TX={caftan:[await tint(wC,flat('#874232'),512),wN],trousers:[await tint(wC,pantsS,512),wN],leather:[await tint(lC,flat('#6b442a'),256),lN],felt:[await tint(fC,flat('#8a6238'),256),fN],trim:[await sharp(await svg(trimS,128,64)).webp({quality:90}).toBuffer(),null],gold:[null,null],
  skin:[await sharp(BD+'T_Superhero_Male_Dark.png').toBuffer().then(()=>sharp(U+'Base Characters/Textures/T_Superhero_Male_Ligh.png').resize(1024,1024).webp({quality:86}).toBuffer()),await sharp(BD+'T_Superhero_Male_Normal.png').resize(1024,1024).webp({quality:84}).toBuffer()],
  eyes:[await sharp(BD+'T_Eye_Brown.png').resize(256).webp({quality:90}).toBuffer(),null], hair:[await sharp(HD+'T_Hair_1_BaseColor.png').resize(512).webp({quality:84}).toBuffer(),await sharp(HD+'T_Hair_1_Normal.png').resize(512).webp({quality:82}).toBuffer()]};
const PBR={caftan:['#ffffff',0.95,0],trousers:['#ffffff',0.95,0],leather:['#ffffff',0.72,0],felt:['#ffffff',1,0],trim:['#ffffff',0.7,0],gold:['#e0b04a',0.32,0.85],skin:['#f0dccc',0.72,0],eyes:['#ffffff',0.3,0],hair:['#6b4630',0.8,0]};
const NAME={skin:'Skin',caftan:'Shirt',trousers:'Pants',leather:'Boots',felt:'Felt',trim:'Trim',gold:'Gold',eyes:'Eyes',hair:'Hair'};
const REN={pelvis:'Hips',spine_01:'Abdomen',spine_02:'Torso',spine_03:'Chest',neck_01:'Neck',Head:'Head',clavicle_l:'Shoulder.L',clavicle_r:'Shoulder.R',upperarm_l:'UpperArm.L',upperarm_r:'UpperArm.R',lowerarm_l:'LowerArm.L',lowerarm_r:'LowerArm.R',hand_l:'Fist.L',hand_r:'Fist.R',thigh_l:'UpperLeg.L',thigh_r:'UpperLeg.R',calf_l:'LowerLeg.L',calf_r:'LowerLeg.R',foot_l:'Foot.L',foot_r:'Foot.R'}, rn=n=>REN[n]||n;
const D=new Document(), buf=D.createBuffer(), sc=D.createScene('hero'), rootN=D.createNode('Hero'); sc.addChild(rootN);
const acc=(a,t)=>D.createAccessor().setArray(a).setType(t).setBuffer(buf);
const jn=J.map(q=>D.createNode(rn(q.name)).setTranslation(q.node.translation||[0,0,0]).setRotation(q.node.rotation||[0,0,0,1]).setScale(q.node.scale||[1,1,1]));
J.forEach((q,i)=>(q.parent<0?rootN:jn[q.parent]).addChild(jn[i]));
const skin=D.createSkin('hero').setInverseBindMatrices(acc(Float32Array.from(g.ibm),'MAT4')).setSkeleton(jn[0]); jn.forEach(n=>skin.addJoint(n));
const lin=h=>new T.Color(h).toArray();
for(const p of parts){ const [c,nm]=TX[p.mat], [col,ro,me]=PBR[p.mat], mt=D.createMaterial(NAME[p.mat]).setBaseColorFactor([...lin(col),1]).setRoughnessFactor(ro).setMetallicFactor(me).setDoubleSided(['caftan','felt','trim','hair'].includes(p.mat));
  if(c) mt.setBaseColorTexture(D.createTexture(p.mat).setImage(c).setMimeType('image/webp')); if(nm) mt.setNormalTexture(D.createTexture(p.mat+'_n').setImage(nm).setMimeType('image/webp')); if(p.mat==='caftan'||p.mat==='trousers') mt.setNormalScale(0.7);
  const n=p.pos.length/3, ji=new Uint8Array(n*4), jw=new Float32Array(n*4); p.w.forEach((ws,i)=>{ const q=[...ws].sort((a,b)=>b[1]-a[1]).slice(0,4), s=q.reduce((a,b)=>a+b[1],0); q.forEach(([j,v],k)=>{ ji[i*4+k]=j; jw[i*4+k]=v/s; }); });
  const cU=Uint8Array.from(p.col,v=>Math.round(Math.pow(v,2.2)*255));
  const pr=D.createPrimitive().setMaterial(mt).setIndices(acc(Uint16Array.from(p.idx),'SCALAR')).setAttribute('POSITION',acc(Float32Array.from(p.pos),'VEC3')).setAttribute('NORMAL',acc(Float32Array.from(p.nrm),'VEC3')).setAttribute('TEXCOORD_0',acc(Float32Array.from(p.uv),'VEC2')).setAttribute('JOINTS_0',acc(ji,'VEC4')).setAttribute('WEIGHTS_0',acc(jw,'VEC4'));
  if(['caftan','trousers','leather','felt'].includes(p.mat)) pr.setAttribute('COLOR_0',acc(cU,'VEC4').setNormalized(true));
  sc.addChild(D.createNode('hero_'+p.mat).setMesh(D.createMesh(p.mat).addPrimitive(pr)).setSkin(skin)); console.log(p.mat,'tris',p.idx.length/3,'verts',n); }
const clips=await makeClips(process.env.UAL||'./UAL1_Standard.glb',J);
for(const c of clips){ const A=D.createAnimation(c.name), ta=acc(Float32Array.from(c.times),'SCALAR'); for(const t of c.tracks){ const S=D.createAnimationSampler().setInput(ta).setOutput(acc(Float32Array.from(t.v),t.path==='rotation'?'VEC4':'VEC3')).setInterpolation('LINEAR'); A.addSampler(S).addChannel(D.createAnimationChannel().setTargetNode(jn[J.findIndex(q=>q.name===t.joint)]).setTargetPath(t.path).setSampler(S)); } }
await D.transform(resample({tolerance:3e-4}),dedup(),prune({keepLeaves:true,keepAttributes:true}),quantize({pattern:/^(NORMAL|WEIGHTS_0)$/}));
// animation rotations as normalized shorts: half the bytes, no visible loss
for(const a of D.getRoot().listAnimations()) for(const c of a.listChannels()) if(c.getTargetPath()==='rotation'){ const o=c.getSampler().getOutput(); if(!(o.getArray() instanceof Int16Array)) o.setArray(Int16Array.from(o.getArray(),v=>Math.round(v*32767))).setNormalized(true); }
const io=new NodeIO().registerExtensions(KHRONOS_EXTENSIONS), out=await io.writeBinary(D); fs.writeFileSync('../../models/hero.glb',out); console.log('hero.glb',(out.length/1024).toFixed(0)+' KB'); process.exit(0);
