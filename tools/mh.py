import json,numpy as np,os
M='/home/claude/a/mk/'
V=[];VT=[];F=[];G=[];g=None
for ln in open(M+'base.obj'):
    s=ln.split()
    if not s: continue
    if s[0]=='v': V.append([float(x) for x in s[1:4]])
    elif s[0]=='vt': VT.append([float(x) for x in s[1:3]])
    elif s[0]=='g': g=s[1]
    elif s[0]=='f': F.append([tuple(int(y)-1 for y in x.split('/')[:2]) for x in s[1:]]); G.append(g)
V=np.array(V);VT=np.array(VT);G=np.array(G)
skel=json.load(open(M+'skel.json')); W=json.load(open(M+'w.json'))['weights']
def tgt(n):
    p=M+n.split('/')[-1]+'.target'
    if not os.path.exists(p):
        os.system(f"git -C /home/claude/a/mh show HEAD:makehuman/data/targets/{n}.target > {p}")
    d=np.zeros_like(V)
    for l in open(p):
        s=l.split()
        if len(s)==4 and s[0][0]!='#': d[int(s[0])]=[float(x) for x in s[1:]]
    return d
def person(sex,age,asian,extra,h):
    v=V.copy(); o=np.clip((age-25)/65,0,1)
    for e,k in (('asian',asian),('caucasian',1-asian)):
        v+=k*((1-o)*tgt(f'macrodetails/{e}-{sex}-young')+o*tgt(f'macrodetails/{e}-{sex}-old'))
    v+=(1-o)*tgt(f'macrodetails/universal-{sex}-young-averagemuscle-averageweight')+o*tgt(f'macrodetails/universal-{sex}-old-averagemuscle-averageweight')
    for n,k in extra.items(): v+=k*tgt(n)
    b=np.unique([i for f,gg in zip(F,G) if gg=='body' for i,_ in f]); y0=v[b,1].min(); sc=h/(v[b,1].max()-y0)
    v=(v-[0,y0,0])*sc; return v
def joint(v,n): return v[skel['joints'][n]].mean(0)
def head(v,b): return joint(v,skel['bones'][b]['head'])
if __name__=='__main__':
    v=person('male',40,.5,{},1.84)
    for b in ['neck01','head','eye.L','jaw','oris01','oris02','oris05','oris06','oris03.L','oris04.L','upperarm01.L','lowerarm01.L','wrist.L','upperleg01.L','lowerleg01.L','foot.L','root','levator02.L','temporalis01.L']: print(b,head(v,b).round(3),joint(v,skel['bones'][b]['tail']).round(3))
    print(sorted(set(G))[:200])
    idx=np.unique([i for f,gg in zip(F,G) if gg=='body' for i,_ in f]); p=v[idx]; hd=p[p[:,1]>1.6]; print(hd.min(0),hd.max(0))
