/* ================= Camera ================= */
const camLook=new V(0,1,0); let camInit=false;
/* how the camera stands behind Argis; the kinds are in 65-views.js, CMV is the one in use, eased between them */
const CMV={d:1,side:0,up:0,lag:14,fov:55,eyes:false};
let camEyes=()=>false, eyesCam=()=>{};
function camScale(){ const a=W/H; return a<0.8?1.5:a<1.2?1.2:1; }
// a place where the camera may be near a wagon-house: inside under the roof, outside clear of the felt, or in the doorway
function yurtFree(Y,x,y,z){ const l=yLocal(Y,x,z), r=Math.hypot(l.lx,l.lz), h=y-Y.top; if(r>Y_WALL+0.75||h<-0.5) return true;
  const top=yRoofY(Y,r); if(h>top+0.6) return true; if(r<Y_WALL-0.45&&h<top-0.4) return !(Y.parts&&h<2.6&&Y.parts.some(q=>{ const sx=q[2]-q[0], sz=q[3]-q[1], u=clamp(((l.lx-q[0])*sx+(l.lz-q[1])*sz)/(sx*sx+sz*sz),0,1); return Math.hypot(l.lx-q[0]-sx*u,l.lz-q[1]-sz*u)<0.3; }));
  return l.lz>0&&Math.abs(l.lx)<0.95&&h<Y_WH-0.7; }
const _ci=new V(), _cf=new V(), _cb=new V();
// with a wall right behind him he would fill the picture: then he is not drawn
function camNear(){ const n=!P.mounted&&Math.hypot(CAM.pos.x-P.pos.x,CAM.pos.y-P.pos.y-1.5,CAM.pos.z-P.pos.z)<(CAM.hid?1.25:1.05)&&!!insideYurt(P.pos,P.pos.y); if(n!==!!CAM.hid){ CAM.hid=n; P.h.root.visible=!n; } }
// the camera is drawn in along its line to the player until it stands free; when that leaves it at his back, it looks for room higher up
function camInterior(dp){ let Y=null; for(const q of YURTS) if(Math.hypot(P.pos.x-q.x,P.pos.z-q.z)<22) Y=q; if(!Y) return; const ey=P.pos.y+(P.mounted?2.6:1.6); _cf.set(P.pos.x,ey,P.pos.z);
  const dx=dp.x-_cf.x, dy=dp.y-ey, dz=dp.z-_cf.z, L=Math.hypot(dx,dy,dz)||1, hd=Math.hypot(dx,dz)||1e-4, p0=Math.asin(clamp(dy/L,-1,1)); let best=-1; const inCurt=!yurtFree(Y,_cf.x,ey,_cf.z);
  for(const e of [0,0.3,0.6,0.9]){ const p=Math.min(p0+e,1.25), c=Math.cos(p), s=Math.sin(p); let d=0; for(let k=1;k<=40;k++){ const t=L*k/40; _ci.set(_cf.x+dx/hd*c*t,ey+s*t,_cf.z+dz/hd*c*t); if(!yurtFree(Y,_ci.x,_ci.y,_ci.z)&&!(inCurt&&t<0.7)) break; d=t; }
    if(d>best+0.5){ best=d; _cb.set(_cf.x+dx/hd*c*d,ey+s*d,_cf.z+dz/hd*c*d); } if(best>=Math.min(L-0.2,3)) break; }
  if(best<0) _cb.copy(_cf); dp.copy(_cb); }
