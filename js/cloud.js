// Beyond the Horizon · clouds with an inside. Light is followed through them step by step: in from the low Wanderer, scattered several times over,
// out to the eye. You climb towards their undersides, lose the world for a second in the grey, and come out over a lit sea.
// The large shapes are those of the flat decks in ground.js, so from great height one can hand over to the other. Kilometres; drawn small, kept from
// frame to frame and laid over the picture, so a phone can afford it.
import * as THREE from 'three';
import { MEDIUM, SKYMAP } from './atmos.js';
import { noiseTex } from './ground.js';
import { clamp, smooth } from './util.js';

export const BASE = 1.9, TOP = 3.5;
let vol = null;
export function loadCloud() {
  if (vol) return vol; const im = (f) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = new URL('../tex/cloud/' + f, import.meta.url).href; });
  const cut = (i, n, cols) => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const p = g.getImageData(0, 0, c.width, c.height).data, o = new Uint8Array(n * n * n); for (let k = 0; k < n; k++) { const x0 = (k % cols) * n, y0 = Math.floor(k / cols) * n; for (let y = 0; y < n; y++) { let a = ((y0 + y) * c.width + x0) * 4, b = (k * n + y) * n; for (let x = 0; x < n; x++, a += 4) o[b++] = p[a]; } }
    const t = new THREE.Data3DTexture(o, n, n, n); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  vol = Promise.all([im('base.webp'), im('detail.webp')]).then(([a, b]) => [cut(a, 128, 16), cut(b, 64, 8)]); vol.catch(() => (vol = null)); return vol;
}

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export const SHELL = `const float CB = ${BASE.toFixed(2)}, CT = ${TOP.toFixed(2)};
// where a ray from height h0, climbing dy per km, crosses height H on a round planet: near and far crossing, -1 if none
vec2 cross2(float h0, float dy, float H){ float a = (1.0 - dy * dy) / 12742.0 + 1e-9, c = h0 - H, D = dy * dy - 4.0 * a * c; if (D < 0.0) return vec2(-1.0); float s = sqrt(D), q = -0.5 * (dy + (dy < 0.0 ? -s : s)); float t0 = q / a, t1 = abs(q) < 1e-9 ? -1.0 : c / q; return vec2(min(t0, t1), max(t0, t1)); }
vec2 shell(float h0, float dy){ vec2 g = cross2(h0, dy, 0.0), b = cross2(h0, dy, CB), t = cross2(h0, dy, CT); bool gr = dy < 0.0 && g.x > 0.0;
  if (h0 > CT){ if (t.x <= 0.0) return vec2(-1.0); return vec2(t.x, b.x > 0.0 ? b.x : t.y); }
  if (h0 < CB){ if (gr) return vec2(-1.0); return vec2(b.y, t.y); }
  return vec2(0.0, dy < 0.0 && b.x > 0.0 ? b.x : t.y); }`;
export const DENS = `uniform sampler2D uN; uniform sampler3D uBase, uDet; uniform float uT, uSig; uniform mat3 uToPad; uniform vec3 uPadP;
vec3 onPad(vec3 X){ return uToPad * (X - uPadP); }
float gap(vec2 p){ vec2 a = (p - vec2(8.6, 0.7)) / vec2(8.4, 2.7), b = (p - vec2(3.4, 1.3)) / vec2(2.3, 1.4); return 3.4 * exp(-pow(dot(a, a), 1.7)) + 2.0 * exp(-dot(b, b)); }      // where it is torn open: towards the light
float macro(vec2 p, float k, float lod){ vec2 q = p + uT * vec2(0.010, 0.004); float big = textureLod(uN, q * 0.0031 + 0.17, 0.0).r * 0.65 + textureLod(uN, q * 0.0071, 0.0).g * 0.35, d = textureLod(uN, q * 0.0135, 0.0).r * 0.56 + textureLod(uN, q * 0.047 + 0.3, max(0.0, lod - 5.0)).g * 0.28 + textureLod(uN, q * 0.19, max(0.0, lod - 3.0)).r * 0.12 + 0.025; return (d - 0.505 - (0.5 - big) * 0.42 - pow(abs(k - 0.28), 1.4) * 0.26) / 0.075 - gap(p); }
float dens(vec3 X, float alt, float lod, bool fine){ float k = (alt - CB) / (CT - CB); if (k <= 0.0 || k >= 1.0) return 0.0; vec3 p = onPad(X); float m = macro(p.xz, k, lod); if (m < -0.75) return 0.0; m = clamp(m * 0.62 + 0.42, 0.0, 1.0) * smoothstep(0.0, 0.05, k) * smoothstep(1.0, 0.80, k); if (m <= 0.0) return 0.0;
  vec3 w = vec3(p.x + uT * 0.010, alt * 1.25, p.z + uT * 0.004); float b = textureLod(uBase, w * 0.21, max(0.0, lod - 2.2)).r; float v = (b - 1.0 + m) / max(m, 1e-3); if (v <= 0.0) return 0.0; if (fine){ float e = textureLod(uDet, w * 1.15 + vec3(0.0, uT * 0.006, 0.0), max(0.0, lod - 1.2)).r, e2 = lod < 2.6 ? textureLod(uDet, w.zxy * 4.3 - vec3(uT * 0.011, 0.0, 0.0), lod).r : 0.5; e = mix(e * 0.72 + e2 * 0.28, 1.0 - e * 0.72 - e2 * 0.28, clamp(k * 3.0, 0.0, 1.0)); v = (v - e * 0.52 * (1.0 - v * 0.75)) / (1.0 - e * 0.52); } return clamp(v, 0.0, 1.0) * uSig * mix(0.55, 1.0, k); }`;
