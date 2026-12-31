
/* ================= Kibitkas: felt houses on wheels, built in metres for people 1.75 m tall =================
   Deck 1.15 m above the grass, wheels 1.44 m across, a doorway 1.75 m high reached by a ladder on the camp side.
   Every kind of wagon is three shapes (wood, felt, embroidered band) drawn as instances, so a ring of sixty costs a few dozen draw calls. */
const _km=new T3.Matrix4(), _kq=new T3.Quaternion(), _ke=new T3.Euler(), _kv=new V(), _kc=new T3.Color();
class Kit{
  constructor(){ this.P=[]; this.N=[]; this.U=[]; this.C=[]; this.I=[]; }
  // a ready shape; the grain of the wood runs along its longest side
  add(g,col,x,y,z,rx,ry,rz,sx,sy,sz){ if(g.type==='DodecahedronGeometry'&&g.parameters.radius>=0.1&&!g.parameters.detail&&!LITE) return this.stone(g.parameters.radius,col,x,y,z,rx,ry,rz,sx,sy,sz); const p=g.attributes.position, n=g.attributes.normal, o=this.P.length/3; g.computeBoundingBox(); const b=g.boundingBox, S=[(b.max.x-b.min.x)*(sx||1),(b.max.y-b.min.y)*(sy||1),(b.max.z-b.min.z)*(sz||1)], L=S[0]>=S[1]&&S[0]>=S[2]?0:S[1]>=S[2]?1:2, sc=[sx||1,sy||1,sz||1], u0=(o*0.137)%1;
    _km.compose(new V(x||0,y||0,z||0),_kq.setFromEuler(_ke.set(rx||0,ry||0,rz||0)),new V(sc[0],sc[1],sc[2])); const nm=new T3.Matrix3().getNormalMatrix(_km); _kc.set(col);
    for(let i=0;i<p.count;i++){ const l=[p.getX(i)*sc[0],p.getY(i)*sc[1],p.getZ(i)*sc[2]]; this.U.push(l[L]*0.55+u0,(l[(L+1)%3]+l[(L+2)%3])*1.3+u0*3); _kv.fromBufferAttribute(p,i).applyMatrix4(_km); this.P.push(_kv.x,_kv.y,_kv.z); _kv.fromBufferAttribute(n,i).applyMatrix3(nm).normalize(); this.N.push(_kv.x,_kv.y,_kv.z); this.C.push(_kc.r,_kc.g,_kc.b); }
    if(g.index) for(let i=0;i<g.index.count;i++) this.I.push(o+g.index.getX(i)); else for(let i=0;i<p.count;i++) this.I.push(o+i); return this; }
  // a field stone: rounded, mottled, without the grain of the wood
  stone(r,col,x,y,z,rx,ry,rz,sx,sy,sz){ const o=this.P.length/3, i0=(o*7+Math.round(Math.abs((x||0)*31+(z||0)*17)*10))%COBBLES.length, g=COBBLES[i0], p=g.attributes.position, n=g.attributes.normal, w=(x||0)*5.1+(z||0)*3.7; _km.compose(new V(x||0,y||0,z||0),_kq.setFromEuler(_ke.set(rx||0,ry||0,rz||0)),new V(r*1.12*(sx||1),r*1.25*(sy||1),r*1.12*(sz||1))); const nm=new T3.Matrix3().getNormalMatrix(_km); _kc.set(col);
    for(let i=0;i<p.count;i++){ const X=p.getX(i), Y=p.getY(i)-0.45, Z=p.getZ(i), m=0.86+0.13*Math.sin(X*4.3+w)*Math.cos(Z*5.1-w)+0.12*Math.sin(X*17+Y*13+w)*Math.sin(Z*19-Y*7)+0.10*n.getY(i); this.U.push(0.31+X*0.012,0.27+Z*0.012); _kv.set(X,Y,Z).applyMatrix4(_km); this.P.push(_kv.x,_kv.y,_kv.z); _kv.fromBufferAttribute(n,i).applyMatrix3(nm).normalize(); this.N.push(_kv.x,_kv.y,_kv.z); this.C.push(_kc.r*m,_kc.g*m,_kc.b*m); }
    for(let i=0;i<g.index.count;i++) this.I.push(o+g.index.getX(i)); return this; }
  box(w,h,d,col,x,y,z,rx,ry,rz){ return this.add(new T3.BoxGeometry(w,h,d),col,x,y,z,rx,ry,rz); }
  rod(a,b,r,col,seg){ if(LITE){ if(r<0.02) return this; seg=4; } const d=new V().subVectors(b,a), L=d.length(), g=new T3.CylinderGeometry(r,r,L,seg||6,1,true); const q=new T3.Quaternion().setFromUnitVectors(new V(0,1,0),d.normalize()), e=new T3.Euler().setFromQuaternion(q); return this.add(g,col,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,e.x,e.y,e.z); }
  // a rope or hoop through points
  tube(pts,r,col,seg,closed){ if(LITE&&r<0.02) return this; const c=new T3.CatmullRomCurve3(pts,!!closed); return this.add(new T3.TubeGeometry(c,closed?pts.length:Math.round(pts.length*1.2),r,seg||4,!!closed),col); }
  // the same with a hole where cut(x,y,z) says so
  cutSkin(cut,...a){ const o=this.I.length; this.skin(...a); const L=this.I.splice(o); for(let i=0;i<L.length;i+=3){ let x=0,y=0,z=0; for(let k=0;k<3;k++){ x+=this.P[L[i+k]*3]/3; y+=this.P[L[i+k]*3+1]/3; z+=this.P[L[i+k]*3+2]/3; } if(!cut(x,y,z)) this.I.push(L[i],L[i+1],L[i+2]); } return this; }
  // a cloth surface: f(u,v) gives a point, the normals are worked out from its slope, shade(u,v) dirt and folds
  skin(f,nu,nv,ku,kv,col,shade,flip){ const o=this.P.length/3, e=1e-3, a=new V(), b=new V(), c=new V(), d=new V(); _kc.set(col); const cr=_kc.r, cg=_kc.g, cb=_kc.b;
    for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++){ const u=i/nu, v=j/nv, p=f(u,v); this.P.push(p[0],p[1],p[2]); const u1=Math.min(1,u+e), u0=Math.max(0,u-e), v1=Math.min(1,v+e), v0=Math.max(0,v-e);
      a.fromArray(f(u1,v)); b.fromArray(f(u0,v)); c.fromArray(f(u,v1)); d.fromArray(f(u,v0)); a.sub(b).cross(c.sub(d)); if(flip) a.negate(); if(a.lengthSq()<1e-16) a.set(0,1,0); a.normalize(); this.N.push(a.x,a.y,a.z); this.U.push(typeof ku==='function'?ku(u):u*ku,v*kv); const s=shade?shade(u,v):1; this.C.push(cr*s,cg*s,cb*s); }
    for(let j=0;j<nv;j++) for(let i=0;i<nu;i++){ const q=o+j*(nu+1)+i, w=q+nu+1; if(flip) this.I.push(q,w,q+1,q+1,w,w+1); else this.I.push(q,q+1,w,q+1,w+1,w); } return this; }
  geo(){ const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(this.P,3)); g.setAttribute('normal',new T3.Float32BufferAttribute(this.N,3)); g.setAttribute('uv',new T3.Float32BufferAttribute(this.U,2)); g.setAttribute('color',new T3.Float32BufferAttribute(this.C,3)); g.setIndex(this.I); g.computeBoundingSphere(); return g; }
}
let LITE=false;   // while true, shapes are built for wagons far away: plain wheels, no ropes
let _woodTex=null, _clothTex=null, WAGON_M=null;
function woodTex(){ if(_woodTex) return _woodTex; _woodTex=canvasTex(256,256,(x,w,h)=>{ x.fillStyle='#d8d2c8'; x.fillRect(0,0,w,h);
    for(let i=0;i<230;i++){ const y=Math.random()*h, v=Math.random(); x.strokeStyle=v<0.6?'rgba(70,46,26,'+(0.08+Math.random()*0.22)+')':'rgba(255,246,228,'+(0.1+Math.random()*0.2)+')'; x.lineWidth=0.6+Math.random()*1.8; const a=Math.random()*3, k=1+(Math.random()*2|0), ph=Math.random()*TAU; x.beginPath(); for(let q=0;q<=w;q+=16){ const yy=y+Math.sin(q/w*TAU*k+ph)*a; if(q) x.lineTo(q,yy); else x.moveTo(q,yy); } x.stroke(); }
    for(let i=0;i<5;i++){ const a=20+Math.random()*(w-40), b=20+Math.random()*(h-40); for(let r=9;r>1;r-=2){ x.strokeStyle='rgba(60,36,18,.35)'; x.lineWidth=1; x.beginPath(); x.ellipse(a,b,r*1.7,r,0,0,TAU); x.stroke(); } } });
  _woodTex.wrapS=_woodTex.wrapT=T3.RepeatWrapping; return _woodTex; }
