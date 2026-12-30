/* ======================================================================
   63. THE CAMP LIVES BY THE SUN. Everybody has a day of their own: work, then the fires or the rings, then sleep. The rings are open at
   their own hours, and there people wrestle and fence whether the hero looks or not; the rest watch and wait for their turn, and he stands
   in the same queue. After work the smith comes to the fist ring. At night all but the watch and a few old people go to the wagons.
   ====================================================================== */
const RINGS={ spar:{n:'навчальні бої',h:[[0.075,0.36],[0.62,0.82]],w:'wood',gap:1.5}, fist:{n:'кулачні бої',h:[[0.075,0.22],[0.54,0.85]],w:'fists',gap:1.12}, amazon:{n:'бої савроматок',h:[[0.075,0.42],[0.64,0.82]],w:'wood',gap:1.5} };
const VIL={men:[],rings:{},turn:null,smith:null,t:0};
const ringOpen=(k,t)=>RINGS[k].h.some(q=>t>=q[0]&&t<q[1]);
const ringWhen=k=>RINGS[k].h.map(q=>q[1]<0.5?'зранку':'увечері').join(' і ');
const vilOn=()=>!NET.on&&!G.night&&['camp','talk','mount','free'].includes(G.phase);
const VGATES=[Math.PI,0,1.72];
const inCampRing=p=>Math.hypot(p.x-CAMP.x,p.z-CAMP.z)<52;
/* the way out of the ring of wagons goes through the nearest gate */
function vilRoute(a,b){ const A=inCampRing(a), B=inCampRing(b), out=[]; if(A!==B){ const o=A?b:a, an=Math.atan2(o.x-CAMP.x,o.z-CAMP.z); let g=VGATES[0]; for(const q of VGATES) if(Math.abs(angDiff(q,an))<Math.abs(angDiff(g,an))) g=q; const at=r=>({x:CAMP.x+Math.sin(g)*r,z:CAMP.z+Math.cos(g)*r}); out.push(at(A?36:70),at(A?70:36)); } out.push({x:b.x,z:b.z}); return out; }
const vilFar=p=>Math.hypot(p.x-camera.position.x,p.z-camera.position.z);
function vilGo(m,to,then){ m.path=vilRoute(m.e.pos,to); m.then=then; m.e.job='errand'; if(vilFar(m.e.pos)>70&&vilFar(to)>42){ m.e.pos.x=to.x; m.e.pos.z=to.z; m.path.length=0; } }
function vilHands(e,on){ const h=e.h; if(!h||!h.handR) return; for(const q of [h.handR,h.handL]) for(const o of q.children){ if(o===e.boutSword) continue; if(!on){ if(o._vil===undefined) o._vil=o.visible; o.visible=false; } else if(o._vil!==undefined){ o.visible=o._vil; o._vil=undefined; } } }
FJOBS.errand=(e,p,dt)=>{ const m=e.vil; if(!m||!m.path) return null; if(m.at==='bed'&&m.path.length===1&&Math.hypot(m.path[0].x-e.pos.x,m.path[0].z-e.pos.z)<(m.stuck>1.5?3.2:1.5)) m.path.length=0; /* the door is one, those who sleep there go in as they come and do not crowd at it */ const q=m.path[0]; if(!q){ const f=m.then; m.then=null; m.path=null; if(f) f(); return null; }
  const fx=q.x-e.pos.x, fz=q.z-e.pos.z, l=Math.hypot(fx,fz); if(l<(m.path.length>1?1.6:0.25)){ m.path.shift(); return null; }
  const sp=(e.kind==='kid'?1.9:1.55)*(e.scale||1)*(m.fast?1.5:1); let hx=fx/l, hz=fz/l;
  /* round whatever stands in the way: he picks a side once and keeps to it until he is past, so that nobody trembles against a post */
  if(vilFar(e.pos)<60){ if(m.go!==q){ m.go=q; m.best=l; m.stuck=0; m.thru=0; m.sideT=0; } m.stuck=l<m.best-0.05?0:m.stuck+dt; m.best=Math.min(m.best,l); m.sideT-=dt; m.thru-=dt;
    if(m.stuck>5){ m.stuck=0; m.best=l; m.tries=(m.tries||0)+1; m.sd=-(m.sd||1); m.sideT=4; if(m.tries%3===0) m.thru=2.5; }
    let ox=0, oz=0; if(m.thru<=0){ const x0=e.pos.x, z0=e.pos.z; pushOut(e.pos,0.35); ox=e.pos.x-x0; oz=e.pos.z-z0; }
    for(const n of VIL.men){ const o=n.e; if(o===e||o.asleep||m.thru>0) continue; const dx=e.pos.x-o.pos.x, dz=e.pos.z-o.pos.z, d=Math.hypot(dx,dz); if(d<0.62&&l>0.7){ const w=d>0.01?1/d:0, a=d>0.01?0:VIL.men.indexOf(m)*2.4, nx=w?dx*w:Math.sin(a), nz=w?dz*w:Math.cos(a), f=Math.min(0.62-d,dt*0.9); e.pos.x+=nx*f; e.pos.z+=nz*f; if(o.job==='errand'){ o.pos.x-=nx*f*0.5; o.pos.z-=nz*f*0.5; } if(-dx*fx-dz*fz>0){ ox+=nx*0.01; oz+=nz*0.01; } } }
    const pl=Math.hypot(ox,oz); if(pl>1e-4){ if(m.sideT<=0) m.sd=(ox*hz-oz*hx)>0?-1:1; m.sideT=Math.max(m.sideT,0.8); m.wx=-oz/pl*m.sd; m.wz=ox/pl*m.sd; m.wT=0.35; }
    if((m.wT=(m.wT||0)-dt)>0){ hx=m.wx; hz=m.wz; } }
  e.facing=turnTo(e.facing,Math.atan2(hx,hz),4*dt);
  e.phase+=dt*sp*2.4; walkInto(p,e.phase,1); return {mvx:hx,mvz:hz,sp:Math.min(sp,l/Math.max(dt,1e-3))}; };

