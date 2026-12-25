/* ================= Time of day: morning in the camp, noon on the road, sunset at the kurgan, night for the raid ================= */
// az: 3π/2 is east, π south, π/2 west (see the compass note in 02): the sun rises in the east and sets in the west
const TOD_KEYS=[
 {t:0.00,top:'#070d22',mid:'#16223f',hor:'#26304a',sun:'#9fb4e8',si:1.75,hi:1.55,hs:'#5f73a8',hg:'#3d3f50',el:0.75,az:5.68,ex:1.27,fn:40,ff:230,sh:[0.82,0.92,1.25],hh:[0.95,0.98,1.08],sat:0.78,night:1},
 {t:0.14,top:'#3a68b0',mid:'#a9bbd2',hor:'#eccfa8',sun:'#ffdcae',si:2.0,hi:1.75,hs:'#c8c8d8',hg:'#75694f',el:0.34,az:4.5,ex:1.1,fn:90,ff:400,sh:[0.92,0.97,1.08],hh:[1.03,1.0,0.95],sat:1.04,night:0,mist:1},
 {t:0.36,top:'#3f72c0',mid:'#a8c6e0',hor:'#dcd6bc',sun:'#fff2dc',si:2.35,hi:1.85,hs:'#b8cdea',hg:'#86704e',el:0.95,az:3.3,ex:1.04,fn:120,ff:460,sh:[0.95,0.98,1.05],hh:[1.03,1.01,0.96],sat:1.08,night:0},
 {t:0.60,top:'#47669c',mid:'#b9aba3',hor:'#e3bd90',sun:'#ffdcb4',si:2.1,hi:1.7,hs:'#b4cbe8',hg:'#806a4c',el:0.28,az:2.0,ex:1.08,fn:100,ff:420,sh:[0.94,0.98,1.05],hh:[1.05,1.0,0.93],sat:1.0,night:0},
 {t:0.80,top:'#263759',mid:'#7b7680',hor:'#cf9466',sun:'#ff9a6a',si:1.7,hi:2.7,hs:'#a59fb0',hg:'#76614e',el:0.09,az:1.5,ex:1.12,fn:70,ff:320,sh:[0.92,0.96,1.07],hh:[1.06,1.0,0.91],sat:0.92,night:0.25},
 {t:0.90,top:'#070d22',mid:'#16223f',hor:'#26304a',sun:'#9fb4e8',si:1.75,hi:1.55,hs:'#5f73a8',hg:'#3d3f50',el:0.62,az:-0.35,ex:1.27,fn:40,ff:230,sh:[0.82,0.92,1.25],hh:[0.95,0.98,1.08],sat:0.78,night:1},
 {t:1.00,top:'#070d22',mid:'#16223f',hor:'#26304a',sun:'#9fb4e8',si:1.75,hi:1.55,hs:'#5f73a8',hg:'#3d3f50',el:0.75,az:-0.6,ex:1.27,fn:40,ff:230,sh:[0.82,0.92,1.25],hh:[0.95,0.98,1.08],sat:0.78,night:1}];
const TOD={cur:0.14,target:0.14,rate:0.05,lastSky:-1};
const _c1=new T3.Color(), _c2=new T3.Color();
function todSample(t){ t=((t%1)+1)%1; let i=0; while(i<TOD_KEYS.length-2&&TOD_KEYS[i+1].t<t) i++; const A=TOD_KEYS[i], B=TOD_KEYS[i+1], k=clamp((t-A.t)/(B.t-A.t),0,1);
  const col=n=>_c1.set(A[n]).clone().lerp(_c2.set(B[n]),k), num=n=>lerp(A[n]||0,B[n]||0,k), v3=n=>[0,1,2].map(j=>lerp(A[n][j],B[n][j],k));
  return {top:col('top'),mid:col('mid'),hor:col('hor'),sun:col('sun'),hs:col('hs'),hg:col('hg'),si:num('si'),hi:num('hi'),el:num('el'),az:lerp(A.az,B.az,k),ex:num('ex'),fn:num('fn'),ff:num('ff'),sh:v3('sh'),hh:v3('hh'),sat:num('sat'),night:num('night'),mist:num('mist')}; }
