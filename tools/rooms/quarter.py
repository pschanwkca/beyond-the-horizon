# The town behind the boulevard: a thousand houses on their old crooked streets, some whole, some without roofs, some only a heap; craters where the
# larger pieces came down; towers, two of them still burning. Seen down side streets and, all of it at once, when he leaves through the roof.
# Fronts are pictures of the street's own buildings (fronts.py). All light is baked, the low sun and its shadows too.
import numpy as np, math, os, json
from kit import *
from tube import vn, fb, ss
_A = os.environ.get('QA', '/home/claude/b/tex/'); FR = json.load(open(_A + 'quarterart.json'))                            # cells of the atlas in pixels: name -> [x, y, w, h, metres wide, metres high]
AW, AH = FR['size']; NAMES = [n for n in FR if n in ('palace', 'hotel', 'tall', 'shops', 'house', 'brick', 'white')]
X0, X1, Z0, Z1 = -440., 157., 60., 490.                              # the ground this covers, on both sides of the boulevard
CR = [(-150, 208, 58), (38, -262, 74), (-372, -150, 66), (96, 372, 80), (-330, 330, 56), (-60, -420, 62), (118, -96, 30), (-250, 92, 34)]      # craters: x, z, radius
def warp(x, z): x, z = np.asarray(x, float), np.asarray(z, float); P = np.stack([x / 170, 0 * x, z / 170], -1); k = ss(60, 100, np.abs(z)) * ss(150, 90, x); return x + 26 * vn(P, 5) * k, z + 24 * vn(P + 9, 6) * k
def ground(x, z):
    x, z = np.asarray(x, float), np.asarray(z, float); y = .05 + 0 * x
    for a, b, r in CR: d = np.hypot(x - a, z - b) / r; q = d * (1 + .16 * vn(np.stack([x * .05, 0 * x + a, z * .05], -1), 7)); y = y + r * .17 * np.exp(-((q - .62) / .16) ** 2) * (1 + .5 * vn(np.stack([x * .14, 0 * x, z * .14], -1), 8)) - r * .20 * ss(.62, .1, q)
    return y
def hit(x, z): return max(0., max(1.35 - math.hypot(x - a, z - b) / r for a, b, r in CR))                                # 1.35 in the middle of a crater, 0 a third of a radius outside it
def uvc(name, u0, u1, v0, v1): x, y, w, h = FR[name][:4]; return lambda u, v: [(x + 1 + (u0 + (u1 - u0) * u) * (w - 2)) / AW, (y + 1 + (v0 + (v1 - v0) * v) * (h - 2)) / AH]

