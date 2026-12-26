# The ground round building 07: gate, apron, rocket garden, floodlights, what the last convoy left behind, and the ship that did not get away.
import numpy as np, math, os
from kit import *
from props import Prop, cell
import lab
from lab import pic, art, AT, STEEL, CRANE, NAVY, cone, pallet, crate, tool, ladder
PR = lab.PR; TILES = dict(lab.TILES, chain=.5)
WHITE, GREY = (.80, .79, .76), (.40, .41, .41)

def build():
    k = Kit(TILES); r = k.r; rr = lambda a, b: a + (b - a) * r.random(); P_ = lambda n, **q: Prop(PR + n + '.json', **q)
    # ---------- the apron ----------
    def grime(P):
        x, z = P[:, 0], P[:, 2]; n = .5 + .5 * np.sin(x * .13 + 1.7 * np.sin(z * .09)) * np.sin(z * .17 + np.sin(x * .07) * 2); lane = np.exp(-((np.abs(z) - 2.6) / 1.1) ** 2) * (x < 202); burn = np.exp(-(((x - 262) / 22) ** 2 + ((z - 30) / 13) ** 2)); c2 = np.exp(-(((x - 187) / 4.2) ** 2 + ((z + 9.5) / 4) ** 2)); g = .92 - .26 * n - .18 * lane - .62 * burn - .5 * c2; return np.clip(g, .16, 1)[:, None] * [1, .985, .96]
    for x0, x1, z0, z1 in ((156, 199.8, -62, 62), (199.8, 236.2, -62, -16.2), (199.8, 236.2, 16.2, 62), (236.2, 300, -62, 62)): f = k.panel((x0, 0, z1), (x1 - x0, 0, 0), (0, 0, z0 - z1), 'aprono', 2.4, cell=2., cast=False, uvo=(x0 / 6, -z1 / 6)); f['T'] = grime(f['P'])
    line = lambda x0, z0, x1, z1, t=(.62, .40, .05), y=.012: k.add('linep', *strip(x0, z0, x1, z1, y), tint=t, cast=False)
    for z in (-4.8, 4.8): line(160, z - .09, 199.6, z + .09)
    for x in np.arange(163, 199, 4.5): line(x, -.08, x + 2.3, .08, (.60, .59, .56))
    line(196.6, -4.8, 196.9, 4.8, (.60, .59, .56)); line(195.8, -4.8, 196.1, 4.8, (.60, .59, .56))
    for i in range(12): line(162 + i * .9, 6.2, 162.45 + i * .9, 7.4, (.60, .59, .56))
    # ---------- perimeter ----------
    def fence(x0, z0, x1, z1, gone=()):
        L = math.hypot(x1 - x0, z1 - z0); d = V3((x1 - x0) / L, 0, (z1 - z0) / L); n = V3(-d[2], 0, d[0]); a = math.atan2(-d[2], d[0]); m = int(round(L / 3))
        k.boxc(min(x0, x1) - .12, 0, min(z0, z1) - .12, max(x0, x1) + .12, .14, max(z0, z1) + .12, 'conco', .01, tint=(.8, .78, .75))
        for i in range(m + 1):
            p = V3(x0, 0, z0) + d * L * i / m; lean = 0 if not any(abs(i - g) < 3 for g in gone) else rr(.3, 1.2); R = basis(d) ; tip = p + V3(0, 2.7 * math.cos(lean), 0) + n * 2.7 * math.sin(lean); k.cyl(p, tip, .035, 'galvo', 8, cap=False); k.cyl(tip, tip + unit(V3(0, .75, 0) + n * .5) * .5, .018, 'galvo', 6, cap=False)
            if i < m and not any(abs(i + .5 - g) < 1.2 for g in gone):
                q = V3(x0, 0, z0) + d * L * (i + 1) / m; l2 = 0 if not any(abs(i + 1 - g) < 3 for g in gone) else lean; t2 = q + V3(0, 2.7 * math.cos(l2), 0) + n * 2.7 * math.sin(l2); W = L / m
                k.add('chain', [p + [0, .1, 0], q + [0, .1, 0], t2, tip], [n] * 4, [[i * W / .5, 0], [(i + 1) * W / .5, 0], [(i + 1) * W / .5, 5.2], [i * W / .5, 5.2]], [[0, 1, 2], [0, 2, 3]], cast=False); k.cyl(tip, t2, .018, 'galvo', 6, cap=False)
                for h in (.18, .33, .48): e = unit(V3(0, .75, 0) + n * .5) * h; k.tube(sag(tip + e, t2 + e, .03, 5), .004, 'galvo', 3, 1)
        k.solidbox(min(x0, x1) - .1, 0, min(z0, z1) - .1, max(x0, x1) + .1, 3.2, max(z0, z1) + .1) if not gone else None
    fence(160, -46, 160, -9); fence(160, 9, 160, 48); fence(160, -46, 280, -46); fence(160, 48, 238, 48); fence(280, -46, 280, 10)
    # the gate: two leaves, one run over; a booth, a boom, barriers in a zigzag
    def leaf(p, a, L=6.6, rx=0):
        with k.at(p, a, rx):
            for u, v in (((0, .15, 0), (L, .15, 0)), ((0, 2.5, 0), (L, 2.5, 0)), ((0, .15, 0), (0, 2.5, 0)), ((L, .15, 0), (L, 2.5, 0)), ((0, .15, 0), (L, 2.5, 0)), ((L / 2, .15, 0), (L / 2, 2.5, 0))): k.cyl(u, v, .03, 'galvo', 8)
            k.add('chain', [[0, .15, 0], [L, .15, 0], [L, 2.5, 0], [0, 2.5, 0]], [[0, 0, 1]] * 4, [[0, 0], [L / .5, 0], [L / .5, 4.7], [0, 4.7]], [[0, 1, 2], [0, 2, 3]], cast=False); [k.cyl((x, .0, -.05), (x, .0, .05), .10, 'rubbero', 12, tint=(.03, .03, .03)) for x in (.6, L - .6)]
    leaf((160.1, .1, -9), .22); leaf((164.2, .10, 11.4), .8, rx=-1.50)
    booth(k, (166.8, 0, -13.2), r)
    k.box((166.2, .55, -8.6), (.36, 1.1, .36), 'painto', .02, tint=CRANE); k.solidbox(166.0, 0, -8.8, 166.4, 1.1, -8.4)
    for i in range(7): k.box((166.2 + i * .17, .98 - i * .035, -8.1 + i * .62), (.05, .10, .62), 'painto', .004, ry=.26, rx=.055, tint=(.62, .05, .03) if i % 2 else WHITE)
    for i in range(6): k.box((169.4 + i * .36, .06, -2.8 + i * .52), (.05, .10, .62), 'painto', .004, ry=.60, tint=(.62, .05, .03) if i % 2 else WHITE)
    for x, z, a, rz in ((163.4, -5.9, .1, 0), (163.2, 6.1, -.15, 0), (171.8, 5.4, .9, 0), (174.6, -6.4, 1.3, 0), (178.4, 6.6, .25, 0), (170.2, -5.9, .2, 1.5)): jersey(k, (x, 0, z), a, rz)
    # ---------- the sign, lit from below ----------
    k.boxc(168.0, 0, -31.2, 170.4, .42, -18.8, 'conco', .03, tint=(.8, .78, .75)); k.boxc(168.7, .42, -30.8, 169.7, 3.7, -19.2, 'conco', .04, tint=(.34, .34, .34)); pic(k, 'nasa', (168.69, 2.1, -25), 11.2, 2.8, ry=-math.pi / 2, mat='gprinto'); k.solidbox(168.0, 0, -31.2, 170.4, 3.7, -18.8)
    for z in (-29.4, -26.5, -23.5, -20.6): k.box((167.6, .10, z), (.26, .20, .5), 'darko', .02, tint=(.05, .05, .05)); k.box((167.66, .205, z), (.16, .012, .42), 'lampo', .003, cast=False)
    # ---------- rocket garden: the first ones up, on their plinths ----------
    jup = P_('jup'); jup.put(k, (181, .7, -34), (1, 21.2), lambda n: ('goodso', (1, 1, 1), cell(2 + 512 * (n[-2:] == '7S'), 1538, 508, 508, 2048)) if n[-2:] in ('6S', '7S') else ('painto', (.62, .62, .60) if n[-2:] != '5S' else (.06, .06, .065)), ry=.4); plinth(k, (181, 0, -34), 2.6)
    P_('mercury', deg=30).put(k, (190.5, 1.0, -27.5), (1, 2.9), lambda n: ('paintd', (.070, .072, .078)), ry=.9, rx=0); plinth(k, (190.5, 0, -27.5), 1.5, h=.95)
    ag = P_('agena'); ag.put(k, (194.5, 1.5, -38.5), 11.5, lambda n: ('painto', (.66, .66, .64)), ry=.35); [k.box(V3(194.5, .85, -38.5) + yaw(.35) @ V3(0, 0, z), (2.4, 1.7, .3), 'conco', .03, ry=.35) for z in (-3.2, 2.2)]; k.solidbox(191, 0, -44, 198, 2.5, -33)
    f1(k, (175.4, 0, -40.0), r); plinth(k, (175.4, 0, -40.0), 2.5, h=.6)
    for x, z in ((178.6, -30.8), (183.8, -31.2), (188.4, -29.8), (172.6, -36.6)): k.box((x, .10, z), (.30, .20, .30), 'darko', .02, tint=(.05, .05, .05)); k.box((x, .205, z), (.20, .012, .20), 'lampo', .003, cast=False)
    # ---------- floodlights ----------
    for x, z, on, a in ((187.5, -19.5, 1, .75), (187.5, 21.0, 1, 2.3), (252, -30, 0, .3), (164.5, 34, 0, 1.2)): mast(k, (x, 0, z), a, on)
    # ---------- the clock that everybody on this coast knows ----------
    with k.at((177.5, 0, 15.4), -1.15):
        k.box((0, 2.35, 0), (8.6, 2.5, .5), 'painto', .03, tint=(.06, .065, .07)); k.box((0, 2.35, .255), (8.3, 2.2, .02), 'darko', .005, tint=(.012, .012, .014)); [k.bar((x, 0, 0), (x, 1.15, 0), .30, .30, 'painto', .02, tint=(.10, .105, .11)) for x in (-3.4, 3.4)]; [k.bar((x, .1, -1.6), (x, 2.6, -.2), .10, .10, 'painto', .01, tint=(.10, .105, .11)) for x in (-3.4, 0, 3.4)]; k.box((0, .10, -.6), (8.0, .20, 2.4), 'conco', .02, tint=(.8, .78, .75))
    k.solidbox(175.6, 0, 11.6, 179.4, 3.6, 19.2)
    # ---------- LOX trailer, still venting ----------
    trailer(k, (192.6, 0, -12.6), .12, r)
    # ---------- containers, stores, a crater ----------
    for x, z, y, a, c in ((186, 36, 0, .04, (.10, .20, .34)), (186.6, 39.4, 0, -.03, (.40, .10, .05)), (185.6, 37.4, 2.62, .10, (.50, .49, .46)), (173.2, 40.5, 0, 1.45, (.46, .30, .05))): container(k, (x, y, z), a, c)
    for i, (x, z) in enumerate(((193.4, 12.6), (195.0, 13.4), (194.0, 14.6))): pallet(k, (x, 0, z), i * .5); [crate(k, (x + dx, .15 + dy, z), i * .5) for dx, dy in ((-.0, 0), (.0, .62))[: 1 + i % 2]]
    k.solidbox(192.6, 0, 11.8, 195.9, 1.5, 15.3); slabs(k, (187, -9.5), 2.6, r); slabs(k, (171, 24.5), 3.4, r); slabs(k, (243.5, 12.5), 3.0, r)
    # ---------- what people put down when they were told there was no room ----------
    CL = [(.05, .05, .06), (.22, .035, .03), (.045, .07, .15), (.30, .24, .15), (.09, .13, .09), (.42, .41, .38), (.35, .14, .03)]
    for i in range(46):
        t = r.random(); x = 161 + 36 * t ** 1.4; z = r.choice([-1, 1]) * rr(1.0, 4.6) if x > 170 else rr(-6, 7); s = rr(.42, .78); w = s * rr(.62, .75); d = rr(.20, .30); c = np.asarray(CL[int(r.integers(7))]); up = r.random() < .45; case(k, (x, 0, z), rr(0, 6.28), s, w, d, c, up)
    for x, z, a in ((168.6, 3.0, .6), (183.0, -3.6, 2.2), (191.0, 3.6, 4.4)): k.box((x, .09, z), (.62, .16, .40), 'clotho', .06, ry=a, tint=(.24, .21, .17)); k.box((x + .5, .06, z + .3), (.40, .10, .30), 'clotho', .04, ry=a + 1, tint=(.12, .15, .22))
    pram(k, (176.6, 0, 3.2), 2.4); cones = [(161.8, -4.2, 0), (164.9, 4.6, 1), (172.9, -4.3, 0), (180.2, 4.7, 0), (189.5, -5.2, 1), (198.6, 5.6, 0), (198.6, -5.6, 0)]
    for x, z, d in cones: cone(k, (x, 0, z), rr(0, 6), down=bool(d))
    # ---------- flags ----------
    for i, z in enumerate((-15.6, -16.9, -18.2)): flag(k, (171.6 + i * .2, 0, z), 9.5 + (i == 1) * 1.2, i)
    # ---------- ARK 09: came down on its side beyond the hall ----------
    ark(k, r)
    return k
