# The Milky Way as photographed: ESO/S. Brunier's panorama (eso0932a, CC BY 4.0), pinned to the star catalogue the game draws and cleared of the stars it draws itself.
#   python3 milky.py eso_milkyway.jpg ../.. [check.jpg]
# 1. find the bright stars in the picture, match them to Hipparcos, fit how the picture sits on the sky; 2. take those stars out; 3. write |b| <= 50 degrees.
import sys, numpy as np, cv2
src, root = sys.argv[1], sys.argv[2]
im = cv2.imread(src).astype(np.float32); H, W = im.shape[:2]
a = np.frombuffer(open(root + '/tex/sol/stars.bin', 'rb').read(), '<i2').reshape(-1, 4).astype(float)
ra, dec, mag = np.radians(a[:, 0] / 180), np.radians(a[:, 1] / 360), a[:, 2] / 1000
def gal(ra, dec):                                              # J2000 -> galactic
    M = np.array([[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.4448296300, 0.7469822445], [-0.8676661490, -0.1980763734, 0.4559837762]])
    v = M @ np.array([np.cos(dec) * np.cos(ra), np.cos(dec) * np.sin(ra), np.sin(dec)]); return np.degrees(np.arctan2(v[1], v[0])), np.degrees(np.arcsin(np.clip(v[2], -1, 1)))
l, b = gal(ra, dec)
px = lambda l, b: (W / 2 - l / 360 * W, H / 2 - b / 180 * H)
g = im.max(2); bg = cv2.medianBlur(np.clip(g, 0, 255).astype(np.uint8), 21).astype(np.float32); d = cv2.GaussianBlur(g - bg, (0, 0), 1.2)
pk = (d == cv2.dilate(d, np.ones((9, 9)))) & (d > 26); y, x = np.nonzero(pk); s = d[y, x]; print('blobs', len(x))
# match: the brightest catalogue stars first, then refine; the picture is a hand-stitched mosaic, so the misfit is smooth, not constant
def basis(l, b):
    L, B = np.radians(l), np.radians(b); c = [np.ones_like(L)]
    for n in (1, 2, 3): c += [np.cos(n * L), np.sin(n * L)]
    out = []
    for t in c:
        for k in range(4): out.append(t * (B ** k))
    return np.stack(out, 1)
cx = np.zeros((28, 2)); rad = 75.0
for it, (mlim, rad) in enumerate([(2.2, 60), (2.6, 40), (3.2, 25), (3.8, 14), (4.4, 9), (4.8, 6), (5.0, 5)]):
    k = (mag < mlim) & (np.abs(b) < 62); X, Y = px(l[k], b[k]); P = np.stack([X, Y], 1) + basis(l[k], b[k]) @ cx; P[:, 0] %= W
    best = []
    for i, (u, v) in enumerate(P):
        dx = (x - u + W / 2) % W - W / 2; dy = y - v; r = np.hypot(dx * np.cos(np.radians(b[k][i])), dy); m = r < rad
        if not m.any(): continue
        j = np.nonzero(m)[0]; j = j[np.argmax(s[j] / (1 + (r[j] / rad) ** 2))]; best.append((i, dx[j], dy[j]))
    best = np.array(best); i = best[:, 0].astype(int); Bm = basis(l[k][i], b[k][i]); Q = np.stack([P[i, 0], P[i, 1]], 1); wgt = np.ones(len(i))
    for _ in range(12):
        dc = np.linalg.solve((Bm * wgt[:, None]).T @ Bm + np.eye(28) * 0.05, (Bm * wgt[:, None]).T @ best[:, 1:]); r = np.hypot(*(best[:, 1:] - Bm @ dc).T); wgt = 1 / (1 + (r / 2.0) ** 2)
    cx = cx + dc; print(mlim, len(i), 'median miss px', round(float(np.median(r)), 2), 'constant', cx[0].round(1))
