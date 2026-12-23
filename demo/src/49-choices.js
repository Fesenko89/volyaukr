/* =====================================================================================================
   CHOICES: talks in which Argis answers, and people who remember it. Every answer changes something in the
   play itself, not only in the epilogue:
   - the father: who guards the clan and who goes to the ambush
   - the refugees: a skin of kumys given away, or what they saw of the Persian watch
   - Arshama on his knees: death, or a debt he pays back at night
   - the prisoner: one question, and then his fate; his friends hear of it before the night
   - the way home: what Argis brings back. In the free roam the camp talks about what he did.
   DEEDS itself lives next to the save code (30-settings-save.js).
   ===================================================================================================== */
const ASK={open:null,cool:0};
const askEl=(()=>{ const d=document.createElement('div'); d.id='askBox'; d.hidden=true; const st=document.createElement('style');
  st.textContent='#askBox{position:fixed;inset:0;z-index:9;display:flex;align-items:flex-end;justify-content:center;padding:16px 16px calc(32px + env(safe-area-inset-bottom,0px));background:linear-gradient(0deg,rgba(14,10,15,.92),rgba(14,10,15,0) 75%)}#askBox[hidden]{display:none}'+
    'body.asking #hud,body.asking #touch{opacity:0;pointer-events:none}#askBox .q{color:var(--ink);font-size:18px;line-height:1.45;text-shadow:0 1px 3px #000}#askBox button{color:var(--ink);font-family:var(--body)}@media (max-height:480px){#askBox .choice-box{gap:7px}#askBox .q{font-size:15px}#askBox button{padding:8px 12px;font-size:14px}#askBox h3{font-size:20px}}';
  document.head.appendChild(st); d.innerHTML='<div class="choice-box"><h3></h3><p class="q"></p><div class="o" style="display:grid;gap:10px"></div></div>'; document.body.appendChild(d); return d; })();
/* q: {e, who, text, opts:[{t: what Argis says, s: what it means, go}]} */
function ask(q){ if(ASK.open||NET.on) return false; ASK.open=q; ASK.cool=performance.now()+250; G.state='choice'; G.talk={e:q.e}; q.e.talking=true; unlockMouse(); P.speed=0; if(P.drawing){ P.drawing=false; aimLine.visible=false; } for(const k in keys) keys[k]=false;
  sayQ=[]; sayTimer=0; ui.say.classList.remove('on'); ui.prompt.hidden=true; ui.reticle.hidden=true; sumEl.hidden=true; bannerTimer=0; ui.banner.classList.remove('on');
  askEl.querySelector('h3').textContent=nameOf(q.who); askEl.querySelector('.q').textContent=q.text; const box=askEl.querySelector('.o'); box.innerHTML='';
  q.opts.forEach((o,i)=>{ const b=document.createElement('button'); b.type='button'; const k=document.createElement('kbd'), s=document.createElement('span'), m=document.createElement('small'); k.textContent=i+1; s.textContent=o.t; m.textContent=o.s||''; if(o.s) s.appendChild(m); b.append(k,s); b.addEventListener('click',()=>pickAsk(i)); box.appendChild(b); });
  askEl.hidden=false; document.body.classList.add('asking'); chLight(askEl,0); return true; }
/* while an answer is chosen the speaker stands in the upper half of the screen, above the box */
{ const _uc=updateCamera; updateCamera=function(real){ _uc(real); const q=ASK.open; if(!q) return; const S=q.e.pos, sc=(q.e.h&&q.e.h.root.scale.y)||1, low=q.e.kind==='prisoner'||q.e.kind==='elder'||q.e.cstate==='yield'; let ux=S.x-P.pos.x, uz=S.z-P.pos.z; const l=Math.hypot(ux,uz)||1; ux/=l; uz/=l; if(q.e.cstate!=='yield'&&Math.sin(q.e.facing)*-ux+Math.cos(q.e.facing)*-uz<0.2){ ux=-Math.sin(q.e.facing); uz=-Math.cos(q.e.facing); }
  const h=q.e.hy||(low?1.15:1.55)*sc, d=q.e.far||2.7, sx=uz*0.75, sz=-ux*0.75, y=Math.max(S.y||0,floorAt(S.x,S.z)); camera.position.set(S.x-ux*d+sx,Math.max(y+h+(q.e.hy?0.25:q.e.far?1.5:0.35),floorAt(S.x-ux*d+sx,S.z-uz*d+sz)+0.9),S.z-uz*d+sz); { /* the speaker stands left of the middle, the answers are on the right; on a tall screen they are below him */ const wide=innerWidth>innerHeight*1.15, k=wide?d*0.34:0; camLook.set(S.x-uz*k,y+h-(wide?(low?0.4:0.3):(low?1.15:0.7)),S.z+ux*k); } camera.lookAt(camLook); P.h.root.visible=l>d+1.2; duelHud.hidden=duelBottom.hidden=duelSign.hidden=true; CAM.soft=1.2; }; }
