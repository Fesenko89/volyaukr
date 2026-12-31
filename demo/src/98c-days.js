/* =====================================================================================================
   98c. NO TWO DAYS THE SAME. Every person of the camp and of the ploughmen's village has work of his own, and on top of it
   a day drawn anew each morning: errands, visits, help to a neighbour, a rest, a talk. The draw depends on the number of the
   day, so a saved game wakes up in the same day it was left in.
   - five kinds of days follow each other: plain, washing and hides, horses, songs by the fire, quiet
   - some errands make one story over four days: the hide goes from the tanner to the saddler, the strap to the smith,
     the finished harness to the groom
   - what is carried is seen in the hands, it is taken up in one place and put down in another
   - in the evening some sit with the singer, some by the fire, some go to bed early, an old man cannot sleep
   Nobody new: only those who already lived here. While a scene or a mission needs the people, they stay where it put them.
   ===================================================================================================== */
const DAYS={n:-1,sn:-1,selo:[],loads:{},theme:0,live:false,t:0};
const dHash=s=>{ let h=2166136261; for(let i=0;i<s.length;i++) h=Math.imul(h^s.charCodeAt(i),16777619); return h>>>0; };
const dRnd=k=>mulberry(dHash(BAG.day+'|'+k));
const dPick=(r,L)=>L[(r()*L.length)|0];
const THEMES=['Звичайний день','День прання та шкір','Кінський день','Вечір пісень','Тихий день'];
FJOBS.look=(e,p,dt)=>{ e.facing=turnTo(e.facing,e.baseFacing+0.25*Math.sin(G.clock*0.17+e.phase),2.5*dt); p.hy=0.3*Math.sin(G.clock*0.4+e.phase); return null; }; CJOB.look=e=>Math.sin(G.clock*0.13+(e.phase0||0)*4)>0.2&&freeHands(e)?['Fold']:null;

