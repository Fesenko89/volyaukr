"""Rebuilds models/cow.glb and models/sheep.glb from Quaternius's low models (CC0): the skeletons and the movements stay, the bodies become
smooth and heavy. Cattle: the hornless draught ox of the steppe (Herodotus IV.29): deep chest, dewlap, high withers. Sheep: a coat of locks.
Run: python3 -I tools/look/beasts.py cow|sheep ORIGINAL.glb models/NAME.glb      (the originals are demo/models/*.glb in commit 485b323)
Inside: thousandths of the file's own units; x to the side, y backwards, z up. _ZONE: dark points, pale places, open sky, id/8
(0 coat, 1 wool, 2 hoof, 3 eye, 5 muzzle), as in horse.py."""
import json, struct, sys
import numpy as np
KIND, SRC, DST = sys.argv[1:4]
raw = open(SRC, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; J = json.loads(raw[20:20+n]); BIN = raw[20+n+8:]
T = {5126: 'f4', 5123: 'u2', 5125: 'u4', 5121: 'u1'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0)+a.get('byteOffset', 0); t = T[a['componentType']]; c = NC[a['type']]; st = v.get('byteStride') or c*np.dtype(t).itemsize
    return np.stack([np.frombuffer(BIN, t, c, o+k*st) for k in range(a['count'])])
rng = np.random.default_rng(7); SHEEP = KIND == 'sheep'
unit = lambda v: v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
IN = (lambda P: np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1)) if SHEEP else (lambda P: P)
OUT = (lambda P: np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)) if SHEEP else (lambda P: P)
V, W, F, Z, key, NB = [], [], [], [], {}, len(J['skins'][0]['joints'])
for p in J['meshes'][0]['primitives']:
    A = p['attributes']; pos = IN(acc(A['POSITION'])*1000.); ji = acc(A['JOINTS_0']); jw = acc(A['WEIGHTS_0']).astype(float); jw /= jw.sum(1, keepdims=True); nm = J['materials'][p['material']]['name']; idx = []
    for k in range(len(pos)):
        q = tuple(np.round(pos[k], 2))
        if q not in key: key[q] = len(V); V.append(pos[k]); w = np.zeros(NB); np.add.at(w, ji[k], jw[k]); W.append(w)
        idx.append(key[q])
    for t in acc(p['indices']).reshape(-1, 3):
        t = [idx[k] for k in t]
        if len(set(t)) == 3: F.append(t); Z.append(nm)
V, W, F, Z = np.array(V), np.array(W), np.array(F), np.array(Z)
if not SHEEP:   # an ox has no udder: the pink triangles under the belly are left out
    m = ~((Z == 'Pink') & (V[F].mean(1)[:, 1] > -20)); F, Z = F[m], Z[m]
def normals(V, F):
    e = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); N = np.zeros_like(V)
    for k in range(3): np.add.at(N, F[:, k], e)
    return unit(N)
def edges(F): e = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); return np.unique(e, axis=0)
def relax(V, F, k, a=.5, b=-.52):
    e = edges(F); d = np.bincount(e.ravel(), minlength=len(V)).astype(float); d[d == 0] = 1
    for _ in range(k):
        for s in (a, b): m = np.zeros_like(V); np.add.at(m, e[:, 0], V[e[:, 1]]); np.add.at(m, e[:, 1], V[e[:, 0]]); m /= d[:, None]; m[np.bincount(e.ravel(), minlength=len(V)) == 0] = V[np.bincount(e.ravel(), minlength=len(V)) == 0]; V = V+(m-V)*s
    return V
def split(V, W, F):
    N = normals(V, F); V, W = list(V), list(W); E = {}
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in E: d = V[b]-V[a]; E[k] = len(V); V.append((V[a]+V[b])/2-(d.dot(N[a])*N[a]-d.dot(N[b])*N[b])/8*.8); W.append((W[a]+W[b])/2)
        return E[k]
    f = []
    for a, b, c in F: ab, bc, ca = mid(a, b), mid(b, c), mid(c, a); f += [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]
    return np.array(V), np.array(W), np.array(f)
