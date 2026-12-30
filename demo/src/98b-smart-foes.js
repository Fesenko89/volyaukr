/* =====================================================================================================
   98b. A FOE WHO THINKS. The men of 87 and the champions of the rings watch how Argis fights and answer it.
   - MIND keeps his habits: rolls, parries, a shield held up, blows without a pause. A habit fades in half a minute.
   - a parrier meets feints and blows held back; one who rolls is caught as he gets up; behind a held guard comes the blow
     that cannot be blocked; a series of quick blows is turned aside and answered
   - an opening is punished: a blow into the air, a drink, spent strength, a back turned
   - together they stand apart from each other round him, a hurt man gives his place to a fresh one, the archer looks for a clear line
   - the captain fights by the same rules as his soldiers
   How much of it they use depends on the act and on the chosen difficulty (tale / war / grim).
   ===================================================================================================== */
const MIND={k:1,roll:0,parry:0,hold:0,mash:0,whiffAt:-9,hitAt:-9,rollEnd:-9,lastS:-9,t:0};
const grim=()=>SETS.hard==='grim'&&!NET.on;
const wit=()=>MIND.k*(HARD.tale()?0.3:grim()?1.25:(1-0.3*((hardEase().d<0.99)?clamp((1-hardEase().d)/0.18,0,1):0)));
const mindAdd=(k,v)=>{ MIND[k]=Math.min(6,MIND[k]+v); };
{ const _g=FEAT.dodge; FEAT.dodge=function(){ const a=P.dodgeAt, r=_g.apply(this,arguments); if(P.dodgeAt!==a&&!NET.on) mindAdd('roll',1); return r; }; }
{ const _s=strike; strike=function(){ const t=P.strikeT; _s(); if(P.strikeT===0&&t!==0){ if(G.clock-MIND.lastS<1.1) mindAdd('mash',1); MIND.lastS=G.clock; } }; }
{ const _b=FEAT.blockHit; FEAT.blockHit=function(dmg,fx,fz,o){ const fresh=P.block&&P.blockT<0.25, r=_b.apply(this,arguments); if(r&&fresh&&o&&!o.arrow) mindAdd('parry',1.5); return r; }; }
{ const _h=doStrikeHit; doStrikeHit=function(){ const n=MIND.hitAt; _h(); if(MIND.hitAt===n) MIND.whiffAt=G.clock; }; }
{ const _d=damageEnt; damageEnt=function(e,dmg,fx,fz,src,proj){ if(src==='player') MIND.hitAt=G.clock+Math.random()*1e-6; return _d(e,dmg,fx,fz,src,proj); }; }
function mindTick(dt){ const k=Math.exp(-dt/14); for(const q of ['roll','parry','mash']) MIND[q]*=k; MIND.hold=P.block&&P.blockT>0.7?Math.min(6,MIND.hold+dt*1.4):MIND.hold*Math.exp(-dt/6); const r=P.dodgeT>0; if(MIND.r&&!r) MIND.rollEnd=G.clock; MIND.r=r; }
/* what he has just left open: the name of the opening, or nothing */
function opening(e,d){ if(P.dead||P.iframes>0.05) return ''; if(P.drinkT>0.25&&d<8) return 'drink'; if(d>5.2) return ''; if(G.clock-MIND.whiffAt<0.35&&G.clock>MIND.whiffAt) return 'whiff'; if(G.clock-MIND.rollEnd<0.3) return 'roll'; if((P.exh||P.fst<14)&&!P.block) return 'spent'; if(P.guardT>0.2) return 'open'; if(!(e.kind==='sentry'&&stealth())&&Math.abs(angDiff(P.heading,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)))>2.2&&P.speed<1) return 'back'; return ''; }
const OPEN_P={drink:0.9,whiff:0.55,roll:0.4,spent:0.6,open:0.75,back:0.35};

