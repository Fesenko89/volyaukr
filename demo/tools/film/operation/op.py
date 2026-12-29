# op.py SHOT OUT W SPP frames|all : the operation, every hand with its own work. Time in seconds, 24 frames a second
import sys,os
SH,OUT,W,SPP,FRS=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
from base import *
os.environ['SHOT']=SH
SUP=SH in('cut','near','open'); D0='f8' if SUP else 'f9'; g=start(D0,W,SPP); m=mats(g)
import bpy,bmesh,math,random,numpy as np,copy
from mathutils import noise as NZ
from mathutils.bvhtree import BVHTree
from rig import *
sc=bpy.context.scene; J=g['J']; D=g['D']; F0=J['frames'][0]; build=g['build']; N=g['N']; col=sc.collection
for k in F0['L']:
    if J['meta'][k]['who'] in('room','Олесь'): build(k,F0['f'])
BODY=g['OB']['m7'][0]; INK=[g['OB'][k][0] for k in('m8','m9','m10','m11')]; HAIR=[g['OB'][k][0] for k in('m4','m5','m6')]
def bvh(o): return BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons])
TB=bvh(BODY)
BODY0=np.array([v.co for v in BODY.data.vertices])
# the muscles: heights over the lying man, for the skin, the ink and everything that touches them
RW,RH=(-.32,.32),(-.62,.16)
def relief():
    from scipy.ndimage import gaussian_filter as gf
    d=np.load(FILM+'/op/relief.npz')['front' if SUP else 'back'].astype(np.float32); d=np.clip(d,-.0075,.016)*((1.8 if SH in('open','near') else 1.15) if SUP else 1.05); n=d.shape[0]; X,Y=np.meshgrid(np.linspace(*RW,n),np.linspace(*RH,n))
    if not SUP: d*=1-np.exp(-(((X-.080)**2+(Y+.283)**2)/.052**2)**2)
    d=gf(d,2); im=bpy.data.images.new('relief',n,n,float_buffer=True); im.colorspace_settings.name='Non-Color'; p=np.ones((n,n,4),np.float32); p[...,:3]=(.5+d/.04)[...,None]; im.pixels.foreach_set(p.ravel()); im.update(); t=bpy.data.textures.new('relief','IMAGE'); t.image=im; t.extension='EXTEND'; e=bpy.data.objects.new('reliefbox',None); col.objects.link(e); e.location=((RW[0]+RW[1])/2,(RH[0]+RH[1])/2,1); e.scale=((RW[1]-RW[0])/2,(RH[1]-RH[0])/2,1); bpy.context.view_layer.update()
    for o in [BODY]+INK:
        for q in o.modifiers:
            if q.type=='SUBSURF': q.render_levels=3 if o is BODY else 4
        m_=o.modifiers.new('relief','DISPLACE'); m_.texture=t; m_.texture_coords='OBJECT'; m_.texture_coords_object=e; m_.direction='Z'; m_.space='LOCAL'; m_.mid_level=.5; m_.strength=.04
    return d
RLF=relief()
def rlf(x,y):
    n=RLF.shape[0]; u=(x-RW[0])/(RW[1]-RW[0])*n-.5; v=(y-RH[0])/(RH[1]-RH[0])*n-.5
    if not(0<=u<n-1 and 0<=v<n-1): return 0.
    i,j=int(u),int(v); a,b=u-i,v-j; return float((RLF[j,i]*(1-a)+RLF[j,i+1]*a)*(1-b)+(RLF[j+1,i]*(1-a)+RLF[j+1,i+1]*a)*b)
def top(x,y,z=2.0):
    h=TB.ray_cast(V((x,y,z)),V((0,0,-1))); return h[0].z+rlf(x,y) if h[0] else .93
def topn(x,y):
    h=TB.ray_cast(V((x,y,2)),V((0,0,-1))); return h[1] if h[0] else V((0,0,1))
def mesh(name,P,F,mat,smooth=True,uv=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in P],[],F); me.update(); o=bpy.data.objects.new(name,me); col.objects.link(o); me.materials.append(mat)
    for p in me.polygons: p.use_smooth=smooth
    return o
def grid(nu,nv): return [(j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i) for j in range(nv) for i in range(nu)]
def setco(o,P): o.data.vertices.foreach_set('co',np.asarray(P,np.float32).ravel()); o.data.update()
def bez(name,mat,r,n=8,res=12):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=3; s=c.splines.new('NURBS'); s.points.add(n-1); s.use_endpoint_u=True; s.order_u=4; s.resolution_u=res; o=bpy.data.objects.new(name,c); col.objects.link(o); c.materials.append(mat); o['n']=n; return o
def setbez(o,P):
    s=o.data.splines[0]; n=len(s.points); 
    for i,p in enumerate(s.points): q=P(i/(n-1)) if callable(P) else P[i]; p.co=(*q,1)
steel=m['steel']; plain=m['plain']
def hide(o,h=True): o.hide_render=h
doc=Medic('D',m['doc'],1.06,G=g); nur=Medic('N',m['nur'],.985,.94,'puff',G=g)
for a,b in(('shear',.026),('holder',.022)): G[a]=doc.fit('R',G[a],'mid2',(0,0,b))
G['pinch']=doc.fit('R',G['pinch'],'index',(0,0,.0085)); G['pinchL']=G['pinch']
G['shearO']=copy.deepcopy(G['shear']); G['shearO']=doc.fit('R',G['shear'],'mid2',(.004,-.004,.056))
# ---------- tools ----------
def rodmesh(P,r,name,mat,n=10):
    """tube through points with own radii (rx,ry)"""
    VV=[];F=[]; P=[V(p) for p in P]; up=V((0,0,1)); t0=(P[1]-P[0]).normalized(); u=t0.orthogonal().normalized()
    for i,p in enumerate(P):
        t=((P[min(i+1,len(P)-1)]-P[max(i-1,0)])).normalized(); u=(u-t*u.dot(t)).normalized(); w=t.cross(u); rr=r[i] if isinstance(r,(list,tuple)) else r; rx,ry=rr if isinstance(rr,tuple) else (rr,rr)
        for k in range(n): a=k/n*math.tau; VV.append(p+u*math.cos(a)*rx+w*math.sin(a)*ry)
    for i in range(len(P)-1):
        for k in range(n): F.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
    F.append(tuple(range(n))[::-1]); F.append(tuple((len(P)-1)*n+k for k in range(n))); return mesh(name,VV,F,mat)
