/* ================= The horse: models/horse.glb as rebuilt by tools/look/horse.py =================
   One body for every horse in the game; the coat is painted by the shader from the zones stored in the model (dark points on the legs and along
   the back, a pale belly, hollows), the fur, the locks of the mane and the dapples come from textures/fur.webp (drawn by tools/look/fur.py).
   A horse is one mesh for the body, one for the hair and one for the harness; from afar the body changes to a simpler one. */
const HORSE2=(()=>{ if(!SKEL) return null; const r={}; SK.horse.traverse(o=>{ if(o.isSkinnedMesh&&/^(body|bodyLo|hair|tack)$/.test(o.name)) r[o.name]=o; }); return r.body&&r.bodyLo&&r.hair&&r.tack&&r.body.geometry.attributes._zone?r:null; })();
const FUR={value:null}, HORSE_CLOTHS=new Map(), HORSE_LOD={n:0};
if(HORSE2){ const px=new T3.DataTexture(new Uint8Array([128,255,128,255]),1,1,T3.RGBAFormat); px.needsUpdate=true; FUR.value=px; new T3.TextureLoader().load('textures/fur.webp',t=>{ t.wrapS=t.wrapT=T3.RepeatWrapping; t.anisotropy=4; FUR.value=t; }); }
const HORSE_VS='attribute vec4 _zone; varying vec4 vZ; varying vec2 vHU;\n';
// a soft shine that follows the sun and vanishes in the shade; works in the plain diffuse shader too
/* below the ultra level there is no light from the sky picture, and a dark coat in the shade went black: the soft light counts for more there */
const HORSE_LIFT={value:1};
const horseShine=(k,pw)=>`#include <lights_fragment_end>
 reflectedLight.indirectDiffuse*=uHL;
  #if NUM_DIR_LIGHTS>0
  { vec3 L=directionalLights[0].direction, H=normalize(L+normalize(vViewPosition)); float nl=max(dot(normal,L),0.0), lit=clamp(reflectedLight.directDiffuse.g/(diffuseColor.g*directionalLights[0].color.g*nl*0.3183+1e-4),0.0,1.0); reflectedLight.directDiffuse+=directionalLights[0].color*nl*lit*pow(max(dot(normal,H),0.0),${pw})*(${k}); }
  #endif`;
