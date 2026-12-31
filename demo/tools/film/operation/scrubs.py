# her suit seen close: a cloth that hangs on the body and makes its own folds, a cut neck with a sewn band, a white shirt under it
import bpy,bmesh,math,os,numpy as np
from mathutils import Vector as V, Matrix as M
from mathutils.bvhtree import BVHTree
G=None
def _np(me,mw): P=np.array([mw@v.co for v in me.vertices]); return P
def loops(bm):
    be={e for e in bm.edges if e.is_boundary}; R=[]
    while be:
        e=be.pop(); r=[e.verts[0],e.verts[1]]
        while True:
            q=next((x for x in r[-1].link_edges if x in be),None)
            if q is None: break
            be.discard(q); r.append(q.other_vert(r[-1]))
        R.append(r[:-1] if r[-1] is r[0] else r)
    return R
def make(nur,yaw,FL,suit,white,cache):
    """in the pose of the moment; afterwards it goes with the chest"""
    sc=bpy.context.scene; col=sc.collection; ca=nur.caftan; vis=[(q,q.show_viewport) for q in ca.modifiers]
    for q in ca.modifiers: q.show_viewport=q.type=='ARMATURE'
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); e=ca.evaluated_get(dg); me=bpy.data.meshes.new_from_object(e); me.transform(e.matrix_world); [setattr(q,'show_viewport',v) for q,v in vis]
    fr=np.array([math.sin(yaw),-math.cos(yaw),0]); rt=np.array([math.cos(yaw),math.sin(yaw),0]); ch=np.array(nur.W['Chest'].to_translation())
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-4); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<FL+.86],context='VERTS'); bmesh.ops.triangulate(bm,faces=bm.faces)
    k=[v for v in bm.verts if not v.link_faces]; bmesh.ops.delete(bm,geom=k,context='VERTS')
    for _ in range(4): bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary],factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    for _ in range(5):
        L=[x for x in bm.edges if x.calc_length()>.0125]
        if not L: break
        bmesh.ops.subdivide_edges(bm,edges=L,cuts=1); bmesh.ops.triangulate(bm,faces=bm.faces)
    for _ in range(3): bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary],factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.normal_update(); R=max(loops(bm),key=lambda r:(np.mean([v.co.z for v in r]) if len(r)>12 else -9)); ring=np.array([v.co for v in R]); print('neck ring',len(ring),ring.mean(0).round(3),'verts',len(bm.verts),flush=True)
    body=bmesh.new(); m0=bpy.data.meshes.new('t'); bm.to_mesh(m0); body.from_mesh(m0); body.normal_update()
    for v in body.verts: v.co-=v.normal*.007
    mb=bpy.data.meshes.new('tee'); body.to_mesh(mb); body.free(); mb.materials.clear(); mb.materials.append(white); tee=bpy.data.objects.new('tee',mb); col.objects.link(tee); [setattr(p,'use_smooth',True) for p in mb.polygons]
    # the cut of the neck
    c=ring.mean(0); zf=ring[np.argmax((ring-c)@fr)][2]
    def cut(p): q=np.array(p)-c; a,f,d=abs(q@rt),q@fr,zf-p[2]; return f>0 and d>-.05 and a<.060*(1-(max(0,d)/.030)**2)
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if cut(f.calc_center_median())],context='FACES'); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
    # nothing but the largest piece
    R=max(loops(bm),key=lambda r:(np.mean([v.co.z for v in r]) if len(r)>12 else -9)); n=len(R)
    for _ in range(14):
        q=[(R[i-1].co+R[(i+1)%n].co)/2 for i in range(n)]
        for v,p in zip(R,q): v.co=v.co.lerp(p,.5)
    rs=set(R)
    for _ in range(5): bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary],factor=.4,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.normal_update()
    for v in bm.verts: v.co+=v.normal*.003
    from mathutils.kdtree import KDTree
    kd=KDTree(n); [kd.insert(v.co,i) for i,v in enumerate(R)]; kd.balance(); dn=np.array([kd.find(v.co)[2] for v in bm.verts]); mg=bpy.data.meshes.new('scrub'); bm.to_mesh(mg); bm.free(); mg.materials.clear(); mg.materials.append(suit); g=bpy.data.objects.new('scrub',mg); col.objects.link(g); [setattr(p,'use_smooth',True) for p in mg.polygons]
    if os.path.exists(cache) and len(np.load(cache))==len(mg.vertices): P=np.load(cache)
    else:
        vg=g.vertex_groups.new(name='pin'); [vg.add([i],float(max(0,1-d/.03)),'REPLACE') for i,d in enumerate(dn) if d<.03]
        cm=tee.modifiers.new('c','COLLISION'); tee.collision.thickness_outer=.003; tee.collision.cloth_friction=12
        q=g.modifiers.new('cl','CLOTH'); s=q.settings; s.quality=7; s.mass=.18; s.tension_stiffness=s.compression_stiffness=14; s.shear_stiffness=5; s.bending_stiffness=.10; s.air_damping=2.; s.vertex_group_mass='pin'; s.shrink_min=float(os.environ.get('SHR','-.075')); s.shrink_max=s.shrink_min; q.collision_settings.distance_min=.003; q.collision_settings.use_self_collision=True; q.collision_settings.self_distance_min=.003; q.point_cache.frame_start=1; q.point_cache.frame_end=70
        f0=sc.frame_current; hid=[(o,o.hide_viewport) for o in bpy.data.objects if o not in(g,tee)]; [setattr(o,'hide_viewport',True) for o,_ in hid]
        for f in range(1,int(os.environ.get('CLF','46'))): sc.frame_set(f)
        dg=bpy.context.evaluated_depsgraph_get(); P=np.array([v.co for v in g.evaluated_get(dg).data.vertices]); [setattr(o,'hide_viewport',h) for o,h in hid]; g.modifiers.remove(q); tee.modifiers.remove(cm); sc.frame_set(f0); np.save(cache,P); print('cloth',len(P),'moved',np.linalg.norm(P-np.array([v.co for v in mg.vertices]),axis=1).max().round(3),flush=True)
    mg.vertices.foreach_set('co',P.astype(np.float32).ravel()); mg.update(); N=np.array([v.normal for v in mg.vertices]); st=lambda x:np.clip(x,0,1); P=P+N*(.0014*st((.0175-dn)/.002)-.0009*np.exp(-((dn-.0150)/.0012)**2))[:,None]; mg.vertices.foreach_set('co',P.astype(np.float32).ravel()); mg.update()
    for o,t in((g,.0011),(tee,.0006)):
        q=o.modifiers.new('s','SUBSURF'); q.levels=0; q.render_levels=1 if o is g else 0; q=o.modifiers.new('t','SOLIDIFY'); q.thickness=t; q.offset=-1
    # the shirt goes on to the skin of the neck and ends in a narrow band
    H=nur.H.ob; bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); he=H.evaluated_get(dg); hm=he.to_mesh(); T=BVHTree.FromPolygons([he.matrix_world@v.co for v in hm.vertices],[tuple(p.vertices) for p in hm.polygons]); nr=len(ring); E=[]; bp=ring-.0*ring
    ax=np.array([ring[:,0].mean(),ring[:,1].mean()])
    for p in ring:
        g_=T.find_nearest(V((p[0],p[1],p[2]+.006))); w=np.array([p[0]-ax[0],p[1]-ax[1],0]); w/=np.linalg.norm(w); E.append(np.array(g_[0])+w*.0035)
    E=np.array(E)
    for _ in range(12): E=.5*E+.25*(np.roll(E,1,0)+np.roll(E,-1,0))
    rows=[]; W_=(ring-np.array([*ax,0])); W_[:,2]=0; W_/=np.linalg.norm(W_,axis=1)[:,None]
    s0=ring-W_*.0; 
    for t in np.linspace(0,1,7): q=s0*(1-t)+E*t; q[:,2]=s0[:,2]*(1-t)+E[:,2]*t-.007*(1-t)+.004*math.sin(t*math.pi)*0; rows.append(q)
    for a,b in((.0022,.0015),(.0028,.006),(.0024,.011),(.0008,.0135),(-.0012,.012),(-.0015,.004)): q=E+W_*a; q[:,2]=E[:,2]+b; rows.append(q)
    PP=np.concatenate(rows); F=[(i*nr+k,i*nr+(k+1)%nr,(i+1)*nr+(k+1)%nr,(i+1)*nr+k) for i in range(len(rows)-1) for k in range(nr)]; mk=bpy.data.meshes.new('crew'); mk.from_pydata(PP.tolist(),[],F); mk.materials.append(white); [setattr(p,'use_smooth',True) for p in mk.polygons]; crew=bpy.data.objects.new('crew',mk); col.objects.link(crew); q=crew.modifiers.new('s','SUBSURF'); q.levels=0; q.render_levels=2; q=crew.modifiers.new('t','SOLIDIFY'); q.thickness=.0008
    return dict(o=[g,tee,crew],W=nur.W['Chest'].copy())
def follow(S,nur,on=True):
    D=nur.W['Chest']@S['W'].inverted()
    for o in S['o']: o.matrix_world=D; o.hide_render=not on
    for o in nur.parts:
        n=o.name.split('.')[0]
        if o is nur.caftan or n in('Nband','Nneck'): o.hide_render=on
