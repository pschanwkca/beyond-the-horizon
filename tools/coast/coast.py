# The coast under the climb, as an aerial photograph that never was: the real shoreline of Cape Canaveral (GSHHG), a city that is not there,
# the launch centre, its roads and basins, marsh, beach ridges, surf, burnt quarters, craters. Three squares, each eight times wider than the last.
#   python3 coast.py <folder with p.pkl> <game folder> [a b c houses]
import numpy as np, ctypes, sys, os, pickle, math, json
import cairocffi as cairo, cv2
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
LAT0, LON0, X0 = 28.5245, -80.6264, 216.          # where on Earth the pad stands: at the head of the Banana River, looking down it
CC, SS = math.cos(math.radians(65)), math.sin(math.radians(65)); CX = 216.
LEV = dict(a=1200., b=9600., c=76800.)
f32 = np.float32; fp = np.ctypeslib.ndpointer(f32, flags='C'); up = np.ctypeslib.ndpointer(np.uint8, flags='C')

def xz(lon, lat): E = (np.asarray(lon) - LON0) * 111320 * math.cos(math.radians(LAT0)); N = (np.asarray(lat) - LAT0) * 110860; return E * CC - N * SS + X0, -E * SS - N * CC
def en(E, N): return E * CC - N * SS + X0, -E * SS - N * CC

# ---------- the shore ----------
def land(P, half, n):
    im = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im)
    for t, a, b in sorted(P, key=lambda q: q[0]):
        x, z = xz(b[:, 0], b[:, 1]); q = list(zip(((x - CX) / half * .5 + .5) * n, (z / half * .5 + .5) * n))
        if t in (1, 3): d.polygon(q, fill=255)
        else: d.polygon(q, fill=0)
    # what the shoreline file leaves out: the St. Johns in its marsh, thirty kilometres inland, and the round lakes of the old limestone
    r = np.random.default_rng(12); W = lambda p, w: d.line([(((x - CX) / half * .5 + .5) * n, (z / half * .5 + .5) * n) for x, z in p], fill=0, width=max(1, int(round(w / (2 * half) * n)))) if w > half / n else None
    riv = catmull([(-90000, 47000), (-72000, 45500), (-60000, 42500), (-50000, 40500), (-41000, 33500), (-30000, 29000), (-18000, 27500), (-6000, 30500), (8000, 30000), (20000, 33500), (34000, 34500), (48000, 38000), (62000, 40500), (90000, 45000)], 40); t = np.arange(len(riv)); m = np.c_[np.interp(t, np.arange(0, len(riv) + 9, 7), r.normal(0, 520, len(np.arange(0, len(riv) + 9, 7)))), np.interp(t, np.arange(0, len(riv) + 9, 5), r.normal(0, 700, len(np.arange(0, len(riv) + 9, 5))))]; W(riv + m, 240); W(riv + m[::-1] * 1.5 + [0, 500], 110); W(riv - m * 1.3 + [0, -900], 90)
    for i in range(150): x, z, R = r.uniform(-90000, 90000), r.uniform(36000, 90000), 110 + 900 * r.random() ** 3; q = np.arange(0, 6.28, .5); k = R * r.uniform(.75, 1.25, len(q)); d.polygon([(((x + math.cos(a) * b - CX) / half * .5 + .5) * n, ((z + math.sin(a) * b) / half * .5 + .5) * n) for a, b in zip(q, k)], fill=0)
    return np.asarray(im) > 0
def fields(P, lib):
    keep = []
    for i, (half, n) in enumerate(((11500., 2300), (90000., 3000))):
        L = land(P, half, n); px = 2 * half / n; sd = (cv2.distanceTransform(L.astype(np.uint8), cv2.DIST_L2, 5) - cv2.distanceTransform((~L).astype(np.uint8), cv2.DIST_L2, 5)) * px
        # the ocean is the water you meet first when you come in from the open sea (from -z)
        sea = np.logical_and.accumulate(~L, axis=0); 
        if i == 0: sea = (lambda big, n2, h2: big[np.clip(((np.arange(n) + .5) / n * 2 * half - half + h2) / (2 * h2) * n2, 0, n2 - 1).astype(int)][:, np.clip(((np.arange(n) + .5) / n * 2 * half - half + h2) / (2 * h2) * n2, 0, n2 - 1).astype(int)] & ~L)(np.logical_and.accumulate(~land(P, 90000., 3000), axis=0), 3000, 90000.) | sea
        o = (cv2.distanceTransform((~sea).astype(np.uint8), cv2.DIST_L2, 5) - cv2.distanceTransform(sea.astype(np.uint8), cv2.DIST_L2, 5)) * px
        sd, o = sd.astype(f32), o.astype(f32); keep.append((sd, o)); lib.field(i, sd, o, n, half, CX)
    return keep
