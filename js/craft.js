// Beyond the Horizon · 夜隼號 MS-07: a lifting-body lander, built like something that has been through re-entry many times.
// Black silica tiles underneath, each its own tone with a pale gap; stitched thermal blankets above, stained by the airflow;
// grey carbon on the nose and leading edges; two regeneratively cooled engine bells with the plume starting inside them.
// Modelled in metres (nose at -z). Also here: the real shapes of three asteroids, for the rubble.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, GLSL_NOISE, mulberry } from './util.js';
import { rockBump, rockAlbedo, safeBump } from './rock.js';

// ---------------- skin ----------------
function skin(kind, o) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.7, metalness: 0, ...o });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uRk = { value: rockBump() };
    sh.vertexShader = 'varying vec3 vC, vCn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vC = position; vCn = normal;');
    sh.fragmentShader = `varying vec3 vC, vCn; uniform sampler2D uRk; float gR, gM; const float K = ${({ body: '0.0', metal: '1.0', carbon: '2.0' })[kind]};
      float ch(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec2 cuv(){ vec3 a = abs(vCn); return a.y > a.x && a.y > a.z * 0.8 ? vC.xz : (a.x > a.z ? vC.yz : vC.xy); }
      float under(){ return smoothstep(0.02, -0.04, vC.y + 0.16 + 0.05 * vC.z * 0.2 + min(0.0, vCn.y) * 0.6); }
      float hC(vec2 u){
        if (K > 1.5) return texture2D(uRk, u * 0.9).r * 0.4;
        if (K > 0.5) { vec2 f = abs(fract(u / vec2(0.9, 0.55)) - 0.5) * vec2(0.9, 0.55); float s = min(0.45 - f.x, 0.275 - f.y); return smoothstep(0.0, 0.012, s) + 0.5 * smoothstep(0.012, 0.007, length(vec2(s - 0.04, (fract(u.x / 0.09) - 0.5) * 0.09))); }
        float un = under();
        vec2 t = u / 0.155; t.x += floor(t.y) * 0.5; vec2 f = min(fract(t), 1.0 - fract(t)); float tile = smoothstep(0.0, 0.055, min(f.x, f.y)) + 0.12 * ch(floor(t));
        vec2 b = u / vec2(0.62, 0.48), g = min(fract(b), 1.0 - fract(b)) * vec2(0.62, 0.48); float q = pow(max(sin(fract(u.x / 0.062) * 3.1416) * sin(fract(u.y / 0.062) * 3.1416), 0.0), 0.5) * 0.28 + texture2D(uRk, u * 0.7).r * 0.5 + smoothstep(0.0, 0.016, min(g.x, g.y)) * 0.9;
        return mix(q, tile, un); }\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 u = cuv(); float pm = max(length(dFdx(vC)), length(dFdy(vC))), fT = smoothstep(0.060, 0.022, pm), fB = smoothstep(0.17, 0.06, pm); float n1 = texture2D(uRk, u * 0.13).r, n2 = texture2D(uRk, u * 0.61).r, fl = texture2D(uRk, vec2(u.x * 0.9, vC.z * 0.045)).r, fl2 = texture2D(uRk, vec2(u.x * 3.1, vC.z * 0.09)).r; gM = 0.0;
          if (K < 0.5) { float un = under();
            vec2 t = u / 0.155; t.x += floor(t.y) * 0.5; vec2 f = min(fract(t), 1.0 - fract(t)), id = floor(t); float gap = 1.0 - smoothstep(0.02, 0.05, min(f.x, f.y)), r1 = mix(0.45, ch(id), fT), r2 = ch(id + 9.0) * fT; gap *= fT;
            vec3 tile = mix(vec3(0.018), vec3(0.070, 0.066, 0.062), r1 * r1); tile = mix(tile, vec3(0.17, 0.155, 0.14), step(0.965, r2) * 0.8); tile = mix(tile, vec3(0.20, 0.19, 0.175), smoothstep(0.55, 0.75, fl * 0.7 + fl2 * 0.35) * 0.35); tile = mix(tile, vec3(0.115, 0.108, 0.10), gap * 0.75);
            vec2 b = u / vec2(0.62, 0.48), bi = floor(b), g = min(fract(b), 1.0 - fract(b)) * vec2(0.62, 0.48); float seam = 1.0 - smoothstep(0.004, 0.018, min(g.x, g.y)) * fB;
            vec3 bl = vec3(0.56, 0.55, 0.52) * (0.80 + 0.28 * mix(0.5, ch(bi), fB)); bl = mix(bl, vec3(0.30, 0.27, 0.235), smoothstep(0.38, 0.72, fl * 0.75 + fl2 * 0.35) * 0.62); bl = mix(bl, vec3(0.19, 0.15, 0.12), smoothstep(0.55, 0.85, n1 * 0.6 + n2 * 0.4 + smoothstep(2.6, 4.6, vC.z) * 0.3) * 0.55); bl = mix(bl, vec3(0.17, 0.16, 0.15), seam * 0.7);
            bl = mix(bl, vec3(0.045), smoothstep(-3.4, -4.1, vC.z + (n2 - 0.5) * 0.25));
            diffuseColor.rgb = mix(bl, tile, un); gR = mix(0.92, 0.42 + 0.35 * r1, un); }
          else if (K < 1.5) { diffuseColor.rgb *= 0.62 + 0.6 * n2; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.04, 0.035), smoothstep(0.45, 0.8, fl * 0.6 + n1 * 0.5) * 0.6); gR = roughness * (0.7 + 0.7 * n2); }
          else { diffuseColor.rgb *= 0.7 + 0.5 * n2; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.24, 0.19), smoothstep(0.5, 0.8, fl2) * 0.35); gR = 0.55 + 0.3 * n2; } }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gR, 0.08, 1.0);')
      .replace('#include <normal_fragment_maps>', `{ float q = hC(cuv()); vec3 dx = dFdx(vC), dy = dFdy(vC), px = dFdx(vViewPosition), py = dFdy(vViewPosition); float mpp = max(length(dx), length(dy)), sc = length(px) / max(length(dx), 1e-9); vec3 r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1), fd = smoothstep(0.030, 0.008, mpp);
          if (abs(dt) > 1e-20) { vec3 gr = sign(dt) * (dFdx(q) * r1 + dFdy(q) * r2) * 0.007 * sc * fd; vec3 nn = abs(dt) * normal + gr; if (dot(nn, nn) > 1e-30) normal = normalize(nn); } }`);
  };
  m.customProgramCacheKey = () => 'craft-' + kind; return m;
}

// ---------------- the ship ----------------
export function buildCraft() {
  const g = new THREE.Group(), b = new THREE.Group(); b.scale.setScalar(0.1); g.add(b);
  const M = { body: skin('body', { color: 0xffffff }), alu: skin('metal', { color: 0x8f9296, metalness: 0.85, roughness: 0.42 }), dark: skin('metal', { color: 0x33363a, metalness: 0.6, roughness: 0.55 }), rcc: skin('carbon', { color: 0x4a4a4c, clearcoat: 0.15 }), bell: skin('metal', { color: 0x7a6a5c, metalness: 0.9, roughness: 0.36, side: THREE.DoubleSide }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x050709, roughness: 0.04, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03 }), foil: skin('metal', { color: 0xb08038, metalness: 0.95, roughness: 0.3 }) };
  const bag = new Map(), add = (m, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, par = null) => { let q = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(q.attributes)) if (!/^(position|normal|uv)$/.test(k)) q.deleteAttribute(k); if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); q.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)); if (par) q.applyMatrix4(par); if (!bag.has(m)) bag.set(m, []); bag.get(m).push(q); };
  const X = Math.PI / 2, rb = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.02, h / 2.02, d / 2.02)), cyl = (a, c, h, n = 24, o = false) => new THREE.CylinderGeometry(a, c, h, n, 1, o);
  const grid = (rows, close = true) => { const n = rows[0].length, p = [], ix = []; rows.forEach((r) => r.forEach((v) => p.push(...v))); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, c = a + n; ix.push(a, a + 1, c, c, a + 1, c + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); if (close) { const nn = q.attributes.normal; for (let j = 0; j < rows.length; j++) { const a = j * n, c = a + n - 1, v = new THREE.Vector3(nn.getX(a) + nn.getX(c), nn.getY(a) + nn.getY(c), nn.getZ(a) + nn.getZ(c)).normalize(); nn.setXYZ(a, v.x, v.y, v.z); nn.setXYZ(c, v.x, v.y, v.z); } } return q; };
  // the hull: flat-bottomed cross-sections, blunt nose, broad stern
  const S = [[-5.0, 0.02, 0.02, 0.02, -0.12], [-4.97, 0.26, 0.17, 0.15, -0.12], [-4.85, 0.52, 0.32, 0.25, -0.1], [-4.55, 0.86, 0.52, 0.36, -0.07], [-4.0, 1.2, 0.74, 0.45, -0.03], [-3.2, 1.5, 0.98, 0.52, 0], [-2.2, 1.72, 1.2, 0.56, 0], [-0.8, 1.9, 1.3, 0.58, 0], [1.0, 2.02, 1.3, 0.6, 0], [2.6, 2.08, 1.24, 0.6, 0], [3.7, 2.02, 1.14, 0.58, 0], [4.2, 1.92, 1.05, 0.52, 0]];
  const sect = ([z, w, h, d, y], n = 72) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 6.28318, c = Math.cos(a), s = Math.sin(a), e = s < 0 ? 0.42 : 0.86; return [Math.sign(c) * Math.pow(Math.abs(c), s < 0 ? 0.36 : 0.8) * w, y + Math.sign(s) * Math.pow(Math.abs(s), e) * (s < 0 ? d : h), z]; });
  const lerpS = (z) => { let i = 0; while (i < S.length - 2 && S[i + 1][0] < z) i++; const k = (z - S[i][0]) / (S[i + 1][0] - S[i][0]); return S[i].map((v, j) => (j ? v + (S[i + 1][j] - v) * k : z)); };
  { const rows = []; for (const z of [-5, -4.97, -4.92, -4.85, -4.7, -4.55, -4.3]) rows.push(sect(lerpS(z))); for (let z = -4.0; z <= 4.21; z += 0.25) rows.push(sect(lerpS(Math.min(z, 4.2)))); rows.push(sect(lerpS(4.2))); add(M.body, grid(rows)); }
  const topY = (z, x = 0) => { const q = lerpS(z), c = Math.pow(Math.min(1, Math.abs(x) / q[1]), 1 / 0.8), s = Math.sqrt(Math.max(0, 1 - c * c)); return q[4] + Math.pow(s, 0.86) * q[2]; };
  // stern: base heat shield, plumbing, bells
  { const e = sect(lerpS(4.2)).map(([x, y]) => new THREE.Vector2(x * 0.985, y * 0.985)), sh = new THREE.Shape(e); add(M.dark, new THREE.ShapeGeometry(sh), 0, 0, 4.16); add(M.alu, new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }).scale(0.9, 0.86, 1), 0, 0.02, 4.13); }
  const bells = [[-0.92, 0.18, 0.56], [0.92, 0.18, 0.56]];
  const bellP = (k) => { const pr = []; for (let i = 0; i <= 18; i++) { const t = i / 18; pr.push(new THREE.Vector2(k * (0.30 + 0.70 * Math.pow(t, 0.62)), t * k * 2.05)); } return pr; };
  for (const [x, y, k] of bells) { add(M.bell, new THREE.LatheGeometry(bellP(k), 56), x, y, 4.28, X); add(M.dark, cyl(0.24, 0.34, 0.3), x, y, 4.24, X); for (let i = 0; i < 7; i++) { const t = 0.16 + i * 0.13, r = k * (0.30 + 0.70 * Math.pow(t, 0.62)); add(M.alu, new THREE.TorusGeometry(r + 0.012, 0.014, 6, 56), x, y, 4.28 + t * k * 2.05); } add(M.alu, new THREE.TorusGeometry(k + 0.005, 0.022, 8, 64), x, y, 4.28 + k * 2.05); add(M.bell, new THREE.TorusGeometry(k * 0.5, 0.04, 8, 40), x, y, 4.4);
    for (let i = 0; i < 5; i++) { const a = i * 1.256 + 0.4, c = new THREE.CatmullRomCurve3([new THREE.Vector3(x + Math.cos(a) * 0.62, y + Math.sin(a) * 0.5, 4.2), new THREE.Vector3(x + Math.cos(a) * 0.6, y + Math.sin(a) * 0.5, 4.42), new THREE.Vector3(x + Math.cos(a + 0.4) * 0.34, y + Math.sin(a + 0.4) * 0.34, 4.55)]); add(i % 2 ? M.alu : M.foil, new THREE.TubeGeometry(c, 12, 0.028 + (i % 3) * 0.01, 8), 0, 0, 0); }
    for (const s of [-1, 1]) add(M.alu, cyl(0.035, 0.035, 0.6, 10), x + s * 0.3, y + 0.34, 4.42, 0.9, 0, s * 0.5); }
  add(M.dark, cyl(0.16, 0.2, 0.24, 20), 0, 0.62, 4.28, X); add(M.bell, new THREE.LatheGeometry(bellP(0.17), 32), 0, 0.62, 4.36, X); for (const [x, y, w, h] of [[0, 0.12, 0.5, 0.42], [0, -0.26, 0.9, 0.2], [-1.62, 0.12, 0.28, 0.4], [1.62, 0.12, 0.28, 0.4]]) { add(M.foil, rb(w, h, 0.08), x, y, 4.22); for (const s of [-1, 1]) add(M.alu, rb(0.03, h * 0.9, 0.03), x + s * w * 0.32, y, 4.28); }
  // body flap, elevon gap
  add(M.body, rb(2.9, 0.12, 0.8, 0.05), 0, -0.5, 4.52, 0.12); for (const x of [-1.2, 0, 1.2]) add(M.alu, rb(0.16, 0.14, 0.34), x, -0.4, 4.2);
  // canted wings: true aerofoil sections, carbon on the leading edge, elevons behind a gap
  const foil = (ch, th, n = 26) => { const up = [], dn = []; for (let i = 0; i <= n; i++) { const t = 0.5 - 0.5 * Math.cos(Math.PI * i / n), y = 5 * th * (0.2969 * Math.sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4); up.push([t * ch, y * ch]); dn.push([t * ch, -y * ch * 0.6]); } return [...up.reverse(), ...dn.slice(1)]; };
  for (const s of [-1, 1]) {
    const st = [[1.75, -0.12, -0.6, 4.3, 0.085], [2.5, 0.12, 0.55, 3.35, 0.08], [3.6, 0.72, 2.0, 2.35, 0.075], [4.55, 1.38, 3.1, 1.55, 0.07], [4.72, 1.56, 3.42, 1.1, 0.05]], cut = 0.80;
    const part = (a, c, m, grow = 0) => { const rows = st.map(([x, y, z, ch, th]) => foil(ch, th).map(([u, v]) => { const t = Math.min(c, Math.max(a, u / ch)); const k = t === u / ch ? v : v * 0.0 + (t >= c ? foilY(ch, th, c, v) : foilY(ch, th, a, v)); return [s * x - s * Math.sin(0.55) * k * (1 + grow), y + Math.cos(0.55) * k * (1 + grow), z + t * ch]; })); if (s > 0) rows.forEach((r) => r.reverse()); add(m, grid(rows)); add(m, grid([rows[rows.length - 1], rows[rows.length - 1].map(() => { const r = rows[rows.length - 1]; const q = r.reduce((p, v) => [p[0] + v[0] / r.length, p[1] + v[1] / r.length, p[2] + v[2] / r.length], [0, 0, 0]); return q; })], false)); };
    const foilY = (ch, th, t, sign) => { const y = 5 * th * (0.2969 * Math.sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4) * ch; return sign >= 0 ? y : -y * 0.6; };
    part(0, cut, M.body); part(cut + 0.012, 1, M.body); part(0, 0.055, M.rcc, 0.10);
    // winglet hinge fairings and the reaction-control pod on the shoulder
    add(M.body, rb(0.42, 0.36, 1.5, 0.16), s * 1.5, 0.78, 3.4, 0, 0, -s * 0.55); for (let i = 0; i < 4; i++) { const q = new THREE.Matrix4().makeRotationZ(-s * 0.55).setPosition(s * 1.5, 0.78, 3.4); add(M.dark, cyl(0.075, 0.05, 0.07, 18, true), (i % 2 - 0.5) * 0.2, 0.17, 0.2 + (i >> 1) * 0.24, 0, 0, 0, q); } add(M.dark, cyl(0.07, 0.045, 0.08, 18, true), s * 1.62, 0.7, 4.16, X); add(M.dark, cyl(0.07, 0.045, 0.08, 18, true), s * 1.44, 0.86, 4.16, X);
  }
  // dorsal spine, hatch, antennas, grapple points
  for (let i = 0; i < 9; i++) { const z = -1.6 + i * 0.62; add(M.body, rb(0.34, 0.08, 0.56, 0.035), 0, topY(z) + 0.0, z); } add(M.dark, new THREE.TorusGeometry(0.42, 0.03, 8, 48), 0, topY(-2.05) + 0.02, -2.05, X + 0.09); add(M.alu, cyl(0.38, 0.4, 0.05, 40), 0, topY(-2.05), -2.05, 0.09); add(M.dark, rb(0.02, 0.26, 0.14, 0.008), 0.5, topY(0.8, 0.5) + 0.1, 0.8); add(M.dark, rb(0.02, 0.2, 0.12, 0.008), -0.5, topY(1.5, 0.5) + 0.08, 1.5);
  for (const s of [-1, 1]) for (const z of [-0.6, 1.4, 2.8]) add(M.alu, new THREE.TorusGeometry(0.07, 0.014, 6, 18, Math.PI), s * 1.15, topY(z, 1.15) - 0.01, z, 0, X, -s * 0.5);
  // cockpit: six panes in a dark frame, wrapped round the brow
  for (const [x, z, ry, w] of [[-0.24, -3.72, 0.10, 0.42], [0.24, -3.72, -0.10, 0.42], [-0.68, -3.55, 0.5, 0.40], [0.68, -3.55, -0.5, 0.40], [-1.0, -3.18, 1.0, 0.42], [1.0, -3.18, -1.0, 0.42]]) { const y = topY(z, x) + 0.0, q = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(1.02 - Math.abs(ry) * 0.38, ry, 0, 'YXZ')).setPosition(x, y, z); add(M.dark, rb(w + 0.09, 0.42, 0.07, 0.03), 0, 0, 0.0, 0, 0, 0, q); add(M.glass, rb(w, 0.33, 0.05, 0.025), 0, 0, -0.022, 0, 0, 0, q); }
  for (const [m, l] of bag) { const o = new THREE.Mesh(mergeGeometries(l), m); o.castShadow = o.receiveShadow = true; b.add(o); }
  // stencils
  const dec = canvasTex(1024, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(24,24,26,0.86)'; c.font = '700 150px system-ui, sans-serif'; c.fillText('MS-07', 40, 170); c.font = '700 92px "Noto Sans TC", system-ui'; c.fillText('夜隼', 560, 160); c.font = '600 34px system-ui'; c.fillText('NO STEP', 60, 300); c.fillText('RESCUE', 60, 360); c.fillRect(260, 278, 190, 6); c.fillStyle = 'rgba(170,40,24,0.85)'; c.fillRect(60, 400, 220, 14); const R = mulberry(3); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { c.globalAlpha = R() * 0.6; c.fillRect(R() * w, R() * h, 2 + R() * 14, 1 + R() * 2); } });
  const dm = new THREE.MeshStandardMaterial({ map: dec, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.85), dm); const a = 0.56; o.position.set(s * 3.1, 0.66, 3.0); o.rotation.set(-X, 0, 0); o.rotation.order = 'ZXY'; o.rotation.set(-X, s * 0, 0); o.applyQuaternion(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), s * a)); b.add(o); }
  // running lights, faint and small
  const lamp = (c, x, y, z, r = 0.035) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); o.position.set(x, y, z); b.add(o); return o; };
  const nav = [lamp(new THREE.Color(3, 0.15, 0.1), -4.74, 1.6, 4.0), lamp(new THREE.Color(0.1, 2.4, 0.7), 4.74, 1.6, 4.0)], strobe = lamp(new THREE.Color(5, 5, 5), 0, topY(3.6) + 0.1, 3.6, 0.03);

  // ---------------- the plume: hot throat inside the bell, a pale core with shock diamonds, thin violet gas that opens out ----------------
  const pm = () => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uK: { value: 0.6 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: `${GLSL_NOISE} varying vec2 vUv; varying vec3 vN, vV; uniform float uT, uK;
      void main(){ float t = 1.0 - vUv.y; float e = abs(dot(normalize(vN), normalize(vV))); float soft = pow(e, 1.8);
        float n = fbm3(vec3(vUv.x * 6.2832, t * 7.0 - uT * 14.0, uT * 2.0)); float len = mix(0.42, 1.0, uK);
        float x = t / len; float body = exp(-x * 4.2) * smoothstep(1.0, 0.55, x);
        float dia = pow(0.5 + 0.5 * cos(x * 34.0), 6.0) * exp(-x * 5.5);
        vec3 c = vec3(0.20, 0.30, 0.95) * body * (0.55 + 0.9 * n) + vec3(0.75, 0.85, 1.25) * dia * 0.9 + vec3(1.0, 0.95, 1.1) * exp(-x * 17.0) * 1.3;
        gl_FragColor = vec4(c * soft * (0.7 + 1.5 * uK), 1.0); }` });
    m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; m.toneMapped = false; return m; };
  const plumes = [], heat = [];
  for (const [x, y, k] of bells) {
    const m = pm(), L = 6.2; for (const [r0, r1, l] of [[0.74, 0.95, 1], [0.36, 0.24, 0.62]]) { const o = new THREE.Mesh(cyl(k * r0, k * r1, L * l, 40, true), m); o.rotation.x = -X; o.position.set(x, y, 4.28 + k * 1.5 + L * l / 2); o.renderOrder = 5; b.add(o); } plumes.push(m);
    const h = new THREE.Mesh(new THREE.CircleGeometry(k * 0.62, 36), new THREE.ShaderMaterial({ uniforms: { uK: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform float uK; void main(){ float r = length(vUv - 0.5) * 2.0; vec3 c = mix(vec3(2.6, 2.7, 3.2), vec3(0.45, 0.42, 1.0), smoothstep(0.1, 0.75, r)); c = mix(c, vec3(0.10, 0.035, 0.02), smoothstep(0.6, 1.0, r)); gl_FragColor = vec4(c * uK, 1.0); }', toneMapped: false })); h.position.set(x, y, 4.28 + k * 0.34); b.add(h); heat.push(h.material);
  }
  const burn = new THREE.PointLight(0xd8dcff, 0, 0, 2); burn.position.set(0, 0.03, 0.95); g.add(burn);
  return { g, nozzles: bells.map(([x, y, k]) => new THREE.Vector3(x * 0.1, y * 0.1, (4.28 + k * 2.05) * 0.1)), materials: M,
    update(t, thrust, unit = 1) { const f = 0.94 + 0.06 * Math.sin(t * 61) * Math.sin(t * 37); plumes.forEach((m) => { m.uniforms.uT.value = t; m.uniforms.uK.value = thrust * f; }); heat.forEach((m) => (m.uniforms.uK.value = 0.35 + 1.0 * thrust * f)); burn.intensity = (0.006 + 0.02 * thrust) * unit; strobe.visible = (t % 1.6) < 0.06; nav.forEach((n) => (n.visible = (t % 2.4) < 2.1)); } };
}

// ---------------- real asteroids (Eros, Itokawa, Bennu; NASA shape models, decimated) ----------------
let ast = null;
export async function loadAsteroids() {
  if (ast) return ast; const b = await (await fetch(new URL('../mdl/asteroids.bin', import.meta.url))).arrayBuffer(), n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n;
  return (ast = H.map((h) => { const v = new Int16Array(b, o + h.vo, h.v * 3), p = new Float32Array(v.length); for (let i = 0; i < v.length; i++) p[i] = v[i] / 30000; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(h.v * 2), 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(o + h.io, o + h.io + h.i * 2)), 1)); g.computeVertexNormals(); return g; }));
}
export const asteroidGeos = () => ast;
// regolith and bare rock in the body's own space (the same grain on a pebble and a mountain); hot: fractures still glowing
export function asteroidMat({ color = 0x9a8f86, hot = 0, tile = 1.3 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.96, bumpMap: rockBump(), bumpScale: 5 }), U = { uAlb: { value: rockAlbedo() }, uHot: { value: hot } }; m.userData.U = U;
  m.onBeforeCompile = (sh) => { safeBump(sh); Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vAp, vAn; varying float vAs;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAp = position; vAn = normal; vAs = 0.0;\n#ifdef USE_INSTANCING\n vAs = fract(float(gl_InstanceID) * 0.618);\n#endif');
    sh.fragmentShader = `varying vec3 vAp, vAn; varying float vAs; uniform sampler2D uAlb; uniform float uHot;
      vec3 aw(){ vec3 w = pow(abs(normalize(vAn)) + 1e-3, vec3(4.0)); return w / (w.x + w.y + w.z); }
      float ah(float k){ vec3 w = aw(), q = vAp * k + vAs * 7.0; return texture2D(bumpMap, q.zy).r * w.x + texture2D(bumpMap, q.xz).r * w.y + texture2D(bumpMap, q.xy).r * w.z; }
      vec3 ac(float k){ vec3 w = aw(), q = vAp * k + vAs * 7.0; return texture2D(uAlb, q.zy).rgb * w.x + texture2D(uAlb, q.xz).rgb * w.y + texture2D(uAlb, q.xy).rgb * w.z; }\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 a = ac(${(tile * 0.9).toFixed(2)}); float l = dot(a, vec3(0.333)); float h1 = ah(${tile.toFixed(2)}), h2 = ah(${(tile * 0.27).toFixed(2)}); diffuseColor.rgb *= mix(vec3(l), a, 0.45) * (0.45 + 0.9 * h2) * (0.6 + 0.6 * h1) * 1.5 * (0.75 + 0.5 * vAs); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (uHot > 0.0) { float q = abs(ah(${(tile * 0.42).toFixed(2)}) - 0.5), c = smoothstep(0.035, 0.0, q) * smoothstep(0.45, 0.62, ah(${(tile * 0.13).toFixed(2)})); totalEmissiveRadiance += (vec3(1.0, 0.20, 0.03) * c + vec3(1.0, 0.6, 0.2) * c * c * c) * uHot; }`);
    sh.fragmentShader = sh.fragmentShader.replace(/vec2 dHdxy_fwd\(\) \{[\s\S]*?\n\t*\}/, `vec2 dHdxy_fwd() { float h = ah(${tile.toFixed(2)}) + 0.4 * ah(${(tile * 4.1).toFixed(2)}) + 0.8 * ah(${(tile * 0.31).toFixed(2)}); return vec2(dFdx(h), dFdy(h)) * bumpScale; }`);
    // bumpMap is declared after our helpers: move them behind it
    const cut = sh.fragmentShader.indexOf('uniform sampler2D bumpMap;'); if (cut > 0) sh.fragmentShader = 'uniform sampler2D bumpMap;\n' + sh.fragmentShader.replace('uniform sampler2D bumpMap;', '');
  };
  m.customProgramCacheKey = () => 'asteroid' + tile; return m;
}
