# How the crust comes apart: first along the plate boundaries it already has (Peter Bird's PB2002), then each plate into pieces, small ones along the edges.
# plates.py PB2002_plates.json crust.bin     one number per triangle of an icosphere (js/breakup.js builds the same sphere): plate * 1024... piece
import numpy as np, json, cv2, sys
def ico(L):
    t=(1+5**.5)/2; V=[np.array(v,float)/np.linalg.norm(v) for v in [(-1,t,0),(1,t,0),(-1,-t,0),(1,-t,0),(0,-1,t),(0,1,t),(0,-1,-t),(0,1,-t),(t,0,-1),(t,0,1),(-t,0,-1),(-t,0,1)]]; F=[(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)]
    for _ in range(L):
        C={}; G=[]
        def mid(a,b):
            k=(a,b) if a<b else (b,a)
            if k not in C: v=V[a]+V[b]; C[k]=len(V); V.append(v/np.linalg.norm(v))
            return C[k]
        for a,b,c in F: ab,bc,ca=mid(a,b),mid(b,c),mid(c,a); G+=[(a,ab,ca),(b,bc,ab),(c,ca,bc),(ab,bc,ca)]
        F=G
    return np.array(V),np.array(F)
V,F=ico(6); print(len(V),len(F)); C=V[F].mean(1); C/=np.linalg.norm(C,axis=1,keepdims=True)
W,H=4096,2048; lab=np.zeros((H,W),np.uint8); J=json.load(open(sys.argv[1])); names=[]
for f in J['features']:
    c=f['properties'].get('Code'); 
    if c not in names: names.append(c)
    i=names.index(c)+1; G=f['geometry']; P=G['coordinates'] if G['type']=='MultiPolygon' else [G['coordinates']]
    for p in P: q=np.array(p[0]); cv2.fillPoly(lab,[np.c_[(q[:,0]+180)/360*W,(90-q[:,1])/180*H].round().astype(np.int32)],i)
print(len(names),'plates, uncovered',(lab==0).mean()); m=lab==0
while (lab==0).any():
    d=cv2.dilate(lab,np.ones((3,3),np.uint8)); lab=np.where(lab==0,d,lab)
lat=np.arcsin(C[:,1]); a=np.arctan2(C[:,2],-C[:,0]); lon=a/(2*np.pi)%1; pl=lab[np.clip(((.5-lat/np.pi)*H).astype(int),0,H-1),np.clip((lon*W).astype(int),0,W-1)].astype(int)-1
# neighbours
E={}; 
for t,(x,y,z) in enumerate(F):
    for p,q in ((x,y),(y,z),(z,x)): E.setdefault((min(p,q),max(p,q)),[]).append(t)
nb=np.zeros((len(F),3),int); ct=np.zeros(len(F),int)
for a_,b_ in E.values(): nb[a_,ct[a_]]=b_; ct[a_]+=1; nb[b_,ct[b_]]=a_; ct[b_]+=1
for _ in range(3):      # no single triangles sticking out
    k=pl[nb]; s=(k[:,0]==k[:,1])&(k[:,0]!=pl)|(k[:,1]==k[:,2])&(k[:,1]!=pl)|(k[:,0]==k[:,2])&(k[:,0]!=pl); two=np.where(k[:,0]==k[:,1],k[:,0],np.where(k[:,1]==k[:,2],k[:,1],k[:,2])); pl=np.where(s,two,pl)
for i in range(len(names)):      # crumbs join a neighbour
    w=np.where(pl==i)[0]
    if 0<len(w)<40: k=pl[nb[w]].ravel(); k=k[k!=i]; 
    else: continue
    if len(k): pl[w]=np.bincount(k).argmax()
