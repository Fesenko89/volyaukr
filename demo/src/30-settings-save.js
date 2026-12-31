// ---------- settings: graphics, music and sound volume, mouse sensitivity, names over heads ----------
const SETS=Object.assign({q:QUAL.mode,mus:1,sfx:1,sens:1,names:true,hard:'war'},(()=>{ try{ return JSON.parse(localStorage.getItem('volya_settings')||'{}')||{}; }catch(err){ return {}; } })());
function applySets(){ MUSVOL=SETS.mus; SFXVOL=SETS.sfx; MSENS=SETS.sens; if(master&&!muted) master.gain.value=0.7*SFXVOL; if(SETS.q!==QUAL.mode){ QUAL.mode=SETS.q; topReset(); try{ localStorage.setItem('volya_quality',QUAL.mode); }catch(err){} applyQuality(QUAL.mode==='auto'?QUAL.level:QLEVEL[QUAL.mode]); }
  try{ localStorage.setItem('volya_settings',JSON.stringify(SETS)); }catch(err){} }
applySets();
const setEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;inset:0;z-index:21;display:none;align-items:center;justify-content:center;background:rgba(10,7,4,.72);font:500 14px/1.5 system-ui,sans-serif;color:#f2e6cc';
  const row=(lab,ctl)=>'<label style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding:9px 0;border-bottom:1px solid rgba(240,200,120,.15)"><span>'+lab+'</span>'+ctl+'</label>';
  const rng=(k,min,max,st)=>'<span style="display:flex;align-items:center;gap:8px"><input data-k="'+k+'" type="range" min="'+min+'" max="'+max+'" step="'+st+'" style="width:150px;accent-color:#d9a441"><b data-v="'+k+'" style="width:42px;text-align:right;font-weight:600"></b></span>';
  d.innerHTML='<div style="width:min(440px,92vw);background:rgba(30,22,14,.97);border:1px solid rgba(240,200,120,.4);border-radius:10px;padding:18px 20px"><div style="font:700 22px Georgia,serif;color:#f6d890;margin-bottom:6px">Налаштування</div>'
    +row('Графіка','<select data-k="q" style="background:#2a1f14;color:#f2e6cc;border:1px solid rgba(240,200,120,.4);border-radius:6px;padding:4px 8px"><option value="auto">авто</option><option value="high">висока</option><option value="medium">середня</option><option value="low">низька</option></select>')
    +row('Складність','<select data-k="hard" style="background:#2a1f14;color:#f2e6cc;border:1px solid rgba(240,200,120,.4);border-radius:6px;padding:4px 8px"><option value="war">воїн (як задумано)</option><option value="tale">оповідь (легше)</option><option value="grim">без пощади (важче)</option></select>')+row('Музика',rng('mus',0,1,0.05))+row('Звуки',rng('sfx',0,1,0.05))+row('Чутливість миші',rng('sens',0.3,2,0.05))+row('Імена над персонажами','<input data-k="names" type="checkbox" style="width:18px;height:18px;accent-color:#d9a441">')
    +'<div style="display:flex;justify-content:flex-end;margin-top:14px"><button data-close class="btn" type="button">Готово</button></div></div>';
  const sync=()=>{ for(const el of d.querySelectorAll('[data-k]')){ const k=el.dataset.k; if(el.type==='checkbox') el.checked=!!SETS[k]; else el.value=SETS[k]; const v=d.querySelector('[data-v="'+k+'"]'); if(v) v.textContent=k==='sens'?(+SETS[k]).toFixed(2)+'×':Math.round(SETS[k]*100)+'%'; } };
  d.addEventListener('input',e=>{ const k=e.target.dataset&&e.target.dataset.k; if(!k) return; SETS[k]=e.target.type==='checkbox'?e.target.checked:k==='q'||k==='hard'?e.target.value:+e.target.value; applySets(); sync(); });
  d.addEventListener('change',e=>{ const k=e.target.dataset&&e.target.dataset.k; if(k==='q'||k==='names'||k==='hard'){ SETS[k]=e.target.type==='checkbox'?e.target.checked:e.target.value; applySets(); sync(); } });
  d.addEventListener('click',e=>{ if(e.target===d||(e.target.dataset&&e.target.dataset.close!==undefined)) d.style.display='none'; });
  d.sync=sync; document.body.appendChild(d); return d; })();
function openSettings(){ SETS.q=QUAL.mode; setEl.sync(); setEl.style.display='flex'; }
window.addEventListener('keydown',e=>{ if(e.code==='Escape'&&setEl.style.display==='flex'){ setEl.style.display='none'; e.stopPropagation(); } },true);
for(const sel of ['#pause .actions','#title .actions']){ const box=document.querySelector(sel); if(!box) continue; const b=document.createElement('button'); b.className='btn ghost'; b.type='button'; b.textContent='Налаштування'; b.addEventListener('click',openSettings); box.insertBefore(b,box.lastElementChild); }
{ const _nt=nameTick; nameTick=function(dt){ if(!SETS.names){ NAMEP.d.style.opacity='0'; NAMEP.e=null; return; } _nt(dt); }; }

// ---------- saved progress: chapter, Will, the oath, legends heard, duels won, weapon ----------
const SAVE_KEY='volya_save', SAVE_PREV=SAVE_KEY+'_prev';
/* The save format is versioned. When its shape changes: bump SAVE_VERSION and add a migration from the previous version to
   SAVE_MIGRATIONS, so players keep their progress. Never delete a migration: saves of that version would be stranded. */
const SAVE_VERSION=1;
const SAVE_MIGRATIONS={
  0:s=>Object.assign({},s,{v:1}),   // saves written before the version field existed had the v1 fields already
};
/* what Argis answered and did (see 49-choices.js); only known words get through from a save */
const DEEDS={};
const DEED_WORDS={father:['guard','hunters','free'],ref:['fed','watch','sent'],arshama:['killed','spared'],prisoner:['killed','freed','message'],asked:['name','guards','king'],home:['brothers','fear','peace'],fire:['saved','left'],bridge:['freedom','threat','witness','knots','peace'],watch:['believed','watched','cut'],selo:['helped'],word:['zarina'],cargo:['dry','damp','wet'],trade:['quarter','half'],ingot:['asked','missed'],camp:['lied','told','silent'],neuri:['watched','seen'],third:['given'],eve:['sat','slept'],ash:['shared','carry','threw'],field:['left','burnt','reaped'],back:['arshama','tabit'],truth:['road','lada','silent'],lada:['truth','kept'],av:['zaryna','barrow','father','gate','spring'],city:['seen'],grain:['hid','burnt','split'],hid:['few','most','all'],guide:['killed','taken','left'],pass:['fought','obeyed'],where:['said','silent']};
function cleanDeeds(d){ const r={}; if(!d||typeof d!=='object') return r; for(const k in DEED_WORDS) if(DEED_WORDS[k].includes(d[k])) r[k]=d[k];
  const o=d.o; if(o&&typeof o==='object'){ const q=r.o={}, who=a=>Array.isArray(a)?a.filter(w=>['Табіт','Борт','Аршак','Токсаріс'].includes(w)):[]; for(const k of ['herd','ref']) if(o[k]==='saved'||o[k]==='lost') q[k]=o[k]; if(o.well) q.well=true; if(o.quiet) q.quiet=true; if([0,1,2].includes(o.plan)) q.plan=o.plan; if(o.wagons!=null) q.wagons=Math.max(0,Math.min(4,o.wagons|0)); if(Array.isArray(o.res)&&o.res.length===4) q.res=o.res.map(v=>clamp(+v||0,0,100)); q.night=Math.max(0,Math.min(8,o.night|0)); q.taken=who(o.taken); q.freed=who(o.freed); } return r; }
/* tamed horses {own:{white:'name'},cur:'white'} and the best hunt with the eagle (53-horse-and-eagle.js) */
const WILD_NAMES={white:['Сніг','Іней','Хмара'],dun:['Промінь','Ковила','Мед'],black:['Ворон','Грім','Ніч']}, STABLE={own:{},cur:'bay',hawk:0,data(){ return {own:STABLE.own,cur:STABLE.cur,hawk:STABLE.hawk}; }};
function cleanStable(d){ const r={own:{},cur:'bay',hawk:0}; if(!d||typeof d!=='object') return r; for(const k in WILD_NAMES) if(d.own&&WILD_NAMES[k].includes(d.own[k])) r.own[k]=d.own[k]; if(r.own[d.cur]) r.cur=d.cur; r.hawk=clamp(Math.floor(+d.hawk||0),0,99); return r; }
let SAVE_BLOCKED=false;              // a save from a newer version of the game: leave it alone instead of overwriting it
const CHAPTERS={camp:'Табір',march:'Похід до кургану',kurgan:'Курган предків',order:'Наказ',steppe:'Випалений степ',free:'Вільна гра'};
function curChapter(){ const ph=G.phase; if(['camp','talk'].includes(ph)) return 'camp'; if(ph==='mount') return 'march'; if(ph==='scout') return (J.crossed||dP(LOOK)<120)?'kurgan':'march'; return 'kurgan'; }
function writeSave(){ if(NET.on) return; if(G.state!=='play'&&G.state!=='win') return; try{ const won={}; for(const k in DUELS) if(DUELS[k].won) won[k]=DUELS[k].won;
  const s={v:SAVE_VERSION,ch:curChapter(),at:FEAT.saveAt?FEAT.saveAt():'',will:Math.round(P.will),oath:!!G.oath,leg:LEG.n,won,weapon:P.weapon,trained:!!G.trained,fistWin:!!G.fistWin,shrine:!!J.shrineDone,oats:P.oats|0,fedOnce:!!(FEED.first||(LOADED&&LOADED.fedOnce)),done:G.state==='win'||!!(LOADED&&LOADED.done),deeds:DEEDS,stable:STABLE.data(),t:Date.now()};
  if(SAVE_BLOCKED) return; const prev=localStorage.getItem(SAVE_KEY); if(prev) localStorage.setItem(SAVE_PREV,prev); localStorage.setItem(SAVE_KEY,JSON.stringify(s)); }catch(err){} }
