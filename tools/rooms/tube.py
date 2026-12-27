# The lava tube under the plain. The channel of a flow that drained away: shelves where the lava stood for a while, linings that peeled, a roof
# that dropped its blocks, ropes on the floor; one hole to the sky, and at the far end a chamber of basalt columns with the thing that is warm.
# tube_path.json holds the centre line the game walks along (x, z, tangent, half width, height, distance), so both agree on where the walls are.
import numpy as np, math, json, os
from kit import *
from scipy.spatial import cKDTree, HalfspaceIntersection
_h = os.path.dirname(os.path.abspath(__file__)); J = json.load(open(_h + '/tube_path.json')); SP = np.array(J['S']); LEN = J['L']
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
# value noise in space, any number of points at once
def vn(P, seed=0):
    P = np.asarray(P, float); i = np.floor(P).astype(np.int64); f = P - i; f = f * f * f * (f * (f * 6 - 15) + 10); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                h = ((i[..., 0] + a) * 374761393 + (i[..., 1] + b) * 668265263 + (i[..., 2] + c) * 2147483647 + seed * 1274126177) & 0xffffffff; h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; h = ((h ^ (h >> 16)) & 0xffff) / 65535.
                o = o + h * (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2])
    return o * 2 - 1
def fb(P, oc=4, seed=0, g=.5): return sum(vn(np.asarray(P) * 2 ** k + k * 7.3, seed + k) * g ** k for k in range(oc)) / sum(g ** k for k in range(oc))
# stations along the tube, carried on past both ends
def st(s):
    s = np.asarray(s, float); c = np.clip(s, 0, LEN); q = [np.interp(c, SP[:, 6], SP[:, k]) for k in range(6)]; n = np.hypot(q[2], q[3]); tx, tz = q[2] / n, q[3] / n; o = s - c
    return dict(x=q[0] + tx * o, z=q[1] + tz * o, tx=tx, tz=tz, sx=tz, sz=-tx, w=q[4], h=q[5])
SKY = V3(SP[0, 0], 0, SP[0, 1]); iC = int(round((LEN - 20) * 2)); SHARD = V3(SP[iC, 0], 0, SP[iC, 1]); SUND = unit(V3(.16, math.tan(math.radians(65)) , -1.)); R4 = 4.1
hole = lambda a: R4 + .75 * vn(np.stack([np.cos(a) * 1.7, np.sin(a) * 1.7, 0 * a + 5], -1), 3) + .35 * vn(np.stack([np.cos(a) * 5, np.sin(a) * 5, 0 * a], -1), 4)
r0 = np.random.default_rng(33); POOLS = []
for s0, side, r in ((26, 1, 2.3), (37, -1, 3.0), (50, 1, 2.0), (63, -1, 3.2), (76, 1, 2.6), (92, -1, 2.4), (104, 1, 3.3), (121, -1, 2.6), (136, 1, 3.4)): q = st(s0); o = side * q['w'] * (.50 if s0 < 115 else .62); POOLS.append([float(q['x'] + q['sx'] * o), float(q['z'] + q['sz'] * o), r])
def poolk(x, z):                                                    # 1 in the middle of a pool, 0 at its shore, below 0 outside
    o = np.full(np.shape(x), -9.)
    for i, (a, b, r) in enumerate(POOLS): d = np.hypot(x - a, z - b) / r; o = np.maximum(o, 1 - d * (1 + .30 * vn(np.stack([x * .55, 0 * x + i, z * .55], -1), 8) + .12 * vn(np.stack([x * 1.7, 0 * x + i, z * 1.7], -1), 9)))
    return o
def near(x, z):                                                    # distance along the tube and across it
    d, i = cKDTree(SP[:, :2]).query(np.stack([x, z], -1)); q = SP[i]; dx, dz = x - q[..., 0], z - q[..., 1]; return q[..., 6] + dx * q[..., 2] + dz * q[..., 3], dx * q[..., 3] - dz * q[..., 2], q[..., 4]
def rock_floor(x, z):                                               # bare rock
    s, lat, w = near(x, z); u = np.abs(lat) / np.maximum(w, 1); P = np.stack([x, 0 * x, z], -1); y = .16 * fb(P * .16, 3, 11) + .10 * fb(P * .55, 3, 12) - .16 * (1 - ss(.25, .55, u)) + .34 * np.exp(-((u - .80) / .11) ** 2) * (.5 + .9 * vn(P * .21, 13)); y = y + 1.2 * ss(.9, 1.12, u)
    k = poolk(x, z); y = np.where(k > -.35, y * (1 - ss(-.35, .1, k)) + ss(-.35, .1, k) * -.05, y); y = y - .42 * ss(0, .5, k); up = np.clip(-2.2 - s, 0, 20); return y + up * .72 + .5 * ss(0, 2, up) * fb(P * .7, 3, 14)
def sand_thick(x, z):                                               # what fell in: a cone under the hole, drifts down the wind
    d = np.hypot(x - SKY[0], z - SKY[2]); P = np.stack([x, 0 * x, z], -1); cone = 1.75 * np.maximum(0, 1 - d / 6.6) ** 1.0; cone = np.where(d < 1.3, 1.75 * (1 - 1.3 / 6.6) + .12 * (1 - (d / 1.3) ** 2), cone); s, lat, w = near(x, z); drift = .30 * (1 - ss(6, 34, s)) * (.35 + fb(P * .22, 3, 21) * 1.3) - .10 - .25 * ss(16, 40, s); return cone + np.where(s > -4, drift, -.3) - .5 * ss(-.3, .1, poolk(x, z))
