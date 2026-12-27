# Light a room in Cycles and pack it for the game.   python3 bake.py <room> <texture dir> <game dir> [samples] [vertex samples]
# A room module has build() -> Kit, MATS, GROUPS and stand(S). Light is baked in up to three groups (GROUPS: name -> dict(emit=[materials],
# lights=[...], world=bool)); the game gives each group its own colour and lets it flicker. Irradiance is stored as sqrt(E / scale) in 8 bits.
import sys, os, json, zlib, time, importlib, numpy as np, cv2, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, stage as S, squeeze as Z
def pack_charts(parts, pad=2):                                        # shelves, tallest first
    R = []; 
    for i, p in enumerate(parts): w, h = p['L'].max(0) * p['dens']; R.append([i, max(2, math.ceil(w)) + 1 + 2 * pad, max(2, math.ceil(h)) + 1 + 2 * pad])
    A = sum(r[1] * r[2] for r in R); W = int(math.ceil(math.sqrt(A * 1.12) / 64) * 64); W = max(W, max(r[1] for r in R)); W = int(math.ceil(W / 64) * 64); R.sort(key=lambda r: -r[2]); x = y = rowh = 0; pos = {}
    for i, w, h in R:
        if x + w > W: x = 0; y += rowh; rowh = 0
        pos[i] = (x + pad, y + pad); x += w; rowh = max(rowh, h)
    H = int(math.ceil((y + rowh) / 64) * 64); uv = [(p['L'] * p['dens'] + pos[i] + .5) / [W, H] for i, p in enumerate(parts)]; return W, H, uv
def bakemat(name, d, texdir, emit):                                    # plain diffuse, so metals catch and give light too
    m = bpy.data.materials.new('b_' + name); m.use_nodes = True; t = m.node_tree; L = t.links; [t.nodes.remove(n) for n in list(t.nodes)]; o = t.nodes.new('ShaderNodeOutputMaterial'); at = t.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'tint'; mul = t.nodes.new('ShaderNodeVectorMath'); mul.operation = 'MULTIPLY'; mul.inputs[0].default_value = d.get('color', (1, 1, 1)); L.new(at.outputs['Vector'], mul.inputs[1]); out = mul.outputs[0]; f = d.get('tex'); alpha = None
    if f:
        uv = t.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(os.path.join(texdir, f + ('' if '.' in f else '_c.jpg')), check_existing=True); L.new(uv.outputs[0], i.inputs[0]); m2 = t.nodes.new('ShaderNodeVectorMath'); m2.operation = 'MULTIPLY'; L.new(i.outputs[0], m2.inputs[0]); L.new(out, m2.inputs[1]); out = m2.outputs[0]; alpha = i.outputs['Alpha'] if d.get('clip') else None
    cl = t.nodes.new('ShaderNodeVectorMath'); cl.operation = 'MINIMUM'; cl.inputs[1].default_value = (.9, .9, .9); L.new(out, cl.inputs[0]); b = t.nodes.new('ShaderNodeBsdfDiffuse'); L.new(cl.outputs[0], b.inputs[0]); sh = b.outputs[0]
    if d.get('emit') and emit: e = t.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value = d['emit'] * emit; L.new(out, e.inputs[0]); a = t.nodes.new('ShaderNodeAddShader'); L.new(sh, a.inputs[0]); L.new(e.outputs[0], a.inputs[1]); sh = a.outputs[0]
    if d.get('glass') or alpha is not None:
        tr = t.nodes.new('ShaderNodeBsdfTransparent'); mx = t.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = d.get('glass', 1); L.new(tr.outputs[0], mx.inputs[1]); L.new(sh, mx.inputs[2]); sh = mx.outputs[0]
        if alpha is not None: L.new(alpha, mx.inputs[0])
    L.new(sh, o.inputs[0]); im = t.nodes.new('ShaderNodeTexImage'); im.name = 'TARGET'; t.nodes.active = im; im.select = True; return m
