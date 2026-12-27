// Beyond the Horizon · loose stones and boulders, lit exactly like the ground they lie on. Shapes are blocks cut by random
// planes, worn, then roughened. They are scattered cell by cell round the walker, so a place always has the same stones.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry, vnoise } from '../util.js';
import { LIGHT } from './terrain.js';

const n3 = (x, y, z) => (vnoise(x + 3.1, y - 1.7) + vnoise(y + 7.3, z + 2.9) + vnoise(z - 5.1, x + 4.3)) / 3;
export function stoneGeo(seed, detail, { round = 16, rough = 0.10, wide = 0.72 } = {}) {
  let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g, 1e-5);
  const p = g.attributes.position, v = new THREE.Vector3(), R = mulberry(seed * 7919 + 13), o = [R() * 50, R() * 50, R() * 50], pl = [];
  for (let i = 0; i < 15; i++) { const z = R() * 2 - 1, a = R() * 6.283, q = Math.sqrt(1 - z * z); pl.push([q * Math.cos(a), z, q * Math.sin(a), 0.62 + R() * 0.38]); }
  const sx = 1, sy = wide * (0.75 + R() * 0.4), sz = 0.7 + R() * 0.35;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let s = 0; for (const k of pl) { const d = v.x * k[0] + v.y * k[1] + v.z * k[2]; if (d > 0.02) s += Math.pow(d / k[3], round); } let r = Math.pow(s + 1e-4, -1 / round); r = Math.min(r, 1.25); const u = v; r *= 1 + rough * 1.3 * n3(u.x * 2.1 + o[0], u.y * 2.1 + o[1], u.z * 2.1 + o[2]) + rough * 0.7 * n3(u.x * 5.5 + o[1], u.y * 5.5 + o[2], u.z * 5.5) + rough * 0.35 * n3(u.x * 13, u.y * 13 + o[0], u.z * 13); p.setXYZ(i, v.x * r * sx, v.y * r * sy, v.z * r * sz); }
  g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}

const VS = `precision highp float; attribute vec4 aI; varying vec3 vP, vN, vO, vL; varying vec4 vI; uniform vec3 uC; uniform float uR;
void main(){ vec4 w = instanceMatrix * vec4(position, 1.0); vec3 s = vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)); vN = mat3(instanceMatrix) * (normal / s); vL = normal; vO = position * sqrt(s.x); vI = aI; vec3 r = w.xyz - uC; r.y -= dot(r.xz, r.xz) / (2.0 * uR); vP = r; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * r, 1.0); }`;
const FS = `precision highp float; varying vec3 vP, vN, vO, vL; varying vec4 vI; uniform vec3 uC, uCol, uDst; uniform sampler2D uTx; uniform float uGl, uTS;
${LIGHT}
void main(){ vec3 N = normalize(vN), G = N, U = vec3(0.0, 1.0, 0.0), Vd = normalize(-vP), L = normalize(vL), w = pow(abs(L), vec3(4.0)); w /= w.x + w.y + w.z; vec3 q = vO * uTS + vI.z * 7.0;
  vec4 a = texture2D(uTx, q.yz), b = texture2D(uTx, q.zx), c = texture2D(uTx, q.xy); vec3 d = vec3(0.0, a.x, a.y) * w.x + vec3(b.y, 0.0, b.x) * w.y + vec3(c.x, c.y, 0.0) * w.z; N = normalize(N - d * 0.75);
  float tone = 0.80 + 0.22 * vI.y + (a.z * w.x + b.z * w.y + c.z * w.z - 0.4) * 0.12, up = smoothstep(0.35, 0.9, G.y) * uCol.r * 0.0 + smoothstep(0.45, 0.95, G.y);
  vec3 alb = mix(uCol * tone, uDst, up * 0.62); float hg = vP.y + uC.y - vI.w, ao = smoothstep(-0.05, 0.28, hg), dist = length(vP);
  float sun = vI.x * smap(vP + uC, G);
  vec3 col = lit(alb, N, G, U, Vd, sun, ao, uGl);
#ifdef LAMPS
  col += lamps(alb, vP, N, Vd, uGl) * mix(0.35, 1.0, ao);
#endif
  col = air(col, vP, uC.y); /*FOG*/
  gl_FragColor = vec4(col, 1.0); }`;

