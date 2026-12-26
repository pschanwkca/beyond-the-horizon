# Street fronts and street furniture out of the Amazon Lumberyard Bistro scene (CC BY 4.0, ORCA), glTF by zeux/niagara_bistro.
# Buildings are turned so their front looks along +z from x = 0..W with the pavement at y = 0. Output: raw meshes for tools/paris.mjs, textures.
#   python3 paris.py <niagara_bistro clone> <work dir> <game dir>
import json,numpy as np,sys,os
from PIL import Image
SRC,WK,GAME=[a.rstrip('/')+'/' for a in sys.argv[1:4]]
g=json.load(open(SRC+'bistro.gltf')); N=g['nodes']; A=g['accessors']; M=g['meshes']; MT=g['materials']; T=g['textures']; I=g['images']; BV=g['bufferViews']; BIN=np.memmap(SRC+'bistro.bin',np.uint8,'r')
CT={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def acc(i):
    a=A[i]; b=BV[a['bufferView']]; o=b.get('byteOffset',0)+a.get('byteOffset',0); n=NC[a['type']]; t=np.dtype(CT[a['componentType']]); st=b.get('byteStride',0) or t.itemsize*n; c=a['count']
    raw=np.array(BIN[o:o+st*(c-1)+t.itemsize*n]); raw=np.concatenate([raw,np.zeros(st*c-len(raw),np.uint8)]).reshape(c,st)[:,:t.itemsize*n]; return np.frombuffer(raw.tobytes(),t).reshape(-1,n)
def loc(d):
    t=d.get('translation',[0,0,0]); x,y,z,w=d.get('rotation',[0,0,0,1]); s=d.get('scale',[1,1,1])
    m=np.eye(4); m[:3,:3]=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])*np.array(s); m[:3,3]=t; return m
W={}
def walk(i,P): W[i]=P@loc(N[i]); [walk(c,W[i]) for c in N[i].get('children',[])]
walk(0,np.eye(4))
def key(mi):
    m=MT[mi]; e=m.get('extensions',{}); d=e.get('KHR_materials_pbrSpecularGlossiness',{}).get('diffuseTexture'); u=I[T[d['index']]['extensions']['MSFT_texture_dds']['source']]['uri'] if d else ''
    if 'KHR_materials_transmission' in e: return 'glass'
    return u.split('/')[-1][:-4].lower() or 'metal'
