/* ======================================================================
   82. THE BLOW FROM THE SADDLE: the whole body goes into it. The arm rises over the shoulder, the rider turns and leans out to the side of the foe,
   the blade falls past the neck of the horse and is carried on by the gallop. A spear is thrust, not swung.
   ====================================================================== */
{ const SB={t:-1,s:-1,last:-1,q0:new T3.Quaternion(),q1:new T3.Quaternion(),own:false}, S=new V(), T=new V(), D=new V(), A=new V(), Q=new T3.Quaternion(), QP=new T3.Quaternion(), UP=new V(0,1,0);
  /* right, forward, up from the shoulder; the same for the way the blade looks */
  const CUT={r:[[0.12,-0.14,0.40,0.25,-0.55,0.8],[0.30,0.10,0.30,0.55,0.10,0.75],[0.46,0.30,-0.06,0.72,0.55,-0.25],[0.38,-0.02,-0.38,0.45,-0.35,-0.8],[0.30,-0.16,-0.38,0.30,-0.5,-0.75]],
    l:[[0.02,0.02,0.42,0.55,-0.25,0.8],[-0.14,0.26,0.32,0.1,0.35,0.85],[-0.34,0.44,-0.04,-0.72,0.55,-0.25],[-0.42,0.26,-0.34,-0.70,0.10,-0.65],[-0.36,0.20,-0.32,-0.62,0.05,-0.60]],
    t:[[0.10,-0.30,0.02,0.05,1,-0.05],[0.12,-0.26,0.02,0.05,1,-0.10],[0.14,0.48,-0.04,0.05,1,-0.22],[0.14,0.40,-0.06,0.05,1,-0.22],[0.14,0.10,-0.10,0.05,1,-0.15]]}, AT=[0,0.10,0.19,0.32,0.62], LEN=0.62;
  const at=(K,t,i)=>{ let j=0; while(j<3&&t>AT[j+1]) j++; const u=clamp((t-AT[j])/(AT[j+1]-AT[j]),0,1), e=j===0?u*(2-u):j===3?smooth(0,1,u):u, a=K[Math.max(0,j-1)][i], b=K[j][i], c=K[j+1][i], d=K[Math.min(4,j+2)][i], h=AT[j+1]-AT[j], m0=j===0?0:(c-a)/(AT[j+1]-AT[j-1])*h, m1=j===3?0:(d-b)/(AT[j+2]-AT[j])*h, e2=e*e, e3=e2*e; return (2*e3-3*e2+1)*b+(e3-2*e2+e)*m0+(-2*e3+3*e2)*c+(e3-e2)*m1; };
  const _p=FEAT.post; FEAT.post=function(real){ _p(real); const h=P.h;
    if(P.mounted&&P.strikeT>=0&&(SB.last<0||P.strikeT<SB.last)){ SB.t=0; SB.s=P.strikeSide||-1; } SB.last=P.strikeT; if(SB.t<0) return; SB.t+=real*(G.hitstop>0?0.15:1);
    const B=h.ikB&&h.ikB.R, tb=SB.b||(SB.b=findBone(h.root,'Torso')); if(SB.t>=LEN||!P.mounted||P.dead||!B||P.drawing){ SB.t=-1; if(SB.own&&tb&&tb.quaternion.equals(SB.q1)) tb.quaternion.copy(SB.q0); SB.own=false; return; }
    const t=SB.t, w=smooth(0,0.07,t)*(1-smooth(LEN-0.22,LEN,t)), key=curWeapKey(), K=key==='spear'?CUT.t:SB.s>0?CUT.l:CUT.r, f=P.heading, sx=Math.sin(f), cz=Math.cos(f), k=h.root.scale.x||1, side=K===CUT.l?-1:1;
    if(tb){ if(SB.own&&tb.quaternion.equals(SB.q1)) tb.quaternion.copy(SB.q0); SB.q0.copy(tb.quaternion); SB.own=true; const hit=smooth(0.08,0.22,t), tw=K===CUT.t?lerp(-0.35,0.40,hit):side>0?lerp(-0.40,0.10,hit):lerp(-0.45,0.45,hit), ln=(K===CUT.t?0.10:0.26)*hit;
      /* turn about the upright, then lean out over the knee and a little forward */
      h.root.updateMatrixWorld(true); tb.parent.getWorldQuaternion(QP); A.set(sx,0,cz); Q.setFromAxisAngle(A,side*ln*w); const y=new T3.Quaternion().setFromAxisAngle(UP,tw*w), p=new T3.Quaternion().setFromAxisAngle(D.set(cz,0,-sx),0.16*hit*w); Q.multiply(p).multiply(y); const inv=QP.clone().invert(); tb.quaternion.premultiply(inv.multiply(Q).multiply(QP)); SB.q1.copy(tb.quaternion); tb.updateMatrixWorld(true); }
    B[0].getWorldPosition(S); const r=at(K,t,0)*k, g=at(K,t,1)*k, u=at(K,t,2)*k; T.set(S.x-cz*r+sx*g,S.y+u,S.z+sx*r+cz*g); const dr=at(K,t,3), dg=at(K,t,4), du=at(K,t,5); D.set(-cz*dr+sx*dg,du,sx*dr+cz*dg).normalize();
    const pole=new V(-cz*0.8-sx*0.45,-0.5,sx*0.8-cz*0.45); if(key==='spear'){ osHand(h,'R',T,{w,pole}); const q=h.handR.getWorldQuaternion(new T3.Quaternion()), q0=B[2].quaternion.clone(); ikRot(B[2],new V(0,0,1).applyQuaternion(q),D); B[2].quaternion.copy(q0.slerp(B[2].quaternion,w)); B[2].updateMatrixWorld(true); } else osHand(h,'R',T,{w,pole,dir:D}); }; }