/* no hair is paper-white in the sun of the steppe: pale coats are held at a dusty cream, pale manes at a warm grey */
const hairTone=(hex,top)=>{ const c=new T3.Color(hex), l=c.r*0.3+c.g*0.59+c.b*0.11; if(l>top*0.6){ const t=top*(1-0.4*Math.exp(-(l-top*0.6)/(top*0.4))); c.multiplyScalar(t/l); c.g*=0.965; c.b*=0.86; } return c; };
function horseCoat(coat,mane){ const c=hairTone(coat,0.27), g=c.r*0.3+c.g*0.59+c.b*0.11, hsl=c.getHSL({h:0,s:0,l:0},T3.SRGBColorSpace), pale=smooth(0.45,0.7,hsl.l); c.lerp(new T3.Color(g,g,g),0.12).multiplyScalar(0.82);
  const m=new T3.MeshStandardMaterial({color:c,roughness:0.95,name:'coat'}), U={uFur:FUR,uMane:{value:hairTone(mane,0.13)},uPts:{value:pale>0.5&&hsl.s<0.3?0.25:0.88},uDap:{value:hsl.s<0.3&&hsl.l>0.3?0.55:0.22}}; m.userData.mane=U.uMane; m.userData.dap=U.uDap;
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,U); sh.uniforms.uHL=HORSE_LIFT; sh.vertexShader=HORSE_VS+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vZ=_zone; vHU=uv;');
    sh.fragmentShader='uniform float uHL; uniform sampler2D uFur; uniform vec3 uMane; uniform float uPts,uDap; varying vec4 vZ; varying vec2 vHU; float hSh=0.0;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { float id=floor(vZ.a*8.0+0.5); vec3 f=texture2D(uFur,vHU*vec2(1.5,2.2)).rgb, c=diffuseColor.rgb; float dap=texture2D(uFur,vHU*0.6).b-0.5;
        if(id<0.5||id>4.5){ float lum=dot(c,vec3(0.3,0.59,0.11)); c*=1.0+dap*uDap*2.0*(1.0-vZ.r); c=mix(c,mix(c*1.35,vec3(1.12,1.0,0.82)*(lum*1.3+0.05),0.45),vZ.g*0.75); c=mix(c,uMane*0.9+c*0.10,vZ.r*uPts); if(id>4.5) c=mix(c,vec3(0.030,0.024,0.022)+c*0.25,0.8); c*=0.72+0.56*f.r; hSh=0.35+0.9*f.r; }
        else if(id<1.5) c=uMane*(0.35+0.9*f.r); else if(id<2.5){ c=mix(vec3(0.060,0.048,0.036),vec3(0.13,0.10,0.07),f.b); hSh=0.8; } else { c=vec3(0.012,0.007,0.005); hSh=6.0; }
        diffuseColor.rgb=c*mix(0.42,1.0,vZ.b); }`).replace('#include <lights_fragment_end>',horseShine('(diffuseColor.rgb*0.5+0.02)*hSh','14.0')); };
  m.customProgramCacheKey=()=>'horse|coat'; m.defines=Object.assign({},m.defines,{USE_UV:''}); return m; }
function horseHair(mane){ const m=new T3.MeshStandardMaterial({color:hairTone(mane,0.13),roughness:0.95,side:T3.DoubleSide,alphaTest:0.42,name:'mane'}), U={uFur:FUR,uWindT:WIND_T};
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,U); sh.uniforms.uHL=HORSE_LIFT; sh.vertexShader='uniform float uWindT;\n'+HORSE_VS+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vZ=_zone; vHU=uv; { float w=_zone.r*_zone.r, a=uWindT*2.1+position.y*240.0+position.z*90.0; transformed.x+=(sin(a)+0.5*sin(a*2.3+1.0))*0.00075*w; transformed.y+=(0.6+0.5*sin(a*0.7))*0.0009*w; }`);
    sh.fragmentShader='uniform float uHL; uniform sampler2D uFur; varying vec4 vZ; varying vec2 vHU;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { float s=texture2D(uFur,vHU).g; diffuseColor.a=clamp(s*1.6*(1.0-0.25*vZ.r),0.0,1.0); diffuseColor.rgb*=(0.30+0.95*s)*(0.75+0.55*vZ.r)*(vZ.g*1.05); diffuseColor.rgb+=vec3(0.030,0.022,0.016)*s*s*(uHL-1.0)*0.5; }`)
      .replace('#include <normal_fragment_begin>','float faceDirection=1.0; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>',horseShine('diffuseColor.rgb*0.9+0.012','22.0')); };
  m.customProgramCacheKey=()=>'horse|hair'; m.defines=Object.assign({},m.defines,{USE_UV:''}); return m; }
