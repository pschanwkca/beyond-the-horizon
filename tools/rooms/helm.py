# The bridge of the Morning Star: a round deck eight metres in radius, bow overhead, a window in the floor. Lived in for a shakedown cruise, then left
# ready. Angles go round from +z: a point on the wall is (sin a, cos a); in a wall frame, local -z looks into the room.
import numpy as np, math, os
from kit import *
TILES = dict(quilt=.7, grip=1.2, comp=1., anod=.5, fabric=.5, galv=1., foil=1.2)
R, H, DOME, FWIN, RAIL = 8., 4.4, 3.2, 1.6, 2.1; D = math.pi / 180
PORTS = [20, 55, 125, 235, 305, 340]; RIBS = [0, 38, 100, 152, 208, 255, 322]; SEATS = ((-1.15, -5.05), (1.15, -5.05)); COMMS = (6.25, .9); HATCH = (-3.7, 4.4)
WHITE, CREAM, GREY, DARK, BLUE, ALU = (.93, .92, .89), (.86, .82, .72), (.42, .44, .47), (.085, .09, .10), (.10, .20, .36), (1.15, 1.16, 1.18)
ART = {**{f'l{i}': (i % 8 * 128, i // 8 * 128, 128, 128) for i in range(32)}, **{f'c{i}': (1024 + i * 256, 0, 256, 384) for i in range(4)}, 'name': (1024, 384, 512, 128), 'haz': (1536, 384, 512, 64), 'red': (1536, 448, 512, 64), 'kid': (0, 512, 384, 288), 'plan': (384, 512, 512, 288), 'post': (896, 512, 384, 256), 'crew': (1280, 512, 384, 256), **{f'f{i}': (1664 + i * 96, 512, 96, 128) for i in range(4)}, 'patch': (0, 800, 256, 256), **{f'n{i}': (256 + i * 128, 800, 128, 128) for i in range(4)}, 'log': (256, 928, 512, 128),
       't0': (0, 1088, 512, 320), 't1': (512, 1088, 512, 320), **{f'm{i}': (1024 + i * 256, 1088, 256, 256) for i in range(4)}, 'strip': (0, 1408, 1024, 64), **{f'a{i}': (i % 4 * 512, 1536 + i // 4 * 128, 512, 128) for i in range(6)}, 'brk': (1024, 1664, 1024, 240)}
def art(n): x, y, w, h = ART[n]; return (x + 1.5) / 2048, (y + 1.5) / 2048, (w - 3) / 2048, (h - 3) / 2048
def pic(k, n, c, w, h, ry=0, rx=0, rz=0, mat='print', tint=None, d=.0015, curl=0):      # a flat print looking down -z of the frame it is in; curl lifts its lower edge
    u, v, a, b = art(n)
    with k.at(c, ry + math.pi, -rx, rz):
        if not curl: return k.add(mat, [[-w / 2, -h / 2, d], [w / 2, -h / 2, d], [w / 2, h / 2, d], [-w / 2, h / 2, d]], [[0, 0, 1]] * 4, [[u, v + b], [u + a, v + b], [u + a, v], [u, v]], [[0, 1, 2], [0, 2, 3]], tint=tint, cast=False)
        m = 5; P = []; N = []; U = []; T = []
        for i in range(m + 1): t = i / m; z = d + curl * t * t; dz = 2 * curl * t / h; n_ = unit((0, dz, 1)); P += [[-w / 2, h / 2 - h * t, z], [w / 2, h / 2 - h * t, z]]; N += [n_, n_]; U += [[u, v + b * t], [u + a, v + b * t]]
        for i in range(m): j = i * 2; T += [(j + 2, j + 3, j + 1), (j + 2, j + 1, j)]
        k.add(mat, P, N, U, T, tint=tint, cast=False); k.add(mat + 'b' if mat == 'printx' else mat, np.array(P) - np.array(N) * .001, -np.array(N), U, np.array(T)[:, ::-1], tint=(.7, .7, .68), cast=False)
def W(k, a, r=R, y=0): return k.at((math.sin(a * D) * r, y, math.cos(a * D) * r), a * D)
near = lambda a, L, d: any(abs((a - b + 540) % 360 - 180) < d for b in L)
def ring(k, r, t, y, mat, seg=128, m=8, a0=0, a1=360, ty=None, tint=None, wob=None, cast=True):   # a hoop round the room: tube radius t (ty: height)
    n = max(3, int(seg * (a1 - a0) / 360)); an = np.linspace(a0, a1, n + 1) * D; s = np.linspace(0, 2 * math.pi, m + 1); ty = ty or t; q = k.tile.get(mat, 1.); P = []; N = []; U = []; T = []
    for i, a in enumerate(an):
        w = wob(a) if wob else 0; o = np.array([math.sin(a), 0, math.cos(a)]); c = o * r + V3(0, y + w, 0); d = np.outer(np.cos(s), o) + np.outer(np.sin(s), V3(0, 1, 0)); P.append(c + d * [t, ty, t]); N.append(d); U.append(np.c_[np.full(m + 1, a * r / q), s / 6.283 * max(1, round(6.283 * t / q)) if 6.283 * t > q else s * t / q])
    for i in range(n):
        for j in range(m): a = i * (m + 1) + j; b = a + m + 1; T += [(a, b, b + 1), (a, b + 1, a + 1)]
    P = np.concatenate(P); N = np.concatenate(N); T = np.array(T); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); f = (g * N[T].mean(1)).sum(1) < 0; T[f] = T[f][:, ::-1]; return k.add(mat, P, N, np.concatenate(U), T, tint=tint, cast=cast)
def sector(k, r0, r1, a0, a1, y, mat, up=1, dens=20, gap=.004, seg=6, tint=None, th=0, hole=None):     # a piece of a flat ring, with its own light map and, if th, a visible edge
    g0, g1 = gap / r0 / D, gap / r1 / D; rows = 1 if hole is None else max(2, int((r1 - r0) / .09)); seg = seg if hole is None else max(seg, int((a1 - a0) * D * r1 / .09)); A = np.linspace(0, 1, seg + 1); P = []
    for q in np.linspace(0, 1, rows + 1): r = (r0 + gap) * (1 - q) + (r1 - gap) * q; g = g0 * (1 - q) + g1 * q; a = (a0 + g + (a1 - a0 - 2 * g) * A) * D; P.append(np.c_[np.sin(a) * r, np.full(seg + 1, y), np.cos(a) * r])
    P = np.concatenate(P); am = (a0 + a1) / 2 * D; x = np.array([math.cos(am), 0, -math.sin(am)]); z = np.array([math.sin(am), 0, math.cos(am)]); L = np.c_[P @ x, P @ z]; L -= L.min(0); t = k.tile.get(mat, 1.); o = k.r.random(2); T = []
    for j in range(rows):
        for i in range(seg):
            a, b = j * (seg + 1) + i, (j + 1) * (seg + 1) + i; c = (P[a] + P[b + 1]) / 2
            if hole is not None and math.hypot(c[0] - hole[0], c[2] - hole[1]) < hole[2]: continue
            T += [(a, a + 1, b + 1), (a, b + 1, b)]
    if not T: return
    T = np.array(T); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])[:, 1] * up < 0; T[g] = T[g][:, ::-1]; k.add(mat, P, np.tile([0, up, 0], (len(P), 1)), L / t + o, T, 'l', L, dens, tint=tint, cast=False)
    if th:
        E = np.r_[P[:seg + 1], P[-seg - 1:][::-1], P[:1]]; c = P.mean(0)
        for i in range(len(E) - 1):
            p, q = E[i], E[i + 1]
            if hole is not None and math.hypot((p[0] + q[0]) / 2 - hole[0], (p[2] + q[2]) / 2 - hole[1]) < hole[2]: continue
            n = np.cross(q - p, V3(0, 1, 0)); n = unit(n) * (1 if n @ (p - c) > 0 else -1); Q = [p, q, q - V3(0, th, 0), p - V3(0, th, 0)]; I = [(0, 1, 2), (0, 2, 3)]; I = I if np.cross(Q[1] - Q[0], Q[2] - Q[0]) @ n > 0 else [i_[::-1] for i_ in I]; k.add('alu', Q, [n] * 4, [[0, 0], [1, 0], [1, .1], [0, .1]], I, tint=(.5, .5, .5), cast=False)
def pillow(k, c, d, mat, puff=.02, n=6, tint=None, ry=0, rx=0, rz=0, seam=None, lump=0, sag=0):      # a stuffed box: flat sides pushed out, corners pulled in
    h = np.asarray(d, float) / 2; r = k.r; ph = r.random(3) * 6; g = np.linspace(-1, 1, n + 1); u, v = np.meshgrid(g, g); u, v = u.ravel(), v.ravel(); P = []; T = []; o = 0
    for ax in range(3):
        for s in (-1, 1): q = np.zeros((len(u), 3)); q[:, ax] = s; q[:, (ax + 1) % 3] = u * s; q[:, (ax + 2) % 3] = v; P.append(q); [T.extend([(o + a, o + a + 1, o + b + 1), (o + a, o + b + 1, o + b)]) for j in range(n) for i in range(n) for a in [j * (n + 1) + i] for b in [a + n + 1]]; o += len(u)
    P = np.concatenate(P); T = np.array(T); b = P / np.maximum((np.abs(P) ** 9).sum(1) ** (1 / 9.), 1e-9)[:, None]; f = 1 - np.sort(np.abs(P), 1)[:, 1] ** 2; e = P * (np.abs(P) > .999); Q = b * h + e / np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1) * (puff * f)[:, None]
    if lump: Q *= 1 + lump * (np.sin(Q[:, [1]] * 23 + ph[0]) * np.sin(Q[:, [0]] * 19 + ph[1]) + .5 * np.sin(Q[:, [2]] * 31 + ph[2]))
    if sag: Q[:, 1] -= sag * (1 - P[:, 0] ** 2) * (P[:, 1] > 0)
    key = np.round(Q * 1e5).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = np.asarray(inv).ravel(); V = Q[first]; F = inv[T]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; g = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); w = (g * V[F].mean(1)).sum(1) < 0; F[w] = F[w][:, ::-1]; g[w] *= -1; N = np.zeros_like(V); [np.add.at(N, F[:, q], g) for q in range(3)]
    M = rotm(rx, ry, rz); U = k.boxuv(V, N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9), mat, r.random(2)); k.add(mat, V @ M.T + np.asarray(c, float), N @ M.T, U, F, tint=tint)
    if seam:
        x, y, z = h; q = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z)]; q = [np.array(p) * .975 for p in q]; k.tube([M @ p + np.asarray(c, float) for p in q + q[:1]], seam, mat, 5, 1, tint=np.asarray(tint if tint is not None else 1.) * .72)
