# a real head: the MakeHuman base mesh and its shapes (CC0), scaled into the place of the game's head. Units: metres; x, y up, z forward
import numpy as np, os, pickle
MH='/home/user/makehumancommunity/makehuman/makehuman/data'; CA='/tmp/claude-0/s/902522923698/scratchpad/film/mh'
f4=np.float32
def base():
    fn=CA+'/base.pkl'
    if os.path.exists(fn): return pickle.load(open(fn,'rb'))
    V=[];U=[];F=[];FT=[];G=[];g='';
    for L in open(MH+'/3dobjs/base.obj'):
        q=L.split()
        if not q: continue
        if q[0]=='v': V.append([float(x) for x in q[1:4]])
        elif q[0]=='vt': U.append([float(x) for x in q[1:3]])
        elif q[0]=='g': g=q[1]
        elif q[0]=='f': a=[p.split('/') for p in q[1:]]; F.append([int(p[0])-1 for p in a]); FT.append([int(p[1])-1 for p in a]); G.append(g)
    r=(np.array(V),np.array(U),F,FT,np.array(G)); pickle.dump(r,open(fn,'wb')); return r
_t={}
def target(n):
    if n in _t: return _t[n]
    I=[];D=[]
    for L in open(f'{MH}/targets/{n}.target'):
        q=L.split()
        if len(q)==4 and q[0][0]!='#': I.append(int(q[0])); D.append([float(x) for x in q[1:]])
    _t[n]=(np.array(I,int),np.array(D).reshape(-1,3)); return _t[n]
def shape(mix):
    P=base()[0].copy()
    for n,w in mix.items():
        if w: i,d=target(n); P[i]+=d*w
    return P
E='expression/units/caucasian/'
if __name__=='__main__':
    V,U,F,FT,G=base(); 
    P=shape({'macrodetails/caucasian-male-young':1,'macrodetails/universal-male-young-averagemuscle-averageweight':1})
    for n in np.unique(G):
        if not n.startswith('joint') or 'eye' in n or 'head' in n or 'neck' in n or 'mouth' in n: i=np.unique(np.concatenate([F[k] for k in np.where(G==n)[0]])); print(n,len(i),P[i].min(0).round(3),P[i].max(0).round(3))
    b=np.unique(np.concatenate([F[k] for k in np.where(G=='body')[0]])); c=b[(abs(P[b,0])<.004)&(P[b,1]>5.5)&(P[b,2]>.4)]; c=c[np.argsort(-P[c,1])]; print([(int(i),round(P[i,1],3),round(P[i,2],3)) for i in c])
