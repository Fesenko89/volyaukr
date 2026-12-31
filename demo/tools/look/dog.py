"""The herdsmen's dog of the steppe: long-legged, deep-chested, with hanging ears and a sabre tail, as the hounds on Scythian gold.
The skeleton and the movements come from Quaternius's low model (CC0); the body is new, grown from distance fields.
Run: python3 tools/look/dog.py ORIGINAL.glb models/dog.glb      (the original is demo/models/dog.glb in commit 10d7c2e)
Inside: thousandths of the file's units, x to the side, y up, z forward. COLOR_0 is half of a multiplier for the coat's colour."""
import json, os, struct, sys
import numpy as np
SRC, DST = sys.argv[1:3]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fauna.py')).read().split('def join(L)')[0])   # ell, cap, chain, nets, noise ...
raw = open(SRC, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; J = json.loads(raw[20:20+n]); BIN = raw[28+n:]
T = {5126: 'f4', 5123: 'u2', 5125: 'u4', 5121: 'u1'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0)+a.get('byteOffset', 0); t = T[a['componentType']]; c = NC[a['type']]; st = v.get('byteStride') or c*np.dtype(t).itemsize
    return np.stack([np.frombuffer(BIN, t, c, o+k*st) for k in range(a['count'])])
IN = lambda P: np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1); OUT = lambda P: np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)
JN = [J['nodes'][k]['name'] for k in J['skins'][0]['joints']]; NB = len(JN); OP, OW = [], []
for p in J['meshes'][0]['primitives']:
    A = p['attributes']; w = np.zeros((J['accessors'][A['POSITION']]['count'], NB)); ji = acc(A['JOINTS_0']); jw = acc(A['WEIGHTS_0']).astype(float); jw /= jw.sum(1, keepdims=True)
    for k in range(4): np.add.at(w, (np.arange(len(w)), ji[:, k]), jw[:, k])
    OP.append(IN(acc(A['POSITION'])*1000.)); OW.append(w)
OP, OW = np.concatenate(OP), np.concatenate(OW); keep_ = ~((OP[:, 1] > 17.5) & (OP[:, 2] < -9.5)) & (OW[:, [i for i, q in enumerate(JN) if q.startswith(('Ear', 'Tail'))]].sum(1) < .3); OP, OW = OP[keep_], OW[keep_]
TAIL = [(0, 17.4, -9.6), (0, 16.0, -12.6), (0, 13.3, -14.9), (0, 10.6, -16.2), (0, 8.6, -17.6), (0, 7.8, -19.0)]
PAWS = ((2.40, 10.4), (2.64, -10.3)); TOES = ((-.70, .72), (-.245, 1.10), (.245, 1.10), (.70, .72))
HO = np.array([0, -1.5, -2.3])   # the head sits closer to the withers than the skull bone
def dog(P):
    x = np.abs(P[..., 0]); Q = np.stack([x, P[..., 1], P[..., 2]], -1)
    d = ell(P, (0, 14.7, 5.0), (2.95, 4.85, 6.4), .10)                                    # ribs, down to the elbow
    d = smin(d, ell(P, (0, 13.4, 9.0), (2.3, 3.6, 2.9)), 1.6)                            # breast
    d = smin(d, ell(P, (0, 16.2, -2.6), (2.55, 2.85, 6.2)), 2.4)                         # loin over a drawn-up belly
    d = smin(d, ell(P, (0, 16.4, -7.6), (2.5, 2.6, 3.7), -.25), 1.8)                      # croup
    d = smin(d, cap(P, (0, 18.3, 6.0), (0, 17.6, -6), .75, .7), 1.6)                      # back line
    d = smin(d, cap(P, (0, 17.0, 7.6), (0, 22.4, 13.0), 2.75, 1.85), 1.8); d = smin(d, cap(P, (0, 14.6, 9.8), (0, 20.6, 13.8), 2.2, 1.45), 1.6)   # neck
    d = smin(d, chain(Q, [(1.55, 18.0, 6.6), (2.15, 13.4, 9.6)], [1.35, 1.35]), 1.0); d = smin(d, chain(Q, [(2.15, 13.4, 9.6), (2.45, 10.6, 7.5)], [1.45, 1.10]), .9)
    d = smin(d, chain(Q, [(2.45, 10.7, 7.5), (2.42, 7.6, 8.15), (2.38, 4.4, 8.75), (2.38, 1.6, 9.45)], [1.20, .97, .76, .70], .3), .7); d = smin(d, ell(Q, (2.45, 10.9, 6.7), (.50, .80, .62)), .5)     # one straight column from the elbow to the paw, only narrowing
    d = smin(d, ell(Q, (2.05, 13.6, -5.9), (1.45, 4.0, 3.2), -.30), 1.2); d = smin(d, chain(Q, [(2.1, 15.6, -6.6), (2.55, 11.4, -4.0)], [1.9, 1.35]), 1.0)
    d = smin(d, chain(Q, [(2.55, 11.4, -4.2), (2.62, 9.2, -7.6), (2.62, 6.6, -11.6)], [1.50, 1.16, .66], .12), .7); d = smin(d, cap(Q, (2.60, 10.0, -8.6), (2.62, 7.35, -12.9), .56, .40), .55)      # the shank and its sinew
    d = smin(d, cap(Q, (2.62, 7.25, -12.75), (2.62, 5.9, -12.1), .50, .66), .35); d = smin(d, chain(Q, [(2.62, 6.2, -12.0), (2.62, 3.9, -11.5), (2.62, 1.6, -10.9)], [.70, .60, .66], .10), .35)      # the point of the hock
    for (cx, cz) in PAWS:
        paw = smin(ell(Q, (cx, .92, cz-.15), (.90, .82, 1.10)), ell(Q, (cx, .45, cz-.35), (.66, .42, .60)), .2); toes = None
        for t, zz in TOES: q = smin(cap(Q, (cx+t*.92, 1.02, cz+zz-.45), (cx+t, .80, cz+zz+.18), .34, .33), ell(Q, (cx+t*1.06, .45, cz+zz+.42), (.30, .40, .42)), .14); toes = q if toes is None else smin(toes, q, .03)
        d = smin(d, smin(paw, toes, .16), .40)
    d = smin(d, chain(P, TAIL, [1.05, 1.0, 1.05, 1.05, .80, .16], .15), 1.0)
    return head(P-HO, d, Q-HO)
