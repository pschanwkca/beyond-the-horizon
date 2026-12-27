# Flat pictures of the street's own buildings, for the thousand houses behind them that are only ever seen from far off or from above.
#   python3 fronts.py <work dir of tools/paris.py> <game dir> <out.png>      an atlas: seven fronts lit by a plain white sky, two towers, roofs, brick, rubble
import sys, os, json, numpy as np, math, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import stage as S
from PIL import Image, ImageDraw
WK, GAME, OUT = sys.argv[1:4]; H = json.load(open(WK + '/b.json')); B = open(WK + '/b.bin', 'rb').read(); PX = 26
FLAT = dict(glass=(.035, .045, .055), iron=(.05, .05, .055), room=(.10, .085, .07), frame=(.55, .54, .50), curt=(.4, .37, .32))
def mat(t):
    m = bpy.data.materials.new(t); m.use_nodes = True; n = m.node_tree; [n.nodes.remove(x) for x in list(n.nodes)]; o = n.nodes.new('ShaderNodeOutputMaterial'); d = n.nodes.new('ShaderNodeBsdfDiffuse'); n.links.new(d.outputs[0], o.inputs[0]); f = next((GAME + f'/tex/paris/{t}_c.{e}' for e in ('jpg', 'png') if os.path.exists(GAME + f'/tex/paris/{t}_c.{e}')), None)
    if f and t not in ('room', 'curt'):
        u = n.nodes.new('ShaderNodeUVMap'); u.uv_map = 'uv'; i = n.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f, check_existing=True); n.links.new(u.outputs[0], i.inputs[0]); n.links.new(i.outputs[0], d.inputs[0])
        if t == 'rail': tr = n.nodes.new('ShaderNodeBsdfTransparent'); mx = n.nodes.new('ShaderNodeMixShader'); n.links.new(i.outputs[1], mx.inputs[0]); n.links.new(tr.outputs[0], mx.inputs[1]); n.links.new(d.outputs[0], mx.inputs[2]); n.links.new(mx.outputs[0], o.inputs[0])
    else: d.inputs[0].default_value = (*FLAT.get(t, (.5, .47, .42)), 1)
    return m
cells = {}; ims = []; RE = os.environ.get('REUSE')                        # REUSE=1: the renders in /tmp are still good, only make the sheet again
for bn, b in H.items():
    if RE: ims.append((bn, b['w'], min(b['h'], 24.), Image.open(f'/tmp/front_{bn}.png').convert('RGBA'))); continue
    s = S.reset(48, 3); s.cycles.use_denoising = True; parts = []
    for p in b['parts']: V, o = p['v'], p['o']; f = lambda n, a, t='<f4': np.frombuffer(B, t, n, a); P = f(V * 3, o).reshape(-1, 3).astype(float); N = f(V * 3, o + V * 12).reshape(-1, 3).astype(float); U = f(V * 2, o + V * 24).reshape(-1, 2).astype(float); I = f(p['i'], o + V * 32, '<u4').reshape(-1, 3).astype(np.int64); parts.append(dict(m=p['m'], P=P, N=N, U=U, I=I, T=np.ones((V, 3))))
    S.to_mesh(bn, parts, {p['m']: mat(p['m']) for p in parts}); S.world(lambda d: np.ones(d.shape[:-1] + (3,)) * (.55 + .45 * np.clip(d[..., 1:2], 0, 1) + .35 * np.clip(d[..., 2:3], 0, 1)))
    w, h = b['w'], min(b['h'], 24.); c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(w, h); c.clip_end = 200; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); o.location = S.B((w / 2, h / 2, 60)); o.rotation_euler = (math.pi / 2, 0, 0); s.camera = o; W_, H_ = int(w * PX) // 2 * 2, int(h * PX) // 2 * 2; s.render.resolution_x = W_; s.render.resolution_y = H_; s.render.resolution_percentage = 100; s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.filepath = f'/tmp/front_{bn}.png'; bpy.ops.render.render(write_still=True); ims.append((bn, w, h, Image.open(f'/tmp/front_{bn}.png').convert('RGBA')))
