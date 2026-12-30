# what every hand does, second by second. The doctor stands at +x, the nurse at -x, his head is at -y
SHOTS={}; R90=math.pi/2
def dirz(yaw): return (math.sin(yaw),-math.cos(yaw))
def pinchat(med,side,T,f,n,gr='pinch'):
    L=med.local(side,G[gr]); return dict(T=T,rot=frame(f,n,side),off=tuple((L['thumb']+L['index'])*.5),g=G[gr])
def restat(med,side,T,f,n,gr='flat',mid=True):
    L=med.local(side,G[gr] if isinstance(gr,str) else gr); return dict(T=T,rot=frame(f,n,side),off=tuple(L['middle' if mid else 'index']),g=G[gr] if isinstance(gr,str) else gr)
def up(p,z): return V((p[0],p[1],p[2]+z))
# ---------- supine: the shirt ----------
def snip(t,T,y0,step):
    """a cut: opens while it moves on, closes on the cloth"""
    n=math.floor(t/T); p=t/T-n; ka=sm(0,.30,p)*(1-sm(.42,.86,p)); go=n+sm(.05,.42,p); cutp=n+sm(.45,.88,p); return ka,y0-step*go,y0-step*cutp
def iv():
    pl=plain('tube',(.75,.80,.80),.12); t=bez('iv',pl,.0021,9,14); h=V((-.375,-.02,.935)); setbez(t,[(-.62,.70,1.66),(-.62,.69,1.45),(-.60,.62,1.18),(-.66,.45,.95),(-.60,.28,.90),(-.50,.14,.93),(-.43,.08,.96),(-.39,.03,.955),tuple(h)]); return t
FDIR=(0,0,1)
def supine():
    hairdo()
    global SHIRT; SHIRT=Shirt(); iv(); stand(-.06,.80,1.36); dish(.04,.80,1.367)
    for i,(x,a) in enumerate(((-.20,.1),(-.17,-.05),(-.145,.04))): rodmesh([(x,.74,1.372),(x+a*.12,.87,1.372)],.0028,'t',steel)
def cutting(t,T,y0,step,ya,free=False):
    ka,yt,yc=snip(t,T,y0,step); ys=y0-step*(t/T-.17); wf=lambda y,sd:(min(.085,.26*max(0,y-yc)**.82)+.045*math.exp(-((y-yc-.085)/.055)**2)*sm(0,.05,y-yc)); SHIRT.set(wf,.0095 if free else .0075); tip=V((.0,yt-.032,top(0,yt-.032)+.004)); a=V((.03,-.90,-.42)) if free else V((.02,-.80,-.60)); h=hold2(doc,'R',ka,G['shear'],G['shearO'],.062,.075,tip,a,(1,-.05,-.10)); h['pole']=(.55,.7,-.8)
    el=SHIRT.edge(yc+.075,1,wf(yc+.075,1)); dl=pinchat(doc,'L',up(el,.018),(-.84,.24,-.48),(.42,.42,-.80)); dl['pole']=(.35,-.45,-1.2); b=.006*math.sin(t*1.7)
    doc.pose(dict(at=(.50,ys*.8+.36),yaw=-math.radians(58),lean=.50+.008*math.sin(t*1.3),twist=0,neck=(.62,.10+.05*math.sin(t*.8),0),R=h,L=dl,breath=b)); draw2(doc,'R',h,SC[0],SC[1],.075); show(*SC[0],SC[1])
    er=SHIRT.edge(yc+.085,-1,wf(yc+.085,-1)); nl=pinchat(nur,'L',up(er,.016)+V((-.010,0,0)),(.86,-.24,-.45),(-.42,-.42,-.80)); nl['pole']=(-.35,.40,-1.3)
    yh=min(-.30,yc-.14); hx,hy=(-.19,-.47) if free else (-.055,max(yh,-.42)); nr_=restat(nur,'R',V((hx,hy,top(hx,hy)+.012)),(.80,.25,-.42),(.25,-.05,-1)); nr_['pole']=(-.6,-.9,-.5)
    nur.pose(dict(at=(-.50,-.22+ys*.25),yaw=math.radians(84),lean=.42+.008*math.sin(t*1.1+1),neck=(.60,-.12+.07*math.sin(t*.7+2),0),L=nl,R=nr_,breath=-b))
def cut_at(t):
    cutting(t,.78,.10,.034,0); h=hand(1,t); k=t/5; shoot((lerp(-.34,-.20,k)+h[0],lerp(2.02,1.80,k)+h[1],lerp(2.20,2.12,k)+h[2]),(.0,-.12,1.17),50,(0,-.05,1.18),stop=4)
SHOTS['cut']=dict(d=5.0,init=supine,at=cut_at)
def near_init(): supine(); chestuv()
def near_at(t):
    cutting(t,.60,-.12,.060,0,True); ka,yt,yc=snip(t,.60,-.12,.060); h=hand(2,t,.0012); shoot((-.13+h[0],yc-.40+h[1],1.53+h[2]),(.0,yc-.010,1.185),34,(0,yc-.03,1.19),stop=4)
SHOTS['near']=dict(d=2.2,init=near_init,at=near_at)
def open_at(t):
    o=sm(.15,2.1,t); W_=lambda y,sd:lerp(.055,.140,o)*(.90+.10*math.cos((y+.15)*5)); SHIRT.set(W_,.008); hide_all=[hide(x) for x in alltools()]
    y1=-.20; y2=-.36; e1=SHIRT.edge(y1,1,W_(y1,1)); e2=SHIRT.edge(y2,1,W_(y2,1)); off=sm(2.5,3.2,t)
    r=pinchat(doc,'R',up(e1,.012+.10*off)+V((.10*off,.05*off,0)),(-.86,-.24,-.45),(.42,-.42,-.80)); l=pinchat(doc,'L',up(e2,.012+.05*off)+V((.05*off,0,0)),(-.86,.22,-.45),(.42,.42,-.80)); r['pole']=(.35,.40,-1.3); l['pole']=(.35,-.45,-1.2)
    doc.pose(dict(at=(.52,-.10),yaw=-math.radians(82),lean=.46-.16*off,neck=(.62-.12*off,.05+.35*sm(2.7,3.6,t)*(1-sm(4.3,4.9,t)),0),R=r,L=l))
    e3=SHIRT.edge(-.22,-1,W_(-.22,-1)); nl=pinchat(nur,'L',up(e3,.014),(.86,-.24,-.45),(-.42,-.42,-.80)); nl['pole']=(-.35,.40,-1.3); np_=key(t,[(0,(-.075,-.40,1.22)),(1.1,(-.075,-.40,1.22)),(2.0,(-.066,-.545,1.155)),(2.35,(-.050,-.548,1.112))]); L=nur.local('R',G['flat']); nr_=dict(T=np_,rot=frame((.86,-.05,-.50),(.35,.35,-.85),'R'),off=tuple(L['middle']),g=gmix('flat','holder',0),pole=(-.6,-.9,-.4))
    nur.pose(dict(at=(-.50,-.36),yaw=math.radians(88),lean=.42,neck=(.58,-.20,0),L=nl,R=nr_)); h=hand(3,t); k=t/5; shoot((lerp(.10,.02,k)+h[0],lerp(.62,.46,k)+h[1],lerp(1.92,1.84,k)+h[2]),(0,-.27,1.16),42,(0,-.25,1.2),stop=4)
