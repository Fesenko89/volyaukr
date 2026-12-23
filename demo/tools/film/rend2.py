import bpy,json,sys,numpy as np,os,math
from mathutils import Vector
a=sys.argv; D=a[1]; OUT=a[2]; W=int(a[3]); SPP=int(a[4]); FR=[int(x) for x in a[5].split(',')] if len(a)>5 and a[5]!='all' else None
J=json.load(open(D+'/scene.json')); bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=0.03; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=6; c.transparent_max_bounces=24; c.caustics_reflective=c.caustics_refractive=False; c.sample_clamp_indirect=4
sc.render.resolution_x=W; sc.render.resolution_y=int(W/2.0/2)*2; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.render.use_persistent_data=True; sc.view_settings.exposure=.35
def srgb(h): h=h.lstrip('#'); v=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return [x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4 for x in v]
IM={}
def img(n,cs='sRGB'):
    if n not in IM: i=bpy.data.images.load(D+'/'+n+'.png'); i.colorspace_settings.name=cs; IM[n]=i
    return IM[n]
class N:
    def __init__(s,name):
        s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.n=s.t.nodes; s.l=s.t.links; s.b=next(x for x in s.n if x.type=='BSDF_PRINCIPLED')
    def add(s,t,**k):
        x=s.n.new(t)
        for a,b in k.items():
            if a.startswith('i_'): x.inputs[int(a[2:]) if a[2:].isdigit() else a[2:].replace('_',' ')].default_value=b
            else: setattr(x,a,b)
        return x
    def k(s,a,b): s.l.new(a,b)
    def col(s): return s.add('ShaderNodeVertexColor',layer_name='Col')
    def bump(s,h,st,dist,prev=None):
        b=s.add('ShaderNodeBump'); b.inputs['Strength'].default_value=st; b.inputs['Distance'].default_value=dist; s.k(h,b.inputs['Height']);
        if prev: s.k(prev,b.inputs['Normal'])
        return b.outputs['Normal']
    def noise(s,sc_,det=6,rough=.6): 
        g=s.n.get('Geo') or s.add('ShaderNodeNewGeometry',name='Geo'); x=s.add('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=sc_; x.inputs['Detail'].default_value=det; x.inputs['Roughness'].default_value=rough; s.k(g.outputs['Position'],x.inputs['Vector']); return x.outputs['Fac'] if 'Fac' in x.outputs else x.outputs[0]
    def ramp(s,f,p):
        r=s.add('ShaderNodeValToRGB'); e=r.color_ramp.elements; 
        while len(e)<len(p): e.new(.5)
        for q,(x,v) in zip(e,p): q.position=x; q.color=(v,v,v,1) if not isinstance(v,(tuple,list)) else (*v,1)
        s.k(f,r.inputs[0]); return r.outputs[0]
    def mixc(s,a,b,f,mode='MIX'):
        x=s.add('ShaderNodeMix',data_type='RGBA',blend_type=mode); 
        for sock,v in ((x.inputs[6],a),(x.inputs[7],b)):
            if hasattr(v,'links') or isinstance(v,bpy.types.NodeSocket): s.k(v,sock)
            else: sock.default_value=(*v,1)
        if isinstance(f,bpy.types.NodeSocket): s.k(f,x.inputs[0])
        else: x.inputs[0].default_value=f
        return x.outputs[2]
def setp(b,**k):
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
SK={'Лікар':(.56,.33,.23),'Лікарка':(.62,.38,.28),'Олесь':(.52,.31,.21)}
def skin(n,col):
    b=n.b; g=n.noise(9,5); g2=n.noise(900,3); g3=n.noise(55,6)
    warm=n.mixc(col,(.56,.24,.17),n.ramp(g3,[(.42,0.0),(.75,.30)])); warm=n.mixc(warm,(.72,.44,.30),n.ramp(g,[(.4,0),(.8,.25)]))
    r=n.ramp(g3,[(.3,.40),(.75,.56)]); n.k(r,b.inputs['Roughness']); setp(b,Subsurface_Weight=.22,Subsurface_Scale=.010,Subsurface_Radius=(1,.32,.16),Specular_IOR_Level=.45,Coat_Weight=.06,Coat_Roughness=.35)
    nr=n.bump(g2,.16,.0006); nr=n.bump(g3,.10,.002,nr); return warm,nr
def glove(n,b,sk):
    g=n.n['Geo']; s=n.add('ShaderNodeSeparateXYZ'); n.k(g.outputs['Position'],s.inputs[0]); f=n.ramp(s.outputs[2],[(0,1),(1,0)]); r=f.node; m=n.add('ShaderNodeMapRange'); m.inputs[1].default_value=0; m.inputs[2].default_value=.02; ax=n.add('ShaderNodeMath',operation='ABSOLUTE'); n.k(s.outputs[0],ax.inputs[0]); a1=n.add('ShaderNodeMath',operation='SUBTRACT'); a1.inputs[1].default_value=.56; n.k(ax.outputs[0],a1.inputs[0]); a2=n.add('ShaderNodeMath',operation='SUBTRACT'); a2.inputs[1].default_value=1.43; n.k(s.outputs[2],a2.inputs[0]); a3=n.add('ShaderNodeMath',operation='MAXIMUM'); n.k(a1.outputs[0],a3.inputs[0]); n.k(a2.outputs[0],a3.inputs[1]); n.k(a3.outputs[0],m.inputs[0]); inv=n.add('ShaderNodeMath',operation='SUBTRACT'); inv.inputs[0].default_value=1; n.k(m.outputs[0],inv.inputs[1])
    n.k(n.mixc(sk,(.045,.10,.30),inv.outputs[0]),b.inputs['Base Color']); q=n.add('ShaderNodeMath',operation='MULTIPLY'); q.inputs[1].default_value=.22; n.k(m.outputs[0],q.inputs[0]); n.k(q.outputs[0],b.inputs['Subsurface Weight'])
def cloth(n,col,scale=1):
    b=n.b; setp(b,Roughness=.92,Sheen_Weight=.10,Sheen_Roughness=.4); geo=n.n.get('Geo') or n.add('ShaderNodeNewGeometry',name='Geo'); hs=None
    for d in ('X','Z','Y'):
        w=n.add('ShaderNodeTexWave',bands_direction=d); w.inputs['Scale'].default_value=240*scale; w.inputs['Distortion'].default_value=.4; n.k(geo.outputs['Position'],w.inputs['Vector']); hs=w.outputs['Fac'] if hs is None else n.mixc(hs,w.outputs['Fac'],.5)
    f=n.noise(7,6,.62); c=n.mixc(col,(.0,.0,.0),n.ramp(f,[(.35,.34),(.7,.0)])); nr=n.bump(hs,.35,.0007); nr=n.bump(n.noise(14,4,.55),.45,.018,nr); return c,nr
def base(key,meta):
    m=meta['m']; n=N(key); b=n.b; who=meta['who']; colr=n.col().outputs['Color'] if os.path.exists(D+'/'+key+'.col') else (1,1,1)
    if m['basic']:
        e=n.add('ShaderNodeEmission'); e.inputs[0].default_value=(1,.95,.86,1); e.inputs[1].default_value=22; o=next(x for x in n.n if x.type=='OUTPUT_MATERIAL'); n.k(e.outputs[0],o.inputs[0]); return n.m
    if m['transp'] and m['map']:   # ink in the skin: the drawing over transparency
        t=n.add('ShaderNodeTexImage',image=img(m['map'])); t.extension='CLIP'; sk,nr=skin(n,t.outputs['Color']); inkc=n.mixc(n.mixc(t.outputs['Color'],(.42,.30,.30),1,'MULTIPLY'),(.50,.27,.17),.04); n.k(inkc,b.inputs['Base Color']); n.k(nr,b.inputs['Normal']); br=n.ramp(n.noise(420,4),[(.25,.82),(.6,1)]); ml=n.add('ShaderNodeMath',operation='MULTIPLY'); n.k(t.outputs['Alpha'],ml.inputs[0]); n.k(br,ml.inputs[1]); n.k(ml.outputs[0],b.inputs['Alpha']); return n.m
    if 'cloth' in meta['mat'] or 'person' in meta['mat'] or 'person' in meta['name']:
        s=n.add('ShaderNodeSeparateColor'); n.k(colr,s.inputs[0]); isk=n.ramp(s.outputs[2],[(.68,0),(.76,1)]); t=n.add('ShaderNodeTexImage',image=img(m['map'])); colr=n.mixc(colr,t.outputs['Color'],1,'MULTIPLY')
        cc,cn=cloth(n,colr); 
        n2=n.add('ShaderNodeBsdfPrincipled'); keep=n.b; keep_out=next(x for x in n.n if x.type=='OUTPUT_MATERIAL'); n.k(cc,keep.inputs['Base Color']); n.k(cn,keep.inputs['Normal']); n.b=n2; sc_,sn=skin(n,n.mixc(n.col().outputs['Color'],SK.get(who,(.50,.265,.165)),1,'MULTIPLY')); n.k(sc_,n2.inputs['Base Color']); n.k(sn,n2.inputs['Normal']); glove(n,n2,sc_) if who.startswith('Лікар') else None; mx=n.add('ShaderNodeMixShader'); n.k(isk,mx.inputs[0]); n.k(keep.outputs[0],mx.inputs[1]); n.k(n2.outputs[0],mx.inputs[2]); n.k(mx.outputs[0],keep_out.inputs[0]); n.b=keep; return n.m
    if who=='room' and m['map']: cc,cn=cloth(n,colr,.5); n.k(cc,b.inputs['Base Color']); n.k(cn,b.inputs['Normal']); return n.m
    if who.startswith('Олесь'): # hair
        n.k(n.mixc(colr,(.02,.012,.008),.4),b.inputs['Base Color']); setp(b,Roughness=.42,Specular_IOR_Level=.5); return n.m
    if who in('Лікар','Лікарка') and m['rough']>.6: cc,cn=cloth(n,colr); n.k(cc,b.inputs['Base Color']); n.k(cn,b.inputs['Normal']); return n.m
    n.k(colr,b.inputs['Base Color']); setp(b,Roughness=m.get('rough') or .5,Metallic=1.0 if m.get('rough')==.35 else 0); return n.m
def mroom():
    M=[]
    n=N('paint'); c_=n.col().outputs['Color']; f=n.noise(2.2,8,.65); g=n.noise(26,8,.7); c1=n.mixc(c_,(.16,.13,.09),n.ramp(f,[(.45,0),(.85,.35)])); c1=n.mixc(c1,(.42,.40,.35),n.ramp(g,[(.66,0),(.70,.55)])); n.k(c1,n.b.inputs['Base Color']); n.k(n.ramp(f,[(.3,.38),(.7,.7)]),n.b.inputs['Roughness']); n.k(n.bump(g,.35,.004,n.bump(n.noise(160,3),.12,.001)),n.b.inputs['Normal']); M.append(n.m)
    n=N('steel'); c_=n.col().outputs['Color']; n.k(c_,n.b.inputs['Base Color']); setp(n.b,Metallic=1); n.k(n.ramp(n.noise(30,6),[(.3,.22),(.8,.45)]),n.b.inputs['Roughness']); M.append(n.m)
    n=N('tiles'); geo=n.add('ShaderNodeNewGeometry',name='Geo'); br=n.add('ShaderNodeTexBrick',offset=0.0); mp=n.add('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,0); n.k(geo.outputs['Position'],mp.inputs[0]); n.k(mp.outputs[0],br.inputs['Vector']); br.inputs['Color1'].default_value=(.105,.105,.095,1); br.inputs['Color2'].default_value=(.17,.165,.145,1); br.inputs['Mortar'].default_value=(.03,.028,.024,1); br.inputs['Scale'].default_value=1; br.inputs['Mortar Size'].default_value=.006; br.inputs['Brick Width'].default_value=.33; br.inputs['Row Height'].default_value=.33; cc=n.mixc(br.outputs['Color'],(.05,.04,.03),n.ramp(n.noise(5,8,.7),[(.45,0),(.8,.6)])); n.k(cc,n.b.inputs['Base Color']); n.k(n.ramp(n.noise(4,8,.7),[(.35,.16),(.7,.5)]),n.b.inputs['Roughness']); inv=n.add('ShaderNodeInvert'); n.k(br.outputs['Fac'],inv.inputs[1]); n.k(n.bump(inv.outputs[0],.5,.004),n.b.inputs['Normal']); M.append(n.m)
    n=N('vinyl'); c_=n.col().outputs['Color']; n.k(n.mixc(c_,(.01,.012,.011),.3),n.b.inputs['Base Color']); setp(n.b,Roughness=.38,Coat_Weight=.25,Coat_Roughness=.2); n.k(n.bump(n.noise(18,5),.5,.012,n.bump(n.noise(420,3),.15,.0006)),n.b.inputs['Normal']); M.append(n.m)
    n=N('linen'); cc,cn=cloth(n,n.col().outputs['Color'],.8); n.k(cc,n.b.inputs['Base Color']); n.k(cn,n.b.inputs['Normal']); M.append(n.m); return M
RM=None; OB={}
def verts(k,f): p=np.fromfile(f'{D}/{k}.{f}.pos',np.float32).reshape(-1,3); return np.stack([p[:,0],-p[:,2],p[:,1]],1)
def build(k,f):
    global RM
    meta=J['meta'][k]; P=verts(k,f); I=np.fromfile(f'{D}/{k}.idx',np.uint32).reshape(-1,3).astype(np.int64)
    q=np.round(P/2e-4).astype(np.int64); _,first,inv=np.unique(q,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1); T=inv[I]; ok=(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2]); T=T[ok]; I0=I[ok]; ts=np.sort(T,1); _,u=np.unique(ts,axis=0,return_index=True); u.sort(); T=T[u]; I0=I0[u]
    me=bpy.data.meshes.new(k); V=P[first]; me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); me.loops.add(T.size); me.loops.foreach_set('vertex_index',T.ravel().astype(np.int32)); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start',np.arange(0,T.size,3,dtype=np.int32))
    if os.path.exists(f'{D}/{k}.uv'):
        uv=np.fromfile(f'{D}/{k}.uv',np.float32).reshape(-1,2)[I0.ravel()].copy()
        mp=meta['m']['map']
        if mp and not J['tex'][mp]['flip']: uv[:,1]=1-uv[:,1]
        me.uv_layers.new(name='UV').data.foreach_set('uv',uv.ravel())
    C=None
    if os.path.exists(f'{D}/{k}.col'):
        C=np.fromfile(f'{D}/{k}.col',np.float32).reshape(-1,3)*np.array(meta['m']['color']); L=C[I0.ravel()]; at=me.color_attributes.new('Col','FLOAT_COLOR','CORNER'); at.data.foreach_set('color',np.concatenate([L,np.ones((len(L),1),np.float32)],1).astype(np.float32).ravel())
    me.update(calc_edges=True); me.validate(); o=bpy.data.objects.new(k,me); sc.collection.objects.link(o)
    big=meta['who']=='room' and not meta['m']['map'] and not meta['m']['basic'] and C is not None and meta['m']['rough']>.5
    if big:
        RM=RM or mroom(); [me.materials.append(x) for x in RM]; fc=C[I0].mean(1); mi=np.zeros(len(T),np.int32); V3=V[T]; nrm=np.cross(V3[:,1]-V3[:,0],V3[:,2]-V3[:,0]); nz=nrm[:,2]/(np.linalg.norm(nrm,axis=1)+1e-12)
        near=lambda h,e=.02: (np.abs(fc/ (fc.max(1,keepdims=True)+1e-6) - np.array(srgb(h))/max(srgb(h))).max(1)<e*3)
        for h in ('#a9adad','#b4b8b8','#b8bcbc','#d9dcdc'): mi[near(h)&(fc.mean(1)>.3)]=1
        mi[(nz>.9)&(V3[:,:,2].max(1)<.03)]=2; tb=(np.abs(V3[:,:,0]).max(1)<.5)&(np.abs(V3[:,:,1]).max(1)<1.12)&(V3[:,:,2].min(1)>.7); mi[tb&(mi!=1)]=3; mi[tb&(mi!=1)&(V3[:,:,2].min(1)>.85)&(V3[:,:,1].max(1)<-.36)]=4; me.polygons.foreach_set('material_index',mi)
    else: me.materials.append(base(k,meta))
    me.shade_smooth()
    if big or (meta['who']=='room' and not meta['m']['map']): me.set_sharp_from_angle(angle=math.radians(35))
    else:
        if len(T)<20000: s=o.modifiers.new('s','SUBSURF'); s.levels=0; s.render_levels=2 if len(T)<9000 else 1; s.boundary_smooth='PRESERVE_CORNERS'
    if meta['m']['transp']: o.visible_shadow=False
    OB[k]=(o,first); return o
