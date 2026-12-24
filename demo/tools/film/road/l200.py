# Mitsubishi L200, fourth generation, double cab: the body as a smooth solid, the lines of its panels as drawings. x across, y up, z forward, metres; ground at 0
import numpy as np, os
from PIL import Image, ImageDraw, ImageFilter
OD='/tmp/claude-0/s/902522923698/scratchpad/film/l200'; AF,AR=1.68,-1.32; RW=.385; YW=.385; f4=np.float32
def ip(x,X,Y):
    from scipy.interpolate import PchipInterpolator as P; X=np.array(X,float); o=np.argsort(X); return P(X[o],np.array(Y,float)[o],extrapolate=False)(np.clip(x,X[o][0],X[o][-1]))
def smax(a,b,k): h=np.clip(.5+.5*(a-b)/k,0,1); return b*(1-h)+a*h+k*h*(1-h)
def smin(a,b,k): return -smax(-a,-b,k)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
# side view
belt=lambda z: ip(z,[-1.2,-.6,.2,1.0,1.35],[1.205,1.185,1.165,1.145,1.135])
bonnet=lambda z: ip(z,[1.0,1.35,1.75,2.10,2.33,2.47,2.56],[1.150,1.146,1.124,1.080,1.022,.950,.84])
roof=lambda z: ip(z,[-1.25,-1.05,-.85,-.45,0,.35,.60,.9],[1.54,1.655,1.712,1.755,1.768,1.748,1.700,1.60])
def width(y,z):
    w=ip(y,[.30,.42,.55,.72,.90,1.02,1.12,1.22,1.32],[.795,.832,.856,.868,.871,.864,.850,.838,.832]); w=w-.004*np.exp(-((y-.985)/.012)**2)*0+.0055*ss(.975,.990,y)*(1-ss(1.0,1.10,y))
    w=w-.155*np.clip((z-1.75)/.75,0,1.2)**2.3-.012*np.clip((-1.6-z)/1.0,0,1)**2
    for a in(AF,AR):
        r=np.hypot(z-a,(y-YW-.01)); u=np.clip((r-.435)/.115,0,1); top=ss(.30,.55,y); w=w+(.050*(1-u)**1.6*top)*(r>.2)
    return w
def solid(x,y,z):
    """<0 inside. x>=0"""
    x=np.abs(x)
    side=(x-width(y,z))
    top=np.where(z>1.0,bonnet(z),belt(np.minimum(z,1.2)))-.045*(x/.85)**2-.05*np.clip((x-.70)/.17,0,1)**2*(z>1.0)
    # the two folds of the bonnet and the hollow over the lamp
    top=top+np.where(z>1.15,.010*np.exp(-((x-(.50-.10*(z-1.3)))/.055)**2)*ss(1.2,1.5,z),0)
    nose=z-(2.545-.33*(x/.86)**2.7-.10*np.clip(y-.90,0,1)**1*2.2-.16*np.clip(.50-y,0,1)*1.8+.022*np.exp(-((y-.62)/.10)**4))
    body=smax(smax(side*.96,y-top,.055),nose*.92,.075); body=smax(body,.30+.10*np.clip((z-1.9)/.6,0,1)-y,.03); body=smax(body,-1.085-z,.006)
    # the cab
    cw=ip(y,[1.05,1.16,1.35,1.55,1.68,1.80],[.850,.826,.768,.700,.652,.600])-.05*np.clip((z-.35)/.9,0,1)**2-.02*np.clip((-.6-z)/.5,0,1)
    ws=(z-(1.335-1.52*(y-1.13)-.13*(x/.75)**2.2+.05*np.clip(y-1.45,0,1)))*.55
    bk=(-z-ip(y,[1.05,1.20,1.40,1.60,1.75],[1.085,1.080,1.045,.985,.900]))*.96
    cab=smax(smax(x-cw,(y-roof(z)+.050*(x/.65)**2.6)*.98,.075),smax(ws,bk,.02),.030); cab=smax(cab,1.0-y,.01); f=smin(body,cab,.018)
    # the bed: a box of its own with rails, open above
    rail=ip(z,[-2.62,-1.5,-1.10],[1.262,1.268,1.272]); bw=width(np.minimum(y,1.10),z)+.0-.010*ss(1.08,1.25,y); bz=-ip(y,[.45,.70,.95,1.27],[1.105,1.108,1.106,1.100]); bed=smax(smax(smax((x-bw)*.97,y-rail,.030),z-bz,.010),smax(-2.585+.0*y-z,.50-y,.02),.045)
    inn=np.maximum(np.maximum(x-.735,np.maximum(z+1.155,-2.545-z)),.905-y); wh=np.maximum(np.maximum(.57-x,np.hypot((z-AR),(y-.40))-.545)*1.,-1); inn=np.maximum(inn,-np.maximum(np.maximum(.565-x,y-1.03),np.abs(z-AR)-.43)); bed=smax(bed,-inn,.012); f=np.minimum(f,bed)
    # arches
    for a,r0 in((AF,.440),(AR,.440)):
        r=np.hypot(z-a,y-YW-.012); hole=np.maximum(r-r0,.45-x); f=smax(f,-hole,.007)
    # grille and the lower mouth of the bumper, sunk
    fr=z>2.0
    g1=np.maximum(np.maximum(x-ip(y,[.835,.935,1.0],[.30,.345,.36]),np.abs(y-.920)-.060),-(z-2.0)); g2=np.maximum(np.maximum(x-ip(y,[.43,.52,.62],[.33,.40,.46]),np.abs(y-.525)-.085),-(z-2.0)); fg=np.hypot(x-.600,y-.545)-.058
    for g,dp in((g1,.030),(g2,.050),(fg,.035)): f=np.where(fr,smax(f,np.minimum(-g,-(nose+dp)*-1 if False else 9)*1.0+0,.008) if False else f+dp*(1-ss(-.012,.004,g)),f)
    return f
