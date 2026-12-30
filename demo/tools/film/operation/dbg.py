import numpy as np
for f in range(0,int(S['d']*24),max(1,int(S['d']*24/7))):
    S['at'](f/24); r=[]
    for x in(doc,nur):
        for k in'RL':
            F=x.W['Fist.'+k].to_quaternion().to_matrix(); A=x.W['LowerArm.'+k].to_quaternion().to_matrix(); n=F@V((-1 if k=='R' else 1,0,0)); y=F@V((0,1,0)); a=A@V((0,1,0)); b=math.degrees(a.angle(y)); r.append(f"{x.name}{k} palm({n.x:+.1f},{n.y:+.1f},{n.z:+.1f}) bend{b:3.0f} arm_z{a.z:+.1f}")
    print('H',SH,f,' | '.join(r),flush=True)
