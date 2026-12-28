// ===================== 36. THE SPARRING MENTOR: a bot with a lesson plan, in place of the straw dummy =====================
const TUT_W=[
  {t:'Підійди й бий <kbd>ЛКМ</kbd>. Влуч у наставника',ev:'hit',n:4,bot:'still'},
  {t:'Серія: тисни <kbd>ЛКМ</kbd> у ритм — наступний удар, коли попередній уже влучив. Доведи серію до фінішу',ev:'fin',n:1,bot:'still'},
  {t:'Затисни <kbd>ЛКМ</kbd> і відпусти — важкий удар',ev:'heavy',n:2,bot:'still'},
  {t:'Наставник атакує. Тримай <kbd>ПКМ</kbd> — блок щитом',ev:'block',n:2,bot:'attack'},
  {t:'Парирування: натисни <kbd>ПКМ</kbd> саме тоді, коли його рука йде вниз',ev:'parry',n:1,bot:'attack'},
  {t:'Після парирування одразу бий <kbd>ЛКМ</kbd> — це рипост, шкода ×1,8',ev:'ripo',n:1,bot:'attack'},
  {t:'Червоний замах <b style="color:#ff6a50">!!</b> пробиває щит. Ухиляйся перекатом <kbd>C</kbd>',ev:'dodge',n:2,bot:'gb'},
  {t:'Наставник сховався за щит. Зламай блок: важкий удар (затисни <kbd>ЛКМ</kbd>) або щит <kbd>G</kbd>',ev:'break',n:1,bot:'block'},
  {t:'Стійки: <kbd>1</kbd> рівновага, <kbd>2</kbd> натиск, <kbd>3</kbd> оборона. Перемкни двічі',ev:'stance',n:2,bot:'still'},
  {t:'Вільний спаринг: поклади наставника',ev:'win',n:1,bot:'free'}];
const TUT_F=[
  {t:'Рух як у файтингу: <kbd>A</kbd>/<kbd>D</kbd> — вперед і назад, двічі — ривок. Підійди до наставника',ev:'walk',n:1,bot:'still'},
  {t:'<kbd>ЛКМ</kbd> — джеб, <kbd>ПКМ</kbd> — крос. Влуч у наставника',ev:'hit',n:4,bot:'still'},
  {t:'Хук: тримай <kbd>Q</kbd> і бий <kbd>ЛКМ</kbd>/<kbd>ПКМ</kbd>',ev:'hook',n:2,bot:'still'},
  {t:'Аперкот: тримай <kbd>E</kbd> і бий',ev:'upper',n:1,bot:'still'},
  {t:'Наставник закрив голову. Бий у корпус: тримай <kbd>C</kbd> і бий',ev:'body',n:2,bot:'block'},
  {t:'Серія: джеб і одразу крос (<kbd>ЛКМ</kbd> → <kbd>ПКМ</kbd>) — друга рука летить, щойно влучила перша',ev:'combo',n:2,bot:'still'},
  {t:'Наставник б\'є. Тримай <kbd>Пробіл</kbd> — блок голови',ev:'block',n:2,bot:'attack'},
  {t:'Нирок: натисни <kbd>X</kbd>, коли кулак уже летить у голову',ev:'dodge',n:1,bot:'attack'},
  {t:'Обхід: <kbd>W</kbd> або <kbd>S</kbd>, коли він б\'є прямим — кулак пройде повз',ev:'side',n:1,bot:'attack'},
  {t:'Ідеальний блок або нирок відкриває контратаку — одразу бий у відповідь',ev:'counter',n:1,bot:'attack'},
  {t:'<kbd>Shift</kbd> + удар — силовий: сильніший, але з\'їдає сили',ev:'power',n:1,bot:'still'},
  {t:'Вільний спаринг: нокаутуй наставника',ev:'win',n:1,bot:'free'}];
