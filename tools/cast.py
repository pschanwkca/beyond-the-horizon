# The two people of the story, from the Microsoft Rocketbox avatar library (MIT licence): photographed skin, hair and cloth, a face with 175 shapes.
#   python3 cast.py <npz dir (cast_read.py)> <Rocketbox Assets/Avatars> <game dir>
# Everything is laid on the game's own joints: fifteen that the motion moves (hips, chest, head, arms, legs) and small ones that follow them
# (two in the back, neck, collar bones, fingers, toes, eyes).
import numpy as np, json, sys, os, zlib, cv2, struct, math
from PIL import Image
SRC, AV, OUT = (sys.argv + ['', '', ''])[1:4]; nrm = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9); SS = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def frame(o, d): y = -nrm(np.array(d, float)); x = np.array([1., 0, 0]); x = nrm(x - y * (x @ y)); m = np.eye(4); m[:3, 0] = x; m[:3, 1] = y; m[:3, 2] = np.cross(x, y); m[:3, 3] = o; return m      # -y runs along the limb, x stays sideways
def at(o): m = np.eye(4); m[:3, 3] = o; return m
def rd(p): a = np.array(Image.open(p)).astype(np.float32) / 255; return a[..., [2, 1, 0, 3][:a.shape[2]]]                       # colours the way OpenCV keeps them: blue first
VIS = ['PP', 'FF', 'TH', 'DD', 'KK', 'CH', 'SS', 'nn', 'RR', 'aa', 'E', 'I', 'O', 'U']
FACE = dict(blinkL='AK_09_EyeBlinkLeft', blinkR='AK_10_EyeBlinkRight', squint=['AK_19_EyeSquintLeft', 'AK_20_EyeSquintRight'], wide=['AK_21_EyeWideLeft', 'AK_22_EyeWideRight'], lidDown=['AK_11_EyeLookDownLeft', 'AK_12_EyeLookDownRight'], lidUp=['AK_17_EyeLookUpLeft', 'AK_18_EyeLookUpRight'],
            browDown=['AK_01_BrowDownLeft', 'AK_02_BrowDownRight'], browIn='AK_03_BrowInnerUp', browOut=['AK_04_BrowOuterUpLeft', 'AK_05_BrowOuterUpRight'], cheek=['AK_07_CheekSquintLeft', 'AK_08_CheekSquintRight'], sneer=['AK_50_NoseSneerLeft', 'AK_51_NoseSneerRight'],
            smile=['AK_44_MouthSmileLeft', 'AK_45_MouthSmileRight'], frown=['AK_30_MouthFrownLeft', 'AK_31_MouthFrownRight'], press=['AK_36_MouthPressLeft', 'AK_37_MouthPressRight'], pucker='AK_38_MouthPucker', jaw='AK_25_JawOpen', shrug='AK_43_MouthShrugUpper')
class Blob:
    def __init__(s): s.b = bytearray()
    def put(s, a):
        while len(s.b) % 4: s.b += b'\0'
        o = len(s.b); s.b += a.tobytes(); return o
class Av:
    def __init__(s, name, tex, scale=1.):
        d = np.load(f'{SRC}/{name}.npz'); s.V = d['V'] * scale; s.T, s.L, s.uv, s.cn, s.W, s.S = d['T'], d['L'], d['uv'], d['cn'], d['W'], d['S'] * scale; s.G = list(d['G']); s.sn = list(d['sn']); M = [m.split('_')[1] for m in d['mats']]; s.mat = np.array(M)[d['mat']]; s.J = {k: (np.array(v[0]) * scale, v[1]) for k, v in json.loads(str(d['J'])).items()}; s.R = {k: np.array(v) for k, v in json.loads(str(d['R'])).items()}; s.tex = f'{AV}/{tex}'
    def shape(s, n): return sum(s.S[s.sn.index(k)] for k in ([n] if isinstance(n, str) else n))
    def comps(s, sel):                                   # connected pieces of the chosen triangles
        par = np.arange(len(s.V))
        def f(a):
            while par[a] != a: par[a] = par[par[a]]; a = par[a]
            return a
        for t in s.T[sel]:
            for b in t[1:]: ra, rb = f(t[0]), f(b); par[ra] = rb
        return np.array([f(t[0]) for t in s.T[sel]])

