# five.py : five men instead of three. Bakes new exports from the old ones: gA the ride (two more sit in the cab), gS all five leave the rolling car, every one his own way, gR the run
# The skeleton of the game is found back from the skin (as in roll.py) and posed anew; feet stand on the ground of the scene
import json,numpy as np,os,sys,shutil
from scipy.interpolate import PchipInterpolator as PC
from scipy.ndimage import map_coordinates as mc, gaussian_filter1d as gf
from scipy.spatial.transform import Rotation as Ro, Slerp
RD='/tmp/claude-0/s/902522923698/scratchpad/film/rd/'; K3=RD+'k3/'; f4=np.float32
N1=dict(Hips=0,Abdomen=1,Torso=2,Chest=3,Neck=4,Head=5,ShL=6,UL=7,LL=8,FL=9,ShR=10,UR=11,LR=12,FR=13,TL=14,CL=15,PL=16,TR=17,CR=18,PR=19)
nrm=lambda v:np.asarray(v,float)/np.linalg.norm(v); E=lambda x,y=0,z=0: Ro.from_euler('xyz',[x,y,z],degrees=True)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def aim(a,b):
    a,b=nrm(a),nrm(b); c=np.cross(a,b); s=np.linalg.norm(c); return Ro.identity() if s<1e-9 else Ro.from_rotvec(c/s*np.arctan2(s,a@b))
