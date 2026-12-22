"""Rebuilds models/horse.glb from Quaternius's horse (CC0): the skeleton and the movements stay, the body gets muscles and a finer
surface, a mane and a tail of hair cards, and a Scythian harness laid over the skin (felt cloth, soft saddle, straps, bridle, reins).
Run: python3 -I tools/look/horse.py ORIGINAL.glb models/horse.glb      (the original is demo/models/horse.glb in commit 230ab55)
Units inside: thousandths of the file's own; x to the side, y backwards, z up; one unit is about 5 cm in the game."""
import json, struct, sys
import numpy as np
SRC, DST = sys.argv[1], sys.argv[2]
raw = open(SRC, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; J = json.loads(raw[20:20+n]); BIN = raw[20+n+8:]
T = {5126: 'f4', 5123: 'u2', 5125: 'u4', 5121: 'u1'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0)+a.get('byteOffset', 0); t = T[a['componentType']]; c = NC[a['type']]; st = v.get('byteStride') or c*np.dtype(t).itemsize
    return np.stack([np.frombuffer(BIN, t, c, o+k*st) for k in range(a['count'])])
rng = np.random.default_rng(5)
unit = lambda v: v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)

# ---------- one welded surface with a zone for every triangle: 0 coat, 1 hair, 2 hoof, 3 eye, 4 eye white, 5 muzzle ----------
ZONE = {'Main': 0, 'Main_Dark': 0, 'Main_Light': 0, 'Hair': 1, 'Hooves': 2, 'Eye_Black': 3, 'Eye_White': 4, 'Muzzle': 5}
V, W, F, Z, key = [], [], [], [], {}
NB = len(J['skins'][0]['joints'])
for p in J['meshes'][0]['primitives']:
    A = p['attributes']; pos = acc(A['POSITION'])*1000.; ji = acc(A['JOINTS_0']); jw = acc(A['WEIGHTS_0']).astype(float); z = ZONE[J['materials'][p['material']]['name']]; idx = []
    if jw.max() > 1.5: jw /= jw.sum(1, keepdims=True)
    for k in range(len(pos)):
        q = (z in (3, 4), )+tuple(np.round(pos[k], 3))
        if q not in key:
            key[q] = len(V); V.append(pos[k]); w = np.zeros(NB); np.add.at(w, ji[k], jw[k]); W.append(w)
        idx.append(key[q])
    for t in acc(p['indices']).reshape(-1, 3):
        t = [idx[k] for k in t]
        if len(set(t)) == 3: F.append(t); Z.append(z)
V, W, F, Z = np.array(V), np.array(W), np.array(F), np.array(Z)
def normals(V, F):
    e = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); N = np.zeros_like(V)
    for k in range(3): np.add.at(N, F[:, k], e)
    return unit(N)
def split(V, W, F, Z):   # every edge gets a middle point that follows the curve of the surface
    N = normals(V, F); V, W = list(V), list(W); E = {}
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in E:
            d = V[b]-V[a]; E[k] = len(V); V.append((V[a]+V[b])/2-(d.dot(N[a])*N[a]-d.dot(N[b])*N[b])/8*0.9); W.append((W[a]+W[b])/2)
        return E[k]
    f2, z2 = [], []
    for (a, b, c), z in zip(F, Z):
        ab, bc, ca = mid(a, b), mid(b, c), mid(c, a); f2 += [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]; z2 += [z]*4
    return np.array(V), np.array(W), np.array(f2), np.array(z2)