/* the wagons are boxes to the camera: with one at his back it stops short of the boards, or rises until it looks over his shoulder from above */
const _cwL=[];
function camWagons(dp,tx,ty,tz){ const dx=dp.x-tx, dy=dp.y-ty, dz=dp.z-tz, L=Math.hypot(dx,dy,dz)||1, hd=Math.hypot(dx,dz)||1e-4; _cwL.length=0; for(const k of KIBS) if(!(KIB.in&&k===KIB.cur)&&Math.abs(k.x-tx)<L+6&&Math.abs(k.z-tz)<L+6) _cwL.push(k); if(!_cwL.length)return;
  const ux=dx/hd, uz=dz/hd, p0=Math.asin(clamp(dy/L,-1,1)); let best=-1, bx=0, by=0, bz=0;
  /* first straight up his back, then, against a wall, from the side */
  for(const w of [0,0.6,-0.6,1.05,-1.05,1.45,-1.45]){ const cw=Math.cos(w), sw=Math.sin(w), wx=ux*cw+uz*sw, wz=uz*cw-ux*sw;
    for(const e of w?[0.1,0.45]:[0,0.25,0.5,0.75,1.0]){ const p=Math.min(p0+e,1.3), c=Math.cos(p), n=Math.sin(p), X=wx*c, Z=wz*c; let d=L; for(const k of _cwL){ const h=camBox(k,tx,ty,tz,X,n,Z); if(h>=0&&h<d) d=h; } d=Math.max(0.35,d-(d<L?0.35:0)); if(d>best+0.6){ best=d; bx=tx+X*d; by=ty+n*d; bz=tz+Z*d; } if(best>=Math.min(L-0.05,w?2.8:3.6)) break; }
    if(best>=Math.min(L-0.05,2.4)) break; }
  dp.set(bx,by,bz); }
/* how far along the ray the wagon begins; -1: past it, or he stands in it */
function camBox(k,x,y,z,X,Y,Z){ const c=Math.cos(k.rot), s=Math.sin(k.rot), ox=x-k.x, oz=z-k.z, o=[(ox*c-oz*s)/WAGON_K,(ox*s+oz*c)/k.sz,y-k.base], d=[(X*c-Z*s)/WAGON_K,(X*s+Z*c)/k.sz,Y], H=(DECK+(k.type==='dome'?3.0:k.type==='house'?2.75:2.1))*WAGON_K, lo=[-1.72,-(k.h+0.3),0.2], hi=[1.72,k.h+0.3,H]; let a=0, b=1e9, inside=true;
  for(let i=0;i<3;i++){ if(o[i]<lo[i]||o[i]>hi[i]) inside=false; if(Math.abs(d[i])<1e-6){ if(o[i]<lo[i]||o[i]>hi[i]) return -1; continue; } let t0=(lo[i]-o[i])/d[i], t1=(hi[i]-o[i])/d[i]; if(t0>t1){ const q=t0; t0=t1; t1=q; } a=Math.max(a,t0); b=Math.min(b,t1); if(a>b) return -1; } return inside?-1:a; }
