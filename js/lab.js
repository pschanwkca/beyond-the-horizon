// Beyond the Horizon · building 07, the RJ-7 laboratory (built and lit by tools/rooms/lab.py), and what lives in it: the pack on its stand,
// the rock that came through the roof, light lying in the dust under the great window, one tube that cannot make up its mind.
import * as THREE from 'three';
import { mulberry, canvasTex, fbm, GLSL_NOISE } from './util.js';
import { safeBump, rockGeo } from './rock.js';
import { createRoom } from './rooms.js';
import { shadowSkin } from './merge.js';
import { createPlayer } from './player.js';

export const LAB = { x0: 200, x1: 236, z: 16, eave: 12.6, ridge: 15.6, hole: 5.6 };
export const inLab = (x, z, m = 0) => x > LAB.x0 + m && x < LAB.x1 - m && Math.abs(z) < LAB.z - m;
export const labCeiling = (x, z) => (Math.hypot(x - 216, z) < LAB.hole ? 400 : LAB.ridge - (LAB.ridge - LAB.eave) * Math.abs(z) / LAB.z - 0.9);
const SHADE = new Set(['paint', 'painto', 'goods', 'steel', 'galv', 'liner', 'linero', 'foil', 'cmu', 'conc', 'wood', 'gprint', 'cloths', 'dark', 'rubber', 'conco']);

// one bare skin for the shadow map from everything solid in a room
export function roomShadow(root, R, names = SHADE) {
  const L = R.parts.filter((o) => names.has(o.geometry.userData.m)); let v = 0, i = 0; for (const o of L) { v += o.geometry.attributes.position.count; i += o.geometry.index.count; }
  const P = new Float32Array(v * 3), I = new Uint32Array(i); let vo = 0, io = 0; for (const o of L) { const p = o.geometry.attributes.position, x = o.geometry.index; P.set(p.array, vo * 3); for (let k = 0; k < x.count; k++) I[io + k] = x.array[k] + vo; vo += p.count; io += x.count; }
  const m = shadowSkin(P, I); m.userData.live = true; root.add(m); return m;
}

