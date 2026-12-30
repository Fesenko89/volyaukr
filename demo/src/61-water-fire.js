/* ======================================================================
   61. WATER, WET GROUND AND FIRE
   Puddles are the ground itself: they fill the hollows of the trodden earth as it rains, with ragged banks, the sky in them and rings
   from the drops. The river bends the sky and the far bank and lets the bed show in the shallows. The hearths burn with a flame counted
   beforehand by a fluid simulation (tools/hearth_flame_sim.py) over coals, charred wood and ash
   ====================================================================== */
const SKC=SKYFX.U||{uTop:{value:new T3.Color('#4f7fb0')},uMid:{value:new T3.Color('#9fb8c8')},uHor:{value:new T3.Color('#c8c8b8')},uSunC:{value:new T3.Color('#ffe0b0')}};
const WF={uWet:{value:0},uPour:{value:0},uTm:{value:0},uSkT:SKC.uTop,uSkM:SKC.uMid,uSkH:SKC.uHor,uSkS:SKC.uSunC,uSunD:{value:SUN_DIR},uDayK:{value:1},uFlame:{value:new T3.Vector4(0,-99,0,0)},uMir:{value:null},uMirM:{value:new T3.Matrix4()},uMirK:{value:0}};
const WF_GLSL=`uniform float uWet,uPour,uTm,uDayK; uniform vec3 uSkT,uSkM,uSkH,uSkS,uSunD; uniform vec4 uFlame; uniform sampler2D uMir; uniform mat4 uMirM; uniform float uMirK;
  /* «ультра» looks into a real mirrored picture of the place, bent by the waves */
  vec3 wfMir(vec3 sky,vec3 p,vec3 N){ if(uMirK<0.01) return sky; vec4 q=uMirM*vec4(p,1.0); vec2 u=q.xy/q.w+N.xz*0.16; u=clamp(u,0.002,0.998); return mix(sky,texture2D(uMir,u).rgb,uMirK); }
  vec3 wfSky(vec3 r){ float y=max(r.y,0.0); vec3 c=mix(uSkH,uSkM,smoothstep(0.0,0.22,y)); return mix(c,uSkT,smoothstep(0.12,0.8,y)); }
  vec2 wfDrops(vec2 w){ vec2 s=vec2(0.0); for(int k=0;k<2;k++){ vec2 q=w*(k==0?2.3:3.7)+float(k)*17.3, c=floor(q), f=fract(q)-0.5; vec3 h=fract(sin(vec3(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)),dot(c,vec2(113.5,271.9))))*43758.5453);
      float t=uTm*(0.8+0.5*h.z)+h.z*9.0, n=fract(t); vec2 o=f-(fract(h.xy+floor(t)*0.618)-0.5)*0.45; float r=length(o), d=r-n*0.3; s+=o/max(r,0.02)*sin(d*62.0)*exp(-d*d*700.0)*(1.0-n)*(1.0-smoothstep(0.24,0.34,r)); } return s; }
`;
/* ---------- the wet ground ---------- */
if(GROUND_MESH){ const gm=GROUND_MESH.material, prev=gm.onBeforeCompile, keyWas=gm.customProgramCacheKey;
  const patch=function(sh,r){ prev.call(this,sh,r); Object.assign(sh.uniforms,WF); const mask=!STEP.on&&TURF.tx; if(mask&&!sh.uniforms.uMask) sh.uniforms.uMask={value:TURF.tx}; const has=/uniform[^;]*\buMask\b/.test(sh.fragmentShader), bare=!TURF.tx?'0.6':`texture2D(uMask,${STEP_UV('wfP')}).${STEP.on?'b':'a'}`;
    sh.fragmentShader=(has||!TURF.tx?'':'uniform sampler2D uMask;\n')+WF_GLSL+sh.fragmentShader.replace('#include <opaque_fragment>',`#include <opaque_fragment>
      { vec2 wfP=vCloudP; vec3 v=normalize((vec4(normalize(vViewPosition),0.0)*viewMatrix).xyz); float wy=cameraPosition.y-v.y*length(vViewPosition), far=length(vViewPosition);
        /* the strip the river keeps wet */
        float bank=1.0-smoothstep(0.05,0.55,wy-(${WATER_Y.toFixed(2)})+0.25*(texture2D(uCloudTex,wfP*0.09).r-0.5)); bank*=step(abs(wy-(${WATER_Y.toFixed(2)})),4.0);
        gl_FragColor.rgb*=mix(1.0,0.6,bank);
        if(uWet>0.004){ vec3 up=normalize((vec4(normalize(vNormal),0.0)*viewMatrix).xyz); float b=${bare}, n1=texture2D(uCloudTex,wfP*0.031+0.17).r, n2=texture2D(uCloudTex,wfP*0.013+0.61).r, n3=texture2D(uCloudTex,wfP*0.17).r;
          float h=n1*0.62+n2*0.3+(n3-0.5)*0.14+(1.0-up.y)*7.0+(1.0-smoothstep(0.1,0.6,b))*0.12+0.22*(1.0-smoothstep(2.5,6.5,distance(wfP,uFlame.xz))), lv=0.14+0.215*uWet, pud=smoothstep(lv,lv-0.012,h), deep=clamp((lv-h)*9.0,0.0,1.0), damp=smoothstep(lv+0.16,lv,h);
          gl_FragColor.rgb*=mix(1.0,mix(0.74,0.56,damp),uWet); 
          vec3 R=reflect(-v,vec3(0.0,1.0,0.0)); float F0=pow(1.0-max(v.y,0.0),5.0); gl_FragColor.rgb+=wfSky(R)*uWet*(0.02+0.16*F0)*(0.4+0.6*damp)*(1.0-pud);
          if(pud>0.0){ float nr=1.0-smoothstep(10.0,34.0,far); vec2 rn=vec2(0.0); if(nr>0.0&&uPour>0.01) rn=wfDrops(wfP)*uPour*nr*0.30; rn+=(vec2(texture2D(uCloudTex,wfP*0.33+uTm*0.021).r,texture2D(uCloudTex,wfP*0.33+0.5-uTm*0.017).r)-0.5)*0.035;
            vec3 N=normalize(vec3(rn.x,1.0,rn.y)); R=reflect(-v,N); float F=0.025+0.975*pow(1.0-clamp(dot(N,v),0.0,1.0),5.0);
            vec3 sk=wfSky(R)*(0.42+0.58*smoothstep(0.03,0.42,R.y+(n3-0.5)*0.10)); sk=wfMir(sk,cameraPosition-v*far,N); float sd=max(dot(R,normalize(uSunD)),0.0); sk+=uSkS*(pow(sd,1400.0)*22.0+pow(sd,90.0)*0.35)*uDayK*(1.0-0.9*uPour);
            vec3 tf=uFlame.xyz-(cameraPosition-v*far); float fd=length(tf); sk+=vec3(1.0,0.42,0.1)*uFlame.w*pow(max(dot(R,tf/fd),0.0),60.0)*3.0/(1.0+fd*0.12);
            vec3 mud=gl_FragColor.rgb*mix(0.95,0.5,deep)+uSkM*vec3(0.050,0.040,0.026)*deep;
            gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(mud,sk,clamp(F,0.0,1.0)),pud); } } }`); };
  gm.onBeforeCompile=patch; gm.customProgramCacheKey=function(){ return keyWas.call(this)+'|wet'; }; gm.needsUpdate=true; STEP.patch=patch; }

