/* ---------- 1. Flowers and herbs of the spring steppe ---------- */
(function flowers(){
  /* the flowers of early summer, each a small bunch of real stems, leaves and petals: poppy, yarrow, sage, camomile. Heights as in the field */
  function bunch(kind,seed){ const HP_=Math.PI/2, r=mulberry(seed), P0=[], C0=[], N0=[], col=new T3.Color(), a=new V(), b=new V(), n=new V();
    const tri=(p,q,o,c,k)=>{ a.subVectors(q,p); b.subVectors(o,p); n.crossVectors(a,b).normalize(); if(n.y<0) n.negate(); n.y+=0.9; n.normalize(); col.set(c).multiplyScalar(k||1); for(const v of [p,q,o]){ P0.push(v.x,v.y,v.z); N0.push(n.x,n.y,n.z); C0.push(col.r,col.g,col.b); } }, quad=(p,q,o,t,c,k,k2)=>{ tri(p,q,o,c,k); tri(p,o,t,c,k2||k); };
    const at=(o,x,y,z)=>new V(o.x+x,o.y+y,o.z+z);
    const stem=(x,z,h,w,c)=>{ const lx=(r()-0.5)*h*0.35, lz=(r()-0.5)*h*0.35, q=t=>new V(x+lx*t*t,h*t,z+lz*t*t), L=[q(0),q(0.5),q(1)]; for(let i=0;i<2;i++) for(let k=0;k<3;k++){ const s0=k/3*TAU, s1=(k+1)/3*TAU, w0=w*(1-i*0.25), w1=w*(0.75-i*0.2); quad(at(L[i],Math.cos(s0)*w0,0,Math.sin(s0)*w0),at(L[i],Math.cos(s1)*w0,0,Math.sin(s1)*w0),at(L[i+1],Math.cos(s1)*w1,0,Math.sin(s1)*w1),at(L[i+1],Math.cos(s0)*w1,0,Math.sin(s0)*w1),c,0.7+0.3*i,0.8+0.2*i); } return {q,top:L[2]}; };
    const leaf=(o,ang,L,w,c)=>{ const dx=Math.cos(ang), dz=Math.sin(ang), m=at(o,dx*L*0.55,L*0.28,dz*L*0.55), e=at(o,dx*L,L*0.12,dz*L), sx=-dz*w, sz=dx*w; tri(o,at(m,sx,0,sz),at(m,-sx,0,-sz),c,0.85); tri(at(m,sx,0,sz),e,at(m,-sx,0,-sz),c,1.05); };
    const num=kind==='daisy'?6:kind==='poppy'?4:4;
    for(let f=0;f<num;f++){ const an=f*2.4+r(), d=(0.05+0.16*r())*(f?1:0.3), x=Math.cos(an)*d, z=Math.sin(an)*d;
      if(kind==='poppy'){ const h=0.40+0.22*r(), S=stem(x,z,h,0.0042,'#66793f'), o=S.top, R=0.036+0.012*r(), red=['#c5210f','#b81a10','#d2300f'][f%3]; for(let k=0;k<3;k++) leaf(S.q(0.08+k*0.16),r()*TAU,0.10+0.05*r(),0.012,'#5f7440');
        for(let k=0;k<4;k++){ const w=k/4*TAU+0.3, rr=k%2?R*0.92:R, up=k%2?0.013:0.007, p=(u,v)=>{ const g=w+(u-0.5)*1.75, l=rr*v*(1-0.10*Math.abs(u-0.5)); return at(o,Math.cos(g)*l,up+0.030*v*v+0.004*Math.sin(u*9+k)*v,Math.sin(g)*l); }; for(let u=0;u<3;u++){ tri(o,p(u/3,0.55),p((u+1)/3,0.55),red,0.42); quad(p(u/3,0.55),p((u+1)/3,0.55),p((u+1)/3,1),p(u/3,1),red,0.95,1.1); } }
        for(let k=0;k<5;k++) tri(at(o,Math.cos(k*1.257)*0.008,0.010,Math.sin(k*1.257)*0.008),at(o,Math.cos((k+1)*1.257)*0.008,0.010,Math.sin((k+1)*1.257)*0.008),at(o,0,0.022,0),'#1d1a16',1); }
      else if(kind==='yarrow'){ const h=0.36+0.20*r(), S=stem(x,z,h,0.0045,'#74814f'), o=S.top; for(let k=0;k<4;k++) leaf(S.q(0.08+k*0.2),r()*TAU,0.09,0.008,'#6f7f4c'); for(let k=0;k<9;k++){ const g=k*2.4, q=0.011*Math.sqrt(k)*1.35, c=at(o,Math.cos(g)*q,0.012-q*q*6,Math.sin(g)*q), y=['#d9b63a','#e2c552','#c9a22c'][k%3]; for(let u=0;u<4;u++) tri(at(c,Math.cos(u*HP_)*0.0088,0,Math.sin(u*HP_)*0.0088),at(c,Math.cos((u+1)*HP_)*0.0088,0,Math.sin((u+1)*HP_)*0.0088),at(c,0,0.006,0),y,0.85+0.1*u); if(k<4) tri(at(o,0,-0.035,0),at(c,0.002,0,0),at(c,-0.002,0,0.002),'#74814f',0.9); } }
      else if(kind==='sage'){ const h=0.42+0.20*r(), S=stem(x,z,h,0.0042,'#6d6a52'); for(let k=0;k<4;k++) leaf(S.q(0.04+k*0.08),r()*TAU,0.11,0.020,'#6d8050'); for(let k=0;k<13;k++){ const t=0.46+k*0.042, o=S.q(t), g=k*2.4, L=0.021*(1.25-t*0.6); for(const s of [0,Math.PI]){ const cx=Math.cos(g+s), cz=Math.sin(g+s); tri(at(o,-cz*0.007,0,cx*0.007),at(o,cz*0.007,0,-cx*0.007),at(o,cx*L,0.010,cz*L),k%3?'#5b3f9c':'#7657b4',0.8+0.03*k); } } }
      else { const h=0.24+0.18*r(), S=stem(x,z,h,0.0032,'#6c8044'), o=S.top, tx=(r()-0.5)*0.5, tz=(r()-0.5)*0.5, R=0.021+0.004*r(), pt=(g,l,y)=>{ const cx=Math.cos(g)*l, cz=Math.sin(g)*l; return at(o,cx,y+cx*tx+cz*tz,cz); }; for(let k=0;k<3;k++) leaf(S.q(0.1+k*0.22),r()*TAU,0.06,0.006,'#66803f'); for(let k=0;k<11;k++){ const g=k/11*TAU; tri(pt(g,0.004,0.002),pt(g-0.21,R,0.001),pt(g+0.21,R,0.001),'#efebdf',0.9+0.1*(k%2)); } for(let k=0;k<6;k++) tri(pt(k*1.047,0.0085,0.003),pt((k+1)*1.047,0.0085,0.003),pt(0,0,0.010),'#dba81c',0.9+0.05*(k%3)); } }
    const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(P0,3)); g.setAttribute('normal',new T3.Float32BufferAttribute(N0,3)); g.setAttribute('color',new T3.Float32BufferAttribute(C0,3)); return g; }
  const KINDS=['poppy','yarrow','sage','daisy'];
  const CELL=16, GR=5, SL=(GR*2+1)*(GR*2+1), PER=isTouch?22:40;
  const meshes=KINDS.map((k,i)=>{ const m=new T3.MeshStandardMaterial({vertexColors:true,side:T3.DoubleSide,roughness:0.85}); windify(m,0.6); { const w=m.onBeforeCompile; m.onBeforeCompile=sh=>{ w(sh); sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>',T3.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0')); }; m.customProgramCacheKey=()=>'flower'; }   /* a petal is lit alike from both sides */
    const im=new T3.InstancedMesh(bunch(k,31+i*7),m,1600); im.count=0;  im.frustumCulled=false; im.receiveShadow=true; scene.add(im); return im; });
  const cells=new Array(SL).fill(null), d=new T3.Object3D();   /* only what grows is drawn: every cell keeps its own list */
  const patch=(x,z)=>{ const n=Math.sin(x*0.043+Math.cos(z*0.031)*2.1)*Math.cos(z*0.037-x*0.011)+0.35*Math.sin(x*0.13+z*0.11); return n; };
  const kindAt=(x,z)=>{ const k=Math.sin(x*0.011+0.7)+Math.cos(z*0.013-0.4); return k>0.9?0:k>0.1?3:k>-0.7?1:2; };
  const slotCell=new Array(SL).fill(null), cellSlot=new Map(); let last=null;
  function fill(slot,cx,cz){ const r=_fr((cx*92821)^(cz*68917)^7); const own=cells[slot]=[[],[],[],[]];
    const cen=[0,1,2,3].map(()=>[(cx+r())*CELL,(cz+r())*CELL]);
    for(let k=0;k<PER;k++){ const c0=cen[k%4], an=r()*TAU, rr=Math.sqrt(r())*(k%8===7?7:2.6), x=c0[0]+Math.cos(an)*rr, z=c0[1]+Math.sin(an)*rr, ra=r(), rb=r();
      const pv=patch(c0[0],c0[1]), shrine=Math.hypot(x-SHRINE.x,z-SHRINE.z)<26, ok=grassFree(x,z)||(Math.hypot(x-CAMP.x,z-CAMP.z)>40&&Math.hypot(x-CAMP.x,z-CAMP.z)<62);
      const kind=shrine?0:kindAt(c0[0],c0[1]);
      if(!ok||(pv<0.45&&!shrine)||Math.abs(z-riverZ(x))<12) continue;
      d.position.set(x,groundH(x,z)-0.03,z); d.rotation.set(0,ra*TAU,0); const s=1.0+rb*0.45; d.scale.set(s,s*(0.9+ra*0.25),s); d.updateMatrix(); own[kind].push(d.matrix.clone()); } }
  FEAT.flowers=function(px,pz){ const cx=Math.floor(px/CELL), cz=Math.floor(pz/CELL), key=cx+','+cz; if(key===last) return; last=key;
    const need=new Set(); for(let a=-GR;a<=GR;a++) for(let b=-GR;b<=GR;b++) need.add((cx+a)+','+(cz+b));
    const free=[]; for(let i=0;i<SL;i++){ const c=slotCell[i]; if(c===null||!need.has(c)){ if(c!==null) cellSlot.delete(c); slotCell[i]=null; free.push(i); } }
    let ch=false; for(const c of need){ if(cellSlot.has(c)) continue; const i=free.pop(); const q=c.split(','); fill(i,+q[0],+q[1]); slotCell[i]=c; cellSlot.set(c,i); ch=true; }
    if(ch) meshes.forEach((m,q)=>{ let n=0; for(const c of cells) if(c) for(const M of c[q]) if(n<1600) m.setMatrixAt(n++,M); m.count=n; m.instanceMatrix.needsUpdate=true; }); };
  FEAT.flowersOn=v=>{ for(const m of meshes) m.visible=v; };
  FEAT.flowers(CAMP.x,CAMP.z);
})();

