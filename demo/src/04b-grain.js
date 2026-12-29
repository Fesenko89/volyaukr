/* ================= What things are made of: wood, leather, felt and metal =================
   One small texture (textures/grain.webp, drawn by tools/look/grain.py) holds the relief of wood in red, leather in green and felt in blue.
   Plain coloured shapes carry, in the attribute aG, where to read it and what they are made of; textured cloth reads it by its own uv.
   It costs one texture read per pixel. On the higher levels the same relief also bends the light. */
const GRAIN={rel:{value:0},tex:{value:null}};
{ const px=new T3.DataTexture(new Uint8Array([128,128,128,255]),1,1,T3.RGBAFormat); px.needsUpdate=true; GRAIN.tex.value=px;
  new T3.TextureLoader().load('textures/grain.webp',t=>{ t.wrapS=t.wrapT=T3.RepeatWrapping; t.anisotropy=4; GRAIN.tex.value=t; }); }
// kind: 1 wood, 2 leather, 3 felt and cloth, 4 metal; 0 leaves the thing plain. Without a kind it is read from the shape itself
function grainify(m,kind,scale){ if(!m||m._grain) return m; m._grain=true; const prev=m.onBeforeCompile, uv=kind!==undefined, src=uv?`vec3(vMapUv*${(scale||1).toFixed(2)},${kind.toFixed(1)})`:'vGr';
  if(!uv) m.defaultAttributeValues={aG:[0,0,0]};
  m.onBeforeCompile=function(sh,r){ if(prev) prev.call(this,sh,r); sh.uniforms.uGrain=GRAIN.tex; sh.uniforms.uGRel=GRAIN.rel;
    if(!uv) sh.vertexShader='attribute vec3 aG; varying vec3 vGr;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vGr=aG;');
    sh.fragmentShader='uniform sampler2D uGrain; uniform float uGRel; float gH=0.5, gM=0.0; vec2 gD=vec2(0.0);'+(uv?'':' varying vec3 vGr;')+'\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { vec3 g=${src}, t=texture2D(uGrain,g.xy).rgb; vec2 gx=dFdx(g.xy), gy=dFdy(g.xy); vec3 kk=g.z>3.5?vec3(0.0,0.0,0.0010):g.z>2.5?vec3(0.0,0.0,0.0011):g.z>1.5?vec3(0.0,0.0013,0.0):g.z>0.5?vec3(0.0022,0.0,0.0):vec3(0.0);
        if(uGRel>0.0) gD=vec2(dot(textureGrad(uGrain,g.xy+gx,gx,gy).rgb-t,kk),dot(textureGrad(uGrain,g.xy+gy,gx,gy).rgb-t,kk))*uGRel;
         if(g.z>3.5){ gH=0.2+t.r*0.36+t.b*0.24; diffuseColor.rgb*=0.70+0.60*gH; } else if(g.z>2.5){ gH=t.b; gM=1.0; diffuseColor.rgb*=0.66+0.68*gH; } else if(g.z>1.5){ gH=t.g; diffuseColor.rgb*=0.56+0.88*gH; } else if(g.z>0.5){ gH=t.r; vec3 c=diffuseColor.rgb; float y=dot(c,vec3(0.3,0.59,0.11)); diffuseColor.rgb=mix(c,vec3(1.08,1.0,0.90)*y,0.08+0.42*gH*gH)*(0.50+0.96*gH); } }`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=gM>0.5?max(roughnessFactor,0.92):clamp(roughnessFactor*(1.45-0.9*gH),0.08,1.0);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(uGRel>0.0&&abs(gD.x)+abs(gD.y)>0.0){ vec3 px=dFdx(-vViewPosition), py=dFdy(-vViewPosition), r1=cross(py,normal), r2=cross(normal,px); float dt=dot(px,r1)*faceDirection; vec2 dh=gD*smoothstep(0.05,0.45,abs(dot(normal,normalize(vViewPosition)))); vec3 gs=dh.x*r1+dh.y*r2; gs*=min(1.0,0.75*abs(dt)/max(1e-12,length(gs))); /* where the cloth is stretched the relief must not turn over: it glittered there */ normal=normalize(abs(dt)*normal-sign(dt)*gs+vec3(1e-9)); }`); };
  const ck=m.customProgramCacheKey, tag='grain'+(uv?src:'')+(prev?prev.toString().length+prev.toString().slice(0,60):''); m.customProgramCacheKey=()=>tag; m.needsUpdate=true; return m; }

