/* ================= «Ультра», step two: real sod underfoot and a sea of feather grass ================= */
// The sod is a photograph (ambientCG Ground037, CC0). The feather grass is grown in the vertex shader: every plant finds its own place on a
// grid that slides with the camera, so nothing is uploaded while riding. Near the eye each plant is real leaves and plumes, farther away it
// is a pair of cards photographed from the same plant when the mode is switched on.
const STEP={on:false,ready:false,uReal:{value:0},uMask:{value:null},uSod:{value:null},uRel:{value:null},meshes:[],mats:new Set()};
{ const px=new T3.DataTexture(new Uint8Array([128,128,128,255]),1,1,T3.RGBAFormat); px.needsUpdate=true; STEP.uMask.value=STEP.uSod.value=STEP.uRel.value=px; }
const STEP_NX=GROUND_MESH?GROUND_MESH.geometry.parameters.widthSegments+1:2, STEP_NZ=GROUND_MESH?GROUND_MESH.geometry.parameters.heightSegments+1:2;
const STEP_UV=LAND_UV(STEP_NX,STEP_NZ);

// ---------- the ground of the lighter levels: the same photograph, small and already tinted. It takes the place of the painted tile, so a pixel costs what it did ----------
const SOD_LITE={tex:null};
if(TURF.tx) new T3.TextureLoader().load('textures/sod-lite.webp',t=>{ t.wrapS=t.wrapT=T3.RepeatWrapping; t.colorSpace=T3.SRGBColorSpace; t.anisotropy=4; SOD_LITE.tex=t; for(const m of STEP.mats) m.needsUpdate=true; });
function steppeLight(sh){ if(!SOD_LITE.tex) return; Object.assign(sh.uniforms,{uSod:{value:SOD_LITE.tex},uMask:{value:TURF.tx}}); const f=sh.fragmentShader, i=f.indexOf(' { vec3 far=texture2D(map,vMapUv*0.137)'), j=f.indexOf('\n',i); if(i<0) return;
  sh.fragmentShader='uniform sampler2D uSod,uMask;\n'+(f.slice(0,i)+`{ vec2 w=vCloudP; vec3 s=texture2D(uSod,w*0.40).rgb, s2=texture2D(uSod,mat2(0.809,0.588,-0.588,0.809)*w*0.071).rgb; float n2=texture2D(uCloudTex,w*0.071+0.31).r, n=texture2D(uCloudTex,w*0.019).r, bare=texture2D(uMask,${STEP_UV('w')}).a, q=dot(vColor.rgb,vec3(0.3,0.59,0.11))/0.235;
     float gr=smoothstep(0.36,0.68,n*0.6+n2*0.4+(vColor.g-vColor.r)*1.6)*(1.0-bare); vec3 t=mix(vec3(0.335,0.262,0.150),vec3(0.205,0.222,0.098),gr); t=mix(t,vec3(0.300,0.218,0.142),smoothstep(0.2,0.75,bare+(n2-0.5)*0.4*step(0.02,bare)));
     diffuseColor.rgb=t*s*(0.55+0.9*s2.g)*0.92*clamp(q,0.08,1.15)/max(vColor.rgb,vec3(0.02)); }`+f.slice(j)).replace('#include <map_fragment>',''); }