/* ---------- 2. Live weather: storm with rain and lightning, dust devils, mist in the gullies ---------- */
const WX={storm:0,target:0,flash:0,boltT:0,nextBolt:6,stormDone:false,stormT:0,devils:[],rainG:null};
(function weather(){
  // storm cloud cap: a dark dome under the sky
  const cap=new T3.Mesh(new T3.SphereGeometry(360,24,12,0,TAU,0,Math.PI*0.5),new T3.MeshBasicMaterial({color:'#4a4e58',transparent:true,opacity:0,side:T3.BackSide,fog:false,depthWrite:false}));
  cap.renderOrder=-8; scene.add(cap); WX.cap=cap;
  // rain: streaks recycled around the camera in a vertex shader
  const N=isTouch?1400:2800, pos=new Float32Array(N*2*3), ph=new Float32Array(N*2);
  for(let i=0;i<N;i++){ const x=rand(-40,40), z=rand(-40,40), p=rand(0,30); for(let j=0;j<2;j++){ pos[(i*2+j)*3]=x; pos[(i*2+j)*3+1]=j; pos[(i*2+j)*3+2]=z; ph[i*2+j]=p; } }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.BufferAttribute(pos,3)); g.setAttribute('ph',new T3.BufferAttribute(ph,1));
  const m=new T3.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:0},uCam:{value:new V()},uA:{value:0},uWind:{value:new V(2,0,1)}},
    vertexShader:`attribute float ph; uniform float uT; uniform vec3 uCam; uniform vec3 uWind; varying float vA;
      void main(){ vec3 p=position; float y=mod(ph-uT*26.0,30.0); vec3 w=vec3(mod(p.x-uCam.x+40.0,80.0)-40.0+uCam.x, uCam.y-8.0+y, mod(p.z-uCam.z+40.0,80.0)-40.0+uCam.z);
        w+=uWind*(p.y*0.04); w.y+=p.y*0.9; vA=1.0-p.y*0.6; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0); }`,
    fragmentShader:`uniform float uA; varying float vA; void main(){ gl_FragColor=vec4(0.78,0.82,0.88,uA*vA); }`});
  const rain=new T3.LineSegments(g,m); rain.frustumCulled=false; rain.renderOrder=3; scene.add(rain); WX.rain=rain;
  // lightning bolt
  const bm=new T3.MeshBasicMaterial({color:new T3.Color(3,3,3.4),transparent:true,opacity:0,fog:false,depthWrite:false});
  WX.bolt=new T3.Mesh(new T3.BufferGeometry(),bm); WX.bolt.frustumCulled=false; scene.add(WX.bolt);
  // mist in the gullies
  const tex=radialTex([[0,'rgba(255,255,255,.55)'],[0.5,'rgba(255,255,255,.2)'],[1,'rgba(255,255,255,0)']]); WX.gully=[];
  for(let i=0;i<22;i++){ const t=i/21, x=lerp(RAV_A.x,RAV_B.x,t)+rand(-4,4), z=lerp(RAV_A.z,RAV_B.z,t)+rand(-4,4); const sp=new T3.Sprite(new T3.SpriteMaterial({map:tex,transparent:true,depthWrite:false,opacity:0})); const s=rand(12,20); sp.scale.set(s,s*0.32,1); sp.position.set(x,groundH(x,z)+rand(0.6,1.6),z); sp.userData={x,ph:rand(0,6)}; scene.add(sp); WX.gully.push(sp); }
  // dust devils
  for(let i=0;i<2;i++) WX.devils.push({x:0,z:0,a:rand(0,TAU),life:0,t:0});
})();
function makeBolt(x,z){ const pts=[]; let px=x, py=150, pz=z; const pos=[]; while(py>groundH(x,z)){ const nx=px+rand(-7,7), ny=py-rand(8,16), nz=pz+rand(-7,7);
    const tx=camera.position.x-x, tz=camera.position.z-z, tl=Math.hypot(tx,tz)||1, wx=tz/tl*1.3, wz=-tx/tl*1.3;
    pos.push(px-wx,py,pz-wz, px+wx,py,pz+wz, nx+wx,ny,nz+wz, px-wx,py,pz-wz, nx+wx,ny,nz+wz, nx-wx,ny,nz-wz); px=nx; py=ny; pz=nz; }
  WX.bolt.geometry.dispose(); const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(pos,3)); WX.bolt.geometry=g; }
function thunder(delay,big){ }
let rainSnd=null;
function rainSound(level){ }
function stormWanted(real){ if(G.night||G.state!=='play') return 0;
  if(G.phase==='scout'&&J.ford&&!WX.stormDone){ WX.stormT+=real; if(WX.stormT>95) WX.stormDone=true; return 1; }
  return 0; }
