# The Blender side: puts a Kit on stage, looks at it, and bakes the light that falls on it.
import bpy, numpy as np, math, os, time, json, addon_utils
from mathutils import Matrix, Vector
B = lambda P: np.asarray(P, float)[..., [0, 2, 1]] * [1, -1, 1]        # game (x, y up, z) -> Blender (x, -z, y)
def reset(samples=64, bounces=6):
    bpy.ops.wm.read_factory_settings(use_empty=True); addon_utils.enable('cycles'); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = samples; c.use_denoising = True; c.max_bounces = bounces; c.diffuse_bounces = bounces; c.glossy_bounces = 3; c.transmission_bounces = 4; c.transparent_max_bounces = 12; c.sample_clamp_indirect = 8; c.caustics_reflective = c.caustics_refractive = False; s.render.use_persistent_data = True; s.render.threads_mode = 'AUTO'; return s
def sock(n, *names):
    for k in names:
        if k in n.inputs: return n.inputs[k]
def material(name, d, texdir):                                         # d: {tile?, color, rough, metal, emit, alpha, atlas}
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes.get('Principled BSDF') or t.nodes.new('ShaderNodeBsdfPrincipled'); L = t.links; col = (*d.get('color', (1, 1, 1)), 1); sock(b, 'Metallic').default_value = d.get('metal', 0); sock(b, 'Roughness').default_value = d.get('rough', .6)
    at = t.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'tint'; mul = t.nodes.new('ShaderNodeVectorMath'); mul.operation = 'MULTIPLY'; mul.inputs[0].default_value = col[:3]; L.new(at.outputs['Vector'], mul.inputs[1]); out = mul.outputs[0]
    f = d.get('tex')
    if f:
        uv = t.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'uv'
        def img(p, data=False): i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(p, check_existing=True); i.image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; L.new(uv.outputs[0], i.inputs[0]); return i
        c = img(os.path.join(texdir, f + ('' if '.' in f else '_c.jpg'))); m2 = t.nodes.new('ShaderNodeVectorMath'); m2.operation = 'MULTIPLY'; L.new(c.outputs[0], m2.inputs[0]); L.new(out, m2.inputs[1]); out = m2.outputs[0]
        np_ = os.path.join(texdir, f + '_n.jpg')
        if d.get('clip'): L.new(c.outputs['Alpha'], sock(b, 'Alpha'))
        if os.path.exists(np_):
            n = img(np_, True); sp = t.nodes.new('ShaderNodeSeparateColor'); L.new(n.outputs[0], sp.inputs[0]); L.new(sp.outputs[2], sock(b, 'Roughness'))
            cb = t.nodes.new('ShaderNodeCombineColor'); inv = t.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; L.new(sp.outputs[1], inv.inputs[1]); L.new(sp.outputs[0], cb.inputs[0]); L.new(inv.outputs[0], cb.inputs[1]); cb.inputs[2].default_value = .97; nm = t.nodes.new('ShaderNodeNormalMap'); nm.uv_map = 'uv'; nm.inputs[0].default_value = d.get('bump', 1); L.new(cb.outputs[0], nm.inputs[1]); L.new(nm.outputs[0], sock(b, 'Normal'))
    L.new(out, sock(b, 'Base Color'))
    if d.get('emit'):
        e = sock(b, 'Emission Color', 'Emission'); sock(b, 'Emission Strength').default_value = d['emit']
        if d.get('ecolor'): e.default_value = (*d['ecolor'], 1)
        else: L.new(out, e)
    if d.get('glass'): sock(b, 'Alpha').default_value = d['glass']; sock(b, 'Roughness').default_value = .03
    return m
