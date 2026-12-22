/* =====================================================================================================
   FEET ON THE GROUND: the sand of a duelling ground lies a little above the earth, and a fighter with bent knees
   used to sink into both. The soles (a few vertices of the skin) are measured after the pose and the figure is lifted.
   KEEPERS ARE EASY TO FIND: the people Argis can talk to in his own words carry a speech mark at all times.
   ===================================================================================================== */
const SAND_H=0.078, SOLES=new WeakMap(), _sv=new V();
function solesOf(h){ let r=SOLES.get(h); if(r&&r.every(q=>q[0].geometry===q[2])) return r; /* the body is dressed anew: other vertices */ r=[]; let lo=1e9; const all=[];
  h.root.traverse(o=>{ if(!o.isSkinnedMesh) return; const p=o.geometry.attributes.position; o.geometry.computeBoundingBox(); for(let i=0;i<p.count;i++){ _sv.fromBufferAttribute(p,i).applyMatrix4(o.bindMatrix); all.push([o,i,_sv.x,_sv.y,_sv.z]); if(_sv.y<lo) lo=_sv.y; } });
  let hi=-1e9; for(const a of all) if(a[3]>hi) hi=a[3]; const band=(hi-lo)*0.022, low=all.filter(a=>a[3]<lo+band);
  /* the extremes of each foot: toe, heel and both edges */
  for(const s of [-1,1]){ const f=low.filter(a=>a[2]*s>0); if(!f.length) continue; for(const [ax,sg] of [[4,1],[4,-1],[2,1],[2,-1],[3,-1]]){ let b=f[0]; for(const a of f) if(a[ax]*sg>b[ax]*sg) b=a; if(!r.some(q=>q[0]===b[0]&&q[1]===b[1])) r.push([b[0],b[1],b[0].geometry]); } }
  SOLES.set(h,r); return r; }
function onArena(x,z){ for(const k in DUELS){ const A=DUELS[k].arena; if(A&&DUELS[k].ring&&Math.hypot(x-A.x,z-A.z)<A.R+0.35) return true; } return false; }
function plantFeet(h,pos){ if(!h||!h.skel||!h.root.visible||!h.root.parent) return; const S=solesOf(h); if(!S.length) return; h.root.updateMatrixWorld(true);
  let lo=1e9; for(const [m,i] of S){ if(!m.visible) continue; m.getVertexPosition(i,_sv); _sv.applyMatrix4(m.matrixWorld); if(_sv.y<lo) lo=_sv.y; } if(lo>1e8) return;
  const sand=onArena(pos.x,pos.z)?SAND_H:0, was=h.root.position.y-pos.y, need=clamp(floorAt(pos.x,pos.z)+sand+0.005-lo+was,0,0.5); h.root.position.y=pos.y+need; }
function feetTick(){ if(G.state==='title'||G.state==='win') return; if(!P.mounted&&!P.h.riding) plantFeet(P.h,P.pos);
  for(const k in DUELS){ const e=DUELS[k].foe; if(e&&!e.dead&&ents.includes(e)&&dP(e.pos)<22) plantFeet(e.h,e.pos); } if(D.pair) for(const e of D.pair) if(!e.dead&&e!==D.foe) plantFeet(e.h,e.pos); }

/* ---------- speech marks over the keepers ---------- */
{ const st=document.createElement('style'); st.textContent='.talkmk{position:absolute;transform:translate(-50%,-100%);display:grid;justify-items:center;gap:3px;pointer-events:none;font:700 13px/1.1 var(--body);color:#dff1ff;text-shadow:0 1px 3px #000,0 0 6px #000;white-space:nowrap}.talkmk i{font:800 15px/1 var(--body);background:#9fd4ff;color:#10202c;border-radius:9px 9px 9px 2px;padding:3px 8px 4px;text-shadow:none;box-shadow:0 1px 6px rgba(0,0,0,.6)}.talkmk[hidden]{display:none}.qmark.lore-q{display:none}'; document.head.appendChild(st); }
const TALKMK=KEEPERS.map(()=>{ const d=document.createElement('div'); d.className='talkmk'; d.innerHTML='<i>…</i><span></span>'; d.hidden=true; fxLayer.appendChild(d); return d; });
function talkMarks(){ for(const u of sideUI) if(!u.mk.hidden&&/^Клеон/.test(u.mk.lastChild.textContent)) u.mk.hidden=true;   /* the speech mark already names him */
  const play=G.state==='play'&&!G.talk&&!G.cine&&!G.duelOn&&!G.night;
  KEEPERS.forEach((K,i)=>{ const m=TALKMK[i], e=K.e, known=!K.secret||LORE.seen[K.id]; let on=!!(play&&e&&e.root.visible); const d=on?dP(e.pos):0;
    if(on&&d>(known?95:26)) on=false;
    if(on){ const s=toScreen(e.pos.x,e.pos.y+(e.job==='sit'?2.0:2.5),e.pos.z); on=s.z<1&&Math.abs(s.nx)<1&&Math.abs(s.ny)<1; if(on){ m.style.left=s.x+'px'; m.style.top=s.y+'px'; setT(m.firstChild,known?'Аа…':'?'); setT(m.lastChild,known?K.short+(d>8?' · '+Math.round(d)+' м':''):''); } }
    m.hidden=!on; }); }
/* until he has been spoken to, the historian is also a side goal with an arrow at the edge of the screen */
let kleonAsked=false;
function kleonGoal(){ const met=LORE.asked['kleon:met']; if(kleonAsked){ if(met===1&&kleonAsked!=='done'){ kleonAsked='done'; setOpt('kleon','done'); } return; }
  if(met||G.phase!=='mount'||G.talk||sayDone||NET.on) return; kleonAsked=true; addOpt('kleon','Клеон біля головного вогнища: запитай його своїми словами'); }
{ const _in=FEAT.inter; FEAT.inter=function(list){ _in(list); for(const it of list) if(it.go&&KEEPERS.some(K=>K.e&&it.x===K.e.pos.x&&it.z===K.e.pos.z)&&!/текстом/.test(it.label)) it.label=it.label.replace('Говорити:','Говорити текстом:'); }; }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); feetTick(); talkMarks(); kleonGoal(); }; }