def quilt(k, a, w, h, y, mat='quilt', tint=WHITE, nx=6, ny=4, r=R - .06):            # stitched padding that follows the wall: the stitches are in the cloth, the binding and the snaps are real
    q = lambda u, v, d=0.: V3(math.sin(a * D + (u - .5) * w / r) * (r - d), y - h / 2 + h * v, math.cos(a * D + (u - .5) * w / r) * (r - d)); prof = lambda t: min(1., math.sin(math.pi * min(t, 1 - t) / .12 * .5) if min(t, 1 - t) < .12 else 1.); T = [0, .02, .06, .12, .5, .88, .94, .98, 1]
    p = k.grid(lambda u, v: (lambda i, j: q(T[i], T[j], .004 + .024 * prof(T[i]) ** .5 * prof(T[j]) ** .5))(int(round(u * 8)), int(round(v * 8))), 8, 8, mat, tint=tint, uv=lambda u, v: (T[int(round(u * 8))] * nx / 4, T[int(round(v * 8))] * ny / 4))
    if p is not None: c = p['P'].mean(0); c = V3(0, c[1], 0) - c; (p['N'] @ unit(c)).mean() < 0 and (p.__setitem__('N', -p['N']), p.__setitem__('I', p['I'][:, ::-1]))
    e = [q(u, .008, .006) for u in np.linspace(.008, .992, 5)] + [q(.992, v, .006) for v in (.3, .7)] + [q(u, .992, .006) for u in np.linspace(.992, .008, 5)] + [q(.008, v, .006) for v in (.7, .3)]; k.tube(e + e[:1], .0085, 'fabric', 6, 1, tint=np.asarray(tint) * .40)
    for u, v in ((.05, .06), (.95, .06), (.05, .94), (.95, .94), (.5, .94), (.5, .06)): k.lathe([(0, -.009), (.010, -.008), (.013, 0)], 10, 'alu', q(u, v, .016), basis(q(u, v, 0) * V3(1, 0, 1)), cap=False)
    return p
def cable(k, pts, r=.008, tint=(.05, .05, .055), mat='rub', seg=6, sub=4): k.tube(pts, r, mat, seg, sub, tint=tint)
CC = [(.045, .045, .05), (.06, .062, .07), (.10, .16, .27), (.42, .20, .06), (.50, .50, .48), (.05, .05, .055), (.30, .05, .04)]
def screws(k, w, h, z, r=.007, e=.022): [k.cyl((x, y, z), (x, y, z - .004), r, 'alu', 7, tint=(.8, .8, .8), cast=False) for x in (-w / 2 + e, w / 2 - e) for y in (-h / 2 + e, h / 2 - e)]
def lab(k, n, x, y, z, s=.075, rz=0): pic(k, f'l{n}', (x, y, z), s, s, rz=rz)
def handle(k, x, y, z, w, vert=False, r=.007, out=.034, mat='alu', tint=None): a, b = (V3(x, y - w / 2, z), V3(x, y + w / 2, z)) if vert else (V3(x - w / 2, y, z), V3(x + w / 2, y, z)); o = V3(0, 0, -out); k.tube([a, a + o * .85, a * .88 + b * .12 + o, a * .12 + b * .88 + o, b + o * .85, b], r, mat, 7, 3, tint=tint)
def latch(k, x, y, z, s=1.): k.box((x, y, z - .006), (.052 * s, .030 * s, .012), 'alu', .004, tint=(.75, .76, .78)); k.box((x, y - .002, z - .014), (.030 * s, .014 * s, .008), 'rub', .003, tint=(.05, .05, .055))

# ---- what fills a bay a metre wide ----
def lockers(k, w, h, nx, ny, L, ajar=None):
    r = k.r; cw, ch = w / nx, h / ny; k.box((0, 0, .13), (w, h, .22), 'comp', .004, tint=(.12, .125, .13))
    for j in range(ny):
        for i in range(nx):
            x, y = (i + .5) * cw - w / 2, (j + .5) * ch - h / 2; c = np.array(WHITE) * r.uniform(.90, 1.03) if r.random() < .84 else np.array(CREAM) * r.uniform(.9, 1.); op = ajar == (i, j)
            if op:                                                   # left open: foam, a coil of line, something in a bag
                k.box((x, y, .10), (cw - .03, ch - .03, .10), 'rub', .004, tint=(.035, .036, .04)); pillow(k, (x - cw * .18, y - ch * .14, .035), (cw * .42, ch * .5, .12), 'fabric', .02, 4, tint=(.52, .30, .14), seam=.003)
                k.tube([(x + cw * .2 + .05 * math.cos(t) * (1 + t * .02), y - ch * .1 + .05 * math.sin(t) * (1 + t * .02), .03 + .002 * t) for t in np.linspace(0, 20, 34)], .006, 'rub', 5, 1, tint=(.55, .40, .08))
                with k.at((x - cw / 2 + .01, y, -.002), -1.9): k.box((cw / 2 - .01, 0, 0), (cw - .012, ch - .012, .018), 'comp', .005, tint=c); latch(k, cw - .06, 0, -.009)
                continue
            k.box((x, y, .012), (cw - .012, ch - .012, .026), 'comp', .006, tint=c, rz=0); latch(k, x + cw / 2 - .055, y, -.001); latch(k, x - cw / 2 + .055, y, -.001)
            if r.random() < .62: lab(k, int(L[r.integers(len(L))]), x + r.normal(0, .02), y + r.normal(0, .008), -.002, min(.085, ch * .5), r.normal(0, .015))
            if r.random() < .12: pic(k, f'n{r.integers(4)}', (x - cw * .24, y + .01, -.003), .07, .07, rz=r.normal(0, .08), curl=.012)
def avionics(k, w, h, faces, cables=True):
    r = k.r; k.box((0, 0, .16), (w, h, .20), 'comp', .004, tint=(.09, .095, .10)); [k.bar((s * (w / 2 - .018), -h / 2, .035), (s * (w / 2 - .018), h / 2, .035), .032, .032, 'anod', .003) for s in (-1, 1)]; y = h / 2 - .01; J = []; n = 0
    while y > -h / 2 + .10:
        u = float(r.choice([.088, .132, .132, .176])); u = min(u, y + h / 2); fw = w - .075; f = faces[n % len(faces)]; n += 1; c = y - u / 2
        if r.random() < .16: [k.box((0, y - .012 - i * .016, .04), (fw, .007, .02), 'comp', .002, tint=(.10, .105, .11), rx=.5) for i in range(int(u / .016))]; y -= u + .004; continue
        k.box((0, c, .034), (fw, u - .003, .02), 'comp', .003, tint=(.12, .125, .135) if f % 2 == 0 else (.62, .62, .60)); pic(k, f'a{f}', (0, c, .0245), fw - .10, min(u * .92, (fw - .10) / 4)); [handle(k, s * (fw / 2 - .028), c, .024, u * .62, True, .005, .030) for s in (-1, 1)]
        for q in range(int(r.integers(1, 4))): x = r.uniform(-fw * .36, fw * .36); k.cyl((x, c - u * .16, .024), (x, c - u * .16, .008), .011, 'alu', 10, tint=(.55, .5, .36)); J.append((x, c - u * .16))
        y -= u + .004
    if cables and len(J) > 1:
        r.shuffle(J)
        for a, b in zip(J[::2], J[1::2]): dz = r.uniform(.03, .07); m = ((a[0] + b[0]) / 2 + r.normal(0, .03), min(a[1], b[1]) - r.uniform(.03, .12), .008 - dz); cable(k, [(a[0], a[1], .012), (a[0], a[1] - .01, .010 - dz * .6), m, (b[0], b[1] - .01, .010 - dz * .6), (b[0], b[1], .012)], r.uniform(.0045, .008), CC[r.integers(len(CC))])
def cargo(k, w, h, n, rows, cols):
    r = k.r; k.box((0, 0, .17), (w, h, .18), 'comp', .004, tint=(.10, .105, .11)); k.box((0, -h / 2 + .012, .03), (w, .02, .20), 'anod', .003); bw, bh = w / n, h / rows
    for j in range(rows):
        for i in range(n):
            if r.random() < .07: continue
            q = (bw * r.uniform(.88, .98), bh * r.uniform(.78, .94), r.uniform(.15, .20)); x, y = (i + .5) * bw - w / 2, j * bh - h / 2 + q[1] / 2 + .024; c = np.array(cols[r.integers(len(cols))]) * r.uniform(.85, 1.1); pillow(k, (x, y, .02), q, 'fabric', .026, 6, tint=c, rz=r.normal(0, .025), ry=r.normal(0, .04), seam=.0045, lump=.012, sag=.012); handle(k, x, y + q[1] * .22, -.075 - .012, .11, False, .006, .020, 'fabric', c * .55); lab(k, r.integers(32), x + r.normal(0, .03), y - q[1] * .12, -.092, .075, r.normal(0, .04))
    for y in np.linspace(-h / 2 + .10, h / 2 - .10, 2 * rows): k.tube([(-w / 2 + .01, y, .02), (-w / 2 + .05, y, -.07), (-w * .2, y - .006, -.104), (w * .2, y - .006, -.104), (w / 2 - .05, y, -.07), (w / 2 - .01, y, .02)], .0045, 'fabric', 5, 3, tint=(.45, .16, .05))
    for x in np.linspace(-w / 2 + .12, w / 2 - .12, 5): k.tube([(x, -h / 2 + .02, -.06), (x, -h * .2, -.106), (x, h * .2, -.106), (x, h / 2 - .01, -.03)], .0045, 'fabric', 5, 3, tint=(.45, .16, .05))
def grille(k, w, h):
    k.box((0, 0, .08), (w, h, .10), 'comp', .004, tint=(.05, .052, .056)); [k.box(c, d, 'comp', .006, tint=np.array(WHITE) * .92) for c, d in (((0, h / 2 - .03, .012), (w, .06, .04)), ((0, -h / 2 + .03, .012), (w, .06, .04)), ((-w / 2 + .03, 0, .012), (.06, h - .12, .04)), ((w / 2 - .03, 0, .012), (.06, h - .12, .04)))]
    for i in range(int((h - .13) / .026)): k.box((0, -h / 2 + .075 + i * .026, .014), (w - .12, .016, .003), 'anod', .001, rx=.62, tint=(.62, .63, .64))
    [k.cyl((x, y, -.008), (x, y, -.012), .008, 'alu', 7, cast=False) for x in (-w / 2 + .03, 0, w / 2 - .03) for y in (-h / 2 + .03, h / 2 - .03)]; pic(k, 'f1', (w * .2, h * .06, -.004), .07, .09, rz=.3, tint=(.8, .8, .8))
