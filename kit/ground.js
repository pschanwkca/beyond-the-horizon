// Seamless ground made for walking on: heights you can stand your characters on, and the maps to draw it with.
//
//   import { loadGround } from './kit/ground.js';
//   const G = await loadGround('cobble');            // crater regolith slab cobble ridge ice frost lava ripple
//   const M = G.maps({ relief: 1.2 });               // { normalMap, aoMap, heightMap } ready for MeshStandardMaterial, all wrap
//   G.height(x, z, size, depth)                      // metres, for a tile laid `size` metres wide and `depth` metres deep, the same everywhere it is asked
//   const mesh = G.mesh({ width: 80, seg: 256, layers: [[40, 3.0], [9, 0.6], [2.2, 0.10]], material });   // several sizes added together: [size, depth]
//   mesh.userData.height(x, z)                       // where feet go
//
// Needs data/tiles/<name>.bin. All tiles are our own (tools/tiles.c), free to use in any of Jason's games.
import * as THREE from 'three';

export async function loadGround(name) {
  const r = await fetch(new URL('../data/tiles/' + name + '.bin', import.meta.url)); if (!r.ok) throw new Error('ground: ' + name + ' ' + r.status); const b = await r.arrayBuffer(), dv = new DataView(b), W = dv.getUint16(4, true), H = dv.getUint16(6, true), bits = dv.getUint8(8), hasM = dv.getUint8(9), lo = dv.getFloat32(12, true), hi = dv.getFloat32(16, true);
  const raw = new Uint8Array(await new Response(new Blob([new Uint8Array(b, 20)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()), n = W * H, q = new Int32Array(n), h = new Float32Array(n);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const z = raw[i] | (raw[n + i] << 8), d = (z >>> 1) ^ -(z & 1); q[i] = d + (y ? (x ? q[i - W] + q[i - 1] - q[i - W - 1] : q[i - W]) : (x ? q[i - 1] : 0)); }
  const k = 1 / ((1 << bits) - 1); let mean = 0; for (let i = 0; i < n; i++) { h[i] = q[i] * k; mean += h[i]; } mean /= n; let mask = null; if (hasM) { mask = new Uint8Array(n); for (let y = 0, i = 0; y < H; y++) { let v = 0; for (let x = 0; x < W; x++, i++) { v = (v + raw[n * 2 + i]) & 15; mask[i] = v * 17; } } }
  // 0..1 at a point of the tile, wrapped and smooth
  const at = (u, v) => { u = (u - Math.floor(u)) * W; v = (v - Math.floor(v)) * H; const x = Math.floor(u), y = Math.floor(v), fx = u - x, fy = v - y, x1 = (x + 1) % W, y1 = (y + 1) % H, xx = x % W, yy = y % H; return (h[yy * W + xx] * (1 - fx) + h[yy * W + x1] * fx) * (1 - fy) + (h[y1 * W + xx] * (1 - fx) + h[y1 * W + x1] * fx) * fy; };
  const height = (x, z, size = 10, depth = 0.5, ox = 0, oz = 0) => (at(x / size + ox, z / size + oz) - mean) * depth, tex = (d, W2) => { const t = new THREE.DataTexture(d, W2, W2); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };
  return {
    name, width: W, data: h, mask, range: [lo, hi], height,
    // relief: depth of the tile as a share of a tenth of its width
    maps({ relief = 1, size = 1024 } = {}) { const S = Math.min(size, W), st = W / S, N = new Uint8Array(S * S * 4), A = new Uint8Array(S * S * 4), D = new Uint8Array(S * S * 4), g = (x, y) => h[(((y % S) + S) % S) * st * W + (((x % S) + S) % S) * st], s = relief * 0.1 * S;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, c = g(x, y), dx = (g(x + 1, y) - g(x - 1, y)) * 0.5 * s, dy = (g(x, y + 1) - g(x, y - 1)) * 0.5 * s, l = Math.hypot(dx, dy, 1); N[i] = 127.5 - dx / l * 127; N[i + 1] = 127.5 - dy / l * 127; N[i + 2] = 127.5 + 127 / l; N[i + 3] = 255; let o = 0; for (const [a, e] of [[3, 0], [-3, 0], [0, 3], [0, -3], [9, 9], [-9, 9], [9, -9], [-9, -9]]) o += Math.max(0, (g(x + a, y + e) - c) * s / Math.hypot(a, e)); A[i] = A[i + 1] = A[i + 2] = 255 * Math.max(0, 1 - o * 0.16); A[i + 3] = 255; D[i] = D[i + 1] = D[i + 2] = c * 255; D[i + 3] = 255; }
      return { normalMap: tex(N, S), aoMap: tex(A, S), heightMap: tex(D, S) }; },
    mesh({ width = 60, seg = 200, layers = [[20, 1.5], [5, 0.3]], material = null, base = null } = {}) { const f = (x, z) => layers.reduce((s, [a, d], i) => s + height(x, z, a, d, i * 0.37, i * 0.61), base ? base(x, z) : 0), g = new THREE.PlaneGeometry(width, width, seg, seg); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, f(p.getX(i), p.getZ(i))); g.computeVertexNormals(); const last = layers[layers.length - 1], uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / last[0], p.getZ(i) / last[0]); const m = new THREE.Mesh(g, material || new THREE.MeshStandardMaterial({ color: 0x8a8074, roughness: 0.95, ...(({ normalMap, aoMap }) => ({ normalMap, aoMap }))(this.maps()) })); m.receiveShadow = true; m.userData.height = f; return m; },
  };
}
