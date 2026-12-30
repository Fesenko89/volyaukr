import sys; sys.path.insert(0,'/home/user/repos/volyaukr/demo/tools/voice'); from holos_core import *
import json,soundfile as sf
X=json.load(open(sys.path[0]+'/lines.json')); X={k:v for k,v in X.items() if k!='return.arhis.02'}; n=int(sys.argv[1]); bad=[]
for k in sorted(X)[n::2]:
    w=say(X[k],k.split('.')[1],'weak' if k in('starless.bort.09','starless.bort.10','starless.bort.11','starless.bort.12') else ''); sf.write(B+'all2/'+k+'.wav',w,FS)
    r=sum(c in 'аеєиіїоуюя' for c in X[k].lower())/(len(w)/FS)
    if not 2.3<r<7: bad.append((k,round(len(w)/FS,2),round(r,1)))
print('DONE',n,bad)
