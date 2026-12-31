"""Beasts and birds that can be hunted: wild boar, saiga, great bustard, grey partridge. The same distance fields and feathers as in fauna.py.
   python3 tools/look/wild.py models/wild.glb     (numpy only)   z forward, y up, metres
   The beasts are one skin with the weights of eleven bones, near and far; of the birds every part stands at its own joint, so the game only turns the nodes."""
import os, re, sys
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fauna.py')).read()
exec(src[src.index('import json'):src.index('# ---------- the cat')])
i=src.index('BR,DK,GOLD,GREY='); exec(src[i:src.index('def ehead')]); i=src.index('def featherscale'); exec(src[i:src.index('V,N,F=nets(body_f')])
AT={}
def part(name,at,*L): add(name,*join(list(L))); AT[name]=at
def skin(f,lo,hi,h,col): V,N,F=nets(f,lo,hi,h); return V,N,F,np.clip(col(V,N),0,1)
def sx(P): return np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1)
E=lambda P,L,k: (lambda d: d)(__import__('functools').reduce(lambda a,b: smin(a,b,k),L))

# ---------- the four-legged beasts are one skin over a skeleton: nothing shows at the joints ----------
# bones: 0 trunk, 1 neck, 2 skull, then for x>0 and x<0: 3/7 fore upper, 4/8 fore lower, 5/9 hind upper, 6/10 hind lower. The colour is half of
# the real one (the shader doubles it), its fourth number is the length of the hair; 0.04 and less is bare skin with its own colour
JOINT={}; RIG={}
def one(d,*r):
    for q,k in r: d=smin(d,q,k)
    return d
def weights(V,J,trunk,fore,hind,nk,s=0.016):
    Q=sx(V); W=np.zeros((len(V),11)); T_=trunk(V); D_=[fore(Q),hind(Q)]; y=V[:,1]; left=np.zeros(len(V))
    for i,(f,a,b,top) in enumerate(((fore,3,4,J['fu'][1]),(hind,5,6,J['hu'][1]))):
        l=1/(1+np.exp(np.clip((D_[i]-np.minimum(T_,D_[1-i]))/s,-30,30))); l=l*sm(top+0.17,top+0.02,y); l=l*(1-left); left=left+l; jy=J['fl' if i==0 else 'hl'][1]; t=sm(jy+0.022,jy-0.022,y); sd=np.where(V[:,0]>=0,0,4)
        for o in(0,4): m=(sd==o); W[m,a+o]=(l*(1-t))[m]; W[m,b+o]=(l*t)[m]
    a=np.array(J['nk'],float); b=np.array(J['sk'],float); d=(b-a)/np.linalg.norm(b-a); u=(V-a)@d; L=np.linalg.norm(b-a); n=sm(-nk[0],nk[1],u); k=sm(L-nk[2],L+nk[3],u); r=1-left; W[:,0]=r*(1-n); W[:,1]=r*n*(1-k); W[:,2]=r*n*k; return W
def beast(name,J,f,trunk,fore,hind,nk,col,regs,own,body=1.0):
    """regs: (lo,hi,cell,mask) pieces of the same field, fine where it is small; they share one surface, so no seam is seen"""
    JOINT[name]=J
    for suf,k in(('',body),('_lo',2.1)):
        S=[]
        for lo,hi,h,keep in regs:
            V,N,F=nets(f,lo,hi,h*k); m=keep(V,h*k*1.2)[F].any(1); F=F[m]; u,F=np.unique(F,return_inverse=True); F=F.reshape(-1,3); V,N=V[u],N[u]
            ao=np.clip(np.minimum(f(V+N*0.030)/0.030,f(V+N*0.075)/0.075),0,1); C=col(V,N); C[:,:3]*=np.where(C[:,3]>0.05,0.5,1)[:,None]*(0.52+0.48*ao)[:,None]; S.append((V,N,F,C,weights(V,J,trunk,fore,hind,nk)))
        for V,N,F,C in own: w=np.zeros((len(V),11)); w[:,2]=1; S.append((V,N,F,np.c_[C,np.full(len(C),0.012)],w))
        V,N,F,C=join([q[:4] for q in S]); W=np.concatenate([q[4] for q in S]); add(name+suf,V,N,F,C[:,:3]); PARTS[name+suf][3][:,3]=np.round(np.clip(C[:,3],0,1)*255); AT[name+suf]=(0,0,0)
        o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w/=w.sum(1,keepdims=True); w=np.round(w*255).astype(int); w[:,0]+=255-w.sum(1); RIG[name+suf]=(np.where(w>0,o,0).astype('u1'),w.astype('u1'))
