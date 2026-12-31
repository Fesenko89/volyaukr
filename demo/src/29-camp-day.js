// ---------- the clock: a full day and night in 20 minutes of play ----------
const DAY_LEN=20*60; G.dayT=0.14;
function dayPart(t){ t=((t%1)+1)%1; return t<0.06||t>=0.86?'night':t<0.13?'dawn':t<0.3?'morning':t<0.62?'day':'evening'; }
const DPNAME={night:'Ніч',dawn:'Світанок',morning:'Ранок',day:'День',evening:'Вечір'};
const clockEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;right:14px;top:12px;font:600 12px/1 system-ui,sans-serif;color:#f2e6cc;text-shadow:0 1px 3px #000;opacity:.8;pointer-events:none;z-index:6;letter-spacing:.06em'; document.body.appendChild(d); return d; })();
// ---------- hornless oxen (Herodotus IV.29; Hippocrates, Airs Waters Places 18), modelled here from simple shapes ----------
const OXEN=[], OXK=0.98;
const OXC=['#6b4e2a','#33281f','#7d6238','#8f7850'];   /* red-dun, almost black, dun, pale grey-dun */
/* a yoke for the necks of two beasts, which stand at their own place (0,0,0) between them and look along +z: a beam with two hollows carved for the
   withers, bows of bent ash round the necks, pins, and the ring of rawhide where the pole hangs */
const YK={y:1.45,z:0.86,gap:0.60};
function yokeKit(k){ const y=YK.y, z=YK.z, g=YK.gap, n=26, P=[]; for(let i=0;i<=n;i++){ const x=lerp(-1.02,1.02,i/n), d=Math.min(Math.abs(x-g),Math.abs(x+g)); P.push(new V(x,y+0.075*Math.exp(-d*d/0.028)+0.02*Math.cos(x*1.4),z)); } k.tube(P,0.058,OAK,10);
  for(const s of [-1,1]){ const B=[]; for(let i=0;i<=16;i++){ const a=Math.PI*(i/16); B.push(new V(s*g+0.245*Math.cos(a),y+0.10-0.66*Math.pow(Math.sin(a),0.55),z+0.03)); } B.unshift(new V(s*g+0.245,y+0.16,z+0.01)); B.push(new V(s*g-0.245,y+0.16,z+0.01)); k.tube(B,0.019,WOOD[0],7); for(const d of [-0.245,0.245]) k.rod(new V(s*g+d-0.05,y+0.115,z),new V(s*g+d+0.05,y+0.115,z),0.010,WOOD[2],5); k.rod(new V(s*0.95,y-0.09,z),new V(s*0.95,y+0.09,z),0.014,WOOD[2],5); }
  for(let i=0;i<4;i++) k.add(new T3.TorusGeometry(0.075,0.012,6,14).rotateY(XHP2),'#5a3c22',-0.045+i*0.03,y-0.035,z); }
const XHP2=Math.PI/2;
/* the yoke alone, or with a pole back to the point (py up, pz behind) */
function yokeMesh(py,pz){ const k=new Kit(); yokeKit(k); if(pz) k.rod(new V(0,YK.y-0.09,YK.z+0.16),new V(0,py,-pz),0.05,OAK,9); const m=new T3.Mesh(k.geo(),wagonMats().wood); m.castShadow=true; m.receiveShadow=true; scene.add(m); return m; }
function makeOx(col){ const g=new T3.Group(), c=new T3.Color(col);
  if(COW_SK&&T3.SkeletonUtils){ // the cattle model of the game, rebuilt as a draught ox: bigger and heavier, one dun or dark coat, a hump on the withers
    const model=T3.SkeletonUtils.clone(COW_SK.scene); model.scale.multiplyScalar(COW_SK.k*OXK); g.add(model); const mats=[];
    recolor(model,mats,{White:c,Black:c.clone().multiplyScalar(0.62),Pink:c.clone().multiplyScalar(0.45)});
    const mixer=new T3.AnimationMixer(model), play=makePlayer(mixer,COW_SK.clips); play('Idle',0); mixer.update(rand(0,2)); g.updateMatrixWorld(true);
    const hd=findBone(model,'Head'), hp=findBone(model,'Hips')||findBone(model,'root'), nb=findBone(model,'Neck');
    if(hd&&hp){ const a=new V(), b=new V(); hd.getWorldPosition(a); hp.getWorldPosition(b); model.rotation.y=-Math.atan2(a.x-b.x,a.z-b.z); g.updateMatrixWorld(true); }
    let neck=null; if(nb){ const Wi=new T3.Quaternion(); nb.getWorldQuaternion(Wi); neck={b:nb,Wi,WiInv:Wi.clone().invert(),q:new T3.Quaternion(),ang:0}; }
    const mkB=b=>{ if(!b) return null; const Wi=new T3.Quaternion(); b.getWorldQuaternion(Wi); return {b,Wi,WiInv:Wi.clone().invert(),q0:b.quaternion.clone()}; };
    const tail=[1,2,3,4].map(i=>mkB(findBone(model,'Tail'+i))).filter(Boolean), head=mkB(hd), body=mkB(findBone(model,'Body')||findBone(model,'Torso'));
    if(neck) neck.q0=nb.quaternion.clone(); const drv=tail.concat([head,body,neck]).filter(Boolean);
    return {g,mixer,play,neck,head,tail,body,drv,skel:true}; }
  // fallback without the model: a simple ox from shapes
  const m=new T3.MeshStandardMaterial({color:c,roughness:0.95,flatShading:true}); const body=new T3.Mesh(new T3.SphereGeometry(0.62,10,8),m); body.scale.set(1,1,2); body.position.y=1.3; g.add(body);
  return {g,legs:[],skel:false}; }
function addOx(x,z,face,col,o){ const X=makeOx(col); X.g.position.set(x,groundH(x,z),z); X.g.rotation.y=face; scene.add(X.g); const ox=Object.assign(X,{pos:new V(x,0,z),facing:face,home:{x,z},t:rand(0,5),phase:rand(0,6),graze:Math.random()<0.5,sp:0,tx:x,tz:z,r:6},o||{}); OXEN.push(ox); return ox; }
const _qx=new T3.Quaternion(), _ax=new V(1,0,0);
function oxTick(X,dt){ const p=X.pos, cd=Math.hypot(p.x-camera.position.x,p.z-camera.position.z); if(cd>110) return;
  if(!X.yoked){ X.t-=dt; if(X.t<=0){ X.t=rand(5,11); X.graze=Math.random()<0.6; X.tx=X.home.x+rand(-X.r,X.r); X.tz=X.home.z+rand(-X.r,X.r); }
    let fx=X.tx-p.x, fz=X.tz-p.z, l=Math.hypot(fx,fz), sp=0; const px=p.x-P.pos.x, pz=p.z-P.pos.z, pd=Math.hypot(px,pz); if(pd<4&&G.state==='play'){ fx=px; fz=pz; l=pd; sp=2.2; }
    else if(l>0.6&&!X.graze) sp=0.8; if(sp>0&&l>0.01){ p.x+=fx/l*sp*dt; p.z+=fz/l*sp*dt; X.facing=turnTo(X.facing,Math.atan2(fx,fz),1.5*dt); } X.sp=lerp(X.sp,sp,dt*3);
    // keep a body's width from the other beasts
    for(const o of OXEN){ if(o===X) continue; const dx=p.x-o.pos.x, dz=p.z-o.pos.z, d=Math.hypot(dx,dz); if(d<2.3&&d>1e-3){ const k=(2.3-d)*(o.yoked?1:0.5); p.x+=dx/d*k; p.z+=dz/d*k; } }
    for(const h of HERD.horses){ const dx=p.x-h.pos.x, dz=p.z-h.pos.z, d=Math.hypot(dx,dz); if(d<2.4&&d>1e-3){ const k=(2.4-d)*0.5; p.x+=dx/d*k; p.z+=dz/d*k; } } }
  if(X.skel){ const anim=X.sp>1.6?'Walk':X.sp>0.15||(X.life&&X.life.stamp>0)?'WalkSlow':'Idle'; X.play(anim); for(const B of X.drv) B.b.quaternion.copy(B.q0); X.mixer.update(dt*(anim==='Idle'?0.8:clamp(X.sp/0.8,0.6,1.6)));
    const graze=X.graze&&X.sp<0.2&&!X.yoked; if(X.neck){ X.neck.ang=lerp(X.neck.ang,graze?0.75:0,dt*1.5); if(X.neck.ang>0.01){ _qx.setFromAxisAngle(_ax,X.neck.ang); X.neck.q.copy(X.neck.WiInv).multiply(_qx).multiply(X.neck.Wi); X.neck.b.quaternion.multiply(X.neck.q); } } }
  if(X.skel) oxLife(X,dt);
  X.g.position.set(p.x,groundH(p.x,p.z),p.z); X.g.rotation.y=X.facing; }
// procedural life for the oxen, whose model has only walk and idle clips: the tail swishes at flies, the head tosses, turns to look,
// the jaw works the cud, and a yoked beast shifts its weight and stamps now and then
const _qd=new T3.Quaternion(), _qt=new T3.Quaternion(), _AY=new V(0,1,0), _AZ=new V(0,0,1);
function boneTurn(B,axis,ang){ if(!B||!ang) return; _qd.setFromAxisAngle(axis,ang); _qt.copy(B.WiInv).multiply(_qd).multiply(B.Wi); B.b.quaternion.multiply(_qt); }
function oxLife(X,dt){ const L=X.life||(X.life={sw:rand(0,6),swA:0.3,next:rand(1,5),toss:0,look:0,lookTo:0,chew:rand(0,6),stamp:0,lean:0,leanTo:0});
  L.next-=dt; if(L.next<=0){ L.next=rand(2,6); const r=Math.random(); if(r<0.3) L.toss=1; else if(r<0.65) L.lookTo=rand(-0.55,0.55); else if(r<0.85){ L.lookTo=0; L.stamp=1; } else L.leanTo=rand(-1,1); L.swA=rand(0.2,0.7); }
  L.sw+=dt*(2.2+L.swA*3); for(let i=0;i<X.tail.length;i++) boneTurn(X.tail[i],_AY,Math.sin(L.sw-i*0.7)*L.swA*(0.5+i*0.25));
  L.look=lerp(L.look,L.lookTo,dt*1.4); L.lean=lerp(L.lean,L.leanTo,dt*0.8);
  let toss=0; if(L.toss>0){ L.toss=Math.max(0,L.toss-dt*1.4); toss=Math.sin((1-L.toss)*Math.PI*3)*Math.sin(L.toss*Math.PI)*0.45; }
  const still=X.sp<0.2, chew=still&&!(X.graze&&!X.yoked)?Math.sin(G.clock*4.2+L.chew)*0.05:0;
  boneTurn(X.head,_AY,L.look*0.7+toss*0.6); boneTurn(X.head,_AZ,toss*0.5); boneTurn(X.head,_ax,chew);
  boneTurn(X.neck,_AY,L.look*0.4);
  boneTurn(X.body,_AZ,L.lean*0.035+Math.sin(G.clock*1.3+L.chew)*0.008);
  // a stamp: a short shuffle in place on the walk clip
  if(L.stamp>0) L.stamp-=dt*1.6; }
// a family's wagon yoked and ready to go, with its pair of oxen, inside the ring by the east side
{ const an=1.18, R=50, x=CAMP.x+Math.sin(an)*R, z=CAMP.z+Math.cos(an)*R, rot=an+Math.PI/2, L=5.0, WS=1.3, fx=Math.sin(rot), fz=Math.cos(rot), sx=Math.cos(rot), sz=-Math.sin(rot);
  wagonHomes([{a:an,L,six:false,ws:WS,x,z,rot,type:'dome',light:true,yoked:true}]);
  const fx0=x+fx*(L*WS/2+3.3), fz0=z+fz*(L*WS/2+3.3);
  for(const s of [-1,1]){ addOx(fx0+sx*s*YK.gap,fz0+sz*s*YK.gap,rot,OXC[s<0?0:1],{yoked:true}); }
  const Y=yokeMesh(1.0+groundH(x,z)-groundH(fx0,fz0),3.3); Y.position.set(fx0,groundH(fx0,fz0),fz0); Y.rotation.y=rot; }
// unyoked oxen resting inside the ring and grazing outside with the horses
for(const an of [2.9,5.15]){ const r=48.3, cx=CAMP.x+Math.sin(an)*r, cz=CAMP.z+Math.cos(an)*r; for(const sd of [-1,1]){ const o=addOx(cx+Math.cos(an)*sd*2.2,cz-Math.sin(an)*sd*2.2,an+Math.PI/2+rand(-0.3,0.3),OXC[(Math.random()*4)|0]); o.r=1.2; } }
// ---------- herds outside the ring: horses and oxen north-east of the north gate, the flock to the north-west ----------
const HERD={day:{x:CAMP.x+20,z:CAMP.z+96},eve:{x:CAMP.x+8,z:CAMP.z+79},horses:[],flockDay:{x:CAMP.x-30,z:CAMP.z+90},flockEve:{x:CAMP.x-12,z:CAMP.z+80}};
for(let i=0;i<8;i++){ const c=[['#7a4a28','#2a1a10'],['#3a2a20','#1a120c'],['#a8865a','#5a4030'],['#5a3a22','#e8dcc0'],['#c8b8a0','#8a7a6a'],['#6a3a1a','#2a1a10']][i%6]; const H=makeHorse(c[0],c[1],null);
  const x=HERD.day.x+rand(-9,9), z=HERD.day.z+rand(-7,7); H.root.position.set(x,groundH(x,z),z); H.root.rotation.y=rand(0,TAU); scene.add(H.root); HERD.horses.push({H,pos:new V(x,0,z),facing:H.root.rotation.y,off:{x:x-HERD.day.x,z:z-HERD.day.z},t:rand(0,6),tx:x,tz:z,graze:true,sp:0}); }
for(let i=0;i<3;i++){ const o=addOx(HERD.day.x-6+i*5,HERD.day.z+rand(-4,4),rand(0,TAU),OXC[i]); o.herd=true; o.r=7; }
const herdBoy=mkEnt('kid',HERD.day.x,HERD.day.z,0,{look:SCY[0],scale:0.62,job:'circle',center:{x:HERD.day.x,z:HERD.day.z},rad:11,spd:1.4,ang:0,who:'Табунник',line:LINE('camp.tabunnyk.01'),reply:LINE('camp.arhis.28')}); campNPC.push(herdBoy);
function herdTick(dt,eve){ const hx=lerp(HERD.day.x,HERD.eve.x,eve), hz=lerp(HERD.day.z,HERD.eve.z,eve); herdBoy.center.x=hx; herdBoy.center.z=hz; herdBoy.rad=lerp(11,8,eve);
  for(const o of OXEN) if(o.herd){ o.home.x=hx+((o._ox===undefined?(o._ox=o.home.x-HERD.day.x):o._ox))*0.8; o.home.z=hz+((o._oz===undefined?(o._oz=o.home.z-HERD.day.z):o._oz))*0.8; }
  const fx=lerp(HERD.flockDay.x,HERD.flockEve.x,eve), fz=lerp(HERD.flockDay.z,HERD.flockEve.z,eve); for(const sh of flock){ if(sh._fo===undefined){ if(Math.hypot(sh.home.x-HERD.flockDay.x,sh.home.z-HERD.flockDay.z)>14){ sh._fo=null; continue; } sh._fo={x:sh.home.x-HERD.flockDay.x,z:sh.home.z-HERD.flockDay.z}; } if(sh._fo){ sh.home.x=fx+sh._fo.x*lerp(1,0.6,eve); sh.home.z=fz+sh._fo.z*lerp(1,0.6,eve); } }
  const near=Math.hypot(hx-camera.position.x,hz-camera.position.z)<140;
  for(const h of HERD.horses){ const p=h.pos; h.t-=dt; if(h.t<=0){ h.t=rand(4,10); h.graze=Math.random()<0.65; h.tx=hx+h.off.x*lerp(1,0.6,eve)+rand(-2,2); h.tz=hz+h.off.z*lerp(1,0.6,eve)+rand(-2,2); }
    let fx2=h.tx-p.x, fz2=h.tz-p.z, l=Math.hypot(fx2,fz2), sp=0; const px=p.x-P.pos.x, pz=p.z-P.pos.z, pd=Math.hypot(px,pz); if(pd<6&&G.state==='play'&&!P.mounted){ fx2=px; fz2=pz; l=pd; sp=4.5; } else if(l>1&&(!h.graze||l>6)) sp=l>6?2.4:1.2;
    if(sp>0&&l>0.01){ p.x+=fx2/l*sp*dt; p.z+=fz2/l*sp*dt; h.facing=turnTo(h.facing,Math.atan2(fx2,fz2),2*dt); } h.sp=lerp(h.sp,sp,dt*3);
    h.H.root.position.set(p.x,groundH(p.x,p.z),p.z); h.H.root.rotation.y=h.facing; if(near) animHorse(h.H,dt,h.sp,h.graze&&h.sp<0.3); } }
