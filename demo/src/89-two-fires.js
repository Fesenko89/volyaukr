/* =====================================================================================================
   89. TWO FIRES: two stealth episodes of the story.
   2.3 "Чужий вогонь": on the way home from the city of hides Argis comes upon a Persian post in a hollow and listens to it.
       What he hears (the grain goes by the train, the horses stand apart) is why the father sends him against the train and the horse lines.
       DEEDS.alien: heard | fought.
   4.4 "Вогні без людей" (Herodotus IV.134-136): Darius has gone to the bridge by night; the fires burn, the donkeys bray, the sick were
       left behind and told that they guard the camp. Argis goes through it and understands. DEEDS.left: told | water | silent.
   EP: the episode now going on. SH.ep: its guards for 86-stealth.js.
   ===================================================================================================== */
Object.assign(DEED_WORDS,{alien:['heard','fought'],left:['told','water','silent']});
{ const A=STORY[1][1], i=A.findIndex(q=>q[1]==='Місто зі шкіри'); A.splice(i+1,0,['','Чужий вогонь']); A.forEach((q,k)=>q[0]='2.'+(k+1)); const B=STORY[3][1], j=B.findIndex(q=>q[1]==='Дари'); B.splice(j+1,0,['','Вогні без людей']); B.forEach((q,k)=>q[0]='4.'+(k+1));
  STEP_FLAT.length=0; STEP_FLAT.push(...STORY.flatMap(([a,L],n)=>L.map(q=>({id:q[0],t:q[1],act:a,n})))); }
const EP={on:'',men:[],folk:[],fires:[],props:null,t:0,q:0,seen:{},over:null,calm:0};
{ const _n=stNow; stNow=function(){ if(EP.on==='alien') return '2.3'; if(EP.on==='fires') return '4.4'; const r=_n(); if(r==='4.4'||r==='4.1'&&STP.stage==='danube') return '4.5'; if(/^2\.[345]$/.test(r)) return '2.'+(+r[2]+1); return r; }; }
const EA={x:-116,z:-78}, EAS={x:-146,z:-116};
const epAt=(c,a,b)=>({x:c.x+a,z:c.z+b});
function epMan(p,f,o){ const e=mkEnt('sentry',p.x,p.z,f,Object.assign({hostile:true,hp:20,look:Object.assign({},PERS_LOOK,{tunic:o.tunic,hat:o.hat||'tiara',hatC:'#d6c39a',beard:o.beard||'#2a1c12'})},o.e||{})); e.state='patrol'; e.wps=o.wps||[p]; e.wi=0; e.baseFacing=f; if(o.sit){ e.job='sit'; e.sitF=f; } if(o.torch){ const t=torch(); e.h.handL.add(t); e.torch=t; } EP.men.push(e); return e; }
function epFire(x,z,k){ const F=addFire(x,z,k,{small:true}), L=mkPointLight(0xff8a3a,0,15,1.6); L.position.set(F.x,F.y+1.05,F.z); L.visible=false; LMGR.virt.push(L); const fl={L,f:F}; FIRE_LIGHTS.push(fl); EP.fires.push({F,fl}); }
function epClear(){ for(const e of EP.men.concat(EP.folk)) if(ents.includes(e)) removeEnt(e); for(const b of SH.bodies.slice()) if(ents.includes(b)) removeEnt(b); SH.bodies.length=0; SH.haul=null; CRA.haul=false; EP.men.length=EP.folk.length=0; for(const {F,fl} of EP.fires){ scene.remove(F.g); if(F.spot) scene.remove(F.spot); for(const [A,o] of [[fires,F],[LMGR.virt,fl.L],[FIRE_LIGHTS,fl]]){ const k=A.indexOf(o); if(k>=0) A.splice(k,1); } } EP.fires.length=0; if(EP.props){ scene.remove(EP.props); EP.props=null; } SH.ep=null; miniOff(); }
function epStealth(){ G.alarm=false; G.sus=0; EP.calm=0; SH.ep={men:EP.men,alarm:false,onAlarm(){ EP.calm=0; for(const e of EP.men){ if(e.dead) continue; e.job=null; if(e.h.clip&&!e.h.clip.sw) e.h.clip=null; e.state='idle'; } sfx.horn&&EP.on==='fires'&&sfx.horn(); miniOff(); setObjective('Бийся або відірвись від них',null); }}; }
/* saddles on the ground, skins of water and a bundle: a post for one night */
function epSaddles(c){ const w=new Kit(), F=new Kit(); for(const [a,b,r] of [[2.5,-0.6,0.5],[1.9,1.9,2.2],[-2.6,0.8,-1.2]]){ F.add(new T3.SphereGeometry(0.34,12,8),'#7a3f30',a,0.12,b,0,r,0,1.0,0.42,0.72); F.add(new T3.SphereGeometry(0.16,10,7),'#8d6a42',a+Math.sin(r)*0.5,0.12,b+Math.cos(r)*0.5,0.3,r,0,1,0.8,1.5); } for(const [a,b] of [[-0.5,2.9],[0.2,3.1],[3.2,1.2]]) F.add(new T3.SphereGeometry(0.21,12,9),'#5b3c26',a,0.17,b,0.2,a,0,1,0.85,1.35); for(const s of [-0.75,0.75]) w.rod(new V(s,-0.1,0),new V(s*0.94,0.95,0),0.03,OAK,5); w.rod(new V(-0.85,0.9,0),new V(0.85,0.9,0),0.022,WOOD[1],5); w.add(new T3.SphereGeometry(0.2,14,9,0,TAU,Math.PI*0.42,Math.PI*0.58),'#5a4a3a',0,0.62,0); w.rod(new V(0,0.9,0),new V(0,0.62,0),0.008,OAK,4);
  const g=new T3.Group(); for(const [k,m] of [[w,wagonMats().wood],[F,wagonMats().felt]]){ const o=new T3.Mesh(k.geo(),m); o.castShadow=o.receiveShadow=true; g.add(o); } g.position.set(c.x,groundH(c.x,c.z),c.z); return g; }

