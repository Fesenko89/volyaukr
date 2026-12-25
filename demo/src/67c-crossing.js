/* =====================================================================================================
   THE ROAD AND THE CROSSING (act I of the script, 1.2, 1.3 and 1.5):
   - Zarina by the last wagon milks a mare, Bort tightens a girth longer than he needs, and Argis gives his word
   - the night fire on the way: Tabit wants a tale of heroes
   - the Borysthenes on a raft over blown-up skins: Argis holds the steering oar, the stream carries the raft south,
     driftwood and sand bars lie in the way, haste wets the load, and one bundle has to be pulled back by hand
   - in the village: Bort and Lada by the bank, Toksaris and the ingot which is too clean
   What the load looks like on the far side (DEEDS.cargo) sets the price in the trade.
   ===================================================================================================== */
const XHP=Math.PI/2, XR={on:false,st:'',x:0,z:0,h:0,v:0,s:0,rock:0,wet:0,ph:0,tilt:0,g:new T3.Group(),logs:[],f:{},ev:null,cine:null,off:0,t:0,crew:false};
const xDone=()=>!!DEEDS.cargo, XLAND={x:0,z:237}, XSTART={x:-226,z:262}, XNIGHT={x:LND.x+110,z:-60}, ZAR={x:63,z:423}, HALFX=1.95, HALFZ=3.2, XDECK=0.3;
XLAND.x=shoreX(237)-3.8;
const xW=(lx,lz)=>{ const c=Math.cos(XR.h), s=Math.sin(XR.h); return {x:XR.x+lx*c+lz*s,z:XR.z-lx*s+lz*c}; };
const onRaft=(x,z)=>{ if(!XR.on) return false; const dx=x-XR.x, dz=z-XR.z, c=Math.cos(XR.h), s=Math.sin(XR.h); return Math.abs(dx*c-dz*s)<HALFX+0.15&&Math.abs(dx*s+dz*c)<HALFZ+0.2; };
{ const _f=floorAt; floorAt=function(x,z){ return onRaft(x,z)?XR.g.position.y+XDECK:_f(x,z); }; const _w=waterDepth; waterDepth=function(x,z){ return onRaft(x,z)?-1:_w(x,z); }; const _d=deepAt; deepAt=function(x,z){ return XR.on?false:_d(x,z); }; }

{ const st=document.createElement('style'); st.textContent='body.raft #mini{bottom:auto;top:calc(16px + env(safe-area-inset-top,0px))}'; document.head.appendChild(st); }

/* ---------- the raft and its load ---------- */
const xBundle=(k,x,y,z,ry)=>{ const b=new Kit(); b.add(new T3.CapsuleGeometry(0.17,1.15,5,12).rotateZ(XHP),'#7a5a3c'); for(const q of [-0.42,0,0.42]) b.add(new T3.TorusGeometry(0.178,0.016,5,16).rotateY(XHP),'#3a2a1c',q,0,0); for(let i=0;i<4;i++) b.rod(new V(0.66,-0.07+0.05*i,-0.06+0.04*(i%3)),new V(0.95+0.06*(i%2),-0.08+0.055*i,-0.07+0.045*(i%3)),0.017,WOOD[i%4],5); k.put(b,x,y,z,ry); };
(function xBuild(){ const b=new Kit(), M=wagonMats().wood;
  for(let i=0;i<14;i++) b.rod(new V(-1.82+i*0.28,0.13+0.02*(i%2),-HALFZ-0.12*(i%3)),new V(-1.82+i*0.28,0.13+0.02*((i+1)%2),HALFZ+0.13*(i%2)),0.138,WOOD[i%4],8);
  for(const q of [-2.5,-0.9,0.8,2.5]) b.rod(new V(-1.95,0.27,q),new V(1.95,0.27,q),0.045,OAK,6);
  for(const a of [-1,1]) for(let i=0;i<5;i++) b.add(new T3.SphereGeometry(0.36,12,8),['#8a6a48','#7a5a3c','#94724e'][i%3],a*1.95,-0.03,-2.5+i*1.25,0,0,0,0.8,0.72,1.45);
  for(const a of [-1,1]) b.rod(new V(a*0.16,0.2,-HALFZ+0.1),new V(a*0.05,0.98,-HALFZ+0.02),0.05,OAK,6);          /* the fork of the oar */
  xBundle(b,0,0.47,0.55,0.05); xBundle(b,0.02,0.47,0.95,-0.04); 
  for(const q of [[-1.05,-0.35,0.34],[-0.62,-0.75,0.3],[-1.1,-1.05,0.3]]){ b.add(new T3.SphereGeometry(q[2],12,9),'#9a8560',q[0],0.3+q[2]*0.72,q[1],0,q[0]*3,0,1,0.85,0.9); b.add(new T3.ConeGeometry(0.1,0.16,8),'#8a7552',q[0],0.3+q[2]*1.6,q[1]); }
  b.tube([new V(-1.8,0.4,0.55),new V(-0.5,0.66,0.74),new V(0.5,0.66,0.74),new V(1.8,0.4,0.55)],0.016,'#b09a6c',5);
  const o=new T3.Mesh(b.geo(),M); o.castShadow=o.receiveShadow=true; XR.g.add(o);
  { const k=new Kit(); xBundle(k,0,0,0,0); XR.slip=new T3.Mesh(k.geo(),M); XR.slip.castShadow=true; XR.slip.position.set(0,0.78,0.75); XR.g.add(XR.slip);
    const mk=(L,c)=>{ const q=new Kit(); for(const l of L) q.tube(l,0.017,c,5); const m=new T3.Mesh(q.geo(),M); m.castShadow=true; XR.g.add(m); return m; }, hoop=x=>{ const L=[]; for(let i=0;i<=10;i++){ const a=Math.PI*(i/10), w=Math.cos(a); L.push(new V(x,0.44+0.53*Math.pow(Math.sin(a),0.75),0.75+0.43*w)); } return L; };
    XR.strap=[mk([hoop(-0.34),hoop(0.36)],'#4a3320')]; XR.loose=mk([[new V(-0.34,0.44,1.18),new V(-0.42,0.36,1.32),new V(-0.62,0.31,1.45),new V(-0.55,0.31,1.7)],[new V(0.36,0.44,0.32),new V(0.5,0.35,0.18),new V(0.75,0.31,0.05)]],'#4a3320'); XR.loose.visible=false; }
  { const k=new Kit(); k.rod(new V(0,0,1.45),new V(0,0,-2.6),0.036,WOOD[1],7); k.box(0.26,0.035,1.15,WOOD[2],0,0,-3.0); XR.oar=new T3.Group(); XR.oar.add(new T3.Mesh(k.geo(),M)); XR.oar.position.set(0,0.98,-HALFZ+0.02); XR.oar.rotation.order='YXZ'; XR.g.add(XR.oar); }
  { const k=new Kit(); k.rod(new V(0,-1.9,0),new V(0,2.0,0),0.028,WOOD[3],6); XR.pole=new T3.Mesh(k.geo(),M); XR.pole.visible=false; XR.g.add(XR.pole); }
  for(let i=0;i<4;i++){ const k=new Kit(), L=2.3+i*0.25; k.rod(new V(0,0,-L/2),new V(0.12,0.05,L/2),0.2,'#5c5044',8); k.rod(new V(0.05,0.05,0.2),new V(0.55,0.5,0.55),0.05,'#5c5044',5); k.rod(new V(0.05,0.05,-0.5),new V(-0.4,0.42,-0.8),0.04,'#4c4238',5); const m=new T3.Mesh(k.geo(),M); m.visible=false; BOR.g.add(m); XR.logs.push({m,x:0,z:0,r:0.3*i,on:false}); }
  /* sand bars, bare in a dry summer, each with a stranded trunk */
  XR.bars=[[-184,234,6.5],[-150,263,7.5],[-116,238,5.5]].map(q=>{ const g=new T3.SphereGeometry(1,28,10,0,TAU,0,XHP), p=g.attributes.position; for(let i=0;i<p.count;i++){ const a=Math.atan2(p.getX(i),p.getZ(i)), w=1+0.13*Math.sin(a*2+q[0])+0.07*Math.sin(a*5); p.setXYZ(i,p.getX(i)*w*q[2]*0.62,p.getY(i)*0.62,p.getZ(i)*w*q[2]*1.25); } g.computeVertexNormals(); const m=new T3.Mesh(g,new T3.MeshStandardMaterial({color:'#857350',roughness:1})); m.position.set(LND.x+q[0],WATER_Y-0.27,q[1]); m.receiveShadow=true; m.userData.landmark=true; BOR.g.add(m);
    const k=new Kit(); k.rod(new V(-1.2,0.35,-1.4),new V(0.8,0.5,1.6),0.17,'#7a6e60',7); k.rod(new V(0.3,0.42,0.8),new V(1.0,1.15,0.7),0.05,'#7a6e60',5); const t=new T3.Mesh(k.geo(),M); t.castShadow=true; m.add(t); return {x:q[0],z:q[1],r:q[2],hit:false}; });
  BOR.g.add(XR.g); xPark(); })();