bd=np.where((pl[nb]!=pl[:,None]).any(1),0,99)
for _ in range(40): bd=np.minimum(bd,bd[nb].min(1)+1)
rng=np.random.default_rng(12); w=1+7*np.exp(-bd/3.5); K=640; seeds=[]; sp=[]
order=rng.choice(len(F),size=9000,replace=False,p=w/w.sum()); rmin=.055
for t in order:      # blue noise that is denser near the edges
    r=rmin*(1+2.4*(1-np.exp(-bd[t]/5)))*rng.uniform(.7,1.5)
    if seeds:
        S=C[seeds]; same=np.array(sp)==pl[t]
        if (same&(np.linalg.norm(S-C[t],axis=1)<r)).any(): continue
    seeds.append(t); sp.append(pl[t])
    if len(seeds)>=K: break
for i in np.unique(pl):
    if i not in sp: t=np.where(pl==i)[0]; seeds.append(t[len(t)//2]); sp.append(i)
seeds=np.array(seeds); sp=np.array(sp); print('pieces',len(seeds))
def hsh(p): p=p*.1031%1; s=(p*(np.roll(p,-1,-1)+31.32)).sum(-1,keepdims=True); p=p+s; return ((p[...,0]+p[...,1])*p[...,2])%1
def noise(p):
    i=np.floor(p); f=p-i; f=f*f*(3-2*f); r=0
    for dx in (0,1):
        for dy in (0,1):
            for dz in (0,1): r=r+hsh(i+[dx,dy,dz]+500.)*np.where(dx,f[:,0],1-f[:,0])*np.where(dy,f[:,1],1-f[:,1])*np.where(dz,f[:,2],1-f[:,2])
    return r
warp=lambda P:P+.070*np.stack([noise(P*7+o)-.5 for o in (0,11,23)],1)+.034*np.stack([noise(P*19+o)-.5 for o in (5,31,47)],1)+.02*np.stack([noise(P*47+o)-.5 for o in (7,37,57)],1)
Cw=warp(C); Sw=C[seeds]; fr=np.zeros(len(F),int); best=np.full(len(F),9.)
for j in range(len(seeds)): d=np.linalg.norm(Cw-Sw[j],axis=1); ok=(pl==sp[j])&(d<best); fr[ok]=j; best[ok]=d[ok]
for _ in range(2): k=fr[nb]; s=(k[:,0]==k[:,1])&(k[:,0]!=fr)|(k[:,1]==k[:,2])&(k[:,1]!=fr)|(k[:,0]==k[:,2])&(k[:,0]!=fr); two=np.where(k[:,0]==k[:,1],k[:,0],np.where(k[:,1]==k[:,2],k[:,1],k[:,2])); fr=np.where(s&(pl[nb[:,0]]>=0),two,fr)
u,fr=np.unique(fr,return_inverse=True); n=len(u); P_=np.zeros(n,int); 
for i in range(n): P_[i]=np.bincount(pl[fr==i]).argmax()
u2,P_=np.unique(P_,return_inverse=True); print(n,'pieces of',len(u2),'plates; triangles per piece',np.percentile(np.bincount(fr),[0,10,50,90,100]))
b=np.uint16([n,len(u2)]).tobytes()+P_.astype(np.uint16).tobytes()+fr.astype(np.uint16).tobytes(); open(sys.argv[2],'wb').write(b); import gzip; print(len(b),len(gzip.compress(b)))
# a look at it
im=np.zeros((512,1024,3),np.uint8); yy,xx=np.mgrid[0:512,0:1024]; la=(.5-(yy+.5)/512)*np.pi; a=(xx+.5)/1024*2*np.pi; D=np.stack([-np.cos(a)*np.cos(la),np.sin(la),np.sin(a)*np.cos(la)],-1).reshape(-1,3); from scipy.spatial import cKDTree; t=cKDTree(C).query(D)[1]; col=np.random.default_rng(1).integers(60,255,(n,3)); pc=np.random.default_rng(3).integers(40,200,(len(u2),3)); im=(col[fr[t]]*.35+pc[P_[fr[t]]]*.65).reshape(512,1024,3).astype(np.uint8); day=cv2.resize(cv2.imread('/home/claude/beyond-the-horizon/tex/sol/earth.jpg'),(1024,512)); cv2.imwrite('plates.jpg',np.vstack([im,cv2.addWeighted(day,.75,im,.35,0)]))