const _gh={h:0,s:0,l:0};
function grainKind(m,geo){ if(m.userData.grain!==undefined) return m.userData.grain; if(m.map||m.transparent||m.emissive&&m.emissiveIntensity>0&&m.emissive.r+m.emissive.g+m.emissive.b>0.9) return 0; if(m.metalness>=0.4) return 4;
  m.color.getHSL(_gh,T3.SRGBColorSpace); const h=_gh.h*360, t=geo.type||'';
  if(t==='LatheGeometry') return 0; /* turned clay has no fibres */
  if(_gh.s<0.13) return _gh.l>0.6?3:_gh.l<0.12?0:3; if(h<13||h>52) return 3; if(_gh.l>0.66) return 3;
  return /Sphere|Torus|Capsule|Plane|Circle|Icosa|Dodeca/.test(t)?2:1; }
// where each corner reads the relief: along the longest side and across it, in metres, a different place for every thing
let _gn=0;
function grainOf(g,m,sx,sy,sz,type){ const p=g.attributes.position, n=p.count, out=new Float32Array(n*3), k=grainKind(m,{type:type||g.type}); if(!k) return out; g.computeBoundingBox(); const b=g.boundingBox, s=[sx||1,sy||1,sz||1], S=[(b.max.x-b.min.x)*s[0],(b.max.y-b.min.y)*s[1],(b.max.z-b.min.z)*s[2]], L=S[0]>=S[1]&&S[0]>=S[2]?0:S[1]>=S[2]?1:2, q=(++_gn*0.381)%1, U=k===1?0.75:k===4?1.6:k===2?2.2:1.5, W=k===1?1.9:U, a=p.array;
  for(let i=0;i<n;i+=3){ const X=(j,c)=>a[(i+j)*3+c]*s[c], e1=[X(1,0)-X(0,0),X(1,1)-X(0,1),X(1,2)-X(0,2)], e2=[X(2,0)-X(0,0),X(2,1)-X(0,1),X(2,2)-X(0,2)], N=[Math.abs(e1[1]*e2[2]-e1[2]*e2[1]),Math.abs(e1[2]*e2[0]-e1[0]*e2[2]),Math.abs(e1[0]*e2[1]-e1[1]*e2[0])];
    /* the face looks along D; of the two other axes the longer one of the thing is the way the fibres run */
    const D=N[0]>=N[1]&&N[0]>=N[2]?0:N[1]>=N[2]?1:2, u=D===L?(L+1)%3:L, v=3-D-u, end=k===1&&D===L?0.35:1; for(let j=0;j<3&&i+j<n;j++){ const o=(i+j)*3; out[o]=X(j,u)*U*end+q; out[o+1]=X(j,v)*W*end+q*3.1; out[o+2]=k; } }
  return out; }
const GRAIN_GEO=new WeakMap();
function grainMesh(o){ const m=o.material, g=o.geometry; if(g&&g.attributes.position&&!g.attributes.normal) g.computeVertexNormals(); if(!m||Array.isArray(m)||!g||!g.attributes.position||g.attributes.aG||o.isSkinnedMesh||o.isInstancedMesh||m.map||m.vertexColors||m.transparent||o.morphTargetInfluences||!(m.isMeshStandardMaterial||m._matte)) return;
  const k=grainKind(m,g); if(!k) return; o.updateWorldMatrix(true,false); const e=o.matrixWorld.elements, s=[0,4,8].map(i=>Math.hypot(e[i],e[i+1],e[i+2])), key=k+'|'+s.map(v=>v.toFixed(1)); let c=GRAIN_GEO.get(g); if(!c) GRAIN_GEO.set(g,c=new Map());
  let q=c.get(key); if(!q){ q=g.index?g.toNonIndexed():g.clone(); if(!q.attributes.normal) q.computeVertexNormals(); q.setAttribute('aG',new T3.BufferAttribute(grainOf(q,m,s[0],s[1],s[2],g.type),3)); if(g.boundingSphere) q.boundingSphere=g.boundingSphere.clone(); c.set(key,q); }
  o.geometry=q; if(!m._grain) grainify(m); }
