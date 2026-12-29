/* =====================================================================================================
   91. FROM A SHEAF TO A LOAF. Work for Argis in the village of the ploughmen, with the people who already live there: he threshes
   what he has reaped (the elder), grinds (old Milka), carries water (the baker), sets loose stakes of the rampart upright and rams the earth round them (grandad Borych)
   and feeds the oxen (the ploughman boy). None of it is needed for the story and none of it can be failed. After three works
   there is an evening by the oven, where one can see that he likes it here: this is where he comes back in act V.
   Grain is beaten with a plain stick: the jointed flail is later. The quern is a flat stone, rubbed to and fro.
   ===================================================================================================== */
Object.assign(DEED_WORDS,{wthresh:['yes'],wquern:['yes'],wwater:['yes'],wwall:['yes'],woxen:['yes'],hands:['yes']});
const WK={q:{},n:{},car:null,on:'',ph:0,level:1,say:0,chaff:[],sit:false,m:{}}, WKN={thresh:'Молотьба',quern:'Борошно',water:'Вода для тіста',wall:'Хиткі палі',oxen:'Корм волам'}, WKK=Object.keys(WKN);
const wkDone=k=>!!DEEDS['w'+k], wkCount=()=>WKK.filter(wkDone).length;
const wkCan=()=>inLand(P.pos.x)&&!NET.on&&!G.night&&!STP.on&&!OR.on&&!AV.on&&!(FR&&FR.on)&&!P.dead&&['camp','free'].includes(G.phase);
const wkWho=w=>SL.folk.find(e=>e.who===w), WKE={quern:wkWho('Стара Мілка'),wall:wkWho('Дід Борич'),oxen:wkWho('Малий орач')};
/* places in the frame of the village */
const WP={floor:sAt(13.4,-8.6), shock:sAt(21,-9), stack:sAt(-20,-14), pen:sAt(20,15), oven:SL.oven, jar:{x:LND.x+17,z:198.4}};
WP.beat=sAt(13.4+1.1,-8.6+2.0); WP.lay=sAt(13.4+0.58,-8.6+0.7); WP.hay=(()=>{ const f=Math.atan2(SELO.x-WP.stack.x,SELO.z-WP.stack.z); return {x:WP.stack.x+Math.sin(f)*2.7,z:WP.stack.z+Math.cos(f)*2.7}; })();
WP.rail=(()=>{ const f=Math.atan2(SELO.x-WP.pen.x,SELO.z-WP.pen.z); return {x:WP.pen.x+Math.sin(f)*4.8,z:WP.pen.z+Math.cos(f)*4.8,f:f+Math.PI}; })();
const WKQ=(e=>({x:e.pos.x,z:e.pos.z,f:e.jobFace}))(WKE.quern);