FEAT.weather=function(real){
  WX.target=stormWanted(real); WX.storm+=clamp(WX.target-WX.storm,-real/14,real/12); const s=WX.storm; STORM_U.value=s;
  const cam=camera.position;
  WX.cap.position.set(cam.x,0,cam.z); WX.cap.material.opacity=s*0.82; WX.cap.visible=s>0.01;
  if(s>0.01){ FOG.lerp(_c1.set('#6e7078'),s*0.75); scene.fog.color.copy(FOG); scene.background.copy(FOG); scene.fog.far=lerp(scene.fog.far,140,s*0.8); scene.fog.near=lerp(scene.fog.near,25,s*0.8);
    sun.intensity*=1-0.78*s; sunSprite.material.opacity*=1-s; hemi.intensity*=1-0.25*s; hemi.color.lerp(_c1.set('#9aa0ae'),s*0.6);
    if(FIN){ FIN.uniforms.uSat.value*=1-0.3*s; FIN.uniforms.uExp.value*=1-0.06*s; }
    for(const cl of CLOUDS){ cl.material.color.lerp(_c1.set('#3e424c'),s*0.9); cl.material.opacity=Math.max(cl.material.opacity,0.85*s); } }
  WX.rain.visible=s>0.15; WX.rain.material.uniforms.uA.value=clamp((s-0.15)/0.5,0,1)*0.42; WX.rain.material.uniforms.uT.value=G.clock; WX.rain.material.uniforms.uCam.value.copy(cam); WX.rain.material.uniforms.uWind.value.set(WIND_DIR.x*3,0,WIND_DIR.z*3);
  rainSound(clamp((s-0.2)/0.5,0,1)); if(wind&&wind.g) wind.g.gain.value*=1+s*1.6;
  // lightning
  if(s>0.6){ WX.nextBolt-=real; if(WX.nextBolt<=0){ WX.nextBolt=rand(4,10); const a=CAM.yaw+Math.PI+rand(-0.9,0.9), dd=rand(90,200); const bx=cam.x+Math.sin(a)*dd, bz=cam.z+Math.cos(a)*dd;
      WX.bolt.position.set(0,0,0); makeBolt(bx,bz); WX.flash=1; thunder(dd/340*2.2+0.25,dd<130); if(P.mounted&&dd<150){ addFear(10); if(Math.random()<0.4) sfx.neigh(); } } }
  if(WX.flash>0){ WX.flash=Math.max(0,WX.flash-real*4.5); const f=WX.flash*(0.6+0.4*Math.sin(G.clock*60)); hemi.intensity+=f*3.2*LUX; if(FIN) FIN.uniforms.uExp.value+=f*0.5; WX.bolt.material.opacity=WX.flash>0.55?1:0; WX.cap.material.color.set('#4a4e58').lerp(_c1.set('#b8c0d8'),f*0.7); }
  else WX.bolt.material.opacity=0;
  // gully mist: mornings, dusk and night
  const S=todSample(TOD.cur), ml=clamp((S.mist||0)*0.6+S.night*0.5+(TOD.cur>0.7?0.35:0),0,0.6);
  for(const sp of WX.gully){ const vis=ml>0.02&&Math.hypot(sp.position.x-cam.x,sp.position.z-cam.z)<170; sp.visible=vis; if(vis){ sp.material.opacity=ml*(0.55+0.45*Math.sin(G.clock*0.25+sp.userData.ph)); sp.material.color.copy(S.hor).lerp(_c1.set('#ffffff'),0.4); sp.position.x=sp.userData.x+Math.sin(G.clock*0.04+sp.userData.ph)*4; } }
  // dust devils around noon on the open steppe
  const noon=TOD.cur>0.25&&TOD.cur<0.62&&s<0.1&&G.state==='play'&&!G.night;
  for(const dv of WX.devils){ if(dv.life<=0){ if(noon&&Math.random()<real*0.05){ const a=rand(0,TAU), r=rand(45,110); dv.x=cam.x+Math.sin(a)*r; dv.z=cam.z+Math.cos(a)*r; if(Math.hypot(dv.x-CAMP.x,dv.z-CAMP.z)<70||Math.abs(dv.z-riverZ(dv.x))<14){ continue; } dv.life=rand(12,22); dv.t=0; dv.a=rand(0,TAU); } continue; }
    dv.life-=real; dv.t+=real; dv.a+=real*0.15; dv.x+=Math.sin(dv.a)*real*3+WIND_DIR.x*real*2; dv.z+=Math.cos(dv.a)*real*3+WIND_DIR.z*real*2;
    const k=Math.min(1,dv.t/2,dv.life/3); if(Math.random()<real*30*k){ const h=rand(0,7), r=0.4+h*0.32, an=rand(0,TAU), y=groundH(dv.x,dv.z); smoke.emit(dv.x+Math.sin(an)*r,y+h,dv.z+Math.cos(an)*r,Math.cos(an)*6,rand(1.5,3),-Math.sin(an)*6,rand(0.8,1.4),0.82,0.7,0.52,-0.3); } }
};

/* ---------- 3. Combat effects: arrow trails, swing arcs, falling riders, tall smoke over burning wagons ---------- */
const bigSmoke=PSys(isTouch?160:260,16,false,0.5);
const SMOKECOL=[];
FEAT.smokeColumn=function(x,z){ SMOKECOL.push({x,z,t:0}); };
const trailP=PSys(isTouch?400:900,0.18,true);
FEAT.arrowTrail=function(p){ const gp=p.g.position; if(p.owner==='enemy') trailP.emit(gp.x,gp.y,gp.z,0,0,0,0.22,0.55,0.5,0.45,0); else if(p.owner==='player'&&!p.mini) trailP.emit(gp.x,gp.y,gp.z,0,0,0,0.3,1,0.85,0.5,0); };
FEAT.arrowGround=function(gp){ for(let i=0;i<5;i++) smoke.emit(gp.x,gp.y,gp.z,rand(-0.8,0.8),rand(0.4,1.2),rand(-0.8,0.8),rand(0.5,0.9),0.78,0.66,0.5,0); };
const ARC_GEO=new T3.RingGeometry(0.55,1.75,18,1,0,2.3).rotateX(-Math.PI/2);
const arcs=[];
FEAT.swingArc=function(heavy){ const m=new T3.Mesh(ARC_GEO,new T3.MeshBasicMaterial({color:heavy?'#ffb050':'#fff2d8',transparent:true,opacity:heavy?0.75:0.5,side:T3.DoubleSide,blending:T3.AdditiveBlending,depthWrite:false,fog:false}));
  m.position.set(P.pos.x,P.pos.y+(P.mounted?2.3:1.25),P.pos.z); m.rotation.order='YXZ'; m.rotation.y=P.heading-2.72; m.rotation.x=(P.strikeSide||-1)*0.22; if(heavy) m.scale.setScalar(1.35); scene.add(m); arcs.push({m,t:0}); };
FEAT.deadRider=function(e,dt){
  if(!e.fall){ e.fall={vy:3.2,vx:rand(-2,2)+Math.sin(e.facing)*e.speed*0.35,vz:rand(-2,2)+Math.cos(e.facing)*e.speed*0.35,lie:false,run:Math.random()<0.65,hs:Math.max(7,e.speed||8)};
    const r=e.h.root; r.updateMatrixWorld(true); const wp=new V(); r.getWorldPosition(wp); scene.attach(r); r.position.copy(wp); r.rotation.order='YXZ'; r.rotation.set(0,e.facing,0); r.scale.setScalar(r.scale.x||1);
    e.h.riding=false; e.h.legL.rotation.z=0; e.h.legR.rotation.z=0;
    if(e.ring) e.ring.visible=false; shout(110,'a',0.35,0.09); }
  const F=e.fall, r=e.h.root, gy=groundH(r.position.x,r.position.z);
  if(!F.lie){ F.vy-=14*dt; r.position.x+=F.vx*dt; r.position.y+=F.vy*dt; r.position.z+=F.vz*dt; r.rotation.x=Math.max(-1.45,r.rotation.x-dt*3.2);
    if(r.position.y<=gy){ r.position.y=gy; F.lie=true; smoke.emit(r.position.x,gy+0.3,r.position.z,0,1,0,1.2,0.75,0.62,0.45,0); for(let i=0;i<6;i++) smoke.emit(r.position.x+rand(-0.6,0.6),gy+0.2,r.position.z+rand(-0.6,0.6),rand(-1,1),rand(0.5,1.5),rand(-1,1),rand(0.6,1.1),0.78,0.66,0.5,0); noise(0.18,200,90,1,0.2); } }
  else { r.rotation.x=-1.45; if(e.deadT>5) r.position.y=gy-(e.deadT-5)*0.5; }
  const p=basePose(); p.aLx=-2.2; p.aRx=-2.6; p.lL=-0.3; p.lR=0.2; applyPose(e.h,p,dt); setFlash(e.h,e.flash,false);
  // the horse: bolts away riderless, or goes down
  if(F.run){ F.hs=Math.max(0,F.hs-dt*0.6); e.pos.x+=Math.sin(e.facing)*F.hs*dt; e.pos.z+=Math.cos(e.facing)*F.hs*dt; e.facing+=Math.sin(e.deadT*0.7)*dt*0.4; e.pos.y=groundH(e.pos.x,e.pos.z);
    e.H.root.position.copy(e.pos); e.H.root.rotation.y=e.facing; animHorse(e.H,dt,F.hs,false); }
  else { if(!horseDie(e.H,true)) e.H.rig.rotation.z=lerp(e.H.rig.rotation.z,1.4,Math.min(1,dt*4)); animHorse(e.H,dt,0,false); e.H.root.position.set(e.pos.x,groundH(e.pos.x,e.pos.z)-Math.max(0,e.deadT-5)*0.5,e.pos.z); }
  if(e.deadT>8){ scene.remove(e.h.root); removeEnt(e); }
};
FEAT.fxUpdate=function(dt){
  trailP.update(dt); bigSmoke.update(dt);
  for(let i=arcs.length-1;i>=0;i--){ const a=arcs[i]; a.t+=dt; a.m.material.opacity*=Math.exp(-dt*12); a.m.rotation.y+=dt*(P.strikeSide||-1)*-5; a.m.position.set(P.pos.x,P.pos.y+(P.mounted?2.3:1.25),P.pos.z); if(a.t>0.25){ scene.remove(a.m); a.m.material.dispose(); arcs.splice(i,1); } }
  for(const c of SMOKECOL){ c.t+=dt; if(Math.hypot(c.x-camera.position.x,c.z-camera.position.z)>330) continue; const k=c.t<120?1:Math.max(0,1-(c.t-120)/60); if(Math.random()<dt*7*k){ const y=groundH(c.x,c.z)+2; bigSmoke.emit(c.x+rand(-1.5,1.5),y,c.z+rand(-1.5,1.5),WIND_DIR.x*rand(1,2.5)+rand(-0.5,0.5),rand(4,6.5),WIND_DIR.z*rand(1,2.5)+rand(-0.5,0.5),rand(9,13),0.2,0.18,0.17,-0.12); } }
};