function pickAsk(i){ const q=ASK.open; if(!q||!q.opts[i]||performance.now()<ASK.cool) return; ASK.open=null; askEl.hidden=true; document.body.classList.remove('asking'); P.h.root.visible=true; G.state='play'; q.e.talking=false; G.talk=null; canvas.focus(); lockMouse(); tone('sine',300,340,0.06,0.03); q.opts[i].go(); }
function deed(k,v,note){ DEEDS[k]=v; if(note) toast(note); writeSave(); }
/* a talk that keeps the camera on the speaker while the lines run */
function speak(e,arr,done){ if(e){ G.talk={e}; e.talking=true; } lines(arr,()=>{ if(e) e.talking=false; G.talk=null; if(done) done(); }); }
{ const _ch=choose; choose=function(c){ if(ASK.open){ pickAsk(c); return; } const plan=PLAN.open, was=G.state; _ch(c); if(!plan&&was==='choice'&&G.state==='play'&&G.choice===c){ DEEDS.prisoner=['killed','freed','message'][c]; toast('Про це дізнаються'); writeSave(); } }; }

/* ---------- 1. the father ---------- */
function askFather(next){ const go=(k,l,n)=>()=>{ deed('father',k,n); speak(elder,[['Спаргапіс',l,4.2]],next); };
  if(!ask({e:elder,who:'Спаргапіс',text:LINE('choices.sparhapis.01'),opts:[
    {t:LINE('choices.arhis.01'),s:'До стада підбереться менше вершників, але в засідці буде менше мисливців',go:go('guard',LINE('choices.sparhapis.02'),'Мисливці лишаються з родом')},
    {t:LINE('choices.arhis.02'),s:'У балці буде більше мисливців, а пастухам доведеться важче',go:go('hunters',LINE('choices.sparhapis.03'),'Мисливці чекатимуть у балці')},
    {t:LINE('choices.arhis.03'),s:'Прийдуть ті, хто тобі вірить: усе залежить від Волі',go:()=>{ addWill(5,'дав людям вибір'); go('free',LINE('choices.sparhapis.04'),'Рід вирішить сам')(); }}]})) next(); }
{ const _sa=startAmbush; startAmbush=function(){ const w=P.will, k=DEEDS.father==='hunters'?25:DEEDS.father==='guard'?-25:0; P.will=clamp(w+k,0,100); try{ _sa(); } finally{ P.will=w; } }; }
{ const _sh=startHerdEvent; startHerdEvent=function(){ const n0=herdRiders.length; _sh(); if(herdRiders.length===n0) return;
    if(DEEDS.father==='guard'){ const r=herdRiders.pop(); if(r) removeEnt(r); }
    else if(DEEDS.father==='hunters'){ const r=mkEnt('rider',28,-60,0,{hostile:true,hp:40}); r.state='hunt'; herdRiders.push(r); } }; }

/* ---------- 2. the refugees: they wait a little before going north ---------- */
const REFT={on:false,left:0};
function refWait(real){ if(J.ref==='saved'&&!DEEDS.ref&&!REFT.on&&!REFT.done){ REFT.on=true; REFT.left=60; refugees.forEach(f=>{ if(!f.dead) f.state='rest'; }); }
  if(REFT.on){ if(!ASK.open&&!G.talk) REFT.left-=real; if(REFT.left<=0||dP(REFUGE)>75) refGo(); } }
