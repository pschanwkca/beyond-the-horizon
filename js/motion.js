// Recorded human motion (CMU Graphics Lab Motion Capture Database) on the game's own joints: walking, jogging and running
// blended in step with the ground speed, standing with a real person's weight shifts, plus feet that find the ground they are on.
import * as THREE from 'three';

let clips = null, wait = null;
export const J = { hips: 0, neck: 1, shL: 2, elL: 3, shR: 4, elR: 5, hpL: 6, knL: 7, anL: 8, hpR: 9, knR: 10, anR: 11 };
const N = 12;
export function loadMotion(url = new URL('../mdl/motion.bin', import.meta.url).href) {
  return wait || (wait = fetch(url).then((r) => { if (!r.ok) throw new Error('motion ' + r.status); return r.arrayBuffer(); }).then((b) => {
    const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), base = 4 + n, out = {};
    for (const [k, c] of Object.entries(h.clips)) {
      const raw = new Int16Array(b.slice(base + c.o, base + c.o + c.n * (N * 4 + 2) * 2)), q = new Float32Array(c.n * N * 4), y = new Float32Array(c.n), x = new Float32Array(c.n);
      for (let i = 0; i < q.length; i++) q[i] = raw[i] / 32767; for (let i = 0; i < c.n; i++) { y[i] = raw[c.n * N * 4 + i * 2] / 10000; x[i] = raw[c.n * N * 4 + i * 2 + 1] / 10000; }
      out[k] = { n: c.n, v: c.v, d: c.d, loop: !!c.l, q, y, x };
    }
    return (clips = out);
  }).catch((e) => { console.warn(e); return null; }));
}
loadMotion();

export const pose = () => ({ q: new Float32Array(N * 4), y: 0, x: 0, w: 0 });
export const ready = () => !!clips;
export const clip = (k) => clips && clips[k];
export function clear(P) { P.q.fill(0); P.y = P.x = P.w = 0; return P; }
// add one clip at phase u (0..1) with weight w
export function add(P, name, u, w) {
  if (w <= 1e-4) return; const c = clips[name], n = c.n, f = c.loop ? (((u % 1) + 1) % 1) * n : Math.min(1, Math.max(0, u)) * (n - 1), a = Math.min(n - 1, Math.floor(f)), b = c.loop ? (a + 1) % n : Math.min(n - 1, a + 1), k = f - a, A = a * N * 4, B = b * N * 4, q = c.q, o = P.q;
  for (let j = 0; j < N * 4; j += 4) {
    const ax = q[A + j], ay = q[A + j + 1], az = q[A + j + 2], aw = q[A + j + 3]; let bx = q[B + j], by = q[B + j + 1], bz = q[B + j + 2], bw = q[B + j + 3]; if (ax * bx + ay * by + az * bz + aw * bw < 0) { bx = -bx; by = -by; bz = -bz; bw = -bw; }
    let x = ax + (bx - ax) * k, y = ay + (by - ay) * k, z = az + (bz - az) * k, v = aw + (bw - aw) * k; const s = (o[j] * x + o[j + 1] * y + o[j + 2] * z + o[j + 3] * v < 0 ? -w : w) / Math.hypot(x, y, z, v);
    o[j] += x * s; o[j + 1] += y * s; o[j + 2] += z * s; o[j + 3] += v * s;
  }
  P.y += (c.y[a] + (c.y[b] - c.y[a]) * k) * w; P.x += (c.x[a] + (c.x[b] - c.x[a]) * k) * w; P.w += w;
}
export function finish(P) { const q = P.q; for (let j = 0; j < N * 4; j += 4) { const l = Math.hypot(q[j], q[j + 1], q[j + 2], q[j + 3]) || 1; q[j] /= l; q[j + 1] /= l; q[j + 2] /= l; q[j + 3] /= l; } if (P.w) { P.y /= P.w; P.x /= P.w; } return P; }