def at(F, x, z, k=0):                               # distance to a shore at a point, for the plan
    for i, (half, n) in enumerate(((11500., 2300), (90000., 3000))):
        u, v = ((x - CX) / half * .5 + .5) * n, (z / half * .5 + .5) * n
        if 1 < u < n - 2 and 1 < v < n - 2: return float(F[i][k][int(v), int(u)])
    return 1e9

# ---------- the plan ----------
ASP, CON, GRA, SAN, WAT, GRS, PNT, CAR = range(8)
class Plan:
    def __init__(s, half, n):
        s.n, s.px = n, 2 * half / n; s.S = [cairo.ImageSurface(cairo.FORMAT_A8, n, n) for _ in range(8)]; s.C = []
        for q in s.S: c = cairo.Context(q); c.scale(n / (2 * half), n / (2 * half)); c.translate(half - CX, half); c.set_line_cap(cairo.LINE_CAP_BUTT); c.set_line_join(cairo.LINE_JOIN_ROUND); s.C.append(c)
        s.boxes = []
    def path(s, c, p, close=False):
        c.new_path(); c.move_to(*p[0]); [c.line_to(*q) for q in p[1:]]; close and c.close_path()
    def line(s, ch, p, w, dash=None, faint=1.):                         # nothing thinner than a pixel disappears, it only gets paler
        c = s.C[ch]; k = min(1, w / s.px) * faint; c.set_source_rgba(0, 0, 0, k); c.set_line_width(max(w, s.px)); c.set_dash(dash or []); s.path(c, p); c.stroke(); c.set_dash([])
    def poly(s, ch, p, a=1.): c = s.C[ch]; c.set_source_rgba(0, 0, 0, a); s.path(c, p, True); c.fill()
    def cut(s, ch, p): c = s.C[ch]; c.set_operator(cairo.OPERATOR_CLEAR); s.path(c, p, True); c.fill(); c.set_operator(cairo.OPERATOR_OVER)
    def disc(s, ch, x, z, r, a=1.): c = s.C[ch]; c.set_source_rgba(0, 0, 0, a); c.new_path(); c.arc(x, z, r, 0, 7); c.fill()
    def ring(s, ch, x, z, r, w): c = s.C[ch]; c.set_source_rgba(0, 0, 0, min(1, w / s.px)); c.set_line_width(max(w, s.px)); c.new_path(); c.arc(x, z, r, 0, 7); c.stroke()
    def road(s, p, w, verge=5., paint=True):
        s.line(GRS, p, w + 2 * verge, faint=.8); s.line(ASP, p, w)
        if paint: s.line(PNT, p, .25, [6, 9]); 
    def box(s, x, z, w, d, h, c, a=0.): s.boxes.append((x, z, w, d, h, c, a))
    def out(s): return np.stack([np.frombuffer(q.get_data(), np.uint8).reshape(s.n, -1)[:, :s.n] for q in s.S], -1).copy()
