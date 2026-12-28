/* =====================================================================================================
   CHAPTER III, THE SCORCHED STEPPE (Herodotus IV.120-142). It comes between the night raid and the ending:
   burn   - the grass is set alight in front of the Persian vanguard
   flee   - the wind turns and the fire runs north after Argis; somebody calls for help in its way
   wagons - the last wagons of the clan cross the ford under pursuit
   (then the gifts of the Scythian kings, 30-settings-save.js)
   danube - the Ionians who guard Darius' bridge
   The fire is real: it spreads over a grid of 4 m cells with the wind, eats the grass and leaves black earth.
   ===================================================================================================== */
const STP={on:false,done:false,stage:'',t:0,lit:0,van:[],wag:[],wave:0,man:null};
const BF={U:0,ig:new Float32Array(BURN.nx*BURN.nz).fill(1e9),st:new Uint8Array(BURN.nx*BURN.nz),at:new Float32Array(BURN.nx*BURN.nz),live:[],wx:0,wz:-1,v:0.4,v0:0.4,v1:2.6,T0:0,TR:28,k:0,t:0,near:0,nd:99,hurt:0,on:false};
const bIdx=(x,z)=>{ const i=Math.floor((x-BURN.x0)/BURN.cell), j=Math.floor((z-BURN.z0)/BURN.cell); return i<0||j<0||i>=BURN.nx||j>=BURN.nz?-1:j*BURN.nx+i; };
const bX=k=>BURN.x0+(k%BURN.nx+0.5)*BURN.cell, bZ=k=>BURN.z0+(Math.floor(k/BURN.nx)+0.5)*BURN.cell;
function fuelAt(x,z){ return x>-170&&x<88+Math.sin(z*0.21)*6&&z<riverZ(x)-14&&Math.hypot(x-FORD.x,z-FORD.z)>44&&scorchAt(x,z)<0.35&&!inArena(x,z)&&Math.hypot(x-LOOK.x,z-LOOK.z)>15; }
/* a cell that catches fire tells its neighbours when their turn comes: fast before the wind, slow against it */
function bSpread(k,now){ const i=k%BURN.nx, j=(k/BURN.nx)|0; for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){ if(!a&&!b) continue; const x=i+a, z=j+b; if(x<0||z<0||x>=BURN.nx||z>=BURN.nz) continue; const n=z*BURN.nx+x; if(BF.st[n]) continue;
    const l=Math.hypot(a,b), d=(a*BF.wx+b*BF.wz)/l, v=BF.v*(0.1+0.9*Math.pow(Math.max(0,(d+0.25)/1.25),1.4)), t=now+l*BURN.cell/v*rand(0.75,1.3); if(t<BF.ig[n]) BF.ig[n]=t; } }
function ignite(x,z,wait){ const k=bIdx(x,z); if(k<0||BF.st[k]) return; BF.on=true; BF.ig[k]=Math.min(BF.ig[k],BF.t+(wait||0)); }
/* a grass fire starts small and creeps; once it is wide and hot it runs: from speed a to speed b in sec seconds */
function fireRamp(a,b,sec){ BF.v0=BF.v=a; BF.v1=b; BF.T0=BF.t; BF.TR=sec; }
function turnWind(x,z){ const l=Math.hypot(x,z)||1; BF.wx=x/l; BF.wz=z/l; for(let k=0;k<BF.st.length;k++) if(BF.st[k]===1||BF.st[k]===2&&BF.t-BF.at[k]<30) bSpread(k,BF.t); }
let bTick=0;
function burnTick(dt){ if(!BF.on) return; BF.t+=dt; { const q=clamp((BF.t-BF.T0)/BF.TR,0,1); BF.v=lerp(BF.v0,BF.v1,q*q); BF.k=Math.max(BF.k,clamp((BF.v-0.4)/2,0,1)); } bTick-=dt; if(bTick>0) return; bTick=0.1; const D=BURN.data, live=[]; let any=false;
  for(let k=0;k<BF.st.length;k++){ const s=BF.st[k]; if(!s){ if(BF.ig[k]<=BF.t){ if(!fuelAt(bX(k),bZ(k))){ BF.st[k]=3; continue; } BF.st[k]=1; BF.at[k]=BF.t; bSpread(k,BF.t); any=true; } else continue; }
    if(s===3) continue; const age=BF.t-BF.at[k]; if(BF.st[k]===1){ any=true; if(age>5.5) BF.st[k]=2; else live.push(k); }
    const r=Math.min(255,age/3*255)|0, g=(clamp(age/1.5,0,1)*Math.max(0,1-age/26)*255)|0; if(D[k*4]!==r||D[k*4+1]!==g){ D[k*4]=r; D[k*4+1]=g; any=true; } }
  BF.live=live; if(any) BURN.tex.needsUpdate=true; else if(!live.length) BF.on=BF.ig.some((t,k)=>!BF.st[k]&&t<1e8); }
const burning=(x,z)=>{ const k=bIdx(x,z); return k>=0&&BF.st[k]===1&&BF.t-BF.at[k]>0.5&&BF.t-BF.at[k]<4.6; };

/* ---------- the flames: cards that face the camera and play a sheet of 32 frames (textures/flame.webp, computed beforehand by a fluid
   simulation, tools/flame_sim.py: red is heat, green is smoke). One draw call for the flames and one for the smoke ---------- */
const FLAME_TEX=(()=>{ const t=new T3.Texture(); t.flipY=false; t.generateMipmaps=false; t.minFilter=t.magFilter=T3.LinearFilter; t.colorSpace=T3.NoColorSpace; const im=new Image(); im.onload=()=>{ t.image=im; t.needsUpdate=true; }; im.src='textures/flame.webp'; return t; })();
function cardLayer(N,vs,fs,uni,order){ const g=new T3.InstancedBufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute([-0.5,0,0,0.5,0,0,-0.5,1,0,0.5,1,0],3)); g.setIndex([0,1,2,1,3,2]);
  const a=new T3.InstancedBufferAttribute(new Float32Array(N*4),4), b=new T3.InstancedBufferAttribute(new Float32Array(N*2),2); a.setUsage(T3.DynamicDrawUsage); b.setUsage(T3.DynamicDrawUsage); g.setAttribute('aP',a); g.setAttribute('aS',b); g.instanceCount=0; g.boundingSphere=new T3.Sphere(new V(),1e5);
  const m=new T3.ShaderMaterial({uniforms:uni,vertexShader:vs,fragmentShader:fs,transparent:true,depthWrite:false,blending:T3.CustomBlending,blendSrc:T3.OneFactor,blendDst:T3.OneMinusSrcAlphaFactor,side:T3.DoubleSide}), o=new T3.Mesh(g,m); o.frustumCulled=false; o.renderOrder=order; o.visible=false; scene.add(o); return {o,g,a,b,m,N}; }