/* ---------- a ring and those who stand round it ---------- */
function ringSetup(k){ const c=DUELS[k]; if(!c||!c.foe||!c.ring) return; const A=c.arena, R=VIL.rings[k]={k,c,A,cfg:RINGS[k],folk:[],pair:null,st:'idle',t:2,ang:rand(0,6),dir:0.2,n:0};
  /* the master of the ring stands at its edge and judges */
  const a=Math.atan2(CAMP.x-A.x,CAMP.z-A.z)+0.9; c.foe.home={x:A.x+Math.sin(a)*(A.R-0.7),z:A.z+Math.cos(a)*(A.R-0.7)}; c.foe.pos.set(c.foe.home.x,0,c.foe.home.z); c.foe.facing=a+Math.PI; }
const vSpot=(R,i)=>{ const a=i/9*TAU+0.3; return {x:R.A.x+Math.sin(a)*(R.A.R+2.6),z:R.A.z+Math.cos(a)*(R.A.R+2.6)}; };
function ringJoin(R,m){ if(R.folk.includes(m)) return; let i=0; while(R.folk.some(q=>q.slot===i)) i++; m.slot=i; m.ring=R; m.wait=G.clock; R.folk.push(m); }
function ringLeave(m){ const R=m.ring; if(!R) return; R.folk.splice(R.folk.indexOf(m),1); if(R.pair&&R.pair.includes(m)){ for(const q of R.pair) if(q!==m) ringWatch(q); R.pair=null; R.st='idle'; R.t=3; } m.ring=null; if(m.e.boutSword) m.e.boutSword.visible=false; m.e.h.stance=false; }
function ringWatch(m){ const R=m.ring, s=vSpot(R,m.slot); m.fast=false; if(m.e.boutSword) m.e.boutSword.visible=false; m.e.h.stance=false; m.e.arena=R.A; vilGo(m,s,()=>{ m.e.job='cheer'; m.e.arena=R.A; }); }
const vilNoise=(R,kind)=>{ const d=vilFar(R.A); if(d>45||G.state!=='play') return; const v=1-d/45; if(kind==='wood') tone('square',760+rand(-90,90),420,0.06,0.05*v); else if(kind==='fist') noise(0.09,320,130,0.9,0.22*v); else noise(0.16,900,300,0.8,0.05*v); };
function ringCrowd(R,kind){ for(const m of R.folk) if(m.e.job==='cheer'){ if(kind==='cheer') m.e.cheerT=rand(0.8,1.6); else m.e.groanT=rand(0.6,1.2); } if(vilFar(R.A)<45&&G.state==='play'){ ambient('laugh',R.A.x,R.A.z,45,kind==='cheer'?1:0.6); } }
function ringTick(R,dt){ const open=vilOn()&&ringOpen(R.k,G.dayT), duel=D.on&&D.cfg&&D.cfg.arena===R.A; R.t-=dt; if(R.pair&&(duel||!open)){ for(const m of R.pair) ringWatch(m); R.pair=null; R.st='idle'; R.t=6; return; }
  if(R.st==='idle'){ if(!open||duel||R.t>0||VIL.turn&&VIL.turn.R===R) return; const L=R.folk.filter(m=>m.e.job==='cheer'&&m.e.kind==='npc').sort((a,b)=>(a.last||0)-(b.last||0)); if(L.length<2) return; const sm=VIL.smith; if(R.k==='fist'&&L.includes(sm)&&(sm.last||-1e3)<G.clock-50){ L.splice(L.indexOf(sm),1); L.unshift(sm); }
    R.pair=[L[0],L[1]]; R.st='enter'; R.t=14; R.ang=rand(0,6); R.pair.forEach((m,i)=>{ m.last=G.clock+i*0.01; m.side=i?-1:1; m.ready=false; m.act=null; vilHands(m.e,false); if(R.cfg.w==='wood'){ if(!m.e.boutSword){ m.e.boutSword=woodSword(); m.e.h.handR.add(m.e.boutSword); } m.e.boutSword.visible=true; } const g=R.cfg.gap*1.6*m.side; vilGo(m,{x:R.A.x+Math.sin(R.ang)*g,z:R.A.z+Math.cos(R.ang)*g},()=>{ m.e.job='bout'; m.ready=true; }); m.path=m.path.slice(-1); }); return; }
  if(!R.pair) return; const [a,b]=R.pair;
  if(R.st==='enter'){ if(a.ready&&b.ready||R.t<=0){ for(const m of R.pair) if(!m.ready){ m.e.job='bout'; m.ready=true; m.path=null; } R.st='bow'; R.t=1.4; } }
  else if(R.st==='bow'){ if(R.t<=0){ R.st='fight'; R.t=rand(15,26); R.ex=0.8; R.pts=[0,0]; ringCrowd(R,'cheer'); } }
  else if(R.st==='fight'){ R.ang+=dt*R.dir; if(Math.random()<dt*0.35||!R.dir) R.dir=rand(-0.5,0.5); R.ex-=dt;
    if(R.ex<=0){ R.ex=rand(0.95,1.7); const i=Math.random()<0.5?0:1, m=R.pair[i], o=R.pair[1-i], w=R.cfg.w, dur=w==='wood'?0.85:0.62, hk=w==='wood'?0.45:0.42; m.act={k:'hit',t:0,dur}; m.e.h.sDir=['r','l','o','t'][(Math.random()*4)|0]; clipOn(m.e.h,w==='wood'?(Math.random()<0.5?'Dagger_Attack':'Dagger_Attack2'):'Punch',{dur,ts:cd(w==='wood'?'Dagger_Attack':'Punch')/dur}); if(m.e.h.clip) m.e.h.clip.keepBody=true;
      const r=Math.random(); R.pend={t:dur*hk,o,m,i,res:r<0.5?'block':r<0.68?'dodge':'hit'}; if(R.pend.res!=='hit') o.act={k:R.pend.res,t:0,dur:dur+0.15}; }
    if(R.pend&&(R.pend.t-=dt)<=0){ const q=R.pend; R.pend=null; if(q.res==='block') vilNoise(R,R.cfg.w==='wood'?'wood':'fist'); else if(q.res==='hit'){ vilNoise(R,'fist'); R.pts[q.i]++; clipOn(q.o.e.h,'RecieveHit',{dur:0.45,ts:cd('RecieveHit')/0.45}); q.o.push=0.35; if(Math.random()<0.6) ringCrowd(R,Math.random()<0.7?'cheer':'groan'); } else vilNoise(R,'air'); }
    if(R.t<=0){ const w=R.pts[0]===R.pts[1]?(Math.random()<0.5?0:1):R.pts[0]>R.pts[1]?0:1; R.win=R.pair[w]; R.lose=R.pair[1-w]; R.st='end'; R.t=3.4; R.pend=null; R.win.act={k:'won',t:0,dur:9}; R.lose.act={k:'lost',t:0,dur:9}; clipOff(R.win.e.h); clipOff(R.lose.e.h); vilNoise(R,'fist'); ringCrowd(R,'cheer'); } }
  else if(R.st==='end'&&R.t<=0){ for(const m of R.pair){ m.act=null; ringWatch(m); } R.pair=null; R.st='idle'; R.t=VIL.turn&&VIL.turn.R===R?0:rand(4,8); R.n++; if(VIL.turn&&VIL.turn.R===R&&!VIL.turn.ok){ VIL.turn.ok=true; banner('Твоя черга','Виходь у коло',2.6); } } }