def light(kind,loc,e,size,col,to=None):
    l=bpy.data.lights.new('l',kind); l.energy=e; l.color=col
    if kind=='AREA': l.size=size
    else: l.shadow_soft_size=size
    o=bpy.data.objects.new('l',l); o.location=loc; sc.collection.objects.link(o)
    if to: o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    return o
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value=(.25,.4,.55,1); bg.inputs[1].default_value=.30
light('AREA',(0,-.28,2.05),26,.36,(1,.93,.82),(0,-.28,0)); light('AREA',(-2.0,1.9,2.2),12,1.0,(.45,.72,1),(0,0,.9)); light('AREA',(2.1,-1.6,1.9),8,.8,(1,.62,.32),(0,0,.9))
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.dof.use_dof=True; cam.dof.aperture_fstop=float(os.environ.get('FSTOP','2.4')); cam.sensor_fit='VERTICAL'; cam.sensor_height=18; cam.clip_start=.02
for fr in J['frames']:
    f=fr['f']
    if FR is not None and f not in FR: continue
    if os.path.exists(f'{OUT}{f:04d}.png'): continue
    for k in fr['L']:
        if k not in OB: build(k,f)
        else:
            o,first=OB[k]; o.data.vertices.foreach_set('co',verts(k,f)[first].ravel()); o.data.update()
    for k,(o,_) in OB.items(): o.hide_render=k not in fr['L']
    x=list(fr['cam']); x[1]=1.32+.2*fr['t']/4.6; P=Vector((x[0],-x[2],x[1])); Lk=Vector((x[3],-x[5],x[4])); co.location=P; co.rotation_euler=(Lk-P).to_track_quat('-Z','Y').to_euler(); v=math.radians(x[6]); cam.lens=9/math.tan(v/2)*float(os.environ.get('ZOOM','1.12')); cam.dof.focus_distance=(Lk-P).length
    sc.render.filepath=f'{OUT}{f:04d}.png'; bpy.ops.render.render(write_still=True); print('done',f,flush=True)
