/* ======================================================================
   92. TALKING: the lips say the very words that are written, the face feels them, the eyes meet, the hands speak and rest,
   the one who listens listens too, and the camera looks into the faces instead of over a shoulder
   ====================================================================== */
/* ---------- the words on the lips ---------- */
const LP_V={а:[.36,0,.10],я:[.33,0,.16],о:[.25,.55,0],е:[.23,0,.24],є:[.21,0,.28],и:[.16,0,.20],і:[.10,0,.36],ї:[.11,0,.36],у:[.13,.85,0],ю:[.13,.80,0]};
/* [time, open, round, wide, press]; at a pause the mouth closes. ends: where a breath is taken; hits: the syllables that carry the voice */
function lipsOf(text,dur,voiced){ const T=String(text).toLowerCase(), K=[[0,0,0,0,0]], ends=[], hits=[]; let u=0, loud=1, word=0, hit=false; const mark=/[!]/.test(T)?1.25:/…|\.\.\./.test(T)?0.82:1;
  for(let i=0;i<T.length;i++){ const c=T[i], v=LP_V[c]; if(v){ u+=0.62; const k=mark*(hit?0.86:1); K.push([u,v[0]*k,v[1],v[2],0]); if(!hit&&word>=0&&/[а-яіїєґ'’]{4}/.test(T.slice(Math.max(0,i-1),i+4))){ hits.push(u); hit=true; } u+=0.62; }
    else if(/[мбп]/.test(c)){ u+=0.35; K.push([u,0,0.05,0,0.42]); u+=0.35; } else if(/[вф]/.test(c)){ u+=0.3; K.push([u,0.05,0.12,0,0.16]); u+=0.3; } else if(/[шжчщ]/.test(c)){ u+=0.3; K.push([u,0.09,0.42,0,0]); u+=0.3; }
    else if(/[а-яґ]/.test(c)){ u+=0.28; K.push([u,0.10,0,0.06,0]); u+=0.28; } else if(c===' '){ u+=0.2; word=i; hit=false; }
    else if(/[,;:—–]/.test(c)){ K.push([u+0.5,0.02,0,0,0.04]); ends.push(u+0.4); u+=3; K.push([u,0.02,0,0,0]); } else if(/[.!?…]/.test(c)){ if(/[.!?…]/.test(T[i+1]||'')) continue; K.push([u+0.6,0,0,0,0.08]); ends.push(u+0.5); u+=5.5; K.push([u,0,0,0,0]); } }
  const k=voiced?voiced/Math.max(1,u-5.5):clamp((dur-0.4)/Math.max(1,u),0.042,0.074); for(const q of K) q[0]*=k; return {K,ends:ends.map(q=>q*k),hits:hits.map(q=>q*k),len:u*k,i:0}; }
function lipsAt(L,t,m){ const K=L.K; let i=L.i; if(i>=K.length||K[i][0]>t) i=0; while(i<K.length-1&&K[i+1][0]<=t) i++; L.i=i; if(i>=K.length-1||t<0){ m.open=Math.max(m.open||0,0); return; } const a=K[i], b=K[i+1], s=smooth(a[0],Math.max(a[0]+0.02,b[0]),t); m.open=Math.max(m.open||0,lerp(a[1],b[1],s)); m.round=lerp(a[2],b[2],s); m.smile=(m.smile||0)+lerp(a[3],b[3],s); m.press=(m.press||0)+lerp(a[4],b[4],s); }

/* ---------- what is felt: by the line itself, by the place it is said in, by the words ---------- */
const MD={calm:{},warm:{smile:.34,lid:.06,up:.10},joy:{smile:.66,up:.18,lid:.14},jest:{smile:.46,up:.26,lid:.08},ask:{up:.42},wonder:{up:.75},grief:{worry:.85,sad:.40,lid:.14},grave:{down:.35,worry:.22,press:.18},stern:{down:.62,press:.24},anger:{down:1,press:.30},fear:{worry:.8,up:.55},weary:{worry:.42,lid:.18,sad:.18}};
const MD_LINE=[
  [/^starless\.bort\.(09|1[0-2])|^starless\.sparhapis\.09|^starless\.arhis\.(15|19)|^return\.(zaryna\.0[1-5]|lada\.0[1-3])|^return\.arhis\.(01|04|1[2-4])|^remains\.arhis\.0[78]|^remains\.arshama|^ash\.tabit\.02|^long-road\.maty\.0[34]/,'grief'],
  [/^starless\.bort\.0[67]|^crossing\.bort\.(04|09)|^story\.(arhis\.06|bort\.0[3-5])|^home\.palak\.01|^long-road\.(maty\.0[127]|kolaksai|zhinka-bilia-kazana\.0[46]|arhis\.03)|^remains\.(tabit\.0[34]|arshak\.0[23]|voin\.0[45])|^ploughmen\.kid|^work\.(kid\.04|borych\.0[789]|baker\.04)/,'joy'],
  [/^(home\.(zaryna|sparhapis\.04|bort\.0[1-6]|atei|palak)|return\.(lada\.[1-9]|tur\.0[4-7]|arhis\.(1[01]|15)|arshak)|crossing\.(lada|zaryna|palak)|story\.(zaryna|bort)|long-road\.(slipyi-spivets|arhis\.(05|07|08|10)))/,'warm'],
  [/^ash\.arhis\.(0[2-8]|19)|^ash\.toksaris|^starless\.(arhis|sparhapis|syvokosyi)|^forest\.syvokosyi|^forest\.arhis|^return\.sparhapis/,'grave'],
  [/^ash\.(voin|rozizd)|^starless\.(vartovyi|bort\.08|arhis\.(06|14))|^long-road\.(tabit\.0[126])/,'anger'],
  [/^long-road\.bizhenka\.01|^remains\.pohonych|^crossing\.toksaris\.0[12]/,'fear'],[/^(ash|remains|starless|return|order|steppe)\./,'grave'],[/^work\.arhis\.(14|22|23)|^ploughmen\.arhis\.15/,'weary'],[/^(work|ploughmen|games|camplife|village|camp)\./,'warm']];
const MD_WORD=[[/загину|помер|мертв|смерт|хорон|попіл|втрат|не чекай|прощав|болить|плач|кров/i,'grief'],[/рятуй|боюс|страшн|тікай|горить/i,'fear'],[/вбий|вбити|ворог|зрад|помст|дарі|стій!|до зброї|перси/i,'stern'],[/дякую|радіє|радий|сміх|смієш|співа|гарн|молодець|добрий хліб|додому|синоч|любл|ха!/i,'warm']];
let MD_ID=null;
function moodOf(text){ if(!MD_ID){ MD_ID=new Map(); for(const k in DLG.lines) if(!MD_ID.has(DLG.lines[k])) MD_ID.set(DLG.lines[k],k); } const id=MD_ID.get(text)||''; let n=''; for(const [re,q] of MD_LINE) if(re.test(id)){ n=q; break; } if(!n) for(const [re,q] of MD_WORD) if(re.test(text)){ n=q; break; } const m=Object.assign({},MD[n||'calm']); m.name=n||'calm';
  if(/\?/.test(text)){ if(n!=='anger') m.up=Math.max(m.up||0,n==='grief'?0.2:0.42); m.q=true; } if(/!/.test(text)&&!/^(joy|warm|jest|fear|grief)$/.test(n)) m.down=Math.max(m.down||0,0.5); return m; }

/* ---------- the line that is being said ---------- */
let LIP=null; const LIP0={K:[]};
const saidT=()=>LIP?LIP.dur-sayTimer:0, sayingNow=()=>LIP&&sayTimer>0.02&&SAYING===LIP.who&&saidT()<LIP.len+0.25;
const whoOf=h=>h===P.h?'Аргіс':h.cfg&&h.cfg.who;
function entSaying(who){ if(who==='Аргіс') return P; if(G.talk&&G.talk.e&&(G.talk.e.who===who||whoOf(G.talk.e.h||{})===who)) return G.talk.e; let b=null, d=16; for(const e of ents){ if(e.dead||!e.h||!(e.who===who||whoOf(e.h)===who)) continue; const l=Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z); if(l<d){ d=l; b=e; } } return b; }
function lipSet(who,text){ LIP=lipsOf(text,sayTimer,FEAT.voiceLen(text,who)); LIP.who=who; LIP.dur=sayTimer; LIP.text=text; LIP.mood=moodOf(text); LIP.seed=0; for(let i=0;i<text.length;i++) LIP.seed=(LIP.seed*31+text.charCodeAt(i))%9973; LIP.e=entSaying(who); LIP.n=0; }
{ const _s=sayShow; sayShow=function(who,text,dur){ _s(who,text,dur); lipSet(who,text); }; }
const BABBLE=lipsOf('То я йому й кажу: бери вола, доки не передумав. А він стоїть, мовчить, і тільки люлею ворушить. Ну й що ти з таким зробиш? Поїхали ми далі, аж під вечір дивимось, він за нами йде, і віл із ним.',14);

/* ---------- where the eyes go ---------- */
const _tkQ=new T3.Quaternion(), _tkV=new V(), _tkW=new V();
const headAt=(h,v)=>{ if(h.headH) h.headH.getWorldPosition(v); else v.copy(h.root.position).y+=1.6; return v; };
function eyesOn(h){ if(h===P.h){ if(P.lock&&!P.lock.dead) return P.lock; if(G.talk&&G.talk.e) return G.talk.e; if(sayingNow()&&LIP.e&&LIP.e!==P) return LIP.e; return heroLook; }
  const s=sayingNow()?LIP.e:null; if(s&&s.h&&s.h!==h&&(G.talk&&G.talk.e&&G.talk.e.h===h||Math.hypot(s.pos.x-h.root.position.x,s.pos.z-h.root.position.z)<7)) return s; return P; }
function gaze(h,dt,m,say){ const g=h.gz||(h.gz={t:0,x:0,y:0,ax:0,ay:0}); g.t-=dt; if(g.t<=0){ g.t=say?0.5+Math.random()*1.5:0.7+Math.random()*2.4; const away=say&&Math.random()<0.22; g.x=away?(Math.random()<0.5?-1:1)*(0.16+Math.random()*0.12):(Math.random()-0.5)*0.09; g.y=away?-0.10+Math.random()*0.16:(Math.random()-0.5)*0.05; if(away){ g.t=0.35+Math.random()*0.5; m.wink=Math.random()<0.5; } }
  const e=eyesOn(h); let x=0, y=0; if(e&&e.pos&&h.headH){ headAt(h,_tkV); if(e.h) headAt(e.h,_tkW); else _tkW.copy(e.pos).y+=1.6; _tkW.sub(_tkV); const d=_tkW.length(); if(d>0.3&&d<9){ _tkW.applyQuaternion(h.headH.getWorldQuaternion(_tkQ).invert()); const a=Math.atan2(_tkW.x,_tkW.z), b=Math.atan2(_tkW.y,Math.hypot(_tkW.x,_tkW.z)); if(Math.abs(a)<1.15){ x=clamp(a,-0.42,0.42); y=clamp(b,-0.26,0.24); } } }
  m.lx=clamp(x+g.x,-0.45,0.45); m.ly=clamp(y+g.y,-0.28,0.26); if(m.ly<-0.08) m.lid=Math.max(m.lid||0,-m.ly*0.9); }

/* ---------- the whole face ---------- */
faceMood=function(h,dt,m){ if(m.shut) return m; const now=sayingNow(), say=now&&LIP.who===whoOf(h)&&(!LIP.e||LIP.e.h===h||h.cfg&&LIP.e.who!==LIP.who), c=h.hp||(h.hp={s:Math.random()*50,md:null,k:0});
  if(now){ const part=h===P.h?(G.talk||SCN.on):(G.talk&&G.talk.e&&G.talk.e.h===h)||LIP.e&&LIP.e.pos&&Math.hypot(LIP.e.pos.x-h.root.position.x,LIP.e.pos.z-h.root.position.z)<5; if(say){ c.md=LIP.mood; c.k=1; c.hold=1.1; } else if(part){ const q=LIP.mood; c.md={smile:(q.smile||0)*0.55,worry:(q.worry||0)*0.55,down:(q.down||0)*0.35,sad:(q.sad||0)*0.5,press:0.06,up:q.q?0.34:(q.up||0)*0.3}; c.k=1; c.hold=1.1; } }
  c.hold=(c.hold||0)-dt; if(c.hold<0) c.k=Math.max(0,c.k-dt*0.8); c.s+=dt;
  if(c.md&&c.k>0) for(const q of ['up','worry','down','smile','sad','press','lid']) if(c.md[q]) m[q]=(m[q]||0)+c.md[q]*c.k*(1+0.22*Math.sin(c.s*1.7+q.length*2));
  m.up=(m.up||0)+0.07*Math.max(0,Math.sin(c.s*0.61)*Math.sin(c.s*1.13)); m.press=(m.press||0)+0.05*Math.max(0,Math.sin(c.s*0.37+2));
  if(say){ const t=saidT(); lipsAt(LIP,t,m); for(const q of LIP.hits) if(t>q-0.06&&t<q+0.26){ m.up+=0.20*Math.sin((t-q+0.06)/0.32*Math.PI); break; } for(const q of LIP.ends) if(t>q&&t<q+dt*1.5&&Math.random()<0.6) m.wink=true; } else if(h.talks) lipsAt(BABBLE,(c.s*1.0)%BABBLE.len,m);
  /* a mouth that speaks cannot at the same time be pressed shut or stretched in a full smile */
  if((m.open||0)>0.06){ m.press*=0.35; m.sad=(m.sad||0)*0.6; m.smile=(m.smile||0)*0.85; }
  if(h===P.h){ m.frown=Math.max(m.frown||0,(m.down||0)*0.8); if(m.smile>0.2) m.up=(m.up||0)+0.18; }
  gaze(h,dt,m,say); return m; };

/* ---------- the head: it marks the words, bows to the one side, nods when it agrees ---------- */
{ const _l=FEAT.lookPose; FEAT.lookPose=function(h,p){ if(_l) _l(h,p); if(!h.headD||!h.faceM||!h.faceM.length||h.riding) return; const now=sayingNow(), say=now&&LIP.who===whoOf(h), t=saidT(); let roll=0;
  if(say){ let a=0; for(const q of LIP.hits) if(t>q-0.08&&t<q+0.34) a=Math.max(a,Math.sin((t-q+0.08)/0.42*Math.PI)); const k=LIP.seed*0.7; p.hx=(p.hx||0)+0.055*a-0.02+(LIP.mood.name==='grief'?0.09:0); p.hy=(p.hy||0)+0.05*Math.sin(t*1.9+k)+0.03*Math.sin(t*3.3+k*2); roll=(LIP.mood.q?0.075:0.035)*Math.sin(k+t*0.55); }
  else if(now&&(h===P.h?G.talk||SCN.on:G.talk&&G.talk.e&&G.talk.e.h===h)){ const c=h.nod||(h.nod={t:9,l:null,i:0}); if(c.l!==LIP){ c.l=LIP; c.i=0; } while(c.i<LIP.ends.length&&t>LIP.ends[c.i]){ if((LIP.seed+c.i*7)%5<3) c.t=0; c.i++; } c.t+=1/60; if(c.t<0.62) p.hx=(p.hx||0)+0.10*Math.sin(c.t/0.62*Math.PI)*(c.t<0.31?1:0.8); roll=0.045*Math.sin(LIP.seed); }
  if(roll||h.rolled){ h.headD.rotation.z=lerp(h.headD.rotation.z,roll,0.07); h.rolled=Math.abs(h.headD.rotation.z)>0.002; } }; }

/* ---------- the hands ---------- */
/* which of the beats goes with the line: by what is felt, and never the same for every line */
function sayClip(){ const n=LIP.mood.name, q=/grief|weary/.test(n)?'CD':/grave|stern/.test(n)?'DCA':/joy|jest|warm/.test(n)?'BACB':LIP.mood.q?'AB':'ABDC'; return 'C_Say'+q[LIP.seed%q.length]; }
const sayPhase=n=>{ const c=CMOVES[n]; return c?(saidT()/c.duration)%0.9995:0; };
{ const _cm=campMove; campMove=function(e,p){ const m=_cm(e,p); if(!m||!CMOVES.C_SayA) return m; if(m[0]==='SitTalk'&&e.talking&&G.talk&&G.talk.e===e&&!(sayingNow()&&LIP.e===e)) return ['SitIdle']; if(m[0]!=='Talk') return m; const h=e.h, full=h.handR.children.length||h.handL.children.length;
    if(e.talking&&!(e.job==='chat'&&!G.talk)){ if(sayingNow()&&LIP.who===(e.who||whoOf(h))){ if(LIP.len<1.1) return full?null:['Heed']; const n=full?'C_SayD':sayClip(); return [n.slice(2),sayPhase(n)]; } return full?null:['Heed']; }
    const g=((G.clock/4.5+e.phase0)|0)+(e.gi||0); return ['Say'+(full?'D':'ABCD'[(g*7)%4])]; }; }
/* those of the camp whose hands are free stand with open hands; those at work keep the fist */
const WORK_JOB=/quern|forge|bellows|chop|stir|weave|spin|groom|milk|scrape|felt|sew|drum|carry|water|reap|dig|knead|fish/;
{ const _ep=FEAT.entPose; FEAT.entPose=function(e,p,dt){ _ep(e,p,dt); if(e.h&&e.h.hd) e.h.easy=(e.kind==='npc'||e.kind==='kid'||e.kind==='elder')&&!e.hostile&&!(e.job&&WORK_JOB.test(e.job))&&Math.abs(p.aRx||0)<0.5; }; }

/* Argis himself: he speaks with his hands only when nothing is in them */
const TK={say:false}, armsFree=()=>!P.mounted&&!P.dead&&!P.drawing&&!P.block&&!P.h.stance&&!P.sword.visible&&!P.wood.visible&&!P.axe.visible&&!P.spear.visible&&!P.bow.visible&&!PSHIELD.visible&&!(typeof SWIM!=='undefined'&&SWIM.on)&&!(typeof CRA!=='undefined'&&CRA.on);
{ const _ip=FEAT.idlePose; FEAT.idlePose=function(h,p){ _ip(h,p); if(h!==P.h) return; const C=h.clip, own=C&&C.say; if(C&&!own) return; const part=G.talk||SCN.on, calm=(p.walk||0)<0.03&&P.speed<0.2&&Math.abs(p.aRx||0)<0.45&&Math.abs(p.aLx||0)<0.45&&Math.abs(p.ux||0)<0.3&&(p.by||0)>-0.12&&(p.bx||0)>-0.2;
    let n=null; if(armsFree()&&(own||calm)&&part&&sayTimer>0.02&&P.speed<0.2){ if(sayingNow()&&LIP.who==='Аргіс'){ if(LIP.len>1.1) n=sayClip(); else n=G.talk?'C_Heed':null; } else if(G.talk&&LIP&&LIP.who!=='Аргіс') n='C_Heed'; }
    if(!n||!peopleClips()[n]){ if(own) h.clip=null; return; }
    if(!own||C.name!==n) h.clip={name:n,t:0,ts:1,dur:1e9,hold:true,fade:0.45,at:0,flag:true,say:true}; h.clip.at=n==='C_Heed'?(G.clock/8.4)%0.9995:sayPhase(n); const hy=p.hy||0; for(const k in p) if(typeof p[k]==='number') p[k]=0; p.hy=hy*0.5; }; }
/* and his hands are open when he stands or walks with nothing in them */
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); const c=P.h.clip; TK.f=lerp(TK.f||0,armsFree()&&(!c||c.say)&&!(ACT.low>0.02)&&!(P.speed>5.2)&&G.state==='play'?1:0,1-Math.exp(-8*Math.min(real,0.05))); if(TK.f>0.03&&!P.mounted&&!P.bow.visible){ fingers(P.h,'R',0.60*TK.f); fingers(P.h,'L',0.66*TK.f); }
    /* the light on the faces: always a little, in a talk more; at night the fires do it */
    const day=clamp((hemi.intensity/LUX-0.12)/0.9,0.05,1), near=G.talk||SCN.on&&sayTimer>0; TK.l=lerp(TK.l||0,near?1:0,1-Math.exp(-2.5*real)); FACE_FILL.value=LUX*day*(0.20+0.32*TK.l); }; }

