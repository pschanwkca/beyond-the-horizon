# What is behind Lyra when she calls: one wall of her station on Mars, out of focus. A still, not a room.   python3 relay.py <texture dir> <out.jpg> [samples]
import sys, os, numpy as np, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import helm as M
from helm import *
def build():
    k = Kit(TILES); r = np.random.default_rng(5); k.r = r
    for x, f in ((-1.72, 'win'), (-.66, 'garden'), (.40, 'bench'), (1.46, 'lock'), (2.5, 'cargo')):
        with k.at((x, 1.62, .0)):
            if f == 'garden': garden(k, 1.0, 1.12)
            elif f == 'bench': bench(k, 1.0, 1.24)
            elif f == 'lock': lockers(k, 1.0, 1.24, 2, 4, [1, 5, 7, 20, 25, 27])
            elif f == 'cargo': cargo(k, 1.0, 1.24, 2, 3, [WHITE, CREAM, BLUE, (.42, .32, .20)])
            else:
                k.box((0, .62, .04), (1.0, .20, .16), 'comp', .01, tint=WHITE); k.box((0, -.60, .04), (1.0, .24, .16), 'comp', .01, tint=WHITE); [k.box((s * .47, 0, .04), (.08, 1.1, .16), 'comp', .01, tint=WHITE) for s in (-1, 1)]; k.lathe([(.40, .10), (.40, -.02), (.43, -.06), (.48, -.05), (.50, .0)], 40, 'comp', (0, .02, 0), basis((0, 0, 1)), cap=False, tint=(.5, .5, .52))
                k.add('sky', [[-.6, -.6, .5], [.6, -.6, .5], [.6, .6, .5], [-.6, .6, .5]], [[0, 0, -1]] * 4, [[0, 1], [1, 1], [1, 0], [0, 0]], [(0, 2, 1), (0, 3, 2)], cast=False)
        with k.at((x, 2.62, .0)): (lockers if x > 0 else cargo)(k, 1.0, .64, 2, 2, [1, 4, 7, 20, 25]) if x > 0 else cargo(k, 1.0, .64, 2, 1, [WHITE, CREAM, BLUE])
        k.box((x, 2.27, .02), (1.05, .03, .20), 'anod', .004); k.box((x, .98, .02), (1.05, .05, .20), 'anod', .004); k.box((x, .5, .06), (1.04, .92, .10), 'comp', .01, tint=np.array(WHITE) * .85)
    k.box((.40, 2.26, -.13), (.70, .03, .06), 'comp', .008, tint=(.5, .5, .5)); k.box((.40, 2.242, -.13), (.60, .010, .04), 'lampv', .002, cast=False)
    for q in range(5): cable(k, [(-3, 2.95 - q * .02, -.12 - q * .03), (-1, 2.90 - q * .03, -.14 - q * .03), (.6, 2.97 - q * .02, -.12 - q * .03), (3, 2.92, -.12 - q * .03)], .012, CC[q])
    k.box((0, 3.1, -1.5), (7, .04, 3.4), 'comp', .002, tint=(.4, .4, .4)); k.box((0, -.02, -1.5), (7, .04, 3.4), 'comp', .002, tint=(.1, .1, .11)); return k
if __name__ == '__main__':
    import bpy, stage as S; tx, out = sys.argv[1:3]; spp = int(sys.argv[3]) if len(sys.argv) > 3 else 160; S.reset(); k = build(); s = S.reset(spp, 6); mats = {n: S.material(n, d, tx) for n, d in {**M.MATS, 'sky': dict(tex='marswin.png', emit=2.4, rough=1)}.items()}; S.to_mesh('room', k.parts, mats); S.world(lambda d: np.zeros(d.shape))
    S.light('AREA', (-1.72, 1.65, -.10), 55, (1., .74, .50), .8, to=(.2, 1.4, -2.2)); S.light('SPOT', (.6, 2.9, -1.4), 60, (1., .93, .84), .08, to=(.6, 0, -.7), spot=1.5, blend=.8); S.light('AREA', (1.8, 2.8, -2.6), 22, (.80, .88, 1.), 1.2, to=(.4, 1.5, 0))
    c0 = bpy.data.cameras.new; S.shoot('/tmp/relay.png', (-.30, 1.55, -2.05), (-.62, 1.64, 0), fov=44, W=960, H=600, exp=.35)
    import cv2; im = cv2.imread('/tmp/relay.png')[..., :3].astype(np.float32) / 255; q = 11; y, x = np.mgrid[-q:q + 1, -q:q + 1]; d = (x * x + y * y <= 7.5 ** 2).astype(np.float32); im = cv2.filter2D(im ** 2.2, -1, d / d.sum(), borderType=cv2.BORDER_REFLECT) ** (1 / 2.2); cv2.imwrite(out, np.clip(im * 255, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 86])      # her camera is focused on her