// ---------- felt-making: wool laid on a reed mat, wetted, rolled up and rolled back and forth ----------
const FELTW=(function(){ const an=3.55, R=46, c={x:CAMP.x+Math.sin(an)*R,z:CAMP.z+Math.cos(an)*R}, ax=an+Math.PI/2, dx=Math.sin(ax), dz=Math.cos(ax), y=groundH(c.x,c.z);
  const matT=canvasTex(256,256,(x,w,h)=>{ x.fillStyle='#cdb27a'; x.fillRect(0,0,w,h); for(let i=0;i<w;i+=3){ x.fillStyle=Math.random()<0.5?'rgba(150,120,70,0.35)':'rgba(235,215,160,0.35)'; x.fillRect(i,0,2,h); } x.strokeStyle='rgba(110,85,45,0.55)'; x.lineWidth=1; for(const yy of [40,128,216]){ x.beginPath(); x.moveTo(0,yy); x.lineTo(w,yy+2); x.stroke(); } });
  const reed=new T3.Mesh(new T3.PlaneGeometry(2.4,5.2).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:'#b8b0a0',map:matT,roughness:1})); reed.position.set(c.x,y+0.03,c.z); reed.rotation.y=ax; reed.receiveShadow=true; scene.add(reed);
  const wool=new T3.Mesh(new T3.PlaneGeometry(2.1,3.0).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:'#b3a993',map:feltTex(),roughness:1})); wool.position.set(c.x-dx*0.9,y+0.06,c.z-dz*0.9); wool.rotation.y=ax; wool.receiveShadow=true; scene.add(wool);
  for(let i=0;i<9;i++){ const tuft=new T3.Mesh(new T3.SphereGeometry(rand(0.18,0.3),7,5),new T3.MeshStandardMaterial({color:'#b9b09c',roughness:1,flatShading:true})); tuft.scale.y=0.35; const u=rand(-1.3,1.3), v=rand(-0.9,0.9); tuft.position.set(c.x-dx*(0.9+u)+Math.cos(ax)*v,y+0.08,c.z-dz*(0.9+u)-Math.sin(ax)*v); scene.add(tuft); }
  const rollT=canvasTex(128,64,(x,w,h)=>{ x.fillStyle='#e8dcc4'; x.fillRect(0,0,w,h); x.strokeStyle='rgba(120,95,60,0.6)'; x.lineWidth=2; for(let i=0;i<w;i+=16){ x.beginPath(); x.moveTo(i,0); x.lineTo(i+8,h); x.stroke(); } x.fillStyle='#6a4a2a'; x.fillRect(18,0,5,h); x.fillRect(w-23,0,5,h); });
  const roll=new T3.Mesh(new T3.CylinderGeometry(0.26,0.26,2.1,14).rotateZ(Math.PI/2),new T3.MeshStandardMaterial({color:'#b8b0a0',map:rollT,roughness:1})); roll.castShadow=true; scene.add(roll);
  const pile=new T3.Mesh(new T3.SphereGeometry(0.45,8,6),new T3.MeshStandardMaterial({color:'#b5ab96',roughness:1,flatShading:true})); pile.scale.set(1.2,0.6,1); pile.position.set(c.x+Math.cos(ax)*2.0,y+0.25,c.z-Math.sin(ax)*2.0); scene.add(pile);
  const jug=new T3.Mesh(new T3.LatheGeometry([[0,0],[0.12,0.02],[0.18,0.18],[0.12,0.36],[0.07,0.42],[0.09,0.48],[0,0.48]].map(q=>new T3.Vector2(q[0],q[1])),10),mat('#9a5a34')); jug.position.set(c.x+Math.cos(ax)*1.6+dx*1.8,y,c.z-Math.sin(ax)*1.6+dz*1.8); scene.add(jug);
  obstacles.push({x:c.x,z:c.z,r:1.4,np:true});
  const F={c,ax,dx,dz,roll,u:0,workers:[]}; const W=[{tunic:'#8a4a5a',pants:'#6a4a3a',skin:'#e0ad86',hat:'wrap',hatC:'#b8443a',belt:'#e0b04a'},{tunic:'#a8743a',pants:'#5a4a3a',skin:'#e6b48e',hat:'wrap',hatC:'#e8dcc0',belt:'#8a3a2a'},{tunic:'#6a5a8a',pants:'#5a4a3a',skin:'#d9a27a',hat:'wrap',hatC:'#d8c7a3',belt:'#e0b04a'}];
  for(let i=0;i<3;i++){ const e=mkEnt('npc',c.x+rand(-1,1),c.z+rand(-1,1),ax,{look:W[i],job:i<2?'feltRoll':'feltWater',felt:F,side:i?1:-1,who:i===0?'Майстриня повсті':null,line:i===0?LINE('camp.maistrynia-povsti.01'):null,reply:i===0?LINE('camp.arhis.29'):null}); campNPC.push(e); F.workers.push(e); }
  return F; })();
FJOBS.feltRoll=(e,p,dt)=>{ const F=e.felt, rx=F.c.x-F.dx*0.12, rz=F.c.z-F.dz*0.12;   /* they kneel in one place and roll with their forearms, the whole back behind the push */
  e.pos.x=rx-F.dx*0.75+Math.cos(F.ax)*e.side*0.55; e.pos.z=rz-F.dz*0.75-Math.sin(F.ax)*e.side*0.55; e.facing=F.ax; kneelPose(p); const push=0.5+0.5*Math.sin(G.clock*1.7); p.ux=0.42+0.34*push; p.aLx=-1.35-0.2*push; p.aRx=-1.35-0.2*push; p.aLz=0.15; p.aRz=-0.15; return null; };
FJOBS.feltWater=(e,p,dt)=>{ const F=e.felt, t=G.clock*0.25, s=Math.sin(t); e.pos.x=F.c.x-F.dx*1.1+Math.cos(F.ax)*1.5; e.pos.z=F.c.z-F.dz*1.1-Math.sin(F.ax)*1.5; e.facing=F.ax-Math.PI/2; p.ux=0.35; p.uy=s*0.5; p.aLx=-1.0; const fl=Math.sin(G.clock*4);
  p.aRx=-0.9+fl*0.5; p.aRz=-0.3; if(fl>0.9&&Math.random()<0.5){ const hx=e.pos.x+Math.sin(e.facing)*0.7, hz=e.pos.z+Math.cos(e.facing)*0.7; for(let i=0;i<4;i++) embers.emit(hx,groundH(hx,hz)+1.0,hz,rand(-0.8,0.8),rand(0.2,1),rand(-0.8,0.8),rand(0.12,0.2),0.55,0.75,0.95,9); } return null; };
function feltTick(dt){ const F=FELTW; if(!F) return; const working=F.workers.some(w=>!w.asleep&&w.job==='feltRoll'); if(working) F.u=0.12+Math.sin(G.clock*1.7)*0.24; const y=groundH(F.c.x,F.c.z);
  F.roll.position.set(F.c.x+F.dx*F.u,y+0.3,F.c.z+F.dz*F.u); F.roll.rotation.set(0,F.ax,0); F.roll.rotateX(F.u/0.26); }
// ---------- the daily round: up at dawn, work by day, gathering at the fires in the evening, asleep in the wagons at night ----------
const WORK_JOBS=['chop','scrape','milk','hammer','spar','archery','stir','feltRoll','feltWater','sched','forge','bellows','weave','sew','spin','quern','groom'];
const keepAwake=e=>!!(e.quest||e.selo||e===G.cook||e===G.mother||e===G.seer||e===G.bard||e===elder||e===G.archer||(G.racers&&G.racers.includes(e))||e===G.storyteller||(VET.npc===e)||e.sentry||e.H||e.mode!==undefined||(G.squad&&G.squad.includes(e))||e===herdBoy||insideYurt(e.pos,e.pos.y+0.5));
const SENTRY=[]; for(const g of [[Math.PI,1],[0,1],[1.72,1]]){ for(const sd of [-1,1]){ const a=g[0]+sd*0.085, r=64, x=CAMP.x+Math.sin(a)*r, z=CAMP.z+Math.cos(a)*r;
  const e=mkEnt('npc',x,z,a,{look:SCY[(SENTRY.length)%4],job:'watch',watchPos:{x,z},watchFace:a,who:'Вартовий',line:sd<0?LINE('camp.vartovyi.01'):null,reply:sd<0?LINE('camp.arhis.30'):null}); e.sentry=true; e.h.handR.add(weaponSpear(2.4,'#b9bec2'));
  const tr=torch(); tr.position.set(0,-0.1,0.05); tr.rotation.x=-0.3; tr.visible=false; e.h.handL.add(tr); e.torch=tr; const L=mkPointLight(0xff9a4a,0,12,2); L.position.set(x,groundH(x,z)+2.4,z); scene.add(L); e.tLight=L; campNPC.push(e); SENTRY.push(e); } }
if(typeof LMGR!=='undefined'){ for(const e of SENTRY){ e.tLight.visible=false; LMGR.virt.push(e.tLight); } }
let roundT=0;
function dailyRound(dt){ roundT-=dt; if(roundT>0) return; roundT=1.0; const part=dayPart(G.dayT), night=part==='night', eve=part==='evening', inCamp=['camp','talk','mount','free'].includes(G.phase)||G.state!=='play';
  for(const e of campNPC){ if(!e||e.dead||!e.root) continue;
    const away=Math.hypot(e.pos.x-camera.position.x,e.pos.z-camera.position.z)>38;
    if(!keepAwake(e)&&!e.vil){ const want=night&&inCamp; if(want!==!!e.asleep&&away){ e.asleep=want; if(!want) e.root.visible=true; } }
    // in the evening the work stops: people sit down where they are, turned to the nearest fire
    if(!keepAwake(e)&&!e.vil&&e.job&&WORK_JOBS.includes(e.job)&&eve&&!e._dayJob&&away&&!insideYurt(e.pos,e.pos.y+0.5)&&e.job!=='feltRoll'&&e.job!=='feltWater'){ e._dayJob=e.job; e.job='sit'; e.baseFacing=Math.atan2(CAMP.x-e.pos.x,CAMP.z-e.pos.z); }
    else if(e._dayJob&&!eve&&away){ e.job=e._dayJob; e._dayJob=null; } }
  for(const e of SENTRY){ const lit=night||(part==='evening'&&G.dayT>0.76)||part==='dawn'; e.torch.visible=lit; setGlow(e.tLight,lit?1.6:0); } }
// ---------- sounds of the camp: all synthesised (oscillators, filtered noise, vowel formants), nothing recorded ----------
Object.assign(SND,{
  moo:(v,pn)=>{ formant(rand(82,98),'u',1.5,0.06*v,0,pn); formant(rand(78,90),'o',0.9,0.035*v,1.2,pn); },
  snort:(v,pn)=>{ noise(0.25,500,180,0.8,0.05*v); noise(0.18,900,300,0.8,0.035*v); },
  creak:(v,pn)=>{ for(let i=0;i<5;i++) pTone('sawtooth',rand(380,520),rand(300,420),0.09,0.012*v,i*0.11,pn); },
  crackle:(v,pn)=>{ for(let i=0;i<6;i++) noise(0.02,rand(2500,5000),1500,4,0.025*v*Math.random()); },
  thump:(v,pn)=>{ pTone('sine',90,55,0.18,0.06*v,0,pn); noise(0.08,400,180,1,0.02*v); },
  song:(v,pn)=>{ const base=rand(200,230), notes=[0,2,4,2,0,-1,0,4,5,4,2,0]; notes.forEach((n,i)=>formant(base*Math.pow(2,n/12),['a','o','e','a'][i%4],0.42,0.03*v,i*0.45,pn)); },
  bleat:(v,pn)=>{ formant(rand(380,460),'e',0.5,0.03*v,0,pn); formant(rand(360,420),'e',0.35,0.02*v,0.5,pn); }
});
const _snd22=FEAT.sound;
FEAT.sound=function(real){ if(!AC||muted||G.state!=='play') return; const part=dayPart(G.dayT), night=part==='night', cam=camera.position;
  const roll=(id,rate)=>{ AMB.next[id]=(AMB.next[id]||rand(0,3))-real; if(AMB.next[id]<=0){ AMB.next[id]=rate*rand(0.6,1.5); return true; } return false; };
  // the old camp sounds only by day and in the evening
  if(!night) _snd22(real); else { AMB.t+=real; const S=todSample(TOD.cur); if(roll('cricket',0.8)) ambient('cricket',cam.x+rand(-14,14),cam.z+rand(-14,14),28,1); if(roll('owl',25)) ambient('owl',cam.x+rand(-60,60),cam.z+rand(-60,60),110,1); if(roll('wolf',34)) ambient('wolf',cam.x+rand(-200,200),cam.z+rand(-200,200),320,1.6); }
  const dCamp=Math.hypot(cam.x-CAMP.x,cam.z-CAMP.z); if(dCamp>170) return;
  if(OXEN.length&&roll('moo',night?40:16)){ const o=OXEN[(Math.random()*OXEN.length)|0]; ambient('moo',o.pos.x,o.pos.z,110,1); }
  if(roll('snort',night?30:11)){ const h=Math.random()<0.5&&TETHER.length?TETHER[(Math.random()*TETHER.length)|0].H.root.position:HERD.horses.length?HERD.horses[(Math.random()*HERD.horses.length)|0].pos:null; if(h){ ambient('snort',h.x,h.z,60,1); if(Math.random()<0.25&&Math.hypot(h.x-cam.x,h.z-cam.z)<70) sfx.neigh(); } }
  if(roll('bleat',night?30:6)){ const c=HERD.flockDay; ambient('bleat',lerp(c.x,HERD.flockEve.x,0.5)+rand(-8,8),c.z+rand(-6,6),120,1); }
  if(!night&&roll('creak',14)){ const a=rand(0,TAU); ambient('creak',CAMP.x+Math.sin(a)*60,CAMP.z+Math.cos(a)*60,70,1); }
  if(roll('crackle',1.2)){ let best=null,bd=40; for(const f of fires){ const d=Math.hypot(f.x-cam.x,f.z-cam.z); if(d<bd){ bd=d; best=f; } } if(best) ambient('crackle',best.x,best.z,24,1); }
  if(!night&&FELTW&&FELTW.workers.some(w=>!w.asleep)&&roll('thump',2.4)) ambient('thump',FELTW.c.x,FELTW.c.z,40,1);
  if(part==='evening'&&roll('song',22)) ambient('song',CAMP.x+rand(-4,4),CAMP.z+rand(-4,4),90,1); };
