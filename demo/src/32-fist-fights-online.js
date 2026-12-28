// ---------- wiring ----------
rimChar(P.h); for(const e of ents) if(e.h) rimChar(e.h);
{ const _mk34b=mkEnt; mkEnt=function(kind,x,z,facing,o){ const e=_mk34b(kind,x,z,facing,o); if(e&&e.h) rimChar(e.h); return e; }; }
DIET.boot=0;
{ const _p34=FEAT.post; FEAT.post=function(real){ _p34(real);
    // background work shares a budget of a few milliseconds per frame: baking people, merging props, scanning the scene
    const end=performance.now()+(DIET.jobMs||4);
    if(BAKE_Q.length){ bakeTick(end); for(const e of ents) if(e.h&&e.h._baked&&!e.h._rimB){ e.h._rimB=true; rimChar(e.h); } }
    DIET.boot+=real; const tag=G.state+'|'+G.phase; if(tag!==DIET.tag){ DIET.tag=tag; DIET.mergeAt=DIET.boot+(DIET.merged?3:2.5); }
    if(DIET.mergeAt&&DIET.boot>=DIET.mergeAt){ DIET.mergeAt=0; DIET.merged=true; DIET.mergeJob=dietMergeJob(); }
    if(DIET.mergeJob) dietRun('mergeJob',end);
    else { DIET.scanT-=real; if(DIET.scanT<=0&&!DIET.scanJob){ DIET.scanT=4; DIET.scanJob=dietScanJob(); } if(DIET.scanJob) dietRun('scanJob',end); }
    dietCull(); DIET.shT=(DIET.shT||0)-real; if(DIET.shT<=0){ DIET.shT=0.5; dietShadows(); }
    rimTick(); gradeTick(); edgeTick(real); }; }
dietApply();
FEAT.DIET=DIET; DIET.refs=dietRefs;

/* ======================================================================
   35. BARE HANDS: a fight in the manner of modern mixed martial arts, for the online ring
   (its own room, fist fighters only) and for the strongman's ring in camp.
   Low side camera, footwork always facing the opponent, no jumping, no rolling.
   LMB jab · RMB cross · Q+ hook · E+ uppercut · C+ to the body · Shift+ power
   R low kick · F high kick · C+F body kick · Space guard (C+Space body guard) · X slip · G shove
   Head, body and legs take damage apart: a beaten body tires, beaten legs slow, a rocked head goes down.
   ====================================================================== */
const FMOVES={
  fj:{n:'Джеб',arm:'L',kind:'jab',dur:0.36,hk:0.4,dmg:5,st:4,reach:1.5},
  fc:{n:'Крос',arm:'R',kind:'cross',dur:0.46,hk:0.44,dmg:9,st:6,reach:1.55},
  fhl:{n:'Хук',arm:'L',kind:'hook',dur:0.52,hk:0.48,dmg:10,st:8,reach:1.3},
  fhr:{n:'Хук',arm:'R',kind:'hook',dur:0.54,hk:0.48,dmg:11,st:8,reach:1.3},
  ful:{n:'Аперкот',arm:'L',kind:'upper',dur:0.54,hk:0.5,dmg:11,st:8,reach:1.2},
  fur:{n:'Аперкот',arm:'R',kind:'upper',dur:0.56,hk:0.5,dmg:12,st:8,reach:1.2},
  fkl:{n:'Лоу-кік',leg:'R',kind:'low',dur:0.44,hk:0.55,dmg:6,st:10,reach:2.0,zone:2},
  fkm:{n:'Мідл-кік',leg:'R',kind:'mid',dur:0.52,hk:0.58,dmg:9,st:12,reach:2.0,zone:1},
  fkh:{n:'Хай-кік',leg:'R',kind:'high',dur:0.6,hk:0.62,dmg:14,st:16,reach:2.0,zone:0},
  fpush:{n:'Поштовх',kind:'push',dur:0.45,hk:0.45,dmg:1,st:8,reach:1.5,zone:1},
  fslip:{kind:'slip',dur:0.35}, fslipl:{kind:'slip',side:-1,dur:0.35}, fslipr:{kind:'slip',side:1,dur:0.35}};
/* a punch has three parts the eye can follow: the fist is drawn back, shot out, and held for a moment where it lands */
const fistE=(k,hk)=>{ const a=hk*0.36; return k<a?0:k<hk?Math.pow(Math.sin((k-a)/(hk-a)*Math.PI/2),1.3):k<hk+0.14?1:Math.pow(1-smooth(hk+0.14,1,k),1.1); }, fistW=(k,hk)=>k<hk*0.72?Math.sin(k/(hk*0.72)*Math.PI):0;
const FIST={k:{},buf:null,on:false,mode:null,head:100,body:100,legs:100,sta:100,pH:0,pB:0,pL:0,act:null,block:false,low:false,blockT:0,slipT:0,slipCd:0,counterT:0,stunT:0,opp:null,koT:0,side:1,camInit:false,cam:new V(),look:new V(),hudT:0};
const fz=(n,z,p)=>n+(z===1?'b':'')+(p?'p':'');
function fParse(id){ const m=/^(f[a-z]+?)(b?)(p?)$/.exec(String(id||'')); if(!m||!FMOVES[m[1]]) return null; return {base:m[1],M:FMOVES[m[1]],body:!!m[2],power:!!m[3]}; }
function fistActive(){ return (NET.on&&NET.lo==='fist')||(D.on&&D.cfg&&D.cfg.key==='fist'); }
function fistReset(){ Object.assign(FIST,{head:100,body:100,legs:100,sta:100,pH:0,pB:0,pL:0,act:null,stunT:0,counterT:0,slipT:0}); if(FIST.mode==='net'){ P.hp=100; P.fst=100; } }
function fistStart(mode){ try{ stHud.setAttribute('data-fisthide',''); }catch(err){} FIST.prevW=P.weapon==='fists'?FIST.prevW:P.weapon; FIST.on=true; FIST.mode=mode; fistReset(); document.body.classList.toggle('fist-duel',mode==='duel'); FIST.camInit=false; document.body.classList.add('fist-on'); P.weapon='fists'; P.archer=false; P.drawing=false; P.block=false; showWeapon();
  const kh=$('#keyhint'); if(kh){ FIST.khOld=kh.innerHTML; kh.innerHTML='<span><kbd>A</kbd><kbd>D</kbd>вперед / назад, двічі — ривок</span><span><kbd>W</kbd><kbd>S</kbd>обхід</span><span><kbd>ЛКМ</kbd>джеб</span><span><kbd>ПКМ</kbd>крос</span><span><kbd>Q</kbd>+ хук</span><span><kbd>E</kbd>+ аперкот</span><span><kbd>C</kbd>+ корпус</span><span><kbd>Shift</kbd>+ силовий</span><span><kbd>Пробіл</kbd>блок</span><span><kbd>X</kbd>нирок</span><span><kbd>Esc</kbd>меню</span>'; }
  fistHud.hidden=false; }
function fistStop(){ if(!FIST.on) return; FIST.on=false; FIST.mode=null; FIST.act=null; document.body.classList.remove('fist-on'); document.body.classList.remove('fist-duel'); if(FIST.prevW&&FIST.prevW!=='fists'){ P.weapon=FIST.prevW; showWeapon(); } fistHud.hidden=true; P.block=false; const kh=$('#keyhint'); if(kh&&FIST.khOld!==undefined) kh.innerHTML=FIST.khOld; CAM.soft=1.4; camera.fov=55; camera.updateProjectionMatrix(); }
// the opponent: in the ring the nearest bare-handed player, else the bag; in camp the strongman
function fistOpp(){ if(FIST.mode==='duel') return D.foe&&!D.foe.dead?D.foe:null; let best=null,bd=14;
  for(const e of NET.av.values()){ if(e.dead||!e.hostile||!(e.net&&e.net.fm)) continue; const d=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(d<bd){ bd=d; best=e; } }
  return best||(NET.dummy&&!NET.dummy.dead?NET.dummy:null); }
// ---------- the body: guard, punches, kicks, slips, for the hero and for the others ----------
function fistPoseSK(p,o){ const blk=o.block, low=o.low, rk=o.rocked;
  // guard: upper arms forward, elbows folded, fists by the chin; bladed, knees soft, a little bounce
  const bob=Math.sin(G.clock*5.5)*0.04;
  p.aLx=-0.8; p.aLz=-0.12; p.eL=-2.05; p.aRx=-0.62; p.aRz=0.16; p.eR=-2.25; p.ux=0.12+bob; p.uy=(p.uy||0)-0.3; p.by=0; p.hx=0.12;
  p.lL=-0.1; p.lR=0.08; p.kL=0.1+bob*0.5; p.kR=0.12+bob*0.5;
  if(blk){ if(low){ p.aLx=-0.3; p.aRx=-0.3; p.aLz=-0.32; p.aRz=0.32; p.eL=-1.8; p.eR=-1.8; p.ux=0.45; p.kL+=0.25; p.kR+=0.25; }
    else { p.aLx=-1.35; p.aRx=-1.35; p.aLz=-0.42; p.aRz=0.42; p.eL=-2.6; p.eR=-2.6; p.ux=0.3; p.hx=0.35; p.uy=0.05; p.kL+=0.15; p.kR+=0.15; } }
  if(rk){ const w=Math.sin(G.clock*4.2); p.aLx+=0.5; p.aRx+=0.5; p.eL+=0.7; p.eR+=0.7; p.uy+=w*0.25; p.bz=(p.bz||0)+w*0.06; p.hx=-0.2; p.ux-=0.1; }
  const A=o.act; if(!A) return; const M=A.M, k=clamp(A.t/A.dur,0,1), hk=A.hk||M.hk||0.5;
  const e=M.arm||M.kind==='push'?fistE(k,hk):k<hk?Math.pow(Math.sin(k/hk*Math.PI/2),1.6):Math.pow(1-(k-hk)/(1-hk),1.2), wind=fistW(k,hk), body=A.body, pw=A.power?1.3:1;
  if(M.kind==='slip'){ const s=Math.sin(k*Math.PI); if(M.side){ p.uy-=M.side*0.8*s; p.bry=(p.bry||0)-M.side*0.25*s; p.bz=(p.bz||0)-0.06*s; } else { p.ux=0.15+0.7*s; p.hx=0.45*s; } p.kL+=0.55*s; p.kR+=0.55*s; return; }
  if(M.kind==='push'){ p.aLx=lerp(p.aLx,-1.55,e); p.aRx=lerp(p.aRx,-1.55,e); p.eL=lerp(p.eL,-0.05,e); p.eR=lerp(p.eR,-0.05,e); p.aLz=-0.2; p.aRz=0.2; p.bz=(p.bz||0)+0.3*e; p.ux=0.35*e-0.2*wind; p.lR=lerp(p.lR,0.5,e); return; }
  if(M.arm){ const L=M.arm==='L', sx=L?1:-1, xk=L?'aLx':'aRx', zk=L?'aLz':'aRz', ek=L?'eL':'eR', lowAim=body?0.5:0, other=L?'eR':'eL';
    // wind: the shoulder draws back; strike: shoulder, hip and arm fire together
    if(M.kind==='jab'||M.kind==='cross'){ const cr=M.kind==='cross';
      p[xk]=lerp(p[xk],-1.6+lowAim,e); p[zk]=lerp(p[zk],-sx*0.1,e); p[ek]=lerp(p[ek],0,e);
      p.uy+=sx*((cr?0.3:0.35)*wind+(cr?-1.25:-0.5)*e)*pw; p.bry=(p.bry||0)+sx*(cr?-0.35:-0.18)*e*pw; p.bz=(p.bz||0)+((cr?0.26:0.2)*e-0.05*wind)*pw; p.ux+=0.2*e-0.06*wind; p.hx-=0.08*e; p[other]-=0.25*e;
      if(cr){ p.lR=lerp(p.lR,0.55,e); p.kR=lerp(p.kR,0.05,e); p.kL+=0.2*e; } else { p.lL=lerp(p.lL,-0.5,e); } }
    else if(M.kind==='hook'){ const m=Math.max(e,wind);
      p[xk]=lerp(p[xk],-1.45+lowAim,m); p[zk]=sx*(1.1*wind+(-0.35)*e)+p[zk]*(1-m); p[ek]=lerp(p[ek],-1.5,m);
      p.uy+=sx*(0.6*wind-1.15*e)*pw; p.bry=(p.bry||0)+sx*(0.15*wind-0.35*e)*pw; p.kL+=0.25*m; p.kR+=0.25*m; p.ux+=0.12*e; }
    else if(M.kind==='upper'){ p[xk]=lerp(p[xk],-0.2,wind)+(-1.35+0.2)*e; p[zk]=lerp(p[zk],-sx*0.15,e); p[ek]=lerp(p[ek],-1.85,Math.max(e,wind));
      p.ux+=0.4*wind-0.12*e; p.bz=(p.bz||0)+0.16*e; p.uy+=sx*(0.3*wind-0.45*e); p.kL+=0.6*wind-0.2*e; p.kR+=0.6*wind-0.2*e; p.bry=(p.bry||0)-sx*0.15*e; }
    if(body){ const m=Math.max(e,wind); p.ux+=0.45*m; p.kL+=0.4*m; p.kR+=0.4*m; } }
  else if(M.leg){ p.walk=0; const up=M.kind==='low'?1.25:M.kind==='mid'?1.6:1.95, out=M.kind==='low'?0.1:M.kind==='mid'?0.45:0.8;
    // chamber (knee up, shin folded) → snap the shin out → recoil
    const c1=hk*0.45; let lr, kr;
    if(k<c1){ const t=Math.sin(k/c1*Math.PI/2); lr=-up*0.75*t; kr=2.0*t; }
    else if(k<hk){ const t=(k-c1)/(hk-c1); lr=-up*(0.75+0.25*t); kr=2.0*(1-t); }
    else { const t=Math.pow((k-hk)/(1-hk),0.8); lr=-up*(1-t); kr=1.4*Math.sin(t*Math.PI)*(1-t*0.5); }
    const ext=k<c1?0:k<hk?(k-c1)/(hk-c1):1-(k-hk)/(1-hk);
    p.lR=lr; p.kR=kr-(lr<-0.5?1.2:0); p.lzR=0; p.lL=0.05; p.kL=0.3;
    p.ux=0.1-(0.35+0.3*out)*ext; p.bry=(p.bry||0)-(0.1+0.2*out)*ext; p.uy+=0.25*ext; p.bz=(p.bz||0)-0.05*ext; } }
