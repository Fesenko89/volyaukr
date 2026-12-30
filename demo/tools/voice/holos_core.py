# the voices of the game and the film on HolosTTS (MIT). VOLYA_TTS is a folder with the model in dl/holos/; the takes go to all2/ and film/ there.
# say(text with '+' before the stressed vowel, who) -> wave, 24 kHz
# every voice is a blend of three or more presets, so that no living person can be recognised in it
import os,re,dataclasses,numpy as np,onnxruntime as ort
from ipa_uk import ipa
from holos_onnx import HolosTTS
B=os.environ['VOLYA_TTS'].rstrip('/')+'/'; FS=24000; A='\u0301'; VOW='аеєиіїоуюя'
_o=ort.SessionOptions(); _o.intra_op_num_threads=2; M=HolosTTS(B+'dl/holos',session_options=_o); _v=np.load(B+'dl/holos/voices.npz'); P=dict(zip(_v['names'].tolist(),_v['values']))
def mix(d):
    v=sum(w*P[f'Speaker_{k}'] for k,w in d.items()); n=sum(w*np.linalg.norm(P[f'Speaker_{k}']) for k,w in d.items()); return (v/np.linalg.norm(v)*n).astype(np.float32)
#        blend, pitch, speed
CAST=dict(arhis=({21:.35,34:.35,56:.3},1,1),bort=({18:.4,29:.3,35:.3},1,1.04),sparhapis=({84:.35,53:.4,11:.25},.95,.95),elder=({24:.4,36:.3,1:.3},.94,.92),litopys=({0:.4,36:.3,16:.3},.97,.94),
 lada=({26:.4,67:.3,17:.3},1,1),zaryna=({43:.4,30:.3,78:.3},.98,.98),palak=({59:.4,3:.35,37:.25},1.12,1.03),ata=({30:.4,43:.35,12:.25},.84,.88),tabit=({42:.4,69:.3,35:.3},1,1),arshak=({1:.4,53:.3,16:.3},1.03,1),toksaris=({69:.4,0:.3,34:.3},1,.98),
 syvokosyi=({36:.45,11:.3,0:.25},.97,.9),voin=({29:.4,16:.3,21:.3},1.02,1.03),visnyk=({42:.35,56:.35,18:.3},1,1.02),rozizd=({53:.4,35:.3,1:.3},1,1),rider=({34:.4,24:.3,29:.3},1,1),vartovyi=({35:.4,11:.3,29:.3},1,1.03),bahadata=({18:.4,42:.3,0:.3},1,1.03))
# the rest of the people: (blend, pitch, speed)
def _b(a,b,c,p=1,sp=1): return ({a:.4,b:.33,c:.27},p,sp)
CAST.update(arshama=_b(11,42,56,.94,.97),skopasii=_b(0,1,42,.95,.97),tavr=_b(84,34,69,.93,.98),savmak=_b(24,21,53,.92,.93),olbii=_b(29,42,18,1.04,1.04),madak=_b(35,69,21,1.05,1.04),savlak=_b(16,29,42,1.05,1.02),
 kolaksai=_b(18,69,24,1.03,1.05),koval=_b(53,84,16,.93,.97),oior=_b(1,24,11,.9,.9),slipyi=_b(56,0,24,.92,.88),darii=_b(84,36,42,.97,.93),hobrii=_b(16,1,11,.94,.92),histiei=_b(34,42,0,.99,.98),miltiad=_b(21,18,84,1,1),
 lisii=_b(42,16,29,1.05,1.02),sotnyk=_b(11,53,18,.97,1.03),nikanor=_b(35,0,56,1.06,1.04),luchnyk=_b(69,1,18,1.02,1.02),maister=_b(36,53,29,.93,.92),pastukh=_b(24,42,34,.98,1),berkutnyk=_b(53,11,36,.94,.93),did=_b(1,36,84,.96,.89),
 rider2=_b(56,18,35,1.02,1.03),hunter=_b(16,34,69,1.02,1.03),okhor=_b(84,29,1,.96,1),zhrets=_b(11,84,24,.9,.88),borych=_b(36,21,1,.98,.91),plashch=_b(0,53,84,.92,.93),pohonych=_b(35,16,24,1.04,1.06),bizhenets=_b(21,24,36,.94,.89),
 man1=_b(69,21,16,.98,.99),man2=_b(56,34,53,.97,.97),man3=_b(29,1,34,.97,1),man4=_b(18,0,21,.98,1),
 milka=_b(43,12,78,.83,.9),tami=_b(30,78,17,.82,.88),vishchunka=_b(12,78,43,.92,.87),baker=_b(78,67,30,.96,1),amita=_b(17,43,59,.96,1.02),zhinka=_b(67,43,12,.97,1),mother=_b(26,30,3,.99,.98),young=_b(3,26,12,1,1),wagon=_b(37,43,67,.98,1.02),
 druzhyna=_b(78,12,26,.95,.96),weaver=_b(12,30,59,.96,.97),mourner=_b(43,3,17,.93,.88),milkmaid=_b(59,78,26,.97,1),pupil=_b(37,17,3,1.06,1),
 oles=_b(21,18,34,1,1),starshyi=_b(53,11,84,.97,1.04),vodii=_b(29,69,16,1.02,1.04),likar=_b(42,1,24,.95,1),likarka=_b(78,43,37,.97,1),medsestra=_b(67,3,26,1,1),
 boy=_b(59,43,37,1.2,1.04),boy2=_b(3,30,59,1.08,1.05),boy3=_b(37,26,12,1.15,1.03),girl=_b(26,3,59,1.11,1.04),girl2=_b(17,37,67,1.2,1.02))