def ringpts(c,r,n=26,sq=1.25): return [V((c[0]+math.cos(a)*r*sq,c[1]+math.sin(a)*r,0)) for a in [i/n*math.tau for i in range(n+1)]]
def join(os_):
    o=os_[0]
    for x in os_[1:]:
        bm=bmesh.new(); bm.from_mesh(o.data); n=len(bm.verts); bm.from_mesh(x.data); bm.to_mesh(o.data); bm.free(); bpy.data.objects.remove(x,do_unlink=True)
    for p in o.data.polygons: p.use_smooth=True
    return o
black=plain('black',(.015,.015,.017),.45)
def scissor(L,ringd,blade,blunt):
    """two halves in the plane XY, pivot at 0, tip along +X, ring at -X; +Y half has its ring at +Y and its blade at -Y"""
    H=[]
    for s in(1,-1):
        P=[(-ringd,s*.0,0),(-ringd*.55,s*.002,0),(0,0,0)]; sh=rodmesh([(-ringd+.013,s*0,s*.0010),(-ringd*.5,s*0,s*.0010),(0,0,s*.0010)],[(.0036,.0026),(.0032,.0022),(.0062,.0014)],'sh',steel)
        # blade: thin wedge
        n=14; VV=[];F=[]
        for i in range(n+1):
            t=i/n; x=blade*t; w=lerp(.0068,.0022,t**1.6); e=-s*.0006; b=-s*w*1.55
            for y,z in((e,s*.0002),(b,s*.0002),(b,s*.0021),(e+(-s)*.0022,s*.0021)): VV.append(V((x,y,z)))
        for i in range(n):
            for k in range(4): F.append((i*4+k,i*4+(k+1)%4,i*4+4+(k+1)%4,i*4+4+k))
        F+= [(0,1,2,3),tuple(n*4+k for k in(3,2,1,0))]; bl=mesh('bl',VV,F,steel,False)
        r=rodmesh(ringpts((-ringd-.004,0),.0135),.0030,'rg',steel if blunt!='plastic' else black); H.append(join([sh,r])); H[-1]['bl']=1; bl.parent=H[-1]; md=bl.modifiers.new('b','BEVEL'); md.width=.0003
    sr=rodmesh([(0,0,-.004),(0,0,.004)],.0032,'screw',steel); return H,sr
SC=scissor(.15,.075,.062,'x')
def place(o,pos,x,y): x=V(x).normalized(); y=V(y); y=(y-x*y.dot(x)).normalized(); z=x.cross(y); o.matrix_world=M.Translation(pos)@M((x,y,z)).transposed().to_4x4(); return o
def forceps():
    H=[]
    for s in(1,-1):
        P=[(-.105+.105*t+0, s*(.0062*math.sin(min(1,t*1.15)*math.pi)**.7),0) for t in np.linspace(0,.94,16)]; r=[(lerp(.0011,.0008,t),lerp(.0052,.0013,max(0,(t-.35)/.65)**.8)) for t in np.linspace(0,1,16)]; o=rodmesh(P+[(0,s*.0004,0)],r+[(.0006,.0008)],'fc',steel); H.append(o)
    return H
FC=forceps()
def holder():
    H=[]
    for s in(1,-1):
        sh=rodmesh([(-.115,0,s*.0012),(-.06,s*0,s*.0012),(-.012,0,s*.0010)],[(.0034,.0024),(.0030,.0022),(.0055,.0016)],'nh',steel); jw=rodmesh([(-.012,0,0),(.004,-s*.0012,0),(.020,-s*.0010,0)],[(.0036,.0036),(.0030,.0032),(.0016,.0024)],'jw',steel); r=rodmesh(ringpts((-.128,0),.0125),.0028,'rg',steel); H.append(join([sh,r])); jw.parent=H[-1]; H[-1]['jw']=1
    return H
NH=holder()
def needle(R=.0105,a0=0,a1=205):
    P=[(R*math.cos(math.radians(a)),R*math.sin(math.radians(a)),0) for a in np.linspace(a0,a1,30)]; return rodmesh(P,[lerp(.00055,.0001,max(0,(i-24)/5)) for i in range(30)],'needle',steel,8)
ND=needle()
def alltools(): return SC[0]+[SC[1]]+[c for o in SC[0] for c in o.children]+FC+NH+[c for o in NH for c in o.children]+[ND]
for o in alltools(): hide(o)
def show(*L):
    for o in L:
        hide(o,False); [hide(c,False) for c in o.children]
def tool_in_hand(med,side,gr,ringsAt,W):pass
def handfor(med,side,gr,al,nl,tl,T,a,n):
    """the hand so that its local axis al looks along a, nl towards n, and the local point tl lies at T"""
    al=V(al).normalized(); nl=V(nl); nl=(nl-al*nl.dot(al)).normalized(); A=M((al,nl,al.cross(nl))).transposed(); a=V(a).normalized(); n=V(n); n=(n-a*n.dot(a)).normalized(); B=M((a,n,a.cross(n))).transposed(); R=B@A.transposed(); return dict(T=T,rot=R,off=tuple(tl),g=gr)
def two_ring(med,side,gr,fwd):
    """axis and rings of a tool held by the thumb and the middle finger"""
    L=med.local(side,gr); th=L['thumb']; md=(L['mid2']+L['mid3'])*.5; pal=V((-1 if side=='R' else 1,0,0)); mid=(th+md)*.5; ax=V((0,1,.0))+pal*.12; ax.normalize(); return th,md,mid,ax
def hold2(med,side,ka,G0,G1,tipd,ringd,T,a,n):
    """scissors or needle holder: tip T, axis a, n = to which side the palm looks; ka 0 closed … 1 open. Returns hand and the poses of the halves"""
    gr=dict(curl=G0['curl'],spread=G0['spread'],thumb=[[lerp(p,q,ka) for p,q in zip(x,y)] for x,y in zip(G0['thumb'],G1['thumb'])]); th,md,mid,ax=two_ring(med,side,G0,0); piv=mid+ax*ringd; tl=piv+ax*tipd; pal=V((-1 if side=='R' else 1,0,0)); h=handfor(med,side,gr,ax,pal,tl,T,a,n); h['tl']=(th,md,piv,ax); return h