const TUT={list:null,i:0,c:0,key:'',done:false,flashT:0,
  start(fist){ this.list=fist?TUT_F:TUT_W; this.key=fist?'volya_tut_f':'volya_tut_w'; this.i=0; this.c=0; let d=false; try{ d=localStorage.getItem(this.key)==='1'; }catch(err){} this.done=d; if(d) this.i=this.list.length; this.render(); },
  mode(){ return (!this.list||this.i>=this.list.length)?'free':this.list[this.i].bot; },
  ev(name){ if(!this.list||this.i>=this.list.length) return; const s=this.list[this.i]; if(s.ev!==name) return; this.c++; this.flashT=0.5;
    if(this.c>=s.n) this.next(); else { tone('sine',880,880,0.08,0.06); this.render(); } },
  next(){ this.i++; this.c=0; tone('sine',660,990,0.18,0.1); edgeFlash('rgba(242,198,92,.45)',0.3);
    if(this.mode()==='free'&&NET.dummy){ NET.dummy.hp=NET.dummy.maxHp; }
    if(this.i>=this.list.length){ this.done=true; try{ localStorage.setItem(this.key,'1'); }catch(err){} banner('Навчання пройдено','Наставник тепер б\'ється на повну',2.8); }
    else if(this.i===this.list.length-1) banner('Останній крок','Вільний спаринг з наставником',2.2);
    this.render(); },
  restart(){ try{ localStorage.removeItem(this.key); }catch(err){} this.done=false; this.i=0; this.c=0; this.render(); toast('Навчання спочатку'); },
  render(){ const el=tutEl; if(!el) return; const L=this.list; if(!L) return;
    const B=NET.dummy&&NET.dummy.bs; const score=B?'<span class="sc">Ти '+B.won+' : '+B.lost+' Наставник</span>':'';
    if(this.i>=L.length){ el.innerHTML='<div class="h">Спаринг з наставником'+score+'</div><div class="t">Б\'ється без підказок: телеграфує замах, ставить блок, карає за помилки.</div><div class="f"><kbd>N</kbd> навчання спочатку</div>'; return; }
    const s=L[this.i]; let dots=''; for(let k=0;k<s.n;k++) dots+='<i'+(k<this.c?' class="on"':'')+'></i>';
    el.innerHTML='<div class="h">Навчання · '+(this.i+1)+' / '+L.length+score+'</div><div class="t">'+s.t+'</div><div class="f"><span class="dots">'+dots+'</span><span><kbd>N</kbd> пропустити крок</span></div>'; } };
const tutEl=(()=>{ const d=document.createElement('div'); d.id='tutPanel'; d.hidden=true; document.body.appendChild(d);
  const st=document.createElement('style'); st.textContent=
   '#tutPanel{position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:min(440px,calc(100vw - 460px));min-width:260px;z-index:7;pointer-events:none;background:rgba(20,15,22,.72);border-top:2px solid #f2c65c;padding:7px 12px 8px;font:600 14px/1.35 "Alegreya Sans",system-ui,sans-serif;color:#f2e8d5;text-shadow:0 1px 2px #000}'
  +'#tutPanel .h{display:flex;justify-content:space-between;gap:10px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#f2c65c}#tutPanel .sc{color:#c4b293;letter-spacing:.06em}'
  +'#tutPanel .t{margin:3px 0 4px;font-size:15px}#tutPanel .f{display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#c4b293}'
  +'#tutPanel kbd{font:700 11px system-ui;padding:1px 5px;border:1px solid rgba(242,198,92,.55);border-radius:3px;background:rgba(0,0,0,.4);color:#f2e8d5}'
  +'#tutPanel .dots i{display:inline-block;width:9px;height:9px;margin-right:4px;border:1px solid #f2c65c;transform:rotate(45deg)}#tutPanel .dots i.on{background:#f2c65c}'
  +'#tutPanel.pulse{border-top-color:#fff}#tutPanel.paused .t{color:#c4b293}';
  document.head.appendChild(st); return d; })();

// the mentor himself: built like any remote fighter, but his "network state" is written here, every frame
function netDummy(){ if(NET.dummy) return; const x=NETA.x+NETA.R*0.55, z=NETA.z, fist=NET.lo==='fist', lo=NET_LO[NET.lo]&&NET_LO[NET.lo].bow?'akinak':NET.lo;
  const e=mkAvatar('bot',{p:[x,0,z,-Math.PI/2],c:'#5e6e3a',w:lo});
  e.dummy=true; e.bot=true; e.net.n='Наставник'; e.who='Наставник'; e.tag.classList.add('dummy'); e.tag.querySelector('b').textContent='Наставник'; e.tag.querySelector('s').textContent='';
  e.maxHp=fist?100:150; e.hp=e.maxHp; if(fist) e.net.fm=1;
  const w=NET_LO[lo]?NET_LO[lo].w:'akinak';
  e.bs={fist,x,z,home:{x,z},st:'idle',t:0,cd:2,atk:null,block:false,guardT:0,stun:0,seq:0,won:0,lost:0,lastSt:P.stance|0,swingSeen:-1,strafe:1,
    reach:fist?1.7:w==='spear'?2.7:w==='sagaris'?2.25:2.1,ids:fist?null:w==='spear'?['p1','p2']:w==='sagaris'?['s1','s2']:['a1','a2'],paused:false};
  NET.dummy=e; TUT.start(fist); };

