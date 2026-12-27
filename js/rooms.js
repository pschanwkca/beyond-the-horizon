// Beyond the Horizon · rooms built and lit in Blender (tools/rooms). The bounced light of every lamp, screen and window is already in the data:
// flat walls and floors carry it in a light map, everything else per vertex. A room costs the phone two or three textures a pixel and no lamps at all;
// real lights in the scene fall only on people. Up to three groups of light keep their own dimmer, so a tube can flicker and a fire can breathe.
import * as THREE from 'three';

const at = (f) => new URL('../' + f, import.meta.url).href, have = new Map(), wait = new Map();
export const room = (name) => have.get(name) || null;
const TL = new THREE.TextureLoader(), tiles = new Map();
const pic = (f, srgb, o = {}) => TL.loadAsync(at(f)).then((t) => { t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = o.aniso ?? 8; if (o.flat) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } return t; });
// tools/rooms/squeeze.py writes differences, byte planes apart; an index says how far it lies behind the newest vertex
function planes(b, o, V, C, T) { const w = T.BYTES_PER_ELEMENT, out = new T(V * C), B = new Uint8Array(b); for (let c = 0; c < C; c++, o += V * w) { let v = 0; for (let i = 0; i < V; i++) { const z = w === 2 ? B[o + i] << 8 | B[o + i + V] : B[o + i]; v += (z >>> 1) ^ -(z & 1); out[i * C + c] = v; } } return out; }
function behind(b, o, n, w, V) { const B = new Uint8Array(b), X = V < 65536 ? new Uint16Array(n) : new Uint32Array(n); let hw = 0; for (let i = 0; i < n; i++) { let c = 0; for (let k = 0; k < w; k++) c = c << 8 | B[o + i + n * k]; const v = hw - c; X[i] = v; if (!c) hw++; } return X; }
export function loadRoom(name) {
  if (wait.has(name)) return wait.get(name);
  const p = (async () => {
    const b = await fetch(at(`mdl/${name}.bin`)).then((r) => { if (!r.ok) throw new Error(name + ' ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); });
    const n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), base = 4 + n, tx = {}, jobs = [];
    for (const d of Object.values(H.mats)) if (d.tex) { if (d.tex.includes('.')) { if (!tx[d.tex]) { tx[d.tex] = 1; const k = d.tex; if (!tiles.has(k)) tiles.set(k, pic('tex/rooms/' + k.replace('.png', '.jpg'), true, { clamp: !d.blend })); jobs.push(tiles.get(k).then((t) => { tx[k] = t; })); } } else if (!tx[d.tex]) { tx[d.tex] = 1; const k = d.tex; if (!tiles.has(k)) tiles.set(k, Promise.all([pic(`tex/rooms/${k}_c.jpg`, true), pic(`tex/rooms/${k}_n.jpg`, false)])); jobs.push(tiles.get(k).then((a) => { tx[k] = a; })); } }
    const [l1, l2, env] = await Promise.all([pic(`tex/rooms/${name}_l1.jpg`, false, { clamp: true, flat: true, aniso: 1 }), pic(`tex/rooms/${name}_l2.jpg`, false, { clamp: true, flat: true, aniso: 1 }), pic(`tex/rooms/${name}_env.jpg`, false, { flat: true, aniso: 1 }), ...jobs]);
    const geo = H.parts.map((e) => {
      const V = e.v, q = planes(b, base + e.p, V, 3, Uint16Array), u = planes(b, base + e.u, V, 2, Uint16Array), nn = planes(b, base + e.n, V, 3, Uint8Array), n4 = new Int8Array(V * 4), P = new Float32Array(V * 3), U = new Float32Array(V * 2), g = new THREE.BufferGeometry(); for (let i = 0; i < V; i++) { for (let c = 0; c < 3; c++) P[i * 3 + c] = H.lo[c] + q[i * 3 + c] / 65535 * H.sc; n4[i * 4] = nn[i * 3]; n4[i * 4 + 1] = nn[i * 3 + 1]; n4[i * 4 + 2] = nn[i * 3 + 2]; U[i * 2] = e.ul[0] + u[i * 2] / 65535 * e.us[0]; U[i * 2 + 1] = e.ul[1] + u[i * 2 + 1] / 65535 * e.us[1]; }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n4, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('aT', new THREE.BufferAttribute(planes(b, base + e.t, V, 4, Uint8Array), 4, true)); g.setAttribute('aL', e.k === 'l' ? new THREE.BufferAttribute(planes(b, base + e.l, V, 2, Uint16Array), 2, true) : new THREE.BufferAttribute(planes(b, base + e.l, V, 4, Uint8Array), 4, true)); g.userData.m = e.m; g.setIndex(new THREE.BufferAttribute(behind(b, base + e.x, e.i, e.xw, V), 1)); return { ...e, g }; });
    const R = { H, tx, l1, l2, env, geo }; have.set(name, R); return R;
  })(); wait.set(name, p); return p;
}

// the panorama taken in the middle of the room, as blurred reflections
export function roomEnv(renderer, R, k = 1) {
  const sc = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uM: { value: R.env }, uS: { value: R.H.env.s * k } }, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D uM; uniform float uS; varying vec3 vD; void main(){ vec3 d = normalize(vD); vec3 e = textureLod(uM, vec2(atan(d.z, d.x) / 6.2831853 + 0.5, 0.5 - asin(d.y) / 3.14159265), 0.0).rgb; gl_FragColor = vec4(e * e * uS, 1.0); }' });
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), m)); const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(sc, 0, 0.1, 50); pm.dispose(); m.dispose(); return rt.texture;
}

