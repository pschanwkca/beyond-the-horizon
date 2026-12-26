# Beyond the Horizon · the sounds that are not music: boots on six kinds of ground, breath in a helmet, radio, ice, wind, jets.
# All made from noise and resonances here. Output: one file and an index. python3 fx.py <out dir>
import numpy as np,json,subprocess,sys,os
from scipy.signal import butter,sosfilt,sosfiltfilt,lfilter
SR=32000; rg=np.random.default_rng(42)
N=lambda s:int(s*SR); no=lambda n:rg.standard_normal(n)
def bp(x,lo,hi,o=2): 
    if lo<=0: return sosfilt(butter(o,hi,'low',fs=SR,output='sos'),x)
    if hi>=SR/2*.98: return sosfilt(butter(o,lo,'high',fs=SR,output='sos'),x)
    return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def res(x,f,t60): r=np.exp(-6.91/(t60*SR)); return lfilter([(1-r)*2],[1,-2*r*np.cos(2*np.pi*f/SR),r*r],x)
def env(n,a,d): t=np.arange(n)/SR; return (1-np.exp(-t/a))*np.exp(-t/d)
def bump(n,c,w): t=np.arange(n)/SR; return np.exp(-((t-c)/w)**2)
def grains(n,rate,shape,ex=1.0): x=np.zeros(n); k=rg.poisson(rate*shape/SR); p=k>0; x[p]=rg.standard_gamma(.6,p.sum())*rg.choice([-1,1],p.sum())*ex; return x
def norm(x,p=.8): return x/np.abs(x).max()*p
def step(kind):
    n=N(.42); t=np.arange(n)/SR; h=.004+rg.random()*.004; toe=.085+rg.random()*.04; E=bump(n,h+.012,.018)+.75*bump(n,toe+.03,.040); th=np.sin(2*np.pi*(62+rg.random()*16)*t*np.exp(-t*2.2))*env(n,.003,.045)*1.0+.5*np.roll(np.sin(2*np.pi*(85+rg.random()*20)*t)*env(n,.004,.03),N(toe))
    if kind=='dust': g=grains(n,9000,E); y=bp(g,350,2600)*1.0+bp(no(n)*E,120,900)*.35; o=th*.55+norm(y,.5)
    elif kind=='sand': g=grains(n,14000,E); y=bp(g,900,6500)*1.0+bp(no(n)*E,700,4200)*.35; o=th*.42+norm(y,.55)
    elif kind=='rock': g=grains(n,1600,E,1.6); y=bp(g,700,5200); c=np.zeros(n); c[N(h)]=1; c[N(toe)]=.6; m=sum(res(c,f*(1+.05*no(1)[0]),q)*a for f,q,a in((410,.05,1),(980,.03,.8),(2150,.02,.5))); o=th*.6+norm(y,.38)+norm(m,.34)
    elif kind=='ice': g=grains(n,1500,E,1.8); y=bp(g,1500,9000); m=sum(res(g*.5,1700+rg.random()*4200,.03+.05*rg.random())*rg.random() for _ in range(6)); o=th*.5+norm(y,.34)+norm(m,.34)
    elif kind=='wet': g=grains(n,5000,E); y=bp(g,250,1700); w=bp(no(n)*(bump(n,.05,.03)+.8*bump(n,.16,.05)),180,700); q=np.zeros(n); 
    if kind=='wet': 
        for _ in range(7): i=N(.02+rg.random()*.2); L=N(.03); f0=300+rg.random()*600; tt=np.arange(L)/SR; q[i:i+L]+=np.sin(2*np.pi*(f0*tt+f0*8*tt*tt))*np.exp(-tt/.009)*rg.random(); 
        o=th*.5+norm(y,.3)+norm(w,.35)+q*.12
    elif kind=='metal': c=np.zeros(n); c[N(h)]=1; c[N(toe)]=.55; m=sum(res(c,f*(1+.03*no(1)[0]),q)*a for f,q,a in((180,.16,1.2),(431,.22,.9),(887,.18,.6),(1640,.12,.4),(2910,.07,.25))); o=th*.5+norm(m,.5)
    return norm(o,.8)*np.minimum(1,(n-np.arange(n))/N(.03))