# ---------- muscles: soft hills and hollows along the normal; the same on both sides ----------
HILL = [(-26.6, 38.6, 3.0, .55), (-30.4, 38.6, 1.8, -.28), (-33.7, 36.2, .9, -.35), (-29.6, 42.6, 1.2, .22), (-22.6, 35.8, 1.8, -.45), (-17.5, 36.5, 4.6, .4), (-20.3, 31.6, 1.9, -.3), (-12.6, 32, 3.8, .5), (-13.6, 27.5, 2.2, -.3),
        (-8.4, 27.5, 2.4, -.5), (-16.2, 26.4, 2.8, .65), (-14.2, 19.8, 2.5, .45), (-11.4, 22, 1.8, .4), (-14, 11.8, 1.3, .24), (-13, 8.2, 1.9, -.16), (-12.4, 4.8, 1.1, .24), (-9.4, 36, 2.2, .35), (-3, 22, 6, .35),
        (6, 28.6, 2.6, -.55), (9.8, 33.4, 3.6, .3), (12.2, 28.4, 4.6, .75), (16.2, 26.5, 1.6, -.35), (8.4, 23.2, 2.3, .5), (13.4, 19.6, 2.3, .45), (17.4, 13.2, 1.3, .24), (17, 8.4, 1.9, -.16), (18.6, 4.9, 1.1, .24)]
def sculpt(V, N, dead):
    d = np.zeros(len(V)); side = ss(.4, 1.6, np.abs(V[:, 0]))
    for y, z, r, a in HILL: d += a*np.exp(-((V[:, 1]-y)**2+(V[:, 2]-z)**2)/(r*r))*side
    d += .07*np.sin(V[:, 1]*3.3+V[:, 2]*.9)*np.exp(-((V[:, 1]+2.5)**2/20+(V[:, 2]-27)**2/12))*side   # a hint of ribs
    d[dead] = 0; return V+N*d[:, None]
def eyes(Z, F, V): m = np.zeros(len(V), bool); m[F[np.isin(Z, (1, 2, 3, 4))].ravel()] = True; return m
n0 = len(V); V1, W1, F1, Z1 = split(V, W, F, Z); n1 = len(V1); V2, W2, F2, Z2 = split(V1, W1, F1, Z1)
V2 = sculpt(V2, normals(V2, F2), eyes(Z2, F2, V2)); N2 = normals(V2, F2)
S1, NS1 = V2[:n1], N2[:n1]; S0, NS0 = V2[:n0], N2[:n0]   # both levels stand on the finest surface and take its normals
# ---------- rays ----------
solid = Z1 != 1; TA, TB, TC = (S1[F1[solid][:, k]] for k in range(3)); E1, E2 = TB-TA, TC-TA
def cast(o, d, tri=(TA, E1, E2)):
    A, e1, e2 = tri; p = np.cross(d, e2); det = np.einsum('ij,ij->i', e1, p); ok = np.abs(det) > 1e-9; inv = np.where(ok, 1/np.where(ok, det, 1), 0); s = o-A; u = np.einsum('ij,ij->i', s, p)*inv; q = np.cross(s, e1); v = (q@d)*inv; t = np.einsum('ij,ij->i', e2, q)*inv
    h = ok & (u >= -1e-6) & (v >= -1e-6) & (u+v <= 1+1e-6) & (t > 1e-4); return t[h].min() if h.any() else None
coatv = np.unique(F1[solid])
def near(p, pool=coatv): return pool[np.argmin(((S1[pool]-p)**2).sum(1))]
# how much sky each point sees
low = Z != 1; LA = S0[F[low][:, 0]]; L1_, L2_ = S0[F[low][:, 1]]-LA, S0[F[low][:, 2]]-LA
def sky(P, N):
    out = np.ones(len(P)); D = unit(rng.normal(size=(36, 3)))
    for i in range(len(P)):
        c = unit(N[i]+D*.98); hit = 0; o = P[i]+N[i]*.25
        p = np.cross(c[:, None, :], L2_[None]); det = (L1_[None]*p).sum(2); inv = 1/np.where(np.abs(det) < 1e-9, 1e9, det); s = (o-LA)[None]; u = (s*p).sum(2)*inv; q = np.cross(s, L1_[None]); v = np.einsum('ij,kj->ik', c, q[0])*inv; t = (L2_*q[0]).sum(1)[None]*inv
        hit = ((u > 0) & (v > 0) & (u+v < 1) & (t > 1e-3) & (t < 16)).any(1).mean(); out[i] = 1-hit
    return out
