# The expressions of the face for everybody: python expr.py -> models/expr.bin. No Blender. All heads of the game (head_m, head_f, argis) are
# made of the MakeHuman base mesh (CC0), so one set of its expression shapes fits them all: here are the shifts of the points of that mesh and,
# for each head, which point each of its vertices is. Layout: uint32 length of the JSON, JSON, int8 shifts [shape][point][xyz], uint16 maps
import sys,os,json,struct,re,numpy as np
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H+'/../film/road'); import mh
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
E=mh.E; SC=.105; EYE=np.array([0,1.698,.0650]); L=lambda n:{E+n%'left':1,E+n%'right':1}
SH=dict(smile={E+'mouth-corner-puller':1},round={E+'mouth-pursing':1},press={E+'mouth-compression':1},sad={E+'mouth-depression':1},up=L('eyebrows-%s-up'),worry=L('eyebrows-%s-inner-up'),down=L('eyebrows-%s-down'))
def glb(f,part='_face',tri=False):
    b=open(H+'/../../models/'+f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[28+n:]
    m=[x for x in j['meshes'] if x['name'].endswith(part)][0]; a=j['accessors'][m['primitives'][0]['attributes']['POSITION']]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride') or 12
    P=np.array([np.frombuffer(B,'<f4',3,o+k*st) for k in range(a['count'])]).astype(float)
    if part=='_face' and not tri: return P
    a=j['accessors'][m['primitives'][0]['indices']]; v=j['bufferViews'][a['bufferView']]; I=np.frombuffer(B,{5123:'<u2',5125:'<u4'}[a['componentType']],a['count'],v.get('byteOffset',0)+a.get('byteOffset',0)).astype(int).reshape(-1,3)
    if tri: return P,I
    n=len(P); return P,connected_components(coo_matrix((np.ones(len(I)*2),(np.r_[I[:,0],I[:,1]],np.r_[I[:,1],I[:,2]])),(n,n)))[1]
def spread(m):
    o={}
    for n,w in m.items():
        for q in ((n.replace('*','l'),n.replace('*','r')) if '*' in n else (n,)):
            if os.path.exists(f'{mh.MH}/targets/{q}.target'): o[q]=w
    return o
def rest(kind):
    """the shape of each head at rest, as in heads.py and argis.py"""
    P,U,F,FT,G=mh.base(); T=open(H+('/argis.py' if kind=='a' else '/heads.py')).read().split('\n')
    class HD: E=mh.E; WHO={}
    if kind=='a':
        e=dict(HD=HD,AGE='macrodetails/caucasian-male-%s',np=np); exec([l for l in T if l.startswith("HD.WHO['Аргіс']")][0],e); mix=HD.WHO['Аргіс']['mix']
    else:
        F_=kind=='f'; e=dict(HD=HD,F_=F_,SX=kind,np=np)
        for l in T:
            if l.startswith('f4=np.float32; g_=') or l.startswith('BASE='): exec(l,e)
        mix=e['BASE']
    X=mh.shape(spread(mix)); j=[np.unique(np.concatenate([F[i] for i in np.where(G==n)[0]])) for n in('joint-l-eye','joint-r-eye')]; o=(X[j[0]].mean(0)+X[j[1]].mean(0))/2; Y=(X-o)*SC+EYE
    return Y
if __name__=='__main__':
    P,U,F,FT,G=mh.base(); body=np.unique(np.concatenate([F[i] for i in np.where(G=='body')[0]])); maps={}; use=set()
    for k,f in (('m','head_m.glb'),('f','head_f.glb'),('a','argis.glb')):
        Y=rest(k)[body]; V=glb(f)
        if k=='f': V=(V-np.array([0,1.656,.0588]))/.95+EYE
        if k=='a':
            # his resting face is not the plain shape (drawn brows, hollow cheeks): the nearest point, then the fit is refined on the shift found
            for it in range(3):
                d,i=cKDTree(Y).query(V); q=d<.012; tr=cKDTree(Y[i[q]]); sh=(V-Y[i])[q]; dd,jj=tr.query(Y,k=6); w=1/(dd+1e-4)**2; w/=w.sum(1)[:,None]; w=w*np.exp(-(dd.min(1)/.02)**2)[:,None]; Y=Y+(sh[jj]*w[:,:,None]).sum(1)*.7
        d,i=cKDTree(Y).query(V); print(k,len(V),'fit mm',(np.percentile(d,[50,95,100])*1000).round(3)); maps[k]=body[i]; use|=set(body[i].tolist())
        if k=='a':
            # every hair of his beard and brows goes with the skin under its root
            for part,q in (('_beard','ab'),('_hair','ah')):
                H_,c=glb(f,part); d,i=cKDTree(V).query(H_); r=np.zeros(len(H_),int)
                for u in np.unique(c): w=np.where(c==u)[0]; r[w]=i[w[d[w].argmin()]]
                maps[q]=maps['a'][r]
    idx=np.array(sorted(use)); inv={int(a):n for n,a in enumerate(idx)}; J=dict(n=len(idx),shapes=[],maps={}); B=b''
    for n,m in SH.items():
        D=np.zeros_like(P)
        for q,w in m.items(): i,v=mh.target(q); D[i]+=v*w*SC
        D=D[idx]; s=abs(D).max()/127; J['shapes'].append([n,round(float(s),8)]); B+=np.round(D/s).astype(np.int8).tobytes(); l=np.linalg.norm(D,axis=1); print(n,'max mm',round(l.max()*1000,2),'points',int((l>2e-4).sum()))
    if len(B)%2: B+=b'\0'
    J['at']=len(B)
    for k,m in maps.items(): J['maps'][k]=len(m); B+=np.array([inv[int(a)] for a in m],np.uint16).tobytes()
    # how closed in each vertex is: the mouth, the lids, the ear, the nostrils. Rays over the half-space above it that meet the head (needs mathutils)
    import bpy; from mathutils import Vector as W; from mathutils.bvhtree import BVHTree
    g=(1+5**.5)/2; k=np.arange(96)+.5; z=1-k/96; a=2*np.pi*k/g; DIR=np.stack([np.cos(a)*np.sqrt(1-z*z),np.sin(a)*np.sqrt(1-z*z),z],1); C=[]
    for q,f in (('m','head_m.glb'),('f','head_f.glb'),('a','argis.glb')):
        V,I=glb(f,'_face',True); bv=BVHTree.FromPolygons([W(p) for p in V.tolist()],I.tolist()); u,inv_=np.unique(np.round(V*2e4).astype(int),axis=0,return_inverse=True); inv_=inv_.ravel(); N=np.zeros((len(u),3)); c=np.cross(V[I[:,1]]-V[I[:,0]],V[I[:,2]]-V[I[:,0]])
        for j in range(3): np.add.at(N,inv_[I[:,j]],c)
        N/=np.linalg.norm(N,axis=1)[:,None]+1e-12; out=np.zeros(len(u)); first=np.zeros(len(u),int); first[inv_]=np.arange(len(V))
        for i in range(len(u)):
            n=N[i]; t=np.cross(n,[0,1,0] if abs(n[1])<.9 else [1,0,0]); t/=np.linalg.norm(t); b=np.cross(n,t); D=DIR[:,:1]*t+DIR[:,1:2]*b+DIR[:,2:]*n; o=W((V[first[i]]+n*.0006).tolist()); hit=sum(DIR[r,2] for r in range(96) if bv.ray_cast(o,W(D[r].tolist()),.09)[0] is not None); out[i]=hit/DIR[:,2].sum()
        J['dark_'+q]=[len(B),len(V)]; B+=np.round(out[inv_]*255).astype(np.uint8).tobytes(); print('dark',q,np.percentile(out,[25,50,75,90]).round(2))
    js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); open(H+'/../../models/expr.bin','wb').write(struct.pack('<I',len(js))+js+B); print('bytes',len(js)+len(B)+4)
