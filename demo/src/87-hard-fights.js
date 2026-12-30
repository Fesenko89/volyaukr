/* =====================================================================================================
   87. ONE MAN IS ENOUGH. On foot every Persian soldier is a real opponent: he keeps his distance, covers himself, circles,
   holds the blow back, feints, strikes in twos and threes and does not flinch from the first scratch. Three or four of his blows kill.
   His openings: after his own blow, after a parry, and when his footing is broken (e.po, 0..100). Only one attacks at a time while others wait.
   From the saddle, in duels and in the online arena everything stays as it was. The blows are the staged clips of the arena.
   ===================================================================================================== */
const SW={hint:false, A:{
  spear:{
    jab:{st:'S_p_t',W:0.62,from:3.3,reach:3.6,arc:0.7,dmg:24,l:3,rec:0.8,w:3},
    pair:{st:'S_p_t',W:0.55,from:3.2,reach:3.6,arc:0.7,dmg:20,l:3,rec:0.25,next:'pair2',w:2}, pair2:{st:'S_p_H',W:0.44,from:9,reach:3.7,arc:0.7,dmg:24,l:4,rec:1.0},
    late:{st:'S_p_H',W:1.12,from:4.7,reach:3.9,arc:0.6,dmg:32,l:8.5,rec:1.15,w:2},
    low:{st:'S_p_k',W:0.74,from:3.0,reach:3.4,arc:1.5,dmg:20,l:1,rec:0.9,w:1.5},
    bash:{st:'S_B2',W:0.5,from:2.7,reach:2.2,arc:0.9,dmg:12,l:5,rec:0.8,unb:1,push:4,w:2}},
  sentry:{
    cut:{st:'S_a_r',W:0.52,from:2.4,reach:2.6,arc:1.1,dmg:20,l:3,rec:0.7,w:2},
    three:{st:'S_a_r',W:0.5,from:2.4,reach:2.6,arc:1.1,dmg:16,l:3,rec:0.12,next:'three2',w:2.5}, three2:{st:'S_a_l',W:0.34,from:9,reach:2.6,arc:1.1,dmg:16,l:3,rec:0.15,next:'three3'}, three3:{st:'S_a_o',W:0.62,from:9,reach:2.8,arc:1.0,dmg:26,l:4,rec:1.1},
    leap:{st:'S_a_t',W:0.82,from:4.8,reach:2.8,arc:0.7,dmg:27,l:10,rec:1.05,w:2},
    great:{st:'S_a_H',W:1.18,from:2.7,reach:2.9,arc:0.9,dmg:36,l:4,rec:1.2,unb:1,w:1.4}}}};
const swSoul=e=>e.hostile&&(e.kind==='spear'||e.kind==='sentry'||e.kind==='officer')&&!e.dead&&!e.champ&&!e.net&&!e.down&&!e.held&&!e.body&&!e.broken&&!G.duelOn&&!NET.on&&!G.truce&&!P.mounted&&!P.dead&&G.endT<0&&!(e.sleepT>0&&e.sleepT>1.5)&&!SH.watch.includes(e)&&(G.alarm||G.night&&NIGHT.alarmed||SH.ep&&SH.ep.alarm||(e.kind==='spear'||e.kind==='officer')&&!stealth())&&!SWIM.on&&!SCN.on&&_shd(e.pos,P.pos)<(e.kind==='spear'?30:44);
function swWake(e){ e.sw={side:Math.random()<0.5?-1:1,sT:0,guard:0,row:0,k:0,far:rand(3.6,4.8),atk:null}; e.po=100; e.h.stance=true; e.state='idle'; e.cd=rand(0.6,1.4); const hp=e.kind==='spear'?62:50; if(e.hp<hp&&e.hp===e.maxHp){ e.hp=e.maxHp=hp; } if(e.kind==='sentry'&&!e.h.handR.children.some(o=>o.visible&&o.userData.sword)){ const s=weaponSword('#b9bec2','#8a6a2a'); s.userData.sword=true; e.h.handR.add(s); }
  if(!SW.hint&&!isTouch){ SW.hint=true; toast('Навіть один воїн небезпечний. Чекай його удару: ПКМ у мить удару парирує, C ухиляє, а тоді бий'); } }