class Soup:                                                          # quads by the thousand, straight into arrays
    def __init__(s): s.P = []; s.N = []; s.U = []; s.T = []; s.I = []; s.n = 0
    def quad(s, a, b, c, d, uv, tint, nu=1, nv=1, n=None):              # corners round the face; uv(u, v) with u from a to b and v from the top (d) down to a
        a, b, c, d = [np.asarray(q, float) for q in (a, b, c, d)]; g = np.cross(b - a, d - a); l = np.linalg.norm(g); 
        if l < 1e-6: g = np.cross(c - b, d - c); l = np.linalg.norm(g)
        if l < 1e-6: return
        n = g / l if n is None else n; o = s.n
        for j in range(nv + 1):
            for i in range(nu + 1): u, v = i / nu, j / nv; s.P.append((a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v); s.N.append(n); s.U.append(uv(u, 1 - v)); s.T.append(tint)
        ok = np.cross(b - a, d - a) @ n + np.cross(c - b, d - c) @ n >= 0
        for j in range(nv):
            for i in range(nu): q = o + j * (nu + 1) + i; s.I += [(q, q + 1, q + nu + 2), (q, q + nu + 2, q + nu + 1)] if ok else [(q, q + nu + 2, q + 1), (q, q + nu + 1, q + nu + 2)]
        s.n += (nu + 1) * (nv + 1)
    def ladder(s, o, rows, nn):                                        # two columns of vertices, rows + 1 high, already in place from o on
        P = [np.asarray(s.P[o + i]) for i in range(4)]; up_ = max(range(rows), key=lambda j: np.linalg.norm(np.asarray(s.P[o + j * 2 + 2]) - s.P[o + j * 2])); a, b, d = [np.asarray(s.P[o + up_ * 2 + i]) for i in (0, 1, 2)]; ok = np.cross(b - a, d - a) @ nn > 0
        for j in range(rows): m = o + j * 2; s.I += [(m, m + 1, m + 3), (m, m + 3, m + 2)] if ok else [(m, m + 3, m + 1), (m, m + 2, m + 3)]
    def out(s, k, mat): k.add(mat, np.array(s.P), np.array(s.N), np.array(s.U), np.array(s.I), tint=np.array(s.T))

def house(S, r, a, b, inw, dep, h, kind, dmg, top):                  # a, b: the two ends of its front on the street; inw: unit vector into the block
    a, b = np.asarray(a, float), np.asarray(b, float); w = np.linalg.norm(b - a); t = (b - a) / w; inw = unit(inw); up = V3(0, 1, 0); n0 = np.cross(b - a, up); f = lambda u, d, y: a + t * w * u + inw * dep * d + up * y; tone = r.uniform(.62, 1.05); T = np.array([1., .97, .93]) * tone * np.array([1, r.uniform(.94, 1), r.uniform(.86, 1)]); soot = 1.
    if n0 @ inw > 0: a, b = b, a; t = -t                               # the front must look at the street
    fw, fh = FR[kind][4:6]; u0 = r.random() * max(0, 1 - min(1, w / fw)); u1 = min(1, u0 + w / fw); nu = max(1, int(round(w / 7))); H = []
    for i in range(nu + 1): H.append(h * (1 - dmg * r.uniform(.15, 1.0)) if dmg > .12 else h)
    if dmg > .12: T = T * (1 - .45 * min(1, dmg * 1.4))
    V = lambda y: max(0., 1 - y / fh)
    for side, (d, fl) in enumerate(((0, False), (1, True))):            # street front, courtyard front
        for i in range(nu):
            p, q = i / nu, (i + 1) / nu; hp, hq = H[i], H[i + 1]; cell = FR[kind]; ux = lambda u: u0 + (u1 - u0) * u; X = lambda u: (cell[0] + 1 + ux(u) * (cell[2] - 2)) / AW; Yv = lambda y: (cell[1] + 1 + V(y) * (cell[3] - 2)) / AH; nv = 3 if side == 0 else 2; o = S.n; nn = -inw if side == 0 else inw
            for j in range(nv + 1):
                for u, hh in ((p, hp), (q, hq)): y = hh * j / nv; S.P.append(f(u, d, y)); S.N.append(nn); S.U.append([X(u), Yv(y)]); S.T.append(T * (.55 + .45 * min(1, y / 4)) * (1 if side == 0 else .8))
            S.ladder(o, nv, nn); S.n += 2 * (nv + 1)
    pk = int(r.integers(0, 3)); P_ = uvc('party', pk / 3 + .005, (pk + 1) / 3 - .005, 0, 1); Tp = np.array([.80, .76, .70]) * tone * (1 - .4 * min(1, dmg))
    for u, hh, sg in ((0, H[0], -1), (1, H[-1], 1)): S.quad(f(u, 0, 0), f(u, 1, 0), f(u, 1, hh * (1 if dmg < .12 else .8)), f(u, 0, hh), P_, Tp, 1, 2, n=t * sg)
    if dmg < .12:                                                    # a mansard in zinc or slate, chimneys on the party walls
        m, z = 3.0, r.uniform(1.0, 1.7); R_ = uvc('slate' if r.random() < .45 else 'zinc', 0, 1, 0, 1); Tr = np.array([1, 1, 1.02]) * r.uniform(.7, 1.1); q0, q1 = z / dep, 1 - z / dep
        S.quad(f(0, 0, h), f(1, 0, h), f(1, q0, h + m), f(0, q0, h + m), R_, Tr); S.quad(f(1, 1, h), f(0, 1, h), f(0, q1, h + m), f(1, q1, h + m), R_, Tr); S.quad(f(0, q0, h + m), f(1, q0, h + m), f(1, .5, h + m + .9), f(0, .5, h + m + .9), uvc('zinc', 0, 1, 0, 1), Tr); S.quad(f(1, q1, h + m), f(0, q1, h + m), f(0, .5, h + m + .9), f(1, .5, h + m + .9), uvc('zinc', 0, 1, 0, 1), Tr)
        for u, sg in ((0, -1), (1, 1)): S.quad(f(u, 0, h), f(u, 1, h), f(u, q1, h + m), f(u, q0, h + m), P_, Tp, 1, 1, n=t * sg); S.quad(f(u, q0, h + m), f(u, q1, h + m), f(u, .5, h + m + .9), f(u, .5, h + m + .9), P_, Tp, 1, 1, n=t * sg)
        for i in range(int(w / 3.4)):                                  # dormers, seen as dark mouths with pale brows
            u = (i + .5) / max(1, int(w / 3.4)); c = f(u, 0, 0) + inw * .35; e = t * .6; y = h + .5; S.quad(c - e + up * y, c + e + up * y, c + e + up * (y + 1.7), c - e + up * (y + 1.7), uvc('dormer', 0, 1, 0, 1), T, n=-inw)
            S.quad(c - e * 1.15 + up * (y + 1.72) - inw * .1, c + e * 1.15 + up * (y + 1.72) - inw * .1, c + e * 1.15 + up * (y + 1.86) + inw * 1.0, c - e * 1.15 + up * (y + 1.86) + inw * 1.0, R_, Tr)
        for u in (.03, .97):
            if r.random() < .8: c = f(u, r.uniform(.25, .75), 0); L, W_ = inw * r.uniform(.9, 1.9), t * .32; y0, y1 = h + m - .6, h + m + r.uniform(1.6, 2.8); C = [c - L - W_, c + L - W_, c + L + W_, c - L + W_]; [S.quad(C[i] + up * y0, C[(i + 1) % 4] + up * y0, C[(i + 1) % 4] + up * y1, C[i] + up * y1, P_, Tp) for i in range(4)] if np.cross(C[1] - C[0], up) @ (C[0] - c) > 0 else [S.quad(C[(i + 1) % 4] + up * y0, C[i] + up * y0, C[i] + up * y1, C[(i + 1) % 4] + up * y1, P_, Tp) for i in range(4)]; S.quad(*[q + up * y1 for q in (C if np.cross(C[1] - C[0], C[3] - C[0])[1] > 0 else C[::-1])], P_, Tp * .4, n=up)
    else:                                                            # what is left inside: floors that hang, rafters, dark
        for y in np.arange(3.6, max(H) - 1.5, 3.4):
            c0, c1 = sorted(r.random(2)); 
            if c1 - c0 > .25: S.quad(f(c0, .02, y), f(c1, .02, y + r.normal(0, .25)), f(c1, .98, y + r.normal(0, .25)), f(c0, .98, y), uvc('rubble', 0, .5, 0, .5), Tp * .8, 2, 1, n=up); S.quad(f(c0, .98, y - .25), f(c1, .98, y - .25), f(c1, .02, y - .25), f(c0, .02, y - .25), uvc('rubble', 0, .5, 0, .5), Tp * .4, 1, 1, n=-up)
        S.quad(f(.02, .02, .8 + 2.2 * dmg), f(.98, .02, .8 + 2.2 * dmg), f(.98, .98, .8 + 3.0 * dmg), f(.02, .98, .8 + 3.0 * dmg), uvc('rubble', 0, 1, 0, 1), np.array([.62, .57, .52]) * tone, 3, 2, n=up)
        if r.random() < .5: [S.quad(f(u, 0, h * .62), f(u + .012, 0, h * .62), f(u + .012, .5, h * .62 + 4.2), f(u, .5, h * .62 + 4.2), uvc('party', 0, .05, 0, .3), np.array([.10, .08, .07]), n=unit(up - inw)) for u in np.arange(.08, .95, .11) if r.random() < .6]

def heap(k, r, x, z, R, h, seed):                                      # a house that came down
    n = 8; g = np.linspace(-1, 1, n); u, v = np.meshgrid(g, g); X, Z = x + u.ravel() * R, z + v.ravel() * R; e = np.clip(1 - np.hypot(u, v).ravel() * .98, 0, 1); y = ground(X, Z) - .35 + h * e ** .75 * (1 + .55 * vn(np.stack([X * .23, 0 * X + seed, Z * .23], -1), 21)) + .5 * e * vn(np.stack([X * .8, 0 * X, Z * .8], -1), 22); P = np.c_[X, y, Z]; I = []
    for j in range(n - 1):
        for i in range(n - 1): a = j * n + i; I += [(a, a + n + 1, a + 1), (a, a + n, a + n + 1)]
    I = np.array(I); F = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); I = I[(e[I] > 0).any(1)]; N = np.zeros_like(P); [np.add.at(N, I[:, a], np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])) for a in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); N[:, 1] = np.abs(N[:, 1]) + 1e-3; x0, y0, w, hh = FR['rubble'][:4]; U = np.c_[(x0 + 2 + (.5 + .5 * u.ravel()) * (w - 4)) / AW, (y0 + 2 + (.5 + .5 * v.ravel()) * (hh - 4)) / AH]; return P, N, U, I