rect = lambda x, z, w, d, a=0.: [(x + u * w / 2 * math.cos(a) - v * d / 2 * math.sin(a), z + u * w / 2 * math.sin(a) + v * d / 2 * math.cos(a)) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
def catmull(p, k=10):
    p = np.asarray(p, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for i in range(1, len(q) - 2):
        for t in np.arange(k) / k: o.append(.5 * (2 * q[i] + (q[i + 1] - q[i - 1]) * t + (2 * q[i - 1] - 5 * q[i] + 4 * q[i + 1] - q[i + 2]) * t * t + (3 * q[i] - q[i - 1] - 3 * q[i + 1] + q[i + 2]) * t ** 3))
    return np.vstack([o, p[-1]])
def offs(p, o): p = np.asarray(p, float); d = np.gradient(p, axis=0); n = np.stack([-d[:, 1], d[:, 0]], 1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; return p + n * o

def coastline(F, x, side=-1):                        # z of the ocean beach at this x
    z = np.arange(-30000., 30000., 25.); v = np.array([at(F, x, q, 1) for q in z]); i = np.argmax(v > 0); return float(z[i])

def pad(P, x, z, r, out, big=False, a=0.):           # a launch complex: hardstand, flame trench, perimeter road, ponds, the road to it
    P.disc(GRS, x, z, r * 1.06, .9); P.ring(ASP, x, z, r, 7); P.disc(CON, x, z, r * (.40 if big else .34)); P.poly(CON, rect(x, z, r * .5, r * .5, a)); P.poly(ASP, rect(x + r * .05, z, r * .9, 12, a + 1.57)); 
    for k in range(5 if big else 3): q = a + .7 + k * 1.31; c, s = math.cos(q), math.sin(q); P.disc(CON, x + c * r * .72, z + s * r * .72, r * .09); P.line(ASP, [(x + c * r * .3, z + s * r * .3), (x + c * r * .72, z + s * r * .72)], 5); P.box(x + c * r * .72, z + s * r * .72, r * .10, r * .10, 7, (.42, .41, .39), q)
    P.poly(WAT, rect(x + r * .5, z + r * .45, r * .34, r * .2, a + .3)); P.box(x, z, 13, 13, 92 if big else 58, (.20, .10, .07), a); P.line(ASP, [(x + (out[0] - x) * t, z + (out[1] - z) * t) for t in (0, 1)], 8)

def plan(P, F):
    r = np.random.default_rng(7); cz = lambda x: coastline(F, x); H = P.px > 20
    # ---------- roads that everyone knows ----------
    boul = [(-10500, 0), (-960, 0)]; P.line(ASP, boul, 30); P.line(GRS, boul, 5)
    kenn = catmull([(-15000, 1500), (-9000, 760), (-3000, 640), (156, 640), (1300, 700), (2300, 1750), (3300, 2850), (5200, 4600), (7600, 6500), (10500, 8900), (15000, 12500), (22000, 15500)]); P.road(kenn, 22, 12)
    P.line(ASP, [(156, 640), (156, 40)], 14); P.line(ASP, [(300, 17), (156, 17)], 9)
    cape = catmull([(300, -62), (620, -560), (1700, -1700), (3000, -2500), (5400, -2900), (8200, -3300), (11500, -4100), (14500, -5000)]); P.road(cape, 15, 8)
    cause = [(6200, -2950), (5700, -1950), (4056, 1344), (3300, 2850)]; P.line(SAN, cause, 62); P.line(ASP, offs(cause, 7), 9); P.line(ASP, offs(cause, -7), 9)
    P.road(catmull([(3300, 2850), (1400, 6200), (300, 9200), (-2000, 13500)]), 18, 8); P.road([(-9000, 760), (-9400, 5200), (-10500, 11500)], 18, 8)
    for q in ([(-40000, 13500), (-16000, 12300), (0, 14800), (9000, 17200), (22000, 21500), (45400, 20500), (70000, 23500)], [(-40000, 21500), (-16000, 20500), (0, 21500), (23300, 27500), (50000, 29500), (72000, 30500)], [(300, 9200), (3000, 22000), (-6000, 40000), (-20000, 52000), (-32700, 66000)], [(45400, 20500), (30000, 40000), (0, 56000), (-32700, 66000)]): P.road(catmull(q), 26, 14)
    # along the beach: the old missile row, every pad with its own road
    xs = np.arange(-9400, 15000, 400.); zc = np.array([cz(x) for x in xs]); beach = np.c_[xs, zc]; row = np.c_[xs, zc + 1050]; P.road(row[:26], 9, 6); P.road(row[25:], 12, 7)
    for i, x in enumerate(np.arange(1900, 13600, 1040.)): z = float(np.interp(x, xs, zc)); pad(P, x, z + 470 + 60 * (i % 3), 105 + 45 * (i % 4 == 1), (x + 30, z + 1050), False, .4 * i)
    for x, R in ((-1700, 250), (520, 250)): z = float(np.interp(x, xs, zc)); pad(P, x, z + 620, R, (x, z + 1050), True, .2); w = catmull([(610, -190), (640, -700), (560, -2600), (300, -4600), (x, z + 1500), (x, z + 760)]); [P.line(GRA, offs(w, o), 12.5) for o in (-13, 13)]; P.line(GRS, w, 13)
    # the long runway, dead straight, a moat round it
    a = -.045; R_ = lambda u, v: (-3700 + u * math.cos(a) - v * math.sin(a), -3000 + u * math.sin(a) + v * math.cos(a)); q = lambda u0, v0, u1, v1: [R_(u0, v0), R_(u1, v0), R_(u1, v1), R_(u0, v1)]
    P.poly(GRS, q(-2700, -230, 2700, 230)); P.line(WAT, q(-2790, -300, 2790, 300) + [R_(-2790, -300)], 22); P.poly(ASP, q(-2500, -61, 2500, 61)); P.poly(CON, q(-2286, -45.7, 2286, 45.7)); P.line(PNT, [R_(-2200, 0), R_(2200, 0)], 1.1, [36, 24]); [P.poly(PNT, q(s * 2230 - 24, v - 1.4, s * 2230 + 24, v + 1.4)) for s in (-1, 1) for v in np.arange(-38, 39, 6.9)]; [P.poly(PNT, q(s * 1900 - 23, v - 4, s * 1900 + 23, v + 4)) for s in (-1, 1) for v in (-15, 15)]
    P.poly(CON, q(1500, 240, 1760, 420)); P.line(ASP, [R_(1630, 60), R_(1630, 240)], 23); P.line(ASP, [R_(1630, 420), (-1200, -1300), (300, -62)], 9); P.box(*R_(1560, 480), 120, 60, 24, (.40, .39, .37), a)
    # ditches: the marsh is ruled with them
    if not H:
        for k in range(46): x, z = r.uniform(-9000, 9400), r.uniform(-7200, -900); L = r.uniform(400, 1900); t = (0 if r.random() < .6 else 1.571) + a; P.line(WAT, [(x, z), (x + L * math.cos(t), z + L * math.sin(t))], r.uniform(5, 10)); P.line(SAN, [(x + 11, z + 9), (x + L * math.cos(t) + 11, z + L * math.sin(t) + 9)], 4)
    # ---------- the launch centre ----------
    P.poly(GRS, [(300, -600), (980, -640), (1000, -40), (820, 420), (300, 420)], .96)
    P.poly(CON, rect(610, -175, 190, 110, .2)); P.poly(CON, rect(655, -278, 290, 250, 2.45)); way = catmull([(610, -190), (566, -90), (560, 40), (574, 130), (590, 215)]); P.line(GRS, way, 62); [P.line(GRA, offs(way, o), 12.5) for o in (-13, 13)]
    x, z = 590, 215; P.disc(GRS, x, z, 215); P.ring(ASP, x, z, 205, 8); O = [(x + 118 * math.cos(t + .39 - .55), z + 118 * math.sin(t + .39 - .55)) for t in np.arange(8) * math.pi / 4]; P.poly(CON, O); P.poly(ASP, rect(x, z, 150, 18, -.55)); P.poly(ASP, rect(x + 85, z + 52, 70, 42, -.55)); P.poly(WAT, rect(x + 40, z + 165, 90, 34, .1)); P.disc(CON, 526, 110, 34); P.disc(CON, 486, 128, 14); P.disc(CON, 700, 128, 16)
    for q in ([(558, 17), (558, -60), (470, -60), (330, -60)], [(486, 128), (526, 110), (558, 60)], [(700, 128), (640, 100), (600, 90)], [(300, 17), (300, -240), (420, -250), (560, -230)], [(300, 17), (300, 260), (330, 300), (460, 290), (470, 210)], [(392, 172), (320, 172), (300, 160)], [(356, 262), (330, 262)], [(560, -230), (760, -520), (900, -560)], [(700, 128), (860, 60), (980, -80)], [(420, -250), (420, -80)], [(558, 17), (980, 17)]): P.line(ASP, q, 7.5); P.line(PNT, q, .22, [5, 8])
    P.disc(CON, 392, 172, 24); P.disc(CON, 356, 262, 24); P.poly(ASP, rect(430, 17, 262, 9)); 
    lots = [(345, -120, 44, 26), (395, -160, 40, 34), (350, -235, 64, 24), (470, -118, 60, 30), (345, 160, 40, 34), (485, 240, 30, 56), (322, 235, 40, 22), (520, -330, 90, 60), (480, -430, 150, 80), (760, -150, 60, 90), (640, -440, 120, 44)]
    for x, z, w, d in lots: P.poly(ASP, rect(x, z, w, d)); P.poly(CAR, rect(x, z, w - 5, d - 5), .5); [P.line(PNT, [(u, z - d / 2 + 2), (u, z + d / 2 - 2)], .12, faint=.7) for u in np.arange(x - w / 2 + 3, x + w / 2 - 2, 5.6)]
    # the basin where the barges came in, and their canal, straight down to the lagoon: it holds the light
    P.poly(WAT, [(800, -330), (985, -330), (985, -120), (800, -120)]); P.poly(CON, rect(792, -225, 14, 214)); P.line(SAN, [(985, -146), (1500, 2)], 66); P.line(WAT, [(975, -150), (1700, 60)], 42)
    for x, z, w, d, h, c in ((345, -150, 44, 18, 9, .5), (400, -118, 26, 30, 13, .34), (352, -210, 60, 22, 7, .31), (470, -90, 34, 16, 8, .5), (320, 118, 30, 46, 10, .35), (455, 226, 24, 60, 8, .5), (322, 205, 18, 26, 14, .27), (560, -360, 60, 24, 14, .40), (430, -345, 46, 70, 11, .30), (700, -420, 40, 26, 9, .42)): P.box(x, z, w, d, h, (c, c * .98, c * .94))
    P.box(650, -275, 165, 200, 158, (.30, .29, .275), 2.45 - 1.571); P.box(590, 215, 48, 42, 122, (.13, .12, .115), -.55); P.box(700, 128, 11, 11, 86, (.4, .4, .38)); P.box(512, 98, 19, 19, 24, (.5, .49, .47)); P.box(540, 122, 19, 19, 24, (.5, .49, .47))
    # harbour of the old port, piers into the lagoon
    for x, z, L, t in ((2300, 1240, 190, -1.0), (5200, 3900, 240, -.9), (7800, 6050, 260, -.9)): P.line(SAN, [(x, z), (x + L * math.cos(t), z + L * math.sin(t))], 6)

def urban(half, n):                                  # where people lived: blobs, minus the launch centre, the refuge and the runway
    g = CX - half + (np.arange(n) + .5) / n * 2 * half; h = -half + (np.arange(n) + .5) / n * 2 * half; X, Z = np.meshgrid(g, h); U = np.zeros((n, n), f32)
    for x, z, r, k in ((-2600, 1300, 4600, 1.), (-8800, 2300, 4600, .8), (3300, 4100, 1700, .62), (6300, 7200, 2600, .7), (-1200, 4200, 3200, .85), (-16200, 13300, 5200, .8), (-7000, 14500, 5000, .66), (1500, 16000, 4600, .7), (9100, 17700, 5600, .9), (12000, 10600, 4200, .72), (18000, 13600, 4600, .7), (23300, 22500, 7000, .75), (21000, 8900, 3000, .9), (29000, 11300, 3000, .8), (38000, 14200, 3400, .75), (45400, 20600, 9500, .95), (56000, 24500, 9000, .8), (66000, 25500, 7000, .6), (-32700, 66000, 21000, 1.1), (-20000, 52000, 9000, .7), (-54000, 44000, 9000, .7), (-44000, 38000, 6000, .5), (-62000, 16000, 6000, .6)): U = np.maximum(U, k * np.clip(1.25 - np.hypot(X - x, Z - z) / r, 0, 1) ** .8)
    w = 150 * np.sin(X / 410.) + 90 * np.sin(X / 173. + 1) + 60 * np.sin((X + Z) / 97.); sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
    k = sm(-1250, -470, Z + w * sm(-430, -700, Z)) * np.where(X > 100, sm(760, 1250, Z + w) + (X < 157) * (np.abs(Z) < 700), 1); k = np.maximum(np.clip(k, 0, 1), np.abs(X) > 15500); return (U * k).astype(f32)

def lib():
    L = ctypes.CDLL(os.environ.get('COAST_SO', '/home/claude/geo/coast.so')); i, f = ctypes.c_int, ctypes.c_float
    L.field.argtypes = [i, fp, fp, i, f, f]; L.render.argtypes = [i, f, f, i, fp, up, fp, fp, fp, fp, fp, fp]; L.shade.argtypes = [i, f, fp, fp, fp, i]; L.houses.argtypes = [f, f, f, f, f, f, f, i, fp, up, fp, i]; return L
def boxes(P, half, n, C, h, nl, wt):                 # the few big things the plan knows by name
    for x, z, w, d, H_, c, a in P.boxes:
        m = np.zeros((n, n), np.uint8); q = np.array([(((u - CX) / half * .5 + .5) * n * 16, (v / half * .5 + .5) * n * 16) for u, v in rect(x, z, w, d, a)]).round().astype(np.int32); cv2.fillPoly(m, [q], 255, cv2.LINE_AA, 4); y, xx = np.nonzero(m)
        if not len(y): continue
        k = m[y, xx] / 255.; C[y, xx] = C[y, xx] * (1 - k[:, None]) + np.array(c) * k[:, None]; h[y, xx] = np.maximum(h[y, xx], H_ * k); nl[y, xx] = nl[y, xx] * (1 - k) + .21 * k; wt[y, xx] *= 1 - k
def square(L, F, P0, key, n=4096, ss=2):
    half = LEV[key]; P = Plan(half, n); plan(P, F); pl = P.out(); u = urban(half, n); z = lambda c=1: np.zeros((n, n, c) if c > 1 else (n, n), f32); C, h, nl, wt, lm, fr = z(3), z(), z(), z(), z(), z()
    L.render(n, half, CX, ss, u, pl, C, h, nl, wt, lm, fr); boxes(P, half, n, C, h, nl, wt); px = 2 * half / n; vis = z(); T = np.tan(np.radians(np.linspace(9.6, 14.4, 7))).astype(f32); L.shade(n, px, h, vis, T, 7)
    if key == 'c': vis = .8 * vis + .2 * vis.mean()
    ao = np.clip(1 - np.maximum(cv2.GaussianBlur(np.clip(h, -5, 40), (0, 0), max(.6, 7 / px)) - np.clip(h, -5, 40), 0) / 26, .35, 1)
    return dict(C=C, h=h, s=nl * vis, wt=wt, lm=lm, fr=fr, ao=ao, plan=pl, urb=u, half=half, n=n)
KEY, AMB = np.array([2.4, 1.55, .95]), np.array([.20, .165, .16])
def shot(D, fn, size=1024, box=None):               # as it would look with nothing in the way
    c = D['C'] * (KEY * D['s'][..., None] * 1.6 + AMB * D['ao'][..., None] * 1.6) + np.array([1., .62, .30]) * D['lm'][..., None] * .5 + np.array([1.6, .45, .08]) * D['fr'][..., None]; w = D['wt'][..., None]; c = c + w * np.array([.05, .035, .022])
    if box: x0, z0, x1, z1 = box; n, h = D['n'], D['half']; i = lambda v, c0: int((v - c0 + h) / (2 * h) * n); c = c[i(z0, 0):i(z1, 0), i(x0, CX):i(x1, CX)]
    c = cv2.resize(c.astype(f32), (size, int(size * c.shape[0] / c.shape[1])), interpolation=cv2.INTER_AREA); c = c * 2.2; c = c / (1 + c); Image.fromarray((np.clip(c, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(fn, quality=93)
if __name__ == '__main__':
    geo = sys.argv[1]; what = sys.argv[3:] or ['a', 'b', 'c']; P = pickle.load(open(geo + '/p.pkl', 'rb')); L = lib(); F = fields(P, L)
    for k in what:
        if k in LEV: D = square(L, F, P, k, int(os.environ.get('N', 4096)), 3 if k == 'c' else 2); np.savez(f'{geo}/{k}.npz', **D); shot(D, f'{geo}/{k}.jpg', 1400); print(k, {q: (round(float(v.min()), 3), round(float(v.max()), 3), round(float(v.mean()), 3)) for q, v in D.items() if hasattr(v, 'dtype') and v.dtype == f32}, flush=True)

# ---------- what the game loads ----------
def pack(D, key, game, size):
    half, n = D['half'], D['n']; rs = lambda a: cv2.resize(a.astype(f32), (size, size), interpolation=cv2.INTER_AREA); C = rs(D['C'] * D['ao'][..., None]); s = rs(D['s']); w = rs(D['wt']); g = np.clip(np.where(rs(D['fr']) > rs(D['lm']) * .6, .5 + .5 * np.clip(rs(D['fr']) * 1.3, 0, 1), .5 * np.clip(rs(D['lm']) * 1.4, 0, 1)), 0, 1); g = np.where((rs(D['fr']) < .03) & (rs(D['lm']) < .02), 0, g)
    o = f'{game}/tex/coast'; os.makedirs(o, exist_ok=True); Image.fromarray((np.sqrt(np.clip(C / .5, 0, 1)) * 255 + .5).astype(np.uint8)).save(f'{o}/{key}_c.webp', quality=int(os.environ.get('QC', 74)), method=6)
    d = (np.stack([np.clip(s / .8, 0, 1), w, g], -1) * 255 + .5).astype(np.uint8); cv2.imwrite(f'{o}/{key}_d.jpg', d[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, int(os.environ.get('QD', 74)), cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]); print(key, [os.path.getsize(f'{o}/{key}_{x}') // 1024 for x in ('c.webp', 'd.jpg')], 'KB', flush=True)
def houses(L, F, game, reach=3400.):                 # the walls of the city, for as long as you are low enough to see them
    half, n = 9600., 2048; P = Plan(half, n); plan(P, F); pl = P.out(); u = urban(half, n); out = np.zeros((60000, 10), f32); k = L.houses(CX - reach, CX + reach * .85, -1300., reach, 5., half, CX, n, u, pl, out, 60000); A = out[:k]
    x, z = A[:, 0], A[:, 1]; keep = ~((x > -452) & (x < 230) & (np.abs(z) > 48) & (np.abs(z) < 502)) & ~((x > -52) & (x < 160) & (np.abs(z) < 70)) & ~((np.abs(z) < 24) & (x > -900)) & (np.hypot(x - 216, z) < reach) & (A[:, 5] > 2); A = A[keep]; r = np.hypot(A[:, 0] - 216, A[:, 1]); small = A[:, 5] < 7; A = A[~small | (r < 1900)]; r = np.hypot(A[:, 0] - 216, A[:, 1]); A = A[np.argsort(r)]
    q = np.zeros((len(A), 12), np.uint8).view(np.uint8); I = np.zeros((len(A), 6), '<i2'); I[:, 0] = np.round((A[:, 0] - 216) * 4); I[:, 1] = np.round(A[:, 1] * 4); I[:, 2] = np.round(A[:, 2] * 40); I[:, 3] = np.round(A[:, 3] * 40); I[:, 4] = np.round(A[:, 4] * 10000); I[:, 5] = np.round(A[:, 5] * 40); c = np.clip(np.sqrt(A[:, 6:9] / .5) * 255, 0, 255).astype(np.uint8); s = A[:, 9].astype(np.uint8)[:, None]; b = np.concatenate([I.view(np.uint8).reshape(len(A), 12), c, s], 1); open(f'{game}/mdl/coast.bin', 'wb').write(np.array([len(A)], '<u4').tobytes() + b.tobytes()); print('houses', len(A), 'states', np.bincount(A[:, 9].astype(int)), len(b.tobytes()) // 1024, 'KB')
def woods(L, F, game):
    half, n = 1200., 2048; P = Plan(half, n); plan(P, F); pl = P.out(); u = urban(half, n); out = np.zeros((60000, 3), f32); L.trees.argtypes = [ctypes.c_float] * 6 + [ctypes.c_int, fp, up, fp, ctypes.c_int]; k = L.trees(-300., 1250., -1000., 1100., half, CX, n, u, pl, out, 60000); A = out[:k]; A = A[~((A[:, 0] > 150) & (A[:, 0] < 304) & (np.abs(A[:, 1]) < 66)) & ~((A[:, 0] < 160) & (np.abs(A[:, 1]) < 505))]; r = np.hypot(A[:, 0] - 216, A[:, 1]); A = A[np.argsort(r)]; I = np.zeros((len(A), 3), '<i2'); I[:, 0] = np.round((A[:, 0] - 216) * 16); I[:, 1] = np.round(A[:, 1] * 16); I[:, 2] = np.round(A[:, 2] * 4000); open(f'{game}/mdl/woods.bin', 'wb').write(np.array([len(A)], '<u4').tobytes() + I.tobytes()); print('trees', k, len(A))
if __name__ == '__main__' and len(sys.argv) > 2 and not os.environ.get('NOPACK'):
    game = sys.argv[2]
    for k in what:
        if k in LEV: pack(dict(np.load(f'{geo}/{k}.npz')), k, game, 2048 if k != 'c' else 2048)
    if 'houses' in what: houses(L, F, game); woods(L, F, game)
