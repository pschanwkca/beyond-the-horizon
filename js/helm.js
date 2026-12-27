// Beyond the Horizon · 晨星號's bridge as built and lit in Blender (tools/rooms/helm.py). The lamps are in the data; what moves is made here:
// sunlight that comes in only through the openings the hull really has, and walks across the room when the ship turns; the dust that shows it;
// lamps that go down when the drive is cut. People are lit by lights that stand where the lamps are.
import * as THREE from 'three';
import { room, createRoom, roomEnv } from './rooms.js';
import { poolLights } from './lights.js';
import { damp, smooth, clamp } from './util.js';

const f = (x) => { const t = (+x).toFixed(4); return t; };
// how much of a light far outside reaches point p: through the dome (past its ribs), the window in the floor, six ports
const gateGLSL = ({ R, H, DOME, FWIN, PORTS }) => `
float gate(vec3 p, vec3 d, float s){ float k = 0.0;
  if (d.y > 0.03) { vec3 q = p + d * ((${f(H + 0.06)} - p.y) / d.y); float r = length(q.xz); if (r < ${f(DOME + 0.3)}) { vec3 c = vec3(0.0, ${f(H + 0.5)}, 0.0), o = q - c; float b = dot(o, d); vec3 h = o + d * (-b + sqrt(max(b * b - dot(o, o) + ${f((DOME + 0.16) ** 2)}, 0.0)));
      float a = atan(h.x, h.z), m = mod(a + 0.3927, 0.7854) - 0.3927, L = length(h.xz), bar = smoothstep(0.035, 0.075 + s * 0.4, abs(sin(m)) * L) * smoothstep(0.03, 0.07 + s * 0.4, abs(L - ${f(DOME * 0.55)})); k += (1.0 - smoothstep(${f(DOME + 0.10)} - 0.03 - s, ${f(DOME + 0.10)} + s * 0.3, r)) * mix(bar, 1.0, min(s, 1.0)); } }
  if (d.y < -0.03) { vec3 q = p + d * (p.y / -d.y); k += 1.0 - smoothstep(${f(FWIN)} - 0.03 - s, ${f(FWIN)} + s * 0.3, length(q.xz)); }
  if (abs(d.y) < 0.985) { vec3 n, q; float c;
${PORTS.map((a) => `    n = vec3(${f(Math.sin(a))}, 0.0, ${f(Math.cos(a))}); c = dot(d, n); if (c > 0.12) { q = p + d * ((${f(R + 0.1)} - dot(p, n)) / c); q -= n * ${f(R + 0.1)} + vec3(0.0, 1.75, 0.0); k += (1.0 - smoothstep(0.40 - s * 0.3, 0.44 + s * 0.2, length(q))) * smoothstep(0.12, 0.45, c) * smoothstep(0.45, 0.95, (${f(R + 0.1)} - dot(p, n)) / c); }`).join('\n')}
  } return min(k, 1.0); }`;