# where a point of the sky is in the picture
OW, OH, BM = 4096, 1138, 50.0
ll = 180 - (np.arange(OW) + 0.5) / OW * 360; bb = BM - (np.arange(OH) + 0.5) / OH * 2 * BM; LL, BB = np.meshgrid(ll, bb); X, Y = px(LL, BB); D = (basis(LL.ravel(), BB.ravel()) @ cx).reshape(OH, OW, 2)
lin = (np.clip(im, 0, 255) / 255) ** 2.2
# the stars the game draws itself come out: each is replaced by the ring around it
k = np.nonzero(mag < 8.2)[0]; Xs, Ys = px(l[k], b[k]); dd = basis(l[k], b[k]) @ cx; Xs = (Xs + dd[:, 0]) % W; Ys = Ys + dd[:, 1]; mask = np.zeros((H, W), np.uint8)
for u, v, m, bi in zip(Xs, Ys, mag[k], b[k]):
    r = float(np.clip(8.6 - 1.15 * m, 1.3, 12)); cv2.ellipse(mask, (int(round(u)), int(round(v))), (int(np.ceil(r / max(0.2, np.cos(np.radians(bi))))), int(np.ceil(r))), 0, 0, 360, 255, -1)
# faint stars the catalogue does not have: taken out where the sky is empty, left alone in the band, where they are the band
blat = np.abs(H / 2 - np.arange(H))[:, None] / H * 180; hot = (d > np.where(blat < 14, 70, 16)) & (cv2.GaussianBlur(g, (0, 0), 9) < 60); mask |= cv2.dilate(hot.astype(np.uint8) * 255, np.ones((3, 3)))
pad = 64; big = cv2.copyMakeBorder(lin, 0, 0, pad, pad, cv2.BORDER_WRAP); mb = cv2.copyMakeBorder(mask, 0, 0, pad, pad, cv2.BORDER_WRAP); keep = (mb == 0).astype(np.float32); num = np.zeros_like(big); den = np.zeros(big.shape[:2], np.float32)
for sg, w in ((2.0, 1.0), (5.0, 0.05), (14.0, 0.002)): num += cv2.GaussianBlur(big * keep[..., None], (0, 0), sg) * w; den += cv2.GaussianBlur(keep, (0, 0), sg) * w
fill = num / np.maximum(den, 1e-6)[..., None]; soft = cv2.GaussianBlur(mb.astype(np.float32) / 255, (0, 0), 0.8)[..., None]; big = big * (1 - soft) + fill * soft
out = cv2.remap(big, ((X + D[..., 0]) % W + pad - 0.5).astype(np.float32), (Y + D[..., 1] - 0.5).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); out = np.clip(out, 0, None)
# away from the band the photograph is only sensor noise: calm it there, keep every grain of the star clouds
lum = cv2.GaussianBlur(out.mean(2), (0, 0), 10); t = np.clip((lum - 0.0016) / 0.006, 0, 1)[..., None]; calm = cv2.GaussianBlur(cv2.medianBlur((np.clip(out, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8), 5).astype(np.float32) / 255, (0, 0), 3.0) ** 2.2; out = calm * (1 - t) + out * t
fl = np.percentile(out.reshape(-1, 3), 4, axis=0); out = np.clip(out - fl, 0, None); edge = np.clip((BM - np.abs(BB)) / 6, 0, 1)[..., None]; out *= edge * edge * (3 - 2 * edge)
print('peak', np.percentile(out, 99.9), out.max()); enc = np.sqrt(np.clip(out / 0.55, 0, 1)); np.save('/tmp/mw.npy', enc[::4, ::4])
cv2.imwrite(root + '/tex/sol/milky.webp', (enc * 255 + 0.5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 74])
if len(sys.argv) > 3:
    c = (enc * 255).astype(np.uint8).copy(); 
    cv2.imwrite(sys.argv[3], cv2.resize(c, (2048, 569), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 88])
    o = np.clip(cv2.remap(cv2.copyMakeBorder(im, 0, 0, pad, pad, cv2.BORDER_WRAP), ((X + D[..., 0]) % W + pad - 0.5).astype(np.float32), (Y + D[..., 1] - 0.5).astype(np.float32), cv2.INTER_LINEAR), 0, 255).astype(np.uint8); o = np.clip(o.astype(np.float32) * 1.6, 0, 255).astype(np.uint8)
    for m, li, bi in zip(mag, l, b):
        if m < 4.0 and abs(bi) < 49: cv2.circle(o, (int(((180 - li) % 360) / 360 * OW), int((BM - bi) / (2 * BM) * OH)), 9, (60, 255, 60), 1, cv2.LINE_AA)
    cv2.imwrite(sys.argv[3].replace('.jpg', '_fit.jpg'), cv2.resize(o, (2048, 569), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 88]); cv2.imwrite(sys.argv[3].replace('.jpg', '_crop.jpg'), np.vstack([o[300:800, 1500:2700], c[300:800, 1500:2700]]))
