# roll.py : the blow of the shell throws him off his feet and he goes over the shoulder. The skeleton of the game, posed bone by bone (game axes: y up, he looks along +z of his own rest pose)
import json,numpy as np
from scipy.interpolate import PchipInterpolator as PC
from scipy.spatial.transform import Rotation as Ro, Slerp
RD='/tmp/claude-0/s/902522923698/scratchpad/film/rd'; f4=np.float32
def nrm(v): v=np.asarray(v,float); return v/np.linalg.norm(v)
def aim(a,b):
    a,b=nrm(a),nrm(b); c=np.cross(a,b); s=np.linalg.norm(c); return Ro.identity() if s<1e-9 else Ro.from_rotvec(c/s*np.arctan2(s,a@b))
# q s, pitch, spine, neck, hipL,kneeL,footL,abL, hipR,kneeR,footR,abR,  arms: upper L, fore L, upper R, fore R (in the axes of the chest)
KEY=[
 (.00, 22,  8, -8,  -30,40,0,3,   10,50,10,3,   (.35,-.85,.35),(-.35,-.1,.9),  (-.35,-.85,.30),(.35,-.05,.9)),
 (.09, 16,-14,-26,    2,46,18,6,   24,40,24,5,   (.80,-.35,.42),(.55,.30,.75),   (-.75,-.55,.30),(-.25,-.10,.95)),
 (.24, 52, -4,-22,   18,40,30,9,    2,62,30,7,   (.42,.10,.90),(.12,.10,.98),    (-.55,-.35,.75),(-.05,.15,.98)),
 (.40, 96, 26, 22,   -8,48,32,9,  -34,70,30,7,   (.35,.55,.75),(-.35,.60,.72),   (-.45,-.10,.88),(.45,.35,.82)),
 (.54,146, 50, 46,  -52,70,26,10, -78,92,22,9,   (.45,.25,.85),(-.62,.20,.75),   (-.42,-.35,.84),(.70,.05,.70)),
 (.70,206, 56, 50,  -92,98,14,11,-104,112,12,9,  (.50,-.45,.74),(-.45,-.10,.88), (-.42,-.55,.72),(.72,.10,.68)),
 (.86,266, 48, 40, -104,118,4,12,-112,108,0,10,  (.62,-.55,.55),(.10,-.50,.86),  (-.40,-.62,.68),(.66,.10,.74)),
 (1.00,322,42, 24, -112,128,8,9, -116,118,-4,9,  (.66,-.62,.42),(.20,-.72,.66),  (-.42,-.70,.58),(.60,.05,.80)),
 (1.12,344,40,  8,  -66,142,42,8,-134,132,0,9,  (.56,-.74,.40),(.14,-.82,.54),  (-.42,-.73,.54),(.56,.05,.82)),
 (1.26,364,34, -8,  -24,120,42,7, -120,112,2,10,  (.44,-.82,.34),(.08,-.92,.38),  (-.42,-.76,.50),(.52,.05,.85)),
 (1.44,380,30,-26,  -16,106,42,7, -122,106,2,10,  (.34,-.88,.32),(.05,-.93,.36),  (-.42,-.78,.46),(.50,.02,.86)),
 (1.70,373,22,-24,  -10,100,42,7, -114,102,2,10,   (.30,-.62,.72),(-.55,.05,.83),  (-.45,-.80,.40),(.50,.10,.86)),
 (2.20,369,18,-14,   -7,98,42,7,  -110,102,2,10,   (.30,-.60,.74),(-.55,.10,.83),  (-.45,-.80,.40),(.50,.12,.86)),
]
VEL=[(0,3.5),(.10,4.3),(.40,4.1),(.62,3.6),(.86,2.7),(1.05,1.5),(1.22,.45),(1.36,.08),(1.5,0),(3,0)]
class Roll:
    N1=dict(Hips=0,Abdomen=1,Torso=2,Chest=3,Neck=4,Head=5,ShL=6,UL=7,LL=8,FL=9,ShR=10,UR=11,LR=12,FR=13,TL=14,CL=15,PL=16,TR=17,CR=18,PR=19)
    def __init__(s,ground,frames,i0,run,kids=(),D=RD+'/g1',who='m35',K=RD+'/k3',yaw=None,tilt=30,more=('m36',),lift=lambda i:0.):
        """ground(x,z)->y arrays; run: frame number (float) of the blow, kids: names of rigid things he carries"""
        j=json.load(open(f'{K}/{who}.sk.json')); s.bn=j['bn']; s.par=[[b[0] for b in s.bn].index(p) if p in [b[0] for b in s.bn] else -1 for _,p in s.bn]; s.rest=np.stack([np.linalg.inv(np.array(a).reshape(4,4).T)[:3,3] for a in j['inv']])
        def skin(k):
            W=np.fromfile(f'{K}/{k}.skw',f4).reshape(-1,8); R=np.fromfile(f'{K}/{k}.rest',f4).reshape(-1,3); A=np.zeros((len(R),20)); [np.add.at(A,(np.arange(len(R)),W[:,q].astype(int)),W[:,4+q]) for q in range(4)]; return R.astype(float),A/A.sum(1,keepdims=True)
        s.skin=skin; s.SK={who:skin(who)}; s.who=who; s.g=ground; s.D=D; s.F=frames; s.run=run; s.lift=lift
        s.B0=s.fit(run); s.B1=s.fit(run-1); s.loc0=s.tolocal(s.B0)
        s.tl=.44
        d=np.array([1,0,.16]); s.yaw=np.arctan2(d[0],d[2]) if yaw is None else yaw; s.dir=np.array([np.sin(s.yaw),0,np.cos(s.yaw)]); s.tilt=np.radians(tilt)
        q=np.array([k[0] for k in KEY]); s.num=PC(q,np.array([k[1:12] for k in KEY],float)); s.arm=[PC(q,np.array([nrm(k[12+a]) for k in KEY])) for a in range(4)]; s.vel=PC(*np.array(VEL,float).T)
        s.att={}
        for k in kids: # each thing rides on the bone against which it moves least
            Mx=[np.array(next(f for f in frames if f is F)['M'][k]).reshape(4,4).T for F in frames[int(run)-8:int(run)+1:4]]; Bs=[s.fit(i) for i in range(int(run)-8,int(run)+1,4)]; e=[np.std([np.linalg.inv(b[n])@m_ for b,m_ in zip(Bs,Mx)],axis=0)[:3].sum() for n in range(20)]; n=kids[k] if isinstance(kids,dict) and kids[k] is not None else int(np.argmin(e)); b=s.fit(int(run)); U=np.eye(4); U[1,3]=s.lift(int(run)); s.att[k]=(n,np.linalg.inv(b[n])@U@np.array(frames[int(run)]['M'][k]).reshape(4,4).T); print('carry',k,s.bn[n][0],round(min(e),4),flush=True)
        for q in more: s.SK[q]=skin(q)
        hard=[(n,A,np.fromfile(f'{D}/{k}.pos',f4).reshape(-1,3)[::29].astype(float)) for k,(n,A) in s.att.items() if n!=13]
        P=s.verts0(run); s.c0=P.mean(0); T=np.arange(0,2.4,1/96); s.T=T; v0=.75
        for it in range(4):
            vv=s.vel(s.wt(T)); x=np.concatenate([[0],np.cumsum((vv[1:]+vv[:-1])/2*np.diff(T))]); Y=[]
            for t,xx in zip(T,x):
                c=s.c0+s.dir*xx; B_=s.bones(t); P=s.lbs(who,B_); o_=c*[1,0,1]-P.mean(0); P=np.concatenate([P]+[s.lbs(q,B_) for q in more]+[X_@(B_[n]@A)[:3,:3].T+(B_[n]@A)[:3,3] for n,A,X_ in hard])+o_; need=float(np.sort(s.g(P[:,0],P[:,2])-P[:,1])[-12])-.02; Y.append(need)
            Y=np.array(Y); by=s.c0[1]+np.where(T<.05,0,(T-.05)*v0-4.9*(T-.05)**2); k=np.where((T>.3)&(by<Y))[0]; k=k[0] if len(k) else len(T)-1; new=float(np.clip(T[k],.34,.9)); done=abs(new-s.tl)<.02; s.tl=new if it<3 else s.tl; y=np.where(np.arange(len(T))<k,np.maximum(by,Y),Y)
            if done: break
        from scipy.ndimage import gaussian_filter1d as gf; y2=np.maximum(gf(y,2.5),Y-.015); s.Y=y2; s.x=x; s.land=T[min(k,len(T)-1)]; print('lands',round(float(s.land),2),'path',round(float(x[-1]),2),flush=True)
    def tolocal(s,B): return [Ro.from_matrix(B[n][:3,:3]) if s.par[n]<0 else Ro.from_matrix(B[s.par[n]][:3,:3]).inv()*Ro.from_matrix(B[n][:3,:3]) for n in range(20)]
    def verts0(s,i): a=int(i); b=min(a+1,len(s.F)-1); r=[np.fromfile(f"{s.D}/{s.who}.{s.F[q]['f']}.pos",f4).reshape(-1,3) for q in(a,b)]; P=(r[0]*(1-(i-a))+r[1]*(i-a)).astype(float); P[:,1]+=s.lift(i); return P
    def fit(s,i):
        """the bones of a frame of the game, found back from the skin"""
        R,A=s.SK[s.who]; P=s.verts0(i); X=np.concatenate([A[:,n:n+1]*np.c_[R,np.ones(len(R))] for n in range(20)],1); S,*_=np.linalg.lstsq(np.r_[X,1e-3*np.eye(80)],np.r_[P,1e-3*np.concatenate([np.r_[np.eye(3),np.zeros((1,3))]]*20)],rcond=None); B=np.tile(np.eye(4),(20,1,1))
        for n in range(20): L=S[n*4:n*4+3].T; u,_,v=np.linalg.svd(L); r=u@np.diag([1,1,np.sign(np.linalg.det(u@v))])@v; B[n,:3,:3]=r; B[n,:3,3]=S[n*4:n*4+3].T@s.rest[n]+S[n*4+3]-r@s.rest[n]
        return B
    def wt(s,t):
        """time of the keys: the flight lasts as long as the bank is high"""
        return np.where(np.asarray(t)<.12,t,np.where(np.asarray(t)<s.tl,.12+(np.asarray(t)-.12)*(.32/(s.tl-.12)),np.asarray(t)-s.tl+.44))
    def locals(s,q):
        q=float(s.wt(q)); p=s.num(q); N=s.N1; e=lambda x,y=0,z=0: Ro.from_euler('xyz',[x,y,z],degrees=True); L=[Ro.identity() for _ in range(20)]
        ax=np.array([np.cos(s.tilt),0,np.sin(s.tilt)]); u=np.radians(p[0]); w=np.clip((p[0]-60)/60,0,1); w*=np.clip((372-p[0])/70,0,1); a2=np.array([np.cos(s.tilt*w),0,np.sin(s.tilt*w)]); L[0]=Ro.from_euler('y',s.yaw)*Ro.from_rotvec(a2*u)
        for n,k in(('Abdomen',.36),('Torso',.36),('Chest',.28)): L[N[n]]=e(p[1]*k)
        L[N['Neck']]=e(p[2]*.45); L[N['Head']]=e(p[2]*.55)
        for sd,i,sg in(('L',3,1),('R',7,-1)): L[N['T'+sd]]=e(p[i],0,sg*p[i+3]); L[N['C'+sd]]=e(p[i+1]); L[N['P'+sd]]=e(p[i+2])
        for sd,i,sg in(('L',0,1),('R',2,-1)):
            r=np.array([sg,0,0.]); U=aim(r,s.arm[i](q)); L[N['Sh'+sd]]=e(0,-sg*14*max(0,s.arm[i](q)[2]),sg*10*max(0,s.arm[i](q)[1])); U=L[N['Sh'+sd]].inv()*U; L[N['U'+sd]]=U; G=L[N['Sh'+sd]]*U; f=G.inv().apply(nrm(s.arm[i+1](q))); L[N['L'+sd]]=aim(r,f); L[N['F'+sd]]=e(0,0,0)
        k=np.clip(q/.11,0,1); k=k*k*(3-2*k)
        if k<1: L=[Slerp([0,1],Ro.concatenate([a,b]))(k) for a,b in zip(s.loc0,L)]
        # the hand on the grip of the rifle keeps the turn it had
        L[N['FR']]=s.loc0[N['FR']]; L[N['FL']]=Slerp([0,1],Ro.concatenate([s.loc0[N['FL']],Ro.identity()]))(float(np.interp(q,[0,.1,1.4,1.6],[0,1,1,0]))); return L
    def bones(s,q,L=None):
        L=L or s.locals(q); B=np.tile(np.eye(4),(20,1,1)); G=[None]*20; J=np.zeros((20,3))
        for n in range(20):
            p=s.par[n]; G[n]=L[n] if p<0 else G[p]*L[n]; J[n]=s.rest[n] if p<0 else J[p]+G[p].apply(s.rest[n]-s.rest[p]); B[n,:3,:3]=G[n].as_matrix(); B[n,:3,3]=J[n]-B[n,:3,:3]@s.rest[n]
        return B
    def lbs(s,k,B): R,A=s.SK[k]; H=np.c_[R,np.ones(len(R))]; return np.einsum('vn,nij,vj->vi',A,B[:,:3],H)
    def raw(s,q): return s.lbs(s.who,s.bones(q))
    def world(s,q):
        B=s.bones(q); P=s.lbs(s.who,B); c=s.c0+s.dir*np.interp(q,s.T,s.x); c[1]=0; m=P.mean(0); d=c-[m[0],0,m[2]]; d[1]=np.interp(q,s.T,s.Y)-m[1]; B=B.copy(); B[:,:3,3]+=d; return B
    def verts(s,k,q):
        if k not in s.SK: s.SK[k]=s.skin(k)
        return s.lbs(k,s.world(q))
    def mat(s,k,q): n,A=s.att[k]; return s.world(q)[n]@A
