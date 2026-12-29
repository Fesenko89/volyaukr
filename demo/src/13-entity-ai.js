/* ================= Entity AI ================= */
function updateEnt(e,dt){
  if(e.net){ NET.updAvatar(e,dt); return; }
  const h=e.h, p=basePose();
  e.flash=Math.max(0,e.flash-dt*7);
  if(e.dead){
    if(e.kind==='rider'&&e.h&&e.H){ e.deadT+=dt; FEAT.deadRider(e,dt); return; }
    e.deadT+=dt;
    if(e.kind==='rider'){ if(!horseDie(e.H,true)) e.H.rig.rotation.z=lerp(e.H.rig.rotation.z,1.4,Math.min(1,dt*4)); animHorse(e.H,dt,0,false); p.bx=-1.2; }
    else { p.bx=-1.5; p.aLx=-2.4; p.aRx=-2.6; }
    e.pos.x+=e.kb.x*dt; e.pos.z+=e.kb.z*dt; e.kb.multiplyScalar(Math.exp(-6*dt));
    applyPose(h,p,dt); setFlash(h,e.flash,false);
    e.root.position.set(e.pos.x,groundH(e.pos.x,e.pos.z)-Math.max(0,e.deadT-3)*0.6,e.pos.z);
    if(e.deadT>5) removeEnt(e);
    return;
  }
  if(e.down&&FEAT.entDown&&!e.champ){ FEAT.entDown(e,dt); return; }
  if(G.duelOn&&e.hostile&&!e.champ){ FEAT.spectate(e,dt); return; }
  if(e.stun>0&&!e.H){ FEAT.stunned(e,dt); return; }
  if(e.champ){ FEAT.champ(e,dt); return; }
  if(e.riding){ p.lL=-1.2; p.lR=-1.2; p.aLx=-0.9; p.aRx=-0.9; p.aLz=0.4; p.aRz=-0.4; applyPose(h,p,dt); return; }
  const dx=P.pos.x-e.pos.x, dz=P.pos.z-e.pos.z, dist=Math.hypot(dx,dz)||0.001, toA=Math.atan2(dx,dz);
  e.t+=dt; e.cd-=dt;
  let mvx=0,mvz=0,sp=0;
  const pOk=!P.dead && G.endT<0;
  switch(e.kind){
    case 'spear':{
      const active=(G.alarm||dist<30)&&pOk;
      if(active && dist<26) e.facing=turnTo(e.facing,toA,1.3*dt); else e.facing=turnTo(e.facing,e.baseFacing,1*dt);
      const back=Math.hypot(e.post.x-e.pos.x,e.post.z-e.pos.z); if(back>0.8){ mvx=(e.post.x-e.pos.x)/back; mvz=(e.post.z-e.pos.z)/back; sp=2; }
      p.aLx=-0.9;
      if(e.state==='idle'){ if(active && dist<4.4 && Math.abs(angDiff(e.facing,toA))<0.9 && e.cd<=0){ e.state='windup'; e.t=0; e.ring.visible=true; } }
      else if(e.state==='windup'){ const k=clamp(e.t/0.55,0,1); p.aRx=lerp(-0.2,0.6,k); p.bz=-0.25*k; e.ring.scale.setScalar(3.6*(0.5+0.5*k)); e.ring.material.opacity=0.35+0.6*k;
        if(e.t>=0.55){ e.state='strike'; e.t=0; e.ring.visible=false; noise(0.12,700,1800,1.2,0.18);
          if(dist<4.8 && Math.abs(angDiff(e.facing,toA))<1.0) hurtPlayer(16,32,e.pos.x,e.pos.z,{src:e}); } }
      else if(e.state==='strike'){ p.aRx=-0.35; p.bz=0.45; p.ux=0.25; if(e.t>=0.3){ e.state='idle'; e.cd=1.3; } }
      break;}
    case 'archer':{
      const active=(G.alarm||dist<26)&&pOk;
      if(active&&!G.alarm&&dist<26) raiseAlarm();
      if(e.state==='idle'){ e.facing=turnTo(e.facing,active?toA:e.baseFacing,3*dt); if(active && dist<36 && e.cd<=0){ e.state='aim'; e.t=0; } }
      else if(e.state==='aim'){ e.facing=turnTo(e.facing,toA,5*dt); p.aLx=-1.57; p.aRx=-1.45; p.aRz=-0.35; archerTurn(p,0,false); e.aim=e.facing; e.aimD=e.t*1.3;
        if(e.t>=1.0){ const tt=dist/26; const tx=P.pos.x+P.vx*tt*0.8, tz=P.pos.z+P.vz*tt*0.8; const ax=tx-e.pos.x, az=tz-e.pos.z, al=Math.hypot(ax,az)||1;
          spawnArrow('enemy',e.pos.x+ax/al*0.8,e.pos.y+1.6,e.pos.z+az/al*0.8,ax/al,az/al,26,9); tone('triangle',260,120,0.15,0.1);
          e.state='idle'; e.cd=rand(2.4,3.6); } }
      break;}
    case 'forager':{
      if(e.state==='idle'){ e.facing+=Math.sin(G.clock*0.5+e.phase)*dt*0.5; p.ux=0.6; p.aRx=-1.2+Math.sin(G.clock*4+e.phase)*0.4; if(dist<17&&pOk){ e.state='flee'; bark('Аргіс',LINE('entity-ai.arhis.01'),3); } }
      else if(e.state==='flee'){ const fx=PCAMP.x-e.pos.x, fz=PCAMP.z-e.pos.z, fl=Math.hypot(fx,fz)||1; mvx=fx/fl; mvz=fz/fl; sp=5.2; e.facing=Math.atan2(mvx,mvz);
        if(fl<14){ e.dead=true; removeEnt(e); return; } }
      break;}
    case 'rider':{
      let tx=e.post.x, tz=e.post.z, want=null;
      if(e.state==='hunt'){ const h0=(e.huntList||herders).find(x=>x.state!=='caught'&&!x.dead); if(h0){ tx=h0.pos.x; tz=h0.pos.z; } sp=8.5; want=Math.atan2(tx-e.pos.x,tz-e.pos.z); }
      else if(e.state==='patrol'){ const w=e.wps[e.wi||0]; if(Math.hypot(w.x-e.pos.x,w.z-e.pos.z)<4) e.wi=((e.wi||0)+1)%e.wps.length; sp=5.5; want=Math.atan2(w.x-e.pos.x,w.z-e.pos.z); }
      else if(e.state==='warn'){ sp=12.6; want=Math.atan2(PCAMP.x-e.pos.x,PCAMP.z-e.pos.z); }
      else if(e.state==='chase'){
        if(!pOk){ e.state='return'; break; }
        const lead=Math.min(1,dist/14); tx=P.pos.x+P.vx*lead*0.6; tz=P.pos.z+P.vz*lead*0.6; sp=e.pursuer?13:12.3;
        want=Math.atan2(tx-e.pos.x,tz-e.pos.z);
        if(!G.pursuit && !e.free && Math.hypot(e.pos.x-PCAMP.x,e.pos.z-PCAMP.z)>78){ e.state='return'; }
        if(dist<3.6 && e.cd<=0 && Math.abs(angDiff(e.facing,toA))<1.3){ e.state='windup'; e.t=0; e.ring.visible=true; }
      }
      else if(e.state==='windup'){ sp=11; want=toA; const k=clamp(e.t/0.32,0,1); p.aRx=lerp(-0.2,0.7,k); e.ring.scale.setScalar(3.2*(0.5+0.5*k)); e.ring.material.opacity=0.4+0.5*k;
        if(e.t>=0.32){ e.ring.visible=false; noise(0.12,700,1800,1.2,0.18); if(dist<4.2) hurtPlayer(12,16,e.pos.x,e.pos.z,{src:e,rider:true}); e.state='pass'; e.t=0; e.cd=1.8; } }
      else if(e.state==='pass'){ sp=12; p.aRx=-0.3; if(e.t>1.1) e.state=e.flee?'flee':'chase'; }
      else if(e.state==='return'){ sp=7; want=Math.atan2(e.post.x-e.pos.x,e.post.z-e.pos.z); if(Math.hypot(e.post.x-e.pos.x,e.post.z-e.pos.z)<3){ e.state='idle'; e.facing=e.baseFacing; }
        if(G.alarm&&e.camp&&pOk&&dist<40) e.state='chase'; }
      else if(e.state==='flee'){ sp=12; want=Math.atan2(PCAMP.x-e.pos.x,PCAMP.z-e.pos.z); if(Math.hypot(e.pos.x-PCAMP.x,e.pos.z-PCAMP.z)<20){ e.dead=true; removeEnt(e); return; } }
      else if(e.state==='idle'){ sp=0; if(G.alarm&&e.camp&&pOk&&dist<60) e.state='chase'; }
      if(want!==null) e.facing=turnTo(e.facing,want,2.6*dt);
      e.speed=lerp(e.speed||0,sp,Math.min(1,dt*3));
      e.pos.x+=Math.sin(e.facing)*e.speed*dt; e.pos.z+=Math.cos(e.facing)*e.speed*dt;
      sp=0; mvx=0; mvz=0;
      animHorse(e.H,dt,e.speed,false);
      p.lL=-0.7; p.lR=-0.7; p.ux=0.1+e.speed*0.012;
      if(e.speed>8){ e.dustT=(e.dustT||0)+dt*e.speed*0.5; if(e.dustT>1){ e.dustT=0; hoofDust(e.pos,e.facing,e.speed); } }
      break;}
    case 'scy':{
      let tx=e.pos.x, tz=e.pos.z, spd=0, want=null;
      if(e.mode==='follow'&&pOk&&!e.riding){
        const hx=Math.sin(P.heading), hz=Math.cos(P.heading), s=e.slot;
        tx=P.pos.x-hx*s.back+hz*s.side; tz=P.pos.z-hz*s.back-hx*s.side;
        const d=Math.hypot(tx-e.pos.x,tz-e.pos.z);
        if(d>75&&!G.cine){ const bx=P.pos.x-hx*40, bz=P.pos.z-hz*40; e.pos.set(bx+rand(-6,6),0,bz+rand(-6,6)); e.facing=P.heading; e.speed=P.speed; }
        spd=d<2?Math.min(P.speed,19):clamp(d*1.4+P.speed*0.6,0,19.5); if(d<2&&P.speed<0.8) spd=0;
        want=d>1.2?Math.atan2(tx-e.pos.x,tz-e.pos.z):(P.speed>1?P.heading:null);
      } else if(e.mode==='hold'){ const d=Math.hypot(e.hold.x-e.pos.x,e.hold.z-e.pos.z); if(d>2.5){ spd=Math.min(d*1.4,13); want=Math.atan2(e.hold.x-e.pos.x,e.hold.z-e.pos.z); } else if(e.holdFace!==undefined) want=e.holdFace; }
      else if(e.mode==='race'&&G.race&&G.race.state==='run'){ const tgt=raceTarget(e.ri); const d=Math.hypot(tgt.x-e.pos.x,tgt.z-e.pos.z);
        if(d<7&&e.ri<=RACE_POSTS.length) e.ri++; spd=e.raceSpd*(e.ri>=RACE_POSTS.length?1.04:1)*(e.trip>0?0.35:1); want=Math.atan2(tgt.x-e.pos.x,tgt.z-e.pos.z);
        if(!(e.jy>0)){ const ax=e.pos.x+Math.sin(e.facing)*3.2, az=e.pos.z+Math.cos(e.facing)*3.2; if(hurdleCross(e.pos.x,e.pos.z,ax,az,false)){ if(Math.random()<0.8) e.jv=6.6; else e.willTrip=true; } }
        const hc=hurdleCross(e.lx||e.pos.x,e.lz||e.pos.z,e.pos.x,e.pos.z,e.jy>0.4); if(hc==='hit'){ e.trip=1.2; noise(0.15,200,500,1,0.12); } e.lx=e.pos.x; e.lz=e.pos.z; if(e.trip>0) e.trip-=dt; }
      else if(e.mode==='race'){ spd=0; want=e.holdFace; }
      else { if(dist<9&&pOk) want=toA; }
      if(want!==null) e.facing=turnTo(e.facing,want,(e.mode==='race'?2.4:3.2)*dt);
      e.speed=lerp(e.speed||0,spd,Math.min(1,dt*2.4));
      e.pos.x+=Math.sin(e.facing)*e.speed*dt; e.pos.z+=Math.cos(e.facing)*e.speed*dt;
      if(e.jv||e.jy>0){ e.jv=(e.jv||0)-17*dt; e.jy=Math.max(0,(e.jy||0)+e.jv*dt); if(e.jy<=0){ e.jy=0; e.jv=0; } } e.H.jumping=e.jy>0.05;
      animHorse(e.H,dt,e.speed,e.mode==='idle'&&e.speed<0.3);
      p.lL=-0.7; p.lR=-0.7; p.ux=0.1+e.speed*0.012;
      if(e.speed>8&&waterDepth(e.pos.x,e.pos.z)<0){ e.dustT=(e.dustT||0)+dt*e.speed*0.5; if(e.dustT>1){ e.dustT=0; hoofDust(e.pos,e.facing,e.speed); } }
      // the squad shoots at Persians who are already fighting
      if((e.mode==='follow'||e.ord==='volley'||e.ord==='lure')&&e.ord!=='wait'&&e.ord!=='down'&&pOk&&e.cd<=0&&!G.truce){ let best=null,bd=e.ord==='volley'?48:34;
        for(const t of ents){ if(!t.hostile||t.dead) continue; const ok=(t.kind==='rider'&&['chase','hunt','windup','pass','warn','flee'].includes(t.state))||((t.kind==='spear'||t.kind==='archer'||t.kind==='officer')&&G.alarm)||(t.kind==='forager'&&t.state==='flee'); if(!ok) continue;
          const dd=Math.hypot(t.pos.x-e.pos.x,t.pos.z-e.pos.z); if(dd<bd){bd=dd;best=t;} }
        if(e.ord==='volley'&&SQ.focus&&!SQ.focus.dead&&SQ.focus.hostile){ const dd=Math.hypot(SQ.focus.pos.x-e.pos.x,SQ.focus.pos.z-e.pos.z); if(dd<50){ bd=dd; best=SQ.focus; } }
        if(best){ const tt=bd/30, sp2=best.kind==='rider'?(best.speed||0):0, txx=best.pos.x+Math.sin(best.facing)*sp2*tt, tzz=best.pos.z+Math.cos(best.facing)*sp2*tt, ax=txx-e.pos.x, az=tzz-e.pos.z, al=Math.hypot(ax,az)||1;
          spawnArrow('ally',e.pos.x+ax/al,e.pos.y+2.4,e.pos.z+az/al,ax/al,az/al,30,best.kind==='spear'?14:11,{any:true}); tone('triangle',300,140,0.12,0.06); e.shootT=0.5; e.shootA=Math.atan2(ax,az); e.cd=rand(2.0,3.2); }
        else e.cd=0.4; }
      if(e.shootT>0||e.shootA!==undefined&&e.ord==='volley'&&e.cd<0.8){ const loosed=e.shootT>0; e.shootT-=dt; p.aLx=-1.57; p.aRx=loosed?-1.0:-1.45; p.aRz=-0.35; e.aim=e.shootA; e.aimD=loosed?0:1-e.cd/0.8; archerTurn(p,angDiff(e.facing,e.shootA),true); }
      sp=0; mvx=0; mvz=0;
      break;}
    case 'sentry':{
      p.aLx=-1.25; p.aLz=0.25;
      if(!G.alarm&&!NIGHT.alarmed){
        if(e.state==='patrol'){ const w=e.wps[e.wi], fx=w.x-e.pos.x, fz=w.z-e.pos.z, fl=Math.hypot(fx,fz); if(fl<0.8){ e.wi=(e.wi+1)%e.wps.length; e.state='look'; e.t=0; } else { mvx=fx/fl; mvz=fz/fl; sp=1.3; e.facing=turnTo(e.facing,Math.atan2(fx,fz),3*dt); } }
        else if(e.state==='look'){ e.facing+=Math.sin(e.t*1.3)*dt*1.1; if(e.t>3.2) e.state='patrol'; }
        else if(e.state==='suspect'){ e.facing=turnTo(e.facing,toA,2*dt); if(e.t>3&&G.sus<0.45) e.state='patrol'; }
        const R0=P.mounted?21:P.sneak?7.5:13, ang=Math.abs(angDiff(e.facing,toA));
        if(pOk&&dist<R0&&ang<0.95){ const k=(1-dist/R0)*(P.mounted?1.7:1)*(P.speed>4.5?1.6:P.speed<0.6?0.45:1)*(P.sneak?0.55:1); G.sus=Math.min(1,G.sus+dt*(0.35+1.5*k));
          if(G.sus>0.55&&e.state!=='suspect'){ e.state='suspect'; e.t=0; bark('Вартовий',LINE('entity-ai.vartovyi.01'),1.8); } }
        if(pOk&&dist<(P.sneak&&ang>1.6?0.9:1.6)) G.sus=1;
      } else { e.facing=turnTo(e.facing,toA,4*dt);
        if(e.state==='windup'){ const k=clamp(e.t/0.5,0,1); p.aRx=lerp(-0.4,-2.6,k); if(e.ring){ e.ring.visible=true; e.ring.scale.setScalar(3*(0.5+0.5*k)); e.ring.material.opacity=0.35+0.6*k; }
          if(e.t>=0.5){ e.state='hunt'; e.cd=1.3; if(e.ring) e.ring.visible=false; noise(0.1,700,1800,1.2,0.15); if(pOk&&dist<2.6&&Math.abs(angDiff(e.facing,toA))<1.0) hurtPlayer(9,10,e.pos.x,e.pos.z,{src:e}); } }
        else if(dist>1.8&&pOk){ mvx=dx/dist; mvz=dz/dist; sp=3.4; } else if(pOk&&e.cd<=0){ e.state='windup'; e.t=0; } }
      break;}
    case 'herder':{
      if(e.state==='run'){ const tg=e.runTo||CAMP; const fx=tg.x-e.pos.x, fz=tg.z-e.pos.z, fl=Math.hypot(fx,fz)||1; if(fl>12){ mvx=fx/fl; mvz=fz/fl; sp=4.6; e.facing=Math.atan2(mvx,mvz); } }
      else if(e.state==='caught'){ p.aLx=-2.8; p.aRx=-2.8; }
      break;}
    case 'hunter':{
      e.facing=turnTo(e.facing,toA,3*dt); p.aLx=-1.57; p.aRx=-1.45; p.aRz=-0.35; archerTurn(p,0,false); e.aim=e.facing; e.aimD=clamp(1.2-e.cd,0,1);
      if(e.cd<=0){ let best=null,bd=40; for(const r of ents){ if(r.kind!=='rider'||r.dead||!r.pursuer) continue; const d=Math.hypot(r.pos.x-e.pos.x,r.pos.z-e.pos.z); if(d<bd){bd=d;best=r;} }
        if(best){ const tt=bd/30, tx=best.pos.x+Math.sin(best.facing)*best.speed*tt, tz=best.pos.z+Math.cos(best.facing)*best.speed*tt, ax=tx-e.pos.x, az=tz-e.pos.z, al=Math.hypot(ax,az)||1;
          e.facing=Math.atan2(ax,az); spawnArrow('ally',e.pos.x+ax/al,e.pos.y+1.6,e.pos.z+az/al,ax/al,az/al,30,16); }
        e.cd=rand(1.5,2.3); }
      break;}
    case 'prisoner':{ p.lL=-1.4; p.lR=-1.3; p.by=-0.55; p.ux=0.3; p.aLx=-0.6; p.aRx=-0.4; break;}
    case 'elder': case 'npc': case 'kid':{
      const job=e.talking?null:e.job, ck=G.clock+e.phase;
      if(job==='sit'){ p.lL=-1.45; p.lR=-1.35; p.by=-0.52; p.ux=0.18; p.aLx=-0.5; p.aRx=-0.5;
        if(Math.sin(ck*0.6)>0.55){ p.aRx=-1.3+Math.sin(ck*5)*0.35; p.uy=Math.sin(ck*0.9)*0.3; } e.facing=turnTo(e.facing,e.baseFacing,2*dt); }
      else if(job==='stir'){ p.aRx=-1.15+Math.sin(ck*2.2)*0.18; p.aRz=-0.25+Math.cos(ck*2.2)*0.3; p.aLx=-0.8; p.ux=0.35; e.facing=e.baseFacing; }
      else if(job==='walk'){
        if(e.wait>0){ e.wait-=dt; } else { const tg=e.path[e.wp||0], fx=tg.x-e.pos.x, fz=tg.z-e.pos.z, fl=Math.hypot(fx,fz);
          if(fl<0.6){ e.wp=((e.wp||0)+1)%e.path.length; if(!e.led) e.wait=rand(1,3); } else { const w=steerRound(e,fx/fl,fz/fl,fl,dt); mvx=w.x; mvz=w.z; sp=e.spd; e.facing=turnTo(e.facing,Math.atan2(mvx,mvz),4*dt); } }
        if(e.jug&&!e.potHip){ p.aLx=-2.9; p.aLz=-0.3; }
        if(e.led){ if(!e.h.ikB){ p.aLx=-0.9; p.aLz=0.5; } const L=e.led; const bx=e.pos.x-Math.sin(e.facing)*2.4+Math.cos(e.facing)*0.6, bz=e.pos.z-Math.cos(e.facing)*2.4-Math.sin(e.facing)*0.6;
          const lx=bx-L.root.position.x, lz=bz-L.root.position.z, ll=Math.hypot(lx,lz); let hs=0; if(ll>0.15){ hs=Math.min(ll*3,e.spd*1.4); L.root.position.x+=lx/ll*hs*dt; L.root.position.z+=lz/ll*hs*dt; L.root.rotation.y=turnTo(L.root.rotation.y,Math.atan2(lx,lz),3*dt); }
          L.root.position.y=groundH(L.root.position.x,L.root.position.z); animHorse(L,dt,hs*0.9,false); } }
      else if(job==='circle'){ e.ang+=dt*e.spd/e.rad; e.pos.x=e.center.x+Math.sin(e.ang)*e.rad; e.pos.z=e.center.z+Math.cos(e.ang)*e.rad;
        e.facing=e.ang+Math.PI/2; e.phase+=dt*e.spd*2.6; walkInto(p,e.phase,1.3); p.aRx=-0.6+Math.sin(e.phase)*0.6; }
      else if(job==='watch'){ const tg=e.watchPos, fx=tg.x-e.pos.x, fz=tg.z-e.pos.z, fl=Math.hypot(fx,fz);
        if(fl>0.5){ mvx=fx/fl; mvz=fz/fl; sp=e.kind==='kid'?3.4:2.4; e.facing=turnTo(e.facing,Math.atan2(fx,fz),6*dt); } else e.facing=turnTo(e.facing,e.watchFace,4*dt);
        if(e.throwT>0){ e.throwT-=dt; const q=e.throwT; if(q>0.3){ p.aLx=0.9; p.aRx=0.9; p.ux=-0.25; } else { p.aLx=-2.9; p.aRx=-2.9; p.ux=0.2; } }
        else if(e.cheerT>0){ e.cheerT-=dt; p.aLx=-2.8; p.aRx=-2.8; p.aLz=0.4; p.aRz=-0.4; p.by=Math.abs(Math.sin(G.clock*11))*0.22; } }
      else if(job==='spar'){ const c=(ck*0.9)%1; p.aRx=c<0.5?lerp(-0.4,-2.4,c/0.5):lerp(-2.4,-0.4,(c-0.5)/0.5); p.aRz=-0.5; p.aLx=-0.9; p.ux=0.2; p.bz=Math.sin(ck*1.8)*0.15; e.facing=e.baseFacing+Math.sin(ck*0.9)*0.2;
        if(c>0.45&&c<0.5&&!e.hit){ e.hit=true; if(G.state==='play'&&dist<20) tone('square',900+rand(-60,60),600,0.06,0.04*(1-dist/20)); } if(c<0.4) e.hit=false; }
      else if(job==='follow'){ const tx=P.pos.x-Math.sin(P.heading)*1.6, tz=P.pos.z-Math.cos(P.heading)*1.6, fx=tx-e.pos.x, fz=tz-e.pos.z, fl=Math.hypot(fx,fz);
        if(fl>1){ mvx=fx/fl; mvz=fz/fl; sp=Math.min(fl*1.8,7.5); e.facing=turnTo(e.facing,Math.atan2(fx,fz),6*dt); } }
      else if(job==='lost'){ p.lL=-1.45; p.lR=-1.35; p.by=-0.52; p.ux=0.5; p.aLx=-2.2; p.aRx=-2.2; }
      else if(job==='archery'){ const tg=e.target, c=(ck*0.3)%1; e.facing=Math.atan2(tg.x-e.pos.x,tg.z-e.pos.z);
        if(c<0.55){ p.aLx=-1.57; p.aRx=-1.45; p.aRz=0.35; archerTurn(p,0,false); e.aim=e.facing; e.aimD=c<0.5?c/0.4:0; }
        if(c>=0.5&&!e.shot){ e.shot=true; const ax=tg.x-e.pos.x, az=tg.z-e.pos.z, al=Math.hypot(ax,az); spawnArrow('ally',e.pos.x+ax/al,e.pos.y+1.35,e.pos.z+az/al,ax/al,az/al,32,0,{life:(al-1.62)/32,stick:true,harmless:true,stickY:groundH(tg.x,tg.z)+1.3+rand(-0.3,0.3)}); }
        if(c<0.4) e.shot=false; }
      else if(job&&FEAT.job(job,e,p,dt,ck,dist)){}
      else { e.facing=turnTo(e.facing,(G.talk&&G.talk.e===e)?toA:e.baseFacing,2*dt); }
      if(e.kind==='kid'&&!job){ p.by=Math.abs(Math.sin(G.clock*5+e.phase))*0.15; }
      if(G.state==='play'&&e.line&&!e.reply&& !e.barked && dist<7 && !P.dead){ e.barked=true; bark(e.who,e.line,3.5); }
      break;}
  }
  if(sp){ e.pos.x+=mvx*sp*dt; e.pos.z+=mvz*sp*dt; e.phase+=dt*sp*2.2; walkInto(p,e.phase,sp>3.2?1.3:1); }
  e.pos.x+=e.kb.x*dt; e.pos.z+=e.kb.z*dt; e.kb.multiplyScalar(Math.exp(-7*dt));
  e.pos.y=floorAt(e.pos.x,e.pos.z);
  if(FEAT.entPose) FEAT.entPose(e,p,dt);
  applyPose(h,p,dt);
  e.root.position.copy(e.pos); if(e.jy) e.root.position.y+=e.jy; e.root.rotation.y=e.facing;
  setFlash(h,e.flash*0.9,false); if(e.H) setFlash(e.H,e.flash*0.6,false);
  if(e.ring&&e.ring.visible) e.ring.position.set(e.pos.x,e.pos.y+0.06,e.pos.z);
}
// solid bodies: people, animals and the camp pen fence block the hero
function _pc(o,x,z,m){ const dx=o.x-x, dz=o.z-z, d=Math.hypot(dx,dz); if(d<m&&d>0.001){ o.x+=dx/d*(m-d); o.z+=dz/d*(m-d); } }
function _pLong(o,x,z,ry,half,rr,r){ const fx=Math.sin(ry), fz=Math.cos(ry); let t=(o.x-x)*fx+(o.z-z)*fz; t=clamp(t,-half,half); _pc(o,x+fx*t,z+fz*t,rr+r); }
function bodyCollide(o,r){
  for(const e of ents){ if(e.dead||e.hostile||e.riding===P||e.asleep) continue; if(Math.abs(e.pos.x-o.x)>4||Math.abs(e.pos.z-o.z)>4) continue; if(Math.abs((e.pos.y||0)-(o.y||0))>1.2) continue;
    if(e.H) _pLong(o,e.pos.x,e.pos.z,e.facing||0,0.7,0.5,r); else _pc(o,e.pos.x,e.pos.z,(e.scale&&e.scale<0.8?0.3:0.4)+r); }
  for(const c of COWS){ const g=c.g.position; if(Math.abs(g.x-o.x)<4&&Math.abs(g.z-o.z)<4) _pLong(o,g.x,g.z,c.g.rotation.y,0.55,0.45,r); }
  if(typeof OXEN!=='undefined') for(const x of OXEN){ const g=x.g.position; if(Math.abs(g.x-o.x)<4&&Math.abs(g.z-o.z)<4) _pLong(o,g.x,g.z,x.g.rotation.y,0.7,0.55,r); }
  for(const n of campNPC){ const H=n.grazeHorse; if(!H) continue; const g=H.root.position; if(Math.abs(g.x-o.x)<4&&Math.abs(g.z-o.z)<4) _pLong(o,g.x,g.z,H.root.rotation.y,0.7,0.45,r); }
  if(typeof flock!=='undefined') for(const sh of flock){ const g=sh.g.position; if(Math.abs(g.x-o.x)<3&&Math.abs(g.z-o.z)<3) _pc(o,g.x,g.z,0.45+r); }
  for(const d of dogs){ if(d.pos&&Math.abs(d.pos.x-o.x)<2&&Math.abs(d.pos.z-o.z)<2) _pc(o,d.pos.x,d.pos.z,d===FEAT.petObj&&o===P.pos?0.34:0.3+r); }
  if(!P.mounted&&P.H&&P.H.root.visible&&P.H.root.parent) _pLong(o,HS.pos.x,HS.pos.z,HS.heading||0,0.7,FEAT.petHorse&&o===P.pos?0.10:0.45,r);
  const pen=G.pen; if(pen){ const dx=o.x-pen.x, dz=o.z-pen.z, d=Math.hypot(dx,dz); if(Math.abs(d-7)<r+0.15&&d>0.01){
      let a=Math.atan2(dx,dz); if(a<0) a+=TAU; const gap=a>3/14*TAU&&a<4/14*TAU; if(!gap){ const tgt=d<7?7-r-0.15:7+r+0.15; o.x=pen.x+dx/d*tgt; o.z=pen.z+dz/d*tgt; } } } }
