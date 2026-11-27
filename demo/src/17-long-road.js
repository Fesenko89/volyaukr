/* ================= The long road: squad, journey events, camp side quests ================= */
const J={}; G.q={saiga:'none',saigaN:0,race:'none',kid:'none',seer:'none',bard:'none'}; G.race={state:'none'};
let sideTarget=null;
function optText(id,t){ const o=opts.find(o=>o.id===id); if(o){ o.text=t; renderOpts(); } }
const dP=q=>Math.hypot(q.x-P.pos.x,q.z-P.pos.z);
/* --- the squad: four riders who go with Argis --- */
G.squad=[];
const SQUAD_DEF=[['Табіт',{tunic:'#6a3a24',pants:'#3e4b57',skin:'#d9a27a',hat:'hood',hatC:'#4a3020',belt:'#c9a227',beard:'#3a2414'},'#5a3a22',{side:-3.4,back:3.2}],
  ['Борт',{tunic:'#4e5e34',pants:'#4a3d30',skin:'#e0ad86',hat:'wrap',hatC:'#d8c7a3',belt:'#6a4426',beard:'#6a4426'},'#a07850',{side:3.4,back:3.2}],
  ['Аршак',{tunic:'#8a5a2c',pants:'#3a4650',skin:'#d0a07c',hat:'hood',hatC:'#8e2f22',belt:'#e0b04a',beard:'#2a1a10'},'#2e2420',{side:0,back:6.8}],
  ['Токсаріс',{tunic:'#3a3430',pants:'#4a3d30',skin:'#c99070',hat:'hood',hatC:'#5a4a3a',belt:'#2a1d14',beard:'#2a1a10'},'#4a3a2c',{side:0,back:10.2}]];