function updateCamera(real){
  if(G.state==='title'&&SHOT==='tour'){ const ks=Object.keys(SHOTS); const q=SHOTS[ks[Math.floor(G.clock/4)%ks.length]](); camera.position.set(q[0],q[1],q[2]); camLook.set(q[3],q[4],q[5]); camera.lookAt(camLook); return; }
  if(G.state==='title'&&SHOTS[SHOT]){ const q=SHOTS[SHOT](); camera.position.set(q[0],q[1],q[2]); camLook.set(q[3],q[4],q[5]); camera.lookAt(camLook); return; }
  if(G.state==='title'||G.state==='win'){
    const a=G.clock*0.04+0.6, c=G.state==='win'?new V(PCAMP.x,0,PCAMP.z+10):new V(CAMP.x,0,CAMP.z+4), rr=G.state==='win'?34:78;
    camera.position.set(c.x+Math.sin(a)*rr,c.y+(G.state==='win'?16:24),c.z+Math.cos(a)*rr); camLook.set(c.x,c.y+1.5,c.z); camera.lookAt(camLook); CAM.pos.copy(camera.position); CAM.look.copy(camLook); return;
  }
  // arrows turn the camera when the mouse is not captured
  if(G.state==='play'){ const kx=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0), ky=(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0); if(kx||ky) turnCam(kx*1.9*real,-ky*0.9*real); }
  // gentle recentre behind the horse when riding and the camera is left alone
  if(G.state==='play'&&P.mounted&&!G.talk&&performance.now()-CAM.lastInput>2500&&P.speed>4) { if(!P.archer) CAM.yaw=turnTo(CAM.yaw,P.heading,0.9*real); }
  let mode='follow';
  if(G.cine) mode='cine'; else if(G.talk&&(!G.talk.until||G.time<G.talk.until)) mode='talk'; else if(fpMode()) mode='fp'; else if(camEyes()) mode='eyes';
  { const nr=mode==='fp'||mode==='eyes'?0.05:mode==='cine'&&G.cine.near||0.3; if(camera.near!==nr){ camera.near=nr; camera.updateProjectionMatrix(); } }
  if(mode==='fp'){ if(G.state==='play'){ const ky=(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0); if(ky) CAM.fpPitch=clamp(CAM.fpPitch-ky*0.8*real,-0.35,0.75); }
    const eye=new V(P.pos.x,P.pos.y+(P.mounted?3.0:1.72),P.pos.z), fx=Math.sin(CAM.yaw)*Math.cos(CAM.fpPitch), fy=Math.sin(CAM.fpPitch), fz=Math.cos(CAM.yaw)*Math.cos(CAM.fpPitch);
    const k=CAM.mode!=='fp'?1-Math.exp(-8*real):1; CAM.mode='fp';
    CAM.pos.lerp(eye,k===1?1:k); CAM.look.copy(eye).add(new V(fx,fy,fz));
    camera.position.copy(CAM.pos); camera.lookAt(CAM.look); camLook.copy(CAM.look);
    const dk=P.drawing?clamp(P.drawT/drawFull(),0,1):0; const fov=55-22*dk; if(Math.abs(camera.fov-fov)>0.05){ camera.fov=lerp(camera.fov,fov,1-Math.exp(-10*real)); camera.updateProjectionMatrix(); }
    P.h.root.visible=false; VM.g.visible=true; updateViewModel(real,dk); return; }
  if(VM.g.visible){ VM.g.visible=false; P.h.root.visible=true; camera.fov=55; camera.updateProjectionMatrix(); }
  if(mode==='eyes'){ eyesCam(real); return; } if(CAM.eyes){ CAM.eyes=false; P.h.root.visible=true; }
  if(mode!==CAM.mode){ CAM.mode=mode; CAM.soft=1.4; }
  CAM.soft=Math.max(0,CAM.soft-real);
  const dp=new V(), dl=new V();
  if(mode==='cine'){ G.cine.t+=real; dp.copy(G.cine.pos); dl.copy(G.cine.look); }
  else if(mode==='talk'){
    const S=G.talk.e.pos, sc=(G.talk.e.h&&G.talk.e.h.root.scale.y)||1, ux0=S.x-P.pos.x, uz0=S.z-P.pos.z, ul=Math.hypot(ux0,uz0)||1, ux=ux0/ul, uz=uz0/ul;
    const cx=P.pos.x-ux*2.4-uz*1.7, cz=P.pos.z-uz*2.4+ux*1.7;
    dp.set(cx,Math.max(groundH(cx,cz)+(P.mounted?2.3:1.5),P.pos.y+(P.mounted?2.4:1.6)),cz);
    dl.set(S.x,S.y+(G.talk.e.kind==='prisoner'?1.1:1.75*sc),S.z); camInterior(dp);
  } else {
    const DC=FEAT.camDuel(), s=camScale(), pit=DC?DC.pitch(CAM.pitch):CAM.pitch, yw=CAM.yaw+(DC?DC.yawOff:0), dist=(P.mounted?12.5:8)*s*(1+P.speed/90)*(DC?DC.dm:CMV.d), cp=Math.cos(pit), sp=Math.sin(pit), fx=Math.sin(yw), fz=Math.cos(yw);
    const sd=DC?0:CMV.side*(P.mounted?1.5:1)*(CAM.lim||1), tx=P.pos.x-fz*sd, ty=P.pos.y+(P.mounted?2.6:1.6)+(DC?DC.tgtY:CMV.up), tz=P.pos.z+fx*sd;
    dp.set(tx-fx*dist*cp, ty+dist*sp, tz-fz*dist*cp);
    { let lim=1; const vx=dp.x-tx, vz=dp.z-tz, vy=dp.y-ty;
      for(const ob of obstacles){ if(ob.r<0.85||ob.kib) continue; const ox=ob.x-tx, oz=ob.z-tz; if(ox*ox+oz*oz<ob.r*ob.r) continue; if(Math.abs(ox)>dist+4||Math.abs(oz)>dist+4) continue;
        const L2=vx*vx+vz*vz||1, t=clamp((ox*vx+oz*vz)/L2,0,1); if(t<0.12) continue; const cx=vx*t-ox, cz=vz*t-oz; if(cx*cx+cz*cz<ob.r*ob.r&&ty+vy*t<groundH(ob.x,ob.z)+3.3) lim=Math.min(lim,Math.max(0.3,t-0.12)); }
      CAM.lim=lerp(CAM.lim||1,lim,lim<(CAM.lim||1)?0.35:0.06); dp.set(tx+vx*CAM.lim,ty+vy*CAM.lim,tz+vz*CAM.lim); }
    camInterior(dp); camWagons(dp,tx,ty,tz);
    const gmin=floorAt(dp.x,dp.z)+1.0; if(dp.y<gmin) dp.y=gmin;
    if(DC) dl.copy(DC.look); else dl.set(tx+fx*3, ty+0.4, tz+fz*3);
  }
  const k=!CAM.init?1:(CAM.soft>0?1-Math.exp(-3.2*real):1-Math.exp(-(mode==='follow'?CMV.lag:14)*real)); CAM.init=true;
  CAM.pos.lerp(dp,k); CAM.look.lerp(dl,k);
  camNear(); camera.position.copy(CAM.pos); camLook.copy(CAM.look); camera.lookAt(camLook); { const rr=FEAT.camRoll?FEAT.camRoll():0; if(rr) camera.rotateZ(rr); }
  if(G.shake>0.001){ const m=G.shake*0.5; camera.position.x+=rand(-m,m); camera.position.y+=rand(-m,m); G.shake*=Math.exp(-9*real); }
}

