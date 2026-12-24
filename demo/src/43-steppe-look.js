/* ================= The look of the steppe: short grass underfoot and a real sky ================= */
// ---------- short grass: one draw call that follows the camera; height, colour and density come from textures baked from the ground ----------
/* the place of a point of either land in a texture baked from the ground */
const LAND_UV=(nx,nz)=>p=>`((clamp(${p}.x>4000.0?${p}-vec2(${LND.x.toFixed(1)},0.0):${p},vec2(-240.0),vec2(240.0,560.0))+240.0)/2.0+0.5+vec2(0.0,${p}.x>4000.0?${nz/2}.0:0.0))/vec2(${nx}.0,${nz}.0)`;
const ROAD_U={value:new T3.Vector4(0,0,0,0)};   /* a strip where no blade grows: x of the axis, -, last z, on */
const TURF={mesh:null,N:0};
if(GROUND_MESH&&!isTouch) try{ (function(){
  const pr=GROUND_MESH.geometry.parameters, nx=pr.widthSegments+1, nz=pr.heightSegments+1, pos=GROUND_MESH.geometry.attributes.position, col=GROUND_MESH.geometry.attributes.color, H=new Uint16Array(nx*nz*4), hf=T3.DataUtils.toHalfFloat;
  const noise=(x,z)=>0.5+0.28*Math.sin(x*0.21+Math.cos(z*0.17)*2.3)+0.22*Math.sin(z*0.37-x*0.29+Math.sin(x*0.11)*2);
  for(let i=0;i<nx*nz;i++){ const x=pos.getX(i), z=pos.getZ(i), dc=Math.hypot(x-CAMP.x,z-CAMP.z), vd=riverVd(x,z); let k=1;
    if(dc<72) k=(dc<12?0.2:0.85)*smooth(0.3,0.75,noise(x,z)); if(Math.hypot(x-PCAMP.x,z-PCAMP.z)<22) k=0.25*noise(x,z); if(trailDist(x,z)<2.2) k=0; if(vd<9) k=0; else if(vd<12) k*=(vd-9)/3; if(scorchAt(x,z)>0.25) k=0; if(inArena(x,z)) k=0; else if(inLand(x)) k*=1-seloBare(x,z); if(Math.hypot(x-SHRINE.x,z-SHRINE.z)<5) k=0;
    // height in red, density in green, how green the turf is in blue
    H[i*4]=hf(pos.getY(i)); H[i*4+1]=hf(k); H[i*4+2]=hf(clamp((col.getY(i)-col.getX(i))*6+0.5,0,1)); // bare earth in alpha: trails, the camp, the river banks
    { const td=trailDist(x,z), n=noise(x*0.8,z*0.8); let b=1-smooth(1.1,3.1,td); b=Math.max(b,(1-smooth(20,66,dc))*(0.20+0.46*n),(1-smooth(8,14,dc))*0.75,(1-smooth(12,24,Math.hypot(x-PCAMP.x,z-PCAMP.z)))*(0.4+0.4*n),1-smooth(5,10.5,vd)); if(inLand(x)) b=Math.max(b,seloBare(x,z)*0.85); if(inArena(x,z)) b=Math.max(b,0.8); H[i*4+3]=hf(b); } }
  const tx=new T3.DataTexture(H,nx,nz,T3.RGBAFormat,T3.HalfFloatType); tx.magFilter=tx.minFilter=T3.LinearFilter; tx.needsUpdate=true;
  const MAXN=15000, L=46, g=new T3.InstancedBufferGeometry(), P0=[], I=[]; let v=0;   // a tuft: four bent blades of three triangles
  for(let b=0;b<4;b++){ const a=b*1.7+0.3, r=0.05+0.03*b, cx=Math.sin(a)*r, cz=Math.cos(a)*r, dx=Math.cos(a*2.1), dz=Math.sin(a*2.1), h=0.75+0.25*((b*7)%4)/3, w=0.013; for(const [s,y] of [[-1,0],[1,0],[-0.75,0.55],[0.75,0.55],[0,1]]) P0.push(cx+dx*w*s+Math.sin(a)*0.07*y*y,y*h,cz+dz*w*s+Math.cos(a)*0.07*y*y); I.push(v,v+1,v+2,v+1,v+3,v+2,v+2,v+3,v+4); v+=5; }
  g.setAttribute('position',new T3.Float32BufferAttribute(P0,3)); g.setAttribute('normal',new T3.Float32BufferAttribute(P0.map((q,i)=>i%3===1?1:0),3)); g.setIndex(I);
  const off=new Float32Array(MAXN*4); for(let i=0;i<MAXN*4;i++) off[i]=Math.random(); g.setAttribute('aOff',new T3.InstancedBufferAttribute(off,4)); g.instanceCount=MAXN; g.boundingSphere=new T3.Sphere(new V(),1e4);
  const U={uTurf:{value:tx},uCam:{value:new T3.Vector2()},uWindT:WIND_T,uStorm:STORM_U,uRoad:ROAD_U}, m=new T3.MeshLambertMaterial({color:'#ffffff',side:T3.DoubleSide});
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,U); cloudify(sh,false);
    sh.vertexShader='attribute vec4 aOff; uniform vec4 uRoad; uniform sampler2D uBurn; uniform sampler2D uTurf; uniform vec2 uCam; uniform float uWindT; uniform float uStorm; varying vec3 vTurf;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      vec2 wp=uCam+mod(aOff.xy*${L.toFixed(1)}-uCam,${L.toFixed(1)})-${(L/2).toFixed(1)}; float ds=length(wp-uCam);
      vec2 tuv=${LAND_UV(nx,nz)('wp')}; vec4 gd=texture2D(uTurf,tuv); gd.g*=1.0-smoothstep(0.2,0.8,texture2D(uBurn,${BURN_UV('wp')}).r); gd.g*=1.0-uRoad.w*(1.0-smoothstep(2.95,3.7,abs(wp.x-uRoad.x)))*step(wp.y,uRoad.z);
      float on=smoothstep(aOff.z*0.9,aOff.z*0.9+0.12,gd.g)*(1.0-smoothstep(${(L*0.33).toFixed(1)},${(L*0.49).toFixed(1)},ds));
      float hg=(0.13+0.17*aOff.w)*on, an=aOff.w*43.0, ca=cos(an), sa=sin(an), wd=1.0+ds*0.075;
      vec3 q=vec3(position.x*ca-position.z*sa,position.y,position.x*sa+position.z*ca); q.xz*=wd*on;
      float sway=(0.35+uStorm)*sin(uWindT*2.1+wp.x*0.35+wp.y*0.22)+0.5*sin(uWindT*0.7+wp.x*0.05); q.xz+=vec2(0.86,0.5)*sway*0.11*position.y*position.y*on;
      vec3 transformed=vec3(wp.x+q.x,gd.r-0.015+q.y*hg,wp.y+q.z);
      float gr=clamp(gd.b*0.7+aOff.z*0.3,0.0,1.0); vTurf=mix(vec3(0.27,0.215,0.105),vec3(0.145,0.160,0.062),gr)*(0.42+0.5*position.y)+vec3(0.030,0.021,0.004)*position.y*position.y;`)
      .replace(' vCloudP=','\n vCloudP=');
    if(!/vCloudP=\(modelMatrix/.test(sh.vertexShader)) sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>','vCloudP=transformed.xz;\n#include <project_vertex>');
    sh.fragmentShader='varying vec3 vTurf;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=vTurf;').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize((viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz);'); };
  const im=new T3.Mesh(g,m); im.frustumCulled=false; im.receiveShadow=true; im.castShadow=false; im.renderOrder=0; scene.add(im); TURF.mesh=im; TURF.U=U; TURF.tx=tx; TURF.g=g; TURF.max=MAXN;
})(); }catch(err){ console.warn('turf',err); }
const _td=new V();
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); crowdLod(); headsLive(real); wagonLod(); if(TURF.mesh){ const lv=DIET.weak?4:QUAL.level, n=Math.round(TURF.max*[1,0.75,0.5,0.28,0][lv]); TURF.g.instanceCount=n; TURF.mesh.visible=n>0; camera.getWorldDirection(_td); TURF.U.uCam.value.set(camera.position.x+_td.x*14,camera.position.z+_td.z*14); } }; }

// ---------- the sky: colours of the hour, a glow round the sun and drifting clouds lit from below, all in one shader ----------
const SKYFX={U:null};
try{ (function(){ const N=256, F=new Float32Array(N*N); for(let o=0,f=4,a=1;o<6;o++,f*=2,a*=0.55){ const g=Array.from({length:f*f},Math.random), s=t=>t*t*(3-2*t); for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const u=x/N*f, v=y/N*f, i=u|0, j=v|0, p=s(u-i), q=s(v-j), G1=(m,n)=>g[(n%f)*f+m%f]; F[y*N+x]+=a*((G1(i,j)*(1-p)+G1(i+1,j)*p)*(1-q)+(G1(i,j+1)*(1-p)+G1(i+1,j+1)*p)*q); } }
  let mn=1e9,mx=-1e9; for(const v of F){ mn=Math.min(mn,v); mx=Math.max(mx,v); } const D8=new Uint8Array(N*N*4); for(let i=0;i<N*N;i++){ D8[i*4]=D8[i*4+1]=D8[i*4+2]=255*(F[i]-mn)/(mx-mn); D8[i*4+3]=255; }
  const t=new T3.DataTexture(D8,N,N,T3.RGBAFormat); t.wrapS=t.wrapT=T3.RepeatWrapping; t.magFilter=T3.LinearFilter; t.minFilter=T3.LinearMipmapLinearFilter; t.generateMipmaps=true; t.needsUpdate=true;
  const U=SKYFX.U={uN:{value:t},uTop:{value:new T3.Color()},uMid:{value:new T3.Color()},uHor:{value:new T3.Color()},uSunC:{value:new T3.Color()},uSun:{value:SUN_DIR},uT:{value:0},uNight:{value:0},uStorm:STORM_U};
  sky.material=new T3.ShaderMaterial({uniforms:U,side:T3.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:`uniform sampler2D uN; uniform vec3 uTop,uMid,uHor,uSunC,uSun; uniform float uT,uNight,uStorm; varying vec3 vD;
      void main(){ vec3 d=normalize(vD); float y=max(d.y,0.0); vec3 c=mix(uHor,uMid,smoothstep(0.0,0.2,y)); c=mix(c,uTop,smoothstep(0.1,0.75,y));
        float s=max(dot(d,normalize(uSun)),0.0), day=1.0-uNight; c+=uSunC*(pow(s,6.0)*0.16+pow(s,40.0)*0.35)*day*(1.0-uStorm*0.8);
        if(d.y>0.015){ vec2 p=d.xz/(d.y+0.16); float a=texture2D(uN,p*0.055+vec2(uT*0.0011,uT*0.0006)).r, b=texture2D(uN,p*0.19+vec2(uT*0.0021,-uT*0.0004)).r, e=texture2D(uN,p*0.055+normalize(uSun.xz+1e-4)*0.012+vec2(uT*0.0011,uT*0.0006)).r;
          float n=a*0.72+b*0.28, k=smoothstep(0.50-uStorm*0.25,0.74-uStorm*0.15,n)*smoothstep(0.015,0.16,d.y); vec3 lit=mix(uMid*0.72+uTop*0.12,uSunC*0.62+uHor*0.5,clamp(0.55+(a-e)*5.0,0.0,1.0)); lit=mix(lit,uHor*0.55,uStorm*0.7)*mix(1.0,0.45,uNight); c=mix(c,lit,k*mix(0.82,0.5,uNight)); }
        gl_FragColor=vec4(c,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}); sky.renderOrder=-10; for(const cl of CLOUDS) cl.visible=false; })();
  { const _p=FEAT.post; FEAT.post=function(real){ _p(real); const U=SKYFX.U, S=todSample(TOD.cur); U.uT.value+=real; U.uHor.value.copy(FOG); U.uMid.value.copy(S.mid); U.uTop.value.copy(S.top); U.uSunC.value.copy(S.sun); U.uNight.value=S.night; if(STORM_U.value>0.01){ U.uMid.value.lerp(FOG,STORM_U.value*0.8); U.uTop.value.lerp(FOG,STORM_U.value*0.6); } }; }
}catch(err){ console.warn('sky',err); }
