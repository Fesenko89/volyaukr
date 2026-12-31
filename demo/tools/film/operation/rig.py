# the two medics: bodies with real fingers, posed by hand targets. Everything is computed here, bone by bone, without constraints
import bpy,math,random,numpy as np
from mathutils import Vector as V, Matrix as M, Quaternion as Q
HERO='/home/user/repos/volyaukr/demo/models/hero.glb'
def sm(a,b,x): t=max(0,min(1,(x-a)/(b-a) if b!=a else float(x>=a))); return t*t*(3-2*t)
def lerp(a,b,t): return a+(b-a)*t
def key(t,ks):
    """ks: [(time,value)…] eased between; value may be a tuple"""
    if t<=ks[0][0]: return ks[0][1]
    for (a,x),(b,y) in zip(ks,ks[1:]):
        if t<=b:
            u=sm(a,b,t); return tuple(lerp(p,q,u) for p,q in zip(x,y)) if isinstance(x,(tuple,list)) else lerp(x,y,u)
    return ks[-1][1]
def frame(f,n,side):
    """hand axes from the direction of the fingers and the side the palm looks at"""
    y=V(f).normalized(); n=V(n); n=(n-y*n.dot(y)).normalized(); x=-n if side=='R' else n; z=x.cross(y); return M((x,y,z)).transposed()
FN=('index','middle','ring','pinky')
def grip(curl,spread=(6,1,-4,-9),thumb=((10,0,-10),(12,0,0),(10,0,0))): return dict(curl=curl,spread=spread,thumb=thumb)
G={
 'open':grip(((8,10,6),(8,10,6),(10,12,8),(12,14,8)),thumb=((4,0,-14),(6,0,0),(6,0,0))),
 'flat':grip(((22,18,8),(22,18,8),(24,18,8),(26,20,10)),(5,1,-3,-7),((14,0,-16),(12,0,0),(8,0,0))),
 'hook':grip(((40,48,28),(44,50,30),(48,52,30),(50,54,30)),thumb=((18,0,-20),(18,0,0),(14,0,0))),
 'pinch':grip(((48,42,22),(56,50,28),(66,60,34),(70,64,34)),(2,1,-2,-4),((22,0,-34),(18,0,0),(12,0,0))),
 'shear':grip(((34,34,16),(58,56,28),(66,58,30),(70,60,30)),(3,1,-2,-4),((22,0,-36),(16,0,0),(10,0,0))),
 'holder':grip(((30,38,20),(62,58,30),(70,62,32),(74,64,32)),(3,1,-2,-4),((24,0,-30),(18,0,0),(12,0,0))),
 'fist':grip(((66,72,40),(70,76,42),(72,78,42),(74,78,42)),thumb=((34,0,-10),(30,0,0),(26,0,0))),
}
def gmix(a,b,k):
    A,B=G[a],G[b]; return dict(curl=[[lerp(p,q,k) for p,q in zip(x,y)] for x,y in zip(A['curl'],B['curl'])],spread=[lerp(p,q,k) for p,q in zip(A['spread'],B['spread'])],thumb=[[lerp(p,q,k) for p,q in zip(x,y)] for x,y in zip(A['thumb'],B['thumb'])])
