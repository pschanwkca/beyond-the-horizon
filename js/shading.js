// Beyond the Horizon · the light the pictures were graded in. Every lamp, suit and wall was set by eye under three.js r160; r182 shades the same materials a little
// differently (rough things brighter, soft shadows made of grain). This puts those few lines of its shaders back, once, before anything is compiled.
// With another three.js the pieces it looks for may be gone: then it says so in the console and leaves the shader as it is.
import * as THREE from 'three';

const C = THREE.ShaderChunk;
function swap(chunk, pairs) { let s = C[chunk]; for (const [a, b] of pairs) { const n = typeof a === 'string' ? s.replaceAll(a, b) : s.replace(a, b); if (n === s) console.warn('shading: not found in ' + chunk, String(a).slice(0, 60)); s = n; } C[chunk] = s; }

if (+THREE.REVISION >= 182) {
  swap('lights_physical_pars_fragment', [
    // how much a rough surface mirrors its surroundings: the fitted curve instead of the table
    ['vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;', 'vec2 fab = dfgFit( roughness, dotNV );'],
    [/(vec3 EnvironmentBRDF\()/, `vec2 dfgFit( const in float roughness, const in float dotNV ) { vec4 r = roughness * vec4( - 1, - 0.0275, - 0.572, 0.022 ) + vec4( 1, 0.0425, 1.04, - 0.04 ); float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y; return vec2( - 1.04, 1.04 ) * a004 + r.zw; }\n$1`],
    // lamps on rough things: one bounce
    ['irradiance * BRDF_GGX_Multiscatter(', 'irradiance * BRDF_GGX('],
  ]);
  swap('envmap_physical_pars_fragment', [['pow4( roughness )', 'roughness * roughness']]);
  // soft shadows: an even three by three of the card's own filtered samples, smooth where five turned ones leave grain
  swap('shadowmap_pars_fragment', [[/shadow = \(\s*(?:texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( \d, 5, phi \) \* radius, shadowCoord\.z \) \)\s*\+?\s*){5}\) \* 0\.2;/,
    'shadow = 0.0; for ( int j = - 1; j <= 1; j ++ ) for ( int i = - 1; i <= 1; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vec2( i, j ) * texelSize, shadowCoord.z ) ); shadow /= 9.0;']]);
}
