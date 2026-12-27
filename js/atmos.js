// Beyond the Horizon · the air itself: how light is scattered, dimmed and coloured on its way through a real atmosphere, worked out into three small
// tables (after Hillaire 2020), for two lights at once: the Wanderer, twelve degrees up, and the Sun, still under the horizon. Kilometres.
// Everything that has to sit in this air (land, sea, cloud, sky) asks the same tables, so nothing has an edge where one thing ends and the next begins.
import * as THREE from 'three';

export const RG = 6371, RT = 6471;
// clean air, ozone, the ordinary dust of a coast, and the smoke of a burning continent, which lies low and swallows blue
export const MEDIUM = `const float RG = 6371.0, RT = 6471.0; const vec3 bR = vec3(5.802, 13.558, 33.1) * 1e-3, bO = vec3(0.650, 1.881, 0.085) * 1e-3; const float bM = 4.0e-3, HR = 8.0, HM = 1.2;
uniform vec3 uSmS, uSmE; uniform vec2 uSmH;      // smoke: scattering, extinction at the ground (1/km); its scale height, and how blue the clear air is allowed to be
void medium(float h, out vec3 sR, out vec3 sM, out vec3 sS, out vec3 ex){ h = max(h, 0.0); float dR = exp(-h / HR), dM = exp(-h / HM), dS = exp(-h / uSmH.x), dO = max(0.0, 1.0 - abs(h - 25.0) / 15.0); sR = bR * dR * uSmH.y; sM = vec3(bM * dM); sS = uSmS * dS; ex = bR * dR + vec3(bM * 1.11 * dM) + uSmE * dS + bO * dO; }
float tTop(float r, float mu){ return max(0.0, -r * mu + sqrt(max(0.0, r * r * (mu * mu - 1.0) + RT * RT))); }
float tGround(float r, float mu){ float D = r * r * (mu * mu - 1.0) + RG * RG; if (mu >= 0.0 || D < 0.0) return -1.0; float t = -r * mu - sqrt(D); return t < 0.0 ? -1.0 : t; }
vec2 trUV(float r, float mu){ float H = sqrt(RT * RT - RG * RG), rho = sqrt(max(0.0, r * r - RG * RG)), d = tTop(r, mu), a = RT - r, b = rho + H; return vec2((d - a) / (b - a), rho / H); }
`;
const QUAD_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const LIT = `uniform sampler2D uTr, uMs; uniform vec3 uE1, uE2, uL1, uL2;
vec3 trans(float r, float mu){ if (tGround(r, mu) > 0.0) return vec3(0.0); return texture2D(uTr, trUV(r, mu)).rgb; }
// the edge of the planet cuts a light off softly, because the light is a disc
vec3 reach(float r, float mu, float soft){ float hz = -sqrt(max(0.0, 1.0 - RG * RG / (r * r))); return texture2D(uTr, trUV(r, max(mu, hz + 0.0015))).rgb * smoothstep(hz - soft, hz + soft, mu); }
vec3 msc(float h, float mu){ return texture2D(uMs, vec2(mu * 0.5 + 0.5, clamp(sqrt(max(h, 0.0) / 100.0), 0.0, 1.0)) * (31.0 / 32.0) + 0.5 / 32.0).rgb; }
float phR(float c){ return 0.0596831 * (1.0 + c * c); }
float phM(float c, float g){ float k = 1.0 + g * g - 2.0 * g * c; return 0.1193662 * (1.0 - g * g) * (1.0 + c * c) / ((2.0 + g * g) * k * sqrt(k)); }
`;
const TR_FS = `${MEDIUM} varying vec2 vUv; void main(){ float H = sqrt(RT * RT - RG * RG), rho = H * vUv.y, r = sqrt(rho * rho + RG * RG), a = RT - r, b = rho + H, d = a + vUv.x * (b - a), mu = d < 1e-4 ? 1.0 : clamp((H * H - rho * rho - d * d) / (2.0 * r * d), -1.0, 1.0); vec3 t = vec3(0.0), x, y, z, e; float n = 48.0, p = 0.0; for (float i = 0.0; i < 48.0; i++){ float q = pow((i + 1.0) / n, 1.6) * d, m = (q + p) * 0.5, rr = sqrt(r * r + m * m + 2.0 * r * mu * m); medium(rr - RG, x, y, z, e); t += e * (q - p); p = q; } gl_FragColor = vec4(exp(-t), 1.0); }`;
const MS_FS = `${MEDIUM} ${LIT} varying vec2 vUv; void main(){ float mus = ((vUv.x - 0.5 / 32.0) * 32.0 / 31.0) * 2.0 - 1.0, v = clamp((vUv.y - 0.5 / 32.0) * 32.0 / 31.0, 0.0, 1.0), h = v * v * 100.0, r = RG + max(h, 0.01); vec3 sd = vec3(sqrt(max(0.0, 1.0 - mus * mus)), mus, 0.0), L = vec3(0.0), F = vec3(0.0);
  for (int i = 0; i < 8; i++) for (int j = 0; j < 8; j++){ float th = 6.2831853 * (float(i) + 0.5) / 8.0, c = 1.0 - 2.0 * (float(j) + 0.5) / 8.0, s = sqrt(1.0 - c * c); vec3 d = vec3(cos(th) * s, c, sin(th) * s); float tg = tGround(r, c), tm = tg > 0.0 ? tg : tTop(r, c), p = 0.0; vec3 T = vec3(1.0), l = vec3(0.0), f = vec3(0.0);
    for (int k = 0; k < 20; k++){ float q = pow(float(k + 1) / 20.0, 1.7) * tm, dt = q - p, m = (q + p) * 0.5; p = q; vec3 P = vec3(0.0, r, 0.0) + d * m; float rr = length(P), hh = rr - RG, ms = dot(P, sd) / rr; vec3 a, b, e, x; medium(hh, a, b, x, e); vec3 sc = a + b + x, st = exp(-e * dt), sT = reach(rr, ms, 0.02); l += T * (sc * sT * 0.0795775) * (1.0 - st) / max(e, 1e-7); f += T * sc * (1.0 - st) / max(e, 1e-7); T *= st; }
    if (tg > 0.0){ vec3 P = vec3(0.0, r, 0.0) + d * tg; float ms = dot(normalize(P), sd); l += T * reach(RG + 0.01, ms, 0.02) * max(ms, 0.0) * 0.12 / 3.14159; } L += l / 64.0; F += f / 64.0; }
  gl_FragColor = vec4(L / (1.0 - min(F, vec3(0.97))), 1.0); }`;