def draw2(med,side,h,H,sr,ringd,extra=0):
    """after the medic is posed: the halves go through the pivot to the thumb and to the finger"""
    f='Fist.'+side; Wm=M.LocRotScale(loc(med.W[f]),med.W[f].to_quaternion(),(1,1,1)); L=med.local(side,h['g']); th=Wm@(L['thumb']-V((0,.004,0))); md=Wm@((L['mid2']+L['mid3'])*.5); piv=Wm@h['tl'][2]; y=(th-md)
    for o,q,s in((H[0],th,1),(H[1],md,-1)):
        x=(piv-q).normalized(); place(o,piv,x,y)
    if sr: x=((piv-th).normalized()+(piv-md).normalized()); place(sr,piv,x,y)
    return piv
def pen(med,side,gr,T,a,n,back=.085):
    """forceps between the thumb and the index finger, the tip at T"""
    L=med.local(side,gr); p=(L['thumb']+L['index'])*.5; pal=V((-1 if side=='R' else 1,0,0)); ax=(V((0,1,0))*.78+pal*.62).normalized(); return handfor(med,side,gr,ax,L['thumb']-L['index'],p+ax*back,T,a,n)
def drawpen(med,side,h,T,a,gap):
    f='Fist.'+side; Wm=M.LocRotScale(loc(med.W[f]),med.W[f].to_quaternion(),(1,1,1)); L=med.local(side,h['g']); y=(Wm.to_3x3()@(L['thumb']-L['index'])).normalized(); R=Wm.to_3x3()@V((0,0,0)); a=V(a).normalized(); T=Wm@V(h['off'])
    for o,s in zip(FC,(1,-1)):
        ang=s*gap; q=Q(a.cross(y).normalized(),ang); x=q@a; place(o,T+(-a*.105)+(x*.105),x,y)
    return T
# ---------- blood ----------
def blood(name='blood',dark=1):
    n=N(name); n.b.inputs['Base Color'].default_value=(.17*dark,.006*dark,.005*dark,1); g['setp'](n.b,Roughness=.42,Specular_IOR_Level=.45,Coat_Weight=.22,Coat_Roughness=.22,Subsurface_Weight=.15,Subsurface_Scale=.002); n.k(n.bump(n.noise(380,5),.55,.0011,n.bump(n.noise(120,4),.6,.0026)),n.b.inputs['Normal']); return n.m
WET=blood()
RES=1024; RX=(-.24,.24); RY=(-.60,-.02+.1)   # the window of the back that can carry blood
class Blood:
    """a picture over the back, seen from above; hands wipe it"""
    def __init__(s):
        s.im=bpy.data.images.new('bloodmask',RES,RES,float_buffer=True); s.im.colorspace_settings.name='Non-Color'; s.a=np.zeros((RES,RES),np.float32); s.w=RX[1]-RX[0]; s.h=RY[1]-RY[0]; yy,xx=np.mgrid[0:RES,0:RES]; s.X=RX[0]+(xx+.5)/RES*s.w; s.Y=RY[0]+(yy+.5)/RES*s.h; r=np.random.RandomState(4); n=np.zeros((RES,RES),np.float32)
        for o,am in((6,.5),(12,.3),(28,.22),(70,.16),(160,.12)): 
            q=r.rand(o+1,o+1); ix=np.linspace(0,o-1e-4,RES); i=ix.astype(int); f=ix-i; f=f*f*(3-2*f); A=q[i][:,i]*(1-f)[None,:]+q[i][:,i+1]*f[None,:]; B=q[i+1][:,i]*(1-f)[None,:]+q[i+1][:,i+1]*f[None,:]; n+=am*(A*(1-f)[:,None]+B*f[:,None])
        s.n=n/n.max()
    def pool(s,x,y,rx,ry,k=1,edge=.35): d=np.sqrt(((s.X-x)/rx)**2+((s.Y-y)/ry)**2)+(s.n-.5)*1.5; s.a=np.maximum(s.a,k*np.clip((1-d)/edge,0,1))
    def wipe(s,x,y,ang,ln,wd,left=.10):
        c,q=math.cos(ang),math.sin(ang); u=(s.X-x)*c+(s.Y-y)*q; v=-(s.X-x)*q+(s.Y-y)*c; m_=np.clip((1-np.maximum(np.abs(u)/ln,np.abs(v)/wd)+(s.n-.5)*.9)/.34,0,1); st=.5+.5*np.sin(v*900+s.n*22); s.a=s.a*(1-m_*(1-left*(.25+1.3*st*s.n)))
    def push(s):
        p=np.ones((RES,RES,4),np.float32); p[...,0]=p[...,1]=p[...,2]=s.a; old=s.im; s.im=bpy.data.images.new('bloodmask',RES,RES,float_buffer=True); s.im.colorspace_settings.name='Non-Color'; s.im.pixels.foreach_set(p.ravel()); s.im.update()
        for mt in bpy.data.materials:
            if mt.get('bl'):
                for n in mt.node_tree.nodes:
                    if n.type=='TEX_IMAGE' and n.image==old: n.image=s.im
        bpy.data.images.remove(old)