def strip(x0, z0, x1, z1, y):
    n = max(1, round(max(abs(x1 - x0), abs(z1 - z0)) / 2.)); lx = abs(x1 - x0) > abs(z1 - z0); P = []
    for i in range(n + 1): t = i / n; P += [(x0 + (x1 - x0) * t, y, z0), (x0 + (x1 - x0) * t, y, z1)] if lx else [(x0, y, z0 + (z1 - z0) * t), (x1, y, z0 + (z1 - z0) * t)]
    T = np.array([q for i in range(n) for q in ((2 * i, 2 * i + 1, 2 * i + 3), (2 * i, 2 * i + 3, 2 * i + 2))]); P = np.array(P, float); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); T[g[:, 1] < 0] = T[g[:, 1] < 0][:, ::-1]; return P, np.tile([0, 1, 0], (len(P), 1)), P[:, [0, 2]], T
def plinth(k, p, R, h=.7): k.lathe([(R + .5, 0), (R + .5, .22), (R + .46, .26), (R, .26), (R, h - .04), (R - .04, h), (0, h)], 28, 'conco', p, cap=False, tint=(.85, .83, .80)); k.solidbox(p[0] - R, 0, p[2] - R, p[0] + R, max(h, 1.2), p[2] + R)
def jersey(k, p, a, rz=0):
    o = [(-.30, 0, -1, .1), (-.30, .08, -1, .1), (-.14, .32, -.95, .3), (-.09, .82, -1, .06), (.09, .82, 1, .06), (.14, .32, .95, .3), (.30, .08, 1, .1), (.30, 0, 1, .1)]; d = yaw(a) @ V3(1, 0, 0)
    if rz: k.sweep(o, V3(*p) - d * 1.5 + [0, .3, 0], V3(*p) + d * 1.5 + [0, .3, 0], 'conco', step=1.5, roll=rz, tint=(.9, .88, .84))
    else: k.sweep(o, V3(*p) - d * 1.5, V3(*p) + d * 1.5, 'conco', step=1.5, tint=(.9, .88, .84)); k.box(V3(*p) + [0, .55, 0], (.5, .10, .26), 'painto', .002, ry=a, tint=(.62, .30, .03))
    s, c = abs(math.sin(a)) * 1.5 + .2, abs(math.cos(a)) * 1.5 + .2; k.solidbox(p[0] - c, 0, p[2] - s, p[0] + c, .84, p[2] + s)