def foot(Q,x,y,z,r):
    """a cloven hoof under the pastern, dew claws behind"""
    d=one(cap(Q,(x+0.011,y+0.034,z+0.002),(x+0.013,y+0.010,z+0.024),r*0.74,r*0.62),(cap(Q,(x-0.011,y+0.034,z+0.002),(x-0.013,y+0.010,z+0.024),r*0.74,r*0.62),0.003)); return smin(np.maximum(d,y-Q[...,1]),ell(Q,(x,y+0.070,z-0.036),(r*0.75,0.012,0.009)),0.006)

# ---------- the wild boar: high in the shoulder, narrow, a long wedge of a head, bristles along the spine ----------
B0,B1,B2=map(hexc,('#3b3027','#6a5945','#15110e'))
BJ=dict(nk=(0,0.645,0.36),sk=(0,0.655,0.50),fu=(0.105,0.46,0.24),fl=(0.105,0.245,0.24),hu=(0.100,0.50,-0.36),hl=(0.100,0.255,-0.435)); BH=np.array([0,0.645,0.43])
def btrunk(P):
    Q=sx(P); return one(ell(P,(0,0.565,-0.05),(0.165,0.205,0.46)),(ell(P,(0,0.605,0.18),(0.172,0.250,0.25)),0.08),(ell(Q,(0.050,0.575,-0.37),(0.100,0.185,0.16)),0.07),(cap(P,(0,0.815,0.15),(0,0.700,-0.38),0.044,0.036),0.07),(ell(P,(0,0.47,0.24),(0.095,0.10,0.14)),0.06))
def bfore(Q): return one(cap(Q,(0.112,0.60,0.20),(0.112,0.455,0.205),0.088,0.066),(cap(Q,(0.108,0.44,0.205),(0.105,0.262,0.245),0.056,0.031),0.035),(ell(Q,(0.105,0.245,0.247),(0.030,0.034,0.031)),0.012),(cap(Q,(0.105,0.225,0.243),(0.105,0.115,0.240),0.024,0.022),0.012),(ell(Q,(0.105,0.088,0.238),(0.027,0.026,0.028)),0.012),(cap(Q,(0.105,0.080,0.240),(0.105,0.045,0.252),0.022,0.021),0.008),(foot(Q,0.105,0.0,0.252,0.026),0.010))
def bhind(Q): return one(cap(Q,(0.092,0.60,-0.36),(0.108,0.455,-0.315),0.110,0.082),(cap(Q,(0.108,0.44,-0.315),(0.102,0.275,-0.425),0.066,0.029),0.045),(cap(Q,(0.100,0.300,-0.452),(0.100,0.250,-0.440),0.018,0.029),0.018),(cap(Q,(0.100,0.235,-0.432),(0.100,0.115,-0.410),0.024,0.022),0.012),(ell(Q,(0.100,0.088,-0.407),(0.027,0.026,0.028)),0.012),(cap(Q,(0.100,0.080,-0.404),(0.100,0.045,-0.392),0.022,0.021),0.008),(foot(Q,0.100,0.0,-0.392,0.026),0.010))
def bskull(P):
    P=P-BH; Q=sx(P); d=one(ell(P,(0,0.020,0.05),(0.112,0.148,0.165)),(cap(P,(0,0.000,0.14),(0,-0.140,0.415),0.086,0.046),0.05),(ell(Q,(0.060,-0.080,0.115),(0.050,0.068,0.095)),0.035),(cap(P,(0,-0.128,0.18),(0,-0.200,0.365),0.054,0.026),0.018),(ell(Q,(0.066,0.050,0.150),(0.030,0.024,0.042)),0.022),(cap(P,(0,-0.150,0.420),(0,-0.162,0.446),0.0455,0.0465),0.006))
    d=-one(-d,(cap(Q,(0.0175,-0.162,0.505),(0.0185,-0.156,0.470),0.0105,0.007),0.004),(ell(Q,(0.083,0.034,0.165),(0.020,0.0125,0.0165)),0.005),(cap(Q,(0.052,-0.158,0.400),(0.070,-0.145,0.22),0.0035,0.0025),0.006))
    ear=np.maximum(chain(Q,[(0.072,0.105,0.030),(0.112,0.175,0.018),(0.128,0.238,-0.008)],[0.036,0.034,0.008],0.02),-chain(Q,[(0.088,0.112,0.074),(0.124,0.178,0.056),(0.136,0.236,0.018)],[0.030,0.028,0.006],0.02)); return smin(d,ear,0.016)