def head(P, d, Q):
    d = smin(d, ell(P, (0, 25.45, 17.4), (2.05, 1.80, 2.65), .06), .9); d = smin(d, ell(Q, (.95, 24.6, 18.1), (1.05, 1.15, 1.7)), .7)
    d = smin(d, cap(P, (0, 24.80, 19.3), (0, 24.40, 23.1), 1.16, .86), .75); d = smin(d, ell(Q, (.48, 24.0, 22.0), (.60, .80, 1.45)), .35)      # muzzle and its lips
    d = smin(d, cap(P, (0, 23.55, 18.6), (0, 23.25, 22.5), .72, .46), .30)                  # lower jaw
    d = smin(d, cap(Q, (.62, 26.35, 19.0), (1.12, 26.15, 19.5), .42, .36), .45)             # brows
    d = -smin(-d, ell(Q, (1.32, 25.55, 20.15), (.44, .34, .50)), .18); d = np.minimum(d, ell(Q, (1.06, 25.52, 19.72), (.44, .40, .44)))   # eye sockets with lids
    y = np.clip((26.6-Q[..., 1])/3.6, 0, 1.2); sq = Q.copy(); sq[..., 0] = Q[..., 0]-(1.78+.62*np.sin(y*1.9)-.05*(Q[..., 2]-17.2)**2)      # hanging ears, folded at the root
    ear = smin(ell(sq, (0, 24.95, 17.25), (.33, 1.95, 1.25), .14), cap(Q, (1.25, 26.55, 16.7), (1.95, 26.35, 17.1), .60, .42), .5); return smin(d, ear, .32)
def fur(P):   # the coat in short tufts, lying back
    q = np.stack([P[:, 0], P[:, 1]+.35*P[:, 2], P[:, 2]*.42-.30*P[:, 1]], 1); a = .6*noise(q, 3.4, 1)+.55*noise(q, 6.3, 4); ruff = sm(5, 9, P[:, 2])*sm(15.5, 12.5, P[:, 2])*(P[:, 1] > 11); tail = 1.*(P[:, 2] < -11)*(P[:, 1] > 7.6)*(np.abs(P[:, 0]) < 1.6); keep = sm(9, 13, P[:, 1])*(1-sm(13.5, 15.5, P[:, 2])); return a*(.13*keep+.16*ruff+.18*tail)+.22*ruff