def smoother(a, what=('head',), lim=55.):
    # skin has no creases where two pieces of a model meet: one normal for every corner that shares a point, unless the edge is meant
    sel = np.isin(a.mat, what); T = a.T[sel]; P = np.round(a.V, 5); _, w = np.unique(P, axis=0, return_inverse=True); w = w.ravel(); e1, e2 = a.V[T[:, 1]] - a.V[T[:, 0]], a.V[T[:, 2]] - a.V[T[:, 0]]; fn = np.cross(e1, e2); n = np.zeros((w.max() + 1, 3))
    for i in range(3): p, q, r = a.V[T[:, i]], a.V[T[:, (i + 1) % 3]], a.V[T[:, (i + 2) % 3]]; ang = np.arccos(np.clip((nrm(q - p) * nrm(r - p)).sum(1), -1, 1)); np.add.at(n, w[T[:, i]], nrm(fn) * ang[:, None])
    n = nrm(n)[w[T]]; L = a.L[sel]; c = a.cn[L]; ok = (c * n).sum(-1) > math.cos(math.radians(lim)); c[ok] = n[ok]; a.cn[L] = c; print('smoothed', int(ok.sum()), 'of', ok.size)
def rounder(a, k=.72):
    # every triangle becomes four; the new corners are pushed out to where the normals say the skin really is, so shoulders, heads and noses lose their edges
    fn = np.cross(a.V[a.T[:, 1]] - a.V[a.T[:, 0]], a.V[a.T[:, 2]] - a.V[a.T[:, 0]]); n = np.zeros_like(a.V); [np.add.at(n, a.T[:, i], fn) for i in range(3)]; n = nrm(n); E = np.sort(np.concatenate([a.T[:, [0, 1]], a.T[:, [1, 2]], a.T[:, [2, 0]]]), 1); u, inv = np.unique(E, axis=0, return_inverse=True); inv = inv.ravel(); m = len(a.T); N0 = len(a.V)
    i, j = u.T; p = (a.V[i] + a.V[j]) / 2; pr = lambda q: p - ((p - a.V[q]) * n[q]).sum(1, keepdims=True) * n[q]; mid = p * (1 - k) + (pr(i) + pr(j)) / 2 * k; e = [inv[:m] + N0, inv[m:2 * m] + N0, inv[2 * m:] + N0]; A, B, C = a.T.T; T = np.concatenate([np.c_[A, e[0], e[2]], np.c_[e[0], B, e[1]], np.c_[e[2], e[1], C], np.c_[e[0], e[1], e[2]]])
    uv = a.uv[a.L]; cn = a.cn[a.L]; mu = [(uv[:, x] + uv[:, y]) / 2 for x, y in ((0, 1), (1, 2), (2, 0))]; mn = [nrm(cn[:, x] + cn[:, y]) for x, y in ((0, 1), (1, 2), (2, 0))]; f = lambda o, q: np.concatenate([np.stack([o[:, 0], q[0], q[2]], 1), np.stack([q[0], o[:, 1], q[1]], 1), np.stack([q[2], q[1], o[:, 2]], 1), np.stack([q[0], q[1], q[2]], 1)]).reshape(-1, o.shape[2])
    a.uv, a.cn = f(uv, mu), f(cn, mn); a.L = np.arange(len(T) * 3).reshape(-1, 3); a.T = T; a.V = np.r_[a.V, mid]; a.W = np.r_[a.W, (a.W[i] + a.W[j]) / 2]; a.mat = np.tile(a.mat, 4); a.S = np.concatenate([a.S, (a.S[:, i] + a.S[:, j]) / 2], 1) if a.S.size else a.S
