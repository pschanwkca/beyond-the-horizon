// Beyond the Horizon · everything that never moves, drawn in as few calls as possible: one mesh per material and stretch of street,
// and for shadows one bare skin per stretch, so a phone spends its time on pixels and not on bookkeeping.
import * as THREE from 'three';

const nop = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
// a mesh that exists only for the shadow map
export function shadowSkin(P, I, depthMat = null) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, nop); m.castShadow = true; m.receiveShadow = false; if (depthMat) m.customDepthMaterial = depthMat;
  m.onBeforeShadow = () => g.setDrawRange(0, Infinity); m.onBeforeRender = () => g.setDrawRange(0, 0); m.onAfterRender = () => g.setDrawRange(0, Infinity); return m;
}
// meshes: [{ geometry, castShadow, customDepthMaterial }] already in world space → one skin per depth material
export function skins(root, list) {
  const by = new Map(); for (const m of list) { const k = m.customDepthMaterial || null; if (!by.has(k)) by.set(k, []); by.get(k).push(m.geometry); }
  for (const [k, gs] of by) { let v = 0, i = 0; for (const g of gs) { v += g.attributes.position.count; i += g.index ? g.index.count : g.attributes.position.count; } const P = new Float32Array(v * 3), I = v < 65536 ? new Uint16Array(i) : new Uint32Array(i); let vo = 0, io = 0;
    for (const g of gs) { const p = g.attributes.position; P.set(p.array.subarray(0, p.count * 3), vo * 3); const n = g.index ? g.index.count : p.count; for (let j = 0; j < n; j++) I[io + j] = (g.index ? g.index.array[j] : j) + vo; vo += p.count; io += n; }
    root.add(shadowSkin(P, I, k)); }
}
const NM = new THREE.Matrix3(), a = new THREE.Vector3();
// fold the plain, still children of `root` into merged meshes. Anything flagged userData.live, transparent, instanced or with children stays as it is.
export function mergeStatic(root, segOf) {
  root.updateMatrixWorld(true); const bins = new Map(), gone = []; let before = 0;
  for (const m of [...root.children]) {
    if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.children.length || m.userData.live || !m.visible || m.renderOrder || m.geometry.isInstancedBufferGeometry || m.onBeforeShadow !== THREE.Object3D.prototype.onBeforeShadow) continue;
    const mats = Array.isArray(m.material) ? m.material : [m.material]; if (mats.some((x) => x.transparent || x.isShaderMaterial || x.alphaTest)) continue;
    const g = m.geometry, P = g.attributes.position; if (P.count > 6000) continue; const names = Object.keys(g.attributes).sort(), e = m.matrixWorld.elements, seg = segOf(e[12] + 0, e[14] + 0, m), n = g.index ? g.index.count : P.count, groups = mats.length > 1 ? g.groups : [{ start: 0, count: n, materialIndex: 0 }];
    for (const gr of groups) { const mat = mats[gr.materialIndex]; if (!mat || !gr.count) continue; const k = mat.uuid + '|' + seg + '|' + (m.castShadow ? 1 : 0) + (m.receiveShadow ? 1 : 0) + '|' + (m.customDepthMaterial ? m.customDepthMaterial.uuid : '') + '|' + names.map((q) => q + g.attributes[q].itemSize).join(); let b = bins.get(k); if (!b) bins.set(k, (b = { mat, m, names, l: [], n: 0 })); b.l.push([m, gr.start, Math.min(gr.count, n - gr.start)]); b.n += Math.min(gr.count, n - gr.start); before++; }
    gone.push(m);
  }
  const cast = new Map();
  for (const [k, b] of bins) {
    const g = new THREE.BufferGeometry(), out = {}, src = b.m.geometry; for (const q of b.names) { const s = src.attributes[q].itemSize; out[q] = [new Float32Array(b.n * s), s]; } let o = 0;
    for (const [m, st, ct] of b.l) { const G = m.geometry, ix = G.index ? G.index.array : null, W = m.matrixWorld, flip = W.determinant() < 0; NM.getNormalMatrix(W);
      for (let i = 0; i < ct; i++) { const ii = flip ? i - (i % 3) + (2 - (i % 3)) : i, j = ix ? ix[st + ii] : st + ii; for (const q of b.names) { const A = G.attributes[q], [d, s] = out[q]; if (q === 'position') { a.fromBufferAttribute(A, j).applyMatrix4(W); d[o * 3] = a.x; d[o * 3 + 1] = a.y; d[o * 3 + 2] = a.z; } else if (q === 'normal') { a.fromBufferAttribute(A, j).applyMatrix3(NM).normalize(); d[o * 3] = a.x; d[o * 3 + 1] = a.y; d[o * 3 + 2] = a.z; } else for (let c = 0; c < s; c++) d[o * s + c] = c === 0 ? A.getX(j) : c === 1 ? A.getY(j) : c === 2 ? A.getZ(j) : A.getW(j); } o++; } }
    for (const q of b.names) g.setAttribute(q, new THREE.BufferAttribute(out[q][0], out[q][1])); const me = new THREE.Mesh(g, b.mat); me.receiveShadow = b.m.receiveShadow; me.customDepthMaterial = b.m.customDepthMaterial; root.add(me);
    if (b.m.castShadow) { const sk = k.split('|')[1]; if (!cast.has(sk)) cast.set(sk, []); cast.get(sk).push(me); }
  }
  for (const l of cast.values()) skins(root, l); for (const m of gone) { root.remove(m); m.geometry.dispose(); }
  return { before, after: bins.size };
}