def mesh(h=.0095):
    fn=OD+'/body.npz'
    if os.path.exists(fn): d=np.load(fn); return d['P'],d['T'],d['N']
    from skimage.measure import marching_cubes as mc
    X=np.arange(-.02,.96,h);Y=np.arange(.27,1.84,h);Z=np.arange(-2.66,2.62,h); g=np.meshgrid(X,Y,Z,indexing='ij'); F=solid(*g); P,T,_,_=mc(F.astype(f4),0.); P=P*h+np.array([X[0],Y[0],Z[0]]); e=.0008
    def grad(P): return np.stack([(solid(*(P+d).T)-solid(*(P-d).T))/(2*e) for d in np.eye(3)*e],1)
    for i in range(3): G=grad(P); P=P-G*(solid(*P.T)/np.maximum((G**2).sum(1),.05))[:,None].clip(-.01,.01)
    N=grad(P); N/=np.linalg.norm(N,axis=1)[:,None]+1e-9; k=P[T][:,:,0].mean(1)>0; T=T[k]; P[:,0]=np.where(P[:,0]<.004,0,P[:,0]); N[P[:,0]==0,0]=0
    P2=P.copy();P2[:,0]*=-1;N2=N.copy();N2[:,0]*=-1; n=len(P); a=P[T]; fl=np.einsum('ij,ij->i',np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),N[T].mean(1))<0; T[fl]=T[fl][:,::-1]; T2=T[:,::-1]+n; P=np.concatenate([P,P2]).astype(f4);N=np.concatenate([N,N2]).astype(f4);T=np.concatenate([T,T2]).astype(np.int32); np.savez(fn,P=P,T=T,N=N); return P,T,N
# ---- drawings: 1 pixel = PX metres ----
PX=.00125; Z0,Z1,Y0,Y1,X0,X1=-2.68,2.62,.26,1.85,-.96,.96
def curve(L,n=14):
    """smooth line through points"""
    P=np.array(L,float); 
    if len(P)<3: return P
    from scipy.interpolate import splprep,splev; t,_=splprep(P.T,s=0,k=min(3,len(P)-1)); return np.array(splev(np.linspace(0,1,n*len(P)),t)).T
def rnd(L,r=.03,n=6):
    """a closed outline with rounded corners"""
    P=np.array(L,float); o=[]
    for i in range(len(P)):
        a,b,c=P[i-1],P[i],P[(i+1)%len(P)]; u=(a-b);v=(c-b);lu,lv=np.linalg.norm(u),np.linalg.norm(v); q=min(r,lu*.45,lv*.45); p0,p1=b+u/lu*q,b+v/lv*q
        for t in np.linspace(0,1,n): o.append((1-t)**2*p0+2*t*(1-t)*b+t*t*p1)
    return np.array(o)