// ---------- per frame ----------
const _post23=FEAT.post; FEAT.post=function(real){ _post23(real);
  if(G.state==='play') G.dayT=(G.dayT+real/DAY_LEN)%1;
  const part=dayPart(G.dayT), eve=part==='evening'?clamp((G.dayT-0.62)/0.12,0,1):part==='night'?1:part==='dawn'?1-(G.dayT-0.06)/0.07:0;
  setT(clockEl,G.state==='play'&&!hud.hidden?(G.night?'Ніч':DPNAME[part]):'');
  for(const X of OXEN) oxTick(X,real); herdTick(real,clamp(eve,0,1)); feltTick(real); dailyRound(real); };

/* ======================================================================
   23. MORE OF THE STEPPE'S LIFE: a funeral feast at a new kurgan, idle habits, people talking in groups,
   leaping onto the horse and sliding off, animals with habits, rain over the camp, the Chronicle
   ====================================================================== */
// ---------- the Chronicle: short historical notes that open as Argis sees things ----------
const CODEX=[
 {id:'wagon',t:'Кибитки',s:'Гіппократ, «Про повітря, води й місцевості», 18',x:'Скіфи не мали міст і жили у возах. Найменші вози мали чотири колеса, більші шість. Їх вкривали повстю й будували, як хатки, на дві або три кімнати, що не пропускали ні дощу, ні снігу, ні вітру. Тягли вози дві-три пари безрогих волів.'},
 {id:'ring',t:'Табір із возів',s:'Реконструкція за Геродотом (IV.46) і Гіппократом',x:'На довгій стоянці вози ставили колом і закидали проміжки хмизом і терном. Таке коло захищало худобу, жінок і дітей від нічного нападу й ворожої кінноти.'},
 {id:'oxen',t:'Безрогі воли',s:'Геродот, IV.28–29',x:'Геродот пише, що скіфська худоба безрога, і пояснює це холодом. Гіппократ теж згадує безрогих волів, що тягли вози-житла.'},
 {id:'felt',t:'Повсть',s:'Близька аналогія: Пазирикські кургани (Алтай, IV–III ст. до н. е.)',x:'Повсть валяли з овечої вовни: розкладали на циновці, поливали гарячою водою, скручували й довго качали. З неї робили покриття кибиток, килими, сідла, одяг і навіть ляльки. Візерунки звіриного стилю нашивали аплікацією.'},
 {id:'ares',t:'Святилище Ареса',s:'Геродот, IV.62',x:'Арес був єдиним богом, якому скіфи ставили святилища: величезні купи хмизу з пласким верхом, а на них старовинний залізний меч-акінак. Йому щороку приносили в жертву коней і худобу.'},
 {id:'hemp',t:'Конопляна парна',s:'Геродот, IV.73–75',x:'Скіфи ставили курінь із трьох жердин, вкривали його повстю й кидали насіння конопель на розпечене каміння. Від пари, пише Геродот, вони «вили від радості». Таке приладдя знайшли в Пазирикських курганах.'},
 {id:'stela',t:'Кам\'яні воїни',s:'Археологія, VII–IV ст. до н.е.',x:'На вершинах курганів скіфи ставили кам\'яні стели воїнів: з ритоном у руці, з акінаком і горитом на поясі, з гривнею на шиї. Їх знаходять по всьому Північному Причорномор\'ю.'},
 {id:'kurgan',t:'Кургани і тризна',s:'Геродот, IV.71–72',x:'Знатних скіфів ховали під високими курганами. З ними клали зброю, золото, посуд, коней. Над могилою справляли тризну: їли, пили, співали плачі. Через рік поминки повторювали.'},
 {id:'cauldron',t:'Бронзовий казан',s:'Геродот, IV.61',x:'Скіфи варили м\'ясо в бронзових казанах на високій конусній ніжці. Там, де не вистачало дерева, під казаном палили кістки жертовної тварини.'},
 {id:'kumis',t:'Кобиляче молоко',s:'Геродот, IV.2; дослідження зубного каменю з Більська й Мамай-Гори',x:'Скіфи пили кобиляче молоко і робили з нього кумис, збиваючи в дерев\'яних посудинах. Геродот описує, як для цього доїли кобил. Білки в зубному камені скіфів показують ширшу картину: найчастіше пили коров\'яче, овече й козяче молоко, а кобиляче знайшли лише в однієї людини.'},
 {id:'oath',t:'Клятва на крові',s:'Геродот, IV.70',x:'Укладаючи союз, скіфи наливали в чашу вино, змішане з кров\'ю обох, вмочали в неї стріли, сокиру, спис і акінак і пили разом із тими, хто був свідком.'},
 {id:'tabiti',t:'Табіті',s:'Геродот, IV.59, IV.67–68',x:'Найбільше скіфи шанували Табіті, богиню вогнища (IV.59). Найурочистішою була клятва вогнищем царя (IV.68), а віщуни ворожили на вербових прутах (IV.67).'},
 {id:'greek',t:'Торгівля з греками',s:'Геродот, IV.17–18; Ольвія',x:'Грецькі міста на узбережжі, як-от Ольвія, міняли зі скіфами вино, олію й розписний посуд на зерно, хутро, мед і рабів. Амфори часто знаходять у скіфських курганах.'},
 {id:'darius',t:'Похід Дарія',s:'Геродот, IV.87–142',x:'Близько 513 р. до н.е. перський цар Дарій переправився через Дунай. Геродот пише про 700 000 воїнів і 600 кораблів; історики вважають це перебільшенням, але військо було величезним. Скіфи не дали генеральної битви: відступали, засипали криниці, палили траву й нападали на фуражирів. Зрештою Дарій мусив повернутися.'},
 {id:'akinak',t:'Акінак',s:'Археологія',x:'Короткий залізний меч із метелико- чи серцеподібним перехрестям. Його носили на правому стегні в піхвах із золотими накладками. Акінак був і зброєю, і знаком гідності воїна.'}];
let CODEX_SEEN={}; try{ CODEX_SEEN=JSON.parse(localStorage.getItem('volya_codex')||'{}')||{}; }catch(err){}
function codexOpen(id){ if(CODEX_SEEN[id]) return; const e=CODEX.find(c=>c.id===id); if(!e) return; CODEX_SEEN[id]=1; try{ localStorage.setItem('volya_codex',JSON.stringify(CODEX_SEEN)); }catch(err){} toast('Літопис поповнено: '+e.t+' (L)'); }
FEAT.codex=codexOpen;
const codexEl=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;inset:0;z-index:20;display:none;align-items:center;justify-content:center;background:rgba(10,7,4,.72);font:500 14px/1.5 system-ui,sans-serif;color:#f2e6cc';
  d.innerHTML='<div style="width:min(760px,94vw);max-height:86vh;display:flex;gap:14px;background:rgba(30,22,14,.96);border:1px solid rgba(240,200,120,.4);border-radius:10px;padding:16px"><div data-l style="width:38%;overflow:auto;border-right:1px solid rgba(240,200,120,.2);padding-right:10px"></div><div style="flex:1;overflow:auto"><div data-t style="font:700 20px Georgia,serif;color:#f6d890"></div><div data-s style="font-size:12px;opacity:.65;margin:2px 0 10px"></div><div data-x></div><div style="margin-top:14px;font-size:12px;opacity:.6">L або Esc: закрити</div></div></div>';
  d.addEventListener('click',e=>{ const id=e.target&&e.target.dataset&&e.target.dataset.id; if(id) codexShow(id); else if(e.target===d) codexClose(); }); document.body.appendChild(d); return d; })();
function codexShow(id){ const e=CODEX.find(c=>c.id===id); if(!e||!CODEX_SEEN[id]) return; codexEl.querySelector('[data-t]').textContent=e.t; codexEl.querySelector('[data-s]').textContent=e.s; codexEl.querySelector('[data-x]').textContent=e.x; }
function codexRender(){ const L=codexEl.querySelector('[data-l]'); const open=CODEX.filter(c=>CODEX_SEEN[c.id]); L.innerHTML='<div style="font:700 15px Georgia,serif;color:#f6d890;margin-bottom:6px">Літопис · '+open.length+' / '+CODEX.length+'</div>'+CODEX.map(c=>CODEX_SEEN[c.id]?'<div data-id="'+c.id+'" style="cursor:pointer;padding:3px 0;color:#f2e6cc">'+c.t+'</div>':'<div style="padding:3px 0;opacity:.35">· · ·</div>').join('');
  if(open.length) codexShow(open[open.length-1].id); else { codexEl.querySelector('[data-t]').textContent='Поки порожньо'; codexEl.querySelector('[data-s]').textContent=''; codexEl.querySelector('[data-x]').textContent='Нотатки з\'являтимуться, коли Аргіс бачитиме щось важливе для історії скіфів.'; } }
function codexOpenUI(){ if(G.state==='play') pause(); codexRender(); codexEl.style.display='flex'; }
function codexClose(){ codexEl.style.display='none'; }
window.addEventListener('keydown',e=>{ if(e.code==='KeyL'){ if(codexEl.style.display==='flex') codexClose(); else if(G.state==='play'||G.state==='paused') codexOpenUI(); } else if(e.code==='Escape'&&codexEl.style.display==='flex'){ codexClose(); } });
(function codexButton(){ const box=document.querySelector('#pause .actions'); if(!box) return; const b=document.createElement('button'); b.className='btn ghost'; b.type='button'; b.textContent='Літопис'; b.addEventListener('click',codexOpenUI); box.insertBefore(b,box.children[1]||null); })();
let codexT=0;
function codexTick(dt){ codexT-=dt; if(codexT>0||G.state!=='play') return; codexT=0.8; const p=P.pos, near=(o,r)=>o&&Math.hypot(o.x-p.x,o.z-p.z)<r;
  const dc=Math.hypot(CAMP.x-p.x,CAMP.z-p.z); if(dc<90) codexOpen('wagon'); if(dc>58&&dc<80) codexOpen('ring');
  for(const o of OXEN) if(near(o.pos,9)){ codexOpen('oxen'); break; }
  if(FELTW&&near(FELTW.c,10)) codexOpen('felt'); if(near(G.ares,16)) codexOpen('ares'); if(near(G.hempHut,9)) codexOpen('hemp');
  for(const q of KURGANS) if(Math.hypot(q[0]-p.x,q[1]-p.z)<q[2]+6&&Math.hypot(q[0]-CAMP.x,q[1]-CAMP.z)<260){ codexOpen('stela'); break; }
  if(near(TRIZNA,22)) codexOpen('kurgan'); if(near({x:CAMP.x-7,z:CAMP.z+5},6)) codexOpen('cauldron'); if(TETHER.length&&near(TETHER[0].H.root.position,10)) codexOpen('kumis');
  if(G.oath) codexOpen('oath'); if(G.seer&&near(G.seer.pos,7)) codexOpen('tabiti'); if(near({x:CAMP.x+9,z:CAMP.z-40},8)) codexOpen('greek');
  if(['reveal','raid','retreat','ambush'].includes(G.phase)) codexOpen('darius'); if(G.champBlade||(D.on&&D.cfg&&D.cfg.key==='persian')) codexOpen('akinak'); }
