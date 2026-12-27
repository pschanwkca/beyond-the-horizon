# python3 pack.py <folder with base.raw detail.raw s.raw> <game folder>: noise and smoke as pictures the game loads
import numpy as np, os, sys
from PIL import Image
D, G = sys.argv[1], sys.argv[2] + '/tex/cloud'; os.makedirs(G, exist_ok=True)
def slices(f, n, cols):
    a = np.fromfile(f'{D}/{f}', np.uint8).reshape(n, n, n).astype(float); lo, hi = np.percentile(a, [.5, 99.5]); a = np.clip((a - lo) / (hi - lo) * 255, 0, 255).astype(np.uint8); o = np.zeros((n * (n // cols), n * cols), np.uint8)
    for k in range(n): o[(k // cols) * n:(k // cols) * n + n, (k % cols) * n:(k % cols) * n + n] = a[k]
    return Image.fromarray(o)
if os.path.exists(D + '/base.raw'): slices('base.raw', 128, 16).save(G + '/base.webp', quality=82, method=6); slices('detail.raw', 64, 8).save(G + '/detail.webp', quality=86, method=6)
a = np.fromfile(D + '/s.raw', np.uint8).reshape(4, 512, 512, 7)
def atlas(ch):
    o = np.zeros((1024, 1024, len(ch)), np.uint8)
    for q in range(4): o[(q // 2) * 512:(q // 2) * 512 + 512, (q % 2) * 512:(q % 2) * 512 + 512] = a[q][..., ch]
    return o
# colour runs on under the parts that are not there, so no edge ever shows; how much is there goes in a picture of its own (an alpha channel does not survive every browser)
import cv2
for q in range(4):
    w = (a[q][..., 6] > 6).astype(np.float32)
    for c in range(6): v = a[q][..., c].astype(np.float32); m, k = v * w, w.copy(); f = v.copy(); done = w > 0
    fl = a[q].astype(np.float32)
    for s_ in (3, 8, 20, 60):
        k = cv2.GaussianBlur(w, (0, 0), s_)
        for c in range(6): b = cv2.GaussianBlur(a[q][..., c] * w, (0, 0), s_) / np.maximum(k, 1e-4); fl[..., c] = np.where((~done) & (k > .02), b, fl[..., c])
        done = done | (k > .02)
    a[q] = np.clip(fl + .5, 0, 255).astype(np.uint8)
al = cv2.GaussianBlur(atlas([6])[..., 0], (0, 0), 1.4); Image.fromarray(atlas([0, 1, 2])).save(G + '/smoke1.webp', quality=82, method=6); Image.fromarray(atlas([3, 4, 5])).save(G + '/smoke2.webp', quality=82, method=6); Image.fromarray(np.stack([al] * 3, -1)).save(G + '/smoke3.webp', quality=84, method=6); print({f: os.path.getsize(G + '/' + f) // 1024 for f in sorted(os.listdir(G))})