// azimuth all the way round (0 = along +x), elevation squeezed towards the horizon, where everything happens
export const SKYMAP = `uniform sampler2D uSky; uniform float uAlt;
vec2 skyUV(vec3 d){ float r = RG + max(uAlt, 0.002), hz = 3.14159265 - asin(clamp(RG / r, 0.0, 1.0)), z = acos(clamp(d.y, -1.0, 1.0)); float v = z < hz ? 0.5 - 0.5 * sqrt(max(0.0, 1.0 - z / hz)) : 0.5 + 0.5 * sqrt(max(0.0, (z - hz) / (3.14159265 - hz))); return vec2(atan(d.z, d.x) / 6.2831853, clamp(v, 0.5 / 160.0, 1.0 - 0.5 / 160.0)); }
vec3 skyL(vec3 d){ vec2 u = skyUV(d); return texture2D(uSky, u).rgb; }
// how much of each air lies between two heights, over a path of d km
vec3 tauSeg(float h0, float h1, float d){ h0 = max(h0, 0.0); h1 = max(h1, 0.0); float k = h1 - h0; vec3 H = vec3(HR, HM, uSmH.x), a = exp(-h0 / H), b = exp(-h1 / H); vec3 I = abs(k) < 0.004 ? (a + b) * 0.5 : H * (a - b) / k; I *= d; return bR * I.x + vec3(bM * 1.11 * I.y) + uSmE * I.z; }
// something of colour c, d km away along V, standing at height h1: the air dims it and adds its own light. onG: it is the ground, so the table's own path ends exactly there
vec3 airOver(vec3 c, vec3 V, float d, float h1, float onG){ vec3 T = exp(-tauSeg(uAlt, h1, d)), L = skyL(V); if (onG < 0.5){ float r = RG + max(uAlt, 0.002), g = tGround(r, V.y), D = g > 0.0 ? g : min(tTop(r, V.y), 220.0), he = g > 0.0 ? 0.0 : uAlt + V.y * D + D * D / (2.0 * RG); vec3 F = exp(-tauSeg(uAlt, he, D)); L *= clamp((1.0 - T) / max(1.0 - F, 1e-4), 0.0, 1.0); } return c * T + L; }
`;
const SKY_FS = `${MEDIUM} ${LIT} varying vec2 vUv; uniform float uAlt; uniform vec2 uG; void main(){ float r = RG + max(uAlt, 0.002), hz = 3.14159265 - asin(clamp(RG / r, 0.0, 1.0)), v = vUv.y, z; if (v < 0.5){ float c = 1.0 - 2.0 * v; z = hz * (1.0 - c * c); } else { float c = 2.0 * v - 1.0; z = hz + (3.14159265 - hz) * c * c; } float ph = vUv.x * 6.2831853, mu = cos(z), s = sin(z); vec3 d = vec3(cos(ph) * s, mu, sin(ph) * s); float tg = tGround(r, mu), tm = tg > 0.0 ? tg : tTop(r, mu), p = 0.0, n1 = dot(d, uL1), n2 = dot(d, uL2); vec3 T = vec3(1.0), L = vec3(0.0);
  for (int k = 0; k < 40; k++){ float q = pow(float(k + 1) / 40.0, 2.1) * tm, dt = q - p, m = (q + p) * 0.5; p = q; vec3 P = vec3(0.0, r, 0.0) + d * m; float rr = length(P), hh = rr - RG, m1 = dot(P, uL1) / rr, m2 = dot(P, uL2) / rr; vec3 a, b, e, x; medium(hh, a, b, x, e); vec3 st = exp(-e * dt), t1 = reach(rr, m1, 0.02), t2 = reach(rr, m2, 0.005);
    vec3 S = uE1 * (t1 * (a * phR(n1) + b * phM(n1, 0.80) + x * (0.72 * phM(n1, uG.x) + 0.28 * phM(n1, uG.y))) + msc(hh, m1) * (a + b + x)) + uE2 * (t2 * (a * phR(n2) + b * phM(n2, 0.80) + x * (0.72 * phM(n2, uG.x) + 0.28 * phM(n2, uG.y))) + msc(hh, m2) * (a + b + x));
    L += T * S * (1.0 - st) / max(e, 1e-7); T *= st; } gl_FragColor = vec4(max(L, vec3(0.0)), 1.0); }`;