function fistPose(p,o){ if(SKEL) return fistPoseSK(p,o); const blk=o.block, low=o.low, rk=o.rocked;
  // guard: fists by the chin, chin down, knees soft, lead foot forward
  p.aLx=-1.3; p.aLz=0.42; p.aRx=-1.42; p.aRz=-0.5; p.ux=0.12; p.by=-0.09; p.lL=-0.22; p.lR=0.2; p.kL=0.25; p.kR=0.35; p.hx=0.15;
  if(blk){ if(low){ p.aLx=-0.75; p.aRx=-0.8; p.aLz=0.65; p.aRz=-0.7; p.ux=0.32; p.by=-0.16; } else { p.aLx=-1.75; p.aRx=-1.8; p.aLz=0.68; p.aRz=-0.72; p.ux=0.22; p.hx=0.3; } }
  if(rk){ const w=Math.sin(G.clock*4.2); p.aLx+=0.55; p.aRx+=0.55; p.uy=(p.uy||0)+w*0.18; p.bz=(p.bz||0)+w*0.05; p.hx=-0.1; }
  const A=o.act; if(!A) return; const M=A.M, k=clamp(A.t/A.dur,0,1), hk=A.hk||M.hk||0.5;
  const e=k<hk?Math.sin(k/hk*Math.PI/2):Math.pow(1-(k-hk)/(1-hk),1.3), wind=k<hk*0.5?Math.sin(k/(hk*0.5)*Math.PI):0, body=A.body, pw=A.power?1.25:1;
  if(M.kind==='slip'){ const s=Math.sin(k*Math.PI); if(M.side){ p.uy=(p.uy||0)-M.side*0.5*s; p.bz=(p.bz||0); p.by-=0.18*s; } else { p.ux=0.12-0.45*s; p.bz=(p.bz||0)-0.15*s; } p.by-=0.12*s; return; }
  if(M.kind==='push'){ p.aLx=-1.3-0.3*e; p.aRx=-1.3-0.3*e; p.aLz=0.1; p.aRz=-0.1; p.bz=(p.bz||0)+0.25*e; p.ux=0.25*e; return; }
  if(M.arm){ const L=M.arm==='L', sx=L?1:-1, xk=L?'aLx':'aRx', zk=L?'aLz':'aRz';
    if(M.kind==='jab'||M.kind==='cross'){ p[xk]=lerp(p[xk],-1.62,e); p[zk]=lerp(p[zk],sx*0.05,e); p.uy=(p.uy||0)+sx*(M.kind==='cross'?0.55:0.22)*e*pw; p.bz=(p.bz||0)+(M.kind==='cross'?0.16:0.1)*e;
      if(M.kind==='cross'){ p.lR=lerp(p.lR,0.35,e); p.kR=lerp(p.kR,0.1,e); } }
    else if(M.kind==='hook'){ p[xk]=lerp(p[xk],-1.5,e); p[zk]=lerp(p[zk],sx*(1.3-1.1*e),Math.max(e,wind)); p.uy=(p.uy||0)+sx*(-0.35*wind+0.75*e)*pw; p.by-=0.05*e; }
    else if(M.kind==='upper'){ p[xk]=lerp(p[xk],-0.55,wind)+(-2.0+0.55)*e; p[zk]=lerp(p[zk],sx*0.2,e); p.by+=-0.2*wind+0.06*e; p.ux=lerp(p.ux,-0.2,e); p.uy=(p.uy||0)+sx*0.3*e; }
    if(body){ p.by-=0.22*Math.max(e,wind); p.ux+=0.3*Math.max(e,wind); } }
  else if(M.leg){ p.walk=0; const up=M.kind==='low'?0.85:M.kind==='mid'?1.35:1.85, out=M.kind==='low'?0.15:M.kind==='mid'?0.45:0.7;
    p.lR=lerp(p.lR,-up,e); p.kR=lerp(p.kR,1.4,wind)*(1-e)+0.15*e; p.lzR=-out*e; p.bry=(p.bry||0)-(0.35+0.4*out)*e; p.ux+=(-0.15-0.25*out)*e; p.aLz+=0.4*e; p.aRz-=0.6*e; p.aRx+=0.6*e; p.kL=0.35; } }
function fistAvatarPose(e,p,dt){ const N=e.net, f=N.f|0; if(N.fmv){ N.fmv.t+=dt; if(N.fmv.t>=N.fmv.dur) N.fmv=null; }
  fistPose(p,{block:!!(f&1),low:!!(f&256),rocked:!!(f&512),act:N.fmv?{M:N.fmv.M,t:N.fmv.t,dur:N.fmv.dur,hk:N.fmv.hk,body:N.fmv.body,power:N.fmv.power}:null}); e.h.stance=!SKEL; }
// ---------- starting a move ----------
function fistDo(base){ if(!FIST.on||G.state!=='play'||P.dead) return; const M=FMOVES[base]; if(!M) return;
  const ca=FIST.act, flow=ca&&ca.hit&&ca.M.arm&&M.arm&&ca.M.arm!==M.arm&&ca.t>=ca.dur*ca.hk;   // 1-2, 2-3...: the other hand goes as soon as the first one lands
  if(ca&&!flow&&ca.t<ca.dur*0.8) { FIST.buf={base,t:G.clock}; return; } if(FIST.stunT>0) return;
  FIST.combo=(flow||(G.clock-(FIST.lastPunchT||-9))<0.35)&&M.arm?(FIST.combo||1)+1:1; if(M.arm) FIST.lastPunchT=G.clock;
  const k=FIST.k, kind=M.kind; let id=base;
  if(M.arm){ if(k.KeyQ) id=M.arm==='L'?'fhl':'fhr'; else if(k.KeyE) id=M.arm==='L'?'ful':'fur'; }
  if(base==='fkh'&&k.KeyC) id='fkm';
  const MM=FMOVES[id], power=!!(keys.ShiftLeft||keys.ShiftRight)&&kind!=='slip'&&kind!=='push', body=!!(k.KeyC&&MM.arm);
  const tired=FIST.sta<20, cost=(MM.st||0)*(power?1.6:1);
  if(MM.st&&FIST.sta<cost*0.5){ floatText(P.pos.x,P.pos.y+2.6,P.pos.z,'Нема сил','block'); return; }
  FIST.sta=Math.max(0,FIST.sta-cost); FIST.staT=0.7;
  const slow=(power?1.3:1)*(tired?1.2:1)*((FIST.head<30)?1.15:1)*(MM.leg&&FIST.legs<40?1.2:1);
  const wasBlock=FIST.block; FIST.block=false; P.block=false; FIST.reblock=wasBlock;
  const cmb=MM.arm?Math.min(FIST.combo||1,5):1;
  FIST.act={id:fz(id,body?1:0,power),M:MM,t:0,dur:MM.dur*slow*(cmb>1?0.85:1),hk:MM.hk,hit:false,power,body,counter:FIST.counterT>0,combo:cmb}; if(FIST.counterT>0) FIST.counterT=0;
  if(cmb>=2){ FIST.sta=Math.min(100,FIST.sta+cost*0.3); try{ TUT.ev('combo'); }catch(err){} if(cmb>=3) floatText(P.pos.x,P.pos.y+2.9,P.pos.z,'Серія ×'+cmb,'info'); }
  if(MM.kind==='slip'){ FIST.slipT=MM.dur*0.85; P.iframes=Math.max(P.iframes,MM.dur*0.8); if(FIST.mode==='duel'&&D.foe&&D.foe.cstate==='atk'){ FIST.counterT=1.0; } }
  NET.strike=[++NET.strikeSeq,0,r2(FIST.act.dur),power?1:0,FIST.act.id]; NET.dirty=true;
  if(MM.leg||power) noise(0.12,700,1500,1.2,0.07); else noise(0.06,1400,2600,1.4,0.05); }
// ---------- a blow lands (or misses) ----------
function fistHit(){ const A=FIST.act, M=A.M; const o=FIST.opp; if(M.kind==='slip') return;
  const zone=M.zone!=null?M.zone:(A.body?1:0); let dmg=M.dmg*(A.power?1.6:1)*(A.counter?1.5:1)*(1+0.08*Math.max(0,(A.combo||1)-1))*(FIST.sta<20?0.6:1)*(FIST.head<30?0.8:1)*(M.leg&&FIST.legs<40?0.75:1);
  if(!o){ FIST.sta=Math.max(0,FIST.sta-2); return; }
  const dx=o.pos.x-P.pos.x, dz=o.pos.z-P.pos.z, d=Math.hypot(dx,dz), ang=Math.abs(angDiff(P.heading,Math.atan2(dx,dz)));
  if(d>M.reach+(o.radius>0.7?0.4:0.1)||ang>0.85){ FIST.sta=Math.max(0,FIST.sta-3); floatText(P.pos.x,P.pos.y+2.4,P.pos.z,'Мимо','block'); return; }
  if(A.counter) floatText(o.pos.x,o.pos.y+3.2,o.pos.z,'Контратака!','heavy');
  if(o.dummy&&o.bot){ botFistHit(o,dmg,A,M,zone); return; }
  if(o.dummy){ const n=Math.round(dmg); floatText(o.pos.x,o.pos.y+2.6,o.pos.z,String(n),A.power||M.kind==='high'?'heavy':''); o.flash=1; clipOn(o.h,'RecieveHit',{ts:1.6,dur:0.36,fade:0.05}); fistThud(o,A.power||M.leg); edgeFlash(STANCE[P.stance|0].col+'88',0.25); return; }
  if(FIST.mode==='duel'){ // the strongman: his single health, his balance, his fatigue
    const before=o.hp, push=(M.kind==='push'?0:A.power?2.6:M.leg?1.6:M.kind==='jab'?0.7:1.5); damageEnt(o,dmg*2.3,P.pos.x,P.pos.z,'player',{heavy:A.power||M.kind==='high',guardBreak:A.power&&M.leg}); fistThud(o,A.power||M.leg);
    if(o.hp<before){ o.flash=Math.min(o.flash||0,0.3); if(o.kb){ o.kb.x+=dx/(d||1)*push; o.kb.z+=dz/(d||1)*push; } G.hitstop=Math.max(G.hitstop,M.kind==='jab'?0.025:0.045); if(zone===1) o.fat=Math.min(1,(o.fat||0)+0.12); if(zone===2) D.post=Math.min(100,D.post+8); if(M.kind==='push'){ o.kb.x+=dx/(d||1)*5; o.kb.z+=dz/(d||1)*5; } }
    return; }
  // a player: report the blow; he decides what it did
  const fl=512|(zone<<10)|(A.power?4096:0)|(A.counter?8192:0)|(M.leg?16384:0)|(M.kind==='push'?32768:0)|((A.power||M.kind==='high')?2:0);
  NET.hs.push({a:[++NET.hsId,o.net.peer,Math.round(clamp(dmg,1,40)),fl,r2(P.pos.x),r2(P.pos.z)],t:G.clock}); NET.dirty=true; }
function fistThud(o,heavy){ tone('sine',heavy?110:150,heavy?45:70,heavy?0.2:0.12,heavy?0.4:0.25); noise(0.06,heavy?900:1500,500,1,heavy?0.3:0.18); if(heavy){ G.hitstop=Math.max(G.hitstop,0.06); G.shake=Math.max(G.shake,0.25); }
  if(o&&o.pos) sparkBurst(o.pos.x,o.pos.y+1.5,o.pos.z,heavy?10:5,1,0.95,0.85,heavy?3:2); }
// ---------- taking a blow from another player (I decide) ----------
function fistTakeHit(att,h){ if(!FIST.on||FIST.mode!=='net'||G.state!=='play'||P.dead||NET.respawnT>0) return;
  if(Math.hypot(att.pos.x-P.pos.x,att.pos.z-P.pos.z)>5) return;
  const fl=h[3]|0, zone=(fl>>10)&3, power=!!(fl&4096), kick=!!(fl&16384), push=!!(fl&32768); let dmg=clamp(+h[2]||0,0,40), res='hit';
  const fx=att.pos.x, fzz=att.pos.z, a=Math.atan2(fx-P.pos.x,fzz-P.pos.z), front=Math.abs(angDiff(P.heading,a))<1.5;
  if(push){ if(P.kb){ P.kb.x-=Math.sin(a)*6; P.kb.z-=Math.cos(a)*6; } FIST.sta=Math.max(0,FIST.sta-8); if(FIST.block){ FIST.block=false; P.block=false; } FIST.stunT=Math.max(FIST.stunT,0.25); floatText(P.pos.x,P.pos.y+3,P.pos.z,'Відштовхнули','hurt'); res='hit'; dmg=1; }
  else if(FIST.slipT>0&&zone===0&&!kick){ res='dodge'; dmg=0; FIST.counterT=1.0; floatText(P.pos.x,P.pos.y+3,P.pos.z,'Нирок! Контратакуй','info'); edgeFlash('rgba(255,255,255,.4)',0.3); }
  else if(FIST.block&&front&&((zone===0&&!FIST.low)||(zone===1&&FIST.low))){ const perfect=FIST.blockT<0.2, cost=dmg*(power?1.8:1.2)*(kick?1.3:1);
    if(FIST.sta>=cost*0.5){ res='block'; FIST.sta=Math.max(0,FIST.sta-cost*(perfect?0.4:1)); const through=kick&&zone===0?0.3:0.1; const chip=Math.round(dmg*through); dmg=chip;
      if(perfect){ FIST.counterT=0.9; floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'Ідеальний блок!','info'); } else floatText(P.pos.x,P.pos.y+3,P.pos.z,'Блок','block'); sfx.block(); edgeFlash('rgba(170,200,255,.6)',0.3); }
    else { FIST.block=false; P.block=false; FIST.stunT=0.4; dmg*=0.7; floatText(P.pos.x,P.pos.y+3,P.pos.z,'Захист пробито','hurt'); } }
  if(res==='hit'||(res==='block'&&dmg>0)){ fistTakeDamage(zone,dmg,res==='hit'?(power||kick):false,fx,fzz,att);
    if(P.dead){ res='kill'; NET.killer={peer:att.net.peer,n:att.net.n}; } }
  NET.rs.push({a:[++NET.rsId,att.net.peer,res,Math.round(dmg)],t:G.clock}); NET.dirty=true; }
