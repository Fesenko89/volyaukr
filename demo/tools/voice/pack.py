# wav -> demo/voices/*.mp3 + index.json; flags takes that are odd: too fast, too slow, long holes, wrong pitch
import json,glob,subprocess,os,re,numpy as np,soundfile as sf
from concurrent.futures import ThreadPoolExecutor
from who import jobs
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; B=os.environ['VOLYA_TTS'].rstrip('/')+'/'; O=HERE+'../../voices/'; X=jobs(json.load(open(HERE+'lines.json'))); T=json.load(open(O+'index.json'))
def do(k):
    f=B+'all2/'+k+'.wav'; w,fs=sf.read(f); q=np.where(abs(w)>.004)[0]; w=w[max(0,q[0]-300):q[-1]+int(.08*fs)]; m=abs(w).max(); w=w*(.97/m if m>.97 else 1); w[-300:]*=np.linspace(1,0,300); d=round(len(w)/fs,2)
    if not os.path.exists(O+k+'.mp3'): subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(fs),'-ac','1','-i','-','-ac','1','-ar','32000','-b:a','56k',O+k+'.mp3'],input=w.astype(np.float32).tobytes(),check=True)
    syl=len(re.findall('[аеєиіїоуюяАЕЄИІЇОУЮЯ]',X[k])); r=syl/d; e=np.convolve((w**2),np.ones(200)/200,'same')<1e-5; run=mx=0
    for v in e[::100]: run=run+1 if v else 0; mx=max(mx,run)
    return k,d,(k,d,round(r,1),round(mx*100/fs,2)) if (syl>4 and not 2.6<r<7.5) or mx*100/fs>.8 or m<.1 else None
miss=[k for k in X if not os.path.exists(B+'all2/'+k+'.wav')]; print('missing',len(miss),miss[:5]); ks=sorted(k for k in X if k not in miss)
with ThreadPoolExecutor(3) as p: q=list(p.map(do,ks))
j={k:d for k,d,_ in q}; ch=[k for k in T if abs(T[k]-j.get(k,0))>.02]; print('old lines that changed',ch); json.dump(j,open(O+'index.json','w'),separators=(',',':')); print(len(j),round(sum(j.values())),'s'); print('odd',[b for *_,b in q if b])