/* ================= HUD per frame ================= */
const goalInd=document.createElement('div'); goalInd.className='ind goal'; goalInd.hidden=true; fxLayer.appendChild(goalInd);
function edgePoint(s){ let vx=s.nx, vy=s.ny; if(s.z>1){vx=-vx;vy=-vy;} const m=Math.max(Math.abs(vx),Math.abs(vy))||1; vx/=m; vy/=m; return {x:(vx*0.5+0.5)*(W-60)+30,y:(-vy*0.5+0.5)*(H-60)+30,rot:Math.atan2(vx,vy)}; }
function setT(el,v){ v=String(v); if(el._t!==v){ el._t=v; el.textContent=v; } }
function setS(el,k,v){ if(el['_s'+k]!==v){ el['_s'+k]=v; el.style[k]=v; } }
function updateHUD(){
  ui.hp.style.transform='scaleX('+(P.hp/100)+')'; ui.st.style.transform='scaleX('+(P.stamina/100)+')'; ui.fr.style.transform='scaleX('+(P.fear/100)+')';
  ui.frBar.classList.toggle('hot',P.fear>70); ui.fearveil.style.opacity=P.fear>55?((P.fear-55)/45*0.9).toFixed(2):0;
  setT(ui.ammo,(P.arrowLvl===2?'II · ':'')+P.arrows+' / '+MAXA);
  ui.willArc.setAttribute('stroke-dashoffset',(119.4*(1-P.will/100)).toFixed(1)); setT(ui.willNum,Math.round(P.will)); setT(ui.willTier,willTier(P.will));
  ui.rFood.style.transform='scaleX('+R.food/100+')'; ui.rWater.style.transform='scaleX('+R.water/100+')'; ui.rHorses.style.transform='scaleX('+R.horses/100+')'; ui.rMorale.style.transform='scaleX('+R.morale/100+')';
  ui.tGallop.classList.toggle('on',gallopTouch&&!P.tired);
  for(const e of ents){
    if(!e.hostile||e.dead) continue;
    const s=toScreen(e.pos.x,e.pos.y+(e.kind==='rider'?3.4:2.7),e.pos.z);
    const on=s.z<1&&s.nx>-1&&s.nx<1&&s.ny>-1&&s.ny<1;
    e.bar.hidden=!(on&&e.hurtShown); if(!e.bar.hidden){ e.bar.style.left=s.x+'px'; e.bar.style.top=s.y+'px'; e.bar.firstChild.style.transform='scaleX('+Math.max(0,e.hp/e.maxHp)+')'; }
    const threat=(e.kind==='rider'&&(e.state==='chase'||e.state==='windup'||e.state==='pass'))||(e.kind==='archer'&&G.alarm&&dist2(e.pos,P.pos)<40);
    if(!on&&threat){ const q=edgePoint(s); e.ind.hidden=false; e.ind.style.left=q.x+'px'; e.ind.style.top=q.y+'px'; e.ind.style.transform='rotate('+q.rot+'rad)'; } else e.ind.hidden=true;
  }
  if(objTarget){
    const d=Math.hypot(objTarget.x-P.pos.x,objTarget.z-P.pos.z); setT(ui.objDist,Math.round(d)+' м');
    beam.visible=d>6; { const k=Math.max(1,d/60); beam.scale.set(k,1,k); } beam.position.set(objTarget.x,groundH(objTarget.x,objTarget.z)+30,objTarget.z);
    const s=toScreen(objTarget.x,groundH(objTarget.x,objTarget.z)+3,objTarget.z); const on=s.z<1&&s.nx>-1&&s.nx<1&&s.ny>-1&&s.ny<1;
    if(!on){ const q=edgePoint(s); goalInd.hidden=false; goalInd.style.left=q.x+'px'; goalInd.style.top=q.y+'px'; goalInd.style.transform='rotate('+q.rot+'rad)'; } else goalInd.hidden=true;
  } else { setT(ui.objDist,''); beam.visible=false; goalInd.hidden=true; }
  const showRet=(!isTouch||fpMode())&&G.state==='play'&&!G.talk&&!G.cine; ui.reticle.hidden=!showRet;
  if(showRet){ const k=P.drawing?clamp(P.drawT/drawFull(),0,1):0; const sz=36-20*k; ui.reticle.style.width=sz+'px'; ui.reticle.style.height=sz+'px'; ui.reticle.style.margin=(-sz/2)+'px 0 0 '+(-sz/2)+'px';
    ui.reticle.style.transform='translate('+(W/2)+'px,'+(fpMode()?H*0.5:H*0.42)+'px)'; ui.reticle.classList.toggle('draw',P.drawing); }
  updateQuestHUD();
}

