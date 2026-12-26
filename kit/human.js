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
const JN = ['hips', 'neck', 'shL', 'elL', 'shR', 'elR', 'hpL', 'knL', 'anL', 'hpR', 'knR', 'anR'], PA = { neck: 'hips', shL: 'hips', shR: 'hips', elL: 'shL', elR: 'shR', knL: 'hpL', knR: 'hpR', anL: 'knL', anR: 'knR' };
// what each joint is called in the usual skeletons (prefixes such as "mixamorig:" are ignored)
const LR = (l, r) => [l, r], side = (k, a) => a.map((s) => new RegExp('^(' + s + ')$', 'i'));
const WORDS = {
  pelvis: side(0, ['hips', 'pelvis', 'hip']), neck: side(0, ['neck', 'neck_?0?1', 'neck1']), head: side(0, ['head']),
  shL: side(0, ['leftarm', 'upperarm_l', 'leftupperarm', 'l_upperarm', 'upper_arm\\.?l']), shR: side(0, ['rightarm', 'upperarm_r', 'rightupperarm', 'r_upperarm', 'upper_arm\\.?r']),
  elL: side(0, ['leftforearm', 'lowerarm_l', 'leftlowerarm', 'l_forearm', 'forearm\\.?l']), elR: side(0, ['rightforearm', 'lowerarm_r', 'rightlowerarm', 'r_forearm', 'forearm\\.?r']),
  haL: side(0, ['lefthand', 'hand_l', 'l_hand', 'hand\\.?l']), haR: side(0, ['righthand', 'hand_r', 'r_hand', 'hand\\.?r']),
  hpL: side(0, ['leftupleg', 'thigh_l', 'leftupperleg', 'l_thigh', 'thigh\\.?l']), hpR: side(0, ['rightupleg', 'thigh_r', 'rightupperleg', 'r_thigh', 'thigh\\.?r']),
  knL: side(0, ['leftleg', 'calf_l', 'leftlowerleg', 'l_calf', 'l_shin', 'shin\\.?l']), knR: side(0, ['rightleg', 'calf_r', 'rightlowerleg', 'r_calf', 'r_shin', 'shin\\.?r']),
  anL: side(0, ['leftfoot', 'foot_l', 'l_foot', 'foot\\.?l']), anR: side(0, ['rightfoot', 'foot_r', 'r_foot', 'foot\\.?r']),
};
const SPINE = /^(spine(_?0?\d)?|chest|upperchest|spine\.\d+)$/i, clean = (s) => s.replace(/^.*[:|]/, '').replace(/^mixamorig\d*/i, '').replace(/^(j_bip_[clr]_|bip0?1_?)/i, '');