O1 = sky(S1, NS1)
def zone(P, N, O, z):
    x, y, h = np.abs(P[:, 0]), P[:, 1], P[:, 2]; nz = N[:, 2]
    dark = 1-ss(9, 16, h); dark = np.maximum(dark, .75*ss(-33.2, -34.4, y)); dark = np.maximum(dark, .8*(1-ss(.25, .8, x))*ss(.6, .9, nz)*ss(-14, -11, y)); dark = np.maximum(dark, .55*ss(46.6, 48, h))
    light = ss(-.25, -.85, nz)*ss(17, 21, h)*ss(-19, -14, y); light = np.maximum(light, .8*ss(-30.6, -32.4, y)*(1-ss(-33.4, -34.2, y))); light = np.maximum(light, .5*np.exp(-((y-6.5)**2+(h-24.5)**2)/7)); light = np.maximum(light, .6*np.exp(-((y+29.4)**2+(h-41.3)**2)/2.2))
    return np.stack([dark, light, O, np.full(len(P), z/8.)], 1)
def flow(P):    # where the fur is read: along the body, down the legs
    leg = 1-ss(17, 23, P[:, 2]); a = np.stack([P[:, 1]+.35*P[:, 2], P[:, 2]-np.abs(P[:, 0])], 1); b = np.stack([P[:, 2], P[:, 1]+P[:, 0]*.9], 1); hind = P[:, 1] > 0; b += np.where(hind[:, None], [[0., 4.5]], [[-27., 31.5]]);   # the two readings agree where the leg begins
    return (a*(1-leg[:, None])+b*leg[:, None])/12.
class Mesh:
    def __init__(s): s.P, s.N, s.U, s.Q, s.W, s.I = [], [], [], [], [], []; s.n = 0
    def add(s, P, N, U, Q, W, I): s.P.append(P); s.N.append(N); s.U.append(U); s.Q.append(Q); s.W.append(W); s.I.append(np.asarray(I).reshape(-1, 3)+s.n); s.n += len(P)
    def grid(s, P, U, W, Q=None, N=None, flip=False):   # P[a][b] points
        a, b = P.shape[:2]; I = []
        for i in range(a-1):
            for j in range(b-1): q = i*b+j; I += [[q, q+1, q+b], [q+1, q+b+1, q+b]] if not flip else [[q, q+b, q+1], [q+1, q+b, q+b+1]]
        P2 = P.reshape(-1, 3); I = np.array(I); n_ = normals(P2, I) if N is None else N.reshape(-1, 3); s.add(P2, n_, U.reshape(-1, 2), np.ones((len(P2), 4)) if Q is None else Q.reshape(-1, 4), W.reshape(-1, NB), I)
def body(P, N, O, W, F, Z):
    m = Mesh()
    for z in (0, 5, 1, 2, 3, 4):
        f = F[Z == z]; k = np.unique(f); r = np.full(len(P), -1); r[k] = np.arange(len(k)); q = zone(P[k], N[k], O[k], z); m.add(P[k].copy(), N[k], flow(P[k]), q, W[k], r[f])
    return m
tail = lambda P: (P[:, 1] > 15)
def slim(P):   # the solid tail becomes the core under the hair
    P = P.copy(); return P
hv = np.zeros(len(S1), bool); hv[F1[Z1 == 1].ravel()] = True; tv = hv & (S1[:, 1] > 15.4)
# centre line of the tail
tb = S1[tv]; path = []
for h in np.arange(32.6, 15.5, -1.4):
    b = tb[np.abs(tb[:, 2]-h) < 1.3]
    if h > 30: b = b[b[:, 1] > 17.2]
    if len(b): path.append([0, b[:, 1].mean(), h])