const FLM=cardLayer(isTouch?150:360,`attribute vec4 aP; attribute vec2 aS; uniform vec2 uW; uniform float uT; varying vec2 vU; varying vec3 vF; varying float vA;
  void main(){ vec3 c=aP.xyz; vec2 d=normalize(cameraPosition.xz-c.xz); float y=position.y, m=fract(aS.x*7.31)<0.5?-1.0:1.0; vec3 w=c+vec3(d.y,0.0,-d.x)*position.x*(1.9+aP.w*0.56)+vec3(0.0,y*aP.w,0.0); w.xz+=uW*y*y*aP.w*0.26;
    float f=mod(uT*15.0*(0.85+0.3*fract(aS.x*3.7))+aS.x*32.0,32.0); vF=vec3(floor(f),mod(floor(f)+1.0,32.0),fract(f)); vU=vec2(position.x*m+0.5,1.0-y); float ds=distance(cameraPosition,c); vA=aS.y*(1.0-smoothstep(150.0,235.0,ds))*smoothstep(1.0,4.0,ds); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0); }`,
  `uniform sampler2D uN; varying vec2 vU; varying vec3 vF; varying float vA; vec2 fr(float f){ return texture2D(uN,(vec2(mod(f,8.0),floor(f/8.0))+clamp(vU,0.012,0.988))/vec2(8.0,4.0)).rg; }
  void main(){ vec2 q=mix(fr(vF.x),fr(vF.y),vF.z); float t=q.x*(0.55+0.45*vA), foot=smoothstep(1.0,0.84,vU.y+0.05*sin(vU.x*17.0+vF.x)+0.16*(vU.x-0.5)*(vU.x-0.5)*4.0);
    vec3 c=mix(vec3(0.22,0.012,0.0),vec3(0.95,0.17,0.008),smoothstep(0.04,0.3,t)); c=mix(c,vec3(1.35,0.52,0.05),smoothstep(0.26,0.58,t)); c=mix(c,vec3(1.75,1.12,0.42),smoothstep(0.62,0.98,t));
    float a=smoothstep(0.03,0.26,t)*vA*foot, s=smoothstep(0.05,0.6,q.y)*(1.0-a)*0.34*vA*foot; gl_FragColor=vec4(c*a+vec3(0.035,0.027,0.022)*s,a*0.92+s); }`,
  {uT:FIRE_T,uN:{value:FLAME_TEX},uW:{value:new T3.Vector2(0,1)}},4);
/* smoke: big soft puffs torn by noise, lit from below by the fire */
const SMK=cardLayer(isTouch?26:76,`attribute vec4 aP; attribute vec2 aS; varying vec2 vU; varying float vS; varying float vA; varying float vH; void main(){ vec4 c=viewMatrix*vec4(aP.xyz,1.0); float r=aS.x*6.283+aS.y*0.5; vec2 p=vec2(position.x,position.y-0.5); vU=p*2.0; p=mat2(cos(r),sin(r),-sin(r),cos(r))*p; c.xy+=p*aP.w; vS=aS.x; float k=aS.y; vA=smoothstep(0.0,0.18,k)*(1.0-smoothstep(0.45,1.0,k))*smoothstep(5.0,20.0,-c.z)*(1.0-smoothstep(170.0,240.0,-c.z)); vH=1.0-smoothstep(0.0,0.4,k); gl_Position=projectionMatrix*c; }`,
  `uniform sampler2D uN; uniform float uT; varying vec2 vU; varying float vS; varying float vA; varying float vH; void main(){ float r=length(vU); if(r>1.0) discard; float n=texture2D(uN,vU*0.21+vec2(vS*3.1,vS*7.7-uT*0.012)).r*0.65+texture2D(uN,vU*0.55+vec2(vS*9.1,uT*0.02)).r*0.35; float a=smoothstep(0.05,0.95,(1.0-r)*0.9+n-0.42)*(1.0-r*r)*vA*0.62; vec3 c=mix(vec3(0.075,0.064,0.058),vec3(0.17,0.15,0.135),smoothstep(0.3,0.8,n)); c+=vec3(0.42,0.12,0.02)*vH*(0.35+n*0.5); gl_FragColor=vec4(c*a,a); }`,
  {uT:FIRE_T,uN:{value:CLOUD_TEX}},3);
const PUFF=Array.from({length:SMK.N},()=>({t:9,T:1,x:0,y:0,z:0,s:0,r:Math.random()})); let puffT=0;
let smkT=0;
function smokeDraw(dt){ const L=BF.live, cx=camera.position.x, cz=camera.position.z; puffT+=dt*Math.min(13,L.length*0.5); let n=0; const A=SMK.a.array, B=SMK.b.array;
  const cap=QUAL.level>=3?30:QUAL.level>=2?50:99; let used=0;
  for(const p of PUFF){ if(p.t>=p.T){ if(++used>cap) continue; if(puffT<1||!L.length) continue; puffT--; let k=L[(Math.random()*L.length)|0]; for(let i=0;i<4&&Math.hypot(bX(k)-cx,bZ(k)-cz)>120;i++) k=L[(Math.random()*L.length)|0]; p.x=bX(k)+rand(-2,2); p.z=bZ(k)+rand(-2,2); p.y=groundH(p.x,p.z)+2.4; p.t=0; p.T=rand(5.5,9); p.s=rand(4.5,7.5)*(0.55+0.45*BF.k); p.r=Math.random(); }
    p.t+=dt; const k=p.t/p.T, up=(3.4-1.9*k)*(0.6+0.4*BF.k); p.x+=BF.wx*dt*(2.2+3.5*k); p.z+=BF.wz*dt*(2.2+3.5*k); p.y+=up*dt; A[n*4]=p.x; A[n*4+1]=p.y; A[n*4+2]=p.z; A[n*4+3]=p.s*(1+2.6*k); B[n*2]=p.r; B[n*2+1]=k; n++; }
  if(puffT>3) puffT=3; SMK.o.visible=n>0; SMK.g.instanceCount=n; if(n){ SMK.a.needsUpdate=true; SMK.b.needsUpdate=true; } }
const CARD_Y=new Float32Array(BURN.nx*BURN.nz*3).fill(NaN);
function flamesDraw(dt){ const L=BF.live; smokeDraw(dt); FLM.o.visible=L.length>0; BF.nd=99; if(!L.length){ FLM.g.instanceCount=0; BF.near=Math.max(0,BF.near-dt*0.4); return; } FLM.m.uniforms.uW.value.set(BF.wx,BF.wz);
  const A=FLM.a.array, B=FLM.b.array, cx=camera.position.x, cz=camera.position.z, many=L.length*3>FLM.N; let n=0;
  /* two cards for every near cell, one for the far ones; when there are too many, only some of the far */
  for(let pass=0;pass<2;pass++) for(let q=0;q<L.length&&n<FLM.N-2;q++){ const k=L[q], X=bX(k), Z=bZ(k), near=Math.abs(X-cx)+Math.abs(Z-cz)<75; if(pass?near:!near) continue; if(many&&!near&&k*7%3) continue;
    const age=BF.t-BF.at[k], g=clamp(age/(3.4-1.8*BF.k),0,1)*clamp((5.5-age)/2.2,0,1), G2=g*g*(3-2*g);
    for(let c=0;c<(near?3:1);c++){ const s=k+c*7919, h1=Math.sin(s*12.9898)*43758.5453, r1=h1-Math.floor(h1), h2=Math.sin(s*78.233)*12345.678, r2=h2-Math.floor(h2), x=X+(r1-0.5)*3.8, z=Z+(r2-0.5)*3.8;
      A[n*4]=x; const gi=k*3+c; let gy=CARD_Y[gi]; if(gy!==gy) gy=CARD_Y[gi]=groundH(x,z)-0.42; A[n*4+1]=gy; A[n*4+2]=z; A[n*4+3]=(3.1+r1*r2*5.2)*(0.2+0.8*G2)*(0.5+0.5*BF.k); B[n*2]=r2; B[n*2+1]=Math.min(1,G2*1.6); n++; }
    const d=Math.hypot(X-P.pos.x,Z-P.pos.z); if(d<BF.nd) BF.nd=d; }
  FLM.g.instanceCount=n; FLM.a.needsUpdate=true; FLM.b.needsUpdate=true; BF.near=lerp(BF.near,clamp(1.25-BF.nd/55,0,1)*(0.35+0.65*BF.k),Math.min(1,dt*3));
  smkT+=dt*Math.min(20,L.length*0.6); while(smkT>1){ smkT--; const k=L[(Math.random()*L.length)|0], x=bX(k), z=bZ(k); if(Math.hypot(x-cx,z-cz)>90) continue; sparks.emit(x+rand(-2,2),groundH(x,z)+rand(0.5,2.5),z+rand(-2,2),BF.wx*rand(1,5)+rand(-1,1),rand(2.5,6),BF.wz*rand(1,5)+rand(-1,1),rand(0.8,2),1,0.45,0.1,-0.3); } }
