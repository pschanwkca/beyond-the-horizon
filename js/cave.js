// Beyond the Horizon · the lava tube under the plain: a skylight you drop through, brine pools, the blind walkers'
// galleries, and at the far end the warm chamber where the guardian keeps the shard.
// A lava tube is the drained channel of an old lava flow: a long arched tunnel, here ~10 m high and 12–18 m wide,
// opening into a wider chamber. The shard's steady heat keeps the perchlorate brine liquid (the salt lowers its
// freezing point to about −70 °C), so microbial mats grow round the pools and things that eat them.
import * as THREE from 'three';
import { makeEnv } from './env.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rockGeo, rockMat, rockBump, rockAlbedo, safeBump } from './rock.js';
import { clamp, smooth, lerp, mulberry, fbm, GLSL_NOISE } from './util.js';

// the path of the tube (x, z), metres; the skylight is over the first point
const PATH = [[0, 0], [2, 18], [-6, 38], [-4, 58], [8, 78], [14, 96], [10, 114], [2, 130], [0, 146], [0, 166]];
const CH_C = 2;                       // samples per metre
export function createCave(renderer) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x120c0a, 0.017);
  scene.background = new THREE.Color(0x070504);
  // dim reflections: black rock, a warm glow up the tube, cold blue frost underfoot
  scene.environment = makeEnv(renderer, { zenith: 0x0c0806, horizon: 0x2a1a12, ground: 0x0e1418, sun: new THREE.Vector3(0, 1, 0.3), sunColor: 0xffb070, sunK: 0.25, band: 0.1, gain: 0.6 });
  const curve = new THREE.CatmullRomCurve3(PATH.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const L = curve.getLength(), N = Math.ceil(L * CH_C);
  const S = [];                       // samples: point, tangent, side, half width, height
  for (let i = 0; i <= N; i++) {
    const u = i / N, p = curve.getPointAt(u), tg = curve.getTangentAt(u).setY(0).normalize();
    const s = u * L;
    const chamber = smooth(L - 40, L - 22, s), end = smooth(L - 6, L, s);
    const w = lerp(6.5 + 1.6 * Math.sin(s * 0.09) + 0.8 * Math.sin(s * 0.23 + 1), 19, chamber) * (1 - end * 0.85);
    const h = lerp(8.5 + 1.5 * Math.sin(s * 0.07 + 2), 15, chamber) * (1 - end * 0.6);
    S.push({ p, tg, side: new THREE.Vector3(tg.z, 0, -tg.x), w: Math.max(0.6, w), h, s });
  }
  const ENTRY = S[6].p.clone(), CHAMBER = S[Math.round((L - 20) * CH_C)].p.clone(), SHARD = CHAMBER.clone();
  const SKY = S[0].p.clone();

  // ---------------- the tunnel shell ----------------
  const RING = 88, pos = [], uv = [], idx = [];
  const R0 = mulberry(4);
  const bump = (a, b) => (Math.sin(a * 1.7 + b * 0.31) * 0.5 + Math.sin(a * 4.1 - b * 0.73) * 0.25 + Math.sin(a * 9.3 + b * 1.9) * 0.12);
  for (let i = 0; i <= N; i++) {
    const { p, side, w, h, s } = S[i];
    for (let j = 0; j <= RING; j++) {
      const th = j / RING * Math.PI;                    // 0 = right floor edge, π = left floor edge, over the top
      // a drained lava channel: benches left at each stand of the flow, linings that peeled, a scalloped roof
      const wl = Math.sin(th) * h, side1 = Math.cos(th) > 0 ? 1 : 2, up = smooth(0.35, 0.8, Math.sin(th));
      let bench = 0; for (const [lv, d] of [[1.15, 0.055], [2.3, 0.04], [3.7, 0.03]]) { const q = wl - lv - 0.35 * fbm(s * 0.07 + lv * 9, side1 * 7, 2); bench += d * Math.exp(-Math.pow(q > 0 ? q * 1.6 : q * 6, 2)) * (0.5 + 0.9 * Math.max(0, fbm(s * 0.16 + lv, side1 * 3.3, 2) + 0.45)); }
      const rough1 = fbm(th * 3.4 + 11, s * 0.33, 4) * 0.075 + (0.5 - Math.abs(fbm(th * 5.2 - 7, s * 0.55 + 3, 3))) * 0.05 * up, peel = smooth(0.12, 0.2, fbm(th * 2.1 + 31, s * 0.12 + 5, 3)) * 0.045;
      const n = 1 + rough1 + peel - bench - 0.02;
      const x = Math.cos(th) * w * n, y = Math.sin(th) * h * n - 0.2 + (th < 0.15 || th > Math.PI - 0.15 ? -0.3 : 0);
      pos.push(p.x + side.x * x, y, p.z + side.z * x); uv.push(j / RING * 6, s / 6);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < RING; j++) {
    const a = i * (RING + 1) + j, b = a + RING + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); tg.setIndex(idx); tg.computeVertexNormals();
  // basalt under a skin of glaze: scanned-rock relief wrapped three ways, flow lines drawn along the tube, wet shine, salt low down
  const basalt = (m, { rope = 0, frostK = 0.8, salt = 0.6, scale = 0.42, amp = 3 } = {}) => {
    m.map = null; m.bumpMap = rockBump(); m.bumpScale = amp;
    m.onBeforeCompile = (sh) => { safeBump(sh); sh.uniforms.uFrost = frostU; sh.uniforms.uAlb = { value: rockAlbedo() }; sh.uniforms.uRk = { value: rockBump() };
      sh.vertexShader = 'varying vec3 vWp, vWn; varying vec2 vTu;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vec4 bw = vec4(transformed, 1.0); vec3 bn = objectNormal;
        #ifdef USE_INSTANCING
          bw = instanceMatrix * bw; bn = mat3(instanceMatrix) * bn;
        #endif
        vWp = (modelMatrix * bw).xyz; vWn = normalize(mat3(modelMatrix) * bn); vTu = uv;`);
      sh.fragmentShader = `varying vec3 vWp, vWn; varying vec2 vTu; uniform float uFrost; uniform sampler2D uAlb, uRk; float gWe, gSa;
        vec3 tw(){ vec3 w = pow(abs(normalize(vWn)) + 1e-3, vec3(4.0)); return w / (w.x + w.y + w.z); }
        float tb(sampler2D t, float k){ vec3 w = tw(), q = vWp * k; return texture2D(t, q.zy).r * w.x + texture2D(t, q.xz).r * w.y + texture2D(t, q.xy).r * w.z; }
        vec3 tc(sampler2D t, float k){ vec3 w = tw(), q = vWp * k; return texture2D(t, q.zy).rgb * w.x + texture2D(t, q.xz).rgb * w.y + texture2D(t, q.xy).rgb * w.z; }
        ${rope ? `float ropes(){ vec2 p = vec2(vTu.x * 1.0, vTu.y); float b = tb(uRk, 0.07), fl = vTu.y * 5.0 + sin(vTu.x * 2.6) * 1.8 + sin(vTu.x * 6.1 + vTu.y) * 0.5 + b * 9.0; float q = abs(fract(fl) - 0.5) * 2.0; return sqrt(max(1.0 - q * q, 0.0)) * smoothstep(0.35, 0.6, b + 0.1); }` : 'float ropes(){ return 0.0; }'}\n` + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          { float g1 = tb(bumpMap, ${scale.toFixed(2)}), g2 = tb(bumpMap, 0.083); vec3 a = tc(uAlb, ${(scale * 0.8).toFixed(2)}); float lum = dot(a, vec3(0.33)); a = mix(vec3(lum), a, 0.4);
            diffuseColor.rgb *= a * mix(vec3(0.42, 0.34, 0.31), vec3(0.80, 0.60, 0.49), smoothstep(0.35, 0.7, g2)) * (0.55 + 0.75 * g1); diffuseColor.rgb *= 0.7 + 0.45 * ropes() * ${rope ? '1.0' : '0.0'} + ${rope ? '0.0' : '0.3'};
            gWe = smoothstep(0.5, 0.72, g2 * 0.7 + (1.0 - g1) * 0.35) * (1.0 - smoothstep(0.55, 0.95, abs(vWn.y)) * 0.4);
            float lo = smoothstep(2.6, 0.1, vWp.y + (g2 - 0.5) * 2.4) * ${salt.toFixed(2)}, crust = smoothstep(0.48, 0.66, g1 * 0.55 + g2 * 0.35 + lo * 0.22);
            gSa = clamp(crust * lo + uFrost * smoothstep(9.0, 0.0, vWp.y) * ${frostK.toFixed(2)}, 0.0, 0.92); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.59, 0.55) * (0.7 + 0.5 * g1), gSa); }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.92, 0.34, gWe), 0.8, gSa);')
        .replace('vec3 perturbNormalArb(', `vec2 dHb() { float q = tb(bumpMap, ${scale.toFixed(2)}) + 0.35 * tb(bumpMap, ${(scale * 3.9).toFixed(2)}) + ropes() * 0.55; return vec2(dFdx(q), dFdy(q)) * bumpScale * smoothstep(0.075, 0.008, length(fwidth(vWp))); }\n vec3 perturbNormalArb(`)
        .replace('dHdxy_fwd()', 'dHdxy_fwd()');
      sh.fragmentShader = sh.fragmentShader.replace(/vec2 dHdxy_fwd\(\) \{[\s\S]*?\n\t*\}/, '').replace(/dHb\(\)/g, 'dHdxy_fwd()');
    };
    m.customProgramCacheKey = () => 'basalt' + rope + frostK + salt + scale; return m;
  };
  const wall = basalt(new THREE.MeshStandardMaterial({ roughness: 0.93, metalness: 0, side: THREE.DoubleSide, color: 0xffffff }), { amp: 4 });
  const frostU = { value: 0 };
  const shell = new THREE.Mesh(tg, wall); shell.receiveShadow = true; shell.castShadow = false; scene.add(shell);

  // floor: a strip under the tube, gently uneven, darker basalt with sand drifts
  const fpos = [], fidx = [], fuv = [];
  for (let i = 0; i <= N; i++) {
    const { p, side, w, s } = S[i];
    for (let j = 0; j <= 16; j++) { const x = (j / 16 * 2 - 1) * (w + 0.4); fpos.push(p.x + side.x * x, floorBump(p.x + side.x * x, p.z + side.z * x), p.z + side.z * x); fuv.push((j / 16 * 2 - 1) * w, s); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < 16; j++) { const a = i * 17 + j, b = a + 17; fidx.push(a, b, a + 1, a + 1, b, b + 1); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fpos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(fuv, 2)); fg.setIndex(fidx); fg.computeVertexNormals();
  const floorMat = basalt(new THREE.MeshStandardMaterial({ roughness: 0.96, color: 0xd8c8c0 }), { rope: 1, salt: 0.42, frostK: 0.6, scale: 0.6, amp: 3.2 });
  const floor = new THREE.Mesh(fg, floorMat); floor.receiveShadow = true; scene.add(floor);
  function floorBump(x, z) { return 0.12 * Math.sin(x * 0.7) * Math.sin(z * 0.45) + 0.08 * Math.sin(x * 2.1 + z * 1.3); }

  // ---------------- light ----------------
  const hemi = new THREE.HemisphereLight(0x7a7484, 0x4a3022, 0.95); scene.add(hemi);
  // daylight down the skylight: a hard pool on the sand, a beam in the dust
  const skyL = new THREE.SpotLight(0xffd6b0, 150, 40, 0.42, 0.55, 1.6); skyL.position.set(SKY.x, 22, SKY.z); skyL.target.position.copy(SKY); skyL.castShadow = true; skyL.shadow.mapSize.set(1024, 1024);
  scene.add(skyL, skyL.target);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 5.2, 13, 32, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: { value: 0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `${GLSL_NOISE} uniform float uT; varying vec2 vUv; varying vec3 vP; void main(){ float n = fbm3(vec3(vP.x * 0.5, vP.y * 0.3 - uT * 0.2, vP.z * 0.5));
      float a = (0.03 + 0.05 * n) * smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.6, vUv.y); gl_FragColor = vec4(vec3(1.0, 0.82, 0.62) * a, 1.0); }`,
  })); beam.position.set(SKY.x, 6.5, SKY.z); scene.add(beam);
  const skyHole = new THREE.Mesh(new THREE.CircleGeometry(4.2, 40), new THREE.MeshBasicMaterial({ color: 0xb89a80, fog: false })); skyHole.rotation.x = Math.PI / 2; skyHole.position.set(SKY.x, S[0].h - 0.4, SKY.z); scene.add(skyHole);
  const sand = new THREE.Mesh(new THREE.ConeGeometry(5.5, 1.4, 40), floorMat); sand.position.set(SKY.x, 0.55, SKY.z); sand.receiveShadow = true; scene.add(sand);
  // the shard: an amber prism on a basalt plinth, warm enough to light the whole chamber
  { const RP = mulberry(88), g = []; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const x = i * 0.5 + (j & 1) * 0.25, z = j * 0.433, d = Math.hypot(x, z); if (d > 1.55) continue; const h = Math.max(0.12, 1.32 - d * 0.62 - RP() * 0.22), q = new THREE.CylinderGeometry(0.275, 0.285, h, 6); q.rotateX((RP() - 0.5) * 0.05); q.translate(x, h / 2 - 0.02, z); g.push(q.toNonIndexed()); }
    const G = mergeGeometries(g); G.computeVertexNormals(); const pl = new THREE.Mesh(G, basalt(new THREE.MeshStandardMaterial({ color: 0xb8a8a0 }), { salt: 0.3, scale: 0.9, amp: 2 })); pl.position.copy(SHARD).setY(0.0); pl.castShadow = pl.receiveShadow = true; scene.add(pl); }
  const shardM = new THREE.MeshStandardMaterial({ color: 0x5a2400, emissive: 0xffa040, emissiveIntensity: 3.2, roughness: 0.2, metalness: 0.1 });
  const shard = new THREE.Mesh((() => { const g = new THREE.CylinderGeometry(0.3, 0.36, 0.42, 6, 1).toNonIndexed(), a = new THREE.ConeGeometry(0.3, 0.34, 6).toNonIndexed().translate(0, 0.38, 0), b = new THREE.ConeGeometry(0.36, 0.26, 6).toNonIndexed().rotateX(Math.PI).translate(0, -0.34, 0), m = mergeGeometries([g, a, b]); m.computeVertexNormals(); return m; })(), shardM); shard.scale.set(0.6, 1.5, 0.6); shard.position.copy(SHARD).setY(1.95); scene.add(shard);
  shardM.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '{ float nv = abs(dot(normalize(vViewPosition), normalize(vNormal))); totalEmissiveRadiance *= mix(0.28, 1.35, pow(nv, 1.6)); totalEmissiveRadiance += vec3(1.0, 0.8, 0.45) * pow(1.0 - nv, 3.0) * 0.5 * step(0.1, emissive.r); }'); };
  const shardL = new THREE.PointLight(0xff9a40, 140, 40, 1.8); shardL.position.copy(SHARD).setY(2.4); shardL.castShadow = true; shardL.shadow.mapSize.set(512, 512); scene.add(shardL); let shardBase = 140;
  // the helmet lamp: follows where you look
  const lamp = new THREE.SpotLight(0xf2f4ff, 62, 48, 0.78, 1.0, 1.25); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0006; scene.add(lamp, lamp.target);
  // a soft light that rides with the camera, so Vega reads against the dark (a character light, as film sets use)
  const fillL = new THREE.PointLight(0xd0d8ff, 6.5, 12, 1.8); scene.add(fillL);

  // ---------------- brine, mats, salt ----------------
  const R = mulberry(33);
  const brineM = new THREE.MeshStandardMaterial({ color: 0x0a1518, roughness: 0.03, metalness: 0.35, transparent: true, depthWrite: false }), poolT = { value: 0 };
  brineM.onBeforeCompile = (sh) => { sh.uniforms.uT = poolT; sh.uniforms.uRk = { value: rockBump() }; sh.vertexShader = 'varying vec2 vPu; varying vec3 vPw;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vPu = uv; vPw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec2 vPu; varying vec3 vPw; uniform float uT; uniform sampler2D uRk; float gRim;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float r = length(vPu - 0.5) * 2.0, n = texture2D(uRk, vPw.xz * 0.11).r * 0.55 + texture2D(uRk, vPw.xz * 0.43).r * 0.2, e = 1.18 - r - n * 0.95; float in1 = smoothstep(0.0, 0.05, e); gRim = smoothstep(0.24, 0.02, e) * in1; float cr = smoothstep(0.42, 0.6, texture2D(uRk, vPw.xz * 0.9).r + gRim * 0.35);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.70, 0.66), gRim * cr); diffuseColor.a = in1 * mix(0.90, 0.97, gRim * cr); gRim *= cr; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.75, gRim);')
      .replace('#include <normal_fragment_maps>', '{ vec2 q = vPw.xz; vec2 w = vec2(sin(q.x * 5.0 + uT * 0.9 + sin(q.y * 3.0)) + sin(q.x * 11.0 - uT * 1.3 + q.y * 4.0) * 0.5, sin(q.y * 6.0 - uT * 0.8 + sin(q.x * 4.0)) + sin(q.y * 12.0 + uT * 1.1) * 0.5) * 0.012; normal = normalize((viewMatrix * vec4(normalize(vec3(w.x, 1.0, w.y)), 0.0)).xyz); }'); };
  const matM = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uK: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `${GLSL_NOISE} uniform float uT, uK; varying vec2 vUv; void main(){ vec2 q = vUv - 0.5; float r = length(q) * 2.0;
      // colonies: hair-thin filaments between bright beads, thick at the heart of the mat and gone at its edge
      float n = fbm3(vec3(vUv * 5.0, uT * 0.05)), cover = smoothstep(0.42, 0.62, n) * smoothstep(1.0, 0.35, r);
      float fil = pow(1.0 - abs(fbm3(vec3(vUv * 22.0, 3.0)) - 0.5) * 2.0, 18.0); vec2 g = vUv * 46.0, id = floor(g); float hh = h13(vec3(id, 1.0)); vec2 o = vec2(h13(vec3(id, 2.0)), h13(vec3(id, 3.0))) * 0.6 + 0.2; float bead = smoothstep(0.22 * hh, 0.0, length(fract(g) - o)) * step(0.45, hh);
      float pulse = 0.6 + 0.4 * sin(uT * 0.9 + n * 14.0 + hh * 3.0);
      gl_FragColor = vec4(mix(vec3(0.10, 0.85, 0.62), vec3(0.25, 0.60, 0.95), n) * cover * (fil * 0.55 + bead * 1.5 + 0.035) * pulse * uK, 1.0); }`,
  });
  const lights = [], crystals = [];
  const pools = [];
  for (let i = 0; i < 9; i++) {
    const k = 16 + Math.floor(R() * (N - 70)), smp = S[k], off = (R() < 0.5 ? -1 : 1) * (smp.w * (0.35 + R() * 0.3));
    const c = smp.p.clone().addScaledVector(smp.side, off), r = 1.6 + R() * 2.4;
    const pool = new THREE.Mesh(new THREE.CircleGeometry(r * 1.35, 40), brineM); pool.rotation.x = -Math.PI / 2; pool.position.set(c.x, floorBump(c.x, c.z) + 0.04, c.z); pool.receiveShadow = true; scene.add(pool); pools.push(pool);
    const mat = new THREE.Mesh(new THREE.CircleGeometry(r * 1.9, 32), matM); mat.rotation.x = -Math.PI / 2; mat.position.set(c.x, floorBump(c.x, c.z) + 0.06, c.z); scene.add(mat);
    if (i % 2 === 0 && lights.length < 4) { const l = new THREE.PointLight(0x40ffc8, 6, 12, 2); l.position.set(c.x, 0.8, c.z); scene.add(l); lights.push(l); }
    // halite and gypsum on the rims: tight sprays of square and blade crystals
    for (let j = 0; j < 9; j++) { const a = R() * Math.PI * 2, rr = r * (0.95 + R() * 0.35), x = c.x + Math.cos(a) * rr, z = c.z + Math.sin(a) * rr, n = 5 + (R() * 9 | 0); for (let k = 0; k < n; k++) crystals.push([x + (R() - 0.5) * 0.3, floorBump(x, z), z + (R() - 0.5) * 0.3, 0.03 + R() * 0.05, 0.12 + Math.pow(R(), 2) * 0.55, (R() - 0.5) * 1.1, R() * 6, (R() - 0.5) * 1.1]); }
  }
  // wall mats, glowing threads up the walls
  for (let i = 0; i < 26; i++) {
    const k = 10 + Math.floor(R() * (N - 20)), smp = S[k], th = 0.2 + R() * 0.9, sideS = R() < 0.5 ? 1 : -1;
    const x = Math.cos(sideS > 0 ? th : Math.PI - th) * smp.w * 0.97, y = Math.sin(th) * smp.h * 0.97;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2 + R() * 3, 2 + R() * 3), matM);
    m.position.set(smp.p.x + smp.side.x * x, y, smp.p.z + smp.side.z * x);
    m.lookAt(smp.p.x, y * 0.6 + 1, smp.p.z); scene.add(m);
  }
  // rock fall and boulders (scenery; the big ones block)
  const blockers = [];
  const bm = basalt(new THREE.MeshStandardMaterial({ color: 0xe0d2ca }), { salt: 0.35, scale: 0.55, amp: 3 });
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), M4 = (x, y, z, rx, ry, rz, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)).clone();
  const inst = (g, m, l, cast = true) => { if (!l.length) return; const im = new THREE.InstancedMesh(g, m, l.length); l.forEach((x, i) => im.setMatrixAt(i, x)); im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); };
  const bg = [1, 2, 3].map((i) => rockGeo(140 + i, { detail: 2, sharp: 0.95, flat: 0.4 })), bl = [[], [], []], tl = [[], [], []], rb = [[], []], sg = [1, 2].map((i) => rockGeo(150 + i, { detail: 1, sharp: 1, flat: 0.4 }));
  for (let i = 0; i < 40; i++) {
    const k = 8 + Math.floor(R() * (N - 60)), smp = S[k], off = (R() * 2 - 1) * smp.w * 0.85, sz = 0.3 + Math.pow(R(), 3) * 2.2, c = smp.p.clone().addScaledVector(smp.side, off);
    bl[i % 3].push(M4(c.x, sz * 0.22, c.z, (R() - 0.5) * 0.5, R() * 6, (R() - 0.5) * 0.5, sz * 1.1, sz * 0.8, sz)); if (sz > 1.1) blockers.push({ x: c.x, z: c.z, r: sz * 0.9 });
  }
  // breakdown: slabs that fell from the roof, heaped against both walls, and grit everywhere underfoot
  for (let i = 0; i < 230; i++) { const smp = S[Math.floor(R() * (N - 12))], sd = R() < 0.5 ? -1 : 1, d = 0.86 + R() * 0.12, c = smp.p.clone().addScaledVector(smp.side, sd * smp.w * d), sz = 0.3 + Math.pow(R(), 2) * 1.3; tl[(R() * 3) | 0].push(M4(c.x, sz * 0.2 + (d - 0.86) * 5, c.z, (R() - 0.5) * 1.2, R() * 6, (R() - 0.5) * 1.2, sz * 1.2, sz * (0.35 + R() * 0.5), sz)); }
  for (let i = 0; i < 1100; i++) { const smp = S[Math.floor(R() * (N - 12))], u = R() * 2 - 1, off = Math.sign(u) * Math.pow(Math.abs(u), 0.6) * smp.w * 0.9, c = smp.p.clone().addScaledVector(smp.side, off), sz = 0.03 + Math.pow(R(), 4) * 0.22; rb[i & 1].push(M4(c.x, floorBump(c.x, c.z) + sz * 0.2, c.z, R(), R() * 6, R(), sz * 1.2, sz * 0.7, sz)); }
  bg.forEach((g, i) => { inst(g, bm, bl[i]); inst(g, bm, tl[i], false); }); sg.forEach((g, i) => inst(g, bm, rb[i], false));
  // lavacicles: glaze that dripped as the tube drained, in lines along the roof; short, blunt, often double
  { const pr = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pr.push(new THREE.Vector2(Math.max(0.0, (1 - t) * 0.5 * (1 + 0.35 * Math.sin(t * 11)) + 0.12 * Math.pow(1 - t, 6)), -t)); } const g = new THREE.LatheGeometry(pr.reverse(), 6), l = []; let k = 0, th = 1.5;
    for (let i = 0; i < 620; i++) { if (i % 16 === 0) { k = Math.floor(R() * (N - 14)); th = 0.75 + R() * 1.65; } const kk = Math.min(N - 2, k + (i % 16) * (R() < 0.5 ? 1 : 0) + (R() * 5 | 0)), a = th + (R() - 0.5) * 0.12, vi = (kk * (RING + 1) + Math.round(a / Math.PI * RING)) * 3, L1 = 0.12 + Math.pow(R(), 3) * 1.5; l.push(M4(pos[vi], pos[vi + 1] + 0.08, pos[vi + 2], (R() - 0.5) * 0.12, R() * 6, (R() - 0.5) * 0.12, 0.09 + L1 * 0.13, L1, 0.09 + L1 * 0.13)); } inst(g, bm, l, false); }
  { const cm = new THREE.MeshPhysicalMaterial({ color: 0xe8e6e0, roughness: 0.12, clearcoat: 0.6, transparent: true, opacity: 0.82, emissive: 0x2a5a54, emissiveIntensity: 0.18 }), g = mergeGeometries([new THREE.CylinderGeometry(0.8, 1, 0.82, 5).toNonIndexed().translate(0, 0.41, 0), new THREE.ConeGeometry(0.8, 0.2, 5).toNonIndexed().translate(0, 0.92, 0)]); g.computeVertexNormals(); inst(g, cm, crystals.map(([x, y, z, w, h, a, b, d]) => M4(x, y - 0.02, z, a, b, d, w, h, w)), false); }
  // dust hanging in the lamp
  const motes = (() => { const n = 500, p = new Float32Array(n * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < n * 3; i++) p[i] = (R() - 0.5) * 16; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uF: { value: new THREE.Vector3(0, 0, 1) } },
      vertexShader: 'uniform float uT; uniform vec3 uC, uF; varying float vA; void main(){ vec3 q = position + vec3(sin(uT * 0.11 + position.y) * 0.6 + uT * 0.05, uT * 0.02 + sin(uT * 0.17 + position.x) * 0.3, cos(uT * 0.09 + position.x) * 0.6); q = uC + mod(q - uC + 8.0, 16.0) - 8.0; vec3 d = q - uC; float l = length(d); vA = smoothstep(0.78, 0.95, dot(d / l, uF)) * smoothstep(8.0, 1.0, l) * 0.5; vec4 mv = viewMatrix * vec4(q, 1.0); gl_PointSize = clamp(14.0 / -mv.z, 1.0, 6.0); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.9, 0.93, 1.0) * vA * smoothstep(0.5, 0.0, r), 1.0); }' }); const o = new THREE.Points(g, m); o.frustumCulled = false; scene.add(o); return m; })();

  { const s0 = S[0], back = s0.p.clone().addScaledVector(s0.tg, -3.5);
    for (let i = 0; i < 7; i++) { const r = 3.5 + R() * 3; const b = new THREE.Mesh(bg[i % 3], bm); b.scale.setScalar(r * 1.15); b.position.set(back.x + s0.side.x * (i - 3) * 3.2, r * 0.6 + (i % 2) * 3, back.z + s0.side.z * (i - 3) * 3.2); b.rotation.set(i, i * 2, 0); b.castShadow = b.receiveShadow = true; scene.add(b); }
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ color: 0x1a120f, roughness: 1 })); cap.position.copy(back).addScaledVector(s0.tg, -3).setY(9); cap.lookAt(s0.p.x, 9, s0.p.z); scene.add(cap); }

  // ---------------- queries ----------------
  // nearest sample along the path: lateral offset, the sample itself
  function locate(x, z) {
    let best = 0, bd = Infinity;
    for (let i = 0; i <= N; i += 2) { const d = (S[i].p.x - x) ** 2 + (S[i].p.z - z) ** 2; if (d < bd) { bd = d; best = i; } }
    for (let i = Math.max(0, best - 2); i <= Math.min(N, best + 2); i++) { const d = (S[i].p.x - x) ** 2 + (S[i].p.z - z) ** 2; if (d < bd) { bd = d; best = i; } }
    const smp = S[best]; const dx = x - smp.p.x, dz = z - smp.p.z;
    return { i: best, smp, lat: dx * smp.side.x + dz * smp.side.z, lon: dx * smp.tg.x + dz * smp.tg.z };
  }
  // keep a body (radius r) inside the tube and off the boulders
  function bound(p, r) {
    const L0 = locate(p.x, p.z), lim = L0.smp.w * 0.86 - r;
    if (Math.abs(L0.lat) > lim) { const k = Math.sign(L0.lat) * lim - L0.lat; p.x += L0.smp.side.x * k; p.z += L0.smp.side.z * k; }
    if (L0.i < 2 && L0.lon < 0) { p.x -= L0.smp.tg.x * L0.lon; p.z -= L0.smp.tg.z * L0.lon; }
    if (L0.i > N - 10) { const e = S[N - 10]; const lon = (p.x - e.p.x) * e.tg.x + (p.z - e.p.z) * e.tg.z; if (lon > 0) { p.x -= e.tg.x * lon; p.z -= e.tg.z * lon; } }
    for (const b of blockers) { const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz), m = b.r + r; if (d < m && d > 1e-3) { p.x = b.x + dx / d * m; p.z = b.z + dz / d * m; } }
    const pd = Math.hypot(p.x - SHARD.x, p.z - SHARD.z), pm = 1.6 + r; if (pd < pm && pd > 1e-3) { p.x = SHARD.x + (p.x - SHARD.x) / pd * pm; p.z = SHARD.z + (p.z - SHARD.z) / pd * pm; }
  }
  const floorAt = (x, z) => { const ds = Math.hypot(x - SKY.x, z - SKY.z); return floorBump(x, z) + (ds < 5.5 ? 1.4 * (1 - ds / 5.5) - 0.15 : 0); };
  const ceilingAt = (x, z) => { const l = locate(x, z); return Math.sin(Math.acos(clamp(l.lat / l.smp.w, -1, 1))) * l.smp.h - 0.6; };
  // the camera: inside the walls, under the roof
  function clampCam(c, pivot) {
    const l = locate(c.x, c.z), lim = l.smp.w * 0.82;
    if (Math.abs(l.lat) > lim) { const k = Math.sign(l.lat) * lim - l.lat; c.x += l.smp.side.x * k; c.z += l.smp.side.z * k; }
    if (l.i < 3 && l.lon < -1) { c.x -= l.smp.tg.x * (l.lon + 1); c.z -= l.smp.tg.z * (l.lon + 1); }
    const top = ceilingAt(c.x, c.z); if (c.y > top) c.y = top;
    const f = floorAt(c.x, c.z) + 0.35; if (c.y < f) c.y = f;
    void pivot;
  }
  let shot = false;
  function update(dt, t, hero, cam) {
    beam.material.uniforms.uT.value = t; matM.uniforms.uT.value = t; poolT.value = t; motes.uniforms.uT.value = t;
    shard.rotation.y += dt * 0.4; shard.position.y = 1.95 + Math.sin(t * 1.2) * 0.04;
    // an inverse-square light blows a white suit out at arm's length: ease it off as you close in (the eye adapts)
    { const d = Math.hypot(hero.st.pos.x - SHARD.x, hero.st.pos.z - SHARD.z); shardL.intensity = shardBase * (0.22 + 0.78 * Math.min(1, Math.max(0, (d - 1) / 7)) ** 1.5); }
    // shadow maps that cannot have changed where you are standing are not drawn again (the shard's alone is six views)
    { const p = hero.st.pos, a = Math.hypot(p.x - SHARD.x, p.z - SHARD.z) < 34, b = Math.hypot(p.x - SKY.x, p.z - SKY.z) < 12; shardL.shadow.autoUpdate = a; skyL.shadow.autoUpdate = b; if (!shot) { shot = true; shardL.shadow.needsUpdate = skyL.shadow.needsUpdate = true; } }
    // lamp at the helmet, aimed along the view
    const head = hero.st.pos.clone().add(new THREE.Vector3(0, 1.62, 0));
    const f = new THREE.Vector3(); cam.getWorldDirection(f);
    // a camera out in front of him (a cutscene) would turn his lamp round onto the wall behind: it shines where he faces
    const fh = new THREE.Vector3(Math.sin(hero.st.yaw), -0.12, Math.cos(hero.st.yaw)).normalize();
    if (f.dot(fh) < 0.2) f.copy(fh);
    lamp.position.copy(head).addScaledVector(f, 0.45).add(new THREE.Vector3(0, 0.1, 0)); lamp.target.position.copy(head).addScaledVector(f, 12);
    motes.uniforms.uC.value.copy(head); motes.uniforms.uF.value.copy(f);
    fillL.position.copy(cam.position).add(new THREE.Vector3(0, 0.6, 0));
  }
  function setCold(k) { frostU.value = k; shardBase = 140 * (1 - k * 0.85); matM.uniforms.uK.value = 1 - k * 0.8; lights.forEach((l) => (l.intensity = 6 * (1 - k * 0.8))); scene.fog.color.setRGB(0.04 + k * 0.03, 0.03 + k * 0.04, 0.025 + k * 0.06); }
  function takeShard() { shard.visible = false; shardM.emissiveIntensity = 0; }
  return { scene, S, L, ENTRY, CHAMBER, SHARD, SKY, floorAt, bound, clampCam, update, setCold, takeShard, shard, lamp, locate, skyTop: S[0].h };
}