def boar(P):
    Q=sx(P); return one(btrunk(P),(cap(P,(0,0.625,0.30),(0,0.635,0.45),0.172,0.135),0.07),(bskull(P),0.035),(bfore(Q),0.032),(bhind(Q),0.036),(chain(P,[(0,0.655,-0.50),(0,0.55,-0.560),(0.012,0.42,-0.560),(0.015,0.37,-0.550)],[0.021,0.0165,0.0155,0.0175],0.01),0.02))
def bcol(V,N):
    y,z=V[:,1],V[:,2]; x=np.abs(V[:,0]); n=noise(V,34); C=mix(B0,B1,0.45+0.18*n+0.22*noise(V,9)); C=mix(C,B1*1.35,sm(0.1,0.8,-N[:,1])*0.35); C=mix(C,B2,sm(0.10,0.02,x)*sm(0.62,0.80,y)*0.65); C=mix(C,B2,sm(0.42,0.20,y)*0.85); h=0.55+0.45*sm(0.09,0.01,x)*sm(0.66,0.80,y); h=h*(0.45+0.55*sm(0.20,0.45,y)); q=V-BH
    front=sm(0.08,0.36,q[:,2]); C=mix(C,B2*1.3,front*0.55); C=mix(C,B1*1.5,np.exp(-((q[:,1]+0.09)/0.035)**2-((q[:,2]-0.20)/0.06)**2)*0.55); h=h*(1-0.72*front); D=np.c_[C,h]
    def bare(m,c): D[m,:3]=hexc(c); D[m,3]=0.012 if c=='#0c0706' else 0.035
    bare((q[:,2]>0.462)&(N[:,2]>0.25),'#4f3a35'); bare((np.hypot(x-0.0180,q[:,1]+0.160)<0.0125)&(q[:,2]>0.45),'#0c0706'); bare(y<0.042,'#1a1512'); bare((np.hypot((q[:,1]-0.036)/0.8,q[:,2]-0.165)<0.0150)&(x>0.05),'#120c09'); return D
def tusk(P): return chain(sx(P-BH),[(0.040,-0.176,0.335),(0.062,-0.155,0.360),(0.070,-0.108,0.352)],[0.0095,0.0080,0.0015],0.004)
allow=lambda V,e: np.ones(len(V),bool); LEGY=0.30; bh_=lambda V: (V-np.array([0,0.66,0.47]))@np.array([0,-0.25,0.97])
beast('boar',BJ,boar,btrunk,bfore,bhind,(0.10,0.10,0.06,0.07),bcol,[((-0.26,0.22,-0.64),(0.26,0.94,0.62),0.0135,lambda V,e:(V[:,1]>LEGY-e)&(bh_(V)<e)),((-0.20,0.36,0.40),(0.20,0.94,0.96),0.0078,lambda V,e:bh_(V)>-e),((-0.17,-0.01,-0.50),(0.17,0.32,0.31),0.0085,lambda V,e:V[:,1]<LEGY+e)],[skin(tusk,(-0.085,0.45,0.75),(0.085,0.56,0.81),0.0055,lambda V,N:np.tile(hexc('#d9cba6'),(len(V),1))),*[ball((s*0.0815,0.679,0.594),0.0135,(s*0.9,0.1,0.5),'#2a1810',pr=0.5) for s in(-1,1)]])

# ---------- the saiga: sandy, thin legs, a swollen nose that hangs over the mouth; the buck has ringed horns like amber ----------
S0,S1,SW=map(hexc,('#84694a','#a48a66','#d3cab8'))
SJ=dict(nk=(0,0.705,0.29),sk=(0,0.865,0.465),fu=(0.066,0.55,0.225),fl=(0.066,0.315,0.230),hu=(0.062,0.605,-0.27),hl=(0.062,0.320,-0.345)); SC=np.array([0,0.905,0.545]); S0C=np.array([0,0.22,0.20]); SK=1.17; sq=lambda P:(P-SC)/SK+S0C
def strunk(P):
    Q=sx(P); return one(ell(P,(0,0.622,0.07),(0.099,0.150,0.25)),(ell(P,(0,0.600,-0.10),(0.110,0.122,0.21)),0.05),(ell(Q,(0.036,0.655,-0.285),(0.068,0.118,0.125)),0.05),(cap(P,(0,0.752,0.17),(0,0.738,-0.27),0.030,0.030),0.05),(ell(P,(0,0.565,0.245),(0.060,0.085,0.085)),0.05))