/* the fire burns whoever rides into it, and a horse dreads it */
function fireHurts(dt){ BF.hurt-=dt; if(P.dead||!BF.live.length) return; if(P.mounted&&BF.nd<9) addFear(dt*(9-BF.nd)*1.1);
  if(burning(P.pos.x,P.pos.z)&&BF.hurt<=0){ BF.hurt=0.8; hurtPlayer(7,8,P.pos.x-BF.wx,P.pos.z-BF.wz,{unblockable:true,fire:true}); if(!STP.burnTip){ STP.burnTip=true; toast('Вогонь палить! Обминай полум\'я або проскакуй там, де воно вузьке',true); } } }
{ const _b=bed; bed=function(k,v,pan,cut){ if(k==='fire'&&BF.near>v){ v=BF.near; pan=0; } _b(k,v,pan,cut); }; }
{ const _s=scoreWanted; scoreWanted=function(real){ if(STP.on&&(STP.stage==='flee'||STP.stage==='wagons')&&G.state==='play') return 'battle'; return _s(real); }; }

/* ---------- small helpers ---------- */
const sqHas=w=>G.squad.some(e=>e.who===w&&mateOk(e));
/* when Bort is gone, Arshak says his words */
const inFor3=l=>l&&l[0]==='Борт'&&!sqHas('Борт')&&sqHas('Аршак')?['Аршак'].concat(l.slice(1)):l;
const sayAll=(arr,done)=>{ const L=arr.map(inFor3).filter(l=>l&&(!SQUAD_DEF.some(q=>q[0]===l[0])||sqHas(l[0]))); if(L.length) lines(L,done); else if(done) done(); };
const fade=(go)=>{ fadeEl.style.opacity=1; setTimeout(()=>{ try{ go(); }catch(err){ console.error(err); } fadeEl.style.opacity=0; },1300); };
const objOnly=()=>{ opts.length=0; renderOpts(); };

/* ---------- 1. burn ---------- */
const FSPOT=[-76,-50,-24,2,28].map((x,i)=>({x,z:103+[4,-3,2,-4,3][i],lit:false}));
function startSteppe(){ if(STP.on||NET.on) return; STP.on=true; STP.stage='intro'; fade(()=>{ G.night=false; G.alarm=false; G.pursuit=false; G.truce=false; G.endT=-1; susEl.hidden=true; G.phase='burn'; STP.stage='burn'; STP.t=0; G.dayT=0.16; TOD.cur=0.16; TOD.target=0.16; sayQ=[]; sayDone=null; sayTimer=0; ui.say.classList.remove('on'); objOnly();
    for(let i=ents.length-1;i>=0;i--){ const e=ents[i]; if(e.kind==='rider'&&e.hostile&&!e.camp) removeEnt(e); } NIGHT.horses.forEach(h=>{ h.H.root.visible=false; });
    if(!G.squad.length&&!NIGHT.built) spawnSquad(); if(!P.mounted){ P.pos.set(-24,0,124); HS.pos.set(-22,0,124); mountHorse(); }
    P.dead=false; P.hp=100; P.fear=0; P.speed=0; P.arrows=MAXA; P.pos.set(-24,0,124); P.heading=Math.PI; CAM.yaw=Math.PI; G.checkpoint={x:-24,z:128};
    squadFollow(); G.squad.forEach((e,i)=>{ e.hpS=SQ_HP; e.pos.set(-30+i*4,0,130); e.facing=Math.PI; });
    BF.wx=0.12; BF.wz=-1; BF.k=0;
    for(let i=0;i<9;i++){ const x=-64+i*13, e=mkEnt('rider',x,-22-(i%3)*7,0,{hostile:true,hp:40,free:true,coat:['#2a2018','#4a3626','#1f1812'][i%3],cloth:'#b8443a'}); e.state='van'; e.post={x,z:-60}; STP.van.push(e); }
    const go=()=>{ STP.stage='burn'; STP.van.forEach((e,i)=>{ e.pos.z=-22-(i%3)*7; }); CAM.yaw=Math.PI; banner('Глава III · Випалений степ','Перська кіннота йде слідом. Лишимо їй попіл',4.5); setObjective('Підпали траву перед перською кіннотою: 0 / 5',null); addOpt('van','Встигни, поки вершники далеко'); };
    STP.stage='scene'; playScene([
      {d:5.4,p:[[22,1.5,4],[16,2.4,8]],l:[[-4,2.2,-26],[-6,2.4,-10]],each:dt=>vanWalk(dt),say:[['Літопис',LINE('steppe.litopys.01'),5.2]]},
      {d:4,p:[[-31,1.5,113],[-28,2.1,115]],l:[[-24,2.5,124],[-23,2.6,125]],say:[['Табіт',LINE('steppe.tabit.01'),4.2]].filter(l=>sqHas(l[0]))},
      {d:4,p:[[-20,4.5,136],[-24,9,142]],l:[[-24,2,110],[-24,1,60]],say:[['Аргіс',LINE('steppe.arhis.01'),3.8]]}],go); }); }