// beaten felt: matted wool, darker fibres, overlapping sheets sewn with a thick thread
function clothTex(){ if(_clothTex) return _clothTex; _clothTex=canvasTex(512,512,(x,w,h)=>{ x.fillStyle='#ece6da'; x.fillRect(0,0,w,h);
    for(let i=0;i<70;i++){ const a=Math.random()*w, b=Math.random()*h, r=30+Math.random()*70, d=Math.random()<0.55?'120,96,66':'255,252,244'; for(const ox of [-w,0,w]) for(const oy of [-h,0,h]){ if(a+ox<-r||a+ox>w+r||b+oy<-r||b+oy>h+r) continue; const g=x.createRadialGradient(a+ox,b+oy,0,a+ox,b+oy,r); g.addColorStop(0,'rgba('+d+',.13)'); g.addColorStop(1,'rgba('+d+',0)'); x.fillStyle=g; x.fillRect(a+ox-r,b+oy-r,r*2,r*2); } }
    x.lineCap='round'; for(let i=0;i<5200;i++){ const a=Math.random()*w, b=Math.random()*h, l=3+Math.random()*8, t=Math.random()*TAU; x.strokeStyle=Math.random()<0.5?'rgba(110,88,60,.16)':'rgba(255,253,246,.25)'; x.lineWidth=0.6+Math.random(); x.beginPath(); x.moveTo(a,b); x.quadraticCurveTo(a+Math.cos(t)*l*0.5+2,b+Math.sin(t)*l*0.5,a+Math.cos(t)*l,b+Math.sin(t)*l); x.stroke(); }
    for(const xx of [0.5,256.5]){ const g=x.createLinearGradient(xx,0,xx+26,0); g.addColorStop(0,'rgba(80,60,38,.5)'); g.addColorStop(1,'rgba(80,60,38,0)'); x.fillStyle=g; x.fillRect(xx,0,26,h); x.strokeStyle='rgba(58,38,22,.75)'; x.lineWidth=2.4; for(let k=6;k<h;k+=22){ x.beginPath(); x.moveTo(xx+4,k); x.lineTo(xx+15,k+8); x.stroke(); } } });
  _clothTex.wrapS=_clothTex.wrapT=T3.RepeatWrapping; _clothTex.anisotropy=8; return _clothTex; }
