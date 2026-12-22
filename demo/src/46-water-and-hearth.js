/* ======================================================================
   46. WATER AND HEARTH: the river takes its colour from its depth and from the sky, with foam along the banks and
       riffles over the ford; inside a yurt the light is that of a hearth and a smoke hole, not one orange wash
   ====================================================================== */
const WATER_U={uWT:{value:0},uSkyC:{value:new T3.Color('#9fb0c0')},uDay:{value:1}};
if(RIVER){ const m=RIVER.mesh.material; m.roughness=0.24; m.metalness=0; m.opacity=1; m.envMapIntensity=0.35; m.normalScale.set(0.5,0.5); m._keep=true;
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,WATER_U);
    sh.vertexShader='attribute float aDep; varying float vDep; varying vec2 vFlow;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vDep=aDep; vFlow=position.xz;');
    sh.fragmentShader='varying float vDep; varying vec2 vFlow; uniform float uWT; uniform vec3 uSkyC; uniform float uDay;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`#include <opaque_fragment>
      { float n1=texture2D(normalMap,vec2(vFlow.x*.045-uWT*.05,vFlow.y*.16)).r, n2=texture2D(normalMap,vec2(vFlow.x*.13-uWT*.11,vFlow.y*.31+uWT*.02)).g, n=n1*.55+n2*.45;
        float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,uSkyC*(.72+.5*(n-.5)),.08+.5*fr*smoothstep(.0,.5,vDep));
        float edge=1.-smoothstep(.0,.16+.1*sin(uWT*.9+vFlow.x*.35)+.14*(n-.5),vDep);
        float riff=smoothstep(.56,.66,n)*smoothstep(.7,.3,vDep)*smoothstep(.02,.14,vDep);
        float foam=clamp(edge*smoothstep(.42,.6,n)*.85+riff*.55,0.,1.);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.86,.9,.88)*(.12+.88*uDay),foam);
        gl_FragColor.a=max(mix(.38,.95,smoothstep(.0,1.3,vDep)),foam*.8)*smoothstep(-.03,.03,vDep); }`); };
  m.customProgramCacheKey=()=>'river46'; m.needsUpdate=true; }

// one set of light for the house nearest to the camera: a pale shaft from the smoke hole, its spot on the carpet, shade along the walls
const HEARTH=(()=>{ const g=new T3.Group(); g.visible=false;
  const beamT=canvasTex(8,128,(c,w,h)=>{ const q=c.createLinearGradient(0,0,0,h); q.addColorStop(0,'rgba(255,255,255,.95)'); q.addColorStop(0.7,'rgba(255,255,255,.35)'); q.addColorStop(1,'rgba(255,255,255,0)'); c.clearRect(0,0,w,h); c.fillStyle=q; c.fillRect(0,0,w,h); });
  const spotT=canvasTex(128,128,(c,w,h)=>{ const q=c.createRadialGradient(64,64,4,64,64,62); q.addColorStop(0,'rgba(255,255,255,1)'); q.addColorStop(0.55,'rgba(255,255,255,.5)'); q.addColorStop(1,'rgba(255,255,255,0)'); c.clearRect(0,0,w,h); c.fillStyle=q; c.fillRect(0,0,w,h); });
  const shadeT=canvasTex(256,256,(c,w,h)=>{ const q=c.createRadialGradient(128,128,40,128,128,127); q.addColorStop(0,'rgba(18,8,4,0)'); q.addColorStop(0.55,'rgba(18,8,4,.16)'); q.addColorStop(1,'rgba(18,8,4,.78)'); c.clearRect(0,0,w,h); c.fillStyle=q; c.fillRect(0,0,w,h); });
  const wallT=canvasTex(4,128,(c,w,h)=>{ const q=c.createLinearGradient(0,0,0,h); q.addColorStop(0,'rgba(18,8,4,0)'); q.addColorStop(1,'rgba(18,8,4,.6)'); c.clearRect(0,0,w,h); c.fillStyle=q; c.fillRect(0,0,w,h); });
  const add=(t,o)=>new T3.MeshBasicMaterial(Object.assign({map:t,transparent:true,depthWrite:false,fog:false,blending:T3.AdditiveBlending,side:T3.DoubleSide,color:'#cfdcea'},o||{}));
  const beams=[0.55,0.85].map(r=>{ const b=new T3.Mesh(new T3.CylinderGeometry(r*0.75,r*1.5,1,20,1,true),add(beamT)); b.renderOrder=4; g.add(b); return b; });
  const spot=new T3.Mesh(new T3.PlaneGeometry(4.2,4.2).rotateX(-Math.PI/2),add(spotT)); spot.position.y=0.05; spot.renderOrder=2; g.add(spot);
  const shade=new T3.Mesh(new T3.CircleGeometry(Y_WALL-0.22,40).rotateX(-Math.PI/2),add(shadeT,{blending:T3.NormalBlending,color:'#ffffff',side:T3.FrontSide})); shade.position.y=0.035; shade.renderOrder=1; g.add(shade);
  for(const o of g.children) o.userData.landmark=true; scene.add(g); return {g,beams,spot,shade,wallT,Y:null,near:0}; })();
function hearthTick(real){ let best=null, bd=26; for(const Y of YURTS){ const d=Math.hypot(Y.x-camera.position.x,Y.z-camera.position.z); if(d<bd){ bd=d; best=Y; } }
  if(best!==HEARTH.Y){ HEARTH.Y=best; HEARTH.g.visible=!!best; if(best){ HEARTH.g.position.set(best.x,best.top,best.z); const H=Math.max(2,best.crownY-best.top-0.15); for(const b of HEARTH.beams){ b.scale.y=H; b.position.y=H/2+0.05; } } }
  if(!best) return; const S=todSample(TOD.cur), day=1-S.night; HEARTH.beams.forEach((b,i)=>{ b.material.opacity=(0.03+0.13*day)*(i?0.6:1)*(1+0.06*Math.sin(G.clock*0.7+i)); }); HEARTH.spot.material.opacity=0.08+0.34*day; HEARTH.shade.material.opacity=0.8+0.2*S.night; }
/* the hearth's own lamp was a strong orange that dyed felt, curtains and carpet alike */
for(const L of (typeof LMGR!=='undefined'?LMGR.virt:[])) for(const Y of YURTS) if(Math.hypot(L.position.x-Y.x,L.position.z-Y.z)<2&&L.position.y>Y.top+0.6&&L.position.y<Y.top+2){ L.color.set('#ffc48e'); L.intensity*=0.8; }
{ const _p=FEAT.post; const sc=new T3.Color(); FEAT.post=function(real){ _p(real); WATER_U.uWT.value=G.clock; const S=todSample(TOD.cur); sc.copy(S.mid).lerp(S.hor,0.35); WATER_U.uSkyC.value.copy(sc); WATER_U.uDay.value=1-0.85*S.night; hearthTick(real); smokeNight(S); }; }
/* smoke and dust are not lit by anything, so at night they glowed white */
function smokeNight(S){ const k=1-0.72*S.night; if(smoke.mat) smoke.mat.color.setScalar(k); if(typeof dust!=='undefined'&&dust.mat) dust.mat.color.setScalar(k); }
