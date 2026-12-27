// Beyond the Horizon · ground you can fall toward from orbit and then walk on, with no loading in between.
//
// The surface is a sum of height fields: real elevation models where they exist, and seamless tiles laid at several sizes
// (a crater field looks the same at 4 km and at 200 m, which is how real ones behave). The same numbers drive the mesh, the
// light and the hero's feet. Drawing uses nested square rings round the camera, each twice as coarse as the one inside it,
// wrapped on the true curve of the world. For every tile the steepest horizon toward the Sun is baked once, so shadows of
// everything from a 40 km mountain down to a pebble are right for any height of the Sun and cost one texture read.
import * as THREE from 'three';

const V2 = THREE.Vector2, V3 = THREE.Vector3, V4 = THREE.Vector4;
const url = (f) => new URL('../../data/tiles/' + f + '.bin', import.meta.url).href;
const cache = new Map();

// ---------------- height files ----------------
export function loadTile(name) {
  if (!cache.has(name)) cache.set(name, (async () => {
    const r = await fetch(url(name)); if (!r.ok) throw new Error(name + ' ' + r.status); const b = await r.arrayBuffer(), dv = new DataView(b), W = dv.getUint16(4, true), H = dv.getUint16(6, true), bits = dv.getUint8(8), hasM = dv.getUint8(9), lo = dv.getFloat32(12, true), hi = dv.getFloat32(16, true);
    const raw = new Uint8Array(await new Response(new Blob([new Uint8Array(b, 20)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()), n = W * H, q = new Int32Array(n), h = new Float32Array(n), k = (hi - lo) / ((1 << bits) - 1);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const z = raw[i] | (raw[n + i] << 8), d = (z >>> 1) ^ -(z & 1); q[i] = d + (y ? (x ? q[i - W] + q[i - 1] - q[i - W - 1] : q[i - W]) : (x ? q[i - 1] : 0)); h[i] = lo + q[i] * k; }
    let mask = null; if (hasM) { mask = new Uint8Array(n); for (let y = 0, i = 0; y < H; y++) { let v = 0; for (let x = 0; x < W; x++, i++) { v = (v + raw[n * 2 + i]) & 15; mask[i] = v * 17; } } }
    return { name, W, H, h, mask };
  })());
  return cache.get(name);
}
function mips(h, W, H) { const L = [{ W, H, h }]; while (W > 1 && H > 1) { const w = W >> 1, k = H >> 1, o = new Float32Array(w * k), p = L[L.length - 1].h; for (let y = 0; y < k; y++) for (let x = 0; x < w; x++) { const a = y * 2 * W + x * 2; o[y * w + x] = (p[a] + p[a + 1] + p[a + W] + p[a + W + 1]) * 0.25; } L.push({ W: w, H: k, h: o }); W = w; H = k; } return L; }
// a height is stored as a coarse and a fine half-float: together they keep centimetres on a 4 km mountain, and still filter linearly
const STEP = 32;
function heightTex(M, wrap, scale) {
  const lv = M.map(({ W, H, h }) => { const o = new Uint16Array(W * H * 2), f = THREE.DataUtils.toHalfFloat; for (let i = 0; i < W * H; i++) { const v = h[i] * scale, c = Math.floor(v / STEP); o[i * 2] = f(c); o[i * 2 + 1] = f(v - c * STEP); } return { data: o, width: W, height: H }; });
  const t = new THREE.DataTexture(lv[0].data, lv[0].width, lv[0].height, THREE.RGFormat, THREE.HalfFloatType); t.mipmaps = lv; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t;
}

// ---------------- light baked per tile: slope (rg), stones or fresh ground (b), horizon toward the Sun or open sky (a) ----------------
const BAKE = `precision highp float; precision highp sampler2D; varying vec2 vUv; uniform sampler2D uH, uM; uniform vec2 uN; uniform vec2 uD; uniform float uRes, uSteps, uSky, uWrap;
float hh(ivec2 p){ ivec2 n = ivec2(uN); if (uWrap > 0.5) p = ((p % n) + n) % n; else p = clamp(p, ivec2(0), n - 1); vec2 t = texelFetch(uH, p, 0).rg; return t.r * ${STEP}.0 + t.g; }
float hs(vec2 p, float l){ vec2 t = textureLod(uH, p / uN, l).rg; return t.r * ${STEP}.0 + t.g; }
void main(){ vec2 q = vUv * uN; ivec2 p = ivec2(q); float h = hh(p); vec2 s = vec2(hh(p + ivec2(1, 0)) - hh(p - ivec2(1, 0)), hh(p + ivec2(0, 1)) - hh(p - ivec2(0, 1))) / (2.0 * uRes); float a;
  if (uSky > 0.5) { a = 0.0; for (int i = 0; i < 12; i++) { float an = (float(i) + 0.5) / 12.0 * 6.2831853, m = 0.0, t = 1.0; vec2 d = vec2(cos(an), sin(an)); for (int k = 0; k < 9; k++) { m = max(m, (hs(q + d * t, max(0.0, log2(t) - 1.5)) - h) / (t * uRes)); t *= 1.65; } a += 1.0 - m / sqrt(1.0 + m * m); } a /= 12.0; }
  else { float m = -1.0, t = 1.0; for (int k = 0; k < 90; k++) { if (t > uSteps) break; float v = (hs(q + uD * t, max(0.0, log2(t) - 4.0)) - h) / (t * uRes); m = max(m, v); t = t * 1.06 + 0.45; } a = m; }
  gl_FragColor = vec4(s, texelFetch(uM, p, 0).r, a); }`;
function baker(renderer) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: BAKE, depthTest: false, depthWrite: false, uniforms: { uH: { value: null }, uM: { value: null }, uN: { value: new V2() }, uD: { value: new V2() }, uRes: { value: 1 }, uSteps: { value: 400 }, uSky: { value: 0 }, uWrap: { value: 1 } } });
  const sc = new THREE.Scene(), qd = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); qd.frustumCulled = false; sc.add(qd);
  return { run(o) { const u = m.uniforms; u.uH.value = o.ht; u.uM.value = o.mt; u.uN.value.set(o.W, o.H); u.uD.value.copy(o.dir); u.uRes.value = o.res; u.uSky.value = o.sky ? 1 : 0; u.uWrap.value = o.wrap ? 1 : 0; u.uSteps.value = o.wrap ? o.W * 0.6 : o.W;
    const rt = new THREE.WebGLRenderTarget(o.W, o.H, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false, wrapS: o.wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, wrapT: o.wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, anisotropy: 8 }); rt.texture.colorSpace = THREE.NoColorSpace;
    const p = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(p); renderer.autoClear = ac; return rt; }, done() { m.dispose(); qd.geometry.dispose(); } };
}