/* ---------- the river ---------- */
if(RIVER){ const m=RIVER.mesh.material; m.envMap=null; m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,WF);
    sh.vertexShader='attribute float aDep; varying float vDep; varying vec2 vFlow;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vDep=aDep; vFlow=position.xz;');
    sh.fragmentShader='varying float vDep; varying vec2 vFlow;\n'+WF_GLSL+sh.fragmentShader.replace('#include <opaque_fragment>',`#include <opaque_fragment>
      { vec2 w=vFlow; float far=length(vViewPosition), dep=max(vDep,0.0), sh0=1.0-smoothstep(0.15,0.9,dep); vec3 v=normalize((vec4(normalize(vViewPosition),0.0)*viewMatrix).xyz); vec3 lit=mix(gl_FragColor.rgb,vec3(dot(gl_FragColor.rgb,vec3(0.33))),0.3);
        vec2 a=texture2D(normalMap,mat2(0.94,0.34,-0.34,0.94)*w*0.052+vec2(-uTm*0.030,0.0)).rg-0.5, b=texture2D(normalMap,mat2(0.90,-0.44,0.44,0.90)*w*0.137+vec2(-uTm*0.085,uTm*0.012)).rg-0.5, c=texture2D(normalMap,mat2(0.8,0.6,-0.6,0.8)*w*0.41+vec2(-uTm*0.16,uTm*0.05)).rg-0.5;
        vec2 n=(a*0.26+b*0.22)*(1.0-0.55*smoothstep(20.0,120.0,far))+c*(0.20+0.4*sh0)*(1.0-smoothstep(10.0,50.0,far)); if(uPour>0.01&&far<34.0) n+=wfDrops(w)*uPour*0.34*(1.0-smoothstep(12.0,34.0,far));
        vec3 N=normalize(vec3(n.x,1.0,n.y)), R=reflect(-v,N); R.y=abs(R.y); float F=0.02+0.98*pow(1.0-clamp(dot(N,v),0.0,1.0),5.0); F*=mix(0.62,1.0,smoothstep(0.2,1.1,dep));
        /* low rays that cross the stream meet the far bank and its reeds, not the sky */
        float bk=smoothstep(0.30,0.10,R.y/max(abs(R.z),0.05)+0.12*(b.x+c.y))*smoothstep(0.15,0.6,abs(R.z)); vec3 sky=wfSky(R); sky=mix(sky,uSkM*vec3(0.17,0.19,0.10),bk*0.8); sky=wfMir(sky,cameraPosition-v*far,N);
        float sd=max(dot(R,normalize(uSunD)),0.0); sky+=uSkS*(pow(sd,700.0)*14.0+pow(sd,60.0)*0.45)*uDayK*(1.0-0.92*uPour);
        vec3 body=mix(vec3(0.150,0.150,0.080),vec3(0.036,0.070,0.060),smoothstep(0.1,1.5,dep))*(uSkM*0.75+0.35*uSkS*uDayK*(1.0-0.8*uPour)); float ab=1.0-exp(-dep*1.7);
        /* foam: a broken thread along the banks, white water where the ford is shallow */
        float fo=texture2D(normalMap,vec2(w.x*0.21-uTm*0.13,w.y*0.45)).r*0.6+texture2D(normalMap,vec2(w.x*0.63-uTm*0.31,w.y*0.9)).g*0.4, fm=smoothstep(0.56,0.70,fo)*smoothstep(0.75,0.2,dep)*smoothstep(0.03,0.16,dep)*0.55+smoothstep(0.50,0.62,fo)*(1.0-smoothstep(0.02,0.13,dep))*0.5;
        float A=ab*(1.0-F)+F; vec3 col=(body*ab*(1.0-F)+sky*F)/max(A,0.01); col=mix(col,(uSkM*0.8+uSkS*0.25*uDayK),fm); A=max(A,fm); gl_FragColor=vec4(col,A*smoothstep(0.0,0.05,vDep)); }`); };
  m.customProgramCacheKey=()=>'river61'; m.needsUpdate=true; }

