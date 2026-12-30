import numpy as np,json
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
for g,k in(('g4','m35'),('g3','m40')):
    J=json.load(open(g+'/scene.json')); print(g,k,J['meta'][k]['who'],J['meta'][k]['name'])
    R=np.fromfile(f'{g}/{k}.rest',np.float32).reshape(-1,3); I=np.fromfile(f'{g}/{k}.idx',np.uint32).reshape(-1,3); C=np.fromfile(f'{g}/{k}.col',np.float32).reshape(-1,3); _,inv=np.unique(np.round(R/2e-4).astype(int),axis=0,return_inverse=True); inv=inv.ravel(); T=inv[I]; n=inv.max()+1; e=np.concatenate([T[:,:2],T[:,1:]]); N,l=cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)),False); lv=l[inv]
    for q in range(N):
        i=np.where(lv==q)[0]
        if len(i)<4: continue
        a=R[i]; print(len(i),a.min(0).round(3),a.max(0).round(3),np.unique(C[i].round(2),axis=0)[:4].tolist())