/* the upper bundle: a strap holds it; when the strap gives it creeps by jerks with the rocking, end first, tips over the edge log and, if
   nobody pulls it back, falls and floats away. Pulled in, it is dragged back hand over hand, not put back in one moment */
XR.sg=0; XR.sv=0;
function xSlipAt(g,j){ const e=clamp((g-0.62)/0.38,0,1); XR.slip.position.set(g*1.5,0.78-0.10*smooth(0.05,0.35,g)-0.16*e*e,0.75+0.05*Math.sin(g*5)); XR.slip.rotation.set(0.5*g+(j||0),0.16*Math.sin(g*4),-0.10*g-0.42*e*e); }
function xSlip(g,dt,pull){ const w=pull?1:0.35+0.9*Math.max(0,Math.sin(XR.ph*1.21+1)); XR.sg+=(g-XR.sg)*Math.min(1,dt*(pull?3.4+2.6*Math.sin(XR.t*7):2.6*w)); xSlipAt(XR.sg,pull?0.03*Math.sin(XR.t*14):0); }
function xSlipRest(dt){ const A=XR.adrift; if(A){ A.t+=dt; const t=A.t; XR.slip.position.set(1.6+Math.min(1.5,t*1.7),0.36-0.62*smooth(0,0.45,t)+0.05*Math.sin(t*2.6),0.75-Math.max(0,t-0.4)*0.9); XR.slip.rotation.set(0.5+t*0.5,0.5*t*0.4,-0.5+0.5*smooth(0,0.6,t)); if(t>7){ XR.slip.visible=false; XR.adrift=null; } return; }
  if(!XR.ev&&XR.sg>0.002){ XR.sg+=(0-XR.sg)*Math.min(1,dt*3); xSlipAt(XR.sg); } else if(!XR.ev&&XR.sg){ XR.sg=0; xSlipAt(0); } }
function xStrap(on){ for(const q of XR.strap||[]) q.visible=on; if(XR.loose) XR.loose.visible=!on; }
function xPark(){ XR.adrift=null; XR.sg=0; XR.slip.rotation.set(0,0,0); XR.slip.position.set(0,0.78,0.75); xStrap(true); XR.on=false; XR.st=''; XR.x=LND.x+XLAND.x; XR.z=XLAND.z; XR.h=0.12; XR.g.position.set(XR.x,WATER_Y+0.02,XR.z); XR.g.rotation.set(0,XR.h,0); XR.oar.rotation.set(-0.36,0,0); XR.slip.visible=true; XR.slip.position.x=0; XR.pole.visible=false; for(const q of XR.logs) q.m.visible=q.on=false; }

