import numpy as np, json, cv2, sys
from scipy.ndimage import gaussian_filter
import mh; from mh import *
OUT=(sys.argv[1] if len(sys.argv)>1 else '/home/claude/beyond-the-horizon/')
import os; os.makedirs(OUT+'mdl',exist_ok=True)
S=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
nrm=lambda a: a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
def frame(o,d):              # limb frame: -y runs along the limb, x stays sideways
    y=-nrm(np.array(d,float)); x=np.array([1.,0,0]); x=nrm(x-y*(x@y)); z=np.cross(x,y); m=np.eye(4); m[:3,0]=x;m[:3,1]=y;m[:3,2]=z;m[:3,3]=o; return m
def at(o): m=np.eye(4); m[:3,3]=o; return m
class Pack:
    def __init__(s): s.b=b'';s.h={'mesh':{},'bind':{}}
    def add(s,name,P,N,UV,I,B,K,extra=None):
        lo=P.min(0);hi=P.max(0);sc=(hi-lo).max()
        def put(a): 
            while len(s.b)%4: s.b+=b'\0'
            o=len(s.b); s.b+=a.tobytes(); return o
        order=np.argsort(-K,axis=1)[:,:4]; w=np.take_along_axis(K,order,1); w/=w.sum(1,keepdims=True); wq=np.round(w*255).astype(int); wq[:,0]+=255-wq.sum(1)
        e={'n':len(P),'i':len(I)*3,'lo':lo.tolist(),'sc':float(sc),'bind':B,
         'p':put(np.c_[np.round((P-lo)/sc*65535),np.zeros(len(P))].astype(np.uint16)),'nr':put(np.c_[np.round(N*127),np.zeros(len(P))].astype(np.int8)),
         'uv':put(np.round(np.clip(UV,0,1)*65535).astype(np.uint16)),'j':put(order.astype(np.uint8)),'w':put(wq.astype(np.uint8)),'ix':put(I.astype(np.uint32).ravel())}
        if extra is not None: e['c']=put(np.c_[np.round(np.clip(extra,0,1)*255)].astype(np.uint8))
        s.h['mesh'][name]=e; print(name,len(P),len(I))
    def save(s,f):
        h=json.dumps(s.h).encode(); h+=b' '*((4-len(h)%4)%4); open(OUT+'mdl/'+f,'wb').write(np.uint32(len(h)).tobytes()+h+s.b); print(f,len(s.b)//1024,'KB')
def vnormals(P,I):
    fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); n=np.zeros_like(P)
    for k in range(3): np.add.at(n,I[:,k],fn)
    return nrm(n)
