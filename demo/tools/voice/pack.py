# wav -> demo/voices/*.mp3 + index.json; flags takes that are odd: too fast, too slow, long holes
import sys; import json,glob,subprocess,os,re,numpy as np,soundfile as sf
B='/tmp/claude-0/s/902522923698/scratchpad/tts/'; O='/home/user/repos/volyaukr/demo/voices/'; os.makedirs(O,exist_ok=True); X=json.load(open(B+'text.json')); j={}; bad=[]
for f in sorted(glob.glob(B+'all2/*.wav')):
    k=os.path.basename(f)[:-4]; w,fs=sf.read(f); q=np.where(abs(w)>.004)[0]; w=w[max(0,q[0]-300):q[-1]+int(.08*fs)]; m=abs(w).max()
    w=w*(.97/m if m>.97 else 1); w[-300:]*=np.linspace(1,0,300); t='/dev/shm/p.wav'; sf.write(t,w,fs)
    subprocess.check_call(['ffmpeg','-y','-loglevel','error','-i',t,'-ac','1','-ar','32000','-b:a','56k',O+k+'.mp3']); j[k]=round(len(w)/fs,2)
    syl=len(re.findall('[аеєиіїоуюяАЕЄИІЇОУЮЯ]',X[k])); r=syl/j[k]; e=np.convolve((w**2),np.ones(200)/200,'same')<1e-5; run=mx=0
    for v in e[::100]: run=run+1 if v else 0; mx=max(mx,run)
    if (syl>4 and not 2.6<r<7.5) or mx*100/fs>.8: bad.append((k,j[k],round(r,1),round(mx*100/fs,2)))
json.dump(j,open(O+'index.json','w'),separators=(',',':')); print(len(j),round(sum(j.values())),'s'); print('odd',bad)