def floor(x, z): x, z = np.asarray(x, float), np.asarray(z, float); return rock_floor(x, z) + np.maximum(0, sand_thick(x, z))

# ---------- rocks: convex, cut by planes, edges worn; each corner keeps the normal of its face ----------
def block(k, c, size, r, R=None, mat='rock', tint=(1, 1, 1), cuts=6, bev=.05, planes=None, q=2):          # q 0: bare faces, 1: worn edges, 2: worn corners too
    h = np.asarray(size, float) / 2; N = []; D = []
    if planes is None:
        for a in range(3):
            for sg in (-1, 1): n = np.zeros(3); n[a] = sg; n = unit(n + r.normal(0, .13, 3)); N.append(n); D.append(h[a] * (abs(n[a]) + .02) * r.uniform(.86, 1))
        for _ in range(cuts): n = unit(r.normal(0, 1, 3)); N.append(n); D.append(float((np.abs(n) * h).sum()) * r.uniform(.58, .84))
    else: N, D = [list(a) for a in planes]
    m = len(N); A = lambda N, D: np.c_[np.array(N), -np.array(D)]; H = HalfspaceIntersection(A(N, D), np.zeros(3)); V = np.unique(np.round(H.intersections, 6), axis=0); on = np.abs(V @ np.array(N).T - np.array(D)) < 1e-4; b = bev * float(np.min(h)) * 2; keep = [i for i in range(m) if on[:, i].sum() > 2]; E = []; F = []
    for a_, i in enumerate(keep):
        for j in keep[a_ + 1:]:
            w = np.where(on[:, i] & on[:, j])[0]
            if len(w) > 1: n = unit(np.array(N[i]) + N[j]); E.append(n); F.append(float(n @ V[w[0]]) - b * .55)
    if q > 1:
        for v in range(len(V)): w = [i for i in keep if on[v, i]]; n = unit(sum(np.array(N[i]) for i in w)); E.append(n); F.append(float(n @ V[v]) - b * 1.05)
    if q == 0:
        P = []; NN = []; T = []
        for i in keep:
            w = np.where(on[:, i])[0]; n = np.array(N[i]); ce = V[w].mean(0); B_ = basis(n); an = np.arctan2((V[w] - ce) @ B_[:, 1], (V[w] - ce) @ B_[:, 0]); w = w[np.argsort(an)]; o = len(P); P += [V[a] for a in w]; NN += [n] * len(w); T += [(o, o + a, o + a + 1) for a in range(1, len(w) - 1)]
        P = np.array(P); NN = np.array(NN); R = rotm(*(r.random(3) * 6.283)) if R is None else R; return k.add(mat, P @ R.T + c, NN @ R.T, k.boxuv(P, NN, mat, r.random(2)), np.array(T), tint=tint)
    N2 = np.array([N[i] for i in keep] + E); D2 = np.array([D[i] for i in keep] + F); H = HalfspaceIntersection(np.c_[N2, -D2], np.zeros(3)); V = np.unique(np.round(H.intersections, 6), axis=0); on = np.abs(V @ N2.T - D2) < 2e-5; mk = len(keep); P = []; NN = []; T = []; own = np.full(len(V), -1)
    for v in range(len(V)): w = np.where(on[v, :mk])[0]; own[v] = w[0] if len(w) else int(np.argmax(N2[:mk] @ V[v] - D2[:mk])); P.append(V[v]); NN.append(N2[own[v]])
    for f in range(len(N2)):
        w = np.where(on[:, f])[0]
        if len(w) < 3: continue
        n = N2[f]; ce = V[w].mean(0); B_ = basis(n); an = np.arctan2((V[w] - ce) @ B_[:, 1], (V[w] - ce) @ B_[:, 0]); w = w[np.argsort(an)]
        if f < mk and len(w) > 3 and b > .02: ci = len(P); P.append(ce - n * b * r.uniform(-.1, .5)); NN.append(n); T += [(ci, w[i], w[(i + 1) % len(w)]) for i in range(len(w))]
        else: T += [(w[0], w[i], w[i + 1]) for i in range(1, len(w) - 1)]
    P = np.array(P); NN = np.array(NN); T = np.array(T); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); T = T[np.linalg.norm(g, axis=1) > 1e-9]; R = rotm(*(r.random(3) * 6.283)) if R is None else R; return k.add(mat, P @ R.T + c, NN @ R.T, k.boxuv(P, NN, mat, r.random(2)), T, tint=tint)
RT = lambda r, d=0: np.array([.92, .90, .90]) * r.uniform(.72, 1.15) * (1 - d) + np.array([2.0, 1.25, .88]) * d
def hexcol(k, p, rad, y0, y1, r, lean=(0, 0), tint=(1, 1, 1), top=.12):   # one column of cooled basalt
    a0 = r.random() * .3; hh = (y1 - y0) / 2; N = [unit(V3(math.cos(a0 + i * math.pi / 3 + r.normal(0, .05)), 0, math.sin(a0 + i * math.pi / 3))) for i in range(6)]; D = [rad * r.uniform(.84, .95) for _ in range(6)]; N += [unit(V3(r.normal(0, top), 1, r.normal(0, top))), V3(0, -1, 0)]; D += [hh, hh]; block(k, V3(p[0], (y0 + y1) / 2, p[1]), (rad * 2, hh * 2, rad * 2), r, R=rotm(lean[0], 0, lean[1]), planes=(N, D), bev=.028, tint=tint, q=1)

