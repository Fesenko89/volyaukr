/* ================= World layout ================= */
/* Compass: north is +z, WEST is +x (three.js is right-handed: facing north, +x lies on the left hand). */
const CAMP={x:-10,z:430}, LOOK={x:-30,z:10}, PCAMP={x:32,z:-80}, WELL={x:4,z:-44}, RAVINE={x:-80,z:-50}, FIELD={x:80,z:-44};
const NETA={x:-186,z:514,R:18};
const ARENA_EXCL=[{x:NETA.x,z:NETA.z,R:25},{x:CAMP.x-28,z:CAMP.z-84,R:9.6},{x:CAMP.x-56,z:CAMP.z-78,R:8.2},{x:PCAMP.x-26,z:PCAMP.z+40,R:10.4},{x:CAMP.x+86,z:CAMP.z+50,R:9.8},{x:CAMP.x-8,z:CAMP.z-102,R:6.6},{x:CAMP.x-90,z:CAMP.z+14,R:9.4},{x:CAMP.x-44,z:CAMP.z-116,R:9.2},{x:CAMP.x+58,z:CAMP.z+86,R:13},{x:CAMP.x+74,z:CAMP.z+86,R:11}];
/* THE SECOND LAND: the high right bank of the Borysthenes, two days' ride west of the camp. It has the same measure (480 x 800 m) and lies far off along x,
   beyond sight. Local coordinates are (x-LND.x, z). East (-x) is the river, the length of a real Dnipro across: 760 m; the village of the ploughmen stands above it */
const LND={x:8192,W:760,z:222}, inLand=x=>x>4000;
const shoreX=z=>-82+14*Math.sin(z*0.011+0.6)+5*Math.sin(z*0.037), farShoreX=z=>-82-LND.W+34*Math.sin(z*0.006+2)+9*Math.sin(z*0.027);
const SELO={x:LND.x+75,z:190,R:37,wall:33.5,gates:[-1.45,0.25],field:{x0:LND.x,x1:LND.x+30,z0:165,z1:192},
  /* pits, the oven, the threshing floor: place and radius */ pits:[[-5,-6.5,1.3],[-1.6,-8.6,1.3],[2.2,-6.4,1.3],[5,-9,1.3],[-7.6,-10,1.3],[-9.3,-10.6,1.2],[3,10,1.7],[13.4,-8.6,3.8]],
  /* houses: place in the frame of the village, length, depth */ huts:[[-19,1,8.6,5.6,0],[-9,20.5,7.2,5.0,1],[10,20.5,6.6,4.8,1],[-9,-20.5,8.0,5.2,1],[11,-20.5,6.4,4.8,1],[1.4,-22.6,5.6,4.4,1]]}; ARENA_EXCL.push(SELO);
/* a clear spot in the ravine: no tall grass, the ground stays as it is (act III, 67g) */
/* a trunk: a foot spread into roots, a bend, boughs that go up into the crown; the bark is cut by long cracks */
function trunkGeo(){ const P=[], U=[], I=[], tube=(pts,rad,ns,flare)=>{ const b=P.length/3; for(let i=0;i<pts.length;i++){ const t=i/(pts.length-1), d=new V().subVectors(pts[Math.min(i+1,pts.length-1)],pts[Math.max(i-1,0)]).normalize(), X=new V(1,0,0).addScaledVector(d,-d.x).normalize(), Z=new V().crossVectors(X,d); for(let k=0;k<=ns;k++){ const a=k/ns*Math.PI*2, r=rad(t,a), c=pts[i], cx=Math.cos(a)*r, cz=Math.sin(a)*r; P.push(c.x+X.x*cx+Z.x*cz,c.y+X.y*cx+Z.y*cz,c.z+X.z*cx+Z.z*cz); U.push(k/ns*(flare?2:1),t*(flare?2:1)); } } const w=ns+1; for(let i=0;i<pts.length-1;i++) for(let k=0;k<ns;k++){ const q=b+i*w+k; I.push(q,q+w,q+1,q+1,q+w,q+w+1); } };
  const H=[]; for(let i=0;i<=11;i++){ const t=i/11, h=t*t*0.45+t*0.55; H.push(new V(0.07*Math.sin(h*3.1),-1.55+h*2.95,0.05*Math.sin(h*4.3+1)-0.042)); }
  tube(H,(t,a)=>{ const f=Math.pow(Math.max(0,1-t*2.3),2.4); return (0.215-0.085*t)*(1+0.07*Math.sin(a*3+t*5)+0.04*Math.sin(a*7-t*9))+f*(0.10+0.13*Math.pow(Math.max(0,Math.cos(a*2.5+0.6)),2)); },16,true);
  for(const [h,a,l,r] of [[0.55,0.4,1.35,0.07],[0.80,2.5,1.25,0.065],[1.0,4.4,1.3,0.075],[1.25,5.7,1.0,0.055]]){ const o=new V(0.05,h,0), q=[]; for(let i=0;i<5;i++){ const t=i/4, d=l*0.62*Math.pow(t,0.85); q.push(new V(o.x+Math.sin(a+t*0.4)*d,o.y+l*(0.35*t+0.4*t*t),o.z+Math.cos(a+t*0.4)*d)); } tube(q,t=>r*(1-0.62*t),7,false); }
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(P,3)); g.setAttribute('uv',new T3.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals(); return g; }
function barkMat(){ const mk=(hgt)=>{ const c=document.createElement('canvas'); c.width=128; c.height=256; const x=c.getContext('2d'), r=mulberry(77); x.fillStyle=hgt?'#999':'#6d5b49'; x.fillRect(0,0,128,256); for(let i=0;i<150;i++){ const u=r()*128, v=r()*256, l=26+r()*60, w=1.2+r()*3.2, d=r(); for(const o of [-128,0,128]) for(const q of [-256,0,256]){ x.strokeStyle=hgt?'rgba(0,0,0,.55)':'rgba(44,33,24,'+(0.35+d*0.35)+')'; x.lineWidth=w; x.beginPath(); x.moveTo(u+o,v+q); x.bezierCurveTo(u+o+6*(d-0.5),v+q+l*0.3,u+o-9*(d-0.5),v+q+l*0.6,u+o+4*(d-0.5),v+q+l); x.stroke(); x.strokeStyle=hgt?'rgba(255,255,255,.35)':'rgba(140,120,98,.30)'; x.lineWidth=1; x.beginPath(); x.moveTo(u+o+w*0.8,v+q); x.lineTo(u+o+w*0.8,v+q+l*0.9); x.stroke(); } } const t=new T3.CanvasTexture(c); t.wrapS=t.wrapT=T3.RepeatWrapping; if(!hgt) t.colorSpace=T3.SRGBColorSpace; t.anisotropy=4; return t; }; return new T3.MeshStandardMaterial({map:mk(false),bumpMap:mk(true),bumpScale:2.2,roughness:0.95}); }
/* RAVSPOT: where Bort dies; (150, the near bank): the landing before the bridge on the Danube (51-scorched-steppe.js); no wild bushes in either */
const RAVSPOT={x:-94,z:-59,R:3.8,soft:true}; ARENA_EXCL.push(RAVSPOT,{x:158,z:28,R:4.4,soft:true},{x:-140,z:-186,R:9,soft:true},{x:160,z:470,R:14,soft:true},{x:PCAMP.x,z:PCAMP.z-31,R:7.5,soft:true},{x:-63,z:143,R:12,soft:true},{x:56,z:292,R:7.5,soft:true},{x:8224.6,z:187.4,R:3.4,soft:true},{x:8227.6,z:176.5,R:4.4,soft:true},{x:49.5,z:281,R:4.6,soft:true});
const LROAD=[{x:-8,z:-196},{x:-16,z:-120},{x:-6,z:-40},{x:-15,z:50},{x:-9,z:130},{x:-11,z:198},{x:20,z:198.5},{x:42,z:194}], LDOWN=[{x:-11,z:198},{x:-38,z:214},{x:-60,z:221},{x:-80,z:223}], WROAD=[{x:44,z:414},{x:104,z:396},{x:160,z:398},{x:236,z:392}];
const WPOST={x:163,z:401};
/* THE THIRD PLACE: a glade in the Black forest, a day's ride north of the village. A round of 60 m with its own ground (67d), far off along x */
const FC={x:LND.x+2400,z:160,R:59}, inFor=x=>x>LND.x+1500;
function forH(x,z){ const q=Math.hypot(x,z-9); return 12+(Math.sin(x*0.07)*Math.cos(z*0.06)*0.9+Math.sin(x*0.21+z*0.17)*0.16)*smooth(13,30,q)+2.2*smooth(38,90,q); }
const inWheat=(x,z,m)=>x>SELO.field.x0-m&&x<SELO.field.x1+m&&z>SELO.field.z0-m&&z<SELO.field.z1+m;
/* THE ISTROS (51b): the low left bank, 780 m of water to the south, the high right bank. Local measure: a goes west to east, b to the south, towards the water;
   the edge of the water at the bridge is b = -10 */