FJOBS.bout=(e,p,dt)=>{ const m=e.vil, R=m&&m.ring; if(!R||!R.pair) return null; const o=R.pair[0]===m?R.pair[1]:R.pair[0], fight=R.st==='fight', g=(fight?R.cfg.gap:R.cfg.gap*1.35)*0.5*m.side*(e.scale||1); m.push=Math.max(0,(m.push||0)-dt*0.9); const q=g+m.side*m.push, tx=R.A.x+Math.sin(R.ang)*q, tz=R.A.z+Math.cos(R.ang)*q;
  e.facing=turnTo(e.facing,Math.atan2(o.e.pos.x-e.pos.x,o.e.pos.z-e.pos.z),7*dt); e.h.stance=fight; const A=m.act; if(A){ A.t+=dt; if(A.t>=A.dur) m.act=null; }
  if(R.st==='bow'){ p.ux=0.32*Math.sin(clamp(1.4-R.t,0,1.2)/1.2*Math.PI); p.aRx=-0.5; }
  else if(A&&A.k==='won'){ p.aLx=-2.75; p.aRx=-2.75; p.aLz=0.45; p.aRz=-0.45; p.by=Math.abs(Math.sin(G.clock*7))*0.05; }
  else if(A&&A.k==='lost'){ kneelPose(p); p.ux=0.55; p.aLx=-0.7; p.aRx=-0.5; }
  else if(fight){ const f=R.cfg.w==='fists'; if(A&&A.k==='block'){ p.aLx=f?-2.0:-1.5; p.aLz=-0.3; p.aRx=f?-2.0:-1.75; p.aRz=f?0.3:0.5; p.eL=f?-1.3:-0.6; p.eR=f?-1.3:-0.5; p.ux=0.12; } else if(A&&A.k==='dodge'){ const s=Math.sin(clamp(A.t/A.dur,0,1)*Math.PI); p.ux=0.3*s; p.uy=0.6*s*m.side; p.bz=-0.22*s; p.by=-0.1*s; } else if(f){ p.aLx=-1.15; p.aRx=-1.0; p.aLz=-0.12; p.aRz=0.12; p.eL=-1.35; p.eR=-1.5; p.ux=0.1; p.by=0.02*Math.sin(G.clock*6+m.side); } }
  const fx=tx-e.pos.x, fz=tz-e.pos.z, l=Math.hypot(fx,fz); if(l<0.02) return null; const v=Math.min(l*5,A&&A.k==='lost'?0:1.8); return {mvx:fx/l,mvz:fz/l,sp:v}; };

