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
    # low buildings, a tank farm, light poles along the road
    for x, z, w, d_, h, c in ((345, -150, 44, 18, 9, W), (400, -118, 26, 30, 13, (.48, .46, .42)), (352, -210, 60, 22, 7, (.44, .43, .41)), (470, -90, 34, 16, 8, W), (320, 118, 30, 46, 10, (.50, .48, .44)), (455, 226, 24, 60, 8, W), (322, 205, 18, 26, 14, (.40, .38, .35))):
        k.box((x, h / 2, z), (w, h, d_), 'painto', .1, tint=c); k.box((x, h + .3, z), (w + .8, .6, d_ + .8), 'painto', .05, tint=np.asarray(c) * .7); [k.box((x - w / 2 - .05, y, z), (.12, 1.3, d_ - 3), 'wino', .01, tint=(1, 1, 1) if (i + int(x)) % 3 == 0 else (.03, .03, .035)) for i, y in enumerate(np.arange(2.2, h - 1, 3.4))]; [k.box((x + rr(-w / 3, w / 3), h + 1.3, z + rr(-d_ / 3, d_ / 3)), (rr(2, 5), 1.6, rr(2, 4)), 'galvo', .05) for _ in range(3)]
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