function fistTakeDamage(zone,dmg,heavy,fx,fzz,att){ if(dmg<=0) return; const perm=0.35;
  if(zone===0){ FIST.head-=dmg; FIST.pH+=dmg*perm; } else if(zone===1){ FIST.body-=dmg; FIST.pB+=dmg*perm; FIST.sta=Math.max(0,FIST.sta-dmg*0.8); } else { FIST.legs-=dmg; FIST.pL+=dmg*perm; }
  FIST.head=Math.max(0,FIST.head); FIST.body=Math.max(0,FIST.body); FIST.legs=Math.max(0,FIST.legs);
  if(FIST.act&&FIST.act.t<FIST.act.dur*(FIST.act.hk||0.5)){ FIST.act=null; floatText(P.pos.x,P.pos.y+3.4,P.pos.z,'Удар перервано','hurt'); }
  FIST.stunT=Math.max(FIST.stunT,heavy?0.45:0.2); P.flash=1; sfx.hurt(); G.shake=Math.max(G.shake,heavy?0.5:0.25);
  ui.vig.style.transition='none'; ui.vig.style.opacity=heavy?1:0.6; requestAnimationFrame(()=>{ ui.vig.style.transition='opacity .6s'; ui.vig.style.opacity=0; });
  floatText(P.pos.x,P.pos.y+3.1,P.pos.z,'-'+Math.round(dmg)+(zone===1?' корпус':zone===2?' нога':''),'hurt');
  try{ FEAT.react(P,fx,fzz,heavy?1:0.55); }catch(err){} if(P.h.skel) clipOn(P.h,'RecieveHit',{ts:1.5,dur:0.4});
  // knockout: the head is gone, or a heavy blow lands on a rocked head
  const flash=zone===0&&heavy&&FIST.head<25&&Math.random()<0.5;
  if(FIST.head<=0||flash){ FIST.head=0; P.hp=0; P.dead=true; P.deadT=0; G.slow=1.2; banner('Нокаут',att&&att.net?'Тебе поклав '+att.net.n:'',2.6); edgeFlash('rgba(200,30,20,.8)',0.85); }
  else P.hp=FIST.head; }
