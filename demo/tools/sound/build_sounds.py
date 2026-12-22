"""Build the game's recorded sounds from the source packs (needs ffmpeg and numpy).

  python3 -I tools/sound/build_sounds.py <0ad checkout> <free-sfx-library checkout> <folder with the kenney packs> [bank|loops|music]

Writes sfx/bank.mp3 + sfx/bank.json (all one-shots in one file), sfx/loop-*.mp3 (seamless beds) and music/*.mp3.
Sources and licences: CREDITS.txt."""
import sys, os, json, glob, subprocess, numpy as np
AD, LIB, KEN = sys.argv[1:4]; WHAT = sys.argv[4:] or ['bank', 'loops', 'music']
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); SR = 44100
A = AD + '/binaries/data/mods/public/audio/'; L = LIB + '/sounds/lavender-cc0-sounds/'

def ken(name):
    r = glob.glob(f'{KEN}/**/{name}.ogg', recursive=True)
    if not r: raise SystemExit('missing ' + name)
    return r[0]
def load(f, hp=60, ch=1, extra=''):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', f'highpass=f={hp}{extra}', '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True)
    x = np.frombuffer(r.stdout, np.float32).copy()
    if len(x) < 500: raise SystemExit('cannot read ' + f + r.stderr.decode()[:200])
    return x.reshape(-1, ch) if ch > 1 else x
def env(x, ms=5):
    n = int(SR * ms / 1000); m = len(x) // n; return np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(1) + 1e-12), n
def trim(x, thr=0.02, tail=0.02):
    e, n = env(x); on = np.where(e > e.max() * thr)[0]; a = max(0, on[0] * n - int(.004 * SR)); b = min(len(x), on[-1] * n + int(tail * SR)); return x[a:b]
def fade(x, i=.002, o=.03):
    x = x.copy(); a = min(int(i * SR), len(x) // 4); b = min(int(o * SR), len(x) // 2); x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b) ** 1.5; return x
def level(x, db):
    """loudest 50 ms at db, soft limit at 0.95 so the short clicks do not decide the volume"""
    e, _ = env(x, 50 if len(x) > SR * .15 else 10); x = x * (10 ** (db / 20) / e.max()); k = .7; h = np.abs(x) > k
    x[h] = np.sign(x[h]) * (k + (.95 - k) * np.tanh((np.abs(x[h]) - k) / (.95 - k))); return x
def cut(x, a, b): return x[int(a * SR):int(b * SR)]
def write(f, x, rate, ch=1):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, '-map_metadata', '-1', f], input=np.asarray(x, np.float32).tobytes(), check=True)