/* a walker looks a step ahead: a wagon, a post or a pit in the way he goes round, and keeps to the side he chose */
const _steer={x:0,z:0};
function steerRound(e,hx,hz,far,dt){ _steer.x=hx; _steer.z=hz; if(Math.hypot(e.pos.x-camera.position.x,e.pos.z-camera.position.z)>75) return _steer; const y=floorAt(e.pos.x,e.pos.z), A=Math.min(1.3,far); e.srT=(e.srT||0)-dt;
  const bad=(x,z)=>{ const px=e.pos.x+x*A, pz=e.pos.z+z*A; if(Math.abs(floorAt(px,pz)-y)>0.28*Math.max(1,A)) return true; for(const u of [0.25,0.65]) for(const v of [-0.4,0.4]) if(Math.abs(floorAt(e.pos.x+x*u-z*v,e.pos.z+z*u+x*v)-y)>0.3) return true; for(const o of obstacles){ if(o.r<0.2||Math.abs(o.x-px)>o.r+0.3||Math.abs(o.z-pz)>o.r+0.3||o.kib) continue; const d=Math.hypot(o.x-px,o.z-pz); if(d<o.r+0.28&&d<Math.hypot(o.x-e.pos.x,o.z-e.pos.z)) return true; } return false; };
  if(!bad(hx,hz)) return _steer; if(e.srT<=0) e.srS=0; const S=e.srS?[e.srS,-e.srS]:[1,-1];
  for(let k=1;k<6;k++) for(const s of (e.srS?S.slice(0,k<5?1:2):S)){ const a=s*k*0.42, c=Math.cos(a), n=Math.sin(a), x=hx*c+hz*n, z=hz*c-hx*n; if(!bad(x,z)){ e.srS=s; e.srT=1.6; _steer.x=x; _steer.z=z; return _steer; } } return _steer; }