/* ---------- soldiers ---------- */
SW.A.officer={
  cut:{st:'S_a_r',W:0.5,from:2.6,reach:2.8,arc:1.1,dmg:17,l:3,rec:0.65,w:2},
  pairo:{st:'S_a_l',W:0.48,from:2.6,reach:2.8,arc:1.1,dmg:13,l:3,rec:0.1,next:'pair3',w:2.4}, pair3:{st:'S_a_r',W:0.32,from:9,reach:2.8,arc:1.1,dmg:13,l:3,rec:0.14,next:'pair4'}, pair4:{st:'S_a_t',W:0.66,from:9,reach:3.0,arc:0.8,dmg:20,l:5,rec:1.0},
  leap:{st:'S_a_t',W:0.78,from:5,reach:2.9,arc:0.7,dmg:20,l:10.5,rec:0.95,w:2},
  heavy:{st:'S_a_H',W:1.05,from:2.9,reach:3.1,arc:0.9,dmg:26,l:4.4,rec:1.1,unb:1,w:1.8}};
{ const _p=swPick; swPick=function(e,d){ const T=SW.A[e.kind], w0={}, s=wit(); for(const k in T){ const a=T[k]; if(!a.w) continue; w0[k]=a.w; let m=1; const slow=a.W>0.75, row=!!a.next; if(slow) m*=1+s*0.28*(MIND.parry+MIND.roll*0.7); if(row) m*=1+s*0.22*MIND.roll; if(a.unb) m*=1+s*0.4*MIND.hold; if(P.fst<25&&row) m*=1+s; if(e.sw&&e.sw.op==='drink'&&a.from>4) m*=3; a.w=w0[k]*m; } let r; try{ r=_p(e,d); } finally { for(const k in w0) T[k].w=w0[k]; } return r; }; }
{ const _s=swStart; swStart=function(e,k){ _s(e,k); const S=e.sw, a=S&&S.atk; if(!a) return; const s=wit(); if(!S.feint&&a.w&&!a.next&&a.W<1.1&&Math.random()<0.075*s*MIND.parry) S.feint=true;
    if(!S.feint&&!a.next&&!(S.op)&&Math.random()<0.06*s*(MIND.parry+MIND.roll)) S.atk=Object.assign({},a,{W:a.W*rand(1.2,1.45)}); /* the same blow held back */
    if(S.op&&a.W<1){ S.feint=false; S.atk=Object.assign({},S.atk,{W:S.atk.W*(1-0.24*Math.min(1,s))}); } /* into an opening he strikes at once */
    if(grim()) S.atk=Object.assign({},S.atk,{dmg:S.atk.dmg*1.15}); S.op=''; }; }
{ const _w=swWake; swWake=function(e){ const k=e.kind, h=e.hp===e.maxHp; _w(e); if(k==='officer'&&h&&!e.eased){ e.hp=e.maxHp=Math.max(e.maxHp,95); if(!G.officerMet){ G.officerMet=true; lines([['Сотник',LINE('field-combat.sotnyk.01'),3.4]]); } } if(grim()&&h&&!e.grim){ e.grim=true; e.hp=e.maxHp=Math.round(e.maxHp*1.25); } }; }
const packOf=e=>ents.filter(o=>o!==e&&o.sw&&!o.dead&&o.hostile&&!(o.stun>0)&&_shd(o.pos,P.pos)<11);
{ const _f=swFoe; swFoe=function(e,dt){ if(!e.sw) swWake(e); const S=e.sw, d=_shd(e.pos,P.pos), s=wit();
    if(e.state==='idle'&&!e.held){
      /* an opening is seen once; whether he uses it is a matter of skill */
      const o=opening(e,d); if(o&&o!==S.seen){ S.seen=o; if(cfBusy()<CF.max&&Math.random()<OPEN_P[o]*s){ e.cd=Math.min(e.cd,o==='roll'?0.05:0); S.op=o; S.noFar=0; } } else if(!o) S.seen='';
      S.pk=(S.pk||0)-dt; if(S.pk<=0){ S.pk=0.35; const L=packOf(e); S.alone=!L.length;
        if(L.length){ const me=Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z); let near=null, nd=9; for(const q of L){ const a=angDiff(me,Math.atan2(q.pos.x-P.pos.x,q.pos.z-P.pos.z)); if(Math.abs(a)<Math.abs(nd)){ nd=a; near=q; } }
          const want=L.length>1?1.7:2.2; if(near&&Math.abs(nd)<want*s){ S.side=nd>0?1:-1; S.still=false; S.sT=0.8; S.spread=0.5; } }
        /* a man badly hurt steps back behind the others, once */
        if(!S.fled&&L.length&&e.hp<e.maxHp*0.4&&L.some(q=>q.hp>q.maxHp*0.5)&&Math.random()<0.6*s){ S.fled=true; S.far0=S.far; S.far+=2.6; S.away=rand(4,6.5); S.guard=1.4; S.hop=0.3; e.cd=Math.max(e.cd,rand(3,4.5)); }
        /* the last one left has nothing to lose */
        if(S.alone&&e.hp<e.maxHp*0.45&&!S.last1){ S.last1=true; if(S.away>0) S.away=0; e.cd=Math.min(e.cd,0.5); } }
      if(S.away>0&&(S.away-=dt)<=0) S.far=S.far0||S.far; if(S.last1&&e.cd>0) e.cd-=dt*0.5*s; S.spread=(S.spread||0)-dt; }
    const x=e.pos.x, z=e.pos.z; _f(e,dt); if(!e.sw) return; if(S.spread>0&&e.state==='idle'){ e.pos.x+=(e.pos.x-x)*1.5; e.pos.z+=(e.pos.z-z)*1.5; } if(e.state==='idle'&&S.was==='recover') e.cd*=1-0.28*Math.min(1.2,s); S.was=e.state; }; }
