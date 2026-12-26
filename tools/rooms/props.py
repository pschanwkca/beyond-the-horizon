# Models from simp.mjs: load, give them normals again, put them on the Kit.
import json, numpy as np, os
from kit import rotm
def crease(P, I, deg=38):                                         # smooth where the surface bends gently, hard where it does not
    g = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); a = np.linalg.norm(g, axis=1); ok = a > 1e-14; I, g, a = I[ok], g[ok], a[ok]; u = g / a[:, None]; F = np.repeat(np.arange(len(I)), 3); V = I.ravel(); o = np.argsort(V, kind='stable'); st = np.searchsorted(V[o], np.arange(len(P) + 1)); c = np.cos(np.radians(deg)); N = np.zeros((len(V), 3))
    for v in range(len(P)):
        k = o[st[v]:st[v + 1]]
        if len(k): f = F[k]; w = (u[f] @ u[f].T > c) @ g[f]; N[k] = w
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); q = np.c_[V, np.round(N * 60)].astype(np.int64); _, first, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); return V[first], N[first], np.asarray(inv).reshape(-1, 3)
class Prop:
    def __init__(s, path, deg=38, keep=False):
        J = json.load(open(path)); b = open(path[:-4] + 'bin', 'rb').read(); s.parts = []; s.lo, s.hi = np.array(J['lo']), np.array(J['hi'])
        for p in J['parts']:
            f = lambda k, n, t: np.frombuffer(b, t, n, p[k]); P = f('P', p['v'] * 3, np.float32).reshape(-1, 3).astype(float); U = f('U', p['v'] * 2, np.float32).reshape(-1, 2).astype(float); I = f('I', p['i'], np.uint32).reshape(-1, 3).astype(np.int64); N = f('N', p['v'] * 3, np.float32).reshape(-1, 3).astype(float)
            if not keep: v, N, I = crease(P, I, deg); P, U = P[v], U[v]
            s.parts.append(dict(name=p['name'], color=p['color'], tex=p['tex'], P=P, N=N, U=U, I=I))
    def tris(s): return sum(len(p['I']) for p in s.parts)
    # size: metres for the longest side (or a (axis, metres) pair); look: name -> (material, tint, uv function) or None to leave the part out
    def put(s, k, at, size, look, ry=0, rx=0, rz=0, stand=True, pre=None, tint=1.):
        c = (s.lo + s.hi) / 2; e = s.hi - s.lo; q = size[1] / e[size[0]] if isinstance(size, tuple) else size / e.max(); A = np.eye(3) if pre is None else pre; c2 = np.array([[x, y, z] for x in (s.lo[0], s.hi[0]) for y in (s.lo[1], s.hi[1]) for z in (s.lo[2], s.hi[2])]); c2 = (c2 - c) @ A.T * q; dy = -c2[:, 1].min() if stand else 0
        with k.at(at, ry, rx, rz):
            for p in s.parts:
                L = look(p['name']) if callable(look) else look.get(p['name'], look.get('*'))
                if not L: continue
                m, t, uv = (*L, None, None)[:3]; t = np.array(p['color'][:3]) if t is None else np.asarray(t, float); P = (p['P'] - c) @ A.T * q; P[:, 1] += dy; U = uv(p['U']) if uv else P[:, [0, 1]] + P[:, [2, 2]] * .7; k.add(m, P, p['N'] @ A.T, U, p['I'], tint=t * tint)
        return e * q
def cell(x, y, w, h, n=1.): return lambda U: np.c_[(x + np.mod(U[:, 0], 1.0000001) * w) / n, (y + np.mod(U[:, 1], 1.0000001) * h) / n]