def chestuv():
    """the drawing of the chest is in the skin itself and lies on him straight, as the needle laid it"""
    im=next(n.image for mt in INK[1].data.materials for n in mt.node_tree.nodes if n.type=='TEX_IMAGE' and n.image); hide(INK[1]); w=.325; h=w*2048/1640; y0=-.418
    for mt in BODY.data.materials:
        t=mt.node_tree; add=t.nodes.new; ln=t.links.new
        def M(op,a,b=None,c=None):
            n=add('ShaderNodeMath'); n.operation=op
            for q,v in enumerate((a,b,c)):
                if v is not None: ln(v,n.inputs[q]) if hasattr(v,'links') else setattr(n.inputs[q],'default_value',v)
            return n.outputs[0]
        ge=add('ShaderNodeNewGeometry'); sp=add('ShaderNodeSeparateXYZ'); ln(ge.outputs['Position'],sp.inputs[0]); X_,Y_,Z_=sp.outputs; U_=M('SUBTRACT',.5,M('MULTIPLY',M('ARCSINE',M('DIVIDE',X_,.21)),.21/w)); V_=M('SUBTRACT',1.,M('DIVIDE',M('SUBTRACT',Y_,y0),h)); at=add('ShaderNodeCombineXYZ'); ln(U_,at.inputs[0]); ln(V_,at.inputs[1]); on=M('MULTIPLY',M('LESS_THAN',M('ABSOLUTE',X_),.20),M('GREATER_THAN',Z_,.99))
        tx=add('ShaderNodeTexImage'); tx.image=im; tx.extension='CLIP'; tx.interpolation='Cubic'; ln(at.outputs[0],tx.inputs['Vector'])
        for b in [n for n in t.nodes if n.type=='BSDF_PRINCIPLED']:
            i_=b.inputs['Base Color']; mx=add('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MIX'; l=i_.links[0].from_socket if i_.links else None
            if l: ln(l,mx.inputs[6])
            else: mx.inputs[6].default_value=i_.default_value
            dk=add('ShaderNodeMix'); dk.data_type='RGBA'; dk.blend_type='MULTIPLY'; dk.inputs[0].default_value=1; ln(tx.outputs['Color'],dk.inputs[6]); dk.inputs[7].default_value=(.62,.50,.50,1); ln(dk.outputs[2],mx.inputs[7]); mu=add('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=.90; ln(M('MULTIPLY',tx.outputs['Alpha'],on),mu.inputs[0]); ln(mu.outputs[0],mx.inputs[0]); ln(mx.outputs[2],i_)
def open_init():
    supine(); chestuv(); L_=[o for o in bpy.data.objects if o.type=='LIGHT']; L_[0].data.energy=11; g['light']('AREA',(-1.25,-.95,1.72),15,.30,(1,.93,.84),(0,-.22,1.12))
SHOTS['open']=dict(d=5.0,init=open_init,at=open_at)
# ---------- prone ----------
def headturn(o,k=1):
    P=[v.co.copy() for v in o.data.vertices]; c=V((0,0,1.045)); Pn=[]
    for p in P: a=-math.radians(80)*k*sm(-.535,-.665,p.y); q=p-c; Pn.append(V((c.x+q.x*math.cos(a)+q.z*math.sin(a)*1,p.y,c.z-q.x*math.sin(a)+q.z*math.cos(a)))+V((0,0,-.012*sm(-.55,-.68,p.y))))
    setco(o,Pn); return Pn
def black():
    """fresh black, no grey"""
    for mt in INK[0].data.materials:
        t=mt.node_tree
        for b in [n for n in t.nodes if n.type=='BSDF_PRINCIPLED']:
            [t.links.remove(l) for l in list(b.inputs['Base Color'].links)]; b.inputs['Base Color'].default_value=(.0065,.006,.006,1); im_=next(n for n in t.nodes if n.type=='TEX_IMAGE'); t.links.new(im_.outputs['Alpha'],b.inputs['Alpha']); b.inputs['Subsurface Weight'].default_value=0
INKK=.70; INKC=(.355,.655)   # how large the stag is on the back, and which point of the drawing lies under the wound
def smaller():
    """the stag is drawn smaller; the cut still goes across the antler"""
    me=INK[0].data; T=bvh(INK[0]); from mathutils import geometry; h=T.ray_cast(V((WC.x,WC.y,2)),V((0,0,-1))); ul=me.uv_layers[0].data; pl=me.polygons[h[2]]; a,b,c=[me.vertices[i].co for i in list(pl.vertices)[:3]]; q=geometry.barycentric_transform(h[0],a,b,c,*[V((*ul[i].uv,0)) for i in list(pl.loop_indices)[:3]]); print('wound uv',tuple(round(x,3) for x in q),flush=True)
    for l in ul: l.uv=((l.uv[0]-q.x)/INKK+INKC[0],(l.uv[1]-q.y)/INKK+INKC[1])
def prone(blood_=True):
    global WD,TB,FACE,FDIR; a_=math.radians(80); FDIR=(math.sin(a_),0,-math.cos(a_)); FACE=headturn(BODY); [headturn(x) for x in HAIR]; TB=bvh(BODY); hide(INK[0]) if False else None
    im=bpy.data.images.load(FILM+'/op/deer2.png'); [(setattr(n,'image',im),setattr(n,'extension','CLIP')) for mt in INK[0].data.materials for n in mt.node_tree.nodes if n.type=='TEX_IMAGE' and n.image]; black(); smaller()
    hairdo(); WD=Wound(); [bloodon(o) for o in (BODY,INK[0],WD.o[0])]; [openskin(o) for o in (BODY,INK[0])]; iv2=bez('iv',plain('tube',(.75,.80,.80),.12),.0021,8,14); setbez(iv2,[(-.62,.70,1.66),(-.62,.68,1.40),(-.60,.55,1.05),(-.62,.30,.92),(-.60,.0,.89),(-.56,-.30,.90),(-.50,-.50,.93),(-.42,-.60,.945)])
STROKES=[(t,a,b,0) for t,a,b in [(0.35,(.05,-.33),(-.12,-.29)),(1.05,(.06,-.245),(-.13,-.225)),(1.75,(.09,-.19),(-.11,-.165)),(2.45,(.10,-.125),(-.08,-.11)),(3.15,(.125,-.255),(.13,-.11)),(3.80,(-.06,-.32),(-.115,-.16))]]
def bloodbase(k=1):
    """at first the back is under blood: the drawing only shows through at the edge"""
    BL.a[:]=0; BL.pool(.045,-.225,.150*k,.125*k,1.,.5); BL.pool(-.045,-.25,.105*k,.085*k,.95,.5); BL.pool(.08,-.14,.095*k,.085*k,.95,.5); BL.pool(.14,-.30,.05,.10,.9); BL.pool(-.10,-.17,.05*k,.05*k,.7)
def strokes(t,upto=99):
    p=None
    for i,(t0,a,b,_) in enumerate(STROKES):
        if t<=t0: break
        u=min(1,(t-t0)/.55); an=math.atan2(b[1]-a[1],b[0]-a[0]); n=max(1,int(9*u))
        for j in range(n+1): v=u*j/n; BL.wipe(lerp(a[0],b[0],sm(0,1,v)),lerp(a[1],b[1],sm(0,1,v)),an,.034,.052,.10-.015*i)
def cleaned(k=1): bloodbase(); strokes(99); BL.a*=.5; BL.pool(WC.x,WC.y,.024*k,.012*k,.9); BL.pool(WC.x+.02,WC.y+.035,.007*k,.03*k,.85)
def wipe_init():
    global GZ; prone(); WD.set(.0046); GZ=Gauze('a')
def wipe_at(t):
    bloodbase(); strokes(t); BL.push(); WD.set(.0046); GZ.soak(min(1,.15+t*.22)); 
    ks=[(0,(.03,-.335,.075))]
    for t0,a,b,_ in STROKES: ks+= [(t0,(a[0],a[1],.007)),(t0+.55,(b[0],b[1],.007)),(t0+.68,((a[0]+b[0])/2,(a[1]+b[1])/2,.050))]
    ks+= [(4.5,(-.15,-.13,.10)),(6.2,(-.19,-.11,.11))]; q=key(t,ks); z=top(q[0],q[1]); T=V((q[0],q[1],z+q[2])); nz=topn(q[0],q[1]); L=nur.local('R',G['hook']); n_=(V((.25,.1,0))-nz).normalized(); R=frame((.62,.30,-.60),(.10,.10,-1),'R'); r=dict(T=T+V((0,0,.010)),rot=R,off=tuple((L['index']+L['middle']+L['ring'])/3),g=G['hook'],pole=(-.7,-.8,-.5)); lp=(-.13,-.43); l=restat(nur,'L',V((lp[0],lp[1],top(*lp)+.010)),(.75,-.45,-.45),(.10,.1,-1)); l['pole']=(-.6,.7,-.5)
    tr=sm(4.35,4.9,t); nur.pose(dict(at=(-.43,-.29),yaw=math.radians(86),lean=.50-.05*tr,neck=(.62-.10*tr,-.05+.06*math.sin(t*1.2),0),R=r,L=l)); Rm=nur.W['Fist.R'].to_quaternion(); fp=(loc(nur.W['index_04_leaf_r'])+loc(nur.W['middle_04_leaf_r'])+loc(nur.W['ring_04_leaf_r']))/3; tl=nz*.8+V((0,0,.4)); place(GZ.o,fp-tl.normalized()*.004+V((.004,.002,-.006)),V((1,.2,0))-tl*V((1,.2,0)).dot(tl.normalized())*.6,V((0,1,0)))
    g_=G['pinch']; Tf=V((.235,-.17,1.32))+V((0,0,.004*math.sin(t*1.5))); a=V((-.62,-.18,-.76)); hr=pen(doc,'R',g_,Tf,a,(0,1,.2)); hr['pole']=(.6,.8,-.6); lq=(.165,-.42); dl=restat(doc,'L',V((lq[0],lq[1],top(*lq)+.010)),(-.80,.10,-.45),(-.1,.05,-1)); dl['pole']=(.5,-.9,-.5)
    doc.pose(dict(at=(.52,-.20),yaw=-math.radians(86),lean=.40+.08*tr,neck=(.60,-.05,0),R=hr,L=dl)); drawpen(doc,'R',hr,Tf,a,.035); show(*FC); h=hand(4,t,.0016); k=t/6.2; shoot((lerp(-.10,-.02,k)+h[0],lerp(.40,.27,k)+h[1],lerp(1.90,1.82,k)+h[2]),(.02,-.255,1.17),lerp(37,34,k),(.05,-.27,1.18),stop=4)
SHOTS['wipe']=dict(d=6.2,init=wipe_init,at=wipe_at)
def pull_init():
    global GZ,SHD; prone(); GZ=Gauze('b',.030,3); SHD=shard()
def pull_at(t):
    gp=key(t,[(0,.0044),(1.0,.0046),(1.6,.0062),(2.2,.0066),(3.0,.0046)]); WD.set(gp); cleaned(1+.35*sm(2.4,3.6,t)); BL.push(); w0=V((WC.x,WC.y,WD.zc)); 
    ax=key(t,[(0,(-.55,-.15,-.80)),(1.2,(-.40,-.10,-.90)),(2.4,(-.34,-.08,-.93)),(4.6,(-.72,-.05,-.55))]); wob=sm(1.5,1.7,t)*(1-sm(2.3,2.5,t)); T=w0+V(key(t,[(0,(.030,.012,.050)),(.85,(.003,.001,.007)),(1.35,(0,0,-.0065)),(1.75,(0,0,-.0065)),(2.35,(.001,.001,-.001)),(3.15,(.028,.022,.070)),(4.6,(.050,.030,.092))]))+V((.0012*math.sin(t*23),.0009*math.sin(t*31),0))*wob
    gap=key(t,[(0,.055),(1.2,.050),(1.65,.024),(4.6,.024)]); hr=pen(doc,'R',G['pinch'],T,ax,(0,1,.2)); hr['pole']=(.6,.8,-.6); ex,ey=WC.x+.034,WC.y-.036; dl=restat(doc,'L',V((ex,ey,top(ex,ey)+.0095)),(-.80,.42,-.42),(-.10,.10,-1),gmix('flat','hook',.3),False); dl['pole']=(.5,-.9,-.5)
    doc.pose(dict(at=(.50,-.19),yaw=-math.radians(88),lean=.50,neck=(.65,-.05,0),R=hr,L=dl)); tip=drawpen(doc,'R',hr,T,ax,gap); show(*FC)
    hide(SHD,t<1.3); y=(FC[0].matrix_world.to_3x3()@V((0,0,1))); place(SHD,T+V(ax).normalized()*.0035,V(ax)*.8+y*.5,y.cross(V(ax)))
    q=key(t,[(0,(-.075,-.115,.030)),(2.7,(-.070,-.115,.030)),(3.25,(.004,.002,.006)),(3.6,(.002,.002,.003)),(3.9,(.004,.004,.006)),(4.2,(0,0,.003)),(4.6,(0,0,.003))]); 
    if t<2.7: q=(-.085,-.120,.045)
    elif t<3.25: u=sm(2.7,3.25,t); q=(lerp(-.085,.004,u),lerp(-.120,.002,u),lerp(.045,.006,u)+.02*math.sin(u*math.pi))
    P=w0+V(q); L=nur.local('R',G['hook']); r=dict(T=P+V((0,0,.012)),rot=frame((.60,.50,-.60),(.10,.10,-1),'R'),off=tuple((L['index']+L['middle'])/2),g=G['hook'],pole=(-.7,-.8,-.5)); lp=(-.115,-.12); l=restat(nur,'L',V((lp[0],lp[1],top(*lp)+.010)),(.75,-.35,-.45),(.10,.1,-1)); l['pole']=(-.6,.7,-.5); nur.pose(dict(at=(-.49,-.29),yaw=math.radians(86),lean=.50,neck=(.62,-.05,0),R=r,L=l)); fp=(loc(nur.W['index_04_leaf_r'])+loc(nur.W['middle_04_leaf_r']))/2; place(GZ.o,fp+V((.002,.002,-.007)),(1,.3,0),(0,1,0)); GZ.soak(.35+.5*sm(3.2,4.3,t))
    h=hand(5,t,.0009); f=T if t>2.2 else w0; shoot((lerp(-.055,-.035,t/4.6)+h[0],WC.y+.225+h[1],1.485+h[2]),(WC.x+.006,WC.y-.004,WD.zc+key(t,[(0,.004),(2.2,.006),(3.4,.040),(4.6,.048)])),31,tuple(f),stop=5.6)
SHOTS['pull']=dict(d=3.5,init=pull_init,at=pull_at)
def drop_init():
    global SHD; prone(); WD.set(.0045); cleaned(); BL.push(); SHD=shard(); stand(-.02,.40,1.335); dish(.03,.40,1.342); [rodmesh([(x,.33,1.349),(x+a,.47,1.349)],.0028,'t',steel) for x,a in((-.19,.01),(-.165,-.006),(-.14,.004))]
    g['light']('AREA',(.5,.0,1.9),5,.25,(1,.95,.86),(.03,.40,1.35))
def drop_at(t):
    c=V((.035,.40,1.342+.0045)); T=c+V(key(t,[(0,(.01,-.005,.085)),(.45,(0,0,.060)),(1.0,(.012,-.01,.075)),(1.6,(.06,-.05,.14))])); ax=(-.55,.25,-.80); hr=pen(doc,'R',G['pinch'],T,ax,(.1,1,.2)); hr['pole']=(.7,.5,-.6); doc.pose(dict(at=(.50,.22),yaw=-math.radians(96),lean=.42,neck=(.62,.1,0),R=hr)); gap=.022+.045*sm(.45,.53,t); drawpen(doc,'R',hr,T,ax,gap); show(*FC); t0=.50; q=t-t0; y=(FC[0].matrix_world.to_3x3()@V((0,0,1)))
    if q<0: place(SHD,T+V(ax).normalized()*.0035,V(ax)*.8+y*.5,y.cross(V(ax)))
    else:
        z0=.060-.003; tf=math.sqrt(2*z0/9.8); 
        def fall(q):
            if q<tf: return z0-4.9*q*q,0,q*4
            q-=tf; v=.42; x=0
            for i in range(4):
                d=2*v/9.8
                if q<d: return v*q-4.9*q*q,x+.05*q*(.6**i),1.4+q*26*(.6**i)+i
                q-=d; x+=.05*d*(.6**i); v*=.42
            return 0,x,4.4
        z,x,a=fall(q); a=a if z>0 else math.pi*1.5; place(SHD,c+V((x-.004,x*.6,z+.0005)),(math.cos(a),.35,math.sin(a)*(1 if z>.0005 else .05)),(-.3,1,.1))
    nur.pose(dict(at=(-.52,-.20),yaw=math.radians(86),lean=.45,neck=(.6,0,0))); h=hand(6,t,.0008); shoot((-.17+h[0],.62+h[1],1.485+h[2]),(.030,.40,1.360),26,tuple(c),stop=4)
SHOTS['drop']=dict(d=1.7,init=drop_init,at=drop_at)
# sewing: each stitch has its place on the cut
ST_U=[-.80,-.52,-.24,.06,.36,.66]; CY=3.9
def stitch_mesh():
    n=N('silk'); n.b.inputs['Base Color'].default_value=(.007,.0065,.009,1); g['setp'](n.b,Roughness=1.,Specular_IOR_Level=.05,Sheen_Weight=0,Coat_Weight=0,Metallic=0); n.k(n.bump(n.noise(5200,2),.8,.00012),n.b.inputs['Normal']); return n.m   # braided silk: matt, a little fluffy
def sew_init():
    global SILK,TH,ST_O,GZ; prone(); SILK=stitch_mesh(); TH=bez('thread',SILK,.00036,25,8); GZ=Gauze('c',.026,6); ST_O=[]
    for i,u in enumerate(ST_U): o=bez('st%d'%i,SILK,.00042,13,8); k=bez('kn%d'%i,SILK,.00034,14,8); ST_O.append((o,k))
def stitchset(i,on):
    o,k=ST_O[i]; hide(o,not on); hide(k,not on)
    if not on: return
    u=ST_U[i]; Pq=[WD.skin(u,.0066*(1-q/6)) for q in range(12)]+[WD.skin(u,-.0066)]; W_=.0066
    # the thread lies on the skin and is stretched over the hollow between the two edges
    top_=max(p.z for p in Pq); Pq=[V((p.x,p.y,max(p.z+.0005,top_-.0009-.0022*abs(q/6-1)**3) if 0<q<12 else p.z-.0018)) for q,p in enumerate(Pq)]; a,b=Pq[0],Pq[-1]
    def along(t): x=t*12; k=min(11,int(x)); return Pq[k].lerp(Pq[k+1],x-k)
    setbez(o,along); c=along(.2)+V((0,0,.0005)); r=random.Random(i); e1=V((.003,.007,.0035)); e2=V((-.005,.005,.0030)); bow=lambda q:V((.0016*math.sin(q*3+i),-.0012*math.sin(q*3.1),.0016*math.sin(q*math.pi)-.0016*q*q)); setbez(k,lambda t: c+e1*(1-t/.3)+bow(1-t/.3) if t<.3 else c+e2*((t-.7)/.3)+bow((t-.7)/.3) if t>.7 else c+V((.0011*math.cos((t-.3)*31),.0011*math.sin((t-.3)*31),.0003+.0006*math.sin((t-.3)*20))))
def sew_state(t,first=3):
    c=int(t//CY); p=t-c*CY; i=min(len(ST_U)-1,first+c); return c,p,i
def sew_core(t,first=3,stop=99):
    t=min(t,stop); c,p,i=sew_state(t,first); u=ST_U[i]; cl0=ST_U[i-1]+.10; cl1=u+.10
    def react(s):
        um=u*s.L; gp=s.gap(um); e,x=gp+.0068,-(gp+.0068); s.sewn=[ST_U[j]*s.L for j in range(len(ST_U)) if j<i or j==i and p>3.15]
        prs=sm(.42,.62,p)*(1-sm(.70,.95,p)); tnt=sm(1.22,1.47,p)*(1-sm(1.50,1.62,p)); pl=sm(1.95,2.35,p)*(1-sm(2.95,3.12,p))
        # the forceps lift the far edge, the point presses the near one in, then stands under the skin of the other side and comes through
        s.tents=[(um,e,-.0024*prs-.0007*sm(.62,.8,p)*(1-sm(1.9,2.1,p)),.0034),(um,x,.0040*tnt+.0010*sm(1.5,1.6,p)*(1-sm(1.9,2.2,p)),.0036),(um,x,.0034*pl,.0040),(um,e,-.0016*pl,.0036),(um+.0075,gp+.002,.0024*(1-sm(2.3,2.6,p)),.0036)]
        s.dots=[(ST_U[j]*s.L,q*(s.gap(ST_U[j]*s.L)+.0064),.0009) for j in range(i) for q in(1,-1)]+([(um,e,.0011)] if p>.62 else [])+([(um,x,.0012)] if p>1.5 else [])
    WD.react=react; WD.set(.0040,lerp(cl0,cl1,sm(2.45,3.05,p))); [stitchset(j,j<i or j==i and p>3.15) for j in range(len(ST_U))]
    C=(WD.at(u,.0)+WD.at(u,-.0))*.5+V((0,0,.0012)); ux,vx,zz=WD.ux,WD.vx,V((0,0,1)); beta=key(p,[(0,196),(.55,196),(1.55,8),(1.95,8),(2.35,-55),(3.0,-75),(CY,-164)]); off=V(key(p,[(0,(-.045,.030,.050)),(.55,(0,0,.0008)),(1.95,(0,0,0)),(2.35,(-.010,-.004,.016)),(3.0,(-.055,.040,.082)),(3.3,(-.058,.040,.082)),(CY,(-.045,.030,.050))])); b=math.radians(beta); X=vx*math.cos(b)+zz*math.sin(b); Y=vx*math.sin(b)-zz*math.cos(b); O=C+off; place(ND,O,X,Y); hide(ND,False); np_=lambda s:O+(X*math.cos(math.radians(s))+Y*math.sin(math.radians(s)))*.0105
    sh=key(p,[(0,42),(1.55,42),(1.95,176),(3.3,176),(CY,42)]); rel=sm(1.50,1.62,p)*(1-sm(1.85,1.97,p)); T=np_(sh)+V((-.012,-.004,.016))*math.sin(max(0,min(1,(p-1.55)/.4))*math.pi); rol=key(p,[(0,35),(.55,40),(1.55,-48),(1.95,20),(3.0,45),(CY,35)]); a=(ux*.80+V((.05,.10,-.55))).normalized(); n0=Q(a,math.radians(rol))@V((.2,.75,-.6)); a_=a; tip=T+a*.004
    h=hold2(nur,'R',rel,G['holder'],G['shearO'],.018,.112,tip,a_,n0); h['pole']=(-.7,-.8,-.45)
    ta=np_(0)
    ent,exi=WD.skin(u,.0068),WD.skin(u,-.0068); far=C+V((.075,.040,.035))
    if p<1.6: setbez(TH,lambda q: ta.lerp(far,q)+V((0,0,-.030*math.sin(q*math.pi)))+V((0,.012*math.sin(q*6.3),0)))
    elif p<3.15:
        k=sm(1.6,2.9,p); tail=ent+V((.020,.012,.011))*(1-.5*k); mid=exi.lerp(ta,.5)+V((0,0,-.022*(1-k))); 
        def path(q):
            if q<.25: return tail.lerp(ent,q/.25)
            if q<.42: e=(q-.25)/.17; return ent.lerp(exi,e)+V((0,0,-.0085*math.sin(e*math.pi)))
            e=(q-.42)/.58; return exi.lerp(mid,min(1,e*2)) if e<.5 else mid.lerp(ta,e*2-1)
        setbez(TH,path)
    else: setbez(TH,lambda q: ta+V((.004*math.sin(q*5),.016*q,-.040*q)))
    return c,p,i,C,h,tip,a_
def lips_hand(t,C,p):
    g_=G['pinch']; T=C+WD.vx*(-.0125)+WD.ux*(.004)+V((0,0,.004)); a=V((.52,-.42,-.74)); return g_,T,a
def sew_pose(t,stop=99,first=3):
    c,p,i,C,h,tip,a=sew_core(t,first,stop); g_=G['pinch']; T=C+WD.vx*.0068+WD.ux*.0075+V((0,0,.0030)); af=V((.30,-.72,-.62)); T=T+V((0,0,.012))*sm(2.3,2.6,p)*(1-sm(3.4,3.8,p)); hl=pen(nur,'L',g_,T,af,(.5,.6,.2)); hl['pole']=(-.6,.8,-.5)
    pc=dict(at=(-.47,-.39),yaw=math.radians(80),lean=.54+.012*math.sin(t*1.4),neck=(.66,-.06,0),R=h,L=hl); return pc,h,hl,T,af,p,C
def sew_draw(h,hl,T,af,p):
    draw2(nur,'R',h,NH,None,.112); show(*NH); drawpen(nur,'L',hl,T,af,.017); show(*FC)
def docdab(p,C,t):
    d=0.; P=C+V((.105,-.075,.040)).lerp(V((.012,-.010,.006)),d); L=doc.local('L',G['hook']); r=dict(T=P+V((0,0,.012)),rot=frame((-.76,.42,-.58),(-.10,-.05,-1),'L'),off=tuple((L['index']+L['middle'])/2),g=G['hook'],pole=(.5,-.9,-.6)); q=(.24,.16); rr=restat(doc,'R',V((q[0],q[1],1.225)),(-.80,-.25,-.35),(-.1,.05,-1)); rr['pole']=(.6,.8,-.5); return r,rr
def docsew(t,p,C,at,yaw,lean,neck):
    l,r=docdab(p,C,t); doc.pose(dict(at=at,yaw=yaw,lean=lean,neck=neck,R=r,L=l)); fp=(loc(doc.W['index_04_leaf_l'])+loc(doc.W['middle_04_leaf_l']))/2; place(GZ.o,fp+V((-.002,0,-.007)),(1,-.3,0),(0,1,0)); GZ.soak(.55)
def sew_at(t):
    cleaned(.7); BL.push(); pc,h,hl,T,af,p,C=sew_pose(t); nur.pose(pc); sew_draw(h,hl,T,af,p); docsew(t,p,C,(.60,-.09),-math.radians(90),.36,(.62,-.05,0))
    ho=hand(7,t,.0008); k=t/8; shoot((lerp(.190,.178,k)+ho[0],WC.y+lerp(.030,.012,k)+ho[1],lerp(1.455,1.435,k)+ho[2]),(WC.x+.002,WC.y+.004,WD.zc+.008),lerp(24,21,k),tuple(C),stop=6.5)
SHOTS['sew']=dict(d=8.0,init=sew_init,at=sew_at)
def face_init():
    global MOU,EXTRA; sew_init(); mv=[v.co.copy() for v in g['OB']['m4'][0].data.vertices if v.co.y>-.606]; mc=sum(mv,V())/len(mv); fd=V(FDIR); c=mc+V((0,.010,0)); MOU=[]
    for q in FACE:
        d=q-c; w=math.exp(-(d-fd*d.dot(fd)-V((0,d.y,0))).length_squared/(.026**2))*sm(-.004,.003,d.y)*(1-sm(.030,.055,d.y)); MOU.append(w if (q-V((0,q.y,1.045))).dot(fd)>.02 else 0)
    print('mouth',[round(x,3) for x in c],sum(1 for w in MOU if w>.2)); g['light']('AREA',(.75,-1.05,1.45),3.2,.35,(1,.80,.62),tuple(c)); global MC; MC=c
def mouth(k,t=0):
    if VIS: lid=lerp(.74,.42,sm(.4,.9,t)*(1-sm(3.2,4.2,t)))+.10*math.sin(t*3.1)*math.sin(t*1.3); bl=max(0,1-abs(t-2.35)/.10); lid=min(1,max(lid,bl)); VIS.set(.05,-.12,open=.16*k,part=.10*k+.05,round=.25*k*max(0,math.sin(t*9)),pain=.18,frown=.25,worry=.25,shutL=lid,shutR=min(1,lid*1.04)); return
    fd=V(FDIR); setco(BODY,[p+(V((0,.0065,0))-fd*.0022)*w*k if w>.01 else p for p,w in zip(FACE,MOU)])
def say_(t): return max(0,sum(a*math.exp(-((t-c)/w)**2) for c,w,a in((.95,.10,1),(1.25,.10,.75),(1.62,.09,.95),(1.95,.12,.5))))
def face_at(t):
    mouth(say_(t)+.10+.05*math.sin(t*2.2),t);     cleaned(.7); BL.push(); st=1.5; hold=2.35; pc,h,hl,T,af,p,C=sew_pose(min(t,hold)); li=sm(2.9,3.9,t); pc['lean']=.54+.30*li; pc['at']=(-.47+.05*li,-.39-.10*li); pc['neck']=(.66-.24*li,-.06-.55*sm(2.5,3.2,t),.10*li); nur.pose(pc); sew_draw(h,hl,T,af,p); docsew(t,0,C,(.60,-.03),-math.radians(90),.40,(.60,.10*li,0)); ho=hand(8,t,.0014); k=t/6; shoot((lerp(.62,.56,k)+ho[0],lerp(-.90,-.875,k)-.10*li+ho[1],lerp(1.09,1.08,k)+ho[2]),(-.13*li,-.600+.10*li,1.045+.265*li),lerp(38,36,k)+7*li,tuple(MC.lerp(V((-.12,-.45,1.33)),sm(3.1,4.0,t))),stop=4)
SHOTS['face']=dict(d=6.0,init=face_init,at=face_at)
# what he sees: the nurse stops, leans over to his face and listens; her hands stay on the drape, well in front of the gown
def lean_init(): face_init(); g['light']('AREA',(.10,-1.15,1.95),4.5,.40,(1,.86,.70),(-.30,-.45,1.62)); g['light']('AREA',(-1.05,-.95,1.9),5.,.30,(.62,.80,1.),(-.30,-.40,1.60))
def lean_at(t):
    cleaned(.7); BL.push(); sew_pose(.2); [hide(o) for o in NH+FC+[c for o in NH for c in o.children]]; hide(ND); hide(TH); k=sm(0,1.5,t); br=.010*math.sin(t*1.7)
    r=restat(nur,'R',V((-.13,-.20,1.215)),(.55,.60,-.42),(.10,.05,-1)); r['pole']=(-.6,-.5,-.6); l=restat(nur,'L',V((-.20,.02,1.20)),(.75,.35,-.45),(.10,.05,-1)); l['pole']=(-.5,.9,-.5)
    nur.pose(dict(at=(-.52,-.27),yaw=math.radians(66-10*k),lean=.36+.14*k+br,neck=(.30+.05*k,-.10-.10*k,.02+.16*k),R=r,L=l)); docsew(.2+t*.2,0,C_LEAN(),(.62,.02),-math.radians(90),.34,(.55,0,0)); ho=hand(9,t,.0016)
    H_=loc(nur.W['Head'])+V((0,0,.05)); shoot((lerp(.10,.075,k)+ho[0],lerp(-.86,-.84,k)+ho[1],1.235+ho[2]),tuple(H_+V((.04,-.02,-.035))+V(ho)*.5),lerp(35,35.5,k),tuple(H_+V((.08,-.07,0))),roll=-.06+.02*math.sin(t*.9),stop=3.2)
def C_LEAN(): return (WD.at(ST_U[3],0)+WD.at(ST_U[3],0))*.5
SHOTS['lean']=dict(d=2.9,init=lean_init,at=lean_at)
def mouthset():
    return None

# ---------- they turn him over: he is let down from his side on to his chest, the back with the wound comes up ----------
def softgleam():
    """wet blood mirrored every seam of the body as a straight bright edge, as if a sheet went into him: its gleam follows a smoothed back"""
    from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix,diags; me=BODY.data; n=len(me.vertices); P=np.array([v.co for v in me.vertices]); Q=np.array([v.normal for v in me.vertices]); pr=cKDTree(P).query_pairs(.045,output_type='ndarray'); w_=np.exp(-(np.linalg.norm(P[pr[:,0]]-P[pr[:,1]],axis=1)/.022)**2)*((Q[pr[:,0]]*Q[pr[:,1]]).sum(1)>.2)
    A=coo_matrix((np.r_[w_,w_,np.ones(n)],(np.r_[pr[:,0],pr[:,1],np.arange(n)],np.r_[pr[:,1],pr[:,0],np.arange(n)])),shape=(n,n)).tocsr(); A=diags(1/np.asarray(A.sum(1)).ravel())@A
    for _ in range(7): Q=A@Q; Q/=np.maximum(np.linalg.norm(Q,axis=1,keepdims=True),1e-6)
    tr_=cKDTree(P)
    for o in [BODY]+INK:
        q=np.array([v.co for v in o.data.vertices]); d,i=tr_.query(q,k=4); k=1/(d+1e-4); N_=(Q[i]*k[...,None]).sum(1); N_/=np.linalg.norm(N_,axis=1,keepdims=True); a=o.data.attributes.new('sn','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',N_.astype(np.float32).ravel()); o.data.attributes.new('gl','FLOAT','POINT').data.foreach_set('value',(.40*np.clip((np.hypot(q[:,0]-WC.x,q[:,1]-WC.y)-.047)/.035,0,1)).astype(np.float32))
        for mt in o.data.materials:
            if mt is None or not mt.get('bl') or mt.get('sg'): continue
            mt['sg']=1; t=mt.node_tree; at=t.nodes.new('ShaderNodeAttribute'); at.attribute_name='sn'; vt=t.nodes.new('ShaderNodeVectorTransform'); vt.vector_type='NORMAL'; vt.convert_from='OBJECT'; vt.convert_to='WORLD'; t.links.new(at.outputs['Vector'],vt.inputs[0])
            for b in [x for x in t.nodes if x.type=='BUMP' and not x.inputs['Normal'].is_linked and any(l.from_node.type=='TEX_IMAGE' and l.from_node.image==BL.im for l in x.inputs['Height'].links)]: t.links.new(vt.outputs[0],b.inputs['Normal'])
    for mt in bpy.data.materials:
        if mt.get('bl'):
            for x in mt.node_tree.nodes:
                if x.type=='BSDF_PRINCIPLED' and any(l.from_node.type=='VALTORGB' for l in x.inputs['Base Color'].links): ag=mt.node_tree.nodes.new('ShaderNodeAttribute'); ag.attribute_name='gl'; mt.node_tree.links.new(ag.outputs['Fac'],x.inputs['Specular IOR Level']); x.inputs['Coat Weight'].default_value=0
class RollSheet:
    """the sheet over his hips while he is rolled: in every frame it is laid anew over the body as it lies then, so it cannot cut into him; its edge is turned back in a soft fold"""
    NU=220
    def __init__(s):
        old=g['OB']['m0'][0]; old.hide_render=old.hide_viewport=True; s.prof=[(.105,.0165),(.095,.0150),(.07,.0135),(.04,.0132),(.015,.0135),(.004,.0125),(-.002,.0095),(-.002,.0062),(.004,.0036),(.015,.0030),(.03,.0035)]+[(.03+.62*(i/34)**1.1,.0040) for i in range(1,35)]
        nv=len(s.prof); s.o=mesh('rollsheet',[(0,0,0)]*((s.NU+1)*nv),grid(s.NU,nv-1),old.data.materials[0]); s.o.data.shade_smooth(); uv=s.o.data.uv_layers.new(name='UV'); T=np.empty(len(s.o.data.loops),np.int32); s.o.data.loops.foreach_get('vertex_index',T); uv.data.foreach_set('uv',np.stack([(T%(s.NU+1))/s.NU*1.1,(T//(s.NU+1))/nv*.8],1).astype(np.float32).ravel()); q=s.o.modifiers.new('t','SOLIDIFY'); q.thickness=.0012; q.offset=1; q=s.o.modifiers.new('s','SUBSURF'); q.levels=0; q.render_levels=1
        dg=bpy.context.evaluated_depsgraph_get(); B=[]
        for o in [BODY]+[q for q in bpy.data.objects if q.type=='MESH' and q is not BODY and q.parent and q.parent==BODY.parent and q.name in('m7','m8','m9')]:
            if o.hide_render: continue
            print('under',o.name,flush=True)
            e=o.evaluated_get(dg); me=e.to_mesh(); q=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',q); q=q.reshape(-1,3); q=np.concatenate([q,np.array([v.co for v in o.data.vertices],np.float32)]); me.calc_loop_triangles(); T=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('vertices',T); A=q[:len(me.vertices)][T.reshape(-1,3)]; e.to_mesh_clear(); A=A[(A[:,:,1].max(1)>-.25)&(A[:,:,1].min(1)<.9)]
            for i_ in range(9): # points all over the faces, not only their corners
                for j_ in range(9-i_): B.append(A[:,0]*(i_/8)+A[:,1]*(j_/8)+A[:,2]*(1-(i_+j_)/8))
        s.B=np.concatenate(B).astype(float); s.B=s.B[np.unique(np.round(s.B/.006).astype(int),axis=0,return_index=True)[1]]; print('sheet over',len(s.B),flush=True); c_=old.data.color_attributes; c_=np.mean([q.color[:] for q in c_[0].data],0) if len(c_) else (.5,.6,.58,1); print('sheet colour',c_,[a.name for a in old.data.attributes],flush=True); s.o.data.color_attributes.new('Col','FLOAT_COLOR','POINT').data.foreach_set('color',np.tile(np.array(c_,np.float32),len(s.o.data.vertices)))
        r=np.random.RandomState(11); s.w=[(r.uniform(3,15),r.uniform(-7,7),r.uniform(0,6.28),r.uniform(.4,1)) for _ in range(16)]; s.Y=np.arange(-.12,.76,.02)
    def lay(s):
        from scipy.ndimage import gaussian_filter1d as gf; W=np.array(BODY.matrix_world); P=s.B@W[:3,:3].T+W[:3,3]; zt=ZT-.004; X=np.linspace(-.58,.58,s.NU+1); H=[]
        for y in s.Y:
            q=P[(np.abs(P[:,1]-y)<.022)&(P[:,2]>zt)&(np.abs(P[:,0])<.44)]; 
            if len(q)<4: H.append(H[-1]); continue
            a,b=q[:,0].min(),q[:,0].max(); q=np.concatenate([q[:,[0,2]],[[a-.075,zt],[b+.075,zt]]]); q=q[np.lexsort((q[:,1],q[:,0]))]; h=[]
            for c_ in q:
                while len(h)>1 and (h[-1][0]-h[-2][0])*(c_[1]-h[-2][1])-(h[-1][1]-h[-2][1])*(c_[0]-h[-2][0])>=0: h.pop()
                h.append(c_)
            h=np.array(h)
            # it hangs between the body and the table, not like a tent
            m0=h[:,0]>=a-.075-1e-6; m1=h[:,0]<=b+.075+1e-6; H.append(np.interp(X,h[m0&m1][:,0],h[m0&m1][:,1],left=zt,right=zt))
        H=np.array(H); H=np.maximum(gf(H,1.2,axis=0),H-.004); H=np.maximum(gf(H,2.0,axis=1),H-.002); return X,H
    def put(s,t):
        X,H=s.lay(); from scipy.interpolate import RegularGridInterpolator as RG; f=RG((s.Y,X),H,bounds_error=False,fill_value=None); e=H[5]; L=np.concatenate([[0],np.cumsum(np.hypot(np.diff(X),np.diff(e)))]); U=np.linspace(0,L[-1],s.NU+1); xu=np.interp(U,L,X); u=U-np.interp(X[np.argmax(e)],X,L); P=[]
        edge=-.018+.007*np.sin(u*9+1)+.004*np.sin(u*23+2)
        for y,off in s.prof:
            yy=y+edge*(1-sm(.0,.45,y)); z=f(np.stack([yy,xu],1)); d=.004; gx=(f(np.stack([yy,np.clip(xu+d,-.58,.58)],1))-f(np.stack([yy,np.clip(xu-d,-.58,.58)],1)))/(2*d); gy=(f(np.stack([yy+d,xu],1))-f(np.stack([yy-d,xu],1)))/(2*d); n=np.stack([-gx,-gy,1+0*gx],1); n/=np.linalg.norm(n,axis=1,keepdims=True)
            wv=sum(a*np.maximum(0,np.sin(u*k*2.2+y*l+p))**3 for k,l,p,a in s.w)/16; wr=.020*wv*(.35+.65*sm(.0,.16,y))+.0018*np.sin(u*31+y*40)*np.sin(y*27+u*9); P.append(np.stack([xu,yy,z],1)+n*(off+np.maximum(wr,-.001))[:,None])
        setco(s.o,[tuple(q) for q in np.concatenate(P)]); s.o.data.update()
def turn_init():
    global EMP,ZT,TV,RSH; before=set(bpy.data.objects); hb=set(before); prone(); WD.set(.0046); bloodbase(); BL.push()
    fo=bpy.data.objects['face_Олесь']; bm=bmesh.new(); bm.from_mesh(fo.data); mw=fo.matrix_world; bmesh.ops.delete(bm,geom=[v for v in bm.verts if (mw@v.co).y>-.515],context='VERTS'); bm.to_mesh(fo.data); bm.free()   # his new head comes with the skin of the shoulders: it must not lie over the back
    g['light']('AREA',(-1.5,.55,1.85),7,.45,(1,.94,.86),(0,-.30,1.08))
    [o for o in bpy.data.objects if o.type=='LIGHT'][0].data.energy=17
    softgleam(); EMP=bpy.data.objects.new('turn',None); col.objects.link(EMP); P=np.array([v.co for v in BODY.data.vertices]); TV=P[(np.abs(P[:,0])<.185)&(P[:,1]>-.50)&(P[:,1]<-.02)]; ZT=TV[:,2].min()
    roll=[BODY]+INK+HAIR+list(WD.o if isinstance(WD.o,(list,tuple)) else [WD.o])+[bpy.data.objects['reliefbox']]+[o for o in bpy.data.objects if o not in hb and o.type in('CURVES','CURVE','MESH') and o.name.lower().startswith(('hair_олесь','face_олесь','eye'))]
    print('new',[o.name+':'+o.type for o in bpy.data.objects if o not in hb],flush=True); bpy.context.view_layer.update(); done=set()
    for o in roll:
        if o.name in done or o.parent: continue
        done.add(o.name); o.parent=EMP
        for mt in (o.data.materials if o.data and hasattr(o.data,'materials') else []):
            if mt is None or mt.get('spun'): continue
            mt['spun']=1; t=mt.node_tree
            for l in list(t.links):
                if l.from_node.type=='NEW_GEOMETRY' and l.from_socket.name=='Position': to=l.to_socket; t.links.remove(l); tc=t.nodes.new('ShaderNodeTexCoord'); tc.object=EMP; t.links.new(tc.outputs['Object'],to)
                elif l.from_node.type=='NEW_GEOMETRY' and l.from_socket.name=='True Normal' and l.to_node.type=='SEPXYZ': to=l.to_socket; fr=l.from_socket; t.links.remove(l); vt=t.nodes.new('ShaderNodeVectorTransform'); vt.vector_type='NORMAL'; vt.convert_from='WORLD'; vt.convert_to='OBJECT'; t.links.new(fr,vt.inputs[0]); t.links.new(vt.outputs[0],to)
    bpy.context.view_layer.update(); RSH=RollSheet()
def turn_at(t):
    th=math.radians(key(t,[(0,(103,)),(.25,(101,)),(1.05,(76,)),(1.35,(69,)),(2.2,(22,)),(3,(0,))])[0]); c=V((0,0,1.045)); Rr=M.Rotation(-th,4,'Y'); A=np.array(Rr.to_3x3()); z=((TV-np.array(c))@A.T)[:,2].min(); W=M.Translation((.03*th/2.06,0,ZT-z))@Rr@M.Translation(-c); EMP.matrix_world=W; bpy.context.view_layer.update(); RSH.put(t); R3=Rr.to_3x3()
    def on(med,sd,x,y,f,n,dz=.010): r=restat(med,sd,W@V((x,y,top(x,y)+dz)),R3@V(f),R3@V(n)); return r
    dl=on(doc,'L',.150,-.42,(-.80,.10,-.45),(-.1,.05,-1)); dl['pole']=(.5,-.9,-.5); dr=on(doc,'R',.145,-.17,(-.80,-.10,-.45),(-.1,-.05,-1),.010+.12*sm(2.3,2.7,t)); dr['pole']=(.6,.8,-.6)
    k=th/2.06; doc.pose(dict(at=(.47-.03*k,-.28),yaw=-math.radians(88),lean=.46+.30*k,neck=(.58,-.05,0),R=dr,L=dl,breath=.006*math.sin(t*2)))
    nr_=restat(nur,'R',W@V((.092,-.70,1.05)),R3@V((.05,.9,-.25)),R3@V((-1,-.05,0))); nr_['pole']=(.8,-.5,-.6); nl=restat(nur,'L',W@V((-.095,-.70,1.04)),R3@V((-.05,.9,-.25)),R3@V((1,-.05,0))); nl['pole']=(-.8,-.5,-.6)
    nur.pose(dict(at=(-.06,-1.16),yaw=math.radians(180),lean=.52+.10*k,neck=(.60,.0,0),R=nr_,L=nl)); [hide(x) for x in alltools()]
    h=hand(7,t,.003); q=sm(0,2.7,t); shoot((-1.28+.10*q+h[0],-.16-.04*q+h[1],1.50+.12*q+h[2]),(-.03,-.205,1.175-.045*q),31.5,(-.13,-.25,1.13),stop=7)
SHOTS['turn']=dict(d=2.2,init=turn_init,at=turn_at)
