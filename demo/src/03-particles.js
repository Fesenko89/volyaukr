/* ================= Particles ================= */
function PSys(max,size,additive,opacity){
  const g=new T3.BufferGeometry(), pos=new Float32Array(max*3), col=new Float32Array(max*3);
  for(let i=0;i<max;i++) pos[i*3+1]=-999;
  g.setAttribute('position',new T3.BufferAttribute(pos,3)); g.setAttribute('color',new T3.BufferAttribute(col,3));
  const m=new T3.PointsMaterial({size,map:dotTex,vertexColors:true,transparent:true,depthWrite:false,opacity:opacity||1,blending:additive?T3.AdditiveBlending:T3.NormalBlending});
  const pts=new T3.Points(g,m); pts.frustumCulled=false; scene.add(pts);
  const P={x:new Float32Array(max),y:new Float32Array(max),z:new Float32Array(max),vx:new Float32Array(max),vy:new Float32Array(max),vz:new Float32Array(max),life:new Float32Array(max),max:new Float32Array(max),r:new Float32Array(max),g:new Float32Array(max),b:new Float32Array(max),grav:new Float32Array(max)};
  let next=0;
  return {
    emit(x,y,z,vx,vy,vz,life,r,gg,b,grav){const i=next; next=(next+1)%max; P.x[i]=x;P.y[i]=y;P.z[i]=z;P.vx[i]=vx;P.vy[i]=vy;P.vz[i]=vz;P.life[i]=life;P.max[i]=life;P.r[i]=r;P.g[i]=gg;P.b[i]=b;P.grav[i]=grav||0;},
    update(dt){
      for(let i=0;i<max;i++){
        if(P.life[i]<=0){ pos[i*3+1]=-999; continue; }
        P.life[i]-=dt; P.vy[i]-=P.grav[i]*dt; P.x[i]+=P.vx[i]*dt; P.y[i]+=P.vy[i]*dt; P.z[i]+=P.vz[i]*dt;
        const f=clamp(P.life[i]/P.max[i],0,1);
        pos[i*3]=P.x[i]; pos[i*3+1]=P.y[i]; pos[i*3+2]=P.z[i];
        if(additive){ col[i*3]=P.r[i]*f; col[i*3+1]=P.g[i]*f; col[i*3+2]=P.b[i]*f; }
        else { col[i*3]=lerp(FOG.r,P.r[i],f); col[i*3+1]=lerp(FOG.g,P.g[i],f); col[i*3+2]=lerp(FOG.b,P.b[i],f); }
      }
      g.attributes.position.needsUpdate=true; g.attributes.color.needsUpdate=true;
    }
  };
}
const sparks=PSys(700,0.35,true);
const smoke=PSys(isTouch?320:520,6.5,false,0.38);

