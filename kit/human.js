// Recorded human motion on any humanoid skeleton: Mixamo, Ready Player Me, Unreal mannequin, VRM, or your own bone names.
//
//   import { loadHuman } from './kit/human.js';
//   const H = await loadHuman();
//   const who = H.on(gltf.scene);                          // bones are found by name; pass { map: { shL: 'MyLeftArm', … } } if they are not
//   each frame:  who.update(dt, { speed: 1.4, talk: 0 });  // metres a second in the direction it faces: idle, stroll, walk, jog, run blend by themselves
//   or, with your own AnimationMixer:  mixer.clipAction(H.clip(gltf.scene, 'walk')).play();
//
// Clips: slow, walk, jog, run, idle, talk, swim (loops) and up (getting up off the ground, 8.8 s, once).
// Needs js/motion.js and mdl/motion.bin beside it, in the same folders as here. Motion: CMU Graphics Lab Motion Capture Database,
// free to use inside anything, sold or not; the motion data itself may not be resold.
import * as THREE from 'three';
import * as MO from '../js/motion.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), UP = V(0, 1, 0), DOWN = V(0, -1, 0);
const JN = ['hips', 'neck', 'shL', 'elL', 'shR', 'elR', 'hpL', 'knL', 'anL', 'hpR', 'knR', 'anR'], PA = { neck: 'hips', shL: 'hips', shR: 'hips', elL: 'shL', elR: 'shR', hpL: 'hips', hpR: 'hips', knL: 'hpL', knR: 'hpR', anL: 'knL', anR: 'knR' };
// what each joint is called in the usual skeletons (prefixes such as "mixamorig:" are ignored)
const LR = (l, r) => [l, r], side = (k, a) => a.map((s) => new RegExp('^(' + s + ')$', 'i'));
const WORDS = {
  pelvis: side(0, ['hips', 'pelvis', 'hip']), neck: side(0, ['neck', 'neck_?0?1', 'neck1']), head: side(0, ['head']),
  shL: side(0, ['leftarm', 'upperarm_l', 'leftupperarm', 'l_upperarm', 'upper_arm\\.?l', 'u_?arm_?l']), shR: side(0, ['rightarm', 'upperarm_r', 'rightupperarm', 'r_upperarm', 'upper_arm\\.?r', 'u_?arm_?r']),
  elL: side(0, ['leftforearm', 'lowerarm_l', 'leftlowerarm', 'l_forearm', 'forearm\\.?l', 'f_?arm_?l']), elR: side(0, ['rightforearm', 'lowerarm_r', 'rightlowerarm', 'r_forearm', 'forearm\\.?r', 'f_?arm_?r']),
  haL: side(0, ['lefthand', 'hand_l', 'l_hand', 'hand\\.?l']), haR: side(0, ['righthand', 'hand_r', 'r_hand', 'hand\\.?r']),
  hpL: side(0, ['leftupleg', 'thigh_l', 'leftupperleg', 'l_thigh', 'thigh\\.?l']), hpR: side(0, ['rightupleg', 'thigh_r', 'rightupperleg', 'r_thigh', 'thigh\\.?r']),
  knL: side(0, ['leftleg', 'calf_l', 'leftlowerleg', 'l_calf', 'l_shin', 'shin\\.?l']), knR: side(0, ['rightleg', 'calf_r', 'rightlowerleg', 'r_calf', 'r_shin', 'shin\\.?r']),
  anL: side(0, ['leftfoot', 'foot_l', 'l_foot', 'foot\\.?l']), anR: side(0, ['rightfoot', 'foot_r', 'r_foot', 'foot\\.?r']),
};
const SPINE = /^(spine(_?0?\d)?|chest|upperchest|spine\.\d+)$/i, clean = (s) => s.replace(/^.*[:|]/, '').replace(/^mixamorig\d*/i, '').replace(/^(j_bip_[clr]_|bip0?1_?)/i, '');

