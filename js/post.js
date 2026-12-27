// Beyond the Horizon · everything between a scene and the screen: one buffer with smooth edges for the picture in real light, the glow a lens gives to
// bright things, then the film (tone curve, grade, vignette, grain) in a single step straight to the screen.
// The glow is a pyramid of halves, summed back up through a soft tent: the same energy at every size, which is how glass scatters light, so a lamp or a
// star gets a round falling-off halo at any size, never a box. Two buffers less than the usual chain of passes, which matters most on a phone.
import * as THREE from 'three';
import './shading.js';

const VS = 'in vec3 position; out vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const HEAD = 'precision highp float; precision highp sampler2D; in vec2 vUv; out vec4 o; uniform sampler2D tS; uniform vec2 uPx;\n';
const TAPS = `vec3 A = g(-2.0, 2.0), B = g(0.0, 2.0), C = g(2.0, 2.0), D = g(-2.0, 0.0), E = g(0.0, 0.0), F = g(2.0, 0.0), G = g(-2.0, -2.0), H = g(0.0, -2.0), I = g(2.0, -2.0), J = g(-1.0, 1.0), K = g(1.0, 1.0), L = g(-1.0, -1.0), M = g(1.0, -1.0);`;
// first half: only what is bright goes on. One invalid pixel (a zero-length normal somewhere) would spread over the whole screen: stopped here. A single very bright pixel counts less, so nothing sparkles
const FIRST = `${HEAD} uniform float uThr; const vec3 Y = vec3(0.299, 0.587, 0.114);
vec3 g(float x, float y){ vec3 c = texture(tS, vUv + vec2(x, y) * uPx).rgb; if (any(isnan(c)) || any(isinf(c))) return vec3(0.0); c = clamp(c, 0.0, 60.0); return c * smoothstep(uThr * 0.74, uThr * 1.42, dot(c, Y)); }
vec4 k(vec3 c, float w){ return vec4(c, 1.0) * w / (1.0 + 0.30 * dot(c, Y)); }
void main(){ ${TAPS} vec4 s = k((J + K + L + M) * 0.25, 0.5) + k((A + B + D + E) * 0.25, 0.125) + k((B + C + E + F) * 0.25, 0.125) + k((D + E + G + H) * 0.25, 0.125) + k((E + F + H + I) * 0.25, 0.125); o = vec4(s.rgb / s.a, 1.0); }`;
const DOWN = `${HEAD} vec3 g(float x, float y){ return texture(tS, vUv + vec2(x, y) * uPx).rgb; } void main(){ ${TAPS} o = vec4(E * 0.125 + (A + C + G + I) * 0.03125 + (B + D + F + H) * 0.0625 + (J + K + L + M) * 0.125, 1.0); }`;
const UP = `${HEAD} uniform float uK; vec3 g(float x, float y){ return texture(tS, vUv + vec2(x, y) * uPx).rgb; } void main(){ o = vec4((g(0.0, 0.0) * 4.0 + (g(-1.0, 0.0) + g(1.0, 0.0) + g(0.0, -1.0) + g(0.0, 1.0)) * 2.0 + g(-1.0, -1.0) + g(1.0, -1.0) + g(-1.0, 1.0) + g(1.0, 1.0)) / 16.0 * uK, 1.0); }`;
const FILM = `${HEAD} uniform sampler2D tB; uniform float uBloom, uT, uVig, uGrain, uAb, uSplit; uniform vec3 uLift, uTint, uRay;
#include <tonemapping_pars_fragment>
vec3 curve(vec3 c){ c = ACESFilmicToneMapping(c); return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(0.41666)) - 0.055, step(vec3(0.0031308), c)); }
vec3 raw(vec2 u){ vec3 c = texture(tS, u).rgb; if (any(isnan(c)) || any(isinf(c))) { c = vec3(0.0); float n = 0.0; for (int i = 0; i < 4; i++) { vec2 d = vec2(i < 2 ? float(i * 2 - 1) : 0.0, i > 1 ? float(i * 2 - 5) : 0.0) * 0.004; vec3 s = texture(tS, u + d).rgb; if (!any(isnan(s)) && !any(isinf(s))) { c += s; n += 1.0; } } c /= max(n, 1.0); } return clamp(c, 0.0, 60.0); }
vec3 at(vec2 u){ return curve(raw(u) + texture(tB, u).rgb * uBloom); }
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec2 c = vUv - 0.5; float r2 = dot(c, c);
  // a hair of lens fringing toward the corners
  vec3 col = at(vUv); if (r2 > 0.03) { vec2 f = c * uAb * r2 * 4.0; col.r = at(vUv - f).r; col.b = at(vUv + f).b; }
  // light shafts: the bright sky smeared outward from the black hole's place on screen, cut by whatever stands in front
  if (uRay.z > 0.0) { vec2 st = (uRay.xy - vUv) / 15.0 * 0.85, u = vUv + st * h(vUv * 731.0 + uT); vec3 acc = vec3(0.0); float w = 1.0; for (int i = 0; i < 14; i++) { vec3 s = at(clamp(u, 0.0, 1.0)); acc += s * smoothstep(0.30, 0.9, dot(s, vec3(0.4, 0.4, 0.2))) * w; w *= 0.91; u += st; } col += acc / 9.0 * uRay.z * vec3(1.0, 0.82, 0.62) * (1.0 - 0.6 * col); }
  if (uSplit > 0.0) { float Y = dot(col, vec3(0.3, 0.59, 0.11)); vec3 g = mix(vec3(Y), col, 0.86); g *= mix(vec3(0.80, 1.0, 1.24), vec3(1.05, 1.0, 0.94), smoothstep(0.04, 0.55, Y)); g = mix(g, g * g * (3.0 - 2.0 * g), 0.35); col = mix(col, g, uSplit); }   // smoke-blue shadows, warm light
  col = col * uTint + uLift; col *= 1.0 - uVig * smoothstep(0.08, 0.55, r2); col += (h(vUv * 1000.0 + uT) - 0.5) * uGrain; o = vec4(col, 1.0); }`;