/* ---------- the four who ride with him ---------- */
FJOBS.halt=(e,p,dt)=>{ e.facing=turnTo(e.facing,e.baseFacing,4*dt); return null; };
FJOBS.girth=(e,p,dt)=>{ e.facing=turnTo(e.facing,e.baseFacing,4*dt); p.ux=0.42; const s=Math.sin(G.clock*2.2)*0.14; p.aRx=-1.0+s; p.aLx=-0.95-s; p.eL=-0.5; p.eR=-0.5; return null; };
const XLINES={'Борт':[LINE('crossing.bort.10'),LINE('crossing.arhis.10')],'Аршак':[LINE('crossing.arshak.03'),LINE('crossing.arhis.11')],'Табіт':[LINE('crossing.tabit.05'),LINE('crossing.arhis.12')],'Токсаріс':[LINE('crossing.toksaris.08'),LINE('crossing.arhis.13')]};
SQUAD_DEF.forEach(q=>{ const e=mkEnt('npc',XNIGHT.x,XNIGHT.z,0,{look:Object.assign({},q[1]),job:'halt',who:q[0]}); e.selo=true; e.phase0=2.3*campNPC.length; e.quest=()=>xTalk(e); campNPC.push(e); XR.f[q[0]]=e; });
const XF=n=>XR.f[n];
function xPut(n,p,f,job){ const e=XF(n); e.pos.set(p.x,floorAt(p.x,p.z),p.z); e.facing=e.baseFacing=e.jobFace=f; e.job=job||'halt'; e.asleep=false; e.root.visible=true; e.root.position.copy(e.pos); e.root.rotation.y=f; return e; }
const xHide=n=>{ const e=XF(n); e.asleep=true; e.root.visible=false; };
XR.ingot=(()=>{ const m=new T3.MeshStandardMaterial({color:'#c9983a',metalness:0.85,roughness:0.34,emissive:new T3.Color('#4a2c00'),emissiveIntensity:0.25}), g=handTool(XF('Токсаріс'),'R',[[new T3.CylinderGeometry(0.035,0.045,0.15,6).rotateZ(XHP),m,0,-0.03,0.03]]); g.visible=false; return g; })();
const xPlace={'Токсаріс':()=>[sAt(-17.2,-6.3),sDir(-1,-0.2)],'Борт':()=>[{x:SELO.x+Math.sin(0.62)*27.2,z:SELO.z+Math.cos(0.62)*27.2},0.62-XHP],'Аршак':()=>[sAt(24.4,6.4),sDir(1,0)],'Табіт':()=>[sAt(13.2,-3.4),sDir(-0.8,0.6)]};
/* they walk up to the village while nobody looks */
function xToVillage(all){ for(const n in xPlace){ const e=XF(n), [p,f]=xPlace[n](); if(e.inVil&&!all) continue; if(all||vilFar(e.pos)>34&&vilFar(p)>30){ xPut(n,p,f); e.inVil=true; } } XR.ingot.visible=!DEEDS.ingot&&XF('Токсаріс').inVil; }

/* ---------- Zarina at the last wagon ---------- */
{ const z=mkEnt('npc',ZAR.x,ZAR.z,0.4,{look:{sex:'f',tunic:'#7c4038',pants:'#4a3d30',skin:'#d9a27a',hair:'#3a2416',hat:'wrap',hatC:'#cdbb98',belt:'#c9a227'},job:'milk',who:'Зарина'}); z.selo=true; z.jobFace=z.baseFacing=0.4; z.quest=zarTalk; campNPC.push(z); XR.zar=z;
  const H=makeHorse('#74502f','#33241a',null), hx=ZAR.x+Math.sin(0.4)*0.95, hz=ZAR.z+Math.cos(0.4)*0.95; H.root.position.set(hx,groundH(hx,hz),hz); H.root.rotation.y=0.4-XHP; scene.add(H.root); if(H.saddle) H.saddle.visible=false; XR.mare=H; obstacles.push({x:hx,z:hz,r:0.7});
  const k=new Kit(), px=ZAR.x+Math.sin(0.4)*0.52, pz=ZAR.z+Math.cos(0.4)*0.52; k.add(potTurn([[0,0.02],[0.12,0],[0.17,0.1],[0.18,0.2],[0.165,0.2],[0.15,0.1],[0,0.04]],16),'#7a5a3a'); k.add(new T3.CircleGeometry(0.155,16).rotateX(-XHP),'#e6dcc6',0,0.15,0); const o=new T3.Mesh(k.geo(),wagonMats().wood); o.position.set(px,groundH(px,pz),pz); scene.add(o);
  const kid=(n,x,zz,s,col)=>{ const e=mkEnt('kid',ZAR.x+x,ZAR.z+zz,-2.2,{look:{tunic:col,pants:'#5a4632',skin:'#dba47c',hair:n==='Палак'?'#4a3220':'#6b4a2c'},scale:s,job:'halt',who:n}); e.selo=true; e.baseFacing=-2.2; campNPC.push(e); return e; };
  XR.palak=kid('Палак',-2.7,1.2,0.62,'#8a5a34'); XR.atei=kid('Атей',-1.5,-0.9,0.46,'#5d6a4a'); XR.palak.line=LINE('crossing.palak.03'); XR.palak.reply=LINE('crossing.arhis.05'); }
function zarTalk(){ const z=XR.zar, B=XF('Борт'); if(DEEDS.word==='zarina'){ speak(z,xDone()?[['Зарина',LINE('crossing.zaryna.03'),3.6],['Аргіс',LINE('crossing.arhis.04'),2.6]]:[['Зарина',LINE('crossing.zaryna.02'),3]]); return; }
  const done=()=>{ deed('word','zarina'); addWill(4,'дав слово Зарині'); toast('Дане слово: привезти Борта назад'); };
  if(B.asleep||xDone()){ speak(z,[['Зарина',LINE('crossing.zaryna.01'),2.8],['Аргіс',LINE('crossing.arhis.03'),1.8]],done); return; }
  const at=(a,b)=>[ZAR.x+a,0,ZAR.z+b], p=(a,h,b)=>[ZAR.x+a,h,ZAR.z+b]; P.speed=0; if(!P.mounted){ P.pos.set(ZAR.x-1.3,0,ZAR.z+2.3); P.heading=-2.6; }
  XR.palak.baseFacing=Math.atan2(B.pos.x-XR.palak.pos.x,B.pos.z-XR.palak.pos.z);
  playScene([
    {d:9,p:[p(-6.6,1.35,-1.4),p(-5.9,1.3,-0.6)],l:[p(-3.4,0.95,2.2),p(-3.4,1.0,2.2)],say:[['Палак',LINE('crossing.palak.01'),2.4],['Борт',LINE('crossing.bort.01'),1.4],['Палак',LINE('crossing.palak.02'),2.4],['Борт',LINE('crossing.bort.02'),2.8]]},
    {d:6,p:[p(-2.5,1.5,1.35),p(-2.15,1.45,1.2)],l:[p(0,1.3,0),p(0,1.3,0)],on:()=>{ z.talking=true; z.job='halt'; z.facing=z.baseFacing=-0.75; },say:[['Зарина',LINE('crossing.zaryna.01'),3],['Аргіс',LINE('crossing.arhis.03'),2]]}
  ],()=>{ z.talking=false; z.job='milk'; z.baseFacing=0.4; done(); }); }