class Sheet:
    def __init__(s,u0,u1): s.u0=u0; s.w=int((u1-u0)/PX); s.h=int((Y1-Y0)/PX); s.L={k:Image.new('L',(s.w,s.h),0) for k in('glass','black','groove','lamp','red','amber','metal','raise')}
    def xy(s,P): return [((a-s.u0)/PX,(Y1-b)/PX) for a,b in P]
    def poly(s,k,P,v=255): ImageDraw.Draw(s.L[k]).polygon(s.xy(P),fill=v)
    def line(s,k,P,w=.005,v=255): ImageDraw.Draw(s.L[k]).line(s.xy(P),fill=v,width=max(1,int(w/PX)),joint='curve')
    def ell(s,k,c,r,v=255): ImageDraw.Draw(s.L[k]).ellipse([*s.xy([(c[0]-r[0],c[1]+r[1])])[0],*s.xy([(c[0]+r[0],c[1]-r[1])])[0]],fill=v)
    def save(s,n):
        g=lambda k,b=.8: s.L[k].filter(ImageFilter.GaussianBlur(b)); Image.merge('RGB',(g('glass'),g('black'),g('groove',1.0))).save(f'{OD}/{n}_a.png'); Image.merge('RGB',(g('lamp'),g('red'),g('amber'))).save(f'{OD}/{n}_b.png'); Image.merge('RGB',(g('metal'),g('raise',2.2),g('raise',.5))).save(f'{OD}/{n}_c.png')
