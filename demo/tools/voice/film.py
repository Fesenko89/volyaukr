# the voices of the film: one wav for each cue of tools/film/sound.py
from holos_core import *
import soundfile as sf; os.makedirs(B+'film',exist_ok=True)
L=dict(d1=('starshyi','Ол+есь, а к+аву ти взяв?'),d2=('oles','Взяв. Т+ермос під сид+інням.'),d3=('vodii','Ну все. З так+им розв+ідником і до м+оря до+їдемо.'),d4=('oles','Ти сп+ершу до пос+адки до+їдь.'),d5=('vodii','Та я тут к+ожну +яму зн+аю. Ось за т+ою пос+адкою'),
 boom=('starshyi','З маш+ини! Всі з маш+ини!'),s1=('starshyi','Ол+есь! Жив+ий?'),o1=('oles','Та я норм+ально.'),l1=('likar','Д+иви, як+ий розписн+ий.'),k1=('likarka','Це ск+іфський. Я так+ого в муз+еї б+ачила. Під Дніпр+ом знайшл+и, золот+ий.'),l2=('likar','Мен+і без різн+иці. Зашив+ай р+івно, щоб ріг зійш+овся.'),o2=('oles','+Аза +Аргіс.'),k2=('likarka','Що він к+аже?'),
 n1=('litopys','Цар П+ерсії Д+арій перейш+ов Дун+ай і пов+ів у степ в+ійсько, як+ому не бул+о числ+а.'),n2=('litopys','У ск+іфів не бул+о міст, як+і м+ожна вз+яти, і нив, як+і м+ожна спал+ити.'))
for w,q in(('likarka',1.1),('litopys',1.0),('vodii',1.09)): CAST[w]=(*CAST[w][:2],q)
for k,(w,x) in L.items():
    a=say(x,w,'weak' if k=='o2' else '')
    if k=='d5': a=np.concatenate([a[:int(1.82*FS)],a[int(2.02*FS):]]) # no long pause before the blast
    sf.write(B+'film/'+k+'.wav',a,FS); print(k,round(len(a)/FS,2),end=' ')
# the chronicler of film/litopys.mp3: n1, .4 s of silence, n2
