# The hair of the head, laid anew in the finished head_m.glb / head_f.glb; nothing else in them is touched.
# python hair.py m|f in.glb out.glb
# The way of laying is after the lock recipes of Humanoit (github.com/azakhary/humanoit, MIT): every lock follows a line drawn over the skull,
# neighbours share a direction, the layers lie one over another, and only the ends go their own ways.
import bpy,sys,json,struct,math,numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
SX,IN,OUT=sys.argv[-3:]; F=SX=='f'; E=float(1.60 if F else 1.62)
d=open(IN,'rb').read(); n=struct.unpack('<I',d[12:16])[0]; J=json.loads(d[20:20+n]); BIN=d[28+n:]
CT={5126:('f4',4),5123:('u2',2),5121:('u1',1),5120:('i1',1),5125:('u4',4)}; NC=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4)
def rd(i):
    a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; t,z=CT[a['componentType']]; c=NC[a['type']]; st=v.get('byteStride',z*c); o=v.get('byteOffset',0)+a.get('byteOffset',0)
    return np.stack([np.frombuffer(BIN,t,c,o+k*st) for k in range(a['count'])]) if st!=z*c else np.frombuffer(BIN,t,c*a['count'],o).reshape(-1,c)
nd={q['name']:q for q in J['nodes'] if 'mesh' in q}; prim=lambda k:J['meshes'][nd[k]['mesh']]['primitives'][0]
fp=rd(prim('head_face')['attributes']['POSITION']).astype(float); ft=rd(prim('head_face')['indices']).reshape(-1,3); ey=rd(prim('head_eyes')['attributes']['POSITION']); E=float(ey[:,1].mean())
h=prim('head_hair'); A={k:rd(i) for k,i in h['attributes'].items()}; ix=rd(h['indices']).ravel(); pt=nd['head_hair']['extras']['part']; a0,b0=pt['top']; assert b0==len(ix); keep=np.unique(ix[:a0]); nk=int(keep.max())+1; assert len(keep)==nk
print('eyes',round(E,4),'verts',len(A['POSITION']),'kept',nk,'top tris',(b0-a0)//3,{k:v.dtype for k,v in A.items()},'face',fp.min(0).round(3),fp.max(0).round(3))
r=np.random.RandomState(12); BV=BVHTree.FromPolygons(fp.tolist(),ft.tolist()); tr=cKDTree(fp); C0=np.array([0,E+.012,-.014])
un=lambda v:v/(np.linalg.norm(v)+1e-12)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(float(np.clip((x-a)/(b-a),0,1)))
def skull(q):
    """from the middle of the head out through q: the skin there, without the ear"""
    q=un(np.asarray(q,float)); R=[]
    for da in((0,0),) : 
        p=C0+q*.25; g=BV.ray_cast(V(p.tolist()),V((-q).tolist())); R=np.linalg.norm(np.array(g[0])-C0) if g[0] is not None else .10
    # an ear stands out: there the skull goes on as a smooth oval
    ov=1/math.sqrt((q[0]/.0765)**2+(q[1]/.112)**2+(q[2]/.100)**2); y=(C0+q*R)[1]-E
    if abs(q[0])>.45 and y<.036: R=min(R,ov*1.01)
    return C0+q*R,q
def line(z): return .067 if z>.035 else .018+.049*ss(.004,.035,z)      # the edge of the hair over the eyes
P,N,U,C,RT,X=[],[],[],[],[],[]
def even(part):
    """locks laid earlier: lit as one mass and of one shade, so that they do not look like strings"""
    a,b=pt[part]; q=np.unique(ix[a:b]); p=A['POSITION'][q].astype(float); n=p-np.array([0,0,-.022]); n[:,1]=.012; n/=np.linalg.norm(n,axis=1)[:,None]; o=A['NORMAL'][q].astype(float)/127; o[:,:3]=o[:,:3]*.30+n*.80; o[:,:3]/=np.linalg.norm(o[:,:3],axis=1)[:,None]; A['NORMAL']=A['NORMAL'].copy(); A['NORMAL'][q]=np.round(o*127); c=A['COLOR_0'].copy(); v=c[q,0]/255.; c[q,0]=np.round((.60+.34*v)*255); A['COLOR_0']=c
def card(Q,O,w,strip,shade,tl=.60,taper=.6,root=.80,t0=0.):
    b=len(P); m=len(Q)
    for i in range(m):
        t=i/(m-1); T=un(Q[min(m-1,i+1)]-Q[max(0,i-1)]); o=un(O[i]-T*O[i].dot(T)); s=np.cross(T,o); ww=w*(1-(1-taper)*t*t)*((.72+.28*min(1,t*5)) if F else (.45+.55*min(1,t*3.5)))
        for sg in(-1,1):
            p=Q[i]+s*sg*ww/2-o*ww*.10; P.append(p); q=un(O[i]*1.0+s*sg*.30-T*.10); N.append(q); U.append(((strip+(.03 if sg<0 else .97))/8,t0+t*tl+.007)); C.append(shade*(root+(1-root)*min(1,t*3.5))); RT.append(p)
    for i in range(m-1): q=b+i*2; X.extend([(q,q+1,q+2),(q+1,q+3,q+2)])
EDGE=np.array([(.003,.067,.086),(.030,.0672,.080),(.052,.064,.062),(.064,.052,.047),(.070,.037,.036),(.074,.023,.020),(.075,.018,.004)]); ED=np.r_[0,np.cumsum(np.linalg.norm(np.diff(EDGE,axis=0),axis=1))]; ED/=ED[-1]
def edge(f,sd): q=np.array([np.interp(f,ED,EDGE[:,i]) for i in range(3)]); return un(np.array([q[0]*sd,E+q[1],q[2]])-C0)
def bez(a,w,g,u): return un(un(a)*(1-u)**2+un(w)*2*u*(1-u)+un(g)*u*u)
if F:
    # the parting: over the middle of the head from the brow to the back; from it every lock goes down over the temple or the crown and behind the ear, where the braid begins
    def mid(t): th=math.radians(-66+t*196); return np.array([0,math.cos(th),-math.sin(th)])
    lo=0.
    while skull(mid(lo))[0][1]-E<line(.05)-.001: lo+=.004
    G=np.array([.054,E-.026,-.070])-C0
    for sd in(-1,1):
        for lay,cnt,off,wd,sh in((0,56,.0030,.0175,(.80,.92)),(1,56,.0052,.0150,(.86,1.0)),(2,34,.0070,.0095,(.90,1.08))):
            for k in range(cnt):
                t=(k+.5+r.uniform(-.35,.35)+lay*.33)/cnt; t=min(1,max(0,t)); th=lo+(1-lo)*t; a=mid(th); a=a+np.array([sd*.006,0,0]); W=np.array([sd*(.075+.017*min(1,t*2.5)),.075-.035*min(1,t*1.8),.066-.160*t]); g=G*[sd,1,1]+np.array([sd*r.uniform(-.006,.006),r.uniform(-.008,.008)+.010*(t-.5),-.010*t]); m=9; Q=[];O=[]; jw=r.normal(0,.0045,3); W=W+jw
                for i in range(m):
                    u=i/(m-1)*(1. if lay<2 else r.uniform(.985,1.)); p,q=skull(bez(a,W,g,u)); z=off*ss(0,.22,u)*(1+.55*u)+.0009+.0008*math.sin(k*2.1+u*5)*(lay>0); Q.append(p+q*z); O.append(q)
                card(np.array(Q),np.array(O),wd*r.uniform(.9,1.15),r.randint(0,5) if lay<2 else r.randint(0,8),r.uniform(*sh),taper=.62)
        # the edge of the hair itself, from the parting along the brow and the temple to the ear: drawn over the ear to the braid
        for k in range(46):
            f=(k+.5)/46; q0=edge(f,sd); W=np.array([sd*(.075+.017*f),.075-.036*f,.068-.066*f])+r.normal(0,.004,3); g=G*[sd,1,1]+r.normal(0,.004,3); off=r.uniform(.0035,.0055); m=9; Q=[];O=[]
            for i in range(m): u=i/(m-1); p,q=skull(bez(q0,W,g,u)); Q.append(p+q*(.0007+off*ss(0,.30,u)*(1+.4*u))); O.append(q)
            card(np.array(Q),np.array(O),.0140*r.uniform(.85,1.2),r.randint(0,5),r.uniform(.86,1.0),taper=.62)
        # the short hairs of the edge, that never stay combed
        for k in range(26):
            f=k/25; q0=edge(f,sd); p,_=skull(q0); g=un(np.array([sd*.085,.050,-.01])); Q=[];O=[]; L=r.uniform(.25,.5)
            for i in range(5): u=i/4*L; p,q=skull(un(q0*(1-u)+g*u+np.array([0,-.10*u*r.uniform(0,1),0]))); Q.append(p+q*(.0008+.0050*u)); O.append(q)
            card(np.array(Q),np.array(O),.0065*r.uniform(.8,1.2),r.randint(5,8),r.uniform(.85,1.05),tl=.95,taper=.5)
else:
    # drawn back from the brow over the head, over the tops of the ears, down to the nape: even rows, so that no place is left bare
    gd=[]
    for i in range(1500):
        y=1-(i+.5)/1500*1.6; a=i*2.399963; s=math.sqrt(max(0,1-y*y)); q=np.array([math.cos(a)*s,y,math.sin(a)*s]); p,_=skull(q); z=p[2]; v=p[1]-E; ln=line(z) if z>-.030 else line(-.03)-1.35*(-.030-z)
        if v>max(ln,-.075) and not(abs(p[0])>.070 and v<.030 and -.045<z<.012): gd.append((q,p,v-ln))
    even('locks'); sel=r.permutation(len(gd))[:400]; print('roots',len(gd))
    for c_,j in enumerate(sorted(sel,key=lambda j:gd[j][1][1])):
        q0,p0,ed=gd[j]; sd=1 if p0[0]>0 else -1; ax=abs(p0[0]); hi=ss(.02,.10,p0[1]-E); T=un(np.array([p0[0]*.95+sd*.012*hi,-.050-.020*(1-hi),-.098+.030*ss(.04,.075,ax)*(1-hi)])); L=(.085+.035*r.rand())*(.70+.45*hi); tot=math.acos(np.clip(q0.dot(T),-1,1))*.10; e=min(1.,L/max(tot,.02)); W=un(un(np.array([p0[0]*1.15,.070*hi+.028,p0[2]*.35-.035]))); off=.0028+.0040*r.rand()+.0025*hi; m=8; Q=[];O=[]; w0=r.normal(0,.006,3)
        for i in range(m): u=i/(m-1)*e; p,q=skull(un(bez(q0,un(W*.10+w0),T,u))); Q.append(p+q*(.0002+off*1.15*(i/(m-1))**.8)); O.append(q)
        card(np.array(Q),np.array(O),r.uniform(.0135,.0190)*(1 if ed>.006 else .7),r.randint(0,5),r.uniform(.88,1.02),tl=.80,taper=.62,root=.92)
if not F:
    # the edge from the middle of the brow down the temple to the ear, combed back
    for sd in(-1,1):
        for k in range(44):
            f=(k+.5)/44; q0=edge(f,sd); T=un(np.array([sd*(.020+.075*f),.045-.030*f,-.095+.02*f])); W=un(np.array([sd*(.03+.085*f),.112-.075*f,.028-.02*f])); m=8; Q=[];O=[]; e=r.uniform(.60,.80); w0=r.normal(0,.04,3); off=r.uniform(.0030,.0050)
            for i in range(m): u=i/(m-1)*e; p,q=skull(bez(q0,un(W+w0),T,u)); Q.append(p+q*(.0005+off*ss(0,.35,i/(m-1)))); O.append(q)
            card(np.array(Q),np.array(O),r.uniform(.011,.016),r.randint(0,5),r.uniform(.84,1.02),tl=.80,taper=.65)
P,N,U,C,X=[np.array(q) for q in(P,N,U,C,X)]; rt=tr.query(P)[1]
print('new cards',len(P),'tris',len(X),'span',P.min(0).round(3),P.max(0).round(3))
new=dict(POSITION=P.astype('f4'),NORMAL=np.round(N*127).clip(-127,127).astype('i1'),TEXCOORD_0=U.astype('f4'))
j_=[k for k in A if k.startswith('JOINTS')][0]; w_=[k for k in A if k.startswith('WEIGHTS')][0]; new[j_]=np.tile(A[j_][0],(len(P),1)); w1=np.zeros((len(P),4),A[w_].dtype); w1[:,0]=1 if A[w_].dtype.kind=='f' else np.iinfo(A[w_].dtype).max; new[w_]=w1; new['COLOR_0']=np.stack([np.round(np.clip(C/1.1,0,1)*255),rt&255,rt>>8,0*rt],1).astype('u1')
for k in A:
    v=np.concatenate([A[k][:nk],new[k].astype(A[k].dtype)]); A[k]=v
ix=np.concatenate([ix[:a0],(X+nk).ravel()]).astype(np.uint16 if nk+len(P)<65536 else np.uint32); nd['head_hair']['extras']['part']['top']=[a0,len(ix)]
# write: the views of the old hair give their place to the new
B=bytearray(); rep={}
for k,i in h['attributes'].items(): rep[J['accessors'][i]['bufferView']]=(i,A[k])
rep[J['accessors'][h['indices']]['bufferView']]=(h['indices'],ix)
for vi,v in enumerate(J['bufferViews']):
    while len(B)%4: B.append(0)
    if vi in rep:
        i,a=rep[vi]; ac=J['accessors'][i]; z=a.dtype.itemsize; c=a.shape[1] if a.ndim>1 else 1; pad=(-z*c)%4 if v.get('byteStride') else 0
        if pad: a=np.concatenate([a,np.zeros((len(a),pad//z),a.dtype)],1)
        b=a.tobytes(); ac['count']=len(a); ac.pop('byteOffset',0)
        if 'min' in ac: ac['min']=a[:,:c].min(0).tolist(); ac['max']=a[:,:c].max(0).tolist()
    else: o=v.get('byteOffset',0); b=BIN[o:o+v['byteLength']]
    v['byteOffset']=len(B); v['byteLength']=len(b); B.extend(b)
while len(B)%4: B.append(0)
J['buffers'][0]['byteLength']=len(B); js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*(-len(js)%4)
open(OUT,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(B),0x004E4942)+B); print(OUT,len(B)//1024,'KB')