def run(room, texdir, game, spp=128, vspp=96):
    M = importlib.import_module(room); S.reset(); k = M.build(); s = S.reset(spp, 6); s.cycles.use_denoising = False; s.cycles.sample_clamp_indirect = 4; s.cycles.max_bounces = 6; s.cycles.diffuse_bounces = 6
    LP = [p for p in k.parts if p['kind'] == 'l']; VP = [p for p in k.parts if p['kind'] == 'v']; W, H, luv = pack_charts(LP); print('charts', len(LP), W, H, 'vertices', sum(len(p['P']) for p in VP), flush=True); G = {}
    base = {n: S.material(n, d, texdir) for n, d in M.MATS.items()}; ol = S.to_mesh('L', LP, base, lm=[np.c_[u[:, 0], 1 - u[:, 1]] for u in luv]); ov = S.to_mesh('V', VP, base); lights = M.stand(S) or {}; out = {}
    ov.data.color_attributes.new('bk', 'FLOAT_COLOR', 'POINT'); img = bpy.data.images.new('lm', W, H, float_buffer=True); img.colorspace_settings.name = 'Non-Color'; order = {o: [m.name for m in o.data.materials] for o in (ol, ov)}
    for gname, g in M.GROUPS.items():
        t0 = time.time(); mats = {n: bakemat(n, d, texdir, g.get('emit', {}).get(n, 0) if isinstance(g.get('emit'), dict) else (1 if n in g.get('emit', ()) else 0)) for n, d in M.MATS.items()}
        for m in mats.values(): m.node_tree.nodes['TARGET'].image = img
        for o in (ol, ov):
            for i, n in enumerate(order[o]): o.data.materials[i] = mats[n]
        for l, tag in lights.items(): l.hide_render = tag != gname
        s.world = None; 
        if g.get('world'): S.world(getattr(M, 'sky', S.dusk))
        def do(o, target, **kw): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; s.cycles.samples = kw.pop('n'); bpy.ops.object.bake(type='DIFFUSE', target=target, use_clear=True, **kw)
        passes = [({'DIRECT', 'INDIRECT'}, g.get('sun') and 0)]; acc = None
        for pf, _ in passes:
            do(ol, 'IMAGE_TEXTURES', n=spp, pass_filter=pf, margin=3, margin_type='EXTEND', uv_layer='lm'); a = np.zeros(W * H * 4, np.float32); img.pixels.foreach_get(a); a = a.reshape(H, W, 4)[::-1, :, :3] * math.pi
            ov.data.color_attributes.active_color = ov.data.color_attributes['bk']; do(ov, 'VERTEX_COLORS', n=vspp, pass_filter=pf); v = np.zeros(len(ov.data.vertices) * 4, np.float32); ov.data.color_attributes['bk'].data.foreach_get('color', v); v = v.reshape(-1, 4)[:, :3] * math.pi
        out[gname] = (a, v)
        if g.get('sun'):                                                # the disc of the hole: only what it bounces; its direct light is live in the game
            PF = {'DIRECT', 'INDIRECT'} if g.get('sundirect') else {'INDIRECT'}                       # far places have no live shadows, so they keep the sun itself too
            sn = S.sun(d=getattr(M, 'SUND', None), c=getattr(M, 'SUNC', None)); s.world = None; do(ol, 'IMAGE_TEXTURES', n=spp, pass_filter=PF, margin=3, margin_type='EXTEND', uv_layer='lm'); a2 = np.zeros(W * H * 4, np.float32); img.pixels.foreach_get(a2); do(ov, 'VERTEX_COLORS', n=vspp, pass_filter=PF); v2 = np.zeros(len(ov.data.vertices) * 4, np.float32); ov.data.color_attributes['bk'].data.foreach_get('color', v2); out[gname] = (a + a2.reshape(H, W, 4)[::-1, :, :3] * math.pi, v + v2.reshape(-1, 4)[:, :3] * math.pi); bpy.data.objects.remove(sn)
        a, v = out[gname]; print(gname, round(time.time() - t0), 's  map mean', np.round(a.mean((0, 1)), 3), 'p99', np.round(np.percentile(a.mean(2), 99), 2), ' vertex mean', np.round(v.mean(0), 3), 'p99', np.round(np.percentile(v.mean(1), 99), 2), flush=True)
    np.savez_compressed(f'/tmp/{room}_bake.npz', **{f'{g}_{q}': x for g, (a, v) in out.items() for q, x in (('a', a), ('v', v))}, W=W, H=H); return k, LP, VP, luv, W, H, out