/* the ford: stones the river has rolled, thick in the shallows and thinning out on the banks */
{ const N=230, g=ROCK_GEO||new T3.DodecahedronGeometry(1,1), im=new T3.InstancedMesh(g,new T3.MeshStandardMaterial({color:'#ffffff',roughness:0.85}),N), o=new T3.Object3D(), c=new T3.Color(); let n=0; for(let i=0;i<600&&n<N;i++){ const a=rand(-1,1), z=FORD.z+rand(-9.5,9.5), x=FORD.x+a*Math.abs(a)*9.5, y=groundH(x,z), wd=WATER_Y-y; if(wd<-0.45||(wd<0&&Math.random()<0.55)) continue; const big=n%14===0&&Math.abs(x-FORD.x)>2.6, s=big?rand(0.35,0.6):rand(0.09,0.26); o.position.set(x,y-s*0.12,z); o.rotation.set(rand(-0.2,0.2),rand(0,TAU),rand(-0.2,0.2)); o.scale.set(s*rand(0.9,1.5),s*rand(0.4,0.65),s*rand(0.8,1.1)); o.updateMatrix(); im.setMatrixAt(n,o.matrix); c.set(['#7d766a','#6b6962','#8d8270','#5d5c58'][n%4]).multiplyScalar(wd>-0.12?0.62:1); im.setColorAt(n++,c); } im.count=n; im.receiveShadow=true; im.frustumCulled=true; im.computeBoundingSphere&&im.computeBoundingSphere(); scene.add(im); }
/* ---------- the mirror of «ультра»: the place drawn once more from under the water, half as sharp, only when there is water to look at ---------- */
const MIRR={rt:null,cam:new T3.PerspectiveCamera(),B:new T3.Matrix4().set(0.5,0,0,0.5,0,0.5,0,0.5,0,0,0.5,0.5,0,0,0,1),pl:new T3.Plane(),v:new T3.Vector4(),q:new T3.Vector4(),k:0,n:new V(),bg:new T3.Color()};
function mirrorDraw(){ if(CTX_LOST||window.__NORENDER||!ULTRA.on) { WF.uMirK.value=0; return; } const c=camera.position, onR=RIVER?clamp(1-(riverVd(c.x,c.z)-45)/20,0,1):0, wet=WF.uWet.value>0.15?1:0; if(!onR&&!wet){ WF.uMirK.value=0; return; }
  const y=onR?WATER_Y:groundH(P.pos.x,P.pos.z); if(!onR){ MIRR.y=MIRR.y===undefined?y:lerp(MIRR.y,y,0.15); } const Y=onR?WATER_Y:MIRR.y; if(c.y<Y+0.15){ WF.uMirK.value=0; return; }
  const sz=renderer.getDrawingBufferSize(new T3.Vector2()).multiplyScalar(TOPK.pr/renderer.getPixelRatio()), mq=TOP()===2?1:0.5, w=Math.max(2,Math.round(sz.x*mq)), h=Math.max(2,Math.round(sz.y*mq)); if(!MIRR.rt) MIRR.rt=new T3.WebGLRenderTarget(w,h,{type:T3.HalfFloatType}); else if(MIRR.rt.width!==w||MIRR.rt.height!==h) MIRR.rt.setSize(w,h);
  /* the camera under the surface, turned upside down with the world */
  const m=MIRR.cam; camera.updateMatrixWorld(); m.position.set(c.x,2*Y-c.y,c.z); const d=camera.getWorldDirection(MIRR.n), up=new V(0,1,0).applyQuaternion(camera.quaternion); m.up.set(-up.x,up.y,-up.z); m.lookAt(c.x+d.x,2*Y-c.y-d.y,c.z+d.z); m.near=camera.near; m.far=Math.min(camera.far,ULTRA.on?6000:900); m.updateMatrixWorld(); m.projectionMatrix.copy(camera.projectionMatrix); m.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  WF.uMirM.value.copy(MIRR.B).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
  /* the near plane is the water: nothing under it gets into the picture */
  MIRR.pl.setFromNormalAndCoplanarPoint(MIRR.n.set(0,1,0),new V(0,Y+0.02,0)).applyMatrix4(m.matrixWorldInverse); const p=MIRR.v.set(MIRR.pl.normal.x,MIRR.pl.normal.y,MIRR.pl.normal.z,MIRR.pl.constant), M=m.projectionMatrix.elements, q=MIRR.q; q.x=(Math.sign(p.x)+M[8])/M[0]; q.y=(Math.sign(p.y)+M[9])/M[5]; q.z=-1; q.w=(1+M[10])/M[14]; p.multiplyScalar(2/p.dot(q)); M[2]=p.x; M[6]=p.y; M[10]=p.z+1; M[14]=p.w;
  const off=[RIVER&&RIVER.mesh,RIVER&&RIVER.wide,GROUND_MESH,ULTRA.far,WX.rain,P.archer&&typeof VM!=='undefined'?VM.g:null].filter(o=>o&&o.visible); for(const o of off) o.visible=false; const rt=renderer.getRenderTarget(), sa=renderer.shadowMap.autoUpdate, tm=renderer.toneMapping; renderer.shadowMap.autoUpdate=false; renderer.toneMapping=T3.NoToneMapping; WF.uMirK.value=0; const was=WF.uMir.value; WF.uMir.value=null;
  try{ renderer.setRenderTarget(MIRR.rt); renderer.clear(); renderer.render(scene,m); } finally{ renderer.setRenderTarget(rt); renderer.shadowMap.autoUpdate=sa; renderer.toneMapping=tm; for(const o of off) o.visible=true; } WF.uMir.value=MIRR.rt.texture; WF.uMirK.value=onR?Math.min(1,onR*3):1; }