def garden(k, w, h):                                                 # the only thing aboard that grows
    r = k.r; k.box((0, 0, .17), (w, h, .06), 'comp', .003, tint=(.55, .55, .56)); [k.box(c, d, 'comp', .006, tint=WHITE) for c, d in (((0, h / 2 - .035, .06), (w, .07, .26)), ((0, -h / 2 + .06, .06), (w, .12, .26)), ((-w / 2 + .02, 0, .06), (.04, h - .19, .26)), ((w / 2 - .02, 0, .06), (.04, h - .19, .26)))]
    k.box((0, h / 2 - .076, .06), (w - .14, .010, .16), 'grow', .002, cast=False); k.box((0, -h / 2 + .135, .06), (w - .10, .03, .20), 'rub', .004, tint=(.04, .035, .03))
    for i in range(7):
        x = (i + .5) / 7 * (w - .16) - (w - .16) / 2; b = V3(x, -h / 2 + .15, .06 + r.normal(0, .03)); s = r.uniform(.8, 1.2)
        for q in range(int(r.integers(11, 17))):
            a = q * 2.4 + r.normal(0, .3); L = r.uniform(.10, .23) * s; e = r.uniform(.45, 1.35); o = V3(math.cos(a), 0, math.sin(a)); sd = V3(-o[2], 0, o[0]); C = [b + o * L * t * math.cos(e) + V3(0, 1, 0) * (L * t * math.sin(e) * 1.4 - L * t * t * .5) for t in np.linspace(0, 1, 5)]; wd = [.004, .026, .036, .026, .002]; P = [c + sd * wd[j] * g * s + V3(0, .006 * abs(g), 0) for j, c in enumerate(C) for g in (-1, 0, 1)]; T = [t for j in range(4) for g in (0, 1) for t in ((j * 3 + g, j * 3 + g + 1, j * 3 + g + 4), (j * 3 + g, j * 3 + g + 4, j * 3 + g + 3))]; c = np.array([.17, .34, .07]) * r.uniform(.8, 1.35) if r.random() < .85 else np.array([.30, .10, .10]); P = np.array(P); T = np.array(T); n = unit(np.cross(P[4] - P[0], P[1] - P[0])); n = n if n[1] > 0 else -n; k.add('leaf', P, np.tile(n, (len(P), 1)), P[:, [0, 1]], np.r_[T, T[:, ::-1]], tint=c)
    k.box((0, .02, -.072), (w - .06, h - .22, .004), 'glass', .001, cast=False); handle(k, 0, -h / 2 + .06, -.07, .22); lab(k, 21, -w / 2 + .12, -h / 2 + .06, -.071, .07); pic(k, 'n2', (w * .30, -h / 2 + .062, -.072), .07, .07, rz=-.06, curl=.010)
def bench(k, w, h):                                                  # a shelf that folds down, a laptop on it, somebody's papers
    r = k.r; k.box((0, 0, .14), (w, h, .16), 'comp', .004, tint=np.array(WHITE) * .8); k.box((0, -h * .20, -.15), (w - .06, .024, .44), 'comp', .008, tint=(.60, .61, .62)); [k.bar((s * (w / 2 - .06), -h * .20, -.34), (s * (w / 2 - .06), h * .06, .05), .016, .012, 'alu', .003) for s in (-1, 1)]
    with k.at((-.12, -h * .20 + .013, -.17), .22): k.box((0, .010, 0), (.33, .018, .23), 'comp', .006, tint=(.07, .072, .078)); k.box((0, .125, .125), (.33, .22, .012), 'comp', .005, tint=(.07, .072, .078), rx=.28); pic(k, 'm3', (0, .125, .118), .30, .19, rx=-.28, mat='lit'); [k.box((x * .022 - .13, .021, z * .020 - .055), (.018, .004, .016), 'rub', .002, tint=(.13, .135, .145), cast=False) for x in range(13) for z in range(5)]
    pic(k, 'log', (.26, -h * .20 + .0135, -.20), .26, .13, rx=-math.pi / 2, rz=.35); pic(k, 'kid', (-.22, h * .28, .058), .30, .225, rz=.04, curl=.022); pic(k, 'post', (.14, h * .30, .058), .19, .127, rz=-.05); pic(k, 'crew', (.36, h * .16, .058), .20, .133, rz=.02); pic(k, 'n3', (.33, h * .36, .058), .075, .075, rz=.12, curl=.014)
    for x, y in ((-.22, h * .28 + .108), (.14, h * .30 + .06), (.36, h * .16 + .063)): k.box((x, y, .054), (.05, .018, .002), 'fabric', .0005, tint=(.62, .60, .48), rz=r.normal(0, .1), cast=False)
    k.lathe([(0, 0), (.036, 0), (.040, .01), (.040, .092), (.035, .092), (.035, .02), (0, .016)], 16, 'gloss', (.38, -h * .20 + .013, -.08), tint=(.32, .07, .05), cap=False); k.tube([(.418, -h * .2 + .08, -.08), (.445, -h * .2 + .075, -.08), (.445, -h * .2 + .04, -.08), (.418, -h * .2 + .032, -.08)], .006, 'gloss', 6, 3, tint=(.32, .07, .05))
def galley(k, w, h):
    r = k.r; k.box((0, 0, .12), (w, h, .20), 'comp', .005, tint=np.array(WHITE) * .96); k.box((-.22, -.02, .0), (.42, .56, .08), 'comp', .012, tint=(.60, .61, .62)); k.box((-.22, .02, -.034), (.32, .30, .02), 'rub', .006, tint=(.03, .031, .034)); k.cyl((-.22, .12, -.05), (-.22, .06, -.05), .012, 'alu', 10); k.tube([(-.22, .16, -.02), (-.22, .15, -.05), (-.22, .10, -.052)], .008, 'alu', 8, 3); [k.cyl((-.34 + i * .07, .22, -.04), (-.34 + i * .07, .22, -.052), .014, 'gloss', 12, tint=c) for i, c in enumerate(((.5, .06, .05), (.05, .12, .45), (.6, .6, .58)))]; pic(k, 'm0', (-.09, .22, -.0415), .08, .05, mat='lit')
    for i in range(9): x, y = .13 + i % 3 * .135, .20 - i // 3 * .19; r.random() < .86 and (pillow(k, (x, y, .005), (.112, .150, .030), 'gloss', .006, 4, tint=(.60, .61, .62), rz=r.normal(0, .07)), pic(k, f'f{r.integers(4)}', (x, y, -.0165), .098, .13, rz=r.normal(0, .05)))
    k.tube([(.02, .33, .0), (.30, .30, -.03), (.48, .33, .0)], .006, 'fabric', 5, 4, tint=(.6, .6, .56)); lab(k, 6, -.36, -.24, -.041, .07); pic(k, 'n2', (-.10, -.22, -.041), .07, .07, rz=.05, curl=.012)
def oxygen(k, w, h):                                                 # bottles in a cradle, a manifold over them
    k.box((0, 0, .17), (w, h, .06), 'comp', .003, tint=(.20, .205, .215))
    for i, c in enumerate(((.10, .22, .40), (.10, .22, .40), (.70, .70, .68), (.45, .30, .06))):
        x = (i + .5) * w / 4 - w / 2; k.lathe([(0, 0), (.05, .004), (.088, .03), (.095, .08), (.095, h * .62), (.080, h * .70), (.04, h * .755), (.024, h * .77), (.024, h * .82)], 18, 'comp', (x, -h / 2 + .06, .04), tint=c, cap=False); k.cyl((x, -h / 2 + .06 + h * .82, .04), (x, -h / 2 + .10 + h * .82, .04), .030, 'alu', 10); k.tube([(x, -h / 2 + .10 + h * .82, .04), (x, h / 2 - .06, .02), (x + .05, h / 2 - .045, .0)], .008, 'alu', 7, 3); lab(k, [0, 0, 16, 9][i], x, -.02, -.0565, .075)
        [k.box((x, y, .03), (.215, .028, .20), 'anod', .004) for y in (-h * .28, h * .06)]; k.box((x + .0, h * .06, -.074), (.05, .034, .018), 'alu', .004)
    k.bar((-w / 2 + .03, h / 2 - .045, .0), (w / 2 - .03, h / 2 - .045, .0), .05, .05, 'alu', .008); [k.cyl((x, h / 2 - .045, -.025), (x, h / 2 - .045, -.06), .028, 'alu', 14) for x in (-.3, .1)]
def reels(k, w, h):                                                  # a drum of umbilical, tools on a board
    k.box((0, 0, .14), (w, h, .12), 'comp', .003, tint=(.34, .355, .37)); k.lathe([(.24, 0), (.24, .02), (.08, .025), (.08, .13), (.24, .135), (.24, .155)], 32, 'anod', (-.20, .0, .08), basis((0, 0, -1)), cap=False)
    for j in range(5): k.tube([(-.20 + math.cos(t) * (.10 + j * .026), math.sin(t) * (.10 + j * .026), .045 - (t % .7) * .01 - .02 * (j % 3)) for t in np.linspace(0, 6.283, 26)], .013, 'rub', 6, 1, tint=(.62, .60, .55))
    k.tube([(-.20 + .21, .02, .0), (.05, -.16, -.03), (-.02, -h / 2 + .05, -.01)], .013, 'rub', 7, 5, tint=(.62, .60, .55)); k.cyl((-.20, 0, .06), (-.20, 0, -.10), .035, 'alu', 12)
    for i, (L, c) in enumerate(((.26, (.55, .56, .58)), (.22, (.55, .56, .58)), (.30, (.45, .10, .05)), (.18, (.10, .10, .11)), (.24, (.40, .30, .05)))): x = .14 + i * .070; k.cyl((x, .24, .06), (x, .24 - L, .06), .009, 'alu', 8, tint=c); k.cyl((x, .24 - L * .55, .06), (x, .24 - L, .06), .015, 'rub', 8, tint=c if c[0] != c[1] and i > 1 else (.06, .06, .065)); k.box((x, .21, .055), (.03, .014, .03), 'rub', .003, tint=(.05, .05, .055))
    k.box((.28, -.20, .04), (.36, .16, .09), 'comp', .01, tint=(.52, .30, .06)); lab(k, 1, .20, -.20, -.006, .075); handle(k, .34, -.20, -.005, .10)