function spawnSquad(){
  if(G.squad.length) return;
  SQUAD_DEF.forEach((q,k)=>{ const x=CAMP.x+[-12,-15,-10,-13][k], z=CAMP.z+[19,15.5,14,12][k];
    const e=mkEnt('scy',x,z,2.4,{look:q[1],coat:q[2],mode:'hold',hold:{x,z},holdFace:2.6,slot:q[3],who:q[0]}); G.squad.push(e); });
}
function squadFollow(){ for(const e of G.squad) e.mode='follow'; }
/* --- refugees on the road, hunted by a Persian patrol --- */
let refugees=[], refRiders=[];
function buildRefugees(){
  const w=wagon(REFUGE.x,REFUGE.z,0.5,'#9a8a6a',false); w.rotation.z=0.18; w.position.y-=0.25;
  refugees.push(mkEnt('herder',REFUGE.x+2.5,REFUGE.z+1,2.2,{look:{tunic:'#7a3a4a',pants:'#5a4a3a',skin:'#e0ad86',hat:'wrap',hatC:'#e8dcc0',belt:'#c9a227'}}));
  refugees.push(mkEnt('herder',REFUGE.x+1.6,REFUGE.z+3,2.6,{look:{tunic:'#6a5a4a',pants:'#4a3d30',skin:'#c99070',hat:'hood',hatC:'#a89a80',belt:'#6a4426',beard:'#c8c0b0'}}));
  refugees.push(mkEnt('herder',REFUGE.x+3.4,REFUGE.z+2.6,2.0,{look:SCY[3],scale:0.56}));
  const c=cow(REFUGE.x-3,REFUGE.z+2,'#e0d6c0'); c.g.rotation.y=1.2;
}
function startRefugees(){
  J.ref='active';
  for(let i=0;i<4;i++){ const x=REFUGE.x+82+i*3, z=REFUGE.z-26+i*4; const r=mkEnt('rider',x,z,-1.6,{hostile:true,hp:40,free:true,refRider:true,coat:'#2a2018',cloth:'#b8443a'}); r.state='hunt'; r.huntList=refugees; refRiders.push(r); }
  addOpt('ref','Захисти біженців від перського роз\'їзду');
  lines([['Біженка','Рятуйте! Перси женуться за нами!',2.8],['Табіт','Роз\'їзд іде прямо на возик! Аргісе, вдаримо збоку!',3.4]]);
}
function refAggro(){ if(J.ref!=='active'||J.refAggro) return; J.refAggro=true; for(const r of refRiders) if(!r.dead&&r.state==='hunt') r.state='chase'; }
function updateRefugees(dt){
  if(J.ref!=='active') return;
  if(!J.refAggro) for(const r of refRiders) if(!r.dead&&dP(r.pos)<24) refAggro();
  if(!J.refAggro) for(const r of refRiders){ if(r.dead) continue; for(const f of refugees) if(Math.hypot(r.pos.x-f.pos.x,r.pos.z-f.pos.z)<2.8){
    J.ref='lost'; setOpt('ref','fail'); toast('Перси захопили біженців',true); bark('Аргіс','Не встиг... Їх поженуть у полон.',3.4);
    refugees.forEach(x=>x.state='caught'); refRiders.forEach(x=>{ if(!x.dead) x.state='return'; });
    setTimeout(()=>{ refugees.forEach(x=>{ if(!x.dead) removeEnt(x); }); },3000); return; } }
  const alive=refRiders.filter(r=>!r.dead&&r.state!=='flee');
  if(J.refAggro&&alive.length===1){ alive[0].state='flee'; alive[0].flee=true; }
  if(alive.length===0||(J.refAggro&&alive.length<=1&&alive.every(r=>r.state==='flee'))){
    J.ref='saved'; setOpt('ref','done'); addWill(15,'захистив біженців'); P.arrows=MAXA; G.checkpoint={x:REFUGE.x,z:REFUGE.z-8};
    lines([['Біженка','Хай береже тебе Табіті, воїне!',3],['Старий біженець','Перси стали табором біля старого шляху, за кривою балкою. Їх тьма-тьменна.',4.4],['Аргіс','Йдіть на північ, за ріку, до нашого табору. Там вас приймуть.',3.6]]);
    refugees.forEach(f=>{ f.state='run'; f.runTo=CAMP; });
  }
}
/* --- Persian scouts: if they see the squad and reach their camp, the raid gets harder --- */
let dozor=[];
function buildDozor(){
  const wps=[{x:DOZOR.x+46,z:DOZOR.z+10},{x:DOZOR.x-52,z:DOZOR.z-4}];
  for(let i=0;i<2;i++){ const e=mkEnt('rider',wps[0].x+i*3,wps[0].z+i*2,-1.5,{hostile:true,hp:35,free:true,dozor:true,cloth:'#c9a227',look:Object.assign({},PERS_LOOK,{tunic:'#7a5a2a',hat:'wrap',hatC:'#d6c39a'})}); e.state='patrol'; e.wps=wps; e.wi=1; dozor.push(e); }
}
function updateDozor(dt){
  if(J.dozorDone) return;
  for(const e of dozor){ if(e.dead) continue;
    if(e.state==='patrol'&&G.phase==='scout'&&dP(e.pos)<46) e.state='warn';
    if(e.state==='warn'&&!J.dozorWarn){ J.dozorWarn=true; addOpt('dozor','Не дай дозору дістатися перського табору'); bark('Табіт','Дозор нас помітив! Не дай їм дістатися табору!',3.4); }
    if(e.state==='warn'&&(Math.hypot(e.pos.x-PCAMP.x,e.pos.z-PCAMP.z)<40||dP(e.pos)>170)){ G.warned=true; J.dozorDone=true; setOpt('dozor','fail'); toast('Дозор доніс про вас у перський табір',true); dozor.forEach(x=>{ if(!x.dead) removeEnt(x); }); return; } }
  if(dozor.every(e=>e.dead)){ J.dozorDone=true; if(J.dozorWarn){ setOpt('dozor','done'); } else addOpt('dozor','Не дай дозору дістатися перського табору'), setOpt('dozor','done');
    addWill(10,'перехопив дозор'); bark('Борт','Дозор мовчатиме. Перси нічого не знатимуть.',3.4); }
}
/* --- a herd of wild tarpans --- */
const tarp={horses:[],c:new V(TARP.x,0,TARP.z),heading:rand(0,TAU),speed:0,panic:0,rideT:0,turn:0};
function buildTarpans(){
  ['#8a6a48','#7a5a3a','#9a7a52','#6a4a30','#8f704c','#a08058','#5e4430'].forEach((col,i)=>{ const H=makeHorse(col,'#2a1d14',null); const off={x:rand(-7,7),z:rand(-7,7)};
    const pos=new V(TARP.x+off.x,0,TARP.z+off.z); H.root.position.set(pos.x,groundH(pos.x,pos.z),pos.z); scene.add(H.root); tarp.horses.push({H,off,pos,facing:rand(0,TAU),speed:0}); });
}
function updateTarpans(dt){
  if(Math.hypot(tarp.c.x-camera.position.x,tarp.c.z-camera.position.z)>200){ tarp.horses.forEach(h=>h.H.root.visible=false); return; }
  const d=dP(tarp.c);
  if(G.state==='play'&&d<28){ if(tarp.panic<=0){ tarp.heading=Math.atan2(tarp.c.x-P.pos.x,tarp.c.z-P.pos.z); tarp.arc=Math.random()<0.5?-0.22:0.22; } tarp.panic=Math.max(tarp.panic,d<14?6:4.5); }
  tarp.panic-=dt;
  let want=tarp.heading;
  if(tarp.panic>0) want=tarp.heading+tarp.arc*dt*0.8/Math.max(dt,1e-4)*dt;
  else { tarp.turn-=dt; if(tarp.turn<=0){ tarp.turn=rand(4,9); tarp.heading+=rand(-1,1); } }
  if(Math.hypot(tarp.c.x-TARP.x,tarp.c.z-TARP.z)>85) want=Math.atan2(TARP.x-tarp.c.x,TARP.z-tarp.c.z);
  tarp.heading=turnTo(tarp.heading,want,(tarp.panic>0?1.3:0.4)*dt);
  tarp.speed=lerp(tarp.speed,tarp.panic>0?12.5:0.9,Math.min(1,dt*(tarp.panic>0?1.6:0.6)));
  tarp.c.x+=Math.sin(tarp.heading)*tarp.speed*dt; tarp.c.z+=Math.cos(tarp.heading)*tarp.speed*dt; clampWorld(tarp.c);
  const cs=Math.cos(tarp.heading), sn=Math.sin(tarp.heading);
  for(const h of tarp.horses){ h.H.root.visible=true;
    const tx=tarp.c.x+h.off.x*cs+h.off.z*sn, tz=tarp.c.z-h.off.x*sn+h.off.z*cs, fx=tx-h.pos.x, fz=tz-h.pos.z, fl=Math.hypot(fx,fz);
    const sp=fl>0.5?Math.min(tarp.speed+fl*0.9,18):tarp.speed; if(fl>0.3) h.facing=turnTo(h.facing,Math.atan2(fx,fz),3*dt); else if(tarp.speed>1) h.facing=turnTo(h.facing,tarp.heading,2*dt);
    h.speed=lerp(h.speed,sp,Math.min(1,dt*3)); h.pos.x+=Math.sin(h.facing)*h.speed*dt; h.pos.z+=Math.cos(h.facing)*h.speed*dt;
    h.H.root.position.set(h.pos.x,groundH(h.pos.x,h.pos.z),h.pos.z); h.H.root.rotation.y=h.facing; animHorse(h.H,dt,h.speed,h.speed<0.4);
    if(h.speed>9){ h.dust=(h.dust||0)+dt*h.speed*0.35; if(h.dust>1){ h.dust=0; hoofDust(h.pos,h.facing,h.speed); } } }
  if(G.state==='play'&&!J.tarpDone&&P.mounted&&d<22&&P.speed>8&&tarp.panic>0){ tarp.rideT+=dt;
    if(!tarp.cheer&&tarp.rideT>1.2){ tarp.cheer=true; bark('Аршак','Так! Тримайся поруч із табуном!',2.4); }
    if(tarp.rideT>4){ J.tarpDone=true; if(!J.tarpSeen) addOpt('tarp','Проскач разом із табуном тарпанів'); setOpt('tarp','done'); addWill(6,'скакав із тарпанами'); bark('Аргіс','Вільні, як степ. Як і ми.',3); } }
}
/* --- saigas east of the camp, for the cook's cauldron --- */
const saigas=[];
function buildSaigas(){
  const fur=mat('#c8a878'), belly=mat('#ece0c4'), dark=mat('#5a4430'), horn=mat('#e8dcb0');
  for(let i=0;i<7;i++){ const g=new T3.Group(), body=new T3.Group(); g.add(body);
    const b=new T3.Mesh(new T3.CapsuleGeometry(0.26,0.62,3,8).rotateX(Math.PI/2),fur); b.position.y=0.78; body.add(b);
    const bl=new T3.Mesh(new T3.BoxGeometry(0.34,0.12,0.7),belly); bl.position.y=0.6; body.add(bl);
    const nk=new T3.Mesh(new T3.CylinderGeometry(0.09,0.13,0.45,6),fur); nk.position.set(0,1.0,0.48); nk.rotation.x=0.7; body.add(nk);
    const hd=new T3.Group(); hd.position.set(0,1.18,0.66); body.add(hd);
    const sk=new T3.Mesh(new T3.BoxGeometry(0.18,0.2,0.3),fur); hd.add(sk); const ns=new T3.Mesh(new T3.SphereGeometry(0.11,6,5),fur); ns.scale.set(1,0.9,1.2); ns.position.set(0,-0.03,0.2); hd.add(ns);
    if(i%3===0) [-1,1].forEach(sg=>{ const h=new T3.Mesh(new T3.ConeGeometry(0.03,0.3,4),horn); h.position.set(sg*0.06,0.22,-0.04); h.rotation.x=-0.3; hd.add(h); });
    const legs=[]; [[-0.12,0.32],[0.12,0.32],[-0.12,-0.3],[0.12,-0.3]].forEach(q=>{ const l=new T3.Group(); l.position.set(q[0],0.62,q[1]); const m=new T3.Mesh(new T3.CylinderGeometry(0.035,0.025,0.62,4).translate(0,-0.31,0),dark); l.add(m); body.add(l); legs.push(l); });
    g.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
    const pos=new V(SAIGA.x+rand(-10,10),0,SAIGA.z+rand(-10,10)); g.position.set(pos.x,groundH(pos.x,pos.z),pos.z); scene.add(g);
    saigas.push({g,body,hd,legs,pos,facing:rand(0,TAU),speed:0,flee:0,zig:rand(0,6),dead:false,deadT:0,phase:rand(0,6),wt:0}); }
}
function saigaHit(x,y,z){ for(const s of saigas){ if(s.dead) continue; if(Math.hypot(s.pos.x-x,s.pos.z-z)<1.0&&y<groundH(s.pos.x,s.pos.z)+2.2){ killSaiga(s); return true; } } return false; }
function killSaiga(s){ s.dead=true; s.deadT=0; sfx.kill(); G.q.saigaN++; const n=Math.min(2,G.q.saigaN);
  floatText(s.pos.x,s.pos.y+1.6,s.pos.z,'Сайгак '+n+' / 2','info');
  if(G.q.saiga==='active'){ optText('saiga','Вполюй двох сайгаків на сході ('+n+'/2)'); if(G.q.saigaN>=2) saigaReady(); }
  for(const o of saigas) if(!o.dead) o.flee=4; }
