/* ================= Argis's new body: how he holds things ================= */
if(P.h.hero){
  P.spear.rotation.x=Math.PI/2; P.spear.position.y=0.1;   // the shaft lies in the fist like the sword does
  // the shield arm: the hand is brought in front of the chest and the elbow follows, instead of a stiff raised arm
  const AR={k:0,T:new V(),pole:new V(),q:[new T3.Quaternion(),new T3.Quaternion()]};
  FEAT.heroArms=function(h,dt){
    const on=PSHIELD.visible&&!P.mounted&&!P.dead&&!FIST.on, up=P.block||P.bashT>0, roll=h.clip&&h.clip.name==='Roll', want=on&&!roll&&(up||h.stance&&!(MODELS.fight&&h.anim!=='Walk'&&h.anim!=='Run'))?1:0;
    AR.k=lerp(AR.k,want,1-Math.exp(-(up?26:12)*dt)); if(AR.k<0.02) return;
    const B=h.ikB.L; AR.q[0].copy(B[0].quaternion); AR.q[1].copy(B[1].quaternion);
    const kick=P.shieldKick||0, bash=P.bashT>0?Math.sin(clamp(1-P.bashT/0.62,0,1)*Math.PI):0;
    if(up) AR.T.set(0.07,1.36,0.52-0.16*kick+0.28*bash); else AR.T.set(0.3,1.2,0.38);
    h.root.updateMatrixWorld(true); h.body.localToWorld(AR.T); AR.pole.set(0.7,-0.75,-0.1).transformDirection(h.root.matrixWorld);
    ik2(B[0],B[1],B[2],AR.T,AR.pole,1);
    for(let i=0;i<2;i++) B[i].quaternion.copy(AR.q[i].slerp(B[i].quaternion,AR.k)); };
  // the gorytos: a flat leather case for the bow and the arrows, hung low behind the left hip where the swinging hand never touches it
  { const g=P.gorytos; for(const o of g.children.slice()) g.remove(o); const lea=new T3.MeshStandardMaterial({color:'#5a2318',roughness:0.7}), strap=mat('#3a2216'), gold=new T3.MeshStandardMaterial({color:'#e0a844',metalness:1,roughness:0.34}); lea.userData.grain=2;
    const S=new T3.Shape(); S.moveTo(-0.045,-0.36); S.quadraticCurveTo(0,-0.4,0.045,-0.36); S.lineTo(0.1,0.12); S.quadraticCurveTo(0.03,0.17,-0.1,0.13); S.closePath();
    const ex=(sh,d,b)=>new T3.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:8}).translate(0,0,-d/2), add=(geo,m,x,y,z)=>{ const o=new T3.Mesh(geo,m); o.position.set(x||0,y||0,z||0); o.castShadow=true; g.add(o); return o; };
    add(ex(S,0.026,0.014),lea);
    // a sheet of gold over the front, beaten from behind: a border of beads, two rows of running deer and a griffin's wing of spirals
    const T=new T3.Shape(); T.moveTo(-0.034,-0.27); T.lineTo(0.034,-0.27); T.lineTo(0.074,0.08); T.quadraticCurveTo(0,0.1,-0.074,0.085); T.closePath(); const pg=new T3.ShapeGeometry(T,6), uv=pg.attributes.uv, pp=pg.attributes.position; for(let i=0;i<uv.count;i++) uv.setXY(i,(pp.getX(i)+0.08)/0.16,(pp.getY(i)+0.28)/0.38);
    add(pg,beatenGold(),0,0,0.0275).castShadow=false;
    // the seam: waxed thread round the edge
    { const pts=S.getSpacedPoints(46), M=new T3.Matrix4(), st=new T3.InstancedMesh(new T3.BoxGeometry(0.009,0.0022,0.0022),mat('#c9ab78'),pts.length); let n=0; for(let i=0;i<pts.length-1;i++){ const a=pts[i], b=pts[i+1]; M.makeRotationZ(Math.atan2(b.y-a.y,b.x-a.x)); M.setPosition((a.x+b.x)*0.475,(a.y+b.y)*0.485,0.0272); st.setMatrixAt(n++,M); } st.count=n; g.add(st); }
    add(new T3.BoxGeometry(0.205,0.018,0.06),gold,0,0.115,0); add(new T3.TorusGeometry(0.052,0.007,5,14).scale(1,0.62,1).rotateX(Math.PI/2),strap,0,-0.3,0);
    for(let i=0;i<5;i++){ const x=-0.075+i*0.018, a=add(new T3.CylinderGeometry(0.004,0.004,0.16,4),mat('#c9a878'),x,0.2,-0.008+0.008*(i%2)); a.rotation.z=(i-2)*-0.03; const f=add(new T3.BoxGeometry(0.004,0.07,0.022),mat(i%2?'#e8dcc0':'#8e2f22'),x+(i-2)*0.003,0.25,a.position.z); f.rotation.z=a.rotation.z; }
    // the upper limb of the bow: a double curve ending in a hook
    const C=new T3.CatmullRomCurve3([[0.05,0.08],[0.09,0.2],[0.075,0.31],[0.02,0.38],[0.0,0.45],[0.035,0.49]].map(q=>new V(q[0],q[1],0))); P.stowBow=add(new T3.TubeGeometry(C,14,0.011,5),mat('#8a5a2e'));
    g.position.set(0.155,-0.1,-0.172); g.rotation.set(0.22,2.35,0.3,'YXZ');
    // two straps carry it from the belt, so in a crouch and at a run one sees what it hangs on
    g.updateMatrix(); const inv=g.matrix.clone().invert(); for(const [bx,by,bz,cx] of [[0.075,0.035,-0.125,-0.085],[0.185,0.035,-0.045,0.085]]){ const b=new V(bx,by,bz).applyMatrix4(inv), c=new V(cx,0.1,0.005), m=b.clone().lerp(c,0.5); m.y-=0.012; add(new T3.TubeGeometry(new T3.CatmullRomCurve3([b,m,c]),8,0.0075,5),strap); } }
}
