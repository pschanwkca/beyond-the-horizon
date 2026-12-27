// Beyond the Horizon · through his own eyes: the first-person view for any scene with a hero and a camera, and the inside of the helmet.
import * as THREE from 'three';
import { clamp, smooth, damp, lerp } from './util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), a4 = V();
const get = () => { try { return JSON.parse(localStorage.getItem('bth.fp')) === true; } catch (e) { return false; } }, put = (v) => { try { localStorage.setItem('bth.fp', JSON.stringify(v)); } catch (e) { /* private mode */ } };
const HEAD = ['hood', 'bubble', 'gold', 'head', 'hair', 'eyes', 'lash'];

export function createEye() {
  let on = get(), k = 0; const a = V(), at = V(), q = new THREE.Quaternion(), q1 = new THREE.Quaternion(), m = new THREE.Matrix4(), up = V(0, 1, 0), hid = new Map(); let bob = 0;
  const hide = (h, v) => { const P = h.rig.real && h.rig.real.parts; if (!P) return; if (v) { for (const n of HEAD) { const o = P[n]; if (!o) continue; if (o.visible) { hid.set(o, true); o.visible = false; } } } else if (hid.size) { for (const o of hid.keys()) o.visible = true; hid.clear(); } };
  const E = {
    get on() { return on; }, get k() { return k; }, set(v) { on = v; put(v); }, toggle() { E.set(!on); return on; },
    // the scene has placed its camera behind him; `ray` points from him to that camera. Ease into his head and look the other way
    take(cam, hero, ray, dt, { allow = true, fov = 0, ahead = 0.20, up: u = null } = {}) {
      const want = on && allow; k = damp(k, want ? 1 : 0, want ? 7 : 9, dt); if (!want && k < 0.02) k = 0; if (k <= 0) { hide(hero, false); return false; }
      const st = hero.st; hero.root.updateWorldMatrix(true, false); hero.rig.neck.updateWorldMatrix(true, false); a.setFromMatrixPosition(hero.rig.neck.matrixWorld); const f = V(-ray.x, 0, -ray.z); if (f.lengthSq() < 1e-6) f.set(Math.sin(st.yaw), 0, Math.cos(st.yaw)); f.normalize(); at.set(a.x, a.y + 0.17, a.z).addScaledVector(f, ahead);
      hide(hero, k > 0.90); if (k > 0.90) hero.root.visible = true; cam.position.lerp(at, k * k * (3 - 2 * k)); q.copy(cam.quaternion); m.lookAt(V(0, 0, 0), V(-ray.x, -ray.y, -ray.z), u || up); q1.setFromRotationMatrix(m); cam.quaternion.copy(q.slerp(q1, k)); if (fov) { cam.fov = lerp(cam.fov, fov, k); } cam.near = lerp(cam.userData.near0 ?? (cam.userData.near0 = cam.near), 0.06, smooth(0.5, 1, k)); cam.updateProjectionMatrix(); void bob; return k > 0.90;
    },
    off(hero, cam) { hide(hero, false); k = 0; if (cam && cam.userData.near0) { cam.near = cam.userData.near0; cam.updateProjectionMatrix(); } },
  };
  return E;
}

