# area: x centre, v centre, width, capture px per metre, tiles across, tiles down, (limits of x that hold anything)
import json
K=.9; L=8192
A={'home':(0,174,860,6,(-220,220)),'camp':(-10,430,164,14,None),'land':(L-20,174,860,6,(L-215,L+215)),'selo':(L+75,198,122,18,None),'fore':(L+2400,172,150,14,None),'dan':(-L,-70,460,6,None)}
out=[]
import sys
for k,(cx,cv,w,pm,lim) in A.items():
    h=w*758/860; x0,x1=(lim or (cx-w/2,cx+w/2)); n=max(1,round((x1-x0)/(1300/pm))); m=max(1,round(h/(1150/pm)));
    for i in range(n):
        for j in range(m):
            hw=(x1-x0)/n/2; hh=h/m/2; X=x1-hw*(2*i+1); V=cv+h/2-hh*(2*j+1); W=round(hw*2*pm)
            z=V-(K*8.6 if k in('land','selo') else K*12.5 if k=='fore' else 0)
            out.append((k,i,j,X,V,hw,hh,W,z))
json.dump(dict(A=A,T=out),open('tiles.json','w')); print(len(out))
print('\n'.join(f"{k}_{i}_{j}|P.pos.set({X},0,{z}),P.pos.y=groundH(P.pos.x,P.pos.z),P.mounted=false,one(6,true),one(1)|{X},{V},{hw},{hh}|{W}" for k,i,j,X,V,hw,hh,W,z in out),file=open('tiles.txt','w'))