/* fires: distant scorched pastures + camp fire + burning wagons */
const fires=[];
const FIRE_T={value:0};
const flameGeo=new T3.PlaneGeometry(1,1.7).translate(0,0.8,0);
const FIRE_WIND={value:new T3.Vector2(0.4,0.2)};
// flame cards lean with the wind (tips more than the base) and sway; the fragment shader builds tongues from warped noise
const FIRE_VS='varying vec2 vUv; uniform float uT; uniform float uSeed; uniform vec2 uWind; void main(){ vUv=uv; vec4 wp=modelMatrix*vec4(position,1.0); float k=uv.y*uv.y; float sw=sin(uT*2.3+uSeed*5.0)*0.12+sin(uT*5.1+uSeed)*0.05; wp.xz+=(uWind*(0.55+sw)+vec2(sw*0.3,-sw*0.2))*k*1.2; gl_Position=projectionMatrix*viewMatrix*wp; }';
const FIRE_FS=`varying vec2 vUv; uniform float uT; uniform float uSeed;
float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float nz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y); }
float fbm(vec2 p){ float v=0.,a=.5; for(int k=0;k<4;k++){ v+=a*nz(p); p*=2.03; a*=.5; } return v; }
void main(){
  vec2 uv=vUv; float t=uT*1.6+uSeed*13.;
  vec2 q=vec2(fbm(vec2(uv.x*2.4+uSeed,uv.y*1.7-t*1.3)),fbm(vec2(uv.x*2.4+5.2,uv.y*1.7-t*1.3+1.3)));
  float n=fbm(vec2(uv.x*4.+q.x*1.7,uv.y*3.1-t*2.6+q.y*1.3));
  float x=(uv.x-.5)*2.+(q.x-.5)*.75*uv.y;
  float tong=.5+.5*sin(x*6.5+uSeed*4.+n*5.5);
  float w=mix(.92,.05,pow(uv.y,.72));
  float body=1.-smoothstep(w*.35,w,abs(x));
  float hh=uv.y+(n-.5)*.55+(1.-tong)*.3*uv.y;
  float top=1.-smoothstep(.28,.95,hh);
  float base=smoothstep(.0,.06,uv.y);
  float I=clamp(body*top*base*(.42+1.15*n),0.,1.);
  float wisp=smoothstep(.6,.8,fbm(vec2(uv.x*5.+uSeed*2.,uv.y*3.2-t*3.6)))*smoothstep(.42,.72,uv.y)*(1.-smoothstep(.82,1.,uv.y))*(1.-smoothstep(.15,.5,abs(x)));
  I=max(I,wisp*.75);
  vec3 c=mix(vec3(.55,.07,.01),vec3(1.,.4,.05),smoothstep(.1,.5,I));
  c=mix(c,vec3(1.,.86,.52),smoothstep(.55,.9,I)*(1.-uv.y*.7));
  float blue=(1.-smoothstep(.0,.15,uv.y))*(1.-smoothstep(.0,.3,abs(x)));
  c=mix(c,vec3(.3,.42,1.),blue*.55);
  gl_FragColor=vec4(c*I*2.6,I);
}`;
function flameMat(seed){ return new T3.ShaderMaterial({uniforms:{uT:FIRE_T,uSeed:{value:seed},uWind:FIRE_WIND},vertexShader:FIRE_VS,fragmentShader:FIRE_FS,transparent:true,blending:T3.AdditiveBlending,depthWrite:false,side:T3.DoubleSide}); }
const logGeo=new T3.CylinderGeometry(0.09,0.11,1.3,6).rotateZ(Math.PI/2);
const logMat=new T3.MeshStandardMaterial({color:'#2a1a10',roughness:1,emissive:new T3.Color('#4a1a04'),emissiveIntensity:0.6});
const stoneGeo=new T3.DodecahedronGeometry(0.2,0);
const stoneMat=new T3.MeshStandardMaterial({color:'#6f675c',roughness:1,flatShading:true});
let fireLights=0, COAL_TEX=null;
const pitMat=new T3.MeshStandardMaterial({color:'#1e1712',roughness:1}), rimMat=new T3.MeshStandardMaterial({color:'#4a3626',roughness:1,flatShading:true});
const boneGeo=new T3.CylinderGeometry(0.03,0.04,0.38,5), boneMat=new T3.MeshStandardMaterial({color:'#e2d8c0',roughness:0.9}), dungGeo=new T3.CylinderGeometry(0.16,0.18,0.07,7);
const lightPool=[]; for(let i=0;i<4;i++){ const l=new T3.PointLight(0xff7a2a,0,22,2); l.position.set(0,-50,0); scene.add(l); lightPool.push(l); }
const glowMat=new T3.SpriteMaterial({map:radialTex([[0,'rgba(255,190,90,.75)'],[0.4,'rgba(255,120,40,.25)'],[1,'rgba(255,90,20,0)']]),blending:T3.AdditiveBlending,transparent:true,depthWrite:false});
function addFire(x,z,scale,opts){
  opts=opts||{};
  const g=new T3.Group(); let gy0=groundH(x,z); if(!opts.lift){ for(let i=0;i<6;i++){ const a=i/6*TAU; gy0=Math.max(gy0,groundH(x+Math.sin(a)*1.4*Math.max(1,scale*2),z+Math.cos(a)*1.4*Math.max(1,scale*2))); } gy0+=0.05; } g.position.set(x,gy0+(opts.lift||0),z);
  const flames=[];
  const glow=new T3.Sprite(glowMat); glow.scale.setScalar(7*scale); glow.position.y=1.4*scale; g.add(glow);
  // camera-facing flame cards with a noise shader; a few cards at different widths read as a volume
  const fl=new T3.Group(); g.add(fl);
  const n=opts.small?3:5;
  for(let k=0;k<n;k++){ const m=new T3.Mesh(flameGeo,flameMat(Math.random()*10)); const w=(k===0?1.7:rand(0.9,1.4))*scale, hh=(k===0?1.9:rand(1.1,1.7))*scale;
    m.scale.set(w,hh,1); m.position.set(rand(-0.45,0.45)*scale*(k?1:0),0,rand(-0.2,0.2)*scale); m.rotation.y=k===0?0:rand(-0.6,0.6); m.renderOrder=2; fl.add(m); flames.push(m); }
  if(opts.pit){ // a round pit dug in the ground, burning dried dung, reeds and bones
    const ps=scale*2.2; const pit=new T3.Mesh(new T3.CircleGeometry(1.15*ps,14).rotateX(-Math.PI/2),pitMat); pit.position.y=0.03; g.add(pit);
    const rim=new T3.Mesh(new T3.TorusGeometry(1.2*ps,0.16*ps,4,16).rotateX(Math.PI/2),rimMat); rim.position.y=0.02; rim.scale.y=0.6; g.add(rim);
    for(let k=0;k<5;k++){ const b=new T3.Mesh(boneGeo,boneMat); b.scale.setScalar(ps); b.position.set(rand(-0.5,0.5)*ps,0.08,rand(-0.5,0.5)*ps); b.rotation.set(Math.PI/2,0,rand(0,3)); g.add(b); }
    for(let k=0;k<4;k++){ const d=new T3.Mesh(dungGeo,logMat); d.scale.setScalar(ps); const a=k/4*TAU+0.4; d.position.set(Math.sin(a)*0.35*ps,0.07,Math.cos(a)*0.35*ps); d.rotation.set(rand(-0.4,0.4),0,rand(-0.4,0.4)); g.add(d); }
  } else if(opts.small){ // hearth: crossed logs and a stone ring
    for(let k=0;k<4;k++){ const lg=new T3.Mesh(logGeo,logMat); lg.scale.setScalar(scale*2.2); lg.rotation.y=k*Math.PI/4+0.3; lg.position.y=0.08*scale*2.2; lg.castShadow=true; g.add(lg); }
    for(let k=0;k<9;k++){ const a=k/9*TAU, st=new T3.Mesh(stoneGeo,stoneMat); st.scale.setScalar(scale*2.4*rand(0.8,1.2)); st.position.set(Math.sin(a)*1.25*scale*2.2,0.05,Math.cos(a)*1.25*scale*2.2); st.rotation.y=rand(0,TAU); g.add(st); } }
  scene.add(g);
  let light=null;
  if(opts.light && opts.fear && lightPool.length){ light=lightPool.shift(); light.position.set(x,g.position.y+2.5,z); }
  else if(opts.light && fireLights<1){ fireLights++; light=new T3.PointLight(0xff7a2a,2,24*scale,2); light.position.set(0,2.5,0); g.add(light); }
  let ember=null; if(opts.pit||opts.small){ if(!COAL_TEX) COAL_TEX=canvasTex(128,128,(c,w,h)=>{ c.fillStyle='#000'; c.fillRect(0,0,w,h); for(let i=0;i<70;i++){ const x=64+rand(-50,50), y=64+rand(-50,50), r=rand(4,11), d=Math.hypot(x-64,y-64)/64, g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,'rgba(255,'+((200-d*120)|0)+',60,'+(0.95-d*0.6)+')'); g.addColorStop(1,'rgba(120,20,0,0)'); c.fillStyle=g; c.beginPath(); c.arc(x,y,r,0,TAU); c.fill(); } c.strokeStyle='rgba(0,0,0,0.85)'; c.lineWidth=2.5; for(let i=0;i<26;i++){ c.beginPath(); let x=64+rand(-50,50), y=64+rand(-50,50); c.moveTo(x,y); for(let k=0;k<3;k++){ x+=rand(-14,14); y+=rand(-14,14); c.lineTo(x,y); } c.stroke(); } const fade=c.createRadialGradient(64,64,30,64,64,64); fade.addColorStop(0,'rgba(0,0,0,0)'); fade.addColorStop(1,'rgba(0,0,0,1)'); c.fillStyle=fade; c.fillRect(0,0,w,h); });
    ember=new T3.Mesh(new T3.CircleGeometry(0.62*scale*2.2,16).rotateX(-Math.PI/2),new T3.MeshBasicMaterial({map:COAL_TEX,color:'#ffffff',transparent:true,opacity:0.9,blending:T3.AdditiveBlending,depthWrite:false})); ember.position.y=0.06; ember.renderOrder=1; g.add(ember); }
  const f={g,fl,flames,light,ember,x,z,y:g.position.y,scale,acc:0,sacc:0,smoke:opts.smoke!==false,fear:!!opts.fear,born:-99};
  fires.push(f); return f;
}
SCORCH.forEach(s=>addFire(s[0],s[1],1.3,{}));
// lost boy's spot: a few rocks and a bush on the western steppe
{ const st=mat('#8f887b'), rk=ROCK_GEO||new T3.DodecahedronGeometry(1,0); for(let i=0;i<5;i++){ const x=LOSTK.x+rand(-4,4), z=LOSTK.z+rand(-4,4); const r=new T3.Mesh(rk,st); r.scale.set(rand(0.6,1.3),rand(0.4,0.9),rand(0.6,1.2)); r.position.set(x,groundH(x,z),z); r.castShadow=true; scene.add(r); } }
function updateFires(dt,time){
  FIRE_T.value=time; FIRE_WIND.value.set(WIND_DIR.x,WIND_DIR.z).multiplyScalar(0.45+0.6*(STORM_U?STORM_U.value:0)); logMat.emissiveIntensity=0.55+0.25*Math.sin(time*3.1)+0.12*Math.sin(time*11.3);
  for(const f of fires){
    f.fl.rotation.y=Math.atan2(camera.position.x-f.x,camera.position.z-f.z);
    if(f.light) f.light.intensity=Math.min(1,(G.time-f.born)/0.6)*(1.9+0.6*Math.sin(time*13+f.x)+0.4*Math.sin(time*29));
    const cd=Math.hypot(f.x-camera.position.x,f.z-camera.position.z); if(cd>140) continue; const near=cd<60, gust=1+0.6*Math.max(0,Math.sin(time*0.37+f.x*0.1))+0.3*Math.sin(time*1.7);
    if(f.ember){ f.ember.material.opacity=0.7+0.2*Math.sin(time*2.3+f.z)+0.1*Math.sin(time*7.7+f.x); f.ember.rotation.y+=dt*0.02; }
    f.acc+=dt*(near?12:5)*f.scale; while(f.acc>1){f.acc--; const w=rand(0.6,1.6)*gust; sparks.emit(f.x+rand(-1.0,1.0)*f.scale,f.y+rand(0.4,1.8)*f.scale,f.z+rand(-1.0,1.0)*f.scale,WIND_DIR.x*w+rand(-0.5,0.5),rand(1.6,3.6),WIND_DIR.z*w+rand(-0.5,0.5),rand(0.5,1.3),1,rand(0.45,0.7),0.15,-0.25);}
    if(near&&Math.random()<dt*0.9*f.scale){ for(let i=0;i<8;i++) sparks.emit(f.x,f.y+0.4*f.scale,f.z,rand(-1.5,1.5)+WIND_DIR.x*gust,rand(3,6),rand(-1.5,1.5)+WIND_DIR.z*gust,rand(0.4,0.9),1,0.75,0.3,-0.3); }
    if(f.smoke){ f.sacc+=dt*(near?2.6:1.2)*f.scale; while(f.sacc>1){f.sacc--; const w=rand(1.2,2.4)*gust; smoke.emit(f.x+rand(-0.6,0.6),f.y+2.2*f.scale,f.z+rand(-0.6,0.6),WIND_DIR.x*w+rand(-0.3,0.3),rand(1.4,2.4),WIND_DIR.z*w+rand(-0.3,0.3),rand(5,8.5),0.19,0.15,0.13,0);} }
  }
}

