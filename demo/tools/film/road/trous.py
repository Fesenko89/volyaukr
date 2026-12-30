# trous.py : whole trousers for the man who slides down the trunk. The body of the game is two pipes for the legs and a skirt; seated, one looked into it.
# One closed surface: in the rest pose it is cut out of a soft union of waist, hips and limbs; in a pose it is skinned and then pressed on to the same union built on the posed bones
import numpy as np,os,sys
OUT='/tmp/claude-0/s/902522923698/scratchpad/film/rd/trous.npz'; f4=np.float32
J=dict(hipL=(.100,.925,-.040),kneeL=(.112,.545,-.036),ankL=(.114,.290,-.076),hipR=(-.100,.925,-.040),kneeR=(-.112,.545,-.036),ankR=(-.114,.290,-.076),pel=(0,.955,-.030),wai=(0,1.045,-.020),buL=(.078,.905,-.088),buR=(-.078,.905,-.088))
BONE=dict(hipL='Hips',kneeL='LowerLegL',ankL='LowerLegL',hipR='Hips',kneeR='LowerLegR',ankR='LowerLegR',pel='Hips',wai='Hips',buL='Hips',buR='Hips')
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def cone(P,a,b,ra,rb):
    d=b-a; t=np.clip(((P-a)@d)/(d@d),0,1); return np.linalg.norm(P-a-t[:,None]*d,axis=1)-(ra+(rb-ra)*t)
def ell(P,c,R,r): q=(P-c)@R; k0=np.linalg.norm(q/r,axis=1); k1=np.linalg.norm(q/(np.array(r)**2),axis=1); return k0*(k0-1)/np.maximum(k1,1e-6)
def sdf(P,j,R):
    """j: the points on the posed bones, R: turn of the hips"""
    d=smin(ell(P,j['pel'],R,(.168,.120,.122)),ell(P,j['wai'],R,(.170,.110,.128)),.05)
    for s in 'LR':
        l=smin(cone(P,j['hip'+s],j['knee'+s],.101,.076),cone(P,j['knee'+s],j['ank'+s],.073,.054),.03); d=smin(d,np.linalg.norm(P-j['bu'+s],axis=1)-.088,.05); d=smin(d,l,.045)
    return d
def rest(): return {k:np.array(v) for k,v in J.items()}
def make():
    sys.path.insert(0,OUT[:-12]+'ski'); from skimage.measure import marching_cubes
    h=.010; ax=[np.arange(-.25,.2501,h),np.arange(.20,1.08,h),np.arange(-.22,.16,h)]; g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3); d=sdf(g,rest(),np.eye(3)); d=np.maximum(d,np.maximum(.275-g[:,1],g[:,1]-1.055)); v,f,_,_=marching_cubes(d.reshape([len(a) for a in ax]),0); v=v*h+[a[0] for a in ax]
    x,y=v[:,0],v[:,1]; ss=lambda a,b,q:(lambda u:u*u*(3-2*u))(np.clip((q-a)/(b-a),0,1)); W=np.zeros((len(v),5)); side=ss(-.03,.03,x); leg=1-ss(.80,.98,y+.25*np.clip(.10-np.abs(x),0,.1)); sh=1-ss(.48,.61,y); W[:,0]=1-leg; W[:,1]=leg*side*(1-sh); W[:,2]=leg*side*sh; W[:,3]=leg*(1-side)*(1-sh); W[:,4]=leg*(1-side)*sh
    e=np.unique(np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1),axis=0); np.savez(OUT,v=v.astype(f4),f=f.astype(np.int32),W=W.astype(f4),e=e); print('trousers',len(v),len(f))