// every field checked and clamped: a hand-edited or half-written save must not break the game
function sanitizeSave(s){ const won={}; if(s.won&&typeof s.won==='object') for(const k in s.won){ const n=Math.floor(+s.won[k]); if(n>0) won[k]=Math.min(99,n); }
  return {v:SAVE_VERSION,ch:CHAPTERS[s.ch]?s.ch:'camp',at:['night','field','gifts','danube'].includes(s.at)?s.at:'',will:clamp(+s.will||0,0,100),oath:!!s.oath,leg:Math.max(0,Math.floor(+s.leg||0)),won,
    weapon:typeof s.weapon==='string'?s.weapon:'akinak',trained:!!s.trained,fistWin:!!s.fistWin,shrine:!!s.shrine,oats:s.oats==null?null:clamp(Math.floor(+s.oats||0),0,4),fedOnce:!!s.fedOnce,done:!!s.done,deeds:cleanDeeds(s.deeds),stable:cleanStable(s.stable),t:+s.t||0}; }
// parse, refuse a newer version, migrate an older one step by step, then sanitize; null when there is nothing usable
function readSave(key){ try{ const raw=localStorage.getItem(key); if(!raw) return null; let s=JSON.parse(raw); if(!s||typeof s!=='object'||Array.isArray(s)) return null;
    let v=Number.isInteger(s.v)?s.v:0; if(v>SAVE_VERSION) return {newer:v};
    while(v<SAVE_VERSION){ const m=SAVE_MIGRATIONS[v]; if(!m) return null; s=m(s); if(!(s.v>v)) return null; v=s.v; }
    return sanitizeSave(s); }catch(err){ console.warn('save unreadable:',key,err); return null; } }
const LOADED=(()=>{ const main=readSave(SAVE_KEY);
  if(main&&main.newer){ SAVE_BLOCKED=true; console.warn('save from a newer version of the game (v'+main.newer+'), kept untouched'); return null; }
  return main||readSave(SAVE_PREV); })();                // the previous save, when the last one is damaged
let saveT=0; { const _p32=FEAT.post; FEAT.post=function(real){ _p32(real); saveT-=real; if(saveT<=0){ saveT=15; writeSave(); } if(G.phase!==FEAT._lastPh){ FEAT._lastPh=G.phase; if(G.state==='play') writeSave(); } }; }
window.addEventListener('beforeunload',writeSave);
function applySave(s){ P.will=clamp(s.will||P.will,0,100); if(s.oath){ G.oath=true; G.oathOpt=true; } if(s.leg) LEG.n=Math.min(LEGENDS.length,s.leg); if(s.trained) G.trained=true; if(s.fistWin) G.fistWin=true; if(s.shrine) J.shrineDone=true;
  for(const k in (s.won||{})) if(DUELS[k]) DUELS[k].won=s.won[k]; if(s.weapon&&WEAP[s.weapon]){ P.weapon=s.weapon; showWeapon(); }
  if(s.ch==='march'||s.ch==='kurgan'){ G.talk=null; G.phase='mount'; spawnSquad(); setObjective(isTouch?'Сідай на коня: кнопка коня':'Сідай на коня: клавіша R',HS.pos); }
  if(s.ch==='kurgan'){ const x=LOOK.x+8, z=LOOK.z+18; P.pos.set(x,0,z); HS.pos.set(x+1.5,0,z); mountHorse(); J.leave=J.ford=J.crossed=J.drunk=true; G.checkpoint={x,z}; G.squad.forEach((e,i)=>{ e.pos.set(x-3+i*2.5,0,z+4); });
    setObjective('Оглянь степ з кургану предків',{x:LOOK.x,z:LOOK.z}); }
  banner('Продовження',CHAPTERS[s.ch]+' · Воля '+Math.round(P.will),3); }
{ const box=document.querySelector('#title .actions'), sb=document.querySelector('#startBtn');
  if(box&&sb&&LOADED&&LOADED.ch){ const b=document.createElement('button'); b.className='btn'; b.type='button'; b.textContent='Продовжити: '+CHAPTERS[LOADED.ch]; box.insertBefore(b,sb); sb.textContent='Нова гра'; sb.classList.add('ghost');
    b.addEventListener('click',()=>{ sb.click(); setTimeout(()=>{ try{ applySave(LOADED); }catch(err){ console.error(err); } },60); }); } }
FEAT.save={writeSave,applySave,curChapter,readSave,sanitizeSave,SAVE_VERSION};

// ---------- the akinakes stays in its scabbard in camp and comes out when there are enemies about ----------
const SHE={armed:false,t:0,anim:0,dir:0,calm:0};
const _sw29=showWeapon; showWeapon=function(){ _sw29(); const hide=(!SHE.armed&&!(SHE.dir<0&&SHE.anim>0.2))||(SHE.dir>0&&SHE.anim>0.2); if(hide){ P.sword.visible=false; P.wood.visible=false; P.axe.visible=false; P.spear.visible=false; } sheathHilt(); };
function sheathHilt(){ const s=P.h.sheath; if(s&&s.userData.hilt) for(const o of s.userData.hilt) o.visible=!P.sword.visible; }
function danger29(){ if(NET.on) return true; if(D.on||G.duelOn||G.night&&!G.cine) return true; if(P.lock) return true; for(const e of ents){ if(!e||e.dead||!e.hostile||!e.pos) continue; if(Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<26) return true; } return false; }
function setArmed(on,quick){ if(SHE.armed===on&&SHE.anim<=0) return; SHE.armed=on; SHE.dir=on?1:-1; SHE.anim=quick?0:0.42;
  if(on){ if(quick||SHE.anim<=0){ showWeapon(); sheathHilt(); } noise(0.22,2600,5200,3,0.05*SFXVOL); tone('triangle',2400,2900,0.25,0.015); }
  else { noise(0.25,3000,1800,3,0.045); tone('sine',1200,700,0.12,0.02,0.32); } }
FEAT.armed=()=>SHE.armed;
{ const _p33=FEAT.post; FEAT.post=function(real){ _p33(real); if(G.state!=='play'||P.dead) return;
  const busy=P.strikeT>=0||P.block||P.charging;
  if(!SHE.armed&&(busy||danger29())&&!SCN.on) setArmed(true,busy);
  if(SHE.armed&&!busy&&!danger29()){ SHE.calm+=real; if(SHE.calm>6&&!P.mounted||SHE.calm>6&&P.speed<1) { SHE.calm=0; setArmed(false); } } else SHE.calm=0;
  if(SHE.anim>0){ const prev=SHE.anim; SHE.anim-=real; // the blade appears or vanishes when the hand reaches the hip
    if(prev>0.2&&SHE.anim<=0.2){ if(SHE.dir>0){ showWeapon(); sheathHilt(); } else { showWeapon(); sheathHilt(); } } }
  if(!SHE.armed&&SHE.anim<=0){ if(P.sword.visible||P.axe.visible||P.spear.visible||P.wood.visible) showWeapon(); } }; }
{ const _fp29=FEAT.footPose; FEAT.footPose=function(p,dt){ _fp29(p,dt); if(SHE.anim>0&&!P.mounted){ const u=1-SHE.anim/0.42, k=Math.sin(u*Math.PI); p.aRx=lerp(p.aRx,0.35,k); p.aRz=lerp(p.aRz||0,0.45,k); p.uy=(p.uy||0)-0.25*k; } }; }
showWeapon(); sheathHilt();

/* ======================================================================
   30. THE FORD'S WATER, FEET ON THE SLOPE, PERSIANS AFTER HERODOTUS, THE SCYTHIAN GIFTS, AND A WORLD TO STAY IN
   ====================================================================== */
// ---------- the river: flowing ripples, sky reflection, rings round legs and hooves ----------
if(RIVER){ if(ENV17){ RIVER.mesh.material.envMap=ENV17; RIVER.mesh.material.envMapIntensity=0.8; RIVER.mesh.material.needsUpdate=true; } }
const RING_TEX=canvasTex(64,64,(c,w,h)=>{ c.clearRect(0,0,w,h); const g=c.createRadialGradient(32,32,18,32,32,31); g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(0.55,'rgba(255,255,255,0.85)'); g.addColorStop(0.75,'rgba(255,255,255,0.25)'); g.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=g; c.fillRect(0,0,w,h); });
const RIPS=[]; for(let i=0;i<28;i++){ const m=new T3.Mesh(new T3.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T3.MeshBasicMaterial({map:RING_TEX,transparent:true,opacity:0,depthWrite:false,color:'#e8f2f0'})); m.visible=false; m.renderOrder=2; scene.add(m); RIPS.push({m,t:0,life:1,s0:1,s1:3}); }
let ripI=0; function ripple(x,z,s0,s1,life,op){ const r=RIPS[ripI++%RIPS.length]; r.m.position.set(x,WATER_Y+0.02,z); r.t=r.life=life||1.4; r.s0=s0||0.6; r.s1=s1||3; r.op=op||0.55; r.m.visible=true; }
const _wadeAcc=new Map();
function waterTick(dt){ if(RIVER){ RIVER.tex.offset.x-=dt*0.045; RIVER.tex.offset.y+=Math.sin(G.clock*0.2)*dt*0.004; }
  for(const r of RIPS){ if(r.t<=0) continue; r.t-=dt; const u=1-r.t/r.life; const s=lerp(r.s0,r.s1,Math.sqrt(u)); r.m.scale.set(s,1,s); r.m.material.opacity=r.op*(1-u); if(r.t<=0) r.m.visible=false; }
  const walkers=[{o:P,pos:P.pos,sp:P.speed,big:P.mounted}]; if(!P.mounted) walkers.push({o:HS,pos:HS.pos,sp:HS.speed||0,big:true}); for(const e of (G.squad||[])) if(e&&e.pos) walkers.push({o:e,pos:e.pos,sp:e.speed||(e.H&&e.H.speed)||3,big:true});
  for(const w of walkers){ const dep=waterDepth(w.pos.x,w.pos.z); if(dep<=0.02) continue; if(Math.hypot(w.pos.x-camera.position.x,w.pos.z-camera.position.z)>70) continue; let a=(_wadeAcc.get(w.o)||0)+dt*(0.8+Math.min(w.sp,12)*0.35); if(a>1){ a=0; ripple(w.pos.x+rand(-0.3,0.3),w.pos.z+rand(-0.3,0.3),w.big?1.2:0.6,w.big?4.2:2.4,w.big?1.6:1.2,Math.min(0.6,0.25+dep*0.4)); if(w.sp>6&&Math.random()<0.6) splash(w.pos,w.big?5:2); } _wadeAcc.set(w.o,a); }
  // still water rings where a fish rose
  if(Math.random()<dt*0.5){ const x=camera.position.x+rand(-35,35), z=inLand(x)||inDan(x)?camera.position.z+rand(-35,35):riverZ(x)+rand(-7,7); if(waterDepth(x,z)>0.3) ripple(x,z,0.2,1.6,1.8,0.35); } }