def build():
    k = Kit(TILES); r = k.r
    # ---- the shell behind everything ----
    n = 96; an = np.linspace(0, 2 * math.pi, n + 1); ys = (-.05, 1.10, 2.42, H + .05); P = np.concatenate([np.c_[np.sin(an) * (R + .34), np.full(n + 1, y), np.cos(an) * (R + .34)] for y in ys]); N = np.concatenate([np.c_[-np.sin(an), np.zeros(n + 1), -np.cos(an)]] * 4); T = []
    for i in range(n):
        for j in range(3):
            if j == 1 and near((an[i] + an[i + 1]) / 2 / D, PORTS, 3.4): continue
            a, b = i + j * (n + 1), i + (j + 1) * (n + 1); T += [(a, b, b + 1), (a, b + 1, a + 1)]
    T = np.array(T); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); f = (g * N[T[:, 0]]).sum(1) < 0; T[f] = T[f][:, ::-1]; k.add('comp', P, N, np.c_[np.tile(an, 4) * 8, P[:, 1]], T, tint=(.10, .105, .11))
    # ---- the deck: three rings of panels on a frame, each lifting out by itself ----
    for i in range(24): sector(k, FWIN + .10, R + .3, i * 15, i * 15 + 15, -.03, 'rub', 1, 4, -.002, 3, tint=(.02, .021, .023), hole=(*HATCH, .86) if abs((i * 15 + 7.5 - 320 + 540) % 360 - 180) < 24 else None)
    for r0, r1, m, off in ((FWIN + .30, 3.35, 12, 0), (3.35, 5.45, 20, 4.5), (5.45, 7.72, 28, 0)):
        for i in range(m):
            a0, a1 = off + i * 360 / m, off + (i + 1) * 360 / m; am = (a0 + a1) / 2 * D; mid = V3(math.sin(am), 0, math.cos(am)) * (r0 + r1) / 2
            c = r.uniform(.86, 1.12); path = 1 + .25 * math.exp(-((r0 + r1) / 2 - 3.6) ** 2 / .8); sector(k, r0, r1, a0, a1, 0, 'grip', 1, 24, .0045, 6, tint=(c * path, c * path, c * path), th=.028, hole=(*HATCH, .86) if math.hypot(mid[0] - HATCH[0], mid[2] - HATCH[1]) < 2.4 else None)
            for q in (r0 + .06, r1 - .06):
                for a in (a0 + .06 / q / D, a1 - .06 / q / D): k.cyl((math.sin(a * D) * q, .0005, math.cos(a * D) * q), (math.sin(a * D) * q, .002, math.cos(a * D) * q), .011, 'alu', 8, tint=(.7, .7, .7), cast=False)
            if (i * 7 + m) % 5 == 0:                                   # some are air returns: a grid you can see down through
                with k.at((mid[0], .001, mid[2]), am): k.box((0, 0, 0), (.72, .003, .34), 'rub', .001, tint=(.012, .012, .013), cast=False); [k.box((-.345 + q * .046, .004, 0), (.012, .008, .33), 'anod', .002, tint=(.5, .5, .5)) for q in range(16)]; [k.box((0, .004, s * .172), (.74, .010, .014), 'anod', .002) for s in (-1, 1)]
    # the gutter under the wall, a warm line of light in it
    ring(k, 7.80, .055, -.01, 'rub', 144, 6, tint=(.03, .031, .034), cast=False); ring(k, 7.735, .008, .035, 'amber', 144, 5, cast=False)
    # ---- the wall: forty-eight bays, three storeys ----
    PAL = [WHITE, WHITE, CREAM, BLUE, (.42, .32, .20), (.30, .315, .335)]; low = [9, 13, 14, 15, 17, 23, 25, 31]; up_ = [1, 2, 4, 5, 7, 8, 11, 20, 25, 26, 28, 29]; SPECIAL = {78.75: 'galley', 86.25: 'garden', 71.25: 'bench', 116.25: 'oxygen', 138.75: 'reels', 221.25: 'oxygen', 243.75: 'avionics', 288.75: 'bench2', 296.25: 'garden', 326.25: 'reels', 11.25: 'avionics'}
    for i in range(48):
        a = 3.75 + i * 7.5; desk = near(a, [180], 34); lock = near(a, [270], 14); com = near(a, [82], 0); rib = near(a, RIBS, 2.2); w = 1.005 if not rib else .80; sh = 0
        if rib: q = min(RIBS, key=lambda b: abs((a - b + 540) % 360 - 180)); sh = 1.15 if (a - q + 540) % 360 - 180 > 0 else -1.15
        a2 = a + sh
        if not lock:                                                    # lower storey: padding where feet and shoulders land, a drawer now and then
            if desk or r.random() < .66: quilt(k, a2, w, .70, .72, tint=np.array(WHITE if i % 3 else CREAM) * r.uniform(.86, .97)); k.box(*(lambda c: (c, (w + .02, .74, .05)))((math.sin(a2 * D) * (R - .02), .72, math.cos(a2 * D) * (R - .02))), 'comp', .01, ry=a2 * D, tint=(.35, .36, .38))
            else:
                with W(k, a2, R - .12, .72): lockers(k, w, .70, 2, 2, low)
        with W(k, a2, R - .10, 1.085): k.box((0, 0, .05), (w + .03, .024, .16), 'anod', .004)
        if not lock and not near(a, PORTS, 4.6):                        # middle storey
            with W(k, a2, R - .16, 1.76):
                s = SPECIAL.get(round(a, 2)); q = r.random()
                if desk and near(a, [180], 24): k.box((0, 0, .15), (w, 1.24, .10), 'comp', .006, tint=np.array(WHITE) * .8)
                elif s == 'galley': galley(k, w, 1.24)
                elif s == 'garden': garden(k, w, 1.10); k.box((0, .60, .10), (w, .10, .2), 'comp', .006, tint=WHITE)
                elif s and s.startswith('bench'): bench(k, w, 1.24)
                elif s == 'oxygen': oxygen(k, w, 1.24)
                elif s == 'reels': reels(k, w, 1.24)
                elif s == 'avionics' or q < .30: avionics(k, w, 1.24, r.permutation(6))
                elif q < .62: lockers(k, w, 1.24, 2, 4, up_, (int(r.integers(2)), int(r.integers(1, 4))) if r.random() < .30 else None)
                elif q < .80: cargo(k, w, 1.24, 2, 3, PAL)
                else: k.box((0, 0, .12), (w, 1.24, .10), 'comp', .012, tint=np.array(WHITE) * r.uniform(.88, .98)); screws(k, w, 1.24, .069); [k.box((x, y, .062), (.10, .10, .006), 'fabric', .001, tint=(.55, .55, .52), cast=False) for x in (-.3, 0, .3) for y in (-.3, .1) if r.random() < .8]; q < .92 and grille.__call__(k, .62, .46)
        with W(k, a2, R - .10, 2.425): k.box((0, 0, .04), (w + .03, .03, .20), 'anod', .004)
        for row, (y, h) in enumerate(((2.79, .68), (3.52, .74))):       # upper storey, two rows
            with W(k, a2, R - .16 - row * .02, y):
                q = r.random(); lift = near(a, [180], 22)
                if q < .36: lockers(k, w, h, 2, 2, up_)
                elif q < .62: cargo(k, w, h, 3 if row else 2, 1 if row == 0 else 2, PAL)
                elif q < .80: avionics(k, w, h, r.permutation(6), r.random() < .7)
                elif q < .90: grille(k, w, h)
                else: lockers(k, w, h, 1, 2, up_)
        with W(k, a2, R - .10, 3.155): k.box((0, 0, .04), (w + .03, .022, .18), 'anod', .004)
        with W(k, a2, R - .10, 3.93): k.box((0, .02, .04), (w + .03, .05, .22), 'anod', .006)
    ring(k, 7.70, .009, 2.405, 'amber', 144, 5, cast=False)
    # rails to push off from, blue where a hand should go
    for a0, a1 in ((4, 34), (42, 96), (104, 146), (214, 251), (289, 318), (326, 356)):
        ring(k, R - .30, .017, 1.15, 'comp', 160, 8, a0, a1, tint=(.10, .24, .52)); m = max(2, int((a1 - a0) / 9))
        for i in range(m + 1):
            with W(k, a0 + (a1 - a0) * i / m, R - .30, 1.15): k.cyl((0, 0, 0), (0, -.02, .22), .011, 'alu', 8); k.lathe([(.022, -.02), (.022, .02)], 10, 'alu', (0, 0, 0), basis((1, 0, 0)), cap=True)
    # ---- the ports: a sleeve through the hull, glass, a dished collar, sixteen bolts, a shade half drawn on some ----
    for j, a in enumerate(PORTS):
        with W(k, a, R - .06, 1.75):
            k.box((0, 0, .02), (1.02, 1.24, .02), 'comp', .01, tint=np.array(WHITE) * .55) if False else None
            m = 40; t = np.linspace(0, 2 * math.pi, m + 1); sq = lambda q: (np.sign(math.cos(q)) * min(.50, abs(math.cos(q)) * .78), np.sign(math.sin(q)) * min(.62, abs(math.sin(q)) * .90)); O = np.array([sq(q) for q in t]); I = np.c_[np.cos(t) * .60, np.sin(t) * .60]; P = np.r_[np.c_[O, np.zeros(m + 1)], np.c_[I, np.zeros(m + 1)]]; k.add('comp', P, np.tile([0, 0, -1.], (len(P), 1)), P[:, :2], [q for i in range(m) for q in ((i, i + m + 1, i + m + 2), (i, i + m + 2, i + 1))], tint=np.array(WHITE) * .93)
            k.lathe([(.44, .42), (.44, .10), (.455, .02), (.50, -.05), (.575, -.075), (.625, -.06), (.64, -.02), (.64, .03)], 44, 'comp', (0, 0, 0), basis((0, 0, 1)), cap=False, tint=(.52, .53, .55)); k.lathe([(.452, .30), (.430, .285), (.430, .255), (.452, .24)], 40, 'rub', (0, 0, 0), basis((0, 0, 1)), cap=False, tint=(.03, .03, .032))
            [k.cyl((math.cos(q) * .575, math.sin(q) * .575, -.074), (math.cos(q) * .575, math.sin(q) * .575, -.088), .014, 'alu', 6) for q in np.arange(16) / 16 * 2 * math.pi]; lab(k, [14, 19, 24, 13, 8, 17][j], .40, -.52, -.012, .07)
            if j in (1, 4):                                             # a quilted shade, rolled and tied above the glass
                k.tube([(-.42, .60, -.10), (0, .605, -.11), (.42, .60, -.10)], .060, 'fabric', 12, 4, tint=np.array(CREAM) * .9, cap=True); [k.lathe([(.064, -.014), (.066, 0), (.064, .014)], 12, 'fabric', (x, .602, -.106), basis((1, 0, 0)), cap=False, tint=(.40, .14, .05)) for x in (-.24, .24)]
    # ---- frames: a web with holes in it between two flanges, a lamp in each, cables tied along one side ----
    for j, a in enumerate(RIBS):
        with W(k, a, R - .30, 0):
            for z in (-.17, .17): k.bar((0, 0, z), (0, H, z), .19, .022, 'anod', .004, seg=6, tint=(.72, .73, .75))
            for i in range(8): y0 = i * .55; k.box((0, y0 + .275, 0), (.014, .14, .32), 'anod', .002, tint=(.6, .61, .63)); [k.bar((0, y0 + .345, s * .15), (0, y0 + .345 + .41, -s * .15), .014, .055, 'anod', .003, tint=(.6, .61, .63)) for s in (-1, 1)] if i < 7 else None
            k.box((0, .10, 0), (.26, .20, .44), 'comp', .02, tint=(.16, .165, .175)); k.box((0, H - .10, 0), (.26, .20, .44), 'comp', .02, tint=(.16, .165, .175))
            k.box((0, 2.05, -.195), (.075, 1.36, .030), 'comp', .010, tint=(.62, .63, .64)); k.box((0, 2.05, -.213), (.040, 1.26, .010), 'lampv', .002, cast=False); [k.box((0, y, -.200), (.085, .05, .040), 'rub', .008, tint=(.05, .05, .055)) for y in (1.38, 2.72)]
            for q in range(5): x = .105 + (q % 2) * .022; z = -.09 + q * .034; k.tube([(x + r.normal(0, .004), y, z + r.normal(0, .005)) for y in np.linspace(.06, H - .04, 12)], [.011, .008, .013, .007, .009][q], 'rub', 6, 2, tint=CC[(q + j) % 6]);
            [k.box((.112, y, -.02), (.05, .026, .19), 'fabric', .006, tint=(.07, .07, .075)) for y in np.arange(.5, H - .2, .62)]; lab(k, [23, 11, 3, 8, 14, 5, 24][j], 0, 1.18, -.186, .08); j in (1, 4) and pic(k, 'n0', (0, 1.02, -.184), .07, .07, rz=.08, curl=.012)
    # ---- overhead: beams, quilted blankets between them, one big duct, a tray of cables, lamps ----
    for i in range(24): a0 = 4 + i * 15; sector(k, DOME + .34, 7.95, a0, a0 + 15, H - .06, 'foil', -1, 12, .012, 5, tint=np.array((.52, .525, .53)) * r.uniform(.88, 1.06))
    for i in range(24):
        with k.at((0, 0, 0), (4 + i * 15) * D):
            k.sweep(ibeam(.17, .075, .010, .007), (0, H - .11, DOME + .26), (0, H - .11, 7.72), 'anod', step=.9, tint=(.72, .73, .75)); k.box((0, H - .12, 7.66), (.10, .22, .12), 'comp', .01, tint=(.16, .165, .175))
    ring(k, 6.62, .155, H - .34, 'comp', 150, 16, tint=np.array(WHITE) * .82); [ring(k, 6.62, .168, H - .34, 'alu', 720, 16, a - .28, a + .28, tint=(.8, .8, .8)) for a in np.arange(0, 360, 18) + 5]
    for a in (28, 73, 118, 163, 208, 253, 298, 343):                      # soft hoses dropping from the duct to a vent
        with W(k, a, 6.62, 0): pts = [(0, H - .47, 0), (.02, H - .60, .06), (.05, H - .62, .34), (.05, H - .52, .60), (.05, H - .44, .78)]; p = catmull(np.array(pts, float), 14); [k.lathe([(.058, -.007), (.066, 0), (.058, .007)], 12, 'rub', q, basis(d), cap=False, tint=(.30, .305, .31)) for q, d in zip(p[::1], np.gradient(p, axis=0))]
    for rr, w in ((5.02, .02), (5.40, .02)): ring(k, rr, .010, H - .235, 'anod', 128, 6, ty=.028)
    for i in range(48): k.at; ang = i * 7.5; q = V3(math.sin(ang * D), 0, math.cos(ang * D)); k.bar(q * 5.02 + V3(0, H - .255, 0), q * 5.40 + V3(0, H - .255, 0), .022, .012, 'anod', .002)
    for q in range(8): ph = r.random(3) * 6; ring(k, 5.07 + q * .040, [.013, .016, .010, .018, .012, .015, .009, .013][q], H - .232 + .006 * (q % 2), 'rub', 150, 6, tint=CC[q % 7], wob=lambda a, ph=ph: .005 * math.sin(a * 9 + ph[0]) + .004 * math.sin(a * 23 + ph[1]))
    for a, y in ((64, 1.0), (196, .8), (310, .9)): q = lambda b, rr, yy: (math.sin(b * D) * rr, yy, math.cos(b * D) * rr); cable(k, [q(a - 9, 5.2, H - .24), q(a - 4, 5.3, H - .33), q(a, 5.6, H - .46), q(a + 3, 6.1, H - .52), q(a + 5, 6.45, H - .50)], .012, CC[int(a) % 6])
    for i in range(8):                                                   # downlights, deep in their cans
        with W(k, i * 45 + 22.5, 4.22, H - .05): k.lathe([(.150, .0), (.150, -.105), (.135, -.118), (.118, -.105), (.105, -.03), (0, -.028)], 28, 'comp', (0, 0, 0), cap=False, tint=(.30, .31, .325)); k.lathe([(0, -.034), (.100, -.034)], 24, 'lampd', (0, 0, 0), basis((0, 1, 0)), cap=False, cast=False)
    # the collar of the dome
    k.lathe([(DOME + .36, -.085), (DOME + .30, -.14), (DOME + .20, -.15), (DOME + .15, -.11), (DOME + .13, .02), (DOME + .13, .56)], 96, 'comp', (0, H, 0), cap=False, tint=(.34, .35, .37)); [k.cyl((math.sin(q) * (DOME + .25), H - .147, math.cos(q) * (DOME + .25)), (math.sin(q) * (DOME + .25), H - .162, math.cos(q) * (DOME + .25)), .016, 'alu', 6) for q in np.arange(48) / 48 * 2 * math.pi]
    console(k, r); [couch(k, (x, 0, z), r) for x, z in SEATS]; between(k, r); comms(k, r); suits(k, r); hatch(k, r); well(k, r); loose(k, r); return k

