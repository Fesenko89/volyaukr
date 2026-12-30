/* ---- lean frame: the world is measured anew only where something moved ----
   Every frame three.js recomposed the place of each of some 15 000 objects (bones of men behind the hill, carts that have stood since the
   beginning, sticks inside hidden rooms) and then walked over all of them again to ask what is in view. Here an object is composed only when
   it has moved, a still group sleeps and is only looked at now and then, a hidden one waits until it is shown, and a group that is
   out of sight and throws no shadow into it is taken out of the walk as a whole. */
const LEAN={on:true,f:0,still:24,every:7,cull:true,n:0,skip:0,F:new T3.Frustum(),S:new T3.Sphere(),M:new T3.Matrix4(),off:[],fresh:false,busy:false};
{ const O3=T3.Object3D.prototype, UP=O3.updateMatrixWorld, LIGHTY=o=>o.isLight||o.isCamera;
  renderer.debug.checkShaderErrors=/[?&]debug/.test(location.search);   /* reading the log of each program made the game stand still when a new one came */
  /* has the object moved since it was last composed here? */
  const moved=o=>{ const p=o.position,q=o.quaternion,s=o.scale; let c=o._lc; if(!c){ c=o._lc=new Float64Array(11); c[0]=NaN; }
    if(c[0]===p.x&&c[1]===p.y&&c[2]===p.z&&c[3]===q._x&&c[4]===q._y&&c[5]===q._z&&c[6]===q._w&&c[7]===s.x&&c[8]===s.y&&c[9]===s.z&&o._lp===o.parent) return false;
    c[0]=p.x;c[1]=p.y;c[2]=p.z;c[3]=q._x;c[4]=q._y;c[5]=q._z;c[6]=q._w;c[7]=s.x;c[8]=s.y;c[9]=s.z;o._lp=o.parent; return true; };
  let changed=0;
  function walk(o,force){
    if(!o.visible&&o._lc&&!force0){ o._late=true; return; }
    if(o._late){ o._late=false; force=true; }
    const f=o.updateMatrixWorld;
    if(f!==UP&&!o.isSkinnedMesh&&!LIGHTY(o)){ f.call(o,force); return; }   /* it has a way of its own */
    if(o.matrixAutoUpdate){ if(moved(o)){ o.updateMatrix(); } }
    if(o.matrixWorldNeedsUpdate||force){ if(o.matrixWorldAutoUpdate!==false){ if(o.parent===null) o.matrixWorld.copy(o.matrix); else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld,o.matrix); } o.matrixWorldNeedsUpdate=false; force=true; changed++;
      if(o.isCamera) o.matrixWorldInverse.copy(o.matrixWorld).invert();
      if(o.isSkinnedMesh){ if(o.bindMode==='attached') o.bindMatrixInverse.copy(o.matrixWorld).invert(); else o.bindMatrixInverse.copy(o.bindMatrix).invert(); } }
    const c=o.children; for(let i=0,l=c.length;i<l;i++) walk(c[i],force); }
  let force0=false;
  const boned=o=>{ let b=false; o.traverse(c=>{ if(c.isBone||c.isSkinnedMesh) b=true; }); return b; };
  scene.updateMatrixWorld=function(force){ if(LEAN.fresh&&!force) return; if(!LEAN.on||force){ return UP.call(this,force); }
    const f=++LEAN.f, L=this.children, me=P.h&&P.h.root, cx=camera.position.x, cz=camera.position.z; if(this.matrixAutoUpdate) this.updateMatrix(); if(this.matrixWorldNeedsUpdate){ this.matrixWorld.copy(this.matrix); this.matrixWorldNeedsUpdate=false; }
    for(let i=0,l=L.length;i<l;i++){ const o=L[i]; let s=o._ln; if(!s){ s=o._ln={still:0,k:i%LEAN.every,n:-1,bone:false}; o._lp=o.parent; }
      if(s.n!==o.children.length){ s.n=o.children.length; s.bone=boned(o); s.still=0; }
      if(!o.visible&&o._lc){ o._late=true; continue; }
      if(o===me){ changed=0; walk(o,false); continue; }
      if(o._late){ s.still=0; }
      /* a man out of sight moves his limbs for nobody: every third frame is enough */
      if(s.bone&&s.out&&(f+s.k)%3&&!o._late) continue;
      if(s.still>LEAN.still&&(f+s.k)%LEAN.every){ if(!moved(o)) continue; o.updateMatrix(); s.still=0; if(!s.bone) s.at=undefined; walk(o,true); continue; }
      changed=0; walk(o,false); if(changed){ if(s.still>LEAN.still&&!s.bone) s.at=undefined; s.still=0; } else s.still++; } };
  /* what is out of sight: whole groups, by a sphere around everything in them */
  const V1=new V(), S1=new T3.Sphere(), BX=new T3.Box3();
  function ball(o,s){ s.at=LEAN.f+600+(Math.random()*300|0); s.lit=false; s.heavy=0; BX.makeEmpty(); let bad=false; o.traverse(c=>{ s.heavy++; if(c.isLight||c.isCamera) s.lit=true; if(c.isPoints||c.isInstancedMesh||c.isBatchedMesh||c.frustumCulled===false&&!c.isSkinnedMesh) bad=true; if(c.isSkinnedMesh||!c.geometry||!c.geometry.attributes||!c.geometry.attributes.position) return; if(!c.geometry.boundingSphere) c.geometry.computeBoundingSphere(); S1.copy(c.geometry.boundingSphere).applyMatrix4(c.matrixWorld); if(!isFinite(S1.radius)){ bad=true; return; } V1.copy(S1.center).addScalar(S1.radius); BX.expandByPoint(V1); V1.copy(S1.center).subScalar(S1.radius); BX.expandByPoint(V1); });
    s.bad=bad||s.lit; const m=o.matrixWorld.elements; if(s.bone){ s.r=Math.max(3.4,BX.isEmpty()?0:BX.getSize(V1).length()/2+1); s.x=s.z=0; s.y=1; if(!BX.isEmpty()){ BX.getCenter(V1); s.r=Math.max(s.r,Math.hypot(V1.x-m[12],V1.z-m[14])+s.r); } }
    else if(BX.isEmpty()){ s.bad=true; } else { BX.getCenter(V1); s.x=V1.x-m[12]; s.y=V1.y-m[13]; s.z=V1.z-m[14]; s.r=BX.getSize(V1).length()/2+0.6; } s.off=Math.hypot(s.x||0,s.z||0); }
  LEAN.before=function(){ if(!LEAN.on||!LEAN.cull) return; const L=scene.children, me=P.h&&P.h.root, off=LEAN.off; off.length=0; camera.updateMatrixWorld(); LEAN.M.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse); LEAN.F.setFromProjectionMatrix(LEAN.M);
    const sd=V1.copy(sun.position).sub(sun.target.position).normalize(), sx=sd.x/Math.max(0.12,sd.y), sz=sd.z/Math.max(0.12,sd.y), cast=sun.castShadow; let budget=30; LEAN.skip=0; LEAN.n=L.length; const SS=LEAN.S, G1=LEAN.F;
    for(let i=0,l=L.length;i<l;i++){ const o=L[i]; if(!o.visible||!o.children.length||o===me||o===camera) continue; const s=o._ln; if(!s) continue;
      if(!s.bone&&s.still<=LEAN.still){ s.out=false; continue; }   /* something in it moves: no telling how far */
      if(s.at===undefined||s.at<LEAN.f){ if(budget--<=0){ if(s.at===undefined) continue; } else ball(o,s); }
      if(s.bad||s.heavy<3){ s.out=false; continue; } const m=o.matrixWorld.elements, p=o.position; SS.center.set(p.x+s.x,p.y+s.y,p.z+s.z); /* a turned group keeps its things at the same reach */ SS.radius=s.r+(s.still>LEAN.still?0:s.off); let see=G1.intersectsSphere(SS);
      /* it may still throw a shadow into the picture: the sphere is slid along the light */
      if(!see&&cast){ const R=SS.radius, d=Math.hypot(SS.center.x-camera.position.x,SS.center.z-camera.position.z); if(d<170+R) for(let k=1;k<=8&&!see;k++){ const h=(R*1.6+2)*k/8; SS.center.set(p.x+s.x-sx*h,p.y+s.y-h*0.5,p.z+s.z-sz*h); see=G1.intersectsSphere(SS); } }
      if(see&&s.out){ o._late=true; walk(o,true); }   /* it comes into view: at once, all of it */
      s.out=!see; if(!see){ o.visible=false; off.push(o); LEAN.skip+=s.heavy; } } };
  LEAN.after=function(){ const off=LEAN.off; for(let i=0;i<off.length;i++) off[i].visible=true; off.length=0; };
  const draw=(o,k)=>{ if(!o) return; const r=o[k].bind(o); o[k]=function(a,b){ if(LEAN.busy||!LEAN.on||(o===renderer&&a!==scene)||(o===renderer&&renderer.getRenderTarget())) return r(a,b); LEAN.busy=true; scene.updateMatrixWorld(); LEAN.before(); LEAN.fresh=true; try{ return r(a,b); }finally{ LEAN.fresh=false; LEAN.after(); LEAN.busy=false; } }; };
  draw(composer,'render'); draw(renderer,'render'); 
  /* and a man out of sight is posed as seldom as he is measured, with the time that went by */
  const _ap=applyPose; applyPose=function(h,p,dt){ const s=LEAN.on&&dt&&h!==P.h&&h.root&&h.root._ln; if(s&&s.out){ h._ow=(h._ow||0)+dt; if((LEAN.f+1+s.k)%3) return; dt=h._ow; } h._ow=0; return _ap(h,p,dt); }; }