def booth(k, p, r):
    x, _, z = p; k.boxc(x - 2.2, 0, z - 2.2, x + 2.2, .18, z + 2.2, 'conco', .02); k.boxc(x - 1.7, .18, z - 1.7, x + 1.7, 1.15, z + 1.7, 'painto', .02, tint=(.58, .60, .60)); k.boxc(x - 2.2, 2.95, z - 2.2, x + 2.2, 3.18, z + 2.2, 'painto', .03, tint=(.10, .12, .16)); k.boxc(x - 2.24, 3.0, z - 2.24, x + 2.24, 3.12, z + 2.24, 'painto', .01, tint=NAVY)
    for a in (-1.66, -.0, 1.66): [k.bar((x + a, 1.15, z + b), (x + a, 2.95, z + b), .07, .07, 'painto', .005, tint=(.08, .085, .09)) for b in (-1.66, 1.66)]; [k.bar((x + b, 1.15, z + a), (x + b, 2.95, z + a), .07, .07, 'painto', .005, tint=(.08, .085, .09)) for b in (-1.66, 1.66)]
    for s in (-1, 1): k.add('glasso', [[x - 1.66, 1.15, z + s * 1.67], [x + 1.66, 1.15, z + s * 1.67], [x + 1.66, 2.95, z + s * 1.67], [x - 1.66, 2.95, z + s * 1.67]], [[0, 0, s]] * 4, [[0, 0]] * 4, [[0, 1, 2], [0, 2, 3]], cast=False)
    k.box((x, 1.0, z + .9), (3.0, .05, .8), 'painto', .01, tint=(.20, .22, .24)); k.box((x, 2.92, z), (1.6, .04, .3), 'panelo', .003, cast=False)
    with k.at((x + .4, 1.22, z + 1.0), math.pi): k.box((0, .16, 0), (.52, .34, .04), 'darko', .01, tint=(.03, .03, .035)); pic(k, 'evac', (0, .16, .022), .48, .30, mat='screeno')
    pic(k, 'test', (x - 1.715, .72, z), 1.7, .53, ry=-math.pi / 2, mat='gprinto'); k.solidbox(x - 1.75, 0, z - 1.75, x + 1.75, 3.0, z + 1.75)