// ---------- input ----------
const FIST_KEYS=['Space','KeyQ','KeyE','KeyR','KeyF','KeyC','KeyX','KeyG','KeyV','KeyT','KeyJ','KeyK','Tab','Digit1','Digit2','Digit3','Enter','KeyL'];
window.addEventListener('keydown',e=>{ if(!FIST.on||G.state!=='play') return; if(!FIST_KEYS.includes(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); if(e.repeat) return; FIST.k[e.code]=true;
  if(e.code==='Space'){ FIST.block=true; FIST.blockT=0; FIST.low=!!FIST.k.KeyC; P.block=true; P.blockT=0; }
  else if(e.code==='KeyR'||e.code==='KeyF'||e.code==='KeyG'){ /* boxing: no kicks, no shove */ }
  else if(e.code==='KeyX'){ if(FIST.slipCd>0) return; FIST.slipCd=0.8; const sd=(keys.KeyD?1:0)-(keys.KeyA?1:0); fistDo(sd>0?'fslipr':sd<0?'fslipl':'fslip'); }
  else if(e.code==='KeyC'&&FIST.block) FIST.low=true; },true);
window.addEventListener('keyup',e=>{ if(!FIST.on) return; if(!FIST_KEYS.includes(e.code)) return; FIST.k[e.code]=false; e.stopImmediatePropagation();
  if(e.code==='Space'){ FIST.block=false; FIST.reblock=false; P.block=false; } if(e.code==='KeyC') FIST.low=false; },true);
const fistMouse=e=>{ if(!FIST.on||G.state!=='play') return false; return true; };
window.addEventListener('pointerdown',e=>{ if(!fistMouse(e)||e.pointerType!=='mouse') return; e.stopImmediatePropagation(); if(!CAM.locked) lockMouse(); },true);
window.addEventListener('pointerup',e=>{ if(!fistMouse(e)||e.pointerType!=='mouse') return; e.stopImmediatePropagation(); },true);
window.addEventListener('mousedown',e=>{ if(!fistMouse(e)) return; e.stopImmediatePropagation(); if(e.target!==canvas&&!CAM.locked) return;
  // the strongman down or dazed: the duel's own finisher and riposte
  if(FIST.mode==='duel'&&D.foe&&(D.foe.cstate==='broken'||D.foe.cstate==='stun')){ FEAT.atkDown(); FEAT.atkUp(); return; }
  if(e.button===0) fistDo('fj'); else if(e.button===2) fistDo('fc'); },true);
window.addEventListener('mouseup',e=>{ if(!fistMouse(e)) return; e.stopImmediatePropagation(); },true);
// ---------- every frame: the fighter ----------
{ const _fm=FEAT.footMove; FEAT.footMove=function(target,dt,run){ let t=_fm(target,dt,false); if(!FIST.on) return t;
    if(target>0) t=Math.min(Math.max(t,target>0?2.2:0),2.7); t*=(0.5+0.5*clamp(FIST.legs/80,0,1))*(FIST.head<30?0.65:1)*(FIST.block?0.55:1)*(FIST.sta<15?0.8:1);
    if(FIST.act&&!FIST.act.M.side) t*=0.25; if(FIST.stunT>0) t=0; return t; }; }
{ const _fp=FEAT.footPose; FEAT.footPose=function(p,dt){ _fp(p,dt); if(!FIST.on||P.mounted) return; P.strikeT=-1; P.charging=false; P.air=false; P.jv=0;
    const o=FIST.opp=fistOpp(); if(o){ P.lock=o; if(!P.dead&&!(FIST.act&&FIST.act.t<FIST.act.dur*0.4&&FIST.act.M.leg)) P.heading=turnTo(P.heading,Math.atan2(o.pos.x-P.pos.x,o.pos.z-P.pos.z),10*dt); }
    if(FIST.block){ FIST.blockT+=dt; FIST.low=!!FIST.k.KeyC; P.block=true; }
    if(FIST.stunT>0) FIST.stunT-=dt; if(FIST.slipT>0) FIST.slipT-=dt; if(FIST.slipCd>0) FIST.slipCd-=dt; if(FIST.counterT>0) FIST.counterT-=dt;
    const A=FIST.act; if(A){ A.t+=dt; const k=A.t/A.dur;
      if(A.M.side&&k<0.6){ const s=A.M.side, f=Math.sin(P.heading), c=Math.cos(P.heading); P.pos.x+=-c*s*2.2*dt; P.pos.z+=f*s*2.2*dt; }
      if((A.M.arm||A.M.leg)&&k<A.hk){ const o2=FIST.opp, far=!o2||Math.hypot(o2.pos.x-P.pos.x,o2.pos.z-P.pos.z)>1.15; if(far){ const lg=({jab:0.32,cross:0.42,hook:0.22,upper:0.18,low:0.15,mid:0.25,high:0.3})[A.M.kind]||0.25, v=lg*(A.power?1.5:1)/(A.dur*A.hk); P.pos.x+=Math.sin(P.heading)*v*dt; P.pos.z+=Math.cos(P.heading)*v*dt; } }
      if(!A.hit&&k>=(A.hk||0.5)){ A.hit=true; fistHit(); }
      if(k>=1){ FIST.act=null; if(FIST.reblock&&FIST.k.Space){ FIST.block=true; FIST.blockT=0.5; P.block=true; } FIST.reblock=false; } }
    if(!FIST.act&&FIST.buf){ const b=FIST.buf; FIST.buf=null; if(G.clock-b.t<0.4) fistDo(b.base); }
    // stamina and damage recover slowly; part of every blow stays for the fight
    if(FIST.mode==='net'){ FIST.staT=(FIST.staT||0)-dt; if(FIST.staT<=0&&!FIST.act) FIST.sta=Math.min(100,FIST.sta+dt*(FIST.block?5:15)*(0.35+0.65*FIST.body/100));
      if(FIST.body<=0) FIST.sta=Math.min(FIST.sta,30);
      FIST.head=Math.min(100-FIST.pH,FIST.head+dt*1.2); FIST.body=Math.min(100-FIST.pB,FIST.body+dt*0.8); FIST.legs=Math.min(100-FIST.pL,FIST.legs+dt*0.6); if(!P.dead) P.hp=Math.max(1,FIST.head); }
    else { FIST.head=P.hp; FIST.sta=P.fst; if(FIST.block&&P.kb){ const f=Math.exp(-dt*7); P.kb.x*=f; P.kb.z*=f; } }
    if(P.dead) return;
    if(P.h.clip&&P.h.clip.name!=='RecieveHit'&&P.h.clip.name!=='Death') clipOff(P.h);
    p.walk=Math.min(p.walk||0,1); fistPose(p,{block:FIST.block,low:FIST.low,rocked:FIST.head<30,act:A?{M:A.M,t:A.t,dur:A.dur,hk:A.hk,body:A.body,power:A.power}:null}); P.h.stance=!SKEL; }; }
// in the strongman's ring the duel's own stamina pays for the blows
{ const _fd=fistDo; fistDo=function(base){ if(FIST.mode==='duel'){ const M=FMOVES[base]; if(M&&M.st){ const c=M.st*((keys.ShiftLeft||keys.ShiftRight)?1.6:1); if(P.fst<c*0.5){ floatText(P.pos.x,P.pos.y+2.6,P.pos.z,'Нема сил','block'); return; } FIST.sta=P.fst; _fd(base); P.fst=Math.max(0,P.fst-c); P.fstT=0.6; return; } } _fd(base); }; }
// ---------- the low side camera ----------
{ const _uc=updateCamera; updateCamera=function(real){ if(!FIST.on||G.state!=='play'||G.cine||P.mounted) return _uc(real);
    const o=FIST.opp, px=P.pos.x, pz=P.pos.z, ox=o?o.pos.x:px+Math.sin(P.heading)*2.5, oz=o?o.pos.z:pz+Math.cos(P.heading)*2.5;
    let dx=ox-px, dz=oz-pz; const sep=Math.hypot(dx,dz)||1; dx/=sep; dz/=sep; const mx=(px+ox)/2, mz=(pz+oz)/2, gy=floorAt(mx,mz);
    const nx=dz, nz=-dx; if(!FIST.camInit){ FIST.camInit=true; FIST.side=((camera.position.x-mx)*nx+(camera.position.z-mz)*nz)>=0?1:-1; }
    const dist=2.75+sep*0.7, tx=mx+nx*FIST.side*dist-dx*0.45, tz=mz+nz*FIST.side*dist-dz*0.45, ty=gy+1.75;
    const k=1-Math.exp(-6*real); FIST.cam.lerp(_fc.set(tx,ty,tz),FIST.cam.lengthSq()?k:1); FIST.look.lerp(_fc.set(mx,gy+1.22,mz),FIST.look.lengthSq()?k:1);
    camera.position.copy(FIST.cam); camera.lookAt(FIST.look); if(camera.fov!==50){ camera.fov=50; camera.updateProjectionMatrix(); }
    if(G.shake>0.001){ const m=G.shake*0.4; camera.position.x+=rand(-m,m); camera.position.y+=rand(-m,m); G.shake*=Math.exp(-9*real); }
    CAM.pos.copy(camera.position); CAM.look.copy(FIST.look); camLook.copy(FIST.look); CAM.yaw=P.heading; CAM.mode='fist'; P.h.root.visible=true; if(window.__camOv) try{ window.__camOv(camera); }catch(err){} }; }
const _fc=new V();
// ---------- the scoreboard of the fight: head, body, legs, stamina for both ----------
try{ lockEl.id='lockMark'; }catch(err){}
{ const _dhuF=duelHudUpdate; let _inF=false; duelHudUpdate=function(){ _dhuF(); const f=!!(D.on||(NET&&NET.on)); if(f!==_inF){ _inF=f; document.body.classList.toggle('in-fight',f); } }; }
const fistHud=(()=>{ const d=document.createElement('div'); d.id='fistHud'; d.hidden=true;
  const side=c=>'<div class="fs '+c+'"><b data-n></b><div class="zr"><span>Голова</span><i><u data-h></u></i></div><div class="zr"><span>Корпус</span><i><u data-b></u></i></div><div class="zr st"><span>Сили</span><i><u data-s></u></i></div><em data-x></em></div>';
  d.innerHTML=side('me')+'<div class="vs">ПРОТИ</div>'+side('op'); document.body.appendChild(d); return d; })();
{ const st=document.createElement('style'); st.textContent=
  '.fist-on #netBoard,.fist-on .vitals,.fist-on [data-fisthide],.fist-on #hud .objective,.fist-on #willBox,.fist-on #army,.fist-on #reticle,.fist-on #lockMark,.in-fight #hud .objective,.in-fight #willBox,.in-fight #army{display:none!important}'
 +'#fistHud{position:fixed;left:16px;right:16px;top:calc(56px + env(safe-area-inset-top,0px));z-index:7;display:flex;justify-content:space-between;align-items:flex-start;pointer-events:none;font:600 12px/1.3 "Alegreya Sans",system-ui,sans-serif;color:#f2e8d5;text-shadow:0 1px 3px #000}'
 +'#fistHud .fs{width:min(190px,22vw);min-width:150px;background:rgba(20,15,22,.55);border-top:2px solid #c03b2b;padding:5px 9px 6px;display:grid;gap:2px}#fistHud .fs.op{border-top-color:#2f5f8f;text-align:right}'
 +'#fistHud b{font:400 14px/1.1 "Ruslan Display",Georgia,serif;letter-spacing:.05em}#fistHud .zr{display:grid;grid-template-columns:52px 1fr;gap:6px;align-items:center}#fistHud .op .zr{grid-template-columns:1fr 52px}#fistHud .op .zr span{order:2}'
 +'#fistHud .zr span{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#c4b293}#fistHud i{display:block;height:5px;background:rgba(0,0,0,.55)}#fistHud u{display:block;height:100%;text-decoration:none;background:#d8b04a;transform-origin:left center;transition:transform .15s}'
 +'#fistHud .op u{transform-origin:right center}#fistHud .zr.st u{background:#7fb4d8}#fistHud em{font-style:normal;font-size:11px;color:#ff9a7a;min-height:14px;letter-spacing:.08em;text-transform:uppercase}'
 +'#fistHud .vs{display:none}'
 +'.fist-on #say{bottom:calc(104px + env(safe-area-inset-bottom,0px))}.fist-on .toasts{margin-top:112px}';
  document.head.appendChild(st);
  for(const el of [spEl,combatHud]) if(el&&el.setAttribute) el.setAttribute('data-fisthide',''); }
function zoneCol(v){ return v>60?'#d8b04a':v>30?'#e0742c':'#d0402c'; }
function fistHudTick(dt){ if(!FIST.on){ return; } FIST.hudT-=dt; if(FIST.hudT>0) return; FIST.hudT=0.08;
  const put=(root,name,h,b,l,s,note)=>{ root.querySelector('[data-n]').textContent=name; for(const [k,v] of [['h',h],['b',b],['l',l],['s',s]]){ const u=root.querySelector('[data-'+k+']'); if(!u) continue; const c=clamp(v/100,0,1); u.style.transform='scaleX('+c+')'; if(k!=='s') u.style.background=zoneCol(v); } root.querySelector('[data-x]').textContent=note||''; };
  const me=fistHud.querySelector('.me'), op=fistHud.querySelector('.op');
  put(me,NET.on?NET.name:'Аргіс',FIST.head,FIST.body,FIST.legs,FIST.sta,FIST.head<30?'Потрясіння':FIST.body<=0?'Задихається':FIST.legs<40?'Нога не тримає':FIST.counterT>0?'Контратакуй!':'');
  const o=FIST.opp; if(!o){ put(op,'—',0,0,0,0,''); return; }
  if(o.dummy) put(op,o.bot?'Наставник':'Груша',o.bot?o.hp/o.maxHp*100:100,100,100,100,o.bot&&o.bs&&o.bs.stun>0?'Відкритий':'');
  else if(o.net&&Array.isArray(o.net.fh)){ const f=o.net.fh; put(op,o.net.n||'Суперник',+f[0]||0,+f[1]||0,+f[2]||0,+f[3]||0,f[4]?'Потрясіння':''); }
  else if(FIST.mode==='duel'){ put(op,(D.cfg&&D.cfg.who)||'Тавр',o.hp/o.maxHp*100,100-(o.fat||0)*100,100-(D.post||0),100-(o.fat||0)*100,o.cstate==='broken'?'Відкритий: удар!':o.cstate==='stun'?'Приголомшений':''); } }
// ---------- networking: my fight state travels with me; others' blows and moves are read ----------
{ const _nf=netFlags; netFlags=function(){ let f=_nf(); if(FIST.on){ if(FIST.block) f|=1; if(FIST.low) f|=256; if(FIST.head<30) f|=512; } return f; }; }
{ const _ns=netSend; netSend=function(force){ NET.fistState=FIST.on&&FIST.mode==='net'?[Math.round(FIST.head),Math.round(FIST.body),Math.round(FIST.legs),Math.round(FIST.sta),FIST.head<30?1:0]:null; _ns(force); }; }
{ const _nr=netRespawn; netRespawn=function(){ _nr(); if(FIST.on&&FIST.mode==='net'){ fistReset(); P.weapon='fists'; showWeapon(); } }; }
{ const _no=netOverlay; netOverlay=function(on,txt){ if(on&&FIST.on) txt=(txt||'').replace('Тебе здолав','Нокаут! Тебе поклав').replace('Ти впав','Нокаут'); _no(on,txt); }; }
{ const _ea=enterArena; enterArena=function(){ _ea(); if(NET.lo==='fist') fistStart('net'); }; }
{ const _sd=startDuel; startDuel=function(c){ _sd(c); if(D.on&&D.cfg&&D.cfg.key==='fist'&&!c.train){ fistStart('duel'); D.cfg.hint='Нокаутуй або виштовхни його з кола'; } }; }
{ const _de=duelEnd; duelEnd=function(){ const was=FIST.on&&FIST.mode==='duel'; _de(); if(was) fistStop(); }; }
{ const _p35=FEAT.post; FEAT.post=function(real){ _p35(real); if(FIST.on&&!fistActive()){ fistStop(); } fistHudTick(real); }; }
FEAT.FIST=FIST; FIST.FM=FMOVES;

const NET_LO={
  akinak:{w:'akinak',shield:true,name:'Акінак і щит',sub:'Швидкий клинок: серія до семи ударів, її веде твій крок'},
  sagaris:{w:'sagaris',shield:true,name:'Сагаріс і щит',sub:'Повільна сокира: важкий удар пробиває блок'},
  spear:{w:'spear',shield:true,name:'Спис і щит',sub:'Найдовший удар: випади, підсічка, пробій щита'},
  sword:{w:'akinak',shield:false,long:true,name:'Довгий меч',sub:'Без щита: дістає далі й рубає важче, зате повільніший',mod:{reach:1.16,dur:1.14,hdur:1.1,dmg:1.3,st:1.15}},
  javelin:{w:'spear',shield:true,jav:true,name:'Дротики і щит',sub:'Q: кидок, їх три; один завжди лишається для ближнього бою',mod:{reach:0.86,dur:0.9,hdur:0.92,dmg:0.85,st:0.9}},
  bow:{w:'akinak',shield:false,bow:true,name:'Лук і акінак',sub:'Стріли здалеку; Q: акінак із тією ж серією'},
  fist:{w:'fists',shield:false,fist:true,name:'Без зброї',sub:'Окремий режим: кулачний бій, близький до боксу, нокаут перемагає'}};
const NET_COLS=['#8e3b24','#2f5f8f','#5e6e3a','#7a2a5a','#c9a227','#3a3a3a'];
const NET_SAVE=(()=>{ try{ return JSON.parse(localStorage.getItem('volya_net')||'{}')||{}; }catch(err){ return {}; } })();
Object.assign(NET,{on:false,status:'idle',room:null,arena:null,conn:false,me:null,
  name:String(NET_SAVE.n||'').slice(0,18)||('Воїн '+(100+Math.floor(Math.random()*900))),
  color:NET_COLS.includes(NET_SAVE.c)?NET_SAVE.c:NET_COLS[Math.floor(Math.random()*NET_COLS.length)],
  lo:NET_LO[NET_SAVE.w]?NET_SAVE.w:'akinak',
  av:new Map(),hs:[],rs:[],ar:[],hsId:0,rsId:0,arId:0,ko:null,koSeq:0,kills:0,deaths:0,
  strike:null,strikeSeq:0,dodgeSeq:0,sendT:0,dirty:true,wasDead:false,respawnT:0,killer:null,ripo:null,dummy:null,built:false,lastT:-1,lastDodge:0,boardT:0});
const r2=v=>Math.round(v*100)/100, r1=v=>Math.round(v*10)/10;
const NETA_SPAWN=()=>{ let best=null,bs=-1; for(let i=0;i<10;i++){ const a=rand(0,TAU), r=NETA.R*rand(0.45,0.75), x=NETA.x+Math.sin(a)*r, z=NETA.z+Math.cos(a)*r; let md=99;
  for(const e of NET.av.values()) if(!e.dummy&&!e.dead) md=Math.min(md,Math.hypot(e.pos.x-x,e.pos.z-z)); if(md>bs){ bs=md; best={x,z}; } } return best; };

// ---------- the ring itself: sand, a palisade of spears, torches, banners, benches ----------
function buildNetArena(){ if(NET.built) return; NET.built=true; const A=NETA, g=new T3.Group(), y0=groundH(A.x,A.z), wood=mat('#5a3e26');
  const sandTex=canvasTex(256,256,(c,w,h)=>{ c.fillStyle='#bfa071'; c.fillRect(0,0,w,h); for(let i=0;i<2600;i++){ const v=150+Math.random()*70|0; c.fillStyle='rgba('+v+','+(v-18)+','+(v-48)+','+(0.25+Math.random()*0.3)+')'; c.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2); }
    c.strokeStyle='rgba(120,90,50,.35)'; c.lineWidth=3; for(let r=30;r<128;r+=34){ c.beginPath(); c.arc(w/2,h/2,r,0,TAU); c.stroke(); } });
  // the sand follows the ground, so feet stand on it instead of sinking through a flat disc
  const sg=new T3.RingGeometry(0.001,A.R+0.6,56,14).rotateX(-Math.PI/2); { const pa=sg.attributes.position; for(let i=0;i<pa.count;i++){ pa.setY(i,groundH(A.x+pa.getX(i),A.z+pa.getZ(i))-y0); } pa.needsUpdate=true; sg.computeVertexNormals(); }
  const sand=new T3.Mesh(sg,new T3.MeshStandardMaterial({map:sandTex,roughness:1,polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-3}));
  sand.position.set(A.x,y0+0.02,A.z); sand.receiveShadow=true; g.add(sand);
  const n=44; for(let i=0;i<n;i++){ const a=i/n*TAU, x=A.x+Math.sin(a)*(A.R+0.7), z=A.z+Math.cos(a)*(A.R+0.7);
    const sp=new T3.Mesh(new T3.CylinderGeometry(0.04,0.05,2.4,5),wood); sp.position.set(x,y0+1.1,z); sp.rotation.z=rand(-0.08,0.08); sp.castShadow=true; g.add(sp);
    const tip=new T3.Mesh(new T3.ConeGeometry(0.07,0.32,4),new T3.MeshStandardMaterial({color:'#b9bec2',metalness:0.7,roughness:0.4})); tip.position.set(x,y0+2.45,z); g.add(tip); }
  for(const hy of [0.55,1.15]){ const rope=new T3.Mesh(new T3.TorusGeometry(A.R+0.7,0.035,4,72).rotateX(Math.PI/2),mat('#8a6a42')); rope.position.set(A.x,y0+hy,A.z); g.add(rope); }
  for(let i=0;i<8;i++){ const a=i/8*TAU+0.2, x=A.x+Math.sin(a)*(A.R+1.6), z=A.z+Math.cos(a)*(A.R+1.6);
    const pole=new T3.Mesh(new T3.CylinderGeometry(0.06,0.07,2.2,6),wood); pole.position.set(x,y0+1.1,z); g.add(pole);
    const t=torch(); t.position.set(x,y0+2.1,z); g.add(t);
    if(i%2===0){ const bp=new T3.Mesh(new T3.CylinderGeometry(0.05,0.06,5,6),wood); const bx=A.x+Math.sin(a+0.39)*(A.R+2.4), bz=A.z+Math.cos(a+0.39)*(A.R+2.4); bp.position.set(bx,y0+2.5,bz); g.add(bp);
      const cl=new T3.Mesh(new T3.BoxGeometry(0.05,1.6,0.9),mat(['#8e2f22','#c9a227','#2f5f8f','#8e2f22'][i/2])); cl.position.set(bx,y0+4.1,bz+0.45); g.add(cl); }
    if(i%2===1){ const bench=new T3.Mesh(new T3.BoxGeometry(3.2,0.45,0.7),wood); const bx=A.x+Math.sin(a)*(A.R+4.2), bz=A.z+Math.cos(a)*(A.R+4.2); bench.position.set(bx,y0+0.25,bz); bench.rotation.y=a+Math.PI/2; bench.castShadow=true; g.add(bench); } }
  const disc=new T3.Mesh(new T3.RingGeometry(1.6,1.9,40).rotateX(-Math.PI/2),new T3.MeshBasicMaterial({color:'#8e2f22',transparent:true,opacity:0.55,depthWrite:false})); disc.position.set(A.x,y0+0.07,A.z); g.add(disc);
  scene.add(g); NET.ring=g;
  try{ addFire(A.x+A.R+3.4,A.z-3,0.32,{pit:true}); addFire(A.x-A.R-3.4,A.z+3,0.32,{pit:true}); }catch(err){} }

// ---------- other players: an armed figure per peer ----------
function netAxe(){ return weaponSagaris(); }
function netLook(c){ return {tunic:c||'#8e3b24',pants:'#3e4b57',skin:'#d9a27a',hat:'hood',hatC:'#5a3a22',belt:'#e0b04a',beard:'#3a2412'}; }
function setAvWeapon(e,lo){ const N=e.net; if(N.lo===lo) return; N.lo=lo; const L=NET_LO[lo]||NET_LO.akinak;
  for(const k of ['wR','bow','sh']) if(N[k]){ N[k].parent&&N[k].parent.remove(N[k]); N[k]=null; }
  N.wR=L.w==='fists'?null:L.w==='sagaris'?netAxe():L.w==='spear'?weaponSpear(2.3,'#b9bec2'):weaponSword('#cfd3d6','#e0b04a'); if(N.wR) e.h.handR.add(N.wR);
  if(L.bow){ N.bow=weaponBow('#9a6434'); e.h.handL.add(N.bow); N.bow.visible=false; }
  if(L.shield){ N.sh=shield('#8a6a3e'); if(e.h.armMount){ N.sh.position.set(0.06,0.27,0.18); e.h.armMount.add(N.sh); } else e.h.armL.add(N.sh); } }
function mkAvatar(peer,st){ const p=Array.isArray(st.p)?st.p:[NETA.x,0,NETA.z,0];
  const e=mkEnt('net',+p[0]||NETA.x,+p[2]||NETA.z,+p[3]||0,{hostile:true,hp:100,look:netLook(NET_COLS.includes(st.c)?st.c:'#8e3b24')});
  e.net={peer,lo:null,tx:e.pos.x,ty:e.pos.y,tz:e.pos.z,vx:0,vz:0,h:e.facing,at:performance.now(),f:0,hsMax:-1,rsMax:-1,arMax:-1,koSeq:-1,s:-1,dg:-1,n:'',first:true};
  e.radius=0.6; e.hurtShown=false; e.who='';
  const tag=document.createElement('div'); tag.className='netTag'; tag.innerHTML='<b></b><s></s><i><u></u></i>'; fxLayer.appendChild(tag); e.tag=tag;
  e.sring=makeRing(STANCE[0].col,0.55); e.sring.scale.setScalar(0.75); e.sring.visible=true; N_SN_INIT(e);
  setAvWeapon(e,NET_LO[st.w]?st.w:'akinak'); return e; }
