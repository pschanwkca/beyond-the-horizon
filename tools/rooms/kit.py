# Geometry for the built rooms, in game coordinates (x, y up, z), metres. Everything is plain arrays: a part is a material plus vertices,
# normals, uv and indices, and is lit either per vertex ('v') or through a light map ('l', flat panels only).
import numpy as np, math
V3 = lambda *a: np.array(a, float)
def unit(v): v = np.asarray(v, float); return v / max(np.linalg.norm(v), 1e-12)
def rotm(rx=0, ry=0, rz=0):                                      # three.js 'XYZ' order: v' = Rx Ry Rz v
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    return np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
def yaw(a): return rotm(0, a, 0)
def basis(d, up=(0, 1, 0)):                                       # rows to columns: x, y, d
    d = unit(d); u = np.asarray(up, float); u = u if abs(d @ unit(u)) < .98 else V3(1, 0, 0); x = unit(np.cross(u, d)); return np.stack([x, np.cross(d, x), d], 1)
class Kit:
    def __init__(s, tiles): s.parts = []; s.tile = tiles; s.stack = [(np.eye(3), np.zeros(3), 1.)]; s.solid = []; s.r = np.random.default_rng(3385)
    # a moving frame: with k.at((x, y, z), yaw): ...
    def at(s, p=(0, 0, 0), ry=0, rx=0, rz=0, R=None, sc=1.):
        class C:
            def __enter__(c): A, t, q = s.stack[-1]; B = rotm(rx, ry, rz) if R is None else R; s.stack.append((A @ B, A @ (np.asarray(p, float) * q) + t, q * sc)); return s
            def __exit__(c, *a): s.stack.pop()
        return C()
    def add(s, mat, P, N, U, I, kind='v', L=None, dens=0, wear=None, tint=None, cast=True):
        A, t, q = s.stack[-1]; P = np.asarray(P, float) * q @ A.T + t; N = np.asarray(N, float) @ A.T; N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); n = len(P)
        s.parts.append(dict(m=mat, P=P, N=N, U=np.asarray(U, float), I=np.asarray(I, np.int64).reshape(-1, 3), kind=kind, L=L, dens=dens, W=np.zeros(n) if wear is None else np.asarray(wear, float), T=np.ones((n, 3)) * (1 if tint is None else np.asarray(tint, float)), cast=cast)); return s.parts[-1]
    def boxuv(s, P, N, mat, o=None):                              # uv by the face each normal looks out of, in metres over the tile size
        t = s.tile.get(mat, 1.); a = np.abs(N).argmax(1); u = np.where(a == 0, P[:, 2], P[:, 0]); v = np.where(a == 1, P[:, 2], P[:, 1]); o = (0, 0) if o is None else o; return np.stack([u / t + o[0], -v / t + o[1]], 1)
    # a box with rounded edges: 24 corners shared by the bevel strips, so the light runs round the edge
    def box(s, c, d, mat, b=.008, ry=0, rx=0, rz=0, R=None, tint=None, uvr=True, faces='xXyYzZ', cast=True, uv90=False):
        c = np.asarray(c, float); h = np.asarray(d, float) / 2; b = min(b, h.min() * .49); P = []; N = []; Q = []; idx = {}
        for ax in range(3):
            for sg in (-1, 1):
                for i in (-1, 1):
                    for j in (-1, 1):
                        p = np.zeros(3); n = np.zeros(3); p[ax] = sg * h[ax]; n[ax] = sg; a1, a2 = (ax + 1) % 3, (ax + 2) % 3; p[a1] = i * (h[a1] - b); p[a2] = j * (h[a2] - b); k = [0, 0, 0]; k[ax] = sg; k[a1] = i; k[a2] = j; idx[(ax, tuple(k))] = len(P); P.append(p); N.append(n)
        P = np.array(P); N = np.array(N); T = []
        def quad(a, b2, c2, d2):
            n = np.cross(P[b2] - P[a], P[c2] - P[a]); m = N[a] + N[b2] + N[c2] + N[d2]
            T.extend([(a, b2, c2), (a, c2, d2)] if n @ m > 0 else [(a, c2, b2), (a, d2, c2)])
        for ax in range(3):
            for sg in (-1, 1):
                nm = 'xyz'[ax] if sg < 0 else 'XYZ'[ax]; a1, a2 = (ax + 1) % 3, (ax + 2) % 3; k = lambda i, j: tuple(np.eye(3, dtype=int)[ax] * sg + np.eye(3, dtype=int)[a1] * i + np.eye(3, dtype=int)[a2] * j)
                if nm in faces: quad(*[idx[(ax, k(i, j))] for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        if b > 1e-5:
            for a0 in range(3):                                    # strips along axis a0 between the other two
                a1, a2 = (a0 + 1) % 3, (a0 + 2) % 3
                for i in (-1, 1):
                    for j in (-1, 1):
                        if ('xyz'[a1] if i < 0 else 'XYZ'[a1]) not in faces or ('xyz'[a2] if j < 0 else 'XYZ'[a2]) not in faces: continue
                        k = lambda e: tuple(np.eye(3, dtype=int)[a0] * e + np.eye(3, dtype=int)[a1] * i + np.eye(3, dtype=int)[a2] * j); quad(idx[(a1, k(-1))], idx[(a1, k(1))], idx[(a2, k(1))], idx[(a2, k(-1))])
            if len(faces) == 6:
                for i in (-1, 1):
                    for j in (-1, 1):
                        for l in (-1, 1): a, b2, c2 = [idx[(x, (i, j, l))] for x in range(3)]; n = np.cross(P[b2] - P[a], P[c2] - P[a]); T.append((a, b2, c2) if n @ V3(i, j, l) > 0 else (a, c2, b2))
        o = s.r.random(2) if uvr else (0, 0); U = s.boxuv(P + (0 if uvr else c), N, mat, o); U = U[:, ::-1] if uv90 else U; M = rotm(rx, ry, rz) if R is None else R; return s.add(mat, P @ M.T + c, N @ M.T, U, T, tint=tint, wear=None, cast=cast)
    def boxc(s, x0, y0, z0, x1, y1, z1, mat, b=.008, **k): return s.box(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), mat, b, **k)
    # any closed outline (list of (x, y, nx, ny), clockwise seen along the run) swept from a to b
    def sweep(s, outline, a, b, mat, up=(0, 1, 0), seg=None, cap=True, tint=None, step=1.0, roll=0, cast=True):
        a, b = np.asarray(a, float), np.asarray(b, float); L = np.linalg.norm(b - a); B = basis(b - a, up); B = B @ rotm(0, 0, roll) if roll else B; n = seg or max(1, int(round(L / step))); o = np.asarray(outline, float); m = len(o); per = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(o[:, :2], axis=0, append=o[:1, :2]), axis=1))]); t = s.tile.get(mat, 1.); off = s.r.random(2)
        P = []; N = []; U = []; T = []
        for i in range(n + 1): z = L * i / n; P.append(np.c_[o[:, :2], np.full(m, z)]); N.append(np.c_[o[:, 2:4], np.zeros(m)]); U.append(np.c_[per[:-1] / t + off[0], np.full(m, z / t) + off[1]])
        for i in range(n):
            for j in range(m):
                q = (j + 1) % m; p0, p1 = o[j, :2], o[q, :2]
                if np.hypot(*(p1 - p0)) < 1e-6: continue
                A, C, D, E = i * m + j, i * m + q, (i + 1) * m + q, (i + 1) * m + j; T += [(A, C, D), (A, D, E)]
        P = np.concatenate(P); N = np.concatenate(N); U = np.concatenate(U); T = np.array(T); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); f = (g * N[T].mean(1)).sum(1) < 0; T[f] = T[f][:, ::-1]
        if cap:
            from_ = len(P); c2 = o[:, :2]; tri = earclip(c2)
            for z, nz in ((0, -1), (L, 1)): k = len(P); P = np.r_[P, np.c_[c2, np.full(m, z)]]; N = np.r_[N, np.tile([0, 0, nz], (m, 1))]; U = np.r_[U, c2 / t]; q = tri + k; g = np.cross(P[q[:, 1]] - P[q[:, 0]], P[q[:, 2]] - P[q[:, 0]])[:, 2] * nz < 0; q[g] = q[g][:, ::-1]; T = np.r_[T, q]
        return s.add(mat, P @ B.T + a, N @ B.T, U, T, tint=tint, cast=cast)
    def bar(s, a, b, w, h, mat, bev=.004, **k): return s.sweep(rrect(w, h, bev), a, b, mat, **k)
    def cyl(s, a, b, r, mat, seg=12, r1=None, cap=True, tint=None, rings=None, bev=0, cast=True, open_=False):
        a, b = np.asarray(a, float), np.asarray(b, float); L = np.linalg.norm(b - a); r1 = r if r1 is None else r1; pr = [(r - bev, 0), (r, bev), (r1, L - bev), (r1 - bev, L)] if bev else [(r, 0), (r1, L)]
        if rings: pr = [(r + (r1 - r) * i / rings, L * i / rings) for i in range(rings + 1)]
        return s.lathe(pr, seg, mat, a, basis(b - a), cap=cap and not open_, tint=tint, cast=cast)
    def lathe(s, prof, seg, mat, o=(0, 0, 0), R=None, cap=True, tint=None, sharp=.7, arc=2 * math.pi, uvs=None, cast=True):   # profile (radius, height) turned round z of R (default: up)
        R = np.stack([V3(0, 0, 1), V3(1, 0, 0), V3(0, 1, 0)], 1) if R is None else R; p = np.asarray(prof, float); t = s.tile.get(mat, 1.) if uvs is None else uvs; d = np.diff(p, axis=0); nn = np.stack([d[:, 1], -d[:, 0]], 1); nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); rows = []; nr = []; v = 0; vs = []; sr = []
        for i in range(len(d)):                                    # split the profile where it turns sharply, share where it curves
            if i and nn[i] @ nn[i - 1] > sharp: nr[-1] = unit(nn[i] + nn[i - 1])
            else: rows.append(p[i]); nr.append(nn[i]); vs.append(v)
            a = len(rows) - 1; v += np.linalg.norm(d[i]); rows.append(p[i + 1]); nr.append(nn[i]); vs.append(v); sr.append((a, a + 1))
        an = np.linspace(0, arc, seg + 1); c, q = np.cos(an), np.sin(an); P = []; N = []; U = []; T = []; rm = max(p[:, 0].max(), 1e-3); off = s.r.random(2)
        for (r, z), (nx, nz), w in zip(rows, nr, vs): P.append(np.c_[c * r, q * r, np.full(seg + 1, z)]); N.append(np.c_[c * nx, q * nx, np.full(seg + 1, nz)]); U.append(np.c_[an * rm / t + off[0], np.full(seg + 1, w / t) + off[1]])
        for a, b in sr:
            a, b = a * (seg + 1), b * (seg + 1)
            for j in range(seg): T += [(a + j, a + j + 1, b + j + 1), (a + j, b + j + 1, b + j)]
        P = np.concatenate(P); N = np.concatenate(N); U = np.concatenate(U); T = np.array(T); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); ar = np.linalg.norm(g, axis=1); f = (g * N[T].mean(1)).sum(1) < 0; T[f] = T[f][:, ::-1]; T = T[ar > 1e-10]
        if cap and arc > 6.28:
            for (r, z), sg in ((p[0], -1), (p[-1], 1)):
                if r < 1e-4: continue
                sg = sg * np.sign(p[-1, 1] - p[0, 1] or 1); m = len(P); P = np.r_[P, np.c_[c[:-1] * r, q[:-1] * r, np.full(seg, z)]]; N = np.r_[N, np.tile([0, 0, sg], (seg, 1))]; U = np.r_[U, np.c_[c[:-1] * r, q[:-1] * r] / t]; F = [(m, m + i, m + i + 1) if sg > 0 else (m, m + i + 1, m + i) for i in range(1, seg - 1)]; T = np.r_[T, F]
        return s.add(mat, P @ R.T + np.asarray(o, float), N @ R.T, U, T, tint=tint, cast=cast)
    def tube(s, pts, r, mat, seg=6, sub=4, tint=None, cap=False, closed=False, cast=True):          # a hose or a cable through the points
        p = catmull(np.asarray(pts, float), sub) if sub > 1 else np.asarray(pts, float); d = np.gradient(p, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); t = s.tile.get(mat, 1.); x = basis(d[0])[:, 0]; an = np.linspace(0, 2 * math.pi, seg + 1); P = []; N = []; U = []; T = []; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
        for i in range(len(p)): x = unit(x - d[i] * (x @ d[i])); y = np.cross(d[i], x); n = np.outer(np.cos(an), x) + np.outer(np.sin(an), y); P.append(p[i] + n * r); N.append(n); U.append(np.c_[an / 6.283 * max(1, round(6.283 * r / t)) if 6.283 * r > t else an * r / t, np.full(seg + 1, L[i] / t)])
        for i in range(len(p) - 1):
            for j in range(seg): a = i * (seg + 1) + j; b = a + seg + 1; T += [(a, a + 1, b + 1), (a, b + 1, b)]
        P = np.concatenate(P); N = np.concatenate(N); T = np.array(T); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); f = (g * N[T].mean(1)).sum(1) < 0; T[f] = T[f][:, ::-1]; return s.add(mat, P, N, np.concatenate(U), T, tint=tint, cast=cast)
    # flat panels with their own piece of the light map. o: corner, u and v: edge vectors; hole(x, y) in metres along u and v
    def panel(s, o, u, v, mat, dens=12, cell=None, hole=None, uvo=(0, 0), uv90=False, tint=None, flip=False, bend=None, cast=True):
        o, u, v = [np.asarray(a, float) for a in (o, u, v)]; lu, lv = np.linalg.norm(u), np.linalg.norm(v); n = unit(np.cross(u, v)) * (-1 if flip else 1); nx, ny = (max(1, round(lu / cell)), max(1, round(lv / cell))) if cell else (1, 1); t = s.tile.get(mat, 1.); gx, gy = np.meshgrid(np.linspace(0, lu, nx + 1), np.linspace(0, lv, ny + 1)); gx, gy = gx.ravel(), gy.ravel()
        P = o + np.outer(gx, unit(u)) + np.outer(gy, unit(v)); N = np.tile(n, (len(P), 1)); U = np.c_[gx / t + uvo[0], -gy / t + uvo[1]]; U = U[:, ::-1] if uv90 else U; T = []
        for j in range(ny):
            for i in range(nx):
                if hole is not None and hole((i + .5) * lu / nx, (j + .5) * lv / ny): continue
                a = j * (nx + 1) + i; b = a + nx + 1; T += [(a, a + 1, b + 1), (a, b + 1, b)] if not flip else [(a, b + 1, a + 1), (a, b, b + 1)]
        return s.add(mat, P, N, U, T, 'l', np.c_[gx, gy], dens, tint=tint, cast=cast)
    def mesh(s, mat, P, N, U, I, **k): return s.add(mat, P, N, U, I, **k)
    def grid(s, fn, nu, nv, mat, uv=None, two=False, tint=None):                                       # a bent sheet: fn(u, v) -> point, u and v in 0..1
        u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1)); P = np.array([fn(a, b) for a, b in zip(u.ravel(), v.ravel())]); T = [];
        for j in range(nv):
            for i in range(nu): a = j * (nu + 1) + i; b = a + nu + 1; T += [(a, a + 1, b + 1), (a, b + 1, b)]
        T = np.array(T); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P); [np.add.at(N, T[:, k], g) for k in range(3)]; t = s.tile.get(mat, 1.); G = P.reshape(nv + 1, nu + 1, 3); lu = np.linalg.norm(np.diff(G, axis=1), axis=2).sum(1).mean(); lv = np.linalg.norm(np.diff(G, axis=0), axis=2).sum(0).mean(); U = np.c_[u.ravel() * lu / t, v.ravel() * lv / t] if uv is None else np.array([uv(a, b) for a, b in zip(u.ravel(), v.ravel())]); p = s.add(mat, P, N, U, T, tint=tint)
        if two: s.add(mat, P - N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9) * .003, -N, U, T[:, ::-1], tint=tint)
        return p
    def solidbox(s, x0, y0, z0, x1, y1, z1, tag=''):
        A, t, q = s.stack[-1]; c = np.array([[x, y, z] for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], float) * q @ A.T + t; s.solid.append([*np.round(c.min(0), 2).tolist(), *np.round(c.max(0), 2).tolist()])