XR.H2=makeHorse('#4a3424','#140d08','#6a3a2a'); XR.H2.root.visible=false; scene.add(XR.H2.root);   /* Bort's horse */
const BHP={x:ZAR.x-4.4+Math.sin(-0.5)*0.95,z:ZAR.z+3.4+Math.cos(-0.5)*0.95}, BHO={x:BHP.x,z:BHP.z,r:0}; obstacles.push(BHO);

/* ---------- the night fire ---------- */
{ const w=new Kit(), ws=new Kit(), X=XNIGHT; for(let i=0;i<3;i++) xBundle(w,3.1+0.1*i,0.18+(i===2?0.3:0),-0.35+(i===2?0.2:i*0.4),0.5); for(const q of [[-2.6,1.9,0.36],[-3.1,1.4,0.3]]) { const yy=groundH(X.x+q[0],X.z+q[1])-groundH(X.x,X.z)-0.02, k=q[2]/0.40; ws.add(SACK_GEOS[q[2]>0.33?0:1],'#a8916a',q[0],yy,q[1],0,q[0]*3,0,1.08*k,0.98*k,k); ws.add(new T3.TorusGeometry(0.115*k,0.014,5,14),'#5a4630',q[0],yy+0.565*k,q[1],XHP,0,0); } for(let i=0;i<9;i++){ const a=i/9*TAU; w.add(new T3.DodecahedronGeometry(0.13,0),'#7a7268',Math.sin(a)*0.55,0.06,Math.cos(a)*0.55,i,i); } const o=new T3.Mesh(w.geo(),wagonMats().wood); o.position.set(X.x,groundH(X.x,X.z),X.z); o.castShadow=o.receiveShadow=true; BOR.g.add(o); const o2=new T3.Mesh(ws.geo(),wagonMats().felt); o2.position.copy(o.position); o2.castShadow=o2.receiveShadow=true; BOR.g.add(o2); }
function xNight(){ XR.bh=false; XR.H2.root.visible=false; BHO.r=0; const X=XNIGHT, c=(a,r)=>({x:X.x+Math.sin(a)*r,z:X.z+Math.cos(a)*r}), sit=(n,a,r)=>xPut(n,c(a,r),a+Math.PI,'sit'); borShow(true); if(P.mounted) dismountHorse(); P.dA=null; P.kb.set(0,0,0); P.pos.set(X.x-1.2,groundH(X.x-1.2,X.z+4.3),X.z+4.3); P.heading=2.6; HS.pos.set(X.x-8,0,X.z+3); HS.heading=1.2; for(const d of dogs) if(d.follow===heroHead) d.pos.set(X.x-2.2,0,X.z+3.6);
  sit('Табіт',0.5,1.75); sit('Борт',1.9,1.8); sit('Аршак',3.5,1.8); sit('Токсаріс',4.9,2.0); XR.fire=addFire(X.x,X.z,0.42,{small:true}); { const f=XR.fire, L=mkPointLight(0xff8a3a,0,16,1.7); L.position.set(f.x,f.y+1.15,f.z); L.visible=false; LMGR.virt.push(L); XR.fl={L,f}; FIRE_LIGHTS.push(XR.fl); } G.dayT=0.93; TOD.cur=0.93; TOD.target=0.93; TOD.lastSky=-1; }
function xNightEnd(){ if(XR.fire){ scene.remove(XR.fire.g); if(XR.fire.spot) scene.remove(XR.fire.spot); const i=fires.indexOf(XR.fire); if(i>=0) fires.splice(i,1); XR.fire=null; for(const [A,o] of [[LMGR.virt,XR.fl.L],[FIRE_LIGHTS,XR.fl]]){ const k=A.indexOf(o); if(k>=0) A.splice(k,1); } } }

/* ---------- the journey: night, morning by the water, the raft ---------- */
function xJourney(){ if(BOR.busy) return; BOR.busy=true; fade(()=>{ BOR.back={o:[ui.objMain.textContent,objTarget],cp:G.checkpoint}; xNight(); codexOpen('borysthenes'); const X=XNIGHT, q=(a,h,b)=>[X.x+a,h,X.z+b], at=n=>{ const e=XF(n); return [e.pos.x,0.85,e.pos.z]; }, who=n=>()=>{ for(const k in XR.f) XF(k).talking=k===n; };
    playScene([
      {d:6.6,p:[q(-9,2.6,-8),q(-6.5,1.9,-6)],l:[q(0,0.8,0),q(0,0.8,0)],say:[['Літопис',LINE('crossing.litopys.01'),6]]},
      {d:5,on:who('Табіт'),p:[q(1.15,1.1,-2.5),q(1.0,1.05,-2.2)],l:[at('Табіт'),at('Табіт')],say:[['Табіт',LINE('crossing.tabit.01'),4]]},
      {d:7.4,on:who('Борт'),p:[q(-2.3,1.1,-1.3),q(-2.05,1.05,-1.15)],l:[at('Борт'),at('Борт')],say:[['Борт',LINE('crossing.bort.03'),5],['Табіт',LINE('crossing.tabit.02'),1.4]]},
      {d:5.6,on:who('Борт'),p:[q(-0.75,1.1,2.0),q(-0.55,1.05,1.8)],l:[at('Борт'),at('Борт')],say:[['Борт',LINE('crossing.bort.04'),5]]},
      {d:4,on:who('Табіт'),p:[q(1.05,1.1,-2.2),q(0.95,1.05,-1.95)],l:[at('Табіт'),at('Табіт')],say:[['Табіт',LINE('crossing.tabit.03'),3.2]]},
      {d:7,on:who('Аршак'),p:[q(2.3,1.1,0.95),q(2.0,1.05,0.8)],l:[at('Аршак'),at('Аршак')],say:[['Аршак',LINE('crossing.arshak.01'),5.4]]}
    ],()=>{ who('')(); fade(()=>{ xNightEnd(); BOR.busy=false; xStart(); }); }); }); }