class Walker {
  constructor(model, { map = {}, lock = true } = {}) {
    this.model = model; this.lock = lock; this.P = MO.pose(); this.st = {}; this.t = Math.random() * 60; this.speed = 0; model.updateMatrixWorld(true);
    const all = []; model.traverse((o) => { if (o.isBone || o.isObject3D) all.push(o); }); const B = {}; for (const k in WORDS) B[k] = map[k] ? all.find((o) => o.name === map[k]) : all.find((o) => WORDS[k].some((r) => r.test(clean(o.name))));
    for (const k of ['pelvis', 'shL', 'shR', 'elL', 'elR', 'hpL', 'hpR', 'knL', 'knR']) if (!B[k]) throw new Error(`human: no bone found for "${k}". Pass { map: { ${k}: 'name' } }. Bones: ` + all.filter((o) => o.isBone).map((o) => o.name).join(', '));
    this.spine = []; for (let o = B.neck || B.shL.parent; o && o !== B.pelvis; o = o.parent) if (SPINE.test(clean(o.name))) this.spine.unshift(o);
    const root = model.matrixWorld.clone().invert(), rq = Q().setFromRotationMatrix(new THREE.Matrix4().extractRotation(model.matrixWorld)).invert(), pos = (o) => V().setFromMatrixPosition(o.matrixWorld).applyMatrix4(root), rot = (o) => { const p = V(), q = Q(), s = V(); o.matrixWorld.decompose(p, q, s); return rq.clone().multiply(q); };
    const l = pos(B.hpL).sub(pos(B.hpR)).setY(0).normalize(), f = l.clone().cross(UP); this.yaw = Q().setFromAxisAngle(UP, Math.atan2(f.x, f.z)); this.yawI = this.yaw.clone().invert();          // which way it faces
    this.B = B; this.rest = new Map(); this.al = {}; const keep = (o) => o && this.rest.set(o, { w: rot(o), l: o.quaternion.clone(), p: o.position.clone() }); Object.values(B).forEach(keep); this.spine.forEach(keep);
    const dir = (a, b) => pos(b).sub(pos(a)).applyQuaternion(this.yawI).normalize(), arc = (a, b) => (a && b ? Q().setFromUnitVectors(dir(a, b), DOWN) : Q());
    this.al = { shL: arc(B.shL, B.elL), shR: arc(B.shR, B.elR), elL: arc(B.elL, B.haL), elR: arc(B.elR, B.haR), hpL: arc(B.hpL, B.knL), hpR: arc(B.hpR, B.knR), knL: arc(B.knL, B.anL), knR: arc(B.knR, B.anR) };
    this.hipY = pos(B.pelvis).y - (B.anL ? Math.min(pos(B.anL).y, pos(B.anR).y) : 0); const sc = V(); model.getWorldScale(sc); this.k = this.hipY * sc.y / 0.87; this.footY = B.anL ? Math.min(pos(B.anL).y, pos(B.anR).y) : 0; this.pos = pos; this.root = root;
  }
  // world turn of a bone's parent as it stands now, in the model's own frame
  pw(o) { const q = Q(); for (let p = o.parent; p && p !== this.model; p = p.parent) q.premultiply(p.quaternion); return q; }
  put(o, S, A) { if (!o) return; const w = this.yaw.clone().multiply(S); if (A) w.multiply(A); w.multiply(this.yawI).multiply(this.rest.get(o).w); o.quaternion.copy(this.pw(o).invert().multiply(w)); }
  // P: a pose from js/motion.js
  apply(P, lock = this.lock) {
    const q = P.q, S = {}, B = this.B; JN.forEach((n, j) => { S[n] = Q().set(q[j * 4], q[j * 4 + 1], q[j * 4 + 2], q[j * 4 + 3]); if (PA[n] && !(n === 'hpL' || n === 'hpR')) S[n].premultiply(S[PA[n]]); });
    const I = Q(), part = (k) => I.clone().slerp(S.hips, k); this.put(B.pelvis, part(0.35)); this.spine.forEach((o, i) => this.put(o, part(0.35 + 0.65 * (i + 1) / this.spine.length)));
    if (B.neck) { this.put(B.neck, S.hips.clone().slerp(S.neck, 0.45)); if (B.head) this.put(B.head, S.hips.clone().slerp(S.neck, 0.8)); }
    for (const s of ['L', 'R']) { this.put(B['sh' + s], S['sh' + s], this.al['sh' + s]); this.put(B['el' + s], S['el' + s], this.al['el' + s]); this.put(B['hp' + s], S['hp' + s], this.al['hp' + s]); this.put(B['kn' + s], S['kn' + s], this.al['kn' + s]); this.put(B['an' + s], S['an' + s]); }
    const pel = B.pelvis, r = this.rest.get(pel), off = V(P.x, P.y, 0).multiplyScalar(this.hipY / 0.87).applyQuaternion(this.yaw), toP = (v) => { const m = new THREE.Matrix4().copy(this.model.matrixWorld).invert().multiply(pel.parent.matrixWorld).invert(); return v.transformDirection.call(v.clone(), m).multiplyScalar(v.length() * V().setFromMatrixScale(m).y); };
    pel.position.copy(r.p); this.model.updateMatrixWorld(true);
    if (lock && B.anL) { const root = this.model.matrixWorld.clone().invert(), y = Math.min(V().setFromMatrixPosition(B.anL.matrixWorld).applyMatrix4(root).y, V().setFromMatrixPosition(B.anR.matrixWorld).applyMatrix4(root).y); off.y = this.footY - y; }       // the lower foot stands on the ground
    if (off.lengthSq() > 1e-12) pel.position.add(toP(off)); this.model.updateMatrixWorld(true);
  }
  // speed: metres a second. talk: 0..1, hands and weight of somebody speaking (only when standing). ease: seconds to change pace
  update(dt, { speed = 0, talk = 0, ease = 0.25 } = {}) { this.t += dt; this.speed += (speed - this.speed) * (1 - Math.exp(-dt / Math.max(ease, 1e-3))); MO.gait(this.P, this.st, this.speed / Math.max(this.k, 0.05), dt, this.t, talk); this.apply(this.P, this.lock && this.speed / this.k < 2.4); }
  // one recording at a moment of its own, 0..1
  at(name, u) { MO.clear(this.P); MO.add(this.P, name, u, 1); this.apply(MO.finish(this.P), name !== 'jog' && name !== 'run' && name !== 'up' && name !== 'swim'); }
}
export async function loadHuman() {
  if (!(await MO.loadMotion())) throw new Error('human: mdl/motion.bin did not load');
  return {
    clips: ['slow', 'walk', 'jog', 'run', 'idle', 'talk', 'swim', 'up'], on: (model, o) => new Walker(model, o),
    // metres a second at which each walking clip was recorded, for a person with 0.87 m from ankle to hip
    pace: (n) => MO.clip(n).v, length: (n) => MO.clip(n).d,
    clip(model, name, { fps = 30, map } = {}) {
      const w = new Walker(model, { map }), c = MO.clip(name), n = Math.round(c.d * fps), T = [], tr = new Map(), hp = []; const bones = [...w.rest.keys()]; bones.forEach((b) => tr.set(b, []));
      for (let i = 0; i <= n; i++) { w.at(name, c.loop ? (i % n) / n : i / n); T.push(i / fps); bones.forEach((b) => tr.get(b).push(...b.quaternion.toArray())); hp.push(...w.B.pelvis.position.toArray()); }
      for (const [b, r] of w.rest) { b.quaternion.copy(r.l); b.position.copy(r.p); } model.updateMatrixWorld(true);
      return new THREE.AnimationClip(name, c.d, [...bones.map((b) => new THREE.QuaternionKeyframeTrack(b.uuid + '.quaternion', T, tr.get(b))), new THREE.VectorKeyframeTrack(w.B.pelvis.uuid + '.position', T, hp)]);
    },
  };
}