function lightSpot(s){ if(s.lit) return; s.lit=true; STP.lit++; if(STP.lit===1) fireRamp(0.4,2.6,30); ignite(s.x,s.z); ignite(s.x-4,s.z,2.5); ignite(s.x+4,s.z,4); BF.on=true; noise(0.5,200,900,0.6,0.25); tone('sine',180,120,0.3,0.05); setObjective('Підпали траву перед перською кіннотою: '+STP.lit+' / 5',null); if(STP.lit===1) sayAll([['Борт',LINE('steppe.bort.01'),2.4]]); if(STP.lit>=5){ setOpt('van','done'); wallUp(); } }
function wallUp(){ if(STP.stage!=='burn') return; STP.stage='wall'; STP.t=0;
  /* the scene is a jump in time: by now the small fires have grown into a wall */
  BF.T0=Math.min(BF.T0,BF.t-15); for(let i=0;i<110&&BF.live.length<60;i++){ bTick=0; burnTick(0.1); } addWill(8,'випалив степ перед ворогом'); hitRes('horses',12); hitRes('food',8); const V4=STP.van.filter(e=>!e.dead); V4.forEach((e,i)=>{ if(i<6){ e.pos.set(-36+i*9,0,62+(i%2)*4); e.state='van'; } else e.state='flee'; });
  const back=()=>{ for(const e of STP.van) if(!e.dead) e.state='flee'; }; playScene([
    {d:4.4,p:[[36,2.6,60],[31,2.2,64]],l:[[-4,2.4,70],[-8,2.6,80]],each:(dt,k)=>{ if(k<0.5) vanWalk(dt); else back(); },say:[['Аршак',LINE('steppe.arshak.01'),3]].filter(l=>sqHas(l[0]))},
    {d:5,on:()=>{ back(); windTurns(); },p:[[-24,7,146],[-30,15,156]],l:[[-24,3,108],[-24,2,112]],say:[['Токсаріс',LINE('steppe.toksaris.01'),3]].filter(l=>sqHas(l[0]))},
    {d:2.8,p:[[MANP.x+7,1.6,MANP.z+5],[MANP.x+5,1.7,MANP.z+4]],l:[[MANP.x,1.4,MANP.z],[MANP.x,1.4,MANP.z]],say:[['Чужинець',LINE('steppe.chuzhynets.01'),2.4]]}],
    ()=>{ back(); if(STP.stage==='wall') windTurns(); objOnly(); addOpt('man','Хтось кличе на допомогу на заході'); P.hp=Math.max(P.hp,85); P.fear=0; if(P.pos.z<146){ P.pos.x=clamp(P.pos.x,-60,20); P.pos.z=146; } if(!P.mounted){ HS.pos.set(P.pos.x+2,0,P.pos.z+1); mountHorse(); } P.heading=0; CAM.yaw=0; squadFollow(); G.squad.forEach((e,i)=>{ e.pos.set(P.pos.x-6+i*4,0,P.pos.z+3); e.facing=0; }); toast('Вітер повернув! До ріки!',true); }); }
const vanWalk=dt=>{ for(const e of STP.van) if(!e.dead&&e.state==='van'){ e.pos.z+=3.4*dt; e.facing=0; e.speed=3.4; animHorse(e.H,dt,3.4,false); e.pos.y=groundH(e.pos.x,e.pos.z); e.root.position.copy(e.pos); } };
function vanTick(dt){ let near=1e9; for(const e of STP.van){ if(e.dead||e.state!=='van') continue; e.pos.z+=3.4*dt; e.facing=0; e.speed=3.4; const far=Math.hypot(e.pos.x-camera.position.x,e.pos.z-camera.position.z)>DIET.entFar; if(!far) animHorse(e.H,dt,3.4,false); e.pos.y=groundH(e.pos.x,e.pos.z); e.root.position.copy(e.pos); near=Math.min(near,Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)); if(Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<26||e.pos.z>92) e.state='chase';
      for(let a=2;a<14;a+=4) if(burning(e.pos.x,e.pos.z+a)){ e.state='flee'; break; } }
  for(const e of STP.van) if(!e.dead&&e.state==='chase'&&burning(e.pos.x+Math.sin(e.facing)*5,e.pos.z+Math.cos(e.facing)*5)) e.state='flee'; }

/* ---------- 2. flee ---------- */
const MANP={x:-84,z:182};
function windTurns(){ STP.stage='flee'; G.phase='flee'; STP.t=0; fireRamp(0.9,5.2,17); turnWind(0.05,1); for(let x=-150;x<=80;x+=8) if(Math.random()<0.75){ const n=FSPOT.reduce((m,q)=>Math.min(m,Math.abs(q.x-x)),99); ignite(x,106+rand(-4,4),n*0.11+rand(0,2.5)); } G.checkpoint={x:FORD.x,z:FORD.z-22}; G.shake=0.25; banner('Вітер повернув','Вогонь іде на вас',3.4); setObjective('Тікай від вогню до броду',{x:FORD.x,z:FORD.z-20});
  STP.man=mkEnt('npc',MANP.x,MANP.z,0,{look:{tunic:'#d8c7a3',pants:'#7a6a4a',skin:'#d9a27a',hat:'wrap',hatC:'#8a9ab0',belt:'#30508f',beard:'#4a3020'},job:'lost',who:'Чужинець'}); addOpt('man','Хтось кличе на допомогу на заході'); STP.callT=2.5; }
function takeMan(){ const k=STP.man; if(!k||k.riding) return; if(!P.mounted){ toast('Пішки з ним не втечеш: свисни коня (R)',true); return; } const seat=P.H.saddle||P.H.body; seat.add(k.h.root); k.h.root.position.set(0,(k.h.seatY!=null?SEAT_Y+0.99*C_SCALE-0.975*PERSON_K+0.03:P.H.saddle?SEAT_Y:0.83)+0.04,-0.62); k.h.root.rotation.set(0,0,0); k.riding=true; k.h.riding=true; k.h.legL.rotation.z=0.45; k.h.legR.rotation.z=-0.45; addWill(10,'не лишив людину у вогні'); optText('man','Довези чужинця до броду'); lines([['Чужинець',LINE('steppe.chuzhynets.02'),2.4]]); }
function manOff(){ const k=STP.man; if(!k||!k.riding) return; scene.add(k.h.root); k.riding=false; k.h.riding=false; k.h.legL.rotation.z=0; k.h.legR.rotation.z=0; k.h.root.scale.setScalar(1); k.pos.set(P.pos.x+2,0,P.pos.z+1); k.h.root.rotation.y=k.facing=0; k.job=null; k.state='idle'; }
function dropMan(){ manOff(); STP.man.who='Лісій'; deed('fire','saved'); setOpt('man','done'); }
function loseMan(txt){ const k=STP.man; if(!k) return; if(k.riding) manOff(); removeEnt(k); STP.man=null; deed('fire','left'); setOpt('man','fail'); if(txt) toast(txt,true); }
function fleeTick(dt){ const k=STP.man; if(k&&!k.riding){ STP.callT-=dt; if(STP.callT<=0){ STP.callT=7; bark('Чужинець',LINE('steppe.chuzhynets.03'),2.2); } if(burning(k.pos.x,k.pos.z)) loseMan('Крик на заході обірвався'); }
  STP.emberT=(STP.emberT||1.5)-dt; if(STP.emberT<=0&&P.pos.z<FORD.z-50){ STP.emberT=rand(1.1,2); const hx=Math.sin(P.heading), hz=Math.cos(P.heading), d=rand(26,42), s=rand(-13,13); if(Math.abs(s)>3.5) ignite(P.pos.x+hx*d+hz*s,P.pos.z+hz*d-hx*s); }
  if(Math.hypot(P.pos.x-FORD.x,P.pos.z-FORD.z)<34) startWagons(); }

/* ---------- 3. the wagons at the ford ---------- */
const trailX=z=>{ for(let i=0;i<TRAIL.length-1;i++){ const a=TRAIL[i], b=TRAIL[i+1]; if(z<=a.z&&z>=b.z) return lerp(b.x,a.x,(z-b.z)/(a.z-b.z||1)); } return FORD.x; };
function mkWagon(i){ const q=cartGeo(), z=FORD.z-9-i*11.5, x=trailX(z), g=kitGroup([[q[0],'wood'],[q[1],'felt',['#c9b48a','#a8583a','#d8ccb0','#7a8a9a'][i]]]); scene.add(g); const W={i,g,pos:new V(x,0,z),hp:100,dead:false,state:'go',sp:0,ox:[],stuck:0,facing:0};
  for(const s of [-1,1]) W.ox.push(addOx(x+s*YK.gap,z+5.1,0,OXC[(i*2+(s>0?1:0))%4],{yoked:true})); W.yk=yokeMesh(0.95,2.6); W.man=mkEnt('herder',x+2.1,z+3,0,{look:SCY[i%4]}); W.man.state='walk'; return W; }
