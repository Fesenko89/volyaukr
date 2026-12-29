/* ================= Everyone else: models/people.glb, made by tools/hero/people.mjs =================
   Pieces of body, dress, caps and hair on two small skeletons. For each look they are joined into one mesh with the colours in the
   vertices, so a person costs two draw calls instead of a dozen. Movements are Argis's own (models/hero.glb). */
const PEOPLE=HERO&&MODELS.people&&MODELS.people.scene&&T3.SkeletonUtils?(()=>{ const P1={m:{},f:{},root:{}}; MODELS.people.scene.updateMatrixWorld(true);
  MODELS.people.scene.traverse(o=>{ if(/^(Man|Woman)$/.test(o.name)) P1.root[o.name==='Man'?'m':'f']=o; if(o.isSkinnedMesh){ P1[o.name[0]][o.name.slice(2)]=o; P1[o.material.name]=o.material; } });
  if(P1.root.f) P1.root.f.traverse(o=>{ if(o.isBone) o.name=o.name.replace(/_\d+$/,''); });   // the loader numbers the second skeleton's bones; the clips look for the plain names
  for(const k of ['cloth','atlas']){ const t=P1[k]&&P1[k].map; if(t){ t.wrapS=t.wrapT=T3.RepeatWrapping; t.anisotropy=2; } } if(!(P1.root.m&&P1.root.f&&P1.cloth&&P1.atlas)) return null;
  for(const k of ['m','f']) P1[k].eyes__lo=P1[k].eyes;
  for(const k of ['m','f']) for(const lo of ['','__lo']){ const S=P1[k], f=k==='f', q=hairKit({skin:S['skin'+lo],wear:S.caftan,mat:P1.atlas},f,!!lo,false), add=(n,o)=>{ o.name=n; S[n+lo]=o; }; if(f){ add('shell',q.shell()); add('braids',q.braids(0.27)); add('kbraids',q.braids(0.13)); if(!lo){ add('jewel',q.jewel()); add('diadem',q.diadem()); } } else add('mlocks',q.locks()); }
  /* the clothes with real folds (models/dress.glb, tools/hero/dress.py): worn by those who stand near */
  if(MODELS.dress&&MODELS.dress.scene) MODELS.dress.scene.traverse(o=>{ const k=o.name[0], S=P1[k], n=o.name.slice(2), old=o.isMesh&&S&&S[n]; if(!old) return; const g=o.geometry, j=g.attributes.skinIndex, bn=(o.userData.bones||g.userData.bones).map(x=>old.skeleton.bones.findIndex(b=>nmz(b.name)===nmz(x))); for(let i=0;i<j.count;i++) j.setXYZW(i,bn[j.getX(i)],bn[j.getY(i)],bn[j.getZ(i)],bn[j.getW(i)]); S[n+'__nr']={name:o.name+'__nr',geometry:g,material:old.material,skeleton:old.skeleton}; });
  if(P1.f.caftan__nr){ const q=hairKit({skin:P1.f.skin,wear:P1.f.caftan__nr,mat:P1.atlas},true,false,false); for(const [n,l] of [['braids',0.27],['kbraids',0.13]]){ const o=q.braids(l); o.name=n; P1.f[n+'__nr']=o; } }
  return P1; })():null;
const PERSON_K=1.05, WOMAN_K=1.02, PERSON_CACHE=new Map();
let _pclips=null;
function peopleClips(){ if(_pclips) return _pclips; _pclips={}; const have=new Set(); PEOPLE.root.m.traverse(o=>have.add(nmz(o.name)));
  const all=Object.assign({},clipsOf(HERO),MODELS.moves?clipsOf(MODELS.moves):{},MODELS.fight?clipsOf(MODELS.fight):{}); for(const n in all){ const c=all[n]; _pclips[n]=new T3.AnimationClip(c.name,c.duration,c.tracks.filter(t=>have.has(nmz(t.name.slice(0,t.name.lastIndexOf('.')))))); } return _pclips; }
