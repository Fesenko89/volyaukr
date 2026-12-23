// Scythian outfit sewn over the CC0 base body: every garment is cut from the body mesh in T-pose (or built from rings) and keeps its skin weights
import * as T from 'three';
const V=T.Vector3, cl=(x,a,b)=>Math.max(a,Math.min(b,x)), ss=(a,b,x)=>{ const t=cl((x-a)/(b-a),0,1); return t*t*(3-2*t); }, lerp=(a,b,t)=>a+(b-a)*t;
const h3=(x,y,z)=>{ const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453; return s-Math.floor(s); };
// opts: skirt = height of the hem, long = a robe or a dress, cap = the shape of the headgear
export function outfit(body,J,opts={}){
  const O0={skirt:0.60,long:false,cap:'hood',torque:true,...opts};
  const id=n=>J.findIndex(q=>q.name===n);
  // ---- weld by position, smooth copies for cloth
  const P=body.POSITION, n=P.length/3, key=new Map(), w=new Int32Array(n), pos=[], wt=[];
  for(let i=0;i<n;i++){ const k=[0,1,2].map(c=>Math.round(P[i*3+c]*5e3)).join(); if(!key.has(k)){ key.set(k,pos.length); pos.push(new V(P[i*3],P[i*3+1],P[i*3+2])); const m=[]; for(let c=0;c<4;c++) if(body.WEIGHTS_0[i*4+c]>0) m.push([body.JOINTS_0[i*4+c],body.WEIGHTS_0[i*4+c]]); wt.push(m); } w[i]=key.get(k); }
  const tris=[]; for(let i=0;i<body.idx.length;i+=3) tris.push([w[body.idx[i]],w[body.idx[i+1]],w[body.idx[i+2]]]);
  const nb=pos.map(()=>new Set()); for(const t of tris) for(let k=0;k<3;k++){ nb[t[k]].add(t[(k+1)%3]); nb[t[(k+1)%3]].add(t[k]); }
  const smooth=(src,it)=>{ let a=src.map(p=>p.clone()); for(let r=0;r<it;r++){ const lam=r%2?-0.2:0.62; a=a.map((p,i)=>{ const c=new V(); nb[i].forEach(j=>c.add(a[j])); c.multiplyScalar(1/nb[i].size); return p.clone().lerp(c,lam); }); } return a; };
  const normals=(ps,ts)=>{ const N=ps.map(()=>new V()), a=new V(), b=new V(); for(const t of ts){ a.subVectors(ps[t[1]],ps[t[0]]); b.subVectors(ps[t[2]],ps[t[0]]); a.cross(b); for(const i of t) N[i].add(a); } N.forEach(q=>q.normalize()); return N; };
  const S=smooth(pos,34), SF=smooth(pos,420), NS=normals(S,tris), NF=normals(SF,tris);
  const cen=t=>new V().add(pos[t[0]]).add(pos[t[1]]).add(pos[t[2]]).multiplyScalar(1/3), arm=c=>Math.abs(c.x)>0.2&&c.y>1.3;
  const out=[]; // {mat,pos[],nrm[],uv[],col[],w[],idx[]}
  const part=mat=>{ let o=out.find(q=>q.mat===mat); if(!o){ o={mat,pos:[],nrm:[],uv:[],col:[],w:[],idx:[]}; out.push(o); } return o; };
  const push=(o,p,nm,u,v,c,ww)=>{ o.pos.push(p.x,p.y,p.z); o.nrm.push(nm.x,nm.y,nm.z); o.uv.push(u,v); o.col.push(c,c,c,1); o.w.push(ww); return o.pos.length/3-1; };
  // cut a garment: ps displaced points, uvf(point,centroid)->[u,v,period]
  const cut=(mat,test,ps,uvf,colf)=>{ const ts=tris.filter(t=>test(cen(t))); if(O0.bare&&mat==='caftan') return ts.map(t=>t.map(i=>ps[i])); const N=normals(ps,ts), o=part(mat), mp=new Map();
    for(const t of ts){ const c=cen(t), uv=t.map(i=>uvf(pos[i],c)); const per=uv[0][2]; if(per){ const m=Math.max(...uv.map(q=>q[0])); for(const q of uv) if(m-q[0]>per/2) q[0]+=per; }
      const id3=t.map((i,k)=>{ const kk=i+'_'+uv[k][0].toFixed(3)+'_'+uv[k][1].toFixed(3); if(!mp.has(kk)) mp.set(kk,push(o,ps[i],N[i],uv[k][0],uv[k][1],colf(pos[i]),wt[i])); return mp.get(kk); }); o.idx.push(...id3); }
    return ts.map(t=>t.map(i=>ps[i])); };
  // the same, but cut cleanly along the line where the field f(point) crosses zero
  const snip=(mat,f,ps,uvf,colf)=>{ const o=part(mat), F=pos.map(f), ts=tris.filter(t=>t.some(i=>F[i]>0)), N=normals(ps,ts), mp=new Map();
    const one=(i,u)=>{ const k=i+'_'+u[0].toFixed(3); if(!mp.has(k)) mp.set(k,push(o,ps[i],N[i],u[0],u[1],colf(pos[i]),wt[i])); return mp.get(k); };
    const mid=(i,j,ui,uj)=>{ if(i>j) return mid(j,i,uj,ui); const k=i+'-'+j+'_'+ui[0].toFixed(3); if(!mp.has(k)){ const t=F[i]/(F[i]-F[j]), m=new Map(); for(const [b,q] of wt[i]) m.set(b,(m.get(b)||0)+q*(1-t)); for(const [b,q] of wt[j]) m.set(b,(m.get(b)||0)+q*t); mp.set(k,push(o,ps[i].clone().lerp(ps[j],t),N[i].clone().lerp(N[j],t).normalize(),lerp(ui[0],uj[0],t),lerp(ui[1],uj[1],t),colf(pos[i].clone().lerp(pos[j],t)),[...m].sort((a,b)=>b[1]-a[1]).slice(0,4))); } return mp.get(k); };
    for(const t of ts){ const c=cen(t), uv=t.map(i=>uvf(pos[i],c)), per=uv[0][2]; if(per){ const m=Math.max(...uv.map(q=>q[0])); for(const q of uv) if(m-q[0]>per/2) q[0]+=per; }
      const g=[]; for(let k=0;k<3;k++){ const l=(k+1)%3; if(F[t[k]]>0) g.push(one(t[k],uv[k])); if((F[t[k]]>0)!==(F[t[l]]>0)) g.push(mid(t[k],t[l],uv[k],uv[l])); } for(let k=1;k<g.length-1;k++) o.idx.push(g[0],g[k],g[k+1]); } };
  const kuv=(p,c)=>{ if(arm(c)){ const a=Math.atan2(p.z+0.066,p.y-1.455)+Math.PI; return [a*0.055*8,Math.abs(p.x)*8,Math.PI*2*0.055*8]; } const a=Math.atan2(p.x,p.z)+Math.PI; return [a*0.16*8,p.y*8,Math.PI*2*0.16*8]; };
  // ---- caftan: torso and sleeves
  const TAU=Math.PI*2, kaf=S.map((p,i)=>{ const q=pos[i], ax=Math.abs(q.x); let off=0.024;
    if(ax>0.2&&q.y>1.3){ off=lerp(0.03,0.012,ss(0.25,0.68,ax)); const cr=Math.exp(-Math.pow((ax-0.45)/0.07,2))+0.7*ss(0.56,0.68,ax); off+=0.0065*Math.sin(ax*150+q.z*22)*cr; }
    else { off+=0.006*Math.sin(q.y*95+Math.sin(q.x*14)*2.2+q.z*10)*ss(1.24,1.04,q.y); off+=0.01*ss(1.1,1.02,q.y)*0; }
    return p.clone().addScaledVector(NS[i],off); });
  const kTri=cut('caftan',c=>arm(c)?Math.abs(c.x)<0.69:(c.y>0.96&&(c.y<1.5||(c.y<1.565&&Math.hypot(c.x,c.z+0.03)>0.082))),kaf,
    (p,c)=>{ if(arm(c)){ const a=Math.atan2(p.z+0.066,p.y-1.455)+Math.PI; return [a*0.055*8,Math.abs(p.x)*8,TAU*0.055*8]; } const a=Math.atan2(p.x,p.z)+Math.PI; return [a*0.16*8,p.y*8,TAU*0.16*8]; },
    p=>arm(p)?lerp(0.8,1,ss(0.2,0.3,Math.abs(p.x))):lerp(0.78,1,ss(1.03,1.12,p.y))*lerp(0.86,1,ss(0.23,0.13,Math.abs(p.x))));
  // ---- trousers: loose, bagging over the boots
  const pan=S.map((p,i)=>{ const q=pos[i]; let off=0.018+0.02*ss(0.7,0.45,q.y)*ss(0.33,0.42,q.y)+0.01*ss(0.62,0.8,q.y); off+=0.006*Math.sin(q.y*70+q.x*30)*ss(0.62,0.42,q.y); if(q.y<0.36) off=lerp(0.004,off,ss(0.3,0.38,q.y)); return p.clone().addScaledVector(NS[i],off); });
  cut('trousers',c=>!arm(c)&&c.y<(O0.long?0.5:0.755)&&c.y>0.27,pan,(p)=>{ const sx=p.x<0?-1:1, a=Math.atan2((p.x-sx*0.114)*sx,p.z+0.036)+Math.PI; return [a/TAU*4,p.y*6.5,4]; },p=>lerp(1,0.5,ss(0.58,0.74,p.y))*lerp(0.72,1,ss(0.3,0.4,p.y)));
  // ---- a sleeveless fur jerkin, open on the chest; a short cape of fur or wool over the shoulders
  const puff=(f,d)=>S.map((p,i)=>p.clone().addScaledVector(NS[i],0.036+d*ss(0,0.035,f(pos[i]))+0.004*(h3(pos[i].x*9,pos[i].y*9,pos[i].z*9)-0.5)));
  if(O0.extra==='vest'){ const f=p=>Math.min(p.y-1.062,1.53-p.y,0.215-Math.abs(p.x)+0.05*ss(1.45,1.3,p.y),Math.hypot(p.x,p.z+0.03)-(p.y>1.45?0.1:0),p.z>0?Math.abs(p.x)-lerp(0.035,0.075,ss(1.1,1.45,p.y)):1); snip('fur',f,puff(f,0.024),kuv,()=>1); }
  if(O0.extra==='cape'){ const f=p=>Math.min(p.y-1.0,1.55-p.y,p.y-(p.z>-0.03?1.30:1.22)-0.05*Math.cos(p.x*9),0.40-Math.abs(p.x),Math.hypot(p.x,p.z+0.03)-0.085); snip('cape',f,puff(f,0.02),kuv,p=>lerp(0.8,1,ss(0.1,0.16,Math.hypot(p.x,p.z+0.03)))); }
  // ---- soft boots
  const boo=SF.map((p,i)=>{ const q=pos[i], toe=ss(0.05,0.16,q.z)*ss(0.12,0.05,q.y); const tk=ss(0.03,0.08,q.z)*ss(0.13,0.09,q.y); const base=S[i].clone().lerp(SF[i],tk); const r=base.addScaledVector(NS[i].clone().lerp(NF[i],tk).normalize(),0.017+0.012*tk+0.006*ss(0.2,0.34,q.y)+0.004*toe+0.004*Math.sin(q.y*120)*ss(0.24,0.1,q.y)*ss(0.05,0.1,q.y)); r.y=Math.max(r.y,-0.012); return r; });
  const bTri=cut('leather',c=>!arm(c)&&c.y<0.345&&c.y>0.075,boo,(p)=>[Math.atan2(p.x-Math.sign(p.x)*0.114,p.z+0.05)*0.5+2,p.y*5+p.z*3,0],p=>p.y<0.014?0.42:0.92);
  const foot0=tris.filter(t=>pos[t[0]].y<0.14&&pos[t[0]].x>0).flat().map(i=>pos[i]);
  const footSheets=()=>{ for(const s of [-1,1]){ const Z0=-0.158,Z1=0.168,NZ=20,M=18, sec=[]; for(let i=0;i<=NZ;i++){ const z=lerp(-0.135,0.135,i/NZ), v=foot0.filter(p=>Math.abs(p.z-z)<0.018); sec.push([Math.min(...v.map(p=>p.x)),Math.max(...v.map(p=>p.x)),Math.min(0.125,Math.max(...v.map(p=>p.y)))]); }
    const sm=sec.map((_,i)=>[0,1,2].map(c=>{ let q=0,n=0; for(let e=-2;e<=2;e++){ const r=sec[i+e]; if(r){ q+=r[c]; n++; } } return q/n; })), G=[];
    for(let i=0;i<=NZ;i++){ const f=i/NZ, z=lerp(Z0,Z1,f), [x0,x1,y1]=sm[i], e=Math.pow(Math.max(0,1-Math.pow(Math.abs(f*2-1),7)),0.5), cx=(x0+x1)/2, hx=((x1-x0)/2+0.013)*lerp(0.12,1,e), top=lerp(0.02,y1+0.016,e), r=[]; for(let k=0;k<=M;k++){ const a=k/M*TAU, c=Math.cos(a), n=Math.sin(a), y=n>0?0.022+(top-0.022)*Math.pow(n,0.85):0.022+0.032*Math.max(-1,n*1.6)*1; r.push(new V(s*(cx+hx*Math.sign(c)*Math.pow(Math.abs(c),n>0?0.9:0.6)),y,z)); } G.push(r); }
    sheet('leather',G,(i,j)=>[j/M*2,i/NZ*2],p=>near(p),(i,j)=>G[i][j].y<0.012?0.45:0.92,false,()=>null); } };
  // ---- skin that stays visible
  { const o=part('skin'), mp=new Map(); for(let i=0;i<body.idx.length;i+=3){ const t=[0,1,2].map(k=>body.idx[i+k]), c=cen(t.map(k=>w[k])); if(!(O0.bare?arm(c)||c.y>0.985:arm(c)?Math.abs(c.x)>0.665:c.y>1.485&&(c.y>1.56||Math.hypot(c.x,c.z+0.03)<0.087))) continue;
      for(const k of t){ if(!mp.has(k)) mp.set(k,push(o,new V(P[k*3],P[k*3+1],P[k*3+2]),new V(body.NORMAL[k*3],body.NORMAL[k*3+1],body.NORMAL[k*3+2]),body.TEXCOORD_0[k*2],body.TEXCOORD_0[k*2+1],1,wt[w[k]])); o.idx.push(mp.get(k)); } } }
  // ---- helpers for bands laid on a garment
  const tri=new T.Triangle(), cp=new V(), hit=new V();
  const ray=(tr,o,d)=>{ const R=new T.Ray(o,d); let best=null,bd=1e9; for(const t of tr){ if(R.intersectTriangle(t[0],t[1],t[2],false,hit)){ const s=hit.distanceTo(o); if(s<bd){ bd=s; best=hit.clone(); } } } return best; };
  const near=p=>{ let b=0,bd=1e9; for(let i=0;i<pos.length;i++){ const d=S[i].distanceToSquared(p); if(d<bd){ bd=d; b=i; } } return wt[b]; };
  // grid of points (rows x cols) -> smooth double-sided-looking sheet
  const sheet=(mat,G,uvf,wf,colf,closed,oc)=>{ const R=G.length,C=G[0].length,o=part(mat),b=o.pos.length/3; const N=G.map(r=>r.map(()=>new V())), a=new V(), c=new V();
    for(let i=0;i<R-1;i++) for(let j=0;j<C-1;j++){ const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]]; a.subVectors(G[i+1][j+1],G[i][j]); c.subVectors(G[i+1][j],G[i][j+1]); const nn=a.clone().cross(c); for(const [x,y] of q) N[x][y].add(nn); }
    if(closed) for(let i=0;i<R;i++){ const s=N[i][0].clone().add(N[i][C-1]); N[i][0].copy(s); N[i][C-1].copy(s); }
    let sgn=0; { const m=new V(); if(closed){ G.forEach(r=>r.forEach(p=>m.add(p))); m.multiplyScalar(1/(R*C)); } for(let i=0;i<R;i++) for(let j=0;j<C;j++){ const p=G[i][j], ce=oc?(oc(j)||new V(p.x,0.03,p.z)):closed?new V(m.x,p.y,m.z):new V(0,p.y,-0.018); if(closed==='x') ce.set(p.x,m.y,m.z); sgn+=N[i][j].dot(p.clone().sub(ce)); } sgn=sgn<0?-1:1; if(sgn<0) N.forEach(r=>r.forEach(q=>q.negate())); }
    for(let i=0;i<R;i++) for(let j=0;j<C;j++){ const [u,v]=uvf(i,j); push(o,G[i][j],N[i][j].normalize(),u,v,colf?colf(i,j):1,wf(G[i][j],i,j)); }
    for(let i=0;i<R-1;i++) for(let j=0;j<C-1;j++){ const q=b+i*C+j; if(sgn>0) o.idx.push(q,q+C+1,q+C,q,q+1,q+C+1); else o.idx.push(q,q+C,q+C+1,q,q+C+1,q+1); } };
  const ringPts=(tr,c,ax,u,v,off,m)=>{ const r=[]; for(let k=0;k<=m;k++){ const a=k/m*TAU, d=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a)); const o=c.clone().addScaledVector(d,0.6), p=ray(tr,o,d.clone().negate()); r.push([p?p.clone().sub(c).dot(d):0.05,d]); } const q=r.map(e=>e[0]), sm=q.map((_,k)=>{ let s=0; for(let e=-2;e<=2;e++) s+=q[(k+e+m)%m]; return Math.max(s/5,q[k%m]-0.004); }); return r.map((e,k)=>c.clone().addScaledVector(e[1],sm[k%m]+off)); };
  const band=(mat,tr,rows,u,v,off,m,rep)=>{ const G=[]; for(const [c,o2] of rows) G.push(ringPts(tr,c,null,u,v,off+(o2||0),m)); sheet(mat,G,(i,j)=>[j/m*rep,i/(rows.length-1)],p=>near(p),null,Math.abs(rows[0][0].y-1.455)<0.01?'x':true); };
  const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1);
  for(const s of [-1,1]){ const tr=kTri.filter(t=>t[0].x*s>0.55), u=s>0?Z.clone():Z.clone().negate(); // cuffs
    if(!O0.bare) band('trim',tr,[0.632,0.637,0.668,0.673].map((x,i)=>[new V(s*x,1.455,-0.066),i%3?0.005:-0.006]),Y,u.clone(),0,20,6);
    const bt=bTri.filter(t=>t[0].x*s>0&&t[0].y>0.05); // straps of the boots
    for(const [y,z] of [[0.325,-0.05],[0.13,-0.07]]) band(y>0.2?'trim':'leather',bt,[-0.014,-0.01,0.01,0.014].map((q,i)=>[new V(s*0.114,y+q,z),i%3?0.006:-0.003]),X.clone().negate(),Z,0,20,5); }
  footSheets();
  // collar
  if(!O0.bare){ const NK=tris.filter(t=>{ const c=cen(t); return c.y>1.5&&c.y<1.6&&Math.abs(c.x)<0.085; }).map(t=>t.map(i=>pos[i])), G=[]; for(let i=0;i<4;i++){ const r=[]; for(let k=0;k<=28;k++){ const a=k/28*TAU, fr=Math.max(0,Math.cos(a)); const d=new V(-Math.sin(a),0,Math.cos(a)), y=[1.478,1.505,1.553,1.551][i]-0.032*fr*fr+0.008*Math.max(0,-Math.cos(a)), c=new V(0,1.556,-0.03), q=ray(NK,c.clone().addScaledVector(d,0.4),d.clone().negate()), rr=q?q.distanceTo(c):0.07; r.push(c.setY(y).addScaledVector(d,rr+[0.046,0.034,0.014,0.003][i]+0.012*fr)); } G.push(r); }
    sheet('trim',G,(i,j)=>[j/28*7,i/3],()=>[[id('neck_01'),0.35],[id('spine_03'),0.65]],null,true); }
  // lapel: the left side is wrapped over the right and runs to the belt
  if(!O0.bare){ const tr=kTri.filter(t=>t[0].z>0&&Math.abs(t[0].x)<0.25), G=[[],[],[],[]], M=16; for(let k=0;k<=M;k++){ const t=k/M, x=lerp(0.035,-0.105,Math.pow(t,0.85)), y=lerp(1.482,1.03,t); for(let i=0;i<4;i++){ const dx=[-0.02,-0.017,0.017,0.02][i]; const p=ray(tr,new V(x+dx,y+dx*0.35,0.6),new V(0,0,-1))||new V(x+dx,y,0.12); p.z+=i%3?0.007:-0.004; G[i].push(p); } } G.reverse();
    sheet('trim',G,(i,j)=>[j/M*9,i/3],p=>near(p)); }
  // ---- skirts of the caftan, following the thighs
  const legW=(p,t)=>{ const l=ss(-0.09,0.09,p.x), k0=(O0.long?0.85:0.78)*ss(0.02,O0.long?0.45:0.75,t), k=O0.skirt<0.5?lerp(k0,0.97*ss(0,0.32,t),ss(-0.04,0.07,p.z)):k0, c=O0.long?0.85*ss(0.62,0.34,p.y):0; return [[id('pelvis'),1-k],[id('thigh_l'),k*l*(1-c)],[id('thigh_r'),k*(1-l)*(1-c)],[id('calf_l'),k*l*c],[id('calf_r'),k*(1-l)*c]].filter(q=>q[1]>0.001); };
  const pTri=tris.filter(t=>{ const c=cen(t); return !arm(c)&&c.y<1.12&&c.y>(O0.long?0.12:0.55); }).map(t=>t.map(i=>pan[i])), wTri=kTri.filter(t=>t[0].y<1.2&&Math.abs(t[0].x)<0.3), WY=1.0275;
  const wr=[]; { const M=72; for(let k=0;k<M;k++){ const a=k/M*TAU, d=new V(Math.sin(a),0,Math.cos(a)); let r=0; for(const y of [1.005,1.028,1.05]){ const c=new V(0,y,-0.018), p=ray(wTri,c.clone().addScaledVector(d,0.6),d.clone().negate()); if(p) r=Math.max(r,p.distanceTo(c)); } wr.push(r); } }
  const waist=a=>{ const k=((a/TAU%1)+1)%1*72, i=k|0; let s=0; for(let e=-3;e<=4;e++) s+=wr[(i+e+72)%72]; return s/8+0.003; };
  { const M=40, Rn=9, G=[], bot=a=>O0.long?O0.skirt:O0.skirt+0.05*Math.cos(a);
    for(let i=0;i<Rn;i++){ const t=i/(Rn-1), r=[]; for(let k=0;k<=M;k++){ const a=k/M*TAU+Math.PI; const fold=Math.sin(a*11+0.8)*0.011*t+Math.sin(a*5)*0.008*t; const rx=lerp(0.172,O0.long?0.3:0.262,Math.pow(t,0.8))+fold*(O0.long?1.8:1), rz=lerp(0.132,O0.long?0.275:0.225,Math.pow(t,0.75))+fold*(O0.long?1.8:1); const over=0.012*ss(0.2,-0.05,Math.abs(Math.atan2(Math.sin(a+0.55),Math.cos(a+0.55)))-0.3); const y=lerp(1.035,bot(a),t), d=new V(Math.sin(a),0,Math.cos(a)), c=new V(0,y,-0.018); let q=lerp(waist(a),Math.hypot(Math.sin(a)*rx,Math.cos(a)*rz),ss(0,0.35,t)); const p=ray(pTri,c.clone().addScaledVector(d,0.6),d.clone().negate()); if(p&&t>0.05) q=Math.max(q,p.distanceTo(c)+0.02); r.push(c.addScaledVector(d,q+over*ss(0,0.2,t))); } G.push(r); }
    sheet('caftan',G,(i,j)=>[j/M*TAU*0.2*8,-i/(Rn-1)*(1.03-O0.skirt)*8],(p,i)=>legW(p,i/(Rn-1)),(i)=>lerp(0.76,1,ss(0,0.3,i/(Rn-1))),true);
    // an apron: a panel over the front of the skirt
    if(O0.apron){ const jc=[]; for(let j=0;j<=M;j++){ const a=j/M*TAU+Math.PI, f=Math.atan2(Math.sin(a),Math.cos(a)); if(Math.abs(f)<O0.apron) jc.push(j); } const o0=M/2, A=[]; void o0;
      const js=[]; for(let j=0;j<M;j++) js.push(j); const near0=js.map(j=>({j,f:Math.atan2(Math.sin(j/M*TAU+Math.PI),Math.cos(j/M*TAU+Math.PI))})).filter(q=>Math.abs(q.f)<O0.apron).sort((a,b)=>a.f-b.f);
      const last=O0.long?Rn-2:Rn-1; for(let i=0;i<=last;i++) A.push(near0.map(({j})=>{ const p=G[i][j], q=new V(p.x,0,p.z+0.018).normalize(); return p.clone().addScaledVector(q,0.012); }));
      const nc=near0.length-1; sheet('apron',A,(i,j)=>[j/nc*near0.length*TAU*0.2*8/M,-i/(Rn-1)*(1.03-O0.skirt)*8],(p,i)=>legW(p,i/(Rn-1)),(i)=>lerp(0.8,1,ss(0,0.3,i/(Rn-1)))); 
      const o=2, H0=A[last], H1=A[last-1], hm=[]; for(const [m,d] of [[0.5,-0.002],[0.48,0.004],[-0.03,0.004],[-0.04,-0.003]]) hm.push(H0.map((p,j)=>{ const r=p.clone().lerp(H1[j],m), q=new V(p.x,0,p.z+0.018).normalize(); return r.addScaledVector(q,d); })); void o; sheet('aprontrim',hm,(i,j)=>[j/nc*near0.length*22/M,1-i/3],p=>legW(p,0.9)); }
    // hem and the front edge
    const O=(p,d)=>{ const q=new V(p.x,0,p.z+0.018).normalize(); return p.clone().addScaledVector(q,d); };
    const hem=[]; const L=G[Rn-1], K=G[Rn-2]; for(const [f,d] of [[0.62,-0.002],[0.6,0.005],[-0.04,0.005],[-0.05,-0.004]]) hem.push(L.map((p,j)=>O(p.clone().lerp(K[j],f),d))); sheet('trim',hem,(i,j)=>[j/M*22,1-i/3],p=>legW(p,0.95),null,true);
    const jf=Math.round((Math.PI-0.42)/TAU*M), E=[[],[],[],[]]; for(let i=0;i<Rn;i++){ const p=G[i][jf], q=G[i][jf+1]; const dir=q.clone().sub(p).normalize(); [[-0.017,-0.003],[-0.015,0.006],[0.015,0.006],[0.017,-0.003]].forEach(([e,d],r)=>E[r].push(O(p.clone().addScaledVector(dir,e),d))); }
    sheet('trim',E,(i,j)=>[j/(Rn-1)*8,i/3],(p,i,j)=>legW(p,j/(Rn-1))); }
  // ---- belt with gold plaques
  { const M=36, el=(a,y,d)=>new V(Math.sin(a)*(waist(a)+d),y,-0.018+Math.cos(a)*(waist(a)+d)), G=[[1.003,-0.004],[1.006,0.012],[1.049,0.012],[1.052,-0.004]].map(([y,d])=>{ const r=[]; for(let k=0;k<=M;k++) r.push(el(k/M*TAU+Math.PI,y,d)); return r; }).reverse();
    const wB=()=>[[id('pelvis'),0.55],[id('spine_01'),0.45]]; sheet('leather',G,(i,j)=>[j/M*6,i/3],wB,()=>0.75,true);
    const plate=(a,sx,sy,d)=>{ const c=el(a,1.0275,0.0135), nn=new V(Math.sin(a),0,Math.cos(a)), tx=new V(Math.cos(a),0,-Math.sin(a)); const g=[]; for(const [q,e] of [[-1,-0.002],[-0.8,d],[0.8,d],[1,-0.002]]) g.push([[-1,-0.002],[-0.8,d],[0.8,d],[1,-0.002]].map(([s,e2])=>c.clone().addScaledVector(tx,s*sx).addScaledVector(Y,-q*sy).addScaledVector(nn,Math.min(e,e2)))); sheet('gold',g,(i,j)=>[j/3,i/3],wB); };
    for(let k=-6;k<=6;k++) if(k) plate(k*0.235,0.0125,0.0145,0.006); plate(0,0.03,0.025,0.01); }
  // ---- torque
  { const G=[]; for(let i=0;i<=8;i++){ const b=i/8*TAU, r=[]; for(let k=0;k<=30;k++){ const a=lerp(0.28,TAU-0.28,k/30), f=Math.cos(a); const cx=Math.sin(a)*(0.094+0.0085*Math.cos(b)), cz=-0.012+f*(0.094+0.0085*Math.cos(b)); r.push(new V(cx,1.482-0.026*f+0.0085*Math.sin(b),cz)); } G.push(r); } sheet('gold',G,(i,j)=>[j,i],()=>[[id('spine_03'),1]],null,false,j=>{ const a=lerp(0.28,TAU-0.28,j/30), f=Math.cos(a); return new V(Math.sin(a)*0.094,1.482-0.026*f,-0.012+f*0.094); }); }
  // ---- a cloak hanging from the shoulders down the back
  if(O0.extra==='cloak'){ const M=22,Rn=12,G=[],tr=kTri.filter(t=>Math.abs(t[0].x)<0.24&&t[0].y>0.95); for(let i=0;i<=Rn;i++){ const t=i/Rn, r=[]; for(let k=0;k<=M;k++){ const s=k/M*2-1, open=lerp(2.35,1.45,ss(0,0.25,t)), a=Math.PI+s*open, y=lerp(1.515,0.52+0.05*s*s,t)-0.02*Math.abs(s)*(1-t), d=new V(Math.sin(a),0,Math.cos(a)), c=new V(0,y,-0.025); const p=ray(tr,c.clone().addScaledVector(d,0.6),d.clone().negate()); const fold=(Math.sin(s*13)*0.016+Math.sin(s*6+1)*0.01)*ss(0.1,0.6,t), rx=lerp(0.09,0.235,ss(0,0.16,t))+0.07*t, rz=lerp(0.075,0.15,ss(0,0.2,t))+0.1*t; const q=Math.max(Math.hypot(Math.sin(a)*rx,Math.cos(a)*rz),p?p.distanceTo(c)+0.036:0)+fold; r.push(c.addScaledVector(d,q)); } G.push(r); }
    const wc=(p,i)=>{ const t=i/Rn, l=ss(-0.12,0.12,p.x), lg=0.45*ss(0.6,1,t), pe=ss(0.15,0.6,t)*(1-lg); return [[id('spine_03'),1-pe-lg],[id('pelvis'),pe],[id('thigh_l'),lg*l],[id('thigh_r'),lg*(1-l)]].filter(q=>q[1]>0.001); };
    sheet('cloak',G,(i,j)=>[j/M*5,-i/Rn*8],wc,(i,j)=>lerp(0.82,1,Math.abs(Math.sin(j/M*26))));
    const L=G[Rn], K=G[Rn-1], hm=[]; for(const [m,d] of [[0.45,-0.002],[0.43,0.006],[-0.03,0.006],[-0.04,-0.004]]) hm.push(L.map((p,j)=>{ const r=p.clone().lerp(K[j],m); return r.addScaledVector(new V(p.x,0,p.z+0.025).normalize(),d); })); sheet('cloaktrim',hm,(i,j)=>[j/M*12,1-i/3],p=>wc(p,Rn)); }
  // ---- a veil from the crown of the head down the back
  if(O0.extra==='veil'){ const M=18,Rn=10,G=[],top=O0.veilTop||1.80, hd=tris.filter(t=>cen(t).y>1.2&&Math.abs(cen(t).x)<0.25).map(t=>t.map(i=>pos[i])); for(let i=0;i<=Rn;i++){ const t=i/Rn, r=[]; for(let k=0;k<=M;k++){ const s=k/M*2-1, a=Math.PI+s*lerp(1.75,1.2,t), y=lerp(top,1.12,t), d=new V(Math.sin(a),0,Math.cos(a)), c=new V(0,y,-0.02); const p=ray(hd,c.clone().addScaledVector(d,0.6),d.clone().negate()); const base=lerp(0.06,0.118,ss(0,0.1,t))+0.075*ss(0.35,0.75,t); r.push(c.addScaledVector(d,Math.max(base,p?Math.min(p.distanceTo(c)+0.03,0.26):0)+Math.sin(s*11)*0.008*ss(0.2,0.8,t))); } G.push(r); }
    const wv=(p,i)=>{ const t=i/Rn, b=ss(0.42,0.8,t); return [[id('Head'),1-b],[id('spine_03'),b]].filter(q=>q[1]>0.001); }; sheet('veil',G,(i,j)=>[j/M*3,-i/Rn*5],wv,(i,j)=>lerp(0.86,1,Math.abs(Math.sin(j/M*20))));
    const L=G[Rn], K=G[Rn-1], hm=[]; for(const [m,d] of [[0.4,-0.002],[0.38,0.005],[-0.03,0.005],[-0.04,-0.003]]) hm.push(L.map((p,j)=>p.clone().lerp(K[j],m).addScaledVector(new V(p.x,0,p.z+0.02).normalize(),d))); sheet('veiltrim',hm,(i,j)=>[j/M*7,1-i/3],p=>wv(p,Rn)); }
  // ---- pointed felt cap with cheek flaps
  { const head=tris.filter(t=>cen(t).y>1.44&&Math.abs(cen(t).x)<0.13).map(t=>t.map(i=>pos[i])), M=36, hw=()=>[[id('Head'),1]], hc=y=>new V(0,y,-0.012), rad=(a,y)=>{ const d=new V(Math.sin(a),0,Math.cos(a)), p=ray(head,hc(y).addScaledVector(d,0.5),d.clone().negate()); return p?p.distanceTo(hc(y)):0.08; };
    const CAP={hood:[1.592,1.545,0.205],tiara:[1.545,1.50,0.10],kerchief:[1.555,1.47,0.05],kidaris:[1.70,1.66,0.15],saka:[1.592,1.545,0.31],phryg:[1.60,1.55,0.15],round:[1.715,1.675,0.085],kalath:[1.735,1.70,0.17]}[O0.cap];
    const edge=a=>{ const f=Math.abs(Math.atan2(Math.sin(a),Math.cos(a))); return lerp(lerp(/kid|round|kal/.test(O0.cap)?1.735:1.768,CAP[0],ss(0.72,1.22,f)),CAP[1],ss(1.5,2.5,f)); };
    const G=[], low=8, up=11; const rr=[]; for(let k=0;k<=M;k++){ const a=k/M*TAU+Math.PI, col=[]; for(let i=0;i<=low;i++){ const y=lerp(edge(a),1.772,i/low); const f=Math.abs(Math.atan2(Math.sin(a),Math.cos(a))); const back=ss(1.4,2.6,f)*ss(1.66,1.55,y); col.push(Math.max(rad(a,Math.min(y,1.772)),0.078)+0.0125+back*0.012); } rr.push(col); }
    for(let i=0;i<=low;i++){ const r=[]; for(let k=0;k<=M;k++){ const a=k/M*TAU+Math.PI, y=lerp(edge(a),1.772,i/low); const q=Math.max((rr[k][i]*2+rr[(k+M-1)%M][i]+rr[(k+1)%M][i])/4,rr[k][i],rr[(k+M-1)%M][i]-0.004,rr[(k+1)%M][i]-0.004); r.push(new V(Math.sin(a)*q,y,-0.012+Math.cos(a)*q)); } G.push(r); }
    const base=G[low].map(p=>p.clone()); for(let i=1;i<=up;i++){ const u=i/up; if(O0.cap==='saka'){ const k=Math.pow(1-Math.pow(u,1.25),0.9)*0.96+0.04; r2(base,k,1.772+0.245*u,-0.03*u); }
      else if(O0.cap==='phryg'){ const k=Math.pow(Math.max(0,1-Math.pow(u,2.1)),0.6)*0.9+0.1; r2(base,k,1.772+0.15*Math.sin(u*2.2)/0.94,0.085*u*u*u); }
      else if(O0.cap==='kalath') r2(base,u<0.92?1+0.2*u*u:0.03,1.772+CAP[2]*Math.min(1,u/0.92),-0.015*u);
      else if(O0.cap==='hood'){ const y=1.772+0.205*u, k=Math.pow(Math.max(0,1-Math.pow(u,1.7)),0.85)*0.97+0.03, z=-0.075*u*u+0.02*Math.sin(u*3.1); const cr=1+0.035*Math.sin(u*17); r2(base,k*cr,y,z); }
      else if(O0.cap==='kidaris') r2(base,u<0.92?1+0.1*u:0.03,1.772+CAP[2]*Math.min(1,u/0.92),0); else r2(base,Math.max(0.03,Math.cos(u*Math.PI/2)),1.772+CAP[2]*Math.sin(u*Math.PI/2),O0.cap==='tiara'?0.05*u*u:0); }
    function r2(b,k,y,z){ G.push(b.map(p=>new V(p.x*k,y,-0.012+(p.z+0.012)*k+z))); }
    G.push(G[G.length-1].map(()=>{ const c=new V(); const l=G[G.length-1]; for(let k=0;k<M;k++) c.add(l[k]); return c.multiplyScalar(1/M).add(new V(0,0.012,-0.006)); }));
    G.reverse(); const R=G.length; sheet('felt',G,(i,j)=>[j/M*4,i/R*3],hw,(i,j)=>lerp(1,0.88,ss(0.6,1,i/R)),true);
    const E=[]; const e0=G[R-1], e1=G[R-2]; const O=(p,d)=>p.clone().addScaledVector(new V(p.x,0,p.z+0.012).normalize(),d); const wd=(j,m)=>{ const L=e0[j].distanceTo(e1[j]); return e0[j].clone().add(new V(0,1,0).multiplyScalar(m)); };
    for(const [m,d] of [[0.026,-0.003],[0.024,0.005],[-0.003,0.005],[-0.005,-0.006]]) E.push(e0.map((p,j)=>{ const a=j/M*TAU+Math.PI, y=p.y+m, q=ray(G2(),new V(Math.sin(a)*0.5,Math.max(y,p.y+0.001),-0.012+Math.cos(a)*0.5),new V(-Math.sin(a),0,-Math.cos(a))); const z=q||p.clone(); z.y=y; return O(z,d); }));
    function G2(){ if(G.t) return G.t; const t=[]; for(let i=low>0?up:0;i<R-1;i++) for(let j=0;j<M;j++){ t.push([G[i][j],G[i+1][j],G[i+1][j+1]],[G[i][j],G[i+1][j+1],G[i][j+1]]); } return G.t=t; }
    sheet(O0.split?'captrim':'trim',E,(i,j)=>[j/M*13,1-i/3],hw,null,true); }
  return out;
}