/* ---------- people and their day ---------- */
const FIRESIDE=[]; { const F=(x,z,r,n,a0)=>{ for(let i=0;i<n;i++){ const a=a0+i/n*TAU; FIRESIDE.push({x:CAMP.x+x+Math.sin(a)*r,z:CAMP.z+z+Math.cos(a)*r,f:a+Math.PI,by:null}); } }; F(0,0,4.7,9,0.25); F(-15,-1,2.5,4,0.9); F(-14,-8,2.2,4,0.4); }
const seatFor=m=>{ if(m.seat) return m.seat; let b=null, bd=1e9; for(const s of FIRESIDE){ if(s.by) continue; const d=Math.hypot(s.x-m.home.x,s.z-m.home.z)*rand(0.7,1.3); if(d<bd){ bd=d; b=s; } } if(b){ b.by=m; m.seat=b; } return b; };
const seatFree=m=>{ if(m.seat){ m.seat.by=null; m.seat=null; } };
const bedOf=e=>{ let b=null, bd=1e9; for(const w of CAMP_WAGONS){ const d=Math.hypot(w.x-e.pos.x,w.z-e.pos.z); if(d<bd){ bd=d; b=w; } } if(!b) return {x:e.pos.x,z:e.pos.z}; const k=Math.max(0.1,1-3.2/Math.max(1,Math.hypot(b.x-CAMP.x,b.z-CAMP.z))); return {x:CAMP.x+(b.x-CAMP.x)*k,z:CAMP.z+(b.z-CAMP.z)*k}; };
function vilAdd(e,plan){ if(!e||e.vil) return null; const m={e,plan,home:{x:e.pos.x,z:e.pos.z,f:e.baseFacing!=null?e.baseFacing:e.facing,job:e.job},at:'work',sh:rand(-0.012,0.012)}; e.vil=m; VIL.men.push(m); return m; }
/* where a person ought to be at this hour: 'work', 'fire', 'bed' or the name of a ring */
function vilWhere(m){ const t=((G.dayT+m.sh)%1+1)%1; if(t<0.065||t>=0.86) return 'bed'; for(const q of m.plan) if(t>=q[0]&&t<q[1]){ const w=q[2]; if(RINGS[w]) return ringOpen(w,G.dayT)&&G.dayT>=RINGS[w].h[0][0]?w:'work'; return w; } return t>0.7?'fire':'work'; }
function vilSet(m,w){ const e=m.e; if(e.asleep){ if(w==='bed') { m.at='bed'; return; } e.asleep=false; e.root.visible=true; const b=bedOf(e); if(vilFar(e.pos)<30){ e.pos.x=b.x; e.pos.z=b.z; } }
  if(m.ring&&m.ring.k!==w) ringLeave(m); seatFree(m); m.at=w; m.fast=false; vilHands(e,w==='work'); 
  if(w==='work') vilGo(m,m.home,()=>{ e.job=m.home.job; e.baseFacing=m.home.f; });
  else if(w==='fire'){ const s=seatFor(m); if(!s){ m.at='work'; vilHands(e,true); if(e.job==='errand'||e.job==='cheer'||e.job==='bout') vilGo(m,m.home,()=>{ e.job=m.home.job; e.baseFacing=m.home.f; }); return; } vilGo(m,s,()=>{ e.job='sit'; e.baseFacing=s.f; }); }
  else if(w==='bed') vilGo(m,bedOf(e),()=>{ e.asleep=true; e.job=m.home.job; });
  else { const R=VIL.rings[w]; if(!R||R.folk.length>=9){ m.at='full'; if(m.home.job!==e.job) vilGo(m,m.home,()=>{ e.job=m.home.job; e.baseFacing=m.home.f; vilHands(e,true); }); return; } ringJoin(R,m); ringWatch(m); } }
function vilTick(dt){ if(!vilOn()) return; const rain=WX.storm>0.35; VIL.t-=dt; if(VIL.t<=0){ VIL.t=0.5; const n=VIL.men.length; let moved=0; for(let i=0;i<n;i++){ const m=VIL.men[i], e=m.e; if(!e||e.dead||e.talking||e.quest&&m.at==='work') continue; if(m.ring&&m.ring.pair&&m.ring.pair.includes(m)) continue; const w=rain?'bed':vilWhere(m); if(w===m.at||m.at==='full'&&RINGS[w]) continue; if(moved++>2) break; vilSet(m,w); } }
  for(const k in VIL.rings) ringTick(VIL.rings[k],dt);
  const T=VIL.turn; if(T&&(dP(T.R.A)>T.R.A.R+9||D.on||!ringOpen(T.R.k,G.dayT))){ VIL.turn=null; }
  const S=DUELS.smith; if(S&&VIL.smith){ const busy=D.on&&D.cfg===S; if(S.show&&!busy&&!(S.foe.cstate==='yield'&&S.foe.t<4)){ S.show=false; S.foe.asleep=true; const e=VIL.smith.e; e.asleep=false; e.root.visible=true; e.pos.x=S.foe.pos.x; e.pos.z=S.foe.pos.z; if(S.foe.cstate==='yield') foeReset(S.foe); if(VIL.smith.ring) ringWatch(VIL.smith); } } }
{ const _post=FEAT.post; FEAT.post=function(real){ _post(real); if(G.state==='play') vilTick(Math.min(real,0.1)); for(const m of VIL.men) if(m.at!=='work'&&m.e.job!==m.home.job){ if(m.e.tongs) m.e.tongs.visible=false; } }; }

