/* =====================================================================================================
   HOW A CHOICE LOOKS. No boxes: lines of speech beside the speaker. The line under the hand is lit by a stroke of gold paint and
   marked with a bronze arrowhead, and only it says what it means. Mouse, 1-3, arrows or W/S with Enter or E, or a tap.
   The same look serves the answers (49), the prisoner (index.html) and the plan of the raid (45).
   ===================================================================================================== */
{ const u=s=>"url(\"data:image/svg+xml,"+encodeURIComponent(s)+"\")";
  const tip=u('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 24"><path fill="#f2c65c" d="M39 12C31 9.500 24 5 15 2.500c2 3 2.600 5 2.700 7H9V7.500L1 12l8 4.500V14.500h8.700c-.1 2-.7 4-2.700 7C24 19 31 14.500 39 12z"/><path fill="#8a5a1c" d="M37 12H12l3-.8z"/></svg>');
  const orn=u('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 22" fill="none" stroke="#d6a848" stroke-width="1.700" stroke-linecap="round"><path d="M2 11h10M66 11h232" stroke-width="1" opacity=".55"/><path d="M14 11c6-10 17-9 17-2 0 5-7 5-7 1M31 9c2 9 13 9 15 0M46 9c0-7 11-8 17 2M53 10c0 4-7 4-7-1M27 17c6 4 17 4 23 0"/><circle cx="38.500" cy="5" r="1.600" fill="#d6a848" stroke="none"/></svg>');
  const brush=u('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 80" preserveAspectRatio="none"><path d="M4 40C10 14 60 8 150 10s250-6 446 2c-30 4-60 6-90 8 40 2 60 4 86 8-60 4-70 6-110 9 40 2 60 6 80 9-60 4-90 6-140 9 20 2 40 5 50 9C340 72 160 76 90 72 30 70-2 62 4 40z"/></svg>');
  const st=document.createElement('style'), B=':is(#askBox,#choice,#planBox) .choice-box';
  st.textContent=`#askBox#askBox,#choice#choice,#planBox#planBox{justify-content:flex-end;align-items:center;padding:24px max(5vw,env(safe-area-inset-right,0px)) 24px 24px;background:linear-gradient(270deg,rgba(12,8,12,.93),rgba(12,8,12,.88) 26%,rgba(12,8,12,.72) 42%,rgba(12,8,12,.42) 54%,rgba(12,8,12,.16) 64%,rgba(12,8,12,.04) 72%,rgba(12,8,12,0) 80%)}
#askBox[hidden],#choice[hidden],#planBox[hidden]{display:none!important}
${B}{width:min(540px,46vw);gap:0}
${B} h3{font-size:32px;line-height:1.1;color:var(--gold);text-shadow:0 2px 8px rgba(0,0,0,.8)}
${B} h3::after{content:"";display:block;height:22px;margin:7px 0 9px -2px;background:${orn} left center/300px 22px no-repeat}
${B} p{color:var(--ink);font-size:21px;line-height:1.4;font-style:italic;margin:0 0 20px;text-shadow:0 1px 4px #000}
${B} .o{gap:0!important}
${B} button{position:relative;display:block;width:100%;background:none;border:0;border-radius:0;box-shadow:none;outline:0;padding:11px 34px 11px 46px;font:500 21px/1.35 var(--body);color:rgba(242,232,213,.8);text-shadow:0 1px 4px #000;cursor:pointer;transition:color .16s,padding .16s;animation:chIn .34s both}
${B} button:nth-of-type(2){animation-delay:.07s}${B} button:nth-of-type(3){animation-delay:.14s}${B} button:nth-of-type(4){animation-delay:.21s}
${B} button::before{content:"";position:absolute;inset:0 -4vw 0 -6px;z-index:-1;background:linear-gradient(90deg,rgba(150,44,24,.92),rgba(132,40,22,.72) 45%,rgba(96,30,18,.3) 80%,rgba(80,24,16,0));-webkit-mask:${brush} center/100% 100% no-repeat;mask:${brush} center/100% 100% no-repeat;transform:scaleX(0);transform-origin:left;opacity:0;transition:transform .24s cubic-bezier(.2,.8,.3,1),opacity .16s}
${B} button::after{content:"";position:absolute;left:4px;top:16px;width:32px;height:19px;background:${tip} center/contain no-repeat;opacity:0;transform:translateX(-12px);transition:transform .22s,opacity .16s;filter:drop-shadow(0 1px 2px #000)}
${B}{position:relative;z-index:0}${B} button.lit,${B} button.lit:hover{color:#fff6e2;padding-left:50px}
${B} button.lit::before{transform:none;opacity:1}${B} button.lit::after{transform:none;opacity:1}
${B} button kbd{position:absolute;left:14px;top:13px;border:0;background:none;box-shadow:none;padding:0;min-width:0;font:500 15px/1.6 var(--body);color:rgba(242,198,92,.6);transition:opacity .12s}${B} button.lit kbd{opacity:0}
${B} button small{display:block;max-height:0;margin:0;overflow:hidden;opacity:0;font-size:16px;line-height:1.35;color:#f0d59c;transition:max-height .22s,opacity .22s,margin .22s}${B} button.lit small{max-height:64px;margin-top:3px;opacity:1}
${B} button:disabled{opacity:.42}
body.choosing #hud,body.choosing #touch,body.choosing .ind{opacity:0!important}@keyframes chIn{from{opacity:0;translate:26px 0}to{opacity:1;translate:0 0}}
@media (max-aspect-ratio:115/100){#askBox#askBox,#choice#choice,#planBox#planBox{align-items:flex-end;justify-content:center;padding:16px 18px calc(26px + env(safe-area-inset-bottom,0px));background:linear-gradient(0deg,rgba(12,8,12,.93),rgba(12,8,12,.7) 42%,rgba(12,8,12,0) 72%)}${B}{width:min(560px,100%)}}
@media (max-height:480px){${B} h3{font-size:20px}${B} h3::after{height:15px;margin:3px 0 4px;background-size:204px 15px}${B} p{font-size:15px;margin-bottom:8px}${B} button{font-size:15.500px;padding:6px 20px 6px 40px}${B} button::after{top:8px;width:26px;height:16px}${B} button kbd{top:6px}${B} button small{font-size:13px}}
@media (hover:none){${B} button small{max-height:64px;opacity:.8;margin-top:2px}}
@media (prefers-reduced-motion:reduce){${B} button,${B} button::before,${B} button::after,${B} button small{animation:none;transition:none}}`;
  document.head.appendChild(st); }
