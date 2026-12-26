# Building 07, the RJ-7 laboratory: an old aircraft hangar at NASA's east-coast launch site, left in a hurry ten minutes ago.
# Game coordinates. The west door is x 200, z -5..5, 7 m high; the pack stands at (216, 0); the hole in the roof is over it.
import numpy as np, math, os
from kit import *
from props import Prop, cell
from shop import picture as _pic
PR = os.environ.get('PROPS', '/home/claude/b/pr/')
TILES = dict(epoxy=4., cmu=1.6, liner=1.2, paint=1., conc=3., galv=1., fabric=.5, foil=1.2, apron=6.)
X0, X1, ZW, EH, RH = 200., 236., 16., 12.6, 15.6
FX = [200.35, 206, 212, 218, 224, 230, 235.65]                                    # the frames
STEEL, CRANE, NAVY, CREAM, OLIVE = (.115, .15, .19), (.80, .46, .045), (.03, .07, .19), (.74, .72, .66), (.17, .19, .13)
ART = dict(t1=(0, 0, 512, 320), t2=(512, 0, 512, 320), t3=(1024, 0, 512, 320), evac=(1536, 0, 512, 320), map=(0, 320, 512, 512), board=(512, 320, 1024, 512), cork=(1536, 320, 512, 512), hv=(1024, 832, 512, 160), ear=(1536, 832, 512, 160), exit=(0, 896, 512, 160), test=(512, 896, 512, 160), panel=(0, 1056, 512, 512), rack=(512, 1056, 256, 512), photo=(1024, 992, 256, 320), n07=(1280, 992, 512, 512), sign=(0, 1568, 1024, 256), nasa=(1024, 1568, 1024, 256), crate=(0, 1824, 512, 224), foilA=(512, 1824, 224, 224), name=(736, 1824, 112, 224), eal=(848, 1824, 112, 112), slic=(848, 1936, 112, 112), clb=(960, 1824, 448, 224), pgt=(1408, 1824, 224, 224), banA=(1792, 992, 256, 576), banB=(1792, 992, 256, 576), **{f'nm{i}': (i * 128, 832, 128, 48) for i in range(8)})
def art(n): x, y, w, h = ART[n]; return (x + 1.5) / 2048, (y + 1.5) / 2048, (w - 3) / 2048, (h - 3) / 2048
def pic(k, n, c, w, h, ry=0, rx=0, mat='print', tint=None, d=.002, R=None):
    u, v, a, b = art(n)
    with k.at(c, ry, rx, 0, R=R): return k.add(mat, [[-w / 2, -h / 2, d], [w / 2, -h / 2, d], [w / 2, h / 2, d], [-w / 2, h / 2, d]], [[0, 0, 1]] * 4, [[u, v + b], [u + a, v + b], [u + a, v], [u, v]], [[0, 1, 2], [0, 2, 3]], tint=tint, cast=False)
