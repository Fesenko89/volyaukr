/* =====================================================================================================
   90. THE WHOLE STORY IN ONE GO. What a full playthrough showed: where a save goes on from, how hard the first enemies are,
   an easier way for those who came for the story, and a small check of the speed on the player's own computer.
   ===================================================================================================== */
/* ---------- a save remembers not only the chapter but the place in it ---------- */
FEAT.saveAt=()=>{ if(NET.on||OR.on||AV.on) return ''; if(STP.on) return {field:'field',gifts:'gifts',danube:'danube',end:'danube'}[STP.stage]||(STP.stage==='after'?'field':''); return (G.night||G.phase==='dusk')&&!G.nightDone?'night':''; };
{ const _c=curChapter; curChapter=function(){ if(!NET.on&&!STP.on&&!OR.on&&!AV.on){ if(AV.done) return 'free'; if(STP.done&&DEEDS.pass) return 'return'; if(G.nightDone&&G.phase==='end') return 'order'; } return _c(); }; }
{ const _a=applySave; applySave=function(s){ STP.at=s.ch==='steppe'&&s.at!=='night'?s.at||'':''; _a(s); if(s.ch==='kurgan'&&s.at==='night'&&G.phase!=='camp') nightFrom(); }; }
/* while the screen goes dark before the chapter the old place can no longer be played */
{ const _i=FEAT.inter; FEAT.inter=function(list){ _i(list); if(STP.on&&STP.stage==='intro'&&!OR.on) list.length=0; }; }
/* the envoy who for any reason does not reach the tent must not hold the story: after half a minute the gifts are laid down */
{ let t=0; const _p=FEAT.post; FEAT.post=function(real){ _p(real); if(G.state!=='play') return; if(!(GIFTS.on&&GIFTS.wait)){ t=0; return; } if((t+=Math.min(real,0.1))>30){ t=0; const w=GIFTS.wait; GIFTS.wait=null; GIFTS.gp.g.visible=true; for(const e of GIFTS.cast) if(e.herald) e.herald.state='wait'; w(); } }; }
/* the raid is done and the prisoner is judged: straight to the horses in the dark */
function nightFrom(){ const o=DEEDS.o||{}; for(const w of pWagons) if(!w.burned){ w.burned=true; w.tinder=false; w.g.traverse(m=>{ if(m.isMesh){ m.material=m.material.clone(); m.material.color.multiplyScalar(0.35); } }); } G.burned=4;
  G.choice={killed:0,freed:1,message:2}[DEEDS.prisoner]??1; if(o.plan!=null) PLAN.k=o.plan; if(o.herd) G.herd=o.herd; if(o.ref) J.ref=o.ref; if(o.well) G.well=true; if(o.res) [R.food,R.water,R.horses,R.morale]=o.res; J.dozorDone=J.tarpDone=true; G.hunters=G.hunters||3; G.foragersDone=true; opts.length=0; renderOpts();
  for(const e of ents.slice()) if(e.kind==='forager'||e.dozor) removeEnt(e); G.phase='dusk'; startNight(); }

/* the herd can always be won back: a horse the Persians took follows Argis again when he rides close by, and after a fall the free ones wait by the squad */
{ let t=0; const _p=FEAT.post; FEAT.post=function(real){ _p(real); if(G.state!=='play'||!G.night||!NIGHT.cut||NIGHT.done||OR.on||P.dead) return; t-=real; if(t>0) return; t=0.3; const H=NIGHT.horses; let back=0;
    if(P.mounted) for(const h of H) if(h.state==='taken'&&Math.hypot(h.pos.x-P.pos.x,h.pos.z-P.pos.z)<9&&!ents.some(e=>e.kind==='rider'&&e.hostile&&!e.dead&&Math.hypot(e.pos.x-h.pos.x,e.pos.z-h.pos.z)<7)){ h.state='free'; back++; } if(back) toast('Коні знову йдуть за тобою');
    const near=H.some(h=>h.state==='free'&&Math.hypot(h.pos.x-P.pos.x,h.pos.z-P.pos.z)<70); if(!near&&P.mounted&&H.some(h=>h.state==='free')){ if(!NIGHT.far) toast('Табун відстав: притримай коня, хай наздожене'); NIGHT.far=true; } else if(near) NIGHT.far=false;
    const lost=!H.some(h=>h.state==='free'); if(lost!==!!NIGHT.lost){ NIGHT.lost=lost; if(lost) setObjective('Перси відбили табун. Проїдь поруч із кіньми, і вони підуть за тобою',PL); else setObjective('Жени табун до кургану',RV); } }; }
{ const _r=respawn; respawn=function(){ const r=_r(); if(G.night&&NIGHT.cut&&!NIGHT.done&&!OR.on) NIGHT.horses.forEach((h,i)=>{ if(h.state==='free'){ const a=i*0.9; h.pos.set(P.pos.x+Math.sin(a)*(7+i%3*2),0,P.pos.z+8+Math.cos(a)*4); h.speed=0; } }); return r; }; }