/* a quick blow into a raised guard, when he has been striking without a pause: it is turned aside and answered */
{ const _d=damageEnt; damageEnt=function(e,dmg,fx,fz,src,proj){ const S=e&&e.sw; if(S&&!e.dead&&src==='player'&&!(proj&&(proj.g||proj.heavy||proj.guardBreak||proj.riposte))&&!(e.stun>0)&&e.state==='idle'&&MIND.mash>1.6&&!P.mounted&&Math.abs(angDiff(e.facing,Math.atan2(fx-e.pos.x,fz-e.pos.z)))<1.1&&Math.random()<Math.min(0.6,0.16*MIND.mash)*wit()){
      MIND.mash*=0.4; sfx.block(); tone('square',1200,640,0.1,0.09); sparkBurst(e.pos.x+Math.sin(e.facing)*0.6,e.pos.y+1.35,e.pos.z+Math.cos(e.facing)*0.6,14,1,0.88,0.5,5); floatText(e.pos.x,e.pos.y+2.8,e.pos.z,'Відбив і контр','block'); P.hitStun=Math.max(P.hitStun||0,0.28); P.strikeCd=Math.max(P.strikeCd,0.35); G.shake=Math.max(G.shake,0.3); S.guard=0.4; if(cfBusy()<CF.max){ const T=SW.A[e.kind]; swStart(e,T.cut?'cut':'jab'); S.feint=false; CF.t=-1; } return; }
    return _d(e,dmg,fx,fz,src,proj); }; }
{ const _c=cfBusy; cfBusy=function(){ CF.max=grim()&&P.hp>45?2:1; return _c(); }; }

