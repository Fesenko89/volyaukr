# the L200 in Blender: paint, glass, lamps, mud and all that is bolted on. build(...) gives the body (all hang on it) and four wheels
import bpy,math,os,numpy as np
from mathutils import Vector as V, Matrix as M
import l200 as L; f4=np.float32
B=lambda P: np.stack([P[:,0],-P[:,2],P[:,1]],1).astype(f4)
def mk(name,P,F,mats,link,smooth=True,norm=None,sharp=None):
    P=np.asarray(P,float); me=bpy.data.meshes.new(name)
    if isinstance(F,np.ndarray): me.vertices.add(len(P)); me.vertices.foreach_set('co',B(P).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel().astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,3,dtype=np.int32)); me.update(calc_edges=True)
    else: me.from_pydata(B(P).tolist(),[],F)
    if smooth: me.shade_smooth()
    if norm is not None: me.normals_split_custom_set_from_vertices(B(norm).tolist())
    if sharp: me.set_sharp_from_angle(angle=math.radians(sharp))
    me.attributes.new('rest','FLOAT_VECTOR','POINT').data.foreach_set('vector',P.astype(f4).ravel()); [me.materials.append(m) for m in mats]; o=bpy.data.objects.new(name,me); link(o); return o
class G:
    """solids of simple shape, gathered into one mesh"""
    def __init__(s): s.P=[];s.F=[]
    def add(s,P,F): b=len(s.P); s.P+=[tuple(p) for p in P]; s.F+=[tuple(i+b for i in f) for f in F]
    def tube(s,C,r,n=12,cap=True):
        C=np.array(C,float); d=np.gradient(C,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]; u=np.cross(d,[0.13,.97,.21]); u/=np.linalg.norm(u,axis=1)[:,None]; v=np.cross(d,u); R=np.broadcast_to(r,(len(C),)); P=[C[i]+R[i]*(math.cos(a)*u[i]+math.sin(a)*v[i]) for i in range(len(C)) for a in np.arange(n)/n*2*math.pi]; F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(C)-1) for j in range(n)]
        if cap: F+=[tuple(range(n))[::-1],tuple((len(C)-1)*n+j for j in range(n))]
        s.add(P,F)
    def box(s,c,h,r=.01,q=3.2,n=10,tw=None):
        """a cushion: superellipsoid, half sizes h"""
        e=2/q; sg=lambda x:np.sign(x)*np.abs(x)**e; P=[]; nu=n*4; nv=n*2
        for j in range(nv+1):
            b=-math.pi/2+math.pi*j/nv
            for i in range(nu): a=2*math.pi*i/nu; p=np.array([sg(math.cos(b))*sg(math.cos(a))*h[0],sg(math.sin(b))*h[1],sg(math.cos(b))*sg(math.sin(a))*h[2]]); p=tw(p) if tw else p; P.append(p+np.array(c))
        s.add(P,[(j*nu+i,(j+1)*nu+i,(j+1)*nu+(i+1)%nu,j*nu+(i+1)%nu) for j in range(nv) for i in range(nu)])
def sheet(n,X,Y,u0,u1,name):
    m=n.mt; cb=n.add('ShaderNodeCombineXYZ'); n.k(m('DIVIDE',m('SUBTRACT',X,u0),u1-u0),cb.inputs[0]); n.k(m('DIVIDE',m('SUBTRACT',Y,L.Y0),L.Y1-L.Y0),cb.inputs[1]); o=[]
    for q in'abc':
        im=bpy.data.images.load(f'{L.OD}/{name}_{q}.png',check_existing=True); im.colorspace_settings.name='Non-Color'; t=n.add('ShaderNodeTexImage',image=im); t.extension='CLIP'; n.k(cb.outputs[0],t.inputs['Vector']); s=n.add('ShaderNodeSeparateColor'); n.k(t.outputs[0],s.inputs[0]); o+=list(s.outputs)[:3]
    return o