def sfore(Q): return one(cap(Q,(0.070,0.665,0.165),(0.074,0.545,0.235),0.052,0.046),(cap(Q,(0.074,0.545,0.232),(0.071,0.480,0.185),0.046,0.036),0.03),(cap(Q,(0.070,0.470,0.190),(0.066,0.335,0.226),0.034,0.0180),0.025),(ell(Q,(0.066,0.315,0.231),(0.0195,0.027,0.0205)),0.010),(cap(Q,(0.066,0.290,0.229),(0.066,0.120,0.229),0.0145,0.0122),0.008),(ell(Q,(0.066,0.094,0.227),(0.0165,0.018,0.0175)),0.008),(cap(Q,(0.066,0.085,0.230),(0.066,0.045,0.244),0.0138,0.0145),0.006),(foot(Q,0.066,0.0,0.244,0.020),0.008))
def shind(Q): return one(cap(Q,(0.055,0.660,-0.285),(0.076,0.510,-0.225),0.080,0.054),(cap(Q,(0.074,0.505,-0.228),(0.063,0.352,-0.332),0.050,0.0185),0.040),(cap(Q,(0.062,0.362,-0.366),(0.062,0.318,-0.352),0.0105,0.0185),0.014),(cap(Q,(0.062,0.345,-0.350),(0.066,0.450,-0.290),0.008,0.016),0.014),(cap(Q,(0.062,0.300,-0.343),(0.062,0.120,-0.324),0.0150,0.0125),0.010),(ell(Q,(0.062,0.094,-0.322),(0.0165,0.018,0.0175)),0.008),(cap(Q,(0.062,0.085,-0.319),(0.062,0.045,-0.305),0.0138,0.0145),0.006),(foot(Q,0.062,0.0,-0.305,0.020),0.008))
def sskull(P):
    P=sq(P); Q=sx(P); d=one(ell(P,(0,0.250,0.185),(0.045,0.052,0.068)),(cap(P,(0,0.246,0.235),(0,0.218,0.308),0.036,0.0415),0.022),(cap(P,(0,0.214,0.312),(0,0.160,0.347),0.0410,0.0340),0.020),(cap(P,(0,0.190,0.215),(0,0.140,0.298),0.033,0.0175),0.016),(ell(Q,(0.022,0.212,0.195),(0.024,0.040,0.042)),0.016),(ell(Q,(0.033,0.268,0.225),(0.017,0.0165,0.026)),0.012))
    w=0.0011*np.sin((P[...,2]*0.75-P[...,1]*0.66)*520)*np.exp(-((P[...,2]-0.285)/0.035)**2)*sm(0.170,0.205,P[...,1]); d=d-w
    d=-one(-d,(cap(Q,(0.0155,0.128,0.385),(0.0145,0.158,0.355),0.0125,0.0095),0.004),(ell(Q,(0.0440,0.2645,0.2330),(0.012,0.0105,0.0135)),0.004),(cap(Q,(0.008,0.140,0.322),(0.031,0.160,0.255),0.0050,0.0040),0.007))
    ear=np.maximum(chain(Q,[(0.036,0.280,0.155),(0.068,0.312,0.140),(0.094,0.328,0.128)],[0.0170,0.0215,0.0090],0.012),-chain(Q,[(0.046,0.288,0.176),(0.076,0.318,0.162),(0.098,0.332,0.146)],[0.0130,0.0170,0.0060],0.012)); return smin(d,ear,0.010)*SK
def saiga(P):
    Q=sx(P); nk=one(cap(P*np.array([1.12,1,1]),(0,0.655,0.235),(0,0.785,0.385),0.100,0.074),(cap(P,(0,0.785,0.385),(0,0.905,0.485),0.070,0.055),0.03)); tail=chain(P,[(0,0.725,-0.385),(0,0.680,-0.420),(0,0.635,-0.425)],[0.018,0.015,0.012],0.01)
    return one(strunk(P),(nk,0.050),(sskull(P),0.024),(sfore(Q),0.026),(shind(Q),0.030),(tail,0.015))