(function settle(){ if(!campNPC.length) return; for(const k in RINGS) ringSetup(k);
  const by=n=>campNPC.find(e=>e&&e.who===n), J=j=>campNPC.filter(e=>e&&e.job===j&&!e.who&&!e.quest&&!e.keeper);
  VIL.smith=vilAdd(by('Коваль'),[[0.6,0.85,'fist']]);
  vilAdd(by('Дроворуб'),[[0.12,0.2,'fist'],[0.66,0.8,'fist']]); vilAdd(by('Лимар'),[[0.6,0.74,'fist']]); vilAdd(by('Конюх'),[[0.12,0.24,'spar'],[0.68,0.8,'spar']]); vilAdd(by('Майстер стріл'),[[0.68,0.84,'fire']]);
  J('spar').forEach((e,i)=>vilAdd(e,i%2?[[0.1,0.3,'spar'],[0.64,0.8,'fist']]:[[0.2,0.35,'spar'],[0.66,0.8,'spar']]));
  for(const n of ['Доярка','Кожум\'ячка','Ткаля','Мірошниця','Стара Тамі','Жінка з глеком','Жінка з кізяками']) vilAdd(by(n),[[0.68,0.86,'fire']]); vilAdd(by('Мала ткаля'),[[0.3,0.4,'amazon'],[0.66,0.8,'amazon']]); vilAdd(by('Пряха'),[[0.7,0.86,'fire']]);
  /* those who used to stand by the rings all day long: now they come for the open hours and spend the rest in the camp */
  const day=[[-13.6,-5.2],[-16.2,-9.4],[7,16],[8.6,17.2],[6.2,18],[-20,14],[-18.6,15.4],[17,3],[18.2,1.6],[-4,24],[-5.4,25.2]]; let di=0;
  for(const k of ['spar','fist','amazon']){ const c=DUELS[k], R=VIL.rings[k]; if(!R) continue; (c.spect||[]).forEach((e,i)=>{ let x,z,f,job; if(k==='amazon'){ const a=i/6*TAU; x=c.bonfire.x+Math.sin(a)*2.3; z=c.bonfire.z+Math.cos(a)*2.3; f=a+Math.PI; job='sit'; } else { const q=day[di++%day.length]; x=CAMP.x+q[0]; z=CAMP.z+q[1]; f=rand(0,TAU); job=di%3===0?'talkers':'sit'; const nx=day[(di-1)^1]; if(nx) f=Math.atan2(nx[0]-q[0],nx[1]-q[1]); }
      const m=vilAdd(e,[[RINGS[k].h[0][0],RINGS[k].h[0][1]-0.02*(i%3),k],[RINGS[k].h[1][0]+0.012*(i%3),RINGS[k].h[1][1],k]]); if(!m) return; m.home={x,z,f,job:e.kind==='kid'?'sit':job}; if(k!=='amazon') campNPC.push(e); const w=vilWhere(m); if(w===k){ m.at=k; ringJoin(R,m); e.job='cheer'; const s=vSpot(R,m.slot); e.pos.x=s.x; e.pos.z=s.z; } else { m.at='work'; e.pos.x=x; e.pos.z=z; e.job=m.home.job; e.baseFacing=f; } }); }
  /* the smith as an opponent: the same man, another body for the fight itself */
  if(VIL.smith&&DUELS.fist){ const F=DUELS.fist, c=Object.assign({},F,{who:'Коваль',title:'Коваль, руки з заліза',hp:230,won:0,lost:0,intro:[['Коваль',LINE('village.koval.01'),3.6],['Аргіс',LINE('village.arhis.01'),2.2]],p2:['Коваль розігрівся','Б\'є рідко, зате важко. Не стій на місці',['Коваль',LINE('village.koval.02'),2.4]],p3:['Останній жар','Він видихається: бий після його замаху',['Коваль',LINE('village.koval.03'),2]]}); const e=mkEnt('npc',F.arena.x,F.arena.z,0,{hostile:true,hp:c.hp,champ:true,look:Object.assign({},VIL.smith.e.look||{},{who:undefined}),scale:1.08}); e.dcfg=c; e.home={x:F.arena.x,z:F.arena.z}; e.cstate='wait'; e.t=0; e.who='Коваль'; e.hostile=false; if(!e.ring) e.ring=makeRing('#ff3a22',0.8); e.ring.visible=false; c.foe=e; e.asleep=true; e.root.visible=false; c.show=false; Object.defineProperty(DUELS,'smith',{value:c,enumerable:false}); }
})();
FJOBS.talkers=(e,p,dt)=>{ e.facing=turnTo(e.facing,e.baseFacing,2*dt); p.uy=Math.sin(G.clock*0.5+e.phase)*0.2; return null; }; CJOB.talkers=e=>[Math.sin(G.clock*0.23+e.phase0*4)>0?'Talk':'Fold'];
function smithFight(){ const c=DUELS.smith, s=VIL.smith; c.show=true; c.foe.asleep=false; c.foe.root.visible=true; s.e.asleep=true; s.e.root.visible=false; VIL.turn=null; startDuel(c); }
{ const _w=duelWin; duelWin=function(e){ const c=e.dcfg; if(c!==DUELS.smith) return _w(e); const F=DUELS.fist, won=F.won, fw=G.fistWin; c.won=(c.won||0)+1; duelEnd(); D.beat={t:2.4,max:2.4,kind:'win',side:1}; D.winCam=e; G.slow=1.4; crowd('cheer'); e.cstate='yield'; e.t=0; e.hostile=false; P.hp=100; if(c.won===1){ P.arrows=MAXA; addWill(4,'поборов коваля'); banner('Коваль тисне руку','Він підгострив твої стріли: сагайдак повний',4); } lines([['Коваль',LINE('village.koval.04'),3.6]]); F.won=won; G.fistWin=fw; }; }
/* what the hero may do by a ring: fight at once, stand in the queue or learn the hours */
{ const _i=FEAT.inter; FEAT.inter=function(list){ const n0=list.length; _i(list); if(!vilOn()||D.on||dayPart(G.dayT)==='night'&&!Object.keys(VIL.rings).length) return;
    for(const k in VIL.rings){ const R=VIL.rings[k], i=list.findIndex((q,j)=>j>=n0&&q.x===R.A.x&&q.z===R.A.z&&q.r===R.A.R+2.5); if(i<0) continue; const it=list[i], open=ringOpen(k,G.dayT), T=VIL.turn;
      if(!open){ it.label='Коло порожнє: '+R.cfg.n+' '+ringWhen(k); it.go=()=>toast('Тут б\'ються '+ringWhen(k)+'. Дочекатися можна біля вогнища'); }
      else if(R.pair&&!(T&&T.R===R)){ it.label='Стати в чергу'; it.go=()=>{ VIL.turn={R,ok:false}; toast('Ти в черзі: спершу доб\'ються ці двоє'); if(R.st==='fight') R.t=Math.min(R.t,9); }; }
      else if(T&&T.R===R&&!T.ok){ it.label='Ти наступний: дивись і чекай'; it.go=()=>{}; }
      else { const go=it.go; it.go=()=>{ VIL.turn=null; go(); }; const sm=VIL.smith; if(k==='fist'&&sm&&sm.ring===R&&DUELS.smith) list.splice(i,0,{x:sm.e.pos.x,z:sm.e.pos.z,r:3.2,label:'Кулачний бій із ковалем',go:smithFight}); } } }; }
