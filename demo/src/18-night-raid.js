/* ================= Chapter II: the night raid on the Persian horse lines ================= */
const PL={x:PCAMP.x-34,z:PCAMP.z-6}, RV={x:LOOK.x+10,z:LOOK.z+30};
const NIGHT={horses:[],sentries:[],dogs:[],built:false,cut:false,done:false,barkT:0,dogWarn:false};
G.sus=0;
const fadeEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity 1.2s;z-index:50'; document.body.appendChild(d); return d; })();
const susEl=(()=>{ const d=document.createElement('div'); d.id='susp'; d.style.cssText='position:fixed;top:70px;left:50%;transform:translateX(-50%);width:220px;text-align:center;font:600 12px/1.2 sans-serif;color:#e8dcc0;text-shadow:0 1px 3px #000;pointer-events:none;z-index:5';
  d.innerHTML='<div>Пильність варти</div><div style="margin-top:4px;height:7px;background:rgba(0,0,0,.45);border-radius:4px;overflow:hidden"><i style="display:block;height:100%;width:0;background:#e0b04a;transition:width .1s"></i></div>'; d.hidden=true; document.body.appendChild(d); return d; })();
function torch(){ const g=new T3.Group(); const st=new T3.Mesh(new T3.CylinderGeometry(0.035,0.04,0.8,5),mat('#4a3020')); st.position.y=0.15; g.add(st);
  const hd=new T3.Mesh(new T3.CylinderGeometry(0.07,0.05,0.16,6),new T3.MeshStandardMaterial({color:'#ffb050',emissive:new T3.Color('#ff7a20'),emissiveIntensity:2.5})); hd.position.y=0.6; g.add(hd);
  const gl=new T3.Sprite(glowMat.clone()); gl.scale.setScalar(1.3); gl.position.y=0.75; g.add(gl); g.userData.gl=gl; return g; }