function saigaReady(){ G.q.saiga='ret'; setOpt('saiga','done'); addOpt('saiga2','Віднеси здобич до казана'); sideTarget=G.cook; bark('Аргіс','Досить. Тепер до казана.',2.6); }
function updateSaigas(dt){
  for(const s of saigas){
    if(Math.hypot(s.pos.x-camera.position.x,s.pos.z-camera.position.z)>190){ s.g.visible=false; continue; } s.g.visible=true;
    if(s.dead){ s.deadT+=dt; s.body.rotation.z=lerp(s.body.rotation.z,1.45,Math.min(1,dt*6)); s.body.position.y=lerp(s.body.position.y,-0.2,Math.min(1,dt*6)); if(s.deadT>4) s.g.visible=false; continue; }
    const px=s.pos.x-P.pos.x, pz=s.pos.z-P.pos.z, pd=Math.hypot(px,pz);
    if(G.state==='play'&&pd<(P.mounted?32:20)) s.flee=Math.max(s.flee,2.5); s.flee-=dt;
    let want=s.facing, sp=0;
    if(s.flee>0){ s.zig+=dt*2.2; want=Math.atan2(px,pz)+Math.sin(s.zig)*0.6; sp=12.8; }
    else { s.wt-=dt; if(s.wt<=0){ s.wt=rand(2,6); s.wander=Math.random()<0.5; s.wa=s.facing+rand(-1.2,1.2); } if(s.wander){ want=s.wa; sp=1.1; } }
    if(Math.hypot(s.pos.x-SAIGA.x,s.pos.z-SAIGA.z)>42) want=Math.atan2(SAIGA.x-s.pos.x,SAIGA.z-s.pos.z);
    s.facing=turnTo(s.facing,want,(s.flee>0?3.2:1.2)*dt); s.speed=lerp(s.speed,sp,Math.min(1,dt*3));
    s.pos.x+=Math.sin(s.facing)*s.speed*dt; s.pos.z+=Math.cos(s.facing)*s.speed*dt; clampWorld(s.pos); pushOut(s.pos,0.5);
    s.phase+=dt*(s.speed>5?s.speed*1.1:s.speed*4); const a=s.speed>5?0.9:Math.min(1,s.speed)*0.5;
    s.legs[0].rotation.x=Math.sin(s.phase)*a; s.legs[1].rotation.x=Math.sin(s.phase+(s.speed>5?0.3:Math.PI))*a; s.legs[2].rotation.x=Math.sin(s.phase+Math.PI)*a; s.legs[3].rotation.x=Math.sin(s.phase+(s.speed>5?Math.PI+0.3:0))*a;
    s.body.position.y=s.speed>5?Math.abs(Math.sin(s.phase))*0.2:0; s.hd.rotation.x=s.speed<0.3?0.9:0;
    s.pos.y=groundH(s.pos.x,s.pos.z); s.g.position.copy(s.pos); s.g.rotation.y=s.facing; }
}
/* --- the lost boy --- */
let lostKid=null;
function buildLostKid(){ lostKid=mkEnt('kid',LOSTK.x,LOSTK.z,1.2,{look:SCY[1],scale:0.55,job:'lost',who:'Скілак'}); sheep(LOSTK.x+2.5,LOSTK.z+1.5,'#e8e0cc'); }
function kidFound(){ G.q.kid='found'; lostKid.job='follow'; sideTarget=G.mother; optText('kid','Поверни Скілака матері');
  lines([['Скілак','Аргісе! Ягнятко втекло, а я заблукав...',3.2],['Аргіс','Не бійся. Поїхали додому, мати чекає.',3]]); }
