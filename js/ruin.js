// Beyond the Horizon · the ruined city kit: facades torn open to their floors, rubble, wrecks, charred trees and the
// pieces the Wanderer's tide is already lifting off the rooftops.
// Damage is one world-space function (ruinCut) shared by every wall, window, slab and cornice, so a bite taken out of a
// building goes cleanly through all of them and the rooms behind are what you see.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry } from './util.js';
import { noiseTex } from './ground.js';
import { safeBump, rockGeo, rockMat, rockAlbedo, rockBump } from './rock.js';

// ---------- the bites: x, y, z, radius. Positive radius: everything above is gone too. Negative: a hole in the wall. ----------
export const BITES = [
  [22, 24, -21, 9], [34, 25, -20, 7], [59, 23, -21, 6], [89, 29, -21, 13], [68, 14, -18, -5.5], [106, 21, -20, 9], [141, 25, -20, 11], [120, 14, -18, -4.5],
  [14, 22, 21, 9], [59, 24, 22, 11], [32, 22, 21, 6], [75, 13, 18, -5.5], [91, 19, 23, 9], [112, 19, 21, 10], [139, 21, 21, 11], [152, 14, 18, -5],
];
const N = BITES.length;
export const RUIN_GLSL = `
  uniform vec4 uBite[${N}];
  float rh(vec3 p){ p = fract(p * 0.3183 + vec3(0.11, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float ruinCut(vec3 p0, float keep){
    // walls come apart along their courses: judge whole blocks, laid in running bond, not a smooth outline
    vec3 c = vec3(0.64, 0.36, 0.64); float row = floor(p0.y / c.y + 0.21); float sh = mod(row, 2.0) * 0.5;
    vec3 id = vec3(floor(p0.x / c.x + 0.13 + sh), row, floor(p0.z / c.z + 0.37 + sh)), p = mix(p0, (id + 0.5 - vec3(0.13 + sh, 0.21, 0.37 + sh)) * c, 0.92);
    float m = 1e3;
    for (int i = 0; i < ${N}; i++) { vec4 b = uBite[i]; vec3 q = p - b.xyz; if (b.w > 0.0) q.y = min(q.y, 0.0) * 0.8; m = min(m, length(q) - abs(b.w)); }
    if (m > 6.0) return m;
    float n = sin(p.x * 0.7 + p.y * 0.38) * 0.9 + sin(p.z * 0.9 - p.y * 0.5 + 1.7) * 0.8 + sin((p.x + p.z) * 1.7 + p.y * 0.9) * 0.5;
    n += (rh(id) - 0.5) * 1.1 + (rh(floor(p0 / 0.09)) - 0.5) * 0.10;
    return m + n + keep;
  }`;