def build():
    k = Kit(dict(street=6., painto=1.)); r = np.random.default_rng(3385); S = Soup(); k.fires = []; k.fly = []; k.tops = []
    # ---------- streets ----------
    for sg in (-1, 1):
        gx, gz = np.meshgrid(np.linspace(X0, X1, 80), np.linspace(Z0, Z1, 60)); X, Z = gx.ravel(), sg * gz.ravel(); Y = ground(X, Z); n = gx.shape[1]; a = (np.arange(gx.shape[0] - 1)[:, None] * n + np.arange(n - 1)).ravel(); I = np.stack([a, a + 1, a + n + 1, a, a + n + 1, a + n], -1).reshape(-1, 3); P = np.c_[X, Y, Z]; F = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); I[F[:, 1] < 0] = I[F[:, 1] < 0][:, ::-1]; N = np.zeros_like(P); F = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); [np.add.at(N, I[:, q], F) for q in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True); hh = np.array([hit(a, b) for a, b in zip(X, Z)]); T = np.array([.95, .92, .88]) * (.8 + .35 * vn(np.stack([X / 23, 0 * X, Z / 23], -1), 11))[:, None] * (1 - .55 * np.clip(hh, 0, 1))[:, None]; k.add('street', P, N, np.c_[X / 6, Z / 6], I, tint=T, cast=False)
    # ---------- blocks ----------
    BX, BZ, SW = 84., 58., 11.; tow = []
    for sg in (-1, 1):
        for iz, z in enumerate([19.] + list(np.arange(Z0 + 6, Z1 - 30, BZ + SW))):                  # the first row carries the boulevard itself on westwards
            for x in np.arange(X0 + 20 + (iz % 3) * 21, X1 - 20 if iz else -70, BX + SW):
                x1 = min(x + BX * r.uniform(.8, 1), X1 - 6 if iz else -37); z1 = z + (BZ if iz else 38)
                if x1 - x < 34: continue
                C = [np.array(warp(a, sg * b)) for a, b in ((x, z), (x1, z), (x1, z1), (x, z1))]; mid = sum(C) / 4
                if iz and r.random() < .19 and hit(*mid) < .05 and math.hypot(mid[0] - 80, mid[1]) > 150: tow.append((mid, r.uniform(20, 30), r.uniform(62, 168))); continue
                if sg < 0: C = C[::-1]
                ctr = V3(mid[0], 0, mid[1]); hs = []
                for e in range(4):
                    a, b = C[e], C[(e + 1) % 4]; L = np.linalg.norm(b - a); t = (b - a) / L; u = 0. if e % 2 == 0 else 12.5; end = L if e % 2 == 0 else L - 12.5; inw = np.array([-t[1], t[0]]); inw = inw if inw @ (mid - a) > 0 else -inw
                    while u < end - 6:
                        w = min(r.uniform(9, 19), end - u); w = end - u if end - u - w < 7 else w; p, q = a + t * u, a + t * (u + w); u += w; m = (p + q) / 2 + inw * 6; hz = hit(*m); y = float(ground(np.array([m[0]]), np.array([m[1]]))[0])
                        if hz > .62: continue
                        roll = r.random() + hz * 1.3 + .22 * ss(330, 470, max(abs(m[1]), -m[0] * 1.05))
                        if roll > 1.02 or hz > .42: hs.append((m, w)); continue
                        dmg = 0. if roll < .60 else r.uniform(.2, .85); h = r.uniform(12.5, 20.5) if r.random() < .85 else r.uniform(8, 11); kind = NAMES[int(r.integers(0, len(NAMES)))]; h = min(h, FR[kind][5] - .2); house(S, r, V3(p[0], 0, p[1]), V3(q[0], 0, q[1]), V3(inw[0], 0, inw[1]), r.uniform(10.5, 12.5), h, kind, dmg, 0); 
                        if dmg > .3 and r.random() < .16: k.fires.append([float(m[0]), 4. + 6 * r.random(), float(m[1]), r.uniform(3, 6)])
                for m, w in hs: P, N, U, I = heap(k, r, m[0], m[1], w * .72 + 3, r.uniform(2.2, 5.5), len(k.parts)); k.add('quarter', P, N, U, I, tint=np.array([.78, .73, .67]) * r.uniform(.7, 1.05) * (1 - .5 * min(1, hit(*m))))
                xs, zs = [c[0] for c in C], [c[1] for c in C]; k.fly.append([round(v, 1) for v in (min(xs), 0, min(zs), max(xs), 17, max(zs))])
    F = Soup(); far = lambda x, z: x < X0 or abs(z) > Z1
    for x in np.arange(-930, 140, 88.):
        for z in np.arange(-930, 931, 66.):
            z0 = z + 6 * vn(V3(x * .01, 1., z * .01), 3) * 3; x0 = x + 18 * float(vn(V3(x * .008, 2., z * .008), 4))
            if not (x0 + 70 < X0 or abs(z0 + 27) - 27 > Z1) or r.random() < .13: continue
            w, d, h = r.uniform(58, 74), r.uniform(42, 54), r.uniform(12, 18); T = np.array([1, .96, .9]) * r.uniform(.5, .9); f = NAMES[int(r.integers(0, len(NAMES)))]; C = [V3(x0, 0, z0), V3(x0 + w, 0, z0), V3(x0 + w, 0, z0 + d), V3(x0, 0, z0 + d)]; ct = V3(x0 + w / 2, 0, z0 + d / 2)
            for i in range(4): a, b = C[i], C[(i + 1) % 4]; m_ = (a + b) / 2 - ct; F.quad(a, b, b + V3(0, h, 0), a + V3(0, h, 0), uvc(f, 0, 1, .25, 1), T, 1, 2, n=unit(m_ * [abs(m_[0]) > 1 and i % 2 == 1, 0, i % 2 == 0])); q = .14; F.quad(a + V3(0, h, 0), b + V3(0, h, 0), b + (ct - b) * q + V3(0, h + 4, 0), a + (ct - a) * q + V3(0, h + 4, 0), uvc('zinc', 0, 1, 0, 1), T, n=unit(unit(m_) + [0, 1, 0]))
            F.quad(*[c + (ct - c) * .14 + V3(0, h + 4, 0) for c in C], uvc('rubble', 0, 1, 0, 1), T * .45, n=V3(0, 1, 0))
    F.out(k, 'quarter')
    for x0, x1, z0, z1 in ((-960, X0, -960, 960), (X0, X1, Z1, 960), (X0, X1, -960, -Z1)):
        gx, gz = np.meshgrid(np.linspace(x0, x1, 14), np.linspace(z0, z1, 14)); P = np.c_[gx.ravel(), 0 * gx.ravel() + .02, gz.ravel()]; a = (np.arange(13)[:, None] * 14 + np.arange(13)).ravel(); I = np.stack([a, a + 15, a + 1, a, a + 14, a + 15], -1).reshape(-1, 3); k.add('street', P, np.tile([0, 1., 0], (len(P), 1)), P[:, [0, 2]] / 6, I, tint=(.8, .77, .73), cast=False)
    # ---------- towers ----------
    for m, w, h in tow:
        d = w * r.uniform(.7, 1.1); cut = h * (1 if r.random() < .3 else r.uniform(.55, .95)); a0 = r.random() * .5; R_ = yaw(a0); n = 6; f = 'grid' if r.random() < .6 else 'grid2'; T = np.array([1, .98, .95]) * r.uniform(.7, 1.05); xs = np.linspace(-1, 1, n + 1); top = lambda u, v: cut * (1 - (.22 * abs(float(vn(V3(u * 1.7 + h, 3., v * 1.7), 31))) + .10 * float(vn(V3(u * 5, h, v * 5), 32))) * (cut < h)); Hf = max(4, int(h / 17)); c = V3(m[0], 0, m[1])
        for ax, s_ in ((0, 1), (0, -1), (1, 1), (1, -1)):
            for i in range(n):
                q = []; um = (xs[i] + xs[i + 1]) / 2; y1 = cut if cut >= h else math.floor(top(*((um, s_) if ax == 0 else (s_, um))) / 3.4) * 3.4
                for u in (xs[i], xs[i + 1]): p = (u, s_) if ax == 0 else (s_, u); q.append((c + R_ @ V3(p[0] * w / 2, 0, p[1] * d / 2), y1))
                nn = R_ @ (V3(0, 0, s_) if ax == 0 else V3(s_, 0, 0)); (pa, ya), (pb, yb) = q; o = S.n; cell = FR[f]
                for j in range(Hf + 1):
                    for p, y1, uu in ((pa, ya, i / n), (pb, yb, (i + 1) / n)): y = y1 * j / Hf; vv = (y / 34.) ; S.P.append(p + V3(0, y, 0)); S.N.append(nn); S.U.append([uu, vv]); S.T.append(T * (.6 + .4 * min(1, y / 12)) * (1 - .6 * ss(cut * .86, cut, y) * (cut < h)))
                S.ladder(o, Hf, nn); S.n += 2 * (Hf + 1); S.tow = getattr(S, 'tow', []) + [(o, S.n, f)]
        lid = cut * (.80 if cut < h else 1); S.quad(*[c + R_ @ V3(a * w / 2, lid, b * d / 2) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))], uvc('rubble', 0, 1, 0, 1), np.array([.4, .38, .36]), 3, 3, n=V3(0, 1, 0)); k.fly.append([round(float(v), 1) for v in (m[0] - w * .6, 0, m[1] - d * .6, m[0] + w * .6, cut, m[1] + d * .6)]); k.tops.append([round(float(v), 1) for v in (m[0], cut, m[1], w * .5)])
        if r.random() < .45: k.fires.append([float(m[0] - w * .5), float(cut * r.uniform(.4, .85)), float(m[1]), r.uniform(8, 13)])
    # tower fronts repeat, so they get their own cell-wrapped uv
    U = np.array(S.U)
    for a, b, f in getattr(S, 'tow', []): x, y, w, h = FR[f][:4]; q = U[a:b].copy(); base = np.floor(q[:, 1].min()); q[:, 1] -= base; U[a:b] = np.c_[(x + 1 + q[:, 0] * (w - 2)) / AW, q[:, 1]]; U[a:b, 1] = (y + 1 + (np.where(np.arange(b - a) // 2 % 2 == 0, 0., 1.)) * (h - 2)) / AH
    S.U = list(U); S.out(k, 'quarter')
    k.panel((0, -5, 1), (1, 0, 0), (0, 0, -1), 'street', 4, cast=False)
    for a, b, R in CR: k.fires += [[a + R * .2 * math.cos(q), .6, b + R * .2 * math.sin(q), R * .10] for q in (0., 2.3, 4.2)]
    return k
MATS = dict(street=dict(tex='street', out=1, big=1), quarter=dict(tex='quarterart.png', rough=.82, out=1, two=1))
GROUPS = dict(main=dict(world=True, sun=True, sundirect=True), fire=dict())
EYE = (0., 60., 200.); BOX = (X0, 0, -Z1, X1, 200, Z1); CAP = 4.
def extra(k): return dict(fires=[[round(v, 1) for v in f] for f in k.fires], tops=k.tops)
def stand(S):
    import builtins; S.context([(-30, 0, -46, 160, 17, -19, (.32, .29, .25)), (-30, 0, 19, 160, 17, 46, (.32, .29, .25)), (-700, -1.2, -60, 300, -.02, 60, (.05, .05, .05)), (200, 0, -16, 236, 15, 16, (.1, .1, .1))]); L = {}
    for x, y, z, s in build.k.fires: L[S.light('POINT', (x, y + 2.5, z), 700 * s ** 1.6, (1, .36, .09), .8)] = 'fire'
    return L
_b = build
def build(): k = _b(); build.k = k; k.solid = k.fly; return k