/* ---------- 4. Voices: Ukrainian speech synthesis when the system has it, otherwise murmured syllables; battle shouts ---------- */
const VOICE={mode:'off'   /* the system's robot voice is heard only by those who switch it on */,uk:null,ready:false};
try{ const m=localStorage.getItem('volya_voice'); if(m) VOICE.mode=m; }catch(err){}
function pickVoice(){ try{ const vs=speechSynthesis.getVoices(); VOICE.uk=vs.find(v=>/^uk/i.test(v.lang))||null; VOICE.ready=true; }catch(err){} }
try{ if(window.speechSynthesis){ pickVoice(); speechSynthesis.onvoiceschanged=pickVoice; } }catch(err){}
const FEMALE=/Аміт|савромат|вождин|віщун|мати|жінк|дружин|пастушк|бабус|дівчин|ткал|доярк|сестр|Табіті|Апі|Зарин|Лада|Жниц|Пекарк|Мілк/i, KIDS=/малий|скіла|хлоп|пастушок|дит|Палак|Атей/i;
function speakerKind(who){ if(!who) return 'm'; if(KIDS.test(who)) return 'k'; if(FEMALE.test(who)) return 'f'; if(/старійшин|спаргап|старий|ойор|коваль|співець/i.test(who)) return 'o'; return 'm'; }
function formant(){ }
// battle cries removed: only the main cast speaks, through speech synthesis
function shout(){ }
FEAT.shout=shout;
const MAIN_CAST=/^(Аргіс|Спаргапіс|Табіт|Борт|Аршак|Токсаріс|Мисливець)$/;
const ARGIS_MAIN=new Set(["Зроблю. Ведіть рід на північ.", "Ось вони. Стали на привал біля старого шляху. Обоз у колі возів.", "Попереду стіна щитів. Щити дивляться на північ, отже бити треба збоку.", "Ця криниця поїла й наших коней. Тепер вона не дасть води нікому.", "Обоз горить. Тепер вони кинуться за мною. Веду їх у балку, до лісу.", "Вони тікають. Хай розкажуть своєму цареві про степ.", "Одним ворогом менше.", "Іди. Тут тобі нічого не знайти, крім смерті.", "Іди до свого царя. Скажи йому: степ бачить кожен ваш крок.", "Ось і курган предків. Звідти буде видно весь степ.", "Без коней перс не воїн. Чекайте тут. Піду пішки, так тихіше.", "Тихо, коники, тихо... За мною.", "Собаки! Тихіше, пішки й повільно.", "Верхи мене почують. Далі пішки.", "Женемо їх до роду. На світанку будемо вдома.", "Фуражири! Без них перси залишаться без сіна й зерна.", "Звідусіль дим. Наші палять пасовища, щоб чужинцю не лишилось трави."]);
FEAT.voice=function(who,text,dur){ if(VOICE.mode==='off'||!MAIN_CAST.test(String(who||'').trim())) return; if(String(who).trim()==='Аргіс'&&!ARGIS_MAIN.has(text)) return;
  try{ if(window.speechSynthesis) speechSynthesis.cancel(); }catch(err){}
  if(VOICE.mode!=='babble'&&VOICE.uk&&window.speechSynthesis){ try{ const u=new SpeechSynthesisUtterance(text.replace(/[«»]/g,'')); u.voice=VOICE.uk; u.lang=VOICE.uk.lang; const k=speakerKind(who);
      u.pitch={m:0.72,o:0.55,f:1.15,k:1.6}[k]; u.rate=clamp(text.length/Math.max(1.5,(dur||3)-0.3)/15,0.9,1.35); u.volume=muted?0:0.9; speechSynthesis.speak(u); return; }catch(err){} }
  };
FEAT.voiceStop=function(){ try{ if(window.speechSynthesis) speechSynthesis.cancel(); }catch(err){} };
(function voiceButton(){ const box=document.querySelector('#pause .actions'); if(!box) return; const b=document.createElement('button'); b.className='btn ghost'; b.type='button';
  if(VOICE.mode==='babble') VOICE.mode='auto';
  const lab=()=>{ b.textContent='Голоси: '+(VOICE.mode==='off'?'вимкнено':VOICE.uk?'головні герої':'нема українського голосу в системі'); };
  b.addEventListener('click',()=>{ VOICE.mode=VOICE.mode==='off'?'auto':'off'; try{ localStorage.setItem('volya_voice',VOICE.mode); }catch(err){} lab(); if(VOICE.mode!=='off') FEAT.voice('Аргіс','Степ слухає.',2); });
  lab(); setInterval(lab,3000); box.insertBefore(b,box.lastElementChild); })();

