// raw meshes from tools/paris.py → mdl/paris.bin: simplified (finer near the pavement), 16 bytes a vertex, deflated.   node paris.mjs <work dir> <game dir>
import {MeshoptSimplifier as S} from 'meshoptimizer'; import fs from 'fs'; import zlib from 'zlib'; await S.ready;
const [WK,GAME]=process.argv.slice(2), out={b:{},p:{}}; let bufs=[],off=0,T=0,V0=0; const add=(a)=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),o=off,p=(4-b.length%4)%4;bufs.push(b,Buffer.alloc(p));off+=b.length+p;return o};
const ERR={palace:[.02,.07],hotel:[.012,.04],tall:[.012,.04],shops:[.010,.035],house:[.012,.04],brick:[.012,.04],white:[.012,.03]};
const PE={chair:.006,table:.005,bollard:.006,barrier:.010,sign:.004,pot:.008,ebox:.003,bin:.008,bin2:.008,lamp:.012,lantern:.006,board:.005,aerial:.02,aerial2:.03,stack:.02,stack2:.02,stack3:.02};
const FIX=new Set(['glass','curt','room','rail']);
function part(b,p,errs,split){
  const V=p.v,ab=b.buffer.slice(b.byteOffset+p.o,b.byteOffset+p.o+V*32+p.i*4),P=new Float32Array(ab,0,V*3),Q=new Float32Array(ab,V*12,V*3),U=new Float32Array(ab,V*24,V*2),I=new Uint32Array(ab,V*32,p.i),at=new Float32Array(V*5);
  for(let i=0;i<V;i++){at[i*5]=Q[i*3];at[i*5+1]=Q[i*3+1];at[i*5+2]=Q[i*3+2];at[i*5+3]=U[i*2];at[i*5+4]=U[i*2+1]}
  const sets=[[],[]]; for(let i=0;i<I.length;i+=3){const y=Math.min(P[I[i]*3+1],P[I[i+1]*3+1],P[I[i+2]*3+1]);const s=split&&y>split?1:0;sets[s].push(I[i],I[i+1],I[i+2])}
  let J=[]; sets.forEach((s,k)=>{ if(!s.length)return; let r=new Uint32Array(s); if(!FIX.has(p.m)) r=S.simplifyWithAttributes(r,P,3,at,5,[.04,.04,.04,.015,.015],null,0,errs[k],['ErrorAbsolute','Prune'])[0]; for(const x of r)J.push(x)});
  const m=new Map(),L=[]; const X=new Uint32Array(J.length); J.forEach((x,i)=>{let j=m.get(x);if(j===undefined){j=L.length;m.set(x,j);L.push(x)}X[i]=j}); const n=L.length; if(!n) return null;
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9],ul=[1e9,1e9],uh=[-1e9,-1e9]; for(const x of L){for(let c=0;c<3;c++){lo[c]=Math.min(lo[c],P[x*3+c]);hi[c]=Math.max(hi[c],P[x*3+c])}for(let c=0;c<2;c++){ul[c]=Math.min(ul[c],U[x*2+c]);uh[c]=Math.max(uh[c],U[x*2+c])}}
  const po=new Uint16Array(n*3),no=new Int8Array(n*3),uv=new Uint16Array(n*2),sc=hi.map((h,c)=>Math.max(h-lo[c],1e-4)),us=uh.map((h,c)=>Math.max(h-ul[c],1e-4)); L.forEach((x,i)=>{for(let c=0;c<3;c++){po[i*3+c]=Math.round((P[x*3+c]-lo[c])/sc[c]*65535);no[i*3+c]=Math.round(Math.max(-1,Math.min(1,Q[x*3+c]))*127)}for(let c=0;c<2;c++)uv[i*2+c]=Math.round((U[x*2+c]-ul[c])/us[c]*65535)});
  T+=X.length/3; V0+=n; const r=(a)=>a.map(v=>+v.toFixed(5)); return {m:p.m,v:n,i:X.length,p:add(po),n:add(no),u:add(uv),x:add(n<65536?new Uint16Array(X):X),lo:r(lo),sc:r(sc),ul:r(ul),us:r(us)};
}
for(const [f,k,E,split] of [['b','b',ERR,4.4],['p','p',PE,0]]){ const H=JSON.parse(fs.readFileSync(WK+'/'+f+'.json')),b=fs.readFileSync(WK+'/'+f+'.bin'); for(const n in H){ const t0=T,{parts,...rest}=H[n]; const e=Array.isArray(E[n])?E[n]:[E[n],E[n]]; out[k][n]={...rest,parts:parts.map(p=>part(b,p,e,split)).filter(Boolean)}; console.log(n,Math.round(T-t0),'tris',out[k][n].parts.map(p=>p.m+':'+p.i/3).join(' ')) } }
const h=Buffer.from(JSON.stringify(out)),pad=Buffer.alloc((4-(h.length+4)%4)%4,32),n=Buffer.alloc(4);n.writeUInt32LE(h.length+pad.length);const raw=Buffer.concat([n,h,pad,...bufs]),z=zlib.deflateRawSync(raw,{level:9});fs.writeFileSync(GAME+'/mdl/paris.bin',z);console.log('tris',T,'verts',V0,'raw',raw.length>>10,'KB → ',z.length>>10,'KB');