noise=lambda n,f,seed: (lambda r: cv2.resize(r.random((f+3,f+3)).astype(np.float32),(n,n),interpolation=cv2.INTER_CUBIC))(np.random.default_rng(seed))
def fb(n,f,seed,o=5): return sum(noise(n,min(f*2**i,n//2),seed+i)*.5**i for i in range(o))/sum(.5**i for i in range(o))

# ============================== the suit: NASA Z2 ==============================
def suit(pk):
    d=np.load('/home/claude/t/z2.npz'); P,N,UV,I=d['P'],d['N'],d['UV'],d['I']
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
    u,inv=np.unique(np.round(P,4),axis=0,return_inverse=True); inv=inv.ravel(); Wd=inv[I]
    g=coo_matrix((np.ones(len(Wd)*2),(np.r_[Wd[:,0],Wd[:,1]],np.r_[Wd[:,1],Wd[:,2]])),shape=(len(u),len(u))); _,l=cc(g,False); cl=l[inv]
    K=np.zeros((len(P),14)); x,y,z=P.T
    joints={}
    for s,base,armc,glc,thc,shc,rgc,blc,btc,pat in ((1,2,41,40,28,31,32,37,38,42),(-1,5,0,1,4,6,8,5,7,3)):
        Sh=np.array([.215*s,1.475,.03]);El=np.array([.33*s,1.335,.2]);Wr=np.array([.285*s,1.16,.45])
        Hp=np.array([.11*s,.95,0]);Kn=np.array([.165*s,.505,.03]);An=np.array([.2*s,.05,0])
        joints[s]=(Sh,El,Wr,Hp,Kn,An)
        m=((cl==2)|(cl==pat))&(x*s>0)                                 # chest to sleeve
        w=S(.175,.262,x*s)*S(1.30,1.36,y+.0) if False else S(.18,.262,x*s)
        ds=(P-Sh)@nrm(El-Sh); w=np.where(m,np.maximum(w,0)*S(-.06,.05,ds)*np.maximum(S(1.33,1.42,y),S(.07,.13,z)*S(1.17,1.24,y)),0); K[m,base]=w[m]; K[m,0]=1-w[m]
        m=cl==armc; b=nrm(nrm(El-Sh)+nrm(Wr-El)); t=S(-.05,.05,(P-El)@b); K[m,base]=(1-t)[m]; K[m,base+1]=t[m]
        m=cl==glc; t=S(-.02,.05,(P-Wr)@nrm(Wr-El)); K[m,base+1]=(1-t)[m]; K[m,base+2]=t[m]
        lb=8 if s>0 else 11
        for c in (thc,rgc): m=cl==c; t=S(1.02,.84,y); K[m,lb]=t[m]; K[m,0]=1-t[m]
        m=cl==shc; t=S(.57,.44,y); K[m,lb]=(1-t)[m]; K[m,lb+1]=t[m]
        m=cl==blc; K[m,lb+1]=1
        m=cl==btc; t=S(.16,.09,y); K[m,lb+1]=(1-t)[m]; K[m,lb+2]=t[m]
    K[K.sum(1)==0,0]=1
    m=cl==10; t=S(.98,.80,y)*.6; L=S(-.05,.05,x); K[m]=0; K[m,8]=(t*L)[m]; K[m,11]=(t*(1-L))[m]; K[m,0]=1-t[m]
    B=[np.eye(4)]*14; B[0]=at([0,.95,0]); B[1]=at([0,1.61,0])
    for s,(Sh,El,Wr,Hp,Kn,An) in joints.items():
        a=2 if s>0 else 5; q=8 if s>0 else 11
        B[a]=frame(Sh,El-Sh);B[a+1]=frame(El,Wr-El);B[a+2]=frame(Wr,Wr-El);B[q]=frame(Hp,Kn-Hp);B[q+1]=frame(Kn,An-Kn);B[q+2]=at(An)
    pk.h['bind']['suit']=[np.linalg.inv(b).T.ravel().round(6).tolist() for b in B]
    tc=cl[I[:,0]]; part=lambda name,sel: (lambda t: (lambda v,r: pk.add(name,P[v],N[v],UV[v],r.reshape(-1,3),'suit',K[v]))(*np.unique(t,return_inverse=True)))(I[sel])
    ty=P[I].mean(1)[:,1]; hel=np.isin(tc,[11,39,12,14,15,17,18]); bt=np.isin(tc,[7,38])
    part('gold',tc==13); part('bubble',tc==16); part('pack',np.isin(tc,[9,23])); part('hood',hel); part('boots',bt); part('suit',~(np.isin(tc,[13,16,9,23])|hel|bt))
    # ---- maps, 2048 ----
    c=cv2.imread('n/z2_4.webp'); h=cv2.imread('n/z2_2.webp',0).astype(np.float32)/255; sp=cv2.imread('n/z2_0.webp').astype(np.float32).max(2)/255
    n=2048; c=cv2.resize(c,(n,n),interpolation=cv2.INTER_AREA).astype(np.float32)/255; h=cv2.resize(h,(n,n),interpolation=cv2.INTER_AREA); sp=cv2.resize(sp,(n,n),interpolation=cv2.INTER_AREA)
    # our own emblem over the agency patches and the flag
    def emb(cx,cy,r):
        yy,xx=np.mgrid[:n,:n]; X=(xx-cx)/r;Y=(yy-cy)/r;q=np.hypot(X,Y)
        col=np.zeros((n,n,3),np.float32); col[:]=(.46,.29,.16)
        col[q<.86]=(.17,.12,.08); col[(np.hypot(X,Y-1.55)<1.25)&(q<.86)]=(.28,.55,.84); col[(np.hypot(X,Y+.12)<.2)&(q<.86)]=(.8,.9,.95)
        a=S(1.02,.96,q)[...,None]; return col,a
    white=np.array([.78,.83,.85],np.float32)
    for x0,y0,x1,y1 in ((10,855,150,925+60),(20,1700,150,1862)): pass
    R=n/600
    for bx in ((19,383,40,407),(6,513,31,539),(31,505,51,526)):
        x0,y0,x1,y1=[int(v*R) for v in bx]; reg=c[y0:y1,x0:x1]; mk=np.abs(reg-1).max(2)>.03; reg[mk]=white
        cx,cy=(x0+x1)/2,(y0+y1)/2; col,a=emb(cx,cy,(x1-x0)*.46); c=c*(1-a)+col*a; h[y0:y1,x0:x1]=.5
    # dust where a Mars suit gets it, and stains less like soot, more like regolith
    lum=c.mean(2); st=S(.62,.12,lum)*(1-S(.05,.2,np.ptp(c,axis=2)))
    c=c*(1-.55*st[...,None])+np.array([.17,.27,.42],np.float32)*(.55*st[...,None])*(1.0)
    cl_=fb(n,10,5); c*=(.9+.2*cl_)[...,None]
    cv2.imwrite(OUT+'tex/suit_c.jpg',np.clip(c*255,0,255).astype(np.uint8),[1,86])
    # folds + the ripstop weave; the original height map keeps seams
    f1=fb(n,26,40,4); f2=fb(n,60,60,3); folds=np.abs(f1-.5)*-1.6+np.abs(f2-.5)*-.7
    yy,xx=np.mgrid[:n,:n]; weave=.5+.25*np.sin(xx*np.pi/2.5)+.25*np.sin(yy*np.pi/2.5)
    soft=S(.35,.05,sp); H=h*3.2+folds*5.5*soft+weave*.32*soft
    H=gaussian_filter(H,.6).astype(np.float32); gx=cv2.Sobel(H,cv2.CV_32F,1,0,ksize=3)/8;gy=cv2.Sobel(H,cv2.CV_32F,0,1,ksize=3)/8; Nn=np.dstack([np.ones_like(H),gy*2.2,-gx*2.2])  # b,g,r
    Nn/=np.linalg.norm(Nn,axis=2,keepdims=True); cv2.imwrite(OUT+'tex/suit_n.jpg',np.clip(Nn*127.5+127.5,0,255).astype(np.uint8),[1,88])
    hard=1-soft; r=np.clip(.86-.5*hard+.12*(cl_-.5)+.1*st,0.12,1); cv2.imwrite(OUT+'tex/suit_r.jpg',np.dstack([hard*.25*255,r*255,np.full_like(r,255)]).astype(np.uint8),[1,82])

# ============================== people: MakeHuman ==============================
BN={'upperarm':2,'lowerarm':3,'wrist':4,'finger':4,'metacarpal':4,'upperleg':8,'lowerleg':9,'foot':10,'toe':10}
def weights():
    K=np.zeros((len(V),14))
    for b,l in W.items():
        k=next((q for p,q in BN.items() if b.startswith(p)),None)
        if k is not None: k=k+(3 if b.endswith('.R') else 0)
        else: k=1 if b.split('.')[0].rstrip('0123456789-') in ('neck','head','eye','jaw','levator','oculi','orbicularis','oris','risorius','special','temporalis','tongue') else 0
        for i,w in l: K[i,k]+=w
    return K
KW=weights()
def uvsplit(v,faces):
    d={};P=[];ix=[]
    for f in faces:
        r=[]
        for c in f:
            if c not in d: d[c]=len(P); P.append(c)
            r.append(d[c])
        ix+= [[r[0],r[1],r[2]],[r[0],r[2],r[3]]] if len(r)==4 else [r[:3]]
    P=np.array(P); return P[:,0],VT[P[:,1]],np.array(ix)
def smoothn(v):
    I=[]; 
    for f,g in zip(F,G):
        if g=='body': q=[c[0] for c in f]; I+=[[q[0],q[1],q[2]],[q[0],q[2],q[3]]] if len(q)==4 else [q[:3]]
    return vnormals(v,np.array(I))
def bindp(v):
    B=[np.eye(4)]*14; B[0]=at([0,.95,0]); B[1]=at([0,1.61,0])
    for s,c in ((1,'L'),(-1,'R')):
        j=lambda b: head(v,b+'.'+c); a=2 if s>0 else 5; q=8 if s>0 else 11; Sh,El,Wr=j('upperarm01'),j('lowerarm01'),j('wrist'); Hp,Kn,An=j('upperleg01'),j('lowerleg01'),j('foot')
        A0=np.array([An[0],.05,An[2]]); B[a]=frame(Sh,El-Sh);B[a+1]=frame(El,Wr-El);B[a+2]=frame(Wr,Wr-El);B[q]=frame(Hp,Kn-Hp);B[q+1]=frame(Kn,A0-Kn);B[q+2]=at(A0)
    return [np.linalg.inv(b).T.ravel().round(6).tolist() for b in B]
def raster(uv,ix,at_,n):
    out=np.zeros((n,n,at_.shape[1]),np.float32); m=np.zeros((n,n),bool); q=np.c_[uv[:,0]*n-.5,(1-uv[:,1])*n-.5]
    for t in ix:
        a,b,c=q[t]; x0,y0=np.floor(np.minimum(np.minimum(a,b),c)).astype(int)-1; x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)).astype(int)+2; x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,n),min(y1,n)
        if x1<=x0 or y1<=y0: continue
        yy,xx=np.mgrid[y0:y1,x0:x1]; D=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(D)<1e-9: continue
        w1=((xx-a[0])*(c[1]-a[1])-(c[0]-a[0])*(yy-a[1]))/D; w2=((b[0]-a[0])*(yy-a[1])-(xx-a[0])*(b[1]-a[1]))/D; w0=1-w1-w2; e=-.12; k=(w0>=e)&(w1>=e)&(w2>=e)&~m[y0:y1,x0:x1]|((w0>=0)&(w1>=0)&(w2>=0))
        if k.any(): out[y0:y1,x0:x1][k]=(w0[k,None]*at_[t[0]]+w1[k,None]*at_[t[1]]+w2[k,None]*at_[t[2]]); m[y0:y1,x0:x1]|=k
    return out,m
