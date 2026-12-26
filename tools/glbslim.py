# NASA's models carry every picture twice (WebP and a PNG/JPEG for old software). Browsers that run this game read WebP: drop the second copy.
import struct,json,sys
b=open(sys.argv[1],'rb').read(); l=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+l]); o=20+l; bl=struct.unpack('<I',b[o:o+4])[0]; bin_=b[o+8:o+8+bl]
keep=[]
for t in j.get('textures',[]):
    w=t.get('extensions',{}).get('EXT_texture_webp')
    if w and 'source' in t: t.pop('source')
    keep.append(w['source'] if w else t['source'])
use=sorted(set(keep)); im={k:i for i,k in enumerate(use)}
for t in j.get('textures',[]):
    w=t.get('extensions',{}).get('EXT_texture_webp')
    if w: w['source']=im[w['source']]
    else: t['source']=im[t['source']]
dead={j['images'][i]['bufferView'] for i in range(len(j['images'])) if i not in im}; j['images']=[j['images'][i] for i in use]
bv=[];mp={};out=bytearray()
for i,v in enumerate(j['bufferViews']):
    if i in dead: continue
    s=v.get('byteOffset',0); d=bin_[s:s+v['byteLength']]
    while len(out)%4: out.append(0)
    v=dict(v); v['byteOffset']=len(out); out+=d; mp[i]=len(bv); bv.append(v)
j['bufferViews']=bv
for i in j['images']: i['bufferView']=mp[i['bufferView']]
for a in j['accessors']:
    if 'bufferView' in a: a['bufferView']=mp[a['bufferView']]
for m in j['meshes']:
    for p in m['primitives']:
        d=p.get('extensions',{}).get('KHR_draco_mesh_compression')
        if d: d['bufferView']=mp[d['bufferView']]
j['buffers']=[{'byteLength':len(out)}]; r=set(j.get('extensionsRequired',[])); r.add('EXT_texture_webp'); j['extensionsRequired']=sorted(r)
J=json.dumps(j,separators=(',',':')).encode(); J+=b' '*(-len(J)%4); out+=b'\0'*(-len(out)%4)
open(sys.argv[2],'wb').write(struct.pack('<4sII',b'glTF',2,28+len(J)+len(out))+struct.pack('<I4s',len(J),b'JSON')+J+struct.pack('<I4s',len(out),b'BIN\0')+out); print(len(b),'->',28+len(J)+len(out))