def mat(N,name):
    n=N(name); t=bpy.data.node_groups.get('REST') 
    def mt(op,a,b=None,c=None):
        q=n.add('ShaderNodeMath',operation=op)
        for i,v in enumerate((a,b,c)):
            if v is None: continue
            if isinstance(v,(int,float)): q.inputs[i].default_value=v
            else: n.k(v,q.inputs[i])
        return q.outputs[0]
    n.mt=mt; a=n.add('ShaderNodeAttribute'); a.attribute_name='rest'; n.P=a.outputs['Vector']; x=n.add('ShaderNodeSeparateXYZ'); n.k(n.P,x.inputs[0]); n.X,n.Y,n.Z=x.outputs
    def nz(sc,de=4,ro=.55,vec=None): t=n.add('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=sc; t.inputs['Detail'].default_value=de; t.inputs['Roughness'].default_value=ro; n.k(vec or n.P,t.inputs['Vector']); return t.outputs[0]
    n.nz=nz; return n
def dirt(n,k=1.):
    """mud thrown from the wheels, dust above, runs of rain; 0..1 each"""
    mt=n.mt; A=n.nz(3.1,6);B_=n.nz(34,8,.72)
    def by(a): d=mt('SQRT',mt('ADD',mt('POWER',mt('SUBTRACT',n.Z,a),2.),mt('POWER',mt('SUBTRACT',n.Y,.45),2.))); return n.ramp(d,[(.42,1),(.95,0)])
    w=mt('MAXIMUM',by(L.AF-.18),by(L.AR-.18)); low=mt('MULTIPLY',mt('SUBTRACT',.92,n.Y),1.9); d=mt('ADD',mt('MAXIMUM',low,mt('MULTIPLY',w,.8)),mt('MULTIPLY',mt('SUBTRACT',A,.5),1.7)); d=mt('ADD',d,mt('MULTIPLY',mt('SUBTRACT',B_,.5),.95)); mud=n.ramp(d,[(.22,0),(.80,1)]); sp=n.ramp(n.nz(95,2),[(.66,0),(.69,1)]); sp=mt('MULTIPLY',sp,n.ramp(n.Y,[(.6,1),(1.25,.0)])); mud=mt('MULTIPLY',mt('MAXIMUM',mud,mt('MULTIPLY',sp,.8)),k); film=n.ramp(mt('ADD',mt('MULTIPLY',A,.6),mt('MULTIPLY',B_,.4)),[(.36,.10),(.64,.50)]); return mud,mt('MULTIPLY',film,k),B_
def mudc(n): return n.mixc((.060,.044,.030),(.165,.128,.088),n.ramp(n.nz(40,8,.7),[(.30,0),(.72,1)]))
def paint(N,setp,burnt=False):
    n=mat(N,'l200b' if burnt else 'l200'); mt=n.mt; a=n.add('ShaderNodeAttribute'); a.attribute_name='pn'; x=n.add('ShaderNodeSeparateXYZ'); n.k(a.outputs['Vector'],x.inputs[0]); nx,ny,nzv=x.outputs; ax=mt('ABSOLUTE',nx); gt=lambda a,b:mt('GREATER_THAN',a,b); an=lambda *q: __import__('functools').reduce(lambda u,v:mt('MULTIPLY',u,v),q); lt=lambda a,b:mt('LESS_THAN',a,b); Xa=mt('ABSOLUTE',n.X)
    F=an(gt(nzv,mt('MULTIPLY',ax,.80)),gt(nzv,.22),mt('MAXIMUM',gt(n.Z,1.95),mt('MULTIPLY',gt(n.Y,1.12),gt(nzv,.45)))); R=an(lt(nzv,mt('MULTIPLY',ax,-.90)),mt('MAXIMUM',lt(n.Z,-2.50),mt('MULTIPLY',gt(n.Y,1.27),gt(n.Z,-1.13)))); S=an(gt(ax,.28),gt(Xa,.55),mt('SUBTRACT',1,F),mt('SUBTRACT',1,R)); S=mt('MULTIPLY',S,mt('MAXIMUM',gt(Xa,.76),gt(n.Z,-1.10)))
    cl=lambda v:mt('MAXIMUM',0.,mt('MINIMUM',1.,v)); yo=mt('SUBTRACT',n.Y,mt('MULTIPLY',.035,mt('MULTIPLY',cl(mt('MULTIPLY',mt('SUBTRACT',n.Y,.64),10.)),cl(mt('MULTIPLY',mt('SUBTRACT',n.Z,1.25),1.5))))); yf=mt('ADD',mt('MULTIPLY',yo,lt(n.Y,1.115)),mt('MULTIPLY',n.Y,gt(n.Y,1.115))); fs=sheet(n,n.X,yf,L.X0,L.X1,'front'); rs=sheet(n,mt('MULTIPLY',n.X,-1.),n.Y,L.X0,L.X1,'rear'); ds=sheet(n,n.Z,yf,L.Z0,L.Z1,'side'); K=[mt('ADD',mt('ADD',mt('MULTIPLY',f,F),mt('MULTIPLY',r,R)),mt('MULTIPLY',s,S)) for f,r,s in zip(fs,rs,ds)]; gl,bl,gr,la,red,am,met,rais,rais2=K
    mud,film,B_=dirt(n); mc=mudc(n)
    if burnt:
        rs_=n.mixc(n.mixc((.022,.019,.017),(.21,.085,.038),n.ramp(n.nz(3.1,5),[(.42,0),(.62,1)])),(.30,.27,.24),n.ramp(n.nz(26,6),[(.60,0),(.70,.55)])); n.k(n.mixc(rs_,(.004,.004,.004),mt('MAXIMUM',gl,mt('MAXIMUM',la,gr))),n.b.inputs['Base Color']); n.b.inputs['Roughness'].default_value=.95; n.k(n.bump(n.nz(14,6),.6,.01),n.b.inputs['Normal'])
        tr=n.add('ShaderNodeBsdfTransparent'); mx=n.add('ShaderNodeMixShader'); n.k(gt(gl,.5),mx.inputs[0]); o=next(q for q in n.n if q.type=='OUTPUT_MATERIAL'); n.k(n.b.outputs[0],mx.inputs[1]); n.k(tr.outputs[0],mx.inputs[2]); n.k(mx.outputs[0],o.inputs[0]); return n.m
    # rolled on by hand over the silver of the works: uneven, thin at the edges, scratched
    vm=n.add('ShaderNodeMapping'); vm.inputs['Scale'].default_value=(60,60,3); n.k(n.P,vm.inputs[0]); br=n.nz(1.,4,.6,vm.outputs[0]); ol=n.mixc((.060,.066,.034),(.088,.092,.050),n.ramp(mt('ADD',mt('MULTIPLY',n.nz(2.2,4),.6),mt('MULTIPLY',br,.4)),[(.38,0),(.62,1)])); sk=n.add('ShaderNodeMapping'); sk.inputs['Scale'].default_value=(20,160,6); n.k(n.P,sk.inputs[0]); sc=n.ramp(n.nz(1.,3,.6,sk.outputs[0]),[(.69,0),(.71,1)]); ch=n.ramp(n.nz(46,5,.7),[(.70,0),(.72,1)]); wear=mt('MAXIMUM',mt('MULTIPLY',sc,.7),ch); base=n.mixc(ol,(.34,.35,.35),wear); base=n.mixc(base,(.15,.125,.095),mt('MULTIPLY',film,.8)); edge=n.ramp(mt('ADD',gr,0.),[(.25,0),(.8,1)]); base=n.mixc(base,mc,mud); base=n.mixc(base,(.006,.006,.006),edge)
    blk=mt('MULTIPLY',bl,mt('SUBTRACT',1,gl)); base=n.mixc(base,n.mixc((.014,.014,.014),mc,mt('MULTIPLY',mud,.6)),blk)
    # lamps: bowls behind clear plastic
    lp=n.mixc((.13,.135,.14),(.62,.63,.64),n.ramp(met,[(.4,0),(.6,1)])); base=n.mixc(base,lp,la); base=n.mixc(base,(.30,.012,.010),red); base=n.mixc(base,(.42,.13,.015),am); wd=n.ramp(n.nz(5,6,.6),[(.42,0),(.66,.40)]); gc=n.mixc((.010,.013,.013),(.13,.11,.085),wd); base=n.mixc(base,gc,gl); lens=mt('MAXIMUM',la,mt('MAXIMUM',red,am)); base=n.mixc(base,mc,mt('MULTIPLY',lens,mt('MULTIPLY',film,.7))); n.k(base,n.b.inputs['Base Color'])
    ro=mt('ADD',.56,mt('MULTIPLY',film,.25)); ro=n.mixc(ro,n.ramp(n.nz(8,5),[(.35,.80),(.65,.92)]),mud); ro=n.mixc(ro,(.60,)*3,blk); ro=n.mixc(ro,n.ramp(wd,[(0,.035),(.4,.42)]),gl); ro=n.mixc(ro,mt('ADD',.10,mt('MULTIPLY',film,.3)),lens); n.k(ro,n.b.inputs['Roughness']); n.k(mt('MULTIPLY',mt('MULTIPLY',met,la),.9),n.b.inputs['Metallic']); setp(n.b,Coat_Roughness=.05); n.k(mt('MULTIPLY',lens,.8),n.b.inputs['Coat Weight'])
    h=mt('ADD',mt('MULTIPLY',gr,-1.),mt('MULTIPLY',rais,.7)); h=mt('SUBTRACT',h,mt('MULTIPLY',gl,.8)); nr=n.bump(h,1.,.006); nr=n.bump(mt('MULTIPLY',mud,mt('ADD',.6,mt('MULTIPLY',B_,.8))),.7,.006,nr); nr=n.bump(n.nz(3,2),.10,.012,nr); fl=n.add('ShaderNodeTexWave'); nr=n.bump(br,.10,.0006,nr); n.k(nr,n.b.inputs['Normal']); n.m.displacement_method='BUMP'
    tr=n.add('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.80,.86,.83,1); mx=n.add('ShaderNodeMixShader'); o=next(q for q in n.n if q.type=='OUTPUT_MATERIAL'); lw=n.add('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.22; k_=mt('MULTIPLY',mt('GREATER_THAN',gl,.5),mt('MULTIPLY',.90,mt('MULTIPLY',mt('SUBTRACT',1,mt('MULTIPLY',wd,.45)),mt('SUBTRACT',1,lw.outputs['Fresnel'])))); n.k(k_,mx.inputs[0]); n.k(n.b.outputs[0],mx.inputs[1]); n.k(tr.outputs[0],mx.inputs[2]); n.k(mx.outputs[0],o.inputs[0]); return n.m
def build(N,setp,link,burnt=False,tag=''):
    P,T,No=L.mesh(); pm=paint(N,setp,burnt); dr=[]
    if not burnt: # the front doors are cut out and hang on their hinges
        C=P[T].mean(1); y=C[:,1]; z=C[:,2]; hi=np.interp(y,[.425,1.165,1.665,1.72],[1.09,1.10,.585,.40]); hi=np.where(y<.62,np.interp(y,[.425,.46,.62],[.90,1.03,1.10]),hi); inn=(np.abs(C[:,0])>.50)&(z>0)&(z<hi)&(y>.43)&(y<1.722)&(np.abs(No[T].mean(1)[:,0])>.35)
        for sg in(-1,1): dr.append((sg,T[inn&(C[:,0]*sg>0)]))
        T=T[~inn]
    def sk(nm,F):
        u,iv=np.unique(F,return_inverse=True); q=mk(nm,P[u],iv.reshape(-1,3),[pm],link,norm=No[u]); q.data.attributes.new('pn','FLOAT_VECTOR','POINT').data.foreach_set('vector',No[u].astype(f4).ravel()); return q
    body=sk('l200'+tag,T); parts=[body]
    n=mat(N,'lblk'+tag); mud,film,_=dirt(n); mc=mudc(n); n.k(n.mixc(n.mixc((.016,.016,.015),(.12,.10,.078),mt_(n,film,.7)),mc,mud),n.b.inputs['Base Color']); n.b.inputs['Roughness'].default_value=.62; n.k(n.bump(mud,.6,.005,n.bump(n.nz(300,2),.2,.0008)),n.b.inputs['Normal'])
    s=mat(N,'lstl'+tag); mud,film,_=dirt(s,1.15); mc=mudc(s); s.k(s.mixc(s.mixc((.060,.063,.040),(.10,.045,.022),s.ramp(s.nz(18,6),[(.56,0),(.66,.8)])),mc,mud),s.b.inputs['Base Color']); s.b.inputs['Roughness'].default_value=.7; s.k(s.bump(mud,.6,.005),s.b.inputs['Normal'])
    if burnt: 
        for q in(n,s): q.b.inputs['Base Color'].links and q.t.links.remove(q.b.inputs['Base Color'].links[0]); q.b.inputs['Base Color'].default_value=(.05,.032,.022,1); q.b.inputs['Roughness'].default_value=.95
    g=G(); st=G(); cv=L.curve
    for sg in(-1,1):
        # mirror: a big ear on a thick foot
        g.box((sg*1.005,1.265,.985),(.105,.088,.050),q=3.4,tw=lambda p:np.array([p[0],p[1],p[2]+.030*(abs(p[0])/.1)**2*-1+(.02 if p[2]>0 else 0)*(1-(p[1]/.09)**2)])); g.tube([(sg*.80,1.205,1.02),(sg*.88,1.215,1.01),(sg*.95,1.235,.995)],[.034,.028,.026])
        # flares of the arches
        for a in(L.AF,L.AR):
            t=np.linspace(-.12,math.pi+.12,40); C=np.array([(0,L.YW+.012+.447*math.sin(q),a+.447*math.cos(q)) for q in t]); C[:,0]=L.width(np.clip(C[:,1],.40,2),C[:,2])+.002; C[:,0]*=sg; g.tube(C,.0165,10)
        st.tube(cv([(sg*.80,.40,1.10),(sg*.915,.365,1.0),(sg*.925,.36,.5),(sg*.925,.36,-.4),(sg*.915,.365,-.66),(sg*.80,.40,-.74)],8),.033,14)
        for z in(.75,.1,-.45): st.tube([(sg*.60,.42,z),(sg*.92,.365,z)],.018)
        for a in(L.AF-.50,L.AR-.52): g.add([(sg*x,y,a+dz) for dz in(0,.008) for x,y in((.60,.52),(.90,.52),(.89,.20),(.61,.20))],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)])
        st.tube([(sg*.44,.47,2.2),(sg*.44,.50,1.4),(sg*.44,.46,.6),(sg*.44,.46,-.7),(sg*.46,.58,-1.3),(sg*.44,.56,-2.5)],.052,8)
        # roof rack
        st.tube(cv([(sg*.56,1.835,.36),(sg*.60,1.850,.20),(sg*.60,1.850,-.72),(sg*.56,1.835,-.86)],8),.013); st.tube(cv([(sg*.56,1.935,.40),(sg*.62,1.945,.22),(sg*.62,1.945,-.74),(sg*.56,1.935,-.90)],8),.013)
        for z in(.22,-.25,-.72): st.tube([(sg*.60,1.850,z),(sg*.62,1.945,z)],.010); st.tube([(sg*.575,1.735,z),(sg*.60,1.850,z)],.012)
    for z in np.linspace(.30,-.80,7): st.tube([(-.60,1.850,z),(.60,1.850,z)],.011)
    st.tube([(-.56,1.935,.40),(.56,1.935,.40)],.013); st.tube([(-.56,1.935,-.90),(.56,1.935,-.90)],.013); st.tube([(-.56,1.835,.36),(.56,1.835,.36)],.013); st.tube([(-.56,1.835,-.86),(.56,1.835,-.86)],.013)
    # the frame of the ladder behind the glass: bars that guard it
    for a in(L.AF,L.AR): st.tube([(-.72,L.YW,a),(.72,L.YW,a)],.045,12); st.box((.14 if a>0 else 0,L.YW,a),(.17,.15,.16),q=2.4)
    g.box((0,.52,.2),(.62,.10,1.75),q=6); g.box((0,.62,1.75),(.46,.18,.55),q=5)
    # step bumper with a place for the plate, exhaust, tow hook
    st.box((0,.500,-2.665),(.82,.062,.075),q=7,tw=lambda p:np.array([p[0],p[1],p[2]+.07*(abs(p[0])/.82)**4])); g.box((0,.566,-2.665),(.70,.006,.062),q=8); st.tube(cv([(.52,.38,-1.9),(.54,.38,-2.3),(.60,.36,-2.62)],6),.030,14); st.tube(cv([(0,.42,-2.70),(0,.41,-2.80),(0,.47,-2.83)],6),.016)
    # wipers, aerial
    for x,s_ in((-.10,1),(.52,1)): 
        C=[(x+.0,1.165,1.285),(x-.28,1.215,1.235),(x-.50,1.235,1.175)]; g.tube(C,.006,6)
    g.tube([(.73,1.12,1.32),(.735,1.20,1.31),(.80,2.35,.95),(.90,2.95,.45)],[.014,.006,.0035,.002],7)
    parts+=[mk('lb'+tag,g.P,g.F,[n.m],link,sharp=40),mk('ls'+tag,st.P,st.F,[s.m],link,sharp=40)]
    if not burnt:
        # three diamonds on the grille
        c=G(); zz=2.556
        for a in(90,210,330):
            a=math.radians(a); d=np.array([math.cos(a),math.sin(a)]); e=np.array([-d[1],d[0]]); q=[d*0,d*.026+e*.015,d*.052,d*.026-e*.015]; P_=[(v[0],.923+v[1],zz+dz) for dz in(0,.010) for v in q]; c.add(P_,[(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
        g2=[(-.33,.893,.012),(-.075,.893,.0),(.075,.893,0),(.33,.893,.012)]
        cm=mat(N,'chr'); cm.b.inputs['Base Color'].default_value=(.55,.55,.54,1); setp(cm.b,Metallic=1.); cm.k(cm.ramp(cm.nz(60,5),[(.35,.18),(.65,.55)]),cm.b.inputs['Roughness']); parts.append(mk('dia',c.P,c.F,[cm.m],link,smooth=False)); c=G(); 
        for sg in(-1,1): c.tube([(sg*.075,.924,2.543),(sg*.20,.926,2.535),(sg*.345,.931,2.512)],[.010,.010,.008],8)
        parts.append(mk('gbar',c.P,c.F,[cm.m],link))
        pl=mat(N,'plate'); mud,film,_=dirt(pl); mc=mudc(pl); pl.k(pl.mixc((.030,.030,.028),mc,pl.ramp(pl.nz(30,6),[(.40,.35),(.60,1)])),pl.b.inputs['Base Color']); c=G()
        for z,y,s_ in((2.562,.690,1),(-2.745,.50,-1)): c.box((0,y,z),(.26,.056,.004),q=12)
        parts.append(mk('plt',c.P,c.F,[pl.m],link))
    ty=mat(N,'tyre2'+tag); mu=ty.ramp(ty.nz(14,6),[(.38,0),(.60,1)]); ty.k(ty.mixc((.017,.016,.015),mudc(ty),mu),ty.b.inputs['Base Color']); ty.b.inputs['Roughness'].default_value=.85; ty.k(ty.bump(ty.nz(70,5),.5,.004),ty.b.inputs['Normal']); al=mat(N,'rim'+tag); mu=al.ramp(al.nz(12,8,.7),[(.36,0),(.70,1)]); al.k(al.mixc((.30,.30,.29),mudc(al),mu),al.b.inputs['Base Color']); al.k(al.mixc((.45,)*3,(.88,)*3,mu),al.b.inputs['Roughness']); setp(al.b,Metallic=.5); dk=mat(N,'hub'+tag); dk.b.inputs['Base Color'].default_value=(.02,.016,.012,1)
    tp,tf=L.tyre(); rp,rf,ho=L.rim(); W=[]
    for i,(sg,a) in enumerate(((-1,L.AF),(1,L.AF),(-1,L.AR),(1,L.AR))):
        t=mk('ty%d%s'%(i,tag),tp*[sg,1,1],[f if sg>0 else f[::-1] for f in tf],[ty.m],link,sharp=32)
        if not burnt or 1: r=mk('ri%d%s'%(i,tag),rp*[sg,1,1],[f if sg>0 else f[::-1] for f in rf],[al.m],link,sharp=50); r.parent=t; h=G(); h.tube([(sg*-.09,0,0),(sg*.0,0,0)],.205,40); h.tube([(sg*.03,0,0),(sg*.012,0,0)],.13,30); q=mk('hu%d%s'%(i,tag),h.P,h.F,[dk.m],link); q.parent=t
        W.append((t,V((sg*.762,-a,L.YW))))
    for p in parts[1:]: p.parent=body
    for sg,F in dr:
        q=sk('door%d'%sg,F); q.parent=body; h=V((sg*.86,-1.06,0)); DO[sg]=(q,h)
        i=G(); i.box((sg*.80,.79,.52),(.028,.32,.47),q=7); i.box((sg*.745,.84,.35),(.035,.035,.22),q=4); r=mk('dtrim%d'%sg,i.P,i.F,[inside(N)],link); r.parent=q
    if not burnt: cabin(N,link,body)
    return body,W
DO={}
def swing(sg,deg):
    q,h=DO[sg]; q.matrix_local=M.Translation(h)@M.Rotation(-math.radians(deg)*sg,4,'Z')@M.Translation(-h)
_in=[]
def inside(N):
    if not _in: n=mat(N,'cabin'); n.k(n.mixc((.030,.030,.029),(.060,.054,.044),n.ramp(n.nz(14,6),[(.4,0),(.7,1)])),n.b.inputs['Base Color']); n.b.inputs['Roughness'].default_value=.8; n.k(n.bump(n.nz(240,2),.25,.0008),n.b.inputs['Normal']); _in.append(n.m)
    return _in[0]
def cabin(N,link,body):
    """seats, dash, wheel: seen through the glass and the open doors"""
    g=G()
    for x in(-.37,.37):
        g.box((x,.52,.02),(.25,.10,.27),q=4.5); g.box((x,.90,-.27),(.24,.33,.075),q=4,tw=lambda p:np.array([p[0],p[1],p[2]-.18*(p[1]+.33)])); g.box((x,1.33,-.40),(.12,.085,.045),q=4)
    g.box((0,.44,.35),(.80,.05,.75),q=8); g.box((0,1.00,.93),(.74,.13,.22),q=5); g.box((0,.72,.86),(.16,.22,.16),q=5); g.box((.37,1.09,.76),(.17,.055,.09),q=4); g.box((0,.66,.25),(.10,.12,.35),q=5); g.box((0,.80,-.62),(.70,.34,.10),q=6)
    c=np.array([.37,1.03,.45]); u=np.array([1.,0,0]); v=np.array([0,.90,.43]); a=np.linspace(0,2*np.pi,41); g.tube([c+.185*(math.cos(t)*u+math.sin(t)*v) for t in a],.015,10,cap=False); w=np.cross(u,v)
    for t in(.1,math.pi-.1,-math.pi/2): g.tube([c,c+.18*(math.cos(t)*u+math.sin(t)*v)],.014,8)
    g.box(tuple(c),(.055,.05,.03)); g.tube([c,c+np.array([0,-.12,.35])],.03,10); g.tube([(.10,.62,.42),(.09,.90,.36)],.012,8); g.box((.09,.92,.355),(.025,.03,.025))
    p=mk('cabin',g.P,g.F,[inside(N)],link,sharp=45); p.parent=body
def mt_(n,a,b): return n.mt('MULTIPLY',a,b)
