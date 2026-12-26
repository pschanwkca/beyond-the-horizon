// Beyond the Horizon · Lyra's relay station, built the way a small Mars outpost would be: pressure cylinders in quilted
// micrometeoroid blankets, standing on legs, bermed with regolith; two farm domes on ring beams; a guyed lattice mast.
// Everything static is baked into one mesh per material, so the whole station costs a few dozen draws.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, mulberry } from './util.js';
import { rockBump, rockAlbedo, rockGeo, rockMat } from './rock.js';

// a skin laid out in metres (uv): panels or quilted blankets, seams, bolts, red dust that climbs from the ground and settles on top
export function outpost(m, { cell = [1.2, 1.2], quilt = 0, dust = 0.8, bolts = 1, streak = 0.5, amp = 1 } = {}) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uRk = { value: rockBump() };
    sh.vertexShader = 'varying vec2 vM; varying vec3 vOW, vON;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vM = uv; vec4 ow = vec4(transformed, 1.0); vec3 on = objectNormal;
      #ifdef USE_INSTANCING
        ow = instanceMatrix * ow; on = mat3(instanceMatrix) * on;
      #endif
      vOW = (modelMatrix * ow).xyz; vON = normalize(mat3(modelMatrix) * on);`);
    sh.fragmentShader = `varying vec2 vM; varying vec3 vOW, vON; uniform sampler2D uRk; float gD, gS;
      float ph(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      const vec2 CE = vec2(${cell[0].toFixed(3)}, ${cell[1].toFixed(3)});
      float hgt(vec2 u){ vec2 c = u / CE, f = fract(c), e = min(f, 1.0 - f) * CE; float s = min(e.x, e.y), h = smoothstep(0.0, 0.012, s) * 0.6;
        ${quilt ? `h += pow(max(sin(f.x * 3.1416) * sin(f.y * 3.1416), 0.0), 0.35) * ${quilt.toFixed(2)} * 4.0 + (texture2D(uRk, u * 0.55).r + texture2D(uRk, u.yx * 1.3).r * 0.4) * ${(quilt * 1.6).toFixed(2)};` : 'h += texture2D(uRk, u * 0.21).r * 0.25;'}
        ${bolts ? 'vec2 g = abs(fract(u / 0.15) - 0.5) * 0.15; if (s < 0.06 && s > 0.02) h += 0.35 * smoothstep(0.016, 0.010, length(vec2(e.x < e.y ? e.x - 0.04 : e.y - 0.04, e.x < e.y ? g.y : g.x)));' : ''} return h; }\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 id = floor(vM / CE), f = fract(vM / CE), e = min(f, 1.0 - f) * CE; gS = smoothstep(0.0, 0.010, min(e.x, e.y));
          vec2 wq = vec2(vOW.x + vOW.z, vOW.y); float n1 = texture2D(uRk, wq * 0.09).r, n2 = texture2D(uRk, vM * 0.63).r, st = texture2D(uRk, vec2(wq.x * 0.8, wq.y * 0.05)).r;
          diffuseColor.rgb *= 0.90 + 0.13 * ph(id); diffuseColor.rgb *= 1.0 - ${streak.toFixed(2)} * 0.45 * smoothstep(0.45, 0.8, st) * (1.0 - abs(vON.y));
          float climb = 1.0 - smoothstep(0.0, 3.4, vOW.y + (n1 - 0.5) * 3.0), top = smoothstep(0.35, 0.95, vON.y + (n2 - 0.5) * 0.5);
          gD = clamp((climb * 0.85 + top * 0.75 + (1.0 - gS) * 0.35 + smoothstep(0.55, 0.8, n1) * 0.18) * ${dust.toFixed(2)}, 0.0, 0.94);
          diffuseColor.rgb = mix(diffuseColor.rgb * (0.55 + 0.45 * gS), vec3(0.415, 0.226, 0.124) * (0.75 + 0.5 * n2), gD); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(clamp(roughness * (0.8 + 0.4 * texture2D(uRk, vM * 0.9).r), 0.03, 1.0), 0.97, gD);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * (1.0 - gD);')
      .replace('#include <normal_fragment_maps>', `{ float q = hgt(vM) * (1.0 - 0.5 * gD); vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1), fd = smoothstep(45.0, 6.0, length(vViewPosition));
          if (abs(dt) > 1e-14) { vec3 gr = sign(dt) * (dFdx(q) * r1 + dFdy(q) * r2) * ${(0.012 * amp).toFixed(4)} * fd; vec3 nn = abs(dt) * normal + gr; if (dot(nn, nn) > 1e-26) normal = normalize(nn); } }`);
  };
  m.customProgramCacheKey = () => 'outpost' + [cell, quilt, dust, bolts, streak, amp].join(); return m;
}

function paver(m, paint) {
  m.onBeforeCompile = (sh) => { sh.uniforms.uRk = { value: rockBump() }; sh.uniforms.uPn = { value: paint };
    sh.vertexShader = 'varying vec2 vQ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = position.xz;');
    sh.fragmentShader = `varying vec2 vQ; uniform sampler2D uRk, uPn; float gH, gDu;
      float ph(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec4 hexa(vec2 p){ const vec2 s = vec2(1.0, 1.7320508); vec4 c = floor(vec4(p, p - vec2(0.5, 0.8660254)) / s.xyxy) + 0.5, h = vec4(p - c.xy * s, p - (c.zw + 0.5) * s); return dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, c.xy) : vec4(h.zw, c.zw + 0.5); }\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec4 h = hexa(vQ / 0.94); vec2 q = abs(h.xy); float e = (0.5 - max(dot(q, vec2(0.5, 0.8660254)), q.x)) * 0.94, t = ph(h.zw), r = length(vQ), n0 = texture2D(uRk, vQ * 0.041 + 0.3).r, n1 = texture2D(uRk, vQ * 0.29).r, n2 = texture2D(uRk, vQ * 1.6).r, px = length(fwidth(vQ));
          float jo = 1.0 - smoothstep(0.008, 0.022 + px, e), ch = smoothstep(0.0, 0.045 + 0.03 * n1, e) - smoothstep(0.62, 0.78, n1 + 0.3 * t) * 0.35 * smoothstep(0.16, 0.0, e);
          vec3 b = mix(vec3(0.150, 0.102, 0.077), vec3(0.285, 0.186, 0.132), t * 0.65 + n1 * 0.35) * (0.72 + 0.56 * n2); float wear = smoothstep(0.34, 0.60, n1 * 0.55 + n2 * 0.25 + n0 * 0.25);
          b = mix(b, vec3(0.70, 0.645, 0.57) * (0.7 + 0.4 * n2), texture2D(uPn, vQ / 28.0 + 0.5).r * wear * 0.82);
          vec2 u = vQ / max(r, 0.01); float ray = texture2D(uRk, u * 0.9 + 0.5).r, sc = smoothstep(7.4, 1.2, r + 6.5 * (ray - 0.5) + 1.2 * (n1 - 0.5)); b *= mix(vec3(1.0), vec3(0.20, 0.19, 0.19), sc * 0.9);
          gDu = smoothstep(0.47, 0.72, n0 * 0.72 + n1 * 0.28 + 0.13 * smoothstep(7.5, 14.0, r) + jo * 0.24) * (1.0 - sc * 0.75); b = mix(b * (1.0 - 0.55 * jo), vec3(0.44, 0.243, 0.134) * (0.78 + 0.44 * n2), clamp(gDu + jo * 0.35, 0.0, 0.95));
          diffuseColor.rgb = b; gH = ch * (1.0 - 0.75 * gDu) + n2 * 0.30 + n1 * 0.12; }`)
      .replace('#include <normal_fragment_maps>', `{ vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1), fd = smoothstep(26.0, 4.0, length(vViewPosition)); if (abs(dt) > 1e-14) { vec3 gr = sign(dt) * (dFdx(gH) * r1 + dFdy(gH) * r2) * 0.014 * fd; vec3 nn = abs(dt) * normal + gr; if (dot(nn, nn) > 1e-26) normal = normalize(nn); } }`); };
  m.customProgramCacheKey = () => 'paver'; return m;
}