// ---------- feet on the ground: knees bend so both feet meet a slope; the body sinks to the lower foot ----------
const _ipIK=FEAT.idlePose;
FEAT.idlePose=function(h,p){ if(_ipIK) _ipIK(h,p); footIK(h,p); };
function footIK(h,p){ if(!h.kneeL||h.riding||!h.root||!h.root.parent||h.root.parent!==scene||p.bx<-0.8) return; const r=h.root.position;
  if(Math.hypot(r.x-camera.position.x,r.z-camera.position.z)>32) return; const g0=groundH(r.x,r.z); if(Math.abs(r.y-g0)>0.12) return; // only on open ground, not on yurt floors or wagons
  const s=h.root.scale.x||1, f=h.root.rotation.y, rx=Math.cos(f), rz=-Math.sin(f), off=0.13*s, gl=groundH(r.x+rx*off,r.z+rz*off), gr=groundH(r.x-rx*off,r.z-rz*off);
  const lo=Math.min(gl,gr,g0), drop=g0-lo, uL=gl-lo, uR=gr-lo, L=0.43*s, walk=p.walk||0, amt=walk>0.05?0.35:1;
  const I=h._ik||(h._ik={d:0,l:0,r:0}); const kk=0.25; I.d=lerp(I.d,drop,kk); I.l=lerp(I.l,Math.min(uL,0.5*L),kk); I.r=lerp(I.r,Math.min(uR,0.5*L),kk);
  const aL=Math.acos(clamp(1-I.l/(2*L),0.3,1))*amt, aR=Math.acos(clamp(1-I.r/(2*L),0.3,1))*amt;
  p.by=(p.by||0)-I.d*amt; p.lL=(p.lL||0)-aL; p.kL=(p.kL||0)+aL*2; p.lR=(p.lR||0)-aR; p.kR=(p.kR||0)+aR*2; }

// ---------- Persians as Herodotus saw them (VII.61): scale armour, a dagger on the right thigh ----------
const SCALE_TEX=canvasTex(128,128,(c,w,h)=>{ c.fillStyle='#3a3630'; c.fillRect(0,0,w,h); const R=9; for(let y=-R,row=0;y<h+R;y+=R*0.9,row++) for(let x=(row%2)*R-R;x<w+R;x+=R*2){ const g=c.createLinearGradient(x,y,x,y+R*1.6); g.addColorStop(0,'#c9b27a'); g.addColorStop(0.6,'#8a7444'); g.addColorStop(1,'#4a3c22'); c.fillStyle=g; c.beginPath(); c.moveTo(x-R,y); c.lineTo(x+R,y); c.lineTo(x+R,y+R*0.7); c.quadraticCurveTo(x,y+R*1.9,x-R,y+R*0.7); c.closePath(); c.fill(); c.strokeStyle='rgba(30,20,10,0.6)'; c.lineWidth=1; c.stroke(); } });
SCALE_TEX.wrapS=SCALE_TEX.wrapT=T3.RepeatWrapping;
const SCALE_M=new T3.MeshStandardMaterial({map:SCALE_TEX,metalness:0.55,roughness:0.45,side:T3.DoubleSide}); if(ENV17){ SCALE_M.envMap=ENV17; SCALE_M.envMapIntensity=0.7; }
const isPersian=e=>e&&e.h&&e.look&&e.look.pants==='#d8c79a';
function persGear(e){ if(!isPersian(e)||e.h._pers) return; const h=e.h; h._pers=true;
  if(h.hipsH){ const d=new T3.Group(), sb=new T3.Mesh(new T3.BoxGeometry(0.07,0.3,0.03),mat('#5a3420')); sb.position.y=-0.14; d.add(sb); const tip=new T3.Mesh(new T3.SphereGeometry(0.04,6,4),mat('#c9a227')); tip.position.y=-0.3; d.add(tip); const hl=new T3.Mesh(new T3.CylinderGeometry(0.02,0.02,0.11,6),mat('#2a1d14')); hl.position.y=0.06; d.add(hl); const pm=new T3.Mesh(new T3.BoxGeometry(0.1,0.03,0.035),mat('#c9a227')); pm.position.y=0.12; d.add(pm);
    d.position.set(-0.3,-0.2,0.07); d.rotation.set(0.1,0,0.15); h.hipsH.add(d); }
  const armoured=['spear','rider','sentry'].includes(e.kind)||e.champ; if(!armoured) return; const T=torsoHolder(h); if(!T) return;
  const aL=findBone(h.root,'UpperArm.L'), aR=findBone(h.root,'UpperArm.R'); let sd=0.42; if(aL&&aR){ const v1=new V(), v2=new V(); aL.getWorldPosition(v1); aR.getWorldPosition(v2); sd=v1.distanceTo?v1.distanceTo(v2):Math.hypot(v1.x-v2.x,v1.y-v2.y,v1.z-v2.z); }
  const sh=new T3.Mesh(new T3.CylinderGeometry(sd*0.47,sd*0.5,sd*0.95,14,1,true),SCALE_M); sh.position.set(T.sh.x,T.sh.y-sd*0.52,T.sh.z); sh.scale.z=0.82; sh.castShadow=true; T.g.add(sh); }
for(const e of ents) try{ persGear(e); }catch(err){}
{ const _mk30=mkEnt; mkEnt=function(kind,x,z,facing,o){ const e=_mk30(kind,x,z,facing,o); try{ persGear(e); }catch(err){} return e; }; }
CODEX.push({id:'persians',t:'Перське військо',s:'Геродот, VII.61, VII.41',x:'Перси носили на голові м\'які повстяні тіари, що закривали щоки й підборіддя, барвисті сорочки з рукавами, а під ними панцирі з залізної луски, схожої на риб\'ячу. Мали плетені щити, короткі списи, великі луки з очеретяними стрілами й кинджали на правому стегні. Десять тисяч «безсмертних» тримали списи з гранатами на кінці: у тисячі найзнатніших гранати були золоті, в решти срібні.'});
{ const _p34=FEAT.post; FEAT.post=function(real){ _p34(real); if(G.state==='play'&&!CODEX_SEEN.persians){ for(const e of ents){ if(isPersian(e)&&!e.dead&&Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<22){ codexOpen('persians'); break; } } } }; }

// ---------- the gifts of Idanthyrsus (Herodotus IV.131-132): a bird, a mouse, a frog and five arrows ----------
function giftProps(){ const g=new T3.Group(); let fifth=null;
  /* a plain undyed cloth, laid straight: what lies on it is what matters */
  const FG=new T3.PlaneGeometry(1.4,0.95,14,10).rotateX(-Math.PI/2);
  const cloth=new T3.Mesh(FG,new T3.MeshStandardMaterial({map:canvasTex(256,256,(c,w,h)=>{ c.fillStyle='#9c8c72'; c.fillRect(0,0,w,h); for(let k=0;k<5200;k++){ const x=Math.random()*w, y=Math.random()*h, a=Math.random()*TAU, l=4+Math.random()*10; c.strokeStyle=Math.random()<0.5?'rgba(52,40,26,.13)':'rgba(236,222,196,.13)'; c.beginPath(); c.moveTo(x,y); c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l); c.stroke(); } c.strokeStyle='rgba(74,58,40,.75)'; c.lineWidth=3; c.strokeRect(9,9,w-18,h-18); }),roughness:1})); cloth.position.y=0.02; g.add(cloth);
  /* a lark, a mouse and a pond frog, from wild.glb */
  const bird=new T3.Group(), mouse=new T3.Group(), frog=new T3.Group(), wings=[]; g.add(bird,mouse,frog); wildPart('lark',bird,'bird'); for(const sg of [-1,1]) wings.push(wildPart('lark_wing',bird,'bird',sg)); wildPart('mouse',mouse,'small'); wildPart('frog',frog,'wet');
  bird.position.set(-0.34,0.024,0.16); bird.rotation.y=0.5; bird.scale.setScalar(1.25); mouse.position.set(-0.10,0.024,0.27); mouse.rotation.y=0.6; mouse.scale.setScalar(1.15); frog.position.set(0.12,0.024,0.25); frog.rotation.y=-0.3; frog.scale.setScalar(1.15);
  for(let i=0;i<5;i++){ const ar=new T3.Group(); const shf=new T3.Mesh(new T3.CylinderGeometry(0.008,0.008,0.7,4),mat(i===4?'#cdb473':'#a08060')); shf.rotation.z=Math.PI/2; ar.add(shf); if(i===4) for(const q of [-0.2,-0.02,0.16]){ const kn=new T3.Mesh(new T3.CylinderGeometry(0.0105,0.0105,0.014,6),mat('#97783f')); kn.rotation.z=Math.PI/2; kn.position.x=q; ar.add(kn); } const hd=new T3.Mesh(new T3.ConeGeometry(0.018,0.06,3),new T3.MeshStandardMaterial({color:'#b88a3a',metalness:0.7,roughness:0.35})); hd.rotation.z=-Math.PI/2; hd.position.x=0.38; ar.add(hd); const fl=new T3.Mesh(new T3.BoxGeometry(0.1,0.01,0.03),mat(['#e8dcc0','#2a1d14','#b8443a'][i%3])); fl.position.x=-0.3; ar.add(fl); ar.position.set(0.3,0.02,-0.25+i*0.06); ar.rotation.y=rand(-0.1,0.1); g.add(ar); fifth=ar; }
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); return {g,cloth,bird,wings,frog,fifth}; }
/* the king's audience tent after the reliefs of Persepolis: a canopy with bands of rosettes and walking lions, a netted fringe, turned posts,
   a high-backed throne with turned legs on lion's paws and a footstool */