const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// the gait for a ground speed: which recordings, how much of each, and how fast the stride turns so the feet never slide
export function mix(spd) { const a = sm(1.05, 1.36, spd), b = sm(1.95, 2.6, spd), c = sm(3.5, 4.6, spd); return { idle: 1 - sm(0.06, 0.55, spd), slow: (1 - a) * (1 - b), walk: a * (1 - b), jog: b * (1 - c), run: b * c }; }
export function gait(P, st, spd, dt, t, talk = 0) {
  const C = clips, W = mix(spd), idle = W.idle, w = [['slow', W.slow], ['walk', W.walk], ['jog', W.jog], ['run', W.run]]; let rate = 0; for (const [k, v] of w) rate += v * spd / (C[k].v * C[k].d);
  st.cy = ((((st.cy || 0) + rate * dt) % 1) + 1) % 1; clear(P); for (const [k, v] of w) add(P, k, st.cy, v * (1 - idle));
  if (idle > 0) { add(P, 'idle', t / C.idle.d, idle * (1 - talk)); if (talk > 0) add(P, 'talk', t / C.talk.d, idle * talk); }
  return finish(P);
}
const q0 = new THREE.Quaternion(), qI = new THREE.Quaternion(), qC = new THREE.Quaternion(), vC = new THREE.Vector3(), X1 = new THREE.Vector3(1, 0, 0);
// the people recorded watched the floor of the studio. Somebody upright looks where he is going: most of that is lifted out of the neck again
function chin(q, hips) { const lean = Math.abs(Math.asin(Math.max(-1, Math.min(1, vC.set(0, 0, 1).applyQuaternion(hips).y)))), up = 1 - sm(0.35, 0.8, lean); if (up <= 0) return; const p = Math.asin(Math.max(-1, Math.min(1, vC.set(0, 0, 1).applyQuaternion(q).applyQuaternion(hips).y))); if (p < -0.04) q.premultiply(qC.setFromAxisAngle(X1, Math.max(-0.45, (p + 0.04) * 0.8) * up)); }
// put a pose on the rig. k: how much of it (the rest stays as it was)
export function apply(rig, P, k = 1, parts = 0xfff, neckK = 0.6) {
  const o = [rig.hips, rig.neck, rig.armL.sh, rig.armL.el, rig.armR.sh, rig.armR.el, rig.legL.hp, rig.legL.kn, rig.legL.an, rig.legR.hp, rig.legR.kn, rig.legR.an];
  for (let j = 0; j < N; j++) { if (!(parts & (1 << j))) continue; q0.set(P.q[j * 4], P.q[j * 4 + 1], P.q[j * 4 + 2], P.q[j * 4 + 3]); if (j === 1) { q0.slerp(qI.identity(), 1 - neckK); chin(q0, rig.hips.quaternion); } if (k >= 1) o[j].quaternion.copy(q0); else o[j].quaternion.slerp(q0, k); }
}

// a curve through keys at the given times
const key = (T, K, u) => { if (u <= T[0]) return K[0]; for (let i = 1; i < T.length; i++) if (u <= T[i]) { let k = (u - T[i - 1]) / (T[i] - T[i - 1]); k = k * k * (3 - 2 * k); return K[i - 1] + (K[i] - K[i - 1]) * k; } return K[K.length - 1]; };
const qe = new THREE.Quaternion(), ee = new THREE.Euler();
export const turn = (o, x, y, z, k) => { if (k > 0.001) o.quaternion.slerp(qe.setFromEuler(ee.set(x, y, z)), Math.min(1, k)); };
// The stride people found for themselves in low gravity: push off one foot, float with the legs apart, land on the other.
// u: 0..1 through the flight, or 0..1 through the stance when `down`; side: the foot that lands; w: how much of it.
const F4 = [0, 0.35, 0.75, 1], G3 = [0, 0.5, 1];
export function lope(rig, u, down, side, w, t) {
  const A = side > 0 ? rig.legL : rig.legR, B = side > 0 ? rig.legR : rig.legL, aA = side > 0 ? rig.armL : rig.armR, aB = side > 0 ? rig.armR : rig.armL, ln = 0.17;
  let ah, ak, aa, bh, bk, ba; if (!down) { ah = key(F4, [-0.15, -0.62, -0.58, -0.40], u); ak = key(F4, [0.75, 0.86, 0.42, 0.18], u); aa = key(F4, [0.12, -0.04, -0.16, 0.06], u); bh = key(F4, [0.36, 0.34, 0.12, -0.02], u); bk = key(F4, [0.14, 0.52, 0.86, 0.80], u); ba = key(F4, [0.52, 0.46, 0.26, 0.12], u); }
  else { ah = key(G3, [-0.40, -0.05, 0.36], u); ak = key(G3, [0.18, 0.34, 0.14], u); aa = key(G3, [0.06, -0.42, 0.10], u); bh = key(G3, [-0.02, -0.06, -0.15], u); bk = key(G3, [0.80, 0.86, 0.75], u); ba = 0.12; }
  turn(rig.hips, ln, side * (down ? 0.05 - 0.13 * u : -0.08 + 0.13 * u), 0, w); turn(rig.neck, -ln * 0.75, -side * 0.03, 0, w * 0.9);
  turn(A.hp, ah - ln, 0, side * 0.03, w); turn(A.kn, ak, 0, 0, w); turn(A.an, aa, 0, 0, w); turn(B.hp, bh - ln, 0, -side * 0.03, w); turn(B.kn, bk, 0, 0, w); turn(B.an, ba, 0, 0, w);
  const sw = down ? 1 - u * 2 : u * 2 - 1, b = Math.sin(t * 1.9) * 0.03; turn(aA.sh, -0.42 + sw * 0.24 + b, 0, side * 0.26, w); turn(aB.sh, -0.42 - sw * 0.24 - b, 0, -side * 0.26, w); turn(aA.el, -1.00 + sw * 0.12, 0, 0, w); turn(aB.el, -1.00 - sw * 0.12, 0, 0, w);
}

