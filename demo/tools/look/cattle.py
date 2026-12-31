"""The cattle and the sheep of the steppe, grown from distance fields like the dog (dog.py); the skeletons and the movements come from
Quaternius's low models (CC0). Cattle: the small hornless breed (Herodotus IV.29) with a heavy forehand, a dewlap and a broad wet muzzle.
Sheep: a coat of curls that hangs over thin legs, a bare face with a bowed nose, ears held out, a thick tail.
Run: python3 tools/look/cattle.py cow|sheep OLD.glb models/NAME.glb     (OLD = the file of the same name in commit a910b08 and before)
Inside: thousandths of the file's units, x to the side, y up, z forward. COLOR_0: half of a multiplier for the coat's colour, alpha = how long
the hair is; alpha 0 = no hair and a colour of its own (eyes, hooves, the muzzle)."""
import os, sys
import numpy as np
KIND, SRC, DST = sys.argv[1:4]; SHEEP = KIND == 'sheep'
here = os.path.dirname(os.path.abspath(__file__)); dog = open(os.path.join(here, 'dog.py')).read()
exec(open(os.path.join(here, 'fauna.py')).read().split('def join(L)')[0])
import json, struct
raw = open(SRC, 'rb').read(); exec(dog[dog.index("n = struct.unpack"):dog.index("IN = lambda")])
if SHEEP: IN = OUT = lambda P: np.stack([P[:, 0], -P[:, 1], -P[:, 2]], 1)
else: IN = lambda P: np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1); OUT = lambda P: np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)
exec(dog[dog.index("JN = [J"):dog.index("OP, OW = np.concatenate(OP)")]); OP, OW = np.concatenate(OP), np.concatenate(OW)
_nets = nets
def nets(f, lo, hi, h):   # the field is asked only near the surface
    def g(G):
        if G.ndim != 4: return f(G)
        n = G.shape[:3]; k = 4; c = [np.unique(np.r_[np.arange(0, m, k), m-1]) for m in n]; D = f(G[np.ix_(*c)]); R = [np.minimum(np.searchsorted(c[i], np.arange(n[i]), 'right')-1, len(c[i])-2) for i in range(3)]
        lo_ = np.min([np.abs(D[np.ix_(R[0]+a, R[1]+b, R[2]+e)]) for a, b, e in np.ndindex(2, 2, 2)], 0); r = D[np.ix_(*R)].copy(); sg = [np.sign(D[np.ix_(R[0]+a, R[1]+b, R[2]+e)]) for a, b, e in np.ndindex(2, 2, 2)]; m = (lo_ < 5.5*h)|(np.min(sg, 0) != np.max(sg, 0)); r[m] = f(G[m]); return r
    return _nets(g, lo, hi, h)
sx = lambda P: np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1); I = JN.index
def at(P, o, a):   # into the head's own frame: o the poll, z along the face, y out of the forehead
    q = P-np.array(o, float); c, s = np.cos(a), np.sin(a); return np.stack([q[..., 0], q[..., 1]*c+q[..., 2]*s, -q[..., 1]*s+q[..., 2]*c], -1)
def back(p, o, a): c, s = np.cos(a), np.sin(a); p = np.array(p, float); return np.array([p[0], p[1]*c-p[2]*s, p[1]*s+p[2]*c])+np.array(o, float)
cut = lambda a, b, k: -smin(-a, b, k)      # b taken out of a

