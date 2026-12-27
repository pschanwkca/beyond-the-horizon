// Beyond the Horizon · the sky over the climb: the air's own light (js/atmos.js), and behind it what is really there, dimmed by exactly the air in front
// of it: 18,850 catalogue stars as they stand over Cape Canaveral at 06:21 on an April morning, the Milky Way, Mars, the Moon coming apart, the Wanderer.
import * as THREE from 'three';
import { GLSL_NOISE, clamp } from './util.js';
import { WANDERER, WANDERER_GLSL } from './gargantua.js';
import { MEDIUM, SKYMAP } from './atmos.js';
import { fromCompass } from './doomsky.js';
import { noiseTex } from './ground.js';
import { MILKY, milkyUniforms } from './milky.js';

const D2R = Math.PI / 180, LAT = 28.5245 * D2R, LST = 279.1 * D2R;        // the hour the Sun stands seven degrees under the east
// right ascension, declination (radians) -> the game's axes over the pad
export function overhead(ra, dec) { const H = LST - ra, sa = Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H), n = Math.cos(LAT) * Math.sin(dec) - Math.sin(LAT) * Math.cos(dec) * Math.cos(H), e = -Math.cos(dec) * Math.sin(H); return fromCompass(Math.asin(clamp(sa, -1, 1)) / D2R, Math.atan2(e, n) / D2R); }

