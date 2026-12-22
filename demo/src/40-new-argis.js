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
}