/* ---------- 5. Sounds of the world ---------- */
const AMB={t:0,next:{}};
function panTo(x,z){ const a=Math.atan2(x-camera.position.x,z-camera.position.z); const rel=angDiff(CAM.yaw+Math.PI,a); return clamp(-Math.sin(rel),-0.9,0.9); }
function pTone(){ }
const SND={
  lark:(v,pn)=>{ const n=6+((Math.random()*8)|0); for(let i=0;i<n;i++){ const f=rand(3200,5200); pTone('sine',f,f*rand(0.8,1.25),0.06,0.025*v,i*rand(0.07,0.11),pn); } },
  hawk:(v,pn)=>{ pTone('sine',2100,1500,0.7,0.03*v,0,pn); pTone('sine',2300,1600,0.5,0.015*v,0.05,pn); },
  cricket:(v,pn)=>{ for(let i=0;i<4;i++) pTone('square',4300,4250,0.035,0.012*v,i*0.06,pn); },
  hopper:(v,pn)=>{ for(let i=0;i<10;i++) pTone('sawtooth',6200,6000,0.02,0.006*v,i*0.03,pn); },
  wolf:(v,pn)=>{ pTone('sine',380,620,1.2,0.04*v,0,pn); pTone('sine',620,430,1.6,0.04*v,1.15,pn); pTone('triangle',760,520,1.5,0.012*v,1.2,pn); },
  owl:(v,pn)=>{ pTone('sine',420,380,0.35,0.04*v,0,pn); pTone('sine',420,370,0.6,0.04*v,0.55,pn); },
  sheep:(v,pn)=>{ formant(rand(320,420),'e',0.55,0.03*v,0,pn); },
  cow:(v,pn)=>{ formant(rand(105,125),'u',1.1,0.05*v,0,pn); },
  dog:(v,pn)=>{ for(let i=0;i<2;i++){ formant(rand(380,460),'a',0.11,0.04*v,i*0.22,pn); } },
  laugh:()=>{},
  kids:()=>{},
  drum:(v,pn)=>{ [0,0.42,0.63,1.05,1.47,1.68].forEach((d,i)=>{ pTone('sine',i%3?95:72,48,0.28,0.12*v,d,pn); }); },
  chop:(v,pn)=>{ pTone('square',230,90,0.07,0.05*v,0,pn); noise(0.05,1400,700,1,0.05*v); },
  milk:(v,pn)=>{ for(let i=0;i<3;i++) noise(0.06,3000,1800,3,0.02*v); }
};
function ambient(name,x,z,maxD,vol,extra){ const d=Math.hypot(x-camera.position.x,z-camera.position.z); if(d>maxD) return; const v=vol*(1-d/maxD); SND[name](v,panTo(x,z),extra); }
FEAT.sound=function(real){ if(!AC||muted||G.state!=='play') return; AMB.t+=real; const S=todSample(TOD.cur), day=1-S.night, dusk=TOD.cur>0.66?1:0, storm=WX.storm;
  const cam=camera.position, dCamp=Math.hypot(cam.x-CAMP.x,cam.z-CAMP.z);
  const roll=(id,rate)=>{ AMB.next[id]=(AMB.next[id]||rand(0,3))-real; if(AMB.next[id]<=0){ AMB.next[id]=rate*rand(0.6,1.5); return true; } return false; };
  if(dCamp<140){ // camp life
    if(roll('sheep',7)) ambient('sheep',CAMP.x-24+rand(-8,8),CAMP.z+74,120,1);
    if(roll('cow',13)&&G.pen) ambient('cow',G.pen.x,G.pen.z,110,1);
    if(roll('dog',17)) ambient('dog',CAMP.x+rand(-30,30),CAMP.z+rand(-30,30),90,1);
    if(roll('neigh',21)) { const d=Math.hypot(cam.x-CAMP.x-10,cam.z-CAMP.z-70); if(d<120) sfx.neigh(); }
    if(roll('laugh',9)) ambient('laugh',CAMP.x+rand(-25,25),CAMP.z+rand(-25,25),70,1,Math.random()<0.5?'f':'m');
    if(roll('kids',8)&&G.kidsTag) ambient('kids',G.kidsTag.c.x,G.kidsTag.c.z,60,1);
    if(roll('drum',6)&&G.drummer&&!G.drummer.dead) ambient('drum',G.drummer.pos.x,G.drummer.pos.z,55,1);
  }
  if(dCamp>60&&storm<0.4){ // open steppe
    if(day>0.5&&roll('lark',5)) ambient('lark',cam.x+rand(-30,30),cam.z+rand(-30,30),60,1);
    if(day>0.5&&roll('hawk',24)) ambient('hawk',cam.x+rand(-60,60),cam.z+rand(-60,60),100,1);
    if(day>0.5&&TOD.cur>0.3&&TOD.cur<0.7&&roll('hopper',2.5)) ambient('hopper',cam.x+rand(-12,12),cam.z+rand(-12,12),30,1);
  }
  if((S.night>0.2||dusk)&&roll('cricket',0.9)) ambient('cricket',cam.x+rand(-14,14),cam.z+rand(-14,14),28,1);
  if(S.night>0.5&&roll('wolf',38)) ambient('wolf',cam.x+rand(-200,200),cam.z+rand(-200,200),320,1.6);
  if(S.night>0.5&&roll('owl',29)) ambient('owl',cam.x+rand(-60,60),cam.z+rand(-60,60),110,1);
};

/* ---------- 6. Living camp: a morning meal, then work; kids at tag, a drummer and a dancer by the fire ---------- */
const CC=(dx,dz)=>({x:CAMP.x+dx,z:CAMP.z+dz});
G.campT=0;
const FJOBS={};
function sitPose(p){ p.lL=-1.45; p.lR=-1.35; p.by=-0.52; p.ux=0.18; }
function kneelPose(p){ p.lL=-1.5; p.lR=-0.2; p.by=-0.42; p.ux=0.4; }
FJOBS.eat=(e,p,dt,ck)=>{ sitPose(p); const c=(ck*0.5)%1; p.aRx=c<0.3?-2.2:-0.7; p.aLx=-0.9; p.uy=Math.sin(ck*0.4)*0.25; e.facing=turnTo(e.facing,e.jobFace,3*dt); };
FJOBS.milk=(e,p,dt,ck)=>{ kneelPose(p); p.ux=0.55; p.aLx=-1.1+Math.sin(ck*7)*0.25; p.aRx=-1.1-Math.sin(ck*7)*0.25; e.facing=turnTo(e.facing,e.jobFace,3*dt);
  if(Math.sin(ck*7)>0.97&&!e.hit){ e.hit=true; if(Math.random()<0.4) ambient('milk',e.pos.x,e.pos.z,18,1); } if(Math.sin(ck*7)<0.5) e.hit=false; };
FJOBS.chop=(e,p,dt,ck)=>{ const c=(ck*0.7)%1; p.aRx=c<0.7?lerp(-0.4,-3.0,c/0.7):lerp(-3.0,-0.3,clamp((c-0.7)/0.08,0,1)); p.aLx=p.aRx; p.ux=c<0.7?-0.15:0.45; e.facing=turnTo(e.facing,e.jobFace,3*dt);
  if(c>=0.78&&!e.hit){ e.hit=true; const lx=e.pos.x+Math.sin(e.facing)*0.9, lz=e.pos.z+Math.cos(e.facing)*0.9; for(let i=0;i<5;i++) sparks.emit(lx,groundH(lx,lz)+0.5,lz,rand(-2,2),rand(1,3),rand(-2,2),rand(0.3,0.5),0.75,0.55,0.3,12); ambient('chop',lx,lz,40,1); }
  if(c<0.7) e.hit=false; };
FJOBS.scrape=(e,p,dt,ck)=>{ kneelPose(p); const s=Math.sin(ck*2.4); p.aRx=-1.3+s*0.35; p.aLx=-1.3+s*0.35; p.ux=0.5+s*0.1; e.facing=turnTo(e.facing,e.jobFace,3*dt); };
FJOBS.drum=(e,p,dt,ck)=>{ sitPose(p); const c=(G.clock*1.43)%1; p.aRx=c<0.12?-1.6:-1.0; p.aLx=-1.5+Math.sin(G.clock*9)*0.1; p.uy=Math.sin(G.clock*0.7)*0.2; e.facing=turnTo(e.facing,e.jobFace,3*dt); };
FJOBS.dance=(e,p,dt,ck)=>{ e.ang=(e.ang||0)+dt*0.55; const r=3.6; e.pos.x=CAMP.x+Math.sin(e.ang)*r; e.pos.z=CAMP.z+Math.cos(e.ang)*r; e.facing=e.ang+Math.PI/2;
  e.phase+=dt*4.5; walkInto(p,e.phase,1.1); const hop=Math.abs(Math.sin(G.clock*4.48)); p.by=hop*0.12; p.aLx=-2.6+Math.sin(G.clock*2.24)*0.4; p.aRx=-2.6-Math.sin(G.clock*2.24)*0.4; p.aLz=0.5; p.aRz=-0.5; };
FJOBS.tag=(e,p,dt,ck)=>{ const T=G.kidsTag; if(!T) return; const it=T.kids[T.it];
  let tx,tz; if(e===it){ let best=null,bd=1e9; for(const k of T.kids){ if(k===e) continue; const d=Math.hypot(k.pos.x-e.pos.x,k.pos.z-e.pos.z); if(d<bd){bd=d;best=k;} }
      tx=best.pos.x; tz=best.pos.z; if(bd<0.8&&T.cool<=0){ T.it=T.kids.indexOf(best); T.cool=1.2; ambient('kids',e.pos.x,e.pos.z,40,1); } }
  else { const ax=e.pos.x-it.pos.x, az=e.pos.z-it.pos.z, al=Math.hypot(ax,az)||1; tx=e.pos.x+ax/al*3+Math.sin(G.clock*0.7+e.phase)*2; tz=e.pos.z+az/al*3+Math.cos(G.clock*0.6+e.phase)*2; }
  const cx=tx-T.c.x, cz=tz-T.c.z, cl=Math.hypot(cx,cz); if(cl>6.5){ tx=T.c.x+cx/cl*6.5; tz=T.c.z+cz/cl*6.5; }
  let fx=tx-e.pos.x, fz=tz-e.pos.z, fl=Math.hypot(fx,fz); if(fl<0.3) return null;
  /* he runs in curves: the wish turns at once, the legs a little later */
  { const k=1-Math.exp(-dt*3.2); e.tgx=lerp(e.tgx===undefined?fx/fl:e.tgx,fx/fl,k); e.tgz=lerp(e.tgz===undefined?fz/fl:e.tgz,fz/fl,k); const l=Math.hypot(e.tgx,e.tgz); if(l>0.05){ fx=e.tgx/l; fz=e.tgz/l; fl=1; } const w=steerRound(e,fx/fl,fz/fl,3,dt); fx=w.x; fz=w.z; fl=1; }
  e.facing=turnTo(e.facing,Math.atan2(fx,fz),7*dt); const sp=(e===it?3.9:3.5)*(T.cool>0&&e===it?0.3:1); e.phase+=dt*sp*2.6; walkInto(p,e.phase,1.3); p.aRx=-0.6+Math.sin(e.phase)*0.6; p.aLx=-0.6-Math.sin(e.phase)*0.6;
  return {mvx:fx/fl,mvz:fz/fl,sp}; };