// stars and moon for the night
const STARS=(function(){ const n=700, pos=new Float32Array(n*3); for(let i=0;i<n;i++){ const u=Math.random(), v=Math.random()*0.92+0.06, th=u*TAU, ph=Math.acos(1-v); pos[i*3]=Math.sin(ph)*Math.cos(th)*370; pos[i*3+1]=Math.cos(ph)*370; pos[i*3+2]=Math.sin(ph)*Math.sin(th)*370; }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.BufferAttribute(pos,3)); const m=new T3.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}); const p=new T3.Points(g,m); p.renderOrder=-9; p.frustumCulled=false; scene.add(p); return p; })();
const MOON=new T3.Sprite(new T3.SpriteMaterial({map:radialTex([[0,'rgba(255,255,250,1)'],[0.18,'rgba(235,240,255,1)'],[0.24,'rgba(200,215,255,.35)'],[1,'rgba(160,180,255,0)']]),fog:false,depthWrite:false,transparent:true,opacity:0})); MOON.scale.set(70,70,1); scene.add(MOON);
// soft clouds drifting with the wind
const CLOUDS=(function(){ const tex=canvasTex(128,64,(c,w,h)=>{ c.clearRect(0,0,w,h); for(let i=0;i<14;i++){ const x=20+Math.random()*88, y=22+Math.random()*22, r=12+Math.random()*16; const g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,'rgba(255,255,255,.55)'); g.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=g; c.fillRect(0,0,w,h); } });
  const list=[]; for(let i=0;i<16;i++){ const m=new T3.SpriteMaterial({map:tex,fog:false,depthWrite:false,transparent:true,opacity:0.8}); const sp=new T3.Sprite(m); const sc=rand(90,170); sp.scale.set(sc,sc*0.42,1); sp.userData={ox:rand(-380,380),oz:rand(-380,380),y:rand(110,170)}; sp.renderOrder=-8; scene.add(sp); list.push(sp); } return list; })();
// morning mist lying on the river
const MIST=(function(){ const tex=radialTex([[0,'rgba(255,255,255,.5)'],[0.5,'rgba(255,255,255,.18)'],[1,'rgba(255,255,255,0)']]); const list=[];
  for(let i=0;i<46;i++){ const x=rand(-220,220), z=riverZ(x)+rand(-7,7); const m=new T3.SpriteMaterial({map:tex,depthWrite:false,transparent:true,opacity:0}); const sp=new T3.Sprite(m); const sc=rand(14,26); sp.scale.set(sc,sc*0.35,1); sp.position.set(x,WATER_Y+rand(0.8,2.2),z); sp.userData={x,ph:rand(0,6)}; scene.add(sp); list.push(sp); } return list; })();
function todTargetForPhase(){
  const ph=G.phase;
  if(G.night) return 0.985;
  if(G.state==='title') return 0.14;
  if(ph==='dusk') return 0.8;
  if(G.dayT!==undefined) return G.dayT;
  if(ph==='camp'||ph==='talk'||ph==='mount') return 0.14;
  if(ph==='scout'){ const k=clamp((CAMP.z-P.pos.z)/(CAMP.z-LOOK.z),0,1); return lerp(0.18,0.56,k); }
  if(ph==='reveal'||ph==='raid') return 0.6;
  if(ph==='retreat'||ph==='ambush'||ph==='prisoner') return 0.66;
  if(ph==='dusk') return 0.8;
  return 0.7; }
