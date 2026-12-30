# sim.py SHOT [seconds] : lays the gowns of both medics for one shot -> op/sim/SHOT_D.npy, SHOT_N.npy
import sys,os,time; T0=time.time(); SH=sys.argv[1]; ONLY=float(sys.argv[2]) if len(sys.argv)>2 else 99
FILM='/tmp/claude-0/s/902522923698/scratchpad/film'; src=open(FILM+'/op/op.py').read(); a=src.index("os.makedirs(os.path.dirname(OUT)"); sys.argv=['op.py',SH,'x','64','1','0']; os.environ['NOGOWN']='1'; sys.path.insert(0,FILM+'/op'); exec(compile(src[:a],'op','exec'),globals())
import gown,numpy as np; Blood.push=lambda s:None
nF=min(n,int(ONLY*24)); PRE=34; SET=16; sc.render.fps=24; sc.frame_start=1; sc.frame_end=PRE+SET+nF
meds=[doc,nur]; K=[]
for f in range(nF+1): S['at'](f/24); K.append([({b:tuple(x.arm.pose.bones[b].rotation_quaternion) for b in x.basis},x.arm.matrix_world.copy()) for x in meds]); 
print('poses',round(time.time()-T0,1),flush=True)
for mi,x in enumerate(meds):
    x.arm.rotation_mode='QUATERNION'; prev={}
    def key_(fr,B,A,k):
        x.arm.matrix_world=A; [x.arm.keyframe_insert(p,frame=fr) for p in('location','rotation_quaternion','scale')]
        for b,q in B.items():
            q=Q(q); q=Q((1,0,0,0)).slerp(q,k) if k<1 else q
            if b in prev and prev[b].dot(q)<0: q.negate()
            prev[b]=q; pb=x.arm.pose.bones[b]; pb.rotation_quaternion=q; pb.keyframe_insert('rotation_quaternion',frame=fr)
    for fr in range(1,PRE+1,3): key_(fr,*K[0][mi],sm(1,PRE,fr))
    key_(PRE,*K[0][mi],1.)
    for f in range(nF+1): key_(PRE+SET+f,*K[f][mi],1.)
    P,Qd=gown.pattern(bpy,x.wide); o=gown.obj(bpy,'g'+x.name,P,Qd,x.caftan.data.materials[0]); W,nm=gown.weights(x,P)
    for c,nn in enumerate(nm):
        i=np.where(W[:,c]>.004)[0]
        if len(i): g_=o.vertex_groups.new(name=nn); [g_.add([int(j)],float(W[j,c]),'REPLACE') for j in i]
    pn=gown.pins(P); g_=o.vertex_groups.new(name='pin'); [g_.add([int(j)],float(pn[j]),'REPLACE') for j in np.where(pn>0)[0]]
    o.parent=x.arm; m_=o.modifiers.new('a','ARMATURE'); m_.object=x.arm; c_=o.modifiers.new('c','CLOTH'); s_=c_.settings; s_.quality=5; s_.mass=.35; s_.tension_stiffness=s_.compression_stiffness=14; s_.shear_stiffness=6; s_.bending_stiffness=2.0; s_.tension_damping=s_.compression_damping=8; s_.bending_damping=.6; s_.air_damping=2; s_.vertex_group_mass='pin'; s_.pin_stiffness=1; cc=c_.collision_settings; cc.collision_quality=2; cc.distance_min=.006; cc.use_self_collision=False; c_.point_cache.frame_start=1; c_.point_cache.frame_end=sc.frame_end; x.g=o
    for q in(x.caftan,x.trousers):
        for md in list(q.modifiers):
            if md.type!='ARMATURE': q.modifiers.remove(md)
        if q is x.caftan: # the body under the gown is a body, not another loose coat
            bm=bmesh.new(); bm.from_mesh(q.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<.90],context='VERTS')
            for v in bm.verts:
                a=abs(v.co.x); k=sm(.17,.27,a) if v.co.z>1.28 else 0; v.co.y=lerp(v.co.y,.073+(v.co.y-.073)*.62,k); v.co.z=lerp(v.co.z,1.452+(v.co.z-1.452)*.62,k)
            bm.to_mesh(q.data); bm.free()
        cm=q.modifiers.new('col','COLLISION'); q.collision.thickness_outer=.004; q.collision.cloth_friction=3; q.collision.damping=.5
for q in bpy.data.objects: # nothing else needs to be counted
    if q.type in('MESH','CURVES','CURVE') and q not in [z for x in meds for z in(x.g,x.caftan,x.trousers)]: q.hide_viewport=True
out={x.name:[] for x in meds}
for fr in range(1,sc.frame_end+1):
    sc.frame_set(fr)
    if fr in(4,10,16,22,34,42,50):
        dg=bpy.context.evaluated_depsgraph_get()
        for x in meds: e=x.g.evaluated_get(dg); me=e.to_mesh(); a=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',a); w=np.array(e.matrix_world); out[x.name].append((a.reshape(-1,3)@w[:3,:3].T+w[:3,3]).astype(np.float32)); e.to_mesh_clear()
    if fr in(1,20,50): print('frame',fr,round(time.time()-T0,1),flush=True)
for k,v in out.items(): v=np.stack(v); np.save(f'{FILM}/op/sim/dbg_{k}.npy',v); print(k,v.shape,'moves',round(float(np.linalg.norm(np.diff(v,axis=0),axis=2).max()),3) if len(v)>1 else '','box',v[0].min(0).round(2),v[0].max(0).round(2),flush=True)
print('sim',SH,round(time.time()-T0,1),flush=True)
