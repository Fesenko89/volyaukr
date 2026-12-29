/* =====================================================================================================
   THE ORDER OF THE STORY. One spine for the whole script, act by act: every mission opens only after the one before it.
   Before this the first talk with the father sent Argis straight to the Persian camp (act II, 2.4), and all of act I stayed a side road.
   Here are: the list of missions (STORY), what is going on now (stNow), the objective of act I step by step (stStep), the gates,
   the first mission on the hill (script 1.1), the father's errand (1.2) and the list "Шлях воїна" on the pause screen.
   DEEDS.steppe: read; DEEDS.errand: bread; DEEDS.guest: yes (the talk at the gate of the village).
   ===================================================================================================== */
Object.assign(DEED_WORDS,{steppe:['read'],errand:['bread'],guest:['yes']});
const STORY=[
  ['Акт I. Хліб',[['1.1','Степ'],['1.2','Табір'],['1.3','Дорога і Дніпро'],['1.4','Село орачів'],['1.5','Злиток'],['1.6','Чорний ліс'],['1.7','Удома']]],
  ['Акт II. Дим',[['2.1','Попіл'],['2.2','Місто зі шкіри'],['2.3','Рада'],['2.4','Обоз'],['2.5','Коні']]],
  ['Акт III. Наказ',[['3.1','«Спали поля»'],['3.2','Ворота'],['3.3','Борт вибирає'],['3.5','Ніч без зірок'],['3.7','Батько']]],
  ['Акт IV. Рештки',[['4.1','Випалений степ'],['4.2','Поле'],['4.3','Дари'],['4.4','Міст']]],
  ['Акт V. Повернення',[['5.1','Зарина'],['5.2','Олень'],['5.3','Спаргапіс'],['5.4','Ворота'],['5.5','Трава']]]];
const ST={now:'',t:0,on:'',seen:{},obj:'',log:[]}, S11={x:108,z:492,h:1.05};
const STEP_FLAT=STORY.flatMap(([a,L],i)=>L.map(q=>({id:q[0],t:q[1],act:a,n:i})));
const stAct1=()=>G.phase==='camp'&&!DEEDS.eve&&!NET.on;
function stNow(){
  if(G.phase==='free'||G.freeRoam) return '';
  if(AV.done) return '';
  if(AV.on) return {zaryna:'5.1',tell:'5.1',barrow:'5.2',earth:'5.2',mound:'5.2',ink:'5.2',inked:'5.2',father:'5.3',ride:'5.4',shut:'5.4',x:'5.4',gate:'5.4'}[AV.st]||(AV.st?'5.5':'5.1');
  if(OR.on) return DEEDS.pass?'3.7':DEEDS.grain?(OR.st==='night'||OR.st==='night0'||NB.on?'3.5':'3.3'):inLand(P.pos.x)?'3.2':'3.1';
  if(RF.on) return '4.2'; if(GIFTS.on) return '4.3'; if(STP.on) return STP.stage==='danube'||STP.stage==='end'?'4.4':'4.1'; if(STP.done) return '4.4'; if(G.nightDone) return '2.5';
  if(G.night) return '2.5'; if(G.phase!=='camp'&&G.phase!=='talk') return '2.4';
  if(DEEDS.city) return '2.3'; if(DEEDS.ash) return '2.2'; if(DEEDS.eve) return '2.1';
  if(DEEDS.camp) return '1.7'; if(DEEDS.ingot) return '1.6'; if(DEEDS.guest) return '1.5'; if(DEEDS.cargo) return '1.4';
  if(DEEDS.word&&DEEDS.errand) return '1.3'; return DEEDS.steppe?'1.2':'1.1'; }
/* what Argis has to do in act I: text and place. In this order and no other */
function stStep(){ const away=!inLand(P.pos.x), T=XF('Токсаріс');
  if(!DEEDS.steppe) return null;
  if(!DEEDS.errand) return ['father','Поговори з батьком, Спаргапісом, у його кибитці',elder.pos];
  if(!DEEDS.word) return ['zarina','Попрощайся з Бортовою родиною біля крайньої кибитки',XR.zar.pos];
  if(!DEEDS.cargo) return ['road','Рушай з возами до Борисфену: дорога від стовпа на заході',WPOST];
  if(!DEEDS.camp&&away) return ['back','Повертайся до села орачів: дорога від стовпа на заході',WPOST];
  if(!DEEDS.guest) return ['guest','Поговори зі старійшиною орачів біля брами',SL.elder.pos];
  if(!DEEDS.ingot) return ['ingot','Знайди Токсаріса біля комори: час торгувати',T.pos];
  if(!DEEDS.camp) return ['forest','Вези зброю до Чорного лісу: стежка на північ від села',FPOST];
  return away?['eve','Удома',null]:['home','Час додому: пліт чекає на пристані',xLanding()]; }
