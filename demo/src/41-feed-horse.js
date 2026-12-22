/* ================= Feeding the horse =================
   On foot by the horse's head (E, or H anywhere near him) Argis puts down a bowl of millet; the horse eats for a few seconds,
   calms down, gets his strength back and stays fed for a while: a gallop tires him less and he fears less.
   Handfuls of millet are carried in a pouch and filled at the sacks by the pen in the camp. */
const FEED={max:4,t:-1,dur:6.2,fedFor:240,chew:0,first:false,bowl:null,grain:null,sack:null};
P.oats=LOADED&&LOADED.oats!=null?LOADED.oats:2; P.horseFed=0;
{ const wood=mat('#6b4526'), rimM=mat('#8a5c34'), millet=new T3.MeshStandardMaterial({color:'#dcb45a',roughness:1}), sackM=mat('#b89a6a'), tieM=mat('#6a4426');
  const g=new T3.Group(), b=new T3.Mesh(new T3.LatheGeometry([[0,0],[0.14,0.005],[0.22,0.06],[0.27,0.15],[0.25,0.15],[0.2,0.07],[0,0.03]].map(q=>new T3.Vector2(q[0],q[1])),16),wood); g.add(b);
  const rm=new T3.Mesh(new T3.TorusGeometry(0.26,0.014,5,18).rotateX(Math.PI/2),rimM); rm.position.y=0.15; g.add(rm);
  const gr=new T3.Mesh(new T3.SphereGeometry(0.225,14,5,0,TAU,0,Math.PI/2),millet); gr.scale.y=0.28; gr.position.y=0.1; g.add(gr);
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); g.visible=false; scene.add(g); FEED.bowl=g; FEED.grain=gr;
  // open sacks of millet by the gate of the pen
  const S={x:G.pen.x+8.3,z:G.pen.z+4.2}, sg=new T3.Group(); FEED.sack=S;
  [[0,0,1],[0.62,0.18,0.85],[0.2,-0.6,0.92]].forEach((q,i)=>{ const s=new T3.Group(); const body=new T3.Mesh(new T3.LatheGeometry([[0,0],[0.26,0.01],[0.33,0.16],[0.32,0.42],[0.25,0.6],[0.29,0.68],[0.26,0.69],[0.22,0.6]].map(v=>new T3.Vector2(v[0],v[1])),12),sackM); s.add(body);
    const top=new T3.Mesh(new T3.SphereGeometry(0.235,12,5,0,TAU,0,Math.PI/2),i===2?tieM:millet); top.scale.y=0.35; top.position.y=0.6; s.add(top); s.position.set(q[0],0,q[1]); s.scale.setScalar(q[2]); s.rotation.y=i*1.3; sg.add(s); });
  sg.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); sg.position.set(S.x,groundH(S.x,S.z),S.z); scene.add(sg); obstacles.push({x:S.x+0.25,z:S.z-0.1,r:0.8}); }
