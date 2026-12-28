/* =====================================================================================================
   REAL SOUND: recordings instead of oscillators. One file holds every one-shot (sfx/bank.mp3 + bank.json),
   five seamless beds (wind, birds, river, rain, fire) follow the place and the weather, and the music follows
   what is going on: the ride, the stealth, the fight. Until a file has loaded, or if it cannot be read,
   the game is silent there: synthesised sounds are gone for good. Sources and licences: CREDITS.txt.
   ===================================================================================================== */
const BANK={buf:null,map:null,shift:0,last:{},pick:{},voices:0,asked:false};
let SPOS=null;                      /* whose sound this is while an entity is being updated; null = the hero's own */
const BGAP={hoof:0.028,st_grass:0.05,fly:0.12,neigh:0.5,snort:0.6,grunt:0.18,death:0.12,horn:2,cow:0.8,sheep:0.4,draw:0.25,splash:0.09};
const near2=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);

function bankLoad(){ if(BANK.asked||!AC) return; BANK.asked=true;
  /* a gentle limiter, so that ten blows at once do not crackle */
  try{ const c=AC.createDynamicsCompressor(); c.threshold.value=-9; c.ratio.value=8; c.attack.value=0.003; c.release.value=0.16; master.disconnect(); master.connect(c); c.connect(AC.destination); }catch(err){}
  Promise.all([fetch('sfx/bank.json').then(r=>r.ok?r.json():Promise.reject(r.status)),fetch('sfx/bank.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(b=>AC.decodeAudioData(b))]).then(([j,b])=>{
    /* decoders pad an mp3 differently: the click at the start shows by how much */
    const d=b.getChannelData(0), n=Math.min(d.length,b.sampleRate*0.45|0); let at=-1; for(let i=0;i<n;i++) if(Math.abs(d[i])>0.35){ at=i/b.sampleRate; break; }
    BANK.shift=at<0?0:at-j.click; BANK.map=j.clips; BANK.buf=b; }).catch(err=>console.warn('sound bank',err));
  for(const k in LOOPS) loopLoad(k); }

/* play a random recording of a group; o: {pos, pan, rate, delay, own}. Returns false when there is no recording to play */
function play(g,vol,o){ if(!AC||!BANK.buf||!BANK.map[g]) return false; if(muted||filmHeard()) return true; o=o||{};
  const now=AC.currentTime, gap=BGAP[g]||0.03; if(now-(BANK.last[g]||-9)<gap) return true;
  const pos=o.pos||(o.own?null:SPOS); let v=vol, pan=o.pan||0, far=0;
  if(pos){ far=near2(pos,P.pos); if(far>95) return true; v*=1/(1+Math.pow(far/11,1.6)); if(far>1.2) pan=panTo(pos.x,pos.z)*Math.min(1,far/5); }
  if(v<0.012||BANK.voices>34) return true; BANK.last[g]=now;
  const L=BANK.map[g]; let i=(Math.random()*L.length)|0; if(i===BANK.pick[g]&&L.length>1) i=(i+1)%L.length; BANK.pick[g]=i;
  const s=AC.createBufferSource(), gn=AC.createGain(); s.buffer=BANK.buf; s.playbackRate.value=(o.rate||1)*rand(0.94,1.06); gn.gain.value=v; let out=gn; s.connect(gn);
  if(far>16){ const f=AC.createBiquadFilter(); f.type='lowpass'; f.frequency.value=Math.max(900,15000*Math.exp(-far/28)); out.connect(f); out=f; }
  if(pan&&AC.createStereoPanner){ const pn=AC.createStereoPanner(); pn.pan.value=clamp(pan,-0.85,0.85); out.connect(pn); out=pn; }
  out.connect(master); BANK.voices++; s.onended=()=>{ BANK.voices--; out.disconnect(); };
  s.start(now+(o.delay||0),Math.max(0,L[i][0]+BANK.shift),L[i][1]); BANK.node={s,gn}; return true; }

/* ---------- the old names now play recordings; the old synthesis stays as the fallback ---------- */
{ const old=Object.assign({},sfx), or=(n,f)=>{ sfx[n]=a=>{ if(!f(a)) old[n](a); }; }; let drawn=null, beat=0;
  or('swing',()=>play('swing',0.75));
  or('hit',()=>play(FIST_ON()?'punch':'flesh',0.95));
  or('block',()=>G.duelOn||D.on?(FIST_ON()?play('punch',0.6):play('clash',0.8)&&play('shield',0.45)):play('shield',0.85));
  or('draw',()=>{ const ok=play('draw',0.7); drawn=ok?BANK.node:null; return ok; });
  or('bow',k=>{ if(drawn){ try{ drawn.gn.gain.setTargetAtTime(0,AC.currentTime,0.015); }catch(err){} drawn=null; } return play('bow',0.75+0.25*(k||0)); });
  or('hurt',()=>play('grunt',0.8)&&play('flesh',0.5));
  or('kill',()=>SOUNDBED.beast?play('thud',0.6):play('death',0.8));
  or('neigh',()=>play('neigh',SOUNDBED.amb?0.22:0.7));
  or('fire',()=>play('ignite',0.8));
  or('horn',()=>play('horn',0.8));
  or('dig',()=>play('leather',0.7));
  /* four beats of a stride: at a gallop three come close together and then the horse flies */
  or('hoof',v=>{ v=clamp(v||0,0,1.2); const i=beat++%4, g=v>0.62; return play('hoof',(0.2+0.4*v)*[0.8,0.85,1.1,0.95][i],{delay:g?[0.07,0.04,0.014,0.006][i]:0,rate:0.96+0.05*(i&1)}); }); }
function FIST_ON(){ const e=D.foe; return !!(typeof FIST!=='undefined'&&FIST.on)||!!(D.on&&e&&e.dcfg&&e.dcfg.weapon==='fists'); }

/* blows, thuds and bowstrings that the older parts make directly out of noise and tones */
{ const _n=noise; noise=function(dur,f0,f1,q,vol){
    if(f0>=600&&f0<=1000&&f1>=1600&&f1<=2600&&dur<=0.19&&play('swing',clamp(vol*3.6,0.2,0.8))) return;
    if(f0<=320&&f1<=180&&vol>=0.1&&play(FIST_ON()?'punch':'thud',clamp(vol*3,0.3,0.9))) return;
    if(f0===2600&&f1===5200){ play('unsheathe',0.6); return; }
    if(f0===3000&&f1===1800&&q===3&&dur>0.2){ play('leather',0.5); return; }
    _n(dur,f0,f1,q,vol); };
  const _t=tone; tone=function(type,f0,f1,dur,vol,delay){
    if(type==='square'&&f1===900&&dur===0.09&&play('smith',0.5)) return;
    if(type==='square'&&f1===600&&dur===0.06&&play('shield',0.35)) return;
    if(type==='triangle'&&(f1===120||f1===140)&&dur<=0.15&&play('bow',0.75)) return;
    if(type==='square'&&((f0===1400&&f1===700)||f0===1750)&&play('clash',0.7)) return;   /* a clean parry */
    _t(type,f0,f1,dur,vol,delay); }; }

/* ---------- everything an entity does is heard from where it stands; its steps and its horse too ---------- */
{ const _u=updateEnt; updateEnt=function(e,dt){ const was=SPOS; SPOS=e.pos; const x=e.pos.x, z=e.pos.z; try{ _u(e,dt); } finally{ SPOS=was; }
    if(!BANK.buf||e.dead||G.state!=='play') return; const mv=Math.hypot(e.pos.x-x,e.pos.z-z); if(mv<0.004||mv>3) return;
    const horse=!!e.H||e.kind==='rider', d=near2(e.pos,P.pos); if(d>(horse?55:15)) return;
    e._walk=(e._walk||0)+mv; if(e._walk<(horse?1.75:1.05)) return; e._walk=0;
    if(horse) play('hoof',0.5,{pos:e.pos}); else stepSound(e.pos,0.55,e.pos); }; }
{ const _d=damageEnt; damageEnt=function(e,dmg,fx,fz,src,proj){ const was=SPOS; SPOS=e.pos; try{ if(proj&&!e.dead) play('arrow',0.6); return _d(e,dmg,fx,fz,src,proj); } finally{ SPOS=was; } }; }
{ const _h=hurtPlayer; hurtPlayer=function(dmg,fear,fx,fz,o){ const was=SPOS; SPOS=null; try{ return _h(dmg,fear,fx,fz,o); } finally{ SPOS=was; } }; }
{ const at=f=>function(w,...a){ const was=SPOS; SPOS=w; try{ return f(w,...a); } finally{ SPOS=was; } }; heatWagon=at(heatWagon); burnWagon=at(burnWagon); }
{ const _g=FEAT.arrowGround; FEAT.arrowGround=function(gp){ play('adirt',0.8,{pos:gp}); _g(gp); };
  const _t=FEAT.arrowTrail; FEAT.arrowTrail=function(p){ _t(p); if(p.owner==='enemy'&&!p.flew&&near2(p.g.position,P.pos)<6){ p.flew=true; play('fly',0.8,{pos:p.g.position}); } }; }

{ const _k=killSaiga; killSaiga=function(s){ SOUNDBED.beast=true; try{ return _k(s); } finally{ SOUNDBED.beast=false; } }; }

/* what the foot falls on */
function stepSound(at,vol,pos){ const w=waterDepth(at.x,at.z); if(w>0.05) return play('splash',vol*0.8,{pos,rate:0.9+0.2*Math.random()});
  if(insideYurt(at,at.y)) return play('st_wood',vol*0.45,{pos}); return play(onSand(at.x,at.z)?'st_sand':'st_grass',vol,{pos}); }
{ const _s=splash; splash=function(pos,n){ _s(pos,n); play('splash',0.35,{own:true}); }; }

/* ---------- the camp and the steppe ---------- */
{ const amb=(n,g,v)=>{ const old=SND[n]; SND[n]=(vol,pn,x)=>{ if(!play(g,v*vol,{pan:pn,own:true})) old(vol,pn,x); }; };
  amb('cow','cow',0.7); amb('moo','cow',0.7); amb('sheep','sheep',0.6); amb('bleat','sheep',0.6); amb('snort','snort',0.7); amb('chop','chop',0.6); amb('thump','thud',0.4); amb('creak','creak',0.7);
  SND.drum=(v,pn)=>{ [0,0.42,0.63,1.05,1.47,1.68].forEach((d,i)=>{ BANK.last.thud=-9; play('thud',(i%3?0.3:0.5)*v,{pan:pn,own:true,delay:d,rate:i%3?0.85:0.62}); }); };
  for(const [n,k] of [['lark','birds'],['crackle','fire']]){ const old=SND[n]; SND[n]=(v,pn,x)=>{ if(!LOOPS[k].src) old(v,pn,x); }; }
  const _f=FEAT.sound; FEAT.sound=function(real){ SOUNDBED.amb=true; try{ _f(real); } finally{ SOUNDBED.amb=false; } }; }
{ const _t=thunder; thunder=function(delay,big){ if(!play('thunder',big?1:0.6,{delay,own:true})) _t(delay,big); };
  const _r=rainSound; rainSound=function(level){ if(LOOPS.rain.src){ if(rainSnd) rainSnd.gain.value=0; SOUNDBED.rain=level; } else _r(level); }; }

/* ---------- seamless beds ---------- */
const SOUNDBED={amb:false,rain:0,t:0,gust:12,snort:8};
const LOOPS={wind:{len:26},birds:{len:21.5},river:{len:22},rain:{len:19},fire:{len:13},hearth:{len:12}};
function loopLoad(k){ const L=LOOPS[k]; fetch('sfx/loop-'+k+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(b=>AC.decodeAudioData(b)).then(buf=>{
    const s=AC.createBufferSource(), g=AC.createGain(), f=AC.createBiquadFilter(); s.buffer=buf; s.loop=true; s.loopStart=0.12; s.loopEnd=0.12+L.len; f.type='lowpass'; f.frequency.value=16000; g.gain.value=0;
    s.connect(f); f.connect(g); if(AC.createStereoPanner){ L.pan=AC.createStereoPanner(); g.connect(L.pan); L.pan.connect(master); } else g.connect(master);
    s.start(0,Math.random()*L.len); L.g=g; L.f=f; L.src=s; if(k==='wind'&&wind){ try{ wind.stop(); }catch(err){} } }).catch(err=>console.warn('sound bed',k,err)); }
function bed(k,v,pan,cut){ const L=LOOPS[k]; if(!L.src) return; const t=AC.currentTime; L.g.gain.setTargetAtTime(v,t,0.5); if(L.pan) L.pan.pan.setTargetAtTime(pan||0,t,0.25); L.f.frequency.setTargetAtTime(cut||16000,t,0.3); L.v=v; }
function bedTick(){ const on=(G.state==='play'||G.state==='choice'||G.state==='title')&&!filmHeard(); if(!on){ for(const k in LOOPS) bed(k,0); return; }
  const S=todSample(TOD.cur), p=P.pos, Y=insideYurt(p,p.y), roof=Y?0.35:1, muf=Y?1100:0, st=WX.storm;
  bed('wind',(0.3+0.5*st+(P.mounted?0.45*clamp(P.speed/17,0,1):0))*roof,0,muf||(P.mounted?900+clamp(P.speed/17,0,1)*5000:2600));
  bed('birds',S.night<0.6&&G.state!=='title'?0.42*(1-S.night/0.6)*(1-clamp(st*2,0,1))*(SCORE.now==='battle'?0.3:1)*roof:0,0,muf);
  bed('rain',clamp(SOUNDBED.rain,0,1)*0.85*(Y?0.6:1),0,Y?1500:0);
  { const L=inLand(p.x), sx=LND.x+shoreX(p.z), rz=L?p.z:riverZ(p.x), dn=inDan(p.x), d=dn?Math.max(0,riverVd(p.x,p.z)-9.5):L?Math.max(0,p.x-sx):Math.abs(p.z-rz); bed('river',d<75?0.75*Math.pow(1-d/75,2)*roof:0,d>4?panTo(L?sx:p.x,dn?DN.z-10:rz)*0.7:0,muf||1200+14000*Math.exp(-d/16)); }
  /* a camp fire only snaps now and then and is heard from close by; the roar belongs to what burns down: tents, wagons, the steppe */
  { let b=null, bd=9, big=null, gd=26; for(const f of fires){ const d=Math.hypot(f.x-p.x,f.z-p.z); if(f.fear){ if(d<gd){ gd=d; big=f; } } else if(d<bd){ bd=d; b=f; } } bed('hearth',b?0.34*Math.pow(1-bd/9,1.5)*(G.talk||G.cine?0.5:1):0,b&&bd>1.5?panTo(b.x,b.z)*0.6:0,3200+5000*Math.exp(-bd/3)); let v=big?0.6*Math.pow(1-gd/26,2):0, at=big;
    for(const w of pWagons){ if(!(w.burned||w.heatT>0)) continue; const d=Math.hypot(w.x-p.x,w.z-p.z), q=d<70?1.1*Math.pow(1-d/70,2):0; if(q>v){ v=q; at=w; } }
    bed('fire',v,at&&near2(at,p)>2?panTo(at.x,at.z)*0.7:0); } }

/* ---------- music by situation. The tracks stream, and only when first wanted ---------- */
const SCORE={now:null,hold:0,rest:25,i:0,tr:{steppe:{v:0.34},dusk:{v:0.4},stealth:{v:0.42},battle:{v:0.4,loop:true}}};
function trackEl(k){ const T=SCORE.tr[k]; if(T.el||T.bad) return T; try{ const a=new Audio('music/'+k+'.mp3'); a.loop=!!T.loop||k==='stealth'; a.preload='auto'; a.addEventListener('error',()=>{ T.bad=true; if(SCORE.now===k) SCORE.now=null; });
    a.addEventListener('ended',()=>{ if(SCORE.now===k){ SCORE.now=null; SCORE.rest=rand(60,120); } }); const n=AC.createMediaElementSource(a); T.g=AC.createGain(); T.g.gain.value=0; n.connect(T.g); T.g.connect(AC.destination); T.el=a; T.lv=0; }catch(err){ T.bad=true; } return T; }
const CALM_STATES=new Set(['idle','patrol','look','return','suspect',undefined]);
function inFight(){ if(D.on) return !(D.cfg&&D.cfg.train); for(const e of ents) if(e.hostile&&!e.dead&&!CALM_STATES.has(e.state)&&near2(e.pos,P.pos)<42) return true; return false; }
function scoreWanted(real){ if(!['play','choice','paused'].includes(G.state)||filmQuiet()) return null; if(G.state!=='play') return SCORE.now;
  if(inFight()) SCORE.hold=7; else SCORE.hold-=real; if(SCORE.hold>0) return 'battle';
  if((G.phase==='night'||(G.phase==='raid'&&PLAN.k===1))&&!G.alarm) return 'stealth';
  if(SCORE.now==='steppe'||SCORE.now==='dusk') return SCORE.now;
  SCORE.rest-=real; if(SCORE.rest>0) return null; return todSample(TOD.cur).night>0.25||TOD.cur>0.64?'dusk':'steppe'; }
function scoreTick(real){ if(NET.on){ if(SCORE.now) SCORE.now=null; } else { const w=scoreWanted(real); if(w!==SCORE.now){ if(!w&&(SCORE.now==='battle'||SCORE.now==='stealth')) SCORE.rest=rand(25,50); SCORE.now=w; } }
  const duck=(G.talk||sayDone||G.cine?0.45:1)*(G.state==='paused'?0.35:1);
  for(const k in SCORE.tr){ const on=SCORE.now===k; if(!on&&!SCORE.tr[k].el) continue; const T=trackEl(k); if(!T.el) continue;
    if(on&&T.el.paused&&!document.hidden){ if(T.off===undefined||G.clock-T.off>40) try{ T.el.currentTime=0; }catch(err){} const pr=T.el.play(); if(pr&&pr.catch) pr.catch(()=>{}); }
    const to=on?T.v*duck:0; T.lv+=clamp(to-T.lv,-real*0.22,real*(k==='battle'?0.5:0.12)); T.g.gain.value=muted?0:T.lv*MUSVOL;
    if(!on&&T.lv<=0.002&&!T.el.paused){ T.el.pause(); T.off=G.clock; } } }
/* the camp theme steps back while another track plays */
{ const _w=musicWanted; musicWanted=function(){ const w=_w(); return SCORE.now==='battle'&&G.state==='play'?0:w; }; }

/* ---------- per frame ---------- */
let stepSide=0;
function soundTick(real){ if(!AC) return; if(!BANK.asked) bankLoad(); SOUNDBED.t-=real; if(SOUNDBED.t<=0){ SOUNDBED.t=0.2; bedTick(); } scoreTick(real);
  if(G.state!=='play') return;
  if(!P.mounted&&!P.air&&!P.dead&&P.speed>0.5){ const s=Math.sin(P.phase||0)>0?1:-1; if(s!==stepSide){ stepSide=s; stepSound(P.pos,0.22+0.14*Math.min(P.speed,6)); } }
  if(P.mounted){ SOUNDBED.snort-=real*(P.speed>9?2:1); if(SOUNDBED.snort<=0){ SOUNDBED.snort=rand(9,24); play('snort',0.45,{own:true}); } }
  SOUNDBED.gust-=real; if(SOUNDBED.gust<=0){ SOUNDBED.gust=rand(14,38); if(!insideYurt(P.pos,P.pos.y)) play('gust',0.3+0.4*WX.storm,{own:true,pan:rand(-0.6,0.6)}); } }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); soundTick(real); }; }
/* a hidden tab is a silent tab */
document.addEventListener('visibilitychange',()=>{ if(!AC) return; if(document.hidden){ for(const k in SCORE.tr){ const e=SCORE.tr[k].el; if(e) e.pause(); } AC.suspend(); } else AC.resume(); });
