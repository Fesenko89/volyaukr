/* ---------- main hooks ---------- */
FEAT.update=function(dt,real){
  if(['camp','talk','mount'].includes(G.phase)) G.campT+=dt;
  if(G.kidsTag&&G.kidsTag.cool>0) G.kidsTag.cool-=dt;
  if(P.charging) P.chargeT+=dt;
  if(G.phase==='raid'&&!G.champ) spawnChampion();
  if(G.champ&&!G.champ.dead&&G.champ.cstate==='wait'&&['retreat','ambush','prisoner','dusk','night','end'].includes(G.phase)){ removeEnt(G.champ); G.champ=null; if(G.duelRing){ scene.remove(G.duelRing); G.duelRing=null; } G.champGone=true; }
  FEAT.vetUpdate(); FEAT.legendUpdate(dt); FEAT.oathUpdate(dt); FEAT.fxUpdate(dt); FEAT.crowdUpdate(dt); FEAT.heroAnim(); if(D.beat&&D.beat.t>0) D.beat.t-=real; FEAT.duelUpdate(dt,real); FEAT.coreUpdate(dt,real);
  if(P.mounted){ P.block=false; P.dodgeT=0; }
};
FEAT.post=function(real){ FEAT.coreHud(); if(FEAT.polish) FEAT.polish(G.state==='play'?real*(G.slow>0?0.4:1):0,real); FEAT.weather(real); FEAT.sound(real); FEAT.flowers(camera.position.x,camera.position.z); if(G.state!=='play'){ focusEl.hidden=true; focusVeil.style.opacity=0; } };
FEAT.legacy=function(L){
  if(G.oath) L.push('Аргіс і Табіт побраталися на крові біля жертовника.');
  if(DUELS.veteran.won) L.push('Старий Савмак передав Аргісу свою бойову науку і свою флягу.');
  if(DUELS.spar.won) L.push('Аргіс переміг наставника Скопасія на дерев\'яних мечах.');
  if(DUELS.fist.won) L.push('У кулачному бою Аргіс поборов силача Тавра.');
  if(G.duel==='won') L.push('Аргіс переміг у двобої безсмертного Аршаму й забрав його акінак.'); else if(G.champGone) L.push('Виклик безсмертного Аршами лишився без відповіді.');
  if(LEG.n>=3) L.push('Аргіс вислухав усі три легенди старого Ойора.');
  if(COMBO.best>=5) L.push('Найдовша серія влучань на скаку: '+COMBO.best+'.');
};
FEAT.WX=WX; FEAT.D=D; FEAT.startDuel=startDuel; FEAT.DUELS=DUELS; FEAT.LEG=LEG; FEAT.FOC=FOC;

/* ---------- graphics: quality setting in the pause menu, shader warm-up to avoid first-use hitches ---------- */
const QNAMES={auto:'авто',high:'висока',medium:'середня',low:'низька'}, QLEVEL={high:0,medium:2,low:4};
// a first guess for the auto mode: the level the game settled on last time, or a cautious start on weak or very dense screens
(function initQuality(){ if(QUAL.mode!=='auto'){ applyQuality(Math.max(QLEVEL[QUAL.mode]||0,CTX_FLOOR)); return; }
  let lv=null; try{ const v=localStorage.getItem('volya_qlevel2'); if(v!==null&&v!=='') lv=+v; }catch(err){}
  if(lv===null||!isFinite(lv)){ lv=0; try{ const gl=renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info'), name=String(ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'');
      if(/Intel|UHD|Iris|Mali|Adreno|PowerVR|SwiftShader|llvmpipe|Radeon\(TM\) Graphics|Vega/i.test(name)) lv=2; if(/SwiftShader|llvmpipe/i.test(name)) lv=4; }catch(err){}
    if((window.devicePixelRatio||1)>=2&&W*H>2000000) lv=Math.max(lv,1); }
  applyQuality(Math.max(CTX_FLOOR,lv-1)); })();
(function qualityButton(){ const box=document.querySelector('#pause .actions'); if(!box) return; const b=document.createElement('button'); b.className='btn ghost'; b.type='button';
  const lab=()=>{ b.textContent='Графіка: '+QNAMES[QUAL.mode]+(QUAL.mode==='auto'?' ('+['висока','висока-','середня','низька','мінімальна'][QUAL.level]+')':''); };
  b.addEventListener('click',()=>{ QUAL.mode={auto:'max',max:'ultra',ultra:'high',high:'medium',medium:'low',low:'weak',weak:'auto'}[QUAL.mode]||'auto'; if(TOP()&&isTouch) QUAL.mode='high'; SETS.q=QUAL.mode; topReset(); try{ localStorage.setItem('volya_quality',QUAL.mode); }catch(err){} applyQuality(QUAL.mode==='auto'?0:QLEVEL[QUAL.mode]); dietApply(); lab(); });
  lab(); setInterval(lab,2000); box.insertBefore(b,box.lastElementChild); })();