function royalTent(x,z,face){ const g=new T3.Group(), gold=new T3.MeshStandardMaterial({color:'#d0a044',metalness:0.8,roughness:0.36}), add=(geo,m,px,py,pz,par)=>{ const o=new T3.Mesh(geo,m); o.position.set(px,py,pz); (par||g).add(o); return o; };
  const turned=(p,n)=>new T3.LatheGeometry(p.map(q=>new T3.Vector2(q[0],q[1])),n||14), cloth=(t,c)=>new T3.MeshStandardMaterial({map:t||null,color:c||'#ffffff',roughness:0.95,side:T3.DoubleSide});
  const rosette=(c,x,y,r,k1,k2)=>{ c.fillStyle=k1||'#a98a58'; for(let k=0;k<8;k++){ const a=k*TAU/8; c.beginPath(); c.ellipse(x+Math.cos(a)*r*0.55,y+Math.sin(a)*r*0.55,r*0.46,r*0.24,a,0,TAU); c.fill(); } c.fillStyle=k2||'#4c2a22'; c.beginPath(); c.arc(x,y,r*0.22,0,TAU); c.fill(); };
  const lion=(c,x,y,s,d)=>{ c.save(); c.translate(x,y); c.scale(s*d,s); c.fillStyle='#b3935c'; c.strokeStyle='#b3935c'; c.lineCap='round'; c.beginPath(); c.ellipse(0,0,15,5.2,-0.04,0,TAU); c.fill(); c.beginPath(); c.ellipse(13,-3.4,7,7.4,0.2,0,TAU); c.fill(); c.beginPath(); c.ellipse(20,-5.5,5,3.8,0.25,0,TAU); c.fill(); c.lineWidth=3; for(const l of [[-12,2,-16,14],[-9,2,-6,14],[9,3,7,14],[13,2,19,14]]){ c.beginPath(); c.moveTo(l[0],l[1]); c.lineTo((l[0]+l[2])/2-1,8); c.lineTo(l[2],l[3]); c.lineTo(l[2]+3,l[3]); c.stroke(); } c.lineWidth=2; c.beginPath(); c.moveTo(-14,-2); c.quadraticCurveTo(-24,2,-22,-8); c.stroke(); c.fillStyle='#4c2a22'; c.beginPath(); c.arc(21,-6.6,0.9,0,TAU); c.fill(); c.restore(); };
  const frieze=canvasTex(1024,128,(c,w,h)=>{ c.fillStyle='#4c2a22'; c.fillRect(0,0,w,h); c.fillStyle='#a98a58'; for(const y of [8,96]) c.fillRect(0,y,w,3);
    for(let i=0;i<8;i++) lion(c,i<4?70+i*118:1024-70-(i-4)*118,50,1.35,i<4?1:-1); c.strokeStyle='#b3935c'; c.lineWidth=5; c.beginPath(); c.arc(512,52,11,0,TAU); c.stroke(); for(const d of [-1,1]) for(let k=0;k<4;k++){ c.beginPath(); c.moveTo(512+d*12,46+k*4); c.lineTo(512+d*(50-k*7),42+k*6); c.stroke(); } });
  const fringe=canvasTex(512,64,(c,w,h)=>{ c.clearRect(0,0,w,h); c.strokeStyle='#94794e'; c.lineWidth=2; for(let i=-2;i<34;i++) for(const d of [-1,1]){ c.beginPath(); c.moveTo(i*16,0); c.lineTo(i*16+d*32,36); c.stroke(); } for(let i=0;i<32;i++){ c.fillStyle='#94794e'; c.fillRect(i*16+5,34,6,26); c.beginPath(); c.arc(i*16+8,35,4,0,TAU); c.fill(); } });
  const net=new T3.MeshStandardMaterial({map:fringe,alphaTest:0.4,roughness:0.9,side:T3.DoubleSide}), weave=canvasTex(256,256,(c,w,h)=>{ c.fillStyle='#8f7f68'; c.fillRect(0,0,w,h); for(let y=0;y<h;y+=2){ c.fillStyle='rgba(0,0,0,'+(0.05+0.05*Math.random())+')'; c.fillRect(0,y,w,1); } }); weave.wrapS=weave.wrapT=T3.RepeatWrapping; weave.repeat.set(3,1.5);
  // posts: a bell foot, rings, a slender shaft and a bud on top
  const wood=new T3.MeshStandardMaterial({color:'#4e3524',roughness:0.72}), post=turned([[0,0],[0.17,0],[0.16,0.06],[0.10,0.20],[0.12,0.24],[0.075,0.29],[0.06,1.2],[0.085,1.24],[0.085,1.29],[0.058,1.34],[0.052,2.6],[0.08,2.64],[0.10,2.72],[0.055,2.80],[0.05,3.44],[0.09,3.50],[0.11,3.60],[0.07,3.72],[0,3.84]]);
  for(const sx of [-3,3]) for(const sz of [-2.4,2.4]) { add(post,wood,sx,0,sz); add(new T3.SphereGeometry(0.115,12,9),gold,sx,3.6,sz).scale.y=1.25; }
  // the roof hangs between the posts; the edges droop a little
  const RG=new T3.PlaneGeometry(6.5,5.3,26,20).rotateX(-Math.PI/2), rp=RG.attributes.position, sag=(x,z)=>3.46-0.20*(1-(x/3.25)**2)*(1-(z/2.65)**2)-0.05*(1-(x/3.25)**2)-0.05*(1-(z/2.65)**2); for(let i=0;i<rp.count;i++) rp.setY(i,sag(rp.getX(i),rp.getZ(i))); RG.computeVertexNormals(); add(RG,cloth(weave),0,0,0);
  const side=(w,h,m,top,px,pz,ry,k)=>{ const G2=new T3.PlaneGeometry(w,h,36,3), q=G2.attributes.position; for(let i=0;i<q.count;i++){ const u=q.getX(i)/w*2, d=(h/2-q.getY(i))/h; q.setY(i,q.getY(i)-0.05*(1-u*u)); q.setZ(i,k*d*Math.sin(u*19+1)); } G2.computeVertexNormals(); const o=add(G2,m,px,top-h/2,pz); o.rotation.y=ry; };
  const fm=cloth(frieze); for(const s of [-1,1]){ for(const q of [[0,s*2.66,s>0?0:Math.PI,6.5],[s*3.26,0,s*Math.PI/2,5.32]]){ side(q[3],0.62,fm,3.47,q[0],q[1],q[2],0.015); side(q[3],0.34,net,2.87,q[0],q[1],q[2],0.03); } }
  // the curtain behind the throne falls in folds, two more are drawn back to the posts
  const fold=(w,h,n,px,pz,ry,tie)=>{ const G2=new T3.PlaneGeometry(w,h,n*8,14), q=G2.attributes.position; for(let i=0;i<q.count;i++){ const u=q.getX(i)/w+0.5, y=(q.getY(i)+h/2)/h, n2=tie?1-0.72*Math.exp(-(((y-0.42)/0.24)**2))-0.25*sstep(0.42,0,y):1, a=u*n*TAU; q.setX(i,(tie?(u-0.5)*n2+0.5*(1-n2)*tie:u-0.5)*w); q.setZ(i,(0.055+0.05*(1-y))*Math.sin(a)+0.02*Math.sin(a*2.3+y*4)); } G2.computeVertexNormals(); const o=add(G2,cloth(null,tie?'#8a7a62':'#4a2e34'),px,h/2+0.02,pz); o.rotation.y=ry; };
  function sstep(a,b,v){ v=Math.min(1,Math.max(0,(v-a)/(b-a))); return v*v*(3-2*v); }
  fold(5.9,3.3,13,0,-2.42,0,0); for(const s of [-1,1]){ fold(0.9,3.2,5,s*2.55,2.42,0,s); add(new T3.TorusGeometry(0.16,0.03,6,14).rotateX(Math.PI/2),gold,s*2.86,1.38,2.42); }
  const rug=new T3.Mesh(new T3.PlaneGeometry(5.6,4.6,28,23).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({map:canvasTex(512,420,(c,w,h)=>{ c.fillStyle='#4a2822'; c.fillRect(0,0,w,h); c.fillStyle='#3a3430'; c.fillRect(26,26,w-52,h-52); c.fillStyle='#5e3029'; c.fillRect(62,62,w-124,h-124); c.strokeStyle='#8a7048'; c.lineWidth=3; for(const m of [8,26,62]) c.strokeRect(m,m,w-2*m,h-2*m); for(let i=0;i<14;i++) for(const y of [44,h-44]) rosette(c,44+i*(w-88)/13,y,8,'#7d6a4c','#3a3430'); for(let i=1;i<11;i++) for(const x of [44,w-44]) rosette(c,x,44+i*(h-88)/11,8,'#7d6a4c','#3a3430'); for(let k=0;k<9000;k++){ c.fillStyle=Math.random()<0.5?'rgba(0,0,0,.10)':'rgba(255,230,190,.06)'; c.fillRect(Math.random()*w,Math.random()*h,1,3); } }),roughness:1})); { const q=rug.geometry.attributes.position, c=Math.cos(face), n=Math.sin(face), y0=groundH(x,z); for(let i=0;i<q.count;i++){ const a=q.getX(i), b=q.getZ(i); q.setY(i,groundH(x+a*c+b*n,z-a*n+b*c)-y0); } rug.geometry.computeVertexNormals(); } rug.position.y=0.045; g.add(rug);   // it lies on the ground as the ground lies
  // the throne: turned legs, lion's paws, a tall straight back with a rolled top, a cushion; the footstool in front
  const T=new T3.Group(), leg=h=>turned([[0,0],[0.055,0],[0.055,0.03],[0.035,0.05],[0.05,0.085],[0.03,0.11],[0.042,0.15],[0.03,0.19],[0.045,h*0.62],[0.05,h*0.66],[0.032,h*0.72],[0.045,h*0.86],[0.04,h],[0,h]].map(q=>[q[0],Math.min(q[1],h)]),12), paw=(px,pz,k)=>{ const o=add(new T3.SphereGeometry(0.065*k,10,8),gold,px,0.05*k,pz+0.03*k,T); o.scale.set(1,0.8,1.35); for(const t of [-1,0,1]) add(new T3.SphereGeometry(0.024*k,7,6),gold,px+t*0.036*k,0.03*k,pz+0.105*k,T); };
  for(const sx of [-0.5,0.5]) for(const sz of [-0.36,0.36]){ paw(sx,sz,1.15); add(leg(0.56),gold,sx,0.07,sz,T); }
  for(const sz of [-0.36,0.36]) add(new T3.CylinderGeometry(0.03,0.03,1,8).rotateZ(Math.PI/2),gold,0,0.30,sz,T); for(const sx of [-0.5,0.5]) add(new T3.CylinderGeometry(0.03,0.03,0.72,8).rotateX(Math.PI/2),gold,sx,0.30,0,T);
  const box=(w,h,d,r)=>{ const s=new T3.Shape(), a=w/2-r, b=h/2-r; s.absarc(a,b,r,0,Math.PI/2); s.absarc(-a,b,r,Math.PI/2,Math.PI); s.absarc(-a,-b,r,Math.PI,Math.PI*1.5); s.absarc(a,-b,r,Math.PI*1.5,TAU); return new T3.ExtrudeGeometry(s,{depth:d-2*r,bevelThickness:r,bevelSize:r*0.8,bevelSegments:3,curveSegments:5}).translate(0,0,-d/2+r); };
  add(box(1.08,0.09,0.80,0.02),gold,0,0.645,0,T); add(box(0.98,0.10,0.72,0.045),cloth(null,'#8a2030'),0,0.71,0.01,T);
  for(const sx of [-0.5,0.5]) add(turned([[0.032,0],[0.036,0.5],[0.05,0.53],[0.032,0.57],[0.032,1.08],[0.055,1.14],[0,1.2]],10),gold,sx,0.66,-0.37,T);
  add(box(0.92,0.92,0.05,0.02),new T3.MeshStandardMaterial({color:'#7c1f2c',roughness:0.9}),0,1.20,-0.37,T); for(const y of [0.72,1.68]) add(new T3.CylinderGeometry(0.036,0.036,1.02,10).rotateZ(Math.PI/2),gold,0,y,-0.37,T); for(let i=0;i<5;i++) for(let j=0;j<5;j++) add(new T3.SphereGeometry(0.022,8,5),gold,-0.36+i*0.18,0.84+j*0.18,-0.343,T);
  for(const sx of [-0.30,0.30]) for(const sz of [0.60,0.86]){ paw(sx,sz,0.6); } add(box(0.80,0.07,0.42,0.02),gold,0,0.115,0.73,T); add(box(0.72,0.03,0.36,0.014),cloth(null,'#5e2c2a'),0,0.155,0.73,T);
  T.position.set(0,0.02,-1.4); g.add(T);
  g.traverse(o=>{ if(o.isMesh){ o.castShadow=o.material!==net; o.receiveShadow=true; } }); g.position.set(x,groundH(x,z),z); g.rotation.y=face; scene.add(g); return g; }