def mast(k, p, a, on):
    with k.at(p, a):
        k.lathe([(.55, 0), (.55, .5), (.50, .55), (.0, .55)], 20, 'conco', cap=False); k.cyl((0, .5, 0), (0, 21.5, 0), .21, 'galvo', 14, r1=.11, rings=12, cap=False); k.box((0, 21.4, 0), (3.4, .12, .9), 'galvo', .01); [k.tube([(x, 21.4, z), (x, 22.4, z)], .02, 'galvo', 6, 1) for x in (-1.6, 1.6) for z in (-.4, .4)]; [k.tube([(-1.6, y, z), (1.6, y, z)], .02, 'galvo', 6, 1) for y in (21.9, 22.4) for z in (-.4, .4)]
        for i in range(4):
            for j in range(2):
                with k.at((-1.2 + i * .8, 21.0 - j * .46, .28), 0, .62): k.box((0, 0, 0), (.66, .40, .16), 'darko', .02, tint=(.06, .06, .065)); k.box((0, 0, .083), (.58, .33, .008), 'floodo' if on else 'darko', .002, cast=False, tint=(1, 1, 1) if on else (.1, .1, .11))
        k.box((0, 1.4, .24), (.34, .6, .16), 'painto', .01, tint=(.30, .32, .33))
    k.solidbox(p[0] - .5, 0, p[2] - .5, p[0] + .5, 20, p[2] + .5)
def trailer(k, p, a, r):
    with k.at(p, a):
        k.lathe([(0, 0), (.6, .04), (1.05, .22), (1.22, .55), (1.24, .8), (1.24, 8.6), (1.22, 8.85), (1.05, 9.2), (.6, 9.36), (0, 9.4)], 32, 'painto', (-4.7, 2.15, 0), R=basis(V3(1, 0, 0)), tint=WHITE, cap=False); [k.lathe([(1.245, 0), (1.27, .01), (1.27, .11), (1.245, .12)], 32, 'galvo', (x, 2.15, 0), R=basis(V3(1, 0, 0)), cap=False) for x in (-3.8, -1.3, 1.2, 3.7)]
        for z in (-.55, .55): k.bar((-4.6, .92, z), (4.9, .92, z), .14, .26, 'painto', .01, tint=(.08, .085, .09), step=1.5)
        for x in (-3.6, -2.3, -1.0): k.cyl((x, .52, -1.12), (x, .52, 1.12), .06, 'painto', 8, tint=(.08, .085, .09)); [(k.cyl((x, .52, z - .15), (x, .52, z + .15), .52, 'rubbero', 22, bev=.05, tint=(.028, .028, .03)), k.cyl((x, .52, z + s * .10), (x, .52, z + s * .165), .27, 'painto', 14, tint=(.55, .55, .53))) for z, s in ((-1.0, -1), (1.0, 1))]
        for z in (-.55, .55): k.box((3.6, .45, z), (.14, .9, .14), 'painto', .01, tint=(.08, .085, .09)); k.box((3.6, .03, z), (.36, .05, .36), 'painto', .01, tint=(.08, .085, .09))
        k.box((-5.0, 1.55, 0), (.7, 1.4, 1.7), 'painto', .03, tint=(.52, .53, .52)); [k.cyl((-5.36, 1.2 + (i % 2) * .5, -.5 + i * .33), (-5.5, 1.2 + (i % 2) * .5, -.5 + i * .33), .07, 'galvo', 12) for i in range(4)]; k.tube([(-5.4, 1.2, -.5), (-6.0, .6, -.9), (-6.6, .06, -1.4), (-7.6, .06, -1.2), (-8.4, .06, -2.2)], .06, 'rubbero', 8, 5, tint=(.03, .03, .03))
        letters(k, 'LOX　液氧', (0, 2.45, 1.262), 0, .72, 'letters', (.55, .05, .03)); k.solidbox(-5.4, 0, -1.2, 4.9, 3.3, 1.2)
