/* =====================================================================================================
   89. STEALTH IN THE MISSIONS THAT WERE ALREADY THERE. No new chapters: only the places where a man would hide anyway.
   2.4 the road to the train: the Persian scouts really look (they used to notice at 46 metres whatever he did); lie in the grass and they ride by.
       The hill of the look-out is climbed on foot (16-objectives). The silent night stands first among the plans (45), a guard keeps the well,
       and some of the spearmen walk a beat.
   3.2 the patrol by the pits (67f): the wall is not the only shelter, a man low in the grass is not seen either.
   1.2 the saigas (17): a creeping man comes twice as near.
   The forest, the city of hides, the horses and the starless night live by the same rules through 86-stealth.js.
   ===================================================================================================== */
const SM={well:null,beat:false,near:false,held:false,told:false};
/* two riders in open steppe: a horseman is seen from far away, a man lying low only when they are almost upon him */
function dozorSees(e,dt){ const d=dP(e.pos); if(d>75){ e.aw=0; return false; } SH.look=G.clock+0.5; const mates=G.squad.some(m=>m.mode==='follow'&&!m.dead&&_shd(m.pos,e.pos)<44); if(mates){ e.aw=clamp((e.aw||0)+dt*0.55,0,1); SH.eyes.add(e); return e.aw>=1; } return shEye(e,dt,{R:33,k:0.9})>=1; }
function orEyes(dt){ SH.look=G.clock+0.5; for(const e of OR.riders) if(!e.dead&&shEye(e,dt,{R:44,k:0.9})>=1) OR.seen=true; }
function smTick(dt){
  if(G.phase==='scout'&&!J.dozorDone&&!J.dozorWarn){ const L=dozor.filter(e=>!e.dead), d=L.reduce((m,e)=>Math.min(m,dP(e.pos)),999);
    if(d<95&&J.dozorSeen&&!SM.told&&!sayDone){ SM.told=true; toast('Злізь з коня й пригнися в траві: загін чекатиме, а дозор проїде повз'); }
    if(!P.mounted&&P.sneak&&d<110&&!SM.held){ SM.held=true; setOrder('wait',true); }
    if(d<48) SM.near=true; if(SM.held&&(P.mounted||d>125)){ SM.held=false; setOrder('follow',true); } }
  else if(SM.held){ SM.held=false; if(G.phase==='scout') setOrder('follow',true); }
  if(!stealth()){ if(SM.well&&G.phase!=='raid'){ if(ents.includes(SM.well)) removeEnt(SM.well); SM.well=null; } return; }
  if(!SM.beat){ SM.beat=true; let n=0; for(const e of ents) if(e.kind==='spear'&&e.camp&&!e.dead&&n++%3===0){ const f=e.facing+Math.PI/2, x=e.pos.x, z=e.pos.z, W=[]; for(const s of [-7,7]){ const q={x:x+Math.sin(f)*s,z:z+Math.cos(f)*s}; if(!obstacles.some(o=>Math.hypot(o.x-q.x,o.z-q.z)<o.r+0.7)) W.push(q); } if(W.length) e.wps=W.length>1?W:[{x,z},W[0]]; e.wi=0; } }
  if(!SM.well&&!G.well){ const a={x:WELL.x+4.5,z:WELL.z+3.5}, e=mkEnt('sentry',a.x,a.z,0.4,{hostile:true,hp:20,camp:true,look:Object.assign({},PERS_LOOK,{tunic:'#4d6a3a',hat:'wrap',hatC:'#d6c39a'})}); e.state='patrol'; e.wps=[a,{x:WELL.x-5,z:WELL.z+4},{x:WELL.x-3,z:WELL.z-5}]; e.wi=1; const t=torch(); e.h.handL.add(t); e.torch=t; SM.well=e; } }
/* in the dead of night nobody holds a duel: the ring by the well, Arshama and the onlookers are there only by day */
function smRing(){ const on=PLAN.k===1&&G.phase==='raid', c=DUELS.persian, e=c.foe; if(!on&&!SM.dark) return; SM.dark=on; if(e&&!e.dead){ e.root.visible=!on; if(on) e.called=true; else e.called=false; } for(const m of c.spect||[]) if(ents.includes(m)) m.root.visible=!on; if(c.ring) c.ring.visible=!on; }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); smRing(); if(G.state==='play'&&!NET.on&&!SCN.on) smTick(Math.min(real,0.05)); }; }
/* stones and earth going down the well are heard */
{ const _f=fillWell; fillWell=function(){ const q=stealth(); _f(); if(q) shNoise(WELL.x,WELL.z,15,0.7,null); }; }
{ const _s=scoutReveal; scoutReveal=function(){ if(SM.near&&!G.warned&&!J.dozorWarn&&!J.dozorDone){ J.dozorSly=true; J.dozorDone=true; for(const e of dozor) if(!e.dead) removeEnt(e); addWill(8,'пропустив дозор повз себе'); } _s(); }; }
{ const _i=FEAT.inter; FEAT.inter=function(list){ _i(list); if(SM.dark) for(let i=list.length-1;i>=0;i--) if(/двобій|виклик Аршамі/.test(list[i].label)) list.splice(i,1); const e=SM.well; if(e&&!e.dead&&stealth()&&!P.mounted&&!SH.act&&!SH.haul&&_shd(e.pos,P.pos)<2.5&&shBehind(e)&&!list.some(q=>q.label==='Тихо зняти вартового')) list.push({x:e.pos.x,z:e.pos.z,r:2.5,label:'Тихо зняти вартового',go:()=>shSeize(e)}); }; }
{ const _m=FEAT.sideMarks; FEAT.sideMarks=function(list){ _m(list); if(SM.dark) for(let i=list.length-1;i>=0;i--) if(list[i].label==='Коло двобою') list.splice(i,1); }; }
{ const _g=tgTick; tgTick=function(){ _g(); tgWant('dozor',G.phase==='scout'&&dP(DOZOR)<190,()=>tgRing(DOZOR,[[-46,9,4],[-30,-9,3.6],[-14,10,3.8],[2,-10,3.6],[16,17,4],[34,-3,3.6],[-22,26,4],[6,34,3.8],[-34,-30,3.8],[-12,-34,3.6]]));
    tgWant('saiga',G.phase==='camp'&&dP(SAIGA)<160,()=>tgRing(SAIGA,[[-20,-8,3.4],[-9,17,3.2],[12,-19,3.4],[21,9,3.2],[-31,14,3.4],[3,31,3.2]]));
    if(SM.well) tgWant('well',G.phase==='raid',()=>tgRing(WELL,[[-9,7,2.8],[8,9,2.6],[3,-9,2.4],[-12,-5,2.6]])); }; }
{ const _l=FEAT.legacy; FEAT.legacy=function(L){ _l(L); if(!J.dozorSly) return; const i=L.indexOf('Перський дозор не повернувся до своїх.'); if(i>=0) L[i]='Перський дозор проїхав повз Аргіса й нічого не помітив.'; }; }
