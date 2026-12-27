// Beyond the Horizon · the two people. Skin, hair and cloth are photographs, the faces have thirty shapes (Microsoft Rocketbox avatars, MIT; tools/cast.py),
// and all of it hangs on the joints the game already moves: hips, chest, head, arms and legs, with small ones that follow them (back, neck, collar bones,
// fingers, toes, eyes).
import * as THREE from 'three';
import { skin as skinLook, cloth as clothLook, soil } from './look.js';
import { mouthOf } from './speech.js';

const at = (f) => new URL('../' + f, import.meta.url).href, TL = new THREE.TextureLoader(), G = (n, p) => { const g = new THREE.Group(); g.name = n; p && p.add(g); return g; };
// clothes on a phone: half the size, a quarter of the memory
const PHONE = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches, half = (im) => { const c = document.createElement('canvas'); c.width = im.width >> 1; c.height = im.height >> 1; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c; };
const tx = (f, srgb) => TL.loadAsync(at('tex/cast/' + f + '.webp')).then((t) => { if (PHONE && /body_c/.test(f)) t.image = half(t.image); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });
let CAST = null, wait = null;

// the back: three short bends between the hips and a chest that carries the arms and the head. `top` has the coordinates of the hips, so whatever hung there still fits
export function backbone(hips, S = [0.085, 0.22, 0.365]) {
  const sp1 = G('spine1', hips), sp2 = G('spine2', sp1), sp3 = G('spine3', sp2), top = G('chest', sp3); sp1.position.set(0, S[0], -0.01); sp2.position.set(0, S[1] - S[0], -0.01); sp3.position.set(0, S[2] - S[1], 0); top.position.set(0, -S[2], 0.02); const I = new THREE.Quaternion();
  return { sp1, sp2, sp3, top, chest: new THREE.Quaternion(), bend(q) { this.chest.copy(q); sp1.quaternion.copy(I).slerp(q, 0.30); sp2.quaternion.copy(I).slerp(q, 0.35); sp3.quaternion.copy(sp2.quaternion); } };
}