def bank():
    G = {}
    def add(g, files, db, hp=60, mx=9, fo=.03, sl=None):
        for f in files:
            x = load(f, hp)
            if sl: x = cut(x, *sl)
            G.setdefault(g, []).append(fade(level(trim(x)[:int(mx * SR)], db), o=fo))
    n = lambda p, ids, w=2: [f'{A}{p}{i:0{w}d}.ogg' for i in ids]
    add('swing', [f'{L}Micro Pack - Organic Wooshes/Swish {i}.wav' for i in range(1, 7)], -17, 90, .5, .08)
    add('clash', [f'{A}attack/weapon/swordhit_{i}.ogg' for i in ('10', '11', '12', '13', '14', '16', '17', '18a')], -16, 150, .9, .25)
    add('flesh', n('attack/impact/fleshimp_', (10, 11, 12)) + n('attack/impact/fleshstab_', (1, 2)), -13, 45, .5, .1)
    add('punch', [ken(f'impact_punch_heavy_00{i}') for i in range(4)], -13, 45, .4, .1)
    add('thud', [ken(f'impact_soft_heavy_00{i}') for i in range(4)], -14, 40, .5, .1)
    add('shield', n('attack/impact/shield_wood_', (1, 3, 5, 7, 10, 16)), -14, 70, .4, .08)
    add('shieldm', n('attack/impact/shield_metal_', (1, 4, 7, 12)), -18, 150, .6, .2)
    add('draw', n('attack/weapon/bow_attack_', (2, 5, 9)), -24, 160, 1.1, .1, (0, 1.12))
    add('bow', n('attack/weapon/bow_attack_', (1, 3, 4, 7, 8)), -15, 70, .6, .15, (1.12, 1.9))
    add('fly', n('attack/weapon/arrowfly_', (4, 6, 7, 8)), -20, 260, .5, .15)
    add('arrow', n('attack/impact/arrow_', (1, 2, 4, 5)), -16, 80, .6, .2)
    add('adirt', n('attack/impact/arrow_dirt_', (1, 3, 5, 6)), -20, 70, .35, .1)
    add('awood', n('attack/impact/arrow_wood_', (1, 3, 4, 5)), -16, 80, .8, .25)
    # hooves: single beats cut out of the recorded gallops, the best separated ones
    beats = []
    for f in n('actor/mounted/movement/mstep', range(110, 116), 3):
        x = load(f, 45); e, k = env(x, 10); last = -99
        for i in range(2, len(e) - 14):
            if e[i] == e[max(0, i - 7):i + 8].max() and e[i] > e.max() * .3 and i - last > 9:
                last = i; s = max(0, (i - 2) * k); seg = x[s:s + int(.17 * SR)]; beats.append((e[i] / (e[i + 9:i + 13].mean() + 1e-6), seg))
    beats.sort(key=lambda b: -b[0]); print('hoof beats', len(beats)); G['hoof'] = [fade(level(b, -16), o=.06) for _, b in beats[:10]]
    for g, hp, db in (('grass', 90, -25), ('sand', 90, -25), ('wood', 70, -21)):
        add('st_' + g, [f'{A}actor/singlesteps/fs_{g}{i}.ogg' for i in range(1, 5 if g == 'wood' else 8)], db, hp, .42, .1)
    add('splash', [f'{L}40-cc0-water-splash-slime-sfx/splash_{i:02d}.ogg' for i in (2, 3, 8, 11, 13)], -20, 80, .9, .2)
    F = 'actor/fauna/animal/'
    add('neigh', n(F + 'horse_attack', (1, 2, 3), 1) + n(F + 'horse_death', (1,), 1), -17, 180, 1.7, .15)
    add('snort', n(F + 'horse_idle', (1, 2, 3), 1) + n(F + 'horse_select', (1,), 1), -21, 180, 1.6, .15)
    add('cow', n(F + 'cattle_', (2, 4, 5, 6, 7)), -20, 60, 2.8, .2)
    add('sheep', n(F + 'sheep_', (10, 11)) + n('actor/fauna/death/goat_', (13, 14, 15)), -22, 120, 1.7, .15)
    add('grunt', n('actor/human/death/male_death_', (30, 31, 32, 5, 16, 28)), -19, 90, .8, .12)
    add('death', n('actor/human/death/male_death_', (11, 12, 19, 25, 27, 35, 36, 60)), -18, 90, 1.5, .2)
    add('ignite', n('attack/fire/sp_', (11, 13)), -19, 60, 1.7, 1.0)
    add('horn', [A + 'interface/alarm/alarmattackplayer_1.ogg'], -16, 60, 4.4, .5)
    add('thunder', n('ambient/weather/thunder_', (10, 11)), -13, 30, 9, 2.5)
    add('gust', [A + 'ambient/weather/windgust_11.ogg'], -21, 90, 5, 1.2)
    add('smith', [f'{L}100-CC0-wood-metal-SFX/hammer_0{i}.ogg' for i in range(1, 5)], -18, 120, .5, .12)
    add('chop', [f'{L}100-CC0-wood-metal-SFX/wood_hammer_0{i}.ogg' for i in (1, 2)] + [ken('chop')], -18, 70, .5, .1)
    add('creak', [ken(f'creak_{i}') for i in (1, 2, 3)], -24, 90, 1.5, .1)
    add('unsheathe', [ken(f'draw_knife_{i}') for i in (1, 2, 3)], -21, 150, .9, .1)
    add('leather', [ken(f'cloth_{i}') for i in (1, 2, 3)], -24, 90, .6, .1)
    out = [np.zeros(int(.2 * SR), np.float32)]; click = np.zeros(int(.3 * SR), np.float32); click[:40] = .95; out.append(click); t = .5; M = {}   # the click at 0.2 s tells the game how far the decoder shifted the file
    for g, cl in G.items():
        M[g] = []
        for x in cl: out += [x.astype(np.float32), np.zeros(int(.08 * SR), np.float32)]; M[g].append([round(t, 4), round(len(x) / SR, 3)]); t += (len(x) + int(.08 * SR)) / SR
    write(ROOT + '/sfx/bank.mp3', np.concatenate(out), '96k'); json.dump({'click': .2, 'clips': M}, open(ROOT + '/sfx/bank.json', 'w'), separators=(',', ':'))
    print({g: len(c) for g, c in M.items()}, round(t, 1), 's')

