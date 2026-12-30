import sys; sys.argv=['x']; exec(open('five.py').read().split("if __name__")[0])
R=RIG['Боєць#2']; print(R.ks,[b[0] for b in R.bn]); print('FL',R.rest[9],'FR',R.rest[13])
for k in R.ks[:2]:
    P=R.SK[k][0]; s=P[P[:,0]>.70]; print(k,len(P),len(s),s.min(0) if len(s) else '',s.max(0) if len(s) else '')
    if len(s):
        for a in np.arange(.70,.94,.02):
            q=s[(s[:,0]>=a)&(s[:,0]<a+.02)]
            if len(q): print(round(a,2),len(q),'y %.3f %.3f z %.3f %.3f'%(q[:,1].min(),q[:,1].max(),q[:,2].min(),q[:,2].max()))
