# slump.py : hit in the back he steps back, meets the trunk, slides down along it and the head falls. The same skeleton as in roll.py; the legs are found from where the feet stand, the back from the trunk
from roll import *
TR=np.array([18.02,26.55]); TRAD=.165   # the trunk: x,z and radius at the height of the back
F_=nrm([.60,0,.80]); S_=np.array([F_[2],0,-F_[0]])   # where he looks (to the lens), his left side
# s: pitch, roll, spine, neck, turn of the head, tilt of the head | height of the hips | arms: upper L, fore L, upper R, fore R in the axes of the chest
KS=[
 (0.00,  3, 0,  8, 20,  6, 0, .925, (.30,-.80,.52),(-.25,.20,.95), (-.26,-.95,.14),(.02,-.90,.42)),
 (0.55,  2, 1,  8, 20,  6, 1, .920, (.30,-.80,.52),(-.25,.24,.94), (-.26,-.95,.14),(.02,-.90,.42)),
 (0.95,  6,-2, 12, 12,  2, 3, .900, (.36,-.84,.40),(-.30,-.10,.94),(-.30,-.92,.22),(.30,-.62,.72)),
 (1.30, -3,-3, 10,  2, -4, 4, .880, (.46,-.84,.26),(-.20,-.42,.88),(-.34,-.88,.30),(.62,-.30,.72)),
 (1.62, -7, 0,  2, -6, -4, 2, .865, (.52,-.80,.10),(.05,-.60,.80), (-.36,-.88,.28),(.72,-.16,.66)),
 (1.80, -8, 1,  0,-20, -3, 0, .845, (.48,-.86,.06),(.00,-.70,.70), (-.36,-.88,.28),(.74,-.14,.64)),
 (2.30, -7, 1,  2,-18, -2, 0, .815, (.42,-.90,.04),(-.05,-.78,.62),(-.34,-.90,.26),(.74,-.14,.64)),
 (2.90, -8, 2,  6,-13,  0,-2, .640, (.40,-.90,.10),(-.05,-.80,.60),(-.34,-.90,.28),(.74,-.14,.64)),
 (3.20, -8, 2,  8,-10,  1,-3, .570, (.40,-.90,.12),(.00,-.78,.62), (-.34,-.90,.28),(.73,-.16,.64)),
 (3.85, -9, 3,  8, -4,  3,-5, .262, (.46,-.86,.14),(.10,-.72,.68), (-.35,-.89,.28),(.62,-.27,.72)),
 (4.10,-10, 3,  8,  2,  4,-5, .186, (.50,-.84,.16),(.20,-.66,.72), (-.36,-.90,.24),(.54,-.32,.77)),
 (4.60,-10, 4,  9,  8, 12, -9, .180, (.50,-.86,.10),(.28,-.80,.52), (-.38,-.90,.20),(.46,-.37,.80)),
 (5.30,-10, 5, 10, 21, 24,-19, .178, (.44,-.90,.02),(.24,-.92,.30), (-.40,-.90,.16),(.40,-.34,.85)),
 (5.90,-10, 6, 11, 26, 27,-23, .177, (.42,-.91,.00),(.22,-.94,.25), (-.41,-.90,.14),(.38,-.35,.86)),
 (7.50,-10, 6, 11, 27, 27,-23, .176, (.42,-.91,.00),(.22,-.94,.24), (-.41,-.90,.14),(.38,-.35,.86)),
]
# the hips from the trunk before he touches it; the feet: forward from the trunk, to the side, lift, how far the knee opens, toe up
HF=[(0,1.06),(.75,1.05),(1.05,.98),(1.45,.66),(1.78,.40),(2.2,.36),(9,.36)]
FL=[(0,1.08,.12,0,.25,0),(1.36,1.08,.12,0,.25,0),(1.54,.98,.14,.07,.25,-8),(1.72,.84,.15,0,.25,0),(2.7,.86,.15,0,.30,0),(3.3,.99,.17,0,.35,6),(3.85,1.16,.20,0,.45,18),(4.5,1.25,.22,-.005,.60,28),(5.4,1.265,.23,-.01,.75,32),(9,1.27,.23,-.01,.8,33)]
FR=[(0,1.03,-.12,0,-.25,0),(.92,1.03,-.12,0,-.25,0),(1.10,.88,-.13,.09,-.25,-8),(1.30,.68,-.14,0,-.25,0),(2.7,.70,-.15,0,-.32,0),(3.3,.84,-.18,0,-.40,0),(3.85,1.00,-.22,0,-.50,2),(4.5,1.08,-.25,0,-.60,6),(5.4,1.10,-.27,0,-.72,8),(9,1.10,-.27,0,-.75,8)]
class Slump(Roll):
    def __init__(s,ground,frames,kids=(),D=RD+'/g6',who='m35',K=RD+'/k3',more=('m36',)):
        j=json.load(open(f'{K}/{who}.sk.json')); nb=[b[0] for b in j['bn']]; s.bn=j['bn']; s.par=[nb.index(p) if p in nb else -1 for _,p in s.bn]; s.rest=np.stack([np.linalg.inv(np.array(a).reshape(4,4).T)[:3,3] for a in j['inv']])
        def skin(k):
            W=np.fromfile(f'{K}/{k}.skw',f4).reshape(-1,8); R=np.fromfile(f'{K}/{k}.rest',f4).reshape(-1,3); A=np.zeros((len(R),20)); [np.add.at(A,(np.arange(len(R)),W[:,q].astype(int)),W[:,4+q]) for q in range(4)]; return R.astype(float),A/A.sum(1,keepdims=True)
        s.skin=skin; s.SK={who:skin(who)}; s.who=who; s.g=ground; s.D=D; s.F=frames; s.run=0; s.lift=lambda i:0.
        q=np.array([k[0] for k in KS]); s.num=PC(q,np.array([k[1:8] for k in KS],float)); s.arm=[PC(q,np.array([nrm(k[8+a]) for k in KS])) for a in range(4)]; s.hf=PC(*np.array(HF,float).T); s.fl=PC(np.array(FL)[:,0],np.array(FL)[:,1:]); s.fr=PC(np.array(FR)[:,0],np.array(FR)[:,1:]); s.yaw=np.arctan2(F_[0],F_[2])
        s.att={}; I=list(range(0,min(90,len(frames)),10)); Bs=[s.fit(i) for i in I]
        for k in kids:
            if any(k not in frames[i].get('M',{}) for i in I): continue
            Mx=[np.array(frames[i]['M'][k]).reshape(4,4).T for i in I]; e=[np.std([np.linalg.inv(b[n])@m_ for b,m_ in zip(Bs,Mx)],axis=0)[:3].sum() for n in range(20)]; n=int(np.argmin(e)); s.att[k]=(n,np.linalg.inv(Bs[0][n])@Mx[0])
        for q in more: s.SK[q]=skin(q)
        s.hard=[(n,A,np.fromfile(f'{D}/{k}.pos',f4).reshape(-1,3)[::13].astype(float)) for k,(n,A) in s.att.items() if n in(0,1,2,3)]; print('rides on',{k:s.bn[v[0]][0] for k,v in s.att.items()},flush=True)
        # the back and what is on it meet the trunk: how far the hips must stand from it
        T=np.arange(0,7.0,1/24); C=[]; s.push=lambda t:0.
        for t in T:
            B=s.world(t); P=s.lbs(who,B); R,A=s.SK[who]; P=[P[(A[:,[0,1,2,3]].sum(1)>.7)]]+[X@(B[n]@M_)[:3,:3].T+(B[n]@M_)[:3,3] for n,M_,X in s.hard]; P=np.concatenate(P); d=P[:,[0,2]]-TR; f=d@F_[[0,2]]; l=np.abs(d@S_[[0,2]]); m=l<TRAD*.9; C.append(np.sort((np.sqrt(TRAD**2-l[m]**2)-f[m]))[-4]-.012)
        from scipy.ndimage import gaussian_filter1d as gf; C=np.array(C); on=T>1.80; k=np.where(on,C,np.maximum(C,0)*(T>1.2)); k=gf(k,1.6); s.push=lambda t:float(np.interp(t,T,k)); print('push',k[::12].round(3),flush=True)
        s.back=None
    def leg(s,B,G,J,sd,sg,t):
        N=s.N1; f,sx,up,kn,toe=(s.fl if sd=='L' else s.fr)(t); hip=J[N['T'+sd]]; a=np.array([TR[0],0,TR[1]])+F_*f+S_*sx; a[1]=float(np.ravel(s.g(np.array([a[0]]),np.array([a[2]])))[0])+s.rest[N['F'+'x']][1]+up if False else float(np.ravel(s.g(np.array([a[0]]),np.array([a[2]])))[0])+.086+up+.0006*max(0,toe)
        r=s.rest; L1=np.linalg.norm(r[N['C'+sd]]-r[N['T'+sd]]); L2=np.linalg.norm(r[N['P'+sd]]-r[N['C'+sd]]); v=a-hip; d=np.linalg.norm(v); d2=min(d,(L1+L2)*.9985); u=v/d; pole=F_*.55+np.array([0,1.,0])*.75+S_*kn; 
        if hip[1]-a[1]>.6: w=min(1,(hip[1]-a[1]-.6)/.25); pole=pole*(1-w)+(F_+S_*kn*.45)*w
        p=pole-u*(pole@u); p=nrm(p); c=(L1**2+d2**2-L2**2)/(2*L1*d2); k=hip+u*L1*c+p*L1*np.sqrt(max(0,1-c*c)); an=hip+u*d2
        fr=lambda y,z: (lambda y_,x_: np.stack([x_,y_,np.cross(x_,y_)],1))(nrm(y),nrm(np.cross(y,z)))   # columns: side, along, front
        r1=r[N['C'+sd]]-r[N['T'+sd]]; r2=r[N['P'+sd]]-r[N['C'+sd]]; fz=np.array([0,0,1.])
        G[N['T'+sd]]=Ro.from_matrix(fr(k-hip,p)@fr(r1,fz).T); G[N['C'+sd]]=Ro.from_matrix(fr(an-k,p)@fr(r2,fz).T); out=np.radians(9*sg+18*kn*(toe/30 if toe>0 else 0)); G[N['P'+sd]]=Ro.from_euler('y',s.yaw+out)*Ro.from_euler('x',-np.radians(toe))
        J[N['C'+sd]]=k; J[N['P'+sd]]=an
    def world(s,t):
        t=float(np.clip(t,0,7.4)); p=s.num(t); N=s.N1; e=lambda x,y=0,z=0: Ro.from_euler('xyz',[x,y,z],degrees=True); L=[Ro.identity() for _ in range(20)]; br=np.sin(t*2*np.pi/1.55)*(1-.55*min(1,max(0,(t-4.2)/1.4)))   # he breathes hard
        L[0]=Ro.from_euler('y',s.yaw)*e(p[0],0,p[1]); 
        for n,k in(('Abdomen',.40),('Torso',.34),('Chest',.26)): L[N[n]]=e(p[2]*k-(1.1*br if n!='Abdomen' else 0))
        L[N['Neck']]=e(p[3]*.45+.6*br,p[4]*.4,p[5]*.4); L[N['Head']]=e(p[3]*.55,p[4]*.6,p[5]*.6)
        for sd,i,sg in(('L',0,1),('R',2,-1)):
            r=np.array([sg,0,0.]); a_=s.arm[i](t); U=aim(r,a_); L[N['Sh'+sd]]=e(0,-sg*14*max(0,a_[2]),sg*(10*max(0,a_[1])+1.2*br)); U=L[N['Sh'+sd]].inv()*U; L[N['U'+sd]]=U; G=L[N['Sh'+sd]]*U; L[N['L'+sd]]=aim(r,G.inv().apply(nrm(s.arm[i+1](t))))
        G=[None]*20; J=np.zeros((20,3)); o=np.array([TR[0],0,TR[1]])+F_*(float(s.hf(t))+s.push(t)); o[1]=float(np.ravel(s.g(np.array([o[0]]),np.array([o[2]])))[0])+p[6]; J[0]=o
        for n in range(20):
            q=s.par[n]
            if q>=0 and n<14: G[n]=G[q]*L[n]; J[n]=J[q]+G[q].apply(s.rest[n]-s.rest[q])
            elif q<0: G[n]=L[n]
        for sd,sg in(('L',1),('R',-1)): J[N['T'+sd]]=J[0]+G[0].apply(s.rest[N['T'+sd]]-s.rest[0]); s.leg(None,G,J,sd,sg,t)
        B=np.tile(np.eye(4),(20,1,1))
        for n in range(20): B[n,:3,:3]=G[n].as_matrix(); B[n,:3,3]=J[n]-B[n,:3,:3]@s.rest[n]
        return B