const stBusy=()=>PRO.on||PRO.pend||SCN.on||G.talk||ASK.open||BOR.busy||XR.st||FR.on||HM.on||AS.on||D.on||G.duelOn||G.cine||P.dead||sayDone||ST.on||G.race&&G.race.state!=='none'||busyGame();

/* ---------- 1.1 the steppe: a hill above the camp, three signs, Bort ---------- */
const SIGN=[
  {k:'grass',a:7,b:16,t:'Прочитати траву',l:'Прим\'ята трава',h:0.8},
  {k:'birds',a:-9,b:30,t:'Придивитися до птахів',l:'Птахи знялися',h:9},
  {k:'dust',a:3,b:43,t:'Придивитися до пилу',l:'Пилок над балкою',h:2.2}].map(q=>{ const s=Math.sin(S11.h), c=Math.cos(S11.h); return Object.assign(q,{x:S11.x+s*q.b+c*q.a,z:S11.z+c*q.b-s*q.a}); });
ST.g=new T3.Group(); ST.g.visible=false; scene.add(ST.g);
(function signs(){ const [g,b]=SIGN, r=mulberry(11);
  /* grass laid down by lying animals: three beds with the stalks all one way, and small two-toed prints between them */
  const k=new Kit(); for(const [ox,oz,R] of [[0,0,1.1],[2.1,1.3,0.9],[-1.2,2.3,0.85]]) for(let i=0;i<120;i++){ const a=r()*TAU, d=Math.sqrt(r())*R, x=g.x+ox+Math.sin(a)*d, z=g.z+oz+Math.cos(a)*d*0.7, y=groundH(x,z)+0.03+r()*0.03, f=0.8+0.35*(r()-0.5)+a*0.05, L=0.22+r()*0.2; k.rod(new V(x,y,z),new V(x+Math.sin(f)*L,y+0.015+r()*0.03,z+Math.cos(f)*L),0.006,['#b59a58','#9c8444','#c8b070'][i%3],3); }
  for(let i=0;i<34;i++){ const u=i/34, x=g.x+lerp(0.6,6.4,u)+(r()-0.5)*0.5, z=g.z+lerp(1.4,9,u)+(r()-0.5)*0.5, y=groundH(x,z)+0.02; for(const s of [-0.016,0.016]) k.add(new T3.SphereGeometry(0.02,6,4),'#3a2c1c',x+s,y,z,0,0.6,0,0.7,0.3,1.7); }
  const o=new T3.Mesh(k.geo(),wagonMats().felt); o.receiveShadow=true; ST.g.add(o); })();