/* the ring master sleeps too */
{ const _r=dailyRound; dailyRound=function(dt){ const c=roundT-dt<=0; _r(dt); if(!c||NET.on) return; for(const k in VIL.rings){ const e=VIL.rings[k].c.foe; if(!e||D.on||e.cstate!=='wait') continue; const n=vilOn()&&dayPart(G.dayT)==='night'; if(n!==!!e.asleep&&vilFar(e.pos)>30){ e.asleep=n; e.root.visible=!n; } } }; }

/* ---------- seats: a felt mat and a stuffed cushion (such were found in the barrows of Pazyryk), nobody sits on bare ground ---------- */
const SEATS=(()=>{ const N=64, felt=(base,a,b)=>canvasTex(256,256,(c,w,h)=>{ c.fillStyle=base; c.fillRect(0,0,w,h); c.strokeStyle=a; c.lineWidth=14; c.strokeRect(18,18,w-36,h-36); c.strokeStyle=b; c.lineWidth=5; c.strokeRect(34,34,w-68,h-68); c.translate(w/2,h/2); for(let i=0;i<4;i++){ c.rotate(Math.PI/2); c.strokeStyle=i%2?a:b; c.lineWidth=11; c.lineCap='round'; c.beginPath(); c.moveTo(0,-8); c.bezierCurveTo(10,-60,58,-66,54,-34); c.bezierCurveTo(50,-14,26,-22,34,-38); c.stroke(); } c.setTransform(1,0,0,1,0,0); for(let i=0;i<5000;i++){ c.fillStyle='rgba('+(Math.random()<0.5?'20,12,8':'240,225,200')+','+rand(0.02,0.09).toFixed(3)+')'; c.fillRect(Math.random()*w,Math.random()*h,rand(1,5),1); } });
  const cg=new T3.SphereGeometry(1,20,12), p=cg.attributes.position, uv=cg.attributes.uv, S=(v,k)=>Math.sign(v)*Math.pow(Math.abs(v),k); for(let i=0;i<p.count;i++){ const x=S(p.getX(i),0.55)*0.27, z=S(p.getZ(i),0.55)*0.27, y=S(p.getY(i),0.7)*0.062; p.setXYZ(i,x*(1+0.03*Math.sin(z*40)),y+0.062-0.018*Math.exp(-(x*x+z*z)/0.02)*(y>0?1:0),z*(1+0.03*Math.sin(x*37))); uv.setXY(i,0.5+x/0.62,0.5+z/0.62); } cg.computeVertexNormals();
  const mg=new T3.CylinderGeometry(0.62,0.64,0.022,22,1).translate(0,0.011,0), q=mg.attributes.position, u2=mg.attributes.uv; for(let i=0;i<q.count;i++){ const x=q.getX(i), z=q.getZ(i), r=1+0.05*Math.sin(Math.atan2(z,x)*3+1)+0.03*Math.sin(Math.atan2(z,x)*7); q.setX(i,x*r*1.05); q.setZ(i,z*r*0.92); u2.setXY(i,0.5+x*0.7,0.5+z*0.7); }
  const mk=(g,t,n,tint)=>{ const o=new T3.InstancedMesh(g,new T3.MeshStandardMaterial({map:t,roughness:1,color:tint}),n); o.instanceMatrix.setUsage(T3.DynamicDrawUsage); o.castShadow=n===N; o.receiveShadow=true; o.frustumCulled=false; const z=new T3.Matrix4().makeScale(0,0,0), w=new T3.Color(1,1,1); for(let i=0;i<n;i++){ o.setMatrixAt(i,z); o.setColorAt(i,w); } scene.add(o); return o; };
  return {N,c:mk(cg,felt('#8a3a2a','#d8b06a','#e8d8b4'),N,'#cfc4b4'),m:mk(mg,hideTex(),N,'#7a5c42'),n:0,t:0}; })();
