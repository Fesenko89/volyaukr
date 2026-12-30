import sys; sys.path.insert(0,'/tmp/claude-0/s/902522923698/scratchpad/film/rd'); from world import *; import inspect
w=World(RD+'/g0',64,1); r=w.road(.05); J=w.J; print([n for n in dir(w) if not n.startswith('_')])
import numpy as np
F=J['frames']; out=[]
for i in range(13,110,6):
    A=np.array(F[i]['M']['m19']).reshape(4,4).T; g=[]
    for x,z in((-.76,1.68),(.76,1.68),(-.76,-1.32),(.76,-1.32)):
        p=A@[x,-.005,z,1]; h=float(w.sh(np.array([p[0]]),np.array([p[2]]))[0]) if hasattr(w,'sh') else float(w.h(p[0],p[2])); g.append(round(p[1]-h,3))
    out.append(g); print(i,g,'z',round(A[2,3],1))
print(np.mean(out,0),np.min(out))
