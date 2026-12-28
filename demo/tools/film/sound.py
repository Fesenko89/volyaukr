# sound.py SND BANKDIR OUT.wav : the sound of the prologue film, laid under its cuts. Only recordings, no oscillators (sources: CREDITS.txt)
# SND holds e/ (ESC-50 clips marked CC0) and l/ (free-sfx-library, CC0); BANKDIR is demo/sfx
import numpy as np, subprocess, sys, glob, json, wave
SND,BK,OUT=sys.argv[1:4]; SR=44100; DUR=92.2; N=int(DUR*SR)+SR; rng=np.random.default_rng(7); C={}
def load(f):
    if f not in C:
        p=(glob.glob(SND+'/e/'+f+'-*.wav')+glob.glob(SND+'/l/*__'+f+'.*')+glob.glob(BK+'/'+f+'.mp3'))[0]
        x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float); C[f]=x
    return C[f]
def rate(x,r): return np.interp(np.arange(0,len(x)-1,r),np.arange(len(x)),x)
def band(x,lo=0,hi=None):
    X=np.fft.rfft(x,len(x)+2048); f=np.fft.rfftfreq(len(x)+2048,1/SR); g=np.ones(len(f))
    if lo: g*=1/np.sqrt(1+(lo/np.maximum(f,1))**4)
    if hi: g*=1/np.sqrt(1+(f/hi)**4)
    return np.fft.irfft(X*g)[:len(x)]