BL=Blood()
def bloodon(o):
    """lays the blood picture over a material: thin smear is a stain, thick is wet and dark"""
    for mt in list(o.data.materials):
        if mt.get('bl'): continue
        mt['bl']=1; t=mt.node_tree; out=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL'); src=out.inputs[0].links[0].from_socket; geo=t.nodes.new('ShaderNodeNewGeometry'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Location'].default_value=(-RX[0]/BL.w,-RY[0]/BL.h,0); mp.inputs['Scale'].default_value=(1/BL.w,1/BL.h,0); im=t.nodes.new('ShaderNodeTexImage'); im.image=BL.im; im.extension='CLIP'; L=t.links.new; L(geo.outputs['Position'],mp.inputs[0]); L(mp.outputs[0],im.inputs[0]); b=t.nodes.new('ShaderNodeBsdfPrincipled'); cr=t.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.0; e[0].color=(.20,.016,.011,1); e[1].position=.9; e[1].color=(.060,.0028,.0026,1); L(im.outputs[0],cr.inputs[0]); L(cr.outputs[0],b.inputs['Base Color']); rr=t.nodes.new('ShaderNodeMapRange'); rr.inputs[1].default_value=.15; rr.inputs[2].default_value=.8; rr.inputs[3].default_value=.55; rr.inputs[4].default_value=.36; L(im.outputs[0],rr.inputs[0]); L(rr.outputs[0],b.inputs['Roughness']); b.inputs['Coat Weight'].default_value=.12; b.inputs['Coat Roughness'].default_value=.2; bp=t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.5; bp.inputs['Distance'].default_value=.0012; L(im.outputs[0],bp.inputs['Height']); nt=t.nodes.new('ShaderNodeTexNoise'); nt.inputs['Scale'].default_value=420; nt.inputs['Detail'].default_value=4; L(geo.outputs['Position'],nt.inputs['Vector']); b2=t.nodes.new('ShaderNodeBump'); b2.inputs['Strength'].default_value=.45; b2.inputs['Distance'].default_value=.0009; L(nt.outputs[0],b2.inputs['Height']); L(bp.outputs[0],b2.inputs['Normal']); L(b2.outputs[0],b.inputs['Normal'])
        if mt.get('lip'): vc=t.nodes.new('ShaderNodeVertexColor'); vc.layer_name='w'; se=t.nodes.new('ShaderNodeSeparateColor'); L(vc.outputs[0],se.inputs[0]); L(se.outputs[2],b.inputs['Alpha'])
        nz=t.nodes.new('ShaderNodeSeparateXYZ'); L(geo.outputs['True Normal'],nz.inputs[0]); upm=t.nodes.new('ShaderNodeMapRange'); upm.inputs[1].default_value=-.05; upm.inputs[2].default_value=.25; L(nz.outputs[2],upm.inputs[0]); al=t.nodes.new('ShaderNodeMapRange'); al.inputs[1].default_value=.02; al.inputs[2].default_value=.45; al.inputs[4].default_value=.97; L(im.outputs[0],al.inputs[0]); mu=t.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; L(al.outputs[0],mu.inputs[0]); L(upm.outputs[0],mu.inputs[1]); mx=t.nodes.new('ShaderNodeMixShader'); L(mu.outputs[0],mx.inputs[0]); L(src,mx.inputs[1]); L(b.outputs[0],mx.inputs[2]); L(mx.outputs[0],out.inputs[0])
# ---------- the shirt that is cut ----------
OL=(.085,.095,.052)
class Shirt:
    NU,NV=46,120
    def __init__(s):
        n=N('jersey'); c,nr=g['cloth'](n,OL,1.5); st=n.noise(5.5,6,.6); n.k(n.mixc(c,(.05,.008,.006),n.ramp(st,[(.52,0),(.60,.85)])),n.b.inputs['Base Color']); n.k(nr,n.b.inputs['Normal']); s.o=[]; s.y0,s.y1=.20,-.475; s.prof=[]
        for sd in(1,-1):
            rows=[]
            for j in range(s.NV+1):
                y=lerp(s.y0,s.y1,j/s.NV); xs=np.linspace(0,.215 if j<s.NV*.78 else lerp(.215,.13,(j/s.NV-.78)/.22),64); z=np.array([max(top(sd*x,y),.92) for x in xs]); zz=np.pad(z,3,'edge'); z=np.maximum(np.convolve(np.pad(np.max([zz[k:k+64] for k in range(7)],0),3,'edge'),np.ones(7)/7,'valid'),z)+.0050; 
                if j<s.NV*.72: xs=np.append(xs,[xs[-1]+.004,xs[-1]+.004]); z=np.append(z,[z[-1]-.05,.925])
                L=np.concatenate([[0],np.cumsum(np.hypot(np.diff(xs),np.diff(z)))]); rows.append((xs,z,L))
            s.prof.append(rows); o=mesh('shirt%d'%sd,[(0,0,0)]*((s.NU+1)*(s.NV+1)),grid(s.NU,s.NV),n.m); so=o.modifiers.new('s','SUBSURF'); so.render_levels=1; so.levels=0; so=o.modifiers.new('t','SOLIDIFY'); so.thickness=.0014; so.offset=1; s.o.append(o)
        # neck and hem lines
    def set(s,wf,lift=0,t=0):
        """wf(y,side) = how far the edge has gone from the middle, along the body"""
        for i,sd in enumerate((1,-1)):
            P=[]
            for j in range(s.NV+1):
                xs,z,L=s.prof[i][j]; y=lerp(s.y0,s.y1,j/s.NV); S=L[-1]; w=min(wf(y,sd),S*.86); fr=w/S; dip=max(0,(j/s.NV-.86)/.14)
                for k in range(s.NU+1):
                    u=(k/s.NU); r=u*S; d=w+u*(S-w); x=np.interp(d,L,xs); zz=np.interp(d,L,z); fold=fr*(.022*(.5+.5*math.sin(u*21+y*9+sd))*math.exp(-((u-.25)/.5)**2)+.010*(.5+.5*math.sin(u*47-y*22))); wr=.0028*NZ.noise(V((d*26,y*20,sd*3.)))+.0014*NZ.noise(V((d*70,y*55,7))); e=(lift+fr*.02)*math.exp(-(d-w)/.014) if w>.0008 else 0
                    yy=y+(.045*dip*(1-min(1,x/.1))**2 if dip else 0); P.append((sd*x,yy,zz+.0032+wr+fold+e))
            setco(s.o[i],P)
    def edge(s,y,sd,w):
        i=0 if sd>0 else 1; j=int(round((y-s.y0)/(s.y1-s.y0)*s.NV)); j=max(0,min(s.NV,j)); xs,z,L=s.prof[i][j]; return V((sd*np.interp(w,L,xs),y,np.interp(w,L,z)+.006))
# ---------- the wound ----------
def stop_(x,y):
    """height of the smooth surface, not of the flat facet"""
    h=TB.ray_cast(V((x,y,2)),V((0,0,-1)))
    if h[0] is None: return .93
    from mathutils.interpolate import poly_3d_calc
    vs=[BODY.data.vertices[i] for i in BODY.data.polygons[h[2]].vertices]; w=poly_3d_calc([v.co for v in vs],h[0]); q=V()
    for v,k in zip(vs,w): q+=(h[0]-v.normal*((h[0]-v.co).dot(v.normal)))*k
    n=sum((v.normal*k for v,k in zip(vs,w)),V()); return h[0].z+rlf(x,y)+.75*(q-h[0]).dot(n)/max(.3,n.z)
