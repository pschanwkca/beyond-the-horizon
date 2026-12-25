import numpy as np,cv2
from scipy.ndimage import gaussian_filter as G
OUT='/home/claude/beyond-the-horizon/tex/'; n=1024; R=np.random.default_rng(8)
def per(f,s):       # periodic smooth noise
    r=np.random.default_rng(s).standard_normal((n,n)); q=np.fft.rfft2(r); fy=np.fft.fftfreq(n)[:,None]*n; fx=np.fft.rfftfreq(n)[None]*n; k=np.hypot(fx,fy); a=np.fft.irfft2(q*np.exp(-((np.log2(np.maximum(k,.5))-np.log2(f))/.6)**2),s=(n,n)); return a/a.std()
def fb(f,s,o,g=.5): x=sum(per(f*2**i,s+i)*g**i for i in range(o)); return x/x.std()
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def norm(H,k):      # H in pixels
    dx=(np.roll(H,-1,1)-np.roll(H,1,1))/2;dy=(np.roll(H,-1,0)-np.roll(H,1,0))/2; N=np.dstack([-dx*k,-dy*k,np.ones_like(H)]);N/=np.linalg.norm(N,axis=2,keepdims=True);return N
# ---- ground, 3.2 m across: settled sand, coarse grit in the hollows, stones half buried and shadowed at the base
sand=fb(3,1,5,.55)*5+fb(200,20,2)*.35; H=sand.copy(); kind=np.zeros((n,n)); tone=np.zeros((n,n))
sz=np.sort(np.r_[R.pareto(2.1,5200)*2.2+1.5])[::-1].clip(0,46); dens=S(-.6,1.4,fb(4,60,3))
for r in sz:
    for _ in range(6):
        cx,cy=R.random(2)*n
        if R.random()<.12+dens[int(cy),int(cx)]: break
    a=R.random()*np.pi; e=R.uniform(.55,1); m=int(r*1.4+3); yy,xx=np.mgrid[-m:m+1,-m:m+1]; u=(xx*np.cos(a)+yy*np.sin(a))/r;v=(-xx*np.sin(a)+yy*np.cos(a))/(r*e)
    p=R.uniform(2,3.4); ph=R.random(3)*6.28; th=np.arctan2(v,u); q=(np.abs(u)**p+np.abs(v)**p)**(1/p)*(1+.10*np.sin(3*th+ph[0])+.07*np.sin(5*th+ph[1]))
    fl=R.uniform(.35,.8); dome=np.where(q<1,(1-q**R.uniform(2,5))**.5,0)*r*fl; iy=(int(cy)+yy)%n;ix=(int(cx)+xx)%n; base=sand[int(cy),int(cx)]-r*fl*R.uniform(.15,.5)
    h=base+dome+(u*np.cos(ph[2])+v*np.sin(ph[2]))*r*.18*(q<1); k=(q<1)&(h>H[iy,ix]); H[iy[k],ix[k]]=h[k]; kind[iy[k],ix[k]]=1; tone[iy[k],ix[k]]=R.normal()
bank=G(kind,3,mode='wrap'); H=np.where(kind>0,H+fb(90,70,3)*.45,H+bank*1.6)
ao=np.clip(1-.055*np.maximum(G(H,7,mode='wrap')-H,0)-.05*np.maximum(G(H,2.2,mode='wrap')-H,0),.35,1.08)
grain=fb(256,90,1); var=fb(5,95,4)
sc=np.array([.80,.80,.80]); alb=np.ones((n,n,3)); 
alb[:]=np.array([1.0,1.0,1.0]); alb*=(1+.05*var+.07*grain)[...,None]
st=np.stack([.62+.10*tone,.60+.10*tone,.62+.11*tone],-1)*(1+.10*fb(60,97,3))[...,None]; dust=S(.2,1.1,norm(H,.6)[...,2]*1.3-.25+.12*fb(20,99,3))[...,None]
st=st*(1-.42*dust)+alb*.42*dust; alb=np.where(kind[...,None]>0,st,alb)*ao[...,None]; alb*=.74/alb.mean()
cv2.imwrite(OUT+'ground_c.jpg',np.clip(alb[...,::-1]**(1/2.2)*255*.98,0,255).astype(np.uint8),[1,86])
N=norm(H,.55); r=np.clip(.96-.10*kind,0,1); cv2.imwrite(OUT+'ground_n.jpg',np.clip(np.dstack([N[...,2],N[...,1],N[...,0]])*127.5+127.5,0,255).astype(np.uint8),[1,90])
# ---- rock, 1.4 m across: broken facets, bedding, vesicles, fractures
f=fb(4,200,5,.55); rid=1-np.abs(fb(5,210,4)); bed=np.sin((np.mgrid[:n,:n][0]/n*14*2*np.pi)+fb(3,220,3)*1.8)*S(-.5,1.5,fb(3,225,2))
cell=np.full((n,n),1e9);c2=cell.copy(); P=R.random((90,2))*n; yy,xx=np.mgrid[:n,:n]; wx=xx+per(6,230)*5;wy=yy+per(6,231)*5
for px,py in P: d=np.hypot((wx-px+n/2)%n-n/2,(wy-py+n/2)%n-n/2); c2=np.minimum(c2,np.maximum(d,cell)); cell=np.minimum(cell,d)
fr=np.exp(-((c2-cell)/3.2)**2)*S(-.3,.9,fb(3,240,3)); pit=S(1.5,2.3,fb(70,250,2))*S(-.5,1,fb(4,255,2))
H=f*9+rid*7+bed*1.6+fb(110,260,3)*.8-fr*7-pit*4; ao=np.clip(1-.045*np.maximum(G(H,9,mode='wrap')-H,0)-.07*np.maximum(G(H,2,mode='wrap')-H,0),.3,1.12)
a=(.72+.07*fb(8,270,4)+.05*fb(200,280,1)-.25*fr)*ao; tint=S(-.4,1.4,fb(5,290,3))[...,None]; col=a[...,None]*(np.array([1,.97,.95])*(1-tint*.35)+np.array([1.16,.86,.68])*tint*.35)
h8=(H-H.min())/np.ptp(H); cv2.imwrite(OUT+'rock_c.jpg',np.clip(cv2.resize(col[...,::-1].astype(np.float32),(768,768),interpolation=cv2.INTER_AREA)**(1/2.2)*255,0,255).astype(np.uint8),[1,85]); cv2.imwrite(OUT+'rock_h.png',(cv2.resize(h8.astype(np.float32),(512,512),interpolation=cv2.INTER_AREA)*255).astype(np.uint8))