const FS = `precision highp sampler3D; ${MEDIUM} ${SKYMAP} ${SHELL} ${DENS} varying vec2 vUv; uniform sampler2D uTr; uniform mat4 uInv; uniform vec3 uCam, uL1, uE1, uCTop, uCBot, uFlash; uniform vec4 uFlashP; uniform float uFr, uK, uFar;
float hg(float c, float g){ return 0.0795775 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5); }
void main(){ vec4 q = uInv * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 V = normalize(q.xyz / q.w); float h0 = uAlt + uCam.y; vec2 S = shell(h0, V.y); if (S.y <= S.x || S.x < 0.0){ gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  float t0 = S.x, t1 = min(S.y, t0 + 60.0); if (t0 > uFar){ gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; } t1 = min(t1, uFar + 8.0); float n = float(NS), jt = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uFr * 0.61803399);
  float L = t1 - t0, mu = dot(V, uL1), T = 1.0, dep = 0.0, dw = 0.0; vec3 C = vec3(0.0); float p1 = hg(mu, 0.78) * 0.75 + hg(mu, -0.22) * 0.25, p2 = hg(mu, 0.39) * 0.75 + hg(mu, -0.11) * 0.25, p3 = hg(mu, 0.18);
  // steps that grow with distance: fine under your nose, coarse on the horizon
  float g = t0 < 0.5 ? 2.2 : 1.35, tp = 0.0;
  for (int i = 0; i < NS; i++){ float u1 = pow((float(i) + 1.0) / n, g), t = t0 + mix(tp, u1, jt) * L, dt = (u1 - tp) * L; tp = u1; vec3 X = uCam + V * t; float alt = uAlt + X.y + dot(X.xz, X.xz) / 12742.0, lod = log2(max(t * uK * 512.0 * 0.30, 1.0)); float d = dens(X, alt, lod, t < 26.0); if (d < 0.02) continue;
    float od = 0.0, sp = 0.0; for (int j = 0; j < 5; j++){ float s = j == 0 ? 0.05 : j == 1 ? 0.15 : j == 2 ? 0.40 : j == 3 ? 1.0 : 2.4; vec3 Y = X + uL1 * (sp + s) * 0.5; float a2 = uAlt + Y.y + dot(Y.xz, Y.xz) / 12742.0; if (a2 > CT) break; od += dens(Y, a2, lod + float(j) * 0.6, false) * (s - sp); sp = s; }
    float k = clamp((alt - CB) / (CT - CB), 0.0, 1.0); vec3 lt = texture2D(uTr, trUV(RG + alt, uL1.y)).rgb; float ms = exp(-od) * p1 + 0.62 * exp(-od * 0.30) * p2 + 0.62 * exp(-od * 0.055) * p3; ms *= 1.0 - 0.45 * exp(-d * 0.35);
    vec3 pp = onPad(X); float gl = texture2D(uN, pp.xz * 0.043 + 0.37).g, g3 = texture2D(uN, pp.xz * 0.21).r; vec3 am = mix(uCBot * (0.30 + 1.9 * smoothstep(0.42, 0.72, gl) * (0.6 + 0.8 * g3)), uCTop, smoothstep(0.02, 0.75, k)) * (0.45 + 0.75 * exp(-d * 0.16)); if (uFlashP.w > 0.0){ vec3 fd = X - uFlashP.xyz; am += uFlash * exp(-dot(fd, fd) / (uFlashP.w * uFlashP.w)); }
    vec3 sc = uE1 * lt * ms * 3.4 + am; float e = exp(-d * dt); float w = T * (1.0 - e); C += sc * w; dep += t * w; dw += w; T *= e; if (T < 0.015){ T = 0.0; break; } }
  float al = 1.0 - T; if (al > 0.002){ float D = dep / max(dw, 1e-4), ha = uAlt + V.y * D + D * D / 12742.0; float fd = 1.0 - smoothstep(uFar * 0.55, uFar, D); vec3 Ta = exp(-tauSeg(uAlt, ha, D)); float r = RG + max(uAlt, 0.002), gd = tGround(r, V.y), DD = gd > 0.0 ? gd : min(tTop(r, V.y), 220.0), he = gd > 0.0 ? 0.0 : uAlt + V.y * DD + DD * DD / 12742.0; vec3 F = exp(-tauSeg(uAlt, he, DD)); vec3 hz = skyL(V) * clamp((1.0 - Ta) / max(1.0 - F, 1e-4), 0.0, 1.0); C = (C * Ta + hz * al) * fd; T = 1.0 - al * fd; }
  gl_FragColor = vec4(C, T); }`;