/* from fair steppe skin to the dark tan of the herdsmen */
const SKINS=[[1,1,1],[1.06,1.1,1.16],[0.94,0.9,0.86],[0.84,0.79,0.74],[1.0,0.94,0.92],[0.74,0.67,0.61],[1.04,1.06,1.06]];
const WOMAN_RE=/Жінка|мати|Мати|Баба|Стара |Дівчинка|Учениця|Танцівниц|Дружина|Віщунка|Доярка|Аміта/;
/* Everyone gets a wardrobe of their own: the cut (short, knee-long, a robe), something over it (a fur jerkin, a cape, a cloak, an apron, a veil),
   one of several caps and a woven pattern. The choice follows from the name, so a person looks the same every day. */
let personN=0;
function personSeed(c){ if(c.who||c.name){ let h=7; for(const q of String(c.who||c.name)+(c.tunic||'')) h=(h*31+q.charCodeAt(0))>>>0; return h; } return (personN++%24)*2654435761>>>0; }
const FURS=['#6a4a34','#94734e','#cdb98f','#46352a','#a98a68','#d8cfbc'], CLOAKS=['#7a3226','#3c4a5e','#6e5236','#c4b08a','#94702e','#56603a','#5a2c38'], TRIMS=['','#e8c8a0','#d89a86','#9fb0c4','#c8b870','#b8c49a'];
// which pieces, in what colours and with what pattern (0 plain, 1 sewn plaques, 2 stripes, 3 lozenges, 4 herringbone, 5 borders, 6 checks, 7 fur)
function personParts(c){ const f=c.sex==='f'||(c.sex!=='m'&&WOMAN_RE.test(c.who||'')), C=x=>new T3.Color(x), tun=C(c.tunic), L=[], put=(n,col,pat)=>L.push([n,col||C('#ffffff'),pat||0]);
  const r=mulberry(c._v||1), bare=!!c.bare&&!f, is=p=>r()<p, one=a=>a[(r()*a.length)|0];
  tun.offsetHSL((r()-0.5)*0.05,(r()-0.5)*0.1,(r()-0.5)*0.05);
  { const g=tun.r*0.3+tun.g*0.59+tun.b*0.11; tun.lerp(new T3.Color(g*1.15,g,g*0.8),0.32); }   // plant dyes, not paint
  const base=C('#d9a27a'), sk=C(c.skin||'#d9a27a'); sk.setRGB(Math.min(1,sk.r/base.r*0.92),Math.min(1,sk.g/base.g*0.84),Math.min(1,sk.b/base.b*0.78)); { const q=mulberry((c._v||1)*7+3), t=SKINS[(q()*SKINS.length)|0], l=0.94+q()*0.1; if(!c.skin||f||q()<0.6) sk.setRGB(Math.min(1,sk.r*t[0]*l),Math.min(1,sk.g*t[1]*l),Math.min(1,sk.b*t[2]*l)); if(f){ sk.r=Math.min(1,sk.r*1.04); sk.g=Math.min(1,sk.g*1.12); sk.b=Math.min(1,sk.b*1.2); } }
  const hair=C(typeof c.beard==='string'?c.beard:c.hair||(f?['#5a3a22','#8a5c34','#3a2414','#a87c48','#7a3e22','#6a4a2c']:['#3a2414','#5a3a22','#2a1c14','#7a5230'])[((c._v||1)>>>5)%(f?6:4)]);
  if(hair.r<0.35) hair.multiplyScalar(1.5); else hair.b*=0.8;
  const pers=c.hat==='tiara'||c.hat==='kidaris', old=typeof c.beard==='string'&&hair.r>0.45&&hair.g>0.4, rich=/c9a227|e0b04a|d9a441/i.test(c.belt||''), who=c.who||'', smith=/ковал/i.test(who), greek=!f&&!!c.greek||!f&&/Ніканор|Клеон|Мілтіад|Гістіей|Лісій|Чужинець|Іонієць/.test(who), cook=/казан|кухар|Доярка/i.test(who), poor=!!c.plain||!!c.neur;
  /* the ploughmen dress otherwise than the riders: linen to the ankle and a kerchief for women, a shirt and a bare head for men, no pointed caps */
  /* Hellenes: a long linen chiton, bare legs, sandals, short hair; trousers were for barbarians */
  const cut=greek?(c.greek?'':'_long'):c.farm?(f||c.kid?'':is(0.5)?'_mid':''):f?(c.kid||!is(0.32)?'':'_short'):pers?'_long':c.kid?'':smith?'_mid':old&&is(0.6)?'_long':is(0.3)?'_mid':'';
  const pat=poor||greek?0:pers?one([1,3,1,5]):is(f?0.72:0.6)?(rich&&is(0.45)?1:one(f?[3,5,4,2,3]:[2,4,3,6,5])):0;
  let over=''; if(!bare&&!pers&&!smith&&!poor&&!c.farm&&!greek){ const q=r(); over=f?(q<0.2?'fur':q<0.4?'cape':''):(q<0.24?'fur':q<0.38?'cape':q<0.56&&!c.kid&&cut!=='_long'?'cloak':''); }
  if(c.neur) over='fur';   /* the men of the forest: a wolf skin over dark wool, no pointed caps */
  const dark=c.neur?C(one(['#77736a','#5f5a52','#8a857a'])):C(one(FURS)), wool=C(one(CLOAKS)), tr=one(TRIMS), trim=greek?null:poor?tun.clone().multiplyScalar(0.7):tr?C(tr):null;
  put(bare?'skin_bare':'skin',sk); put('eyes'); put('brows',hair.clone().multiplyScalar(0.55)); put('caftan'+(bare?'_bare':cut),tun,pat); put('trousers',greek?sk:C(c.pants),!greek&&!pers&&is(0.4)?one([2,3,4]):0); put('leather',C(c.boots||greek&&'#9a7048'||one(['#6b442a','#54341f','#7d5636','#3e2c20']))); if(!greek) put('trim'+(bare?'_bare':cut),trim); if(rich&&!bare) put('gold',C('#e8b84a'));
  if(over==='fur') put('fur',dark,7); if(over==='cape') put('cape',is(0.5)?dark:wool,L.length&&is(0.5)?7:0); if(over==='cloak'){ put('cloak',wool,is(0.4)?6:is(0.4)?5:0); put('cloaktrim',trim); }
  if(smith&&!bare||(f&&!cut&&!c.kid&&(cook||is(0.35)))){ const s=f?'':'_mid'; put('apron'+s,smith?C('#7a5434'):is(0.5)?C('#d8c8a4'):wool,smith?0:one([0,5,3])); put('aprontrim'+s,smith?C('#8a6a4a'):trim); }
  const cap=C(c.hatC||'#8a6238'), hat=(k,col)=>{ put('felt'+k,col||cap); put('captrim'+k,k==='_round'&&!poor?dark:trim); };
  if(f){ const veil=()=>{ put('veil',cap,is(0.3)?5:0); put('veiltrim',trim); }; put('shell',hair); put(c.kid?'kbraids':'braids',hair); if(!c.kid&&!poor) put('jewel',C('#ffc850')); if(c.hat==='hood') hat('_hood'); else if(c.farm&&!c.kid){ if(c.open) put('diadem',trim); else { hat(''); veil(); } } else if(c.kid||c.open||is(0.4)){ if(!c.kid&&is(0.7)) put('diadem',trim); } else { const q=r(); if(q<0.34){ hat('_kalath',rich?tun.clone().lerp(C('#8a2a22'),0.5):cap); if(is(0.6)) veil(); } else if(q<0.54) hat('_round'); else { hat(''); if(over!=='cape'&&is(0.45)) veil(); } } }
  else { if(!c.kid&&!pers&&!greek&&((c._v>>>3)%5)<3) put('mlocks',hair); if(c.hat==='hood'&&!bare) hat(old?'':one(['','','_saka','_phryg',''])); else if(pers) hat('_'+c.hat); else if(!c.kid&&!c.farm&&!greek&&is(0.3)) hat(one(['','_phryg'])); else put(c.kid?'buzz':'hair',hair); if(c.beard&&!c.kid) put('beard',hair); }
  return {f,L}; }
