// Beyond the Horizon · living skin over a skeleton of groups. Bones, muscles and fat pads are written as simple volumes on
// each joint; their smooth union is turned into one continuous surface (surface nets), weighted to the joints that made it.
// So the animation code keeps moving plain groups, and the body over them stretches, folds and casts one shadow.
import * as THREE from 'three';
import { rockBump, safeBump } from './rock.js';

// part: { b: joint, c: [ax,ay,az, bx,by,bz, ra, rb] } a tapered limb, or { b, e: [x,y,z, rx,ry,rz] } an ellipsoid, or { b, cut: [x,y,z,r] } a hollow
export function growSkin(root, parts, { h = 0.03, k = 0.06, disp = null, material, bindK = 14 }) {
  root.updateMatrixWorld(true);
  const inv0 = root.matrixWorld.clone().invert(), bones = [], M = new Map(), v = new THREE.Vector3();
  for (const p of parts) if (!M.has(p.b)) { M.set(p.b, { i: bones.length, m: inv0.clone().multiply(p.b.matrixWorld) }); bones.push(p.b); }
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  const P = parts.map((p) => {
    const B = M.get(p.b), o = { bi: B.i, cut: !!p.cut };
    const pt = (x, y, z) => v.set(x, y, z).applyMatrix4(B.m).toArray();
    if (p.c) { o.a = pt(...p.c.slice(0, 3)); const q = pt(...p.c.slice(3, 6)); o.d = [q[0] - o.a[0], q[1] - o.a[1], q[2] - o.a[2]]; o.l = Math.max(1e-6, o.d[0] ** 2 + o.d[1] ** 2 + o.d[2] ** 2); o.ra = p.c[6]; o.rb = p.c[7]; o.box = [0, 1, 2].map((i) => [Math.min(o.a[i], q[i]) - Math.max(o.ra, o.rb), Math.max(o.a[i], q[i]) + Math.max(o.ra, o.rb)]); }
    else { const e = p.e || [p.cut[0], p.cut[1], p.cut[2], p.cut[3], p.cut[3], p.cut[3]]; o.e = B.m.clone().invert().elements.slice(); o.c = e.slice(0, 3); o.r = e.slice(3, 6); o.rm = Math.min(...o.r); const w = pt(...o.c), R = Math.max(...o.r); o.box = w.map((x) => [x - R, x + R]); }
    if (!o.cut) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], o.box[i][0] - 4 * h - k); hi[i] = Math.max(hi[i], o.box[i][1] + 4 * h + k); }
    return o;
  });
  const one = (o, x, y, z) => {
    if (o.a) { const px = x - o.a[0], py = y - o.a[1], pz = z - o.a[2]; let t = (px * o.d[0] + py * o.d[1] + pz * o.d[2]) / o.l; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(px - o.d[0] * t, py - o.d[1] * t, pz - o.d[2] * t) - (o.ra + (o.rb - o.ra) * t); }
    const e = o.e, lx = (e[0] * x + e[4] * y + e[8] * z + e[12] - o.c[0]) / o.r[0], ly = (e[1] * x + e[5] * y + e[9] * z + e[13] - o.c[1]) / o.r[1], lz = (e[2] * x + e[6] * y + e[10] * z + e[14] - o.c[2]) / o.r[2];
    const q = Math.hypot(lx, ly, lz), g = Math.hypot(lx / o.r[0], ly / o.r[1], lz / o.r[2]); return g < 1e-6 ? -o.rm : q * (q - 1) / g;
  };
  const smin = (a, b) => { const t = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - t * t * k * 0.25; };
  const field = (x, y, z, list) => {
    let d = 1e3; for (const o of list) if (!o.cut) d = smin(d, one(o, x, y, z));
    for (const o of list) if (o.cut) d = -smin(-d, one(o, x, y, z));
    return disp && Math.abs(d) < h * 4 ? d - disp(x, y, z) : d;
  };
  // blocks of 8 cells: only those a part can reach are sampled
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1), nx = n[0], ny = n[1], nz = n[2], F = new Float32Array(nx * ny * nz).fill(1), S = 8, lists = new Map();
  for (let bz = 0; bz < nz; bz += S) for (let by = 0; by < ny; by += S) for (let bx = 0; bx < nx; bx += S) {
    const c = [lo[0] + (bx + S / 2) * h, lo[1] + (by + S / 2) * h, lo[2] + (bz + S / 2) * h], R = S * h * 0.95 + k + 2 * h;
    const near = P.filter((o) => { let s = 0; for (let i = 0; i < 3; i++) { const q = Math.max(o.box[i][0] - c[i], 0, c[i] - o.box[i][1]); s += q * q; } return s < R * R; });
    if (!near.some((o) => !o.cut)) continue;
    if (Math.abs(field(c[0], c[1], c[2], near)) > R * 1.6 + 0.2 * h) { const s = field(c[0], c[1], c[2], near) < 0 ? -1 : 1; if (s < 0) for (let z = bz; z < Math.min(nz, bz + S); z++) for (let y = by; y < Math.min(ny, by + S); y++) for (let x = bx; x < Math.min(nx, bx + S); x++) F[(z * ny + y) * nx + x] = -1; continue; }
    lists.set(((bz / S) * 4096 + by / S) * 4096 + bx / S, near);
    for (let z = bz; z < Math.min(nz, bz + S); z++) for (let y = by; y < Math.min(ny, by + S); y++) for (let x = bx; x < Math.min(nx, bx + S); x++) F[(z * ny + y) * nx + x] = field(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h, near);
  }
  const at = (x, y, z) => field(x, y, z, P), id = new Int32Array(F.length).fill(-1), pos = [], idx = [], sx = nx, sz = nx * ny;
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], g = new Float32Array(8);
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const i = (z * ny + y) * nx + x; let m = 0; for (let c = 0; c < 8; c++) { g[c] = F[i + (c & 1) + ((c >> 1) & 1) * sx + (c >> 2) * sz]; if (g[c] < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue; let cx = 0, cy = 0, cz = 0, q = 0;
    for (const [a, b] of E) if ((g[a] < 0) !== (g[b] < 0)) { const t = g[a] / (g[a] - g[b]); cx += (a & 1) + t * ((b & 1) - (a & 1)); cy += ((a >> 1) & 1) + t * (((b >> 1) & 1) - ((a >> 1) & 1)); cz += (a >> 2) + t * ((b >> 2) - (a >> 2)); q++; }
    id[i] = pos.length / 3; pos.push(lo[0] + (x + cx / q) * h, lo[1] + (y + cy / q) * h, lo[2] + (z + cz / q) * h);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const i = (z * ny + y) * nx + x, s = F[i] < 0;
    if (s !== (F[i + 1] < 0)) quad(id[i - sx - sz], id[i - sz], id[i], id[i - sx], s);
    if (s !== (F[i + sx] < 0)) quad(id[i - 1 - sz], id[i - 1], id[i], id[i - sz], s);
    if (s !== (F[i + sz] < 0)) quad(id[i - 1 - sx], id[i - sx], id[i], id[i - 1], s);
  }
  // normals from the field, thickness and hollows for the skin shader, joint weights from the volumes that made each point
  const N = pos.length / 3, nor = new Float32Array(N * 3), aux = new Float32Array(N * 2), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), e = h * 0.7, W = new Float32Array(bones.length);
  for (let i = 0; i < N; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], kk = (((((z - lo[2]) / h) | 0) >> 3) * 4096 + ((((y - lo[1]) / h) | 0) >> 3)) * 4096 + ((((x - lo[0]) / h) | 0) >> 3), L = lists.get(kk) || P;
    let gx = field(x + e, y, z, L) - field(x - e, y, z, L), gy = field(x, y + e, z, L) - field(x, y - e, z, L), gz = field(x, y, z + e, L) - field(x, y, z - e, L); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
    nor.set([gx, gy, gz], i * 3); const T = h * 4;
    aux[i * 2] = Math.min(1, Math.max(0, -field(x - gx * T, y - gy * T, z - gz * T, L) / T)); aux[i * 2 + 1] = Math.min(1, Math.max(0, field(x + gx * T, y + gy * T, z + gz * T, L) / T));
    W.fill(0); for (const o of L) if (!o.cut) W[o.bi] = Math.max(W[o.bi], Math.exp(-Math.max(-0.5 * k, one(o, x, y, z)) * bindK / k * 0.5));
    let sum = 0; for (let c = 0; c < 4; c++) { let b = 0; for (let j = 1; j < W.length; j++) if (W[j] > W[b]) b = j; si[i * 4 + c] = b; sw[i * 4 + c] = W[b]; sum += W[b]; W[b] = -1; if (sw[i * 4 + c] < 0) sw[i * 4 + c] = 0; }
    for (let c = 0; c < 4; c++) sw[i * 4 + c] /= sum || 1;
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('aSkin', new THREE.BufferAttribute(aux, 2));
  G.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(N * 2), 2)); G.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); G.setIndex(idx);
  const mesh = new THREE.SkinnedMesh(G, material); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; root.add(mesh);
  mesh.bind(new THREE.Skeleton(bones, bones.map((b) => M.get(b).m.clone().invert())), new THREE.Matrix4());
  mesh.userData.at = at; return mesh;
}