// ---------- a funeral feast at a fresh kurgan north-west of the camp ----------
const TRIZNA=(function(){ const c={x:CAMP.x-85,z:CAMP.z+55}, y=groundH(c.x,c.z);
  /* a barrow raised a few days ago: cut sods heaped on the dead, a kerb of rough limestone round the foot, the turf stripped about it. On poles the hides and
     skulls of the horses that went with him (Herodotus IV.72) */
  const r=mulberry(72), gt=groundTex(), R=7.3, HM=2.75, prof=d=>HM*Math.pow(Math.max(0,1-d*d*0.985),0.85)*(1-0.10*d)+0.02, lump=(x,z)=>0.085*Math.sin(x*2.3+z*1.1)+0.06*Math.sin(z*3.4-x*1.7)+0.035*Math.sin(x*6.1+z*5.3), top=(x,z)=>{ const d=Math.min(1,Math.hypot(x,z)/R); return lerp(y,groundH(c.x+x,c.z+z),d*d)+prof(d)+lump(x,z)*(1-d*0.5)-0.10; };
  gt.repeat.set(1,1);
  { const NA=64, NR=22, P0=[], U0=[], C0=[], I0=[], c1=new T3.Color('#6a5640'), c2=new T3.Color('#857252'), c3=new T3.Color('#4a3b2c'), t=new T3.Color(); for(let q=0;q<=NR;q++) for(let k=0;k<=NA;k++){ const a=k/NA*TAU, d=q/NR*R, x=Math.sin(a)*d, z=Math.cos(a)*d, n=0.5+0.5*Math.sin(x*1.7+Math.cos(z*1.3)*2)*Math.cos(z*2.1-x*0.6); P0.push(c.x+x,top(x,z),c.z+z); U0.push(x*0.34,z*0.34); t.copy(c1).lerp(n>0.5?c2:c3,Math.abs(n-0.5)*0.9); C0.push(t.r,t.g,t.b); }
    for(let q=0;q<NR;q++) for(let k=0;k<NA;k++){ const a=q*(NA+1)+k, b=a+NA+1; I0.push(a,b,a+1,a+1,b,b+1); } const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(P0,3)); g.setAttribute('uv',new T3.Float32BufferAttribute(U0,2)); g.setAttribute('color',new T3.Float32BufferAttribute(C0,3)); g.setIndex(I0); g.computeVertexNormals();
    const m=new T3.Mesh(g,new T3.MeshStandardMaterial({map:gt,vertexColors:true,roughness:1})); m.receiveShadow=m.castShadow=true; scene.add(m); }
  /* the sods: flat blocks laid in rings, the grass still on some of them */
  { const n=620, im=new T3.InstancedMesh(ROCK_GEO||new T3.DodecahedronGeometry(1,0),new T3.MeshStandardMaterial({color:'#ffffff',roughness:1}),n), o=new T3.Object3D(), col=new T3.Color(); for(let i=0;i<n;i++){ const a=i*2.39996, d=R*0.97*Math.sqrt((i+4)/(n+4)), x=Math.sin(a)*d, z=Math.cos(a)*d, e=0.3; o.position.set(c.x+x,top(x,z)-0.035,c.z+z); const nx=top(x-e,z)-top(x+e,z), nz=top(x,z-e)-top(x,z+e); o.up.set(0,1,0); o.quaternion.setFromUnitVectors(new V(0,1,0),new V(nx,2*e,nz).normalize()); o.rotateY(r()*TAU); o.scale.set(0.15+0.13*r(),0.045+0.05*r(),0.12+0.10*r()); o.updateMatrix(); im.setMatrixAt(i,o.matrix); im.setColorAt(i,col.set(['#4f402f','#463829','#5a4a36','#4a4833','#4c3d2c','#554531'][(r()*6)|0]).multiplyScalar(0.8+0.25*r())); } im.receiveShadow=im.castShadow=true; scene.add(im); }
  { const n=74, im=new T3.InstancedMesh(ROCK_GEO||new T3.DodecahedronGeometry(1,0),new T3.MeshStandardMaterial({color:'#ffffff',roughness:0.95}),n), o=new T3.Object3D(), col=new T3.Color(); for(let i=0;i<n;i++){ const hi=i>=52, a=(hi?r():i/52)*TAU+r()*0.05, d=R+(hi?0.12:0.05)+(r()-0.5)*0.22, x=Math.sin(a)*d, z=Math.cos(a)*d; o.position.set(c.x+x,groundH(c.x+x,c.z+z)-0.08+(hi?0.26:0),c.z+z); o.rotation.set((r()-0.5)*0.4,a+(r()-0.5)*0.5,(r()-0.5)*0.4); o.scale.set(0.42+0.16*r(),0.22+0.12*r(),0.26+0.10*r()); o.updateMatrix(); im.setMatrixAt(i,o.matrix); im.setColorAt(i,col.set(['#7d7564','#6b6455','#8b8270','#5f594c'][(r()*4)|0])); } im.receiveShadow=im.castShadow=true; scene.add(im); }
  { const st=stela(); st.position.set(c.x,top(0,0)-0.12,c.z); st.rotation.y=Math.atan2(CAMP.x-c.x,CAMP.z-c.z); scene.add(st); }
  { const skull=new Kit(), B='#d9cfb6', D='#2b231b';   /* the skull of a horse, muzzle along +z */
    skull.skin((u,v)=>{ const a=u*TAU, z=-0.20+v*0.56, w=lerp(0.098,0.048,smooth(0.25,0.8,v))*(v<0.08?0.55+v*5.6:1)*(v>0.93?1-(v-0.93)*7:1), h=lerp(0.105,0.050,smooth(0.2,0.85,v))*(v<0.08?0.6+v*5:1)*(v>0.93?1-(v-0.93)*6:1); return [Math.sin(a)*w,Math.cos(a)*h*(Math.cos(a)<0?0.8:1)-v*0.05,z]; },16,14,1,1,B,(u,v)=>0.82+0.18*Math.cos(u*TAU)+0.08*Math.sin(v*37)*Math.sin(u*23));
    for(const q of [-1,1]){ skull.add(new T3.SphereGeometry(0.036,9,7),D,q*0.080,0.030,-0.055,0,0,0,0.5,0.85,1.05); skull.add(new T3.TorusGeometry(0.039,0.010,5,12),B,q*0.090,0.030,-0.055,0,Math.PI/2,0); skull.add(new T3.SphereGeometry(0.017,7,5),D,q*0.021,0.006,0.342,0,0,0,0.8,0.9,1.7); skull.rod(new V(q*0.070,-0.080,-0.16),new V(q*0.030,-0.105,0.30),0.014,B,6); skull.rod(new V(q*0.074,-0.075,-0.15),new V(q*0.080,0.0,-0.13),0.016,B,6); }
    for(let q=0;q<10;q++) for(const s of [-1,1]) skull.add(new T3.BoxGeometry(0.012,0.028,0.016),'#c8bb98',s*0.036,-0.085,0.06+q*0.018); const sg=skull.geo(), sm=wagonMats().felt, HM_=new T3.MeshStandardMaterial({map:hideTex(),roughness:1,side:T3.DoubleSide}), coats=['#c08a5c','#a5744c','#d8b083'];
    for(let i=0;i<6;i++){ const an=i/6*TAU+0.3, px=c.x+Math.sin(an)*8.9, pz=c.z+Math.cos(an)*8.9, gy=groundH(px,pz), lean=(r()-0.5)*0.10, H=2.7+0.35*r(), k=new Kit(); k.rod(new V(0,-0.3,0),new V(lean*0.5,H*0.55,0.03),0.052,'#a08362',7); k.rod(new V(lean*0.5,H*0.55,0.03),new V(lean,H,0.01),0.042,'#a88a68',7); if(i%2) k.rod(new V(lean-0.62,H-0.10,0.05),new V(lean+0.62,H-0.06,0.05),0.024,'#5a4230',6); k.add(new T3.TorusGeometry(0.05,0.014,5,10).rotateX(Math.PI/2),'#8a7450',lean,H-0.10,0.01);
      const po=new T3.Mesh(k.geo(),wagonMats().wood); po.position.set(px,gy,pz); po.rotation.y=an; po.castShadow=true; scene.add(po); const sk=new T3.Mesh(sg,sm); sk.position.set(px+Math.cos(an)*lean,gy+H+0.10,pz-Math.sin(an)*lean); sk.rotation.set(0.22,an,0,'YXZ'); sk.scale.setScalar(1.12); sk.castShadow=true; scene.add(sk);
      if(i%2){ const g=hideGeo().clone(), p=g.attributes.position; for(let v=0;v<p.count;v++) p.setZ(v,p.getZ(v)+0.06*Math.sin(p.getX(v)*5+i)+0.05*Math.sin(p.getY(v)*4)*p.getX(v)); g.computeVertexNormals(); const m=HM_.clone(); m.color.set(coats[(i>>1)%3]); const hd=new T3.Mesh(g,m); hd.scale.set(1.05,1.25,1); hd.position.set(px+Math.sin(an)*0.10+Math.cos(an)*lean,gy+H-0.92,pz+Math.cos(an)*0.10-Math.sin(an)*lean); hd.rotation.y=an; hd.castShadow=true; hd.userData.sway=i; scene.add(hd); } } }
  obstacles.push({x:c.x,z:c.z,r:7.2});
  const fx=c.x+10.5, fz=c.z-2; addFire(fx,fz,0.3,{pit:true}); prop.cauldron(fx+1.6,fz+0.8); obstacles.push({x:fx,z:fz,r:1.2});
  const looks=[{tunic:'#3a3430',pants:'#2a2420',skin:'#d9a27a',hat:'wrap',hatC:'#2a2420',belt:'#6a4426'},{tunic:'#4a3a30',pants:'#3a3028',skin:'#c99070',hat:'hood',hatC:'#3a2a20',belt:'#6a4426',beard:'#3a2a1a'},{tunic:'#5a4a40',pants:'#3a3028',skin:'#e0ad86',hat:'wrap',hatC:'#5a4a40',belt:'#c9a227'}];
  const M=[]; for(let i=0;i<5;i++){ const an=-0.9+i*0.45, r=3.0, px=fx+Math.sin(an+Math.PI*1.5)*r, pz=fz+Math.cos(an+Math.PI*1.5)*r;
    const e=mkEnt('npc',px,pz,Math.atan2(fx-px,fz-pz),{look:looks[i%3],job:'mourn',who:i===0?'Плакальниця':null,line:i===0?LINE('camp.plakalnytsia.01'):null,reply:i===0?LINE('camp.arhis.31'):null}); e.mi=i; e.baseFacing=e.facing; campNPC.push(e); M.push(e); }
  const pr=mkEnt('npc',fx+1.2,fz-1.6,0,{look:{tunic:'#e0d6c0',pants:'#7a6a5a',skin:'#cf9a76',hat:'hood',hatC:'#e8dcc0',belt:'#c9a227',beard:'#d8d2c4'},job:'libation',who:'Жрець',line:LINE('camp.zhrets.01'),reply:LINE('camp.arhis.32')}); pr.baseFacing=Math.atan2(c.x-pr.pos.x,c.z-pr.pos.z); campNPC.push(pr);
  return {x:c.x,z:c.z,fx,fz,mourners:M}; })();
FJOBS.mourn=(e,p,dt)=>{ sitPose(p); const t=G.clock*1.3+e.mi*0.8, wail=Math.sin(G.clock*0.35+e.mi)>0.7; e.facing=turnTo(e.facing,e.baseFacing,2*dt);
  p.ux=0.35+Math.sin(t)*0.18; p.uy=Math.sin(t*0.5)*0.12; if(wail){ p.aLx=-2.5; p.aRx=-2.5; p.aLz=0.4; p.aRz=-0.4; p.hx=-0.3; } else { p.aLx=-0.9; p.aRx=-0.9; p.aLz=-0.3; p.aRz=0.3; p.hx=0.35; } return null; };
FJOBS.libation=(e,p,dt)=>{ e.facing=turnTo(e.facing,e.baseFacing,2*dt); const c=(G.clock*0.25)%1; if(c<0.4){ p.aRx=-1.6; p.aRz=-0.3; p.ux=0.2; if(c>0.15&&Math.random()<0.4){ const hx=e.pos.x+Math.sin(e.facing)*0.6, hz=e.pos.z+Math.cos(e.facing)*0.6; sparks.emit(hx,groundH(hx,hz)+1.0,hz,0,-1,0,0.2,0.55,0.15,0.2,9); } } else if(c<0.7){ p.aLx=-2.7; p.aRx=-2.7; p.hx=-0.4; } else { p.ux=0.5; p.hx=0.5; } return null; };
// ---------- idle habits: people at rest do not stand like posts ----------
const IDLE_K=['scratch','stretch','shift','look','belt','arms','hips'];
FEAT.idlePose=function(h,p){ if(h.clip||h.riding||h.stance) return; const hero=h===P.h;
  if(hero){ if(D.on||P.lock||P.mounted||P.speed>0.1||P.block||P.strikeT>=0||P.drinkT>0){ h._idleA=null; P._still=G.clock; return; } if(G.clock-(P._still||0)<4) return; }
  else { const rp=h.root.position; if(Math.hypot(rp.x-camera.position.x,rp.z-camera.position.z)>40) return; }
  if((p.walk||0)>0.05||Math.abs(p.by)>0.06||Math.abs(p.aRx+0.35)>0.25||Math.abs(p.aLx)>0.25||Math.abs(p.ux)>0.2) { h._idleA=null; return; }
  if(SCN.on||G.talk){ h._idleA=null; h._idleN=G.clock+rand(3,9); return; } /* no one stretches or scratches himself while a scene is told */
  const now=G.clock; if(!h._idleA){ if(h._idleN===undefined) h._idleN=now+rand(1,8); if(now<h._idleN) return; h._idleA={k:IDLE_K[(Math.random()*IDLE_K.length)|0],t0:now,dur:rand(2.2,4.2)}; }
  const A=h._idleA, u=(now-A.t0)/A.dur; if(u>=1){ h._idleA=null; h._idleN=now+rand(5,14); return; } const k=Math.sin(Math.min(1,u*4)*Math.PI/2)*Math.sin(Math.min(1,(1-u)*4)*Math.PI/2), w=G.clock;
  const mix=(key,v)=>{ p[key]=lerp(p[key]||0,v,k); };
  if(A.k==='scratch'){ mix('aRx',-2.7); mix('aRz',-0.55+Math.sin(w*14)*0.08); mix('hx',0.2); }
  else if(A.k==='stretch'){ mix('aRx',-2.95); mix('aLx',-2.95); mix('aLz',0.35); mix('aRz',-0.35); mix('ux',-0.22); }
  else if(A.k==='shift'){ mix('lzL',0.14); mix('bz',0.05); mix('uy',0.12); mix('bry',0.15); }
  else if(A.k==='look'){ mix('hy',Math.sin(u*TAU)*0.9); }
  else if(A.k==='belt'){ mix('aLx',-0.55); mix('aRx',-0.55); mix('aLz',-0.35); mix('aRz',0.35); mix('ux',0.18); mix('hx',0.4); }
  else if(A.k==='arms'){ mix('aLx',-1.35); mix('aRx',-1.35); mix('aLz',-0.95); mix('aRz',0.95); }
  else { mix('aLz',0.95); mix('aRz',-0.95); mix('aLx',0.25); mix('aRx',0.25); } };
// ---------- people talking in little groups ----------
const CHATS=[];
function chatGroup(cx,cz,n,looks){ const G0={c:{x:cx,z:cz},m:[],seed:rand(0,10),laughT:0}; for(let i=0;i<n;i++){ const a=i/n*TAU+rand(-0.2,0.2), x=cx+Math.sin(a)*1.1, z=cz+Math.cos(a)*1.1;
    const e=mkEnt('npc',x,z,Math.atan2(cx-x,cz-z),{look:looks[i%looks.length],job:'chat',grp:G0,gi:i}); campNPC.push(e); G0.m.push(e); } CHATS.push(G0); return G0; }
/* who speaks now: one of those who are here; -1 when only one is left and there is nobody to speak to */
function chatSp(g){ let n=0; for(const e of g.m) if(e.job==='chat'&&!e.asleep) n++; if(n<2) return -1; let k=((G.clock/4.5+g.seed)|0)%n; for(const e of g.m) if(e.job==='chat'&&!e.asleep&&k--===0) return e.gi; return -1; }
FJOBS.chat=(e,p,dt)=>{ const g=e.grp, sp=chatSp(g), t=G.clock;
  e.facing=turnTo(e.facing,Math.atan2(g.c.x-e.pos.x,g.c.z-e.pos.z),2*dt);
  if(g.laughT>0){ p.ux=-0.12+Math.abs(Math.sin(t*9))*0.08; p.by=Math.abs(Math.sin(t*9))*0.03; p.aLx=-0.6; p.aRx=-0.6; return null; }
  if(e.gi===sp){ p.aRx=-1.0+Math.sin(t*2.7+e.gi)*0.45; p.aRz=-0.3+Math.sin(t*1.9)*0.2; p.aLx=-0.5+Math.max(0,Math.sin(t*1.3))*-0.6; p.uy=Math.sin(t*0.9)*0.15; p.hy=Math.sin(t*0.6)*0.4; }
  else { p.hx=Math.max(0,Math.sin(t*2.1+e.gi*1.7))*0.18; const o=g.m[sp]; if(o) p.hy=clamp(angDiff(e.facing,Math.atan2(o.pos.x-e.pos.x,o.pos.z-e.pos.z)),-0.9,0.9); if(e.gi%2) { p.aLx=-1.3; p.aRx=-1.3; p.aLz=-0.9; p.aRz=0.9; } }
  return null; };