class Trousers:
    def __init__(s,names,ground):
        from scipy.sparse import coo_matrix,diags
        z=np.load(OUT); s.R=z['v'].astype(float); s.F=z['f']; s.W=z['W']; e=z['e']; n=len(s.R); s.N={b:i for i,b in enumerate(names)}; s.B=[s.N[b] for b in('Hips','UpperLegL','LowerLegL','UpperLegR','LowerLegR')]; A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); s.L=diags(1/np.asarray(A.sum(1)).ravel())@A; s.g=ground
        y=s.R[:,1]; r=np.random.default_rng(5); s.ph=r.uniform(0,6.28,8); a=np.arctan2(s.R[:,2]+.04,np.abs(s.R[:,0])-.11); s.fold={'hip':np.exp(-((y-.885)/.05)**2)*(.5+.5*np.sin(y*150+2.3*np.sin(a*2)+a*1.5)),'knee':np.exp(-((y-.545)/.055)**2)*(.5+.5*np.sin(y*165+1.7*np.sin(a*3+1)))*(.35+.65*(np.sin(a)<0)),'low':np.exp(-((y-.29)/.06)**2)*(.5+.5*np.sin(y*140+2*np.sin(a*2+s.ph[0])))}
        s.sd=s.R[:,0]>0
    def joints(s,B): f=lambda b,p:B[s.N[b]][:3,:3]@np.array(p)+B[s.N[b]][:3,3]; return {k:f(BONE[k],J[k]) for k in J}
    def grad(s,P,j,R,h=.002): d=sdf(P,j,R); G=np.stack([sdf(P+np.eye(3)[i]*h,j,R)-d for i in range(3)],1)/h; return d,G/np.maximum(np.linalg.norm(G,axis=1,keepdims=True),1e-6)
    def pose(s,B,boot=None):
        # boot: where the shafts of the boots stand; the trousers go into them
        j=s.joints(B); mv={q:(boot[q]-j['ank'+q] if boot else np.zeros(3)) for q in 'LR'}; j['ankL']=j['ankL']+mv['L']; j['ankR']=j['ankR']+mv['R']; R=B[s.B[0]][:3,:3]; P=sum(s.W[:,i:i+1]*(s.R@B[b][:3,:3].T+B[b][:3,3]) for i,b in enumerate(s.B)); low=np.clip((.45-s.R[:,1])/.13,0,1)[:,None]; P=P+low*np.where(s.sd[:,None],mv['L'],mv['R']); fix=(s.R[:,1]<.30)|(s.R[:,1]>1.03)
        for i in range(9):
            Q=s.L@P; P=np.where(fix[:,None],P,P*.45+Q*.55); d,G=s.grad(P,j,R); P=np.where(fix[:,None],P,P-G*d[:,None])
        up=R[:,1]; fl=[]
        for q in 'LR': t=j['knee'+q]-j['hip'+q]; t/=np.linalg.norm(t); u=j['ank'+q]-j['knee'+q]; u/=np.linalg.norm(u); fl.append((np.clip(1+t@up,0,1.3),np.clip(1-u@t,0,1.3)))
        fh=np.where(s.sd,fl[0][0],fl[1][0]); fk=np.where(s.sd,fl[0][1],fl[1][1]); P=P+G*(.0075*s.fold['hip']*fh+.0070*s.fold['knee']*(.2+fk)+.005*s.fold['low'])[:,None]
        P[:,1]=np.maximum(P[:,1],s.g(P[:,0],P[:,2])+.004); return P,j,R
    def out(s,P,j,R,gap):
        """what lies over the trousers may not dip into them"""
        d,G=s.grad(P,j,R); return P+G*np.clip(gap-d,0,.12)[:,None]
class Hem:
    """the short hem of the jacket: a band round the hips that lies on the thighs when he sits"""
    def __init__(s,tr,nu=120,nv=16,y0=1.05,y1=.868):
        s.t=tr; s.nu,s.nv=nu,nv; th=np.arange(nu)/nu*2*np.pi; V=[]; r=rest()
        for i in range(nv+1):
            u=i/nv; y=y0+(y1-y0)*u+.006*np.sin(th*3+1)*u; D=np.stack([np.sin(th),0*th,np.cos(th)],1); a=np.full(nu,.30); C=np.stack([0*th,y,0*th-.035],1)
            for _ in range(40): a-=sdf(C+D*a[:,None],r,np.eye(3))-.010-.006*u-.0045*u*np.sin(th*11+2*np.sin(th*2))
            V.append(C+D*a[:,None])
        s.R=np.concatenate(V); I=np.arange(nu*(nv+1)).reshape(nv+1,nu); K=np.roll(I,-1,1); s.F=np.stack([I[:-1],I[1:],K[1:],K[:-1]],-1).reshape(-1,4)
        x,y=s.R[:,0],s.R[:,1]; ss=lambda a,b,q:(lambda u:u*u*(3-2*u))(np.clip((q-a)/(b-a),0,1)); l=(1-ss(.80,.99,y))*.75; q=ss(-.10,.10,x); s.W=np.stack([1-l,l*q,l*(1-q)],1); s.d0=sdf(s.R,r,np.eye(3))
    def pose(s,B,j,R):
        b=[s.t.B[0],s.t.B[1],s.t.B[3]]; P=sum(s.W[:,i:i+1]*(s.R@B[k][:3,:3].T+B[k][:3,3]) for i,k in enumerate(b))
        for it in range(8):
            G=P.reshape(s.nv+1,s.nu,3); M_=(np.roll(G,1,1)+np.roll(G,-1,1))/2; Q=G.copy(); Q[1:-1]=(M_[1:-1]+(G[:-2]+G[2:])/2)/2; Q[-1]=M_[-1]*.5+G[-1]*.5; P=(G*.5+Q*.5).reshape(-1,3); d,N_=s.t.grad(P,j,R); P=P+N_*np.clip(s.d0*.9-d,-.02 if it>5 else 0,.08)[:,None]
        return P
if __name__=='__main__':
    if sys.argv[1]=='make': make()
