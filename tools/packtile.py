# height tiles → small files: 16-bit steps, plane predictor, high and low bytes apart, raw deflate. The browser undoes it with DecompressionStream.
import numpy as np, zlib, sys, struct
def pack(h, out, mask=None, bits=14):
    H,W=h.shape; lo,hi=float(h.min()),float(h.max()); q=np.round((h-lo)/(hi-lo)*((1<<bits)-1)).astype(np.int32)
    p=np.zeros_like(q); p[1:,1:]=q[:-1,1:]+q[1:,:-1]-q[:-1,:-1]; p[0,1:]=q[0,:-1]; p[1:,0]=q[:-1,0]; d=(q-p); z=((d<<1)^(d>>31)).astype(np.uint32)
    planes=[(z&255).astype(np.uint8),(z>>8).astype(np.uint8)]; m=b''
    if mask is not None: mm=(mask>>4).astype(np.int32); dm=mm.copy(); dm[:,1:]-=mm[:,:-1]; m=(dm&15).astype(np.uint8).tobytes()
    c=zlib.compressobj(9,zlib.DEFLATED,-15); raw=c.compress(planes[0].tobytes()+planes[1].tobytes()+m)+c.flush()
    open(out,'wb').write(b'BTHT'+struct.pack('<HHBBHff',W,H,bits,1 if mask is not None else 0,0,lo,hi)+raw); return len(raw)
if __name__=='__main__':
    import os
    for k in ['crater','regolith','slab','cobble','ridge','ice','frost','lava']:
        h=np.fromfile(k+'.f32',np.float32).reshape(1024,1024); m=np.fromfile(k+'.u8',np.uint8).reshape(1024,1024)
        print(k, pack(h,'/home/claude/beyond-the-horizon/data/tiles/'+k+'.bin',m,13)//1024,'KB')
