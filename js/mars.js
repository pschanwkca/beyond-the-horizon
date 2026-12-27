// Beyond the Horizon · Mars: out of the airlock, entry, the flight down to Lyra's relay station, and the reunion.
// Physics: g = 3.71 m/s² (0.38 g); air ~1% of Earth's (ρ0 ≈ 0.020 kg/m³, scale height ≈ 11.1 km);
// from a 400 km orbit you come in at ~3.4 km/s, about Mach 14 in the thin CO2 (sound ≈ 240 m/s).
// The plasma shield carries the Sutton–Graves heating the same way it did on Earth.
import * as THREE from 'three';
import { createPlayer } from './player.js';
import { createStars, galaxy } from './highsky.js';
import { SKY_FRAG, MARS_VERT, MARS_FRAG } from './voyage.js';
import { canvasTex, clamp, damp, dampAngle, smooth, lerp, mulberry, fbm, GLSL_NOISE } from './util.js';
import { input, consume } from './input.js';
import { createExplore, P_PERS, P_FROST, P_SKY } from './explore.js';
import { rockField, pebbleField, safeBump } from './rock.js';
import { makeEnv } from './env.js';
import { buildBase } from './base.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { jezero, skylight, soil } from './jezero.js';

export const G_MARS = 3.71, RHO0 = 0.020, HS = 11100, R_KM = 3389.5;
export const vmaxMars = (h) => Math.min(3400, 150 * Math.exp(Math.max(0, h) / 3800));
export const rhoMars = (h) => RHO0 * Math.exp(-Math.max(0, h) / HS);
const SUN = (() => { const el = 26 * Math.PI / 180, az = 130 * Math.PI / 180; return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize(); })();
const PAD = new THREE.Vector3(-46, 0, 30), DOOR = new THREE.Vector3(-12.5, 0, 12.5);
const START = new THREE.Vector3(-12000, 9000, 16000), START_J = new THREE.Vector3(-16500, 9000, -4700);       // down the old river valley, over its delta

// ---------------- the ground ----------------
const CRATERS = [[-5200, -7400, 2600], [9800, 4200, 1400], [2600, -2600, 380], [-1900, 3300, 260], [14000, -15000, 5200], [-15000, 8000, 3000], [600, 1500, 120], [-900, -700, 90]];
const hash2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export function groundH(x, z) { const J = jezero(); return J ? J.T.height(x, z, 0.4) : plainH(x, z); }
function plainH(x, z) {
  let h = (fbm(x / 5200 + 11.3, z / 5200 + 4.1, 4) - 0.5) * 260 + (fbm(x / 420, z / 420, 3) - 0.5) * 14;
  // a scatter of small craters: one cell in three has one, 60–260 m across
  const C = 900, ci = Math.floor(x / C), cj = Math.floor(z / C);
  for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
    const i = ci + di, j = cj + dj, hh = hash2(i, j); if (hh > 0.36) continue;
    const r = 30 + hash2(j, i) * 100, cx = (i + 0.2 + 0.6 * hash2(i + 7, j)) * C, cz = (j + 0.2 + 0.6 * hash2(i, j + 7)) * C;
    const d = Math.hypot(x - cx, z - cz) / r; if (d > 2) continue;
    h += Math.exp(-(((d - 1) / 0.22) ** 2)) * r * 0.12 - (d < 1 ? (1 - d * d) * r * 0.22 : 0);
  }
  for (const [cx, cz, r] of CRATERS) {
    const d = Math.hypot(x - cx, z - cz) / r; if (d > 2.2) continue;
    h += Math.exp(-(((d - 1) / 0.2) ** 2)) * r * 0.07 - (d < 1 ? (1 - d * d) * r * 0.16 : 0);
  }
  if (z < -16000) h += 900 * smooth(-16000, -21000, z) * (0.65 + 0.7 * fbm(x / 2600, 7.7, 3));   // a mesa scarp: the northern skyline
  // Jezero's own wall: the station stands on the floor of a 45 km crater, so mountains close the view to the west and north
  { const d = Math.hypot(x - 9500, z - 8000), a = Math.atan2(z - 8000, x - 9500), w = 21500 + 1500 * (fbm(a * 3.1 + 9, 2.2, 3) - 0.5) * 2, q = (d - w) / 2700; if (q > -2.6) h += (q < 0 ? Math.exp(-q * q) : 0.42 + 0.58 * Math.exp(-q * q)) * (430 + 760 * fbm(x / 2900 + 31, z / 2900 + 17, 5)); }
  // the delta: where a river once ran out into the lake. A broken scarp, benches of layered mud below it, gullies cut back into the front
  if (x < -900 && x > -9000 && Math.abs(z + 600) < 6000) { const e = -1900 - 900 * (fbm(z / 1500 + 5, 3.3, 3) - 0.5) - 260 * Math.abs(fbm(z / 210, 8.8, 2) - 0.5) * 2, t = smooth(e + 170, e - 110, x) * smooth(6000, 4200, Math.abs(z + 600)), st = Math.floor(t * 5) / 5, f = t * 5 - Math.floor(t * 5); h += 74 * (st + smooth(0.55, 1, f) / 5) + 9 * (fbm(x / 60, z / 60, 3) - 0.5) * t; }
  { const d = Math.hypot(x - 260, z - 220) / 42; if (d < 2) h += Math.exp(-(((d - 1) / 0.22) ** 2)) * 3.2 - (d < 1 ? (1 - d * d) * 6.5 : 0); }   // the frost crater
  const r = Math.hypot(x, z);
  return h * smooth(220, 700, r) + (r < 700 ? 0 : 0);           // the station sits on a levelled patch
}