/* ---------- things ---------- */
(function wkThings(){ const wood=wagonMats().wood, mesh=(k,m)=>{ const o=new T3.Mesh(k.geo?k.geo():k,m||wood); o.castShadow=o.receiveShadow=true; return o; }, M=WK.m;
  /* three stakes of the palisade that lean inwards, each with a foot of loose earth */
  WK.st=[[-14.2,30],[-17.4,28.2],[-10.8,31.6]].map(([a,b],i)=>{ const d=sAt(a,b), ang=Math.atan2(d.x-SELO.x,d.z-SELO.z), R=SELO.wall-0.34, x=SELO.x+Math.sin(ang)*R, z=SELO.z+Math.cos(ang)*R, y=groundH(x,z), k=new Kit(), r=mulberry(40+i); k.add(new T3.CylinderGeometry(0.135,0.15,2.1,8),'#8d7a5e',0,0.85,0); k.add(new T3.CylinderGeometry(0.128,0.135,0.03,8),'#c9b48c',0,1.91,0); k.add(new T3.ConeGeometry(0.15,0.35,8).rotateX(Math.PI),'#7d6a50',0,-0.36,0); const g=mesh(k); g.position.set(x,y+0.42,z); scene.add(g);
    const e=new Kit(); for(let j=0;j<7;j++) e.add(new T3.DodecahedronGeometry(0.09+r()*0.05,0),['#4a3a2a','#5a4632'][j%2],Math.sin(j*0.9)*0.24,0.02,Math.cos(j*0.9)*0.24,j,j*2); const c=mesh(e); c.position.set(x,y,z); scene.add(c); return {x,z,y,ang,g,c,hit:0,k:0,at:{x:x-Math.sin(ang)*0.95,z:z-Math.cos(ang)*0.95}}; });
  /* the stick for beating and the maul */
  M.stick=mesh((k=>{ k.add(new T3.CylinderGeometry(0.016,0.023,1.42,7),'#9a7c54',0,-0.6,0); return k; })(new Kit())); M.maul=mesh((k=>{ k.add(new T3.CylinderGeometry(0.018,0.02,0.8,7),'#8a6a44',0,-0.3,0); k.add(new T3.CylinderGeometry(0.1,0.1,0.3,12).rotateX(Math.PI/2),'#6a4e34',0,-0.68,0); return k; })(new Kit()));
  for(const o of [M.stick,M.maul]){ o.visible=false; o.userData.hand=true; P.h.handR.add(o); }
  /* what he carries on the shoulder */
  const sh=(o,x,y,z,rx,ry,rz)=>{ o.position.set(x,y,z); o.rotation.set(rx,ry,rz,'YXZ'); o.visible=false; o.layers.set(0); P.h.root.add(o); return o; }; M.sheaf=sh(new T3.Mesh(SL.sheaf.geometry,SMAT.thatch),0.31,1.36,-0.02,0.12,0.06,0);
  const hk=new Kit(), hr=mulberry(8); for(let i=0;i<LITE_WK();i++){ const a=hr()*TAU, q=hr()*0.16, L=0.3+hr()*0.35; hk.rod(new V(Math.sin(a)*q*0.7,Math.cos(a)*q,-L+hr()*0.2),new V(Math.sin(a+1)*q*0.9,Math.cos(a+1)*q,L-hr()*0.2),0.006,['#c9b27c','#b39a60','#d8c690'][i%3],3); } M.hay=sh(mesh(hk,SMAT.thatch),0.36,1.53,-0.05,0.05,0.12,0);
  const clay=new T3.MeshStandardMaterial({color:'#8a5236',roughness:0.9,side:T3.DoubleSide}), jg=()=>{ const g=new T3.Group(), b=new T3.Mesh(new T3.LatheGeometry([[0,0],[0.08,0.005],[0.14,0.1],[0.165,0.2],[0.13,0.3],[0.065,0.36],[0.06,0.41],[0.085,0.44]].map(q=>new T3.Vector2(q[0],q[1])),18),clay), w=new T3.Mesh(new T3.CircleGeometry(0.06,14).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({color:'#31464c',roughness:0.08,metalness:0.2})); w.position.y=0.39; b.castShadow=true; g.add(b,w); return g; };
  M.jar=jg(); M.jar.position.set(WP.jar.x,groundH(WP.jar.x,WP.jar.z)-0.01,WP.jar.z); M.jar.visible=false; scene.add(M.jar); M.jug=jg(); sh(M.jug,0.21,1.44,0.0,0.05,0,-0.08); M.jug.traverse(o=>o.layers.set(0)); M.set=jg(); { const q=sOut(SL.oven,1.05,1.25); M.set.position.set(q.x,SL.y,q.z); M.set.visible=false; scene.add(M.set); }
  /* a sheaf laid out on the floor, the beaten straw, and the grain that grows in a heap */
  M.lay=mesh(SL.sheaf.geometry,SMAT.thatch); M.lay.position.set(WP.lay.x,SL.y+0.03,WP.lay.z); M.lay.visible=false; scene.add(M.lay);
  const gk=new Kit(); gk.skin((u,v)=>{ const a=u*TAU, r=0.55*(1-v)*(1+0.05*Math.sin(a*5)); return [Math.sin(a)*r,0.24*v*(2-v),Math.cos(a)*r]; },20,6,2,0.6,'#c99a48'); M.heap=mesh(gk,SMAT.thatch); { const q=sAt(13.4+2.5,-8.6+1.2); M.heap.position.set(q.x,SL.y+0.03,q.z); WP.heap=q; } M.heap.visible=false; scene.add(M.heap);
  const fk=new Kit(); fk.skin((u,v)=>{ const a=u*TAU, r=0.17*(1-v)*(1+0.06*Math.sin(a*4)); return [Math.sin(a)*r,0.09*v*(2-v),Math.cos(a)*r]; },14,5,1,1,'#e4d8bc'); M.flour=mesh(fk); { const f=WKQ.f; M.flour.position.set(WKQ.x+Math.sin(f)*1.02,SL.y+0.02,WKQ.z+Math.cos(f)*1.02); } M.flour.visible=false; scene.add(M.flour);
  const hy=mesh(hk,SMAT.thatch); { const q={x:WP.pen.x-Math.sin(WP.rail.f)*2.6,z:WP.pen.z-Math.cos(WP.rail.f)*2.6}; hy.position.set(q.x,SL.y+0.14,q.z); hy.visible=false; scene.add(hy); M.fed=hy; }
  M.mat=new T3.Mesh(SEATS.m.geometry,SEATS.m.material); M.mat.receiveShadow=true; M.mat.visible=false; M.mat.position.set(SL.oven.x,SL.y,SL.oven.z); /* far things are culled by where they stand */ scene.add(M.mat);
  /* embers in the mouth of the oven: it is hot all day */
  { const e=new Kit(), rr=mulberry(3); for(let i=0;i<34;i++) e.add(new T3.DodecahedronGeometry(0.035+rr()*0.035,0),['#ff7a24','#e2480f','#ffae4a','#7a2408'][i%4],(rr()-0.5)*0.62,0.53+rr()*0.07,0.3+rr()*0.42,i,i*2); const o=new T3.Mesh(e.geo(),new T3.MeshBasicMaterial({vertexColors:true})); o.position.set(SL.oven.x,SL.y,SL.oven.z); o.rotation.y=SL.oven.f; scene.add(o); }
  /* chaff and straw dust in the air */
  { const t=new Kit(); t.add(new T3.LatheGeometry([[0,0],[0.17,0.012],[0.235,0.06],[0.25,0.085],[0.225,0.07],[0.16,0.026],[0,0.014]].map(q=>new T3.Vector2(q[0],q[1])),26),'#a98a52'); t.add(new T3.SphereGeometry(0.17,14,5,0,TAU,0,Math.PI/2),'#c99a48',0,0.02,0,0,0,0,1,0.28,1); M.tray=mesh(t); M.tray.visible=false; scene.add(M.tray); } M.tray.position.set(SL.oven.x,SL.y,SL.oven.z);
  const cm=new T3.InstancedMesh(new T3.PlaneGeometry(0.035,0.012),new T3.MeshStandardMaterial({color:'#dcc894',roughness:1,side:T3.DoubleSide}),90); cm.frustumCulled=false; cm.count=0; cm.visible=false; scene.add(cm); WK.cm=cm; })();
