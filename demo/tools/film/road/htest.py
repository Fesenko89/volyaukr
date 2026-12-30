import sys; A_=sys.argv[1]; sys.path.insert(0,'/tmp/claude-0/s/902522923698/scratchpad/film/rd'); from cast import *; from mathutils import Matrix as MM
w=World(RD+'/g5',640,16,(6,8)); import hand3
bpy.context.scene.world.node_tree.nodes.clear() if False else None
o,P=hand3.obj(bpy,hand3.material(w.g['N'],w.g['setp'],blood=sys.argv[2]=='1'),w.col.objects.link)
for q in list(bpy.data.objects):
    if q!=o and q.type in('MESH','CURVES'): q.hide_render=True
o.matrix_world=MM(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))@MM.Translation((-.80,-1.4555,.065)); sc=w.sc; W=bpy.data.worlds.new('q'); W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(.45,.48,.52,1); sc.world=W
l=bpy.data.lights.new('k','AREA'); l.energy=9; l.size=.6; lo=bpy.data.objects.new('k',l); lo.location=(.3,-.8,.9); lo.rotation_euler=V((.3,-.8,.9)).to_track_quat('Z','Y').to_euler(); w.col.objects.link(lo)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); w.col.objects.link(co); sc.camera=co; cam.lens=70; cam.clip_start=.01; sc.view_settings.view_transform='AgX'; sc.render.image_settings.file_format='PNG'; sc.render.resolution_y=420
for i,p in enumerate(((.05,-.50,.34),(.42,-.12,.22),(.0,-.30,-.42))): co.location=p; co.rotation_euler=(-V(p)).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=A_+f'{i}.png'; bpy.ops.render.render(write_still=True)