function wagonMats(){ if(WAGON_M) return WAGON_M; const bt=animalFeltTex('#4e1b14','#c08a3a','#d9cbac',2); bt.wrapS=T3.RepeatWrapping; bt.anisotropy=8;
  return WAGON_M={wood:grainify(new T3.MeshStandardMaterial({map:woodTex(),vertexColors:true,roughness:0.95}),1,1.1),felt:grainify(new T3.MeshStandardMaterial({map:clothTex(),vertexColors:true,roughness:0.95,side:T3.DoubleSide}),3,2),band:grainify(new T3.MeshStandardMaterial({map:bt,vertexColors:true,roughness:0.95,side:T3.DoubleSide}),3,1.5)}; }
const WOOD=['#82694f','#735a43','#8d775b','#6a523c'], OAK='#54402f', ROPE='#a08a64', RED='#7e2e1e';   // timber that has stood in sun and rain; red ochre, not paint
// how far round a closed outline, by length: keeps patterns from stretching along its straight sides
function alongOutline(at,n){ const N=720, L=[0]; let p=at(0); for(let i=1;i<=N;i++){ const q=at(i/N); L.push(L[i-1]+Math.hypot(q[0]-p[0],q[2]-p[2])); p=q; } return u=>{ const t=clamp(u,0,1)*N, i=Math.min(N-1,Math.floor(t)); return lerp(L[i],L[i+1],t-i)/L[N]*n; }; }
/* a wheel made of three planks with two crescent openings, a rim, battens and a long hub; the axle runs along x */
let _wheelK=null, _wheelL=null;
function wheelKit(){ if(LITE) return _wheelL||(_wheelL=new Kit().add(new T3.CylinderGeometry(0.71,0.71,0.13,18).rotateZ(Math.PI/2),'#675039').add(new T3.CylinderGeometry(0.12,0.16,0.3,6,1,true).rotateZ(-Math.PI/2),WOOD[0],0.13,0,0)); if(_wheelK) return _wheelK; const k=new Kit(), R=0.72, disc=new T3.Shape(); disc.absarc(0,0,R-0.05,0,TAU,false);
  for(const s of [-1,1]){ const h=new T3.Path(), a0=s>0?-0.75:Math.PI-0.75, a1=a0+1.5; h.absarc(0,0,0.5,a0,a1,false); h.absarc(s*0.13,0,0.29,s>0?0.95:Math.PI+0.95,s>0?-0.95:Math.PI-0.95,true); disc.holes.push(h); }
  k.add(new T3.ExtrudeGeometry(disc,{depth:0.09,bevelEnabled:false,curveSegments:11}).translate(0,0,-0.045).rotateY(Math.PI/2),WOOD[1]);
  const rim=new T3.Shape(); rim.absarc(0,0,R,0,TAU,false); const ih=new T3.Path(); ih.absarc(0,0,R-0.1,0,TAU,true); rim.holes.push(ih); k.add(new T3.ExtrudeGeometry(rim,{depth:0.15,bevelEnabled:false,curveSegments:13}).translate(0,0,-0.075).rotateY(Math.PI/2),OAK);
  for(const s of [-1,1]){ k.box(0.13,0.1,1.1,WOOD[2],0,s*0.4,0); for(const y of [-0.2,0.2]) k.box(0.1,0.012,1.26,'#2a1a0e',0,y,0); }
  k.add(new T3.CylinderGeometry(0.11,0.17,0.24,10).rotateZ(-Math.PI/2),WOOD[0],0.16,0,0); k.box(0.05,0.3,0.045,'#3a3632',0.24,0,0); return _wheelK=k; }