// what the visor adds: its rim, dust that lights up toward the Sun, breath on the glass
export function makeVisor(sun, S = {}) {
  const u = { uK: { value: 0 }, uA: { value: 1 }, uSun: { value: V(0, 0, 0) }, uSv: { value: 0 }, uB: { value: 0 }, uT: { value: 0 }, uAmb: { value: S.visorAmb || 0.02 } }, m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vQ; uniform float uK, uA, uSv, uB, uT, uAmb; uniform vec3 uSun; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main(){ vec2 q = vQ * vec2(min(uA, 1.9), 1.0); vec2 e = q / vec2(min(uA, 1.9) * 1.02 + 0.03, 1.08); e.y += 0.04 - 0.05 * e.x * e.x; float r = pow(pow(abs(e.x), 4.2) + pow(abs(e.y), 4.2), 1.0 / 4.2); float open = mix(2.4, 1.0, uK); r /= open;
        float rim = smoothstep(0.985, 1.045, r), lip = smoothstep(0.94, 0.995, r) * (1.0 - smoothstep(0.995, 1.03, r)); vec2 sd = uSun.xy * vec2(uA, 1.0) - q; float sr = length(sd), front = step(0.0, uSun.z);
        float speck = smoothstep(0.86, 0.99, n(q * 90.0)) * 0.5 + smoothstep(0.80, 0.97, n(q * 34.0 + 7.0)) * 0.35, haze = front * uSv * (0.10 / (0.25 + sr * sr * 3.0)); float scr = 0.0; { vec2 rd = sd / max(sr, 0.02); for (int k = 0; k < 3; k++) { float gs = 7.0 + float(k) * 6.0; vec2 g = q * gs + float(k) * 3.7, ci = floor(g), fr = fract(g) - 0.5; float a0 = h(ci + 1.3) * 6.2832, ln = 0.18 + 0.27 * h(ci + 8.1); vec2 tn = vec2(cos(a0), sin(a0)), c0 = (vec2(h(ci + 2.7), h(ci + 5.9)) - 0.5) * 0.5; vec2 dl = fr - c0; float al = abs(dot(dl, tn)), ac = abs(dot(dl, vec2(-tn.y, tn.x)) + 0.12 * al * al); float w = fwidth(g.x) * 0.55 + 0.004; scr += smoothstep(w * 2.0, 0.0, ac) * smoothstep(ln, ln * 0.4, al) * pow(1.0 - abs(dot(tn, rd)), 6.0) * step(0.35, h(ci + 4.4)); } scr *= front * uSv * 0.16 / (0.10 + sr * sr * 3.0); }
        float arc = smoothstep(0.80, 0.97, r) * (1.0 - smoothstep(0.97, 1.0, r)); vec3 c = vec3(1.0, 0.96, 0.90) * (haze * (0.10 + speck * 1.2) + scr) + vec3(0.7, 0.8, 1.0) * arc * (uAmb + 0.05 * uSv) + vec3(0.9, 0.95, 1.0) * uB * 0.05 * smoothstep(-0.55, -1.05, q.y) * (0.5 + 0.5 * n(q * 4.0 + uT * 0.1));
        vec3 edge = vec3(0.010, 0.011, 0.012) + vec3(0.30, 0.31, 0.32) * lip * (0.05 + 0.35 * uSv * max(dot(normalize(vec2(0.001) + uSun.xy), normalize(-e)), 0.0)); float a = rim; gl_FragColor = vec4(mix(c, edge, max(a, lip * 0.85)), max(a, lip * 0.9)) * 1.0; gl_FragColor.a = clamp(max(max(a, lip * 0.9), haze * 0.10 + uB * 0.04 * smoothstep(-0.5, -1.0, q.y)), 0.0, 1.0) * uK; if (gl_FragColor.a < 1.0) gl_FragColor.rgb = mix(c / max(gl_FragColor.a, 0.02), edge, clamp(max(a, lip * 0.9), 0.0, 1.0)); }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); mesh.frustumCulled = false; mesh.renderOrder = 100; mesh.visible = false; const p = V(); let b = 0;
  return { mesh, update(k, cam, st, dt) { mesh.visible = k > 0.5; if (!mesh.visible) return; u.uK.value = smooth(0.5, 1, k); u.uA.value = cam.aspect; p.copy(cam.position).addScaledVector(sun, 100); cam.updateMatrixWorld(); const d = a4.set(0, 0, -1).applyQuaternion(cam.quaternion).dot(sun); p.project(cam); u.uSun.value.set(p.x, p.y, d > 0 ? 1 : -1); u.uSv.value = damp(u.uSv.value, st.vis * smooth(-0.1, 0.7, d), 6, dt); b = 0.5 + 0.5 * Math.sin(st.t * 1.5); u.uB.value = b * b; u.uT.value = st.t; } };
}