def coatlen(P):   # how long the hair is, 0..1: the game grows it in shells
    y, z = P[:, 1], P[:, 2]-HO[2]; l = .10+.62*sm(8.0, 12.5, y); l += .28*sm(4, 9, z)*sm(17, 14, z)*(y > 11); l = np.where((z < -8.6) & (y > 7.6) & (np.abs(P[:, 0]) < 1.7), .95, l); l = np.maximum(l, .62*sm(4.6, 7, y)*sm(11, 9, y)*np.maximum(sm(8.0, 7.1, z+HO[2]+.27*(y-7))*(z+HO[2] > 4), sm(-9.0, -10.2, z+HO[2]-.9*(y-9))*(z+HO[2] < -6)*(np.abs(P[:, 0]) > 1.7))); l = l*(1-.86*sm(15.6, 18.4, z)*(y > 17)); return np.clip(l*(1+.35*noise(P, 1.1, 8)), .06, 1)
def smooth_w(P):
    W = np.zeros((len(P), NB))
    for i in range(0, len(P), 400):
        q = P[i:i+400]; d2 = ((q[:, None]-OP[None])**2).sum(2); d2 -= d2.min(1, keepdims=True); g = np.exp(-d2/3.2); W[i:i+400] = g@OW/g.sum(1, keepdims=True)
    I = JN.index; h = sm(13.0, 15.0, P[:, 2]-.25*(P[:, 1]-22))*sm(18.5, 20.5, P[:, 1]); H = np.zeros(NB); H[I('Head')] = 1; W = W*(1-h[:, None])+H*h[:, None]
    ear = (np.abs(P[:, 0]) > 2.02) & (P[:, 1] > 20.2) & (P[:, 2] > 12.8); W[ear] = H
    # the tail follows its three bones along its own length
    TP = np.array(TAIL, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(TP, axis=0), axis=1))]; best = np.full(len(P), 1e9); s = np.zeros(len(P))
    for k in range(len(TP)-1):
        v = TP[k+1]-TP[k]; t = np.clip((P-TP[k])@v/(v@v), 0, 1); D = np.linalg.norm(P-TP[k]-t[:, None]*v, axis=1); m = D < best; best[m] = D[m]; s[m] = (L[k]+t*(L[k+1]-L[k]))[m]
    on = sm(.4, 2.6, s)*(P[:, 2] < -9.4)*(np.abs(P[:, 0]) < 1.6)*sm(2.6, 1.6, best); a = s/L[-1]; w1 = 1-sm(.28, .48, a); w3 = sm(.58, .80, a); B = np.zeros((len(P), NB)); B[:, I('Tail1')] = w1; B[:, I('Tail2')] = np.clip(1-w1-w3, 0, 1); B[:, I('Tail3')] = w3; return W*(1-on[:, None])+B*on[:, None]
def coat(P, N, f):
    x = np.abs(P[:, 0]); y, z = P[:, 1], P[:, 2]; C = np.ones(len(P)); nn = noise(P, .55, 2); n2 = noise(P*np.array([1, 1, .5]), 1.5, 6); hx, hy, hz = x, y-HO[1], z-HO[2]
    C *= 1-.60*sm(-.05, .75, N[:, 1]+.35*nn)*sm(11.5, 15.5, y+nn)                                                 # a dark saddle
    C *= 1+.30*sm(.0, .85, -N[:, 1])*sm(8.5, 11, y)*(z < 14); C *= 1+.25*sm(7.5, 11, z)*sm(.1, .8, N[:, 2])*sm(19.5, 15, y)*(y > 9)      # pale belly and breast
    C *= 1+.20*sm(8.5, 3.5, y); C *= 1+.6*sm(9.6, 8.4, y)*(z < -15)                                                 # pale feet, tail tip
    hd = sm(18.6, 20.9, hz)*(hy > 21.5); C *= 1-.56*hd; ear = (hx > 1.95)*(hy > 22)*(hz > 15); C *= 1-.45*ear; C *= 1+.9*np.exp(-((hx-.80)**2+(hy-26.62)**2)/.09-((hz-19.3)/.7)**2)   # dark mask and ears, pale spots over the eyes
    C *= 1+.35*np.exp(-((hx-1.7)/.7)**2-((hy-24.2)/.8)**2-((hz-19)/1.2)**2)
    ao = np.clip(.5+.5*np.mean([(f(P+N*r)/r) for r in (.7, 1.6)], 0), .35, 1); C *= .50+.50*ao
    C *= 1-.8*np.exp(-((hy-(23.60+.014*(hz-21)**2))/.09)**2)*(hx > .3)*(hz > 18.8)*(hz < 23.2)*(hx < 1.7)
    C *= 1-.75*np.exp(-(np.hypot(hy-25.52, hz-19.95)/.58)**4)*(hx > .75)                                           # lids
    for cx, cz in PAWS:      # the dirt between the toes
        for t in (-.47, 0, .47): C *= 1-.50*np.exp(-((x-cx-t)/.085)**2)*sm(1.5, 1.1, y)*sm(cz+.35, cz+.75, z)*(z < cz+2.4)
    C *= 1-.35*sm(.35, .10, y); C *= 1+.22*n2; return np.clip(np.stack([C, C*.985, C*.95], 1)*.5, 0, 1)