/* ---------- the camera of a talk: into the face of him who speaks ---------- */
const TCAM={on:false,who:null,t:0,side:1,k:0};
function talkCamFree(x,y,z,S){ for(const o of obstacles){ if(o.r<0.25||Math.hypot(o.x-S.pos.x,o.z-S.pos.z)<o.r) continue; /* he stands inside it: a house, not a thing in the way */ const d=Math.hypot(o.x-x,o.z-z); if(d<o.r+0.18&&groundH(o.x,o.z)+3>y) return false; } for(const e of ents){ if(e===S||e===P||!e.h||e.dead) continue; if(Math.hypot(e.pos.x-x,e.pos.z-z)<0.6) return false; } return groundH(x,z)+0.45<y; }
function talkCam(real){ const e=G.talk&&G.talk.e; if(TCAM.on){ document.body.classList.remove('talkcam'); P.h.root.visible=true; } TCAM.on=false; if(!e||!e.h||!e.h.real||ASK.open||P.mounted||G.cine||SCN.on||G.state!=='play'&&G.state!=='choice'||P.dead||e.h.riding||e.kind==='prisoner'||(G.talk.until&&G.time>G.talk.until)) return false; const dx=e.pos.x-P.pos.x, dz=e.pos.z-P.pos.z, l=Math.hypot(dx,dz); if(l>4.8||l<0.55) return false;
  if(!TCAM.e||TCAM.e!==e){ TCAM.e=e; TCAM.S=null; TCAM.t=9; TCAM.side=e===elder?-1:1; /* his staff stands on the other side */ } TCAM.t+=real; let S=TCAM.S||e; if(sayingNow()&&LIP.who==='Аргіс'&&LIP.dur>1.3) S=P; else if(!ASK.open&&sayTimer>0&&LIP&&LIP.who==='Аргіс') S=TCAM.S||P; else S=e;
  const cut=S!==TCAM.S&&TCAM.t>1.0; if(!cut&&TCAM.S) S=TCAM.S; const sg=S===e?1:-1, ux=-dx/l*sg, uz=-dz/l*sg;
  const h=S.h, sc=h.root.scale.y||1, H=headAt(h,_tkV), hy=H.y+0.06*sc, D=Math.min(1.24,l+0.55)*(sc<0.85?0.92:1); if(!isFinite(hy)||Math.hypot(H.x-S.pos.x,H.z-S.pos.z)>1.4) return false;
  const put=sd=>{ const a=0.50*sd*sg, c=Math.cos(a), s=Math.sin(a), vx=ux*c-uz*s, vz=ux*s+uz*c; return [H.x+vx*D,hy+0.03,H.z+vz*D]; }; let q=put(TCAM.side); if(!talkCamFree(q[0],q[1],q[2],S)){ q=put(-TCAM.side); if(!talkCamFree(q[0],q[1],q[2],S)) return false; if(cut) TCAM.side*=-1; }
  if(cut||!TCAM.S){ TCAM.S=S; TCAM.t=0; TCAM.p=new V(...q); TCAM.l=new V(H.x,hy-0.17*sc,H.z); } else { const k=1-Math.exp(-3*real); TCAM.p.lerp(_tkW.set(q[0],q[1],q[2]),k); TCAM.l.lerp(_tkW.set(H.x,hy-0.17*sc,H.z),k); }
  TCAM.on=true; document.body.classList.add('talkcam'); { const lx=TCAM.l.x-TCAM.p.x, lz=TCAM.l.z-TCAM.p.z, qx=P.pos.x-TCAM.p.x, qz=P.pos.z-TCAM.p.z; P.h.root.visible=S===P||!(Math.hypot(qx,qz)<1.5&&lx*qx+lz*qz>-0.25); /* his back must not fill the frame */ } const g=G.clock; camera.position.set(TCAM.p.x+0.006*Math.sin(g*0.9),TCAM.p.y+0.005*Math.sin(g*1.3),TCAM.p.z); camLook.copy(TCAM.l); camera.lookAt(camLook); CAM.pos.copy(camera.position); CAM.look.copy(camLook); camera.updateMatrixWorld(true); return true; }
{ const _u=updateCamera; updateCamera=function(real){ _u(real); if(!talkCam(real)){ if(TCAM.S&&!G.talk){ TCAM.S=null; TCAM.e=null; CAM.init=false; } } if(TCAM.on&&camera.near!==0.12){ camera.near=0.12; camera.updateProjectionMatrix(); } }; }
/* the light sheet reaches Argis too */
P.h.root.traverse(o=>{ if(o.isMesh&&/^hero_(face|beard2?|mane2?|nape2?|locks|wisps)$/.test(o.name)) faceFill(o.material,!!o.geometry.attributes.aDark); });
