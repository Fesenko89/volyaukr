/* ================= Audio ================= */
let AC=null, master=null, noiseBuf=null, muted=false, wind=null, MSENS=1, MUSVOL=1, SFXVOL=1;
function ac(){ if(AC) return AC; try{ AC=new (window.AudioContext||window.webkitAudioContext)(); master=AC.createGain(); master.gain.value=0.7*SFXVOL; master.connect(AC.destination);
  noiseBuf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate); const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; loadSample('land','sfx/land.wav'); }catch(err){AC=null;} return AC; }
/* recorded one-shots from sfx/; until a file has decoded (or if it fails) callers fall back to their synthesized sound */
const SAMPLES={};
function loadSample(name,url){ fetch(url).then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(b=>AC.decodeAudioData(b)).then(buf=>{ SAMPLES[name]=buf; }).catch(err=>console.warn('sfx',name,err)); }
function playSample(name,vol,rate){ if(!AC||muted||!SAMPLES[name]) return false; const s=AC.createBufferSource(), g=AC.createGain(); s.buffer=SAMPLES[name]; s.playbackRate.value=rate||1; g.gain.value=vol; s.connect(g); g.connect(master); s.start(); return true; }
function tone(type,f0,f1,dur,vol,delay){ if(!AC||muted) return; const t=AC.currentTime+(delay||0); const o=AC.createOscillator(), g=AC.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+0.01); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+0.05); }
function noise(dur,f0,f1,q,vol){ if(!AC||muted) return; const t=AC.currentTime; const s=AC.createBufferSource(); s.buffer=noiseBuf; const f=AC.createBiquadFilter(); f.type='bandpass'; f.Q.value=q; f.frequency.setValueAtTime(f0,t); f.frequency.exponentialRampToValueAtTime(f1,t+dur); const g=AC.createGain(); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); s.connect(f); f.connect(g); g.connect(master); s.start(t,Math.random()); s.stop(t+dur+0.05); }
const sfx={
  swing:()=>noise(0.16,900,2600,1.4,0.35), hit:()=>{tone('sine',150,50,0.16,0.5); noise(0.07,3200,1200,0.9,0.28);},
  bow:k=>{tone('triangle',300+k*120,140,0.2,0.3); noise(0.1,2000,4000,2,0.12);}, draw:()=>noise(0.35,400,900,3,0.08),
  block:()=>{tone('square',900,600,0.08,0.08); noise(0.05,4000,2500,2,0.15);},
  hurt:()=>{tone('sawtooth',190,80,0.28,0.2); noise(0.12,600,300,1,0.3);},
  neigh:()=>{tone('sawtooth',720,420,0.55,0.07); tone('sawtooth',760,380,0.5,0.05,0.05);},
  will:()=>{[392,494,587].forEach((f,i)=>tone('sine',f,f,0.9,0.09,i*0.08));},
  kill:()=>tone('sine',100,40,0.35,0.35), fire:()=>noise(0.6,300,1500,0.6,0.3),
  horn:()=>{tone('sawtooth',110,98,1.4,0.1); tone('sawtooth',165,147,1.4,0.05);},
  hoof:v=>noise(0.05,260,120,1.2,0.07*v), dig:()=>noise(0.12,500,300,1,0.15)
};
function startWind(){ if(!AC||wind) return; const s=AC.createBufferSource(); s.buffer=noiseBuf; s.loop=true; const f=AC.createBiquadFilter(); f.type='lowpass'; f.frequency.value=420; const g=AC.createGain(); g.gain.value=0.06; const lfo=AC.createOscillator(), lg=AC.createGain(); lfo.frequency.value=0.13; lg.gain.value=0.035; lfo.connect(lg); lg.connect(g.gain); s.connect(f); f.connect(g); g.connect(master); s.start(); lfo.start(); wind=s; }