path = np.array([[0, 16.6, 33.0]]+path); print('tail path', np.round(path[:, 1:], 1).tolist())
for P in (S1, S0):
    m = np.zeros(len(P), bool); m[(F1 if P is S1 else F)[(Z1 if P is S1 else Z) == 1].ravel()] = True; m &= P[:, 1] > 17
    for i in np.where(m)[0]: c = path[np.argmin(np.abs(path[:, 2]-P[i, 2]))]; P[i] = c+(P[i]-c)*.62
hi, lo = body(S1, NS1, O1, W1, F1, Z1), body(S0, NS0, O1[:n0], W, F, Z)
# ---------- mane, forelock, tail ----------
hair = Mesh(); mv = np.where(hv & (S1[:, 1] < 0))[0]; tvi = np.where(tv)[0]; ALL = np.unique(F1)
def wt(p, pool): d = ((S1[pool]-p)**2).sum(1); k = pool[np.argsort(d)[:4]]; q = 1/(np.sort(d)[:4]+.3); return (W1[k]*q[:, None]).sum(0)/q.sum()
def card(C, side, w, pool, cell, out, shade):   # C: centre line, side: across, out: which way it looks
    k = len(C); t = np.linspace(0, 1, k); wd = w*(.75+.25*np.sin(t*np.pi))*np.where(t > .75, 1-(t-.75)*.9, 1); P = np.stack([C-side*wd[:, None]/2, C+side*wd[:, None]/2], 1); u0 = cell*.25
    U = np.stack([np.stack([np.full(k, u0+.01), 1-t], 1), np.stack([np.full(k, u0+.24), 1-t], 1)], 1); We = np.stack([wt(c, pool) for c in C]); We = np.stack([We, We], 1); Q = np.zeros((k, 2, 4)); Q[..., 0] = t[:, None]; Q[..., 1] = shade; Q[..., 2] = 1; Q[..., 3] = 1/8
    N = np.repeat(unit(out)[:, None, :], 2, 1); hair.grid(P, U, We, Q, N)
crest = np.array([[-27.4, 45.6], [-24.4, 45.3], [-21.8, 43.9], [-17.6, 41.0], [-14.8, 39.2], [-12.2, 37.4]]); cl = np.r_[0, np.cumsum(np.hypot(*np.diff(crest, axis=0).T))]
def oncrest(t): d = t*cl[-1]; return np.array([np.interp(d, cl, crest[:, 0]), np.interp(d, cl, crest[:, 1])])
for lay, (sgn, cnt, L0, w) in enumerate([(1, 17, 9.2, 2.5), (1, 15, 7.4, 2.4), (-1, 14, 4.6, 2.3)]):
    for i in range(cnt):
        t = (i+rng.uniform(.2, .8))/cnt; y, z = oncrest(t); L = L0*rng.uniform(.82, 1.12)*(1-.3*t if t > .5 else .75+.5*t); C, OUT = [], []; drift = rng.uniform(-.2, 1.6)
        for q in np.linspace(0, 1, 6):
            zz = z-.05-L*q*(.35+.65*q); yy = y+drift*q; h = cast(np.array([sgn*30., yy, min(zz, z-.9)]), np.array([-sgn*1., 0, 0])); x = 30-h if h is not None else 1.; C.append([sgn*(max(.12, (x+.28+.22*(1-lay%2))*ss(0, .3, q)+.1)), yy, zz+.35*(1-q)]); OUT.append([sgn, 0, .75-.45*q])
        C = np.array(C); card(C, np.array([0, 1., -.12]), w*rng.uniform(.9, 1.15), ALL, i % 4, np.array(OUT), rng.uniform(.8, 1.1))
