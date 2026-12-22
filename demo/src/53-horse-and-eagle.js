/* =====================================================================================================
   TWO PASTIMES OF THE STEPPE
   A. The wild horses (Herodotus IV.52: wild white horses graze by the lake from which the Hypanis flows).
      Come up on foot and freeze while the horse looks at you, then stay on its back until it gives in.
      The horse is yours for good, with a name and a gift of its own; the others wait in the camp.
   B. The hunt with the berkut: Argis stays by the falconer, and the player flies the eagle.
   ===================================================================================================== */
/* a small panel at the bottom for both games: a title, a bar and a mark that moves along it */
const miniEl=(()=>{ const st=document.createElement('style'); st.textContent='#mini{position:fixed;left:50%;bottom:calc(74px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:4;width:min(320px,70vw);text-align:center;pointer-events:none;color:var(--ink);font:600 15px var(--body);text-shadow:0 1px 3px #000}#mini[hidden]{display:none}#mini .b{position:relative;height:8px;margin-top:7px;background:rgba(14,10,15,.6);border:1px solid rgba(242,232,213,.35)}#mini .b i{position:absolute;left:0;top:0;bottom:0;width:100%;transform-origin:0 50%;background:#f2c65c}#mini .b u{position:absolute;top:-5px;bottom:-5px;width:4px;margin-left:-2px;background:#fff;box-shadow:0 0 4px #000}#mini .b em{position:absolute;top:0;bottom:0;left:32%;width:36%;background:rgba(120,200,110,.5)}#mini small{display:block;margin-top:6px;font-weight:400;color:#d8ccb4}'; document.head.appendChild(st);
  const d=document.createElement('div'); d.id='mini'; d.hidden=true; d.innerHTML='<span></span><div class="b"><em></em><i></i><u></u></div><small></small>'; document.body.appendChild(d); const q=s=>d.querySelector(s); return {d,t:q('span'),z:q('em'),i:q('i'),u:q('u'),s:q('small')}; })();