def noise(P, f, seed):   # soft value noise
    q = P*f+seed*17.3; i = np.floor(q).astype(int); t = q-i; t = t*t*(3-2*t); r = 0
    h = lambda a: np.modf(np.abs(np.sin(a[:, 0]*127.1+a[:, 1]*311.7+a[:, 2]*74.7+seed)*43758.5453))[0]
    for c in np.ndindex(2, 2, 2): r = r+h(i+np.array(c))*np.prod(np.where(np.array(c), t, 1-t), 1)
    return r-.5
def locks(P, f, seed):   # rounded bumps close to each other, like curls of wool
    q = P*f; i = np.floor(q).astype(int); best = np.full(len(P), 9.)
    for c in np.ndindex(3, 3, 3):
        j = i+np.array(c)-1; r = np.stack([np.modf(np.abs(np.sin(j[:, 0]*(127.1+k*31)+j[:, 1]*(311.7-k*57)+j[:, 2]*(74.7+k*19)+seed)*43758.5453))[0] for k in range(3)], 1); best = np.minimum(best, np.linalg.norm(q-j-r, axis=1))
    return 1-np.clip(best, 0, 1)
n0 = len(V); V1, W1, F1 = split(V, W, F); V1 = relax(V1, F1, 1 if SHEEP else 2); V2, W2, F2 = split(V1, W1, F1); V2 = relax(V2, F2, 3); n1, n2 = len(V1), len(V2)
G = lambda P, y, z, r, s=1.: np.exp(-((P[:, 1]-y)**2+((P[:, 2]-z)/s)**2)/(r*r))
def ox(P, N):
    x, y, z = P.T; side = ss(1, 4, np.abs(x)); d = np.zeros(len(P)); body = ss(11, 17, z)
    d += 1.6*G(P, -15, 25, 9)*side+1.7*G(P, 27, 28, 9)*side+1.1*G(P, 2, 24, 14)*side      # shoulder, thigh, barrel
    d -= .9*G(P, -6.5, 27, 3.6)*side+1.0*G(P, 14.5, 25, 4)*side                            # behind the shoulder, the flank
    d += 1.2*G(P, 20.5, 45.5, 2.8)*side+.7*G(P, -17, 44, 4)*side                              # hip bones, the top of the shoulder blade
    d += .5*np.sin(y*1.05+z*.25)*G(P, 4, 26, 9)*side                                      # ribs
    d += .6*G(P, -41, 41, 3.6)*side+.3*ss(-47, -52, y)                                      # cheek and a broad muzzle
    leg = (1-ss(12, 17, z)); d += leg*(.0+.8*np.exp(-((z-13)/2.2)**2)+.5*np.exp(-((z-4.6)/1.4)**2))
    Q = P+N*d[:, None]; x, y, z = Q.T
    mid = 1-ss(1.2, 4.5, np.abs(x))
    z += 2.4*np.exp(-((y+14)/7)**2)*ss(36, 43, z)                                            # withers
    z += 1.0*np.exp(-((y-24)/6)**2)*ss(38, 45, z)-.9*np.exp(-((y-4)/9)**2)*ss(38, 45, z)     # rump and a slightly hollow back
    z -= mid*3.6*np.exp(-((y+27)/8)**2)*(1-ss(26, 34, z))*ss(13, 17, z)                      # dewlap and brisket
    z -= mid*1.0*np.exp(-((y-4)/14)**2)*(1-ss(19, 24, z))*body
    x *= np.where(y < -36, 1+.05*np.exp(-((y+44)/6)**2), 1)
    ear = ss(7.2, 9, np.abs(x))*ss(-34, -38, y)*ss(40, 43, z); z -= ear*1.4
    # a working ox of the steppe: long legs, the belly drawn up, a narrower trunk (withers 1.35 m, belly 0.6 m above the ground)
    head = ss(-31, -38, y); up = np.interp(z, [-3, 0, 3, 15, 20, 30, 40, 52], [-3, 0, 3.6, 20.4, 25.2, 32.6, 41, 52]); z = z+(up-z)*(1-head)
    tuck = np.exp(-((y-13)/8)**2)*(1-ss(25, 33, z))*ss(19, 24, z); z += 1.8*tuck
    x *= 1-.13*(1-head); lg = 1-ss(17, 22, z); s_ = np.sign(x); ax_ = np.where(y < 0, 7.0, 6.0); x += lg*(s_*ax_-x)*.16; ay = np.where(y < 0, -20.5, 25.5+np.clip(z-3, 0, 16)*.24); y += lg*ss(4, 7, z)*(ay-y)*.12
    return np.stack([x, y, z], 1)
