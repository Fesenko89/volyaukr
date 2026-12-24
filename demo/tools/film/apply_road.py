# after apply67k.py: the road before the operation in the same film, seven shots of the game
import re
p='/home/user/repos/volyaukr/demo/src/67k-oles.js'; s=open(p).read(); d=[8.6,2.2,5.2,3.4,3.6,4.6,6.4, 5,3.6,5,6.2,3.5,1.7,8,6,4.6]; at=[0]
for x in d: at.append(round(at[-1]+x,2))
def r(a,b):
    global s; assert s.count(a)==1,(s.count(a),a[:60]); s=s.replace(a,b)
s,n=re.subn(r'at:\[0,5,[^\]]*\]','at:'+str(at).replace(' ',''),s); assert n==1
i=s.index('playScene([',s.index('function prologue(then)')); h,t=s[:i],s[i:]; j=t.index('    {d:11,on:()=>{ filmOff()'); a,b=t[:j],t[j:]; a=re.sub(r'filmShot\((\d)\)',lambda m:'filmShot(%d)'%(int(m[1])+7),a); s=h+a+b
r('{d:8.6,each:(dt,k)=>{','{d:8.6,on:()=>filmShot(0),each:(dt,k)=>{'); r('if(k>0.56&&!blown)','if(k>0.6&&!blown)')
r('{d:3.2,on:()=>{ carAt(O.z+13); olBlast(O.x-5,O.z+27,1.1);','{d:2.2,on:()=>{ filmShot(1); carAt(O.z+13);')
r("each:(dt,k)=>{ A.pos.x=O.x+lerp(2.9,8.7,smooth(0,0.75,k));","each:(dt,k)=>{ if(k>0.13&&blown<1.2){ blown=1.2; olBlast(O.x-5,O.z+27,1.1); } if(k>0.70&&blown<1.4){ blown=1.4; olBlast(O.x+0.6,O.z+13,0.7); } A.pos.x=O.x+lerp(2.9,8.7,smooth(0,0.75,k));")
r('{d:5.2,on:()=>{ A.h.clip=null;','{d:5.2,on:()=>{ filmShot(2); A.h.clip=null;'); r('{d:3.4,on:()=>{ olPut(B,','{d:3.4,on:()=>{ filmShot(3); olPut(B,'); r('{d:3.6,p:[X(19.2','{d:3.6,on:()=>filmShot(4),p:[X(19.2')
r('{d:4.6,on:()=>{ A.gun.visible=false; PRO.drip=true;','{d:4.6,on:()=>{ filmShot(5); A.gun.visible=false; PRO.drip=true;'); r('{d:6.4,on:()=>{ PRO.drip=false;','{d:6.4,on:()=>{ filmShot(6); PRO.drip=false;')
# the film is the opening now: it loads behind the title for a new player, and the black screen waits for it a little
r("FILM.ok=false; v.style.display='none'; });","FILM.ok=false; FILM.bad=true; v.style.display='none'; });"); r(".catch(()=>{ FILM.ok=false; });",".catch(()=>{ FILM.ok=false; FILM.bad=true; });")
r("fadeEl.style.opacity=1; const go=()=>{ PRO.pend=0;","fadeEl.style.opacity=1; filmLoad(); let wait=0; const go=()=>{ PRO.pend=0;")
r("/* paused in the first moment: it waits */","/* paused in the first moment: it waits */ if(FILM.v&&!FILM.ok&&!FILM.bad&&wait++<50){ PRO.pend=setTimeout(go,200); return; }")
s+="if(!LOADED&&!window.NO_PROLOGUE&&!/[?&]chapter=/.test(location.search)) addEventListener('load',()=>setTimeout(filmLoad,2500));\n"
open(p,'w').write(s)