const SHARE = [0.60, 0.42, 0.45, 0.45, 0.43, 0.38, 0.32];       // light at each size of halo, half the screen's pixels first

// The buffers behind this are the biggest thing in graphics memory, and only one place is ever on screen:
// every scene has its own settings, all of them share one set of buffers.
const lines = new WeakMap();
function pipeline(renderer) {
  const mat = (f, uniforms, more) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: f, uniforms: { tS: { value: null }, uPx: { value: new THREE.Vector2() }, ...uniforms }, depthTest: false, depthWrite: false, toneMapped: false, ...more });
  const first = mat(FIRST, { uThr: { value: 1 } }), down = mat(DOWN, {}), upm = mat(UP, { uK: { value: 1 } }, { transparent: true, blending: THREE.AdditiveBlending });
  const film = mat(FILM, { tB: { value: null }, uBloom: { value: 0 }, toneMappingExposure: { value: 1 }, uT: { value: 0 }, uVig: { value: 0.32 }, uGrain: { value: 0.035 }, uAb: { value: 0.0015 }, uSplit: { value: 0 }, uLift: { value: new THREE.Vector3() }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uRay: { value: new THREE.Vector3(0.5, 0.5, 0) } }), U = film.uniforms;
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const quad = new THREE.Mesh(tri, film), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
  const pic = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), glow = []; let w = 0, h = 0;
  const size = (W, H) => { w = W; h = H; pic.setSize(W, H); glow.forEach((r) => r.dispose()); glow.length = 0; let a = W, b = H; while (glow.length < SHARE.length && Math.min(a, b) >= 6) { a = Math.max(1, Math.round(a / 2)); b = Math.max(1, Math.round(b / 2)); glow.push(new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false })); } };
  const pass = (m, from, to, fw, fh) => { m.uniforms.tS.value = from.texture; m.uniforms.uPx.value.set(1 / fw, 1 / fh); quad.material = m; renderer.setRenderTarget(to); renderer.render(quad, eye); };
  return { draw(L, ray, scene, cam, W, H, t, behind) {
    const pr = renderer.getPixelRatio(), ww = Math.max(8, Math.floor(W * pr)), hh = Math.max(8, Math.floor(H * pr)), auto = renderer.autoClear; if (ww !== w || hh !== h) size(ww, hh); renderer.autoClear = false;
    // the picture: optional scenes behind the main one (the far world, and something between it and here), each with a depth of its own
    renderer.setRenderTarget(pic); renderer.clear(true, true, true); for (const b of Array.isArray(behind) ? behind : [behind]) if (b) { renderer.render(b.scene, b.cam); renderer.clearDepth(); } renderer.render(scene, cam);
    if (L.bloom > 0) {
      first.uniforms.uThr.value = L.thr; pass(first, pic, glow[0], w, h); for (let i = 1; i < glow.length; i++) pass(down, glow[i - 1], glow[i], glow[i - 1].width, glow[i - 1].height);
      for (let i = glow.length - 1; i > 0; i--) { upm.uniforms.uK.value = SHARE[i] / SHARE[i - 1]; pass(upm, glow[i], glow[i - 1], glow[i].width, glow[i].height); }
    }
    U.tB.value = glow[0].texture; U.uBloom.value = L.bloom * SHARE[0]; U.toneMappingExposure.value = renderer.toneMappingExposure; U.uVig.value = L.vig; U.uGrain.value = L.grain; U.uTint.value.set(...L.tint); U.uSplit.value = L.split; U.uLift.value.set(...L.lift); U.uRay.value.copy(ray); U.uT.value = t % 100;
    pass(film, pic, null, w, h); renderer.autoClear = auto;
  } };
}

export function createPost(renderer) {
  let P = lines.get(renderer); if (!P) lines.set(renderer, (P = pipeline(renderer)));
  const L = { bloom: 0.42, thr: 0.9, vig: 0.32, grain: 0.035, tint: [1, 1, 1], split: 0, lift: [0, 0, 0] }, ray = new THREE.Vector3();
  return {
    ray,                                       // light shafts: x, y on screen (0..1) and strength
    render(scene, cam, W, H, t, behind = null) { if (window.__bthSkip) return; P.draw(L, ray, scene, cam, W, H, t, behind); },            // tests step the clock without paying for the picture
    look(o) { for (const k in o) if (k in L && o[k] != null) L[k] = o[k]; },
  };
}