// harness: the felt cloth, the leather of the saddle, stitched straps and gold roundels share one picture
function horseTack(cloth){ const key=cloth||'#7a2c20'; if(HORSE_CLOTHS.has(key)) return HORSE_CLOTHS.get(key); const base=new T3.Color(key).lerp(new T3.Color('#4a2a1c'),0.35), css='#'+base.getHexString(), fr=animalFeltTex(css,'#c08a3a','#d9cbac').image;
  const map=canvasTex(1024,1024,(x,w,h)=>{ const Y=v=>h*(1-v); x.fillStyle=css; x.fillRect(0,0,w,h/2);
    // the cloth hangs over both sides: a frieze along each lower edge, lozenges between
    const lo=h*0.115; x.drawImage(fr,0,0,585,128,0,h/2-lo,w,lo); x.save(); x.translate(0,lo); x.scale(1,-1); x.drawImage(fr,0,0,585,128,0,0,w,lo); x.restore();
    for(let a=0;a<9;a++) for(let b=0;b<3;b++){ const X=(a+0.5)*w/9, YY=h/4+(b-1)*h*0.085; for(const [s,c] of [[34,'#1c0d08'],[29,'#c08a3a'],[19,css],[11,'#d9cbac']]){ x.fillStyle=c; x.beginPath(); x.moveTo(X-s,YY); x.lineTo(X,YY-s*0.9); x.lineTo(X+s,YY); x.lineTo(X,YY+s*0.9); x.fill(); } }
    x.fillStyle='#c08a3a'; x.fillRect(0,0,10,h/2); x.fillRect(w-10,0,10,h/2); x.fillStyle='#1c0d08'; x.fillRect(10,0,4,h/2); x.fillRect(w-14,0,4,h/2);
    // straps: dark leather with a stitch along each edge
    x.fillStyle='#4a2a1a'; x.fillRect(0,h/2,w,h/2); x.fillStyle='#3a2014'; x.fillRect(0,Y(0.485),w,Y(0.27)-Y(0.485)); x.strokeStyle='#b89a6c'; x.lineWidth=7; x.setLineDash([26,18]); for(const v of [0.43,0.32]){ x.beginPath(); x.moveTo(0,Y(v)); x.lineTo(w,Y(v)); x.stroke(); } x.setLineDash([]);
    // the cushions: red-brown leather with a seam
    x.fillStyle='#6a3522'; x.fillRect(0,Y(0.25),w/2,h*0.25); x.strokeStyle='#2a140c'; x.lineWidth=5; for(const v of [0.125]) { x.beginPath(); x.moveTo(0,Y(v)); x.lineTo(w/2,Y(v)); x.stroke(); } x.strokeStyle='#caa870'; x.lineWidth=3; x.setLineDash([12,9]); for(const v of [0.045,0.115,0.135,0.215]){ x.beginPath(); x.moveTo(0,Y(v)); x.lineTo(w/2,Y(v)); x.stroke(); } x.setLineDash([]);
    // roundels: beaten gold, a whirl of eagle heads
    const cx=w*0.75, cy=Y(0.125); x.save(); x.translate(cx,cy); x.scale(1,0.5); const g=x.createRadialGradient(-40,-40,10,0,0,200); g.addColorStop(0,'#ffe09a'); g.addColorStop(0.55,'#d09a3c'); g.addColorStop(1,'#8a5a1c'); x.fillStyle=g; x.fillRect(-250,-250,500,500); x.lineCap='round'; for(let i=0;i<7;i++){ x.rotate(TAU/7); x.strokeStyle='#6a4212'; x.lineWidth=17; x.beginPath(); x.moveTo(40,0); x.quadraticCurveTo(120,-10,150,60); x.quadraticCurveTo(150,100,112,92); x.stroke(); x.strokeStyle='#ffe3a0'; x.lineWidth=6; x.beginPath(); x.moveTo(42,-8); x.quadraticCurveTo(118,-20,152,50); x.stroke(); }
    x.fillStyle='#ffe3a0'; x.beginPath(); x.arc(0,0,34,0,TAU); x.fill(); x.strokeStyle='#7a5018'; x.lineWidth=9; x.beginPath(); x.arc(0,0,172,0,TAU); x.stroke(); x.restore(); });
  map.wrapS=T3.RepeatWrapping; const m=new T3.MeshStandardMaterial({map,roughness:0.95,side:T3.DoubleSide,name:'tack'}); m.onBeforeCompile=sh=>{ sh.uniforms.uHL=HORSE_LIFT; sh.fragmentShader='uniform float uHL;\n'+sh.fragmentShader.replace('#include <lights_fragment_end>',horseShine('vMapUv.y<0.25&&vMapUv.x>0.5?vec3(0.85,0.56,0.2):vMapUv.y<0.5?diffuseColor.rgb+0.03:vec3(0.0)','18.0')); }; m.customProgramCacheKey=()=>'horse|tack'; grainify(m,3,3); HORSE_CLOTHS.set(key,m); return m; }