function pushOut(o,r,foot){ seloCollide(o,r,foot);
  for(let i=0,n=obstacles.length;i<n;i++){ const ob=obstacles[i], dx=o.x-ob.x, m=ob.r+r; if(dx>=m||dx<=-m) continue; const dz=o.z-ob.z; if(dz>=m||dz<=-m||foot&&(ob.np||ob.kib)) continue; const d=Math.sqrt(dx*dx+dz*dz); if(d<m&&d>0.001){ o.x+=dx/d*(m-d); o.z+=dz/d*(m-d); } }
}
function separate(){
  const list=ents.filter(e=>!e.dead&&!e.riding&&(e.kind==='rider'||e.kind==='scy'||e.kind==='sentry'||e.kind==='spear'||e.kind==='archer'||e.kind==='officer'||e.kind==='forager'||e.kind==='herder'));
  for(let i=0;i<list.length;i++){ const a=list[i];
    for(let j=i+1;j<list.length;j++){ const b=list[j]; const dx=b.pos.x-a.pos.x, dz=b.pos.z-a.pos.z, m=a.radius+b.radius; if(dx>=m||dx<=-m||dz>=m||dz<=-m) continue; const d=Math.hypot(dx,dz);
      if(d<m&&d>0.0001){ const push=(m-d)/2; a.pos.x-=dx/d*push; a.pos.z-=dz/d*push; b.pos.x+=dx/d*push; b.pos.z+=dz/d*push; } }
    if(a.hostile && !P.dead){ const dx=a.pos.x-P.pos.x, dz=a.pos.z-P.pos.z, d=Math.hypot(dx,dz), m=a.radius+1.1;
      if(d<m&&d>0.0001){ const k=a.kind==='spear'?0.15:0.6; a.pos.x+=dx/d*(m-d)*k; a.pos.z+=dz/d*(m-d)*k; P.pos.x-=dx/d*(m-d)*(1-k); P.pos.z-=dz/d*(m-d)*(1-k);
        if(a.kind==='spear'&&P.speed>9){ P.speed*=0.4; addFear(18); } } }
    if(a.kind==='scy'&&!P.dead){ const dx=a.pos.x-P.pos.x, dz=a.pos.z-P.pos.z, d=Math.hypot(dx,dz), m=a.radius+(P.mounted?1.4:0.7); if(d<m&&d>0.0001){ a.pos.x+=dx/d*(m-d); a.pos.z+=dz/d*(m-d); } }
    if(a.kind!=='rider') pushOut(a.pos,a.radius);
  }
}