function xStart(){ borShow(true); if(P.mounted) dismountHorse(); P.dA=null; P.kb.set(0,0,0); BOR.seen=true; G.dayT=0.2; TOD.cur=0.2; TOD.target=0.2; TOD.lastSky=-1; RAIN.next=Math.max(RAIN.next||0,400);
  Object.assign(XR,{on:true,st:'wait',x:LND.x+XSTART.x,z:XSTART.z,h:XHP,v:1.2,s:0,rock:0,wet:0,ph:0,ev:null,evDone:false,t:0,said:0,tilt:0,hits:0}); XR.slip.visible=true; XR.slip.position.x=0; XR.pole.visible=true; for(const b of XR.bars) b.hit=false; XR.logs.forEach((q,i)=>{ q.on=false; q.wait=5+i*8; q.m.visible=false; });
  XR.H2.root.visible=true;
  for(const n of ['Борт','Токсаріс','Табіт','Аршак']){ XF(n).inVil=false; } xStep(0); XR.cine=null;
  const X=q=>LND.x+q, r=(a,h,b)=>()=>{ const w=xW(a,b); return [w.x,h,w.z]; };
  playScene([
    {d:7.5,p:[[X(-206),5,205],[X(-208),7,226]],l:[[X(-225),1,262],[X(-222),1.6,262]],say:[['Літопис',LINE('crossing.litopys.02'),6.8]]},
    {d:6,p:[[X(-240),5.2,268],[X(-238),4.6,267]],l:[[X(-190),1,245],[X(-150),1,240]],say:[['Аргіс',LINE('ploughmen.arhis.23'),5]]}
  ],()=>{ XR.st='go'; XR.yaw=CAM.yaw=XHP; document.body.classList.add('hunt','raft'); XR.cine=G.cine={t:0,dur:999,pos:new V(),look:new V()}; xCam(1); banner('Переправа',isTouch?'Стік: кермо й швидкість. Тримай на пристань':'A, D: кермо. W: швидше, S: повільніше',4); bark('Борт',LINE('crossing.bort.05'),3); }); }

const XCREW={'Борт':[-1.35,2.35,0],'Табіт':[1.2,2.1,0.35],'Аршак':[-1.45,0.75,-1.2],'Токсаріс':[1.15,-0.55,-0.9]};
/* all that stands on the raft moves with it */
function xStep(dt){ const c=Math.cos(XR.h), s=Math.sin(XR.h); XR.ph+=dt*(1.4+XR.rock*2.2); const amp=0.012+XR.rock*0.045; XR.tilt=lerp(XR.tilt,-XR.s*0.03,Math.min(1,dt*2)); XR.g.position.set(XR.x,WATER_Y+0.04+Math.sin(XR.ph)*amp,XR.z); XR.g.rotation.set(Math.sin(XR.ph*0.83)*amp*0.45,XR.h,Math.sin(XR.ph*1.21+1)*amp*0.8+XR.tilt,'YXZ'); XR.oar.rotation.set(-0.36+0.05*Math.sin(XR.ph*0.9),-XR.s*0.3+0.06*Math.sin(XR.ph*1.1),0);
  const y=XR.g.position.y+XDECK; for(const n in XCREW){ const q=XCREW[n], w=xW(q[0],q[1]), e=XF(n); e.pos.set(w.x,y,w.z); e.baseFacing=e.jobFace=e.facing=XR.h+q[2]; e.job=n==='Токсаріс'||n==='Табіт'?'sit':'halt'; e.asleep=false; if(!e.root.visible) e.root.visible=true; e.root.position.set(w.x,y,w.z); e.root.rotation.y=e.facing; }
  const a=xW(0.62,-2.28); P.pos.set(a.x,y,a.z); P.heading=XR.h-XHP*0.82; P.speed=0; P.h.root.position.copy(P.pos); P.h.root.rotation.y=P.heading;
  const h=xW(-3.7,-0.6); HS.pos.set(h.x,WATER_Y-1.3+0.05*Math.sin(XR.ph*1.7),h.z); HS.heading=XR.h; HS.speed=0; HS.called=false; P.H.root.position.copy(HS.pos); P.H.root.rotation.set(-0.12,XR.h,0,'YXZ'); const g=xW(-3.9,-3.6); XR.H2.root.position.set(g.x,WATER_Y-1.32+0.05*Math.sin(XR.ph*1.6+2),g.z); XR.H2.root.rotation.set(-0.12,XR.h+0.05,0,'YXZ'); animHorse(XR.H2,dt,2.4,false); animHorse(P.H,dt,2.4,false); }
/* hands on the oar and on Bort's pole: after everybody has taken his pose */
function xHands(){ if(!P.h.ikB) return; XR.g.updateMatrixWorld(true); const o=(z,y)=>XR.oar.localToWorld(new V(0,y||0.02,z)); try{ osHand(P.h,'R',o(1.32),{out:0.4}); osHand(P.h,'L',o(0.86),{out:0.4}); } catch(e){ XR.noHands=true; }
  const B=XF('Борт'); if(!B.h.ikB||!B.root.visible) return; const k=(XR.ph*0.22)%1, dn=k<0.55, u=dn?k/0.55:1-(k-0.55)/0.45, z=lerp(2.95,1.7,dn?u:u), y=dn?lerp(0.55,0.25,u):lerp(0.9,0.55,Math.abs(2*u-1)); XR.pole.position.set(-1.95,y,z); XR.pole.rotation.set(lerp(0.12,-0.34,u),0,0.1); XR.pole.updateMatrixWorld(true); const t=v=>XR.pole.localToWorld(new V(0,v,0)); try{ osHand(B.h,'L',t(1.2-y*0.4),{out:0.4}); osHand(B.h,'R',t(1.62-y*0.4),{out:0.3}); }catch(e){} }