const uBite = { value: BITES.map((b) => new THREE.Vector4(...b)) };
// the same test, roughly, for things placed from script (a fire can't burn in a window that is gone)
export const inBite = (p, pad = 1) => BITES.some(([x, y, z, r]) => Math.hypot(p.x - x, r > 0 ? Math.min(0, p.y - y) * 0.8 : p.y - y, p.z - z) < Math.abs(r) + pad);
// add the cut to a material (after whatever patch it already has). keep: how much further into the bite this part survives.
export function ruinable(mat, { keep = 0, inside = null, soot = 1, band = 0 } = {}) {
  const prev = mat.onBeforeCompile, pk = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    prev && prev.call(mat, sh, r); sh.uniforms.uBite = uBite;
    sh.vertexShader = 'varying vec3 vRW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 rwp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        rwp = instanceMatrix * rwp;
      #endif
      vRW = (modelMatrix * rwp).xyz;`);
    sh.fragmentShader = `varying vec3 vRW; ${RUIN_GLSL}\n` + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float rk = ruinCut(vRW, ${keep.toFixed(2)}); if (rk < 0.0 ${band ? `|| rk > ${band.toFixed(2)}` : ''}) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float rso = (1.0 - smoothstep(0.0, 3.6, rk)) * ${soot.toFixed(2)};
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.24, 0.22, 0.21), rso * 0.85);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.32, 0.30), (1.0 - smoothstep(0.0, 0.28, rk)) * 0.75);   // the fresh broken edge
        ${inside ? 'if (!gl_FrontFacing) { float fl = fract((vRW.y - 5.2) / 3.6); diffuseColor.rgb = mix(vec3(0.34, 0.31, 0.28), vec3(0.16, 0.14, 0.12), fl) * (0.7 + 0.6 * rh(floor(vRW / vec3(4.0, 3.6, 4.0)))); }' : ''}`);
  };
  mat.customProgramCacheKey = () => 'ruin' + keep + band + !!inside + soot + pk;
  if (inside) mat.side = THREE.DoubleSide;
  return mat;
}
// ---------- rooms behind the glass: the box is traced per pixel, so it has true parallax without any geometry ----------
export function roomy(mat, { w = 1, h = 1, depth = 4, shop = false, broken = false } = {}) {
  const prev = mat.onBeforeCompile, pk = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    prev && prev.call(mat, sh, r);
    sh.vertexShader = 'varying vec3 vRP, vRE; varying vec2 vRS, vRU; varying float vRI;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec3 rax = normalize(instanceMatrix[0].xyz), ray2 = normalize(instanceMatrix[1].xyz), raz = normalize(instanceMatrix[2].xyz), rce = cameraPosition - instanceMatrix[3].xyz;
      vRS = vec2(${w.toFixed(2)} * length(instanceMatrix[0].xyz), ${h.toFixed(2)} * length(instanceMatrix[1].xyz)); vRU = uv;
      vRP = vec3((uv - 0.5) * vRS, 0.0); vRE = vec3(dot(rce, rax), dot(rce, ray2), dot(rce, raz)); vRI = dot(instanceMatrix[3].xyz, vec3(1.7, 3.1, 0.7));`);
    sh.fragmentShader = `varying vec3 vRP, vRE; varying vec2 vRS, vRU; varying float vRI;
      float qh(vec3 p){ p = fract(p * 0.3183 + vec3(0.11, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      vec3 room(out float lit){
        float id = floor(vRI * 3.0), s1 = qh(vec3(id, 1.0, 2.0)), s2 = qh(vec3(id, 5.0, 3.0));
        vec3 d = normalize(vRP - vRE), b = vec3(vRS * vec2(${shop ? '0.5, 0.5' : '1.1, 0.72'}), ${depth.toFixed(1)}); d += vec3(1e-4);
        vec3 t3 = vec3((sign(d.x) * b.x - vRP.x) / d.x, (sign(d.y) * b.y - vRP.y) / d.y, -b.z / min(d.z, -1e-3));
        float t = min(min(t3.x, t3.y), t3.z); vec3 h = vRP + d * t; float zf = -h.z / b.z;
        vec3 wall = mix(vec3(0.42, 0.38, 0.32), vec3(0.30, 0.36, 0.38), s1), c = wall;
        if (t == t3.y) c = d.y < 0.0 ? vec3(0.20, 0.15, 0.11) * (0.7 + 0.5 * qh(floor(h * vec3(5.0, 1.0, 1.2)))) : vec3(0.5);
        ${shop ? `
        // shelving along the back and the sides, stripped or still stocked
        vec2 sp = t == t3.z ? h.xy : h.zy; if (t != t3.y) { float sy = (sp.y + b.y) / 0.52, fy = fract(sy); float dk = step(0.10, fy); vec3 cell = vec3(floor(sp.x / 0.17), floor(sy), id); float g = qh(cell); float tall = 0.25 + 0.6 * qh(cell + 3.0);
          vec3 goods = mix(vec3(0.42, 0.20, 0.13), vec3(0.18, 0.28, 0.36), qh(cell + 9.0)) * (0.5 + 0.7 * g); c = dk < 0.5 ? vec3(0.40, 0.36, 0.30) : (g > 0.45 && fy < tall && floor(sy) < 6.0 ? goods * (0.7 + 0.3 * step(0.08, fract(sp.x / 0.17))) : c * 0.35); }
        // a counter standing in the middle of the floor
        { float tz = (-1.5 - vRP.z) / d.z; vec3 q = vRP + d * tz; float cx = (s2 - 0.5) * 1.2; if (tz > 0.0 && tz < t && abs(q.x - cx) < 0.75 && q.y < -b.y + 1.05) { c = vec3(0.24, 0.16, 0.10) * (q.y > -b.y + 0.98 ? 2.2 : 0.8 + 0.2 * step(0.5, fract(q.x * 2.0))); zf = 0.38; } }`
        : `
        if (t == t3.z) { vec2 q = h.xy - vec2((s2 - 0.5) * 0.9, 0.1); if (abs(q.x) < 0.42 && abs(q.y) < 0.3) c = mix(vec3(0.10), vec3(0.35, 0.22, 0.14), step(abs(q.x), 0.37) * step(abs(q.y), 0.25)); if (h.y < -0.55 && abs(h.x + 0.5) < 0.7) c = vec3(0.16, 0.10, 0.07); }`}
        lit = step(${shop ? '0.72' : '0.90'}, s2); float amb = 0.18 * (1.0 - 0.75 * zf) + 0.03;
        c *= amb + lit * vec3(1.0, 0.72, 0.42) * (0.5 / (0.5 + dot(h - vec3(0.0, b.y, -b.z * 0.45), h - vec3(0.0, b.y, -b.z * 0.45)) * 0.35));
        return c;
      }\n` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec2 u = vRU; ${shop ? 'float gm = step(0.022, u.x) * step(u.x, 0.978) * step(0.135, u.y) * step(u.y, 0.832) * step(0.011, abs(u.x - 0.5));' : 'float gm = step(0.055, u.x) * step(u.x, 0.945) * step(0.028, u.y) * step(u.y, 0.972) * step(0.02, abs(u.y - 0.5)) * step(0.024, abs(u.x - 0.5));'}
          float lt; vec3 rm = room(lt); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012), gm); totalEmissiveRadiance = mix(totalEmissiveRadiance, rm * ${broken ? '1.0' : '0.85'}, gm); }`);
  };
  mat.customProgramCacheKey = () => 'room' + w + h + depth + shop + broken + pk; return mat;
}
// shadows need the same hole
export function ruinDepth() {
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  d.onBeforeCompile = (sh) => {
    sh.uniforms.uBite = uBite;
    sh.vertexShader = 'varying vec3 vRW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
 vec4 rwp = vec4(transformed, 1.0);
 #ifdef USE_INSTANCING
 rwp = instanceMatrix * rwp;
 #endif
 vRW = (modelMatrix * rwp).xyz;`);
    sh.fragmentShader = `varying vec3 vRW; ${RUIN_GLSL}\n` + sh.fragmentShader.replace('void main() {', 'void main() {\n if (ruinCut(vRW, 0.0) < 0.0) discard;');
  };
  return d;
}

// ---------- far towers: tops eaten away, storeys showing in the hollow ----------
export function tornTower(mat) {
  const prev = mat.onBeforeCompile, pk = mat.customProgramCacheKey(); mat.side = THREE.DoubleSide;
  mat.onBeforeCompile = (sh, r) => {
    prev && prev.call(mat, sh, r);
    sh.vertexShader = 'attribute vec2 aCut; varying vec2 vCut; varying vec3 vTW, vTL;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vCut = aCut; vTL = transformed; vTW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `varying vec2 vCut; varying vec3 vTW, vTL;
      float th(vec3 p){ p = fract(p * 0.3183 + vec3(0.11, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\n` + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float sd = vCut.y; vec3 tq = vTL + sd * 13.0;
        float tk = vCut.x - vTL.y + sin(tq.x * 0.16 + sd) * 13.0 + sin(tq.z * 0.19 + sd * 2.0) * 11.0 + sin((tq.x - tq.z) * 0.47 + tq.y * 0.2) * 4.5 + (th(floor(tq / vec3(3.5, 3.5, 3.5))) - 0.5) * 9.0 + (th(floor(tq / 1.2)) - 0.5) * 2.4;
        if (tk < 0.0) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= mix(0.32, 1.0, smoothstep(0.0, 26.0, tk));
        if (!gl_FrontFacing) { float f = fract(vTL.y / 3.5); diffuseColor.rgb = vec3(0.13, 0.12, 0.11) * (f < 0.14 ? 2.2 : 0.55) * (0.6 + 0.8 * th(floor(vTL / vec3(5.0, 3.5, 5.0)))); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance *= smoothstep(4.0, 30.0, tk) * (gl_FrontFacing ? 1.0 : 0.0);
        totalEmissiveRadiance += vec3(1.0, 0.28, 0.05) * (1.0 - smoothstep(0.0, 1.6, tk)) * step(0.72, th(floor(tq / 5.0))) * 1.4;`);
  };
  mat.customProgramCacheKey = () => 'torn' + pk;
  return mat;
}
export function cutAttr(geo, cut, seed) { const n = geo.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = cut; a[i * 2 + 1] = seed; } geo.setAttribute('aCut', new THREE.BufferAttribute(a, 2)); return geo; }

// ---------- pale ash lying on everything that faces the sky ----------
export function ashy(mat, k = 0.6, col = [0.17, 0.162, 0.153]) {
  const prev = mat.onBeforeCompile, pk = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    prev && prev.call(mat, sh, r);
    sh.vertexShader = 'varying vec3 vAW; varying float vAU;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 awp = vec4(transformed, 1.0); vec3 aN = objectNormal;
      #ifdef USE_INSTANCING
        awp = instanceMatrix * awp; aN = mat3(instanceMatrix) * aN;
      #endif
      vAW = (modelMatrix * awp).xyz; vAU = normalize(mat3(modelMatrix) * aN).y;`);
    sh.fragmentShader = 'varying vec3 vAW; varying float vAU; float ashK;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float an = sin(vAW.x * 3.1 + sin(vAW.z * 2.3) * 1.4) * sin(vAW.z * 2.7 + sin(vAW.x * 1.9)) * 0.5 + 0.5;
        ashK = smoothstep(0.25, 0.95, vAU + an * 0.35 - 0.12) * ${k.toFixed(2)};
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${col.map((v) => v.toFixed(3)).join(',')}) * (0.75 + 0.4 * an), ashK);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.96, ashK);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= 1.0 - ashK;');
  };
  mat.customProgramCacheKey = () => 'ashy' + k + col + pk;
  return mat;
}

// ---------- the road: scanned asphalt broken up by wide wear, drifts of ash, long cracks and standing water ----------
export function roadMaterial(crackTex) {
  const L = new THREE.TextureLoader(), T = (f, s) => { const t = L.load(new URL('../tex/' + f, import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; if (s) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const m = new THREE.MeshStandardMaterial({ map: T('asph_c.jpg', true), roughness: 1, metalness: 0 });
  const U = { uAR: { value: T('asph_r.jpg') }, uCr: { value: crackTex }, uNT: { value: noiseTex() } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vGW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vGW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `varying vec3 vGW; uniform sampler2D uAR, uCr, uNT; float gWet, gAsh;
      float gn(vec2 p){ return texture2D(uAR, p).r; } float gs(vec2 p){ return 0.30 + 0.62 * texture2D(uNT, p).r; }\n` + sh.fragmentShader
      .replace('#include <map_fragment>', `
        vec2 gp = vGW.xz; vec3 a1 = texture2D(map, gp * 0.31).rgb, a2 = texture2D(map, gp.yx * 0.083 + 0.37, 3.6).rgb;
        float big = smoothstep(0.3, 0.75, gn(gp * 0.011) * 0.6 + gn(gp.yx * 0.027 + 0.2) * 0.5);
        vec3 al = a1 * (0.45 + 1.1 * a2.g / 0.35) * 0.62;
        vec3 cr = texture2D(uCr, gp / 13.0).rgb; al *= mix(0.55, 1.0, smoothstep(0.004, 0.022, cr.g));
        float edge = smoothstep(9.5, 14.0, abs(gp.y)) * step(gp.x, 162.0);
        float dr = gs(gp * vec2(0.019, 0.047)) * 0.7 + gs(gp * vec2(0.09, 0.21) + 0.5) * 0.45;
        gAsh = clamp(smoothstep(0.74, 1.12, dr + edge * 0.30) * 0.8 + 0.05, 0.0, 0.8);
        gWet = smoothstep(0.60, 0.70, gs(gp * 0.0171 + 0.61) * 0.75 + gs(gp * 0.061) * 0.3 - gAsh * 0.25) * (1.0 - edge) * 0.9;
        al = mix(al, vec3(0.135, 0.127, 0.12) * (0.55 + 0.75 * a1.g / 0.3), gAsh);
        diffuseColor.rgb *= al * mix(1.0, 0.42, gWet) * (0.8 + 0.35 * big);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.62 + 0.35 * gn(vGW.xz * 0.31), 0.97, gAsh), 0.22, gWet);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular = min(reflectedLight.directSpecular * 0.24, vec3(0.42));')
      .replace('#include <normal_fragment_maps>', `
        { float hw = (1.0 - gWet) * clamp(1.6 - length(vViewPosition) * 0.035, 0.0, 1.0);
          float e = 0.012; vec2 q = vGW.xz * 0.31; float h0 = texture2D(map, q).g, hx = texture2D(map, q + vec2(e * 0.31, 0.0)).g, hz = texture2D(map, q + vec2(0.0, e * 0.31)).g;
          vec3 wn = normalize(vec3(-(hx - h0) * 3.2 * hw, 1.0, -(hz - h0) * 3.2 * hw)); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }`);
  };
  return m;
}

