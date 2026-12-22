/* ================= Game state ================= */
const G={arch:{state:'idle',t:0,pts:0},state:'title',phase:'camp',time:0,clock:0,hitstop:0,slow:0,shake:0,alarm:false,pursuit:false,cine:null,checkpoint:{x:0,z:96},
  burned:0,herd:'none',well:false,foragersDone:false,hunters:0,choice:-1,kills:0,backShots:0,willLog:[],endT:-1};
const R={food:100,water:100,horses:100,morale:100};
const NET={on:false};
const DIET={view:1,entFar:140,weak:false,list:[],i:0,scanT:0};
const P={jv:0,pos:new V(0,0,96),heading:Math.PI,speed:0,hp:100,stamina:100,tired:false,fear:0,arrows:24,arrowT:0,drawing:false,drawT:0,aimAng:Math.PI,
  strikeCd:0,strikeT:-1,struck:false,rearT:0,boltT:0,fearCalm:0,fearSrc:{x:0,z:0},iframes:0,flash:0,dead:false,deadT:0,will:10,lastDealt:-99,lastClose:-99,hurtSince:false,hrCd:0,hrCount:0,vx:0,vz:0,hoofAcc:0};
let MAXA=24;
P.H=makeHorse('#6b4428','#2a1a10','#8e2f22'); scene.add(P.H.root);
P.ride={v:1,st:1,f:1};   // what the horse under Argis is good at: speed, how fast it tires, how easily it takes fright (53-horse-and-eagle.js)
P.h=makeHumanoid({hero:true,tunic:'#8e3b24',pants:'#3e4b57',skin:'#d9a27a',hat:'hood',hatC:'#6a4426',belt:'#e0b04a',beard:'#4a2c18'});
seatRider(P.h,P.H);
P.sword=weaponSword('#cfd3d6','#e0b04a'); P.h.handR.add(P.sword);
P.bow=weaponBow('#74502f'); P.h.handL.add(P.bow);
P.nock=new T3.Group(); { const sh=new T3.Mesh(new T3.CylinderGeometry(0.015,0.015,0.95,4).rotateX(Math.PI/2),mat('#d9c08a')); sh.position.z=0.3; P.nock.add(sh); const tp=new T3.Mesh(new T3.ConeGeometry(0.035,0.12,4).rotateX(Math.PI/2),mat('#9aa0a4')); tp.position.z=0.82; P.nock.add(tp); }
P.bow.visible=false; P.nock.visible=false;
P.nock.position.set(0,0.56,0); P.nock.rotation.x=Math.PI/2; P.bow.add(P.nock);
(function(){ // gorytos: Scythian bow-and-arrow case on the left hip
  const g=new T3.Group(), leather=mat('#7a2a1c'), gold=new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.75,roughness:0.3,emissive:new T3.Color('#3a2400')});
  // slim tapered case, so it reads as a quiver and not as a shield
  const cs=new T3.Mesh(new T3.CylinderGeometry(0.075,0.05,0.6,8),leather); cs.scale.z=0.75; cs.position.y=0.05; g.add(cs);
  const pl=new T3.Mesh(new T3.CylinderGeometry(0.078,0.078,0.08,8,1,true),gold); pl.scale.z=0.75; pl.position.y=0.12; g.add(pl);
  const rim=new T3.Mesh(new T3.CylinderGeometry(0.085,0.08,0.04,8),gold); rim.scale.z=0.75; rim.position.y=0.36; g.add(rim);
  for(let i=0;i<5;i++){ const f=new T3.Mesh(new T3.BoxGeometry(0.025,0.12,0.04),mat(i%2?'#e8dcc0':'#8e2f22')); f.position.set(-0.05+i*0.025,0.46,rand(-0.02,0.02)); f.rotation.z=rand(-0.15,0.15); g.add(f); }
  const sb=new T3.Mesh(new T3.TorusGeometry(0.3,0.03,4,10,Math.PI*0.55),mat('#9a6434')); sb.rotation.set(0,Math.PI/2,0.9); sb.position.set(0.02,0.28,-0.04); g.add(sb); P.stowBow=sb;
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
  const mount=P.h.hipsH||P.h.body;
  if(P.h.hero){ g.position.set(0.25,-0.1,-0.04); g.rotation.set(0.35,0,-0.16); } else if(P.h.hipsH){ g.position.set(0.3,-0.14,-0.05); g.rotation.set(0.3,0,-0.22); } else { g.position.set(0.36,0.72,-0.06); g.rotation.z=0.3; }
  mount.add(g); P.gorytos=g; })();

function addWill(n,reason){
  P.will=Math.min(100,P.will+n); G.willLog.push(reason);
  toast('+'+n+' Воля: '+reason); sfx.will();
  ui.willBox.classList.remove('up'); void ui.willBox.offsetWidth; ui.willBox.classList.add('up');
}
function willTier(w){ return w<25?'Воїн без мети':w<50?'Воїн свого роду':w<75?'Захисник':'Той, хто обирає життя'; }
function hitRes(k,n){ R[k]=Math.max(0,R[k]-n); }