WC=V((.080,-.283,0)); WA=math.radians(24)     # its middle on the back and its direction, across the antler
HU,HV=110,40
def flesh():
    """the inside of the cut, by depth: the pale edge of the skin, yellow fat in grains, wet red muscle with its fibres; blood stands at the bottom"""
    n=N('flesh'); vc=n.add('ShaderNodeVertexColor',layer_name='d'); se=n.add('ShaderNodeSeparateColor'); n.k(vc.outputs[0],se.inputs[0]); de,nn=se.outputs[0],se.outputs[1]
    ad=n.add('ShaderNodeMath',operation='ADD'); mu=n.add('ShaderNodeMath',operation='MULTIPLY_ADD'); mu.inputs[1].default_value=.16; mu.inputs[2].default_value=-.08; n.k(n.noise(420,4,.6),mu.inputs[0]); n.k(de,ad.inputs[0]); n.k(mu.outputs[0],ad.inputs[1]); d=ad.outputs[0]
    fat=n.mixc((.62,.36,.10),(.74,.50,.20),n.ramp(n.noise(620,3),[(.35,0),(.65,1)])); mus=n.mixc((.130,.010,.008),(.34,.040,.028),n.ramp(n.noise(900,5,.7),[(.35,0),(.68,1)])); c=n.mixc((.62,.27,.20),fat,n.ramp(d,[(.13,0),(.21,1)])); c=n.mixc(c,mus,n.ramp(d,[(.46,0),(.60,1)]))
    bl=n.ramp(n.noise(230,5,.62),[(.40,0),(.60,.92)] if SH=='sew' else [(.34,.05),(.55,.94)]); c=n.mixc(c,(.155,.008,.006),bl); c=n.mixc(c,(.070,.003,.003),n.ramp(d,[(.86,0),(.98,1)])); n.k(c,n.b.inputs['Base Color']); g['setp'](n.b,Roughness=.20,Coat_Weight=.8,Coat_Roughness=.06,Subsurface_Weight=.22,Subsurface_Scale=.0016,Specular_IOR_Level=.55); n.k(n.bump(n.noise(760,4,.6),.55,.0006),n.b.inputs['Normal']); return n.m
class Wound:
    L,R=.030,.030
    def __init__(s):
        src=INK[0]; me=src.data; from mathutils import geometry; T=bvh(src); uvl=me.uv_layers[0].data; me.calc_loop_triangles()
        ux=V((math.cos(WA),math.sin(WA),0)); vx=V((-math.sin(WA),math.cos(WA),0)); s.ux,s.vx=ux,vx; s.zc=stop_(WC.x,WC.y); s.o=[]; nu,nv=120,44; s.nu,s.nv=nu,nv; s.P0=[]
        def uvat(p):
            h=T.ray_cast(V((p.x,p.y,2)),V((0,0,-1))); 
            if h[0] is None: return (0,0)
            pl=me.polygons[h[2]]; a,b,c=[me.vertices[i].co for i in pl.vertices]; q=geometry.barycentric_transform(h[0],a,b,c,*[V((*uvl[i].uv,0)) for i in pl.loop_indices]); return (q.x,q.y)
        n=N('edge'); t=n.add('ShaderNodeTexImage',image=bpy.data.images.load(FILM+'/op/deer2.png')); t.extension='CLIP'; vc=n.add('ShaderNodeVertexColor',layer_name='w'); s1=n.add('ShaderNodeSeparateColor'); n.k(vc.outputs[0],s1.inputs[0]); base=n.mixc((.52,.31,.21),(.30,.060,.045),s1.outputs[0]); sk_,nr=g['skin'](n,base); ink=n.mixc((.0065,.006,.006),(.0065,.006,.006),.5); al=n.add('ShaderNodeMath',operation='MULTIPLY'); n.k(t.outputs['Alpha'],al.inputs[0]); al.inputs[1].default_value=1.; cc=n.mixc(sk_,ink,al.outputs[0]); cc=n.mixc(cc,(.20,.010,.008),s1.outputs[1]); n.k(cc,n.b.inputs['Base Color']); n.k(nr,n.b.inputs['Normal']); n.k(s1.outputs[2],n.b.inputs['Alpha']); s.mat=n.m; n.m['lip']=1
        for sd in(1,-1):
            P=[];uv=[]
            for j in range(nv+1):
                for i in range(nu+1): u=lerp(-1.25,1.25,i/nu)*s.L; v=sd*s.R*(j/nv)**1.5; p=V((WC.x,WC.y,0))+ux*u+vx*v; P.append((u,v)); uv.append(uvat(p))
            o=mesh('lip%d'%sd,[(0,0,0)]*len(P),[f if sd>0 else f[::-1] for f in grid(nu,nv)],s.mat); l=o.data.uv_layers.new(name='UV'); 
            for lp in o.data.loops: l.data[lp.index].uv=uv[lp.vertex_index]
            o.data.color_attributes.new('w','FLOAT_COLOR','POINT'); s.o.append(o); s.P0.append(P)
        s.hole=mesh('hole',[(0,0,0)]*((HU+1)*(HV+1)),grid(HU,HV),flesh()); s.hole.data.color_attributes.new('d','FLOAT_COLOR','POINT')
        s.z={}
    def h(s,p):
        k=(round(p.x,4),round(p.y,4)); 
        if k not in s.z: s.z[k]=stop_(p.x,p.y)
        return s.z[k]
    tents=(); dots=(); sewn=(); react=None
    def side(s,u,sd): return s.gap(u)*(1+(.55*NZ.noise(V((u*150,sd*7,1)))+.35*NZ.noise(V((u*420,sd*7,5))))*(1 if SH!='sew' else .45))
    def lift(s,u,v):
        """the skin gives way: it sinks under the needle, stands up like a tent before the point comes through, is drawn in by a thread"""
        z=0.
        for tu,tv,amp,r in s.tents:
            q=((u-tu)**2+(v-tv)**2)/(r*r)
            if q<9: z+=amp*math.exp(-q)
        for su in s.sewn:
            e=(u-su)/.0017
            if abs(e)<3: z-=.0013*math.exp(-e*e)*math.exp(-(v/.0075)**4); 
        if s.sewn and abs(v)<.006:
            k=1-sm(s.cl-.10,s.cl+.10,u/s.L); z+=.0007*k*math.exp(-(v/.0028)**2)*max(0,1-(u/s.L)**2)**.4
        return z
    def set(s,gap,closed=-2):
        """gap: half width in metres; closed: the part of the length already sewn, from -1 on"""
        s.cl=closed; s.gap=lambda u:gap*max(0,1-(u/s.L)**2)**.62*sm(closed-.12,closed+.30,u/s.L)*(1+.20*NZ.noise(V((u*160,2,2))))
        if s.react: s.react(s)
        for o,P0,sd in zip(s.o,s.P0,(1,-1)):
            P=[];C=[]
            for u,v in P0:
                a=abs(v); hh=s.side(u,sd); d=hh+a*(s.R-hh)/s.R; rag=(.0009*NZ.noise(V((u*300,sd*9,1)))+.0005*NZ.noise(V((u*1100,sd*5,4))))*math.exp(-a/.0022)*(hh>1e-4); p=V((WC.x,WC.y,0))+s.ux*u+s.vx*(sd*(d+rag)); inn=max(0,1-(u/s.L)**2)**.5 if abs(u)<s.L else 0; hs,swl=(hh,inn) if SH=='sew' else (s.gap(u),inn**2.6); sw=swl*(.0030*math.exp(-((d-hs-.0032)/.0042)**2)+.0024*math.exp(-((d-hs-.008)/.009)**2)*(1+.35*NZ.noise(V((u*120,sd*3,8))))); roll=-inn*.0046*math.exp(-a/.0010)*(1 if hh>1e-4 else .35); z=s.h(p)+.0011+sw+roll+s.lift(u,sd*(d+rag)); P.append((p.x,p.y,z)); ed=sm(0,1,min(1,(1.25*s.L-abs(u))/.0085))*sm(0,1,min(1,(s.R-a)/.016)); red=inn*((.62 if SH=='sew' else .95)*math.exp(-a/.0042)+.42*math.exp(-a/.013)*(1+.5*NZ.noise(V((u*90,v*90,6))))); dk=inn*math.exp(-a/.0008)*(.85 if hh>2e-4 else .55)
                for hu,hv,hr in s.dots: dk=max(dk,math.exp(-((u-hu)**2+(sd*d-hv)**2)/(hr*hr)))
                C.append((min(1,red),min(1,dk),max(0,ed),1))
            setco(o,P); o.data.color_attributes['w'].data.foreach_set('color',np.array(C,np.float32).ravel())
        H=[];D=[]; dp=lambda u:min(1,s.gap(u)/.0035)
        for j in range(HV+1):
            q=2*j/HV-1; a=abs(q); sd=1 if q>0 else -1
            for i in range(HU+1):
                u=lerp(-1.02,1.02,i/HU)*s.L; g_=max(.0004,s.side(u,sd)); k=dp(u); n1=NZ.noise(V((u*210,sd*4,a*3))); n2=NZ.noise(V((u*620,q*9,3)))
                # from the edge down: skin 2 mm, the yellow fat bulging under it, the slit in the muscle
                w_=np.interp(a,[0,.25,.42,.60,.78,.90,1.],[0,.34,.62,.94,1.16,1.10,1.02]); dz=np.interp(a,[0,.25,.42,.60,.78,.90,1.],[.0135,.0120,.0095,.0068,.0044,.0024,.0004]); v=sd*(g_*w_+.0006+(.0007*n1+.00035*n2)*(a<.95)*k); p=V((WC.x,WC.y,0))+s.ux*u+s.vx*v; H.append((p.x,p.y,s.h(p)+.0008-.0018*(1-k)-dz*(.25+.75*k)+.0011*n1*(a<.9)*k+.0005*n2+s.lift(u,sd*(g_+.001))*a)); D.append((min(1,dz/.0135),.5+.5*n1,k,1))
        setco(s.hole,H); s.hole.data.color_attributes['d'].data.foreach_set('color',np.array(D,np.float32).ravel())
    def skin(s,u,v):
        """a point on the swollen skin itself"""
        x=u*s.L; g_=s.gap(x); d=math.copysign(g_+abs(v),v); p=V((WC.x,WC.y,0))+s.ux*x+s.vx*d; inn=max(0,1-u*u)**.5; e=abs(v); p.z=s.h(p)+.0011+inn*(.0030*math.exp(-((e-.0032)/.0042)**2)+.0024*math.exp(-((e-.008)/.009)**2))-inn*.0046*math.exp(-e/.0010)*(1 if g_>1e-4 else .35)+s.lift(x,d); return p
    def at(s,u,v,up=0):
        """a point of the skin: u along (−1…1), v metres across from the edge"""
        d=math.copysign(s.gap(u*s.L)+abs(v),v); p=V((WC.x,WC.y,0))+s.ux*u*s.L+s.vx*d; p.z=s.h(p)+.0025+up+s.lift(u*s.L,d); return p
