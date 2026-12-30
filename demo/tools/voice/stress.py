# stress.py : compares the stress marks of lines.json with the dictionary of ukrainian-word-stress (the path to stress.trie is the argument)
import marisa_trie,re,sys,json,os
t=marisa_trie.BytesTrie(); t.load(sys.argv[1]); X=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/lines.json')); seen=set(); V='аеєиіїоуюя'
for k,x in X.items():
    for w in re.findall(r"[а-яіїєґА-ЯІЇЄҐ+']+",x):
        b=w.replace('+',''); m=w.index('+')+1 if '+' in w else None
        if (b.lower(),m) in seen or sum(c in V for c in b.lower())<2: continue
        seen.add((b.lower(),m)); val=next((t[q] for q in (b.lower(),b) if q in t),None)
        if not val: print('??',w,k); continue
        v=val[0]; pos=[set(q.split(b'\xfe')[0]) for q in v.split(b'\xff') if q] if b'\xff' in v or len(v)>2 else [set(v)]
        if not any(m in p for p in pos): print('BAD',w,k,pos)
print(len(seen),'words')