setTimeout(function warmShaders(){ try{ const tmp=[WX.rain,WX.bolt,WX.cap].filter(Boolean), was=tmp.map(o=>o.visible); tmp.forEach(o=>o.visible=true);
    const arc=new T3.Mesh(ARC_GEO,new T3.MeshBasicMaterial({color:'#fff2d8',transparent:true,opacity:0.5,side:T3.DoubleSide,blending:T3.AdditiveBlending,depthWrite:false,fog:false})); arc.position.copy(camera.position); scene.add(arc);
    // compile every material in the world, not just what the title camera sees: culled chunks, far groves and hidden props
    // would otherwise compile the first time they come into view, mid-game. Lights stay as they are: the light count is part of each program.
    headsWarm();
    const hid=[]; scene.traverse(o=>{ if(!o.visible&&!o.isLight){ o.visible=true; hid.push(o); } });
    const t0=performance.now(), p=renderer.compileAsync?renderer.compileAsync(scene,camera):(renderer.compile(scene,camera),Promise.resolve());
    hid.forEach(o=>o.visible=false); scene.remove(arc); tmp.forEach((o,i)=>o.visible=was[i]);
    p.then(()=>{ if(/[?&]debug/.test(location.search)) console.log('shaders warm',Math.round(performance.now()-t0)+' ms',renderer.info.programs.length+' programs'); }).catch(()=>{}).then(()=>{ if(window.VOLYA_LOAD) VOLYA_LOAD.ready(); }); }catch(err){ console.warn('warm',err); if(window.VOLYA_LOAD) VOLYA_LOAD.ready(); } },0);

/* ---------- controls menu (title and pause) ---------- */
(function controlsMenu(){ const pn=document.getElementById('controls'); if(!pn) return;
  const open=()=>{ pn.hidden=false; }, close=()=>{ pn.hidden=true; };
  ['ctrlBtn','ctrlBtn2'].forEach(id=>{ const b=document.getElementById(id); if(b) b.addEventListener('click',e=>{ e.stopPropagation(); open(); }); });
  const c=document.getElementById('ctrlClose'); if(c) c.addEventListener('click',e=>{ e.stopPropagation(); close(); });
  window.addEventListener('keydown',e=>{ if(!pn.hidden&&(e.code==='Escape'||e.code==='KeyP')){ e.stopImmediatePropagation(); e.preventDefault(); close(); } },true);
  const kh=document.getElementById('keyhint'); if(kh) setTimeout(()=>{ kh.style.transition='opacity 1.5s'; kh.style.opacity='0.55'; },20000); })();
/* alpha-tested foliage: smooth edges through the multisampled buffer instead of shimmering */
setTimeout(()=>{ try{ scene.traverse(o=>{ if(!o.isMesh&&!o.isInstancedMesh) return; const ms=Array.isArray(o.material)?o.material:[o.material]; for(const m of ms){ if(m&&m.alphaTest>0&&!m.alphaToCoverage){ m.alphaToCoverage=true; m.needsUpdate=true; } } }); }catch(err){} },1000);
/* how much the interface helps in each duel: full (text + colour) in training, colour only in the advanced rings, nothing but body language with the old warrior and the Persian */
DUELS.train.tells='full'; DUELS.spar.tells='full'; DUELS.fist.tells='color'; DUELS.amazon.tells='color'; DUELS.veteran.tells='none'; DUELS.persian.tells='none';
DUELS.persian.bannerS='Ніхто не втрутиться і ніхто не підкаже. Читай його тіло';
DUELS.veteran.bannerS='Підказок не буде. Він відбиває необачні удари, але після трьох атак задихається';
DUELS.persian.hint=DUELS.veteran.hint='ЛКМ удар · затисни: важкий · ПКМ блок · C ухил · Пробіл стрибок · E добити';
DUELS.spar.hint='Читай рухи: відблиск на клинку — парируй; присів і відвів плече — ухиляйся; закрутився низько — стрибай';

/* ======================================================================
   16. ARENA POLISH: weighty strikes, hit reactions, weapon trails, chips & blood,
   arena light and dressing, footprints and dust, livelier crowd, cinematic camera,
   swaying braids and tassels, battle dirt, shield nicks, knocked-off hats
   ====================================================================== */
const POL={blood:true};
try{ const b=localStorage.getItem('volya_blood'); if(b==='0') POL.blood=false; }catch(err){}
const chips=PSys(isTouch?260:520,0.16,false,1);
