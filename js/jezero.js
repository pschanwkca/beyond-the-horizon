// Beyond the Horizon · chapter one's Mars stands on the same kind of ground as the worlds of chapter two: the measured floor of
// Jezero crater, from 400 km up down to the grains round a boot, with no cut in between. It is prepared once, while you are still
// on the ship. If it cannot be (no network, no memory) the old ground takes over.
import * as THREE from 'three';
import { SITES } from './world/sites.js';
import { createTerrain } from './world/terrain.js';
import { createSky } from './world/sky.js';
import { createStones } from './world/stones.js';
import { createDust } from './world/dust.js';
import { makeEphem, daysNow } from './ephem.js';
import { smooth, damp, fbm, mulberry } from './util.js';
import { LIGHT } from './world/terrain.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), at = (f) => new URL('../' + f, import.meta.url).href;
let job = null, J = null;
export const jezero = () => J;
export function prepareJezero(renderer, q = 1) {
  return job || (job = build(renderer, Math.max(0, Math.min(2, q))).catch((e) => { console.warn('jezero', e); return null; }));
}

// NASA's own models after thirteen centuries outside: dulled metal, dust wherever something can lie. add: called with the finished group
export function oldMachine(file, add, { dust = [0.50, 0.27, 0.15], k = 0.28, up = 0.62 } = {}) {
  const L = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/')), seen = new Map(), f = (v) => v.toFixed(3);
  L.load(at('mdl/' + file), (g) => {
    g.scene.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; let m = seen.get(o.material);
      if (!m) { m = o.material.clone(); m.roughness = Math.max(m.roughness, 0.7); m.metalness *= 0.4; if (m.transmission) m.transmission = 0;
        m.onBeforeCompile = (sh) => { sh.vertexShader = 'varying vec3 vWN;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vWN = mat3(modelMatrix) * objectNormal;');
          sh.fragmentShader = 'varying vec3 vWN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n { float u = normalize(vWN).y; diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.8, 0.66, 0.55), vec3(${dust.map(f).join(', ')}), ${f(k)} + ${f(up)} * smoothstep(0.1, 0.8, u)); }`); };
        seen.set(o.material, m); } o.material = m; }); add(g.scene); }, undefined, (e) => console.warn(file, e));
}

// ground that has been moved: heaps and banks wear the same grain, the same shadows and the same air as the plain they came from
export function soil(T, S) {
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...T.uni, uTx: { value: T.T.regolith.rt.texture }, uTy: { value: T.T.slab.rt.texture } },
    vertexShader: 'precision highp float; uniform vec3 uC; varying vec3 vW, vN, vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = mat3(modelMatrix) * normal; vP = vW - uC; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * vP, 1.0); }',
    fragmentShader: `precision highp float; uniform vec3 uC; uniform sampler2D uTx, uTy, uNz; varying vec3 vW, vN, vP; ${LIGHT}
${S.fogDecl}
      float nq(vec2 p){ return texture2D(uNz, p * 0.03125).r * 0.5 + texture2D(uNz, p * 0.0666 + 0.31).r * 0.3 + texture2D(uNz, p * 0.147 + 0.77).r * 0.2; }
      void main(){ vec3 G = normalize(vN); if (G.y < 0.0) G = -G; vec4 a = texture2D(uTx, vW.xz / 2.1), b = texture2D(uTx, vW.zx / 0.83 + 0.4); vec2 s = a.xy * 0.30 + b.yx * 0.22; vec3 N = normalize(G - vec3(s.x, 0.0, s.y)); float te = uSun.y / length(uSun.xz), v = (1.0 - smoothstep(te - 0.12, te + 0.12, a.a * 0.30)) * smap(vW, G);
        float n = nq(vW.xz / 1.3), n2 = nq(vW.xz / 0.21 + vW.y); vec3 alb = mix(vec3(0.150, 0.092, 0.062), vec3(0.285, 0.158, 0.088), smoothstep(0.30, 0.62, n)) * (0.80 + 0.40 * n2); alb = mix(alb, vec3(0.30, 0.195, 0.125), a.z * 0.45);
        vec3 c = lit(alb, N, G, vec3(0.0, 1.0, 0.0), normalize(-vP), v, 1.0, 0.0); c = air(c, vP, uC.y); ${S.fogGL.replace(/@/g, 'c')} gl_FragColor = vec4(c, 1.0); }` });
  return m;
}