class Walker {
  constructor(model, { map = {} } = {}) {
    this.model = model; this.lifts = {}; this.P = MO.pose(); this.st = {}; this.t = Math.random() * 60; this.speed = 0; model.updateMatrixWorld(true);
    const all = []; model.traverse((o) => { if (o.isBone || o.isObject3D) all.push(o); }); const B = {}; for (const k in WORDS) B[k] = map[k] ? all.find((o) => o.name === map[k]) : all.find((o) => WORDS[k].some((r) => r.test(clean(o.name))));
    for (const k of ['pelvis', 'shL', 'shR', 'elL', 'elR', 'hpL', 'hpR', 'knL', 'knR']) if (!B[k]) throw new Error(`human: no bone found for "${k}". Pass { map: { ${k}: 'name' } }. Bones: ` + all.filter((o) => o.isBone).map((o) => o.name).join(', '));
    this.spine = []; for (let o = B.neck || B.shL.parent; o && o !== B.pelvis; o = o.parent) if (SPINE.test(clean(o.name))) this.spine.unshift(o);
    const root = model.matrixWorld.clone().invert(), rq = Q().setFromRotationMatrix(new THREE.Matrix4().extractRotation(model.matrixWorld)).invert(), pos = (o) => V().setFromMatrixPosition(o.matrixWorld).applyMatrix4(root), rot = (o) => { const p = V(), q = Q(), s = V(); o.matrixWorld.decompose(p, q, s); return rq.clone().multiply(q); };
    const l = pos(B.hpL).sub(pos(B.hpR)).setY(0).normalize(), f = l.clone().cross(UP); this.yaw = Q().setFromAxisAngle(UP, Math.atan2(f.x, f.z)); this.yawI = this.yaw.clone().invert();          // which way it faces
    this.B = B; this.rest = new Map(); this.al = {}; const keep = (o) => o && this.rest.set(o, { w: rot(o), l: o.quaternion.clone(), p: o.position.clone() }); Object.values(B).forEach(keep); this.spine.forEach(keep);
    const dir = (a, b) => pos(b).sub(pos(a)).applyQuaternion(this.yawI).normalize(), arc = (a, b) => (a && b ? Q().setFromUnitVectors(dir(a, b), DOWN) : Q());
    this.al = { shL: arc(B.shL, B.elL), shR: arc(B.shR, B.elR), elL: arc(B.elL, B.haL), elR: arc(B.elR, B.haR), hpL: arc(B.hpL, B.knL), hpR: arc(B.hpR, B.knR), knL: arc(B.knL, B.anL), knR: arc(B.knR, B.anR) };
    this.hipY = pos(B.pelvis).y - (B.anL ? Math.min(pos(B.anL).y, pos(B.anR).y) : 0); const sc = V(); model.getWorldScale(sc); this.k = this.hipY * sc.y / 0.898; this.footY = B.anL ? Math.min(pos(B.anL).y, pos(B.anR).y) : 0; this.pos = pos; this.root = root;
  }
  // world turn of a bone's parent as it stands now, in the model's own frame
  pw(o) { const q = Q(); for (let p = o.parent; p && p !== this.model; p = p.parent) q.premultiply(p.quaternion); return q; }
  put(o, S, A) { if (!o) return; const w = this.yaw.clone().multiply(S); if (A) w.multiply(A); w.multiply(this.yawI).multiply(this.rest.get(o).w); o.quaternion.copy(this.pw(o).invert().multiply(w)); }
  // P: a pose from js/motion.js. The hips ride as high as they did in the recording, sized to these legs, so the body rises and falls and leaves the ground
  // by itself; `lift` is the small difference that puts the standing foot of that recording exactly on this figure's floor
  apply(P, lift = 0) {
    const q = P.q, S = {}, B = this.B; JN.forEach((n, j) => { S[n] = Q().set(q[j * 4], q[j * 4 + 1], q[j * 4 + 2], q[j * 4 + 3]); if (PA[n]) S[n].premultiply(S[PA[n]]); });
    const I = Q(), part = (k) => I.clone().slerp(S.hips, k); this.put(B.pelvis, part(0.35)); this.spine.forEach((o, i) => this.put(o, part(0.35 + 0.65 * (i + 1) / this.spine.length)));
    // somebody who walks looks where he is going: most of a hanging head is lifted again, half in the neck and all of it in the head
    if (B.neck) { const up = (t, k) => { const f = V(0, 0, 1).applyQuaternion(t), p = Math.asin(Math.max(-1, Math.min(1, f.y))); if (p < -0.05) t.premultiply(Q().setFromAxisAngle(V(f.z, 0, -f.x).normalize(), (p + 0.05) * k)); return t; }; this.put(B.neck, up(S.hips.clone().slerp(S.neck, 0.35), 0.4)); if (B.head) this.put(B.head, up(S.hips.clone().slerp(S.neck, 0.6), 0.8)); }
    for (const s of ['L', 'R']) { this.put(B['sh' + s], S['sh' + s], this.al['sh' + s]); this.put(B['el' + s], S['el' + s], this.al['el' + s]); this.put(B['hp' + s], S['hp' + s], this.al['hp' + s]); this.put(B['kn' + s], S['kn' + s], this.al['kn' + s]); this.put(B['an' + s], S['an' + s]); }
    const pel = B.pelvis, r = this.rest.get(pel), z = this.hipY / 0.898, off = V(P.x * z, (P.y - 0.052) * z - this.hipY + lift, 0).applyQuaternion(this.yaw), toP = (v) => { const m = new THREE.Matrix4().copy(this.model.matrixWorld).invert().multiply(pel.parent.matrixWorld).invert(); return v.transformDirection.call(v.clone(), m).multiplyScalar(v.length() * V().setFromMatrixScale(m).y); };
    pel.position.copy(r.p); if (off.lengthSq() > 1e-12) pel.position.add(toP(off)); this.model.updateMatrixWorld(true);
  }
  low() { const m = this.model.matrixWorld.clone().invert(), y = (o) => V().setFromMatrixPosition(o.matrixWorld).applyMatrix4(m).y; return Math.min(y(this.B.anL), y(this.B.anR)); }
  // the lowest an ankle gets in a recording, against the lowest it gets on this figure
  liftOf(name) {
    if (!this.B.anL || name === 'swim') return 0; if (this.lifts[name] !== undefined) return this.lifts[name]; const c = MO.clip(name), P = MO.pose(), n = c.loop ? 24 : 60; let a = 9, b = 9; const T = 0.46, C = 0.44, v = V(), qh = Q(), q1 = Q(), q2 = Q(), g = (j) => Q().set(P.q[j * 4], P.q[j * 4 + 1], P.q[j * 4 + 2], P.q[j * 4 + 3]);
    for (let i = 0; i < n; i++) { MO.clear(P); MO.add(P, name, i / n, 1); MO.finish(P); qh.copy(g(0)); for (const [h, k, s] of [[6, 7, 1], [9, 10, -1]]) { q1.copy(qh).multiply(g(h)); q2.copy(q1).multiply(g(k)); let y = P.y + v.set(0.11 * s, 0, 0).applyQuaternion(qh).y; y += v.set(0, -T, 0).applyQuaternion(q1).y; y += v.set(0, -C, 0).applyQuaternion(q2).y; a = Math.min(a, y); } this.apply(P, 0); b = Math.min(b, this.low()); }
    return (this.lifts[name] = this.footY + Math.max(0, a - 0.055) * this.hipY / 0.898 * 0.4 - b);
  }
  // speed: metres a second. talk: 0..1, hands and weight of somebody speaking (only when standing). ease: seconds to change pace
  update(dt, { speed = 0, talk = 0, ease = 0.25 } = {}) {
    this.t += dt; this.speed += (speed - this.speed) * (1 - Math.exp(-dt / Math.max(ease, 1e-3))); const v = this.speed / Math.max(this.k, 0.05), W = MO.mix(v), w = W.idle; let l = 0; for (const k of ['slow', 'walk', 'jog', 'run']) l += this.liftOf(k) * W[k] * (1 - w); if (w > 0) l += (this.liftOf('idle') * (1 - talk) + this.liftOf('talk') * talk) * w;
    MO.gait(this.P, this.st, v, dt, this.t, talk); this.apply(this.P, l);
  }
  // one recording at a moment of its own, 0..1
  at(name, u) { const l = this.liftOf(name); MO.clear(this.P); MO.add(this.P, name, u, 1); this.apply(MO.finish(this.P), l); }
}
export async function loadHuman() {
  if (!(await MO.loadMotion())) throw new Error('human: mdl/motion.bin did not load');
  return {
    clips: ['slow', 'walk', 'jog', 'run', 'idle', 'talk', 'swim', 'up'], on: (model, o) => new Walker(model, o),
    // metres a second at which each walking clip was recorded, for a person with 0.90 m from ankle to hip
    pace: (n) => MO.clip(n).v, length: (n) => MO.clip(n).d,
    clip(model, name, { fps = 30, map } = {}) {
      const w = new Walker(model, { map }), c = MO.clip(name), n = Math.round(c.d * fps), T = [], tr = new Map(), hp = []; const bones = [...w.rest.keys()]; bones.forEach((b) => tr.set(b, []));
      for (let i = 0; i <= n; i++) { w.at(name, c.loop ? (i % n) / n : i / n); T.push(i / fps); bones.forEach((b) => tr.get(b).push(...b.quaternion.toArray())); hp.push(...w.B.pelvis.position.toArray()); }
      for (const [b, r] of w.rest) { b.quaternion.copy(r.l); b.position.copy(r.p); } model.updateMatrixWorld(true);
      return new THREE.AnimationClip(name, c.d, [...bones.map((b) => new THREE.QuaternionKeyframeTrack(b.uuid + '.quaternion', T, tr.get(b))), new THREE.VectorKeyframeTrack(w.B.pelvis.uuid + '.position', T, hp)]);
    },
  };
}