CAST['tur']=CAST['elder']; V={k:mix(d) for k,(d,_,_) in CAST.items()}
def ph(x): return ipa(re.sub(r"\+(.)",r"\1"+A,x))
def one(q,who,kind):
    _,pk,sp=CAST[who]; e=M._encode(ph(q),V[who],sp*{'!':1.07,'weak':.84}.get(kind,1)); f=e.f0.copy(); en=e.energy.copy(); vo=f>40
    if vo.any():
        i=np.where(vo[0])[0]; u=(np.arange(f.shape[1])-i[0])/max(1,i[-1]-i[0]); m=np.median(f[vo]); st=[z.start() for z in re.finditer(r'\+',q)]; g=np.log2(np.maximum(f[0],1)/m)
        # the peak: the first stressed word of a cry, the last one of a question
        c=(st[0] if kind=='!' else st[-1])/len(q) if st else .4; c=min(.85,max(.12,c))
        if kind=='!': g=g*1.25+.30+.30*np.exp(-((u-c)/.2)**2)-.25*np.clip(u-c-.15,0,1); en=en*1.12 if en.min()>=0 else en+.12
        elif kind=='?': g=g*1.12+.03+.16*np.exp(-((u-c)/.15)**2)
        elif kind=='weak': g=g*.75-.08-.08*u; en=en*.92 if en.min()>=0 else en-.12
        else: g=g*1.1
        f[0]=np.where(vo[0],m*pk*2**np.clip(g,-.8,1.0),f[0])
    w=np.asarray(M._decode_exact(dataclasses.replace(e,f0=f.astype(np.float32),energy=en.astype(np.float32)))).squeeze().astype(np.float32)
    z=np.where(abs(w)>abs(w).max()*.02)[0]; return w[max(0,z[0]-240):z[-1]+900]
def say(x,who,mood=''):
    out=[]
    for p in re.findall(r"[^.!?]+(?:\.\.\.|[.!?]+)?",x):
        p=p.strip()
        if not p: continue
        kind='weak' if mood=='weak' else '!' if '!' in p else '?' if p.endswith('?') else '.'
        w=one(p,who,kind); r=np.sqrt((w[abs(w)>abs(w).max()*.05]**2).mean()); w=w*({'!':.17,'weak':.06}.get(kind,.105)/r); a=.92; h=abs(w)>a*.7; w=np.where(h,np.sign(w)*(a*.7+a*.3*np.tanh((abs(w)-a*.7)/(a*.3))),w); n=min(len(w),700); w[-n:]*=np.linspace(1,0,n)
        if out: out.append(np.zeros(int({'!':.28,'weak':.62}.get(kind,.42)*FS)))
        out.append(w)
    return np.concatenate(out).astype(np.float32)