def loc(m): return m.to_translation()
import sys as _sy; WRIST=getattr(_sy.modules['__main__'],'SH','') in('open','cut','near','turn','wipe'); print('WRIST',WRIST)
class Medic:
    def __init__(s,name,mats,scale=1.05,wide=1.0,cap='tied',G=None):
        s.G=G
        old=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=HERO); new=[o for o in bpy.data.objects if o not in old]
        s.name=name; s.arm=next(o for o in new if o.type=='ARMATURE'); s.arm.animation_data_clear(); s.arm.name=name; s.scale=scale; s.wide=wide; s.parts=[s.arm]
        for o in list(new):
            if o.type!='MESH': continue
            n=o.name.split('.')[0]
            if n in ('hero_felt','hero_gold','hero_trim','hero_hair','Icosphere'): bpy.data.objects.remove(o,do_unlink=True); continue
            s.parts.append(o); setattr(s,n[5:],o)
        b=s.arm.data.bones; s.rest={x.name:x.matrix_local.copy() for x in b}; s.par={x.name:x.parent.name if x.parent else None for x in b}; s.rel={n:(s.rest[s.par[n]].inverted()@m if s.par[n] else m.copy()) for n,m in s.rest.items()}
        s.order=[]; [s.order.append(x.name) for x in b if not x.parent]; i=0
        while i<len(s.order): s.order+= [c.name for c in b[s.order[i]].children]; i+=1
        for p in s.arm.pose.bones: p.rotation_mode='QUATERNION'
        s.cloth(mats,cap); s.off={}
    def cloth(s,mt,cap):
        gown,glove,skinm,capm,maskm,boot=mt
        def only(o,m): o.data.materials.clear(); o.data.materials.append(m)
        only(s.caftan,gown); only(s.trousers,gown)
        import bmesh
        # one skin of cloth without cuts at the seams of the drawing, or the folds tear its edge into teeth
        bm=bmesh.new(); bm.from_mesh(s.caftan.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-4); be=[e for e in bm.edges if e.is_boundary and min(v.co.z for v in e.verts)>1.49 and max(abs(v.co.x) for v in e.verts)<.12]; v0=be[0].verts[0]; ring=[v0]; ec=set(be); cur=v0
        while True:
            e=next((e for e in cur.link_edges if e in ec),None)
            if e is None: break
            ec.discard(e); cur=e.other_vert(cur); ring.append(cur)
        for _ in range(6):
            q=[(ring[i-1].co+ring[(i+1)%(len(ring)-1)].co)/2 for i in range(len(ring)-1)]
            for v,p in zip(ring,q): v.co=v.co.lerp(p,.5)
        NECK=[v.co.copy() for v in ring[:-1]]; bm.to_mesh(s.caftan.data); bm.free()
        bm=bmesh.new(); bm.from_mesh(s.leather.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z>.55],context='VERTS'); bm.to_mesh(s.leather.data); bm.free(); only(s.leather,boot)
        # gloves are the skin of the hands, a little thicker
        sk=s.skin; gi={g.index for g in sk.vertex_groups if g.name.startswith('Fist') or g.name[:5] in('index','middl','ring_','pinky','thumb')}
        sk.data.materials.clear(); sk.data.materials.append(skinm); sk.data.materials.append(glove); H=set()
        for v in sk.data.vertices:
            w=sum(g.weight for g in v.groups if g.group in gi)
            if w>.35 or abs(v.co.x)>.60: H.add(v.index)
        for p in sk.data.polygons: p.material_index=1 if all(i in H for i in p.vertices) else 0; p.use_smooth=True
        for v in sk.data.vertices:
            if v.index in H: v.co+=v.normal*.0009
        for o in (s.caftan,s.trousers,sk,s.leather):
            for p in o.data.polygons: p.use_smooth=True
            m=o.modifiers.new('sub','SUBSURF'); m.levels=0; m.render_levels=2 if o is not s.caftan else 3
        if True: # folds of cloth: fine displacement over the real mesh, stronger at the elbow and the waist
            tx=bpy.data.textures.new(s.name+'fold','CLOUDS'); tx.noise_scale=.16; tx.noise_depth=2; em=bpy.data.objects.new('fd',None); bpy.context.scene.collection.objects.link(em); em.scale=(.42,.62,1.9); em.parent=s.arm; d=s.caftan.modifiers.new('fold','DISPLACE'); d.texture=tx; d.strength=.026; d.mid_level=.5; d.texture_coords='OBJECT'; d.texture_coords_object=em
            s.caftan.modifiers.move(len(s.caftan.modifiers)-1,1) if 0 else None; so=s.caftan.modifiers.new('thick','SOLIDIFY'); so.thickness=.0018; so.offset=1
        s.extra=[]
        from mathutils.bvhtree import BVHTree
        T=s.visage('Лікар' if cap=='tied' else 'Лікарка'); hc=V((0,.02,1.70))
        def ray(d): 
            d=V(d).normalized(); h=T.ray_cast(hc+d*.4,-d); return h[0] if h[0] else hc+d*.095
        def shell(nu,nv,f,mat,name,th=.0012):
            me=bpy.data.meshes.new(name); P=[f(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)]; F=[(j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i) for j in range(nv) for i in range(nu)]; me.from_pydata(P,[],F); me.update(); o=bpy.data.objects.new(s.name+name,me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat); [setattr(p,'use_smooth',True) for p in me.polygons]; so=o.modifiers.new('t','SOLIDIFY'); so.thickness=th; so.offset=1; g=o.vertex_groups.new(name='Head'); g.add(range(len(P)),1,'REPLACE'); a=o.modifiers.new('a','ARMATURE'); a.object=s.arm; o.parent=s.arm; sb=o.modifiers.new('s','SUBSURF'); sb.render_levels=1; sb.levels=0; s.extra.append(o); return o
        r=random.Random(3 if cap=='tied' else 8)
        def capf(u,v):
            a=u*math.tau; e=lerp(math.radians(16+(8*math.cos(a) if True else 0)),math.pi/2,v**.9); d=V((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e))); p=ray(d); puff=(.006+.010*math.sin(v*math.pi)) if cap=='tied' else (.008+.034*math.sin(min(1,v*1.25)*math.pi)**.8*(1+.35*math.cos(a+math.pi)))
            puff+=(.0022 if cap=='tied' else .004)*math.sin(a*(9 if cap=='tied' else 19)+2.2*math.sin(v*7))*math.sin(v*math.pi)*(1-v*.5); return p+d*puff
        import sys as _s, numpy as _n; LEAN=__import__('os').environ.get('SHOT')=='lean'
        if LEAN:
            capf0=capf
            def capf(u,v):   # sits low, a finger above the brows, gathered by its band
                a=u*math.tau; e=lerp(math.radians(3+11*max(0,math.cos(a))**.7-15*max(0,-math.cos(a))),math.pi/2,v**.85); d=V((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e))); p=ray(d); k=min(1,v*7); return p+d*(.0035+.020*math.sin(min(1,v*1.1)*math.pi)**.7*k+.0030*math.sin(a*34+1.5*math.sin(a*5))*k*(1-v)**1.5+.004*math.sin(a*6+v*7)*math.sin(v*math.pi)-.0025*math.exp(-((v-.045)/.018)**2))
        shell(72 if not LEAN else 260,22 if not LEAN else 46,capf,capm,'cap')
        def maskf(u,v):
            a=(u-.5)*2*1.28; e=lerp(-.72,-.215+.185*max(0,1-abs(a)*2.5),v); d=V((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e))); p=ray(d); pl=.0016*abs(math.sin(v*math.pi*4)); return p+d*(.0035+.009*max(0,1-abs(a)/1.0)*math.sin(min(1,v*1.0)*math.pi)**.6+pl)
        if LEAN:
            # a real mask stands off the lips like a tent: it touches only the bridge of the nose, the cheeks and the chin
            from scipy.ndimage import gaussian_filter as _gf, maximum_filter as _mf
            NU,NV=64,48; A_=lambda u:(u-.5)*2*1.30; E_=lambda u,v:lerp(-.80+.10*abs(A_(u))**2,-.205+.165*math.exp(-(A_(u)/.26)**2)-.05*abs(A_(u)),v)
            R_=_n.array([[(ray((math.sin(A_(i/NU))*math.cos(E_(i/NU,j/NV)),-math.cos(A_(i/NU))*math.cos(E_(i/NU,j/NV)),math.sin(E_(i/NU,j/NV))))-hc).length for i in range(NU+1)] for j in range(NV+1)]); S_=_gf(_mf(R_,(15,11),mode='nearest'),(6,5),mode='nearest'); jj=_n.linspace(0,1,NV+1)[:,None]; ii=abs(_n.linspace(-1,1,NU+1))[None]; w=_n.clip(_n.minimum(jj/.16,(1-jj)/.20),0,1)*_n.clip((1-ii)/.30,0,1); w=w*w*(3-2*w); R2=_n.maximum(R_*(1-w)+S_*w,R_+.0012+.0055*w)
            pl=lambda v,ph:(lambda q:q*q*(3-2*q))(max(0,min(1,((v*1.0+ph)%1)*3.2))) if False else 0
            def maskf(u,v):
                x=u*NU; y=v*NV; i=min(NU-1,int(x)); j=min(NV-1,int(y)); fx,fy=x-i,y-j; rr=(R2[j,i]*(1-fx)+R2[j,i+1]*fx)*(1-fy)+(R2[j+1,i]*(1-fx)+R2[j+1,i+1]*fx)*fy; a,e=A_(u),E_(u,v); d=V((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e))); fold=0
                for c in(.32,.50,.68): q=(v-c-.012*math.sin(a*3+c*9))/.055; fold+=(.0026*(1-q) if 0<=q<1 else .0026*max(0,1+q*9) if -.11<q<0 else 0)*(.45+.55*min(1,abs(a)/.7))
                return hc+d*(rr+.0022+fold+.0012*math.sin(a*11+v*5)*math.sin(v*math.pi)*abs(a))
            shell(150,110,maskf,maskm,'mask',.0009)
        else: shell(36,22,maskf,maskm,'mask',.0009)
        def strap(e0,e1,nm):
            def f(u,v): a=lerp(1.24,math.tau-1.24,u); e=lerp(e0,e1,math.sin(u*math.pi)**.7)+(v-.5)*.045; d=V((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e))); return ray(d)+d*.0025
            shell(48,1,f,maskm,nm,.0006)
        strap(-.08,.32,'st1'); strap(-.66,-.45,'st2')
        def neckf(u,v):
            a=u*math.tau; rr=lerp(.056,.118,v**1.3); return V((math.sin(a)*rr*1.12,.034-math.cos(a)*rr*(.92 if math.cos(a)<0 else .80),1.548-.052*v**.8-(.018*max(0,math.cos(a))*v)))
        nk=shell(48,8,neckf,gown,'neck',.002); nk.vertex_groups['Head'].name='Chest'
        # the knitted band of the neck, sewn over the edge
        nr=len(NECK); cc_=sum(NECK,V())/nr; pr=[(-.0045,-.0125),(.0045,-.011),(.0075,-.003),(.0060,.0045),(.0005,.0070),(-.0050,.0045),(-.0065,-.003)]; P=[]
        pr=[(a_*.5,b_*.6) for a_,b_ in pr] if __import__('os').environ.get('SHOT','').startswith('ep') or __import__('sys').argv[1].startswith('ep') else pr
        for (ou,h_) in pr:
            for p in NECK: d=(p-cc_); d.z=0; d.normalize(); P.append(p+d*(ou+.004)+V((0,0,h_+.002)))
        me=bpy.data.meshes.new('band'); m_=len(pr); me.from_pydata(P,[],[(i*nr+k,i*nr+(k+1)%nr,((i+1)%m_)*nr+(k+1)%nr,((i+1)%m_)*nr+k) for i in range(m_) for k in range(nr)]); me.materials.append(gown); [setattr(p,'use_smooth',True) for p in me.polygons]; o=bpy.data.objects.new(s.name+'band',me); bpy.context.scene.collection.objects.link(o); g=o.vertex_groups.new(name='Chest'); g.add(range(len(P)),1,'REPLACE'); a=o.modifiers.new('a','ARMATURE'); a.object=s.arm; o.parent=s.arm; q=o.modifiers.new('s','SUBSURF'); q.render_levels=2; s.extra.append(o)
        # the hands of the old mesh go away, thin gloves on real hands come
        import bmesh as bm_, glove as GL_
        b_=bm_.new(); b_.from_mesh(sk.data); bm_.ops.delete(b_,geom=[v for v in b_.verts if abs(v.co.x)>.672 or v.co.z>1.44 and abs(v.co.x)<.15],context='VERTS'); b_.to_mesh(sk.data); b_.free()
        s.extra+=GL_.attach(bpy,s,glove,3 if cap=='tied' else 11,cap!='tied')
        s.parts+=s.extra
    def visage(s,who):
        """a real head under the cap and the mask: skin, eyes, lids, brows"""
        import numpy as np,sys; sys.path.insert(0,'/tmp/claude-0/s/902522923698/scratchpad/film/rd'); import head as HD; from mathutils.bvhtree import BVHTree; g=s.G; N,sp=g['N'],g['setp']; link=bpy.context.scene.collection.objects.link; s.HD=HD; H=s.H=HD.Head(who,link,5.05,1.75); H.dirt=.02; tm,to=HD.teeth(N,sp); a=HD.skin(N,H,sp).m; [H.me.materials.append(q) for q in(a,a,tm,to)]; who=='Лікарка' and H.W.update(iris=((.060,.045,.026),(.150,.115,.070))); HD.eyes(N,H,sp,link); _l=__import__('os').environ.get('SHOT')=='lean'; _l and H.W.update(mel=.90,red=.25); s.hair=HD.Hair(H,link,helmet=True,k=1. if _l else .6)
        if _l: _r=s.hair.hc.attributes['radius'].data; _q=np.empty(len(_r),np.float32); _r.foreach_get('value',_q); _r.foreach_set('value',_q*1.2)
        s.d=V((0,-.0040,.0005)); o=H.ob; y=H.X[:,1]
        he=np.clip((y-1.545)/.05,0,1); ch=np.clip((1.535-y)/.04,0,1); 
        for n,w in(('Head',he),('Chest',ch),('Neck',1-he-ch)):
            q=o.vertex_groups.new(name=n); [q.add([int(i)],float(w[i]),'REPLACE') for i in np.where(w>.002)[0]]
        m=o.modifiers.new('a','ARMATURE'); m.object=s.arm; o.modifiers.move(len(o.modifiers)-1,0); o.parent=s.arm; s.extra.append(o); s.look(0,first=True); Q=[tuple(v) for v in (H.bl(H.X)+np.array(s.d)).tolist()]; return BVHTree.FromPolygons(Q,H.body)
    def look(s,t,first=False,yaw=0,pitch=-.30):
        """eyes on the work, a blink now and then"""
        import numpy as np; H=s.H; u=(t+(1.1 if s.name=='D' else 2.3))%3.1; bl=max(0,1-abs(u-1.)/.09); lid=max(.20,min(1,bl*1.2)); e=dict(shutL=lid,shutR=lid,slit=.10,frown=.30) if __import__('os').environ.get('SHOT')!='lean' else dict(shutL=max(.20,bl*1.2 if bl*1.2<1 else 1),shutR=max(.20,bl*1.2 if bl*1.2<1 else 1),frown=.04,worry=.45); e.update(getattr(s,'sayE',{})); Y=H.pose(**e); H.me.vertices.foreach_set('co',(H.bl(Y)+np.array(s.d)).astype(np.float32).ravel()); H.me.update(); s.HD.gaze(H,yaw,pitch); s.hair.set(e)
        if first: return
        A=s.W['Head']@s.rest['Head'].inverted()@M.Translation(s.d); s.hair.ob.parent=None if __import__('os').environ.get('SHOT')=='lean' else s.hair.ob.parent; s.hair.ob.matrix_world=A@M(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1))) if __import__('os').environ.get('SHOT')=='lean' else A
        for o,_ in H.eyes: B=o.matrix_basis.copy(); o.parent=None; o.matrix_world=A@B
    def show(s,on):
        for o in s.parts: o.hide_render=not on
    def fingers(s,m,side,g,W):
        sd=side.lower(); fx=1
        def go(n,q):
            W[n]=W[s.par[n]]@s.rel[n]@q.to_matrix().to_4x4(); s.basis[n]=q
        sg=1 if side=='R' else -1
        for i,f in enumerate(FN):
            for j in range(3):
                q=Q((1,0,0),math.radians(g['curl'][i][j]));
                if j==0: q=Q((0,0,1),math.radians(-sg*g['spread'][i]))@q
                go(f'{f}_0{j+1}_{sd}',q)
            go(f'{f}_04_leaf_{sd}',Q())
        for j in range(3): x,y,z=g['thumb'][j]; go(f'thumb_0{j+1}_{sd}',Q((0,0,1),math.radians(sg*z))@Q((0,1,0),math.radians(sg*y))@Q((1,0,0),math.radians(x)))
        go(f'thumb_04_leaf_{sd}',Q())
    def local(s,side,g):
        """finger tips and other points of a grip, measured from the wrist in the axes of the hand"""
        W={'Fist.'+side:M()}; s.basis={}; s.fingers(None,side,g,W); sd=side.lower(); t=lambda n: loc(W[n])*s.scale; r={'index':t('index_04_leaf_'+sd),'middle':t('middle_04_leaf_'+sd),'ring':t('ring_04_leaf_'+sd),'thumb':t('thumb_04_leaf_'+sd),'mid2':t('middle_02_'+sd),'mid3':t('middle_03_'+sd),'ring2':t('ring_02_'+sd),'ind2':t('index_02_'+sd),'ind1':t('index_01_'+sd)}
        pal=V((0,.055,0)); r['palm']=pal; return r
    def fit(s,side,g,to,off=(0,0,0),n=1500):
        """bends the thumb until its tip lies at another point of the hand"""
        import copy; r=random.Random(5); g=copy.deepcopy(g); g['thumb']=[list(x) for x in g['thumb']]; off=V(off); best=1e9; bt=g['thumb']; st=26
        for i in range(n):
            c=[[p+r.gauss(0,st) for p in x] for x in bt]; c[1][1]=c[2][1]=c[1][2]=c[2][2]=0; c[0][0]=max(-20,min(60,c[0][0])); c[0][1]=max(-50,min(50,c[0][1])); c[0][2]=max(-75,min(15,c[0][2])); c[1][0]=max(-5,min(60,c[1][0])); c[2][0]=max(-10,min(60,c[2][0])); g['thumb']=c; L=s.local(side,g); d=(L['thumb']-(L[to]+off)).length
            if d<best: best=d; bt=c
            st=max(2,st*.996)
        g['thumb']=bt; g['err']=best; return g
    def pose(s,p):
        """p: at(x,y), yaw (looks along), lean, turn, neck(pitch,turn,tilt), R/L: dict(T,rot,off,g,pole)"""
        A=M.Translation((p['at'][0],p['at'][1],p.get('z',0)))@M.Rotation(p['yaw'],4,'Z')@M.Diagonal((s.scale*s.wide,s.scale,s.scale,1)); A0=M.Translation((p['at'][0],p['at'][1],p.get('z',0)))@M.Rotation(p['yaw'],4,'Z')@M.Scale(s.scale,4); s.arm.matrix_world=A0
        W={}; s.basis={}; ln=p.get('lean',.3); tw=p.get('twist',0); sd=p.get('side',0); hd=p.get('neck',(.35,0,0)); br=p.get('breath',0)
        # local X of the spine bones is the world X, Y points up, so bending forward is a turn about X
        for n in s.order:
            q=Q()
            if n in('Abdomen','Torso','Chest'): k={'Abdomen':.36,'Torso':.36,'Chest':.28}[n]; q=Q((1,0,0),ln*k+(br if n=='Chest' else 0))@Q((0,1,0),tw*k)@Q((0,0,1),sd*k)
            elif n=='Hips': q=Q((1,0,0),ln*.22)
            elif n=='Neck': q=Q((1,0,0),hd[0]*.45)@Q((0,1,0),hd[1]*.45)
            elif n=='Head': q=Q((1,0,0),hd[0]*.55)@Q((0,1,0),hd[1]*.55)@Q((0,0,1),hd[2])
            elif n.startswith('UpperLeg'): q=Q((1,0,0),ln*.22)
            elif n.startswith('Shoulder'): q=Q((0,0,1),(-1 if n.endswith('L') else 1)*p.get('shrug',0))
            P=W[s.par[n]] if s.par[n] else A0; W[n]=P@s.rel[n]@q.to_matrix().to_4x4(); s.basis[n]=q
        s.miss={}
        for side in 'RL':
            h=p.get(side)
            if not h: s.hang(side,W,p); continue
            if WRIST: s.wrist(side,h,W)
            R=h['rot'].to_3x3(); T=V(h['T'])-R@V(h.get('off',(0,0,0))); u,l,f='UpperArm.'+side,'LowerArm.'+side,'Fist.'+side; S=loc(W[u]); a=s.rel[l].to_translation().length*s.scale; b=s.rel[f].to_translation().length*s.scale; d=T-S; D=d.length; s.miss[side]=max(0,D-(a+b)*.985); D=min(D,(a+b)*.985); d.normalize(); T=S+d*D; ca=(a*a+D*D-b*b)/(2*a*D); ca=max(-1,min(1,ca)); pole=V(h.get('pole',(0,0,-1))); pole=pole-d*pole.dot(d); pole.normalize(); E=S+d*a*ca+pole*a*math.sqrt(1-ca*ca)
            def aim(n,to,roll=0):
                P=W[s.par[n]]@s.rel[n]; r=P.to_quaternion(); y=r@V((0,1,0)); q=y.rotation_difference((to-loc(P)).normalized()); w=q@r
                if roll: w=w@Q((0,1,0),roll)
                W[n]=M.LocRotScale(loc(P),w,P.to_scale()); s.basis[n]=r.inverted()@w
            aim(u,E); aim(l,T)
            # the forearm turns with the hand: two thirds of the twist happen before the wrist
            r=W[l].to_quaternion(); want=R.to_quaternion(); rl=r.inverted()@want; tw_=2*math.atan2(rl.y,rl.w); tw_=(tw_+math.pi)%math.tau-math.pi; s.basis[l]=s.basis[l]@Q((0,1,0),tw_*.62); P=W[s.par[l]]@s.rel[l]; W[l]=P@s.basis[l].to_matrix().to_4x4()
            P=W[l]@s.rel[f]; r=P.to_quaternion(); s.basis[f]=r.inverted()@want; W[f]=M.LocRotScale(loc(P),want,P.to_scale()); s.fingers(None,side,h['g'],W)
        for n,q in s.basis.items(): s.arm.pose.bones[n].rotation_quaternion=q; 
        for n in s.basis: s.arm.pose.bones[n].location=(0,0,0); s.arm.pose.bones[n].scale=(1,1,1)
        s.W=W; return W
    def wrist(s,side,h,W):
        """no wrist bends further than a living one (55 degrees to the palm or back, 26 sideways): the hand turns after the forearm round the place its fingers hold"""
        u,l,f='UpperArm.'+side,'LowerArm.'+side,'Fist.'+side; S=loc(W[u]); a=s.rel[l].to_translation().length*s.scale; b=s.rel[f].to_translation().length*s.scale; R=h['rot'].to_3x3(); off=V(h.get('off',(0,0,0)))
        for _ in range(9):
            d=V(h['T'])-R@off-S; D=min(d.length,(a+b)*.985); d.normalize(); ca=max(-1,min(1,(a*a+D*D-b*b)/(2*a*D))); pole=V(h.get('pole',(0,0,-1))); pole=pole-d*pole.dot(d); pole.normalize(); E=d*a*ca+pole*a*math.sqrt(1-ca*ca); v=(R.transposed()@(d*D-E)).normalized()
            fx,fz=math.atan2(v.x,v.y),math.atan2(v.z,math.hypot(v.x,v.y)); e=math.hypot(fx/math.radians(55),fz/math.radians(26))
            if e<=.75: break
            k=(.75+.25*math.tanh((e-.75)/.25))/e; fx*=k; fz*=k; w=V((math.sin(fx)*math.cos(fz),math.cos(fx)*math.cos(fz),math.sin(fz))); q=w.rotation_difference(v); R=R@Q(q.axis,q.angle*.6).to_matrix()
        h['rot']=R
    def hang(s,side,W,p):
        q=Q((0,0,1),(-1.25 if side=='L' else 1.25)); n='UpperArm.'+side; s.basis[n]=q; W[n]=W[s.par[n]]@s.rel[n]@q.to_matrix().to_4x4(); s.fingers(None,side,G['open'],W)
    def pt(s,n): return loc(s.W[n])