# ---------- gauze ----------
class Gauze:
    def __init__(s,name,size=.040,seed=1):
        n=N('gz'+name); vc=n.add('ShaderNodeVertexColor',layer_name='b'); se=n.add('ShaderNodeSeparateColor'); n.k(vc.outputs[0],se.inputs[0]); cc,nr=g['cloth'](n,(.66,.65,.60),.42); r=n.ramp(n.noise(70,5),[(.3,.35),(.7,1)]); mu=n.add('ShaderNodeMath',operation='MULTIPLY'); n.k(se.outputs[0],mu.inputs[0]); n.k(r,mu.inputs[1]); n.k(n.mixc(cc,(.22,.010,.008),mu.outputs[0]),n.b.inputs['Base Color']); n.k(nr,n.b.inputs['Normal']); g['setp'](n.b,Subsurface_Weight=.1,Subsurface_Scale=.004); nn=26; s.n=nn; P=[]; s.sz=size
        for top_ in(1,-1):
            for j in range(nn+1):
                for i in range(nn+1): a,b=2*i/nn-1,2*j/nn-1; e=max(0,1-max(abs(a),abs(b))**5); q=V((a,b,top_)); P.append(V((a*size*(1+.10*NZ.noise(V((b*3,seed,top_)))),b*size*.8*(1+.12*NZ.noise(V((a*3,seed+4,top_)))),(top_*.0065*e+.0055*NZ.noise(V((a*2.6,b*2.6,seed+(.3 if top_>0 else 0))))+.0018*NZ.noise(V((a*9,b*9,seed)))))))
        F=grid(nn,nn); k=(nn+1)**2; F=F+[tuple(x+k for x in f[::-1]) for f in F]; s.P=P; s.o=mesh('gauze',P,F,n.m); s.o.modifiers.new('s','SUBSURF').render_levels=1; s.o.data.color_attributes.new('b','FLOAT_COLOR','POINT')
    def soak(s,k): s.o.data.color_attributes['b'].data.foreach_set('color',np.array([(max(0,min(1,k*2.2-V((p.x,p.y)).length/s.sz*1.0+(.6 if p.z<0 else 0)*k+.5*NZ.noise(p*60))),0,0,1) for p in s.P],np.float32).ravel())
