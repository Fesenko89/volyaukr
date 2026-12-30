import sys; sys.argv=['shot.py','roll','rd/t/x_','64','1','99999','8']; src=open('/tmp/claude-0/s/902522923698/scratchpad/film/rd/shot.py').read(); a=src.index("place(f); sc.frame_set"); a=src.rindex('\nfor ',0,a); exec(src[:a])
R=ACT[0]
for q in (0,.1,.2,.3,.42,.5,.6,.7,.8,1.0,1.2):
    B=R.world(q); g=lambda P:round(float((P[:,1]-w.h(P[:,0],P[:,2])).min()),2); print('Q',q,'Y',round(float(np.interp(q,R.T,R.Y)),2),'body',g(R.verts(R.who,q)),'collar',g(R.verts('m36',q)),{k:g((lambda X,M_:X@M_[:3,:3].T+M_[:3,3])(np.fromfile(f'{R.D}/{k}.pos',f4).reshape(-1,3),R.mat(k,q))) for k in R.att},R.c0.round(2),flush=True)