def scol(V,N):
    y,z=V[:,1],V[:,2]; x=np.abs(V[:,0]); n=noise(V,30); C=mix(S0,S1,0.55+0.25*n+0.20*noise(V,8)); C=mix(C,S0*0.80,sm(0.07,0.0,x)*sm(0.70,0.76,y)*0.45); tr=sm(0.020,0.004,strunk(V)); low=sm(0.575,0.500,y+0.02*n)*sm(0.36,0.46,y)*tr; C=mix(C,SW,low*sm(0.35,-0.25,N[:,1])*0.95);  C=mix(C,SW,sm(-0.365,-0.40,z)*sm(0.085,0.03,x)*sm(0.76,0.68,y)*0.9); inn=sm(-0.15,-0.75,N[:,0]*np.sign(V[:,0]))*sm(0.60,0.50,y); C=mix(C,SW,inn*0.75)
    h=0.55+0.25*low; h=h*(0.30+0.70*sm(0.30,0.52,y)); q=sq(V); hd=sm(0.14,0.24,q[:,2]*0.7+q[:,1]*0.5); C=mix(C,SW,sm(0.115,0.045,q[:,1]-0.28*q[:,2])*sm(0.0,0.10,q[:,2])*0.75); C=mix(C,S0*0.62,sm(0.255,0.30,q[:,2])*sm(0.170,0.215,q[:,1])*0.50); h=np.where(q[:,2]>0.10,h*(1-0.75*hd),h); D=np.c_[C,h]
    def bare(m,c,a=0.035): D[m,:3]=hexc(c); D[m,3]=a
    bare((np.hypot(x-0.0150,(q[:,1]-0.140)*0.8)<0.0145)&(q[:,2]>0.348)&(N[:,2]>-0.2)&(q[:,1]<0.155),'#1c1210',0.03); bare(y<0.036,'#1f1914'); bare((np.hypot(q[:,1]-0.2645,(q[:,2]-0.233)*0.8)<0.0135)&(x>0.030),'#1c130d'); return D
sh_=lambda V: (V-np.array([0,0.845,0.445]))@np.array([0,0.55,0.83])
beast('saiga',SJ,saiga,strunk,sfore,shind,(0.10,0.11,0.06,0.05),scol,[((-0.16,0.34,-0.46),(0.16,0.98,0.55),0.0110,lambda V,e:(V[:,1]>0.39-e)&(sh_(V)<e)),((-0.15,0.72,0.38),(0.15,1.10,0.80),0.0064,lambda V,e:sh_(V)>-e),((-0.11,-0.01,-0.40),(0.11,0.41,0.30),0.0066,lambda V,e:V[:,1]<0.39+e)],[ball(tuple((np.array([s*0.0385,0.2645,0.2330])-S0C)*SK+SC),0.0145,(s,0.05,0.25),'#3a2414',pr=0.5) for s in(-1,1)])
def horns(P):
    Q=sx(sq(P)); L=[(0.022,0.285,0.185),(0.036,0.37,0.160),(0.050,0.44,0.142),(0.052,0.50,0.148),(0.045,0.55,0.168)]; y=Q[...,1]; return chain(Q,L,[0.0135,0.0120,0.0100,0.0075,0.0020],0.01)-0.0016*np.maximum(0,np.sin(y*300))*(y<0.49)
AM,AD=hexc('#c89a58'),hexc('#3c2a1a')
part('saiga_horns',(0,0,0),skin(horns,(-0.09,0.96,0.44),(0.09,1.33,0.58),0.0055,lambda V,N:mix(mix(AM,AM*0.62,0.5+0.5*np.sin(sq(V)[:,1]*300)),AD,sm(0.49,0.55,sq(V)[:,1])*0.8)))

