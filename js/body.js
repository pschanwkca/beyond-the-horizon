// Beyond the Horizon · bodies. The suit is NASA's own Z2 scan-quality model; the people are built from MakeHuman's
// anatomy (both free to use, see CREDITS.md). Both are skinned to the joints player.js already animates, so every pose
// in the game drives them. tools/build_bodies.py makes the packs.
import * as THREE from 'three';
import { lifeSupport } from './plss.js';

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
// hair: the scalp repeated outward; each copy keeps fewer, thinner strands
function hairShells(g, N) {
  const n = g.attributes.position.count, out = new THREE.BufferGeometry(), S = new Float32Array(n * N), ix = new Uint32Array(g.index.count * N);
  for (const [k, a] of Object.entries(g.attributes)) { const A = new a.array.constructor(a.array.length * N); for (let i = 0; i < N; i++) A.set(a.array, a.array.length * i); out.setAttribute(k, new THREE.BufferAttribute(A, a.itemSize, a.normalized)); }
  for (let i = 0; i < N; i++) { S.fill((i + 1) / N, n * i, n * (i + 1)); for (let j = 0; j < g.index.count; j++) ix[g.index.count * i + j] = g.index.array[j] + n * i; }
  out.setAttribute('aS', new THREE.BufferAttribute(S, 1)); out.setIndex(new THREE.BufferAttribute(ix, 1)); out.userData = g.userData; return out;
}
export async function loadBodies() {
  if (packs) return packs;
  const tl = new THREE.TextureLoader(), tx = (f, srgb) => tl.loadAsync(url('tex/' + f)).then((t) => { t.flipY = false; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });
  const [a, b, sc, sn, sr, vc, vn, lc, ln, eye] = await Promise.all([pack('suit.bin'), pack('people.bin'), tx('suit_c.jpg', 1), tx('suit_n.jpg'), tx('suit_r.jpg'), tx('vega_c.jpg', 1), tx('vega_n.jpg'), tx('lyra_c.jpg', 1), tx('lyra_n.jpg'), tx('eye.jpg', 1)]);
  for (const w of ['vega', 'lyra']) b[w + '_hair'] = hairShells(b[w + '_hair'], 18);
  T = { sc, sn, sr, vega: [vc, vn], lyra: [lc, ln], eye, cloth: fabric(), denim: fabric(true) };
  return (packs = { ...a, ...b });
}
// woven cloth, tiled: a normal map with thread, slubs and small creases
function fabric(twill) {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), h = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = twill ? Math.sin((i + j) * Math.PI / 4) * 0.7 + Math.sin(i * Math.PI) * 0.2 + Math.random() * 0.5 : Math.sin(i * Math.PI / 2) * Math.sin(j * Math.PI / 2) + Math.random() * 0.6;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const g = (a, b) => h[((b + n) % n) * n + (a + n) % n], dx = g(i + 1, j) - g(i - 1, j), dy = g(i, j + 1) - g(i, j - 1), l = Math.hypot(dx * 0.5, dy * 0.5, 1); im.data.set([127.5 - dx * 0.5 / l * 127, 127.5 + dy * 0.5 / l * 127, 127.5 + 127 / l, 255], (j * n + i) * 4); }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 26); t.anisotropy = 4; return t;
}
const NOISE = `float hh(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float hv(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y), mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
const at = (m, fn) => { m.onBeforeCompile = fn; m.customProgramCacheKey = () => fn.toString().length + ':' + m.name; return m; };

// skin lets light in: shadows go red at the edge instead of straight to black
function skinMat(map, normalMap) {
  const m = new THREE.MeshPhysicalMaterial({ map, normalMap, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.52, specularIntensity: 0.55, sheen: 0.25, sheenRoughness: 0.5, sheenColor: new THREE.Color(0.55, 0.22, 0.14) }); m.name = 'skin';
  return at(m, (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    { vec3 dl = reflectedLight.directDiffuse; float l = dot(dl, vec3(0.333)); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(0.10, 0.022, 0.012) * smoothstep(0.25, 0.0, l) * dot(irradiance, vec3(0.333)); }`); });
}
const hairMat = () => { const m = new THREE.MeshStandardMaterial({ color: 0x1b130e, roughness: 0.55, side: THREE.DoubleSide }); m.name = 'hair';
  return at(m, (s) => {
    s.vertexShader = 'attribute float aS, aLen; varying float vS, vL; varying vec3 vH;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vS = aS; vL = aLen; vH = position; transformed += normal * (aLen * aS * 0.024) + vec3(position.x * 0.10, -0.012 * aS, -0.010 * aS) * aS * aLen;`);
    s.fragmentShader = NOISE + 'varying float vS, vL; varying vec3 vH;\n' + s.fragmentShader.replace('#include <map_fragment>', `
      vec3 q = vH + vec3(vH.x * 0.10, -0.012 * vS, -0.010 * vS) * -vS * vL; vec3 cell = q * vec3(900.0, 900.0, 430.0);
      float strand = hv(cell) * 0.65 + hv(cell * 0.31) * 0.35, clump = hv(q * 95.0);
      if (vL < 0.04 || strand + clump * 0.28 < 0.34 + vS * 0.50) discard;
      diffuseColor.rgb *= (0.35 + 0.95 * vS) * (0.7 + 0.6 * hv(cell * 0.5 + 7.0));`); }); };