function updateLostKid(dt){
  if(!lostKid||G.q.kid!=='found') return;
  const k=lostKid;
  if(P.mounted&&!k.riding&&dP(k.pos)<6){ const seat=P.H.saddle||P.H.body; seat.add(k.h.root); k.h.root.position.set(0,(P.H.saddle?SEAT_Y:0.83)+0.04,-0.6); k.h.root.rotation.set(0,0,0); k.riding=true; k.h.riding=true; k.h.legL.rotation.z=0.45; k.h.legR.rotation.z=-0.45; }
  if(!P.mounted&&k.riding){ scene.add(k.h.root); k.riding=false; k.h.riding=false; k.h.legL.rotation.z=0; k.h.legR.rotation.z=0; k.pos.set(P.pos.x+Math.cos(P.heading)*1.4,0,P.pos.z-Math.sin(P.heading)*1.4); k.h.root.scale.setScalar(0.55); }
  if(k.riding) k.pos.copy(P.pos);
  if(dP(G.mother.pos)<9){
    if(k.riding){ scene.add(k.h.root); k.riding=false; k.h.riding=false; k.h.legL.rotation.z=0; k.h.legR.rotation.z=0; k.pos.set(G.mother.pos.x+1.2,0,G.mother.pos.z+0.8); }
    k.job=null; k.baseFacing=0; G.q.kid='done'; setOpt('kid','done'); sideTarget=null; G.amulet=true;
    lines([['Мати','Скілаку! Синочку!',2.2],['Мати','Аргісе, візьми цей оберіг. Він беріг мого батька в бою, тепер берегтиме тебе.',4.4]],()=>{ toast('Оберіг матері: страх наростає повільніше'); });
    addWill(8,'повернув дитину');
  }
}
/* --- the blind singer's lost gold (hidden quest) --- */
const PLAQUES=[];
function buildPlaques(){
  const Y3=G.yurts[2], p1=yWorld(Y3,3.8,1.8), spots=[{x:p1.x,z:p1.z,y:Y3.top},{x:SHRINE.x+0.4,z:SHRINE.z-2.8},{x:FORD.x+5,z:FORD.z-15}];
  const gold=new T3.MeshStandardMaterial({color:'#e0b04a',metalness:0.85,roughness:0.25,emissive:new T3.Color('#4a3000')});
  spots.forEach((sp,i)=>{ const y=sp.y!==undefined?sp.y:groundH(sp.x,sp.z); const g=new T3.Group(); const m=new T3.Mesh(new T3.CylinderGeometry(0.16,0.16,0.03,14),gold); m.rotation.x=0.35; g.add(m);
    const deer=new T3.Mesh(new T3.BoxGeometry(0.16,0.02,0.07),gold); deer.position.y=0.03; deer.rotation.x=0.35; g.add(deer);
    const gl=new T3.Sprite(glowMat.clone()); gl.scale.setScalar(0.9); gl.position.y=0.15; g.add(gl);
    g.position.set(sp.x,y+0.06,sp.z); scene.add(g); PLAQUES.push({g,gl,x:sp.x,z:sp.z,y,taken:false,i}); }); }
function plaqueCount(){ return PLAQUES.filter(p=>p.taken).length; }
function takePlaque(p){ p.taken=true; scene.remove(p.g); sfx.will(); const n=plaqueCount();
  floatText(p.x,p.y+1.6,p.z,'Золота бляшка '+n+' / 3','info');
  if(G.q.bard==='active'){ optText('bard','Тайне: знайди три золоті бляшки співця ('+n+'/3)'); if(n>=3){ setOpt('bard','done'); addOpt('bard2','Тайне: віднеси золото сліпому співцеві'); } }
  else if(n===1) bark('Аргіс','Золота бляшка з оленем... Чия вона?',3); }