// ---------- the ground: photographed sod, greener or drier by place, bare where feet and hooves have passed ----------
if(GROUND_MESH){ const gm=GROUND_MESH.material, prev=gm.onBeforeCompile;
  const patch=function(sh,r){ prev.call(this,sh,r); STEP.mats.add(this.isMaterial?this:gm); if(!STEP.on){ steppeLight(sh); return; } Object.assign(sh.uniforms,{uReal:STEP.uReal,uMask:STEP.uMask,uSod:STEP.uSod,uRel:STEP.uRel});
    sh.fragmentShader='uniform float uReal; uniform sampler2D uMask,uSod,uRel; vec2 sodN;\n'+sh.fragmentShader.replace('diffuseColor.rgb*=1.0-cloudShade(vCloudP);',`sodN=vec2(0.0);
      if(uReal>0.5){ vec2 w=vCloudP, dx=dFdx(w), dy=dFdy(w), wa=w*0.42, wb=mat2(0.809,0.588,-0.588,0.809)*w*0.173+0.37;
        vec4 mk=textureGrad(uMask,${STEP_UV('w')},vec2(0.0),vec2(0.0)); float n1=texture2D(uCloudTex,w*0.013).r, n2=texture2D(uCloudTex,w*0.083+0.31).r, n3=texture2D(uCloudTex,w*0.31+0.7).r;
        vec3 a=texture2D(uSod,wa).rgb, b=texture2D(uSod,wb).rgb, ra=texture2D(uRel,wa).rgb, rb=texture2D(uRel,wb).rgb; float mx=smoothstep(0.35,0.65,n2+(ra.b-rb.b)*0.35); vec3 s=mix(a,b,mx); vec3 rl=mix(ra,rb,mx);
        float L=dot(s,vec3(0.3,0.59,0.11)), gr=smoothstep(-0.02,0.16,s.g-s.r*0.92), wet=clamp(mk.a*0.9+(n1-0.5)*0.9+(n2-0.5)*0.35,0.0,1.0);
        vec3 soil=vec3(0.335,0.262,0.182)*(0.30+2.9*L), dry=vec3(0.44,0.375,0.225)*(0.28+2.9*L), grn=mix(vec3(dot(s,vec3(0.33))),s,0.55)*vec3(0.80,0.86,0.86);
        vec3 turf=mix(dry,grn,clamp(gr*(0.25+wet*0.75),0.0,1.0)*0.85); float bare=clamp(mk.b+(n3-0.5)*0.55*step(0.02,mk.b)+(0.5-rl.b)*0.5*mk.b,0.0,1.0); vec3 g=mix(turf,soil,smoothstep(0.25,0.8,bare));
        /* far away the eye sees the tops of the grass rather than the soil under it */
        float far=length(vViewPosition), cv=mk.g*smoothstep(9.0,52.0,far); g=mix(g,mix(vec3(0.34,0.29,0.17),vec3(0.21,0.225,0.11),wet)*(0.95+0.6*n2)*(1.0+0.32*cv),cv*0.84);
        g*=(0.74+0.52*mix(n1,n2,0.5))*vec3(0.335,0.285,0.205)*(1.0-0.40*mk.g*(1.0-smoothstep(12.0,56.0,far))); float q=dot(vColor.rgb,vec3(0.3,0.59,0.11))/0.235; diffuseColor.rgb=g*clamp(q,0.06,1.12)/max(vColor.rgb,vec3(0.02)); sodN=(rl.rg-0.5)*2.0*(1.0-smoothstep(18.0,60.0,far))*1.15; }
      diffuseColor.rgb*=1.0-cloudShade(vCloudP);`).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n if(uReal>0.5) normal=normalize(normal+(viewMatrix*vec4(sodN.x,0.0,-sodN.y,0.0)).xyz);'); };
  gm.onBeforeCompile=patch; gm.customProgramCacheKey=()=>'ground|sod'+STEP.on+!!SOD_LITE.tex; gm.needsUpdate=true; STEP.patch=patch; }

function steppeBuild(){
  const load=(u,srgb)=>{ const t=new T3.TextureLoader().load(u); t.wrapS=t.wrapT=T3.RepeatWrapping; t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy()); if(srgb) t.colorSpace=T3.SRGBColorSpace; return t; };
  STEP.uSod.value=load('textures/sod.webp',true); STEP.uRel.value=load('textures/sod-relief.webp');
  // height, feather grass, bare earth, moisture for every second metre
  const pos=GROUND_MESH.geometry.attributes.position, H=new Uint16Array(STEP_NX*STEP_NZ*4), hf=T3.DataUtils.toHalfFloat;
  for(let i=0;i<STEP_NX*STEP_NZ;i++){ const x=pos.getX(i), z=pos.getZ(i), dc=Math.hypot(x-CAMP.x,z-CAMP.z), dp=Math.hypot(x-PCAMP.x,z-PCAMP.z), vd=riverVd(x,z), td=trailDist(x,z), sc=scorchAt(x,z), n=0.5+0.5*Math.sin(x*0.19+Math.sin(z*0.13)*2.1)*Math.cos(z*0.17-x*0.05);
    let k=1; k*=smooth(3.6,6,Math.hypot(x-70,z-430)); /* ZAR+7: the yard by the evening fire is trodden bare */ k*=smooth(66,84,dc)*smooth(18,26,Math.hypot(x-CAMP.x-80,z-CAMP.z+12))*smooth(9.5,13,Math.hypot(x-CAMP.x+85,z-CAMP.z-55))*smooth(18,27,dp)*smooth(1.6,3.6,td)*smooth(11.5,17,vd)*(1-smooth(0.15,0.4,sc))*smooth(7.5,11,Math.hypot(x-SHRINE.x,z-SHRINE.z)); if(inArena(x,z)) k=0; else if(inLand(x)){ k*=1-seloBare(x,z); if(Math.hypot(x-SELO.x,z-SELO.z)<34) k*=0.35; }
    let b=1-smooth(1.1,3.1,td); b=Math.max(b,(1-smooth(20,66,dc))*(0.20+0.46*n),(1-smooth(8,14,dc))*0.75,(1-smooth(12,24,dp))*(0.4+0.4*n),1-smooth(5,10.5,vd)); if(inLand(x)) b=Math.max(b,seloBare(x,z)*0.85); if(inArena(x,z)) b=Math.max(b,0.8);
    H[i*4]=hf(pos.getY(i)); H[i*4+1]=hf(k); H[i*4+2]=hf(b); H[i*4+3]=hf(clamp(1-smooth(12,46,vd)*0.72-sc+0.3*(1-smooth(50,80,dc)),0,1)); }
  const tx=new T3.DataTexture(H,STEP_NX,STEP_NZ,T3.RGBAFormat,T3.HalfFloatType); tx.magFilter=tx.minFilter=T3.LinearFilter; tx.needsUpdate=true; STEP.uMask.value=tx;

  // a feather for the plumes; the left half of the picture is plain and serves the leaves
  const feather=canvasTex(128,256,(x,w,h)=>{ x.clearRect(0,0,w,h); x.fillStyle='#fff'; x.fillRect(0,0,56,h); const cx=96; x.strokeStyle='rgba(255,255,255,1)'; x.lineWidth=3; x.beginPath(); x.moveTo(cx,h); x.lineTo(cx,8); x.stroke();
    for(let i=0;i<330;i++){ const y=h-6-i*0.74, t=i/330, l=(5+20*Math.sin(Math.PI*Math.min(1,t*0.93+0.06)))*rand(0.7,1), s=i%2?1:-1; x.strokeStyle='rgba(255,255,255,'+rand(0.45,0.9)+')'; x.lineWidth=rand(0.9,1.7); x.beginPath(); x.moveTo(cx,y); x.quadraticCurveTo(cx+s*l*0.55,y-7,cx+s*l,y-18); x.stroke(); } },false);
  feather.generateMipmaps=true; feather.minFilter=T3.LinearMipmapLinearFilter;

  // one plant: leaves that arch outwards, and plumes that lean with the wind. aK: height along the blade, kind (0 leaf, 1 plume), a number of its own
  const plant=(leaves,plumes,seg)=>{ const P0=[], K0=[], U0=[], I0=[]; let v=0; const N=leaves+plumes; for(let b=0;b<N;b++){ const pl=b>=leaves, a=b*2.39996+0.4, r=0.03+0.07*Math.random(), R=Math.random(), h=pl?0.72+0.28*R:0.34+0.30*R, out=pl?0.10+0.12*R:0.16+0.26*R, w=pl?0.0165:0.0062, s=seg+(pl?1:0), dx=Math.cos(a+1.2), dz=Math.sin(a+1.2);
      for(let i=0;i<=s;i++){ const t=i/s, ox=Math.sin(a)*(r+out*t*t), oz=Math.cos(a)*(r+out*t*t), y=h*(pl?t-0.10*t*t*t:t*(1-0.30*t*t)); let wd=pl?(t<0.42?0.0032:w*Math.min(1,(t-0.36)/0.14)*(1.12-0.45*t)):w*(1-t*0.92);
        for(const e of [-1,1]){ P0.push(ox+dx*wd*e,y,oz+dz*wd*e); K0.push(t,pl?1:0,R); U0.push(pl&&t>=0.42?(e<0?0.52:0.98):(e<0?0.1:0.3),pl?Math.max(0,(t-0.42)/0.58):t); } if(i<s){ I0.push(v,v+1,v+2,v+1,v+3,v+2); } v+=2; } }
    return {P0,K0,U0,I0}; };
  const COL=`vec3 stipa(vec3 k,float rn,float wet){ vec3 leaf=mix(mix(vec3(0.095,0.085,0.035),vec3(0.31,0.26,0.125),k.x),mix(vec3(0.055,0.070,0.024),vec3(0.185,0.21,0.080),k.x),clamp(wet+k.z*0.5-0.2,0.0,1.0)); vec3 pl=mix(vec3(0.16,0.125,0.05),vec3(0.70,0.60,0.41),smoothstep(0.25,0.75,k.x)); return mix(leaf,pl,k.y)*(0.80+0.36*rn)*vec3(0.47,0.40,0.29); }`;
  const U=STEP.U={uTurf:STEP.uMask,uCam:{value:new T3.Vector2()},uCamF:{value:new T3.Vector2()},uEye:{value:new V()},uWindT:WIND_T,uStorm:STORM_U,uP:{value:new T3.Vector4(0,0,0,1)},uSunV:{value:new V(0,1,0)},uGlowC:{value:new T3.Color()}};
  const place=(L,cam,hs)=>`vec2 wp=${cam}+mod(aOff.xy*${L.toFixed(1)}-${cam},${L.toFixed(1)})-${(L/2).toFixed(1)}; float ds=length(wp-${cam}), de=length(wp-uEye.xz); vec4 gd=textureLod(uTurf,${STEP_UV('wp')},0.0);
      vec2 inw=step(abs(wp-vec2(wp.x>4000.0?${LND.x.toFixed(1)}:0.0,160.0)),vec2(238.0,398.0)); gd.g*=inw.x*inw.y; float an=aOff.w*43.0, ca=cos(an), sa=sin(an), edge=1.0-smoothstep(${(L*0.36).toFixed(1)},${(L*0.495).toFixed(1)},ds);
      gd.g*=1.0-uRoad.w*(1.0-smoothstep(2.95,3.7,abs(wp.x-uRoad.x)))*step(wp.y,uRoad.z); vec4 bq=texture2D(uBurn,${BURN_UV('wp')}); gd.g*=1.0-smoothstep(0.2,0.8,bq.r); float patchy=smoothstep(0.30,0.62,texture2D(uCloudTex,wp*0.021+0.13).r*0.7+texture2D(uCloudTex,wp*0.077).r*0.3); wetV=clamp(gd.a*0.9+(texture2D(uCloudTex,wp*0.013).r-0.5)*0.9,0.0,1.0);
      float roll=sin(dot(wp,vec2(0.86,0.5))*0.075-uWindT*(1.25+uStorm*1.4)+sin(wp.x*0.013+wp.y*0.021)*1.9), gust=0.5+0.5*sin(uWindT*(0.42+uStorm*0.9)+wp.x*0.022-wp.y*0.017), flut=sin(uWindT*(3.1+aOff.z*1.3)+aOff.z*40.0); ${hs}`;
  const WIND=`float bend=(0.13+0.40*gust+0.30*max(roll,0.0)+0.05*flut)*(1.0+uStorm*1.2);`;
  const make=(g,m,L,vs,fs,mask)=>{ m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,U); sh.uniforms.uRoad=ROAD_U; cloudify(sh,false); sh.vertexShader='attribute vec4 aOff; attribute vec3 aK; uniform sampler2D uBurn,uTurf,uCloudTex; uniform vec2 uCam,uCamF; uniform vec3 uEye; uniform float uWindT,uStorm; uniform vec4 uP,uRoad; varying vec3 vG; varying float vTip; varying float wetV;\n'+COL+'\n'+sh.vertexShader.replace('#include <begin_vertex>',vs).replace(' vCloudP=','\n vCloudP=');
      if(/#include <begin_vertex>/.test(sh.vertexShader)) console.warn('steppe vs'); sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>','vCloudP=transformed.xz;\n#include <project_vertex>');
      sh.fragmentShader='varying vec3 vG; varying float vTip; varying float wetV; uniform vec3 uSunV,uGlowC;\n'+COL+'\n'+sh.fragmentShader.replace('#include <map_fragment>',fs)
        .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize((viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz);')
        .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*uGlowC*vTip*(0.18+0.82*pow(max(dot(-normalize(vViewPosition),uSunV),0.0),5.0));'); }; m.customProgramCacheKey=()=>'stipa|'+mask;
    const o=new T3.Mesh(g,m); o.frustumCulled=false; o.receiveShadow=true; o.castShadow=false; o.visible=false; scene.add(o); STEP.meshes.push(o); return o; };
  STEP.dens=[]; const grid=(g,n0)=>{ const n=Math.round(n0*1.38); STEP.dens.push([g,n*n,n0*n0]); const off=new Float32Array(n*n*4); let q=0; const ord=Array.from({length:n*n},(_,i)=>i); for(let i=ord.length-1;i>0;i--){ const j=Math.random()*(i+1)|0; [ord[i],ord[j]]=[ord[j],ord[i]]; } for(const i of ord){ off[q++]=((i%n)+Math.random())/n; off[q++]=((i/n|0)+Math.random())/n; off[q++]=Math.random(); off[q++]=Math.random(); } g.setAttribute('aOff',new T3.InstancedBufferAttribute(off,4)); g.instanceCount=TOP()===2?n*n:n0*n0; g.boundingSphere=new T3.Sphere(new V(),1e4); };
  const geo=p=>{ const g=new T3.InstancedBufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(p.P0,3)); g.setAttribute('normal',new T3.Float32BufferAttribute(p.P0.map((q,i)=>i%3===1?1:0),3)); g.setAttribute('uv',new T3.Float32BufferAttribute(p.U0,2)); g.setAttribute('aK',new T3.Float32BufferAttribute(p.K0,3)); g.setIndex(p.I0); return g; };

  // ---- near: whole plants, 26 m round the eye
  const p1=plant(12,8,3), g1=geo(p1), L1=50; grid(g1,92);
  const m1=new T3.MeshLambertMaterial({map:feather,side:T3.DoubleSide,alphaTest:0.42}); m1.alphaToCoverage=true;
  make(g1,m1,L1,`${place(L1,'uCam',`float on=smoothstep(aOff.z*0.8,aOff.z*0.8+0.15,gd.g*(0.30+0.70*patchy))*edge*(1.0-smoothstep(17.0,25.0,de)*step(0.0,de));`)} ${WIND}
      float sz=(0.62+0.42*aOff.w+0.12*wetV)*on; vec3 q=vec3(position.x*ca-position.z*sa,position.y,position.x*sa+position.z*ca); float t=aK.x, hh=position.y; q.xz*=1.0+de*0.05;
      vec2 aw=wp-uP.xy; float pd=length(aw), push=(1.0-smoothstep(uP.w*0.35,uP.w*1.25,pd))*step(0.01,hh); vec2 lean=vec2(0.86,0.5)*bend*hh*hh*(0.75+0.55*aK.y)+aw/max(pd,0.05)*push*0.55*hh+vec2(cos(an*3.0),sin(an*3.0))*flut*0.02*hh; float dn=dot(lean,lean)*0.42+push*0.45*hh;
      vec3 transformed=vec3(wp.x+(q.x+lean.x)*sz,gd.r-0.02+(q.y-dn)*sz,wp.y+(q.z+lean.y)*sz); vG=stipa(aK,aOff.z,wetV)*(0.55+0.45*smoothstep(0.0,0.4,hh))*(1.0+0.30*max(roll,0.0)*aK.y); vTip=smoothstep(0.1,0.7,hh)*(0.5+0.7*aK.y);`,
    ` vec4 ft=texture2D(map,vMapUv); diffuseColor=vec4(vG*mix(0.72,1.12,smoothstep(0.35,1.0,ft.a)),min(1.0,ft.a*(1.0+0.16*max(0.0,length(vViewPosition)-2.5))));\n #include <alphatest_fragment>\n`,'near');

  // ---- far: the same plants as pictures
  const bake=new T3.WebGLRenderTarget(512,256,{type:T3.HalfFloatType,generateMipmaps:true,minFilter:T3.LinearMipmapLinearFilter,magFilter:T3.LinearFilter,samples:4}), bs=new T3.Scene();
  const bm=new T3.ShaderMaterial({uniforms:{map:{value:feather}},side:T3.DoubleSide,vertexShader:`attribute vec3 aK; varying vec3 vK; varying vec2 vU; varying float vH; void main(){ vK=aK; vU=uv; vH=position.y; vec3 p=position; p.x+=0.24*p.y*p.y; p.y-=0.05*p.x*p.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }`,
    fragmentShader:`varying vec3 vK; varying vec2 vU; varying float vH; uniform sampler2D map; ${COL} void main(){ if(texture2D(map,vU).a<0.35) discard; gl_FragColor=vec4(stipa(vK,0.5,0.30)*(0.80+0.20*smoothstep(0.0,0.45,vH)),1.0); }`});
  for(let c=0;c<2;c++) for(let k=0;k<5;k++){ const p=plant(15,7,4), g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(p.P0,3)); g.setAttribute('uv',new T3.Float32BufferAttribute(p.U0,2)); g.setAttribute('aK',new T3.Float32BufferAttribute(p.K0,3)); g.setIndex(p.I0); const o=new T3.Mesh(g,bm); o.position.set(c*2+rand(-0.5,0.32),0,rand(-0.4,0.4)); o.rotation.y=rand(0,TAU); o.scale.setScalar(rand(0.72,1.0)); bs.add(o); }
  { const cam=new T3.OrthographicCamera(-1,3,1.12,-0.02,-5,5), old=renderer.getRenderTarget(), cc=renderer.getClearColor(new T3.Color()).clone(), ca=renderer.getClearAlpha(); renderer.setRenderTarget(bake); renderer.setClearColor(new T3.Color(0.26,0.225,0.12),0); renderer.clear(); const ac=renderer.autoClear; renderer.autoClear=false; renderer.render(bs,cam); renderer.autoClear=ac; renderer.setRenderTarget(old); renderer.setClearColor(cc,ca); bs.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); }
  const card=(L,n,big,lo,hi,cam,key)=>{ const P0=[], U0=[], K0=[], I0=[]; let v=0; for(let c=0;c<2;c++){ const a=c*1.35+0.3, dx=Math.cos(a), dz=Math.sin(a); for(const [s,y] of [[-1,0],[1,0],[-1,1],[1,1]]){ P0.push(dx*s,y*1.12,dz*s); U0.push((c+(s+1)/2)*0.5,y); K0.push(y,0,0); } I0.push(v,v+1,v+2,v+1,v+3,v+2); v+=4; } const g=geo({P0,K0,U0,I0}); grid(g,n);
    const m=new T3.MeshLambertMaterial({map:bake.texture,side:T3.DoubleSide,alphaTest:0.38}); m.alphaToCoverage=true;
    return make(g,m,L,`${place(L,cam,`float on=smoothstep(aOff.z*0.8,aOff.z*0.8+0.15,gd.g*(0.30+0.70*patchy))*edge*smoothstep(${lo[0].toFixed(1)},${lo[1].toFixed(1)},de)*(1.0-smoothstep(${hi[0].toFixed(1)},${hi[1].toFixed(1)},de));`)} ${WIND}
      float sz=(0.66+0.40*aOff.w)*on*${big.toFixed(2)}, hh=position.y; vec3 q=vec3(position.x*ca-position.z*sa,position.y/${Math.sqrt(big).toFixed(3)},position.x*sa+position.z*ca); vec2 lean=vec2(0.86,0.5)*(bend-0.2)*hh*hh*0.9;
      vec3 transformed=vec3(wp.x+(q.x+lean.x)*sz,gd.r-0.03+(q.y-dot(lean,lean)*0.4)*sz,wp.y+(q.z+lean.y)*sz); vG=mix(vec3(1.0),vec3(0.60,0.83,0.55),clamp(wetV*0.9-0.1,0.0,1.0))*(0.86+0.26*aOff.z)*(1.0+0.26*max(roll,0.0)*hh)*mix(1.80,1.98,smoothstep(16.0,60.0,de)); vTip=smoothstep(0.1,0.8,hh);`,
      ` vec4 ft=texture2D(map,vMapUv); diffuseColor=vec4(ft.rgb*vG,min(1.0,ft.a*1.5)); /* with distance the single plants melt into the colour of the whole meadow, the same the ground takes there: no dots on the hills */ { float fd=length(vViewPosition); vec3 mw=mix(vec3(0.34,0.29,0.17),vec3(0.21,0.225,0.11),wetV)*vec3(0.335,0.285,0.205)*(1.24+0.24*vTip); diffuseColor.rgb=mix(diffuseColor.rgb,mw,0.35*smoothstep(12.0,30.0,fd)+0.42*smoothstep(35.0,110.0,fd)); }\n #include <alphatest_fragment>\n`,key); };
  card(120,172,1.0,[15,24],[44,58],'uCam','mid'); card(330,255,1.75,[42,56],[128,162],'uCamF','far');

  // ---- short grass between the plants, thicker than on the lighter levels
  { const P0=[], K0=[], U0=[], I0=[]; let v=0; for(let b=0;b<6;b++){ const a=b*2.4+0.3, r=0.03+0.13*Math.random(), cx=Math.sin(a)*r, cz=Math.cos(a)*r, dx=Math.cos(a*2.1), dz=Math.sin(a*2.1), h=0.55+0.45*Math.random(), R=Math.random(); for(const [s,y] of [[-1,0],[1,0],[-0.7,0.55],[0.7,0.55],[0,1]]){ P0.push(cx+dx*0.0052*s+Math.sin(a)*0.09*y*y,y*h,cz+dz*0.0052*s+Math.cos(a)*0.09*y*y); K0.push(y,0,R); U0.push(0.2,y); } I0.push(v,v+1,v+2,v+1,v+3,v+2,v+2,v+3,v+4); v+=5; }
    const g=geo({P0,K0,U0,I0}); grid(g,175); const m=new T3.MeshLambertMaterial({map:feather,side:T3.DoubleSide});
    make(g,m,40,`${place(40,'uCam',`float dens=(1.0-0.94*smoothstep(0.30,0.75,gd.b+(texture2D(uCloudTex,wp*0.23).r-0.5)*0.5))*step(-0.35,gd.r); float on=smoothstep(aOff.z*0.85,aOff.z*0.85+0.12,dens*(0.55+0.45*texture2D(uCloudTex,wp*0.11).r))*edge*(1.0-smoothstep(0.2,0.8,bq.r));`)} ${WIND}
      float sz=(0.085+0.13*aOff.w*(0.5+0.8*wetV))*on; vec3 q=vec3(position.x*ca-position.z*sa,position.y,position.x*sa+position.z*ca); q.xz*=(1.0+de*0.10)*on; float hh=position.y; vec2 lean=vec2(0.86,0.5)*bend*hh*hh*0.5; vec2 aw=wp-uP.xy; float pd=length(aw); lean+=aw/max(pd,0.05)*(1.0-smoothstep(0.15,0.55,pd))*hh*0.9;
      vec3 transformed=vec3(wp.x+q.x+lean.x*sz,gd.r-0.012+q.y*sz,wp.y+q.z+lean.y*sz); vG=mix(mix(vec3(0.10,0.082,0.036),vec3(0.29,0.245,0.125),hh),mix(vec3(0.042,0.055,0.018),vec3(0.155,0.180,0.066),hh),clamp(wetV*1.1+aK.z*0.7-0.25,0.0,1.0))*(0.75+0.45*aOff.z)*vec3(0.40,0.35,0.25); vTip=hh*0.7;`,
      ` diffuseColor=vec4(vG,1.0);\n`,'turf'); }
  STEP.ready=true; }