const GIFTS={on:false,t:0,step:0};
function giftsScene(done){ if(GIFTS.on) return; GIFTS.on=true; G.night=false; G.phase='gifts'; G.dayT=0.15; TOD.cur=0.15; TOD.target=0.15; if(typeof susEl!=='undefined') susEl.hidden=true;
  const face=Math.PI, tx=PCAMP.x, tz=PCAMP.z-30; const tent=royalTent(tx,tz,face); GIFTS.tent=tent;
  const fx=Math.sin(face), fz=Math.cos(face); // the open front of the tent, toward the herald
  const dar=mkEnt('npc',tx+fx*0.05,tz+fz*0.05,face,{look:{tunic:'#66205e',pants:'#d8c79a',skin:'#c99070',hat:'kidaris',hatC:'#e8dcc0',belt:'#e0b04a',beard:'#1d1712',torque:true},who:'Дарій'});
  const gob=mkEnt('npc',tx+fx*0.8+2.0,tz+fz*0.8,face-0.5,{look:{tunic:'#30508f',pants:'#d8c79a',skin:'#c99070',hat:'tiara',hatC:'#ece3cf',belt:'#c9a227',beard:'#2a1d14'},who:'Гобрій'});
  const guards=[-2.6,2.6].map((sx,i)=>{ const e=mkEnt('npc',tx+(i?3.25:-3.25),tz+fz*3.05,face,{look:Object.assign({},PERS_LOOK,{tunic:'#7a1f2a'}),who:'Безсмертний'}); e.h.handR.add(weaponSpear(2.2,'#b9bec2','#e0b04a')); const s2=shield('#b08a4a',true); e.h.armL&&e.h.armL.add(s2); try{ persGear(e); }catch(err){} return e; });
  const sx0=tx+fx*26, sz0=tz+fz*26, hx=tx+fx*5, hz=tz+fz*5;
  const her=mkEnt('npc',sx0,sz0,face+Math.PI,{look:{tunic:'#6a3a24',pants:'#3e4b57',skin:'#d9a27a',hat:'hood',hatC:'#4a3020',belt:'#c9a227',beard:'#3a2414'},job:'herald',who:'Вісник Іданфірса'}); her.herald={x:hx,z:hz,back:{x:sx0,z:sz0},state:'in'};
  const H=makeHorse('#6b4428','#1a120c','#8e2f22'); H.root.position.set(sx0+2,groundH(sx0+2,sz0),sz0); H.root.rotation.y=face+Math.PI; scene.add(H.root);
  const gp=giftProps(); gp.g.visible=false; gp.g.position.set(tx+fx*3.6,groundH(tx+fx*3.6,tz+fz*3.6)+0.02,tz+fz*3.6); gp.g.rotation.y=face; scene.add(gp.g); { const q=gp.cloth.geometry.attributes.position, o=gp.g.position; for(let i=0;i<q.count;i++) q.setY(i,groundH(o.x+q.getX(i)*Math.cos(face)+q.getZ(i)*Math.sin(face),o.z-q.getX(i)*Math.sin(face)+q.getZ(i)*Math.cos(face))-o.y+0.012); gp.cloth.geometry.computeVertexNormals(); } GIFTS.gp=gp;
  GIFTS.cast=[dar,gob,her,...guards]; GIFTS.horse=H;
  const y=groundH(tx,tz); G.cine={t:0,dur:99,pos:new V(tx+fx*9+6,y+3.2,tz+fz*9+3),look:new V(tx+fx*3,y+1.4,tz+fz*3)};
  banner('Світанок','Табір Дарія, кілька днів по тому',3.2); if(DEEDS.ash){ gp.fifth.visible=false; rgStart(her); }
  GIFTS.wait=()=>{ GIFTS.step=1;
    G.cine.pos.set(tx+fx*6.5-3.5,y+2.2,tz+fz*6.5+2.5); G.cine.look.set(tx+fx*3.6,y+0.6,tz+fz*3.6);
    const near=()=>{ G.cine.pos.set(tx+0.55,y+1.68,tz+fz*1.5); G.cine.look.set(tx-0.18,y+1.6,tz+fz*0.05); };
    lines([['Вісник Іданфірса',LINE('settings-save.visnyk-idanfirsa.01'),3.4],['Вісник Іданфірса',LINE('settings-save.visnyk-idanfirsa.02'),5]],()=>(DEEDS.ash?rgArrow:(q=>q()))(()=>{ near(); lines([...(DEEDS.ash?[['Літопис',LINE('remains.litopys.02'),4.6]]:[]),
      ['Дарій',LINE('settings-save.darii.01'),6],
      ['Дарій',LINE('settings-save.darii.02'),3.8]],()=>{
      her.herald.state='out'; G.cine.pos.set(tx-1.9,y+1.85,tz+fz*2.1); G.cine.look.set(tx+fx*0.8+2.0,y+1.5,tz+fz*0.8);
      lines([['Гобрій',LINE('settings-save.hobrii.01'),3],['Гобрій',LINE('settings-save.hobrii.02'),6.4],['Гобрій',LINE('settings-save.hobrii.03'),4.2]],()=>{
        G.cine.pos.set(tx+fx*14,y+9,tz+fz*14+8); G.cine.look.set(tx,y+1,tz);
        lines([['Літопис',LINE('settings-save.litopys.01'),5]],()=>{ for(const e of GIFTS.cast) try{ removeEnt(e); }catch(err){} scene.remove(GIFTS.horse.root); scene.remove(gp.g); G.cine=null; GIFTS.on=false; GIFTS.done=true; obstacles.push({x:tx,z:tz,r:3.2}); G.phase='end'; done(); }); }); }); })); }; }