def breath(out):
    L=1.7 if out else 1.35; n=N(L); t=np.arange(n)/SR; u=t/L; e=np.sin(np.pi*np.clip(u,0,1)**(.62 if out else .85))**1.5; x=no(n)*e; F=((480,.7),(1250,1.0),(2450,.55),(3700,.16)) if out else ((780,.45),(1650,1.0),(2900,.85),(4600,.4)); y=sum(bp(x,f*.80,f*1.22)*a for f,a in F); y=y*(1+.25*bp(no(n),2,14,1)*4); d=N(.0011); z=y.copy(); z[d:]+=.45*y[:-d]; d=N(.0023); z[d:]+=.28*y[:-d]; return norm(z,.6)
def quindar(f): n=N(.25); t=np.arange(n)/SR; return .32*np.sin(2*np.pi*f*t)*np.minimum(1,np.minimum(t/.004,(.25-t)/.004))
def squelch(): n=N(.16); x=bp(no(n),500,3000); e=env(n,.002,.05); e[:N(.02)]*=1.4; return norm(x*e,.4)
def crack():
    n=N(3.2); y=np.zeros(n); L=N(.55)
    for k in range(rg.integers(2,5)):          # sound outruns itself in an ice sheet: the high end arrives first
        t0=rg.random()*.25*k; tt=np.arange(1,L+1)/SR; f=np.minimum(9000,230+26/ (tt+.0028)**1.0*.9); ph=2*np.pi*np.cumsum(f)/SR; g=np.sin(ph+.6*np.sin(ph*.5))*np.exp(-tt/.13)*np.minimum(1,tt/.0015); i=N(t0); y[i:i+L]+=g*(.8**k)
    for d,a in((.31,.35),(.62,.22),(1.1,.13),(1.7,.07)): y[N(d):]+=a*bp(y,80,2200/(1+d))[:-N(d)]
    b=np.zeros(n); tt=np.arange(n)/SR; b+=np.sin(2*np.pi*(38*tt+9*np.exp(-tt*5)))*env(n,.01,.5)*.5; return norm(y*.7+b,.75)*np.minimum(1,(n-np.arange(n))/N(.4))
