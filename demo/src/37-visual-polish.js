/* ======================================================================
   37. VISUAL POLISH: a cleaner picture, small dust, a clock that does not sit on the buttons
   ====================================================================== */

// ---------- grading: the final pass lifted the shadows by 7 % and brightened everything again on top,
// so the darkest pixel of a sunny scene sat at a third of white and the steppe looked washed out ----------
if(FIN){ const m=FIN.material; let fs=m.fragmentShader;
  fs=fs.replace('c=c+(0.07-c*0.07)*(1.-smoothstep(0.,0.35,l));','c=c+(0.025-c*0.025)*(1.-smoothstep(0.,0.35,l));')
       .replace('c=pow(c,vec3(0.94))*1.04;','c=pow(c,vec3(0.98))*1.02;')
       .replace('c=mix(vec3(l),c,uSat);','c=mix(vec3(l),c,uSat*1.03);');
  if(fs!==m.fragmentShader){ m.fragmentShader=fs; m.needsUpdate=true; } }

// ---------- ground dust: its own small particles ----------
// rolls, steps, falls and hooves used the chimney smoke, whose every puff is 6.5 m wide: near the camera a dodge
// became a flat wall of dust that hid Argis. Short-lived puffs close to the ground now go to a 2 m system.
const dust=PSys(isTouch?260:420,2.0,false,0.34);
{ const _emit=smoke.emit; smoke.emit=function(x,y,z,vx,vy,vz,life){
    if(life<=2.2&&y-groundH(x,z)<1.6) return dust.emit.apply(dust,arguments);
    return _emit.apply(this,arguments); }; }
{ const _p=FEAT.post; FEAT.post=function(real){ _p(real); dust.update(real); }; }

// ---------- the time of day sits beside the sound and pause buttons instead of on top of them ----------
{ const corner=document.querySelector('#hud .corner'); if(corner&&clockEl){
    const st=document.createElement('style'); st.textContent='#hud .corner .clock{align-self:center;padding:0 4px;font:600 12px/1 var(--body);letter-spacing:.08em;text-transform:uppercase;color:var(--muted);text-shadow:0 1px 3px #000}#hud .corner .clock:empty{display:none}';
    document.head.appendChild(st); clockEl.removeAttribute('style'); clockEl.className='clock'; corner.insertBefore(clockEl,corner.firstChild); } }