/* ================= Flow ================= */
const screens={title:$('#title'),pause:$('#pause'),dead:$('#dead'),win:$('#win')};
const hud=$('#hud');
function showOnly(name){ for(const k in screens) screens[k].hidden=k!==name; }
function pause(){ G.state='paused'; unlockMouse(); showOnly('pause'); if(P.drawing){P.drawing=false;aimLine.visible=false;} }
function resume(){ G.state='play'; showOnly(null); canvas.focus(); lockMouse(); }
function showDead(){ if(NET.on) return; G.state='dead'; unlockMouse(); showOnly('dead'); }
function respawn(){
  P.dead=false; P.hp=100; P.fear=0; P.stamina=100; P.speed=0; P.rearT=0; P.boltT=0; P.fearCalm=3; P.iframes=2; P.H.rig.rotation.z=0; horseDie(P.H,false);
  P.pos.set(G.checkpoint.x,0,G.checkpoint.z); P.heading=Math.PI;
  for(const e of ents){ if(e.kind==='rider'&&!e.dead&&dist2(e.pos,P.pos)<35){ const a=rand(0,TAU); e.pos.x=P.pos.x+Math.sin(a)*40; e.pos.z=P.pos.z+Math.cos(a)*40; if(!G.pursuit) e.state='return'; } if(G.pursuit&&e.pursuer&&!e.dead&&e.state!=='flee') e.state='chase'; }
  for(let i=projectiles.length-1;i>=0;i--){ scene.remove(projectiles[i].g); projectiles.splice(i,1); }
  G.squad.forEach(e=>{ if(e.mode==='follow'){ e.pos.set(P.pos.x+rand(-6,6),0,P.pos.z+rand(4,9)); e.speed=0; } });
  G.state='play'; showOnly(null); canvas.focus(); lockMouse();
}
function showWin(){
  if(FEAT.beforeWin&&FEAT.beforeWin()) return;
  G.state='win'; unlockMouse(); showOnly('win'); hud.hidden=true; $('#touch').hidden=true; ui.prompt.hidden=true; ui.reticle.hidden=true; beam.visible=false;
  const w=Math.round(P.will);
  const q=w<40?'«Я вмію воювати. Чи вмію я ще жити?»':w<70?'«Ми не тікаємо від них. Ми ведемо їх туди, де їм немає життя.»':'«Ми воюємо, щоб наші діти орали цю землю. Коли перси підуть, я повернуся додому.»';
  $('#endQuote').textContent='Аргіс: '+q;
  const res=$('#endRes'); res.innerHTML='';
  [['Їжа','food'],['Вода','water'],['Коні','horses'],['Мораль','morale']].forEach(r=>{ const s=document.createElement('span'); s.textContent=r[0]; const b=document.createElement('div'); b.className='bar'; const i=document.createElement('i'); i.style.transform='scaleX('+R[r[1]]/100+')'; b.appendChild(i); const v=document.createElement('b'); v.textContent=Math.round(R[r[1]])+'%'; res.append(s,b,v); });
  $('#endWill').textContent='Воля: '+w+' · '+willTier(w);
  const L=[];
  L.push(G.herd==='saved'?'Пастухи вціліли, і стадо роду пережило похід.':G.herd==='lost'?'Стадо дісталося персам. Рід почне весну бідніше.':'Пастухи встигли відігнати стадо самі.');
  if(G.well) L.push('Криниця на старому шляху засипана. Перська колона йде без води.');
  L.push('Обоз Дарія згорів: армія лишилася без '+Math.round(100-R.food)+'% припасів.');
  L.push(G.hunters>=3?G.hunters+' мисливці пішли за Аргісом у засідку: йому довіряють.':G.hunters===2?'Лише двоє мисливців наважилися на засідку.':'У засідку пішов лише один мисливець.');
  L.push(G.choice===2?'Полонений відніс до Дарія послання степу.':G.choice===1?'Полонений повернувся живим. Можливо, колись він розповість своїм дітям про степ.':'Полонений не повернувся додому.');
  if(J.ref==='saved') L.push('Біженці дійшли до табору роду й розповіли, що Аргіс їх урятував.'); else if(J.ref==='lost') L.push('Біженців з дороги перси погнали в полон.');
  if(G.warned) L.push('Перський дозор доніс про загін, і табір зустрів Аргіса подвійною вартою.'); else if(J.dozorDone) L.push('Перський дозор не повернувся до своїх.');
  const side=[G.q.saiga==='done'&&'нагодував рід',G.q.kid==='done'&&'повернув матері сина',G.q.race==='done'&&'переміг у скачках',G.q.seer==='done'&&'вислухав віщунку',J.shrineDone&&'вшанував предків'].filter(Boolean);
  if(G.nightDone) L.push('Уночі Аргіс вивів із перського табору '+G.nightHorses+' коней'+(NIGHT.alarmed?', хоч і під свист стріл.':', і жоден вартовий не встиг крикнути.'));
  if(G.song) L.push('Сліпий співець склав пісню про Аргіса, сина степу.');
  if(side.length) L.push('Перед походом Аргіс '+side.join(', ')+'.');
  if(G.backShots) L.push('Скіфських пострілів назад на скаку: '+G.backShots+'.');
  FEAT.legacy(L);
  const ul=$('#endLegacy'); ul.innerHTML=''; L.forEach(t=>{ const li=document.createElement('li'); li.textContent=t; ul.appendChild(li); });
}
let started=false;
$('#startBtn').addEventListener('click',()=>{
  lockMouse(); ac(); if(AC&&AC.state==='suspended') AC.resume(); startWind(); musicInit();
  if(started){ return; } started=true;
  G.state='play'; showOnly(null); hud.hidden=false; $('#touch').hidden=!isTouch; $('#keyhint').hidden=isTouch;
  setObjective('Поговори з батьком, старійшиною Спаргапісом, у його кибитці',{x:elder.pos.x,z:elder.pos.z});
  lines([['Аргіс',LINE('camera-hud-flow.arhis.01'),4]]);
  canvas.focus();
});
function restartAll(){ unlockMouse(); try{ location.reload(); }catch(err){} setTimeout(()=>{ try{ location.href=location.href.split('#')[0]; }catch(err){} },600); }
$('#resumeBtn').addEventListener('click',resume);
$('#restartBtn').addEventListener('click',restartAll);
$('#restart2Btn').addEventListener('click',restartAll);
$('#retryBtn').addEventListener('click',respawn);
$('#againBtn').addEventListener('click',restartAll);
$('#pauseBtn').addEventListener('click',()=>{ if(G.state==='play') pause(); });
$('#muteBtn').addEventListener('click',e=>{ muted=!muted; if(master) master.gain.value=muted?0:0.7*SFXVOL; e.currentTarget.textContent=muted?'Звук: вимк.':'Звук: увімк.'; });
document.querySelectorAll('#choice button').forEach(b=>b.addEventListener('click',()=>choose(+b.dataset.c)));
if(isTouch){ $('#ctlDesk').hidden=true; $('#ctlTouch').hidden=false; }