def ram(P, N, wool):
    x, y, z = P.T; d = np.zeros(len(P)); side = ss(.6, 3, np.abs(x)); low = 1-ss(14, 24, z)
    d += wool*(1.0+.6*G(P, 6, 34, 16)); d += (1-wool)*(1-ss(16, 20, z))*(.35+.45*np.exp(-((z-13)/2.5)**2)+.3*np.exp(-((z-3)/1.5)**2))
    Q = P+N*d[:, None]; x, y, z = Q.T; z -= wool*2.2*(1-ss(20, 30, z))*ss(-26, -18, y)       # the coat hangs under the belly
    z += (1-ss(2.5, 7, np.abs(x)))*0; y += wool*2.4*np.exp(-((z-37)/9)**2)*ss(26, 33, y)       # a fat tail
    return np.stack([x, y, z], 1)
if SHEEP:
    c = np.zeros(len(V2)); cnt = np.zeros(len(V2)); zz = np.repeat(Z, 16); 
    for k in range(3): np.add.at(c, F2[:, k], (zz == 'White').astype(float)); np.add.at(cnt, F2[:, k], 1)
    wool = c/np.maximum(cnt, 1); wool = wool*ss(19, 25, V2[:, 2]); V2 = ram(V2, normals(V2, F2), wool); V2 = relax(V2, F2, 1); N2 = normals(V2, F2)
    V2 = V2+N2*(wool*(2.6*locks(V2, .30, 3)+1.3*locks(V2, .62, 8)-1.5))[:, None]
else: wool = np.zeros(len(V2)); V2 = ox(V2, normals(V2, F2)); V2 = relax(V2, F2, 1); V2 = V2+normals(V2, F2)*(.25*noise(V2, .5, 2))[:, None]
N2 = normals(V2, F2)
rngD = unit(rng.normal(size=(40, 3))); S1 = V2[:n1]; LA, L1, L2 = S1[F1[:, 0]], S1[F1[:, 1]]-S1[F1[:, 0]], S1[F1[:, 2]]-S1[F1[:, 0]]
def sky(P, N):
    o_ = np.ones(len(P))
    for i in range(len(P)):
        c = unit(N[i]+rngD*.98); o = P[i]+N[i]*.35; p = np.cross(c[:, None], L2[None]); det = (L1[None]*p).sum(2); inv = 1/np.where(np.abs(det) < 1e-9, 1e9, det); s = o-LA; u = (s[None]*p).sum(2)*inv; q = np.cross(s, L1); v = (c@q.T)*inv; t = (L2*q).sum(1)[None]*inv
        o_[i] = 1-((u > 0) & (v > 0) & (u+v < 1) & (t > 1e-3) & (t < 22)).any(1).mean()
    return o_
