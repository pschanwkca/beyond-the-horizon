// Beyond the Horizon · bodies. The suit is NASA's own Z2 scan-quality model (tools/build_bodies.py); the people in and out of it are in cast.js.
// Both are skinned to the joints player.js animates, so every pose in the game drives them.
import * as THREE from 'three';
import { lifeSupport } from './plss.js';
import { loadCast, hang } from './cast.js';

const url = (p) => new URL('../' + p, import.meta.url).href;
let packs = null, T = null;
async function pack(f) {
  const r = await fetch(url('mdl/' + f)); if (!r.ok) throw new Error(f + ' ' + r.status);
  const b = await r.arrayBuffer(), n = new Uint32Array(b, 0, 1)[0], h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, out = {};
  for (const [k, e] of Object.entries(h.mesh)) {
    const g = new THREE.BufferGeometry(), q = new Uint16Array(b, o + e.p, e.n * 4), P = new Float32Array(e.n * 3), s = e.sc / 65535;
    for (let i = 0; i < e.n; i++) for (let c = 0; c < 3; c++) P[i * 3 + c] = e.lo[c] + q[i * 4 + c] * s;
    const N8 = new Int8Array(b, o + e.nr, e.n * 4), N = new Float32Array(e.n * 3); for (let i = 0; i < e.n; i++) for (let c = 0; c < 3; c++) N[i * 3 + c] = N8[i * 4 + c] / 127;
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(b, o + e.uv, e.n * 2), 2, true));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(b, o + e.j, e.n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(b, o + e.w, e.n * 4), 4, true));
    if (e.c !== undefined) { const c = new Uint8Array(b, o + e.c, e.n * 4), L = new Float32Array(e.n); for (let i = 0; i < e.n; i++) L[i] = c[i * 4] / 255; g.setAttribute('aLen', new THREE.BufferAttribute(L, 1)); }
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, o + e.ix, e.i), 1)); g.userData.bind = h.bind[e.bind].map((m) => new THREE.Matrix4().fromArray(m)); out[k] = g;
  }
  return out;
}
export async function loadBodies() {
  if (packs) return packs;
  const tl = new THREE.TextureLoader(), tx = (f, srgb) => tl.loadAsync(url('tex/' + f)).then((t) => { t.flipY = false; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });
  const [a, sc, sn, sr] = await Promise.all([pack('suit.bin'), tx('suit_c.jpg', 1), tx('suit_n.jpg'), tx('suit_r.jpg'), loadCast()]);
  for (const k in a) chested(a[k]); T = { sc, sn, sr }; return (packs = a);
}
// a pressure suit bends at the waist: from the ribs up it is one hard shell, and that shell follows the chest
const TOP = 14;
function chested(g) {
  const P = g.attributes.position.array, J = g.attributes.skinIndex, W = g.attributes.skinWeight, j = J.array.slice(), w = W.array.slice(); g.userData.bind = [...g.userData.bind, g.userData.bind[0].clone()];
  for (let i = 0; i < J.count; i++) { const y = P[i * 3 + 1]; let k = Math.min(1, Math.max(0, (y - 1.02) / 0.12)); k = k * k * (3 - 2 * k); if (k <= 0) continue; for (let c = 0; c < 4; c++) if (j[i * 4 + c] === 0 && w[i * 4 + c] > 0) { const v = w[i * 4 + c], up = Math.round(v * k); if (up >= v) j[i * 4 + c] = TOP; else { w[i * 4 + c] = v - up; for (let d = 0; d < 4; d++) if (w[i * 4 + d] === 0) { j[i * 4 + d] = TOP; w[i * 4 + d] = up; break; } } break; } }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(j, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true));
}
let shared = null;
function mats() {
  if (shared) return shared;
  const suit = new THREE.MeshStandardMaterial({ map: T.sc, normalMap: T.sn, normalScale: new THREE.Vector2(1, 1), roughnessMap: T.sr, metalnessMap: T.sr, roughness: 1, metalness: 1, side: THREE.DoubleSide });
  const bubble = new THREE.MeshPhysicalMaterial({ color: 0x06080a, roughness: 0.06, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03 });
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xb98a45, roughness: 0.07, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.02, side: THREE.DoubleSide });
  const clear = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.04, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 0.75 });      // glass adds what it reflects and takes nothing away
  return (shared = { suit, bubble, gold, clear });
}