const FS = `${GLSL_NOISE} ${MEDIUM} ${SKYMAP} varying vec3 vD; uniform sampler2D uTr, uBHT; uniform vec3 uBH, uMoon, uSun, uMars; ${MILKY} uniform float uT, uProg, uBhK, uStarK; uniform sampler2D uN; uniform mat3 uToPad; uniform vec3 uPadP, uE1, uL1; ${WANDERER_GLSL}
// ice, nine kilometres up, combed by the wind: thin enough to shine when the light is behind it
float cirrus(vec2 p){ p += uT * vec2(0.02, 0.006); vec2 q = vec2(p.x * 0.82 + p.y * 0.57, p.y * 0.82 - p.x * 0.57); float w = texture2D(uN, q * 0.004).r; q.y += (w - 0.5) * 22.0; float a = texture2D(uN, q * vec2(0.0042, 0.019)).r, b = texture2D(uN, q * vec2(0.013, 0.071) + a * 0.12).g, c = texture2D(uN, q * vec2(0.047, 0.29) + b * 0.08).r, m = texture2D(uN, q * 0.0061 + 0.4).g; return smoothstep(0.46, 0.78, m * 0.55 + a * 0.45) * smoothstep(0.22, 0.80, a * 0.35 + b * 0.38 + c * 0.27); }
void main(){ vec3 d = normalize(vD);
#ifdef SPACE
  vec3 col = vec3(0.0); float g = -1.0;
#else
  vec3 col = skyL(d); float r = RG + max(uAlt, 0.002), g = tGround(r, d.y);
#endif
  if (g < 0.0){
#ifdef SPACE
    vec3 T = vec3(1.0), sp = vec3(0.0);
#else
    vec3 T = texture2D(uTr, trUV(r, d.y)).rgb, sp = vec3(0.0);
#endif

    if (uStarK > 0.003) sp += milky(d) * 0.34 * uStarK;
    float ma = acos(clamp(dot(d, uMars), -1.0, 1.0)); sp += vec3(1.0, 0.5, 0.28) * exp(-ma * ma / 1.4e-6) * 5.0;
    float sa = acos(clamp(dot(d, uSun), -1.0, 1.0)); sp += vec3(1.0, 0.97, 0.92) * (smoothstep(0.0072, 0.0060, sa) * 34.0 + exp(-sa / 0.010) * 1.1 + exp(-sa / 0.10) * 0.10);
    // the Moon and the stream it is losing
    vec3 n = normalize(cross(uMoon, uBH)), bp = normalize(uBH - uMoon * dot(uBH, uMoon)); float tot = acos(clamp(dot(uMoon, uBH), -1.0, 1.0)), off = asin(clamp(dot(d, n), -1.0, 1.0)), al = atan(dot(d, bp), dot(d, uMoon)), s = al / tot, rm = 0.026, rE = mix(0.040, 0.062, uProg), a = acos(clamp(dot(d, uBH), -1.0, 1.0));
    float st = 1.0 + 2.2 * smoothstep(0.0, 0.5, uProg), md = length(vec2(al / st, off)), alive = 1.0 - 0.6 * smoothstep(0.5, 1.0, uProg), dk = smoothstep(rm, rm * 0.9, md) * alive * step(-0.5, dot(d, uMoon));
    if (dk > 0.0){ vec2 q = vec2(al / st, off) / rm; vec3 N = vec3(q, sqrt(max(0.0, 1.0 - dot(q, q)))); float f = fbm3(vec3(q * 3.1, 3.0)), f2 = fbm3(vec3(q * 9.0, 8.0)), lit = 0.10 + 0.90 * max(dot(N, normalize(vec3(0.75, 0.0, 0.55))), 0.0); vec3 mc = vec3(0.60, 0.57, 0.53) * (0.55 + 0.6 * f) * (0.8 + 0.4 * f2) * mix(1.0, 0.62, smoothstep(0.50, 0.62, f)) * lit; mc += vec3(1.0, 0.36, 0.09) * smoothstep(0.62, 0.70, fbm3(vec3(q * 5.0, 1.0))) * smoothstep(0.08, 0.4, uProg) * 1.4; sp = mix(sp, mc, dk); }
    float bow = 0.04 * sin(clamp(s, 0.0, 1.0) * 3.14159), hd = clamp(uProg * 1.6, 0.0, 1.02), wd = mix(rm * 0.50, 0.0045, pow(clamp(s, 0.0, 1.0), 0.6)) * (0.7 + 0.9 * uProg), w0 = (off - bow) / wd;
    if (s > -0.05 && s < 1.1 && abs(w0) < 3.2) {      // threads of rubble that part and run together; the light comes through between them
      w0 += (fbm3(vec3(s * 13.0, 2.0, 1.0)) - 0.5) * 1.1 * smoothstep(0.0, 0.2, s); float u1 = w0 + (fbm3(vec3(s * 30.0, w0 * 0.9, 5.0)) - 0.5) * 0.9, th = smoothstep(0.40, 0.78, fbm3(vec3(s * 17.0 - uT * 0.008, u1 * 2.6, 7.0))), gr = pow(vn3(vec3(s * 420.0 - uT * 0.05, off * 1900.0, 2.0)), 6.0), kn = 0.55 + 0.9 * smoothstep(0.45, 0.75, vn3(vec3(s * 21.0, 1.0, 4.0)));
      float str = exp(-u1 * u1 * 1.9) * (0.10 + 0.85 * th) * kn * smoothstep(-0.03, 0.03, s) * smoothstep(hd, hd - 0.1, s) * smoothstep(0.02, 0.1, uProg) * smoothstep(rE * 1.35, rE * 2.5, a); sp = sp * (1.0 - 0.5 * str) + vec3(0.72, 0.60, 0.49) * (str * 0.62 + str * gr * 3.2) * (1.0 - dk); }
    vec4 bh = wanderer(d, uBH, rE); float mt = max(T.r, 1e-3); vec3 tint = mix(vec3(1.0), T / mt, 0.85);
    col = col * mix(1.0, bh.a, 0.97 * smoothstep(0.02, 0.5, mt)) + sp * T * bh.a + bh.rgb * tint * uBhK * (0.35 + 0.65 * smoothstep(0.1, 0.8, mt));
#ifndef SPACE
    float ck = (1.0 - smoothstep(7.2, 9.0, uAlt)) * smoothstep(0.0, 0.05, d.y); if (ck > 0.0){ float a2 = (1.0 - d.y * d.y) / 12742.0 + 1e-9, t = (-d.y + sqrt(d.y * d.y + 4.0 * a2 * (9.2 - uAlt))) / (2.0 * a2); vec3 X = uToPad * (d * t - uPadP); float cv = cirrus(X.xz) * ck * exp(-t * 0.006); vec3 T9 = texture2D(uTr, trUV(RG + 9.2, uL1.y)).rgb; float mu = dot(d, uL1), ph = 0.10 + 0.55 * pow(max(mu, 0.0), 6.0) + 1.5 * pow(max(mu, 0.0), 60.0); vec3 Tv = T / max(texture2D(uTr, trUV(RG + 9.2, max(d.y, 0.02))).rgb, 0.05); col = mix(col, col * 0.80 + uE1 * T9 * ph * 0.42 * clamp(Tv, 0.0, 1.0), clamp(cv * 0.62, 0.0, 1.0)); }
#endif
  }
  gl_FragColor = vec4(col, 1.0); }`;