export function buildBase(ms, { PAD, DOOR, groundH }) {
  const st = new THREE.Group(); ms.add(st);
  const S = (o) => new THREE.MeshStandardMaterial(o), colliders = [];
  const M = {
    blanket: outpost(S({ color: 0xcfc9bc, roughness: 0.72 }), { cell: [0.95, 0.8], quilt: 0.35, bolts: 0, amp: 1.2 }),
    shell: outpost(S({ color: 0xc9c5bb, roughness: 0.5, metalness: 0.15 }), { cell: [1.3, 0.9] }),
    alu: outpost(S({ color: 0x9a9da0, roughness: 0.38, metalness: 0.85 }), { cell: [2.4, 0.7], dust: 0.6 }),
    dark: outpost(S({ color: 0x35373b, roughness: 0.55, metalness: 0.6 }), { cell: [1.6, 0.6], dust: 0.6 }),
    orange: outpost(S({ color: 0xa8441c, roughness: 0.6, metalness: 0.1 }), { cell: [1.5, 1.0], dust: 0.55 }),
    pipe: outpost(S({ color: 0xb8b2a4, roughness: 0.45, metalness: 0.4 }), { cell: [9, 0.8], bolts: 0, dust: 0.55 }),
    yellow: S({ color: 0xb8862a, roughness: 0.5, metalness: 0.3 }), rubber: outpost(S({ color: 0x1a1a1b, roughness: 0.85 }), { cell: [9, 9], bolts: 0, dust: 0.62 }), port: S({ color: 0x10161a, roughness: 0.05, metalness: 0.7 }),
    warm: new THREE.MeshBasicMaterial({ color: 0xffc27a }), grow: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.75, 1.35) }), green: new THREE.MeshBasicMaterial({ color: 0x5aff8a }),
  };
  const bag = new Map(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  // frames: T(x,y,z,ry) places a sub-assembly; add() bakes geometry through it
  const T = (x, y, z, rx = 0, ry = 0, rz = 0, sc = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new THREE.Vector3(sc, sc, sc)).clone();
  const add = (mat, geo, F, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (!/^(position|normal|uv)$/.test(k)) g.deleteAttribute(k); g.applyMatrix4(T(x, y, z, rx, ry, rz)); if (F) g.applyMatrix4(F); if (!bag.has(mat)) bag.set(mat, []); bag.get(mat).push(g); };
  const uvm = (g, u, v) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); return g; };
  const cyl = (r0, r1, h, n = 24, open = false) => uvm(new THREE.CylinderGeometry(r0, r1, h, n, 1, open), Math.PI * (r0 + r1), h);
  const box = (x, y, z) => { const g = new THREE.BoxGeometry(x, y, z), n = g.attributes.normal, a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * (Math.abs(n.getX(i)) > 0.5 ? z : x), a.getY(i) * (Math.abs(n.getY(i)) > 0.5 ? z : y)); return g; };
  const tor = (R, r, n = 32, k = 10, arc = Math.PI * 2) => uvm(new THREE.TorusGeometry(R, r, k, n, arc), R * arc, r * 6.28);
  const rod = (mat, F, a, b, r, n = 8) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), g = cyl(r, r, L, n), m = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()), one); g.applyMatrix4(m); add(mat, g, F); };
  const tube = (mat, F, pts, r, n = 24) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); add(mat, uvm(new THREE.TubeGeometry(c, n, r, 8), c.getLength(), r * 6.28), F); };

  // regolith pushed up against things: the same dust as the plain, so the station sits in the ground, not on it
  const berms = [];
  const berm = (cx, cz, ry, len, w, h) => { const nx = Math.ceil(len / 0.8), nz = 10, p = [], ix = [], c = Math.cos(ry), s = Math.sin(ry); for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const u = (i / nx - 0.5) * len, v = (j / nz - 0.5) * w, e = Math.min(1, (1 - Math.abs(i / nx - 0.5) * 2) * 3.5), k = Math.pow(Math.max(0, Math.cos((j / nz - 0.5) * 3.1416)), 1.3) * Math.sqrt(Math.max(0, e)); const x = cx + c * u + s * v, z = cz - s * u + c * v; p.push(x, groundH(x, z) - 0.12 + h * k * (0.85 + 0.3 * Math.sin(x * 1.7 + z * 1.1) * Math.sin(z * 2.3)), z); } for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j; ix.push(a, a + 1, a + nz + 1, a + 1, a + nz + 2, a + nz + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); berms.push(g); };

  // ---------------- pressure modules ----------------
  function module(x, z, ry, L = 12, r = 2.6) {
    const F = T(x, 0, z, 0, ry), y = r + 1.25, X = Math.PI / 2;
    add(M.blanket, cyl(r, r, L, 40, true), F, 0, y, 0, 0, 0, X);
    const cap = new THREE.LatheGeometry([[0, 0.95], [0.6, 0.93], [1.15, 0.8], [1.9, 0.5], [r - 0.12, 0.12], [r, 0]].reverse().map(([a, b]) => new THREE.Vector2(a, b)), 40); uvm(cap, 2 * Math.PI * r * 0.6, 2.6);
    add(M.shell, cap, F, L / 2, y, 0, 0, 0, -X); add(M.shell, cap, F, -L / 2, y, 0, 0, 0, X);
    for (let i = 0; i <= 4; i++) add(M.alu, tor(r + 0.03, 0.075, 48, 8), F, -L / 2 + i * L / 4, y, 0, 0, X, 0);          // frames
    for (const a of [0.5, 1.05, 2.1, 2.65]) rod(M.alu, F, [-L / 2, y + Math.sin(a) * (r + 0.08), Math.cos(a) * (r + 0.08)], [L / 2, y + Math.sin(a) * (r + 0.08), Math.cos(a) * (r + 0.08)], 0.045);
    // hatch ends: ring, docking collar, wheel
    for (const s of [-1, 1]) { add(M.dark, cyl(1.02, 1.12, 0.34, 32), F, s * (L / 2 + 0.98), y, 0, 0, 0, X); add(M.alu, tor(1.04, 0.07, 36), F, s * (L / 2 + 1.16), y, 0, 0, X, 0); add(M.shell, cyl(0.86, 0.86, 0.1, 32), F, s * (L / 2 + 1.14), y, 0, 0, 0, X); add(M.yellow, tor(0.26, 0.022, 24, 6), F, s * (L / 2 + 1.25), y, 0, 0, X, 0); for (let k = 0; k < 8; k++) { const a = k * 0.785; add(M.dark, box(0.16, 0.12, 0.12), F, s * (L / 2 + 1.18), y + Math.sin(a) * 0.93, Math.cos(a) * 0.93, -a); } }
    // ports with deep collars and a light on behind some
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const px = (i - 1) * L / 3.4, a = 0.12, py = y + Math.sin(a) * r, pz = s * Math.cos(a) * r; add(M.alu, cyl(0.42, 0.46, 0.2, 28), F, px, py, pz, X); add((i + (s > 0 ? 1 : 0)) % 2 ? M.warm : M.port, cyl(0.29, 0.29, 0.03, 24), F, px, py, pz + s * 0.1, X); add(M.dark, tor(0.33, 0.035, 28, 6), F, px, py, pz + s * 0.11); }
    // legs: A-frames with screw jacks and feet, braces between
    for (const lx of [-L / 2 + 1, 0, L / 2 - 1]) for (const s of [-1, 1]) { const gx = lx, gz = s * (r + 0.35); rod(M.dark, F, [lx, y - 0.9, s * r * 0.92], [gx, 0.25, gz], 0.11, 12); rod(M.alu, F, [lx, y - 1.4, s * r * 0.8], [gx, 0.15, gz], 0.065, 10); add(M.dark, cyl(0.42, 0.5, 0.12, 20), F, gx, 0.12, gz); rod(M.dark, F, [lx, 0.55, gz * 0.98], [lx + (lx > 0 ? -1.4 : 1.4), y - 1.5, s * r * 0.84], 0.045); }
    // roof: radiators on standoffs, pipe runs, a vent stack, a whip aerial; side: tanks and boxes
    for (let i = 0; i < 3; i++) { add(M.shell, box(L / 3.6, 0.05, 1.5), F, (i - 1) * L / 3.2, y + r + 0.45, 0, 0.12); for (const e of [-1, 1]) rod(M.alu, F, [(i - 1) * L / 3.2 + e, y + r - 0.05, 0.2 * e], [(i - 1) * L / 3.2 + e, y + r + 0.42, 0.2 * e], 0.03); for (let k = 0; k < 6; k++) add(M.alu, box(L / 3.7, 0.05, 0.02), F, (i - 1) * L / 3.2, y + r + 0.49 - (k - 2.5) * 0.028, (k - 2.5) * 0.24, 0.12); }
    tube(M.pipe, F, [[-L / 2 + 0.3, y + 1.5, r * 0.86], [-L / 4, y + 1.62, r * 0.84], [L / 4, y + 1.62, r * 0.84], [L / 2 - 0.4, y + 1.2, r * 0.92], [L / 2 - 0.3, 0.6, r + 0.55], [L / 2 - 0.2, 0.1, r + 1.3]], 0.075, 40); tube(M.orange, F, [[-L / 2 + 0.3, y + 1.3, r * 0.92], [0, y + 1.42, r * 0.9], [L / 2 - 0.8, y + 1.1, r * 0.95], [L / 2 - 0.75, 0.5, r + 0.5], [L / 2 - 0.6, 0.1, r + 1.5]], 0.045, 40);
    for (let i = 0; i < 3; i++) { const tx = -L / 2 + 1.6 + i * 0.72; add(M.pipe, new THREE.CapsuleGeometry(0.3, 1.1, 8, 20), F, tx, 1.05, r + 0.85); add(M.dark, tor(0.31, 0.02, 24, 6), F, tx, 1.3, r + 0.85, X); add(M.alu, cyl(0.05, 0.05, 0.2, 8), F, tx, 1.98, r + 0.85); } add(M.dark, box(2.3, 0.1, 0.75), F, -L / 2 + 2.3, 0.2, r + 0.85);
    add(M.shell, box(1.5, 1.1, 0.5), F, 1.6, y - 0.55, -r - 0.05); add(M.dark, box(0.5, 0.7, 0.06), F, 1.3, y - 0.5, -r - 0.33); rod(M.alu, F, [L / 2 - 1.2, y + r, -0.8], [L / 2 - 1.2, y + r + 3.4, -0.8], 0.018, 6);
    for (const s of [-1, 1]) berm(x + Math.sin(ry) * s * (r + 0.1), z + Math.cos(ry) * s * (r + 0.1), ry, L * 0.92, 2.6, 0.75);
    const c = Math.cos(ry), sn = Math.sin(ry); for (let i = -2; i <= 2; i++) colliders.push({ x: x + c * i * L / 4.6, z: z - sn * i * L / 4.6, r: r + 0.7 });
  }
  module(22, 22, 0.3); module(29.5, 30.5, 0.3); module(-26, -18, -0.5);

  // ---------------- farm domes ----------------
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xc8d4d8, roughness: 0.06, metalness: 0.0, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 2.2, specularIntensity: 1 });
  glassM.onBeforeCompile = (sh) => { sh.uniforms.uRk = { value: rockBump() }; sh.vertexShader = 'varying vec3 vGP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vGP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vGP; uniform sampler2D uRk;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float n = texture2D(uRk, vec2(vGP.x + vGP.z, vGP.y) * 0.11).r, d = clamp((1.0 - smoothstep(1.0, 6.5, vGP.y + (n - 0.5) * 5.0)) * 0.6 + smoothstep(0.5, 0.8, n) * 0.18, 0.0, 0.75); float f = pow(1.0 - abs(dot(normalize(vViewPosition), normalize(vNormal))), 3.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.27, 0.15), d); diffuseColor.a = clamp(0.10 + 0.55 * f + d * 0.62, 0.0, 0.92); }`); };
  const leafG = (seed) => { const R = mulberry(seed), g = [], C = [];   // one plant: a rosette of folded, arching leaves
    for (let i = 0; i < 11; i++) { const L = 0.28 + R() * 0.26, w = 0.045 + R() * 0.035, a = i * 2.4 + R() * 0.5, up = 0.55 + R() * 0.75, p = new THREE.PlaneGeometry(1, 1, 2, 3), q = p.attributes.position; for (let k = 0; k < q.count; k++) { const s = q.getY(k) + 0.5, e = q.getX(k) * 2, ww = w * Math.pow(Math.sin(Math.min(1, s * 1.05 + 0.06) * 3.0), 0.7), r = L * s; q.setXYZ(k, e * ww, r * up - r * r * (1.5 - up * 0.4) + Math.abs(e) * ww * 0.45, r * (1.25 - up * 0.5)); } p.rotateY(a); p.computeVertexNormals(); g.push(p); void C; }
    return mergeGeometries(g); };
  const leafGs = [leafG(3), leafG(8), leafG(21)], leafM = S({ color: 0xffffff, roughness: 0.55, side: THREE.DoubleSide });
  leafM.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(0.9, 1.0, 0.5) * 0.22;'); };   // light through the leaf
  function dome(x, z, r) {
    const F = T(x, 1.55, z), R = mulberry(Math.round(r * 7));
    add(M.shell, cyl(r + 0.35, r + 0.55, 1.5, 72, true), T(x, 0.8, z)); add(M.alu, tor(r + 0.2, 0.2, 96, 10), T(x, 1.55, z), 0, 0, 0, Math.PI / 2); add(M.dark, uvm(new THREE.RingGeometry(0.1, r + 0.3, 64, 1), 8, 8), T(x, 0.62, z), 0, 0, 0, -Math.PI / 2);
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; add(M.dark, box(0.22, 1.5, 0.5), T(x, 0.8, z), Math.cos(a) * (r + 0.62), 0, Math.sin(a) * (r + 0.62), 0, -a, 0); }
    // a true geodesic half-sphere: triangles, tube struts, forged hubs, sealed panes a hand inside the frame
    const ico = new THREE.IcosahedronGeometry(1, r > 14 ? 4 : 3), p = ico.attributes.position, V = [], hub = new Map(), ed = new Map(), key = (v) => v.map((q) => Math.round(q * 400)).join();
    for (let i = 0; i < p.count; i += 3) { const t = [0, 1, 2].map((k) => { const v = [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]; return v; }); if (Math.max(...t.map((v) => v[1])) < 0.02) continue; t.forEach((v) => { if (v[1] < 0.02) { v[1] = 0; const l = Math.hypot(v[0], v[2]); v[0] /= l; v[2] /= l; } });
      const a = t.map((v) => v.map((q) => q * (r - 0.05))); V.push(...a[0], ...a[1], ...a[2]); t.forEach((v, k) => { hub.set(key(v), v); const w = t[(k + 1) % 3], e = [key(v), key(w)].sort().join('|'); if (!ed.has(e)) ed.set(e, [v, w]); }); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); gg.computeVertexNormals(); const gm = new THREE.Mesh(gg, glassM); gm.position.set(x, 1.55, z); gm.renderOrder = 3; st.add(gm);
    const inst = (g, mat, list, cast = true) => { const im = new THREE.InstancedMesh(g, mat, list.length); list.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; st.add(im); return im; };
    const A = new THREE.Vector3(), B = new THREE.Vector3(), U = new THREE.Vector3(0, 1, 0);
    inst(cyl(0.055, 0.055, 1, 8), M.alu, [...ed.values()].map(([v, w]) => { A.set(...v).multiplyScalar(r); B.set(...w).multiplyScalar(r); const L = A.distanceTo(B); return new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(U, B.clone().sub(A).normalize()), new THREE.Vector3(1, L, 1)).premultiply(F); }));
    inst(cyl(0.14, 0.14, 0.1, 12), M.dark, [...hub.values()].map((v) => { A.set(...v); return new THREE.Matrix4().compose(A.clone().multiplyScalar(r), new THREE.Quaternion().setFromUnitVectors(U, A), one).premultiply(F); }), false);
    // rows of troughs on racks, plants, white-pink lamps on hangers, water lines, a walkway
    const rows = Math.floor(r / 3.0), plants = [[], [], []], cols = [[], [], []], c = new THREE.Color();
    for (let i = 0; i < rows; i++) { const zz = (i - (rows - 1) / 2) * 3.0, half = Math.sqrt(Math.max(0, (r * 0.84) ** 2 - zz * zz)); if (half < 2) continue;
      for (const sd of [-0.62, 0.62]) { const L = half * 2 - 1.2; add(M.shell, box(L, 0.32, 0.72), T(x, 1.55, z), 0, 0, zz + sd); add(M.rubber, box(L - 0.1, 0.03, 0.62), T(x, 1.72, z), 0, 0, zz + sd); add(M.grow, box(L - 0.4, 0.03, 0.12), T(x, 3.0, z), 0, 0, zz + sd); add(M.dark, box(L - 0.3, 0.07, 0.24), T(x, 3.05, z), 0, 0, zz + sd); add(M.pipe, cyl(0.03, 0.03, L, 8), T(x, 1.86, z), 0, 0, zz + sd - 0.4, 0, 0, Math.PI / 2);
        for (let k = 0; k <= L / 3; k++) for (const h of [-0.3, 0.3]) rod(M.alu, T(x, 0, z), [-L / 2 + k * 3 + 0.2, 0.6, zz + sd + h], [-L / 2 + k * 3 + 0.2, 3.05, zz + sd + h], 0.02, 6);
        const kind = (i + (sd > 0 ? 1 : 0)) % 3; for (let k = 0; k < L / 0.42; k++) { const s = 0.75 + R() * 0.6; plants[kind].push(T(x - L / 2 + 0.3 + k * 0.42, 1.72, z + zz + sd + (R() - 0.5) * 0.24, (R() - 0.5) * 0.3, R() * 6, 0, s * (kind === 1 ? 1.35 : 1))); cols[kind].push(c.setHSL(kind === 2 ? 0.2 + R() * 0.05 : 0.27 + R() * 0.05, 0.5 + R() * 0.15, 0.13 + R() * 0.09).clone()); } } }
    plants.forEach((l, k) => { if (!l.length) return; const im = inst(leafGs[k], leafM, l, false); cols[k].forEach((q, i) => im.setColorAt(i, q)); });
    const l1 = new THREE.PointLight(0xffd6b0, r * 14, r * 3, 2); l1.position.set(x, r * 0.5, z); st.add(l1); const l2 = new THREE.PointLight(0xff9ade, r * 5, r * 2, 2); l2.position.set(x, 2.8, z); st.add(l2);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.35; if (Math.hypot(x + Math.cos(a) * r - DOOR.x, z + Math.sin(a) * r - DOOR.z) < 7) continue; berm(x + Math.cos(a) * (r + 1.2), z + Math.sin(a) * (r + 1.2), -a + Math.PI / 2, r * 0.72, 3.2, 0.95); }
    colliders.push({ x, z, r: r + 0.9 });
  }
  dome(0, 0, 17); dome(34, -10, 11);
  { const F = T(19.9, 0, -5.85, 0, 0.286), X = Math.PI / 2; add(M.blanket, cyl(1.7, 1.7, 6.6, 32, true), F, 0, 2.1, 0, 0, 0, X); for (let i = -2; i <= 2; i++) add(M.alu, tor(1.74, 0.07, 40, 8), F, i * 1.5, 2.1, 0, 0, X, 0); for (const s of [-1, 1]) { rod(M.dark, F, [s * 2, 1, 1.5], [s * 2, 0, 1.9], 0.09); rod(M.dark, F, [s * 2, 1, -1.5], [s * 2, 0, -1.9], 0.09); } colliders.push({ x: 19.9, z: -5.85, r: 2.6 }); }

  // ---------------- the airlock ----------------
  { const F = T(DOOR.x - 2.6, 0, DOOR.z + 2.6, 0, -Math.PI / 4), P = (m, g, ...a) => add(m, g, F, ...a), X = Math.PI / 2;
    P(M.shell, box(5.2, 0.35, 5.6), 0, 0.42, -0.2); for (const x of [-2.3, 2.3]) for (const z of [-2.4, 2.2]) P(M.dark, cyl(0.3, 0.36, 0.3, 16), x, 0.15, z);
    P(M.blanket, cyl(2.05, 2.05, 4.2, 40, true), 0, 2.65, -0.4, X); P(M.shell, cyl(2.16, 2.16, 0.45, 40), 0, 2.65, 1.75, X); P(M.orange, tor(2.12, 0.09, 56, 10), 0, 2.65, 2.0); P(M.alu, tor(2.09, 0.07, 48, 8), 0, 2.65, 0.4); P(M.alu, tor(2.09, 0.07, 48, 8), 0, 2.65, -1.1);
    // hatch: recessed frame, ribbed door, port, wheel, hinges, latches
    P(M.dark, box(1.9, 2.6, 0.26), 0, 2.0, 2.02); P(M.shell, box(1.5, 2.2, 0.16), 0, 1.98, 2.12); for (let i = 0; i < 4; i++) P(M.alu, box(1.36, 0.06, 0.05), 0, 1.08 + i * 0.27, 2.22); P(M.alu, tor(0.3, 0.05, 32, 10), 0, 2.6, 2.22); P(M.warm, cyl(0.26, 0.26, 0.03, 28), 0, 2.6, 2.2, X); P(M.yellow, tor(0.19, 0.024, 28, 8), 0, 2.06, 2.32); for (const a of [0, 1.05, 2.1]) P(M.yellow, box(0.38, 0.03, 0.03), 0, 2.06, 2.32, 0, 0, a); P(M.alu, cyl(0.04, 0.04, 0.16, 10), 0, 2.06, 2.25, X);
    for (const y of [1.2, 2.0, 2.8]) { P(M.dark, cyl(0.06, 0.06, 0.26, 12), -0.83, y, 2.2); P(M.dark, box(0.18, 0.1, 0.12), 0.8, y, 2.2); }
    // porch: grated steps, handrails, a hooded lamp, a control box and a suit-dust brush rack
    for (let i = 0; i < 3; i++) P(M.alu, box(2.1, 0.06, 0.42), 0, 0.5 - i * 0.18, 2.85 + i * 0.4); for (const s of [-1, 1]) { rod(M.yellow, F, [s * 1.1, 0.5, 2.5], [s * 1.1, 1.55, 2.5], 0.028); rod(M.yellow, F, [s * 1.1, 1.55, 2.5], [s * 1.1, 1.05, 3.8], 0.028); rod(M.yellow, F, [s * 1.1, 1.05, 3.8], [s * 1.1, 0, 3.8], 0.028); }
    P(M.dark, box(1.5, 0.1, 0.5), 0, 3.52, 2.25, 0.2); P(M.warm, box(1.2, 0.03, 0.1), 0, 3.45, 2.32); P(M.dark, box(0.3, 0.42, 0.14), 1.28, 2.1, 2.05); P(M.green, box(0.06, 0.06, 0.02), 1.28, 2.2, 2.13); P(M.port, box(0.2, 0.12, 0.02), 1.28, 2.05, 2.13);
    tube(M.pipe, F, [[2.0, 3.3, 1.2], [2.5, 2.6, 1.0], [2.6, 1.0, 0.9], [2.9, 0.12, 0.6], [4.2, 0.1, 0]], 0.07); P(M.shell, box(1.0, 0.7, 1.5), 0, 4.75, -0.8); P(M.alu, cyl(0.36, 0.36, 0.1, 24), 0, 5.13, -0.8);
    const sten = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.34), S({ map: canvasTex(512, 102, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(36,32,28,0.85)'; c.font = '600 50px "Noto Sans TC", system-ui'; c.textAlign = 'center'; c.fillText('氣閘 A  AIRLOCK', w / 2, 68); }), transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })); sten.position.set(0, 3.95, 1.99); sten.applyMatrix4(F); st.add(sten);
    const pl = new THREE.PointLight(0xffc890, 14, 9, 2); pl.position.set(0, 3.3, 3.0).applyMatrix4(F); st.add(pl); }
  colliders.push({ x: DOOR.x - 2.6, z: DOOR.z + 2.6, r: 3.3 });

  // ---------------- the relay mast ----------------
  const RX = 30, RZ = 8, HM = 46;
  { const F = T(RX, 0, RZ), wd = (y) => 1.5 - y * 0.018, c4 = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
    add(M.shell, box(5, 0.6, 5), F, 0, 0.3, 0); for (const [a, b] of c4) rod(M.alu, F, [a * wd(0), 0.5, b * wd(0)], [a * wd(HM), HM, b * wd(HM)], 0.1, 10);
    for (let y = 1; y < HM - 1; y += 3) for (let k = 0; k < 4; k++) { const [a, b] = c4[k], [c, d] = c4[(k + 1) % 4], w0 = wd(y), w1 = wd(y + 3); rod(M.alu, F, [a * w0, y, b * w0], [c * w0, y, d * w0], 0.04, 6); rod(M.alu, F, [a * w0, y, b * w0], [c * w1, y + 3, d * w1], 0.035, 6); }
    for (let k = 0; k < 4; k++) { const [a, b] = c4[k]; for (const h of [24, 42]) rod(M.dark, F, [a * wd(h), h, b * wd(h)], [a * (h * 0.36 + 2), 0.2, b * (h * 0.36 + 2)], 0.018, 5); }
    tube(M.rubber, F, [[0.5, 0.6, 1.3], [0.5, 15, 1.1], [0.45, 30, 0.8], [0.3, HM - 1, 0.5]], 0.07, 30); rod(M.dark, F, [0, 0.6, 1.55], [0, HM - 2, 0.75], 0.02, 5); rod(M.dark, F, [0.4, 0.6, 1.55], [0.4, HM - 2, 0.75], 0.02, 5); for (let y = 1; y < HM - 2; y += 0.45) rod(M.dark, F, [0, y, 1.55 - y * 0.018], [0.4, y, 1.55 - y * 0.018], 0.014, 4);
    for (const [x, z, h] of [[-3.6, -1.4, 2.0], [-3.6, 0.2, 1.7]]) { add(M.shell, box(1.1, h, 1.3), F, x, h / 2, z); for (let i = 0; i < 6; i++) add(M.dark, box(0.03, 0.04, 0.9), F, x + 0.56, 0.4 + i * 0.14, z); add(M.green, box(0.02, 0.05, 0.05), F, x + 0.57, h - 0.3, z); }
    // dish: spun aluminium on back ribs, a tripod and a feed horn, on an elevation yoke
    const D = T(RX, HM + 1.6, RZ, 0, 0.55, 0).multiply(T(0, 0, 0, 0.85, 0, 0)), pr = []; for (let i = 0; i <= 14; i++) { const r = i / 14 * 6; pr.push(new THREE.Vector2(r, r * r / 17)); }
    const dg = uvm(new THREE.LatheGeometry(pr, 56), 30, 6); M.dish = outpost(S({ color: 0xcfcbc2, roughness: 0.42, metalness: 0.35, side: THREE.DoubleSide }), { cell: [2.35, 1.5], dust: 0.45 }); add(M.dish, dg, D); add(M.alu, tor(6, 0.07, 80, 8), D, 0, 36 / 17, 0, Math.PI / 2);
    for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; for (let i = 0; i < 4; i++) { const r0 = 0.6 + i * 1.35, r1 = r0 + 1.35, y = (q) => q * q / 17 - 0.12 - 0.3 * (1 - q / 6); rod(M.dark, D, [Math.cos(a) * r0, y(r0), Math.sin(a) * r0], [Math.cos(a) * r1, y(r1), Math.sin(a) * r1], 0.05, 6); } }
    for (let k = 0; k < 3; k++) { const a = k * 2.094; rod(M.alu, D, [Math.cos(a) * 5.4, 1.7, Math.sin(a) * 5.4], [0, 4.6, 0], 0.045, 8); } add(M.dark, cyl(0.28, 0.42, 0.9, 20), D, 0, 4.4, 0); add(M.orange, cyl(0.3, 0.3, 0.2, 20), D, 0, 4.95, 0); add(M.dark, cyl(0.7, 0.9, 1.0, 24), D, 0, -0.55, 0); add(M.dark, box(1.6, 1.4, 1.6), T(RX, HM + 0.4, RZ)); }
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 10), new THREE.MeshBasicMaterial({ color: 0xff3020 })); beacon.position.set(RX, HM + 1.4, RZ - 1.2); st.add(beacon);
  colliders.push({ x: RX, z: RZ, r: 2.6 });

  // ---------------- solar field: cells under glass, on tracker posts, cabled together ----------------
  const cellT = canvasTex(512, 256, (g, w, h) => { const R = mulberry(5); g.fillStyle = '#6c7076'; g.fillRect(0, 0, w, h); for (let y = 0; y < 6; y++) for (let x = 0; x < 12; x++) { const v = 10 + R() * 10; g.fillStyle = `rgb(${v * 0.7},${v * 1.1},${v * 2.6})`; g.fillRect(x * w / 12 + 2, y * h / 6 + 2, w / 12 - 4, h / 6 - 4); g.fillStyle = 'rgba(170,176,184,0.35)'; for (let k = 1; k < 3; k++) g.fillRect(x * w / 12 + 2, y * h / 6 + k * h / 18, w / 12 - 4, 1); } });
  M.solar = S({ map: cellT, roughness: 0.14, metalness: 0.35 }); M.solar.onBeforeCompile = (sh) => { sh.uniforms.uRk = { value: rockBump() }; sh.vertexShader = 'varying vec3 vSP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vSP = transformed;'); sh.fragmentShader = 'varying vec3 vSP; uniform sampler2D uRk; float gsd;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n gsd = smoothstep(0.35, 0.85, texture2D(uRk, vSP.xz * 0.12).r + texture2D(uRk, vSP.xz * vec2(1.1, 0.25)).r * 0.35) * 0.7 + 0.1; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.21, 0.11), gsd);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.9, gsd);'); };
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const x = 52 + i * 10, z = 30 + j * 6, F = T(x, 2.05, z, 0.45, 0, 0); for (const s of [-1, 1]) { const pg = new THREE.PlaneGeometry(3.95, 3.3); pg.rotateX(-Math.PI / 2); add(M.solar, pg, F, s * 2.02, 0.05, 0); add(M.alu, box(4.02, 0.07, 3.4), F, s * 2.02, 0, 0); } rod(M.alu, F, [-4.1, -0.12, 0], [4.1, -0.12, 0], 0.08, 10); for (const s of [-1, 1]) rod(M.alu, F, [s * 2, -0.08, -1.5], [s * 2, -0.08, 1.5], 0.04, 6);
    for (const s of [-3, 0, 3]) colliders.push({ x: x + s, z, r: 0.9 }); for (const s of [-2.6, 2.6]) { rod(M.dark, null, [x + s, 0, z], [x + s, 1.9, z], 0.09, 12); add(M.shell, cyl(0.34, 0.4, 0.16, 16), null, x + s, 0.08, z); } add(M.dark, box(0.4, 0.5, 0.25), null, x + 2.6, 1.1, z + 0.18); if (i < 4) tube(M.rubber, null, [[x + 2.6, 0.85, z + 0.2], [x + 3.2, 0.08, z + 0.3], [x + 5.5, 0.05, z + 0.5], [x + 7.0, 0.07, z + 0.2], [x + 7.4, 0.8, z + 0.1]], 0.03, 20); }

  // ---------------- landing pad: sintered regolith pavers, scorched, with a raised rim ----------------
  // hexagonal blocks pressed and baked from the ground itself, joints packed with dust, burnt in the middle, the paint walked off
  const paint = canvasTex(1024, 1024, (g, w) => { const c = w / 2, m = w / 28; g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 0.26 * m; g.beginPath(); g.arc(c, c, 11.4 * m, 0, 7); g.stroke(); g.lineWidth = 0.14 * m; g.beginPath(); g.arc(c, c, 6.2 * m, 0, 7); g.stroke();
    for (let i = 0; i < 4; i++) { g.save(); g.translate(c, c); g.rotate(i * Math.PI / 2 + 0.6); g.fillRect(7.0 * m, -0.13 * m, 3.4 * m, 0.26 * m); g.restore(); } g.save(); g.translate(c, c); g.rotate(-0.55); g.textAlign = 'center'; g.font = `600 ${2.0 * m}px Michroma, sans-serif`; g.fillText('LYRA', 0, 9.6 * m); g.restore(); }, { srgb: false });
  { const pm = paver(S({ color: 0xffffff, roughness: 0.93 }), paint), top = new THREE.Mesh(new THREE.CircleGeometry(14, 72).rotateX(-Math.PI / 2), pm); top.position.set(PAD.x, 0.5, PAD.z); top.receiveShadow = true; st.add(top); add(M.shell, cyl(14, 14.5, 0.55, 72, true), null, PAD.x, 0.225, PAD.z); add(M.dark, tor(14, 0.09, 96, 8), null, PAD.x, 0.5, PAD.z, Math.PI / 2); }
  const padLights = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, x = PAD.x + Math.cos(a) * 13.6, z = PAD.z + Math.sin(a) * 13.6; add(M.dark, cyl(0.16, 0.2, 0.16, 16), null, x, 0.58, z); add(M.alu, tor(0.13, 0.02, 20, 6), null, x, 0.7, z, Math.PI / 2); const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8, 0, 6.3, 0, 1.57), new THREE.MeshBasicMaterial({ color: 0xffb060 })); b.position.set(x, 0.66, z); st.add(b); padLights.push(b); }

  // ---------------- the pressurised rover ----------------
  { const rx = PAD.x + 22, rz = PAD.z - 6, F = T(rx, 0, rz, 0, 0.7), X = Math.PI / 2, P = (m, g, ...a) => add(m, g, F, ...a);
    P(M.dark, box(5.2, 0.28, 1.7), 0, 1.02, 0); for (const s of [-1, 1]) P(M.alu, box(5.4, 0.12, 0.12), 0, 1.2, s * 0.95);
    P(M.shell, cyl(1.12, 1.12, 3.3, 36, true), -0.35, 2.2, 0, 0, 0, X); const nose = uvm(new THREE.SphereGeometry(1.12, 36, 18, 0, 6.283, 0, X), 7, 1.8); P(M.shell, nose, 1.3, 2.2, 0, 0, 0, -X); P(M.shell, nose, -2.0, 2.2, 0, 0, 0, X);
    for (const x of [-1.95, -0.9, 0.2, 1.25]) P(M.alu, tor(1.13, 0.045, 40, 8), x, 2.2, 0, 0, X); 
    for (const s of [-1, 0, 1]) { P(M.dark, cyl(0.46, 0.5, 0.12, 6), 2.02 - Math.abs(s) * 0.14, 2.5, s * 0.66, 0, 0, -X + 0.22); P(M.port, cyl(0.4, 0.4, 0.14, 6), 2.03 - Math.abs(s) * 0.14, 2.5, s * 0.66, 0, 0, -X + 0.22); }
    for (const s of [-1, 1]) { P(M.dark, box(0.9, 0.55, 0.06), 0.65, 2.55, s * 1.05, -s * 0.33); P(M.port, box(0.78, 0.43, 0.08), 0.65, 2.55, s * 1.05, -s * 0.33); P(M.orange, box(2.6, 0.12, 0.03), -0.6, 1.95, s * 1.12); P(M.shell, box(1.1, 0.5, 0.35), -1.2, 1.5, s * 1.05); P(M.warm, cyl(0.12, 0.12, 0.05, 18), 2.62, 1.45, s * 0.6, 0, 0, X); P(M.dark, tor(0.14, 0.03, 20, 8), 2.63, 1.45, s * 0.6, 0, X); }
    P(M.dark, box(0.3, 0.5, 1.9), 2.5, 1.35, 0); P(M.dark, cyl(0.62, 0.66, 0.2, 28), -3.15, 2.2, 0, 0, 0, X); P(M.yellow, tor(0.22, 0.02, 20, 6), -3.28, 2.2, 0, 0, X);
    P(M.alu, box(2.6, 0.05, 1.5), -0.6, 3.42, 0); for (const x of [-1.6, 0.4]) for (const z of [-0.6, 0.6]) rod(M.alu, F, [x, 3.2, z], [x, 3.42, z], 0.03); P(M.orange, box(0.8, 0.35, 0.55), -1.2, 3.62, 0.3); P(M.shell, box(0.6, 0.3, 0.9), -0.2, 3.6, -0.1); rod(M.alu, F, [-1.8, 3.4, -0.5], [-1.8, 5.2, -0.5], 0.02, 6); rod(M.dark, F, [0.8, 3.2, 0], [0.8, 3.9, 0], 0.045); P(M.dark, box(0.3, 0.2, 0.4), 0.85, 4.0, 0);
    // wire-mesh wheels with titanium chevrons on trailing arms
    const chev = box(0.03, 0.05, 0.24); for (const x of [-1.85, 0, 1.85]) for (const s of [-1, 1]) { const W = F.clone().multiply(T(x, 0.62, s * 1.38)); add(M.dark, cyl(0.58, 0.58, 0.48, 36, true), W, 0, 0, 0, X); for (const e of [-0.24, 0.24]) add(M.alu, tor(0.58, 0.03, 36, 8), W, 0, 0, e); add(M.alu, cyl(0.2, 0.2, 0.42, 20), W, 0, 0, 0, X); add(M.dark, cyl(0.55, 0.42, 0.12, 36), W, 0, 0, s * 0.05, s * X); add(M.dark, cyl(0.575, 0.575, 0.44, 36), W, 0, 0, -s * 0.03, X); for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; for (const e of [-1, 1]) add(M.alu, chev, W, Math.cos(a) * 0.6, Math.sin(a) * 0.6, e * 0.115, 0, 0, a, 0); if (k % 3 === 0) rod(M.alu, W, [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.12 * s], [Math.cos(a + 0.4) * 0.56, Math.sin(a + 0.4) * 0.56, 0.16 * s], 0.02, 5); } rod(M.dark, F, [x - 0.6, 1.05, s * 0.85], [x, 0.62, s * 1.12], 0.08, 10); rod(M.yellow, F, [x + 0.1, 1.25, s * 0.95], [x, 0.7, s * 1.08], 0.04, 8); }
    for (const x of [-1.6, 0, 1.6]) colliders.push({ x: rx + Math.cos(0.7) * x, z: rz - Math.sin(0.7) * x, r: 1.7 }); }

  // ---------------- things people leave about: crates, gas bottles, a sled, hoses and power lines; wheel tracks ----------------
  { const R = mulberry(404), crate = (x, z, ry, k = 1, m = M.shell) => { const F = T(x, groundH(x, z), z, 0, ry); add(m, box(1.2 * k, 0.7 * k, 0.8 * k), F, 0, 0.42 * k, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) add(M.dark, box(0.07, 0.74 * k, 0.07), F, a * 0.58 * k, 0.42 * k, b * 0.38 * k); add(M.dark, box(1.24 * k, 0.05, 0.84 * k), F, 0, 0.6 * k, 0); add(M.alu, box(0.24, 0.04, 0.03), F, 0, 0.45 * k, 0.42 * k); };
    crate(-20.5, 8.5, 0.4); crate(-21.4, 7.2, 1.2, 0.8, M.orange); crate(-20.2, 7.0, -0.2, 0.9); crate(16, 25.5, 0.6, 1.2); crate(14.6, 26.6, 0.2, 0.9, M.orange); crate(-31, 14.5, 0.9); crate(26, 4.4, 0.1, 0.9);
    colliders.push({ x: -20.7, z: 7.6, r: 1.5 }, { x: 15.4, z: 26, r: 1.4 }, { x: -31, z: 14.5, r: 0.8 });
    for (let i = 0; i < 4; i++) { const x = -22.6 - (i % 2) * 0.5, z = 9.6 + (i >> 1) * 0.5; add(M.pipe, new THREE.CapsuleGeometry(0.17, 1.0, 6, 16), null, x, 0.7, z); add(M.orange, cyl(0.175, 0.175, 0.12, 16), null, x, 1.0, z); add(M.dark, cyl(0.04, 0.04, 0.12, 8), null, x, 1.42, z); }
    const line = (pts, r, m) => tube(m, null, pts.flatMap((p, i) => (i === pts.length - 1 ? [p] : [0, 1, 2, 3].map((k) => { const n = pts[i + 1], t = k / 4, w = Math.hypot(n[0] - p[0], n[1] - p[1]) * 0.09 * (k ? 1 : 0) * (R() < 0.5 ? -1 : 1), L = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1; return [p[0] + (n[0] - p[0]) * t - (n[1] - p[1]) / L * w, p[1] + (n[1] - p[1]) * t + (n[0] - p[0]) / L * w]; }))).map(([x, z], i) => [x + (R() - 0.5) * 0.6, groundH(x, z) + (i % 3 === 1 ? 0.09 : 0.04), z + (R() - 0.5) * 0.6]), r, 90);
    line([[27, 10], [24, 14], [20, 16.5], [16, 18], [18, 20]], 0.045, M.rubber); line([[27.4, 9], [22, 11], [17, 13.6], [13, 13.5]], 0.035, M.orange); line([[52, 31], [44, 29], [38, 26], [34, 23]], 0.05, M.rubber); line([[-17.6, 13.6], [-22, 12], [-26, 4], [-25, -8], [-24, -14]], 0.045, M.rubber);
    // tracks: rover ruts pressed into the dust between pad, lock and field
    const tt = canvasTex(128, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.strokeStyle = 'rgba(30,12,4,0.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(18, y + 12); g.lineTo(64, y + 3); g.lineTo(110, y + 12); g.stroke(); g.strokeStyle = 'rgba(255,190,140,0.22)'; g.lineWidth = 3; g.beginPath(); g.moveTo(18, y + 17); g.lineTo(64, y + 8); g.lineTo(110, y + 17); g.stroke(); } const e = g.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(255,190,140,0)'); e.addColorStop(0.08, 'rgba(255,190,140,0.25)'); e.addColorStop(0.16, 'rgba(40,16,6,0.4)'); e.addColorStop(0.5, 'rgba(40,16,6,0.22)'); e.addColorStop(0.84, 'rgba(40,16,6,0.4)'); e.addColorStop(0.92, 'rgba(255,190,140,0.25)'); e.addColorStop(1, 'rgba(255,190,140,0)'); g.fillStyle = e; g.fillRect(0, 0, w, h); }, { repeat: true });
    const tm = S({ map: tt, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), tg = [];
    const rut = (pts, off) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z))), L = c.getLength(), n = Math.ceil(L / 0.6), p = [], uv = [], ix = [], a = new THREE.Vector3(), d = new THREE.Vector3(); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, a); c.getTangentAt(i / n, d); for (const e of [-0.27, 0.27]) { const x = a.x - d.z * (off + e), z = a.z + d.x * (off + e); p.push(x, groundH(x, z) + 0.025, z); uv.push(e > 0 ? 1 : 0, i / n * L / 1.2); } if (i < n) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); tg.push(g); };
    for (const o of [-1.38, 1.38]) { rut([[-24, 24.2], [-14, 30], [-2, 33], [12, 34.5], [30, 40], [46, 42], [66, 41], [96, 46]], o); rut([[-23, 23], [-24, 12], [-32, 0], [-40, -16], [-70, -60], [-130, -110], [-228, -190]], o); rut([[-25, 25], [-20, 22], [-13, 24], [4, 28], [12, 34]], o); }
    const tmesh = new THREE.Mesh(mergeGeometries(tg), tm); tmesh.receiveShadow = true; tmesh.renderOrder = 1; st.add(tmesh); }

  for (const [mat, l] of bag) { const m = new THREE.Mesh(mergeGeometries(l), mat); const flat = mat.isMeshBasicMaterial; m.castShadow = !flat; m.receiveShadow = !flat; st.add(m); }
  return { st, colliders, RX, RZ, beacon, padLights, berms };
}