function buildNight(){
  if(NIGHT.built) return; NIGHT.built=true;
  const wood=mat('#4a3424'), rope=mat('#b8a07a');
  // tether line: posts and a rope, horses tied along it
  for(const r of [-1,1]){ const z=PL.z+r*3.2; for(const x of [PL.x-9,PL.x+9]){ const p=new T3.Mesh(new T3.CylinderGeometry(0.1,0.12,1.8,6),wood); p.position.set(x,groundH(x,z)+0.9,z); p.castShadow=true; scene.add(p); obstacles.push({x,z,r:0.3}); }
    const rp=new T3.Mesh(new T3.CylinderGeometry(0.03,0.03,18,4).rotateZ(Math.PI/2),rope); rp.position.set(PL.x,groundH(PL.x,z)+1.45,z); scene.add(rp); }
  const coats=['#3a2c22','#5a4030','#2a201a','#7a5a3a','#c9a27a','#4a3020','#8a6a48','#1a1410'];
  for(let i=0;i<8;i++){ const r=i<4?-1:1, x=PL.x-6+(i%4)*4, z=PL.z+r*3.2+r*1.6; const H=makeHorse(coats[i],'#120d09',null); H.root.position.set(x,groundH(x,z),z); scene.add(H.root);
    NIGHT.horses.push({H,pos:new V(x,0,z),facing:r<0?0:Math.PI,speed:0,state:'tied',slot:i,home:{x,z}}); }
  // sentries with torches walk their rounds, dogs sleep by the line
  const P0=(dx,dz)=>({x:PL.x+dx,z:PL.z+dz});
  [[P0(-14,-9),P0(14,-9)],[P0(14,9),P0(-14,9)],[P0(-16,0),P0(-16,-12),P0(0,-14),P0(16,-12),P0(16,0),P0(0,12)]].forEach((wps,k)=>{
    const e=mkEnt('sentry',wps[0].x,wps[0].z,0,{hostile:true,hp:20,look:Object.assign({},PERS_LOOK,{tunic:['#30508f','#4d6a3a','#7a5a2a'][k],hat:k===1?'wrap':'tiara',hatC:'#d6c39a'})});
    e.state='patrol'; e.wps=wps; e.wi=1; const t=torch(); e.h.handL.add(t); e.torch=t; NIGHT.sentries.push(e); });
  for(let i=0;i<2;i++){ const d=makeDog(i?'#2a2420':'#5a4a3a',null,0); d.stay={x:PL.x+(i?11:-11),z:PL.z+rand(-1,1)}; d.pos.set(d.stay.x,0,d.stay.z); d.lie=true; dogs.push(d); NIGHT.dogs.push(d); }
}
function startNight(){
  fadeEl.style.opacity=1;
  setTimeout(()=>{
    buildNight(); G.night=true; G.phase='night'; TOD.cur=0.93; G.sus=0;
    G.alarm=false; G.pursuit=false;
    for(let i=ents.length-1;i>=0;i--){ const e=ents[i]; if(e.kind==='rider'&&e.hostile&&!e.camp) removeEnt(e); else if(e.kind==='rider'&&e.camp&&!e.dead){ e.state='idle'; e.pos.set(e.post.x,0,e.post.z); e.speed=0; } }
    if(prisoner&&!prisoner.dead) removeEnt(prisoner);
    for(const e of ents) if(e.kind==='hunter') removeEnt(e);
    if(!P.mounted){ HS.pos.set(RV.x+2,0,RV.z); mountHorse(); }
    P.pos.set(RV.x,0,RV.z); P.heading=Math.atan2(PL.x-RV.x,PL.z-RV.z); P.speed=0; CAM.yaw=P.heading; P.hp=100; P.fear=0;
    G.squad.forEach((e,k)=>{ e.mode='hold'; e.hold={x:RV.x-4+k*4,z:RV.z+5}; e.holdFace=P.heading; e.pos.set(e.hold.x,0,e.hold.z); });
    G.checkpoint={x:RV.x,z:RV.z};
    fadeEl.style.opacity=0; susEl.hidden=false;
    banner('Акт II · Ніч','Перські коні на прив\'язі',4);
    setObjective('Підкрадися до перських коней',PL); addOpt('n_silent','Не підніми тривоги');
    lines([['Табіт',LINE('night-raid.tabit.01'),4.2],['Аргіс',LINE('night-raid.arhis.01'),3.8],['Борт',LINE('night-raid.bort.01'),4.4]]);
  },1300);
}
function nightAlarm(){ if(NIGHT.alarmed) return; NIGHT.alarmed=true; G.sus=1; raiseAlarm(); setOpt('n_silent','fail'); bark('Вартовий',LINE('night-raid.vartovyi.01'),3);
  for(let i=0;i<4;i++){ const r=mkEnt('rider',PCAMP.x-20+i*3,PCAMP.z-14,-1.5,{hostile:true,hp:40,free:true,coat:'#2a2018',cloth:'#b8443a'}); r.state='chase'; r.pursuer=true; } }
function silentKill(e){ e.hp=0; e.silent=true; killEnt(e); NIGHT.silent=(NIGHT.silent||0)+1; floatText(e.pos.x,e.pos.y+2.4,e.pos.z,'Тихо','info'); }
function cutTether(){ NIGHT.cut=true; NIGHT.horses.forEach(h=>h.state='free'); sfx.dig(); toast('Прив\'язь перерізано');
  setObjective(P.mounted?'Жени табун до кургану':'Свисни коня (R) і жени табун до кургану',RV); bark('Аргіс',LINE('night-raid.arhis.02'),2.8); }
