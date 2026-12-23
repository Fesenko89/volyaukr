"""Cat, golden eagle, hare and fox: smooth bodies from distance fields, feathers laid one by one.
   python3 tools/look/fauna.py models/fauna.glb     (numpy only)   z forward, y up, metres"""
import json, struct, sys
import numpy as np
rng=np.random.default_rng(7)
def hexc(h): c=np.array([int(h[i:i+2],16)/255 for i in (1,3,5)]); return np.where(c<=0.04045,c/12.92,((c+0.055)/1.055)**2.4)
def smin(a,b,k): h=np.clip(0.5+0.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def ell(P,c,r,rx=0.0):
    q=P-np.array(c,float)
    if rx: cs,sn=np.cos(rx),np.sin(rx); y=q[...,1]*cs+q[...,2]*sn; z=-q[...,1]*sn+q[...,2]*cs; q=np.stack([q[...,0],y,z],-1)
    r=np.array(r,float); k=np.linalg.norm(q/r,axis=-1); g=np.linalg.norm(q/r**2,axis=-1)+1e-9; return k*(k-1)/g
def cap(P,a,b,ra,rb):
    a=np.array(a,float); b=np.array(b,float); d=b-a; t=np.clip(((P-a)@d)/(d@d),0,1); return np.linalg.norm(P-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def chain(P,pts,rs,k=0.012):
    d=None
    for i in range(len(pts)-1):
        c=cap(P,pts[i],pts[i+1],rs[i],rs[i+1]); d=c if d is None else smin(d,c,k)
    return d
def nets(f,lo,hi,h):
    lo=np.array(lo,float); n=np.ceil((np.array(hi)-lo)/h).astype(int)+1; ax=[lo[i]+h*np.arange(n[i]) for i in range(3)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1); D=f(G); S=D<0
    corners=[(i,j,k) for i in(0,1) for j in(0,1) for k in(0,1)]; C=np.stack([D[i:n[0]-1+i,j:n[1]-1+j,k:n[2]-1+k] for i,j,k in corners],-1); In=C<0; act=In.any(-1)&~In.all(-1); idx=np.full(act.shape,-1); idx[act]=np.arange(act.sum()); cell=np.argwhere(act); c=C[act]
    acc=np.zeros((len(cell),3)); cnt=np.zeros(len(cell)); co=np.array(corners,float)
    for a in range(8):
        for b in range(a+1,8):
            if np.abs(co[a]-co[b]).sum()!=1: continue
            m=(c[:,a]<0)!=(c[:,b]<0); t=np.where(m,c[:,a]/np.where(m,c[:,a]-c[:,b],1),0); acc+=np.where(m[:,None],co[a]+t[:,None]*(co[b]-co[a]),0); cnt+=m
    V=lo+h*(cell+acc/cnt[:,None]); F=[]
    for d in range(3):
        u,v=[(1,2),(2,0),(0,1)][d]; sl=[slice(1,n[i]-1) for i in range(3)]; sl[d]=slice(0,n[d]-1); A=S[tuple(sl)]; sl2=list(sl); sl2[d]=slice(1,n[d]); B=S[tuple(sl2)]; e=np.argwhere(A!=B); off=np.array([1,1,1]); off[d]=0; e=e+off; s=S[e[:,0],e[:,1],e[:,2]]
        def g(du,dv): q=e.copy(); q[:,u]-=du; q[:,v]-=dv; return idx[q[:,0],q[:,1],q[:,2]]
        a,b,c2,d2=g(1,1),g(0,1),g(0,0),g(1,0); q=np.stack([a,b,c2,d2],1); q[~s]=q[~s][:,::-1]; F+=[q[:,[0,1,2]],q[:,[0,2,3]]]
    F=np.concatenate(F); e=h*0.6; N=np.stack([f(V+np.eye(3)[i]*e)-f(V-np.eye(3)[i]*e) for i in range(3)],-1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    # pull the points onto the surface so that small features stay crisp
    for _ in range(2): V=V-N*np.clip(f(V),-h,h)[:,None]*0.8
    return V,N,F
def noise(P,s,seed=0):
    q=P*s+seed*7.3; return (np.sin(q[...,0]*1.7+1.3*np.sin(q[...,1]*2.1+q[...,2]))+np.sin(q[...,1]*2.3+1.1*np.sin(q[...,2]*1.9+q[...,0]*0.7))+np.sin(q[...,2]*1.9+1.2*np.sin(q[...,0]*2.6)))/3
def mix(a,b,t): t=np.clip(t,0,1)[...,None]; return a*(1-t)+b*t
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
PARTS={}
def add(name,V,N,F,C): PARTS[name]=(V.astype('<f4'),N.astype('<f4'),F.astype('<u2'),(np.clip(np.c_[C,np.ones(len(C))],0,1)*255+0.5).astype('u1'))
def ball(c,r,look,iris,slit=0.0,pr=0.42,ir=0.86):
    # an eyeball of its own, so that the pupil stays sharp however coarse the body is
    look=np.array(look,float); look/=np.linalg.norm(look); t=np.linspace(0,np.pi*0.62,10); a=np.linspace(0,2*np.pi,15); s=np.cross((0,1,0),look); s/=np.linalg.norm(s); u=np.cross(look,s); N=[];C=[]
    for i in t:
        for j in a:
            k=i/(np.pi*0.36); n=look*np.cos(i)+(s*np.cos(j)+u*np.sin(j))*np.sin(i); N.append(n); q=k*(1 if not slit else np.hypot(np.cos(j)*slit,np.sin(j)))
            C.append(hexc('#030303') if q<pr else hexc(iris)*(0.75+0.5*k) if k<ir else hexc('#120c08'))
    N=np.array(N); F=[]
    for i in range(9):
        for j in range(14): a0=i*15+j; F+=[(a0,a0+15,a0+16),(a0,a0+16,a0+1)]
    return np.array(c)+N*r,N,np.array(F),np.array(C)
def eyes(o,c,r,look,iris,**k): return [ball((o[0]+s*c[0],o[1]+c[1],o[2]+c[2]),r,(s*look[0],look[1],look[2]),iris,**k) for s in(-1,1)]

def join(L):
    V=[];N=[];F=[];C=[];o=0
    for v,n,f,c in L: V.append(v);N.append(n);F.append(f+o);C.append(c);o+=len(v)
    return np.concatenate(V),np.concatenate(N),np.concatenate(F),np.concatenate(C)
# ---------- the cat: a grey-brown tabby, like the steppe wildcat; lying with the paws in front, and sitting ----------
def cat_head(P,o):
    x=np.abs(P[...,0]); Q=np.stack([x,P[...,1]-o[1],P[...,2]-o[2]],-1)
    d=ell(Q,(0,0,0),(0.045,0.041,0.046)); d=smin(d,ell(Q,(0.021,-0.013,0.022),(0.024,0.021,0.024)),0.016); d=smin(d,ell(Q,(0.0095,-0.0135,0.045),(0.0125,0.0105,0.0125)),0.009); d=smin(d,ell(Q,(0,-0.002,0.044),(0.0085,0.010,0.013)),0.012); d=smin(d,ell(Q,(0,-0.024,0.036),(0.012,0.008,0.012)),0.01)
    d=-smin(-d,ell(Q,(0.0195,0.0045,0.050),(0.0095,0.0065,0.011)),0.004); d=np.minimum(d,ell(Q,(0.0185,0.0045,0.0355),(0.0092,0.0088,0.0085)))
    ear=np.maximum(cap(Q,(0.026,0.022,-0.004),(0.036,0.066,-0.006),0.0195,0.003),-cap(Q,(0.028,0.026,0.012),(0.036,0.062,0.004),0.014,0.002)); return smin(d,ear,0.008)
def tabby(P,N,ho,base,dark,pale):
    b,dk,pl=map(hexc,(base,dark,pale)); n=noise(P,38); C=mix(b,b*1.45,0.5+0.6*n); back=sm(0.1,0.9,N[:,1]); C=mix(C,dk,back*0.45)
    st=np.sin(P[:,2]*92+4*noise(P,14)+2.2*np.sin(P[:,1]*30)); C=mix(C,dk,sm(0.25,0.75,st)*0.72*sm(-0.75,0.0,N[:,1])); C=mix(C,pl,sm(0.15,0.85,-N[:,1])*0.8)
    Q=P-np.array(ho); x=np.abs(Q[:,0]); hd=(np.linalg.norm(Q,axis=1)<0.075)
    H=mix(b,b*1.4,0.5+0.6*n); H=mix(H,dk,sm(0.3,0.8,np.sin(x*330))*sm(0.012,0.03,Q[:,1])*0.75); H=mix(H,dk,sm(0.55,0.95,np.sin(Q[:,1]*300+x*90))*sm(0.022,0.034,x)*0.6*(Q[:,1]<0.014)); H=mix(H,pl,sm(0.021,0.012,np.hypot(x-0.009,Q[:,1]+0.016))*0.95*(Q[:,2]>0.02)); H=mix(H,pl,sm(-0.017,-0.027,Q[:,1])*0.8*sm(0.0,0.02,Q[:,2]))
    ie=(np.hypot(x-0.034,(Q[:,1]-0.045)*0.6)<0.011)&(Q[:,2]>-0.004)&(N[:,2]>0.2); H[ie]=hexc('#a87a68')*0.8; nose=(np.hypot(x,Q[:,1]+0.0045)<0.0055)&(Q[:,2]>0.051); H[nose]=hexc('#8a4a42'); mouth=(x<0.0014)&(Q[:,1]<-0.0085)&(Q[:,1]>-0.021)&(Q[:,2]>0.045); H[mouth]=hexc('#2a1a16')
    ex=np.hypot(x-0.0195,(Q[:,1]-0.0045)*1.12); H[(ex<0.0125)&(Q[:,2]>0.034)]=hexc('#1c1410')
    C[hd]=H[hd]; return C
def cat_lie(P):
    x=np.abs(P[...,0]); Q=np.stack([x,P[...,1],P[...,2]],-1); d=ell(P,(0,0.082,-0.03),(0.070,0.075,0.155)); d=smin(d,ell(Q,(0.040,0.060,-0.105),(0.045,0.060,0.070)),0.03); d=smin(d,ell(P,(0,0.095,0.075),(0.053,0.064,0.062)),0.035); d=smin(d,cap(P,(0,0.115,0.095),(0,0.160,0.128),0.042,0.033),0.025); d=smin(d,chain(Q,[(0.036,0.05,0.07),(0.038,0.020,0.10),(0.030,0.017,0.172)],[0.024,0.018,0.0145]),0.012); d=smin(d,cap(Q,(0.066,0.016,-0.10),(0.062,0.014,-0.028),0.016,0.013),0.012)
    d=smin(d,chain(P,[(0.02,0.05,-0.165),(0.075,0.020,-0.175),(0.115,0.017,-0.10),(0.112,0.016,-0.005),(0.082,0.016,0.075)],[0.019,0.0165,0.0155,0.0150,0.0125]),0.012); d=smin(d,cat_head(P,(0,0.185,0.150)),0.014); return np.maximum(d,0.003-P[...,1])
def cat_sit(P):
    x=np.abs(P[...,0]); Q=np.stack([x,P[...,1],P[...,2]],-1); d=ell(P,(0,0.090,-0.055),(0.070,0.088,0.088)); d=smin(d,ell(Q,(0.046,0.062,-0.035),(0.036,0.060,0.066)),0.028); d=smin(d,ell(P,(0,0.165,-0.012),(0.052,0.092,0.058),-0.25),0.045); d=smin(d,cap(P,(0,0.225,0.012),(0,0.270,0.030),0.042,0.033),0.03); d=smin(d,chain(Q,[(0.026,0.165,0.022),(0.027,0.085,0.040),(0.026,0.018,0.044),(0.026,0.014,0.062)],[0.027,0.0165,0.0135,0.0145]),0.014); d=smin(d,cap(Q,(0.055,0.016,-0.02),(0.050,0.0145,0.045),0.016,0.0145),0.012)
    d=smin(d,chain(P,[(0.02,0.03,-0.135),(0.085,0.018,-0.115),(0.105,0.016,-0.04),(0.085,0.016,0.030)],[0.019,0.0160,0.0150,0.0125]),0.012); d=smin(d,cat_head(P,(0,0.300,0.050)),0.014); return np.maximum(d,0.003-P[...,1])
for nm,f,ho,hi in(('cat_lie',cat_lie,(0,0.185,0.150),(0.14,0.27,0.22)),('cat_sit',cat_sit,(0,0.300,0.050),(0.13,0.385,0.13))):
    V,N,F=nets(f,(-0.10,-0.004,-0.21),hi,0.0060); add(nm,*join([(V,N,F,tabby(V,N,ho,'#6f604a','#241c14','#c2b295'))]+eyes(ho,(0.0188,0.0048,0.0362),0.0093,(0.30,0.03,1),'#b9a53c',slit=2.1,pr=0.40)))

# ---------- hare and fox ----------
def hare(P):
    x=np.abs(P[...,0]); Q=np.stack([x,P[...,1],P[...,2]],-1); d=ell(P,(0,0.15,-0.06),(0.075,0.092,0.17),0.12); d=smin(d,ell(Q,(0.045,0.12,-0.14),(0.045,0.085,0.085)),0.03); d=smin(d,cap(P,(0,0.19,0.07),(0,0.255,0.125),0.05,0.034),0.03); d=smin(d,ell(P,(0,0.275,0.155),(0.032,0.036,0.055),0.25),0.02); d=smin(d,cap(Q,(0.012,0.300,0.125),(0.035,0.43,0.060),0.014,0.009),0.01); d=np.minimum(d,ell(Q,(0.027,0.288,0.168),(0.007,0.009,0.009)))
    d=smin(d,chain(Q,[(0.032,0.14,0.05),(0.034,0.06,0.075),(0.033,0.012,0.10)],[0.026,0.015,0.012]),0.014); d=smin(d,cap(Q,(0.052,0.02,-0.20),(0.048,0.014,-0.055),0.019,0.014),0.016); return smin(d,ell(P,(0,0.16,-0.245),(0.024,0.032,0.028)),0.012)
def fox(P):
    x=np.abs(P[...,0]); Q=np.stack([x,P[...,1],P[...,2]],-1); d=ell(P,(0,0.265,-0.02),(0.075,0.088,0.23)); d=smin(d,ell(P,(0,0.27,0.13),(0.072,0.095,0.10)),0.04); d=smin(d,cap(P,(0,0.30,0.18),(0,0.36,0.25),0.058,0.042),0.03); d=smin(d,ell(P,(0,0.375,0.285),(0.048,0.043,0.052)),0.02); d=smin(d,cap(P,(0,0.360,0.315),(0,0.350,0.385),0.024,0.011),0.018); d=smin(d,cap(Q,(0.028,0.405,0.27),(0.042,0.470,0.262),0.019,0.004),0.01); d=np.minimum(d,ell(Q,(0.024,0.378,0.325),(0.007,0.007,0.007)))
    d=smin(d,chain(Q,[(0.045,0.24,0.15),(0.046,0.12,0.14),(0.045,0.015,0.15),(0.045,0.012,0.172)],[0.034,0.018,0.013,0.015]),0.018); d=smin(d,chain(Q,[(0.048,0.24,-0.17),(0.050,0.14,-0.14),(0.050,0.10,-0.205),(0.048,0.014,-0.19),(0.048,0.012,-0.165)],[0.048,0.026,0.016,0.013,0.015]),0.02); return smin(d,chain(P,[(0,0.27,-0.23),(0,0.20,-0.36),(0,0.13,-0.50),(0,0.11,-0.64)],[0.030,0.052,0.056,0.012]),0.03)
V,N,F=nets(hare,(-0.12,-0.006,-0.29),(0.12,0.45,0.23),0.0085); n=noise(V,60); C=mix(hexc('#7d6242'),hexc('#a88a5e'),0.5+0.3*n); C=mix(C,hexc('#4a3826'),sm(0.4,1,N[:,1])*0.4); C=mix(C,hexc('#d8cbb0'),sm(0.35,0.9,-N[:,1])*0.8); C[(V[:,2]<-0.235)&(V[:,1]<0.17)]=hexc('#e8dfcc'); C[(V[:,1]>0.405)]=hexc('#1c140e'); C[np.hypot(V[:,1]-0.288,V[:,2]-0.168)<0.0105]=hexc('#120a06'); add('hare',*join([(V,N,F,C)]+eyes((0,0,0),(0.0255,0.288,0.168),0.0092,(1,0.05,0.25),'#6a4a22',pr=0.6)))
V,N,F=nets(fox,(-0.12,-0.006,-0.67),(0.12,0.49,0.41),0.0105); n=noise(V,45); C=mix(hexc('#9a5228'),hexc('#bd7c44'),0.45+0.3*n); C=mix(C,hexc('#6e4a34'),sm(0.5,1,N[:,1])*0.35); under=((V[:,1]<0.345)&(V[:,2]>0.19)&(N[:,2]+(-N[:,1])>0.35)); C[under]=hexc('#e2d8c4')*0.9; C=mix(C,hexc('#ddd0b8'),sm(0.5,0.95,-N[:,1])*(V[:,1]>0.15)*0.8); C=mix(C,hexc('#1e1510'),sm(0.15,0.08,V[:,1])*(V[:,2]>-0.24)); C[V[:,2]<-0.555]=hexc('#e6dcc8'); C[(V[:,1]>0.43)&(N[:,2]<0.2)]=hexc('#1e1510'); C[(V[:,2]>0.386)]=hexc('#0c0806'); C[np.hypot(V[:,1]-0.378,V[:,2]-0.325)<0.009]=hexc('#1a0e06'); add('fox',*join([(V,N,F,C)]+eyes((0,0,0),(0.0225,0.378,0.3245),0.0085,(0.75,0.05,0.8),'#a8762a',slit=1.7)))

# ---------- the golden eagle ----------
BR,DK,GOLD,GREY=map(hexc,('#4a3320','#22170e','#b07a36','#6a5a48'))
def feather(root,direc,up,L,w,cam=0.03,c0=BR,c1=DK,bar=0,n=7,tip=0.5):
    d=np.array(direc,float); d/=np.linalg.norm(d); u=np.array(up,float); s=np.cross(d,u); s/=np.linalg.norm(s); u=np.cross(s,d); t=np.linspace(0,1,n); wd=w*np.clip(np.minimum(0.55+1.2*t,1)*np.sqrt(np.clip(1-((t-tip)/(1-tip)).clip(0)**2.6,0.012,1)),0.06*0+0.02,1); P=[];C=[];N=[]
    for i,a in enumerate(t):
        mid=np.array(root)+d*L*a-u*cam*L*a*a
        for k,e in enumerate((-1.0,-0.02,0.02,0.75)):
            P.append(mid+s*wd[i]*e*0.5-u*abs(e)*0.05*wd[i]+(u*0.0015 if k in(1,2) else 0)); c=c0*(1-a)+c1*a; c=c*(0.55 if k in(1,2) else 1+0.18*rng.standard_normal()*0.5)
            if bar and (int(a*n*1.0)%2): c=c*0.62
            C.append(c); N.append(u+s*e*0.25)
    F=[]
    for i in range(n-1):
        for k in range(3): a=i*4+k; F+=[(a,a+1,a+5),(a,a+5,a+4)]
    N=np.array(N); return np.array(P),N/np.linalg.norm(N,axis=1,keepdims=True),np.array(F),np.array(C)
def ehead(P,o):
    x=np.abs(P[...,0]); Q=np.stack([x,P[...,1]-o[1],P[...,2]-o[2]],-1); d=ell(Q,(0,0,0),(0.044,0.045,0.062)); d=smin(d,ell(Q,(0,0.012,0.028),(0.034,0.026,0.04)),0.015); d=smin(d,cap(Q,(0.012,0.022,0.030),(0.030,0.018,0.014),0.010,0.010),0.008)
    d=np.minimum(d,ell(Q,(0.0275,0.0085,0.030),(0.010,0.010,0.010))); beak=chain(Q,[(0,0.004,0.048),(0,0.002,0.078),(0,-0.012,0.096),(0,-0.034,0.100)],[0.0195,0.0165,0.0105,0.002],0.006); return smin(d,beak,0.006)
def ehcol(V,N,o):
    Q=V-np.array(o); x=np.abs(Q[:,0]); C=mix(GOLD*0.62,GOLD*1.1,0.5+0.8*noise(V,70)); C=mix(C,BR,sm(0.01,-0.035,Q[:,1])*0.75); C=mix(C,BR,sm(0.0,0.04,Q[:,2])*0.5); b=(Q[:,2]>0.056)&(x<0.022); C[b]=mix(hexc('#d8a628'),hexc('#1c1a1c'),sm(0.068,0.078,Q[:,2]))[b]; e=np.sqrt((Q[:,1]-0.0085)**2+(Q[:,2]-0.030)**2); C[(e<0.0135)&(x>0.022)]=hexc('#1a110a'); return C
def body_f(P):
    d=ell(P,(0,0,-0.02),(0.105,0.10,0.245),0.05); d=smin(d,ell(P,(0,-0.012,0.10),(0.098,0.095,0.12)),0.05); d=smin(d,cap(P,(0,0.03,0.17),(0,0.052,0.275),0.066,0.042),0.05); d=smin(d,ell(P,(0,0.0,-0.27),(0.06,0.04,0.12)),0.05); x=np.abs(P[...,0]); Q=np.stack([x,P[...,1],P[...,2]],-1); d=smin(d,cap(Q,(0.05,-0.07,-0.06),(0.052,-0.10,-0.16),0.036,0.018),0.03); return smin(d,ehead(P,(0,0.066,0.315)),0.02)
def featherscale(V,N,C,s=1.0,amp=0.38): 
    a=np.sin(V[:,2]*95*s+np.round(V[:,0]*60*s)*2.1); return C*(1+amp*a*(0.6+0.4*noise(V,50)))[:,None]
V,N,F=nets(body_f,(-0.14,-0.16,-0.42),(0.14,0.14,0.44),0.0095); C=mix(BR,DK,0.4+0.5*noise(V,22)); C=mix(C,GOLD*0.8,sm(0.12,0.24,V[:,2])*sm(-0.03,0.06,V[:,1])); C=featherscale(V,N,C); C=mix(C,BR*1.5,sm(-0.04,-0.12,V[:,1])*0.6); hm=V[:,2]>0.262; C[hm]=ehcol(V,N,(0,0.066,0.315))[hm]
EY=dict(c=(0.0300,0.0085,0.030),r=0.0098,look=(1,0.02,0.42),iris='#c07a22',pr=0.45); L=[(V,N,F,C)]+eyes((0,0.066,0.315),**EY)
for i in range(9):
    a=(i-4)/4; L.append(feather((a*0.035,0.002-abs(a)*0.012,-0.30),(a*0.36,0,-1),(0,1,0),0.36-0.03*abs(a),0.085,0.02,GREY*1.1,DK*0.8,1,9,0.72))
def foot(x,y,z,k=1):
    r=[]; f=lambda P:chain(P,[(x,y+0.03,z),(x,y-0.02,z+0.01)],[0.013*k,0.012*k]); 
    def g(P):
        d=f(P)
        for q in((-0.025,0.05),(0,0.062),(0.025,0.05),(0,-0.045)): d=smin(d,chain(P,[(x,y-0.02,z+0.01),(x+q[0]*0.7*k,y-0.026*k,z+0.01+q[1]*0.7*k),(x+q[0]*k,y-0.040*k,z+0.01+q[1]*k)],[0.0095*k,0.0085*k,0.0025*k],0.004),0.005)
        return d
    V,N,F=nets(g,(x-0.05*k,y-0.055*k,z-0.06*k),(x+0.05*k,y+0.05*k,z+0.09*k),0.0062); C=np.tile(hexc('#c79a34'),(len(V),1)); C[V[:,1]<y-0.033*k]=hexc('#141012'); return V,N,F,C
for s in(-1,1): L.append(foot(s*0.052,-0.115,-0.185,0.9))
add('eagle_body',*join(L))
# wings: root at the shoulder, x outward (left wing is mirrored in the game)
def wing_in(P): return smin(cap(P*np.array([1,1.5,1]),(0,0,0.03),(0.30,0.0,0.085),0.062,0.042),cap(P*np.array([1,1.5,1]),(0.30,0,0.085),(0.58,0,0.03),0.042,0.030),0.05)
V,N,F=nets(wing_in,(-0.09,-0.06,-0.06),(0.64,0.06,0.16),0.0115); C=mix(BR,GOLD*0.75,0.25+0.4*noise(V,20)); C=featherscale(V,N,C,0.8); L=[(V,N,F,C)]
for i in range(11): x=0.02+i*0.052; L.append(feather((x,-0.004,0.03+0.05*np.sin(x*5)),(0.05+0.02*i,-0.03,-1),(0,1,0),0.44-0.006*i,0.088,0.05,GREY*0.8,DK,1,8,0.75))
for r in range(3):
    for i in range(12): x=0.0+i*0.05; L.append(feather((x,0.026-r*0.006,0.055-r*0.055+0.045*np.sin(x*5)),(0.12,-0.04,-1),(0,1,0),0.16+0.02*r,0.075,0.09,[GOLD*0.75,BR*1.35,BR][r],[BR*1.2,BR,DK*1.3][r],0,5,0.55))
add('eagle_wing_in',*join(L))
def wing_out(P): return cap(P*np.array([1,1.6,1]),(0,0,0.03),(0.24,0,-0.01),0.031,0.014)
V,N,F=nets(wing_out,(-0.05,-0.04,-0.05),(0.29,0.04,0.09),0.0105); L=[(V,N,F,featherscale(V,N,mix(BR,DK,0.4+0.4*noise(V,22)),0.8))]
for i in range(10):
    a=i/9; ang=np.radians(82-88*a); x=0.015+0.225*a; L.append(feather((x,0.004*a,0.022-0.03*a),(np.cos(ang),0.05*a,-np.sin(ang)),(0,1,0),0.40+0.13*np.sin(np.pi*min(1,a*1.15)*0.62)-0.05*(a>0.95),0.076-0.016*a,-0.10*a+0.03,GREY*0.75,DK*0.75,0,9,0.62))
for r in range(2):
    for i in range(6): a=i/5; ang=np.radians(80-70*a); L.append(feather((0.01+0.2*a,0.016-r*0.006,0.045-0.05*a-r*0.03),(np.cos(ang),-0.03,-np.sin(ang)),(0,1,0),0.15+0.03*r,0.06,0.08,[BR*1.25,BR][r],[BR,DK*1.2][r],0,5,0.55))
add('eagle_wing_out',*join(L))
# perched: upright, folded wings, standing on y=0
def per(P):
    x=np.abs(P[...,0]); Q=np.stack([x,P[...,1],P[...,2]],-1); d=ell(P,(0,0.225,-0.005),(0.098,0.185,0.102),-0.22); d=smin(d,ell(P,(0,0.31,0.035),(0.092,0.115,0.085)),0.05); d=smin(d,cap(P,(0,0.38,0.035),(0,0.465,0.045),0.062,0.043),0.05); d=smin(d,cap(Q,(0.045,0.14,0.02),(0.045,0.045,0.02),0.045,0.021),0.03); return smin(d,ehead(P,(0,0.495,0.062)),0.02)
V,N,F=nets(per,(-0.14,0.0,-0.16),(0.14,0.56,0.19),0.0095); C=mix(BR,DK,0.35+0.5*noise(V,22)); C=mix(C,GOLD*0.8,sm(0.33,0.44,V[:,1])*sm(0.05,-0.03,V[:,2])); C=C*(1+0.32*np.sin(V[:,1]*100+np.round(V[:,0]*55)*2.2))[:,None]; hm=V[:,1]>0.455; C[hm]=ehcol(V,N,(0,0.495,0.062))[hm]; L=[(V,N,F,C)]+eyes((0,0.495,0.062),**EY)
for s in(-1,1):
    f=lambda P,s=s: smin(ell(P,(s*0.083,0.275,-0.015),(0.036,0.165,0.092),-0.26),cap(P,(s*0.050,0.385,0.030),(s*0.088,0.330,0.035),0.040,0.036),0.05); V,N,F=nets(f,(s*0.075-0.075,0.07,-0.17),(s*0.075+0.075,0.46,0.11),0.0105); L.append((V,N,F,mix(BR,GOLD*0.62,0.25+0.35*noise(V,24))*(1+0.35*np.sin(V[:,1]*85+np.round(V[:,2]*55)*2))[:,None]))
    for r in range(3):
        for i in range(6): a=i/5; L.append(feather((s*(0.112-0.012*a+0.004*r),0.375-0.075*r-0.02*a,0.060-0.125*a-0.02*r),(-s*0.02,-1,-0.36),(s,0.12,-0.1),0.125,0.062,0.06,[GOLD*0.62,BR*1.3,BR*1.1][r],[BR*1.2,BR,DK*1.3][r],0,5,0.55))
    for i in range(8): a=i/7; L.append(feather((s*(0.112-0.016*a),0.27-0.05*a,0.03-0.11*a),(-s*0.14,-1,-0.42-0.12*a),(s,0.1,-0.15),0.33-0.01*i,0.062,0.03,BR*0.9,DK*0.8,0,8,0.7))
    L.append(foot(s*0.045,0.04,0.02,1.0))
for i in range(7): a=(i-3)/3; L.append(feather((a*0.03,0.13,-0.085),(a*0.10,-1,-0.42),(0,0.35,-1),0.33,0.07,0.0,GREY,DK*0.8,1,8,0.72))
add('eagle_perched',*join(L))

def write(path):
    bin_=b''; views=[]; acc=[]; meshes=[]; nodes=[]
    def put(a,target,ct,ty,norm=False,mm=False):
        nonlocal bin_
        bin_+=b'\0'*(-len(bin_)%4); views.append(dict(buffer=0,byteOffset=len(bin_),byteLength=a.nbytes,target=target)); d=dict(bufferView=len(views)-1,componentType=ct,count=len(a) if a.ndim>1 else a.size,type=ty)
        if norm: d['normalized']=True
        if mm: d['min']=a.min(0).tolist(); d['max']=a.max(0).tolist()
        bin_+=a.tobytes(); acc.append(d); return len(acc)-1
    for n,(V,N,F,C) in PARTS.items():
        assert len(V)<65536; at=dict(POSITION=put(V,34962,5126,'VEC3',mm=True),NORMAL=put(np.c_[np.round(N*127),np.zeros(len(N))].astype('i1'),34962,5120,'VEC3',True),COLOR_0=put(C,34962,5121,'VEC4',True)); views[acc[at['NORMAL']]['bufferView']]['byteStride']=4
        meshes.append(dict(name=n,primitives=[dict(attributes=at,indices=put(F.reshape(-1),34963,5123,'SCALAR'))])); nodes.append(dict(name=n,mesh=len(meshes)-1)); print(n,len(V),'points',len(F),'triangles')
    bin_+=b'\0'*(-len(bin_)%4); J=json.dumps(dict(asset=dict(version='2.0',generator='fauna.py'),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=meshes,accessors=acc,bufferViews=views,buffers=[dict(byteLength=len(bin_))]),separators=(',',':')).encode(); J+=b' '*(-len(J)%4)
    open(path,'wb').write(struct.pack('<III',0x46546C67,2,28+len(J)+len(bin_))+struct.pack('<II',len(J),0x4E4F534A)+J+struct.pack('<II',len(bin_),0x004E4942)+bin_)
write(sys.argv[1])