let shared = null;
function mats() {
  if (shared) return shared;
  const suit = new THREE.MeshStandardMaterial({ map: T.sc, normalMap: T.sn, normalScale: new THREE.Vector2(1, 1), roughnessMap: T.sr, metalnessMap: T.sr, roughness: 1, metalness: 1, side: THREE.DoubleSide });
  const bubble = new THREE.MeshPhysicalMaterial({ color: 0x06080a, roughness: 0.06, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03 });
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xb98a45, roughness: 0.07, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.02, side: THREE.DoubleSide });
  const clear = new THREE.MeshPhysicalMaterial({ color: 0xdfeaf0, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.13, depthWrite: false, envMapIntensity: 1.6 });
  const coat = new THREE.MeshPhysicalMaterial({ color: 0x4a3c2c, roughness: 0.86, normalMap: T.cloth, normalScale: new THREE.Vector2(0.55, 0.55), side: THREE.DoubleSide, sheen: 0.3, sheenRoughness: 0.7, sheenColor: new THREE.Color(0x8a7458) });
  const shirt = new THREE.MeshStandardMaterial({ color: 0x8d8a84, roughness: 0.92, normalMap: T.cloth, side: THREE.DoubleSide });
  const jeans = new THREE.MeshStandardMaterial({ color: 0x27303d, roughness: 0.9, normalMap: T.denim, normalScale: new THREE.Vector2(0.7, 0.7), side: THREE.DoubleSide });
  // wear, grime and folds of shade: large soft variation so no garment is one flat colour
  for (const [m, k, dirt] of [[coat, 1.0, '0.30, 0.25, 0.20'], [shirt, 0.6, '0.35, 0.3, 0.26'], [jeans, 1.2, '0.32, 0.30, 0.28']]) { m.name = 'cloth' + k; at(m, (s) => {
    s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = position;');
    s.fragmentShader = NOISE + 'varying vec3 vO;\n' + s.fragmentShader.replace('#include <map_fragment>', `float w1 = hv(vO * 9.0), w2 = hv(vO * 38.0), w3 = hv(vO * 170.0); diffuseColor.rgb *= 0.62 + 0.5 * w1 + 0.22 * w2 + 0.1 * w3;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${dirt}) * 0.22, smoothstep(0.62, 0.95, w1 * 0.7 + w2 * 0.45) * 0.45 * ${k.toFixed(1)});`); }); }
  const leather = new THREE.MeshStandardMaterial({ map: T.sc, normalMap: T.sn, color: 0x7a5236, roughness: 0.55 });
  const eye = new THREE.MeshPhysicalMaterial({ map: T.eye, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02 });
  const P = {}; for (const w of ['vega', 'lyra']) P[w] = { skin: skinMat(...T[w]), hair: hairMat() };
  P.lyra.hair.color.set(0x20150f);
  const hand = new THREE.MeshPhysicalMaterial({ color: 0xb98a70, roughness: 0.6, normalMap: T.cloth, normalScale: new THREE.Vector2(0.12, 0.12) });
  return (shared = { suit, bubble, gold, clear, coat, shirt, jeans, leather, eye, hand, P });
}

