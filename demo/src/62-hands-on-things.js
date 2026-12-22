/* ======================================================================
   62. HANDS ON THINGS, NOT THROUGH THEM. A clip knows nothing of the thing it was made for, so palms went through the hide, the roll of felt
   and the rim of the cauldron. After the clip has posed a worker, each hand that has gone too deep is brought back to the surface.
   tools/look/clipscan.js finds such places: it follows the limbs of everybody in the camp and looks for what they cross
   ====================================================================== */
const TOUCH=[];   // {e, fix(p: the hand, side) -> true when p was moved}
{ const at=n=>campNPC.find(e=>e&&e.who===n), by=(job,x,z)=>campNPC.find(e=>e&&e.job===job&&Math.hypot(e.pos.x-x,e.pos.z-z)<3);
  /* the girl at the drying rack strokes the hide with open palms */
  { const x=CAMP.x-9, z=CAMP.z-6, e=by('groom',x,z); if(e){ const f=0.17; e.pos.z=z+0.70; if(e.base) e.base.z=e.pos.z; e.home&&(e.home.z=e.pos.z); TOUCH.push({e,fix:(p)=>{ const lim=z+0.02+f; if(p.z>=lim) return false; p.z=lim; return true; }}); } }
  /* a hide pegged out in a leaning frame */
  { const e=at('Кожум\'ячка'); if(e){ const hx=CC(-19,-13), n=new V(Math.sin(0.4),0,Math.cos(0.4)); TOUCH.push({e,job:'scrape',fix:(p)=>{ const y=p.y-groundH(hx.x,hx.z), d=(p.x-hx.x)*n.x+(p.z-hx.z)*n.z+(y-0.9)*0.149+0.02, lim=0.12; if(d>=lim||y>1.7) return false; p.addScaledVector(n,lim-d); return true; }}); } }
  /* the cook's ladle goes over the rim, and so does her hand */
  { const e=G.cook; if(e){ const k=CC(-7,5); TOUCH.push({e,job:'stir',fix:(p,s)=>{ const lim=groundH(k.x,k.z)+1.40, d=Math.hypot(p.x-k.x,p.z-k.z); if(d>0.95||p.y>=lim) return false; p.y=lim; return true; }}); } }
  /* palms lie on the roll of felt */
  for(const e of campNPC) if(e&&e.felt&&e.job==='feltRoll') TOUCH.push({e,out:0.9,fix:(p)=>{ const c=e.felt.roll.position, u=(p.x-c.x)*e.felt.dx+(p.z-c.z)*e.felt.dz, h=p.y-c.y, d=Math.hypot(u,h), r=0.26+0.125; if(d>=r&&h>0) return false; const a=Math.max(0.55,Math.atan2(Math.max(h,0.01),-u)); const nu=-Math.cos(a)*r, nh=Math.sin(a)*r; p.x+=e.felt.dx*(nu-u); p.z+=e.felt.dz*(nu-u); p.y=c.y+nh; return true; }});
}
{ const T=new V(), _p=FEAT.post; FEAT.post=function(real){ _p(real); for(const q of TOUCH){ const e=q.e, h=e.h; if(!h||!h.ikB||e.dead||e.asleep||!h.root.visible||e.talking&&q.job||Math.hypot(e.pos.x-camera.position.x,e.pos.z-camera.position.z)>38) continue; if(q.job==='scrape'&&Math.hypot(e.pos.x-(CAMP.x-19),e.pos.z-(CAMP.z-13))>1.6) continue; h.root.updateMatrixWorld(true);
      for(const s of ['L','R']){ if(!h.ikB[s]) continue; (s==='L'?h.handL:h.handR).getWorldPosition(T); if(q.fix(T,s)) osHand(h,s,T,{out:q.out||0.9}); } } }; }