function botBusy(){ return [...NET.av.values()].some(x=>!x.dummy&&!x.dead&&x.hostile); }
function botStartAtk(e,mode){ const B=e.bs, tut=mode!=='free';
  if(B.fist){ let id='fj', zone=0;
    if(mode==='free'){ const r=Math.random(); id=r<0.32?'fj':r<0.56?'fc':r<0.72?'fhr':r<0.82?'fhl':r<0.9?'fur':'fj'; zone=r>0.9?1:0; }
    else id=Math.random()<0.5?'fj':'fc';
    const M=FMOVES[id], W=tut?0.75:0.38;
    B.atk={id,M,zone,kick:false,dur:W/M.hk,hk:M.hk,dmg:M.dmg*(tut?0.6:0.85),reach:M.reach,heavy:false,gb:false,hit:false};
    e.net.fmv={M,t:0,dur:B.atk.dur,hk:M.hk,body:zone===1,power:false}; B.st='strike'; B.t=0;
    floatText(e.pos.x,e.pos.y+2.7,e.pos.z,'!','info'); return; }
  const gb=mode==='gb'||(mode==='free'&&Math.random()<0.22), id=B.ids[Math.random()<0.5?0:1], M=MOVES[id];
  B.atk={id,M,gb,heavy:gb,W:gb?(tut?1.0:0.7):(tut?0.8:0.42),dur:0.55,dmg:gb?14:(tut?7:10),reach:B.reach+0.2,hit:false};
  B.st='wind'; B.t=0; floatText(e.pos.x,e.pos.y+2.7,e.pos.z,gb?'!!':'!',gb?'hurt':'info'); if(gb) tone('sawtooth',180,120,0.25,0.06); }
function botDeliver(e){ const B=e.bs, A=B.atk; if(!A||A.hit) return; A.hit=true;
  const dx=P.pos.x-e.pos.x, dz=P.pos.z-e.pos.z, d=Math.hypot(dx,dz);
  if(d>A.reach+(B.fist?0.1:0.4)||P.dead){ floatText(e.pos.x,e.pos.y+2.4,e.pos.z,'Мимо','block'); return; }
  let dmg=A.dmg, fl=0;
  if(B.fist){ fl=512|(A.zone<<10)|(A.kick?16384:0); if(A.zone===0) dmg=Math.min(dmg,Math.max(0,FIST.head-12)); }
  else { fl=(A.heavy?2:0)|(A.gb?4:0); dmg=Math.min(dmg,Math.max(0,(P.hp-10)/1.45)); }
  dmg=Math.round(dmg);
  const n0=NET.rs.length, hp0=P.hp; netTakeHit(e,[++B.seq,NET.me,dmg,fl,r2(e.pos.x),r2(e.pos.z)]); let res='hit';
  if(NET.rs.length>n0){ const r=NET.rs.pop(); NET.rsId--; res=r.a[2]; }
  if(res==='parry'){ B.stun=1.4; B.st='idle'; B.atk=null; e.net.mv=null; floatText(e.pos.x,e.pos.y+3,e.pos.z,'Відкритий!','heavy'); TUT.ev('parry'); }
  else if(res==='block'){ TUT.ev('block'); if(B.fist&&FIST.counterT>0) B.cOpen=G.clock+1; }
  else if(res==='dodge'){ TUT.ev('dodge'); if(B.fist) B.cOpen=G.clock+1.1; }
  // in a free bout, the mentor wins on points before anyone really goes down
  if(TUT.mode()==='free'&&!P.dead&&(B.fist?FIST.head<=14:P.hp<=12)){ B.lost++; banner('Наставник переміг','Відновись — і ще раз',2.2); botReset(e); }
  if(TUT.mode()!=='free'&&!B.fist&&P.hp<40) P.hp=Math.min(100,P.hp+20); }
function botReset(e){ const B=e.bs; e.hp=e.maxHp; B.st='idle'; B.atk=null; B.stun=0; B.cd=2.2; e.net.mv=null; e.net.fmv=null;
  if(B.fist) fistReset(); else { P.hp=100; P.fst=100; } TUT.render(); }
function botDown(e){ const B=e.bs; if(TUT.mode()==='free'){ B.won++; TUT.ev('win'); banner(B.fist?'Нокаут!':'Перемога','Ти поклав наставника',2.4); netSpirit(20); botReset(e); }
  else { e.hp=e.maxHp; floatText(e.pos.x,e.pos.y+3.1,e.pos.z,'Добре б\'єш!','info'); } }
function botInterrupt(e){ const B=e.bs; if(B.st==='wind'||(B.st==='strike'&&B.atk&&!B.atk.hit&&B.t<B.atk.dur*B.atk.hk*0.85)){ B.st='idle'; B.atk=null; e.net.fmv=null; e.net.mv=null; B.stun=0.6; floatText(e.pos.x,e.pos.y+3.3,e.pos.z,'Перервав замах!','info'); netSpirit(6); } }