// woven patterns drawn by the shader over the cloth: the number of the pattern travels in the alpha of the vertex colour
function weave(sh){ sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  { vec2 q=vMapUv*5.0, fw=fwidth(q); float pid=floor((1.0-vColor.a)*25.5+0.5), aa=max(fw.x,fw.y), k=0.0, e=aa*1.2+0.015; if(pid>0.5){ vec2 c=abs(fract(q)-0.5); float l=c.x+c.y; vec3 b=diffuseColor.rgb; float g=dot(b,vec3(0.3,0.59,0.11)); vec3 s=g<0.16?b*1.9+0.04:b*0.5;
    if(pid<1.5){ vec2 o=abs(fract(vec2(q.x+0.5*mod(floor(q.y),2.0),q.y))-0.5); k=1.0-smoothstep(0.17,0.17+e,o.x+o.y); s=vec3(0.86,0.60,0.20); }
    else if(pid<2.5) k=(1.0-smoothstep(0.13,0.13+e,c.x))*0.8;
    else if(pid<3.5) k=max(1.0-smoothstep(0.05,0.05+e,abs(l-0.5)),1.0-smoothstep(0.14,0.14+e,l));
    else if(pid<4.5) k=(1.0-smoothstep(0.13,0.13+e,abs(fract(q.y+c.x)-0.5)))*0.75;
    else if(pid<5.5){ float y=fract(q.y*0.3), d=abs(y-0.5); k=max(1.0-smoothstep(0.03,0.03+e*0.3,abs(d-0.15)),(1.0-smoothstep(0.32,0.32+e,l))*step(d,0.12)); }
    else if(pid<6.5) k=0.45*((1.0-smoothstep(0.12,0.12+e,c.x))+(1.0-smoothstep(0.12,0.12+e,c.y)));
    else { float n=texture2D(map,vMapUv*vec2(2.6,0.45)).g+texture2D(map,vMapUv*vec2(5.3,0.9)+0.3).g; k=0.0; diffuseColor.rgb*=clamp(1.0+(n-1.68)*2.4,0.45,1.7); }
    diffuseColor.rgb=mix(diffuseColor.rgb,s,k*(1.0-smoothstep(0.35,0.9,aa))+0.25*step(pid,6.5)*smoothstep(0.35,0.9,aa)*step(0.5,pid)*0.6); } }`); }
const nmOf=o=>o.name.replace(/^[mf]_/,'').replace(/__(lo|nr)$/,'');
const HAIRY=/^(hair|buzz|buns)/, SCALPS=new Map();
function scalpOf(sk,hr){ const key=sk.uuid+hr.uuid; let r=SCALPS.get(key); if(r) return r; r=[]; const p=sk.geometry.attributes.position, h=hr.geometry.attributes.position, G3=new Map(), c=0.02, id=(x,y,z)=>x*1e6+y*1e3+z; let y0=9; for(let i=0;i<h.count;i++){ const x=h.getX(i),y=h.getY(i),z=h.getZ(i), k=id(Math.floor(x/c)+100,Math.floor(y/c)+100,Math.floor(z/c)+100); y0=Math.min(y0,y); let a=G3.get(k); if(!a) G3.set(k,a=[]); a.push(x,y,z); }
  for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i),z=p.getZ(i); if(y<y0-c) continue; let d=1; const X=Math.floor(x/c)+100,Y=Math.floor(y/c)+100,Z=Math.floor(z/c)+100; for(let a=-1;a<2;a++) for(let b=-1;b<2;b++) for(let e=-1;e<2;e++){ const L=G3.get(id(X+a,Y+b,Z+e)); if(L) for(let q=0;q<L.length;q+=3) d=Math.min(d,Math.hypot(L[q]-x,L[q+1]-y,L[q+2]-z)); } if(d<c) r.push([i,1-smooth(0.012,c,d)]); }
  SCALPS.set(key,r); return r; }
const HEAD_OLD=/^(eyes|brows|beard|hair|buzz|buns|shell|mlocks)$/;
/* he who sits cross-legged tucks the long tails under himself: the skirt that is left lies on the thighs instead of standing before him like a board */
const TUCK=/^(caftan|trim)_(mid|long)$/;
/* the hands of the camp have no bones in the fingers: for him who holds a bow the left hand of the mesh itself is closed round the grip.
   The mesh stands with its arm along x, the palm down: each finger is taken off its own middle line and laid on an arc round the grip */
const GRIPX=0.812, GRIPR=0.0265, gripF=z=>z>-0.0375?0:z>-0.0635?1:z>-0.0885?2:3, isFinger=(x,y,z)=>x>GRIPX-0.012&&z<-0.0125&&!(z>-0.034&&x<0.848&&y<1.425);
function gripFit(g){ if(g.userData.grip) return g.userData.grip; const a=g.attributes.position, S=[0,1,2,3].map(()=>[[0,0,0,0],[0,0,0,0],[0,0,0,0]]); for(let i=0;i<a.count;i++){ const x=a.getX(i), y=a.getY(i), z=a.getZ(i); if(!isFinger(x,y,z)) continue; const s=(x-GRIPX)*10, m=S[gripF(z)], q=[1,s,s*s], w=y-1.45; for(let r=0;r<3;r++){ for(let c=0;c<3;c++) m[r][c]+=q[r]*q[c]+(r===c?1e-4:0); m[r][3]+=q[r]*w; } }
  for(const m of S) for(let r=0;r<3;r++){ const d=m[r][r]||1; for(let c=r;c<4;c++) m[r][c]/=d; for(let k=0;k<3;k++) if(k!==r){ const f=m[k][r]; for(let c=r;c<4;c++) m[k][c]-=f*m[r][c]; } } return g.userData.grip=S.map(m=>[m[0][3],m[1][3],m[2][3]]); }
function gripBend(F,P0,N0,w){ const x=P0[w*3], y=P0[w*3+1], z=P0[w*3+2]; if(!isFinger(x,y,z)) return; const s=(x-GRIPX)*10, q=F[gripF(z)], yc=1.45+q[0]+q[1]*s+q[2]*s*s, sl=(q[1]+2*q[2]*s)*10*0.1, t=clamp(y-yc,-0.0085,0.0095), l=Math.max(0,x-GRIPX)*Math.sqrt(1+sl*sl)*1.04, a=Math.min(l/GRIPR,3.9), k=smooth(-0.012,0.006,x-GRIPX), X=GRIPX+Math.min(0,x-GRIPX)+Math.sin(a)*(GRIPR+t), Y=1.4505-GRIPR+Math.cos(a)*(GRIPR+t);
  P0[w*3]=lerp(x,X,k); P0[w*3+1]=lerp(y,Y,k); const nx=N0[w*4], ny=N0[w*4+1], b=(a+Math.atan(sl))*k, C=Math.cos(b), D=Math.sin(b); N0[w*4]=nx*C+ny*D; N0[w*4+1]=-nx*D+ny*C; }
function personGeo(cfg,far,tuck){ const near=far==='h'; if(near) far=false; let {f,L}=personParts(cfg); if(tuck&&!f) L=L.map(q=>TUCK.test(q[0])?[q[0].replace(TUCK,'$1'),q[1],q[2]]:q); if(near) L=L.filter(q=>!HEAD_OLD.test(q[0])); const key=(far?'far ':near?'near ':'')+(f?'f':'m')+L.map(q=>q[0]+q[1].getHexString()+q[2]).join('|')+'f'+(cfg._v||1)%16+(cfg.brawn||'')+(tuck?'t':'')+(cfg.grip?'g':''); let r=PERSON_CACHE.get(key); if(r) return r;
  const src=PEOPLE[f?'f':'m'], use=L.filter(q=>src[q[0]+(far?'__lo':'')]).map(q=>[near&&src[q[0]+'__nr']||src[q[0]+(far?'__lo':'')],q[1],q[2]]).sort((a,b)=>(a[0].material===PEOPLE.cloth?0:1)-(b[0].material===PEOPLE.cloth?0:1)); const long=L.some(q=>q[0]==='caftan_long'||f&&q[0]==='caftan'); const FC=faceOf(f,(cfg._v||1)%16+(f?1:40)); let nv=0,ni=0,cut=0; for(const [o] of use){ const g=o.geometry; nv+=g.attributes.position.count; ni+=g.index.count; if(o.material===PEOPLE.cloth) cut=ni; }
  const A={position:new Float32Array(nv*3),normal:new Int8Array(nv*4),uv:new Float32Array(nv*2),color:new Uint8Array(nv*4),skinIndex:new Uint8Array(nv*4),skinWeight:new Uint8Array(nv*4)}, idx=new Uint16Array(ni); let v=0,i=0;
  for(const [o,c,pat] of use){ const g=o.geometry, a=g.attributes, n=a.position.count, gf=cfg.grip&&!far&&/^skin/.test(nmOf(o))?gripFit(g):null; for(let k=0;k<n;k++){ const w=v+k; A.position[w*3]=a.position.getX(k); A.position[w*3+1]=a.position.getY(k); A.position[w*3+2]=a.position.getZ(k); A.normal[w*4]=a.normal.getX(k)*127; A.normal[w*4+1]=a.normal.getY(k)*127; A.normal[w*4+2]=a.normal.getZ(k)*127; if(gf) gripBend(gf,A.position,A.normal,w); A.uv[w*2]=a.uv.getX(k); A.uv[w*2+1]=a.uv.getY(k);
      const s=a.color?a.color.getX(k):1; A.color[w*4]=Math.min(1,c.r*s)*255; A.color[w*4+1]=Math.min(1,c.g*s)*255; A.color[w*4+2]=Math.min(1,c.b*s*(near&&/^skin/.test(nmOf(o))?1.22:1))*255; A.color[w*4+3]=255-pat*10; for(let q=0;q<4;q++){ A.skinIndex[w*4+q]=a.skinIndex.getComponent(k,q); A.skinWeight[w*4+q]=Math.round(a.skinWeight.getComponent(k,q)*255); } }
    /* with the real head on, the old one is cut off at the neck */
    const gx=g.index, hd=near&&/^skin/.test(nmOf(o)), up=k=>Math.abs(a.position.getX(k))<0.3, bareNear=hd&&isBare(cfg,f), arm=k=>Math.abs(a.position.getX(k))<0.655; for(let k=0;k<gx.count;k+=3){ const A3=gx.getX(k),B3=gx.getX(k+1),C3=gx.getX(k+2), off=hd&&(bareNear?arm(A3)||arm(B3)||arm(C3):up(A3)&&up(B3)&&up(C3)); idx[i++]=A3+v; idx[i++]=off?A3+v:B3+v; idx[i++]=off?A3+v:C3+v; }

    /* the locks stand a little off the head, and the scalp under them has the colour of the hair: before that bare skin showed through */
    if(HAIRY.test(nmOf(o))) for(let k=0;k<n;k++) for(let q=0;q<3;q++) A.position[(v+k)*3+q]+=A.normal[(v+k)*4+q]/127*0.005;
    const hs=/^skin/.test(nmOf(o))&&use.find(q=>HAIRY.test(nmOf(q[0]))); if(hs){ const W=scalpOf(o,hs[0]), hc=hs[1]; for(const [k,t] of W){ const w=v+k; for(let q=0;q<3;q++) A.position[w*3+q]-=A.normal[w*4+q]/127*0.007*t; const C=[hc.r,hc.g,hc.b]; for(let q=0;q<3;q++) A.color[w*4+q]=lerp(A.color[w*4+q],Math.min(255,C[q]*150),t); } }
    /* under a long dress the leg is drawn thin: its cloth hangs on a few straight folds, and a full knee or calf came out through them at every step */
    if(long&&/^(trousers|leather|trim)/.test(nmOf(o))) for(let k=0;k<n;k++){ const w=(v+k)*3, x=A.position[w], y=A.position[w+1], z=A.position[w+2], ax=x>0?0.111:-0.111, az=lerp(-0.075,-0.03,clamp((y-0.07)/0.46,0,1)); if(y<0.15||y>0.62||Math.hypot(x-ax,z-az)>0.13) continue; const t=1-0.62*smooth(0.15,0.31,y); A.position[w]=ax+(x-ax)*t; A.position[w+2]=az+(z-az)*t; }
    /* the thighs under a near skirt are drawn in a little: its folds hang closer to the leg than the old straight cloth */
    if(near&&/^trousers/.test(nmOf(o))){ const hem=f?0.3:L.some(q=>q[0]==='caftan_long')?0.3:L.some(q=>q[0]==='caftan_mid')?0.46:0.62; for(let k=0;k<n;k++){ const w=(v+k)*3, x=A.position[w], y=A.position[w+1], t=1-(tuck?0.4:0.24)*smooth(hem,hem+0.07,y), ax=x>0?0.112:-0.112; A.position[w]=ax+(x-ax)*t; A.position[w+2]=-0.052+(A.position[w+2]+0.052)*t; } }
    const nk=nmOf(o); if(nk==='shell'&&use.some(q=>/^felt/.test(nmOf(q[0])))) for(let k=0;k<n;k++){ const w=(v+k)*3, t=smooth(0.025,0.06,A.position[w+1]-FACE_EYE.f); for(let q=0;q<3;q++) A.position[w+q]-=A.normal[(v+k)*4+q]/127*0.0085*t; }
    if(near&&nk==='diadem') for(let k=0;k<n;k++){ const w=(v+k)*3; A.position[w]*=0.945; A.position[w+2]=-0.015+(A.position[w+2]+0.015)*0.955; }
    if(/kalath/.test(nk)) for(let k=0;k<n;k++){ const w=(v+k)*3+1; A.position[w]+=0.013; if(A.position[w]>1.69) A.position[w]=1.69+(A.position[w]-1.69)*0.66; }
    sculpt(A.position,v,n,nmOf(o),f,FC,far); if(cfg.brawn&&/^(m_)?(skin|mlocks)/.test(o.name)&&!f) brawn(A.position,v,n,cfg.brawn);
    v+=n; }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.BufferAttribute(A.position,3)); g.setAttribute('normal',new T3.BufferAttribute(A.normal,4,true)); g.setAttribute('uv',new T3.BufferAttribute(A.uv,2)); g.setAttribute('color',new T3.BufferAttribute(A.color,4,true)); g.setAttribute('skinIndex',new T3.BufferAttribute(A.skinIndex,4)); g.setAttribute('skinWeight',new T3.BufferAttribute(A.skinWeight,4,true)); g.setIndex(new T3.BufferAttribute(idx,1));
  g.addGroup(0,cut,0); g.addGroup(cut,ni-cut,1); g.boundingSphere=new T3.Sphere(new V(0,0.95,0),1.7); r={g,f}; PERSON_CACHE.set(key,r); return r; }
// a spear or a staff stands upright beside a person at ease and lies along the fist in a fight
const _sq=new T3.Quaternion(), _sz=new T3.Quaternion().setFromAxisAngle(new V(1,0,0),-Math.PI/2), _sg=new T3.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2);
function holdShaft(h){ for(const s of h.handR.children){ const ax=s.userData.shaft; if(!ax) continue; const fight=h.stance||h.clip&&!h.clip.camp||h.anim==='Death'||(h.armR.rotation.x<-0.9);
    if(fight){ s.quaternion.slerp(ax==='z'?_sg:_sq.identity(),0.25); s.position.set(0,0.1,0); }
    else { h.handR.updateWorldMatrix(true,false); h.handR.getWorldQuaternion(_sq).invert(); h.root.getWorldQuaternion(_q2); _sq.multiply(_q2); if(ax==='z') _sq.multiply(_sz); s.quaternion.slerp(_sq,0.35); s.position.set(0,0,0); } } }
const PERSON_PROTO={};
function personProto(f){ const k=f?'f':'m'; if(PERSON_PROTO[k]) return PERSON_PROTO[k]; const src=PEOPLE.root[k], any=PEOPLE[k].caftan, keep=new T3.Group(), c=T3.SkeletonUtils.clone(src); let sk=null; for(const o of c.children.slice()){ if(o.isSkinnedMesh){ if(o.name===any.name) sk=o; else c.remove(o); } } c.position.set(0,0,0); keep.add(c); sk.name='person'; sk.boundingSphere=new T3.Sphere(new V(0,0.95,0),1.7); return PERSON_PROTO[k]=keep; }
function makePerson(cfg){ cfg=Object.assign({},cfg); if(!cfg._v) cfg._v=personSeed(cfg)||1; const {g,f}=personGeo(cfg), model=T3.SkeletonUtils.clone(personProto(f)); let m=null; model.traverse(o=>{ if(o.isSkinnedMesh) m=o; }); m.geometry=g; m.boundingSphere=new T3.Sphere(new V(0,0.95,0),1.7);
  const mt=[PEOPLE.cloth,PEOPLE.atlas].map(q=>{ const c=q.clone(); c.vertexColors=true; c.side=T3.DoubleSide; return c; }); mt[0].onBeforeCompile=weave; grainify(mt[0],3,2.5); mt[0].customProgramCacheKey=()=>'weave'; m.material=mt[0]; const bq=mulberry(cfg._v*11+9), tall=cfg.kid?1:1+(bq()-0.5)*0.10+(cfg.brawn?0.02:0), wide=cfg.kid?1:1+(bq()-0.42)*(f?0.10:0.17); const h=rigBody(model,(f?WOMAN_K:PERSON_K)*tall,cfg); model.scale.x*=wide; model.scale.z*=wide; m.material=mt; h.mats.length=0; h.mats.push(...mt); h.woman=f; h.mesh=m; h.cfg=cfg; h.far=false; CROWD.push(h); return h; }
// people beyond a few steps from the camera are drawn with a quarter of the triangles
const CROWD=[], _cw=new V(); let crowdI=0;
function crowdLod(){ const n=Math.min(CROWD.length,30); for(let k=0;k<n;k++){ if(crowdI>=CROWD.length) crowdI=0; const h=CROWD[crowdI]; if(!h.root.parent){ h.gone=(h.gone||0)+1; if(h.gone>200){ CROWD[crowdI]=CROWD[CROWD.length-1]; CROWD.pop(); } else crowdI++; continue; } h.gone=0; crowdI++;
    _cw.setFromMatrixPosition(h.root.matrixWorld); const d=_cw.distanceTo(camera.position)/((h.root.scale.x||1)*(QUAL.level>=2?0.7:[1,3,7][TOP()])), far=d>(h.far?12:14); const tk=!!(h.clip&&h.clip.name.startsWith('C_Sit')); if(far!==h.far||tk!==!!h.tuck){ h.far=far; h.tuck=tk; h.mesh.geometry=bodyGeo(h); } headLod(h,_cw.distanceTo(camera.position)); } }
