/* ================= Interactions & objectives ================= */
let opts=[];
function addOpt(id,text){ if(!opts.find(o=>o.id===id)){ opts.push({id,text,state:'open'}); renderOpts(); } }
function setOpt(id,state){ const o=opts.find(o=>o.id===id); if(o){ o.state=state; renderOpts(); } }
function renderOpts(){ ui.objOpt.innerHTML=''; for(const o of opts){ const li=document.createElement('li'); li.textContent=o.text; if(o.state!=='open') li.className=o.state; ui.objOpt.appendChild(li); } }
let objTarget=null;
function setObjective(text,target){ ui.objMain.textContent=text; objTarget=target; }
const ELDER_LATER={
  mount:['Борт, Аршак, Табіт і Токсаріс чекають біля твого коня. Не барися, сину.','Вже їду, батьку.'],
  camp:['Рід готується до кочівлі. Іди, коли будеш готовий.','Я готовий.'],
  free:['Ти повернувся живим, і це найкраща вість для роду. Відпочинь.','Дякую, батьку. Степ ще неспокійний.']};
function interactables(){
  const list=[];
  if(G.phase==='camp'&&G.race.state==='none') list.push({x:elder.pos.x,z:elder.pos.z,r:5,label:'Говорити з батьком',go:talkElder});
  else if(elder&&!elder.dead&&!G.talk&&!sayDone&&G.phase!=='talk'&&!elder.talking) list.push({x:elder.pos.x,z:elder.pos.z,r:4.2,label:'Говорити: Спаргапіс',go:()=>{ const L=ELDER_LATER[G.phase]||ELDER_LATER.free; elder.line=L[0]; elder.reply=L[1]; elder.who='Спаргапіс'; startTalk(elder); }});
  if(G.arch.state==='lost'&&G.archer&&!P.mounted) list.push({x:G.archer.pos.x,z:G.archer.pos.z,r:4.8,label:'Позмагатися з лучником ще раз',go:()=>{ G.arch.state='ready'; G.arch.pts=0; G.arch.round=0; ctStation(1); bark('Лучник',LINE('objectives.luchnyk.01'),2.8); trialUI(); }});
  if(G.phase==='scout') list.push({x:LOOK.x,z:LOOK.z,r:8,label:P.mounted?'Злізти з коня: на гребені вершника видно':'Оглянути степ з кургану',go:P.mounted?()=>{ P.speed=0; dismountHorse(); setSneak(true); }:scoutReveal});
  if(G.phase==='raid'||G.phase==='retreat'){ for(const w of pWagons) if(!w.burned && G.phase==='raid') list.push({x:w.x,z:w.z,r:4.6,label:'Підпалити віз',go:()=>burnWagon(w)}); }
  if(!G.well && ['raid','retreat','ambush','prisoner'].includes(G.phase)) list.push({x:WELL.x,z:WELL.z,r:4.5,label:'Засипати криницю',hold:2.2,go:fillWell});
  if(G.phase==='prisoner'&&prisoner) list.push({x:prisoner.pos.x,z:prisoner.pos.z,r:5,label:'Підійти до полоненого',go:openChoice});
  if(G.night&&!NIGHT.alarmed&&!P.mounted) for(const e of NIGHT.sentries){ if(e.dead) continue; const d=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); const behind=Math.abs(angDiff(e.facing,Math.atan2(P.pos.x-e.pos.x,P.pos.z-e.pos.z)))>1.9; if(d<2.6&&behind) list.push({x:e.pos.x,z:e.pos.z,r:2.6,label:'Тихо зняти вартового',go:()=>silentKill(e)}); }
  if(G.night&&!NIGHT.cut&&!P.mounted&&dP(PL)<7) list.push({x:PL.x,z:PL.z,r:7,label:'Перерізати прив\'язь',hold:2.4,go:cutTether});
  for(const p of PLAQUES) if(!p.taken&&dP(p)<2.6&&Math.abs(P.pos.y-p.y)<1.6) list.push({x:p.x,z:p.z,r:2.6,label:'Підняти золоту бляшку',go:()=>takePlaque(p)});
  if(!J.shrineDone&&dP(SHRINE)<7.5) list.push({x:SHRINE.x,z:SHRINE.z,r:7.5,label:'Вшанувати предків',hold:1.6,go:honorShrine});
  if(P.mounted&&waterDepth(P.pos.x,P.pos.z)>0.05) list.push({x:P.pos.x,z:P.pos.z,r:1,label:'Напоїти коня',hold:1.4,go:drinkHorse});
  if(lostKid&&(G.q.kid==='none'||G.q.kid==='active')&&!lostKid.dead) list.push({x:lostKid.pos.x,z:lostKid.pos.z,r:5,label:'Забрати хлопця додому',go:kidFound});
  if(!G.talk&&!sayDone) for(const e of campNPC){ if(e.quest&&e.pos&&!e.dead&&!e.talking&&(e.mode===undefined||e.mode==='idle')) { list.push({x:e.pos.x,z:e.pos.z,r:e.kind==='scy'?5.5:4.8,label:'Говорити: '+e.who.toLowerCase(),go:()=>e.quest()}); continue; }
    if(e.reply&&e.pos&&!e.dead&&!e.asleep&&!(e===G.archer&&G.arch.state!=='idle'&&G.arch.state!=='done')) list.push({x:e.pos.x,z:e.pos.z,r:4.8,label:'Говорити: '+e.who.toLowerCase(),go:()=>startTalk(e)}); }
  FEAT.inter(list);
  return list;
}
let holdT=0, curAct=null;
function updateInteract(dt){
  let best=null,bd=1e9;
  if(!P.dead && !G.cine){ const look=(typeof NAMEP!=='undefined'&&NAMEP.e&&NAMEP.e.pos)?NAMEP.e.pos:null;
    for(const it of interactables()){ const d=Math.hypot(it.x-P.pos.x,it.z-P.pos.z); if(d>=it.r) continue;
      let sc=d; if(d>0.6){ const a=Math.atan2(it.x-P.pos.x,it.z-P.pos.z), fa=Math.min(Math.abs(angDiff(P.heading,a)),Math.abs(angDiff(CAM.yaw,a))); sc=d*(1+1.4*fa/Math.PI); }
      if(look&&Math.hypot(it.x-look.x,it.z-look.z)<0.4) sc*=0.45;
      if(sc<bd){bd=sc;best=it;} } }
  if(!best||(curAct&&best.label!==curAct.label)) holdT=0;
  curAct=best;
  ui.prompt.hidden=!best; ui.tAct.classList.toggle('on',!!best);
  if(!best){ ui.promptProg.hidden=true; return; }
  ui.promptText.textContent=(isTouch?'Дія: ':'[E] ')+best.label+(best.hold&&P.speed>3?' (зупинись)':'');
  if(best.hold){
    ui.promptProg.hidden=false;
    if(actHeld && P.speed<3){ holdT+=dt; if(Math.random()<dt*6) sfx.dig(); } else holdT=Math.max(0,holdT-dt*2);
    ui.promptProg.firstChild.style.transform='scaleX('+clamp(holdT/best.hold,0,1)+')';
    if(holdT>=best.hold){ holdT=0; best.go(); }
  } else { ui.promptProg.hidden=true; if(G.time-actPressed<0.25){ actPressed=-9; best.go(); } }
}
function startTalk(e){
  G.talk={e}; e.talking=true; P.speed=0; if(P.drawing){P.drawing=false;aimLine.visible=false;}
  lines([[e.who,e.line,Math.max(3,e.line.length*0.06)],['Аргіс',e.reply,Math.max(2.6,e.reply.length*0.06)]],()=>{ e.talking=false; G.talk=null; });
}
function talkElder(){
  G.phase='talk'; G.talk={e:elder}; setObjective('Слухай батька',null);
  lines([
    ['Спаргапіс',LINE('objectives.sparhapis.01'),4.5],
    ['Спаргапіс',LINE('objectives.sparhapis.02'),4.8],
    ['Спаргапіс',LINE('objectives.sparhapis.03'),4]
  ],()=>elderSends(f=>f()));
}
/* the end of the talk is the same in the wagon and at the council (67h): wrap may put something between the last word and the road */
function elderSends(wrap){ askFather(()=>{ G.talk={e:elder}; lines([
    ['Спаргапіс',LINE('objectives.sparhapis.04'),4],
    ['Аргіс',LINE('objectives.arhis.01'),2.5]
  ],()=>wrap(()=>{ G.talk=null; G.phase='mount'; spawnSquad(); setObjective(isTouch?'Сідай на коня: кнопка коня':'Сідай на коня: клавіша R',HS.pos); toast(isTouch?'Кнопка коня: сісти в сідло або покликати коня':'R: сісти на коня або свистом покликати його'); toast('У таборі ще є кому допомогти: шукай знак «!»'); })); });
}
function scoutReveal(){
  G.phase='reveal'; setObjective('Огляд',null);
  const d=new V(PCAMP.x-LOOK.x,0,PCAMP.z-LOOK.z).normalize();
  G.cine={t:0,dur:7,pos:new V(LOOK.x-d.x*4+6,groundH(LOOK.x,LOOK.z)+18,LOOK.z-d.z*4+4),look:new V(PCAMP.x,0,PCAMP.z)};
  G.squad.forEach((e,k)=>{ e.pos.set(LOOK.x+12+k*3,0,LOOK.z+16+k*2); e.speed=0; });
  P.speed=0;
  lines([
    ['Аргіс',LINE('objectives.arhis.02'),3.6],
    ['Аргіс',LINE('objectives.arhis.03'),3.6]
  ].concat(G.warned?[['Табіт',LINE('objectives.tabit.01'),3.6]]:[]),()=>{
    G.cine=null; ui.army.hidden=false; G.phase='raid'; G.checkpoint={x:LOOK.x+6,z:LOOK.z-12};
    banner('Обоз Дарія','Хліб, вода і коні',3);
    setObjective('Підпали перський обоз: 0 / 4',{x:PCAMP.x,z:PCAMP.z});
    addOpt('well','Засип криницю на шляху персів'); addOpt('forage','Розжени фуражирів у полі');
    setTimeout(()=>{ if(G.phase==='raid') startHerdEvent(); },2500);
    if(G.warned){ for(let i=0;i<3;i++) mkEnt('spear',PCAMP.x-24+i*5,PCAMP.z+8,-0.6,{hostile:true,hp:45,camp:true}); for(let i=0;i<2;i++) mkEnt('rider',PCAMP.x+10+i*3,PCAMP.z+6,0,{hostile:true,hp:40,camp:true}); }
  });
}
function burnWagon(w){
  w.burned=true; G.burned++; sfx.fire(); FEAT.smokeColumn(w.x,w.z);
  const wf=addFire(w.x,w.z,0.9,{light:true,fear:true,lift:0.6}); wf.born=G.time;
  w.g.traverse(o=>{ if(o.isMesh){ o.material=o.material.clone(); o.material.color.multiplyScalar(0.35); } });
  hitRes('food',15); hitRes('morale',3); raiseAlarm();
  floatText(w.x,3,w.z,'Обоз горить','info');
  if(G.burned>=4){ startRetreat(); }
  else setObjective('Підпали перський обоз: '+G.burned+' / 4',{x:PCAMP.x,z:PCAMP.z});
}
function fillWell(){
  G.well=true; setOpt('well','done'); hitRes('water',35);
  G.wellWater.material.color.set('#5a3b24');
  addWill(10,'пожертвував криницею');
  bark('Аргіс',LINE('objectives.arhis.04'),4);
}
function startRetreat(){
  G.phase='retreat'; G.pursuit=true; G.checkpoint={x:-40,z:-30};
  banner('Перси женуться','Заведи погоню в балку',3);
  lines([['Аргіс',LINE('objectives.arhis.05'),3.8]]);
  setObjective('Заведи погоню в балку',{x:RAVINE.x,z:RAVINE.z});
  for(const e of ents) if(e.kind==='rider'&&!e.dead){ e.pursuer=true; e.state='chase'; }
  for(let i=0;i<2;i++){ const r=mkEnt('rider',PCAMP.x-14+i*3,PCAMP.z+4,0,{hostile:true,hp:40,camp:true,coat:'#2a2018',cloth:'#b8443a'}); r.pursuer=true; r.state='chase'; }
}
function startAmbush(){
  G.phase='ambush';
  const n=clamp(1+Math.floor(P.will/25),1,4); G.hunters=n;
  const spots=[[-70,-30],[-92,-60],[-60,-56],[-96,-36]];
  for(let i=0;i<n;i++) mkEnt('hunter',spots[i][0],spots[i][1],0,{look:SCY[i]});
  if(n>=3) lines([['Мисливець',LINE('objectives.myslyvets.01'),3.5]]);
  else if(n===2) lines([['Мисливець',LINE('objectives.myslyvets.02'),3.2]]);
  else lines([['Мисливець',LINE('objectives.myslyvets.03'),3.2]]);
  toast('У засідці мисливців: '+n);
  setObjective('Розбий переслідувачів',null);
}
function updatePhases(dt){
  if(G.nightT>0){ G.nightT-=dt; if(G.nightT<=0){ G.nightT=0; startNight(); } }
  if(G.phase==='retreat'){
    if(Math.hypot(P.pos.x-RAVINE.x,P.pos.z-RAVINE.z)<18) startAmbush();
  }
  if(G.phase==='retreat'||G.phase==='ambush'){
    const left=ents.filter(e=>e.pursuer&&!e.dead&&e.state!=='flee');
    if(G.phase==='ambush' && left.length<=1 && left.length>0){ left.forEach(e=>{ e.state='flee'; e.flee=true; }); }
    if(left.length===0 || (G.phase==='ambush'&&left.every(e=>e.state==='flee'))){
      G.phase='prisoner'; G.pursuit=false;
      lines([['Аргіс',LINE('objectives.arhis.06'),3.4]].concat(G.squad.some(e=>e.who==='Борт'&&!e.dead)?[['Борт',LINE('ash.bort.03'),2.8],['Аргіс',LINE('ash.arhis.12'),1.4],['Борт',LINE('ash.bort.04'),2.8]]:[]));
      const px=RAVINE.x+6, pz=RAVINE.z+4;
      prisoner=mkEnt('prisoner',px,pz,rand(0,TAU),{look:Object.assign({},PERS_LOOK,{tunic:'#8a7a5a',hat:'wrap',hatC:'#e6dcc4',beard:null})});
      setObjective('У балці лишився поранений перс',{x:px,z:pz});
    }
  }
  if(!['camp','talk','mount','scout','reveal'].includes(G.phase)){
    const fl=ents.filter(e=>e.kind==='forager'&&!e.dead);
    if(!G.foragersDone && fl.every(e=>e.state==='flee') ){ G.foragersDone=true; setOpt('forage','done'); }
  }
  // hit-and-retreat: dealt damage up close, then broke contact without being hurt
  const cb=combatants(); let nd=1e9; for(const e of cb){ const d=dist2(e.pos,P.pos); if(d<nd) nd=d; }
  if(nd<11) P.lastClose=G.time;
  P.hrCd-=dt;
  if(P.hrCd<=0 && P.hrCount<6 && G.time-P.lastDealt<7 && G.time-P.lastClose<7 && !P.hurtSince && nd>24 && P.lastDealt>0){
    P.hrCount++; P.hrCd=9; P.lastDealt=-99; hitRes('morale',2); addWill(4,'удар і відхід');
  }
}
function openChoice(){
  G.state='choice'; G.talk={e:prisoner}; unlockMouse(); ui.choice.hidden=false; P.speed=0; if(P.drawing){ P.drawing=false; aimLine.visible=false; }
  const ok=P.will>=50; const b=$('#choiceMsg'); b.disabled=!ok; $('#choiceMsgNote').textContent=ok?'Твоя Воля дозволяє цей вибір':'Потрібна Воля 50, зараз '+Math.round(P.will);
}
function choose(c){
  if(G.state!=='choice') return;
  if(c===2 && P.will<50) return;
  ui.choice.hidden=true; G.state='play'; G.choice=c; G.talk.until=G.time+3.5; canvas.focus(); lockMouse();
  if(c===0){ lines([['Аргіс',LINE('objectives.arhis.07'),2.6]]); if(prisoner){ killEnt(prisoner); } }
  else if(c===1){ addWill(15,'відпустив полоненого'); lines([['Аргіс',LINE('objectives.arhis.08'),3.2]]); if(prisoner){ prisoner.kind='herder'; prisoner.state='run'; prisoner.runTo=PCAMP; } }
  else { addWill(25,'відпустив із посланням'); hitRes('morale',15); lines([['Аргіс',LINE('objectives.arhis.09'),3.8]]); if(prisoner){ prisoner.kind='herder'; prisoner.state='run'; prisoner.runTo=PCAMP; } }
  G.phase='dusk'; setObjective('Повертайся до кургану, до загону',{x:RV.x,z:RV.z}); G.nightT=7;
}