function LITE_WK(){ return isTouch?60:150; }
function wkChaff(x,y,z,n,up){ for(let i=0;i<n;i++){ if(WK.chaff.length>=90) WK.chaff.shift(); WK.chaff.push({x:x+rand(-0.3,0.3),y:y+rand(0,0.2),z:z+rand(-0.3,0.3),vx:rand(-0.4,0.4)+(up?1.3:0),vy:rand(0.5,1)*(up||0.9),vz:rand(-0.4,0.4),t:0,r:rand(0,6)}); } }
const _wkO=new T3.Object3D();
function wkAir(dt){ const L=WK.chaff, m=WK.cm; if(!L.length){ if(m.visible){ m.visible=false; m.count=0; } return; } for(let i=L.length-1;i>=0;i--){ const q=L[i]; q.t+=dt; q.vy-=2.1*dt; q.vy*=1-0.9*dt; q.x+=(q.vx+0.35*Math.sin(q.r+q.t*5))*dt; q.y+=q.vy*dt; q.z+=q.vz*dt; if(q.y<SL.y+0.03||q.t>3.2) L.splice(i,1); } L.forEach((q,i)=>{ _wkO.position.set(q.x,q.y,q.z); _wkO.rotation.set(q.r+q.t*4,q.r*2+q.t*3,q.t); _wkO.updateMatrix(); m.setMatrixAt(i,_wkO.matrix); }); m.count=L.length; m.visible=L.length>0; m.instanceMatrix.needsUpdate=true; }

/* ---------- taking up a work ---------- */
function wkStart(k,tip){ WK.q[k]=1; WK.n[k]=0; toast(tip); }
/* each finished work leaves a word: at first he only wonders, later he does not want to go */
const WKSAY=[()=>LINE('work.arhis.21'),()=>LINE('work.arhis.22'),()=>LINE('work.arhis.23'),()=>LINE('work.arhis.24'),()=>LINE('work.arhis.25')];
function wkEnd(k,e,arr,after){ WK.q[k]=2; deed('w'+k,'yes'); if(k==='thresh'||k==='quern') codexOpen('threshing'); const n=wkCount(); addWill(3,'допоміг у селі'); speak(e,arr.concat([['Аргіс',WKSAY[Math.min(n,5)-1](),3.4]]),()=>{ if(after) after(); toast(WKN[k]+': зроблено. '+(n<5?'Допоміг у селі: '+n+' з 5':'Уся робота в дворі зроблена')); if(n>=3&&!DEEDS.hands) setTimeout(()=>toast('Від печі пахне хлібом. Лада когось виглядає'),2600); }); }
const wkAsk=(e,who,text,yes,s,k,ans,tip)=>ask({e,who,text,opts:[{t:yes,s,go:()=>{ wkStart(k,tip); if(k==='water') WK.m.jar.visible=true; speak(e,[[who,ans,3.6]],()=>{ if(k==='quern') fade(()=>wkMilka(true)); }); }},{t:LINE('work.arhis.30'),s:'До роботи можна повернутися згодом',go:()=>speak(e,[[who,LINE('work.all.01'),2.4]])}]});
/* while he grinds, old Milka sits beside the stone and looks on */
function wkMilka(on){ const e=WKE.quern, f=WKQ.f, x=WKQ.x+Math.sin(f)*0.5+Math.cos(f)*1.5, z=WKQ.z+Math.cos(f)*0.5-Math.sin(f)*1.5; if(on) orMove(e,{x,z},Math.atan2(WKQ.x-x,WKQ.z-z),'sit'); else orMove(e,WKQ,f,'quern'); e.root.position.copy(e.pos); if(!on){ if(WK.q.quern===2&&dP(WKQ)<1.2) orStand(x,z,Math.atan2(WKQ.x-x,WKQ.z-z)); wkNoSeat(e); } }
/* a cushion does not stay behind when the one who sat on it is on their feet again */
function wkNoSeat(e){ if(e.seatI===undefined) return; const z=new T3.Matrix4().makeScale(0,0,0); for(const q of [SEATS.c,SEATS.m]){ q.setMatrixAt(e.seatI,z); q.instanceMatrix.needsUpdate=true; } e.seatAt=null; }
/* the elder: after the reaping comes the threshing */
{ const _e=seloElder; seloElder=function(){ const e=SL.elder, N='Старійшина орачів'; if(!wkCan()||!seloDone()||wkDone('thresh')||seloReady()){ _e(); return; }
    if(!WK.q.thresh){ speak(e,[[N,LINE('work.elder.01'),4.2],['Аргіс',LINE('work.arhis.01'),2.2]],()=>wkAsk(e,N,LINE('work.elder.02'),LINE('work.arhis.02'),'Обмолотити два снопи й провіяти зерно','thresh',LINE('work.elder.03'),'Візьми сніп із копиці біля току')); return; }
    if(WK.n.thresh>=3) wkEnd('thresh',e,[[N,LINE('work.elder.04'),4.4]]); else speak(e,[[N,LINE('work.elder.05'),3]],()=>toast(wkLeft('thresh'))); }; SL.elder.quest=()=>seloElder(); }
