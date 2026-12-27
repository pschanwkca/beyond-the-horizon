// Beyond the Horizon · the glow a lens gives to bright things, shared by every picture in the game: pmndrs' mipmap bloom, fed by a first step of our own.
// What goes in is kept honest: a broken pixel is stopped before it can spread, one very bright pixel counts less so nothing sparkles, and what is far brighter
// than the rest (the black hole's inner gas, the Sun's face) throws more light into the glass than a lamp does. That last part is `hot`.
import * as THREE from 'three';
import { BloomEffect } from './lib/postprocessing.js';

const BRIGHT = `uniform highp sampler2D inputBuffer; uniform vec2 uPx; uniform vec3 uTone; uniform float uLo, uHi, uHot; varying vec2 vUv;
vec4 g(vec2 d){ vec3 c = texture2D(inputBuffer, vUv + d * uPx).rgb; if (any(isnan(c)) || any(isinf(c))) return vec4(0.0); c = clamp(c, 0.0, 60.0); float l = dot(c, vec3(0.299, 0.587, 0.114)); c *= smoothstep(uLo, uHi, l) * (1.0 + uHot * smoothstep(3.0, 14.0, l)); return vec4(c, 1.0) / (1.0 + 0.30 * l * smoothstep(uLo, uHi, l)); }
void main(){ vec4 s = g(vec2(-1.0, -1.0)) + g(vec2(1.0, -1.0)) + g(vec2(-1.0, 1.0)) + g(vec2(1.0, 1.0)); gl_FragColor = vec4(s.rgb / max(s.a, 1e-4) * uTone, 1.0); }`;

export function createGlow(renderer, { levels = 7, radius = 0.8 } = {}) {
  const fx = new BloomEffect({ mipmapBlur: true, levels, radius }), U = { inputBuffer: { value: null }, uPx: { value: new THREE.Vector2() }, uLo: { value: 0.7 }, uHi: { value: 1.4 }, uHot: { value: 0 }, uTone: { value: new THREE.Vector3(1, 1, 1) } };
  const m = fx.luminanceMaterial; m.fragmentShader = BRIGHT; m.uniforms = Object.assign(m.uniforms, U); fx.initialize(renderer, false, THREE.HalfFloatType); fx.luminancePass.resolution.scale = 0.5;
  let w = 0, h = 0;
  return {
    get texture() { return fx.texture; },
    get wide() { return fx.mipmapBlurPass.upsamplingMipmaps[3].texture; },      // the same light without its three tightest sizes
    // lo, hi: brightness where the glow begins and where it is whole; tone: the colour of the glass
    draw(target, { lo, hi, hot = 0, tone = null }) {
      tone ? U.uTone.value.set(...tone) : U.uTone.value.set(1, 1, 1);
      if (target.width !== w || target.height !== h) { w = target.width; h = target.height; fx.setSize(w, h); U.uPx.value.set(1 / w, 1 / h); }
      U.uLo.value = lo; U.uHi.value = hi; U.uHot.value = hot; fx.update(renderer, target, 0); return fx.texture;
    },
  };
}
