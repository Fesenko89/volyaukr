"""Smooths the places where the simulated caftan (models/wear.glb) folded over itself: there the triangles look inside and shone as grey holes.
   python3 wear_fix.py ../../models/wear.glb   (positions and normals are written back in place, nothing else changes)"""
import sys,json,struct,numpy as np
f=sys.argv[1]; b=bytearray(open(f,'rb').read()); n=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+n]); o0=28+n
T={5126:('<f4',4,3),5123:('<u2',2,1),5125:('<u4',4,1),5120:('i1',1,3),5122:('<i2',2,3)}
def view(i):
    a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; t,z,c=T[a['componentType']]; st=v.get('byteStride',z*c); return np.ndarray((a['count'],c),t,b,o0+v.get('byteOffset',0)+a.get('byteOffset',0),(st,z)),a
m=[m for m in J['meshes'] if m['name']=='wear_caftan'][0]['primitives'][0]
P,_=view(m['attributes']['POSITION']); N,na=view(m['attributes']['NORMAL']); I=view(m['indices'])[0].astype(int).reshape(-1,3); sc={5126:1,5120:127,5122:32767}[na['componentType']]
u,inv=np.unique(np.round(P.astype(float)*20000),axis=0,return_inverse=True); inv=inv.ravel(); W=np.zeros((len(u),3)); W[inv]=P; F=inv[I]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
E=np.unique(np.sort(np.r_[F[:,:2],F[:,1:],F[:,[0,2]]],1),axis=0); deg=np.bincount(E.ravel(),minlength=len(u)).astype(float)
def nb(X): s=np.zeros_like(X); np.add.at(s,E[:,0],X[E[:,1]]); np.add.at(s,E[:,1],X[E[:,0]]); return s/np.maximum(deg,1)[:,None]
def fnorm(): return np.cross(W[F[:,1]]-W[F[:,0]],W[F[:,2]]-W[F[:,0]])
def vnorm(fn): s=np.zeros_like(W); [np.add.at(s,F[:,k],fn) for k in range(3)]; return s/np.maximum(1e-12,np.linalg.norm(s,axis=1))[:,None]
N0=np.zeros_like(W); np.add.at(N0,inv,N.astype(float)/sc); N0/=np.maximum(1e-9,np.linalg.norm(N0,axis=1))[:,None]
up=W[:,1]>1.40; bad=((fnorm()*N0[F].mean(1)).sum(1)<0)&up[F].all(1); w=np.zeros(len(u)); w[F[bad]]=1; print('inside out',bad.sum())
for _ in range(9): w=np.maximum(w,nb(w[:,None])[:,0]*1.0)
w=np.clip(w*2.5,0,1)*(np.abs(W[:,0])>.13)
for _ in range(120): W+= (nb(W)-W)*.5*w[:,None]
fn=fnorm(); V=vnorm(fn); print('left',((fn*V[F].mean(1)).sum(1)<0)[up[F].all(1)].sum(),'moved',(w>.01).sum())
q=w[inv]>.01; P[q]=W[inv][q]; n2=V*np.minimum(1,w*3)[:,None]+N0*(1-np.minimum(1,w*3))[:,None]; n2/=np.maximum(1e-9,np.linalg.norm(n2,axis=1))[:,None]; N[q]=np.round(n2[inv][q]*sc) if sc>1 else n2[inv][q]
open(f,'wb').write(b)