function updateTOD(dt){
  TOD.target=todTargetForPhase();
  { let d=TOD.target-TOD.cur; d-=Math.round(d); TOD.cur=((TOD.cur+d*Math.min(1,dt*(G.night?0.6:0.25)))%1+1)%1; }
  const S=todSample(TOD.cur);
  FOG.copy(S.hor); scene.fog.color.copy(FOG); scene.background.copy(FOG); scene.fog.near=S.fn; scene.fog.far=S.ff;
  if(Math.abs(TOD.cur-TOD.lastSky)>0.002&&SKY_COLS){ TOD.lastSky=TOD.cur; const p=SKY_COLS.attributes.position, c=SKY_COLS.attributes.color, t=new T3.Color();
    for(let i=0;i<p.count;i++){ const y=p.getY(i)/400; if(y<0.02) t.copy(S.hor); else if(y<0.16) t.copy(S.hor).lerp(S.mid,(y-0.02)/0.14); else t.copy(S.mid).lerp(S.top,clamp((y-0.16)/0.5,0,1)); c.setXYZ(i,t.r,t.g,t.b); } c.needsUpdate=true;
    if(RIDGE) RIDGE.material.color.copy(S.hor).lerp(S.mid,0.6).multiplyScalar(lerp(0.74,0.62,S.night));/* far hills take the colour of the air */ }
  sun.color.copy(S.sun); sun.intensity=S.si*1.22*LUX; hemi.color.copy(S.hs); hemi.groundColor.copy(S.hg); hemi.intensity=S.hi*lerp(1.25,0.8,clamp((S.el-0.12)/0.25,0,1))*LUX;/* a low sun leaves more to the light of the sky */
  const ce=Math.cos(S.el); SUN_OFF.set(Math.sin(S.az)*ce*48,Math.sin(S.el)*48,Math.cos(S.az)*ce*48); if(SUN_OFF.y<8) SUN_OFF.y=8;
  SUN_DIR.set(Math.sin(S.az)*Math.cos(Math.min(S.el,0.5)),Math.max(0.03,Math.sin(Math.min(S.el,0.5))*0.6)-Math.max(0,S.night-0.25)*1.1/* the light goes over to the moon; the sun itself is already sinking behind the hills */,Math.cos(S.az)*Math.cos(Math.min(S.el,0.5))).normalize();
  rim.color.copy(S.hs); rim.intensity=(0.25+0.35*S.night)*LUX; rim.position.copy(sun.target.position).addScaledVector(SUN_OFF,-0.8); rim.position.y=Math.abs(SUN_OFF.y)+10; rim.target.position.copy(sun.target.position);
  const day=1-S.night, up=clamp(1-(S.night-0.25)/0.22,0,1); sunSprite.material.opacity=up*day; sunSprite.visible=up>0.02; sunSprite.material.color.setRGB(2.2,1.9,1.5).lerp(new T3.Color(2.4,1.2,0.8),clamp((0.35-S.el)/0.3,0,1));
  STARS.material.opacity=S.night*0.9; STARS.position.copy(camera.position);
  MOON.material.opacity=S.night; MOON.visible=S.night>0.02; MOON.position.copy(camera.position).add(new V(-0.45,0.55,0.7).normalize().multiplyScalar(330));
  for(const cl of CLOUDS){ const u=cl.userData; u.ox+=WIND_DIR.x*dt*2.2; u.oz+=WIND_DIR.z*dt*2.2; let x=u.ox, z=u.oz; if(x>420) u.ox-=840; if(x<-420) u.ox+=840; if(z>420) u.oz-=840; if(z<-420) u.oz+=840;
    cl.position.set(camera.position.x+u.ox,u.y,camera.position.z+u.oz); cl.material.color.copy(S.mid).lerp(S.hor,0.4).lerp(_c1.set('#ffffff'),0.35*day); cl.material.opacity=0.55*day+0.12*S.night; }
  const mist=(S.mist||0)*0.3+S.night*0.2; for(const m of MIST){ m.material.opacity=mist*(0.5+0.5*Math.sin(G.clock*0.3+m.userData.ph)); m.visible=m.material.opacity>0.01&&Math.hypot(m.position.x-camera.position.x,m.position.z-camera.position.z)<120; m.position.x=m.userData.x+Math.sin(G.clock*0.05+m.userData.ph)*6; m.material.color.copy(S.hor).lerp(_c1.set('#ffffff'),0.5); }
  if(FIN&&!DIET.weak){ FIN.uniforms.uExp.value=S.ex; FIN.uniforms.uShadow.value.set(S.sh[0],S.sh[1],S.sh[2]); FIN.uniforms.uHigh.value.set(S.hh[0],S.hh[1],S.hh[2]); FIN.uniforms.uSat.value=S.sat; } else renderer.toneMappingExposure=S.ex;
  if(bloomPass) bloomPass.strength=0.55+0.35*S.night;
  // dust over the Persian column on the southern horizon while they march
  if(!G.night&&['scout','reveal','raid','retreat','ambush'].includes(G.phase)){ TOD.dust=(TOD.dust||0)+dt*3; while(TOD.dust>1){ TOD.dust--; const x=rand(-40,110), z=rand(-200,-175); smoke.emit(x,groundH(x,z)+1,z,WIND_DIR.x*2,rand(1.5,3),WIND_DIR.z*2,rand(6,9),0.72,0.6,0.46,0); } }
}

/* ===== music: a short theme for the places one lingers (title, the elder's and seer's yurts, the shrine, the singer, the kurgan view, the ending) ===== */
const MUSIC={src:null,gain:null,loading:false,level:0};
function musicInit(){ if(!AC||MUSIC.loading) return; MUSIC.loading=true;
  try{ fetch('music/theme.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(buf=>AC.decodeAudioData(buf,b=>{ MUSIC.gain=AC.createGain(); MUSIC.gain.gain.value=0; MUSIC.gain.connect(AC.destination); const src=AC.createBufferSource(); src.buffer=b; src.loop=true; src.connect(MUSIC.gain); src.start(); MUSIC.src=src; },()=>{})).catch(err=>console.warn('music',err)); }catch(err){} }
/* the prologue has only the sounds of its scenes: the theme of the title goes quiet at once and stays away until the first ride */
const filmQuiet=()=>!!(FEAT.oles&&(FEAT.oles.on||FEAT.oles.pend||FEAT.oles.quiet));
function musicWanted(){ if(filmQuiet()&&G.state!=='title') return 0;
  if(G.state==='title') return 0.5; if(G.state==='win') return 0.6; if(G.state==='paused'||G.state==='choice') return MUSIC.level;
  if(G.state!=='play') return 0;
  if(G.cine) return 0.6;
  const Y=insideYurt(P.pos,P.pos.y); if(Y&&(Y===G.elderYurt||Y===G.seerYurt)) return 0.42;
  if(dP(SHRINE)<18) return 0.45;
  if(G.bard&&dP(G.bard.pos)<11) return 0.4;
  return 0; }
function updateMusic(dt){ if(!MUSIC.gain) return; const w=musicWanted(); MUSIC.level+=clamp(w-MUSIC.level,-dt*(filmQuiet()?4:0.35),dt*0.25); MUSIC.gain.gain.value=muted?0:MUSIC.level*0.7*MUSVOL;
  if(wind&&wind.g) wind.g.gain.value=0.6*(1-MUSIC.level); }
document.addEventListener('pointerdown',()=>{ ac(); if(AC&&AC.state==='suspended') AC.resume(); musicInit(); },{once:false});