// gold beaten in relief: drawn as heights, then turned into a picture with dark hollows and a map of slopes
let BEATEN=null;
function beatenGold(){ if(BEATEN) return BEATEN; const W=192, H=448, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'); x.fillStyle='#484848'; x.fillRect(0,0,W,H); x.lineCap='round'; x.lineJoin='round';
  // every figure is laid on in thin layers, so its edge is round and not cut
  const puff=(draw,w)=>{ for(let i=0;i<5;i++){ x.globalAlpha=0.3; x.lineWidth=Math.max(0.6,w*(1-i*0.2)); x.strokeStyle=x.fillStyle='#fff'; draw(); } x.globalAlpha=1; };
  const line=(P1,w)=>puff(()=>{ x.beginPath(); P1.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])); x.stroke(); },w), dot=(a,b,r)=>{ for(let i=0;i<4;i++){ x.globalAlpha=0.35; x.fillStyle='#fff'; x.beginPath(); x.arc(a,b,r*(1-i*0.22),0,TAU); x.fill(); } x.globalAlpha=1; };
  const curl=(a,b,r,s,t0)=>puff(()=>{ x.beginPath(); for(let t=0;t<13;t++){ const q=t/12, an=t0+s*q*8.5, R=r*(1-q*0.86); x[t?'lineTo':'moveTo'](a+Math.cos(an)*R,b+Math.sin(an)*R); } x.stroke(); },4);
  const deer=(ox,oy,k,s)=>{ const p=q=>q.map(v=>[ox+s*v[0]*k,oy+v[1]*k]); line(p([[-26,2],[-10,-3],[8,-2],[22,-6]]),19*k); line(p([[-28,-1],[-20,1]]),20*k); line(p([[20,-6],[30,-22]]),11*k); line(p([[30,-24],[43,-19]]),8*k); line(p([[-27,5],[-38,16],[-24,24],[-12,25]]),6*k); line(p([[20,3],[32,14],[20,24],[8,25]]),6*k); line(p([[-34,-6],[-40,-12]]),4*k);
    for(let i=0;i<4;i++) curl(ox+s*(26-i*15)*k,oy-(33-i*2)*k,8*k,-s,s>0?0.4:2.7); line(p([[30,-26],[4,-28],[-22,-24]]),4*k); };
  deer(96,150,1.15,1); deer(94,246,0.98,-1); for(let i=0;i<3;i++){ curl(74+i*22,325,12,i%2?1:-1,i*1.3); } curl(84,366,10,1,0); curl(107,366,10,-1,3.1); for(let i=0;i<6;i++) curl(42+i*22,82,9,i%2?1:-1,1.6);
  for(const y of [104,196,292]){ line([[20,y],[172,y]],4); for(let a=26;a<170;a+=9) dot(a,y+9,3.2); }
  { const L=t=>[lerp(10,57,t),lerp(24,430,t)], R=t=>[lerp(182,135,t),lerp(24,430,t)]; for(const F of [L,R]){ line([F(0),F(1)],4); for(let i=0;i<=44;i++){ const q=F(i/44); dot(q[0]+(F===L?8:-8),q[1],3.4); } } line([[10,30],[182,30]],4); for(let a=18;a<180;a+=9) dot(a,42,3.4); line([[57,428],[135,428]],4); }
  const d=x.getImageData(0,0,W,H).data, h=new Float32Array(W*H); for(let i=0;i<W*H;i++) h[i]=d[i*4]/255+0.02*Math.sin(i*12.9898)*Math.sin(i*0.37); const at=(a,b)=>h[clamp(b,0,H-1)*W+clamp(a,0,W-1)];
  const mk=f=>{ const o=new Uint8Array(W*H*4); for(let b=0;b<H;b++) for(let a=0;a<W;a++){ const r=f(a,b), k=((H-1-b)*W+a)*4; o[k]=r[0]; o[k+1]=r[1]; o[k+2]=r[2]; o[k+3]=255; } const t=new T3.DataTexture(o,W,H,T3.RGBAFormat); t.magFilter=T3.LinearFilter; t.minFilter=T3.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=4; t.needsUpdate=true; return t; };
  const nt=mk((a,b)=>{ const nx=(at(a-1,b)-at(a+1,b))*2.2, ny=(at(a,b+1)-at(a,b-1))*2.2, l=Math.hypot(nx,ny,1); return [(nx/l*0.5+0.5)*255,(ny/l*0.5+0.5)*255,(1/l*0.5+0.5)*255]; });
  const ct=mk((a,b)=>{ let v=at(a,b), av=0; for(const q of [[-5,0],[5,0],[0,-5],[0,5],[-3,-3],[3,3],[-3,3],[3,-3]]) av+=at(a+q[0],b+q[1])/8; const k=clamp(0.86+(v-av)*1.5,0.34,1); return [250*k,192*k*(0.84+0.16*k),92*k*(0.7+0.3*k)]; }); ct.colorSpace=T3.SRGBColorSpace;
  return BEATEN=new T3.MeshStandardMaterial({map:ct,normalMap:nt,metalness:0.72,roughness:0.34,name:'beaten'}); }