// the galaxy's axes in the game's own frame, for any other sky
export const galaxy = () => milkyUniforms((ra, dec) => overhead(ra * D2R, dec * D2R));
// the stars of the catalogue as points: colour from their B-V, size and light from their magnitude
export function createStars({ AU = {}, space = true, uBH = { value: new THREE.Vector3(0, -1, 0) } } = {}) {
  const g = new THREE.Group(), sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, defines: space ? { SPACE: 1 } : {}, uniforms: { ...AU, uK: { value: 0 }, uPx: { value: 1 }, uQ: { value: new THREE.Matrix3() }, uBH, uRE: { value: 0.05 } },
    vertexShader: `${MEDIUM} attribute vec4 aC; varying vec4 vC; uniform float uK, uPx, uAlt, uRE; uniform mat3 uQ; uniform vec3 uBH; uniform sampler2D uTr; void main(){ vec3 d = uQ * position;
#ifdef SPACE
 vec3 T = vec3(1.0);
#else
 float r = RG + max(uAlt, 0.002); vec3 T = tGround(r, d.y) > 0.0 ? vec3(0.0) : texture2D(uTr, trUV(r, d.y)).rgb;
#endif
 T *= smoothstep(uRE * 1.02, uRE * 1.25, acos(clamp(dot(d, uBH), -1.0, 1.0))); gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * d, 1.0)).xyww; float f = aC.a * uK * max(T.r, max(T.g, T.b)), s = clamp(pow(f, 0.28) * 1.55, 1.0, 4.2); gl_PointSize = s * uPx; if (f < 0.0004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = vec4(aC.rgb * T / max(T.r, max(T.g, max(T.b, 1e-4))), f / (s * s) * 1.7); }`,
    fragmentShader: 'varying vec4 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC.rgb * min(vC.a, 5.0) * exp(-r * r * 3.4), 1.0); }' });
  fetch(new URL('../tex/sol/stars.bin', import.meta.url).href).then((r) => r.arrayBuffer()).then((buf) => { const a = new Int16Array(buf), n = a.length / 4, p = new Float32Array(n * 3), c = new Float32Array(n * 4); for (let i = 0; i < n; i++) { overhead(a[i * 4] / 180 * D2R, a[i * 4 + 1] / 360 * D2R).toArray(p, i * 3); const bv = clamp(a[i * 4 + 3] / 1000, -0.3, 1.9), T = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62)) / 1000; const r = T < 6.6 ? 1 : clamp(1.29 * Math.pow(T * 10 - 60, -0.133), 0, 1), gg = T < 6.6 ? clamp(0.39 * Math.log(T * 10) - 0.632, 0, 1) : clamp(1.13 * Math.pow(T * 10 - 60, -0.0755), 0, 1), b = T >= 6.6 ? 1 : clamp(0.543 * Math.log(T * 10 - 10) - 1.196, 0, 1); c.set([r, gg, b, Math.pow(10, -0.4 * (a[i * 4 + 2] / 1000 - 3.2))], i * 4); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setAttribute('aC', new THREE.BufferAttribute(c, 4)); const o = new THREE.Points(G, sm); o.frustumCulled = false; o.renderOrder = -9; g.add(o); }).catch(() => {});
  return { o: g, sm };
}

// A: the air (js/atmos.js), or nothing at all: then this is open space
export function createHighSky(A, R) {
  const space = !A; A = A || { U: {} };
  const g = new THREE.Group(), U = { ...A.U, uN: { value: noiseTex() }, uToPad: { value: new THREE.Matrix3() }, uPadP: { value: new THREE.Vector3() }, uT: { value: 0 }, uProg: { value: 0 }, uBhK: { value: 1.1 }, uStarK: { value: 0 }, uBHT: WANDERER.tex, uBH: { value: new THREE.Vector3() }, uMoon: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3() }, uMars: { value: new THREE.Vector3() }, ...galaxy() };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, defines: space ? { SPACE: 1 } : {}, uniforms: U, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }', fragmentShader: FS })); dome.frustumCulled = false; dome.renderOrder = -10; g.add(dome);
  const axes = ['uGP', 'uGC', 'uGX'].map((k) => [U[k].value, U[k].value.clone()]), { o: sp, sm } = createStars({ AU: A.U, space, uBH: U.uBH }); g.add(sp);
  const m4 = new THREE.Matrix4();
  return { g, U, sm, update(t, prog, turn, o) { U.uT.value = t; U.uPadP.value.copy(o.pad); U.uToPad.value.setFromMatrix4(m4.makeRotationFromQuaternion(turn)).transpose(); U.uProg.value = prog; U.uBH.value.copy(o.bh); U.uMoon.value.copy(o.moon); U.uSun.value.copy(o.sun); U.uMars.value.copy(o.mars); for (const [v, v0] of axes) v.copy(v0).applyQuaternion(turn); sm.uniforms.uQ.value.setFromMatrix4(m4.makeRotationFromQuaternion(turn)); sm.uniforms.uRE.value = 0.040 + 0.022 * prog; }, set stars(k) { U.uStarK.value = k; sm.uniforms.uK.value = k; }, set px(v) { sm.uniforms.uPx.value = v; } };
}
