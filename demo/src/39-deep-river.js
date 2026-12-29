/* =====================================================================
   39. A DEEP RIVER: THE FORD IS THE ONLY WAY ACROSS
   The channel is cut ~3 m deep everywhere except the ford. Water deeper
   than DEEP_RIVER is swum (85-swim.js); where swimming is not allowed they
   slide along the edge and get a hint toward the ford. NPCs that stray into
   the channel wade at chest height instead of sinking out of sight.
   ===================================================================== */
const DEEP_RIVER=1.3;
function deepAt(x,z){ return riverVd(x,z)<9 && waterDepth(x,z)>DEEP_RIVER; }
const RIVERX={hintT:0, said:0, markT:0};
{ const _up=updatePlayer;
  updatePlayer=function(dt){
    const ox=P.pos.x, oz=P.pos.z; _up(dt);
    if(P.dead||!deepAt(P.pos.x,P.pos.z)||swimMay()) return;   // the old wall stands only where the story holds him: a fight, a raft, a scene
    if(!deepAt(ox,oz)){
      // slide along the edge: keep whichever axis of the step stays shallow
      if(!deepAt(P.pos.x,oz)) P.pos.z=oz; else if(!deepAt(ox,P.pos.z)) P.pos.x=ox; else { P.pos.x=ox; P.pos.z=oz; }
      P.speed=Math.min(P.speed,P.mounted?3:2);
    } else {
      // spawned or knocked into the channel: carry back to the nearest bank
      if(inDan(P.pos.x)) P.pos.z+=Math.max(4,dt*8); else if(inLand(P.pos.x)) P.pos.x+=Math.max(4,dt*8); else { const s=P.pos.z>riverZ(P.pos.x)?1:-1; P.pos.z+=s*Math.max(4,dt*8); }
    }
    if(P.mounted&&Math.random()<dt*2) splash(P.pos,3);
    if(RIVERX.hintT<=0){
      RIVERX.hintT=6; if(inDan(P.pos.x)){ toast('Істр глибокий. Перейти його можна лише мостом'); return; } if(inLand(P.pos.x)){ toast('Борисфен не має броду. Його переходять на плотах'); return; } RIVERX.markT=12;
      const d=Math.round(Math.abs(P.pos.x-FORD.x)), side=FORD.x<P.pos.x?'на схід':'на захід';
      toast(P.mounted?`Кінь хропе й не йде у вир. Брід ${side}, кроків ${d}.`:`Тут глибоко, течія зіб'є з ніг. Брід ${side}, кроків ${d}.`);
      if(!RIVERX.said++ && G.squad&&G.squad.length) bark('Табіт','Не лізь у вир! Переходимо бродом, там по коліна.',3.6);
    }
  };
}
{ const _post=FEAT.post; FEAT.post=function(real){ _post(real); RIVERX.hintT-=real; RIVERX.markT-=real; }; }
{ const _sm=FEAT.sideMarks; FEAT.sideMarks=function(list){ _sm(list);
    if(RIVERX.markT>0&&!list.some(m=>m.label==='Брід')) list.push({x:FORD.x,z:FORD.z,label:'Брід',h:1}); }; }
{ const _fa=floorAt; floorAt=function(x,z){ const h=_fa(x,z); return riverVd(x,z)<11?Math.max(h,WATER_Y-1.15):h; }; }