# ---------- birds: the trunk for the ground (wings folded) and for the air (neck out, legs back), a wing in two parts, a leg ----------
def wing(name,span,ch,c_in,c_tip,cover,n_in,n_out,at,tip):
    a=span*0.46; b=span-a
    f=lambda P: smin(cap(P*np.array([1,1.5,1]),(0,0,0.02*span),(a*0.5,0,0.09*span),0.075*span*0.9,0.045*span),cap(P*np.array([1,1.5,1]),(a*0.5,0,0.09*span),(a,0,0.02*span),0.045*span,0.032*span),0.03*span)
    L=[skin(f,(-0.10*span,-0.08*span,-0.10*span),(a+0.05*span,0.08*span,0.18*span),span*0.018,lambda V,N:featherscale(V,N,mix(cover*0.8,cover*1.15,0.5+0.4*noise(V,20/span)),0.6/span))]
    for i in range(n_in): x=a*(0.02+0.96*i/(n_in-1)); L.append(feather((x,-0.004,(0.03+0.06*np.sin(x/a*3))*span),(0.05+0.02*i,-0.03,-1),(0,1,0),ch*rng.uniform(.97,1.03),a/n_in*2.1,0.05,c_in,c_tip,0,7,0.72))
    for r in range(3):
        for i in range(n_in): x=a*i/(n_in-1); L.append(feather((x,0.030*span-r*0.008*span,(0.075-r*0.06+0.05*np.sin(x/a*3))*span),(0.1,-0.04,-1),(0,1,0),ch*(0.36+0.06*r),a/n_in*1.8,0.09,cover*(1.15-0.1*r),cover*0.62,1,6,0.55))
    part(name+'_wi',at,*L); f2=lambda P: cap(P*np.array([1,1.6,1]),(0,0,0.02*span),(b*0.5,0,-0.01),0.032*span,0.014*span); L=[skin(f2,(-0.05*span,-0.05*span,-0.06*span),(b*0.5+0.04*span,0.05*span,0.09*span),span*0.017,lambda V,N:cover*np.ones((len(V),1)))]
    for i in range(n_out):
        q=i/(n_out-1); g=np.radians(82-88*q); x=b*(0.03+0.42*q); L.append(feather((x,0.003*q,(0.02-0.03*q)*span),(np.cos(g),0.05*q,-np.sin(g)),(0,1,0),ch*(0.95+0.28*np.sin(np.pi*q*0.75)),b/n_out*1.55,-0.08*q+0.03,c_in*(1-q)+c_tip*q,tip,0,8,0.6))
    for i in range(n_out): q=i/(n_out-1); g=np.radians(80-70*q); L.append(feather((b*0.42*q,0.018*span,(0.05-0.05*q)*span),(np.cos(g),-0.03,-np.sin(g)),(0,1,0),ch*0.42,b/n_out*1.4,0.08,cover,cover*0.7,1,5,0.55))
    part(name+'_wo',(a,0,0),*L)
def bleg(name,at,up,low,r,col,toe):
    part(name+'_leg',at,skin(lambda P:smin(chain(P,[(0,0.03,0),(0,-up,-0.02)],[r*2.6,r*1.1],0.01),smin(chain(P,[(0,-up,-0.02),(0,-up-low,0.0)],[r,r*0.85],0.004),E(P,[chain(P,[(0,-up-low,0),(q[0]*toe,-up-low-r*0.2,q[1]*toe)],[r*0.9,r*0.5],0.003) for q in((-0.45,0.85),(0,1),(0.45,0.85))],0.004),0.004),0.006),(-toe*0.6-r,-up-low-r*1.5,-0.05-r*2),(toe*0.6+r,0.03+r*3,toe+r*2),r*0.62,lambda V,N:np.where((V[:,1]<-up*0.75)[:,None],hexc('#8a7a58')*(0.8+0.3*noise(V,90))[:,None],col*np.ones((len(V),1)))))
RU,RD,BL,WH,GR=map(hexc,('#86613e','#5f3f25','#1d1512','#ece4d4','#84827d'))
# the bustard cock: the heaviest bird that flies; a grey neck, a rusty barred back, a white belly
def bu_col(o):
    def c(V,N):
        n=noise(V,40); bar=sm(0.1,0.5,np.sin(V[:,2]*120+3*noise(V,22)+np.round(V[:,0]*50)*1.7)); C=mix(RU*(0.85+0.3*n)[:,None],BL,bar*0.75); C=mix(C,WH,sm(0.05,-0.45,N[:,1])); return C
    return c
def neckc(base):
    def c(V,N): C=GR*(0.85+0.2*noise(V,60))[:,None]; return mix(C,RU*0.95,sm(base+0.12,base,V[:,1]))
    return c
def bhd(P,o,s=1.0,L=0.062):
    Q=(P-np.array(o))/s; Q=sx(Q); d=ell(Q,(0,0,0),(0.026,0.029,0.044)); return smin(d,chain(Q,[(0,-0.003,0.036),(0,-0.006,0.036+L*0.6),(0,-0.012,0.036+L)],[0.014,0.009,0.0025],0.006),0.008)*s