def to_mesh(name, parts, mats, lm=None):                               # one object from many parts; lm: light-map uv per part
    P = np.concatenate([p['P'] for p in parts]); N = np.concatenate([p['N'] for p in parts]); U = np.concatenate([p['U'] for p in parts]); T = np.concatenate([p['T'] for p in parts]); o = 0; I = []; mi = []; names = sorted({p['m'] for p in parts})
    for p in parts: I.append(p['I'] + o); mi.append(np.full(len(p['I']), names.index(p['m']))); o += len(p['P'])
    I = np.concatenate(I); mi = np.concatenate(mi); me = bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co', B(P).astype(np.float32).ravel()); me.loops.add(len(I) * 3); me.loops.foreach_set('vertex_index', I.astype(np.int32).ravel()); me.polygons.add(len(I)); me.polygons.foreach_set('loop_start', np.arange(0, len(I) * 3, 3, dtype=np.int32)); me.polygons.foreach_set('material_index', mi.astype(np.int32))
    uv = me.uv_layers.new(name='uv'); q = U[I.ravel()].astype(np.float32).copy(); q[:, 1] = 1 - q[:, 1]; uv.data.foreach_set('uv', q.ravel())
    if lm is not None: l = me.uv_layers.new(name='lm'); l.data.foreach_set('uv', np.concatenate(lm)[I.ravel()].astype(np.float32).ravel())
    a = me.attributes.new('tint', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', T.astype(np.float32).ravel()); me.update(); me.validate(clean_customdata=False)
    for n in names: me.materials.append(mats[n])
    if len(me.vertices) == len(N): me.normals_split_custom_set_from_vertices(B(N).astype(np.float32))
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob
def world(fn, k=1, n=512):                                             # fn(dir array) -> radiance rgb; dir in game coordinates
    h = n // 2; v, u = np.mgrid[0:h, 0:n]; el = ((v + .5) / h - .5) * math.pi; ph = -((u + .5) / n - .5) * 2 * math.pi; d = np.stack([np.cos(ph) * np.cos(el), np.sin(el), -np.sin(ph) * np.cos(el)], -1); im = bpy.data.images.new('sky', n, h, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; a = np.ones((h, n, 4), np.float32); a[..., :3] = fn(d) * k; im.pixels.foreach_set(a.ravel()); im.update()
    s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; t = w.node_tree; bg = t.nodes.get('Background') or t.nodes.new('ShaderNodeBackground'); e = t.nodes.new('ShaderNodeTexEnvironment'); e.image = im; t.links.new(e.outputs[0], bg.inputs[0]); return w
def light(kind, p, energy, color=(1, 1, 1), size=.1, to=None, spot=None, blend=.3, sy=None):
    L = bpy.data.lights.new('l', kind); L.energy = energy; L.color = color; o = bpy.data.objects.new('l', L); o.location = B(p)
    if kind == 'AREA': L.size = size; L.shape = 'RECTANGLE' if sy else 'SQUARE'; L.size_y = sy or size
    elif kind == 'SUN': L.angle = size
    else: L.shadow_soft_size = size
    if spot: L.spot_size = spot; L.spot_blend = blend
    if to is not None: o.rotation_euler = Vector(B(np.asarray(to, float) - np.asarray(p, float))).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o); return o
def shoot(path, p, to, fov=62, W=960, H=443, exp=0, view='AgX'):         # fov is vertical, as in three.js
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); o.location = B(p); o.rotation_euler = Vector(B(np.asarray(to, float) - np.asarray(p, float))).to_track_quat('-Z', 'Y').to_euler(); c.sensor_fit = 'VERTICAL'; c.angle = math.radians(fov); c.clip_end = 5000; c.clip_start = .02; s.camera = o; s.render.resolution_x = W; s.render.resolution_y = H; s.view_settings.view_transform = view; s.view_settings.exposure = exp; s.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); print('shot', path, round(time.time() - t, 1), 's', flush=True)

# the open air of the prologue, as the game lights it: a hemisphere, a burning horizon, and the black hole's disc 12 degrees up along +x
def hexc(h): c = np.array([(h >> 16 & 255), (h >> 8 & 255), h & 255]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
HOLE = np.array([math.cos(math.radians(12)), math.sin(math.radians(12)), 0.])
def dusk(d, disc=False):
    y = d[..., 1:2]; up = 1.75 * hexc(0x8f9aa8) / math.pi; dn = 1.75 * hexc(0x4a3c32) / math.pi; L = np.where(y > 0, up, dn); g = .65; zen, hor, gnd = hexc(0x4a4a50) * g, hexc(0xb87a50) * g, hexc(0x2c2622) * g; yy = np.clip(y, 0, 1) ** .55
    e = np.where(y > 0, hor * (1 - yy) + zen * yy, hor * .6 + (gnd - hor * .6) * np.clip(-y / .25, 0, 1)); e = e + hor * .35 * np.exp(-np.abs(y) * 18); s = np.clip(d @ HOLE, 0, 1)[..., None]; e = e + hexc(0xffd0a0) * g * (s ** 24 * .5 + (s ** 600 * 10 if disc else 0)) * .35; return L + e
SUNC = 2.9 * hexc(0xffbe8a)
def sun(k=1., d=None, c=None): c = SUNC if c is None else np.asarray(c, float); return light('SUN', (0, 0, 0), float(c.max() * k), tuple(c / c.max()), .02 if d is None else .006, to=-(HOLE if d is None else np.asarray(d)))
def lit(M): world(getattr(M, 'sky', dusk)); return sun(d=getattr(M, 'SUND', None), c=getattr(M, 'SUNC', None))     # a place has its own sky and sun, or the prologue's
def context(boxes):                                                    # what stands around and catches or blocks light but is not part of the room: (x0, y0, z0, x1, y1, z1, albedo)
    for i, (x0, y0, z0, x1, y1, z1, a) in enumerate(boxes): bpy.ops.mesh.primitive_cube_add(size=1, location=B(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))); o = bpy.context.object; o.name = f'ctx{i}'; o.scale = (x1 - x0, z1 - z0, y1 - y0); o.data.materials.append(material(f'ctx{i}', dict(color=a, rough=1), '.'))
