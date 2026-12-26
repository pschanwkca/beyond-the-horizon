// A real daylight sky from night's edge to noon: sunlight scattered through air, ozone and haze, worked out when the Sun moves.
//
//   import { Sky } from './kit/sky.js';
//   const sky = new Sky(renderer); scene.add(sky.mesh);
//   sky.set(6, 40);                        // Sun height in degrees (-6 first light, 0 sunrise, 60 midday), compass bearing (0 = -z, 90 = +x)
//   sun.position.copy(sky.dir).multiplyScalar(100); sun.color.copy(sky.sun); sun.intensity = sky.sunK;
//   hemi.color.copy(sky.zenith); hemi.groundColor.copy(sky.ground); hemi.intensity = sky.hemiK; scene.fog.color.copy(sky.horizon);
//   each frame: sky.update(time, camera)   // the clouds drift
// Options: new Sky(renderer, { haze: 1, clouds: 1, exposure: 1 }).  Everything is in one file; nothing else to copy.
import * as THREE from 'three';

const SCAT = `precision highp float; varying vec2 vUv; uniform vec3 uS; uniform float uHz;
const float RE = 6371000.0, RA = 6451000.0; const vec3 bR = vec3(7.4e-6, 13.56e-6, 30.0e-6), bO = vec3(1.80e-6, 1.55e-6, 0.10e-6);
vec3 dn(float h){ h = max(h, 0.0); return vec3(exp(-h / 8000.0), exp(-h / 1200.0), max(0.0, 1.0 - abs(h - 25000.0) / 15000.0)); }
vec3 od(vec3 p, vec3 d, float L){ vec3 s = vec3(0.0); float a = 0.0; for (int i = 0; i < 18; i++) { float b = float(i + 1) / 18.0; b = b * mix(b, 1.0, 0.75); float m = (a + b) * 0.5 * L; s += dn(length(p + d * m) - RE) * (b - a) * L; a = b; } return s; }
vec3 tr(vec3 o){ return exp(-(bR * o.x + 7.7e-6 * uHz * o.y + bO * o.z)); }
vec3 sunT(vec3 p){ float b = dot(p, uS), r2 = dot(p, p), k = r2 - b * b, q = sqrt(max(k, 0.0)) - RE; float sh = b < 0.0 ? smoothstep(-600.0, 1500.0, q) : 1.0; if (sh <= 0.0) return vec3(0.0); return tr(od(p, uS, -b + sqrt(max(b * b - r2 + RA * RA, 0.0)))) * sh; }
void main(){ float az = vUv.x * 6.2831853, v = vUv.y * 2.0 - 1.0, el = sign(v) * v * v * 1.5707963; vec3 d = vec3(cos(el) * cos(az), sin(el), cos(el) * sin(az)), o = vec3(0.0, RE + 30.0, 0.0); float b = dot(o, d), c = dot(o, o), L = -b + sqrt(b * b - c + RA * RA), D = b * b - c + RE * RE; if (b < 0.0 && D > 0.0) L = -b - sqrt(D);
  float mu = dot(d, uS), pR = 0.0597 * (1.0 + mu * mu), g = 0.78, pM = 0.1194 * (1.0 - g * g) * (1.0 + mu * mu) / ((2.0 + g * g) * pow(max(1.0 + g * g - 2.0 * g * mu, 1e-4), 1.5)); vec3 I = vec3(0.0), O = vec3(0.0), J = vec3(0.0); float a = 0.0;
  for (int i = 0; i < 30; i++) { float e = float(i + 1) / 30.0; e *= e; float m = (a + e) * 0.5 * L, ds = (e - a) * L; vec3 p = o + d * m, n = dn(length(p) - RE); O += n * ds * 0.5; vec3 T = tr(O), s = sunT(p); O += n * ds * 0.5; I += T * s * (bR * n.x * pR + 7.0e-6 * uHz * n.y * pM) * ds; J += T * (bR * n.x + 7.0e-6 * uHz * n.y) * ds * sunT(vec3(0.0, RE + max(length(p) - RE, 0.0) + 22000.0, 0.0)) * 0.05; a = e; }
  gl_FragColor = vec4(max(I * 20.0 + J * 14.0, 0.0), 1.0); }`;