function refGo(){ REFT.on=false; REFT.done=true; refugees.forEach(f=>{ if(!f.dead){ f.state='run'; f.runTo=CAMP; } }); }
function askRefugees(){ const e=refugees[1]; if(!REFT.on||!e||e.dead) return; const end=()=>refGo();
  ask({e,who:'Старий біженець',text:LINE('choices.staryi-bizhenets.01'),opts:[
    {t:LINE('choices.arhis.04'),s:'Одним ковтком кумису менше до першого вогнища',go:()=>{ P.flask=Math.max(0,P.flask-1); addWill(6,'поділився останнім'); deed('ref','fed','Кумису на ковток менше'); speak(e,[['Старий біженець',LINE('choices.staryi-bizhenets.02'),3.6]],end); }},
    {t:LINE('choices.arhis.05'),s:'Уночі варта помічатиме тебе повільніше',go:()=>{ deed('ref','watch','Тепер ти знаєш, де у варти сліпі місця'); speak(e,[['Старий біженець',LINE('choices.staryi-bizhenets.03'),4.6]],end); }},
    {t:LINE('choices.arhis.06'),go:()=>{ deed('ref','sent'); speak(e,[['Старий біженець',LINE('choices.staryi-bizhenets.04'),3]],end); }}]}); }

/* ---------- 3. Arshama on his knees ---------- */
const ARSH={e:null,t:0,saved:false};
{ const _fd=foeDown; foeDown=function(e,dmg){ const c=e.dcfg; if(c.key!=='persian'||DEEDS.arshama||NET.on||e.hp-dmg>0) return _fd(e,dmg);
    if(ARSH.e) return true; e.hp=1; e.cstate='yield'; e.t=0; e.atk=null; if(e.ring) e.ring.visible=false; ARSH.e=e; ARSH.t=1.1; P.block=false; P.charging=false; G.slow=0.8; crowd('groan'); return true; }; }
function arshTick(dt){ if(!ARSH.e) return; ARSH.t-=dt; ARSH.e.t=Math.min(ARSH.e.t,1.5); if(ARSH.t>0||ASK.open) return; const e=ARSH.e;
  ask({e,who:'Аршама',text:LINE('choices.arshama.01'),opts:[
    {t:LINE('choices.arhis.07'),s:'Добити. Перси побачать, що їхні найкращі теж смертні',go:()=>{ ARSH.e=null; deed('arshama','killed'); e.hp=0; killEnt(e); hitRes('morale',5); }},
    {t:LINE('choices.arhis.08'),s:'Відпустити. Акінак він лишить тобі, а борг пам\'ятатиме',go:()=>{ ARSH.e=null; deed('arshama','spared','Аршама запам\'ятає це'); duelWin(e); addWill(10,'пощадив переможеного');
      e.champ=false; e.kind='herder'; e.hostile=false; e.cstate='gone'; e.state='run'; e.runTo={x:PCAMP.x,z:PCAMP.z-30}; if(e.h&&e.h.clip) clipOff(e.h); if(e.bar) e.bar.hidden=true; G.champ={dead:true,dcfg:e.dcfg,pos:e.pos,root:e.root}; setTimeout(()=>{ if(ents.includes(e)) removeEnt(e); },15000);
      { const r=e.dcfg.ring; setTimeout(()=>scene.remove(r),20000); } banner('Аршама лишився живий','Його акінак тепер твій: удари сильніші',4); lines([['Аршама',LINE('choices.arshama.02'),3.6]]); }}]}); }
/* the debt: the first alarm of the night ends with his voice */
function arshDebt(){ if(!G.night||NIGHT.alarmed||NIGHT.done||DEEDS.arshama!=='spared'||ARSH.saved) return false; ARSH.saved=true; ARSH.quiet=6; G.alarm=false; G.sus=0.15; for(const s of NIGHT.sentries) if(!s.dead) s.state='patrol'; for(const e of ents) if(e.kind==='officer'&&!e.dead) e.state='idle';
  lines([['Аршама',LINE('choices.arshama.03'),3.8],['Аргіс',LINE('choices.arhis.09'),3.2]]); toast('Аршама відвернув варту. Вдруге він не зможе'); return true; }
{ const _na=nightAlarm; nightAlarm=function(){ if(ARSH.quiet>0||arshDebt()) return; _na(); };
  const _ra=raiseAlarm; raiseAlarm=function(){ if(G.night&&!NIGHT.alarmed&&(ARSH.quiet>0||arshDebt())) return; _ra(); }; }

