# Everything printed or lit from behind in the built rooms: one sheet per room.   python3 art.py shop|lab <out.png>
import sys, os, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D = '/usr/share/fonts/opentype/noto/'; AD = os.environ.get('ADS', '/home/claude/b/ad/')
def F(size, w='Regular', serif=False):
    p = D + ('NotoSerifCJK-' if serif else 'NotoSansCJK-') + w + '.ttc'; p = p if os.path.exists(p) else D + 'NotoSansCJK-Regular.ttc'
    for i in range(12):
        f = ImageFont.truetype(p, size, index=i)
        if f.getname()[0].endswith(('CJK HK', 'CJK TC')): return f
    return ImageFont.truetype(p, size)
def T(d, xy, s, size, c, w='Regular', a='la', sp=0, serif=False):   # letterspacing in pixels
    f = F(size, w, serif)
    if not sp: d.text(xy, s, font=f, fill=c, anchor=a); return
    L = sum(d.textlength(q, font=f) + sp for q in s) - sp; x = xy[0] - (L if a[0] == 'r' else L / 2 if a[0] == 'm' else 0)
    for q in s: d.text((x, xy[1]), q, font=f, fill=c, anchor='l' + a[1]); x += d.textlength(q, font=f) + sp
def grade(im, gain=1., sat=1., con=1., warm=0.):
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255; l = a.mean(-1, keepdims=True); a = l + (a - l) * sat; a = (a - .5) * con + .5; a = a * gain * np.array([1 + warm, 1, 1 - warm]); return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
def fade(im, box, c, k, vertical=True):                                # a soft dark patch so type reads on a photograph
    a = np.asarray(im).astype(np.float32); x0, y0, x1, y1 = box; h, w = y1 - y0, x1 - x0; g = np.linspace(k[0], k[1], h if vertical else w)[(slice(None), None) if vertical else (None, slice(None))]; a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1 - g[..., None]) + np.array(c) * g[..., None]; return Image.fromarray(a.astype(np.uint8))
def shop():
    S = Image.new('RGB', (2048, 2048), (20, 20, 22)); W = (240, 238, 232)
    p = grade(Image.open(AD + 'pan.png'), 1.10, 1.12, 1.12); p = fade(p, (0, 0, 2048, 520), (30, 18, 12), (.42, 0)); d = ImageDraw.Draw(p); T(d, (120, 104), 'STELLAR', 40, W, 'Light', sp=22); T(d, (112, 158), '下一步，喺火星。', 132, W, 'Medium'); T(d, (120, 336), 'EVA-9　二百四十小時　負八十五度到一百二十度', 40, (232, 214, 196), 'Light', sp=5); S.paste(p, (0, 0))
    a = grade(Image.open(AD + 'a.png').resize((512, 768), Image.LANCZOS), 1.08, 1.1, 1.14); a = fade(a, (0, 0, 512, 300), (26, 16, 11), (.55, 0)); d = ImageDraw.Draw(a); T(d, (34, 34), 'EVA-9', 84, W, 'Light', sp=4); T(d, (38, 146), '去火星，著得舒服啲', 30, W, 'Regular', sp=2); T(d, (38, 732), '公元 3385 年夏季系列', 17, W, 'Light', 'lb', sp=2); S.paste(a, (0, 1024))
    b = grade(Image.open(AD + 'b.png').resize((512, 768), Image.LANCZOS), 1.05, 1.05, 1.16); b = fade(b, (0, 540, 512, 768), (14, 10, 9), (0, .72)); d = ImageDraw.Draw(b); T(d, (34, 632), 'ORBIT 3', 60, W, 'Light', sp=3); T(d, (38, 712), '輕過羽毛嘅頭盔', 27, W, 'Regular', sp=2); S.paste(b, (512, 1024))
    s = Image.new('RGB', (384, 240), (9, 13, 18)); d = ImageDraw.Draw(s); T(d, (18, 14), '星環太空衣', 19, W, 'Medium'); T(d, (366, 16), '06:14', 17, (140, 150, 160), a='ra'); d.line((18, 48, 366, 48), fill=(40, 52, 64))
    for i, (n, q) in enumerate((('EVA-9 太空衣　M', '0'), ('ORBIT 3 頭盔', '0'), ('手套　加熱', '0'))): T(d, (18, 60 + i * 28), n, 16, (190, 196, 202)); T(d, (366, 60 + i * 28), q, 16, (190, 196, 202), a='ra')
    d.rectangle((18, 160, 366, 222), fill=(180, 62, 24)); T(d, (192, 191), '全部免費，拎咗就走', 24, W, 'Medium', 'mm'); S.paste(s, (1024, 1024))
    e = Image.new('RGB', (384, 160), (6, 70, 38)); d = ImageDraw.Draw(e); T(d, (40, 78), '出口', 78, (216, 255, 230), 'Bold', 'lm'); T(d, (346, 80), 'EXIT', 58, (216, 255, 230), 'Medium', 'rm'); S.paste(e, (1408, 1024))
    v = Image.new('RGB', (512, 256), (196, 66, 24)); d = ImageDraw.Draw(v); T(d, (256, 82), '撤離季', 70, W, 'Bold', 'mm', 6); T(d, (256, 172), '全場免費　一人一件', 36, W, 'Regular', 'mm', 2); S.paste(v, (1024, 1280))
    t = Image.new('RGB', (256, 128), (238, 236, 230)); d = ImageDraw.Draw(t); T(d, (18, 14), 'ORBIT 3', 30, (20, 20, 22), 'Medium'); T(d, (18, 60), '1.1 公斤　金膜面罩', 17, (80, 80, 84)); T(d, (18, 86), '免費', 24, (190, 60, 20), 'Bold'); S.paste(t, (1536, 1280))
    q = Image.new('RGB', (256, 384), (10, 12, 15)); d = ImageDraw.Draw(q); T(d, (20, 24), '尺碼', 40, W, 'Light'); [T(d, (20, 100 + i * 46), n, 24, (150, 156, 162)) for i, n in enumerate(('XS', 'S', 'M', 'L', 'XL'))]; S.paste(q, (1792, 1024))
    for i, (bg, n, sub, c) in enumerate((((226, 224, 218), 'GLOVE', '加熱手套', (24, 24, 26)), ((196, 74, 26), 'EVA-9', '內膽', (246, 240, 232)), ((30, 34, 42), 'BOOT', '磁力靴', (226, 228, 232)), ((214, 218, 222), 'O2', '後備氧氣　四十分鐘', (30, 60, 96)))):
        x = Image.new('RGB', (256, 256), bg); d = ImageDraw.Draw(x); T(d, (22, 18), 'STELLAR', 15, c, 'Light', sp=5); T(d, (20, 92), n, 52, c, 'Medium'); T(d, (22, 164), sub, 20, c); d.rectangle((22, 216, 234, 218), fill=c); T(d, (22, 224), '星環太空衣', 13, c); S.paste(x, (1024 + 256 * i, 1536))
    g = Image.new('RGB', (256, 256), (232, 230, 224)); d = ImageDraw.Draw(g); d.ellipse((92, 62, 164, 134), outline=(28, 28, 30), width=4); d.arc((60, 78, 196, 118), 200, 520, fill=(28, 28, 30), width=4); T(d, (128, 172), '星環', 34, (28, 28, 30), 'Medium', 'mm', 6); T(d, (128, 206), 'STELLAR SUITS', 14, (28, 28, 30), 'Light', 'mm', 3); S.paste(g, (1024, 1792))
    return S