MEN={'Олесь#0':('m35','m36','m33','m34','m37'),'Старший#1':('m40','m41','m38','m39','m42'),'Боєць#2':('m45','m46','m43','m44','m47')}   # body, collar, helmet, vest, rifle
NEW={'Водій#3':('Боєць#2',60),'Стрілець#4':('Старший#1',70)}
class Rig:
    def __init__(s,who):
        s.ks=MEN[who]; b=s.ks[0]; j=json.load(open(f'{K3}{b}.sk.json')); s.bn=j['bn']; nm=[q[0] for q in s.bn]; s.par=[nm.index(p) if p in nm else -1 for _,p in s.bn]; s.rest=np.stack([np.linalg.inv(np.array(a).reshape(4,4).T)[:3,3] for a in j['inv']]); s.SK={k:s.skin(k) for k in s.ks[:2]}; s.att=None
        J=G['g2']; f=J['frames'][30]; B=s.fit('g2',30); s.att={k:(n,np.linalg.inv(B[n])@np.array(f['M'][k]).reshape(4,4).T) for k,n in zip(s.ks[2:],(5,3,13))}
        # the cycle of the run
        L=[s.loc(s.fit('g2',i)) for i in range(10,70)]; d=[np.mean([(L[0][n].inv()*L[q][n]).magnitude() for n in(14,15,17,18)]) for q in range(12,40)]; s.cyc=12+int(np.argmin(d)); s.run=L[:s.cyc]; P=[s.fit('g2',i)[0] for i in(10,58)]; s.v=np.hypot(*(s.hip(P[1])-s.hip(P[0]))[[0,2]])/48*24; print(who,'cycle',s.cyc,'speed',round(s.v,2),'err',round(min(d),3))
    def skin(s,k):
        W=np.fromfile(f'{K3}{k}.skw',f4).reshape(-1,8); R=np.fromfile(f'{K3}{k}.rest',f4).reshape(-1,3); A=np.zeros((len(R),20)); [np.add.at(A,(np.arange(len(R)),W[:,q].astype(int)),W[:,4+q]) for q in range(4)]; return R.astype(float),A/A.sum(1,keepdims=True)
    def hip(s,B0): return B0[:3,:3]@s.rest[0]+B0[:3,3]
    def fit(s,g,i):
        b=s.ks[0]; R,A=s.SK[b]; P=np.fromfile(f"{RD}{g}/{b}.{G[g]['frames'][i]['f']}.pos",f4).reshape(-1,3).astype(float); X=np.concatenate([A[:,n:n+1]*np.c_[R,np.ones(len(R))] for n in range(20)],1); S,*_=np.linalg.lstsq(np.r_[X,1e-3*np.eye(80)],np.r_[P,1e-3*np.concatenate([np.r_[np.eye(3),np.zeros((1,3))]]*20)],rcond=None); B=np.tile(np.eye(4),(20,1,1))
        for n in range(20): L=S[n*4:n*4+3].T; u,_,v=np.linalg.svd(L); r=u@np.diag([1,1,np.sign(np.linalg.det(u@v))])@v; B[n,:3,:3]=r; B[n,:3,3]=S[n*4:n*4+3].T@s.rest[n]+S[n*4+3]-r@s.rest[n]
        return B
    def loc(s,B,yaw=None):
        """turns of the bones to their parents; the hips without the way he looks"""
        z=B[0][:3,:3]@np.array([0,0,1.]); x=B[0][:3,:3]@np.array([1.,0,0]); y=np.arctan2(-x[2],x[0]); s.yaw_=y; L=[Ro.from_euler('y',-y)*Ro.from_matrix(B[0][:3,:3])]; return L+[Ro.from_matrix(B[s.par[n]][:3,:3]).inv()*Ro.from_matrix(B[n][:3,:3]) for n in range(1,20)]
    def bones(s,L,yaw,hip):
        B=np.tile(np.eye(4),(20,1,1)); G_=[None]*20; J=np.zeros((20,3))
        for n in range(20):
            p=s.par[n]; G_[n]=Ro.from_euler('y',yaw)*L[0] if p<0 else G_[p]*L[n]; J[n]=hip if p<0 else J[p]+G_[p].apply(s.rest[n]-s.rest[p]); B[n,:3,:3]=G_[n].as_matrix(); B[n,:3,3]=J[n]-B[n,:3,:3]@s.rest[n]
        return B
    def lbs(s,k,B): R,A=s.SK[k]; return np.einsum('vn,nij,vj->vi',A,B[:,:3],np.c_[R,np.ones(len(R))])
    def pose(s,base,hips=None,tor=None,neck=None,leg=None,arm=None,sh=0):
        """a stance: numbers over a base. leg: thigh, knee, foot, spread left then right; arm: directions upper L, fore L, upper R, fore R in the axes of the chest"""
        L=list(base); 
        if hips is not None: L[0]=E(*hips) if np.ndim(hips) else E(hips)
        if tor is not None:
            for n,k in((1,.36),(2,.36),(3,.28)): L[n]=E(tor*k)
        if neck is not None: q=neck if np.ndim(neck) else (neck,0); L[4]=E(q[0]*.45,q[1]*.45); L[5]=E(q[0]*.55,q[1]*.55)
        if leg is not None:
            for a,i,sg in((14,0,1),(17,4,-1)): L[a]=E(leg[i],0,sg*leg[i+3]); L[a+1]=E(leg[i+1]); L[a+2]=E(leg[i+2])
        if arm is not None:
            for a,i,sg in((6,0,1),(10,2,-1)):
                r=np.array([sg,0,0.]); U=aim(r,arm[i]); L[a]=E(0,-sg*14*max(0,nrm(arm[i])[2]),0); L[a+1]=L[a].inv()*U; Q=L[a]*L[a+1]; L[a+2]=aim(r,Q.inv().apply(nrm(arm[i+1]))); L[a+3]=Ro.identity()
        return L
    def runat(s,p): p=p%s.cyc; a=int(p); b=(a+1)%s.cyc; return mix(s.run[a],s.run[b],p-a)
def mix(A,B,k):
    if k<=0: return A
    if k>=1: return B
    return [Slerp([0,1],Ro.concatenate([a,b]))(k) for a,b in zip(A,B)]