/* ---------- things carried in both hands before the chest ---------- */
const DLOAD={ wood:k=>{ for(let i=0;i<7;i++) k.add(new T3.CylinderGeometry(0.032,0.036,0.62,6).rotateZ(Math.PI/2),['#5a4230','#6b4e36','#4c3828'][i%3],0.02*((i*7)%3-1),[0,0,0,0.06,0.06,0.115,0.06][i],[-0.07,0,0.07,-0.035,0.035,0,0.1][i]); },
  hide:k=>{ k.add(new T3.CylinderGeometry(0.085,0.085,0.6,12).rotateZ(Math.PI/2),'#b98f62'); k.add(new T3.CylinderGeometry(0.05,0.05,0.62,10).rotateZ(Math.PI/2),'#8a6540'); for(const x of [-0.17,0.17]) k.add(new T3.TorusGeometry(0.088,0.008,5,14).rotateY(Math.PI/2),'#4a2e1a',x,0,0); },
  sack:k=>{ k.skin((u,v)=>{ const a=u*TAU, q=v<0.78?Math.sin(Math.pow(v/0.78,0.62)*Math.PI*0.93):0.21+0.9*(v-0.78), r=0.19*q*(1+0.05*Math.sin(a*5+v*9)); return [Math.sin(a)*r*1.1,-0.17+0.42*v,Math.cos(a)*r*0.9]; },20,14,1,1,'#a8906a'); k.add(new T3.TorusGeometry(0.045,0.009,5,12).rotateX(Math.PI/2),'#4a3220',0,0.16,0); },
  jar:k=>{ k.add(new T3.LatheGeometry([[0,-0.2],[0.08,-0.195],[0.14,-0.1],[0.165,0],[0.13,0.1],[0.065,0.16],[0.06,0.21],[0.085,0.24]].map(q=>new T3.Vector2(q[0],q[1])),16),'#8a5236'); },
  yarn:k=>{ k.add(new T3.CylinderGeometry(0.19,0.14,0.13,14,1),'#8d7148'); [['#8e3a2c',-0.07,0.03],['#d8ccb0',0.07,0.04],['#5a6a4a',0,-0.07],['#c9a24a',0.01,0.09]].forEach(q=>k.add(new T3.SphereGeometry(0.062,10,8),q[0],q[1],0.09,q[2])); },
  strap:k=>{ for(let i=0;i<4;i++) k.add(new T3.TorusGeometry(0.13-0.012*i,0.011,5,22).rotateX(Math.PI/2),i%2?'#4a2e1a':'#63402a',0,0.02*i-0.02,0); k.add(new T3.TorusGeometry(0.035,0.008,5,12),'#a88a4a',0.13,0.02,0); },
  arrows:k=>{ for(let i=0;i<9;i++) k.add(new T3.CylinderGeometry(0.005,0.005,0.7,4).rotateZ(Math.PI/2),'#a88a5c',0,0.012*((i*5)%4),0.012*(i%5-2)); k.add(new T3.TorusGeometry(0.034,0.007,4,10).rotateY(Math.PI/2),'#5a3a22',0,0.015,0); },
  bread:k=>{ k.add(new T3.CylinderGeometry(0.18,0.13,0.07,14),'#9a7a4c'); for(let i=0;i<3;i++) k.add(new T3.SphereGeometry(0.085,12,8),'#b07a3c',[-0.07,0.07,0][i],0.06,[-0.03,-0.03,0.07][i],0,0,0,1,0.5,1); },
  fish:k=>{ k.add(new T3.CylinderGeometry(0.19,0.14,0.13,14),'#8d7148'); const q=wildGeo('fish_carp'); for(let i=0;i<4;i++) k.add(q?q.geometry:new T3.SphereGeometry(0.05,10,8).scale(0.6,0.8,2.6),['#8a7a52','#76848a','#7f7a5c','#8f9a9c'][i],0.05*(i-1.5),0.085+0.012*(i%2),0.02*(i%2),0,i%2?0.25:3.3,1.35,0.62,0.62,0.62); },
  hay:k=>{ const r=mulberry(5); for(let i=0;i<70;i++){ const a=r()*TAU, q=r()*0.15; k.rod(new V(-0.3-r()*0.12,Math.sin(a)*q,Math.cos(a)*q),new V(0.3+r()*0.12,Math.sin(a+1)*q,Math.cos(a+1)*q),0.006,['#c9b27c','#b39a60','#d8c690'][i%3],3); } } };
const DMAT=new T3.MeshStandardMaterial({vertexColors:true,roughness:0.95});
const DGRIP={wood:0.24,hide:0.22,sack:0.16,jar:0.15,yarn:0.19,strap:0.12,arrows:0.2,bread:0.18,fish:0.19,hay:0.25};
function dLoad(m,k){ if(m.load===k) return; const e=m.e; if(m.lm){ e.root.remove(m.lm); m.lm=null; } m.load=k||null; if(!k) return; let g=DAYS.loads[k]; if(!g){ const K=new Kit(); DLOAD[k](K); g=DAYS.loads[k]=K.geo(); } const o=new T3.Mesh(g,k==='wood'?wagonMats().wood:DMAT); o.castShadow=true; o.position.set(0,1.12,0.34); e.root.add(o); m.lm=o; }
const dStoop=e=>{ if(vilFar(e.pos)<45&&e.h.real&&e.kind==='npc') clipOn(e.h,'PickUp',{ts:cd('PickUp')/0.9,dur:0.9,fade:0.12}); };
{ const T=new V(), _p=FEAT.post; FEAT.post=function(real){ _p(real); for(const L of [VIL.men,DAYS.selo]) for(const m of L){ if(!m.lm) continue; const e=m.e; if(!e.root.visible||e.asleep||vilFar(e.pos)>40||!e.h.ikB) continue; const g=DGRIP[m.load]||0.2, R=e.root; R.updateMatrixWorld(true); for(const s of ['L','R']) osHand(e.h,s,R.localToWorld(T.set(s==='L'?g:-g,1.06,0.33)).clone(),{out:0.55}); } }; }