const LFB = THREE.ShaderChunk.lights_fragment_begin.replace('( NUM_POINT_LIGHTS > 0 )', '( 0 > 0 )');
// (light and tint are taken at the covered part of a pixel: on a thin slat the pixel's centre lies outside the triangle, and what is extrapolated there glitters)
// one material of a room. sun: the scene's directional light still falls on it, with its shadows; sunC, sunAt: in its own colour, inside [x, z, radius] only.
// lamp: so do spot lights, for places somebody walks through with a lamp. gate: { glsl, colors, soft }: directional lights come in only through the openings the
// glsl function float gate(vec3 p, vec3 toLight, float soft) knows, each in its own colour
export function roomMaterial(R, d, { lit, env, sun = false, lamp = false, sunC = null, sunAt = null, amb = null, gate = null, dim }) {
  const maps = d.tex && (d.tex.includes('.') ? [R.tx[d.tex]] : R.tx[d.tex]), c = d.color || [1, 1, 1], H = R.H, glow = d.show ?? d.emit ?? 0;
  const m = new THREE.MeshStandardMaterial({ map: maps ? maps[0] : null, normalMap: maps && maps[1] ? maps[1] : null, roughness: d.rough ?? 0.6, metalness: d.metal || 0, envMap: d.out ? null : env, envMapIntensity: 1, side: d.two ? THREE.DoubleSide : THREE.FrontSide }); m.color.setRGB(...c); if (d.blend) { m.transparent = true; m.depthWrite = false; } else if (d.clip) { m.alphaTest = 0.45; } if (d.glass) { m.transparent = true; m.opacity = d.glass; m.depthWrite = false; m.roughness = 0.04; m.side = THREE.DoubleSide; } if (d.offset) { m.polygonOffset = true; m.polygonOffsetFactor = d.offset; }
  const S = H.light.s, T = H.light.tint, B = H.env.box, EY = H.env.eye, nm = !!m.normalMap;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uL1: { value: R.l1 }, uL2: { value: R.l2 }, uDim: dim, uB0: { value: new THREE.Vector3(B[0], B[1], B[2]) }, uB1: { value: new THREE.Vector3(B[3], B[4], B[5]) }, uEye: { value: new THREE.Vector3(...EY) }, uGlow: { value: glow } });
    sh.vertexShader = `attribute vec4 aT; attribute ${lit === 'l' ? 'vec2' : 'vec4'} aL; centroid varying vec4 vT; centroid varying ${lit === 'l' ? 'vec2' : 'vec4'} vL; varying vec3 vRW;\n` + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vT = aT; vL = aL; vRW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    let f = sh.fragmentShader; const rep = (a, b) => { if (!f.includes(a)) console.warn('room shader', a); f = f.replace(a, b); };
    rep('#include <map_fragment>', `#include <map_fragment>
      vec3 bk; vec2 bk2; ${lit === 'l' ? 'bk = texture2D(uL1, vL).rgb; bk2 = texture2D(uL2, vL).rg;' : 'bk = vL.rgb; bk2 = vec2(vL.a, vT.a);'}
      bk = bk * bk * ${S[0].toFixed(4)} * uDim.x; bk2 = bk2 * bk2; bk += vec3(${T[0].map((v) => v.toFixed(3))}) * (bk2.x * ${S[1].toFixed(4)} * uDim.y) + vec3(${T[1].map((v) => v.toFixed(3))}) * (bk2.y * ${S[2].toFixed(4)} * uDim.z)${amb ? ` + vec3(${amb.map((v) => v.toFixed(4))})` : ''};
      ${nm ? 'vec4 nr = texture2D(normalMap, vNormalMapUv);' : ''}`);
    rep('#include <color_fragment>', `${d.big ? '{ vec3 c2 = texture2D(map, mat2(0.921, 0.389, -0.389, 0.921) * vMapUv * 0.31 + 0.37).rgb; diffuseColor.rgb = mix(diffuseColor.rgb, c2, 0.5); }' : ''}diffuseColor.rgb *= vT.rgb * vT.rgb * 1.5;`); rep('#include <roughnessmap_fragment>', `float roughnessFactor = ${nm ? (d.rmin ? `max(nr.b, ${d.rmin.toFixed(2)})` : 'nr.b') : 'roughness'};`);
    if (nm) rep('#include <normal_fragment_maps>', 'vec3 gN = normal; { vec3 q = vec3(nr.xy * 2.0 - 1.0, 0.0); q.z = sqrt(max(1.0 - dot(q.xy, q.xy), 0.0)); q.xy *= normalScale; normal = normalize(tbn * q); }');
    if (glow) rep('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb * uGlow * ${d.dim ? 'uDim.' + d.dim : '1.0'};`);
    let L = LFB; if (!lamp) L = L.replace('( NUM_SPOT_LIGHTS > 0 )', '( 0 > 0 )'); if (!sun) L = L.replace('( NUM_DIR_LIGHTS > 0 )', '( 0 > 0 )');
    if (sunC) { sh.uniforms.uSunC = { value: sunC }; L = L.replace('getDirectionalLightInfo( directionalLight, directLight );', `getDirectionalLightInfo( directionalLight, directLight ); directLight.color = uSunC * step(length(vRW.xz - vec2(${sunAt[0].toFixed(3)}, ${sunAt[1].toFixed(3)})), ${sunAt[2].toFixed(2)});`); }
    if (gate) { sh.uniforms.uGC = { value: gate.colors }; sh.uniforms.uGS = { value: gate.soft }; L = L.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color = uGC[ UNROLLED_LOOP_INDEX ] * gate( vRW, inverseTransformDirection( directLight.direction, viewMatrix ), uGS[ UNROLLED_LOOP_INDEX ] );'); }
    L = L.replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );', `vec3 irradiance = bk;${nm ? ' irradiance *= clamp(1.0 + 1.5 * dot(normal - gN, normalize((viewMatrix * vec4(0.25, 0.9, 0.2, 0.0)).xyz + gN)), 0.35, 1.6);' : ''}`).replace('( NUM_HEMI_LIGHTS > 0 )', '( 0 > 0 )'); rep('#include <lights_fragment_begin>', L);
    // reflections: the panorama is moved to where this point really sees the walls, and goes dark where the light does
    if (d.out) rep('#include <lights_fragment_maps>', '#ifdef USE_ENVMAP\n radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * clamp(0.18 + dot(bk, vec3(0.6)), 0.0, 1.0);\n#endif');
    else rep('#include <lights_fragment_maps>', `{ vec3 rv = reflect(-geometryViewDir, geometryNormal); rv = normalize(mix(rv, geometryNormal, material.roughness * material.roughness)); rv = inverseTransformDirection(rv, viewMatrix); vec3 pw = clamp(vRW, uB0 + 0.02, uB1 - 0.02), ta = (uB1 - pw) / rv, tb = (uB0 - pw) / rv, tm = max(ta, tb); vec3 dir = pw + rv * min(min(tm.x, tm.y), tm.z) - uEye;
      #ifdef ENVMAP_TYPE_CUBE_UV
        radiance += textureCubeUV(envMap, dir, material.roughness).rgb * envMapIntensity * clamp(0.18 + dot(bk, vec3(0.6)), 0.0, 1.0) * uDim.w;
      #endif
    }`);
    if (sun) rep('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(1.15));');   // a wet floor may glitter, not burn a hole in the picture
    sh.fragmentShader = `${sunC ? 'uniform vec3 uSunC; ' : ''}${gate ? `uniform vec3 uGC[${gate.colors.length}]; uniform float uGS[${gate.colors.length}];\n${gate.glsl}\n` : ''}uniform sampler2D uL1, uL2; uniform vec4 uDim; uniform vec3 uB0, uB1, uEye; uniform float uGlow; centroid varying vec4 vT; centroid varying ${lit === 'l' ? 'vec2' : 'vec4'} vL; varying vec3 vRW;\n` + f;
  };
  m.customProgramCacheKey = () => ['room', H.room, lit, nm, sun, lamp, !!sunC, !!gate, d.big || 0, d.rmin || 0, glow > 0, d.dim || '', d.out || 0].join('|'); return m;
}

// put a room into the scene. Returns { group, dim (x main, y second, z third, w reflections), mats, parts }
export function createRoom(renderer, root, name, { sun = false, lamp = false, sunC = null, sunAt = null, amb = null, gate = null, dress = null, cast = false } = {}) {
  const R = have.get(name); if (!R) return null; const env = R.pm || (R.pm = roomEnv(renderer, R)), dim = { value: new THREE.Vector4(1, 1, 1, 1) }, mats = {}, g = new THREE.Group(), parts = []; g.name = name;
  for (const e of R.geo) { if (R.H.mats[e.m].ghost) continue; const k = e.m + '|' + e.k; let m = mats[k]; if (!m) { m = mats[k] = roomMaterial(R, R.H.mats[e.m], { lit: e.k, env, sun, lamp, sunC, sunAt, amb, gate, dim }); dress && dress(m, e.m, e.k); } const o = new THREE.Mesh(e.g, m); o.receiveShadow = sun; o.castShadow = cast && !m.transparent; o.userData.live = true; if (m.transparent) o.renderOrder = 2; g.add(o); parts.push(o); }
  root.add(g); return { group: g, dim: dim.value, mats, parts, R, solid: R.H.solid };
}
