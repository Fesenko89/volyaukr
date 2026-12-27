# the road: builds everything that stands. Game x,z -> Blender x,-z
import bpy,sys,os,math,json,numpy as np,random
from mathutils import Vector as V, Matrix as M, Quaternion as Q, noise as NZ
import numpy.linalg as la
FD='/tmp/claude-0/s/902522923698/scratchpad/film'; RD=FD+'/rd'; TX=FD+'/cc0/use/'
f4=np.float32
def boot(D,W,SPP):
    sys.argv=['x',D,'-',str(W),str(SPP)]; src=open(FD+'/rend2.py').read().split("w=bpy.data.worlds.new('w')")[0]; g={}; exec(compile(src,'rend2','exec'),g); return g
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
# ---- pictures ----
_im={}
def tex(name,kind,cs):
    k=(name,kind)
    if k not in _im:
        d=TX+name+'/2k/'; f=next(x for x in sorted(os.listdir(d)) if kind in x); i=bpy.data.images.load(d+f); i.colorspace_settings.name=cs; _im[k]=i
    return _im[k]
_ht={}
def height(name):
    if name not in _ht:
        i=tex(name,'disp','Non-Color'); a=np.empty(len(i.pixels),f4); i.pixels.foreach_get(a); a=a.reshape(i.size[1],i.size[0],-1)[:,:,0]; a=(a-a.mean())/(a.std()*4+1e-6); _ht[name]=a
    return _ht[name]
def samp(name,x,y,size):
    a=height(name); h,w=a.shape; u=(x/size%1)*w; v=(y/size%1)*h; i=u.astype(int)%w; j=v.astype(int)%h; fx=u-np.floor(u); fy=v-np.floor(v); i1=(i+1)%w; j1=(j+1)%h; return (a[j,i]*(1-fx)+a[j,i1]*fx)*(1-fy)+(a[j1,i]*(1-fx)+a[j1,i1]*fx)*fy
_rs=np.random.RandomState(3); _lat=_rs.rand(512,512).astype(f4)
def vn(x,y,s):
    x=x*s+100; y=y*s+100; i=np.floor(x).astype(int); j=np.floor(y).astype(int); fx=x-i; fy=y-j; fx=fx*fx*(3-2*fx); fy=fy*fy*(3-2*fy); L=lambda a,b:_lat[a%512,b%512]; return (L(i,j)*(1-fx)+L(i+1,j)*fx)*(1-fy)+(L(i,j+1)*(1-fx)+L(i+1,j+1)*fx)*fy