/* sets: [{cell m, reach m, size [lo,hi], pow, per cell, detail, sink}] */
export function createStones(scene, T, { sets, color, dust, gloss = 0, tex = 'regolith', texK = 0.9, seed = 1, skip = null, kinds = 4, round = 16, rough = 0.10, where = null, fogGL = '' , decl = '', dark = false}) {
  const u = { ...T.uni, uCol: { value: new THREE.Vector3(...color) }, uDst: { value: new THREE.Vector3(...dust) }, uTx: { value: T.T[tex] ? T.T[tex].rt.texture : Object.values(T.T)[0].rt.texture }, uGl: { value: gloss }, uTS: { value: texK } };
  const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS.replace('/*FOG*/', fogGL.replace(/@/g, 'col')).replace('void main(){', decl + '\nvoid main(){'), defines: dark ? { LAMPS: 1 } : {} }); mat.uniforms = u;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler();
  const all = sets.map((s, si) => {
    const cells = new Map(), rc = Math.ceil(s.reach / s.cell), cap = Math.ceil((2 * rc + 1) ** 2 * s.per * 0.85) + 8, ms = [];
    for (let k = 0; k < kinds; k++) { const g = stoneGeo(seed * 31 + si * 7 + k, s.detail, { round, rough }).clone(); const c = Math.ceil(cap / kinds * 1.6), a = new THREE.InstancedBufferAttribute(new Float32Array(c * 4), 4); g.setAttribute('aI', a); const m = new THREE.InstancedMesh(g, mat, c); m.count = 0; m.frustumCulled = false; m.castShadow = s.shadow !== false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); a.setUsage(THREE.DynamicDrawUsage); scene.add(m); ms.push(m); }
    return { s, si, cells, rc, ms, ci: 1e9, cj: 1e9, dirty: false, queue: [] };
  });
  function fill(A, i, j) {
    const s = A.s, R = mulberry((i * 73856093) ^ (j * 19349663) ^ (seed * 83492791 + A.si * 977)), o = []; for (let k = 0; k < s.per; k++) { const x = (i + R()) * s.cell, z = (j + R()) * s.cell, r0 = R(), kd = Math.floor(R() * kinds), a = [R() * 6.283, R() * 6.283, R() * 6.283], sq = 0.7 + 0.5 * R(), tn = R(), sk = R(); if (skip && skip(x, z)) continue; if (gone.some((g) => Math.hypot(x - g[0], z - g[1]) < g[2] + 0.5)) continue; const w = where ? where(x, z, s) : 1; if (R() > w) continue; const r = s.size[0] * Math.pow(s.size[1] / s.size[0], Math.pow(r0, s.pow || 3)), h = T.height(x, z, Math.max(0.25, r * 0.5)); 
      const y = h + r * (0.34 - (s.sink ?? 0.35) * (0.4 + 0.9 * sk)); o.push({ x, y, z, r, kd, a, sq, v: T.sunAt(x, h + r * 0.45, z), tn, h }); }
    return o; }
  function rebuild(A) { const n = new Array(kinds).fill(0), px = A.px, pz = A.pz; for (const [, c] of A.cells) for (const o of c) { const m = A.ms[o.kd], i = n[o.kd]; if (i >= m.instanceMatrix.count) continue; const d = Math.hypot(o.x - px, o.z - pz), f = Math.min(1, Math.max(0, (A.s.reach - d) / (A.s.reach * 0.18))); if (f <= 0) continue; E.set(o.a[0] * 0.12, o.a[1], o.a[2] * 0.12); Q.setFromEuler(E); P.set(o.x, o.y - (1 - f) * o.r, o.z); S.set(o.r, o.r * o.sq, o.r); M.compose(P, Q, S); m.setMatrixAt(i, M); m.geometry.attributes.aI.setXYZW(i, o.v, o.tn, o.kd + o.tn, o.h); n[o.kd]++; }
    A.ms.forEach((m, k) => { m.count = n[k]; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aI.needsUpdate = true; }); A.dirty = false; A.t = 0; }
  const gone = [], near = [];                                                       // big ones you bump into
  return { mat, sets: all, near,
    update(x, z, budget = 6, dt = 0.016) { for (const A of all) { const i = Math.floor(x / A.s.cell), j = Math.floor(z / A.s.cell); A.px = x; A.pz = z; A.t = (A.t || 0) + dt;
        if (i !== A.ci || j !== A.cj) { A.ci = i; A.cj = j; for (const k of A.cells.keys()) { const [a, b] = k.split(',').map(Number); if (Math.max(Math.abs(a - i), Math.abs(b - j)) > A.rc) { A.cells.delete(k); A.dirty = true; } } A.queue = []; for (let b = -A.rc; b <= A.rc; b++) for (let a = -A.rc; a <= A.rc; a++) if (!A.cells.has((i + a) + ',' + (j + b))) A.queue.push([i + a, j + b, a * a + b * b]); A.queue.sort((p, q) => q[2] - p[2]); }
        for (let k = 0; k < budget && A.queue.length; k++) { const [a, b] = A.queue.pop(); A.cells.set(a + ',' + b, fill(A, a, b)); A.dirty = true; } if (A.dirty && (A.t > 0.25 || !A.queue.length)) rebuild(A); else if (A.t > 0.8) rebuild(A); }
      near.length = 0; for (const A of all) if (A.s.size[1] > 0.5) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const c = A.cells.get((A.ci + a) + ',' + (A.cj + b)); if (c) for (const o of c) if (o.r > 0.45 && Math.hypot(o.x - x, o.z - z) < o.r + 6) near.push(o); } },
    // something has to stand here: the stones that would stick through it go
    clear(x, z, r) { gone.push([x, z, r]); for (const A of all) for (const [k, c] of A.cells) if (c.some((o) => Math.hypot(o.x - x, o.z - z) < r)) { A.cells.set(k, c.filter((o) => Math.hypot(o.x - x, o.z - z) >= r)); A.dirty = true; } },
    flush(x, z) { this.update(x, z, 1e9); all.forEach(rebuild); }, show(v) { all.forEach((A) => A.ms.forEach((m) => (m.visible = v))); },
    dispose() { all.forEach((A) => A.ms.forEach((m) => { m.geometry.dispose(); m.dispose(); scene.remove(m); })); mat.dispose(); } };
}
