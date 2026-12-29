/* ---------- 12. Combat animation layer: real clips from the character rig, synced to the game timing ---------- */
const CLIPD={}; try{ for(const n in SK.charClips) CLIPD[n]=SK.charClips[n].duration; }catch(err){}
const HITF={Dagger_Attack:0.4,Dagger_Attack2:0.57,Punch:0.44,PickUp:0.46};
const cd=n=>CLIPD[n]||1;
function clipOn(h,name,o){ if(!h||!h.skel||!CLIPD[name]) return null; o=o||{}; h.clip=Object.assign({name,t:0,ts:1,dur:o.dur||cd(name),hold:false,pure:true,fade:0.08},o); h.restart=true; return h.clip; }
function clipOff(h){ if(h) h.clip=null; }
// hero
P.chain=0; P.lastStrikeEnd=-9;
FEAT.heroStrikeClip=function(heavy){ if(P.mounted||!P.h.skel) return; const w=curWeapKey(); let name;
  if(w==='fists') name='Punch'; else if(w==='spear') name='Dagger_Attack'; else if(w==='sagaris'||heavy) name='Dagger_Attack2';
  else { if(G.clock-P.lastStrikeEnd>0.55) P.chain=0; name=['Dagger_Attack','Dagger_Attack2','Dagger_Attack'][P.chain%3]; P.chainMul=P.chain%3===2?1.2:1; P.chain++; }
  if(w==='fists'){ if(G.clock-P.lastStrikeEnd>0.55) P.chain=0; P.chain++; }
  P.hitK=HITF[name]||0.4; clipOn(P.h,name,{ts:cd(name)/P.strikeDur,dur:P.strikeDur}); };
FEAT.heroRoll=function(){ if(P.h.skel) clipOn(P.h,'Roll',{ts:cd('Roll')/0.46,dur:0.46,fade:0.05}); };
FEAT.heroHurt=function(dmg){ if(P.mounted||P.dead||!P.h.skel) return; if(dmg<6) return; P.strikeT=-1; P.charging=false; P.hitStun=0.28; clipOn(P.h,P.h.stance?'RecieveHit_Attacking':'RecieveHit',{ts:1.5,dur:0.42}); };
FEAT.heroCrit=function(){ if(P.h.skel) clipOn(P.h,'Dagger_Attack2',{ts:1.25,dur:0.75}); };
FEAT.heroParry=function(){ if(P.h.skel) clipOn(P.h,'Dagger_Attack2',{ts:2.6,dur:0.32}); };
FEAT.heroAnim=function(){ P.h.stance=!P.mounted&&(D.on||!!P.lock||P.charging||P.block); };
// opponents in a duel
const FOE_CLIP={thrust:'Dagger_Attack',combo:['Dagger_Attack','Dagger_Attack2'],bash:'Punch',feint:'Dagger_Attack',sweep:'Dagger_Attack2',javelin:'Dagger_Attack2',knives:'Dagger_Attack2',sand:'PickUp',grab:'PickUp'};
const _gl=new V();
function glint(e,big){ const h=e.h; try{ h.handR.getWorldPosition(_gl); }catch(err){ _gl.set(e.pos.x,e.pos.y+1.6,e.pos.z); } if(!isFinite(_gl.x)||(_gl.x===0&&_gl.z===0)) _gl.set(e.pos.x,e.pos.y+1.6,e.pos.z);
  for(let i=0;i<(big?18:10);i++) sparks.emit(_gl.x,_gl.y+0.15,_gl.z,rand(-1.6,1.6),rand(-0.4,1.8),rand(-1.6,1.6),rand(0.12,0.28),1.6,1.6,1.7,0);
  if(AC&&!muted) tone('sine',2900,2500,0.16,big?0.05:0.035); }
