import sys,os; os.environ['NOGOWN']='1'; FILM='/tmp/claude-0/s/902522923698/scratchpad/film'; src=open(FILM+'/op/op.py').read(); a=src.index("doc=Medic("); 
sys.argv=['op.py','cut','x','64','1','0']; sys.path.insert(0,FILM+'/op'); exec(compile(src[:a],'op','exec'),globals())
for k in('m7','m8','m9','m10','m11'):
    o=g['OB'][k][0]; P=np.array([v.co for v in o.data.vertices]); print(k,len(P),len(o.data.polygons),P.min(0).round(2),P.max(0).round(2),[m.type for m in o.modifiers],flush=True)
P=np.array([v.co for v in BODY.data.vertices]); np.savez(FILM+'/op/sim/bodyq_cut.npz',P=P,T=np.array([tuple(p.vertices) for p in BODY.data.polygons]),first=np.asarray(g['OB']['m7'][1]))
for y in np.arange(-.55,.35,.06):
    q=P[abs(P[:,1]-y)<.03]; c=q[abs(q[:,0])<.24]; print('y%.2f x %.2f z %.3f..%.3f mid top %.3f'%(y,abs(c[:,0]).max(),c[:,2].min(),c[:,2].max(),q[abs(q[:,0])<.03][:,2].max() if (abs(q[:,0])<.03).any() else 0))