def fb(x,y,s,o=4): return sum(vn(x+7*k,y-3*k,s*2**k)*.5**k for k in range(o))/sum(.5**k for k in range(o))
class World:
    def __init__(s,D,W=640,SPP=8,zr=(-45,75)):
        s.g=g=boot(D,W,SPP); s.sc=bpy.context.scene; s.col=s.sc.collection; s.J=g['J']; s.D=D; T=json.load(open(RD+'/g0/terrain.json')); s.holes=T['holes']; from scipy.interpolate import RectBivariateSpline as RB
        H=np.array(T['H'],f4).reshape(561,321); s.gh=RB(np.linspace(-50,90,561),np.linspace(-40,40,321),H,kx=2,ky=2); F=np.array(T['F'],f4).reshape(101,101); s.gf=RB(np.linspace(-500,500,101),np.linspace(-500,500,101),F,kx=1,ky=1); s.zr=zr; s.T0=T['y0']; s.crater=[]
    def h(s,x,z): x=np.asarray(x,float); z=np.asarray(z,float); inn=(np.abs(x)<40)&(z>-50)&(z<90); return np.where(inn,s.gh.ev(np.clip(z,-50,90),np.clip(x,-40,40)),s.gf.ev(np.clip(z,-500,500),np.clip(x,-500,500)))
    def hole(s,x,z):
        d=np.zeros_like(x)
        for h in s.holes:
            a=x-h['x']; b=(z-h['z'])*.82; ok=(np.abs(a)<1.4)&(np.abs(b)<1.4)
            if not ok.any(): continue
            A=a[ok]; B=b[ok]; t=np.arctan2(B,A); R=h['r']*(1+.18*np.sin(t*3+h['p'])+.10*np.sin(t*5-h['p']*2)+.06*np.sin(t*9+h['p']))*(1+.30*(fb(x[ok],z[ok],7,3)-.5)); q=np.hypot(A,B)/R; d[ok]=np.maximum(d[ok],h['d']*1.25*(1-sm(.72,1.0,q))*(1-.25*(1-q)))
        return d
    def edge(s,z,sd): return 3.05+.22*np.sin(z*.9+sd*2)+.14*np.sin(z*2.3-sd)+.09*np.sin(z*5.1+sd*4)
    def crat(s,x,z):
        """earth torn out by a shell, with a thrown lip"""
        d=np.zeros_like(x)
        for cx,cz,r in s.crater: q=np.hypot(x-cx,z-cz)/r*(1+.35*(fb(x,z,1.6)-.5)); d+=r*(-.42*(1-sm(0,1.0,q))+.17*np.exp(-((q-1.12)/.26)**2))
        return d
    def base(s,x,z): return s.h(x,z)+.125+.05*np.cos(np.clip(x/3.1,-1,1)*np.pi/2)
    def grid(s,name,X,Z,Y,mats,at={},mi=None):
        ny,nx=X.shape; P=np.stack([X,-Z,Y],2).reshape(-1,3).astype(f4); i=np.arange(nx*ny).reshape(ny,nx); F=np.stack([i[1:,:-1],i[1:,1:],i[:-1,1:],i[:-1,:-1]],2).reshape(-1,4).astype(np.int32)
        me=bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co',P.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,4,dtype=np.int32)); me.update(calc_edges=True); me.shade_smooth()
        for k,a in at.items(): me.attributes.new(k,'FLOAT','POINT').data.foreach_set('value',a.astype(f4).ravel())
        o=bpy.data.objects.new(name,me); s.col.objects.link(o); [me.materials.append(m) for m in mats]; return o
    def mat(s,name): return s.g['N'](name)
    def scan(s,n,name,size,rot=0):
        """a scanned surface seen from above: colour, roughness, normal"""
        geo=n.n.get('Geo') or n.add('ShaderNodeNewGeometry',name='Geo'); mp=n.add('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/size,1/size,1); mp.inputs['Rotation'].default_value=(0,0,rot); n.k(geo.outputs['Position'],mp.inputs[0]); r=[]
        for k,cs in(('diff','sRGB'),('rough','Non-Color'),('nor_gl','Non-Color')): t=n.add('ShaderNodeTexImage',image=tex(name,k,cs)); n.k(mp.outputs[0],t.inputs[0]); r.append(t.outputs[0])
        return r
    def attr(s,n,a): return n.add('ShaderNodeAttribute',attribute_name=a).outputs['Fac']
    def math(s,n,op,a,b=None,c=None):
        m=n.add('ShaderNodeMath',operation=op)
        for i,x in enumerate((a,b,c)):
            if x is None: continue
            if isinstance(x,bpy.types.NodeSocket): n.k(x,m.inputs[i])
            else: m.inputs[i].default_value=x
        return m.outputs[0]
    def hsv(s,n,c,sat,val): h=n.add('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=sat; h.inputs['Value'].default_value=val; n.k(c,h.inputs['Color']); return h.outputs[0]
    def road(s,step=.032):
        z0,z1=s.zr; z=np.arange(z0,z1,step*1.15); x=np.linspace(-3.6,3.6,int(7.2/step)); X,Z=np.meshgrid(x,z); D=s.hole(X,Z); hm=np.clip(D/.05,0,1); ax=np.abs(X); E=np.where(X>0,s.edge(Z,1),s.edge(Z,-1))+.35*(fb(X,Z,3,4)-.5); ed=sm(-.03,.05,ax-E); fr=np.clip(fb(X,Z,.55,3)*1.5-.35,0,1)
        # tracks pressed by wheels, asphalt relief from the scan, gravel in the holes, lost edge
        tr=np.exp(-((ax-.85)/.32)**2); rel=samp('asphalt_02',X,-Z,2.6)*.010*(1-hm)*(1-ed)+samp('gravel_floor_03',X,-Z,1.4)*.030*np.maximum(hm,ed)+samp('road_damaged_2',X,-Z,3.1)*.012*(1-hm); Y=s.base(X,Z)-D-.012*tr+rel-.16*ed+.02*(fb(X,Z,.8)-.5)+s.crat(X,Z); Y-=.25*sm(3.35,3.6,ax)
        mud=np.clip(sm(1.9,3.1,ax)*1.05*(.45+fb(X,Z,2.2,5))+.45*np.exp(-(ax/.35)**2)*(fb(X,Z,1.7,4)>.55)-.25,0,1); wet=np.clip(sm(.44,.62,fb(X,Z,.5,4))+.5*tr+hm*.6,0,1)
        for cx,cz,r in s.crater: q=np.hypot(X-cx,Z-cz)/r; mud=np.maximum(mud,(1-sm(1.0,2.6,q+.9*(fb(X,Z,2.5,4)-.5)))); 
        from scipy.interpolate import RectBivariateSpline as RB; s.ry=RB(z,x,Y,kx=1,ky=1)
        n=s.mat('road'); a1,r1,n1=s.scan(n,'asphalt_02',2.6); a2,r2,n2=s.scan(n,'road_damaged_2',3.1,.7); g1,gr,gn=s.scan(n,'gravel_floor_03',1.4); m1,mr,mn=s.scan(n,'brown_mud_02',2.0,.4); ha,ma,wa,ea=[s.attr(n,k) for k in('hole','mud','wet','edg')]
        a2=s.hsv(n,a2,.25,.72); c=n.mixc(a1,a2,n.ramp(n.noise(.7,5),[(.42,0),(.60,.85)])); c=n.mixc(c,(.30,.30,.29),n.ramp(n.noise(160,3),[(.63,0),(.74,.55)])); c=n.mixc(c,g1,s.math(n,'MAXIMUM',ha,ea)); mm=n.ramp(s.math(n,'ADD',ma,s.math(n,'MULTIPLY',n.noise(9,6),.45)),[(.52,0),(.92,1)]); c=n.mixc(c,s.hsv(n,m1,.9,1.0),mm); dk=n.ramp(wa,[(0,1),(1,.50)]); c=n.mixc(c,dk,1,'MULTIPLY'); n.k(c,n.b.inputs['Base Color'])
        nm=n.add('ShaderNodeNormalMap',space='WORLD') if False else None
        r=n.mixc(r1,(.24,.24,.24),n.ramp(s.math(n,'ADD',wa,s.math(n,'MULTIPLY',n.noise(6,6),.4)),[(.55,0),(1.15,1)])); n.k(r,n.b.inputs['Roughness']); nr=n.bump(a1,.35,.006); nr=n.bump(m1,.5,.012,nr); n.k(n.bump(n.noise(210,4),.35,.003,nr),n.b.inputs['Normal']); s.g['setp'](n.b,Specular_IOR_Level=.5)
        s.roadO=s.grid('road',X,Z,Y,[n.m],dict(hole=hm,mud=mud,wet=wet,edg=ed)); return s.roadO
    def water(s):
        n=s.mat('water'); n.b.inputs['Base Color'].default_value=(.030,.022,.015,1); s.g['setp'](n.b,Roughness=.035,IOR=1.333,Specular_IOR_Level=.5); n.k(n.bump(n.noise(22,3),.05,.004,n.bump(n.noise(5,2),.04,.01)),n.b.inputs['Normal']); s.wat=n
        for h in s.holes:
            if not h['w'] and h['r']<.5: continue
            if not s.zr[0]<h['z']<s.zr[1]: continue
            u=np.linspace(-1.45,1.45,24); X,Z=np.meshgrid(h['x']+u*h['r'],h['z']+u*h['r']/.82); t=np.linspace(0,2*np.pi,48); rx,rz=h['x']+np.cos(t)*h['r']*1.05,h['z']+np.sin(t)*h['r']*1.05/.82; gy=s.ry.ev(rz,rx); y0=float(np.median(gy)); y=min(y0-h['d']*.46,float(gy.min())-.004) # level water on a slope: never above the lowest lip
            an,ra=np.meshgrid(np.linspace(0,2*np.pi,49),np.linspace(0,1.05,14)); X,Z=h['x']+np.cos(an)*ra*h['r'],h['z']+np.sin(an)*ra*h['r']/.82
            if not (s.ry.ev(Z.ravel(),X.ravel())<y).any(): continue
            s.grid('wt',X,Z,np.full(X.shape,y),[n.m])
        # long shallow pools in the ruts of the shoulder
        for i in range(26):
            r=random.Random(i*7); sd=r.choice((-1,1)); z=r.uniform(*s.zr); L=r.uniform(.5,2.2); xs=sd*3.72; X,Z=np.meshgrid(xs+np.linspace(-.3,.3,10),z+np.linspace(-L,L,40)); y=float(min(np.max(s.sh(xs+np.linspace(-.3,.3,13),np.full(13,e))) if 0 else np.min(s.sh(np.full(13,xs),e+np.linspace(-.05,.05,13))) for e in(z-L,z+L)))+.006; s.grid('wt',X,Z,np.full(X.shape,y),[n.m])
    def sh(s,x,z):
        """the ground beside the road, with ruts and clods"""
        x=np.asarray(x,float); z=np.asarray(z,float); ax=np.abs(x); q=np.clip((ax-2.7)/2.4,0,1); y=s.h(x,z)+.095*(1-sm(.55,1,q))-.055*np.exp(-((ax-3.72)/.17)**2)-.035*np.exp(-((ax-5.25)/.2)**2)*(x>0)*0+.05*(fb(x,z,.9,4)-.5); return y+s.crat(x,z)
    def ground(s,step=.075,x0=-15,x1=26):
        z0,z1=s.zr; x=np.arange(x0,x1,step); z=np.arange(z0,z1,step); X,Z=np.meshgrid(x,z); ax=np.abs(X); g=np.clip(sm(3.9,5.6,ax+1.7*(fb(X,Z,.8,4)-.5)),0,1); 
        for cx,cz,r in s.crater: g*=sm(1.2,2.4,np.hypot(X-cx,Z-cz)/r+.8*(fb(X,Z,2.2,4)-.5))
        s.gm=(x,z,g); Y=s.sh(X,Z)+samp('brown_mud_02',X,-Z,2.0)*.055*(1-.6*g)+samp('farm_soil',X,-Z,2.3)*.03; Y=np.where(ax<2.95,Y-.5,Y); bare=1-g
        n=s.mat('ground'); a1,r1,_=s.scan(n,'brown_mud_02',2.0); a2,r2,_=s.scan(n,'grass_path_3',2.7,.3); a3,_,_=s.scan(n,'forest_ground_04',2.2,1.1); a4,_,_=s.scan(n,'gravel_floor_03',1.4); ga=s.attr(n,'grs'); wa=s.attr(n,'gwet'); gv=s.attr(n,'grav'); gr=n.mixc(s.hsv(n,a2,.85,.48),s.hsv(n,a3,.7,.55),n.ramp(n.noise(.9,5),[(.4,0),(.62,1)])); c=n.mixc(a1,a4,n.ramp(s.math(n,'ADD',gv,s.math(n,'MULTIPLY',n.noise(12,5),.5)),[(.55,0),(.95,.8)])); c=n.mixc(c,gr,ga); c=n.mixc(c,n.ramp(wa,[(0,1),(1,.5)]),1,'MULTIPLY'); n.k(c,n.b.inputs['Base Color']); n.k(n.mixc(r1,(.22,.22,.22),wa),n.b.inputs['Roughness']); n.k(n.bump(n.noise(130,5),.5,.006,n.bump(a1,.6,.015)),n.b.inputs['Normal']); 
        s.gO=s.grid('ground',X,Z,Y,[n.m],dict(grs=g,gwet=np.clip(np.exp(-((ax-3.72)/.3)**2)+.4*bare*(fb(X,Z,.7,3)>.52),0,1),grav=np.clip(1.25-np.abs(ax-3.2)/.8,0,1)))
        # far away: fields to the horizon
        for nm,a,b,st,hole in(('mid',-170,170,.8,True),('far',-500,500,10,False)):
            xx=np.arange(a,b+.1,st); zz=np.arange(-160 if hole else -500,(330 if hole else 500)+.1,st); X,Z=np.meshgrid(xx,zz); Y=s.h(X,Z)+.25*(fb(X,Z,.12,3)-.5)*(np.abs(X)>30); ins=(X>x0+.6)&(X<x1-.6)&(Z>z0+.6)&(Z<z1-.6); Y=np.where(ins,Y-1.2,Y-(.0 if hole else 2.0)); rd=(np.abs(X)<3.3); fld=sm(30,34,np.abs(X+3)); n=s.mat(nm); a2,_,_=s.scan(n,'grass_path_3',5.0); a3,_,_=s.scan(n,'farm_soil',7.0); a1,_,_=s.scan(n,'asphalt_02',3.0); fa=s.attr(n,'fld'); c=n.mixc(n.mixc(s.hsv(n,a2,.8,.45),(.075,.074,.036),.5),n.mixc(a3,(.055,.044,.032),.5),s.math(n,'MULTIPLY',fa,n.ramp(n.noise(.012,2),[(.47,0),(.50,1)]))); c=n.mixc(c,s.hsv(n,a1,.5,.7),s.attr(n,'rd')); n.k(c,n.b.inputs['Base Color']); n.b.inputs['Roughness'].default_value=.9; n.k(n.bump(n.noise(3,6),1,.10),n.b.inputs['Normal']); s.grid(nm,X,Z,Y+np.where(rd,.14,0),[n.m],dict(fld=fld*(1-rd),rd=rd*1.))
    # ---- instances ----
    def scatter(s,name,objs,P,rot,scl,idx=None,seed=1):
        """points with their own turn and size carry copies of objects"""
        c=bpy.data.collections.new(name+'_c'); [c.objects.link(o) for o in objs]; me=bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co',np.asarray(P,f4).ravel()); o=bpy.data.objects.new(name,me); s.col.objects.link(o); r=np.random.RandomState(seed)
        me.attributes.new('rot','FLOAT_VECTOR','POINT').data.foreach_set('vector',np.asarray(rot,f4).ravel()); me.attributes.new('scl','FLOAT','POINT').data.foreach_set('value',np.asarray(scl,f4)); me.attributes.new('ix','INT','POINT').data.foreach_set('value',np.asarray(idx if idx is not None else r.randint(0,len(objs),len(P)),np.int32))
        t=bpy.data.node_groups.new(name,'GeometryNodeTree'); t.interface.new_socket('g',in_out='INPUT',socket_type='NodeSocketGeometry'); t.interface.new_socket('g',in_out='OUTPUT',socket_type='NodeSocketGeometry'); A=t.nodes.new; i=A('NodeGroupInput'); u=A('NodeGroupOutput'); p=A('GeometryNodeInstanceOnPoints'); ci=A('GeometryNodeCollectionInfo'); ci.inputs[0].default_value=c; ci.inputs['Separate Children'].default_value=True; ci.inputs['Reset Children'].default_value=True; p.inputs['Pick Instance'].default_value=True; L=t.links.new
        for an,ty,so in(('rot','FLOAT_VECTOR','Rotation'),('scl','FLOAT','Scale'),('ix','INT','Instance Index')):
            q=A('GeometryNodeInputNamedAttribute'); q.data_type=ty; q.inputs[0].default_value=an; out=next(x for x in q.outputs if x.enabled and x.name=='Attribute')
            if an=='rot': e=A('FunctionNodeEulerToRotation'); L(out,e.inputs[0]); out=e.outputs[0]
            L(out,p.inputs[so])
        L(i.outputs[0],p.inputs['Points']); L(ci.outputs[0],p.inputs['Instance']); L(p.outputs[0],u.inputs[0]); m=o.modifiers.new('g','NODES'); m.node_group=t; return o
    def gltf(s,p,sat=1,val=1):
        old=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=p); L=[o for o in bpy.data.objects if o not in old and o.type=='MESH']
        for o in L:
            o.data.transform(o.matrix_world); o.matrix_world=M(); o.parent=None
            for c in list(o.users_collection): c.objects.unlink(o)
            c=o.data.vertices; a=np.empty(len(c)*3,f4); c.foreach_get('co',a); a=a.reshape(-1,3); a-=[(a[:,0].min()+a[:,0].max())/2,(a[:,1].min()+a[:,1].max())/2,a[:,2].min()]; c.foreach_set('co',a.ravel())
        for m in {m for o in L for m in o.data.materials}:
            b=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
            if b and b.inputs['Base Color'].links and (sat!=1 or val!=1): src=b.inputs['Base Color'].links[0].from_socket; h=m.node_tree.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=sat; h.inputs['Value'].default_value=val; m.node_tree.links.new(src,h.inputs['Color']); m.node_tree.links.new(h.outputs[0],b.inputs['Base Color'])
        return L
    def grass(s,n=26000,far=30):
        N2=FD+'/cc0/polyhaven-models-nature-2/'; A=s.gltf(N2+'grass_medium_02/1k/grass_medium_02_1k.gltf',1.0,1.15); B=s.gltf(N2+'grass_medium_01/1k/grass_medium_01_1k.gltf',.75,.85); print('grass',[(o.name,len(o.data.polygons),[round(x,2) for x in o.dimensions]) for o in A+B],flush=True); r=np.random.RandomState(5); k=int(n*2.6); x=np.where(r.rand(k)<.62,np.sign(r.rand(k)-.5)*(3.3+r.rand(k)**1.3*11),r.uniform(-far,far,k)); z=r.uniform(s.zr[0],s.zr[1],k); xs,zs,g=s.gm; i=np.clip(((x-xs[0])/(xs[1]-xs[0])).astype(int),0,len(xs)-1); j=np.clip(((z-zs[0])/(zs[1]-zs[0])).astype(int),0,len(zs)-1); out=(x<xs[0])|(x>xs[-1]); w=np.where(out,1,g[j,i])*(.45+.9*sm(.36,.58,fb(x,z,.35,4))); ok=(np.abs(x)>3.2)&(r.rand(k)<w); ok&=np.all([np.hypot(x-a_,z-b_)>q_ for a_,b_,q_ in getattr(s,'clear',[])]+[ok],0); x=x[ok][:n]; z=z[ok][:n]; y=s.sh(x,z)-.02; m=len(x); idx=np.where(fb(x,z,.22,3)+.25*(r.rand(m)-.5)>.50,r.randint(0,len(A),m),len(A)+r.randint(0,len(B),m)); sc=(.75+1.25*r.rand(m)**1.4)*(1.2-.35*np.exp(-((np.abs(x)-4)/1.5)**2)); print('clumps',m); s.scatter('grass',A+B,np.stack([x,-z,y],1),np.stack([r.normal(0,.10,m),r.normal(0,.10,m),r.rand(m)*6.28],1),sc,idx)
    def stones(s,n=9000):
        r=np.random.RandomState(8); L=[]; mt=s.mat('stone'); a,_,_=s.scan(mt,'gravel_floor_03',.6); mt.k(mt.mixc(a,(.25,.22,.18),.35),mt.b.inputs['Base Color']); mt.b.inputs['Roughness'].default_value=.75; md=s.mat('clod'); a,_,_=s.scan(md,'brown_mud_02',.7); md.k(a,md.b.inputs['Base Color']); md.b.inputs['Roughness'].default_value=.8; md.k(md.bump(md.noise(60,5),.8,.01),md.b.inputs['Normal'])
        import bmesh
        for q in range(8):
            bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2 if q<5 else 3,radius=1); 
            for v in bm.verts: c=v.co.copy(); v.co=c*(.70+.55*NZ.noise(c*1.1+V((q*3,1,2)))+.22*NZ.noise(c*3+V((q,5,q))))*1.0; v.co.z*=.7
            me=bpy.data.meshes.new('st'); bm.to_mesh(me); bm.free(); me.materials.append(mt.m if q<5 else md.m); me.shade_smooth() if q>4 else None; o=bpy.data.objects.new('st%d'%q,me); L.append(o)
        s.clodO=L[5:]; s.stoneO=L[:5]; sd=np.sign(r.rand(n)-.5); near=r.rand(n)<.78; x=np.where(near,sd*(2.55+r.rand(n)**1.7*1.6),r.uniform(-2.9,2.9,n)); z=r.uniform(*s.zr,n); D=s.hole(x,z); y=np.where(np.abs(x)<3.0,s.base(x,z)-D,s.sh(x,z)); sc=.004+r.rand(n)**5*.045+.004*(D>.02); s.scatter('stones',[o.copy() for o in L],np.stack([x,-z,y+sc*.2],1),r.rand(n,3)*6.28,sc,np.where(np.abs(x)>3.1,r.randint(3,8,n),r.randint(0,5,n)))
        for cx,cz,rr in s.crater: # what the shell has thrown around
            k=2600; a=r.rand(k)*6.28; q=rr*(.8+np.abs(r.normal(0,1.5,k))); x=cx+np.sin(a)*q; z=cz+np.cos(a)*q; y=np.where(np.abs(x)<3.0,s.base(x,z)-s.hole(x,z)+s.crat(x,z),s.sh(x,z)); sc=.008+r.rand(k)**4*.10; s.scatter('thr',[o.copy() for o in L],np.stack([x,-z,y+sc*.25],1),r.rand(k,3)*6.28,sc,np.where(r.rand(k)<.8,r.randint(5,8,k),r.randint(0,5,k)))
    # ---- trees of the belt ----
    def trees(s,n=130):
        bk=s.mat('bark'); g=bk.noise(30,7,.65); bk.k(bk.ramp(g,[(.3,(.030,.025,.020)),(.7,(.115,.098,.080))]),bk.b.inputs['Base Color']); bk.b.inputs['Roughness'].default_value=.92; bk.k(bk.bump(g,.9,.03),bk.b.inputs['Normal'])
        wd=s.mat('split'); g=wd.noise(40,5); wd.k(wd.ramp(g,[(.3,(.36,.22,.11)),(.7,(.62,.46,.28))]),wd.b.inputs['Base Color']); wd.b.inputs['Roughness'].default_value=.85
        lf=s.mat('leaf'); oi=lf.add('ShaderNodeObjectInfo'); gz=lf.noise(1.3,4); lf.k(lf.ramp(gz,[(.35,(.055,.070,.018)),(.55,(.105,.100,.024)),(.72,(.190,.125,.030))]),lf.b.inputs['Base Color']); s.g['setp'](lf.b,Roughness=.55,Transmission_Weight=.0); tl=lf.add('ShaderNodeBsdfTranslucent'); tl.inputs[0].default_value=(.16,.17,.03,1); mx=lf.add('ShaderNodeMixShader'); mx.inputs[0].default_value=.35; o_=next(x for x in lf.n if x.type=='OUTPUT_MATERIAL'); lf.k(lf.b.outputs[0],mx.inputs[1]); lf.k(tl.outputs[0],mx.inputs[2]); lf.k(mx.outputs[0],o_.inputs[0])
        K=[]
        for q in range(9):
            R=random.Random(q*13+2); VV=[];F=[];MI=[]; broken=q>=6; LP=[]
            def tube(P,r0,r1,ns):
                b=len(VV); up=V((.3,.9,.1))
                for i,p in enumerate(P):
                    t=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); u=t.cross(up).normalized(); w=t.cross(u); rr=r0+(r1-r0)*i/(len(P)-1)
                    for k in range(ns): a=k/ns*math.tau; VV.append(p+(u*math.cos(a)+w*math.sin(a))*rr*(1+.15*math.sin(a*3+q)))
                for i in range(len(P)-1):
                    for k in range(ns): F.append((b+i*ns+k,b+i*ns+(k+1)%ns,b+(i+1)*ns+(k+1)%ns,b+(i+1)*ns+k)); MI.append(0)
            def grow(p,d,L,r,lv):
                n=[9,6,5,4][lv]; P=[p]; dd=d.copy()
                for i in range(n): dd=(dd+V((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1)+[.0,.25,.12,.0][lv]))*[.07,.16,.22,.28][lv]).normalized(); P.append(P[-1]+dd*L/n)
                tube(P,r,r*([.25,.25,.3,.4][lv] if not(broken and lv==0) else .8),[9,6,4,3][lv])
                if lv==3 or (lv==0 and broken and L<4):
                    if lv==3 and q in(0,1,2,3,4,6):
                        for i in range(R.randint(2,5)): LP.append((P[R.randint(1,n)],R.random()))
                    return P
                c=[R.randint(15,20),7,5][lv]
                for i in range(c):
                    k=(.26+.74*i/c) if lv==0 else (.25+.75*R.random()); j=min(n-1,int(k*n)); b=P[j].lerp(P[j+1],k*n-j); t=(P[j+1]-P[j]).normalized(); a=R.random()*math.tau if lv else i*2.4+R.random(); sd=t.orthogonal().normalized(); sd=Q(t,a)@sd; an=[.85,.75,.75][lv]*R.uniform(.7,1.2); grow(b,(t*math.cos(an)+sd*math.sin(an)).normalized(),L*[.42,.45,.5][lv]*(1.25-.75*k)*R.uniform(.7,1.2),r*[.36,.42,.45][lv]*(1.2-.6*k),lv+1)
                return P
            H=R.uniform(7.5,11) if not broken else R.uniform(2.4,3.6) if q>6 else 5.2; P=grow(V((0,0,-.15)),V((R.gauss(0,.06),R.gauss(0,.06),1)).normalized(),H,.13*R.uniform(.8,1.35)*(1.2 if broken else 1),0)
            if broken: # splinters of white wood where it broke
                tp=P[-1]
                for i in range(16): a=R.random()*math.tau; c=V((math.cos(a),math.sin(a),0))*.09*R.random()**.5; b=len(VV); h=R.uniform(.12,.7); [VV.append(tp+c+V((math.cos(t),math.sin(t),-6))*.022) for t in(0,2.1,4.2)]; VV.append(tp+c*1.5+V((0,0,h))); [ (F.append((b+k,b+(k+1)%3,b+3)),MI.append(1)) for k in range(3)]
            for p,a in LP:
                for z in range(3): u=V((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1)-.5)).normalized(); w=u.orthogonal().normalized(); e=R.uniform(.045,.085); c=p+u*.06+V((R.gauss(0,.05),R.gauss(0,.05),0)); b=len(VV); VV+= [c,c+u*e+w*e*.45,c+u*e*2,c+u*e-w*e*.45]; F.append((b,b+1,b+2,b+3)); MI.append(2)
            me=bpy.data.meshes.new('tree'); me.from_pydata([tuple(v) for v in VV],[],F); [me.materials.append(m.m) for m in(bk,wd,lf)]; me.polygons.foreach_set('material_index',np.array(MI,np.int32)); me.shade_smooth(); K.append(bpy.data.objects.new('tree%d'%q,me)); 
        print('tree faces',[len(o.data.polygons) for o in K],flush=True); s.treeO=K; r=np.random.RandomState(6); T=[]
        for i in range(n): # the belt along the field, a second one far off, single ones by the road
            if i<78: x=18.5+r.rand()*9; z=-40+i*1.75+r.rand()*2
            else: x=-46+r.rand()*9-14*(i%3==0); z=-60+(i-78)*5.6+r.rand()*3
            dx,dz=19.4-9,29-6; t=np.clip(((x-9)*dx+(z-6)*dz)/(dx*dx+dz*dz),0,1)
            if math.hypot(x-9-dx*t,z-6-dz*t)<4.6 or math.hypot(x-19,z-29)<3.2: continue
            T.append((x,z,r.randint(0,9) if i<78 else r.randint(0,6)))
        T=np.array(T); x,z=T[:,0],T[:,1]; m=len(T); s.scatter('trees',K,np.stack([x,-z,s.h(x,z)],1),np.stack([r.normal(0,.05,m),r.normal(0,.05,m),r.rand(m)*6.28],1),.8+.45*r.rand(m),T[:,2].astype(int))
        # bushes under them: tops of the same trees set low
        k=170; x=17+r.rand(k)*12; z=r.uniform(-45,95,k); ok=np.array([math.hypot(a-9-(19.4-9)*np.clip(((a-9)*10.4+(b-6)*23)/637.,0,1),b-6-23*np.clip(((a-9)*10.4+(b-6)*23)/637.,0,1))>3.9 and math.hypot(a-19,b-29)>2.8 for a,b in zip(x,z)]); x,z=x[ok],z[ok]; k=len(x); s.scatter('bush',[o.copy() for o in K[:6]],np.stack([x,-z,s.h(x,z)-.5],1),np.stack([r.normal(0,.35,k),r.normal(0,.35,k),r.rand(k)*6.28],1),.20+.16*r.rand(k))
        br=s.gltf(FD+'/cc0/polyhaven-models-nature/dry_branches_medium_01/1k/dry_branches_medium_01_1k.gltf'); k=170; x=np.where(r.rand(k)<.75,13+r.rand(k)*14,3.6+r.rand(k)*6); z=r.uniform(-20,60,k); s.scatter('br',br,np.stack([x,-z,s.sh(x,z)+.01],1),np.stack([r.normal(0,.1,k),r.normal(0,.1,k),r.rand(k)*6.28],1),.8+.9*r.rand(k))
    def sky(s,rot=0,st=1.0):
        w=bpy.data.worlds.new('w'); s.sc.world=w; w.use_nodes=True; t=w.node_tree; bg=next((n for n in t.nodes if n.type=='BACKGROUND'),None) or t.nodes.new('ShaderNodeBackground'); e=t.nodes.new('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load(FD+'/cc0/polyhaven-hdris-fields-and-countryside/overcast_soil/overcast_soil_2k.hdr'); tc=t.nodes.new('ShaderNodeTexCoord'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,rot); L=t.links.new; L(tc.outputs['Generated'],mp.inputs[0]); L(mp.outputs[0],e.inputs[0]); L(e.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=st; out=next((n for n in t.nodes if n.type=='OUTPUT_WORLD'),None) or t.nodes.new('ShaderNodeOutputWorld'); L(bg.outputs[0],out.inputs[0]); s.bg=bg
        l=bpy.data.lights.new('sun','SUN'); l.energy=.55*st; l.angle=math.radians(24); l.color=(1,.93,.84); o=bpy.data.objects.new('sun',l); o.rotation_euler=(math.radians(58),0,math.radians(150)); s.col.objects.link(o)