WKE.quern.quest=()=>{ const e=WKE.quern, N='Стара Мілка'; if(!wkCan()||wkDone('quern')){ startTalk(e); return; }
  if(!WK.q.quern) speak(e,[[N,LINE('work.milka.01'),4],['Аргіс',LINE('work.arhis.03'),2.4]],()=>wkAsk(e,N,LINE('work.milka.02'),LINE('work.arhis.04'),'Змолоти три жмені зерна','quern',LINE('work.milka.03'),'Сядь до каменя й тримай '+(isTouch?'кнопку дії':'E')));
  else if(WK.n.quern>=3) wkEnd('quern',e,[[N,LINE('work.milka.04'),4.2]],()=>fade(()=>wkMilka(false))); else speak(e,[[N,LINE('work.milka.05'),3]]); };
{ const _b=seloBaker; seloBaker=function(){ const e=SL.baker, N='Пекарка'; if(!wkCan()||wkDone('water')||WK.q.water!==1&&SL.bread!==BAG.day){ _b(); return; }
    if(!WK.q.water) speak(e,[[N,LINE('work.baker.01'),4],['Аргіс',LINE('work.arhis.05'),2.2]],()=>wkAsk(e,N,LINE('work.baker.02'),LINE('work.arhis.06'),'Принести повний глек і не розхлюпати','water',LINE('work.baker.03'),'Глек стоїть за великою брамою, на стежці до ріки'));
    else if(WK.car==='water'){ const l=WK.level; wkDrop(); WK.m.set.visible=true; noise(0.4,900,300,0.6,0.1); wkEnd('water',e,[[N,l>0.8?LINE('work.baker.04'):l>0.4?LINE('work.baker.05'):LINE('work.baker.06'),4]]); }
    else speak(e,[[N,LINE('work.baker.07'),3]]); }; SL.baker.quest=()=>seloBaker(); }
WKE.wall.quest=()=>{ const e=WKE.wall, N='Дід Борич'; if(!wkCan()||wkDone('wall')){ startTalk(e); return; }
  if(!WK.q.wall) speak(e,[[N,LINE('work.borych.01'),4.4],['Аргіс',LINE('work.arhis.07'),2.4],[N,LINE('work.borych.02'),3.6]],()=>wkAsk(e,N,LINE('work.borych.03'),LINE('work.arhis.08'),'Вирівняти й закріпити три палі у валу','wall',LINE('work.borych.04'),'Три хиткі палі стоять за хатою, під самим частоколом'));
  else if(WK.n.wall>=3) wkEnd('wall',e,[[N,LINE('work.borych.05'),4.4],['Аргіс',LINE('work.arhis.09'),2.8]]); else speak(e,[[N,LINE('work.borych.06'),3]],()=>toast(wkLeft('wall'))); };
WKE.oxen.quest=()=>{ const e=WKE.oxen, N='Малий орач'; if(!wkCan()||wkDone('oxen')){ startTalk(e); return; }
  if(!WK.q.oxen) speak(e,[[N,LINE('work.kid.01'),3.4],['Аргіс',LINE('work.arhis.10'),2.2]],()=>wkAsk(e,N,LINE('work.kid.02'),LINE('work.arhis.11'),'Принести волам оберемок соломи','oxen',LINE('work.kid.03'),'Скирта біля комори, воли за огорожею коло брами'));
  else if(WK.n.oxen>=1) wkEnd('oxen',e,[[N,LINE('work.kid.04'),3.4],['Аргіс',LINE('work.arhis.12'),2.8]]); else speak(e,[[N,LINE('work.kid.05'),2.8]]); };