def container(k, p, a, c):
    with k.at(p, a):
        L, W, H = 6.06, 2.44, 2.59
        for z, s in ((-W / 2 + .03, -1), (W / 2 - .03, 1)): k.panel((-L / 2 * s, .14, z), (L * s, 0, 0), (0, H - .26, 0), 'linero', 3, tint=np.asarray(c) * 1.6)
        k.panel((-L / 2, H - .04, W / 2), (L, 0, 0), (0, 0, -W), 'linero', 3, uv90=True, tint=np.asarray(c) * 1.4)
        for x, s in ((-L / 2 + .03, 1), (L / 2 - .03, -1)): k.panel((x, .14, -W / 2 * s), (0, 0, W * s), (0, H - .26, 0), 'linero', 3, flip=False, tint=np.asarray(c) * 1.6)
        for x in (-L / 2 + .06, L / 2 - .06): [k.box((x, H / 2, z), (.15, H, .15), 'painto', .008, tint=c) for z in (-W / 2 + .07, W / 2 - .07)]; [k.box((x, y, 0), (.13, .15, W - .2), 'painto', .008, tint=c) for y in (.08, H - .08)]
        for z in (-W / 2 + .06, W / 2 - .06): [k.box((0, y, z), (L - .2, .14, .12), 'painto', .008, tint=c) for y in (.08, H - .07)]
        for z in (-.75, -.35, .35, .75): k.cyl((L / 2 + .02, .2, z), (L / 2 + .02, H - .2, z), .022, 'galvo', 6)
        if p[1] < 1: s, q = abs(math.sin(a)), abs(math.cos(a)); k.solidbox(-L / 2, 0, -W / 2, L / 2, H, W / 2)
def slabs(k, C, R, r):
    rr = lambda a, b: a + (b - a) * r.random()
    for ring_, n in ((.62, 8), (1.0, 13)):
        for i in range(n): a = i / n * 6.283 + rr(-.15, .15); d = R * ring_; t = (.50 if ring_ < .8 else .20) + rr(-.12, .12); o = V3(math.cos(a), 0, math.sin(a)); side = V3(-math.sin(a), 0, math.cos(a)); up = unit(V3(0, math.cos(t), 0) + o * math.sin(t)); k.box((C[0] + o[0] * d, .08 + .34 * (ring_ < .8), C[1] + o[2] * d), (rr(.9, 1.6) * R / 2.6, .20, rr(.7, 1.1) * R / 2.6), 'conco', .025, R=np.stack([side, up, np.cross(side, up)], 1) @ rotm(0, rr(-.3, .3), 0), tint=np.array([.60, .57, .53]) * rr(.7, 1.05))
    for i in range(70): a = rr(0, 6.283); d = R * (.7 + 1.5 * r.random() ** 1.8); s = .04 + .30 * r.random() ** 3; k.box((C[0] + math.cos(a) * d, s * .35, C[1] + math.sin(a) * d), (s * rr(.9, 1.6), s * rr(.5, .9), s), 'conco', s * .16, ry=rr(0, 6), rx=rr(-.5, .5), rz=rr(-.5, .5), tint=np.array([.46, .42, .38]) * rr(.6, 1.1))
    k.lathe([(R * .98, .16), (R * .8, .10), (R * .4, .05), (0, .03)], 24, 'conco', (C[0], 0, C[1]), tint=(.10, .08, .065), cap=False); k.solidbox(C[0] - R * .7, 0, C[1] - R * .7, C[0] + R * .7, .9, C[1] + R * .7)
def case(k, p, a, h, w, d, c, up):
    with k.at(p, a):
        if up: k.box((0, h / 2 + .05, 0), (w, h, d), 'clotho', .05, tint=c); [k.box((x, h / 2 + .05, d / 2 + .004), (.018, h * .86, .012), 'clotho', .004, tint=c * .6) for x in (-w * .28, 0, w * .28)]; [k.cyl((x, .03, -d * .3 - .012), (x, .03, -d * .3 + .012), .03, 'rubbero', 8, tint=(.03, .03, .03)) for x in (-w * .36, w * .36)]; k.tube([(-w * .2, h + .05, -d * .3), (-w * .2, h + .34, -d * .3), (w * .2, h + .34, -d * .3), (w * .2, h + .05, -d * .3)], .008, 'galvo', 5, 1)
        else: k.box((0, d / 2, 0), (w, d, h), 'clotho', .05, tint=c); [k.box((x, d + .003, 0), (.018, .010, h * .86), 'clotho', .003, tint=c * .6) for x in (-w * .28, 0, w * .28)]; k.tube([(-.07, d / 2, h / 2), (-.06, d / 2, h / 2 + .05), (.06, d / 2, h / 2 + .05), (.07, d / 2, h / 2)], .010, 'rubbero', 5, 3, tint=(.03, .03, .03))