function updateNight(dt){
  if(!G.night||NIGHT.done) return;
  G.sus=Math.max(0,G.sus-dt*0.12);
  // dogs smell a rider or a running man from far, a creeping one only up close
  for(const d of NIGHT.dogs){ const dd=Math.hypot(d.pos.x-P.pos.x,d.pos.z-P.pos.z), R0=(P.mounted||P.speed>4.5)?16:P.sneak?3:6; if(dd<R0&&!P.dead){ G.sus=Math.min(1,G.sus+dt*0.55); NIGHT.barkT-=dt; d.lie=false; if(NIGHT.barkT<=0){ NIGHT.barkT=0.6; noise(0.12,500,1400,2,0.18); } if(!NIGHT.dogWarn){ NIGHT.dogWarn=true; bark('Аргіс',LINE('night-raid.arhis.03'),2.8); } } else d.lie=true; }
  if(G.alarm&&!NIGHT.alarmed) nightAlarm();
  if(G.sus>=0.98&&!NIGHT.alarmed) nightAlarm(); // the meter decays a hair every frame, so a strict 1 was never reached
  susEl.hidden=NIGHT.alarmed||NIGHT.cut&&dP(PL)>60; const bar=susEl.lastChild.firstChild; bar.style.width=(G.sus*100).toFixed(0)+'%'; bar.style.background=G.sus>0.6?'#d8452c':'#e0b04a';
  for(const e of NIGHT.sentries){ if(e.torch) e.torch.userData.gl.material.opacity=0.75+0.25*Math.sin(G.clock*13+e.phase); }
  // freed horses follow Argis in a loose bunch; riders can win some back
  const hx=Math.sin(P.heading), hz=Math.cos(P.heading);
  for(const h of NIGHT.horses){
    if(h.state==='free'){ const back=6+((h.slot/3)|0)*3.4, side=((h.slot%3)-1)*3.2; const tx=P.pos.x-hx*back+hz*side, tz=P.pos.z-hz*back-hx*side, fx=tx-h.pos.x, fz=tz-h.pos.z, fl=Math.hypot(fx,fz);
      if(fl>70){ /* left behind they do not stop: they come after him at a trot */ h.facing=turnTo(h.facing,Math.atan2(fx,fz),2*dt); h.speed=lerp(h.speed,8,dt*2); } else { const sp=fl>1.5?Math.min(fl*1.3,17.5):Math.min(P.speed,17); if(fl>0.6) h.facing=turnTo(h.facing,Math.atan2(fx,fz),3*dt); h.speed=lerp(h.speed,sp,Math.min(1,dt*2.5)); }
      for(const e of ents){ if(e.kind==='rider'&&!e.dead&&e.hostile&&Math.hypot(e.pos.x-h.pos.x,e.pos.z-h.pos.z)<3){ h.state='taken'; toast('Перси відбили коня',true); break; } } }
    else if(h.state==='taken'){ const fx=h.home.x-h.pos.x, fz=h.home.z-h.pos.z, fl=Math.hypot(fx,fz); if(fl>1){ h.facing=turnTo(h.facing,Math.atan2(fx,fz),3*dt); h.speed=lerp(h.speed,5,dt*2); } else h.speed=0; }
    h.pos.x+=Math.sin(h.facing)*h.speed*dt; h.pos.z+=Math.cos(h.facing)*h.speed*dt;
    h.H.root.position.set(h.pos.x,groundH(h.pos.x,h.pos.z),h.pos.z); h.H.root.rotation.y=h.facing; animHorse(h.H,dt,h.speed,h.state==='tied');
    if(h.speed>9){ h.dust=(h.dust||0)+dt*h.speed*0.3; if(h.dust>1){ h.dust=0; hoofDust(h.pos,h.facing,h.speed); } } }
  if(NIGHT.cut&&P.mounted&&dP(RV)<24){ const n=NIGHT.horses.filter(h=>h.state==='free'&&Math.hypot(h.pos.x-P.pos.x,h.pos.z-P.pos.z)<45).length; /* those who lag a little are waited for */ if(n>0){ NIGHT.wait=(NIGHT.wait||0)+dt; if(NIGHT.wait>12||n===NIGHT.horses.filter(h=>h.state==='free').length) finishNight(n); } }
  if(!NIGHT.cut&&P.mounted&&dP(PL)<45&&!NIGHT.mountWarn){ NIGHT.mountWarn=true; bark('Аргіс',LINE('night-raid.arhis.04'),2.6); }
}
/* one horse, two horses, five horses */
const NH=n=>[n+(n%10===1&&n!==11?' кінь':n%10>1&&n%10<5&&(n<12||n>14)?' коні':' коней'),n+(n%10===1&&n!==11?' вершника':' вершників')];
function finishNight(n){
  NIGHT.done=true; G.nightDone=true; G.nightHorses=n; susEl.hidden=true; hitRes('horses',n*5); addWill(6+n*2,'вивів перських коней'); if(!NIGHT.alarmed){ setOpt('n_silent','done'); addWill(10,'жодної тривоги'); }
  const q=NH(n), h=q[0], r=q[1];
  lines([['Табіт',LINE('night-raid.tabit.02',h),3],['Борт',LINE('night-raid.bort.02',r),3.6],['Аргіс',LINE('night-raid.arhis.05'),3.4]]);
  G.phase='end'; setObjective('Місію виконано',null); G.endT=8; }
