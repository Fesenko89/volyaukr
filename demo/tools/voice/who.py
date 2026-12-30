# key of a line -> voice
W={'staryi-voin':'savmak','staryi-oior':'oior','slipyi-spivets':'slipyi','hrek-nikanor':'nikanor','maister-stril':'maister','did-tabita':'did','obizhdchyk':'rider2','myslyvets':'hunter','okhoronets':'okhor','polonenyi':'bahadata','chuzhynets':'lisii','staryi-bizhenets':'bizhenets','visnyk-idanfirsa':'visnyk',
 'old':'milka','grandad':'borych','guard':'man1','digger':'man2','fisher':'man3','water':'young','koniukh':'man4','lymar':'man2','drovorub':'man3','bubnar':'man1','kozhumiachka':'zhinka','tkalia':'weaver','mala-tkalia':'girl2','priakha':'druzhyna','miroshnytsia':'baker',
 'stara-tami':'tami','uchenytsia-vishchunky':'pupil','zhinka-bilia-kazana':'zhinka','zhinka-z-hlekom':'mother','zhinka-z-kiziakamy':'baker','zhinka-na-vozi':'wagon','druzhyna-sparhapisa':'druzhyna','moloda-maty':'young','maty':'mother','plakalnytsia':'mourner','doiarka':'milkmaid','tantsivnytsia':'young','maistrynia-povsti':'weaver','bizhenka':'milkmaid',
 'khlopchyk':'boy','skilak':'boy2','malyi-skil':'boy2','pastushok':'boy3','tabunnyk':'boy3','atei':'boy2','divchynka':'girl','dity':'boy3','kid':'boy'}
K={'ploughmen.kid.02':'girl2','ploughmen.reaper.02':'man4','ploughmen.reaper.01':'wagon','ploughmen.reaper.03':'wagon','ploughmen.reaper.04':'wagon','melee-souls.npc.01':'arshama','melee-souls.npc.03':'arshama','melee-souls.npc.04':'skopasii'}
VAR={'work.all.01':['elder','milka','baker','borych','boy'],'melee-souls.npc.02':['skopasii','savmak','amita','savlak','arshama','tavr','olbii','madak'],'melee-souls.npc.05':['tavr','amita','savmak','savlak','skopasii','olbii','madak']}
VAR.update({f'living-campaign.zahin.{i:02d}':['bort','arshak','tabit','toksaris'] for i in range(1,9)})
WEAK={'starless.bort.09','starless.bort.10','starless.bort.11','starless.bort.12','remains.arhis.07','remains.arhis.08','games.arhis.01','games.arhis.03','night-raid.arhis.02','living-campaign.zahin.06','choices.polonenyi.01'}
def who(k):
    if '@' in k and k.split('@')[1].isalpha(): return k.split('@')[1]
    if k in K: return K[k]
    q=k.split('.')[1]; return W.get(q,q)
def jobs(X):
    o={}
    for k,v in X.items():
        if k.startswith('oles.') and k not in('oles.medsestra.01','oles.medsestra.02','oles.oles.03','oles.oles.04','oles.litopys.02') or k in('scenes.litopys.01','scenes.litopys.02','return.arhis.02'): continue
        if k in VAR:
            for w in VAR[k]: o[k+'@'+w]=v
        else: o[k]=v
    return o
