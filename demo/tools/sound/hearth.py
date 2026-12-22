"""A small camp fire out of the recording of a burning house (sfx/loop-fire.mp3): the steady hiss, which sounded like frying,
is taken out by a spectral gate and only the snaps of the wood and a soft low breath of the flame stay.

  python3 -I tools/sound/hearth.py        writes sfx/loop-hearth.mp3 (needs ffmpeg and numpy)"""
import os, subprocess, numpy as np
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/sfx/'; SR = 44100; LEN = 12; PAD = .12; N = 1024; H = N // 4
r = subprocess.run(['ffmpeg', '-v', 'error', '-i', R + 'loop-fire.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
x = np.frombuffer(r.stdout, np.float32)[int(PAD * SR):int((PAD + 12.9) * SR)].astype(float)
w = np.hanning(N + 1)[:N]; F = np.array([np.fft.rfft(x[i:i + N] * w) for i in range(0, len(x) - N, H)]); M = np.abs(F); f = np.fft.rfftfreq(N, 1 / SR)
floor = np.median(M, 0) + 1e-9
hot = (np.log(M / floor + 1e-9)[:, (f > 1200) & (f < 9000)]).mean(1)          # how far a moment stands above the hiss, all bands together
on = np.clip((hot - .6) / .4, 0, 1); keep = np.maximum(on, np.r_[on[1:], 0]); keep = np.maximum(keep, .55 * np.r_[0, keep[:-1]])
g = np.clip((M / floor - 2.2) / 2.5, 0, 1) * keep[:, None]
g[:, f < 300] = 0; snap = F * g * np.where(f > 5000, np.exp(-(f - 5000) / 3500), 1)
def back(S):
    y = np.zeros(len(x)); n = np.zeros(len(x))
    for k, s in enumerate(S): y[k * H:k * H + N] += np.fft.irfft(s, N) * w; n[k * H:k * H + N] += w * w
    return y / np.maximum(n, .1)
y = back(snap); top = np.percentile(np.abs(y[np.abs(y) > 1e-4]), 99.5); y = np.tanh(y / top * .9) * .6
rng = np.random.default_rng(5); q = np.fft.rfft(rng.normal(size=len(x))); fq = np.fft.rfftfreq(len(x), 1 / SR); q *= np.exp(-((np.log2(np.maximum(fq, 1) / 170)) / .9) ** 2); low = np.fft.irfft(q, len(x)); low /= low.std()
t = np.arange(len(x)) / SR; y += .016 * low * (1 + .5 * np.sin(2 * np.pi * t / 12 * 5) + .3 * np.sin(2 * np.pi * t / 12 * 13))
c = int(.5 * SR); L = LEN * SR; o = y[:L].copy(); k = np.linspace(0, 1, c); o[:c] = y[:c] * np.sqrt(k) + y[L:L + c] * np.sqrt(1 - k)          # seamless
o = np.r_[o[-int(PAD * SR):], o, o[:int(.4 * SR)]]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '64k', R + 'loop-hearth.mp3'], input=o.astype(np.float32).tobytes(), check=True)
e = np.sqrt((o[:len(o) // 441 * 441].reshape(-1, 441) ** 2).mean(1)); j = (e[1:] > .05) & (e[:-1] <= .05); print('rms %.4f  quiet floor %.4f  snaps/s %.1f' % (o.std(), np.median(e), j.sum() / (len(o) / SR)))