function N_SN_INIT(e){ e.net.sn=-1; }
function dropAvatar(e){ if(e.sring) scene.remove(e.sring); if(e.tag) e.tag.remove(); if(P.lock===e) P.lock=null; removeEnt(e); }
const NET_CLIPN=['Dagger_Attack','Dagger_Attack2','Punch','Roll'];
function netPeerName(st){ return String((st&&st.n)||'Воїн').replace(/[\u0000-\u001f​-‏‪-‮]/g,'').slice(0,18)||'Воїн'; }
function nearCam(e){ return Math.hypot(e.pos.x-camera.position.x,e.pos.z-camera.position.z)<40; }
function netState(e,st){ const N=e.net, first=N.first; N.first=false;
  const nm=netPeerName(st); if(nm!==N.n){ N.n=nm; e.who=nm; e.tag.firstChild.textContent=nm; }
  if(NET_LO[st.w]) setAvWeapon(e,st.w);
  if(Array.isArray(st.p)&&st.p.length>=6&&st.p.every(v=>typeof v==='number'&&isFinite(v))){ const q=st.p;
    const tx=clamp(q[0],NETA.x-NETA.R-3,NETA.x+NETA.R+3), tz=clamp(q[2],NETA.z-NETA.R-3,NETA.z+NETA.R+3);
    N.tx=tx; N.ty=q[1]; N.tz=tz; N.h=q[3]; N.vx=clamp(q[4],-14,14); N.vz=clamp(q[5],-14,14); N.at=performance.now();
    if(first){ e.pos.set(tx,q[1],tz); e.facing=q[3]; } }
  const f=(st.f|0); N.f=f; const wasDead=e.dead; e.dead=!!(f&16); e.hostile=!(f&32); if(!e.hostile&&P.lock===e) P.lock=null;
  e.hp=clamp(+st.hp||0,0,100); e.maxHp=100;
  if(wasDead&&!e.dead){ clipOff(e.h); e.flash=0.6; }
  if(Array.isArray(st.s)&&st.s[0]!==N.s){ N.s=st.s[0]; if(!first&&!e.dead){ const nm2=NET_CLIPN[st.s[1]|0]||'Dagger_Attack', dur=clamp(+st.s[2]||0.5,0.2,1.6), M=Object.prototype.hasOwnProperty.call(MOVES,st.s[4])?MOVES[st.s[4]]:null, FP=fParse(st.s[4]);
      if(FP){ N.fmv={M:FP.M,t:0,dur,hk:FP.M.hk,body:FP.body,power:FP.power}; if(nearCam(e)) noise(0.06,1400,2600,1.4,0.05); }
      else if(!(M&&M.id==='bash')) clipOn(e.h,nm2,{ts:cd(nm2)/dur,dur}); N.mv=M?{M,t:0,dur}:null; e.h.sDir=M?M.dir:'r'; e.h.mst=M&&M.st||null; if(nearCam(e)){ if(M&&M.id==='bash') noise(0.12,500,250,1,0.06); else sfx.swing(); } } }
  if(st.dg!==undefined&&st.dg!==N.dg){ N.dg=st.dg; if(!first&&!e.dead){ clipOn(e.h,'Roll',{ts:cd('Roll')/0.46,dur:0.46,fade:0.05}); dustAt(e.pos.x,e.pos.z,5,1); } }
  // blows this player says he landed: the ones aimed at me are mine to judge
  if(Array.isArray(st.hs)) for(const h of st.hs){ if(!Array.isArray(h)||typeof h[0]!=='number') continue; if(h[0]<=N.hsMax) continue; N.hsMax=h[0]; if(first) continue; if(h[1]===NET.me) netTakeHit(e,h); }
  // what happened to the blows aimed at this player
  if(Array.isArray(st.rs)) for(const r of st.rs){ if(!Array.isArray(r)||typeof r[0]!=='number') continue; if(r[0]<=N.rsMax) continue; N.rsMax=r[0]; if(first) continue; netResult(e,r); }
  if(Array.isArray(st.ar)) for(const a of st.ar){ if(!Array.isArray(a)||typeof a[0]!=='number') continue; if(a[0]<=N.arMax) continue; N.arMax=a[0]; if(first) continue; if(a.slice(1,7).every(v=>typeof v==='number'&&isFinite(v))) netVisArrow(a[1],a[2],a[3],a[4],a[5],a[6],!!a[7]); }
  if(Array.isArray(st.ko)&&st.ko[0]!==N.koSeq){ const was=N.koSeq; N.koSeq=st.ko[0]; if(!first&&was!==st.ko[0]){ const by=st.ko[1], byN=String(st.ko[2]||'').slice(0,18);
      if(by&&by===NET.me){ NET.kills++; NET.dirty=true; banner('Перемога','Ти здолав: '+nm,2.2); sfx.will(); toast('Ти здолав '+nm); }
      else toast((byN?byN+' здолав ':'Упав: ')+nm,true); } }
  N.k=+st.k||0; N.d=+st.d||0; N.c=st.c; N.fm=st.fm===1; N.fh=Array.isArray(st.fh)?st.fh.slice(0,5).map(v=>clamp(+v||0,0,100)):null;
  const sn=clamp(st.sn|0,0,2); if(sn!==N.sn){ N.sn=sn; if(e.sring){ e.sring.material.color.set(STANCE[sn].col); } const lab=e.tag&&e.tag.querySelector('s'); if(lab){ lab.textContent=STANCE[sn].name; lab.style.color=STANCE[sn].col; } } }

// ---------- damage I dealt: the attacker reports, the defender decides ----------
function N_INTERRUPT(e){ const N=e.net; if(!N) return false; if((N.f|0)&2) return true; const mv=N.mv; return !!(mv&&mv.t<mv.dur*((mv.M.hk||HITF[mv.M.clip]||0.42)));
}
function netDealHit(e,dmg,fx,fz,src,proj){
  if(e.dummy){ netDummyHit(e,dmg,fx,fz,proj); return; }
  if(src!=='player'||!NET.on||e.dead||!e.hostile) return;
  const arrow=!!(proj&&proj.g), heavy=!!(proj&&proj.heavy); let d=dmg*(arrow?0.85:1.3), rip=false;
  if(!arrow&&NET.ripo&&NET.ripo.peer===e.net.peer&&G.clock<NET.ripo.until){ d*=1.8; rip=true; NET.ripo=null; floatText(e.pos.x,e.pos.y+3.3,e.pos.z,'Рипост!','heavy'); }
  const M=!arrow&&proj&&proj.move||null, art=!arrow&&P.art?P.art.k:null, bash=!!(proj&&proj.bash);
  const gb=!arrow&&((heavy&&curWeapKey()==='sagaris')||(M&&M.gb)||art==='sagaris'||bash);
  const stag=!arrow&&((M&&M.stag)||bash||art==='sagaris'||art==='spear'), low=!!(M&&M.low), chip=!arrow&&(P.stance|0)===1;
  if(N_INTERRUPT(e)){ e.net.intr=G.clock; }
  NET.hs.push({a:[++NET.hsId,e.net.peer,Math.round(clamp(d,1,60)),(arrow?1:0)|(heavy?2:0)|(gb?4:0)|(rip?8:0)|(stag?16:0)|(low?32:0)|(chip?64:0),r2(fx),r2(fz)],t:G.clock}); NET.dirty=true;
  P.lastDealt=G.time; e.flash=Math.max(e.flash,0.35); }
function netDummyHit(e,dmg,fx,fz,proj){ const d=Math.round(dmg*((proj&&proj.g)?0.85:1.3)); e.hp-=d; e.flash=1; netSpirit(d*0.6+3);
  floatText(e.pos.x,e.pos.y+2.6,e.pos.z,String(d),(proj&&proj.heavy)?'heavy':''); sparkBurst(e.pos.x,e.pos.y+1.5,e.pos.z,8,1,0.85,0.5,3); sfx.hit();
  clipOn(e.h,'RecieveHit',{ts:1.6,dur:0.36,fade:0.05}); if(e.hp<=0){ e.hp=e.maxHp; floatText(e.pos.x,e.pos.y+3.1,e.pos.z,'Опудало впало','info'); } }
function netTakeHit(att,h){ // h=[id,target,dmg,flags,fx,fz]
  if(((h[3]|0)&512)){ fistTakeHit(att,h); return; }
  if(G.state!=='play'||P.dead||NET.respawnT>0) return;
  if(!((h[3]|0)&1)&&Math.hypot(att.pos.x-P.pos.x,att.pos.z-P.pos.z)>9) return;
  let dmg=clamp(+h[2]||0,0,60), fx=+h[4], fz=+h[5]; if(!isFinite(fx)||!isFinite(fz)){ fx=att.pos.x; fz=att.pos.z; }
  const fl=h[3]|0, arrow=!!(fl&1), heavy=!!(fl&2), gbreak=!!(fl&4), stag=!!(fl&16), low=!!(fl&32), chip=!!(fl&64); let res='hit', chipD=0;
  const a=Math.atan2(fx-P.pos.x,fz-P.pos.z), rel=Math.abs(angDiff(P.heading,a)), front=rel<1.5;
  if(low&&P.air){ res='dodge'; floatText(P.pos.x,P.pos.y+3,P.pos.z,'Перестрибнув!','info'); dmg=0; }
  else if(P.iframes>0||P.dodgeT>0||P.qsT>0){ res='dodge'; floatText(P.pos.x,P.pos.y+3,P.pos.z,'Ухил','block'); dmg=0; }
  else if(!arrow&&!gbreak&&front&&P.move&&P.move.gd&&P.strikeT>=0&&P.strikeT/(P.strikeDur||0.5)<0.5&&dSpend(dmg*0.6)){ res='block'; chipD=chip?Math.round(dmg*0.25):0; dmg=0; P.shieldKick=1; sfx.block(); floatText(P.pos.x,P.pos.y+3,P.pos.z,'Прикрився','block'); }
  else if(P.block&&front){
    if(!arrow&&P.blockT<parryWin()&&!P.spam){ res='parry'; dmg=0; NET.ripo={peer:att.net.peer,until:G.clock+1.6}; G.hitstop=0.1; FEAT.heroParry&&FEAT.heroParry();
      const sx=P.pos.x+Math.sin(P.heading)*0.7, sz=P.pos.z+Math.cos(P.heading)*0.7; sparkBurst(sx,P.pos.y+1.4,sz,18,1,0.85,0.4,5); tone('square',1400,700,0.12,0.12); floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'Парирування! Бий у відповідь','heavy'); }
    else if(gbreak){ P.block=false; P.guardT=0.75; dmg*=0.6; floatText(P.pos.x,P.pos.y+3,P.pos.z,'Захист пробито','hurt'); sfx.block(); G.shake=Math.max(G.shake,0.5); }
    else { const cost=dmg*(heavy?1.5:0.95)*STANCE[P.stance].blockCost*(arrow?0.5:1);
      if(dSpend(cost*(stag?1.4:1))){ res='block'; chipD=chip?Math.round(dmg*0.25):0; dmg=0; if(stag){ P.kb.x-=Math.sin(a)*3; P.kb.z-=Math.cos(a)*3; } const sx=P.pos.x+Math.sin(P.heading)*0.6, sz=P.pos.z+Math.cos(P.heading)*0.6; sparkBurst(sx,P.pos.y+1.3,sz,8,0.9,0.9,1,3); sfx.block(); floatText(P.pos.x,P.pos.y+3,P.pos.z,'Блок','block'); P.pos.x-=Math.sin(a)*0.3; P.pos.z-=Math.cos(a)*0.3; P.shieldKick=1; }
      else { P.block=false; P.guardT=0.6; dmg*=0.7; floatText(P.pos.x,P.pos.y+3,P.pos.z,'Щит не втримав','hurt'); } } }
  if(res==='hit'){ if(!arrow&&rel>2.3){ dmg*=1.4; floatText(P.pos.x,P.pos.y+3.5,P.pos.z,'Удар у спину','hurt'); }
    if(P.stance===2&&front) dmg*=0.85; dmg=Math.max(1,Math.round(dmg));
    const blk=P.block; if(front) P.block=false; FEAT.react&&FEAT.react(P,fx,fz,heavy?1:0.55);
    const ok=hurtPlayer(dmg,0,fx,fz,{net:true}); P.block=blk&&!front; if(ok&&!P.dead) P.iframes=Math.min(P.iframes,0.1);
    if(!ok) res='dodge'; else if(P.dead){ res='kill'; NET.killer={peer:att.net.peer,n:att.net.n}; }
    else if(stag){ P.hitStun=Math.max(P.hitStun||0,0.7); P.strikeT=-1; P.charging=false; P.art=null; P.kb.x-=Math.sin(a)*5; P.kb.z-=Math.cos(a)*5; floatText(P.pos.x,P.pos.y+3.4,P.pos.z,'Збили з ніг!','hurt'); if(P.h.skel) clipOn(P.h,'RecieveHit_Attacking',{ts:0.8,dur:0.75}); } }
  if(res==='block'&&chipD>0){ P.hp=Math.max(1,P.hp-chipD); P.flash=0.6; floatText(P.pos.x,P.pos.y+3.4,P.pos.z,'Крізь щит −'+chipD,'hurt'); dmg=chipD; }
  if(res==='block'){ netSpirit(7); edgeFlash('rgba(170,200,255,.6)',0.35); } else if(res==='dodge'){ netSpirit(10); edgeFlash('rgba(255,255,255,.35)',0.25); }
  NET.rs.push({a:[++NET.rsId,att.net.peer,res,Math.round(dmg)],t:G.clock}); NET.dirty=true; }
