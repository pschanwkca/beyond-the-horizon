// Beyond the Horizon · the sky over any ground: catalogue stars, the Sun at its true size, and every world that is up,
// where it really is, as big as it really looks, lit from the real side.
import * as THREE from 'three';
import { radec } from '../ephem.js';
import { GLSL_NOISE, clamp } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), tu = (f) => new URL('../../tex/sol/' + f, import.meta.url).href;
const FAR = 'gl_Position = (projectionMatrix * mat4(mat3(viewMatrix)) * vec4(P, 1.0)).xyww;';
let starBuf = null;

const PF = `varying vec3 vN, vO, vP; varying vec2 vUv; uniform sampler2D uMap, uX, uRing; uniform vec3 uSun, uPole, uCam; uniform float uGain, uKind; uniform vec2 uRR;
void main(){ vec3 N = normalize(vN), Vd = normalize(uCam - vP); float mu0 = dot(N, uSun), mu = max(dot(N, Vd), 0.0); vec3 a = texture2D(uMap, vUv).rgb, c;
  if (uKind < 0.5) { float m = max(mu0, 0.0); c = a * mix(m, m / (m + mu + 0.08) * 1.9, 0.6) * smoothstep(-0.02, 0.03, mu0); }
  else if (uKind < 1.5) { float l = max(mu0 + 0.06, 0.0) / 1.06; c = a * pow(l, 0.85) * (0.50 + 0.50 * pow(mu, 0.55)); }
  else { vec4 X = texture2D(uX, vUv); float l = max(mu0, 0.0); vec3 H = normalize(uSun + Vd); float w = smoothstep(0.35, 0.65, X.g); c = pow(a, vec3(1.12)) * 1.15 * l + vec3(1.0, 0.92, 0.78) * w * pow(max(dot(N, H), 0.0), 90.0) * 0.5; c = mix(c, vec3(0.94, 0.95, 0.97) * max(mu0 + 0.03, 0.0), smoothstep(0.03, 0.85, X.r) * 0.96); float rim = pow(1.0 - mu, 3.0); c = mix(c, vec3(0.32, 0.55, 1.0) * max(mu0 + 0.12, 0.0) * 1.1, rim * 0.85); }
  if (uRR.x > 0.0) { float k = dot(uSun, uPole), t = -dot(vO, uPole) / (abs(k) < 1e-4 ? 1e-4 : k); if (t > 0.0) { float r = (length(vO + uSun * t) - uRR.x) / (uRR.y - uRR.x); if (r > 0.0 && r < 1.0) c *= 1.0 - 0.88 * texture2D(uRing, vec2(r, 0.5)).a; } }
  gl_FragColor = vec4(c * uGain, 1.0); }`;
const RF = `varying vec3 vO, vP; uniform sampler2D uRing; uniform vec3 uSun, uPole, uCam; uniform vec2 uRR; uniform float uGain; void main(){ float r = length(vO), k = (r - uRR.x) / (uRR.y - uRR.x); if (k < 0.0 || k > 1.0) discard; vec4 t = texture2D(uRing, vec2(k, 0.5)); float s = dot(vO, uSun), sh = s > 0.0 ? 1.0 : smoothstep(0.93, 0.985, length(vO - uSun * s)); vec3 Vd = normalize(uCam - vP); float same = step(0.0, dot(uSun, uPole) * dot(Vd, uPole)); float I = mix((1.0 - t.a) * t.a * 1.8, 0.45 + 0.55 * sqrt(abs(dot(uSun, uPole))), same); gl_FragColor = vec4(t.rgb * t.rgb * 1.5 * I * sh * uGain, clamp(t.a * 1.05, 0.0, 1.0)); }`;