/* rooks gone up in alarm: a loose flock that sweeps wide and high round the place and does not sit down. Two draws for all of them */
const ROOK=(()=>{ const N=26, r=mulberry(29), K=new Kit(), dk='#17161b', md='#24222a', m=new T3.MeshStandardMaterial({vertexColors:true,roughness:0.72,side:T3.DoubleSide});
  K.add(new T3.SphereGeometry(0.075,10,8),dk,0,0,0,0,0,0,0.85,0.8,2.2); K.add(new T3.SphereGeometry(0.043,8,6),dk,0,0.022,0.185,0,0,0,0.9,0.9,1.15); K.add(new T3.ConeGeometry(0.015,0.075,5),'#8d8880',0,0.014,0.262,XHP,0,0);
  const fan=[]; for(let i=0;i<6;i++){ const a=(i/6-0.5)*0.62, b=((i+1)/6-0.5)*0.62, L=q=>0.215-0.05*Math.abs(q)/0.31; fan.push(0,0.01,-0.12, Math.sin(b)*L(b),0,-0.12-Math.cos(b)*L(b), Math.sin(a)*L(a),0,-0.12-Math.cos(a)*L(a)); } const flat=a=>{ const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(a,3)); g.computeVertexNormals(); return g; }; K.add(flat(fan),md,0,0,0);
  /* the wing: the arm goes a little forward, the hand back, five feathers stand apart at the tip */
  const W=new Kit(), tri=(a,b,c)=>[...a,...b,...c], q=[]; const S=[[0,0.075,-0.10],[0.10,0.105,-0.115],[0.20,0.115,-0.115],[0.30,0.085,-0.105]], y=x=>0.03*Math.sin(x/0.46*Math.PI); for(let i=0;i<3;i++){ const [x0,a0,b0]=S[i],[x1,a1,b1]=S[i+1]; q.push(...tri([x0,y(x0),a0],[x0,y(x0)-0.012,b0],[x1,y(x1),a1]),...tri([x1,y(x1),a1],[x0,y(x0)-0.012,b0],[x1,y(x1)-0.012,b1])); }
  for(let i=0;i<5;i++){ const u=i/4, z0=lerp(0.080,-0.085,u), a=lerp(0.30,1.15,u), L=lerp(0.17,0.10,u)*(i===1?1.08:1), ex=0.29+Math.cos(a)*L, ez=z0-Math.sin(a)*L; q.push(...tri([0.29,y(0.29),z0+0.022],[0.29,y(0.29),z0-0.028],[ex,y(0.29)-0.004+0.014*(1-u),ez])); } W.add(flat(q),dk,0,0,0);
  const body=new T3.InstancedMesh(K.geo(),m,N), wing=new T3.InstancedMesh(W.geo(),m,N*2); for(const o of [body,wing]){ o.frustumCulled=false; o.visible=false; o.userData.live=true; scene.add(o); }
  const B=[]; for(let i=0;i<N;i++) B.push({lag:(r()-0.5)*0.62,out:(r()-0.5)*20,up:(r()-0.5)*9,p:r()*TAU,f:3.6+r()*0.9,ph:r()*TAU,s:0.95+r()*0.22,x:0,y:0,z:0,ro:0,g:0});
  return {N,B,body,wing,t:0,gone:0,cx:0,cz:0,n:0}; })();
const _rk={m:new T3.Matrix4(),w:new T3.Matrix4(),q:new T3.Quaternion(),e:new T3.Euler(0,0,0,'YXZ'),p:new V(),s:new V()};
/* leave: the place is behind him, the flock makes off over the steppe and is not seen again */
function rookTick(dt,leave){ const R=ROOK, b=SIGN[1]; if(leave){ if(!R.n) return; R.gone+=dt; if(R.gone>40){ R.n=0; R.body.visible=R.wing.visible=false; return; } } else { R.gone=0; if(!R.n){ R.n=1; R.t=0; R.body.visible=R.wing.visible=true; } }
  R.t+=dt; const T=R.t, gy=groundH(b.x,b.z), rise=1-Math.exp(-T*0.35), k=_rk;
  for(let i=0;i<R.N;i++){ const o=R.B[i], a=T*0.215+o.lag+0.10*Math.sin(T*0.31+o.p), rad=46+9*Math.sin(T*0.11)+o.out+3*Math.sin(T*0.47+o.p*2), go=R.gone*R.gone*0.12+R.gone*2;
    const x=b.x+Math.sin(a)*rad+go*Math.sin(S11.h+1.2), z=b.z+Math.cos(a)*rad*0.86+go*Math.cos(S11.h+1.2), y=gy+lerp(9,27,rise)+4*Math.sin(T*0.17)+o.up*rise+1.4*Math.sin(T*0.7+o.p*3)+R.gone*0.5;
    const vx=(x-o.x)/Math.max(dt,1e-3), vy=(y-o.y)/Math.max(dt,1e-3), vz=(z-o.z)/Math.max(dt,1e-3), sp=Math.hypot(vx,vz); if(dt>0&&sp<60){ const h=Math.atan2(vx,vz), was=o.h===undefined?h:o.h, turn=Math.atan2(Math.sin(h-was),Math.cos(h-was)); o.ro=lerp(o.ro,clamp(-turn/dt*0.85,-0.7,0.7),1-Math.exp(-dt*3)); o.pi=lerp(o.pi||0,clamp(-vy/Math.max(sp,1),-0.5,0.5),1-Math.exp(-dt*4)); o.h=h; } o.x=x; o.y=y; o.z=z;
    /* a few beats, then a glide on spread wings */
    const beat=Math.sin(T*0.55+o.p*4)>-0.25||T<4?1:0; o.g=lerp(o.g,beat,1-Math.exp(-dt*4)); o.ph+=dt*o.f*TAU*lerp(0.5,1,o.g); const s=Math.sin(o.ph), f=lerp(0.10,0.12+0.62*s+0.08*Math.sin(o.ph*2),o.g);
    k.q.setFromEuler(k.e.set(o.pi||0,o.h||0,o.ro)); k.m.compose(k.p.set(x,y-0.035*s*o.g,z),k.q,k.s.setScalar(o.s)); R.body.setMatrixAt(i,k.m);
    for(const sd of [0,1]){ k.q.setFromEuler(k.e.set((sd?-0.16:0.16)*Math.cos(o.ph)*o.g,sd?Math.PI:0,f)); k.w.compose(k.p.set(sd?-0.045:0.045,0.025,0.03),k.q,k.s.set(1,1,sd?-1:1)); k.w.premultiply(k.m); R.wing.setMatrixAt(i*2+sd,k.w); } }
  R.body.instanceMatrix.needsUpdate=R.wing.instanceMatrix.needsUpdate=true; }