function netResult(victim,r){ // r=[id,attacker,result,dmg]
  const res=String(r[2]), d=+r[3]||0, mine=r[1]===NET.me, e=victim;
  if(FIST.on&&mine){ if(res==='hit'||res==='kill') fistThud(e,d>=10); if(res==='kill'){ banner('Нокаут!','Ти поклав '+(e.net.n||'суперника'),2.6); setTimeout(()=>{ if(FIST.on){ fistReset(); toast('Новий бій'); } },3000); } }
  if(res==='hit'||res==='kill'){ e.flash=1; if(e.h&&!e.dead) clipOn(e.h,'RecieveHit',{ts:1.6,dur:0.36,fade:0.05}); sparkBurst(e.pos.x,e.pos.y+1.5,e.pos.z,10,0.9,0.15,0.1,3); if(nearCam(e)) sfx.hit();
    if(mine){ floatText(e.pos.x,e.pos.y+2.8,e.pos.z,String(d),d>=24?'heavy':''); try{ FEAT.onDeal(d); }catch(err){} netSpirit(4); if(res==='kill'){ G.slow=Math.max(G.slow,0.5); netSpirit(20); }
      if(e.net.intr&&G.clock-e.net.intr<1.5){ e.net.intr=0; floatText(e.pos.x,e.pos.y+3.4,e.pos.z,'Перервав удар!','info'); netSpirit(6); } } }
  else if(res==='block'){ if(mine) netSpirit(3); sparkBurst(e.pos.x+Math.sin(e.facing)*0.6,e.pos.y+1.3,e.pos.z+Math.cos(e.facing)*0.6,8,0.9,0.9,1,3); if(nearCam(e)) sfx.block(); if(mine) floatText(e.pos.x,e.pos.y+2.8,e.pos.z,'Блок','block'); }
  else if(res==='dodge'){ if(mine) floatText(e.pos.x,e.pos.y+2.8,e.pos.z,'Ухилився','block'); }
  else if(res==='parry'){ sparkBurst(e.pos.x+Math.sin(e.facing)*0.7,e.pos.y+1.4,e.pos.z+Math.cos(e.facing)*0.7,16,1,0.85,0.4,5);
    if(mine&&!P.dead){ P.strikeT=-1; P.charging=false; P.hitStun=Math.max(P.hitStun||0,0.9); P.fst=Math.max(0,P.fst-15); G.shake=Math.max(G.shake,0.4); tone('square',700,300,0.15,0.1);
      floatText(P.pos.x,P.pos.y+3.2,P.pos.z,'Тебе парирували!','hurt'); clipOn(P.h,'RecieveHit_Attacking',{ts:0.7,dur:0.9}); } } }

// ---------- arrows other players shot: seen, not judged (the shooter judges them) ----------
const NARROWS=[];
function netVisArrow(x,y,z,vx,vy,vz,grav){ if(NARROWS.length>30) return; if(Math.hypot(x-NETA.x,z-NETA.z)>NETA.R+12) return;
  const g=new T3.Group(); g.add(new T3.Mesh(arrowGeoS,arrowMats.enemy)); g.add(new T3.Mesh(arrowGeoT,arrowMats.tip)); g.position.set(x,y,z); g.lookAt(x+vx,y+vy,z+vz); scene.add(g);
  NARROWS.push({g,vx:clamp(vx,-60,60),vy:clamp(vy,-60,60),vz:clamp(vz,-60,60),grav,life:2.6,stuck:-1}); if(Math.hypot(x-camera.position.x,z-camera.position.z)<35) sfx.bow(0.6); }
function updNArrows(dt){ for(let i=NARROWS.length-1;i>=0;i--){ const a=NARROWS[i], p=a.g.position;
    if(a.stuck>=0){ a.stuck+=dt; if(a.stuck>4){ scene.remove(a.g); NARROWS.splice(i,1); } continue; }
    a.life-=dt; if(a.grav) a.vy-=3.2*dt; p.x+=a.vx*dt; p.y+=a.vy*dt; p.z+=a.vz*dt; a.g.lookAt(p.x+a.vx,p.y+a.vy,p.z+a.vz);
    const gy=groundH(p.x,p.z)+0.05; if(p.y<gy||a.life<=0){ p.y=Math.max(p.y,gy); a.stuck=0; } } }

// ---------- the practice dummy, for when nobody else is in the ring ----------
function netDummy(){ if(NET.dummy) return; const x=NETA.x+NETA.R*0.62, z=NETA.z;
  const e=mkEnt('net',x,z,-Math.PI/2,{hostile:true,hp:150,look:{tunic:'#c9b07a',pants:'#a8905a',skin:'#c9b07a',hat:'wrap',hatC:'#b89a5a',belt:'#6a4426',noAkinak:true}});
  e.dummy=true; e.net={peer:'dummy',n:'Опудало'}; e.who='Опудало'; e.hurtShown=false; e.radius=0.6;
  const post=new T3.Mesh(new T3.CylinderGeometry(0.06,0.07,1.2,6),mat('#5a3e26')); post.position.set(x,groundH(x,z)+0.6,z); scene.add(post);
  const tag=document.createElement('div'); tag.className='netTag dummy'; tag.innerHTML='<b>Опудало</b><i><u></u></i>'; fxLayer.appendChild(tag); e.tag=tag; NET.dummy=e; }

// per-frame update of a remote figure (called from updateEnt)
NET.updAvatar=function(e,dt){ const h=e.h, p=basePose(); e.flash=Math.max(0,(e.flash||0)-dt*6);
  if(e.dummy){ e.hp=Math.min(e.maxHp,e.hp+dt*6); p.aLz=1.25; p.aRz=-1.25; p.aLx=-0.1; p.aRx=-0.1; e.pos.y=floorAt(e.pos.x,e.pos.z); applyPose(h,p,dt); setFlash(h,e.flash,true); e.root.position.copy(e.pos); e.root.rotation.y=e.facing; return; }
  const N=e.net, age=Math.min(0.25,(performance.now()-N.at)/1000), f=N.f|0;
  const tx=N.tx+N.vx*age, tz=N.tz+N.vz*age, ox=e.pos.x, oz=e.pos.z;
  if(Math.hypot(tx-e.pos.x,tz-e.pos.z)>6){ e.pos.x=tx; e.pos.z=tz; } else { const k=1-Math.exp(-14*dt); e.pos.x=lerp(e.pos.x,tx,k); e.pos.z=lerp(e.pos.z,tz,k); }
  const fy=floorAt(e.pos.x,e.pos.z); e.pos.y=f&8?Math.max(fy,lerp(e.pos.y,N.ty,1-Math.exp(-14*dt))):fy;
  e.facing=e.facing+angDiff(e.facing,N.h)*(1-Math.exp(-16*dt));
  const sp=Math.hypot(e.pos.x-ox,e.pos.z-oz)/Math.max(dt,1e-3); N.sp=lerp(N.sp||0,sp,1-Math.exp(-10*dt));
  h.stance=!!(f&(1|2|128));
  if(e.dead){ p.bx=-1.5; }
  else { if(N.sp>0.35){ e.phase+=dt*N.sp*2.4; walkInto(p,e.phase,N.sp>4.5?1.3:clamp(N.sp/3,0.45,1.12)); if(SKEL){ const mv=Math.atan2(e.pos.x-ox,e.pos.z-oz); h.walkDir=Math.abs(angDiff(e.facing,mv))>2.2?-1:1; } }
    if(f&1){ p.aLx=-1.5; p.aLz=-0.15; p.uy=0.12; p.ux=0.1; p.by=-0.06; p.aRx=-0.9; }
    if(f&2){ p.aRx=-2.6; p.aRz=-0.3; p.uy=-0.45; }
    if(f&4){ p.aLx=-1.57; p.aRx=-1.45; p.aRz=0.35; }
    if(f&8){ p.walk=0; p.lL=-1.0; p.lR=-0.6; p.aLx=-1.2; p.aRx=-1.0; } }
  if(N.fm&&!e.dead){ N.mv=null; fistAvatarPose(e,p,dt); }
  if(N.mv&&!e.dead){ const mv=N.mv, M=mv.M; mv.t+=dt; const k=mv.t/mv.dur;
    if(k>=1) N.mv=null;
    else { const hk=M.hk||HITF[M.clip]||0.42;
      if(M.pulses){ const seg=1/M.pulses, i=Math.floor(k/seg), kk=(k-i*seg)/seg; applyDir(p,i%2?'l':'r',swingV(kk,0.45)); }
      else { if(!e.h.real||!MODELS.fight) applyDir(p,M.dir,swingV(k,hk)); }
      if(M.spin){ const u=clamp((k-hk*0.5)/(1-hk*0.5),0,1); AD(p,'bry',-TAU*(1-Math.pow(1-u,2))); }
      if(M.low) AD(p,'by',-0.14*Math.sin(k*Math.PI)); } }
  else if(e.dead) N.mv=null;
  if(N.bow){ const bowOut=!!(f&64); N.bow.visible=bowOut; if(N.wR) N.wR.visible=!bowOut; }
  applyPose(h,p,dt); setFlash(h,e.flash,!e.dead&&e.flash>0.5);
  e.root.position.copy(e.pos); e.root.rotation.y=e.facing; e.root.visible=true;
  if(e.sring){ e.sring.visible=!e.dead; e.sring.position.set(e.pos.x,floorAt(e.pos.x,e.pos.z)+0.07,e.pos.z); }
  // bodies don't pass through each other
  if(!e.dead&&!P.dead&&!P.mounted){ const dx=P.pos.x-e.pos.x, dz=P.pos.z-e.pos.z, d=Math.hypot(dx,dz); if(d<1.0&&d>0.001){ P.pos.x+=dx/d*(1.0-d); P.pos.z+=dz/d*(1.0-d); } } };

// ---------- my state, sent to everyone in the ring ----------
function netFlags(){ let f=0; if(P.block) f|=1; if(P.charging&&P.chargeT>0.12) f|=2; if(P.drawing) f|=4; if(P.air) f|=8; if(P.dead||NET.respawnT>0) f|=16;
  if(G.state!=='play'||document.hidden) f|=32; if(P.archer||P.drawing||P.shootPose>0) f|=64; if(P.lock) f|=128; return f; }
function netSend(force){ const A=NET.arena; if(!A) return; const now=G.clock;
  for(const L of [NET.hs,NET.rs,NET.ar]){ while(L.length&&(now-L[0].t>2.5||L.length>8)) L.shift(); }
  const st={v:1,n:NET.name,c:NET.color,w:NET.lo,sn:P.stance|0,fm:NET.fistState?1:0,fh:NET.fistState||undefined,p:[r2(P.pos.x),r2(P.pos.y),r2(P.pos.z),r2(P.heading),r1(clamp(P.vx||0,-14,14)),r1(clamp(P.vz||0,-14,14))],f:netFlags(),hp:Math.max(0,Math.round(P.hp)),k:NET.kills,d:NET.deaths,
    s:NET.strike,dg:NET.dodgeSeq,hs:NET.hs.map(x=>x.a),rs:NET.rs.map(x=>x.a),ar:NET.ar.map(x=>x.a),ko:NET.ko};
  A.presence(st).catch(()=>{}); NET.dirty=false; }
function netWatchMe(){ // notice my own strikes and rolls so the others can see them
  if(P.strikeT>=0&&!P.art&&(NET.lastT<0||P.strikeT<NET.lastT)){ const nm=P.h.clip&&P.h.clip.name; const i=Math.max(0,NET_CLIPN.indexOf(nm)); NET.strike=[++NET.strikeSeq,i,r2(P.strikeDur||0.46),P.heavyNow?1:0,P.move?P.move.id:'']; NET.dirty=true; }
  NET.lastT=P.strikeT;
  if(P.bashT>0&&!NET.bashOn){ NET.bashOn=true; NET.strike=[++NET.strikeSeq,2,0.62,0,'bash']; NET.dirty=true; } if(!(P.bashT>0)) NET.bashOn=false;
  if(P.art&&!NET.artOn){ NET.artOn=true; NET.strike=[++NET.strikeSeq,1,r2(P.art.dur),1,'art_'+P.art.k]; NET.dirty=true; } if(!P.art) NET.artOn=false;
  if(spPulseT>0){ spPulseT-=1/60; spEl.style.filter='brightness('+(1+spPulseT*2).toFixed(2)+') drop-shadow(0 0 6px #f2c65c)'; } else if(spEl.style.filter) spEl.style.filter='';
  if(P.dodgeAt&&P.dodgeAt!==NET.lastDodge){ NET.lastDodge=P.dodgeAt; NET.dodgeSeq++; NET.dirty=true; }
  if(P.dead&&!NET.wasDead){ NET.wasDead=true; NET.deaths++; NET.koSeq++; const k=NET.killer; NET.ko=[NET.koSeq,k?k.peer:null,k?k.n:'']; NET.respawnT=4.5; NET.dirty=true;
    netOverlay(true,(k?'Тебе здолав '+k.n:'Ти впав')); NET.killer=null; } }
function netRespawn(){ const s=NETA_SPAWN(); P.spirit=Math.floor((P.spirit||0)*0.5); P.art=null; P.move=null; P.bashT=0; P.qsT=0; if(P.kb) P.kb.set(0,0,0); P.dead=false; P.deadT=0; P.hp=100; P.fst=100; P.exh=false; P.flask=P.flaskMax; P.rally=0; P.iframes=2; P.block=false; P.charging=false; P.strikeT=-1; P.hitStun=0; P.guardT=0; P.dodgeT=0; P.lock=null;
  P.pos.set(s.x,floorAt(s.x,s.z),s.z); P.heading=Math.atan2(NETA.x-s.x,NETA.z-s.z); CAM.yaw=P.heading; P.speed=0; P.jv=0; clipOff(P.h); NET.wasDead=false; NET.respawnT=0; netOverlay(false); NET.dirty=true;
  for(let i=0;i<14;i++) smoke.emit(P.pos.x+rand(-0.6,0.6),P.pos.y+0.2,P.pos.z+rand(-0.6,0.6),rand(-1,1),rand(0.4,1.4),rand(-1,1),rand(0.5,1),0.85,0.75,0.55,0); }
function netReadPeers(){ const A=NET.arena; if(!A) return; let list; try{ list=A.peers(); }catch(err){ return; } const seen=new Set();
  for(const pr of list){ if(pr.sameTab){ if(NET.me!==pr.peer){ NET.me=pr.peer; } continue; } if(pr.kind!=='viewer') continue; const st=pr.presence; if(!st||st.v!==1||!Array.isArray(st.p)) continue;
    seen.add(pr.peer); let e=NET.av.get(pr.peer); if(!e){ e=mkAvatar(pr.peer,st); NET.av.set(pr.peer,e); toast(netPeerName(st)+' вийшов на арену'); }
    if(st!==e.net.last){ e.net.last=st; try{ netState(e,st); }catch(err){ console.warn('net state',err); } } }
  for(const [peer,e] of NET.av){ if(!seen.has(peer)){ toast((e.net.n||'Суперник')+' покинув арену',true); dropAvatar(e); NET.av.delete(peer); } } }

