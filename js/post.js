// Beyond the Horizon · everything between a scene and the screen: one buffer with smooth edges for the picture in real light, the glow a lens gives to
// bright things, then the film (tone curve, grade, vignette, grain) in a single step straight to the screen.
// The glow (js/glow.js) is a pyramid of halves, summed back up through a soft tent, which is how glass scatters light: a lamp or a star gets a round
// falling-off halo at any size, never a box. The film adds it itself, so there is no extra pass over the whole screen, which matters most on a phone.
import * as THREE from 'three';
import './shading.js';
import { createGlow } from './glow.js';

const VS = 'in vec3 position; out vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const HEAD = 'precision highp float; precision highp sampler2D; in vec2 vUv; out vec4 o; uniform sampler2D tS; uniform vec2 uPx;\n';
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
const GAIN = 3.05;       // light in all sizes of halo together, for a bloom of 1

// The buffers behind this are the biggest thing in graphics memory, and only one place is ever on screen:
// every scene has its own settings, all of them share one set of buffers.
const lines = new WeakMap();
function pipeline(renderer) {
  const mat = (f, uniforms, more) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: f, uniforms: { tS: { value: null }, uPx: { value: new THREE.Vector2() }, ...uniforms }, depthTest: false, depthWrite: false, toneMapped: false, ...more });
  const film = mat(FILM, { tB: { value: null }, uBloom: { value: 0 }, toneMappingExposure: { value: 1 }, uT: { value: 0 }, uVig: { value: 0.32 }, uGrain: { value: 0.035 }, uAb: { value: 0.0015 }, uSplit: { value: 0 }, uLift: { value: new THREE.Vector3() }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uRay: { value: new THREE.Vector3(0.5, 0.5, 0) } }), U = film.uniforms;
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const quad = new THREE.Mesh(tri, film), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
  const pic = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), glow = createGlow(renderer); let w = 0, h = 0, kept = null, lay = null; const next = { keep: false, over: 0 };
  const size = (W, H) => { w = W; h = H; pic.setSize(W, H); };
  const pass = (m, from, to, fw, fh) => { m.uniforms.tS.value = from.texture; m.uniforms.uPx.value.set(1 / fw, 1 / fh); quad.material = m; renderer.setRenderTarget(to); renderer.render(quad, eye); };
  return { next, pic, drop() { if (kept) { kept.dispose(); kept = null; } }, draw(L, ray, scene, cam, W, H, t, behind) {
    const pr = renderer.getPixelRatio(), ww = Math.max(8, Math.floor(W * pr)), hh = Math.max(8, Math.floor(H * pr)), auto = renderer.autoClear; if (ww !== w || hh !== h) size(ww, hh); renderer.autoClear = false;
    // the picture: optional scenes behind the main one (the far world, and something between it and here), each with a depth of its own
    renderer.setRenderTarget(pic); renderer.clear(true, true, true); for (const b of Array.isArray(behind) ? behind : [behind]) if (b) { renderer.render(b.scene, b.cam); renderer.clearDepth(); } renderer.render(scene, cam);
    if (L.bloom > 0) U.tB.value = glow.draw(pic, { lo: L.thr * 0.74, hi: L.thr * 1.42, hot: L.hot, tone: L.tone });
    U.uBloom.value = L.bloom * GAIN; U.toneMappingExposure.value = renderer.toneMappingExposure; U.uVig.value = L.vig; U.uGrain.value = L.grain; U.uTint.value.set(...L.tint); U.uSplit.value = L.split; U.uLift.value.set(...L.lift); U.uRay.value.copy(ray); U.uT.value = t % 100;
    if (next.keep && !kept) kept = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }); if (next.keep) kept.setSize(w, h);
    pass(film, pic, next.keep ? kept : null, w, h);
    if (next.over > 0 && kept) { lay = lay || mat(`${HEAD} uniform float uA; void main(){ o = vec4(texture(tS, vUv).rgb, uA); }`, { uA: { value: 0 } }, { transparent: true, blending: THREE.NormalBlending }); lay.uniforms.uA.value = next.over; pass(lay, kept, null, w, h); }
    next.keep = false; next.over = 0; renderer.autoClear = auto;
  } };
}

const line = (renderer) => { let P = lines.get(renderer); if (!P) lines.set(renderer, (P = pipeline(renderer))); return P; };
// two places on screen at once, one melting into the other: keep() puts the next finished picture aside, over(a) lays it on top of the one after that.
// ready(): get a scene's shaders built, exactly as they will be used, while something else is on screen
export function crossfade(renderer) { const P = line(renderer); return { keep() { P.next.keep = true; }, over(a) { P.next.over = a; }, done() { P.next.keep = false; P.next.over = 0; P.drop(); },
  ready(...pairs) { const was = renderer.getRenderTarget(); renderer.setRenderTarget(P.pic); const all = pairs.map(([s, c]) => renderer.compileAsync(s, c).catch(() => {})); renderer.setRenderTarget(was); return Promise.all(all); } }; }
export function createPost(renderer) {
  const P = line(renderer);
  const L = { bloom: 0.42, thr: 0.9, hot: 0, tone: [1, 1, 1], vig: 0.32, grain: 0.035, tint: [1, 1, 1], split: 0, lift: [0, 0, 0] }, ray = new THREE.Vector3();
  return {
    ray,                                       // light shafts: x, y on screen (0..1) and strength
    render(scene, cam, W, H, t, behind = null) { if (window.__bthSkip) return; P.draw(L, ray, scene, cam, W, H, t, behind); },            // tests step the clock without paying for the picture
    look(o) { for (const k in o) if (k in L && o[k] != null) L[k] = o[k]; },
  };
}
