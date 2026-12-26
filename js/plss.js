// Beyond the Horizon · the life-support pack on his back: what the camera looks at for most of the game.
// A cloth-covered hard shell over the frame, oxygen bottles at the sides, a bolted service hatch, sublimator grilles below,
// retroreflective bands, a hazard placard, hoses round the waist. Origin: the hip joint; y up, -z behind him. Metres.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noiseTex } from './ground.js';
import { canvasTex } from './util.js';

let kit = null;
const BUMP = 'vec3 pbump(vec3 N, vec3 P, float h){ vec3 sx = dFdx(P), sy = dFdy(P); float hx = dFdx(h), hy = dFdy(h); vec3 r1 = cross(sy, N), r2 = cross(N, sx); float det = dot(sx, r1); vec3 g = sign(det) * (hx * r1 + hy * r2); return normalize(abs(det) * N - g); }';
function clothMat() {
  const m = new THREE.MeshStandardMaterial({ color: 0xc9c4ba, roughness: 0.92, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPN = { value: noiseTex() };
    sh.vertexShader = 'varying vec2 vPU;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPU = uv;');
    sh.fragmentShader = `varying vec2 vPU; uniform sampler2D uPN; float pH; ${BUMP}
      float ln(float a, float b){ return abs(a - b); }\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 q = vPU; float a = texture2D(uPN, q * 1.3).r, b = texture2D(uPN, q * 5.1 + 0.3).g, c = texture2D(uPN, q * 21.0).r;
          float d = min(min(ln(q.x, 0.205), ln(q.x, -0.205)), min(ln(q.y, 0.265), min(ln(q.y, -0.085), ln(q.y, -0.300)))); float seam = smoothstep(0.0032, 0.0012, d), st = step(0.5, fract((abs(q.x) > 0.2 ? q.y : q.x) * 160.0)) * smoothstep(0.0095, 0.0080, abs(d - 0.0085) + 0.0065);
          pH = -0.0034 * exp(-d / 0.0065) + (b - 0.5) * 0.0065 * (0.45 + exp(-d / 0.03)) + (a - 0.5) * 0.012 + 0.00022 * sin(q.x * 2600.0) * sin(q.y * 2600.0) * smoothstep(2.2, 0.8, length(vViewPosition));
          diffuseColor.rgb *= (0.80 + 0.30 * a) * (0.92 + 0.14 * c); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.030, 0.028, 0.026), seam * 0.85); diffuseColor.rgb *= 1.0 - 0.28 * st;
          float gr = smoothstep(0.05, -0.36, q.y + (a - 0.5) * 0.30) * 0.75 + smoothstep(0.52, 0.80, b * 0.6 + a * 0.4) * 0.50; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.115, 0.092, 0.068), clamp(gr, 0.0, 0.85) * 0.62); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = pbump(normal, -vViewPosition, pH);');
  };
  m.customProgramCacheKey = () => 'plsscloth'; return m;
}
function placard() {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#c9c5bb'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1d1f'; g.fillRect(14, 14, 484, 44); g.fillStyle = '#dcd8ce'; g.font = '600 30px "Michroma", system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText('EVA-9  LIFE SUPPORT', 28, 37);
    g.fillStyle = '#26272a'; g.font = '500 19px "Noto Sans TC", system-ui, sans-serif'; ['主氧 21 MPa　　副氧 41 MPa', '水冷迴路　先洩壓後開蓋', '星環太空衣　3385'].forEach((t, i) => g.fillText(t, 28, 88 + i * 30));
    for (let i = 0; i < 34; i++) { g.fillStyle = '#1c1d1f'; const b = (i * 7919) % 5 + 2; g.fillRect(28 + i * 8, 186, b, 44); }
    g.save(); g.translate(420, 150); g.fillStyle = '#d8a01c'; g.beginPath(); g.moveTo(0, -56); g.lineTo(62, 50); g.lineTo(-62, 50); g.closePath(); g.fill(); g.fillStyle = '#161616'; g.fillRect(-5, -22, 10, 40); g.fillRect(-5, 26, 10, 10); g.restore();
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${Math.random() < 0.6 ? '60,48,36' : '230,226,216'},${Math.random() * 0.28})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 16, 1 + Math.random() * 1.6); }
  });
}
function parts() {
  if (kit) return kit;
  const cloth = clothMat(), dark = new THREE.MeshStandardMaterial({ color: 0x232527, roughness: 0.62, metalness: 0.35 }), steel = new THREE.MeshStandardMaterial({ color: 0x9a9c9e, roughness: 0.42, metalness: 0.85 }), band = new THREE.MeshStandardMaterial({ color: 0xb9bcbf, roughness: 0.38, metalness: 0.55 }), rubber = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.85 }), hatch = new THREE.MeshStandardMaterial({ color: 0xa9a59b, roughness: 0.6, metalness: 0.12 }), label = new THREE.MeshStandardMaterial({ map: placard(), roughness: 0.6 }), led = new THREE.MeshStandardMaterial({ color: 0x0a1a10, emissive: 0x4dff9a, emissiveIntensity: 1.6 }), ledA = new THREE.MeshStandardMaterial({ color: 0x1a1206, emissive: 0xffa030, emissiveIntensity: 1.4 }), cap = new THREE.MeshStandardMaterial({ color: 0x8a3c16, roughness: 0.6 });
  const L = new Map(), add = (m, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const n = g.index ? g.toNonIndexed() : g; n.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); if (!L.has(m)) L.set(m, []); L.get(m).push(n); };
  const Y = 0.478, Z = -0.300;
  // shell: leans in toward the top, a slow swell across the back
  { const g = new RoundedBoxGeometry(0.55, 0.75, 0.245, 7, 0.058), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = Math.max(0, y / 0.375); x *= 1 - 0.09 * t * t; z = z * (1 - 0.10 * t * t); if (z < 0) z -= 0.022 * Math.max(0, 1 - (x / 0.28) ** 2) * Math.max(0, 1 - (y / 0.38) ** 2); p.setXYZ(i, x, y, z); } g.computeVertexNormals(); const uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + (Math.abs(p.getX(i)) > 0.25 ? p.getZ(i) : 0), p.getY(i)); add(cloth, g, 0, Y, Z); }
  { const g = new RoundedBoxGeometry(0.44, 0.13, 0.20, 5, 0.035), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getY(i) - 0.38); add(cloth, g, 0, Y - 0.405, Z + 0.012); }
  for (const s of [-1, 1]) {      // sublimator grilles, bottles with their valves, latches
    add(dark, new THREE.CylinderGeometry(0.046, 0.046, 0.018, 28), s * 0.11, Y - 0.405, Z - 0.094, Math.PI / 2); for (let k = -3; k <= 3; k++) add(steel, new THREE.BoxGeometry(Math.sqrt(Math.max(0, 0.042 ** 2 - (k * 0.0115) ** 2)) * 2, 0.0042, 0.006), s * 0.11, Y - 0.405 + k * 0.0115, Z - 0.105, 0.5);
    add(cloth, new THREE.CapsuleGeometry(0.050, 0.40, 8, 22), s * 0.287, Y - 0.03, Z + 0.012); add(cap, new THREE.CylinderGeometry(0.0515, 0.0515, 0.045, 24), s * 0.287, Y + 0.145, Z + 0.012); add(steel, new THREE.CylinderGeometry(0.018, 0.022, 0.05, 16), s * 0.287, Y + 0.245, Z + 0.012); add(dark, new THREE.CylinderGeometry(0.026, 0.026, 0.014, 12), s * 0.287, Y + 0.275, Z + 0.012);
    for (const y of [-0.16, 0.05]) add(dark, new THREE.TorusGeometry(0.0525, 0.006, 8, 28), s * 0.287, Y + y, Z + 0.012, Math.PI / 2);
    add(dark, new THREE.BoxGeometry(0.026, 0.065, 0.014), s * 0.168, Y + 0.085, Z - 0.156); add(steel, new THREE.BoxGeometry(0.014, 0.045, 0.012), s * 0.168, Y + 0.080, Z - 0.166);
  }
  add(hatch, new RoundedBoxGeometry(0.315, 0.285, 0.022, 4, 0.010), 0, Y + 0.085, Z - 0.146, -0.012); for (const x of [-0.142, 0, 0.142]) for (const y of [-0.128, 0.128]) add(steel, new THREE.CylinderGeometry(0.0062, 0.0062, 0.008, 6), x, Y + 0.085 + y, Z - 0.159, Math.PI / 2);
  { const g = new THREE.PlaneGeometry(0.20, 0.10); g.rotateY(Math.PI); add(label, g, 0, Y + 0.145, Z - 0.1586); } add(dark, new RoundedBoxGeometry(0.17, 0.055, 0.02, 3, 0.006), 0, Y + 0.025, Z - 0.158); for (let k = 0; k < 4; k++) add(steel, new THREE.CylinderGeometry(0.011, 0.012, 0.02, 14), -0.054 + k * 0.036, Y + 0.025, Z - 0.170, Math.PI / 2);
  for (const y of [0.262, -0.245]) add(band, new RoundedBoxGeometry(y > 0 ? 0.541 : 0.558, 0.030, y > 0 ? 0.262 : 0.268, 4, 0.052 * 0.28), 0, Y + y, Z - 0.004);
  add(dark, new RoundedBoxGeometry(0.115, 0.048, 0.028, 3, 0.006), 0.155, Y + 0.318, Z - 0.112); add(led, new THREE.BoxGeometry(0.012, 0.008, 0.004), 0.128, Y + 0.318, Z - 0.128); add(led, new THREE.BoxGeometry(0.012, 0.008, 0.004), 0.150, Y + 0.318, Z - 0.128); add(ledA, new THREE.BoxGeometry(0.012, 0.008, 0.004), 0.172, Y + 0.318, Z - 0.128);
  { const h = new THREE.TorusGeometry(0.062, 0.0085, 10, 24, Math.PI); add(dark, h, 0, Y + 0.362, Z - 0.02); }                                          // grab handle
  add(dark, new THREE.CylinderGeometry(0.009, 0.012, 0.03, 12), -0.18, Y + 0.375, Z + 0.02); add(rubber, new THREE.CylinderGeometry(0.0022, 0.0038, 0.24, 8), -0.18, Y + 0.50, Z + 0.02, -0.05);
  for (const s of [-1, 1]) {      // hoses: out of the pack, round the waist, into the chest
    const w = (y, dx = 0) => new THREE.Vector3(dx, y - 0.9425, 0), pts = [[0.215, 1.10, -0.215], [0.246, 1.135, -0.120], [0.272, 1.150, -0.030], [0.268, 1.160, 0.045], [0.240, 1.180, 0.112], [0.190, 1.205, 0.160], [0.128, 1.235, 0.190]].map(([x, y, z]) => w(y).add(new THREE.Vector3(s * x, 0, z)));
    const c = new THREE.CatmullRomCurve3(pts); add(rubber, new THREE.TubeGeometry(c, 44, 0.0135, 12), 0, 0, 0); for (let k = 1; k < 22; k++) { const t = k / 22, p = c.getPoint(t), d = c.getTangent(t), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d), g = new THREE.TorusGeometry(0.0138, 0.0021, 6, 14).applyQuaternion(q); add(rubber, g, p.x, p.y, p.z); }
    const e = pts[pts.length - 1]; add(steel, new THREE.CylinderGeometry(0.021, 0.024, 0.026, 18), e.x, e.y, e.z - 0.004, Math.PI / 2 - 0.25); add(s > 0 ? cap : dark, new THREE.CylinderGeometry(0.017, 0.017, 0.012, 18), e.x, e.y, e.z + 0.012, Math.PI / 2 - 0.25);
  }
  return (kit = [...L].map(([m, g]) => [mergeGeometries(g), m]));
}
export function lifeSupport() { const g = new THREE.Group(); for (const [geo, m] of parts()) { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); } return g; }