JL=[(-1.095,1.27),(-1.10,1.12),(-1.075,.98),(-1.02,.86)]
def draw():
    s=Sheet(Z0,Z1)
    fw=rnd([(1.075,1.190),(.560,1.665),(.30,1.705),(.045,1.712),(.045,1.198)],.035); rw=rnd([(-.045,1.196),(-.045,1.712),(-.45,1.696),(-.74,1.650),(-.925,1.50),(-.985,1.34),(-.93,1.245),(-.80,1.212)],.09)
    for w in(fw,rw): s.line('black',np.r_[w,w[:3]],.034); s.poly('black',w)
    for w in(fw,rw): s.poly('glass',w); s.line('groove',np.r_[w,w[:3]],.004,150)
    s.poly('black',[(1.10,1.17),(.90,1.17),(.90,1.36)]); s.poly('glass',[(1.10,1.17),(.90,1.17),(.90,1.36)],0); s.poly('black',[(.055,1.19),(.055,1.73),(-.055,1.73),(-.055,1.19)]); s.poly('glass',[(.03,1.19),(.03,1.73),(-.03,1.73),(-.03,1.19)],0); s.line('black',[(-.70,1.20),(-.70,1.68)],.026); s.line('glass',[(-.70,1.20),(-.70,1.68)],.022,0)
    s.line('black',[(1.14,1.172),(-.90,1.192)],.016)
    # doors, wing, bumper
    s.line('groove',curve([(1.115,1.165),(1.12,.95),(1.10,.62),(1.03,.46),(.90,.425)])); s.line('groove',[(.90,.425),(-.60,.425)]); s.line('groove',[(0,1.75),(0,.425)]); s.line('groove',curve([(-.955,1.20),(-1.0,1.10),(-.97,.98),(-.90,.90)])); s.line('groove',curve([(-.835,.62),(-.78,.50),(-.66,.425)])); d=curve([(1.10,1.155),(1.10,1.20),(.52,1.715),(.28,1.745),(-.45,1.735),(-.78,1.690),(-.97,1.52),(-1.035,1.33),(-.965,1.205)]); s.line('groove',d,.004,190)
    s.line('groove',curve([(1.32,1.095),(1.75,1.050),(2.08,1.000)]),.005); s.line('groove',curve([(2.09,.66),(2.22,.745),(2.36,.790),(2.50,.800)]),.005); s.line('groove',curve(JL),.007)
    # the line pressed along the doors, a rub strip
    s.poly('raise',rnd([(1.06,.655),(1.06,.700),(.03,.700),(.03,.655)],.02)); s.poly('raise',rnd([(-.03,.655),(-.03,.700),(-.80,.700),(-.80,.655)],.02))
    for z in(.115,-.79): s.poly('black',rnd([(z,1.000),(z+.17,1.000),(z+.17,1.062),(z,1.062)],.028),120); s.poly('raise',rnd([(z-.012,1.018),(z+.182,1.018),(z+.182,1.046),(z-.012,1.046)],.014)); s.ell('groove',(z+.03,1.032),(.007,.007))
    f=rnd([(-1.55,1.065),(-1.55,1.195),(-1.72,1.195),(-1.72,1.065)],.03); s.line('groove',np.r_[f,f[:3]],.004)
    la=rnd([(2.60,.800),(2.36,.815),(2.10,.925),(1.985,1.035),(2.14,1.030),(2.36,.985),(2.60,.955)],.03); s.poly('black',la); s.poly('lamp',la); s.line('groove',np.r_[la,la[:3]],.005); s.poly('amber',rnd([(2.10,.945),(2.02,1.025),(2.13,1.018),(2.19,.955)],.012)); s.poly('amber',rnd([(1.96,.80),(1.90,.80),(1.90,.825),(1.96,.825)],.01))
    t=[(-2.70,.80),(-2.505,.80),(-2.490,1.215),(-2.70,1.215)]; s.poly('red',t); s.line('groove',t+t[:2],.005); s.poly('amber',[(-2.70,1.03),(-2.4975,1.03),(-2.4955,1.10),(-2.70,1.10)]); s.poly('lamp',[(-2.70,.95),(-2.50,.95),(-2.4985,1.03),(-2.70,1.03)]); s.line('groove',[(-2.55,.62),(-2.55,.80)],.004); s.line('groove',[(-1.14,1.225),(-2.49,1.215)],.004,120)
    s.save('side')
    s=Sheet(X0,X1); mir=lambda P:[(-a,b) for a,b in P]
    ws=rnd([(-.735,1.165),(-.585,1.690),(0,1.712),(.585,1.690),(.735,1.165),(0,1.150)],.04); s.line('black',np.r_[ws,ws[:3]],.03); s.poly('glass',ws); s.poly('black',[(-.76,1.135),(.76,1.135),(.74,1.19),(-.74,1.19)]); s.poly('glass',[(-.76,1.12),(.76,1.12),(.735,1.187),(-.735,1.187)],0)
    for f in(lambda P:P,mir):
        la=rnd(f([(.405,.815),(.400,.900),(.440,.955),(.62,1.005),(.90,1.035),(.90,.90),(.76,.820),(.56,.795)]),.035); s.poly('black',la); s.poly('lamp',la); s.line('groove',np.r_[la,la[:3]],.005); q=f([(.545,.893)])[0]; s.ell('metal',q,(.066,.066)); s.ell('groove',q,(.012,.012)); q=f([(.690,.918)])[0]; s.ell('metal',q,(.050,.050)); s.poly('amber',rnd(f([(.775,.90),(.775,.985),(.88,1.02),(.88,.90)]),.01))
        s.ell('metal',f([(.600,.545)])[0],(.048,.048)); s.ell('lamp',f([(.600,.545)])[0],(.050,.050)); s.line('groove',curve(f([(.40,.955),(.38,.985),(.60,1.03),(.80,1.06)])),.005)
    g=rnd([(-.30,.825),(-.36,.945),(.36,.945),(.30,.825)],.02); s.poly('black',g); s.poly('black',rnd([(-.33,.440),(-.46,.610),(.46,.610),(.33,.440)],.02)); s.line('groove',curve([(-.90,.80),(-.52,.775),(0,.785),(.52,.775),(.90,.80)]),.005); s.line('groove',curve([(-.39,.972),(0,.985),(.39,.972)]),.005)
    for y in np.arange(.835,.94,.016): s.line('raise',[(-.36,y),(.36,y)],.006)
    for x in np.arange(-.36,.37,.024): s.line('raise',[(x,.83),(x,.94)],.005)
    for y in np.arange(.45,.61,.024): s.line('raise',[(-.46,y),(.46,y)],.006)
    s.poly('black',rnd([(-.95,.26),(-.95,.42),(.95,.42),(.95,.26)],.02)); s.save('front')
    s=Sheet(X0,X1); rg=rnd([(-.665,1.275),(-.585,1.655),(.585,1.655),(.665,1.275)],.05); s.line('black',np.r_[rg,rg[:3]],.03); s.poly('glass',rg); 
    for f in(lambda P:P,mir): t=f([(.752,.80),(.96,.80),(.96,1.215),(.752,1.215)]); s.poly('red',t); s.line('groove',t+t[:2],.005); s.poly('amber',f([(.752,1.03),(.96,1.03),(.96,1.10),(.752,1.10)])); s.poly('lamp',f([(.752,.95),(.96,.95),(.96,1.03),(.752,1.03)])); s.line('groove',f([(.735,1.27),(.735,.575)]),.007)
    s.line('groove',[(-.735,.600),(.735,.600)],.008); r=rnd([(-.66,.70),(-.66,1.02),(.66,1.02),(.66,.70)],.04); s.line('raise',np.r_[r,r[:3]],.012,140); h=rnd([(-.135,1.085),(-.135,1.170),(.135,1.170),(.135,1.085)],.03); s.poly('black',h); s.line('groove',np.r_[h,h[:3]],.005)
    from PIL import ImageFont; import glob
    ft=[f for f in glob.glob('/usr/share/fonts/**/*.ttf',recursive=True) if 'Bold' in f and 'Sans' in f and 'Oblique' not in f and 'Italic' not in f]
    if ft:
        for txt,x0,y0,hh,sp in(('MITSUBISHI',-.40,.905,.058,.080),('L200',.40,.765,.040,.030)):
            fo=ImageFont.truetype(ft[0],int(hh/PX*1.35)); 
            for i,ch in enumerate(txt): ImageDraw.Draw(s.L['raise']).text(((x0+i*sp-s.u0)/PX,(Y1-y0-hh)/PX),ch,font=fo,fill=255)
    s.save('rear')