function swSleep(e){ e.sw=null; e.h.stance=false; if(e.h.clip&&e.h.clip.sw) e.h.clip=null; if(e.state==='windup'||e.state==='strike'||e.state==='recover') e.state='idle'; if(e.ring) e.ring.visible=false; }
const _shAng=(e)=>Math.abs(angDiff(e.facing,Math.atan2(P.pos.x-e.pos.x,P.pos.z-e.pos.z)));
function swPick(e,d){ const T=SW.A[e.kind], L=[]; let s=0; for(const k in T){ const a=T[k]; if(!a.w||d>a.from||a.from>4&&d>2.7&&e.sw.noFar>0||k==='bash'&&(e.noShield||!P.block&&Math.random()<0.6)||a.from<3&&d<a.from*0.2) continue; const w=a.w*(e.sw.last===k?0.35:1)*(P.block&&a.unb?2.4:1)*(P.drinkT>0&&a.from>4?4:1); L.push([k,w]); s+=w; } if(!s) return null; let r=Math.random()*s; for(const [k,w] of L){ r-=w; if(r<=0) return k; } return L[0][0]; }
function swStart(e,k){ const a=SW.A[e.kind][k], S=e.sw; S.atk=a; S.last=k; S.hit=false; S.feint=a.w&&!a.next&&a.W<1&&Math.random()<0.13; e.state='windup'; e.t=0; S.guard=0; e.h.clip={name:'Dagger_Attack',st:a.st,t:0,ts:1,dur:1e9,hold:true,pure:true,fade:0.13,at:0,sw:true}; e.h.restart=true; if(e.ring){ e.ring.material.color.set(a.unb?'#a040ff':'#ff3a22'); e.ring.visible=true; } }
function swFoe(e,dt){ if(!e.sw) swWake(e); const S=e.sw, p=basePose(); e.flash=Math.max(0,e.flash-dt*7); e.t+=dt; e.cd-=dt; S.sT-=dt; S.noFar=(S.noFar||0)-dt; S.guard-=dt; S.brk=(S.brk||0)+dt; if(S.brk>1.8) e.po=Math.min(100,e.po+22*dt); const dx=P.pos.x-e.pos.x, dz=P.pos.z-e.pos.z, d=Math.hypot(dx,dz)||0.01, toA=Math.atan2(dx,dz), ux=dx/d, uz=dz/d, od=cd('Dagger_Attack'), hf=HITF.Dagger_Attack; let mx=0, mz=0, sp=0, turn=0;
  const home=e.camp&&Math.hypot(e.post.x-e.pos.x,e.post.z-e.pos.z)>32&&d>9;
  if(e.state==='windup'){ const a=S.atk, k=clamp(e.t/a.W,0,1); turn=k<0.72?5:1.1; /* he draws back at once, waits, and the last tenth of a second is the blow */
    const q=Math.min(1,k/0.42), at=0.74*(1-(1-q)*(1-q))+0.26*Math.pow(clamp((e.t-(a.W-0.11))/0.11,0,1),2); e.h.clip.at=od*hf*at; if(e.ring){ e.ring.scale.setScalar(2.6*(0.5+0.5*k)); e.ring.material.opacity=0.2+0.55*k*k; }
    if(S.feint&&k>0.6){ e.state='idle'; e.h.clip=null; if(e.ring) e.ring.visible=false; e.cd=rand(0.12,0.3); S.feint=false; }
    else { if(e.t>a.W-0.2&&d>1.2){ mx=Math.sin(e.facing); mz=Math.cos(e.facing); sp=a.l; } else if(d>a.reach*0.92&&k<0.6){ mx=ux; mz=uz; sp=1.6; }
      if(k>=1){ e.state='strike'; e.t=0; if(e.ring) e.ring.visible=false; sfx.swing(); if(d<a.reach&&Math.abs(angDiff(e.facing,toA))<a.arc){ const hp=P.hp; hurtPlayer(a.dmg,a.dmg*0.8,e.pos.x,e.pos.z,{src:e,unblockable:!!a.unb}); if(P.hp<hp&&a.push&&P.kb){ P.kb.x+=ux*a.push; P.kb.z+=uz*a.push; } if(e.stun>0||!e.sw) return; } } } }
  else if(e.state==='strike'){ const a=S.atk, T=0.34, k=clamp(e.t/T,0,1); e.h.clip.at=od*(hf+(1-hf)*0.62*k); if(k<0.35){ mx=Math.sin(e.facing); mz=Math.cos(e.facing); sp=a.l*0.4; } if(k>=1){ e.state='recover'; e.t=0; } }
  else if(e.state==='recover'){ const a=S.atk; e.h.clip&&(e.h.clip.at=od*(hf+(1-hf)*Math.min(0.99,0.62+0.37*clamp(e.t/Math.max(0.3,a.rec),0,1)))); turn=a.next?4:1.2; if(a.next&&e.t>=a.rec){ if(d<4.6) swStart(e,a.next); else { e.state='idle'; e.h.clip=null; e.cd=rand(0.4,0.9); } } else if(e.t>=a.rec){ e.state='idle'; if(e.h.clip) e.h.clip.fade=0.25; e.h.clip=null; e.cd=rand(0.7,1.7); S.guard=rand(0.6,1.3); } }
  else { e.state='idle'; turn=5; const busy=cfBusy()>=(P.hp<45?1:CF.max), want=busy?S.far+1.1:e.cd>0.5?Math.min(S.far,3.4):2.2;
    if(home){ mx=(e.post.x-e.pos.x); mz=(e.post.z-e.pos.z); const l=Math.hypot(mx,mz)||1; mx/=l; mz/=l; sp=2.2; turn=0; e.facing=turnTo(e.facing,Math.atan2(mx,mz),4*dt); }
    else { if(S.sT<=0){ S.sT=rand(1.1,2.6); if(Math.random()<0.45) S.side=-S.side; S.still=Math.random()<0.28; }
      const see=P.strikeT>=0&&P.strikeT<0.12&&d<3.4, aim=P.drawing&&d>4;
      if(see&&!S.saw){ S.saw=true; const r=Math.random(); if(r<0.4) S.guard=0.7; else if(r<0.62){ S.hop=0.24; } } else if(!see) S.saw=false;
      if(S.hop>0){ S.hop-=dt; mx=-ux; mz=-uz; sp=5.4; }
      else if(d>want+0.7){ const far=d>7.5, w=steerRound(e,ux,uz,d,dt); mx=w.x; mz=w.z; if(aim){ mx+=uz*S.side*0.9; mz-=ux*S.side*0.9; const l=Math.hypot(mx,mz); mx/=l; mz/=l; } sp=far?(e.kind==='spear'?4.3:4.9):2.1; }
      else if(d<want-0.6){ mx=-ux; mz=-uz; sp=1.7; }
      else if(!S.still){ mx=uz*S.side; mz=-ux*S.side; sp=busy?0.9:1.25; }
      if(e.cd<=0&&!busy&&d<5&&_shAng(e)<0.6&&!G.cine&&!G.talk){ if(d>2.7&&!(S.noFar>0)&&Math.random()<0.55) S.noFar=1.6; const k=swPick(e,d); if(k){ swStart(e,k); CF.t=-1; } else if(d>2.4){ const w=steerRound(e,ux,uz,d,dt); mx=w.x; mz=w.z; sp=2.8; } } } }
  if(turn) e.facing=turnTo(e.facing,toA,turn*dt);
  if(sp){ e.pos.x+=mx*sp*dt; e.pos.z+=mz*sp*dt; e.phase+=dt*sp*2.2; if(!e.h.clip) walkInto(p,e.phase,sp>3.2?1.3:1); }
  if(!e.h.clip){ if(e.kind==='spear'){ p.aLx=S.guard>0?-1.5:-0.95; } else { if(e.torch) { p.aLx=-1.1; p.aLz=0.4; } if(S.guard>0){ p.aRx=-1.35; p.aRz=0.5; } } }
  e.pos.x+=e.kb.x*dt; e.pos.z+=e.kb.z*dt; e.kb.multiplyScalar(Math.exp(-7*dt)); e.pos.y=floorAt(e.pos.x,e.pos.z); if(FEAT.entPose) FEAT.entPose(e,p,dt); applyPose(e.h,p,dt); e.root.position.copy(e.pos); e.root.rotation.y=e.facing; setFlash(e.h,e.flash*0.9,false); if(e.ring&&e.ring.visible) e.ring.position.set(e.pos.x,e.pos.y+0.06,e.pos.z); }
{ const _u=updateEnt; updateEnt=function(e,dt){ if(e.kind==='spear'||e.kind==='sentry'||e.kind==='officer'){ if(swSoul(e)&&!(e.stun>0)){ const was=SPOS; SPOS=e.pos; try{ return swFoe(e,dt); } finally{ SPOS=was; } } if(e.sw&&!(e.stun>0)) swSleep(e); else if(e.stun>0&&e.h.clip&&e.h.clip.sw){ e.h.clip=null; e.state='idle'; } } return _u(e,dt); };
  /* what a blow of Argis does to such a man */
  const _d=damageEnt; damageEnt=function(e,dmg,fx,fz,src,proj){ const S=e&&e.sw; if(!S||e.dead||src!=='player'||proj&&proj.g) return _d(e,dmg,fx,fz,src,proj); const st=e.state, t=e.t, heavy=!!(proj&&(proj.heavy||proj.guardBreak)), rip=!!(proj&&proj.riposte), front=Math.abs(angDiff(e.facing,Math.atan2(fx-e.pos.x,fz-e.pos.z)))<1.15, open=e.stun>0||rip;
    S.brk=0; const cover=e.kind!=='spear'&&front&&!open&&st==='idle'&&S.guard>0;
    if(!open) e.po-=heavy?62:cover?26:20; if(cover&&!heavy){ dmg*=0.12; sfx.block(); sparkBurst(e.pos.x+Math.sin(e.facing)*0.5,e.pos.y+1.35,e.pos.z+Math.cos(e.facing)*0.5,7,1,0.9,0.7,3); floatText(e.pos.x,e.pos.y+2.7,e.pos.z,'Відбив','block'); S.row=0; if(e.cd>0.35) e.cd=0.35; }
    else { dmg*=rip?0.95:e.stun>0?0.72:st==='recover'?0.7:0.48; if(!open&&++S.row>=2){ S.row=0; S.guard=1.1; S.hop=0.26; } }
    _d(e,dmg,fx,fz,src,proj); if(e.dead) return;
    /* a scratch does not stop a blow already begun */
    if(e.po<=0){ e.po=100; e.stun=Math.max(e.stun||0,1.25); if(e.ring) e.ring.visible=false; e.h.clip=null; e.state='idle'; floatText(e.pos.x,e.pos.y+3,e.pos.z,'Відкрився','heavy'); } else if(!open&&(st==='windup'||st==='strike'||st==='recover')&&!(e.stun>0)&&e.h.clip&&e.h.clip.sw){ e.state=st; e.t=t; if(st==='windup'&&e.ring) e.ring.visible=true; } }; }
/* arrows, riders and the captain hurt a man on foot more than before */
{ const _h=hurtPlayer; hurtPlayer=function(dmg,fear,fx,fz,o){ if(o&&!P.mounted&&!NET.on&&!G.duelOn&&!SQ.sub) dmg*=o.arrow?1.6:o.rider?1.5:o.src&&o.src.kind==='officer'?1.35:1; return _h(Math.round(dmg),fear,fx,fz,o); }; }
CF.max=1;