function startWagons(){ if(STP.stage==='wagons') return; STP.stage='wagons'; G.phase='wagons'; STP.t=0; STP.wave=0; const saved=!!(STP.man&&STP.man.riding); if(saved) dropMan(); else loseMan();
  for(let i=0;i<4;i++) STP.wag.push(mkWagon(i)); setObjective('Прикрий вози, поки вони переходять брід',{x:FORD.x,z:FORD.z}); addOpt('wag','Уціліло возів: 4 / 4'); G.checkpoint={x:FORD.x+4,z:FORD.z-20}; P.arrows=MAXA; banner('Брід','Останні вози роду ще на цьому березі',3.6);
  const e=STP.man; const L=saved?[['Лісій',LINE('steppe.lisii.01'),4.6]]:[]; if(e) { e.state='run'; e.kind='herder'; e.runTo=CAMP; }
  P.pos.set(FORD.x+5,0,FORD.z-24); P.heading=Math.PI; CAM.yaw=Math.PI;
  playScene(remShots([{d:4.6,p:[[FORD.x+17,3.4,FORD.z+3],[FORD.x+13,2.2,FORD.z-3]],l:[[FORD.x-2,1.4,FORD.z-14],[FORD.x-1,1.6,FORD.z-12]],say:L.concat([['Жінка на возі',LINE('steppe.zhinka-na-vozi.01'),3.6],['Борт',LINE('steppe.bort.02'),3]]).map(inFor3).filter(l=>l[0]!=='Борт'||sqHas('Борт'))}]),null); }
function wave(n,side){ const live=STP.wag.filter(w=>!w.dead&&!w.home); if(!live.length) return; for(let i=0;i<n;i++){ const s=side||(i%2?1:-1), x=FORD.x+s*rand(66,80), z=FORD.z-34-rand(0,22); const e=mkEnt('rider',x,z,-s*1.5,{hostile:true,hp:40,free:true,coat:'#2a2018',cloth:'#b8443a'}); e.state='hunt'; e.wagRider=true; e.huntList=live.slice().sort((a,b)=>Math.hypot(a.pos.x-x,a.pos.z-z)-Math.hypot(b.pos.x-x,b.pos.z-z)); if(i%2) e.huntList.reverse(); STP.van.push(e); } }
function loseWagon(w){ w.dead=true; w.yk.visible=false; w.state='caught'; addFire(w.pos.x,w.pos.z,1.1,{}); w.fire=fires[fires.length-1]; for(const o of w.ox){ o.yoked=false; o.home={x:w.pos.x+rand(-6,6),z:w.pos.z-8}; } if(!w.man.dead){ w.man.state='run'; w.man.runTo=CAMP; } toast('Перси підпалили воза!',true); wagOpt(); }
function wagOpt(){ optText('wag','Уціліло возів: '+STP.wag.filter(w=>!w.dead).length+' / 4'); }
function pushWagon(w){ w.stuck=2; w.sp=2; splash(w.pos,20); noise(0.4,150,700,0.8,0.25); addWill(4,'виштовхав воза'); bark('Жінка на возі',LINE('steppe.zhinka-na-vozi.02'),2.6); }
function wagonsTick(dt){ STP.t+=dt; const W=STP.wag; if(STP.wave<3&&STP.t>[4,20,38][STP.wave]){ wave([3,4,4][STP.wave],[0,1,0][STP.wave]); STP.wave++; }
  for(const w of W){ if(w.dead||w.home) continue; let v=1.75; const a=W.filter(q=>q.i<w.i&&!q.dead&&!q.home).pop(); if(a&&a.pos.z-w.pos.z<10.4) v=0;
    if(w.i===2&&!w.stuck&&w.pos.z>FORD.z-0.5){ w.stuck=1; toast('Віз загруз у броді! Під\'їдь і виштовхай його',true); } if(w.stuck===1) v=0;
    let thr=0; for(const e of ents) if(e.kind==='rider'&&e.hostile&&!e.dead&&Math.hypot(e.pos.x-w.pos.x,e.pos.z-w.pos.z)<7) thr++; if(thr){ v*=0.5; w.hp-=dt*6.5*Math.min(thr,3); w.hit=(w.hit||0)-dt; if(w.hit<=0){ w.hit=1.1; noise(0.15,300,1200,1,0.2); sparkBurst(w.pos.x,groundH(w.pos.x,w.pos.z)+1.8,w.pos.z,6,1,0.5,0.2,3); } if(w.hp<=0){ loseWagon(w); continue; } }
    w.sp=lerp(w.sp,v,Math.min(1,dt*1.5)); w.pos.z+=w.sp*dt; w.pos.x=trailX(w.pos.z);
    const x=w.pos.x, z=w.pos.z, x2=trailX(z+5.1), f=Math.atan2(x2-x,5.1), fx=Math.sin(f), fz=Math.cos(f), h1=groundH(x-fx*1.1,z-fz*1.1), h2=groundH(x+fx*1.1,z+fz*1.1); w.g.position.set(x,(h1+h2)/2,z); w.g.rotation.set(-Math.atan2(h2-h1,2.2),f,Math.sin(G.clock*3+w.i)*0.012*w.sp,'YXZ');
    w.ox.forEach((o,k)=>{ const s=k?1:-1; o.pos.x=x+fx*5.1+fz*s*YK.gap; o.pos.z=z+fz*5.1-fx*s*YK.gap; o.facing=f; o.sp=w.sp; }); { const X=x+fx*5.1, Z=z+fz*5.1; w.yk.position.set(X,groundH(X,Z),Z); w.yk.rotation.y=f; }
    if(!w.man.dead){ w.man.pos.x=x+fx*3+fz*2.2; w.man.pos.z=z+fz*3-fx*2.2; w.man.facing=f; } if(w.sp>0.5&&Math.abs(z-FORD.z)<9&&Math.random()<dt*5) splash(w.pos,3);
    if(z>FORD.z+26){ w.home=true; w.ox.forEach(o=>{ o.sp=0; }); toast('Віз на нашому березі: '+W.filter(q=>q.home).length); } }
  for(const e of STP.van){ if(e.dead||!e.wagRider||e.state!=='hunt') continue; if(Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<13||e.hp<e.maxHp) e.state='chase'; e.huntList=e.huntList.filter(w=>!w.dead&&!w.home); if(!e.huntList.length) e.state='chase'; }
  const left=W.filter(w=>!w.dead&&!w.home); if(left.length) objTarget={x:left[left.length-1].pos.x,z:left[left.length-1].pos.z}; else if(STP.stage==='wagons') wagonsEnd(); }
function wagonsEnd(){ STP.stage='after'; const n=STP.wag.filter(w=>w.home).length; (DEEDS.o||(DEEDS.o={})).wagons=n; setOpt('wag',n?'done':'fail'); addWill(3+n*3,'прикрив переправу'); hitRes('morale',4+n*3); for(const e of STP.van) if(!e.dead) e.state='flee'; setObjective('Переправу закінчено',null); writeSave();
  sayAll([['Жінка на возі',n===4?LINE('steppe.zhinka-na-vozi.03'):n?LINE('steppe.zhinka-na-vozi.04'):LINE('steppe.zhinka-na-vozi.05'),4],['Аргіс',LINE('steppe.arhis.02'),3.6]],()=>{ setTimeout(()=>toGifts(),900); }); }