def tyre():
    """a mud tyre 245/70 R16 with its blocks, and an alloy of six spokes. The axle is x, outside is +x"""
    n=300; R=RW; pr=[(-.095,.215),(-.118,.245),(-.127,.290),(-.122,.335),(-.108,.366)]+[(x,R-.0035-.010*(abs(x)/.10)**3) for x in np.linspace(-.100,.100,26)]+[(.108,.366),(.122,.335),(.127,.290),(.118,.245),(.095,.215)]; pr=np.array(pr); a=np.arange(n)/n*2*np.pi; V=np.zeros((n,len(pr),3)); X=np.tile(pr[:,0],(n,1)); r=np.tile(pr[:,1],(n,1)); A=np.tile(a[:,None],(1,len(pr))); ph=(A/(2*np.pi)*46+np.abs(X)*7)%1; cut=(ph<.26)&(np.abs(X)<.104); cut|=(np.abs(np.abs(X)-.030)<.0055)&(np.abs(X)<.1); r=np.where(cut&(r>.355),r-.0105,r); V=np.stack([X,r*np.cos(A),r*np.sin(A)],2); m=len(pr); F=[(i*m+j,i*m+j+1,((i+1)%n)*m+j+1,((i+1)%n)*m+j) for i in range(n) for j in range(m-1)]; return V.reshape(-1,3),F
def rim():
    n=240; rr=np.array([.012,.035,.060,.075,.095,.120,.145,.165,.178,.186,.194,.202,.212,.216,.214]); a=np.arange(n)/n*2*np.pi; A,Rr=np.meshgrid(a,rr,indexing='ij'); sp=np.abs(((A*6/(2*np.pi))%1)-.5)*2; wd=np.interp(Rr,[.06,.10,.17,.19],[1.2,.62,.50,.70]); hole=(1-ss(wd-.10,wd+.06,sp))*0+ss(wd-.10,wd+.08,sp)*ss(.070,.085,Rr)*(1-ss(.172,.182,Rr)); X=np.interp(Rr,[.01,.045,.055,.08,.17,.186,.200,.214,.217],[.052,.052,.040,.034,.052,.056,.092,.100,.094])-.075*hole; V=np.stack([X,Rr*np.cos(A),Rr*np.sin(A)],2); m=len(rr); F=[(i*m+j,((i+1)%n)*m+j,((i+1)%n)*m+j+1,i*m+j+1) for i in range(n) for j in range(m-1)]; F.append(tuple(i*m for i in range(n))[::-1]); return V.reshape(-1,3),F,hole.reshape(-1)
if __name__=='__main__':
    draw(); P,T,N=mesh(); print(len(P),len(T),P.min(0),P.max(0))