def calm(VP, v, n):                                                    # vertex light has no denoiser: neighbours that face the same way agree with each other
    from scipy.sparse import coo_matrix, diags
    P = np.concatenate([p['P'] for p in VP]); N = np.concatenate([p['N'] for p in VP]); o = np.cumsum([0] + [len(p['P']) for p in VP]); I = np.concatenate([p['I'] + a for p, a in zip(VP, o)]); e = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); d = np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1); w = np.clip((N[e[:, 0]] * N[e[:, 1]]).sum(1), 0, 1) ** 6 * np.exp(-(d / .6) ** 2) + 1e-6
    A = coo_matrix((w, (e[:, 0], e[:, 1])), shape=(len(P), len(P))).tocsr(); s = np.asarray(A.sum(1)).ravel(); D = diags(1 / np.maximum(s, 1e-9)); r = np.sqrt(np.maximum(v, 0)); k = np.clip(s, 0, 1)[:, None] * .62
    for _ in range(n): r = r * (1 - k) + (D @ (A @ r)) * k
    return r ** 2
def denoise(a, W, H, tag='m'):                                          # the map is shown to a flat camera and Cycles' own denoiser (OIDN) cleans the picture
    s = S.reset(1, 1); s.cycles.use_denoising = True; s.cycles.denoising_input_passes = 'RGB'; s.cycles.denoising_prefilter = 'NONE'; s.cycles.pixel_filter_type = 'BOX'; s.view_settings.view_transform = 'Raw'
    im = bpy.data.images.new('n', W, H, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; q = np.ones((H, W, 4), np.float32); q[..., :3] = np.maximum(a, 0)[::-1]; im.pixels.foreach_set(q.ravel()); im.update()
    bpy.ops.mesh.primitive_plane_add(size=1); o = bpy.context.object; o.scale = (W / 100, H / 100, 1); m = bpy.data.materials.new('n'); m.use_nodes = True; t = m.node_tree; [t.nodes.remove(n) for n in list(t.nodes)]; i = t.nodes.new('ShaderNodeTexImage'); i.image = im; i.interpolation = 'Closest'; e = t.nodes.new('ShaderNodeEmission'); u = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(i.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], u.inputs[0]); o.data.materials.append(m)
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(W, H) / 100; co = bpy.data.objects.new('c', c); co.location = (0, 0, 5); s.collection.objects.link(co); s.camera = co; s.render.resolution_x = W; s.render.resolution_y = H; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'; f = f'/tmp/dn_{tag}.exr'; s.render.filepath = f; bpy.ops.render.render(write_still=True); r = bpy.data.images.load(f, check_existing=False); r.colorspace_settings.name = 'Non-Color'; v = np.zeros(W * H * r.channels, np.float32); r.pixels.foreach_get(v); return np.maximum(v.reshape(H, W, -1)[::-1, :, :3], 0)
def clean(a, W, H, LP, luv, tag):                                      # denoise with every chart's edge carried outward, so no chart borrows light from its neighbour
    m = np.zeros((H, W), np.uint8)
    for p, u in zip(LP, luv): x0, y0 = np.floor(u.min(0) * [W, H]).astype(int); x1, y1 = np.ceil(u.max(0) * [W, H]).astype(int); m[y0:y1, x0:x1] = 1
    r = np.sqrt(np.clip(a, 0, 60)); d = denoise(r, W, H, tag); return np.where(m[..., None] > 0, d, r) ** 2