def loops():
    def seam(x, sec, xf=1.5):
        """a period of `sec` whose end flows into its start; 0.25 s of the period again on both sides for the decoder's padding"""
        N = int(sec * SR); X = int(xf * SR); y = x[:N].copy(); w = np.linspace(0, 1, X); y[:X] = x[:X] * np.sqrt(w) + x[N:N + X] * np.sqrt(1 - w); p = int(.25 * SR); return np.concatenate([y[-p:], y, y[:p]])
    def calm(x, amt=.7):
        """even out slow swells so a loop has no audible landmark"""
        e, n = env(x, 400); e = np.convolve(np.pad(e, 2, 'edge'), np.ones(5) / 5, 'valid'); g = (np.median(e) / e) ** amt; return x[:len(e) * n] * np.interp(np.arange(len(e) * n), (np.arange(len(e)) + .5) * n, g)
    W = A + 'ambient/'; J = {}
    J['wind'] = (calm(cut(load(W + 'weather/wind_11.ogg', 50), 60, 90)), 26, -20)
    J['birds'] = (load(W + 'dayscape/day_temperate_11.ogg', 700), 21.5, -20)
    J['river'] = (calm(load(W + 'water/river_med_21.ogg', 80)), 22, -20)
    J['rain'] = (calm(cut(load(W + 'weather/rain_12.ogg', 80), 40, 62)), 19, -20)
    J['fire'] = (np.concatenate([fade(load(A + f'attack/fire/c_{i}.ogg', 60), .0, .0001) for i in (12, 14, 16)]), 13, -20)
    for k, (x, sec, db) in J.items():
        sec = min(sec, len(x) / SR - 1.6); y = seam(x, sec); y = y * (10 ** (db / 20) / np.sqrt((y ** 2).mean())); pk = np.abs(y).max(); y = np.tanh(y * 1.05) * .97 if pk > .9 else y
        write(f'{ROOT}/sfx/loop-{k}.mp3', y, '64k'); print(k, round(sec, 3), 'peak', round(float(pk), 2))
def music():
    for k, f, a, b in (('steppe', 'Harsh_Lands_Rugged_People', 0, 0), ('dusk', 'Land_Between_Rivers', 0, 0), ('stealth', 'Calm_Before_the_Storm', 0, 0), ('battle', 'Taiko_1', 0, 0)):
        x = load(f'{A}music/{f}.ogg', 30, 2); m = np.sqrt((x ** 2).mean()); x = x * (10 ** (-19 / 20) / m); x = np.where(np.abs(x) > .75, np.sign(x) * (.75 + .2 * np.tanh((np.abs(x) - .75) / .2)), x)
        write(f'{ROOT}/music/{k}.mp3', x, '96k', 2); print(k, round(len(x) / SR, 1), 's')
for w in WHAT: {'bank': bank, 'loops': loops, 'music': music}[w]()
