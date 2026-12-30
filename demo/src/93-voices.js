/* ================= SPOKEN LINES: voices/<line id>.mp3 for the key scenes, voices/index.json says how long each one is.
   A line without a file stays a subtitle, as before. The subtitle waits for the voice, the lips follow it (92-talking.js) ================= */
const VO={len:{},id:new Map(),buf:new Map(),on:true,src:null,text:'',ask:0};
try{ VO.on=localStorage.getItem('volya_vo')!=='off'; }catch(err){}
fetch('voices/index.json?v=1').then(r=>r.ok?r.json():{}).then(j=>{ VO.len=j; for(const k in j) if(DLG.lines[k]) VO.id.set(DLG.lines[k],k); }).catch(err=>console.warn('voices',err));
FEAT.voiceLen=text=>VO.on&&!muted&&AC&&VO.len[VO.id.get(text)]||0;
function voLoad(text){ const id=VO.id.get(text); if(!id||!AC) return null; let p=VO.buf.get(id); if(!p){ p=fetch('voices/'+id+'.mp3?v=1').then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(b=>AC.decodeAudioData(b)).catch(err=>{ console.warn('voice',id,err); return null; }); VO.buf.set(id,p); if(VO.buf.size>28) VO.buf.delete(VO.buf.keys().next().value); } return p; }
function voStop(){ VO.ask++; const s=VO.src; VO.src=null; if(s) try{ const t=AC.currentTime; s.g.gain.setTargetAtTime(0,t,0.03); s.stop(t+0.15); }catch(err){} }
/* the voice stands where the speaker stands: a little to the left or right and quieter from afar; the chronicle is heard from nowhere */
function voPlace(who){ const e=who==='Літопис'?null:who==='Аргіс'?P:entSaying(who); if(!e||!e.pos) return [0,1]; const dx=e.pos.x-camera.position.x, dz=e.pos.z-camera.position.z, d=Math.hypot(dx,dz)||1, ex=camera.matrixWorld.elements; return [clamp((dx*ex[0]+dz*ex[2])/d*0.45,-0.45,0.45),clamp(1.12-d*0.025,0.5,1)]; }
function voSay(who,text){ voStop(); if(!FEAT.voiceLen(text)) return; const n=VO.ask, at=AC.currentTime; voLoad(text).then(b=>{ if(!b||n!==VO.ask||VO.text!==text) return; const late=AC.currentTime-at; if(late>1.2) return; /* too late: the subtitle has gone on without it */ const s=AC.createBufferSource(), g=AC.createGain(), [pan,vol]=voPlace(who); s.buffer=b; g.gain.value=1.15*vol; s.g=g; s.connect(g); if(AC.createStereoPanner){ const p=AC.createStereoPanner(); p.pan.value=pan; g.connect(p); p.connect(master); } else g.connect(master); s.onended=()=>{ if(VO.src===s) VO.src=null; }; s.start(); VO.src=s; }); }
{ const _s=sayShow; sayShow=function(who,text,dur){ VO.text=text; const l=FEAT.voiceLen(text); _s(who,text,l?Math.max(dur||0,l+0.55):dur); voSay(who,text); for(const q of sayQ.slice(0,2)) voLoad(q[1]); }; }
{ const _l=lines; lines=function(arr,done){ if(AC&&VO.on) for(const q of arr.slice(0,3)) voLoad(q[1]); _l(arr,done); }; }
{ const _p=playScene; playScene=function(shots,end){ if(AC&&VO.on) shots.slice(0,4).forEach(s=>(s.say||[]).forEach(q=>voLoad(q[1]))); _p(shots,end); }; }
/* a skipped line or a pause silences the speaker */
setInterval(()=>{ if(VO.src&&(sayTimer<=0||G.state==='paused')) voStop(); },80);
(()=>{ const box=document.querySelector('#pause .actions'); if(!box) return; const b=document.createElement('button'); b.className='btn ghost'; b.type='button'; const lab=()=>{ b.textContent='Голоси героїв: '+(VO.on?'увімк.':'вимк.'); }; b.addEventListener('click',()=>{ VO.on=!VO.on; if(!VO.on) voStop(); try{ localStorage.setItem('volya_vo',VO.on?'on':'off'); }catch(err){} lab(); }); lab(); box.insertBefore(b,box.lastElementChild); })();
