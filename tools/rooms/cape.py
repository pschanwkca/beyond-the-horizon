# The cape: what stands on the skyline behind building 07. The Vehicle Assembly Building, a mobile launcher on its crawler with the last
# rocket on it, two deep-space dishes (all from NASA 3D Resources), tanks, lightning towers, the crawlerway. Far away, so light and coarse.
import numpy as np, math, os
from kit import *
from props import Prop
import lab
from lab import STEEL, CRANE, NAVY
PR = lab.PR; TILES = dict(lab.TILES, gravel=24.); W = (.70, .69, .66)
C1 = lambda x, y, w, h: (lambda U: np.c_[(x + 1 + np.mod(U[:, 0], 1.0000001) * (w - 2)) / 1024, (y + 1 + np.mod(U[:, 1], 1.0000001) * (h - 2)) / 1024])
def lattice(k, p, w0, w1, h, n, mat, tint, q=.35):                      # a square mast of angles
    x, y, z = p; c = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; w = lambda t: (w0 + (w1 - w0) * t) / 2
    for a, b in c: k.bar((x + a * w0 / 2, y, z + b * w0 / 2), (x + a * w1 / 2, y + h, z + b * w1 / 2), q, q, mat, .01, seg=6, tint=tint, cap=False)
    for i in range(n):
        t, t2 = i / n, (i + 1) / n
        for j in range(4): a, b = c[j], c[(j + 1) % 4]; A = V3(x + a[0] * w(t), y + h * t, z + a[1] * w(t)); B = V3(x + b[0] * w(t2), y + h * t2, z + b[1] * w(t2)); B2 = V3(x + b[0] * w(t), y + h * t, z + b[1] * w(t)); k.bar(A, B, q * .6, q * .6, mat, .01, seg=1, tint=tint, cap=False); k.bar(A, B2, q * .6, q * .6, mat, .01, seg=1, tint=tint, cap=False)