const SEAT_COL=['#ffffff','#b8c4d8','#d8c098','#a8b890','#e0a890'];
{ const M=new T3.Matrix4(), Q=new T3.Quaternion(), U=new V(0,1,0), Pp=new V(), Sc=new V(); let si=0;
  const seatStep=()=>{ for(let k=0;k<10;k++){ const L=campNPC, e=L[si++%Math.max(1,L.length)]; if(!e||!e.h||!e.pos) continue; const nm=e.h.clip&&e.h.clip.camp?e.h.clip.name:'', sit=/^C_Sit/.test(nm)&&!e.asleep&&!e.noSeat; if(!sit){ if(e._lift){ e.jy=0; e._lift=0; } continue; }
      if(e.seatI===undefined){ if(SEATS.n>=SEATS.N) continue; e.seatI=SEATS.n++; const c=new T3.Color(SEAT_COL[e.seatI%5]); SEATS.c.setColorAt(e.seatI,c); SEATS.c.instanceColor.needsUpdate=true; }
      const s=e.scale||1; e._lift=0.085*s; e.jy=e._lift; const id=e.pos.x.toFixed(1)+e.pos.z.toFixed(1); if(e.seatAt===id) continue; e.seatAt=id; Q.setFromAxisAngle(U,e.facing+(e.seatI%3-1)*0.12); const y=floorAt(e.pos.x,e.pos.z), bx=Math.sin(e.facing)*0.04, bz=Math.cos(e.facing)*0.04; M.compose(Pp.set(e.pos.x+bx,y+0.012,e.pos.z+bz),Q,Sc.set(s,s,s)); SEATS.c.setMatrixAt(e.seatI,M); M.compose(Pp.set(e.pos.x+bx*3,y+0.004,e.pos.z+bz*3),Q,Sc.set(s,1,s)); SEATS.m.setMatrixAt(e.seatI,M); SEATS.c.instanceMatrix.needsUpdate=SEATS.m.instanceMatrix.needsUpdate=true; } };
  const _p=FEAT.post; FEAT.post=function(real){ _p(real); seatStep(); if(XR.on||SEATS.aft) seatRaft(); };
  /* those who sit on the raft take their mats along: every frame, with its turns and its rocking (they used to be laid anew one by one, and slid) */
  const Qf=new T3.Quaternion(); function seatRaft(){ SEATS.aft=XR.on; let ch=false; for(const n in XR.f){ const e=XR.f[n]; if(!e||e.seatI===undefined) continue; ch=true; const s=e.scale||1; if(!XR.on||!e._lift||!onRaft(e.pos.x,e.pos.z)){ M.makeScale(0,0,0); SEATS.c.setMatrixAt(e.seatI,M); SEATS.m.setMatrixAt(e.seatI,M); e.seatAt=null; continue; }
      Qf.setFromAxisAngle(U,e.facing-XR.h); Q.copy(XR.g.quaternion).multiply(Qf); const bx=Math.sin(e.facing)*0.04, bz=Math.cos(e.facing)*0.04; e.seatAt=''; Pp.set(e.pos.x+bx,0,e.pos.z+bz); Pp.y=e.pos.y+0.012; M.compose(Pp,Q,Sc.set(s,s,s)); SEATS.c.setMatrixAt(e.seatI,M); Pp.set(e.pos.x+bx*3,e.pos.y+0.004,e.pos.z+bz*3); M.compose(Pp,Q,Sc.set(s,1,s)); SEATS.m.setMatrixAt(e.seatI,M); }
    if(ch) SEATS.c.instanceMatrix.needsUpdate=SEATS.m.instanceMatrix.needsUpdate=true; } }