const DN={x:-8192,z:0,W:780}, inDan=x=>x<-4000;
function danE(a,b){ return b+10-(5*Math.sin(a*0.011+0.7)+2.5*Math.sin(a*0.037+1))*smooth(16,70,Math.abs(a)); }   /* how far out into the water */
const danW=a=>DN.W+22*Math.sin(a*0.0061)+9*Math.sin(a*0.023+2);
function danH(a,b){ const e=danE(a,b), n=Math.sin(a*0.043+1)*Math.cos(b*0.037)*0.5+Math.sin(a*0.11+b*0.08)*0.22;
  if(e<=0){ const s=-e, q=smooth(9,44,Math.hypot(a,(b+18)*1.2)); return WATER_Y+Math.min(s*0.13,1.15)+smooth(8,60,s)*(0.45+n*q)+n*0.5*q*smooth(5,14,s)+7*smooth(260,1100,s)*(0.7+0.3*Math.sin(a*0.004)); }
  const f=e-danW(a); if(f>0) return WATER_Y+Math.min(f*0.25,3)+(52+16*Math.sin(a*0.0052+1)+9*Math.sin(a*0.017)+n*5)*smooth(14,170,f)+55*smooth(170,900,f)*(0.6+0.4*Math.sin(a*0.0031+2)); return WATER_Y-Math.min(7.5,Math.min(e*0.125,-f*0.2)); }
/* how far a point is from the axis of the water: under 9 it is the bed, about 9 to 12 the edge, more is the bank */
function riverVd(x,z){ return inDan(x)?Math.max(0,9.5-danE(DN.x-x,DN.z-z)):inLand(x)?Math.max(0,9.5+x-LND.x-shoreX(z)):Math.abs(z-riverZ(x)); }
/* 0 in a gate, 1 where the palisade stands */
function seloShut(x,z){ const a=Math.atan2(x-SELO.x,z-SELO.z); let k=1; for(const g of SELO.gates){ const e=Math.abs(Math.atan2(Math.sin(a-g),Math.cos(a-g)))*SELO.wall; k=Math.min(k,smooth(2.2,4.4,e)); } return k; }
function seloBank(x,z,d){ const k=seloShut(x,z), a=(d-33.9)/2.6, b=(d-40.1)/2.2; return k*(1.45*Math.exp(-a*a)-0.95*Math.exp(-b*b)); }
function landH(x,z){ const s=x-shoreX(z), n=Math.sin(x*0.031+1)*Math.cos(z*0.027)*1.1+Math.sin(x*0.09+z*0.07)*0.35+Math.sin(z*0.012-x*0.008)*1.3;
  if(s<0){ const f=farShoreX(z)-x; if(f>0) return WATER_Y+Math.min(f*0.03,1.8)+9*smooth(150,900,f)*(0.6+0.4*Math.sin(z*0.004+x*0.002))+n*0.5*smooth(20,120,f); return WATER_Y-Math.min(7,Math.min(-s,-f)*0.13); }
  const L=1-smooth(12,40,Math.abs(z-LND.z)), w=Math.sin(z*0.051)*3+Math.sin(z*0.13+1)*1.6, a=lerp(13+w,7,L), b=lerp(31+w,60,L), k=smooth(a,b,s), foot=WATER_Y+Math.min(s*0.085,1.25);
  return lerp(foot,8.6+n*smooth(b,b+22,s),k)+16*smooth(150,460,x)*(0.55+0.45*Math.sin(z*0.007+x*0.005)); }
/* where feet, hooves and carts have worn the yard bare: 0 grass .. 1 earth. Grass stays along the fence and in islands between the paths */
function seloBare(x,z){ if(inFor(x)) return 1; const dx=x-SELO.x, dz=z-SELO.z, d=Math.hypot(dx,dz); if(d>46) return inLand(x)?1-smooth(3.4,5.6,Math.hypot(x-LND.x-110,z+60)):0; /* the camping place on the way */ const g=SELO.gates[0], ux=Math.sin(g), uz=Math.cos(g), a=dx*ux+dz*uz, b=-dx*uz+dz*ux; let k=0; for(const h of SELO.huts){ const w=(h[4]?h[2]:h[3])/2, t=(h[4]?h[3]:h[2])/2, e=Math.max(Math.abs(a-h[0])-w,Math.abs(b-(-h[1]))-t,0), f=Math.max(Math.abs(a-h[0])-w,Math.abs(b-h[1])-t,0); k=Math.max(k,1-smooth(0.5,2.6,Math.min(e,f))); }
  for(const q of SELO.pits) k=Math.max(k,1-smooth(q[2],q[2]+1,Math.min(Math.hypot(a-q[0],b-q[1]),Math.hypot(a-q[0],b+q[1]))));
  k=Math.max(k,1-smooth(1.6,3.4,Math.abs(b-1.5*Math.sin(a*0.12)))*1, 1-smooth(1.3,3,Math.abs(a-1-1.5*Math.sin(b*0.15)))); const n=0.5+0.28*Math.sin(x*0.61+Math.cos(z*0.47)*2)+0.22*Math.sin(z*0.83-x*0.52); k=Math.max(k,smooth(0.42,0.75,n)*(1-smooth(20,30,d)),(1-smooth(4,11,d))*0.9); if(d>30) k=Math.max(k*(1-smooth(29,33,d)),seloShut(x,z)*0.35*(1-smooth(35,46,d))); return clamp(k,0,1); }