// a scheduled worker: walks to the place of the current task, then does it
FJOBS.sched=(e,p,dt,ck,dist)=>{ let cur=e.sched[0]; for(const s of e.sched){ if(G.campT>=s.from) cur=s; }
  const fx=cur.at.x-e.pos.x, fz=cur.at.z-e.pos.z, fl=Math.hypot(fx,fz);
  if(fl>0.5){ e.facing=turnTo(e.facing,Math.atan2(fx,fz),5*dt); e.phase+=dt*1.6*2.4; walkInto(p,e.phase,1); if(cur.carry&&!e.potHip){ p.aLx=-2.9; p.aLz=-0.3; } return {mvx:fx/fl,mvz:fz/fl,sp:1.6}; }
  e.jobFace=cur.face; return FJOBS[cur.job](e,p,dt,ck,dist); };
FEAT.job=function(job,e,p,dt,ck,dist){ const f=FJOBS[job]; if(!f) return false; const r=f(e,p,dt,ck,dist); if(r){ e.pos.x+=r.mvx*r.sp*dt; e.pos.z+=r.mvz*r.sp*dt; } return true; };
(function livingCamp(){
  const npc=(pos,look,o)=>{ const e=mkEnt('npc',pos.x,pos.z,0,Object.assign({look},o)); campNPC.push(e); return e; };
  const W=[{tunic:'#8a4a5a',pants:'#5a3a30',skin:'#e0ad86',hat:'wrap',hatC:'#c8b088',belt:'#6a4426'},{tunic:'#5a6a8a',pants:'#4a3d30',skin:'#d9a27a',hat:'wrap',hatC:'#e0d0b0',belt:'#c9a227'},{tunic:'#9a6a3a',pants:'#3a3028',skin:'#e0ad86',hat:'wrap',hatC:'#8a5a32',belt:'#6a4426'}];
  const meal=CC(-7,5), fa=a=>Math.atan2(meal.x-(meal.x+Math.sin(a)*2.6),meal.z-(meal.z+Math.cos(a)*2.6));
  const seat=a=>({x:meal.x+Math.sin(a)*2.6,z:meal.z+Math.cos(a)*2.6});
  // milkmaid: breakfast, then the cow in the pen
  const cw=COWS[0]?COWS[0].g.position:G.pen; const cwf=COWS[0]?COWS[0].g.rotation.y:0, ms={x:cw.x+Math.cos(cwf)*0.95-Math.sin(cwf)*0.5,z:cw.z-Math.sin(cwf)*0.95-Math.cos(cwf)*0.5};
  const pail=new T3.Mesh(new T3.CylinderGeometry(0.16,0.13,0.28,10),mat('#8a6a42')); pail.position.set(cw.x+Math.cos(cwf)*0.3-Math.sin(cwf)*0.5,groundH(cw.x,cw.z)+0.14,cw.z-Math.sin(cwf)*0.3-Math.cos(cwf)*0.5); scene.add(pail);
  npc(seat(0.4),W[0],{job:'sched',who:'Доярка',line:'Молоко сьогодні густе. Кобилячого кумису на всю дорогу вистачить.',reply:'Бережи стадо, сестро.',sched:[{from:0,at:seat(0.4),face:fa(0.4),job:'eat'},{from:70,at:ms,face:cwf-Math.PI/2,job:'milk'}]});
  // hide scraper
  const hf=CC(-19,-13); { const fr=new T3.Group(), wd=mat('#5a3e26'), cord=mat('#b8a888'); for(const sx of [-0.85,0.85]){ fr.add(poleAB(new V(sx,0,0.1),new V(sx,1.75,-0.16),0.045,wd)); fr.add(poleAB(new V(sx,0,-0.75),new V(sx,1.45,-0.12),0.035,wd)); } for(const y of [0.22,1.58]) fr.add(poleAB(new V(-1,y,0.1-y*0.15),new V(1,y,0.1-y*0.15),0.035,wd));
    const pl=new T3.Group(); pl.position.set(0,0.9,-0.02); pl.rotation.x=-0.148; fr.add(pl); const hide=new T3.Mesh(hideGeo(),new T3.MeshStandardMaterial({color:'#c8a070',map:hideTex(),side:T3.DoubleSide,roughness:1})); hide.scale.set(1.15,0.95,1); pl.add(hide);
    for(const q of [[0.35,0.6,0.3,0.68],[-0.35,0.6,-0.3,0.68],[0.02,0.57,0,0.68],[0.65,0.08,0.84,0.12],[-0.65,0.08,-0.84,0.12],[0.55,-0.54,0.84,-0.6],[-0.55,-0.54,-0.84,-0.6],[0.44,0.47,0.84,0.5],[-0.44,0.47,-0.84,0.5],[0.46,-0.33,0.84,-0.3],[-0.46,-0.33,-0.84,-0.3],[0.1,-0.6,0.12,-0.68],[-0.1,-0.6,-0.12,-0.68]]) pl.add(poleAB(new V(q[0],q[1],0),new V(q[2],q[3],0),0.008,cord));
    fr.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); fr.position.set(hf.x,groundH(hf.x,hf.z),hf.z); fr.rotation.y=0.4; scene.add(fr); obstacles.push({x:hf.x,z:hf.z,r:0.6}); }
  const hs={x:hf.x+Math.sin(0.4)*0.6,z:hf.z+Math.cos(0.4)*0.6};
  npc(seat(2.0),W[1],{job:'sched',who:'Кожум\'ячка',line:'Шкура сайгака на нові горити. Ще день, і буде м\'яка, як вовна.',reply:'Добра робота.',sched:[{from:0,at:seat(2.0),face:fa(2.0),job:'eat'},{from:80,at:hs,face:0.4+Math.PI,job:'scrape'}]});
  // woodcutter with a sagaris
  const wc=CC(19,14); { const g=new T3.Group(), bark=mat('#4e3826'), cutw=mat('#a8814f'), ring=mat('#7d5a34'), log=(r,l,x,y,z,ry,half)=>{ const o=new T3.Group(), a=new T3.Mesh(new T3.CylinderGeometry(r,r*1.05,l,half?7:10,1,true,0,half?Math.PI:TAU),bark); a.material.side=T3.DoubleSide; o.add(a); if(half){ const f=new T3.Mesh(new T3.PlaneGeometry(r*2,l),cutw); f.rotation.y=-Math.PI/2; o.add(f); } for(const s of [-1,1]) for(const [q,m] of [[1,cutw],[0.62,ring],[0.52,cutw],[0.2,ring]]){ const c=new T3.Mesh(new T3.CircleGeometry(r*q,half?7:10,half?0:0,half?Math.PI:TAU),m); c.rotation.x=-s*Math.PI/2; c.rotation.z=half?(s>0?-Math.PI/2:Math.PI/2):0; c.position.y=s*(l/2+0.002*(1.1-q)); o.add(c); } o.rotation.set(Math.PI/2,0,ry||0); o.position.set(x,y,z); g.add(o); return o; };
    { const st=log(0.33,0.5,0,0.25,0); st.rotation.set(0,0,0); } for(let r=0;r<4;r++) for(let i=0;i<6-r;i++) log(rand(0.09,0.115),0.85,1.75,0.11+r*0.185,-0.55+i*0.215+r*0.107,Math.PI/2+rand(-0.05,0.05),(i+r)%3===1);
    for(const s of [-1,1]) g.add(poleAB(new V(1.75,0,0.1+s*0.75),new V(1.75,0.95,0.1+s*0.82),0.035,mat('#5a3e26'))); for(let i=0;i<5;i++) log(0.1,rand(0.4,0.6),rand(-0.7,0.9),0.08,(i%2?-1:1)*rand(0.65,1.1),rand(0,3),true); for(let i=0;i<22;i++){ const c=new T3.Mesh(new T3.BoxGeometry(rand(0.05,0.12),0.012,rand(0.03,0.05)),cutw); const a=rand(0,TAU), d=rand(0.4,1); c.position.set(Math.sin(a)*d,0.012,Math.cos(a)*d); c.rotation.y=rand(0,3); g.add(c); }
    g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); g.position.set(wc.x,groundH(wc.x,wc.z),wc.z); scene.add(g); obstacles.push({x:wc.x,z:wc.z,r:0.5},{x:wc.x+1.75,z:wc.z,r:0.75}); }
  const wcp={x:wc.x-0.9,z:wc.z};
  const cutter=npc(seat(3.4),{tunic:'#6a4a2a',pants:'#3a3028',skin:'#d9a27a',hat:'hood',hatC:'#5a3a22',belt:'#6a4426',beard:'#5a3a22'},{job:'sched',who:'Дроворуб',line:'Сухого терну на три ночі. Далі паліть кізяк.',reply:'Ми повернемось раніше.',sched:[{from:0,at:seat(3.4),face:fa(3.4),job:'eat'},{from:60,at:wcp,face:Math.PI/2,job:'chop'}]});
  { const ax=new T3.Group(); const hd=new T3.Mesh(new T3.CylinderGeometry(0.025,0.03,0.7,5),mat('#5a3e26')); hd.position.y=-0.25; ax.add(hd); const bl=new T3.Mesh(new T3.BoxGeometry(0.22,0.12,0.04),new T3.MeshStandardMaterial({color:'#7a7a80',metalness:0.6,roughness:0.4})); bl.position.set(0.08,-0.55,0); ax.add(bl); cutter.h.handR.add(ax); }
  // two more at breakfast who stay by the kettle
  npc(seat(5.0),W[2],{job:'eat',jobFace:fa(5.0),who:'Стара Тамі',line:'Їж, Аргісе, поки гаряче. У поході такого не буде.',reply:'Дякую, бабусю.'});
  // drummer and a dancer by the central fire
  const dp=CC(-2.4,-3.6); G.drummer=npc(dp,{tunic:'#7a2a2a',pants:'#3a3028',skin:'#d9a27a',hat:'hood',hatC:'#7a4a2a',belt:'#c9a227',beard:'#3a2a1a'},{job:'drum',jobFace:Math.atan2(CAMP.x-dp.x,CAMP.z-dp.z),who:'Бубнар',line:'Бубон кличе предків. Хай почують, що ми ще тут.',reply:'Бий голосніше.'});
  if(!MODELS.moves){ const dr=new T3.Mesh(new T3.CylinderGeometry(0.32,0.32,0.07,16),new T3.MeshStandardMaterial({color:'#d8c090',roughness:0.9})); dr.rotation.x=Math.PI/2-0.5; dr.position.set(0,-0.1,0.15); G.drummer.h.handL.add(dr); }
  npc(CC(0,3.6),W[0],{job:'dance',who:'Танцівниця',line:'Танцюю, щоб сонце швидше пройшло небо й повернуло вас додому.',reply:'Танцюй за нас.'});
  // kids playing tag
  const tc=CC(15,-19); G.kidsTag={c:tc,kids:[],it:0,cool:0};
  for(let i=0;i<3;i++){ const k=mkEnt('kid',tc.x+rand(-3,3),tc.z+rand(-3,3),0,{look:SCY[i%3],scale:0.55+i*0.04,job:'tag',who:['Малий Ілек','Мала Опоя','Малий Тагай'][i]}); campNPC.push(k); G.kidsTag.kids.push(k); }
})();