// the player's weapon on the mentor
function botWeaponHit(e,dmg,fx,fz,proj){ const B=e.bs; proj=proj||{}; const arrow=!!proj.g, heavy=!!proj.heavy, bash=!!proj.bash, M=proj.move||null;
  const a=Math.atan2(fx-e.pos.x,fz-e.pos.z), front=Math.abs(angDiff(e.facing,a))<1.4;
  if(B.block&&front&&!arrow&&B.stun<=0){ const sx=e.pos.x+Math.sin(e.facing)*0.6, sz=e.pos.z+Math.cos(e.facing)*0.6;
    if(heavy||bash||(M&&M.gb)){ B.block=false; B.guardT=0; B.stun=1.0; B.st='idle'; B.atk=null; floatText(e.pos.x,e.pos.y+3,e.pos.z,'Блок зламано!','heavy'); sparkBurst(sx,e.pos.y+1.3,sz,14,1,0.85,0.4,4); sfx.block(); netSpirit(8); TUT.ev('break'); return; }
    floatText(e.pos.x,e.pos.y+2.8,e.pos.z,'Блок','block'); sparkBurst(sx,e.pos.y+1.3,sz,8,0.9,0.9,1,3); sfx.block(); e.flash=0.3; return; }
  let d=Math.round(dmg*(arrow?0.85:1.3)), rip=false;
  if(!arrow&&NET.ripo&&NET.ripo.peer===e.net.peer&&G.clock<NET.ripo.until){ d=Math.round(d*1.8); rip=true; NET.ripo=null; floatText(e.pos.x,e.pos.y+3.3,e.pos.z,'Рипост!','heavy'); }
  botInterrupt(e);
  e.hp-=d; e.flash=1; netSpirit(d*0.6+3); floatText(e.pos.x,e.pos.y+2.6,e.pos.z,String(d),heavy||rip?'heavy':''); sparkBurst(e.pos.x,e.pos.y+1.5,e.pos.z,8,1,0.85,0.5,3); sfx.hit();
  clipOn(e.h,'RecieveHit',{ts:1.6,dur:0.36,fade:0.05});
  TUT.ev('hit'); if(heavy) TUT.ev('heavy'); if(M&&M.fin) TUT.ev('fin'); if(rip) TUT.ev('ripo');
  if(e.hp<=0) botDown(e); }
{ const _ndh=netDummyHit; netDummyHit=function(e,dmg,fx,fz,proj){ if(e.bot) return botWeaponHit(e,dmg,fx,fz,proj); return _ndh(e,dmg,fx,fz,proj); }; }

// the player's fists on the mentor
function botFistHit(o,dmg,A,M,zone){ const B=o.bs, a=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z), front=Math.abs(angDiff(o.facing,a))<1.4;
  if(M.kind==='push'){ const ux=-Math.sin(a), uz=-Math.cos(a); B.x+=ux*1.4; B.z+=uz*1.4; B.stun=0.5; B.block=false; botInterrupt(o); floatText(o.pos.x,o.pos.y+2.8,o.pos.z,'Відштовхнув','info'); fistThud(o,false); return; }
  if(B.block&&front&&zone===0&&B.stun<=0){ floatText(o.pos.x,o.pos.y+2.8,o.pos.z,'Блок','block'); fistThud(o,false); sfx.block(); return; }
  botInterrupt(o);
  const counter=A.counter||(B.cOpen&&G.clock<B.cOpen); if(counter){ dmg*=A.counter?1:1.5; B.cOpen=0; floatText(o.pos.x,o.pos.y+3.2,o.pos.z,'Контратака!','heavy'); }
  const n=Math.round(dmg); o.hp-=n; o.flash=1; floatText(o.pos.x,o.pos.y+2.6,o.pos.z,String(n)+(zone===1?' корпус':zone===2?' нога':''),A.power||M.kind==='high'?'heavy':'');
  clipOn(o.h,'RecieveHit',{ts:1.6,dur:0.36,fade:0.05}); fistThud(o,A.power||M.leg); netSpirit(n*0.6+2);
  if(zone===2){ B.stun=Math.max(B.stun,0.25); }
  TUT.ev('hit'); if(M.kind==='hook') TUT.ev('hook'); if(M.kind==='upper') TUT.ev('upper'); if(zone===1&&M.arm) TUT.ev('body'); if(M.leg) TUT.ev('kick'); if(A.power) TUT.ev('power'); if(counter) TUT.ev('counter');
  if(o.hp<=0) botDown(o); }

