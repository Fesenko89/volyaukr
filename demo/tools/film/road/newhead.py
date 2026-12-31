# the new heads on the bodies of the film: exec'd by shot.py
import head as HD
NH=[]
class On:
    def __init__(s,k,near):
        s.k=k; s.who=m[k]['who'].split('#')[0]; s.H=H=HD.Head(s.who,w.col.objects.link,6.28,1.05); N,setp=w.g['N'],w.g['setp']; tm,to=HD.teeth(N,setp); a=HD.skin(N,H,setp); [H.me.materials.append(q) for q in(a.m,a.m,tm,to)]; HD.eyes(N,H,setp,w.col.objects.link); s.near=near
        s.hair=HD.Hair(H,w.col.objects.link,helmet=True,k=1. if near else .30)
        # the old head goes; the neck of the new one hides in the collar and follows the chest
        o,first,_=c.OB[k]; R=np.fromfile(f'{c.D}/{k}.rest',f4).reshape(-1,3)[first]; me=o.data; T=np.empty(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',T); T=T.reshape(-1,3); z=R[T]; bad=(z[:,:,1].min(1)>1.500)&(np.abs(z[:,:,0]).max(1)<.112); hid=c.N('none'); t=hid.add('ShaderNodeBsdfTransparent'); hid.k(t.outputs[0],next(x for x in hid.n if x.type=='OUTPUT_MATERIAL').inputs[0]); setattr(hid.m,'use_transparent_shadow',True) if hasattr(hid.m,'use_transparent_shadow') else None; setattr(hid.m.cycles,'use_transparent_shadow',True) if hasattr(getattr(hid.m,'cycles',None),'use_transparent_shadow') else None; print('shadow flag',getattr(hid.m,'use_transparent_shadow','-'),t.inputs[0].default_value[:]); me.materials.append(hid.m); mi=np.empty(len(T),np.int32); me.polygons.foreach_get('material_index',mi); mi[bad]=len(me.materials)-1; me.polygons.foreach_set('material_index',mi); me.update()
        s.Rb=np.stack([R[:,0],-R[:,2],R[:,1]],1); s.ch=np.where((R[:,1]>1.40)&(R[:,1]<1.53)&(np.abs(R[:,0])<.14))[0]; y=np.clip((1.585-H.X[:,1])/.07,0,1); s.w=(y*y*(3-2*y))[:,None]; print('head on',k,s.who,'old faces hidden',int(bad.sum()),flush=True)
        s.ph=(sum(map(ord,m[k]['who']))%17)/17.
        from scipy.spatial import cKDTree; s.tr=cKDTree(H.X)
    def mood(s,t):
        """strengths of the muscles at time t: talk, breath, a blink now and then"""
        e={}; op=max([0]+[talk(t,L) for q,L in K.get('say',[]) if q==s.who])/.011; 
        if op>.01: e['open']=.17*op; e['part']=.12*op; e['round']=max(0,nz(t,41,5))*.6*op; e['pain']=max(0,-nz(t,41,5))*.5*op
        e['open']=e.get('open',0)+.018+.012*math.sin(t*2.6+s.ph*6); sm_=K.get('smile',lambda t:0)(t)/.0030
        if sm_>0 and s.who=='Олесь': e['smile']=.55*sm_
        lid=K['lids'](t) if 'lids' in K and s.who=='Олесь' else 0; u=((t+s.ph*2.7)%2.7); bl=max(0,1-abs(u-.9)/.085) if lid<.2 else 0; lid=max(lid,min(1,bl*1.25)); e['shutL']=e['shutR']=lid; e['slit']=K.get('sq',.04)*(1-lid); e['frown']=K.get('frown',.45)*(1-.6*max(0,min(1,sm_))); e['worry']=K.get('worry',0.); return e
    def set(s,P,X0,t):
        """P: points of the old body now; X0: what moves the whole man"""
        k=s.k; Hm,o_,_=headM(k,P); e=s.mood(t); Y=s.H.pose(**e); a,b=s.Rb[s.ch],P[s.ch]; ca,cb=a.mean(0),b.mean(0); U,_s,Vt=np.linalg.svd((a-ca).T@(b-cb)); d=np.sign(np.linalg.det(Vt.T@U.T)); T=Vt.T@np.diag([1,1,d])@U.T; Q=s.H.bl(Y); Wt=(Q-ca)@T.T+cb; L=(Wt-o_)@Hm; Q2=Q*(1-s.w)+L*s.w
        s.H.me.vertices.foreach_set('co',Q2.astype(f4).ravel()); s.H.me.update(); ex=Q2-Q; ex=np.stack([ex[:,0],ex[:,2],-ex[:,1]],1); s.hair.set(e,ex); s.D=Q2-s.H.bl(s.H.X); gz=c.gaze; HD.gaze(s.H,(gz[0]/.0165)+.05*nz(int(t*1.3+s.ph*9),51),(gz[1]/.0165)+.03*nz(int(t*1.3+s.ph*9),52))
        A=M(Hm.tolist()).to_4x4(); A.translation=V(o_.tolist()); return X0@A
    def shift(s,Y):
        """how the skin under points of the strap has moved"""
        X=np.stack([Y[:,0],Y[:,2],-Y[:,1]],1); d,j=s.tr.query(X,k=4); q=1/(d+1e-3); q/=q.sum(1)[:,None]; return (s.D[j]*q[:,:,None]).sum(1)
    def show(s,v):
        for o in [s.H.ob,s.hair.ob]+[e[0] for e in s.H.eyes]: o.hide_render=not v