# ---------- the ox: the withers at 45, the chest down to the elbow, a level back ----------
OXH, OXA = (0, 49.6, 38.6), .80
def oxbody(P):
    Q = sx(P)
    d = ell(P, (0, 32.6, 3.0), (8.6, 11.0, 17.5)); d = smin(d, ell(P, (0, 31.6, -6), (8.9, 10.2, 13)), 3)                      # barrel
    d = smin(d, ell(Q, (2.6, 34.0, 14.5), (5.6, 10.6, 8.6)), 3); d = smin(d, ell(P, (0, 28.2, 20.0), (5.6, 7.4, 6.6)), 3)          # shoulders, brisket
    d = smin(d, cap(P, (0, 42.6, 15.5), (0, 41.6, -4), 2.6, 2.2), 3.2); d = smin(d, cap(P, (0, 41.4, -4), (0, 42.4, -21), 2.2, 2.6), 3)   # the line of the back
    d = smin(d, ell(Q, (3.6, 35.0, -20.5), (5.0, 8.2, 8.0)), 3); d = smin(d, cap(Q, (5.4, 41.2, -14.0), (3.0, 40.2, -26.4), 1.25, 1.2), 2.2)  # croup: hook and pin bones
    d = smin(d, cap(P, (0, 38.6, 17), (0, 45.8, 36.6), 6.4, 4.1), 3); d = smin(d, cap(P, (0, 31.6, 20), (0, 41.6, 35.4), 5.6, 3.4), 2.6)    # neck
    d = smin(d, ell(P, (0, 45.6, 27), (2.2, 2.2, 8), -.30), 2.4)
    fold = ell(P, (0, 29.0, 26.4), (1.7, 5.0, 8.6), -.92); fold = smin(fold, cap(P, (0, 20.9, 13), (0, 22.4, 23.6), 1.4, 1.9), 1.8); d = smin(d, fold, 2.4)  # dewlap
    d = cut(d, ell(Q, (9.8, 33.6, 7.6), (2.6, 7.4, 2.6)), 3.0); d = cut(d, ell(Q, (9.8, 35.8, -14.4), (2.9, 4.2, 3.2)), 3.2)       # behind the shoulder, the hungry hollow
    # forelegs
    d = smin(d, chain(Q, [(5.0, 38, 15.2), (6.4, 28.6, 20.6)], [3.0, 3.4]), 2.2); d = smin(d, chain(Q, [(6.4, 28.6, 20.6), (6.5, 24.2, 16.6)], [3.3, 2.9]), 2.0)
    d = smin(d, chain(Q, [(6.5, 24.4, 17.4), (6.6, 19.0, 19.6), (6.7, 14.4, 20.4)], [3.3, 2.35, 1.95], .5), 1.6); d = smin(d, ell(Q, (6.7, 13.9, 20.7), (1.95, 2.3, 1.9)), .8)
    d = smin(d, chain(Q, [(6.7, 13.0, 20.3), (6.8, 9.0, 20.0), (6.8, 5.2, 19.8)], [1.55, 1.28, 1.42], .4), .7); d = smin(d, ell(Q, (6.8, 4.9, 19.5), (1.65, 1.55, 1.75)), .6)
    # hind legs: a flat thigh, the hock with its point
    d = smin(d, ell(Q, (5.2, 28.6, -20.2), (3.9, 9.4, 6.6), -.18), 2.4); d = smin(d, chain(Q, [(6.0, 29.0, -14.6), (6.6, 23.6, -18.6)], [3.4, 2.9]), 2.0)
    d = smin(d, chain(Q, [(6.0, 25.4, -21.6), (6.6, 20.4, -25.6), (6.8, 16.8, -28.0)], [3.5, 2.3, 1.75], .6), 1.6); d = smin(d, chain(Q, [(6.6, 21.8, -26.6), (6.8, 18.6, -29.6)], [.85, 1.0]), .9)
    d = smin(d, ell(Q, (6.8, 16.0, -28.0), (1.7, 2.6, 1.9)), .8); d = smin(d, chain(Q, [(6.8, 15.0, -28.0), (6.9, 9.4, -27.0), (6.9, 5.2, -26.2)], [1.6, 1.32, 1.45], .4), .7); d = smin(d, ell(Q, (6.9, 4.9, -26.5), (1.65, 1.55, 1.75)), .6)
    for x, z in ((6.8, 20.6), (6.9, -25.4)):   # the pastern and two claws
        d = smin(d, cap(Q, (x, 4.8, z-.7), (x, 2.9, z+.4), 1.5, 1.7), .6)
        for s in (-1, 1): d = smin(d, cut(cap(Q, (x+s*.95, 1.95, z-.5), (x+s*.70, 1.10, z+1.7), 1.45, 1.20), P[..., 1]-.35, .08), .10); d = smin(d, ell(Q, (x+s*.75, 4.0, z-2.4), (.42, .55, .42)), .2)
    t = chain(P, [(0, 42.6, -25.6), (0, 41.6, -28.6), (0, 34.6, -30.4), (0, 24.6, -31.0)], [1.5, 1.15, .98, .92], .8); t = smin(t, ell(P, (0, 20.4, -31.0), (1.5, 5.0, 1.5)), .8)
    return smin(d, t, 1.2)