// what the shadow sampler reads until the sun's first shadow map is drawn: it has to be a depth picture, or the card refuses the whole draw
let none = null; const noShadow = () => { if (!none) { none = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType); none.compareFunction = THREE.LessEqualCompare; none.needsUpdate = true; } return none; };

// ---------------- shared light for ground and stones ----------------
export const LIGHT = `
uniform vec3 uSun, uSunC, uAmb, uBounce, uSkyC, uFogC, uShine, uShineC; uniform vec4 uFog; uniform float uKind, uT;
uniform highp sampler2DShadow uSM; uniform mat4 uSMat; uniform float uSOn, uSPx;
float smap(vec3 w, vec3 n){ if (uSOn < 0.5) return 1.0; vec4 c = uSMat * vec4(w + n * 0.02, 1.0); vec3 p = c.xyz / c.w; vec2 e = abs(p.xy - 0.5); float ed = max(e.x, e.y); if (ed > 0.5 || p.z > 1.0) return 1.0; float s = 0.0, r = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831853;
  for (int i = 0; i < 9; i++) { float a = r + float(i) * 2.399963, q = sqrt((float(i) + 0.5) / 9.0) * 1.7; s += texture(uSM, vec3(p.xy + vec2(cos(a), sin(a)) * q * uSPx, p.z - 0.0009)); } return mix(s / 9.0, 1.0, smoothstep(0.42, 0.5, ed)); }
// bare worlds: old broken ground sends light back the way it came, so it is flat toward the limb and flares round your own shadow
vec3 bare(vec3 alb, float mu0, float mu, float cp){ float a = acos(clamp(cp, -1.0, 1.0)), ls = 2.0 * mu0 / (mu0 + max(mu, 0.02) + 0.02); return alb * mix(mu0, ls * 0.5, 0.55) * (0.50 + 0.50 * exp(-a * 1.0)) * (1.0 + 0.45 * exp(-a * 11.0)) * 1.55; }
#ifdef LAMPS
uniform vec3 uLp, uLd, uLc; uniform vec4 uPp[6]; uniform vec3 uPc[6];
vec3 lamps(vec3 alb, vec3 P, vec3 N, vec3 Vd, float gl){ vec3 d = uLp - P; float r2 = dot(d, d) + 0.05; vec3 l = d * inversesqrt(r2); float k = smoothstep(0.70, 0.94, dot(-l, uLd)) / (1.0 + r2 * 0.030); vec3 c = alb * uLc * k * max(dot(N, l), 0.0); vec3 h = normalize(l + Vd); c += uLc * k * gl * pow(max(dot(N, h), 0.0), 50.0) * 0.35;
  for (int i = 0; i < 6; i++) { vec3 q = uPp[i].xyz - P; float s2 = dot(q, q); vec3 m = q * inversesqrt(s2 + 1e-3); float w = uPp[i].w; c += alb * uPc[i] * max(dot(N, m) * 0.75 + 0.25, 0.0) / (1.0 + s2 / (w * w)); } return c; }
#endif
vec3 lit(vec3 alb, vec3 N, vec3 G, vec3 U, vec3 Vd, float sun, float sky, float gloss){
  float mu0 = max(dot(N, uSun), 0.0), mu = max(dot(G, Vd), 0.0), cp = dot(uSun, Vd); vec3 c;
  if (uKind < 0.5) c = bare(alb, mu0, mu, cp) * uSunC * sun; else c = alb * mu0 * uSunC * sun;
  float up = 0.5 + 0.5 * dot(N, U);
  c += alb * (uAmb * mix(0.35, 1.0, up) * sky + uBounce * (1.0 - up) + uSkyC * up * sky);
  c += alb * uShineC * max(dot(N, uShine), 0.0);
  if (gloss > 0.0) { vec3 H = normalize(uSun + Vd); float nh = max(dot(N, H), 0.0), f = 0.03 + 0.97 * pow(1.0 - max(dot(H, Vd), 0.0), 5.0); c += uSunC * sun * gloss * f * (pow(nh, 60.0) * 3.0 + pow(nh, 900.0) * 30.0) * step(0.0, dot(G, uSun)); }
  return c; }
vec3 air(vec3 c, vec3 P, float camH){ if (uFog.x <= 0.0) return c; float d = length(P), dh = P.y / uFog.y; float k = abs(dh) > 1e-3 ? (1.0 - exp(-dh)) / dh : 1.0; float t = uFog.x * exp(-max(camH, 0.0) / uFog.y) * d * k; vec3 T = exp(-t * uFogC.xyz); return c * T; }
`;