/* ---------- 7. Legends by the fire and the blood oath ---------- */
const LEG={n:0,busy:false,props:[],t:0,kind:null};
const goldM2=new T3.MeshStandardMaterial({color:'#f0c050',metalness:0.85,roughness:0.25,emissive:new T3.Color('#8a5000'),emissiveIntensity:0.9});
function goldProp(kind){ const g=new T3.Group(); const add=(geo,x,y,z,rx,ry,rz)=>{ const m=new T3.Mesh(geo,goldM2); m.position.set(x,y,z); m.rotation.set(rx||0,ry||0,rz||0); g.add(m); return m; };
  if(kind==='plough'){ add(new T3.BoxGeometry(0.12,0.12,1.6),0,0,0); add(new T3.ConeGeometry(0.16,0.45,4),0,-0.2,0.85,Math.PI/2); add(new T3.CylinderGeometry(0.04,0.04,0.7,5),0,0.3,-0.75,0.4); }
  else if(kind==='yoke'){ add(new T3.BoxGeometry(1.6,0.1,0.12),0,0,0); for(const sx of [-0.55,0.55]) add(new T3.TorusGeometry(0.2,0.04,5,10,Math.PI),sx,-0.2,0,0,0,Math.PI); }
  else if(kind==='axe'){ add(new T3.CylinderGeometry(0.04,0.04,1.1,6),0,0,0); add(new T3.BoxGeometry(0.4,0.14,0.05),0.15,0.45,0); add(new T3.ConeGeometry(0.06,0.2,4),-0.12,0.45,0,0,0,Math.PI/2); }
  else if(kind==='cup'){ const pts=[[0,0],[0.12,0],[0.1,0.05],[0.06,0.1],[0.08,0.16],[0.22,0.32],[0.24,0.36]].map(q=>new T3.Vector2(q[0],q[1])); add(new T3.LatheGeometry(pts,14),0,-0.15,0); }
  else if(kind==='bow'){ add(new T3.TorusGeometry(0.6,0.035,5,20,Math.PI*1.2),0,0,0,0,0,-0.3); }
  else if(kind==='belt'){ add(new T3.TorusGeometry(0.45,0.05,5,20),0,0,0,Math.PI/2); const c=goldProp('cup'); c.scale.setScalar(0.6); c.position.set(0,-0.1,0.45); g.add(c); }
  g.scale.multiplyScalar(1.1); scene.add(g); return g; }
const LEGENDS=[
 {title:'Таргітай і золоті дари',props:['plough','yoke','axe','cup'],at:3,lines:[
  ['Старий Ойор',LINE('living-world.staryi-oior.01'),3.6],
  ['Старий Ойор',LINE('living-world.staryi-oior.02'),4.8],
  ['Старий Ойор',LINE('living-world.staryi-oior.03'),4.2],
  ['Старий Ойор',LINE('living-world.staryi-oior.04'),4.4],
  ['Старий Ойор',LINE('living-world.staryi-oior.05'),4.8],
  ['Старий Ойор',LINE('living-world.staryi-oior.06'),5],
  ['Старий Ойор',LINE('living-world.staryi-oior.07'),4.8],
  ['Аргіс',LINE('living-world.arhis.01'),3.2]]},
 {title:'Змієнога діва',props:['bow','belt'],at:3,lines:[
  ['Старий Ойор',LINE('living-world.staryi-oior.08'),4.6],
  ['Старий Ойор',LINE('living-world.staryi-oior.09'),5],
  ['Старий Ойор',LINE('living-world.staryi-oior.10'),4.8],
  ['Старий Ойор',LINE('living-world.staryi-oior.11'),5.4],
  ['Старий Ойор',LINE('living-world.staryi-oior.12'),4.6],
  ['Старий Ойор',LINE('living-world.staryi-oior.13'),4]]},
 {title:'Могили батьків',props:[],at:1,lines:[
  ['Старий Ойор',LINE('living-world.staryi-oior.14'),5.2],
  ['Старий Ойор',LINE('living-world.staryi-oior.15'),5],
  ['Старий Ойор',LINE('living-world.staryi-oior.16'),5.2],
  ['Аргіс',LINE('living-world.arhis.02'),3]]}];
function legendCine(){ const st=G.storyteller; const a=Math.atan2(st.pos.x-CAMP.x,st.pos.z-CAMP.z)+0.9;
  G.cine={t:0,dur:99,pos:new V(CAMP.x+Math.sin(a)*7,groundH(CAMP.x,CAMP.z)+2.6,CAMP.z+Math.cos(a)*7),look:new V(CAMP.x,groundH(CAMP.x,CAMP.z)+2.2,CAMP.z)}; }
function tellLegend(){ if(LEG.busy||LEG.n>=LEGENDS.length) return; const L=LEGENDS[LEG.n]; LEG.busy=true; LEG.t=0; LEG.kind=L; P.speed=0; if(P.drawing){P.drawing=false;aimLine.visible=false;}
  G.talk={e:G.storyteller}; G.storyteller.talking=true; legendCine(); banner('Легенда',L.title,3);
  let shown=0; const arr=L.lines.slice(); LEG.lineAt=[]; let acc=0; arr.forEach(q=>{ LEG.lineAt.push(acc); acc+=q[2]; });
  LEG.propT=LEG.lineAt[L.at]||0;
  lines(arr,()=>{ LEG.busy=false; G.cine=null; G.talk=null; G.storyteller.talking=false; LEG.props.forEach(o=>scene.remove(o.g)); LEG.props=[]; LEG.n++; addWill(4,'вислухав легенду');
    addOpt('legends','Вислухай легенди біля вогнища'); optText('legends','Легенди роду: '+LEG.n+' / '+LEGENDS.length); if(LEG.n>=LEGENDS.length) setOpt('legends','done'); }); }
