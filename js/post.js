// Beyond the Horizon · a light post-processing stack for the walkable worlds: bloom on hot things only,
// a filmic grade, vignette and grain. Half-resolution bloom keeps it affordable on phones.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// one invalid pixel (a zero-length normal somewhere) would be spread over the whole screen by the bloom: stop it here
const SAFE = { uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv);
    if (any(isnan(c)) || any(isinf(c))) { c = vec4(0.0); float n = 0.0; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? float(i * 2 - 1) : 0.0, i > 1 ? float(i * 2 - 5) : 0.0) * 0.004; vec4 s = texture2D(tDiffuse, vUv + o); if (!any(isnan(s)) && !any(isinf(s))) { c += s; n += 1.0; } } c /= max(n, 1.0); }
    // a single pixel far brighter than everything round it is a glint on an edge, not a lamp: left alone, the bloom would draw a square round it
    vec2 px = 1.0 / vec2(textureSize(tDiffuse, 0)); vec3 m = max(max(texture2D(tDiffuse, vUv + vec2(px.x, 0.0)).rgb, texture2D(tDiffuse, vUv - vec2(px.x, 0.0)).rgb), max(texture2D(tDiffuse, vUv + vec2(0.0, px.y)).rgb, texture2D(tDiffuse, vUv - vec2(0.0, px.y)).rgb)); if (!any(isnan(m)) && !any(isinf(m))) c.rgb = min(c.rgb, m * 2.0 + 2.2);
    gl_FragColor = clamp(c, 0.0, 60.0); }` };
const GRADE = {
  uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uVig: { value: 0.32 }, uGrain: { value: 0.035 }, uLift: { value: new THREE.Vector3(0.0, 0.0, 0.0) }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uAb: { value: 0.0015 }, uRay: { value: new THREE.Vector3(0.5, 0.5, 0) }, uSplit: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uT, uVig, uGrain, uAb, uSplit; uniform vec3 uLift, uTint, uRay; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 c = vUv - 0.5; float r2 = dot(c, c);
      // a hair of lens fringing toward the corners
      vec3 col; col.r = texture2D(tDiffuse, vUv - c * uAb * r2 * 4.0).r; col.g = texture2D(tDiffuse, vUv).g; col.b = texture2D(tDiffuse, vUv + c * uAb * r2 * 4.0).b;
      // light shafts: the bright sky smeared outward from the black hole's place on screen, cut by whatever stands in front
      if (uRay.z > 0.0) { vec2 st = (uRay.xy - vUv) / 15.0 * 0.85, u = vUv + st * h(vUv * 731.0 + uT); vec3 acc = vec3(0.0); float w = 1.0; for (int i = 0; i < 14; i++) { vec3 s = texture2D(tDiffuse, clamp(u, 0.0, 1.0)).rgb; acc += s * smoothstep(0.30, 0.9, dot(s, vec3(0.4, 0.4, 0.2))) * w; w *= 0.91; u += st; } col += acc / 9.0 * uRay.z * vec3(1.0, 0.82, 0.62) * (1.0 - 0.6 * col); }
      if (uSplit > 0.0) { float Y = dot(col, vec3(0.3, 0.59, 0.11)); vec3 g = mix(vec3(Y), col, 0.86); g *= mix(vec3(0.80, 1.0, 1.24), vec3(1.05, 1.0, 0.94), smoothstep(0.04, 0.55, Y)); g = mix(g, g * g * (3.0 - 2.0 * g), 0.35); col = mix(col, g, uSplit); }   // smoke-blue shadows, warm light
      col = col * uTint + uLift;
      col *= 1.0 - uVig * smoothstep(0.08, 0.55, r2);
      col += (h(vUv * 1000.0 + uT) - 0.5) * uGrain;
      gl_FragColor = vec4(col, 1.0);
    }`,
};

// The buffers behind this are the biggest thing in graphics memory (over 100 MB on a phone), and only one place is ever on screen:
// every scene has its own settings, all of them share one set of buffers.
const lines = new WeakMap();
function pipeline(renderer) {
  const size = renderer.getSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  const rp = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.42, 0.55, 0.9);
  const out = new OutputPass();                 // tone mapping and sRGB, after bloom (so bloom works on linear light)
  const grade = new ShaderPass(GRADE), U = grade.uniforms;
  const none = new THREE.Scene(), eye = new THREE.PerspectiveCamera(), under = new RenderPass(none, eye); under.enabled = false;      // an optional far scene drawn behind the main one
  composer.addPass(under); composer.addPass(rp); composer.addPass(new ShaderPass(SAFE)); composer.addPass(bloom); composer.addPass(out); composer.addPass(grade);
  let w = 0, h = 0, q = 0;
  return { draw(L, ray, scene, cam, W, H, t, behind) {
    const pr = renderer.getPixelRatio();
    if (W !== w || H !== h || pr !== q) { w = W; h = H; q = pr; composer.setPixelRatio(pr); composer.setSize(W, H); bloom.resolution.set(W * pr / 2, H * pr / 2); }
    bloom.strength = L.bloom; bloom.threshold = L.thr; U.uVig.value = L.vig; U.uGrain.value = L.grain; U.uTint.value.set(...L.tint); U.uSplit.value = L.split; U.uLift.value.set(...L.lift); U.uRay.value.copy(ray); U.uT.value = t % 100;
    under.enabled = !!behind; rp.clear = !behind; rp.clearDepth = !!behind; if (behind) { under.scene = behind.scene; under.camera = behind.cam; } rp.scene = scene; rp.camera = cam;
    composer.render(); rp.scene = under.scene = none; rp.camera = under.camera = eye;             // hold on to nothing between frames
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