/* ---------- 2.3 the alien fire ---------- */
const EA_TALK=[['Перс',()=>LINE('alien.pers.01'),2.8],['Другий перс',()=>LINE('alien.druhyi.01'),4],['Перс',()=>LINE('alien.pers.02'),2.6],['Другий перс',()=>LINE('alien.druhyi.02'),4.4],['Перс',()=>LINE('alien.pers.03'),1.8],['Другий перс',()=>LINE('alien.druhyi.03'),4.6],['Перс',()=>LINE('alien.pers.04'),3.2],['Другий перс',()=>LINE('alien.druhyi.04'),3]];
function eaPlace(){ for(const e of EP.men) if(ents.includes(e)) removeEnt(e); for(const b of SH.bodies.slice()) if(ents.includes(b)) removeEnt(b); SH.bodies.length=0; EP.men.length=0; EP.q=0; EP.t=0; EP.over=null; const C=(a,b)=>epAt(EA,a,b);
  EP.talk=[epMan(C(-1.55,-0.5),Math.atan2(1.55,0.5),{tunic:'#30508f',sit:1}),epMan(C(0.5,-1.6),Math.atan2(-0.5,1.6),{tunic:'#7a5a2a',hat:'wrap',sit:1,beard:'#8a7a66'})];
  epMan(C(13,-9),0,{tunic:'#4d6a3a',torch:1,wps:[C(13,-9),C(4.5,-12),C(12,-1)]}); epMan(C(9,8),0,{tunic:'#6a3a4a',hat:'wrap',torch:1,wps:[C(9,8),C(-7,11),C(-12,5)]});
  orStand(EAS.x,EAS.z,Math.atan2(EA.x-EAS.x,EA.z-EAS.z)); HS.pos.set(EAS.x-3,0,EAS.z-1); HS.heading=0.8; HS.speed=0; P.hp=100; P.arrows=MAXA; G.checkpoint={x:EAS.x,z:EAS.z}; epStealth(); setObjective('Підкрадись і послухай, про що говорять біля вогню',EA); }
function epAlien(done){ AS.on=true; AS.st='alien'; EP.on='alien'; EP.done=done; EP.seen={}; FEAT.homeOn=true; orTime(0.96); xPut('Табіт',{x:EAS.x+1.8,z:EAS.z-1.6},0.7); EP.props=epSaddles(EA); scene.add(EP.props); epFire(EA.x,EA.z,0.34); { const H=makeHorse('#5a4030','#1a120d',null), x=EA.x+6.5, z=EA.z+5; H.root.position.set(x-EA.x,groundH(x,z)-groundH(EA.x,EA.z),z-EA.z); H.root.rotation.y=2.4; EP.props.add(H.root); EP.horse=H; } eaPlace();
  const X=(a,h,b)=>[EAS.x+a,h,EAS.z+b], F=(a,h,b)=>[EA.x+a,h,EA.z+b]; playScene([
    {d:4.6,p:[F(5.2,1.6,4.2),F(4.2,1.45,3.4)],l:[F(0,0.8,0.4),F(0,0.8,0.4)],say:[['Аргіс',LINE('alien.arhis.01'),3.4]]},
    {d:8.4,p:[X(2.6,1.55,2.4),X(2.3,1.5,2.1)],l:[X(0.7,1.4,-0.7),X(0.7,1.4,-0.7)],say:[['Табіт',LINE('alien.tabit.01'),2.4],['Аргіс',LINE('alien.arhis.02'),4]]}
  ],()=>{ banner('Чужий вогонь','Дорога додому, глупа ніч',3.6); setSneak(true); }); }