// a hole in the roof of a lava tube: a throat of layered lava, wider below, sunlit where the light gets in and black under that
export function skylight(scene, T, x, z, r = 6.4) {
  const y0 = T.height(x, z, 0.4), N = 96, M = 46, D = 44, p = [], u = [], ix = [], R = mulberry(77), led = Array.from({ length: M + 1 }, () => R());
  for (let j = 0; j <= M; j++) { const v = j / M, d = D * Math.pow(v, 1.5), bell = r + 1.6 + 5.0 * smooth(5, 26, d); for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), n = fbm(ca * 2.6 + 9, sa * 2.6 + d * 0.22 + 5, 4) - 0.5, n2 = fbm(ca * 9 + 3, sa * 9 + d * 0.9, 3) - 0.5, q = bell + n * 2.6 * smooth(0, 2.5, d) + n2 * 0.9 * smooth(0, 1, d) + (led[j] - 0.5) * 0.55 * smooth(0.4, 1.4, d); const px = x + ca * q, pz = z + sa * q; p.push(px, j ? y0 - d - 0.12 : T.height(px, pz, 0.4) - 0.05, pz); u.push(a * 6.4, d); } }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; ix.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...T.uni, uTx: { value: T.T.slab.rt.texture }, uTy: { value: T.T.regolith.rt.texture }, uO: { value: V(x, y0, z) }, uRr: { value: r } },
    vertexShader: 'precision highp float; uniform vec3 uC; varying vec3 vW, vN, vP; varying vec2 vU; void main(){ vW = position; vN = normal; vU = uv; vP = position - uC; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * vP, 1.0); }',
    fragmentShader: `precision highp float; uniform vec3 uC, uO; uniform float uRr; uniform sampler2D uTx, uTy; varying vec3 vW, vN, vP; varying vec2 vU; ${LIGHT}
      void main(){ vec3 q = vW - uO; float d = max(-q.y, 0.0); vec3 In = normalize(vec3(-q.x, 0.0, -q.z)), N = normalize(vN); if (dot(N, In) < 0.0) N = -N; vec3 Tn = normalize(cross(vec3(0.0, 1.0, 0.0), In)); vec4 a = texture2D(uTx, vU / vec2(9.0, 5.5)), b = texture2D(uTy, vU / 2.3); vec2 s = a.xy * 0.9 + b.xy * 0.5; vec3 n = normalize(N - Tn * s.x + vec3(0.0, 1.0, 0.0) * s.y);
        float bed = 0.5 + 0.5 * sin(d * 2.1 + 1.7 * sin(d * 0.63) + a.z * 1.5); vec3 alb = mix(vec3(0.085, 0.056, 0.043), vec3(0.200, 0.122, 0.078), bed) * (0.75 + 0.5 * a.z + 0.3 * b.z); alb = mix(alb, vec3(0.26, 0.145, 0.082), smoothstep(0.25, 0.8, n.y) * 0.6);
        vec2 h = normalize(uSun.xz); float te = uSun.y / length(uSun.xz), al = dot(q.xz, h), ac = dot(q.xz, vec2(-h.y, h.x)), run = sqrt(max(uRr * uRr - ac * ac, 0.0)) - al; float lit = abs(ac) < uRr ? 1.0 - smoothstep(run * te - 0.25, run * te + 0.25, d) : 0.0;      // does the ray to the Sun leave through the mouth
        float open = uRr * uRr / (uRr * uRr + d * d * 1.6); vec3 c = alb * (uSunC * lit * max(dot(n, uSun), 0.0) + (uSkyC * 1.1 + uAmb) * open * (0.35 + 0.65 * max(n.y, 0.0) + 0.3 * open) + uSunC * 0.05 * exp(-d / 7.0)); gl_FragColor = vec4(c, 1.0); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; scene.add(o);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(16, 40), new THREE.MeshBasicMaterial({ color: 0x030201, fog: false })); fl.rotation.x = -Math.PI / 2; fl.position.set(x, y0 - D + 0.4, z); scene.add(fl); return { show(v) { o.visible = fl.visible = v; }, x, z };
}

async function build(renderer, q) {
  const S = { ...SITES.jezero }, L = new THREE.TextureLoader(), tex = (f, c) => L.loadAsync(at(f)).then((t) => { t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; if (c) t.colorSpace = THREE.SRGBColorSpace; return t; });
  const [data, globe, relief] = await Promise.all([fetch(at('data/sol.json')).then((r) => r.json()), tex('tex/sol/mars.jpg', 1), tex('tex/sol/mars_n.jpg')]);
  const E = makeEphem(data), by = E.at(daysNow()), B = by.mars, F = E.local(B, S.lat, S.lon), qi = B.q.clone().invert(), frame = { E: F.E.clone().applyQuaternion(qi), U: F.U.clone().applyQuaternion(qi), N: F.S.clone().negate().applyQuaternion(qi) };
  const sun = V(...S.sunAt).normalize(); S.uniforms = { ...(S.uniforms || {}), uGlobeN: { value: relief } };
  const T = await createTerrain(renderer, S, { sun, q, globe, frame });
  const far = new THREE.Scene(), camF = new THREE.PerspectiveCamera(60, 1, 300, 4e6); far.add(T.far);
  const sky = await createSky({ frame: F, sunDir: sun, sunR: 0.0031, starK: 1, sunC: S.discC }); far.add(sky.g, S.dome({ THREE, T, sun, S }));
  let stones = null, dust = null, stars = 0; const foot = { fogGL: S.fogGL, decl: S.fogDecl }, bigs = [], look = V();

  return (J = {
    S, T, sun, far, camF, sky,
    get stones() { return stones; }, get dust() { return dust; },
    // the near things live in the caller's scene. where(x, z, set) says how much of a stone set may lie somewhere (0 none .. 1 all)
    furnish(scene, { where }) { scene.add(T.near); stones = createStones(scene, T, { ...S.rock, ...foot, where }); dust = createDust(scene, T, { g: S.g, ...S.dust, ...foot }); },
    // something kilometres away (a dust devil): drawn in the far picture, hung on the curve of the world
    big(mesh, x, y, z) { const o = { mesh, x, y, z }; mesh.frustumCulled = false; far.add(mesh); bigs.push(o); return o; },
    pit: null,        // the skylight's throat: only while the ground round it is drawn in the near picture
    // once a frame, after the camera is placed: returns the far picture for the post chain
    frame(cam, W, H, { focus, light, dt = 0.016, t = 0, fp = false }) {
      const p = cam.position, U = T.uni, h = Math.max(1, p.y - T.height(p.x, p.z, 8)), split = h > 1200 ? 0 : 830;
      cam.near = Math.min(cam.near, 0.12); cam.far = 5200; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      if (light && light.shadow.map) { U.uSM.value = light.shadow.map.depthTexture; U.uSMat.value = light.shadow.matrix; U.uSOn.value = 1; U.uSPx.value = 1 / light.shadow.mapSize.x; } U.uT.value = t;
      T.update(p, split, q === 0 ? 0.28 : 0.2);
      camF.fov = cam.fov; camF.aspect = cam.aspect; camF.near = split ? Math.max(120, 340 - h * 0.2) : h * 0.22; camF.far = Math.max(4e5, T.st.reach * 2.6); camF.quaternion.copy(cam.quaternion); camF.updateProjectionMatrix(); camF.updateMatrixWorld();
      if (J.pit) J.pit.show(split > 0 && Math.hypot(J.pit.x - p.x, J.pit.z - p.z) < 640);
      const low = focus.y - T.height(focus.x, focus.z, 8) < 500; stones.show(low); if (low) stones.update(focus.x, focus.z, h > 60 ? 10 : 4, dt);
      dust.update(dt, H * renderer.getPixelRatio() * 0.5 / Math.tan(cam.fov * Math.PI / 360));
      cam.getWorldDirection(look); stars = damp(stars, 1 - Math.min(1, Math.max(0, 0.62 - look.y * 1.7)) * 0.97, 1.3, dt);
      sky.set({ stars: (0.015 + 0.9 * stars * stars + 0.20 * smooth(60000, 160000, p.y)) * S.starAt(p.y), px: renderer.getPixelRatio(), glare: S.glareK * (fp ? 1.15 : 1) * T.sunAt(p.x, p.y, p.z), disc: 1 });
      for (const o of bigs) { const dx = o.x - p.x, dz = o.z - p.z; o.mesh.position.set(dx, o.y - p.y - (dx * dx + dz * dz) / (2 * S.R), dz); }
      return { scene: far, cam: camF };
    },
    smooth,
  });
}