function detailTex() {
  return canvasTex(512, 512, (g, w) => {
    const R = mulberry(9);
    const img = g.createImageData(w, w);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const n = 0.55 * fbm(x / 36, y / 36, 4) + 0.3 * fbm(x / 9 + 50, y / 9, 2) + 0.15 * R();
      const v = Math.round(150 + n * 105); const i = (y * w + x) * 4;
      img.data[i] = v; img.data[i + 1] = Math.round(v * 0.97); img.data[i + 2] = Math.round(v * 0.94); img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(40,25,18,${0.08 + R() * 0.14})`; g.beginPath(); g.arc(R() * w, R() * w, 1 + R() * 3, 0, Math.PI * 2); g.fill(); }   // pebbles
  }, { repeat: true });
}
function buildGround() {
  const RINGS = 260, SEG = 192, pos = [], col = [], uv = [], idx = [];
  const radii = [0]; for (let i = 1; i <= RINGS; i++) radii.push(3 * Math.pow(1.0455, i - 1));
  const c = new THREE.Color();
  for (let i = 0; i <= RINGS; i++) {
    const r = radii[i], n = i === 0 ? 1 : SEG;
    for (let j = 0; j < n; j++) {
      const a = j / SEG * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, h = groundH(x, z);
      pos.push(x, h, z); uv.push(x / 26, z / 26);
      // albedo: bright dust, dark basaltic sand, a darker crater floor
      const dark = smooth(0.56, 0.3, fbm(x / 2600 + 3, z / 2600 - 2, 4)) * 0.55, dust = (fbm(x / 700, z / 700 + 9, 3) - 0.5) * 0.06;
      const rr = lerp(0.74, 0.5, dark) + dust, gg = lerp(0.53, 0.35, dark) + dust * 0.75, bb = lerp(0.37, 0.25, dark) + dust * 0.5;
      const lo = smooth(-10, -120, h) * 0.18;
      c.setRGB(rr * (1 - lo), gg * (1 - lo), bb * (1 - lo), THREE.SRGBColorSpace); col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < SEG; j++) idx.push(0, 1 + ((j + 1) % SEG), 1 + j);
  for (let i = 1; i < RINGS; i++) {
    const a0 = 1 + (i - 1) * SEG, b0 = 1 + i * SEG;
    for (let j = 0; j < SEG; j++) { const j1 = (j + 1) % SEG; idx.push(a0 + j, a0 + j1, b0 + j, a0 + j1, b0 + j1, b0 + j); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

const MSKY_FRAG = `
uniform vec3 uSun; uniform float uK;
varying vec3 vD;
${GLSL_NOISE}
void main(){
  vec3 d = normalize(vD); float el = d.y;
  // butterscotch by day: dust, not air, colours the Martian sky; darker the higher you are
  vec3 zen = vec3(0.285, 0.190, 0.128), hor = vec3(0.70, 0.485, 0.325);
  vec3 col = mix(hor, zen, pow(clamp(el, 0.0, 1.0), 0.46));
  if (el > 0.02) { vec2 q = d.xz / (el + 0.10) * mat2(0.82, 0.57, -0.57, 0.82); float w = vn3(vec3(q * 0.7, 4.0)), c1 = fbm3(vec3(q.x * 0.55 + w * 0.6, q.y * 2.3, 1.0)); col += vec3(0.115, 0.098, 0.088) * smoothstep(0.50, 0.86, c1) * smoothstep(0.02, 0.22, el) * smoothstep(1.0, 0.35, el); }
  col *= mix(0.03, 1.0, uK);
  float sa = acos(clamp(dot(d, uSun), -1.0, 1.0));
  col += vec3(0.6, 0.72, 0.92) * exp(-sa / 0.14) * 0.32 * uK;          // the blue glow round the Sun (dust scatters blue forward)
  col += vec3(1.0, 0.97, 0.92) * (smoothstep(0.0042, 0.0031, sa) * 30.0 + exp(-sa / 0.012) * 1.1);
  vec3 sp = d * 300.0; vec3 sc = floor(sp);
  col += step(0.9975, h13(sc)) * (1.0 - uK) * 0.9 * smoothstep(-0.05, 0.1, el);
  if (el < 0.0) col = mix(col, hor * mix(0.03, 0.8, uK), smoothstep(0.0, -0.08, el));
  gl_FragColor = vec4(col, 1.0);
}`;

export function createMars(renderer, ctx) {
  const { ui, audio, G, fl } = ctx;
  const $ = (id) => document.getElementById(id);
  const _v = new THREE.Vector3(), _w = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0), J = jezero(), JS = J && J.S;

  // ======================= entry (planet scale) =======================
  const gFar = new THREE.Scene(), gNear = new THREE.Scene();
  const gCamFar = new THREE.PerspectiveCamera(60, 1, 0.5, 30000), gCamNear = new THREE.PerspectiveCamera(60, 1, 0.1, 2000);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(20000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    uniforms: { uSun: { value: SUN.clone() }, uBH: { value: new THREE.Vector3(0, -1, 0) }, uDebris: { value: new THREE.Vector3(0, -1, 0) }, uMars: { value: new THREE.Vector3(0, -1, 0) }, uMarsPt: { value: 0 }, uSunK: { value: 1 }, uDebrisK: { value: 0 }, ...galaxy() },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position = p.xyww; }', fragmentShader: SKY_FRAG }));
  sky.frustumCulled = false; sky.renderOrder = -10; gFar.add(sky); const stars = createStars(); stars.sm.uniforms.uK.value = 1; stars.sm.uniforms.uRE.value = 0.001; stars.sm.uniforms.uPx.value = Math.min(2, renderer.getPixelRatio()) * 1.05; stars.sm.uniforms.uQ.value.identity(); gFar.add(stars.o);
  const marsMap = new THREE.TextureLoader().load(new URL('../tex/mars.jpg', import.meta.url).href); marsMap.colorSpace = THREE.SRGBColorSpace; marsMap.anisotropy = 8;
  const globeMat = new THREE.ShaderMaterial({ uniforms: { uMap: { value: marsMap }, uSun: { value: SUN.clone() }, uCam: { value: new THREE.Vector3() }, uDetail: { value: 1 } }, vertexShader: MARS_VERT, fragmentShader: MARS_FRAG });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(R_KM, 192, 96), globeMat); globe.position.set(0, -R_KM, 0); globe.rotation.set(0.35, 1.25, 0); gFar.add(globe);
  const haze = new THREE.Mesh(new THREE.SphereGeometry(R_KM + 45, 128, 64), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, uniforms: { uSun: { value: SUN.clone() } },
    vertexShader: 'varying vec3 vWN, vW; void main(){ vWN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform vec3 uSun; varying vec3 vWN, vW; void main(){ vec3 v = normalize(cameraPosition - vW); float f = pow(1.0 - abs(dot(vWN, v)), 4.0);
      float lit = smoothstep(-0.2, 0.3, dot(-vWN, uSun)); gl_FragColor = vec4(vec3(0.95, 0.62, 0.42) * f * lit * 0.8, 1.0); }`,
  })); haze.position.copy(globe.position); gFar.add(haze);
  gNear.add(new THREE.HemisphereLight(0xffd9b8, 0x3a2418, 0.7));
  const gSun = new THREE.DirectionalLight(0xfff2e6, 2.6); gSun.position.copy(SUN).multiplyScalar(30); gNear.add(gSun, gSun.target);
  const entryHero = createPlayer(gNear, { noShadow: true }); entryHero.setSuit(true); entryHero.setRocket(true); entryHero.heal();

  // ======================= the surface (metres) =======================
  const ms = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(62, 1, 0.1, 200000);
  const mskyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uSun: { value: SUN.clone() }, uK: { value: 1 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position = p.xyww; }', fragmentShader: MSKY_FRAG });
  const msky = new THREE.Mesh(new THREE.SphereGeometry(150000, 48, 24), mskyMat); msky.frustumCulled = false; msky.renderOrder = -10; if (!J) ms.add(msky);
  ms.fog = new THREE.FogExp2(0xc89a74, 0.00004);
  const hemi = new THREE.HemisphereLight(0xf0c8a0, 0x8a5636, 1.15); ms.add(hemi);
  // what metal and visors reflect: butterscotch sky, rust ground, the small white sun
  ms.environment = J ? makeEnv(renderer, { zenith: JS.envZen, horizon: JS.envHor, ground: new THREE.Color(...JS.envGround), sun: SUN, sunColor: 0xffffff, sunK: 0.4, band: 0.4, gain: JS.envGain }) : makeEnv(renderer, { zenith: 0x6a4a36, horizon: 0xd9a57a, ground: 0x5a3422, sun: SUN, sunK: 1, gain: 0.85 });
  const sun = new THREE.DirectionalLight(0xfff1e2, 2.8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 800 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
  ms.add(sun, sun.target);
  if (J) { sun.color.setRGB(1, JS.sunC[1] / JS.sunC[0], JS.sunC[2] / JS.sunC[0]); sun.intensity = Math.PI * JS.sunC[0] * JS.suitK; hemi.color.setRGB(JS.skyC[0] + 0.02, JS.skyC[1] + 0.02, JS.skyC[2] + 0.022); hemi.groundColor.setRGB(...JS.bounce); }
  // real regolith, 3.2 m a tile: settled sand, grit, half-buried stones with their own contact shade (tools/ground.py)
  const gt = (f, srgb) => { const t = new THREE.TextureLoader().load(new URL('../tex/' + f, import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 12; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const groundMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: gt('ground_c.jpg', true), roughness: 0.97, metalness: 0 });
  groundMat.onBeforeCompile = (sh) => {
    sh.uniforms.uGN = { value: gt('ground_n.jpg') };
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>
      varying vec3 vWP; uniform sampler2D uGN;
      ${GLSL_NOISE}
      // the tile twice, turned and offset, each showing where the other is weak: no repeat to spot
      mat2 r2(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
      vec3 gAlb; vec2 gSlope;
      void groundLayers(){
        vec2 p = vWP.xz; float d = length(vViewPosition), m = smoothstep(0.38, 0.62, vn3(vec3(p * 0.21, 3.0)));
        mat2 A = r2(0.4), B = r2(2.3), C = r2(1.1);
        vec2 a = A * p / 3.2, b = B * p / 3.9 + 0.37, c = C * p / 21.0;
        vec3 na = texture2D(uGN, a).xyz * 2.0 - 1.0, nb = texture2D(uGN, b).xyz * 2.0 - 1.0, nc = texture2D(uGN, c).xyz * 2.0 - 1.0;
        vec2 sa = na.xy / max(na.z, 0.2) * vec2(1.0, -1.0) * A, sb = nb.xy / max(nb.z, 0.2) * vec2(1.0, -1.0) * B, sc = nc.xy / max(nc.z, 0.2) * vec2(1.0, -1.0) * C;
        gAlb = mix(texture2D(map, a).rgb, texture2D(map, b).rgb, m) * (0.62 + 0.52 * texture2D(map, c).g);
        gSlope = mix(sa, sb, m) * smoothstep(60.0, 4.0, d) + sc * 0.7;
        // wind ripples: long crests a hand apart, in drifts, broken where the ground is stony
        vec2 w = r2(0.7) * p; float drift = smoothstep(0.47, 0.66, vn3(vec3(p * 0.035, 9.0))) * (0.55 + 0.45 * vn3(vec3(p * 0.4, 1.0))), warp = vn3(vec3(w * vec2(0.9, 0.35), 5.0)) * 5.5 + vn3(vec3(w * 0.13, 2.0)) * 14.0;
        float ph = w.x * 15.0 + warp, cr = sin(ph), k = drift * smoothstep(55.0, 12.0, d);
        gSlope += r2(-0.7) * vec2(1.0, 0.12) * (cos(ph) * 0.42 + cos(2.0 * ph + 0.8) * 0.12) * k; gAlb *= 1.0 + cr * 0.10 * k; gAlb = mix(gAlb, gAlb * vec3(1.10, 1.02, 0.92) + 0.03, drift * 0.5);
      }
`)
      .replace('#include <map_fragment>', 'groundLayers(); diffuseColor.rgb *= gAlb * 1.34;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n { float t = vn3(vec3(vWP.xz * 0.012, 4.0)); diffuseColor.rgb *= mix(vec3(0.90, 0.84, 0.80), vec3(1.08, 1.06, 1.02), t); float l = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); diffuseColor.rgb = mix(diffuseColor.rgb, l * vec3(1.42, 0.92, 0.64), 0.62) * 1.12; }')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal - mat3(viewMatrix) * vec3(gSlope.x, 0.0, gSlope.y) * 0.85);');
  };
  const ground = J ? null : new THREE.Mesh(buildGround(), groundMat);
  if (ground) { ground.receiveShadow = true; ms.add(ground); }

  // rocks: dark basalt, more of them near the station; pebbles underfoot wherever you walk
  const clear = (x, z, big) => (big ? Math.hypot(x - PAD.x, z - PAD.z) < 24 || Math.hypot(x, z) < 40 : Math.hypot(x - PAD.x, z - PAD.z) < 15.5 || Math.hypot(x, z) < 18.5 || Math.hypot(x - 34, z + 10) < 12.5);
  if (J) { const ring = (x, z, c, a, b, e) => { const r = Math.hypot(x - c.x, z - c.z); return r < a ? 0 : r < b ? 1 : Math.max(0, 1 - (r - b) / e); };
    J.furnish(ms, { where: (x, z, set) => { const pit = Math.hypot(x - P_SKY.x, z - P_SKY.z); if (pit < 7.6) return 0; if (set.rim) return Math.max(ring(x, z, P_SKY, 7.6, 11, 9), 0.30 * ring(x, z, P_FROST, 33, 48, 40)); if (Math.hypot(x - P_PERS.x, z - P_PERS.z) < (set.size[1] > 0.5 ? 9 : 2.4)) return 0; return clear(x, z, set.size[1] > 0.5) ? 0 : 0.35 + 0.65 * smooth(0.42, 0.62, fbm(x / 46 + 7, z / 46 + 3, 2)); } });
    J.pit = skylight(ms, J.T, P_SKY.x, P_SKY.z); }
  if (!J) rockField(ms, (R) => {
    const r = 30 + Math.pow(R(), 1.8) * 1800, a = R() * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.hypot(x - PAD.x, z - PAD.z) < 24 || Math.hypot(x, z) < 40) return null;
    const sz = 0.15 + Math.pow(R(), 4) * 2.4; return { x, y: groundH(x, z) + sz * 0.12, z, s: sz };
  }, { count: 1100, kinds: 6, seed: 31, color: 0x9c8272, dust: 0xb3835c, detail: 4 });
  const pebbles = J ? null : pebbleField(ms, groundH, { per: 95, skip: (x, z) => Math.hypot(x - PAD.x, z - PAD.z) < 15.5 || Math.hypot(x, z) < 18.5 || Math.hypot(x - 34, z + 10) < 12.5 });

  // ---------------- Lyra's relay station ----------------
  const { st, colliders, RX, RZ, beacon, padLights, berms } = buildBase(ms, { PAD, DOOR, groundH });
  // the banked regolith wears the same ground material as the plain, so there is no seam where they meet
  { const g = mergeGeometries(berms), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); { if (ground) { const gc = ground.geometry.attributes.color, gp = ground.geometry.attributes.position; let r = 0, gg = 0, bb = 0, k = 0; for (let i = 0; i < gc.count; i++) if (Math.hypot(gp.getX(i), gp.getZ(i)) < 90) { r += gc.getX(i); gg += gc.getY(i); bb += gc.getZ(i); k++; } const c = g.attributes.color; if (k) for (let i = 0; i < n; i++) c.setXYZ(i, r / k, gg / k, bb / k); } }
    const uv = new Float32Array(n * 2), p = g.attributes.position; for (let i = 0; i < n; i++) { uv[i * 2] = p.getX(i) / 3.2; uv[i * 2 + 1] = p.getZ(i) / 3.2; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const m = new THREE.Mesh(g, J ? soil(J.T, JS) : groundMat); m.castShadow = m.receiveShadow = true; ms.add(m); }

  // dust devils far out on the plain
  const devils = [];
  const devilMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN, vV; uniform float uT; void main(){ vUv = uv; vec3 p = position; float k = uv.y; p.xz *= 0.55 + 0.9 * k * k; p.x += sin(k * 3.6 + uT * 0.25) * 30.0 * k; p.z += cos(k * 2.7 + uT * 0.2) * 24.0 * k; vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(p, 1.0); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: `${GLSL_NOISE} uniform float uT; varying vec2 vUv; varying vec3 vN, vV; void main(){ float a0 = vUv.x * 6.2831853 + vUv.y * 5.0 - uT * 0.9; vec2 c = vec2(cos(a0), sin(a0));
      float n = fbm3(vec3(c * 1.7, vUv.y * 7.0 - uT * 0.35)), core = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
      float a = core * smoothstep(0.22, 0.75, n + 0.25 * (1.0 - vUv.y)) * pow(1.0 - vUv.y, 0.8) * smoothstep(0.0, 0.03, vUv.y) * 0.34; gl_FragColor = vec4(${J ? 'vec3(0.62, 0.41, 0.26)' : 'vec3(0.78, 0.6, 0.44)'}, a); }` });
  for (const [x, z, h, r] of [[-3600, 5200, 700, 50], [4200, 6800, 520, 36], [-8200, -2600, 900, 70]]) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.6, r, h, 28, 20, true), devilMat); const y = groundH(x, z) + h / 2; if (J) devils.push({ m: d, x, z, h, a: Math.random() * 6, far: J.big(d, x, y, z) }); else { d.position.set(x, y, z); ms.add(d); devils.push({ m: d, x, z, h, a: Math.random() * 6 }); }
  }

  // ---------------- people ----------------
  const hero = createPlayer(ms, {}); hero.setSuit(true); hero.setRocket(true); hero.heal();
  hero.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const lyra = createPlayer(ms, { stubble: false, who: 'lyra' }); lyra.setSuit(true); lyra.heal(); lyra.root.scale.setScalar(0.94); hero.groundAt = lyra.groundAt = (x, z) => groundH(x, z);
  lyra.st.lookAround = 0.2;   // she keeps her eyes on him
  // Lyra's suit: Mars colony issue — terracotta and cream, a teal stripe
  { const seen = new Set(); lyra.root.traverse((o) => { if (!o.isMesh || seen.has(o.material)) return; seen.add(o.material); const hx = o.material.color && o.material.color.getHex();
      if (hx === 0xc4cad2) o.material.color.set(0xe2d6c2); else if (hx === 0x6d7076) o.material.color.set(0xa24e2c); else if (hx === 0xc6702e) o.material.color.set(0x2fa3a8); o.castShadow = true; });
    // terracotta torso and legs, cream arms and helmet: she reads as herself from across the plain
    if (lyra.rig.real) lyra.rig.real.dye(0xc98a6a, 0xf2e6d2);
    const r = lyra.rig, cream = r.hips.children[0].material, terra = cream.clone(); terra.color.set(0xa8573a);
    r.hips.children[0].material = r.hips.children[1].material = terra;
    [r.legL, r.legR].forEach((l) => { l.th.children[0].material = l.sh.children[0].material = l.sh.children[3].material = terra; }); }
  const chip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.007, 0.030), new THREE.MeshStandardMaterial({ color: 0x15191d, metalness: 0.7, roughness: 0.25, emissive: 0x59d2f0, emissiveIntensity: 0.55 })); chip.visible = false; ms.add(chip);
  const chipGlow = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x5fc8e8, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, map: canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }, { srgb: false }) }));
  chipGlow.scale.setScalar(0.085); chip.add(chipGlow);
  // dust in the air round you, for speed
  const MN = 500, mPos = new Float32Array(MN * 3);
  for (let i = 0; i < MN; i++) { mPos[i * 3] = (Math.random() - 0.5) * 80; mPos[i * 3 + 1] = (Math.random() - 0.5) * 80; mPos[i * 3 + 2] = (Math.random() - 0.5) * 80; }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  // dust motes: round, soft, never bigger than a few pixels, and faded out right in front of the lens (no blobs on the camera)
  const motes = new THREE.Points(mg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { opacity: { value: 0.7 }, uScale: { value: 500 } },
    vertexShader: 'uniform float uScale; varying float vF; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); float d = -mv.z; gl_PointSize = clamp(0.05 * uScale / max(d, 0.01), 0.0, 5.0); vF = smoothstep(1.2, 3.0, d) * (1.0 - smoothstep(25.0, 40.0, d)); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float opacity; varying float vF; void main(){ vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.1, length(c)) * vF * opacity; gl_FragColor = vec4(vec3(0.85, 0.69, 0.54), a); }' }));
  motes.material.opacity = 0.7; Object.defineProperty(motes.material, 'opacity', { get() { return this.uniforms.opacity.value; }, set(v) { if (this.uniforms) this.uniforms.opacity.value = v; } });
  motes.frustumCulled = false; ms.add(motes);
  // the swarm's first sign: sand bursting up out on the plain
  const bursts = [];
  const burstTex = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(0.5, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }, { srgb: false });
  function burst(x, z) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: burstTex, color: 0xb9875e, transparent: true, depthWrite: false, opacity: 0 })); s.position.set(x, groundH(x, z) + 4, z); ms.add(s); bursts.push({ s, t: 0 }); }

  // ---------------- state ----------------
  const M = { on: false, phase: '', t: 0, beats: {}, camYaw: 0, camPitch: 0.15, camDist: 4.2, lyraP: new THREE.Vector3(), lyraYaw: 0, alarm: 0 };
  const beat = (k) => (M.beats[k] ? false : (M.beats[k] = 1, true));
  const lag = () => `火星　延遲 ${(fl.pos.distanceTo(DOOR) / 299792458 * 1e6).toFixed(1)} 微秒`;
  const EX = createExplore(renderer, { ui, audio, G, fl, ctx, ms, cam, hero, lyra, M, colliders, DOOR, PAD, MAST: new THREE.Vector3(RX, 0, RZ), groundH, G_MARS, store: ctx.store, vmaxMars, rhoMars, flash: ctx.flash, J, behind: (W, H) => (J ? J.frame(cam, W, H, { focus: airNow() ? fl.pos : hero.st.pos, light: sun, dt: M.dt, t: G.t, fp: ctx.EYE.on && ctx.EYE.k > 0.5 }) : null) });
  const airNow = () => M.phase === 'fly' || M.phase === 'land' || M.phase === 'entry' || (M.phase === 'explore' && EX.flying);

  function start(stage = 'entry') {
    M.on = true; M.beats = {}; M.t = 0; M.alarm = 0; hero.rig.pose = null; lyra.rig.pose = idleHead;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    fl.reset(); fl.vmaxFn = vmaxMars; fl.rhoFn = rhoMars; fl.space = false;
    hero.st.dead = false; hero.st.hp = 100; hero.root.visible = true; hero.setShield(0);
    lyra.root.visible = true; M.lyraP.copy(DOOR).add(_v.set(-6, 0, 6)); M.lyraYaw = -Math.PI / 4 - Math.PI / 2; chip.visible = false;
    bursts.forEach((b) => ms.remove(b.s)); bursts.length = 0;
    $('wp').querySelector('b').textContent = '萊拉'; $('timeLabel').textContent = '';
    if (stage === 'explore') { M.phase = 'explore'; $('game').classList.remove('cine'); EX.begin(true); return; }
    if (stage === 'surface') { M.phase = 'fly'; startSurface(); }
    else { M.phase = 'entry'; ui.clear(); $('game').classList.add('cine'); $('timeLabel').textContent = '時間加快 ×30'; }
  }
  function startSurface(flown) {
    M.phase = 'fly'; M.t = 0; M.idle = 0; M.auto = !!flown;
    const S0 = J ? START_J : START; fl.pos.copy(S0); fl.vel.copy(_v.set(PAD.x - S0.x, 0, PAD.z - S0.z).normalize().multiplyScalar(900)).add(_w.set(0, -120, 0));
    G.fYaw = Math.atan2(-fl.vel.x, -fl.vel.z); G.fPitch = 0.25; G.lookIdle = 0;
    $('game').classList.remove('cine'); $('wp').classList.remove('hidden', 'near');
    ui.obj('飛去萊拉嘅中繼站'); ctx.saveCP && ctx.saveCP('mars');
    ui.say('六分儀', flown ? '到你飛喇。跟住標記，火星重力得地球三分一，落地慢慢嚟。' : '高度九公里。跟住標記飛，火星重力只有地球三分一，落地慢慢嚟。', 4.6);
    ui.hint(input.touch ? '左邊搖桿：向鏡頭方向飛　「下降」　「衝」：加速　放手就自動跟標記飛' : 'WASD 向鏡頭方向飛　C 下降　Shift 衝刺　放手就自動跟標記飛', 7);
  }

  // ======================= per frame =======================
  function update(dt, t) {
    if (!M.on) return;
    M.t += dt; M.dt = dt;
    if (M.phase === 'entry') return entryTick(dt, t);
    if (M.phase === 'explore') { EX.tick(dt, t); if (EX.where === 'surface') worldTick(dt, t); return; }
    if (M.phase === 'fly' || M.phase === 'land') flyTick(dt, t);
    else walkTick(dt, t);
    worldTick(dt, t);
  }

  // ---- entry: a scripted fall from orbit, 30× faster than life ----
  const ENTRY = 13;
  // over the real crater it is one unbroken shot: 400 km up and 590 km out, down along the old river, and at the end the stick is yours
  const FALL = 17, eD = new THREE.Vector3(PAD.x - START_J.x, 0, PAD.z - START_J.z).normalize(), eR = new THREE.Vector3(-eD.z, 0, eD.x), eP = new THREE.Vector3(), eN = new THREE.Vector3(), eS = new THREE.Vector3();
  const fallAt = (T, o) => { const u = clamp(1 - T / FALL, 0, 1), left = u * FALL, d = 900 * left + 575000 * Math.pow(u, 3.1), h = 9000 + 120 * left + 388000 * Math.pow(u, 3.3); return o.set(START_J.x - eD.x * d, h, START_J.z - eD.z * d); };
  function fallTick(dt, t) {
    const T = Math.min(M.t, FALL); fallAt(T, eP); fallAt(T + 0.05, eN); const v = eN.sub(eP).multiplyScalar(20), sp = v.length(), h = eP.y; if (T >= FALL - 0.06) v.copy(eD).multiplyScalar(900).setY(-120);
    fl.pos.copy(eP); fl.vel.copy(v).normalize().multiplyScalar(Math.min(sp, 900)); hero.root.position.copy(eP); hero.st.pos.copy(eP);
    const glow = smooth(135000, 70000, h) * (1 - smooth(30000, 15000, h)), w = smooth(3.2, 8.5, M.t), late = smooth(FALL * 0.62, FALL, M.t);
    hero.setShield(glow, eS.copy(v).normalize()); hero.st.thrust = M.t < 3.4 ? 0.95 : lerp(0.3, 0.5, late); hero.st.mode = 'fly'; hero.root.rotation.set(lerp(0.95 * smooth(1.6, 5, M.t), 0.28, late), Math.atan2(eD.x, eD.z), 0.10 * Math.sin(t * 0.9) * (1 - late), 'YXZ'); hero.animate(dt, t, 0);
    // the camera hangs back at first, then comes in over his shoulder; the horizon stays in the upper third as the world flattens out
    const dip = Math.acos(R_KM / (R_KM + h / 1000)), D = lerp(30, 6.9, w), e = lerp(dip + lerp(0.13, 0.20, w), 0.25, late), sd = lerp(10, 1.24, w), jig = glow * 0.05;
    cam.position.copy(eP).addScaledVector(eD, -Math.cos(e) * D).addScaledVector(eR, sd); cam.position.y += 1 + Math.sin(e) * D; if (jig > 0.002) cam.position.add(eN.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(jig));
    cam.up.set(0, 1, 0); cam.lookAt(eN.copy(eP).addScaledVector(eR, lerp(4.5, 1.24, w)).setY(eP.y + 1)); cam.fov = lerp(52, 62, late); G.fov = cam.fov; ctx.eyes(cam, ms, hero, eN.copy(cam.position).sub(eP).normalize(), dt, { ahead: 0.24, fov: 0 });
    const real = lerp(900, 3400, smooth(9000, 70000, h)), n = Math.round(sp / real); $('timeLabel').textContent = n > 1 ? `時間加快 ×${n}` : '';
    if (M.t > 0.4 && beat('e1')) ui.say('六分儀', '離軌燒，交俾我。', 2.4);
    if (M.t > 3.6 && beat('e2')) ui.say('六分儀', '入大氣，每秒 3.4 公里，係呢度音速嘅十四倍。空氣得地球一百分之一厚，護盾頂得住。', 4.6);
    if (M.t > 8.6 && beat('e3')) ui.say('萊拉', '我見到你喇。天上一粒火。', 2.8, '火星　延遲 0.04 毫秒');
    if (M.t > 11.6 && beat('e5')) ui.say('六分儀', '耶澤羅隕石坑。下面嗰道坑，三十幾億年前係條河，水衝入嚟，浸成一個湖。', 5);
    audio.rumble(0.12 + glow * 0.5); audio.wind(glow * 0.6 + 0.2 * late, 300 + glow * 700); audio.breath(true, t * 1.6); G.clock += dt; worldTick(dt, t);
    if (M.t >= FALL && beat('e4')) { $('timeLabel').textContent = ''; G.fDist = 6.9; G.heroYaw = Math.atan2(eD.x, eD.z); G.lean = 0.28; startSurface(true); }
  }
  function entryTick(dt, t) {
    if (J) return fallTick(dt, t);
    const k = clamp(M.t / ENTRY, 0, 1);
    const a = 400 * Math.exp(-3.79 * k);                       // km above the surface: 400 → 9
    const x = 20 + 580 * (Math.exp(-3.6 * k) - Math.exp(-3.6)) / (1 - Math.exp(-3.6));   // km to go: 600 → 20
    const curve = x * x / (2 * R_KM);
    const P = _v.set(-x, a - curve, 0);
    const k2 = clamp((M.t + 0.05) / ENTRY, 0, 1), a2 = 400 * Math.exp(-3.79 * k2), x2 = 20 + 580 * (Math.exp(-3.6 * k2) - Math.exp(-3.6)) / (1 - Math.exp(-3.6));
    const vel = _w.set(-x2 + x, (a2 - x2 * x2 / (2 * R_KM)) - (a - curve), 0).normalize();
    const glow = smooth(3, 6, M.t) * (1 - smooth(10.5, 12.6, M.t));
    entryHero.setShield(glow, vel);
    entryHero.st.thrust = M.t < 4 ? 0.9 : 0.35; entryHero.st.mode = 'fly';
    entryHero.root.rotation.set(0.9 * smooth(2, 5, M.t), Math.PI / 2, 0, 'YXZ');   // facing the way he falls, leaning into it
    entryHero.animate(dt, t, 0);
    // camera: wide and above to start, then in close behind him with the horizon arc on top
    const w = smooth(3.5, 7, M.t);
    const off = new THREE.Vector3(lerp(-28, -5.5, w), lerp(9, 2.8, w), lerp(10, 2.2, w));
    gCamNear.position.copy(off); gCamNear.up.set(0, 1, 0);
    gCamNear.lookAt(new THREE.Vector3(lerp(10, 6, w), lerp(-3, -1.6, w), 0));
    gCamFar.quaternion.copy(gCamNear.quaternion); gCamFar.position.copy(P).addScaledVector(off, 1e-3);
    globeMat.uniforms.uCam.value.copy(gCamFar.position);
    if (M.t > 0.4 && beat('e1')) ui.say('六分儀', '離軌燒，交俾我。', 2.6);
    if (M.t > 3.6 && beat('e2')) ui.say('六分儀', `入大氣，每秒 3.4 公里，係呢度音速嘅十四倍。空氣得地球一百分之一厚，護盾頂得住。`, 5);
    if (M.t > 8.4 && beat('e3')) ui.say('萊拉', '我見到你喇。天上一粒火。', 3.6, '火星　延遲 0.04 毫秒');
    audio.rumble(0.12 + glow * 0.5); audio.wind(glow * 0.6, 300 + glow * 700); audio.breath(true, t * 1.6);
    if (M.t > ENTRY && beat('e4')) { ctx.flash && ctx.flash(true); $('timeLabel').textContent = ''; startSurface(); }
  }

  // ---- flying down to the station ----
  const PADC = new THREE.Vector3();
  function flyTick(dt, t) {
    const boost = ctx.flyControls(dt);
    const dir = ctx.dir;
    const gh = groundH(fl.pos.x, fl.pos.z);
    PADC.set(PAD.x, 0.5, PAD.z);
    const dPad = Math.hypot(fl.pos.x - PAD.x, fl.pos.z - PAD.z), alt = fl.pos.y - gh;
    if (M.phase === 'fly' && dPad < 240 && alt < 140) {
      M.phase = 'land'; ui.say('六分儀', '自動降落。放鬆，我帶你落停機坪。', 3.4); ui.obj('降落中'); $('wp').classList.add('near');
    }
    if (M.phase === 'land') {
      // over the pad first, then straight down onto it
      const over = dPad > 3 ? 1 : 0;
      const tgt = _v.set(PAD.x, over ? Math.max(0.5 + 18, Math.min(fl.pos.y, 60)) : 0.6, PAD.z);
      const dd = tgt.distanceTo(fl.pos);
      dir.subVectors(tgt, fl.pos).normalize(); fl.cap = 3 + 0.9 * dd;
      if (!over && fl.pos.y < 0.9) { touchdown(); return; }
    }
    // hands off, the suit follows the marker down by itself; touch anything and the stick is yours again
    const held = Math.hypot(input.move.x, input.move.y) > 0.05 || boost || ['jump', 'rise', 'sink'].some((k) => input.held.has(k)); if (held) { M.idle = 0; M.auto = false; } else M.idle = (M.idle || 0) + dt;
    if (M.phase === 'fly' && (M.auto || M.idle > 3.5)) { const want = gh + 70 + dPad * 0.46, sp = clamp(40 + dPad * 0.14, 40, 900); dir.set(PAD.x - fl.pos.x, 0, PAD.z - fl.pos.z).normalize(); dir.y = clamp((want - fl.pos.y) / Math.max(400, dPad * 0.22) - 0.42, -1.1, 0.5); dir.normalize().multiplyScalar(clamp(sp / vmaxMars(fl.pos.y), 0.06, 1)); }
    fl.step(dt, dir, boost && M.phase !== 'land');
    // never through the ground
    if (fl.pos.y < gh + 0.6) { fl.pos.y = gh + 0.6; if (fl.vel.y < 0) fl.vel.y *= -0.1; }
    ctx.poseFlyer(hero, dt);
    hero.root.position.copy(fl.pos); hero.st.pos.copy(fl.pos);
    G.clock += dt;
    // camera: over the shoulder, kept above the ground
    const camOff = ctx.camOff, L = camOff.length();
    const sh = new THREE.Vector3().copy(camOff).negate().cross(UPV).normalize().multiplyScalar(0.18 * L);   // over the right shoulder
    cam.position.copy(fl.pos).add(_v.set(0, 1, 0)).add(camOff).add(sh);
    const cg = groundH(cam.position.x, cam.position.z) + 0.8; if (cam.position.y < cg) cam.position.y = cg;
    cam.up.set(0, 1, 0); cam.lookAt(_v.copy(fl.pos).add(_w.set(0, 1, 0)).add(sh));
    cam.fov = G.fov; cam.updateProjectionMatrix(); ctx.eyes(cam, ms, hero, _v.copy(camOff).normalize(), dt, { ahead: 0.24, fov: 0 });
    waypoint(dPad, alt);
    if (M.t > 6 && beat('f1')) ui.say('萊拉', '你嘅訊號喺我頭頂。延遲……冇咗，得返幾微秒。', 4.2, lag());
    if (M.t > 14 && beat('f2')) ui.say('萊拉', '見唔見到座塔？天線向住天嗰個就係我。', 4, lag());
    if (alt < 2500 && beat('f3')) ui.say('六分儀', '風速每秒 20 米，但空氣太薄，推唔郁你。', 3.8);
    audio.rumble(fl.thrust * 0.3); audio.wind(clamp(fl.speed / 600, 0.05, 1) * 0.35 * Math.sqrt(rhoMars(fl.pos.y) / RHO0), 260 + fl.speed); audio.breath(true, t * 1.5); audio.hum(0.25);
  }
  function waypoint(dPad, alt) {
    const el = $('wp'); if (el.classList.contains('hidden')) return;
    const p = _v.set(PAD.x, 1.5, PAD.z), d = p.distanceTo(fl.pos);
    const proj = p.clone().project(cam);
    let x = proj.x, y = proj.y; const behind = proj.z > 1;
    if (behind) { x = -x; y = -y; if (Math.hypot(x, y) < 0.05) y = -1; }
    const off = behind || Math.abs(x) > 0.9 || Math.abs(y) > 0.8;
    if (off) { const m = Math.max(Math.abs(x) / 0.9, Math.abs(y) / 0.8); x /= m; y /= m; }
    el.style.transform = `translate(${(x + 1) / 2 * innerWidth}px, ${(1 - y) / 2 * innerHeight}px)`;
    el.classList.toggle('off', off); el.classList.toggle('lft', x > 0.5);
    if (off) el.style.setProperty('--a', `${Math.atan2(-y, x) * 180 / Math.PI + 90}deg`);
    $('wpD').textContent = d >= 10000 ? `${(d / 1000).toFixed(0)} km` : d >= 1000 ? `${(d / 1000).toFixed(1)} km` : `${d.toFixed(0)} m`;
    void dPad; void alt;
  }
  function touchdown() {
    M.phase = 'walk'; M.t = 0; fl.vel.set(0, 0, 0); fl.cap = Infinity;
    $('wp').classList.add('hidden'); ui.obj('行去萊拉度');
    hero.st.mode = 'walk'; hero.st.g = G_MARS; hero.st.heavy = 1; hero.st.thrust = 0; hero.setShield(0);
    hero.place(_v.set(PAD.x, 0.5, PAD.z), Math.atan2(DOOR.x - PAD.x, DOOR.z - PAD.z));
    hero.root.rotation.set(0, hero.st.yaw, 0);
    M.camYaw = hero.st.yaw + Math.PI; M.camPitch = 0.12;
    audio.burst(160, 0.4, 0.3, 'lowpass');
    ui.say('六分儀', '著陸。火星重力 0.38 g，你可以跳得好高。', 3.6);
    ui.hint(input.touch ? '搖桿行路　「跳」' : 'WASD 行路　空白鍵 跳', 5);
  }

  // ---- on foot: Lyra comes out to meet you ----
  const floor = { floorAt: (x, z) => (Math.hypot(x - PAD.x, z - PAD.z) < 14.3 ? 0.5 : J ? groundH(x, z) : Math.max(0, groundH(x, z))) };
  function walkTick(dt, t) {
    if (M.phase === 'walk') {
      hero.st.face = ctx.EYE.on && ctx.EYE.k > 0.4 ? M.camYaw + Math.PI : null; hero.update(dt, M.camYaw, [], t, floor);
      for (const c of colliders) { const dx = hero.st.pos.x - c.x, dz = hero.st.pos.z - c.z, d = Math.hypot(dx, dz), r = c.r + hero.st.radius; if (d < r && d > 1e-4) { hero.st.pos.x = c.x + dx / d * r; hero.st.pos.z = c.z + dz / d * r; } }
      hero.root.position.copy(hero.st.pos);
      // Lyra walks to you
      const to = _v.subVectors(hero.st.pos, M.lyraP).setY(0), d = to.length();
      const sp = d > 2.4 ? Math.min(1.5, (d - 2.4) * 1.2) : 0;
      if (sp > 0) { M.lyraP.addScaledVector(to.normalize(), sp * dt); M.lyraYaw = dampAngle(M.lyraYaw, Math.atan2(to.x, to.z), 6, dt); }
      lyra.st.speed = damp(lyra.st.speed, sp, 8, dt);
      if (M.t > 1.2 && beat('w1')) ui.say('萊拉', '維加！', 2.2, lag());
      if (d < 3.0 && M.t > 2) beginReunion();
    }
    if (M.phase === 'reunion') reunionTick(dt, t);
    if (M.phase === 'end') { hero.animate(dt, t, 0); }
    // Lyra on the ground
    M.lyraP.y = floor.floorAt(M.lyraP.x, M.lyraP.z);
    lyra.root.position.copy(M.lyraP); lyra.root.rotation.set(0, M.lyraYaw, 0); lyra.st.pos.copy(M.lyraP);
    lyra.animate(dt, t, lyra.st.speed > 0.05 ? 1 : 0);
    if (M.phase !== 'reunion' && M.phase !== 'end') walkCam(dt);
    G.clock += dt;
    audio.rumble(0.03 + M.alarm * 0.4); audio.wind(0.12, 240); audio.breath(true, t * 1.3); audio.hum(0.25);
  }
  const pivot = new THREE.Vector3(), ray = new THREE.Vector3();
  function walkCam(dt) {
    const sens = input.touch ? 0.006 : 0.0045;
    M.camYaw -= input.look.dx * sens; M.camPitch = clamp(M.camPitch + input.look.dy * sens * 0.8, -0.6, 1.1);
    hero.headPos(pivot); pivot.y -= 0.15;
    ray.set(Math.sin(M.camYaw) * Math.cos(M.camPitch), Math.sin(M.camPitch), Math.cos(M.camYaw) * Math.cos(M.camPitch));
    cam.position.copy(pivot).addScaledVector(ray, M.camDist);
    const g = floor.floorAt(cam.position.x, cam.position.z) + 0.4; if (cam.position.y < g) cam.position.y = g;
    cam.up.set(0, 1, 0); cam.lookAt(pivot); cam.fov = 60; cam.updateProjectionMatrix(); ctx.eyes(cam, ms, hero, ray, dt);
  }

  // ---- the reunion: about a minute, then the ground starts to move ----
  const SCRIPT = [
    ['萊拉', '……你真係嚟咗。'],
    ['維加', '我答應過你。'],
    ['萊拉', '地球最後嗰幕，我喺中繼站睇咗三次。每一次，都遲咗 5 分 51 秒。'],
    ['維加', '跟我走。晨星號載得落你。'],
    ['萊拉', '我唔走得。火星同木衛二仲有幾萬人，個中繼站係大家唯一可以同對方講嘢嘅地方。'],
    ['萊拉', '呢塊係我改過嘅通訊晶片。你去到幾遠，我都收到你。', 'chip'],
    ['維加', '就算延遲幾多年？'],
    ['萊拉', '就算延遲幾多年。'],
  ];
  // each line starts when the one before has finished: [start, who, text, duration, tag]
  const LINES = []; { let at = 0.8; for (const [who, text, tag] of SCRIPT) { const dur = Math.max(2.6, text.length * 0.15 + 1.1); LINES.push([at, who, text, dur, tag]); at += dur + 0.35; } }
  const T_CHIP = LINES.find((l) => l[4] === 'chip')[0], T_TALK = LINES[LINES.length - 1][0] + LINES[LINES.length - 1][3];
  let reunionCam = null;
  function beginReunion() {
    M.phase = 'reunion'; M.t = 0; ui.clear(); ui.obj(''); $('game').classList.add('cine');
    hero.setVisorUp(true); lyra.setVisorUp(true);      // sun-visors up: they see each other's faces
    hero.st.frozen = true; lyra.st.speed = 0;
    // face each other, a step apart
    const mid = new THREE.Vector3().addVectors(hero.st.pos, M.lyraP).multiplyScalar(0.5);
    const dirV = new THREE.Vector3().subVectors(M.lyraP, hero.st.pos).setY(0).normalize();
    hero.st.pos.copy(mid).addScaledVector(dirV, -0.76); M.lyraP.copy(mid).addScaledVector(dirV, 0.76);
    hero.st.yaw = Math.atan2(dirV.x, dirV.z); M.lyraYaw = hero.st.yaw + Math.PI;
    hero.root.position.copy(hero.st.pos); hero.root.rotation.set(0, hero.st.yaw, 0);
    const side = new THREE.Vector3(dirV.z, 0, -dirV.x);
    if (side.dot(new THREE.Vector3(-mid.x, 0, -mid.z)) > 0) side.negate();      // camera away from the dome: the station stands behind them
    reunionCam = { mid: mid.clone().setY(mid.y + 1.35), side, dirV: dirV.clone() };
  }
  // two people in helmets: chin up out of the collar, eyes on each other. Whoever speaks uses head and hands
  const ACT = [{ talk: 0, down: 0, away: 0, give: 0 }, { talk: 0, down: 0.8, away: 0, give: 0 }];
  const gS = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.12, 0.05, -0.16)), gE = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.30, -0.35, 0));
  const facing = (p, n) => (dt, t) => { const r = p.rig, k = ACT[n]; r.neck.rotation.x += -0.40 + 0.20 * k.down + (Math.sin(t * 4.7 + n) * 0.028 + Math.sin(t * 7.3) * 0.014) * k.talk + Math.sin(t * 0.8 + n * 2) * 0.018; r.neck.rotation.y += Math.sin(t * 1.9 + n) * 0.05 * k.talk + 0.55 * k.away; r.neck.rotation.z += Math.sin(t * 1.3 + n * 3) * 0.03 * k.talk; if (r.real && r.real.face) { r.real.face.w -= 0.34 * k.down; r.real.face.z += 0.30 * k.away; }
    if (k.give > 0.002) { r.armR.sh.quaternion.slerp(gS, k.give); r.armR.el.quaternion.slerp(gE, k.give); } };
  const idleHead = (dt, t) => { lyra.rig.neck.rotation.x += -0.34 + Math.sin(t * 0.8) * 0.02; };
  const hA = new THREE.Vector3(), hB = new THREE.Vector3(), cP = new THREE.Vector3(), cL = new THREE.Vector3(), hnd = [new THREE.Vector3(), new THREE.Vector3()];
  function reunionTick(dt, t) {
    const T = M.t, S = [0, 0]; let line = -1; if (beat('r')) { hero.rig.pose = facing(hero, 0); lyra.rig.pose = facing(lyra, 1); hero.st.lookAround = lyra.st.lookAround = 0.05; }
    for (let i = 0; i < LINES.length; i++) { const [at, who, text, dur] = LINES[i]; if (T <= at) break; line = i; if (beat('r' + at)) ui.say(who, text, dur, who === '萊拉' ? '火星　延遲 0 秒' : ''); if (T < at + dur - 0.5) S[who === '萊拉' ? 1 : 0] = 1; }
    const ch = T - T_CHIP, l4 = T - LINES[4][0], look = ch > 0.4 && ch < 4.4 ? 1 : 0, end = T > T_TALK;
    const go = (o, k, v, r) => { o[k] = damp(o[k], v, r, dt); };
    go(ACT[0], 'talk', S[0], 5); go(ACT[1], 'talk', S[1], 5); go(ACT[0], 'down', look, 3.4); go(ACT[1], 'down', T < 0.9 ? 0.8 : look, T < 3 ? 2 : 3.4); go(ACT[1], 'away', l4 > 0.1 && l4 < 1.9 ? 1 : 0, 2.6); go(ACT[0], 'away', end && T > T_TALK + 1.6 ? 0.6 : 0, 2); go(ACT[1], 'away', end && T > T_TALK + 1.8 ? -0.6 : ACT[1].away, 2);
    go(ACT[1], 'give', ch > 0.5 && ch < 3.5 ? 1 : 0, 3); go(ACT[0], 'give', ch > 1.6 && ch < 4.6 ? 1 : 0, 3.2); hero.st.say = S[0]; lyra.st.say = S[1]; hero.st.talk = ACT[0].talk * 0.55; lyra.st.talk = ACT[1].talk * 0.75 * (1 - ACT[1].give);
    // the ground shivers: something under the plain, with the beacon's own signature
    if (T > T_TALK + 1.2 && beat('a0')) { M.alarm = 0.5; ctx.shake && ctx.shake(0.4); ui.say('六分儀', '地震儀有反應。震源喺地底，東北面大約五百米。', 4.2); }
    if (T > T_TALK + 5.6 && beat('a1')) { M.alarm = 0; ui.say('萊拉', '又係佢。熔岩管入面有嘢。每次震完，地底嘅熱就高少少。', 4.8, '火星　延遲 0 秒'); }
    if (T > T_TALK + 10.6 && beat('a2')) ui.say('六分儀', '震源嘅能量特徵同信標一樣。係築界者嘅嘢。', 4.2);
    if (T > T_TALK + 15 && beat('a3')) { ui.say('萊拉', '攞住，我把等離子切割器。外面唔止你一個：上個禮拜開始，隕石坑西北面有收割者。', 5.6, '火星　延遲 0 秒'); hero.setCutter(true, 0.7, 0); }
    if (T > T_TALK + 21.2 && beat('a4')) { hero.setVisorUp(false); lyra.setVisorUp(false); hero.rig.pose = null; lyra.rig.pose = idleHead; hero.st.talk = lyra.st.talk = hero.st.say = lyra.st.say = 0; hero.st.lookAround = 1; lyra.st.lookAround = 0.2; M.phase = 'explore'; $('game').classList.remove('cine'); EX.begin(false); return; }
    hero.animate(dt, t, 0); lyra.st.speed = 0;
    // the chip goes from her glove to his
    [lyra, hero].forEach((p, i) => { p.root.updateWorldMatrix(true, true); hnd[i].set(0.0, -0.405, 0.075).applyMatrix4(p.rig.armR.el.matrixWorld); });
    if (ch > 0.7 && ch < 5) { chip.visible = true; chip.position.copy(hnd[0]).lerp(hnd[1], smooth(2.3, 3.0, ch)); chip.rotation.set(0.3, M.lyraYaw, 0.2); } else chip.visible = false;
    // cut like a film: the two of them, then whoever is speaking, over the other's shoulder or close; always from the same side
    const rc = reunionCam, d = rc.dirV, s = rc.side, shot = line < 0 || line === 0 ? 'two' : end && T > T_TALK + 0.9 ? 'out' : line === 5 && ch > 0.7 && ch < 4.1 ? 'chip' : ['two', 'A', 'B', 'a', 'b', 'b', 'a', 'b'][line];
    hA.copy(hero.st.pos).addScaledVector(d, 0.10).setY(hero.st.pos.y + 1.60); hB.copy(M.lyraP).addScaledVector(d, -0.10).setY(M.lyraP.y + 1.52); if (shot !== M.shot) { M.shot = shot; M.shotT = 0; } const q = (M.shotT += dt); let fov = 30;
    if (shot === 'two') { cP.copy(rc.mid).addScaledVector(s, 3.5 - 0.16 * q).addScaledVector(d, -0.55 + 0.07 * q); cP.y += 0.14; cL.copy(rc.mid); cL.y += 0.02; fov = 37; }
    else if (shot === 'chip') { cP.copy(rc.mid).addScaledVector(s, 1.45 - 0.03 * q).addScaledVector(d, -0.12); cP.y += -0.02 + 0.03 * q; cL.copy(rc.mid); cL.y += -0.17 + 0.06 * q; fov = 36; }
    else if (shot === 'out') { const o = smooth(0, 4.5, q); cP.copy(rc.mid).addScaledVector(s, lerp(3.2, 6.6, o)).addScaledVector(d, lerp(0.4, -5.4, o)); cP.y += lerp(0.2, 2.2, o); cL.copy(rc.mid).lerp(_w.set(380, 30, -340), o * 0.3 * (1 - smooth(T_TALK + 13, T_TALK + 16, T))); fov = lerp(40, 50, o); }
    else { const B = shot === 'B' || shot === 'b', me = B ? hB : hA, you = B ? hA : hB, g = B ? -1 : 1; if (shot === 'A' || shot === 'B') cP.copy(you).addScaledVector(d, g * (0.42 - 0.015 * q)).addScaledVector(s, 0.60); else cP.copy(me).addScaledVector(d, g * (1.22 - 0.02 * q)).addScaledVector(s, 0.40); cP.y += shot === 'A' || shot === 'B' ? 0.07 : -0.03; cL.copy(me); cL.y += shot === 'A' || shot === 'B' ? -0.10 : -0.03; fov = shot === 'A' || shot === 'B' ? 31 : 29; }
    cP.x += Math.sin(t * 0.7) * 0.006; cP.y += Math.sin(t * 1.1) * 0.005; if (M.alarm) cP.add(_w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.03 * M.alarm));
    const as = innerWidth / innerHeight; cam.position.copy(cP); cam.up.set(0, 1, 0); cam.lookAt(cL); cam.fov = as < 1.2 ? Math.min(74, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * Math.min(2.2, 1.2 / as)) * 180 / Math.PI) : fov; cam.updateProjectionMatrix();
  }

  // ---- the world ticking along ----
  // boots and rockets on loose ground
  let foot = 0;
  function footing(dt, airborne, h) {
    const p = hero.st; if (airborne) { const g = groundH(fl.pos.x, fl.pos.z); if (h - g < 26 && Math.hypot(fl.pos.x - PAD.x, fl.pos.z - PAD.z) > 15) J.dust.jet(fl.pos.x, fl.pos.z, h - g, fl.thrust, dt); return; }
    const c = (p.cy || 0) < 0.5 ? 0 : 1; if (c === foot) return; foot = c; if (!p.onGround || p.speed < 0.4 || p.mode !== 'walk' || clear(p.pos.x, p.pos.z, false)) return;
    const s = c ? 1 : -1, x = p.pos.x + Math.cos(p.yaw) * 0.11 * s + Math.sin(p.yaw) * 0.1, z = p.pos.z - Math.sin(p.yaw) * 0.11 * s + Math.cos(p.yaw) * 0.1; J.dust.print(x, z, p.yaw + s * 0.06, 1); J.dust.step(x, z, p.yaw, 0.3 + p.speed * 0.16);
  }
  function worldTick(dt, t) {
    const airborne = airNow();
    const h = airborne ? fl.pos.y : hero.st.pos.y;
    const k = Math.exp(-Math.max(0, h) / HS);
    mskyMat.uniforms.uK.value = k;
    ms.fog.color.setRGB(0.70 * lerp(0.03, 1, k), 0.485 * lerp(0.03, 1, k), 0.325 * lerp(0.03, 1, k)); ms.fog.density = 0.000045 * (0.4 + 0.6 * k);
    hemi.intensity = J ? Math.PI * JS.hemiK * lerp(0.3, 1, k) : 0.28 + 0.2 * k;
    // the sun's shadow box follows whoever is near the ground
    const focus = airborne ? fl.pos : hero.st.pos;
    sun.target.position.set(focus.x, J ? (airborne ? focus.y + 0.9 : groundH(focus.x, focus.z)) : Math.max(0, groundH(focus.x, focus.z)), focus.z); sun.position.copy(sun.target.position).addScaledVector(SUN, 400);
    motes.position.copy(focus); if (pebbles && (!airborne || h < 300)) pebbles.update(focus); if (J) footing(dt, airborne, h);
    const mp = mg.attributes.position.array, rv = fl.vel;
    for (let i = 0; i < MN; i++) { for (let a = 0; a < 3; a++) { const key = a === 0 ? 'x' : a === 1 ? 'y' : 'z'; mp[i * 3 + a] -= rv[key] * 0.05 * dt; if (mp[i * 3 + a] > 40) mp[i * 3 + a] -= 80; else if (mp[i * 3 + a] < -40) mp[i * 3 + a] += 80; } }
    mg.attributes.position.needsUpdate = true; motes.material.opacity = 0.6 * k;
    devilMat.uniforms.uT.value = t; devils.forEach((d) => { d.a += dt * 0.02; const x = d.x + Math.sin(d.a) * 200; if (d.far) d.far.x = x; else d.m.position.x = x; d.m.rotation.y += dt * 0.6; });
    beacon.material.color.setRGB(fract(t * 0.7) < 0.15 ? 1 : 0.25, 0.08, 0.05);
    padLights.forEach((b, i) => b.material.color.setRGB(1, 0.69, 0.38).multiplyScalar(fract(t * 0.8 - i / 16) < 0.12 ? 1.6 : 0.5));
    bursts.forEach((b) => { b.t += dt; b.s.scale.setScalar(20 + b.t * 40); b.s.position.y += dt * 10; b.s.material.opacity = Math.max(0, 0.55 * Math.min(1, b.t * 2) * (1 - b.t / 5)); });
  }
  const fract = (x) => x - Math.floor(x);

  function render(W, H) {
    if (M.phase === 'explore') return EX.render(W, H, G.t);
    const post = EX.post;
    if (M.phase === 'entry' && !J) {
      gCamFar.aspect = gCamNear.aspect = W / H; gCamFar.updateProjectionMatrix(); gCamNear.updateProjectionMatrix();
      post.look({ bloom: 0.42, thr: 0.86, vig: 0.34, grain: 0.03, tint: [1.02, 1, 0.98], lift: [0, 0, 0] }); post.render(gNear, gCamNear, W, H, G.t, { scene: gFar, cam: gCamFar });
      return;
    }
    cam.aspect = W / H; cam.updateProjectionMatrix();
    EX.grade(); post.render(ms, cam, W, H, G.t, EX.behind(W, H));
  }
  function stop() { if (M.on) EX.stop(); M.on = false; renderer.shadowMap.enabled = false; $('wp').querySelector('b').textContent = '晨星號'; }
  return { start, update, render, stop, M, hero, lyra, EX, cam, ms, get phase() { return M.phase; },
    get flying() { return M.phase === 'fly' || M.phase === 'land' || (M.phase === 'explore' && EX.flying); } };
}
