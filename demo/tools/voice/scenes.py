# python scenes.py 0 & python scenes.py 1 : two halves side by side; a take that is there already is kept
import json,os,sys,soundfile as sf
from holos_core import *
from who import *
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
X=jobs(json.load(open(HERE+'lines.json'))); n=int(sys.argv[1])
for k in sorted(X): assert who(k) in CAST,k
c=0; os.makedirs(B+'all2',exist_ok=True)
for k in sorted(X)[n::2]:
    f=B+'all2/'+k+'.wav'
    if os.path.exists(f): continue
    sf.write(f,say(X[k],who(k),'weak' if k.split('@')[0] in WEAK else ''),FS); c+=1
print('DONE',n,c)