function updatePlaques(dt){ for(const p of PLAQUES){ if(p.taken) continue; const k=0.7+0.3*Math.sin(G.clock*3+p.i); p.gl.material.opacity=k; p.g.rotation.y+=dt*0.8; } }
function questBard(){ const e=G.bard, q=G.q;
  if(q.bard==='done'){ bark('Сліпий співець','Пісня про тебе вже летить степом, Аргісе.',3.2); return; }
  if(q.bard==='active'&&plaqueCount()<3){ bark('Сліпий співець','Бляшок ще бракує. Одна в кибитці край табору, одна біля кам\'яного предка, одна на броді.',4.6); return; }
  if(plaqueCount()>=3){ questTalk(e,[['Сліпий співець','Я чую, як дзвенить золото у твоїх руках... Ти знайшов їх усі!',3.8],['Сліпий співець','Тепер мій горит знову співає. А я складу пісню про Аргіса, сина степу.',4.4],['Аргіс','Співай, діду. Хай її почують і наші діти.',3]],()=>{
      q.bard='done'; setOpt('bard2','done'); G.song=true; addWill(12,'повернув золото співцеві'); toast('Пісня про Аргіса: рід вірить у тебе'); R.morale=Math.min(100,R.morale+10); }); return; }
  questTalk(e,[['Сліпий співець','Сідай, воїне. Чуєш, як потріскує вогонь? Колись так само дзвеніло золото, що впало з неба.',4.8],
    ['Сліпий співець','Плуг, ярмо, сокира й чаша. Старші брати хотіли взяти їх, а золото палало. Лише молодший, Колаксай, підняв його.',5.4],
    ['Сліпий співець','Мій горит мав три золоті бляшки з оленями. Я їх розгубив, коли ще бачив. Одна в кибитці край табору, одна біля кам\'яного предка над шляхом, одна на броді.',6],
    ['Аргіс','Я знайду їх, діду.',2.4]],()=>{ q.bard='active'; const n=plaqueCount(); addOpt('bard','Тайне: знайди три золоті бляшки співця ('+n+'/3)'); if(n>=3){ setOpt('bard','done'); addOpt('bard2','Тайне: віднеси золото сліпому співцеві'); } toast('Знайдено тайне завдання'); });
}
/* --- camp quest givers --- */
function questTalk(e,arr,done){ G.talk={e}; e.talking=true; P.speed=0; if(P.drawing){P.drawing=false;aimLine.visible=false;} lines(arr,()=>{ e.talking=false; G.talk=null; if(done) done(); }); }
function questSaiga(){ const e=G.cook, q=G.q;
  if(q.saiga==='none') questTalk(e,[['Жінка біля казана','Аргісе, рід іде в далеку дорогу, а в казані сама вода.',3.6],['Жінка біля казана','На сході, за отарою, пасуться сайгаки. Принеси двох, і я нагодую всіх, хто піде з тобою.',4.6],['Аргіс','Принесу. Сайгак швидкий, але стріла швидша.',3]],()=>{
    q.saiga='active'; addOpt('saiga','Вполюй двох сайгаків на сході ('+Math.min(2,q.saigaN)+'/2)'); sideTarget=SAIGA; if(q.saigaN>=2) saigaReady(); });
  else if(q.saiga==='active') bark('Жінка біля казана','Сайгаки пасуться на сході, за отарою. Вони полохливі: стріляй здалеку.',4);
  else if(q.saiga==='ret') questTalk(e,[['Жінка біля казана','Оце здобич! Сьогодні загін піде в похід ситим.',3.2],['Жінка біля казана','Тримай сагайдак мого батька. Він вміщає більше стріл, ніж твій.',4]],()=>{
    q.saiga='done'; setOpt('saiga2','done'); sideTarget=null; MAXA+=6; P.arrows=MAXA; addWill(6,'нагодував рід'); toast('Сагайдак +6: тепер '+MAXA+' стріл'); });
  else bark('Жінка біля казана','Казан повний. Дякую тобі, Аргісе.',3);
}
function questKid(){ const e=G.mother, q=G.q;
  if(q.kid==='none') questTalk(e,[['Мати','Мій Скілак побіг за ягням у степ, на захід. Досі не повернувся.',4],['Мати','Там каміння й вовки. Знайди його, Аргісе, благаю.',3.6],['Аргіс','Знайду. Не плач.',2.2]],()=>{ q.kid='active'; addOpt('kid','Знайди Скілака в степу на заході'); sideTarget=lostKid; });
  else if(q.kid==='active') bark('Мати','Він десь на заході, біля сірого каміння...',3.2);
  else if(q.kid==='found') bark('Мати','Веди його сюди, швидше!',2.4);
  else bark('Мати','Хай береже тебе Табіті, Аргісе.',2.8);
}
let seerRods=[];
function questSeer(){ const e=G.seer, q=G.q;
  if(q.seer==='done'){ bark('Віщунка','Прутики вже сказали своє. Іди, Аргісе.',3); return; }
  q.seer='busy';
  const f=G.seerFire; for(let i=0;i<3;i++){ const r=new T3.Mesh(new T3.CylinderGeometry(0.02,0.02,0.9,4),mat('#a89a5a')); const x=f.x+(i-1)*0.35+0.6, z=f.z+0.9; r.position.set(x,floorAt(x,z)+0.03,z); r.rotation.set(Math.PI/2,0,rand(-0.3,0.3)); scene.add(r); seerRods.push(r); }
  questTalk(e,[['Віщунка','Сідай, Аргісе. Табіті бачить тебе в кожному вогні.',3.6],
    ['Віщунка','Один прутик — дорога. Другий — вогонь. Третій... ріка.',4],
    ['Віщунка','Ти перейдеш ріку двічі. Вдруге — не сам. Кінь боїться вогню, а людина — самої себе.',4.8],
    ['Аргіс','Що мені робити, коли стане страшно?',2.8],
    ['Віщунка','Дихай. І згадай, за кого ти б\'єшся. Тоді страх стане вітром.',4]],()=>{
    q.seer='done'; G.blessed=true; addWill(6,'вислухав віщунку'); toast('Благословення Табіті: кінь менше боїться'); });
}
/* --- horse race around the camp --- */
const RC=(dx,dz)=>({x:CAMP.x+dx,z:CAMP.z+dz});
const RACE_START=RC(0,-78);
// a long cross-country course over the whole northern bank: serpentine legs east and west of the camp (~3.3 km)
const RACE_POSTS=[[40,350],[80,298],[80,515],[110,515],[110,282],[140,282],[140,515],[170,515],[170,282],[200,282],[200,515],[150,541],[-60,541],[-200,538],[-200,282],[-170,282],[-170,515],[-140,515],[-140,282],[-110,282],[-110,515],[-80,515],[-80,282],[-30,278],[15,290]].map(q=>({x:q[0],z:q[1]}));
function raceTarget(i){ return i<RACE_POSTS.length?RACE_POSTS[i]:RACE_START; }
const HURDLES=[];
(function buildRaceCourse(){ const wood=mat('#5a3e26'), bark=mat('#6e4e30'), red=new T3.MeshStandardMaterial({color:'#c23a2a',roughness:0.9,side:T3.DoubleSide});
  const pts=[RACE_START].concat(RACE_POSTS).concat([RACE_START]);
  // gates: a pair of posts with ribbons at every turn
  for(let i=1;i<pts.length-1;i++){ const p=pts[i], q0=pts[i-1], q1=pts[i+1]; const dx=q1.x-q0.x, dz=q1.z-q0.z, l=Math.hypot(dx,dz)||1, nx=-dz/l, nz=dx/l;
    for(const sg of [-1,1]){ const x=p.x+nx*3.6*sg, z=p.z+nz*3.6*sg, y=groundH(x,z); const po=new T3.Mesh(new T3.CylinderGeometry(0.09,0.12,3.4,5),wood); po.position.set(x,y+1.7,z); po.castShadow=true; scene.add(po);
      const rb=new T3.Mesh(new T3.PlaneGeometry(0.9,0.32),red); rb.position.set(x+0.45,y+3.1,z); scene.add(rb); obstacles.push({x,z,r:0.3}); } }
  for(const sg of [-1,1]){ const x=RACE_START.x+sg*6, z=RACE_START.z, y=groundH(x,z); const po=new T3.Mesh(new T3.CylinderGeometry(0.09,0.12,3.4,5),wood); po.position.set(x,y+1.7,z); scene.add(po); const rb=new T3.Mesh(new T3.PlaneGeometry(0.9,0.32),red); rb.position.set(x+0.45,y+3.1,z); scene.add(rb); }
  // log hurdles across the track on some legs
  [[2,0.5],[6,0.5],[10,0.5],[16,0.5],[20,0.5]].forEach(q=>{ const A=pts[q[0]], B=pts[q[0]+1], t=q[1]; const cx=lerp(A.x,B.x,t), cz=lerp(A.z,B.z,t), dx=B.x-A.x, dz=B.z-A.z, l=Math.hypot(dx,dz)||1, ux=-dz/l, uz=dx/l, y=groundH(cx,cz);
    const g=new T3.Group(); const log=new T3.Mesh(new T3.CylinderGeometry(0.22,0.24,7,8).rotateZ(Math.PI/2),bark); log.position.y=0.8; g.add(log);
    for(const sg of [-1,1]){ const xs=new T3.Group(); for(const r of [0.5,-0.5]){ const lg=new T3.Mesh(new T3.CylinderGeometry(0.07,0.08,1.6,5),wood); lg.rotation.z=r; xs.add(lg); } xs.position.set(sg*3.3,0.6,0); g.add(xs); }
    g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); g.position.set(cx,y,cz); g.rotation.y=Math.atan2(ux,uz)+Math.PI/2; scene.add(g);
    HURDLES.push({x:cx,z:cz,ux,uz,nx:dx/l,nz:dz/l,half:3.6}); });
  // slalom poles on the long leg through the dip
  for(let i=1;i<9;i++){ const A=pts[13], B=pts[14], t=0.3+i*0.04, dx=B.x-A.x, dz=B.z-A.z, l=Math.hypot(dx,dz), nx=-dz/l, nz=dx/l, x=lerp(A.x,B.x,t)+nx*1.8*(i%2?1:-1), z=lerp(A.z,B.z,t)+nz*1.8*(i%2?1:-1);
    const po=new T3.Mesh(new T3.CylinderGeometry(0.06,0.08,2.2,5),i%2?red:wood); po.position.set(x,groundH(x,z)+1.1,z); po.castShadow=true; scene.add(po); obstacles.push({x,z,r:0.25}); }
  { const st=[]; for(let i=0;i<pts.length-1;i++){ const A=pts[i], B=pts[i+1], dx=B.x-A.x, dz=B.z-A.z, l=Math.hypot(dx,dz), nx=-dz/l, nz=dx/l; const n=Math.floor(l/18);
      for(let k=1;k<n;k++){ const t=k/n; for(const sg of [-1,1]){ const x=lerp(A.x,B.x,t)+nx*5.5*sg, z=lerp(A.z,B.z,t)+nz*5.5*sg; st.push([x,groundH(x,z),z]); } } }
    const sg=new T3.CylinderGeometry(0.05,0.06,1.4,4).translate(0,0.7,0), rg=new T3.PlaneGeometry(0.5,0.18).translate(0.25,1.3,0);
    const im=new T3.InstancedMesh(sg,wood,st.length), ir=new T3.InstancedMesh(rg,red,st.length), m4=new T3.Matrix4();
    st.forEach((q,i)=>{ m4.makeTranslation(q[0],q[1],q[2]); im.setMatrixAt(i,m4); ir.setMatrixAt(i,m4); }); chunkStatic(im); chunkStatic(ir); }
})();
// crossing a log without jumping trips the horse
function hurdleCross(ox,oz,nx2,nz2,air){ for(const h of HURDLES){ const s0=(ox-h.x)*h.nx+(oz-h.z)*h.nz, s1=(nx2-h.x)*h.nx+(nz2-h.z)*h.nz; if(s0*s1>0) continue;
    const lat=(nx2-h.x)*h.ux+(nz2-h.z)*h.uz; if(Math.abs(lat)>h.half) continue; return air?'over':'hit'; } return null; }