FJOBS.herald=(e,p,dt)=>{ const Hd=e.herald;
  if(Hd.state==='lay'){ Hd.t+=dt; p.ux=0.6; p.aLx=-1.2; p.aRx=-1.2; p.by=-0.25; if(Hd.t>1.4){ Hd.state='wait'; GIFTS.gp.g.visible=true; if(GIFTS.wait){ const w=GIFTS.wait; GIFTS.wait=null; w(); } } return null; }
  if(Hd.state==='wait'){ e.facing=turnTo(e.facing,Math.atan2(PCAMP.x-e.pos.x,PCAMP.z-30-e.pos.z),3*dt); return null; }
  const tg=Hd.state==='in'?Hd:Hd.back, fx=tg.x-e.pos.x, fz=tg.z-e.pos.z, fl=Math.hypot(fx,fz);
  if(fl>0.4){ e.facing=turnTo(e.facing,Math.atan2(fx,fz),5*dt); e.phase+=dt*5; walkInto(p,e.phase,1); return {mvx:fx/fl,mvz:fz/fl,sp:Hd.state==='in'?2.6:3.0}; }
  if(Hd.state==='in'){ Hd.state='lay'; Hd.t=0; } return null; };
{ const _p35=FEAT.post; FEAT.post=function(real){ _p35(real); if(!GIFTS.gp||!GIFTS.gp.g.visible) return; const B=GIFTS.gp; const f=Math.sin(G.clock*30)*(Math.sin(G.clock*1.3)>0.7?0.9:0.1); B.wings[0].rotation.z=f; B.wings[1].rotation.z=-f; B.bird.position.y=0.024+Math.max(0,Math.sin(G.clock*2.1))*0.04; B.frog.position.y=0.024+Math.max(0,Math.sin(G.clock*1.7+1))*0.05; }; }
{ const _tt=todTargetForPhase; todTargetForPhase=function(){ if(G.phase==='gifts') return 0.15; return _tt(); }; }
CODEX.push({id:'gifts',t:'Дари скіфів',s:'Геродот, IV.131–132',x:'Коли перси вже знесилилися в степу, скіфські царі надіслали Дарію птаха, мишу, жабу і п\'ять стріл. Вісник сказав лише, що мусить віддати дари й одразу повернутися. Дарій вирішив, що скіфи віддають йому землю і воду, тобто підкоряються. Але Гобрій, один із семи змовників, що привели Дарія до влади, розтлумачив інакше: якщо перси не стануть птахами, мишами чи жабами, то не повернуться додому, уражені стрілами. Невдовзі Дарій відступив до Дунаю.'});
FEAT.beforeWin=function(){ if(GIFTS.done||G.freeRoam) return false; if(GIFTS.on) return true; try{ giftsScene(()=>{ codexOpen('gifts'); showWin(); }); return true; }catch(err){ console.error(err); GIFTS.done=true; return false; } };

// ---------- after the end: stay in the world ----------
function stayInWorld(){ G.freeRoam=true; G.phase='free'; G.night=false; G.endT=-1; G.cine=null; G.talk=null; if(typeof susEl!=='undefined') susEl.hidden=true;
  const x=CAMP.x+4, z=CAMP.z-78; P.speed=0; if(P.mounted) dismountHorse(); P.pos.set(x,0,z); HS.pos.set(x+2,0,z); P.hp=100; P.fear=0; P.dead=false; G.checkpoint={x,z};
  (G.squad||[]).forEach((e,i)=>{ e.pos.set(x-4+i*3,0,z-5); });
  showOnly(null); hud.hidden=false; $('#touch').hidden=!isTouch; G.state='play'; lockMouse(); canvas.focus();
  setObjective('Вільна гра: степ твій. Рід чекає в таборі',{x:CAMP.x,z:CAMP.z}); banner('Степ твій','Двобої, скачки, легенди й життя табору чекають',3.6); writeSave(); }
{ const box=document.querySelector('#win .actions'); if(box){ const b=document.createElement('button'); b.className='btn'; b.type='button'; b.textContent='Залишитися у світі'; b.addEventListener('click',stayInWorld); box.insertBefore(b,box.firstChild); const a=document.querySelector('#againBtn'); if(a) a.classList.add('ghost'); } }
{ const _cc=curChapter; curChapter=function(){ return G.phase==='free'?'free':_cc(); }; }
{ const _as=applySave; applySave=function(s){ if(s.ch==='free'){ _as(Object.assign({},s,{ch:'camp'})); GIFTS.done=true; stayInWorld(); return; } _as(s); }; }
{ const _p36=FEAT.post; FEAT.post=function(real){ _p36(real); waterTick(real); }; }
FEAT.gifts=giftsScene; FEAT.stay=stayInWorld;

/* ======================================================================
   31. CLOUD SHADOWS AND STEPPE FLOWERS, BLOWS THAT LAND FROM A SIDE, BARROWS OF THE ANCESTORS, WEAPON ARTS, FACES
   ====================================================================== */
// ---------- cloud shadows follow the daylight; flowers in the grass ----------
{ const _p37=FEAT.post; FEAT.post=function(real){ _p37(real); try{ const S=todSample(TOD.cur); CLOUD_K.value=0.34*(1-S.night)*(1-0.55*(STORM_U.value||0))*clamp(S.si/1.2,0,1); }catch(err){} }; }
(function(){ try{ return (function(){ const kinds=[['#c8281e',0.07],['#7a5ab8',0.05],['#3a64c8',0.05],['#f2e6a0',0.045]], per=[], dummy=new T3.Object3D(), list=[];
  const ok=(x,z)=>{ if(Math.hypot(x-CAMP.x,z-CAMP.z)<74||Math.abs(z-riverZ(x))<13||Math.hypot(x-PCAMP.x,z-PCAMP.z)<26||trailDist(x,z)<2.2||inArena(x,z)||scorchAt(x,z)>0.2) return false; return true; };
  let tries=0; while(list.length<70&&tries<600){ tries++; const x=rand(-220,220), z=rand(-140,470); if(!ok(x,z)) continue; const k=(Math.random()*kinds.length)|0, n=14+((Math.random()*22)|0);
    for(let i=0;i<n;i++){ const a=rand(0,TAU), r=Math.sqrt(Math.random())*rand(2,6), fx=x+Math.cos(a)*r, fz=z+Math.sin(a)*r; if(!ok(fx,fz)) continue; list.push({x:fx,z:fz,k,s:rand(0.8,1.25)}); } }
  const stemG=new T3.CylinderGeometry(0.008,0.01,0.5,3).translate(0,0.25,0), headG=new T3.IcosahedronGeometry(1,0);
  const stems=new T3.InstancedMesh(stemG,new T3.MeshStandardMaterial({color:'#5a7a30',roughness:1}),list.length), heads=new T3.InstancedMesh(headG,new T3.MeshStandardMaterial({color:'#ffffff',roughness:0.8,flatShading:true}),list.length), c=new T3.Color();
  list.forEach((f,i)=>{ const y=groundH(f.x,f.z)-0.02, h=0.5*f.s; dummy.position.set(f.x,y,f.z); dummy.rotation.set(rand(-0.2,0.2),rand(0,TAU),rand(-0.2,0.2)); dummy.scale.set(1,f.s,1); dummy.updateMatrix(); stems.setMatrixAt(i,dummy.matrix);
    const r=kinds[f.k][1]*f.s; dummy.position.set(f.x+Math.sin(dummy.rotation.z)*-h*0.2,y+h,f.z+Math.sin(dummy.rotation.x)*h*0.2); dummy.rotation.set(0,rand(0,TAU),0); dummy.scale.set(r,r*(f.k===0?0.6:1.4),r); dummy.updateMatrix(); heads.setMatrixAt(i,dummy.matrix); heads.setColorAt(i,c.set(kinds[f.k][0]).multiplyScalar(rand(0.85,1.1))); });
  stems.receiveShadow=heads.receiveShadow=true; chunkStatic(stems); chunkStatic(heads); return {n:list.length}; })(); }catch(err){ console.warn('flowers',err); return null; } })();

// ---------- every foe flinches from the side the blow came from; heavy blows put men on the ground ----------
FEAT.entPose=function(e,p){ if(e.react) reactPose(e,p); };
{ const _de31=damageEnt; damageEnt=function(e,dmg,fx,fz,src,proj){ const hp0=e.hp; _de31(e,dmg,fx,fz,src,proj); if(!e||e.champ||!e.h||!e.h.skel||e.H) return; const lost=hp0-e.hp; if(lost<=0) return;
  const heavy=!!(proj&&(proj.heavy||proj.guardBreak))||lost>=24; try{ FEAT.react(e,fx,fz,heavy?1:0.6); }catch(err){}
  if(!e.dead&&heavy&&!e.down&&lost>=14&&Math.random()<0.7){ e.down={t:0}; const a=Math.atan2(e.pos.x-fx,e.pos.z-fz); e.kb.x+=Math.sin(a)*5; e.kb.z+=Math.cos(a)*5; e.facing=a+Math.PI; if(e.ring) e.ring.visible=false; noise(0.18,120,380,1,0.12); } }; }
FEAT.entDown=function(e,dt){ const D2=e.down, h=e.h, p=basePose(), fallT=0.55, lie=1.5, up=0.75, dur=cd('Death'), lyAt=dur*0.82; D2.t+=dt;
  let at; if(D2.t<fallT) at=lyAt*(D2.t/fallT); else if(D2.t<fallT+lie) at=lyAt; else at=lyAt*(1-Math.min(1,(D2.t-fallT-lie)/up));
  if(!h.clip||h.clip.name!=='Death') clipOn(h,'Death',{hold:true,dur:99,fade:0.06}); if(h.clip) h.clip.at=at;
  if(D2.t>fallT+lie+up){ e.down=null; clipOff(h); e.t=0; e.cd=Math.max(e.cd||0,0.8); }
  if(D2.t>0.4&&D2.t<0.5&&!D2.dust){ D2.dust=true; try{ FEAT.impact(e.pos.x,e.pos.y+0.1,e.pos.z,'dust'); }catch(err){} }
  e.pos.x+=e.kb.x*dt; e.pos.z+=e.kb.z*dt; e.kb.multiplyScalar(Math.exp(-5*dt)); e.pos.y=floorAt(e.pos.x,e.pos.z);
  applyPose(h,p,dt); e.root.position.copy(e.pos); e.root.rotation.y=e.facing; setFlash(h,e.flash*0.9,false); };