G={g:json.load(open(RD+g+'/scene.json')) for g in('g0','g1','g2')}
def ground(g):
    H=np.array(json.load(open(RD+g+'/terrain.json'))['H']).reshape(561,321); return lambda x,z: mc(H,[(np.atleast_1d(z)+50)*4,(np.atleast_1d(x)+40)*4],order=1)
def fresh(g,src):
    D=RD+g; shutil.rmtree(D,ignore_errors=True); os.makedirs(D)
    for f in os.listdir(RD+src):
        if f!='scene.json': os.symlink(RD+src+'/'+f,D+'/'+f)
    J=json.loads(json.dumps(G[src])); men=[k for k in J['meta'] if '#' in J['meta'][k]['who']]
    for who,(old,n) in NEW.items():
        for i,k in enumerate(MEN[old]):
            q='m%d'%(n+i); J['meta'][q]=dict(json.loads(json.dumps(J['meta'][k])),who=who)
            for e in('rest','idx','uv','col')+(() if J['meta'][k]['skin'] else ('pos',)):
                if os.path.exists(f'{RD}{src}/{k}.{e}'): os.symlink(f'{RD}{src}/{k}.{e}',f'{D}/{q}.{e}')
    return D,J
def keys(who): return MEN[who] if who in MEN else tuple('m%d'%(NEW[who][1]+i) for i in range(5))
def put(D,F,who,R,B,gun=True,helm=True,vest=True):
    ks=keys(who)
    for q,k in zip(ks[:2],R.ks[:2]):
        fn=f"{D}/{q}.{F['f']}.pos"
        if os.path.islink(fn): os.unlink(fn)
        R.lbs(k,B).astype(f4).tofile(fn); q in F['L'] or F['L'].append(q)
    for q,k,on in zip(ks[2:],R.ks[2:],(helm,vest,gun)):
        if not on: q in F['L'] and F['L'].remove(q); continue
        n,A=R.att[k]; F['M'][q]=(B[n]@A).T.ravel().tolist(); q in F['L'] or F['L'].append(q)
RIG={w:Rig(w) for w in MEN}
# ---- the driver's hands close round the rim (lbuild.cabin: centre, half width, tilt)
WC_,WU,WV,WR=np.array([.37,1.03,.45]),np.array([1.,0,0]),np.array([0,.90,.43]),.185
def closed(P):
    """the hand at rest is open: its fingers are laid on an arc round the rim"""
    P=P.copy(); GX,GR=.812,.0255; ax=np.abs(P[:,0]); x,y,z=ax,P[:,1],P[:,2]; F=(x>GX-.012)&(z<-.0125)&~((z>-.034)&(x<.848)&(y<1.425)); g=np.digitize(-z,[.0375,.0635,.0885])
    for sd in(1,-1):
        for f in range(4):
            i=np.where(F&(g==f)&(np.sign(P[:,0])==sd))[0]
            if len(i)<4: continue
            s_=(x[i]-GX)*10; q=np.linalg.lstsq(np.c_[np.ones(len(i)),s_,s_*s_],y[i]-1.45,rcond=None)[0]; yc=1.45+q[0]+q[1]*s_+q[2]*s_*s_; sl=q[1]+2*q[2]*s_; t=np.clip(y[i]-yc,-.0085,.0095); a=np.minimum(np.maximum(0,x[i]-GX)*np.sqrt(1+sl*sl)*1.04/GR,3.9); k=ss(-.012,.006,x[i]-GX); X=GX+np.minimum(0,x[i]-GX)+np.sin(a)*(GR+t); Y=1.4505-GR+np.cos(a)*(GR+t); P[i,0]=sd*(x[i]*(1-k)+X*k); P[i,1]=y[i]*(1-k)+Y*k
    return P