def oxhead(P):
    H = at(P, OXH, OXA); Q = sx(H); y, z = H[..., 1], H[..., 2]
    d = ell(Q, (1.2, -2.7, 2.6), (3.0, 3.4, 4.4)); d = smin(d, ell(P*0+H, (0, -.2, .3), (2.5, 1.5, 2.1)), 1.2)                     # brow and the poll
    d = smin(d, cap(H, (0, -2.0, 5), (0, -2.7, 14.2), 2.55, 2.0), 1.8); d = smin(d, ell(Q, (1.7, -5.0, 5.0), (1.9, 3.5, 4.4)), 1.4)     # the bridge, round cheeks
    d = smin(d, cap(Q, (1.5, -6.6, 6.6), (.8, -5.0, 14.2), 1.05, 1.05), 1.4)                                                # the lower jaw
    m = ell(Q, (1.35, -2.35, 15.9), (2.0, 1.75, 2.15)); m = smin(m, ell(Q, (1.3, -3.6, 15.6), (1.75, 1.35, 2.1)), .9); m = np.maximum(m, z+.22*(y+2)-17.35) if False else smin(m, ell(H, (0, -2.6, 16.6), (1.7, 1.5, 1.5)), .8); m = smin(m, ell(H, (0, -5.35, 14.9), (1.8, .95, 2.1)), .5); d = smin(d, m, 1.7)    # muzzle, chin
    d = smin(d, cap(Q, (2.7, -.75, 4.6), (3.25, -1.2, 6.6), .85, .7), .8)                                                 # the ridge over the eye
    d = cut(d, ell(Q, (3.85, -2.35, 5.9), (.80, .95, 1.25)), .5); lid = np.maximum(ell(Q, (2.95, -2.35, 5.85), (1.30, 1.16, 1.48)), -ell(Q, (3.95, -2.40, 6.0), (.95, .66, 1.02))); d = smin(d, lid, .30)
    d = cut(d, cap(Q, (1.45, -1.55, 18.1), (2.75, -2.15, 17.2), .62, .40), .40)                                             # nostrils: commas open to the side
    d = cut(d, cap(Q, (0, -4.35, 18.2), (3.1, -4.55, 14.0), .16, .12), .22)                                               # the line of the mouth
    e = np.stack([Q[..., 0]-3.0, y+1.7+.16*(Q[..., 0]-3), z-1.2], -1); u = e[..., 0]                                       # ears: held out, a cup turned forward
    w = 2.05*np.sin(np.clip(u/7.4, 0, 1)*np.pi)**.62+.12; ear = np.maximum(np.sqrt((e[..., 1]/np.maximum(w, .1))**2+((e[..., 2]-.075*e[..., 1]**2*0+.18*np.abs(e[..., 1]))/.66)**2)-1, np.maximum(-u-.8, u-7.5))*.5
    ear = np.maximum(ear, -ell(e, (3.7, 0, .95), (3.0, 1.35, .60))); return smin(d, smin(ear, cap(Q, (2.0, -1.9, 1.0), (4.1, -1.8, 1.2), 1.25, .85), .6), .7)
def ox(P): return smin(oxbody(P), oxhead(P), 1.9)