// skin seen up close: height from two scales of the scanned-rock relief wrapped in rest space (so it moves with the body),
// blood showing where flesh is thin, dirt and shade in the hollows
export function skinShade(m, { scale = 3, bump = 1, deep = 0x6a2a20, thin = 0xff5a40, thinK = 0.5, crack = 0 } = {}) {
  m.normalMap = null; m.bumpMap = rockBump(); m.bumpScale = bump;
  const U = { uDeep: { value: new THREE.Color(deep) }, uThin: { value: new THREE.Color(thin) }, uCrack: { value: crack } };
  m.userData.U = U;
  m.onBeforeCompile = (sh) => {
    safeBump(sh); Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec2 aSkin; varying vec2 vSk; varying vec3 vRe, vRn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSk = aSkin; vRe = position; vRn = normal;');
    sh.fragmentShader = `varying vec2 vSk; varying vec3 vRe, vRn; uniform vec3 uDeep, uThin; uniform float uCrack; float gH;
      float tH(sampler2D t, float k){ vec3 w = pow(abs(normalize(vRn)) + 1e-3, vec3(4.0)); w /= w.x + w.y + w.z; vec3 q = vRe * k; return texture2D(t, q.zy).r * w.x + texture2D(t, q.xz).r * w.y + texture2D(t, q.xy).r * w.z; }\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        gH = tH(bumpMap, ${scale.toFixed(2)}); float gB = tH(bumpMap, ${(scale * 0.23).toFixed(3)});
        diffuseColor.rgb = mix(uDeep, diffuseColor.rgb, smoothstep(0.15, 0.75, gH * 0.6 + gB * 0.5)) * (0.45 + 0.55 * smoothstep(0.1, 0.95, vSk.y)) * (0.75 + 0.5 * gB);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor * (0.7 + 0.6 * gH), 0.05, 1.0);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float fr = pow(1.0 - abs(dot(normalize(vViewPosition), normalize(vNormal))), 2.0); totalEmissiveRadiance += uThin * (1.0 - vSk.x) * ${thinK.toFixed(3)} * (0.25 + 0.75 * fr) * diffuseColor.rgb;
          if (uCrack > 0.0) { float cr = 1.0 - smoothstep(0.0, 0.055, abs(tH(bumpMap, ${(scale * 0.31).toFixed(3)}) - 0.47)); cr *= smoothstep(0.35, 0.65, tH(bumpMap, ${(scale * 0.09).toFixed(3)})); totalEmissiveRadiance += (vec3(1.0, 0.24, 0.03) * cr + vec3(1.0, 0.6, 0.2) * cr * cr * cr) * uCrack; } }`)
      .replace(/vec2 dHdxy_fwd\(\) \{[\s\S]*?\n\t?\}/, '');
    sh.fragmentShader = sh.fragmentShader.replace(/vec2 dHdxy_fwd\(\) \{[\s\S]*?\n\t*\}/, '').replace('vec3 perturbNormalArb(', `vec2 dHdxy_fwd() { float q = tH(bumpMap, ${scale.toFixed(2)}) + 0.4 * tH(bumpMap, ${(scale * 3.7).toFixed(2)}); return vec2(dFdx(q), dFdy(q)) * bumpScale; }\n vec3 perturbNormalArb(`);
  };
  m.customProgramCacheKey = () => 'flesh' + scale + thinK; m.needsUpdate = true; return m;
}