def pram(k, p, a):
    with k.at(p, a, 0, 1.42):
        k.at; [k.lathe([(.12, 0), (.135, .004), (.135, .03), (.12, .034)], 16, 'rubbero', (x, .13, z), R=basis(V3(0, 0, 1)), cap=False, tint=(.03, .03, .03)) for x in (-.24, .24) for z in (-.28, .25)]; k.tube([(-.24, .13, -.26), (0, .42, 0), (.30, .92, .0), (.42, 1.0, 0)], .012, 'galvo', 6, 3); k.tube([(.24, .13, -.26), (0, .42, 0), (-.24, .62, 0)], .012, 'galvo', 6, 3); k.tube([(-.24, .13, .28), (0, .42, .02), (.30, .92, .28)], .012, 'galvo', 6, 3)
        k.grid(lambda u, v: V3(-.34 + .62 * u, .56 - .20 * math.sin(math.pi * u) - .06 * math.sin(math.pi * v), -.19 + .38 * v), 8, 5, 'clotho', two=True, tint=(.05, .10, .20)); k.grid(lambda u, v: V3(-.34 + .30 * math.cos(1.5 * u) * .9 - .02, .56 + .34 * math.sin(1.9 * u), -.19 + .38 * v), 8, 5, 'clotho', two=True, tint=(.05, .10, .20))
def flag(k, p, h, i):
    x, _, z = p; k.cyl((x, 0, z), (x, h, z), .05, 'galvo', 10, r1=.03, rings=5, cap=False); k.lathe([(0, 0), (.06, .02), (.07, .07), (.05, .12), (0, .14)], 12, 'galvo', (x, h, z), cap=False); k.lathe([(.16, 0), (.16, .06), (.06, .10)], 14, 'galvo', p, cap=False)
    C = [((.03, .07, .19), (.70, .69, .66)), ((.55, .54, .51), (.03, .07, .19)), ((.42, .06, .035), (.62, .40, .05))][i]; W, H = 2.7, 1.6
    def fn(u, v): return V3(x + .06 + W * u * .80, h - .15 - H * v - .55 * u * u * (.6 + .4 * v), z + .16 * math.sin(u * 7 + v * 1.4 + i) * u + .10 * math.sin(v * 5 + i) * u)
    n = 14; g = k.grid(fn, n, 7, 'clotho', two=True, tint=C[0])
    for q in k.parts[-2:]:                                                              # a plain ring on the field, by vertex
        uv = np.array([(a, b) for b in np.linspace(0, 1, 8) for a in np.linspace(0, 1, n + 1)]); d = np.hypot((uv[:, 0] - .5) * W, (uv[:, 1] - .5) * H); q['T'] = np.where((d < .5)[:, None], C[1], C[0])
def f1(k, p, r):                                                                        # one of the five that pushed a Saturn V: 5.6 m of bell and plumbing
    with k.at(np.asarray(p, float) + [0, .6, 0]):
        k.lathe([(1.86, 0), (1.80, .4), (1.66, 1.1), (1.42, 1.9), (1.08, 2.7), (.74, 3.35), (.50, 3.85), (.46, 4.0), (.52, 4.25), (.54, 4.6), (.54, 4.9), (.60, 4.95), (.60, 5.1), (.0, 5.15)], 40, 'paintd', cap=False, tint=(.16, .145, .135)); k.lathe([(1.78, .02), (1.62, 1.1), (1.38, 1.9), (1.04, 2.7), (.70, 3.35), (.0, 3.7)], 40, 'paintd', cap=False, tint=(.03, .028, .027)); k.parts[-1]['N'] *= -1; k.parts[-1]['I'] = k.parts[-1]['I'][:, ::-1]
        for y in np.arange(.15, 3.6, .30): R = np.interp(y, [0, .4, 1.1, 1.9, 2.7, 3.35, 3.85], [1.86, 1.80, 1.66, 1.42, 1.08, .74, .50]); k.lathe([(R + .005, 0), (R + .035, .015), (R + .035, .055), (R + .005, .07)], 40, 'galvo', (0, y, 0), cap=False)
        k.tube([(.95, 4.7, .3), (1.25, 4.2, .5), (1.35, 3.3, .6), (1.2, 2.7, .5)], .20, 'paintd', 12, 5, tint=(.20, .19, .18)); k.lathe([(0, 0), (.36, .02), (.42, .10), (.42, .70), (.36, .80), (0, .82)], 20, 'paintd', (.95, 4.0, -.35), tint=(.30, .28, .26), cap=False); k.tube([(-.55, 4.75, 0), (-1.05, 4.6, .2), (-1.25, 3.8, .3), (-1.15, 3.0, .3), (-.98, 2.55, .2)], .13, 'paintd', 10, 5, tint=(.24, .22, .20)); k.tube([(0, 4.75, .55), (.2, 4.5, .95), (.5, 3.9, 1.05), (.3, 3.2, .95)], .09, 'paintd', 8, 5, tint=(.34, .20, .11))
