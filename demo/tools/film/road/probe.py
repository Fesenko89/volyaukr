import mh,muscle,numpy as np
P,U,F,FT,G=mh.base(); X=mh.shape(muscle.MIX)*.105; b=np.unique(np.concatenate([F[i] for i in np.where(G=='body')[0]])); X[:,1]-=X[b,1].min(); B=X[b]
t=B[(abs(B[:,0])<.26)]; H=B[:,1].max(); print('H',H)
for y in np.arange(.9,1.62,.05):
    q=t[abs(t[:,1]-y)<.018]; m=q[abs(q[:,0])<.03]; print(round(y,2),'halfwidth',q[:,0].max().round(3),'mid z',m[:,2].min().round(3) if len(m) else '',m[:,2].max().round(3) if len(m) else '')
for n in('l-shoulder','l-elbow','l-hand'): i=np.unique(np.concatenate([F[a] for a in np.where(G=='joint-'+n)[0]])); print(n,X[i].mean(0).round(3))
# landmarks: nipple = tip of pectoral, navel = pit
i,v=mh.target('torso/torso-muscle-pectoral-incr'); a=np.linalg.norm(v,axis=1); k=X[i][:,0]>0; print('pec',(X[i][k]*a[k][:,None]).sum(0)/a[k].sum(),X[i][k].min(0),X[i][k].max(0))
q=B[(abs(B[:,0])<.004)&(B[:,1]>.95)&(B[:,1]<1.5)&(B[:,2]>0)]; q=q[np.argsort(q[:,1])]; print(q.round(3).tolist())