// his mind, every frame (before his figure is posed like any remote fighter)
function botTick(e,dt){ const B=e.bs, N=e.net;
  B.paused=botBusy()||G.state!=='play'||P.dead||NET.respawnT>0;
  const mode=B.paused?'still':TUT.mode(), free=mode==='free';
  if(P.stance!==B.lastSt){ B.lastSt=P.stance; if(!B.fist) TUT.ev('stance'); } if(B.fist&&!B.paused&&Math.hypot(P.pos.x-B.x,P.pos.z-B.z)<2.2&&(keys.KeyA||keys.KeyD||FW.dash)) TUT.ev('walk');
  B.t+=dt; B.cd-=dt; if(B.stun>0) B.stun-=dt; if(B.guardT>0) B.guardT-=dt;
  const dx=P.pos.x-B.x, dz=P.pos.z-B.z, d=Math.hypot(dx,dz)||1, ux=dx/d, uz=dz/d;
  let face=Math.atan2(dx,dz), sp=0, mx=0, mz=0;
  if(B.paused){ const hx=B.home.x-B.x, hz=B.home.z-B.z, hd=Math.hypot(hx,hz); if(hd>0.3){ mx=hx/hd; mz=hz/hd; sp=1.8; face=Math.atan2(hx,hz); } B.st='idle'; B.atk=null; B.block=false; }
  else {
    const want=B.fist?1.25:B.reach-0.45;
    if(B.st==='idle'&&B.stun<=0){
      if(d>want+0.3){ mx=ux; mz=uz; sp=free?2.6:1.8; }
      else if(d<want-0.55){ mx=-ux; mz=-uz; sp=1.4; }
      else if(free){ if(Math.random()<dt*0.5) B.strafe=-B.strafe; mx=uz*B.strafe; mz=-ux*B.strafe; sp=0.9; }
      // guard: always in the block lesson; in a free bout he reads your swings
      const pSwing=B.fist?(FIST.act&&FIST.act.M.kind!=='slip'&&FIST.act.t<0.12):(P.strikeT>=0&&P.strikeT<0.1)||(P.charging&&P.chargeT>0.25);
      if(free&&pSwing&&d<3.2&&B.guardT<=0&&Math.random()<(B.fist?0.3:0.35)) B.guardT=B.fist?0.7:0.9;
      if((mode==='attack'||mode==='gb'||free)&&B.cd<=0&&d<want+0.7){ botStartAtk(e,mode); B.guardT=0; } }
    B.block=B.stun<=0&&B.st==='idle'&&(mode==='block'||(free&&B.guardT>0));
    if(B.st==='wind'){ face=Math.atan2(dx,dz); if(B.t>=B.atk.W){ const A=B.atk; B.st='strike'; B.t=0; e.h.sDir=A.M.dir||'r'; e.h.mst=A.M.st||null; clipOn(e.h,A.M.clip,{ts:cd(A.M.clip)/A.dur,dur:A.dur}); N.mv={M:A.M,t:0,dur:A.dur}; sfx.swing(); if(A.gb&&B.fist===false){ mx=ux; mz=uz; sp=5; } } }
    else if(B.st==='strike'){ const A=B.atk, hk=B.fist?A.hk:(A.M.hk||HITF[A.M.clip]||0.42);
      if(!B.fist&&B.t<A.dur*hk&&A.gb){ mx=ux; mz=uz; sp=4; }
      if(B.fist&&B.t<A.dur*hk&&d>1.05){ mx=ux; mz=uz; sp=1.6; }   // a boxer's step into the punch — you can still step out
      if(!A.hit&&B.t>=A.dur*hk) botDeliver(e);
      if(B.atk&&B.t>=A.dur){ B.st='recover'; B.t=0; } }
    else if(B.st==='recover'){ if(B.t>=(free?0.45:0.7)){ B.st='idle'; B.atk=null; B.cd=free?0.8+Math.random()*1.4:2.0+Math.random()*0.8; } }
  }
  if(B.stun>0){ sp=0; }
  B.x+=mx*sp*dt; B.z+=mz*sp*dt;
  const cx=B.x-NETA.x, cz=B.z-NETA.z, cr=Math.hypot(cx,cz), R=NETA.R-1.2; if(cr>R){ B.x=NETA.x+cx/cr*R; B.z=NETA.z+cz/cr*R; }
  if(d<0.95&&!B.paused){ B.x-=ux*(0.95-d); B.z-=uz*(0.95-d); }
  if(!free&&!B.paused) e.hp=Math.min(e.maxHp,e.hp+dt*3);
  N.tx=B.x; N.tz=B.z; N.ty=e.pos.y; N.vx=0; N.vz=0; N.h=face; N.at=performance.now();
  N.f=(B.block?1:0)|(B.st==='wind'&&!B.fist?2:0)|(B.stun>0&&!B.fist?0:0);
  // the lesson card
  TUT.flashT=Math.max(0,TUT.flashT-dt); tutEl.classList.toggle('pulse',TUT.flashT>0);
  const show=NET.on&&G.state==='play'; if(tutEl.hidden===show) tutEl.hidden=!show;
  const pz=B.paused&&botBusy(); if(pz!==B.pzShown){ B.pzShown=pz; tutEl.classList.toggle('paused',pz); if(pz) tutEl.innerHTML='<div class="h">Навчання на паузі</div><div class="t">У колі інший боєць — наставник відійшов убік. Бийся!</div>'; else TUT.render(); } }
{ const _ua=NET.updAvatar; NET.updAvatar=function(e,dt){ if(!e.bot) return _ua(e,dt); botTick(e,dt); e.dummy=false; try{ _ua(e,dt); } finally{ e.dummy=true; } }; }
FEAT.TUT=TUT;
window.addEventListener('keydown',ev=>{ if(ev.code!=='KeyN'||ev.repeat||!NET.on||G.state!=='play'||!NET.dummy||!NET.dummy.bot) return; if(TUT.i>=TUT.list.length) TUT.restart(); else TUT.next(); });