function stSigns(dt){ const d=SIGN[2]; rookTick(dt,false);
  ST.dt=(ST.dt||0)-dt; if(ST.dt<=0){ ST.dt=0.16; hoofDust({x:d.x+rand(-3,3),y:groundH(d.x,d.z),z:d.z+rand(-3,3)},rand(0,TAU),12); } }
function stBort(){ if(ST.bort) return ST.bort; const q=SQUAD_DEF.find(s=>s[0]==='Борт'), s=Math.sin(S11.h), c=Math.cos(S11.h), x=S11.x-s*26+c*3, z=S11.z-c*26-s*3; const e=mkEnt('scy',x,z,S11.h,{look:q[1],coat:q[2],mode:'hold',hold:{x,z},holdFace:S11.h,slot:{side:3.0,back:0.4},who:'Борт'}); return ST.bort=e; }
/* the hill made ready: he sits his horse above the camp, the herd grazes beyond the balka, Bort rides up behind */
function stSet(){ ST.on='ride'; ST.sgn={}; ST.n=0; FEAT.homeOn=true; xHide('Борт'); XR.H2.root.visible=false; BHO.r=0; const s=Math.sin(S11.h), c=Math.cos(S11.h); borPlace(S11.x,S11.z,S11.h); G.checkpoint={x:S11.x,z:S11.z}; G.dayT=0.13; TOD.cur=TOD.target=0.13; ST.g.visible=true;
    saigas.forEach((q,i)=>{ q.flee=0; q.pos.x=SIGN[2].x+s*(37+i*1.4)+c*(i%3-1)*5; q.pos.z=SIGN[2].z+c*(37+i*1.4)-s*(i%3-1)*5; }); stBort(); }
function stRide(){ ST.on='read'; stBort().mode='follow'; setObjective('Прочитай степ: 0 з 3',null); banner('Акт I. Хліб','Степ',4.5); toast(isTouch?'Їдь до знаків і тисни кнопку дії':'W, A, S, D: їхати верхи. Миша: огляд. E: придивитися'); }
function stStart(){ if(ST.on||NET.on) return; BOR.busy=true; ST.on='ride'; fade(()=>{ BOR.busy=false; stSet(); const s=Math.sin(S11.h), c=Math.cos(S11.h), B=stBort(), A=(a,h,b)=>[S11.x+s*b+c*a,h,S11.z+c*b-s*a];
    playScene([
      {d:6.4,p:[A(-7,2.1,-3),A(-5.6,2.3,-3.8)],l:[A(6,2.2,9),A(4,2.2,9)],say:[['Літопис',LINE('story.litopys.01'),5.8]]},
      {d:6.2,on:()=>{ B.hold={x:S11.x-s*0.6+c*2.6,z:S11.z-c*0.6-s*2.6}; },p:[A(-3.2,2.5,4.6),A(-2.7,2.45,4.2)],l:[A(1.0,2.15,-2),A(1.2,2.15,-0.6)],say:[['Борт',LINE('story.bort.01'),1.6],['Аргіс',LINE('story.arhis.01'),1.8],['Борт',LINE('story.bort.02'),2.8]]},
      {d:3.4,p:[A(2.2,2.6,2.6),A(1.9,2.55,2.4)],l:[A(0,2.3,0),A(0,2.3,0)],say:[['Аргіс',LINE('story.arhis.02'),2.4]]}
    ],stRide); }); }