def console(k, r):
    for s in range(-3, 4):                                               # seven desk segments on a curve
        a = 180 + s * 8.4
        with W(k, a, 6.98, 0):
            k.box((0, .46, .22), (1.02, .92, .52), 'comp', .02, tint=np.array(WHITE) * .78); k.box((0, .10, -.05), (1.02, .20, .04), 'comp', .01, tint=(.10, .105, .11)); [k.box((0, .30 + i * .045, -.046), (.70, .014, .012), 'anod', .003, tint=(.5, .5, .5)) for i in range(6)]
            with k.at((0, .985, .0), 0, .22):
                k.box((0, 0, 0), (1.03, .060, .68), 'comp', .016, tint=(.11, .115, .125)); k.box((0, .012, -.355), (1.03, .055, .050), 'rub', .022, tint=(.045, .046, .05)); k.box((0, .033, .02), (.94, .010, .52), 'comp', .004, tint=(.17, .175, .185))
                if s == 0:                                               # throttle and stick quadrant
                    k.box((0, .070, .02), (.36, .075, .36), 'comp', .015, tint=(.09, .094, .10))
                    for q in (-1, 1): k.box((q * .075, .1085, .02), (.016, .004, .25), 'rub', .001, tint=(.01, .01, .01), cast=False); k.box((q * .075, .20, -.045), (.012, .20, .020), 'alu', .003, rx=-.40); k.box((q * .075, .292, -.085), (.085, .046, .052), 'rub', .016, tint=(.05, .05, .055) if q < 0 else (.55, .20, .04), rx=-.40)
                    for q, c in ((-.38, (.50, .06, .04)), (.30, (.55, .40, .05)), (.38, (.08, .32, .14))): k.cyl((q, .037, -.08), (q, .058, -.08), .024, 'gloss', 18, tint=c); k.lathe([(.032, .037), (.040, .037), (.040, .050), (.032, .050)], 18, 'alu', (q, 0, -.08), cap=False)
                    pic(k, 'red', (0, .0392, -.215), .36, .040, rx=-math.pi / 2); pic(k, 'm0', (-.34, .0395, .14), .15, .15, rx=-math.pi / 2, mat='lit'); pic(k, 'm1', (.34, .0395, .14), .15, .15, rx=-math.pi / 2, mat='lit')
                elif abs(s) == 3: pic(k, 'brk', (0, .0392, .02), .90, .46, rx=-math.pi / 2)
                else:
                    pic(k, f'm{(s + 4) % 4}', (-.30 * np.sign(s), .0395, .10), .26, .26, rx=-math.pi / 2, mat='lit'); [k.box((-.30 * np.sign(s) + x, .042, .10 + z), (.018 if x else .30, .012, .30 if x else .018), 'comp', .004, tint=(.05, .052, .056)) for x, z in ((-.142, 0), (.142, 0), (0, -.142), (0, .142))]
                    for y in range(5):
                        for x in range(11):
                            if (x * 7 + y * 3 + s) % 11 == 0: continue
                            c = (.50, .22, .05) if (x + y * 5 + s * 3) % 17 == 0 else (.07, .19, .36) if (x * 3 + y) % 13 == 0 else (.145, .15, .16); k.box((.10 * np.sign(s) + (x - 5) * .043 + (.10 * np.sign(s)), .046, -.10 + y * .043), (.036, .018, .036), 'rub', .006, tint=c, cast=False)
                    for x in range(6): q = (.24 * np.sign(s) + (x - 2.5) * .055, .037, .22); k.cyl(q, (q[0], q[1] + .010, q[2]), .010, 'alu', 8); k.cyl((q[0], q[1] + .008, q[2]), (q[0], q[1] + .042, q[2] + (.014 if x % 3 else -.014)), .0045, 'alu', 6, r1=.0062)
                    [k.lathe([(.020, .037), (.024, .040), (.021, .066), (0, .068)], 14, 'rub', (-.30 * np.sign(s) + x, 0, -.13), cap=False, tint=(.06, .06, .065)) for x in (-.09, 0, .09)]; k.box((.24 * np.sign(s), .040, .155), (.30, .004, .028), 'print', .001) if False else None
            for q in range(4): cable(k, [(-.4 + q * .25, .55, .46), (-.36 + q * .25, .35, .56), (-.42 + q * .25, .12, .60), (-.38 + q * .25, .0, .64)], .010 + .004 * (q % 2), CC[(q + s) % 6])
    with W(k, 180, 6.6, 0): k.solidbox(-3.3, 0, -.05, 3.3, 1.05, 1.2)
    # two big screens on arms (their pictures are drawn by the game), a status page either side, a clipboard, the glareshield
    for s in (-1, 1):
        a = math.pi + s * .22; c = V3(math.sin(a) * 7.35, 1.85, math.cos(a) * 7.35); 
        with k.at(c * V3(1.013, 1, 1.013), a): k.box((0, 0, .015), (2.40, 1.40, .055), 'comp', .018, tint=(.060, .062, .068)); [k.box((x * .8, 0, .20), (.07, .10, .34), 'anod', .008) for x in (-1, 1)]; k.box((0, .03, .10), (1.2, .5, .12), 'comp', .02, tint=(.10, .105, .11)); [k.box((x * .10 - .4, -.685, -.014), (.030, .008, .004), 'pip' if x % 4 else 'pipa', .001, cast=False) for x in range(9)]
        with W(k, 180 + s * 28, 7.30, 1.70): k.box((0, 0, .02), (.88, .58, .055), 'comp', .016, tint=(.060, .062, .068), rx=.10); pic(k, 't1' if s > 0 else 't0', (0, 0, -.0085), .80, .50, rx=-.10, mat='lit'); k.bar((0, 0, .05), (0, .08, .46), .05, .05, 'anod', .008); lab(k, 7 + s, .0, -.36, .01, .07)
    with W(k, 180, 6.95, 1.075): pass
    ring(k, 6.62, .018, 1.045, 'comp', 200, 8, 180 - 27, 180 + 27, tint=(.10, .24, .52)); [k.cyl((math.sin(q * D) * 6.62, 1.045, math.cos(q * D) * 6.62), (math.sin(q * D) * 6.72, .95, math.cos(q * D) * 6.72), .010, 'alu', 8) for q in np.linspace(180 - 26, 180 + 26, 8)]
    # overhead panel above the couches: rows of breakers, guarded switches
    for s in (-1, 0, 1):
        with W(k, 180 + s * 11.5, 5.95, 3.42):
            with k.at((0, 0, 0), 0, -.62): k.box((0, .03, 0), (1.14, .07, .62), 'comp', .02, tint=(.13, .135, .145)); pic(k, 'brk', (0, -.006, 0), 1.06, .50, rx=math.pi / 2); [k.box((-.42 + x * .12, -.024, .245), (.034, .036, .046), 'rub', .008, tint=(.45, .06, .04) if x % 3 == 0 else (.06, .06, .065)) for x in range(8)]; handle(k, 0, -.01, -.30, .5, False, .012, .05, 'comp', (.10, .24, .52))
            [k.bar((x, .05, .1), (x, .86, .30), .030, .018, 'anod', .004) for x in (-.5, .5)]
    with k.at((-.62, 1.045, -6.62), .30, .20): k.box((0, 0, 0), (.23, .008, .33), 'comp', .003, tint=(.20, .12, .06)); pic(k, 'c1', (0, .0045, -.01), .20, .30, rx=-math.pi / 2); k.box((0, .010, .150), (.10, .014, .03), 'alu', .004)
    with k.at((1.62, 1.05, -6.42), -.5, .20): pic(k, 'c2', (0, .004, 0), .18, .27, rx=-math.pi / 2)
