# room, table and patient come from the game (rend2.py builds them); here are the materials and the tools of the medics
import sys,os
FILM='/tmp/claude-0/s/902522923698/scratchpad/film'; os.chdir(FILM); sys.path.insert(0,FILM+'/op')
def start(D,W,SPP):
    sys.argv=['x',D,'-',str(W),str(SPP)]; src=open(FILM+'/rend2.py').read().split("for fr in J['frames']:")[0]; g={}; exec(compile(src,'rend2','exec'),g); return g
def mats(g):
    N=g['N']; setp=g['setp']; cloth=g['cloth']; skin=g['skin']; R=[]
    import bpy
    def gown(name,col):
        n=N(name); c,nr=cloth(n,col,.9); n.k(c,n.b.inputs['Base Color']); nr=n.bump(n.noise(30,3,.5),.35,.010,nr); n.k(nr,n.b.inputs['Normal']); setp(n.b,Roughness=.88,Sheen_Weight=.18); return n.m
    def glove(name,col):
        n=N(name); f=n.noise(42,4,.55); d=n.noise(170,3,.5); n.k(n.mixc(col,[x*.55 for x in col],n.ramp(f,[(.35,.55),(.7,0)])),n.b.inputs['Base Color']); setp(n.b,Subsurface_Weight=.12,Subsurface_Scale=.004,Specular_IOR_Level=.55,Coat_Weight=.12,Coat_Roughness=.25); n.k(n.ramp(d,[(.3,.30),(.75,.48)]),n.b.inputs['Roughness']); nr=n.bump(n.noise(60,4,.6),.55,.0022); nr=n.bump(n.noise(260,2,.5),.25,.0005,nr); n.k(nr,n.b.inputs['Normal']); return n.m
    def sk(name,col): n=N(name); c,nr=skin(n,col); n.k(c,n.b.inputs['Base Color']); n.k(nr,n.b.inputs['Normal']); return n.m
    def plain(name,col,rough,metal=0,bump=None):
        n=N(name); n.b.inputs['Base Color'].default_value=(*col,1); setp(n.b,Roughness=rough,Metallic=metal)
        if bump: n.k(n.bump(n.noise(bump[0],4),bump[1],bump[2]),n.b.inputs['Normal'])
        return n.m
    def paper(name,col):
        n=N(name); n.b.inputs['Base Color'].default_value=(*col,1); setp(n.b,Roughness=.9,Subsurface_Weight=.1,Subsurface_Scale=.003); n.k(n.bump(n.noise(900,2),.25,.0004,n.bump(n.noise(45,4),.3,.003)),n.b.inputs['Normal']); return n.m
    def steel():
        n=N('tool'); n.b.inputs['Base Color'].default_value=(.62,.63,.64,1); setp(n.b,Metallic=1); n.k(n.ramp(n.noise(220,5),[(.3,.14),(.8,.30)]),n.b.inputs['Roughness']); n.k(n.bump(n.noise(700,2),.08,.0002),n.b.inputs['Normal']); return n.m
    import glove as GL_; G1=GL_.material(g,blood=dict(cut=0,near=.0,open=0,wipe=.75,pull=.7,drop=.6,sew=.7,face=.7).get(sys.modules['__main__'].__dict__.get('SH'),0)); 
    return dict(doc=(gown('gownA',(.040,.150,.145)),G1,sk('skA',(.56,.33,.23)),gown('capA',(.045,.165,.160)),paper('maskA',(.50,.62,.66)),plain('bootA',(.03,.04,.04),.5)),
      nur=(gown('gownB',(.055,.175,.185)),G1,sk('skB',(.63,.40,.30)),paper('capB',(.30,.47,.55)),paper('maskB',(.52,.63,.66)),plain('bootB',(.35,.36,.35),.5)),steel=steel(),plain=plain,paper=paper,gown=gown)
