/* =====================================================================================================
   96. THE VERSION FOR TESTERS: demo/test/ (index.html?test=1). In the ordinary game nothing of this runs.
   A list of all missions and of all story scenes, each starts at once; a picture of the game with a note; a remark about a spoken line
   with the stress shown by a click; all of it is kept in the browser and is saved as one file to be sent to the author.
   The saves of the tester live apart from the player's own (the first script in index.html). Nothing is sent anywhere by itself.
   ===================================================================================================== */
if(window.VOLYA_TEST){
const TST={run:null,cur:null,log:[],items:[],errs:[],fps:{},pics:0,god:false,open:'',db:null,ver:((document.querySelector('script[src*="game.js"]')||{}).src||'').split('v=')[1]||'?'};
FEAT.tester=TST;
/* ---------- where every mission begins: the chapter of a save and what has been decided before it ---------- */
const TD=(()=>{ const r={}, all=[['1.2',{steppe:'read'}],['1.3',{errand:'bread',word:'zarina'}],['1.4',{cargo:'dry'}],['1.5',{guest:'yes'}],['1.6',{trade:'quarter',ingot:'asked'}],['1.7',{neuri:'watched',camp:'told',third:'given'}],['2.1',{eve:'sat'}],['2.2',{ash:'shared'}],['2.3',{city:'seen'}],['2.4',{father:'guard',ref:'fed'}],['2.5',{arshama:'spared',prisoner:'freed',o:{wagons:4,herd:'saved'}}],['3.1',{home:'peace'}],['3.3',{grain:'hid',hid:'most'}],['3.5',{}],['3.7',{guide:'taken',pass:'obeyed'}],['4.1',{where:'said'}],['4.2',{fire:'saved'}],['4.3',{field:'reaped'}],['4.4',{}],['5.1',{bridge:'peace',watch:'believed',back:'tabit'}],['5.2',{truth:'road',av:'barrow'}],['5.3',{av:'father'}],['5.4',{av:'gate'}],['5.5',{lada:'truth',av:'spring'}]]; let d={};
  for(const q of STEP_FLAT){ const a=all.find(x=>x[0]===q.id); if(a) d=Object.assign({},d,a[1]); r[q.id]=Object.assign({},d); } return r; })();
const TA={camp:['camp'],march:['march'],night:['kurgan','night'],order:['order'],steppe:['steppe'],field:['steppe','field'],gifts:['steppe','gifts'],danube:['steppe','danube'],ret:['return']};
const tSave=(id,k,more)=>applySave({v:SAVE_VERSION,ch:TA[k][0],at:TA[k][1]||'',will:55,won:{},trained:true,oath:+id[0]>2,deeds:Object.assign({},TD[id],more)});
/* scenes on the way are dropped together with what they would do, or finished at once */
const tDrop=()=>{ if(SCN.on) sceneDrop(); hush(); };
const TW=(c,f)=>({c,f});   /* wait for c, then do f */
const tVillage=id=>[TW(null,()=>{ BOR.seen=true; tSave(id,'camp'); goBorysthenes(); }),TW(()=>BOR.on&&!BOR.busy,()=>{ tDrop(); })];
const tOrder=(id,more)=>[TW(null,()=>{ AS.mapSeen=true; tSave(id,'order',more); }),TW(()=>OR.on&&OR.st&&!BOR.busy&&(SCN.on||OR.st!=='father'),()=>{})];
const tSteppe=(id,k)=>[TW(null,()=>tSave(id,k||'steppe')),TW(()=>STP.on&&STP.stage!=='intro',()=>{})];
const tRet=(id,av)=>[TW(null,()=>{ tSave(id,'ret',{av}); }),TW(()=>AV.on&&!!AV.st&&!BOR.busy,()=>{})];
const TGO={
  '1.1':()=>[TW(null,()=>tSave('1.1','camp'))],
  '1.2':()=>[TW(null,()=>tSave('1.2','camp'))],
  '1.3':()=>[TW(null,()=>{ tSave('1.3','camp'); orStand(WPOST.x+6,WPOST.z+4,-2.2); })],
  '1.4':()=>tVillage('1.4'),
  '1.5':()=>[...tVillage('1.5'),TW(null,()=>{ const p=XF('Токсаріс').pos; orStand(p.x+6,p.z+6,Math.PI+0.78); })],
  '1.6':()=>[...tVillage('1.6'),TW(null,()=>borPlace(FPOST.x-6,FPOST.z-9,0.5))],
  '1.7':()=>[TW(null,()=>tSave('1.7','camp'))],
  '2.1':()=>[TW(null,()=>tSave('2.1','camp'))],
  '2.2':()=>[TW(null,()=>tSave('2.2','camp'))],
  '2.3':()=>[TW(null,()=>tSave('2.3','camp'))],
  '2.4':()=>[TW(null,()=>tSave('2.4','march'))],
  '2.5':()=>[TW(null,()=>tSave('2.5','night'))],
  '3.1':()=>[TW(null,()=>tSave('3.1','order'))],
  '3.2':()=>[...tOrder('3.2'),TW(()=>SCN.on,()=>{ tDrop(); OR.st='road'; orRide(); })],
  '3.3':()=>tOrder('3.3'),
  '3.5':()=>[...tOrder('3.5'),TW(()=>SCN.on,()=>{ tDrop(); startTrial(); })],
  '3.7':()=>tOrder('3.7'),
  '4.1':()=>tSteppe('4.1'),
  '4.2':()=>tSteppe('4.2','field'),
  '4.3':()=>tSteppe('4.3','gifts'),
  '4.4':()=>tSteppe('4.4','danube'),
  '5.1':()=>tRet('5.1',''),
  '5.2':()=>tRet('5.2','barrow'),
  '5.3':()=>tRet('5.3','father'),
  '5.4':()=>tRet('5.4','gate'),
  '5.5':()=>tRet('5.5','spring')};
/* ---------- the scenes: name, the mission they belong to, the way to them. A plain function is called when the mission stands ---------- */
const tIdle2=()=>!BOR.busy&&!G.talk;
const tCamp=(id,f)=>()=>[TW(null,()=>{ tSave(id,'camp'); }),TW(tIdle2,()=>{ tDrop(); f(); })];
const TSC=[
  ['Пролог','prologue',null],
  ['1.1 Ранок над табором','1.1',()=>TGO['1.1']()],
  ['1.1 Розмова з Бортом на пагорбі','1.1',()=>[...TGO['1.1'](),TW(()=>SCN.on,()=>{ tDrop(); stRide(); stTalk(); })]],
  ['1.2 Прощання із Зариною','1.2',()=>[TW(null,()=>{ tSave('1.2','camp',{errand:'bread'}); }),TW(null,()=>{ XF('Борт').asleep=false; orStand(ZAR.x-1.3,ZAR.z+2.3,-2.6); if(XF('Борт').pos.distanceTo(XR.zar.pos)>8) xPut('Борт',{x:ZAR.x+1.2,z:ZAR.z+1.6},-2.2); zarTalk(); })]],
  ['1.3 Борисфен','1.3',tCamp('1.3',()=>{ BOR.seen=false; goBorysthenes(); })],
  ['1.3 Ніч біля вогню по дорозі','1.3',tCamp('1.3',()=>xJourney())],
  ['1.6 Чорний ліс','1.6',()=>[...tVillage('1.6'),TW(tIdle2,()=>goForest())]],
  ['1.6 Обмін із неврами','1.6',()=>[...tVillage('1.6'),TW(tIdle2,()=>goForest()),TW(()=>SCN.on&&FR.on,()=>{ tDrop(); FR.clue={cradle:1,bridle:1,men:1}; forMeet(true); })]],
  ['1.6 Після обміну','1.6',()=>[...tVillage('1.6'),TW(tIdle2,()=>goForest()),TW(()=>SCN.on&&FR.on,()=>{ tDrop(); FR.clue={cradle:1,bridle:1,men:1}; forMeet(true); }),TW(()=>SCN.on&&FR.st==='meet',()=>{ tDrop(); forAfter(); })]],
  ['1.7 Вечір удома','1.7',()=>TGO['1.7']()],
  ['1.7 Світанок і дим','1.7',()=>[...TGO['1.7'](),TW(()=>SCN.on&&HM.on,()=>{ tDrop(); HM.st='rest'; hmSleep(); })]],
  ['2.1 Попіл і золотий злиток','2.1',tCamp('2.1',()=>{ if(!AS.on) asBegin(); asGather(); })],
  ['2.2 Місто зі шкіри','2.2',()=>[TW(null,()=>tSave('2.2','camp')),TW(tIdle2,()=>{ tDrop(); if(AS.st!=='city') asCity(); }),TW(tIdle2,()=>{ hush(); if(P.mounted) dismountHorse(); orStand(CV.x,CV.z+4,Math.PI); CITY.n=112; asEnough(); })]],
  ['2.3 Рада біля вогню','2.3',tCamp('2.3',()=>asCouncil())],
  ['2.4 Кровна клятва','2.4',()=>[TW(null,()=>tSave('2.4','march')),TW(()=>G.squad.length>2,()=>{ tDrop(); G.oath=false; if(P.mounted) dismountHorse(); bloodOath(); })]],
  ['3.1 Мапа на шкурі','3.1',()=>TGO['3.1']()],
  ['3.1 Наказ батька','3.1',()=>tOrder('3.1')],
  ['3.2 Борт біля воріт','3.2',()=>TGO['3.2']()],
  ['3.3 Вечір, поле ціле','3.3',()=>TGO['3.3']()],
  ['3.3 Вечір, поле спалене','3.3',()=>tOrder('3.3',{grain:'burnt',hid:''})],
  ['3.3 Вибір Борта','3.3',()=>[...tOrder('3.3'),TW(()=>SCN.on&&OR.st==='eve',()=>{ tDrop(); orTwo(false); })]],
  ['3.5 Суд','3.5',()=>TGO['3.5']()],
  ['3.5 Провідник біля вогню','3.5',()=>[...tOrder('3.7',{pass:''}),TW(()=>OR.st==='night'&&!BOR.busy,()=>{ tDrop(); nGuide(); })]],
  ['3.5 Прохід між возами','3.5',()=>[...tOrder('3.7',{pass:''}),TW(()=>OR.st==='night'&&!BOR.busy,()=>{ tDrop(); nPassage(); })]],
  ['3.5 Борт у яру','3.5',()=>[...tOrder('3.7',{pass:''}),TW(()=>OR.st==='night'&&!BOR.busy,()=>{ tDrop(); nCarry(); })]],
  ['3.5 Порожнє сідло','3.5',()=>[...tOrder('3.7',{pass:''}),TW(()=>OR.st==='night'&&!BOR.busy,()=>{ tDrop(); BOR.busy=true; fade(()=>{ BOR.busy=false; nEndNight(); nSaddle(); }); })]],
  ['3.7 Батько чекає','3.7',()=>TGO['3.7']()],
  ['4.1 Випалений степ','4.1',()=>TGO['4.1']()],
  ['4.1 Стіна вогню','4.1',()=>[...TGO['4.1'](),TW(()=>SCN.on||STP.stage==='burn',()=>{ tDrop(); STP.stage='burn'; for(const q of FSPOT) lightSpot(q); }),TW(()=>true,()=>{ if(STP.stage==='burn') wallUp(); })]],
  ['4.1 Вози на броді','4.1',()=>[...TGO['4.1'](),TW(()=>SCN.on||STP.stage==='burn',()=>{ tDrop(); STP.stage='flee'; startWagons(); })]],
  ['4.2 Золота пляма серед попелу','4.2',()=>[...TGO['4.2'](),TW(()=>RF.on,()=>{ tDrop(); rfTalk(); })]],
  ['4.2 Поле лишили','4.2',()=>[...TGO['4.2'](),TW(()=>RF.on,()=>{ tDrop(); rfTalk(); }),TW(()=>SCN.on,()=>{ tDrop(); rfLeave(); })]],
  ['4.2 Поле спалили','4.2',()=>[...TGO['4.2'](),TW(()=>RF.on,()=>{ tDrop(); rfTalk(); }),TW(()=>SCN.on,()=>{ tDrop(); rfBurn(); })]],
  ['4.2 Вечеря після жнив','4.2',()=>[...TGO['4.2'](),TW(()=>RF.on,()=>{ tDrop(); rfTalk(); }),TW(()=>SCN.on,()=>{ tDrop(); rfEvening(); })]],
  ['4.4 Міст через Дунай','4.4',()=>TGO['4.4']()],
  ['4.4 Військо відходить','4.4',()=>[...TGO['4.4'](),TW(()=>SCN.on,()=>{ tDrop(); fade(finale); })]],
  ['5.1 Розповідь Зарині','5.1',()=>[...TGO['5.1'](),TW(()=>AV.st==='zaryna',()=>{ tDrop(); avTell(); })]],
  ['5.2 Курган Борта','5.2',()=>TGO['5.2']()],
  ['5.2 Олень на спині','5.2',()=>[...TGO['5.2'](),TW(()=>SCN.on||AV.st,()=>{ tDrop(); AV.g.visible=true; AV.mound.visible=true; BOR.busy=true; fade(()=>{ BOR.busy=false; avNeedle(); }); })]],
  ['5.3 Спаргапіс','5.3',()=>TGO['5.3']()],
  ['5.4 Ворота, поле ціле','5.4',()=>[...TGO['5.4'](),TW(tIdle2,()=>{ tDrop(); avGate(); })]],
  ['5.4 Ворота, чорне поле','5.4',()=>[TW(null,()=>tSave('5.4','ret',{av:'gate',grain:'burnt',hid:''})),TW(()=>AV.on&&!!AV.st&&tIdle2(),()=>{ tDrop(); avGate(); })]],
  ['5.5 Лада','5.5',()=>[...TGO['5.5'](),TW(tIdle2,()=>{ tDrop(); avLadaTalk(); })]],
  ['5.5 Палак приїхав','5.5',()=>[...TGO['5.5'](),TW(tIdle2,()=>{ tDrop(); avPalak(); })]],
  ['5.5 Роки і трава','5.5',()=>[...TGO['5.5'](),TW(tIdle2,()=>{ tDrop(); avYears(); })]],
  ['Епілог','5.5',()=>[TW(null,()=>{ tSave('1.3','camp'); }),TW(tIdle2,()=>{ tDrop(); borShow(true); FEAT.epilogue(()=>showWin()); })]]];

/* ---------- the start: a fresh page every time, so that nothing of the mission before is left in the world ---------- */
const tName=c=>{ if(!c||c==='mfree') return 'Вільна гра'; if(c[0]==='s') return TSC[+c.slice(1)][0]; const q=STEP_FLAT.find(q=>q.id===c.slice(1)); return q?q.id+' '+q.t:c; };
const tGo=c=>{ if(G.state==='title'&&!TST.cur){ tBegin(c); return; } try{ sessionStorage.setItem('volya_tst_go',c); }catch(e){} writeSave(); location.reload(); };
function tBegin(c){ TST.cur=c; tClose(true); const pro=c==='s0'; window.NO_PROLOGUE=pro?0:1; window.HILL=1; tCover(tName(c)); TTL.ask='yes'; startBtnClick(); TTL.ask=false; const list=c==='new'?null:c[0]==='s'?(pro?[]:TSC[+c.slice(1)][2]()):TGO[c.slice(1)]();
  if(!list||pro){ tCover(); TST.seen=0; return; } TST.t0=performance.now(); setTimeout(()=>{ TST.run=[TW(null,()=>{ if(SCN.on) sceneDrop(); hush(); }),...list]; },80); }
const startBtnClick=()=>document.querySelector('#startBtn').click();
setInterval(()=>{ const R=TST.run; if(!R||G.state==='paused'||TST.open) return; if(!R.length){ TST.run=null; TST.ready=true; tWarm(); return; }
  const q=R[0]; let ok=true; try{ ok=!q.c||q.c(); }catch(e){ ok=false; } if(ok){ R.shift(); try{ q.f(); }catch(e){ console.error(e); TST.run=null; tCover(); toast('Цей епізод не почався. Помилку записано у звіт',true); return; } }
  else if(performance.now()-TST.t0>60000){ TST.run=null; tCover(); toast('Епізод не дочекався свого початку. Це записано у звіт',true); tErr('Не почався: '+tName(TST.cur)); } },90);
/* the cover goes when the place is ready */
function tWarm(){ const t=performance.now(), i=setInterval(()=>{ if(BOR.busy&&performance.now()-t<9000) return; clearInterval(i); tCover(); },120); }

/* ---------- the look ---------- */
{ const s=document.createElement('style'); s.textContent=`#tst{position:fixed;inset:0;z-index:90;display:none;background:rgba(12,9,13,.95);color:#f2e8d5;font:17px/1.45 var(--body);user-select:text;-webkit-user-select:text;touch-action:auto;overflow:auto;padding:max(18px,env(safe-area-inset-top)) max(4vw,16px) 30px}#tst.on{display:block}
#tst .top{display:flex;flex-wrap:wrap;gap:8px 26px;align-items:center;border-bottom:1px solid rgba(242,198,92,.3);margin-bottom:16px}#tst .top button{all:unset;cursor:pointer;padding:10px 0;font-size:20px;color:#c4b293;border-bottom:3px solid transparent}#tst .top button[aria-selected=true]{color:#fff3d8;border-color:#f2c65c}#tst .top .x{margin-left:auto}
#tst button:focus-visible,#tst input:focus-visible,#tst textarea:focus-visible,#tstBar button:focus-visible{outline:2px solid #f2c65c;outline-offset:2px}
#tst h3{font:400 24px/1.2 var(--display);color:#f2c65c;margin:20px 0 8px}#tst p{max-width:70ch;margin:.4em 0 .8em}
#tst .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(270px,100%),1fr));gap:6px}#tst .g button{all:unset;box-sizing:border-box;cursor:pointer;padding:11px 14px;background:rgba(242,232,213,.07);border-left:2px solid rgba(242,198,92,.35)}#tst .g button:hover{background:rgba(242,198,92,.17)}#tst .g button.now{border-left-width:5px;border-color:#c8452c}
#tst .b{all:unset;box-sizing:border-box;cursor:pointer;padding:11px 20px;background:#7a2f22;color:#fff3e0;font-weight:700}#tst .b:hover{background:#94402f}#tst .b.q{background:rgba(242,232,213,.11);font-weight:500}#tst .b.q:hover{background:rgba(242,232,213,.2)}#tst .b[disabled]{opacity:.45;pointer-events:none}
#tst .r{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:14px 0}#tst textarea,#tst input[type=text]{box-sizing:border-box;width:100%;background:#1e1820;color:#f7efe0;border:1px solid rgba(242,232,213,.35);padding:10px 12px;font:17px/1.4 var(--body)}#tst textarea{min-height:92px;resize:vertical}#tst label{cursor:pointer}
#tst .two{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(280px,1fr);gap:22px;align-items:start}#tst .pic{position:relative;cursor:crosshair}#tst .pic img,#tst .it img{display:block;width:100%;height:auto}#tst .pic i{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border:3px solid #ff4a2e;border-radius:50%;box-shadow:0 0 0 1px #000;pointer-events:none}
#tst .ln{display:grid;gap:4px;max-height:58vh;overflow:auto}#tst .ln button{all:unset;cursor:pointer;padding:9px 12px;background:rgba(242,232,213,.06);border-left:3px solid transparent}#tst .ln button[aria-pressed=true]{background:rgba(242,198,92,.18);border-color:#f2c65c}#tst .ln b{color:#f2c65c;margin-right:8px}
#tst .w{display:flex;flex-wrap:wrap;gap:4px 6px;font-size:21px;margin:8px 0}#tst .w button{all:unset;cursor:pointer;padding:3px 6px;background:rgba(242,232,213,.08)}#tst .w button:hover,#tst .w button[aria-pressed=true]{background:rgba(242,198,92,.3)}#tst .s{font-size:32px;letter-spacing:.04em}#tst .s button{all:unset;cursor:pointer;padding:2px 5px;color:#f2c65c;border-bottom:2px solid #f2c65c}#tst .s button:hover{background:rgba(242,198,92,.3)}
#tst .ch{display:flex;flex-wrap:wrap;gap:8px 18px;margin:10px 0}#tst .it{display:grid;grid-template-columns:170px 1fr auto;gap:16px;padding:12px 0;border-top:1px solid rgba(242,232,213,.14)}#tst .it small{color:#c4b293;font-size:15px}
#tstBar{position:fixed;left:50%;bottom:calc(6px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:70;display:none;gap:8px;font:15px/1 var(--body);color:#eadfc9}#tstBar.on{display:flex}#tstBar button{all:unset;cursor:pointer;padding:8px 12px;background:rgba(14,10,15,.72);white-space:nowrap}#tstBar b{color:#f2c65c;margin-right:6px}body.scene #tstBar{opacity:.75}
#tstCov{position:fixed;inset:0;z-index:80;background:#0e0b10;color:#eadfc9;display:none;place-content:center;text-align:center;font:18px var(--body)}#tstCov.on{display:grid}#tstCov b{display:block;font:400 32px var(--display);color:#f2c65c;margin-bottom:10px}
#title#title .actions>.tstb{font-weight:700;color:#f2c65c}
@media (max-width:820px){#tst .two{grid-template-columns:minmax(0,1fr)}#tst .it{grid-template-columns:96px 1fr}#tstBar b{display:none}}`; document.head.appendChild(s); }
const tEl=(t,c,x)=>{ const e=document.createElement(t); if(c) e.className=c; if(x!==undefined) e.textContent=x; return e; }, tBtn=(x,f,c)=>{ const b=tEl('button',c===undefined?'b':c,x); b.type='button'; b.addEventListener('click',f); return b; };
const tBox=tEl('div'); tBox.id='tst'; tBox.setAttribute('role','dialog'); tBox.setAttribute('aria-label','Версія для тестерів'); document.body.appendChild(tBox);
const tCov=tEl('div'); tCov.id='tstCov'; tCov.append(tEl('b'),tEl('span',null,'Готую місце…')); document.body.appendChild(tCov); function tCover(n){ tCov.classList.toggle('on',!!n); if(n) tCov.firstChild.textContent=n; }
const tBar=tEl('div'); tBar.id='tstBar'; for(const [k,t,f] of [['8','Знімок і коментар',()=>tShot()],['9','Зауваження до репліки',()=>tLine()],['0','Місії та звіт',()=>tMenu('m')]]){ const b=tBtn('',f,''); b.append(tEl('b',null,k),t); tBar.appendChild(b); } document.body.appendChild(tBar);
/* clicks in the tester's windows are not clicks in the game */
for(const e of [tBox,tBar]) for(const n of ['pointerdown','pointerup','mousedown','mouseup','click','touchstart','touchend','wheel']) e.addEventListener(n,v=>v.stopPropagation(),{passive:true});
window.addEventListener('keydown',e=>{ const inp=/^(INPUT|TEXTAREA)$/.test((e.target||{}).tagName||''); if(TST.open){ e.stopImmediatePropagation(); if(e.code==='Escape'){ e.preventDefault(); tClose(); } else if(e.code==='Enter'&&(e.ctrlKey||e.metaKey)&&TST.ok){ e.preventDefault(); TST.ok(); } return; }
  if(inp||e.repeat||e.ctrlKey||e.altKey||e.metaKey||G.state==='title') return; const f={Digit8:tShot,Digit9:tLine,Digit0:()=>tMenu('m')}[e.code]; if(f){ e.preventDefault(); e.stopImmediatePropagation(); f(); } },true);
for(const n of ['keyup','keypress']) window.addEventListener(n,e=>{ if(TST.open) e.stopImmediatePropagation(); },true);
/* the game stands while a window is open and goes on from the same place */
function tOpen(k){ TST.ok=null; if(!TST.open&&G.state==='play'){ TST.was='play'; pause(); showOnly(null); } else if(!TST.open){ TST.was=G.state; unlockMouse(); } TST.open=k; for(const q in keys) keys[q]=false; tBox.textContent=''; tBox.classList.add('on'); tBox.scrollTop=0; }
function tClose(quiet){ if(!TST.open) return; TST.open=''; TST.ok=null; tBox.classList.remove('on'); tBox.textContent=''; if(!quiet&&TST.was==='play'&&G.state==='paused') resume(); }

/* ---------- what is seen now, as a picture ---------- */
function tPic(w){ const cv=document.createElement('canvas'), sw=renderer.domElement.width||1, sh=renderer.domElement.height||1; cv.width=Math.min(w,Math.max(sw,960)); cv.height=Math.round(cv.width*sh/sw); const c=cv.getContext('2d'), CW=cv.width, CH=cv.height, u=CW/1280; c.fillStyle='#000'; c.fillRect(0,0,CW,CH);
  const v=FILM.v, film=v&&FILM.i>=0&&v.style.display!=='none'&&v.readyState>=2; if(!film||+v.style.opacity<1){ if(composer&&!DIET.weak) composer.render(); else renderer.render(scene,camera); c.drawImage(renderer.domElement,0,0,CW,CH); }
  if(film){ const k=Math.max(CW/v.videoWidth,CH/v.videoHeight), a=v.videoWidth*k, b=v.videoHeight*k; c.globalAlpha=v.style.opacity===''?1:+v.style.opacity; c.drawImage(v,(CW-a)/2,(CH-b)/2,a,b); c.globalAlpha=1; }
  else { const o=+getComputedStyle(fadeEl).opacity||0; if(o>0.02){ c.globalAlpha=o; c.fillStyle='#000'; c.fillRect(0,0,CW,CH); c.globalAlpha=1; } }
  if(SCN.on){ c.fillStyle='#000'; c.fillRect(0,0,CW,CH*0.11); c.fillRect(0,CH*0.89,CW,CH*0.11); }
  if(ui.say.classList.contains('on')||ASK.open){ const L=TST.log[TST.log.length-1]; if(L){ c.font='600 '+24*u+'px sans-serif'; c.textAlign='center'; const words=(L.who?L.who+': ':'').concat(L.text).split(' '), rows=['']; for(const q of words){ const t=rows[rows.length-1]; if(c.measureText(t+' '+q).width>CW*0.8) rows.push(q); else rows[rows.length-1]=(t+' '+q).trim(); } rows.forEach((r,i)=>{ const y=CH*0.95-(rows.length-1-i)*30*u; c.lineWidth=5*u; c.strokeStyle='#000'; c.strokeText(r,CW/2,y); c.fillStyle='#fff'; c.fillText(r,CW/2,y); }); } }
  return cv.toDataURL('image/jpeg',0.84); }
function tState(){ const r=n=>Math.round(n*100)/100, F=TST.fps[TST.cur||'new']; return {ver:TST.ver,at:new Date().toISOString(),start:TST.cur||'',name:tName(TST.cur),step:stNow(),chapter:curChapter(),phase:G.phase,stages:[STP.stage,OR.st,AV.st,HM.st,AS.st,FR.st,RF.st].map(q=>q||'').join('|'),scene:SCN.on?{shot:SCN.i,t:r(SCN.t),of:SCN.on.shots.length,film:FILM.i}:null,pos:[r(P.pos.x),r(P.pos.y),r(P.pos.z)],heading:r(P.heading),mounted:!!P.mounted,cam:[camera.position.x,camera.position.y,camera.position.z,CAM.yaw,CAM.pitch].map(r),time:r(G.dayT||0),hp:Math.round(P.hp),will:Math.round(P.will),objective:ui.objMain.textContent,line:(TST.log[TST.log.length-1]||{}).id||'',deeds:Object.assign({},DEEDS),q:QUAL.mode+'/'+QUAL.level,scale:r(TOPK.k||1),fps:F?Math.round(F.n/F.t):0,screen:[innerWidth,innerHeight,devicePixelRatio]}; }

/* ---------- a picture with a note ---------- */
function tShot(){ if(TST.open||G.state==='title') return; let src='', st=null; try{ src=tPic(1600); st=tState(); }catch(e){ console.error(e); toast('Знімок не вдався',true); return; } tOpen('p');
  tBox.appendChild(tEl('h3',null,'Що тут не так?')); const two=tEl('div','two'), L=tEl('div'), R=tEl('div'), pic=tEl('div','pic'), im=tEl('img'), T=tEl('textarea'), marks=[]; im.src=src; im.alt='Знімок гри'; pic.appendChild(im); L.append(pic,tEl('p',null,'Клацни на знімку, щоб обвести місце. Написів і кнопок гри на ньому немає: якщо зауваження до них, зроби знімок екрана засобами комп\'ютера і встав сюди (Ctrl+V).'));
  pic.addEventListener('click',e=>{ const b=pic.getBoundingClientRect(), x=(e.clientX-b.left)/b.width, y=(e.clientY-b.top)/b.height, near=marks.findIndex(m=>Math.hypot((m.x-x)*b.width,(m.y-y)*b.height)<24); if(near>=0){ marks[near].el.remove(); marks.splice(near,1); return; } const i=tEl('i'); i.style.left=x*100+'%'; i.style.top=y*100+'%'; pic.appendChild(i); marks.push({x,y,el:i}); });
  tBox.onpaste=e=>{ const f=[...(e.clipboardData?e.clipboardData.items:[])].find(q=>/^image\//.test(q.type)); if(!f||TST.open!=='p') return; e.preventDefault(); const r=new FileReader(); r.onload=()=>{ const g=new Image(); g.onload=()=>{ const k=Math.min(1,1900/g.width), c=document.createElement('canvas'); c.width=g.width*k; c.height=g.height*k; c.getContext('2d').drawImage(g,0,0,c.width,c.height); im.src=c.toDataURL('image/jpeg',0.86); for(const m of marks.splice(0)) m.el.remove(); }; g.src=r.result; }; r.readAsDataURL(f.getAsFile()); };
  T.placeholder='Наприклад: рука проходить крізь плащ'; T.setAttribute('aria-label','Коментар'); const save=()=>{ const g=()=>{ if(!marks.length) return im.src; const c=document.createElement('canvas'); c.width=im.naturalWidth; c.height=im.naturalHeight; const x=c.getContext('2d'); x.drawImage(im,0,0); for(const m of marks){ for(const [w,s] of [[9,'#000'],[5,'#ff4a2e']]){ x.lineWidth=w*c.width/1600; x.strokeStyle=s; x.beginPath(); x.arc(m.x*c.width,m.y*c.height,42*c.width/1600,0,TAU); x.stroke(); } } return c.toDataURL('image/jpeg',0.84); };
    tAdd({kind:'pic',note:T.value.trim(),pic:g(),st}); tClose(); toast('Записано у звіт'); }; TST.ok=save;
  const row=tEl('div','r'); row.append(tBtn('Записати у звіт',save),tBtn('Скасувати',()=>tClose(),'b q')); R.append(T,row,tEl('p',null,tWhere(st))); two.append(L,R); tBox.appendChild(two); setTimeout(()=>T.focus(),30); }
const tWhere=s=>(s.scene?'Сцена. ':'')+s.name+(s.objective?'. '+s.objective:'')+' ('+s.pos[0]+', '+s.pos[2]+')';

/* ---------- a remark about a spoken line ---------- */
const T_ID=new Map(); for(const k in DLG.lines) if(!T_ID.has(DLG.lines[k])) T_ID.set(DLG.lines[k],k);
function tNote(who,text){ if(!text||!String(text).trim()) return; const L=TST.log, p=L[L.length-1]; if(p&&p.text===text&&p.who===who) return; L.push({who:who||'',text,id:voId(text,who)||T_ID.get(text)||'',voiced:!!VO.len[voId(text,who)],where:tName(TST.cur),step:stNow()}); if(L.length>60) L.shift(); }
{ const _s=sayShow; sayShow=function(w,t,d){ tNote(w,t); _s(w,t,d); }; const _a=ask; ask=function(q){ const r=_a(q); if(r) tNote(q.who,q.text); return r; }; }
let tSrc=null; function tHear(q){ if(tSrc) try{ tSrc.stop(); }catch(e){} tSrc=null; ac(); const p=voLoad(q.text,q.who); if(!p) return; if(AC.state==='suspended') AC.resume(); p.then(b=>{ if(!b) return; const s=AC.createBufferSource(); s.buffer=b; s.connect(master||AC.destination); s.start(); tSrc=s; }); }
const T_KIND=['Наголос','Вимова','Інтонація','Темп або паузи','Не той голос','Слова в репліці','Немає голосу'];
function tLine(){ if(TST.open||G.state==='title') return; let src='', st=null; try{ src=tPic(960); }catch(e){} st=tState(); tOpen('l'); tBox.appendChild(tEl('h3',null,'Зауваження до репліки')); const L=TST.log.slice(-14).reverse(); if(!L.length){ tBox.append(tEl('p',null,'Ще ніхто нічого не сказав. Натисни 9 під час розмови або одразу після неї.'),tBtn('Назад до гри',()=>tClose())); return; }
  const two=tEl('div','two'), A=tEl('div','ln'), B=tEl('div'); two.append(A,B); tBox.appendChild(two); let cur=null; const T=tEl('textarea'); T.placeholder='Як має бути'; T.setAttribute('aria-label','Коментар до репліки');
  const pick=(q,b)=>{ cur={q,stress:[],kinds:new Set()}; for(const o of A.children) o.setAttribute('aria-pressed',o===b); B.textContent=''; const W=tEl('div','w'), S=tEl('div','s'), got=tEl('p'), C=tEl('div','ch'); B.append(tEl('p',null,'Клацни слово, а потім літеру, на яку має падати наголос.'),W,S,got);
    const box={}; for(const k of T_KIND){ const l=tEl('label'), i=tEl('input'); i.type='checkbox'; i.addEventListener('change',()=>i.checked?cur.kinds.add(k):cur.kinds.delete(k)); l.append(i,' '+k); C.appendChild(l); box[k]=i; }
    const show=()=>{ got.textContent=cur.stress.length?'Наголос: '+cur.stress.join(', '):''; };
    q.text.split(/\s+/).forEach(w=>{ const bare=w.replace(/[^\p{L}'’ʼ-]/gu,''); if(!/[аеєиіїоуюя]/i.test(bare)) { W.appendChild(tEl('span',null,w)); return; } const b=tBtn(w,()=>{ for(const o of W.children) if(o.tagName==='BUTTON') o.setAttribute('aria-pressed',o===b); S.textContent=''; [...bare].forEach((c,i)=>{ if(!/[аеєиіїоуюя]/i.test(c)){ S.append(c); return; } const v=tBtn(c,()=>{ const m=[...bare]; m[i]+='\u0301'; const n=m.join(''); cur.stress=cur.stress.filter(x=>x.normalize('NFD').replace(/\u0301/g,'')!==bare.normalize('NFD')); cur.stress.push(n); cur.kinds.add('Наголос'); box['Наголос'].checked=true; show(); S.textContent=n; },''); v.setAttribute('aria-label','Наголос на '+c); S.appendChild(v); }); },''); W.appendChild(b); });
    const r1=tEl('div','r'), r2=tEl('div','r'), h=tBtn('Прослухати ще раз',()=>tHear(q),'b q'); h.disabled=!q.voiced; r1.appendChild(h); if(!q.voiced) r1.appendChild(tEl('span',null,'Ця репліка без голосу')); r2.append(tBtn('Записати у звіт',save),tBtn('Скасувати',()=>tClose(),'b q')); B.append(r1,C,T,r2); };
  const save=()=>{ if(!cur.kinds.size&&!T.value.trim()&&!cur.stress.length){ T.focus(); T.placeholder='Напиши, що не так, або познач вище'; return; } tAdd({kind:'line',note:T.value.trim(),who:cur.q.who,text:cur.q.text,id:cur.q.id,stress:cur.stress,kinds:[...cur.kinds],pic:src,st,where:cur.q.where}); tClose(); toast('Записано у звіт'); }; TST.ok=save;
  L.forEach((q,i)=>{ const b=tBtn('',()=>pick(q,b),''); b.append(tEl('b',null,q.who||'Напис'),q.text); A.appendChild(b); if(!i) pick(q,b); }); }

/* ---------- the report lives in the browser until it is saved ---------- */
const tDb=new Promise(ok=>{ try{ const r=indexedDB.open('volya_tester',1); r.onupgradeneeded=()=>r.result.createObjectStore('items',{keyPath:'n',autoIncrement:true}); r.onsuccess=()=>ok(r.result); r.onerror=r.onblocked=()=>ok(null); }catch(e){ ok(null); } });
const tTx=f=>tDb.then(d=>{ if(!d) return null; return new Promise(ok=>{ const t=d.transaction('items','readwrite'), q=f(t.objectStore('items')); t.oncomplete=()=>ok(q&&q.result); t.onerror=t.onabort=()=>{ ok(null); toast('Браузер не зберіг запис: завантаж звіт, поки сторінка відкрита',true); }; }); });
tTx(s=>s.getAll()).then(a=>{ if(a) TST.items=a.concat(TST.items); tCount(); });
function tAdd(o){ TST.items.push(o); tCount(); tTx(s=>s.add(o)).then(n=>{ if(n) o.n=n; }); }
function tDel(o){ TST.items=TST.items.filter(q=>q!==o); tCount(); if(o.n) tTx(s=>s.delete(o.n)); }
const tCount=()=>{ const n=TST.items.length; tBar.lastChild.lastChild.textContent='Місії та звіт'+(n?': '+n:''); };
/* errors of the game and how even the picture is come into the report by themselves */
function tErr(m){ m=String(m).slice(0,700); const o=TST.errs.find(q=>q.m===m); if(o){ o.n++; return; } if(TST.errs.length<60){ TST.errs.push({m,n:1,where:tName(TST.cur),step:G.state==='title'?'':stNow()}); tKeep(); } }
{ try{ const k=JSON.parse(localStorage.getItem('volya_tst')||'{}'); TST.errs=k.errs||[]; TST.fps=k.fps||{}; TST.god=!!k.god; TST.name=k.name||''; }catch(e){} } let tK=0; function tKeep(){ clearTimeout(tK); tK=setTimeout(()=>{ try{ localStorage.setItem('volya_tst',JSON.stringify({errs:TST.errs,fps:TST.fps,god:TST.god,name:TST.name})); }catch(e){} },400); }
addEventListener('error',e=>tErr((e.error&&e.error.stack)||e.message||'')); addEventListener('unhandledrejection',e=>tErr((e.reason&&e.reason.stack)||e.reason)); { const _e=console.error; console.error=function(...a){ try{ tErr(a.map(q=>q&&q.stack||q).join(' ')); }catch(e){} _e.apply(console,a); }; }
{ let t=0; const _p=FEAT.post; FEAT.post=function(real){ _p(real); tBar.classList.toggle('on',G.state==='play'||G.state==='choice'||G.state==='win'); if(TST.god&&G.state==='play'&&!P.dead&&P.hp<35) P.hp=35; tSceneTick(real); const r=TOPK.raw; if(G.state!=='play'||tCov.classList.contains('on')||document.hidden||!(r>0&&r<1)) return; const k=TST.cur||'new', F=TST.fps[k]||(TST.fps[k]={n:0,t:0,slow:0,worst:0}); F.n++; F.t+=r; if(r>0.05) F.slow++; if(r>F.worst) F.worst=r; if((t+=r)>10){ t=0; tKeep(); } }; }
{ const _h=hurtPlayer; hurtPlayer=function(d,...a){ return _h(TST.god?Math.min(d,Math.max(0,P.hp-35)):d,...a); }; }

/* ---------- a scene watched on its own ends with a question what next ---------- */
function tSceneTick(real){ if(!TST.cur||TST.cur[0]!=='s'||TST.run||TST.done||TST.open||G.state!=='play'||tCov.classList.contains('on')) return; if(SCN.on){ TST.seen=1; TST.q=0; return; } if(!TST.seen||PRO.pend) return; TST.q=(TST.q||0)+real; if(TST.q<0.35||BOR.busy&&TST.q<4) return; TST.done=true; tOpen('e'); const n=+TST.cur.slice(1), r=tEl('div','r'); r.append(tBtn('Ще раз',()=>tGo(TST.cur)),...(TSC[n+1]?[tBtn('Далі: '+TSC[n+1][0],()=>tGo('s'+(n+1)),'b q')]:[]),tBtn('Усі сцени',()=>{ tTab('s'); },'b q'),tBtn('Грати з цього місця',()=>tClose(),'b q')); tBox.append(tEl('h3',null,'Сцену переглянуто: '+TSC[n][0]),r,tBtn('Зауваження до репліки',()=>{ tClose(true); G.state=TST.was; tLine(); },'b q')); }

/* ---------- the window with everything ---------- */
function tMenu(k){ if(TST.open) return; tOpen(k); tTab(k); }
function tTab(k){ TST.open=k; tBox.textContent=''; const top=tEl('div','top'); top.setAttribute('role','tablist'); for(const [q,t] of [['m','Місії'],['s','Кат-сцени'],['r','Звіт'+(TST.items.length?': '+TST.items.length:'')],['h','Як тестувати']]){ const b=tBtn(t,()=>tTab(q),''); b.setAttribute('role','tab'); b.setAttribute('aria-selected',q===k); top.appendChild(b); } const x=tBtn(G.state==='title'?'Закрити':'Назад до гри',()=>tClose(),'x'); top.appendChild(x); tBox.appendChild(top); ({m:tTabM,s:tTabS,r:tTabR,h:tTabH})[k](); }
function tTabM(){ tBox.appendChild(tEl('p',null,'Кожна місія починається одразу, попередні проходити не треба. Рішення в них уже прийнято: Борт вибрав родину, зерно сховано, наказ батька виконано.')); STORY.forEach(([a,L])=>{ tBox.appendChild(tEl('h3',null,a)); const g=tEl('div','g'); for(const [id,t] of L){ const b=tBtn(id+' '+t,()=>tGo('m'+id),TST.cur==='m'+id?'now':''); g.appendChild(b); } tBox.appendChild(g); });
  tBox.appendChild(tEl('h3',null,'Інше')); const g=tEl('div','g'); g.appendChild(tBtn('Уся історія від прологу',()=>tGo('s0'),'')); g.appendChild(tBtn('Вільна гра після історії',()=>tGo('mfree'),'')); tBox.appendChild(g); const l=tEl('label'), i=tEl('input'), r=tEl('div','r'); i.type='checkbox'; i.checked=TST.god; i.addEventListener('change',()=>{ TST.god=i.checked; tKeep(); }); l.append(i,' Аргіс не гине в боях'); r.appendChild(l); tBox.appendChild(r); }
TGO.free=()=>[TW(null,()=>applySave({v:SAVE_VERSION,ch:'free',will:70,won:{},trained:true,oath:true,deeds:Object.assign({},TD['5.5'])}))];
function tTabS(){ tBox.appendChild(tEl('p',null,'Сцена запускається окремо й у кінці зупиняється. Пробіл її пропускає.')); const g=tEl('div','g'); TSC.forEach(([t],i)=>g.appendChild(tBtn(t,()=>tGo('s'+i),TST.cur==='s'+i?'now':''))); tBox.appendChild(g); }
function tTabH(){ for(const [h,L] of [['Під час гри',['Клавіша 8: гра стає на паузу, з\'являється знімок. Обведи місце, напиши, що не так.','Клавіша 9: останні репліки. Вибери потрібну, клацни слово і літеру, на яку має падати наголос, або опиши іншу помилку.','Клавіша 0: місії, сцени та звіт.']],['Звіт',['Усі записи лежать у цьому браузері, доки їх не видалити. Сама гра нічого нікуди не надсилає.','На вкладці «Звіт» завантаж файл і надішли його авторові гри. У файлі є знімки, коментарі, місце в грі, помилки програми, плавність картинки, назви браузера й відеокарти.','Збереження версії для тестерів окремі: звичайна гра на цьому комп\'ютері лишається, де була.']]]){ tBox.appendChild(tEl('h3',null,h)); for(const t of L) tBox.appendChild(tEl('p',null,t)); } }
function tTabR(){ const I=TST.items; const nm=tEl('input'); nm.type='text'; nm.value=TST.name||''; nm.placeholder='Ім\'я тестера (за бажанням)'; nm.setAttribute('aria-label','Ім\'я тестера'); nm.style.maxWidth='320px'; nm.addEventListener('input',()=>{ TST.name=nm.value.slice(0,60); tKeep(); }); const r=tEl('div','r'), d=tBtn('Завантажити звіт',()=>{ tSaveFile(); s.textContent='Файл збережено в завантаженнях браузера. Надішли його авторові гри.'; }), s=tEl('span'); d.disabled=!I.length&&!TST.errs.length&&!Object.keys(TST.fps).length; r.append(nm,d,s); tBox.appendChild(r);
  if(!I.length) tBox.appendChild(tEl('p',null,'Записів ще немає. У грі натисни 8 для знімка або 9 для зауваження до репліки.')); for(const o of I.slice().reverse()){ const q=tEl('div','it'), a=tEl('div'), b=tEl('div'); if(o.pic){ const m=tEl('img'); m.src=o.pic; m.alt=''; a.appendChild(m); } for(const t of tRows(o)) b.appendChild(tEl('div',null,t)); b.appendChild(tEl('small',null,tWhere(o.st))); q.append(a,b,tBtn('Видалити',()=>{ tDel(o); tTab('r'); },'b q')); tBox.appendChild(q); }
  if(I.length||TST.errs.length){ let sure=false; const c=tBtn('Очистити звіт',()=>{ if(!sure){ sure=true; c.textContent='Точно видалити всі записи?'; return; } TST.items=[]; TST.errs=[]; TST.fps={}; tKeep(); tCount(); tTx(s=>s.clear()); tTab('r'); },'b q'); const w=tEl('div','r'); w.appendChild(c); tBox.appendChild(w); } }
const tRows=o=>o.kind==='line'?[o.who+': «'+o.text+'»',[o.kinds.join(', '),o.stress.join(', ')].filter(Boolean).join(': '),o.note].filter(Boolean):[o.note||'Без коментаря'];
function tGpu(){ try{ const g=renderer.getContext(), e=g.getExtension('WEBGL_debug_renderer_info'); return String(e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)); }catch(e){ return ''; } }
/* one page with everything inside: opens in any browser, and the numbers for the author lie in it as data */
function tFile(){ const E=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]), I=TST.items, day=new Date().toISOString().slice(0,10), data={ver:TST.ver,day,name:TST.name||'',gpu:tGpu(),ua:navigator.userAgent,mem:navigator.deviceMemory||0,cores:navigator.hardwareConcurrency||0,screen:[screen.width,screen.height,devicePixelRatio],q:QUAL.mode+'/'+QUAL.level,items:I.map((o,i)=>Object.assign({},o,{pic:o.pic?'#p'+(i+1):''})),errs:TST.errs,fps:TST.fps};
  const f=Object.entries(TST.fps).filter(q=>q[1].t>3).map(([k,F])=>'<tr><td>'+E(tName(k==='new'?'':k))+'</td><td>'+Math.round(F.n/F.t)+'</td><td>'+Math.round(F.slow/F.n*1000)/10+'%</td><td>'+Math.round(F.worst*1000)+' мс</td><td>'+Math.round(F.t/60*10)/10+' хв</td></tr>').join('');
  return '<!doctype html><html lang="uk"><meta charset="utf-8"><title>Воля: звіт тестера</title><meta name="viewport" content="width=device-width"><style>body{font:17px/1.5 system-ui,sans-serif;max-width:1000px;margin:24px auto;padding:0 16px;color:#201a16;background:#fbf7ef}img{max-width:100%;display:block;margin:8px 0}article{border-top:2px solid #b98a3a;padding:14px 0}small{color:#6a5c4c;overflow-wrap:anywhere}td,th{text-align:left;padding:3px 14px 3px 0}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px}</style><h1>Воля: звіт тестера</h1><p>'+E([data.name,day,'версія '+data.ver,'графіка '+data.q].filter(Boolean).join(', '))+'<br><small>'+E(data.gpu+'. '+data.ua)+'</small></p>'
    +I.map((o,i)=>'<article id="p'+(i+1)+'"><h2>'+(i+1)+'. '+(o.kind==='line'?'Репліка':'Знімок')+'</h2>'+tRows(o).map(t=>'<p>'+E(t)+'</p>').join('')+'<small>'+E(tWhere(o.st)+(o.id?'. '+o.id:''))+'</small>'+(o.pic?'<img alt="" src="'+o.pic+'">':'')+'</article>').join('')
    +(f?'<article><h2>Плавність</h2><table><tr><th>Місія або сцена</th><th>Кадрів за секунду</th><th>Повільних кадрів</th><th>Найдовший</th><th>Час</th></tr>'+f+'</table></article>':'')+(TST.errs.length?'<article><h2>Помилки програми</h2>'+TST.errs.map(e=>'<pre>'+E((e.where||'')+' ×'+e.n+'\n'+e.m)+'</pre>').join('')+'</article>':'')+'<script type="application/json" id="data">'+JSON.stringify(data).replace(/</g,'\\u003c')+'<'+'/script></html>'; }
function tSaveFile(){ const u=URL.createObjectURL(new Blob([tFile()],{type:'text/html'})), a=document.createElement('a'), n=(TST.name||'').replace(/[^\p{L}\d-]+/gu,'-').replace(/^-+|-+$/g,''); a.href=u; a.download='volya-zvit-'+(n?n+'-':'')+new Date().toISOString().slice(0,16).replace(/[:T]/g,'-')+'.html'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),60000); }

/* ---------- in the main menu and on pause ---------- */
{ const box=document.querySelector('#title .actions'), P0=document.querySelector('#pause .actions'), nm=document.querySelector('#title .panel h2'); if(nm) nm.textContent='Версія для тестування'; [['Місії, кат-сцени, звіт','m'],['Як тестувати','h']].forEach(([t,k],i)=>{ const b=tBtn(t,()=>tMenu(k),'tstb'); b.style.order=-10+i; box.prepend(b); });
  { const b=tBtn('Місії та звіт тестера',()=>{ TST.was='play'; TST.open='m'; tOpen('m'); TST.was='play'; showOnly(null); tTab('m'); },'btn'); P0.insertBefore(b,P0.children[1]); }
  let go=''; try{ go=sessionStorage.getItem('volya_tst_go')||''; sessionStorage.removeItem('volya_tst_go'); }catch(e){} if(go){ const b=tBtn('Почати: '+tName(go),()=>tGo(go),'tstb'); b.style.order=-20; box.prepend(b); setTimeout(()=>{ if(TTL.lit) TTL.lit(b,true); },60); } }
Object.assign(TST,{go:tGo,scenes:TSC,menu:tMenu,shot:tShot,line:tLine,file:tFile,add:tAdd});
}