/* ---------- 4. the prisoner answers one question before his fate is decided ---------- */
{ const _oc=openChoice; openChoice=function(){ if(DEEDS.asked||!prisoner||prisoner.dead||NET.on){ _oc(); return; } if(ASK.open||G.talk) return; const e=prisoner, then=()=>{ if(G.phase==='prisoner'&&!e.dead) _oc(); };
    const go=(k,arr,n)=>()=>{ deed('asked',k,n); speak(e,arr,then); };
    ask({e,who:'Полонений',text:LINE('choices.polonenyi.01'),opts:[
      {t:LINE('choices.arhis.10'),s:'Ім\'я не дає переваги в бою',go:go('name',[['Полонений',LINE('choices.polonenyi.02'),5]])},
      {t:LINE('choices.arhis.11'),s:'Уночі варта помічатиме тебе повільніше',go:go('guards',[['Полонений',LINE('choices.polonenyi.03'),4.6]],'Ти знаєш, скільки варти біля коней')},
      {t:LINE('choices.arhis.12'),s:'Дізнатися задум Дарія',go:go('king',[['Полонений',LINE('choices.polonenyi.04'),7],['Аргіс',LINE('choices.arhis.13'),3.4]])}]}); }; }
const kindBaga=()=>DEEDS.asked==='name'&&(DEEDS.prisoner==='freed'||DEEDS.prisoner==='message');

/* ---------- the squad talks it over before the night; Bagadata keeps the dogs ---------- */
const NTALK={t:0,done:false,baga:false};
function nightTalk(real){ if(G.phase!=='night'||!NIGHT.built) return; if(sayTimer>0||sayQ.length||sayDone||G.talk) { NTALK.t=0; return; } NTALK.t+=real;
  if(!NTALK.done&&NTALK.t>1.2&&!NIGHT.alarmed&&dP(RV)<40&&G.squad.length){ NTALK.done=true; const free=mateOk, has=w=>G.squad.some(e=>e.who===w&&free(e)), L=[];
    if(DEEDS.prisoner==='killed'){ if(has('Табіт')) L.push(['Табіт',LINE('choices.tabit.01'),4.6]); if(has('Борт')) L.push(['Борт',LINE('choices.bort.01'),3.6]); }
    else if(DEEDS.prisoner==='message'){ if(has('Борт')) L.push(['Борт',LINE('choices.bort.02'),4.4]); }
    else if(DEEDS.prisoner==='freed'){ if(has('Борт')) L.push(['Борт',LINE('choices.bort.03'),3.6]); if(has('Табіт')) L.push(['Табіт',LINE('choices.tabit.02'),3.4]); }
    if(DEEDS.arshama==='spared'&&has('Аршак')) L.push(['Аршак',LINE('choices.arshak.01'),4.4]);
    if(L.length) lines(L); return; }
  if(!NTALK.baga&&kindBaga()&&!NIGHT.alarmed&&dP(PL)<48){ NTALK.baga=true; NIGHT.dogs.forEach(d=>{ d.lie=true; }); NIGHT.dogs.length=0; lines([['Тихий голос',LINE('choices.bahadata.01'),4.4]]); toast('Собаки тебе не чіпатимуть'); } }
/* what Argis learned, or the anger he left behind, makes the watch slower or quicker */
const WATCHK={s:0,p:0};
function watchTick(real){ if(ARSH.quiet>0){ ARSH.quiet-=real; if(G.sus>0.3&&!G.alarm) G.sus=0.3; }
  let k=1; if(DEEDS.ref==='watch') k*=0.75; if(DEEDS.asked==='guards') k*=0.7; if(DEEDS.prisoner==='killed') k*=1.25;
  if(k!==1&&G.night&&!NIGHT.alarmed&&!G.alarm&&G.sus>WATCHK.s&&G.sus<1) G.sus=clamp(WATCHK.s+(G.sus-WATCHK.s)*k,0,0.999); WATCHK.s=G.sus;
  if(DEEDS.ref==='watch'&&PLAN.sus>WATCHK.p&&PLAN.sus<1) PLAN.sus=WATCHK.p+(PLAN.sus-WATCHK.p)*0.75; WATCHK.p=PLAN.sus; }