// ===================== 37. FIGHTING-GAME FOOTWORK for bare hands: a line between two fighters, steps off it =====================
// A/D walk along the line (toward / away, whichever side of the screen he is on), facing never turns away;
// a double tap is a dash; W/S step off the line (into the screen / toward it): straight blows pass by, hooks and kicks still catch.
const FW={ss:null,dash:null,tap:{},cd:0,evadeUntil:0};
function fwAxis(){ const o=FIST.opp; let ux=Math.sin(P.heading), uz=Math.cos(P.heading);
  if(o){ const dx=o.pos.x-P.pos.x, dz=o.pos.z-P.pos.z, d=Math.hypot(dx,dz); if(d>0.05){ ux=dx/d; uz=dz/d; } }
  let fx=FIST.look.x-FIST.cam.x, fz=FIST.look.z-FIST.cam.z; const fl=Math.hypot(fx,fz); if(fl>0.01){ fx/=fl; fz/=fl; } else { fx=Math.sin(CAM.yaw); fz=Math.cos(CAM.yaw); }
  const rx=-fz, rz=fx, s=(rx*ux+rz*uz)>=0?1:-1;          // +1: he stands to the right of me on screen
  let nx=-uz, nz=ux; if(nx*fx+nz*fz<0){ nx=-nx; nz=-nz; } // n points into the screen
  return {ux,uz,s,nx,nz}; }
{ const _rm=readMove; readMove=function(){ if(!FIST.on||P.mounted||G.state!=='play') return _rm();
    if(FW.ss||FW.dash) return {x:0,z:0,len:0};
    const ax=fwAxis(), a=((keys.KeyD?1:0)-(keys.KeyA?1:0))*ax.s; if(!a) return {x:0,z:0,len:0};
    const k=a>0?1:0.72; return {x:ax.ux*a*k,z:ax.uz*a*k,len:k}; }; }
function fwCost(c){ if(FIST.mode==='duel'){ if(P.fst<c*0.5) return false; P.fst=Math.max(0,P.fst-c); P.fstT=0.5; return true; } if(FIST.sta<c*0.5) return false; FIST.sta=Math.max(0,FIST.sta-c); FIST.staT=0.6; return true; }
function fwSide(dir){ if(FW.ss||FW.dash||FW.cd>0||FIST.stunT>0||P.dead||(FIST.act&&FIST.act.t<FIST.act.dur*0.7)) return;
  if(!fwCost(6)){ floatText(P.pos.x,P.pos.y+2.6,P.pos.z,'Нема сил','block'); return; }
  FW.ss={dir,t:0,dur:0.3}; FW.cd=0.55; FW.evadeUntil=G.clock+0.27; FIST.block=false; P.block=false;
  if(FIST.mode==='duel') P.iframes=Math.max(P.iframes,0.22);
  noise(0.08,500,900,1,0.05); dustAt(P.pos.x,P.pos.z,3,0.6); }
function fwDash(sign){ if(FW.ss||FW.dash||FW.cd>0||FIST.stunT>0||P.dead||(FIST.act&&FIST.act.t<FIST.act.dur*0.7)) return;
  if(!fwCost(sign>0?5:7)) return; FW.dash={sign,t:0,dur:sign>0?0.22:0.26,dist:sign>0?1.1:1.5}; FW.cd=0.45; noise(0.07,600,1100,1,0.05); dustAt(P.pos.x,P.pos.z,3,0.6); }
window.addEventListener('keydown',e=>{ if(!FIST.on||G.state!=='play'||P.mounted||e.repeat) return;
  if(e.code==='KeyW'||e.code==='KeyS'){ fwSide(e.code==='KeyW'?1:-1); return; }
  if(e.code==='KeyA'||e.code==='KeyD'){ const now=G.clock, last=FW.tap[e.code]||-9; FW.tap[e.code]=now;
    if(now-last<0.28){ FW.tap[e.code]=-9; fwDash((e.code==='KeyD'?1:-1)*fwAxis().s); } } },true);