// ---------- interiors: floor slabs and party walls behind the cut fronts ----------
export function buildInteriors(root, blocks) {
  const slabs = [], walls = [], R = mulberry(77);
  const G = (l, w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); l.push(g); };
  const sheet = (l, w, d, x, y, z) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.translate(x, y, z); l.push(g); };
  // the masonry has a thickness: sheets of rubble core just behind each face, seen only in the broken edge
  const cores = [];
  for (const b of blocks) for (let k = 1; k <= 5; k++) {
    const o = k * 0.085, W = b.x1 - b.x0 - 2 * o, H = b.top ? b.top - b.from - 0.3 : b.floors * 3.6, sg = b.side === 'N' ? -1 : 1, y = b.from + H / 2 + 0.3, zm = b.zFace + sg * b.depth / 2;
    const f = new THREE.PlaneGeometry(W, H + 0.6); f.rotateY(b.side === 'N' ? 0 : Math.PI); f.translate((b.x0 + b.x1) / 2, y, b.zFace + sg * o); cores.push(f);
    for (const e of [-1, 1]) { const g = new THREE.PlaneGeometry(b.depth - 2 * o, H + 0.6); g.rotateY(e * Math.PI / 2); g.translate(e < 0 ? b.x0 + o : b.x1 - o, y, zm); cores.push(g); }
  }
  for (const b of blocks) {
    const W = b.x1 - b.x0, xm = (b.x0 + b.x1) / 2, sg = b.side === 'N' ? -1 : 1, zm = b.zFace + sg * b.depth / 2;
    const lv = b.levels || Array.from({ length: b.floors + 1 }, (_, f) => b.from + f * 3.6), H = b.top ? b.top - b.from : b.floors * 3.6;
    lv.forEach((y, f) => { for (const dy of b.levels && !f ? [0] : [-0.13, -0.04, 0.05, 0.14, 0.21]) sheet(slabs, W - 0.5, b.depth - 0.5, xm, y + dy, zm); });
    for (let x = b.x0 + 5 + R() * 2; x < b.x1 - 3; x += 5 + R() * 3) G(walls, 0.18, H, b.depth - (b.levels ? 2.6 : 0.7), x, b.from + H / 2, zm + (b.levels ? sg * 0.95 : 0));
    G(walls, W - 0.7, H, 0.18, xm, b.from + H / 2, b.zFace + sg * 6.5);
  }
  const sm = new THREE.MeshStandardMaterial({ color: 0xb0aaa0, map: rockAlbedo(), roughness: 0.95 });
  const wm = new THREE.MeshStandardMaterial({ color: 0xc2ae92, roughness: 0.95 });
  sm.side = THREE.DoubleSide; const cm = new THREE.MeshStandardMaterial({ color: 0xa08a76, map: rockAlbedo(), roughness: 0.95, side: THREE.DoubleSide }); ruinable(cm, { keep: 0.04, soot: 0.35, band: 1.4 }); ruinable(sm, { keep: 1.7, soot: 0.55 }); ruinable(wm, { keep: 0.5, soot: 0.8 });
  for (const [l, m] of [[slabs, sm], [walls, wm], [cores, cm]]) { const me = new THREE.Mesh(mergeGeometries(l), m); me.receiveShadow = true; root.add(me); }
}

