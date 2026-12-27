// Beyond the Horizon · the lava tube under Jezero, built and lit in tools/rooms/tube.py: one hole to the sky, the rope and the marker lamps somebody
// went in by, brine that never freezes, and a chamber of basalt columns round the thing that keeps it warm. The light of the sky, of the shard and
// of the colonies is baked in three layers, so each can fade on its own; the sun, his helmet lamp and every shadow that moves are live.
// If the files are missing js/cave.js draws the plain version; both answer the same questions.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { room, createRoom } from './rooms.js';
import { roomShadow } from './lab.js';
import { makeEnv } from './env.js';
import { noiseTex } from './ground.js';
import { clamp, smooth, lerp, mulberry, GLSL_NOISE } from './util.js';

const PATH = [[0, 0], [2, 18], [-6, 38], [-4, 58], [8, 78], [14, 96], [10, 114], [2, 130], [0, 146], [0, 166]];   // the same line tube_path.json was made from
export function createTube(renderer) {
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x0b0706, 0.0105); scene.background = new THREE.Color(0x050302);
  const curve = new THREE.CatmullRomCurve3(PATH.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), L = curve.getLength(), N = Math.ceil(L * 2), S = [];
  for (let i = 0; i <= N; i++) { const u = i / N, p = curve.getPointAt(u), tg = curve.getTangentAt(u).setY(0).normalize(), s = u * L, ch = smooth(L - 40, L - 22, s), end = smooth(L - 6, L, s), w = lerp(6.5 + 1.6 * Math.sin(s * 0.09) + 0.8 * Math.sin(s * 0.23 + 1), 19, ch) * (1 - end * 0.85), h = lerp(8.5 + 1.5 * Math.sin(s * 0.07 + 2), 15, ch) * (1 - end * 0.6); S.push({ p, tg, side: new THREE.Vector3(tg.z, 0, -tg.x), w: Math.max(0.6, w), h, s }); }
  const ENTRY = S[6].p.clone(), CHAMBER = S[Math.round((L - 20) * 2)].p.clone(), SHARD = CHAMBER.clone(), SKY = S[0].p.clone();

  // ---------- the place itself ----------
  const frostU = { value: 0 }, SUN = new THREE.Color(1, 0.86, 0.72).multiplyScalar(6.5), H = room('tube').H, SD = new THREE.Vector3(...H.sun);
  const frost = (m, name) => { if (!['wall', 'rock', 'ropy', 'marsand'].includes(name)) return; const prev = m.onBeforeCompile, pk = m.customProgramCacheKey(); m.customProgramCacheKey = () => pk + 'frost';
    m.onBeforeCompile = (sh, r) => { prev.call(m, sh, r); sh.uniforms.uFrost = frostU; sh.fragmentShader = 'uniform float uFrost;\n' + sh.fragmentShader.replace('diffuseColor.rgb *= vT.rgb * vT.rgb * 1.5;', `diffuseColor.rgb *= vT.rgb * vT.rgb * 1.5;
      if (uFrost > 0.002) { float fg = dot(texture2D(map, vMapUv * 0.37 + 0.2).rgb, vec3(6.0)) * 0.5 + dot(texture2D(map, vMapUv * 1.9).rgb, vec3(6.0)) * 0.5, up = normalize(cross(dFdx(vRW), dFdy(vRW))).y; up = abs(up); float fk = smoothstep(1.35, 0.55, fg + 0.5 - uFrost * 1.15 - up * 0.25 + vRW.y * 0.07); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.60, 0.63, 0.66), fk * 0.76 * smoothstep(0.0, 0.25, uFrost)); }`); }; };
  H.light.tint[0] = [1.55, 0.86, 0.36];                             // the shard as an eye sees it after a minute in here: less orange than the bake
  const T = createRoom(renderer, scene, 'tube', { sun: true, lamp: true, sunC: SUN, sunAt: [SKY.x - SD.x * 6, SKY.z - SD.z * 14, 11.5], amb: [0.30, 0.30, 0.34], dress: frost });
  scene.environment = makeEnv(renderer, { zenith: 0x0c0806, horizon: 0x2a1a12, ground: 0x120d0a, sun: new THREE.Vector3(0, 1, 0.3), sunColor: 0xffb070, sunK: 0.25, band: 0.1, gain: 0.6 });

  // ---------- ground under a boot: the heights the floor was built from ----------
  const GR = H.ground, gb = Uint8Array.from(atob(GR.d), (c) => c.charCodeAt(0)), gk = (GR.hi - GR.lo) / 255;
  const floorAt = (x, z) => { const fx = clamp((x - GR.x0) / GR.st, 0, GR.nx - 1.001), fz = clamp((z - GR.z0) / GR.st, 0, GR.nz - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, o = j * GR.nx + i; return GR.lo + gk * ((gb[o] * (1 - a) + gb[o + 1] * a) * (1 - b) + (gb[o + GR.nx] * (1 - a) + gb[o + GR.nx + 1] * a) * b); };

  // ---------- light that is really there: the sun through the hole, his lamp; and light only people see ----------
  const sunL = new THREE.DirectionalLight(0xffcc99, 0); sunL.position.copy(SKY).addScaledVector(SD, 46).add(new THREE.Vector3(0, 0, 3)); sunL.target.position.copy(SKY).add(new THREE.Vector3(0, 0, 3)); sunL.castShadow = true; { const c = sunL.shadow.camera; c.left = c.bottom = -13.5; c.right = c.top = 13.5; c.near = 4; c.far = 74; } sunL.shadow.mapSize.set(2048, 2048); sunL.shadow.bias = -0.0004; sunL.shadow.normalBias = 0.03; scene.add(sunL, sunL.target);
  const skin = roomShadow(scene, T, new Set(['rock', 'gear'])), shell = roomShadow(scene, T, new Set(['wall'])); shell.onBeforeShadow = (r, o, c, sc) => shell.geometry.setDrawRange(0, sc.isOrthographicCamera ? Infinity : 0);   // the walls stop the sun; from inside, his lamp never sees behind them
  const hemi = new THREE.HemisphereLight(0x7a7684, 0x46301f, 0.85); scene.add(hemi);
  const skyL = new THREE.PointLight(0xffd2a8, 26, 16, 1.6); skyL.position.set(SKY.x, 7, SKY.z + 2); scene.add(skyL);
  const shardL = new THREE.PointLight(0xff9a40, 120, 40, 1.8); shardL.position.copy(SHARD).setY(floorAt(SHARD.x, SHARD.z) + 2.5); scene.add(shardL); let shardK = 1;
  const lamp = new THREE.SpotLight(0xf2f4ff, 130, 55, 0.86, 1.0, 1.25); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0006; scene.add(lamp, lamp.target);
  const fillL = new THREE.PointLight(0xd0d8ff, 9, 12, 1.8); scene.add(fillL);
  const bioL = new THREE.PointLight(0x46ffc8, 0, 12, 2); scene.add(bioL);

  // the sky over the hole, and the sun's own path down through the dust
  const dome = new THREE.Mesh(new THREE.CircleGeometry(70, 40).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ fog: false, side: THREE.DoubleSide, uniforms: { uS: { value: SD } }, vertexShader: 'varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }', fragmentShader: 'varying vec3 vW; uniform vec3 uS; void main(){ vec3 d = normalize(vW - cameraPosition); float y = clamp(d.y, 0.0, 1.0), s = max(dot(d, uS), 0.0); vec3 c = mix(vec3(0.86, 0.60, 0.38), vec3(0.60, 0.40, 0.27), pow(y, 0.6)) + vec3(1.0, 0.86, 0.70) * (pow(s, 12.0) * 0.6 + pow(s, 900.0) * 14.0); gl_FragColor = vec4(c * 1.7, 1.0); }' })); dome.position.set(SKY.x, 34, SKY.z); scene.add(dome);
  const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uK: { value: 1 }, uN: { value: noiseTex() } }, vertexShader: 'varying vec2 vU; varying vec3 vN, vV, vW; void main(){ vU = uv; vN = normalize(normalMatrix * normal); vW = (modelMatrix * vec4(position, 1.0)).xyz; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D uN; uniform float uT, uK; varying vec2 vU; varying vec3 vN, vV, vW; void main(){ float l = length(vV), e = pow(abs(dot(normalize(vN), vV / l)), 2.6), n = texture2D(uN, vec2(vW.x * 0.05 + vW.z * 0.03, vW.y * 0.021 + uT * 0.006)).r * 0.6 + texture2D(uN, vec2(vW.z * 0.13 - uT * 0.004, vW.y * 0.06 + uT * 0.013)).g * 0.4; gl_FragColor = vec4(vec3(1.0, 0.74, 0.50) * uK * e * (0.25 + 0.75 * smoothstep(0.34, 0.66, n)) * smoothstep(0.0, 0.30, vU.y) * smoothstep(1.0, 0.80, vU.y) * smoothstep(0.5, 3.5, l) * 0.052, 1.0); }' });
  for (const [r, o] of [[3.5, 0.1], [2.7, -0.4], [1.9, 0.5], [1.1, 0.0]]) { const g = new THREE.CylinderGeometry(r, r, 17, 36, 6, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 8.5, k = (y - 17) / SD.y; p.setXYZ(i, p.getX(i) + SD.x * k + o * 0.6, y, p.getZ(i) + SD.z * k + o); } g.computeVertexNormals(); const m = new THREE.Mesh(g, beamM); m.position.copy(SKY); m.renderOrder = 6; scene.add(m); }
  // sand still runs over the lip in threads
  const sandM = (() => { const n = 520, a = new Float32Array(n * 4), R = mulberry(51), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { const w = [0.7, 2.9, 4.4, 5.6][i % 4]; a.set([w + (R() - 0.5) * 0.09, R(), R(), R()], i * 4); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(a, 4));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: beamM.uniforms.uT }, vertexShader: 'attribute vec4 aS; uniform float uT; varying float vA; void main(){ float T = 2.9, k = fract(uT / T + aS.y), t = k * T, gust = 0.5 + 0.5 * sin(uT * 0.31 + aS.x * 5.0); vec3 p = vec3(cos(aS.x) * (4.05 - 0.10 * t) + (aS.z - 0.5) * 0.05 * (1.0 + t), 16.6 - 0.5 * 3.71 * t * t, sin(aS.x) * (4.05 - 0.10 * t) + (aS.w - 0.5) * 0.05 * (1.0 + t) + t * t * 0.03); vA = smoothstep(0.35, 0.8, gust) * step(0.35, p.y); vec4 mv = viewMatrix * vec4(p, 1.0); gl_PointSize = clamp(11.0 / -mv.z, 0.9, 3.0); gl_Position = projectionMatrix * mv; }', fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(vec3(0.72, 0.42, 0.24) * 1.1, vA * 0.55 * smoothstep(0.5, 0.2, length(gl_PointCoord - 0.5))); }' }); const o = new THREE.Points(g, m); o.position.copy(SKY).setY(0); o.frustumCulled = false; o.renderOrder = 5; scene.add(o); return m; })(); void sandM;

  // ---------- the shard ----------
  const sy = floorAt(SHARD.x, SHARD.z) + 1.92;
  const shardM = new THREE.MeshStandardMaterial({ color: 0x5a2400, emissive: 0xffa040, emissiveIntensity: 3.2, roughness: 0.2, metalness: 0.1 });
  shardM.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '{ float nv = abs(dot(normalize(vViewPosition), normalize(vNormal))); totalEmissiveRadiance *= mix(0.28, 1.35, pow(nv, 1.6)); totalEmissiveRadiance += vec3(1.0, 0.8, 0.45) * pow(1.0 - nv, 3.0) * 0.5 * step(0.1, emissive.r); }'); };
  const shard = new THREE.Mesh((() => { const g = new THREE.CylinderGeometry(0.3, 0.36, 0.42, 6, 1).toNonIndexed(), a = new THREE.ConeGeometry(0.3, 0.34, 6).toNonIndexed().translate(0, 0.38, 0), b = new THREE.ConeGeometry(0.36, 0.26, 6).toNonIndexed().rotateX(Math.PI).translate(0, -0.34, 0), m = mergeGeometries([g, a, b]); m.computeVertexNormals(); return m; })(), shardM); shard.scale.set(0.6, 1.5, 0.6); shard.position.copy(SHARD).setY(sy); scene.add(shard);

  // ---------- brine: black water in basins of salt, and what glows round its edge ----------
  const poolT = { value: 0 }, WY = -0.13, R = mulberry(33);
  const brineM = new THREE.MeshStandardMaterial({ color: 0x050a0b, roughness: 0.035, metalness: 0, transparent: true, depthWrite: false, envMap: T.R.pm, envMapIntensity: 1.0 }); brineM.onBeforeCompile = (sh) => { sh.uniforms.uT = poolT; sh.vertexShader = 'varying vec3 vPw;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vPw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vPw; uniform float uT;\n' + sh.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('( NUM_POINT_LIGHTS > 0 )', '( 0 > 0 )')).replace('#include <normal_fragment_maps>', '{ vec2 q = vPw.xz; vec2 w = vec2(sin(q.x * 5.0 + uT * 0.9 + sin(q.y * 3.0)) + sin(q.x * 11.0 - uT * 1.3 + q.y * 4.0) * 0.5, sin(q.y * 6.0 - uT * 0.8 + sin(q.x * 4.0)) + sin(q.y * 12.0 + uT * 1.1) * 0.5) * 0.007; normal = normalize((viewMatrix * vec4(normalize(vec3(w.x, 1.0, w.y)), 0.0)).xyz); }').replace('#include <opaque_fragment>', '{ float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0); diffuseColor.a = mix(0.72, 0.98, fr); }\n#include <opaque_fragment>'); };
  const matM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uK: { value: 1 } }, vertexShader: 'attribute float aR; varying vec2 vU; varying float vR, vZ; void main(){ vU = uv; vR = aR; vec4 mv = modelViewMatrix * vec4(position, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `${GLSL_NOISE} uniform float uT, uK; varying vec2 vU; varying float vR, vZ; void main(){
      // colonies: hair-thin filaments between bright beads, thick where they are fed and gone where they are not
      vec2 q = vU * 0.6; float n = fbm3(vec3(q * 1.6, uT * 0.03)), cover = smoothstep(0.40, 0.64, n) * vR;
      float fil = pow(1.0 - abs(fbm3(vec3(q * 7.0, 3.0)) - 0.5) * 2.0, 20.0), hh; vec2 g = q * 15.0, id = floor(g); hh = h13(vec3(id, 1.0)); vec2 o = vec2(h13(vec3(id, 2.0)), h13(vec3(id, 3.0))) * 0.6 + 0.2; float bead = smoothstep(0.20 * hh, 0.0, length(fract(g) - o)) * step(0.45, hh); vec2 g2 = q * 38.0, i2 = floor(g2); float h2 = h13(vec3(i2, 5.0)); bead += 0.7 * smoothstep(0.22, 0.0, length(fract(g2) - 0.5)) * step(0.62, h2);
      float pulse = 0.65 + 0.35 * sin(uT * 0.9 + n * 14.0 + hh * 3.0); gl_FragColor = vec4(mix(vec3(0.08, 0.80, 0.58), vec3(0.20, 0.55, 0.95), n) * cover * (fil * 0.40 + bead * 1.5 + 0.030) * pulse * uK * smoothstep(60.0, 14.0, vZ), 1.0); }` });
  const pools = H.pools, crystals = [];
  { const w = [], c = []; for (const [x, z, r] of pools) { w.push(new THREE.CircleGeometry(r * 1.55, 36).rotateX(-Math.PI / 2).translate(x, WY, z));
      // the mat follows the ground from under the water to a hand above it
      const g = new THREE.RingGeometry(r * 0.25, r * 1.75, 56, 14).rotateX(-Math.PI / 2).translate(x, 0, z), p = g.attributes.position, uv = g.attributes.uv, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i), y = floorAt(X, Z); p.setY(i, Math.max(y, WY - 0.10) + 0.014); uv.setXY(i, X, Z); a[i] = smooth(-0.32, -0.12, y) * (1 - smooth(0.0, 0.22, y)); } g.setAttribute('aR', new THREE.BufferAttribute(a, 1)); c.push(g);
      for (let j = 0; j < 80; j++) { const an = R() * Math.PI * 2, d = r * (0.55 + R() * 1.1), X = x + Math.cos(an) * d, Z = z + Math.sin(an) * d, y = floorAt(X, Z); if (y < WY - 0.05 || y > 0.02) continue; const n = 3 + (R() * 7 | 0); for (let k = 0; k < n; k++) crystals.push([X + (R() - 0.5) * 0.22, y, Z + (R() - 0.5) * 0.22, 0.010 + R() * 0.020, 0.03 + R() * R() * 0.17, (R() - 0.5) * 1.3, R() * 6, (R() - 0.5) * 1.3]); } }
    for (const [px, py, pz, nx, ny, nz, s] of H.bio) { const g = new THREE.PlaneGeometry(s, s, 8, 8), a = new Float32Array(g.attributes.position.count), uv = g.attributes.uv; for (let i = 0; i < a.length; i++) { const u = uv.getX(i) - 0.5, v = uv.getY(i) - 0.5; a[i] = Math.pow(Math.max(0, 1 - Math.hypot(u, v) * 2), 0.8); uv.setXY(i, u * s + px, v * s + pz + py); } g.setAttribute('aR', new THREE.BufferAttribute(a, 1)); const n = new THREE.Vector3(nx, ny, nz); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)); g.translate(px - nx * 0.06, py - ny * 0.06, pz - nz * 0.06); c.push(g); }
    const wm = new THREE.Mesh(mergeGeometries(w), brineM); wm.receiveShadow = true; wm.renderOrder = 2; scene.add(wm); const cm = new THREE.Mesh(mergeGeometries(c), matM); cm.renderOrder = 3; scene.add(cm); }
  { const cg = mergeGeometries([new THREE.CylinderGeometry(0.8, 1, 0.82, 5).toNonIndexed().translate(0, 0.41, 0), new THREE.ConeGeometry(0.8, 0.2, 5).toNonIndexed().translate(0, 0.92, 0)]); cg.computeVertexNormals(); const cm = new THREE.MeshStandardMaterial({ color: 0x9a9890, roughness: 0.25, emissive: 0x1c4a42, emissiveIntensity: 0.10 }), im = new THREE.InstancedMesh(cg, cm, crystals.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), P = new THREE.Vector3(), s = new THREE.Vector3(); crystals.forEach(([x, y, z, w, h, a, b, d], i) => im.setMatrixAt(i, M.compose(P.set(x, y - 0.01, z), q.setFromEuler(e.set(a, b, d)), s.set(w, h, w)))); im.frustumCulled = false; scene.add(im); }

  // dust hanging in the lamp
  const motes = (() => { const n = 500, p = new Float32Array(n * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < n * 3; i++) p[i] = (R() - 0.5) * 16; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uF: { value: new THREE.Vector3(0, 0, 1) } },
    vertexShader: 'uniform float uT; uniform vec3 uC, uF; varying float vA; void main(){ vec3 q = position + vec3(sin(uT * 0.11 + position.y) * 0.6 + uT * 0.05, uT * 0.02 + sin(uT * 0.17 + position.x) * 0.3, cos(uT * 0.09 + position.x) * 0.6); q = uC + mod(q - uC + 8.0, 16.0) - 8.0; vec3 d = q - uC; float l = length(d); vA = smoothstep(0.78, 0.95, dot(d / l, uF)) * smoothstep(8.0, 1.0, l) * 0.5; vec4 mv = viewMatrix * vec4(q, 1.0); gl_PointSize = clamp(14.0 / -mv.z, 1.0, 6.0); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.9, 0.93, 1.0) * vA * smoothstep(0.5, 0.0, r), 1.0); }' }); const o = new THREE.Points(g, m); o.frustumCulled = false; scene.add(o); return m; })();

  // ---------- queries ----------
  function locate(x, z) { let best = 0, bd = Infinity; for (let i = 0; i <= N; i += 2) { const d = (S[i].p.x - x) ** 2 + (S[i].p.z - z) ** 2; if (d < bd) { bd = d; best = i; } } for (let i = Math.max(0, best - 2); i <= Math.min(N, best + 2); i++) { const d = (S[i].p.x - x) ** 2 + (S[i].p.z - z) ** 2; if (d < bd) { bd = d; best = i; } } const smp = S[best], dx = x - smp.p.x, dz = z - smp.p.z; return { i: best, smp, lat: dx * smp.side.x + dz * smp.side.z, lon: dx * smp.tg.x + dz * smp.tg.z }; }
  const blockers = H.block.map(([x, z, r]) => ({ x, z, r }));
  function bound(p, r) {
    const l = locate(p.x, p.z), lim = l.smp.w * 0.80 - r; if (Math.abs(l.lat) > lim) { const k = Math.sign(l.lat) * lim - l.lat; p.x += l.smp.side.x * k; p.z += l.smp.side.z * k; }
    if (l.i < 2 && l.lon < 0) { p.x -= l.smp.tg.x * l.lon; p.z -= l.smp.tg.z * l.lon; }
    if (l.i > N - 12) { const e = S[N - 12], lon = (p.x - e.p.x) * e.tg.x + (p.z - e.p.z) * e.tg.z; if (lon > 0) { p.x -= e.tg.x * lon; p.z -= e.tg.z * lon; } }
    for (const b of blockers) { const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz), m = b.r + r; if (d < m && d > 1e-3) { p.x = b.x + dx / d * m; p.z = b.z + dz / d * m; } }
    const pd = Math.hypot(p.x - SHARD.x, p.z - SHARD.z), pm = 1.75 + r; if (pd < pm && pd > 1e-3) { p.x = SHARD.x + (p.x - SHARD.x) / pd * pm; p.z = SHARD.z + (p.z - SHARD.z) / pd * pm; }
  }
  const ceilingAt = (x, z) => { const l = locate(x, z); return Math.pow(Math.max(0, 1 - (l.lat / l.smp.w) ** 2), 0.55) * l.smp.h - 1.0; };
  function clampCam(c) {
    const l = locate(c.x, c.z), lim = l.smp.w * 0.74; if (Math.abs(l.lat) > lim) { const k = Math.sign(l.lat) * lim - l.lat; c.x += l.smp.side.x * k; c.z += l.smp.side.z * k; }
    if (l.i < 3 && l.lon < -1.6) { c.x -= l.smp.tg.x * (l.lon + 1.6); c.z -= l.smp.tg.z * (l.lon + 1.6); }
    for (const b of blockers) { const dx = c.x - b.x, dz = c.z - b.z, d = Math.hypot(dx, dz), m = b.r + 0.35; if (d < m && d > 1e-3 && c.y < floorAt(b.x, b.z) + b.r * 1.35) c.y = floorAt(b.x, b.z) + b.r * 1.35; }
    const top = Math.hypot(c.x - SKY.x, c.z - SKY.z) < 3.2 ? 15 : ceilingAt(c.x, c.z); if (c.y > top) c.y = top; const f = floorAt(c.x, c.z) + 0.35; if (c.y < f) c.y = f;
  }

  const head = new THREE.Vector3(), f = new THREE.Vector3(), fh = new THREE.Vector3(), up = new THREE.Vector3(0, 0.6, 0); let shot = false, cold = 0, lampK = 1, foeK = 1; const lampI = lamp.intensity;
  function update(dt, t, hero, cam, foe = 99) {
    foeK += ((0.13 + 0.87 * smooth(1.5, 9, foe)) - foeK) * Math.min(1, dt * 4); lamp.intensity = lampI * lampK * foeK;      // something pale steps into the beam: his eyes, and the picture, close down a little
    beamM.uniforms.uT.value = matM.uniforms.uT.value = poolT.value = motes.uniforms.uT.value = t;
    shard.rotation.y += dt * 0.4; shard.position.y = sy + Math.sin(t * 1.2) * 0.04;
    const p = hero.st.pos, ds = Math.hypot(p.x - SHARD.x, p.z - SHARD.z), dk = Math.hypot(p.x - SKY.x, p.z - SKY.z);
    T.dim.x = 3.2; T.dim.y = 9 * shardK * (0.94 + 0.06 * Math.sin(t * 1.9)); T.dim.z = 3.4 * (1 - cold * 0.85) * (0.86 + 0.14 * Math.sin(t * 0.7));
    // an inverse-square light blows a white suit out at arm's length: ease it off as he closes in (the eye adapts)
    shardL.intensity = 120 * shardK * (0.22 + 0.78 * Math.min(1, Math.max(0, (ds - 1) / 7)) ** 1.5); skyL.intensity = 26 * (1 - smooth(8, 20, dk)); sunL.intensity = 3.4 * (1 - smooth(9.5, 12.5, Math.hypot(p.x - SKY.x + SD.x * 6, p.z - SKY.z + SD.z * 14)));
    let bd = 1e9; for (const [x, z, r] of pools) { const d = Math.hypot(x - p.x, z - p.z); if (d < bd) { bd = d; bioL.position.set(x, 0.5, z); bioL.userData.r = r; } } bioL.intensity = 5 * (1 - cold * 0.8) * (1 - smooth(6, 12, bd));
    // shadow maps that cannot have changed where he is standing are not drawn again
    sunL.shadow.autoUpdate = dk < 16; if (!shot) { shot = true; sunL.shadow.needsUpdate = true; }
    // the lamp sits on the helmet and looks where he looks; a camera out in front of him must not turn it round
    head.copy(p); head.y += 1.62; cam.getWorldDirection(f); fh.set(Math.sin(hero.st.yaw), -0.12, Math.cos(hero.st.yaw)).normalize(); if (f.dot(fh) < 0.2) f.copy(fh);
    lamp.position.copy(head).addScaledVector(f, 0.45); lamp.position.y += 0.1; lamp.target.position.copy(head).addScaledVector(f, 12); motes.uniforms.uC.value.copy(head); motes.uniforms.uF.value.copy(f); fillL.position.copy(cam.position).add(up);
  }
  function setCold(k) { cold = k; frostU.value = k; shardK = 1 - k * 0.97; matM.uniforms.uK.value = 1 - k * 0.85; scene.fog.color.setRGB(0.012 + k * 0.012, 0.008 + k * 0.016, 0.007 + k * 0.024); }
  function takeShard() { shard.visible = false; shardM.emissiveIntensity = 0; }
  setCold(0); void skin;
  return { scene, S, L, ENTRY, CHAMBER, SHARD, SKY, floorAt, bound, clampCam, update, setCold, takeShard, shard, lamp, dimLamp: (k) => { lampK = k; }, locate, skyTop: 17, T };
}