// the uniforms that things outside this file may already hold in their hands before there is any air to look up (see thinFog in site.js)
export const HELD = { uAirMix: { value: 0 }, uSmS: { value: new THREE.Vector3() }, uSmE: { value: new THREE.Vector3() }, uSmH: { value: new THREE.Vector2(1, 1) }, uSky: { value: null }, uAlt: { value: 0.01 } };
export function createAtmos(renderer, o = {}) {
  const v3 = (a) => new THREE.Vector3(...a), O = { smS: [0.105, 0.118, 0.120], smE: [0.112, 0.152, 0.205], smH: 0.95, ray: 0.55, E1: [1.5, 1.46, 1.44], E2: [0.9, 0.9, 0.9], g: [0.72, 0.05], ...o };
  const rt = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
  const tr = rt(256, 64), ms = rt(32, 32), sky = rt(288, 160); sky.texture.wrapS = THREE.RepeatWrapping;
  const U = { uSmS: { value: v3(O.smS) }, uSmE: { value: v3(O.smE) }, uSmH: { value: new THREE.Vector2(O.smH, O.ray) }, uTr: { value: tr.texture }, uMs: { value: ms.texture }, uSky: { value: sky.texture }, uAlt: { value: 0.01 }, uE1: { value: v3(O.E1) }, uE2: { value: v3(O.E2) }, uL1: { value: new THREE.Vector3(1, 0.2, 0).normalize() }, uL2: { value: new THREE.Vector3(0, -0.1, -1).normalize() }, uG: { value: new THREE.Vector2(...O.g) } };
  if (o.held) for (const k in o.held) if (U[k]) { o.held[k].value = U[k].value; U[k] = o.held[k]; }
  const mk = (f) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: QUAD_VS, fragmentShader: f, depthTest: false, depthWrite: false }), M = [mk(TR_FS), mk(MS_FS), mk(SKY_FS)];
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), M[0]), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); q.frustumCulled = false; sc.add(q); let fresh = true;
  const draw = (m, t) => { q.material = m; const a = renderer.getRenderTarget(), c = renderer.autoClear, s = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false; renderer.setRenderTarget(t); renderer.render(sc, cam); renderer.setRenderTarget(a); renderer.autoClear = c; renderer.shadowMap.autoUpdate = s; };
  // light that reaches a point h km up from direction with sine mu, on the processor (for the lamps that light the hero)
  const tau = (h, mu, out = new THREE.Vector3()) => { const r = RG + h; const b = r * mu, D = b * b - (r * r - RT * RT), G = b * b - (r * r - RG * RG); if (mu < 0 && G > 0) return out.set(0, 0, 0); const d = -b + Math.sqrt(D), t = [0, 0, 0], R = [5.802e-3, 13.558e-3, 33.1e-3], Oz = [0.65e-3, 1.881e-3, 0.085e-3], E = U.uSmE.value.toArray(); let p = 0; for (let i = 0; i < 40; i++) { const x = Math.pow((i + 1) / 40, 1.8) * d, m = (x + p) / 2, dt = x - p; p = x; const hh = Math.max(0, Math.sqrt(r * r + m * m + 2 * r * mu * m) - RG), a = Math.exp(-hh / 8), c = Math.exp(-hh / 1.2) * 4.44e-3, s = Math.exp(-hh / U.uSmH.value.x), oz = Math.max(0, 1 - Math.abs(hh - 25) / 15); for (let k = 0; k < 3; k++) t[k] += (R[k] * a + c + E[k] * s + Oz[k] * oz) * dt; } return out.set(Math.exp(-t[0]), Math.exp(-t[1]), Math.exp(-t[2])); };
  return { U, tau, sky, tr, touch() { fresh = true; }, update(alt, l1, l2) { U.uAlt.value = Math.max(0.002, alt); U.uL1.value.copy(l1); U.uL2.value.copy(l2); if (window.__bthSkip) return; if (fresh) { fresh = false; draw(M[0], tr); draw(M[1], ms); } draw(M[2], sky); } };
}
