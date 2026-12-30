# the man in the pose, drawn simply, with the new trousers
import sys; from slump import *; from trous import *; from PIL import Image,ImageDraw; from scipy.ndimage import map_coordinates as mc
Fr=json.load(open(RD+'/g6/scene.json'))['frames']; T=json.load(open(RD+'/g6/terrain.json')); H=np.array(T['H']).reshape(561,321); g=lambda x,z: mc(H,[(np.atleast_1d(z)+50)*4,(np.atleast_1d(x)+40)*4],order=1)
a=Slump(g,Fr,('m33','m34')); tr=Trousers([b[0] for b in a.bn],g); tri=np.fromfile(RD+'/g6/m35.idx','u4').reshape(-1,3); Rm=a.SK['m35'][0]
bad=((Rm[:,1]>.38)&(Rm[:,1]<.90)&(abs(Rm[:,0])<.25)); tri=tri[~bad[tri].any(1)]
Q=[0,.95,1.3,1.75,2.3,2.9,3.4,4.1,5.9]; W,Hh=420,420; Z=300; sh=Image.new('RGB',(W*5,Hh*4),'white')
for n,q in enumerate(Q):
    B=a.world(q); P,j,R=tr.pose(B); d=sdf(P,j,R); print(q,'edge max',round(np.linalg.norm(P[tr.F[:,0]]-P[tr.F[:,1]],axis=1).max(),3))
    for v,(ax,dp) in enumerate(((F_,S_),(nrm(S_*.9-F_*.4),nrm(F_*.9+S_*.4)))):
        im=Image.new('RGB',(W,Hh),(225,230,235)); dr=ImageDraw.Draw(im); c=(P[:].mean(0)); o=c; up=np.array([0,1.,0]); L=[]
        for V_,I,col in((a.verts('m35',q),tri,(150,120,100)),(P,tr.F,(110,135,90))):
            t=V_[I]; nn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9; s_=nn@nrm(dp*.7+np.array([0,.7,0])); sd=np.clip(.35+.65*s_,.12,1); x=W/2+((t-o)@ax)*Z; y=Hh/2-(t[...,1]-o[1])*Z; L+=[(z_,list(zip(X,Y)),tuple(int(k*u) for k in col)) for z_,X,Y,u in zip(((t-o)@dp).mean(1),x,y,sd)]
        L.sort(key=lambda x:x[0]); [dr.polygon(p_,fill=c_) for _,p_,c_ in L]; dr.text((6,4),f'{q:.2f}',fill=(0,0,0)); sh.paste(im,(n%5*W,(n//5*2+v)*Hh))
sh.save('tr.png')