function clearFord(){ for(const w of STP.wag){ scene.remove(w.g); scene.remove(w.yk); if(w.fire){ scene.remove(w.fire.g); const i=fires.indexOf(w.fire); if(i>=0) fires.splice(i,1); } for(const o of w.ox){ scene.remove(o.g); const i=OXEN.indexOf(o); if(i>=0) OXEN.splice(i,1); } if(ents.includes(w.man)) removeEnt(w.man); } STP.wag=[]; for(const e of STP.van) if(ents.includes(e)) removeEnt(e); STP.van=[]; if(STP.man&&ents.includes(STP.man)) removeEnt(STP.man); STP.man=null; }
function toGifts(){ if(STP.stage!=='after') return; STP.stage='gifts'; fade(()=>{ clearFord(); objOnly(); const go=()=>{ codexOpen('gifts'); codexOpen('danube'); startBridge(); }; const nx=()=>{ if(GIFTS.done) go(); else try{ giftsScene(go); }catch(err){ console.error(err); GIFTS.done=true; G.cine=null; go(); } }; if(NET.on) nx(); else startField(nx); }); }

/* ---------- 4. the bridge over the Danube ---------- */
const BRG={x:150,built:false,span:[],men:{}};
function buildBridge(){ if(BRG.built) return; BRG.built=true; const x=BRG.x, zc=riverZ(x), g=new T3.Group(), wood=mat('#6a4a2c'), dark=mat('#3e2a1a'), plank=mat('#8a6a42'); BRG.g=g; BRG.z=zc; const box=(w,h,d,m,px,py,pz,par)=>{ const o=new T3.Mesh(new T3.BoxGeometry(w,h,d),m); o.position.set(px,py,pz); o.castShadow=o.receiveShadow=true; (par||g).add(o); return o; };
  const hull=new T3.SphereGeometry(1,12,8,0,TAU,Math.PI/2,Math.PI/2); hull.scale(4.6,1.15,1.15);
  for(let i=0;i<6;i++){ const s=new T3.Group(), z=zc-11+i*4.2; s.position.set(x,0,z); const b=new T3.Mesh(hull,dark.clone()); b.material.side=T3.DoubleSide; b.position.y=WATER_Y+0.75; b.castShadow=true; s.add(b); for(const e of [-1,1]) box(0.16,1.5,0.16,wood,e*4.4,WATER_Y+1.3,0,s); box(9.1,0.12,0.2,wood,0,WATER_Y+0.78,1.05,s); box(9.1,0.12,0.2,wood,0,WATER_Y+0.78,-1.05,s);
    for(let k=0;k<7;k++) box(4.4+(k%3)*0.14,0.09,0.54,k%2?plank:wood,0,WATER_Y+1.02,-1.8+k*0.6,s); for(const e of [-1,1]){ box(0.09,0.09,4.2,dark,e*2.2,WATER_Y+1.95,0,s); box(0.1,1,0.1,wood,e*2.2,WATER_Y+1.5,0,s); } g.add(s); BRG.span.push(s); }
  for(const e of [-1,1]){ const px=x+e*3.1, pz=zc-14, y=groundH(px,pz); box(0.45,5.2,0.45,wood,px,y+2.4,pz); box(0.05,1.7,0.95,mat(e<0?'#30508f':'#e8dcc0'),px,y+4.1,pz+0.6); }
  box(7.2,0.4,0.4,wood,x,groundH(x,zc-14)+4.7,zc-14); box(4.6,0.12,3.2,plank,x,groundH(x,zc-13)+0.12,zc-12.6);
  for(let i=-3;i<=3;i++) for(let j=-4;j<=1;j++){ const k=bIdx(x+i*4,zc-16+j*4); if(k>=0&&k<BURN.nx*(BURN.nz-1)&&Math.hypot(i,j+1)<3.6) BURN.data[k*4+2]=255; } BURN.tex.needsUpdate=true;
  scene.add(g); for(const e of [-1,1]) obstacles.push({x:x+e*3.1,z:zc-14,r:0.6}); obstacles.push({x,z:zc-11,r:2.6,brg:true});
  tent(x-13,zc-19,'#e8dcc0','#30508f'); tent(x+13,zc-20,'#e8dcc0','#8a3a2a'); addFire(x+6.5,zc-19,0.4,{small:true,light:true}); BRG.at={x,z:zc-17};
  const man=(k,dx,dz,look,who,o)=>{ const e=mkEnt('npc',x+dx,zc+dz,Math.PI,Object.assign({look,who},o||{})); BRG.men[k]=e; return e; };
  man('milt',-1.4,-16.8,{tunic:'#e8e0cc',pants:'#8a6a4a',skin:'#d9a27a',hat:'wrap',hatC:'#8a3a2a',belt:'#c9a227',beard:'#3a2414'},'Мілтіад'); man('hist',1.5,-16.6,{tunic:'#5a3a6a',pants:'#4a3d30',skin:'#d0a07c',hat:'wrap',hatC:'#e0c060',belt:'#e0b04a',beard:'#8a8478'},'Гістіей');
  for(const s of [-1,1]){ const e=man('g'+s,s*4.6,-15.6,{greek:true,tunic:'#8a4a36',pants:'#8a7a5a',skin:'#d9a27a',hat:'wrap',hatC:'#9a8a5a',belt:'#6a4426',beard:'#3a2414'},null); e.h.handR.add(weaponSpear(2.2,'#b9bec2')); } }
function startBridge(){ STP.stage='danube'; G.phase='danube'; fadeEl.style.opacity=1; buildBridge(); G.dayT=0.68; TOD.cur=0.68; TOD.target=0.68; const x=BRG.x, z=BRG.z-46; P.hp=100; P.fear=0; P.speed=0; P.dead=false; if(!P.mounted){ P.pos.set(x,0,z); HS.pos.set(x+2,0,z); mountHorse(); } P.pos.set(x,groundH(x,z),z); HS.pos.copy(P.pos); P.heading=0; CAM.yaw=0; G.checkpoint={x,z}; squadFollow(); G.squad.forEach((e,i)=>{ e.pos.set(x-6+i*4,groundH(x-6+i*4,z-6),z-6); e.facing=0; });
  if(DEEDS.fire==='saved'){ const e=mkEnt('npc',x-3.4,BRG.z-20.5,0.4,{look:{tunic:'#d8c7a3',pants:'#7a6a4a',skin:'#d9a27a',hat:'wrap',hatC:'#8a9ab0',belt:'#30508f',beard:'#4a3020'},who:'Лісій'}); BRG.men.lis=e; }
  setTimeout(()=>{ fadeEl.style.opacity=0; },500); setObjective('Говори з іонійцями біля мосту',BRG.at); writeSave();
  const z0=BRG.z; playScene([{d:5.4,p:[[x-34,13,z0-16],[x-24,8,z0-22]],l:[[x,1,z0],[x,1,z0-6]],say:[['Літопис',LINE('steppe.litopys.02'),5.2]]},
    {d:4.2,p:[[x+5,1.8,z0-24],[x+3,1.8,z0-22]],l:[[x-1,1.5,z0-16.7],[x,1.5,z0-16.7]],say:[['Табіт',LINE('steppe.tabit.02'),4]].filter(l=>sqHas(l[0]))}],
    ()=>{ banner('Дунай','Міст, який Дарій лишив іонійцям',4.2); }); }