def build():
    k = Kit(TILES); r = k.r; rr = lambda a, b: a + (b - a) * r.random(); P_ = lambda n, **q: Prop(PR + n + '.json', **q)
    vab = P_('vab', deg=20); G = (.42, .43, .44); vab.put(k, (650, -.5, -275), (1, 160.), lambda n: ('capeo', (1, 1, 1), C1(0, 0, 768, 768)) if n.startswith('lambert7') else ('painto', {'lambert9': (.30, .31, .33), 'lambert8': W, 'lambert10': (.33, .34, .35), 'lambert6': (.05, .05, .055), 'lambert4': (.62, .61, .58), 'lambert5': (.10, .11, .13)}.get(n.split('SG')[0], (.55, .54, .52))), ry=2.45)
    # the launcher on its crawler, the last Saturn-class rocket still on it
    L = (590, 0, 215); a = -.55; P_('crawler', deg=30).put(k, L, 40, lambda n: ('painto', (.34, .33, .31) if n.startswith('lambert5') else (.44, .43, .40)), ry=a); M = V3(*L) + [0, .76, 0]
    ml = P_('ml', deg=30); ml.put(k, M, (1, 118), lambda n: ('capeo', (1.15, 1.1, 1.05), C1(768, 0, 256, 256)) if 'rail' not in n else None, ry=a, pre=None)
    s5 = P_('saturn', deg=30); B = {'initialShadingGr': (.05, .05, .055), 'blinn3SG': (.40, .06, .04)}
    s5.put(k, M + yaw(a) @ V3(*ROCKET), (1, 104), lambda n: ('painto', B.get(n, W)), ry=.3, pre=None)
    # dishes, one still pointing at Mars, one that has given up
    D = lambda n: ('painto', (.60, .60, .58)); d = P_('dsn34', deg=30); d.put(k, (392, 0, 172), (1, 40), D, ry=2.2); d.put(k, (356, -3, 262), (1, 40), D, ry=.8, rz=.16)
    # hydrogen spheres, oxygen tank, the water tower that drowns the noise
    for x, z, R in ((512, 98, 10.5), (540, 122, 10.5)): k.lathe([(R * math.sin(t), R - R * math.cos(t)) for t in np.linspace(.02, math.pi - .02, 15)], 26, 'painto', (x, 5.5, z), tint=(.72, .71, .68), cap=False); [k.cyl((x + math.cos(q) * R * .82, 0, z + math.sin(q) * R * .82), (x + math.cos(q) * R * .95, 5.5 + R, z + math.sin(q) * R * .95), .35, 'painto', 6, cap=False, tint=(.55, .54, .52)) for q in np.arange(0, 6.2, .785)]
    k.lathe([(0, 0), (4, 0), (4, 16), (3, 18), (0, 19)], 24, 'painto', (486, 0, 128), tint=W, cap=False); k.lathe([(4.5, 0), (3.2, 60), (6, 68), (8, 73), (8, 82), (5, 87), (0, 89)], 26, 'painto', (700, 0, 128), tint=(.62, .61, .58), cap=False)
    for x, z in ((548, 150), (652, 178), (560, 292)): lattice(k, (x, 0, z), 9, 2.2, 150, 22, 'galvo', (1, 1, 1), .5); k.cyl((x, 150, z), (x, 176, z), .7, 'painto', 8, r1=.3, tint=(.8, .8, .78)); 
    T = [V3(548, 175, 150), V3(652, 175, 178), V3(560, 175, 292)]; [k.tube(sag(T[i], T[(i + 1) % 3], 9, 12), .12, 'galvo', 3, 1) for i in range(3)]
    lattice(k, (330, 0, -96), 5, 1.6, 74, 16, 'painto', (.42, .07, .04), .3); lattice(k, (452, 0, -215), 5, 1.6, 90, 18, 'painto', (.42, .07, .04), .3)
    # low buildings: offices, laboratories, workshops, each with what collects on a roof in forty years
    A = lambda x0, y0, w, h: (lambda u, v: ((x0 + 1.5 + u * (w - 3)) / 1024, (768 + y0 + 1.5 + (1 - v) * (h - 3)) / 1024)); FRONT = dict(office=(A(0, 0, 512, 128), 12.), lab=(A(512, 0, 512, 128), 12.), shed=(A(0, 128, 512, 128), 12.)); ROOF = A(512, 128, 512, 128)
    def sheet(a, eu, ev, uv, tint, nu, nv, n, u0=0., u1=1., v0=0., v1=1.):   # a wall or a roof: a grid fine enough to hold its light
        a, eu, ev = V3(*a), V3(*eu), V3(*ev); i, j = np.meshgrid(np.arange(nu + 1) / nu, np.arange(nv + 1) / nv); i, j = i.ravel(), j.ravel(); P = a + i[:, None] * eu + j[:, None] * ev; U = np.array([uv(u0 + (u1 - u0) * p, v0 + (v1 - v0) * q) for p, q in zip(i, j)]); T = np.array([t for y in range(nv) for x_ in range(nu) for t in ((y * (nu + 1) + x_, y * (nu + 1) + x_ + 1, (y + 1) * (nu + 1) + x_ + 1), (y * (nu + 1) + x_, (y + 1) * (nu + 1) + x_ + 1, (y + 1) * (nu + 1) + x_))]); g = np.cross(eu, ev) @ V3(*n)
        if g < 0: T = T[:, ::-1]
        k.add('capeo', P, np.tile(unit(V3(*n)), (len(P), 1)), U, T, tint=tint)
    def block(x, z, w, d_, h, kind, tint=(1, 1, 1), burnt=0.):
        uv, fh = FRONT[kind]; t = np.asarray(tint) * (1 - .55 * burnt); v1 = min(1, h / fh); cell = 3.
        for (px, pz, ux, uz, L, n) in ((x - w / 2, z - d_ / 2, 1, 0, w, (0, 0, -1)), (x + w / 2, z + d_ / 2, -1, 0, w, (0, 0, 1)), (x + w / 2, z - d_ / 2, 0, 1, d_, (1, 0, 0)), (x - w / 2, z + d_ / 2, 0, -1, d_, (-1, 0, 0))):
            q = 0.
            while q < L - .1: s = min(48., L - q); u0 = 0 if s > 47 else rr(0, 1 - s / 48.); sheet((px + ux * q, 0, pz + uz * q), (ux * s, 0, uz * s), (0, h, 0), uv, t, max(2, int(s / cell)), max(2, int(h / 2.6)), n, u0, u0 + s / 48., 0, v1); q += s
        nx, nz = max(1, int(round(w / 48))), max(1, int(math.ceil(d_ / 12))); [sheet((x - w / 2 + w * i / nx, h - .5, z - d_ / 2 + d_ * j / nz), (w / nx, 0, 0), (0, 0, d_ / nz), ROOF, t * 1.05, max(2, int(w / nx / 2.6)), max(2, int(d_ / nz / 2.6)), (0, 1, 0), rr(0, .1), rr(.9, 1), 0, 1) for i in range(nx) for j in range(nz)]
        c = t * (.60, .58, .54); [k.box((bx, h - .1, bz), (bw, .85, bd), 'painto', .04, tint=c) for bx, bz, bw, bd in ((x, z - d_ / 2, w + .5, .36), (x, z + d_ / 2, w + .5, .36), (x - w / 2, z, .36, d_ + .5), (x + w / 2, z, .36, d_ + .5))]
        G_ = (.50, .50, .48); y = h - .5
        for _ in range(int(w * d_ / 90) + 2):
            ax, az = x + rr(-w * .38, w * .38), z + rr(-d_ * .36, d_ * .36); q = r.random()
            if q < .40: s = rr(1.4, 3.2); k.box((ax, y + .85, az), (s, 1.5, rr(1.2, 2.4)), 'painto', .06, tint=np.asarray(G_) * rr(.7, 1.15) * (1 - .5 * burnt)); k.cyl((ax, y + 1.6, az), (ax, y + 1.85, az), .52, 'painto', 12, tint=(.20, .20, .20))
            elif q < .62: L = rr(4, 10); dx = r.random() < .5; k.box((ax, y + .55, az), (L if dx else .7, .6, .7 if dx else L), 'galvo', .05, tint=(1, 1, 1))
            elif q < .84: k.cyl((ax, y, az), (ax, y + rr(.8, 1.9), az), rr(.14, .34), 'galvo', 10); 
            else: k.cyl((ax, y, az), (ax, y + rr(4, 8), az), .05, 'galvo', 5, cap=False)
        if h > 8: k.box((x + w * .3, y + 1.7, z + d_ * .22), (4.6, 3.3, 3.6), 'painto', .08, tint=t * (.55, .53, .49)); k.box((x + w * .3 - 2.35, y + 1.2, z + d_ * .22), (.1, 2.1, 1.0), 'painto', .01, tint=(.16, .20, .22))
        if kind == 'office': sx = x - w / 2 + min(w * .5, 20.3); k.box((sx, 3.1, z - d_ / 2 - 1.3), (4.4, .24, 2.6), 'painto', .04, tint=(.55, .53, .49)); [k.cyl((sx + e, 0, z - d_ / 2 - 2.3), (sx + e, 3.0, z - d_ / 2 - 2.3), .09, 'galvo', 8, cap=False) for e in (-1.9, 1.9)]
    for q in ((345, -150, 44, 18, 9, 'office', (1.05, 1.03, 1.)), (400, -118, 26, 30, 12, 'lab'), (352, -210, 60, 22, 7.6, 'shed', (.9, .92, .92)), (470, -90, 34, 16, 8, 'office', (.95, .92, .86)), (320, 118, 30, 46, 11, 'shed', (1., .97, .92), .55), (455, 226, 24, 60, 8, 'lab', (1.05, 1.05, 1.05)), (322, 205, 18, 26, 12, 'office', (.82, .80, .78), .4), (560, -360, 60, 24, 12, 'office'), (430, -345, 46, 70, 11, 'shed', (.95, .95, 1.)), (700, -420, 40, 26, 9, 'lab', (.9, .9, .95)), (795, 40, 26, 14, 6, 'shed')): block(*q)
    # cars that nobody came back for
    for cx, cz, n, dx in ((345, -120, 9, 1), (395, -160, 7, 1), (470, -118, 11, 1), (345, 160, 7, 1), (485, 240, 8, 0), (520, -330, 14, 1), (480, -430, 18, 1), (640, -440, 14, 1)):
        for i in range(n):
            if r.random() < .35: continue
            a = (cx + (i - n / 2) * 5.6 + rr(-.3, .3), cz + rr(-6, 6)) if dx else (cx + rr(-6, 6), cz + (i - n / 2) * 5.6); g = r.random(); tc = (.42, .42, .41) if g < .35 else (.06, .06, .065) if g < .62 else (.20, .035, .03) if g < .74 else (.05, .08, .15) if g < .86 else (.13, .12, .10); w, l = (1.8, 4.4); k.box((a[0], .62, a[1]), (w, .62, l), 'painto', .18, tint=tc); k.box((a[0], 1.12, a[1] + .1), (w * .86, .52, l * .5), 'painto', .2, tint=(.03, .035, .04)); k.box((a[0], .28, a[1]), (w * .96, .3, l * .82), 'painto', .05, tint=(.02, .02, .02))
    for i in range(9): x = 300 + i * 38; z = -62 if i % 2 else 66; k.cyl((x, 0, z), (x, 12, z), .16, 'galvo', 6, r1=.09, cap=False); k.bar((x, 12, z), (x, 12.3, z - np.sign(z) * 2.6), .1, .1, 'galvo', .01)
    # the road out to it, straight at the thing in the sky
    f = k.panel((300, .05, 21), (258, 0, 0), (0, 0, -8), 'conco', .5, cell=12., cast=False); f['T'] = np.tile([.40, .385, .36], (len(f['P']), 1))
    # crawlerway: two lanes of river gravel
    way = [V3(610, 0, -190), V3(566, 0, -90), V3(560, 0, 40), V3(574, 0, 130), V3(590, 0, 215)]; c = catmull(np.array(way), 8); dd = np.gradient(c, axis=0); nn = np.stack([-dd[:, 2], 0 * dd[:, 0], dd[:, 0]], 1); nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    for o in (-13, 13): P = np.concatenate([np.stack([c[i] + nn[i] * (o - 6), c[i] + nn[i] * (o + 6)]) for i in range(len(c))]); P[:, 1] = .15; T = np.array([q for i in range(len(c) - 1) for q in ((2 * i, 2 * i + 1, 2 * i + 3), (2 * i, 2 * i + 3, 2 * i + 2))]); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); T[g[:, 1] < 0] = T[g[:, 1] < 0][:, ::-1]; k.add('conco', P, np.tile([0, 1., 0], (len(P), 1)), P[:, [0, 2]] / 8, T, tint=(.62, .58, .50))
    return k
ROCKET = (0, 14.5, 0)
_o = lambda d, **q: dict(d, out=1, **q); L_ = lab.MATS
MATS = dict(painto=dict(L_['painto']), conco=L_['conco'], galvo=_o(L_['galv']), capeo=dict(tex='capeart.png', rough=.7, out=1), wino=dict(emit=1.5, show=1.1, color=(1, .70, .42), rough=.2, out=1))
GROUPS = dict(main=dict(world=True, sun=True), fire=dict())
EYE = (300., 2., 0.); BOX = (300, 0, -400, 760, 180, 400); CAP = 4.
def stand(S): S.context([(100, -1.6, -900, 1400, -.6, 900, (.10, .095, .09))]); return {S.light('POINT', (640, 40, -160), 120000, (1, .38, .10), 6): 'fire'}