function eaTick(dt){ const L=EP.talk.filter(e=>!e.dead), d=dP(EA); if(!SH.ep) return;
  if(!SH.ep.alarm&&EP.over===null){ if(L.length<2){ EP.over='fought'; miniOff(); bark('Аргіс',LINE('alien.arhis.04'),3.4); setObjective('Повертайся до Табіт',EAS); return; }
    const near=d<12.5&&!P.mounted&&EP.talk.every(e=>e.job==='sit'&&(e.aw||0)<0.3); if(EP.wait>0) EP.wait-=dt; if(near&&!(EP.wait>0)){ const q=EA_TALK[EP.q++]; if(q){ bark(q[0],q[1](),q[2]); EP.wait=q[2]+0.5; } else { EP.over='heard'; miniOff(); addWill(4,'підслухав ворожу варту'); bark('Аргіс',LINE('alien.arhis.03'),3.6); setObjective('Тихо відійди до Табіт',EAS); return; } }
    if(d<26) mini('Розмова біля вогню',EP.q/EA_TALK.length,null,near||EP.wait>0&&d<12.5?'':'Підійди ближче, щоб розібрати слова'); else miniOff(); }
  if(EP.over&&!SH.ep.alarm&&dP(EAS)<5&&!BOR.busy) eaEnd(); }
function eaEnd(){ if(BOR.busy) return; BOR.busy=true; deed('alien',EP.over==='heard'?'heard':'fought'); codexOpen('alien'); fade(()=>{ BOR.busy=false; const f=EP.done; if(P.sneak) setSneak(false); epClear(); EP.on=''; xHide('Табіт'); FEAT.homeOn=false; f(); }); }
{ const _c=asCouncil; asCouncil=function(){ if(DEEDS.alien||NET.on||window.__SKIPEP) return _c(); epAlien(_c); }; }

/* ---------- 4.4 the fires without people ---------- */
const EF={x:PCAMP.x,z:PCAMP.z}, EFS={x:PCAMP.x-22,z:PCAMP.z+56};
const EFC={fire:epAt(EF,-6.5,13),ass:epAt(EF,11.4,-11),tent:epAt(EF,0,-24.5)}, EF_N={fire:'Вогнище без людей',ass:'Припнуті віслюки',tent:'Царський намет'};
function efPlace(){ for(const e of EP.men) if(ents.includes(e)) removeEnt(e); for(const b of SH.bodies.slice()) if(ents.includes(b)) removeEnt(b); SH.bodies.length=0; EP.men.length=0; EP.t=0; const C=(a,b)=>epAt(EF,a,b);
  epMan(C(-16,20),0,{tunic:'#4d6a3a',torch:1,wps:[C(-16,20),C(10,22),C(-2,16)]}); epMan(C(20,8),0,{tunic:'#7a5a2a',hat:'wrap',torch:1,wps:[C(20,8),C(21,-14),C(16,-4)]}); epMan(C(-15,-4),0,{tunic:'#30508f',torch:1,wps:[C(-15,-4),C(-12,-20),C(-7,-9)]}); epMan(C(3.4,-20),0.2,{tunic:'#7a1f2a',beard:'#6a5a4a',wps:[C(3.4,-20),C(-3.6,-19)]});
  orStand(EFS.x,EFS.z,Math.atan2(EF.x-EFS.x,EF.z-EFS.z)); HS.pos.set(EFS.x-3,0,EFS.z+3); HS.speed=0; HS.heading=2.6; P.hp=100; P.arrows=MAXA; G.checkpoint={x:EFS.x,z:EFS.z}; epStealth(); efGoal(); }