chatGroup(CAMP.x+28,CAMP.z+1,3,[SCY[0],SCY[2],{tunic:'#7a5a3a',pants:'#3a3028',skin:'#d9a27a',hat:'hood',hatC:'#5a3a22',belt:'#c9a227',beard:'#3a2412'}]);
chatGroup(CAMP.x-2,CAMP.z-29,2,[{tunic:'#8a4a5a',pants:'#6a4a3a',skin:'#e0ad86',hat:'wrap',hatC:'#b8443a',belt:'#e0b04a'},{tunic:'#6a5a8a',pants:'#5a4a3a',skin:'#d9a27a',hat:'wrap',hatC:'#d8c7a3',belt:'#e0b04a'}]);
chatGroup(CAMP.x-24,CAMP.z+26,3,[SCY[1],SCY[3],{tunic:'#5a4a3a',pants:'#3a3028',skin:'#c99070',hat:'hood',hatC:'#5a4a3a',belt:'#2a1d14',beard:'#d8d2c4'}]);
SND.laugh=(v,pn)=>{ for(let i=0;i<4;i++) formant(rand(150,190)*(i%2?1.1:1),'a',0.12,0.035*v,i*0.16,pn); };
SND.lament=(v,pn)=>{ const base=rand(240,270), notes=[0,-2,-3,-5,-3,-7,-5,-8]; notes.forEach((n,i)=>formant(base*Math.pow(2,n/12),i%2?'o':'a',0.6,0.03*v,i*0.55,pn)); };
// ---------- leaping onto the horse, sliding off it ----------
FEAT.mountAnim=function(){ if(P.mounted||P.mA||P.dead) return; HS.speed=0; HS.called=false; P.mA={t:0,from:P.pos.clone(),side:Math.sign(angDiff(HS.heading,Math.atan2(P.pos.x-HS.pos.x,P.pos.z-HS.pos.z)))||1}; P.speed=0; };
FEAT.dismountAnim=function(){ P.dA={t:0}; P.pos.y+=1.35; P.jv=0.6; const sx=Math.cos(P.heading), sz=-Math.sin(P.heading); P.kb.x+=sx*1.2; P.kb.z+=sz*1.2; noise(0.15,300,700,1,0.06); };
const _fp23=FEAT.footPose;
FEAT.footPose=function(p,dt){ _fp23(p,dt);
  if(P.mA){ const A=P.mA; A.t+=dt; const T=0.62, u=Math.min(1,A.t/T); if(P.h.clip) clipOff(P.h);
    const side=A.side, hx=HS.pos.x+Math.cos(HS.heading)*0.95*side, hz=HS.pos.z-Math.sin(HS.heading)*0.95*side;
    P.heading=turnTo(P.heading,HS.heading,10*dt);
    if(u<0.35){ const k=u/0.35; P.pos.x=lerp(A.from.x,hx,k); P.pos.z=lerp(A.from.z,hz,k); p.aLx=-1.5; p.aRx=-1.5; p.ux=0.3; p.by=-0.12*k; p.lL=-0.3*k; p.lR=-0.3*k; }
    else { if(!A.jumped){ A.jumped=true; P.jv=5.2; noise(0.12,400,900,1,0.06); } const k=(u-0.35)/0.65; P.pos.x=lerp(hx,HS.pos.x,k); P.pos.z=lerp(hz,HS.pos.z,k); p.aLx=-1.2; p.aRx=-1.2; p.ux=0.45; p.lL=-1.4*Math.sin(k*Math.PI); p.lR=-0.2; p.lzL=side*0.6*k; }
    if(A.t>=T){ P.mA=null; P.jv=0; P.mountPending=true; } }
  if(P.dA){ const A=P.dA; A.t+=dt; const k=Math.min(1,A.t/0.5); if(P.h.clip) clipOff(P.h); p.lL=-1.3*(1-k); p.lzL=0.6*(1-k); p.aLx=-1.1; p.aRx=-1.1; p.ux=0.2; if(A.t>=0.5||!P.air&&A.t>0.15){ P.dA=null; p.by-=0.12; } } };
{ const _pm=FEAT.post; FEAT.post=function(real){ _pm(real); if(P.mountPending){ P.mountPending=false; mountHorse(); } }; } // seat the rider after the foot update, which would otherwise overwrite the seat with the world position
const _fm23=FEAT.footMove; FEAT.footMove=function(target,dt,run){ const t=_fm23(target,dt,run); return P.mA?0:t; };
// ---------- animals with habits ----------
let animalT=0;
function animalHabits(dt){ animalT-=dt; if(animalT>0) return; animalT=0.5;
  for(const d of dogs){ if(!d.skel) continue; d._it=(d._it||rand(2,6))-0.5; if(d._it<=0){ d._it=rand(4,10); d.idleAnim=['Idle','Idle_2','Eating','Idle','Idle_2_HeadLow'][(Math.random()*5)|0]; }
    // a mounted Argis riding past fast draws the camp dogs after him, barking
    if(P.mounted&&P.speed>9&&!d.follow&&Math.hypot(d.pos.x-P.pos.x,d.pos.z-P.pos.z)<14&&!(d.chase>0)&&Math.random()<0.4){ d.chase=rand(3,5); ambient('dog',d.pos.x,d.pos.z,60,1.2); }
    if(!P.mounted&&!d.follow&&!(d.chase>0)&&G.state==='play'&&Math.hypot(d.pos.x-P.pos.x,d.pos.z-P.pos.z)<4&&Math.random()<0.06){ d.barkT=0.6; ambient('dog',d.pos.x,d.pos.z,40,1); } }
  // horses in the herd: now and then two of them squabble, a foal skips after its mother
  const H=HERD.horses; if(H.length>1&&Math.random()<0.08){ const a=H[(Math.random()*H.length)|0]; let b=null,bd=6; for(const h of H){ if(h===a) continue; const d=Math.hypot(h.pos.x-a.pos.x,h.pos.z-a.pos.z); if(d<bd){ bd=d; b=h; } } if(b){ a.H.actT=1.1; a.H.actAnim=Math.random()<0.5?'Attack_Kick':'Attack_Headbutt'; const ang=Math.atan2(b.pos.x-a.pos.x,b.pos.z-a.pos.z); b.tx=b.pos.x+Math.sin(ang)*9; b.tz=b.pos.z+Math.cos(ang)*9; b.t=5; b.graze=false; if(Math.random()<0.5&&Math.hypot(a.pos.x-camera.position.x,a.pos.z-camera.position.z)<60) sfx.neigh(); } }
  for(const h of H.concat(TETHER)){ h._ia=(h._ia||rand(3,8))-0.5; if(h._ia<=0){ h._ia=rand(5,12); h.H.idleAnim=['Idle','Idle_2','Idle_Headlow'][(Math.random()*3)|0]; } }
  // sheep follow the bellwether
  const fl=flock.filter(s=>s._fo); if(fl.length>2){ const lead=fl[0]; for(let i=1;i<fl.length;i++){ const s=fl[i]; if(Math.hypot(s.pos.x-P.pos.x,s.pos.z-P.pos.z)<5) continue; s.t=Math.max(s.t,1); s.tx=lead.pos.x+s._fo.x*0.55; s.tz=lead.pos.z+s._fo.z*0.55; } } }
// foals: two little horses that stay near a mare and break into short gallops
for(let i=0;i<2;i++){ const m=HERD.horses[i*3]; if(!m) break; const Hf=makeHorse(['#8a5a32','#c8b8a0'][i],'#3a2a1a',null); Hf.root.scale.multiplyScalar(0.62); const x=m.pos.x+2, z=m.pos.z+1; Hf.root.position.set(x,groundH(x,z),z); scene.add(Hf.root);
  HERD.horses.push({H:Hf,pos:new V(x,0,z),facing:0,off:{x:0,z:0},t:0,tx:x,tz:z,graze:false,sp:0,foal:true,mare:m}); }
const _herd23=herdTick;
herdTick=function(dt,eve){ for(const h of HERD.horses){ if(h.foal){ const m=h.mare; h._burst=(h._burst||0)-dt; if(h._burst<=-rand(6,12)) h._burst=rand(1.2,2); const bx=h._burst>0?Math.sin(G.clock*2+1)*6:2.2, bz=h._burst>0?Math.cos(G.clock*2)*6:1.2; h.tx=m.pos.x+bx; h.tz=m.pos.z+bz; h.t=9; h.graze=false; h.off.x=h.tx-HERD.day.x; h.off.z=h.tz-HERD.day.z; } }
  _herd23(dt,eve); };
// ---------- rain over the camp now and then: people take shelter, the fires hiss, puddles stand after ----------
const RAIN={next:rand(300,600),t:0,dur:0,wet:0};
const _sw23=stormWanted;
stormWanted=function(real){ const base=_sw23(real); if(base>0) return base; if(G.night||G.state!=='play') return 0;
  RAIN.next-=real; if(RAIN.next<=0&&RAIN.t<=0){ RAIN.t=RAIN.dur=rand(70,120); RAIN.next=rand(480,900); } if(RAIN.t>0){ RAIN.t-=real; const k=Math.min(1,(RAIN.dur-RAIN.t)/15,RAIN.t/15); return 0.62*k; } return 0; };
FEAT.raining=()=>WX.storm>0.35;
// ---------- per frame ----------
const _post24=FEAT.post; FEAT.post=function(real){ _post24(real);
  codexTick(real); animalHabits(real);
  for(const g of CHATS){ g.laughT=Math.max(0,g.laughT-real); if(Math.random()<real*0.05&&g.laughT<=0&&g.m.every(e=>!e.asleep)&&g.m.filter(e=>e.job==="chat").length>1){ g.laughT=1.4; ambient('laugh',g.c.x,g.c.z,45,1); } }
  if(G.state==='play'){ if(TRIZNA&&Math.hypot(TRIZNA.x-camera.position.x,TRIZNA.z-camera.position.z)<70&&dayPart(G.dayT)!=='night'){ AMB.next.lament=(AMB.next.lament||4)-real; if(AMB.next.lament<=0){ AMB.next.lament=rand(14,22); ambient('lament',TRIZNA.fx,TRIZNA.fz,70,1.2); } } }
  // wet ground and steam over the fires in the rain
  const s=WX.storm; RAIN.wet=clamp(RAIN.wet+(s>0.3?real/25:-real/140),0,1);   // the ground shader reads it, 61-water-fire.js
};
// people take shelter from the rain the same way they go to sleep: out of sight, back into the wagons
const _round23=dailyRound;
dailyRound=function(dt){ const raining=WX.storm>0.35; if(!raining){ _round23(dt); return; } roundT-=dt; if(roundT>0) return; roundT=1.0;
  const inCamp=['camp','talk','mount','free'].includes(G.phase);
  for(const e of campNPC){ if(!e||e.dead||!e.root||e.vil||keepAwake(e)) continue; const away=Math.hypot(e.pos.x-camera.position.x,e.pos.z-camera.position.z)>38; if(away&&inCamp&&!e.asleep) e.asleep=true; } };
FEAT.RAIN=RAIN; FEAT.HS=HS;

/* ======================================================================
   24. ARENA PROPS ARE SOLID: fences, posts, braziers, bales, benches and racks block the way
   ====================================================================== */
function arenaSolid(c){ if(!c||!c.arena||c._solid) return; c._solid=true; const A=c.arena;
  for(const o of obstacles){ if(o.np&&Math.hypot(o.x-A.x,o.z-A.z)<A.R+7) o.np=false; }
  // the wattle fence of the camp rings: a row of colliders along each segment
  if(c.key!=='persian'&&c.key!=='amazon'&&c.key!=='fist'){ const segs=6, R=A.R+4.4; for(let i=0;i<segs;i++){ const a0=i/segs*TAU+0.2, a1=a0+TAU/segs*0.62, n=Math.ceil(R*(a1-a0)/0.85); for(let k=0;k<=n;k++){ const a=lerp(a0,a1,k/n); obstacles.push({x:A.x+Math.sin(a)*R,z:A.z+Math.cos(a)*R,r:0.42}); } } }
  // the entrance posts and the bench by the camp rings
  const src=c.key==='persian'?PCAMP:CAMP, ea=Math.atan2(src.x-A.x,src.z-A.z);
  for(const sd of [-1,1]){ const a=ea+sd*0.16; obstacles.push({x:A.x+Math.sin(a)*(A.R+1.2),z:A.z+Math.cos(a)*(A.R+1.2),r:0.25}); }
  if(!['persian','amazon','veteran'].includes(c.key)){ const ba=ea-0.9, bx=A.x+Math.sin(ba)*(A.R+3.2), bz=A.z+Math.cos(ba)*(A.R+3.2), tx=Math.cos(ba), tz=-Math.sin(ba); obstacles.push({x:bx+tx*0.6,z:bz+tz*0.6,r:0.45},{x:bx-tx*0.6,z:bz-tz*0.6,r:0.45}); } }
for(const k in DUELS) if(DUELS[k].ring) arenaSolid(DUELS[k]);
{ const _ba24=buildArena; buildArena=function(c){ const g=_ba24(c); try{ arenaSolid(c); }catch(err){} return g; }; }
// ribbons on the archery range flutter in the wind
{ const _p25=FEAT.post; FEAT.post=function(real){ _p25(real); if(RIBBONS.length&&G.rangeLine&&Math.hypot(G.rangeLine.x-camera.position.x,G.rangeLine.z-camera.position.z)<90) for(let i=0;i<RIBBONS.length;i++){ const r=RIBBONS[i]; r.rotation.y=Math.sin(G.clock*3+i)*0.6+0.4; r.rotation.z=Math.sin(G.clock*4.3+i*1.7)*0.15; } }; }

/* ======================================================================
   25. ARENAS WITH A FACE: their own dressing, a worked sand floor, torches for the evening
   ====================================================================== */
const ARENA_TORCHES=[], ARENA_RIBBONS=[], ARENA_INCENSE=[];
function sandTex(base,dark){ const t=canvasTex(512,512,(x,w,h)=>{ const c=w/2; x.fillStyle=base; x.fillRect(0,0,w,h);
    for(let i=0;i<4000;i++){ const v=Math.random(); x.fillStyle=v<0.5?'rgba(90,70,40,0.12)':'rgba(255,240,200,0.12)'; x.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,1+Math.random()*3); }
    // the trodden middle and the darker ring where the fighters circle
    let g=x.createRadialGradient(c,c,0,c,c,c); g.addColorStop(0,'rgba(80,60,35,0.18)'); g.addColorStop(0.45,'rgba(80,60,35,0.10)'); g.addColorStop(0.62,'rgba(70,52,30,0.26)'); g.addColorStop(0.8,'rgba(80,60,35,0.06)'); g.addColorStop(1,'rgba(80,60,35,0)'); x.fillStyle=g; x.fillRect(0,0,w,h);
    // foot and hoof marks
    x.strokeStyle=dark; x.lineWidth=3; for(let i=0;i<70;i++){ const a=Math.random()*TAU, r=Math.random()*c*0.85, px=c+Math.cos(a)*r, py=c+Math.sin(a)*r, ro=Math.random()*TAU; x.save(); x.translate(px,py); x.rotate(ro); if(i%4===0){ x.beginPath(); x.arc(0,0,6,0.3,Math.PI*2-0.3); x.stroke(); } else { x.fillStyle=dark; x.beginPath(); x.ellipse(0,0,3,7,0,0,TAU); x.fill(); } x.restore(); }
    // scattered straw
    x.strokeStyle='rgba(230,200,110,0.75)'; x.lineWidth=1.5; for(let i=0;i<160;i++){ const px=Math.random()*w, py=Math.random()*h, a=Math.random()*TAU, L=6+Math.random()*12; x.beginPath(); x.moveTo(px,py); x.lineTo(px+Math.cos(a)*L,py+Math.sin(a)*L); x.stroke(); } }); return t; }