// the step itself, run after the fist pose each frame
{ const _fp=FEAT.footPose; FEAT.footPose=function(p,dt){ _fp(p,dt); if(!FIST.on||P.mounted) return; if(FW.cd>0) FW.cd-=dt;
    const o=FIST.opp; if(o) P.lock=o;
    if(FW.ss){ const S=FW.ss; S.t+=dt; const k=Math.min(1,S.t/S.dur), ax=fwAxis(), v=Math.sin(k*Math.PI)*Math.PI/2*1.5/S.dur;
      P.pos.x+=ax.nx*S.dir*v*dt; P.pos.z+=ax.nz*S.dir*v*dt; p.by=(p.by||0)-0.1*Math.sin(k*Math.PI); p.bz=(p.bz||0)+S.dir*0.08*Math.sin(k*Math.PI); p.lL=-0.35; p.lR=-0.2;
      if(o) P.heading=Math.atan2(o.pos.x-P.pos.x,o.pos.z-P.pos.z); if(k>=1) FW.ss=null; }
    if(FW.dash){ const D=FW.dash; D.t+=dt; const k=Math.min(1,D.t/D.dur), ax=fwAxis(), v=Math.sin(k*Math.PI)*Math.PI/2*D.dist/D.dur;
      P.pos.x+=ax.ux*D.sign*v*dt; P.pos.z+=ax.uz*D.sign*v*dt; p.by=(p.by||0)-0.06*Math.sin(k*Math.PI); p.ux=(p.ux||0)+(D.sign>0?0.12:-0.1)*Math.sin(k*Math.PI); if(k>=1) FW.dash=null; } }; }
// a step off the line beats a straight blow
{ const _ft=fistTakeHit; fistTakeHit=function(att,h){ { const mv=att&&att.net&&att.net.fmv, d=att&&att.pos?Math.hypot(att.pos.x-P.pos.x,att.pos.z-P.pos.z):0; if(mv&&mv.M&&mv.M.reach&&d>mv.M.reach+0.35&&FIST.on&&!P.dead){ floatText(att.pos.x,att.pos.y+2.4,att.pos.z,'Мимо','block'); NET.rs.push({a:[++NET.rsId,att.net.peer,'dodge',0],t:G.clock}); NET.dirty=true; return; } } if(FIST.on&&FIST.mode==='net'&&G.clock<FW.evadeUntil&&!P.dead){ const fl=h[3]|0, kick=!!(fl&16384), push=!!(fl&32768), mv=att&&att.net&&att.net.fmv, kind=mv&&mv.M?mv.M.kind:'jab';
      if(!kick&&!push&&kind!=='hook'){ FIST.counterT=0.8; try{ TUT.ev('side'); }catch(err){} floatText(P.pos.x,P.pos.y+3,P.pos.z,'Обхід! Бий','info'); edgeFlash('rgba(255,255,255,.35)',0.25); netSpirit&&netSpirit(8);
        NET.rs.push({a:[++NET.rsId,att.net.peer,'dodge',0],t:G.clock}); NET.dirty=true; return; } }
    return _ft(att,h); }; }

// ===================== 38. READABLE BLOWS: trails behind fists and feet, weight on impact, knockdowns =====================
FEAT.trails=()=>[...trailOf.values()].map(T=>T.pts.length);
const trailMat=new T3.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T3.AdditiveBlending,depthWrite:false,side:T3.DoubleSide});
const trailOf=new Map(), _tv=new V(), _tt=new V(), _ts=new V();
function mkTrail(){ const N=16, g=new T3.BufferGeometry(); g.setAttribute('position',new T3.BufferAttribute(new Float32Array(N*6),3)); g.setAttribute('color',new T3.BufferAttribute(new Float32Array(N*6),3));
  const idx=[]; for(let i=0;i<N-1;i++){ const a=i*2; idx.push(a,a+1,a+2,a+1,a+3,a+2); } g.setIndex(idx); const m=new T3.Mesh(g,trailMat); m.frustumCulled=false; m.renderOrder=6; m.visible=false; scene.add(m); return {m,g,pts:[],N,col:[1,1,1],w:0.07}; }
function trailPush(holder,on,col,w){ if(!holder) return; let T=trailOf.get(holder); if(!T){ if(!on) return; T=mkTrail(); trailOf.set(holder,T); }
  if(on){ T.col=col; T.w=w; const p=new V(); holder.getWorldPosition(p); const L=T.pts[T.pts.length-1]; if(!L||L.p.distanceToSquared(p)>1e-4) T.pts.push({p,t:G.clock}); if(T.pts.length>T.N) T.pts.shift(); } }
