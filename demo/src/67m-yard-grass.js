/* =====================================================================================================
   GRASS IN THE YARD. Where feet and carts do not go, the grass of a village stays: short trodden tussocks in the islands between the paths,
   taller weeds along the foot of the palisade, outside and inside. One instanced mesh for each kind, set once.
   ===================================================================================================== */
{ const r=mulberry(9043), O=new T3.Object3D(), C=new T3.Color(), near=obstacles.filter(o=>Math.hypot(o.x-SELO.x,o.z-SELO.z)<44), set=[], G2=new T3.Group();
  const clear=(x,z,m)=>near.every(o=>Math.hypot(x-o.x,z-o.z)>(o.r||0.4)+m);
  const plant=(geo,H,n,tone,at)=>{ const m=new T3.MeshStandardMaterial({vertexColors:true,side:T3.DoubleSide,roughness:1}); windify(m,H); const wd=m.onBeforeCompile;
    m.onBeforeCompile=function(sh,q){ wd.call(this,sh,q); sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);'); }; m.customProgramCacheKey=()=>'tussock'+H;
    const im=new T3.InstancedMesh(geo,m,n); let k=0; for(let i=0;i<n*14&&k<n;i++){ const p=at(); if(!p) continue; const s=p.s; O.position.set(p.x,groundH(p.x,p.z)-0.04,p.z); O.rotation.set((r()-0.5)*0.16,r()*TAU,(r()-0.5)*0.16); O.scale.set(s*(0.9+r()*0.4),s*(0.75+r()*0.5),s*(0.9+r()*0.4)); O.updateMatrix(); im.setMatrixAt(k,O.matrix); im.setColorAt(k,C.set(tone[(r()*tone.length)|0]).multiplyScalar(0.8+r()*0.3)); k++; }
    im.count=k; im.receiveShadow=true; im.castShadow=false; im.computeBoundingSphere(); G2.add(im); set.push(im); };
  const q=isTouch?0.5:1;
  /* the yard: most of it where the earth is least worn */
  plant(tussockGeo(15,0,0.12,0.28,0.22,0.0058,1201),1,Math.round(1500*q),['#b4c98a','#cbd69c','#a3bb78','#ddd9ae'],()=>{ const d=5+Math.sqrt(r())*27.6, a=r()*TAU, x=SELO.x+Math.sin(a)*d, z=SELO.z+Math.cos(a)*d; if(r()<seloBare(x,z)*2.2||!clear(x,z,0.25)) return null; return {x,z,s:0.8+r()*0.9}; });
  /* weeds by the posts; none in the gates */
  plant(tussockGeo(16,0,0.22,0.46,0.20,0.0078,1307),1.4,Math.round(420*q),['#a5bd7c','#c2cb92','#95ad6c','#d6d2a2'],()=>{ const a=r()*TAU, out=r()<0.45, d=SELO.wall+(out?0.35+r()*0.9:-0.35-r()*r()*1.3), x=SELO.x+Math.sin(a)*d, z=SELO.z+Math.cos(a)*d; if(seloShut(x,z)<0.8||!clear(x,z,0.1)||inWheat(x,z,0.4)) return null; return {x,z,s:0.7+r()*0.8}; });
  scene.add(G2); let t=0; const _p=FEAT.post; FEAT.post=function(real){ _p(real); t-=real; if(t>0) return; t=0.5; G2.visible=Math.hypot(camera.position.x-SELO.x,camera.position.z-SELO.z)<95; };
  FEAT._yard=set; }