function fadeTex(col){ return canvasTex(256,8,(x,w,h)=>{ const g=x.createLinearGradient(0,0,w,0); g.addColorStop(0,col); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(0,0,w,h); }); }
function arenaDress(c){ if(!c||!c.arena||c._dress) return; const g=c.ring; if(!g) return; c._dress=true; const A=c.arena, y0=groundH(A.x,A.z), k=c.key;
  const at=(a,r)=>({x:A.x+Math.sin(a)*r,z:A.z+Math.cos(a)*r}), src=k==='persian'?PCAMP:CAMP, ea=Math.atan2(src.x-A.x,src.z-A.z);
  const put=(o,x,z,dy,ry)=>{ o.position.set(x,groundH(x,z)+(dy||0),z); if(ry!=null) o.rotation.y=ry; o.traverse(m=>{ if(m.isMesh) m.castShadow=true; }); g.add(o); return o; };
  // ---- the floor: worked sand with a soft edge into the grass ----
  const base=k==='fist'?'#a88a5a':k==='persian'?'#c2a476':k==='amazon'?'#b4986a':'#b89a68';
  const st=sandTex(base,k==='persian'?'rgba(90,70,45,0.45)':'rgba(80,60,38,0.45)');
  const floor=new T3.Mesh(new T3.CircleGeometry(A.R+0.35,48).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({map:st,roughness:1,polygonOffset:true,polygonOffsetFactor:-1})); floor.position.set(A.x,y0+0.075,A.z); floor.receiveShadow=true; floor.renderOrder=-4; g.add(floor);
  const ft=fadeTex(base); const fade=new T3.Mesh(new T3.RingGeometry(A.R+0.3,A.R+2.6,48,1),new T3.MeshStandardMaterial({map:ft,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-1}));
  { const uv=fade.geometry.attributes.uv, pos=fade.geometry.attributes.position; for(let i=0;i<uv.count;i++){ const r=Math.hypot(pos.getX(i),pos.getY(i)); uv.setXY(i,(r-(A.R+0.3))/2.3,0.5); } uv.needsUpdate=true; }
  fade.rotation.x=-Math.PI/2; fade.position.set(A.x,y0+0.07,A.z); fade.renderOrder=-4; fade.receiveShadow=true; g.add(fade);
  // ---- torches round the ring, lit from the evening on ----
  const nT=k==='fist'?6:8; for(let i=0;i<nT;i++){ const a=(i+0.5)/nT*TAU, p=at(a,A.R+1.0); const tg=new T3.Group(); const pole=new T3.Mesh(new T3.CylinderGeometry(0.05,0.07,2.2,5),mat('#3a2a1a')); pole.position.y=1.1; tg.add(pole);
    const head=new T3.Mesh(new T3.CylinderGeometry(0.11,0.07,0.28,7),new T3.MeshStandardMaterial({color:'#5a3a1a',emissive:new T3.Color('#ff6a18'),emissiveIntensity:0})); head.position.y=2.32; tg.add(head);
    const fl=new T3.Sprite(new T3.SpriteMaterial({map:glowMat.map,color:0xffb060,blending:T3.AdditiveBlending,transparent:true,depthWrite:false,opacity:0})); fl.scale.set(0.9,1.3,1); fl.position.y=2.65; tg.add(fl);
    put(tg,p.x,p.z,0); obstacles.push({x:p.x,z:p.z,r:0.2}); ARENA_TORCHES.push({c,head,fl,ph:rand(0,6),x:p.x,z:p.z,y:groundH(p.x,p.z)+2.6}); }
  { const L=mkPointLight(0xffa050,0,A.R*2.6,1.8); L.position.set(A.x,y0+4,A.z); scene.add(L); c.eveLight=L; if(typeof LMGR!=='undefined'){ L.visible=false; LMGR.virt.push(L); } }
  if(k==='persian'){
    // the commander's pavilion: striped cloth on poles under a four-sided roof
    const sT=canvasTex(128,64,(x,w,h)=>{ const cols=['#e8dcc0','#8a1e22','#e8dcc0','#2a3f8a']; for(let i=0;i<16;i++){ x.fillStyle=cols[i%4]; x.fillRect(i*8,0,8,h); } x.fillStyle='#c9a227'; x.fillRect(0,h-8,w,6); });
    sT.wrapS=T3.RepeatWrapping; sT.repeat.set(3,1); const cm=new T3.MeshStandardMaterial({map:sT,roughness:0.9,side:T3.DoubleSide});
    const tp=at(ea+Math.PI,A.R+8.5), tent=new T3.Group(); const walls=new T3.Mesh(new T3.BoxGeometry(5,2.4,3.8),[cm,cm,mat('#8a1e22'),mat('#8a1e22'),cm,cm]); walls.position.y=1.2; walls.scale.z=1; tent.add(walls);
    const roof=new T3.Mesh(new T3.ConeGeometry(3.7,1.8,4).rotateY(Math.PI/4),new T3.MeshStandardMaterial({color:'#8a1e22',roughness:0.9,flatShading:true})); roof.scale.set(1,1,0.78); roof.position.y=3.3; tent.add(roof);
    const fin=new T3.Mesh(new T3.SphereGeometry(0.2,8,6),new T3.MeshStandardMaterial({color:'#e0b04a',metalness:0.8,roughness:0.3})); fin.position.y=4.3; tent.add(fin);
    const door=new T3.Mesh(new T3.PlaneGeometry(1.6,2.0),new T3.MeshStandardMaterial({color:'#1a1410'})); door.position.set(0,1.0,1.91); tent.add(door);
    for(const sx of [-2.6,2.6]) for(const sz of [-2.0,2.0]){ const po=new T3.Mesh(new T3.CylinderGeometry(0.06,0.06,2.7,6),new T3.MeshStandardMaterial({color:'#c9a227',metalness:0.6,roughness:0.4})); po.position.set(sx,1.35,sz); tent.add(po); }
    put(tent,tp.x,tp.z,0,ea); obstacles.push({x:tp.x,z:tp.z,r:3.0});
    // a row of the Immortals' wicker shields on spears
    const wT=canvasTex(64,64,(x,w,h)=>{ x.fillStyle='#b08a50'; x.fillRect(0,0,w,h); x.strokeStyle='#7a5a30'; x.lineWidth=2; for(let i=0;i<w;i+=4){ x.beginPath(); x.moveTo(i,0); x.lineTo(i,h); x.stroke(); } for(let j=0;j<h;j+=8){ x.strokeStyle='rgba(60,40,20,0.5)'; x.beginPath(); x.moveTo(0,j); x.lineTo(w,j); x.stroke(); } });
    for(const side of [-1,1]) for(let i=0;i<4;i++){ const a=ea+Math.PI+side*(0.55+i*0.16), p=at(a,A.R+4.4); const s=new T3.Group(); const sp=weaponSpear(2.6,'#b9bec2'); sp.rotation.x=-Math.PI/2; sp.position.y=0; s.add(sp);
      const sh=new T3.Mesh(new T3.CylinderGeometry(0.45,0.45,0.06,14).rotateX(Math.PI/2),new T3.MeshStandardMaterial({map:wT,roughness:1})); sh.scale.set(0.8,1.35,1); sh.position.set(0,1.3,0.12); s.add(sh);
      put(s,p.x,p.z,0,a+Math.PI); obstacles.push({x:p.x,z:p.z,r:0.35}); }
    // tall bronze incense burners with a thin smoke
    for(const sd of [-1,1]){ const p=at(ea+sd*0.55,A.R+2.4), ib=new T3.Group(), br=new T3.MeshStandardMaterial({color:'#a8743a',metalness:0.75,roughness:0.35});
      const ft2=new T3.Mesh(new T3.CylinderGeometry(0.06,0.28,0.25,10),br); ft2.position.y=0.12; ib.add(ft2); const st2=new T3.Mesh(new T3.CylinderGeometry(0.04,0.05,1.3,8),br); st2.position.y=0.9; ib.add(st2);
      const bw=new T3.Mesh(new T3.CylinderGeometry(0.24,0.12,0.2,10),br); bw.position.y=1.62; ib.add(bw); const lid=new T3.Mesh(new T3.ConeGeometry(0.22,0.3,10),br); lid.position.y=1.86; ib.add(lid);
      put(ib,p.x,p.z,0); obstacles.push({x:p.x,z:p.z,r:0.3}); ARENA_INCENSE.push({x:p.x,z:p.z,y:groundH(p.x,p.z)+2.05}); } }
  else if(k==='amazon'){
    // a ring of standing stones round the sacred ground, with fire bowls on three of them
    for(let i=0;i<14;i++){ const a=i/14*TAU+0.11; if(Math.abs(angDiff(a,ea))<0.3||Math.abs(angDiff(a,ea+Math.PI))<0.25) continue; const p=at(a,A.R+3.6), hgt=rand(1.2,1.9);
      const stn=new T3.Mesh(new T3.BoxGeometry(0.55,hgt,0.35),new T3.MeshStandardMaterial({color:'#8a8478',roughness:0.95,flatShading:true})); stn.position.y=hgt/2-0.05; stn.rotation.set(rand(-0.06,0.06),a,rand(-0.06,0.06)); const so=new T3.Group(); so.add(stn); put(so,p.x,p.z,0); obstacles.push({x:p.x,z:p.z,r:0.4});
      if(i%5===1){ const bw=new T3.Mesh(new T3.CylinderGeometry(0.3,0.18,0.18,10),new T3.MeshStandardMaterial({color:'#7a5a3a',metalness:0.5,roughness:0.5})); bw.position.y=hgt+0.04; so.add(bw); addFire(p.x,p.z,0.14,{small:true,smoke:false,lift:hgt+0.1}); } } }
  else {
    // the camp rings: ribbons on the boundary spears and the clan totem with a golden deer
    const n=k==='fist'?24:16; for(let i=0;i<n;i++){ if(i%2) continue; const a=i/n*TAU, p=at(a,A.R+0.4); const rb=new T3.Mesh(new T3.PlaneGeometry(0.12,0.7).translate(0.06,-0.35,0),new T3.MeshStandardMaterial({color:i%4?'#e8dcc0':'#b8241c',side:T3.DoubleSide,roughness:0.9}));
      rb.position.set(p.x,groundH(p.x,p.z)+(k==='fist'?1.1:2.45),p.z); g.add(rb); ARENA_RIBBONS.push({m:rb,c,ph:i}); }
    const tp=at(ea+Math.PI,A.R+3.4), tt=new T3.Group(), gold=new T3.MeshStandardMaterial({color:'#e0b04a',metalness:0.8,roughness:0.28});
    const pole=new T3.Mesh(new T3.CylinderGeometry(0.08,0.11,4.4,6),mat('#4a3020')); pole.position.y=2.2; tt.add(pole);
    const body=new T3.Mesh(new T3.BoxGeometry(0.16,0.28,0.7),gold); body.position.set(0,4.62,0); tt.add(body); const nk=new T3.Mesh(new T3.BoxGeometry(0.12,0.3,0.14),gold); nk.position.set(0,4.85,0.3); nk.rotation.x=-0.5; tt.add(nk);
    for(let j=0;j<4;j++){ const ant=new T3.Mesh(new T3.TorusGeometry(0.11,0.03,4,8,Math.PI*1.4),gold); ant.position.set(0,5.05+j*0.02,0.22-j*0.17); ant.rotation.y=Math.PI/2; tt.add(ant); }
    for(const sz of [-0.25,0.25]){ const lg=new T3.Mesh(new T3.TorusGeometry(0.07,0.025,4,8),gold); lg.position.set(0,4.42,sz); lg.rotation.y=Math.PI/2; tt.add(lg); }
    const tail=new T3.Mesh(new T3.ConeGeometry(0.16,1.1,6),mat('#2a1d14')); tail.rotation.x=Math.PI; tail.position.y=3.7; tt.add(tail);
    put(tt,tp.x,tp.z,0,ea); obstacles.push({x:tp.x,z:tp.z,r:0.3}); }
}
for(const k in DUELS) if(DUELS[k].ring) arenaDress(DUELS[k]);
{ const _ba25=buildArena; buildArena=function(c){ const g=_ba25(c); try{ arenaDress(c); }catch(err){} return g; }; }
// evening: torches burn, a warm light over the ring; ribbons and incense live by day too
{ const _p26=FEAT.post; FEAT.post=function(real){ _p26(real); const t=G.dayT, eve=G.night?1:clamp(t>0.6?(t-0.62)/0.1:t<0.1?1:t<0.16?1-(t-0.1)/0.06:0,0,1), cx=camera.position.x, cz=camera.position.z;
  for(const T of ARENA_TORCHES){ if(Math.hypot(T.x-cx,T.z-cz)>120) continue; const f=eve*(0.85+0.15*Math.sin(G.clock*13+T.ph)+0.08*Math.sin(G.clock*29+T.ph)); T.head.material.emissiveIntensity=2.2*f; T.fl.material.opacity=f; T.fl.scale.set(0.8+0.15*f,1.1+0.35*f*Math.sin(G.clock*9+T.ph)*0.5+0.3,1);
    if(f>0.3&&Math.random()<real*3) sparks.emit(T.x,T.y,T.z,rand(-0.2,0.2)+WIND_DIR.x*0.6,rand(0.8,1.6),rand(-0.2,0.2)+WIND_DIR.z*0.6,rand(0.3,0.6),1,0.6,0.2,-0.3); }
  for(const k in DUELS){ const c=DUELS[k]; if(c.eveLight) setGlow(c.eveLight,eve*(1.4+0.15*Math.sin(G.clock*11))*(c.ring&&c.ring.visible?1:0)); }
  for(const R of ARENA_RIBBONS){ if(!R.c.ring||!R.c.ring.visible) continue; R.m.rotation.y=Math.sin(G.clock*2.6+R.ph)*0.7+0.5; R.m.rotation.x=Math.sin(G.clock*3.7+R.ph*1.3)*0.12; }
  for(const I of ARENA_INCENSE){ if(Math.hypot(I.x-cx,I.z-cz)<90&&Math.random()<real*2.5) smoke.emit(I.x,I.y,I.z,WIND_DIR.x*0.4,rand(0.6,1.0),WIND_DIR.z*0.4,rand(1.2,2),0.85,0.82,0.8,0); } }; }

// gate banners swing on their bar in the wind
{ const _p27=FEAT.post; FEAT.post=function(real){ _p27(real); for(let i=0;i<GATE_BANNERS.length;i++){ const b=GATE_BANNERS[i]; if(!b.parent||!b.parent.visible) continue; b.rotation.x=Math.sin(G.clock*1.7+i)*0.12+0.06+Math.sin(G.clock*3.1+i*2)*0.04*(1+STORM_U.value*3); } }; }

/* ======================================================================
   26. THE WARRIOR'S GEAR AND THE GOLD OF THE GREAT: gorytos and akinakes for the men,
   torques, plaques, bracelets and belt plates for the elders, the seer, the chiefs; firelight on faces at night
   ====================================================================== */
const GOLD26=new T3.MeshStandardMaterial({color:'#e2b24a',metalness:0.85,roughness:0.28,emissive:new T3.Color('#2a1a00')}); if(ENV17){ GOLD26.envMap=ENV17; GOLD26.envMapIntensity=1; }
const goryTex=canvasTex(64,96,(x,w,h)=>{ x.fillStyle='#e2b24a'; x.fillRect(0,0,w,h); x.fillStyle='#8a5a1a'; x.beginPath(); x.ellipse(32,52,18,8,-0.2,0,TAU); x.fill(); x.beginPath(); x.moveTo(44,46); x.lineTo(54,30); x.lineTo(58,34); x.lineTo(50,50); x.fill(); x.lineWidth=3; x.strokeStyle='#8a5a1a'; for(let k=0;k<4;k++){ x.beginPath(); x.arc(40-k*8,30,4,Math.PI*0.6,Math.PI*2.2); x.stroke(); } x.strokeStyle='#b8862a'; x.lineWidth=4; x.strokeRect(3,3,w-6,h-6); });
const GORY_PLATE=new T3.MeshStandardMaterial({map:goryTex,metalness:0.8,roughness:0.3,envMap:ENV17||null,envMapIntensity:0.9});
function gorytos(rich){ const g=new T3.Group(), lea=mat(rich?'#7a2a1c':'#5a3420'), dark=mat('#3a2216');
  const c=new T3.Mesh(new T3.BoxGeometry(0.26,0.5,0.08),lea); c.position.y=-0.2; g.add(c); const lip=new T3.Mesh(new T3.CylinderGeometry(0.14,0.13,0.08,8,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateY(Math.PI/2),lea); lip.position.set(0,0.05,0); lip.scale.set(1,0.6,0.6); g.add(lip);
  const pl=new T3.Mesh(new T3.PlaneGeometry(0.18,0.28),rich?GORY_PLATE:mat('#8a6a3a')); pl.position.set(0,-0.22,0.042); g.add(pl);
  // the bow sits in the front pocket, its double curve showing above the case
  const bow=new T3.Mesh(new T3.TorusGeometry(0.18,0.016,4,10,Math.PI*0.9),mat('#6b4024')); bow.position.set(0.02,0.12,0.03); bow.rotation.set(0,0,0.25); g.add(bow);
  // arrows in the back pocket, with coloured fletching
  for(let k=0;k<5;k++){ const ar=new T3.Mesh(new T3.CylinderGeometry(0.008,0.008,0.42,3),mat('#a08060')); ar.position.set(-0.07+k*0.035,0.2,-0.03); ar.rotation.z=rand(-0.08,0.08); g.add(ar); const fl=new T3.Mesh(new T3.BoxGeometry(0.012,0.08,0.04),mat(['#e8dcc0','#2a1d14','#b8443a'][k%3])); fl.position.set(ar.position.x,0.38,-0.03); g.add(fl); }
  const st=new T3.Mesh(new T3.BoxGeometry(0.03,0.32,0.03),dark); st.position.set(-0.1,0.16,0); st.rotation.z=-0.4; g.add(st);
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); return g; }
function akinakOn(h,rich){ const ak=new T3.Group(), sb=new T3.Mesh(new T3.BoxGeometry(0.08,0.36,0.035),mat('#4a2a18')); sb.position.y=-0.16; ak.add(sb);
  const lobe=new T3.Mesh(new T3.CylinderGeometry(0.07,0.07,0.035,10,1,false,0,Math.PI).rotateX(Math.PI/2),rich?GOLD26:mat('#5a3420')); lobe.position.set(0.05,0.0,0); lobe.rotation.z=-Math.PI/2; ak.add(lobe);
  const hilt=new T3.Mesh(new T3.CylinderGeometry(0.022,0.022,0.13,6),mat('#2a1d14')); hilt.position.y=0.08; ak.add(hilt); const gd=new T3.Mesh(new T3.BoxGeometry(0.12,0.04,0.05),rich?GOLD26:mat('#6a6a70')); gd.position.y=0.02; ak.add(gd); const pm=new T3.Mesh(new T3.BoxGeometry(0.13,0.03,0.04),rich?GOLD26:mat('#6a6a70')); pm.position.y=0.15; ak.add(pm);
  const tip=new T3.Mesh(new T3.SphereGeometry(0.05,6,4),rich?GOLD26:mat('#4a2a18')); tip.scale.set(1.3,0.6,0.7); tip.position.y=-0.34; ak.add(tip);
  ak.position.set(-0.32,-0.08,0.06); ak.rotation.set(0.15,0,0.35); ak.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); h.hipsH.add(ak); return ak; }