def skeleton(a, pivots=(1.035, 1.17, 1.315)):
    # joints of the game's rig at the places this body has them, and the followers, each with its rest place in the frame of its parent
    j = lambda n: a.J[n][0]; hd, nk = j('Head'), j('Neck'); B = {}; P = {}; B['hips'] = at([0, .95, 0]); B['top'] = at([0, .95, 0]); B['headJ'] = at([0, hd[1], hd[2]]); fit = dict(neck=[0, float(hd[1] - .95), float(hd[2])])
    for s, c in ((1, 'L'), (-1, 'R')):
        Sh, El, Wr, Kn, An = j(c + ' UpperArm'), j(c + ' Forearm'), j(c + ' Hand'), j(c + ' Calf'), j(c + ' Foot'); A0 = np.array([An[0], .05, An[2]]); Hp = np.array([Kn[0] * .98, .95, 0.])
        B['up' + c] = frame(Sh, El - Sh); B['fo' + c] = frame(El, Wr - El); B['hand' + c] = frame(Wr, Wr - El); B['th' + c] = frame(Hp, Kn - Hp); B['sh' + c] = frame(Kn, A0 - Kn); B['an' + c] = at(A0)
        fit['sh'] = [float(abs(Sh[0])), float(Sh[1] - .95), float(Sh[2])]; fit['up'] = float(np.linalg.norm(El - Sh)); fit['fo'] = float(np.linalg.norm(Wr - El))
    order = ['hips', 'top', 'headJ', 'upL', 'foL', 'handL', 'upR', 'foR', 'handR', 'thL', 'shL', 'anL', 'thR', 'shR', 'anR']; ex = []
    def add(n, p, M): B[n] = M; P[n] = p; ex.append(n); order.append(n)
    add('sp1', 'hips', at([0, pivots[0], -.01])); add('sp2', 'sp1', at([0, pivots[1], -.02])); fit['spine'] = [float(p - .95) for p in pivots]
    add('neckM', 'top', at(nk))
    for c in 'LR': add('clav' + c, 'top', at(j(c + ' Clavicle')))
    for c in 'LR': add('eye' + c, 'headJ', at(j(c + 'Eye')))
    for c in 'LR': add('toe' + c, 'an' + c, at(j(c + ' Toe0') + np.array([0, .012, -.012])))
    for c, s in (('L', 1), ('R', -1)):
        ix, pk, mid, wr = j(c + ' Finger1'), j(c + ' Finger4'), j(c + ' Finger2'), j(c + ' Hand'); palm = nrm(np.cross(mid - wr, pk - ix)) * s                       # out of the back of the hand or the palm: fixed below by the way the fingers already bend
        bend = j(c + ' Finger22') - mid; bend = bend - nrm(mid - wr) * (bend @ nrm(mid - wr)); palm = palm if palm @ bend > 0 else -palm
        for f in range(5):
            for q in range(3):
                nm = f'{c} Finger{f}{q or ""}'; o = j(nm); d = (j(f'{c} Finger{f}{q + 1}') - o) if q < 2 else (o - j(f'{c} Finger{f}1')); d = nrm(d)
                h = palm if f else nrm(nrm(mid - o) * .75 + palm * .65); x = nrm(np.cross(d, h - d * (h @ d))); M = np.eye(4); M[:3, 0] = x; M[:3, 1] = -d; M[:3, 2] = np.cross(x, -d); M[:3, 3] = o                                                    # turning about local x by a positive angle closes the finger
                add(f'f{c}{f}{q}', ('hand' + c) if q == 0 else f'f{c}{f}{q - 1}', M)
    rest = {n: (np.linalg.inv(B[P[n]]) @ B[n]) for n in ex}; return order, B, P, rest, fit

