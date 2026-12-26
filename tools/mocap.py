# Human motion for the game's own skeleton, from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu, free for use in products).
# BVH in, one small file of joint rotations out: walk / jog / run as averaged, seamless cycles; idle and talking as long loops.
import numpy as np, struct, json, sys
U=2.54/45.0                                      # metres per file unit
def parse(p):
    L=open(p).read().replace('\r','').split('\n'); J=[]; st=[]; i=0
    while not L[i].startswith('MOTION'):
        w=L[i].split(); i+=1
        if not w: continue
        if w[0] in('ROOT','JOINT'): J.append(dict(n=w[1],p=st[-1] if st else -1,c=[])); cur=len(J)-1
        elif w[0]=='End': J.append(dict(n='End',p=st[-1],c=[])); cur=len(J)-1
        elif w[0]=='{': st.append(cur)
        elif w[0]=='}': st.pop()
        elif w[0]=='OFFSET': J[st[-1]]['o']=np.array(list(map(float,w[1:4])))
        elif w[0]=='CHANNELS': J[st[-1]]['c']=w[2:]
    n=int(L[i+1].split()[1]); ft=float(L[i+2].split()[2]); D=np.array([list(map(float,l.split())) for l in L[i+3:i+3+n]]); return J,D,ft
def rot(ax,a): c,s=np.cos(a),np.sin(a); z=np.zeros_like(a); o=np.ones_like(a); M={'X':[[o,z,z],[z,c,-s],[z,s,c]],'Y':[[c,z,s],[z,o,z],[-s,z,c]],'Z':[[c,-s,z],[s,c,z],[z,z,o]]}[ax]; return np.moveaxis(np.array(M),-1,0)
def world(J,D):
    n=len(D); R=[None]*len(J); P=[None]*len(J); k=0
    for i,j in enumerate(J):
        t=np.tile(j['o'],(n,1)); r=np.tile(np.eye(3),(n,1,1))
        for c in j['c']:
            v=D[:,k]; k+=1
            if c.endswith('position'): t=t.copy(); t[:,'XYZ'.index(c[0])]=v
            else: r=r@rot(c[0],np.radians(v))
        if j['p']<0: R[i]=r; P[i]=t
        else: R[i]=R[j['p']]@r; P[i]=P[j['p']]+np.einsum('nij,nj->ni',R[j['p']],t)
    ix={j['n']:i for i,j in enumerate(J)}; return ix,R,P
def m2q(M):
    M=np.asarray(M); q=np.zeros(M.shape[:-2]+(4,)); t=np.trace(M,axis1=-2,axis2=-1); w=np.sqrt(np.maximum(0,1+t))/2; x=np.sqrt(np.maximum(0,1+M[...,0,0]-M[...,1,1]-M[...,2,2]))/2; y=np.sqrt(np.maximum(0,1-M[...,0,0]+M[...,1,1]-M[...,2,2]))/2; z=np.sqrt(np.maximum(0,1-M[...,0,0]-M[...,1,1]+M[...,2,2]))/2
    x=np.copysign(x,M[...,2,1]-M[...,1,2]); y=np.copysign(y,M[...,0,2]-M[...,2,0]); z=np.copysign(z,M[...,1,0]-M[...,0,1]); q=np.stack([x,y,z,w],-1); return q/np.linalg.norm(q,axis=-1,keepdims=True)
def q2m(q): x,y,z,w=[q[...,i] for i in range(4)]; return np.stack([np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],-1),np.stack([2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],-1),np.stack([2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],-1)],-2)
def slerp(a,b,k): d=np.sum(a*b,-1,keepdims=True); b=np.where(d<0,-b,b); q=a*(1-k)+b*k; return q/np.linalg.norm(q,axis=-1,keepdims=True)
Rz=lambda t: np.array([[np.cos(t),-np.sin(t),0],[np.sin(t),np.cos(t),0],[0,0,1]])
NAMES=['hips','neck','shL','elL','shR','elR','hpL','knL','anL','hpR','knR','anR']
def smoothT(q,s):                                 # low-pass a quaternion track
    if s<=0: return q
    q=q.copy()
    for i in range(1,len(q)): 
        f=np.sum(q[i]*q[i-1],-1)<0; q[i][f]*=-1
    k=np.exp(-.5*(np.arange(-int(3*s),int(3*s)+1)/s)**2); k/=k.sum(); o=np.empty_like(q); pad=len(k)//2; Q=np.concatenate([np.repeat(q[:1],pad,0),q,np.repeat(q[-1:],pad,0)])
    for j in range(q.shape[1]):
        for c in range(4): o[:,j,c]=np.convolve(Q[:,j,c],k,'valid')
    return o/np.linalg.norm(o,axis=-1,keepdims=True)