/* ---------- the hearths ---------- */
const HF_TEX=(()=>{ const t=new T3.Texture(); t.flipY=false; t.generateMipmaps=false; t.minFilter=t.magFilter=T3.LinearFilter; t.colorSpace=T3.NoColorSpace; const im=new Image(); im.onload=()=>{ t.image=im; t.needsUpdate=true; }; im.src='textures/hearth.webp'; return t; })();
/* aP: place and height; aS: seed and strength */
const HFL=cardLayer(isTouch?60:140,`attribute vec4 aP; attribute vec2 aS; uniform vec2 uW; uniform float uT; varying vec2 vU; varying vec3 vF; varying float vA; varying float vHt;
  void main(){ vec3 c=aP.xyz; vec2 d=normalize(cameraPosition.xz-c.xz); float y=position.y, m=fract(aS.x*7.31)<0.5?-1.0:1.0; vec3 w=c+vec3(d.y,0.0,-d.x)*position.x*aP.w*0.62+vec3(0.0,y*aP.w,0.0); w.xz+=uW*y*y*aP.w*(0.20+0.05*sin(uT*2.1+aS.x*40.0));
    float f=mod(uT*19.0*(0.85+0.3*fract(aS.x*3.7))+aS.x*32.0,32.0); vF=vec3(floor(f),mod(floor(f)+1.0,32.0),fract(f)); vU=vec2(position.x*m+0.5,1.0-y); vA=aS.y; vHt=y; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0); }`,
  `uniform sampler2D uN; uniform float uNi; varying vec2 vU; varying vec3 vF; varying float vA; varying float vHt; vec2 fr(float f){ return texture2D(uN,(vec2(mod(f,8.0),floor(f/8.0))+clamp(vU,vec2(0.012,0.006),vec2(0.988,0.994)))/vec2(8.0,4.0)).rg; }
  void main(){ vec2 q=mix(fr(vF.x),fr(vF.y),vF.z); float t=q.x*(0.6+0.4*vA), foot=smoothstep(0.0,0.10,vHt+0.03*sin(vU.x*23.0+vF.x)-0.35*(vU.x-0.5)*(vU.x-0.5));
    /* thin gas at the root is clear, the body yellow, the cooling tips orange and red */
    vec3 c=mix(vec3(0.34,0.022,0.0),vec3(1.05,0.21,0.012),smoothstep(0.05,0.30,t)); c=mix(c,vec3(1.35,0.55,0.07),smoothstep(0.28,0.60,t)); c=mix(c,vec3(1.55,1.00,0.36),smoothstep(0.62,1.0,t)); c=mix(c,vec3(1.1,0.40,0.10),(1.0-smoothstep(0.0,0.12,vHt))*0.6);
    float a=smoothstep(0.05,0.32,t)*foot*vA; gl_FragColor=vec4(c*a*mix(1.0,0.85,uNi),a*mix(0.72,0.55,smoothstep(0.5,1.0,t))); }`,
  {uT:FIRE_T,uN:{value:HF_TEX},uW:FIRE_WIND,uNi:{value:0}},4);
