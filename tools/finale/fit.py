# The simulation as a map: where every point of the Earth has gone, at any time. Control values of a cubic B-spline lattice in the planet's own coordinates.
# fit.py c.bin flow.bin
import numpy as np, sys, json; from scipy.sparse import csr_matrix; from scipy.linalg import cho_factor, cho_solve
f=open(sys.argv[1],'rb'); N,nf=np.fromfile(f,np.int32,2); mat=np.fromfile(f,np.uint8,N); X=[];ts=[]; RS=.945
for k in range(nf):
    o=np.fromfile(f,np.float32,3); d=np.fromfile(f,np.float32,4*N).reshape(4,N); a=np.arctan2(o[2],o[1]); c,s=np.cos(a),np.sin(a); X.append(np.stack([d[0]*c+d[1]*s,-d[0]*s+d[1]*c,d[2]],1)/RS); ts.append(float(o[0]))
p0=X[0]; q=X[-1]; ev,V=np.linalg.eigh(np.cov(q.T)); ax=V[:,-1]*np.sign(V[0,-1]); g=np.linalg.lstsq(p0,q@ax,rcond=None)[0]; e1=g/np.linalg.norm(g); e3=np.array([0,0,1.]); e2=np.cross(e3,e1); e2/=np.linalg.norm(e2); e3=np.cross(e1,e2); E=np.stack([e1,e2,e3]); n=np.array([24,11,11]); L=np.array([1.16,1.22,1.22])
def basis(P):
    u=(P@E.T+L)/(2*L)*(n-3); i=np.clip(np.floor(u).astype(int),0,n-4); t=u-i; w=np.stack([(1-t)**3,3*t**3-6*t**2+4,-3*t**3+3*t**2+3*t+1,t**3],-1)/6     # P,3,4
    col=[];val=[]
    for a in range(4):
        for b in range(4):
            for c in range(4): col.append(((i[:,2]+c)*n[1]+i[:,1]+b)*n[0]+i[:,0]+a); val.append(w[:,0,a]*w[:,1,b]*w[:,2,c])
    m=len(P); return csr_matrix((np.concatenate(val),(np.tile(np.arange(m),64),np.concatenate(col))),shape=(m,n.prod()))
B=basis(p0); BB=(B.T@B).toarray(); D=[]
idx=np.arange(n.prod()).reshape(n[::-1]); rows=[]
for ax_ in range(3):
    a=np.moveaxis(idx,ax_,0); rows.append(np.stack([a[:-2].ravel(),a[1:-1].ravel(),a[2:].ravel()],1))
rows=np.concatenate(rows); m=len(rows); R=csr_matrix((np.tile([1,-2,1],m),(np.repeat(np.arange(m),3),rows.ravel())),shape=(m,n.prod())); A=BB+(R.T@R).toarray()*2.0+np.eye(n.prod())*1e-6; cf=cho_factor(A); keep=list(range(0,nf,2)); out=[]
for k in keep: V=cho_solve(cf,B.T@X[k]); e=np.linalg.norm(B@V-X[k],axis=1); out.append(V.astype(np.float32)); print(k,round(ts[k],2),'rms',e.std().round(4),'99%',np.percentile(e,99).round(4),'len',np.ptp(X[k]@ax).round(2))
out=np.array(out); mx=float(np.abs(out).max()); hd=json.dumps(dict(n=n.tolist(),L=L.tolist(),E=E.round(6).tolist(),t=[round(ts[k],4) for k in keep],mx=mx)).encode(); hd+=b' '*(-len(hd)%4); open(sys.argv[2],'wb').write(np.uint32(len(hd)).tobytes()+hd+(out/mx*32767).round().astype(np.int16).tobytes()); print(out.shape,out.nbytes//2//1024,'KB'); np.save('flow.npy',out)