def track(p,sm=3,yawsm=60):
    J,D,ft=parse(p); D=D[1:]; ix,R,P=world(J,D); T=lambda n:np.array(m2q(R[ix[n]]))
    C={}
    def con(a,b):                                 # the turn that lays our straight-down limb along the file's rest direction
        d=J[ix[b]]['o'] if b!='End' else np.array([1,0,0]); return Rz(np.arctan2(d[0],-d[1]))
    hip=T('Hips'); ch=T('Spine1'); H=q2m(slerp(hip,ch,.55)); f=q2m(slerp(hip,ch,.35))[:,:,2]; yw=np.unwrap(np.arctan2(f[:,0],f[:,2])); k=np.ones(yawsm*2+1)/(yawsm*2+1); ys=np.convolve(np.pad(yw,yawsm,mode='edge'),k,'valid'); RY=np.moveaxis(np.array([[np.cos(ys),0*ys,np.sin(ys)],[0*ys,1+0*ys,0*ys],[-np.sin(ys),0*ys,np.cos(ys)]]),-1,0); inv=np.swapaxes(RY,1,2)
    W={}; W['hips']=inv@H; W['neck']=inv@R[ix['Head']]
    for s,S in(('L','Left'),('R','Right')):
        sg=1 if s=='L' else -1; Ca=Rz(sg*np.pi/2)
        W['sh'+s]=inv@R[ix[S+'Arm']]@Ca; W['el'+s]=inv@R[ix[S+'ForeArm']]@Ca
        W['hp'+s]=inv@R[ix[S+'UpLeg']]@con(S+'UpLeg',S+'Leg'); W['kn'+s]=inv@R[ix[S+'Leg']]@con(S+'Leg',S+'Foot'); W['an'+s]=inv@R[ix[S+'Foot']]
    par={'neck':'hips','shL':'hips','elL':'shL','shR':'hips','elR':'shR','hpL':'hips','knL':'hpL','anL':'knL','hpR':'hips','knR':'hpR','anR':'knR'}
    Q=np.stack([m2q(W[n] if n=='hips' else np.swapaxes(W[par[n]],1,2)@W[n]) for n in NAMES],1); Q=smoothT(Q,sm)
    pos=P[ix['Hips']]*U; leg=(np.linalg.norm(J[ix['LeftLeg']]['o'])+np.linalg.norm(J[ix['LeftFoot']]['o']))*U
    fw=np.stack([np.sin(ys),0*ys,np.cos(ys)],-1); sd=np.stack([np.cos(ys),0*ys,-np.sin(ys)],-1); return dict(Q=Q,pos=pos,leg=leg,fw=fw,sd=sd,ft=ft)
def fk(q):                                        # soles of both boots for a pose, hip joint at the origin height
    M=q2m(q); H=M[...,0,:,:]; out=[]
    for a,sx in((6,1),(9,-1)):
        T=H@M[...,a,:,:]; S=T@M[...,a+1,:,:]; F=S@M[...,a+2,:,:]; p=H@np.array([.11*sx,0,0])+T@np.array([0,-.46,0])+S@np.array([0,-.44,0]); out.append((p,p+F@np.array([0,-.052,-.065]),p+F@np.array([0,-.052,.165])))
    return out
def low(q): o=fk(q); return np.min(np.stack([o[0][1][...,1],o[0][2][...,1],o[1][1][...,1],o[1][2][...,1]],-1),-1)
def thigh(q): M=q2m(q[:,0])@q2m(q[:,6]); return np.arctan2(-M[:,2,1]*-1,M[:,1,1])
def qmul(a,b): x1,y1,z1,w1=[a[...,i] for i in range(4)]; x2,y2,z2,w2=[b[...,i] for i in range(4)]; return np.stack([w1*x2+x1*w2+y1*z2-z1*y2,w1*y2-x1*z2+y1*w2+z1*x2,w1*z2+x1*y2-y1*x2+z1*w2,w1*w2-x1*x2-y1*y2-z1*z2],-1)
def conj(q): return q*np.array([-1,-1,-1,1.])
def cycle(p,lo,hi,N=40,flight=False,trim=(.05,.95),sm=3):
    # the stretch of the take whose end looks and moves most like its beginning; what little is left over is spread along the whole cycle
    t=track(p,sm); Q=t['Q']; n=len(Q); o=fk(Q); M=q2m(Q); hands=[]
    for a in(2,4): A=M[:,0]@M[:,a]; B=A@M[:,a+1]; hands.append(A@np.array([0,-.3,0])+B@np.array([0,-.3,0]))
    F=np.concatenate([o[0][0],o[1][0],hands[0],hands[1]],1); V=np.gradient(F,axis=0)*12; G=np.concatenate([F,V],1); a,b=int(n*trim[0]),int(n*trim[1]); best=(9e9,0,0)
    for L in range(lo,hi):
        if b-L<=a: break
        d=((G[a:b-L]-G[a+L:b])**2).sum(1); k=int(d.argmin())
        if d[k]<best[0]: best=(d[k],a+k,a+k+L)
    e,u,v=best; x=np.linspace(u,v,N+1); i=np.minimum(x.astype(int),n-2); f=(x-i)[:,None,None]; q=slerp(Q[i],Q[i+1],f); dq=qmul(q[0],conj(q[-1])); dq=np.where(dq[:,3:]<0,-dq,dq); I=np.zeros_like(dq); I[:,3]=1
    q=np.stack([qmul(slerp(I,dq,k/N),q[k]) for k in range(N)]); L=-low(q); r=.90/t['leg']; Y=np.interp(x,np.arange(n),t['pos'][:,1]); Y=(Y-np.linspace(0,Y[-1]-Y[0],N+1))[:-1]; Y=(Y-Y.mean())*r
    d=t['pos'][v]-t['pos'][u]; sp=np.hypot(d[0],d[2])/((v-u)*t['ft'])*r; m=t['pos']-t['pos'][u]; h=d.copy(); h[1]=0; h/=np.linalg.norm(h); side=np.array([h[2],0,-h[0]]); X=np.interp(x,np.arange(n),m@side)[:-1]; X=(X-X.mean())*r
    if flight: base=(L-Y).max(); y=np.maximum(Y+base,L)
    else: y=np.convolve(np.concatenate([L[-3:],L,L[:3]]),np.array([1,2,3,4,3,2,1])/16,'valid'); y=np.maximum(y,L-.012)
    # start every cycle with the left foot at its furthest forward, so walk, jog and run can be blended in step
    fz=fk(q)[0][0][:,2]; s=int(fz.argmax()); q=np.roll(q,-s,0); y=np.roll(y,-s); X=np.roll(X,-s); dur=(v-u)*t['ft']
    print(p.split('/')[-1],'frames',n,'match %.4f'%e,'speed %.2f m/s'%sp,'cycle %.2f s'%dur,'hip %.3f..%.3f'%(y.min(),y.max()),'sway %.3f'%np.ptp(X)); return dict(q=q,y=y,x=X,v=float(sp),dur=dur,loop=1)