/* fill 0..1 or null, mark -1..1 or null */
function mini(title,fill,mark,note,col){ miniEl.d.hidden=false; setT(miniEl.t,title); setT(miniEl.s,note||''); miniEl.i.hidden=fill==null; if(fill!=null){ setS(miniEl.i,'transform','scaleX('+clamp(fill,0,1).toFixed(3)+')'); setS(miniEl.i,'background',col||'#f2c65c'); } miniEl.u.hidden=miniEl.z.hidden=mark==null; if(mark!=null) setS(miniEl.u,'left',(50+clamp(mark,-1,1)*50).toFixed(1)+'%'); }
const miniOff=()=>{ if(!miniEl.d.hidden) miniEl.d.hidden=true; };
const steerIn=()=>clamp((keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+stick.x,-1,1);

/* ---------- A. horses ---------- */
const WILDP={x:108,z:364};
const HKIND={
  bay:{n:'Гнідий',coat:'#6b4428',mane:'#2a1a10',v:1,st:1,f:1},
  white:{t:'Білий дикий кінь',coat:'#b9b09e',mane:'#a89d88',v:1.02,st:0.9,f:0.35,hard:1,perk:'майже не боїться вогню й натовпу'},
  dun:{t:'Буланий дикий кінь',coat:'#c39a55',mane:'#33241a',v:1,st:0.45,f:0.85,hard:0.82,perk:'удвічі довше тримає галоп'},
  black:{t:'Вороний дикий кінь',coat:'#25201f',mane:'#0e0c0c',v:1.13,st:1,f:1,hard:1.22,perk:'найшвидший у степу'}};
HKIND.bay.H=P.H; HKIND.bay.at=null;
const TAM={wild:[],ride:null,built:false,seen:false,tip:0,tick:0};
const horseName=k=>k==='bay'?'Гнідий':STABLE.own[k]||HKIND[k].t;
const wildOn=()=>['mount','scout','free'].includes(G.phase)&&!NET.on&&!G.duelOn&&!G.night;
function kindHorse(k){ const K=HKIND[k]; if(!K.H){ K.H=makeHorse(K.coat,K.mane,null); K.H.root.visible=false; scene.add(K.H.root); } return K.H; }
function buildWild(){ if(TAM.built) return; TAM.built=true; [['dun',-9,-6],['white',7,3],['black',-3,13]].forEach(([k,x,z],i)=>{ if(STABLE.own[k]) return; const p=new V(WILDP.x+x,0,WILDP.z+z); TAM.wild.push({k,H:kindHorse(k),home:{x:p.x,z:p.z},pos:p,facing:rand(0,TAU),sp:0,st:'graze',t:rand(2,5),wary:0}); }); }
/* the horse under the saddle changes: everything else in the game keeps using P.H */
function swapHorse(k){ const H=kindHorse(k), was=P.mounted, old=P.H; if(was&&P.h.root.parent) P.h.root.parent.remove(P.h.root); P.H=H; H.root.visible=true; if(H.root.parent!==scene) scene.add(H.root); H.rig.rotation.set(0,0,0); const K=HKIND[k]; P.ride={v:K.v,st:K.st,f:K.f}; if(was) seatRider(P.h,H); if(old!==H) old.rig.rotation.set(0,0,0); }
function setHorse(k){ STABLE.cur=k; swapHorse(k); standHorses(); }
/* the horses that rest stand by the hitching rail in the camp */
const STALL=(()=>{ const a=0.28, r0=TETHER.length?Math.hypot(TETHER[0].H.root.position.x-CAMP.x,TETHER[0].H.root.position.z-CAMP.z):48; return i=>{ const r=r0-7.5, x=CAMP.x+Math.sin(a)*r+Math.cos(a)*(5.5+i*3), z=CAMP.z+Math.cos(a)*r-Math.sin(a)*(5.5+i*3); return {x,z}; }; })();
function standHorses(){ let i=0; for(const k in HKIND){ const K=HKIND[k]; if(k===STABLE.cur||k!=='bay'&&!STABLE.own[k]){ K.at=null; continue; } if(TAM.ride) continue; K.at=STALL(i++); const H=kindHorse(k); H.root.visible=true; H.root.position.set(K.at.x,groundH(K.at.x,K.at.z),K.at.z); H.root.rotation.y=0.28+Math.PI*0.85; } }
function changeTo(k){ const K=HKIND[k], at=K.at; if(!at||P.mounted) return; const from=STABLE.cur; setHorse(k); HS.pos.set(at.x,0,at.z); HS.heading=0.28+Math.PI*0.85; HS.speed=0; HS.called=false; P.stamina=100; P.tired=false; P.horseFed=0; sfx.neigh(); toast(horseName(k)+' під сідлом'+(K.perk?': '+K.perk:'')); if(from!==k) writeSave(); }

function scareWild(w,n){ w.wary=0; w.st='flee'; w.t=3.4; w.dir=Math.atan2(w.pos.x-P.pos.x,w.pos.z-P.pos.z)+rand(-0.4,0.4); if(!n){ sfx.neigh(); for(const o of TAM.wild) if(o!==w&&Math.hypot(o.pos.x-w.pos.x,o.pos.z-w.pos.z)<16) scareWild(o,true); } }
function wildTick(dt){ if(!TAM.built){ if(wildOn()&&Math.hypot(P.pos.x-WILDP.x,P.pos.z-WILDP.z)<170) buildWild(); else return; }
  const cd=Math.hypot(WILDP.x-camera.position.x,WILDP.z-camera.position.z), show=cd<230&&!HAWK.on; let near=null, nd=27;
  for(const w of TAM.wild){ if(TAM.ride&&TAM.ride.w===w) continue; w.H.root.visible=show; if(!show) continue; const dx=P.pos.x-w.pos.x, dz=P.pos.z-w.pos.z, d=Math.hypot(dx,dz), on=wildOn()&&G.state==='play'&&!TAM.ride&&!G.cine&&!P.dead; let sp=0; w.t-=dt;
    if(w.st==='flee'){ sp=12; w.facing=turnTo(w.facing,w.dir,3*dt); if(w.t<=0||Math.hypot(w.pos.x-WILDP.x,w.pos.z-WILDP.z)>70){ w.st='back'; w.t=rand(4,7); } }
    else if(w.st==='back'){ if(w.t<0){ const hx=w.home.x-w.pos.x, hz=w.home.z-w.pos.z; w.facing=turnTo(w.facing,Math.atan2(hx,hz),2*dt); sp=3.2; if(Math.hypot(hx,hz)<3||d<20){ w.st='graze'; w.t=rand(3,5); } } }
    else if(w.st==='graze'){ if(w.t<0.5&&!w.snort&&d<30){ w.snort=true; if(!playSample('snort',0.4,1)) noise(0.12,300,900,0.7,0.1); } if(w.t<=0){ w.st='look'; w.t=rand(1.7,2.7); w.snort=false; } }
    else { if(d<34) w.facing=turnTo(w.facing,Math.atan2(dx,dz),2.6*dt); if(w.t<=0){ w.st='graze'; w.t=rand(3,5.2)/HKIND[w.k].hard; } }
    if(on&&(w.st==='graze'||w.st==='look')&&d<34){ if(P.mounted){ if(d<30){ scareWild(w); if(!TAM.tip||G.time-TAM.tip>25){ TAM.tip=G.time; toast('Дикі коні бояться вершника. Злізь і підійди пішки'); } } }
      else if(d<27){ const v=P.footSpeed!=null?P.footSpeed:0, hard=HKIND[w.k].hard; w.wary+=dt*hard*(w.st==='look'?(v>0.5?(26+v*9)*(1.25-d/45):d<6?5:-2):v>4.2?46:v>0.5?6:-7); w.wary=Math.max(0,w.wary); if(w.wary>=100) scareWild(w); else if(d<nd){ nd=d; near=w; } } }
    else w.wary=Math.max(0,w.wary-dt*10);
    w.sp=lerp(w.sp,sp,Math.min(1,dt*3)); w.pos.x+=Math.sin(w.facing)*w.sp*dt; w.pos.z+=Math.cos(w.facing)*w.sp*dt; if(w.sp>0.2) pushOut(w.pos,1); w.pos.y=groundH(w.pos.x,w.pos.z); w.H.root.position.copy(w.pos); w.H.root.rotation.y=w.facing; animHorse(w.H,dt,w.sp,w.st==='graze'); }
  TAM.near=near; if(near) mini(near.st==='look'?'Дивиться на тебе: завмри':'Пасеться: підходь',near.wary/100,null,HKIND[near.k].t+' · '+HKIND[near.k].perk,near.wary>65?'#d8523a':'#f2c65c'); else if(!TAM.ride&&!HAWK.on) miniOff();
  if(!TAM.seen&&TAM.wild.length&&wildOn()&&Math.hypot(P.pos.x-WILDP.x,P.pos.z-WILDP.z)<95){ TAM.seen=true; codexOpen('wildhorses'); addOpt('wild','Приборкай дикого коня'); bark('Аргіс',LINE('games.arhis.01'),3.6); } }

/* on its back: lean against the pull, it tires sooner while you sit straight */
function rideWild(w){ if(P.mounted||TAM.ride) return; const k=w.k; TAM.ride={w,k,t:0,bal:0,vb:0,left:100,buck:0.8,from:STABLE.cur,old:{x:HS.pos.x,z:HS.pos.z,h:HS.heading}}; miniOff(); const o=kindHorse(STABLE.cur); HS.called=false; TAM.stay=o; HS.pos.copy(w.pos); HS.heading=w.facing; w.H.root.rotation.y=w.facing; swapHorse(k); P.ride={v:1,st:0,f:0}; mountHorse(); P.jv=4; P.air=true; CAM.yaw=P.heading; sfx.neigh(); G.shake=0.3; banner('Тримайся!',isTouch?'Відхиляй стік проти нахилу':'A і D: відхиляйся проти нахилу',2.6); }
function tameTick(dt){ const R=TAM.ride, K=HKIND[R.k], hard=K.hard; R.t+=dt; const ox=P.pos.x, oz=P.pos.z, p=basePose(); P.iframes=1; P.fear=0;
  R.buck-=dt; if(R.buck<=0){ R.buck=rand(0.95,1.7)/hard; R.vb+=(Math.random()<0.5?-1:1)*rand(0.7,1.25)*hard; R.hop=0.5; R.turn=rand(-2.2,2.2); if(!P.air){ P.jv=rand(2.6,4.2); P.air=true; } if(Math.random()<0.25) sfx.neigh(); }
  R.vb+=(R.bal*1.25*hard+steerIn()*3.6)*dt; R.vb*=Math.exp(-1.1*dt); R.bal+=R.vb*dt; const a=Math.abs(R.bal); R.left-=dt*(a<0.36?8:a<0.7?4:0)/hard;
  const hx=WILDP.x-P.pos.x, hz=WILDP.z-P.pos.z; let want=P.heading+(R.turn||0)*0.5; if(Math.hypot(hx,hz)>48) want=Math.atan2(hx,hz); P.heading=turnTo(P.heading,want,1.9*dt); P.speed=lerp(P.speed,5+R.left*0.07,Math.min(1,dt*2));
  finishRide(p,dt,ox,oz); R.hop=Math.max(0,(R.hop||0)-dt); P.H.rig.rotation.x=Math.sin(R.t*9)*(0.1+R.hop*0.75)*(0.4+R.left/140); P.h.root.rotation.z=-R.bal*0.62; P.h.root.rotation.x=-Math.sin(R.t*9)*0.12;
  if(performance.now()-CAM.lastInput>700) CAM.yaw=turnTo(CAM.yaw,P.heading,1.6*dt); mini(a>0.7?'Падаєш! Тягни в інший бік':'Тримай рівновагу',null,R.bal,'Норов коня: '+Math.max(0,Math.ceil(R.left))+'%');
  if(a>=1) thrown(); else if(R.left<=0) tamed(); }
function unseat(){ const R=TAM.ride; P.h.root.rotation.set(0,0,0); P.speed=0; P.air=false; P.jv=0; P.pos.y=groundH(P.pos.x,P.pos.z); dismountHorse(); P.H.rig.rotation.set(0,0,0); R.w.pos.copy(HS.pos); return R; }
function thrown(){ const R=unseat(); const side=R.bal>0?-1:1; swapHorse(R.from); HS.pos.set(R.old.x,0,R.old.z); HS.heading=R.old.h; HS.speed=0; TAM.ride=null; TAM.stay=null; P.pos.x+=side*Math.cos(P.heading)*1.4; P.pos.z-=side*Math.sin(P.heading)*1.4; P.hp=Math.max(15,P.hp-10); P.flash=1; G.shake=0.6; sfx.hurt(); hoofDust(P.pos,P.heading,12); scareWild(R.w,true); miniOff(); TAM.falls=(TAM.falls||0)+1; toast('Кінь скинув тебе. Зачекай, поки він заспокоїться',true); if(TAM.falls===1) bark('Аргіс',LINE('games.arhis.02'),2.8); }
function tamed(){ const R=TAM.ride, k=R.k, w=R.w; P.speed=0; P.h.root.rotation.set(0,0,0); P.H.rig.rotation.set(0,0,0); P.air=false; P.jv=0; miniOff(); TAM.wild=TAM.wild.filter(o=>o!==w); TAM.ride=null; TAM.stay=null; STABLE.own[k]=WILD_NAMES[k][0]; setHorse(k); P.fear=0; P.stamina=100; sfx.neigh(); for(const o of TAM.wild) if(o.st!=='flee') scareWild(o,true);
  const h=P.heading, fx=Math.sin(h), fz=Math.cos(h), x=P.pos.x, z=P.pos.z, e={pos:P.pos,facing:h,far:5.4,h:null};
  playScene([{d:4.4,p:[[x+fx*6+fz*3,1.5,z+fz*6-fx*3],[x+fx*4.6+fz*3.4,2.1,z+fz*4.6-fx*3.4]],l:[[x,2,z],[x+fx*0.6,2.2,z+fz*0.6]],say:[['Аргіс',LINE('games.arhis.03'),4]]}],()=>{
    const pick=n=>()=>{ STABLE.own[k]=n; setOpt('wild','done'); addWill(12,'приборкав дикого коня'); banner(n,'Твій кінь: '+HKIND[k].perk,3.6); toast('Старий кінь сам піде до табору. Змінити коня можна там, біля конов\'язі'); writeSave(); };
    ask({e,who:HKIND[k].t,text:'Кінь стих і слухає твій голос. Як ти його назвеш?',opts:WILD_NAMES[k].map(n=>({t:n,go:pick(n)}))}); }); }
{ const _u=updatePlayer; updatePlayer=function(dt){ if(TAM.ride&&!P.dead){ if(P.mounted) tameTick(dt); return; } const x=P.pos.x, z=P.pos.z; _u(dt); if(!P.mounted) P.footSpeed=lerp(P.footSpeed||0,Math.hypot(P.pos.x-x,P.pos.z-z)/Math.max(dt,1e-3),Math.min(1,dt*9)); }; }
const busyGame=()=>!!TAM.ride||HAWK.on;
{ const _t=toggleHorse; toggleHorse=function(){ if(!busyGame()) _t(); }; const _j=doJump; doJump=function(){ if(!busyGame()) _j(); }; const _b=bowDown; bowDown=function(){ if(!busyGame()) _b(); }; const _a=FEAT.atkDown; FEAT.atkDown=function(){ if(!busyGame()) _a(); }; const _q=toggleArcher; toggleArcher=function(){ if(!busyGame()) _q(); }; }
{ const _s=scoreWanted; scoreWanted=function(real){ return TAM.ride&&G.state==='play'?'battle':_s(real); }; }
CODEX.push({id:'wildhorses',t:'Дикі білі коні',s:'Геродот, IV.52',x:'Річка Гіпаніс, нинішній Південний Буг, за словами Геродота витікає з великого озера, а довкола нього пасуться дикі білі коні. Озеро справедливо звуть матір\'ю Гіпаніса. Прирученого коня скіф не міняв легко: у курганах вождів коней ховали поруч із господарем. Клички коней у грі вигадані.'});

/* ---------- B. the eagle ---------- */
const HAWK={on:false,t:0,pts:0,prey:[],pos:new V(),h:0,y:15,vy:0,sp:14,dive:0,hold:null}, HGR={x:112,z:466,r:52};
const HAWKT=75, HAWKGOAL=5;
function mkPrey(fox){ const g=new T3.Group(), fur=mat(fox?'#b8602a':'#a08a66'), lt=mat('#e8dfcc'), k=fox?1.35:1; const add=(geo,m,x,y,z,sx,sy,sz)=>{ const o=new T3.Mesh(geo,m); o.position.set(x,y,z); o.scale.set(sx||1,sy||1,sz||1); g.add(o); return o; }, sp=new T3.SphereGeometry(0.16,7,5);
  add(sp,fur,0,0.2,0,0.85,0.9,1.6); add(sp,fur,0,0.32,0.27,0.6,0.6,0.75); if(fox){ add(sp,fur,0,0.24,-0.42,0.45,0.45,1.5); add(sp,lt,0,0.24,-0.66,0.35,0.35,0.6); } else add(sp,lt,0,0.26,-0.24,0.4,0.4,0.4); for(const s of [-1,1]) add(new T3.ConeGeometry(0.035,fox?0.12:0.26,4),fur,s*0.06,fox?0.44:0.52,0.22);
  const ring=new T3.Mesh(new T3.RingGeometry(0.62,0.78,24).rotateX(-Math.PI/2),new T3.MeshBasicMaterial({color:fox?'#ff9a4a':'#ffe9a8',transparent:true,opacity:0.75,depthTest:false})); ring.position.y=0.15; ring.renderOrder=5; g.scale.setScalar(k*1.25); g.add(ring); g.visible=false; scene.add(g); return {g,ring,fox,pos:new V(),h:0,st:'sit',t:0,sp:0,zig:0,gone:0}; }
function placePrey(q){ for(let i=0;i<30;i++){ const a=rand(0,TAU), r=Math.sqrt(Math.random())*HGR.r; q.pos.set(HGR.x+Math.sin(a)*r,0,HGR.z+Math.cos(a)*r); if(Math.hypot(q.pos.x-HAWK.pos.x,q.pos.z-HAWK.pos.z)>16&&Math.abs(q.pos.x)<205&&q.pos.z<540) break; } q.st='sit'; q.t=rand(1,5); q.sp=0; q.h=rand(0,TAU); q.gone=0; q.g.visible=true; }
let aimRing=null;
function hawkBuild(){ if(!HAWK.b){ HAWK.b=makeEagle(); HAWK.b.g.scale.setScalar(1.25); scene.add(HAWK.b.g); for(let i=0;i<10;i++) HAWK.prey.push(mkPrey(i>7)); aimRing=new T3.Mesh(new T3.RingGeometry(1.5,1.85,32).rotateX(-Math.PI/2),new T3.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0.6,depthTest:false})); aimRing.renderOrder=6; aimRing.visible=HAWK.b.g.visible=false; scene.add(aimRing); } }
hawkBuild();   /* made with the world, so that the first flight does not begin without the bird */
function hawkStart(){ if(HAWK.on) return; hawkBuild();
  if(P.drawing){ P.drawing=false; aimLine.visible=false; } HAWK.on=true; HAWK.t=HAWKT; HAWK.pts=0; HAWK.n=0; HAWK.dive=0; HAWK.y=17; HAWK.vy=0; HAWK.hold=null; HAWK.h=Math.atan2(HGR.x-FALC.e.pos.x,HGR.z-FALC.e.pos.z); HAWK.pos.set(HGR.x-Math.sin(HAWK.h)*46,0,HGR.z-Math.cos(HAWK.h)*46); HAWK.bank=0; for(const q of HAWK.prey) placePrey(q); HAWK.b.g.visible=true; for(const o of [HAWK.b.g,...HAWK.prey.map(q=>q.g)]) o.traverse(m=>m.layers.set(0)); /* the far-away culling had put them aside */ HAWK.yaw=CAM.yaw; HAWK.roll=0;
  FALC.state='perch'; FALC.t=60; FALC.fly.g.visible=false; HAWK.cine=G.cine={t:0,dur:99,pos:new V(),look:new V()}; CAM.init=false; document.body.classList.add('hunt'); codexOpen('hare'); if(SND.eagle) SND.eagle(1,0); hawkCam(1); banner('Полювання з беркутом',isTouch?'Стік: повертай. «Дія»: падай на здобич':'A, D або миша: повертай. Пробіл: падай на здобич',2.6); }
{ const st=document.createElement('style'); st.textContent='body.hunt #hud .vitals,body.hunt #hud .objective,body.hunt #hud .will,body.hunt .qmark,body.hunt .talkmk,body.hunt .ind,body.hunt .sidemk{opacity:0!important}'; document.head.appendChild(st); }
const diveKey=()=>keys.Space||keys.KeyE||keys.KeyS||HAWK.mouse||actHeld;
const NEARBY=m=>{ m.layers.set(0); };
function hawkTick(dt){ const B=HAWK.b, H=HAWK, S=G.cine; if(S!==H.cine){ hawkStop(false); return; } H.t-=dt; P.iframes=1;
  const dy=clamp(angDiff(H.yaw,CAM.yaw)*-1,-0.25,0.25); H.yaw=CAM.yaw; H.roll=clamp((H.roll||0)*Math.exp(-5*dt)+dy*2.6,-1,1); const turn=clamp(steerIn()+H.roll,-1,1); H.bank=lerp(H.bank,turn,Math.min(1,dt*4)); H.h-=H.bank*(H.dive?1.15:1.55)*dt;
  const gd=Math.hypot(H.pos.x-HGR.x,H.pos.z-HGR.z); if(gd>HGR.r+26&&!H.dive){ H.h=turnTo(H.h,Math.atan2(HGR.x-H.pos.x,HGR.z-H.pos.z),1.6*dt); }
  if(!H.dive&&H.y>9&&diveKey()&&!H.hold){ H.dive=1; noise(0.7,300,1800,0.8,0.12); } if(H.dive){ H.vy=lerp(H.vy,-15,Math.min(1,dt*4)); H.sp=lerp(H.sp,20,Math.min(1,dt*3)); } else { H.vy=lerp(H.vy,H.y<16?7:H.y>18?-3:0,Math.min(1,dt*2.4)); H.sp=lerp(H.sp,H.y<12?11:14,Math.min(1,dt*2)); }
  const fall=H.dive?H.y/Math.max(4,-H.vy):H.y/12.5, rx=H.pos.x+Math.sin(H.h)*fall*(H.dive?H.sp:17.5), rz=H.pos.z+Math.cos(H.h)*fall*(H.dive?H.sp:17.5); let best=null, bd=7;
  for(const q of H.prey){ if(q.gone>0) continue; const d=Math.hypot(q.pos.x-rx,q.pos.z-rz); if(d<bd){ bd=d; best=q; } }
  if(H.dive&&best){ H.h=turnTo(H.h,Math.atan2(best.pos.x-H.pos.x,best.pos.z-H.pos.z),1.5*dt); const dl=Math.hypot(best.pos.x-H.pos.x,best.pos.z-H.pos.z); H.sp=lerp(H.sp,clamp(dl/Math.max(0.15,fall),8,24),Math.min(1,dt*5)); }
  H.pos.x+=Math.sin(H.h)*H.sp*dt; H.pos.z+=Math.cos(H.h)*H.sp*dt; H.y+=H.vy*dt;
  if(H.dive&&H.y<1.9) for(const q of H.prey) if(!q.gone&&Math.hypot(q.pos.x-H.pos.x,q.pos.z-H.pos.z)<2.5){ q.gone=99; H.hold=q; H.holdT=1.7; H.dive=0; H.vy=6; const n=q.fox?2:1; H.pts+=n; H.n++; H.t+=1.5; floatText(q.pos.x,groundH(q.pos.x,q.pos.z)+2.2,q.pos.z,q.fox?'Лисиця +2':'Заєць +1','info'); if(!playSample('thud',0.6,1)) noise(0.12,200,700,1,0.25); if(SND.eagle) SND.eagle(0.8,0); hoofDust(q.pos,H.h,8); q.ring.visible=false; break; }
  if(H.dive&&H.y<0.7){ H.dive=0; H.vy=5; hoofDust(H.pos,H.h,8); noise(0.15,200,800,0.8,0.16); } H.y=Math.max(0.6,H.y);
  const gy=groundH(H.pos.x,H.pos.z); H.pos.y=Math.max(gy,WATER_Y)+H.y; B.g.traverse(NEARBY); B.g.position.copy(H.pos); B.g.rotation.set(0,H.h,0); B.g.rotateX(H.dive?0.75:-clamp(H.vy*0.05,-0.3,0.4)); B.g.rotateZ(H.bank*0.65);
  if(H.dive){ for(const w of B.W){ w.sh.rotation.z=w.s*0.25; w.sh.rotation.y=w.s*0.85; } } else { for(const w of B.W) w.sh.rotation.y=lerp(w.sh.rotation.y,0,Math.min(1,dt*6)); const f=H.vy>1.5||H.hold; B.flap(f?Math.sin(G.clock*11):Math.sin(G.clock*1.1)*0.05,f?0.05:0.15); }
  if(H.hold){ const q=H.hold; H.holdT-=dt; q.g.position.set(H.pos.x,H.pos.y-0.55,H.pos.z); q.g.rotation.set(0.5,H.h,0); if(H.holdT<=0){ H.hold=null; q.ring.visible=true; placePrey(q); } }
  for(const q of H.prey){ if(q.gone) continue; q.t-=dt; const d=Math.hypot(q.pos.x-H.pos.x,q.pos.z-H.pos.z); if(q.st!=='run'&&(d<9&&H.y<11||H.dive&&d<15&&H.y<9)){ q.st='run'; q.t=rand(1.8,3); q.h=Math.atan2(q.pos.x-H.pos.x,q.pos.z-H.pos.z)+rand(-0.9,0.9); }
    let v=0; if(q.st==='run'){ q.zig+=dt*6; v=q.fox?8:6.8; q.h+=Math.cos(q.zig)*2.4*dt; if(q.t<=0){ q.st='sit'; q.t=rand(1,3); } } else if(q.st==='hop'){ v=2.2; if(q.t<=0){ q.st='sit'; q.t=rand(1.5,4); } } else if(q.t<=0){ q.st='hop'; q.t=rand(0.8,1.8); q.h+=rand(-1.4,1.4); }
    if(Math.hypot(q.pos.x-HGR.x,q.pos.z-HGR.z)>HGR.r+8) q.h=turnTo(q.h,Math.atan2(HGR.x-q.pos.x,HGR.z-q.pos.z),5*dt); q.sp=lerp(q.sp,v,Math.min(1,dt*7)); q.pos.x+=Math.sin(q.h)*q.sp*dt; q.pos.z+=Math.cos(q.h)*q.sp*dt; pushOut(q.pos,0.4); const hop=Math.abs(Math.sin(G.clock*(q.sp>4?11:7)+q.zig))*Math.min(0.35,q.sp*0.08); q.g.position.set(q.pos.x,groundH(q.pos.x,q.pos.z)+hop,q.pos.z); q.g.rotation.set(q.sp>2?-0.2+hop:0,q.h,0); q.ring.position.y=0.15-hop; q.ring.material.opacity=q===best?1:0.6; }
  aimRing.visible=!H.hold&&H.y>3; aimRing.position.set(best&&bd<3?best.pos.x:rx,groundH(rx,rz)+0.25,best&&bd<3?best.pos.z:rz); aimRing.material.color.set(best&&bd<3?'#ff6a4a':'#ffffff');
  hawkCam(Math.min(1,dt*5)); mini('Здобич: '+H.pts+' / '+HAWKGOAL+' · '+Math.max(0,Math.ceil(H.t))+' с',H.t/HAWKT,null,best&&bd<3?'Падай!':isTouch?'Наведи коло на здобич':'Наведи коло на здобич · X: завершити',H.t<12?'#d8523a':'#f2c65c'); if(H.t<=0&&!H.dive||keys.KeyX) hawkStop(true); }
