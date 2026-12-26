# Stellar Suits: a flagship store for space suits, half emptied and left open. Game coordinates; the street door is at x 45..53, z -18.
import numpy as np, math, os
from kit import *
from props import Prop, cell
PR = os.environ.get('PROPS', '/home/claude/b/pr/')
TILES = dict(terrazzo=2.4, timber=1.2, plaster=2., paint=1., galv=1., fabric=.5, conc=3.)
F = .17; X0, X1, Z0, Z1 = 40.5, 57.5, -35.5, -18.5; H = 5.08
WARM = (1, .82, .62)
# the print sheet (2048 square): x, y, w, h in pixels
ART = dict(pan=(0, 0, 2048, 1024), a=(0, 1024, 512, 768), b=(512, 1024, 512, 768), pos=(1024, 1024, 384, 240), exit=(1408, 1024, 384, 160), sale=(1024, 1280, 512, 256), tag=(1536, 1280, 256, 128), tab=(1792, 1024, 256, 384), box0=(1024, 1536, 256, 256), box1=(1280, 1536, 256, 256), box2=(1536, 1536, 256, 256), box3=(1792, 1536, 256, 256), band=(0, 1792, 1024, 128), bag=(1024, 1792, 256, 256), care=(1280, 1792, 256, 256))
def art(n): x, y, w, h = ART[n]; return (x + 1.5) / 2048, (y + 1.5) / 2048, (w - 3) / 2048, (h - 3) / 2048
def picture(k, n, c, w, h, ry=0, rx=0, mat='print', d=.002, tint=None, R=None):     # a flat print, facing +z of its frame
    u, v, a, b = art(n)
    with k.at(c, ry, rx, 0, R=R): return k.add(mat, [[-w / 2, -h / 2, d], [w / 2, -h / 2, d], [w / 2, h / 2, d], [-w / 2, h / 2, d]], [[0, 0, 1]] * 4, [[u, v + b], [u + a, v + b], [u + a, v], [u, v]], [[0, 1, 2], [0, 2, 3]], tint=tint, cast=False)
def led(k, a, b, r=.008, mat='led'): return k.bar(a, b, r * 2, r * 1.4, mat, .001, cap=True, cast=False, seg=1)