/* ---------- 5. home ---------- */
function askHome(){ const go=(k,l,r)=>()=>{ deed('home',k); addWill(5,'повернувся додому'); speak(elder,[['Спаргапіс',l,4.8]]); };
  ask({e:elder,who:'Спаргапіс',text:LINE('choices.sparhapis.05'),opts:[
    {t:LINE('choices.arhis.14'),go:go('brothers',LINE('choices.sparhapis.06'))},
    {t:LINE('choices.arhis.15'),go:go('fear',LINE('choices.sparhapis.07'))},
    {t:LINE('choices.arhis.16'),go:go('peace',LINE('choices.sparhapis.08'))}]}); }

/* ---------- the camp remembers: lines for the free roam, first fitting one wins ---------- */
const did=()=>DEEDS.o||{};
const RECALL={
  'Жінка з глеком':()=>did().well?[LINE('choices.zhinka-z-hlekom.01'),LINE('choices.arhis.17')]:[LINE('choices.zhinka-z-hlekom.02'),LINE('choices.arhis.18')],
  'Пастух':()=>did().herd==='saved'?[LINE('choices.pastukh.01'),LINE('choices.arhis.19')]:did().herd==='lost'?[LINE('choices.pastukh.02'),LINE('choices.arhis.20')]:null,
  'Об\'їждчик':()=>did().night>0?[LINE('choices.obizhdchyk.01'),LINE('choices.arhis.21')]:null,
  'Табунник':()=>did().night>0?[LINE('choices.tabunnyk.01'),LINE('choices.arhis.22')]:null,
  'Дід Табіта':()=>(did().taken||[]).includes('Табіт')?[LINE('choices.did-tabita.01'),LINE('choices.arhis.23')]:(did().freed||[]).includes('Табіт')?[LINE('choices.did-tabita.02'),LINE('choices.arhis.24')]:[LINE('choices.did-tabita.03'),LINE('choices.arhis.25')],
  'Грек Ніканор':()=>DEEDS.arshama==='spared'?[LINE('choices.hrek-nikanor.01'),LINE('choices.arhis.26')]:DEEDS.asked==='king'?[LINE('choices.hrek-nikanor.02'),LINE('choices.arhis.27')]:null,
  'Плакальниця':()=>DEEDS.prisoner==='killed'?[LINE('choices.plakalnytsia.01'),LINE('choices.arhis.28')]:null,
  'Старий воїн':()=>DEEDS.prisoner==='killed'?[LINE('choices.staryi-voin.01'),LINE('choices.arhis.29')]:kindBaga()?[LINE('choices.staryi-voin.02'),LINE('choices.arhis.30')]:null,
  'Стара Тамі':()=>DEEDS.ref==='fed'?[LINE('choices.stara-tami.01'),LINE('choices.arhis.31')]:null,
  'Вартовий':()=>did().quiet?[LINE('choices.vartovyi.01'),LINE('choices.arhis.32')]:null,
  'Хлопчик':()=>[LINE('choices.khlopchyk.01'),LINE('choices.arhis.33')],
  'Майстер стріл':()=>did().plan===0?[LINE('choices.maister-stril.01'),LINE('choices.arhis.34')]:null,
  'Учениця віщунки':()=>DEEDS.home==='peace'?[LINE('choices.uchenytsia-vishchunky.01'),LINE('choices.arhis.35')]:null };
{ const _st=startTalk; startTalk=function(e){ if(G.phase!=='free'){ _st(e); return; } if(e===elder&&!DEEDS.home){ askHome(); return; }
    let r=null; try{ const f=!e.refGuest&&RECALL[e.who]; r=f?f():null; }catch(err){ console.warn('recall',err); } if(!r){ _st(e); return; }
    speak(e,[[e.who,r[0],Math.max(3,r[0].length*0.06)],['Аргіс',r[1],Math.max(2.4,r[1].length*0.06)]]); }; }
