/* ================= Argis's new body: how he holds things ================= */
if(P.h.hero){
  P.spear.rotation.x=Math.PI/2; P.spear.position.y=0.1;   // the shaft lies in the fist like the sword does
  // the shield arm: the hand is brought in front of the chest and the elbow follows, instead of a stiff raised arm
  const AR={k:0,T:new V(),pole:new V(),q:[new T3.Quaternion(),new T3.Quaternion()]};
  FEAT.heroArms=function(h,dt){
    const on=PSHIELD.visible&&!P.mounted&&!P.dead&&!FIST.on, up=P.block||P.bashT>0, roll=h.clip&&h.clip.name==='Roll', want=on&&!roll&&(up||h.stance)?1:0;
    AR.k=lerp(AR.k,want,1-Math.exp(-(up?26:12)*dt)); if(AR.k<0.02) return;
    const B=h.ikB.L; AR.q[0].copy(B[0].quaternion); AR.q[1].copy(B[1].quaternion);
    const kick=P.shieldKick||0, bash=P.bashT>0?Math.sin(clamp(1-P.bashT/0.62,0,1)*Math.PI):0;
    if(up) AR.T.set(0.07,1.36,0.52-0.16*kick+0.28*bash); else AR.T.set(0.3,1.2,0.38);
    h.root.updateMatrixWorld(true); h.body.localToWorld(AR.T); AR.pole.set(0.7,-0.75,-0.1).transformDirection(h.root.matrixWorld);
    ik2(B[0],B[1],B[2],AR.T,AR.pole,1);
    for(let i=0;i<2;i++) B[i].quaternion.copy(AR.q[i].slerp(B[i].quaternion,AR.k)); };
  // the gorytos: a flat leather case for the bow and the arrows, hung low behind the left hip where the swinging hand never touches it
  { const g=P.gorytos; for(const o of g.children.slice()) g.remove(o); const lea=new T3.MeshStandardMaterial({color:'#6e2c1e',roughness:0.8}), dark=mat('#3a2216'), gold=new T3.MeshStandardMaterial({color:'#d9a441',metalness:0.6,roughness:0.35,emissive:new T3.Color('#2a1a00')});
    const S=new T3.Shape(); S.moveTo(-0.045,-0.36); S.quadraticCurveTo(0,-0.4,0.045,-0.36); S.lineTo(0.1,0.12); S.quadraticCurveTo(0.03,0.17,-0.1,0.13); S.closePath();
    const ex=(sh,d,b)=>new T3.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:1,curveSegments:6}).translate(0,0,-d/2), add=(geo,m,x,y,z)=>{ const o=new T3.Mesh(geo,m); o.position.set(x||0,y||0,z||0); o.castShadow=true; g.add(o); return o; };
    add(ex(S,0.03,0.012),lea); const pl=add(new T3.BoxGeometry(0.12,0.2,0.008),gold,0,-0.06,0.031); pl.rotation.z=0.02; for(let i=0;i<3;i++) add(new T3.TorusGeometry(0.02,0.005,4,10),dark,0,-0.12+i*0.06,0.036);
    add(new T3.BoxGeometry(0.2,0.022,0.06),gold,0,0.115,0);
    for(let i=0;i<5;i++){ const x=-0.075+i*0.018, a=add(new T3.CylinderGeometry(0.004,0.004,0.16,4),mat('#c9a878'),x,0.2,-0.008+0.008*(i%2)); a.rotation.z=(i-2)*-0.03; const f=add(new T3.BoxGeometry(0.004,0.07,0.022),mat(i%2?'#e8dcc0':'#8e2f22'),x+(i-2)*0.003,0.25,a.position.z); f.rotation.z=a.rotation.z; }
    // the upper limb of the bow: a double curve ending in a hook
    const C=new T3.CatmullRomCurve3([[0.05,0.08],[0.09,0.2],[0.075,0.31],[0.02,0.38],[0.0,0.45],[0.035,0.49]].map(q=>new V(q[0],q[1],0))); P.stowBow=add(new T3.TubeGeometry(C,14,0.011,5),mat('#8a5a2e'));
    g.position.set(0.17,-0.1,-0.2); g.rotation.set(0.22,2.35,0.3,'YXZ'); }
}