for i in range(5):
    a = (i-2)*.42; C = np.array([[a*.5, -26.6, 45.9], [a*.9, -28.2, 45.7], [a*1.2, -29.7, 44.5], [a*1.3, -30.6, 42.8], [a*1.2, -31.3+abs(a)*.3, 41.2]]); card(C, unit(np.array([1., .1, .15*a])), 1.5, ALL, i % 4, np.array([[a, -1, .6]]*5), .95)
ext = path.copy(); ys = path[-1, 1]; ext = np.vstack([ext, [[0, ys+.3, 13.5], [0, ys+.2, 11], [0, ys, 8.5]]])
def ontail(z): o = np.argsort(ext[:, 2]); return np.array([0, np.interp(z, ext[o, 2], ext[o, 1]), z])
for lay, (z0, cnt, L, r) in enumerate([(32.6, 9, 12, .75), (30, 10, 15, 1.0), (26, 10, 15, .95), (21, 9, 12.5, .7)]):
    for i in range(cnt):
        a = (i+rng.uniform(0, .6))/cnt*2*np.pi; dr = np.array([np.cos(a), np.sin(a), 0]); C, OUT = [], []; l = L*rng.uniform(.85, 1.1)
        for q in np.linspace(0, 1, 7):
            z = z0-l*q; c = ontail(max(z, 8.6)); c[2] = max(z, 6.5); C.append(c+dr*r*(.45+1.1*np.sin(min(1, q*1.4)*np.pi*.5)-.5*q*q)); OUT.append(dr+np.array([0, 0, .35]))
        card(np.array(C), unit(np.array([-dr[1], dr[0], 0])), 1.9*rng.uniform(.85, 1.15), tvi, i % 4, np.array(OUT), rng.uniform(.8, 1.1))
# ---------- harness ----------
tack = Mesh()
def skin(p, out, off):   # the point of the skin under p, looking from outside
    o = p+out*25; h = cast(o, -out); return o-out*h+out*off if h is not None else p
def under(p): return wt(p, coatv)
def lay(fn, na, nb, uv, off, W=None):
    P = np.zeros((na, nb, 3)); U = np.zeros((na, nb, 2)); We = np.zeros((na, nb, NB))
    for i in range(na):
        for j in range(nb): a, b = i/(na-1), j/(nb-1); c, o = fn(a, b); P[i, j] = skin(np.array(c, float), unit(np.array(o, float)), off(a, b) if callable(off) else off); U[i, j] = uv(a, b); We[i, j] = under(P[i, j])
    return P, U, We
def put(fn, na, nb, uv, off, flip=False): P, U, We = lay(fn, na, nb, uv, off); tack.grid(P, U, We, flip=flip)
rnd = lambda f, y, z: (lambda a, b: ((0, y(b) if callable(y) else y, z), (np.sin(f(a)), 0, np.cos(f(a)))))
# felt cloth over the back
fall = 1.62
put(lambda a, b: ((0, -8.6+13.6*b+.6*abs(a-.5)*2, 28.4), (np.sin((a*2-1)*fall), 0, np.cos((a*2-1)*fall))), 25, 13, lambda a, b: (b, .5+.5*a), .28)
# two long cushions with an arch in front and behind
def pad(a, b):
    s = abs(a*2-1); edge = (1-ss(.86, 1, s))*ss(0, .1, b)*(1-ss(.9, 1, b)); return .34+edge*(.35+.75*ss(.02, .3, s)+.8*np.exp(-((b-.07)/.09)**2)+1.1*np.exp(-((b-.93)/.08)**2))
