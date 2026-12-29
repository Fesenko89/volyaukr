# rh.py : the lines of the prologue in every voice of ukrainian-tts (MIT). '+' stands before the stressed vowel
import torch,sys,time,os,numpy as np,soundfile as sf
torch.load(D:='/tmp/claude-0/s/902522923698/scratchpad/tts/dl/rh/model.pth',map_location='cpu',weights_only=True); print('weights only: ok')
R=os.path.dirname(D)+'/'; O='/tmp/claude-0/s/902522923698/scratchpad/tts/v/'; os.makedirs(O,exist_ok=True)
os.makedirs('/tmp/claude-0/s/902522923698/scratchpad/tts/w',exist_ok=True); os.chdir('/tmp/claude-0/s/902522923698/scratchpad/tts/w')
from espnet2.bin.tts_inference import Text2Speech
from kaldiio import load_ark
c=open(R+'config.yaml').read(); print([l for l in c.splitlines() if 'feats_stats' in l or 'xvector' in l][:4]); import shutil; shutil.copy(R+'feats_stats.npz','feats_stats.npz')
torch.set_num_threads(2); t=Text2Speech(train_config=R+'config.yaml',model_file=D,device='cpu'); X={k:v for k,v in load_ark(R+'spk_xvector.ark')}; print({k:v.shape for k,v in X.items()})
L={'ar':'Тво+я кров теп+ер мо+я кров. Твій в+орог, мій в+орог.','ba':'Сядь, с+ину. Є розм+ова, як+у я д+овго відклад+ав.','d1':'Ол+есь, а к+аву ти взяв?','d2':'Взяв. Т+ермос під сид+інням.','d3':'Ну все. З так+им розв+ідником і до м+оря до+їдемо.','d4':'Ти сп+ершу до пос+адки до+їдь.','d5':'Та я тут к+ожну +яму зн+аю. Ос+ь за',
'boom':'З маш+ини! Всі з маш+ини!','s1':'Ол+есь! Жив+ий?','o1':'Та я норм+ально.','l1':'Див+и, як+ий розписн+ий.','k1':'Це ск+іфський. Я так+ого в муз+еї б+ачила. Під Дніпр+ом знайшл+и, золот+ий.','l2':'Мен+і без різн+иці. Зашив+ай р+івно, щоб ріг зійш+овся.','o2':'+Аза +Аргіс.','k2':'Що він к+аже?',
'n1':'Цар П+ерсії Д+арій перейш+ов Дун+ай і пов+ів у степ в+ійсько, як+ому не бул+о числ+а.','n2':'У ск+іфів не бул+о міст, як+і м+ожна вз+яти, і нив, як+і м+ожна спал+ити.'}
W={'ar':'dmytro oleksa mykyta','ba':'mykyta dmytro oleksa','d1':'mykyta','d2':'oleksa dmytro','d3':'oleksa','d4':'oleksa dmytro','d5':'oleksa','boom':'mykyta','s1':'dmytro mykyta','o1':'oleksa dmytro','l1':'oleksa','l2':'oleksa','k1':'tetiana lada','k2':'tetiana lada','o2':'oleksa dmytro','n1':'dmytro mykyta oleksa','n2':'dmytro mykyta oleksa'}
def tight(w,fs,gap=.09,stop=.26):
    # the model rests between words; a living speaker does not. Silence inside a phrase is cut to gap, a full stop keeps a breath
    h=int(.01*fs); n=len(w)//h; r=np.sqrt((w[:n*h].reshape(n,h)**2).mean(1)); q=r<max(r.max()*.045,1e-4); out=[]; i=0; cut=0
    while i<n:
        if not q[i]: out.append(w[i*h:(i+1)*h]); i+=1; continue
        j=i
        while j<n and q[j]: j+=1
        L=(j-i)*.01; keep=min(L,stop if L>.42 else gap if L>gap else L) if out and j<n else min(L,.04); k=int(keep*fs); s=w[i*h:j*h]; a=s[:k//2+k%2].copy(); b=s[len(s)-k//2:].copy(); out+= [a,b]; cut+=L-keep; i=j
    return np.concatenate(out),cut
import sys
only=sys.argv[1:]; t0=time.time()
J=t.tts.generator; M=J['text2mel']; VC=J['vocoder']; TL=t.train_args.token_list; HOP=256/22050; VOW=set('аеєиіїоуюя')
import re
def speak(x,v,seeds=(3,4,5)):
    """several takes; in the best one every sound that lingers is shortened in the picture of the voice (mel), before the sound is made of it"""
    ids=t.preprocess_fn('<dummy>',dict(text=x.lower()))['text']; ids=torch.as_tensor(ids).long(); sp=torch.as_tensor(X[v][0].copy()); tok=[TL[i] for i in ids]; best=None
    for sd in seeds:
        torch.manual_seed(sd)
        with torch.no_grad(): o=M.inference(text=ids,spembs=sp,use_teacher_forcing=False)
        mel,att=o['feat_gen'],o['att_w']; a=att.argmax(1).numpy(); d=np.bincount(a,minlength=att.shape[1])*HOP
        jump=int((np.diff(a)<0).sum()+(np.diff(a)>3).sum())
        st=[i>0 and tok[i-1]=='+' for i in range(len(tok))]; lim=lambda i: 9 if i>=len(tok) else (.15 if st[i] else .105) if tok[i] in VOW else .30 if tok[i] in '.,!?-' else .07 if tok[i]=='<space>' else .12
        over=sum(max(0,d[i]-lim(i)) for i in range(len(tok))); sc=over+jump*.3
        if best is None or sc<best[0]: best=(sc,mel,a,d,lim,over,jump,sd)
    sc,mel,a,d,lim,over,jump,sd=best; w=np.array([min(1,(lim(i)/d[i]) if d[i]>0 else 1) for i in a]); w=np.convolve(np.pad(w,2,'edge'),np.ones(5)/5,'valid'); pos=np.concatenate([[0],np.cumsum(w)]); n=int(round(pos[-1])); q=np.interp(np.arange(n)+.5,pos,np.arange(len(pos)))-.5; q=np.clip(q,0,len(a)-1); lo=np.floor(q).astype(int); hi=np.minimum(lo+1,len(a)-1); f=torch.tensor(q-lo,dtype=mel.dtype)[:,None]; m2=mel[lo]*(1-f)+mel[hi]*f
    long=[(tok[i],round(float(d[i]),2)) for i in range(len(tok)) if d[i]>lim(i)+.03]
    with torch.no_grad(): y=VC.inference(m2) if not hasattr(J,'x') else None
    return y.view(-1).numpy(),dict(sd=sd,jump=jump,over=round(float(over),2),long=long)
for k,x in L.items():
    if only and k not in only: continue
    for v in W[k].split():
        w,inf=speak(x,v); w,c=tight(w,t.fs); sf.write(O+f'{k}_{v}.wav',w/abs(w).max()*.85,t.fs); print(k,v,round(len(w)/t.fs,2),'cut',round(c,2),inf,flush=True)
print('sec',round(time.time()-t0))