const xOut=(dx,dz)=>Math.hypot(dx,dz);
function xHit(w,sh){ XR.wet=Math.min(100,XR.wet+w); XR.rock=Math.min(1,XR.rock+0.45); XR.v*=0.55; XR.hits++; G.shake=sh; splash({x:XR.x+rand(-1.5,1.5),z:XR.z+rand(-1.5,1.5)},14); if(!playSample('thud',0.7,0.8)) noise(0.2,120,500,1,0.3); }
function xTick(dt){ if(G.cine!==XR.cine){ if(G.cine||SCN.on) return; G.cine=XR.cine; } P.iframes=1; XR.t+=dt;
  const push=clamp((keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-stick.y,-1,1), st=steerIn(), s0=XR.s; XR.s=lerp(XR.s,st,Math.min(1,dt*1.7)); XR.v=lerp(XR.v,2.3+(push>0?1.3:1.1)*push,Math.min(1,dt*0.9)); XR.h=lerp(XR.h,XHP-XR.s*0.85,Math.min(1,dt*1.5));
  const X=XR.x-LND.x, k=clamp((X-XSTART.x)/(XLAND.x-XSTART.x),0,1), cur=0.7+0.75*Math.sin(Math.PI*clamp(k*1.05,0,1)); XR.x+=Math.sin(XR.h)*XR.v*dt; XR.z+=(Math.cos(XR.h)*XR.v-cur)*dt; XR.z=clamp(XR.z,168,312);
  XR.rock=clamp(XR.rock+(push>0.3?0.17:push<-0.3?-0.4:-0.24)*dt+Math.abs(XR.s-s0)*0.09,0,1); if(XR.rock>0.6){ XR.wet=Math.min(100,XR.wet+(XR.rock-0.6)*24*dt); if(Math.random()<dt*4*XR.rock){ const w=xW(rand(-2,2),HALFZ); splash(w,4); } }
  if(Math.random()<dt*5){ const w=xW(rand(-2,2),rand(-3.4,3.4)); ripple(w.x,w.z,0.5,2.6,1.6,0.3); } if(Math.random()<dt*2){ ripple(HS.pos.x,HS.pos.z,0.4,1.9,1.3,0.45); ripple(XR.H2.root.position.x,XR.H2.root.position.z,0.4,1.9,1.3,0.45); }
  /* driftwood comes down the stream across the way */
  for(const q of XR.logs){ if(!q.on){ q.wait-=dt; if(q.wait<=0&&X<XLAND.x-26){ q.on=true; q.hit=false; const tz=XR.z+rand(-3,9), t=9+rand(0,3); q.x=XR.x+XR.v*0.9*t+rand(-7,7); q.z=tz+(cur+1.0)*t; q.sp=cur+1.0; q.m.visible=true; } continue; } q.z-=q.sp*dt; q.r+=dt*0.12; q.m.position.set(q.x,WATER_Y-0.02+0.04*Math.sin(G.clock*1.6+q.r*9),q.z); q.m.rotation.set(0,q.r,0.08*Math.sin(G.clock*1.1+q.r));
    if(!q.hit){ const dx=q.x-XR.x, dz=q.z-XR.z, c=Math.cos(XR.h), s=Math.sin(XR.h); if(Math.abs(dx*c-dz*s)<HALFX+0.9&&Math.abs(dx*s+dz*c)<HALFZ+0.9){ q.hit=true; q.x+=Math.sign(dx||1)*0.6; q.sp*=0.6; xHit(8,0.5); if(XR.hits===1) bark('Токсаріс',LINE('crossing.toksaris.01'),2.6); } } if(q.z<XR.z-34){ q.on=false; q.m.visible=false; q.wait=rand(9,15); } }
  for(const b of XR.bars){ const dx=X-b.x, dz=(XR.z-b.z)/1.9, d=Math.hypot(dx,dz), R=b.r*0.62+2.6; if(d<R){ XR.x+=dx/(d||1)*(R-d); XR.z+=dz/(d||1)*(R-d); XR.z+=(dz<0?-1:1)*2.2*dt; /* slides along the sand */ if(!b.hit){ b.hit=true; xHit(6,0.35); bark('Борт',LINE('crossing.bort.06'),2.6); } } }
  /* the strap gives: the upper bundle slides to the edge */
  if(!XR.evDone&&k>0.42){ XR.evDone=true; XR.ev={t:8,hold:0}; XR.rock=Math.min(1,XR.rock+0.25); bark('Токсаріс',LINE('crossing.toksaris.02'),3); banner('Ремінь лопнув',isTouch?'Тримай «Дія»: втягни в\'язку зброї':'Тримай E: втягни в\'язку зброї',3.4); xStrap(false); noise(0.12,900,300,0.8,0.2); }
  const E=XR.ev; if(E){ E.t-=dt; if(actHeld||keys.KeyE) E.hold+=dt; const g=clamp((8-E.t)/8-E.hold*0.42,0,1); xSlip(g,dt,actHeld||keys.KeyE);
    if(E.hold>=1.9){ XR.ev=null; xStrap(true); bark('Борт',LINE('crossing.bort.07'),2.8); } else if(E.t<=0){ XR.ev=null; XR.lost=true; XR.wet=Math.min(100,XR.wet+30); const w=xW(2.4,0.75); splash(w,26); XR.adrift={t:0}; G.shake=0.4; bark('Борт',LINE('crossing.bort.08'),3.2); } }
  xSlipRest(dt); xStep(dt); xCam(Math.min(1,dt*3.2));
  const left=Math.max(0,shoreX(XR.z)-5.5-X), off=clamp((XR.z-XLAND.z-cur*Math.min(left/2,16))/34,-1,1), dry=1-XR.wet/100;
  mini('До пристані '+Math.round(left*1.35)+' кроків · вантаж '+(XR.wet<30?'сухий':XR.wet<62?'вологий':'мокрий'),dry,-off,E?(isTouch?'Тримай «Дія»: втягни в\'язку':'Тримай E: втягни в\'язку'):XR.rock>0.6?'Хвиля заливає вантаж: сповільнись':Math.abs(off)>0.45?(off<0?(isTouch?'Зносить униз: праворуч':'Зносить униз: тримай D'):(isTouch?'Завеликий запас: ліворуч':'Завеликий запас: тримай A')):isTouch?'Кермуй проти течії':'Кермуй проти течії · X: пропустити',dry>0.7?'#8fc9d8':dry>0.38?'#f2c65c':'#d8523a');
  if(left<=0||keys.KeyX){ if(keys.KeyX&&left>0) XR.wet=Math.max(XR.wet,40); xLand(); } }
function xCam(k){ const C=XR.cine, dy=clamp(angDiff(XR.yaw,CAM.yaw),-1.9,1.9); if(Math.abs(angDiff(XR.yaw,CAM.yaw))>1.9) CAM.yaw=XR.yaw+dy; const a=lerp(XHP,XR.h,0.35)+dy, D=10.4, tx=XR.x, tz=XR.z, y=WATER_Y; const p=[tx-Math.sin(a)*D,y+4.7,tz-Math.cos(a)*D], l=[tx+Math.sin(a)*5,y+0.9,tz+Math.cos(a)*5]; C.pos.lerp(new V(...p),k); C.look.lerp(new V(...l),k); }
function xLand(){ XR.st='end'; const miss=Math.abs(XR.z-XLAND.z)>17; if(miss) XR.wet=Math.min(100,XR.wet+10); const r=XR.wet<30?'dry':XR.wet<62?'damp':'wet'; for(const k in keys) keys[k]=false; actHeld=false; XR.ev=null; miniOff(); fade(()=>{ document.body.classList.remove('hunt','raft'); if(G.cine===XR.cine) G.cine=null; XR.cine=null; xPark(); XR.H2.root.visible=false; deed('cargo',r); P.hp=Math.max(P.hp,60);
    const at=(x,z)=>({x:LND.x+x,z}), sx=shoreX(232); xPut('Борт',at(sx+6.2,233.6),1.9); xPut('Токсаріс',at(sx+8.6,236.4),2.6); xPut('Табіт',at(sx+10.4,229.2),-0.6); xPut('Аршак',at(sx+12.6,234.6),-1.7); for(const n in XR.f) XF(n).inVil=false;
    P.pos.set(LND.x+sx+8.4,0,231.6); P.pos.y=groundH(P.pos.x,P.pos.z); P.heading=-1.2; HS.pos.set(LND.x+sx+13,0,227.5); HS.heading=1.2; HS.speed=0; P.H.root.rotation.set(0,1.2,0); CAM.yaw=1.4; CAM.init=false; for(const d of dogs) if(d.follow===heroHead) d.pos.set(P.pos.x+2,0,P.pos.z-2); G.checkpoint={x:LND.x+sx+10,z:228}; setObjective('Рушай угору до села орачів',sAt(36,0)); codexOpen('crossing');
    const X=q=>LND.x+q; playScene([{d:8.5,p:[[X(sx+1.5),1.7,227.5],[X(sx+2.6),1.6,228.4]],l:[[X(sx+7.6),1.1,232.8],[X(sx+7.8),1.1,232.8]],say:[['Борт',LINE('crossing.bort.09'),2],['Аргіс',LINE('crossing.arhis.01'),2],['Токсаріс',r==='dry'?LINE('crossing.toksaris.03'):r==='damp'?LINE('crossing.toksaris.04'):LINE('crossing.toksaris.05'),4]]}],()=>{ if(r==='dry') addWill(5,'переправив вантаж сухим'); banner('Борисфен',miss?'Знесло нижче пристані, але всі на березі':'Два дні дороги позаду',4); }); }); }

/* ---------- the way there and back goes over the landing ---------- */
{ const _g=goBorysthenes; goBorysthenes=function(){ if(!xDone()&&!P.dead) return xJourney(); if(BOR.busy) return; BOR.busy=true; fade(()=>{ BOR.busy=false; BOR.seen=true; BOR.back={o:[ui.objMain.textContent,objTarget],cp:G.checkpoint}; const x=LND.x+shoreX(231)+9, z=231; borPlace(x,z,1.4); borShow(true); G.dayT=0.2; TOD.cur=0.2; TOD.target=0.2; G.checkpoint={x,z}; setObjective('Село орачів над Борисфеном',sAt(36,0)); xToVillage(true); banner('Борисфен','Два дні дороги позаду',3.5); }); }; }
const xLanding=()=>({x:LND.x+shoreX(237)+3,z:236});
{ const _i=FEAT.inter; FEAT.inter=function(list){ if(XR.st){ list.length=0; return; } _i(list); for(let i=list.length-1;i>=0;i--){ const q=list[i]; if(/^Повернутися до табору/.test(q.label)||/^Говорити/.test(q.label)&&[...Object.values(XR.f),XR.zar,XR.palak].some(e=>e.asleep&&e.pos.x===q.x&&e.pos.z===q.z)) list.splice(i,1); } if(borCan()&&BOR.on&&xDone()&&!XR.st){ const p=xLanding(); if(dP(p)<7) list.push({x:p.x,z:p.z,r:7,label:'Повернутися до табору: пліт і два дні дороги',hold:0.7,go:goHome}); } }; }
{ const _s=FEAT.sideMarks; FEAT.sideMarks=function(list){ if(XR.st){ list.length=0; return; } _s(list); for(let i=list.length-1;i>=0;i--) if(list[i].label==='Дорога до табору') list.splice(i,1); if(inLand(P.pos.x)&&xDone()&&SL.seen&&Math.hypot(P.pos.x-SELO.x,P.pos.z-SELO.z)>36){ const p=xLanding(); list.push({x:p.x,z:p.z,label:'Пліт до табору',h:3}); } if(inLand(P.pos.x)&&xDone()&&!DEEDS.ingot&&XF('Токсаріс').inVil&&SL.seen) list.push({x:XF('Токсаріс').pos.x,z:XF('Токсаріс').pos.z,label:'Токсаріс біля комори'}); }; }
{ const _q=questOpen; questOpen=function(e){ if(e.asleep) return false; if(e===XR.zar) return DEEDS.word!=='zarina'&&G.phase==='camp'; if(e===XF('Токсаріс')) return xDone()&&!DEEDS.ingot&&!!e.inVil; return _q(e); }; }

/* ---------- the friends in the village; the ingot ---------- */
function xTalk(e){ const L=XLINES[e.who]; if(e.who==='Токсаріс'&&xDone()&&!DEEDS.ingot&&e.inVil){ xTrade(); return; } if(e===XF('Борт')&&!inLand(e.pos.x)){ speak(e,[['Борт',LINE('crossing.bort.11'),3.6]]); return; } speak(e,[[e.who,L[0],3.8],['Аргіс',L[1],2.6]]); }
function xTrade(){ const T=XF('Токсаріс'), E=SL.elder, N='Старійшина орачів', home=[E.pos.x,E.pos.z,E.baseFacing], c=DEEDS.cargo, back=()=>{ E.pos.set(home[0],groundH(home[0],home[1]),home[1]); E.baseFacing=E.jobFace=E.facing=home[2]; }; if(XR.trade) return; XR.trade=true;
  const g=sAt(-16.0,-4.6), h=sAt(-14.9,-6.6); fade(()=>{ XR.trade=false; E.pos.set(g.x,groundH(g.x,g.z),g.z); E.facing=E.baseFacing=E.jobFace=Math.atan2(h.x-g.x,h.z-g.z); T.baseFacing=T.facing=Math.atan2(h.x-T.pos.x,h.z-T.pos.z); if(P.mounted) dismountHorse(); P.dA=null; P.pos.set(h.x,groundH(h.x,h.z),h.z); P.heading=Math.atan2(g.x-h.x,g.z-h.z);
    speak(T,[['Токсаріс',LINE('crossing.toksaris.06'),3.6]],()=>speak(E,[[N,LINE('crossing.elder.01'),4.6],[N,c==='wet'?LINE('crossing.elder.03'):LINE('crossing.elder.02'),4.4]],()=>ask({e:E,who:N,text:c==='wet'?LINE('crossing.elder.05'):LINE('crossing.elder.04'),opts:[
      {t:LINE('crossing.arhis.06'),s:c==='wet'?'З мокрим крамом навряд чи вийде':'Торгуватися до кінця',go:()=>{ const ok=c!=='wet'; deed('trade',ok?'quarter':'half'); if(ok) addWill(4,'виторгував чверть злитка'); speak(E,[[N,ok?LINE('crossing.elder.06'):LINE('crossing.elder.07'),4.2]],xGold); }},
      {t:LINE('crossing.arhis.07'),s:'Не сваритися з тими, хто годує',go:()=>{ deed('trade','half'); speak(E,[[N,LINE('crossing.elder.08'),4]],xGold); }}]})));
    function xGold(){ T.facing=Math.atan2(P.pos.x-T.pos.x,P.pos.z-T.pos.z); ask({e:T,who:'Токсаріс',text:'Токсаріс зважує злиток на долоні й мовчить надто довго.',opts:[
      {t:LINE('crossing.arhis.08'),s:'Натиснути',go:()=>{ deed('ingot','asked'); codexOpen('refinedgold'); speak(T,[['Токсаріс',LINE('crossing.toksaris.07'),6],['Аргіс',LINE('crossing.arhis.09'),2.8]],()=>{ toast('Аргіс запам\'ятав: золото надто чисте'); XR.ingot.visible=false; fade(back); }); }},
      {t:LINE('crossing.arhis.14'),s:'Не помітити',go:()=>{ deed('ingot','missed'); speak(T,[['Токсаріс',LINE('crossing.toksaris.09'),2.6]],()=>{ XR.ingot.visible=false; fade(back); }); }}]}); } }); }

/* ---------- every frame ---------- */
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); const dt=Math.min(real,0.05), go=G.state==='play'; if(P.dead||NET.on||G.duelOn){ if(XR.st&&XR.st!=='end'){ document.body.classList.remove('hunt','raft'); miniOff(); if(G.cine===XR.cine) G.cine=null; XR.cine=null; xPark(); } return; }
    if(XR.st==='go'&&go) xTick(dt); else if(XR.st&&go) xStep(dt); if(XR.st) xHands();
    const m=XR.mare.root.position; if(Math.hypot(m.x-camera.position.x,m.z-camera.position.z)<120) { animHorse(XR.mare,dt,0,false); if(XR.bh) animHorse(XR.H2,dt,0,false); }
    XR.t2=(XR.t2||0)-real; if(XR.t2>0) return; XR.t2=0.4;
    /* before the road Bort is by his saddle at Zarina's wagon, the others are not seen; later they are in the village */
    if(!BOR.on&&!BOR.busy&&!FEAT.homeOn){ const B=XF('Борт'), here=!xDone()&&G.phase==='camp'&&!G.squad.length; XR.bh=here; if(here&&(B.asleep!==false||inLand(B.pos.x))) xPut('Борт',{x:ZAR.x-4.4,z:ZAR.z+3.4},-0.5,'girth'); BHO.r=here?0.7:0; XR.H2.root.visible=here; if(here){ XR.H2.root.position.set(BHP.x,groundH(BHP.x,BHP.z),BHP.z); XR.H2.root.rotation.set(0,-0.5+XHP,0); } else if(!B.asleep) xHide('Борт'); for(const n of ['Табіт','Аршак','Токсаріс']) if(!XF(n).asleep) xHide(n); }
    else if(BOR.on&&xDone()&&!XR.st&&!SCN.on&&!G.talk) { xToVillage(false);
      const B=XF('Борт'), L=SL.lada; if(B.inVil&&SL.met&&!XR.pair&&!L.talking&&vilFar(L.pos)>24&&vilFar(B.pos)>24){ XR.pair=true; const a=0.7; L.pos.set(SELO.x+Math.sin(a)*26.3,0,SELO.z+Math.cos(a)*26.3); L.facing=L.baseFacing=L.jobFace=Math.atan2(B.pos.x-L.pos.x,B.pos.z-L.pos.z); B.baseFacing=L.facing+Math.PI; }
      if(XR.pair&&!XR.heard&&!inFor(P.pos.x)&&dP(B.pos)<8.5&&!P.mounted&&go&&!ASK.open){ XR.heard=true; lines([['Лада',LINE('crossing.lada.01'),4.4],['Борт',LINE('crossing.bort.12'),2.6]]); } } }; }
{ const _lg=FEAT.legacy; FEAT.legacy=function(L){ _lg(L); if(DEEDS.cargo) L.push(DEEDS.cargo==='dry'?'Вантаж перейшов Борисфен сухим.':DEEDS.cargo==='damp'?'Борисфен узяв із вантажу свою частку.':'Борисфен намочив майже все, що везли на обмін.'); if(DEEDS.word) L.push('Аргіс обіцяв Зарині привезти Борта назад.'); if(DEEDS.ingot==='asked') L.push('Токсаріс сказав правду про надто чисте золото.'); }; }
CODEX.push({id:'crossing',t:'Переправа',s:'Ксенофонт, «Анабасіс», I.5, III.5',x:'Великі ріки без броду в давнину переходили на плотах і шкурах. Ксенофонт описує, як шкури набивали сухою травою й зшивали, щоб вода не дістала сіна, і так переправлялися через Євфрат; інший воїн радив наповнити їх повітрям. Коней вели вплав. Для Дніпра прямого опису немає, тож пліт у грі відтворено за цими свідченнями.'});
CODEX.push({id:'refinedgold',t:'Надто чисте золото',s:'Розкопки Сард',x:'Самородне золото майже завжди має домішку срібла. У Сардах, столиці Лідії, археологи знайшли майстерні VI століття до н. е., де срібло відділяли сіллю на довгому жарі. Після перемоги Кіра Сарди стали перським містом. Злиток без срібла в далекому степу означав би, що хтось привіз його здалеку. Сам злиток у грі вигаданий.'});
FEAT.crossing=XR;