put(lambda a, b: ((0, -6.8+9.4*b, 29), (np.sin((a*2-1)*.98), 0, np.cos((a*2-1)*.98))), 17, 15, lambda a, b: (.02+.44*b, .03+.2*a), pad)
STRAP = lambda k: (lambda a, b: (a*k, .29+.17*b))
put(lambda a, b: ((0, -5.8+1.1*b, 27.5), (np.sin(a*2*np.pi), 0, np.cos(a*2*np.pi))), 29, 3, STRAP(5), lambda a, b: .42 if abs(a-.5) < .28 else .36)
def round_front(a, b): t = (a-.5)*2*1.62; return (0, -9.5, 28.8-.9*np.cos(t)+1.1*b), (np.sin(t), -np.cos(t), 0)
def round_back(a, b): t = (a-.5)*2*1.75; return (0, 6, 31.6-1.6*np.cos(t)+.9*b), (np.sin(t), np.cos(t), 0)
put(round_front, 25, 3, STRAP(4), .3); put(round_back, 25, 3, STRAP(4), .26, True)
# bridle: rings and straps
ax = unit(np.array([0, -.62, -.785])); up = np.array([0, -.785, .62])
def ring(y, z, w, k, n=17, ax=ax, up=up):
    c0 = np.array([0, y, z]); put(lambda a, b: (c0+ax*w*(b-.5), np.array([1., 0, 0])*np.sin(a*2*np.pi)+up*np.cos(a*2*np.pi)), n, 3, STRAP(k), .16)
ring(-31.6, 38.0, .75, 2)
bx = unit(np.array([0, .25, -1.])); ring(-27.2, 43.2, .7, 2, 17, unit(np.array([0, -.9, -.45])), unit(np.array([0, -.45, .9])))
def side(pts, w, k, n=9):
    pts = np.array(pts, float); l = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]
    for sgn in (1, -1):
        def fn(a, b):
            d = a*l[-1]; y, z = np.interp(d, l, pts[:, 0]), np.interp(d, l, pts[:, 1]); y2, z2 = np.interp(d+.1, l, pts[:, 0]), np.interp(d+.1, l, pts[:, 1]); y1, z1 = np.interp(d-.1, l, pts[:, 0]), np.interp(d-.1, l, pts[:, 1]); t = unit(np.array([y2-y1, z2-z1])); return (0, y-t[1]*w*(b-.5), z+t[0]*w*(b-.5)), (sgn, 0, 0)
        put(fn, n, 3, STRAP(k), .15, sgn < 0)
side([[-26.4, 44.4], [-27.6, 41.2], [-29.6, 38.6], [-32.4, 35.9]], .6, 2)
def disc(p, out, r, rise=.22):
    out = unit(np.array(out, float)); c = skin(np.array(p, float), out, .3); a = unit(np.cross(out, [0, .13, 1.])); b = np.cross(out, a); We = under(c); P, U = [c+out*rise], [[.75, .125]]
    for rr, h in ((.55, rise*.95), (1, 0)):
        for i in range(14): t = i/14*2*np.pi; P.append(c+(a*np.cos(t)+b*np.sin(t))*r*rr+out*h); U.append([.75+.19*np.cos(t)*rr, .125+.095*np.sin(t)*rr])
    I = []
    for i in range(14): j = (i+1) % 14; I += [[0, 1+i, 1+j], [1+i, 15+i, 1+j], [1+j, 15+i, 15+j]]
    P = np.array(P); tack.add(P, normals(P, np.array(I)), np.array(U), np.ones((29, 4)), np.repeat(We[None], 29, 0), I)
for s in (1, -1):
    disc((0, -9.5, 29.5), (s, -.35, 0), .95); disc((0, -9.5, 28.9), (s*.55, -1, 0), .8); disc((0, 7, 31.6), (s, .3, 0), .9); disc((0, -32.3, 36.1), (s, 0, 0), .55, .15); disc((0, -28.4, 42.9), (s, -.1, 0), .45, .12); disc((0, -31.7, 37.7), (s, 0, 0), .4, .1)