// put a body on a rig. `who` is whose face it is; returns switches the player code uses
export function dress(rig, who = 'vega') {
  if (!packs) return null;
  const M = mats(), root = rig.body, bones = [rig.hips, rig.headJ, rig.armL.up, rig.armL.fo, rig.armL.hand, rig.armR.up, rig.armR.fo, rig.armR.hand, rig.legL.th, rig.legL.sh, rig.legL.an, rig.legR.th, rig.legR.sh, rig.legR.an, rig.top];
  const add = (name, mat, order = 0) => { const g = packs[name]; if (!g) return null; const key = g.userData.bind;
    const m = new THREE.SkinnedMesh(g, mat); let S = skels.get(key); if (!S) { S = new THREE.Skeleton(bones, key); skels.set(key, S); } m.bind(S, ID); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.renderOrder = order; root.add(m); return m; };
  const skels = new Map(), ID = new THREE.Matrix4();
  const s = { suit: add('suit', M.suit), hood: add('hood', M.suit), pack: add('pack', M.suit), boots: add('boots', M.suit), gold: add('gold', M.gold), bubble: add('bubble', M.bubble) };
  const C = hang(rig, who), f = C ? C.part : {}, F = new THREE.Vector4(-0.14, 0, 0, 0);
  // the soft hatch cover stays as the collar of a hard pack: pressed flat, so the shell can sit over it
  if (s.pack && !s.pack.geometry.userData.flat) { const p = s.pack.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z < -0.041) p.setZ(i, -0.041 + (z + 0.041) * 0.60); } p.needsUpdate = true; s.pack.geometry.userData.flat = true; }
  const plss = lifeSupport(); (rig.top || rig.hips).add(plss);
  const st = { suit: false, helmet: false, up: false, pack: true };
  const show = () => {
    const S = st.suit && st.helmet, H = S;        // aboard, helmet off means suit off: he goes back to his own clothes
    s.suit.visible = S; s.hood.visible = H; s.pack.visible = S && st.pack && st.helmet; plss.visible = s.pack.visible; s.boots.visible = S; s.boots.material = s.suit.material; s.bubble.visible = H; s.gold.visible = H && !st.up; s.bubble.material = st.up ? M.clear : M.bubble; s.bubble.castShadow = false; s.bubble.renderOrder = st.up ? 3 : 0;
    // in the suit only the face is there, and only while the gold visor is up; his own clothes, hands and hair otherwise
    const face = !S || st.up; for (const k in f) f[k].visible = k === 'cloth' || k === 'skin' || k === 'hair' ? !S : face; rig.headJ.position.set(0, S ? -0.012 : 0, S ? 0.05 : 0); };
  show();
  return { set(o) { Object.assign(st, o); show(); }, st, face: F, parts: { ...s, ...f }, joints: C ? (on) => C.joints(on) : null, follow: C ? (dt, t, S, v) => C.follow(dt, t, S, v) : () => {}, cast: C,
    // a colony-issue suit: the same cut, dyed
    dye(torso, limbs) { const m = M.suit.clone(); m.color.set(torso); [s.suit, s.boots].forEach((x) => (x.material = m)); const h = M.suit.clone(); h.color.set(limbs); s.hood.material = s.pack.material = h; show(); } };
}
// a posed, unskinned copy (shop mannequins)
export function bakeSkinned(m) { const g = m.geometry.clone(), v = new THREE.Vector3(), P = g.attributes.position; m.updateMatrixWorld(true); m.skeleton.update(); const n = new THREE.Vector3(), a = new THREE.Vector3(), N = g.attributes.normal, o = P.array.slice();
  for (let i = 0; i < P.count; i++) { v.fromArray(o, i * 3); a.copy(v).addScaledVector(n.fromBufferAttribute(N, i), 0.001); m.applyBoneTransform(i, v); m.applyBoneTransform(i, a); n.subVectors(a, v).normalize(); P.setXYZ(i, v.x, v.y, v.z); N.setXYZ(i, n.x, n.y, n.z); }
  g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); return g.applyMatrix4(m.matrixWorld); }