def body(h, hh):
    CUT = 14.9; V, N, F = nets(dog, (-4.8, .02, -20), (4.8, 27.4, 22.8), h); L = []; c = V[F].mean(1); m = c[:, 2] < CUT+h*.6; F1 = F[m]
    V2, N2, F2 = nets(dog, (-4.0, 18.6, CUT-hh*3), (4.0, 27.2, 22.6), hh); c2 = V2[F2].mean(1); F2 = F2[c2[:, 2] > CUT]
    # the chest under the head belongs to the body
    low = c[:, 2] >= CUT+h*.6; F1 = np.concatenate([F1, F[low & (c[:, 1] < 18.7+h)]])
    parts = [(V, N, F1), (V2, N2, F2)]
    if h < .5:   # the feet close up: toes, knuckles, the wrist and the hock
        FT = 5.3; hf = .19; c1 = V[F1].mean(1); parts[0] = (V, N, F1[c1[:, 1] > FT-h*.6])
        for z0, z1 in ((6.6, 13.2), (-14.2, -7.2)):
            for sd in (-1, 1): lo_, hi_ = (sd*4.2 if sd < 0 else .9), (-.9 if sd < 0 else 4.2); v, nn, f = nets(dog, (lo_, .02, z0), (hi_, FT+.6, z1), hf); parts.append((v, nn, f[v[f].mean(1)[:, 1] < FT+hf]))
    for v, nn, f in parts: u = np.unique(f); r = np.full(len(v), -1); r[u] = np.arange(len(u)); p, q = v[u], nn[u]; L.append((p, q, r[f], coat(p, q, dog), smooth_w(p)))
    out = []
    for p, q, f, c, w in L: p = p+q*fur(p)[:, None]*(1 if len(p) else 1); out.append((p, q, f, c, w))
    return out
def face():
    L = []; H = np.zeros(NB); H[JN.index('Head')] = 1
    for v, nn, f, c in eyes(HO, (1.10, 25.50, 19.80), .345, (.75, .02, 1), '#5a3614', pr=.50): L.append((v, nn, f, c*.8, np.tile(H, (len(v), 1))))
    nz = lambda P0: (lambda P: smin(ell(P, (0, 24.55, 23.92), (.56, .44, .42)), ell(np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1), (.30, 24.42, 23.98), (.28, .30, .34)), .12))(P0-HO); V, N, F = nets(nz, HO+(-.8, 23.9, 23.0), HO+(.8, 25.2, 24.6), .11); C = np.tile(hexc('#1a1412'), (len(V), 1)); ns = np.hypot(np.abs(V[:, 0])-.27, V[:, 1]-24.42-HO[1]) < .12; C[ns & (V[:, 2] > 24.1+HO[2])] = hexc('#050404'); L.append((V, N, F, C, np.tile(H, (len(V), 1))))
    for s in (-1, 1):
        for cx, cz in PAWS:
            for t, zz in TOES:
                a = (s*(cx+t*1.06), .52, cz+zz+.70); b = (s*(cx+t*1.08), .16, cz+zz+1.08); V, N, F = nets(lambda P: cap(P, a, b, .13, .05), np.array(a)-(.25, .5, .3), np.array(b)+(.25, .5, .3), .12); L.append((V, N, F, np.tile(hexc('#2a221c'), (len(V), 1)), smooth_w(V)))
    return L