const efN=()=>Object.keys(EP.seen).length;
function efGoal(){ if(EP.over) setObjective('Повертайся до своїх',EFS); else if(efN()>=3) setObjective('Хтось кашляє біля царського намету',EP.sick&&EP.sick.pos); else setObjective('Зрозумій, що сталося в таборі: '+efN()+' з 3',EF); }
function epFiresGo(done){ EP.on='fires'; EP.done=done; EP.seen={}; EP.over=null; STP.stage='left'; G.phase='order'; FEAT.homeOn=false; fade(()=>{ hush(); for(const e of ents.slice()) if(e.hostile&&Math.hypot(e.pos.x-EF.x,e.pos.z-EF.z)<90) removeEnt(e); orTime(0.95); RAIN.next=Math.max(RAIN.next||0,500); if(P.mounted){ P.speed=0; dismountHorse(); }
    for(const [a,b,k] of [[-6.5,13,0.42],[7,15,0.36],[-13,6,0.34],[14,3,0.36],[-4,-6,0.4],[9,-17,0.34],[-10,-15,0.36]]) epFire(EF.x+a,EF.z+b,k);
    const S=(a,b,f,j,who,look)=>{ const p=epAt(EF,a,b), e=mkEnt('npc',p.x,p.z,f,{look:Object.assign({},PERS_LOOK,{hat:'wrap',hatC:'#cbb890',skin:'#a98468'},look),job:j,who}); e.jobFace=f; EP.folk.push(e); return e; };
    S(-14.6,6.6,1.9,'mourn','Хворий',{tunic:'#6a6250'}); S(-12.2,4.3,-0.4,'sit','Хворий',{tunic:'#5a4a3a'}); S(15.5,4.4,-2.3,'mourn','Поранений',{tunic:'#4a5a62',beard:'#7a7066'}); S(-3,-7.8,-0.5,'mourn','Хворий',{tunic:'#7a6a4a'}); EP.sick=S(-5.4,-22.6,1.2,'sit','Хворий перс',{tunic:'#4d4a6a',beard:'#9a9080'}); EP.sick.quest=efSick;
    efPlace(); squadFollow(); G.squad.forEach((e,i)=>{ e.mode='hold'; e.hold={x:EFS.x-4+i*3.4,z:EFS.z+6+(i%2)*2}; e.holdFace=2.7; e.pos.set(e.hold.x,groundH(e.hold.x,e.hold.z),e.hold.z); e.facing=2.7; });
    const X=(a,h,b)=>[EFS.x+a,h,EFS.z+b]; playScene([
      {d:6.4,p:[X(-9,7,10),X(-4,5.5,4)],l:[[EF.x,1,EF.z],[EF.x,1.5,EF.z-6]],say:[['Літопис',LINE('fires.litopys.01'),5]]},
      {d:9.6,p:[X(2.4,1.6,-2.8),X(2.1,1.56,-2.5)],l:[X(0,1.55,1),X(0,1.6,1)],say:[['Аршак',LINE('fires.arshak.01'),2.8],['Аргіс',LINE('fires.arhis.01'),2.8],['Аргіс',LINE('fires.arhis.02'),2.6]].filter(q=>q[0]!=='Аршак'||sqHas('Аршак'))}
    ],()=>{ banner('Вогні без людей','Перський табір, остання ніч',3.8); }); }); }
function efLook(k){ if(EP.seen[k]) return; EP.seen[k]=1; bark('Аргіс',{fire:LINE('fires.arhis.03'),ass:LINE('fires.arhis.04'),tent:LINE('fires.arhis.05')}[k],4.4); toast('Помічено: '+efN()+' з 3'); if(efN()===3) addWill(3,'зрозумів царську хитрість'); efGoal(); }
function efSick(){ if(EP.on!=='fires') return false; const e=EP.sick, N='Хворий перс'; if(EP.over){ return false; } if(efN()<3){ bark(N,LINE('fires.khvoryi.05'),3); return true; }
  const go=(k,L)=>()=>{ deed('left',k); speak(e,L,()=>{ EP.over=k; codexOpen('fires'); addWill(k==='silent'?1:4,k==='water'?'напоїв покинутого':k==='told'?'сказав покинутим правду':'пішов мовчки'); if(k==='told') for(const m of EP.men){ m.calmed=true; } efGoal(); }); };
  ask({e,who:N,text:LINE('fires.khvoryi.01'),opts:[{t:LINE('fires.arhis.06'),s:'Сказати правду: варта теж її почує',go:go('told',[['Аргіс',LINE('fires.arhis.06'),3.4],[N,LINE('fires.khvoryi.02'),4.6]])},{t:LINE('fires.arhis.07'),s:'Дати води й пораду',go:go('water',[['Аргіс',LINE('fires.arhis.07'),4],[N,LINE('fires.khvoryi.03'),3.8]])},{t:'Промовчати',s:'Піти, поки не прокинулись інші',go:go('silent',[[N,LINE('fires.khvoryi.04'),3]])}]}); return true; }