/* ---------- a free place near somebody or something ---------- */
const dClaims=[];
let dFrom=null; /* who is going there: he takes the side nearest to him */
function dNear(p,r,rnd){ const c=p.pos||p, L=[]; for(let i=0;i<16&&L.length<(dFrom?4:1);i++){ const a=rnd()*TAU, d=r*(1+0.05*i), q={x:c.x+Math.sin(a)*d,y:0,z:c.z+Math.cos(a)*d}, x=q.x, z=q.z; pushOut(q,0.4); if(Math.hypot(q.x-x,q.z-z)>0.03) continue; if(dClaims.some(o=>o.till>G.clock&&Math.hypot(o.x-x,o.z-z)<0.95)) continue; if(campNPC.some(e=>e&&e!==p&&!e.asleep&&e.pos&&Math.hypot(e.pos.x-x,e.pos.z-z)<0.75)) continue; L.push({x,z,f:Math.atan2(c.x-x,c.z-z)}); } if(!L.length) return null; if(dFrom){ const o=dFrom, k=q=>Math.hypot(q.x-o.x,q.z-o.z); L.sort((a,b)=>k(a)-k(b)); } dClaims.push({x:L[0].x,z:L[0].z,till:G.clock+90}); if(dClaims.length>60) dClaims.shift(); return L[0]; }

/* ---------- an errand: a chain of places; walk (with a load or without), do something there, go on ---------- */
function dGo(m,p,then){ if(!m.selo) return vilGo(m,p,then); const e=m.e; m.path=seloRoute(e.pos,p); m.then=then; e.job='errand'; if(vilFar(e.pos)>75&&vilFar(p)>50){ e.pos.x=p.x; e.pos.z=p.z; m.path.length=0; } }
function dStart(m,c){ m.do={c,i:-1,here:false,t:0,r:dRnd((m.e.who||VIL.men.indexOf(m))+c.k)}; dNext(m); }
function dNext(m){ const D0=m.do, e=m.e, L=D0.c.legs[++D0.i]; if(!L){ dEnd(m); return; } dFrom=e.pos; const p=typeof L.at==='function'?L.at(D0.r):L.at; dFrom=null; if(!p){ dNext(m); return; } D0.here=false; D0.w=0; dLoad(m,L.load); if(e.seatAt) wkNoSeat(e);
  dGo(m,p,()=>{ if(m.do!==D0) return; const f=p.f!=null?p.f:L.f!=null?L.f:e.facing; e.baseFacing=e.jobFace=f; const wasLoad=m.load, next=D0.c.legs[D0.i+1], take=next&&next.load&&next.load!==wasLoad; D0.here=true; D0.t=(L.dur||8)*(L.dur>10?1.3:0.75)*(1+0.6*D0.r()); if(wasLoad&&!(next&&next.load===wasLoad)){ dStoop(e); dLoad(m,null); D0.t+=1; } if(take) D0.take=true; e.job=L.job||'look'; }); }
function dEnd(m){ const e=m.e; dLoad(m,null); m.do=null; if(e.seatAt) wkNoSeat(e); dHomeGo(m); }
function dHomeGo(m){ const e=m.e, h=m.home; vilHands(e,true); dGo(m,h.job==='circle'?{x:h.x,z:h.z}:h,()=>{ e.job=h.job; e.baseFacing=e.jobFace=h.f; if(h.job==='circle'&&e.center) e.ang=Math.atan2(e.pos.x-e.center.x,e.pos.z-e.center.z); }); }
function dRun(m,dt){ const D0=m.do; if(!D0||m.e.talking) return; if(!D0.here){ D0.w+=dt; /* the way is shut: he gives it up and turns home */ if(D0.w>(m.selo?130:80)) dEnd(m); return; } D0.t-=dt; if(D0.t<1&&D0.take){ D0.take=false; dStoop(m.e); } if(D0.t<=0) dNext(m); }