function bridgeTalk(){ const M=BRG.men, kn=DEEDS.asked==='king', lis=!!M.lis; if(STP.asked) return; STP.asked=true; if(P.mounted&&P.speed>2) P.speed=0;
  speak(M.hist,[['Гістіей',LINE('steppe.histiei.01'),4.2],['Мілтіад',LINE('steppe.miltiad.01'),3.6]],()=>{
    const go=(k,arr)=>()=>{ deed('bridge',k); speak(M.milt,arr,council); };
    ask({e:M.milt,who:'Мілтіад',text:LINE('steppe.miltiad.02'),opts:[
      {t:LINE('steppe.arhis.03'),s:'Говорити про волю',go:go('freedom',[['Мілтіад',LINE('steppe.miltiad.03'),3.4]])},
      {t:LINE('steppe.arhis.04'),s:'Погрожувати',go:go('threat',[['Мілтіад',LINE('steppe.miltiad.04'),3.4]])},
      lis?{t:LINE('steppe.arhis.05'),s:'За тебе скаже врятований',go:go('witness',[['Лісій',LINE('steppe.lisii.02'),5]])}
        :kn?{t:LINE('steppe.arhis.06'),s:'Ти знаєш про шістдесят вузлів від полоненого',go:go('knots',[['Мілтіад',LINE('steppe.miltiad.05'),4]])}
        :{t:LINE('steppe.arhis.07'),s:'Говорити просто',go:go('peace',[['Мілтіад',LINE('steppe.miltiad.06'),3.2]])}]}); }); }
function council(){ const M=BRG.men; speak(M.hist,[['Мілтіад',LINE('steppe.miltiad.07'),4.4],['Гістіей',LINE('steppe.histiei.02'),5],['Гістіей',LINE('steppe.histiei.03'),4.6]],()=>{ STP.cutT=0.01; setObjective('Іонійці розбирають міст',BRG.at); }); }
function cutTick(dt){ if(!STP.cutT) return; const was=STP.cutT; STP.cutT+=dt; const n=STP.watch==='cut'?3:1; BRG.span.forEach((s,i)=>{ if(i<n){ const k=clamp((STP.cutT-i*1.2)/3,0,1); s.position.x=BRG.x-k*k*16; s.rotation.y=k*0.5; } }); if(was<3.4&&STP.cutT>=3.4&&!STP.second){ STP.second=true; askTrust(); } }
function askTrust(){ const M=BRG.men, fin=(k,arr)=>()=>{ deed('watch',k); STP.watch=k; if(k==='cut') STP.cutT=0.01; speak(M.milt,arr,endSteppe); };
  sayAll([['Борт',LINE('steppe.bort.03'),3.4]],()=>ask({e:M.hist,who:'Гістіей',text:LINE('steppe.histiei.04'),opts:[
    {t:LINE('steppe.arhis.08'),s:'Повірити й вести загін назустріч Дарієві',go:fin('believed',[['Мілтіад',LINE('steppe.miltiad.08'),4.4]])},
    {t:LINE('steppe.arhis.09'),s:'Лишити дозорного біля мосту',go:fin('watched',[['Гістіей',LINE('steppe.histiei.05'),3.2]])},
    {t:LINE('steppe.arhis.10'),s:'Не лишати їм вибору',go:fin('cut',[['Мілтіад',LINE('steppe.miltiad.09'),3.4]])}]})); }
function endSteppe(){ if(STP.stage==='end') return; STP.stage='end'; addWill(8,'говорив за весь степ'); hitRes('morale',6); setObjective('Степ зробив своє',null);
  sayAll([['Аргіс',LINE('steppe.arhis.11'),3.6]],()=>fade(finale)); }
/* the last scene: the king's host crosses back at night, and the Scythians watch it go */
function finale(){ G.dayT=0.8; TOD.cur=0.8; TOD.target=0.8; const x=BRG.x, z=BRG.z, cut=STP.watch==='cut'; STP.cutT=0; BRG.span.forEach(s=>{ s.position.x=BRG.x; s.rotation.y=0; }); if(cut) BRG.span[2].position.x-=5; for(const k in BRG.men) if(k!=='milt'&&ents.includes(BRG.men[k])) removeEnt(BRG.men[k]);
  const host=[]; for(let i=0;i<9;i++){ const s=i%2?0.8:-0.8, z1=z-1-i*2.2, e=mkEnt('npc',x+s,z1,0,{look:Object.assign({},PERS_LOOK,{tunic:['#7a1f2a','#30508f','#5a4a2a'][i%3]}),job:'walk',path:[{x:x+s,z:z+40}],spd:1.5}); if(i%3===0) e.h.handL.add(torch()); host.push(e); }
  if(P.mounted) dismountHorse(); P.pos.set(x-25,groundH(x-25,z-33),z-33); HS.pos.set(x-28,groundH(x-28,z-36),z-36); P.heading=1.05; G.squad.forEach((e,i)=>{ e.mode='hold'; e.ord='wait'; e.hold={x:x-29-i*3,z:z-30-i*1.5}; e.holdFace=1.05; e.pos.set(e.hold.x,0,e.hold.z); e.facing=1.05; });
  const T={believed:LINE('steppe.litopys.03'),watched:LINE('steppe.litopys.04'),cut:LINE('steppe.litopys.05')};
  const step=()=>{ for(const e of host){ e.pos.x=x+(e.pos.x>x?0.8:-0.8); e.pos.y=e.root.position.y=Math.max(groundH(e.pos.x,e.pos.z),Math.abs(e.pos.z-z)<13.5?WATER_Y+1.07:-9); e.root.position.x=e.pos.x; } };
  for(let i=obstacles.length-1;i>=0;i--) if(obstacles[i].brg) obstacles.splice(i,1);
  playScene([{d:7.5,each:step,p:[[x+17,3.6,z-15],[x+13,2.4,z-6]],l:[[x,1.2,z-6],[x,1.4,z+1]],say:[['Літопис',T[STP.watch]||T.believed,7]]}],()=>remBridge(()=>playScene([
    {d:5.4,each:step,p:[[x-22.2,1.85,z-31.6],[x-22.7,1.8,z-31.9]],l:[[x-25,1.55,z-33],[x-25,1.55,z-33]],say:[['Аргіс',LINE('steppe.arhis.12'),5.4]]},
    {d:5,each:step,p:[[x-30,4,z-37],[x-34,9,z-42]],l:[[x-10,1.6,z-16],[x-4,1.2,z-8]]}],
    ()=>{ for(const e of host) if(ents.includes(e)) removeEnt(e); STP.done=true; STP.on=false; G.phase='end'; showWin(); }))); }