const NOI = 64;
function noise64() { let s = 12345; const r = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; const a = new Uint8Array(NOI * NOI), o = new Float32Array(NOI * NOI); for (let i = 0; i < a.length; i++) o[i] = r(); const at = (x, y) => o[((y + NOI) % NOI) * NOI + (x + NOI) % NOI]; for (let y = 0; y < NOI; y++) for (let x = 0; x < NOI; x++) a[y * NOI + x] = Math.round(255 * (at(x, y) * 0.5 + (at(x + 1, y) + at(x - 1, y) + at(x, y + 1) + at(x, y - 1)) * 0.125)); return a; }

/* cfg: R (m) radius · layers [{t tile, s size m, a amplitude, o [u,v], m lowest share when faded, out: only outside elevation models, not: index of model it stays out of}]
        macro [{t file, s size m, c [x,z], k gain, fade}] · color: GLSL  vec3 ground(vec2 W, float h, vec2 slope, float stones, float mu, out float gloss, out vec3 glow) */
export async function createTerrain(renderer, cfg, { sun, q = 1, globe = null, frame = null }) {
  const R = cfg.R, org = cfg.org || [0, 0], L = cfg.layers.map((l) => ({ ...l, o: [l.o[0] + org[0] / l.s, l.o[1] + org[1] / l.s].map((v) => v - Math.floor(v)), n: [l.o[1] + org[0] / (l.s * 41), l.o[0] + org[1] / (l.s * 41)] })), MC = (cfg.macro || []).map((m) => ({ ...m, c: [m.c[0] - org[0], m.c[1] - org[1]] })), tiles = {}, names = [...new Set([...L.map((l) => l.t), ...MC.map((m) => m.t)])];
  await Promise.all(names.map(async (n) => (tiles[n] = await loadTile(n))));
  const bk = baker(renderer), blankM = new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat); blankM.needsUpdate = true;
  const sd = new V2(sun.x, sun.z).normalize(), T = {}, junk = [blankM];
  for (const n of names) {
    const t = tiles[n], mac = MC.some((m) => m.t === n), M = mips(t.h, t.W, t.H), size = mac ? MC.find((m) => m.t === n).s : 1, sc = mac ? 1 : 1024;            // tiles are kept in thousandths of their width
    const ht = heightTex(M, !mac, sc); let mt = blankM; if (t.mask) { mt = new THREE.DataTexture(t.mask, t.W, t.H, THREE.RedFormat); mt.needsUpdate = true; }
    if (!t.mask) { mt = new THREE.DataTexture(new Uint8Array(t.W * t.H), t.W, t.H, THREE.RedFormat); mt.needsUpdate = true; }
    const rt = bk.run({ ht, mt, W: t.W, H: t.H, dir: sd, res: mac ? size / t.W : 1024 / t.W, sky: cfg.diffuse, wrap: !mac });
    T[n] = { M, ht, rt, W: t.W, H: t.H, sc, mac }; junk.push(ht, mt, rt); await new Promise((r) => setTimeout(r, 0));
  }
  bk.done();
  const nz = noise64(), nT = new THREE.DataTexture(nz, NOI, NOI, THREE.RedFormat); nT.wrapS = nT.wrapT = THREE.RepeatWrapping; nT.magFilter = THREE.LinearFilter; nT.minFilter = THREE.LinearMipmapLinearFilter; nT.generateMipmaps = true; nT.needsUpdate = true; junk.push(nT);

  // ---------------- the same surface, on the CPU ----------------
  function bil(m, u, v, wrap) { const x = u * m.W - 0.5, y = v * m.H - 0.5, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi; let x0, x1, y0, y1; if (wrap) { const w = m.W - 1, h = m.H - 1; x0 = xi & w; x1 = (xi + 1) & w; y0 = yi & h; y1 = (yi + 1) & h; } else { x0 = Math.min(m.W - 1, Math.max(0, xi)); x1 = Math.min(m.W - 1, Math.max(0, xi + 1)); y0 = Math.min(m.H - 1, Math.max(0, yi)); y1 = Math.min(m.H - 1, Math.max(0, yi + 1)); }
    const a = m.h, r0 = y0 * m.W, r1 = y1 * m.W; return (a[r0 + x0] * (1 - fx) + a[r0 + x1] * fx) * (1 - fy) + (a[r1 + x0] * (1 - fx) + a[r1 + x1] * fx) * fy; }
  function lodS(t, u, v, lod, wrap) { lod = Math.min(t.M.length - 1, Math.max(0, lod)); const i = Math.floor(lod), f = lod - i, a = bil(t.M[i], u, v, wrap); return f > 0.001 && i + 1 < t.M.length ? a + (bil(t.M[i + 1], u, v, wrap) - a) * f : a; }
  const nS = (u, v) => { const x = u * NOI - 0.5, y = v * NOI - 0.5, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, g = (a, b) => nz[(b & 63) * NOI + (a & 63)] / 255; return (g(xi, yi) * (1 - fx) + g(xi + 1, yi) * fx) * (1 - fy) + (g(xi, yi + 1) * (1 - fx) + g(xi + 1, yi + 1) * fx) * fy; };
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const mw = (m, x, z) => { const u = Math.abs(x - m.c[0]) / m.s * 2, v = Math.abs(z - m.c[1]) / m.s * 2; return 1 - ss(1 - (m.fade || 0.12), 0.985, Math.max(u, v)); };
  function height(x, z, cell = 0.25) {
    let h = cfg.base || 0, inA = 0; const w = [];
    MC.forEach((m, i) => { w[i] = mw(m, x, z); if (w[i] > 0) { const t = T[m.t], v = lodS(t, (x - m.c[0]) / m.s + 0.5, (z - m.c[1]) / m.s + 0.5, Math.log2(cell / (m.s / t.W)), false) * (m.k || 1); h += (v - h) * w[i]; } inA = Math.max(inA, w[i]); });
    for (const l of L) { if (l.v === 0) continue; const t = T[l.t], lod = Math.log2(cell / (l.s / t.W)); if (lod > 9) continue; let a = l.a * l.s; if (l.m < 1) a *= l.m + (1 - l.m) * ss(0.36, 0.62, nS(x / (l.s * 41) + l.n[0], z / (l.s * 41) + l.n[1])); if (l.out) a *= 1 - inA; if (l.not != null) a *= 1 - w[l.not]; if (a === 0) continue; h += a * lodS(t, x / l.s + l.o[0], z / l.s + l.o[1], lod, true); }
    for (const d of cfg.dents || []) h += dent(d, x, z);
    if (cfg.shape) h = cfg.shape(x, z, h, ss);
    return h;
  }
  function dent(d, x, z) { const r = Math.hypot(x - d[0], z - d[1]) / d[2]; if (r > 3) return 0; const rim = d[3] * 0.22; return r < 1 ? -d[3] + (d[3] + rim) * Math.pow(r, 2.4) : rim * (Math.pow(r, -3) - 0.037); }
  const _g = { x: 0, z: 0 }; function slope(x, z, e = 0.5) { _g.x = (height(x + e, z, e) - height(x - e, z, e)) / (2 * e); _g.z = (height(x, z + e, e) - height(x, z - e, e)) / (2 * e); return _g; }
  // how much of the Sun reaches a point (1 = all): one walk along the light over the same ground
  function sunAt(x, y, z) { if (cfg.dark) return 0; const sun = uni.uSun.value, hz = Math.hypot(sun.x, sun.z) || 1e-6, te = sun.y / hz, dx = sun.x / hz, dz = sun.z / hz; let m = -9, t = 0.6; while (t < 60000) { const hh = height(x + dx * t, z + dz * t, Math.max(0.25, t * 0.06)) - t * t / (2 * R); m = Math.max(m, (hh - y) / t); if (m > te + 0.06) return 0; t = t * 1.17 + 0.25; } return 1 - ss(te - 0.03, te + 0.03, m); }

  // ---------------- shaders ----------------
  const f1 = (v) => { const s = String(v); return /[.e]/.test(s) ? s : s + '.0'; };
  const uni = { uC: { value: new V3() }, uR: { value: R }, uSun: { value: sun.clone() }, uSunC: { value: new V3(...cfg.sunC) }, uAmb: { value: new V3(...(cfg.amb || [0, 0, 0])) }, uBounce: { value: new V3(...(cfg.bounce || [0, 0, 0])) }, uSkyC: { value: new V3(...(cfg.skyC || [0, 0, 0])) }, uShine: { value: new V3(0, 1, 0) }, uShineC: { value: new V3() }, uFog: { value: new V4(...(cfg.fog || [0, 1, 0, 0])) }, uFogC: { value: new V3(...(cfg.fogC || [1, 1, 1])) }, uKind: { value: cfg.lambert ? 1 : 0 }, uT: { value: 0 },
    uSM: { value: noShadow() }, uSMat: { value: new THREE.Matrix4() }, uSOn: { value: 0 }, uSPx: { value: 1 / 2048 }, uNz: { value: nT }, uGlobe: { value: globe }, uBE: { value: frame ? frame.E : new V3(1, 0, 0) }, uBN: { value: frame ? frame.N : new V3(0, 1, 0) }, uBU: { value: frame ? frame.U : new V3(0, 0, 1) }, uUV: { value: L.map(() => new V2()) }, uDust: { value: new V4(0, 0, 0, 0) }, uLp: { value: new V3() }, uLd: { value: new V3(0, 0, -1) }, uLc: { value: new V3() }, uPp: { value: [0, 1, 2, 3, 4, 5].map(() => new V4(0, 0, 0, 1)) }, uPc: { value: [0, 1, 2, 3, 4, 5].map(() => new V3()) } };
  names.forEach((n, i) => { T[n].i = i; uni['uH' + i] = { value: T[n].ht }; uni['uS' + i] = { value: T[n].rt.texture }; });
  Object.assign(uni, cfg.uniforms || {});
  const decl = `precision highp float; precision highp sampler2D; uniform vec3 uC; uniform float uR; uniform sampler2D uNz; uniform vec2 uUV[${L.length}]; ${names.map((n, i) => `uniform sampler2D uH${i};`).join(' ')}
float mw(vec2 W, vec2 c, float s, float f){ vec2 q = abs(W - c) / s * 2.0; return 1.0 - smoothstep(1.0 - f, 0.985, max(q.x, q.y)); }
float sq(vec2 t){ return t.r * ${STEP}.0 + t.g; }
${(cfg.dents || []).length ? `float dent(vec4 d, vec2 W){ float r = length(W - d.xy) / d.z; if (r > 3.0) return 0.0; float rim = d.w * 0.22; return r < 1.0 ? -d.w + (d.w + rim) * pow(max(r, 1e-4), 2.4) : rim * (pow(r, -3.0) - 0.037); } float dents(vec2 W){ return ${cfg.dents.map((d) => `dent(vec4(${d.map((v) => (/[.e]/.test(String(v)) ? v : v + '.0')).join(', ')}), W)`).join(' + ')}; }` : ''}
${(cfg.extraTex || []).map(([a, n]) => `#define ${a} uS${names.indexOf(n)}`).join('\n')}
${names.map((n, i) => `#define H_${n} uH${i}`).join('\n')}
${cfg.shapeGL || ''}`;
  const amp = (l, i) => `(${f1(l.a)}${l.m < 1 ? ` * mix(${f1(l.m)}, 1.0, smoothstep(0.36, 0.62, texture2D(uNz, W / ${f1(l.s * 41)} + vec2(${f1(l.n[0])}, ${f1(l.n[1])})).r))` : ''}${l.out ? ' * (1.0 - inA)' : ''}${l.not != null ? ` * (1.0 - w${l.not})` : ''})`;
  const macW = MC.map((m, i) => `float w${i} = mw(W, vec2(${f1(m.c[0])}, ${f1(m.c[1])}), ${f1(m.s)}, ${f1(m.fade || 0.12)}); inA = max(inA, w${i});`).join(' ');
  const VS = `${decl}
