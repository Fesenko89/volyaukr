# core.py : the voice machine. say(text with '+' before the stressed vowel, voice) -> wave
import os,torch,numpy as np,time,sys,warnings,logging
warnings.filterwarnings('ignore'); logging.disable(logging.WARNING)
B='/tmp/claude-0/s/902522923698/scratchpad/tts/'
src=open('/home/user/repos/volyaukr/demo/tools/voice/rh.py').read()
a=src.index('from espnet2'); b=src.index("L={'ar'"); c=src.index('def tight'); d=src.index('import sys\nonly'); e=src.index("J=t.tts"); f=src.index('for k,x in L.items()')
D=B+'dl/rh/model.pth'; torch.load(D,map_location='cpu',weights_only=True); R=os.path.dirname(D)+'/'; os.makedirs(B+'w',exist_ok=True); os.chdir(B+'w')
_P=[src[a:b],src[c:d],src[e:f]]
for _p in _P: exec(_p.replace('(.15 if st[i] else .105)','(.125 if st[i] else .085)').replace('else .12\n','else .10\n'))
import soundfile as sf
from scipy.signal import resample_poly
def mixv(name,parts):
    v=sum(w*X[k][0] for k,w in parts.items()); n=sum(w*np.linalg.norm(X[k][0]) for k,w in parts.items()); X[name]=(v/np.linalg.norm(v)*n)[None].astype(X[next(iter(parts))].dtype)
def deep(w,k):
    """k<1: a larger chest, lower and a little slower"""
    q=int(round(1000/k)); g=np.gcd(q,1000); return resample_poly(w,q//g,1000//g)
import re,parselmouth
from parselmouth.praat import call
from scipy.signal import butter,sosfilt
def comma(w,at,gap):
    """a real pause at every comma: silence goes into the quietest place near it"""
    n=int(.01*t.fs); out=[]; last=0
    for s in sorted(at):
        a,b=max(last,int((s-.09)*t.fs)),min(len(w)-n,int((s+.12)*t.fs))
        if b-a<2*n or s<.12 or s>len(w)/t.fs-.15: continue
        k=min(range(a,b,n//2),key=lambda j:(w[j:j+n]**2).mean()); f=int(.012*t.fs); p=w[last:k].copy(); m=min(f,len(p)); p[-m:]*=np.linspace(1,0,m); out+=[p,np.zeros(int(gap*t.fs),w.dtype)]; q=w[k:k+f]; w=w.copy(); w[k:k+len(q)]*=np.linspace(0,1,len(q)); last=k
    return np.concatenate(out+[w[last:]])
def shape(w,kind,peak):
    """the melody the model does not give: a cry leaps up on its main word and falls hard, a question climbs at the end"""
    snd=parselmouth.Sound(w.astype(np.float64),t.fs); T=snd.duration
    if T<.12: return w
    man=call(snd,'To Manipulation',.01,60,380); pt=call(man,'Extract pitch tier'); n=call(pt,'Get number of points')
    if n<3: return w
    P=[(call(pt,'Get time from index',i),call(pt,'Get value at index',i)) for i in range(1,n+1)]; m=float(np.median([p for _,p in P])); call(pt,'Remove points between',0,T)
    for x,p in P:
        u=x/T; e=np.log2(p/m)
        if kind=='!': g=e*1.25+.26+.42*np.exp(-((u-peak)/.17)**2)-.30*max(0,(u-peak-.12)/(1-peak+.01))
        elif kind=='?': g=e*1.15+.04+.34*np.exp(-((u-peak)/.15)**2)+(.10 if u>peak else 0)
        elif kind=='weak': g=e*.7-.10-.10*u
        else: g=e*1.18-.16*max(0,u-.72)/.28
        call(pt,'Add point',x,m*2**np.clip(g,-.8,1.0))
    dt=call('Create DurationTier','d',0,T); call(dt,'Add point',0,{'!':.86,'?':.97,'weak':1.12}.get(kind,.97)); call([man,pt],'Replace pitch tier'); call([man,dt],'Replace duration tier')
    o=call(man,'Get resynthesis (overlap-add)').values[0].astype(np.float32)
    if kind=='!': # a raised voice is brighter, not only higher
        hi=sosfilt(butter(1,1500,'high',fs=t.fs,output='sos'),o); o=o+1.1*hi; r=np.sqrt((o**2).mean()); o=np.tanh(o/(r*3.2))*r*3.2
    if kind=='weak': o=sosfilt(butter(1,2600,'low',fs=t.fs,output='sos'),o)+.35*o*0
    return o
_sp=speak
def one(x,v,seeds):
    ids=t.preprocess_fn('<dummy>',dict(text=x.lower()))['text']; tk=[TL[i] for i in ids]; best=None
    y,inf=_sp(x,v,seeds); return y,inf,tk
def say(x,v,k=1.0,seeds=(3,4,5,6),mood='',stop=.42,gap=.17):
    parts=re.findall(r"[^.!?]+(?:\.\.\.|[.!?]+)?",x); out=[]; info=[]
    for i,p in enumerate(parts):
        p=p.strip()
        if not p: continue
        kind='weak' if mood=='weak' else '!' if '!' in p or mood=='!' else '?' if p.endswith('?') else '.'
        q=p.rstrip('.!?')+('!' if kind=='!' else '?' if kind=='?' else '.')
        # each piece between commas is spoken within the phrase, then parted
        w,inf,tk=one(q,v,seeds); w,_=tight(w,t.fs,.05,.12); nz=np.where(abs(w)>abs(w).max()*.03)[0]; w=w[max(0,nz[0]-200):nz[-1]+500]
        if ',' in p: # where the commas fall: the share of the letters is a good guess, the quietest place decides
            L=[c for c in q if c not in '+ ']; tot=sum(1.6 if c.lower() in VOW else 1 for c in L); acc=0; at=[]
            for c in L:
                if c==',': at.append(acc/tot*len(w)/t.fs)
                acc+=1.6 if c.lower() in VOW else 0 if c==',' else 1
            w=comma(w,at,gap)
        pos=[m.start() for m in re.finditer(r'\+',q)]; last=pos[-1] if pos else len(q)*.4; first=pos[0] if pos else len(q)*.4; pk=(first if kind=='!' else last)/max(1,len(q)); w=shape(w,kind,min(.8,max(.18,pk)))
        w=deep(w,k) if k!=1 else w; r=np.sqrt((w[abs(w)>abs(w).max()*.05]**2).mean()); w=w*({'!':.17,'weak':.06}.get(kind,.105)/r); m=abs(w).max(); w=w*(.95/m) if m>.95 else w
        if out: out.append(np.zeros(int((.30 if kind=='!' else .62 if mood=='weak' else stop)*t.fs)))
        out.append(w); info.append((kind,inf['jump'],inf['over']))
    return np.concatenate(out).astype(np.float32),info