def onwheel(R,B,ang=(22,158)):
    """B: bones in the axes of the car; both arms are led to the rim"""
    B=B.copy(); jt=lambda n:B[n,:3,:3]@R.rest[n]+B[n,:3,3]; n_=nrm(np.cross(WU,WV))
    for sg,(ul,ll,fl),t in((1,(7,8,9),ang[0]),(-1,(11,12,13),ang[1])):
        t=np.radians(t); rim=WC_+WR*(np.cos(t)*WU+np.sin(t)*WV); up=nrm(-np.sin(t)*WU+np.cos(t)*WV)*sg; X=nrm(n_*.80+np.array([-.42*sg,.42,.1])); X=nrm(X-up*(X@up)); Y=np.cross(up,X)*1. if sg>0 else np.cross(X,up); H=np.stack([sg*X,Y,up],1); H=H if np.linalg.det(H)>0 else H*np.array([1,-1,1]); g=np.array([sg*.812,1.425,-.060]); W=rim-H@(g-R.rest[fl]); S=jt(ul); a=np.linalg.norm(R.rest[ll]-R.rest[ul]); b=np.linalg.norm(R.rest[fl]-R.rest[ll]); D=W-S; d=min(np.linalg.norm(D),(a+b)*.995); e=nrm(D); W=S+e*d; c=(a*a+d*d-b*b)/(2*a*d); po=np.array([.55*sg,-1.,-.25]); po=nrm(po-e*(po@e)); L_=S+e*a*c+po*a*np.sqrt(max(0,1-c*c)); r=np.array([sg,0,0.])
        U=aim(B[ul,:3,:3]@r,L_-S).as_matrix()@B[ul,:3,:3]; f=nrm(W-L_); A=aim(U@r,f).as_matrix()@U; z=A.T@H[:,2]; tw=np.arctan2(-z[1],z[2])*.5; A=A@Ro.from_euler('x',tw).as_matrix()
        for q,M_,J_ in((ul,U,S),(ll,A,L_),(fl,H,W)): B[q,:3,:3]=M_; B[q,:3,3]=J_-M_@R.rest[q]
        if not hasattr(R,'told'): print('hand',sg,'reach %.3f of %.3f'%(np.linalg.norm(D),a+b),'wrist bend %.0f'%np.degrees(np.arccos(np.clip(f@X,-1,1))),'twist %.0f'%np.degrees(tw*2),'elbow',L_.round(2))
    R.told=1; return B
def ride():
    """gA: the driver and the one beside him"""
    D,J=fresh('gA','g0'); drv,shot=RIG['Боєць#2'],RIG['Старший#1']; P=dict()
    import copy; drv=copy.copy(drv); drv.SK={k:(closed(p),a) for k,(p,a) in drv.SK.items()}
    sd=drv.pose(drv.run[0],hips=-10,tor=11,neck=(2,0),leg=(-72,78,6,7,-74,72,10,7),arm=((.22,-.80,.55),(-.12,.16,.98),(-.22,-.80,.55),(.12,.16,.98)))
    sp=shot.pose(shot.run[0],hips=-14,tor=4,neck=(4,0),leg=(-74,80,8,9,-76,82,8,12),arm=((.25,-.92,.30),(-.25,-.28,.93),(-.22,-.93,.28),(.30,-.30,.90)))
    SH={'Олесь#0':(-.20,0),'Старший#1':(.20,.15),'Боєць#2':(.20,-.15)}
    for F in J['frames']:   # they sat nose to nose: each back to his own side
        for who,(dx,dz) in SH.items():
            b=MEN[who]
            for q in b[:2]:
                fn=f"{D}/{q}.{F['f']}.pos"
                if q in F['L'] and os.path.exists(fn): P=np.fromfile(fn,f4).reshape(-1,3); os.unlink(fn); (P+np.array([dx,0,dz],f4)).tofile(fn)
            for q in b[2:]:
                if q in F['M']: F['M'][q][12]+=dx; F['M'][q][14]+=dz
    for i,F in enumerate(J['frames']):
        C=np.array(F['M']['m19']).reshape(4,4).T; t=F['f']/24; cy=np.arctan2(C[0,2],C[2,2])
        for who,R,L,x,ph in(('Водій#3',drv,sd,.37,1.),('Стрілець#4',shot,sp,-.37,2.3)):
            w=.7*np.sin(t*5.1+ph)*.5+.5*np.sin(t*7.7+ph*2); turn=(0 if x>0 else 34)*1.; look=(ss(.9,1.5,t)-ss(2.2,2.8,t))*(-24) if x>0 else 30*(ss(.1,.6,t)-ss(3.4,4.,t))
            Q=list(L); Q[0]=E(w*.5,0,w*.6)*Q[0]; Q[4]=E(1,look*.45); Q[5]=E(1+w*.8,look*.55,-look*.08); h=C@np.array([x,.70+.006*w,-.02,1]); put(D,F,who,R,R.bones(Q,cy,h[:3]) if x<0 else C@onwheel(R,R.bones(Q,0,[x,.70+.006*w,-.02]),(22+5*np.sin(t*1.9),158+5*np.sin(t*1.9))),gun=False)
    json.dump(J,open(D+'/scene.json','w')); print('gA',len(J['frames']))

