# Makes a packed room small: every stream is written as differences, byte planes apart, and an index says how far it lies behind the newest vertex.
#   python3 squeeze.py room.bin [...]      (bake.py does this itself; js/rooms.js undoes it)
import sys, json, zlib, struct, numpy as np
TY = dict(p=('<u2', 3), n=('u1', 4), u=('<u2', 2), t=('u1', 4))
def planes(a):
    b = a.dtype.itemsize * 8; s = a.astype(np.int64); d = np.diff(s, axis=0, prepend=np.zeros((1, a.shape[1]), np.int64)); h = 1 << (b - 1); d = ((d + h) & ((1 << b) - 1)) - h; z = np.where(d >= 0, d * 2, -d * 2 - 1).astype(a.dtype); o = []
    for c in range(a.shape[1]):
        v = z[:, c]
        for k in range(a.dtype.itemsize - 1, -1, -1): o.append(((v >> (8 * k)) & 255).astype(np.uint8))
    return np.concatenate(o).tobytes()
def index(x):
    x = x.astype(np.int64); hw = np.maximum.accumulate(np.r_[-1, x])[:-1] + 1; c = hw - x; w = 2 if c.max() < 65536 else 4; return b''.join(((c >> (8 * k)) & 255).astype(np.uint8).tobytes() for k in range(w - 1, -1, -1)), w
def squeeze(head, body):
    out = []; off = 0; parts = []
    def put(b): nonlocal off; o = off; out.append(b); off += len(b); return o
    for e in head['parts']:
        q = dict(e); V = e['v']
        for f in 'pnutlx':
            if f == 'x': b, q['xw'] = index(np.frombuffer(body, '<u2' if V < 65536 else '<u4', e['i'], e['x'])); q['x'] = put(b); continue
            t, c = (('<u2', 2) if e['k'] == 'l' else ('u1', 4)) if f == 'l' else TY[f]; c0 = 3 if f == 'n' else c; a = np.frombuffer(body, t, V * c, e[f]).reshape(V, c)[:, :c0]; q[f] = put(planes(a))
        parts.append(q)
    h = json.dumps(dict(head, parts=parts, enc=1), separators=(',', ':')).encode(); raw = struct.pack('<I', len(h)) + h + b''.join(out); co = zlib.compressobj(9, zlib.DEFLATED, -15); return co.compress(raw) + co.flush()
def read(path): b = zlib.decompress(open(path, 'rb').read(), -15); n = struct.unpack('<I', b[:4])[0]; return json.loads(b[4:4 + n]), b[4 + n:]
if __name__ == '__main__':
    for p in sys.argv[1:]:
        h, body = read(p)
        if h.get('enc'): print(p, 'already done'); continue
        import os; a = os.path.getsize(p); z = squeeze(h, body); open(p, 'wb').write(z); print(p, a // 1024, '->', len(z) // 1024, 'KB')