function hawkCam(k){ const H=HAWK, C=H.cine, fx=Math.sin(H.h), fz=Math.cos(H.h), gy=Math.max(groundH(H.pos.x,H.pos.z),WATER_Y), y=gy+H.y; H.cy=k>=1||H.cy==null?y:lerp(H.cy,y,k); H.ch=k>=1||H.ch==null?H.h:H.ch+angDiff(H.ch,H.h)*k; const cx=Math.sin(H.ch), cz=Math.cos(H.ch), px=H.pos.x-cx*7.5, pz=H.pos.z-cz*7.5; C.pos.set(px,Math.max(H.cy+3.4,groundH(px,pz)+1.6),pz); C.look.set(H.pos.x+fx*7,H.cy-H.y*0.42+0.4,H.pos.z+fz*7); }
function hawkStop(done){ const H=HAWK; if(!H.on) return; H.on=false; H.cy=H.ch=null; document.body.classList.remove('hunt'); H.b.g.visible=false; aimRing.visible=false; for(const q of H.prey) q.g.visible=false; if(G.cine===H.cine) G.cine=null; H.cine=null; CAM.init=false; CAM.soft=0; miniOff(); FALC.per.g.visible=true; H.mouse=false; for(const k in keys) keys[k]=false; actHeld=false; if(!done) return;
  const n=H.pts, rec=n>STABLE.hawk, first=STABLE.hawk<HAWKGOAL&&n>=HAWKGOAL; if(rec) STABLE.hawk=n; if(first) addWill(8,'полював із беркутом'); writeSave(); if(P.mounted) dismountHorse();
  const L=[['Беркутник',n>=12?LINE('games.berkutnyk.01'):n>=HAWKGOAL?LINE('games.berkutnyk.02'):n>0?LINE('games.berkutnyk.03'):LINE('games.berkutnyk.04'),4.4]]; if(first) L.push(['Беркутник',LINE('games.berkutnyk.05'),4]);
  speak(FALC.e,L,()=>{ if(rec) toast('Найкраще полювання: '+n); if(first) banner('Беркут із тобою','Птах кружляє над Аргісом і кричить, коли бачить ворогів',4); }); }