def couch(k, p, r):
    with k.at(p):
        for s in (-1, 1): k.box((s * .23, .022, .05), (.055, .044, 1.15), 'anod', .006); k.box((s * .23, .22, .10), (.045, .36, .30), 'anod', .010, tint=(.6, .61, .63)); [k.cyl((s * .23, .046, z), (s * .23, .054, z), .012, 'alu', 6) for z in (-.44, -.2, .3, .54)]
        k.box((0, .40, .04), (.62, .05, .70), 'comp', .016, tint=(.13, .135, .145)); k.box((0, 1.02, .435), (.60, 1.40, .040), 'comp', .018, rx=-.18, tint=(.30, .31, .325))
        with k.at((0, 1.02, .435), math.pi, .18):                        # the back of the shell, which is what everybody else sees: ribs, a pouch with a book in it, a rolled blanket, the hose that feeds the collar
            [k.box((x, 0, -.026), (.030, 1.30, .018), 'comp', .006, tint=(.22, .225, .24)) for x in (-.215, .215)]; [k.box((0, y, -.026), (.44, .026, .016), 'comp', .006, tint=(.22, .225, .24)) for y in (-.52, .08, .56)]; screws(k, .56, 1.34, -.020, .008, .03)
            pillow(k, (0, -.25, -.055), (.36, .40, .070), 'fabric', .016, 6, tint=(.085, .095, .085), seam=.004); k.box((.03, .00, -.050), (.17, .15, .026), 'comp', .003, tint=(.30, .07, .05), rz=.07); k.box((0, -.09, -.098), (.30, .030, .008), 'fabric', .002, tint=(.05, .05, .055)); k.box((0, -.09, -.104), (.05, .036, .008), 'alu', .003)
            k.tube([(-.24, .30, -.075), (0, .296, -.082), (.24, .30, -.075)], .062, 'fabric', 14, 4, tint=(.30, .22, .13), cap=True); [k.lathe([(.066, -.016), (.069, 0), (.066, .016)], 14, 'fabric', (x, .298, -.079), basis((1, 0, 0)), cap=False, tint=(.05, .05, .055)) for x in (-.14, .14)]
            k.tube([(.262, -.62, -.03), (.268, -.30, -.045), (.262, .10, -.040), (.255, .46, -.045), (.20, .62, -.03)], .013, 'rub', 8, 4, tint=(.10, .16, .27)); [k.box((.262, y, -.040), (.044, .022, .034), 'rub', .005, tint=(.05, .05, .055)) for y in (-.42, -.05, .34)]; lab(k, 8, -.12, .47, -.0225, .085); lab(k, 24, .10, .47, -.0225, .085)
        [k.bar((s * .27, .42, .36), (s * .27, 1.66, .58), .04, .05, 'anod', .008) for s in (-1, 1)]
        C = (.115, .12, .135); pillow(k, (0, .485, -.03), (.46, .12, .58), 'fabric', .022, 6, tint=C, rx=-.07, seam=None); [pillow(k, (s * .275, .53, -.02), (.12, .17, .58), 'fabric', .014, 5, tint=C, rx=-.07, rz=s * .28) for s in (-1, 1)]
        for y, h in ((.74, .26), (1.02, .26), (1.30, .26)): z = .315 + (y - .74) * .18; pillow(k, (0, y, z), (.44, h, .11), 'fabric', .020, 6, tint=C, rx=-.18); [pillow(k, (s * .285, y, z - .035), (.13, h, .17), 'fabric', .012, 5, tint=C, rx=-.18, ry=-s * .42) for s in (-1, 1)]
        pillow(k, (0, 1.575, .42), (.34, .24, .10), 'fabric', .02, 6, tint=(.40, .37, .31), rx=-.18); [pillow(k, (s * .205, 1.57, .385), (.09, .22, .15), 'fabric', .010, 4, tint=C, rx=-.18, ry=-s * .5) for s in (-1, 1)]
        S = (.42, .15, .05)
        for s in (-1, 1): strap(k, [(s * .15, 1.46, .42), (s * .145, 1.40, .30), (s * .12, 1.10, .235), (s * .08, .82, .185), (s * .04, .66, .14)], .045, S); strap(k, [(s * .30, .46, .28), (s * .24, .58, .22), (s * .12, .60, .10), (s * .05, .60, .09)], .045, S)
        k.lathe([(.040, 0), (.046, .006), (.046, .020), (.036, .026), (0, .027)], 18, 'alu', (0, .625, .115), basis((0, .6, -1)), cap=False); strap(k, [(0, .60, .10), (0, .57, -.10), (0, .545, -.27)], .045, S)
        for s in (-1, 1):
            k.box((s * .40, .70, -.02), (.10, .055, .50), 'comp', .020, tint=(.10, .105, .11)); pillow(k, (s * .40, .735, .04), (.095, .035, .34), 'fabric', .008, 4, tint=C); k.tube([(s * .40, .68, .16), (s * .36, .56, .22), (s * .30, .42, .24)], .018, 'alu', 8, 3)
            k.lathe([(.030, 0), (.034, .010), (.024, .018), (.018, .05)], 12, 'rub', (s * .40, .728, -.21), cap=False, tint=(.05, .05, .055)); k.lathe([(.017, .03), (.024, .05), (.021, .08), (.025, .12), (.020, .155), (0, .162)], 12, 'rub', (s * .40, .735, -.21), basis((0, 1, .18)), cap=False, tint=(.055, .056, .06)); k.cyl((s * .40, .892, -.185), (s * .40, .900, -.187), .008, 'gloss', 8, tint=(.55, .06, .04) if s < 0 else (.55, .4, .05))
        lab(k, 15, 0, .30, -.312, .07) if False else None; pic(k, 'patch', (0, 1.40, .491), .16, .16, ry=math.pi, rx=.18)