# ---- stances
A_AIM=((.42,-.42,.80),(-.45,.22,.87),(-.72,-.62,.30),(.62,.42,.66)); A_UP=((.55,.10,.80),(.20,.55,.80),(-.60,-.20,.75),(-.10,.35,.92)); A_OUT=((.85,.20,.45),(.55,.55,.62),(-.80,-.30,.50),(-.15,.30,.93)); A_HUG=((.35,-.60,.72),(-.55,-.35,.75),(-.35,-.60,.72),(.50,-.30,.80)); A_LOW=((.40,-.86,.30),(-.35,-.05,.93),(-.45,-.84,.10),(.45,.15,.88)); A_FWD=((.30,.45,.84),(-.10,.72,.68),(-.32,.40,.86),(.10,.70,.70)); A_HEAD=((.50,.55,.66),(-.60,.76,-.10),(-.50,.55,.66),(.60,.76,-.10))
def stances(R):
    p=lambda *a,**k: R.pose(R.run[0],*a,**k)
    return dict(squat=p(14,26,-22,(-100,118,-22,14,-92,112,-22,16),A_LOW),up=p(12,20,-16,(-46,60,-20,10,-22,52,-24,9),A_OUT),air=p(16,18,-18,(-74,70,14,10,-6,66,26,9),A_OUT),air2=p(-8,14,-6,(-62,48,8,9,-40,62,20,12),A_OUT),land=p(26,34,-34,(-92,104,-28,15,-62,96,-22,14),A_LOW),dive=p(66,8,-46,(-14,22,34,9,6,34,40,8),A_FWD),prone=p(86,-6,-52,(-6,8,48,14,-22,40,44,18),A_FWD),cover=p(87,2,-10,(-10,14,48,12,-16,30,46,14),A_HEAD),tuck=p(34,64,44,(-122,132,14,8,-116,136,16,10),A_HUG),kneel=p(3,12,-6,(-88,92,-4,9,-4,98,52,8),A_AIM),stand=p(6,12,-8,(-24,34,-12,9,2,20,-22,9),A_AIM),seat=p(-12,6,0,(-74,78,8,7,-76,74,10,7),A_LOW),out=p(14,20,-14,(-70,64,6,20,-30,60,10,6),A_OUT))
def lin(K,t):
    """(time, x, z): the way over the ground"""
    K=np.array(K,float); return np.stack([PC(K[:,0],K[:,c])(np.clip(t,K[0,0],K[-1,0])) for c in(1,2)],1)
