// Beyond the Horizon · NASA's east-coast launch site: building 07 (js/lab.js), the yard round it and the cape on the skyline, all built and lit in
// tools/rooms (yard.py, cape.py), with what moves among them: the countdown clock, flames, vented oxygen, the pad's searchlights, wet marsh.
import * as THREE from 'three';
import { buildLab, roomShadow } from './lab.js';
import { createRoom, room } from './rooms.js';
import { noiseTex } from './ground.js';
import { mulberry } from './util.js';
import { HELD, MEDIUM, SKYMAP } from './atmos.js';

export const haveSite = () => !!(room('lab') && room('yard') && room('cape'));
// far things sit in a thinner haze than the smoke of the street
// (and when he flies, in the same worked-out air as the coast behind them)
export function thinFog(m, k = 0.10, warm = true) {
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => { prev && prev.call(m, sh, r); Object.assign(sh.uniforms, HELD); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n uniform float uAirMix; ${MEDIUM} ${SKYMAP}`).replace('#include <fog_fragment>', `#ifdef USE_FOG\n float ff = 1.0 - exp(-fogDensity * fogDensity * ${k.toFixed(3)} * vFogDepth * vFogDepth); vec3 inAir = gl_FragColor.rgb; gl_FragColor.rgb = mix(gl_FragColor.rgb, ${warm ? 'vec3(0.42, 0.265, 0.165)' : 'fogColor'}, ff);\n if (uAirMix > 0.001) { vec3 aV = inverseTransformDirection(-normalize(vViewPosition), viewMatrix); float aD = length(vViewPosition) * 0.001; gl_FragColor.rgb = mix(gl_FragColor.rgb, airOver(inAir, aV, aD, max(0.0, uAlt + aV.y * aD), 0.0), uAirMix); }\n#endif`); };
  m.customProgramCacheKey = () => 'thin' + k + warm + pk; return m;
}
// a service tower, red oxide on angle iron: twenty floors, a lift, arms that reach for a rocket which has left. It is the one that falls
export function gantry(h = 118, w = 14) {
  const P = [], I = [], a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), N = [];
  const bar = (x0, y0, z0, x1, y1, z1, t, t2 = t) => { a.set(x0, y0, z0); b.set(x1, y1, z1); d.subVectors(b, a).normalize(); u.set(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(); v.crossVectors(d, u); const k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => u.clone().multiplyScalar(i * t / 2).addScaledVector(v, j * t2 / 2)); for (let i = 0; i < 4; i++) { const p = k[i], q = k[(i + 1) % 4], n = p.clone().add(q).normalize(), o = P.length / 3; for (const [e, f] of [[a, p], [a, q], [b, q], [b, p]]) { P.push(e.x + f.x, e.y + f.y, e.z + f.z); N.push(n.x, n.y, n.z); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
  const H = w / 2, n = 20, c = [[-H, 0], [H, 0], [H, w], [-H, w]];
  for (const [x, z] of c) bar(x, 0, z, x, h, z, 0.8);
  for (let i = 0; i < n; i++) { const y = i * h / n, y2 = (i + 1) * h / n; for (let j = 0; j < 4; j++) { const [x, z] = c[j], [x2, z2] = c[(j + 1) % 4]; bar(x, y2, z, x2, y2, z2, 0.42); if (i & 1) bar(x, y, z, x2, y2, z2, 0.3); else bar(x2, y, z2, x, y2, z, 0.3); } bar(0, y2, 0.4, 0, y2, w - 0.4, w * 0.62, 0.16); }
  bar(1.5, 0, H, 1.5, h + 5, H, 4.4);
  for (const [y, L] of [[24, 13], [41, 16], [58, 16], [76, 14], [95, 11]]) { for (const [o, q] of [[-1.3, 0], [1.3, 0], [-1.3, 2.6], [1.3, 2.6]]) bar(-H, y + q, H + o, -H - L, y + q, H + o, 0.26); for (let i = 0; i < 6; i++) for (const o of [-1.3, 1.3]) bar(-H - i * L / 6, y + (i & 1) * 2.6, H + o, -H - (i + 1) * L / 6, y + ((i + 1) & 1) * 2.6, H + o, 0.16); bar(-H, y, H, -H - L, y, H, 2.4, 0.12); }
  bar(-17, h + 4, H, 13, h + 4, H, 1.4); bar(1.5, h + 4, H, 1.5, h + 15, H, 1); bar(1.5, h + 15, H, -15, h + 4.6, H, 0.2); bar(1.5, h + 15, H, 12, h + 4.6, H, 0.2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, thinFog(new THREE.MeshStandardMaterial({ color: 0x5c2415, roughness: 0.82, side: THREE.DoubleSide }))); m.userData.live = true; return m;
}
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };

export function buildSite(root, renderer, { col, fireSpots, smokeSpots, updaters }) {
  const L = buildLab(root, renderer, { col, fireSpots, smokeSpots, updaters }), Y = createRoom(renderer, root, 'yard', { sun: true }), C = createRoom(renderer, root, 'cape', { sun: true });
  for (const b of Y.solid) col(b[0], b[1], b[2], b[3], b[4], b[5]);
  roomShadow(root, Y, new Set(['painto', 'conco', 'linero', 'galvo', 'clotho', 'rubbero', 'paintd', 'darko', 'wood', 'goodso', 'cone', 'gprinto'])); for (const o of C.parts) o.receiveShadow = false;
  for (const k in C.mats) thinFog(C.mats[k]);

  // ---------- land and water behind the site: burnt scrub, and lagoons that hold the light of the thing in the sky ----------
  const gm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }); gm.onBeforeCompile = (sh) => {
    sh.uniforms.uN = { value: noiseTex() }; sh.vertexShader = 'varying vec3 vMW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vMW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vMW; uniform sampler2D uN; float gW;\n' + sh.fragmentShader.replace('#include <color_fragment>', `vec2 mp = vMW.xz, mr = mat2(0.809, 0.588, -0.588, 0.809) * mp, ms = mat2(0.309, 0.951, -0.951, 0.309) * mp; float m1 = texture2D(uN, mp * 0.0011).r, m2 = texture2D(uN, mr * 0.0047).g * 0.5 + texture2D(uN, ms * 0.0113).r * 0.5, m3 = texture2D(uN, mr * 0.037).r * 0.45 + texture2D(uN, ms * 0.0231).g * 0.35 + texture2D(uN, mp * 0.0731).r * 0.2; gW = smoothstep(0.485, 0.50, m1 * 0.62 + m2 * 0.30 + m3 * 0.08) * smoothstep(300.0, 330.0, mp.x);
      diffuseColor.rgb = mix(mix(vec3(0.085, 0.072, 0.045), vec3(0.030, 0.031, 0.020), smoothstep(0.40, 0.60, m3)) * (0.35 + 1.3 * m2), vec3(0.010, 0.013, 0.014), gW);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95, 0.10, gW);').replace('#include <normal_fragment_maps>', '{ vec2 r = (texture2D(uN, vMW.xz * 0.11).rg - 0.5) * 0.10 * gW + (texture2D(uN, vMW.xz * 0.37).rg - 0.5) * 0.35 * (1.0 - gW); normal = normalize(normal + (viewMatrix * vec4(r.x, 0.0, r.y, 0.0)).xyz); }'); };
  gm.customProgramCacheKey = () => 'marsh'; thinFog(gm);
  for (const [x0, z0, x1, z1] of [[300, -1200, 1500, 1200], [150, 62, 300, 1200], [150, -1200, 300, -62]]) { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 12, 12).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, gm); m.position.set((x0 + x1) / 2, -0.02, (z0 + z1) / 2); m.userData.live = true; m.userData.farGround = true; root.add(m); }

  // ---------- the clock: seven-segment lamps, the real time that is left ----------
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const g2 = cv.getContext('2d'), ct = new THREE.CanvasTexture(cv); ct.colorSpace = THREE.SRGBColorSpace; ct.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(8.1, 2.025), new THREE.MeshBasicMaterial({ map: ct, color: new THREE.Color(1.7, 1.7, 1.7), toneMapped: true })); face.position.set(177.5, 2.35, 15.4).add(new THREE.Vector3(0, 0, 0.268).applyAxisAngle(new THREE.Vector3(0, 1, 0), -1.15)); face.rotation.y = -1.15; face.userData.live = true; root.add(face);
  let last = -1; const digit = (ch, x, y, w, h, on) => { const t = 15, G = { a: [x + 8, y, w - 16, t], b: [x + w - t, y + 9, t, h / 2 - 13], c: [x + w - t, y + h / 2 + 4, t, h / 2 - 13], d: [x + 8, y + h - t, w - 16, t], e: [x, y + h / 2 + 4, t, h / 2 - 13], f: [x, y + 9, t, h / 2 - 13], g: [x + 8, y + h / 2 - t / 2, w - 16, t] }; for (const k in G) { const lit = SEG[ch] && SEG[ch].includes(k); g2.fillStyle = lit ? on : 'rgba(80,40,14,0.16)'; const [a, b, c, d] = G[k]; const nx = Math.max(1, Math.round(c / 15)), ny = Math.max(1, Math.round(d / 15)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { g2.beginPath(); g2.arc(a + (i + 0.5) * c / nx, b + (j + 0.5) * d / ny, 5.6, 0, 7); g2.fill(); } } };
  const clock = (secs) => { const s = Math.max(0, Math.ceil(secs)); if (s === last) return; last = s; g2.fillStyle = '#050505'; g2.fillRect(0, 0, 1024, 256); const col2 = s < 60 ? '#ff5a30' : '#ffb03a', T = `00${String(Math.floor(s / 60)).padStart(2, '0')}${String(s % 60).padStart(2, '0')}`; g2.fillStyle = col2; for (let i = 0; i < 4; i++) { g2.beginPath(); g2.arc(36 + i * 15, 128, 5.6, 0, 7); g2.fill(); } for (let i = 0; i < 6; i++) digit(T[i], 128 + i * 138 + Math.floor(i / 2) * 42, 38, 104, 180, col2); g2.fillStyle = col2; for (const x of [396, 714]) for (const y of [96, 158]) { g2.beginPath(); g2.arc(x, y, 8, 0, 7); g2.fill(); } ct.needsUpdate = true; };

  // ---------- fires, vapour ----------
  fireSpots.push([new THREE.Vector3(265.5, 3.2, 32), 6.5], [new THREE.Vector3(258, 7.4, 34), 4], [new THREE.Vector3(273, 0.4, 25), 3.6], [new THREE.Vector3(187, 0.2, -9.5), 1.5], [new THREE.Vector3(171, 0.2, 24.5), 1.9]);
  smokeSpots.push([new THREE.Vector3(264, 6, 32), 4, 24], [new THREE.Vector3(272, 3, 25), 2, 14], [new THREE.Vector3(171, 1, 24.5), 1, 5], [new THREE.Vector3(187, 1, -9.5), 0.8, 4], [new THREE.Vector3(640, 150, -160), 1.2, 60]);
  // boiled-off oxygen creeps out from under the trailer, heavy and white, and the wind takes it towards the gate
  const vN = 30, vR = mulberry(41), vg = new THREE.InstancedBufferGeometry(), vq = new Float32Array(vN * 4); vg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); vg.setIndex([0, 1, 2, 0, 2, 3]); for (let i = 0; i < vN * 4; i++) vq[i] = i % 4 === 0 ? (i / 4 + vR()) / vN : vR(); vg.setAttribute('aS', new THREE.InstancedBufferAttribute(vq, 4)); vg.instanceCount = vN;
  const vapM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uN: { value: noiseTex() } }, vertexShader: 'attribute vec4 aS; uniform float uT; varying vec2 vU, vP; varying float vA; void main(){ float k = fract(uT * (0.055 + 0.03 * aS.w) + aS.x); vec3 c = vec3(188.6 - k * 9.0 + aS.y * 1.6, 0.10 + 0.55 * sqrt(k) + 0.30 * aS.z, -11.6 + (aS.y - 0.5) * (1.0 + 6.0 * k)); float s = 0.35 + 2.3 * sqrt(k); vec4 mv = viewMatrix * vec4(c, 1.0); mv.xy += position.xy * vec2(s * 1.5, s * 0.62); vP = position.xy; vU = position.xy * 0.33 + aS.zy * 7.0; vA = smoothstep(0.0, 0.10, k) * pow(1.0 - k, 1.5) * smoothstep(0.8, 3.0, -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D uN; uniform float uT; varying vec2 vU, vP; varying float vA; void main(){ float n = texture2D(uN, vU * 0.45 + vec2(uT * 0.012, 0.0)).r * 0.65 + texture2D(uN, vU * 1.3 - vec2(uT * 0.02, uT * 0.01)).g * 0.35, r = 1.0 - smoothstep(0.25, 1.0, length(vP)); gl_FragColor = vec4(vec3(0.62, 0.57, 0.54), r * vA * smoothstep(0.30, 0.66, n) * 0.42); }' });
  const vap = new THREE.Mesh(vg, vapM); vap.frustumCulled = false; vap.renderOrder = 4; vap.userData.live = true; root.add(vap);

  // ---------- light for people out here: the two masts that still work ----------
  for (const [x, z, tx, tz] of [[187.5, -19.5, 184, -6], [187.5, 21, 184, 6]]) { const s = new THREE.SpotLight(0xe4eeff, 900, 48, 0.72, 0.7, 2); s.position.set(x, 21, z); s.target.position.set(tx, 0, tz); root.add(s, s.target); }
  // searchlights on the last rocket, turned up through the haze
  const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vU; varying vec3 vN, vV; void main(){ vU = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }', fragmentShader: 'varying vec2 vU; varying vec3 vN, vV; void main(){ float e = pow(abs(dot(vN, vV)), 2.2), a = 0.085 * e * pow(1.0 - vU.y, 1.5); gl_FragColor = vec4(vec3(0.78, 0.86, 1.0) * a, 1.0); }' });
  const LP = new THREE.Vector3(590, 70, 215); for (const [x, z] of [[548, 168], [628, 262], [540, 246]]) { const len = 330, g = new THREE.CylinderGeometry(9, 1.6, len, 20, 1, true).translate(0, len / 2, 0), m = new THREE.Mesh(g, beamM), a = new THREE.Vector3(x, 3, z), d = LP.clone().sub(a).normalize(); m.position.copy(a); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); m.userData.live = true; m.renderOrder = 4; root.add(m); }

  updaters.push((dt, t, secs) => { if (secs != null) clock(secs); const f = 0.82 + 0.12 * Math.sin(t * 6.3) + 0.08 * Math.sin(t * 12.7 + 2) + 0.05 * Math.sin(t * 27.1); Y.dim.y = f; C.dim.y = 0.7 + 0.3 * f; vapM.uniforms.uT.value = t; });
  return { rocketProp: L.rocketProp, near: (x, z) => { L.near(x, z); vap.visible = x > 120 && x < 250; } };
}
