# Beyond the Horizon · the score, original, written for this game. python3 score.py <synth binary> <out dir> [track ...]
# Everything grows from one figure: the way two children knock on each other's bedroom door (long long long, short short, long).
# Lyra's piano has it, the organ has it, and what lives under Europa's ice answers with it.
import warnings; warnings.filterwarnings("ignore")
import sys,subprocess,numpy as np,random,os
from scipy.signal import oaconvolve,butter,sosfilt,sosfiltfilt
SR=44100; R=[0,.5,1.0,1.75,2.0,3.0]
class T:
    def __init__(s,L,tail=7,seed=1,wet=.55,hall='dome',lufs=-19): s.L=L; s.tail=tail; s.e=[]; s.r=random.Random(seed); s.seed=seed; s.wet=wet; s.hall=hall; s.lufs=lufs; s.w=lambda t:1
    def n(s,i,t,d,m,v,p=0,sd=1,*x): s.e.append((i,t,d,m,v*s.w(t),p,sd)+x)
    def h(s,a=.008): return s.r.uniform(-a,a)
    def pn(s,t,m,v,d=3,p=None,br=.35,sd=.9): s.n('pn',max(0,t+s.h()),d,m,min(1,v*(1+s.h(.06))),(m-62)/60 if p is None else p,sd,br)
    def clock(s,a,b,v,step=1,p=.25,sd=.55):
        t=a; k=int(round(a/step))
        while t<b-1e-6: s.n('tk',t,0,k%2,v*(1+s.h(.05)),p if k%2 else -p,sd); t+=step; k+=1
    def knock(s,t,v,p=0,sd=1.2,k=1,slow=1,pat=R):
        for i,x in enumerate(pat): s.n('dr',t+x*slow,0,k,v*(1,.86,.92,.8,.9,1.1)[i],p,sd)
    def fig(s,t,ms,v,d=3,slow=1,**k):
        for i,(x,m) in enumerate(zip(R,ms)):
            if m: s.pn(t+x*slow,m,v*(1,.8,.88,.74,.95,1.2)[i],d,**k)
