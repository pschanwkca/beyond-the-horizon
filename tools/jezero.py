# The floor of Jezero crater as three height tiles (data/tiles/jz_far, jz_near, jz_site).
#   python3 tools/jezero.py <work dir> <full.png> <hirise.png>
# full.png    the USGS/JPL Mars 2020 CTX elevation model of the whole crater, 20 m a pixel, as an 8-bit picture (-3504.6 .. -475.8 m),
#             as kept in github.com/codebaser24/Mars-terrain-explorer-and-traverse-planner (dist/jezero-full.png)
# hirise.png  400 m round Octavia E. Butler Landing from HiRISE DTEEC_045994_1985_046060_1985_U01, 0.78 m a pixel, 16 bits over 8.348 m,
#             as kept in github.com/AdityaRampal26/NASA-M2020-Perseverance-Rover---MuJoCo (models/assets/jezero.png)
# Both are NASA/JPL/University of Arizona/USGS data in the public domain. Steps: undo the 12 m steps of the 8-bit copy (tools/unquant.c),
# close the seams between image strips, take out speckle, put both on one zero (the ground under the station), pack.
import os, sys, subprocess, numpy as np, cv2
from PIL import Image
Image.MAX_IMAGE_PIXELS = None; HERE = os.path.dirname(os.path.abspath(__file__)); WD, FULL, HI = sys.argv[1:4]; FULL = os.path.abspath(FULL); HI = os.path.abspath(HI); os.makedirs(WD, exist_ok=True); os.chdir(WD)
im = np.asarray(Image.open(FULL)); v = cv2.inpaint(im[..., 0].copy(), (im[..., 1] == 0).astype(np.uint8), 3, cv2.INPAINT_TELEA); v.tofile('q.u8')
subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-o', 'unquant', os.path.join(HERE, 'unquant.c'), '-lm'], check=True); subprocess.run(['./unquant', 'q.u8', '4456', '5067', '11.877664483762254', 'u.f32'], check=True)

# ---- seams and speckle ----
from scipy.ndimage import gaussian_filter1d
W,H=4456,5067; u=np.fromfile('u.f32',np.float32).reshape(H,W); u2=u.copy(); X=np.arange(W)
# seams between image strips: follow each one row by row near a known line, close the step over 3 km on both sides, rub out the crease
def seam(c0,r0,sl,ra,rb,wd=170):
    r=np.arange(ra,rb); line=c0+(r-r0)*sl; off=np.arange(-9,10); sc=np.zeros((len(r),len(off)),np.float32)
    for i,y in enumerate(r):
        for j,o in enumerate(off):
            x=int(round(line[i]+o)); sc[i,j]=u2[y,x+2:x+7].mean()-u2[y,max(0,x-6):x-1].mean() if x>8 else 0
    s2=gaussian_filter1d(sc,60,axis=0); hp=np.abs(gaussian_filter1d(sc,150,axis=0)); k=hp.argmax(1); k=np.round(gaussian_filter1d(k.astype(float),60)).astype(int)
    xs=gaussian_filter1d((line+off[k]).astype(np.float64),40); st=gaussian_filter1d(s2[np.arange(len(r)),k],80); print('step',st[::300].round(1))
    for i,y in enumerate(r):
        d=X-xs[i]; w=np.clip(1-np.abs(d)/wd,0,1); w=w*w*(3-2*w); e=min(1,i/120,(len(r)-1-i)/120); u2[y]+=np.where(d<0,0.5,-0.5)*w*st[i]*e
    a0,a1=int(xs.min())-60,int(xs.max())+60; a0=max(0,a0); S=u2[ra:rb,a0:a1]; G=cv2.GaussianBlur(S,(0,0),9); D=np.abs(np.arange(a0,a1)[None]-xs[:,None]); k=np.clip(1.6-D/9,0,1); u2[ra:rb,a0:a1]=S*(1-k)+G*k
seam(2256,1497,0.1216,1000,3700); seam(24,1657,0.123,1660,4600); seam(292,457,0.143,380,1300)
m=cv2.medianBlur(u2.astype(np.float32),5); m=cv2.medianBlur(m,5); rough=cv2.GaussianBlur(np.abs(u2-m),(0,0),6); k=np.clip((rough-3)/5,0,1); big=cv2.GaussianBlur(m,(0,0),4); u3=u2*(1-k)+big*k
# lone spikes
sp=np.abs(u3-cv2.medianBlur(u3.astype(np.float32),5)); q=np.clip((sp-7)/8,0,1); u3=u3*(1-q)+cv2.GaussianBlur(cv2.medianBlur(u3.astype(np.float32),5),(0,0),1.5)*q
u3.astype(np.float32).tofile('u3.f32'); print('speckled share',(k>0.5).mean())

# ---- one zero, three tiles ----
from scipy.ndimage import gaussian_filter, gaussian_filter1d, zoom
sys.path.insert(0, HERE); from packtile import pack
W,H=4456,5067; u=np.fromfile('u3.f32',np.float32).reshape(H,W); cx,cy=1274,2505; out=os.path.join(HERE, '..', 'data', 'tiles', '')
# --- the landing site itself, 400 m across, a height every 78 cm
Z=np.asarray(Image.open(HI)).astype(np.float32)/65535*8.34798051416874
for r0 in (109,312):                                    # joins between strips
    for r in range(r0-4,r0+5):
        w=max(0,1-abs(r-r0)/5); a,b=Z[r0-7:r0-4].mean(0),Z[r0+5:r0+8].mean(0); Z[r]=Z[r]*(1-w)+w*(a+(b-a)*(r-(r0-6))/12)
S=cv2.resize(Z,(512,512),interpolation=cv2.INTER_CUBIC); d=400/512; y,x=np.mgrid[0:512,0:512]; X=(x+.5)*d-200; Y=(y+.5)*d-200; R=np.hypot(X,Y)
z0=S[R<95].mean(); S-=z0; ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)); k=ss(96,150,R); S=S*k          # the station stands on a levelled patch
print('site relief',S.min(),S.max(),'floor under station (datum)',z0)
# --- CTX, 20 m, set to the same zero
ref=u[cy-10:cy+10,cx-10:cx+10].mean(); o=Z.mean()-z0-ref; U=u+o; print('offset',o,'CTX near site',U[cy-40:cy+41:20,cx-40:cx+41:20].round(1))
# small-scale roughness the 8-bit copy lost: a little of the real spectrum's tail, only where the ground is already rough
rs=np.random.RandomState(5); lap=np.abs(U-gaussian_filter(U,6)); rough=np.clip(gaussian_filter(lap,10)/5,0.05,1); n=gaussian_filter(rs.randn(H,W).astype(np.float32),1.4)*4.2+gaussian_filter(rs.randn(H,W).astype(np.float32),3.5)*9; U2=U+n*rough*0.9
N=U2[1931:1931+1024,574:574+1024]; F=U2[457:457+4096,4:4+4096].reshape(1024,4,1024,4).mean((1,3))
print('near',N.min(),N.max(),'far',F.min(),F.max())
print(pack(F.astype(np.float32),out+'jz_far.bin',None,14)//1024,pack(N.astype(np.float32),out+'jz_near.bin',None,14)//1024,pack(S.astype(np.float32),out+'jz_site.bin',None,13)//1024,'KB')
