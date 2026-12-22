
/* ======================================================================
   54. CAMP LIFE: people work, sit, talk and dance with real movements (models/moves.glb, made by tools/hero/camp.mjs) instead of
   a few bent joints: the smith forges with a boy at the bellows, women weave, spin, grind and scrape, a groom brushes a horse,
   a saddler sews. The clip is chosen here from what the person is doing; the job itself (where he walks, when he rests) stays as it was.
   ====================================================================== */
const CMOVES=MODELS.moves&&PEOPLE?clipsOf(MODELS.moves):{};
const campFire=(()=>{ const m=new Map(); return e=>{ const k=e.uid||(e.uid=Math.random()), c=m.get(k); if(c&&c.x===e.pos.x&&c.z===e.pos.z) return c.v; const v=fires.some(f=>{ const p=f.g?f.g.position:f.pos||f; return p&&Math.hypot(p.x-e.pos.x,p.z-e.pos.z)<3.4; }); m.set(k,{x:e.pos.x,z:e.pos.z,v}); return v; }; })();
/* what the hands hold while working; the left hand gets the same axes as the right one: -y leaves the fist on the thumb side */
const LEFT_Q=(()=>{ try{ const h=P.h, b=findBone(h.root,'Fist.L')||h.ikB.L[2], w=n=>findBone(h.root,n).getWorldPosition(new V()); h.root.updateMatrixWorld(true); const D=w('index_01_l').sub(w('pinky_01_l')).normalize(), F=w('middle_01_l').sub(b.getWorldPosition(new V())).normalize(), X=F.addScaledVector(D,-F.dot(D)).normalize(), Y=D.negate(), Z=new V().crossVectors(X,Y); return b.getWorldQuaternion(new T3.Quaternion()).invert().multiply(new T3.Quaternion().setFromRotationMatrix(new T3.Matrix4().makeBasis(X,Y,Z))); }catch(err){ console.warn('left hand',err); return new T3.Quaternion(); } })();
function handTool(e,side,parts){ const g=new T3.Group(); for(const [geo,m,x,y,z,rx,ry,rz] of parts){ const o=new T3.Mesh(geo,m); o.position.set(x||0,y||0,z||0); o.rotation.set(rx||0,ry||0,rz||0); o.castShadow=true; g.add(o); } if(side==='L') g.quaternion.copy(LEFT_Q); (side==='L'?e.h.handL:e.h.handR).add(g); return g; }
const TM={wood:mat('#7a5530'),dark:mat('#4a3220'),iron:new T3.MeshStandardMaterial({color:'#54565c',metalness:0.7,roughness:0.4}),hot:new T3.MeshBasicMaterial({color:new T3.Color(1.25,0.34,0.05)}),bone:mat('#cfc0a0'),clay:mat('#8a5236')};
const bowlGeo=()=>new T3.LatheGeometry([[0,0],[0.05,0.002],[0.085,0.03],[0.1,0.07],[0.093,0.07],[0.078,0.035],[0,0.015]].map(q=>new T3.Vector2(q[0],q[1])),14);
const nearWho=(dx,dz,r)=>{ const x=CAMP.x+dx, z=CAMP.z+dz; let b=null, bd=r||0.6; for(const e of campNPC){ if(!e||!e.root||!e.pos) continue; const d=Math.hypot(e.pos.x-x,e.pos.z-z); if(d<bd){ bd=d; b=e; } } return b; };

/* ---------- which movement goes with which job ---------- */
const sway=(e,name,k)=>{ const c=CMOVES['C_'+name]; return ((G.clock*(k||1)+e.phase0*3)/(c?c.duration:3))%1; };
function sitClip(e){ if(e.talking) return 'SitTalk'; const s=Math.floor((G.clock+e.phase0*11)/11), r=Math.abs(Math.sin(s*12.9898+e.phase0*78.233)*43758.5453)%1; return r<0.3?'SitTalk':r<0.62&&campFire(e)?'SitWarm':'SitIdle'; }
const CJOB={ sit:e=>[sitClip(e)], eat:e=>[e.talking||Math.sin(G.clock*0.35+e.phase0*2.1)>0.55?'SitTalk':'SitEat'], sew:e=>[e.talking?'SitTalk':'SitSew'], drum:e=>['SitDrum',(G.clock*1.43/2)%1], mourn:e=>['SitMourn'],
  milk:e=>['Milk'], scrape:e=>['Scrape'], feltRoll:e=>['Felt',(G.clock*1.5/TAU)%1], quern:e=>['Quern'], forge:e=>e.restT>0?null:['Hammer',e.cf||0], bellows:e=>['Bellows',(G.clock/1.7)%1], chop:e=>['Chop',e.cf||0], stir:e=>['Stir'], weave:e=>['Weave'], spin:e=>['Spin'], groom:e=>['Groom'], dance:e=>['Dance',(G.clock*0.7)%1],
  chat:e=>{ const g=e.grp; if(!g||g.laughT>0) return null; const sp=((G.clock/4.5+g.seed)|0)%g.m.length; return e.gi===sp?['Talk']:e.gi%2?['Fold']:null; } };
