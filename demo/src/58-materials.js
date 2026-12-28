/* ================= Materials: Argis, his weapons, the people and the things around ================= */
// Argis's clothes: wool, leather and felt over the pictures of his own model; dyes from madder and woad, not paint
for(const m of P.h.mats||[]){ const k={Shirt:[3,3],Pants:[3,3],Boots:[2,1.6],Felt:[3,2]}[m.name]; if(k&&m.map) grainify(m,k[0],k[1]); if(m.name==='Shirt') m.side=T3.DoubleSide; if(m.name==='Shirt') m.color.setRGB(m.color.r*0.6,m.color.g*0.42,m.color.b*0.40); if(m.name==='Pants') m.color.multiplyScalar(0.8); if(m.name==='Felt') m.color.multiplyScalar(0.85); if(m.name==='Gold') m.color.set('#e0a844'); }
// metals are metals: nearly all of what they show is the sky and the ground around them
const METAL_SEEN=new WeakSet();
function metalOne(m){ if(!m||!m.isMeshStandardMaterial||m.transparent||METAL_SEEN.has(m)||!(m.metalness>=0.4||m.name==='Gold')) return; METAL_SEEN.add(m); if(m.name==='beaten'){ if(ENV17){ m.envMap=ENV17; m.envMapIntensity=1.7; m.needsUpdate=true; } return; }
  const c=m.color.getHSL({h:0,s:0,l:0},T3.SRGBColorSpace), gold=!m.vertexColors&&c.s>0.35&&c.h>0.07&&c.h<0.16; m.metalness=gold?0.8:Math.max(m.metalness,0.85); m.roughness=gold?clamp(m.roughness,0.28,0.5):clamp(m.roughness,0.58,0.7); if(!gold&&!m.vertexColors) m.color.multiplyScalar(0.72);   /* forged iron and bronze: a dull sheen, not a mirror */ if(gold&&m.emissive) m.emissive.multiplyScalar(0.35); if(ENV17){ m.envMap=ENV17; m.envMapIntensity=gold?1.15:1; } m.needsUpdate=true; }
const dress=o=>{ if(!o.isMesh) return; if(Array.isArray(o.material)) o.material.forEach(metalOne); else metalOne(o.material); grainMesh(o); };
// everything plain that stands, hangs or is carried
{ const L=[]; scene.traverse(o=>{ if(o.isMesh) L.push(o); }); L.forEach(dress); PSHIELD.traverse(dress); }
{ const _mk=mkEnt; mkEnt=function(...a){ const e=_mk.apply(this,a); if(e&&e.root) e.root.traverse(dress); return e; }; }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); GRAIN.rel.value=DIET.weak?0:ULTRA.on?1:[0.8,0.55,0,0,0][QUAL.level]; }; }