FEAT.legendUpdate=function(dt){ if(!LEG.busy) return; LEG.t+=dt; const L=LEG.kind, fy=groundH(CAMP.x,CAMP.z);
  if(L.props.length&&!LEG.props.length&&LEG.t>=LEG.propT){ L.props.forEach((k,i)=>{ const g=goldProp(k); const a=i/L.props.length*TAU; g.position.set(CAMP.x+Math.sin(a)*1.2,fy+11+i*0.8,CAMP.z+Math.cos(a)*1.2); LEG.props.push({g,a,vy:0,spin:rand(0.5,1.2)}); }); sfx.will(); }
  for(const o of LEG.props){ const g=o.g; if(g.position.y>fy+2.2){ g.position.y-=dt*1.4; } else { o.burn=(o.burn||0)+dt; if(Math.random()<dt*25) sparks.emit(g.position.x+rand(-0.4,0.4),g.position.y,g.position.z+rand(-0.4,0.4),rand(-0.5,0.5),rand(1.5,3),rand(-0.5,0.5),rand(0.4,0.8),1,0.65,0.2,-1); }
    g.rotation.y+=dt*o.spin; g.rotation.z=Math.sin(G.clock+o.a)*0.3; g.position.x=CAMP.x+Math.sin(o.a+G.clock*0.2)*1.3; g.position.z=CAMP.z+Math.cos(o.a+G.clock*0.2)*1.3; }
  if(!L.props.length&&LEG.t>LEG.propT&&Math.random()<dt*40) sparks.emit(CAMP.x+rand(-0.6,0.6),fy+1,CAMP.z+rand(-0.6,0.6),rand(-1,1),rand(4,8),rand(-1,1),rand(0.8,1.4),1,0.55,0.2,1);
  if(Math.random()<dt*10) sparks.emit(CAMP.x+rand(-0.5,0.5),fy+0.9,CAMP.z+rand(-0.5,0.5),rand(-0.4,0.4),rand(1.5,3.5),rand(-0.4,0.4),rand(0.6,1.1),1,0.6,0.25,-0.5); };
(function storyteller(){ const sp=CC(3.4,-2.2); G.storyteller=mkEnt('npc',sp.x,sp.z,Math.atan2(CAMP.x-sp.x,CAMP.z-sp.z),{look:{tunic:'#6a5a4a',pants:'#3a3028',skin:'#c99070',hat:'hood',hatC:'#4a3a2a',belt:'#6a4426',beard:'#e8e0d0'},job:'sit',who:'Старий Ойор',line:'Підійди, Аргісе. Старі легенди дають сили в дорогу.'}); campNPC.push(G.storyteller); })();
// the blood oath with Ortag at the altar (Herodotus IV.70)
const OATH={busy:false,cup:null};
function bloodOath(){ if(OATH.busy||G.oath) return; OATH.busy=true; P.speed=0; const al=CC(-2,11), y=groundH(al.x,al.z);
  OATH.cup=goldProp('cup'); OATH.cup.scale.setScalar(1.3); OATH.cup.position.set(al.x,y+1.15,al.z);
  G.cine={t:0,dur:99,pos:new V(al.x+3.4,y+2.4,al.z-3.2),look:new V(al.x,y+1.1,al.z)}; G.talk={e:G.squad[0]||G.storyteller};
  lines([['Табіт',LINE('living-world.tabit.01'),3.8],
    ['Табіт',LINE('living-world.tabit.02'),3.2],
    ['Табіт',LINE('living-world.tabit.03'),4.4],
    ['Аргіс',LINE('living-world.arhis.03'),3.4],
    ['Табіт',LINE('living-world.tabit.04'),3.2]],()=>{ OATH.busy=false; G.oath=true; G.cine=null; G.talk=null; if(OATH.cup){ scene.remove(OATH.cup); OATH.cup=null; } addWill(8,'побратався з Табітом'); setOpt('oath','done'); toast('Побратимство: страх приходить повільніше'); }); }
FEAT.oathUpdate=function(dt){ if(!OATH.busy||!OATH.cup) return; const c=OATH.cup.position; if(Math.random()<dt*12) sparks.emit(c.x+rand(-0.2,0.2),c.y+0.4,c.z+rand(-0.2,0.2),rand(-0.3,0.3),rand(0.6,1.4),rand(-0.3,0.3),rand(0.5,0.9),0.9,0.12,0.08,-0.4); OATH.cup.rotation.y+=dt*0.4; };
FEAT.inter=function(list){
  const st=G.storyteller; if(st&&!LEG.busy&&LEG.n<LEGENDS.length&&!G.talk&&!G.cine&&['camp','mount','free'].includes(G.phase)&&G.race.state==='none') list.push({x:st.pos.x,z:st.pos.z,r:4.2,label:'Послухати легенду: '+LEGENDS[LEG.n].title.toLowerCase(),go:tellLegend});
  if(G.phase==='mount'&&!G.oath&&!OATH.busy&&G.squad.length&&!P.mounted){ const al=CC(-2,11); if(!G.oathOpt){ G.oathOpt=true; addOpt('oath','Поклянися на крові з Табітом біля жертовника'); bark('Табіт',LINE('living-world.tabit.05'),3.6); }
    if(dP(al)<4.2) list.push({x:P.pos.x,z:P.pos.z,r:1,label:'Скласти клятву побратимства',go:bloodOath}); }
  if(!D.on&&!P.mounted&&!G.night&&G.race.state==='none') for(const k in DUELS){ const c=DUELS[k], e=c.foe; if(!e||e.dead||e.cstate!=='wait') continue; const r=c.arena.R+2.5; if(dP(c.arena)>r) continue;
    const lab=c.train?'Тренування таймінгу':k==='veteran'?(c.won?'Виклик+ '+Math.min(5,c.won)+': Савмак':'Бій зі старим Савмаком'):k==='amazon'?(c.won?'Виклик+ '+Math.min(5,c.won)+': Аміта':'Випробування Аміти'):(c.won&&k!=='persian')?(k==='spar'?'Виклик+ '+Math.min(5,c.won)+': наставник':'Виклик+ '+Math.min(5,c.won)+': Тавр'):k==='persian'?(c.lost?'Знову кинути виклик Аршамі':'Прийняти виклик на двобій'):k==='spar'?(c.won?'Ще раз на дерев\'яних мечах':'Навчальний бій з наставником'):(c.won?'Ще раз поборотися з Тавром':'Кулачний бій з Тавром');
    list.push({x:c.arena.x,z:c.arena.z,r,label:lab,go:()=>startDuel(c)}); }
  FEAT.vetInter(list);
  if(!D.on&&!P.mounted&&dP(RACK)<3) list.push({x:RACK.x,z:RACK.z,r:3,label:'Змінити зброю ('+curWeap().name+')',go:nextWeapon});
  if(!D.on&&!P.mounted&&!G.night) for(const b of RESTS()) if(dP(b)<4) list.push({x:b.x,z:b.z,r:4,label:'Відпочити біля вогнища',go:()=>restAt(b)});
  if(D.on&&D.foe&&D.foe.cstate==='broken'&&dP(D.foe.pos)<3.4) list.push({x:D.foe.pos.x,z:D.foe.pos.z,r:3.4,label:D.cfg.finisher,go:()=>execute(D.foe)});
};
FEAT.sideMarks=function(list){ if(G.phase==='mount'&&!G.oath&&G.squad.length){ const al=CC(-2,11); list.unshift({x:al.x,z:al.z,label:"Жертовник",h:3}); }
  if(G.champ&&!G.champ.dead&&G.champ.cstate==='wait'&&G.phase==='raid') list.unshift({x:G.champ.home.x,z:G.champ.home.z,label:"Коло двобою",h:4});
  if(['camp','mount','free'].includes(G.phase)&&!D.on) for(const k of ['spar','fist','amazon']){ const c=DUELS[k]; if(!c.won&&dP(c.arena)<90&&dP(c.arena)>c.arena.R+3) list.push({x:c.arena.x,z:c.arena.z,label:k==='spar'?'Навчальний бій':k==='fist'?'Кулачний бій':'Випробування Аміти',h:2}); } };