export function buildLab(root, renderer, { col, fireSpots, smokeSpots, updaters }) {
  const L = createRoom(renderer, root, 'lab', { sun: true }); if (!L) return null;
  roomShadow(root, L);
  const { x0, x1, z: Z } = LAB, W = (a, b, c, d, e, f) => col(a, b, c, d, e, f);
  W(x0 - 0.3, 0, -Z - 0.3, x0 + 0.3, 13, -5); W(x0 - 0.3, 0, 5, x0 + 0.3, 13, Z + 0.3); W(x0 - 0.3, 7.05, -5, x0 + 0.3, 16, 5); W(x0, 0, -Z - 0.4, x1, 13, -Z); W(x0, 0, Z, x1, 13, Z + 0.4); W(x1 - 0.25, 0, -Z, x1 + 0.25, 14, Z);
  for (let i = 1; i < 6; i++) for (const s of [-1, 1]) W(x0 + i * 6 - 0.25, 0, s * (Z - 0.3) - 0.35, x0 + i * 6 + 0.25, 12, s * (Z - 0.3) + 0.35);
  for (const b of L.solid) col(b[0], b[1], b[2], b[3], b[4], b[5]);
  // from the air: the roof in strips along the ridge, open where the rock came through, and the bridge of the crane
  for (let z = -Z; z < Z; z += 2) { const m = Math.min(Math.abs(z), Math.abs(z + 2)), y = LAB.ridge - (LAB.ridge - LAB.eave) * (m + 1) / Z, h = m < LAB.hole ? Math.sqrt(LAB.hole ** 2 - m * m) : 0; if (h) { W(x0, y - 0.3, z, 216 - h, y + 0.2, z + 2); W(216 + h, y - 0.3, z, x1, y + 0.2, z + 2); } else W(x0, y - 0.3, z, x1, y + 0.2, z + 2); }
  W(224, 9.6, -15, 225.6, 10.5, 15);
  // the roof as the sky sees it: sheet steel in two slopes, streaked, patched, torn open where the rock went in
  { const nx = 72, nz = 60, X0 = x0 - 0.5, X1 = x1 + 0.4, ZW = Z + 0.7, P = [], N = [], T = [], C = [], I = [], hole = (x, z) => { const a = Math.atan2(z, x - 216), d = Math.hypot(x - 216, z); return d < 5.55 + 0.55 * Math.sin(a * 3 + 1) + 0.4 * Math.sin(a * 7 + 2) + 0.3 * Math.sin(a * 13); }, ry = (z) => LAB.ridge - (LAB.ridge - LAB.eave) * Math.abs(z) / Z + 0.17, sl = Math.atan2(LAB.ridge - LAB.eave, Z);
    for (const s of [-1, 1]) { const o = P.length / 3; for (let j = 0; j <= nz / 2; j++) for (let i = 0; i <= nx; i++) { const x = X0 + (X1 - X0) * i / nx, z = s * ZW * j / (nz / 2), q = fbm(x / 9, z / 4, 4) * 0.5 + 0.5, r = fbm(x / 1.7 + 30, z / 23, 3) * 0.5 + 0.5, bay = 0.82 + 0.3 * ((Math.sin(Math.floor(i / 3) * 127.1 + s) * 43758.5) % 1 + 1) % 1, edge = Math.max(0, 1 - Math.abs(Math.hypot(x - 216, z) - 5.8) / 2.2), k = bay * (0.55 + 0.6 * q) * (1 - 0.65 * edge); P.push(x, ry(z), z); N.push(0, Math.cos(sl), s * Math.sin(sl)); T.push(x / 1.1, z / 4.4); C.push(k * (0.62 + 0.30 * r * r), k * (0.58 + 0.10 * r * r), k * (0.55 - 0.04 * r)); }
      for (let j = 0; j < nz / 2; j++) for (let i = 0; i < nx; i++) { const x = X0 + (X1 - X0) * (i + 0.5) / nx, z = s * ZW * (j + 0.5) / (nz / 2); if (hole(x, z)) continue; const a = o + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (s > 0) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const rib = canvasTex(64, 64, (c, w, h) => { const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = Math.cos(x / w * Math.PI * 8) * 0.62, l = Math.hypot(s, 1); im.data.set([127.5 + 127 * s / l, 127.5, 127.5 + 127 / l, 255], (y * w + x) * 4); } c.putImageData(im, 0, 0); }, { srgb: false }); rib.wrapS = rib.wrapT = THREE.RepeatWrapping; rib.anisotropy = 8;
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x8a8580, normalMap: rib, roughness: 0.62, metalness: 0.35, side: THREE.FrontSide })); m.userData.live = true; root.add(m);
    for (const x of [206, 226, 231]) { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.1, 18), new THREE.MeshStandardMaterial({ color: 0x77726c, roughness: 0.6, metalness: 0.4 })), c = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 10, 0, 7, 0, 1.6), v.material); v.position.set(x, LAB.ridge + 0.6, 0); c.position.set(x, LAB.ridge + 1.15, 0); v.userData.live = c.userData.live = true; root.add(v, c); } }

  // ---------- the pack, in the clamps: the very one he will wear ----------
  const rocketProp = new THREE.Group(); rocketProp.position.set(216, 1.36, -0.13); root.add(rocketProp);
  { const tmp = new THREE.Scene(), pl = createPlayer(tmp, { noShadow: true }); pl.setSuit(true); pl.setRocket(true); const src = pl.rocket; src.updateMatrixWorld(true); const inv = src.matrixWorld.clone().invert();
    src.traverse((o) => { if (!o.isMesh || o.material.isShaderMaterial) return; const m = new THREE.Mesh(o.geometry, o.material); m.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); m.castShadow = true; rocketProp.add(m); });
    rocketProp.rotation.y = Math.PI; rocketProp.scale.setScalar(1.25); }

  // ---------- the rock ----------
  const lavaT = canvasTex(512, 512, (g, w, h) => { const r = mulberry(17), img = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 14 + 16 * (fbm(x / 40, y / 40, 4) * 0.5 + 0.5), i = (y * w + x) * 4; img.data[i] = v * 1.2; img.data[i + 1] = v * 0.8; img.data[i + 2] = v * 0.6; img.data[i + 3] = 255; } g.putImageData(img, 0, 0); g.lineCap = g.lineJoin = 'round';
    const crack = (x, y, a, n, wd, d) => { g.beginPath(); g.moveTo(x, y); for (let k = 0; k < n; k++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * 7; y += Math.sin(a) * 7; g.lineTo(x, y); if (d < 2 && r() < 0.12) crack(x, y, a + (r() < 0.5 ? 1 : -1) * (0.6 + r()), n * 0.5 | 0, wd * 0.6, d + 1); } g.lineWidth = wd; g.stroke(); }; g.shadowColor = '#ff5a08'; g.shadowBlur = 10; g.strokeStyle = '#ff7a1c'; for (let i = 0; i < 9; i++) crack(r() * w, r() * h, r() * 6.28, 18 + r() * 20, 1.6 + r() * 1.4, 0); }, { repeat: true });
  const rockM = new THREE.MeshStandardMaterial({ color: 0x1c1715, roughness: 0.92, emissive: 0xffffff, emissiveMap: lavaT, emissiveIntensity: 1.6, bumpMap: lavaT, bumpScale: 2 }); rockM.onBeforeCompile = safeBump;
  const met = new THREE.Mesh(rockGeo(222, { detail: 3, flat: 0.25, sharp: 0.8 }), rockM); met.scale.set(2.0, 1.5, 1.8); met.position.set(226.2, 0.38, 9); met.rotation.set(0.3, 0.8, 0.1); met.castShadow = true; met.userData.live = true; root.add(met);
  fireSpots.push([new THREE.Vector3(226.2, 0.9, 9), 1.9]); smokeSpots.push([new THREE.Vector3(226.2, 2.2, 9), 1.4, 5]);

  // ---------- light for people (the room itself needs none): fire, lamps, the ring under the stand ----------
  const glow = new THREE.PointLight(0xff5a10, 46, 15, 2); glow.position.set(226, 1.8, 8.6); root.add(glow);
  const bays = [[209, 7.6, -8.5, 46], [208, 7.6, 7.5, 40], [221.5, 7.6, -8.5, 46]].map(([x, y, z, k]) => { const l = new THREE.PointLight(0xffe8cc, k, 17, 2); l.position.set(x, y, z); root.add(l); return l; });
  const ring = new THREE.PointLight(0x7ec4ff, 7, 6, 2); ring.position.set(216, 0.5, 0.9); root.add(ring); void bays;

  // ---------- dust in the window light: the slanting prism behind the panes, walked through a few steps ----------
  const T12 = Math.tan(12 * Math.PI / 180), rayM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uK: { value: 1 } },
    vertexShader: 'varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
    fragmentShader: `${GLSL_NOISE} varying vec3 vW; uniform float uT, uK; const float TG = ${T12.toFixed(5)};
      // panes that are gone let the light in whole; the rest are dirty
      float pane(vec2 q){ vec2 c = vec2((q.x + 7.0) / 1.4, (q.y - 3.4) / 1.3333), f = fract(c), e = min(f, 1.0 - f); if (c.x < 0.0 || c.x > 10.0 || c.y < 0.0 || c.y > 6.0) return 0.0; return smoothstep(0.0, 0.22, min(e.x, e.y)) * (0.55 + 0.45 * step(0.42, h13(vec3(floor(c), 3.0)))); }
      void main(){ vec3 ro = cameraPosition, rd = normalize(vW - ro);
        // in the sheared frame (height measured along the light) the lit air is a box
        vec3 o = vec3(ro.x, ro.y + (236.0 - ro.x) * TG, ro.z), d = vec3(rd.x, rd.y - rd.x * TG, rd.z), b0 = vec3(200.3, 3.4, -7.0), b1 = vec3(235.9, 11.4, 7.0), a = (b0 - o) / d, b = (b1 - o) / d, mn = min(a, b), mx = max(a, b);
        float t0 = max(max(mn.x, max(mn.y, mn.z)), 0.0), t1 = min(mx.x, min(mx.y, mx.z)); float tf = (0.03 - ro.y) / rd.y; if (tf > 0.0) t1 = min(t1, tf); t1 = min(t1, length(vW - ro)); if (t1 <= t0) discard;
        float s = 0.0, st = (t1 - t0) / 13.0, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); for (int i = 0; i < 13; i++) { float t = t0 + st * (float(i) + j); vec3 p = ro + rd * t; vec2 q = vec2(p.z, p.y + (236.0 - p.x) * TG); s += pane(q) * (0.70 + 0.6 * fbm3(vec3(p.x * 0.22 - uT * 0.05, p.y * 0.35 + uT * 0.03, p.z * 0.3))); }
        float mu = max(-rd.x * -${Math.cos(12 * Math.PI / 180).toFixed(4)} + rd.y * ${Math.sin(12 * Math.PI / 180).toFixed(4)}, 0.0); s *= st * (0.0055 + 0.034 * pow(mu, 5.0)); gl_FragColor = vec4(vec3(1.0, 0.60, 0.33) * s * uK, 1.0); }` });
  const vol = new THREE.Mesh(new THREE.BoxGeometry(35.4, 12.4, 14.2), rayM); vol.position.set(218.1, 6.2, 0); vol.renderOrder = 5; vol.userData.live = true; root.add(vol);
  const holeM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vU; varying vec3 vN, vV; void main(){ vU = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec2 vU; varying vec3 vN, vV; void main(){ float e = pow(abs(dot(vN, vV)), 1.6); gl_FragColor = vec4(vec3(0.80, 0.70, 0.66) * 0.030 * e * smoothstep(0.0, 0.5, vU.y), 1.0); }' });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 6.2, 14, 32, 1, true), holeM); shaft.position.set(216, 7, 0); shaft.renderOrder = 5; shaft.userData.live = true; root.add(shaft);
  // motes: bright only where the light goes
  const N = 420, mp = new Float32Array(N * 3), R = mulberry(9); for (let i = 0; i < N; i++) mp.set([201 + R() * 34, 0.2 + R() * 9, -7 + R() * 14], i * 3); const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const moteM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: rayM.uniforms.uT }, vertexShader: `uniform float uT; varying float vA; void main(){ vec3 p = position + vec3(sin(uT * 0.13 + position.z * 3.0) * 0.8 - uT * 0.02, sin(uT * 0.09 + position.x) * 0.5, cos(uT * 0.11 + position.x * 2.0) * 0.7); float h = p.y + (236.0 - p.x) * ${T12.toFixed(5)}; vA = step(3.4, h) * step(h, 11.4) * step(abs(p.z), 7.0) * (0.4 + 0.6 * fract(position.x * 7.31)); vec4 mv = viewMatrix * vec4(p, 1.0); gl_PointSize = clamp(16.0 / -mv.z, 1.0, 5.0); vA *= smoothstep(0.4, 1.6, -mv.z) * smoothstep(26.0, 8.0, -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.72, 0.45) * vA * 0.7 * smoothstep(0.5, 0.0, r), 1.0); }' });
  const motes = new THREE.Points(mg, moteM); motes.frustumCulled = false; motes.renderOrder = 6; motes.userData.live = true; root.add(motes);

  updaters.push((dt, t) => {
    const f = 0.80 + 0.13 * Math.sin(t * 7.1) + 0.09 * Math.sin(t * 13.3 + 1) + 0.05 * Math.sin(t * 29.7); L.dim.y = f; glow.intensity = 46 * f; rockM.emissiveIntensity = 1.4 + 0.35 * Math.sin(t * 2.1);
    L.dim.z = Math.sin(t * 17.3) * Math.sin(t * 5.1) > 0.35 ? 0.06 : Math.sin(t * 47) > 0.9 ? 0.5 : 1; rayM.uniforms.uT.value = t; ring.intensity = 6 + Math.sin(t * 2.2);
  });
  return { rocketProp, room: L, near: (x, z) => { const on = x > 150 && x < 262 && Math.abs(z) < 60; vol.visible = shaft.visible = motes.visible = on; } };
}