def long(p,a,b,fps=15,fade=1.2,sm=5):
    t=track(p,sm,240); st=int(round(1/t['ft']/fps)); Q=t['Q'][int(a/t['ft']):int(b/t['ft'])][::st]; x=np.einsum('ni,ni->n',t['pos']-t['pos'].mean(0),t['sd'])[int(a/t['ft']):int(b/t['ft'])][::st]; n=int(fade*fps); m=len(Q)-n; q=Q[:m].copy()
    for i in range(n): k=i/n; k=k*k*(3-2*k); q[i]=slerp(Q[m+i],Q[i],k); x[i]=x[m+i]*(1-k)+x[i]*k
    x=x[:m]; y=-low(q); y=np.convolve(np.pad(y,2,mode='wrap'),np.ones(5)/5,'valid'); print(p.split('/')[-1],'frames',m,'hip %.3f..%.3f'%(y.min(),y.max())); return dict(q=q,y=y,x=(x-x.mean())*.9/t['leg'],v=0,dur=m/fps,loop=1)
def once(p,a,b,fps=20,sm=4):                          # a one-way action (getting up): the hips keep the height they really had
    t=track(p,sm,200); st=int(round(1/t['ft']/fps)); A,B=int(a/t['ft']),int(b/t['ft']); q=t['Q'][A:B][::st]; r=.9/t['leg']; y=t['pos'][A:B,1][::st]*r; y=y-y[-1]-low(q[-1:])[0]; y=np.maximum(y,.13); print(p.split('/')[-1],'frames',len(q),'hip %.3f..%.3f'%(y.min(),y.max())); return dict(q=q,y=y,x=np.zeros(len(q)),v=0,dur=(b-a),loop=0)
if __name__=='__main__':
    D=sys.argv[1]; out={}
    out['slow']=cycle(D+'/007/07_04.bvh',130,200); out['walk']=cycle(D+'/035/35_01.bvh',110,170); out['jog']=cycle(D+'/035/35_17.bvh',70,110,flight=True); out['run']=cycle(D+'/016/16_46.bvh',60,110,flight=True)
    out['idle']=long(D+'/077/77_02.bvh',0.1,8.0,15,1.2); out['talk']=long(D+'/018/18_08.bvh',8.2,17.6,15,.8); out['swim']=cycle(D+'/080/80_72.bvh',110,200,trim=(.42,.93)); out['up']=once(D+'/111/111_06.bvh',1.9,10.7)
    head={};blob=b''
    for k,c in out.items():
        q=np.clip(np.round(c['q']*32767),-32767,32767).astype('<i2'); e=np.stack([c['y'],c['x']],-1); e=np.round(e*10000).astype('<i2'); head[k]=dict(n=len(q),v=round(c['v'],3),d=round(float(c['dur']),3),o=len(blob),l=c['loop']); blob+=q.tobytes()+e.tobytes()
    j=json.dumps(dict(joints=NAMES,clips=head),separators=(',',':')).encode(); j+=b' '*((4-(len(j)%4))%4); open(sys.argv[2],'wb').write(struct.pack('<I',len(j))+j+blob); print(len(blob)//1024,'KB')