// ---------- interface: the lobby, the scoreboard, the death overlay ----------
const netCss=document.createElement('style'); netCss.textContent=
  '.net-on .will,.net-on .army,.net-on #objOpt,.net-on .bar.fr,.net-on .lbl:has(+ .bar.fr){display:none!important}'
 +'.netTag{position:absolute;transform:translate(-50%,-100%);pointer-events:none;text-align:center;white-space:nowrap;font:700 13px/1.2 "Alegreya Sans",system-ui,sans-serif;color:#f6e2b0;text-shadow:0 1px 3px #000,0 0 6px rgba(0,0,0,.8)}'
 +'.netTag s{display:block;text-decoration:none;font:600 10px/1.2 system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;margin-top:1px}'
 +'.netTag i{display:block;width:56px;height:5px;margin:3px auto 0;background:rgba(0,0,0,.55);border:1px solid rgba(255,230,180,.25)}.netTag u{display:block;height:100%;background:linear-gradient(90deg,#7a1a14,#d84a32);transform-origin:left center;text-decoration:none}'
 +'.netTag.afk{opacity:.55}.netTag.dummy{color:#d9c79a;font-weight:600}'
 +'#netBoard{box-sizing:border-box;width:100%;pointer-events:none;background:rgba(20,15,22,.74);border-left:2px solid #c03b2b;padding:6px 12px 7px;font:600 13px/1.45 "Alegreya Sans",system-ui,sans-serif;color:#f2e8d5}'
 +'#netBoard .hd{font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#f2c65c;display:flex;justify-content:space-between;gap:14px}#netBoard .row{display:flex;gap:10px;justify-content:space-between}#netBoard .row b{font-weight:600}#netBoard .row.me b{color:#f2c65c}#netBoard .row span{font-variant-numeric:tabular-nums;color:#c4b293}'
 +'#netBoard .sw{display:inline-block;width:9px;height:9px;margin-right:6px;border-radius:2px;vertical-align:0}'
 +'#netOver{position:fixed;inset:0;z-index:8;display:flex;align-items:center;justify-content:center;pointer-events:none;background:radial-gradient(ellipse at center,rgba(40,8,6,.35),rgba(20,4,3,.75));opacity:0;transition:opacity .5s;text-align:center;color:#f2e8d5}'
 +'#netOver.on{opacity:1}#netOver b{display:block;font:400 clamp(26px,5vw,46px)/1.1 "Ruslan Display",Georgia,serif;letter-spacing:.05em;text-shadow:0 3px 14px #000}#netOver span{display:block;margin-top:8px;font:600 15px "Alegreya Sans",system-ui;letter-spacing:.18em;text-transform:uppercase;color:#f2c65c}'
 +'#arena .weaps{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}#arena .weaps button{text-align:left;background:rgba(20,15,22,.74);border:1px solid rgba(242,198,92,.3);padding:10px 12px;display:grid;gap:3px}#arena .weaps button b{font-size:16px}#arena .weaps button small{color:#c4b293;font-size:13px;line-height:1.3}'
 +'#arena .weaps button[aria-pressed=true]{border-color:#f2c65c;background:rgba(90,60,14,.55);box-shadow:inset 0 0 0 1px #f2c65c}'
 +'#arena{align-items:flex-start}#arena>*{margin-block:auto}#arena .row{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center}#arena label.nm{display:flex;gap:10px;align-items:center;font-size:15px;color:#c4b293}#arena input{font:inherit;font-size:16px;color:#f2e8d5;background:rgba(0,0,0,.35);border:1px solid rgba(242,198,92,.35);padding:7px 10px;width:min(240px,60vw)}'
 +'#arena .cols{display:flex;gap:8px}#arena .cols button{width:30px;height:30px;border:2px solid rgba(255,255,255,.2);border-radius:50%}#arena .cols button[aria-pressed=true]{border-color:#f2c65c;box-shadow:0 0 0 2px rgba(242,198,92,.4)}'
 +'#arena .moves{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:4px 18px;font-size:14px;padding:10px 0;border-top:1px solid rgba(242,198,92,.3);border-bottom:1px solid rgba(242,198,92,.3)}#arena .moves .mh{grid-column:1/-1;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#f2c65c}#arena .moves div{display:flex;gap:6px;align-items:baseline;flex-wrap:wrap;min-width:0}#arena .moves span{color:#c4b293}'
 +'#arena .st{font-size:15px;color:#c4b293;border-left:2px solid #f2c65c;padding-left:12px}#arena .st b{color:#f2e8d5}#netPill{position:fixed;right:16px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:6;pointer-events:none;font:600 12px "Alegreya Sans",system-ui;color:#c4b293;background:rgba(20,15,22,.6);padding:3px 9px;letter-spacing:.06em}';
document.head.appendChild(netCss);
const netBoard=document.createElement('div'); netBoard.id='netBoard'; netBoard.hidden=true; { const rt=document.querySelector('#hud .right'), ob=rt&&rt.querySelector('.objective'); if(ob) ob.after(netBoard); else document.body.appendChild(netBoard); }
const netPill=document.createElement('div'); netPill.id='netPill'; netPill.hidden=true; document.body.appendChild(netPill);
const netOverEl=document.createElement('div'); netOverEl.id='netOver'; netOverEl.innerHTML='<div><b></b><span></span></div>'; document.body.appendChild(netOverEl);
function netOverlay(on,txt){ netOverEl.classList.toggle('on',!!on); if(on){ netOverEl.querySelector('b').textContent=txt||''; } }
const arenaScr=document.createElement('section'); arenaScr.id='arena'; arenaScr.className='screen'; arenaScr.hidden=true;
arenaScr.innerHTML='<div class="panel"><div class="eyebrow">Онлайн · ті, хто грає зараз</div><h2>Арена степу</h2>'
 +'<p>Вийди в коло проти інших гравців, які саме зараз відкрили гру. Обери зброю, ім\'я та колір плаща.</p>'
 +'<div class="st" data-st>Підключення…</div>'
 +'<div class="row"><label class="nm">Ім\'я <input data-name maxlength="18" autocomplete="off" spellcheck="false"></label><div class="cols" data-cols></div></div>'
 +'<div class="weaps" data-weaps></div>'
 +'<div class="actions"><button class="btn" type="button" data-go>До бою</button><button class="btn ghost" type="button" data-spar title="Без навчання: наставник б\'ється одразу">Одразу спаринг</button><button class="btn ghost" type="button" data-back>Назад</button></div>'
 +'<div class="moves fmoves"><div class="mh">Без зброї · кулачний бій, близький до боксу</div>'
 +'<div><kbd>A</kbd> / <kbd>D</kbd><span>вперед і назад по лінії бою, обличчям до суперника; двічі — ривок</span></div>'+'<div><kbd>W</kbd> / <kbd>S</kbd><span>обхід: крок з лінії вглиб або до себе — прямі удари проходять повз, хуки й ноги ловлять</span></div>'
 +'<div><kbd>ЛКМ</kbd> / <kbd>ПКМ</kbd><span>джеб / крос</span></div>'
 +'<div><kbd>Q</kbd>+удар · <kbd>E</kbd>+удар<span>хук · аперкот</span></div>'
 +'<div><kbd>C</kbd>+удар<span>по корпусу: забирає сили</span></div>'
 +'<div><kbd>Shift</kbd>+удар<span>силовий: повільніший, дорожчий, сильніший</span></div>'
 +'<div><kbd>ЛКМ</kbd> → <kbd>ПКМ</kbd><span>серія: друга рука летить, щойно влучила перша — швидше й сильніше</span></div>'
 +'<div><kbd>Пробіл</kbd> · <kbd>C</kbd>+<kbd>Пробіл</kbd><span>блок голови · блок корпусу; вчасний блок відкриває контратаку</span></div>'
 +'<div><kbd>X</kbd> (+<kbd>A</kbd>/<kbd>D</kbd>)<span>нирок: ухил від удару в голову, контратака сильніша</span></div>'
 
 +'<div class="mh">Голова й корпус мають окремі шкали. Удари в корпус забирають сили й повільно відновлюються; потрясіння голови плюс сильний удар — нокаут. Удар, що не дістає, пролітає повз: відходь — і суперник промахнеться.</div>'
 +'<div class="moves wmoves"><div class="mh">Стійки · клавіші 1, 2, 3 або V</div>'
 +'<div><kbd>1</kbd> Рівновага<span>серія з фінішем, найкраще відновлення сил</span></div>'
 +'<div><kbd>2</kbd> Натиск<span>швидкі удари; частина шкоди проходить крізь щит; удари дорожчі, парирувати важче</span></div>'
 +'<div><kbd>3</kbd> Оборона<span>удари з-за щита: на початку замаху щит сам ловить удар спереду; шире вікно парирування, менше шкоди</span></div>'
 +'<div><kbd>1/2/3</kbd> посеред серії<span>серія триває в новій стійці: +15% шкоди й Дух</span></div>'
 +'<div class="mh">Прийоми</div>'
 +'<div><kbd>ЛКМ</kbd> ×3–4<span>серія зі своїм фінішем для кожної зброї</span></div>'
 +'<div><kbd>затисни ЛКМ</kbd><span>важкий удар; довше — нищівний, пробиває блок</span></div>'
 +'<div><kbd>S</kbd>+<kbd>ЛКМ</kbd><span>відскок з ударом</span></div>'
 +'<div><kbd>A</kbd>/<kbd>D</kbd>+<kbd>ЛКМ</kbd><span>обхід збоку з ударом</span></div>'
 +'<div><kbd>C</kbd>, тоді <kbd>ЛКМ</kbd><span>удар з перекату по ногах</span></div>'
 +'<div><kbd>Shift</kbd>+<kbd>ЛКМ</kbd><span>удар з розбігу</span></div>'
 +'<div><kbd>Пробіл</kbd>, тоді <kbd>ЛКМ</kbd><span>удар у стрибку; стрибок рятує від підсічки</span></div>'
 +'<div><kbd>ПКМ</kbd>+<kbd>ЛКМ</kbd><span>швидкий удар з-за щита, не опускаючи його</span></div>'
 +'<div><kbd>ПКМ</kbd> вчасно<span>парирування; потім удар — рипост</span></div>'
 +'<div><kbd>G</kbd><span>удар щитом або поштовх: збиває з ніг, ламає блок</span></div>'
 +'<div><kbd>T</kbd><span>прийом зброї за половину шкали Духу</span></div>'
 +'<div><kbd>затисни ЛКМ</kbd>, тоді <kbd>ПКМ</kbd><span>фінт: скасувати важкий удар і виманити суперника</span></div>'
 +'</div><p class="dim">Бий у ритм: наступний удар серії натискай, коли попередній уже влучив. Натиснув раніше — серія зривається. Дух росте від усього вдалого: влучань, блоків, парирувань, ухилів, перерваних ударів і перемог. Інше: Tab ціль · X кумис · Q лук.</p>'
 +'<p class="dim" data-pc hidden>Арена розрахована на комп\'ютер із клавіатурою й мишею.</p></div>';
document.body.appendChild(arenaScr); screens.arena=arenaScr;
{ const wb=arenaScr.querySelector('[data-weaps]'); for(const k in NET_LO){ const b=document.createElement('button'); b.type='button'; b.dataset.w=k; b.innerHTML='<b></b><small></small>'; b.querySelector('b').textContent=NET_LO[k].name; b.querySelector('small').textContent=NET_LO[k].sub; b.addEventListener('click',()=>{ NET.lo=k; lobbyRender(); }); wb.appendChild(b); }
  const cb=arenaScr.querySelector('[data-cols]'); for(const c of NET_COLS){ const b=document.createElement('button'); b.type='button'; b.style.background=c; b.dataset.c=c; b.setAttribute('aria-label','Колір '+c); b.addEventListener('click',()=>{ NET.color=c; lobbyRender(); }); cb.appendChild(b); }
  const ni=arenaScr.querySelector('[data-name]'); ni.value=NET.name; ni.addEventListener('input',()=>{ NET.name=ni.value.replace(/[\u0000-\u001f]/g,'').slice(0,18); });
  ni.addEventListener('keydown',e=>e.stopPropagation()); ni.addEventListener('keyup',e=>e.stopPropagation());
  arenaScr.querySelector('[data-back]').addEventListener('click',()=>{ showOnly('title'); });
  arenaScr.querySelector('[data-go]').addEventListener('click',netGo);
  arenaScr.querySelector('[data-spar]').addEventListener('click',()=>{ try{ localStorage.setItem(NET.lo==='fist'?'volya_tut_f':'volya_tut_w','1'); }catch(err){} netGo(); }); }
function arenaCount(){ const R=NET.room; if(!R) return {all:0,arena:0}; let all=0,ar=0; try{ for(const p of R.peers()){ if(p.sameTab||p.kind!=='viewer') continue; all++; if(p.presence&&p.presence.m==='arena') ar++; } }catch(err){} return {all,arena:ar}; }
function lobbyRender(){ { const pc=arenaScr.querySelector('[data-pc]'); if(pc) pc.hidden=!isTouch; const fm=arenaScr.querySelector('.fmoves'), wm=arenaScr.querySelector('.wmoves'); if(fm&&wm){ fm.hidden=NET.lo!=='fist'; wm.hidden=NET.lo==='fist'; } } for(const b of arenaScr.querySelectorAll('[data-w]')) b.setAttribute('aria-pressed',String(b.dataset.w===NET.lo)); for(const b of arenaScr.querySelectorAll('[data-c]')) b.setAttribute('aria-pressed',String(b.dataset.c===NET.color));
  const st=arenaScr.querySelector('[data-st]'), c=arenaCount();
  if(NET.status==='ready'){ st.innerHTML=''; const t=document.createElement('span'); t.textContent=c.arena?('Зараз в арені: '):'В арені поки нікого. '; st.appendChild(t);
    if(c.arena){ const b=document.createElement('b'); b.textContent=String(c.arena); st.appendChild(b); }
    st.appendChild(document.createTextNode(c.all?(' · у грі всього: '+c.all+'. '):' Відкрий гру ще в когось (поділись посиланням), і він з\'явиться тут. ')); }
  else if(NET.status==='connecting') st.textContent='Підключення до інших гравців…';
  else st.textContent='Онлайн тут недоступний: відкрий гру на claude.ai, увійшовши в обліковий запис. Поки можна потренуватися з опудалом.';
  arenaScr.querySelector('[data-go]').textContent=NET.status==='ready'?'До бою':'Тренування'; updateTitleBtn(); }