def pano(room, M, S, eye, texdir, game, n=512):                         # what the room looks like from its middle, for reflections
    s = bpy.context.scene; c = bpy.data.cameras.new('p'); c.type = 'PANO'
    try: c.panorama_type = 'EQUIRECTANGULAR'
    except Exception: c.cycles.panorama_type = 'EQUIRECTANGULAR'
    o = bpy.data.objects.new('p', c); s.collection.objects.link(o); o.location = S.B(eye); o.rotation_euler = (math.pi / 2, 0, -math.pi / 2); s.camera = o; s.render.resolution_x = n; s.render.resolution_y = n // 2; s.cycles.samples = 96; s.cycles.use_denoising = True; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'; s.render.filepath = f'/tmp/{room}_pano.exr'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(f'/tmp/{room}_pano.exr'); a = np.zeros(n * (n // 2) * im.channels, np.float32); im.pixels.foreach_get(a); a = a.reshape(n // 2, n, -1)[::-1, :, :3]; return a
def enc(a, sc): return (np.sqrt(np.clip(a / sc, 0, 1)) * 255 + .5).astype(np.uint8)
def write(room, M, k, LP, VP, luv, W, H, out, env, game):
    g = list(M.GROUPS); main = out[g[0]]; rest = [out[n] for n in g[1:]] + [(np.zeros((H, W, 3)), np.zeros_like(main[1]))] * (3 - len(g)); lum = lambda a: a @ [.30, .50, .20]
    s0 = float(min(max(np.percentile(main[0], 99.7), np.percentile(main[1], 99.0)), getattr(M, 'CAP', 6.))); sb = [float(max(np.percentile(lum(r[0]), 99.7), np.percentile(lum(r[1]), 99.3), 1e-3)) for r in rest]; hue = lambda r: r[0].mean((0, 1)) + r[1].mean(0); tint = [(hue(r) / max(lum(hue(r)), 1e-6)).round(3).tolist() for r in rest]
    J95 = [cv2.IMWRITE_JPEG_QUALITY, 93, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]; os.makedirs(f'{game}/tex/rooms', exist_ok=True); cv2.imwrite(f'{game}/tex/rooms/{room}_l1.jpg', enc(main[0], s0)[..., ::-1], J95); two = np.stack([enc(lum(rest[0][0]), sb[0]), enc(lum(rest[1][0]), sb[1]), np.zeros((H, W), np.uint8)], -1); cv2.imwrite(f'{game}/tex/rooms/{room}_l2.jpg', two[..., ::-1], J95); es = float(np.percentile(env, 99.6)); es = min(max(es, 1.), 24.); cv2.imwrite(f'{game}/tex/rooms/{room}_env.jpg', enc(env, es)[..., ::-1], J95)
    vl = np.concatenate([enc(main[1], s0), enc(lum(rest[0][1]), sb[0])[:, None], enc(lum(rest[1][1]), sb[1])[:, None]], 1); allP = np.concatenate([p['P'] for p in k.parts]); lo = allP.min(0) - .001; sc = float((allP.max(0) - lo).max()) + .001; bufs = []; off = 0; parts = []; tv = ti = 0
    def put(a):
        nonlocal off; b = np.ascontiguousarray(a).tobytes(); b += b'\0' * (-len(b) % 4); o = off; bufs.append(b); off += len(b); return o
    for kind, PS in (('l', LP), ('v', VP)):
        st = np.cumsum([0] + [len(p['P']) for p in PS])
        for m in sorted({p['m'] for p in PS}):
            sel = [i for i, p in enumerate(PS) if p['m'] == m]; P = np.concatenate([PS[i]['P'] for i in sel]); N = np.concatenate([PS[i]['N'] for i in sel]); U = np.concatenate([PS[i]['U'] - (0 if '.' in str(M.MATS[m].get('tex', '')) else np.floor(PS[i]['U'].min(0))) for i in sel]); T = np.concatenate([PS[i]['T'] for i in sel]); I = np.concatenate([PS[i]['I'] + o for i, o in zip(sel, np.cumsum([0] + [len(PS[i]['P']) for i in sel]))]); L = np.concatenate([(luv[i] if kind == 'l' else vl[st[i]:st[i + 1]]) for i in sel])
            ul = U.min(0); us = np.maximum(U.max(0) - ul, 1e-4); q = [np.round((P - lo) / sc * 65535).astype(np.int64), np.round(N * 127).astype(np.int64), np.round((U - ul) / us * 65535).astype(np.int64), np.round(np.sqrt(np.clip(T / 1.5, 0, 1)) * 255).astype(np.int64), (np.round(L * 65535) if kind == 'l' else L).astype(np.int64)]; row = np.concatenate(q, 1); _, first, inv = np.unique(row, axis=0, return_index=True, return_inverse=True); inv = np.asarray(inv).ravel(); I = inv[I]; I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]; order = np.full(len(first), -1); fl = I.ravel(); _, fi = np.unique(fl, return_index=True); seq = fl[np.sort(fi)]; order[seq] = np.arange(len(seq)); I = order[I]; keep = first[seq]; q = [a[keep] for a in q]; n = len(keep)
            z4 = lambda a, w: np.concatenate([a, np.zeros((n, w - a.shape[1]), a.dtype)], 1); e = dict(m=m, k=kind, v=n, i=int(I.size), ul=ul.round(5).tolist(), us=us.round(5).tolist(), p=put(q[0].astype(np.uint16)), n=put(z4(q[1], 4).astype(np.int8)), u=put(q[2].astype(np.uint16)), t=put(np.c_[q[3], q[4][:, 4] if kind == 'v' else np.zeros(n, np.int64)].astype(np.uint8)), l=put(q[4].astype(np.uint16) if kind == 'l' else q[4][:, :4].astype(np.uint8)), x=put(I.astype(np.uint16 if n < 65536 else np.uint32))); parts.append(e); tv += n; ti += I.size // 3
    head = dict(room=room, lo=lo.round(4).tolist(), sc=sc, light=dict(size=[W, H], s=[s0, *sb], tint=tint, groups=g), env=dict(s=es, eye=list(M.EYE), box=list(M.BOX)), solid=k.solid, mats={n: d for n, d in M.MATS.items()}, parts=parts); head.update(M.extra(k) if hasattr(M, 'extra') else {}); z = Z.squeeze(head, b''.join(bufs)); open(f'{game}/mdl/{room}.bin', 'wb').write(z); print('packed', room, len(parts), 'parts', tv, 'vertices', ti, 'triangles', len(z) // 1024, 'KB; light', [os.path.getsize(f'{game}/tex/rooms/{room}_{q}.jpg') // 1024 for q in ('l1', 'l2', 'env')], 'KB, scales', np.round([s0, *sb, es], 2), 'tints', tint)
if __name__ == '__main__':
    room, tx, game = sys.argv[1:4]; M = importlib.import_module(room)
    if sys.argv[4:5] == ['repack']:                                    # same light, new packing (or changed materials)
        z = np.load(f'/tmp/{room}_bake.npz'); k = M.build(); LP = [p for p in k.parts if p['kind'] == 'l']; VP = [p for p in k.parts if p['kind'] == 'v']; W, H, luv = pack_charts(LP); assert (W, H) == (int(z['W']), int(z['H'])) and len(z[list(M.GROUPS)[0] + '_v']) == sum(len(p['P']) for p in VP), 'the room has changed: bake it again'; out = {g: (z[g + '_a'], z[g + '_v']) for g in M.GROUPS}; env = np.load(f'/tmp/{room}_env.npy')
    else:
        spp = int(sys.argv[4]) if len(sys.argv) > 4 else 128; vs = int(sys.argv[5]) if len(sys.argv) > 5 else 96; k, LP, VP, luv, W, H, out = run(room, tx, game, spp, vs); s = S.reset(96, 5); mats = {n: S.material(n, d, tx) for n, d in M.MATS.items()}; S.to_mesh('room', k.parts, mats); S.lit(M); M.stand(S); env = pano(room, M, S, M.EYE, tx, game); np.save(f'/tmp/{room}_env.npy', env)
    out = {g: (clean(a, W, H, LP, luv, room + g), calm(VP, v, M.SMOOTH) if hasattr(M, 'SMOOTH') else v) for g, (a, v) in out.items()}; write(room, M, k, LP, VP, luv, W, H, out, env, game)