const RS = `${SHELL} varying vec2 vUv; uniform sampler2D uNow, uOld; uniform mat4 uInv, uPrev; uniform vec3 uCam, uMove; uniform float uAlt, uMix; void main(){ vec4 c = texture2D(uNow, vUv), lo = c, hi = c, m = c; vec2 px = 1.0 / vec2(textureSize(uNow, 0)); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ if (i == 0 && j == 0) continue; vec4 s = texture2D(uNow, vUv + vec2(float(i), float(j)) * px); lo = min(lo, s); hi = max(hi, s); m += s; } m /= 9.0;
  vec4 q = uInv * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 V = normalize(q.xyz / q.w); vec2 S = shell(uAlt + uCam.y, V.y); float d = clamp(S.x, 0.0, 80.0) + 0.35; vec3 X = uCam + V * d + uMove; vec4 p = uPrev * vec4(X, 1.0); vec2 u = p.xy / p.w * 0.5 + 0.5; float ok = p.w > 0.0 && u.x > 0.0 && u.y > 0.0 && u.x < 1.0 && u.y < 1.0 ? uMix : 0.0; vec4 o = texture2D(uOld, u); o = clamp(o, mix(m, lo, 1.15), mix(m, hi, 1.15)); gl_FragColor = mix(mix(c, m, 0.35), o, ok); }`;