def bhc(o,base,bill):
    def c(V,N): C=base*(0.88+0.2*noise(V,60))[:,None]; q=V-np.array(o); C[q[:,2]>0.043]=bill; return C
    return c
def bird_ground(name,k,body,neck,rn,hd,colb,colh,wingc,wingt,tailc,tailt,at_eye,bill,extra=()):
    y,ry,rz,rx=body; f=lambda P: smin(ell(P,(0,y,0),(rx,ry,rz),0.10),chain(P,neck,rn,0.03*k),0.05*k); hi=max(q[1] for q in neck)
    L=[skin(f,(-rx-0.04*k,y-ry-0.04*k,-rz-0.05*k),(rx+0.04*k,hi+0.04*k,max(rz,neck[-1][2])+0.07*k),0.0145*k,colb),skin(lambda P:bhd(P,hd,k),(-0.05*k,hd[1]-0.05*k,hd[2]-0.06*k),(0.05*k,hd[1]+0.05*k,hd[2]+0.12*k),0.0062*k,colh)]+eyes(hd,(0.0215*k,0.006*k,0.016*k),0.0068*k,(1,0.05,0.25),'#5a3414',pr=0.55)
    for s in(-1,1):
        for r in range(4):
            for i in range(7): a=i/6; L.append(feather((s*(rx*(1.02-0.10*a)),y+ry*(0.62-0.30*r-0.10*a),rz*(0.52-0.30*r*0.9-0.42*a*0.6)),(-s*(0.10+0.36*a*(k>0.8)),-0.28+0.50*a*(k>0.8)+0.05*r*(k>0.8),-1),(s,0.55,0.0),rz*(0.62-(0.10*a+0.06*r)*(k>0.8)),rx*0.62,0.06,wingc[r%len(wingc)],wingt[r%len(wingt)],1,6,0.6))
        for i in range(5):
            a=i/4
            if k>0.8: L.append(feather((s*rx*(1.00-0.03*a),y+ry*(0.10-0.16*a),rz*(0.10-0.14*a)),(-s*0.30,0.10,-1),(s,0.35,0.15),rz*(0.70+0.06*a),rx*0.55,0.05,mix(RU,WH,np.array(0.55+0.3*a)),WH*0.80,1,7,0.75))
            else: L.append(feather((s*rx*0.92,y-ry*(0.05+0.18*a),rz*(-0.05-0.22*a)),(-s*0.14,-0.08,-1),(s,0.35,0),rz*0.85,rx*0.5,0.03,tailc,tailt,0,7,0.7))
    for i in range(9): a=(i-4)/4; L.append(feather((a*rx*0.42,y+ry*0.20,-rz*0.86),(a*(0.30 if k>0.8 else 0.42),0.12 if k>0.8 else -0.10,-1),(0,1,0),rz*(0.72-0.10*abs(a)) if k>0.8 else rz*0.62,rx*0.60 if k>0.8 else rx*0.52,0.05,tailc,tailt,1,7,0.7))
    if k>0.8:
        for i in range(7): a=(i-3)/3; L.append(feather((a*rx*0.34,y-ry*0.05,-rz*0.80),(a*0.28,0.10,-1),(0,-1,0),rz*0.50,rx*0.60,-0.05,WH*0.9,WH*0.8,1,7,0.8))
    part(name,(0,0,0),*L,*extra)
def bird_air(name,k,r3,neck,rn,hd,colb,colh,tailc,tailt,bill,legc):
    rx,ry,rz=r3; f=lambda P: smin(ell(P,(0,0,-0.02*k),(rx,ry,rz),0.04),chain(P,neck,rn,0.03*k),0.05*k); L=[skin(f,(-rx-0.04*k,-ry-0.05*k,-rz-0.08*k),(rx+0.04*k,max(ry,neck[-1][1])+0.06*k,neck[-1][2]+0.05*k),0.0145*k,colb),skin(lambda P:bhd(P,hd,k),(-0.05*k,hd[1]-0.05*k,hd[2]-0.06*k),(0.05*k,hd[1]+0.05*k,hd[2]+0.12*k),0.0062*k,colh)]+eyes(hd,(0.0215*k,0.006*k,0.016*k),0.0068*k,(1,0.05,0.25),'#5a3414',pr=0.55)
    for i in range(11): a=(i-5)/5; L.append(feather((a*rx*0.40,0.0,-rz*0.82),(a*0.50,0,-1),(0,1,0),rz*(0.70-0.10*abs(a)),rx*0.52,0.02,tailc,tailt,1,7,0.7))
    for s in(-1,1): L.append(skin(lambda P:chain(P,[(s*rx*0.35,-ry*0.62,-rz*0.45),(s*rx*0.30,-ry*0.60,-rz*1.25)],[0.020*k,0.011*k],0.01),(s*rx*0.33-0.05*k,-ry*0.6-0.05*k,-rz*1.25-0.04*k),(s*rx*0.33+0.05*k,-ry*0.6+0.05*k,-rz*0.45+0.05*k),0.0085*k,lambda V,N:legc*np.ones((len(V),1))))
    part(name,(0,0,0),*L)