/* smoke of the hearths: thin, blue-grey against the dark and brown against the sky; white steam in the rain */
const HSM=cardLayer(isTouch?40:110,`attribute vec4 aP; attribute vec2 aS; varying vec2 vU; varying float vS; varying float vA; void main(){ vec4 c=viewMatrix*vec4(aP.xyz,1.0); float r=aS.x*6.283+aS.y*1.2; vec2 p=vec2(position.x,position.y-0.5); vU=p*2.0; p=mat2(cos(r),sin(r),-sin(r),cos(r))*p; c.xy+=p*aP.w; vS=aS.x; float k=aS.y; vA=smoothstep(0.0,0.16,k)*pow(1.0-k,1.6)*smoothstep(1.0,4.5,-c.z)*(1.0-smoothstep(62.0,85.0,-c.z)); gl_Position=projectionMatrix*c; }`,
  `uniform sampler2D uN; uniform float uT; uniform vec3 uC; uniform float uD; varying vec2 vU; varying float vS; varying float vA; void main(){ float r=length(vU); if(r>1.0) discard; float n=texture2D(uN,vU*0.17+vec2(vS*3.1,vS*7.7-uT*0.02)).r*0.6+texture2D(uN,vU*0.47+vec2(vS*9.1,uT*0.03)).r*0.4; float a=smoothstep(0.1,0.9,(1.0-r)*0.9+n-0.45)*(1.0-r*r)*vA*uD; gl_FragColor=vec4(uC*(0.75+0.5*n)*a,a); }`,
  {uT:FIRE_T,uN:{value:CLOUD_TEX},uC:{value:new T3.Color()},uD:{value:0.3}},3);