function efTick(dt){ if(!SH.ep) return; if(!SH.ep.alarm){ if(!EP.say1&&SH.watch.some(e=>_shd(e.pos,P.pos)<13)&&(EP.t+=dt)>1){ EP.say1=true; lines([['Вартовий',LINE('fires.vartovyi.01'),3.6],['Другий вартовий',LINE('fires.vartovyi.02'),3.2]]); } }
  if(EP.over==='told'&&!EP.sat){ EP.sat=true; for(const e of EP.men) if(!e.dead){ e.hostile=false; e.job='mourn'; e.state='idle'; e.kind='npc'; if(e.ring) e.ring.visible=false; } SH.ep.men=[]; }
  if(EP.over&&dP(EFS)<7&&!SH.ep.alarm&&!BOR.busy) efEnd(); }
function efEnd(){ if(BOR.busy) return; if(P.sneak) setSneak(false); SHE.armed=false; SHE.anim=0; SHE.dir=0; showWeapon(); SH.ep.men=[]; const X=(a,h,b)=>[EFS.x+a,h,EFS.z+b]; orStand(EFS.x,EFS.z,0.3); playScene([
    {d:9.4,p:[X(-2.2,1.7,3.6),X(-1.9,1.66,3.2)],l:[X(0.2,1.5,0),X(0.2,1.5,0)],say:[['Аргіс',LINE('fires.arhis.08'),4.2],['Табіт',LINE('fires.tabit.01'),2],['Аршак',LINE('fires.arshak.02'),2.6]].filter(q=>q[0]==='Аргіс'||sqHas(q[0]))},
    {d:7,p:[X(3,3,-3),X(2,9,4)],l:[[EF.x,1,EF.z],[EF.x,2,EF.z-10]],each:(dt,k)=>{ orTime2(lerp(0.99,1.12,k)); },say:[['Літопис',LINE('fires.litopys.02'),5.6]]}
  ],()=>{ BOR.busy=true; fade(()=>{ BOR.busy=false; const f=EP.done; epClear(); EP.on=''; f(); }); }); }
const orTime2=t=>{ t%=1; G.dayT=TOD.cur=TOD.target=t; };
{ const _b=startBridge; startBridge=function(){ if(DEEDS.left||DEEDS.bridge||NET.on||window.__SKIPEP) return _b(); epFiresGo(_b); }; }