def build():
    k = Kit(TILES); r = k.r; helm = Prop(PR + 'helmet_s.json', 50); gl = Prop(PR + 'glove_s.json', 70)
    def helmet(p, ry=0, rx=0, rz=0, c=(.86, .87, .88), s=.36): helm.put(k, p, s, lambda n: ('gold', (1, 1, 1)) if n == 'visor' else ('gloss', c), ry=ry, rx=rx, rz=rz)
    def gloves(p, ry=0, c=(.82, .83, .84)):
        for d, m in ((-.075, 0), (.075, .25)): gl.put(k, np.asarray(p) + yaw(ry) @ V3(d, 0, 0), .27, lambda n: ('cloth', c), ry=ry + m, rx=-1.35, stand=True)
    def carton(p, w, h, d, ry=0, n=None, rx=0, rz=0, tint=(.80, .80, .79)):
        with k.at(p, ry, rx, rz):
            k.box((0, h / 2, 0), (w, h, d), 'gloss2', .003, tint=tint); picture(k, n or f'box{r.integers(4)}', (0, h / 2, d / 2), min(w, h) * .92, min(w, h) * .92)
    def folded(p, ry=0, n=4, c=(.75, .30, .10)):
        with k.at(p, ry):
            for i in range(n): k.box((r.normal(0, .006), .03 + i * .058, r.normal(0, .006)), (.34, .056, .27), 'cloth', .026, tint=np.asarray(c) * r.uniform(.85, 1.1), ry=r.normal(0, .03))
    def boots(p, ry=0, c=(.10, .10, .11)):
        C = [(.040, .182, .030, .030), (.046, .165, .047, .040), (.052, .11, .053, .046), (.060, .05, .050, .054), (.078, -.005, .047, .066), (.115, -.045, .050, .066), (.17, -.055, .055, .064), (.25, -.055, .060, .066), (.33, -.055, .064, .068)]; D = [V3(0, .1, -1), V3(0, .1, -1), V3(0, .15, -1), V3(0, .3, -1), V3(0, .8, -1), V3(0, 1, -.5), V3(0, 1, -.1), V3(0, 1, 0), V3(0, 1, 0)]
        with k.at(p, ry):
            for x in (-.075, .075):
                P = []; m = 10
                for (y, z, rx, rn), d in zip(C, D): d = unit(d); n = np.cross(V3(1, 0, 0), d); P += [V3(x, y, z) + V3(1, 0, 0) * rx * math.cos(a) + n * rn * math.sin(a) for a in np.linspace(0, 2 * math.pi, m + 1)]
                P = np.array(P); P[:, 1] = np.maximum(P[:, 1], .018); T = [t for i in range(len(C) - 1) for j in range(m) for t in ((i * (m + 1) + j, i * (m + 1) + j + 1, (i + 1) * (m + 1) + j + 1), (i * (m + 1) + j, (i + 1) * (m + 1) + j + 1, (i + 1) * (m + 1) + j))]; T = np.array(T); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); cn = np.array([[x, C[t[0] // (m + 1)][0], C[t[0] // (m + 1)][1]] for t in T]); f = (g * (P[T].mean(1) - cn)).sum(1) < 0; T[f] = T[f][:, ::-1]; g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P); [np.add.at(N, T[:, q], g) for q in range(3)]; k.add('cloth', P, N, P[:, [2, 1]] * 2, T, tint=c)
                k.box((x, .014, .045), (.108, .028, .275), 'rubber', .012, tint=(.03, .03, .03)); k.lathe([(.062, 0), (.072, .006), (.072, .02), (.062, .026)], 10, 'steel', (x, .325, -.055), cap=False)
    # ---- floor, shell ----
    def ash(P): d = np.hypot((P[:, 0] - 49) / 5.2, (P[:, 2] + 17.6) / 4.4); q = np.clip(1.15 - d + .22 * np.sin(P[:, 0] * 2.1 + P[:, 2]) + .16 * np.sin(P[:, 2] * 3.7 - P[:, 0] * 1.3), 0, 1); return 1 - np.outer(q, [.50, .54, .60])
    f = k.panel((X0, F, Z1 + .5), (X1 - X0, 0, 0), (0, 0, Z0 - Z1 - .5), 'terrazzo', 26, cell=.5, cast=False); f['T'] = ash(f['P'])
    k.panel((X0, F, Z0), (X1 - X0, 0, 0), (0, H - F, 0), 'plaster', 14, cast=False)
    k.panel((X0, 4.95, Z0), (X1 - X0, 0, 0), (0, 0, Z1 - Z0), 'plaster', 7, tint=(.045, .046, .05), cast=False)
    # ---- side walls: oak slats round lit recesses ----
    BZ = [-31.0, -28.6, -26.2, -23.8, -21.4]; bw, by0, by1 = 1.62, F + .42, F + 2.72; TOP = 3.55
    for sd in (0, 1):
        x = X0 if sd == 0 else X1; s = 1 if sd == 0 else -1; xi = x + s * .05            # xi: face of the cladding
        def wall(z0, z1, y0, y1, mat='timber', X=None, dens=16, tint=None):
            X = xi if X is None else X; k.panel((X, y0, z1 if sd == 0 else z0), (0, 0, (z0 - z1) if sd == 0 else (z1 - z0)), (0, y1 - y0, 0), mat, dens, uvo=(0, 0), tint=tint, cast=False)
        e = [Z0] + sum([[z - bw / 2, z + bw / 2] for z in BZ], []) + [Z1]
        for i in range(0, len(e), 2): wall(e[i], e[i + 1], F, TOP)
        for i in range(1, len(e) - 1, 2): wall(e[i], e[i + 1], F, by0); wall(e[i], e[i + 1], by1, TOP)
        wall(Z0, Z1, TOP, H, 'plaster', x, 9, (.92, .92, .92)); k.boxc(min(x, xi + s * .10), TOP, Z0, max(x, xi + s * .10), TOP + .035, Z1, 'steelp', .004, tint=(.05, .05, .055)); led(k, (xi + s * .03, TOP + .05, Z0 + .1), (xi + s * .03, TOP + .05, -23.2 if sd else Z1 - .1), .012, 'ledw')
        for i, z in enumerate(BZ):                                                        # a recess: back, sides, shelves, light under each shelf
            dp = .43; xb = xi - s * dp; Zs = (z - bw / 2, z + bw / 2); wall(*Zs, by0, by1, 'plaster', xb, 18, (.95, .95, .96))
            for zz, fl in ((Zs[0], 0), (Zs[1], 1)): k.panel((min(xb, xi), by0, zz), (dp, 0, 0), (0, by1 - by0, 0), 'plaster', 14, flip=bool(fl), tint=(.95, .95, .96), cast=False)
            for yy, fl in ((by0, 0), (by1, 1)): k.panel((min(xb, xi), yy, Zs[1]), (dp, 0, 0), (0, 0, -bw), 'plaster', 14, flip=bool(fl), tint=(.95, .95, .96), cast=False)
            for a, b in (((xi, by0, Zs[0]), (xi, by1, Zs[0])), ((xi, by0, Zs[1]), (xi, by1, Zs[1])), ((xi, by0, Zs[0]), (xi, by0, Zs[1])), ((xi, by1, Zs[0]), (xi, by1, Zs[1]))): k.bar(a, b, .03, .05, 'steelp', .003, tint=(.06, .06, .065), seg=2)
            broken = sd == 1 and i == 3; dead = (sd == 1 and i >= 3)
            for j in range(4):
                y = by0 + .02 + j * .58; tilt = .32 if broken and j == 2 else 0
                if j: k.box((xb + s * .20, y - .02 - (.10 if tilt else 0), z), (.38, .022, bw - .04), 'gloss2', .003, rx=tilt, tint=(.86, .86, .87))
                if not dead: led(k, (xb + s * .37, y + .545, Zs[0] + .04), (xb + s * .37, y + .545, Zs[1] - .04), .007)
                if tilt: continue
                yy = y + (0 if j else -.02) - (.0 if j == 0 else .008); kind = (i * 3 + j * 2 + sd) % 5; X = xb + s * .2; Y = yaw(math.pi / 2 if sd == 0 else -math.pi / 2)
                n = {0: 3, 1: 4, 2: 5, 3: 3, 4: 4}[kind]
                for q in range(n):
                    if r.random() < .30 + .25 * (j in (1, 2)) * (i >= 2): continue
                    zz = z + (q - (n - 1) / 2) * (bw - .2) / n + r.normal(0, .02); a = (math.pi / 2 if sd == 0 else -math.pi / 2) + r.normal(0, .12); p = (X, yy, zz)
                    if kind == 0: helmet(p, a, c=[(.86, .87, .88), (.80, .42, .16), (.18, .19, .21)][q % 3] if i % 2 else (.86, .87, .88))
                    elif kind == 1: gloves(p, a, [(.82, .83, .84), (.72, .30, .10), (.16, .17, .19)][(i + q) % 3])
                    elif kind == 2: carton(p, .22, .22 + .1 * (q % 2), .20, a)
                    elif kind == 3: folded(p, a, int(r.integers(2, 6)), [(.78, .32, .10), (.14, .18, .26), (.70, .70, .68)][(q + i) % 3])
                    else: boots(p, a, [(.70, .70, .70), (.10, .10, .11)][q % 2])
    # ---- back wall: the big picture, two posters, oak either side ----
    zb = Z0 + .06
    for a, b in ((X0, 45.25), (52.75, X1)): k.panel((a, F, zb), (b - a, 0, 0), (0, H - F, 0), 'timber', 14, uvo=(a / 1.2, 0), cast=False)
    picture(k, 'pan', (49, 2.82, zb + .03), 7.2, 3.6, mat='box'); fr = dict(tint=(.05, .05, .055))
    for a, b in (((45.38, .98, 0), (52.62, .98, 0)), ((45.38, 4.66, 0), (52.62, 4.66, 0)), ((45.38, .98, 0), (45.38, 4.66, 0)), ((52.62, .98, 0), (52.62, 4.66, 0))): k.bar(V3(*a) + [0, 0, zb + .02], V3(*b) + [0, 0, zb + .02], .07, .10, 'steelp', .004, seg=4, **fr)
    for n, x in (('a', 42.86), ('b', 55.14)):
        k.box((x, 2.55, zb + .035), (1.62, 2.38, .07), 'steelp', .006, **fr); picture(k, n, (x, 2.55, zb + .072), 1.50, 2.25, mat='box')
    # ---- plinths ----
    def lip(x0, x1, z0, z1, h): k.boxc(x0, F + .035, z0, x1, F + h, z1, 'gloss2', .012, tint=(.88, .88, .89)); k.boxc(x0 + .06, F, z0 + .06, x1 - .06, F + .035, z1 - .06, 'steelp', .001, tint=(.03, .03, .03))
    lip(42.5, 55.5, -34.7, -31.95, .26); led(k, (42.6, F + .025, -31.93), (55.4, F + .025, -31.93), .010); k.solidbox(42.5, 0, -34.7, 55.5, F + .26, -31.95)
    for x, z in ((44.5, -27.5), (53.5, -27.8)): k.lathe([(.64, 0), (.64, .035)], 40, 'steelp', (x, F, z), cap=False, tint=(.03, .03, .03)); k.lathe([(.60, .035), (.72, .035), (.735, .05), (.735, .245), (.72, .26), (0, .26)], 48, 'gloss2', (x, F, z), tint=(.88, .88, .89), cap=False); k.lathe([(.700, .018), (.712, .018), (.712, .032), (.700, .032)], 48, 'led', (x, F, z), cap=False, cast=False)
    # ---- the table in the middle ----
    with k.at((49, F, -27.3)):
        k.box((0, .86, 0), (3.2, .05, 1.5), 'oak', .006); k.box((0, .80, 0), (3.0, .07, 1.3), 'steelp', .003, tint=(.05, .05, .055))
        for x in (-1.42, 1.42):
            for z in (-.62, .62): k.bar((x, 0, z), (x, .78, z), .05, .05, 'steelp', .004, tint=(.05, .05, .055))
            k.bar((x, .05, -.62), (x, .05, .62), .03, .03, 'steelp', .003, tint=(.05, .05, .055))
        for x, a in ((-1.05, .3), (.95, -.5)): k.lathe([(.11, 0), (.11, .012), (.02, .02), (.02, .13), (.09, .14)], 20, 'steel', (x, .885, 0), cap=False); helmet((x, 1.02, 0), a)
        gloves((-.35, .885, .30), .2); gloves((.25, .885, -.25), -.7, (.72, .30, .10)); carton((-.1, .885, .1), .30, .14, .22, .4, 'box1'); boots((.45, .885, .35), .4, (.7, .7, .7))
        k.box((.05, .92, -.55), (.20, .012, .30), 'dark', .004, rx=.0, ry=.3, tint=(.05, .05, .055)); k.solidbox(-1.6, 0, -.75, 1.6, .91, .75)
    helmet((49.75, F, -25.9), 2.2, rx=.5, rz=1.2)
    # ---- the counter ----
    with k.at((53, F, -23.5)):
        k.box((0, .50, 0), (5.0, 1.0, .92), 'steelp', .004, tint=(.045, .045, .05)); k.panel((-2.5, .03, .465), (5.0, 0, 0), (0, .97, 0), 'timber', 20, cast=False); k.panel((-2.505, .03, -.46), (0, 0, .92), (0, .97, 0), 'timber', 20, cast=False); k.panel((2.505, .03, .46), (0, 0, -.92), (0, .97, 0), 'timber', 20, cast=False); k.box((0, 1.035, 0), (5.14, .07, 1.04), 'stone', .008); led(k, (-2.45, .985, .492), (2.45, .985, .492), .009, 'ledw'); k.solidbox(-2.55, 0, -.52, 2.55, 1.07, .52)
        k.box((.8, 1.085, -.05), (.24, .03, .18), 'steelp', .005, tint=(.1, .1, .11)); k.bar((.8, 1.09, -.09), (.8, 1.24, -.06), .04, .03, 'steelp', .003, tint=(.1, .1, .11))
        with k.at((.8, 1.34, -.02), 0, -.22): k.box((0, 0, 0), (.42, .27, .022), 'dark', .008, tint=(.03, .03, .035)); picture(k, 'pos', (0, 0, -.0115), .39, .244, ry=math.pi, mat='box')
        with k.at((.1, 1.07, .2), -.3): k.box((0, .02, 0), (.09, .035, .16), 'dark', .008, rx=.25, tint=(.04, .04, .045))
        for i in range(3): bag(k, (-1.7 + i * .30, 1.07, -.1 + .05 * i), .12 * i)
        folded((1.9, 1.07, 0), .3, 3, (.14, .18, .26)); carton((2.2, 1.07, .1), .22, .22, .2, -.5, 'box2')
    stool(k, (53.4, F, -24.7), .4); stool(k, (51.9, F + .17, -25.3), 1.1, rx=1.42)
    # ---- a rail of flight suits by the window, and one that went over ----
    rail(k, (42.6, F, -20.3), math.pi / 2, 9); 
    with k.at((55.2, F + .05, -26.2), 1.2, 0, 0): pass
    # ---- ceiling: black grid, ducts, track lights, two rings of light ----
    G = 4.18
    for x in np.arange(41.7, 57, 2.4): k.bar((x, G, Z0 + .2), (x, G, Z1 - .2 if x < 53 else -22.2), .035, .05, 'steelp', .002, tint=(.03, .03, .032), step=2.2)
    for z in np.arange(-34.3, -18.6, 2.4): k.bar((X0 + .2, G, z), (X1 - .2 if z < -22 else 53, G, z), .035, .05, 'steelp', .002, tint=(.03, .03, .032), step=2.2)
    for x in (42.9, 55.1): k.cyl((x, 4.66, Z0 + .1), (x, 4.66, -21.9 if x > 50 else Z1 - .1), .24, 'galv', 16, cap=True, rings=8); [k.lathe([(.245, 0), (.262, .008), (.262, .03), (.245, .038)], 16, 'galv', (x, 4.66, z), R=basis(V3(0, 0, 1)), cap=False) for z in np.arange(-34, -22, 2.0)]
    for x in (45.3, 52.7):
        for z in np.arange(-33.1, -21, 2.4):
            with k.at((x, G - .03, z)): k.cyl((0, 0, 0), (0, -.10, 0), .012, 'steelp', 6, tint=(.03, .03, .03)); a = V3(.35 if x < 49 else -.35, -1, r.normal(0, .3)); a = unit(a); k.cyl(V3(0, -.10, 0) - a * .02, V3(0, -.10, 0) + a * .17, .042, 'steelp', 12, tint=(.035, .035, .04), bev=.004); k.cyl(V3(0, -.10, 0) + a * .1705, V3(0, -.10, 0) + a * .172, .034, 'led' if not (x > 50 and z > -25) else 'dark', 12, cast=False)
    ring(k, (49, 3.72, -31.4), 1.55, 0, 0, 'led'); ring(k, (49, 3.55, -23.6), 1.55, .20, .12, 'ledf')
    # ---- the front corner that came down ----
    rr = lambda a, b: a + (b - a) * r.random()
    for i in range(9):                                                                     # ceiling tiles, broken
        w, d = rr(.4, 1.15), rr(.4, 1.15); k.box((rr(53.6, 57), F + .03 + i * .022, rr(-21.6, -19)), (w, .018, d), 'plaster', .002, ry=rr(0, 6), rx=rr(-.12, .12), rz=rr(-.12, .12), tint=(.62, .61, .58))
    k.cyl((56.6, F + .25, -21.6), (54.4, F + .36, -19.3), .24, 'galv', 14, cap=False, rings=3); k.cyl((56.6, F + .25, -21.6), (54.4, F + .36, -19.3), .236, 'galv', 14, cap=False, rings=1)['N'] *= -1
    for i in range(70): s = .02 + .10 * r.random() ** 2; k.box((rr(52.6, 57.3), F + s * .3, rr(-22.4, -18.4)), (s * 1.4, s * .6, s), 'plaster', s * .1, ry=rr(0, 6), rx=rr(-.4, .4), tint=(.55, .54, .51))
    for i in range(6): a = V3(rr(53.4, 57), G + .3, rr(-21.8, -19)); k.tube([a, a + [rr(-.1, .1), -.5, rr(-.1, .1)], a + [rr(-.3, .3), -1.1 - rr(0, .9), rr(-.3, .3)]], .006 if i % 2 else .011, 'rubber', 5, 4, tint=[(.5, .05, .03), (.03, .03, .03), (.1, .15, .4)][i % 3])
    k.bar((53, G, -22.2), (54.4, 2.4, -20.6), .035, .05, 'steelp', .002, tint=(.03, .03, .032)); k.bar((55.4, G, -22.2), (56.4, F + .4, -19.6), .035, .05, 'steelp', .002, tint=(.03, .03, .032))
    # ---- what got dropped ----
    for p, a, rx, rz, c in (((44.6, F, -24.1), .4, .9, .3, (.86, .87, .88)), ((46.2, F, -19.4), 2.1, 1.2, 0, (.80, .42, .16)), ((52.2, F, -20.6), 4.0, .3, 1.4, (.86, .87, .88))): helmet(p, a, rx, rz, c)
    for i in range(12): n = f'box{i % 4}'; carton((rr(41.6, 46.4) if i % 2 else rr(50.8, 52.6), F, rr(-30.5, -19.2)), .22, .22, .2, rr(0, 6), n, rx=[0, 1.5708][i % 3 == 0], tint=(.78, .78, .77)) if i % 4 != 3 else folded((rr(41.8, 46), F, rr(-29, -20)), rr(0, 6), 1, (.75, .30, .10))
    for i in range(3): bag(k, (rr(45.6, 47), F, rr(-26, -19.5)), rr(0, 6), fallen=i == 1)
    gloves((47.9, F, -24.4), 1.1); gloves((50.6, F, -21.1), 4.1, (.72, .30, .10)); boots((46.9, F, -29.4), .8, (.7, .7, .7))
    # ---- the street side: portal, frames, a door leaf left standing ----
    fm = dict(tint=(.055, .055, .06)); z = -18.12
    for x in (45, 53): k.box((x, (F + 3.6) / 2, z), (.16, 3.6 - F, .22), 'steelp', .006, **fm)
    k.box((49, 3.56, z), (8.16, .16, .26), 'steelp', .006, **fm); k.box((49, F + .006, -18.25), (7.84, .012, .30), 'steel', .003)
    for a, b in ((40.5, 45), (53, 57.5)):
        k.boxc(a, 0, -18.42, b, F + .40, -18.0, 'stone', .01); k.boxc(a, 3.5, -18.3, b, 3.62, -18.0, 'steelp', .004, **fm); k.boxc(a, F + .40, -18.16, b, F + .46, -18.04, 'steelp', .004, **fm)
        for i in range(1, 3): x = a + (b - a) * i / 3; k.box((x, (F + 3.96) / 2, -18.1), (.05, 3.5 - F - .46, .09), 'steelp', .003, **fm)
        k.panel((a, 3.62, -18.5), (b - a, 0, 0), (0, H - 3.62, 0), 'plaster', 8, flip=True, cast=False)
    k.panel((45, 3.62, -18.5), (8, 0, 0), (0, H - 3.62, 0), 'plaster', 8, flip=True, cast=False)
    for x, ok in ((46.05, 1), (51.95, 0)):                                                 # sliding leaves
        with k.at((x, F, -18.34)):
            for a, b in (((-.95, .02, 0), (.95, .02, 0)), ((-.95, 3.24, 0), (.95, 3.24, 0)), ((-.95, .02, 0), (-.95, 3.24, 0)), ((.95, .02, 0), (.95, 3.24, 0))): k.bar(a, b, .045, .05, 'steelp', .004, seg=3, **fm)
            if ok: k.add('glass', [[-.95, .02, 0], [.95, .02, 0], [.95, 3.24, 0], [-.95, 3.24, 0]], [[0, 0, 1]] * 4, [[0, 0], [1, 0], [1, 1], [0, 1]], [[0, 1, 2], [0, 2, 3]], cast=False); picture(k, 'sale', (0, 1.7, .004), 1.1, .55, mat='decal')
    with k.at((49, 3.38, -18.42)): k.box((0, 0, 0), (.62, .27, .05), 'dark', .006, ry=math.pi, tint=(.02, .05, .03)); picture(k, 'exit', (0, 0, -.026), .56, .233, ry=math.pi, mat='box')
    return k
def bag(k, p, ry=0, fallen=False):
    with k.at(np.asarray(p, float) + [0, .11 if fallen else 0, 0], ry, math.pi / 2 if fallen else 0):
        for z, n in ((.055, 1), (-.055, -1)):
            u, v, a, b = art('bag'); k.add('print', [[-.14, 0, z], [.14, 0, z], [.14, .34, z * .8], [-.14, .34, z * .8]], [[0, .05, n]] * 4, [[u, v + b], [u + a, v + b], [u + a, v], [u, v]], [[0, 1, 2], [0, 2, 3]] if n > 0 else [[0, 2, 1], [0, 3, 2]])
        for x, n in ((.14, 1), (-.14, -1)): k.add('gloss2', [[x, 0, -.055], [x, 0, .055], [x, .34, .044], [x, .34, -.044]], [[n, 0, 0]] * 4, [[0, 0]] * 4, [[0, 1, 2], [0, 2, 3]] if n < 0 else [[0, 2, 1], [0, 3, 2]], tint=(.80, .80, .79))
        k.tube([(-.06, .33, .045), (-.055, .43, .05), (.055, .43, .05), (.06, .33, .045)], .004, 'cloth', 4, 3, tint=(.1, .1, .1))
def stool(k, p, ry=0, rx=0):
    with k.at(p, ry, rx):
        k.lathe([(.0, .66), (.17, .66), (.185, .675), (.185, .70), (.17, .715), (0, .715)], 24, 'cloth', tint=(.10, .10, .11), cap=False); k.cyl((0, .04, 0), (0, .66, 0), .018, 'steel', 10); k.lathe([(.20, 0), (.20, .012), (.03, .035), (.0, .035)], 24, 'steel', cap=False); k.lathe([(.145, .24), (.155, .24), (.155, .255), (.145, .255), (.145, .24)], 24, 'steel', cap=False)
def ring(k, c, R, rx, rz, mat):
    with k.at(c, 0, rx, rz): k.lathe([(R - .05, 0), (R + .05, 0), (R + .05, .06), (R - .05, .06), (R - .05, 0)], 64, 'steelp', cap=False, tint=(.05, .05, .055)); k.lathe([(R - .035, -.004), (R + .035, -.004), (R + .035, .001)], 64, mat, cap=False, cast=False)
    M = rotm(rx, 0, rz)
    for i in range(3): a = i * 2.094 + .5; b = M @ V3(R * math.cos(a), .06, R * math.sin(a)) + c; k.cyl(b, (b[0], H, b[2]), .004, 'steel', 4, cap=False)
def suitcloth(k, x, c, r):                                                                 # a flight suit on a hanger, seen from its side
    n, m = 9, 12; P = []; N = []; U = []; T = []; sw = r.normal(0, .02)
    for j in range(n + 1):
        t = j / n; y = 1.52 - 1.32 * t; w = np.interp(t, [0, .06, .22, .5, .62, 1], [.10, .21, .235, .20, .22, .17]); d = np.interp(t, [0, .06, .3, .6, 1], [.02, .045, .06, .05, .06])
        for i in range(m + 1): a = i / m * 6.2832; f = 1 + .13 * math.sin(a * 5 + t * 4 + c[0] * 9) * t; P.append([x + math.sin(a) * d * f + sw * t, y, math.cos(a) * w * (1 + .03 * math.sin(a * 3))]); N.append([math.sin(a) / d, 0, math.cos(a) / w]); U.append([i / m, t * 2.6])
    for j in range(n):
        for i in range(m): a = j * (m + 1) + i; b = a + m + 1; T += [(a, b, b + 1), (a, b + 1, a + 1)]
    P = np.array(P); T = np.array(T); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P); [np.add.at(N, T[:, q], g) for q in range(3)]; o = (N * (P - [x, 0, 0]) * [1, 0, 1]).sum() < 0; k.add('cloth', P, -N if o else N, U, T[:, ::-1] if o else T, tint=c)
    for s in (-1, 1): k.tube([(x, 1.44, s * .19), (x + .01, 1.30, s * .25), (x + .02, 1.0, s * .27), (x + .02, .72, s * .26)], .045, 'cloth', 7, 2, tint=np.asarray(c) * .95)
    k.tube([(x, 1.50, -.17), (x, 1.545, 0), (x, 1.50, .17)], .006, 'steel', 4, 3); k.tube([(x, 1.54, 0), (x, 1.60, .0), (x + .012, 1.625, .012), (x, 1.64, .0)], .003, 'steel', 4, 3)
def rail(k, p, ry, n):
    with k.at(p, ry):
        for x in (-.85, .85): k.cyl((x, .05, 0), (x, 1.62, 0), .014, 'steel', 8); k.bar((x, .05, -.25), (x, .05, .25), .03, .02, 'steel', .003); [k.cyl((x, .025, z - .012), (x, .025, z + .012), .025, 'rubber', 10, tint=(.03, .03, .03)) for z in (-.23, .23)]
        k.cyl((-.88, 1.62, 0), (.88, 1.62, 0), .014, 'steel', 8); C = [(.76, .30, .09), (.13, .17, .25), (.62, .62, .60)]; x = -.74
        for i in range(n): suitcloth(k, x, C[(i // 3) % 3], k.r); x += k.r.uniform(.10, .24)
        k.solidbox(-.9, 0, -.3, .9, 1.6, .3)
MATS = dict(terrazzo=dict(tex='terrazzo'), timber=dict(tex='timber'), plaster=dict(tex='plaster'), steelp=dict(rough=.42, metal=.3), steel=dict(color=(.62, .63, .65), rough=.28, metal=1), galv=dict(tex='galv', metal=.75), gold=dict(color=(.90, .60, .24), rough=.07, metal=1), gloss=dict(rough=.28), gloss2=dict(rough=.38), cloth=dict(tex='fabric', color=(3.2, 3.2, 3.2), rough=.9), rubber=dict(rough=.7), dark=dict(rough=.12), oak=dict(color=(.30, .165, .075), rough=.45), stone=dict(tex='terrazzo'), glass=dict(glass=.10, color=(.6, .75, .8)), print=dict(tex='shopart.png', rough=.5), decal=dict(tex='shopart.png', rough=.5, offset=-2), box=dict(tex='shopart.png', emit=2.4, show=.95, rough=.3), led=dict(emit=16, show=3.2, color=(.86, .93, 1)), ledw=dict(emit=14, show=2.6, color=(1, .72, .44)), ledf=dict(emit=16, show=3.2, color=(.86, .93, 1), dim='y'))
GROUPS = dict(main=dict(world=True, emit=['led', 'ledw', 'box']), ring=dict(emit=['ledf']))      # the ring by the door is the one that flickers
EYE = (49., 1.7, -26.); BOX = (40.5, .17, -35.5, 57.5, 5.0, -18.3)
def stand(S):                                                          # the street outside, and the spots on the ceiling track
    S.context([(-40, -.5, -18.0, 140, 0, 60, (.10, .095, .09)), (-40, 0, 18.6, 140, 21, 30, (.22, .19, .15)), (-40, 0, -60, 40, 20, -18.7, (.22, .19, .15)), (58, 0, -60, 140, 24, -18.7, (.22, .19, .15)), (40, 5.2, -60, 58, 22, -18.7, (.22, .19, .15)), (40, 0, -60, 58, 5.2, -36, (.2, .2, .2))])
    L = {}
    for x, z, tx, tz, e in ((45.3, -31.0, 44.3, -33.2, 260), (49, -30.6, 49, -33.2, 300), (52.7, -31.0, 53.8, -33.2, 260), (45.6, -26, 44.5, -27.5, 240), (52.4, -26, 53.5, -27.8, 240), (47.2, -26.2, 48, -27.3, 160), (50.6, -28.4, 50, -27.3, 160)): L[S.light('SPOT', (x, 4.0, z), e, (1, .96, .90), .04, to=(tx, .9, tz), spot=.85, blend=.7)] = 'main'
    return L