Kit.prototype.join=function(k,x,y,z,flip){ const o=this.P.length/3; for(let i=0;i<k.P.length;i+=3){ this.P.push(k.P[i]*(flip?-1:1)+x,k.P[i+1]+y,k.P[i+2]*(flip?-1:1)+z); this.N.push(k.N[i]*(flip?-1:1),k.N[i+1],k.N[i+2]*(flip?-1:1)); } this.U=this.U.concat(k.U); this.C=this.C.concat(k.C); for(const i of k.I) this.I.push(o+i); return this; };
const DECK=1.15, WGEO=new Map();
const potGeo=()=>new T3.LatheGeometry([[0,0],[0.09,0.01],[0.17,0.14],[0.18,0.26],[0.12,0.38],[0.1,0.43],[0.13,0.47]].map(q=>new T3.Vector2(q[0],q[1])),9);
let OPENW=false;   // while true, a wagon is built with a real doorway: the one the player stands by
function wagonGeo(type,six,yoked){ const key=type+six+yoked+(LITE?'far':'')+(OPENW?'open':''); if(WGEO.has(key)) return WGEO.get(key);
  const w=new Kit(), f=new Kit(), b=new Kit(), Z=six?7.0:5.4, h=Z/2, HW=1.62, r=mulberry(type.length*77+(six?5:1));
  const pw=()=>new T3.Color(WOOD[(r()*4)|0]).multiplyScalar(0.88+r()*0.24);
  // the frame: two long beams, cross beams that stick out, a deck of separate planks, a low board with stakes
  for(const s of [-1,1]) w.box(0.16,0.2,Z+0.5,OAK,s*0.95,DECK-0.24,0);
  const nc=six?5:4; for(let i=0;i<nc;i++) w.box(HW*2+0.24,0.13,0.15,OAK,0,DECK-0.1,-h+0.3+i*(Z-0.6)/(nc-1));
  const np=six?15:12; for(let i=0;i<np;i++) w.box(HW*2+(r()-0.5)*0.1,0.055,Z/np-0.02,pw(),0,DECK-0.01+(r()-0.5)*0.012,-h+(i+0.5)*Z/np);
  const door=0.62, open=OPENW, gap=(px,py,pz)=>px>0.5&&Math.abs(pz)<0.47&&py>DECK-0.2&&py<DECK+1.62, NU=open?120:0;
  for(const s of [-1,1]){ const cut=s>0&&door; for(const [z0,z1] of cut?[[-h,-door],[door,h]]:[[-h,h]]) for(const y of [0.12,0.29]) w.box(0.05,0.14,z1-z0-0.04,pw(),s*(HW-0.02),DECK+y,(z0+z1)/2); for(let i=0;i<nc+1;i++) w.box(0.08,0.52,0.08,OAK,s*(HW+0.05),DECK+0.13,-h+0.12+i*(Z-0.24)/nc); }
  const wz=six?[-h+0.78,-1.22,h-1.0]:[-h+1.0,h-1.0]; for(const z of wz){ w.add(new T3.CylinderGeometry(0.075,0.075,3.5,7).rotateZ(Math.PI/2),OAK,0,0.72,z); w.box(0.2,0.24,0.24,OAK,-0.95,0.86,z); w.box(0.2,0.24,0.24,OAK,0.95,0.86,z); w.join(wheelKit(),1.86,0.72,z,false); w.join(wheelKit(),-1.86,0.72,z,true); }
  // the draught pole: at rest it is turned aside with the yoke on the ground
  if(!yoked){ const a=new V(0.45,DECK-0.3,h), q=new V(1.95,0.2,h+1.75); w.rod(a,q,0.065,WOOD[1],7); const c=0.71; w.box(1.7,0.1,0.13,WOOD[0],q.x,q.y+0.02,q.z,0,c,0.05); for(const s of [-0.5,0.5]) w.add(new T3.TorusGeometry(0.2,0.025,4,9,Math.PI),OAK,q.x+Math.cos(c)*s,q.y,q.z-Math.sin(c)*s,0,c,Math.PI); }
  const wrinkle=(a,n)=>Math.sin(a*n)*0.5+Math.sin(a*n*2.3+1.3)*0.3;
  const doorway=(x,y0,dh,dw)=>{ for(const s of [-1,1]) w.box(0.14,dh+0.1,0.11,RED,x,y0+dh/2,s*(dw/2+0.04)); w.box(0.17,0.13,dw+0.34,RED,x+0.01,y0+dh+0.06,0); w.box(0.16,0.07,dw+0.2,OAK,x,y0+0.03,0);
    if(!open) f.box(0.03,dh,dw,'#1c120b',x+0.005,y0+dh/2,0); else { for(const s of [-1,1]) w.box(0.26,dh+0.06,0.05,OAK,x-0.12,y0+dh/2,s*(dw/2+0.005)); w.box(0.26,0.05,dw,OAK,x-0.12,y0+dh+0.01,0); } // the dark inside, and a heavy felt curtain drawn half aside
    if(!open) f.skin((u,v)=>[x+0.05+0.045*Math.sin(u*17)*(0.4+0.6*v),y0+dh*(1-v*0.96),-dw/2+dw*(0.02+u*lerp(0.94,0.52,Math.min(1,v*1.7)*(1-0.3*v)))],14,6,0.5,0.8,'#6f2a1e',(u,v)=>0.82+0.2*Math.sin(u*17));
    b.skin((u,v)=>[x+0.085,y0+dh+0.05+0.11*(0.5-v),-dw/2-0.12+u*(dw+0.24)],1,1,0.35,1,'#ffffff');
    // the ladder leans on the deck
    const A=[HW+0.08,DECK-0.02], B=[HW+0.95,0.02]; for(const s of [-0.36,0.36]) w.rod(new V(A[0],A[1]+0.05,s),new V(B[0],B[1],s),0.04,OAK,6); for(let i=1;i<=4;i++){ const t=i/4.6; w.box(0.17,0.045,0.78,pw(),lerp(A[0],B[0],t),lerp(A[1],B[1],t)+0.02,0); } };
  const gir=(path,y,n,rad,col)=>{ const L=[]; for(let i=0;i<n;i++) L.push(path(i/n,y)); w.tube(L,rad,col||ROPE,3,true); };
  if(type==='dome'){ const RX=1.38, RZ=h-(six?0.55:0.4), pr=[[0.98,0],[1.02,0.5],[1.03,1.1],[1.0,1.72],[1.09,1.66],[1.07,1.84],[0.88,2.16],[0.62,2.5],[0.36,2.76],[0.2,2.86]];
    const ell=(u,k)=>{ const a=u*TAU, c=Math.cos(a), s=Math.sin(a), e=0.78; return [Math.sign(c)*Math.pow(Math.abs(c),e)*RX*k,Math.sign(s)*Math.pow(Math.abs(s),e)*RZ*k]; };
    const at=(u,v)=>{ const q=clamp(v,0,1)*(pr.length-1), i=Math.min(pr.length-2,Math.floor(q)), t=q-i, k=lerp(pr[i][0],pr[i+1][0],t), y=lerp(pr[i][1],pr[i+1][1],t), a=u*TAU, fold=y<1.7?1+0.008*wrinkle(a,9):1, sag=y>1.75&&y<2.8?-0.05*Math.pow(Math.abs(Math.sin(a*6)),0.8)*Math.sin((y-1.75)/1.1*Math.PI):0, p=ell(u,k*fold); return [p[0],DECK+0.03+y+sag,p[1]]; };
    f.cutSkin(open?gap:()=>false,(u,v)=>at(1-u,v),NU||36,open?28:14,alongOutline(u=>at(1-u,0.2),six?7:5.5),2.6,'#ffffff',(u,v)=>v<0.1?0.66+v*3:(v>0.33&&v<0.46?0.72:1)*(0.95+0.06*Math.sin(u*TAU*12)));
    b.cutSkin(open?gap:()=>false,(u,v)=>{ const p=ell(1-u,1.045); return [p[0],DECK+1.33+v*0.32,p[1]]; },NU||36,1,alongOutline(u=>{ const p=ell(1-u,1.045); return [p[0],0,p[1]]; },six?5:4.2),1,'#ffffff');
    const ring=(u,y,k)=>{ const p=ell(u,k); return new V(p[0],DECK+y,p[1]); }; for(const [y,k] of [[0.28,1.03],[0.72,1.045],[1.18,1.055]]) if(open){ const L=[]; for(let i=0;i<=24;i++) L.push(ring(0.062+0.876*i/24,y,k)); w.tube(L,0.018,ROPE,3); } else gir((u,yy)=>ring(u,yy,k),y,26,0.018);
    for(let i=0;i<8;i++){ const u=(i+0.5)/8, L=[]; for(const v of [0.5,0.6,0.7,0.8,0.9,1]){ const p=at(u,v); L.push(new V(p[0]*1.015,p[1]+0.05,p[2]*1.015)); } w.tube(L,0.017,ROPE,3); }
    w.add(new T3.TorusGeometry(0.29,0.05,5,14).rotateX(Math.PI/2),OAK,0,DECK+2.93,0,0,0,0,1,1,1.8); w.box(0.05,0.05,1.02,OAK,0,DECK+2.98,0); w.box(0.58,0.05,0.05,OAK,0,DECK+2.98,0);
    f.skin((u,v)=>[-0.42+u*0.5,DECK+3.02+0.1*Math.sin(u*2.4)-u*0.03,-0.62+v*1.24],4,4,0.3,0.6,'#e8dcc8');
    doorway(RX*1.03+0.05,DECK+0.02,1.62,0.92);
    for(const [x,z,s] of [[1.25,h-0.32,1.15],[0.75,h-0.3,0.9],[-1.2,-h+0.3,1.1]]) f.add(potGeo(),'#b06a40',x,DECK+0.02,z,0,0,0,s,s,s);
  } else if(type==='house'){ const HX=1.4, HZ=h-0.28, WH=1.72, RHh=0.92;
    /* a wall with a doorway needs even columns: the plain angle leaves none near the middle of a side */
    const even=u=>{ const q=((u%1)+1)%1*8, o=Math.min(7,Math.floor(q)), f=q-o, r=(o&1)?1-f:f, x=Math.asin(Math.pow(0.933*r,5)), m=Math.PI/4, near=x/Math.asin(Math.pow(0.933,5))*m; return (o&1)?(o+1)*m-near:o*m+near; };
    const wall=(u,v)=>{ const a=open?even(u):u*TAU, c=Math.cos(a), s=Math.sin(a), e=0.2, k=1-0.035*v+0.007*wrinkle(a,13); return [Math.sign(c)*Math.pow(Math.abs(c),e)*HX*k,DECK+0.03+v*WH,Math.sign(s)*Math.pow(Math.abs(s),e)*HZ*k]; };
    f.cutSkin(open?gap:()=>false,(u,v)=>wall(1-u,v),NU||40,open?16:4,alongOutline(u=>wall(1-u,0),six?7:5.6),1.8,'#ffffff',(u,v)=>v<0.2?0.68+v*1.5:v>0.9?0.78:0.98);
    const top=(s,zz)=>DECK+WH+RHh*(1-Math.pow(Math.abs(s),1.75))-0.045*Math.sin(clamp((zz+1)/2,0,1)*Math.PI)-0.03*Math.pow(Math.abs(Math.sin(zz*Math.PI*2.5)),0.7);
    f.skin((u,v)=>{ const s=u*2-1, z=v*2-1, ov=Math.abs(s)>0.96?-0.07:0; return [-s*1.6,top(s,z)+0.03+ov,z*(HZ+0.24)]; },14,10,2.6,six?5:4,'#f4ece0',(u,v)=>(Math.abs(u*2-1)>0.9?0.74:1)*(0.93+0.07*Math.cos(v*TAU*2.5)));
    for(const e of [-1,1]) f.skin((u,v)=>{ const s=u*2-1; return [s*1.52*e,lerp(DECK+WH-0.10,top(s*0.95,e)+0.035,v),e*(HZ-0.02)]; },12,1,2,0.6,'#e6dccb');
    for(const e of [-1,1]){ const z=e*(HZ+0.2); for(const s of [-1,1]) w.rod(new V(s*1.62,DECK+WH-0.12,z),new V(-s*0.2,DECK+WH+RHh+0.3,z),0.038,OAK,6); }
    w.rod(new V(0,DECK+WH+RHh+0.07,-HZ-0.36),new V(0,DECK+WH+RHh+0.07,HZ+0.36),0.045,OAK,7);
    for(const zz of [-0.72,-0.34,0.34,0.72]){ const L=[]; for(let i=0;i<=8;i++){ const s=-1+i/4; L.push(new V(s*1.62,top(s,zz)+0.07,zz*HZ)); } w.tube(L,0.018,ROPE,3); for(const s of [-1,1]) w.rod(new V(s*1.62,DECK+WH+0.08,zz*HZ),new V(s*1.6,DECK+0.35,zz*HZ),0.013,ROPE,3); }
    for(const s of [-1,1]) for(const e of [-1,1]) w.box(0.11,WH+0.05,0.11,OAK,s*(HX-0.005),DECK+WH/2,e*(HZ-0.01));
    b.cutSkin(open?gap:()=>false,(u,v)=>{ const p=wall(1-u,0.86); return [p[0]*1.018,DECK+1.33+v*0.3,p[2]*1.01]; },NU||40,1,alongOutline(u=>wall(1-u,0.86),six?7:5.8),1,'#ffffff');
    // small lattice windows and a round shield on the wall
    for(const s of [-1,1]) for(const e of [-1,1]){ const x=s*(HX+0.005), z=e*(HZ*0.62); f.box(0.02,0.42,0.5,'#1c120b',x,DECK+0.98,z); for(let i=-1;i<=1;i++) for(const t of [-1,1]) w.box(0.03,0.62,0.028,WOOD[2],x+s*0.02,DECK+0.98,z+i*0.15,t*0.72,0,0); for(const y of [-0.24,0.24]) w.box(0.06,0.055,0.62,RED,x+s*0.02,DECK+0.98+y,z); for(const t of [-0.29,0.29]) w.box(0.06,0.5,0.055,RED,x+s*0.02,DECK+0.98,z+t); }
    doorway(HX+0.05,DECK+0.02,1.6,0.92);
    w.add(new T3.CylinderGeometry(0.3,0.34,0.05,14).rotateZ(-Math.PI/2),'#8e5a30',HX+0.05,DECK+0.92,-HZ*0.27); w.add(new T3.SphereGeometry(0.09,8,5),'#c99a3e',HX+0.08,DECK+0.92,-HZ*0.27);
  } else { const RW=1.46, H=2.02, HZ=h-0.2, n=six?5:4, sec=(t,k)=>{ const c=Math.cos(t), s=Math.sin(t); return [Math.sign(c)*Math.pow(Math.abs(c),0.72)*RW*k,DECK+0.05+Math.pow(s,0.86)*H*k]; };
    f.cutSkin(open?(x,y,z)=>x>0.5&&Math.abs(z)<0.5&&y<DECK+1.66:()=>false,(u,v)=>{ const q=v*n, sag=1-0.045*Math.pow(Math.abs(Math.sin(q*Math.PI)),0.9), p=sec(Math.PI*(1-u),sag); return [-p[0],p[1],-(v*2-1)*HZ]; },open?40:16,open?n*14:n*4,3,six?5:4,'#ffffff',(u,v)=>(Math.min(u,1-u)<0.12?0.68+Math.min(u,1-u)*2.6:1)*(0.9+0.1*Math.pow(Math.abs(Math.cos(v*n*Math.PI)),2)));
    for(let i=0;i<=n;i++){ const z=-HZ+i*2*HZ/n, L=[]; for(let k=0;k<=10;k++){ const p=sec(Math.max(0.001,Math.min(Math.PI-0.001,Math.PI*k/10)),i===0||i===n?1.012:0.985); L.push(new V(p[0],p[1],z)); } w.tube(L,i===0||i===n?0.045:0.03,OAK,5); if(i>0&&i<n){ const M=L.map(q=>new V(q.x*1.035,DECK+(q.y-DECK)*1.03,q.z+0.12)); w.tube(M,0.016,ROPE,3); } }
    // the back is sewn shut, the front has a dark inside and two curtains tied aside
    f.skin((u,v)=>{ const p=sec(Math.PI*u,1.004); return [p[0]*v,DECK+0.05+(p[1]-DECK-0.05)*v,-HZ+0.03]; },16,1,2,1,'#ddd2be');
    f.skin((u,v)=>{ const p=sec(Math.PI*u,open?1.0:0.95); return [p[0]*v,DECK+0.05+(p[1]-DECK-0.05)*v,HZ-0.6]; },16,1,1,1,open?'#ddd2be':'#1c120b');
    for(const s of [-1,1]) f.skin((u,v)=>{ const y=1-v, xm=RW*0.97*Math.pow(Math.max(0,1-Math.pow(y,2.6)),0.42), tie=0.62*Math.exp(-Math.pow((y-0.42)/0.24,2))+0.12, x0=xm*Math.min(0.98,0.12+tie); return [s*lerp(x0,xm,u),DECK+0.05+y*H*0.97,HZ-0.06+0.04*Math.sin(u*14)]; },10,8,0.8,1.2,'#742c20',(u,v)=>0.8+0.22*Math.sin(u*14));
    for(const s of [-1,1]) for(const [z0,z1] of s<0?[[-HZ+0.1,HZ-0.1]]:[[-HZ+0.1,-0.6],[0.6,HZ-0.1]]) b.skin((u,v)=>[s*(RW*0.985+0.03-v*0.02),DECK+0.42+v*0.32,s>0?lerp(z0,z1,u):lerp(z1,z0,u)],1,1,(z1-z0)*0.34,1,'#ffffff');
    w.add(new T3.CylinderGeometry(0.13,0.13,Z*0.28,9).rotateX(Math.PI/2),'#cdbd9c',HW+0.02,DECK+0.46,-Z*0.29); for(const z of [-0.39,-0.19]) w.box(0.3,0.3,0.03,ROPE,HW+0.02,DECK+0.46,Z*z);
    { const X=RW-0.02, wx=y=>{ const s=Math.pow(clamp(y/H,0,0.999),1/0.86); return Math.pow(Math.sqrt(1-s*s),0.72)*RW*0.97; }, TY=1.68; for(const s of [-1,1]) f.skin((u,v)=>{ const y=u*TY; return [lerp(wx(y),X+0.02,v),DECK+0.05+y,s*0.53]; },10,1,1,0.3,'#e6dccb'); f.skin((u,v)=>[lerp(wx(TY)-0.05,X+0.95,v),DECK+0.05+TY+0.07+0.02*Math.sin(v*3)-0.06*v*v,(u*2-1)*(0.62+0.06*v)],4,8,1,0.9,'#d8cdb8',(u,v)=>0.94+0.06*Math.cos(v*9)); for(const s of [-1,1]) w.rod(new V(X+0.05,DECK+0.35,s*0.58),new V(X+0.88,DECK+1.72,s*0.64),0.022,OAK,5); doorway(X+0.02,DECK+0.02,1.6,0.92); }
  }
  // household things under the deck: a basket and a waterskin on a peg
  w.add(new T3.CylinderGeometry(0.24,0.17,0.3,10),'#a5824c',-0.5,DECK-0.55,six?1.3:0.2); for(const s of [-0.18,0.18]) w.rod(new V(-0.5+s,DECK-0.42,six?1.3:0.2),new V(-0.5+s,DECK-0.12,six?1.3:0.2),0.012,ROPE,3);
  w.add(new T3.SphereGeometry(0.17,8,6),'#7a4a2a',HW+0.16,DECK-0.2,-h+0.55,0,0,0,0.7,1.35,1);
  const out={wood:w.geo(),felt:f.geo(),band:b.geo(),tris:[w.I.length/3,f.I.length/3,b.I.length/3],Z,top:DECK+(type==='dome'?2.95:type==='house'?2.68:1.9)}; WGEO.set(key,out); return out; }
