# Four tongues of burning gas for the particles (js/particles.js): smoke-like curls, folded by their own noise, thin at the edge. 2 x 2 in one picture.
#   python3 tools/fx/flame.py      writes tex/fx/flame.webp
import os
import numpy as np
from PIL import Image
S = 256; rng = np.random.default_rng(20)

def noise(x, y, seed):
    g = np.random.default_rng(seed).random((64, 64)); xi, yi = np.floor(x).astype(int), np.floor(y).astype(int); f, h = x - xi, y - yi
    u, v = f * f * f * (f * (f * 6 - 15) + 10), h * h * h * (h * (h * 6 - 15) + 10); a = lambda i, j: g[(yi + j) % 64, (xi + i) % 64]
    return (a(0, 0) * (1 - u) + a(1, 0) * u) * (1 - v) + (a(0, 1) * (1 - u) + a(1, 1) * u) * v

def fbm(x, y, seed, n=5): return sum(noise(x * 2 ** k, y * 2 ** k, seed + k) * 0.5 ** (k + 1) for k in range(n)) / (1 - 0.5 ** n)

out = np.zeros((2 * S, 2 * S), np.float32); q = (np.arange(S) + 0.5) / S * 2 - 1; X, Y = np.meshgrid(q, q)
for t in range(4):
    s = 100 * t + 7; wx, wy = fbm(X * 1.6 + 9, Y * 1.6 + 9, s) - 0.5, fbm(X * 1.6 + 31, Y * 1.6 + 9, s + 20) - 0.5
    x, y = X + wx * 1.1, Y + wy * 1.1; ridge = 1 - np.abs(2 * fbm(x * 2.2 + 20, y * 2.2 + 20, s + 40) - 1); body = fbm(x * 3 + 5, y * 3 + 5, s + 60)
    r = np.hypot(X + wx * 0.5, Y + wy * 0.5); edge = np.clip(1 - np.hypot(X, Y), 0, 1); d = np.clip(1.15 - r * 1.35, 0, 1) ** 1.3 * (0.25 + 1.1 * np.clip(ridge - 0.45, 0, 1) * 1.8 * body * 1.6) * np.clip(edge * 5, 0, 1)
    out[(t // 2) * S:(t // 2 + 1) * S, (t % 2) * S:(t % 2 + 1) * S] = d / d.max()
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../tex/fx/flame.webp'); Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).convert('RGB').save(p, quality=82); print(os.path.getsize(p) // 1024, 'KB')