// ---------- broken concrete: chunks, bent rebar, and mounds of them ----------
function chunkGeo(seed, thick = 0.34) {     // a slab of floor that broke: a box with its corners knocked about
  const R = mulberry(seed); let g = new THREE.BoxGeometry(1, thick, 0.8, 2, 1, 2); const p = g.attributes.position, m = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(); if (!m.has(k)) m.set(k, [(R() - 0.5) * 0.3, (R() - 0.5) * thick * 0.35, (R() - 0.5) * 0.3]);
    const d = m.get(k); p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
  }
  g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}
export function buildRubble(root, heaps, { clear, scatter = 420 }) {
  const R = mulberry(909), rr = (a, b) => a + (b - a) * R();
  const conc = rockMat(0x7d7872, 0x5e5a54, { bumpScale: 1.6 });
  const geos = [chunkGeo(1), chunkGeo(2, 0.62), chunkGeo(3, 0.2)], lists = [[], [], []], bars = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const put = (l, x, y, z, k, tilt = 0.5) => { e.set(rr(-tilt, tilt), rr(0, 6.3), rr(-tilt, tilt)); l.push(m4.compose(p.set(x, y, z), q.setFromEuler(e), s.set(k * rr(0.7, 1.4), k * rr(0.6, 1.3), k * rr(0.7, 1.3))).clone()); };
  const mounds = [], fields = [], big = [];
  for (const [hx, hz, r, h] of heaps) {
    const g = new THREE.CircleGeometry(r * 1.25, 40, 0, Math.PI * 2), n = 14, pos = [], uv = [], idx = []; g.dispose();
    const seed = R() * 50, H = (x, z) => { const d = Math.hypot(x, z) / r; const f = Math.max(0, 1 - d * d * 0.72); return h * f * f * (0.8 + 0.35 * Math.sin(x * 1.3 + seed) * Math.cos(z * 1.6 + seed) + 0.18 * Math.sin(x * 3.7 + z * 2.9 + seed)) - 0.06; };
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const x = (i / n - 0.5) * 2.5 * r, z = (j / n - 0.5) * 2.5 * r; pos.push(hx + x, H(x, z), hz + z); uv.push(x, z); }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j; idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); b.setIndex(idx); b.computeVertexNormals(); mounds.push(b); fields.push({ x: hx - 1.25 * r, z: hz - 1.25 * r, s: 2.5 * r, n, h: pos });
    const c = Math.round(18 + r * r * 1.5);
    for (let i = 0; i < c; i++) { const a = rr(0, 6.3), d = Math.sqrt(R()) * r * 1.15, x = Math.cos(a) * d, z = Math.sin(a) * d, k = 0.25 + Math.pow(R(), 3) * 1.7 * (1 - 0.5 * d / r); put(lists[(R() * 3) | 0], hx + x, H(x, z) + k * 0.12, hz + z, k, 0.7); if (k > 0.95) big.push([hx + x, H(x, z) + k * 0.12, hz + z, k]); }
    for (let i = 0; i < r * 1.6; i++) { const x = rr(-r, r) * 0.7, z = rr(-r, r) * 0.7; e.set(rr(-1, 1), rr(0, 6), rr(-1, 1)); bars.push(m4.compose(p.set(hx + x, H(x, z) + 0.2, hz + z), q.setFromEuler(e), s.set(1, rr(0.6, 1.6), 1)).clone()); }
  }
  for (let i = 0; i < scatter; i++) { const x = rr(-22, 158), z = (R() < 0.6 ? (R() < 0.5 ? -1 : 1) * (17.5 - Math.pow(R(), 2) * 12) : rr(-17, 17)); if (clear(x, z)) continue; const k = 0.07 + Math.pow(R(), 4) * 0.75; put(lists[(R() * 3) | 0], x, k * 0.1, z, k, 0.35); }
  const mm = new THREE.Mesh(mergeGeometries(mounds), conc); mm.receiveShadow = mm.castShadow = true; root.add(mm);
  lists.forEach((l, i) => { const im = new THREE.InstancedMesh(geos[i], conc, l.length); l.forEach((x, j) => im.setMatrixAt(j, x)); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; root.add(im); });
  { const n = 1500, bg = new THREE.BoxGeometry(0.215, 0.068, 0.10), bm = new THREE.MeshStandardMaterial({ color: 0xffffff, map: rockAlbedo(), bumpMap: rockBump(), bumpScale: 1.5, roughness: 0.95 }), im = new THREE.InstancedMesh(bg, bm, n), col = new THREE.Color(); let i = 0;
    while (i < n) { const [hx, hz, r, h] = heaps[(R() * heaps.length) | 0], a = rr(0, 6.3), d = r * (0.35 + Math.pow(R(), 1.6) * 1.25), x = hx + Math.cos(a) * d, z = hz + Math.sin(a) * d; const dd = d / r, f = Math.max(0, 1 - dd * dd * 0.72), y = Math.max(0, h * f * f * 0.86 - 0.05); if (clear(x, z)) { i++; continue; } e.set(R() < 0.6 ? rr(-0.15, 0.15) : rr(-1.4, 1.4), rr(0, 6.3), rr(-0.3, 0.3)); const k = R() < 0.25 ? 0.55 : 1;
      im.setMatrixAt(i, m4.compose(p.set(x, y + 0.04 + (Math.abs(z) > 14 && Math.abs(z) < 18.6 && x < 160 ? 0.14 : 0), z), q.setFromEuler(e), s.set(k, 1, 1))); const v = rr(0.6, 1.15), red = R() < 0.62; im.setColorAt(i, red ? col.setRGB(0.52 * v, 0.24 * v, 0.17 * v) : col.setRGB(0.52 * v, 0.48 * v, 0.42 * v)); i++; }
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false; root.add(im); }
  const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0.05, 0.5, 0.02], [0.25, 0.95, -0.05], [0.6, 1.2, 0.08]].map((v) => new THREE.Vector3(...v)));
  const bi = new THREE.InstancedMesh(new THREE.TubeGeometry(curve, 8, 0.012, 4), new THREE.MeshStandardMaterial({ color: 0x5a3322, roughness: 0.85, metalness: 0.4 }), bars.length); bars.forEach((x, j) => bi.setMatrixAt(j, x)); bi.castShadow = true; bi.frustumCulled = false; root.add(bi);
  // the ground they make: the very triangles that are drawn, so a boot stands on what is seen
  const height = (x, z) => { let y = 0; for (const f of fields) { const u = (x - f.x) / f.s * f.n, v = (z - f.z) / f.s * f.n; if (u < 0 || v < 0 || u >= f.n || v >= f.n) continue; const i = u | 0, k = v | 0, a = u - i, c = v - k, at = (p, q) => f.h[(p * (f.n + 1) + q) * 3 + 1], A = at(i, k), B = at(i, k + 1), C = at(i + 1, k), D = at(i + 1, k + 1); y = Math.max(y, a + c <= 1 ? A + (C - A) * a + (B - A) * c : D + (B - D) * (1 - a) + (C - D) * (1 - c)); } return y; };
  return { height, big };
}