# ---------- rubble, seen from straight above ----------
from kit import Kit, V3
import tube
def rubble():
    k = Kit(dict(rock=1.)); r = np.random.default_rng(12); pal = [(.52, .47, .41), (.60, .55, .48), (.36, .17, .11), (.42, .22, .15), (.30, .28, .26), (.68, .64, .57), (.12, .11, .10)]
    for i in range(2600): m = .10 + .95 * r.random() ** 3.2; tube.block(k, V3(r.random() * 12, .1 + r.random() * .5, r.random() * 12), m * np.array([r.uniform(.6, 1.6), r.uniform(.3, .7), r.uniform(.4, 1.)]), r, mat='rock', cuts=2, q=0, tint=np.array(pal[int(r.integers(0, 7))]) * r.uniform(.7, 1.2))
    for i in range(130): a = r.random() * 6.28; x, z = r.random(2) * 12; L = r.uniform(.8, 3.2); d = V3(math.cos(a), r.normal(0, .12), math.sin(a)); k.bar(V3(x, .65, z) - d * L / 2, V3(x, .65, z) + d * L / 2, .10, .07, 'rock', .005, tint=(.09, .07, .06), seg=1)
    s = S.reset(64, 3); s.cycles.use_denoising = True; k.box((6, -.5, 6), (16, 1, 16), 'rock', .01, tint=(.30, .27, .24)); m = bpy.data.materials.new('rock'); m.use_nodes = True; t = m.node_tree; b = t.nodes.get('Principled BSDF'); at = t.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'tint'; t.links.new(at.outputs['Vector'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 1; S.to_mesh('r', k.parts, {'rock': m}); S.world(lambda d: np.ones(d.shape[:-1] + (3,)) * (.4 + .6 * np.clip(d[..., 1:2], 0, 1)))
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 11; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); o.location = S.B((6, 30, 6)); s.camera = o; s.render.resolution_x = s.render.resolution_y = 512; s.view_settings.view_transform = 'Standard'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGB'; s.render.filepath = '/tmp/rubble.png'; bpy.ops.render.render(write_still=True)
if not RE: rubble()
# ---------- the sheet ----------
import tex, cv2
PM = 2048 / (sum(w for _, w, _, _ in ims) + .2); A = Image.new('RGB', (2048, 1024), (70, 66, 60)); J = dict(size=[2048, 1024]); x = 0.
def grade(im): q = np.asarray(im).astype(np.float32); return Image.fromarray(np.clip(q, 0, 255).astype(np.uint8))
for bn, w, h, im in ims:
    W_, H_ = int(w * PM) - 2, int(h * PM); q = im.resize((W_, H_), Image.LANCZOS); e = np.asarray(q).astype(float); al = e[..., 3:] / 255; base = np.median(e[..., :3][al[..., 0] > .5], 0); e = e[..., :3] * al + base * .55 * (1 - al); n = tex.spec(int(w * 10), 1.9, 1, 60, n=512); n = cv2.resize(n.astype(np.float32), (W_, H_)); run = cv2.resize(np.clip(tex.streaks(int(w * 7), 60, 80, 460, 2, 9, n=512), 0, 1).astype(np.float32), (W_, H_)); e = e * (1 + .07 * n[..., None]) * (1 - .30 * run[..., None]); A.paste(Image.fromarray(np.clip(e, 0, 255).astype(np.uint8)), (int(x), 0)); J[bn] = [int(x), 0, W_, H_, round(w, 2), round(h, 2)]; x += w * PM
def put(n, im, x, y): A.paste(im, (x, y)); J[n] = [x, y, *im.size, 0, 0]
P = lambda f, s, box=None: Image.open(GAME + f'/tex/paris/{f}_c.jpg').convert('RGB').resize(s, Image.LANCZOS)
g = np.concatenate([np.asarray(P('con2', (170, 512))), np.asarray(P('bs3', (170, 170)))[np.arange(512) % 170], np.asarray(P('bl1', (172, 172)))[np.arange(512) % 172]], 1).astype(float); d = cv2.resize(tex.spec(3, 2, 1, 40, n=512).astype(np.float32), (512, 512)); st = np.clip(tex.streaks(9, 90, 100, 500, 2, 10, n=512), 0, 1); put('party', Image.fromarray(np.clip(g * (1 + .12 * d[..., None]) * (1 - .4 * st[..., None]), 0, 255).astype(np.uint8)), 0, 508)
put('slate', P('shin', (250, 250)), 516, 508); put('zinc', P('rmet', (250, 250)), 516, 764)
dm = Image.new('RGB', (120, 170), (176, 170, 158)); D = ImageDraw.Draw(dm); D.rectangle((14, 16, 106, 160), fill=(120, 114, 104)); D.rectangle((18, 20, 102, 160), fill=(16, 19, 22)); D.rectangle((57, 20, 63, 160), fill=(130, 124, 114)); D.rectangle((18, 84, 102, 88), fill=(130, 124, 114)); put('dormer', dm, 772, 508)
put('rubble', Image.open('/tmp/rubble.png').convert('RGB'), 900, 508)
def tower(seed, wall, frame, cols, glass):
    r = np.random.default_rng(seed); im = Image.new('RGB', (620, 250), wall); D = ImageDraw.Draw(im); cw, ch = 620 / cols, 50
    for j in range(5):
        for i in range(cols):
            x0, y0 = i * cw, j * ch; e_ = r.uniform(.45, 1.35); g_ = tuple(int(v * e_) for v in glass); u = r.random(); D.rectangle((x0 + 4, y0 + 9, x0 + cw - 4, y0 + ch - 9), fill=frame); D.rectangle((x0 + 6, y0 + 11, x0 + cw - 6, y0 + ch - 11), fill=(8, 8, 9) if u < .34 else (196, 140, 72) if u > .985 else g_)
            if u > .34: D.rectangle((x0 + 6, y0 + ch * .5, x0 + cw - 6, y0 + ch * .5 + 1), fill=frame)
        D.rectangle((0, j * ch, 620, j * ch + 2), fill=tuple(int(v * .7) for v in wall))
    q = np.asarray(im).astype(float); n = cv2.resize(tex.spec(seed, 1.9, 1, 50, n=512).astype(np.float32), (620, 250)); st = cv2.resize(np.clip(tex.streaks(seed + 1, 80, 100, 400, 2, 8, n=512), 0, 1).astype(np.float32), (620, 250)); return Image.fromarray(np.clip(q * (1 + .10 * n[..., None]) * (1 - .4 * st[..., None]), 0, 255).astype(np.uint8))
put('grid', tower(5, (142, 134, 122), (92, 88, 82), 16, (44, 52, 60)), 1416, 508); put('grid2', tower(8, (104, 74, 60), (120, 112, 100), 20, (38, 44, 50)), 1416, 764)
A.save(OUT); json.dump(J, open(OUT.replace('.png', '.json'), 'w')); print(A.size, J)