# ---------- the stand over his legs, with a dish ----------
def stand(x,y,z,kids=True):
    H=[]; tray=mesh('tray',[],[],steel); bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=24,y_segments=18,size=1); 
    for v in bm.verts: e=max(abs(v.co.x),abs(v.co.y)); v.co=V((x+v.co.x*.24,y+v.co.y*.165,z+.016*sm(.93,1,e)))
    bm.to_mesh(tray.data); bm.free(); tray.data.materials.clear(); tray.data.materials.append(steel); [setattr(p,'use_smooth',True) for p in tray.data.polygons]; tray.modifiers.new('t','SOLIDIFY').thickness=.0015
    gm=m['gown']('drapeT',(.10,.26,.27)); cl=mesh('cl',[(x+(2*i/30-1)*.225,y+(2*j/22-1)*.150,z+.0035+.0028*NZ.noise(V((i*.35,j*.35,2)))) for j in range(23) for i in range(31)],grid(30,22),gm); rod=rodmesh([(x+.25,y+.10,z),(x+.62,y+.10,z),(x+.62,y+.10,.0)],.011,'arm',steel,14); return tray,cl
def dish(x,y,z,r=.058):
    P=[];F=[]; n=48; pr=[(.0,.0012),(.75,.0012),(.88,.004),(.96,.018),(1.0,.030),(1.05,.0315),(1.05,.0300),(1.02,.0290),(.975,.017),(.89,.0025),(.75,0),(0,0)]
    for a,h in pr:
        for k in range(n): t=k/n*math.tau; b=1-.34*math.exp(-((t-math.pi*1.5)/.75)**2); P.append((x+math.cos(t)*r*1.55*a,y+math.sin(t)*r*a*b,z+h))
    for i in range(len(pr)-1):
        for k in range(n): F.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
    return mesh('dish',P,F,steel)
def shard():
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=3,radius=1); r=random.Random(3)
    for v in bm.verts: q=v.co.copy(); k=.72+.55*NZ.noise(q*1.7+V((3,1,2)))+.25*NZ.noise(q*4.5); v.co=V((q.x*.0088,q.y*.0042,q.z*.0030))*k
    me=bpy.data.meshes.new('shard'); bm.to_mesh(me); bm.free(); n=N('iron'); n.b.inputs['Base Color'].default_value=(.06,.055,.05,1); g['setp'](n.b,Metallic=.9,Roughness=.38,Coat_Weight=.5); n.k(n.mixc((.09,.08,.075),(.13,.006,.005),n.ramp(n.noise(260,5),[(.42,0),(.58,1)])),n.b.inputs['Base Color']); n.k(n.bump(n.noise(500,4),.5,.0006),n.b.inputs['Normal']); me.materials.append(n.m); o=bpy.data.objects.new('shard',me); col.objects.link(o); return o
cam=g['co']; CD=cam.data
if not SUP: # the sheet lies on him lower
    o=g['OB']['m0'][0]; Pq=[]
    for v in o.data.vertices:
        q=v.co.copy(); q.y+=.03; t_=TB.ray_cast(V((q.x*.96,q.y,2)),V((0,0,-1)))[0]; q.z=max(q.z-.15,(t_.z+.014) if t_ and abs(q.x)<.33 else -1) if q.z>.85 else q.z-.06; Pq.append(q)
    for _ in range(3): pass
    setco(o,Pq); pass
def shoot(p,l,fov,foc=None,roll=0,stop=2.8):
    P,L=V(p),V(l); cam.location=P; q=(L-P).to_track_quat('-Z','Y'); cam.rotation_euler=(q@Q((0,0,1),roll)).to_euler(); CD.sensor_fit='HORIZONTAL'; CD.sensor_width=36; CD.lens=18/math.tan(math.radians(fov)/2); CD.dof.focus_distance=(V(foc)-P).length if foc else (L-P).length; CD.dof.aperture_fstop=stop