def rrect(w, h, b):
    w, h = w / 2, h / 2; b = min(b, w * .49, h * .49); return [(-w + b, h, 0, 1), (w - b, h, 0, 1), (w, h - b, 1, 0), (w, -h + b, 1, 0), (w - b, -h, 0, -1), (-w + b, -h, 0, -1), (-w, -h + b, -1, 0), (-w, h - b, -1, 0)]
def ibeam(d, w, tf=.018, tw=.012):                                 # depth, flange width: hard edges, normals per face
    D, W, t = d / 2, w / 2, tw / 2; pts = [(-W, D), (W, D), (W, D - tf), (t, D - tf), (t, -D + tf), (W, -D + tf), (W, -D), (-W, -D), (-W, -D + tf), (-t, -D + tf), (-t, D - tf), (-W, D - tf)]; o = []
    for i in range(12): a, b = pts[i], pts[(i + 1) % 12]; dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy); n = (dy / l * -1, dx / l) if False else (-(-dy) / l * -1, 0) if False else (dy / l, -dx / l); n = (-n[0], -n[1]); o += [(*a, *n), (*b, *n)]
    return o
def channel(d, w, t=.008): 
    D, W = d / 2, w / 2; pts = [(-W, D), (W, D), (W, D - t), (-W + t, D - t), (-W + t, -D + t), (W, -D + t), (W, -D), (-W, -D)]; o = []
    for i in range(8): a, b = pts[i], pts[(i + 1) % 8]; dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy); o += [(*a, -dy / l, dx / l), (*b, -dy / l, dx / l)]
    return o