function dustAt(x,z,n,sp){ const y=groundH(x,z); for(let i=0;i<n;i++) smoke.emit(x+rand(-0.4,0.4),y+0.15,z+rand(-0.4,0.4),rand(-1,1)*(sp||1),rand(0.3,1.1),rand(-1,1)*(sp||1),rand(0.4,0.8),0.8,0.68,0.5,0); }
// anticipation curve: quick backswing, a readable hold, then a fast strike landing on the impact frame
function anticip(f){ return f<0.35?0.55*Math.sin(f/0.35*Math.PI/2):f<0.85?0.55+0.17*((f-0.35)/0.5):0.72+0.28*Math.pow((f-0.85)/0.15,1.6); }
/* a body with real blows starts the cut a little earlier: the hand has two metres to go */
function anticipS(f){ return f<0.35?0.55*Math.sin(f/0.35*Math.PI/2):f<0.74?0.55+0.09*((f-0.35)/0.39):0.64+0.36*Math.pow((f-0.74)/0.26,1.25); }
FEAT.foeAnim=function(e,p){ const h=e.h; if(!h||!h.skel) return; h.stance=e.cstate!=='wait'&&e.cstate!=='yield'; const c=e.dcfg, st=e.cstate, a=e.atk;
  let key=st; if(st==='atk'&&a) key+=a.type+a.i+a.stage+(a.switched?'s':'');
  const enter=key!==e._ak; e._ak=key; h.walkDir=1; let bry=0;
  if(st==='atk'&&a&&a.stage==='wind'){
    const W=a.wind+(a.delay||0), hold=a.wind*0.72, te=a.delay?(e.t<hold?e.t:e.t<hold+a.delay?hold:e.t-a.delay):e.t, f=clamp(te/a.wind,0,1), k=Math.sin(f*Math.PI/2);
    const type=a.type, blockable=!(c.A[type]&&c.A[type].unb)&&type!=='javelin'&&type!=='knives'&&type!=='sand';
    let name=FOE_CLIP[type]; if(Array.isArray(name)) name=name[a.i%2]; if(c.weapon==='fists'&&type!=='grab') name='Punch'; if(a.switched) name='Punch';
    if(type==='charge'||type==='grab'){ if(enter) clipOff(h); }
    else { const hf=HITF[name]||0.45; if(enter) clipOn(h,name,{hold:true,ts:1,fade:0.1,keepBody:true}); if(h.clip) h.clip.at=cd(name)*hf*(h.real&&MODELS.fight?anticipS(f):anticip(f)); }
    // body language: what the opponent is about to do, readable without any interface
    if(type==='thrust'||(type==='feint'&&!a.switched)){ p.ux=-0.28*k; p.bz=-0.12*k; bry=-0.35*k; }
    else if(type==='combo'){ p.ux=-0.12*k; bry=(a.i%2?0.45:-0.45)*k; }
    else if(type==='bash'||a.switched){ p.by=-0.26*k; p.ux=0.42*k; bry=-0.6*k; if(enter){ dustAt(e.pos.x,e.pos.z,8,1.2); noise(0.1,180,90,1,0.12); } }
    else if(type==='sweep'){ p.by=-0.36*k; p.ux=0.2*k; bry=-1.5*k; if(Math.random()<0.5) dustAt(e.pos.x+Math.sin(G.clock*9)*1.2,e.pos.z+Math.cos(G.clock*9)*1.2,1,2); }
    else if(type==='charge'){ p.by=-0.22*k; p.ux=0.55*k; p.aRx=0.4; p.aLx=0.4; if(Math.random()<0.35){ const bx=e.pos.x-Math.sin(e.facing)*0.6, bz=e.pos.z-Math.cos(e.facing)*0.6; dustAt(bx,bz,2,1.4); } p.lR=Math.sin(G.clock*14)*0.5*k; }
    else if(type==='javelin'||type==='knives'){ p.ux=-0.36*k; bry=-0.7*k; }
    else if(type==='sand'){ if(f>0.5&&Math.random()<0.3){ const hx=e.pos.x+Math.sin(e.facing)*0.6, hz=e.pos.z+Math.cos(e.facing)*0.6; dustAt(hx,hz,2,0.5); } }
    else if(type==='grab'){ p.aLx=-1.25; p.aRx=-1.25; p.aLz=1.1*k; p.aRz=-1.1*k; p.by=-0.3*k; p.ux=0.35*k; }
    // the glint on the blade marks the moment to parry (only blows that can be blocked)
    if(blockable&&c.weapon!=='fists'&&f>=0.8&&!a['gl'+a.i]){ a['gl'+a.i]=true; glint(e,type==='thrust'||type==='feint'); }
    if(a.delay&&e.t>=hold&&e.t<hold+a.delay) p.by+=Math.sin(G.clock*24)*0.012;
  } else if(st==='atk'&&a&&a.stage==='run'){ clipOff(h); p.ux=0.45; }
  else if(st==='recover'||(st==='atk'&&a&&a.stage==='hit')){
    if(enter&&h.clip&&h.clip.hold){ const n=h.clip.name; h.clip.at=null; h.clip.hold=false; h.clip.freeze=false; h.clip.ts=1.15; /* go on from the hit, not from the seconds the wind-up has lasted */ h.clip.t=cd(n)*(HITF[n]||0.45)/1.15; h.clip.dur=cd(n)/1.15; }
    if(e.tired){ p.ux=0.6; p.by=-0.15; }
  } else if(st==='stun'){ if(enter) clipOn(h,'RecieveHit_Attacking',{hold:true,ts:0.7,fade:0.06}); p.bz=-0.1; }
  else if(st==='broken'||st==='yield'){ if(enter) clipOn(h,'PickUp',{hold:true,ts:1.6,freezeAt:cd('PickUp')*0.46/1.6,fade:0.15}); }
  else if(st==='evade'){ if(enter) clipOn(h,'Roll',{ts:cd('Roll')/0.36,dur:0.36,fade:0.05}); bry=Math.PI; }
  else if(enter&&h.clip&&h.clip.hold) clipOff(h);
  // strafing: legs follow the movement, chest stays on the hero
  if(st==='circle'&&(e._sp||0)>0.6&&!h.clip){ const mv=Math.atan2(e._mx,e._mz), rel=angDiff(e.facing,mv);
    if(Math.abs(rel)<1.9){ bry=clamp(rel,-1.15,1.15); } else { bry=clamp(angDiff(e.facing+Math.PI,mv),-1.0,1.0); h.walkDir=-1; } p.uy=-bry*0.75; }
  if(e.spinT>0){ e.spinT-=1/60; bry=(1-Math.max(0,e.spinT)/0.4)*TAU; e._bry=bry; }
  else { e._bry=lerp(e._bry||0,bry,0.25); if(st==='evade') e._bry=bry; }
  p.bry=e._bry;
  if(!h.clip&&h.stance&&st==='circle'){ p.aLx*=0.3; p.aRx*=0.3; } };
