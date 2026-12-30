# puts the new operation into the game: nine shots instead of five; run once the film is encoded
p='/home/user/repos/volyaukr/demo/src/67k-oles.js'; s=open(p).read(); d=[5,3.6,5,6.2,3.5,1.7,8,6,4.6]; at=[0]
for x in d: at.append(round(at[-1]+x,2))
def r(a,b):
    global s; assert s.count(a)==1,(s.count(a),a[:60]); s=s.replace(a,b)
r('at:[0,6.6,14.2,23.0,30.0,34.6]','at:'+str(at).replace(' ',''))
r('{d:6.6,on:()=>{ filmShot(0);','{d:5,on:()=>{ filmShot(0);')
i=s.index('    {d:7.6,on:()=>filmShot(1)'); j=s.index('    {d:4.6,on:()=>filmShot(4)')
s=s[:i]+"""    {d:3.6,on:()=>filmShot(1),p:[M(-0.13,1.75,-0.35),M(-0.1,1.7,-0.25)],l:[M(0,1.0,0.1),M(0,1.0,0.16)]},
    {d:5,on:()=>filmShot(2),p:[M(-0.3,1.7,-0.55),M(0.2,1.8,-0.4)],l:[M(0,0.98,0.22),M(0.05,0.98,0.22)],say:[['Лікар',LINE('oles.likar.01'),2.8]]},
    {d:6.2,on:()=>{ filmShot(3); PRO.up=false; },each:(dt,k)=>{ PRO.look=k<0.5; },p:[M(0.42,1.95,-0.35),M(0.3,1.9,-0.15)],l:[M(0,0.98,0.32),M(0,0.98,0.34)],say:[['Лікарка',LINE('oles.likarka.01'),4.6]]},
    {d:3.5,on:()=>filmShot(4),p:[M(0.18,1.6,-0.05),M(0.14,1.56,0)],l:[M(0.05,0.98,0.3),M(0.05,0.98,0.3)]},
    {d:1.7,on:()=>filmShot(5),p:[M(0.3,1.5,-0.5),M(0.3,1.5,-0.5)],l:[M(0,1.0,-0.2),M(0,1.0,-0.2)]},
    {d:8,on:()=>filmShot(6),p:[M(0.22,1.85,0.0),M(0.2,1.75,0.05)],l:[M(0,0.98,0.34),M(0,0.98,0.36)],say:[['Лікар',LINE('oles.likar.02'),3.4]]},
    {d:6,on:()=>filmShot(7),p:[M(0.75,1.22,1.55),M(0.62,1.18,1.45)],l:[M(0,1.02,0.75),M(0,1.02,0.75)],say:[['Олесь',LINE('oles.oles.02'),2.6],['Лікарка',LINE('oles.likarka.02'),2.2]]},
"""+s[j:]
r('filmShot(4),each:(dt,k)=>{ olWhite','filmShot(8),each:(dt,k)=>{ olWhite'); open(p,'w').write(s)