o=(0,0.930,0.300); bird_ground('bustard',1.0,(0.505,0.135,0.265,0.128),[(0,0.56,0.17),(0,0.70,0.255),(0,0.90,0.285)],[0.080,0.044,0.029],o,lambda V,N:np.where((V[:,1]>0.655)[:,None],neckc(0.655)(V,N),bu_col(0)(V,N)),bhc(o,GR*1.05,hexc('#6e6a60')),[RU,RU*0.9,RU*0.8,RU*0.75],[BL,BL,BL,BL*2],RU*1.05,RU*0.62,0,0)
bird_air('bustard_air',1.0,(0.120,0.112,0.270),[(0,0.02,0.20),(0,0.03,0.36),(0,0.045,0.50)],[0.076,0.044,0.030],(0,0.052,0.535),lambda V,N:np.where((V[:,2]>0.30)[:,None],GR*(0.85+0.2*noise(V,60))[:,None],bu_col(0)(V,N)),bhc((0,0.052,0.535),GR*1.05,hexc('#6e6a60')),RU,WH*0.9,0,hexc('#8a7a58'))
wing('bustard',1.05,0.36,WH*0.92,BL*1.3,RU*0.85,9,9,(0.075,0.045,0.07),BL); bleg('bustard',(0.055,0.425,-0.01),0.16,0.245,0.0105,WH*0.75,0.075)
# the partridge: small, round, a rusty face, grey breast, streaked back
PB,PG,PR=map(hexc,('#7d6446','#8f8c84','#b0652e'))
def pcol(yb):
    def c(V,N): n=noise(V,90); C=mix(PB*(0.8+0.4*n)[:,None],BL,sm(0.35,0.8,np.sin(V[:,2]*260+np.round(V[:,0]*120)*2))*0.45); return mix(C,mix(PG*0.95,PG*0.65,0.5+0.5*np.sin(V[:,1]*500)),sm(0.15,-0.30,N[:,1]-0.6*N[:,2]))
    return c
o=(0,0.252,0.088); bird_ground('partridge',0.52,(0.150,0.066,0.112,0.064),[(0,0.180,0.055),(0,0.235,0.080)],[0.036,0.021],o,pcol(0),bhc(o,PR,hexc('#7a7668')),[PB,PB*0.85,PB*0.75],[PB*0.5,BL,PB*0.4],PR*0.9,PR*0.6,0,0)
bird_air('partridge_air',0.52,(0.060,0.057,0.112),[(0,0.012,0.08),(0,0.030,0.135)],[0.036,0.022],(0,0.036,0.152),pcol(0),bhc((0,0.036,0.152),PR,hexc('#7a7668')),PR*0.9,PR*0.6,0,hexc('#8a7a68'))
wing('partridge',0.27,0.105,PB*0.9,PB*0.6,PB,8,8,(0.036,0.022,0.030),PB*0.45); bleg('partridge',(0.026,0.105,-0.005),0.035,0.066,0.0044,PB*0.8,0.026)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'small.py')).read())
w=src[src.index('def write(path):'):src.rindex('write(sys.argv[1])')].replace("nodes.append(dict(name=n,","nodes.append(dict(name=n,translation=[float(v) for v in AT[n]],").replace("generator='fauna.py'","generator='wild.py'").replace("; views[acc[at['NORMAL']]","\n        if n in RIG: at.update(JOINTS_0=put(RIG[n][0],34962,5121,'VEC4'),WEIGHTS_0=put(RIG[n][1],34962,5121,'VEC4',True))\n        views[acc[at['NORMAL']]"); exec(w); write(sys.argv[1])
print(json.dumps(JOINT))