// the hero keeps his chest on the locked target while his legs follow the input
FEAT.heroStrafe=function(p){ const h=P.h; if(!h||!h.skel) return; h.walkDir=1; P.sideStep=0;
  if(!P.lock||P.mounted||P.strikeT>=0||P.dodgeT>0||h.clip){ P._bry=lerp(P._bry||0,0,0.3); p.bry=P._bry; return; }
  const inp=readMove(); if(inp.len>0.2&&P.speed>0.4){ const mv=Math.atan2(inp.x,inp.z), rel=angDiff(P.heading,mv), ar=Math.abs(rel);
    if(ar>=0.6&&ar<=2.5){ // side step: body square to the opponent, feet open and close
      P.sideStep=Math.sign(rel); P.ssPh=(P.ssPh||0)+P.speed*0.016*3.4; const s1=Math.sin(P.ssPh*Math.PI*2), lead=P.sideStep;
      p.walk=0; p.lzL=(lead>0?0.32:0.14)*Math.max(0,s1)+0.06; p.lzR=-((lead<0?0.32:0.14)*Math.max(0,-s1)+0.06); p.lL=-0.12; p.lR=-0.12; p.by=-0.05-Math.abs(s1)*0.03; p.bz=0; p.uy=0;
      P._bry=lerp(P._bry||0,0,0.3); p.bry=P._bry; return; }
    if(ar>2.5) h.walkDir=-1; }
  P._bry=lerp(P._bry||0,0,0.3); p.bry=P._bry; };
FEAT.foeHitReact=function(e){ const h=e.h; if(!h||!h.skel) return; if(['circle','recover'].includes(e.cstate)&&!(h.clip&&h.clip.hold)) clipOn(h,'RecieveHit',{ts:1.6,dur:0.36,fade:0.05}); };