async function one(who) {
  const [raw, hc, hn, bc, bn, cards] = await Promise.all([fetch(at(`mdl/${who}.bin`)).then((r) => { if (!r.ok) throw new Error(who + ' ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); }), tx(who + '_head_c', 1), tx(who + '_head_n'), tx(who + '_body_c', 1), tx(who + '_body_n'), tx(who + '_hair_c', 1)]);
  const n = new DataView(raw).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n))), o = 4 + n, geo = {};
  for (const [k, e] of Object.entries(H.part)) {
    const g = new THREE.BufferGeometry(), q = new Uint16Array(raw, o + e.p, e.n * 3), nn = new Int8Array(raw, o + e.nr, e.n * 3), P = new Float32Array(e.n * 3), N = new Int8Array(e.n * 4), s = e.sc / 65535; for (let i = 0; i < e.n; i++) for (let c = 0; c < 3; c++) { P[i * 3 + c] = e.lo[c] + q[i * 3 + c] * s; N[i * 4 + c] = nn[i * 3 + c]; }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(raw, o + e.uv, e.n * 2), 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(raw, o + e.j, e.n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(raw, o + e.w, e.n * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(raw, o + e.ix, e.i), 1));
    if (e.m) { g.morphTargetsRelative = true; g.morphAttributes.position = Object.entries(e.m).map(([name, [c, a, b, mx]]) => { const D = new Float32Array(e.n * 3), ix = new Uint16Array(raw, o + a, c), d = new Int8Array(raw, o + b, c * 3); for (let i = 0; i < c; i++) for (let x = 0; x < 3; x++) D[ix[i] * 3 + x] = d[i * 3 + x] / 127 * mx; const A = new THREE.BufferAttribute(D, 3); A.name = name; return A; }); }
    geo[k] = g;
  }
  return { who, H, geo, tex: { hc, hn, bc, bn, cards }, bind: H.bind.map((m) => new THREE.Matrix4().fromArray(m)) };
}
export function loadCast() { return wait || (wait = Promise.all([one('vega'), one('lyra')]).then(([vega, lyra]) => (CAST = { vega, lyra })).catch((e) => { console.warn('cast', e); return null; })); }
export const cast = (who) => CAST && CAST[who];

// ---- surfaces ----
const LUM = 'dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114))';
// the second picture holds the slope in red and green and the roughness in blue
const packed = (m, id, more) => { m.name = id; m.onBeforeCompile = (s) => { const f = (t, c) => { s.fragmentShader = s.fragmentShader.replace(`#include <${t}>`, `#include <${t}>\n${c}`); };
  f('roughnessmap_fragment', 'vec4 cN = texture2D(normalMap, vNormalMapUv); roughnessFactor = roughness * cN.b;'); f('normal_fragment_maps', '{ vec3 q = vec3(cN.rg * 2.0 - 1.0, 0.0); q.xy *= normalScale; q.z = sqrt(max(1.0 - dot(q.xy, q.xy), 0.05)); normal = normalize(tbn * q); }'); more && more(s, f); }; m.customProgramCacheKey = () => 'cast ' + id; return m; };
// a strand shines along a line across itself, twice: once off its surface, once, deeper and coloured, from inside
const HAIR = `{ vec3 V = normalize(vViewPosition), U = normalize((viewMatrix * vec4(0.0, 1.0, 0.12, 0.0)).xyz), T = normalize(U - normal * dot(U, normal) + 1e-4); float hs = 0.0; vec3 hc = vec3(0.0);
    #if NUM_DIR_LIGHTS > 0
      for (int i = 0; i < NUM_DIR_LIGHTS; i++) { vec3 L = directionalLights[i].direction, h = normalize(L + V); float t = dot(T, h) + 0.06, s = sqrt(max(1.0 - t * t, 0.0)), t2 = t - 0.16, s2 = sqrt(max(1.0 - t2 * t2, 0.0)), n = saturate(dot(normal, L)); hc += directionalLights[i].color * n * (pow(s, 140.0) * vec3(0.020) + pow(s2, 28.0) * (diffuseColor.rgb * 0.35 + vec3(0.0035))); }
    #endif
    reflectedLight.directSpecular = mix(reflectedLight.directSpecular, reflectedLight.directSpecular * 0.12 + hc, cH); reflectedLight.indirectSpecular *= 1.0 - 0.72 * cH; float hl = dot(reflectedLight.directDiffuse, vec3(0.25, 0.5, 0.25)); reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, hl * vec3(1.06, 1.0, 0.94), cH); }`;
let shared = null;
function mats(C) {
  if (C.mat) return C.mat; const { hc, hn, bc, bn, cards } = C.tex, V2 = (x) => new THREE.Vector2(x, x);
  // the head: skin, and the hair that lies on it (how much of each is in the alpha of the picture)
  const head = packed(new THREE.MeshPhysicalMaterial({ map: hc, normalMap: hn, normalScale: V2(1), roughness: 1, side: THREE.FrontSide }), 'head', (s, f) => { f('map_fragment', 'float cH = clamp((1.0 - diffuseColor.a) * 2.0, 0.0, 1.0); diffuseColor.a = 1.0;'); f('lights_physical_fragment', 'material.sheenColor *= 1.0 - cH;'); f('lights_fragment_end', HAIR); }); skinLook(head, { pores: 0.55, blood: 0.5, soft: 0.9, oil: 0.3 });
  const eyes = packed(new THREE.MeshPhysicalMaterial({ map: hc, normalMap: hn, normalScale: V2(0), roughness: 1, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.7 }), 'eyes', (s, f) => {
    // the lids keep the light off the upper part of the ball, and the corners are always dark
    const e = C.H.kin.find((k) => k[0] === 'eyeL')[2], hj = C.H.fit.neck, c = [e[12] + 0, 0.95 + hj[1] + e[13], hj[2] + e[14]].map((v) => v.toFixed(5)); s.vertexShader = 'varying vec3 cE;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n cE = (position - vec3(position.x < 0.0 ? -${c[0]} : ${c[0]}, ${c[1]}, ${c[2]})) / 0.0125;`); s.fragmentShader = 'varying vec3 cE;\n' + s.fragmentShader;
    f('map_fragment', 'float eo = smoothstep(1.05, 0.10, cE.y) * smoothstep(1.55, 0.75, abs(cE.x)); diffuseColor.rgb *= (0.28 + 0.72 * eo) * 0.92; diffuseColor.a = 1.0;'); f('lights_fragment_end', 'reflectedLight.indirectDiffuse *= 0.55 + 0.45 * eo; reflectedLight.indirectSpecular *= 0.25 + 0.75 * eo;'); });
  const card = (id, o) => { const m = new THREE.MeshStandardMaterial({ map: cards, roughness: 0.62, side: THREE.DoubleSide, envMapIntensity: 0.5, ...o }); m.name = id; m.alphaToCoverage = true; m.forceSinglePass = true;
    m.onBeforeCompile = (s) => { const f = (t, c) => { s.fragmentShader = s.fragmentShader.replace(`#include <${t}>`, `#include <${t}>\n${c}`); }; f('map_fragment', 'float cH = 1.0, cA = diffuseColor.a; { float w = max(fwidth(cA), 0.02); cA = clamp((cA - 0.34) / w + 0.5, 0.0, 1.0); } if (cA < 0.04) discard;'); f('lights_fragment_end', HAIR); f('opaque_fragment', 'gl_FragColor.a = cA;'); }; m.customProgramCacheKey = () => 'cast ' + id; return m; };
  const hair = card('hair', {}), lash = card('lash', { color: 0x0a0807, roughness: 0.9 });
  const skin = skinLook(packed(new THREE.MeshPhysicalMaterial({ map: bc, normalMap: bn, roughness: 1 }), 'skin'), { pores: 0.6, blood: 0.7, soft: 0.8, oil: 0 });
  const cloth = packed(new THREE.MeshPhysicalMaterial({ map: bc, normalMap: bn, normalScale: V2(1.1), roughness: 1, sheen: 0.25, sheenRoughness: 0.7, sheenColor: new THREE.Color(0x6a6052), side: THREE.DoubleSide }), 'cloth'); clothLook(cloth, { fold: 0.12, thread: 0, fuzz: 0.7, wear: 0.35 }); cloth.roughness = 1;
  if (C.who === 'vega') { soil(cloth, { from: 0.03, to: 0.58, color: 0x665a4e, much: 0.8, spots: [[0.12, 0.50, 0.07, 0.11, 0.9], [-0.12, 0.50, 0.07, 0.11, 0.7]] }); }
  return (C.mat = { head, eyes, hair, lash, skin, cloth });
}

// hang a person on a rig. rig: hips, top, sp1, sp2, headJ, armL/armR { up, fo, hand }, legL/legR { th, sh, an }
export function hang(rig, who) {
  const C = cast(who); if (!C) return null; const M = mats(C), A = rig.armL, B = rig.armR, L = rig.legL, R = rig.legR, J = { hips: rig.hips, top: rig.top, sp1: rig.sp1, sp2: rig.sp2, headJ: rig.headJ, upL: A.up, foL: A.fo, handL: A.hand, upR: B.up, foR: B.fo, handR: B.hand, thL: L.th, shL: L.sh, anL: L.an, thR: R.th, shR: R.sh, anR: R.an }, rest = {};
  for (const [n, p, m] of C.H.kin) { if (J[n]) continue; const g = G(n, J[p]), s = new THREE.Vector3(); new THREE.Matrix4().fromArray(m).decompose(g.position, g.quaternion, s); J[n] = g; rest[n] = g.quaternion.clone(); }
  const S = new THREE.Skeleton(C.H.order.map((n) => J[n]), C.bind), I4 = new THREE.Matrix4(), part = {};
  for (const k in C.geo) { const m = new THREE.SkinnedMesh(C.geo[k], M[k]); m.name = who + '_' + k; m.bind(S, I4); m.frustumCulled = false; if (['eyes', 'lash', 'hair'].includes(k)) Object.defineProperty(m, 'castShadow', { get: () => false, set() {} }); else m.castShadow = true;      // a card of hairs would throw the shadow of the card
    m.receiveShadow = true; rig.body.add(m); part[k] = m; }
  // ---- the small joints ----
  const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), I = new THREE.Quaternion(), D = part.head.morphTargetDictionary = {}, DL = {}; C.geo.head.morphAttributes.position.forEach((a, i) => (D[a.name] = i)); if (part.lash) C.geo.lash.morphAttributes.position.forEach((a, i) => (DL[a.name] = i)); part.head.updateMorphTargets(); part.lash && part.lash.updateMorphTargets(); Object.assign(part.head, { morphTargetDictionary: D }); const hi = part.head.morphTargetInfluences, li = part.lash && part.lash.morphTargetInfluences;
  const set = (k, w) => { if (D[k] !== undefined) hi[D[k]] = w; if (li && DL[k] !== undefined) li[DL[k]] = w; }, mood = {}, FEEL = ['squint', 'wide', 'browDown', 'browIn', 'browOut', 'cheek', 'sneer', 'smile', 'frown', 'press', 'pucker', 'shrug'];
  const hand = { L: [0, 0, 0, 0, 0], R: [0, 0, 0, 0, 0] }, F5 = [0, 1, 2, 3, 4]; const NONE = {}; let still = Math.random() * 60, breath = 0;
  const api = { part, fit: C.H.fit, J, mood: {}, visemes: null,
    // after the big joints have been set: neck and collar bones share the turn of the head and the lift of the arms, fingers close, toes bend, the face lives
    // st: { grip: [left, right] 0..1, toe: [left, right] radians, mood: { browIn: 0.5, … } }; F: lids shut, jaw, glance sideways, glance up
    follow(dt, t, st, F) {
      J.neckM.quaternion.copy(I).slerp(rig.neck.quaternion, 0.45);
      for (const [a, c, s] of [[A, 'L', 1], [B, 'R', -1]]) { v.set(0, -1, 0).applyQuaternion(a.sh.quaternion); const up = Math.max(0, Math.asin(Math.max(-1, Math.min(1, v.y))) + 1.15) * 0.22, fw = v.z * 0.16; J['clav' + c].quaternion.setFromEuler(e.set(0, -s * fw, s * up));
        const g = st.grip ? st.grip[s > 0 ? 0 : 1] : 0; for (const f of F5) { const w = 0.10 + 0.05 * Math.sin(t * 0.31 + f * 1.3 + s * 2 + still) + g * 0.95; hand[c][f] += (w - hand[c][f]) * (1 - Math.exp(-9 * dt)); const h = hand[c][f]; for (let j = 0; j < 3; j++) { const n = `f${c}${f}${j}`; J[n].quaternion.copy(rest[n]).multiply(q.setFromEuler(e.set((f ? [0.85, 1.25, 0.8] : [0.25, 0.45, 0.6])[j] * h, 0, 0))); } } }
      if (st.toe) { J.toeL.quaternion.setFromEuler(e.set(-st.toe[0], 0, 0)); J.toeR.quaternion.setFromEuler(e.set(-st.toe[1], 0, 0)); }
      if (!F || !part.head.visible) return;
      const b = Math.min(1, Math.max(0, (F.x + 0.14) / 1.14)); set('blinkL', b); set('blinkR', Math.min(1, b * 1.02)); J.eyeL.quaternion.setFromEuler(e.set(-F.w, F.z + 0.012, 0, 'YXZ')); J.eyeR.quaternion.setFromEuler(e.set(-F.w, F.z - 0.012, 0, 'YXZ')); set('lidUp', Math.max(0, F.w) * 2.6 * (1 - b)); set('lidDown', Math.max(0, -F.w) * 2.6 * (1 - b));
      const k = 1 - Math.exp(-3.5 * dt), hurt = st.hurtT > 0 || (st.hp ?? 100) < 45, S0 = st.mood || (hurt ? { squint: 0.45, sneer: 0.35, browDown: 0.6, frown: 0.2 } : st.speed > 4 ? { squint: 0.2, browDown: 0.25 } : NONE); for (const n of FEEL) { mood[n] = (mood[n] || 0) + ((S0[n] || 0) - (mood[n] || 0)) * k; set(n, Math.max(0, mood[n] + (n === 'browIn' ? 0.04 * Math.sin(t * 0.7 + still) : 0))); }
      breath += ((st.speed > 3.4 ? 0.16 + 0.07 * Math.sin(t * 5.2) : 0) - breath) * (1 - Math.exp(-2.5 * dt)); const W = mouthOf(who, t, dt, Math.max(F.y, breath / 0.7), st); for (const n in W) set(n, W[n]);
    },
    // clothes or suit: which joints the arms and the neck hang from
    joints(suit) { const f = C.H.fit; for (const a of [A, B]) { a.off.rotation.z = a.side * (suit ? 0.16 : 0.05); suit ? a.off.position.set(a.side * 0.235, 0.53, 0.02) : a.off.position.set(a.side * f.sh[0], f.sh[1], f.sh[2]); a.el.position.y = suit ? -0.30 : -f.up; a.hand.position.y = suit ? -0.30 : -f.fo; } suit ? rig.neck.position.set(0, 0.66, 0) : rig.neck.position.set(0, f.neck[1], f.neck[2]); },
  };
  return api;
}