// ---------- charred street trees ----------
export function buildTrees(root, spots) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x3a322b, map: rockAlbedo(), bumpMap: rockBump(), bumpScale: 1.2, roughness: 1 }); mat.onBeforeCompile = safeBump;
  const geos = [5, 17, 29].map((seed) => {
    const R = mulberry(seed), parts = [];
    const grow = (from, dir, len, rad, lvl) => {
      const pts = [from.clone()], d = dir.clone(), c = from.clone(), n = lvl > 2 ? 1 : lvl ? 3 : 4;
      for (let i = 0; i < n; i++) { d.x += (R() - 0.5) * 0.42; d.z += (R() - 0.5) * 0.42; d.y += lvl ? 0.1 : 0.05; d.normalize(); c.addScaledVector(d, len / n); pts.push(c.clone()); }
      const seg = lvl > 2 ? 3 : lvl ? 5 : 8, cv = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(cv, n * 2, 1, seg), p = g.attributes.position, o = new THREE.Vector3();
      for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2), k = rad * (1 - 0.55 * t) * (lvl ? 1 : 1 + 0.7 * Math.pow(1 - t, 8)); cv.getPointAt(t, o); for (let j = 0; j <= seg; j++) { const a = i * (seg + 1) + j, w = lvl ? 1 : 1 + 0.16 * Math.sin(j / seg * 18.85 + t * 5); p.setXYZ(a, o.x + (p.getX(a) - o.x) * k * w, o.y + (p.getY(a) - o.y) * k * w, o.z + (p.getZ(a) - o.z) * k * w); } }
      g.computeVertexNormals(); parts.push(g);
      if (lvl >= 4) return; const kids = lvl === 0 ? 4 : 2 + (R() < 0.5 ? 1 : 0);
      for (let i = 0; i < kids; i++) { if (lvl > 1 && R() < 0.16) continue; const t = lvl === 0 ? 0.55 + 0.45 * i / (kids - 1) : 0.5 + 0.5 * R(), a = R() * 6.28 + i * 2.4, sp = 0.55 + R() * 0.45; cv.getPointAt(Math.min(1, t), o); grow(o.clone(), d.clone().add(new THREE.Vector3(Math.cos(a) * sp, 0.1, Math.sin(a) * sp)).normalize(), len * (0.52 + R() * 0.2), rad * (0.5 - 0.03 * lvl) * (1 - t * 0.2), lvl + 1); }
    };
    grow(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), 3.4, 0.17, 0); return mergeGeometries(parts);
  });
  const R = mulberry(3), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  geos.forEach((g, k) => { const l = spots.filter((_, i) => i % 3 === k); if (!l.length) return; const im = new THREE.InstancedMesh(g, mat, l.length); l.forEach(([x, y, z], i) => { const s = 0.9 + R() * 0.35; im.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set((R() - 0.5) * 0.2, R() * 6, (R() - 0.5) * 0.2)), new THREE.Vector3(s, s, s))); }); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; root.add(im); });
}