MAPB = {'Pelvis': 'hips', 'Spine': 'sp1', 'Spine1': 'sp2', 'Spine2': 'top', 'Neck': 'neckM', 'Head': 'headJ', 'REye': 'eyeR', 'LEye': 'eyeL', 'Clavicle': 'clav', 'UpperArm': 'up', 'Forearm': 'fo', 'Hand': 'hand', 'Thigh': 'th', 'Calf': 'sh', 'Foot': 'an', 'Toe0': 'toe'}
def weights(a, order):
    K = np.zeros((len(a.V), len(order)), np.float32)
    for i, g in enumerate(a.G):
        w = g.split(' '); n = None
        if len(w) == 1: n = MAPB.get(g, 'headJ')
        elif 'Finger' in w[1]: f = w[1][6:]; n = f'f{w[0]}{f[0]}{int(f[1]) if len(f) > 1 else 0}'
        else: n = MAPB[w[1]] + w[0]
        K[:, order.index(n)] += a.W[:, i]
    return K

def pack(blob, a, order, sel, morphs=None, flat=False, uvfix=None):
    # corners that agree in place, UV and normal become one vertex
    T, L = a.T[sel], a.L[sel]; uv = a.uv[L.ravel()]; N = a.cn[L.ravel()]; key = np.c_[T.ravel(), np.round(uv * 8192), np.round(N * 60)]; _, f, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); src = T.ravel()[f]; P = a.V[src]; UV = uv[f]; N = N[f]; I = inv.reshape(-1, 3)
    if uvfix: UV = uvfix(UV)
    K = a.K[src]; lo = P.min(0); sc = float((P.max(0) - lo).max()); od = np.argsort(-K, axis=1)[:, :4]; w = np.take_along_axis(K, od, 1); w /= w.sum(1, keepdims=True); wq = np.round(w * 255).astype(int); wq[:, 0] += 255 - wq.sum(1); od[wq == 0] = 0
    e = dict(n=len(P), i=I.size, lo=lo.round(5).tolist(), sc=sc, p=blob.put(np.round((P - lo) / sc * 65535).astype('<u2')), nr=blob.put(np.round(N * 127).astype(np.int8)), uv=blob.put(np.round(np.clip(np.c_[UV[:, 0], 1 - UV[:, 1]], 0, 1) * 65535).astype('<u2')), j=blob.put(od.astype(np.uint8)), w=blob.put(wq.astype(np.uint8)), ix=blob.put(I.astype('<u2').ravel()))
    if morphs:
        e['m'] = {}
        for n, s in morphs.items():
            D = a.shape(s)[src]; m = np.linalg.norm(D, axis=1); k = np.where(m > 1.5e-4)[0]
            if not len(k): continue
            mx = float(np.abs(D[k]).max()); e['m'][n] = [len(k), blob.put(k.astype('<u2')), blob.put(np.round(D[k] / mx * 127).astype(np.int8)), round(mx, 6)]
    return e, UV, I

def longer(a, sel, dy=.045, out=1.10):
    # the neck ends in an open ring just inside a collar: carry it on downward, a little wider, so nobody looks past it into the coat
    T = a.T[sel]; E = {}
    for t in T:
        for x, y in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): E[(x, y)] = 1
    B = [(x, y) for x, y in E if (y, x) not in E and max(a.V[x][1], a.V[y][1]) < a.J['Head'][0][1] - .02]; ring = sorted({v for e in B for v in e}); n0 = len(a.V); new = {v: n0 + i for i, v in enumerate(ring)}; c = a.V[ring].mean(0); add = a.V[ring].copy(); add[:, [0, 2]] = c[[0, 2]] + (add[:, [0, 2]] - c[[0, 2]]) * out; add[:, 1] -= dy; a.V = np.r_[a.V, add]; a.W = np.r_[a.W, a.W[ring]]; a.K = np.r_[a.K, a.K[ring]]; a.S = np.concatenate([a.S, np.zeros((len(a.S), len(ring), 3), np.float32)], 1)
    uvv = {}; nv = {}
    for t, l in zip(T, a.L[sel]):
        for v, q in zip(t, l): uvv[v] = a.uv[q]; nv[v] = a.cn[q]
    T2 = []; L2 = []; q0 = len(a.uv); U = []; N = []
    for x, y in B:
        for tri in ((y, x, new[x]), (y, new[x], new[y])): T2.append(tri); L2.append([q0 + len(U) + i for i in range(3)]); U += [uvv.get(v, uvv.get({n: o for o, n in new.items()}.get(v))) for v in tri]; N += [nv.get(v, nv.get({n: o for o, n in new.items()}.get(v))) for v in tri]
    k = len(a.T); a.T = np.r_[a.T, np.array(T2)]; a.L = np.r_[a.L, np.array(L2)]; a.uv = np.r_[a.uv, np.array(U)]; a.cn = np.r_[a.cn, np.array(N)]; a.mat = np.r_[a.mat, np.full(len(T2), 'head')]; print('neck ring', len(ring)); return np.r_[sel, np.arange(k, k + len(T2))]