AT = lambda n: (lambda U: np.c_[art(n)[0] + np.mod(U[:, 0], 1.0000001) * art(n)[2], art(n)[1] + np.mod(U[:, 1], 1.0000001) * art(n)[3]])
GC = lambda i: cell(i % 4 * 512 + 2, i // 4 * 512 + 2, 508, 508, 2048)
GOODS = {'Material #946230': 0, 'Material #945824': 1, 'Material #945816': 2, 'Material #946570': 3, 'Material #946571': 4, 'MaterialFBXASC032FBXASC035118': 5, 'Material #945789': 7, 'Car_body': 8, 'Car_wheel': 9}
def goods(pc=False): return lambda n: ('goods', (1, 1, 1), GC(6 if pc and n.startswith('MaterialFBX') else GOODS[n]))
def hole(x, z): a = math.atan2(z, x - 216); r = 5.3 + .55 * math.sin(a * 3 + 1) + .4 * math.sin(a * 7 + 2) + .3 * math.sin(a * 13); return math.hypot((x - 216) / 1.02, z / .98) < r
roofy = lambda z: RH - (RH - EH) * abs(z) / ZW

def build():
    k = Kit(TILES); r = k.r; rr = lambda a, b: a + (b - a) * r.random(); P_ = lambda n, **q: Prop(PR + n + '.json', **q)
    # ---------- floor: old resin, soot round the crater, tracks to the door ----------
    CR = (226.2, 9.0)
    def soot(P): d = np.hypot(P[:, 0] - CR[0], P[:, 2] - CR[1]); q = np.clip(1.25 - (d + .6 * np.sin(np.arctan2(P[:, 2] - CR[1], P[:, 0] - CR[0]) * 7)) / 5.2, 0, .86); h = np.hypot(P[:, 0] - 216, P[:, 2]); q2 = np.clip(1 - h / 7.5, 0, 1) * .22; return (1 - np.outer(q, [1, 1.0, 1.0])) * (1 - np.outer(q2, [.7, .8, .9]))
    f = k.panel((X0 - .2, .02, ZW), (X1 - X0 + .2, 0, 0), (0, 0, -2 * ZW), 'epoxy', 17, cell=.6, cast=False); f['T'] = soot(f['P'])
    line = lambda x0, z0, x1, z1, t=(.70, .46, .05): [k.add('paintl', *q, tint=t, cast=False) for q in [strip(x0, z0, x1, z1)]]
    def strip(x0, z0, x1, z1, y=.026):
        n = max(1, round(max(x1 - x0, z1 - z0) / 1.2)); lx = x1 - x0 > z1 - z0; P = [];
        for i in range(n + 1): t = i / n; P += [(x0 + (x1 - x0) * t, y, z0), (x0 + (x1 - x0) * t, y, z1)] if lx else [(x0, y, z0 + (z1 - z0) * t), (x1, y, z0 + (z1 - z0) * t)]
        T = [q for i in range(n) for q in ((2 * i, 2 * i + 1, 2 * i + 3), (2 * i, 2 * i + 3, 2 * i + 2))]; P = np.array(P, float); T = np.array(T); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); T[g[:, 1] < 0] = T[g[:, 1] < 0][:, ::-1]; return P, np.tile([0, 1, 0], (len(P), 1)), P[:, [0, 2]], T
    for z in (-4.6, 4.6): line(200.2, z - .07, 212.6, z + .07); line(219.4, z - .07, 235.4, z + .07)
    for x0, z0, x1, z1 in ((212.4, -3.7, 219.6, -3.45), (212.4, 3.45, 219.6, 3.7), (212.4, -3.45, 212.65, 3.45), (219.35, -3.45, 219.6, 3.45)):       # hazard frame round the stand
        L = max(x1 - x0, z1 - z0); n = int(L / .28)
        for i in range(n): a, b = i / n, (i + .5) / n; line(x0 + (x1 - x0) * a if x1 - x0 > .5 else x0, z0 + (z1 - z0) * a if z1 - z0 > .5 else z0, x0 + (x1 - x0) * b if x1 - x0 > .5 else x1, z0 + (z1 - z0) * b if z1 - z0 > .5 else z1)
    for x in np.arange(202, 212, 2.4): line(x, 7.6, x + 1.2, 7.7, (.55, .55, .53))
    # ---------- walls: block to head height and over, ribbed sheet above, steel in front of it ----------
    lo = 3.2
    def wall(o, u, L, y0, y1, mat, dens=11, tint=None, flip=False, hole=None, cl=None): k.panel((o[0], y0, o[1]), (u[0] * L, 0, u[1] * L), (0, y1 - y0, 0), mat, dens, cell=cl, hole=hole, tint=tint, flip=flip, cast=False)
    for z, fl in ((-ZW, False), (ZW, True)): wall((X0, z), (1, 0), X1 - X0, 0, lo, 'cmu', 10, (1.12, 1.12, 1.10), fl); wall((X0, z), (1, 0), X1 - X0, lo, EH, 'liner', 6, None, fl)
    for a, b in ((-ZW, -5), (5, ZW)): wall((X0 + .05, b), (0, -1), b - a, 0, lo, 'cmu', 10, (1.12, 1.12, 1.10)); wall((X0 + .05, b), (0, -1), b - a, lo, 7.05, 'liner', 8)
    def trim(p, d=.02): p['P'][:, 1] = np.minimum(p['P'][:, 1], np.array([roofy(z) for z in p['P'][:, 2]]) + d); return p
    gable = lambda x, fl, wn: trim(k.panel((x, 7.05 if x < 210 else 0, ZW if not fl else -ZW), (0, 0, (-2 if not fl else 2) * ZW), (0, (RH - 7.05) if x < 210 else RH, 0), 'liner', 6, cell=.5 if x > 210 else 1.0, hole=wn, cast=False))
    gable(X0 + .05, False, lambda u, v: v + 7.05 > roofy(ZW - u) + .4)
    WY0, WY1, WZ = 3.4, 11.4, 7.0
    gable(X1 - .05, True, lambda u, v: v > roofy(-ZW + u) + .4 or (abs(-ZW + u) < WZ and WY0 < v < WY1)); wall((X1 - .08, -ZW), (0, 1), 2 * ZW, 0, lo, 'cmu', 10, (1.12, 1.12, 1.10), False)
    for z, s in ((-ZW + .012, 1), (ZW - .012, -1)): k.boxc(X0 + .1, 1.16, min(z, z + s * .004), X1 - .1, 1.34, max(z, z + s * .004), 'paint', .0005, tint=NAVY, cast=False)
    for x, s in ((X0 + .062, 1), (X1 - .092, -1)):
        for a, b in ((-ZW + .1, -5.2), (5.2, ZW - .1)) if s > 0 else ((-ZW + .1, ZW - .1),): k.boxc(min(x, x + s * .004), 1.16, a, max(x, x + s * .004), 1.34, b, 'paint', .0005, tint=NAVY, cast=False)
    # strip lights of polycarbonate high in the long walls
    for z, s in ((-ZW + .03, 0), (ZW - .03, math.pi)):
        for x in range(202, 234, 6): k.box((x + 2, 9.2, z), (4.2, 1.5, .02), 'poly', .001, tint=(1, 1, 1), cast=False); [k.bar((x - .1, y, z), (x + 4.1, y, z), .06, .07, 'paint', .003, tint=(.5, .5, .48), step=2) for y in (8.42, 9.98)]
    # ---------- frames ----------
    ib = ibeam(.46, .24, .02, .014); gb = channel(.18, .075, .006)
    for i, x in enumerate(FX):
        for s in (-1, 1):
            k.sweep(ib, (x, 0, s * (ZW - .30)), (x, EH - .05, s * (ZW - .30)), 'paint', up=(0, 0, 1), step=1.2, tint=STEEL); k.box((x, .03, s * (ZW - .30)), (.44, .05, .62), 'paint', .004, tint=STEEL); [k.cyl((x + a, .055, s * (ZW - .30) + b), (x + a, .10, s * (ZW - .30) + b), .016, 'steel', 6) for a in (-.17, .17) for b in (-.26, .26)]
            a0, a1 = V3(x, EH - .25, s * (ZW - .30)), V3(x, RH - .30, 0); cut = i in (2, 3)
            if cut: a1 = a0 + (a1 - a0) * (.60 if (i + (s > 0)) % 2 else .70)
            k.sweep(ib, a0, a1, 'paint', step=1.2, tint=STEEL, roll=0)
            k.add('paint', *gusset(x, EH, s, ZW), tint=STEEL)
            if cut and s > 0: k.sweep(ib, a1 + V3(.03, -.05, -.05), a1 + V3(.12, -3.1, -1.0), 'paint', step=1.0, tint=STEEL)     # the snapped rafter hangs by its flange
        for s in (-1, 1): k.cyl((x + (.4 if i == 0 else -.4), .0, s * (ZW - .12)), (x + (.4 if i == 0 else -.4), EH - .1, s * (ZW - .12)), .055, 'paint', 10, cap=False, rings=8, tint=(.5, .5, .48))
    for y in (3.25, 5.7, 7.9, 10.6):
        for s in (-1, 1): k.sweep(gb, (X0 + .1, y, s * (ZW - .06)), (X1 - .1, y, s * (ZW - .06)), 'paint', step=2., tint=(.40, .41, .40))
    for s in (-1, 1):                                                                  # purlins, sheet and insulation; open where the rock came through
        n = 11
        for j in range(n + 1):
            z = s * ZW * (1 - j / n) if j < n else 0; y = roofy(z) - .10; run = None
            for x in np.arange(X0 + .1, X1 + .01, .8):
                inside = hole(x, z) and abs(z) < 6
                if not inside and run is None: run = x
                if (inside or x > X1 - .85) and run is not None:
                    e = x if not inside else x + rr(-.2, .5); k.sweep(gb, (run, y, z), (min(e, X1 - .1), y, z), 'paint', step=2., tint=(.40, .41, .40)); run = None
                    if inside: k.sweep(gb, (e, y, z), (e + rr(.7, 1.6), y - rr(.4, 1.5), z + rr(-.2, .2)), 'paint', step=.8, tint=(.40, .41, .40))
        u = V3(X1 - X0, 0, 0); v = V3(0, RH - EH, -s * ZW); k.panel((X0, EH, s * ZW), u, v, 'foil', 5, cell=.45, hole=lambda a, b, s=s: hole(X0 + a, s * (ZW - b * ZW / math.hypot(ZW, RH - EH))), flip=s < 0, cast=False)
    for i in range(26):                                                                # torn sheet round the edge, bent down
        a = i / 26 * 6.283 + rr(-.1, .1); R0 = 5.3 + .55 * math.sin(a * 3 + 1) + .4 * math.sin(a * 7 + 2) + .3 * math.sin(a * 13); c = V3(216 + math.cos(a) * R0 * 1.03, 0, math.sin(a) * R0); c[1] = roofy(c[2]) + .02; L = rr(.7, 2.4); w = rr(.5, 1.3); o = V3(-math.cos(a), 0, -math.sin(a)); t = V3(-math.sin(a), 0, math.cos(a)); b = rr(.6, 1.35); tw = rr(-.5, .5); k.grid(lambda u, v, c=c, o=o, t=t, L=L, w=w, b=b, tw=tw: c + t * (u - .5) * w * (1 - .35 * v) + o * L * math.sin(b * v) / b + V3(0, -L * (1 - math.cos(b * v)) / b - .10 * v, 0) + V3(0, 1, 0) * tw * (u - .5) * v * w + .035 * math.sin(u * w / .2 * 6.283) * V3(0, 1, 0), 9, 5, 'liner', two=True, tint=(.75, .72, .68))
    for i in range(9): a = rr(0, 6.28); c = V3(216 + math.cos(a) * 5.1, 14.2, math.sin(a) * 5.0); L = rr(1.5, 6.0); k.tube([c, c + [rr(-.2, .2), -L * .4, rr(-.2, .2)], c + [rr(-.5, .5), -L * .8, rr(-.5, .5)], c + [rr(-.7, .7), -L, rr(-.7, .7)]], rr(.008, .02), 'rubber', 5, 4, tint=[(.03, .03, .03), (.45, .06, .03), (.05, .05, .06)][i % 3])
    # ---------- the great window: a steel grid full of holes, looking at the thing in the sky ----------
    for j in range(11): z = -WZ + j * 1.4; k.bar((X1 - .06, WY0, z), (X1 - .06, WY1, z), .055 if j % 5 else .12, .10, 'paint', .004, tint=(.07, .075, .08), step=1.4)
    for j in range(7): y = WY0 + j * 8 / 6; k.bar((X1 - .06, y, -WZ), (X1 - .06, y, WZ), .055 if j % 3 else .12, .10, 'paint', .004, tint=(.07, .075, .08), step=1.4)
    for i in range(10):
        for j in range(6):
            if r.random() < .42: continue
            z, y = -WZ + i * 1.4 + .7, WY0 + (j + .5) * 8 / 6; k.add('glass', [[X1 - .05, y - .63, z - .67], [X1 - .05, y - .63, z + .67], [X1 - .05, y + .63, z + .67], [X1 - .05, y + .63, z - .67]], [[-1, 0, 0]] * 4, [[0, 0], [1, 0], [1, 1], [0, 1]], [[0, 1, 2], [0, 2, 3]], cast=False)
    # ---------- the door: two leaves slid back, track, signs ----------
    k.boxc(X0 - .02, 7.05, -11.2, X0 + .32, 7.35, 11.2, 'paint', .01, tint=STEEL)
    for s in (-1, 1):
        k.boxc(X0 + .1, 0, s * 5 - .10, X0 + .34, 7.05, s * 5 + .10, 'paint', .01, tint=CRANE); [k.boxc(X0 + .345, .1 + i * .5, s * 5 - .10, X0 + .349, .35 + i * .5, s * 5 + .10, 'paint', .001, tint=(.02, .02, .02), cast=False) for i in range(5)]
    pic(k, 'exit', (X0 + .36, 6.55, 0), 1.9, .6, ry=math.pi / 2, mat='box')
    # ---------- bridge crane ----------
    for s in (-1, 1): k.sweep(ibeam(.42, .22, .02, .014), (X0 + .5, 9.35, s * 14.9), (X1 - .5, 9.35, s * 14.9), 'paint', step=1.5, tint=CRANE); [k.sweep(ibeam(.22, .16), (x, 9.0, s * 15.55), (x, 9.0, s * 14.75), 'paint', step=1, tint=CRANE) for x in FX]
    for dx in (-.62, .62): k.bar((224.8 + dx, 10.05, -14.9), (224.8 + dx, 10.05, 14.9), .34, .86, 'paint', .012, step=1.5, tint=CRANE)
    for s in (-1, 1): k.box((224.8, 9.75, s * 14.9), (2.6, .30, .36), 'paint', .012, tint=CRANE)
    for z in range(-12, 13, 4): k.box((224.8 + .796, 10.05, z), (.004, .5, 1.6), 'paint', .001, tint=(.02, .02, .02), cast=False) if z % 8 == 0 else None
    with k.at((224.8, 10.5, -6.0)):
        k.box((0, .22, 0), (1.7, .42, 1.1), 'paint', .02, tint=STEEL); k.cyl((-.5, .22, 0), (.5, .22, 0), .26, 'steel', 18); k.box((.5, .55, .2), (.5, .3, .4), 'paint', .02, tint=CRANE)
        for x in (-.16, .16): k.cyl((x, .1, 0), (x, -5.0, 0), .011, 'steel', 5, cap=False, rings=5)
        k.box((0, -5.2, 0), (.46, .44, .26), 'paint', .04, tint=CRANE); k.tube([(0, -5.42, 0), (0, -5.62, 0), (.10, -5.74, 0), (.13, -5.90, 0), (.02, -6.02, 0), (-.11, -5.95, 0), (-.13, -5.82, 0)], .034, 'steel', 8, 4)
    # ---------- high-bay lamps: most still burning ----------
    LAMPS = [(203.2, -8.5, 1), (203.2, 8.5, 1), (209, -11, 1), (209.2, 10.5, 0), (221.4, -11, 1), (227.4, 0, 2), (232.4, 10.8, 0), (221.0, 11.6, 1)]
    for x, z, on in LAMPS:
        y = 8.6; k.cyl((x, y + .42, z), (x, roofy(z) - .2, z), .008, 'steel', 4, cap=False); k.lathe([(.05, .42), (.09, .40), (.10, .30), (.16, .24), (.30, .05), (.32, 0), (.305, 0), (.29, .045), (.15, .22)], 20, 'paint', (x, y, z), tint=(.55, .56, .55), cap=False); k.lathe([(0, .05), (.285, .045)], 20, ['dark', 'lamp', 'lampf'][on], (x, y, z), cap=False, cast=False)
        k.lathe([(.285, .045), (0, .05)], 20, ['dark', 'lamp', 'lampf'][on], (x, y, z), cap=False, cast=False)
    # ---------- services along the walls ----------
    for s, y, q in ((-1, 6.7, .30), (1, 7.0, .34)):
        z = s * (ZW - 1.05); x1 = X1 - 1; k.cyl((X0 + .8, y, z), (x1, y, z), q, 'galv', 16, cap=True, rings=18)
        for x in np.arange(X0 + 1.6, x1, 2.2): k.lathe([(q + .004, 0), (q + .022, .01), (q + .022, .035), (q + .004, .045)], 16, 'galv', (x, y, z), R=basis(V3(1, 0, 0)), cap=False)
        for x in (204, 214, 226): k.cyl((x, y - q * .6, z), (x, y - q - .5, z), .16, 'galv', 12, cap=False); k.lathe([(.16, 0), (.24, -.10), (.22, -.11)], 12, 'galv', (x, y - q - .5, z), cap=False)
    for i, (y, q, t) in enumerate(((3.75, .055, (.60, .10, .05)), (3.95, .04, (.12, .25, .50)), (4.10, .032, (.55, .55, .52)), (4.24, .032, (.70, .50, .06)))): k.cyl((X0 + .5, y, -ZW + .28), (225.6, y, -ZW + .28), q, 'paint', 8, cap=False, rings=14, tint=t); k.cyl((X0 + .5, y, ZW - .28), (X1 - .5, y, ZW - .28), q, 'paint', 8, cap=False, rings=18, tint=t)
    k.boxc(X0 + .5, 4.6, ZW - .62, X1 - .5, 4.63, ZW - .22, 'galv', .002); [k.boxc(X0 + .5, 4.6, z, X1 - .5, 4.70, z + .012, 'galv', .002) for z in (ZW - .62, ZW - .234)]
    for i in range(7): z = ZW - .58 + i * .05; k.tube([(X0 + .6, 4.66, z), (212, 4.66 + rr(0, .02), z + rr(-.02, .02)), (224, 4.66, z), (X1 - .6, 4.66, z)], rr(.010, .02), 'rubber', 5, 3, tint=[(.03, .03, .03), (.04, .06, .14), (.35, .05, .03)][i % 3])
    # switchboards, extinguishers, signs, alarm bells
    for x, z, a in ((210.6, ZW - .22, math.pi), (211.5, ZW - .22, math.pi), (212.4, ZW - .22, math.pi)):
        with k.at((x, 0, z), a): k.box((0, 1.1, .18), (.86, 2.2, .42), 'paint', .012, tint=(.36, .39, .40)); k.box((0, .04, .18), (.9, .08, .46), 'paint', .004, tint=(.05, .05, .05)); pic(k, 'panel', (0, 1.45, .392), .74, .74, mat='lit'); k.box((.34, .85, .40), (.03, .16, .03), 'steel', .004)
    k.solidbox(210.1, 0, ZW - .7, 212.9, 2.2, ZW)
    for n, c, a, w in (('hv', (211.5, 2.62, ZW - .02), math.pi, 1.3), ('ear', (207.6, 2.4, -ZW + .02), 0, 1.5), ('test', (X0 + .08, 2.5, -8.4), math.pi / 2, 1.7), ('map', (X0 + .08, 1.95, 6.6), math.pi / 2, 1.0), ('evac', (X0 + .08, 2.2, 9.2), math.pi / 2, 0)):
        if w: h = w * ART[n][3] / ART[n][2]; k.box(V3(*c) + yaw(a) @ V3(0, 0, .008), (w + .04, h + .04, .016) if abs(math.sin(a)) < .5 else (.016, h + .04, w + .04), 'paint', .002, tint=(.5, .5, .5)); pic(k, n, V3(*c) + yaw(a) @ V3(0, 0, .017), w, h, ry=a)
    for x, z in ((201.0, -5.9), (225.2, ZW - .6), (222.6, -ZW + .5)): k.lathe([(0, 0), (.075, 0), (.08, .02), (.08, .42), (.05, .50), (.025, .52), (.025, .56), (0, .56)], 14, 'paint', (x, .02, z), tint=(.62, .04, .025), cap=False); k.tube([(x, .55, z), (x + .08, .58, z), (x + .11, .40, z + .03), (x + .09, .18, z + .06)], .012, 'rubber', 5, 3, tint=(.03, .03, .03))
    # ---------- the stand: plinth, cradle, arms, hoses ----------
    stand_(k, r)
    # ---------- north side: the rover on its jacks ----------
    P_('sev').put(k, (208.4, .42, -10.2), 5.9, lambda n: ('goods', (1, 1, 1), lambda U: np.c_[.5 + U[:, 0] * .5, .5 + U[:, 1] * .5]), ry=2.25, stand=True); k.solidbox(205.6, 0, -13.0, 211.4, 2.6, -7.4)
    for a, b in ((1.5, 1.35), (1.5, -1.35), (-1.6, 1.35), (-1.6, -1.35)): p = V3(208.4, 0, -10.2) + yaw(2.25) @ V3(b, 0, a); k.lathe([(.26, 0), (.26, .03), (.07, .10), (.06, .62), (.10, .64), (.10, .70), (0, .70)], 12, 'paint', p, tint=(.60, .06, .03), cap=False)
    tool(k, (212.6, 0, -12.6), -.5, (.55, .045, .03)); tool(k, (204.2, 0, -12.9), .35, (.04, .10, .30)); creeper(k, (211.0, 0, -7.0), .7, r); lampstand(k, (212.9, 0, -8.0), -2.2); lampstand(k, (204.6, 0, -7.2), .9)
    hoses = [[(212.4, .03, -12.2), (211.6, .03, -10.8), (212.2, .03, -9.4), (211.0, .03, -8.6)], [(204.4, .03, -12.4), (203.8, .03, -10.6), (204.9, .03, -9.2), (205.8, .03, -9.0)]]
    for h in hoses: k.tube(h, .016, 'rubber', 6, 6, tint=(.35, .05, .03))
    # benches under the wall, between the frames
    desk = P_('warehouse_DeskC_01', keep=True); pc = P_('Computer_01', keep=True)
    bench(k, (216.2, 0, -14.9), 0, r, ('t1', 't2')); bench(k, (220.0, 0, -14.9), 0, r, ('t3', None)); k.box((216.2, 2.1, -ZW + .10), (3.1, 1.2, .03), 'paint', .003, tint=(.30, .32, .30)); pegs(k, (216.2, 2.1, -ZW + .12), r)
    k.box((220.1, 2.2, -ZW + .06), (2.5, 1.28, .04), 'steel', .004); pic(k, 'board', (220.1, 2.2, -ZW + .083), 2.4, 1.2, mat='gprint'); k.box((222.3, 2.2, -ZW + .05), (1.06, 1.06, .03), 'wood', .004); pic(k, 'cork', (222.3, 2.2, -ZW + .067), 1.0, 1.0)
    chair(k, (215.6, 0, -13.7), 2.8); chair(k, (219.3, .27, -13.0), 1.0, rx=1.45); chair(k, (221.3, 0, -13.5), 3.5)
    # ---------- north-east: lockers below, the control room above ----------
    control(k, r)
    # ---------- south side: stores ----------
    sD, sE = P_('warehouse_ShelfD_01', keep=True), P_('warehouse_ShelfE_01', keep=True)
    for x, q in ((203.6, sD), (207.6, sE), (215.4, sE), (219.4, sD)): q.put(k, (x, .02, 14.95), 3.92, goods(), ry=math.pi); k.solidbox(x - 2, 0, 14.4, x + 2, 2.6, 15.5)
    cA, cC, cD = P_('warehouse_ClutteringA_01', keep=True), P_('warehouse_ClutteringC_01', keep=True), P_('warehouse_ClutteringD_01', keep=True); pallet(k, (204.4, 0, 11.6), .1); cC.put(k, (204.4, .15, 11.6), 1.55, goods(), ry=.1); k.solidbox(203.5, 0, 10.7, 205.3, 1.6, 12.5); pallet(k, (217.2, 0, 11.9), -.2); cD.put(k, (217.2, .15, 11.9), 1.25, goods(), ry=-.2); k.solidbox(216.5, 0, 11.2, 217.9, 1.4, 12.6)
    P_('warehouse_PalletJackB_01', keep=True).put(k, (206.7, .02, 12.9), 1.15, goods(), ry=2.4)
    # the crate of flight hardware: gold foil on its cradle
    foil = {'spstob_slic_1a': ('gprint', (1, 1, 1), AT('foilA')), 'naming': ('gprint', (1, 1, 1), AT('name')), 'spstob_eal_1': ('gprint', (1, 1, 1), AT('eal')), 'spstob_slic_2': ('gprint', (1, 1, 1), AT('slic'))}; P_('oru', keep=True).put(k, (210.4, .55, 10.2), 3.3, foil, ry=.5); k.box((210.4, .30, 10.2), (3.6, .22, 2.9), 'paint', .02, ry=.5, tint=CRANE); [k.cyl(V3(210.4, .10, 10.2) + yaw(.5) @ V3(a, 0, b - .05), V3(210.4, .10, 10.2) + yaw(.5) @ V3(a, 0, b + .05), .10, 'rubber', 14, tint=(.03, .03, .03)) for a in (-1.5, 1.5) for b in (-1.2, 1.2)]; k.solidbox(208.6, 0, 8.6, 212.2, 2.6, 11.8)
    bottles(k, (222.6, 0, 15.1), r)
    # ---------- the crater ----------
    crater(k, CR, r)
    # ---------- cloth: two mission banners off the frames, and the shop rule in letters a man high ----------
    for x, z, n, sw in ((205.9, -9.4, 'banA', .5), (205.9, 9.4, 'banB', -.4)):
        u0, v0, a0, b0 = art(n); W2, H2, yt = 2.3, 5.4, 11.6
        k.cyl((x, yt + .03, z - W2 / 2 - .1), (x, yt + .03, z + W2 / 2 + .1), .025, 'steel', 8); [k.cyl((x, yt + .03, z + d), (x, roofy(z + d) - .3, z + d), .006, 'steel', 4, cap=False) for d in (-W2 / 2, W2 / 2)]
        fn = lambda u, v, x=x, z=z, sw=sw: V3(x + .10 * math.sin(v * 3.0 + sw) * v + .05 * math.sin(u * 9 + v * 4 + sw * 5) * v, yt - H2 * v, z + (.5 - u) * W2); k.grid(fn, 10, 14, 'cloths', two=True, uv=lambda u, v, u0=u0, v0=v0, a0=a0, b0=b0: (u0 + u * a0, v0 + v * b0))
    letters(k, '先計過，再起飛', (224.8 - .797, 10.03, 0), -math.pi / 2, .72, 'paintw', (.02, .02, .022), sp=1.3); letters(k, '10 t', (224.8 - .797, 10.03, 8.4), -math.pi / 2, .60, 'paintw', (.02, .02, .022), sp=1.1); letters(k, '07', (X0 + .075, 9.7, -10.8), math.pi / 2, 3.0, 'paintw', NAVY)
    # ---------- loose things on the floor ----------
    for i in range(6): cone(k, (rr(211, 221), 0, [-5.2, 5.2][i % 2] + rr(-.3, .3)), rr(0, 6), down=i % 3 == 0)
    for i in range(46): x, z = rr(201, 224), rr(-6.5, 7.5); u, v, a, b = art(['cork', 'map', 'board'][i % 3]); q = .02 + i * .0004; c = rr(0, 6.28); P = [V3(x, .03 + q * .1, z) + yaw(c) @ V3(px, 0, pz) for px, pz in ((-.105, -.148), (.105, -.148), (.105, .148), (-.105, .148))]; g = r.uniform(.72, .9); k.add('gloss2', P, [[0, 1, 0]] * 4, [[0, 0]] * 4, [[0, 2, 1], [0, 3, 2]], tint=(g, g, g * .97), cast=False)
    k.box((213.2, .20, -5.9), (.62, .40, .40), 'paint', .02, tint=(.60, .06, .03), ry=.5); k.box((213.2, .43, -5.9), (.60, .06, .38), 'paint', .015, tint=(.60, .06, .03), ry=.5); k.tube([V3(213.2, .46, -5.9) + yaw(.5) @ V3(a, b, 0) for a, b in ((-.14, 0), (-.13, .09), (.13, .09), (.14, 0))], .012, 'steel', 6, 3)
    P_('pgt', keep=True).put(k, (213.9, .03, -5.4), .34, lambda n: ('gprint', (1, 1, 1), AT('pgt')), ry=1.0, rz=1.57); P_('clb', keep=True).put(k, (201.6, .02, -6.6), .62, lambda n: ('gprint', (1, 1, 1), AT('clb')), ry=1.9); P_('clb', keep=True).put(k, (202.3, .12, -6.9), .62, lambda n: ('gprint', (1, 1, 1), AT('clb')), ry=.4, rx=1.5)
    ladder(k, (222.9, 0, -9.6), .4)
    for i in range(5): crate(k, (202.1 + (i % 2) * .95, .0 + (i // 2) * .62, 7.4 + rr(-.05, .05)), rr(-.08, .08)); k.solidbox(201.6, 0, 6.9, 203.6, 1.8, 7.9) if i == 0 else None
    # fallen roof: two rafters' worth of sheet and purlin between the door and the stand
    k.sweep(ib, (213.6, .22, -8.0), (210.7, 7.3, -5.0), 'paint', step=1.0, tint=STEEL); k.solidbox(212.9, 0, -8.4, 214.1, 1.2, -7.2); k.sweep(gb, (213.2, 1.1, -8.6), (212.0, 3.2, -4.4), 'paint', step=1.0, tint=(.40, .41, .40)); k.grid(lambda u, v: V3(212.6 - 1.6 * v, 2.7 + 2.4 * v - .5 * v * v, -6.6 + 1.5 * (u - .5) + .9 * v) + V3(0, .03 * math.sin(u * 47), 0), 12, 6, 'liner', two=True, tint=(.72, .70, .66))
    for i in range(7): x, z = rr(209.5, 223), rr(-6.4, 6.6); z = z if abs(z) > 3.9 else z + 5 * np.sign(z + .01); w, L, c = rr(.7, 1.3), rr(.9, 2.2), rr(0, 6.28); e = rr(.05, .28); k.grid(lambda u, v, x=x, z=z, w=w, L=L, c=c, e=e: V3(x, .05 + e * (1 - math.cos((v - .3) * 2)) + .03 * math.sin(u * w / .2 * 6.283), z) + yaw(c) @ V3((u - .5) * w, 0, (v - .5) * L), 9, 4, 'liner', two=True, tint=(.72, .70, .66))
    for i in range(130):
        a, d = rr(0, 6.28), 6.5 * r.random() ** .7; s = .015 + .09 * r.random() ** 3; x, z = 216 + math.cos(a) * d, math.sin(a) * d
        if math.hypot(x - 216, z) > 2.4: k.box((x, s * .4, z), (s * 1.5, s * .8, s), ['conc', 'foil', 'conc'][i % 3], s * .15, ry=rr(0, 6), rx=rr(-.4, .4), tint=(.8, .78, .75))
    outside(k, r); return k

def gusset(x, EH, s, ZW):                                                              # knee plate where rafter meets column
    y, z = EH - .25, s * (ZW - .54); P = np.array([[x - .012, y, z], [x - .012, y - .9, z], [x - .012, y + .16, z - s * .9], [x + .012, y, z], [x + .012, y - .9, z], [x + .012, y + .16, z - s * .9]]); N = np.array([[-1, 0, 0]] * 3 + [[1, 0, 0]] * 3); T = np.array([[0, 1, 2], [3, 5, 4]]); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); f = (g * N[T[:, 0]]).sum(1) < 0; T[f] = T[f][:, ::-1]; return P, N, P[:, [2, 1]], T
def stand_(k, r):
    with k.at((216, 0, 0)):
        k.lathe([(1.62, 0), (1.66, .03), (1.66, .14), (1.60, .18), (1.05, .18)], 48, 'paint', tint=(.09, .095, .105), cap=False); k.lathe([(1.665, .05), (1.675, .05), (1.675, .115), (1.665, .115)], 48, 'cyan', cap=False, cast=False)
        k.lathe([(1.05, .18), (1.05, .30), (.98, .34), (0, .34)], 40, 'galv', cap=False)
        for i in range(12): a = i * .5236; k.box((1.33 * math.cos(a), .185, 1.33 * math.sin(a)), (.10, .012, .42), 'paint', .003, ry=-a + math.pi / 2 + .6, tint=CRANE)
        # the cradle: two bowed uprights and three clamps at the height of a man's back
        for s in (-1, 1):
            k.tube([(s * .62, .32, -.42), (s * .74, .9, -.50), (s * .72, 1.6, -.46), (s * .50, 2.25, -.40), (0, 2.52, -.38)], .038, 'steel', 10, 5); k.box((s * .62, .37, -.42), (.24, .08, .24), 'paint', .012, tint=CRANE)
            for y in (1.02, 1.52): k.bar((s * .74, y, -.49), (s * .36, y + .02, -.26), .035, .05, 'steel', .005); k.box((s * .33, y + .02, -.235), (.05, .12, .10), 'rubber', .015, tint=(.03, .03, .03))
        k.bar((-.70, .80, -.49), (.70, .80, -.49), .05, .06, 'paint', .006, tint=CRANE); k.box((0, 1.30, -.44), (.46, .74, .10), 'paint', .02, tint=(.10, .105, .115)); [k.box((0, 1.05 + i * .10, -.386), (.36, .012, .012), 'cyan', .002, cast=False) for i in range(6)]
        # two arms that hold it, folded back now
        for s in (-1, 1): arm(k, (s * 1.28, .18, -.72), s)
        # hoses down from the boom
        k.tube([(0, 2.5, -.40), (.02, 2.9, -.9), (.0, 3.6, -1.9), (0, 4.4, -3.4), (0, 5.2, -5.6)], .05, 'paint', 8, 6, tint=(.55, .56, .55)); k.cyl((0, 0, -5.6), (0, 5.3, -5.6), .11, 'paint', 14, rings=5, tint=CRANE); k.box((0, .04, -5.6), (.7, .08, .7), 'paint', .01, tint=CRANE)
        for i, (x, c) in enumerate(((-.24, (.35, .05, .03)), (-.12, (.04, .07, .20)), (.12, (.03, .03, .03)), (.24, (.62, .62, .60)))): k.tube([(x, 1.72, -.30), (x * 1.6, 2.02, -.52), (x * 1.4, 2.6, -1.0), (x * .8, 3.4, -1.9), (x * .4, 4.35, -3.4), (x * .3, 5.0, -5.4)], .017, 'rubber', 6, 5, tint=c)
        for s, z in ((-1, 1.1), (1, 1.2)): k.tube([(s * 1.0, .20, -.8), (s * 1.9, .03, -1.3), (s * 2.6, .03, -.4), (s * 2.9, .03, -2.6), (s * 2.3, .03, -4.2), (s * .7, .03, -5.3)], .024, 'rubber', 7, 6, tint=(.03, .03, .03))
        with k.at((1.52, 0, 1.75), -.62):                                               # the plate that says whose it is
            k.cyl((0, .0, 0), (0, .98, 0), .03, 'steel', 10); k.lathe([(.16, 0), (.16, .02), (.03, .04)], 20, 'steel', cap=False); k.box((0, 1.05, .02), (.62, .03, .42), 'paint', .01, rx=.5, tint=(.10, .105, .115)); pic(k, 't1', (0, 1.069, .034), .56, .35, rx=-math.pi / 2 + .5, mat='lit')
    k.solidbox(214.6, 0, -1.4, 217.4, .9, 1.2); k.solidbox(215.7, 0, -5.9, 216.3, 3, -5.3)
def arm(k, p, s):
    W, D = (.72, .72, .70), (.05, .05, .055)
    with k.at(p):
        k.lathe([(.23, 0), (.23, .05), (.18, .09), (.17, .26), (.15, .30), (0, .30)], 20, 'paint', tint=D, cap=False); a, b, c = V3(0, .42, 0), V3(s * .34, 1.20, -.10), V3(-s * .22, 1.72, -.02)
        for q, w in ((a, .135), (b, .115), (c, .085)): k.cyl(q - V3(0, 0, w * 1.1), q + V3(0, 0, w * 1.1), w, 'paint', 18, bev=.015, tint=W); k.cyl(q - V3(0, 0, w * 1.16), q + V3(0, 0, w * 1.16), w * .6, 'paint', 14, tint=D)
        k.cyl((0, .28, 0), a, .12, 'paint', 16, tint=W, cap=False); k.cyl(a, b, .095, 'paint', 16, r1=.080, tint=W, cap=False); k.cyl(b, c, .078, 'paint', 16, r1=.060, tint=W, cap=False); e = c + V3(-s * .20, -.06, .16); k.cyl(c, e, .05, 'paint', 12, tint=D)
        for d in (-.035, .035): k.bar(e + V3(0, d, 0), e + V3(-s * .13, d * .6, .06), .018, .03, 'steel', .003)
        k.tube([a + V3(0, .1, .16), (a + b) / 2 + V3(s * .16, .06, .14), b + V3(s * .10, .08, .14), (b + c) / 2 + V3(0, .16, .12), c + V3(0, .10, .08)], .016, 'rubber', 6, 4, tint=D)
def tool(k, p, a, c):                                                                   # a roller cabinet
    with k.at(p, a):
        k.box((0, .56, 0), (.72, .86, .48), 'paint', .012, tint=c); k.box((0, 1.17, -.02), (.70, .34, .42), 'paint', .012, tint=c); k.box((0, 1.0, 0), (.76, .03, .52), 'rubber', .006, tint=(.03, .03, .03))
        for i in range(6): y = .19 + i * .135; k.box((0, y, .243), (.66, .118, .012), 'paint', .004, tint=np.asarray(c) * 1.1); k.box((0, y + .045, .256), (.60, .016, .016), 'steel', .003)
        for i in range(2): y = 1.09 + i * .13; k.box((0, y, .193), (.64, .11, .012), 'paint', .004, tint=np.asarray(c) * 1.1); k.box((0, y + .04, .206), (.58, .014, .014), 'steel', .003)
        for x in (-.28, .28): [k.cyl((x - .02, .06, z), (x + .02, .06, z), .06, 'rubber', 12, tint=(.03, .03, .03)) for z in (-.17, .17)]
        k.tube([(.40, .84, -.16), (.45, .86, -.16), (.45, .86, .16), (.40, .84, .16)], .014, 'steel', 6, 2)
        for i in range(4): x = -.24 + i * .15; k.cyl((x, 1.355, .02), (x + .05, 1.355, .14), .012, 'steel', 6)
    c0 = yaw(a) @ V3(.4, 0, .28); k.solidbox(p[0] - .42, 0, p[2] - .42, p[0] + .42, 1.35, p[2] + .42)
def creeper(k, p, a, r):
    with k.at(p, a):
        k.box((0, .085, 0), (.50, .03, 1.10), 'paint', .012, tint=(.55, .045, .03)); k.box((0, .12, -.42), (.34, .06, .20), 'fabrict', .025, tint=(.05, .05, .055)); [k.cyl((x - .015, .035, z), (x + .015, .035, z), .035, 'rubber', 10, tint=(.03, .03, .03)) for x in (-.2, .2) for z in (-.48, 0, .48)]
def lampstand(k, p, a):
    with k.at(p, a):
        for i in range(3): q = i * 2.094; k.cyl((.42 * math.cos(q), .01, .42 * math.sin(q)), (0, .75, 0), .012, 'steel', 6)
        k.cyl((0, .55, 0), (0, 1.75, 0), .016, 'steel', 8); k.box((0, 1.78, 0), (.62, .03, .03), 'paint', .004, tint=CRANE)
        for x in (-.2, .2):
            with k.at((x, 1.92, .02), 0, .28): k.box((0, 0, 0), (.30, .22, .07), 'paint', .012, tint=CRANE); k.box((0, 0, .037), (.26, .18, .006), 'lampw', .002, cast=False)
def chair(k, p, a, rx=0):
    with k.at(p, a, rx):
        for i in range(5): q = i * 1.2566; k.bar((0, .10, 0), (.29 * math.cos(q), .055, .29 * math.sin(q)), .035, .025, 'steel', .004); k.cyl((.29 * math.cos(q) - .012, .028, .29 * math.sin(q)), (.29 * math.cos(q) + .012, .028, .29 * math.sin(q)), .028, 'rubber', 8, tint=(.03, .03, .03))
        k.cyl((0, .08, 0), (0, .45, 0), .025, 'steel', 8); k.box((0, .49, 0), (.48, .08, .46), 'fabrict', .035, tint=(.07, .075, .09)); k.box((0, .86, -.24), (.44, .46, .06), 'fabrict', .028, rx=-.12, tint=(.07, .075, .09)); k.bar((0, .46, -.18), (0, .72, -.25), .06, .02, 'steel', .003)
def bench(k, p, a, r, screens):
    with k.at(p, a):
        k.box((0, .90, 0), (3.2, .05, .92), 'wood', .006); k.box((0, .85, .0), (3.1, .05, .84), 'paint', .003, tint=(.20, .22, .24)); [k.bar((x, 0, z), (x, .84, z), .06, .06, 'paint', .004, tint=(.20, .22, .24)) for x in (-1.5, 1.5) for z in (-.38, .38)]; k.box((0, .30, -.05), (3.0, .03, .70), 'paint', .004, tint=(.20, .22, .24)); k.box((1.05, .60, .05), (.70, .46, .74), 'paint', .008, tint=(.20, .22, .24)); [k.box((1.05, .47 + i * .15, .425), (.64, .13, .012), 'paint', .003, tint=(.26, .28, .30)) for i in range(3)]
        for i, n in enumerate(screens):
            x = -.95 + i * .95
            with k.at((x, .925, -.16), (-.12, .10)[i]):
                k.box((0, .01, 0), (.26, .02, .20), 'dark', .006, tint=(.04, .04, .045)); k.bar((0, .02, -.03), (0, .22, -.04), .05, .03, 'dark', .004, tint=(.04, .04, .045)); k.box((0, .35, 0), (.72, .46, .035), 'dark', .010, tint=(.035, .035, .04))
                if n: pic(k, n, (0, .35, .0185), .69, .431, mat='screen')
                k.box((0, .012, .27), (.44, .022, .15), 'dark', .006, tint=(.06, .06, .065)); k.box((.31, .012, .27), (.065, .024, .10), 'dark', .012, tint=(.06, .06, .065))
        mug(k, (.62, .925, .22)); pic(k, 'photo', (1.32, 1.03, -.30), .17, .2125, ry=-.35, rx=-.18) if screens[1] else None; k.box((1.32, 1.03, -.306), (.19, .23, .012), 'wood', .003, ry=-.35, rx=-.18) if screens[1] else None
        for i in range(5): x = r.uniform(.2, 1.4); z = r.uniform(-.3, .3); k.box((x, .935, z), (r.uniform(.05, .16), .02 + .05 * r.random(), r.uniform(.04, .12)), 'paint', .006, ry=r.uniform(0, 3), tint=[(.60, .06, .03), (.10, .11, .12), (.60, .60, .58)][i % 3])
        k.cyl((-1.45, .925, .30), (-1.45, 1.05, .30), .04, 'steel', 12); [k.cyl((-1.45, .95, .30), (-1.45 + r.normal(0, .03), 1.13, .30 + r.normal(0, .03)), .004, 'paint', 5, tint=[(.6, .06, .03), (.05, .1, .4), (.03, .03, .03)][i]) for i in range(3)]
        k.solidbox(-1.6, 0, -.46, 1.6, .93, .46)
def mug(k, p): k.lathe([(0, 0), (.038, 0), (.042, .01), (.042, .095), (.037, .095), (.037, .02), (0, .018)], 16, 'gloss2', p, tint=(.70, .70, .68), cap=False); q = np.asarray(p, float); k.tube([q + [.040, .075, 0], q + [.068, .07, 0], q + [.068, .03, 0], q + [.040, .022, 0]], .006, 'gloss2', 6, 3, tint=(.70, .70, .68))
def pegs(k, p, r):                                                                      # tools hung on a board
    with k.at(p):
        for i in range(17):
            x = -1.42 + i * .175; y = .30 - (i % 2) * .5; t = i % 5; c = [(.60, .06, .03), (.03, .03, .03), (.75, .45, .04)][i % 3]
            if r.random() < .22: continue
            if t in (0, 1): L = .20 + .03 * (i % 4); k.bar((x, y, .02), (x, y - L, .02), .022, .008, 'steel', .003); k.lathe([(.014, 0), (.024, 0), (.024, .010), (.014, .010)], 12, 'steel', (x, y, .016), R=np.eye(3), cap=False); k.lathe([(.012, 0), (.020, 0), (.020, .010), (.012, .010)], 12, 'steel', (x, y - L, .016), R=np.eye(3), cap=False)
            elif t == 2: k.bar((x, y, .03), (x, y - .26, .03), .025, .02, 'wood', .006); k.box((x, y + .01, .03), (.11, .032, .032), 'steel', .005)
            elif t == 3: k.cyl((x, y, .025), (x, y - .10, .025), .014, 'paint', 8, tint=c); k.cyl((x, y - .10, .025), (x, y - .22, .025), .004, 'steel', 5)
            else: k.tube([(x - .03, y, .02), (x - .012, y - .10, .02), (x + .02, y - .17, .02)], .008, 'paint', 5, 3, tint=c); k.tube([(x + .03, y, .02), (x + .012, y - .10, .02), (x - .02, y - .17, .02)], .008, 'paint', 5, 3, tint=c)
def control(k, r):                                                                      # steel frame, glass on two sides, somebody's shift still on the screens
    x0, x1, z0, z1, y0, y1 = 226.4, X1 - .3, -ZW + .1, -7.6, 3.3, 6.3; W = (.62, .63, .62)
    for x in (x0, 231.2, x1): [k.sweep(ibeam(.20, .20), (x, 0, z), (x, y1 + .1, z), 'paint', up=(0, 0, 1), step=1, tint=STEEL) for z in ((z1,) if x < 231.3 else (z1,))]
    k.sweep(ibeam(.20, .20), (x0, 0, z0 + .2), (x0, y1 + .1, z0 + .2), 'paint', up=(0, 0, 1), step=1, tint=STEEL)
    for z in (z0 + .2, z1): k.sweep(ibeam(.30, .18), (x0, y0 - .17, z), (x1, y0 - .17, z), 'paint', step=1.2, tint=STEEL)
    for x in np.arange(x0, x1 + .1, 1.55): k.sweep(ibeam(.24, .12), (x, y0 - .16, z0 + .1), (x, y0 - .16, z1), 'paint', step=1.5, tint=STEEL)
    k.panel((x0, y0 - .02, z1), (x1 - x0, 0, 0), (0, 0, z0 - z1), 'liner', 7, flip=True, tint=(.6, .6, .6)); k.panel((x0, y0, z1), (x1 - x0, 0, 0), (0, 0, z0 - z1), 'epoxy', 14, tint=(.55, .57, .62)); k.boxc(x0 - .06, y0 - .06, z0, x0, y0 + .05, z1, 'paint', .004, tint=CRANE); k.boxc(x0, y0 - .06, z1, x1, y0 + .05, z1 + .06, 'paint', .004, tint=CRANE)
    k.boxc(x0 - .1, y1, z0, x1, y1 + .16, z1 + .1, 'paint', .01, tint=W); k.panel((x0, y1 - .01, z1), (x1 - x0, 0, 0), (0, 0, z0 - z1), 'plaster', 7, flip=True); [k.box((x, y1 - .04, z), (1.2, .04, .30), 'panelL', .004, cast=False) for x in (228.4, 232.6) for z in (-13.4, -10.2)]
    # knee wall and glazing
    k.boxc(x0, y0, z1 - .05, x1, y0 + .95, z1 + .05, 'paint', .006, tint=W); k.boxc(x0 - .05, y0, z0, x0 + .05, y0 + .95, -11.2, 'paint', .006, tint=W); k.boxc(x0 - .05, y0, -9.9, x0 + .05, y0 + .95, z1, 'paint', .006, tint=W)
    for x in np.arange(x0, x1 + .1, 1.86): k.bar((x, y0 + .95, z1), (x, y1, z1), .06, .09, 'paint', .004, tint=(.07, .075, .08), step=1.2)
    for z in (z0 + .1, -13.6, -11.2, -9.9, z1): k.bar((x0, y0 + (.95 if z not in (-11.2, -9.9) else 0), z), (x0, y1, z), .06, .09, 'paint', .004, tint=(.07, .075, .08), step=1.2)
    gl = lambda a, b, c, d, n: k.add('glass', [a, b, c, d], [n] * 4, [[0, 0], [1, 0], [1, 1], [0, 1]], [[0, 1, 2], [0, 2, 3]], cast=False); gl((x0, y0 + .95, z1), (x1, y0 + .95, z1), (x1, y1, z1), (x0, y1, z1), (0, 0, 1)); gl((x0, y0 + .95, z0), (x0, y0 + .95, -11.2), (x0, y1, -11.2), (x0, y1, z0), (-1, 0, 0)); gl((x0, y0 + .95, -9.9), (x0, y0 + .95, z1), (x0, y1, z1), (x0, y1, -9.9), (-1, 0, 0))
    # consoles along the glass
    for i in range(4):
        x = 228.0 + i * 2.05
        with k.at((x, y0, z1 - .75), math.pi):
            k.box((0, .37, 0), (1.9, .74, .80), 'paint', .015, tint=(.20, .22, .25)); k.box((0, .80, .10), (1.9, .06, .62), 'paint', .01, rx=.22, tint=(.12, .13, .15)); [k.box((-.75 + (j % 9) * .185, .845 + .042 * (j // 9 == 0), .02 + .16 * (j // 9)), (.07, .02, .05), 'lit2' if (i * 7 + j * 5) % 4 == 0 else 'paint', .004, rx=.22, tint=[(.15, .15, .16), (.7, .16, .05), (.2, .6, .35)][(j + i) % 3], cast=False) for j in range(18)]
            for d in (-.47, .47): k.box((d, 1.18, -.18), (.86, .56, .05), 'dark', .012, rx=-.10, tint=(.035, .035, .04)); pic(k, [('t1', 't2'), ('t3', 'evac'), ('evac', 't3'), ('t2', 't1')][i][int(d > 0)], (d, 1.18, -.154), .81, .506, rx=-.10, mat='screen')
        chair(k, (x + r.uniform(-.3, .3), y0 + (0 if i != 2 else .27), z1 - 2.0 - r.uniform(0, .5)), r.uniform(-.8, .8), rx=0 if i != 2 else 1.45)
    k.box((231.2, y0 + 1.75, z0 + .06), (4.6, 1.9, .06), 'dark', .01, tint=(.03, .03, .035)); [pic(k, n, (x, y0 + 1.75, z0 + .092), 1.46, .9125, mat='screen') for n, x in (('t3', 229.7), ('evac', 231.2), ('t2', 232.7))]
    for i in range(3): rackbox(k, (234.6 - i * .66, y0, z0 + .55), 0)
    # stairs along its west side, with a landing
    n = 16; xa, za, zb = x0 - .62, -15.2, -10.55
    for i in range(n): t = (i + 1) / n; k.box((xa, y0 * t - .015, za + (zb - za) * (i + .5) / n), (1.0, .03, .27), 'galv', .004); 
    for s in (-.52, .52): k.bar((xa + s, .0, za - .15), (xa + s, y0, zb), .04, .24, 'paint', .004, step=.8, tint=CRANE); k.tube([(xa + s, .95, za), (xa + s, y0 + .95, zb), (xa + s, y0 + .95, zb + .9)], .021, 'paint', 8, 1, tint=CRANE); [k.cyl((xa + s, y0 * t, za + (zb - za) * t), (xa + s, y0 * t + .95, za + (zb - za) * t), .016, 'paint', 6, tint=CRANE) for t in np.linspace(.04, 1, 7)]
    k.box((xa, y0 - .03, zb + .55), (1.1, .06, 1.1), 'galv', .006); k.solidbox(x0 - 1.2, 0, za - .2, x0, 1.6, zb + 1)
    # below: lockers with names on, a table, a water cooler
    for i in range(8):
        x = 227.6 + i * .52; c = (.12, .19, .30); op = i == 0
        with k.at((x, 0, z0 + .34)):
            k.box((0, .95, 0), (.50, 1.86, .50), 'paint', .006, tint=c); k.box((0, .02, 0), (.50, .06, .46), 'paint', .003, tint=(.03, .03, .03))
            if op: k.box((0, .97, .245), (.42, 1.70, .02), 'dark', .002, tint=(.01, .01, .012)); k.box((-.23, .97, .47), (.46, 1.80, .02), 'paint', .004, ry=1.25, tint=c); k.box((.02, 1.2, .16), (.30, .6, .12), 'fabrict', .04, tint=(.55, .22, .06))
            else: k.box((0, .97, .258), (.46, 1.80, .02), 'paint', .004, tint=np.asarray(c) * 1.15); [k.box((0, 1.62 + j * .04, .270), (.24, .010, .006), 'dark', .001, tint=(.01, .01, .01), cast=False) for j in range(5)]; k.box((.17, 1.0, .275), (.03, .13, .02), 'steel', .004); pic(k, f'nm{i}', (0, 1.50, .2695), .19, .071)
    k.solidbox(227.3, 0, z0, 231.6, 1.9, z0 + .62)
    with k.at((233.4, 0, -11.4), .3): k.box((0, .74, 0), (2.0, .05, .95), 'wood', .006); [k.cyl((a, 0, b), (a, .72, b), .02, 'steel', 8) for a in (-.9, .9) for b in (-.4, .4)]; mug(k, (.3, .765, .1)); mug(k, (-.5, .765, -.2)); k.box((0, .785, .2), (.42, .03, .30), 'gloss2', .004, ry=.3, tint=(.62, .60, .54)); chair(k, (-.4, 0, 1.0), 3.0); chair(k, (.8, 0, -1.0), .3); k.solidbox(-1, 0, -.5, 1, .77, .5)
def rackbox(k, p, a):
    with k.at(p, a): k.box((0, 1.02, 0), (.62, 2.04, .90), 'dark', .008, tint=(.05, .052, .058)); pic(k, 'rack', (0, 1.02, .452), .54, 1.90, mat='lit')
def pallet(k, p, a):
    with k.at(p, a):
        for z in np.linspace(-.52, .52, 7): k.box((0, .135, z), (1.2, .022, .11), 'wood', .003)
        for x in (-.55, 0, .55): k.box((x, .075, 0), (.09, .095, 1.1), 'wood', .003); k.box((x, .015, 0), (.10, .022, 1.15), 'wood', .003)
def crate(k, p, a):
    with k.at(p, a):
        k.box((0, .30, 0), (.88, .56, .62), 'wood', .004); [k.box((x, .30, 0), (.07, .60, .66), 'wood', .004) for x in (-.40, .40)]; [k.box((0, y, z), (.90, .07, .02), 'wood', .003) for y in (.05, .55) for z in (-.325, .325)]
        for z, b in ((.312, 0), (-.312, math.pi)): pic(k, 'crate', (0, .30, z), .62, .27, ry=b)
def bottles(k, p, r):
    C = [(.45, .46, .46), (.10, .24, .42), (.45, .46, .46), (.50, .06, .03), (.10, .24, .42)]
    with k.at(p):
        for i in range(5): x = i * .30; k.lathe([(0, 0), (.105, 0), (.115, .015), (.115, 1.25), (.09, 1.38), (.04, 1.45), (.04, 1.50), (0, 1.50)], 16, 'paint', (x, .02, 0), tint=C[i], cap=False); k.lathe([(.05, 1.48), (.055, 1.50), (.05, 1.62), (0, 1.64)], 10, 'steel', (x, .02, 0), cap=False)
        for y in (.45, 1.05): k.tube([(-.16, y, .13), (.6, y, .15), (1.36, y, .13)], .012, 'steel', 5, 3)
        k.solidbox(-.2, 0, -.2, 1.4, 1.5, .2)
def cone(k, p, a, down=False):
    with k.at(np.asarray(p, float) + [0, .15 if down else 0, 0], a, 1.35 if down else 0): k.box((0, .015, 0), (.34, .03, .34), 'rubber', .008, tint=(.03, .03, .03)); k.lathe([(.125, .03), (.085, .22)], 16, 'cone', tint=(.85, .16, .02), cap=False); k.lathe([(.085, .22), (.062, .33)], 16, 'cone', tint=(.80, .80, .78), cap=False); k.lathe([(.062, .33), (.022, .50), (.012, .505)], 16, 'cone', tint=(.85, .16, .02), cap=False)
def ladder(k, p, a):
    with k.at(p, a):
        for s, z0, z1 in ((1, .75, .12), (-1, -.75, -.12)):
            for x in (-.28, .28): k.bar((x, 0, z0), (x * .8, 2.7, z1), .03, .07, 'steel', .004, step=1)
            for i in range(8): t = (i + .6) / 8.4; k.bar((-.28 + .04 * t, 2.7 * t, z0 + (z1 - z0) * t), (.28 - .04 * t, 2.7 * t, z0 + (z1 - z0) * t), .06 if s > 0 else .025, .025, 'steel', .003)
        k.box((0, 2.72, 0), (.52, .06, .34), 'paint', .01, tint=(.75, .30, .04)); k.solidbox(-.35, 0, -.8, .35, 1.2, .8)
def crater(k, C, r):                                                                    # slabs heaved up, earth thrown out
    rr = lambda a, b: a + (b - a) * r.random(); cx, cz = C
    for ring_, n, w in ((2.3, 11, 1.4), (3.2, 15, 1.25)):
        for i in range(n):
            a = i / n * 6.283 + rr(-.12, .12); d = ring_ + rr(-.15, .25); t = (.52 if ring_ < 3 else .20) + rr(-.12, .12); x, z = cx + math.cos(a) * d, cz + math.sin(a) * d
            if z > ZW - .9: continue
            o = V3(math.cos(a), 0, math.sin(a)); R = basis(V3(0, 0, 1)); up = unit(V3(0, 1, 0) * math.cos(t) - o * math.sin(t) * -1); side = V3(-math.sin(a), 0, math.cos(a)); f = np.cross(side, up); R = np.stack([side, up, f], 1); k.box((x, .10 + .42 * (ring_ < 3), z), (rr(.9, w), .17, rr(.7, 1.15)), 'conc', .02, R=R @ rotm(0, rr(-.3, .3), 0), tint=(.55, .53, .50))
    for i in range(170): a = rr(0, 6.283); d = 2.2 + 3.6 * r.random() ** 1.7; s = .03 + .30 * r.random() ** 3; x, z = cx + math.cos(a) * d, cz + math.sin(a) * d; (k.box((x, s * .35, z), (s * rr(.9, 1.6), s * rr(.5, .9), s), 'conc', s * .16, ry=rr(0, 6), rx=rr(-.5, .5), rz=rr(-.5, .5), tint=np.array([.46, .42, .38]) * rr(.6, 1.1)) if abs(z) < ZW - .3 else None)
    k.lathe([(2.55, .22), (2.2, .10), (1.6, -.10), (.0, -.18)], 28, 'conc', (cx, 0, cz), tint=(.13, .10, .08), cap=False); k.solidbox(cx - 2.4, 0, cz - 2.3, cx + 2.4, 1.6, cz + 2.4)
def outside(k, r):                                                                      # the shell seen from the apron
    G = (.62, .63, .62); lo = 1.0
    for z, fl in ((-ZW - .25, True), (ZW + .25, False)): k.panel((X0 - .2, lo, z), (X1 - X0 + .4, 0, 0), (0, EH - lo, 0), 'linero', 3, flip=fl, cell=4, tint=G); k.boxc(X0 - .28, 0, min(z, z + (.05 if not fl else -.05)) - .02, X1 + .28, lo, max(z, z + (.05 if not fl else -.05)) + .02, 'conco', .01, tint=(.85, .83, .80))
    for a, b in ((-ZW - .25, -5), (5, ZW + .25)): k.panel((X0 - .2, lo, a), (0, 0, b - a), (0, 7.05 - lo, 0), 'linero', 4, flip=False, cell=3, tint=G); k.boxc(X0 - .28, 0, a, X0 - .16, lo, b, 'conco', .01, tint=(.85, .83, .80))
    def trim(p): p['P'][:, 1] = np.minimum(p['P'][:, 1], np.array([roofy(z) for z in p['P'][:, 2]]) + .14); return p
    trim(k.panel((X0 - .2, 7.05, -ZW - .25), (0, 0, 2 * ZW + .5), (0, RH - 7.05 + .2, 0), 'linero', 4, cell=.8, hole=lambda u, v: v + 7.05 > roofy(-ZW - .25 + u) + .5, tint=G))
    trim(k.panel((X1 + .2, 0, ZW + .25), (0, 0, -2 * ZW - .5), (0, RH + .2, 0), 'linero', 4, cell=.5, hole=lambda u, v: v > roofy(ZW + .25 - u) + .4 or (abs(ZW + .25 - u) < 7 and 3.4 < v < 11.4), tint=G))
    for s in (-1, 1):
        u = V3(X1 - X0 + 1.2, 0, 0); v = V3(0, RH - EH + .10, -s * (ZW + .6)); k.panel((X0 - .6, EH + .16, s * (ZW + .6)), u, v, 'linero', 2, cell=.6, hole=lambda a, b, s=s: hole(X0 - .6 + a, s * (ZW + .6) * (1 - b / math.hypot(ZW + .6, RH - EH + .1))), flip=s > 0, uv90=True, tint=(.42, .42, .42))
        k.boxc(X0 - .62, EH - .10, min(s * (ZW + .58), s * (ZW + .80)), X1 + .62, EH + .14, max(s * (ZW + .58), s * (ZW + .80)), 'painto', .02, tint=STEEL); k.bar((X0 - .3, EH + .05, s * (ZW + .3)), (X0 - .3, RH + .25, 0), .34, .22, 'painto', .01, tint=STEEL, step=2); k.bar((X1 + .3, EH + .05, s * (ZW + .3)), (X1 + .3, RH + .25, 0), .34, .22, 'painto', .01, tint=STEEL, step=2)
        for x in (X0 + .4, X1 - .4): k.cyl((x, .2, s * (ZW + .42)), (x, EH, s * (ZW + .42)), .07, 'painto', 8, cap=False, tint=(.5, .5, .48))
        with k.at((X0 - .55, 0, s * 9.0)):                                               # the door leaves
            k.box((0, 3.55, 0), (.16, 6.9, 6.6), 'linero', .02, tint=(.50, .56, .64)); [k.box((-.09, y, 0), (.05, .16, 6.6), 'painto', .008, tint=STEEL) for y in (.25, 2.4, 4.6, 6.8)]; [k.box((-.09, 3.55, z), (.05, 6.7, .16), 'painto', .008, tint=STEEL) for z in (-3.2, 0, 3.2)]
        k.solidbox(X0 - .7, 0, s * 9 - 3.35, X0 - .4, 7, s * 9 + 3.35)
    k.boxc(X0 - .75, 7.0, -12.8, X0 - .15, 7.35, 12.8, 'painto', .02, tint=STEEL)
    with k.at((X0 - .34, 9.35, 0), -math.pi / 2): k.box((0, 0, 0), (9.8, 2.5, .24), 'painto', .03, tint=(.06, .065, .075)); pic(k, 'sign', (0, 0, .124), 9.4, 2.35, mat='signo')
    with k.at((X0 - .215, 10.2, -11.0), -math.pi / 2): pic(k, 'n07', (0, 0, 0), 3.2, 3.2, mat='decalo')
    for z in (-7.2, 7.2): k.lathe([(.05, .20), (.16, .12), (.24, 0), (.225, 0), (.14, .10)], 16, 'painto', (X0 - .75, 6.55, z * .78), tint=(.10, .10, .11), cap=False); k.tube([(X0 - .75, 6.72, z * .78), (X0 - .75, 6.92, z * .78), (X0 - .5, 6.98, z * .78), (X0 - .25, 6.9, z * .78)], .018, 'painto', 6, 3, tint=(.10, .10, .11))
MATS = dict(epoxy=dict(tex='epoxy'), cmu=dict(tex='cmu'), liner=dict(tex='liner', metal=.25), foil=dict(tex='foil', metal=.3), paint=dict(tex='paint', color=(1.7, 1.7, 1.7)), paintl=dict(tex='paint', color=(1.5, 1.5, 1.5), offset=-2), paintw=dict(tex='liner', color=(1.6, 1.6, 1.6), offset=-2), conc=dict(tex='conc', color=(2.2, 2.2, 2.2)), galv=dict(tex='galv', metal=.75, color=(1.3, 1.3, 1.3)), plaster=dict(tex='plaster'), steel=dict(color=(.60, .61, .63), rough=.32, metal=1), rubber=dict(rough=.62), dark=dict(rough=.18), gloss2=dict(rough=.4), cone=dict(rough=.45), wood=dict(color=(.34, .215, .115), rough=.7), fabrict=dict(tex='fabric', color=(3.2, 3.2, 3.2)), glass=dict(glass=.12, color=(.55, .62, .60)),
    poly=dict(color=(.60, .58, .50), emit=.12, show=.12, ecolor=(1., .72, .46), rough=.5), print=dict(tex='labart.png', rough=.55), gprint=dict(tex='labart.png', rough=.28), cloths=dict(tex='labart.png', rough=.85), wprint=dict(tex='labart.png', rough=.6, clip=1), goods=dict(tex='goods.png', rough=.5), lit=dict(tex='labart.png', emit=.8, show=.8, rough=.3), screen=dict(tex='labart.png', emit=3.0, show=1.5, rough=.2), box=dict(tex='labart.png', emit=2.0, show=1.2, rough=.3), lit2=dict(emit=5, show=2.2, rough=.3), cyan=dict(emit=14, show=3.0, color=(.35, .70, 1.)), lamp=dict(emit=190, show=5, color=(1, .90, .76)), lampf=dict(emit=190, show=5, color=(1, .90, .76), dim='z'), lampw=dict(emit=26, show=5, color=(1, .86, .66)), panelL=dict(emit=7, show=2.4, color=(.86, .93, 1)),
    linero=dict(tex='liner', metal=.2, out=1), painto=dict(tex='paint', color=(1.7, 1.7, 1.7), out=1), conco=dict(tex='conc', color=(2.2, 2.2, 2.2), out=1), signo=dict(tex='labart.png', emit=1.6, show=.9, rough=.4, out=1), decalo=dict(tex='labart.png', rough=.6, out=1, offset=-2))
GROUPS = dict(main=dict(world=True, sun=True, emit=['lamp', 'lampw', 'poly', 'lit', 'screen', 'box', 'lit2', 'cyan', 'panelL', 'signo']), fire=dict(), tube=dict(emit=['lampf']))
EYE = (215., 2.2, 1.2); BOX = (200.1, .02, -15.95, 235.9, 13.2, 15.95); CAP = 5.
def stand(S):
    S.context([(100, -.6, -120, 420, -.0, 120, (.11, .10, .09)), (100, 0, -40, 160, 18, -18, (.2, .17, .14)), (100, 0, 18, 160, 18, 40, (.2, .17, .14))]); L = {}
    L[S.light('POINT', (226.2, 1.5, 9.0), 1500, (1, .36, .09), .45)] = 'fire'; L[S.light('POINT', (226.0, 3.0, 8.6), 700, (1, .42, .12), .6)] = 'fire'; return L