// frame: axes of the place from ephem.local · worlds: [{id, p (km, relative to the observer, world axes), b (body)}]
export async function createSky({ frame, sunDir, sunR, worlds = [], sunC = [1, 1, 1], air = false, starK = 1 }) {
  const g = new THREE.Group(), junk = [], up = {}; g.matrixAutoUpdate = false; g.frustumCulled = false;
  const add = (m, order) => { m.renderOrder = order; m.frustumCulled = false; g.add(m); junk.push(m.geometry, m.material); return m; };
  const L = new THREE.TextureLoader(), load = (f) => new Promise((ok) => { const t = L.load(tu(f), ok, undefined, () => ok(t)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; junk.push(t); });
  // ---- stars ----
  let sm = null, mw = null;
  if (starK > 0) {
    starBuf = starBuf || await (await fetch(tu('stars.bin'))).arrayBuffer(); const a = new Int16Array(starBuf), n = a.length / 4, p = new Float32Array(n * 3), c = new Float32Array(n * 4), o = V();
    for (let i = 0; i < n; i++) { frame.to(radec(a[i * 4] / 180, a[i * 4 + 1] / 360), o); o.toArray(p, i * 3); const bv = clamp(a[i * 4 + 3] / 1000, -0.3, 1.9), T = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62)) / 1000, r = T < 6.6 ? 1 : clamp(1.29 * Math.pow(T * 10 - 60, -0.133), 0, 1), gg = T < 6.6 ? clamp(0.39 * Math.log(T * 10) - 0.632, 0, 1) : clamp(1.13 * Math.pow(T * 10 - 60, -0.0755), 0, 1), b = T >= 6.6 ? 1 : clamp(0.543 * Math.log(T * 10 - 10) - 1.196, 0, 1); c.set([r, gg, b, Math.pow(10, -0.4 * (a[i * 4 + 2] / 1000 - 3.2))], i * 4); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setAttribute('aC', new THREE.BufferAttribute(c, 4));
    sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 1 }, uPx: { value: 1 } }, vertexShader: `attribute vec4 aC; varying vec4 vC; uniform float uK, uPx; void main(){ vec3 P = position; ${FAR} float f = aC.a * uK, s = clamp(pow(f, 0.30) * 1.9, 1.0, 5.0); gl_PointSize = s * uPx; vC = vec4(aC.rgb, f / (s * s) * 1.6); }`, fragmentShader: 'varying vec4 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC.rgb * min(vC.a, 6.0) * exp(-r * r * 3.2), 1.0); }' });
    const P = new THREE.Points(G, sm); add(P, -9);
    const gp = frame.to(radec(192.859, 27.128)), gc = frame.to(radec(266.405, -28.936));
    mw = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, transparent: true, blending: THREE.AdditiveBlending, uniforms: { uP: { value: gp }, uG: { value: gc }, uK: { value: 1 } }, vertexShader: `varying vec3 vD; void main(){ vec3 P = position; vD = P; ${FAR} }`, fragmentShader: `${GLSL_NOISE} varying vec3 vD; uniform vec3 uP, uG; uniform float uK; void main(){ if (uK < 0.004) discard; vec3 d = normalize(vD); float b = asin(clamp(dot(d, uP), -1.0, 1.0)), c = dot(normalize(d - uP * dot(d, uP) + 1e-5), uG); float n = fbm3(d * 5.0), n2 = fbm3(d * 13.0 + 5.0), n3 = fbm3(d * 34.0), bul = exp(-pow(acos(clamp(dot(d, uG), -1.0, 1.0)) / 0.30, 2.0)); float w = 0.085 + 0.05 * max(c, 0.0); float band = exp(-pow(b / w, 2.0) * 0.9) * (0.45 + 0.55 * smoothstep(-1.0, 1.0, c)) + bul * 0.6; float dust = smoothstep(0.40, 0.66, n2 * 0.7 + n * 0.45 - abs(b) * 2.6) * exp(-pow(b / 0.10, 2.0)); float v = band * (0.45 + 1.1 * n) * (0.75 + 0.5 * n3) * (1.0 - 0.86 * dust); gl_FragColor = vec4(mix(vec3(0.75, 0.82, 1.0), vec3(1.0, 0.82, 0.62), clamp(bul + dust * 0.6, 0.0, 1.0)) * v * 0.030 * uK, 1.0); }` });
    add(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mw), -10);
  }
  // ---- the Sun: a disc of the right size, and the glare a lens or an eye adds ----
  const sun = sunDir.clone(), sr = Math.max(sunR, 0.00016), qv = `uniform vec3 uD; uniform float uS; varying vec2 vQ; void main(){ vec3 x = normalize(cross(abs(uD.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0), uD)), y = cross(uD, x); vQ = position.xy; vec3 P = uD + (x * position.x + y * position.y) * uS; ${FAR} }`;
  const disc = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uD: { value: sun }, uS: { value: sr * 1.08 }, uC: { value: new THREE.Vector3(...sunC) }, uK: { value: 1 } }, vertexShader: qv, fragmentShader: 'varying vec2 vQ; uniform vec3 uC; uniform float uK; void main(){ float r = length(vQ) * 1.08; float mu = sqrt(max(1.0 - r * r, 0.0)); float a = 1.0 - smoothstep(0.97, 1.0, r); gl_FragColor = vec4(uC * (0.4 + 0.6 * mu) * 55.0 * a * uK, 1.0); }' });
  const glare = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uD: { value: sun }, uS: { value: 0.9 }, uC: { value: new THREE.Vector3(...sunC) }, uK: { value: 1 }, uR: { value: sr } }, vertexShader: qv, fragmentShader: `varying vec2 vQ; uniform vec3 uC; uniform float uK, uR; void main(){ float r = length(vQ) * 0.9, a = atan(vQ.y, vQ.x); float e = 1.0 - smoothstep(0.55, 0.9, r); float st = pow(abs(cos(a * 3.0 + 0.4)), 90.0) * 0.5 + pow(abs(cos(a * 7.0 + 1.9)), 40.0) * 0.12; float g = 0.0022 / (r * r + 0.0009) * 0.55 + 0.018 / (r + 0.03) * 0.16 + st * 0.010 / (r + 0.02) * exp(-r * 7.0); gl_FragColor = vec4(uC * g * e * uK, 1.0); }` });
  const quad = new THREE.PlaneGeometry(2, 2), md = add(new THREE.Mesh(quad, disc), -8), mg = add(new THREE.Mesh(quad, glare), 20);
  // ---- worlds ----
  const sph = new THREE.SphereGeometry(1, 96, 48), dot = new THREE.PlaneGeometry(2, 2), blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true; junk.push(blank);
  const KIND = { venus: 1, jupiter: 1, saturn: 1, uranus: 1, neptune: 1, titan: 1, earth: 2 }, D = 100;
  for (const w of worlds) {
    const d = w.p.length(), a = Math.asin(Math.min(1, w.b.R / d)), dir = frame.to(w.p).divideScalar(d), sd = frame.to(w.p.clone().add(w.sun).negate()).normalize(); w.dir = dir; w.ang = a;       // w.sun: observer's own heliocentric place
    if (a < 0.0009) { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uD: { value: dir }, uS: { value: 0.0022 }, uC: { value: new THREE.Color(w.b.color) }, uK: { value: w.k || 1 } }, vertexShader: qv, fragmentShader: 'varying vec2 vQ; uniform vec3 uC; uniform float uK; void main(){ float r = length(vQ); gl_FragColor = vec4(uC * exp(-r * r * 6.0) * 1.6 * uK, 1.0); }' }); w.mesh = add(new THREE.Mesh(dot, m), -7); w.mat = m; continue; }
    const map = w.b.id === 'uranus' ? null : await load(w.b.id + (a > 0.02 ? '.jpg' : '_s.jpg')), x = w.b.id === 'earth' ? await load('earth_x.jpg') : blank, ring = w.b.ring ? await load('ring.png') : blank; if (x !== blank) x.colorSpace = THREE.NoColorSpace; if (ring !== blank) ring.wrapS = THREE.ClampToEdgeWrapping;
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(frame.E.x, frame.U.x, frame.S.x), V(frame.E.y, frame.U.y, frame.S.y), V(frame.E.z, frame.U.z, frame.S.z))).multiply(w.b.q), pole = V(0, 1, 0).applyQuaternion(q), rr = w.b.ring ? w.b.ring.map((v) => v / w.b.R) : [0, 0];
    const u = { uMap: { value: map }, uX: { value: x }, uRing: { value: ring }, uSun: { value: sd }, uPole: { value: pole }, uGain: { value: w.gain || 1 }, uKind: { value: KIND[w.b.id] || 0 }, uRR: { value: new THREE.Vector2(...rr) }, uCam: { value: V() }, uM: { value: new THREE.Matrix4().compose(dir.clone().multiplyScalar(D), q, V(1, 1, 1).multiplyScalar(D * Math.sin(a))) }, uQ: { value: new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q)) } };
    const vs = `varying vec3 vN, vO, vP; varying vec2 vUv; uniform mat4 uM; uniform mat3 uQ; void main(){ vUv = uv; vN = uQ * normal; vO = uQ * position; vec3 P = (uM * vec4(position, 1.0)).xyz; vP = P; ${FAR} }`;
    w.mat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: PF, uniforms: u, depthTest: false, depthWrite: false, transparent: true }); w.mesh = add(new THREE.Mesh(sph, w.mat), -6);
    if (w.b.ring) { const rg = new THREE.RingGeometry(rr[0], rr[1], 256, 1); rg.rotateX(-Math.PI / 2); const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: RF, uniforms: u, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide }); w.ring = add(new THREE.Mesh(rg, m), -5); }
  }
  void air; void up;
  return { g, sun, set(o) { if (sm && o.stars != null) { sm.uniforms.uK.value = o.stars; mw.uniforms.uK.value = o.stars; } if (o.px) sm && (sm.uniforms.uPx.value = o.px); if (o.disc != null) disc.uniforms.uK.value = o.disc; if (o.glare != null) glare.uniforms.uK.value = o.glare; if (o.worlds != null) worlds.forEach((w) => { const u = w.mat.uniforms; if (u.uGain) u.uGain.value = (w.gain || 1) * o.worlds; }); }, md, mg, dispose() { junk.forEach((j) => j.dispose()); } };
}