let titleBtn=null;
{ const box=document.querySelector('#title .actions'); if(box){ titleBtn=document.createElement('button'); titleBtn.className='btn'; titleBtn.type='button'; titleBtn.textContent='Онлайн-арена'; titleBtn.style.background='#7a5410';
    titleBtn.addEventListener('click',()=>{ netConnect(); showOnly('arena'); lobbyRender(); }); const sb=document.querySelector('#startBtn'); box.insertBefore(titleBtn,sb&&sb.nextSibling); } }
function updateTitleBtn(){ if(!titleBtn) return; const c=arenaCount(); titleBtn.textContent='Онлайн-арена'+(c.arena?' · '+c.arena+' в бою':''); }
function netConnect(){ if(NET.status!=='idle') return; NET.status='connecting';
  const C=window.claude; if(!C||typeof C.use!=='function'){ NET.status='none'; lobbyRender(); return; }
  C.use('room').then(r=>{ if(!r){ NET.status='none'; lobbyRender(); return; } NET.room=r; NET.status='ready';
    try{ r.onPeers(()=>{ if(!arenaScr.hidden||G.state==='title') lobbyRender(); },()=>{ NET.status='none'; lobbyRender(); }); }catch(err){}
    r.presence({m:G.state==='title'?'title':NET.on?'arena':'story'}).catch(()=>{}); lobbyRender(); }).catch(()=>{ NET.status='none'; lobbyRender(); }); }
setTimeout(()=>netConnect(),1500);
try{ if(sessionStorage.getItem('volya_rejoin')){ sessionStorage.removeItem('volya_rejoin'); setTimeout(()=>{ if(G.state==='title'){ netConnect(); showOnly('arena'); lobbyRender(); } },600); } }catch(err){}
{ const sb=document.querySelector('#startBtn'); if(sb) sb.addEventListener('click',()=>{ if(NET.room&&!NET.on) NET.room.presence({m:'story'}).catch(()=>{}); }); }
const netClean=t=>String(t||'').replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff\ue000-\uf8ff]/g,'').slice(0,18);
function netGo(){ if(NET.on) return; NET.name=netClean(NET.name).trim()||'Воїн'; try{ localStorage.setItem('volya_net',JSON.stringify({n:NET.name,c:NET.color,w:NET.lo})); }catch(err){}
  lockMouse(); ac(); if(AC&&AC.state==='suspended') AC.resume(); startWind(); musicInit();
  const go=()=>{ enterArena(); };
  if(NET.room){ arenaScr.querySelector('[data-st]').textContent='Виходимо на арену…'; NET.room.join(NET.lo==='fist'?'volya-fist':'volya-arena').then(a=>{ NET.arena=a; NET.conn=a.connected();
      try{ a.onConnection(c=>{ NET.conn=c; NET.dirty=true; },()=>{ NET.conn=false; }); }catch(err){}
      try{ a.onPeers(()=>{},err=>{ toast('Зв\'язок з ареною втрачено',true); }); }catch(err){}
      NET.room.presence({m:'arena',n:NET.name}).catch(()=>{}); go(); }).catch(err=>{ toast('Не вдалося зайти на арену: '+((err&&err.code)||'помилка')+'. Тренування офлайн',true); go(); }); }
  else go(); }
function enterArena(){ started=true; NET.on=true; window.__volyaArena=true; document.body.classList.add('net-on');
  const L=NET_LO[NET.lo]; G.phase='arena'; G.talk=null; G.cine=null; buildNetArena(); netDummy();
  G.state='play'; showOnly(null); hud.hidden=false; $('#touch').hidden=!isTouch; const kh=$('#keyhint'); kh.hidden=isTouch;
  kh.innerHTML='<span><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd>стійка</span><span><kbd>ЛКМ</kbd>серія, затисни: важкий</span><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>+ЛКМ крок обирає удар</span><span><kbd>ПКМ</kbd>блок / парирування</span><span><kbd>C</kbd>ухил</span><span><kbd>G</kbd>'+(L.bow?'поштовх':'щит')+'</span><span><kbd>T</kbd>прийом</span><span><kbd>Esc</kbd>меню</span>'+(L.bow?'<span><kbd>Q</kbd>лук / клинок</span>':'');
  P.weapon=L.w; P.archer=!!L.bow&&!isTouch; if(ui.archerTag) ui.archerTag.hidden=!P.archer; showWeapon();
  G.dayT=(0.3+((Date.now()/1000)%DAY_LEN)/DAY_LEN*0.45)%1; TOD.cur=G.dayT;
  setObjective(NET.arena?'Онлайн-арена: перемагає той, хто встоїть':'Офлайн-тренування з опудалом',null);
  netRespawn(); P.iframes=1;
  netBoard.hidden=false; netPill.hidden=false; banner('Арена степу',NET.arena?'Tab: обрати суперника. Ніхто не втрутиться':'Інших гравців немає: тренуйся з опудалом',3.2);
  canvas.focus(); netSend(true); }
function netBoardRender(){ const rows=[{n:NET.name,k:NET.kills,d:NET.deaths,c:NET.color,me:true}]; for(const e of NET.av.values()) if(!e.dummy) rows.push({n:e.net.n||'Воїн',k:e.net.k||0,d:e.net.d||0,c:e.net.c,afk:!e.hostile});
  rows.sort((a,b)=>b.k-a.k||a.d-b.d); const html=['<div class="hd"><span>Арена</span><span>перемоги · падіння</span></div>'];
  const esc=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
  for(const r of rows.slice(0,8)) html.push('<div class="row'+(r.me?' me':'')+'"><b><i class="sw" style="background:'+(NET_COLS.includes(r.c)?r.c:'#888')+'"></i>'+esc(r.n)+(r.me?' (ти)':'')+(r.afk?' · пауза':'')+'</b><span>'+r.k+' · '+r.d+'</span></div>');
  const h=html.join(''); if(netBoard._h!==h){ netBoard._h=h; netBoard.innerHTML=h; }
  const ps=NET.arena?(NET.conn?'онлайн · суперників: '+[...NET.av.values()].filter(e=>!e.dummy).length:'з\'єднання…'):'офлайн'; if(netPill._t!==ps){ netPill._t=ps; netPill.textContent=ps; } }
function netTags(){ for(const e of ents){ if(!e.net||!e.tag) continue; const s=toScreen(e.pos.x,e.pos.y+2.35,e.pos.z); const on=G.state==='play'&&s.z<1&&s.nx>-1.1&&s.nx<1.1&&s.ny>-1.1&&s.ny<1.1&&Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<45;
    e.tag.hidden=!on; if(!on) continue; e.tag.style.left=s.x+'px'; e.tag.style.top=s.y+'px'; e.tag.lastChild.firstChild.style.transform='scaleX('+clamp(e.hp/(e.maxHp||100),0,1)+')';
    e.tag.classList.toggle('afk',!e.dummy&&!e.hostile); } }

// ---------- hooks into the game ----------
{ const _sa=spawnArrow; spawnArrow=function(owner,x,y,z,dx,dz,speed,dmg,o){ _sa(owner,x,y,z,dx,dz,speed,dmg,o); if(!NET.on||owner!=='player'||(o&&o.mini)) return;
    const v3=!!(o&&o.v3); NET.ar.push({a:[++NET.arId,r2(x),r2(y),r2(z),r2(dx*speed),r2(v3?(o.vy||0):0),r2(dz*speed),v3?1:0],t:G.clock}); NET.dirty=true; }; }
{ const _u=FEAT.update; FEAT.update=function(dt,real){ _u(dt,real); if(!NET.on) return; updNArrows(dt);
    if(P.kb&&(P.kb.x||P.kb.z)){ P.pos.x+=P.kb.x*dt; P.pos.z+=P.kb.z*dt; P.kb.multiplyScalar(Math.exp(-5*dt)); if(Math.abs(P.kb.x)+Math.abs(P.kb.z)<0.05) P.kb.set(0,0,0); }
    const ox=P.pos.x-NETA.x, oz=P.pos.z-NETA.z, ol=Math.hypot(ox,oz), lim=NETA.R-0.5; if(ol>lim){ P.pos.x=NETA.x+ox/ol*lim; P.pos.z=NETA.z+oz/ol*lim; }
    if(P.mounted) dismountHorse(); }; }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); if(!NET.on) return;
    if(G.state==='play') netWatchMe();
    if(NET.respawnT>0){ NET.respawnT-=real; netOverEl.querySelector('span').textContent='Повернення в коло: '+Math.max(1,Math.ceil(NET.respawnT)); if(NET.respawnT<=0&&G.state==='play') netRespawn(); else if(NET.respawnT<=0) NET.respawnT=0.01; }
    netReadPeers();
    NET.sendT-=real; if(NET.sendT<=0||NET.dirty&&NET.sendT<0.03){ NET.sendT=0.05; netSend(); }
    NET.boardT-=real; if(NET.boardT<=0){ NET.boardT=0.25; netBoardRender(); }
    netTags(); stHudTick(); }; }

// HUD in the ring: stance and the step of the series
const stHud=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;left:16px;bottom:88px;pointer-events:none;z-index:6;font:600 12px/1.35 system-ui,sans-serif;color:#efe2c4;text-shadow:0 1px 3px #000;display:none;align-items:center;gap:8px'; document.body.appendChild(d); return d; })();
function stHudTick(){ const on=NET.on&&G.state==='play'&&!P.dead; stHud.style.display=on?'flex':'none'; if(!on) return; const w=curWeapKey(), ch=MODELS.fight&&FLOW[w]?new Array(flowLen()).fill(0):chainFor(w)||[], live=G.clock-(P.lastStrikeEnd||-9)<0.6||P.strikeT>=0, step=live?((P.cmb||0)%Math.max(1,ch.length)):0;
  const html='<span style="color:'+STANCE[P.stance|0].col+';letter-spacing:.12em;text-transform:uppercase">'+STANCE[P.stance|0].name+'</span><span style="opacity:.6">1·2·3</span><span>'+ch.map((id,i)=>'<i style="display:inline-block;width:8px;height:8px;margin-right:3px;border-radius:50%;border:1px solid #f2c65c;background:'+(i<step&&live?'#f2c65c':'transparent')+'"></i>').join('')+'</span>';
  if(stHud._h!==html){ stHud._h=html; stHud.innerHTML=html; } }
document.addEventListener('visibilitychange',()=>{ if(NET.on) netSend(true); });
window.addEventListener('keydown',e=>{ if(!NET.on||G.state!=='play'||e.repeat) return; const m=/^Digit([123])$/.exec(e.code); if(!m) return; const want=+m[1]-1; if(P.stance===want) return; P.stance=(want+2)%3; cycleStance(); NET.dirty=true; });
{ const _pz=pause; pause=function(){ _pz(); if(NET.on){ netSend(true); const b=document.querySelector('#netLeave'); if(b) b.hidden=false; } }; }
{ const box=document.querySelector('#pause .actions'); if(box){ const b=document.createElement('button'); b.id='netLeave'; b.className='btn ghost'; b.type='button'; b.textContent='Вийти з арени'; b.hidden=true; b.addEventListener('click',restartAll); box.appendChild(b); } }

NET.dealHit=netDealHit;

// lost graphics: pause the game; when it comes back, rebuild the frame buffers at the lighter quality
window.__volyaPause=()=>{ if(G.state==='play') pause(); };
window.__volyaRestored=()=>{ try{ if(sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map=null; } applyQuality(Math.max(QUAL.level,CTX_FLOOR)); if(composer){ composer.setSize(W,H); finRes(); } renderer.shadowMap.needsUpdate=true; toast('Графіку відновлено, якість знижено, щоб це не повторилось'); }catch(err){ console.warn('restore',err); } };

// shield bash (or a shove, for the archer) against players in the ring
{ const _bi=bashImpact; bashImpact=function(){ if(!NET.on) return _bi(); let tgt=null,bd=2.9;
    for(const e of ents){ if(!e.net||e.dead||!e.hostile) continue; const d=dP(e.pos); if(d<bd&&Math.abs(angDiff(P.heading,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)))<1.0){ bd=d; tgt=e; } }
    if(!tgt){ noise(0.1,300,150,1,0.05); return; } const e=tgt, ux=(e.pos.x-P.pos.x)/(bd||1), uz=(e.pos.z-P.pos.z)/(bd||1);
    FEAT.impact(P.pos.x+ux*0.7,P.pos.y+1.2,P.pos.z+uz*0.7,NET.lo==='bow'?'dust':'wood',{x:ux,z:uz}); pTone('sine',120,60,0.22,0.12); noise(0.16,220,90,1,0.22); G.shake=Math.max(G.shake,0.4); G.hitstop=0.07;
    floatText(e.pos.x,e.pos.y+3,e.pos.z,NET.lo==='bow'?'Поштовх':'Удар щитом','info');
    if(e.dummy) netDummyHit(e,4,P.pos.x,P.pos.z,{}); else { netDealHit(e,5,P.pos.x,P.pos.z,'player',{bash:true}); netSpirit(5); } }; }
// the archer's art: his akinak art works, but the bow is put away first
{ const _wa=weaponArt; weaponArt=function(){ if(NET.on&&P.archer){ P.archer=false; if(P.drawing){ P.drawing=false; aimLine.visible=false; } if(ui.archerTag) ui.archerTag.hidden=true; } _wa(); }; }

if(SHOTS[SHOT]||SHOT==='tour'){ $('#title').hidden=true; }
if(SHOT==='nightpl'){ buildNight(); G.night=true; TOD.cur=0.97; }
G.checkpoint={x:CAMP.x+3,z:CAMP.z+16};
initContest();
