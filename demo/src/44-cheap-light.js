/* ================= Cheaper light: matte things do not need the physical shader ================= */
// Felt, wood, earth, grass and cloth have no shine, yet every one of their pixels ran the full physically based formula. three.js picks
// the shader by the material's type, so the same object (with every reference to it) is switched to the plain diffuse shader in place.
function matteOne(m){ if(!m||m._matte||m._keep||!m.isMeshStandardMaterial||m.isMeshPhysicalMaterial) return;
  if(m.metalness>0.05||m.roughness<0.78||m.envMap||m.normalMap||m.roughnessMap||m.metalnessMap||m.name==='Skin'){ if(m.name==='Skin') m._keep=true; return; }
  m._matte=true; if(m.defines){ m.defines=Object.assign({},m.defines); delete m.defines.STANDARD; } m.type='MeshLambertMaterial'; m.isMeshStandardMaterial=false; m.isMeshLambertMaterial=true; m.specularMap=null; m.reflectivity=1; m.refractionRatio=0.98; m.combine=T3.MultiplyOperation; m.needsUpdate=true; }
function matteAll(m){ if(Array.isArray(m)) for(const x of m) matteOne(x); else matteOne(m); }
{ // a copy of a switched material has to be switched as well, not left half way between the two
  const P0=T3.MeshStandardMaterial.prototype, _clone=P0.clone; P0.clone=function(){ const c=_clone.call(this); if(this._matte){ c._matte=false; c.type='MeshStandardMaterial'; matteOne(c); } return c; }; }
scene.traverse(o=>{ if(o.isMesh) matteAll(o.material); });

// ---------- the ground in tiles: only the part in front of the camera is drawn ----------
if(GROUND_MESH) try{ (function(){ const G0=GROUND_MESH.geometry, pr=G0.parameters, nx=pr.widthSegments, nz=pr.heightSegments, ix=G0.index, CX=6, CZ=20, pos=G0.attributes.position;
  for(let a=0;a<CX;a++) for(let b=0;b<CZ;b++){ const x0=Math.floor(nx*a/CX), x1=Math.floor(nx*(a+1)/CX), z0=Math.floor(nz*b/CZ), z1=Math.floor(nz*(b+1)/CZ), I=new Uint32Array((x1-x0)*(z1-z0)*6), box=new T3.Box3(), v=new V(); let k=0;
    for(let z=z0;z<z1;z++) for(let x=x0;x<x1;x++){ const q=(z*nx+x)*6; for(let j=0;j<6;j++){ const id=ix.getX(q+j); I[k++]=id; if((x+z)%2===0||x===x0||x===x1-1||z===z0||z===z1-1) box.expandByPoint(v.fromBufferAttribute(pos,id)); } }
    const g=new T3.BufferGeometry(); for(const n in G0.attributes) g.setAttribute(n,G0.attributes[n]); g.setIndex(new T3.BufferAttribute(I,1)); g.boundingBox=box; g.boundingSphere=box.getBoundingSphere(new T3.Sphere()); g.boundingSphere.radius+=2;
    const t=new T3.Mesh(g,GROUND_MESH.material); t.receiveShadow=true; t.renderOrder=-5; t.userData.landmark=true; scene.add(t); }
  scene.remove(GROUND_MESH); })(); }catch(err){ console.warn('ground tiles',err); }