// ---------- barrows of the ancestors: rest, wait for morning or evening, travel between barrows already found ----------
/* a warrior of the barrow, cut from one slab: the figure stands out of the stone by a finger or two: brows, nose and moustache, a torc, bent arms,
   a rhyton in the right hand, the belt with an akinak and a gorytos on it. Weathered, no two alike */
var STELA_M, STELA_L, STELA_N;
function stela(){ const sd=STELA_N=(STELA_N||0)+1, H=2.05, NU=64, NV=92, P0=[], C0=[], I0=[], c0=new T3.Color('#a39a88'), t=new T3.Color();
  const cap=(x,y,ax,ay,bx,by,w,h)=>{ const dx=bx-ax, dy=by-ay, k=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1), d=Math.hypot(x-ax-dx*k,y-ay-dy*k)/w; return d>=1?0:h*Math.sqrt(1-d*d); }, ov=(x,y,cx,cy,rx,ry,h)=>{ const d=((x-cx)/rx)**2+((y-cy)/ry)**2; return d>=1?0:h*Math.sqrt(1-d); };
  /* half the width of the slab at a height */
  const W=y=>y<1.46?0.315-0.012*Math.cos(y*2.4):y<1.60?lerp(0.327,0.150,smooth(1.46,1.60,y)):y<1.98?0.150+0.032*Math.sin((y-1.60)/0.38*Math.PI):0.150;
  const front=(x,y)=>{ let h=0; const m=v=>{ h=Math.max(h,v); }; const X=Math.abs(x);
    m(cap(X,y,0.020,1.865,0.098,1.850,0.018,0.026)); m(cap(x,y,0,1.865,0,1.775,0.020,0.036)); m(cap(X,y,0.008,1.745,0.092,1.722,0.017,0.022)); h-=ov(X,y,0.056,1.822,0.026,0.013,0.012); h-=cap(X,y,0,1.700,0.030,1.700,0.008,0.010);
    m(cap(X,y,0,1.525,0.115,1.572,0.020,0.022)); m(cap(X,y,0,1.492,0.135,1.545,0.012,0.014));
    m(cap(x,y,-0.262,1.36,-0.225,1.05,0.052,0.036)); m(cap(x,y,-0.225,1.05,-0.030,1.165,0.046,0.040)); m(cap(x,y,0.262,1.36,0.232,0.99,0.052,0.036)); m(cap(x,y,0.232,0.99,0.045,0.955,0.046,0.040)); for(let f=0;f<4;f++){ m(cap(x,y,-0.035,1.190-f*0.021,0.034,1.196-f*0.021,0.011,0.050)); m(cap(x,y,0.050,0.985-f*0.020,-0.020,0.980-f*0.020,0.011,0.048)); }
    m(cap(x,y,0.000,1.09,-0.012,1.24,0.030,0.046)); m(cap(x,y,-0.012,1.24,0.055,1.395,0.040,0.044)); m(cap(x,y,0.030,1.402,0.090,1.388,0.016,0.050));
    if(y<0.86&&y>0.79) m(0.022); m(cap(x,y,0.085,0.80,0.155,0.40,0.030,0.036)); m(cap(x,y,0.045,0.765,0.140,0.785,0.018,0.038)); m(cap(x,y,0.070,0.840,0.100,0.842,0.018,0.034)); m(cap(x,y,-0.215,0.80,-0.165,0.36,0.066,0.030)); m(cap(x,y,-0.262,0.74,-0.225,0.34,0.020,0.034)); if(y<0.70&&y>0.36&&Math.abs(Math.sin(y*46))>0.86&&x<-0.13&&x>-0.25) h+=0.007; return h; };
  for(let q=0;q<=NV;q++){ const y=q/NV*H; for(let k=0;k<=NU;k++){ const a=k/NU*TAU, w=W(y)*(q===NV?0.0:q>NV-6?Math.sqrt(1-Math.pow((q-NV+6)/6,2)):1), T=(y>1.55?0.135:0.150)*(q>NV-6?Math.sqrt(Math.max(0,1-Math.pow((q-NV+6)/6,2))):1), c=Math.cos(a), n=Math.sin(a), e=0.52, x=Math.sign(n)*Math.pow(Math.abs(n),e)*w, z=Math.sign(c)*Math.pow(Math.abs(c),e)*T;
    const f=c>0.02?front(x,y)*Math.min(1,c*3.5):0, r1=Math.sin(x*21+y*13+sd*3)*Math.sin(y*17-z*19+sd), r2=Math.sin(x*57+sd+y*41)*Math.sin(z*61-y*47), wear=0.011*r1+0.005*r2-0.03*Math.pow(Math.max(0,Math.sin(y*3.1+x*7+sd*2.3)*Math.sin(x*9-y*2+sd)),6); const l=Math.hypot(x,z)||1; P0.push(x*(1+wear/l),y,z*(1+wear/l)+f*0.95);
    const occ=c>0.02?clamp(0.80+f*9,0.8,1.12):0.95, lich=smooth(0.45,0.8,Math.sin(x*11+sd*2)*Math.sin(y*7.3-sd)*0.5+0.5+0.25*r2); t.copy(c0).multiplyScalar(occ*(0.94+0.10*r1)); t.lerp(STELA_L||(STELA_L=new T3.Color('#8b8a5e')),lich*0.45); t.multiplyScalar(lerp(0.72,1,smooth(0,0.35,y))); C0.push(t.r,t.g,t.b); } }
  for(let q=0;q<NV;q++) for(let k=0;k<NU;k++){ const a=q*(NU+1)+k, b=a+NU+1; I0.push(a,a+1,b,a+1,b+1,b); }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(P0,3)); g.setAttribute('color',new T3.Float32BufferAttribute(C0,3)); g.setIndex(I0); g.computeVertexNormals(); { const N=g.attributes.normal; for(let q=0;q<=NV;q++){ const a=q*(NU+1), b=a+NU, x=N.getX(a)+N.getX(b), y=N.getY(a)+N.getY(b), z=N.getZ(a)+N.getZ(b), l=Math.hypot(x,y,z)||1; N.setXYZ(a,x/l,y/l,z/l); N.setXYZ(b,x/l,y/l,z/l); } }
  if(!STELA_M) STELA_M=new T3.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:0.95}); const o=new T3.Group(), m=new T3.Mesh(g,STELA_M); m.castShadow=m.receiveShadow=true; o.add(m); o.rotation.z=0.03*Math.sin(sd*2.1); return o; }
let KURG_SEEN={}; try{ KURG_SEEN=JSON.parse(localStorage.getItem('volya_kurgans')||'{}')||{}; }catch(err){}
const BARROWS=[];
(function placeBarrows(){ try{ // rest places on real barrows of the terrain; those near the camp already carry a stela
  const want=[[1,'Курган Трьох Стріл'],[2,'Курган Сухої балки'],[9,'Курган на шляху'],[0,'Курган над степом'],[6,'Курган Вовчої криниці'],[7,'Курган Старого Вождя']];
  for(const w of want){ const q=KURGANS[w[0]]; if(!q) continue; const x=q[0], z=q[1], top=groundH(x,z), hasStela=Math.hypot(x-CAMP.x,z-CAMP.z)<=260;
    let sx=x, sz=z; if(!hasStela){ const s=stela(); s.position.set(x,top-0.05,z); s.rotation.y=Math.atan2(CAMP.x-x,CAMP.z-z)+Math.PI; scene.add(s); obstacles.push({x,z,r:0.8}); }
    const a=Math.atan2(CAMP.x-x,CAMP.z-z)+0.6, fx=x+Math.sin(a)*4.6, fz=z+Math.cos(a)*4.6; addFire(fx,fz,0.22,{small:true});
    BARROWS.push({id:'k'+w[0],name:w[1],x:fx+Math.sin(a)*1.4,z:fz+Math.cos(a)*1.4,y:top}); } }catch(err){ console.warn('barrows',err); } })();
function kurganFlaskBonus(){ return Object.keys(KURG_SEEN).filter(k=>BARROWS.some(q=>q.id===k)).length; }
P.flaskMax=3+Math.min(3,kurganFlaskBonus()); P.flask=P.flaskMax;
const kurEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;inset:0;z-index:21;display:none;align-items:center;justify-content:center;background:rgba(10,7,4,.55);font:500 14px/1.5 system-ui,sans-serif;color:#f2e6cc';
  d.innerHTML='<div style="width:min(420px,92vw);background:rgba(30,22,14,.97);border:1px solid rgba(240,200,120,.4);border-radius:10px;padding:18px 20px"><div data-t style="font:700 22px Georgia,serif;color:#f6d890"></div><div style="font-size:12px;opacity:.7;margin-bottom:10px">Стела пращура дивиться на схід. Тут можна перепочити.</div><div data-b style="display:flex;flex-direction:column;gap:8px"></div></div>';
  d.addEventListener('click',e=>{ if(e.target===d) kurClose(); }); document.body.appendChild(d); return d; })();
function kurClose(){ kurEl.style.display='none'; if(G.state==='paused'&&kurEl._p){ kurEl._p=false; resume(); } }
function travelOK(){ return ['camp','mount','scout','free'].includes(G.phase)&&!G.night&&!D.on&&!ents.some(e=>e.hostile&&!e.dead&&!e.champ&&Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<40); }
function teleportTo(x,z){ fadeEl.style.opacity=1; setTimeout(()=>{ P.pos.set(x,0,z); P.pos.y=groundH(x,z); HS.pos.set(x+2,0,z+1); P.speed=0; if(HS.called!==undefined) HS.called=false; for(const e of (G.squad||[])) if(e.mode==='follow'||G.phase==='scout'){ e.pos.set(x+rand(-5,5),0,z+rand(3,7)); }
  G.checkpoint={x,z}; CAM.pos&&CAM.pos.set(x,groundH(x,z)+6,z-8); fadeEl.style.opacity=0; },650); }