const handfuls=n=>n+' '+(n===1?'жменя':n>1&&n<5?'жмені':'жмень');
// the muzzle of a grazing horse is this far in front of him
const muzzle=()=>({x:HS.pos.x+Math.sin(HS.heading)*FEED.reach,z:HS.pos.z+Math.cos(HS.heading)*FEED.reach}); FEED.reach=1.72;
const canFeed=()=>G.state==='play'&&!P.mounted&&!P.dead&&!G.cine&&!G.talk&&!G.duelOn&&!D.on&&!NET.on&&!G.night&&!P.mA&&!P.dA&&FEED.t<0&&!contestBusy()&&horseDist()<4.2&&HS.speed<0.5;
function feedHorse(){
  if(!canFeed()) return;
  if(P.horseFed>FEED.fedFor-60){ toast('Кінь ситий, більше не хоче'); return; }
  if(P.oats<1){ toast('Просо скінчилося. Набери в мішках біля загону в таборі'); return; }
  P.oats--; FEED.t=0; FEED.chew=0.9; HS.called=false; HS.speed=0; P.speed=0; P.strikeT=-1; P.charging=false;
  const m=muzzle(); FEED.bowl.position.set(m.x,groundH(m.x,m.z),m.z); FEED.grain.scale.set(1,0.28,1); FEED.grain.visible=true;
  // he steps up beside the head, never through the horse
  const side=Math.sign(angDiff(HS.heading,Math.atan2(P.pos.x-HS.pos.x,P.pos.z-HS.pos.z)))||1, rx=Math.cos(HS.heading)*side, rz=-Math.sin(HS.heading)*side;
  FEED.from=P.pos.clone(); FEED.to={x:m.x+rx*0.95,z:m.z+rz*0.95};
}
function fillMillet(){ if(P.oats>=FEED.max){ toast('Торба вже повна'); return; } P.oats=FEED.max; sfx.dig(); toast('Торба повна проса: '+handfuls(P.oats)); }
function feedStop(){ FEED.t=-1; FEED.bowl.visible=false; }
window.addEventListener('keydown',e=>{ if(e.code==='KeyH'&&!e.repeat&&G.state==='play'&&!LORE.open) feedHorse(); });
{ const _in=FEAT.inter; FEAT.inter=function(list){ _in(list);
    if(canFeed()){ const m=muzzle(); if(P.horseFed<=FEED.fedFor-60) list.push({x:m.x,z:m.z,r:2.6,label:P.oats>0?'Нагодувати коня просом'+(isTouch?'':' (або H)'):'Нагодувати коня: торба порожня',go:feedHorse}); }
    if(!P.mounted&&!G.night&&!D.on&&P.oats<FEED.max) list.push({x:FEED.sack.x+0.25,z:FEED.sack.z-0.1,r:2.6,label:'Набрати проса для коня',go:fillMillet}); }; }
{ const _fm=FEAT.footMove; FEAT.footMove=function(t,dt,run){ const r=_fm(t,dt,run); return FEED.t>=0&&FEED.t<1.5?0:r; }; }
{ const _fp=FEAT.footPose; FEAT.footPose=function(p,dt){ _fp(p,dt); if(FEED.t<0||FEED.t>=1.5||P.mounted) return;
    const k=clamp(FEED.t/0.4,0,1), m=FEED.bowl.position; P.pos.x=lerp(FEED.from.x,FEED.to.x,k); P.pos.z=lerp(FEED.from.z,FEED.to.z,k); P.heading=turnTo(P.heading,Math.atan2(m.x-P.pos.x,m.z-P.pos.z),12*dt);
    if(FEED.t>=0.4&&!FEED.bent){ FEED.bent=true; clipOn(P.h,'PickUp',{ts:cd('PickUp')/1.1,dur:1.1,fade:0.12}); }
    if(FEED.t>=0.9&&!FEED.bowl.visible){ FEED.bowl.visible=true; noise(0.12,500,260,1,0.08); } }; }
{ const _post=FEAT.post; FEAT.post=function(real){ _post(real); if(G.state!=='play') return;
    if(P.horseFed>0) P.horseFed=Math.max(0,P.horseFed-real);
    if(FEED.t<0) return; const dt=Math.min(real,0.1); FEED.t+=dt;
    if(P.mounted||P.mA||HS.called||HS.speed>1||P.dead||G.cine){ if(FEED.t<FEED.dur*0.6) P.oats=Math.min(FEED.max,P.oats+1); FEED.bent=false; feedStop(); return; }   // called away before he has eaten: the millet goes back into the pouch
    const e=clamp((FEED.t-1.4)/(FEED.dur-1.8),0,1); FEED.grain.scale.set(1-0.35*e,0.28*(1-e)+0.01,1-0.35*e); FEED.grain.visible=e<0.97;
    FEED.chew-=dt; if(FEED.t>1.4&&FEED.chew<=0){ FEED.chew=rand(0.28,0.42); noise(0.06,900,420,1.4,0.06); if(Math.random()<0.6) chips.emit(FEED.bowl.position.x+rand(-0.15,0.15),FEED.bowl.position.y+0.2,FEED.bowl.position.z+rand(-0.15,0.15),rand(-0.5,0.5),rand(0.4,1.1),rand(-0.5,0.5),0.4,0.86,0.7,0.35,6); }
    if(FEED.t>=FEED.dur){ FEED.bent=false; feedStop(); P.horseFed=FEED.fedFor; P.fear=0; P.stamina=100; P.tired=false; sfx.neigh(); floatText(HS.pos.x,HS.pos.y+2.6,HS.pos.z,'Кінь ситий і спокійний','info');
      toast('Кінь ситий: менше стомлюється й лякається. У торбі '+(P.oats?handfuls(P.oats):'порожньо')); if(!FEED.first){ FEED.first=true; if(!(LOADED&&LOADED.fedOnce)) addWill(2,'подбав про коня'); } } }; }
