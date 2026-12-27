# Seamless surface textures for the built rooms (the lab, the shop): colour as <name>_c.jpg, and <name>_n.jpg with the normal in red and
# green and the roughness in blue.   python3 tex.py <out dir> [names]
import numpy as np, cv2, sys, os
from scipy.spatial import cKDTree
N = 1024
def nrm(a): a = a - a.min(); return a / max(a.max(), 1e-9)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def spec(seed, beta=1.8, lo=1, hi=400, sx=1.0, sy=1.0, n=N):      # periodic noise with a power-law spectrum between lo and hi waves a tile; sx, sy stretch it
    r = np.random.default_rng(seed); f = np.fft.fftfreq(n) * n; fx, fy = np.meshgrid(f * sx, f * sy); k = np.hypot(fx, fy); k[0, 0] = 1e9
    a = np.where((k >= lo) & (k <= hi), k ** (-beta / 2 - .5), 0); s = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n))) * a).real; s /= s.std() + 1e-12; return s
def worley(seed, cnt, n=N, k=2):
    r = np.random.default_rng(seed); p = r.random((cnt, 2)); q = np.concatenate([p + [i, j] for i in (-1, 0, 1) for j in (-1, 0, 1)]); y, x = np.mgrid[0:n, 0:n]
    d, i = cKDTree(q).query(np.stack([(x.ravel() + .5) / n, (y.ravel() + .5) / n], 1), k=k); return [d[:, j].reshape(n, n).astype(np.float32) for j in range(k)], (i[:, 0] % cnt).reshape(n, n)
def wrapdraw(fn, n=N, dtype=np.float32):                          # draw on a 3x3 field and fold it back, so every line crosses the seam
    c = np.zeros((n * 3, n * 3), dtype); fn(c, n); o = np.zeros((n, n), dtype)
    for i in range(3):
        for j in range(3): o = np.maximum(o, c[i * n:(i + 1) * n, j * n:(j + 1) * n])
    return o
def cracks(seed, cnt, length, width=1, branch=.05, n=N, jig=.42):     # it wanders, but it keeps its heading
    r = np.random.default_rng(seed)
    def f(c, n):
        def walk(x, y, a0, L, d):
            pts = [(x, y)]; a = a0
            for _ in range(int(L)):
                a0 += r.normal(0, .045); a += (a0 - a) * .35 + r.normal(0, jig); x += np.cos(a) * 6; y += np.sin(a) * 6; pts.append((x, y))
                if d < 2 and r.random() < branch: walk(x, y, a + r.choice([-1, 1]) * r.uniform(.5, 1.3), L * .5, d + 1)
            cv2.polylines(c, [np.array([[int(px * 8), int(py * 8)] for px, py in pts], np.int32)], False, 1. if d == 0 else .7, width, cv2.LINE_AA, 3)
        for _ in range(cnt): walk(n + r.random() * n, n + r.random() * n, r.random() * 6.28, length * r.uniform(.5, 1.3), 0)
    return wrapdraw(f, n)
def scratches(seed, cnt, lmin, lmax, n=N, ang=None, spread=3.2, width=1, curve=.3):
    r = np.random.default_rng(seed)
    def f(c, n):
        for _ in range(cnt):
            x, y = n + r.random(2) * n; a = (r.random() * 6.28) if ang is None else ang + r.normal(0, spread); L = r.uniform(lmin, lmax); b = r.normal(0, curve); p = []
            for t in np.linspace(0, 1, 12): p.append([int((x + np.cos(a + b * t) * L * t) * 8), int((y + np.sin(a + b * t) * L * t) * 8)])
            cv2.polylines(c, [np.array(p, np.int32)], False, float(r.uniform(.25, 1)), width, cv2.LINE_AA, 3)
    return wrapdraw(f, n)
def spots(seed, cnt, rmin, rmax, n=N, p=3, soft=0):
    r = np.random.default_rng(seed)
    def f(c, n):
        for _ in range(cnt): x, y = n + r.random(2) * n; q = rmin + (rmax - rmin) * r.random() ** p; cv2.ellipse(c, (int(x * 8), int(y * 8)), (int(q * 8), int(q * r.uniform(.5, 1) * 8)), r.random() * 180, 0, 360, float(r.uniform(.4, 1)), -1, cv2.LINE_AA, 3)
    o = wrapdraw(f, n); return blur(o, soft) if soft else o