uniform vec4 uLv, uIn; uniform float uHalf, uLast; centroid varying vec2 vG; centroid varying vec3 vP, vU; centroid varying float vH;
void main(){ float c = uLv.z; vec2 g = position.xz, o = uLv.xy, p = o + g * c; float d = max(abs(p.x), abs(p.y)) / (uHalf * c), al = uLast > 0.5 ? 0.0 : smoothstep(0.72, 0.92, d); p -= fract(g * 0.5) * 2.0 * c * al; vec2 W = uC.xz + p; float inA = 0.0, h = ${f1(cfg.base || 0)}; ${macW}
  ${MC.map((m, i) => `if (w${i} > 0.0) h = mix(h, sq(textureLod(uH${T[m.t].i}, (W - vec2(${f1(m.c[0])}, ${f1(m.c[1])})) / ${f1(m.s)} + 0.5, max(0.0, log2(c / ${f1(m.s / T[m.t].W)}) + al)).rg) * ${f1(m.k || 1)}, w${i});`).join('\n  ')}
  ${L.map((l, i) => l.v === 0 ? '' : `{ float ld = log2(c / ${f1(l.s / T[l.t].W)}) + al; if (ld < 9.0) h += ${amp(l, i)} * ${f1(l.s / 1024)} * sq(textureLod(uH${T[l.t].i}, uUV[${i}] + p / ${f1(l.s)}, max(ld, 0.0)).rg); }`).join('\n  ')}
  ${(cfg.dents || []).length ? 'h += dents(W);' : ''}
  ${cfg.shapeGL ? 'h = shape(W, h);' : ''}
  vG = p; vH = h; if (uIn.w > 0.0) { vec2 q = abs(p - uIn.xy); if (max(q.x, q.y) < uIn.z - 0.5 * c) h -= c; }
  float r = length(p), th = r / uR, s = r > 0.0 ? sin(th) / r : 1.0 / uR, hc = sin(th * 0.5); vU = vec3(p.x * s, cos(th), p.y * s); vP = vec3(p.x * s * (uR + h), h * vU.y - 2.0 * uR * hc * hc - uC.y, p.y * s * (uR + h)); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * vP, 1.0); }`;
  const FS = (near) => `${decl}