def film(D,g,F0,who,R,T,way,yaw,keys_,air=(),bed=None,car=None,gun=True,helm=True,v=None,roll=()):
    """keys_: (time, stance or run or aim) blended one into the next; air: (from,to) intervals off the ground; bed: until when he stands in the car"""
    S=stances(R); X=lin(way,T); 
    if car is not None: # until he lets go the car carries him
        for i,t in enumerate(T):
            if t<car[0]: X[i]=X[i]+np.array([0,car[1][i]-car[1][min(len(T)-1,int(round(car[0]*24)))]])
    ds=np.r_[0,np.hypot(*np.diff(X,axis=0).T)]; ph=np.cumsum(ds)/(R.v/24); Y=np.array(yaw,float); ya=np.unwrap(np.radians(PC(Y[:,0],Y[:,1])(np.clip(T,Y[0,0],Y[-1,0])))); spin=np.zeros(len(T))
    for a,b,n in roll: spin+=ss(a,b,T)*360*n
    aimL=S['stand']; armb=(6,7,8,9,10,11,12,13)
    def st(n,i):
        if n=='run': return R.runat(ph[i]*1.0)
        if n=='aim': q=list(R.runat(ph[i])); [q.__setitem__(b,aimL[b]) for b in armb]; q[1]=E(4);q[2]=E(4);q[3]=E(3);q[4]=E(-3);q[5]=E(-3); return q
        if n=='crawl': q=list(S['prone']); a=np.sin(T[i]*7); q[14]=E(-30-25*a,0,18); q[15]=E(35+25*a); q[17]=E(-30+25*a,0,-18); q[18]=E(35-25*a); return q
        return S[n]
    kt=[k[0] for k in keys_]; H=np.zeros(len(T)); Bs=[]
    for i,t in enumerate(T):
        j=max(0,min(len(kt)-1,int(np.searchsorted(kt,t,'right'))-1)); k=0 if j==len(kt)-1 else ss(kt[j],kt[j+1],t); L=mix(st(keys_[j][1],i),st(keys_[min(j+1,len(kt)-1)][1],i),float(k)); L=list(L)
        if spin[i]%360: L[0]=E(spin[i])*L[0]
        w=.6*np.sin(t*9+ord(who[0])); L[3]=E(w,w*.8)*L[3]; hip=np.array([X[i,0],0,X[i,1]]); B=R.bones(L,ya[i],hip); P=R.lbs(R.ks[0],B); gy=g(P[:,0],P[:,2]); H[i]=-np.percentile(P[:,1]-gy,.35)-.012
        if bed is not None and t<=bed[0]: H[i]=bed[1][i]-np.percentile(P[:,1],.35)
        Bs.append((L,hip))
    Hs=gf(H,1.6); H=np.where([(any(a-.01<=t<=b+.01 for a,b in air) or (bed is not None and t<=bed[0])) for t in T],H,np.maximum(Hs,H-.035))
    for a,b in air:
        ia,ib=int(round(a*24)),min(len(T)-1,int(round(b*24)))
        for i in range(ia,ib+1): u=(T[i]-T[ia]); W=T[ib]-T[ia]; H[i]=H[ia]+(H[ib]-H[ia])*u/W+4.9*u*(W-u) if 0<i-ia<ib-ia else H[i]
    for i,F in enumerate(F0):
        L,hip=Bs[i]; hip=hip+[0,H[i],0]; put(D,F,who,R,R.bones(L,ya[i],hip),gun=gun,helm=helm)
    print(who,'height',H[::12].round(2),'speed max',(ds.max()*24).round(1),flush=True)
def slerpM(A,B,k):
    a,b=(np.array(q).reshape(4,4).T for q in(A,B)); M=a*(1-k)+b*k; M[:3,:3]=Slerp([0,1],Ro.from_matrix([a[:3,:3],b[:3,:3]]))(k).as_matrix(); return M.T.ravel().tolist()
def carat(z):
    F=G['g0']['frames']; Z=np.array([f['M']['m19'][14] for f in F[:130]]); i=int(np.searchsorted(Z,z)); k=(z-Z[i-1])/(Z[i]-Z[i-1]); a,b=F[i-1],F[i]; return {q:slerpM(a['M'][q],b['M'][q],k) for q in a['M'] if G['g0']['meta'].get(q,{}).get('who')=='car' and q in b['M']}