/* after the prologue there is no scene here: the camera has just come round behind him, and he rides. Bort catches up and they talk on the way */
const stFirst=()=>!(window.NO_PROLOGUE&&!window.HILL||DEEDS.steppe||NET.on||G.phase!=='camp'||ST.on);
FEAT.act1Set=()=>{ if(!stFirst()) return false; stSet(); return true; };
FEAT.act1Go=()=>{ stRide(); const B=stBort(), s=Math.sin(S11.h), c=Math.cos(S11.h); B.pos.x=P.pos.x-s*15+c*3; B.pos.z=P.pos.z-c*15-s*3; SCORE.rest=14; lines([['Літопис',LINE('story.litopys.01'),5],['Борт',LINE('story.bort.01'),1.6],['Аргіс',LINE('story.arhis.01'),1.8],['Борт',LINE('story.bort.02'),2.8],['Аргіс',LINE('story.arhis.02'),2.4]]); };
const S11L={grass:()=>LINE('story.arhis.03'),birds:()=>LINE('story.arhis.04'),dust:()=>LINE('story.arhis.05')};
function stRead(q){ if(ST.sgn[q.k]) return; ST.sgn[q.k]=1; ST.n++; setObjective('Прочитай степ: '+ST.n+' з 3',null); lines([['Аргіс',S11L[q.k](),3.6]],()=>{ if(ST.n>=3&&ST.on==='read') stTalk(); }); }
function stTalk(){ ST.on='talk'; P.speed=0; const B=ST.bort, h=P.heading, s=Math.sin(h), c=Math.cos(h), A=(a,y,b)=>[P.pos.x+s*b+c*a,y,P.pos.z+c*b-s*a]; B.pos.set(P.pos.x+c*2.3-s*0.3,0,P.pos.z-s*2.3-c*0.3); B.facing=h; B.mode='hold'; B.hold={x:B.pos.x,z:B.pos.z}; B.holdFace=h-0.35; B.speed=0; for(const q of saigas) q.flee=6;
  const sg=saigas.reduce((m,q)=>Math.hypot(q.pos.x-P.pos.x,q.pos.z-P.pos.z)<Math.hypot(m.pos.x-P.pos.x,m.pos.z-P.pos.z)?q:m);
  playScene([
    {d:4.6,p:[A(-1.6,2.9,-4.6),A(-1.4,3.0,-4.4)],l:[()=>[sg.pos.x,1,sg.pos.z]][0],say:[['Аргіс',LINE('story.arhis.06'),2],['Борт',LINE('story.bort.03'),2.4]]},
    {d:7,p:[A(-1.7,2.45,3.4),A(-1.4,2.4,3.1)],l:[A(1.5,2.2,-0.3),A(1.5,2.2,-0.3)],say:[['Борт',LINE('story.bort.04'),2.4],['Аргіс',LINE('story.arhis.07'),3.8]]},
    {d:4.6,p:[A(3.2,2.5,2.6),A(3.0,2.45,2.4)],l:[A(0.2,2.3,0),A(0.2,2.3,0)],say:[['Борт',LINE('story.bort.05'),1.4],['Аргіс',LINE('story.arhis.08'),2.4]]}
  ],()=>{ ST.on='down'; B.mode='follow'; setObjective('Спускайся до табору. Борт їде поруч і мовчить',{x:CAMP.x+30,z:CAMP.z+22}); }); }
function stSteppeEnd(){ ST.on=''; ST.g.visible=false; if(ST.bort){ removeEnt(ST.bort); ST.bort=null; } FEAT.homeOn=false; deed('steppe','read'); G.checkpoint={x:P.pos.x,z:P.pos.z}; ST.obj=''; }
FEAT.act1=()=>{ if(window.NO_PROLOGUE&&!window.HILL||DEEDS.steppe||NET.on||G.phase!=='camp') return; stStart(); };

/* ---------- 1.2 the errand ---------- */
{ const _t=talkElder; talkElder=function(){ if(!stAct1()){ _t(); return; }
    const N='Спаргапіс', s=stStep(), k=s?s[0]:'';
    if(!DEEDS.errand){ speak(elder,[[N,LINE('story.sparhapis.01'),4.6],[N,LINE('story.sparhapis.02'),5],[N,LINE('story.sparhapis.03'),4.4],['Аргіс',LINE('story.arhis.09'),1.8],[N,LINE('story.sparhapis.04'),2.6]],()=>{ if(!DEEDS.steppe) deed('steppe','read'); deed('errand','bread'); toast('У таборі ще є кому допомогти: шукай знак «!»'); }); return; }
    speak(elder,[[N,k==='zarina'?LINE('story.sparhapis.05'):LINE('story.sparhapis.06'),3.4]]); }; }