const CHO={box:null,i:0};
function chButtons(el){ return [...el.querySelectorAll('.choice-box button')]; }
function chLight(el,i){ const L=chButtons(el); if(!L.length) return; i=clamp(i,0,L.length-1); if(CHO.box===el&&CHO.i!==i&&L[i]&&!L[i].disabled) tone('triangle',520,560,0.035,0.012); CHO.box=el; CHO.i=i; L.forEach((b,k)=>b.classList.toggle('lit',k===i)); }
function chOpen(){ if(G.state!=='choice') return null; for(const id of ['askBox','choice','planBox']){ const e=document.getElementById(id); if(e&&!e.hidden) return e; } return null; }
document.addEventListener('pointermove',e=>{ if(e.pointerType==='touch') return; const b=e.target.closest&&e.target.closest('.choice-box button'), el=chOpen(); if(b&&el&&el.contains(b)&&!b.disabled&&!b.classList.contains('lit')) chLight(el,chButtons(el).indexOf(b)); });
window.addEventListener('keydown',e=>{ const el=chOpen(); if(!el) return; const d={ArrowDown:1,KeyS:1,ArrowUp:-1,KeyW:-1}[e.code], pick=e.code==='Enter'||e.code==='KeyE'; if(!d&&!pick) return; e.preventDefault(); e.stopPropagation(); const L=chButtons(el); if(d){ let i=CHO.box===el?CHO.i:0; for(let k=0;k<L.length;k++){ i=(i+d+L.length)%L.length; if(!L[i].disabled) break; } chLight(el,i); return; } if(!e.repeat&&L[CHO.i]&&!L[CHO.i].disabled) L[CHO.i].click(); },true);
/* the two older choices open by themselves: their first line is lit when they appear */
{ let was=null; const _p=FEAT.post; FEAT.post=function(real){ _p(real); const el=chOpen(); if(el!==was){ was=el; document.body.classList.toggle('choosing',!!el); if(el&&(CHO.box!==el||!chButtons(el).some(b=>b.classList.contains('lit')))) chLight(el,0); } }; }