const wkLeft=k=>k==='thresh'?(WK.n.thresh<2?'Обмолочено снопів: '+WK.n.thresh+' з 2':WK.n.thresh<3?'Лишилося провіяти зерно':'Усе готово: повернися до старійшини'):k==='wall'?(WK.n.wall<3?'Закріплено паль: '+WK.n.wall+' з 3':'Палі стоять: скажи дідові'):'';
{ const _l=seloLada; seloLada=function(){ if(wkCan()&&wkCount()>=3&&!DEEDS.hands&&SL.met&&!WK.car){ const e=SL.lada; speak(e,[['Лада',LINE('work.lada.01'),3.4],['Аргіс',LINE('work.arhis.13'),1.8]],wkEvening); return; } _l(); }; SL.lada.quest=()=>seloLada(); }
{ const _q=questOpen; questOpen=function(e){ if(!e.selo||!wkCan()) return _q(e); const W=(k,n)=>!wkDone(k)&&(!WK.q[k]||WK.q[k]===1&&WK.n[k]>=n);
    if(e===SL.elder) return _q(e)||seloDone()&&W('thresh',3); if(e===WKE.quern) return W('quern',3); if(e===WKE.wall) return W('wall',3); if(e===WKE.oxen) return W('oxen',1); if(e===SL.baker) return !wkDone('water')&&(!WK.q.water||WK.car==='water'); if(e===SL.lada) return wkCount()>=3&&!DEEDS.hands; return _q(e); }; }

/* ---------- the work itself ---------- */
function wkTake(k){ WK.car=k; WK.level=1; if(P.sneak) setSneak(false); clipOn(P.h,'PickUp',{ts:cd('PickUp')/0.9,dur:0.9,fade:0.1}); noise(0.18,1400,600,0.7,0.08); if(k==='water') WK.m.jar.visible=false; }
function wkDrop(back){ if(back&&WK.car==='water') WK.m.jar.visible=true; WK.car=null; }
const wkHold={quern:'Молоти зерно',beat:'Молотити сніп',wind:'Віяти зерно',wall:'Утрамбувати землю біля палі'};
{ const _i=FEAT.inter; FEAT.inter=function(list){ _i(list); if(!wkCan()||P.mounted||D.on||G.duelOn||G.cine||G.talk||SCN.on||WK.sit||BOR.busy) return; const Q=WK.q, N=WK.n;
    /* one hand is taken: with a load on the shoulder nobody reaps or digs */
    if(WK.car){ for(let i=list.length-1;i>=0;i--) if(!/^Говорити/.test(list[i].label)) list.splice(i,1); }
    if(Q.thresh===1&&N.thresh<3){ if(N.thresh<2&&!WK.lay&&!WK.car&&dP(WP.shock)<2.6) list.push({x:WP.shock.x,z:WP.shock.z,r:2.6,label:'Узяти сніп',hold:0.4,go:()=>{ wkTake('sheaf'); toast('Неси на тік'); }});
      if(WK.car==='sheaf'&&dP(WP.beat)<2.6) list.push({x:WP.beat.x,z:WP.beat.z,r:2.6,label:'Розкласти сніп на току',go:()=>{ wkDrop(); WK.lay=1; WK.m.lay.visible=true; WK.m.lay.scale.set(1,1,1); clipOn(P.h,'PickUp',{ts:cd('PickUp')/0.9,dur:0.9,fade:0.1}); }});
      if(WK.lay&&dP(WP.beat)<2.4) list.push({x:WP.beat.x,z:WP.beat.z,r:2.4,label:wkHold.beat,hold:4.4,go:()=>{ WK.lay=0; WK.m.lay.visible=false; N.thresh++; WK.m.heap.visible=true; WK.m.heap.scale.setScalar(0.6+0.25*N.thresh); toast(wkLeft('thresh')); if(N.thresh===1) bark('Старійшина орачів',LINE('work.elder.06'),3); }});
      if(N.thresh===2&&dP(WP.heap)<2.4) list.push({x:WP.heap.x,z:WP.heap.z,r:2.4,label:wkHold.wind,hold:3.6,go:()=>{ N.thresh=3; toast(wkLeft('thresh')); }}); }
    if(Q.quern===1&&N.quern<3&&!WK.car&&dP(WKQ)<2.4){ for(let i=list.length-1;i>=0;i--) if(/стара мілка/.test(list[i].label)) list.splice(i,1); } /* she sits close by, and the work comes first */
    if(Q.quern===1&&N.quern<3&&!WK.car&&dP(WKQ)<2.4) list.push({x:WKQ.x,z:WKQ.z,r:2.4,label:wkHold.quern,hold:3.2,go:()=>{ N.quern++; WK.m.flour.visible=true; WK.m.flour.scale.setScalar(0.5+0.25*N.quern); toast(N.quern<3?'Змелено жмень: '+N.quern+' з 3':'Борошно готове: скажи Мілці'); if(N.quern===1) bark('Стара Мілка',LINE('work.milka.06'),3); }});
    if(Q.water===1&&!WK.car&&dP(WP.jar)<2.3) list.push({x:WP.jar.x,z:WP.jar.z,r:2.3,label:'Узяти повний глек',hold:0.5,go:()=>{ wkTake('water'); toast('Неси кроком: на бігу вода розхлюпується'); }});
    if(Q.wall===1&&!WK.car) for(const s of WK.st) if(!s.done&&dP(s.at)<1.7) list.push({x:s.x,z:s.z,r:2.2,label:wkHold.wall,hold:4.2,go:()=>{ s.done=true; s.k=1; N.wall++; wkStakes(); toast(wkLeft('wall')); if(N.wall===2) bark('Дід Борич',LINE('work.borych.07'),3); }});
    if(Q.oxen===1&&N.oxen<1){ if(!WK.car&&dP(WP.hay)<2.6) list.push({x:WP.hay.x,z:WP.hay.z,r:2.6,label:'Набрати оберемок соломи',hold:0.8,go:()=>{ wkTake('hay'); toast('Неси волам, до огорожі біля брами'); }});
      if(WK.car==='hay'&&dP(WP.rail)<2.4) list.push({x:WP.rail.x,z:WP.rail.z,r:2.4,label:'Покласти волам',hold:0.6,go:()=>{ wkDrop(); N.oxen=1; WK.m.fed.visible=true; clipOn(P.h,'PickUp',{ts:cd('PickUp')/0.9,dur:0.9,fade:0.1}); toast('Воли їдять: скажи малому'); }}); } }; }
{ const _s=FEAT.sideMarks; FEAT.sideMarks=function(list){ _s(list); if(!wkCan()||SCN.on||WK.sit) return; const Q=WK.q, N=WK.n, put=(p,label,h)=>list.push({x:p.x,z:p.z,label,h:h||1.3});
    if(Q.thresh===1){ if(N.thresh>=3) put(SL.elder.pos,'Старійшина орачів',2.3); else if(N.thresh===2) put(WP.heap,'Провіяти зерно',1); else if(WK.lay||WK.car==='sheaf') put(WP.beat,'Тік',1.2); else if(!WK.car) put(WP.shock,'Снопи'); }
    if(Q.quern===1) put(N.quern>=3?WKE.quern.pos:WKQ,N.quern>=3?'Стара Мілка':'Камінь для зерна',N.quern>=3?2.2:0.9);
    if(Q.water===1&&(!WK.car||WK.car==='water')) WK.car?put(SL.baker.pos,'Пекарка',2.3):put(WP.jar,'Глек з водою',1);
    if(Q.wall===1){ if(N.wall>=3) put(WKE.wall.pos,'Дід Борич',2.2); else for(const s of WK.st) if(!s.done) put(s,'Хитка паля',2.6); }
    if(Q.oxen===1){ if(N.oxen) put(WKE.oxen.pos,'Малий орач',1.7); else if(WK.car==='hay') put(WP.rail,'Воли',2); else if(!WK.car) put(WP.hay,'Скирта',2.6); } }; }