/* the bed: ash, coals that breathe, charred wood or dung and bones, a ring of stones. One mesh for each fire */
const HEARTH_M=(()=>{ const m=new T3.MeshStandardMaterial({vertexColors:true,roughness:1,name:'hearth'}); m.onBeforeCompile=sh=>{ sh.uniforms.uT=FIRE_T; sh.uniforms.uCl={value:CLOUD_TEX}; sh.vertexShader='attribute float aGlow; varying float vGl; varying vec3 vHp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vGl=aGlow; vHp=position;');
    sh.fragmentShader='uniform float uT; uniform sampler2D uCl; varying float vGl; varying vec3 vHp;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n float hn=texture2D(uCl,vHp.xz*0.9+vHp.y*1.3).r, hf=texture2D(uCl,vHp.zx*3.1+vHp.y*2.0).r; diffuseColor.rgb*=0.74+0.52*hf;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n { float br=texture2D(uCl,vHp.xz*0.45+vec2(uT*0.035,-uT*0.022)).r, g=vGl*smoothstep(0.42,0.72,hf*0.55+hn*0.25+br*0.45); totalEmissiveRadiance+=mix(vec3(0.75,0.06,0.004),vec3(1.7,0.62,0.10),smoothstep(0.35,0.95,g))*g*1.5; }'); }; return m; })();
