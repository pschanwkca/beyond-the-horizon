// Real skin, cloth, leather and dirt on the materials you already have. Your own textures stay; these add what a texture cannot hold.
//
//   import { skin, cloth, leather, soil } from './look.js';
//   skin(faceMaterial);                                   // light bleeds red where it dies, pores, oil, blood under the surface
//   cloth(coatMaterial, { fold: 1, fuzz: 1 });            // thread, soft folds, fibres that catch the light at the edge, colour that is never one colour
//   leather(bootMaterial);                                // rubbed pale and smooth on the high spots, dull in the creases
//   soil(anyMaterial, { from: 0, to: 0.55, color: 0x5a4030 });   // dirt the way it really gets there: up from the soles, thinner as it climbs
//
// For MeshStandardMaterial and MeshPhysicalMaterial, skinned or not. They stack, in any order, and keep an onBeforeCompile that is already there.
// Everything is drawn in the bind pose, in metres, so it stays on the body when the body moves and needs no UVs. `scale`: model units in a metre.
import * as THREE from 'three';

const NOISE = `float kh(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float kn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(kh(i), kh(i + vec3(1,0,0)), f.x), mix(kh(i + vec3(0,1,0)), kh(i + vec3(1,1,0)), f.x), f.y), mix(mix(kh(i + vec3(0,0,1)), kh(i + vec3(1,0,1)), f.x), mix(kh(i + vec3(0,1,1)), kh(i + vec3(1,1,1)), f.x), f.y), f.z); }
float kf(vec3 p){ return kn(p) * 0.55 + kn(p * 2.03 + 7.1) * 0.28 + kn(p * 4.1 + 3.7) * 0.17; }
// how much of a detail this small is still left at this distance
float kk(vec3 q){ return 1.0 - smoothstep(0.35, 1.1, length(fwidth(q))); }
// tilt the surface by a height given in metres
vec3 kb(vec3 n, vec3 v, float h){ vec3 dx = dFdx(v), dy = dFdy(v), a = cross(dy, n), b = cross(n, dx); float d = dot(dx, a), k = abs(d); if (!(k > 1e-14)) return n; vec3 g = sign(d) * (dFdx(h) * a + dFdy(h) * b) / k; g *= min(1.0, 0.7 / max(length(g), 1e-4)); return normalize(n - g); }
`;
// add a piece to a material's shader, once per kind, on top of whatever is there
function patch(m, id, fn) {
  const K = m.userData.look || (m.userData.look = {}); if (K[id]) return m; K[id] = 1; const before = m.onBeforeCompile, key = m.customProgramCacheKey.call(m);
  m.onBeforeCompile = function (s, r) {
    before.call(m, s, r);
    if (!s.vertexShader.includes('varying vec3 kP;')) { s.vertexShader = 'varying vec3 kP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n kP = position;'); s.fragmentShader = 'varying vec3 kP;\n' + NOISE + s.fragmentShader; }
    fn(s);
  };
  m.customProgramCacheKey = () => key + '|' + id; m.needsUpdate = true; return m;
}
const after = (s, tag, code) => { s.fragmentShader = s.fragmentShader.replace(`#include <${tag}>`, `#include <${tag}>\n${code}`); }, f = (x) => { const t = String(+x.toFixed(5)); return /[.e]/.test(t) ? t : t + '.0'; }, rgb = (c) => { const q = new THREE.Color(c); return `vec3(${f(q.r)}, ${f(q.g)}, ${f(q.b)})`; };