/* the elder of the ploughmen first, then the trade */
{ const _e=seloElder; seloElder=function(){ if(stAct1()&&DEEDS.cargo&&!DEEDS.guest) deed('guest','yes'); _e(); }; SL.elder.quest=()=>seloElder(); }
{ const _x=xTalk; xTalk=function(e){ if(e.who==='Токсаріс'&&stAct1()&&xDone()&&!DEEDS.guest&&!DEEDS.ingot){ speak(e,[['Токсаріс',LINE('story.toksaris.01'),3.4]]); return; } _x(e); }; }
{ const _q=questOpen; questOpen=function(e){ if(stAct1()){ if(e===XR.zar&&!DEEDS.errand) return false; if(e===XF('Токсаріс')&&!DEEDS.guest) return false; } return _q(e); }; }
{ const _z=zarTalk; zarTalk=function(){ if(stAct1()&&!DEEDS.errand&&!DEEDS.word){ speak(XR.zar,[['Зарина',LINE('story.zaryna.01'),3.2]]); return; } _z(); }; XR.zar.quest=()=>zarTalk(); }

/* ---------- the gates: the road opens after the errand and the farewell, the way back after the forest ---------- */
{ const _i=FEAT.inter; FEAT.inter=function(list){ if(ST.on){ list.length=0; if(ST.on==='read'&&!SCN.on&&!sayDone) for(const q of SIGN) if(!ST.sgn[q.k]&&Math.hypot(P.pos.x-q.x,P.pos.z-q.z)<8) list.push({x:q.x,z:q.z,r:8,label:q.t,go:()=>stRead(q)}); return; }
    _i(list); if(!stAct1()) return; for(let i=list.length-1;i>=0;i--){ const l=list[i].label; if(/^Їхати до Борисфену/.test(l)&&!(DEEDS.errand&&DEEDS.word)) list[i]={x:WPOST.x,z:WPOST.z,r:9,label:'Дорога до Борисфену',go:()=>toast(DEEDS.errand?'Спершу попрощайся з Бортовою родиною':'Спершу поговори з батьком')}; else if(/^Повернутися до табору/.test(l)&&!DEEDS.camp) list.splice(i,1); } }; }
{ const _s=FEAT.sideMarks; FEAT.sideMarks=function(list){ if(ST.on){ list.length=0; if(ST.on==='read'&&!SCN.on) for(const q of SIGN) if(!ST.sgn[q.k]) list.push({x:q.x,z:q.z,label:q.l,h:q.h}); return; } _s(list); if(!stAct1()) return; for(let i=list.length-1;i>=0;i--) if(/^Дорога до Борисфену/.test(list[i].label)||/^Пліт до табору/.test(list[i].label)&&!DEEDS.camp||list[i].label==='Токсаріс біля комори'&&!DEEDS.guest) list.splice(i,1); }; }

/* ---------- every frame ---------- */
{ const tag=document.querySelector('.objective .tag'); const _p=FEAT.post; FEAT.post=function(real){ _p(real); if(G.state!=='play'||NET.on) return; const dt=Math.min(real,0.05);
    if(!ST.on) rookTick(dt,true);
    if(ST.on){ stSigns(dt); if(G.phase!=='camp'){ ST.on=''; ST.g.visible=false; if(ST.bort){ removeEnt(ST.bort); ST.bort=null; } FEAT.homeOn=false; return; } if(ST.on==='down'&&(dP(CAMP)<62||!P.mounted&&dP(CAMP)<80)) stSteppeEnd(); }
    ST.t-=dt; if(ST.t>0) return; ST.t=0.4; { const on=!stAct1(); if(on!==ST.war){ ST.war=on; for(const f of SCORCH_F) if(!f.gone) f.g.visible=on; } }
    const n=stNow(); if(n!==ST.now){ ST.now=n; const q=STEP_FLAT.find(s=>s.id===n); if(tag) tag.textContent=q?q.act.replace(/\..*/,'')+' · '+q.t:'Завдання'; }
    if(!stAct1()||stBusy()) return;
    if(hmDue()&&!inLand(P.pos.x)){ goEvening(); return; }          /* a save made between the forest and the last evening */
    if(!DEEDS.steppe&&SCN.seen){ if(window.NO_PROLOGUE&&!window.HILL) DEEDS.steppe='read'; else stStart(); return; }   /* the opening skipped in any way leads here too */
    const s=stStep(); if(!s) return; if(ST.obj!==s[0]||ui.objMain.textContent!==s[1]){ ST.obj=s[0]; setObjective(s[1],s[2]?{x:s[2].x,z:s[2].z}:null); } else if(s[2]&&objTarget){ objTarget.x=s[2].x; objTarget.z=s[2].z; } }; }