O2 = sky(V2, N2); e2 = edges(F2)
for _ in range(2): m = np.zeros(n2); d = np.bincount(e2.ravel(), minlength=n2); np.add.at(m, e2[:, 0], O2[e2[:, 1]]); np.add.at(m, e2[:, 1], O2[e2[:, 0]]); O2 = .5*O2+.5*m/np.maximum(d, 1)
O2 = np.clip((O2-.1)/.75, 0, 1)
def zone(P, N, O, wl):
    x, y, h = np.abs(P[:, 0]), P[:, 1], P[:, 2]
    if SHEEP: idz = np.where(wl > .45, 1, np.where(h < 2.6, 2, 0)); return np.stack([np.zeros(len(P)), np.zeros(len(P)), O, idz/8.], 1)
    idz = np.where(h < 3.4, 2, np.where((y < -51.4)&(h<42), 5, 0)); dark = .8*(1-ss(5, 15, h)); dark = np.maximum(dark, .75*ss(-40, -49, y)); dark = np.maximum(dark, .7*G(P, -27, 27, 9)); dark = np.maximum(dark, .5*ss(33, 35, y)*(1-ss(38, 42, h))); dark = np.maximum(dark, .55*np.exp(-((x-3.6)/1.6)**2)*ss(-34, -38, y)*ss(38, 40, h)*0)
    light = np.maximum(.75*ss(-.2, -.8, N[:, 2])*ss(12, 16, h), .8*(1-ss(1.2, 2.2, x))*ss(38, 41, h)*0+.65*np.exp(-((y+50.6)/1.0)**2)); light = np.maximum(light, .4*(1-ss(.5, 1.6, x))*ss(41, 43, h)*ss(-16, -8, y))
    return np.stack([dark, light, O, idz/8.], 1)
S = 1/19. if not SHEEP else 1/13.
def flow(P): leg = 1-ss(13, 19, P[:, 2]); a = np.stack([P[:, 1]+.35*P[:, 2], P[:, 2]-np.abs(P[:, 0])], 1); b = np.stack([P[:, 2], P[:, 1]+P[:, 0]*.9], 1); return (a*(1-leg[:, None])+b*leg[:, None])*S
def ball(c, r, id_, joint, squash=(1, 1, 1)):   # an eye
    P, I = [], []; a, b = 7, 9
    for i in range(a):
        for j in range(b): t, f = np.pi*i/(a-1), 2*np.pi*j/(b-1); P.append([np.sin(t)*np.cos(f), np.sin(t)*np.sin(f), np.cos(t)])
    for i in range(a-1):
        for j in range(b-1): q = i*b+j; I += [[q, q+b, q+1], [q+1, q+b, q+b+1]]
    P = np.array(P); We = np.zeros((len(P), NB)); We[:, joint] = 1; return np.array(c)+P*r*np.array(squash), P, np.zeros((len(P), 2)), np.tile([0, 0, 1, id_/8.], (len(P), 1)), We, np.array(I)
jn = [J['nodes'][k]['name'] for k in J['skins'][0]['joints']]; HEAD = jn.index('Head')
def eyes():   # where a ray from the side meets the head
    R = []; y, z, r = (-31.5, 52.5, .95) if not SHEEP else EYE
    for s in (1, -1):
        m = (np.abs(V2[:, 1]-y) < 1.6) & (np.abs(V2[:, 2]-z) < 1.6) & (V2[:, 0]*s > 0) & (np.abs(V2[:, 0]) < 7)
        if m.any(): R.append(ball([V2[m, 0].max()-.35*r if s > 0 else V2[m, 0].min()+.35*r, y, z], r, 3, HEAD, (.7, 1.15, .9)))
    return R
EYE = (-44.5, 58.5, .8)
if not SHEEP: _y, _z = -44.0, 45.6
def build(lv):
    k, f = ((n2, F2), (n1, F1))[lv]; L = [(V2[:k], N2[:k], flow(V2[:k]), zone(V2[:k], N2[:k], O2[:k], wool[:k]), (W2 if lv == 0 else W1)[:k], f)]
    return L+(eyes() if lv == 0 else [])
def eyes_fix():
    global eyes
    if not SHEEP:
        def eyes():
            R = []
            for s in (1, -1):
                m = (np.abs(V2[:, 1]-_y) < 1.7) & (np.abs(V2[:, 2]-_z) < 1.7) & (V2[:, 0]*s > 0) & (np.abs(V2[:, 0]) < 7)
                if m.any(): R.append(ball([s*(np.abs(V2[m, 0]).max()-.3), _y, _z], .85, 3, HEAD, (.7, 1.2, .85)))
            return R
eyes_fix()
out = bytearray(); views, accs = [], []
def view(b, target=None):
    while len(out) % 4: out.append(0)
    v = {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(b)}; out.extend(b)
    if target: v['target'] = target
    views.append(v); return len(views)-1
