/* ================= Cattle and sheep: models/cow.glb and models/sheep.glb as rebuilt by tools/look/beasts.py =================
   One hornless breed (Herodotus IV.29) in dun, red and dark coats; sheep with a coat of locks. The coat is painted by the shader from the
   zones stored in the model (dark points, a pale belly and muzzle ring, hollows) over the same fur picture as the horses. */
const HIDES=[];
const wether=(hex,top)=>{ const c=new T3.Color(hex), l=c.r*0.3+c.g*0.59+c.b*0.11; if(l>top) c.multiplyScalar(top/l); return c; };
function hideMat(coat,skin,kind){ const m=new T3.MeshStandardMaterial({color:coat,roughness:0.97,metalness:0,name:'hide'}), U={uFur:FUR,uSkin:{value:skin},uSeed:{value:Math.random()*9},uWool:{value:kind==='sheep'?1:0},uPatch:{value:kind==='cow'?0.5+0.5*Math.random():0.35}};
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,U); sh.uniforms.uHL=HORSE_LIFT; sh.vertexShader='varying vec3 vRest;\n'+HORSE_VS+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vZ=_zone; vHU=uv; vRest=position*1000.0;');
    sh.fragmentShader='varying vec3 vRest; uniform float uHL,uSeed,uWool,uPatch; uniform sampler2D uFur; uniform vec3 uSkin; varying vec4 vZ; varying vec2 vHU; float hSh=0.0;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { float za=vZ.a*8.0, id=floor(za+0.5), nose=1.0; if(uWool<0.5&&fwidth(za)>0.012){ nose=smoothstep(0.4,4.8,za); id=5.0; } /* between two zones: the hide darkens towards the nose, no hard teeth and no spark of an eye */ else if(id>2.5&&id<4.5&&abs(za-3.0)>0.04) id=5.0; vec3 f=texture2D(uFur,vHU*vec2(1.7,2.4)).rgb, c=diffuseColor.rgb; float big=texture2D(uFur,vHU*0.13+uSeed).b-0.5, mid=texture2D(uFur,vHU*0.6+uSeed).b-0.5;
        if(uWool>0.5){ vec3 w=texture2D(uFur,vHU*vec2(2.6,1.3)+uSeed).rgb; float k=smoothstep(0.02,0.11,vZ.a); vec3 wool=c*(0.62+0.42*w.r+0.25*mid+0.5*(w.b-0.5)); wool=mix(wool,wool*vec3(0.72,0.60,0.46),clamp(1.15-vZ.b*1.25,0.0,0.75)); c=id>2.5?vec3(0.012,0.008,0.006):mix(uSkin*(0.6+0.7*f.r),wool,k); hSh=id>2.5?6.0:0.25*(1.0-k); }
        else if(id<0.5||id>4.5){ float lum=dot(c,vec3(0.3,0.59,0.11)); c*=1.0+big*uPatch*1.5+mid*0.35; c=mix(c,vec3(1.10,0.98,0.80)*(lum*1.25+0.05),vZ.g*0.36); c=mix(c,uSkin,vZ.r*0.85); if(id>4.5) c=mix(c,vec3(0.035,0.028,0.027),0.85*nose); c*=0.66+0.62*f.r; hSh=id>4.5?0.25:0.25+0.6*f.r; }
        else if(id<2.5){ c=mix(vec3(0.030,0.024,0.019),vec3(0.070,0.055,0.042),f.b); hSh=0.05; } else { c=vec3(0.012,0.007,0.005); hSh=6.0; }
        if(uWool<0.5&&vRest.y<-34.0){ /* the face, in the resting pose: a wet dark eye in its hollow, nostrils, the line of the mouth */
          vec3 q=vec3(abs(vRest.x),vRest.yz); float e=length((q-vec3(5.9,-44.0,45.5))*vec3(0.5,0.80,1.15)), fr=1.0-smoothstep(-53.2,-51.6,q.y);
          c*=1.0-0.62*smoothstep(3.0,0.9,e); if(e<1.02){ c=mix(vec3(0.030,0.014,0.007),vec3(0.004),smoothstep(0.9,0.5,e)); hSh=7.0; }
          float n=length((q-vec3(2.15,-54.0,38.6))*vec3(0.95,0.0,1.35)+vec3(0.0,0.0,0.45*(q.x-2.15))); c*=1.0-0.90*fr*smoothstep(1.15,0.7,n);
          float mo=abs(q.z-35.0-0.10*(q.y+54.0)); c*=1.0-0.75*smoothstep(0.42,0.12,mo)*smoothstep(-46.5,-49.0,q.y); }
        diffuseColor.rgb=c*mix(0.40,1.0,vZ.b); }`).replace('#include <lights_fragment_end>',horseShine('(diffuseColor.rgb*0.4+0.012)*hSh','13.0')); };
  m.customProgramCacheKey=()=>'beast|hide'; m.defines=Object.assign({},m.defines,{USE_UV:''}); return m; }
{ const _rc=recolor; recolor=function(model,mats,col){ const Q={}; model.traverse(o=>{ if(o.isSkinnedMesh&&o.geometry.attributes._zone&&/^body(Lo)?$/.test(o.name)) Q[o.name]=o; }); if(!Q.body||!Q.bodyLo||!('White' in col)) return _rc(model,mats,col);
    const sheepy=!('Pink' in col), ox=!sheepy&&!(typeof col.White==='string'), coat=wether(sheepy||ox?col.White:col.Black,sheepy?0.36:ox?0.10:0.22); if(!sheepy){ const g=coat.r*0.3+coat.g*0.59+coat.b*0.11; coat.r=lerp(coat.r,g,0.1); coat.g=lerp(coat.g,g,0.1); coat.b=lerp(coat.b,g,0.1); }
    const skin=sheepy?new T3.Color('#54443a'):coat.clone().multiplyScalar(0.22), m=hideMat(coat,skin,sheepy?'sheep':ox?'ox':'cow'); m.name='White'; mats.push(m); Q.bodyLo.parent.remove(Q.bodyLo); const b=Q.body; b.material=m; b.castShadow=true; b.receiveShadow=true; b.userData._keepSh=true; b.frustumCulled=true;
    for(const g of [b.geometry,Q.bodyLo.geometry]) if(!g._bsBig){ g.computeBoundingSphere(); g.boundingSphere.radius*=1.6; g._bsBig=true; }
    HIDES.push({b,hi:b.geometry,lo:Q.bodyLo.geometry,far:sheepy?11:16}); b.geometry=Q.bodyLo.geometry; }; }
let hideN=0;
function hidesLod(){ if(!HIDES.length) return; for(let i=0;i<4;i++){ const h=HIDES[hideN++%HIDES.length]; h.b.getWorldPosition(_wp); const d=_wp.distanceTo(camera.position), g=d<h.far*(h.b.geometry===h.hi?1.15:1)?h.hi:h.lo; if(h.b.geometry!==g) h.b.geometry=g; } }