const DOME = `precision highp float; varying vec3 vD; uniform sampler2D uT; uniform vec3 uS, uG; uniform float uGn, uC, uTm;
float hk(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); } float vk(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hk(i), hk(i + vec2(1.0, 0.0)), f.x), mix(hk(i + vec2(0.0, 1.0)), hk(i + vec2(1.0, 1.0)), f.x), f.y); } float fk(vec2 p){ return vk(p) * 0.5 + vk(p * 2.1 + 3.7) * 0.27 + vk(p * 4.3 + 9.1) * 0.15 + vk(p * 8.9) * 0.08; }
vec3 sky(vec3 d){ float el = max(asin(clamp(d.y, -1.0, 1.0)), 0.0016); return texture2D(uT, vec2(fract(atan(d.z, d.x) / 6.2831853), 0.5 + 0.5 * sqrt(el / 1.5707963))).rgb; }
void main(){ vec3 d = normalize(vD), c = sky(d); float sa = acos(clamp(dot(d, uS), -1.0, 1.0)); c += uG * (smoothstep(0.0072, 0.0060, sa) * 16.0 + 0.55 * exp(-sa * 34.0) + 0.09 * exp(-sa * 8.0)) * smoothstep(-0.004, 0.004, d.y);
  if (d.y > 0.004 && uC > 0.0) { float R = 6371000.0, b = d.y * R; vec2 sx = normalize(uS.xz + 1e-5); vec3 hz = sky(normalize(vec3(uS.x, 0.05, uS.z))), up = sky(vec3(0.0, 1.0, 0.0));
    float L1 = -b + sqrt(b * b + 2.0 * R * 8600.0); vec2 p = d.xz * L1 / 9000.0 + uTm * vec2(0.0011, 0.0), w = vec2(fk(p * 0.35 + 3.0), fk(p * 0.35 + 11.0)) - 0.5, q = mat2(0.86, 0.5, -0.5, 0.86) * (p + w * 1.3) * vec2(0.42, 2.1); float f = fk(q) * 0.62 + fk(q * vec2(2.7, 3.6) + 5.0) * 0.38, ci = smoothstep(0.47, 0.80, f + 0.16 * (vk(p * 0.21) - 0.5)) * exp(-L1 / 170000.0) * uC; c = mix(c, hz * 0.8 + uG * (0.10 + 0.5 * exp(-sa * 3.0)) + up * 0.5, ci * 0.75);
    float L2 = -b + sqrt(b * b + 2.0 * R * 1500.0); vec2 g = d.xz * L2 / 2600.0 + uTm * vec2(0.0032, 0.0009); g += (vec2(vk(g * 0.6 + 7.0), vk(g * 0.6 + 19.0)) - 0.5) * 1.1; float cov = smoothstep(0.42, 0.72, vk(g * 0.16 + 4.0)), n0 = fk(g * 0.9), n1 = fk(g * 0.9 + sx * 0.16), cu = smoothstep(0.52, 0.70, n0 + 0.18 * (cov - 0.62)) * exp(-L2 / 60000.0) * uC, e = clamp((n0 - n1) * 5.0 + 0.35, 0.0, 1.0); c = mix(c, up * 0.42 + hz * 0.30 + uG * e * (0.16 + 0.8 * exp(-sa * 4.0)), cu * 0.88); }
  gl_FragColor = vec4(c * uGn, 1.0);
  #include <tonemapping_fragment>
  #include <${THREE.ShaderChunk.colorspace_fragment ? 'colorspace_fragment' : 'encodings_fragment'}>
}`;
const half = (h) => { const e = (h >> 10) & 31, f = h & 1023, v = e ? (e === 31 ? 65504 : 2 ** (e - 15) * (1 + f / 1024)) : 2 ** -14 * (f / 1024); return h & 32768 ? -v : v; };
export class Sky {
  constructor(renderer, { haze = 1, clouds = 1, exposure = 1, radius = 900 } = {}) {
    this.r = renderer; this.dir = new THREE.Vector3(1, 0, 0); this.sun = new THREE.Color(); this.zenith = new THREE.Color(); this.horizon = new THREE.Color(); this.ground = new THREE.Color(); this.sunK = 1; this.hemiK = 1; this.exposure = exposure; this.haze = haze;
    this.rt = new THREE.WebGLRenderTarget(256, 160, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, depthBuffer: false });
    this.lm = new THREE.ShaderMaterial({ uniforms: { uS: { value: this.dir }, uHz: { value: haze } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: SCAT, depthTest: false, depthWrite: false }); this.sc = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.lm); q.frustumCulled = false; this.sc.add(q); this.cam = new THREE.Camera();
    this.m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: { value: this.rt.texture }, uS: { value: this.dir }, uG: { value: new THREE.Vector3() }, uGn: { value: 1 }, uC: { value: clouds }, uTm: { value: 0 } }, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }', fragmentShader: DOME });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = -10; this.set(20, 90);
  }
  // the light left in a sunbeam that reaches the ground from this height
  through(el) { const RE = 6371e3, RA = 6451e3, s = Math.sin(el), c = Math.cos(el), L = -RE * s + Math.sqrt(RE * RE * s * s - RE * RE + RA * RA); let o = [0, 0, 0], a = 0; for (let i = 1; i <= 64; i++) { const b = (i / 64) ** 2 * L, m = (a + b) / 2, h = Math.hypot(RE + m * s, m * c) - RE; if (h < -400) return [0, 0, 0]; o[0] += Math.exp(-Math.max(h, 0) / 8000) * (b - a); o[1] += Math.exp(-Math.max(h, 0) / 1200) * (b - a); o[2] += Math.max(0, 1 - Math.abs(h - 25e3) / 15e3) * (b - a); a = b; } return [[7.4e-6, 1.8e-6], [13.56e-6, 1.55e-6], [30e-6, 0.1e-6]].map(([r, z]) => Math.exp(-(r * o[0] + 7.7e-6 * this.haze * o[1] + z * o[2]))); }
  set(height, bearing = 90) {
    const el = height * Math.PI / 180, az = (bearing - 90) * Math.PI / 180; this.dir.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)); const r = this.r, p = r.getRenderTarget(), t = r.toneMapping, ac = r.autoClear; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(this.rt); r.render(this.sc, this.cam); const px = new Uint16Array(4), rd = (u, v) => { r.readRenderTargetPixels(this.rt, u, v, 1, 1, px); return [0, 1, 2].map((i) => half(px[i])); }; const Z = rd(8, 158), sx = Math.round(((az / 6.2831853 + 1) % 1) * 255), A = rd(sx, 92), B = rd((sx + 128) % 256, 92); r.setRenderTarget(p); r.toneMapping = t; r.autoClear = ac;
    // the eye opens up in the dark: one exposure for the whole picture
    const lum = 0.35 * Z[2] + 0.25 * (A[0] + A[1] + A[2]) / 3 + 0.4 * (B[0] + B[1] + B[2]) / 3 + 0.02, g = this.gain = this.exposure * 0.42 / Math.pow(lum, 0.72); const s = this.through(Math.max(el, -0.006)), vis = Math.min(1, Math.max(0, (el + 0.012) / 0.02));
    this.m.uniforms.uGn.value = g; this.m.uniforms.uG.value.set(s[0], s[1], s[2]).multiplyScalar(vis * 1.6); const mx = Math.max(...s, 1e-6); this.sun.setRGB(s[0] / mx, s[1] / mx, s[2] / mx); this.sunK = mx * vis * g * 5.0; const col = (c, a, k) => { const m = Math.max(...a, 1e-6); c.setRGB(a[0] / m, a[1] / m, a[2] / m); return m * k; };
    const zz = [0, 1, 2].map((i) => Z[i] * 0.6 + (A[i] + B[i]) * 0.2); this.hemiK = col(this.zenith, zz, g * 7.0); const hh = [0, 1, 2].map((i) => A[i] * 0.5 + B[i] * 0.5), hk = col(this.horizon, hh, g); this.horizon.multiplyScalar(Math.min(1, hk)); this.ground.setRGB(0.20 + 0.35 * s[0] * vis, 0.18 + 0.28 * s[1] * vis, 0.16 + 0.20 * s[2] * vis); return this;
  }
  update(t) { this.m.uniforms.uTm.value = t; }
}
