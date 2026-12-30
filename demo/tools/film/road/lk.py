import numpy as np,json
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
j=json.load(open('k3/m35.sk.json')); names=[b[0] for b in j['bn']]; print(names, {k:(v if not isinstance(v,(list,dict)) else type(v).__name__) for k,v in j.items()})
for k in('m35','m36'):
    R=np.fromfile(f'k3/{k}.rest','f4').reshape(-1,3); I=np.fromfile(f'g6/{k}.idx','u4').reshape(-1,3); u,inv=np.unique(R.round(4),axis=0,return_inverse=True); inv=inv.ravel(); J=inv[I]; n,l=cc(coo_matrix((np.ones(len(J)*2),(np.r_[J[:,0],J[:,1]],np.r_[J[:,1],J[:,2]])),shape=(len(u),)*2),False); print(k,len(R),len(I),n)
    W=np.fromfile(f'k3/{k}.skw','f4').reshape(-1,8); A=np.zeros((len(R),20)); [np.add.at(A,(np.arange(len(R)),W[:,q].astype(int)),W[:,4+q]) for q in range(4)]
    C=None
    import os
    for i in range(n):
        m=l==i; 
        if m.sum()<30: continue
        q=u[m]; a=A[l[inv]==i].mean(0); print(i,m.sum(),'x',q[:,0].min().round(2),q[:,0].max().round(2),'y',q[:,1].min().round(2),q[:,1].max().round(2),'z',q[:,2].min().round(2),q[:,2].max().round(2),[(names[b],round(a[b],2)) for b in np.argsort(-a)[:3]])
r=np.array([np.linalg.inv(np.array(a).reshape(4,4).T)[:3,3] for a in j['inv']]); print({n:tuple(x.round(3)) for n,x in zip(names,r)})