// put a body on a rig. `who` is whose face it is; returns switches the player code uses
export function dress(rig, who = 'vega') {
  if (!packs) return null;
  const M = mats(), root = rig.body, bones = [rig.hips, rig.headJ, rig.armL.up, rig.armL.fo, rig.armL.hand, rig.armR.up, rig.armR.fo, rig.armR.hand, rig.legL.th, rig.legL.sh, rig.legL.an, rig.legR.th, rig.legR.sh, rig.legR.an], sk = {};
  const add = (name, mat, order = 0) => { const g = packs[name]; if (!g) return null; const key = g.userData.bind; if (!sk[key]) sk[key] = null;
    const m = new THREE.SkinnedMesh(g, mat); let S = skels.get(key); if (!S) { S = new THREE.Skeleton(bones, key); skels.set(key, S); } m.bind(S, ID); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.renderOrder = order; root.add(m); return m; };
  const skels = new Map(), ID = new THREE.Matrix4();
  const s = { suit: add('suit', M.suit), hood: add('hood', M.suit), pack: add('pack', M.suit), boots: add('boots', M.suit), gold: add('gold', M.gold), bubble: add('bubble', M.bubble) };
  const f = { head: add(who + '_head', M.P[who].skin), hair: add(who + '_hair', M.P[who].hair), eyes: add(who + '_eyes', M.eye) }; f.hair.castShadow = false; f.eyes.castShadow = false;
  const c = { coat: add('vega_coat', M.coat), shirt: add('vega_shirt', M.shirt), jeans: add('vega_jeans', M.jeans), hands: add('vega_hands', M.hand) };
  // the soft hatch cover stays as the collar of a hard pack: pressed flat, so the shell can sit over it
  if (s.pack && !s.pack.geometry.userData.flat) { const p = s.pack.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z < -0.041) p.setZ(i, -0.041 + (z + 0.041) * 0.60); } p.needsUpdate = true; s.pack.geometry.userData.flat = true; }
  const plss = lifeSupport(); rig.hips.add(plss);
  const st = { suit: false, helmet: false, up: false, pack: true };
  const show = () => {
    const S = st.suit && st.helmet, H = S;        // aboard, helmet off means suit off: he goes back to his own clothes
    s.suit.visible = S; s.hood.visible = H; s.pack.visible = S && st.pack && st.helmet; plss.visible = s.pack.visible; s.boots.visible = true; s.boots.material = S ? (s.suit.material) : M.leather; s.bubble.visible = H; s.gold.visible = H && !st.up; s.bubble.material = st.up ? M.clear : M.bubble; s.bubble.castShadow = false; s.bubble.renderOrder = st.up ? 3 : 0;
    const F = !S || !H || st.up; f.head.visible = f.hair.visible = f.eyes.visible = F; rig.headJ.position.set(0, S ? -0.012 : 0, S ? 0.05 : 0);
    for (const k in c) c[k].visible = !S; };
  show();
  return { set(o) { Object.assign(st, o); show(); }, st, parts: { ...s, ...f, ...c },
    // a colony-issue suit: the same cut, dyed
    dye(torso, limbs) { const m = M.suit.clone(); m.color.set(torso); [s.suit, s.boots].forEach((x) => (x.material = m)); const h = M.suit.clone(); h.color.set(limbs); s.hood.material = s.pack.material = h; show(); } };
}
// a posed, unskinned copy (shop mannequins)
export function bakeSkinned(m) { const g = m.geometry.clone(), v = new THREE.Vector3(), P = g.attributes.position; m.updateMatrixWorld(true); m.skeleton.update(); const n = new THREE.Vector3(), a = new THREE.Vector3(), N = g.attributes.normal, o = P.array.slice();
  for (let i = 0; i < P.count; i++) { v.fromArray(o, i * 3); a.copy(v).addScaledVector(n.fromBufferAttribute(N, i), 0.001); m.applyBoneTransform(i, v); m.applyBoneTransform(i, a); n.subVectors(a, v).normalize(); P.setXYZ(i, v.x, v.y, v.z); N.setXYZ(i, n.x, n.y, n.z); }
  g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); return g.applyMatrix4(m.matrixWorld); }