// soft: how far red light travels past the edge of the shadow. pores, blood: 0..2
export function skin(m, { scale = 1, soft = 1, pores = 1, blood = 1, oil = 1 } = {}) {
  if (m.isMeshPhysicalMaterial) { m.sheen = Math.max(m.sheen, 0.22); m.sheenRoughness = 0.5; m.sheenColor.set(0.55, 0.22, 0.14); m.specularIntensity = 0.55; }
  return patch(m, 'skin' + [scale, soft, pores, blood, oil], (s) => {
    after(s, 'map_fragment', `vec3 kq = kP / ${f(scale)}; { float a = kf(kq * 23.0), b = kn(kq * 140.0); diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.93, 0.97, 0.99), vec3(1.07, 0.95, 0.92), smoothstep(0.32, 0.68, a)), ${f(blood)}) * (0.965 + 0.07 * b); }`);
    after(s, 'roughnessmap_fragment', `{ float a = kf(kq * 31.0 + 4.0); roughnessFactor = clamp(roughnessFactor * (0.80 + 0.40 * a) - ${f(0.05 * oil)}, 0.28, 0.9); }`);
    after(s, 'normal_fragment_maps', `{ vec3 q = kq * 1250.0; float h = (kn(q) * 0.6 + kn(q * vec3(0.55, 1.5, 0.55) + 9.0) * 0.4) * kk(q) * 0.000085 + kn(kq * 330.0) * kk(kq * 330.0) * 0.00011; normal = kb(normal, -vViewPosition, h * ${f(pores)}); }`);
    // each colour of light goes a different way into flesh: red furthest, blue hardly at all
    const C = THREE.ShaderChunk.lights_physical_pars_fragment, n = (/float dotNL = saturate\( dot\( ([\w.]+), directLight\.direction \) \);/.exec(C) || [])[1], alb = C.includes('BRDF_Lambert( material.diffuseContribution )') ? 'material.diffuseContribution' : 'material.diffuseColor';      // its name since r182
    if (n) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', C.replace(`reflectedLight.directDiffuse += irradiance * BRDF_Lambert( ${alb} );`, `{ vec3 kw = vec3( 0.34, 0.11, 0.05 ) * ${f(soft)}; reflectedLight.directDiffuse += pow( saturate( ( dot( ${n}, directLight.direction ) + kw ) / ( 1.0 + kw ) ), 1.0 + kw * 0.6 ) * directLight.color * BRDF_Lambert( ${alb} ); }`));
    after(s, 'lights_fragment_end', 'reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(1.6));');
  });
}
// fold: soft folds; drape: long ones that hang, for a coat or a skirt; thread: weave seen close; fuzz: fibres at the edge; wear: how uneven the dye has become
export function cloth(m, { scale = 1, fold = 1, drape = 0, thread = 1, fuzz = 1, wear = 1, count = 900, up = [0.35, 1, 0.35] } = {}) {
  m.roughness = Math.max(m.roughness, 0.82);
  return patch(m, 'cloth' + [scale, fold, drape, thread, fuzz, wear, count, up], (s) => {
    after(s, 'map_fragment', `vec3 kc = kP / ${f(scale)}; float kt = 0.0; { float a = kf(kc * 9.0), b = kn(kc * 38.0), c = kn(kc * 170.0); diffuseColor.rgb *= mix(1.0, 0.66 + 0.46 * a + 0.20 * b + 0.10 * c, ${f(wear)}); vec3 q = kc * ${f(count)}; float w = kk(q); kt = (sin(q.x * 3.1416 + q.z * 3.1416) * sin(q.y * 6.2832) * 0.5 + 0.5) * w; diffuseColor.rgb *= 1.0 - 0.16 * ${f(thread)} * (kt - 0.5 * w); }`);
    after(s, 'normal_fragment_maps', `{ vec3 q = kc * vec3(${up.map(f).join(', ')}); float a = kf(q * 46.0), h = (a * a * 0.0042 + kn(q * 170.0) * 0.0006) * ${f(fold)} + kf(q * 15.0) * 0.0105 * ${f(fold)} + kt * 0.00016 * ${f(thread)}${drape ? ` + kf(kc * vec3(19.0, 3.6, 19.0) + 5.0) * ${f(0.016 * drape)}` : ''}; normal = kb(normal, -vViewPosition, h); }`);
    after(s, 'lights_fragment_end', `{ float r = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0); reflectedLight.directDiffuse *= 1.0 + r * ${f(0.9 * fuzz)}; reflectedLight.indirectDiffuse *= 1.0 + r * ${f(1.4 * fuzz)}; }`);
  });
}
export function leather(m, { scale = 1, scuff = 1 } = {}) {
  return patch(m, 'leather' + [scale, scuff], (s) => {
    after(s, 'map_fragment', `vec3 kl = kP / ${f(scale)}; float ks = smoothstep(0.52, 0.80, kf(kl * 34.0) * 0.6 + kn(kl * vec3(420.0, 90.0, 420.0)) * 0.5) * ${f(scuff)}; diffuseColor.rgb = mix(diffuseColor.rgb * (0.82 + 0.30 * kn(kl * 60.0)), diffuseColor.rgb * 1.5 + 0.035, ks * 0.55);`);
    after(s, 'roughnessmap_fragment', 'roughnessFactor = clamp(mix(roughnessFactor + 0.10, roughnessFactor - 0.16, ks), 0.22, 0.95);');
    after(s, 'normal_fragment_maps', '{ vec3 q = kl * 520.0; float h = kn(q) * kk(q) * 0.00020 + kf(kl * vec3(40.0, 130.0, 40.0)) * 0.0011; normal = kb(normal, -vViewPosition, h); }');
  });
}
// from, to: heights in the bind pose, in metres. spots: [x, y, z, radius, how much], where a knee or an elbow has been on the ground
export function soil(m, { scale = 1, from = 0, to = 0.55, color = 0x5a4030, much = 1, spots = [] } = {}) {
  return patch(m, 'soil' + [scale, from, to, color, much, spots], (s) => {
    const S = spots.map(([x, y, z, r, k = 1]) => `d = max(d, ${f(k)} * (1.0 - smoothstep(0.35, 1.0, length(ko - vec3(${f(x)}, ${f(y)}, ${f(z)})) / ${f(r)})));`).join(' ');
    after(s, 'map_fragment', `float ki; { vec3 ko = kP / ${f(scale)}; float d = 1.0 - smoothstep(${f(from)}, ${f(to)}, ko.y); d *= d; ${S} float a = kf(ko * 16.0), b = kf(ko * 75.0); ki = smoothstep(0.30, 0.72, d * 0.95 + (a - 0.5) * 0.9 * step(0.02, d) + (b - 0.5) * 0.5 * step(0.02, d)) * ${f(Math.min(1, 0.9 * much))}; diffuseColor.rgb = mix(diffuseColor.rgb, ${rgb(color)} * (0.62 + 0.75 * b), ki); }`);
    after(s, 'roughnessmap_fragment', 'roughnessFactor = mix(roughnessFactor, 0.95, ki);'); after(s, 'metalnessmap_fragment', 'metalnessFactor *= 1.0 - ki;');
  });
}