function wkStakes(){ for(const s of WK.st){ const lean=0.24*(1-s.k); s.g.position.y=s.y+0.12-0.1*s.k+(s.b||0)*0.4; s.g.rotation.set(0,s.ang,0,'YXZ'); s.g.rotateX(-lean); s.c.scale.set(1,1-0.55*s.k,1); } } wkStakes();
/* the pose: whole-body clips made for the craftsmen of the camp, only the tool is another one */
const WKC={'Молоти зерно':['C_Quern',1.5,WKQ],'Молотити сніп':['C_Chop',1.25,null,'stick'],'Утрамбувати землю біля палі':['C_Chop',1.4,null,'maul'],'Віяти зерно':['C_Stir',1.8]};
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); const dt=Math.min(real,0.05), M=WK.m; if(!inLand(P.pos.x)){ if(WK.car) wkDrop(true); return; } wkAir(dt);
    if(!WK.told&&SL.q===2&&seloDone()&&!G.talk&&!sayDone&&G.state==='play'&&wkCan()&&(WK.wait=(WK.wait||0)+dt)>5){ WK.told=true; if(!wkCount()) toast('У дворі є ще робота: підійди до тих, над ким знак'); }
    if(WK.car&&(P.mounted||P.dead||!wkCan()||SCN.on)) { const k=WK.car; wkDrop(true); if(P.mounted) toast(k==='water'?'Глек лишився на стежці':'З ношею в сідло не сядеш'); }
    M.sheaf.visible=WK.car==='sheaf'; M.hay.visible=WK.car==='hay'; M.jug.visible=WK.car==='water';
    const on=actHeld&&G.state==='play'&&!P.mounted&&P.speed<0.6&&curAct&&!WK.sit&&!SCN.on&&wkCan()?WKC[curAct.label]:null;
    WK.clip=on?on[0]:null; if(on){ const was=WK.ph; WK.ph=(WK.ph+dt/on[1])%1; P.speed=0;
      const T=on[2]||(curAct.label===wkHold.beat?WP.beat:null), tgt=curAct.label===wkHold.beat?WP.lay:curAct.label===wkHold.wall?curAct:curAct.label===wkHold.wind?WP.heap:null; let st=null; if(curAct.label===wkHold.wall) st=WK.st.find(s=>s.x===curAct.x&&s.z===curAct.z); const at=st?st.at:T;
      if(at){ P.pos.x=lerp(P.pos.x,at.x,Math.min(1,dt*6)); P.pos.z=lerp(P.pos.z,at.z,Math.min(1,dt*6)); } P.heading=turnTo(P.heading,on[2]?on[2].f:Math.atan2(tgt.x-P.pos.x,tgt.z-P.pos.z),7*dt);
      const hit=on[0]==='C_Chop'?0.63:0.5; if(was<hit&&WK.ph>=hit){ if(curAct.label===wkHold.beat){ noise(0.13,700,260,0.8,0.12); wkChaff(WP.lay.x,SL.y+0.12,WP.lay.z,9); M.lay.scale.y=Math.max(0.35,M.lay.scale.y-0.2); M.lay.scale.x=Math.min(1.9,M.lay.scale.x+0.24); } else if(st){ noise(0.16,320,120,0.9,0.2); st.k=Math.min(1,st.k+0.34); st.b=0.03; wkStakes(); } else if(curAct.label===wkHold.wind) { noise(0.3,2600,1500,0.5,0.05); wkChaff(WP.heap.x,SL.y+0.7,WP.heap.z,16,1.9); } else noise(0.5,1500,700,0.5,0.05); } }
    M.stick.visible=!!on&&on[3]==='stick'; M.maul.visible=!!on&&on[3]==='maul';
    /* winnowing: a shallow basket thrown up from below, the wind takes the chaff */
    M.tray.visible=!!on&&on[0]==='C_Stir'; if(M.tray.visible){ const u=Math.pow(Math.max(0,Math.sin(WK.ph*TAU-Math.PI/2)),2), R=P.h.root; R.updateMatrixWorld(true); const h=1.0+0.24*u, L=x=>R.localToWorld(new V(x,h,0.44)); osHand(P.h,'L',L(0.235),{out:0.5}); osHand(P.h,'R',L(-0.235),{out:0.5}); M.tray.position.copy(L(0)); M.tray.position.y-=0.05; M.tray.rotation.set(-0.25*u,P.heading,0,'YXZ'); }
    /* the upper stone goes with the hands of the one who grinds */
    { const T=SL.stone, c=(on&&on[0]==='C_Quern'?P.h:WKE.quern.h).clip; if(T&&c&&c.name==='C_Quern'){ const d=-0.13+0.25*(0.5-0.5*Math.cos(c.at*TAU)); T.o.position.set(T.x+Math.sin(T.f)*d,T.y,T.z+Math.cos(T.f)*d); T.o.rotation.set(0,T.f,0); T.o.rotateX(d*0.8); } }
    if(WK.st) for(const s of WK.st) if(s.b>0){ s.b=Math.max(0,s.b-dt*0.3); wkStakes(); }
    if(!on&&WK.q.wall===1) for(const s of WK.st) if(!s.done&&s.k>0){ s.k=Math.max(0,s.k-dt*0.25); wkStakes(); }
    if(WK.car&&!SCN.on){ const R=P.h.root; R.updateMatrixWorld(true); osHand(P.h,'L',R.localToWorld(new V(WK.car==='water'?0.24:0.34,WK.car==='water'?1.62:WK.car==='hay'?1.44:1.4,0.2)),{out:0.5});
      if(WK.car==='water'){ const v=P.speed; if(v>3.6||P.jumpT>0||P.vy>1){ WK.level=Math.max(0.1,WK.level-dt*0.085*(v/4)); if((WK.say-=dt)<=0){ WK.say=1.4; splash({x:P.pos.x,y:P.pos.y,z:P.pos.z},2); } } mini('Води в глеку',WK.level,null,v>3.6?'Розхлюпується: іди кроком':'','#6fa8c8'); WK.mi=true; } }
    if(WK.mi&&WK.car!=='water'){ WK.mi=false; miniOff(); } }; }