def build():
    k = Kit(dict(wall=2.4, rock=2.0, ropy=3.0, marsand=2.0)); r = k.r; rr = lambda a, b: a + (b - a) * r.random()
    # ---------- the shell ----------
    s = np.concatenate([np.linspace(-15.5, 22, 150)[:-1], np.linspace(22, LEN - 40, 400)[:-1], np.linspace(LEN - 40, LEN + 2.6, 118)]); C = 128; q = st(s); e0 = ss(-15.5, -9, s) * .55 + .45; e1 = np.sqrt(np.clip((LEN + 2.6 - s) / 5.8, 0, 1)); w = np.maximum(q['w'] * e0 * e1, .02); h = q['h'] * (.55 + .45 * ss(-15.5, -7, s)) * (.35 + .65 * e1); P = np.zeros((len(s), C + 1, 3)); NI = np.zeros_like(P); V = np.zeros((len(s), C + 1)); th = np.linspace(-.16, math.pi + .16, 900); c, n = np.cos(th), np.sin(th); cx = np.sign(c) * np.abs(c) ** .82; sy = np.sign(n) * np.abs(n) ** .92; TH = np.zeros_like(V)
    for i in range(len(s)): dl = np.hypot(np.diff(cx * w[i]), np.diff(sy * h[i])); a = np.r_[0, np.cumsum(dl)]; de = np.r_[0, np.cumsum(dl * np.where((sy[1:] * h[i]) < 5.0, 1.9, 1.))]; t = np.interp(np.linspace(0, de[-1], C + 1), de, th); X = np.interp(t, th, cx) * w[i]; Y = np.interp(t, th, sy) * h[i]; P[i] = np.c_[q['x'][i] + q['sx'][i] * X, Y, q['z'][i] + q['sz'][i] * X]; m = np.c_[-X / w[i] ** 2, -Y / h[i] ** 2]; m /= np.linalg.norm(m, axis=1, keepdims=True); NI[i] = np.c_[q['sx'][i] * m[:, 0], m[:, 1], q['sz'][i] * m[:, 0]]; V[i] = np.interp(t, th, a); TH[i] = t
    y = P[..., 1]; SI = np.repeat(s[:, None], C + 1, 1); sd = np.where(TH < math.pi / 2, 1., 2.); up = ss(.55, .92, np.sin(TH)); low = 1 - ss(3.2, 5.4, y); big = np.clip(w / 8, .6, 1.8)[:, None]; k1 = np.clip(w / 6, .12, 1)[:, None]
    d = .55 * big * fb(P * .15, 3, 31) + .22 * fb(P * .5, 3, 32) + .10 * fb(P * 1.5, 2, 33)
    for i, (lv, A) in enumerate(((.85, 1.05), (1.75, .85), (2.85, .75), (4.2, .55))):      # shelves: flat above, hollow beneath
        t = y - lv - .34 * vn(np.stack([SI * .06, sd * 9 + i * 5, 0 * SI], -1), 34); g = ss(-.18, .22, vn(np.stack([SI * .085 + i * 3, sd * 5 + i, 0 * SI], -1), 35)) * (.75 + .4 * vn(np.stack([SI * .5, sd * 3 + i, 0 * SI], -1), 36)); d = d + A * g * np.where(t > 0, 1 - ss(0, .20, t), ss(-.75, -.06, t)) * (1 - up)
    d = d + .045 * low * np.sin((y + .22 * vn(np.stack([SI * .07, sd, y * .3], -1), 37)) * 21) * (.6 + .6 * vn(np.stack([SI * .3, sd, y], -1), 38))       # lines left by the falling surface
    for f, a, sh in ((.20, .24, 0), (.34, .15, 40)): m = ss(.10, .16, fb(P * [f, f * 1.2, f] + sh, 3, 39) + .10 * up); d = d - a * m * ss(1.0, 1.8, y)                                             # linings that came away
    cell = np.stack([SI / 1.5, (V - V[:, C // 2:C // 2 + 1]) / 1.25], -1); rg = np.random.default_rng(5); g0 = np.stack(np.meshgrid(np.arange(-14, 124), np.arange(-26, 27), indexing='ij'), -1).reshape(-1, 2) + rg.random((138 * 53, 2)) * .9; dd, ii = cKDTree(g0).query(cell.reshape(-1, 2)); pl = rg.random((len(g0), 3)); dv = cell.reshape(-1, 2) - g0[ii]; bk = (pl[ii, 0] ** 1.5 * .95 + (dv * (pl[ii, 1:] - .5)).sum(1) * .55).reshape(SI.shape); zone = ss(-.02, .22, vn(np.stack([SI * .06, 0 * SI, 0 * SI], -1), 41) + .25 * (np.abs(SI) < 14)) * up; d = d - bk * zone * big   # roof blocks that fell
    P = P + NI * (d * k1)[..., None]
    def smooth_n(P, I):
        F = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); N = np.zeros_like(P); [np.add.at(N, I[:, a], F) for a in range(3)]; return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
    a = np.arange(len(s) - 1)[:, None] * (C + 1) + np.arange(C); I = np.stack([a, a + 1, a + C + 2, a, a + C + 2, a + C + 1], -1).reshape(-1, 3); Q = P.reshape(-1, 3); ce = Q[I].mean(1); F = np.cross(Q[I[:, 1]] - Q[I[:, 0]], Q[I[:, 2]] - Q[I[:, 0]]); f = (F * NI.reshape(-1, 3)[I[:, 0]]).sum(1) < 0; I[f] = I[f][:, ::-1]
    N = smooth_n(Q, I); dx, dz = Q[:, 0] - SKY[0], Q[:, 2] - SKY[2]; rad = np.hypot(dx, dz); an = np.arctan2(dz, dx); ho = hole(an); roof = Q[:, 1] > 5.2; near_ = roof & (np.abs(rad - ho) < .20); rg_ = roof & (rad > ho + .15) & (rad < ho + 1.1); an0 = an.copy(); af = lambda y: np.where(rg_, np.maximum(0, 1 - np.abs((an0 - y + np.pi) % (2 * np.pi) - np.pi) / .30), 0); qy = Q[:, 1].copy(); lipy = lambda a_: np.array([(qy * af(q_)).sum() / max(af(q_).sum(), 1e-6) for q_ in a_]); Q[near_, 1] = lipy(an[near_]) - .06; Q[near_, 0] = SKY[0] + np.cos(an[near_]) * ho[near_]; Q[near_, 2] = SKY[2] + np.sin(an[near_]) * ho[near_]; inside = roof & (rad < ho - .19); I = I[~inside[I].any(1)]
    ti = np.ones((len(Q), 1)) * [.95, .92, .92]; b1 = fb(Q * .10, 3, 51); b2 = fb(Q * .33, 3, 52); ti = ti * (1 + .30 * b1 + .16 * b2)[:, None]; ox = ss(.0, .45, fb(Q * .13 + 9, 3, 53)) * .7; ti = ti * (1 - ox[:, None]) + ox[:, None] * np.array([1.45, .98, .80]) * (1 + .15 * b2)[:, None]
    dust = np.clip(ss(26, 2, SI.ravel()) * (.35 + .65 * np.clip(N[:, 1], 0, 1) * 2) * (.8 + .5 * b2), 0, 1) * .85 + .75 * np.clip(N[:, 1] - .45, 0, 1) * ss(.9, .1, (SI.ravel() - 20) / 60); dust = np.clip(dust, 0, .92)[:, None]; ti = ti * (1 - dust) + dust * np.array([2.5, 1.42, .88]) * .92
    sa = ss(1.6, .2, Q[:, 1] + 1.2 * b2) * ss(24, 40, SI.ravel()) * ss(.05, .4, fb(Q * .4 + 3, 3, 54)); ti = ti * (1 - .75 * sa[:, None]) + .75 * sa[:, None] * np.array([3.1, 3.1, 3.0]); al = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2)[:, 24:-24].mean(1))]; k.add('wall', Q, N, np.c_[np.repeat(al, C + 1) / 2.4, np.abs(V - V[:, C // 2:C // 2 + 1]).ravel() / 2.4], I, tint=ti)
    # ---------- the hole: one thin flow laid on another, broken off ----------
    A, H = 132, 40; an = np.linspace(0, 2 * math.pi, A + 1); lay = np.cumsum(np.r_[0, np.random.default_rng(6).uniform(.45, 1.35, 12)]); G = np.zeros((H + 1, A + 1, 3)); ho = hole(an); dr = np.stack([np.cos(an), 0 * an, np.sin(an)], -1); tr = cKDTree(Q[:, [0, 2]][roof]); yq = Q[roof][:, 1]; dd, ii = tr.query(np.c_[SKY[0] + dr[:, 0] * (ho + .25), SKY[2] + dr[:, 2] * (ho + .25)], k=6); y0 = lipy(np.arctan2(dr[:, 2], dr[:, 0])); ytop = 17.4 + .5 * vn(np.stack([np.cos(an) * 2, np.sin(an) * 2, 0 * an], -1), 61)
    for j in range(H + 1):
        t = j / H; yy = y0 - .22 + (ytop - y0 + .22) * t; li = np.clip(np.searchsorted(lay, yy - 8.6) - 1, 0, 11); fr = (yy - 8.6 - lay[li]) / np.maximum(lay[np.minimum(li + 1, 12)] - lay[li], .1); of = np.array([vn(np.stack([np.cos(an) * 2.2 + 3 * L_, np.sin(an) * 2.2, 0 * an + L_], -1), 62) for L_ in range(12)]); off = of[li, np.arange(A + 1)] * .55 - .16 * np.cos(np.clip(fr, 0, 1) * 6.283); Pp = np.stack([np.cos(an) * R4, yy, np.sin(an) * R4], -1); off = off + .22 * fb(Pp * .9, 3, 63) + .55 * t ** 3 + 1.8 * np.clip(t - .86, 0, 1) * 4; off = off * ss(0, .05, t) - .16 * (1 - ss(0, .08, t)); G[j] = SKY + dr * (ho + off)[:, None] + np.outer(yy, [0, 1, 0])
    G[:, -1] = G[:, 0]; G = np.concatenate([(SKY + dr * (ho + 1.5)[:, None] + np.outer(y0 + 1.3, [0, 1, 0]))[None], G]); H += 1; G[0, -1] = G[0, 0]; Qg = G.reshape(-1, 3); a = np.arange(H)[:, None] * (A + 1) + np.arange(A); I = np.stack([a, a + 1, a + A + 2, a, a + A + 2, a + A + 1], -1).reshape(-1, 3); F = np.cross(Qg[I[:, 1]] - Qg[I[:, 0]], Qg[I[:, 2]] - Qg[I[:, 0]]); f = (F * (SKY + [0, 13, 0] - Qg[I[:, 0]])).sum(1) < 0; e = (I < A + 1).any(1); f = np.where(e, F[:, 1] > 0, f); I[f] = I[f][:, ::-1]; N = smooth_n(Qg, I); N[A::A + 1] = N[::A + 1] = unit_rows(N[A::A + 1] + N[::A + 1]); b2 = fb(Qg * .5, 3, 64); du = np.clip(.42 + .5 * N[:, 1] + .3 * b2 + .5 * np.repeat(ss(.7, 1, np.arange(H + 1) / H), A + 1), 0, 1)[:, None]; ti = np.array([1.0, .86, .80]) * (1 + .3 * b2)[:, None]; ti = ti * (1 - du) + du * np.array([2.5, 1.42, .88]); k.add('wall', Qg, N, np.c_[np.tile(an * R4 / 2.4, H + 1), -Qg[:, 1] / 2.4], I, tint=ti)
    # ---------- the floor ----------
    s2 = np.concatenate([np.linspace(-15, LEN - 40, 520)[:-1], np.linspace(LEN - 40, LEN + 2.4, 118)]); q = st(s2); cu = np.linspace(-1, 1, 53); cu = np.sign(cu) * np.abs(cu) ** .9; W2 = q['w'] + .8; X = (q['x'][:, None] + q['sx'][:, None] * cu * W2[:, None]).ravel(); Z = (q['z'][:, None] + q['sz'][:, None] * cu * W2[:, None]).ravel(); Y = rock_floor(X, Z); Q2 = np.c_[X, Y, Z]; C2 = 52; a = np.arange(len(s2) - 1)[:, None] * (C2 + 1) + np.arange(C2); I = np.stack([a, a + 1, a + C2 + 2, a, a + C2 + 2, a + C2 + 1], -1).reshape(-1, 3); F = np.cross(Q2[I[:, 1]] - Q2[I[:, 0]], Q2[I[:, 2]] - Q2[I[:, 0]]); f = F[:, 1] < 0; I[f] = I[f][:, ::-1]; N = smooth_n(Q2, I)
    S2 = np.repeat(s2, C2 + 1); b1 = fb(Q2 * .12, 3, 71); b2 = fb(Q2 * .5, 3, 72); ti = np.array([.98, .95, .95]) * (1 + .28 * b1 + .15 * b2)[:, None]; du = np.clip(ss(52, 6, S2) * (.75 + .5 * b2) + .35 * ss(.1, .5, b1), 0, .95)[:, None]; ti = ti * (1 - du) + du * np.array([2.9, 1.75, 1.15]) * (1 + .1 * b2)[:, None]; pk = poolk(X, Z); rim = np.clip(ss(-.42, -.10, pk + .10 * b2) * (1 - ss(.10, .32, pk)) * (.72 + .6 * b2), 0, 1)[:, None]; ti = ti * (1 - rim) + rim * np.array([6.2, 6.1, 5.9]); wet = ss(.05, .3, pk)[:, None]; ti = ti * (1 - .55 * wet); k.add('ropy', Q2, N, np.c_[X / 3, Z / 3], I, tint=ti)
    # sand lies over it, and thins to nothing where the rock comes through
    gx, gz = np.meshgrid(np.arange(-13, 13.01, .30), np.arange(-13, 40.01, .30)); X, Z = gx.ravel() + 0., gz.ravel(); th = sand_thick(X, Z); ns, lat, ww = near(X, Z); Y = rock_floor(X, Z) + th; n1 = gx.shape[1]; a = np.arange(gx.shape[0] - 1)[:, None] * n1 + np.arange(n1 - 1); I = np.stack([a, a + n1 + 1, a + 1, a, a + n1, a + n1 + 1], -1).reshape(-1, 3); ok = (th > -.09) & (np.abs(lat) < ww + .6); I = I[ok[I].all(1)]; Q3 = np.c_[X, Y, Z]; N = smooth_n(Q3, I); b2 = fb(Q3 * .4, 3, 73); u, inv = np.unique(I, return_inverse=True); k.add('marsand', Q3[u], N[u], np.c_[X, Z][u] / 2, inv.reshape(-1, 3), tint=(np.array([1., .98, .96]) * (1 + .10 * b2)[:, None])[u])
    # ---------- breakdown ----------
    k.block = []; y_ = lambda x, z: float(floor(x, z))
    for _ in range(170):                                             # the way north is shut
        s0 = -2.6 - 12 * r.random() ** .8; q = st(s0); lat = rr(-1, 1) * float(q['w']) * .95; x, z = q['x'] + q['sx'] * lat, q['z'] + q['sz'] * lat; m = .35 + 2.1 * r.random() ** 2.6; block(k, V3(x, y_(x, z) + m * .14, z), m * r.uniform(.6, 1.25, 3), r, tint=RT(r, .35 * r.random()), q=2 if m > 1.2 else 1)
    for _ in range(44):                                              # and so is the way south
        s0 = LEN + rr(-3.6, 1.6); q = st(s0); W0 = float(q['w']) * math.sqrt(max(0, min(1, (LEN + 2.6 - s0) / 5.8))); lat = rr(-1, 1) * W0; x, z = q['x'] + q['sx'] * lat, q['z'] + q['sz'] * lat; m = .4 + 1.5 * r.random() ** 2; block(k, V3(x, y_(x, z) + m * .2 + max(0, s0 - LEN + 2) * r.random() * 1.2, z), m * r.uniform(.6, 1.25, 3), r, tint=RT(r), q=1)
    for _ in range(15):                                              # against the walls
        s0 = rr(9, LEN - 34); q = st(s0); sg = r.choice([-1, 1]); W0 = float(q['w'])
        for i in range(int(rr(9, 24))):
            a = rr(-2.6, 2.6); u = abs(a) / 2.6; lat = sg * (W0 * 1.0 - (1.9 * (1 - u) + .2) * r.random()); q = st(s0 + a); x, z = q['x'] + q['sx'] * lat, q['z'] + q['sz'] * lat; m = .22 + 1.15 * r.random() ** 2.4
            if poolk(np.array([x]), np.array([z]))[0] > -.2: continue
            block(k, V3(x, y_(x, z) + m * .12 + .8 * (1 - u) * r.random() * (abs(lat) / W0 > .85), z), m * r.uniform(.6, 1.25, 3), r, tint=RT(r, .3 * max(0, 1 - s0 / 50)), q=1 if m > .45 else 0)
    B = []
    for _ in range(400):                                             # boulders one has to walk round; none of them in the middle
        s0 = rr(12, LEN - 42); q = st(s0); lat = r.choice([-1, 1]) * rr(.36, .74) * float(q['w']); x, z = float(q['x'] + q['sx'] * lat), float(q['z'] + q['sz'] * lat); m = rr(1.0, 2.5)
        if len(B) > 17 or any(math.hypot(x - a, z - b) < 6 for a, b, _ in B) or poolk(np.array([x]), np.array([z]))[0] > -.55 - .4 * m / 2: continue
        block(k, V3(x, y_(x, z) + m * .20, z), m * np.array([r.uniform(.8, 1.2), r.uniform(.55, .85), r.uniform(.8, 1.2)]), r, R=rotm(rr(-.25, .25), rr(0, 6.28), rr(-.25, .25)), cuts=9, tint=RT(r, .25 * max(0, 1 - s0 / 50))); B.append((x, z, m * .56))
        for i in range(5): a = r.random() * 6.283; e = m * rr(.6, 1.0); m2 = rr(.12, .42); block(k, V3(x + math.cos(a) * e, y_(x + math.cos(a) * e, z + math.sin(a) * e) + m2 * .15, z + math.sin(a) * e), m2 * r.uniform(.6, 1.2, 3), r, tint=RT(r), cuts=4, q=0)
    for a, e, m in ((.5, 5.4, 1.9), (1.0, 4.7, 1.1), (2.5, 5.2, 2.3), (2.0, 5.9, 1.3), (3.6, 4.8, 1.6), (4.3, 5.1, 2.4), (5.4, 4.9, 1.5), (5.9, 5.8, 1.0), (0., 6.0, 1.3)):    # the pieces of the roof that made the hole, layered like it
        x, z = SKY[0] + math.cos(a) * e, SKY[2] + math.sin(a) * e; block(k, V3(x, y_(x, z) + m * .12, z), m * np.array([1.2, .52, .95]), r, R=rotm(rr(-.45, .45), rr(0, 6.28), rr(-.45, .45)), cuts=5, tint=RT(r, .45)); B.append((x, z, m * .52))
    for _ in range(620):                                             # rubble underfoot
        s0 = rr(-2, LEN - 3); q = st(s0); u = rr(-1, 1); lat = np.sign(u) * abs(u) ** .55 * float(q['w']) * .97; x, z = q['x'] + q['sx'] * lat, q['z'] + q['sz'] * lat; m = .05 + .30 * r.random() ** 4
        if poolk(np.array([x]), np.array([z]))[0] > .05: continue
        block(k, V3(x, y_(x, z) + m * .15, z), m * r.uniform(.7, 1.3, 3), r, tint=RT(r, .45 * max(0, 1 - s0 / 60)), cuts=2, q=0)
    k.block = B
    # ---------- lavacicles: glaze that dripped while the roof was still running, in rows along its ribs ----------
    T3 = cKDTree(np.c_[SI.ravel(), V.ravel()]); QA = P.reshape(-1, 3); NA = NI.reshape(-1, 3)
    for g in range(44):
        s0 = rr(6, LEN - 6); i0 = int(np.argmin(np.abs(s - s0))); j0 = rr(.30, .70) * C; dj = rr(-.6, .6)
        for i in range(int(rr(8, 22))):
            ii = min(len(s) - 1, i0 + i + int(rr(0, 2))); jj = int(np.clip(j0 + dj * i + r.normal(0, .8), 6, C - 6)); p = P[ii, jj]
            if math.hypot(p[0] - SKY[0], p[2] - SKY[2]) < R4 + 1.2: continue
            L1 = .10 + .85 * r.random() ** 3.2; w0 = .045 + L1 * .085; pr = [(w0 * (1 - t) ** .75 * (1 + .22 * math.sin(t * 9 + i)) + .012, -L1 * t) for t in np.linspace(0, 1, 4)]; k.lathe([(a * 1., b) for a, b in pr] + [(0, -L1 - .02)], 5, 'rock', p + [0, .10, 0], R=np.stack([V3(1, 0, 0), V3(0, 0, 1), V3(r.normal(0, .06), 1, r.normal(0, .06))], 1), cap=False, tint=np.array([.72, .68, .68]) * r.uniform(.8, 1.1))
    # ---------- the chamber: columns ----------
    for sg in (-1, 1):
        for a in np.arange(LEN - 35, LEN - 1.5, .92):
            for row in range(3):
                q = st(a + (row % 2) * .46); W0 = float(q['w']) * float(np.sqrt(np.clip((LEN + 2.6 - a) / 5.8, 0, 1))); lat = sg * (W0 * .985 - .35 - row * .84 + r.normal(0, .05)); n2 = float(vn(V3(a * .16, sg * 3., 0), 81)); top = (5.6 + 3.4 * n2 + 1.4 * math.sin(a * .5 + sg)) * (1, .62, .30)[row] * (.35 + .65 * ss(LEN - 35, LEN - 27, a)) + r.normal(0, .28)
                if top < .35 or W0 < 3: continue
                x, z = float(q['x'] + q['sx'] * lat), float(q['z'] + q['sz'] * lat); hexcol(k, (x, z), .52, -.4, max(.3, top) + float(rock_floor(np.array([x]), np.array([z]))[0]) * .3, r, lean=(r.normal(0, .012) - q['tx'] * 0, r.normal(0, .012)), tint=np.array([.95, .92, .92]) * r.uniform(.72, 1.12))
    # where it rests: a cluster of the same columns, broken off at the height of a table
    fy = y_(SHARD[0], SHARD[2])
    for i in range(-5, 6):
        for j in range(-5, 6):
            x = i * .47 + (j & 1) * .235; z = j * .407; e = math.hypot(x, z)
            if e > 2.05: continue
            t = 1.36 - .02 * r.random() if e < .42 else max(.05, 1.30 - .56 * e - .30 * r.random()); hexcol(k, (SHARD[0] + x, SHARD[2] + z), .265, fy - .3, fy + t, r, tint=np.array([.95, .90, .88]) * r.uniform(.72, 1.1), top=.05)
    for _ in range(16): a = r.random() * 6.283; e = rr(2.6, 6.5); x, z = SHARD[0] + math.cos(a) * e, SHARD[2] + math.sin(a) * e; L1 = rr(.5, 1.5); rad = .25; N = [unit(V3(math.cos(i * math.pi / 3), 0, math.sin(i * math.pi / 3))) for i in range(6)] + [V3(0, 1, 0), V3(0, -1, 0)]; block(k, V3(x, y_(x, z) + .17, z), (.5, L1, .5), r, R=yaw(r.random() * 6.28) @ rotm(0, 0, 1.5708 + r.normal(0, .06)) @ rotm(0, r.choice([0, .5236]), 0), planes=(N, [rad * r.uniform(.86, .95) for _ in range(6)] + [L1 / 2] * 2), bev=.035, tint=RT(r), q=1)
    k.panel((0, -4, 1), (1, 0, 0), (0, 0, -1), 'gear', 4, cast=False)                        # the packer wants one flat thing
    # ---------- she came this way first: a rope, a case, a line of marker lamps that stops ----------
    WH, OR, DK = (.20, .195, .185), (.62, .16, .02), (.03, .03, .032); a0 = 2.35; e = R4 - .35; rx, rz = SKY[0] + math.cos(a0) * e, SKY[2] + math.sin(a0) * e; gy = y_(rx, rz); k.tube([(rx + math.cos(a0) * 1.2, 17.2, rz + math.sin(a0) * 1.2), (rx + .1, 15.6, rz + .1), (rx, 11, rz), (rx + .05, 5, rz), (rx, gy + .5, rz), (rx + .25, gy + .05, rz + .3)], .013, 'gear', 6, 6, tint=OR); [k.tube([(rx + .35 + math.cos(t) * (.26 + .02 * i), gy + .03 + i * .022, rz + .55 + math.sin(t) * (.26 + .015 * i)) for t in np.linspace(i, i + 6.3, 12)], .013, 'gear', 5, 2, tint=OR) for i in range(4)]
    cx_, cz_ = 2.9, 7.4; gy = y_(cx_, cz_)
    with k.at((cx_, gy + .02, cz_), .5):
        k.box((0, .17, 0), (.86, .34, .52), 'gear', .02, tint=WH); k.box((0, .52, -.40), (.86, .06, .52), 'gear', .02, rx=1.92, tint=WH); k.box((0, .30, 0), (.78, .10, .44), 'gear', .01, tint=DK); [k.box((x, .17, .262), (.10, .09, .02), 'gear', .004, tint=DK) for x in (-.26, .26)]; k.box((0, .20, .263), (.22, .06, .012), 'gear', .003, tint=OR); [k.cyl((-.22 + i * .15, .30, -.05), (-.22 + i * .15, .42, -.05), .045, 'gear', 10, tint=(.5, .5, .48), bev=.006) for i in range(3)]
    for s0, off, lean, lit in ((9.5, -1.1, 0, 1), (21, 1.0, .05, 1), (33, -.9, -.06, 1), (45, 1.3, .04, 1), (57, -.8, .10, 1), (69, .6, 1.25, 1)):
        q = st(s0); x, z = float(q['x'] + q['sx'] * off), float(q['z'] + q['sz'] * off); gy = y_(x, z)
        with k.at((x, gy, z), r.random() * 6, 0, lean): [k.cyl((0, .22, 0), (math.cos(t) * .20, -.02, math.sin(t) * .20), .008, 'gear', 5, cap=False, tint=(.5, .5, .5)) for t in (0, 2.09, 4.19)]; k.cyl((0, .16, 0), (0, 1.02, 0), .012, 'gear', 8, tint=(.55, .55, .55)); k.cyl((0, 1.0, 0), (0, 1.06, 0), .035, 'gear', 12, tint=DK, bev=.006); k.cyl((0, 1.06, 0), (0, 1.19, 0), .028, 'led' if lit else 'gear', 12, bev=.008); k.cyl((0, 1.19, 0), (0, 1.215, 0), .036, 'gear', 12, tint=DK, bev=.006); k.box((0, .62, .016), (.09, .13, .004), 'gear', .001, tint=OR)
    # ---------- what lives in the brine: only its light, for the bake; the game draws the colonies ----------
    for x, z, R_ in POOLS: k.lathe([(R_ * 1.05, 0), (0, .001)], 20, 'bio', (x, .10, z), cap=False, tint=(1, 1, 1))
    k.bio = []
    for _ in range(26):
        s0 = rr(14, LEN - 16); i = int(np.argmin(np.abs(s - s0))); j = int(r.choice([rr(.05, .22), rr(.78, .95)]) * C); p, n = P[i, j], NI[i, j]; w0 = rr(.8, 1.7); k.bio.append([*np.round(p + n * .16, 3).tolist(), *np.round(n, 3).tolist(), round(w0 * 2, 2)]); B_ = basis(n); k.add('bio', [p + n * .16 + (B_[:, 0] * a + B_[:, 1] * b) * w0 * .7 for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [n] * 4, [[0, 0]] * 4, [[0, 1, 2], [0, 2, 3]], tint=(.6, .6, .6))
    return k
unit_rows = lambda a: a / np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9)
def extra(k):                                                       # for the game: ground heights on a grid, pools, blockers, colonies
    import base64; x0, z0, st_ = -28., -16., .4; nx, nz = 156, 466; X, Z = np.meshgrid(x0 + np.arange(nx) * st_, z0 + np.arange(nz) * st_); y = floor(X.ravel(), Z.ravel()); lo, hi = -.7, 3.1; b = (np.clip((y - lo) / (hi - lo), 0, 1) * 255 + .5).astype(np.uint8)
    return dict(ground=dict(x0=x0, z0=z0, st=st_, nx=nx, nz=nz, lo=lo, hi=hi, d=base64.b64encode(b.tobytes()).decode()), pools=[[round(v, 3) for v in p] for p in POOLS], block=[[round(v, 2) for v in b] for b in k.block], bio=k.bio, sun=[round(float(v), 4) for v in SUND], hole=R4)
SMOOTH = 3
MATS = dict(gear=dict(color=(1, 1, 1), rough=.55), led=dict(emit=90, show=5, color=(1, .80, .56)), wall=dict(tex='basalt', big=1, two=1, rmin=.44), rock=dict(tex='basalt', rmin=.80), ropy=dict(tex='ropy'), marsand=dict(tex='marsand'), bio=dict(emit=1.0, show=0, color=(.12, .85, .62), ghost=1))
SUNC = np.array([1., .80, .60]) * 9.0
GROUPS = dict(main=dict(world=True, sun=True, emit=dict(led=1.0)), fire=dict(), tube=dict(emit=dict(bio=1.0)))
EYE = (SHARD[0], 2.2, SHARD[2] - 6); BOX = (SHARD[0] - 18, 0, SHARD[2] - 20, SHARD[0] + 18, 14, SHARD[2] + 18); CAP = 4.
def sky(d):                                                         # the afternoon over Jezero: butterscotch, paler towards the sun
    y = np.clip(d[..., 1:2], 0, 1); c = np.array([.86, .60, .38]) * (1 - y ** .6) + np.array([.60, .40, .27]) * y ** .6; s = np.clip(d @ SUND, 0, 1)[..., None]; return np.where(d[..., 1:2] > 0, c + np.array([1., .86, .70]) * (s ** 12 * .5 + s ** 200 * 2), 0) * 2.3
def stand(S): return {S.light('POINT', SHARD + [0, float(floor(SHARD[0], SHARD[2])) + 2.0, 0], 1500, (1, .42, .10), .22): 'fire'}
