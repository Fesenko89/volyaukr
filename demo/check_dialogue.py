"""Checks that every LINE('id', ...) in src/ has a line in each dialogue/<lang>.json, with as many {n} placeholders as arguments,
and that no line in a file goes unused. Run from the demo folder:  python check_dialogue.py"""
import io, os, re, json, sys
calls = {}
for f in sorted(os.listdir('src')):
    s = io.open(os.path.join('src', f), encoding='utf-8').read()
    for m in re.finditer(r"LINE\('([a-z0-9.-]+\.\d\d)'((?:,[^()]*(?:\([^()]*\))?)*)\)", s):
        args = [a for a in re.split(r",(?![^()]*\))", m.group(2)) if a.strip()]
        calls[m.group(1)] = len(args)
bad = 0
for lf in sorted(os.listdir('dialogue')):
    if not lf.endswith('.json'): continue
    d = json.load(io.open(os.path.join('dialogue', lf), encoding='utf-8'))['lines']
    for i, n in calls.items():
        if i not in d: print(lf, 'missing', i); bad += 1; continue
        ph = {int(x) for x in re.findall(r'\{(\d+)\}', d[i])}
        if ph != set(range(n)): print(lf, i, 'placeholders', sorted(ph), 'but', n, 'arguments'); bad += 1
    for i in d:
        if i not in calls: print(lf, 'unused', i); bad += 1
print('%d calls, %s' % (len(calls), 'ok' if not bad else '%d problems' % bad)); sys.exit(1 if bad else 0)