/* what was done stays done after a load */
function wkLook(){ const M=WK.m; for(const s of WK.st) if(wkDone('wall')){ s.done=true; s.k=1; } wkStakes(); M.heap.visible=wkDone('thresh'); M.flour.visible=wkDone('quern'); M.set.visible=wkDone('water'); M.fed.visible=wkDone('oxen'); }
{ const _a=applySave; applySave=function(s){ if(WK.q.quern===1) wkMilka(false); WK.q={}; WK.n={}; WK.car=null; WK.lay=0; WK.m.lay.visible=WK.m.jar.visible=false; for(const q of WK.st){ q.done=false; q.k=0; } _a(s); wkLook(); }; }

/* ---------- the evening by the oven ---------- */
function wkEvening(){ if(BOR.busy) return; BOR.busy=true; fade(()=>{ BOR.busy=false; const o=SL.oven, me=sOut(o,-1.9,2.3), la=sOut(o,0.2,2.7), di=sOut(o,-3.3,3.6), T0=G.dayT, keep=[SL.lada,WKE.wall].map(e=>[e,e.pos.clone(),e.facing,e.baseFacing,e.jobFace,e.job]);
    orTime(0.7); const mo=sOut(o,0.1,0.9), f=Math.atan2(mo.x-me.x,mo.z-me.z)-0.15; WK.m.mat.position.set(me.x+Math.sin(f)*0.1,SL.y+0.012,me.z+Math.cos(f)*0.1); WK.m.mat.rotation.y=f; WK.m.mat.visible=true; orStand(me.x,me.z,f); WK.sit=true; const face=(p)=>Math.atan2(me.x-p.x,me.z-p.z); orMove(SL.lada,la,face(la),'sit'); orMove(WKE.wall,di,face(di)-0.2,'sit'); SL.lada.asleep=WKE.wall.asleep=false;
    const X=(a,h,b)=>{ const p=sOut(o,a,b); return [p.x,h,p.z]; }, A='Аргіс', L='Лада', D0='Дід Борич';
    playScene([
      {d:6.6,p:[X(3.4,1.9,6.6),X(2.7,1.7,5.9)],l:[X(-1.3,0.7,2.2),X(-1.4,0.7,2.3)],say:[['Літопис',LINE('work.litopys.01'),5.8]]},
      {d:7.4,p:[X(0.5,1.0,4.1),X(0.35,1.0,3.95)],l:[X(-1.9,0.86,2.3),X(-1.9,0.86,2.3)],say:[[L,LINE('work.lada.02'),2.6],[A,LINE('work.arhis.14'),2.2],[L,LINE('work.lada.03'),1.4]]},
      {d:8.4,p:[X(-0.9,0.98,3.5),X(-1.0,0.98,3.4)],l:[X(-1.9,0.9,2.3),X(-1.9,0.9,2.3)],say:[[A,LINE('work.arhis.15'),7.4]]},
      {d:8.6,p:[X(-3.7,1.1,1.0),X(-3.5,1.1,1.1)],l:[X(-3.3,0.85,3.6),X(-3.3,0.85,3.6)],say:[[D0,LINE('work.borych.08'),2.6],[A,LINE('work.arhis.16'),1.9],[D0,LINE('work.borych.09'),2.6]]},
      {d:6.4,p:[X(-4.4,1.5,0.6),X(-5.4,2.5,0.2)],l:[X(-1.4,0.8,2.5),X(-1.4,0.9,2.5)],say:[[L,LINE('work.lada.04'),2.8],[A,LINE('work.arhis.17'),2.6]]}
    ],()=>{ BOR.busy=true; fade(()=>{ BOR.busy=false; WK.sit=false; if(P.h.clip&&P.h.clip.wks) P.h.clip=null; for(const [e,p,a,b,j,job] of keep){ e.pos.copy(p); e.root.position.copy(p); e.facing=a; e.baseFacing=b; e.jobFace=j; e.job=job; if(job!=='sit') wkNoSeat(e); } WK.m.mat.visible=false; deed('hands','yes'); orTime(T0); addWill(6,'вечір серед орачів'); bagAdd('bread',2); const q=sOut(o,-1.5,3.4); orStand(q.x,q.z,o.f); G.checkpoint={x:q.x,z:q.z}; banner('Руки пам\'ятають','Хліб із твого зерна й твого борошна',4.5); ST.obj=''; }); }); }); }
{ const _ip=FEAT.idlePose; FEAT.idlePose=function(h,p){ _ip(h,p); if(h!==P.h) return; if(WK.clip){ if(!h.clip||!h.clip.wk||h.clip.name!==WK.clip) h.clip={name:WK.clip,t:0,ts:1,dur:1e9,hold:true,fade:0.25,at:0,wk:true}; h.clip.at=Math.min(0.999,WK.ph); for(const k in p) if(typeof p[k]==='number') p[k]=0; return; } if(h.clip&&h.clip.wk) h.clip=null; if(WK.sit){ if(!h.clip||!h.clip.wks) h.clip={name:'C_SitWarm',t:0,ts:1,dur:1e9,hold:true,fade:0.2,at:0.2,wks:true}; h.clip.at=0.2+0.13*Math.sin(G.clock*0.4); } else if(h.clip&&h.clip.wks) h.clip=null; }; }
{ const _t=todTargetForPhase; todTargetForPhase=function(){ return WK.sit?0.7:_t(); }; }

/* ---------- it comes back at the end ---------- */
{ const _s=avSow; avSow=function(){ _s(); if(DEEDS.hands&&AVS.cast===3) bark('Аргіс',LINE('work.arhis.18'),3.4); }; }
{ const _lg=FEAT.legacy; FEAT.legacy=function(L){ _lg(L); const n=wkCount(); if(DEEDS.hands) L.push('Ще до війни Аргіс працював у дворі орачів, і одного вечора йому не хотілося їхати.'); else if(n) L.push('Аргіс допоміг орачам у дворі, поки чекав на своїх.'); }; }
CODEX.push({id:'threshing',t:'Від снопа до хліба',s:'Лісостепові поселення скіфського часу',x:'Снопи розкладали на твердому глиняному току й вибивали зерно палицями або ганяли по ньому худобу. Потім зерно підкидали: вітер відносив полову, а важке падало назад. Мололи на зернотерці: пласкому камені, по якому руками сунули другий, менший. На борошно для однієї родини йшла добра частина дня.'});