/* ---------- 13. Duel camera: lower and tighter, dramatic low angles on key moments ---------- */
const _cm=new V();
FEAT.beat=function(t,kind){ D.beat={t,max:t,kind,side:Math.random()<0.5?-1:1}; };
FEAT.camDuel=function(){ if(!D.on||!D.foe||G.state!=='play') return null; const e=D.foe; _cm.set(lerp(P.pos.x,e.pos.x,0.4),lerp(P.pos.y,e.pos.y,0.4)+1.25,lerp(P.pos.z,e.pos.z,0.4));
  const B=D.beat; if(B&&B.t>0){ const k=Math.sin(Math.min(1,(B.max-B.t)/0.25)*Math.PI/2)*Math.min(1,B.t/0.3);
    return {dm:lerp(0.82,0.55,k),pitch:q=>lerp(Math.min(q,0.24),0.05,k),yawOff:B.side*0.65*k,look:new V(_cm.x,_cm.y+0.3*k,_cm.z),tgtY:-0.5*k}; }
  return {dm:0.8,pitch:q=>Math.min(q,0.26),yawOff:0,look:_cm,tgtY:-0.15}; };

/* ---------- 14. The crowd grows with the fight: more come at each phase and for each Challenge+ level ---------- */
D.crowd=[];
FJOBS.arrive=(e,p,dt)=>{ const fx=e.dest.x-e.pos.x, fz=e.dest.z-e.pos.z, fl=Math.hypot(fx,fz); if(fl<0.5){ e.job='cheer'; return null; } e.facing=turnTo(e.facing,Math.atan2(fx,fz),6*dt); e.phase+=dt*3.4*2.4; walkInto(p,e.phase,1.25); return {mvx:fx/fl,mvz:fz/fl,sp:4}; };
FJOBS.leave=(e,p,dt)=>{ const fx=e.home0.x-e.pos.x, fz=e.home0.z-e.pos.z, fl=Math.hypot(fx,fz); if(fl<2||(e.leaveT=(e.leaveT||0)+dt)>40){ removeEnt(e); return null; } e.facing=turnTo(e.facing,Math.atan2(fx,fz),5*dt); e.phase+=dt*2.6*2.4; walkInto(p,e.phase,1); return {mvx:fx/fl,mvz:fz/fl,sp:2.6}; };
function crowdLooks(c){ return c.key==='persian'?[PERS_LOOK,{tunic:'#5a3a7a',pants:'#d8c79a',skin:'#c99070',hat:'tiara',hatC:'#ece3cf',belt:'#c9a227',beard:'#1d1712'}]:c.key==='amazon'?[{tunic:'#7a3a4a',pants:'#3a3028',skin:'#e0ad86',hat:'wrap',hatC:'#8a5a32',belt:'#c9a227'},SCY[0],SCY[1],SCY[2]]:[SCY[0],SCY[1],SCY[2],{tunic:'#8a4a5a',pants:'#5a3a30',skin:'#e0ad86',hat:'wrap',hatC:'#c8b088',belt:'#6a4426'}]; }
function crowdCome(n,why){ const c=D.cfg; if(!c||c.train) return; const A=c.arena, src=c.key==='persian'?PCAMP:CAMP, looks=crowdLooks(c); let made=0;
  for(let i=0;i<n&&D.crowd.length<22;i++){ const ring=D.crowd.length<12?A.R+3.8:A.R+5.2, a=rand(0,TAU), dest={x:A.x+Math.sin(a)*ring,z:A.z+Math.cos(a)*ring};
    const kid=c.key!=='persian'&&Math.random()<0.2, sx=src.x+rand(-8,8), sz=src.z+rand(-8,8);
    const e=mkEnt(kid?'kid':'npc',sx,sz,0,kid?{look:looks[i%looks.length],job:'arrive',scale:0.6}:{look:looks[i%looks.length],job:'arrive'}); e.dest=dest; e.arena=A; e.home0={x:sx,z:sz}; e.crowd=true;
    // start them closer so they arrive within seconds
    const k=Math.min(1,14/Math.max(1,Math.hypot(dest.x-sx,dest.z-sz))); e.pos.set(lerp(dest.x,sx,k),0,lerp(dest.z,sz,k)); D.crowd.push(e); D.spect.push(e); made++; }
  if(made&&why) toast(why); }