const raceRing=makeRing('#ff8a3a',0.9);
function questRace(){ const e=G.racers[0];
  if(['wait','count','run'].includes(G.race.state)){ bark('Колаксай','Ставай на лінію старту, біля двох віх на півдні!',3); return; }
  if(G.q.race==='done'){ bark('Колаксай','Ти переміг чесно. Наступної весни я тебе обжену!',3.2); return; }
  if(G.phase!=='camp'){ bark('Колаксай','Скачки почекають. Тебе кличе похід, Аргісе. Повернешся, тоді й позмагаємось.',3.6); return; }
  questTalk(e,[['Колаксай',G.q.race==='lost'?'Реванш? Добре! Та сама траса.':'Аргісе! Кажуть, твій кінь найшвидший у роду. Перевіримо?',3.4],
    ['Колаксай','Траса довга: через увесь степ на нашому березі, схід і захід від табору. Тримайся віх з червоними стрічками.',5],['Колаксай','Колоди поперек шляху перестрибуй, бо кінь спіткнеться. Хто перший повернеться до старту, той і переміг.',4.4],['Аргіс','Свисну коня і стаю на лінію.',2.4]],raceSetup);
}
function raceSetup(){
  G.race={state:'wait',prev:[ui.objMain.textContent,objTarget],pi:0,t:0};
  G.racers.forEach((e,k)=>{ e.mode='race'; e.ri=0; e.raceSpd=k?12.2:11.7; e.home=e.home||{x:e.post.x,z:e.post.z}; e.pos.set(RACE_START.x+(k?3.5:-3.5),0,RACE_START.z-1.5); e.speed=0;
    e.holdFace=Math.atan2(RACE_POSTS[0].x-e.pos.x,RACE_POSTS[0].z-e.pos.z); e.facing=e.holdFace; });
  setObjective('Скачки: сідай на коня і стань між двома віхами на півдні',RACE_START);
  if(!P.mounted){ if(horseDist()>45){ const a=P.heading+Math.PI; HS.pos.set(P.pos.x+Math.sin(a)*12,0,P.pos.z+Math.cos(a)*12); clampWorld(HS.pos); } HS.called=true; tone('sine',1400,2100,0.18,0.12); tone('sine',2100,1500,0.22,0.1,0.2); }
  raceRing.visible=true; raceRing.scale.setScalar(6); raceRing.position.set(RACE_START.x,groundH(RACE_START.x,RACE_START.z)+0.06,RACE_START.z);
}
function raceEnd(win){
  const R0=G.race; G.race={state:'none'}; raceRing.visible=false; setObjective(R0.prev[0],R0.prev[1]);
  if(P.mounted&&G.phase==='camp'){ P.speed=0; dismountHorse(); HS.called=false; }
  G.racers.forEach(e=>{ e.mode='hold'; e.hold=e.home; e.holdFace=Math.PI*0.85; setTimeout(()=>{ if(e.mode==='hold') e.mode='idle'; },15000); });
  if(win===null) return;
  if(win){ G.q.race='done'; G.horseLvl=2; addOpt('race','Перемогти в скачках з перешкодами'); setOpt('race','done'); addWill(5,'переміг у скачках'); toast('Кінь II: галоп триває довше');
    lines([['Колаксай','Твій кінь летить, як стріла! Визнаю, Аргісе.',3.4]]); }
  else { G.q.race='lost'; lines([['Колаксай','Ха! Сьогодні мій кінь швидший. Захочеш реваншу, знаєш, де мене знайти.',4]]); }
}
function updateRace(dt){
  const R0=G.race; if(R0.state==='none') return;
  if(R0.state==='run'&&dP(raceTarget(R0.pi))>320){ toast('Скачки скасовано: ти зійшов з траси'); raceEnd(null); return; }
  if(R0.state==='wait'&&!P.mounted){ if(horseDist()<3.6) mountHorse(); else if(!HS.called) HS.called=true; }
  if(R0.state==='wait'){ if(P.mounted&&dP(RACE_START)<7){ R0.state='count'; R0.t=3.2; banner('Скачки',RACE_POSTS.length+' воріт через увесь степ. Колоди: Пробіл, щоб стрибнути',3); } return; }
  if(R0.state==='count'){ const before=Math.ceil(R0.t); R0.t-=dt; P.speed=Math.min(P.speed,1); const after=Math.ceil(R0.t);
    if(after!==before&&after>0){ floatText(P.pos.x,P.pos.y+3.6,P.pos.z,String(after),'heavy'); tone('sine',660,660,0.12,0.12); }
    if(R0.t<=0){ R0.state='run'; R0.t=0; floatText(P.pos.x,P.pos.y+3.6,P.pos.z,'Гайда!','heavy'); sfx.horn(); }
    return; }
  if(R0.state==='run'){ R0.t+=dt;
    const tgt=raceTarget(R0.pi); if(dP(tgt)<8.5){ R0.pi++; tone('sine',880,1320,0.12,0.12); }
    const nt=raceTarget(R0.pi); raceRing.position.set(nt.x,groundH(nt.x,nt.z)+0.06,nt.z);
    setObjective(R0.pi<RACE_POSTS.length?'Скачки: ворота '+(R0.pi+1)+' з '+RACE_POSTS.length:'Скачки: до фінішу!',nt);
    let other=false; for(const e of G.racers){ if(e.ri>RACE_POSTS.length&&!e.fin){ e.fin=R0.t; } if(e.fin) other=true; }
    if(R0.pi>RACE_POSTS.length){ G.racers.forEach(e=>e.fin=0); raceEnd(!other); return; }
    if(other&&!R0.warned){ R0.warned=true; bark('Колаксай','Я перший! Ну ж бо, Аргісе, доганяй!',2.6); }
    if(other&&!R0.otherT) R0.otherT=R0.t;
    if(other&&R0.t-R0.otherT>40){ G.racers.forEach(e=>e.fin=0); raceEnd(false); } }
}
/* --- ancestors' shrine, the ford --- */
function honorShrine(){ J.shrineDone=true; if(!J.shrineSeen) addOpt('shrine','Вшануй предків на кургані біля шляху'); setOpt('shrine','done'); P.hp=100; P.arrows=MAXA; addWill(6,'вшанував предків');
  lines([['Аргіс','Діди й прадіди, ви тримали цей степ до мене. Дайте сили втримати його й мені.',4.4],[G.squad.length?'Аршак':'Аргіс',G.squad.length?'Чуєш? Вітер стих. Предки слухають.':'Вітер стих. Предки слухають.',3]]); }