def scene(name,src,n,zc):
    D,J=fresh(name,src); men=[k for k in J['meta'] if '#' in J['meta'][k]['who']]; f0=G['g1']['frames'][0] if src!='g2' else None; FR=[]
    for i in range(n):
        b=G[src]['frames'][min(i,len(G[src]['frames'])-1)] if src=='g2' else f0; F=dict(json.loads(json.dumps(b)),f=9000+i if src!='g2' else b['f']); F['L']=[k for k in F['L'] if k not in men or(src=='g2' and 'Олесь' in J['meta'][k]['who'])]; F['M'].update(carat(zc[i])) if zc is not None else 0; FR.append(F)
    J['frames']=FR; return D,J,FR
def scatter():
    """gS: the shell has fallen ahead, the car still rolls; five men, five ways"""
    n=88; T=np.arange(n)/24; z=13-6.0*np.exp(-T/1.55); D,J,FR=scene('gS','g0',n,z); g=ground('g1'); y=np.array([F['M']['m19'][13] for F in FR]); fl=y+.95; r1,r2,r3=RIG['Олесь#0'],RIG['Старший#1'],RIG['Боєць#2']; zz=lambda t:float(np.interp(t,T,z)); cx=1.3
    a=.55; b=1.05; Z=zz(a)-1.95
    film(D,g,FR,'Олесь#0',r1,T,[(0,cx-.2,Z),(.25,cx-.1,Z),(a,cx+.55,Z+.05),(b,cx+2.45,Z+.7),(1.35,cx+3.3,Z+1.1),(2.2,cx+6.0,Z+2.9),(3.6,cx+10.5,Z+6.2)],[(0,90),(.4,84),(1.1,72),(3.6,55)],[(0,'squat'),(.30,'squat'),(a,'up'),(.78,'air'),(b,'land'),(1.42,'run'),(4,'run')],air=[(a,b)],bed=(a,fl),car=(a,z))
    a=.95; b=1.45; Z=zz(a)-2.35
    film(D,g,FR,'Старший#1',r2,T,[(0,cx+.15,Z+.95),(.35,cx+.1,Z+.9),(a,cx-.1,Z+.0),(b,cx-.5,Z-1.75),(1.8,cx-1.0,Z-2.7),(3.6,cx-5.5,Z-8.2)],[(0,-90),(.4,-120),(.9,-168),(1.6,-160),(3.6,-140)],[(0,'squat'),(.35,'squat'),(.65,'up'),(a,'up'),(1.2,'air2'),(b,'land'),(1.85,'run'),(4,'run')],air=[(a,b)],bed=(a,fl),car=(a,z))
    a=.70; b=1.18; Z=zz(a)-1.65
    film(D,g,FR,'Боєць#2',r3,T,[(0,cx+.2,Z-.5),(.4,cx+.0,Z-.3),(a,cx-.60,Z),(b,cx-2.35,Z+.5),(1.75,cx-3.7,Z+.95),(2.15,cx-4.4,Z+1.3),(3.6,cx-9.0,Z+3.9)],[(0,-90),(.7,-82),(1.2,-74),(2.2,-70),(3.6,-62)],[(0,'squat'),(.4,'squat'),(a,'up'),(.92,'air'),(b,'land'),(1.32,'tuck'),(1.66,'tuck'),(1.95,'land'),(2.3,'run'),(4,'run')],air=[(a,b)],bed=(a,fl),car=(a,z),roll=[(1.2,1.86,1)])
    # the two of the cab: out of the doors
    C=np.array(FR[0]['M']['m19']).reshape(4,4).T
    a=.62; b=.90; Z=zz(a)+.10
    film(D,g,FR,'Водій#3',r3,T,[(0,cx+.37,Z-.12),(.35,cx+.45,Z-.1),(a,cx+.92,Z),(b,cx+1.45,Z+.35),(1.2,cx+2.1,Z+1.1),(1.85,cx+3.0,Z+3.4),(2.35,cx+4.0,Z+5.0),(2.7,cx+4.35,Z+5.6),(3.6,cx+4.6,Z+6.1)],[(0,0),(.3,30),(.7,62),(1.2,24),(2.4,38),(3.6,34)],[(0,'seat'),(.30,'seat'),(a,'out'),(b,'land'),(1.25,'run'),(1.95,'run'),(2.22,'dive'),(2.62,'prone'),(2.95,'cover'),(4,'cover')],air=[(2.02,2.42)],bed=(a,np.where(T<.35,y+.36,y+.30)),car=(a,z),gun=False)
    a=.80; b=1.08; Z=zz(a)+.10
    film(D,g,FR,'Стрілець#4',r2,T,[(0,cx-.37,Z-.12),(.5,cx-.45,Z-.1),(a,cx-.92,Z),(b,cx-1.5,Z+.2),(1.5,cx-2.3,Z+1.2),(2.35,cx-4.1,Z+4.0),(2.65,cx-4.4,Z+4.5),(3.6,cx-4.45,Z+4.55)],[(0,0),(.4,-30),(.85,-62),(1.4,-22),(2.3,-14),(2.7,8),(3.6,10)],[(0,'seat'),(.45,'seat'),(a,'out'),(b,'land'),(1.4,'aim'),(2.25,'aim'),(2.65,'kneel'),(4,'kneel')],bed=(a,np.where(T<.5,y+.36,y+.30)),car=(a,z))
    json.dump(J,open(D+'/scene.json','w')); print('gS',n)
