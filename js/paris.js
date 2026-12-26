// Beyond the Horizon · real street fronts. Seven buildings and the street furniture come from the Amazon Lumberyard Bistro scene
// (CC BY 4.0), cut down by tools/paris.py and tools/paris.mjs. Here they are laid along the boulevard, bitten open by the same
// world-space damage as everything else, dirtied, and merged by material, so the whole street costs a few dozen draws.
import * as THREE from 'three';
import { mulberry } from './util.js';
import { ruinable, ruinDepth, ashy, inBite } from './ruin.js';
import { noiseTex } from './ground.js';
import { skins } from './merge.js';

const url = (f) => new URL('../' + f, import.meta.url).href;
const MAPS = ['con3', 'con2', 'det', 'doors', 'bl3', 'bl1', 'bs3', 'woodg', 'cg2', 'rmet', 'bl2', 'roll', 'shin', 'bs2', 'rail', 'prop', 'pave', 'leaf'], PLAIN = ['con1', 'wood', 'awn', 'room', 'curt'];
let K = null, wait = null;
export const haveParis = () => !!K, parisTex = () => K && K.tx;
export function loadParis() {
  return wait || (wait = (async () => {
    const tl = new THREE.TextureLoader(), tx = {}, get = (k, n) => tl.loadAsync(url(`tex/paris/${k}_${n ? 'n' : 'c'}.${k === 'rail' && !n ? 'png' : 'jpg'}`)).then((t) => { t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = k === 'prop' ? 4 : 8; if (!n) t.colorSpace = THREE.SRGBColorSpace; tx[k + (n ? '_n' : '')] = t; });
    const [b] = await Promise.all([fetch(url('mdl/paris.bin')).then((r) => { if (!r.ok) throw new Error('paris ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); }), ...MAPS.flatMap((k) => [get(k), get(k, 1)]), ...PLAIN.map((k) => get(k))]);
    const n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), base = 4 + n;
    const open = (p) => { const V = p.v, q = new Uint16Array(b, base + p.p, V * 3), nn = new Int8Array(b, base + p.n, V * 3), u = new Uint16Array(b, base + p.u, V * 2), P = new Float32Array(V * 3), U = new Float32Array(V * 2); for (let i = 0; i < V; i++) { for (let c = 0; c < 3; c++) P[i * 3 + c] = p.lo[c] + q[i * 3 + c] / 65535 * p.sc[c]; U[i * 2] = p.ul[0] + u[i * 2] / 65535 * p.us[0]; U[i * 2 + 1] = p.ul[1] + u[i * 2 + 1] / 65535 * p.us[1]; }
      const I = V < 65536 ? new Uint16Array(b, base + p.x, p.i) : new Uint32Array(b, base + p.x, p.i), o = { m: p.m, P, N: nn, U, I }; if (p.m === 'glass' || p.m === 'curt' || p.m === 'room') o.id = panes(P, I); return o; };
    for (const g of [H.b, H.p]) for (const k in g) g[k].parts = g[k].parts.map(open);
    K = { b: H.b, p: H.p, tx };
  })());
}
// one random number per pane (or curtain): which window is broken, which still has a light behind it
function panes(P, I) {
  const n = P.length / 3, up = new Int32Array(n).map((_, i) => i), f = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, at = new Map();
  for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 50)},${Math.round(P[i * 3 + 1] * 50)},${Math.round(P[i * 3 + 2] * 50)}`; if (at.has(k)) up[f(i)] = f(at.get(k)); else at.set(k, i); }
  for (let i = 0; i < I.length; i += 3) { up[f(I[i])] = f(I[i + 1]); up[f(I[i + 1])] = f(I[i + 2]); } const o = new Int32Array(n); for (let i = 0; i < n; i++) o[i] = f(i); return o;
}

// ---------- weather: runs under every ledge, splashed dirt at the foot, tone that never repeats ----------
function worn(mat, { dirt = 1, streak = 1 } = {}) {
  const prev = mat.onBeforeCompile, pk = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    prev && prev.call(mat, sh, r); sh.uniforms.uWN = { value: noiseTex() };
    sh.vertexShader = 'varying vec3 vWW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vWW; uniform sampler2D uWN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 wp = vec2(vWW.x + vWW.z * 0.93, vWW.y); float a = texture2D(uWN, wp * vec2(0.23, 0.012)).r, b = texture2D(uWN, wp * 0.031 + 0.4).g, c = texture2D(uWN, wp * 0.21).r;
        float run = smoothstep(0.42, 0.78, a * 0.62 + c * 0.38); diffuseColor.rgb *= mix(1.0, 0.60, run * 0.62 * ${streak.toFixed(2)}); diffuseColor.rgb *= 0.84 + 0.36 * b;
        float foot = (1.0 - smoothstep(0.1, 2.4, vWW.y + (c - 0.5) * 1.6)) * ${dirt.toFixed(2)}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.072, 0.060) * (0.7 + 0.6 * c), foot * 0.62); }`);
  };
  mat.customProgramCacheKey = () => 'worn' + dirt + streak + pk; return mat;
}
// what is left of the glass: angular pieces hanging in the frame
const VOR = 'vec2 gh(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); } float shard(vec2 x){ vec2 n = floor(x), f = fract(x); float md = 8.0, h = 0.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), o = gh(n + g), r = g + o - f; float d = dot(r, r); if (d < md) { md = d; h = gh(n + g + 7.7).x; } } return h; }';
function glassMat() {
  const m = new THREE.MeshStandardMaterial({ color: 0x0b0e10, roughness: 0.05, metalness: 0, envMapIntensity: 1.25, transparent: true, depthWrite: false, vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vGW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vGW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `varying vec3 vGW; ${VOR}\n` + sh.fragmentShader.replace('#include <color_fragment>', `float gr = vColor.r; vec2 gq = vec2(vGW.x + vGW.z, vGW.y); if (gr < 0.46 && shard(gq * 2.7 + gr * 61.0) > 0.10 + gr * 0.42) discard;`)
      .replace('#include <opaque_fragment>', 'float gf = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)) * (gl_FrontFacing ? 1.0 : -1.0), 0.0, 1.0), 4.0); gl_FragColor = vec4(outgoingLight, 0.42 + 0.5 * gf);');
  };
  m.customProgramCacheKey = () => 'pglass'; return m;
}
function litMat(map, base, warm) {      // a curtain, or the picture of a room behind the pane; now and then somebody left the light on
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.95, vertexColors: true, side: THREE.DoubleSide, color: base });
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', 'float lr = vColor.g; diffuseColor.rgb *= 0.55;').replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.62, 0.30) * ${warm.toFixed(2)} * step(0.86, lr);`); };
  m.customProgramCacheKey = () => 'plit' + warm; return m;
}

