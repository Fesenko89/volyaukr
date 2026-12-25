/* ================= UI ================= */
const ui={hp:$('#hpFill'),st:$('#stFill'),fr:$('#frFill'),frBar:$('#frBar'),ammo:$('#ammo'),objMain:$('#objMain'),objDist:$('#objDist'),objOpt:$('#objOpt'),willArc:$('#willArc'),willNum:$('#willNum'),willTier:$('#willTier'),willBox:$('#willBox'),army:$('#army'),
  rFood:$('#rFood'),rWater:$('#rWater'),rHorses:$('#rHorses'),rMorale:$('#rMorale'),toasts:$('#toasts'),prompt:$('#prompt'),promptText:$('#promptText'),promptProg:$('#promptProg'),
  banner:$('#banner'),say:$('#say'),vig:$('#vignette'),fearveil:$('#fearveil'),reticle:$('#reticle'),choice:$('#choice'),tAct:$('#tAct'),tGallop:$('#tGallop')};
const fxLayer=$('#fx');
const _v=new V();
function toScreen(x,y,z){ _v.set(x,y,z).project(camera); return {x:(_v.x*0.5+0.5)*W,y:(-_v.y*0.5+0.5)*H,z:_v.z,nx:_v.x,ny:_v.y}; }
function floatText(x,y,z,text,cls){ const s=toScreen(x,y,z); if(s.z>1) return; const d=document.createElement('div'); d.className='num '+(cls||''); d.textContent=text; d.style.left=s.x+'px'; d.style.top=s.y+'px'; fxLayer.appendChild(d); setTimeout(()=>d.remove(),950); }
function toast(text,red){ const d=document.createElement('div'); d.className='toast'+(red?' red':''); d.textContent=text; ui.toasts.prepend(d); setTimeout(()=>d.remove(),3700); while(ui.toasts.children.length>4) ui.toasts.lastChild.remove(); }
let bannerTimer=0;
function banner(title,sub,dur){ ui.banner.querySelector('b').textContent=title; ui.banner.querySelector('span').textContent=sub||''; ui.banner.classList.add('on'); bannerTimer=dur||3; }
let sayQ=[], sayTimer=0, sayDone=null;
let SAYING='';
function sayShow(who,text,dur){ SAYING=who; ui.say.innerHTML=''; const em=document.createElement('em'); em.textContent=nameOf(who); ui.say.appendChild(em); ui.say.appendChild(document.createTextNode(text)); ui.say.classList.add('on'); sayTimer=dur||Math.max(3,text.length*0.06); FEAT.voice(who,text,sayTimer); }
function lines(arr,done){ if(sayDone){ const d=sayDone; sayDone=null; try{ d(); }catch(err){} } sayQ=arr.slice(); sayDone=done||null; const f=sayQ.shift(); sayShow(f[0],f[1],f[2]); }
function bark(who,text,dur){ if(sayQ.length||sayDone) return; sayShow(who,text,dur); }
function updateSay(dt){ if(G.talk&&G.talk.until&&G.time>G.talk.until+0.5){ if(G.talk.e) G.talk.e.talking=false; G.talk=null; } if(G.talk&&!G.talk.until&&G.state==='play'&&sayTimer<=0&&!sayQ.length&&!sayDone&&G.phase!=='talk'){ G.talkIdle=(G.talkIdle||0)+dt; if(G.talkIdle>0.8){ if(G.talk.e) G.talk.e.talking=false; G.talk=null; G.talkIdle=0; } } else G.talkIdle=0;
  if(sayTimer>0){ sayTimer-=dt; if(sayTimer<=0){ if(sayQ.length){ const f=sayQ.shift(); sayShow(f[0],f[1],f[2]); } else { ui.say.classList.remove('on'); if(sayDone){ const d=sayDone; sayDone=null; d(); } } } } }
function flashDeny(el){ el.classList.remove('deny'); void el.offsetWidth; el.classList.add('deny'); }