function crowdGo(){ for(const e of D.crowd){ if(!e.dead) e.job='leave'; } D.spect=D.spect.filter(s=>!s.crowd); D.crowd=[]; }
FEAT.crowdStart=function(){ const ng=D.ng||0; crowdCome(2+2*ng,ng?'Про Виклик+ '+ng+' прослухали в таборі: збираються глядачі':null); };
FEAT.crowdPhase=function(n){ const ng=D.ng||0; crowdCome(n===2?3+ng:4+ng*2,n===2?'Збігаються люди: бій стає видовищем':'Довкола кола вже натовп'); };
let chantT=0;
FEAT.crowdUpdate=function(dt){ if(!D.on||D.cfg.train) return; if(D.phase===3&&D.spect.length>6){ chantT-=dt; if(chantT<=0){ chantT=0.62; noise(0.05,1600,900,0.8,0.05+0.004*D.spect.length);  } } };

/* ---------- 15. Hidden duel: the old warrior by the kitchen fire (talk to him three times, or swing a heavy blow next to him) ---------- */
const A_VET={
  thrust:{col:'#ff3a22',sign:'Блок',wind:0.82,dmg:16,range:4.4,arc:0.8,rec:1.0,pose:'thrust'},
  combo: {col:'#ff8a22',sign:'Блок ×',wind:0.56,next:0.38,dmg:9,range:4.0,arc:1.0,rec:1.0,pose:'slash'},
  bash:  {col:'#b02aff',sign:'Ухил',wind:0.6,dmg:13,range:3.2,arc:0.9,rec:0.9,unb:true,push:1.4,pose:'kick'},
  feint: {col:'#ff3a22',sign:'Блок',wind:0.45,dmg:13,range:3.4,arc:0.9,rec:0.8,unb:true,pose:'thrust'},
  sweep: {col:'#2ad8ff',sign:'Стрибай',wind:0.8,dmg:14,range:3.9,arc:9,rec:1.2,unb:true,jump:true,pose:'sweep'},
  charge:{col:'#ffd030',sign:'Убік',wind:0.5,dmg:14,range:1.9,arc:9,rec:1.3,push:2,pose:'charge'}};
DUELS.veteran={key:'veteran',lethal:false,arena:{x:CAMP.x-90,z:CAMP.z+14,R:8.4},who:'Савмак',title:'Савмак, старий воїн гірських походів на таврів',weapon:'akinak',hp:260,dmg:1,A:A_VET,shield:false,
  counter:[0,0.3,0.38,0.45],fatigue:3,label:'СТАРИЙ ВОЇН',bannerT:'Урок старого воїна',bannerS:'Він відбиває необачні удари й контратакує. Але після кожних трьох атак задихається: тоді бий',
  phases:['','Фаза I · старий лис: не бий наосліп','Фаза II · гірська наука: замахи й обманки','Фаза III · останній урок'],spd:[0,0.95,1.05,1.2],
  table:[null,[['thrust',0.35],['combo',0.3],['feint',0.2],['bash',0.15]],[['thrust',0.2],['combo',0.25],['feint',0.2],['sweep',0.2],['bash',0.15]],[['combo',0.3],['sweep',0.2],['feint',0.2],['bash',0.15],['thrust',0.15]]],
  far:ph=>'charge', sand:false, finisher:'Удар учня', want:[0,3.4,3.2,3.0],
  hint:'ЛКМ удар · затисни: важкий · ПКМ блок, вчасно: парирування · C ухил · Пробіл стрибок · бий, коли він задихається',
  intro:[['Савмак',LINE('duel-anim-camera.savmak.01'),4.2],['Аргіс',LINE('duel-anim-camera.arhis.01'),2.4]],
  p2:['Кіммерійська наука','Старий згадав молодість: замахи навколо й обманні випади',['Савмак',LINE('duel-anim-camera.savmak.02'),2.8]],
  p3:['Останній урок','Він більше не береже сили',['Савмак',LINE('duel-anim-camera.savmak.03'),2.8]]};