# ---------- the sheep: the back at 52; the coat is one with the body ----------
SHH, SHA = (0, 64.0, 32.0), .84
def shbody(P):
    Q = sx(P)
    d = ell(P, (0, 40.5, -2), (13.6, 14.2, 27)); d = smin(d, ell(P, (0, 41, 14), (12.2, 14.4, 12)), 4); d = smin(d, ell(Q, (4.2, 41.5, -19), (9.2, 12.4, 10.6)), 4)
    d = smin(d, cap(P, (0, 45, 16), (0, 56.5, 27.5), 11.4, 7.6), 4); d = smin(d, ell(P, (0, 37, 22), (8.4, 9, 7)), 3)
    d = smin(d, chain(P, [(0, 46, -27), (0, 40, -32), (0, 31, -33.6)], [5.2, 4.8, 3.0], 2), 3)                                # the tail, thick at the root
    d = smin(d, chain(Q, [(8.6, 33, 16), (9.2, 24.6, 18.0)], [5.6, 4.0]), 3); return smin(d, chain(Q, [(8.2, 34, -20), (9.2, 25.4, -23.6)], [7.4, 4.4]), 3)
def shlegs(P):
    Q = sx(P); d = chain(Q, [(9.2, 25, 18.0), (9.3, 17.8, 19.6)], [2.9, 2.2], .5); d = smin(d, ell(Q, (9.3, 17.2, 19.9), (2.2, 2.6, 2.2)), .8); d = smin(d, chain(Q, [(9.3, 16, 19.4), (9.4, 10.5, 19.0), (9.4, 6.0, 18.6)], [1.75, 1.42, 1.62], .4), .7)
    b = chain(Q, [(9.0, 27, -23.4), (9.2, 22.6, -27.0)], [3.3, 2.2], .5); b = smin(b, ell(Q, (9.2, 21.6, -27.6), (1.9, 2.8, 2.1)), .8); b = smin(b, chain(Q, [(9.2, 20, -27.2), (9.3, 12.5, -26.0), (9.3, 6.0, -25.2)], [1.75, 1.42, 1.62], .4), .7); d = np.minimum(d, b)
    for x, z in ((9.4, 19.4), (9.3, -24.4)):
        d = smin(d, cap(Q, (x, 5.6, z-.8), (x, 3.2, z+.4), 1.6, 1.65), .7)
        for s in (-1, 1): d = smin(d, cut(cap(Q, (x+s*1.05, 2.3, z-.6), (x+s*.80, 1.35, z+2.0), 1.65, 1.35), P[..., 1]-.35, .08), .10)
    return d
def shhead(P):
    H = at(P, SHH, SHA); Q = sx(H); y, z = H[..., 1], H[..., 2]
    d = ell(Q, (.9, -4.0, 4.0), (4.0, 4.6, 6.0)); d = smin(d, cap(H, (0, -2.9, 8), (0, -4.2, 18.0), 3.3, 2.15), 2.0); d = smin(d, ell(H, (0, -2.5, 11.6), (1.9, 2.0, 5.0)), 1.6)      # skull, the bowed nose
    d = smin(d, ell(Q, (1.9, -6.8, 7.6), (1.9, 3.4, 4.8)), 1.6); d = smin(d, cap(Q, (1.2, -8.2, 9.6), (.6, -6.6, 17.4), 1.15, 1.0), 1.4); m = ell(H, (0, -4.6, 19.6), (2.35, 2.15, 2.3)); m = smin(m, ell(H, (0, -6.7, 18.9), (1.75, 1.0, 2.0)), .4); d = smin(d, m, 1.1)
    d = smin(d, cap(Q, (2.9, -1.7, 5.8), (3.7, -2.2, 8.4), .95, .8), .9); d = cut(d, ell(Q, (4.6, -3.35, 7.5), (.95, 1.0, 1.35)), .5); lid = np.maximum(ell(Q, (3.5, -3.35, 7.4), (1.45, 1.30, 1.65)), -ell(Q, (4.6, -3.40, 7.55), (1.05, .74, 1.12))); d = smin(d, lid, .32)
    d = cut(d, cap(Q, (.62, -4.0, 22.2), (1.75, -3.3, 20.6), .36, .28), .28); d = cut(d, cap(H, (0, -4.6, 22.4), (0, -5.6, 21.6), .20, .16), .22); d = cut(d, cap(Q, (0, -5.85, 21.6), (1.95, -5.7, 16.8), .17, .12), .22)
    e = np.stack([Q[..., 0]-3.4, y+2.6+.22*(Q[..., 0]-3.4), z-2.0], -1); u = e[..., 0]; w = 1.85*np.sin(np.clip(u/8.4, 0, 1)*np.pi)**.6+.12
    ear = np.maximum(np.sqrt((e[..., 1]/np.maximum(w, .1))**2+((e[..., 2]+.20*np.abs(e[..., 1]))/.62)**2)-1, np.maximum(-u-.8, u-8.5))*.55; ear = np.maximum(ear, -ell(e, (4.2, 0, .85), (3.6, 1.2, .55))); return smin(d, smin(ear, cap(Q, (2.6, -2.9, 1.8), (4.6, -2.8, 2.0), 1.3, .85), .7), .7)