function kurOpen(K){ kurEl.querySelector('[data-t]').textContent=K.name; const box=kurEl.querySelector('[data-b]'); box.innerHTML='';
  const btn=(t,f,ghost)=>{ const b=document.createElement('button'); b.className='btn'+(ghost?' ghost':''); b.type='button'; b.textContent=t; b.addEventListener('click',()=>{ kurClose(); f(); }); box.appendChild(b); };
  btn('Перепочити',()=>restAt({x:K.x,z:K.z}));
  btn('Чекати до ранку',()=>{ fadeEl.style.opacity=1; setTimeout(()=>{ G.dayT=0.16; TOD.cur=0.16; P.hp=100; P.flask=P.flaskMax; fadeEl.style.opacity=0; toast('Світає над степом'); },700); },true);
  btn('Чекати до вечора',()=>{ fadeEl.style.opacity=1; setTimeout(()=>{ G.dayT=0.66; TOD.cur=0.66; P.hp=100; P.flask=P.flaskMax; fadeEl.style.opacity=0; toast('Сонце хилиться до заходу'); },700); },true);
  if(travelOK()){ for(const Q of BARROWS) if(Q!==K&&KURG_SEEN[Q.id]) btn('Перенестися: '+Q.name,()=>teleportTo(Q.x+3,Q.z+3),true); btn('Перенестися: табір роду',()=>teleportTo(CAMP.x+4,CAMP.z-66),true); }
  else { const n=document.createElement('div'); n.style.cssText='font-size:12px;opacity:.6'; n.textContent='Перенестися можна лише в мирний час, удень і без ворогів поруч.'; box.appendChild(n); }
  btn('Піти',()=>{},true); if(G.state==='play'){ pause(); showOnly(null); kurEl._p=true; } kurEl.style.display='flex'; }
{ const _in31=FEAT.inter; FEAT.inter=function(list){ _in31(list); if(P.mounted||G.cine) return; for(const K of BARROWS){ if(dP(K)<2.8) list.push({x:K.x,z:K.z,r:2.8,label:'Курган предків: відпочинок',go:()=>kurOpen(K)}); } }; }
{ const _p38=FEAT.post; FEAT.post=function(real){ _p38(real); if(G.state!=='play') return; for(const K of BARROWS){ if(KURG_SEEN[K.id]||dP(K)>14) continue; KURG_SEEN[K.id]=1; try{ localStorage.setItem('volya_kurgans',JSON.stringify(KURG_SEEN)); }catch(err){}
  P.flaskMax=Math.min(6,P.flaskMax+1); P.flask=P.flaskMax; banner(K.name,'Знайдено курган предків · кумису +1 ковток',3.6); sfx.will(); codexOpen('kurgan'); } }; }

// ---------- weapon arts, paid with Spirit that grows with blows landed and parries ----------
P.spirit=0; const SP_COST=50;
const spEl=(()=>{ const d=document.createElement('div'); d.id='spirit'; d.style.cssText='position:fixed;left:16px;bottom:64px;pointer-events:none;z-index:6;font:600 12px/1.35 system-ui,sans-serif;color:#efe2c4;text-shadow:0 1px 3px #000;display:flex;align-items:center;gap:8px';
  d.innerHTML='<span>Дух</span><span style="width:120px;height:7px;border:1px solid rgba(240,200,120,.6);border-radius:4px;overflow:hidden;background:rgba(0,0,0,.35)"><i style="display:block;height:100%;width:0;background:linear-gradient(90deg,#c98a2a,#f6d890);transition:width .15s"></i></span><b style="font-weight:600;opacity:.85"></b>'; document.body.appendChild(d); return d; })();
{ const _od=FEAT.onDeal; FEAT.onDeal=function(dmg){ _od(dmg); if(!P.art) P.spirit=Math.min(100,P.spirit+dmg*0.9); }; }
{ const _hp=FEAT.heroParry; FEAT.heroParry=function(){ _hp(); P.spirit=Math.min(100,P.spirit+20); }; }
const ARTS={akinak:{name:'Вихор акінака',dur:1.2},sagaris:{name:'Розкол',dur:1.05},spear:{name:'Коло списа',dur:0.8}};
function artHit(range,arc,dmg,opts,kb){ let any=false; for(const e of ents){ if(!e.hostile||e.dead) continue; const d=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(d>range+(e.radius||0.6)*0.5) continue; if(arc<3&&Math.abs(angDiff(P.heading,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)))>arc) continue;
  damageEnt(e,dmg,P.pos.x,P.pos.z,'player',opts); any=true; if(kb&&!e.champ&&e.kb){ const a=Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z); e.kb.x+=Math.sin(a)*kb; e.kb.z+=Math.cos(a)*kb; } }
  if(any){ G.hitstop=Math.max(G.hitstop||0,0.07); G.shake=Math.max(G.shake||0,0.35); sfx.hit(); } return any; }
function weaponArt(){ if(G.state!=='play'||P.dead||P.mounted||P.art||P.strikeT>=0||P.dodgeT>0||P.drinkT>0||G.cine) return; const k=curWeapKey(), A=ARTS[k];
  if(!A){ toast('Ця зброя не має прийому'); return; } if(P.spirit<SP_COST){ floatText(P.pos.x,P.pos.y+2.8,P.pos.z,'Замало Духу','info'); return; } if(P.fst<15){ floatText(P.pos.x,P.pos.y+2.8,P.pos.z,'Нема сил','info'); return; }
  try{ setArmed(true,true); }catch(err){} P.spirit-=SP_COST; P.fst=Math.max(0,P.fst-15); P.art={k,t:0,dur:A.dur,hits:0}; P.strikeCd=A.dur; P.block=false; P.charging=false;
  if(P.lock&&P.lock.pos) P.heading=Math.atan2(P.lock.pos.x-P.pos.x,P.lock.pos.z-P.pos.z); floatText(P.pos.x,P.pos.y+3,P.pos.z,A.name,'heavy'); noise(0.3,900,2600,2,0.08); }
function artTick(dt){ const A=P.art; if(!A) return; A.t+=dt; const t=A.t, f=Math.sin(P.heading), c=Math.cos(P.heading), mul=FEAT.strikeMul?FEAT.strikeMul():1;
  if(A.go>0){ const q=Math.min(dt,A.go); A.go-=q; P.pos.x+=f*q*3.75; P.pos.z+=c*q*3.75; } /* a step, not a leap */
  if(A.k==='akinak'){ const marks=[0.05,0.41,0.77]; while(A.hits<3&&t>=marks[A.hits]){ { const n=A.hits%2?'Dagger_Attack2':'Dagger_Attack', d=A.hits===2?0.46:0.38; clipOn(P.h,n,{ts:cd(n)/d,dur:d,st:MODELS.fight?['S_a_r','S_a_l','S_a_c'][A.hits]:null}); } A.go=0.16; sfx.swing(); artHit(FEAT.reach()+0.5,1.3,13*mul,{},1.5); A.hits++; } }
  else if(A.k==='sagaris'){ if(A.hits===0&&t>=0.05){ A.hits=1; clipOn(P.h,'Dagger_Attack2',MODELS.fight?{ts:cd('Dagger_Attack2')/1.02,dur:1.02,st:'S_g_J'}:{ts:0.95,dur:0.9}); P.jv=4.4; } if(t<0.6){ P.pos.x+=f*dt*3.2; P.pos.z+=c*dt*3.2; }
    if(A.hits===1&&t>=0.62){ A.hits=2; const hx=P.pos.x+f*1.3, hz=P.pos.z+c*1.3; artHit(2.9,1.25,38*mul,{heavy:true,guardBreak:true},6); try{ FEAT.impact(hx,P.pos.y+0.1,hz,'dust'); }catch(err){} for(let i=0;i<14;i++) sparks.emit(hx,groundH(hx,hz)+0.2,hz,rand(-3,3),rand(2,5),rand(-3,3),rand(0.4,0.8),0.75,0.6,0.4,12); G.shake=Math.max(G.shake||0,0.6); noise(0.3,80,300,1,0.25); } }
  else if(A.k==='spear'){ if(A.hits===0){ A.hits=1; clipOn(P.h,'Dagger_Attack2',{ts:1.2,dur:0.75,st:MODELS.fight?'S_p_r':null}); sfx.swing(); } P.heading+=dt*TAU/0.6*(t<0.6?1:0); if(A.hits===1&&t>=0.35){ A.hits=2; artHit(3.5,9,21*mul,{heavy:true},6); } }
  if(t>=A.dur){ P.art=null; P.strikeCd=0.1; } }
{ const _fm31=FEAT.footMove; FEAT.footMove=function(target,dt,run){ const t=_fm31(target,dt,run); return P.art?0:t; }; }
window.addEventListener('keydown',e=>{ if(e.code==='KeyT'&&!e.repeat) weaponArt(); if(e.code==='Escape'&&kurEl.style.display==='flex'){ e.stopImmediatePropagation(); kurClose(); } },true);
{ const _p39=FEAT.post; FEAT.post=function(real){ _p39(real); artTick(real); const on=G.state==='play'&&!hud.hidden&&!P.mounted; spEl.style.display=on?'flex':'none'; if(on){ spEl.children[1].firstChild.style.width=P.spirit+'%'; const A=ARTS[curWeapKey()]; spEl.children[2].textContent=A?(P.spirit>=SP_COST?'T: '+A.name:A.name):''; spEl.style.opacity=P.spirit>=SP_COST?'1':'0.75'; } }; }