def ark(k, r):                                                                           # eight metres across, sixty long, broken at the tank joint
    rr = lambda a, b: a + (b - a) * r.random(); Rr = 4.1
    def hull(c, a, tilt, x0, x1, tear0=False, tear1=False, roll=0, seg=44):
        M = yaw(a) @ rotm(0, 0, tilt); n = int((x1 - x0) / 1.4); an = np.linspace(0, 2 * math.pi, seg + 1); jag = lambda t, s: .9 * math.sin(t * 5 + s) + .5 * math.sin(t * 13 + s * 2) + .3 * math.sin(t * 29)
        P = []; N = []; U = []; T = []; C = []
        for i in range(n + 1):
            x = x0 + (x1 - x0) * i / n
            for t in an: e = x + ((jag(t, 1) if tear1 else 0) * max(0, (i - n + 3) / 3) if i > n - 3 else (jag(t, 2) if tear0 else 0) * max(0, (3 - i) / 3) if i < 3 else 0); y, z = math.cos(t + roll), math.sin(t + roll); dent = .55 * max(0, -y - .80) / .2 if y < -.80 else 0; q = Rr * (1 - dent * .16); P.append((e, y * q, z * q)); N.append((0, y, z)); U.append((t * Rr / 1., x / 1.)); s = .5 + .5 * math.sin(x * .7 + 3 * math.sin(t * 2)); g = .78 - .10 * s; bk = (abs((x - x0) % 11.2 - 5) < .7); near = max(0, 1 - abs(x - (x1 if tear1 else x0)) / 7) if (tear0 or tear1) else 0; C.append(np.array([.05, .05, .055] if bk else [g, g * .985, g * .96]) * (1 - .82 * near * (.6 + .4 * math.sin(t * 7))))
        for i in range(n):
            for j in range(seg): a_, b_ = i * (seg + 1) + j, (i + 1) * (seg + 1) + j; T += [(a_, a_ + 1, b_ + 1), (a_, b_ + 1, b_)]
        P, N, T = np.array(P), np.array(N), np.array(T); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); f = (g * N[T[:, 0]]).sum(1) < 0; T[f] = T[f][:, ::-1]; c = np.asarray(c, float)
        k.add('painto', P @ M.T + c, N @ M.T, U, T, tint=C); k.add('painto', P * [1, .985, .985] @ M.T + c, -N @ M.T, U, T[:, ::-1], tint=(.10, .085, .07), cast=False)
        for x in np.arange(x0 + .8, x1 - .5, 1.4): k.lathe([(Rr + .004, 0), (Rr + .05, .01), (Rr + .05, .07), (Rr + .004, .08)], seg, 'painto', c + M @ V3(x, 0, 0), R=np.stack([M @ V3(0, 1, 0), M @ V3(0, 0, 1), M @ V3(1, 0, 0)], 1), cap=False, tint=(.60, .59, .57)) if (x - x0) % 2.8 < 1.4 else None
        end = x1 if tear1 else x0 if tear0 else None
        if end is not None:                                                              # ribs and stringers showing in the break, a tank dome inside
            s = 1 if tear1 else -1
            for i in range(3): k.lathe([(Rr - .30, 0), (Rr - .05, 0), (Rr - .05, .12), (Rr - .30, .12), (Rr - .30, 0)], seg, 'galvo', c + M @ V3(end - s * (1.0 + i * 1.5), 0, 0), R=np.stack([M @ V3(0, 1, 0), M @ V3(0, 0, 1), M @ V3(1, 0, 0)], 1), cap=False)
            for i in range(26): t = i / 26 * 6.283; o = V3(0, math.cos(t), math.sin(t)) * (Rr - .13); k.bar(c + M @ (o + [end - s * 5, 0, 0]), c + M @ (o + [end + s * rr(-.6, 1.6), 0, 0]), .06, .14, 'galvo', .004, step=2)
            k.lathe([(Rr - .4, 0), (Rr - .7, .7), (Rr - 1.6, 1.5), (Rr - 2.9, 2.0), (0, 2.2)], 32, 'painto', c + M @ V3(end - s * 5.2, 0, 0), R=np.stack([M @ V3(0, 1, 0) , M @ V3(0, 0, 1) * s, M @ V3(1, 0, 0) * s], 1), cap=False, tint=(.40, .32, .20))
        return M, c
    M, c = hull((262, 3.75, 34), .12, 0, -24, 4, tear1=True)
    # engines
    k.lathe([(0, 0), (Rr - .05, 0), (Rr - .05, .5)], 40, 'painto', c + M @ V3(-24.0, 0, 0), R=np.stack([M @ V3(0, 1, 0), M @ V3(0, 0, 1), M @ V3(1, 0, 0)], 1), cap=False, tint=(.07, .068, .066))
    for y, z in [(0, 0)] + [(2.5 * math.cos(i * 1.0472), 2.5 * math.sin(i * 1.0472)) for i in range(6)]:
        o = c + M @ V3(-24.0, y, z); D = basis(M @ V3(-1, 0, 0)); k.lathe([(.28, 0), (.34, .4), (.30, .7), (.42, 1.0), (.66, 1.6), (.84, 2.3), (.92, 2.9)], 22, 'paintd', o, R=D, cap=False, tint=(.13, .115, .105)); k.lathe([(.90, 2.88), (.80, 2.3), (.62, 1.6), (.38, 1.0), (0, .7)], 22, 'paintd', o, R=D, cap=False, tint=(.03, .028, .026)); k.parts[-1]['N'] *= -1; k.parts[-1]['I'] = k.parts[-1]['I'][:, ::-1]
    for t in (.6, 2.7, 4.8): o = V3(0, math.cos(t), math.sin(t)); k.add('painto', *fin(c, M, o, Rr), tint=(.09, .09, .10))
    M2, c2 = hull((276.5, 3.9, 27.0), -.42, .05, -1, 15, tear0=True, roll=.4)
    k.lathe([(Rr, 0), (Rr - .15, 1.5), (Rr - .7, 3.4), (Rr - 1.7, 5.4), (Rr - 2.9, 7.0), (.5, 7.8), (0, 7.95)], 44, 'painto', c2 + M2 @ V3(15, 0, 0), R=np.stack([M2 @ V3(0, 1, 0), M2 @ V3(0, 0, 1), M2 @ V3(1, 0, 0)], 1), cap=False, tint=(.74, .73, .71))
    with k.at(c, 0, R=M): letters(k, '方舟 09', (-12.0, 1.0, -Rr * .982), math.pi, 2.6, 'letters', (.05, .07, .14), sp=1.1); letters(k, '方舟 09', (-12.0, 1.0, Rr * .985), 0, 2.6, 'letters', (.05, .07, .14), sp=1.1)
    for i in range(60): a = rr(0, 6.283); d = 3 + 13 * r.random() ** 1.4; x, z = 268 + math.cos(a) * d, 31 + math.sin(a) * d * .8; s = rr(.3, 1.6); w = s * rr(.5, 1); c0 = rr(0, 6.28); e = rr(.05, .5); k.grid(lambda u, v, x=x, z=z, s=s, w=w, c0=c0, e=e: V3(x, .05 + e * (u - .5) ** 2 * 2 + e * .4 * v, z) + yaw(c0) @ V3((u - .5) * s, 0, (v - .5) * w), 4, 2, 'painto', two=True, tint=np.array([.60, .58, .55]) * rr(.15, 1))
    k.solidbox(236.5, 0, 30, 267, 8, 40); k.solidbox(268, 0, 20, 300, 8, 34)