function mulberry(a){ return ()=>{ a=(a+0x6D2B79F5)|0; let t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; }; }
const FELT_TINT=['#8a745c','#97795a','#a98a5e','#b3976c','#84766a','#a39882'];
const WAGON_K=1.17;   // a grown man walks in through the door without stooping
function wagonHomes(list){ const G_=new Map(), o=new T3.Object3D(), M=wagonMats();
  for(const sp of list){ const g=wagonGeo(sp.type,!!sp.six,!!sp.yoked), key=sp.type+!!sp.six+!!sp.yoked, len=sp.L*(sp.ws||1.3); let e=G_.get(key); if(!e) G_.set(key,e={g,L:[]});
    const col=new T3.Color(FELT_TINT[(Math.random()*FELT_TINT.length)|0]).lerp(new T3.Color('#e6dcc8'),sp.light?0.55:0.06).multiplyScalar(rand(0.92,1.06));
    o.position.set(sp.x,groundH(sp.x,sp.z),sp.z); o.rotation.set(0,sp.rot,0); o.scale.set(WAGON_K,WAGON_K,clamp(len/g.Z,0.9*WAGON_K,1.06*WAGON_K)); o.updateMatrix(); e.L.push({m:o.matrix.clone(),col,sp});
    if(sp.ring) CAMP_WAGONS.push({x:sp.x,z:sp.z,a:sp.a,top:g.top*WAGON_K});
    const fx=Math.sin(sp.rot), fz=Math.cos(sp.rot), ob=[{x:sp.x,z:sp.z,r:2.55},{x:sp.x+fx*len*0.3,z:sp.z+fz*len*0.3,r:2.45},{x:sp.x-fx*len*0.3,z:sp.z-fz*len*0.3,r:2.45}]; obstacles.push(...ob); if(!sp.yoked) KIBS.push({i:KIBS.length,x:sp.x,z:sp.z,rot:sp.rot,type:sp.type,six:!!sp.six,sz:o.scale.z,h:g.Z/2,base:o.position.y,m:o.matrix.clone(),col,ob,ims:null}); }
  for(const [key,e] of G_){ const q0=e.L[0].sp; LITE=true; let lite; try{ lite=wagonGeo(q0.type,!!q0.six,!!q0.yoked); }finally{ LITE=false; }
    const near=wagonInst(e,e.g.wood,'wood'), far=wagonInst(e,lite.wood,'wood'); near.forEach((n,i)=>{ far[i].visible=false; WAGON_LOD.push({n,f:far[i],far:false}); }); wagonInst(e,e.g.felt,'felt'); wagonInst(e,e.g.band,'band'); } }