def earclip(p):
    p = np.asarray(p, float); n = len(p); keep = [i for i in range(n) if np.hypot(*(p[i] - p[i - 1])) > 1e-7]; idx = keep; ar = sum(p[idx[i - 1]][0] * p[idx[i]][1] - p[idx[i]][0] * p[idx[i - 1]][1] for i in range(len(idx))); sg = 1 if ar > 0 else -1; T = []; g = 0
    cr = lambda a, b, c: ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * sg
    while len(idx) > 3 and g < 500:
        g += 1
        for i in range(len(idx)):
            a, b, c = idx[i - 1], idx[i], idx[(i + 1) % len(idx)]
            if cr(p[a], p[b], p[c]) <= 1e-12: continue
            if any(cr(p[a], p[b], p[q]) > 0 and cr(p[b], p[c], p[q]) > 0 and cr(p[c], p[a], p[q]) > 0 for q in idx if q not in (a, b, c)): continue
            T.append((a, b, c)); idx = idx[:i] + idx[i + 1:]; break
        else: break
    T.append(tuple(idx[:3])) if len(idx) >= 3 else None; return np.array(T, np.int64)
def catmull(p, sub):
    q = np.r_[2 * p[:1] - p[1:2], p, 2 * p[-1:] - p[-2:-1]]; o = []
    for i in range(1, len(q) - 2):
        for k in range(sub): t = k / sub; a, b, c, d = q[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
    return np.array(o + [p[-1]])
def sag(a, b, drop, n=8): a, b = np.asarray(a, float), np.asarray(b, float); t = np.linspace(0, 1, n)[:, None]; p = a + (b - a) * t; p[:, 1] -= 4 * drop * (t * (1 - t))[:, 0]; return p

def letters(k, text, p, ry, h, mat, tint, font='/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc', sp=1.0, cell=.6):   # flat painted letters, h metres high, centred on p, facing +z of the frame
    import bpy
    c = bpy.data.curves.new('t', 'FONT'); c.body = text; c.font = bpy.data.fonts.load(font, check_existing=True); c.size = h; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.space_character = sp; c.resolution_u = 3; o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); m = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); m.calc_loop_triangles(); P = np.array([v.co[:] for v in m.vertices]); T = np.array([t.vertices[:] for t in m.loop_triangles]); bpy.data.objects.remove(o)
    P[:, 2] = 0; g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])[:, 2]; T[g < 0] = T[g < 0][:, ::-1]
    with k.at(p, ry): return k.add(mat, P, np.tile([0, 0, 1.], (len(P), 1)), P[:, :2] / k.tile.get(mat, 1.), T, tint=tint, cast=False)