def away():
    """gR: Oles runs as before; the rest are all over the place"""
    n=125; T=np.arange(n)/24; D,J,FR=scene('gR','g2',n,None); g=ground('g2'); r2,r3=RIG['Старший#1'],RIG['Боєць#2']
    film(D,g,FR,'Старший#1',r2,T,[(0,6.2,12.6),(1.5,9.0,18.4),(1.95,9.7,19.6),(2.25,9.85,19.85),(3.35,9.9,19.9),(3.8,10.6,21.0),(5.2,13.6,26.6)],[(0,26),(1.5,24),(2.1,-38),(3.2,-42),(3.8,28),(5.2,30)],[(0,'run'),(1.55,'run'),(2.15,'kneel'),(3.3,'kneel'),(3.75,'run'),(6,'run')])
    film(D,g,FR,'Боєць#2',r3,T,[(0,2.4,31.5),(1.25,7.6,32.9),(1.6,8.9,33.2),(2.0,10.0,33.4),(2.9,10.4,33.5),(3.5,11.8,33.9),(5.2,18.4,36.4)],[(0,76),(2.6,76),(5.2,68)],[(0,'run'),(1.2,'run'),(1.42,'dive'),(1.80,'prone'),(2.8,'prone'),(3.15,'land'),(3.55,'run'),(6,'run')],air=[(1.25,1.62)])
    film(D,g,FR,'Водій#3',r3,T,[(0,5.0,17.0),(1.7,5.1,17.2),(2.2,4.7,17.6),(5.2,-4.4,26.0)],[(0,34),(1.6,20),(2.2,-46),(5.2,-48)],[(0,'cover'),(1.5,'cover'),(1.85,'land'),(2.3,'run'),(6,'run')],gun=False)
    film(D,g,FR,'Стрілець#4',r2,T,[(0,5.6,27.4),(5.2,5.6,27.45)],[(0,-8),(2,4),(5.2,-14)],[(0,'kneel'),(6,'kneel')])
    json.dump(J,open(D+'/scene.json','w')); print('gR',n)
if __name__=='__main__':
    for a in sys.argv[1:]: dict(ride=ride,scatter=scatter,away=away)[a]()