/* ---------- walking bent low: B on the keyboard ---------- */
/* The real movement is in the clips C_Lurk, C_Creep and C_Prowl. The crouch worked out by bone below is kept for the bow, whose arms the clips would take away, and for stroking the animals */
P.sneak=false; let sneakK=0, sneakP=0; const CR_HAVE=!!(P.h.hero&&MODELS.moves&&PEOPLE&&peopleClips().C_Prowl);
function setSneak(on){ if(on&&(P.mounted||P.dead||D.on||P.air||waterDepth(P.pos.x,P.pos.z)>0.5)) on=false; if(P.sneak===on) return; P.sneak=on; if(on&&!P.sneakTold){ P.sneakTold=true; toast('Крок тихий і низький: вартові й собаки помічають пізніше. B або біг — випростатись'); } sneakBtn.textContent=on?'Встати':'Присісти'; }
const sneakBtn=document.createElement('button'); sneakBtn.type='button'; sneakBtn.textContent='Присісти'; sneakBtn.style.cssText='position:fixed;left:calc(14px + env(safe-area-inset-left,0px));bottom:calc(178px + env(safe-area-inset-bottom,0px));z-index:6;padding:9px 12px;border-radius:10px;border:1px solid rgba(240,200,120,.45);background:rgba(24,16,10,.62);color:#f2e6cc;font:600 13px system-ui,sans-serif'; sneakBtn.hidden=true; sneakBtn.addEventListener('pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); setSneak(!P.sneak); }); document.body.appendChild(sneakBtn);
window.addEventListener('keydown',e=>{ if(e.code==='KeyB'&&!e.repeat&&G.state==='play'&&!(typeof LORE!=='undefined'&&LORE.open)&&!(typeof FIST!=='undefined'&&FIST.on)) setSneak(!P.sneak); });
{ const _fm=FEAT.footMove; FEAT.footMove=function(t,dt,run){ const r=_fm(t,dt,run); if(P.sneak&&(run&&t>0||P.air||D.on||P.mounted||P.strikeT>=0)) setSneak(false); sneakK=lerp(sneakK,P.sneak||P.petLow?1:0,Math.min(1,dt*7)); CRA.on=CR_HAVE&&P.sneak&&!P.petLow&&!P.air&&!P.drawing&&!(P.shootPose>0)&&P.strikeT<0; sneakP=lerp(sneakP,(P.sneak||P.petLow)&&!CRA.on&&!P.h.clip?1:0,Math.min(1,dt*7)); return P.sneak?Math.min(r,1.75):r; };
  const _ip=FEAT.idlePose; FEAT.idlePose=function(h,p){ _ip(h,p); if(h!==P.h||P.mounted){ if(P.mounted){ sneakK=sneakP=0; CRA.on=false; } return; } if(CRA.on){ p.aLx=0; p.aLz=0.1; p.aRx=0; p.aRz=-0.1; p.uy=0; p.ux=0; p.lL=0; p.lR=0; p.hy=(p.hy||0)*0.6; } if(sneakP<0.02) return; p.by=(p.by||0)-0.36*sneakP*(h.root.scale.x||1); p.ux=(p.ux||0)+0.42*sneakP; p.bz=(p.bz||0)-0.06*sneakP; p.hx=(p.hx||0)-0.3*sneakP; };
  const _uc=updateCamera; updateCamera=function(dt){ _uc(dt); if(sneakK>0.02&&!P.mounted&&!G.cine){ camera.position.y-=0.34*sneakK; camera.updateMatrixWorld(true); } };
  const _p=FEAT.post; FEAT.post=function(real){ _p(real); const show=isTouch&&G.state==='play'&&!P.mounted&&!D.on; if(sneakBtn.hidden===show) sneakBtn.hidden=!show; if(P.mounted&&P.sneak) setSneak(false); }; }
/* the feet are planted by bone: they stand on the ground, step low from the heel, and the knees go forward and a little out */
const CRL={ph:0,B:null,Q:{},R:{},H:0.1,W:{L:0.13,R:-0.13},rest:null};
function crouchLegs(h){ if(!CRL.B){ const g={}; h.root.traverse(o=>{ const m=o.isBone&&/^(UpperLeg|LowerLeg|Foot)\.?([LR])$/.exec(o.name); if(m) (g[m[2]]=g[m[2]]||{})[m[1]]=o; }); if(!g.L||!g.R||!g.L.Foot||!g.R.Foot) return; CRL.B={L:[g.L.UpperLeg,g.L.LowerLeg,g.L.Foot],R:[g.R.UpperLeg,g.R.LowerLeg,g.R.Foot]}; }
  if(sneakP<0.02||P.mounted||P.air||h.riding) { if(CRL.rest||P.speed>0.05||h.clip||P.mounted||P.air||h.anim!=='Idle') return; }
  const yaw=h.root.rotation.y, sc=h.root.scale.x||1, ry=new T3.Quaternion().setFromAxisAngle(new V(0,1,0),yaw), rp=h.root.position; h.root.updateMatrixWorld(true);
  if(!CRL.rest){ CRL.rest={}; const inv=ry.clone().invert(); for(const s of ['L','R']){ const f=CRL.B[s][2], q=f.getWorldPosition(new V()); CRL.rest[s]={q:inv.clone().multiply(f.getWorldQuaternion(new T3.Quaternion())),h:clamp((q.y-rp.y)/sc,0.05,0.16)}; } if(sneakP<0.02) return; }
  const F=new V(Math.sin(yaw),0,Math.cos(yaw)), Lf=new V(Math.cos(yaw),0,-Math.sin(yaw)), mv=clamp((P.speed||0)/0.6,0,1), w=smooth(0,1,sneakP), S=0.62;
  for(const s of ['L','R']){ const B=CRL.B[s], g=s==='L'?1:-1, u=((CRL.ph+(s==='L'?0:0.5))%1+1)%1, st=u<0.6, v=st?u/0.6:(u-0.6)/0.4, sw=st?0:Math.sin(v*Math.PI), x=lerp(s==='L'?0.24:-0.20,(st?0.5-v:smooth(0,1,v)-0.5)*S+0.02,mv), heel=lerp(s==='L'?0:0.5,st?smooth(0.55,1,v)*0.55:(1-v)*0.55-0.15*v*sw,mv);
    const T=rp.clone().addScaledVector(F,x*sc).addScaledVector(Lf,g*0.13*sc), fl=floorAt(T.x,T.z), y0=Math.abs(fl-P.pos.y)<0.35?fl:P.pos.y; T.y=y0+(CRL.rest[s].h+Math.max(0,heel)*0.13+0.09*sw*mv)*sc; const q0=B.map(b=>b.quaternion.clone()); if(!CRL.f0) CRL.f0={}; if(!CRL.f0[s]) CRL.f0[s]=B[2].quaternion.clone();
    ik2(B[0],B[1],B[2],T,F.clone().addScaledVector(Lf,g*0.28).add(new V(0,0.1,0)),1); const Q=new T3.Quaternion().setFromAxisAngle(Lf,heel).multiply(ry).multiply(CRL.rest[s].q); B[2].quaternion.copy(B[1].getWorldQuaternion(new T3.Quaternion()).invert().multiply(Q)); B.forEach((b,i)=>b.quaternion.copy(q0[i].slerp(b.quaternion,w))); B[0].updateMatrixWorld(true); } }
{ const _h=P.h, _s=_h.sync; _h.sync=function(dt){ if(CRL.f0){ for(const s in CRL.f0) CRL.B[s][2].quaternion.copy(CRL.f0[s]); CRL.f0=null; } _s.call(this,dt); if(sneakP>0.02) CRL.ph=(CRL.ph+(P.speed||0)*dt*0.6/0.62)%1; crouchLegs(_h); }; }