${names.map((n, i) => `uniform sampler2D uS${i};`).join(' ')} uniform sampler2D uGlobe; uniform vec3 uBE, uBN, uBU; uniform vec4 uDust; centroid varying vec2 vG; centroid varying vec3 vP, vU; centroid varying float vH;
${LIGHT}
float te; vec2 sd; float gMk = 0.0;
float hor(float m, float g, float wd){ float T = te - g, w = mix(0.045, 0.34, wd); return 1.0 - smoothstep(T - w, T + w, m); }
vec3 globe(vec2 W){ float r = length(W), t = r / uR, s = r > 0.0 ? sin(t) / r : 1.0 / uR; vec3 P = uBU * cos(t) + (uBE * W.x - uBN * W.y) * s; float u = 0.5 + atan(-P.z, P.x) / 6.2831853, v = 0.5 + asin(clamp(P.y, -1.0, 1.0)) / 3.14159265; return texture2D(uGlobe, vec2(u, v)).rgb; }
${cfg.color}
void main(){ vec2 W = uC.xz + vG, s = vec2(0.0); float vis = 1.0, sky = 1.0, stones = 0.0, inA = 0.0; vec3 U = normalize(vU), Vd = normalize(-vP);
  float hz = max(length(uSun.xz), 1e-4); sd = uSun.xz / hz; vec3 X = normalize(vec3(1.0, 0.0, 0.0) - U * U.x), Z = cross(X, U); { float su = dot(uSun, U); vec2 sh = vec2(dot(uSun, X), dot(uSun, Z)); te = su / max(length(sh), 1e-4); }
  float px = min(length(dFdx(vG)), length(dFdy(vG))) + 1e-5; ${macW}
  ${MC.map((m, i) => `{ vec4 t = texture2D(uS${T[m.t].i}, (W - vec2(${f1(m.c[0])}, ${f1(m.c[1])})) / ${f1(m.s)} + 0.5); s = mix(s, t.xy * ${f1(m.k || 1)}, w${i}); gMk = mix(gMk, t.b, w${i}); ${cfg.diffuse ? `sky = mix(sky, t.a, w${i});` : `vis = min(vis, mix(1.0, hor(t.a * ${f1(m.k || 1)}, 0.0, clamp(log2(px / ${f1(m.s / T[m.t].W)}) / 5.0, 0.0, 1.0)), w${i}));`} }`).join('\n  ')}
  ${(cfg.dents || []).length ? 'if (px < 4.0) { vec2 e = vec2(max(0.05, px * 0.5), 0.0); s += vec2(dents(W + e.xy) - dents(W - e.xy), dents(W + e.yx) - dents(W - e.yx)) / (2.0 * e.x); }' : ''}
  vec2 sG = s, sM = s; float vM = vis, pH = vH; ${cfg.hpx ? `{ float hm = 0.0; ${MC.map((m, i) => `hm = mix(hm, sq(texture2D(uH${T[m.t].i}, (W - vec2(${f1(m.c[0])}, ${f1(m.c[1])})) / ${f1(m.s)} + 0.5).rg) * ${f1(m.k || 1)}, w${i});`).join(' ')} pH = mix(vH, ${cfg.shapeGL ? 'shape(W, hm)' : 'hm'}, smoothstep(0.25, 1.2, px)); }` : ''} ${cfg.pre || ''}
  ${L.map((l, i) => `{ float a = ${amp(l, i)}${l.w ? ` * (${l.w})` : ''}, wd = ${!near && l.s < 90 ? '1.0' : `clamp(log2(px / ${f1(l.s / T[l.t].W)}) / 6.0, 0.0, 1.0)`}; vec4 t = ${!near && l.s < 90 ? `textureLod(uS${T[l.t].i}, vec2(0.5), 12.0)` : `texture2D(uS${T[l.t].i}, uUV[${i}] + vG / ${f1(l.s)})`}; ${cfg.diffuse ? `sky *= mix(1.0, t.a, a);` : `vis = min(vis, mix(1.0, hor(t.a * a, dot(s, sd), wd), smoothstep(0.0, 0.05, a)));`} s += t.xy * a; ${l.g ? 'sG = s;' : ''} ${l.k ? `stones = max(stones, t.b * ${f1(l.k)} * smoothstep(0.0, 0.3, a) * (1.0 - wd));` : ''} }`).join('\n  ')}
  ${cfg.fromSpace ? `{ float hi = smoothstep(${f1(cfg.fromSpace[0])}, ${f1(cfg.fromSpace[1])}, uC.y) * 0.62; s = mix(s, sM, hi); vis = mix(vis, vM, hi); }     // the same tiles over and over: quieter the higher you are` : ''}
  ${cfg.normalGL || ''}
  vec3 N = normalize(U - X * s.x - Z * s.y), G = normalize(U - X * sG.x - Z * sG.y); float gloss = 0.0; vec3 glow = vec3(0.0);
  vec3 alb = ground(W, pH, s, stones, dot(N, U), px, gloss, glow);${cfg.fromSpace ? `\n  { float hi = smoothstep(${f1(cfg.fromSpace[0])}, ${f1(cfg.fromSpace[1])}, uC.y); if (hi > 0.0) { vec3 g = globe(W) * ${f1(cfg.fromSpace[2])}; float l = max(dot(g, vec3(0.3, 0.6, 0.1)), 1e-4), k = dot(alb, vec3(0.3, 0.6, 0.1)); alb = mix(alb, g * mix(1.0, clamp(k / l, 0.6, 1.6), 0.35), hi); glow *= 1.0 - hi * 0.7; } }` : ''}
  ${near ? 'vis *= smap(vP + uC, N);' : ''}
  vec3 c = lit(alb, N, G, U, Vd, vis, sky, gloss) + glow;
#ifdef LAMPS
  c += lamps(alb, vP, N, Vd, gloss) * mix(0.35, 1.0, sky);
#endif
  ${cfg.post || ''}
  c = air(c, vP, uC.y); ${(cfg.fogGL || '').replace(/@/g, 'c')}
  gl_FragColor = vec4(c, 1.0); }`;
  const defs = cfg.dark || cfg.lamps ? { LAMPS: 1 } : {}, mk = (near) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS(near), uniforms: uni, defines: defs });
  const base = [mk(true), mk(false)];

  // ---------------- rings ----------------
  const n = [44, 64, 96][q], half = n / 2;
  const grid = (hole) => { const p = new Float32Array((n + 1) * (n + 1) * 3), ix = []; for (let j = 0, i = 0; j <= n; j++) for (let k = 0; k <= n; k++, i++) { p[i * 3] = k - half; p[i * 3 + 2] = j - half; } const a = n / 4 + 1, b = n * 3 / 4 - 1; for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) { if (hole && j >= a && j < b && k >= a && k < b) continue; const v = j * (n + 1) + k; if ((j + k) & 1) ix.push(v, v + n + 1, v + 1, v + 1, v + n + 1, v + n + 2); else ix.push(v, v + n + 2, v + 1, v, v + n + 1, v + n + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(ix); return g; };
  const G0 = grid(false), G1 = grid(true), NR = 20, rings = [], nearG = new THREE.Group(), farG = new THREE.Group();
  for (let i = 0; i < NR; i++) { const u = { uLv: { value: new V4() }, uIn: { value: new V4() }, uHalf: { value: half }, uLast: { value: 0 } }; const m = [0, 1].map((k) => { const x = new THREE.ShaderMaterial({ vertexShader: base[k].vertexShader, fragmentShader: base[k].fragmentShader, defines: { ...defs } }); x.uniforms = { ...uni, ...u }; return x; }); const a = new THREE.Mesh(i ? G1 : G0, m[0]), b = new THREE.Mesh(i ? G1 : G0, m[1]); a.frustumCulled = b.frustumCulled = false; nearG.add(a); farG.add(b); rings.push({ a, b, u }); }
  const st = { c0: 0.2, count: 0 };
  // cam: camera position in site metres · split: how far the near picture reaches
  function update(cam, split, fine = 0.2) {
    uni.uC.value.copy(cam); L.forEach((l, i) => { const f = (v) => v - Math.floor(v); uni.uUV.value[i].set(f(cam.x / l.s + l.o[0]), f(cam.z / l.s + l.o[1])); });
    const gh = height(cam.x, cam.z, 8), alt = Math.max(0.5, cam.y - gh), k = Math.max(0, Math.floor(Math.log2(alt / 70))), c0 = fine * 2 ** k, hor = R * Math.acos(R / (R + Math.max(2, cam.y))) + (cfg.far || 90000), reach = Math.min(hor, R * 1.45); st.c0 = c0;
    let pc = null, cnt = 0; for (let i = 0; i < NR; i++) { const r = rings[i], c = c0 * 2 ** i, sx = Math.round(cam.x / (2 * c)) * 2 * c, sz = Math.round(cam.z / (2 * c)) * 2 * c, on = i === 0 || c * half * 0.5 < reach; r.u.uLv.value.set(sx - cam.x, sz - cam.z, c, i); if (pc) r.u.uIn.value.set(pc[0] - cam.x, pc[1] - cam.z, pc[2] * half, 1); else r.u.uIn.value.set(0, 0, 0, 0); r.u.uLast.value = on && !(c * half < reach) ? 1 : 0; const nr = on && c * half <= split; r.a.visible = nr; r.b.visible = on && !nr; pc = [sx, sz, c]; if (on) cnt++; } st.count = cnt; st.reach = reach;
  }
  function dispose() { junk.forEach((t) => t.dispose()); G0.dispose(); G1.dispose(); base.forEach((m) => m.dispose()); rings.forEach((r) => { r.a.material.dispose(); r.b.material.dispose(); }); }
  return { near: nearG, far: farG, uni, height, slope, sunAt, update, st, dispose, T };
}
