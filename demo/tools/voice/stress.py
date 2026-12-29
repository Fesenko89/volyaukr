# stress.py : compares the hand-put stress marks with the dictionary
import marisa_trie,re,sys
t=marisa_trie.BytesTrie(); t.load('/tmp/claude-0/s/902522923698/scratchpad/tts/dl/ws/ukrainian_word_stress/data/stress.trie')
src=open('/tmp/claude-0/s/902522923698/scratchpad/tts/run/rh.py').read(); src=src[src.index("L={'ar'"):src.index("\nW=")]; seen=set()
V='аеєиіїоуюя'
for w in re.findall(r"[а-яіїєґА-ЯІЇЄҐ+']+",src):
    b=w.replace('+',''); 
    if b.lower() in seen or sum(c in V for c in b.lower())<2: continue
    seen.add(b.lower()); mine=w.index('+')+1 if '+' in w else None
    val=next((t[k] for k in (b,b.lower()) if k in t),None)
    if not val: print('??',w); continue
    v=val[0]; pos=set()
    if b'\xff' in v or len(v)>2:
        parts=v.split(b'\xff'); 
        for q in parts:
            q=q.split(b'\xfe'); pos.add(tuple(q[0]))
    else: pos.add(tuple(v))
    ok=any(mine in p for p in pos)
    if not ok or len(pos)>1: print('OK ' if ok else 'BAD',w,mine,pos)
print(len(seen),'words')