def curls(P, f, seed):
    q = P*f; i = np.floor(q).astype(int); best = np.full(P.shape[:-1], 9.)
    for c in np.ndindex(3, 3, 3):
        j = i+np.array(c)-1; r = np.stack([np.modf(np.abs(np.sin(j[..., 0]*(127.1+k*31)+j[..., 1]*(311.7-k*57)+j[..., 2]*(74.7+k*19)+seed)*43758.5453))[0] for k in range(3)], -1); best = np.minimum(best, np.linalg.norm(q-j-.15-.7*r, axis=-1))
    return best
def wool(P): return shbody(P)
def sheep(P):
    b = shbody(P); H = at(P, SHH, SHA); cap_ = ell(H, (0, -2.4, .8), (4.7, 4.2, 4.4)); b = smin(b, cap_, 2.4)                       # wool up to the brow
    return smin(smin(b, shhead(P), .7), shlegs(P), .8)
F_, HO_, HA_, HLEN = (sheep, SHH, SHA, 22) if SHEEP else (ox, OXH, OXA, 18.6)

def weights(P):
    W = np.zeros((len(P), NB)); s2 = 14. if SHEEP else 8.
    for i in range(0, len(P), 400):
        q = P[i:i+400].copy(); y = q[:, 1]
        if SHEEP: q[:, 0] += np.sign(q[:, 0])*4.0*sm(30, 22, y)          # the old legs stand wider apart
        else: q[:, 0] += np.sign(q[:, 0])*1.0*sm(24, 18, y)
        o = (np.sign(q[:, None, 0]) != np.sign(OP[None, :, 0]))*(y[:, None] < (30 if SHEEP else 24))*60.     # never the other leg
        d2 = ((q[:, None]-OP[None])**2).sum(2)+o; d2 -= d2.min(1, keepdims=True); g = np.exp(-d2/s2); W[i:i+400] = g@OW/g.sum(1, keepdims=True)
    H = at(P, HO_, HA_); h = sm(-1.5, 3.0, H[:, 2]-.0*H[:, 1])*sm(-13 if SHEEP else -10, -8 if SHEEP else -7, H[:, 1]); h = np.maximum(h, (np.abs(P[:, 0]) > (6.2 if SHEEP else 4.4))*(H[:, 2] > -3)*(H[:, 1] > (-9 if SHEEP else -6))*(P[:, 1] > (54 if SHEEP else 44))); K = np.zeros(NB); K[I('Head')] = 1; W = W*(1-h[:, None])+K*h[:, None]
    if not SHEEP:   # the tail along its own length
        t = (P[:, 2] < -28.4)*(np.abs(P[:, 0]) < 2.2)*(P[:, 1] > 14); s = np.clip((43-P[:, 1])/28, 0, 1); B = np.zeros((len(P), NB)); k = np.array([0, .30, .58, .85]); w = np.maximum(0, 1-np.abs(s[:, None]-k)/.29)+1e-6; w /= w.sum(1, keepdims=True)
        for q in range(4): B[:, I('Tail%d' % (q+1))] = w[:, q]
        t = t*sm(-28.4, -29.6, P[:, 2]) if False else t*np.clip((-28.4-P[:, 2])/1.2, 0, 1); leg = (np.abs(P[:, 0]) > 2.0); t = t*(~leg); W = W*(1-t[:, None])+B*t[:, None]
    return W