const inArena=(x,z)=>ARENA_EXCL.some(a=>a!==SELO&&Math.hypot(x-a.x,z-a.z)<a.R)||inLand(x)&&seloBare(x,z)>0.55||inLand(x)&&inWheat(x,z,0.3);
const RAV_A={x:-104,z:-26}, RAV_B={x:-62,z:-80};
/* the long road: the home camp is far to the north, across a river, the Persians far to the south */
function riverZ(x){ return x>4000?-1e5:236+Math.sin(x*0.017)*14+Math.sin(x*0.051+1)*4; }
const FORD={x:-20,z:riverZ(-20)};
const SHRINE={x:46,z:326}, REFUGE={x:-36,z:168}, TARP={x:-100,z:110}, DOZOR={x:4,z:74}, SAIGA={x:CAMP.x+150,z:CAMP.z+92}, LOSTK={x:CAMP.x-130,z:CAMP.z+30};
const TRAIL=[{x:CAMP.x,z:CAMP.z-28},{x:-4,z:350},{x:-14,z:290},{x:FORD.x,z:FORD.z+16},{x:FORD.x,z:FORD.z-16},{x:-16,z:190},{x:-26,z:130},{x:-20,z:70},{x:-26,z:30}];
const KURGANS=[[LOOK.x,LOOK.z,16,8],[62,42,10,3.5],[-72,72,12,4],[100,-118,14,5],[-130,-90,12,4],[SHRINE.x,SHRINE.z,24,6.5,7.5],[78,250,11,4],[-118,300,14,5],[70,410,10,3],[-150,160,12,4],[120,140,10,3.5],[-60,520,12,4],[-140,-186,25,9.5]];
/* burnt by the river side the Persians come from; in the first summer nothing burns round the camp */
const SCORCH=[[-125,-15],[118,18],[-40,-150],[148,-92],[60,120],[-150,40],[160,470]];   // the last is a bare patch in the grass until the raid of act II: then uAshK blackens it (67h-ash.js)
const ASH_U={value:0};
const WB={x0:-215,x1:215,z0:-210,z1:548};
function clampWorld(p){ if(inDan(p.x)){ p.x=clamp(p.x,DN.x-150,DN.x+150); p.z=clamp(p.z,DN.z-800,DN.z+120); return; } if(inFor(p.x)){ const dx=p.x-FC.x, dz=p.z-FC.z, d=Math.hypot(dx,dz); if(d>FC.R){ p.x=FC.x+dx/d*FC.R; p.z=FC.z+dz/d*FC.R; } return; } if(inLand(p.x)){ p.z=clamp(p.z,-214,542); p.x=clamp(p.x,LND.x+shoreX(p.z)-72,LND.x+214); return; } p.x=clamp(p.x,WB.x0,WB.x1); p.z=clamp(p.z,WB.z0,WB.z1); }
const roadD=(L,x,z,d)=>{ for(let i=0;i<L.length-1;i++){ const a=L[i], b=L[i+1]; if(Math.abs(z-(a.z+b.z)/2)>Math.abs(a.z-b.z)/2+10) continue; d=Math.min(d,segDist(x,z,a,b)); } return d; };
function trailDist(x,z){ if(inLand(x)) return roadD(LROAD,x-LND.x,z,roadD(LDOWN,x-LND.x,z,1e9)); let d=x>30&&z>370?roadD(WROAD,x,z,1e9):1e9; for(let i=0;i<TRAIL.length-1;i++){ const a=TRAIL[i], b=TRAIL[i+1]; if(Math.abs(z-(a.z+b.z)/2)>Math.abs(a.z-b.z)/2+10) continue; d=Math.min(d,segDist(x,z,a,b)); } return d; }
function segDist(x,z,a,b){const vx=b.x-a.x,vz=b.z-a.z,wx=x-a.x,wz=z-a.z;const t=clamp((wx*vx+wz*vz)/(vx*vx+vz*vz),0,1);return Math.hypot(wx-vx*t,wz-vz*t);}
function groundH(x,z){ let h=groundH0(x,z);
  for(const a of ARENA_EXCL){ if(a.soft) continue; const dx=x-a.x, R=a.R+16; if(dx>=R||dx<=-R) continue; const dz=z-a.z, d=Math.sqrt(dx*dx+dz*dz); if(d<R){ if(a.h0===undefined) a.h0=groundH0(a.x,a.z); h=lerp(a.h0,h,smooth(a.R+1.8,a.R+16,d)); if(a===SELO&&d>28&&d<44) h+=seloBank(x,z,d); } }
  return h; }
function groundH0(x,z){ if(inDan(x)) return danH(DN.x-x,DN.z-z); if(inFor(x)) return forH(x-FC.x,z-FC.z); if(inLand(x)) return landH(x-LND.x,z);
  let h=Math.sin(x*0.045)*Math.cos(z*0.04)*2.2+Math.sin(x*0.13+z*0.09)*0.7+Math.cos(z*0.17-x*0.07)*0.45;
  h+=Math.sin(x*0.011+1.3)*Math.cos(z*0.009)*3.2;
  const flat=Math.min(smooth(66,112,Math.hypot(x-CAMP.x,z-CAMP.z)),smooth(12,34,Math.hypot(x-PCAMP.x,z-PCAMP.z)));
  h*=0.2+0.8*flat;
  for(const q of KURGANS){ const qx=x-q[0], qr=q[2]; if(qx>=qr||qx<=-qr) continue; const qz=z-q[1], dd=Math.sqrt(qx*qx+qz*qz); if(dd<qr){const pl=q[4]||0; if(dd<=pl){ h=h*(pl?0.15:1)+q[3]; } else { const u=(dd-pl)/(q[2]-pl), c=Math.cos(u*Math.PI/2), s=pl?smooth(0,1,u):1; h=h*(pl?lerp(0.15,1,s):1)+q[3]*c*c; }}}
  const rd=segDist(x,z,RAV_A,RAV_B); if(rd<9){ const c=Math.cos(rd/9*Math.PI/2); h-=4.5*c*c; }
  const vd=Math.abs(z-riverZ(x));
  if(vd<26){ const near=1-smooth(8,26,vd); h=lerp(h,0.45+h*0.25,near);
    const fk=1-smooth(7,15,Math.abs(x-FORD.x)), bed=lerp(-2.1,-0.85,fk), w=1-smooth(3.5,12,vd); h=lerp(h,bed,w);
    h-=1.7*(1-fk)*(1-smooth(2.5,8.5,vd)); }
  const ex=Math.max(0,Math.abs(x)-222)/18, ez=Math.max(0,Math.max(-232-z,z-548))/10; h*=1-clamp(Math.max(ex,ez),0,1);
  return h;
}
const WATER_Y=-0.55; let RIVER=null;
function waterDepth(x,z){ return riverVd(x,z)<11?WATER_Y-groundH(x,z):-1; }
function scorchAt(x,z){ if(inLand(x)||inDan(x)) return 0; let b=0; for(const f of SCORCH){const dd=Math.hypot(x-f[0],z-f[1]); b=Math.max(b,1-smooth(6,22,dd));} return b;}


