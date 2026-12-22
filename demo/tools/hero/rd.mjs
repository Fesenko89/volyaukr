import fs from 'fs'; import path from 'path'; import * as T from 'three';
export function readGltf(f){ const j=JSON.parse(fs.readFileSync(f)); const bin=fs.readFileSync(path.join(path.dirname(f),decodeURIComponent(j.buffers[0].uri)));
  const CT={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}, N={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
  const acc=i=>{ const a=j.accessors[i], v=j.bufferViews[a.bufferView], C=CT[a.componentType], n=N[a.type], st=v.byteStride||C.BYTES_PER_ELEMENT*n, o=(v.byteOffset||0)+(a.byteOffset||0), out=new C(a.count*n); for(let k=0;k<a.count;k++){ const s=bin.buffer.slice(bin.byteOffset+o+k*st,bin.byteOffset+o+k*st+C.BYTES_PER_ELEMENT*n); out.set(new C(s),k*n); } if(a.normalized){ const m=a.componentType===5121?255:65535; return Float32Array.from(out,x=>x/m);} return out; };
  const nodes=j.nodes, par=new Map(); nodes.forEach((n,i)=>(n.children||[]).forEach(c=>par.set(c,i)));
  const sk=j.skins[0], ibm=acc(sk.inverseBindMatrices), joints=sk.joints.map((ni,i)=>{ const m=new T.Matrix4().fromArray(ibm,i*16).invert(); return {name:nodes[ni].name,node:nodes[ni],parent:sk.joints.indexOf(par.get(ni)),bind:m,pos:new T.Vector3().setFromMatrixPosition(m)}; });
  const prims=[]; j.meshes.forEach(m=>m.primitives.forEach(p=>{ const o={name:m.name,mat:j.materials[p.material],idx:Array.from(acc(p.indices))}; for(const k in p.attributes) o[k]=acc(p.attributes[k]); prims.push(o); }));
  return {j,joints,prims,ibm}; }