/* ---------- saves ---------- */
/* what a save made by the older order lacks: later deeds mean the earlier ones; a save that jumped over act I goes back to where the story was left */
function stMend(d,ch){ const late=d.cargo||d.trade||d.ingot||d.camp||d.eve; if(late||d.word) d.steppe='read'; if(late){ d.errand='bread'; d.word=d.word||'zarina'; } if(d.trade||d.ingot||d.camp||d.eve) d.guest='yes'; if(late&&!d.cargo) d.cargo='damp'; if(d.camp||d.eve) d.ingot=d.ingot||'missed'; return (ch==='march'||ch==='kurgan')&&!d.eve?'camp':ch; }
{ const _a=applySave; applySave=function(s){ const d=cleanDeeds(s.deeds), ch=stMend(d,s.ch), back=ch!==s.ch; if(back) for(const k of ['father','ref','watch','prisoner','arshama','o']) delete d[k]; if(ST.on){ ST.on=''; ST.g.visible=false; if(ST.bort){ removeEnt(ST.bort); ST.bort=null; } FEAT.homeOn=false; } _a(Object.assign({},s,{deeds:d,ch})); ST.obj='';
    if(back) setTimeout(()=>toast('Історію впорядковано: спершу акт I, далі похід на персів'),1500);
    if(ch==='camp'&&!d.steppe) setTimeout(()=>{ if(!ST.on&&!DEEDS.steppe&&G.phase==='camp') stStart(); },400); }; }

/* ---------- "Шлях воїна": the list of missions on the pause screen ---------- */
{ const css=document.createElement('style'); css.textContent='#stWay{margin:14px 0 4px;max-height:38vh;overflow:auto;text-align:left;font:15px/1.45 Georgia,serif;scrollbar-width:thin}#stWay h3{margin:10px 0 2px;font:600 13px/1.3 Georgia,serif;letter-spacing:.04em;color:#d8b06a}#stWay div{padding:2px 0 2px 24px;position:relative;color:#e9dcc2}#stWay div::before{position:absolute;left:4px;content:"";width:9px;height:9px;top:.55em;border-radius:50%;border:1px solid #a88a52}#stWay .done{color:#b9a987}#stWay .done::before{background:#a88a52}#stWay .now{color:#fff3d8;font-weight:700}#stWay .now::before{background:#c8452c;border-color:#e8a060}#stWay .no{color:#8c7f6a}'; document.head.appendChild(css);
  const act=document.querySelector('#pause .actions'), box=document.createElement('div'); box.id='stWay'; box.tabIndex=0; box.setAttribute('aria-label','Шлях воїна: перелік місій'); act.parentNode.insertBefore(box,act);
  const draw=()=>{ const n=stNow(), at=STEP_FLAT.findIndex(q=>q.id===n), end=at<0; box.textContent=''; STORY.forEach(([a,L])=>{ const f=STEP_FLAT.findIndex(q=>q.id===L[0][0]); const h=document.createElement('h3'); h.textContent=a; box.appendChild(h); if(!end&&f>at){ h.style.opacity=0.5; return; } L.forEach((q,i)=>{ const d=document.createElement('div'), k=f+i; d.className=end||k<at?'done':k===at?'now':'no'; d.textContent=end||k<=at?q[1]:'…'; box.appendChild(d); }); }); const c=box.querySelector('.now'); if(c) box.scrollTop=Math.max(0,c.offsetTop-box.offsetTop-90); };
  const _p=pause; pause=function(...a){ const r=_p(...a); try{ draw(); }catch(e){ console.error(e); } return r; }; ST.draw=draw; }
FEAT.story=ST;