function warriorGear(h,o){ if(!h||!h.hipsH||h._gear) return; h._gear=true; o=o||{};
  const g=gorytos(o.rich); g.position.set(0.3,-0.06,-0.02); g.rotation.set(-0.15,0.2,-0.42); h.hipsH.add(g);
  if(o.akinak&&!h.sheath) akinakOn(h,o.rich); }
function goldOf(h,lvl){ if(!h||h._gold) return; h._gold=true; const parts=[];
  // a twisted torque at the neck
  if(h.headH&&lvl>=2&&!h.headH.children.some(c=>c.geometry&&c.geometry.type==='TorusGeometry')){ const tq=new T3.Mesh(new T3.TorusGeometry(0.17,0.035,6,18),GOLD26); tq.rotation.x=Math.PI/2; tq.position.set(0,-0.04,0.02); h.headH.add(tq); for(const sg of [-1,1]){ const k=new T3.Mesh(new T3.SphereGeometry(0.045,6,4),GOLD26); k.position.set(sg*0.07,-0.04,0.18); h.headH.add(k); } }
  // bracelets on both wrists
  for(const H of [h.handL,h.handR]) if(H){ const b=new T3.Mesh(new T3.TorusGeometry(0.06,0.016,4,12),GOLD26); b.rotation.x=Math.PI/2; b.position.y=0.06; H.add(b); }
  // gold plates sewn along the belt
  if(h.hipsH){ for(let i=0;i<(lvl>=2?9:5);i++){ const a=-1.1+i*(2.2/((lvl>=2?9:5)-1)); const pl=new T3.Mesh(new T3.BoxGeometry(0.06,0.06,0.012),GOLD26); pl.position.set(Math.sin(a)*0.25,0.04,Math.cos(a)*0.2); pl.rotation.y=a; h.hipsH.add(pl); } }
  // gold appliqué plaques sewn on the chest of the caftan
  if(lvl>=3){ const T=torsoHolder(h); if(T){ for(let r=0;r<3;r++) for(let c=-2;c<=2;c++){ if(Math.abs(c)===2&&r===2) continue; const pl=new T3.Mesh(new T3.BoxGeometry(0.045,0.045,0.01),GOLD26); pl.position.set(T.sh.x+c*0.065,T.sh.y-0.14-r*0.09,T.sh.z+0.205+(r*0.006)); pl.rotation.z=Math.PI/4; T.g.add(pl); } } }
  h.root.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); }
// who carries what
const isWarrior=e=>e&&e.h&&e.h.hipsH&&!e.hostile&&e.look&&e.look.hat==='hood'&&e.kind!=='elder'&&e.kind!=='kid'&&!(e.scale&&e.scale<0.8);
goldOf(P.h,1); // the hero already wears his own gorytos
for(const e of ents){ if(isWarrior(e)) warriorGear(e.h,{rich:!!e.look.beard,akinak:false}); else if(e&&e.kind==='scy'&&e.h) warriorGear(e.h,{rich:true,akinak:true}); }
for(const e of SENTRY) if(e.h&&!e.h._gear) warriorGear(e.h,{akinak:true});
if(elder&&elder.h) goldOf(elder.h,3); if(G.seer&&G.seer.h) goldOf(G.seer.h,2);
{ const am=DUELS.amazon&&DUELS.amazon.foe; if(am&&am.h){ goldOf(am.h,2); warriorGear(am.h,{rich:true}); } }
if(VET.npc&&VET.npc.h) goldOf(VET.npc.h,1);
{ const _sc26=spawnChampion; spawnChampion=function(){ const e=_sc26(); try{ if(e&&e.h) goldOf(e.h,3); }catch(err){} return e; }; }
// ---------- firelight: every fire lights the faces round it once the sun is down ----------
const FIRE_LIGHTS=[];
for(const f of fires){ if(f.light||f.fear) continue; const L=mkPointLight(0xff8a3a,0,8+f.scale*14,1.8); L.position.set(f.x,f.y+1.0+f.scale,f.z); L.updateMatrixWorld(); L.visible=false; if(typeof LMGR!=='undefined') LMGR.virt.push(L); FIRE_LIGHTS.push({L,f}); }
{ const _p28=FEAT.post; FEAT.post=function(real){ _p28(real); const t=G.dayT, dusk=G.night?1:clamp(t>0.6?(t-0.6)/0.12:t<0.08?1:t<0.15?1-(t-0.08)/0.07:0,0,1), cx=camera.position.x, cz=camera.position.z;
  for(const F of FIRE_LIGHTS){ const d=Math.hypot(F.f.x-cx,F.f.z-cz); setGlow(F.L,d<90?(0.25+1.6*dusk)*(0.85+0.12*Math.sin(G.clock*11+F.f.x)+0.08*Math.sin(G.clock*23+F.f.z)):0); } }; }

/* ======================================================================
   27. THE NIGHT SKY AND THE EAGLE: a twinkling star field with the Milky Way, falling stars, a drawn moon,
   bats round the fires and an owl at night; a golden eagle soaring over the steppe and a falconer with a hooded berkut
   ====================================================================== */
// --- stars: coloured, of many sizes, twinkling; the Milky Way as a soft band across the dome ---
const SKY27=(function(){ STARS.visible=false; STARS.material.opacity=0;
  const n=2600, pos=new Float32Array(n*3), col=new Float32Array(n*3), sz=new Float32Array(n), ph=new Float32Array(n), band=new V(0.35,0.55,-0.75).normalize();
  for(let i=0;i<n;i++){ let d; for(let k=0;k<4;k++){ d=new V(rand(-1,1),rand(0.03,1),rand(-1,1)).normalize(); if(i%3||Math.abs(d.dot(band))<0.22) break; } // a third of the stars crowd into the band
    pos[i*3]=d.x*360; pos[i*3+1]=d.y*360; pos[i*3+2]=d.z*360; const t=Math.random(), c=t<0.15?[1,0.78,0.6]:t<0.3?[0.75,0.85,1]:[1,0.97,0.92]; col.set(c,i*3); const m=Math.random(); sz[i]=m<0.9?rand(1.0,2.0):m<0.985?rand(2.2,3.2):rand(3.4,4.6); ph[i]=rand(0,TAU); }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.BufferAttribute(pos,3)); g.setAttribute('color',new T3.BufferAttribute(col,3)); g.setAttribute('size',new T3.BufferAttribute(sz,1)); g.setAttribute('ph',new T3.BufferAttribute(ph,1));
  const sm=new T3.ShaderMaterial({transparent:true,depthWrite:false,fog:false,blending:T3.AdditiveBlending,uniforms:{uA:{value:0},uT:{value:0},uPR:{value:Math.min(2,window.devicePixelRatio||1)}},
    vertexShader:'attribute float size; attribute float ph; attribute vec3 color; varying vec3 vC; varying float vA; uniform float uT,uA,uPR; void main(){ vC=color; float tw=0.65+0.35*sin(uT*(1.5+fract(ph*3.7)*3.0)+ph*7.0); vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; float h=clamp(position.y/90.0,0.0,1.0); vA=uA*tw*(0.25+0.75*h); gl_PointSize=size*uPR; }',
    fragmentShader:'varying vec3 vC; varying float vA; void main(){ vec2 q=gl_PointCoord-0.5; float d=length(q); float a=smoothstep(0.5,0.0,d); a=a*a; gl_FragColor=vec4(vC*a*vA,1.0); }'});
  const P2=new T3.Points(g,sm); P2.frustumCulled=false; P2.renderOrder=-9; scene.add(P2);
  // the Milky Way: a sky sphere lit inside the band, with dust lanes, by a procedural shader
  const mw=new T3.Mesh(new T3.SphereGeometry(365,48,24),new T3.ShaderMaterial({side:T3.BackSide,transparent:true,depthWrite:false,fog:false,blending:T3.AdditiveBlending,uniforms:{uA:{value:0},uB:{value:band}},
    vertexShader:'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:'varying vec3 vD; uniform float uA; uniform vec3 uB; float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); } float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); float a=mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); return a; } float fbm(vec3 p){ float s=0.0,a=0.5; for(int i=0;i<5;i++){ s+=a*n3(p); p*=2.03; a*=0.5; } return s; } void main(){ float d=dot(vD,uB); float w=fbm(vD*4.0); float b=exp(-d*d/(0.03+0.03*w)); float lanes=smoothstep(0.35,0.75,fbm(vD*9.0+3.1)); float glow=b*(0.55+0.6*w)*(1.0-0.65*lanes*exp(-d*d/0.006)); float hz=clamp(vD.y*4.0,0.0,1.0); vec3 c=mix(vec3(0.55,0.6,0.85),vec3(1.0,0.92,0.8),w)*glow*0.22*uA*hz; gl_FragColor=vec4(c,1.0); }'}));
  mw.renderOrder=-10; mw.frustumCulled=false; scene.add(mw);
  // the moon drawn on a canvas: grey maria and a soft halo
  const moonT=canvasTex(256,256,(x,w,h)=>{ x.clearRect(0,0,w,h); const gr=x.createRadialGradient(128,128,40,128,128,128); gr.addColorStop(0,'rgba(200,215,255,0.35)'); gr.addColorStop(0.5,'rgba(170,190,255,0.08)'); gr.addColorStop(1,'rgba(150,170,255,0)'); x.fillStyle=gr; x.fillRect(0,0,w,h);
    x.save(); x.beginPath(); x.arc(128,128,46,0,TAU); x.clip(); x.fillStyle='#f4f1e6'; x.fillRect(0,0,w,h); x.fillStyle='rgba(120,125,140,0.38)'; for(const m of [[112,110,16],[136,104,11],[122,132,14],[146,128,9],[104,140,8],[138,150,10]]){ x.beginPath(); x.ellipse(m[0],m[1],m[2],m[2]*0.8,0.4,0,TAU); x.fill(); }
    x.fillStyle='rgba(255,255,255,0.5)'; for(let i=0;i<10;i++){ x.beginPath(); x.arc(rand(90,166),rand(90,166),rand(1,2.5),0,TAU); x.fill(); } const sh=x.createRadialGradient(118,118,30,128,128,50); sh.addColorStop(0,'rgba(0,0,0,0)'); sh.addColorStop(1,'rgba(40,40,60,0.25)'); x.fillStyle=sh; x.fillRect(0,0,w,h); x.restore(); });
  MOON.material.map=moonT; MOON.material.needsUpdate=true; MOON.scale.set(60,60,1);
  // falling stars
  const FS=[]; for(let i=0;i<2;i++){ const fg=new T3.BufferGeometry(); fg.setAttribute('position',new T3.BufferAttribute(new Float32Array(12),3)); fg.setAttribute('color',new T3.BufferAttribute(new Float32Array([0,0,0,0,0,0,1,0.95,0.85,1,0.95,0.85]),3)); fg.setIndex([0,2,1,1,2,3]);
    const m=new T3.Mesh(fg,new T3.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T3.AdditiveBlending,depthWrite:false,fog:false,side:T3.DoubleSide})); m.frustumCulled=false; m.visible=false; m.renderOrder=-8; scene.add(m); FS.push({m,t:0,life:0,a:new V(),b:new V()}); }
  return {P:P2,sm,mw,FS,next:rand(4,12)}; })();
const _s1=new V(), _s2=new V(), _s3=new V(), _s4=new V();
function skyTick(dt){ const S=SKY27, night=STARS.material.opacity/0.9||0; const n=Math.max(night,G.night?1:0)*(typeof RAIN!=='undefined'&&RAIN.k?1-RAIN.k:1);
  S.P.visible=S.mw.visible=n>0.02; S.sm.uniforms.uA.value=n; S.sm.uniforms.uT.value=G.clock; S.mw.material.uniforms.uA.value=n; S.P.position.copy(camera.position); S.mw.position.copy(camera.position);
  S.next-=dt; if(n>0.5&&S.next<=0){ S.next=rand(5,16); const f=S.FS.find(q=>q.t<=0); if(f){ const az=rand(0,TAU), el=rand(0.45,0.9), dir=rand(0,TAU); f.a.set(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)).multiplyScalar(340); f.b.set(Math.cos(dir),-rand(0.3,0.6),Math.sin(dir)).normalize().multiplyScalar(rand(60,110)); f.life=f.t=rand(0.5,0.9); f.m.visible=true; } }
  for(const f of S.FS){ if(f.t<=0) continue; f.t-=dt; if(f.t<=0){ f.m.visible=false; continue; } const u=1-f.t/f.life, head=_s1.copy(f.a).addScaledVector(f.b,u), tail=_s2.copy(f.a).addScaledVector(f.b,Math.max(0,u-0.35));
    const side=_s3.subVectors(head,tail).cross(_s4.copy(head).normalize()).normalize().multiplyScalar(0.7), p=f.m.geometry.attributes.position, c=f.m.geometry.attributes.color, br=Math.sin(u*Math.PI)*n;
    p.setXYZ(0,tail.x+side.x,tail.y+side.y,tail.z+side.z); p.setXYZ(1,tail.x-side.x,tail.y-side.y,tail.z-side.z); p.setXYZ(2,head.x+side.x,head.y+side.y,head.z+side.z); p.setXYZ(3,head.x-side.x,head.y-side.y,head.z-side.z); p.needsUpdate=true;
    for(const i of [2,3]) c.setXYZ(i,br,br*0.95,br*0.85); c.needsUpdate=true; f.m.position.copy(camera.position); } }
// --- bats flitting round the fires at dusk and night, an owl gliding over the camp ---
function batMesh(){ const g=new T3.Group(), m=new T3.MeshBasicMaterial({color:'#15100c',side:T3.DoubleSide,fog:true}); const b=new T3.Mesh(new T3.SphereGeometry(0.06,5,4),m); b.scale.set(0.8,0.7,1.4); g.add(b);
  const wing=s=>{ const sh=new T3.Shape(); sh.moveTo(0,0.05); sh.lineTo(0.22,0.07); sh.lineTo(0.3,-0.02); sh.lineTo(0.22,-0.04); sh.lineTo(0.16,-0.08); sh.lineTo(0.1,-0.04); sh.lineTo(0,-0.07); const w=new T3.Mesh(new T3.ShapeGeometry(sh).rotateX(-Math.PI/2),m); const pv=new T3.Group(); pv.scale.x=s; pv.add(w); g.add(pv); return pv; };
  return {g,L:wing(1),R:wing(-1)}; }
