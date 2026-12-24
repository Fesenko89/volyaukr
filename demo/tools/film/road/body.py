# body.py OUT W AZ MUSCLE : the anatomical body (CC0), a bare torso by daylight
import sys; A=sys.argv[:]; sys.path.insert(0,'/tmp/claude-0/s/902522923698/scratchpad/film/rd'); import os
from world import *
import mh
out,W,az,mu=A[1],int(A[2]),float(A[3]),float(A[4]); w=World(RD+'/g4',W,16); w.sky(2.2,1.0); N,setp=w.g['N'],w.g['setp']
P,U,F,FT,G=mh.base(); u='macrodetails/universal-male-young-'; import muscle; X=mh.shape(muscle.MIX); keep=[F[i] for i in np.where(G=='body')[0]]; idx=np.unique(np.concatenate(keep)); mp=-np.ones(len(X),int); mp[idx]=range(len(idx)); X=X[idx]*.105; X[:,1]-=X[:,1].min()
print('height',np.ptp(X[:,1]),len(X)); me=bpy.data.meshes.new('b'); me.from_pydata(np.stack([X[:,0],-X[:,2],X[:,1]],1).tolist(),[],[tuple(int(mp[a]) for a in dict.fromkeys(f)) for f in keep]); me.shade_smooth(); o=bpy.data.objects.new('b',me); w.col.objects.link(o); b=o.modifiers.new('s','SUBSURF'); b.levels=2; b.render_levels=2; dg=bpy.context.evaluated_depsgraph_get(); m2=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=m2; me=m2; n_=len(me.vertices); q=np.empty(n_*3,f4); me.vertices.foreach_get('co',q); q=q.reshape(-1,3); no=np.array([v.normal[:] for v in me.vertices],f4); tz=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1); Y=muscle.sculpt(tz(q).astype(float),tz(no).astype(float)); 
from scipy.sparse import coo_matrix
ed=np.empty(len(me.edges)*2,np.int32); me.edges.foreach_get('vertices',ed); ed=ed.reshape(-1,2); G_=coo_matrix((np.ones(len(ed)*2),(np.r_[ed[:,0],ed[:,1]],np.r_[ed[:,1],ed[:,0]])),(n_,n_)).tocsr(); dg_=np.asarray(G_.sum(1)); X0=tz(q).astype(float); D_=Y-X0; bw=np.clip(-tz(no)[:,2:]*2+.3,0,1); D1=D_
for _i in range(6): D1=.4*D1+.6*(G_@D1)/dg_
D2=D_
for _i in range(2): D2=.4*D2+.6*(G_@D2)/dg_
Y=X0+D1*bw*1.12+D2*(1-bw); me.vertices.foreach_set('co',np.stack([Y[:,0],-Y[:,2],Y[:,1]],1).astype(f4).ravel()); me.update(); me.attributes.new('rest','FLOAT_VECTOR','POINT').data.foreach_set('vector',Y.astype(f4).ravel())
n=N('sk'); c,nr=w.g['skin'](n,(.44,.25,.165)); n.k(c,n.b.inputs['Base Color']); n.k(nr,n.b.inputs['Normal']); setp(n.b,Subsurface_Scale=.004); me.materials.append(n.m)
sc=w.sc; sc.render.resolution_x=W; sc.render.resolution_y=int(W*1.25); cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); w.col.objects.link(co); sc.camera=co; H=np.ptp(X[:,1]); f=V((0,0,H*.82)); p=V((math.sin(az)*3.2,-math.cos(az)*3.2,H*.82)); co.location=p; co.rotation_euler=(f-p).to_track_quat('-Z','Y').to_euler(); cam.lens=140; sc.view_settings.exposure=.2; sc.cycles.max_bounces=4
l=bpy.data.lights.new('k','AREA'); l.energy=150; l.size=.6; lo=bpy.data.objects.new('k',l); lo.location=(-2.2*math.cos(az)+.6*math.sin(az),-2.2*math.sin(az)-.6*math.cos(az),H+.7); lo.rotation_euler=(f-lo.location).to_track_quat('-Z','Y').to_euler(); w.col.objects.link(lo)
w.sc.world.node_tree.nodes['Background'].inputs[1].default_value*=.6 if 'Background' in w.sc.world.node_tree.nodes else 1; sc.render.filepath=out; sc.render.image_settings.file_format='PNG'; bpy.ops.render.render(write_still=True)