def blur(a, s): k = int(s * 3) | 1; w = np.pad(a, 3 * k // 2 + 2, mode='wrap'); w = cv2.GaussianBlur(w, (0, 0), s); m = 3 * k // 2 + 2; return w[m:-m, m:-m]
def streaks(seed, cnt, lmin, lmax, wmin, wmax, n=N):               # runs down the wall: hard at the top, fading below
    r = np.random.default_rng(seed); o = np.zeros((n, n), np.float32); y = np.arange(n)
    for _ in range(cnt):
        x0 = r.random() * n; y0 = int(r.random() * n); L = r.uniform(lmin, lmax); w = r.uniform(wmin, wmax); k = r.uniform(.3, 1); xs = np.arange(int(-w * 3), int(w * 3) + 1); prof = np.exp(-(xs / w) ** 2); t = np.arange(int(L)); fall = (1 - t / L) ** 1.3 * k; drift = np.cumsum(r.normal(0, .12, len(t)))
        for i, q in enumerate(t[::1]): xx = (int(x0 + drift[i]) + xs) % n; yy = (y0 + q) % n; o[yy, xx] = np.maximum(o[yy, xx], prof * fall[i])
    return o
def normal(h, k):                                                  # h in pixels of height times k
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * k; l = np.sqrt(dx * dx + dy * dy + 1); return -dx / l, dy / l
def lin(c): c = np.asarray(c, float); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def hx(h): return lin([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def mix(a, b, k): return a * (1 - k) + b * k
def flat(c, n=N): return np.ones((n, n, 3)) * c
def L3(a): return a[..., None]
OUT = '.'
def save(name, col, h, rough, k=1.0, q=82, size=None):
    nx, ny = normal(h, k); c = (srgb(col) * 255 + .5).astype(np.uint8); m = np.stack([nx * .5 + .5, ny * .5 + .5, np.clip(rough, 0, 1)], -1); m = (m * 255 + .5).astype(np.uint8)
    if size: c = cv2.resize(c, (size, size), interpolation=cv2.INTER_AREA); m = cv2.resize(m, (size, size), interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{OUT}/{name}_c.jpg', c[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, q]); cv2.imwrite(f'{OUT}/{name}_n.jpg', m[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 74, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
    a = col.reshape(-1, 3).mean(0); print(name, 'mean', np.round(a, 3), 'rough', round(float(np.mean(rough)), 2), [os.path.getsize(f'{OUT}/{name}_{s}.jpg') // 1024 for s in 'cn'], 'KB', flush=True)

# ---------- the surfaces ----------
def epoxy():        # 4 m: a grey resin floor over old concrete, thirty years of trolleys on it
    lo = spec(1, 2.2, 1, 24); mid = spec(2, 1.6, 8, 120); fi = spec(3, .6, 90, 500); cr = blur(cracks(4, 2, 90, 2, .03), .7); sc = scratches(5, 260, 20, 260, curve=.5); sw = scratches(6, 26, 200, 700, width=9, curve=1.2); sw = blur(sw, 4); chip = ss(.55, .75, spec(7, 1.4, 6, 200) * .45 + .3) * ss(.6, 1.4, lo); pit = spots(8, 700, .8, 3.2)
    col = flat(hx('8b9092')) * L3(1 + .055 * lo + .035 * mid + .022 * fi); col = mix(col, flat(hx('6d6a64')), L3(chip * .75)); col *= L3(1 - .42 * cr) * L3(1 - .22 * np.clip(sw, 0, 1)) * L3(1 - .3 * pit); col = mix(col, flat(hx('b4b8b8')), L3(sc * .16))
    ro = .34 + .05 * mid + .045 * lo + .34 * chip + .14 * sc + .16 * np.clip(sw, 0, 1) + .2 * cr; save('epoxy', col, -.9 * cr - .7 * chip * (1 + .25 * mid) - .35 * pit + .05 * mid + .03 * fi, ro, 1.3)
def cmu():          # 1.6 m: painted concrete block, 40 x 20 cm, half bond
    y, x = np.mgrid[0:N, 0:N] / N * 1.6; row = np.floor(y / .2); xo = (x + (row % 2) * .2) % 1.6; bx = np.abs((xo / .4) % 1 - .5) * .4; by = np.abs((y / .2) % 1 - .5) * .2; d = np.minimum(.2 - bx, .1 - by) * 1000; wob = spec(11, 1.8, 4, 60) * .8; j = 1 - ss(4.2, 8.5, d + wob); bid = (row * 4 + np.floor(xo / .4)).astype(int); r = np.random.default_rng(12); bt = r.normal(0, 1, 64)[bid % 64]
    pore = ss(.7, 1.6, spec(13, .9, 60, 420)) * (1 - j); lump = spec(14, 1.4, 20, 220); chip = ss(2.0, 2.25, spec(15, 1.7, 3, 160) + .25 * lump); st = streaks(16, 26, 200, 900, 2, 9)
    col = flat(hx('c9c8c0')) * L3(1 + .025 * bt + .02 * lump); col = mix(col, flat(hx('8c8a84')) * L3(1 + .08 * lump), L3(chip)); col *= L3(1 - .20 * j) * L3(1 - .22 * pore); col = mix(col, flat(hx('7a6a56')), L3(np.clip(st, 0, 1) * .30)); save('cmu', col, -3.6 * j - 1.3 * pore + .28 * lump - 1.0 * chip + .3 * bt, .62 + .08 * pore + .2 * chip + .05 * lump, .8)
def liner():        # 1.2 m: ribbed steel wall sheet, factory white gone chalky, rust at the screws
    y, x = np.mgrid[0:N, 0:N] / N; u = (x * 6) % 1; rib = np.clip((np.abs(u - .5) - .17) / .07, 0, 1); h = (1 - rib) * 15; lap = ss(.006, .0, np.abs(y - .02)); r = np.random.default_rng(21); sc = np.zeros((N, N), np.float32); ru = np.zeros((N, N), np.float32)
    for i in range(6):
        cx = int(((i) / 6 + 0.0) * N) % N; cy = int(.07 * N); q = np.zeros((N, N), np.float32); cv2.circle(q, (cx if cx > 8 else 9, cy), 7, 1., -1, cv2.LINE_AA); sc = np.maximum(sc, q)
        L = r.uniform(120, 560); k = r.uniform(.2, 1); yy = np.arange(N) - cy; f = np.where(yy > 0, np.clip(1 - yy / L, 0, 1) ** 1.6, 0) * k; xx = np.arange(N) - (cx if cx > 8 else 9); ru = np.maximum(ru, np.outer(f, np.exp(-(xx / r.uniform(3, 9)) ** 2)))
    lo = spec(22, 2, 1, 20); mid = spec(23, 1.5, 6, 160); ox = ss(1.9, 2.3, spec(24, 1.6, 4, 240)); st = streaks(25, 40, 150, 800, 1.5, 7); dent = spec(26, 2.4, 2, 8)
    col = flat(hx('b9bbb6')) * L3(1 + .04 * lo + .025 * mid); col = mix(col, flat(hx('6e4a30')) * L3(1 + .2 * mid), L3(np.clip(ox * .8 + ru * .75, 0, 1))); col = mix(col, flat(hx('6b645a')), L3(np.clip(st, 0, 1) * .28)); col *= L3(1 - .55 * lap); col = mix(col, flat(hx('8a8c8c')), L3(sc)); save('liner', col, h + sc * 3 - lap * 5 + .8 * dent - ox * .5, .52 + .05 * mid + .32 * np.clip(ox + ru * .6, 0, 1) + .08 * np.clip(st, 0, 1) - .1 * sc, .75)
def paint():        # 1 m: thick gloss paint on steel, chipped; tinted in the game, so it is grey here
    lo = spec(31, 2, 1, 16); peel = spec(32, .8, 40, 200); ch = ss(2.18, 2.28, spec(33, 1.6, 4, 260)); sc = scratches(34, 120, 10, 140, curve=.2); run = streaks(35, 10, 80, 400, 2, 6); ru = blur(ch, 7); st = streaks(36, 14, 100, 500, 1.5, 6)
    col = flat(lin(np.array([.80] * 3))) * L3(1 + .035 * lo + .01 * peel); col = mix(col, flat(hx('5c4030')), L3(np.clip(ru * .8, 0, .6))); col = mix(col, flat(hx('54504c')) * L3(1 + .25 * spec(37, 1.2, 10, 300)), L3(ch)); col = mix(col, flat(hx('4a4038')), L3(np.clip(st, 0, 1) * .3)); col = mix(col, flat(lin(np.array([.55] * 3))), L3(sc * .5)); save('paint', col, .10 * peel - 1.3 * ch + .5 * np.clip(run, 0, 1) - .3 * sc, .36 + .04 * peel + .34 * ch + .12 * ru + .1 * sc + .1 * np.clip(st, 0, 1), 1.1)
def conc():         # 3 m: cast concrete, tie holes left out, form lines, water stains
    lo = spec(41, 2.2, 1, 16); mid = spec(42, 1.6, 8, 160); fi = spec(43, .7, 100, 500); cr = blur(cracks(44, 3, 110, 2, .03), .6); pit = spots(45, 900, .8, 5); st = streaks(46, 24, 200, 900, 3, 16); sand = ss(1.2, 1.7, spec(47, 1.5, 4, 220))
    col = flat(hx('8f8a80')) * L3(1 + .07 * lo + .05 * mid + .03 * fi); col *= L3(1 - .5 * cr) * L3(1 - .38 * pit) * L3(1 - .16 * sand); col = mix(col, flat(hx('4e4a42')), L3(np.clip(st, 0, 1) * .34)); save('conc', col, -1.6 * cr - 1.3 * pit + .22 * mid + .14 * fi - .8 * sand, .84 + .03 * mid - .10 * np.clip(st, 0, 1), 1.2)
def apron():        # 6 m: airfield concrete, one slab a tile, sealed joints, tyre rubber, spalls, a repair
    y, x = np.mgrid[0:N, 0:N] / N; e = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y)) * 6000; wob = spec(51, 1.8, 6, 200) * 2.2; j = 1 - ss(7, 11, e + wob); spall = (1 - ss(18, 60, e + spec(52, 1.8, 4, 120) * 26)) * ss(.5, 1.0, spec(53, 1.7, 3, 60)); lo = spec(54, 2.2, 1, 14); mid = spec(55, 1.5, 8, 180); fi = spec(56, .5, 120, 512); br = np.sin(y * N * .9 + spec(57, 1.8, 2, 30) * 1.5) * .5; cr = blur(cracks(58, 3, 130, 2, .025), .6); oil = spots(59, 14, 8, 46, p=2, soft=5); rub = blur(scratches(60, 9, 700, 1500, ang=0, spread=.06, width=26, curve=.03), 6); peb = spots(61, 2600, .6, 1.8)
    col = flat(hx('8a857b')) * L3(1 + .08 * lo + .06 * mid + .05 * fi + .02 * br); col = mix(col, flat(hx('6a665f')) * L3(1 + .15 * mid), L3(spall)); col = mix(col, flat(hx('1f1d1b')), L3(j)); col *= L3(1 - .55 * cr) * L3(1 - .5 * np.clip(oil, 0, 1)) * L3(1 - .34 * np.clip(rub, 0, 1)) * L3(1 - .2 * peb); save('apron', col, -3.2 * j - 2.2 * spall * (1 + .3 * mid) - 1.4 * cr + .20 * br + .16 * fi + .3 * peb + .1 * mid, .86 + .04 * fi - .18 * np.clip(oil, 0, 1) - .1 * j, 1.1)
def galv():         # 1 m: zinc spangle
    (a, b), i = worley(71, 900); r = np.random.default_rng(72); t = r.normal(0, 1, 900)[i]; lo = spec(73, 2, 1, 20); st = streaks(74, 18, 100, 500, 2, 8); col = flat(hx('9da3a6')) * L3(1 + .07 * t + .05 * lo); col = mix(col, flat(hx('6f6a62')), L3(np.clip(st, 0, 1) * .35)); save('galv', col, .12 * t + .04 * lo, .36 + .06 * t + .05 * lo + .18 * np.clip(st, 0, 1), 1, size=512)
def terrazzo():     # 2.4 m: 1.2 m slabs of ground stone, brass strips
    (a, b), i = worley(81, 5200); r = np.random.default_rng(82); s = r.random(5200)[i]; edge = (b - a) * N; chip = ss(.9, 2.2, edge) * (s < .62); pal = np.array([hx('d8d2c6'), hx('b8b0a2'), hx('8f8a82'), hx('5e5b57'), hx('c9b8a0'), hx('e6e2da')]); c = pal[(r.integers(0, 6, 5200))[i]]; lo = spec(83, 2, 1, 14); fi = spec(84, .6, 100, 500)
    col = mix(flat(hx('c6c1b6')) * L3(1 + .03 * fi), c * L3(1 + .05 * fi), L3(chip)); y, x = np.mgrid[0:N, 0:N] / N * 2; e = np.minimum(np.abs(x % 1 - .5), np.abs(y % 1 - .5)); e = .5 - np.maximum(np.abs(x % 1 - .5), np.abs(y % 1 - .5)); br = 1 - ss(.0022, .0034, e); col = mix(col, flat(hx('8a7448')), L3(br)); sc = scratches(85, 160, 20, 240, curve=.4); col *= L3(1 + .035 * lo) * L3(1 - .06 * sc); save('terrazzo', col, .02 * chip + .5 * br - .06 * sc, .20 + .03 * lo + .10 * sc + .04 * (1 - chip) + .1 * br, 1)
def timber():       # 1.2 m: vertical oak slats 6 cm wide with dark gaps
    y, x = np.mgrid[0:N, 0:N] / N; k = 20; u = (x * k) % 1; sl = np.floor(x * k).astype(int); r = np.random.default_rng(91); t = r.normal(0, 1, k)[sl]; off = r.random(k)[sl]; g = spec(92, 1.2, 3, 500, sx=1.0, sy=26.); g2 = spec(93, 1.6, 2, 200, sx=1., sy=14.); gap = 1 - ss(.16, .20, np.minimum(u, 1 - u) + .0); rnd = ss(.16, .27, np.minimum(u, 1 - u)); idx = (np.arange(N)[:, None] + (off * N).astype(int)) % N; g = np.take_along_axis(g, idx, 0); g2 = np.take_along_axis(g2, idx, 0)
    col = flat(hx('9a7450')) * L3(1 + .07 * t + .10 * g + .07 * g2); col = mix(col, flat(hx('0c0a09')), L3(gap)); save('timber', col, (rnd * 7 - 9 * gap) + .25 * g, .50 + .06 * g + .3 * gap, .9)
def plaster():      # 2 m: painted plasterboard, almost nothing on it, which is the point
    lo = spec(101, 2.2, 1, 12); roll = spec(102, .8, 60, 260); sc = scratches(103, 30, 10, 120); col = flat(hx('d6d4ce')) * L3(1 + .02 * lo + .008 * roll) * L3(1 - .1 * sc); save('plaster', col, .10 * roll - .2 * sc, .66 + .03 * roll, 1, size=512)
def fabric():       # 0.5 m: heavy woven curtain cloth
    y, x = np.mgrid[0:N, 0:N] / N * 6.2832 * 64; w = np.maximum(np.sin(x) * np.sign(np.sin(y * .5)), np.sin(y) * -np.sign(np.sin(x * .5))); lo = spec(111, 1.6, 2, 60); fi = spec(112, .4, 100, 512); col = flat(hx('8c8c8c')) * L3(1 + .12 * w + .05 * lo + .06 * fi); save('fabric', col, .8 * w + .2 * fi, .88 + .03 * fi, .8, size=512)
def foil():         # 1.2 m: faced insulation between the purlins, quilted, sagging
    y, x = np.mgrid[0:N, 0:N] / N; cre = spec(121, 1.5, 6, 90); f = spec(122, 1.2, 30, 300); tape = 1 - ss(.018, .022, np.abs(x - .5)); lo = spec(123, 2, 1, 10); stain = ss(1.0, 1.9, spec(124, 1.8, 2, 40)); col = flat(hx('c4c5c2')) * L3(1 + .04 * cre + .03 * lo); col = mix(col, flat(hx('8a7450')), L3(stain * .5)); col = mix(col, flat(hx('9a9c9c')), L3(tape * .6)); save('foil', col, 1.15 * cre + .22 * f + 1.2 * tape, .44 + .06 * cre + .2 * stain, .9, size=512)
def grip():         # 1.2 m: the deck of a ship: grey non-slip coat over aluminium, worn through where boots have turned for eleven weeks
    lo = spec(141, 2.0, 1, 14); mid = spec(142, 1.5, 6, 120); g = spec(143, .3, 150, 512); walk = ss(.35, 1.7, spec(144, 2.0, 1, 9) + .30 * mid); bare = ss(.84, 1.10, walk * .62 + .24 * g + .10 * mid) * ss(.6, .95, walk); sc = scratches(145, 200, 20, 300, curve=.35); heel = blur(scratches(146, 44, 24, 110, width=7, curve=.9), 1.6); chip = ss(3.0, 3.15, spec(147, 1.5, 6, 260))
    col = flat(hx('4a4d51')) * L3(1 + .06 * lo + .05 * mid + .10 * g); col = mix(col, flat(hx('6a6c6e')) * L3(1 + .05 * mid), L3(walk * .10)); col = mix(col, flat(hx('9a9c9d')) * L3(1 + .06 * g), L3(np.clip(bare * .04 + chip * .55, 0, 1))); col *= L3(1 - .45 * np.clip(heel, 0, 1)); col = mix(col, flat(hx('8c8e90')), L3(sc * .22))
    save('grip', col, (.55 * g + .1 * mid) * (1 - .75 * walk) - .5 * chip - .25 * sc, .78 - .15 * walk - .16 * chip + .05 * g + .1 * np.clip(heel, 0, 1), 1.2)
def comp():         # 1 m: satin paint on aluminium honeycomb: clean once; now fingers, scuffs, tape that came off, a chip here and there
    lo = spec(151, 2.0, 1, 10); mid = spec(152, 1.5, 6, 110); peel = spec(153, .7, 60, 300); sc = scratches(154, 90, 10, 170, curve=.25); rub = blur(scratches(155, 24, 60, 300, width=16, curve=.8), 6); ch = ss(2.85, 2.95, spec(156, 1.5, 5, 240)); hand = ss(.9, 2.2, spec(157, 2.0, 2, 26))
    col = flat(lin(np.array([.80] * 3))) * L3(1 + .018 * lo + .010 * mid + .006 * peel); col = mix(col, flat(hx('8c8474')), L3(np.clip(hand * .08 + rub * .10, 0, .5))); col = mix(col, flat(hx('8f9294')), L3(np.clip(ch + sc * .28, 0, 1))); save('comp', col, .07 * peel - .8 * ch - .22 * sc, .47 + .03 * peel + .05 * mid + .10 * np.clip(rub, 0, 1) - .10 * hand + .08 * sc, 1.0)
def anod():         # 0.5 m: clear-anodised aluminium, brushed along x
    g = spec(161, .8, 6, 500, sx=30., sy=1.); g2 = spec(162, 1.2, 2, 120, sx=18., sy=1.); lo = spec(163, 2.0, 1, 10); sc = scratches(164, 60, 20, 240, curve=.2); col = flat(hx('b2b5b8')) * L3(1 + .035 * g + .03 * g2 + .04 * lo); col = mix(col, flat(hx('d8dadc')), L3(sc * .3)); save('anod', col, .10 * g - .2 * sc, .33 + .05 * g2 + .05 * lo + .08 * sc, 1.0, size=512)
def quilt():        # 0.7 m, four cells by four: a padded blanket, seams pulled tight with thread, the cloth puckered toward them
    y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N * 4; x = x + .010 * spec(171, 2.2, 1, 7); y = y + .010 * spec(172, 2.2, 1, 7); u, v = x % 1, y % 1; du, dv = np.minimum(u, 1 - u), np.minimum(v, 1 - v); e = np.minimum(du, dv)
    pr = lambda d: (1 - np.exp(-d / .11)) / .99; h = pr(du) * pr(dv); p1 = spec(173, .4, 14, 95, sx=5., sy=1.); p2 = spec(174, .4, 14, 95, sx=1., sy=5.); cr = spec(175, 2.0, 3, 40)
    h = h + .050 * p1 * np.exp(-du / .14) * ss(.0, .05, du) + .050 * p2 * np.exp(-dv / .14) * ss(.0, .05, dv) + .030 * cr; th = np.maximum((du < .011) * (((y * 17) % 1) < .62), (dv < .011) * (((x * 17) % 1) < .62)).astype(np.float32); th = blur(th, .7)
    yy, xx = np.mgrid[0:N, 0:N]; we = np.sin(xx * np.pi / 2) * np.sin(yy * np.pi / 2) * .5 + .5 * spec(176, .2, 120, 512); lo = spec(177, 2.0, 1, 9); st = ss(1.5, 2.6, spec(178, 1.9, 2, 40)); col = flat(hx('b9b7b0')) * L3(1 + .02 * lo + .03 * we) * L3(1 - .42 * np.exp(-e / .030) - .14 * np.exp(-e / .13)); col = mix(col, flat(hx('8a7f6c')), L3(st * .16)); col = mix(col, flat(hx('d6d2c6')), L3(th * .7))
    save('quilt', col, h * 21 + th * 1.0 + .16 * we, .88 - .05 * th + .03 * lo, 1.0)
def basalt():       # 2.4 m: the lining of a lava tube: a skin of glaze that ran and froze in drops; where it came away, rough red rock
    lo = spec(131, 2.2, 1, 12); mid = spec(132, 1.7, 5, 110); fi = spec(133, .8, 70, 440); (a, b), i = worley(136, 34); e = (b - a) * N + 6 * spec(137, 1.7, 6, 120); poly = (1 - ss(.7, 2.8, e)) * ss(-.3, .7, spec(138, 2, 1, 8)); cr = blur(cracks(140, 4, 80, 2, .05), .6)
    off = ss(.52, .60, spec(144, 1.9, 2, 150) + .10 * mid); rim = np.clip(blur(off, 5) - off, 0, 1) * 2                                                             # where the skin is gone, and its broken edge
    drip = np.zeros((N, N), np.float32); r = np.random.default_rng(134)
    def dr(c, n):
        for _ in range(520):
            x, y = n + r.random(2) * n; L = r.uniform(18, 190) * r.random() ** .6 + 12; w = r.uniform(2.2, 6.5); pts = []; xx = x
            for t in np.linspace(0, 1, 9): xx += r.normal(0, .8); pts.append([int(xx * 8), int((y + L * t) * 8)])
            cv2.polylines(c, [np.array(pts, np.int32)], False, float(r.uniform(.35, .75)), max(1, int(w)), cv2.LINE_AA, 3); cv2.circle(c, (pts[-1][0], pts[-1][1]), int(w * r.uniform(.8, 1.25) * 8), float(r.uniform(.7, 1)), -1, cv2.LINE_AA, 3)
    drip = blur(wrapdraw(dr), 2.2) * (1 - off); lines = np.sin(np.mgrid[0:N, 0:N][0] / N * 6.2832 * 21 + 1.6 * spec(145, 2.2, 1, 9)) * ss(-.4, .9, spec(146, 2.2, 1, 6)) * (1 - off); ves = spots(139, 2600, .7, 4.2, p=5) * (.35 + .65 * off); gran = spec(147, .9, 26, 300)
    ox = ss(.2, 1.6, spec(142, 2.1, 1, 22)); sal = ss(1.45, 2.0, spec(143, 1.7, 2, 200) + .35 * fi)
    col = flat(hx('48433f')) * L3(1 + .09 * lo + .05 * mid + .03 * fi); col = mix(col, flat(hx('3a3738')), L3(np.clip(drip, 0, 1) * .45)); col = mix(col, flat(hx('6a4634')) * L3(1 + .10 * mid), L3(ox * .28)); col = mix(col, flat(hx('6b4434')) * L3(1 + .14 * gran + .08 * mid), L3(off * .50)); col = mix(col, flat(hx('8d867d')), L3(sal * .12)); col *= L3(1 - .5 * poly) * L3(1 - .5 * np.clip(ves, 0, 1)) * L3(1 - .5 * cr) * L3(1 - .35 * np.clip(rim, 0, 1))
    h = 1.1 * lo + .9 * mid + 5.5 * drip + 1.0 * lines - 9 * off + 2.1 * off * gran + 1.2 * off * mid - 5 * poly - 3 * ves - 2.4 * cr + .25 * fi; save('basalt', col, h, np.clip(.36 + .09 * lo + .50 * off + .10 * sal + .05 * fi + .16 * poly - .06 * drip, .24, .97), .62)
def ropy():         # 3 m: pahoehoe: toes of lava that wrinkled as they stopped, each with its own fan of ropes
    r = np.random.default_rng(151); c = 13; pc = r.random((c, 2)); y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N; wx = .030 * spec(152, 2.4, 1, 10); wy = .030 * spec(153, 2.4, 1, 10); D = []
    for k in range(c): dx = (x + wx - pc[k, 0] + .5) % 1 - .5; dy = (y + wy - pc[k, 1] + .5) % 1 - .5; D.append(np.hypot(dx * 1.0, dy * .72))
    D = np.array(D); o = np.argsort(D, 0)[:2]; d1 = np.take_along_axis(D, o[:1], 0)[0]; d2 = np.take_along_axis(D, o[1:2], 0)[0]; idn = o[0]; edge = (d2 - d1) * N; an = r.normal(1.57, .5, c)[idn]; cx, cy = pc[idn, 0], pc[idn, 1]; dx = (x + wx - cx + .5) % 1 - .5; dy = (y + wy - cy + .5) % 1 - .5; off = .22; R = np.hypot(dx + np.cos(an) * off, dy + np.sin(an) * off); ph = R * 3000 / (38 + 14 * r.random(c)[idn]) + .55 * spec(154, 2., 2, 30); q = np.abs((ph % 1) - .5) * 2; rope = np.sqrt(np.clip(1 - q ** 2, 0, 1)); act = ss(-.7, .5, spec(155, 2.2, 1, 9) + .4 * r.normal(0, 1, c)[idn]); dome = np.sqrt(np.clip(edge / 90, 0, 1)); gap = 1 - ss(1.5, 9, edge + 2 * spec(156, 1.6, 6, 120))
    mid = spec(157, 1.7, 6, 140); fi = spec(158, .9, 80, 460); ves = spots(159, 3000, .6, 2.4, p=3); cr = blur(cracks(160, 5, 60, 2, .05), .6); sand = ss(.45, .0, rope * act) * ss(.1, 1.0, spec(161, 1.9, 2, 40)) + gap * .8; sand = np.clip(sand, 0, 1)
    col = flat(hx('453f3e')) * L3(1 + .08 * mid + .06 * fi); col *= L3(1 - .42 * (1 - rope) * act) * L3(1 - .35 * ves) * L3(1 - .5 * cr) * L3(1 - .5 * gap); col = mix(col, flat(hx('7a4a30')) * L3(1 + .10 * fi), L3(sand * .55)); h = 9 * rope * act * (1 - .35 * sand) + 16 * dome - 7 * gap + 1.4 * mid + .3 * fi - 1.6 * ves - 1.8 * cr; save('ropy', col, h, np.clip(.62 + .22 * sand - .14 * rope * act + .05 * fi + .06 * mid, .3, .96), .42)
def marsand():      # 2 m: the red dust that came in through the roof: small ripples, coarse grains on their crests, a few stones
    y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N; w = spec(171, 2.3, 1, 8); w2 = spec(172, 2, 2, 16); ph = y * 17 + .55 * w + .16 * w2; f = ph % 1; rip = np.where(f < .68, f / .68, (1 - f) / .32); rip = rip * rip * (3 - 2 * rip); amp = ss(-1.1, .6, spec(173, 2.2, 1, 7)); fi = spec(174, .3, 100, 512); mid = spec(175, 1.6, 8, 160); peb = spots(176, 420, .8, 7, p=5); sh = np.roll(peb, (3, 2), (0, 1))
    col = flat(hx('9c6b4c')) * L3(1 + .05 * mid + .10 * fi); col = mix(col, flat(hx('684a3a')) * L3(1 + .22 * fi), L3(ss(.55, .95, rip) * amp * .55)); col *= L3(1 - .35 * np.clip(sh - peb, 0, 1)); col = mix(col, flat(hx('5a4640')) * L3(1 + .1 * fi), L3(np.clip(peb * 1.5, 0, 1))); save('marsand', col, 5.0 * rip * amp + .5 * fi + .5 * mid + 4 * blur(peb, .8), .93 + .02 * fi, .55)
def street():       # 6 m: a side street nobody will sweep again: setts under asphalt, mortar dust, brick ends, glass, paper
    lo = spec(181, 2.2, 1, 12); mid = spec(182, 1.6, 6, 160); fi = spec(183, .6, 90, 500); y, x = np.mgrid[0:N, 0:N] / N; bare = ss(.5, .62, spec(184, 2.0, 1, 60)); row = np.floor(y * 44); xo = (x * 32 + (row % 2) * .5) % 32; e = np.minimum(np.abs(xo % 1 - .5) * -1 + .5, np.abs((y * 44) % 1 - .5) * -1 + .5); sett = ss(.05, .16, e); st = np.random.default_rng(185).normal(0, 1, 4096)[(row * 32 + np.floor(xo)).astype(int) % 4096]; dust = ss(.1, 1.3, spec(186, 1.9, 1, 60)); cr = blur(cracks(187, 7, 110, 2, .05), .6); peb = spots(188, 5200, .8, 7, p=4); brk = spots(189, 420, 4, 13, p=2); pap = spots(190, 46, 7, 13, p=1)
    col = flat(hx('4a4744')) * L3(1 + .10 * lo + .07 * mid + .06 * fi); s2 = flat(hx('565149')) * L3(1 + .14 * st + .05 * mid); s2 *= L3(.45 + .55 * sett); col = mix(col, s2, L3(bare)); col *= L3(1 - .5 * cr); col = mix(col, flat(hx('9a9184')) * L3(1 + .06 * mid), L3(dust * .55)); col = mix(col, flat(hx('8d857a')) * L3(1 + .2 * mid), L3(np.clip(peb, 0, 1) * .8)); col = mix(col, flat(hx('7c4634')) * L3(1 + .2 * mid), L3(np.clip(brk, 0, 1) * .9)); col = mix(col, flat(hx('c8c2b4')), L3(np.clip(pap, 0, 1) * .8)); save('street', col, 1.6 * bare * sett - 2 * bare * (1 - sett) + .5 * mid + .3 * fi + 2.2 * blur(peb, .8) + 4 * blur(brk, 1) - 1.6 * cr, .88 - .12 * (1 - dust) + .04 * fi, .6)
ALL = dict(epoxy=epoxy, cmu=cmu, liner=liner, paint=paint, conc=conc, apron=apron, galv=galv, terrazzo=terrazzo, timber=timber, plaster=plaster, fabric=fabric, foil=foil, basalt=basalt, ropy=ropy, marsand=marsand, street=street, grip=grip, comp=comp, anod=anod, quilt=quilt)
if __name__ == '__main__':
    OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
    for k in sys.argv[2:] or ALL: ALL[k]()