function drinkHorse(){ P.stamina=100; P.tired=false; sfx.dig(); if(!J.drunk){ J.drunk=true; if(!J.ford) addOpt('drink','Напої коня біля броду'); setOpt('drink','done'); toast('Кінь напився: сили повні'); bark('Табіт','Добре. Тепер до самого кургану без зупинок.',3); } }
/* --- journey triggers --- */
function updateJourney(dt){
  const sq=G.squad.length>0;
  if(G.phase==='scout'){
    if(!J.leave&&dP(CAMP)>50){ J.leave=true; G.checkpoint={x:CAMP.x,z:CAMP.z-46}; if(sq) lines([['Табіт','Курган предків за рікою, на півдні. Коні свіжі, до вечора дійдемо.',4],['Борт','Тримайся стежки, Аргісе. Вона виведе до броду.',3.4],['Токсаріс','Кожен наконечник я перевірив сам. Не підведуть.',3.2]]); }
    if(!J.shrineSeen&&dP(SHRINE)<80){ J.shrineSeen=true; addOpt('shrine','Вшануй предків на кургані біля шляху'); if(sq) bark('Аршак','Глянь, святилище предків. Старі кажуть: хто вклониться тут, тому стріла летить пряміше.',4.4); }
    if(!J.ford&&P.pos.z>FORD.z&&P.pos.z-riverZ(P.pos.x)<45){ J.ford=true; addOpt('drink','Напої коня біля броду'); if(sq) bark('Табіт','Брід попереду. Напоїмо коней: далі до самих персів води не буде.',4); }
    if(!J.crossed&&P.pos.z<riverZ(P.pos.x)-14){ J.crossed=true; G.checkpoint={x:FORD.x,z:FORD.z-24}; if(sq) bark('Борт','Все. Далі земля їхня. Поки ми її не відберемо.',3.6); }
    if(!J.ref&&dP(REFUGE)<80) startRefugees();
    if(!J.tarpSeen&&dP(tarp.c)<75){ J.tarpSeen=true; addOpt('tarp','Проскач разом із табуном тарпанів'); if(sq) bark('Аршак','Тарпани! Дикий табун. Проскач поруч, якщо не боїшся.',3.6); }
    if(!J.dozorSeen){ for(const e of dozor) if(!e.dead&&dP(e.pos)<95){ J.dozorSeen=true; if(sq&&e.state==='patrol') bark('Табіт','Вершники на пагорбі. Перський дозор! Підберися тихо або бий швидко.',4.2); break; } }
    if(J.crossed&&!J.lookLine&&dP(LOOK)<90){ J.lookLine=true; G.checkpoint={x:LOOK.x+10,z:LOOK.z+30}; bark('Аргіс','Ось і курган предків. Звідти буде видно весь степ.',3.4); }
  }
  updateRefugees(dt); updateDozor(dt);
}
buildRefugees(); buildDozor(); buildTarpans(); buildSaigas(); buildLostKid(); buildPlaques();
/* quest markers over people who have something to ask */
const qMarks=new Map();
function questOpen(e){ if(e===G.cook) return G.q.saiga==='none'||G.q.saiga==='ret'; if(e===G.seer) return G.q.seer==='none'; if(e===G.mother) return G.q.kid==='none'||G.q.kid==='found'; if(G.racers&&e===G.racers[0]) return G.phase==='camp'&&G.q.race!=='done'&&G.race.state==='none'; return false; }
const beam2=new T3.Mesh(beam.geometry,new T3.MeshBasicMaterial({color:'#9fd4ff',map:beamTex,transparent:true,opacity:0.4,blending:T3.AdditiveBlending,depthWrite:false,side:T3.DoubleSide,fog:false})); beam2.visible=false; scene.add(beam2);
function updateQuestHUD(){
  for(const e of campNPC){ if(!e.quest) continue; let m=qMarks.get(e); if(!m){ m=document.createElement('div'); m.className='qmark'; m.textContent='!'; fxLayer.appendChild(m); qMarks.set(e,m); }
    const on=G.state==='play'&&questOpen(e)&&!G.talk&&dP(e.pos)<70; if(!on){ m.hidden=true; continue; }
    const s=toScreen(e.pos.x,e.pos.y+(e.kind==='scy'?3.9:(e.h.root.scale.y||1)*2.5+0.3),e.pos.z); m.hidden=!(s.z<1&&s.nx>-1&&s.nx<1&&s.ny>-1&&s.ny<1); if(!m.hidden){ m.style.left=s.x+'px'; m.style.top=s.y+'px'; } }
  // side quests get their own pale-blue beams, on-screen markers with distance, and edge arrows when off-screen
  const ST=G.state==='play'&&!G.cine?sideTargets():[];
  for(let i=0;i<Math.max(ST.length,sideUI.length);i++){
    if(!sideUI[i]){ const mk=document.createElement('div'); mk.className='sidemk'; mk.innerHTML='<i>◆</i><span></span>'; fxLayer.appendChild(mk);
      const ar=document.createElement('div'); ar.className='ind side'; fxLayer.appendChild(ar);
      const bm=new T3.Mesh(beam.geometry,beam2.material); scene.add(bm); sideUI.push({mk,ar,bm}); }
    const u=sideUI[i], t=ST[i];
    if(!t){ u.mk.hidden=true; u.ar.hidden=true; u.bm.visible=false; continue; }
    const d=dP(t), gy=groundH(t.x,t.z); u.bm.visible=d>8; const k=Math.max(1,d/70); u.bm.scale.set(k,1,k); u.bm.position.set(t.x,gy+30,t.z);
    const sc=toScreen(t.x,gy+(t.h||3),t.z), on=sc.z<1&&sc.nx>-0.95&&sc.nx<0.95&&sc.ny>-0.95&&sc.ny<0.95;
    if(on){ u.ar.hidden=true; u.mk.hidden=d<5; u.mk.style.left=sc.x+'px'; u.mk.style.top=sc.y+'px'; u.mk.lastChild.textContent=t.label+' · '+Math.round(d)+' м'; }
    else { u.mk.hidden=true; const q=edgePoint(sc); u.ar.hidden=false; u.ar.style.left=q.x+'px'; u.ar.style.top=q.y+'px'; u.ar.style.transform='rotate('+q.rot+'rad)'; u.ar.title=t.label; }
  }
}
const sideUI=[];
function sideTargets(){
  const L=[], q=G.q;
  if(q.saiga==='active'){ const a=saigas.filter(x=>!x.dead); if(a.length){ let x=0,z=0; a.forEach(o=>{x+=o.pos.x;z+=o.pos.z;}); L.push({x:x/a.length,z:z/a.length,label:'Сайгаки',h:2}); } }
  if(q.saiga==='ret') L.push({x:G.cook.pos.x,z:G.cook.pos.z,label:'До казана'});
  if(q.kid==='active') L.push({x:lostKid.pos.x,z:lostKid.pos.z,label:'Скілак',h:1.8});
  if(q.kid==='found') L.push({x:G.mother.pos.x,z:G.mother.pos.z,label:'Мати Скілака'});
  if(J.shrineSeen&&!J.shrineDone) L.push({x:SHRINE.x,z:SHRINE.z,label:'Святилище предків',h:5});
  if(J.ford&&!J.drunk&&G.phase==='scout') L.push({x:FORD.x,z:FORD.z,label:'Брід',h:1});
  if(J.ref==='active') L.push({x:REFUGE.x,z:REFUGE.z,label:'Біженці'});
  if(G.q.bard==='active'){ if(plaqueCount()>=3) L.push({x:G.bard.pos.x,z:G.bard.pos.z,label:'Сліпий співець'}); else for(const p of PLAQUES) if(!p.taken) L.push({x:p.x,z:p.z,label:'Золота бляшка',h:1}); }
  if(J.tarpSeen&&!J.tarpDone&&G.phase==='scout') L.push({x:tarp.c.x,z:tarp.c.z,label:'Тарпани',h:2.5});
  if(J.dozorWarn&&!J.dozorDone){ const r=dozor.find(e=>!e.dead); if(r) L.push({x:r.pos.x,z:r.pos.z,label:'Дозор',h:3.5}); }
  FEAT.sideMarks(L);
  return L.slice(0,5);
}