/* ---------- joints ---------- */
/* a guard who sits by the fire uses the same clips as the people of the camp */
{ const _c=campMove; campMove=function(e,p){ if(e.sitF===undefined||e.job!=='sit') return _c(e,p); e.kind='npc'; try{ return _c(e,p); } finally{ e.kind='sentry'; } }; }
{ const _i=FEAT.inter; FEAT.inter=function(list){ if(!EP.on) return _i(list); const L=[]; _i(L); for(const q of L) if(/вартового|тіло/.test(q.label)||/коня|Сісти/.test(q.label)&&EP.over) list.push(q); if(SCN.on||G.talk||BOR.busy||P.mounted||P.dead||SH.act||SH.haul) return;
    if(EP.on==='fires'&&!(SH.ep&&SH.ep.alarm)){ for(const k in EFC) if(!EP.seen[k]&&dP(EFC[k])<(k==='tent'?6:4.2)) list.push({x:EFC[k].x,z:EFC[k].z,r:6,label:'Оглянути: '+EF_N[k].toLowerCase(),hold:0.5,go:()=>efLook(k)}); if(EP.sick&&!EP.over&&dP(EP.sick.pos)<2.8) list.push({x:EP.sick.pos.x,z:EP.sick.pos.z,r:2.8,label:'Нахилитися до хворого',go:efSick}); } }; }
{ const _s=FEAT.sideMarks; FEAT.sideMarks=function(list){ if(!EP.on) return _s(list); list.length=0; if(SCN.on) return; if(EP.on==='fires') for(const k in EFC) if(!EP.seen[k]&&dP(EFC[k])<46) list.push({x:EFC[k].x,z:EFC[k].z,label:'?',h:1.8}); }; }
{ const _q=questOpen; questOpen=function(e){ return EP.on?e===EP.sick&&!EP.over&&efN()>=3:_q(e); }; }
{ const _t=travelOK; travelOK=function(){ return !EP.on&&_t(); }; }
{ const _r=respawn; respawn=function(){ _r(); if(EP.on==='alien') eaPlace(); else if(EP.on==='fires'){ if(EP.over==='told'){ P.pos.set(EFS.x,0,EFS.z); return; } efPlace(); } }; }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); if(!EP.on||G.state!=='play') return; const dt=Math.min(real,0.05); if(EP.horse&&EP.on==='alien') animHorse(EP.horse,dt,0,true); if(SCN.on||P.dead||G.talk||BOR.busy) return;
    /* he got away, or nobody is left: the night grows quiet again */
    if(SH.ep&&SH.ep.alarm){ const L=EP.men.filter(e=>!e.dead&&!e.body&&ents.includes(e)&&e.hostile), far=L.every(e=>dP(e.pos)>34); EP.calm=!L.length?9:far?EP.calm+dt:0; if(EP.calm>4){ if(L.length&&EP.on==='alien'&&!EP.over){ BOR.busy=true; fade(()=>{ BOR.busy=false; eaPlace(); toast('Вони шукали до ранку. Спробуй іще раз, тихіше',true); }); return; } SH.ep.alarm=false; G.alarm=false; for(const e of L){ e.aw=0; e.state='patrol'; e.wary=0.18; } if(EP.on==='fires') efGoal(); else setObjective('Повертайся до Табіт',EAS); } }
    if(EP.on==='alien') eaTick(dt); else efTick(dt); }; }
{ const _g=tgTick; tgTick=function(){ _g(); tgWant('alien',EP.on==='alien',()=>tgRing(EA,[[-11,-13,3.4],[-5.5,-4.6,2.3],[3,-13,2.8],[-14,-1,2.8],[-4.6,7,2.2],[5.4,-4.8,2.2],[12,5,2.6],[2,13,2.8]])); if(EP.on==='fires') tgWant('camp',true,()=>tgRing(PCAMP,[[-22,30,3.4],[-6,34,3.2],[14,32,3.2],[30,18,3],[33,-6,3],[-14,20,2.4],[9,19,2.3],[26,-22,2.8]])); tgWant('tent',EP.on==='fires',()=>tgRing(PCAMP,[[-9.5,-24,2.2],[8.4,-23,2.1],[-18,-12,2.8],[4,8,2]])); }; }
{ const _l=FEAT.legacy; FEAT.legacy=function(L){ _l(L); if(DEEDS.alien==='heard') L.push('Чужа розмова біля вогню підказала, куди бити: по хлібу й конях.'); if(DEEDS.left) L.push({told:'Покинуті перси дізналися правду від ворога раніше, ніж від свого царя.',water:'Хворий перс випив води з рук скіфа й дожив до ранку.',silent:'Аргіс вийшов із покинутого табору мовчки.'}[DEEDS.left]); }; }
CODEX.push({id:'alien',t:'Мова ворога',s:'Геродот, IV.117, IV.128',x:'Перська і скіфська мови були спорідненими: обидві іранські, тож окремі слова воїни могли впізнати на слух. Геродот пише, що скіфи стерегли, коли перси виходять по їжу, і нападали саме тоді, а вночі тривожили табір. Сама розмова біля вогню вигадана.'},
  {id:'fires',t:'Вогні без людей',s:'Геродот, IV.134–136',x:'Коли скіфи посеред шикування кинулися за зайцем, Дарій зрозумів, що його не бояться. За порадою Гобрія він лишив у таборі хворих і слабких, припнув віслюків, звелів палити вогні, як завжди, і вночі пішов до Істру. Покинутим сказали, ніби цар іде в наступ, а вони стережуть табір. Уранці вони простягли до скіфів руки й розповіли все самі.'});
/* the silent night in the camp by the train: every third spearman walks a short beat, so a way through has to be waited for */
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); if(SH.beat||!stealth()||SH.ep) return; SH.beat=true; let n=0; for(const e of ents) if(e.kind==='spear'&&e.camp&&!e.dead&&n++%3===0){ const f=e.facing+Math.PI/2, x=e.pos.x, z=e.pos.z, W=[]; for(const s of [-7,7]){ const q={x:x+Math.sin(f)*s,z:z+Math.cos(f)*s}; if(!obstacles.some(o=>Math.hypot(o.x-q.x,o.z-q.z)<o.r+0.7)) W.push(q); } if(W.length) e.wps=W.length>1?W:[{x,z},W[0]]; e.wi=0; } }; }