def n3(p,f,seed):            # cheap 3-D value noise
    r=np.random.default_rng(seed).random((32,32,32)).astype(np.float32); q=p*f; i=np.floor(q).astype(int); t=q-i; t=t*t*(3-2*t); o=0
    for a in (0,1):
        for b in (0,1):
            for c in (0,1): o=o+r[(i[...,0]+a)%32,(i[...,1]+b)%32,(i[...,2]+c)%32]*np.where(a,t[...,0],1-t[...,0])*np.where(b,t[...,1],1-t[...,1])*np.where(c,t[...,2],1-t[...,2])
    return o
def scalp(p,fem):            # signed: >0 under hair
    x,y,z=np.moveaxis(p,-1,0); kz=[-.08,-.045,0,.028,.045,.062,.078,.1,.125,.145]; ky=[1.655,1.66,1.685,1.722,1.735,1.712,1.735,1.775,1.79,1.797]
    if fem: ky=[1.65,1.655,1.68,1.715,1.735,1.735,1.75,1.775,1.79,1.796]
    return y-np.interp(z,kz,ky)+(n3(p,140,3)-.5)*.007
def person_mesh(pk,name,v,fem,skin,hairc,clothed):
    vn=smoothn(v); hd=lambda f: np.mean([v[c[0]][1] for c in f])
    body=[f for f,g in zip(F,G) if g=='body']; yo=np.array([hd(f) for f in body]); xo=np.array([abs(np.mean([v[c[0]][0] for c in f])) for f in body])
    pk.h['bind'][name]=bindp(v)
    neckcut=1.50 if clothed else 1.53
    hf=[f for f,y,x in zip(body,yo,xo) if y>neckcut and x<.13]
    vi,uv,ix=uvsplit(v,hf); lo=uv.min(0);sc=(uv.max(0)-lo).max()*1.004; uv2=(uv-lo)/sc
    pk.add(name+'_head',v[vi],vn[vi],np.c_[uv2[:,0],1-uv2[:,1]],ix,name,KW[vi])
    # ---- the face, painted from where each texel sits on the head ----
    n=2048; at_=np.c_[v[vi],vn[vi]]; T,m=raster(uv2,ix,at_,n); p=T[...,:3]; nn=nrm(T[...,3:]+1e-6); x,y,z=p[...,0],p[...,1],p[...,2]; ax=np.abs(x)
    E=head(v,'eye.L'); sk=np.array(skin); col=np.tile(sk,(n,n,1)).astype(np.float32)
    mott=n3(p,60,1)*.6+n3(p,160,2)*.4; col*=(1+(mott-.5)*.16)[...,None]
    def tint(c,a): 
        nonlocal col; a=np.clip(a,0,1)[...,None]; col=col*(1-a)+col*np.array(c)*a
    g=lambda cx,cy,rx,ry: np.exp(-((ax-cx)/rx)**2-((y-cy)/ry)**2)*S(.03,.08,z)
    tint([1.10,.78,.74],g(.042,1.678,.022,.018)*.75); tint([1.12,.74,.70],g(0,1.688,.012,.014)*.8)          # cheeks, nose
    tint([1.05,.74,.68],S(.066,.078,ax)*S(.06,.03,z)*S(1.67,1.69,y)*S(1.76,1.74,y)*.8)                               # ears
    tint([.80,.66,.68],g(E[0],E[1]-.013,.018,.008)*.75); tint([.78,.66,.62],g(E[0],E[1]+.006,.02,.01)*.6)                       # under and over the eyes
    ml=1.6445; lw=.027; upp=S(0,.0016,y-ml)*S(.0105*(1-(ax/lw)**2).clip(0,1)+.0004,.007*(1-(ax/lw)**2).clip(0,1),y-ml); low=S(0,-.0016,y-ml)*S(-.0125*np.sqrt((1-(ax/lw)**2).clip(0,1))-.0004,-.0085*np.sqrt((1-(ax/lw)**2).clip(0,1)),y-ml)
    lips=np.clip(upp+low+np.exp(-((y-ml)/.002)**2),0,1)*S(lw+.001,lw-.004,ax)*S(.11,.13,z); tint([.92,.62,.62] if not fem else [.98,.56,.58],lips*.9); tint([.35,.25,.25],np.exp(-((y-ml)/.0011)**2)*S(.026,.02,ax)*S(.12,.13,z)*.7)
    fine=n3(p,900,4); spots=S(.80,.9,n3(p,330,9)); tint([.8,.68,.6],spots*.35)
    # brows: arcs of short hairs
    bx=(ax-.012)/.043; bc=np.clip(bx,0,1); by=E[1]+.0215+.006*np.sin(bc*2.3)-.004*bc**3; bw=(.0056 if not fem else .0040)*(1-.58*bc**1.3)
    # each hair leaves the skin in its own direction: up beside the nose, outward along the arch, down at the tail
    th=np.radians(np.interp(bc,[0,.15,.45,.8,1],[82,62,34,14,-6])); wob=(n3(p,260,8)-.5)*.0016; u=ax*np.cos(th)+(y-by)*np.sin(th); w=-ax*np.sin(th)+(y-by)*np.cos(th)+wob; hq=lambda k,l,s: n3(np.stack([u*l,w*k,np.full_like(u,s*1.7)],-1),1.,20+s)
    hs=np.maximum(S(.46,.62,hq(1500,150,1)),S(.50,.66,hq(1150,110,2))*.85); rag=(hq(1300,60,3)-.5)*.9; brow=S(1.10,.55,np.abs(y-by)/bw+rag)*S(-.06,.10,bx+rag*.10)*S(1.10,.86,bx+rag*.06)*S(.05,.08,z)
    brow*=.24+.76*hs
    beard=np.zeros_like(y)
    if not fem:
        edge=np.interp(z,[.02,.06,.075,.1,.125,.15],[1.70,1.70,1.69,1.668,1.660,1.660]); beard=S(.006,-.012,y-edge)*S(1.585,1.612,y+.1*(z<.02))*(1-S(.0,.6,lips)); must=S(.031,.02,ax)*S(1.670,1.664,y)*S(1.650,1.655,y)*S(.12,.13,z)*(1-lips); beard=np.clip(np.maximum(beard,must)-g(0,ml-.02,.006,.004)*0,0,1); beard*=S(-.01,.02,z)
    st=S(.50,.72,n3(p,1500,6))*beard; hc=np.array(hairc)
    sc_=S(-.003,.008,scalp(p,fem)); a=np.clip(brow*.92+st*.62+beard*.24+sc_*.93,0,.97)[...,None]; col=col*(1-a)+hc*(.8+.5*fine)[...,None]*a
    col=np.where(m[...,None],col,0)
    k=np.ones((3,3),np.uint8); mm=m.astype(np.uint8); cc_=col.astype(np.float32)
    for _ in range(10): dl=cv2.dilate(cc_,k); cc_=np.where(mm[...,None]>0,cc_,dl); mm=cv2.dilate(mm,k)
    srgb=np.where(cc_<.0031308,cc_*12.92,1.055*np.clip(cc_,0,1)**(1/2.4)-.055); cv2.imwrite(OUT+f'tex/{name}_c.jpg',np.clip(srgb[...,::-1]*255,0,255).astype(np.uint8),[1,90])
    pores=n3(p,1100,12)*.6+n3(p,2300,13)*.4; wr=n3(p*[1,3.5,1],90,14); H=(pores-.5)*1.1+(wr-.5)*1.2*S(1.75,1.77,y)*S(.09,.12,z)+st*1.4+brow*2-np.exp(-((y-ml)/.0014)**2)*S(.026,.02,ax)*S(.12,.13,z)*5+np.sin(x*3000)*lips*.5
    gx=cv2.Sobel(H.astype(np.float32),cv2.CV_32F,1,0,ksize=3)/8;gy=cv2.Sobel(H.astype(np.float32),cv2.CV_32F,0,1,ksize=3)/8; Nn=np.dstack([np.ones_like(gx),gy*.7,-gx*.7]); Nn[~m]=[1,0,0]; Nn/=np.linalg.norm(Nn,axis=2,keepdims=True); cv2.imwrite(OUT+f'tex/{name}_n.jpg',np.clip(Nn*127.5+127.5,0,255).astype(np.uint8),[1,88])
    # ---- hair: many thin copies of the scalp, each a little further out; the shader leaves only strands ----
    sh=scalp(v[vi],fem); keep=(sh[ix]>-.008).any(1); q,r=np.unique(ix[keep],return_inverse=True); ln=S(-.004,.02,sh[q])*(S(1.70,1.80,v[vi][q,1])*.8+.2)
    pk.add(name+'_hair',v[vi][q],vn[vi][q],uv2[q],r.reshape(-1,3),name,KW[vi][q],np.c_[ln,ln,ln,ln])
    # ---- eyes ----
    ob=[l.split() for l in open(M+'high-poly.obj')]; ov=np.array([[float(a) for a in l[1:4]] for l in ob if l and l[0]=='v']); ot=np.array([[float(a) for a in l[1:3]] for l in ob if l and l[0]=='vt']); of=[[tuple(int(y)-1 for y in c.split('/')[:2]) for c in l[1:]] for l in ob if l and l[0]=='f']
    fit=[];rd=False;scl=[1,1,1]
    for l in open(M+'high-poly.mhclo'):
        s=l.split()
        if not s: continue
        if s[0] in('x_scale','y_scale','z_scale'): i='xyz'.index(s[0][0]); scl[i]=abs(v[int(s[1])][i]-v[int(s[2])][i])/float(s[3])
        elif s[0]=='verts': rd=True
        elif rd and s[0].lstrip('-').isdigit():
            if len(s)==1: fit.append(v[int(s[0])])
            elif len(s)>=9: w=np.array([float(a) for a in s[3:6]]); fit.append(w@v[[int(a) for a in s[:3]]]+np.array([float(a) for a in s[6:9]])*scl)
        elif rd: rd=False
    fit=np.array(fit); print('eye fit',len(fit),len(ov)); 
    d={};Q=[];ii=[]
    for f in of:
        r=[d.setdefault(c,len(d)) for c in f]; ii+=[[r[0],r[1],r[2]],[r[0],r[2],r[3]]] if len(r)==4 else [r[:3]]
    Q=np.array(list(d)); ii=np.array(ii); al=cv2.imread(M+'brown_eye.png',-1); al=al[...,3] if al.shape[2]==4 else np.full(al.shape[:2],255); cu=ot[Q[:,1]][ii].mean(1); ii=ii[al[np.clip(((1-cu[:,1])*al.shape[0]).astype(int),0,al.shape[0]-1),np.clip((cu[:,0]*al.shape[1]).astype(int),0,al.shape[1]-1)]>128]; K1=np.zeros((len(Q),14)); K1[:,1]=1; en=vnormals(fit,np.array([[Q[a][0] for a in t] for t in ii])); pk.add(name+'_eyes',fit[Q[:,0]],en[Q[:,0]],np.c_[ot[Q[:,1]][:,0],1-ot[Q[:,1]][:,1]],ii,name,K1)
    if not clothed: return
    # ---- hands ----
    arm=KW[:,4]+KW[:,7]; wrists=[f for f in body if np.mean([arm[c[0]]+.6*(KW[c[0],3]+KW[c[0],6]) for c in f])>.60]
    vi,uv,ix=uvsplit(v,wrists); pk.add(name+'_hands',v[vi],vn[vi],(uv*6)%1,ix,name,KW[vi])
    # ---- clothes: the body's own surface, let out, with its own folds ----
    legs=KW[:,8:14].sum(1); feet=KW[:,10]+KW[:,13]; armw=KW[:,2:8].sum(1); handw=arm
    wd=np.unique([[c[0] for c in f] if len(f)==4 else [f[0][0],f[1][0],f[2][0],f[2][0]] for f in body],axis=0)
    ed=np.unique(np.sort(np.r_[wd[:,[0,1]],wd[:,[1,2]],wd[:,[2,3]],wd[:,[3,0]]],axis=1),axis=0); ed=ed[ed[:,0]!=ed[:,1]]
    def relax(p,it,k=.5):
        p=p.copy()
        for _ in range(it):
            a=np.zeros_like(p);n=np.zeros(len(p)); 
            for q,r in ((0,1),(1,0)): np.add.at(a,ed[:,q],p[ed[:,r]]); np.add.at(n,ed[:,q],1)
            m=n>0; p[m]+=k*(a[m]/n[m,None]-p[m])
        return p
    def shell(nm,sel,off,wr,fields,it):
        fs=[f for f in body if sel(np.mean([v[c[0]] for c in f],0),[c[0] for c in f])]; vi,uv,ix=uvsplit(v,fs)
        B=relax(v,it); allf=np.arange(len(v)); o=off(v,allf); P0=B+vn*(o[:,None]+np.maximum(0,((v-B)*vn).sum(1))[:,None]*.9)       # let out, but never inside the body
        f1=n3(P0*[1,1.8,1],20,31)-.5; f2=n3(P0*[1,2.6,1],46,32)-.5; P0=P0+vn*((np.abs(f1)*-1.5+.35+np.abs(f2)*-.7)*wr(v,allf))[:,None]
        P=P0[vi]; Kk=KW[vi]; I=ix; src=v[vi]; A=np.c_[P,uv,Kk,src]
        for fl in fields:                                     # cut clean edges: triangles crossing a line are split on it
            val=fl(A[:,-3:],A[:,5:19]); out=[]; add=[]; cache={}
            def cutp(a,b):
                k=(min(a,b),max(a,b))
                if k not in cache: t=val[a]/(val[a]-val[b]); cache[k]=len(A)+len(add); add.append(A[a]*(1-t)+A[b]*t)
                return cache[k]
            for t in I:
                q=[]; 
                for e in range(3):
                    a,b=t[e],t[(e+1)%3]
                    if val[a]>=0: q.append(a)
                    if (val[a]>=0)!=(val[b]>=0): q.append(cutp(a,b))
                for e in range(1,len(q)-1): out.append([q[0],q[e],q[e+1]])
            A=np.r_[A,np.array(add)] if add else A; I=np.array(out)
        u,I=np.unique(I,return_inverse=True); A=A[u]; I=I.reshape(-1,3); P=A[:,:3]
        _,inv=np.unique(np.round(P,5),axis=0,return_inverse=True); inv=inv.ravel(); nn_=np.zeros((inv.max()+1,3)); fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])
        for k in range(3): np.add.at(nn_,inv[I[:,k]],fn)
        pk.add(name+'_'+nm,P,nrm(nn_)[inv],A[:,3:5],I,name,A[:,5:19])
    hnd=lambda K: K[:,4]+K[:,7]
    arms=lambda i: S(.2,.8,armw[i])
    shell('coat',lambda c,i: c[1]>.80 and c[1]<1.60 and handw[i].mean()<.9, lambda P,i: .017*(1-arms(i))+.011*arms(i)+.022*S(1.12,.90,P[:,1])*(1-arms(i))-.007*S(1.46,1.56,P[:,1])*(1-arms(i)), lambda P,i: (.010+.012*arms(i))*S(1.57,1.48,P[:,1]),
        [lambda p,K: p[:,1]-.875, lambda p,K: 1.592-.42*np.maximum(p[:,2],-.03)-p[:,1], lambda p,K: .45-hnd(K), lambda p,K: np.where(p[:,2]>.02,np.abs(p[:,0])-(.022+.055*S(1.05,1.45,p[:,1])),.1)],14)
    shell('shirt',lambda c,i: c[1]>.86 and c[1]<1.62 and abs(c[0])<.20 and armw[i].mean()<.45, lambda P,i: np.full(len(P),.007), lambda P,i: np.full(len(P),.005),[lambda p,K: p[:,1]-.90, lambda p,K: 1.600-.46*np.maximum(p[:,2],-.03)-p[:,1]],8)
    shell('jeans',lambda c,i: c[1]>.06 and c[1]<1.10 and feet[i].mean()<.95 and armw[i].mean()<.2, lambda P,i: .009+.006*S(.9,.5,P[:,1])+.012*S(.45,.10,P[:,1]), lambda P,i: .008+.012*S(.40,.12,P[:,1])+.006*np.exp(-((P[:,1]-.53)/.06)**2),[lambda p,K: p[:,1]-.095, lambda p,K: 1.03-p[:,1]],5)
if __name__=='__main__':
    a=Pack(); suit(a); a.save('suit.bin')
    face={'head/head-rectangular':.35,'nose/nose-width2-incr':0} if 0 else {}
    b=Pack(); person_mesh(b,'vega',person('male',42,.45,face,1.84),False,[.47,.27,.185],[.022,.016,.012],True); person_mesh(b,'lyra',person('female',36,.45,{},1.84),True,[.52,.31,.225],[.020,.014,.011],False); b.save('people.bin')
    e=cv2.resize(cv2.imread(M+'brown_eye.png'),(512,512),interpolation=cv2.INTER_AREA); cv2.imwrite(OUT+'tex/eye.jpg',e,[1,90])
