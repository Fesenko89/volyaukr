"""Draws textures/fur.webp: short hair of a coat (red), locks for mane and tail in four cells, roots at the top (green), soft dapples (blue).
Run: python3 tools/look/fur.py textures/fur.webp"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
rng = np.random.default_rng(3); N = 1024
def noise(c):
    g = rng.random((c, c)); t = np.arange(N)*c/N; i = t.astype(int); f = t-i; f = f*f*(3-2*f); j = (i+1) % c
    return (g[i][:, i]*(1-f)+g[i][:, j]*f)*(1-f)[:, None]+(g[j][:, i]*(1-f)+g[j][:, j]*f)*f[:, None]
im = Image.new('L', (N*3, N*3), 110); d = ImageDraw.Draw(im)
for _ in range(30000):
    x, y = rng.random(2)*N; l = rng.uniform(14, 46); a = rng.normal(0, .16); v = int(np.clip(rng.normal(115, 55), 0, 255)); b = rng.uniform(-3, 3)
    for ox in (0, N, 2*N):
        for oy in (0, N, 2*N): d.line([(x+ox, y+oy), (x+ox+l*.5*np.cos(a), y+oy+l*.5*np.sin(a)+b), (x+ox+l*np.cos(a), y+oy+l*np.sin(a))], fill=v, width=int(rng.integers(1, 4)))
fur = np.asarray(im.filter(ImageFilter.GaussianBlur(.8)))[N:2*N, N:2*N]/255.
lock = Image.new('L', (N, N), 0); d = ImageDraw.Draw(lock); C = N//4
for c in range(4):
    for k in range(230):
        x0 = c*C+C*(.5+rng.uniform(-.4, .4)); L = N*rng.uniform(.5, .99) if k > 60 else N*rng.uniform(.8, .99); w = rng.uniform(-.13, .13)*C; ph = rng.uniform(0, 6.28); am = rng.uniform(2, 12); v = int(rng.uniform(120, 255)); pull = (c*C+C*(.35+.1*(c % 3))-x0)*.35
        p = [(min(c*C+C-4, max(c*C+3, x0+w*t*t+pull*t*t+am*np.sin(ph+t*5)*t)), t*L) for t in np.linspace(0, 1, 16)]
        for a, b, t in zip(p, p[1:], np.linspace(0, 1, 15)): d.line([a, b], fill=v, width=max(1, int(5*(1-t)+1)))
lk = np.asarray(lock)/255.
dap = noise(9)*.5+noise(19)*.35+noise(40)*.15; dap = (dap-dap.min())/(dap.max()-dap.min())
norm = lambda a: np.clip((a-a.mean())/(a.std()*5)+.5, 0, 1)
Image.fromarray((np.stack([norm(fur), lk, norm(dap)], 2)*255).astype('uint8')).resize((512, 512), Image.LANCZOS).save(sys.argv[1], quality=82, method=6)