disc((0, -9.5, 28.4), (0, -1, 0), 1.0); disc((0, -29.2, 43.0), (0, -.8, .6), .62)
# reins: from the bit to the withers, hanging a little
for s in (1, -1):
    A = skin(np.array([0, -32.2, 35.8]), np.array([s*1., 0, 0]), .3); B = np.array([s*.9, -8.2, 37.1]); wa, wb = under(A), under(B); P = np.zeros((13, 2, 3)); U = np.zeros((13, 2, 2)); We = np.zeros((13, 2, NB))
    for i in range(13):
        t = i/12; c = A*(1-t)+B*t; c[2] -= 2.6*np.sin(t*np.pi)*(1-.3*t); c[0] += s*2.6*np.sin(t*np.pi)**.8
        for j in (0, 1): P[i, j] = c+np.array([0, 0, .42*(j-.5)]); U[i, j] = [t*4, .3+.16*j]; We[i, j] = wa*(1-t)+wb*t
    tack.grid(P, U, We, flip=s < 0)
# ---------- write ----------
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
def write(m, name):
    P, N, U, Q, W, I = (np.concatenate(x) for x in (m.P, m.N, m.U, m.Q, m.W, m.I)); k = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, k, 1); w = w/w.sum(1, keepdims=True); wq = np.round(w*255).astype(int); wq[:, 0] += 255-wq.sum(1)
    n8 = np.zeros((len(P), 4), 'i1'); n8[:, :3] = np.round(unit(N)*127); print(name, len(P), 'points', len(I), 'triangles')
    return {'name': name, 'primitives': [{'attributes': {'POSITION': new((P/1000).astype('f4'), 5126, 'VEC3', mm=True, target=34962), 'NORMAL': new(n8, 5120, 'VEC3', True, 34962, stride=4), 'TEXCOORD_0': new(U.astype('f4'), 5126, 'VEC2', target=34962), '_ZONE': new(np.round(np.clip(Q, 0, 1)*255).astype('u1'), 5121, 'VEC4', True, 34962), 'JOINTS_0': new(k.astype('u1'), 5121, 'VEC4', target=34962), 'WEIGHTS_0': new(wq.astype('u1'), 5121, 'VEC4', True, 34962)}, 'indices': new(I.astype('u2').ravel(), 5123, 'SCALAR', target=34963), 'material': 0}]}
meshes = [write(hi, 'body'), write(lo, 'bodyLo'), write(hair, 'hair'), write(tack, 'tack')]
seen, anim = set(), []
for a in J['animations']:
    nm = a['name'].split('|')[-1]
    if nm in seen: continue
    seen.add(nm); anim.append({'name': nm, 'channels': a['channels'], 'samplers': [{**s, 'input': keep(s['input']), 'output': keep(s['output'])} for s in a['samplers']]})
skins = [{**J['skins'][0], 'inverseBindMatrices': keep(J['skins'][0]['inverseBindMatrices'])}]
nodes = J['nodes']; h = next(i for i, x in enumerate(nodes) if x.get('mesh') is not None); base = nodes[h]; base.update(name='body', mesh=0); par = next(x for x in nodes if h in x.get('children', []))
for i, nm in ((1, 'bodyLo'), (2, 'hair'), (3, 'tack')): nodes.append({**base, 'name': nm, 'mesh': i}); par['children'].append(len(nodes)-1)
while len(out) % 4: out.append(0)
G = {'asset': {'version': '2.0', 'generator': 'tools/look/horse.py', 'copyright': 'Quaternius (CC0), reworked for Volya'}, 'scene': J.get('scene', 0), 'scenes': J['scenes'], 'nodes': nodes, 'meshes': meshes, 'materials': [{'name': 'coat'}], 'skins': skins, 'animations': anim, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(out)}]}
js = json.dumps(G, separators=(',', ':')).encode(); js += b' '*(-len(js) % 4)
open(DST, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(js)+len(out))+struct.pack('<II', len(js), 0x4E4F534A)+js+struct.pack('<II', len(out), 0x004E4942)+bytes(out))
print('bytes', 28+len(js)+len(out), 'clips', [a['name'] for a in anim])