def arp(s,t,ch,step,n,v,reg,pat,p=.3,sd=.8,leg=1.15):
    for i in range(n): m=ch[pat[i%len(pat)]%len(ch)]+12*(pat[i%len(pat)]//len(ch)); s.n('o%d'%reg,t+i*step,step*leg,m,v*(1.12 if i%4==0 else .92),p*np.sin(i*.9),sd)

def theme():
    s=T(64,8,3,.62,'dome',-18.5); 
    s.clock(0,32,.55); s.clock(32,48,.42); s.clock(48,64,.5); s.n('sb',0,62,35,.32,0,.2,4)
    M=[[66,66,66,64,66,71],[66,66,66,64,62,69],[67,67,67,66,67,71],[66,66,66,64,61,66]]; LH=[[35,47,54,61],[43,50,54,59],[40,47,55,59],[42,49,54,59]]
    for b in range(4):
        t=b*4; s.fig(t,M[b],.40)
        for i,m in enumerate(LH[b]): s.pn(t+i*.045,m,.34 if i else .42,4)
        s.pn(t+2.0,LH[b][1],.22,2.5); s.pn(t+2.5,LH[b][2],.2,2)
        for m in LH[b][1:]: s.n('gl',t,4.2,m+12,.28,s.h(.6),1)
    s.pn(14.5,58,.26,1.6)
    M=[[71,71,71,69,71,74],[69,69,69,67,69,78],[71,71,71,69,71,76],[69,69,69,67,64,69]]; C=[[47,54,59,62,66],[42,50,57,62,66],[43,50,55,59,66],[45,52,57,62,64]]
    for b in range(4):
        t=16+b*4; g=.62+.13*b; s.fig(t,M[b],.46+.03*b); s.fig(t,[m-12 for m in M[b]],.24)
        arp(s,t,C[b],.25,16,.26*g,0,[0,1,2,3,4,3,2,1,2,3,4,5,4,3,2,1],.35,.9)
        for i,m in enumerate(C[b]): s.n('st',t-.2,4.3,m,.52*g,-.5+i*.25,.9,1.1,1.2)
        s.pn(t,C[b][0]-12,.4,4); s.n('o3',t,4.05,C[b][0]-12,.30*g,0,.8)
    s.n('st',24,8.2,81,.30,.3,1.1,3,1.2)
    M=[[74,74,74,73,74,79],[76,76,76,74,76,81],[78,78,78,76,78,83],[81,0,0,78,76,73]]; C=[[43,50,55,59,62],[45,52,57,61,64],[47,54,59,62,66],[45,49,54,57,61]]; PD=[31,33,35,30]
    for b in range(4):
        t=32+b*4; g=(.85,.95,1.08,.92)[b]; on=[x for x,m in zip(R,M[b]) if m]+[4.0]; ms=[m for m in M[b] if m]
        for i,m in enumerate(ms): s.n('o2',t+on[i],on[i+1]-on[i]-(.07 if i+1<len(ms) and ms[i+1]==m else .0),m,.62*g*(1.1 if i in(0,5) else .95),0,.9); s.n('o2',t+on[i],on[i+1]-on[i]-.07,m-12,.34*g,0,.9)
        for i,m in enumerate(C[b]): s.n('o1',t,4.05,m,.50*g,-.4+i*.2,.9); s.n('st',t-.25,4.4,m+12,.66*g,-.6+i*.3,.9,.9,1.2)
        arp(s,t,C[b],.25,16,.30*g,1,[0,2,3,4,5,4,3,2,1,3,4,5,6,5,4,3],.4,.8)
        s.n('o4',t,4.0,PD[b],.72*g,0,.7); s.n('sb',t,3.6,PD[b],.6*g,0,.2,.5); s.n('ah',t-.1,4.2,C[b][3]+12,.42*g,-.3,1.2,1.2,1.4); s.n('ah',t-.1,4.2,C[b][4]+12,.42*g,.3,1.2,1.2,1.4)
        s.knock(t,.50*g,0,1.3)
    M=[[79,0,0,78,76,71],[74,0,0,73,71,66],[71,71,71,69,71,66],[66,66,66,64,61,0]]; LH=[[40,47,55,59],[42,47,54,62],[43,50,54,59],[42,49,52,59]]
    for b in range(4):
        t=48+b*4; s.fig(t,M[b],.40-.03*b)
        for i,m in enumerate(LH[b]): s.pn(t+i*.05,m,.32-.02*b if i else .38,4); s.n('gl',t,4.2,m+12,.26,s.h(.6),1)
        for i,m in enumerate(LH[b][1:]): s.n('st',t-.2,4.3,m,.40-.09*b,-.4+i*.4,1,1.2,1.4)
    s.knock(56.0,.20,.55,2.6,.92,1.0)
    return s
def fall(k):
    s=T(64,6,11+k,.60,'dome',-19 if k==0 else -18); ch=[[38,45,50,53,57],[38,45,50,53,57],[34,41,46,50,53],[34,41,46,50,57],[41,48,53,57,60],[41,48,53,57,62],[36,43,48,52,55],[36,43,48,52,58],[31,43,46,50,55],[31,43,46,50,57],[41,45,50,53,57],[41,45,50,53,62],[34,41,46,50,53],[36,43,48,52,55],[38,45,50,53,57],[33,45,49,52,57]]
    lv=lambda b: [.60,.63,.66,.70,.74,.78,.82,.86,.92,.96,1.0,1.02,1.04,1.04,.92,.74][b]
    for b,c in enumerate(ch):
        t=b*4; g=lv(b); 
        if k==0:
            s.n('sb',t,3.7,c[0]-12 if c[0]>36 else c[0],.72*g,0,.2,.35); 
            for i,m in enumerate(c[:4]): s.n('st',t-.2,4.4,m+(12 if i==0 else 0),.62*g,-.6+i*.4,.9,.8,1.2)
            s.n('gl',t,4.2,c[3]+24,.22*g,-.3,1.2); s.n('gl',t,4.2,c[4]+24,.20*g,.3,1.2)
            if b%2==0: s.n('dr',t,0,1,.55*g,0,1.3); s.n('dr',t+.38,0,.94,.34*g,0,1.3)
        else:
            pat=[0,1,2,3,4,3,5,4,3,2,3,1]; 
            for q in range(12): i=pat[q]; m=(c+[c[2]+12])[i]+12; s.n('o0',t+q/3,.39,m,.40*g*(1.18 if q%3==0 else .9),.45*np.sin(q*.8+b),.8); s.n('o1',t+q/3,.37,m,.26*g*(1.2 if q%3==0 else .8),-.4*np.sin(q*.8+b),.7)
            s.n('o3',t,4.02,c[0],.55*g,0,.8)
            if b>=8: s.n('o4',t,4.0,c[0]-(12 if c[0]>36 else 0),.48*g,0,.7); [s.n('o1',t,4.05,m+12,.30*g,-.3+i*.2,.9) for i,m in enumerate(c[1:])]
            if b>=8:
                mel=[[62,62,62,60,62,67],[69,69,69,67,65,62],[65,65,65,64,65,69],[74,74,74,72,69,65],[70,70,70,69,70,74],[72,72,72,70,72,76],[77,77,77,76,74,69],[73,0,0,0,69,0]][b-8]; on=R+[4]
                for i,m in enumerate(mel):
                    if m: s.n('o2',t+on[i],on[i+1]-on[i]-.06,m+12,.36*g,0,1)
    if k==0: s.clock(0,64,.62)
    return s
def still():
    s=T(64,9,21,.72,'void',-23); s.n('sb',0,60,28,.30,0,.2,6)
    P=[(0,[71,71,71,69,71,76],40,[52,59,66,68]),(16,[68,68,68,66,68,71],37,[49,56,64,71]),(32,[71,71,71,69,71,78],45,[52,57,61,71]),(48,[66,66,66,64,63,59],35,[47,54,63,66])]
    for t,f,b,c in P:
        s.fig(t+1,f,.34,6,2.0,sd=1.2); s.pn(t,b,.34,9,0); s.pn(t+.05,b+12,.2,9,0)
        for i,m in enumerate(c): s.n('gl',t+.4*i,9.5-.4*i,m+12,.24,-.6+i*.4,1.2); s.n('gl',t+9+.3*i,5.5,m,.16,.6-i*.4,1.2)
        s.pn(t+11.0,c[2]+12,.20,5,.5,sd=1.4); s.pn(t+12.5,c[3]+12,.17,5,-.5,sd=1.4)
        s.n('st',t+7.5,6.5,c[1]+12,.22,-.4,1.2,3,2.5); s.n('st',t+7.5,6.5,c[3]+12,.20,.4,1.2,3,2.5)
    return s
def ice():
    s=T(64,9,31,.74,'void',-22); s.n('sb',0,60,25,.42,0,.2,6)
    P=[(0,[61,68,71,75],37),(16,[57,64,68,73],33),(32,[59,66,69,76],35),(48,[56,63,71,75],32)]
    for q,(t,c,b) in enumerate(P):
        for i,m in enumerate(c): s.n('gl',t+i*.7,14-i*.6,m+12,.30,-.7+i*.45,1.2); s.n('gl',t+3+i*1.1,8,m+24,.09,.7-i*.45,1.4)
        s.n('st',t+1,14,c[3]+12,.24,.5,1.2,5,3); s.n('st',t+4,11,c[1]+24,.16,-.5,1.3,5,3); s.n('o3',t+.5,15,b,.40,0,.9); s.n('ch',t+5,9.5,c[0],.30,0,1.4,3.5,2.5)
        s.pn(t+2,c[3]+12,.24,6,.4,sd=1.5); s.pn(t+3.5,c[2]+12,.19,6,-.3,sd=1.5); s.pn(t+8,c[1]+12,.2,6,.1,sd=1.5)
    s.knock(9,.26,.3,3.0,.8,1.25); s.knock(41,.32,-.3,3.0,.8,1.25); s.n('wh',25,6.5,44,.30,-.4,2.2,49,1.1); s.n('wh',56,6,49,.24,.5,2.4,42,.9)
    return s
def haze():
    s=T(64,7,41,.58,'dome',-21); 
    for t,b,c in [(0,29,[41,44,48,51]),(16,28,[40,44,47,53]),(32,31,[43,46,49,53]),(48,28,[40,43,48,52])]:
        s.n('o4',t,16.1,b,.42,0,.6); s.n('sb',t,14,b,.8,0,.15,2.5)
        for i,m in enumerate(c): s.n('st',t+i*.8,15-i*.8,m,.62,-.7+i*.45,.9,4,2.5); s.n('st',t+6+i*.3,8,m+12.35,.18,.7-i*.45,1.1,3,2)
        s.n('ah',t+4,10,c[1],.42,-.4,1.2,3,2.5); s.n('ah',t+4.5,9.5,c[2],.40,.4,1.2,3,2.5); s.n('dr',t+.05,0,.72,.8,0,1.3); s.n('dr',t+.7,0,.68,.42,0,1.3); s.n('dr',t+9.6,0,.8,.4,.4,1.6)
        s.n('wd',t+1,13,240,.5,0,.5); s.fig(t+8,[m and m for m in (c[3]+12,c[3]+12,c[3]+12,c[2]+12,c[3]+12,c[1]+12)],.24,4,1.2,sd=1.4)
    return s
def amber():
    s=T(64,8,51,.66,'dome',-20.5); s.n('sb',0,60,29,.4,0,.2,5)
    P=[(41,[53,57,60,64],[72,72,72,71,72,76]),(38,[50,57,60,65],[74,74,74,72,69,65]),(34,[50,53,57,62],[69,69,69,67,69,74]),(36,[48,55,58,62],[67,67,67,65,64,67]),(41,[53,57,60,67],[72,72,72,71,72,79]),(33,[52,57,60,64],[76,76,76,74,72,69]),(34,[53,57,60,62],[74,0,0,72,69,65]),(36,[52,58,60,65],[64,64,64,62,60,55])]
    for i,(b,c,f) in enumerate(P):
        t=i*8; s.n('o3',t,8.05,b,.42,0,.9); [s.n('o0',t+.02*j,8.0,m,.24,-.45+j*.3,1) for j,m in enumerate(c)]; [s.n('st',t-.3,8.5,m,.42,-.6+j*.4,1,2.2,2) for j,m in enumerate(c)]
        s.fig(t+.5,f,.32,5,1.5,sd=1.1); s.pn(t,b,.34,7,-.1); s.pn(t+.06,b+7,.2,7,-.1); s.pn(t+4,c[0],.2,4); s.pn(t+6,c[2],.18,4)
        if i%2: s.n('gl',t+3,5,c[3]+24,.12,.5,1.3)
    return s
def dust():
    s=T(64,7,61,.56,'dome',-21); s.n('sb',0,60,33,.42,0,.2,5)
    P=[(45,[52,57,60,64],[64,64,64,62,64,69]),(41,[53,57,60,64],[64,64,64,62,60,67]),(48,[52,55,60,67],[67,67,67,65,67,72]),(43,[50,55,59,64],[62,62,62,60,59,62]),(45,[52,57,60,64],[69,69,69,67,69,76]),(41,[53,57,60,69],[72,72,72,71,69,65]),(38,[50,57,60,65],[65,0,0,64,62,57]),(40,[52,56,59,64],[59,59,59,57,56,0])]
    for i,(b,c,f) in enumerate(P):
        t=i*8; [s.n('st',t-.3,8.6,m,.60,-.6+j*.4,.9,1.8,2) for j,m in enumerate([b-12]+c)]; s.fig(t+1,f,.36,4.5,1.25); s.pn(t,b-12,.36,7,-.1); s.pn(t+.05,b,.24,7,-.1); s.pn(t+6.0,c[1],.19,3); s.pn(t+6.6,c[2],.17,3); s.pn(t+7.2,c[3],.16,3)
        s.n('wd',t,9,420,.04,(-1)**i*.6,.5); 
        if i in(2,5): s.n('st',t+2,6,c[3]+12,.26,.4,1.2,2,2)
    s.clock(0,64,.16,2,.3,.9)
    return s
def deep():
    s=T(72,10,71,.80,'sea',-20); s.n('sb',0,34,21,.9,0,.2,5); s.n('sb',34,34,26,.9,0,.2,5)
    P=[(0,[45,52,57,64]),(18,[41,48,57,60]),(36,[38,50,57,65]),(54,[40,52,56,64])]
    for q,(t,c) in enumerate(P):
        g=(.7,.8,1.05,.9)[q]
        for i,m in enumerate(c): s.n('ch',t+i*1.1,17-i,m,.70*g,-.7+i*.45,1.2,5,4); s.n('gl',t+2+i*1.4,13-i,m+24,.13*g,.7-i*.45,1.4)
        s.n('o3',t,18,c[0]-12,.55*g,0,1)
    for t,d,a,b,v,p in [(3,5,45,52,.7,-.5),(9,4,52,50,.5,-.4),(14,6,50,40,.6,.5),(23,5,48,55,.75,.4),(29,5.5,55,48,.55,-.5),(38,6,50,62,.9,0),(43,4,62,60,.6,.3),(47,6.5,60,45,.7,-.3),(57,5,52,59,.6,.5),(63,6,59,47,.55,-.5)]: s.n('wh',t,d,a,v,p,1.8,b,1); s.n('wh',t+1.6,d*.8,a+12,v*.28,-p,2.4,b+12,1)
    s.knock(33,.42,0,2.2,.62,1.3); s.knock(64,.30,.4,2.6,.62,1.3)
    return s
def city():
    s=T(48,5,81,.42,'dome',-19); C=[(38,[50,53,57]),(38,[50,53,58]),(34,[46,50,53]),(33,[45,49,52]),(38,[50,53,57]),(41,[48,53,57]),(43,[46,50,55]),(33,[45,50,52]),(38,[50,53,57]),(36,[48,52,55]),(34,[46,50,53]),(33,[45,49,52])]
    for b,(r,c) in enumerate(C):
        t=b*4; g=.8+.2*(b%4)/3; s.n('sb',t,3.6,r-12 if r>36 else r,.8*g,0,.15,.2)
        for q in range(16):
            a=1.25 if q in(0,3,6,10,12) else .62; s.n('st',t+q*.25,.13,r,.95*a*g,-.35,.5,.02,.10); s.n('st',t+q*.25,.12,r+12,.60*a*g,.35,.5,.02,.09)
        for i,m in enumerate(c): s.n('st',t-.15,4.2,m+12,.42*g,-.5+i*.5,1,1.3,1.1)
        s.n('dr',t,0,.9,.8*g,0,.9); s.n('dr',t+.75,0,.95,.45*g,0,.9); s.n('dr',t+2.5,0,.9,.55*g,0,.9)
        if b%4==3: s.n('o4',t,3.9,r-12+(12 if r<34 else 0),.55,0,.9); s.n('o2',t,3.8,r+12,.30,0,.9)
        if b%2: s.fig(t,[c[2]+12]*3+[c[1]+12,c[2]+12,c[0]+24],.30,1.6)
    s.clock(0,48,.7,.5,.2,.4)
    return s
def horizon():
    s=T(64,10,91,.72,'dome',-19); C=[(27,[51,58,63,66]),(23,[47,54,63,66]),(32,[51,56,59,63]),(34,[49,53,58,65]),(27,[54,58,63,70]),(30,[54,58,61,66]),(23,[54,59,63,66]),(34,[53,58,62,65])]; F=[[75,75,75,73,75,78],[78,78,78,77,75,71],[71,71,71,70,71,75],[73,73,73,70,68,65],[82,82,82,80,78,75],[78,78,78,77,78,82],[83,83,83,82,78,75],[74,74,74,72,70,0]]
    for i,(b,c) in enumerate(C):
        t=i*8; g=(.72,.76,.8,.86,1.0,1.04,1.06,.85)[i]; s.n('o4',t,8.05,b,.62*g,0,.8); s.n('sb',t,7.4,b,.9*g,0,.15,.8)
        for j,m in enumerate(c): s.n('o1',t+.03*j,8.05,m,.44*g,-.45+j*.3,1); s.n('st',t-.3,8.7,m,.56*g,-.6+j*.4,1,2,2); s.n('ah',t+.5,7.6,m+12 if j<2 else m,.34*g,.6-j*.4,1.3,2.2,2.2)
        on=[x*2 for x in R]+[8]; reg='o2' if i>=4 else 'o0'
        for q,m in enumerate(F[i]):
            if m: s.n(reg,t+on[q],on[q+1]-on[q]-.08,m,(.34 if i>=4 else .40)*g,.2,1.1)
        s.n('dr',t,0,.8,.7*g,0,1.5); s.n('gl',t+2,6,c[3]+24,.12*g,-.5,1.4)
    return s
TR=dict(theme=theme,fall_a=lambda:fall(0),fall_b=lambda:fall(1),still=still,ice=ice,haze=haze,amber=amber,dust=dust,deep=deep,city=city,horizon=horizon)

def ir(kind):
    rg=np.random.default_rng({'dome':5,'void':6,'sea':7}[kind]); T60={'dome':[5.2,5.6,4.8,3.6,2.3,1.2,.6],'void':[4.5,6.5,7.5,6.5,4.4,2.2,.9],'sea':[8,9,8,5,2.4,.9,.4]}[kind]; n=int(max(T60)*1.05*SR); o=np.zeros((n,2)); t=np.arange(n)/SR; ed=[125,250,500,1000,2000,4000,8000]
    f=np.fft.rfftfreq(n,1/SR)
    for c in range(2):
        w=np.fft.rfft(rg.standard_normal(n))
        for i,(e,q) in enumerate(zip(ed,T60)):
            lo,hi=(0 if i==0 else e/2**.5),(e*2**.5 if i<6 else 14000); g=1/(1+np.exp(-(f-lo)/(lo*.06+4)))*1/(1+np.exp((f-hi)/(hi*.06+4))); o[:,c]+=np.fft.irfft(w*g,n)*np.exp(-6.91*t/q)*(1.0,1.1,1.0,.85,.6,.36,.2)[i]
    pre=int({'dome':.028,'void':.045,'sea':.012}[kind]*SR); b=np.clip(t/{'dome':.05,'void':.12,'sea':.08}[kind],0,1)**.7; o*=b[:,None]; o=np.vstack([np.zeros((pre,2)),o])
    for k in range(16): d=int((.009+.055*rg.random())*SR); a=.9*np.exp(-k*.12)*rg.choice([-1,1]); o[d,k%2]+=a*4; o[min(len(o)-1,d+int(.0004*SR*rg.random()*20)),1-k%2]+=a*2.4
    return o/np.sqrt((o**2).sum()/2)
def lufs(x):
    a=butter(2,38,'high',fs=SR,output='sos'); y=sosfilt(a,x,0); b=butter(1,1500,'high',fs=SR,output='sos'); y=y+.58*sosfilt(b,y,0); n=int(.4*SR); h=int(.1*SR); p=np.array([(y[i:i+n]**2).mean(0).sum() for i in range(0,len(y)-n,h)]); l=-.691+10*np.log10(p+1e-12); g=p[l>-70]; k=-.691+10*np.log10(g.mean())-10; g=p[l>k]; return -.691+10*np.log10(g.mean())
def render(name,syn,out):
    s=TR[name](); L=s.L+s.tail; txt='\n'.join(' '.join(str(round(q,5)) if isinstance(q,float) else str(q) for q in ((e[0],e[1] if e[1]>=0 else 0.0)+tuple(e[2:]))) for e in s.e); r=subprocess.run([syn,str(L),str(s.seed)],input=txt.encode(),stdout=subprocess.PIPE,check=True).stdout; x=np.frombuffer(r,np.float32).reshape(-1,4).astype(np.float64); dry,snd=x[:,:2],x[:,2:]
    I=ir(s.hall); hp=butter(2,70,'high',fs=SR,output='sos'); snd=sosfilt(hp,snd,0); m=snd.mean(1,keepdims=True); snd=m*.35+snd*.65; w=np.stack([oaconvolve(snd[:,c],I[:,c])[:len(x)] for c in range(2)],1)
    y=dry*(1-.45*s.wet)+w*s.wet*2.1; y=sosfilt(butter(2,24,'high',fs=SR,output='sos'),y,0)
    if s.hall!='sea': sh=sosfilt(butter(1,1300,'high',fs=SR,output='sos'),y,0); y=y+.55*sh          # a little air, so small speakers carry it
    # glue: a slow, gentle compressor, then level and a soft ceiling
    e=sosfiltfilt(butter(1,1.5,fs=SR,output='sos'),(y**2).mean(1)); e=np.sqrt(np.maximum(e,1e-10)); ref=np.sqrt((y**2).mean()); g=np.minimum(1.35,(np.maximum(e,ref*.25)/ref)**-.28); y*=g[:,None]
    f=int(1.5*SR); y[-f:]*=np.cos(np.linspace(0,np.pi/2,f))[:,None]**2; y*=10**((s.lufs-lufs(y))/20); pk=np.abs(y).max(); y=np.where(np.abs(y)>.72,np.sign(y)*(.72+.24*np.tanh((np.abs(y)-.72)/.24)),y)
    raw=(np.clip(y,-1,1)*32767).astype('<i2').tobytes(); fn=f'{out}/{name}.m4a'; subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-ar','32000','-c:a','aac','-b:a','96k','-movflags','+faststart',fn],input=raw,check=True); np.save(f'/tmp/mus_{name}.npy',y.astype(np.float32)); print(f'{name:8s} loop {s.L}s + {s.tail}s notes {len(s.e)} peak before ceiling {pk:.2f} lufs {lufs(y):.1f} {os.path.getsize(fn)//1024} KB',flush=True)
if __name__=='__main__':
    for k in (sys.argv[3:] or TR): render(k,sys.argv[1],sys.argv[2])