export function createParis(root, { cols, blocks, bodies, seed = 5 } = {}) {
  const T = K.tx, R = mulberry(seed), std = (o) => { const { gain, ...q } = o; return new THREE.MeshStandardMaterial({ vertexColors: true, ...q }); }, tex = (k, o = {}) => std({ map: T[k], normalMap: T[k + '_n'] || null, roughness: 0.9, envMapIntensity: 1.35, ...o, color: new THREE.Color(o.color ?? 0xffffff).multiplyScalar(o.gain ?? 1.32) }); 
  const stone = (m, k = 0.3) => ashy(ruinable(worn(m), { inside: true }), k), M = {
    con3: stone(tex('con3')), con2: stone(tex('con2')), con1: stone(tex('con1')), cg2: stone(tex('cg2')), bl3: stone(tex('bl3')), bl1: stone(tex('bl1')), bl2: stone(tex('bl2')), bs3: stone(tex('bs3', { gain: 1.6 })), bs2: stone(tex('bs2', { gain: 2.6 })), det: stone(tex('det', { roughness: 0.8 })),
    shin: ashy(ruinable(tex('shin', { roughness: 0.8 }), { inside: true }), 0.75), rmet: ashy(ruinable(tex('rmet', { roughness: 0.55, metalness: 0.35 }), { inside: true }), 0.7),
    doors: ruinable(worn(tex('doors', { roughness: 0.6 }), { streak: 0.5 })), woodg: ruinable(worn(tex('woodg', { roughness: 0.75 }), { dirt: 0.4 })), wood: ruinable(worn(tex('wood', { roughness: 0.75, color: 0x9a8a7a }), { dirt: 0.5 })), roll: ruinable(worn(tex('roll', { roughness: 0.55, metalness: 0.4, color: 0xb0b4b8 }))),
    iron: ruinable(std({ color: 0x25272a, roughness: 0.55, metalness: 0.55 }), { keep: 0.2 }), bronze: ruinable(std({ color: 0x4a3a28, roughness: 0.5, metalness: 0.7 }), { keep: 0.2 }), frame: ruinable(worn(std({ color: 0xa59d8e, roughness: 0.75 }), { dirt: 0.5 }), { keep: 0.1 }),
    awn: ashy(ruinable(worn(tex('awn', { roughness: 0.95, side: THREE.DoubleSide }), { dirt: 0 })), 0.6), rail: ruinable(std({ map: T.rail, normalMap: T.rail_n, color: 0x9a9da2, roughness: 0.6, metalness: 0.4, alphaTest: 0.42, side: THREE.DoubleSide })),
    glass: ruinable(glassMat(), { keep: -0.3 }), curt: ruinable(litMat(T.curt, 0x9a948a, 2.6)), room: ruinable(litMat(T.room, 0xffffff, 3.2)), prop: ashy(tex('prop', { roughness: 0.7, metalness: 0.08 }), 0.5), bulb: new THREE.MeshStandardMaterial({ color: 0xffe2b8, emissive: 0xffc27a, emissiveIntensity: 0 }), bulbOn: new THREE.MeshStandardMaterial({ color: 0xffe2b8, emissive: 0xffc07a, emissiveIntensity: 9 }),
  };
  const METAL = { iron: [1, 1, 1], bronze: [1.9, 1.35, 0.85] }, NOSH = new Set(['glass', 'curt', 'room', 'rail', 'bulb', 'bulbOn']), bins = new Map(), v = new THREE.Vector3(), n3 = new THREE.Vector3(), nm = new THREE.Matrix3();
  const put = (parts, mx, tint, seg, swap) => { const flip = mx.determinant() < 0; nm.getNormalMatrix(mx); const r0 = R() * 997;
    for (const p of parts) { let key = (swap && swap[p.m]) || p.m; if (key === 'bronze') { key = 'iron'; } if (key === 'con1') key = 'con2'; const bk = key + '|' + seg; let b = bins.get(bk); if (!b) bins.set(bk, (b = { m: key, seg, l: [], v: 0, i: 0 })); b.l.push([p, mx.clone(), nm.clone(), tint, flip, r0]); b.v += p.P.length / 3; b.i += p.I.length; } };
  const segOf = (x) => Math.max(0, Math.min(2, Math.floor((x + 30) / 63)));
  const h01 = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

  // a building between x0 and x1 whose front stands on zFace; side 'N' looks toward +z, 'S' toward -z
  function house(name, { x0, x1, zFace, side = 'N', mirror = false, tint = [1, 1, 1], depth = 19, body = 'bl3', eave = 0.8, swap = null, hk = 1 }) {
    const B = K.b[name], s = (x1 - x0) / B.w, sg = side === 'N' ? 1 : -1, fwd = (side === 'N') !== mirror, sy = s * hk, H = B.h * sy;
    const mx = new THREE.Matrix4().set(fwd ? s : -s, 0, 0, fwd ? x0 : x1, 0, sy, 0, 0.0, 0, 0, sg * s, zFace, 0, 0, 0, 1);
    put(B.parts, mx, tint, segOf((x0 + x1) / 2), swap);
    const top = H * eave, lv = [0.17, ...B.rows.filter((r) => r[0] > 3.6).map((r) => Math.min(top - 0.5, (r[0] - 0.55) * sy))].filter((y, i, a) => y < top - 0.4 && (!i || y - a[i - 1] > 1.6));
    blocks.push({ x0, x1, zFace, depth, side, floors: Math.max(1, Math.floor((top - 0.3) / 3.6)), from: 0.17, levels: lv, top });
    bodies.push({ x0, x1, zFace, depth, side, top, mat: M[body], tint }); if (cols) cols(x0, 0, Math.min(zFace, zFace - sg * depth), x1, H, Math.max(zFace, zFace - sg * depth));
    // rooftops: stacks, pipes, aerials, for a skyline with something on it
    const roofY = H * (B.h > 20 ? 0.9 : 0.93); for (let i = 0; i < 3; i++) { const k = ['stack', 'stack2', 'stack3', 'aerial', 'aerial2'][Math.floor(R() * 5)], x = x0 + (x1 - x0) * (0.14 + 0.36 * i + R() * 0.06), z = zFace - sg * (2.6 + R() * 3); if (!inBite({ x, y: roofY + 1, z }, 2)) prop(k, x, roofY - 0.8, z, { yaw: R() * 6.28, s: 1.1 }); }
    return { H, s };
  }
  const e = new THREE.Euler(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3();
  function prop(name, x, y, z, { yaw = 0, rx = 0, rz = 0, s = 1, tint = null, lit = false } = {}) {
    const P = K.p[name]; if (!P) return; q.setFromEuler(e.set(rx, yaw, rz, 'YXZ')); const mx = new THREE.Matrix4().compose(p3.set(x, y, z), q, s3.setScalar(s)); const c = tint || (() => { const k = 0.72 + R() * 0.4; return [k, k, k]; })(); put(P.parts, mx, c, segOf(x), lit ? { bulb: 'bulbOn' } : null); return P;
  }
  // one dressed stone from the kerb strips of the atlas, laid by centre, size and turn
  const STRIP = [[0.10, 0.085, 0.52, 0.125], [0.09, 0.335, 0.62, 0.125], [0.09, 0.585, 0.50, 0.12], [0.11, 0.825, 0.34, 0.12]];
  function block(x, y, z, sx, sy, sz, { yaw = 0, rx = 0, rz = 0, tint = null } = {}) {
    const S = STRIP[(R() * 4) | 0], g = new THREE.BoxGeometry(sx, sy, sz, 2, 1, 1), p = g.attributes.position, uv = g.attributes.uv, nn = g.attributes.normal, n = p.count, U = new Float32Array(n * 2), N = new Int8Array(n * 3), P = new Float32Array(p.array);
    for (let i = 0; i < n; i++) { const a = p.getX(i) / sx + 0.5, up = Math.abs(nn.getY(i)) > 0.5, end = Math.abs(nn.getX(i)) > 0.5, b = up ? p.getZ(i) / sz + 0.5 : p.getY(i) / sy + 0.5; const u = S[0] + S[2] * (end ? b * 0.2 : a), w = S[1] + S[3] * (end ? p.getZ(i) / sz + 0.5 : b); U[i * 2] = 0.5 + u * 0.25; U[i * 2 + 1] = 2 / 3 + w / 3; N[i * 3] = nn.getX(i) * 127; N[i * 3 + 1] = nn.getY(i) * 127; N[i * 3 + 2] = nn.getZ(i) * 127;
      P[i * 3 + 1] += (R() - 0.5) * 0.012; P[i * 3 + 2] += (R() - 0.5) * 0.012; }
    const k = 0.95 + R() * 0.5; put([{ m: 'prop', P, N, U, I: g.index.array }], new THREE.Matrix4().compose(p3.set(x, y, z), q.setFromEuler(e.set(rx, yaw, rz, 'YXZ')), s3.setScalar(1)), tint || [k, k * 0.98, k * 0.95], segOf(x)); g.dispose();
  }
  // a flat piece of the atlas lying on the road (manhole covers)
  function flat(x, y, z, s, cell, yaw = 0, tint = [1, 1, 1], crop = [0, 0, 1, 1]) {
    const cx = (cell % 4) * 0.25, cy = Math.floor(cell / 4) / 3, a = crop, P = new Float32Array([-s, 0, -s, s, 0, -s, s, 0, s, -s, 0, s]), N = new Int8Array([0, 127, 0, 0, 127, 0, 0, 127, 0, 0, 127, 0]), U = new Float32Array([a[0], a[1], a[2], a[1], a[2], a[3], a[0], a[3]].map((v, i) => (i % 2 ? cy + v / 3 : cx + v * 0.25)));
    put([{ m: 'prop', P, N, U, I: new Uint16Array([0, 2, 1, 0, 3, 2]) }], new THREE.Matrix4().compose(p3.set(x, y, z), q.setFromEuler(e.set(0, yaw, 0)), s3.setScalar(1)), tint, segOf(x));
  }
  function finish() {
    const cut = ruinDepth(), out = [], cast = [];
    for (const b of bins.values()) {
      const P = new Float32Array(b.v * 3), N = new Int8Array(b.v * 3), U = new Float32Array(b.v * 2), C = new Uint8Array(b.v * 3), I = b.v < 65536 ? new Uint16Array(b.i) : new Uint32Array(b.i); let vo = 0, io = 0;
      for (const [p, mx, nmx, tint, flip, r0] of b.l) {
        const n = p.P.length / 3; for (let i = 0; i < n; i++) { const j = vo + i; v.fromArray(p.P, i * 3).applyMatrix4(mx); P[j * 3] = v.x; P[j * 3 + 1] = v.y; P[j * 3 + 2] = v.z; n3.set(p.N[i * 3], p.N[i * 3 + 1], p.N[i * 3 + 2]).applyMatrix3(nmx).normalize(); N[j * 3] = n3.x * 127; N[j * 3 + 1] = n3.y * 127; N[j * 3 + 2] = n3.z * 127; U[j * 2] = p.U[i * 2]; U[j * 2 + 1] = p.U[i * 2 + 1];
          if (p.id) { C[j * 3] = h01(p.id[i], r0) * 255; C[j * 3 + 1] = h01(p.id[i], r0 + 3.7) * 255; C[j * 3 + 2] = 255; } else { C[j * 3] = Math.min(255, tint[0] * 255); C[j * 3 + 1] = Math.min(255, tint[1] * 255); C[j * 3 + 2] = Math.min(255, tint[2] * 255); } }
        const L = p.I.length; for (let i = 0; i < L; i += 3) { I[io + i] = p.I[i] + vo; I[io + i + 1] = p.I[i + (flip ? 2 : 1)] + vo; I[io + i + 2] = p.I[i + (flip ? 1 : 2)] + vo; } vo += n; io += L;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); g.setIndex(new THREE.BufferAttribute(I, 1));
      const m = new THREE.Mesh(g, M[b.m]); m.receiveShadow = true; if (b.m !== 'prop') m.customDepthMaterial = cut; if (b.m === 'glass') m.renderOrder = 2; root.add(m); out.push(m); if (!NOSH.has(b.m)) (cast[b.seg] = cast[b.seg] || []).push(m);
    }
    for (const l of cast) if (l) skins(root, l);
    bins.clear(); return out;
  }
  return { house, prop, block, flat, finish, M, T, sizes: K.b };
}