const freeHands=e=>!e.h.handR.children.length&&!e.h.handL.children.length;
function campMove(e,p){ const h=e.h; if(!h||!h.real||h.riding||e.H||e.react||e.asleep||(e.kind!=='npc'&&e.kind!=='kid'&&e.kind!=='elder')) return null; if((p.walk||0)>0.05||p.bx<-0.4) return null;
  let j=e.job; if(j==='sched'){ j=null; for(const s of e.sched) if(G.campT>=s.from||s===e.sched[0]) j=s.job; }
  const seated=j==='sit'||j==='eat'||j==='sew'||j==='mourn'||j==='drum';
  if(e.talking&&!seated) return e.kind==='kid'?null:['Talk'];
  if(j&&CJOB[j]) return CJOB[j](e);
  if(!j&&e.kind==='npc'&&freeHands(e)&&!h.woman) return Math.sin(G.clock*0.11+e.phase0*5)>0.1?['Fold']:null; return null; }
{ const _ep=FEAT.entPose; FEAT.entPose=function(e,p,dt){ if(_ep) _ep(e,p,dt); const h=e.h; if(!h) return; if(e.phase0===undefined) e.phase0=(e.phase||0)%6; const c=h.clip; if(c&&!c.camp) return;
    const m=campMove(e,p); if(!m||!CMOVES['C_'+m[0]]){ if(c) h.clip=null; return; } const n='C_'+m[0], hy=p.hy||0;
    if(!c||c.name!==n) h.clip={name:n,t:0,ts:1,dur:1e9,hold:true,fade:0.4,camp:true,at:0}; h.clip.at=clamp(m[1]!=null?m[1]:sway(e,m[0]),0,0.9995);
    /* the clip moves the whole body: what the old poses bent is taken back, only the turn of the head stays */
    for(const k in p) if(typeof p[k]==='number') p[k]=0; p.hy=hy*0.5; }; }

/* ---------- the smith ---------- */
FJOBS.forge=(e,p,dt,ck,dist)=>{ const a=e.anvil, r=ck%26-19; e.restT=r>0?r:0;
  if(r>0){ p.aRx=-0.15; p.aLx=r<2.2?-2.7:-0.25; p.aLz=r<2.2?-0.3:0.1; p.uy=r>2.2?Math.sin(ck*0.9)*0.4:0; e.facing=turnTo(e.facing,e.baseFacing+(r>2.2?0.7:0),2*dt); if(r<0.08&&G.state==='play'&&dist<14&&!e.sighed){ e.sighed=true; bark('Коваль',[LINE('camplife.koval.01'),LINE('camplife.koval.02'),LINE('camplife.koval.03')][(Math.random()*3)|0],2.4); } if(r>1) e.sighed=false; return null; }
  e.facing=turnTo(e.facing,e.baseFacing,3*dt); const c=(ck/1.5)%1; e.cf=c; if(c<0.5) e.hit=false;
  if(c>=0.56&&!e.hit&&e.h.clip&&e.h.clip.name==='C_Hammer'){ e.hit=true; const y=groundH(a.x,a.z)+0.94; if(dist<45) for(let i=0;i<9;i++) sparks.emit(a.x+0.02,y,a.z-0.08,rand(-2.4,2.4),rand(0.8,3),rand(-2.4,2.4),rand(0.2,0.5),1,0.7,0.3,9);
    if(G.state==='play'&&dist<30){ const v=1-dist/30; if(!(typeof playSample==='function'&&playSample('anvil',0.5*v,rand(0.95,1.05)))) tone('square',1200+rand(-80,80),900,0.09,0.05*v); } } return null; };
{ const e=campNPC.find(q=>q&&q.who==='Коваль'); if(e){ const L=0.52, t=handTool(e,'L',[[new T3.CylinderGeometry(0.009,0.011,L,5),TM.iron,0.012,-L/2+0.08,0,0,0,0.03],[new T3.CylinderGeometry(0.009,0.011,L,5),TM.iron,-0.012,-L/2+0.08,0,0,0,-0.03],[new T3.BoxGeometry(0.035,0.17,0.02),TM.hot,0,-L+0.0,0]]); e.tongs=t; } }
/* the bellows: two goatskin bags, one falls while the other fills; the boy presses them in turn and the coals answer */
const BEL=(()=>{ const a=campNPC.find(q=>q&&q.who==='Коваль'); if(!a||!a.anvil) return null; const x=a.anvil.x+3.12, z=a.anvil.z+0.8, y=groundH(a.anvil.x,a.anvil.z)+0.17, bags=[]; const m=new T3.MeshStandardMaterial({color:'#7d5534',roughness:0.95});
  for(const s of [-1,1]){ const geo=new T3.SphereGeometry(0.17,14,10), p=geo.attributes.position; for(let i=0;i<p.count;i++){ const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i), w=1+0.07*Math.sin(X*31+Y*17)+0.05*Math.sin(Z*37); p.setXYZ(i,X*w*1.25,Y*w,Z*w*0.82); } geo.computeVertexNormals(); geo.translate(0,0.15,0); const b=new T3.Group(), o=new T3.Mesh(geo,m); o.castShadow=true; b.add(o); const st=new T3.Mesh(new T3.CylinderGeometry(0.02,0.02,0.2,6).rotateX(Math.PI/2),TM.dark); st.position.y=0.31; b.add(st); const nz=new T3.Mesh(new T3.CylinderGeometry(0.03,0.05,0.35,7).rotateZ(Math.PI/2),TM.clay); nz.position.set(-0.3,0.07,-s*0.05); b.add(nz); b.position.set(x,y,z+s*0.15); scene.add(b); bags.push(b); }
  return {bags,x,z,sm:a}; })();