def ao(P, N): return np.clip(.5+.5*np.mean([F_(P+N*r)/r for r in ((1.4, 4.0, 8.0) if not SHEEP else (2, 5, 10))], 0), .25, 1)
def paint(P, N):
    x = np.abs(P[:, 0]); y, z = P[:, 1], P[:, 2]; H = at(P, HO_, HA_); hy, hz = H[:, 1], H[:, 2]; C = np.ones((len(P), 3)); nn = noise(P, .16, 2); n2 = noise(P, .5, 5); on = (hz > -1)*(y > (44 if SHEEP else 34))*(hy > (-11 if SHEEP else -9))
    o = ao(P, N); shade = (.42 if SHEEP else .60)+(.58 if SHEEP else .40)*o
    if SHEEP:
        wo = sm(2.4, -.4, wool(P)-0)*1.0; cp = ell(H, (0, -2.4, .8), (4.7, 4.2, 4.4)); wo = np.maximum(wo, sm(.7, -.2, cp)); bare = 1-wo; L = np.where(wo > .5, .62+.30*sm(24, 36, y), .10); L = np.where((hz > 5)&on, .07, L)
        M = np.array([.30, .235, .19])*(1+.25*n2[:, None]); C = C*(1+.10*n2[:, None])*(1-wo[:, None]*0); C = C*wo[:, None]+M*(1-wo[:, None])*1.0; C *= 1-.35*(wo*sm(.2, .9, -N[:, 1]))[:, None]*np.array([.7, .95, 1.25])
        nose = on*sm(20.6, 21.6, hz); C = C*(1-.55*nose[:, None]); eye = (4.0, -3.35, 7.5)
        slit = on*np.exp(-((hy+5.78)/.24)**2)*(hz > 16.6); hole = on*np.exp(-(np.minimum(np.hypot(x-1.1, (hy+3.7))/.42, 9))**2)*(hz > 20.4)
    else:
        L = .30+.10*nn; L = np.where(y < 21, .20, L); L = np.where((z < -28.6)*(y < 25.4)*(x < 2.2), 1., L); L = np.where(on, .22, L); L = np.where(on*(hz < 4.4)*(hy > -2.0)*(x < 2.6), .85, L); L = np.where((y < 30)*(z > 12)*(x < 2)*(y > 20), .5, L)
        C *= (1-.42*sm(18, 7, y)-.30*sm(16, 30, z)*sm(36, 26, y)-.24*sm(.3, .9, N[:, 1])*0-.34*on*sm(8, 14, hz)-.25*sm(-2, -24, -np.abs(z-10)*0+0)*0)[:, None]           # dark points: legs, brisket, the face
        C *= 1+.34*(sm(.15, .85, -N[:, 1])*sm(20, 25, y)*(y < 34))[:, None]*np.array([1.05, 1, .88]); C *= 1+.10*nn[:, None]
        ring = on*np.maximum(np.exp(-((hz-14.0)/1.5)**2), sm(-4.4, -4.9, hy)*sm(12, 14, hz))*.8; C = C*(1-ring[:, None])+np.array([2.0, 1.9, 1.7])*.62*ring[:, None]*np.minimum(1, C.mean(1))[:, None]+C*.35*ring[:, None]     # the mealy ring behind the muzzle
        eye = (3.55, -2.38, 5.95); tail = (z < -28.6)*(y < 25.4)*(x < 2.2); C[tail] *= .5
        slit = on*np.exp(-((hy+4.36)/.17)**2)*(hz > 14.4)*(hz < 18.6); hole = on*np.exp(-(np.hypot((x-2.0)*.6, hy+1.8-.4*(2.0-x)*.5)/.55)**2)*(hz > 16.4)
    C = C*shade[:, None]; r = np.hypot(hy-eye[1], (hz-eye[2])*.8); C *= 1-(.72*on*np.exp(-(r/(1.25))**4)*(x > 2.4))[:, None]
    A = np.clip(L*(1+.25*n2), .06, 1); own = np.zeros((len(P), 3)); O = np.zeros(len(P))
    hoof = y < (3.6 if SHEEP else 3.2); own[hoof] = hexc('#2a231d')*(1+.35*n2[hoof, None]); O[hoof] = 1
    if not SHEEP:
        mz = on*sm(15.5, 16.2, hz-.28*np.abs(hy+2.6)+.15*n2)*(hy > -4.5); w = mz > .5; own[w] = (hexc('#2b2422')*(1+.3*n2[w, None]))*shade[w, None]; O[w] = 1
        inear = 0
    for q, k in ((slit, .8), (hole, .93)): C *= (1-k*np.clip(q, 0, 1))[:, None]; own *= (1-k*np.clip(q, 0, 1))[:, None]
    C = np.clip(C*.5, 0, 1); C[O > 0] = np.clip(own[O > 0], 0, 1); A[O > 0] = 0; return C, A