function canvasTex(w,h,draw,srgb){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new T3.CanvasTexture(c); if(srgb!==false) t.colorSpace=T3.SRGBColorSpace; t.anisotropy=4; return t; }
// trodden steppe: fine dust, pebbles, dry stems and small tufts, drawn so that the tile meets itself at the edges
function groundTex(){
  const t=canvasTex(512,512,(x,w,h)=>{ x.fillStyle='#d0c8b6'; x.fillRect(0,0,w,h); const wrap=(px,py,r,f)=>{ for(const dx of [0,-w,w]) for(const dy of [0,-h,h]) if(px+dx>-r&&px+dx<w+r&&py+dy>-r&&py+dy<h+r) f(px+dx,py+dy); };
    for(let i=0;i<150;i++){ const r=rand(20,75), v=Math.random()<0.5?[150,140,110]:[232,224,204]; wrap(Math.random()*w,Math.random()*h,r,(a,b)=>{ const g=x.createRadialGradient(a,b,0,a,b,r); g.addColorStop(0,'rgba('+v+',.16)'); g.addColorStop(1,'rgba('+v+',0)'); x.fillStyle=g; x.fillRect(a-r,b-r,r*2,r*2); }); }
    for(let i=0;i<9000;i++){ const v=120+Math.random()*130|0; x.fillStyle='rgba('+v+','+(v-7)+','+(v-20)+','+(0.12+Math.random()*0.25)+')'; const s=0.6+Math.random()*1.5; x.fillRect(Math.random()*w,Math.random()*h,s,s); }
    for(let i=0;i<150;i++){ const r=rand(1.2,3.4), v=140+Math.random()*90|0; wrap(Math.random()*w,Math.random()*h,6,(a,b)=>{ x.fillStyle='rgba(70,56,40,.35)'; x.beginPath(); x.ellipse(a+0.8,b+1,r,r*0.75,0,0,TAU); x.fill(); x.fillStyle='rgb('+v+','+(v-6)+','+(v-16)+')'; x.beginPath(); x.ellipse(a,b,r,r*0.75,0,0,TAU); x.fill(); }); }
    x.lineCap='round'; for(let i=0;i<1500;i++){ const l=3+Math.random()*9, a=Math.random()*TAU, k=Math.random(), c=k<0.45?'240,228,190':k<0.8?'128,118,78':'104,112,62', lw=0.5+Math.random()*0.8, al=0.25+Math.random()*0.35; wrap(Math.random()*w,Math.random()*h,14,(px,py)=>{ x.strokeStyle='rgba('+c+','+al+')'; x.lineWidth=lw; x.beginPath(); x.moveTo(px,py); x.quadraticCurveTo(px+Math.cos(a)*l*0.5+1.5,py+Math.sin(a)*l*0.5,px+Math.cos(a)*l,py+Math.sin(a)*l); x.stroke(); }); } });
  t.wrapS=t.wrapT=T3.RepeatWrapping; t.repeat.set(96,160); t.anisotropy=8; return t;
}
// a feather grass plant: thin leaves arching out of one root, silver plumes above them
function grassTex(){
  return canvasTex(256,256,(x,w,h)=>{ x.clearRect(0,0,w,h); x.lineCap='round';
    const bez=(a,b,c,t)=>(1-t)*(1-t)*a+2*t*(1-t)*b+t*t*c;
    for(let i=0;i<58;i++){ const s=rand(-1,1), bx=w*0.5+s*26+rand(-8,8), ex=bx+s*rand(30,84), top=h*rand(0.30,0.78), g=x.createLinearGradient(0,h,0,top), v=Math.random(); g.addColorStop(0,'#5d5836'); g.addColorStop(1,v<0.45?'#a8a164':v<0.8?'#c2b079':'#8b9252'); x.strokeStyle=g; x.lineWidth=rand(2.0,3.4); x.beginPath(); x.moveTo(bx,h); x.quadraticCurveTo(bx+s*14,top,ex,top+rand(0,26)); x.stroke(); }
    for(let i=0;i<21;i++){ const s=(i+0.5)/10.5-1+rand(-0.1,0.1), bx=w*0.5+s*20, ex=bx+s*rand(40,88)+rand(-6,10), top=8+s*s*46+rand(0,64), cx=bx+s*10, cy=top+50; x.strokeStyle='#a89a66'; x.lineWidth=2.2; x.beginPath(); x.moveTo(bx,h); x.quadraticCurveTo(cx,cy,ex,top); x.stroke();
      const n=54; for(let k=0;k<n;k++){ const t=0.52+0.48*k/n, px=bez(bx,cx,ex,t), py=bez(h,cy,top,t), l=0.7+1.9*Math.sin(Math.PI*Math.min(1,k/n*0.9+0.08)), d=k%2?1:-1; x.strokeStyle=k%3?'#d9c89c':'#bda877'; x.lineWidth=1.5; x.beginPath(); x.moveTo(px,py); x.lineTo(px+d*l*0.8,py-l*1.15); x.stroke(); } } });
}
function tuftGeo(){
  const parts=[0,Math.PI/2,Math.PI,3*Math.PI/2].map(r=>{ const g=new T3.PlaneGeometry(1.3,1.1); g.translate(0,0.55,0); g.rotateY(r); return g.toNonIndexed(); });
  const pos=[],uv=[],nor=[];
  for(const g of parts){ pos.push(...g.attributes.position.array); uv.push(...g.attributes.uv.array); for(let i=0;i<g.attributes.position.count;i++) nor.push(0,1,0); }
  const out=new T3.BufferGeometry(); out.setAttribute('position',new T3.Float32BufferAttribute(pos,3)); out.setAttribute('uv',new T3.Float32BufferAttribute(uv,2)); out.setAttribute('normal',new T3.Float32BufferAttribute(nor,3));
  return out;
}
const WIND_T={value:0}, STORM_U={value:0}, CLOUD_OFF={value:new T3.Vector2(0,0)}, CLOUD_K={value:0.3};
// shadows of drifting clouds over the steppe: a soft noise field scrolled with the wind, darkening ground and grass alike
// a tileable noise texture drawn once on a canvas: two lookups per pixel instead of procedural noise, light on weak GPUs
const CLOUD_TEX=(function(){ const N=128, d=new Float32Array(N*N); for(let k=0;k<14;k++){ const fx=1+((Math.random()*4)|0), fy=1+((Math.random()*4)|0), sx=Math.random()<0.5?-1:1, ph=Math.random()*TAU, am=1/(1+k*0.35); for(let y=0;y<N;y++) for(let x=0;x<N;x++) d[y*N+x]+=am*Math.sin((x*fx*sx+y*fy)/N*TAU+ph); }
  let mn=1e9,mx=-1e9; for(const v of d){ mn=Math.min(mn,v); mx=Math.max(mx,v); } const t=canvasTex(N,N,(c,w,h)=>{ const im=c.createImageData(w,h); for(let i=0;i<w*h;i++){ const v=((d[i]-mn)/(mx-mn))*255; im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=v; im.data[i*4+3]=255; } c.putImageData(im,0,0); },false);
  t.wrapS=t.wrapT=T3.RepeatWrapping; return t; })();
const CLOUD_GLSL=`uniform vec2 uCloudOff; uniform float uCloudK; uniform sampler2D uCloudTex; varying vec2 vCloudP;
float cloudShade(vec2 w){ vec2 p=w*0.0045+uCloudOff; float n=texture2D(uCloudTex,p).r*0.68+texture2D(uCloudTex,p*2.3+0.37).r*0.32; return smoothstep(0.55,0.75,n)*uCloudK; }`;
/* grass that has burned: one small texture over the steppe between the barrow and the river (red: burned, green: embers, blue: trodden down). The ground
   and every kind of grass read it, so a fire costs no rebuilding of the grass (see 51-scorched-steppe.js) */
const BURN={x0:-200,z0:12,cell:4,nx:100,nz:56,data:new Uint8Array(100*56*4),tex:null};
BURN.tex=new T3.DataTexture(BURN.data,BURN.nx,BURN.nz,T3.RGBAFormat); BURN.tex.magFilter=BURN.tex.minFilter=T3.LinearFilter; BURN.tex.needsUpdate=true;
const BURN_U={uBurn:{value:BURN.tex}}, BURN_UV=p=>'(('+p+'-vec2('+BURN.x0.toFixed(1)+','+BURN.z0.toFixed(1)+'))/vec2('+(BURN.nx*BURN.cell).toFixed(1)+','+(BURN.nz*BURN.cell).toFixed(1)+'))';
function cloudify(sh,instanced){ sh.uniforms.uBurn=BURN_U.uBurn; sh.uniforms.uCloudOff=CLOUD_OFF; sh.uniforms.uCloudK=CLOUD_K; sh.uniforms.uCloudTex={value:CLOUD_TEX};
  sh.vertexShader='varying vec2 vCloudP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(instanced?'#ifdef USE_INSTANCING\n vCloudP=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xz;\n#else\n vCloudP=(modelMatrix*vec4(transformed,1.0)).xz;\n#endif':' vCloudP=(modelMatrix*vec4(transformed,1.0)).xz;'));
  sh.fragmentShader=CLOUD_GLSL+'\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb*=1.0-cloudShade(vCloudP); vec2 bq=vCloudP+vec2(sin(vCloudP.y*1.9)+sin(vCloudP.y*0.73+vCloudP.x),sin(vCloudP.x*1.7)+sin(vCloudP.x*0.81-vCloudP.y))*0.75; vec4 brn=texture2D(uBurn,'+BURN_UV('bq')+'); float ashN=texture2D(uCloudTex,vCloudP*0.0137).r*0.40+texture2D(uCloudTex,mat2(0.79,0.61,-0.61,0.79)*vCloudP*0.053).r*0.38+texture2D(uCloudTex,mat2(0.42,-0.91,0.91,0.42)*vCloudP*0.171).r*0.22; vec3 ashC=mix(vec3(0.021,0.017,0.014)*(0.6+diffuseColor.g*2.0),vec3(0.115,0.104,0.092)*(0.55+diffuseColor.g*1.6),smoothstep(0.42,0.78,ashN)*(1.0-brn.g)); diffuseColor.rgb=mix(diffuseColor.rgb,ashC,brn.r*0.93);')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(1.0,0.3,0.05)*smoothstep(0.7,1.0,brn.g)*0.3+vec3(1.0,0.2,0.02)*brn.g*0.5*smoothstep(0.7,0.95,fract(sin(dot(floor(vCloudP*11.0),vec2(12.9898,78.233)))*43758.5453))*smoothstep(-0.2,0.9,sin(vCloudP.x*2.3+sin(vCloudP.y*1.7)*2.0)*sin(vCloudP.y*2.9+sin(vCloudP.x*1.3)*2.0))*1.7;').replace('#include <common>','#include <common>\nuniform sampler2D uBurn;'); }