function bellowsTick(){ if(!BEL||Math.hypot(camera.position.x-BEL.x,camera.position.z-BEL.z)>60) return; const s=Math.sin(((G.clock/1.7)%1)*TAU); BEL.bags[0].scale.y=1-0.26*s; BEL.bags[1].scale.y=1+0.26*s; }

/* ---------- the others get their tools ---------- */
{ const ladle=e=>e&&handTool(e,'R',[[new T3.CylinderGeometry(0.016,0.02,0.95,6),TM.wood,0,-0.32,0],[new T3.BoxGeometry(0.09,0.2,0.02),TM.wood,0,-0.86,0]]); ladle(G.cook);
  if(G.drummer&&CMOVES.C_SitDrum) handTool(G.drummer,'L',[[new T3.CylinderGeometry(0.27,0.27,0.012,24),mat('#c9ae7e'),0.05,-0.12,0.03,Math.PI/2,0,0],[new T3.CylinderGeometry(0.28,0.28,0.075,24,1,true),TM.dark,0.05,-0.12,-0.005,Math.PI/2,0,0]]);
  for(const e of campNPC){ if(!e||!e.h||!e.h.handL||e.H) continue; const js=e.sched?e.sched.map(s=>s.job):[e.job]; if(js.includes('eat')){ e.bowl=handTool(e,'L',[[bowlGeo(),TM.wood,0.09,-0.06,0,0,0,0]]); if(!e.h.handR.children.length) e.spoon=handTool(e,'R',[[new T3.CylinderGeometry(0.007,0.009,0.2,5),TM.bone,0,-0.08,0],[new T3.SphereGeometry(0.024,8,6),TM.bone,0,-0.19,0]]); } if(js.includes('scrape')) e.scraper=handTool(e,'R',[[new T3.BoxGeometry(0.2,0.05,0.02),TM.bone,0,-0.05,0]]); } }
function toolsTick(){ for(const e of campNPC){ if(!e||!e.bowl) continue; const n=e.h.clip&&e.h.clip.camp?e.h.clip.name:''; e.bowl.visible=n==='C_SitEat'||n==='C_SitTalk'&&e.job==='eat'; if(e.spoon) e.spoon.visible=n==='C_SitEat'; if(e.scraper) e.scraper.visible=n==='C_Scrape'; } }