function trailsTick(){ for(const T of trailOf.values()){ while(T.pts.length&&G.clock-T.pts[0].t>0.16) T.pts.shift();
    const n=T.pts.length; if(n<2||!FIST.on){ T.m.visible=false; if(!FIST.on) T.pts.length=0; continue; } T.m.visible=true;
    const pa=T.g.attributes.position.array, ca=T.g.attributes.color.array;
    for(let i=0;i<T.N;i++){ const j=Math.min(i,n-1), P0=T.pts[j].p, f=i<n?clamp(1-(G.clock-T.pts[j].t)/0.16,0,1)*(j/(n-1)):0;
      const a=T.pts[Math.max(0,j-1)].p, b=T.pts[Math.min(n-1,j+1)].p; _tt.subVectors(b,a); _tv.subVectors(camera.position,P0); _ts.crossVectors(_tt,_tv); const sl=_ts.length()||1; _ts.multiplyScalar(T.w*(0.35+0.65*f)/sl);
      pa[i*6]=P0.x+_ts.x; pa[i*6+1]=P0.y+_ts.y; pa[i*6+2]=P0.z+_ts.z; pa[i*6+3]=P0.x-_ts.x; pa[i*6+4]=P0.y-_ts.y; pa[i*6+5]=P0.z-_ts.z;
      const c=f*f*0.95; for(const o of [0,3]){ ca[i*6+o]=T.col[0]*c; ca[i*6+o+1]=T.col[1]*c; ca[i*6+o+2]=T.col[2]*c; } }
    T.g.attributes.position.needsUpdate=true; T.g.attributes.color.needsUpdate=true; } }
function fistTrail(h,act){ if(!h||!h.handL) return; const M=act&&act.M; let limb=null, col=[1,0.88,0.62], w=0.06;
  if(M&&M.kind!=='slip'){ const k=act.t/act.dur, hk=act.hk||M.hk||0.5; if(k>hk*0.4&&k<hk*1.15){ if(M.leg){ limb=h.footR; w=0.1; col=[1,0.78,0.45]; } else if(M.arm) limb=M.arm==='L'?h.handL:h.handR; else if(M.kind==='push'){ limb=h.handR; } if(act.power){ col=[1,0.5,0.18]; w*=1.35; } } }
  for(const x of [h.handL,h.handR,h.footR]) if(x&&x!==limb) trailPush(x,false); if(limb) trailPush(limb,true,col,w); }
// my fighter: trails each frame (and the whole trail system ticks here while the fists are up)
{ const _fp=FEAT.footPose; FEAT.footPose=function(p,dt){ _fp(p,dt); if(!FIST.on||P.mounted) return; const A=FIST.act; fistTrail(P.h,A?{M:A.M,t:A.t,dur:A.dur,hk:A.hk,power:A.power}:null); trailsTick(); }; }
// everyone else in the ring
{ const _fap=fistAvatarPose; fistAvatarPose=function(e,p,dt){ _fap(e,p,dt); const N=e.net; fistTrail(e.h,N&&N.fmv?{M:N.fmv.M,t:N.fmv.t,dur:N.fmv.dur,hk:N.fmv.hk,power:N.fmv.power}:null); }; }
// weight: every landed blow freezes the frame for a breath and shakes the camera a little
{ const _th=fistThud; fistThud=function(o,heavy){ _th(o,heavy); G.hitstop=Math.max(G.hitstop||0,heavy?0.07:0.035); G.shake=Math.max(G.shake||0,heavy?0.3:0.13);
    if(o&&o.pos){ const y=o.pos.y+1.5; sparkBurst(o.pos.x,y,o.pos.z,heavy?16:8,1,0.95,0.8,heavy?4:2.5); } }; }
// the mentor reels back from what lands, and goes down when beaten
{ const _bfh=botFistHit; botFistHit=function(o,dmg,A,M,zone){ const B=o.bs; if(B.downT>0){ floatText(o.pos.x,o.pos.y+2.2,o.pos.z,'Лежачого не б\'ють','block'); return; }
    const hp0=o.hp; _bfh(o,dmg,A,M,zone); const lost=hp0-o.hp; if(lost>0&&o.hp>0&&B.downT<=0){ const a=Math.atan2(o.pos.x-P.pos.x,o.pos.z-P.pos.z), d=0.15+Math.min(0.5,lost*0.03)*(A.power?1.5:1); B.x+=Math.sin(a)*d; B.z+=Math.cos(a)*d; } }; }
{ const _bwh=botWeaponHit; botWeaponHit=function(e,dmg,fx,fz,proj){ if(e.bs.downT>0) return; return _bwh(e,dmg,fx,fz,proj); }; }
{ const _bd=botDown; botDown=function(e){ _bd(e); const B=e.bs; B.downT=2.6; B.stun=2.6; B.st='idle'; B.atk=null; B.block=false; e.net.fmv=null; e.net.mv=null;
    const D=cd('Death'); clipOn(e.h,'Death',{ts:1.25,dur:1.75,freezeAt:D/1.25*0.96,fade:0.05}); G.slow=Math.max(G.slow||0,0.5);
    setTimeout(()=>{ if(e.bs.downT>0) clipOn(e.h,'PickUp',{ts:0.9,dur:cd('PickUp')/0.9,fade:0.15}); },1750); }; }
{ const _bt=botTick; botTick=function(e,dt){ const B=e.bs; if(B.downT>0){ B.downT-=dt; B.stun=Math.max(B.stun,0.2); B.block=false; B.st='idle'; B.atk=null; B.cd=Math.max(B.cd,1.2); } _bt(e,dt); }; }