/* ---------- the camp ---------- */
const dMan=n=>campNPC.find(e=>e&&e.who===n&&!e.selo);
const dHomeOf=n=>{ const e=dMan(n); return !e?null:e.vil&&e.vil.home?{x:e.vil.home.x,z:e.vil.home.z}:e.pos; };
const dBy=(n,r)=>rnd=>{ const p=typeof n==='string'?dHomeOf(n):n; return p&&dNear(p,r||1.9,rnd); };
const CSPOT={ wood:CC(19,12.2), cook:G.cook?G.cook.pos:CC(-7,6), pen:G.pen, fire:CC(0,0), felt:FELTW?FELTW.c:null, trough:WASH };
const cv=(k,legs)=>({k,legs});
const CHORE={
  smith:()=>cv('smith',[{at:dBy('Коваль',2.6),job:'look',dur:22}]),
  wood:()=>cv('wood',[{at:dBy(CSPOT.wood,1.9),job:'look',dur:3},{at:dBy(CSPOT.cook,2.3),load:'wood',job:'talkers',dur:14}]),
  water:()=>CSPOT.trough&&cv('water',[{at:dBy(CSPOT.trough,1.7),job:'look',dur:4},{at:dBy(CSPOT.cook,2.2),load:'jar',job:'talkers',dur:12}]),
  horses:()=>cv('horses',[{at:dBy(CSPOT.pen,11.5),job:'look',dur:26}]),
  felt:()=>CSPOT.felt&&cv('felt',[{at:dBy(CSPOT.felt,4.2),job:'talkers',dur:24}]),
  weaver:()=>cv('weaver',[{at:dBy('Ткаля',2.1),job:'talkers',dur:26}]),
  yarn:()=>cv('yarn',[{at:dBy('Пряха',1.8),job:'talkers',dur:5},{at:dBy('Ткаля',1.9),load:'yarn',job:'talkers',dur:18}]),
  flour:()=>cv('flour',[{at:dBy('Мірошниця',1.8),job:'look',dur:4},{at:dBy(CSPOT.cook,2.2),load:'sack',job:'talkers',dur:14}]),
  bard:()=>G.bard&&cv('bard',[{at:dBy(G.bard.pos,2.8),job:'sit',dur:36}]),
  meal:()=>cv('meal',[{at:dBy(CSPOT.cook,2.7),job:'eat',dur:32}]),
  rest:()=>cv('rest',[{at:dBy(CSPOT.fire,5.6),job:'sit',dur:34}]),
  arrows:()=>cv('arrows',[{at:dBy('Майстер стріл',1.9),job:'talkers',dur:7},{at:dBy('Коваль',2.5),load:'arrows',job:'talkers',dur:16}]),
  saddler:()=>cv('saddler',[{at:dBy('Лимар',2.0),job:'talkers',dur:22}]),
  old:()=>cv('old',[{at:dBy('Стара Тамі',1.9),job:'talkers',dur:20}]),
  round:()=>cv('round',[{at:dBy(CSPOT.pen,11.5),job:'look',dur:9},{at:dBy('Коваль',2.7),job:'look',dur:9},{at:dBy(CSPOT.cook,2.6),job:'talkers',dur:9}]) };