if __name__=='__main__':
    import sys; from PIL import Image,ImageDraw; from scipy.ndimage import map_coordinates as mc
    Fr=json.load(open(RD+'/g6/scene.json'))['frames']; T=json.load(open(RD+'/g6/terrain.json')); H=np.array(T['H']).reshape(561,321); g=lambda x,z: mc(H,[(np.atleast_1d(z)+50)*4,(np.atleast_1d(x)+40)*4],order=1)
    a=Slump(g,Fr,('m33','m34')); tri=np.fromfile(RD+'/g6/m35.idx','u4').reshape(-1,3); gear={k:(np.fromfile(f'{RD}/g6/{k}.pos',f4).reshape(-1,3),np.fromfile(f'{RD}/g6/{k}.idx','u4').reshape(-1,3)[::5]) for k in a.att}
    Q=[float(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else [0,.95,1.1,1.3,1.55,1.75,2.3,2.9,3.4,3.85,4.1,4.6,5.3,5.9]; W,Hh=300,330; Z=150; sh=Image.new('RGB',(W*7,Hh*2*(-(-len(Q)//7))),'white'); gy=float(g(TR[0],TR[1])[0]); print('ground slope',[round(float(g(*(TR+F_[[0,2]]*q))[0])-gy,3) for q in(0,.4,.8,1.2)])
    for n,q in enumerate(Q):
        for v,(ax,dp) in enumerate(((F_,S_),(nrm(S_*.8-F_*.6),nrm(F_*.8+S_*.6)))):
            im=Image.new('RGB',(W,Hh),(225,230,235)); d=ImageDraw.Draw(im); P=a.verts('m35',q); parts=[(P,tri,(120,135,95))]
            for k,(V_,I) in gear.items(): M_=a.mat(k,q); parts.append((V_@M_[:3,:3].T+M_[:3,3],I,(60,60,70)))
            o=np.array([TR[0],gy,TR[1]])+F_*.62; pr=lambda P: (W/2+((P-o)@ax)*Z,Hh-30-(P[...,1]-gy)*Z); L=[]
            for V_,I,col in parts:
                t=V_[I]; nn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9; sd=np.clip(.45+.55*np.abs(nn@nrm(dp*.6+np.array([0,.8,0]))),0,1); x,y=pr(t); L+=[(z,list(zip(X,Y)),tuple(int(c*u) for c in col)) for z,X,Y,u in zip(((t-o)@dp).mean(1),x,y,sd)]
            c=np.array([TR[0],gy,TR[1]]); th=np.linspace(0,2*np.pi,40); x=[(W/2+((c+F_*np.cos(u)*TRAD+S_*np.sin(u)*TRAD-o)@ax)*Z) for u in th]; L.append((float((c-o)@dp),[(min(x),0),(max(x),0),(max(x),Hh-30),(min(x),Hh-30)],(150,120,90))); L.sort(key=lambda x:x[0]); d.line([(0,Hh-30),(W,Hh-30)],fill=(90,70,40),width=2); [d.polygon(p_,fill=c_) for _,p_,c_ in L]; d.text((6,4),f'{q:.2f}',fill=(0,0,0)); sh.paste(im,(n%7*W,(n//7*2+v)*Hh))
    sh.save(sys.argv[1])