if __name__=='__main__':
    import sys; from PIL import Image,ImageDraw
    F=json.load(open(RD+'/g1/scene.json'))['frames']; T=json.load(open(RD+'/g1/terrain.json')); H=np.array(T['H']).reshape(561,321); from scipy.ndimage import map_coordinates as mc; g=lambda x,z: mc(H,[(np.atleast_1d(z)+50)*4,(np.atleast_1d(x)+40)*4],order=1)
    a=Roll(g,F,0,float(sys.argv[2]) if len(sys.argv)>2 else 37,dict(m47=13,m31=None,m33=None,m34=None,m30=None),lift=lambda i:.10); 
    tri=np.fromfile(RD+'/g1/m35.idx','u4').reshape(-1,3); gun={k:(np.fromfile(f'{RD}/g1/{k}.pos',f4).reshape(-1,3),np.fromfile(f'{RD}/g1/{k}.idx','u4').reshape(-1,3)[::(9 if k in('m30','m34') else 1)]) for k in('m47','m31','m30','m33','m34')}
    Q=[0,.06,.12,.2,.28,.36,.44,.52,.6,.68,.76,.84,.92,1.0,1.08,1.16,1.24,1.34,1.5,1.8]; W,Hh=380,300; S_=150; sh=Image.new('RGB',(W*5,Hh*4),'white')
    for n,q in enumerate(Q):
        im=Image.new('RGB',(W,Hh),(225,230,235)); d=ImageDraw.Draw(im); P=a.verts('m35',q); parts=[(P,tri,(120,135,95))]; 
        for k,(V_,I) in gun.items(): M_=a.mat(k,q); parts.append((V_@M_[:3,:3].T+M_[:3,3],I,(40,40,45)))
        c=P.mean(0); cx=c[0]; gy=float(g(c[0],c[2])[0]); L=[]
        for V_,I,col in parts:
            t=V_[I]; nn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9; sd=np.clip(.45+.55*np.abs(nn@nrm([.3,.7,-.6])),0,1); L+= [(tt[:,2].mean(),tt,tuple(int(x*q_) for x in col)) for tt,q_ in zip(t,sd)]
        L.sort(key=lambda x:-x[0]); xs=np.linspace(cx-1.4,cx+1.4,20); d.line([(W/2+(x-cx)*S_,Hh-40-(float(g(x,c[2])[0])-gy)*S_) for x in xs],fill=(90,70,40),width=2)
        for _,t,col in L: d.polygon([(W/2+(x-cx)*S_,Hh-40-(y-gy)*S_) for x,y,_z in t],fill=col)
        d.text((6,4),f'{q:.2f}',fill=(0,0,0)); sh.paste(im,(n%5*W,n//5*Hh))
    sh.save(RD+'/t/roll.png')