export function createClouds(renderer, A, tex, { steps = 48, scale = 0.34 } = {}) {
  const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rt = () => { const t = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); t.texture.generateMipmaps = false; return t; }, now = rt(); let old = rt(), res = rt();
  const U = { ...A.U, uN: { value: noiseTex() }, uBase: { value: tex[0] }, uDet: { value: tex[1] }, uT: { value: 0 }, uSig: { value: 38 }, uToPad: { value: new THREE.Matrix3() }, uPadP: { value: v() }, uInv: { value: new THREE.Matrix4() }, uCam: { value: v() }, uCTop: { value: v(0.085, 0.098, 0.128) }, uCBot: { value: v(0.135, 0.070, 0.040) }, uFlash: { value: v() }, uFlashP: { value: new THREE.Vector4() }, uFr: { value: 0 }, uK: { value: 0.002 }, uFar: { value: 70 } };
  const mk = (f, u, d) => new THREE.ShaderMaterial({ uniforms: u, defines: d || {}, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false });
  const RU = { uNow: { value: now.texture }, uOld: { value: old.texture }, uInv: U.uInv, uPrev: { value: new THREE.Matrix4() }, uCam: U.uCam, uMove: { value: v() }, uAlt: A.U.uAlt, uMix: { value: 0 } }, march = mk(FS, U, { NS: steps }), solve = mk(RS, RU);
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), march), sc = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); q.frustumCulled = false; sc.add(q);
  // laid over the picture: before the land's things when you are under them, in front of everything but the hero when you are not
  const CU = { uC: { value: res.texture }, uO: { value: 1 } }, cm = () => new THREE.ShaderMaterial({ uniforms: CU, vertexShader: VS, fragmentShader: 'varying vec2 vUv; uniform sampler2D uC; uniform float uO; void main(){ vec4 c = texture2D(uC, vUv); gl_FragColor = vec4(c.rgb * uO, (1.0 - c.a) * uO); }', depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const lay = (o) => { const m = new THREE.Mesh(q.geometry, cm()); m.frustumCulled = false; m.renderOrder = o; m.visible = false; return m; }, under = lay(60), over = lay(-1000);
  let W = 0, H = 0, fr = 0, have = 0, big = false; const prev = new THREE.Matrix4(), pos = v(1e9), rot = new THREE.Matrix4(), vp = new THREE.Matrix4();
  const draw = (m, t) => { q.material = m; const a = renderer.getRenderTarget(), c = renderer.autoClear, s = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false; renderer.setRenderTarget(t); renderer.render(sc, oc); renderer.setRenderTarget(a); renderer.autoClear = c; renderer.shadowMap.autoUpdate = s; };
  // the same large shapes on the processor: how thick it is right here, for what is closer than any step
  const N = noiseTex().image, sm = (x, y, c) => { x = (x - Math.floor(x)) * N.width - 0.5; y = (y - Math.floor(y)) * N.height - 0.5; const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, g = (p, r) => N.data[(((r + N.height) % N.height) * N.width + (p + N.width) % N.width) * 4 + c] / 255; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
  const P = v(), inside = (alt) => { const k = (alt - BASE) / (TOP - BASE); if (k <= 0 || k >= 1) return 0; P.copy(U.uPadP.value).negate().applyMatrix3(U.uToPad.value); const x = P.x + U.uT.value * 0.01, y = P.z + U.uT.value * 0.004, big = sm(x * 0.0031 + 0.17, y * 0.0031 + 0.17, 0) * 0.65 + sm(x * 0.0071, y * 0.0071, 1) * 0.35, d = sm(x * 0.0135, y * 0.0135, 0) * 0.56 + sm(x * 0.047 + 0.3, y * 0.047 + 0.3, 1) * 0.28 + sm(x * 0.19, y * 0.19, 0) * 0.12 + 0.025; return clamp(((d - 0.505 - (0.5 - big) * 0.42 - Math.pow(Math.abs(k - 0.28), 1.4) * 0.26) / 0.075) * 0.62 + 0.42, 0, 1) * smooth(0, 0.05, k) * smooth(1, 0.8, k); };
  let fT = 4, fA = 0;
  return { U, under, over, inside, get flash() { return fA; }, opacity: 1,
    // cam: the far camera (km); pad: where the pad stands and how the globe is turned; at: where the hero is (km), to follow what moved
    update(cam, pad, at, w, h, t, dt) {
      if (A.U.uAlt.value > 10.5) big = true; else if (A.U.uAlt.value < 9) big = false; const pr = renderer.getPixelRatio() * (big ? Math.min(1.7, 1 / scale) : 1), ww = Math.max(8, Math.round(w * pr * scale)), hh = Math.max(8, Math.round(h * pr * scale)); if (ww !== W || hh !== H) { W = ww; H = hh; for (const x of [now, old, res]) x.setSize(W, H); have = 0; }
      { const a = A.U.uAlt.value; U.uFar.value = 70 + 130 * smooth(4, 14, a) + a * 1.1; } U.uT.value = t; U.uFr.value = fr++ % 64; U.uCam.value.copy(cam.position); U.uPadP.value.copy(pad.position); U.uToPad.value.setFromMatrix4(rot.makeRotationFromQuaternion(pad.quaternion)).transpose(); U.uK.value = 2 * Math.tan(cam.fov * Math.PI / 360) / H; cam.updateMatrixWorld(); cam.updateProjectionMatrix(); rot.extractRotation(cam.matrixWorld); vp.copy(cam.projectionMatrixInverse).premultiply(rot); U.uInv.value.copy(vp);
      // lightning, deep in: a second of blue-white from the inside
      fT -= dt; if (fT < 0) { fT = 2.5 + Math.random() * 7; const a = Math.random() * 6.28, r = 5 + Math.random() * 26; U.uFlashP.value.set(Math.cos(a) * r, 2.6 - A.U.uAlt.value - r * r / 12742, Math.sin(a) * r, 0.7 + Math.random() * 1.3); fA = 1; } fA = Math.max(0, fA - dt * 2.6); { const f = fA > 0 ? fA * (0.35 + 0.65 * Math.abs(Math.sin(fA * 23))) : 0; U.uFlash.value.set(0.75, 0.88, 1.2).multiplyScalar(f * 1.6); if (fA <= 0) U.uFlashP.value.w = 0; }
      const on = this.opacity > 0.004, below = A.U.uAlt.value + cam.position.y < BASE - 0.02; under.visible = on && below; over.visible = on && !below; CU.uO.value = this.opacity; if (!on || window.__bthSkip) { have = 0; return; }
      RU.uMove.value.copy(at).sub(pos); if (RU.uMove.value.length() > 3) have = 0; pos.copy(at); RU.uPrev.value.copy(prev); RU.uMix.value = have ? 0.88 : 0; have = 1; draw(march, now); RU.uOld.value = old.texture; draw(solve, res); CU.uC.value = res.texture; const x = old; old = res; res = x; prev.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    } };
}