/* the refugees he saved have a place by the fire */
let guests=false;
function refGuests(){ if(guests||G.phase!=='free'||did().ref!=='saved') return; guests=true; const at=(x,z)=>({x:CAMP.x+x,z:CAMP.z+z}), put=(kind,p,a,o)=>{ const e=mkEnt(kind,p.x,p.z,a,o); e.refGuest=true; campNPC.push(e); return e; }, fed=DEEDS.ref==='fed';
  put('npc',at(-15,-36),2.4,{look:{tunic:'#7a3a4a',pants:'#5a4a3a',skin:'#e0ad86',hat:'wrap',hatC:'#e8dcc0',belt:'#c9a227'},job:'sit',who:'Біженка',line:LINE('choices.bizhenka.01'),reply:LINE('choices.arhis.36')});
  put('npc',at(-12.6,-34.4),3.4,{look:{tunic:'#6a5a4a',pants:'#4a3d30',skin:'#c99070',hat:'hood',hatC:'#a89a80',belt:'#6a4426',beard:'#c8c0b0'},job:'sit',who:'Старий біженець',line:fed?LINE('choices.staryi-bizhenets.05'):LINE('choices.staryi-bizhenets.06'),reply:LINE('choices.arhis.37')});
  put('kid',at(-14,-33.6),2.8,{look:SCY[3],scale:0.56,job:'sit'}); }

/* ---------- what the epilogue says ---------- */
{ const _lg=FEAT.legacy; FEAT.legacy=function(L){ _lg(L); rememberNow(); const D1=DEEDS;
    if(D1.father) L.push(D1.father==='guard'?'Мисливці лишилися стерегти рід, і матері спали спокійно.':D1.father==='hunters'?'Мисливці пішли в засідку, а рід чекав без захисту.':'Аргіс дав людям самим вирішити, за ким іти.');
    if(D1.ref==='fed') L.push('Голодній дитині на дорозі дістався останній кумис Аргіса.');
    if(D1.arshama==='spared'){ const i=L.findIndex(t=>t.includes('безсмертного Аршаму')); if(i>=0) L.splice(i,1); L.push(ARSH.saved?'Аргіс пощадив безсмертного Аршаму, і вночі той відвернув варту.':'Аргіс пощадив безсмертного Аршаму. Борг лишився несплаченим.'); }
    if(kindBaga()) L.push('Полоненого звали Багадата. Удома на нього чекають двоє братів і гранатовий сад.');
    if(D1.asked==='king') L.push('Скіфські царі дізналися про міст на Дунаї і ремінь із шістдесятьма вузлами.'); }; }

/* ---------- memory of what happened, for the camp after the war and for the save ---------- */
function rememberNow(){ if(['camp','talk','mount','free','arena'].includes(G.phase)||NET.on) return; const o=DEEDS.o||(DEEDS.o={});
  if(G.herd==='saved'||G.herd==='lost') o.herd=G.herd; if(J.ref==='saved'||J.ref==='lost') o.ref=J.ref; if(G.well) o.well=true; if(PLAN.k>=0) o.plan=PLAN.k;
  if(G.nightDone){ o.night=G.nightHorses|0; o.quiet=!NIGHT.alarmed; } const now=SQ.taken.map(e=>e.who); if(o.taken||now.length){ o.freed=(o.freed||[]).concat((o.taken||[]).filter(w=>!now.includes(w))).filter((w,i,a)=>a.indexOf(w)===i&&!now.includes(w)); o.taken=now; } }
let memT=0;
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); if(G.state!=='play'||NET.on) return; refWait(real); arshTick(real); nightTalk(real); watchTick(real); memT-=real; if(memT<=0){ memT=1.5; rememberNow(); refGuests(); } }; }
{ const _in=FEAT.inter; FEAT.inter=function(list){ _in(list); const e=refugees[1]; if(REFT.on&&e&&!e.dead&&!G.talk&&!sayDone) list.push({x:e.pos.x,z:e.pos.z,r:6,label:'Говорити з біженцями',go:askRefugees}); }; }
{ const _as=applySave; applySave=function(s){ for(const k in DEEDS) delete DEEDS[k]; Object.assign(DEEDS,cleanDeeds(s.deeds)); _as(s); }; }
