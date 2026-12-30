import sys
f=sys.argv[1]; s=open(f).read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:70]; s=s.replace(a,b,n)
r("const olGun=e=>","""/* under fire a man runs bent: the back goes down from the hips, the head stays up */
const olSQ=new T3.Quaternion(), olSP=new T3.Quaternion(), olSX=new V();
function olStoop(e){ const a=e.stoop||0; if(a<0.01||e.h.clip) return; const S=e.h.mesh.skeleton, B=e.stB||(e.stB=['Abdomen','Torso','Chest','Neck','Head'].map(n=>S.bones.find(b=>b.name===n))); olSX.set(Math.cos(e.root.rotation.y),0,-Math.sin(e.root.rotation.y)); B.forEach((b,i)=>{ if(!b) return; const K=b.stoopQ||(b.stoopQ=[new T3.Quaternion(),new T3.Quaternion(9,0,0,0)]); if(K[1].equals(b.quaternion)) b.quaternion.copy(K[0]); else K[0].copy(b.quaternion); b.parent.updateWorldMatrix(true,false); b.parent.getWorldQuaternion(olSP); olSQ.setFromAxisAngle(olSX,a*[0.45,0.35,0.2,-0.25,-0.35][i]); b.quaternion.premultiply(olSP.clone().invert().multiply(olSQ).multiply(olSP)); K[1].copy(b.quaternion); }); }
const olGun=e=>""")
r("e.gun.position.set(-0.12,st?0.36:1.13,st?0.3:0.27);","{ const a=st?0:(e.stoop||0)*0.9, c=Math.cos(a), q=Math.sin(a); e.gun.position.set(-0.12,st?0.36:0.95+0.18*c-0.27*q,st?0.3:0.27*c+0.18*q); }")
r("if(e.root.visible) olGun(e);","if(e.root.visible){ olStoop(e); olGun(e); }")
r("olPut(C,O.x+7.4,O.z+16,1.2,'hmove');","olPut(C,O.x+7.4,O.z+16,1.2,'hmove'); A.qt=0; A.stoop=0.62; B.stoop=0.5; C.stoop=0.42;")
r("A.pos.x=O.x+lerp(2.9,8.7,smooth(0,0.75,k));","A.qt+=dt; if(A.qt<0.98) A.pos.x=O.x+lerp(2.9,5.3,A.qt/0.98); else { A.h.clip=null; A.gun.visible=true; olMove(A,O.x+16,O.z+13.2,3.4,dt); }")
r("olPut(A,O.x+9.4,O.z+8,0,'hmove');","A.stoop=0.5; B.stoop=0.42; C.stoop=0.38; olPut(A,O.x+9.4,O.z+8,0,'hmove');")
r("olPut(B,O.x+19,O.z+30,Math.PI+0.1);","A.stoop=B.stoop=C.stoop=0; olPut(B,O.x+19,O.z+30,Math.PI+0.1);")
open(f,'w').write(s)