function steppeDens(){ if(STEP.dens) for(const [g,hi,lo] of STEP.dens) g.instanceCount=TOP()===2?hi:lo; }
function steppeSwitch(on){ on=!!on&&!!GROUND_MESH; if(on===STEP.on) return; if(on&&!STEP.ready){ try{ steppeBuild(); }catch(err){ console.warn('steppe',err); return; } }
  STEP.on=on; STEP.uReal.value=on?1:0; for(const m of STEP.mats) m.needsUpdate=true; for(const m of STEP.meshes) m.visible=on; for(const m of WISPY_SET) m.visible=!on; if(QUAL.onGrass) QUAL.onGrass(); }
{ const _s=ultraSwitch; ultraSwitch=function(on){ _s(on); if(ULTRA.far&&ULTRA.far.material._sod!==true&&STEP.patch){ const m=ULTRA.far.material; m._sod=true; m.onBeforeCompile=STEP.patch; m.customProgramCacheKey=()=>'ground|sod'+STEP.on; m.needsUpdate=true; } steppeSwitch(ULTRA.on); }; }
const _sf=new V();
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); if(!STEP.on) return; if(TURF.mesh) TURF.mesh.visible=false; const U=STEP.U, c=camera.position; camera.getWorldDirection(_sf); const l=Math.hypot(_sf.x,_sf.z)||1, fx=_sf.x/l, fz=_sf.z/l;
    U.uCam.value.set(c.x+fx*13,c.z+fz*13); U.uCamF.value.set(c.x+fx*62,c.z+fz*62); U.uEye.value.copy(c); U.uP.value.set(P.pos.x,P.pos.z,0,P.mounted?1.7:0.75); U.uSunV.value.copy(ULTRA.skyDir).transformDirection(camera.matrixWorldInverse); U.uGlowC.value.copy(sun.color).multiplyScalar(0.55*(1-todSample(TOD.cur).night)*(1-STORM_U.value)); }; }
if(TOP()>0){ ULTRA.on?ultraSwitch(true):0; }

{ const _s=ultraSwitch; ultraSwitch=function(on){ _s(on); steppeDens(); }; }
