import {MeshoptSimplifier as S} from 'meshoptimizer'; import fs from 'fs'; await S.ready;
const d=JSON.parse(fs.readFileSync('/home/claude/t/car.json'));const T={paint:4200,glass:500,rim:2200,dark:3600,tail:200,head:120};
const H=[];const bufs=[];let off=0;
for(const k in T){const a=d[k],m=new Map(),P=[],I=[];for(let i=0;i<a.length;i+=3){const q=a.slice(i,i+3).map(v=>Math.round(v*2000)).join();let j=m.get(q);if(j===undefined){j=P.length/3;m.set(q,j);P.push(a[i],a[i+1],a[i+2])}I.push(j)}
 const pos=new Float32Array(P),idx=new Uint32Array(I);const err=0.05;let r=S.simplify(idx,pos,3,T[k]*3,err,[])[0];
 if(r.length>T[k]*3.6&&S.simplifySloppy)r=S.simplifySloppy(idx,pos,3,null,T[k]*3,0.08)[0];
 const re=new Map(),V=[],J=[];for(const i of r){let j=re.get(i);if(j===undefined){j=V.length/3;re.set(i,j);for(let c=0;c<3;c++)V.push(Math.round(pos[i*3+c]*8000))}J.push(j)}
 const vb=Buffer.from(new Int16Array(V).buffer),ib=Buffer.from(new Uint16Array(J).buffer);H.push({k,v:V.length/3,i:J.length,vo:off,io:off+vb.length+(vb.length%4)});off=H.at(-1).io+ib.length+(ib.length%4);bufs.push(vb,Buffer.alloc(vb.length%4),ib,Buffer.alloc(ib.length%4));console.log(k,I.length/3,'->',J.length/3)}
let h=Buffer.from(JSON.stringify(H));h=Buffer.concat([h,Buffer.alloc((4-h.length%4)%4,32)]);const n=Buffer.alloc(4);n.writeUInt32LE(h.length);fs.writeFileSync('/home/claude/beyond-the-horizon/mdl/car.bin',Buffer.concat([n,h,...bufs]));console.log(off);