def hand(sway,t,a=.0022): return tuple(a*NZ.noise(V((t*.9+i*7,sway,i))) for i in range(3))
def hairdo():
    if os.environ.get('NOGOWN') and SH!='turn': return
    """hair, brows, moustache and stubble, hair by hair; they grow in the resting pose of the road film and the head brings them here"""
    import numpy as np; sys.path.insert(0,FILM+'/rd'); from hair import grow; f4=np.float32; me=BODY.data
    rest=np.fromfile(FILM+'/rd/g4/m35.rest',f4).reshape(-1,3); first=np.asarray(g['OB']['m7'][1]); inv={int(q):i for i,q in enumerate(first)}; raw=np.fromfile(FILM+'/'+D0+'/m7.idx',np.uint8); nv=int(first.max())+1
    # the same head in both: the brows and lashes 3808.. of the soldier are 3255.. here
    prs=[(i,inv[i-553]) for i in range(3808,4002) if i-553 in inv]; A=rest[[p[0] for p in prs]].astype(float); P=np.array([v.co for v in me.vertices]); B_=P[[p[1] for p in prs]]; ca,cb=A.mean(0),B_.mean(0); U,_s,Vt=np.linalg.svd((A-ca).T@(B_-cb)); d=np.sign(np.linalg.det(Vt.T@U.T)); ks=math.sqrt(((B_-cb)**2).sum()/((A-ca)**2).sum()); H=Vt.T@np.diag([1,1,d])@U.T*ks; o_=cb-H@ca; print('head fit',float(np.abs((A@H.T+o_)-B_).max())); R=(P-o_)@H/ks**2; print('scale',ks)
    T=np.empty(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',T); T=T.reshape(-1,3); from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc; e=np.concatenate([T[:,:2],T[:,1:]]); N_,l=cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(R),)*2),False); ft=l[T[:,0]]; hide_=np.zeros(len(T),bool); sk=np.zeros(len(T),bool); brow=[]; org=first[np.arange(len(first))]
    for q in range(N_):
        i=np.where(l==q)[0]; f=ft==q; lo,hi=R[i].min(0),R[i].max(0); k=int(org[i].min())
        if 3255<=k<3449: hide_|=f; brow.append(R[i])
        elif k>=3553: hide_|=f
    ct=R[T].mean(1); eye=np.isin(ft,[q for q in range(N_) if 3011<=org[l==q].min()<3553]); sk=(ct[:,1]>1.47)&(np.abs(ct[:,0])<.115)&~hide_&~eye
    print('hidden',hide_.sum(),'skin',sk.sum(),len(brow)); a=np.empty(len(me.loops)*4,f4); C=me.color_attributes['Col'].data; C.foreach_get('color',a); a=a.reshape(-1,3,4); a[sk]=(.95,.9,.8,1); C.foreach_set('color',a.ravel())
    n=N('none'); t=n.add('ShaderNodeBsdfTransparent'); n.k(t.outputs[0],next(x for x in n.n if x.type=='OUTPUT_MATERIAL').inputs[0]); me.materials.append(n.m); mi=np.empty(len(T),np.int32); me.polygons.foreach_get('material_index',mi); mi[hide_]=len(me.materials)-1; me.polygons.foreach_set('material_index',mi); me.update()
    HAIR[0].hide_render=True; HAIR[1].hide_render=HAIR[2].hide_render=True
    hs=sk&(org[T].min(1)>=2098)&(org[T].max(1)<3011); print('head faces',hs.sum()); h=grow(R,T[hs],brow,'Олесь',bpy.context.scene.collection.objects.link,90000); mw=M(H.tolist()).to_4x4(); mw.translation=V(o_.tolist()); h.matrix_world=mw; return h
sys.path.insert(0,FILM+'/rd'); exec(open(FILM+'/op/visage.py').read())
def openskin(o):
    """the skin itself ends at the wound: inside the oval one looks down to the wet bottom"""
    for mt in o.data.materials:
        if mt is None or mt.get('hole'): continue
        mt['hole']=1; t=mt.node_tree; out=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL'); src=out.inputs[0].links[0].from_socket; geo=t.nodes.new('ShaderNodeNewGeometry'); mp=t.nodes.new('ShaderNodeMapping'); mp.vector_type='TEXTURE'; mp.inputs['Location'].default_value=(WC.x,WC.y,0); mp.inputs['Rotation'].default_value=(0,0,WA); mp.inputs['Scale'].default_value=(.0285,.0125,1000); ln=t.nodes.new('ShaderNodeVectorMath'); ln.operation='LENGTH'; ls=t.nodes.new('ShaderNodeMath'); ls.operation='LESS_THAN'; ls.inputs[1].default_value=1; tr=t.nodes.new('ShaderNodeBsdfTransparent'); mx=t.nodes.new('ShaderNodeMixShader'); L=t.links.new; L(geo.outputs['Position'],mp.inputs[0]); L(mp.outputs[0],ln.inputs[0]); L(ln.outputs['Value'],ls.inputs[0]); L(ls.outputs[0],mx.inputs[0]); L(src,mx.inputs[1]); L(tr.outputs[0],mx.inputs[2]); L(mx.outputs[0],out.inputs[0])
exec(open(FILM+'/op/shots.py').read())
exec(open(FILM+'/op/soul.py').read())
DR=not os.environ.get('NOGOWN') and not os.environ.get('BARE') and SH not in('soul','ink','vis')
if DR:
    import gown; KN=m['gown']('knit',(.23,.31,.29)); SCR=m['gown']('scrub',(.030,.085,.115)); [gown.dress(bpy,x,SH,x.caftan.data.materials[0],KN,SCR) for x in(doc,nur)]
if SH in('wipe','turn') and not DR and not os.environ.get('BARE'):
    # the plain coat follows the arm exactly: its sleeve is cut straight, flared a little and the knitted cuff comes out of it
    import gown,bmesh; KN=m['gown']('knit',(.23,.31,.29))
    for x in(doc,nur):
        bm=bmesh.new(); bm.from_mesh(x.caftan.data)
        for sg in(1,-1): bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(sg*.624,0,0),plane_no=(sg,0,0),clear_outer=True,dist=1e-5)
        w=x.rest['Fist.L'].to_translation()
        for v in bm.verts:
            k=sm(.42,.60,abs(v.co.x))
            if k>0:
                d=V((0,v.co.y-w.y,v.co.z-w.z+.002)); l=d.length or 1; r_=.0470+.0025*math.sin(math.atan2(d.y,d.z)*5+v.co.x*30); v.co+=d/l*max(0,r_-l)*k
        bm.to_mesh(x.caftan.data); bm.free(); gown.knit(bpy,x,KN);
        for o_ in x.extra[-2:]:
            for v in o_.data.vertices: d=V((0,v.co.y-w.y,v.co.z-w.z+.002)); v.co+=d.normalized()*.0024
        gown.refpos(KN) if x is doc else None
S=SHOTS[SH]; sc.view_settings.exposure=dict(pull=.0,sew=-.15,open=.1,near=.05,wipe=.15,face=.05,lean=.10,soul=.05,ink=-.05,vis=.25).get(SH,.35); S['init']()
if os.environ.get('DBG'): exec(open(FILM+'/op/dbg.py').read()); sys.exit() if False else os._exit(0)
n=int(round(S['d']*24)); L=range(n) if FRS=='all' else range(0,n,2) if FRS=='even' else range(1,n,2) if FRS=='odd' else [int(x) for x in FRS.split(',')]
os.makedirs(os.path.dirname(OUT) or '.',exist_ok=True); sc.render.use_motion_blur=True; sc.render.motion_blur_shutter=.0
sc.render.use_motion_blur=False; sc.cycles.max_bounces=4; sc.cycles.adaptive_threshold=.06; sc.cycles.transparent_max_bounces=12
for f in L:
    fn=f'{OUT}{f:04d}.png'
    if os.path.exists(fn) and FRS in('all','even','odd'): continue
    import time; _x=os.environ.get('X','') if f==L[0] else ''; exec(_x) if _x else None; t0_=time.time(); S['at'](f/24); SH in('soul','ink') or doc.look(f/24); SH in('soul','ink') or nur.look(f/24,pitch=-.30+.25*sm(2.9,3.6,f/24)*(SH=='face')+.12*(SH=='lean')); DR and [gown.put(x,f/24) for x in(doc,nur)]; t1_=time.time()
    if f==L[0]: print(SH,f,'miss',{k:round(v,3) for k,v in doc.miss.items()},{k:round(v,3) for k,v in nur.miss.items()} if hasattr(nur,'miss') else '',flush=True)
    print('wrist bend',f,{x.name+k:round(math.degrees(x.W['LowerArm.'+k].to_quaternion().rotation_difference(x.W['Fist.'+k].to_quaternion()).angle)) for x in(doc,nur) for k in'RL'},flush=True) if SH not in('soul','ink') else None
    sc.render.filepath=fn; bpy.ops.render.render(write_still=True); print('done',f,round(t1_-t0_,1),round(time.time()-t1_,1),flush=True)