export function buildHelm(renderer, scene, dim) {
  if (!room('helm')) return null; const { R, H, DOME, FWIN, PORTS, HATCH } = dim, LV = 3.1, G = gateGLSL(dim), colors = [new THREE.Color(0, 0, 0), new THREE.Color(0, 0, 0)], soft = [0.02, 1.3], B = createRoom(renderer, scene, 'helm', { sun: true, gate: { glsl: G, colors, soft } });
  // the hull behind the lockers: seen only as the dark behind a grille or beside a collar. Without it every gap looks out at the stars
  { const blk = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }), put = (g) => { const o = new THREE.Mesh(g, blk); scene.add(o); return o; }, RO = R + 0.34, N = 96, hole = 0.52, P = [], I = [];
    // a drum with six round holes: rows close together where the ports are
    const ys = [-0.35, 1.0, ...Array.from({ length: 25 }, (_, i) => 1.75 + (i - 12) * 0.05), 2.5, H + 0.75], M = N * 5; for (const y of ys) for (let i = 0; i <= M; i++) { const a = i / M * Math.PI * 2; P.push(Math.sin(a) * RO, y, Math.cos(a) * RO); }
    for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i < M; i++) { const a = (i + 0.5) / M * Math.PI * 2, y = (ys[j] + ys[j + 1]) / 2; if (PORTS.some((p) => Math.hypot(Math.sin(a - p) * RO, y - 1.75) < hole && Math.cos(a - p) > 0)) continue; const q = j * (M + 1) + i, r = q + M + 1; I.push(q, r, q + 1, q + 1, r, r + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); put(g);
    for (const a of PORTS) { const t = put(new THREE.CylinderGeometry(0.56, 0.485, 0.36, 40, 1, true)); t.rotation.set(Math.PI / 2, 0, 0); t.position.set(0, 0, R + 0.19); const w = new THREE.Group(); w.rotation.y = a; w.position.y = 1.75; w.add(t); scene.add(w); }
    const lidS = new THREE.Shape(); lidS.absarc(0, 0, RO, 0, Math.PI * 2); const c1 = new THREE.Path(); c1.absarc(0, 0, DOME + 0.22, 0, Math.PI * 2, true); lidS.holes.push(c1); put(new THREE.ShapeGeometry(lidS, 64)).rotation.x = -Math.PI / 2; scene.children[scene.children.length - 1].position.y = H + 0.62; const col = put(new THREE.CylinderGeometry(DOME + 0.24, DOME + 0.24, 0.5, 64, 1, true)); col.position.y = H + 0.38;
    const flS = new THREE.Shape(); flS.absarc(0, 0, RO, 0, Math.PI * 2); const c2 = new THREE.Path(); c2.absarc(0, 0, FWIN + 0.22, 0, Math.PI * 2, true); const c3 = new THREE.Path(); c3.absarc(HATCH.x, -HATCH.z, 0.86, 0, Math.PI * 2, true); flS.holes.push(c2, c3); const fl = put(new THREE.ShapeGeometry(flS, 64)); fl.rotation.x = -Math.PI / 2; fl.position.y = -0.24;
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.73, 0.73, 1.92, 40, 1, true), blk); well.position.set(HATCH.x, -0.98, HATCH.z); scene.add(well); const lid = new THREE.Mesh(new THREE.CircleGeometry(0.74, 40), new THREE.MeshBasicMaterial({ color: 0x0b0c0d })); lid.rotation.x = -Math.PI / 2; lid.position.set(HATCH.x, -1.905, HATCH.z); scene.add(lid); }
  // a face or a sleeve sees the room it stands in: the panorama, at three levels of the lamps
  const envs = [0.30, 0.55, 1.0].map((k) => roomEnv(renderer, B.R, k * LV)); let ei = -1;
  // the lamps, for people
  const group = new THREE.Group(), cans = [], bars = []; scene.add(group);
  for (let i = 0; i < 8; i++) { const a = (i * 45 + 22.5) * Math.PI / 180, l = new THREE.SpotLight(0xfff0dc, 9, 9, 0.66, 0.8, 2); l.position.set(Math.sin(a) * 4.22, H - 0.1, Math.cos(a) * 4.22); l.target.position.set(Math.sin(a) * 4.4, 0, Math.cos(a) * 4.4); group.add(l, l.target); cans.push(l); }
  for (const d of [0, 38, 100, 152, 208, 255, 322]) { const a = d * Math.PI / 180, l = new THREE.PointLight(0xffecd2, 1.5, 8, 2); l.position.set(Math.sin(a) * 7.3, 2.05, Math.cos(a) * 7.3); group.add(l); bars.push(l); }
  const desk = new THREE.PointLight(0xffb066, 3.2, 6, 2); desk.position.set(0, 2.9, -5.5); const scr = new THREE.PointLight(0x9cc8ff, 2.6, 5, 2); scr.position.set(0, 1.7, -6.6); const com = new THREE.PointLight(0x9cc8ff, 0.8, 4, 2); com.position.set(6.4, 1.6, 0.9); const veg = new THREE.PointLight(0xffd6ec, 1.0, 4, 2); veg.position.set(7.2, 1.9, 0.6); group.add(desk, scr, com, veg);
  const PL = poolLights(scene, { points: 4, spots: 2 });
  // ---- shafts ----
  const T = { value: 0 }, SD = { value: new THREE.Vector3(0, 1, 0) }, SK = { value: 0 }, SC = { value: new THREE.Color(1, 0.94, 0.84) }, open = [...PORTS.map((a) => ({ c: [Math.sin(a) * (R - 0.1), 1.75, Math.cos(a) * (R - 0.1)], n: [Math.sin(a), 0, Math.cos(a)], r: 0.42 })), { c: [0, H + 0.1, 0], n: [0, 1, 0], r: DOME }, { c: [0, 0.02, 0], n: [0, -1, 0], r: FWIN }];
  const g = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true); const shafts = open.map((o) => { const n = new THREE.Vector3(...o.n), u = new THREE.Vector3(0, 1, 0).cross(n); if (u.lengthSq() < 0.01) u.set(1, 0, 0); u.normalize(); const v = n.clone().cross(u);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: T, uD: SD, uK: { value: 0 }, uC: SC, uO: { value: new THREE.Vector3(...o.c) }, uU: { value: u }, uV: { value: v }, uR: { value: o.r } },
      vertexShader: `uniform vec3 uD, uO, uU, uV; uniform float uR; varying vec3 vW, vN; varying float vS; void main(){ float a = atan(position.x, position.z), s = position.y + 0.5; vec3 b = uO + (uU * cos(a) + uV * sin(a)) * uR; vec3 d = -uD;
        // on until it meets the deck, the ceiling or the wall
        float t = 30.0; if (d.y < -0.01) t = min(t, (b.y - 0.02) / -d.y); if (d.y > 0.01) t = min(t, (${f(H + 0.4)} - b.y) / d.y); float A = dot(d.xz, d.xz), Bq = dot(b.xz, d.xz), C = dot(b.xz, b.xz) - ${f((R - 0.2) ** 2)}; if (A > 1e-4) { float q = Bq * Bq - A * C; if (q > 0.0) { float e = (-Bq + sqrt(q)) / A; if (e > 0.05) t = min(t, e); } }
        vW = b + d * t * s; vS = s; vec3 r = (uU * cos(a) + uV * sin(a)); vN = normalize(r - d * dot(r, d)); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
      fragmentShader: `uniform float uK, uT; uniform vec3 uC; varying vec3 vW, vN; varying float vS; float h(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); } float ns(vec3 p){ vec3 i = floor(p), q = fract(p); q = q * q * (3. - 2. * q); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), q.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), q.x), q.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), q.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), q.x), q.y), q.z); }
        void main(){ vec3 v = normalize(cameraPosition - vW); float e = abs(dot(normalize(vN), v)), n = ns(vW * 1.7 + vec3(uT * .05, uT * .03, 0.)) * .6 + ns(vW * 5. - uT * .07) * .4, near = smoothstep(.15, 1.1, length(cameraPosition - vW)); gl_FragColor = vec4(uC * uK * pow(e, 2.2) * (.45 + .9 * n) * (1. - .55 * vS) * near, 1.0); }` });
    const o2 = new THREE.Mesh(g, m); o2.frustumCulled = false; o2.renderOrder = 3; o2.visible = false; scene.add(o2); return { m: o2, n, r: o.r, k: m.uniforms.uK }; });
  // ---- dust: only where the light is ----
  const N = 900, P = new Float32Array(N * 3), S = new Float32Array(N); for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * (R - 0.7); P.set([Math.sin(a) * q, Math.random() * (H - 0.2) + 0.1, Math.cos(a) * q], i * 3); S[i] = Math.random(); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(P, 3)); dg.setAttribute('aS', new THREE.BufferAttribute(S, 1));
  const dust = new THREE.Points(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: T, uD: SD, uK: SK, uC: SC, uH: { value: 700 } },
    vertexShader: `${G} attribute float aS; uniform float uT, uK, uH; uniform vec3 uD; varying float vA; void main(){ vec3 p = position; float q = aS * 40.0; p += vec3(sin(uT * 0.11 + q), sin(uT * 0.07 + q * 1.7) * 0.6, cos(uT * 0.09 + q * 2.3)) * 0.35; vec4 m = viewMatrix * vec4(p, 1.0); float z = max(-m.z, 0.05); vA = gate(p, uD, 0.05) * uK * (0.35 + 0.65 * aS) * (0.7 + 0.3 * sin(uT * (0.8 + aS * 2.0) + q)) * smoothstep(0.25, 0.8, z) * clamp(3.0 / z, 0.2, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = vA > 0.004 ? clamp(uH * (0.0022 + 0.0028 * aS) / z, 1.0, 5.0) : 0.0; }`,
    fragmentShader: 'uniform vec3 uC; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5); if (r > 0.5) discard; gl_FragColor = vec4(uC * vA * smoothstep(0.5, 0.1, r), 1.0); }' })); dust.frustumCulled = false; dust.renderOrder = 4; scene.add(dust);

  // the same openings, asked from the outside of a shader: is this spot in the sun?
  const q = new THREE.Vector3(), through = (p, d, s) => { let k = 0; const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
    if (d.y > 0.03) { q.copy(p).addScaledVector(d, (H + 0.06 - p.y) / d.y); k += 1 - ss(DOME - s, DOME + 0.1 + s, Math.hypot(q.x, q.z)); } if (d.y < -0.03) { q.copy(p).addScaledVector(d, p.y / -d.y); k += 1 - ss(FWIN - s, FWIN + s, Math.hypot(q.x, q.z)); }
    if (Math.abs(d.y) < 0.985) for (const a of PORTS) { const nx = Math.sin(a), nz = Math.cos(a), c = d.x * nx + d.z * nz; if (c < 0.12) continue; q.copy(p).addScaledVector(d, (R + 0.1 - p.x * nx - p.z * nz) / c); k += (1 - ss(0.42 - s, 0.42 + s, Math.hypot(q.x - nx * (R + 0.1), q.y - 1.75, q.z - nz * (R + 0.1)))) * ss(0.12, 0.45, c); } return Math.min(1, k); };
  let lamps = 1, sunHere = 0, marsHere = 0; const w = new THREE.Vector3(), SUN = 5.2, MARS = 0.9;
  function update(dt, o) {
    T.value += dt; const d = o.sun, night = o.rate > 2 ? 0.62 : 1, cut = o.step === 'flip' ? 0.10 : o.step === 'orbit' ? 0.72 : 1; lamps = damp(lamps, Math.min(night, cut), cut < lamps ? 5 : 0.9, dt);
    B.dim.x = lamps * LV; B.dim.y = 1.05 + 0.25 * (1 - lamps); B.dim.w = (0.35 + 0.65 * lamps) * LV;
    for (const l of cans) l.intensity = 9 * LV * lamps; for (const l of bars) l.intensity = 1.5 * LV * lamps;
    const e = lamps > 0.8 ? 2 : lamps > 0.35 ? 1 : 0; if (e !== ei) { ei = e; scene.environment = envs[e]; }
    // sunlight
    SD.value.copy(d); SK.value = 1; colors[0].setRGB(1, 0.94, 0.85).multiplyScalar(SUN);
    shafts.forEach((s) => { const c = d.dot(s.n), k = smooth(0.12, 0.5, c); s.m.visible = k > 0.01; s.k.value = k * (s.r > 1 ? 0.045 : 0.16); });
    o.sunL.position.copy(o.who).addScaledVector(d, 6); o.sunL.target.position.copy(o.who); sunHere = damp(sunHere, 0.5 * through(w.copy(o.who).setY(o.who.y + 1.55), d, 0.12) + 0.5 * through(w.copy(o.who).setY(o.who.y + 1.05), d, 0.16), 12, dt); o.sunL.intensity = SUN * 0.8 * sunHere + 0.0001;
    // Mars, filling the window in the floor: a big soft light, not a beam
    colors[1].setRGB(1, 0.62, 0.42).multiplyScalar(MARS * o.marsK); o.marsL.position.copy(o.who).addScaledVector(o.mars, 6); o.marsL.target.position.copy(o.who); marsHere = damp(marsHere, through(w.copy(o.who).setY(o.who.y + 1.0), o.mars, 1.2), 6, dt); o.marsL.intensity = MARS * 1.2 * o.marsK * (0.25 + 0.75 * marsHere) + 0.0001;
    PL.update(w.copy(o.who).setY(o.who.y + 1.2), o.cam, dt);
  }
  return { B, update, dust, cans, bars, shafts, get lamps() { return lamps; } };
}