def between(k, r):                                                          # a low locker between the couches: cup, tray, a ball to steer the cursor, somebody's gum
    with k.at((0, 0, -5.03)):
        k.box((0, .37, 0), (.38, .68, .94), 'comp', .025, tint=np.array(WHITE) * .74); k.box((0, .04, 0), (.34, .08, .88), 'rub', .01, tint=(.04, .041, .045)); k.box((0, .735, 0), (.40, .050, .96), 'comp', .020, tint=(.11, .115, .125))
        k.lathe([(.050, .762), (.062, .764), (.062, .772), (.050, .772), (.048, .72)], 22, 'alu', (-.09, 0, .31), cap=False, tint=(.7, .7, .7)); k.lathe([(0, .7625), (.049, .7625)], 18, 'rub', (-.09, 0, .31), cap=False, tint=(.02, .02, .022), cast=False)
        [k.box(c, d, 'comp', .005, tint=(.16, .165, .175)) for c, d in (((0, .764, -.12), (.33, .012, .014)), ((0, .764, .13), (.33, .012, .014)), ((-.158, .764, .005), (.014, .012, .25)), ((.158, .764, .005), (.014, .012, .25)))]
        k.lathe([(.040, .760), (.048, .762), (.048, .770), (.040, .772)], 20, 'alu', (.09, 0, .33), cap=False); k.lathe([(.036, .760), (.034, .776), (.024, .790), (0, .796)], 20, 'gloss', (.09, 0, .33), cap=False, tint=(.05, .10, .20)); pic(k, 'm2', (0, .7615, -.30), .20, .20, rx=-math.pi / 2, mat='lit'); [k.cyl((x, .760, -.43), (x, .772, -.43), .011, 'rub', 10, tint=c) for x, c in zip((-.12, -.07, -.02, .03, .08, .13), ((.4, .05, .04), (.1, .1, .11), (.1, .1, .11), (.42, .28, .05), (.1, .1, .11), (.06, .22, .1)))]
        for s in (-1, 1):
            k.box((s * .192, .40, .12), (.012, .44, .52), 'comp', .008, tint=np.array(WHITE) * .86); k.box((s * .200, .57, .12), (.014, .026, .12), 'alu', .004); pic(k, 'l31' if s > 0 else 'l13', (s * .1995, .38, .28), .08, .08, ry=-s * math.pi / 2)
        pic(k, 'n1', (.135, .7615, -.17), .06, .06, rx=-math.pi / 2, rz=.2)
def strap(k, pts, w, tint):
    p = catmull(np.array(pts, float), 5); d = np.gradient(p, axis=0); P = []; N = []; U = []; T = []; x = V3(1, 0, 0); L = 0
    for i in range(len(p)): t = unit(d[i]); s = unit(x - t * (x @ t)); n = np.cross(s, t); n = n if n[2] < 0 or n[1] > .8 else -n; L += np.linalg.norm(p[i] - p[i - 1]) if i else 0; P += [p[i] - s * w / 2 + n * .003, p[i] + s * w / 2 + n * .003]; N += [n, n]; U += [[0, L * 2], [w * 2, L * 2]]
    for i in range(len(p) - 1): a = i * 2; T += [(a, a + 1, a + 3), (a, a + 3, a + 2)]
    P, N, T = np.array(P), np.array(N), np.array(T); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); f = (g * N[T[:, 0]]).sum(1) < 0; T[f] = T[f][:, ::-1]; k.add('fabric', P, N, U, T, tint=tint); k.add('fabric', P - N * .004, -N, U, T[:, ::-1], tint=tint)
def comms(k, r):
    x, z = COMMS
    with k.at((x + .35, 0, z), math.pi / 2):                                # local -z looks at the middle of the room
        k.box((0, .52, 0), (.80, 1.04, .84), 'comp', .02, tint=np.array(WHITE) * .82); k.box((0, .10, -.40), (.80, .2, .05), 'comp', .01, tint=(.10, .105, .11)); k.solidbox(-.42, 0, -.45, .42, 1.1, .45)
        with k.at((0, .57, -.500)): avionics(k, .72, .62, [4, 2, 0, 1])
        k.box((0, .57, -.415), (.78, .70, .03), 'anod', .006, tint=(.5, .5, .52))
        with k.at((0, 1.07, -.10), 0, .16):
            k.box((0, 0, 0), (.84, .05, .66), 'comp', .014, tint=(.11, .115, .125)); [k.box((-.14 + i * .034, .032, -.12 + j * .034), (.028, .014, .028), 'rub', .005, tint=(.15, .155, .165), cast=False) for i in range(12) for j in range(4)]
            [k.lathe([(.020, .025), (.024, .028), (.021, .054), (0, .056)], 14, 'rub', (-.33 + i * .06, 0, -.06), cap=False, tint=(.06, .06, .065)) for i in range(3)]; pic(k, 'm1', (-.27, .0265, .12), .17, .17, rx=-math.pi / 2, mat='lit'); pic(k, 'c3', (.27, .0265, .10), .15, .225, rx=-math.pi / 2, rz=-.2)
        k.box((0, 1.62, .215), (1.32, .87, .06), 'comp', .02, tint=(.060, .062, .068), rx=.12); k.bar((0, 1.62, .26), (0, 1.70, .62), .07, .07, 'anod', .01)
        k.tube([(.30, 1.09, .10), (.31, 1.25, .08), (.26, 1.38, .02), (.16, 1.42, -.06)], .006, 'alu', 7, 4); k.lathe([(.010, 0), (.020, .012), (.020, .045), (.012, .058), (0, .06)], 12, 'rub', (.16, 1.42, -.06), basis((-.7, -.1, -.6)), cap=False, tint=(.05, .05, .055))
        # headset on a hook
        k.cyl((-.52, 1.50, .36), (-.52, 1.50, .24), .010, 'alu', 8); k.tube([(-.52 + .085 * math.cos(t), 1.40 + .10 * math.sin(t), .27) for t in np.linspace(-.25, 3.39, 14)], .008, 'rub', 7, 1, tint=(.05, .05, .055)); [k.lathe([(.022, -.020), (.040, -.014), (.042, .012), (.030, .022), (0, .022)], 16, 'rub', (-.52 + s * .084, 1.365, .27), basis((-s, 0, 0)), cap=False, tint=(.06, .06, .065)) for s in (-1, 1)]; cable(k, [(-.60, 1.34, .27), (-.62, 1.16, .24), (-.56, 1.02, .20), (-.46, 1.0, .10), (-.42, .9, .0)], .004)
def suits(k, r):                                                          # four lockers with names on them
    for i, (n, c) in enumerate(((19, WHITE), (20, WHITE), (31, CREAM), (31, CREAM))):
        with k.at((-7.12, 0, -1.05 + i * .70), -math.pi / 2):
            k.box((0, 1.12, .05), (.685, 2.24, .60), 'comp', .012, tint=(.30, .31, .325)); k.box((0, 1.14, -.262), (.62, 2.04, .030), 'comp', .012, tint=np.array(c) * r.uniform(.9, 1.)); [k.box((0, y0 + q * .034, -.280), (.36, .010, .008), 'rub', .002, tint=(.03, .03, .033), cast=False) for y0 in (.28, 1.86) for q in range(6)]
            k.box((.235, 1.14, -.288), (.05, .30, .024), 'rub', .012, tint=(.05, .05, .055)); k.box((.235, 1.14, -.306), (.030, .20, .016), 'alu', .006); lab(k, n, -.10, 1.60, -.278, .15); k.box((.235, 1.36, -.280), (.030, .012, .006), 'pip' if i != 1 else 'pipa', .001, cast=False)
            if i == 0: pic(k, 'patch', (-.10, 1.36, -.278), .13, .13)
            if i == 1: pic(k, 'post', (-.06, 1.30, -.278), .16, .107, rz=.06)
    k.box((-7.22, 2.32, 0), (.50, .16, 2.86), 'comp', .02, tint=np.array(WHITE) * .8)
    with k.at((-7.17, 0, 1.394), math.pi):                               # what the crew pinned to the end of the row
        k.box((0, 1.50, .004), (.52, .74, .010), 'fabric', .003, tint=(.16, .13, .10)); [k.box((0, 1.50 + q * .37, -.004), (.54, .020, .020), 'anod', .004) for q in (-1, 1)]; [k.box((q * .26, 1.50, -.004), (.020, .74, .020), 'anod', .004) for q in (-1, 1)]
        pic(k, 'crew', (-.05, 1.70, -.0025), .33, .22, rz=.03, curl=.01); pic(k, 'c0', (.13, 1.40, -.0025), .19, .285, rz=-.025, curl=.014); pic(k, 'n2', (-.14, 1.47, -.0025), .075, .075, rz=.1, curl=.012); pic(k, 'n3', (-.05, 1.34, -.0025), .075, .075, rz=-.06, curl=.012); pic(k, 'f2', (-.17, 1.28, -.0025), .066, .088, rz=.08)
        [k.lathe([(0, -.007), (.006, -.006), (.004, 0)], 8, 'gloss', (x, y, -.003), basis((0, 0, 1)), cap=False, tint=c) for x, y, c in ((-.05, 1.80, (.5, .05, .04)), (.13, 1.53, (.05, .14, .4)), (-.14, 1.50, (.45, .35, .05)), (-.05, 1.37, (.5, .05, .04)), (-.17, 1.32, (.05, .3, .12)))]
    # boots under the bench, a duffel, a helmet bag
    pillow(k, (-6.35, .17, 1.62), (.36, .32, .66), 'fabric', .05, 8, tint=(.18, .20, .17), ry=.3, lump=.02, sag=.03, seam=.006); handle(k, 0, 0, 0, .0001) if False else None; strap(k, [(-6.52, .20, 1.42), (-6.44, .36, 1.52), (-6.33, .39, 1.62), (-6.20, .34, 1.72), (-6.16, .18, 1.80)], .035, (.08, .08, .085)); pic(k, 'patch', (-6.18, .19, 1.55), .12, .12, ry=.3 + math.pi / 2)