def loopify(x,x0): m=N(x0); L=len(x)-m; k=np.sin(np.linspace(0,np.pi/2,m)); y=x[:L].copy(); y[:m]=y[:m]*k+x[L:]*np.cos(np.linspace(0,np.pi/2,m)); return y
def slow(n,f): return sosfiltfilt(butter(2,f,fs=SR,output="sos"),no(n+N(24)))[N(12):N(12)+n]
def nslow(n,f): s=slow(n,f); return s/s.std()
def vband(n,fc,w,seg=1024): # noise through a band whose centre wanders
    x=no(n+seg*2); H=seg//2; out=np.zeros(n+seg*2); win=np.hanning(seg); fr=np.fft.rfftfreq(seg,1/SR)
    for i in range(0,n+seg,H): c=fc[min(n-1,i)]; s=np.fft.rfft(x[i:i+seg]*win); out[i:i+seg]+=np.fft.irfft(s*np.exp(-(np.log((fr+1)/c)/w)**2),seg)*1
    return out[seg//2:seg//2+n]
def wind(kind):
    if kind=='mars': n=N(15); g=np.clip(.55+.30*nslow(n,.35),.12,1.4); a=vband(n,320*2**(.55*nslow(n,.3)),.55); b=vband(n,880*2**(.4*nslow(n,.5)),.10)*np.clip(nslow(n,.4),0,2)*.8; y=(a/a.std()+.45*b/b.std())*g+.5*bp(no(n),30,120)/1*g*3
    elif kind=='venus': n=N(15); g=np.clip(.8+.22*nslow(n,.25),.3,1.4); a=vband(n,130*2**(.35*nslow(n,.2)),.7); y=a/a.std()*g; c=np.zeros(n); 
    elif kind=='titan': n=N(15); g=np.clip(.7+.25*nslow(n,.2),.2,1.3); a=vband(n,210*2**(.5*nslow(n,.18)),.6); y=a/a.std()*g
    elif kind=='sea':
        n=N(18); y=np.zeros(n); 
        for t0 in(0.5,6.8,12.6): L=N(5.2); tt=np.arange(L)/SR; e=np.where(tt<1.9,(tt/1.9)**2.2,np.exp(-(tt-1.9)/1.05)); x=vband(L,np.where(tt<1.9,260+tt*230,700*np.exp(-(tt-1.9)*.55)+160),.8); i=N(t0); y[i:min(n,i+L)]+=(x/x.std()*e)[:min(n,i+L)-i]*rg.uniform(.75,1.05)
        y+=.16*bp(no(n),60,500)*3
    elif kind=='rain':
        n=N(12); y=np.zeros(n)
        for _ in range(520): i=rg.integers(0,n-N(.12)); L=N(.10); tt=np.arange(L)/SR; f=rg.uniform(260,900); a=rg.random()**2.2; y[i:i+L]+=a*(np.sin(2*np.pi*(f*tt+f*5*tt*tt))*np.exp(-tt/.016)*.7+bp(no(L),300,1800)*np.exp(-tt/.007)*.6)
        y=y/np.abs(y).max()+.06*bp(no(n),200,1200)
    elif kind=='under':
        n=N(22); a=bp(no(n),25,110); y=a/a.std()*.5*np.clip(.8+.3*nslow(n,.15),.2,1.5)
        for _ in range(9): L=N(rg.uniform(1.2,3.2)); i=rg.integers(0,n-L); tt=np.arange(L)/SR; f=rg.uniform(90,260)*2**(.35*np.cumsum(slow(L,1.2))/SR*8+.4*np.sin(tt*rg.uniform(.7,2))); ph=2*np.pi*np.cumsum(f)/SR; y[i:i+L]+=(np.sin(ph)+.4*np.sin(2.02*ph)+.2*np.sin(3.1*ph))*np.sin(np.pi*tt/tt[-1])**1.6*rg.uniform(.25,.7)
    elif kind=='jet':
        n=N(7); a=bp(no(n),45,190); b=bp(no(n),190,1500); c=bp(grains(n,1400,np.ones(n)),400,4200); y=a/a.std()+.42*b/b.std()*(1+.2*nslow(n,9))+.10*c/c.std()
    elif kind=='geyser': n=N(12); a=bp(no(n),28,140); b=bp(no(n),900,5200); y=a/a.std()*np.clip(.9+.2*nslow(n,2),.3,1.5)+.22*b/b.std()*np.clip(.8+.25*nslow(n,3),.2,1.5)
    elif kind=='cabin': n=N(9); a=bp(no(n),90,420); t=np.arange(n)/SR; y=a/a.std()*.5+.35*np.sin(2*np.pi*60*t)+.16*np.sin(2*np.pi*120*t)+.06*np.sin(2*np.pi*419*t)
    y=loopify(y,1.6); return norm(y,.7)
S=[]; 
for k in('dust','sand','rock','ice','wet','metal'): S+=[(f'{k}{i}',step(k)) for i in range(5)]
S+=[(f'in{i}',breath(0)) for i in range(3)]+[(f'out{i}',breath(1)) for i in range(3)]+[('q1',quindar(2525)),('q0',quindar(2475)),('sq0',squelch()),('sq1',squelch())]+[(f'crack{i}',crack()) for i in range(4)]
S+=[(k,wind(k)) for k in('mars','venus','titan','sea','rain','under','jet','geyser','cabin')]
def tick(k):
    n=N(.16); x=np.zeros(n); x[:24]=no(24)*np.linspace(1,0,24); F=((1490,2510,4020,6200,350),(1820,2960,4710,7300,410))[k]; y=sum(res(x,f,q)*a for f,q,a in zip(F,(.030,.022,.014,.008,.05),(1,.8,.55,.35,.5))); y=y/np.abs(y).max(); d=N(.052); y[d:]+=.28*y[:-d]; return norm(y,.7)
S+=[('tick',tick(1)),('tock',tick(0))]
gap=N(.08); buf=[np.zeros(N(.1))]; ix={}; p=N(.1)
for k,x in S: ix[k]=[round(p/SR,5),round(len(x)/SR,5)]; buf+=[x,np.zeros(gap)]; p+=len(x)+gap
y=np.concatenate(buf); out=sys.argv[1]; subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-c:a','aac','-b:a','72k','-movflags','+faststart',out+'/fx.m4a'],input=(np.clip(y,-1,1)*32767).astype('<i2').tobytes(),check=True); json.dump(ix,open(out+'/fx.json','w'),separators=(',',':')); np.save('/tmp/fx.npy',y.astype(np.float32)); print(len(S),'sounds',round(p/SR,1),'s',os.path.getsize(out+'/fx.m4a')//1024,'KB')