/* ---------- how hard it is ---------- */
/* the first soldiers show their blows a little longer; from act III on nobody waits. «Оповідь» makes everything softer, and never online */
const HARD={n:0,told:false,tale:()=>SETS.hard==='tale'&&!NET.on};
const hardEase=()=>{ const n=stNow(), k=/^4|^5/.test(n)||n===''?0:/^3/.test(n)?0.4:1, t=HARD.tale(); return {w:(1+0.2*k)*(t?1.3:1),d:(1-0.18*k)*(t?0.55:1)}; };
{ const _s=swStart; swStart=function(e,k){ _s(e,k); const q=hardEase(), a=e.sw&&e.sw.atk; if(a) e.sw.atk=Object.assign({},a,{W:a.W*q.w,dmg:a.dmg*q.d}); }; }
{ const _w=swWake; swWake=function(e){ _w(e); if(HARD.tale()&&!e.eased){ e.eased=true; e.hp=e.maxHp=Math.round(e.maxHp*0.7); } }; }
{ const _h=hurtPlayer; hurtPlayer=function(dmg,fear,fx,fz,o){ if(HARD.tale()&&!(o&&o.src&&o.src.sw)) dmg*=0.6; return _h(dmg,fear,fx,fz,o); }; }
{ const _s=shSense; shSense=function(e,o){ const r=_s(e,o); return HARD.tale()?r*0.6:r; }; }
{ const _r=respawn; respawn=function(){ const r=_r(); if(!NET.on&&SETS.hard!=='tale'&&++HARD.n>=4&&!HARD.told){ HARD.told=true; toast('Важко? У налаштуваннях можна вибрати складність «оповідь»'); } return r; }; }

/* ---------- the speed of this computer: half a minute of play, and the figures stay on the screen until they are copied. Nothing is sent ---------- */
const PERF={on:false,t:0,a:[],last:0,T:30};
function perfGo(){ if(PERF.on) return; setEl.style.display='none'; if(G.state==='paused') resume(); PERF.on=true; PERF.a=[]; PERF.t=0; PERF.last=0; toast('Перевірка швидкості: просто грай '+PERF.T+' секунд'); requestAnimationFrame(perfTick); }
function perfTick(t){ if(!PERF.on) return; if(G.state==='play'&&!document.hidden){ if(PERF.last){ const d=t-PERF.last; PERF.a.push(d); PERF.t+=d/1000; } PERF.last=t; } else PERF.last=0; if(PERF.t>=PERF.T){ PERF.on=false; perfShow(); return; } requestAnimationFrame(perfTick); }
function perfText(){ const a=PERF.a.slice().sort((x,y)=>x-y), n=a.length||1, at=q=>a[Math.min(n-1,Math.floor(n*q))]||0, f=v=>v?(1000/v).toFixed(0):'?'; let gpu='?'; try{ const g=renderer.getContext(), e=g.getExtension('WEBGL_debug_renderer_info'); gpu=String(g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER)); }catch(err){}
  const m=/(Edg|OPR|Firefox|Chrome|Version)\/(\d+)/.exec(navigator.userAgent), s=STEP_FLAT.find(q=>q.id===stNow());
  return ['ВОЛЯ, перевірка швидкості','Кадрів за секунду: зазвичай '+f(at(0.5))+', у важкі миті '+f(at(0.99)),'Найдовша затримка: '+Math.round(a[n-1]||0)+' мс, помітних ривків (понад 100 мс): '+a.filter(v=>v>100).length,'Графіка: '+QUAL.mode+', рівень '+QUAL.level+', масштаб '+(+TOPK.pr).toFixed(2),'Вікно: '+innerWidth+'×'+innerHeight+', щільність '+(window.devicePixelRatio||1),'Відеокарта: '+gpu,'Браузер: '+(m?m[1].replace('Version','Safari')+' '+m[2]:'?')+', ядер '+(navigator.hardwareConcurrency||'?'),'Місце: '+(s?s.id+' '+s.t:'вільна гра')].join('\n'); }
function perfShow(){ if(G.state==='play') pause(); const d=document.createElement('div'); d.id='perf'; d.style.cssText='position:fixed;inset:0;z-index:23;display:flex;align-items:center;justify-content:center;background:rgba(10,7,4,.72);font:500 14px/1.55 system-ui,sans-serif;color:#f2e6cc'; d.innerHTML='<div style="width:min(520px,92vw);background:rgba(30,22,14,.97);border:1px solid rgba(240,200,120,.4);border-radius:10px;padding:18px 20px"><div style="font:700 22px Georgia,serif;color:#f6d890;margin-bottom:8px">Швидкість гри</div><textarea readonly rows="9" style="width:100%;box-sizing:border-box;resize:none;background:#20170e;color:#f2e6cc;border:1px solid rgba(240,200,120,.25);border-radius:6px;padding:10px;font:500 13px/1.5 system-ui,sans-serif"></textarea><div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px"><button class="btn ghost" type="button" data-x>Закрити</button><button class="btn" type="button" data-c>Скопіювати</button></div></div>';
  const t=d.querySelector('textarea'); t.value=perfText(); d.querySelector('[data-x]').onclick=()=>d.remove(); d.querySelector('[data-c]').onclick=e=>{ const ok=()=>{ e.target.textContent='Скопійовано'; }, old=()=>{ t.select(); try{ if(document.execCommand('copy')) ok(); }catch(err){} }; if(navigator.clipboard) navigator.clipboard.writeText(t.value).then(ok,old); else old(); }; document.body.appendChild(d); }
{ const b=document.createElement('button'); b.className='btn ghost'; b.type='button'; b.textContent='Перевірити швидкість'; b.addEventListener('click',()=>{ if(G.state==='title'||G.state==='menu'||!['play','paused'].includes(G.state)){ toast('Спершу почни гру: перевірка йде під час гри'); b.textContent='Спершу почни гру'; setTimeout(()=>{ b.textContent='Перевірити швидкість'; },2200); return; } perfGo(); }); const c=setEl.querySelector('[data-close]'); c.parentNode.insertBefore(b,c); c.parentNode.style.gap='10px'; }
FEAT.whole={HARD,PERF,perfText};