out = bytearray(); views, accs = [], []
def new(a, ct, ty, norm=False, target=None, mm=False, stride=None):
    while len(out) % 4: out.append(0)
    v = {'buffer': 0, 'byteOffset': len(out), 'byteLength': a.nbytes}; out.extend(a.tobytes())
    if target: v['target'] = target
    if stride: v['byteStride'] = stride
    views.append(v); q = {'bufferView': len(views)-1, 'componentType': ct, 'count': len(a), 'type': ty}
    if norm: q['normalized'] = True
    if mm: q['min'] = [float(x) for x in np.atleast_1d(a.min(0))]; q['max'] = [float(x) for x in np.atleast_1d(a.max(0))]
    accs.append(q); return len(accs)-1
moved = {}
def keep(i):
    if i not in moved: a = J['accessors'][i]; moved[i] = new(np.ascontiguousarray(acc(i)), a['componentType'], a['type'], a.get('normalized', False), None, 'min' in a)
    return moved[i]
def prim(L, mat):
    o = 0; I = []
    for q in L: I.append(q[2]+o); o += len(q[0])
    P, N, C, W = (np.concatenate([q[k] for q in L]) for k in (0, 1, 3, 4)); I = np.concatenate(I); k = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, k, 1); w = w/w.sum(1, keepdims=True); wq = np.round(w*255).astype(int); wq[:, 0] += 255-wq.sum(1); n8 = np.zeros((len(P), 4), 'i1'); n8[:, :3] = np.round(OUT(N)*127); print(mat, len(P), 'points', len(I), 'triangles')
    return {'attributes': {'POSITION': new((OUT(P)/1000).astype('f4'), 5126, 'VEC3', mm=True, target=34962), 'NORMAL': new(n8, 5120, 'VEC3', True, 34962, stride=4), 'COLOR_0': new((np.clip(np.c_[C, coatlen(P) if mat == 0 else np.ones(len(C))], 0, 1)*255+.5).astype('u1'), 5121, 'VEC4', True, 34962), 'JOINTS_0': new(k.astype('u1'), 5121, 'VEC4', target=34962), 'WEIGHTS_0': new(wq.astype('u1'), 5121, 'VEC4', True, 34962)}, 'indices': new(I.astype('u2').ravel(), 5123, 'SCALAR', target=34963), 'material': mat}
fc = face(); meshes = [{'name': 'dogHi', 'primitives': [prim(body(.40, .24), 0), prim(fc, 1)]}, {'name': 'dogLo', 'primitives': [prim(body(.78, .50), 0), prim(fc[:3], 1)]}]
an = {}
for a in J['animations']: an[a['name'].split('|')[-1]] = a
anim = [{'name': k, 'channels': a['channels'], 'samplers': [{**s, 'input': keep(s['input']), 'output': keep(s['output'])} for s in a['samplers']]} for k, a in an.items()]
skins = [{**J['skins'][0], 'inverseBindMatrices': keep(J['skins'][0]['inverseBindMatrices'])}]; nodes = J['nodes']; h = next(i for i, x in enumerate(nodes) if x.get('mesh') is not None); nodes[h].update(name='dogHi', mesh=0)
par = next((x for x in nodes if h in x.get('children', [])), None); nodes.append({**nodes[h], 'name': 'dogLo', 'mesh': 1}); (par['children'] if par else J['scenes'][0]['nodes']).append(len(nodes)-1)
while len(out) % 4: out.append(0)
G_ = {'asset': {'version': '2.0', 'generator': 'tools/look/dog.py', 'copyright': 'skeleton and movements: Quaternius (CC0)'}, 'scene': J.get('scene', 0), 'scenes': J['scenes'], 'nodes': nodes, 'meshes': meshes, 'materials': [{'name': 'Coat'}, {'name': 'Face'}], 'skins': skins, 'animations': anim, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(out)}]}
js = json.dumps(G_, separators=(',', ':')).encode(); js += b' '*(-len(js) % 4)
open(DST, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(js)+len(out))+struct.pack('<II', len(js), 0x4E4F534A)+js+struct.pack('<II', len(out), 0x004E4942)+bytes(out)); print('bytes', 28+len(js)+len(out))