def hatch(k, r):                                                           # down to the airlock deck: a collar, dogs, a shaft with a ladder and one lamp at the bottom
    x, z = HATCH
    with k.at((x, 0, z)):
        k.lathe([(1.02, .002), (1.0, .018), (.90, .030), (.86, .050), (.80, .058), (.73, .050), (.71, .0), (.71, -.9)], 48, 'comp', cap=False, tint=(.52, .37, .07)); [k.box((math.cos(q) * .93, .034, math.sin(q) * .93), (.09, .034, .06), 'alu', .008, ry=-q) for q in np.arange(16) / 16 * 2 * math.pi]
        k.lathe([(0, -1.9), (.70, -1.9), (.70, -.9)], 40, 'comp', cap=False, tint=(.42, .43, .44)); k.lathe([(.50, -1.885), (.56, -1.885)], 40, 'pip', cap=False, cast=False); [k.cyl((-.20, y, -.58), (.20, y, -.58), .014, 'alu', 8) for y in np.arange(-1.7, -.05, .28)]; [k.cyl((q, -1.85, -.58), (q, -.02, -.58), .016, 'alu', 8) for q in (-.20, .20)]
        t = np.linspace(0, 2 * math.pi, 73); P = np.r_[np.c_[np.cos(t) * 1.03, np.full(73, .0035), np.sin(t) * 1.03], np.c_[np.cos(t) * 1.15, np.full(73, .0035), np.sin(t) * 1.15]]
        for i in range(72): c = (.62, .44, .07) if i % 4 < 2 else (.03, .03, .032); j = [i, i + 1, i + 74, i + 73]; k.add('decal', P[j], [[0, 1, 0]] * 4, P[j][:, [0, 2]], [(0, 2, 1), (0, 3, 2)], tint=c, cast=False)
        with k.at((-.66, .06, 0), 0, 0, .18): k.lathe([(0, -.045), (.70, -.045), (.745, -.02), (.745, .02), (.70, .045), (.52, .045), (.50, .030), (0, .030)], 48, 'comp', (0, .74, 0), basis((1, 0, 0)), cap=False, tint=(.60, .61, .62)); [k.bar((.06, .74, 0), (.06, .74 + .46 * math.sin(q), .46 * math.cos(q)), .05, .03, 'anod', .006) for q in np.arange(6) / 6 * 2 * math.pi]; k.lathe([(.20, -.012), (.225, 0), (.20, .012), (.18, 0), (.20, -.012)], 28, 'rub', (.10, .74, 0), basis((1, 0, 0)), cap=False, tint=(.05, .05, .055)); pic(k, 'haz', (-.0475, .74, 0), .60, .075, ry=math.pi / 2)
def well(k, r):                                                            # the window in the floor and the rail round it
    k.lathe([(FWIN + .30, .001), (FWIN + .28, .030), (FWIN + .20, .055), (FWIN + .10, .060), (FWIN + .03, .040), (FWIN + .01, 0), (FWIN + .01, -.30)], 96, 'comp', cap=False, tint=(.40, .41, .43)); k.lathe([(FWIN + .012, -.03), (FWIN - .025, -.042), (FWIN - .025, -.062), (FWIN + .012, -.075)], 96, 'rub', cap=False, tint=(.03, .03, .033)); [k.cyl((math.cos(q) * (FWIN + .16), .058, math.sin(q) * (FWIN + .16)), (math.cos(q) * (FWIN + .16), .074, math.sin(q) * (FWIN + .16)), .017, 'alu', 6) for q in np.arange(36) / 36 * 2 * math.pi]
    ring(k, RAIL, .026, 1.02, 'comp', 128, 10, tint=(.10, .24, .52)); ring(k, RAIL, .014, .55, 'alu', 128, 8); ring(k, RAIL - .035, .005, .985, 'stripb', 128, 5, cast=False)
    for i in range(10):
        a = i * 36; q = V3(math.sin(a * D), 0, math.cos(a * D)) * RAIL; k.cyl(q + V3(0, .0, 0), q + V3(0, 1.0, 0), .019, 'alu', 10); k.lathe([(.075, .0), (.075, .014), (.034, .024), (.030, .06)], 16, 'alu', q, cap=False); [k.lathe([(.030, -.026), (.034, 0), (.030, .026)], 12, 'rub', q + V3(0, y, 0), cap=False, tint=(.07, .072, .078)) for y in (.55, .965)]
def loose(k, r):                                                           # what people leave about
    with W(k, 60, 6.9, 0): pillow(k, (.1, .20, .30), (.62, .38, .34), 'fabric', .05, 8, tint=np.array(BLUE) * 1.2, ry=.15, lump=.02, sag=.03, seam=.006); strap(k, [(-.18, .22, .12), (-.10, .42, .20), (.1, .45, .30), (.28, .42, .38), (.36, .2, .46)], .04, (.07, .07, .075)); lab(k, 19, .12, .22, .112, .10, .06)
    with W(k, 300, 6.75, 0): k.box((0, .17, .35), (.62, .34, .42), 'comp', .02, tint=(.50, .30, .06)); [k.box((x, .17, .135), (.05, .10, .02), 'alu', .006) for x in (-.2, .2)]; pic(k, 'haz', (0, .30, .137), .5, .045); k.box((.05, .365, .33), (.30, .05, .22), 'rub', .02, tint=(.07, .07, .075), ry=.4); k.tube([(-.2, .36, .3), (-.1, .40, .26), (.0, .42, .32), (.05, .40, .36)], .010, 'rub', 6, 4, tint=(.50, .20, .05))
    for a in (118, 249):                                                    # extinguishers
        with W(k, a, R - .46, 0): k.lathe([(0, 0), (.07, .006), (.082, .03), (.082, .36), (.060, .44), (.026, .47), (.026, .50)], 18, 'gloss', (0, .82, .06), cap=False, tint=(.46, .045, .03)); k.box((0, 1.34, .06), (.05, .05, .05), 'rub', .008, tint=(.05, .05, .055)); k.box((.02, 1.385, .06), (.13, .016, .026), 'rub', .004, tint=(.05, .05, .055), rz=.2); k.tube([(.0, 1.33, .02), (.12, 1.28, .0), (.13, 1.05, -.01), (.11, .92, .02)], .010, 'rub', 6, 4, tint=(.04, .04, .045)); [k.box((0, y, .10), (.20, .03, .12), 'alu', .004, tint=(.6, .6, .6)) for y in (.92, 1.16)]; lab(k, 8, 0, 1.06, -.0235, .09)
    with W(k, 95.5, R - .50, 0): k.tube([(-.12, 1.62, .1), (.0, 1.60, .02), (.12, 1.62, .1)], .007, 'alu', 6, 3)
    # a towel over the rail, a pair of socks pegged beside it, a tether and its hook
    def towel(u, v): s = (v - .5) * 2; y = 1.172 - abs(s) ** 1.2 * (.42 if s < 0 else .30); w = .5 - u; return V3(w * .34 + .012 * math.sin(v * 9 + u * 6), y + .004 * math.sin(u * 14), (.026 + .012 * math.sin(u * 11 + 1) * abs(s)) * (-1 if s < 0 else 1))
    with W(k, 48, R - .30, 0): k.grid(towel, 10, 16, 'fabric', two=True, tint=(.62, .46, .30))
    with W(k, 312, R - .32, 0): [k.tube([(x, 1.15, .0), (x + .004, 1.06, -.02), (x - .006, .95, -.018), (x + .02, .90, -.03)], .026, 'fabric', 8, 4, tint=(.36, .37, .40), cap=True) for x in (-.08, .06)]
    cable(k, [(4.0, .018, 5.9), (4.3, .02, 5.2), (4.9, .02, 4.7), (5.3, .018, 3.9), (5.9, .02, 3.6), (6.2, .02, 3.0), (6.5, .3, 2.6), (6.7, .8, 2.1)], .013, (.45, .19, .05)); [k.box((x, .010, z), (.11, .004, .06), 'fabric', .001, tint=(.50, .50, .47), ry=a) for x, z, a in ((4.55, 4.92, .8), (5.55, 3.75, .3))]
    k.lathe([(0, 0), (.055, 0), (.055, .09), (.045, .095), (0, .095)], 16, 'comp', (5.0, 0, -4.7), cap=False, tint=(.55, .55, .56))
MATS = dict(quilt=dict(tex='quilt', color=(1.35, 1.35, 1.35)), grip=dict(tex='grip', metal=.10, color=(1.25, 1.25, 1.25)), comp=dict(tex='comp', color=(1.30, 1.30, 1.30)), anod=dict(tex='anod', metal=.85), alu=dict(color=(.62, .63, .65), rough=.32, metal=1), fabric=dict(tex='fabric', color=(3.2, 3.2, 3.2), rough=.9), foil=dict(tex='foil', metal=.15), rub=dict(rough=.62), gloss=dict(rough=.28), leaf=dict(rough=.6), glass=dict(glass=.10, color=(.65, .70, .72)), print=dict(tex='helmart.png', rough=.55), decal=dict(rough=.6, offset=-2), lit=dict(tex='helmart.png', emit=2.2, show=1.25, rough=.18),
            lampv=dict(emit=105, show=3.6, color=(1., .93, .83)), lampd=dict(emit=105, show=3.6, color=(1., .95, .87)), amber=dict(emit=9, show=2.4, color=(1., .52, .17), dim='y'), pip=dict(emit=5, show=2.2, color=(.25, 1., .48)), pipa=dict(emit=5, show=2.2, color=(1., .55, .15)), grow=dict(emit=34, show=3.2, color=(1., .80, .92), dim='y'), stripb=dict(emit=8, show=1.6, color=(.45, .72, 1.), dim='y'))
GROUPS = dict(main=dict(emit=['lampv', 'lampd']), low=dict(emit=['amber', 'grow', 'stripb', 'pip', 'pipa', 'lit']))   # low: what is left when the main lamps go down for the night, or for the turn
EYE = (0., 1.75, 0.); BOX = (-7.7, 0., -7.7, 7.7, 4.4, 7.7); SMOOTH = 2
SUNC = np.array([1e-6, 1e-6, 1e-6]); SUND = np.array([0, 1., 0])
def sky(d): return np.zeros(d.shape)                                  # stars give no light to speak of
def stand(S):                                                          # the two big screens and the comms screen are drawn live, but the light they throw is baked
    L = {}
    for i in range(8): a = (i * 45 + 22.5) * D; p = V3(math.sin(a) * 4.22, H - .10, math.cos(a) * 4.22); L[S.light('SPOT', p, 95, (1., .95, .87), .09, to=p * V3(1.03, 0, 1.03), spot=1.25, blend=.75)] = 'main'
    for s in (-1, 1): a = math.pi + s * .20; p = V3(math.sin(a) * 5.7, 3.22, math.cos(a) * 5.7); L[S.light('SPOT', p, 26, (1., .74, .46), .05, to=(math.sin(a) * 6.9, 1., math.cos(a) * 6.9), spot=1.15, blend=.7)] = 'low'
    for s in (-1, 1): a = math.pi + s * .22; p = V3(math.sin(a) * 7.28, 1.85, math.cos(a) * 7.28); L[S.light('AREA', p, 9, (.62, .82, 1.), 2.2, to=(p[0] * .5, 1.2, p[2] * .5), sy=1.2)] = 'low'
    L[S.light('AREA', (COMMS[0] + .50, 1.62, COMMS[1]), 4, (.70, .86, 1.), 1.1, to=(2, 1.2, COMMS[1]), sy=.7)] = 'low'; return L