/* the leap: the clip itself threw the body almost a metre up on top of the real height of the jump; less than half of that is enough */
if(HORSE2&&SK.horseClips.Gallop_Jump){ const c=SK.horseClips.Gallop_Jump, T=c.tracks.filter(t=>/position$/.test(t.name)), B=T.find(t=>/(^|[.\/])Body\.position$/.test(t.name)); if(B&&!c._low){ c._low=true; const bt=B.times.slice(), bz=Array.from(bt,(_,i)=>B.values[i*3+2]), z0=bz[0];
    const up=x=>{ let i=0; while(i<bt.length-2&&bt[i+1]<x) i++; const k=clamp((x-bt[i])/(bt[i+1]-bt[i]),0,1); return Math.max(0,lerp(bz[i],bz[i+1],k)-z0); };
    for(const t of T) if(t===B||/(^|[.\/])(IK|PoleTarget)/.test(t.name)) for(let i=0;i<t.times.length;i++) t.values[i*3+2]-=0.6*up(t.times[i]); } }
if(HORSE2) makeHorseSK=function(coat,mane,cloth){
  const root=new T3.Group(), rig=new T3.Group(), body=new T3.Group(); root.add(rig); rig.position.z=-0.8; rig.add(body); body.position.z=0.8;
  const model=T3.SkeletonUtils.clone(SK.horse); model.scale.setScalar(H_SCALE); body.add(model); const Q={}; model.traverse(o=>{ if(o.isSkinnedMesh) Q[o.name]=o; });
  for(const k of ['hair','tack']) Q[k].bind(Q.body.skeleton,Q[k].bindMatrix); Q.bodyLo.parent.remove(Q.bodyLo);   // one skeleton, computed once a frame
  Q.body.material=horseCoat(coat,mane); Q.hair.material=horseHair(mane); Q.tack.material=horseTack(cloth); Q.body.geometry=HORSE2.bodyLo.geometry; for(const k of ['body','hair','tack']){ Q[k].castShadow=k==='body'; Q[k].receiveShadow=k!=='hair'; Q[k].userData._keepSh=true; } Q.tack.visible=!!cloth;
  model.updateMatrixWorld(true); const torso=findBone(model,'Torso2')||findBone(model,'Torso'), saddle=new T3.Group(); body.add(saddle); let restY=0; if(torso){ torso.getWorldPosition(_wp); restY=_wp.y; }
  const mixer=new T3.AnimationMixer(model), play=makePlayer(mixer,SK.horseClips); play('Idle',0); const dummy=new T3.Object3D();
  return {root,rig,body,saddle,model,torso,restY,mixer,play,mats:[Q.body.material],flashC:new T3.Color(),phase:rand(0,6),skel:true,dead:false,cur:'Idle',_baked:true,Q,saddled:!!cloth,neck:dummy,head:dummy,tail:dummy,legs:[],knees:[]}; };
if(HORSE2){ const _an=animHorse, _sr=seatRider; seatRider=function(h,Hs){ Hs.saddled=true; return _sr(h,Hs); };
  animHorse=function(Hs,dt,speed,grazing){ _an(Hs,dt,speed,grazing); const Q=Hs.Q; if(!Q) return; const d=Math.hypot(Hs.root.matrixWorld.elements[12]-camera.position.x,Hs.root.matrixWorld.elements[14]-camera.position.z), L=typeof QUAL==='undefined'?2:QUAL.level, u=[1,2.2,5][TOP()];
    const g=d<(Hs===P.H?26:[20,15,10,6,4][L])*u?HORSE2.body.geometry:HORSE2.bodyLo.geometry; if(Q.body.geometry!==g) Q.body.geometry=g; Q.hair.visible=d<[90,70,50,36,26][L]*u; Q.tack.visible=Hs.saddled&&d<[80,60,45,34,26][L]*u; }; }