lum = lambda c: c @ np.array([.114, .587, .299], np.float32)                         # images are BGR
def save(name, c, a, n, size, nsize, q=84):
    os.makedirs(OUT + '/tex/cast', exist_ok=True); im = np.dstack([c, a]) if a is not None else c; im = cv2.resize(im, (size, size), interpolation=cv2.INTER_AREA) if size != im.shape[0] else im; cv2.imwrite(f'{OUT}/tex/cast/{name}_c.webp', np.clip(im * 255 + .5, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])
    if n is not None: n = cv2.resize(n, (nsize, nsize), interpolation=cv2.INTER_AREA) if nsize != n.shape[0] else n; cv2.imwrite(f'{OUT}/tex/cast/{name}_n.webp', np.clip(n * 255 + .5, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86])
    print(name, [os.path.getsize(f'{OUT}/tex/cast/{name}_{s}.webp') // 1024 for s in 'cn' if os.path.exists(f'{OUT}/tex/cast/{name}_{s}.webp')], 'KB')
def packn(nm, rough): return np.dstack([rough, nm[..., 1], nm[..., 2]])                # B,G,R in the file: roughness, normal y, normal x
def tone(c, gain, sat): l = lum(c)[..., None]; return np.clip((l + (c - l) * sat) * np.array(gain, np.float32)[::-1], 0, 1)

def person(out, face, body, grade, stub=None, facesize=2048):
    fa, bo = face, body; order, B, P, rest, fit = skeleton(bo); [setattr(x, 'K', weights(x, order)) for x in {fa, bo}]; blob = Blob(); H = dict(order=order, fit=fit, bind=[np.linalg.inv(B[n]).T.ravel().round(6).tolist() for n in order], kin=[[n, P[n], rest[n].T.ravel().round(6).tolist()] for n in P], part={})
    # ---- the head: skin with the mouth inside, the two eyes, hair cards and lashes ----
    t = fa.tex; hc, hn, hs = rd(t + '_head_color.tga')[..., :3], rd(t + '_head_normal.tga')[..., :3], lum(rd(t + '_head_specular.tga')[..., :3]); n0 = hc.shape[0]; yy, xx = np.mgrid[0:n0, 0:n0].astype(np.float32) / n0
    hsel = np.where(fa.mat == 'head')[0]; cp = fa.comps(hsel); u, cnt = np.unique(cp, return_counts=True); eyes = np.isin(cp, u[cnt == 126 * 4]); mo = {**{'v_' + v: next(s for s in fa.sn if s.startswith('AA_VI') and s.endswith('_' + v)) for v in VIS}, **FACE}
    sel = hsel[~eyes]; sel = longer(fa, sel) if fa is not bo else sel; H['part']['head'], uvh, ih = pack(blob, fa, order, sel, mo); H['part']['eyes'] = pack(blob, fa, order, hsel[eyes])[0]
    osel = np.where(fa.mat == 'opacity')[0]; cp = fa.comps(osel); seen = {}; keep = []                                       # every card is there twice, once for each side: one is enough
    for c in np.unique(cp):
        q = osel[cp == c]; k = tuple(np.round(fa.V[np.unique(fa.T[q])].mean(0), 4)) + (len(q),)
        if k not in seen: seen[k] = q; keep.append(q)
    lash = [q for q in keep if (lambda b: b[1] < fa.J['LEye'][0][1] + .012 and b[1] > fa.J['LEye'][0][1] - .02 and np.ptp(fa.V[np.unique(fa.T[q])][:, 1]) < .02 and b[2] > fa.J['LEye'][0][2] - .005)(fa.V[np.unique(fa.T[q])].mean(0))]; hair = [q for q in keep if not any(q is l for l in lash)]
    if hair: H['part']['hair'] = pack(blob, fa, order, np.concatenate(hair))[0]
    if lash: H['part']['lash'] = pack(blob, fa, order, np.concatenate(lash), {k: v for k, v in FACE.items() if k in ('blinkL', 'blinkR', 'squint', 'wide', 'lidDown', 'lidUp')})[0]
    print(out, 'cards', len(keep), 'lashes', len(lash))
    # which part of the picture is hair: dark, and not brows, lashes, nostrils, lips, eye or mouth
    L = cv2.GaussianBlur(lum(hc), (0, 0), 1.2); protect = np.maximum(np.exp(-(((xx - .5) / .125) ** 4 + ((yy - .325) / .115) ** 4)), ((xx < .37) & (yy > .60)).astype(np.float32)); dark = 1 - SS(grade['hair'][0], grade['hair'][1], L); wide = cv2.GaussianBlur((dark > .5).astype(np.float32), (0, 0), 14); hm = dark * SS(.18, .55, wide) * (1 - np.clip(protect * 1.6, 0, 1)); hm = np.maximum(hm, SS(.75, .95, wide) * (1 - np.clip(protect * 1.6, 0, 1)))
    col = hc.copy()
    if stub:                                                                      # somebody else's three days without a razor: only the hairs, as a ratio to the skin they stand on
        q = rd(stub[0] + '_head_color.tga')[..., :3]; l = lum(q); sk = cv2.GaussianBlur(cv2.dilate(cv2.GaussianBlur(l, (0, 0), 1.), np.ones((9, 9))), (0, 0), 16); r = np.clip(l / np.maximum(sk, .02), .12, 1); zone = stub[2](xx, yy); lip = np.exp(-(((xx - .5) / .062) ** 4 + ((yy - .4075) / .026) ** 4)); zone = zone * (1 - np.clip(lip * 1.7, 0, 1)); r = 1 - (1 - r) * zone * stub[1]; col = col * r[..., None] ** np.array([.92, 1., 1.05], np.float32)
    skin = tone(col, grade['skin'][0], grade['skin'][1]); hr = tone(col, *grade['haircol']); eye = ((xx > .19) & (xx < .37) & (yy > .82)); mouth = (xx < .19) & (yy > .60); keepc = (eye | mouth)[..., None]; col = np.where(keepc, tone(hc, (1, 1, 1), .92), skin * (1 - hm[..., None]) + hr * hm[..., None])
    rough = np.clip(.64 - .70 * np.clip(hs, 0, 1) ** .62, .37, .8); rough = rough * (1 - hm) + .46 * hm; rough = np.where(mouth, .24, rough); rough = np.where(eye, .12, rough)
    m = lambda s: s; save(out + '_head', col, 1 - hm * .5, packn(hn, rough), facesize, 1024)      # never near zero: some browsers lose the colour under a transparent pixel
    if os.path.exists(t + '_opacity_color.tga'):
        o = rd(t + '_opacity_color.tga'); al = o[..., 3]; c = o[..., :3]; c = tone(c, *grade['cards']); save(out + '_hair', c, al, None, 1024, 0, 80)
    # ---- the body: skin where the picture is skin, cloth elsewhere ----
    t = bo.tex; bc, bn, bs = rd(t + '_body_color.tga')[..., :3], rd(t + '_body_normal.tga')[..., :3], lum(rd(t + '_body_specular.tga')[..., :3]); n1 = bc.shape[0]; bsel = np.where(bo.mat == 'body')[0]; ctr = bo.uv[bo.L[bsel]].mean(1); px = np.clip((np.c_[ctr[:, 0], 1 - ctr[:, 1]] * n1).astype(int), 0, n1 - 1)
    hsv = cv2.cvtColor(cv2.GaussianBlur(bc, (0, 0), 6), cv2.COLOR_BGR2HSV); sk = grade['isskin'](hsv, *np.mgrid[0:n1, 0:n1][::-1].astype(np.float32) / n1); isk = sk[px[:, 1], px[:, 0]]; y = bo.V[bo.T[bsel]].mean(1)[:, 1]
    H['part']['skin'] = pack(blob, bo, order, bsel[isk])[0]; H['part']['cloth'] = pack(blob, bo, order, bsel[~isk])[0]
    skf = cv2.GaussianBlur(sk.astype(np.float32), (0, 0), 1.5)[..., None]; col = tone(bc, *grade['bodyskin']) * skf + tone(bc, *grade['cloth']) * (1 - skf); rough = np.clip(.62 - .8 * bs ** .62, .3, .8) * skf[..., 0] + np.clip(.95 - .75 * bs ** .6, .34, .97) * (1 - skf[..., 0]); save(out + '_body', col, None, packn(bn, rough), 2048, 1024)
    h = json.dumps(H, separators=(',', ':')).encode(); h += b' ' * ((4 - len(h) % 4) % 4); raw = struct.pack('<I', len(h)) + h + bytes(blob.b); z = zlib.compressobj(9, zlib.DEFLATED, -15); d = z.compress(raw) + z.flush(); open(f'{OUT}/mdl/{out}.bin', 'wb').write(d)
    print(out, {k: (v['n'], v['i'] // 3, len(v.get('m', {}))) for k, v in H['part'].items()}, len(raw) // 1024, '->', len(d) // 1024, 'KB', fit)

if __name__ == '__main__':
    # (the faces have one eyeball of 126 triangles each: that is how the eyes are told from the skin)
    m024, m013 = Av('Male_Adult_10', 'Adults/Male_Adult_10/Textures/m024'), Av('Male_Adult_07', 'Adults/Male_Adult_07/Textures/m013'); f013 = Av('Sports_Female_02', 'Professions/Sports_Female_02/Textures/f013', 1 / .94)
    [smoother(a) for a in (m024, f013)]; [rounder(a) for a in (m024, m013, f013)]
    jaw = lambda x, y: SS(.355, .385, y) * SS(.60, .50, y) * SS(.27, .30, x) * SS(.73, .70, x)
    person('vega', m024, m013, dict(hair=(.17, .30), skin=((1.00, .985, 1.12), .74), haircol=((.60, .60, .64), .30), cards=((.95, .93, .95), .35), bodyskin=((.96, .95, .98), .82), cloth=((1, 1, 1), 1), isskin=lambda h, x, y: (y > .80) & ((x < .30) | (x > .70)) & (h[..., 2] > .45)), stub=(f'{AV}/Professions/Police_Male_07/Textures/m176', .72, jaw))
    person('lyra', f013, f013, dict(hair=(.16, .28), skin=((.99, 1.0, 1.05), .80), haircol=((.80, .80, .84), .30), cards=((1.30, 1.28, 1.30), .35), bodyskin=((.99, 1.0, 1.05), .80), cloth=((1, 1, 1), 1), isskin=lambda h, x, y: (h[..., 0] > 5) & (h[..., 0] < 45) & (h[..., 1] > .20) & (h[..., 2] > .42) & (y < .60)))
