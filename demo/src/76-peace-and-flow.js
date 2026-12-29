/* ======================================================================
   76. NO DRAWN BLADES AMONG ONE'S OWN, AND THE SERIES SHOWN TO THE PLAYER
   In the camp and in the ploughmen's village the akinakes stays in its scabbard. It may be drawn only in an arena,
   in a lesson, on the night raid, or when an enemy is really near.
   ====================================================================== */
const PEACE={say:-9};
function peaceHere(){ if(NET.on||D.on||G.duelOn||FIST.on||G.night||TUT.list&&!TUT.done||miniActive()) return ''; const q=P.mounted?HS.pos:P.pos, camp=Math.hypot(q.x-CAMP.x,q.z-CAMP.z)<76, selo=Math.hypot(q.x-SELO.x,q.z-SELO.z)<SELO.R+3; if(!camp&&!selo) return '';
  for(const e of ents) if(e&&e.hostile&&!e.dead&&e.pos&&Math.hypot(e.pos.x-q.x,e.pos.z-q.z)<45) return ''; return camp?'camp':'selo'; }
function peaceNo(bow){ const w=peaceHere(); if(!w) return false; if(G.clock-PEACE.say>3){ PEACE.say=G.clock; floatText(P.pos.x,P.pos.y+2.9,P.pos.z,bow?(w==='camp'?'У таборі не стріляють. Стрільбище за возами, на північному сході':'Серед чужих осель лук лежить у гориті'):w==='camp'?'Серед своїх зброю не виймають':'У чужій оселі меч лишається в піхвах','info'); } P.charging=false; P.atkBuf=0; return true; }
{ const _a=FEAT.atkDown; FEAT.atkDown=function(){ if(G.state==='play'&&!P.dead&&peaceNo()) return; _a(); };
  const _s=strike; strike=function(){ if(peaceNo()) return; _s(); };
  const _r=weaponArt; weaponArt=function(){ if(G.state==='play'&&peaceNo()) return; _r(); };
  /* the bow obeys the same rule: it goes back into the gorytos at the wagons and at the gate of the village */
  const bowIn=()=>{ P.archer=false; if(P.drawing){ P.drawing=false; P.drawT=0; aimLine.visible=false; } if(ui.archerTag) ui.archerTag.hidden=true; };
  const _t=toggleArcher; toggleArcher=function(){ if(G.state==='play'&&!P.dead&&!P.archer&&peaceNo(true)) return; _t(); };
  const _b=bowDown; bowDown=function(){ if(G.state==='play'&&!P.dead&&peaceNo(true)){ if(P.archer) bowIn(); return; } _b(); };
  const _p=FEAT.post; FEAT.post=function(real){ _p(real); if((P.archer||P.drawing)&&G.state==='play'&&!SCN.on&&peaceHere()) bowIn(); if(SHE.armed&&P.strikeT<0&&!SCN.on&&G.state==='play'&&peaceHere()){ SHE.calm+=real*3; } }; }

// ---------- the steps of the running series, small signs over the stance line; in a duel as well as in the ring ----------
const FLOW_SIGN={s:'•',f:'↑',b:'↓',l:'←',r:'→'};
const flowEl=(()=>{ const d=document.createElement('div'); d.id='flowHud'; d.style.cssText='position:fixed;left:50%;bottom:92px;transform:translateX(-50%);pointer-events:none;z-index:6;font:600 15px/1 system-ui,sans-serif;letter-spacing:.42em;color:#f2dfb4;text-shadow:0 1px 3px #000,0 0 8px rgba(0,0,0,.6);opacity:0;transition:opacity .25s'; document.body.appendChild(d); return d; })();
function flowTick(){ const on=(D.on||NET.on)&&G.state==='play'&&!P.dead&&!FIST.on, live=on&&(G.clock-(P.lastStrikeEnd||-9)<0.8||P.strikeT>=0)&&P.steps&&(P.cmb||0)>0; flowEl.style.opacity=live?'0.95':'0'; if(!live) return;
  const len=P.cmbLen||7, n=((P.cmb-1)%len)+1, st=P.steps.slice(-Math.min(n,6)), t=[...st].map(c=>FLOW_SIGN[c]).join('')+'·'.repeat(Math.max(0,Math.min(7,len)-n)); if(flowEl._t!==t){ flowEl._t=t; flowEl.textContent=t; } }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); flowTick(); }; }