// ---------- cars: a real car body (see CREDITS), decimated for phones, instanced across the jam ----------
let carGeo = null;
export async function loadCars() {
  const b = await (await fetch(new URL('../mdl/car.bin', import.meta.url))).arrayBuffer(), n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, out = {};
  for (const h of H) {
    const v = new Int16Array(b, o + h.vo, h.v * 3), p = new Float32Array(v.length); for (let i = 0; i < v.length; i++) p[i] = v[i] / 8000;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(o + h.io, o + h.io + h.i * 2)), 1));
    g.rotateY(Math.PI / 2); g.scale(1.08, 1.14, 0.86);                 // nose along +x, and narrowed to a city car
    out[h.k] = toCreasedNormals(g, h.k === 'paint' || h.k === 'glass' ? 0.75 : 0.5);
  }
  return (carGeo = out);
}
export const haveCars = () => !!carGeo;
// what a street does to paint: shut lines, road dirt thrown up behind the wheels, dried drips, chips along the sills
function carPaint() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.38, metalness: 0.5 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uCN = { value: noiseTex() };
    sh.vertexShader = 'varying vec3 vCP, vCN; varying float vCI;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCP = position; vCN = normal; vCI = fract(dot(instanceMatrix[3].xyz, vec3(0.37, 0.11, 0.73)));');
    sh.fragmentShader = 'varying vec3 vCP, vCN; varying float vCI; uniform sampler2D uCN; float carD;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q = vec2(vCP.x + vCI * 7.0, vCP.y); float a = texture2D(uCN, q * 0.9).r, b = texture2D(uCN, q * vec2(2.6, 0.22) + 0.3).g, c = texture2D(uCN, vCP.xz * 1.7 + vCI).r, side = smoothstep(0.35, 0.7, abs(vCN.z));
        float seam = 0.0, w = fwidth(vCP.x) + 0.003; float x1 = vCP.x - 0.86 - 0.16 * smoothstep(0.85, 0.35, vCP.y), x2 = vCP.x + 0.42 + 0.20 * smoothstep(0.80, 0.4, vCP.y); float band = step(0.30, vCP.y) * step(vCP.y, 0.95);
        seam = max(smoothstep(w * 1.6, w * 0.6, abs(x1)), smoothstep(w * 1.6, w * 0.6, abs(x2))) * band * side; seam = max(seam, smoothstep(w * 1.6, w * 0.6, abs(vCP.y - 0.30)) * side * step(-0.62, vCP.x) * step(vCP.x, 1.02));
        diffuseColor.rgb *= 1.0 - 0.85 * seam; float low = smoothstep(0.85, 0.22, vCP.y + (a - 0.5) * 0.5); carD = clamp(low * 0.75 + smoothstep(0.55, 0.85, b) * 0.35 * side + smoothstep(0.45, 0.8, c) * 0.35 * (1.0 - side), 0.0, 0.9);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.105, 0.088, 0.070) * (0.7 + 0.6 * a), carD); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.92, carD);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= 1.0 - carD;');
  };
  m.customProgramCacheKey = () => 'carpaint'; return m;
}
export function createCars(root) {
  const L = { live: [], burnt: [], lit: [], col: [], }, S = (o) => new THREE.MeshStandardMaterial(o);
  return {
    add(m, { color, burnt, lit }) { (burnt ? L.burnt : L.live).push(m); if (!burnt) { L.col.push(new THREE.Color(color)); if (lit) L.lit.push(m); } },
    finish() {
      const mk = (g, mat, l, cols, sh = true) => { if (!l.length) return; const im = new THREE.InstancedMesh(g, mat, l.length); l.forEach((m, i) => { im.setMatrixAt(i, m); if (cols) im.setColorAt(i, cols[i]); }); im.castShadow = sh; im.receiveShadow = true; im.frustumCulled = false; root.add(im); };
      const rust = S({ color: 0x6b4a38, map: rockAlbedo(), roughness: 0.95, metalness: 0.15 }), char = S({ color: 0x15120f, roughness: 1 });
      const tri = rockMat(0x5a3f30, 0x77716a, { bumpScale: 0.6 });
      mk(carGeo.paint, ashy(carPaint(), 0.62), L.live, L.col);
      mk(carGeo.glass, ashy(S({ color: 0x0b0f13, roughness: 0.05, metalness: 0.5 }), 0.55), L.live, null, false);
      mk(carGeo.dark, S({ color: 0x141414, roughness: 0.8 }), L.live, null, false); mk(carGeo.rim, S({ color: 0x3f4144, roughness: 0.5, metalness: 0.7 }), L.live, null, false);
      mk(carGeo.head, S({ color: 0x8a8d90, roughness: 0.2 }), L.live, null, false); mk(carGeo.tail, S({ color: 0x3a0a08, roughness: 0.3 }), L.live, null, false);
      const grow = (g) => { const c = g.clone(); c.translate(0, -0.6, 0); c.scale(1.006, 1.006, 1.006); c.translate(0, 0.604, 0); return c; };
      mk(grow(carGeo.head), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.6, 3.9) }), L.lit, null, false); mk(grow(carGeo.tail), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.16, 0.08) }), L.lit, null, false);
      mk(carGeo.paint, tri, L.burnt); mk(carGeo.dark, char, L.burnt, null, false); mk(carGeo.rim, rust, L.burnt, null, false);
    },
  };
}