const WAGON_LOD=[], KIBS=[], KIB_IMS=[];
function wagonLod(){ for(const q of WAGON_LOD){ const b=q.n.geometry.boundingSphere, d=b.center.distanceTo(camera.position)-b.radius, far=d>(q.far?20:24)*(QUAL.level>=2?0.7:[1,2.5,6][TOP()]); if(far!==q.far){ q.far=far; q.n.visible=!far; q.f.visible=far; } } }
function wagonInst(e,geo,k){ const M=wagonMats(); { const im=new T3.InstancedMesh(geo,M[k],e.L.length); e.L.forEach((q,i)=>{ im.setMatrixAt(i,q.m); if(k==='felt') im.setColorAt(i,q.col); }); im.castShadow=k!=='band'; im.receiveShadow=true; const L=chunkStatic(im,28); KIB_IMS.push(...L); return L; } }

/* a baggage cart: four wheels, a low deck 0.95 m up, a hooped cover (a tilt over the load for the Persians) */
let _cart=null, _tentG=null;
function kitGroup(parts){ const g=new T3.Group(), M=wagonMats(); for(const [geo,k,col] of parts){ let m=M[k]; if(col){ m=m.clone(); m.color.set(col); } const o=new T3.Mesh(geo,m); o.castShadow=o.receiveShadow=true; g.add(o); } return g; }
function cartGeo(){ if(_cart) return _cart; const w=new Kit(), f=new Kit(), r=mulberry(9), D=0.95, h=1.75, pw=()=>new T3.Color(WOOD[(r()*4)|0]).multiplyScalar(0.86+r()*0.24);
  for(const s of [-1,1]) w.box(0.12,0.16,h*2+0.3,OAK,s*0.6,D-0.17,0); for(let i=0;i<9;i++) w.box(2.0+(r()-0.5)*0.08,0.05,h*2/9-0.015,pw(),0,D,-h+(i+0.5)*h*2/9);
  for(const s of [-1,1]){ for(const y of [0.12,0.3,0.48]) w.box(0.04,0.12,h*2-0.05,pw(),s*0.98,D+y,0); for(let i=0;i<4;i++) w.box(0.07,0.72,0.07,OAK,s*1.03,D+0.22,-h+0.15+i*(h*2-0.3)/3); } for(const y of [0.12,0.3]) w.box(1.95,0.12,0.04,pw(),0,D+y,-h+0.02);
  for(const z of [-1.05,1.05]){ w.add(new T3.CylinderGeometry(0.06,0.06,2.5,7).rotateZ(Math.PI/2),OAK,0,0.62,z); for(const s of [-1,1]){ const k=wheelKit(), o=w.P.length/3; w.join(k,0,0,0,s<0); for(let i=o;i<w.P.length/3;i++){ w.P[i*3]=w.P[i*3]*0.85+s*1.2; w.P[i*3+1]=w.P[i*3+1]*0.86+0.62; w.P[i*3+2]=w.P[i*3+2]*0.86+z; } } }
  w.rod(new V(0,D-0.15,h),new V(0,0.12,h+2.1),0.055,WOOD[1],7); w.box(1.5,0.09,0.11,WOOD[0],0,0.16,h+2.0);
  const sec=(t,k)=>{ const c=Math.cos(t), s=Math.sin(t); return [Math.sign(c)*Math.pow(Math.abs(c),0.75)*0.95*k,D+0.5+Math.pow(s,0.9)*0.98*k]; };
  f.skin((u,v)=>{ const p=sec(Math.PI*(1-u),1-0.05*Math.pow(Math.abs(Math.sin(v*3*Math.PI)),0.9)); return [-p[0],p[1],-(v*2-1)*(h-0.12)]; },16,12,2,2.4,'#ffffff',(u,v)=>(Math.min(u,1-u)<0.1?0.76:1)*(0.9+0.1*Math.pow(Math.cos(v*3*Math.PI),2)));
  f.skin((u,v)=>{ const p=sec(Math.PI*u,0.98); return [p[0]*v,D+0.5+(p[1]-D-0.5)*v,-h+0.14]; },12,1,1,1,'#d8ccb4'); f.skin((u,v)=>{ const p=sec(Math.PI*u,0.95); return [p[0]*v,D+0.5+(p[1]-D-0.5)*v,h-0.5]; },12,1,1,1,'#22160d');
  for(let i=0;i<4;i++){ const L=[]; for(let k=0;k<=8;k++){ const p=sec(clamp(Math.PI*k/8,0.001,Math.PI-0.001),1.01); L.push(new V(p[0],p[1],-h+0.12+i*(h*2-0.24)/3)); } w.tube(L,0.028,OAK,5); }
  for(const [x,z,c] of [[-0.45,h-0.32,'#b99a68'],[0.05,h-0.28,'#a5824c'],[0.5,h-0.34,'#c2a878']]) w.add(new T3.SphereGeometry(0.27,9,7),c,x,D+0.24,z,0,z,0,0.95,1.05,0.8);
  return _cart=[w.geo(),f.geo()]; }