def norm(x): return x/(abs(x).max()+1e-9)
def loop(x,n,xf=0.35):
    k=int(xf*SR); a=x.copy(); r=np.sqrt(np.linspace(0,1,k)); a[:k]=x[:k]*r+x[-k:]*r[::-1]; a=a[:-k]; return np.tile(a,n//len(a)+2)[:n]
def env(pts,n=N): t=np.arange(n)/SR; return np.interp(t,[p[0] for p in pts],[p[1] for p in pts])
def bus(): return np.zeros((2,N))
out_,room,near=bus(),bus(),bus()
def put(B,x,t,v,pan=0,fi=0.004,fo=0.03):
    x=x.copy(); a,b=int(fi*SR),int(fo*SR)
    if len(x)<=a+b: a=b=len(x)//3
    x[:a]*=np.linspace(0,1,a); x[-b:]*=np.linspace(1,0,b); i=int(t*SR); x=x[:max(0,N-i)]; th=(pan+1)*np.pi/4
    B[0,i:i+len(x)]+=x*v*np.cos(th)*1.414; B[1,i:i+len(x)]+=x*v*np.sin(th)*1.414
def clip(f,a=0,b=None,r=1,lo=0,hi=None):
    x=load(f); return norm(band(rate(x[int(a*SR):int(b*SR) if b else None],r),lo,hi))
def bed(B,x,pts,wide=0.02):
    """a bed: the same place heard a little apart by two ears"""
    e=env(pts); d=int(wide*SR); y=np.tile(x,1) if len(x)>=N+d else loop(x,N+d); s=np.sqrt((y**2).mean())+1e-9; B[0]+=y[:N]/s*e; B[1]+=y[d:N+d]/s*e

# ---- outside ----
# only the dull weight of the air, no whistle in the grass: this is a road of our days, not the steppe of the game
bed(out_,band(load('loop-wind'),50,650),[(0,.006),(8,.008),(17,.012),(24,.013),(33,.012),(34.8,0),(DUR+1,0)],.9)
eng=band(load('5-243773-B'),45,2600); bed(out_,rate(eng,1.12),[(0,.035),(1.2,.075),(3,.085),(3.02,.10),(5.2,.10),(6.2,.07),(8.55,.055),(8.62,.012),(11.5,.006),(15,0),(DUR+1,0)],.013)
roll=norm(np.concatenate([load('Chair_Roll_2')[SR//3:-SR//2],load('Chair_Roll_1')[SR//4:-SR//2]]))
bed(out_,rate(band(roll,60,1800),.8),[(0,.03),(1.2,.075),(3,.085),(5.2,.085),(6.6,.05),(8.4,.02),(8.6,0),(DUR+1,0)],.03)      # tyres on broken road
for t in np.arange(.15,7.4,.085): # stones under the tyres
    k=['sfx100v2_stones_01','sfx100v2_stones_02','sfx100v2_stones_03'][rng.integers(3)]; put(out_,clip(k,0,.18,rng.uniform(.6,1.1),200,5000),t+rng.uniform(0,.07),.030*rng.uniform(.3,1)*(1 if t<5.5 else (7.6-t)/2.1),rng.uniform(-.6,.6))
for t,p in ((1.33,-.2),(1.67,.1),(2.38,.2),(3.9,-.1),(4.5,.2)): put(out_,clip('Big_Thump',.25,.9,1.0,40,900),t,.16,p); put(out_,clip('metal_sheet_05',0,.25,.6,100,2500),t+.02,.035,p)

def blast(t,v,pan,near_=0,delay=.05):
    t+=delay
    crack=clip('cannon_01',0,None,.62,30,5000 if near_ else 2200); body=clip('5-156999-A',.9,3.6,.62,25,1400 if near_ else 700); sub=clip('impactSoft_heavy_000',0,None,.42,18,160); tear=clip('2-117616-A',0,1.0,.5,60,4500 if near_ else 1500)
    put(out_,crack,t,.75*v,pan,.001,.4); put(out_,tear,t+.01,.45*v,pan*.6,.001,.5); put(out_,sub,t,.95*v,0,.002,.4); put(out_,body,t+.03,.55*v,-pan*.4,.03,1.6)
    for i in range(int((26 if near_ else 12)*v)): # earth and stones come down
        d=rng.uniform(.5,2.6); k=['sfx100v2_stones_01','sfx100v2_stones_02','mud_13','mud_12','mud_10'][rng.integers(5)]; put(out_,clip(k,0,.4,rng.uniform(.5,.95),90,3500),t+d,.11*v*rng.uniform(.25,1)*(1-d/3.2),rng.uniform(-.9,.9))
blast(5.17,.85,-.25,1); blast(8.70,.7,.1,1); blast(9.62,1.15,-.7,1,.0); blast(12.92,.62,.5,0,.1); blast(15.08,.75,.45,1,.08)
far=lambda t,v,p: put(out_,clip('4-161519-A',1.3,4.6,.8,22,330),t,v,p,.25,1.6)
far(18.9,.16,-.5); far(22.6,.12,.4); far(26.4,.13,-.3); far(30.6,.09,.5)

# ---- the leap and the roll ----
leaves=band(load('3-94342-A'),180,6000)
for t,v in ((10.35,.30),(10.8,.36),(11.25,.24),(11.6,.12)): a=rng.uniform(.2,3.8); put(near,norm(leaves[int(a*SR):int((a+.6)*SR)]),t,v,rng.uniform(-.3,.3),.05,.25)
put(near,clip('impactSoft_heavy_001',0,None,.8,30,500),10.55,.42); put(near,clip('impactSoft_heavy_002',0,None,.9,30,500),11.0,.30); put(near,clip('clothBelt'),10.5,.12); put(near,clip('cloth1'),10.75,.2)
# ---- running down the bank ----
x=load('4-218304-A'); w=int(.03*SR); e=np.convolve(x**2,np.ones(w)/w,'same'); pk=[]; q=e.copy()
for _ in range(7): i=int(q.argmax()); pk.append(i); q[max(0,i-SR//3):i+SR//3]=0
for i,t in enumerate(np.arange(11.95,17.0,.31)):
    p=pk[rng.integers(len(pk))]; s=norm(x[max(0,p-int(.05*SR)):p+int(.22*SR)]); put(near,band(rate(s,.9),80,5000),t,.17*rng.uniform(.75,1),.1*(-1)**i); put(near,clip('impactSoft_heavy_003',0,.2,1.1,40,400),t+.02,.09)
    if i%2: put(near,clip('clothBelt2' if i%4==1 else 'cloth3',0,.4,1.1),t+.08,.045,.2)
    for sp,vv in ((-.5,.05),(-.7,.035)): put(near,band(s,150,2500),t+rng.uniform(.05,.25),vv,sp)
def breath(B,f,a,b,t,v,r=1,hi=5000): put(B,clip(f,a,b,r,180,hi),t,v,0,.12,.25)
breath(near,'1-30709-A',0,4.9,12.0,.10,1.05); breath(near,'1-30709-A',0,3.2,17.2,.075,.95); breath(near,'4-205526-A',0,4.8,20.6,.06,.92); breath(near,'4-205526-A',0,4.8,24.4,.10,.86); breath(near,'4-205526-A',0,4.6,29.0,.13,.78)
# ---- down along the tree ----
for t,v in ((30.7,.10),(31.2,.13),(31.8,.15),(32.4,.12)): put(near,clip('cloth1',0,None,.72,90,3000),t,v,.15,.08,.2); a=rng.uniform(.2,3.5); put(near,norm(leaves[int(a*SR):int((a+.7)*SR)]),t+.1,.05,-.1,.15,.3)
put(near,clip('impactSoft_heavy_004',0,None,.7,30,380),32.9,.30); put(near,clip('clothBelt',0,None,.8),32.95,.08); put(near,norm(leaves[int(1.1*SR):int(1.8*SR)]),32.95,.10,0,.04,.4)

# ---- the operating room: a cellar, a generator behind the wall ----
bed(room,band(load('3-128160-A'),40,260),[(0,0),(35.0,0),(35.6,.022),(72,.020),(76,.008),(79,0),(DUR+1,0)],.03); bed(room,band(load('machine_11'),150,1200),[(0,0),(35,0),(35.6,.006),(72,.006),(77,0),(DUR+1,0)],.21)
farr=lambda t,v: put(room,clip('4-161519-A',1.3,4.4,.75,22,170),t,v,-.3,.2,1.6)
farr(37.9,.12); farr(52.3,.10); farr(65.7,.12)
ting=lambda f,t,v,r=1,p=0,b=None: put(near,clip(f,0,b,r,250,9000),t,v,p,.001,.12)
ting('impactMetal_light_001',36.6,.035,1.1,.4); ting('metalClick',37.3,.05,1,.3); ting('impactMetal_light_003',39.2,.028,.9,.4); put(near,clip('cloth2',0,None,.9),35.9,.07); put(near,clip('cloth3'),38.4,.06)
for t in (40.55,41.0,41.56,42.05): put(near,clip('Small_Knife_-_Scrape_1',.45*.42,None,1.25,900,9000),t-.1,.085,.05,.01,.05); put(near,clip('Cut_Paper_2',.1,.5,.75,250,5000),t-.14,.09,0,.03,.1)
for f,t,v,r in (('cloth1',42.3,.16,.85),('cloth3',42.9,.15,.8),('cloth2',43.6,.10,.9),('cloth4',44.8,.06,.9),('clothBelt2',46.0,.03,.9),('cloth1',47.25,.13,.7),('cloth3',47.8,.13,.7),('cloth1',48.4,.10,.65)): put(near,clip(f,0,None,r,70,4500),t,v,0,.04,.12)
put(near,clip('impactSoft_heavy_002',0,None,.8,30,300),48.55,.13)
for t in (49.7,50.6,51.5,52.4,53.2): put(near,clip('cloth4',0,None,.62,150,3000),t,.05,.1,.12,.2); put(near,clip('mud_09',0,None,.7,200,2600),t+.12,.018,0,.08,.2)
for t,v in ((56.1,.045),(57.0,.055),(57.7,.04)): put(near,clip('mud_14',0,None,.75,120,2800),t,v,0,.05,.15)
ting('impactMetal_light_002',55.5,.03,1.4,.3)
ting('impactMetal_light_000',59.38,.26,1.15); ting('metal_hit_02',59.385,.10,1.0); ting('impactMetal_light_004',59.53,.12,1.35); ting('impactMetal_light_002',59.62,.05,1.6); ting('impactMetal_light_001',59.69,.025,1.7)
for t in (60.9,63.0,65.1,67.2): ting('metalClick',t,.045,1.25,.15); put(near,clip('cloth4',0,None,1.3,600,6000),t+.45,.016,0,.08,.15)
ting('impactMetal_light_003',68.1,.03,1.2,.4)
breath(near,'4-207116-A',0,4.9,50.0,.035,.95,1800); breath(near,'4-207116-A',0,4.9,62.0,.035,.95,1800); breath(near,'4-205526-A',0,4.7,68.6,.12,.75); breath(near,'4-205526-A',0,4.7,74.2,.10,.68,3000)

# ---- into the eye: his heart, then the steppe, then a horse at a gallop ----
t=73.6; k=0
while t<82.2:
    v=.30*np.interp(t,[73.6,76,80,82.2],[.35,1,1,.3]); put(near,clip('impactSoft_heavy_000',0,None,.7,25,260),t,v); put(near,clip('impactSoft_heavy_002',0,None,.8,25,260),t+.30,v*.62); t+=1.02
bed(out_,band(load('loop-wind'),50,2600),[(0,0),(85.6,0),(88.6,.024),(DUR,.030),(DUR+1,.030)],1.7)
H=json.load(open(BK+'/bank.json'))['clips']['hoof']; bank=load('bank'); t=80.2; i=0
while t<86.3:   # the horse is reined in: the gallop breaks, a few steps, and it stands
    a,d=H[rng.integers(len(H))]; v=np.interp(t,[80.2,83.2,84.4,86.3],[.05,.42,.44,.18]); put(out_,band(norm(bank[int((a+.03)*SR):int((a+d+.03)*SR)]),40,np.interp(t,[80,84.5],[500,5000])),t+[0,.12,.24][i%3],v*[.8,.9,1.1][i%3],np.interp(t,[80,85.6],[-.5,0])); i+=1
    if i%3==0: t+=.50 if t<83.9 else .72
K=json.load(open(BK+'/bank.json'))['clips']; one=lambda n,i: bank[int((K[n][i][0]+.02)*SR):int((K[n][i][0]+K[n][i][1]+.02)*SR)]
put(out_,norm(one('snort',0)),87.7,.13,.2,.02,.2); put(out_,band(norm(one('leather',0)),80,4000),86.7,.07,-.1,.02,.1)

# after the close blast the ears close for a while and open slowly
def muffle(B,a,b,lo=420):
    i,j=int(a*SR),int(b*SR); y=np.stack([band(c[i-SR:j+SR],0,lo)[SR:SR+j-i] for c in B]); k=np.interp(np.linspace(0,1,j-i),[0,.06,.55,1],[0,.92,.8,0]); B[:,i:j]=B[:,i:j]*(1-k)+y*k*1.25
muffle(out_,9.75,12.3); muffle(near,9.9,12.0,900)
near*=env([(0,1),(35,1),(35.1,1.75),(73,1.75),(74,1),(DUR+1,1)]) # small things on the table are heard close
# the cellar answers a little
ir=rng.normal(size=int(.32*SR))*np.exp(-np.arange(int(.32*SR))/(.07*SR)); ir=band(ir,200,2600); ir/=np.sqrt((ir**2).sum()); a,b=int(35*SR),int(76*SR)
for c in (0,1): s=near[c,a:b]; n=len(s)+len(ir); near[c,a:b]+=.22*np.fft.irfft(np.fft.rfft(s,n)*np.fft.rfft(np.roll(ir,c*37),n))[:b-a]
M=(out_+room+near)*1.5; M=np.tanh(M*1.1)/1.1; e=env([(0,0),(.25,1),(DUR-.35,1),(DUR,.0),(DUR+1,0)]); M=(M*e)[:,:int(DUR*SR)]
w=wave.open(OUT,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(M,-1,1)*32000).T.astype('<i2').tobytes()); w.close()
L=(M**2).mean(0); print(' '.join('%d:%d'%(i,round(10*np.log10(L[i*SR:(i+1)*SR].mean()+1e-9))) for i in range(int(DUR))))