def mesh(h, hh):
    lo, hi = ((-19, .02, -40), (19, 74, 58)) if SHEEP else ((-11.5, .02, -34), (11.5, 53, 59)); V, N, F = nets(F_, lo, hi, h); c = at(V[F].mean(1), HO_, HA_); R = lambda c, m=0.: (c[:, 2] > 1.0+m)&(c[:, 1] > (-10.6 if SHEEP else -8.6)+m*.6)&(c[:, 2] < HLEN+6); W = V[F].mean(1); fore = R(c, 1.8 if SHEEP else 1.6)&(W[:, 1] > (42 if SHEEP else 33)); L = [(V, N, F[~fore])]
    B = np.array([back((sx_, sy, sz), HO_, HA_) for sx_ in (-1, 1) for sy in ((-14, 7) if SHEEP else (-11, 5)) for sz in (-2, HLEN+4)]); wd = 13.0 if SHEEP else 11.0; a, b = B.min(0), B.max(0); a[0], b[0] = -wd, wd
    V2, N2, F2 = nets(F_, a, b, hh); c = at(V2[F2].mean(1), HO_, HA_); W = V2[F2].mean(1); keep = R(c, -1.4 if SHEEP else -.6)&(W[:, 1] > (42 if SHEEP else 33)); ear = 0; L.append((V2, N2, F2[keep])); out = []
    for v, n, f in L:
        u = np.unique(f); r = np.full(len(v), -1); r[u] = np.arange(len(u)); p, q = v[u], n[u]
        C, A = paint(p, q)
        if SHEEP: w = (A > .3); d = curls(p, .30, 3); d2 = curls(p, .62, 8); b_ = 1.9*(.62-d)+.9*(.6-d2); p = p+q*(w*sm(.3, .5, A)*b_)[:, None]; C[w] *= np.clip(1.12-.55*d[w], .5, 1.1)[:, None]
        else: p = p+q*(.10*noise(p, .9, 3))[:, None]
        out.append((p, q, r[f], C, A, weights(p)))
    if SHEEP:   # normals of the curls
        o2 = []
        for p, q, f, C, A, W in out:
            e = np.cross(p[f[:, 1]]-p[f[:, 0]], p[f[:, 2]]-p[f[:, 0]]); n = np.zeros_like(p)
            for k in range(3): np.add.at(n, f[:, k], e)
            n /= np.linalg.norm(n, axis=1, keepdims=True)+1e-9; m = sm(.3, .5, A)[:, None]; n = q*(1-m)+n*m; o2.append((p, n/(np.linalg.norm(n, axis=1, keepdims=True)+1e-9), f, C, A, W))
        out = o2
    e, r = ((3.32, -3.38, 7.5), 1.30) if SHEEP else ((2.80, -2.38, 5.95), 1.16); K = np.zeros(NB); K[I('Head')] = 1
    for s in (-1, 1):
        lk = back((s*1, .05, .35), (0, 0, 0), HA_); v, n, f, c = ball(back((s*e[0], e[1], e[2]), HO_, HA_), r, lk, '#5a3a18' if SHEEP else '#2c170b', pr=.55, ir=.95)
        out.append((v, n, f, c, np.full(len(v), .012), np.tile(K, (len(v), 1))))
    return out