/* ---------- new hands at work ---------- */
const CRAFT=[];
(function crafts(){ const F=(tunic,hatC,o)=>Object.assign({sex:'f',tunic,pants:'#5a4a3a',skin:'#e0ad86',hat:'wrap',hatC,belt:'#c9a227'},o||{}), M=(tunic,hatC,o)=>Object.assign({tunic,pants:'#3a3028',skin:'#d0a07c',hat:'hood',hatC,belt:'#6a4426',beard:'#3a2412'},o||{});
  const put=(x,z,face,look,o)=>{ const e=mkEnt('npc',x,z,face,Object.assign({look},o)); campNPC.push(e); CRAFT.push(e); return e; };
  const ring=a=>({x:CAMP.x+Math.sin(a)*45,z:CAMP.z+Math.cos(a)*45});
  /* a weaver at each loom, a spinner beside the first */
  [[2.75,'#7a3a4a','#cfc0a0'],[5.5,'#4a5a72','#a8443a']].forEach((q,i)=>{ const l=ring(q[0]), f=q[0]+Math.PI, x=l.x+Math.sin(f)*0.56, z=l.z+Math.cos(f)*0.56;
    put(x,z,f+Math.PI,F(q[1],q[2]),i?{job:'weave',who:'Мала ткаля',line:LINE('camplife.mala-tkalia.01'),reply:LINE('camplife.arhis.01')}:{job:'weave',who:'Ткаля',line:LINE('camplife.tkalia.01'),reply:LINE('camplife.arhis.02')});
    if(!i){ const e=put(l.x+Math.sin(f)*1.9+Math.cos(f)*1.9,l.z+Math.cos(f)*1.9-Math.sin(f)*1.9,f+0.5,F('#8a6a3a','#8e2f22'),{job:'spin',who:'Пряха',line:LINE('camplife.priakha.01'),reply:LINE('camplife.arhis.03')});
      const g=new T3.Group(); g.add(new T3.Mesh(new T3.CylinderGeometry(0.008,0.008,0.26,5),TM.wood)); const w=new T3.Mesh(new T3.CylinderGeometry(0.05,0.05,0.022,12),TM.clay); w.position.y=-0.09; g.add(w); const y=new T3.Mesh(new T3.SphereGeometry(0.035,8,8),mat('#d8ccb0')); y.scale.y=1.7; y.position.y=0; g.add(y); e.root.add(g); e.spindle=g; const th=new T3.Mesh(new T3.CylinderGeometry(0.004,0.004,1,4),mat('#d8ccb0')); e.root.add(th); e.thread=th; handTool(e,'L',[[new T3.CylinderGeometry(0.012,0.014,0.55,6),TM.wood,0,-0.12,0],[new T3.SphereGeometry(0.075,10,8),mat('#d8ccb0'),0,-0.33,0]]); } });
  /* the saddler by the horse gear */
  { const a=1.45, h=ring(a), f=a+Math.PI, x=h.x+Math.sin(f)*1.5+Math.cos(f)*-1.0, z=h.z+Math.cos(f)*1.5-Math.sin(f)*-1.0; put(x,z,f-0.35,M('#6a4a2a','#4a3020'),{job:'sew',who:'Лимар',line:LINE('camplife.lymar.01'),reply:LINE('camplife.arhis.04')}); }
  /* grain ground on a stone */
  { const x=CAMP.x-12.4, z=CAMP.z+8.6, f=2.2, sx=x+Math.sin(f)*0.52, sz=z+Math.cos(f)*0.52, y=groundH(sx,sz); put(x,z,f,F('#9a6a3a','#cfc0a0'),{job:'quern',who:'Мірошниця',line:LINE('camplife.miroshnytsia.01'),reply:LINE('camplife.arhis.05')});
    const g=new T3.Group(), st=new T3.MeshStandardMaterial({color:'#7f7a70',roughness:0.95,flatShading:true}), a=new T3.Mesh(new T3.SphereGeometry(0.3,12,8),st); a.scale.set(0.8,0.42,1.35); a.position.y=0.04; g.add(a); const fl=new T3.Mesh(new T3.CircleGeometry(0.2,16).rotateX(-Math.PI/2),mat('#d8c8a0')); fl.scale.set(0.8,1,1.4); fl.position.y=0.172; g.add(fl); const cl=new T3.Mesh(new T3.PlaneGeometry(1.0,1.25).rotateX(-Math.PI/2),mat('#8a7a5e')); cl.position.y=0.02; g.add(cl); const hp=new T3.Mesh(new T3.ConeGeometry(0.16,0.12,12),mat('#cdb47a')); hp.position.set(0.36,0.07,0.3); g.add(hp); g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); g.position.set(sx,y,sz); g.rotation.y=f; scene.add(g);
    const r=new T3.Mesh(new T3.CapsuleGeometry(0.055,0.26,4,10).rotateZ(Math.PI/2),new T3.MeshStandardMaterial({color:'#9a948a',roughness:0.9})); r.castShadow=true; scene.add(r); CRAFT.stone={o:r,x:sx,z:sz,y:y+0.225,f}; }
  /* the groom and a horse of the pen */
  { const n=campNPC.find(q=>q&&q.grazeHorse); if(n){ const H=n.grazeHorse.root, f=H.rotation.y, r=1.02, x=H.position.x+Math.cos(f)*r+Math.sin(f)*0.15, z=H.position.z-Math.sin(f)*r+Math.cos(f)*0.15; const e=put(x,z,f-Math.PI/2,M('#5e6e3a','#6a4a2a',{beard:null}),{job:'groom',who:'Конюх',line:LINE('camplife.koniukh.01'),reply:LINE('camplife.arhis.06')}); handTool(e,'R',[[new T3.BoxGeometry(0.06,0.13,0.045),TM.wood,0.05,-0.02,0]]); } }
})();
function craftTick(){ const c=camera.position; for(const e of CRAFT) if(e.spindle){ if(Math.hypot(e.pos.x-c.x,e.pos.z-c.z)>40) continue; const on=e.h.clip&&e.h.clip.name==='C_Spin', f=on?e.h.clip.at:0, y=0.98-0.42*smooth(0.05,0.8,f)*(1-smooth(0.86,1,f)); e.spindle.visible=e.thread.visible=on; e.spindle.position.set(-0.02,y,0.38); e.spindle.rotation.y=G.clock*17; e.spindle.rotation.z=0.05*Math.sin(G.clock*3); const top=1.36; e.thread.position.set(0.02,(top+y)/2,0.37); e.thread.scale.y=top-y; }
  const S=CRAFT.stone, q=CRAFT.find(e=>e.job==='quern'); if(S&&q&&q.h.clip&&q.h.clip.name==='C_Quern'){ const p=0.5-0.5*Math.cos(q.h.clip.at*TAU), d=-0.13+0.25*p; S.o.position.set(S.x+Math.sin(S.f)*d,S.y,S.z+Math.cos(S.f)*d); S.o.rotation.set(0,S.f,0); S.o.rotateX(d*8); } }