/* ---------- joints with the rest of the game ---------- */
{ const _bw=FEAT.beforeWin; FEAT.beforeWin=function(){ if(G.freeRoam||NET.on||STP.done) return _bw(); if(STP.on) return true; startSteppe(); return true; }; }
{ const _tm=takeMate; takeMate=function(e){ if(!STP.on){ _tm(e); return; } if(e.body){ removeEnt(e.body); e.body=null; } e.h.root.visible=true; e.hpS=30; e.ord='follow'; e.mode='follow'; e.sinceHit=0; toast(e.who+' сам піднявся в сідло'); }; }
{ const _in=FEAT.inter; FEAT.inter=function(list){ _in(list); if(!STP.on||G.talk||sayDone&&STP.stage==='danube') return;
    if(STP.stage==='burn') for(const s of FSPOT) if(!s.lit) list.push({x:s.x,z:s.z,r:6.5,label:'Підпалити траву',go:()=>lightSpot(s)});
    const k=STP.man; if(STP.stage==='flee'&&k&&!k.riding) list.push({x:k.pos.x,z:k.pos.z,r:7,label:'Забрати чужинця на коня',go:takeMan});
    if(STP.stage==='wagons') for(const w of STP.wag) if(w.stuck===1&&!w.dead) list.push({x:w.pos.x,z:w.pos.z,r:6.5,label:'Виштовхати воза',hold:1.6,go:()=>pushWagon(w)});
    if(STP.stage==='danube'&&!STP.asked) list.push({x:BRG.at.x,z:BRG.at.z,r:9,label:'Говорити з іонійцями',go:bridgeTalk}); }; }
{ const _sm=FEAT.sideMarks; FEAT.sideMarks=function(list){ if(STP.on) list.length=0; else { _sm(list); return; } if(STP.stage==='burn') for(const s of FSPOT) if(!s.lit) list.push({x:s.x,z:s.z,label:'Суха трава',h:2}); const k=STP.man; if(STP.stage==='flee'&&k&&!k.riding) list.push({x:k.pos.x,z:k.pos.z,label:'Крик про допомогу',h:3}); if(STP.stage==='wagons') for(const w of STP.wag) if(!w.dead&&!w.home&&(w.stuck===1||w.hp<70)) list.push({x:w.pos.x,z:w.pos.z,label:w.stuck===1?'Віз загруз':'Віз під ударом '+Math.round(w.hp)+'%',h:4}); }; }
let stSaveT=0;
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); if(G.state!=='play'&&G.state!=='choice') return; burnTick(SCN.on&&STP.stage==='flee'?real*0.35:real); flamesDraw(real); if(G.state!=='play'||!STP.on) return; const dt=real*(G.slow>0?0.4:1); if(!SCN.on) fireHurts(dt);
    if(STP.stage==='burn'){ STP.t+=dt; vanTick(dt); if(STP.t>75&&STP.lit>=2&&STP.lit<5){ setOpt('van','fail'); wallUp(); } }
    else if(STP.stage==='flee'&&!SCN.on) fleeTick(dt); else if(STP.stage==='wagons') wagonsTick(SCN.on?dt*0.6:dt); cutTick(dt); }; }
{ const _cc=curChapter; curChapter=function(){ return STP.on?'steppe':_cc(); }; }
{ const _rn=rememberNow; rememberNow=function(){ _rn(); if(DEEDS.o&&!NET.on&&G.phase!=='free') DEEDS.o.res=[R.food,R.water,R.horses,R.morale].map(Math.round); }; }
{ const _as=applySave; applySave=function(s){ if(s.ch!=='steppe'){ _as(s); return; } _as(Object.assign({},s,{ch:'kurgan'})); const o=DEEDS.o||{}; G.choice={killed:0,freed:1,message:2}[DEEDS.prisoner]??G.choice; if(DEEDS.arshama){ G.duel='won'; G.champBlade=true; } if(o.herd) G.herd=o.herd; if(o.ref) J.ref=o.ref; if(o.well) G.well=true; if(o.plan!=null) PLAN.k=o.plan; if(o.night){ G.nightDone=true; G.nightHorses=o.night; NIGHT.alarmed=!o.quiet; } if(o.res) [R.food,R.water,R.horses,R.morale]=o.res; J.dozorDone=J.tarpDone=true; G.hunters=G.hunters||3; for(const e of ents.slice()) if(e.kind==='rider'&&e.hostile&&!e.camp) removeEnt(e); startSteppe(); }; }
/* the chapter comes by itself after the night raid; ?chapter=steppe is only a short cut for testing */
if(/[?&]chapter=steppe/.test(location.search)){ const box=document.querySelector('#title .actions'), sb=document.querySelector('#startBtn'), b=document.createElement('button'); b.className='btn ghost'; b.type='button'; b.textContent='Перевірка: Випалений степ'; box.appendChild(b); b.addEventListener('click',()=>{ sb.click(); setTimeout(()=>{ try{ applySave(Object.assign({will:55,won:{}},LOADED||{},{ch:'steppe'})); }catch(err){ console.error(err); } },60); }); }
CODEX.push({id:'danube',t:'Міст на Дунаї',s:'Геродот, IV.97–98, 133–142',x:'Дарій перейшов Істр, тобто Дунай, мостом із човнів і лишив стерегти його іонійців. Він дав їм ремінь із шістдесятьма вузлами: щодня розв\'язувати один, а коли вузли скінчаться, пливти додому. Скіфи приїхали до мосту раніше за нього й просили розібрати переправу. Мілтіад радив послухати їх і звільнити Іонію, але Гістіей з Мілета нагадав, що тирани тримаються при владі лише завдяки Дарієві. Іонійці розібрали міст на відстань польоту стріли, щоб скіфи повірили, а коли Дарій повернувся, навели його знову. Скіфи потім казали, що іонійці найгірші з вільних людей і найвірніші з рабів.'});
{ const _lg=FEAT.legacy; FEAT.legacy=function(L){ _lg(L); if(!STP.done) return; const o=DEEDS.o||{}, d=DEEDS; L.push('Степ від кургану до ріки став попелом, і персам не було чим годувати коней.'); if(o.wagons!=null) L.push(o.wagons===4?'Усі чотири вози роду перейшли брід.':o.wagons?'Через брід перейшло возів: '+o.wagons+' з 4.':'Вози роду лишилися за рікою, але люди врятувалися.');
    L.push(d.fire==='saved'?'Іонієць Лісій, якого Аргіс вивіз із вогню, більше не служив персам.':'У вогні лишився чужинець, чийого імені Аргіс так і не дізнався.');
    if(d.watch) L.push(d.watch==='believed'?'Аргіс повірив іонійцям. Вони навели міст знову, і Дарій утік за Дунай.':d.watch==='watched'?'Дозорний бачив, як іонійці вночі навели міст. Дарій утік, але скіфи знали ціну їхнього слова.':'Скіфи розібрали ще два прольоти. Дарієві довелося чекати на переправу цілу ніч, під стрілами.'); }; }
{ const _fa=floorAt; floorAt=function(x,z){ const h=_fa(x,z); return BRG.built&&Math.abs(x-BRG.x)<2.5&&Math.abs(z-BRG.z)<13?Math.max(h,WATER_Y+1.07):h; }; }
Object.assign(RECALL,{
  'Коваль':()=>did().wagons===4?[LINE('steppe.koval.01'),LINE('steppe.arhis.13')]:did().wagons!=null?[LINE('steppe.koval.02'),LINE('steppe.arhis.14')]:null,
  'Молода мати':()=>did().wagons!=null?[LINE('steppe.moloda-maty.01'),LINE('steppe.arhis.15')]:null,
  'Дружина Спаргапіса':()=>DEEDS.fire==='saved'?[LINE('steppe.druzhyna-sparhapisa.01'),LINE('steppe.arhis.16')]:null,
  'Охоронець':()=>DEEDS.watch?[LINE('steppe.okhoronets.01'),LINE('steppe.arhis.17')]:null });
FEAT.steppe=STP;