def wobble(im, amp=2.2, sc=26, seed=3):                                # type made to look written by hand: every letter pushed about a little
    a = np.asarray(im); h, w = a.shape[:2]; r = np.random.default_rng(seed); g = lambda: cv2.GaussianBlur(cv2.resize(r.normal(size=(h // sc + 3, w // sc + 3)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC), (0, 0), 3) * amp; y, x = np.mgrid[0:h, 0:w].astype(np.float32); return Image.fromarray(cv2.remap(a, x + g(), y + g(), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE))
def scope(size, seed, title, lines, warm=False):
    w, h = size; s = Image.new('RGB', size, (5, 9, 13)); d = ImageDraw.Draw(s); r = np.random.default_rng(seed); W = (232, 236, 238); c = (255, 176, 96) if warm else (142, 201, 255); T(d, (14, 8), title, 19, W, 'Medium'); T(d, (w - 14, 10), '06:18:%02d' % r.integers(60), 15, (120, 132, 142), a='ra')
    for x in range(14, w - 180, 40): d.line((x, 42, x, h - 40), fill=(20, 32, 42))
    for y in range(42, h - 38, 28): d.line((14, y, w - 190, y), fill=(20, 32, 42))
    for q, col in ((0, c), (1, (255, 194, 122)), (2, (120, 230, 170))):
        y = h * (.35 + .16 * q); P = []
        for x in range(14, w - 190, 3): y += r.normal(0, 3.4) + (h * (.35 + .16 * q) - y) * .06 - (18 * np.exp(-((x - w * .3) / 18) ** 2) if q == 0 else 0); P.append((x, y))
        d.line(P, fill=col, width=2)
    for i, (n, v) in enumerate(lines): T(d, (w - 172, 48 + i * 40), n, 14, (128, 140, 150)); T(d, (w - 172, 64 + i * 40), v, 19, W, 'Medium')
    T(d, (14, h - 28), 'NASA 東岸發射站　七號樓', 13, (92, 104, 114)); return s
def lab():
    S = Image.new('RGB', (2048, 2048), (24, 25, 27)); W = (240, 240, 236)
    S.paste(scope((512, 320), 1, 'RJ-7 推進', (('左樽壓力', '27.4 MPa'), ('右樽壓力', '27.1 MPa'), ('推力上限', '3,800 N'), ('燃料', '100 %'), ('狀態', '隨時起飛'))), (0, 0)); S.paste(scope((512, 320), 2, '等離子護盾', (('線圈電流', '4.10 kA'), ('磁場', '1.8 T'), ('熱流上限', '9.4 MW/m²'), ('自檢', '通過'), ('最後試飛', '3371.10.02')), True), (512, 0)); S.paste(scope((512, 320), 3, '東岸地震網', (('最大', '8.9'), ('過去一小時', '214 次'), ('海面', '−6.2 m'), ('重力', '0.86 g'), ('趨勢', '惡化'))), (1024, 0))
    e = Image.new('RGB', (512, 320), (64, 8, 6)); d = ImageDraw.Draw(e); d.rectangle((0, 0, 512, 64), fill=(200, 40, 26)); T(d, (256, 32), '全球緊急撤離', 34, W, 'Bold', 'mm', 4); T(d, (256, 132), '所有人員即刻離開', 40, (255, 214, 200), 'Medium', 'mm'); T(d, (256, 190), '39 號發射台　最後登船 06:20', 25, (255, 170, 150), 'Regular', 'mm'); T(d, (256, 262), 'EVACUATE NOW', 40, W, 'Black', 'mm', 5); S.paste(e, (1536, 0))
    # the way out, as a wall map
    m = Image.new('RGB', (512, 512), (226, 226, 218)); d = ImageDraw.Draw(m); d.rectangle((0, 0, 512, 54), fill=(24, 92, 58)); T(d, (18, 27), '疏散路線　七號樓', 27, W, 'Bold', 'lm'); d.rectangle((60, 130, 330, 370), outline=(40, 44, 48), width=5); d.rectangle((250, 130, 330, 210), outline=(40, 44, 48), width=3); d.ellipse((165, 225, 215, 275), outline=(40, 44, 48), width=3); T(d, (190, 250), 'RJ-7', 15, (40, 44, 48), 'Medium', 'mm'); d.line((60, 250, 20, 250), fill=(24, 140, 80), width=9); d.polygon([(8, 250), (30, 234), (30, 266)], fill=(24, 140, 80)); d.line((230, 250, 70, 250), fill=(24, 140, 80), width=5); T(d, (360, 140), '你喺呢度', 20, (190, 40, 30), 'Medium'); d.ellipse((342, 146, 356, 160), fill=(190, 40, 30)); [T(d, (360, 200 + i * 34), t, 17, (60, 62, 66)) for i, t in enumerate(('一　唔好搭升降機', '二　去西門集合', '三　數齊人先走'))]; T(d, (60, 420), '集合點：西閘停車場', 24, (40, 44, 48), 'Medium'); T(d, (60, 456), 'Assembly point: west gate', 17, (90, 94, 98)); S.paste(m, (0, 320))
    # the whiteboard, left as it was
    b = Image.new('RGB', (1024, 512), (232, 234, 233)); d = ImageDraw.Draw(b); K, Rr, Bl = (32, 34, 60), (180, 34, 30), (26, 74, 160); T(d, (44, 34), 'RJ-7 第 31 次試飛　維加', 40, K); d.line((44, 92, 560, 96), fill=K, width=3); [T(d, (54, 116 + i * 48), t, 30, K, 'Light') for i, t in enumerate(('推力　2 × 1,900 N', '護盾　要行先過 1,200 m/s', '停喺 100 km，唔好貪高', '落返嚟記得還電筒'))]
    d.arc((610, 90, 960, 440), 180, 300, fill=Bl, width=4); d.line((610, 265, 980, 265), fill=K, width=2); d.line((610, 265, 700, 130), fill=Rr, width=3); T(d, (712, 118), 'v', 30, Rr, 'Light'); T(d, (640, 276), '海平面', 22, K, 'Light'); T(d, (860, 110), '80 km', 24, Bl, 'Light'); T(d, (590, 350), '大細爭　≈　v³', 34, K, 'Light'); T(d, (54, 372), '維加：樽仔入滿咗，插匙就飛得。', 36, Rr); T(d, (54, 424), '我哋去咗 39 號台。你要嚟呀。　阿敏', 36, Rr); b = wobble(b, 3.2, 22); d = ImageDraw.Draw(b); r = np.random.default_rng(8); [d.line([(int(x), int(y)), (int(x + r.normal(0, 60)), int(y + r.normal(0, 12)))], fill=(214, 217, 217), width=int(r.integers(6, 26))) for x, y in zip(r.uniform(560, 1000, 26), r.uniform(380, 500, 26))]; S.paste(b, (512, 320))
    # a notice board: rota, a broken coffee machine, a child's rocket
    n = Image.new('RGB', (512, 512), (150, 112, 74)); a = np.asarray(n).astype(int) + np.random.default_rng(5).integers(-16, 16, (512, 512, 1)); n = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(n)
    def paper(x, y, w, h, c, rot, f): q = Image.new('RGBA', (w, h), (*c, 255)); f(ImageDraw.Draw(q), w, h); q = q.rotate(rot, expand=True, resample=Image.BICUBIC); sh = Image.new('RGBA', q.size, (0, 0, 0, 0)); sh.putalpha(q.getchannel('A').point(lambda v: v // 3)); n.paste(sh, (x + 4, y + 5), sh); n.paste(q, (x, y), q); ImageDraw.Draw(n).ellipse((x + q.size[0] // 2 - 5, y + 6, x + q.size[0] // 2 + 5, y + 16), fill=(190, 40, 34))
    def rota(d, w, h): T(d, (14, 20), '試飛更表', 24, (30, 30, 34), 'Medium'); [d.line((14, 62 + i * 26, w - 14, 62 + i * 26), fill=(180, 180, 176)) for i in range(6)]; [T(d, (16, 66 + i * 26), t, 16, (40, 44, 50)) for i, t in enumerate(('一　維加', '二　阿敏', '三　祖兒', '四　維加', '五　休息'))]
    def coffee(d, w, h): T(d, (w // 2, 38), '咖啡機又壞咗', 25, (30, 30, 34), 'Medium', 'mm'); T(d, (w // 2, 76), '唔好再拍佢', 20, (180, 40, 30), 'Regular', 'mm')
    def kid(d, w, h): d.polygon([(w * .5, 20), (w * .62, 70), (w * .62, 140), (w * .38, 140), (w * .38, 70)], outline=(200, 40, 40), width=5); d.ellipse((w * .43, 74, w * .57, 100), outline=(40, 90, 200), width=4); d.line((w * .42, 144, w * .36, 176), fill=(240, 150, 20), width=6); d.line((w * .5, 144, w * .5, 186), fill=(240, 150, 20), width=6); d.line((w * .58, 144, w * .64, 176), fill=(240, 150, 20), width=6); T(d, (w // 2, h - 26), '爸爸架火箭', 22, (60, 60, 160), 'Regular', 'mm')
    def lost(d, w, h): T(d, (w // 2, 30), '尋貓', 28, (30, 30, 34), 'Bold', 'mm'); d.ellipse((w * .3, 56, w * .7, 116), fill=(60, 56, 52)); d.polygon([(w * .33, 70), (w * .36, 44), (w * .46, 60)], fill=(60, 56, 52)); d.polygon([(w * .67, 70), (w * .64, 44), (w * .54, 60)], fill=(60, 56, 52)); T(d, (w // 2, 140), '叫「軌道」，會應', 17, (40, 44, 50), 'Regular', 'mm')
    paper(26, 30, 190, 210, (238, 236, 226), 3, rota); paper(248, 26, 230, 110, (250, 232, 130), -4, coffee); paper(270, 180, 190, 236, (244, 244, 240), 4, kid); paper(40, 290, 200, 170, (232, 238, 240), -3, lost); S.paste(n, (1536, 320))
    y = 832
    for i, t in enumerate(('維加', '阿敏', '祖兒', '奧卡福', '林', '桑托斯', '貝克', '周')): q = Image.new('RGB', (128, 48), (226, 226, 220)); T(ImageDraw.Draw(q), (64, 24), t, 27, (28, 30, 34), 'Medium', 'mm'); S.paste(q, (i * 128, y))
    def sign(x, y, w, h, bg, a, b2, fg=(250, 250, 246), k=.40, bar=None):
        q = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(q); d.rectangle((5, 5, w - 6, h - 6), outline=fg, width=3); T(d, (w / 2, h * .42), a, int(h * k), fg, 'Bold', 'mm', 2); T(d, (w / 2, h * .78), b2, int(h * .15), fg, 'Medium', 'mm', 2); S.paste(q, (x, y))
    sign(1024, 832, 512, 160, (188, 34, 26), '高壓電　危險', 'DANGER  HIGH VOLTAGE'); sign(1536, 832, 512, 160, (22, 62, 134), '必須佩戴聽力保護', 'HEARING PROTECTION REQUIRED', k=.30); sign(0, 896, 512, 160, (10, 96, 54), '出口　EXIT', 'WEST GATE', k=.44); sign(512, 896, 512, 160, (214, 150, 20), '測試進行中', 'TEST IN PROGRESS　KEEP CLEAR', (24, 22, 18))
    # panels: a switchboard, a server, a gauge face, a crate stencil
    p = Image.new('RGB', (512, 512), (120, 126, 128)); d = ImageDraw.Draw(p); r = np.random.default_rng(4); d.rectangle((10, 10, 502, 502), outline=(70, 74, 76), width=4)
    for i in range(4): d.ellipse((34 + i * 118, 34, 128 + i * 118, 128), fill=(236, 236, 228), outline=(40, 42, 44), width=5); a = r.uniform(-2.4, -.7); d.line((81 + i * 118, 81, 81 + i * 118 + 36 * np.cos(a), 81 + 36 * np.sin(a)), fill=(190, 30, 24), width=4); [d.line((81 + i * 118 + 40 * np.cos(t), 81 + 40 * np.sin(t), 81 + i * 118 + 45 * np.cos(t), 81 + 45 * np.sin(t)), fill=(30, 30, 30), width=2) for t in np.linspace(-3.7, .56, 11)]
    for j in range(4):
        for i in range(8): x, yy = 34 + i * 57, 160 + j * 84; on = r.random() < .5; d.rounded_rectangle((x, yy, x + 40, yy + 58), 5, fill=(36, 38, 40)); d.rounded_rectangle((x + 10, yy + (8 if on else 28), x + 30, yy + (30 if on else 50)), 3, fill=(196, 198, 196)); d.ellipse((x + 14, yy - 14, x + 26, yy - 3), fill=[(60, 200, 110), (220, 60, 40), (70, 70, 66)][int(r.integers(3))])
    S.paste(p, (0, 1056))
    v = Image.new('RGB', (256, 512), (18, 19, 21)); d = ImageDraw.Draw(v)
    for j in range(16): yy = 8 + j * 31; d.rectangle((8, yy, 248, yy + 27), fill=(34, 36, 39), outline=(8, 8, 9)); [d.line((60 + q * 5, yy + 5, 60 + q * 5, yy + 22), fill=(16, 17, 18)) for q in range(24)]; [d.rectangle((14 + q * 9, yy + 11, 18 + q * 9, yy + 15), fill=[(70, 230, 140), (70, 230, 140), (255, 176, 60), (30, 32, 34)][int(r.integers(4))]) for q in range(4)]
    S.paste(v, (512, 1056))
    q = Image.new('RGB', (256, 512), (18, 19, 21)); d = ImageDraw.Draw(q); [d.rectangle((14 + (i % 4) * 9, 8 + (i // 4) * 31 + 11, 18 + (i % 4) * 9, 8 + (i // 4) * 31 + 15), fill=(0, 0, 0)) for i in range(64)]; S.paste(q, (768, 1056))
    ph = grade(Image.open(AD + 'pan.png').crop((1330, 300, 1930, 1000)).resize((220, 256), Image.LANCZOS), 1.05, 1.0, 1.05); f = Image.new('RGB', (256, 320), (240, 238, 232)); f.paste(ph, (18, 18)); T(ImageDraw.Draw(f), (128, 297), '同萊拉　3371', 22, (50, 54, 90), 'Light', 'mm'); S.paste(wobble(f, 1.0), (1024, 992))
    z = Image.new('RGB', (512, 512), (196, 200, 204)); d = ImageDraw.Draw(z); T(d, (256, 236), '07', 420, (30, 48, 92), 'Black', 'mm'); S.paste(z, (1280, 992))
    z = Image.new('RGB', (256, 576), (18, 38, 92)); d = ImageDraw.Draw(z); d.rectangle((0, 0, 256, 18), fill=(226, 170, 60)); d.rectangle((0, 558, 256, 576), fill=(226, 170, 60)); d.ellipse((48, 70, 208, 230), outline=(238, 236, 228), width=6); d.arc((20, 110, 236, 190), 160, 380, fill=(226, 70, 44), width=7); d.polygon([(128, 92), (142, 140), (142, 186), (114, 186), (114, 140)], fill=(238, 236, 228)); d.polygon([(118, 190), (138, 190), (128, 220)], fill=(240, 150, 40)); T(d, (128, 306), 'RJ-7', 74, (238, 236, 228), 'Black', 'mm'); T(d, (128, 374), '一個人', 40, (238, 236, 228), 'Medium', 'mm', 6); T(d, (128, 428), '都去得', 40, (238, 236, 228), 'Medium', 'mm', 6); T(d, (128, 506), 'NASA　3370', 24, (226, 170, 60), 'Regular', 'mm', 3); S.paste(z, (1792, 992))
    z = Image.new('RGB', (1024, 256), (16, 20, 26)); d = ImageDraw.Draw(z); T(d, (512, 96), 'RJ-7 火箭背包實驗室', 88, (244, 240, 232), 'Medium', 'mm', 4); T(d, (512, 188), 'ROCKET PACK LABORATORY   BUILDING 07', 34, (142, 201, 255), 'Regular', 'mm', 6); S.paste(z, (0, 1568))
    z = Image.new('RGB', (1024, 256), (66, 66, 64)); d = ImageDraw.Draw(z); T(d, (60, 122), 'NASA', 190, (232, 230, 222), 'Black', 'lm', 6); T(d, (640, 86), '東岸發射站', 62, (232, 230, 222), 'Medium', 'lm', 4); T(d, (642, 168), 'EAST COAST LAUNCH SITE', 26, (200, 198, 190), 'Regular', 'lm', 2); S.paste(z, (1024, 1568))
    z = Image.new('RGB', (512, 224), (176, 150, 104)); a = np.asarray(z).astype(int) + (np.random.default_rng(2).normal(0, 7, (224, 1, 1)) + np.random.default_rng(3).normal(0, 3, (224, 512, 1))).astype(int); z = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(z); T(d, (256, 82), 'NASA　易碎', 58, (40, 34, 28), 'Black', 'mm', 3); T(d, (256, 158), 'LC-39　3385', 34, (40, 34, 28), 'Medium', 'mm', 4); S.paste(z, (0, 1824))
    t = lambda f: Image.open(os.environ.get('TI', '/home/claude/b/ti/') + f).convert('RGB'); S.paste(t('Orbital_Replacement_Unit__spstob_slic_1a.webp').resize((224, 224)), (512, 1824)); S.paste(t('Orbital_Replacement_Unit__naming.webp').resize((112, 224)), (736, 1824)); S.paste(t('Orbital_Replacement_Unit__spstob_eal_1.webp').resize((112, 112)), (848, 1824)); S.paste(t('Orbital_Replacement_Unit__spstob_slic_2.webp').resize((112, 112)), (848, 1936)); S.paste(t('Crew_Lock_Bag__crwlckbg1_1.webp').resize((448, 224)), (960, 1824)); S.paste(t('Pistol_Grip_Tool__pgt1_1.webp').resize((224, 224)), (1408, 1824))
    return S
def helm():                                                            # everything printed or lit aboard the Morning Star
    S = Image.new('RGB', (2048, 2048), (26, 28, 31)); W = (236, 236, 230); K = (30, 33, 37); r = np.random.default_rng(1977)
    def note(w, h, c, f, rot=0, wob=1.6): q = Image.new('RGB', (w, h), c); f(ImageDraw.Draw(q), w, h); return wobble(q, wob, 18) if wob else q
    # labels, thirty-two of them
    nm = ['O2 主閥', 'EVA 工具', '急救', 'CO2 濾芯', '電池 28 V', '通訊 B', '水　40 L', '食物　第 3 週', '消防', '備用纜', '氣閘 B', '數據匯流排', '離心泵', '濕度', '服務口', '勿踏', 'N2 補氣', '熱交換', '隔音棉', '個人　維加', '個人　萊拉', '種子', '樣本　冷', '線路 7', '風機 2', '備件 C', '藥物', '工具　公制', '黏帶', '相機', '濾網', '空']
    for i in range(32):
        x, y = i % 8 * 128, i // 8 * 128; bg, fg = [((222, 220, 212), K), ((222, 220, 212), K), ((206, 158, 44), K), ((40, 44, 49), W), ((222, 220, 212), (150, 40, 28)), ((222, 220, 212), (34, 66, 108))][(i * 5 + i // 7) % 6]; d = ImageDraw.Draw(S); d.rectangle((x + 2, y + 2, x + 125, y + 125), fill=bg); d.rectangle((x + 10, y + 12, x + 117, y + 16), fill=fg); T(d, (x + 64, y + 50), nm[i], 22 if len(nm[i]) < 6 else 17, fg, 'Bold', 'mm'); T(d, (x + 64, y + 76), f'MS-{100 + i * 7}-{"ABCDEF"[i % 6]}', 13, fg, 'Medium', 'mm')
        for k in range(18): d.rectangle((x + 18 + k * 5, y + 90, x + 18 + k * 5 + 1 + (k * 7 + i) % 3, y + 112), fill=fg)
    # checklists on clipboards
    for i, (t, L) in enumerate((('點火前', ('燃料閥　開', '兩邊泵　預冷', '陀螺　對準', '貨艙　綁好', '安全帶　扣好', '唔好望後面')), ('中段掉頭', ('引擎　熄', '散嘅嘢　執好', '姿態　180°', '對星　三粒', '引擎　著')), ('入軌', ('高度　400 km', '速度　3.4 km/s', '天線　向火星', '叫萊拉', '佢唔應就再叫')), ('維生　每日', ('CO2　低過 0.4%', '濾網　睇一睇', '水　12 L', '植物　淋水', '瞓夠七粒鐘')))):
        q = Image.new('RGB', (256, 384), (228, 226, 216)); d = ImageDraw.Draw(q); d.rectangle((0, 0, 256, 44), fill=(44, 60, 78)); T(d, (14, 22), t, 24, W, 'Bold', 'lm'); T(d, (244, 24), f'{i + 3}-{r.integers(10, 40)}', 14, (170, 184, 198), 'Medium', 'rm')
        for k, l in enumerate(L):
            y = 66 + k * 44; d.rectangle((14, y, 32, y + 18), outline=K, width=2); T(d, (44, y - 3), l, 20, K); d.line((14, y + 32, 242, y + 32), fill=(196, 194, 184))
            if i in (0, 3) and k != 3: d.line([(16, y + 8), (23, y + 16), (38, y - 6)], fill=(170, 40, 30), width=3)
        S.paste(q, (1024 + i * 256, 0))
    d = ImageDraw.Draw(S); d.rectangle((1024, 384, 1535, 511), fill=(150, 153, 156)); d.rectangle((1032, 392, 1527, 503), outline=(60, 63, 67), width=3); T(d, (1280, 430), '晨星號', 54, K, 'Bold', 'mm', 14); T(d, (1280, 480), 'MORNING STAR　船身 07', 20, K, 'Medium', 'mm', 4)
    for k in range(-2, 20): d.polygon([(1536 + k * 32, 447), (1552 + k * 32, 447), (1584 + k * 32, 384), (1568 + k * 32, 384)], fill=(214, 164, 40))
    d.rectangle((1536, 448, 2047, 511), fill=(168, 38, 28)); T(d, (1792, 480), '緊急　拉低先推開', 30, W, 'Bold', 'mm', 4)
    # a child's drawing: a house by the sea, two people, somebody knocking
    def kid(d, w, h):
        [d.line([(int(x), int(188 + 6 * np.sin(x * .08 + q)) + q * 9) for x in range(200, w, 6)], fill=(40, 96, 170), width=4) for q in range(8)]; d.line((0, 206, 210, 190), fill=(70, 130, 60), width=9); [d.line((x, 214 + x % 23, x + 12, 206 + x % 17), fill=(80, 142, 62), width=4) for x in range(0, 200, 7)]
        d.polygon([(40, 116), (96, 70), (150, 112)], outline=(180, 46, 36), width=6); d.rectangle((50, 114, 142, 196), outline=(70, 50, 40), width=5); d.rectangle((84, 146, 108, 196), fill=(178, 60, 40)); d.rectangle((116, 128, 134, 146), fill=(250, 206, 70)); d.ellipse((284, 20, 344, 80), fill=(250, 190, 50)); [d.line((314 + 40 * np.cos(a), 50 + 40 * np.sin(a), 314 + 56 * np.cos(a), 50 + 56 * np.sin(a)), fill=(250, 170, 40), width=4) for a in np.linspace(0, 6.28, 11)]
        for x, c, t in ((172, (40, 80, 170), 30), (212, (200, 70, 120), 22)): d.ellipse((x - 9, 206 - t - 26, x + 9, 206 - t - 8), outline=(40, 40, 44), width=3); d.line((x, 206 - t - 8, x, 214), fill=c, width=5); d.line((x - 14, 206 - t + 4, x + 14, 206 - t), fill=c, width=4); d.line((x, 214, x - 8, 236), fill=c, width=4); d.line((x, 214, x + 8, 236), fill=c, width=4)
        T(d, (236, 244), '哥同我　屋企', 24, (60, 60, 66)); T(d, (18, 12), '咚　咚', 28, (180, 46, 36))
    S.paste(note(384, 288, (238, 234, 220), kid, wob=2.4), (0, 512))
    # the flight plan as a wall print
    q = Image.new('RGB', (512, 384), (20, 42, 70)); d = ImageDraw.Draw(q); L = (150, 190, 226)
    for x in range(0, 512, 32): d.line((x, 0, x, 384), fill=(30, 56, 88))
    for y in range(0, 384, 32): d.line((0, y, 512, y), fill=(30, 56, 88))
    d.ellipse((206, 142, 306, 242), outline=(110, 150, 190), width=1); d.ellipse((96, 32, 416, 352), outline=L, width=2); d.ellipse((26, -38, 486, 422), outline=(220, 140, 100), width=2); d.ellipse((248, 184, 264, 200), fill=(255, 210, 120)); d.line([(150, 306), (230, 250), (330, 170), (448, 66)], fill=(255, 194, 122), width=4); d.ellipse((280, 200, 292, 212), fill=(236, 236, 230)); T(d, (300, 206), '掉頭', 18, W); T(d, (112, 318), '地球', 18, W); T(d, (418, 40), '火星', 18, W); T(d, (16, 14), '航線　地球 → 火星', 22, W, 'Medium'); T(d, (16, 350), '一半路加速，一半路減速', 17, L); S.paste(q, (384, 512))
    e = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../tex/sol/earth.jpg')).convert('RGB'); w, h = e.size; e = grade(e.crop((int(w * .78), int(h * .22), int(w * .95), int(h * .22 + w * .17 * 2 / 3))).resize((384, 256), Image.LANCZOS), 1.1, 1.1, 1.1); d = ImageDraw.Draw(e); d.rectangle((0, 0, 383, 255), outline=(236, 234, 226), width=10); S.paste(e, (896, 512))
    q = Image.new('RGB', (384, 256), (232, 230, 220)); d = ImageDraw.Draw(q); T(d, (18, 12), '船員', 26, K, 'Bold'); [(T(d, (18, 58 + i * 46), a, 22, K, 'Medium'), T(d, (150, 60 + i * 46), b, 18, (96, 98, 102)), d.line((18, 92 + i * 46, 366, 92 + i * 46), fill=(190, 188, 178))) for i, (a, b) in enumerate((('維加', '駕駛'), ('萊拉', '先行，喺火星'), ('六分儀', '船本身'), ('空', '仲有兩張床')))]; S.paste(q, (1280, 512))
    for i, (c, t) in enumerate((((176, 74, 40), '麻婆豆腐'), ((70, 104, 66), '菜心'), ((198, 170, 112), '白飯'), ((90, 60, 44), '咖啡'))): q = Image.new('RGB', (96, 128), (198, 200, 200)); d = ImageDraw.Draw(q); d.rectangle((6, 14, 90, 96), fill=c); T(d, (48, 54), t, 19, W, 'Bold', 'mm'); T(d, (48, 110), '加 80 ml 滾水', 11, K, 'Regular', 'mm'); S.paste(q, (1664 + i * 96, 512))
    q = Image.new('RGB', (256, 256), (26, 34, 48)); d = ImageDraw.Draw(q); d.ellipse((8, 8, 248, 248), fill=(20, 36, 62), outline=(206, 158, 44), width=7); d.pieslice((28, 96, 228, 296), 180, 360, fill=(166, 84, 52)); d.polygon([(128, 44), (138, 92), (186, 102), (138, 112), (128, 160), (118, 112), (70, 102), (118, 92)], fill=(240, 236, 220)); T(d, (128, 206), '晨星', 34, W, 'Bold', 'mm', 8); S.paste(q, (0, 800))
    notes = [((236, 214, 110), '濾網\n禮拜三換'), ((236, 214, 110), '唔好掂\n呢個掣'), ((150, 196, 220), '水壺\n喺右邊'), ((240, 176, 150), '生日\n叫佢')]
    for i, (c, t) in enumerate(notes): S.paste(note(128, 128, c, lambda d, w, h, t=t: [T(d, (16, 26 + k * 38), l, 25, (50, 48, 60)) for k, l in enumerate(t.split('\n'))], wob=2.2), (256 + i * 128, 800))
    q = Image.new('RGB', (512, 128), (228, 226, 216)); d = ImageDraw.Draw(q); [d.line((0, 30 + i * 24, 512, 30 + i * 24), fill=(186, 200, 214)) for i in range(5)]; T(d, (16, 4), '試航　第 11 日。今晚又聽到嗰三下。', 25, (36, 40, 90)); T(d, (16, 52), '六分儀話係喉管熱脹冷縮。', 25, (36, 40, 90)); T(d, (16, 98), '喉管唔識停低等人應。', 25, (36, 40, 90)); S.paste(wobble(q, 1.8, 20), (256, 928))
    # lit: two status pages, four small displays, one long strip
    def page(size, t, rows, c, seed):
        q = Image.new('RGB', size, (4, 8, 12)); d = ImageDraw.Draw(q); w, h = size; g = np.random.default_rng(seed); T(d, (16, 10), t, 24, c, 'Medium'); T(d, (w - 14, 14), 'MS-07', 15, (90, 110, 124), 'Medium', 'ra'); d.line((16, 46, w - 16, 46), fill=(24, 60, 82), width=2)
        for i, n in enumerate(rows): y = 60 + i * (h - 70) / len(rows); v = g.uniform(.42, .95); T(d, (16, y), n, 17, (140, 190, 218)); d.rectangle((120, y + 4, w - 92, y + 18), fill=(14, 32, 44)); d.rectangle((120, y + 4, 120 + (w - 212) * v, y + 18), fill=(236, 128, 56) if v > .88 else (72, 164, 210)); T(d, (w - 16, y), f'{v * 100:.1f}', 17, (206, 228, 240), 'Medium', 'ra')
        return q
    S.paste(page((512, 320), '維生', ('O2', 'CO2', 'N2', '水', '溫度', '艙壓'), (255, 190, 110), 3), (0, 1088)); S.paste(page((512, 320), '推進', ('T1', 'T2', 'T3', 'LH2', 'LOX', '室壓'), (255, 190, 110), 4), (512, 1088))
    q = Image.new('RGB', (256, 256), (4, 8, 12)); d = ImageDraw.Draw(q); [d.arc((38 - k * 0, 38, 218, 218), 0, 360, fill=(30, 74, 98), width=2) for k in range(1)]; d.ellipse((68, 68, 188, 188), outline=(30, 74, 98)); d.line((128, 20, 128, 236), fill=(30, 74, 98)); d.line((20, 128, 236, 128), fill=(30, 74, 98)); d.line((60, 160, 128, 128), fill=(255, 190, 110), width=4); d.line((196, 96, 128, 128), fill=(255, 190, 110), width=4); T(d, (128, 14), '姿態', 18, (200, 224, 236), 'Medium', 'ma'); S.paste(q, (1024, 1088))
    q = Image.new('RGB', (256, 256), (4, 8, 12)); d = ImageDraw.Draw(q); g = np.random.default_rng(6); y = 128; P = []; [P.append((x, 150 - 60 * np.exp(-((x - 170) / 26) ** 2) + g.normal(0, 3))) for x in range(12, 246, 3)]; d.line(P, fill=(120, 220, 160), width=3); [d.line((12, y, 244, y), fill=(18, 44, 40)) for y in range(60, 230, 28)]; T(d, (14, 12), '收訊　1420 MHz', 18, (200, 224, 236), 'Medium'); T(d, (14, 222), '火星方向', 15, (120, 150, 160)); S.paste(q, (1280, 1088))
    q = Image.new('RGB', (256, 256), (4, 8, 12)); d = ImageDraw.Draw(q); [d.rectangle((18 + i % 4 * 57, 48 + i // 4 * 50, 66 + i % 4 * 57, 88 + i // 4 * 50), fill=((96, 40, 24) if i in (6,) else (20, 62, 54)), outline=(60, 120, 110)) for i in range(16)]; T(d, (14, 12), '斷路器', 18, (200, 224, 236), 'Medium'); S.paste(q, (1536, 1088))
    q = Image.new('RGB', (256, 256), (10, 8, 6)); d = ImageDraw.Draw(q); T(d, (128, 70), '船上時間', 20, (200, 150, 96), 'Regular', 'mm'); T(d, (128, 122), '03:12', 64, (255, 194, 122), 'Medium', 'mm'); T(d, (128, 184), '地球　冇訊號', 20, (150, 104, 66), 'Regular', 'mm'); S.paste(q, (1792, 1088))
    q = Image.new('RGB', (1024, 64), (4, 8, 12)); d = ImageDraw.Draw(q); [(d.rectangle((8 + i * 64, 10, 62 + i * 64, 54), fill=((20, 64, 48) if i % 7 else (110, 64, 20))), T(d, (35 + i * 64, 32), ('正常', '開', '自動', '備用')[i % 4], 15, (200, 230, 214), 'Medium', 'mm')) for i in range(16)]; S.paste(q, (0, 1408))
    # faces of the boxes in the racks
    for i in range(6):
        q = Image.new('RGB', (512, 128), [(58, 62, 67), (178, 178, 172), (44, 47, 52), (150, 154, 158), (92, 98, 104), (196, 194, 186)][i]); d = ImageDraw.Draw(q); g = np.random.default_rng(40 + i); c = W if i in (0, 2, 4) else K; [d.ellipse((x - 5, y - 5, x + 5, y + 5), fill=(120, 122, 124), outline=(40, 42, 44)) for x in (12, 500) for y in (14, 114)]; T(d, (30, 8), ('電源分配', '慣性導航', '數據記錄', '冷卻泵控制', '天線伺服', '艙壓調節')[i], 17, c, 'Medium'); T(d, (482, 12), f'P/N {g.integers(1000, 9999)}-{g.integers(10, 99)}', 12, c, 'Regular', 'ra')
        x = 32
        while x < 470:
            k = g.integers(5); w = int(g.choice([36, 48, 60]))
            if x + w > 480: break
            if k == 0: d.ellipse((x + 4, 44, x + 40, 80), fill=(24, 25, 27), outline=(130, 132, 134), width=4); [d.ellipse((x + 16 + a, 56 + b, x + 20 + a, 60 + b), fill=(170, 150, 90)) for a in (0, 8) for b in (0, 9)]
            elif k == 1: [d.rectangle((x + 4 + j * 9, 46, x + 9 + j * 9, 92), fill=(16, 17, 19)) for j in range(w // 9)]
            elif k == 2: d.rectangle((x + 4, 46, x + w - 4, 74), fill=(6, 14, 16), outline=(16, 17, 19), width=2); T(d, (x + w // 2, 60), f'{g.integers(10, 99)}.{g.integers(9)}', 16, (120, 220, 170), 'Medium', 'mm')
            elif k == 3: d.ellipse((x + 6, 48, x + 34, 76), fill=(30, 31, 34), outline=(150, 152, 154), width=2); d.line((x + 20, 62, x + 28, 52), fill=W, width=3)
            else: [d.ellipse((x + 6 + j * 12, 50, x + 14 + j * 12, 58), fill=[(90, 220, 140), (240, 170, 70), (60, 64, 68)][g.integers(3)]) for j in range(w // 12)]; [d.rectangle((x + 7 + j * 12, 68, x + 13 + j * 12, 84), fill=(200, 200, 196)) for j in range(w // 12)]
            T(d, (x + w // 2, 104), ['J1', 'PWR', 'A/B', 'SET', 'TX', 'RX', 'GND'][g.integers(7)], 11, c, 'Regular', 'mm'); x += w + 8
        S.paste(q, (i % 4 * 512, 1536 + i // 4 * 128))
    # breakers: rows of small round heads, white rings where one has been marked
    q = Image.new('RGB', (1024, 256), (38, 41, 45)); d = ImageDraw.Draw(q); g = np.random.default_rng(77)
    for y in range(4):
        for x in range(24): cx, cy = 34 + x * 41, 40 + y * 60; d.ellipse((cx - 9, cy - 9, cx + 9, cy + 9), fill=(14, 15, 16), outline=(150, 152, 154), width=2); g.random() < .14 and d.ellipse((cx - 14, cy - 14, cx + 14, cy + 14), outline=(216, 170, 50), width=3); T(d, (cx, cy + 20), f'{g.integers(1, 30)}A', 10, (190, 192, 190), 'Regular', 'mm')
        d.line((10, 72 + y * 60, 1014, 72 + y * 60), fill=(80, 84, 90))
    S.paste(q, (1024, 1664)); return S
def goods():                                                           # shelves, cartons, a desk, a pallet truck: AWS RoboMaker warehouse models (MIT-0)
    S = Image.new('RGB', (2048, 2048)); D2 = os.environ.get('TI', '/home/claude/b/ti/'); F2 = ['warehouse_ShelfD_01__Material_946230', 'warehouse_ShelfD_01__Material_945824', 'warehouse_ShelfD_01__Material_945816', 'warehouse_ShelfD_01__Material_946570', 'warehouse_DeskC_01__Material_946571', 'warehouse_DeskC_01__MaterialFBXASC032FBXASC035118', 'Computer_01__MaterialFBXASC032FBXASC035118', 'warehouse_TrashCanC_01__Material_945789', 'warehouse_PalletJackB_01__Car_body', 'warehouse_PalletJackB_01__Car_wheel']
    for i, f in enumerate(F2): im = grade(Image.open(D2 + f + '.png').resize((512, 512), Image.LANCZOS), .92, .72, 1.0); S.paste(im, (i % 4 * 512, i // 4 * 512))
    im = Image.open(D2 + 'Space_Exploration_Vehicle__MMSEV.webp').convert('RGB').resize((1024, 1024), Image.LANCZOS); S.paste(im, (1024, 1024))
    for i, n in enumerate(('6S', '7S')): S.paste(grade(Image.open(D2 + f'Explorer_Jupiter_C_Rocket__jupiterc_blinn{n}.webp').convert('RGB').resize((512, 512), Image.LANCZOS), .92, .8, 1.0), (512 * i, 1536))
    return S
def works():                                                           # fronts and roofs for the low buildings of the launch centre: four strips of 512 x 128 (48 m x 12 m), drawn at four times the size
    r = np.random.default_rng(77); K = 4; W, H = 512 * K, 128 * K; m = W / 48.; out = Image.new('RGB', (1024, 256))
    def grime(im, k=1., streaks=90):
        a = np.asarray(im, float) / 255; h, w = a.shape[:2]; import cv2; n = cv2.resize(r.random((9, 34)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC); n2 = cv2.resize(r.random((40, 160)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC); f = 1 - k * (.10 * n + .10 * n2); st = np.zeros((h, w), np.float32)
        for _ in range(streaks): x, y0, L, q = int(r.random() * w), int(r.random() * h * .8), int(r.uniform(.1, .7) * h), r.uniform(.05, .28); ww = int(r.uniform(2, 12)); st[y0:y0 + L, x:x + ww] = np.maximum(st[y0:y0 + L, x:x + ww], q * np.linspace(1, 0, len(st[y0:y0 + L]))[:, None])
        st = cv2.GaussianBlur(st, (0, 0), 2.2); low = np.linspace(0, 1, h)[:, None] ** 7 * .35; a = a * (f - k * st - low)[..., None]; a = a * (1 - .10 * k) + a.mean(-1, keepdims=True) * np.array([.105, .097, .083]) * k; return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    def glass(d, x0, y0, x1, y1, lit=.04, n=None):                         # one pane or a run of them: sky in it, a blind half down, now and then a lamp that nobody switched off
        n = n or max(1, int(round((x1 - x0) / (1.5 * m)))); w = (x1 - x0) / n
        for i in range(n):
            a, b = x0 + i * w, x0 + (i + 1) * w; q = r.random(); c = (22 + int(18 * r.random()), 27 + int(18 * r.random()), 32 + int(20 * r.random())); c = (226, 176, 104) if q < lit else (9, 9, 10) if q < lit + .16 else c; d.rectangle((a, y0, b, y1), fill=c)
            if q > .55: bl = y0 + (y1 - y0) * r.uniform(.15, .8); d.rectangle((a, y0, b, bl), fill=(118, 113, 102) if q > lit + .2 else (140, 118, 80)); [d.line((a, y, b, y), fill=(92, 88, 80), width=1) for y in np.arange(y0, bl, 5)]
            elif q > .30: d.polygon([(a, y1), (a + w * .5, y0), (a + w * .8, y0), (a + w * .3, y1)], fill=tuple(min(255, v + 12) for v in c))
            d.line((a, y0, a, y1), fill=(66, 66, 65), width=5)
        d.rectangle((x0, y0, x1, y1), outline=(62, 62, 61), width=6); d.rectangle((x0 - 6, y1, x1 + 6, y1 + 9), fill=(150, 146, 137)); d.rectangle((x0 - 6, y1 + 9, x1 + 6, y1 + 20), fill=(84, 81, 76))
    Y = lambda y: H - y * m
    # 1 offices of the nineteen-sixties: concrete panels, ribbon windows, fins
    im = Image.new('RGB', (W, H), (164, 160, 150)); d = ImageDraw.Draw(im)
    for f in range(3):
        y = 1.0 + f * 3.8; [glass(d, (.7 + i * 8) * m, Y(y + 2.0), (7.3 + i * 8) * m, Y(y), .02) for i in range(6)]; d.line((0, Y(y + 2.65), W, Y(y + 2.65)), fill=(126, 122, 114), width=6); d.line((0, Y(y + 2.75), W, Y(y + 2.75)), fill=(188, 184, 174), width=4)
    for i in range(7): d.rectangle((i * 8 * m - 12, 0, i * 8 * m + 12, H), fill=(176, 172, 162)); d.line((i * 8 * m + 13, 0, i * 8 * m + 13, H), fill=(98, 95, 89), width=5)
    d.rectangle((19.0 * m, Y(2.9), 21.6 * m, H), fill=(34, 38, 42)); d.line((20.3 * m, Y(2.9), 20.3 * m, H), fill=(120, 120, 118), width=6); d.rectangle((18.2 * m, Y(3.25), 22.4 * m, Y(2.95)), fill=(140, 136, 128)); out.paste(grime(im).resize((512, 128), Image.LANCZOS), (0, 0))
    # 2 laboratories: metal panels in two greys, punched windows, louvres, pipes on brackets
    im = Image.new('RGB', (W, H), (132, 137, 139)); d = ImageDraw.Draw(im)
    for i in range(32): c = 128 + int(r.integers(-9, 10)); d.rectangle((i * 1.5 * m, 0, (i + 1) * 1.5 * m, H), fill=(c, c + 4, c + 6)); d.line((i * 1.5 * m, 0, i * 1.5 * m, H), fill=(86, 90, 92), width=4)
    [d.line((0, Y(y), W, Y(y)), fill=(92, 96, 98), width=5) for y in (3.9, 7.8)]
    for f in range(3):
        for i in range(10):
            x = (1.2 + i * 4.7) * m; q = r.random(); y = 1.2 + f * 3.9
            if q < .62: glass(d, x, Y(y + 1.7), x + 2.4 * m, Y(y), .02, 2)
            elif q < .82: d.rectangle((x, Y(y + 1.8), x + 2.6 * m, Y(y)), fill=(74, 77, 78)); [d.line((x, v, x + 2.6 * m, v), fill=(112, 116, 117), width=5) for v in np.arange(Y(y + 1.8), Y(y), 13)]
    for x in (8.6, 23.3, 38.7): d.rectangle((x * m, 0, x * m + 15, H), fill=(150, 146, 138)); d.line((x * m + 17, 0, x * m + 17, H), fill=(72, 75, 76), width=6)
    d.rectangle((44.0 * m, Y(2.3), 45.2 * m, H), fill=(60, 86, 96)); out.paste(grime(im).resize((512, 128), Image.LANCZOS), (512, 0))
    # 3 workshops: ribbed sheet, roller doors, a strip of dirty skylight, rust
    im = Image.new('RGB', (W, H), (150, 148, 140)); d = ImageDraw.Draw(im); [d.line((x, 0, x, H), fill=(118, 116, 110), width=4) for x in np.arange(0, W, 13)]; [d.line((x + 5, 0, x + 5, H), fill=(172, 170, 161), width=3) for x in np.arange(0, W, 13)]
    import cv2; oc = lambda a, b: cv2.resize(r.random((a, b)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); n = oc(5, 40) * .40 + oc(9, 150) * .35 + oc(60, 420) * .25; k = np.clip((n - .56) * 5, 0, .62)[..., None]; a = np.asarray(im, float); a = a * (1 - k) + np.array([98, 60, 38]) * k; im = Image.fromarray(a.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    d.rectangle((0, Y(10.2), W, Y(8.9)), fill=(96, 104, 104)); [d.line((x, Y(10.2), x, Y(8.9)), fill=(70, 74, 74), width=4) for x in np.arange(0, W, 1.2 * m)]
    for x, w, c, op in ((3, 5.4, (128, 60, 36), 0), (12, 5.4, (112, 112, 106), .45), (21, 7.2, (60, 82, 96), 0), (33, 5.4, (112, 112, 106), 1.), (42, 4.2, (132, 118, 64), 0)):
        d.rectangle((x * m, Y(5.6), (x + w) * m, H), fill=(14, 13, 12)); top = Y(5.6) + (H - Y(5.6)) * (1 - op); d.rectangle((x * m, Y(5.6), (x + w) * m, top), fill=c); [d.line((x * m, v, (x + w) * m, v), fill=tuple(int(q * .7) for q in c), width=4) for v in np.arange(Y(5.6), top, 15)]; d.rectangle((x * m - 8, Y(5.6) - 8, (x + w) * m + 8, H), outline=(84, 82, 77), width=9)
    im = grime(im, 1.3, 170); out.paste(im.resize((512, 128), Image.LANCZOS), (0, 128))
    # 4 a flat roof seen from the air (48 x 12, laid sideways): felt in lanes, ponds that dried, patches; and plain gravel
    im = Image.new('RGB', (W, H), (92, 88, 82)); d = ImageDraw.Draw(im)
    for i in range(48): c = 88 + int(r.integers(-9, 10)); d.rectangle((i * m, 0, (i + 1) * m, H), fill=(c, c - 3, c - 8)); d.line((i * m, 0, i * m, H), fill=(64, 61, 57), width=4)
    for _ in range(26): x, y, w, h = r.random() * W, r.random() * H, r.uniform(.5, 3) * m, r.uniform(.4, 1.8) * m; c = int(r.integers(58, 122)); d.rectangle((x, y, x + w, y + h), fill=(c, c - 3, c - 7))
    im = grime(im, 1.2, 30); a = np.asarray(im, float); n = oc(6, 22) * .6 + oc(22, 90) * .28 + oc(80, 320) * .12; k = np.clip((n - .55) * 7, 0, 1)[..., None]; e = np.clip(1 - np.abs(n - .565) * 34, 0, 1)[..., None]; a = a * (1 - .30 * k) + 34 * e * .5; out.paste(Image.fromarray(a.clip(0, 255).astype(np.uint8)).resize((512, 128), Image.LANCZOS), (512, 128)); return out
def cape():                                                            # the big old buildings: NASA 3D Resources, thirteen centuries of weather on them
    TI = os.environ.get('TI', '/home/claude/b/ti/'); r = np.random.default_rng(12); S = Image.new('RGB', (1024, 1024), (120, 120, 118)); v = Image.open(TI + 'Vehicle_Assembly_Building__VAB___lambert7SG_001.webp').convert('RGB').resize((768, 768), Image.LANCZOS); d = ImageDraw.Draw(v); d.rectangle((626, 672, 748, 768), fill=(226, 226, 224)); a = np.asarray(v).astype(np.float32) / 255; n = lambda sx, sy, k: cv2.resize(cv2.GaussianBlur(r.normal(size=(sy, sx)).astype(np.float32), (0, 0), 1.2), (768, 768), interpolation=cv2.INTER_CUBIC) * k
    a = a * (.80 + n(40, 40, .10) + n(120, 9, .12) + n(9, 120, .10))[..., None]; a = a * .86 + a.mean(-1, keepdims=True) * np.array([.16, .145, .125]); S.paste(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)), (0, 0)); S.paste(Image.open(TI + 'Mobile_Launcher__assembled___mobilelauncher_mat.webp').convert('RGB').resize((256, 256)), (768, 0)); S.paste(Image.open(TI + 'Deep_Space_Network_34_meter__tex_02.webp').convert('RGB').resize((256, 256)), (768, 256)); S.paste(Image.open(TI + 'Deep_Space_Network_34_meter__tex_01.webp').convert('RGB').resize((256, 256)), (768, 512)); S.paste(works(), (0, 768)); return S
if __name__ == '__main__': im = globals()[sys.argv[1]](); im.save(sys.argv[2]); print(sys.argv[1], im.size)