def new(a, ct, ty, norm=False, target=None, mm=False, stride=None):
    v = view(a.tobytes(), target)
    if stride: views[v]['byteStride'] = stride
    q = {'bufferView': v, 'componentType': ct, 'count': len(a), 'type': ty}
    if norm: q['normalized'] = True
    if mm: q['min'] = [float(x) for x in np.atleast_1d(a.min(0))]; q['max'] = [float(x) for x in np.atleast_1d(a.max(0))]
    accs.append(q); return len(accs)-1
moved = {}
def keep(i):
    if i not in moved: a = J['accessors'][i]; d = acc(i); moved[i] = new(np.ascontiguousarray(d), a['componentType'], a['type'], a.get('normalized', False), None, 'min' in a)
    return moved[i]
def write(L, name):
    o = 0; I = []
    for q in L: I.append(q[5]+o); o += len(q[0])
    P, N, U, Q, W = (np.concatenate([q[k] for q in L]) for k in range(5)); I = np.concatenate(I); used = np.unique(I); r = np.full(len(P), -1); r[used] = np.arange(len(used)); P, N, U, Q, W, I = P[used], N[used], U[used], Q[used], W[used], r[I]
    k = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, k, 1); w = w/w.sum(1, keepdims=True); wq = np.round(w*255).astype(int); wq[:, 0] += 255-wq.sum(1); n8 = np.zeros((len(P), 4), 'i1'); n8[:, :3] = np.round(unit(OUT(N))*127); print(name, len(P), 'points', len(I), 'triangles')
    return {'name': name, 'primitives': [{'attributes': {'POSITION': new((OUT(P)/1000).astype('f4'), 5126, 'VEC3', mm=True, target=34962), 'NORMAL': new(n8, 5120, 'VEC3', True, 34962, stride=4), 'TEXCOORD_0': new(U.astype('f4'), 5126, 'VEC2', target=34962), '_ZONE': new(np.round(np.clip(Q, 0, 1)*255).astype('u1'), 5121, 'VEC4', True, 34962), 'JOINTS_0': new(k.astype('u1'), 5121, 'VEC4', target=34962), 'WEIGHTS_0': new(wq.astype('u1'), 5121, 'VEC4', True, 34962)}, 'indices': new(I.astype('u2').ravel(), 5123, 'SCALAR', target=34963), 'material': 0}]}
meshes = [write(build(0), 'body'), write(build(1), 'bodyLo')]
anim = [{'name': a['name'].split('|')[-1], 'channels': a['channels'], 'samplers': [{**s, 'input': keep(s['input']), 'output': keep(s['output'])} for s in a['samplers']]} for a in J['animations']]
skins = [{**J['skins'][0], 'inverseBindMatrices': keep(J['skins'][0]['inverseBindMatrices'])}]; nodes = J['nodes']; h = next(i for i, x in enumerate(nodes) if x.get('mesh') is not None); nodes[h].update(name='body', mesh=0)
par = next((x for x in nodes if h in x.get('children', [])), None); nodes.append({**nodes[h], 'name': 'bodyLo', 'mesh': 1}); (par['children'] if par else J['scenes'][0]['nodes']).append(len(nodes)-1)
while len(out) % 4: out.append(0)
G_ = {'asset': {'version': '2.0', 'generator': 'tools/look/beasts.py', 'copyright': 'Quaternius (CC0), reworked for Volya'}, 'scene': J.get('scene', 0), 'scenes': J['scenes'], 'nodes': nodes, 'meshes': meshes, 'materials': [{'name': 'hide'}], 'skins': skins, 'animations': anim, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(out)}]}
js = json.dumps(G_, separators=(',', ':')).encode(); js += b' '*(-len(js) % 4)
open(DST, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(js)+len(out))+struct.pack('<II', len(js), 0x4E4F534A)+js+struct.pack('<II', len(out), 0x004E4942)+bytes(out)); print('bytes', 28+len(js)+len(out))