i = dog.index("out = bytearray()"); exec(dog[i:dog.index("def prim(L, mat)")])
def prim(L, nm):
    o = 0; T_ = []
    for q in L: T_.append(q[2]+o); o += len(q[0])
    P, N, C, A, W = (np.concatenate([q[k] for q in L]) for k in (0, 1, 3, 4, 5)); T_ = np.concatenate(T_); k = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, k, 1); w = w/w.sum(1, keepdims=True); wq = np.round(w*255).astype(int); wq[:, 0] += 255-wq.sum(1); n8 = np.zeros((len(P), 4), 'i1'); n8[:, :3] = np.round(OUT(N)*127); print(nm, len(P), 'points', len(T_), 'triangles'); np.savez(DST+'.'+nm+'.npz', P=P, N=N, F=T_, C=C, A=A)
    return {'name': nm, 'primitives': [{'attributes': {'POSITION': new((OUT(P)/1000).astype('f4'), 5126, 'VEC3', mm=True, target=34962), 'NORMAL': new(n8, 5120, 'VEC3', True, 34962, stride=4), 'COLOR_0': new((np.clip(np.c_[C, A], 0, 1)*255+.5).astype('u1'), 5121, 'VEC4', True, 34962), 'JOINTS_0': new(k.astype('u1'), 5121, 'VEC4', target=34962), 'WEIGHTS_0': new(wq.astype('u1'), 5121, 'VEC4', True, 34962)}, 'indices': new(T_.astype('u2').ravel(), 5123, 'SCALAR', target=34963), 'material': 0}]}
if os.environ.get('LOOK'): prim(mesh(*((2.0, .75) if SHEEP else (1.4, .56))), 'look'); sys.exit()   # a quick trial for the eye
meshes = [prim(mesh(*((1.25, .62) if SHEEP else (.95, .46))), 'body'), prim(mesh(*((2.4, 1.15) if SHEEP else (1.75, .86))), 'bodyLo')]
an = {}
for a in J['animations']: an[a['name'].split('|')[-1]] = a
anim = [{'name': k, 'channels': a['channels'], 'samplers': [{**s, 'input': keep(s['input']), 'output': keep(s['output'])} for s in a['samplers']]} for k, a in an.items()]
skins = [{**J['skins'][0], 'inverseBindMatrices': keep(J['skins'][0]['inverseBindMatrices'])}]
while len(out) % 4: out.append(0)
G_ = {'asset': {'version': '2.0', 'generator': 'tools/look/cattle.py', 'copyright': 'skeleton and movements: Quaternius (CC0)'}, 'scene': J.get('scene', 0), 'scenes': J['scenes'], 'nodes': J['nodes'], 'meshes': meshes, 'materials': [{'name': 'hide'}], 'skins': skins, 'animations': anim, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(out)}]}
js = json.dumps(G_, separators=(',', ':')).encode(); js += b' '*(-len(js) % 4)
open(DST, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(js)+len(out))+struct.pack('<II', len(js), 0x4E4F534A)+js+struct.pack('<II', len(out), 0x004E4942)+bytes(out)); print('bytes', 28+len(js)+len(out))