def fin(c, M, o, R):
    A = [V3(-24, 0, 0) + o * R, V3(-17, 0, 0) + o * R, V3(-22, 0, 0) + o * (R + 3.0), V3(-25, 0, 0) + o * (R + 3.0)]; n = np.cross(V3(1, 0, 0), o); P = []; N = []
    for s in (1, -1): P += [c + M @ (a + n * s * (.12 if i < 2 else .04)) for i, a in enumerate(A)]; N += [M @ (n * s)] * 4
    T = [(0, 1, 2), (0, 2, 3), (4, 6, 5), (4, 7, 6)]; P, N, T = np.array(P), np.array(N), np.array(T); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); f = (g * N[T[:, 0]]).sum(1) < 0; T[f] = T[f][:, ::-1]; return P, N, P[:, [0, 1]], T
_o = lambda d, **q: dict(d, out=1, **q)
L_ = lab.MATS
MATS = dict(aprono=dict(tex='apron', out=1, color=(1.12, 1.12, 1.12)), linep=dict(tex='paint', color=(1.5, 1.5, 1.5), out=1, offset=-2), linero=L_['linero'], painto=L_['painto'], paintd=dict(rough=.5, metal=.35, color=(1.7, 1.7, 1.7), out=1), conco=L_['conco'], galvo=_o(L_['galv']), rubbero=_o(L_['rubber']), darko=_o(L_['dark']), clotho=dict(tex='fabric', color=(3.2, 3.2, 3.2), out=1), glasso=_o(L_['glass']), chain=dict(tex='chain.webp', clip=1, blend=1, out=1, metal=.4, rough=.5, two=1), letters=dict(rough=.45, out=1, offset=-2), gprinto=_o(dict(tex='labart.png', rough=.5)), print=L_['print'], goodso=dict(tex='goods.png', rough=.5, out=1), screeno=dict(tex='labart.png', emit=3, show=1.5, rough=.2, out=1), panelo=dict(emit=7, show=2.4, color=(.86, .93, 1), out=1), lampo=dict(emit=60, show=5, color=(1, .88, .70), out=1), floodo=dict(emit=520, show=9, color=(.88, .94, 1), out=1),
    crate=dict(rough=.6), wood=_o(L_['wood']), steel=_o(L_['steel']), rubber=_o(L_['rubber']), paint=L_['painto'], cone=_o(L_['cone']), galv=_o(L_['galv']))
GROUPS = dict(main=dict(world=True, sun=True, emit=['panelo', 'lampo', 'floodo', 'screeno']), fire=dict())
EYE = (180., 2., 0.); BOX = (150, 0, -60, 300, 40, 60); CAP = 4.
def stand(S):
    S.context([(100, -.6, -400, 156, -.0, 400, (.10, .095, .09)), (300, -.6, -400, 700, 0, 400, (.10, .095, .09)), (100, 0, -40, 158, 18, -18, (.2, .17, .14)), (100, 0, 18, 158, 18, 40, (.2, .17, .14)), (199.8, 0, -16.3, 236.2, 12.6, 16.3, (.3, .3, .3)), (199.8, 12.6, -11, 236.2, 14, 11, (.2, .2, .2)), (199.8, 14, -5, 236.2, 15.4, 5, (.2, .2, .2))]); L = {}
    for p, e in (((267, 4.0, 31), 9000), ((258, 7.5, 33), 5000), ((272, 1.5, 24), 3500), ((187, 1.0, -9.5), 260), ((171, 1.0, 24.5), 380)): L[S.light('POINT', p, e, (1, .38, .10), 1.0)] = 'fire'
    return L
