// One person as a GLB: skeleton, skin weights, textures and every recorded movement as an animation clip, for Blender, Unreal, Unity, Mixamo or any
// Three.js game that loads glTF.      const buf = await exportPerson(await loadPerson('lyra'), { suit: false });
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import * as MO from '../../js/motion.js';


export function clips(p, fps = 30) {
  const J = []; p.rig.hips.traverse((o) => { if (o.name && !/^clavicle|^head$/.test(o.name)) J.push(o); }); const out = [];
  for (const k of ['idle', 'talk', 'slow', 'walk', 'jog', 'run', 'swim', 'up']) {
    const c = MO.clip(k); if (!c) continue; const n = Math.round(c.d * fps), T = [], Q = J.map(() => []), H = [], last = J.map(() => new THREE.Quaternion());
    for (let i = 0; i <= n; i++) { p.at(k, c.loop ? (i % n) / n : i / n); T.push(i / fps); J.forEach((o, j) => { const q = o.quaternion.clone(); if (i && q.dot(last[j]) < 0) q.set(-q.x, -q.y, -q.z, -q.w); last[j].copy(q); Q[j].push(q.x, q.y, q.z, q.w); }); H.push(p.rig.hips.position.x + p.rig.body.position.x, p.rig.hips.position.y, p.rig.hips.position.z); }
    out.push(new THREE.AnimationClip(k, c.d, [...J.map((o, j) => new THREE.QuaternionKeyframeTrack(o.name + '.quaternion', T, Q[j])), new THREE.VectorKeyframeTrack('hips.position', T, H)]));
  }
  p.rig.body.position.x = 0; return out;
}
export async function exportPerson(p, { suit = false, anim = true } = {}) {
  p.suit(suit); const A = anim ? clips(p) : []; p.rig.hips.traverse((o) => { if (o.name) o.quaternion.identity(); }); for (const a of [p.rig.armL, p.rig.armR]) a.off.rotation.set(0, 0, a.side * 0.05); p.rig.hips.position.set(0, 0.95, 0); p.rig.body.position.set(0, 0, 0); p.root.updateMatrixWorld(true);
  const root = new THREE.Group(); root.name = 'person'; root.add(p.rig.hips); const made = new Map();
  for (const [k, o] of Object.entries(p.parts)) {
    if (!o || !o.visible || !o.isSkinnedMesh) continue; const m = o.material, h = /hair/.test(k) && o.geometry.userData.N; let g = o.geometry.clone();
    if (h) { // the fur is eighteen shells and a shader; what travels is one shell, half way out, as a cap to start from
      const SH = g.userData.N || 18, a = g.attributes, n = a.position.count / SH, L = a.aLen.array, P = new Float32Array(n * 3), keep = (x, s) => new THREE.BufferAttribute(x.array.slice(0, n * s), s, x.normalized); for (let i = 0; i < n * 3; i++) P[i] = a.position.array[i] + a.normal.array[i] * L[Math.floor(i / 3)] * 0.024 * 0.55; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('normal', keep(a.normal, 3)); q.setAttribute('uv', keep(a.uv, 2)); q.setAttribute('skinIndex', keep(a.skinIndex, 4)); q.setAttribute('skinWeight', keep(a.skinWeight, 4)); const X = g.index.array, I = []; for (let i = 0; i < X.length / SH; i += 3) if (Math.max(L[X[i]], L[X[i + 1]], L[X[i + 2]]) > 0.05) I.push(X[i], X[i + 1], X[i + 2]); q.setIndex(I); g = q; }
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'skinIndex', 'skinWeight'].includes(n)) g.deleteAttribute(n);
    // weights in floats that add up to one, joints as bytes
    { const w = g.attributes.skinWeight, W = new Float32Array(w.count * 4); for (let i = 0; i < w.count; i++) { const s = w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) || 1; W.set([w.getX(i) / s, w.getY(i) / s, w.getZ(i) / s, w.getW(i) / s], i * 4); } g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); const u = g.attributes.uv, U = new Float32Array(u.count * 2); for (let i = 0; i < u.count; i++) U.set([u.getX(i), u.getY(i)], i * 2); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); }
    const key = m.uuid; let mm = made.get(key); if (!mm) { mm = new THREE.MeshStandardMaterial({ name: m.name || k, color: m.color, map: m.map, normalMap: m.normalMap, normalScale: m.normalScale, roughnessMap: m.roughnessMap, metalnessMap: m.metalnessMap, roughness: m.roughness, metalness: m.metalness, side: m.side }); made.set(key, mm); }
    const c = new THREE.SkinnedMesh(g, mm); c.name = k; c.bind(o.skeleton, o.bindMatrix); root.add(c);
  }
  root.updateMatrixWorld(true); const buf = await new GLTFExporter().parseAsync(root, { binary: true, animations: A, onlyVisible: true, maxTextureSize: 2048 }); p.rig.body.add(p.rig.hips); return buf;
}