def gather(i,o):
    if 'mesh' in N[i]:
        for p in M[N[i]['mesh']]['primitives']:
            a=p['attributes']; P=acc(a['POSITION']).astype(float); Q=acc(a['NORMAL']).astype(float); U=acc(a['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in a else np.zeros((len(P),2)); x=acc(p['indices']).astype(np.int64).reshape(-1,3); w=W[i]
            P=P@w[:3,:3].T+w[:3,3]; Q=Q@np.linalg.inv(w[:3,:3]); Q/=np.maximum(np.linalg.norm(Q,axis=1,keepdims=True),1e-9)
            if np.linalg.det(w[:3,:3])<0: x=x[:,::-1]
            o.setdefault(key(p['material']),[]).append((P,Q,U,x))
    for c in N[i].get('children',[]): gather(c,o)
def merged(name):
    i=next(k for k,n in enumerate(N) if n.get('name')==name); o={}; gather(i,o); r={}
    for m,l in o.items():
        n=0; q=[[],[],[],[]]
        for P,Q,U,x in l: q[0].append(P);q[1].append(Q);q[2].append(U);q[3].append(x+n); n+=len(P)
        r[m]=[np.concatenate(v) for v in q]
    return r
rot=lambda a: np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
# which finish each source material becomes in the game; None: left out (bread and books: nobody stocks shelves here any more)
MAP={'concrete_smooth_01_diff':'con1','concrete_smooth_03_diff':'con3','concrete_smooth_02_diff':'con2','plaster_01a_diff':'con2','metal':'iron','metal_chrome_01_diff':'iron','paris_bistroawning_beams_01b_diff':'iron','metal_clean_01_diff':'bronze','wood_painted_04_diff':'woodg',
 'wood_painted_flat_grey_01_diff':'frame','paris_building_09_details_diff':'det','paris_doors_01a_diff':'doors','wood_base_01_diff':'wood','paris_bistroawning_fabric_01a_diff':'awn','paris_bistroawning_fabric_greyscale_01a_diff':'awn','brick_large_03_diff':'bl3','brick_large_01_diff':'bl1','brick_large_02_diff':'bl2',
 'concrete_grooved_02_diff':'cg2','glass':'glass','frosted_glass_diff':'glass','roofing_metal_01_diff':'rmet','room_interior_diff':'room','windows_curtains_diff':'curt','metal_rolldoor_01_diff':'roll','roofing_shingle_01_diff':'shin','brick_small_03_diff':'bs3','brick_small_02_diff':'bs2','paris_building01_window_01_diff':'rail','boulangeria_diff':None,'books_covers_diff':None,'edge_decals_01_diff':None}
BLD={'palace':('Paris_Building_007',2,2.9),'hotel':('Paris_Building_009',0),'tall':('Paris_Building_004',2),'shops':('Paris_Building_010',1),'house':('Paris_Building_005',3),'brick':('Paris_Building_011',1),'white':('paris_building_03_mirrored2',2)}
def build():
    H={}; b=b''; info={}
    for bn,(src,q,*zs) in BLD.items():
        r=merged(src); X=np.concatenate([v[0][v[3]] for v in r.values()]); cr=np.cross(X[:,1]-X[:,0],X[:,2]-X[:,0]); ar=np.linalg.norm(cr,axis=1)/2; nn=cr/np.maximum(ar[:,None]*2,1e-9); vt=np.abs(nn[:,1])<.05; an=np.arctan2(nn[vt,0],nn[vt,2]); wa=ar[vt]
        h,e=np.histogram(np.mod(an,np.pi/2),180,(0,np.pi/2),weights=wa); k=h.argmax(); phi=(e[k]+e[k+1])/2; d=np.mod(an-phi+np.pi/4,np.pi/2)-np.pi/4; m=np.abs(d)<.02; phi+=np.average(d[m],weights=wa[m]); R=rot(-(phi+q*np.pi/2))
        F=X@R.T; fn=nn@R.T; fr=fn[:,2]>.95; z=F[fr].mean(1)[:,2]; x=F[fr].mean(1)[:,0]; w=ar[fr]; top=np.percentile(np.repeat(z,np.minimum(1+(w*4).astype(int),400)),75)
        # front plane: the frontmost depth holding a good share of the wall area
        hh,ee=np.histogram(z,np.arange(z.min()-.05,z.max()+.15,.1),weights=w); c=np.where(hh>hh.max()*.35)[0][-1]; z0=(ee[c]+ee[c+1])/2; sd=np.abs(fn[:,0])>.95; xs=F[sd].mean(1)[:,0]; ws=ar[sd]; hx,ex=np.histogram(xs,np.arange(xs.min()-.05,xs.max()+.15,.1),weights=ws); big=np.where(hx>hx.max()*.3)[0]; xa,xb=(ex[big[0]]+ex[big[0]+1])/2,(ex[big[-1]]+ex[big[-1]+1])/2
        z0+=zs[0] if zs else 0; y0=F.reshape(-1,3)[:,1].min(); off=np.array([xa,y0,z0]); parts=[]
        gy=[]
        for mk,(P,Q,U,ix) in r.items():
            tag=MAP.get(mk,'?')
            if tag=='?': print('   unmapped',mk,len(ix)); continue
            if tag is None: continue
            P=(P@R.T)-off; Q=Q@R.T; c=P[ix].mean(1); keep=c[:,2]>-13
            if tag in('frame','det','iron','room','curt','rail','awn','doors','wood','woodg'): keep&=c[:,2]>-4.5
            ix=ix[keep]; 
            if not len(ix): continue
            if tag=='glass': t=P[ix]; f=np.abs(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])[:,2])/2; gy+=list(zip(t[:,:,1].min(1),t[:,:,1].max(1),f))
            used,inv=np.unique(ix,return_inverse=True); parts.append((tag,P[used],Q[used],U[used],inv.reshape(-1,3)))
        merged_={}
        for t,P,Q,U,x_ in parts:
            if t in merged_: a=merged_[t]; n=len(a[0]); merged_[t]=(np.concatenate([a[0],P]),np.concatenate([a[1],Q]),np.concatenate([a[2],U]),np.concatenate([a[3],x_+n]))
            else: merged_[t]=(P,Q,U,x_)
        # window rows, from the panes
        ys=sorted((lo,hi) for lo,hi,f in gy if f>.15); rows=[]
        for lo,hi in ys:
            if rows and lo<rows[-1][1]-.2: rows[-1][1]=max(rows[-1][1],hi)
            else: rows.append([lo,hi])
        al=np.concatenate([v[0] for v in merged_.values()]); H[bn]=dict(w=round(float(xb-xa),3),h=round(float(al[:,1].max()),2),d=round(float(-al[:,2].min()),2),rows=[[round(float(a),2),round(float(c),2)] for a,c in rows],parts=[])
        for t,(P,Q,U,x_) in merged_.items():
            U=U-np.floor(U.min(0)); H[bn]['parts'].append(dict(m=t,v=len(P),i=int(x_.size),o=len(b))); b+=P.astype('<f4').tobytes()+Q.astype('<f4').tobytes()+U.astype('<f4').tobytes()+x_.astype('<u4').tobytes()
        print(bn,'W',H[bn]['w'],'H',H[bn]['h'],'D',H[bn]['d'],'front out',round(float(al[:,2].max()),2),'rows',H[bn]['rows'],'tris',sum(p['i'] for p in H[bn]['parts'])//3,{p['m']:p['i']//3 for p in H[bn]['parts']})
    json.dump(H,open(WK+'b.json','w')); open(WK+'b.bin','wb').write(b)

# ---- street furniture: one 2048 x 1536 atlas for everything, so a whole street of it is a single draw ----
CELL=['paris_chair_01a','paris_table_01a','paris_bollard_01a','paris_sidewalkbarrier_01','paris_trafficsign_01','paris_plantpot_01a','paris_electricbox_01','paris_trashcan_01','paris_streetlight_01','paris_menusign_01a','paris_curbstones_01','paris_manholecover_01b']
PROP={'chair':'Paris_Bistro_Chair_01','table':'Paris_Table_01','bollard':'Paris_Bollard','barrier':'Barrier_01','sign':'Traffic_Sign_01','pot':'Paris_Plant_Pot_01','ebox':'paris_electricbox_5','bin':'paris_trashcan_01b2','bin2':'paris_trashcan_01a2','lamp':'paris_streetlight_01b','lantern':'Paris_Streetlight_Hanging18','board':'Menusign_Large','aerial':'paris_aerial_01c3','aerial2':'paris_aerial_01b2','stack':'paris_chimney_01b1','stack2':'paris_chimney_02a3','stack3':'paris_chimney_01a2'}
def props():
    H={}; b=b''
    for pn,src in PROP.items():
        r=merged(src); al=np.concatenate([v[0] for v in r.values()]); lo,hi=al.min(0),al.max(0); c=(lo+hi)/2; c[1]=lo[1]; parts={}
        for mk,(P,Q,U,ix) in r.items():
            cell=next((k for k,n in enumerate(CELL) if mk.startswith(n)),None)
            if cell is not None: U=np.where((U<0)|(U>1),U-np.floor(U),U)*[.25,1/3]*.992+np.array([(cell%4)*.25,(cell//4)/3])+[.001,.0013]; t='prop'
            elif mk=='glass': t='glass'
            elif 'bulb' in mk: t='bulb'
            elif mk in('metal','grain_metal_01_diff','metal_clean_01_diff','plastic_02_diff','grey_128','street_decals_diff'): t='iron'
            else: t=MAP[mk]
            U=U-(np.floor(U.min(0)) if t!='prop' else 0); a=parts.get(t)
            parts[t]=(P-c,Q,U,ix) if a is None else (np.concatenate([a[0],P-c]),np.concatenate([a[1],Q]),np.concatenate([a[2],U]),np.concatenate([a[3],ix+len(a[0])]))
        H[pn]=dict(size=[round(float(x),3) for x in hi-lo],parts=[])
        for t,(P,Q,U,x_) in parts.items(): H[pn]['parts'].append(dict(m=t,v=len(P),i=int(x_.size),o=len(b))); b+=P.astype('<f4').tobytes()+Q.astype('<f4').tobytes()+U.astype('<f4').tobytes()+x_.astype('<u4').tobytes()
        print(pn,H[pn]['size'],{q['m']:q['i']//3 for q in H[pn]['parts']})
    json.dump(H,open(WK+'p.json','w')); open(WK+'p.bin','wb').write(b)
TEX={'con3':('textures/shared/tiling/concrete_smooth_03/Concrete_Smooth_03',1024),'det':('objects/structures/buildings/paris_building_09/paris_building_09_details',1024),'doors':('objects/structures/standard/doors/paris_doors_01a/paris_doors_01a',1024),'bl3':('textures/shared/tiling/brick_large_03/brick_large_03',1024),'bl1':('textures/shared/tiling/brick_large_01/brick_large_01b',1024),'bs3':('textures/shared/tiling/brick_small_03/brick_small_03b',1024),
 'con1':('textures/shared/tiling/concrete_smooth_01/concrete_smooth_01b',512),'con2':('textures/shared/tiling/concrete_smooth_02/concrete_smooth_02',512),'woodg':('textures/shared/tiling/wood_painted_02b/wood_painted_02b',512),'wood':('textures/shared/tiling/wood_base_01/wood_base_01',512),'awn':('objects/props/street/paris_bistroawning_01/paris_bistroawning_fabric_01a',512),'cg2':('textures/shared/tiling/concrete_grooved_02/Concrete_Grooved_02',512),
 'rmet':('textures/shared/tiling/roofing_metal_01/Roofing_Metal_01',512),'room':('objects/structures/buildings/paris_building_09/room_interior',512),'bl2':('textures/shared/tiling/brick_large_02/Brick_Large_02',512),'curt':('objects/structures/buildings/paris_building_09/windows_curtains',512),'roll':('textures/shared/tiling/metal_rolldoor_01/metal_rolldoor_01',512),'shin':('textures/shared/tiling/roofing_shingle_01/roofing_shingle_01',512),'bs2':('textures/shared/tiling/brick_small_02/brick_small_02',512),'pave':('textures/shared/tiling/pavement_cobblestone_big_01/pavement_cobblestone_big_01',1024),'leaf':('textures/shared/tiling/ground_leaves_01/ground_leaves_01',512),'rail':('objects/structures/modular/windows/paris_building01_window/paris_building01_window_01',512)}
NONORM={'room','curt','awn','con1'}
def dds(stem,kind):
    import glob; d,n=os.path.split(stem); root=SRC+d
    if not os.path.isdir(root):          # folders differ a little in name and case: find it
        hit=[f for f in glob.glob(SRC+'textures/shared/tiling/**/*.dds',recursive=True) if os.path.basename(f).lower()==(n+'_'+kind+'.dds').lower()]; return hit[0] if hit else None
    hit=[f for f in os.listdir(root) if f.lower()==(n+'_'+kind+'.dds').lower()] or [f for f in os.listdir(root) if f.lower().endswith('_'+kind+'.dds') and n.lower()[:-1] in f.lower()]
    return root+'/'+hit[0] if hit else None
def shrink(im,s):
    a=np.asarray(im).astype(np.float32); k=a.shape[0]//s[1]; j=a.shape[1]//s[0]; a=a[:k*s[1],:j*s[0]].reshape(s[1],k,s[0],j,-1).mean((1,3)); return a
def textures():
    out=GAME+'tex/paris/'; os.makedirs(out,exist_ok=True); tot=0
    for k,(st,sz) in TEX.items():
        f=dds(st,'diff'); 
        if not f: print('no diffuse',k,st); continue
        im=Image.open(f); a=shrink(im.convert('RGBA'),(sz,sz))
        if k=='rail': Image.fromarray(a.round().astype(np.uint8),'RGBA').quantize(64,method=Image.Quantize.FASTOCTREE).save(out+k+'_c.png',optimize=True)
        else: Image.fromarray(a[...,:3].round().astype(np.uint8)).save(out+k+'_c.jpg',quality=84)
        if k in NONORM: continue
        f=dds(st,'ddna') or dds(st.replace('_01b','_01').replace('_02b','_02').replace('_03b','_03'),'ddna')
        if not f: print('no normal',k); continue
        n=shrink(Image.open(f).convert('RGB'),(sz,sz))/127.5-1; n/=np.maximum(np.linalg.norm(n,axis=2,keepdims=True),1e-6); Image.fromarray(((n*.5+.5)*255).round().astype(np.uint8)).save(out+k+'_n.jpg',quality=84,subsampling=0)
    import glob
    A1=np.zeros((1536,2048,3),np.uint8); A2=np.zeros((1536,2048,3),np.uint8); A2[:]=(128,128,255)
    for i,n in enumerate(CELL):
        x,y=(i%4)*512,(i//4)*512
        for kind,A_ in (('diff',A1),('ddna',A2)):
            hit=[f for f in glob.glob(SRC+'objects/**/*.dds',recursive=True) if os.path.basename(f).lower()==(n+'_'+kind+'.dds').lower()] or [f for f in glob.glob(SRC+'objects/**/*.dds',recursive=True) if os.path.basename(f).lower().startswith(n[:-1].lower()) and f.lower().endswith(kind+'.dds')]
            if not hit: print('atlas: nothing for',n,kind); continue
            a=shrink(Image.open(hit[0]).convert('RGB'),(512,512))
            if kind=='ddna': a=a/127.5-1; a/=np.maximum(np.linalg.norm(a,axis=2,keepdims=True),1e-6); a=(a*.5+.5)*255
            A_[y:y+512,x:x+512]=a.round().astype(np.uint8)
    Image.fromarray(A1).save(out+'prop_c.jpg',quality=86); Image.fromarray(A2).save(out+'prop_n.jpg',quality=86,subsampling=0)
    print('textures',sum(os.path.getsize(out+f) for f in os.listdir(out))//1024,'KB',len(os.listdir(out)))
if __name__=='__main__':
    what=sys.argv[4] if len(sys.argv)>4 else 'all'
    if what in('all','b'): build()
    if what in('all','p'): props()
    if what in('all','t'): textures()