let GRASS_UPDATE=()=>{}, RIDGE=null, GROUND_MESH=null;
const WIND_DIR=new V(0.86,0,0.5).normalize();
const obstacles=[];
const ROCK_GEO=(function(){ try{ if(!MODELS||!MODELS.rock) return null; let mesh=null; MODELS.rock.scene.updateMatrixWorld(true); MODELS.rock.scene.traverse(o=>{ if(!mesh&&o.isMesh) mesh=o; }); if(!mesh) return null;
  const g=mesh.geometry.clone(); g.applyMatrix4(mesh.matrixWorld); g.computeBoundingBox(); const b=g.boundingBox, c=new V(), sz=new V(); b.getCenter(c); b.getSize(sz);
  g.translate(-c.x,-b.min.y-0.25*sz.y,-c.z); const k=2/Math.max(sz.x,sz.y,sz.z); g.scale(k,k,k); g.computeVertexNormals(); return g; }catch(err){ return null; } })();
(function buildWorld(){
  /* one grid for both lands: the rows of the second follow the rows of the first, and the strip between them is left out */
  const SX=isTouch?160:240, SZ=isTouch?266:400, g=new T3.PlaneGeometry(480,800,SX,SZ*2+1); { const q=g.attributes.position, uv=g.attributes.uv, ix=g.index; for(let r=0;r<(SZ+1)*2;r++) for(let k=0;k<=SX;k++){ const i=r*(SX+1)+k, two=r>SZ, zz=(two?r-SZ-1:r)/SZ; q.setXYZ(i,k/SX*480-240+(two?LND.x:0),0,zz*800-240); uv.setXY(i,k/SX,1-zz); } for(let k=0;k<SX*6;k++) ix.setX(SZ*SX*6+k,(SZ+1)*(SX+1)); }
  const p=g.attributes.position, c=new Float32Array(p.count*3);
  const cA=new T3.Color('#a08a58'), cB=new T3.Color('#6e7a44'), cC=new T3.Color('#c2a874'), cBurn=new T3.Color('#2b211b'), cEarth=new T3.Color('#5a3b24'), cSprout=new T3.Color('#6f8a3a'), cRav=new T3.Color('#6e6a34'), cMud=new T3.Color('#5a4c36'), cTrail=new T3.Color('#8c7250'), t=new T3.Color();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), z=p.getZ(i); p.setY(i,groundH(x,z));
    const n=0.5+0.5*Math.sin(x*0.13+Math.cos(z*0.11)*2)*Math.cos(z*0.09);
    const n2=0.5+0.5*Math.sin(x*0.031-z*0.027+Math.sin(z*0.05)*1.5);
    t.copy(cA).lerp(cB,n*0.75*n2).lerp(cC,clamp(Math.sin(x*0.5+z*0.3)*0.5,0,1)*0.3);
    const rd=segDist(x,z,RAV_A,RAV_B); if(rd<14) t.lerp(cRav,(1-rd/14)*0.7);
    const vd=riverVd(x,z); if(vd<22) t.lerp(vd<9?cMud:cSprout,vd<9?0.75*(1-smooth(5,9,vd)):(1-smooth(9,22,vd))*0.55);
    const td=trailDist(x,z); if(td<3.4) t.lerp(cTrail,(1-td/3.4)*0.6);
    if(z<300) t.lerp(cBurn,scorchAt(x,z)*0.85);
    c[i*3]=t.r;c[i*3+1]=t.g;c[i*3+2]=t.b;
  }
  g.setAttribute('color',new T3.BufferAttribute(c,3)); g.computeVertexNormals();
  const gm=new T3.MeshStandardMaterial({vertexColors:true,map:groundTex(),roughness:1,metalness:0}); gm.onBeforeCompile=sh=>{ cloudify(sh,false); sh.uniforms.uAshK=ASH_U; sh.fragmentShader='uniform float uAshK;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=mix(vec3(1.0),vec3(0.09,0.08,0.12),0.85*uAshK*(1.0-smoothstep(6.0,22.0,length(vCloudP-vec2(160.0,470.0)))));');
    // large patches of greener and barer soil, and a second, coarser reading of the same texture so the tiles never show
    sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n { vec3 far=texture2D(map,vMapUv*0.137).rgb; float n=texture2D(uCloudTex,vCloudP*0.019).r, n2=texture2D(uCloudTex,vCloudP*0.071+0.31).r; float v=n*0.6+n2*0.4; diffuseColor.rgb*=0.55+0.55*far.g; diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.0,0.97,0.90),diffuseColor.rgb*vec3(0.70,0.86,0.60),smoothstep(0.38,0.66,v)); }'); }; const m=new T3.Mesh(g,gm); m.receiveShadow=true; m.renderOrder=-5; scene.add(m); GROUND_MESH=m;
  { const sh=new T3.Shape([new T3.Vector2(-1800,-1900),new T3.Vector2(1800,-1900),new T3.Vector2(1800,1500),new T3.Vector2(-1800,1500)]); sh.holes.push(new T3.Path([new T3.Vector2(-239,-559),new T3.Vector2(-239,239),new T3.Vector2(239,239),new T3.Vector2(239,-559)]));
    const ag=new T3.ShapeGeometry(sh); ag.rotateX(-Math.PI/2); const ap=new T3.Mesh(ag,new T3.MeshStandardMaterial({color:'#a08a58',roughness:1})); ap.position.y=-0.02; ap.renderOrder=-5; scene.add(ap); }
  // feather grass (ковила): crossed alpha-cards with up-facing normals so backlight never turns them black
  const N=isTouch?10500:21000;
  const gmat=new T3.MeshStandardMaterial({map:grassTex(),alphaTest:0.45,side:T3.FrontSide,roughness:1});
  gmat.onBeforeCompile=sh=>{ sh.uniforms.uWindT=WIND_T; sh.uniforms.uStorm=STORM_U; cloudify(sh,true);
    sh.fragmentShader='varying float vSheen;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.80,0.74,0.58),vSheen*0.6);');
    sh.vertexShader='uniform float uWindT; uniform float uStorm; uniform sampler2D uBurn; varying float vSheen;\n'+sh.vertexShader.replace('#include <project_vertex>',`
      vec4 mvPosition = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
      mvPosition = instanceMatrix * mvPosition;
      #endif
      float hgt = clamp( position.y / 1.1, 0.0, 1.0 );
      float wave = sin( uWindT*(1.8+uStorm*2.2) + mvPosition.x*0.11 + mvPosition.z*0.07 );
      float gust = 0.5 + 0.5*sin( uWindT*(0.42+uStorm*0.9) + mvPosition.x*0.022 - mvPosition.z*0.017 );
      float roll = sin( dot(mvPosition.xz, vec2(0.86,0.5))*0.085 - uWindT*(1.5+uStorm*1.5) + sin(mvPosition.x*0.013+mvPosition.z*0.021)*1.7 );
      float bend = ( 0.1 + 0.55*gust*(0.65+0.35*wave) + 0.32*max(roll,0.0) ) * hgt * hgt * (1.0+uStorm*1.3);
      vSheen = smoothstep(0.35,1.0,roll) * hgt * 0.42 * (1.0-uStorm*0.6);
      mvPosition.y -= 2.4*smoothstep(0.25,0.9,dot(texture2D(uBurn,${BURN_UV('mvPosition.xz')}).rb,vec2(1.0)));
      mvPosition.x += bend*0.85; mvPosition.z += bend*0.5; mvPosition.y -= bend*0.3;
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`); };
  // grass is streamed in 16 m cells around the camera, so the whole long steppe stays covered without a huge instance count
  const GR=7, CELL=16, SLOTS=(GR*2+1)*(GR*2+1), PER=Math.floor(N/SLOTS);
  const grass=new T3.InstancedMesh(tuftGeo(),gmat,SLOTS*PER); grass.frustumCulled=false;
  const d=new T3.Object3D(); const gc=[new T3.Color('#d9cdaa'),new T3.Color('#bfbb93'),new T3.Color('#e2d8bc'),new T3.Color('#c9b488')], gReed=[new T3.Color('#6a7048'),new T3.Color('#565f3c')];
  const zero=new T3.Matrix4().makeScale(0,0,0);
  const seeded=sd=>()=>{ sd=(Math.imul(sd,1664525)+1013904223)|0; return (sd>>>0)/4294967296; };
  // every cell keeps its tufts here; only those of the cells in front of the camera go to the graphics card
  const GM=new Float32Array(SLOTS*PER*16), GCOL=new Float32Array(SLOTS*PER*3), GCNT=new Uint16Array(SLOTS), _gd=new V(); let packKey='';
  function packGrass(px,pz,force){ camera.getWorldDirection(_gd); const st=Math.PI/9, sec=Math.abs(_gd.y)>0.75?-1:Math.round(Math.atan2(_gd.x,_gd.z)/st), half=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect), key=sec+'|'+Math.round(half*10);
    if(!force&&key===packKey) return; packKey=key; const dst=grass.instanceMatrix.array, dc=grass.instanceColor.array, a0=sec*st; let n=0;
    for(let i=0;i<SLOTS;i++){ const c=slotCell[i], m=GCNT[i]; if(c===null||!m) continue; const q=c.split(','), dx=(+q[0]+0.5)*CELL-px, dz=(+q[1]+0.5)*CELL-pz, D=Math.hypot(dx,dz);
      if(sec!==-1&&D>CELL*2){ let da=Math.atan2(dx,dz)-a0; da=Math.abs(Math.atan2(Math.sin(da),Math.cos(da))); if(da>half+st*0.5+0.1+Math.asin(Math.min(1,CELL*1.5/D))) continue; }
      dst.set(GM.subarray(i*PER*16,(i*PER+m)*16),n*16); dc.set(GCOL.subarray(i*PER*3,(i*PER+m)*3),n*3); n+=m; }
    grass.count=n; grass.instanceMatrix.clearUpdateRanges(); grass.instanceColor.clearUpdateRanges(); if(n){ grass.instanceMatrix.addUpdateRange(0,n*16); grass.instanceColor.addUpdateRange(0,n*3); } grass.instanceMatrix.needsUpdate=true; grass.instanceColor.needsUpdate=true; }
  function fillCell(slot,cx,cz){ const r=seeded((cx*73856093)^(cz*19349663)); const base=slot*PER; let cnt=0;
    const keep=Math.round(PER*(QUAL.grassDens||1));
    for(let k=0;k<PER;k++){ const x=(cx+r())*CELL, z=(cz+r())*CELL, i=base+cnt; const ra=r(), rb=r(), rc=r(), rd=r(), re=r(), rf=r();
      if(k>=keep) continue;   // thinned by the quality level (same seeds, so the kept tufts stay put)
      const vd=riverVd(x,z), reed=vd>7.5&&vd<11.5&&Math.abs(x-FORD.x)>8;
      if(!reed&&(STEP_ON()||vd<12||Math.hypot(x-SELO.x,z-SELO.z)<36&&rf<0.9||scorchAt(x,z)>0.3||Math.hypot(x-CAMP.x,z-CAMP.z)<72||Math.hypot(x-CAMP.x-80,z-CAMP.z+12)<19||Math.hypot(x-CAMP.x+85,z-CAMP.z-55)<10.5||Math.hypot(x-PCAMP.x,z-PCAMP.z)<20||trailDist(x,z)<1.8||Math.hypot(x-SHRINE.x,z-SHRINE.z)<8.5||inArena(x,z))) continue;
      d.position.set(x,groundH(x,z)-0.05,z); d.rotation.set((ra-0.5)*0.24,rb*TAU,(rc-0.5)*0.24);
      const ts=(reed?1.25:0.62)+rd*0.75, tw=reed?1:1.12; d.scale.set(ts*tw*(0.9+re*0.4),ts*(reed?1.3:0.72+rf*0.4),ts*tw*(0.9+re*0.4)); d.updateMatrix(); d.matrix.toArray(GM,i*16);
      t.copy(reed?gReed[k%2]:gc[k%4]).multiplyScalar(0.72+rf*0.25).toArray(GCOL,i*3); cnt++; } GCNT[slot]=cnt; }
  const STEP_ON=()=>ULTRA.on;   // «ультра» grows its own feather grass (57-steppe-ultra.js); only the reeds stay here
  const slotCell=new Array(SLOTS).fill(null), cellSlot=new Map(); let lastC=null;
  QUAL.onGrass=()=>{ slotCell.fill(null); cellSlot.clear(); lastC=null; };   // refill every cell at the new density on the next update
  GRASS_UPDATE=function(px,pz){ const cx=Math.floor(px/CELL), cz=Math.floor(pz/CELL), key=cx+','+cz; if(key===lastC){ packGrass(px,pz); return; } lastC=key;
    const need=new Set(); for(let a=-GR;a<=GR;a++) for(let b=-GR;b<=GR;b++) need.add((cx+a)+','+(cz+b));
    const free=[]; for(let i=0;i<SLOTS;i++){ const c=slotCell[i]; if(c===null||!need.has(c)){ if(c!==null) cellSlot.delete(c); slotCell[i]=null; free.push(i); } }
    let ch=false; for(const c of need){ if(cellSlot.has(c)) continue; const i=free.pop(); const q=c.split(','); fillCell(i,+q[0],+q[1]); slotCell[i]=c; cellSlot.set(c,i); ch=true; }
    packGrass(px,pz,true); };
  grass.setColorAt(0,t.set('#fff')); GRASS_UPDATE(CAMP.x,CAMP.z);
  grass.receiveShadow=true; scene.add(grass);
  // the river: a flat sheet of water following the carved channel
  // the river: a sheet of water with depth-tinted vertex colours, light shallows at the banks, and a scrolling normal map for ripples
  { const segs=240, L=28, pos=[], col=[], uvs=[], dep=[], idx=[], cD=new T3.Color('#17383e'), cS=new T3.Color('#6f8258'), t=new T3.Color();
    for(let i=0;i<=segs;i++){ const x=-240+i*2, zc=riverZ(x); for(let j=0;j<=L;j++){ const z=zc-13.5+27*j/L, d=WATER_Y-groundH(x,z); pos.push(x,WATER_Y,z); uvs.push(x/9,z/9);
      dep.push(d); const k=clamp(d/1.5,0,1); t.copy(cS).lerp(cD,k); col.push(t.r,t.g,t.b); }
      if(i<segs) for(let j=0;j<L;j++){ const a=i*(L+1)+j, b2=a+L+1; idx.push(a,a+1,b2, a+1,b2+1,b2); } }
    const wg=new T3.BufferGeometry(); wg.setAttribute('position',new T3.Float32BufferAttribute(pos,3)); wg.setAttribute('color',new T3.Float32BufferAttribute(col,3)); wg.setAttribute('uv',new T3.Float32BufferAttribute(uvs,2)); wg.setAttribute('aDep',new T3.Float32BufferAttribute(dep,1)); wg.setIndex(idx); wg.computeVertexNormals();
    const nTex=canvasTex(128,128,(c,w,h)=>{ const hgt=new Float32Array(w*h); for(let k=0;k<26;k++){ const fx=(1+(Math.random()*4|0)), fy=(1+(Math.random()*4|0)), ph=Math.random()*TAU, am=Math.random(); for(let y=0;y<h;y++) for(let x=0;x<w;x++) hgt[y*w+x]+=am*Math.sin((x*fx/w+y*fy/h)*TAU*(1+(k%3))+ph); }
      const im=c.createImageData(w,h); for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const gx=hgt[y*w+((x+1)%w)]-hgt[y*w+((x-1+w)%w)], gy=hgt[((y+1)%h)*w+x]-hgt[((y-1+h)%h)*w+x], nx=-gx*0.06, ny=-gy*0.06, l=Math.hypot(nx,ny,1), i=(y*w+x)*4; im.data[i]=(nx/l*0.5+0.5)*255; im.data[i+1]=(ny/l*0.5+0.5)*255; im.data[i+2]=(1/l*0.5+0.5)*255; im.data[i+3]=255; } c.putImageData(im,0,0); },false);
    nTex.wrapS=nTex.wrapT=T3.RepeatWrapping;
    const wm=new T3.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:0.08,metalness:0.4,transparent:true,opacity:0.86,depthWrite:false,normalMap:nTex,normalScale:new T3.Vector2(0.45,0.45)});
    const water=new T3.Mesh(wg,wm); water.renderOrder=1; scene.add(water); RIVER={mesh:water,tex:nTex}; }
  // distant ridges for depth
  { const seg=256, pos=[], col=[], cNear=new T3.Color('#8a6a6a').lerp(FOG,0.45), cFar=new T3.Color('#9a7c86').lerp(FOG,0.7), tc=new T3.Color();
    for(let ring=0;ring<2;ring++){ const R0=ring?300:255; const cc=ring?cFar:cNear;
      for(let i=0;i<seg;i++){ const a0=i/seg*TAU, a1=(i+1)/seg*TAU; const hf=a=>(ring?14:9)+Math.sin(a*5+ring)*6+Math.sin(a*13+ring*2)*3+Math.sin(a*29)*1.5;
        const p=(a,y)=>[Math.sin(a)*R0,y,Math.cos(a)*R0];
        const q=[p(a0,-5),p(a1,-5),p(a1,hf(a1)),p(a0,-5),p(a1,hf(a1)),p(a0,hf(a0))];
        q.forEach(v=>{pos.push(...v); tc.setScalar((ring?1:0.82)*(v[1]>0?1:1.12)); col.push(tc.r,tc.g,tc.b);}); } }
    const rg=new T3.BufferGeometry(); rg.setAttribute('position',new T3.Float32BufferAttribute(pos,3)); rg.setAttribute('color',new T3.Float32BufferAttribute(col,3));
    const ridge=new T3.Mesh(rg,new T3.MeshBasicMaterial({vertexColors:true,fog:false,side:T3.DoubleSide})); ridge.renderOrder=-9; scene.add(ridge); RIDGE=ridge; }
  // forest-steppe near the ravine
  const trunk=mat('#4a3424'), CROWNS=[], TRUNKS=[], ROCKS=[];
  // a crown: leafy sprays standing out of a dark round heart; every normal looks away from the centre, so the light rolls over it softly
  const crownGeo=(()=>{ const P0=[], N0=[], U0=[], C0=[], n=new V(), a=new V(), b=new V(), c=new V(), up=new V(0,1,0);
    for(let k=0;k<46;k++){ const y=1-2*(k+0.5)/46, th=k*2.39996, rr=Math.sqrt(1-y*y); n.set(Math.cos(th)*rr,y,Math.sin(th)*rr); const lump=0.86+0.2*Math.sin(th*2+y*3), sz=rand(0.34,0.5);
      c.copy(n).multiplyScalar(0.72*lump); c.y=c.y*0.78+0.16; a.crossVectors(up,n).normalize(); b.crossVectors(n,a); const tw=rand(0,TAU), ax=a.clone().multiplyScalar(Math.cos(tw)).addScaledVector(b,Math.sin(tw)), bx=b.clone().multiplyScalar(Math.cos(tw)).addScaledVector(a,-Math.sin(tw)).addScaledVector(n,rand(-0.5,0.5)).normalize();
      const sh=(0.62+0.38*clamp((n.y+0.7)/1.4,0,1))*rand(0.88,1.08), q=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
      for(const [u,v] of q){ P0.push(c.x+(ax.x*u+bx.x*v)*sz,c.y+(ax.y*u+bx.y*v)*sz,c.z+(ax.z*u+bx.z*v)*sz); N0.push(n.x,n.y*0.8+0.25,n.z); U0.push(u*0.5+0.5,v*0.5+0.5); C0.push(sh,sh,sh); } }
    const core=new T3.IcosahedronGeometry(0.6,1), cp=core.attributes.position; for(let i=0;i<cp.count;i++){ P0.push(cp.getX(i),cp.getY(i)*0.78+0.14,cp.getZ(i)); N0.push(cp.getX(i),cp.getY(i),cp.getZ(i)); U0.push(0.5,0.5); C0.push(0.38,0.4,0.36); }
    const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(P0,3)); g.setAttribute('normal',new T3.Float32BufferAttribute(N0,3)); g.setAttribute('uv',new T3.Float32BufferAttribute(U0,2)); g.setAttribute('color',new T3.Float32BufferAttribute(C0,3)); return g; })();
  const crownTex=canvasTex(128,128,(x,w,h)=>{ x.clearRect(0,0,w,h); for(let i=0;i<120;i++){ const a=Math.random()*TAU, r=Math.sqrt(Math.random())*w*0.43, px=w/2+Math.cos(a)*r, py=h/2+Math.sin(a)*r, v=Math.random(); x.save(); x.translate(px,py); x.rotate(a+rand(-0.8,0.8)); x.fillStyle=v<0.35?'#6f7f3a':v<0.75?'#8a9a48':'#a5ad5c'; x.beginPath(); x.ellipse(0,0,rand(6,10),rand(2.6,4.2),0,0,TAU); x.fill(); x.strokeStyle='rgba(50,60,24,.45)'; x.lineWidth=0.7; x.beginPath(); x.moveTo(-7,0); x.lineTo(7,0); x.stroke(); x.restore(); }
    x.fillStyle='#8a9a48'; x.beginPath(); x.arc(w/2,h/2,7,0,TAU); x.fill(); });
  // the balls of leaves are drawn together, so a grove costs a few draw calls rather than hundreds
  function bushMesh(){ const g=new T3.Object3D(); g.rotation.y=rand(0,TAU); g.isCrown=true; CROWNS.push(g); return g; }
  function sideCrowns(c){ const a0=rand(0,TAU); for(let k=0;k<3;k++){ const q=bushMesh(), a=a0+k*2.1+rand(-0.4,0.4), r=c.scale.x*rand(0.45,0.7); q.scale.copy(c.scale).multiplyScalar(rand(0.5,0.72)); q.position.set(c.position.x+Math.sin(a)*r,c.position.y+(k===0?0.75:rand(-0.5,0.1))*c.scale.y,c.position.z+Math.cos(a)*r); } }
  function instAll(L,geo,m,tint,shadow){ if(!L.length) return; const im=new T3.InstancedMesh(geo,m,L.length); L.forEach((o,i)=>{ o.updateMatrix(); im.setMatrixAt(i,o.matrix); if(tint) im.setColorAt(i,tint()); }); im.castShadow=shadow; im.receiveShadow=true; chunkStatic(im); }
  // a bush blocks the way about as wide as its leaves reach: the leaf balls spread ~0.6 m from the centre, ~0.6 m in radius
  const bushR=b=>0.75*Math.max(b.scale.x,b.scale.z);
  for(let i=0;i<46;i++){
    const k=Math.random(), side=Math.random()<0.5?-1:1;
    const bx=lerp(RAV_A.x,RAV_B.x,k), bz=lerp(RAV_A.z,RAV_B.z,k);
    const nx=0.79*side, nz=0.61*side; const off=rand(9,16);
    const x=bx+nx*off+rand(-2,2), z=bz+nz*off+rand(-2,2), y=groundH(x,z); if(Math.hypot(x-150,z-riverZ(150)+16)<21||Math.hypot(x-RAVSPOT.x,z-RAVSPOT.z)<8) continue;
    if(Math.random()<0.35){ const tr=new T3.Object3D(); TRUNKS.push(tr); tr.position.set(x,y+1.3,z); 
      const cr=bushMesh(); cr.scale.set(1.8,1.6,1.8); cr.position.set(x,y+3.2,z); sideCrowns(cr);  obstacles.push({x,z,r:0.5}); }
    else { const b=bushMesh(); b.scale.set(rand(0.9,1.6),rand(0.6,1.0),rand(0.9,1.6)); b.position.set(x,y+0.4,z);  obstacles.push({x,z,r:bushR(b)}); }
  }
  // stone idols: on the lookout kurgan and on the ancestors' shrine by the road
  const stone=mat('#8f887b');
  function idolAt(x,z,sc){ const idol=new T3.Group();
    const parts=[[new T3.BoxGeometry(1.3,0.4,1.1),0.2],[new T3.CylinderGeometry(0.46,0.56,1.9,6),1.3],[new T3.IcosahedronGeometry(0.42,0),2.55],[new T3.ConeGeometry(0.4,0.5,6),2.95]];
    parts.forEach(q=>{const o=new T3.Mesh(q[0],stone); o.position.y=q[1]; o.castShadow=true; idol.add(o);});
    idol.scale.setScalar(sc||1); idol.position.set(x,groundH(x,z),z); scene.add(idol); obstacles.push({x,z,r:1.2*(sc||1)}); return idol; }
  idolAt(LOOK.x+2.5,LOOK.z-2);
  { const id=idolAt(SHRINE.x,SHRINE.z,1.25); id.rotation.y=Math.PI*0.9;
    const gold=new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.7,roughness:0.35});
    for(let i=0;i<3;i++){ const a=i/3*TAU+0.4, x=SHRINE.x+Math.sin(a)*2.2, z=SHRINE.z+Math.cos(a)*2.2; const b=new T3.Mesh(new T3.CylinderGeometry(0.22,0.14,0.18,8),i?mat('#8a5a32'):gold); b.position.set(x,groundH(x,z)+0.1,z); scene.add(b); }
    for(let i=0;i<4;i++){ const a=i/4*TAU+0.8, x=SHRINE.x+Math.sin(a)*5, z=SHRINE.z+Math.cos(a)*5; const p=new T3.Mesh(new T3.CylinderGeometry(0.07,0.09,3.2,5),mat('#5a3e26')); p.position.set(x,groundH(x,z)+1.6,z); p.castShadow=true; scene.add(p);
      const tl=new T3.Mesh(new T3.ConeGeometry(0.18,0.9,5),mat(i%2?'#2a1d14':'#e8dcc0')); tl.position.set(x,groundH(x,z)+2.9,z); tl.rotation.x=Math.PI; scene.add(tl); } }
  // groves and willows along the river banks
  for(let i=0;i<110;i++){ const x=rand(-230,230); if(Math.abs(x-FORD.x)<12) continue; const side=Math.random()<0.5?-1:1, z=riverZ(x)+side*rand(11,19), y=groundH(x,z); if(Math.hypot(x-150,z-riverZ(150)+16)<21||Math.hypot(x-RAVSPOT.x,z-RAVSPOT.z)<8) continue;
    if(Math.random()<0.4){ const tr=new T3.Object3D(); TRUNKS.push(tr); tr.position.set(x,y+1.4,z); 
      const cr=bushMesh(); cr.scale.set(rand(1.6,2.4),rand(1.5,2.2),rand(1.6,2.4)); cr.position.set(x,y+3.4,z); sideCrowns(cr);  obstacles.push({x,z,r:0.5}); }
    else { const b=bushMesh(); b.scale.set(rand(1,1.8),rand(0.6,1.1),rand(1,1.8)); b.position.set(x,y+0.4,z);  obstacles.push({x,z,r:bushR(b)}); } }
  // a few lonely trees and bushes in the steppe
  for(let i=0;i<0;i++){ const x=rand(-200,200), z=rand(-180,530); if(Math.hypot(x-CAMP.x,z-CAMP.z)<100||Math.hypot(x-PCAMP.x,z-PCAMP.z)<40||trailDist(x,z)<6||Math.abs(z-riverZ(x))<14) continue; const y=groundH(x,z);
    const b=bushMesh(); b.scale.set(rand(1.2,2.2),rand(0.7,1.3),rand(1.2,2.2)); b.position.set(x,y+0.5,z);  }
  const rock=ROCK_GEO||new T3.DodecahedronGeometry(1,0);
  for(let i=0;i<150;i++){ const x=rand(-210,210), z=rand(-200,540); if(Math.hypot(x-CAMP.x,z-CAMP.z)<60||Math.hypot(x-CAMP.x-80,z-CAMP.z+12)<26||Math.hypot(x-PCAMP.x,z-PCAMP.z)<24||Math.abs(z-riverZ(x))<10||ARENA_EXCL.some(q=>Math.hypot(x-q.x,z-q.z)<q.R+4)) continue;
    const s=new T3.Object3D(); ROCKS.push(s); s.scale.set(rand(0.3,0.9),rand(0.2,0.5),rand(0.3,0.8)); s.position.set(x,groundH(x,z),z); s.rotation.y=rand(0,TAU); }
  /* the tree over the place in the ravine: it stands behind the back of him who sits there, and its crown is above, not before the eyes */
  { const f=0.35, x=RAVSPOT.x-Math.sin(f)*0.72, z=RAVSPOT.z-Math.cos(f)*0.72, y=groundH(x,z), tr=new T3.Object3D(); tr.position.set(x,y+1.35,z); tr.rotation.y=0.7; tr.scale.set(1.35,1.05,1.35); TRUNKS.push(tr); const cr=bushMesh(); cr.scale.set(2.2,1.7,2.2); cr.position.set(x,y+3.9,z); sideCrowns(cr); obstacles.push({x,z,r:0.4}); }
  { const cm=new T3.MeshLambertMaterial({map:crownTex,vertexColors:true,alphaTest:0.42,side:T3.DoubleSide}); windify(cm,5); instAll(CROWNS,crownGeo,cm,()=>new T3.Color().setHSL(rand(0.12,0.24),rand(0.2,0.45),rand(0.62,0.8)),true); }
  instAll(TRUNKS,trunkGeo(),barkMat(),null,true); instAll(ROCKS,rock,stone,null,true);
})();