LOSE_LINES.veteran=['Бачиш? Ти б\'єш, коли хочеш, а треба, коли можна. Чекай, поки я засапаюсь.','Старий лис ще кусається. Не лізь під мій меч наосліп.'];
const VET={npc:null,talks:0,inTalk:false,offered:false};
VET.npc=campNPC.find(e=>e&&e.who==='Старий воїн')||null;
function vetOffer(how){ if(VET.offered||!VET.npc) return; VET.offered=true; G.vetFound=true;
  lines([['Старий воїн',how==='blow'?LINE('duel-anim-camera.staryi-voin.01'):LINE('duel-anim-camera.staryi-voin.02'),4.4],
    ['Старий воїн',LINE('duel-anim-camera.staryi-voin.03'),3.6]]);
  addOpt('vet','Прийми виклик старого Савмака'); }
function vetGo(){ const c=DUELS.veteran; if(D.on) return;
  if(!c.foe){ const e=spawnFoe(c,{tunic:'#7a6a5a',pants:'#4a3d30',skin:'#c99070',hat:'hood',hatC:'#a89a80',belt:'#6a4426',beard:'#c8c0b0'},{}); e.hostile=false; e.h.handR.add(weaponSword('#b8bcc0','#8a6a42')); c.spect=[]; c.bonfire={x:c.arena.x+12,z:c.arena.z}; addFire(c.bonfire.x,c.bonfire.z,0.35,{pit:true});
    if(VET.npc){ const i=campNPC.indexOf(VET.npc); if(i>=0) campNPC.splice(i,1); removeEnt(VET.npc); VET.npc=null; } }
  fadeEl.style.opacity=1; setTimeout(()=>{ const A=c.arena; P.pos.set(A.x+A.R+1.5,0,A.z); if(P.mounted) dismountHorse(); fadeEl.style.opacity=0; startDuel(c); },700); }
FEAT.vetUpdate=function(){ const n=VET.npc; if(!n||VET.offered) return;
  const t=G.talk&&G.talk.e===n; if(t&&!VET.inTalk){ VET.inTalk=true; VET.talks++; } if(!t&&VET.inTalk){ VET.inTalk=false; if(VET.talks>=3) setTimeout(()=>vetOffer('talk'),600); } };
FEAT.vetBlow=function(){ const n=VET.npc; if(!n||VET.offered||D.on) return; if(Math.hypot(n.pos.x-P.pos.x,n.pos.z-P.pos.z)<3.6) vetOffer('blow'); };
FEAT.vetInter=function(list){ if(VET.offered&&VET.npc&&!D.on&&!P.mounted&&dP(VET.npc.pos)<4.5) list.push({x:VET.npc.pos.x,z:VET.npc.pos.z,r:4.5,label:'Викликати старого воїна на бій',go:vetGo}); };

/* ---------- 10. Mounted archery: Scythian shot, focus slow-motion, series ---------- */
const FOC={meter:1,on:false};
const focusEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;left:50%;top:calc(50% + 34px);transform:translateX(-50%);width:64px;height:4px;border-radius:2px;background:rgba(0,0,0,.35);pointer-events:none;z-index:6;overflow:hidden'; d.innerHTML='<i style="display:block;height:100%;width:100%;background:#9fd0ff"></i>'; d.hidden=true; document.body.appendChild(d); return d; })();
const focusVeil=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,rgba(20,40,70,.55) 100%);transition:opacity .25s'; document.body.appendChild(d); return d; })();
FEAT.timeScale=function(real){ const want=G.state==='play'&&P.mounted&&P.drawing&&P.speed>9&&P.drawT>0.15&&!P.dead;
  if(want&&FOC.meter>0){ FOC.on=true; FOC.meter=Math.max(0,FOC.meter-real/2.6); } else { FOC.on=false; if(!P.drawing) FOC.meter=Math.min(1,FOC.meter+real*0.22); }
  focusEl.hidden=!(P.mounted&&(P.drawing||FOC.meter<1))||G.state!=='play'; focusEl.firstChild.style.width=(FOC.meter*100)+'%'; focusVeil.style.opacity=FOC.on?1:0;
  if(FOC.on&&!FOC.was&&!G.focusHint){ G.focusHint=true; toast('Зосередження: на скаку час сповільнюється, поки натягуєш лук'); } FOC.was=FOC.on;
  return FOC.on?0.45:1; };

