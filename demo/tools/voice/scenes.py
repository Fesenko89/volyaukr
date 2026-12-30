import sys,os; sys.path.insert(0,'/home/user/repos/volyaukr/demo/tools/voice'); from voice_core import *
import json,torch; torch.set_num_threads(1)
from casting import V
X=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/lines.json')); X={k:v for k,v in X.items() if k!='return.arhis.02'}; n=int(sys.argv[1]); miss={k.split('.')[1] for k in X}-set(V)-{'litopys'}
if miss: print('no voice',miss); sys.exit()
for k in sorted(X)[n::4]:
    f=B+'all/'+k+'.wav'
    if os.path.exists(f): continue
    y,i=say(X[k],*V[k.split('.')[1]],mood='weak' if k in('starless.bort.09','starless.bort.10','starless.bort.11','starless.bort.12') else ''); sf.write(f,y,t.fs); print(k,round(len(y)/t.fs,2),[(a,b,float(c)) for a,b,c in i],flush=True)
print('DONE')