// ---- feet on the real ground ----
const T1 = 0.46, T2 = 0.44, SOLE = 0.052, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const vH = V(), vK = V(), vD = V(), vP = V(), vN = V(), a1 = V(), a2 = V(), UP = new THREE.Vector3(0, 1, 0), qB = Q(), qH = Q(), qT = Q(), qS = Q(), qD = Q(), qi = Q();
// o.rise(x, z): ground height at that spot in the figure's own frame, relative to the ground under its middle; o.tilt(x, z, out): the ground's normal there.
// o.drop: knees give by this much; o.lean: the back bends with them; o.lock: { side, x, z, w } a foot that must stay where it landed (own frame).
export function plant(rig, st, o) {
  const { dt, k = 1, drop = 0, lean = 0, lock = null } = o, S = st.ik || (st.ik = { p: 0, L: { g: 0, n: V().set(0, 1, 0), a: V(), q: Q() }, R: { g: 0, n: V().set(0, 1, 0), a: V(), q: Q() } }), B = rig.body, H = rig.hips, legs = [[rig.legL, 1, S.L], [rig.legR, -1, S.R]], e = 1 - Math.exp(-18 * dt);
  const joints = (L, s) => { vH.set(0.11 * s, 0, 0).applyQuaternion(H.quaternion).add(H.position).applyQuaternion(qB).add(B.position); qT.copy(qH).multiply(L.hp.quaternion); vK.set(0, -T1, 0).applyQuaternion(qT).add(vH); qS.copy(qT).multiply(L.kn.quaternion); };
  // where the pose wants each foot, corrected for the ground under it
  qB.copy(B.quaternion); qH.copy(qB).multiply(H.quaternion);
  for (const [L, s, f] of legs) { joints(L, s); f.a.set(0, -T2, 0).applyQuaternion(qS).add(vK); f.q.copy(qS).multiply(L.an.quaternion); if (lock && lock.side === s && lock.w > 0) { f.a.x += (lock.x - f.a.x) * lock.w; f.a.z += (lock.z - f.a.z) * lock.w; f.a.y += (SOLE + 0.004 + Math.max(0, lock.up || 0) - f.a.y) * lock.w; } const g = Math.max(-0.42, Math.min(0.42, o.rise(f.a.x, f.a.z))) * k; f.g += (g - f.g) * e; o.tilt(f.a.x, f.a.z, vN); f.n.lerp(vN, e).normalize(); f.a.y += f.g; }
  const p = Math.min(S.L.g, S.R.g, 0) * 0.92; S.p += (p - S.p) * (1 - Math.exp(-10 * dt)); B.position.y += (S.off = S.p - drop); if (lean) { qD.setFromAxisAngle(a1.set(1, 0, 0), lean); H.quaternion.premultiply(qD); } qH.copy(qB).multiply(H.quaternion);
  for (const [L, s, f] of legs) {
    joints(L, s); a1.copy(vK).sub(vH).normalize(); a2.set(0, -1, 0).applyQuaternion(qS); vD.copy(f.a).sub(vH); let d = vD.length(); vD.divideScalar(d || 1); d = Math.min(T1 + T2 - 0.004, Math.max(0.30, d));
    vP.set(0, 0, 1).applyQuaternion(qT); vP.addScaledVector(vD, -vP.dot(vD)); if (vP.lengthSq() < 1e-5) vP.set(0, 0, 1); vP.normalize();                     // the knee opens the way the thigh faces
    const cx = (d * d + T1 * T1 - T2 * T2) / (2 * d), cy = Math.sqrt(Math.max(0, T1 * T1 - cx * cx)); vK.copy(vD).multiplyScalar(cx).addScaledVector(vP, cy); vN.copy(vD).multiplyScalar(d).sub(vK).normalize(); vK.normalize();
    qD.setFromUnitVectors(a1, vK); qT.premultiply(qD); qS.premultiply(qD); a2.applyQuaternion(qD); qD.setFromUnitVectors(a2, vN); qS.premultiply(qD);
    L.hp.quaternion.copy(qi.copy(qH).invert().multiply(qT)); L.kn.quaternion.copy(qi.copy(qT).invert().multiply(qS)); qD.setFromUnitVectors(UP, f.n).slerp(qi.identity(), 1 - 0.85 * k); L.an.quaternion.copy(qi.copy(qS).invert().multiply(qD.multiply(f.q)));
  }
}