/* ---------- work whose rhythm changed with the new movements ---------- */
FJOBS.chop=(e,p,dt,ck)=>{ const c=(ck/1.7)%1; e.cf=c; e.facing=turnTo(e.facing,e.jobFace,3*dt);
  if(c>=0.6&&!e.hit){ e.hit=true; const lx=e.pos.x+Math.sin(e.facing)*0.9, lz=e.pos.z+Math.cos(e.facing)*0.9; for(let i=0;i<5;i++) sparks.emit(lx,groundH(lx,lz)+0.5,lz,rand(-2,2),rand(1,3),rand(-2,2),rand(0.3,0.5),0.75,0.55,0.3,12); ambient('chop',lx,lz,40,1); } if(c<0.55) e.hit=false; return null; };
if(CMOVES.C_Dance) FJOBS.dance=(e,p,dt)=>{ e.ang=(e.ang||0)+dt*0.1; const r=3.5; e.pos.x=CAMP.x+Math.sin(e.ang)*r; e.pos.z=CAMP.z+Math.cos(e.ang)*r; e.facing=e.ang+Math.PI+0.9*Math.sin(G.clock*0.37); return null; };
const stay=(e,p,dt)=>{ e.facing=turnTo(e.facing,e.baseFacing,3*dt); return null; };
for(const k of ['sew','weave','spin','quern','groom','bellows']) FJOBS[k]=stay;
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); if(G.state==='win') return; bellowsTick(); toolsTick(); craftTick(); }; }

/* the keepers know the new people */
WORLD.push({id:'weaver',n:'Ткаля',k:['ткал','ткан','верстат','килим','пряха','пряд','веретен'],d:'Ткаля і пряха працюють біля верстата на південному краї кола возів. Друга, молода, вчиться з протилежного боку.',pos:()=>whoPos('Ткаля')},
 {id:'saddler',n:'Лимар',k:['лимар','сідло','сідла','збру','вуздечк','попруг'],d:'Лимар шиє збрую біля козлів із сідлом, на західному краї кола возів.',pos:()=>whoPos('Лимар')},
 {id:'groom',n:'Конюх',k:['конюх'],d:'Конюх чистить коней у загоні.',pos:()=>whoPos('Конюх')},
 {id:'quern',n:'Мірошниця',k:['мірошни','борошн','жорн','зернотер','=хліб','корж'],d:'Мірошниця тре просо на камені біля казана.',pos:()=>whoPos('Мірошниця')});