function hearthBed(kind,scale){ const P0=[], C=[], GL=[], I=[], R=scale*1.75, v=new V(), q=new T3.Quaternion(), M=new T3.Matrix4(), col=new T3.Color();
  const add=(geo,m4,c,gl,rough)=>{ const p=geo.attributes.position, b=P0.length/3; for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i); const gg=typeof gl==='function'?gl(v):gl; if(rough){ const h=Math.sin(v.x*91.7+v.y*47.3+v.z*73.1); v.multiplyScalar(1+h*rough); } v.applyMatrix4(m4); P0.push(v.x,v.y,v.z); col.set(c); C.push(col.r,col.g,col.b); GL.push(gg); } if(geo.index) for(const i of geo.index.array) I.push(b+i); else for(let i=0;i<p.count;i++) I.push(b+i); geo.dispose(); };
  const put=(x,y,z,rx,ry,rz,s)=>M.compose(new V(x,y,z),q.setFromEuler(new T3.Euler(rx,ry,rz,'YXZ')),s||new V(1,1,1)).clone();
  /* a low mound of ash, its skirt buried in the ground */
  { const n=22, K=6, p=[], ix=[], cc=[]; const b=P0.length/3; for(let k=0;k<=K;k++) for(let i=0;i<n;i++){ const a=i/n*TAU, w=1+0.10*Math.sin(a*3+scale*9)+0.05*Math.sin(a*7), r=R*0.98*k/K*w; P0.push(Math.sin(a)*r,(k===K?-0.10:0.055*(1-(k/K)*(k/K))+0.012*Math.sin(a*5+k*2))*Math.max(0.6,scale*2.4),Math.cos(a)*r); col.set(k<3?'#3a342e':'#6b655c').lerp(new T3.Color('#4a4036'),k/K); C.push(col.r,col.g,col.b); GL.push(k===0?1:k===1?1:k===2?0.75:k===3?0.22:0); }
    for(let k=0;k<K;k++) for(let i=0;i<n;i++){ const a=b+k*n+i, d=b+k*n+(i+1)%n; I.push(a,a+n,d, d,a+n,d+n); } }
  /* coals */
  for(let i=0;i<22;i++){ const a=i*2.4, r=R*0.52*Math.sqrt((i+0.5)/22), s=scale*(0.10+0.07*Math.abs(Math.sin(i*5.1))); add(new T3.IcosahedronGeometry(1,0),put(Math.sin(a)*r,0.05*scale*2,Math.cos(a)*r,i,i*2,0,new V(s,s*0.7,s)),'#1a1512',1-0.5*r/(R*0.52),0.1); }
  /* wood charred from the inside out, leaning together over the coals */
  const nl=kind==='pit'?5:6; for(let i=0;i<nl;i++){ const a=i/nl*TAU+0.35*Math.sin(i*9.1), L=scale*(1.7+0.35*Math.sin(i*4.7)), rr=scale*(0.085+0.025*Math.sin(i*7.3)), lean=0.40+0.12*Math.sin(i*3.3), geo=new T3.CylinderGeometry(rr*0.8,rr,L,7,5); const m4=new T3.Matrix4().makeRotationY(a).multiply(new T3.Matrix4().makeTranslation(0,scale*0.34,scale*0.52)).multiply(new T3.Matrix4().makeRotationX(-Math.PI/2+lean));
    const b=P0.length/3; add(geo,m4,'#4b3625',p=>clamp((p.y+L*0.12)/(L*0.45),0,1)*0.95,0.03); for(let k=b;k<P0.length/3;k++){ const ch=clamp(1.35-Math.hypot(P0[k*3],P0[k*3+2])/(scale*0.85),0,1); C[k*3]*=1-0.82*ch; C[k*3+1]*=1-0.80*ch; C[k*3+2]*=1-0.74*ch; } }
  if(kind==='pit') for(let i=0;i<4;i++){ const a=i*1.9+0.8, r=R*0.72, s=scale*1.9; add(new T3.CylinderGeometry(0.018,0.026,0.30,6,3),put(Math.sin(a)*r,0.05*s,Math.cos(a)*r,Math.PI/2,a*1.7,0,new V(s,s,s)),'#c9bda2',0,0.02); }   // bones feed the fire where the steppe has no wood (Herodotus IV.61)
  /* field stones, no two alike, sooty on the side of the fire */
  const ns=kind==='pit'?13:10; for(let i=0;i<ns;i++){ const a=(i+0.25*Math.sin(i*5.7))/ns*TAU, s=scale*(0.27+0.08*Math.sin(i*3.9)), r=R*(1.02+0.04*Math.sin(i*2.3)), b=P0.length/3; add(new T3.DodecahedronGeometry(1,1),put(Math.sin(a)*r,s*0.28,Math.cos(a)*r,0.3*Math.sin(i),a,0.3*Math.cos(i*2),new V(s*1.15,s*0.72,s*0.85)),['#77706a','#6a6258','#857a6a','#5f5a55'][i%4],0,0.055); for(let k=b;k<P0.length/3;k++){ const so=clamp((R*1.0-Math.hypot(P0[k*3],P0[k*3+2]))/(scale*0.25)+0.3,0,1)*0.75; for(let e=0;e<3;e++) C[k*3+e]*=1-so; } }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(P0,3)); g.setAttribute('color',new T3.Float32BufferAttribute(C,3)); g.setAttribute('aGlow',new T3.Float32BufferAttribute(GL,1)); g.setIndex(I); g.computeVertexNormals(); const m=new T3.Mesh(g,HEARTH_M); m.receiveShadow=true; m.castShadow=false; return m; }