const BATS=[]; for(let i=0;i<10;i++){ const B=batMesh(); B.g.visible=false; scene.add(B.g); BATS.push(Object.assign(B,{a:rand(0,TAU),r:rand(5,14),h:rand(4,9),sp:rand(1.4,2.4)*(Math.random()<0.5?1:-1),wob:rand(0,6),home:null})); }
const OWL=(function(){ const g=new T3.Group(), m=mat('#6a5a46'), b=new T3.Mesh(new T3.SphereGeometry(0.2,7,5),m); b.scale.set(0.8,0.7,1.3); g.add(b); const hd=new T3.Mesh(new T3.SphereGeometry(0.14,7,5),m); hd.position.set(0,0.06,0.2); g.add(hd);
  const W=[]; for(const s of [-1,1]){ const pv=new T3.Group(); pv.position.x=s*0.12; const w=new T3.Mesh(new T3.BoxGeometry(0.6,0.03,0.3),mat('#7a6a52')); w.position.x=s*0.3; pv.add(w); g.add(pv); W.push(pv); } g.visible=false; scene.add(g); return {g,W,t:0,next:rand(30,60),a:new V(),b:new V()}; })();
function nightLife(dt,n){ const near=campFires27();
  for(const B of BATS){ if(n<0.3||!near.length){ B.g.visible=false; continue; } if(!B.home||Math.random()<0.002) B.home=near[(Math.random()*near.length)|0];
    B.a+=dt*B.sp*(1+0.4*Math.sin(G.clock*3+B.wob)); const r=B.r+Math.sin(G.clock*1.7+B.wob)*2, x=B.home.x+Math.cos(B.a)*r, z=B.home.z+Math.sin(B.a)*r, y=B.home.y+B.h+Math.sin(G.clock*2.3+B.wob)*1.5;
    B.g.visible=true; B.g.position.set(x,y,z); B.g.rotation.set(0,-B.a+(B.sp>0?0:Math.PI),0); const f=Math.sin(G.clock*22+B.wob); B.L.rotation.z=f*0.9; B.R.rotation.z=-f*0.9; }
  const O=OWL; if(O.t>0){ O.t-=dt; const u=1-O.t/9; O.g.position.lerpVectors(O.a,O.b,u); O.g.position.y+=Math.sin(u*Math.PI)*2; const f=u<0.15||u>0.8?Math.sin(G.clock*8):Math.sin(G.clock*1.5)*0.15; O.W[0].rotation.z=-f*0.6; O.W[1].rotation.z=f*0.6; if(O.t<=0) O.g.visible=false; }
  else if(n>0.6){ O.next-=dt; if(O.next<=0){ O.next=rand(45,90); const c=camera.position, az=rand(0,TAU); O.a.set(c.x+Math.cos(az)*45,0,c.z+Math.sin(az)*45); O.b.set(c.x-Math.cos(az+rand(-0.5,0.5))*45,0,c.z-Math.sin(az+rand(-0.5,0.5))*45); O.a.y=groundH(O.a.x,O.a.z)+rand(9,14); O.b.y=groundH(O.b.x,O.b.z)+rand(9,14); O.t=9; O.g.visible=true; O.g.lookAt(O.b); ambient('owl',O.a.x,O.a.z,90,1); } } }
let _fireCache=[], _fireT=0; function campFires27(){ _fireT-=1; if(_fireT>0) return _fireCache; _fireT=60; const c=camera.position; _fireCache=fires.filter(f=>!f.fear&&Math.hypot(f.x-c.x,f.z-c.z)<60).slice(0,5); return _fireCache; }
// --- the golden eagle (berkut), built from shapes: dark brown body, golden nape, hooked yellow beak, broad fingered wings ---
SND.eagle=(v,pn)=>{ pTone('sine',2600,1900,0.32,0.03*v,0,pn); pTone('sine',5200,3800,0.32,0.008*v,0,pn); pTone('sine',2300,1500,0.55,0.03*v,0.36,pn); pTone('sine',2350,1500,0.4,0.015*v,0.75,pn); };
// the wild eagle: wide circles over the camp and the steppe by day
const WILD=makeEagle(); WILD.g.scale.setScalar(1.2); scene.add(WILD.g); const WE={a:0,R:85,h:48,flapT:0,next:6,cx:CAMP.x,cz:CAMP.z};
function wildEagle(dt,day){ WILD.g.visible=day>0.2; if(!WILD.g.visible) return; WE.R=80+Math.sin(G.clock*0.03)*30; WE.a+=dt*11/WE.R; const x=WE.cx+Math.cos(WE.a)*WE.R, z=WE.cz+Math.sin(WE.a)*WE.R, y=groundH(WE.cx,WE.cz)+WE.h+Math.sin(G.clock*0.1)*8;
  WILD.g.position.set(x,y,z); WILD.g.rotation.set(0,-WE.a,0); WILD.g.rotateZ(-0.38);
  WE.next-=dt; if(WE.next<=0){ WE.next=rand(10,22); WE.flapT=rand(1.5,3); if(Math.random()<0.5) ambient('eagle',x,z,160,1.2); }
  if(WE.flapT>0){ WE.flapT-=dt; WILD.flap(Math.sin(G.clock*7),0.05); } else WILD.flap(Math.sin(G.clock*0.8)*0.04,0.14); }
// the falconer by the horse line, with a hooded berkut on his gloved left fist; now and then he unhoods and casts it off
const FALC=(function(){ if(!TETHER.length) return null; const tp=TETHER[0].H.root.position, dx=CAMP.x-tp.x, dz=CAMP.z-tp.z, dl=Math.hypot(dx,dz)||1, x=tp.x+dx/dl*6, z=tp.z+dz/dl*6;
  const e=mkEnt('npc',x,z,Math.atan2(dx,dz),{look:{tunic:'#5a3a22',pants:'#3a2a20',skin:'#d9a27a',hat:'hood',hatC:'#8a6a3a',belt:'#e0b04a',beard:true},job:'falcon',who:'Беркутник',line:LINE('camp.berkutnyk.01'),reply:LINE('camp.arhis.33')}); campNPC.push(e);
  const glove=new T3.Mesh(new T3.CylinderGeometry(0.07,0.06,0.2,6),mat('#8a6a3a')); glove.position.y=0.03; e.h.handL.add(glove);
  const per=perchedEagle(); scene.add(per.g); const fly=makeEagle(); fly.g.visible=false; scene.add(fly.g);
  return {e,per,fly,state:'perch',t:rand(15,30),T:12,a0:0,fist:new V(),call:false}; })();
FJOBS.falcon=(e,p,dt)=>{ const F=FALC; if(!F) return null; if(F.state==='perch'){ p.aLx=-1.25; p.aLz=0.25; p.uy=0.15; }
  else if(F.state==='cast'){ p.aLx=-2.9; p.aLz=0.1; p.ux=-0.1; } else { p.aLx=-1.1; p.aLz=0.2; const fp=F.fly.g.position; e.facing=turnTo(e.facing,Math.atan2(fp.x-e.pos.x,fp.z-e.pos.z),3*dt); p.hx=-0.35; }
  return null; };
const _fv=new V();
function falconTick(dt){ const F=FALC; if(!F) return; const e=F.e, far=Math.hypot(e.pos.x-camera.position.x,e.pos.z-camera.position.z)>120, hidden=e.asleep||!e.root||!e.root.visible;
  if(hidden){ F.per.g.visible=false; F.fly.g.visible=false; F.state='perch'; return; }
  try{ e.h.handL.getWorldPosition(F.fist); }catch(err){ F.fist.set(e.pos.x,e.pos.y+1.2,e.pos.z); }
  if(F.state==='perch'){ F.per.g.visible=!far; F.per.g.position.copy(F.fist).y+=0.08; F.per.g.rotation.y=e.facing+Math.sin(G.clock*0.4)*0.4; F.per.hood.visible=true; F.fly.g.visible=false;
    F.t-=dt; if(F.t<=0&&!far&&G.state==='play'){ F.state='cast'; F.t=0.9; F.per.hood.visible=false; } return; }
  if(F.state==='cast'){ F.t-=dt; F.per.g.position.copy(F.fist).y+=0.08; if(F.t<=0){ F.state='fly'; F.t=0; F.a0=e.facing; F.per.g.visible=false; F.fly.g.visible=true; F.call=false; ambient('eagle',e.pos.x,e.pos.z,90,1); } return; }
  // flight: a rising loop round the falconer, and back down to the fist
  F.t+=dt; const u=Math.min(1,F.t/F.T), pos=(uu)=>{ const a=F.a0+uu*TAU*1.25, r=16*Math.pow(Math.sin(uu*Math.PI),0.6), hh=11*Math.sin(uu*Math.PI); return _fv.set(F.fist.x+Math.sin(a)*r,F.fist.y+0.1+hh,F.fist.z+Math.cos(a)*r).clone(); };
  const cur=pos(u), nx=pos(Math.min(1,u+0.01)); F.fly.g.position.copy(cur); if(Math.abs(nx.x-cur.x)+Math.abs(nx.y-cur.y)+Math.abs(nx.z-cur.z)>1e-4){ F.fly.g.lookAt(nx); } F.fly.g.rotateZ(u>0.1&&u<0.9?-0.4:0);
  const flapping=u<0.18||u>0.82; F.fly.flap(flapping?Math.sin(G.clock*(u>0.82?14:9)):Math.sin(G.clock*0.9)*0.05,flapping?0.05:0.16);
  if(u>0.5&&!F.call){ F.call=true; ambient('eagle',cur.x,cur.z,90,0.8); }
  if(u>=1){ F.state='perch'; F.t=rand(35,60); F.fly.g.visible=false; } }
{ const _p29=FEAT.post; FEAT.post=function(real){ _p29(real); const S=todSample(TOD.cur), night=S.night, n=Math.max(night,G.night?1:0);
  skyTick(real); nightLife(real,n); wildEagle(real,1-n); falconTick(real); }; }
CODEX.push({id:'berkut',t:'Беркут: художня вільність',s:'Примітка авторів гри',x:'Прямих свідчень, що скіфи VI ст. до н. е. полювали з ловчими птахами, немає. Полювання з беркутом у євразійському степу засвідчене значно пізніше. Беркутника додано в табір для атмосфери. А от сам беркут у степу над Дніпром і Доном жив і тоді, тож птах, що кружляє над табором, цілком реальний.'});
{ const _p30=FEAT.post; FEAT.post=function(real){ _p30(real); if(FALC&&G.state==='play'&&Math.hypot(P.pos.x-FALC.e.pos.x,P.pos.z-FALC.e.pos.z)<8) codexOpen('berkut'); }; }

/* ======================================================================
   28. A HINT TO MOUNT, AND NAMES OVER THE PEOPLE WHO MATTER when the player looks at them
   ====================================================================== */
{ const _in28=FEAT.inter; FEAT.inter=function(list){ _in28(list); try{ if(G.state==='play'&&!P.mounted&&!P.dead&&!G.duelOn&&!D.on&&canRide()&&!contestBusy()&&horseDist()<3.4)
  list.push({x:HS.pos.x,z:HS.pos.z,r:3.4,label:'Сісти на коня'+(isTouch?'':' (або R)'),go:toggleHorse}); }catch(err){} }; }
const NAMEP=(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;left:0;top:0;z-index:6;pointer-events:none;transform:translate(-50%,-100%);font:600 15px/1.2 Georgia,"Times New Roman",serif;color:#f2d68a;letter-spacing:.04em;text-shadow:0 1px 2px #000,0 0 6px rgba(0,0,0,.85);white-space:nowrap;opacity:0;transition:opacity .25s;text-align:center';
  const n=document.createElement('div'), r=document.createElement('div'); r.style.cssText='font:500 11px/1.2 system-ui,sans-serif;color:#e8dcc0;opacity:.85;letter-spacing:0'; d.append(n,r); document.body.appendChild(d); return {d,n,r,e:null,t:0,list:[]}; })();
const ROLE28=e=>{ if(e===elder) return 'вождь і старійшина роду, батько Аргіса'; if(e===G.seer) return 'віщунка'; if(G.squad&&G.squad.includes(e)) return 'побратим, загін Аргіса'; if(e===G.storyteller) return 'оповідач легенд'; if(e===G.bard) return 'співець';
  if(VET.npc===e) return 'старий воїн'; if(FALC&&e===FALC.e) return 'ловчий'; for(const k in DUELS) if(DUELS[k].foe===e) return DUELS[k].title&&DUELS[k].title.includes(',')?DUELS[k].title.split(',')[1].trim():''; return ''; };
const NAME28=e=>{ if(e===elder) return 'Спаргапіс'; for(const k in DUELS) if(DUELS[k].foe===e) return DUELS[k].who||BNAME[k]||e.who; return e.who; };
function nameCands(){ const L=[elder,G.seer,G.cook,G.archer,G.mother,G.bard,G.storyteller,VET.npc,G.champ,FALC&&FALC.e].concat(G.squad||[]); for(const k in DUELS){ const f=DUELS[k].foe; if(f&&k!=='persian'&&k!=='pair') L.push(f); }
  for(const e of campNPC) if(e&&e.quest) L.push(e); return [...new Set(L.filter(e=>e&&e.pos&&e.root))]; }
const _nf=new V(), _nv=new V();
function nameTick(dt){ const N=NAMEP; N.t-=dt; if(N.t<=0){ N.t=0.5; N.list=nameCands(); }
  let best=null, bs=0; const show=G.state==='play'&&!G.cine&&!D.on&&!P.dead&&!TCAM.on;
  if(show){ camera.getWorldDirection(_nf); const c=camera.position, pd=Math.hypot(camera.position.x-P.pos.x,camera.position.z-P.pos.z);
    for(const e of N.list){ if(e.dead||e.asleep||!e.root.visible||(e.hostile&&e!==G.champ)) continue; const s=e.scale||1; _nv.set(e.pos.x-c.x,e.pos.y+1.6*s-c.y,e.pos.z-c.z); const d=_nv.length(), dpl=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(dpl>24||d<0.5) continue;
      const cs=_nv.dot(_nf)/d, need=1-Math.min(0.03,0.6/(d*d)+0.004)*(1+pd/12); const facing=dpl<7&&Math.abs(angDiff(P.heading,Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)))<0.45; if(cs<need&&!facing) continue; const sc=Math.max(cs,facing?0.995:0)-dpl*0.0015; if(sc>bs){ bs=sc; best=e; } } }
  if(best!==N.e){ N.e=best; if(best){ N.n.textContent=NAME28(best); N.r.textContent=ROLE28(best); } }
  if(!N.e){ N.d.style.opacity='0'; return; }
  const e=N.e, s=e.scale||1; _nv.set(e.pos.x,e.pos.y+(e.H?3.3:2.25)*s,e.pos.z); try{ _nv.project(camera); }catch(err){ N.d.style.opacity='0'; return; }
  if(_nv.z>1||Math.abs(_nv.x)>1.1||Math.abs(_nv.y)>1.1){ N.d.style.opacity='0'; return; }
  N.d.style.left=((_nv.x*0.5+0.5)*innerWidth)+'px'; N.d.style.top=((-_nv.y*0.5+0.5)*innerHeight)+'px'; N.d.style.opacity='1'; }
{ const _p31=FEAT.post; FEAT.post=function(real){ _p31(real); nameTick(real); }; }

/* ======================================================================
   29. MERGED PROPS, A SETTINGS PANEL, SAVED PROGRESS, AND A SHEATHED AKINAKES
   ====================================================================== */
// ---------- static props built by the camp builders are merged by material into a few meshes each ----------
{ let n=0; for(const g of (STATIC_G||[])) try{ n+=mergeStatic(g); }catch(err){} MERGED+=n; FEAT.MERGED_PROPS=n; }