window.addEventListener('pointerdown',e=>{ if(HAWK.on&&G.state==='play'&&e.pointerType==='mouse'&&e.button===0) HAWK.mouse=true; },true);
window.addEventListener('pointerup',()=>{ HAWK.mouse=false; },true);
function falconerTalk(){ const e=FALC.e; if(P.mounted) return; ask({e,who:'Беркутник',text:STABLE.hawk?LINE('games.berkutnyk.06'):LINE('games.berkutnyk.07'),opts:[
  {t:LINE('games.arhis.04'),s:'Полювання: '+HAWKGOAL+' здобичей за '+HAWKT+' секунд'+(STABLE.hawk?'. Найкраще: '+STABLE.hawk:''),go:hawkStart},
  {t:LINE('games.arhis.05'),s:'Розпитати',go:()=>speak(e,[['Беркутник',LINE('games.berkutnyk.08'),5]])},
  {t:LINE('games.arhis.06'),s:'',go:()=>{}}]}); }
CODEX.push({id:'hare',t:'Заєць перед битвою',s:'Геродот, IV.134',x:'Одного разу скіфи вишикувалися проти персів до бою. Між лавами вибіг заєць, і скіфи з криком кинулися його ловити. Дарій спитав, що то за галас, а почувши відповідь, сказав: «Ці люди нас зневажають». Того ж дня він вирішив відступати. Полювання з ловчим птахом у грі: художня вільність.'});
/* a tamed eagle circles over Argis and cries out when it sees riders */
let cryT=0;
{ const _w=wildEagle; wildEagle=function(dt,day){ if(HAWK.on){ WILD.g.visible=false; return; } const mine=STABLE.hawk>=HAWKGOAL&&!NET.on; if(mine&&G.state==='play'){ const k=Math.min(1,dt*0.35); WE.cx=lerp(WE.cx,P.pos.x,k); WE.cz=lerp(WE.cz,P.pos.z,k); } _w(dt,day); if(mine&&WILD.g.visible){ const k=0.42, x=WE.cx+(WILD.g.position.x-WE.cx)*k, z=WE.cz+(WILD.g.position.z-WE.cz)*k; WILD.g.position.set(x,groundH(WE.cx,WE.cz)+30+Math.sin(G.clock*0.1)*4,z);
      cryT-=dt; if(cryT<=0&&G.state==='play'&&!G.cine){ cryT=2; for(const e of ents){ if(!e.hostile||e.dead||e.eagled||!e.root||!e.root.visible||G.alarm||G.night||!['scout','mount','burn'].includes(G.phase)) continue; const d=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(d<130&&d>25){ for(const o of ents) if(o.hostile&&Math.hypot(o.pos.x-e.pos.x,o.pos.z-e.pos.z)<40) o.eagled=true; ambient('eagle',WILD.g.position.x,WILD.g.position.z,200,1.6); toast('Беркут кричить: чужі '+dirOf(e.pos).dir+', '+dirOf(e.pos).n+' м'); cryT=12; break; } } } } }; }