const SPOT_M=new T3.MeshBasicMaterial({map:glowMat.map,color:'#ff8a3c',transparent:true,opacity:0,depthWrite:false,blending:T3.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2});
const SPOT_G=new T3.PlaneGeometry(1,1).rotateX(-Math.PI/2);
function hearthDress(f){ f.dressed=true; if(f.kind){ f.bed=hearthBed(f.kind,f.scale); f.bed.position.y=0.02; f.g.add(f.bed); } f.spot=new T3.Mesh(SPOT_G,SPOT_M); f.spot.scale.setScalar(9*Math.sqrt(f.scale)); f.spot.position.y=0.09; f.spot.renderOrder=1; f.spot.visible=false; f.g.add(f.spot); }
for(const f of fires) hearthDress(f);
const hfNear=[];
function hearthsDraw(real){ const cx=camera.position.x, cz=camera.position.z, S=todSample(TOD.cur), n=S.night, A=HFL.a.array, B=HFL.b.array; let i=0; hfNear.length=0; HFL.m.uniforms.uNi.value=n; EMBER_N.v=n; FIRE_GLOW.opacity=0.02+0.42*n; SPOT_M.opacity=0.34*n*(0.9+0.1*Math.sin(G.clock*9)); let best=null, bd=40; const pour=WF.uPour.value;
  for(const f of fires){ if(!f.dressed) hearthDress(f); const p=f.g.position, d=Math.hypot(p.x-cx,p.z-cz); f.spot.visible=n>0.05&&d<90; if(d>240||!f.g.visible) continue; hfNear.push([d,f]); if(d<bd){ bd=d; best=f; } }
  hfNear.sort((a,b)=>b[0]-a[0]);
  for(const [d,f] of hfNear){ const p=f.g.position, s=f.scale, big=!f.kind, k=(big?6:d<45?4:2), grow=clamp((G.time-f.born)/1.2,0,1)*(1-0.45*pour*(f.kind?1:0.3)); for(let c=0;c<k&&i<HFL.N;c++){ const h1=Math.abs(Math.sin(f.x*12.98+c*78.2))%1, h2=Math.abs(Math.sin(f.z*39.4+c*17.7))%1, a=c*2.399+f.x, r=c?s*(big?0.95:0.30)*(0.6+0.4*h1):0;
      A[i*4]=p.x+Math.sin(a)*r; A[i*4+1]=p.y+(f.kind?0.05*s*2:-0.1); A[i*4+2]=p.z+Math.cos(a)*r; A[i*4+3]=s*(c?2.3+1.3*h2:4.1)*(0.35+0.65*grow); B[i*2]=h1; B[i*2+1]=(c?0.8:1)*grow; i++; } }
  HFL.g.instanceCount=i; HFL.o.visible=i>0; if(i){ HFL.a.needsUpdate=true; HFL.b.needsUpdate=true; }
  /* smoke: each puff follows from the clock alone */
  const SA=HSM.a.array, SB=HSM.b.array; let j=0; const wx=WIND_DIR.x, wz=WIND_DIR.z; HSM.m.uniforms.uC.value.copy(SKC.uMid.value).lerp(SKC.uHor.value,0.4).multiplyScalar(0.42+0.45*pour); HSM.m.uniforms.uD.value=0.34+0.30*pour;
  for(let e=hfNear.length-1;e>=0;e--){ const [d,f]=hfNear[e]; if(d>85) break; if(!f.smoke) continue; const p=f.g.position, K=d<40?9:5, T=f.fear?4.5:5.5; for(let c=0;c<K&&j<HSM.N;c++){ const u=G.clock/T+c/K+f.x*0.37, k=u-Math.floor(u), id=Math.floor(u)*7+c*3.1+f.z, h1=Math.abs(Math.sin(id*12.9)), h2=Math.sin(id*7.7); const y=f.scale*2.1+k*(3.4+h1*1.6), dr=k*k*3.1+k*0.8;
      SA[j*4]=p.x+wx*dr+h2*0.25*(0.4+k*2); SA[j*4+1]=p.y+y; SA[j*4+2]=p.z+wz*dr+(h1-0.5)*0.5*(0.4+k*2); SA[j*4+3]=(0.45+k*2.7)*(0.6+f.scale); SB[j*2]=h1; SB[j*2+1]=k; j++; } }
  HSM.g.instanceCount=j; HSM.o.visible=j>0; if(j){ HSM.a.needsUpdate=true; HSM.b.needsUpdate=true; }
  const F=WF.uFlame.value; if(best) F.set(best.g.position.x,best.g.position.y+best.scale,best.g.position.z,(0.35+0.65*n)*(0.9+0.1*Math.sin(G.clock*11))); else F.w=0; }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); WF.uTm.value=(WF.uTm.value+real)%4096; WF.uWet.value=RAIN.wet; WF.uPour.value=clamp((WX.storm-0.25)/0.35,0,1); WF.uDayK.value=1-0.92*todSample(TOD.cur).night; hearthsDraw(real); }; }
/* the mirror is drawn last, when the frame is ready to be shown */
if(composer){ const _r=composer.render.bind(composer); composer.render=function(d){ mirrorDraw(); return _r(d); }; }

{ const _pb=FEAT.post; FEAT.post=function(real){ _pb(real); hidesLod(); }; }