/* the harness is made in four days by four people */
const CHAIN=[['Кожум\'ячка',()=>cv('hide',[{at:dBy('Лимар',1.8),load:'hide',job:'talkers',dur:16}])],['Лимар',()=>cv('buckle',[{at:dBy('Коваль',2.4),load:'strap',job:'talkers',dur:20}])],['Коваль',()=>cv('back',[{at:dBy('Лимар',1.8),load:'strap',job:'talkers',dur:14}])],['Лимар',()=>cv('groom',[{at:dBy('Конюх',2.0),load:'strap',job:'talkers',dur:18}])]];
const WOMEN=['water','felt','weaver','yarn','flour','bard','meal','rest','old','wood'], MEN=['smith','wood','horses','bard','meal','rest','arrows','saddler','round','water'], KIDS=['smith','horses','bard','felt','old','wood'];
const TKIND=[{},{felt:3,water:3,old:2},{horses:4,saddler:2,round:2},{bard:4,meal:2},{rest:3,old:2,bard:2}];
const dF=e=>{ const h=e.h||{}, L=e.look||h.look||h.cfg||{}; return !!(h.woman||L.sex==='f'||L.hat==='wrap'||/^(Жінка|Стара|Мала|Баба)|(ка|ця|ля|ха)$/.test(e.who||'')); };
/* nobody goes to visit himself */
const HOST={smith:['Коваль'],round:['Коваль'],weaver:['Ткаля'],yarn:['Ткаля'],saddler:['Лимар'],old:['Стара Тамі']};
const CAT={smith:()=>dHomeOf('Коваль'),wood:()=>CSPOT.wood,water:()=>CSPOT.trough,horses:()=>CSPOT.pen,felt:()=>CSPOT.felt,weaver:()=>dHomeOf('Ткаля'),yarn:()=>dHomeOf('Пряха'),flour:()=>dHomeOf('Мірошниця'),bard:()=>G.bard&&G.bard.pos,meal:()=>CSPOT.cook,rest:()=>CSPOT.fire,arrows:()=>dHomeOf('Майстер стріл'),saddler:()=>dHomeOf('Лимар'),old:()=>dHomeOf('Стара Тамі')};
/* the near ones are visited more often than those at the other end of the camp */
const cNear=(m,k)=>{ const p=CAT[k]&&CAT[k](); if(!p) return 1; const d=Math.hypot(p.x-m.home.x,p.z-m.home.z); return d<22?3:d<38?2:d<62?1:0; };
function dayPlans(){ DAYS.n=BAG.day; DAYS.theme=((BAG.day%5)+5)%5; const T=TKIND[DAYS.theme], who=new Map();
  for(const m of VIL.men){ const e=m.e, r=dRnd('c'+(e.who||'')+VIL.men.indexOf(m)); if(!m.base) m.base=m.plan.filter(q=>q[2]!=='wash'||!dF(e)); m.today=[];
    /* the hours of the rings and of the trough shift a little; one visit to a ring out of four does not happen */
    m.plan=[]; for(const q of m.base){ const s=(r()-0.5)*0.024; if(RINGS[q[2]]&&r()<0.24) continue; m.plan.push([q[0]+s,q[1]+s,q[2]]); }
    m.owl=r()<0.05; m.early=r()<0.12?0.78+r()*0.05:0; m.r=r; who.set(m,[]); }
  const put=(m,c,t0,len,first)=>{ if(!c) return; const i=m.today.push(c)-1, q=[t0,t0+len,'do#'+i]; if(first) m.plan.unshift(q); else m.plan.push(q); who.get(m).push(q); };
  const [n,f]=CHAIN[((BAG.day%4)+4)%4], cm=VIL.men.find(m=>m.e.who===n); if(cm) put(cm,f(),0.3+0.2*cm.r(),0.055,true);
  /* small gatherings: two or three meet somewhere and talk */
  { const r=dRnd('meet'), places=[[-3.5,-12],[11,9],[-12,13],[9,-11],[21,-4],[3,21]].map(q=>CC(q[0],q[1])), free=VIL.men.filter(m=>m.e.kind==='npc'&&!m.e.quest); const N=2+(r()*2|0); for(let k=0;k<N&&free.length>4;k++){ const p=places.splice((r()*places.length)|0,1)[0], t=0.24+0.11*k+0.05*r(), g=2+(r()*2|0); for(let i=0;i<g;i++){ const m=free.splice((r()*free.length)|0,1)[0]; put(m,cv('meet',[{at:x=>dNear(p,1.05,x),job:'talkers',dur:44}]),t+0.004*i,0.075,true); } } }
  /* the singer has listeners */
  if(G.bard&&(DAYS.theme===3||dRnd('song')()<0.35)){ const r=dRnd('song2'), L=VIL.men.filter(m=>!m.e.quest).sort(()=>r()-0.5).slice(0,DAYS.theme===3?8:4); for(const m of L) put(m,cv('song',[{at:x=>dNear(G.bard.pos,2.5+x()*1.3,x),job:'sit',dur:150}]),0.695+0.02*r(),0.13,true); }
  for(const m of VIL.men){ const e=m.e, r=m.r, pool=(e.kind==='kid'?KIDS:dF(e)?WOMEN:MEN).filter(k=>!(HOST[k]&&HOST[k].includes(e.who))), bag=[]; for(const k of pool) for(let i=0;i<(1+(T[k]||0))*cNear(m,k);i++) bag.push(k); if(!bag.length) continue; let t=0.14+0.07*r(), last=''; while(t<0.64){ const len=0.075+0.035*r(); let k=dPick(r,bag); if(k===last) k=dPick(r,bag); last=k; put(m,CHORE[k](),t,len); t+=len+0.07+0.13*r(); } } }
{ const _w=vilWhere; vilWhere=function(m){ const t=((G.dayT+m.sh)%1+1)%1; if(m.early&&t>m.early&&t<0.86) return 'bed'; if(m.owl&&t>=0.86&&t<0.95) return 'fire'; return _w(m); }; }
{ const _s=vilSet; vilSet=function(m,w){ if(m.do){ dLoad(m,null); m.do=null; } if(m.e.seatAt) wkNoSeat(m.e); if(!/^do#/.test(w)) return _s(m,w); const c=m.today&&m.today[+w.slice(3)]; _s(m,'work'); m.at=w; if(!c||m.e.asleep) return; vilHands(m.e,false); dStart(m,c); }; }
/* the groups that stood and talked from morning to night have a day like everyone else */
for(const g of CHATS) for(const e of g.m) if(!e.quest) vilAdd(e,[]);
{ const _t=vilTick; vilTick=function(dt){ if(vilOn()&&DAYS.n!==BAG.day) dayPlans(); _t(dt); if(vilOn()) for(const m of VIL.men) dRun(m,dt); }; }

/* ---------- the village of the ploughmen ---------- */
const sIn=p=>Math.hypot(p.x-SELO.x,p.z-SELO.z)<SELO.wall-1;
const SGATE=[sAt(27,1),sAt(39,0)];
function seloRoute(a,b){ const A=sIn(a), B=sIn(b), out=[]; if(A!==B) out.push(...(A?SGATE:SGATE.slice().reverse()).map(q=>({x:q.x,z:q.z}))); if((A||B)&&A&&B===false||!A&&B){ /* the river is reached by the path, not straight down the slope */ const far=A?b:a; if(far.z-SELO.z<-60||Math.hypot(far.x-SELO.x,far.z-SELO.z)>90){ const w={x:LND.x-10,z:199}; if(A) out.push(w); else out.unshift(w); } } out.push({x:b.x,z:b.z}); return out; }
const sWho=n=>DAYS.selo.find(m=>m.e.who===n), sBy=(n,r)=>rnd=>{ const m=typeof n==='string'?sWho(n):null, p=m?m.home:n; return p&&dNear(p,r||1.7,rnd); };
const sDoor=m=>{ let b=null, bd=1e9; for(const h of SL.huts){ if(h.kind==='store') continue; const q=sOut(h,0,h.D/2+0.75), d=Math.hypot(q.x-m.home.x,q.z-m.home.z); if(d<bd){ bd=d; b=q; } } return b||m.home; };
const OV=(a,b)=>{ const p=sOut(SL.oven,a,b), c=sOut(SL.oven,0,0.9); return {x:p.x,z:p.z,f:Math.atan2(c.x-p.x,c.z-p.z)}; };
const SEVE=[[-1.9,2.3],[0.2,2.7],[-3.3,3.6],[1.9,3.0],[-0.8,4.0],[3.2,3.9],[1.0,4.3],[-2.4,4.7]];
const SC={
  flour:()=>cv('flour',[{at:sBy('Стара Мілка',1.7),job:'talkers',dur:7},{at:sBy('Пекарка',1.5),load:'sack',job:'talkers',dur:14}]),
  bread:()=>cv('bread',[{at:()=>OV(0.9,2.2),job:'look',dur:6},{at:sBy('Дід Борич',1.6),load:'bread',job:'talkers',dur:16}]),
  field:()=>cv('field',[{at:()=>OV(0.9,2.2),job:'look',dur:5},{at:sBy({x:SELO.field.x1+1.6,z:SELO.field.z1-5},1.4),load:'bread',job:'talkers',dur:18}]),
  sheaf:()=>cv('sheaf',[{at:sBy(WP.shock,1.9),job:'look',dur:4},{at:sBy(WP.floor,2.6),load:'hay',job:'look',dur:9}]),
  hay:()=>cv('hay',[{at:()=>WP.hay,job:'look',dur:4},{at:()=>WP.rail,load:'hay',job:'look',dur:14}]),
  oxen:()=>cv('oxen',[{at:sBy(WP.rail,1.1),job:'look',dur:24}]),
  gate:()=>cv('gate',[{at:sBy('Вартовий орачів',1.7),job:'talkers',dur:22}]),
  oven:()=>cv('oven',[{at:()=>OV(1.9,3.0),job:'sit',dur:30}]),
  pits:()=>cv('pits',[{at:sBy('Копач ям',1.7),job:'talkers',dur:12},{at:sBy(SL.pits[0],1.8),job:'look',dur:10}]),
  walls:()=>cv('walls',WK.st.map(s=>({at:()=>({x:s.at.x,z:s.at.z,f:s.ang}),job:'look',dur:9}))),
  milka:()=>cv('milka',[{at:sBy('Стара Мілка',1.6),job:'talkers',dur:20}]),
  tale:()=>cv('tale',[{at:sBy('Дід Борич',1.5),job:'sit',dur:40}]),
  lada:()=>cv('lada',[{at:sBy('Лада',1.5),job:'talkers',dur:18}]),
  round:()=>cv('round',[{at:sBy(SL.pits[0],1.9),job:'look',dur:9},{at:sBy(WP.rail,1.2),job:'look',dur:8},{at:sBy('Вартовий орачів',1.7),job:'talkers',dur:14}]),
  fish:()=>cv('fish',[{at:sBy('Пекарка',1.6),load:'fish',job:'talkers',dur:20}]) };
const SWHO={ 'Старійшина орачів':['round','pits','walls','gate','round'], 'Лада':['flour','bread','field','sheaf','milka','bread'], 'Пекарка':['flour','bread','lada'], 'Копач ям':['oven','gate','pits','sheaf','hay'], 'Стара Мілка':['oven','lada','tale'], 'Дід Борич':['walls','oxen','oven','gate'], 'Дівчина з водою':['lada','bread','field','oven'], 'Малий орач':['oxen','tale','hay','gate'], 'Мала орачка':['tale','lada','oxen'], 'Рибалка Ждан':['fish'], '*':['sheaf','oven','hay','oxen'] };
const SKEEP={ 'Старійшина орачів':'thresh','Стара Мілка':'quern','Дід Борич':'wall','Малий орач':'oxen','Пекарка':'water' };
for(const e of SL.folk){ if(e.job==='guard'||e.vil) continue; const m={e,selo:true,home:{x:e.pos.x,z:e.pos.z,f:e.jobFace!=null?e.jobFace:e.facing,job:e.job||'look'},at:'work',sh:rand(-0.008,0.008),plan:[]}; if(m.home.job==='look') m.home.job=e.job; e.vil=m; DAYS.selo.push(m); }
function seloPlans(){ DAYS.sn=BAG.day; const seat=SEVE.slice(), rs=dRnd('oven'); seat.sort(()=>rs()-0.5); for(const m of DAYS.selo){ const e=m.e, r=dRnd('s'+(e.who||'')+DAYS.selo.indexOf(m)), L=SWHO[e.who]||SWHO['*']; m.plan=[]; m.today=[]; const put=(c,a,b)=>m.plan.push([a,b,'do#'+(m.today.push(c)-1)]);
    let t=0.15+0.08*r(), last=''; while(t<0.63){ const len=0.055+0.03*r(); let k=dPick(r,L); if(k===last&&L.length>1) k=dPick(r,L); last=k; put(SC[k](),t,t+len); t+=len+(e.who==='Рибалка Ждан'?0.3:0.05)+0.10*r(); }
    if(e.who!=='Рибалка Ждан'&&seat.length&&r()<0.75){ const s=seat.pop(); put(cv('eve',[{at:()=>OV(s[0],s[1]),job:'sit',dur:190}]),0.69+0.02*r(),0.845); } m.plan.push([0.86,1.01,'bed']); } }
const seloLive=()=>inLand(P.pos.x)&&wkCan()&&!SCN.on&&!BOR.busy&&!WK.sit&&G.state==='play'&&SL.folk.length>0;
const seloBusy=m=>{ const e=m.e, k=SKEEP[e.who]; return !!(k&&WK.q[k]===1||e.quest&&questOpen(e)||SL.q===1&&e===SL.elder); };
function seloSet(m,w){ const e=m.e; if(m.do){ dLoad(m,null); m.do=null; } if(e.seatAt) wkNoSeat(e); m.at=w; if(w==='bed'){ vilHands(e,true); dGo(m,sDoor(m),()=>{ e.asleep=true; e.root.visible=false; e.job=m.home.job; }); return; } if(w==='work'){ dHomeGo(m); return; } const c=m.today[+w.slice(3)]; if(c){ vilHands(e,false); dStart(m,c); } }
function seloDay(dt){ const on=seloLive(); if(on!==DAYS.live){ DAYS.live=on; if(!on){ /* a scene begins: whoever was on his way is at his place at once, unless the scene has already taken him */
      if(!SCN.on&&!BOR.busy&&G.state==='play'&&!G.talk||STP.on||OR.on||AV.on) for(const m of DAYS.selo){ const e=m.e; dLoad(m,null); if(m.at!=='work'&&m.do&&(e.job==='errand'||m.do.here)&&m.px!==undefined&&Math.hypot(e.pos.x-m.px,e.pos.z-m.pz)<0.3){ e.pos.x=m.home.x; e.pos.z=m.home.z; e.job=m.home.job; e.facing=e.baseFacing=e.jobFace=m.home.f; vilHands(e,true); if(e.seatAt) wkNoSeat(e); } m.do=null; m.path=null; m.at='?'; } } else if(DAYS.sn!==BAG.day) seloPlans(); }
  if(!on) return; if(DAYS.sn!==BAG.day) seloPlans(); DAYS.t-=dt; if(DAYS.t<=0){ DAYS.t=0.5; const rain=WX.storm>0.45; let n=0; for(const m of DAYS.selo){ const e=m.e; if(e.dead||e.talking||e.asleep&&dayPart(G.dayT)==='night') continue; let w='work'; const t=((G.dayT+m.sh)%1+1)%1; if(t<0.065||t>=0.865) w='bed'; else if(!seloBusy(m)&&!rain){ for(const q of m.plan) if(t>=q[0]&&t<q[1]){ w=q[2]; break; } } if(w===m.at) continue; if(n++>1) break; seloSet(m,w); } }
  for(const m of DAYS.selo){ dRun(m,dt); m.px=m.e.pos.x; m.pz=m.e.pos.z; } }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); if(inLand(P.pos.x)||DAYS.live) seloDay(Math.min(real,0.1)); }; }
FEAT.days={DAYS,THEMES,plan:e=>e&&e.vil&&{at:e.vil.at,plan:e.vil.plan,today:(e.vil.today||[]).map(c=>c&&c.k)}};