// ---------- the tide: masonry coming loose and rising toward the Wanderer ----------
export function createLift(root, dir, extra = []) {
  const R = mulberry(4242), src = [];
  BITES.forEach((b) => { if (b[3] > 0) src.push([b[0], b[1] - 2, b[2], Math.abs(b[3]) * 0.8, 26, 0.55]); });
  extra.forEach((x) => src.push(x));
  const per = src.map((s) => s[4]), total = per.reduce((a, b) => a + b, 0), U = { uT: { value: 0 }, uK: { value: 0.4 }, uDir: { value: new THREE.Vector3(dir.x * 0.75, 0.62, dir.z * 0.75).normalize() } };
  const mat = new THREE.MeshStandardMaterial({ color: 0x6f6a63, map: rockAlbedo(), roughness: 0.95, flatShading: true });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = `attribute vec4 aO, aP; uniform float uT, uK; uniform vec3 uDir;
      mat3 rot(vec3 a, float t){ float c = cos(t), s = sin(t), k = 1.0 - c; return mat3(k*a.x*a.x+c, k*a.x*a.y+s*a.z, k*a.x*a.z-s*a.y, k*a.x*a.y-s*a.z, k*a.y*a.y+c, k*a.y*a.z+s*a.x, k*a.x*a.z+s*a.y, k*a.y*a.z-s*a.x, k*a.z*a.z+c); }\n` + sh.vertexShader
      .replace('#include <begin_vertex>', `
        float ph = fract(uT * aP.y + aP.x), rise = ph * ph * (0.25 + 0.75 * ph) * aP.z * (0.6 + 0.8 * uK);
        vec3 ax = normalize(vec3(sin(aP.x * 40.0), cos(aP.x * 23.0), sin(aP.x * 71.0)) + 0.01);
        float sz = aO.w * smoothstep(0.0, 0.05, ph) * smoothstep(1.0, 0.8, ph);
        vec3 transformed = rot(ax, uT * (0.25 + aP.w) + aP.x * 6.0) * (position * sz) + aO.xyz + uDir * rise + vec3(0.0, sin(uT * 0.6 + aP.x * 30.0) * 0.4 * ph, 0.0);`);
  };
  const base = chunkGeo(6), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', base.attributes.position); g.setAttribute('normal', base.attributes.normal); g.setAttribute('uv', base.attributes.uv); g.instanceCount = total;
  const O = new Float32Array(total * 4), P = new Float32Array(total * 4); let i = 0;
  src.forEach(([x, y, z, r, n, s]) => { for (let k = 0; k < n; k++, i++) { const a = R() * 6.28, d = Math.sqrt(R()) * r; O.set([x + Math.cos(a) * d, y + (R() - 0.3) * r * 0.7, z + Math.sin(a) * d, s * (0.3 + Math.pow(R(), 3) * 3.4)], i * 4); P.set([R(), 0.012 + R() * 0.02, r * (3 + R() * 7), 0.15 + R() * 0.7], i * 4); } });
  g.setAttribute('aO', new THREE.InstancedBufferAttribute(O, 4)); g.setAttribute('aP', new THREE.InstancedBufferAttribute(P, 4));
  const me = new THREE.Mesh(g, mat); me.frustumCulled = false; root.add(me);
  return (t, k) => { U.uT.value = t + 40; U.uK.value = k; };
}