/* ---------- joints ---------- */
{ const _in=FEAT.inter; FEAT.inter=function(list){ _in(list); if(G.talk||G.cine||P.dead||NET.on||busyGame()) return; if(P.mounted) return;
    const w=TAM.near; if(w&&w.st!=='flee'&&Math.hypot(w.pos.x-P.pos.x,w.pos.z-P.pos.z)<3.6) list.push({x:w.pos.x,z:w.pos.z,r:3.6,label:'Скочити на спину',go:()=>rideWild(w)});
    if(FALC&&!FALC.e.asleep&&FALC.e.root.visible&&!sayDone&&!G.night&&!G.duelOn){ const i=list.findIndex(q=>q.label==='Говорити: беркутник'); if(i>=0) list.splice(i,1); list.push({x:FALC.e.pos.x,z:FALC.e.pos.z,r:4.8,label:'Говорити: беркутник',go:falconerTalk}); }
    for(const k in HKIND){ const K=HKIND[k]; if(K.at&&Math.hypot(K.at.x-P.pos.x,K.at.z-P.pos.z)<3.4) list.push({x:K.at.x,z:K.at.z,r:3.4,label:'Осідлати: '+horseName(k),go:()=>changeTo(k)}); } }; }
{ const _sm=FEAT.sideMarks; FEAT.sideMarks=function(list){ if(busyGame()){ list.length=0; return; } _sm(list); if(!STP.on&&TAM.wild.length&&['mount','free'].includes(G.phase)&&!NET.on){ const d=Math.hypot(P.pos.x-WILDP.x,P.pos.z-WILDP.z); if(d>30&&(G.phase==='free'||d<150)) list.push({x:WILDP.x,z:WILDP.z,label:'Дикі коні',h:3}); } }; }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); if(TAM.ride&&TAM.stay){ const o=TAM.ride.old; TAM.stay.root.visible=true; TAM.stay.root.position.set(o.x,groundH(o.x,o.z),o.z); TAM.stay.root.rotation.y=o.h; animHorse(TAM.stay,real,0,true); } if(TAM.ride&&(P.dead||G.duelOn||NET.on)){ const R=unseat(); swapHorse(R.from); TAM.ride=null; TAM.stay=null; miniOff(); }
    if(G.state!=='play'){ if(G.state!=='choice'&&G.state!=='paused') miniOff(); return; } if(HAWK.on) hawkTick(Math.min(real,0.05)); if(HAWK.on) FALC.per.g.visible=false; wildTick(Math.min(real,0.05));
    TAM.tick-=real; if(TAM.tick<=0){ TAM.tick=0.5; for(const k in HKIND){ const K=HKIND[k]; if(K.at) K.show=Math.hypot(K.at.x-camera.position.x,K.at.z-camera.position.z)<120; } } for(const k in HKIND){ const K=HKIND[k]; if(K.at&&K.show){ K.gz=(K.gz||0)-real; if(K.gz<=0){ K.gz=rand(4,9); K.eat=Math.random()<0.6; } animHorse(K.H,real,0,K.eat); } } }; }
{ const _as=applySave; applySave=function(s){ const d=cleanStable(s.stable); STABLE.own=d.own; STABLE.hawk=d.hawk; setHorse(d.cur); _as(s); }; }
{ const _lg=FEAT.legacy; FEAT.legacy=function(L){ _lg(L); const n=Object.values(STABLE.own); if(n.length) L.push(n.length>1?'Дикі коні слухали Аргіса: '+n.join(', ')+'.':'Дикий кінь на ім\'я '+n[0]+' прийняв Аргіса за свого.'); if(STABLE.hawk>=HAWKGOAL) L.push('Беркут кружляв над Аргісом до самого Дунаю.'); }; }
{ const old=RECALL['Хлопчик']; RECALL['Хлопчик']=()=>Object.keys(STABLE.own).length?[LINE('games.khlopchyk.01'),LINE('games.arhis.07')]:old?old():null; }
FEAT.games={TAM,HAWK,STABLE,hawkStart,rideWild,setHorse};