/* the archer: does not shoot his own in the back, steps aside for a clear line and away from a sword */
{ const _u=updateEnt; updateEnt=function(e,dt){ if(!e||e.kind!=='archer'||e.dead||!e.hostile||e.pavise||e.net||e.stun>0||G.truce||G.duelOn||NET.on||!G.alarm||P.dead||P.mounted||e.held||e.down) return _u(e,dt);
    const dx=P.pos.x-e.pos.x, dz=P.pos.z-e.pos.z, d=Math.hypot(dx,dz)||1, ux=dx/d, uz=dz/d; e.lk=(e.lk||0)-dt; if(e.lk<=0){ e.lk=0.3; e.shut=0; if(d<36) for(const o of ents){ if(o===e||o.dead||!o.hostile||o.riding) continue; const x=o.pos.x-e.pos.x, z=o.pos.z-e.pos.z, f=x*ux+z*uz; if(f<1||f>d-0.8) continue; const c=x*uz-z*ux; if(Math.abs(c)<0.9){ e.shut=c>0?-1:1; break; } } }
    if(e.shut&&e.state==='aim'&&e.t>0.85) e.t=0.85; /* he holds the string until the line is free */
    _u(e,dt); if(e.dead||HARD.tale()) return; let mx=0, mz=0, sp=0; if(d<7.5&&e.state!=='aim'){ mx=-ux; mz=-uz; sp=2.6; } else if(e.shut){ mx=uz*e.shut; mz=-ux*e.shut; sp=1.5; } if(!sp||e.post&&Math.hypot(e.pos.x+mx-e.post.x,e.pos.z+mz-e.post.z)>14) return;
    e.pos.x+=mx*sp*dt; e.pos.z+=mz*sp*dt; pushOut(e.pos,0.4); e.pos.y=floorAt(e.pos.x,e.pos.z); e.phase+=dt*sp*2.2; const h=e.h, sw=Math.sin(e.phase)*0.5; if(h.legL){ h.legL.rotation.x=sw; h.legR.rotation.x=-sw; } e.root.position.copy(e.pos); }; }

/* ---------- champions of the rings ---------- */
{ const _c=chooseAtk; chooseAtk=function(e,dist){ const c=e.dcfg, ph=D.phase, s=wit()*(ph===1?0.6:1), r=Math.random(), has=k=>!!c.A[k]&&c.table.some(t=>t&&t.some(q=>q[0]===k)); if(!c.train&&dist<5.2){
      if(P.block&&MIND.hold>1&&r<0.35*s) return has('grab')?'grab':has('bash')?'bash':'sweep'; if(MIND.parry>1.5&&r<0.12*s*MIND.parry) return ph>1&&has('feint')?'feint':has('bash')?'bash':'thrust'; if(MIND.roll>2&&r<0.09*s*MIND.roll) return has('sweep')&&r<0.05*s*MIND.roll?'sweep':'combo'; }
    return _c(e,dist); }; }
{ const _s=startAtk; startAtk=function(e,type,m){ _s(e,type,m); const c=e.dcfg, a=e.atk; if(!a||c.train) return; const s=wit(); if(!a.delay&&['thrust','bash','sweep','combo'].includes(a.type)&&Math.random()<0.055*s*(MIND.parry+MIND.roll)) a.delay=rand(0.3,0.6); if(a.type==='combo'){ if(P.fst<25&&Math.random()<0.6*s) a.n++; else if(a.n>2&&Math.random()<0.3) a.n--; } }; }
{ const _c=FEAT.champ; FEAT.champ=function(e,dt){ const c=e.dcfg; if(D.on&&D.foe===e&&!c.train&&e.cstate==='circle'){ const d=_shd(e.pos,P.pos), o=opening(e,d); if(o&&o!==e.seen){ e.seen=o; if(Math.random()<OPEN_P[o]*wit()*(D.phase===1?0.6:0.9)){ e.cd=0; } } else if(!o) e.seen='';
      if(e.row>=3){ e.row=0; if(Math.random()<0.7*wit()){ e.cstate='evade'; e.t=0; e.atk=null; } } }
    return _c(e,dt); }; }
/* three quick blows in a row and he will not stand for the fourth */
{ const _d=damageEnt; damageEnt=function(e,dmg,fx,fz,src,proj){ if(e&&e.champ&&src==='player'&&!e.dead&&!(e.dcfg&&e.dcfg.train)&&e.cstate!=='broken'&&e.cstate!=='stun') e.row=G.clock-(e.rowT||-9)<1.6?(e.row||0)+1:1, e.rowT=G.clock; return _d(e,dmg,fx,fz,src,proj); }; }
{ const _s=startDuel; startDuel=function(c){ const r=_s(c), e=D.foe; if(e&&D.on&&grim()&&!D.cfg.train){ D.dmgMul*=1.15; e.maxHp=Math.round(e.maxHp*1.2); e.hp=e.maxHp; } return r; }; }
{ const _u=FEAT.update; FEAT.update=function(dt,real){ _u(dt,real); mindTick(dt); }; }
FEAT.mind={MIND,wit,opening};