function wagon(x,z,rot,cover){ const q=cartGeo(), g=kitGroup([[q[0],'wood'],[q[1],'felt',cover]]); g.position.set(x,groundH(x,z),z); g.rotation.y=rot; g.userData.landmark=true; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:1.9}); return g; }
/* an army tent: linen walls 1.9 m high, a sagging pyramid roof with a coloured, scalloped edge, ropes to pegs */
function tent(x,z,c1,c2){ if(!_tentG){ const w=new Kit(), f=new Kit(), b=new Kit(), R=2.1, H=1.95, sq=(u,k)=>{ const a=u*TAU, c=Math.cos(a), s=Math.sin(a), e=0.24; return [Math.sign(c)*Math.pow(Math.abs(c),e)*R*k,Math.sign(s)*Math.pow(Math.abs(s),e)*R*k]; };
    // the wall is open in the middle of the +z side, its two edges are tied back
    f.skin((u,v)=>{ const p=sq(0.25+0.055+(1-0.11)*(1-u),1.02-0.03*v+0.008*Math.sin(u*TAU*16)); return [p[0],v*H,p[1]]; },64,4,8,1.1,'#ffffff',(u,v)=>(v<0.15?0.75+v*1.6:1)*(0.94+0.06*Math.sin(u*TAU*16)));
    const roof=(u,v)=>{ const k=lerp(1.12,0.03,v), p=sq(u,k); return [p[0],H-0.06+1.75*Math.pow(v,1.28)+0.02*Math.sin(u*TAU*4)*(1-v),p[1]]; };
    f.skin((u,v)=>roof(1-u,v),48,10,7,2,'#ffffff',(u,v)=>0.92+0.08*Math.cos(u*TAU*4));
    b.skin((u,v)=>{ const p=sq(1-u,1.13+0.008*Math.sin(u*TAU*20)), d=v<0.5?0.2+0.09*Math.abs(Math.sin(u*TAU*14)):0; return [p[0],H-0.03-d,p[1]]; },112,1,9,1,'#ffffff');
    w.rod(new V(0,0,0),new V(0,H+2.1,0),0.05,OAK,7); w.add(new T3.SphereGeometry(0.09,8,6),'#d0a040',0,H+2.12,0);
    for(const [a,c] of [[1,1],[1,-1],[-1,1],[-1,-1]]){ w.rod(new V(a*R*0.96,0,c*R*0.96),new V(a*R*0.96,H,c*R*0.96),0.045,OAK,6); w.rod(new V(a*R*1.04,H-0.05,c*R*1.04),new V(a*R*1.62,0.05,c*R*1.62),0.014,ROPE,3); w.rod(new V(a*R*1.64,0.2,c*R*1.64),new V(a*R*1.6,-0.1,c*R*1.6),0.03,WOOD[0],5); }
    _tentG=[w.geo(),f.geo(),b.geo()]; }
  const g=kitGroup([[_tentG[0],'wood'],[_tentG[1],'felt',c1],[_tentG[2],'felt',c2]]); g.position.set(x,groundH(x,z),z); g.rotation.y=Math.atan2(PCAMP.x-x,PCAMP.z-z); g.userData.landmark=true; (STATIC_G||(STATIC_G=[])).push(g); scene.add(g); obstacles.push({x,z,r:2.6}); return g; }
