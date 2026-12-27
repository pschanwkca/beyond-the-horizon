// A whole person in one call: anatomy, skin, eyes, hair, clothes or the spacesuit, moving the way people were recorded moving.
//
//   import { loadPerson } from './kit/character/person.js';
//   const p = await loadPerson('lyra');              // 'vega' (a man) or 'lyra' (a woman)
//   scene.add(p.root);
//   each frame:  p.update(dt, { speed: 1.4 });       // metres a second. Standing, strolling, walking, jogging and running blend by themselves
//   more:        { talk: 1 }                         // he or she is speaking: hands, weight, jaw
//                { ground: (x, z) => height }        // world height under a foot: every step finds the real ground, uphill, on stones, on stairs
//                { look: [x, y] }                    // turn the head, radians
//   p.suit(true); p.visor(true);                     // into the spacesuit; gold visor up
//   p.shade(scene, (x, z) => height);                // the dark under the soles, once; it follows by itself
//
// How it works, and how to do the same on another skeleton: README.md in this folder.
import * as THREE from 'three';
import { loadBodies, dress } from '../../js/body.js';
import { backbone } from '../../js/cast.js';
import { cue, hush } from '../../js/speech.js';
import * as MO from '../../js/motion.js';
import { contactShade } from '../../js/contact.js';

const G = (x = 0, y = 0, z = 0, p) => { const g = new THREE.Group(); g.position.set(x, y, z); p && p.add(g); return g; }, named = (o, n) => { o.name = n; return o; };
// thirteen joints that the motion moves (fingers, neck, collar bones and toes follow by themselves). Measured on the two bodies: hip 0.95 m, thigh 0.46, shin 0.44, upper arm 0.30, forearm 0.30
export function skeleton() {
  const root = named(G(), 'person'), body = named(G(0, 0, 0, root), 'body'), hips = named(G(0, 0.95, 0, body), 'hips'), spine = backbone(hips), top = spine.top, neck = named(G(0, 0.66, 0, top), 'neck'), headJ = named(G(0, 0, 0, neck), 'head');
  const arm = (s, n) => { const off = named(G(0.205 * s, 0.52, 0, top), 'clavicle' + n); off.rotation.z = 0.05 * s; const sh = named(G(0, 0, 0, off), 'upperArm' + n), el = named(G(0, -0.30, 0, sh), 'foreArm' + n), hand = named(G(0, -0.30, 0, el), 'hand' + n); return { off, sh, up: sh, el, fo: el, hand, side: s }; };
  const leg = (s, n) => { const hp = named(G(0.11 * s, 0, 0, hips), 'thigh' + n), kn = named(G(0, -0.46, 0, hp), 'shin' + n), an = named(G(0, -0.44, 0, kn), 'foot' + n); return { hp, th: hp, kn, sh: kn, an }; };
  return { root, body, hips, spine, top, sp1: spine.sp1, sp2: spine.sp2, neck, headJ, armL: arm(1, 'L'), armR: arm(-1, 'R'), legL: leg(1, 'L'), legR: leg(-1, 'R') };
}

export async function loadPerson(who = 'vega') {
  const [, m] = await Promise.all([loadBodies(), MO.loadMotion()]); if (!m) throw new Error('mdl/motion.bin did not load');
  const rig = skeleton(), real = dress(rig, who), P = MO.pose(), st = {}, F = real.face, q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), n = new THREE.Vector3(); let t = Math.random() * 40, speed = 0, suited = false;
  const add = (o, x, y, z, k = 1) => { if (k > 0.001) o.quaternion.slerp(q.setFromEuler(e.set(x, y, z)), Math.min(1, k)); };
  // a face is never still: blinks at uneven times, eyes that jump and rest, a jaw that follows speech
  const f = { next: 1.5, b: 0, jaw: 0, gt: 0, gx: 0, gy: 0, x: 0, y: 0 };
  const alive = (dt, say) => {
    f.next -= dt; if (f.next < 0) { f.b = 1; f.next = Math.random() < 0.16 ? 0.30 : 2 + Math.random() * 4.2; } f.b = Math.max(0, f.b - dt / 0.20); F.x = -0.14 + 1.14 * (f.b > 0 ? Math.pow(Math.sin(Math.PI * Math.pow(1 - f.b, 0.72)), 0.8) : 0);
    const s = t * 11.3 + Math.sin(t * 3.1) * 2.1 + Math.sin(t * 1.3) * 1.7, open = say > 0.02 ? say * 0.72 * (0.10 + 0.90 * Math.pow(Math.abs(Math.sin(s * 0.5)), 1.4) * (0.45 + 0.55 * Math.abs(Math.sin(t * 2.37 + 1)))) : 0; f.jaw += (open - f.jaw) * (1 - Math.exp(-26 * dt)); F.y = f.jaw;
    f.gt -= dt; if (f.gt < 0) { f.gt = 0.35 + Math.random() * 1.9; f.gx = (Math.random() - 0.5) * 0.17; f.gy = (Math.random() - 0.5) * 0.09; } const k = 1 - Math.exp(-38 * dt); f.x += (f.gx - f.x) * k; f.y += (f.gy - f.y) * k; F.z = f.x; F.w = f.y;
  };
  const me = { root: rig.root, rig, parts: real.parts, st,
    suit(on) { suited = !!on; real.set({ suit: suited, helmet: suited }); real.joints(suited); },
    // a line of Cantonese on the lips; who: '維加' or '萊拉'
    say(text, dur) { cue(who === 'lyra' ? '萊拉' : '維加', text, dur); }, hush() { hush(who); },
    visor(up) { real.set({ up: !!up }); },
    shade(scene, ground = () => rig.root.position.y) { const C = contactShade(scene); C.mesh.matrixAutoUpdate = false; C.mesh.updateMatrixWorld = () => C.update(rig, ground, { boot: suited ? 1.18 : 1, k: rig.root.visible && rig.root.parent ? 1 : 0 }); return (me.dark = C); },
    // speed: metres a second. feet: false leaves them where the recording had them
    update(dt, o = {}) {
      t += dt; speed += ((o.speed || 0) - speed) * (1 - Math.exp(-dt / 0.22)); if (st.ik && st.ik.off) { rig.body.position.y -= st.ik.off; st.ik.off = 0; }
      MO.gait(P, st, speed, dt, t, o.talk || 0); MO.apply(rig, P, 1, 0xfff, 0.55); rig.hips.position.y = P.y; rig.body.position.x = P.x;
      const idle = Math.max(0, 1 - speed / 0.5), br = Math.sin(t * 1.6) * 0.012 * idle; e.setFromQuaternion(rig.neck.quaternion); const [lx, ly] = o.look || [0, 0]; add(rig.neck, e.x + ly + Math.sin(t * 0.17) * 0.04 * idle, e.y + lx + Math.sin(t * 0.21) * 0.10 * idle, e.z);
      rig.armL.sh.rotation.z += br; rig.armR.sh.rotation.z -= br; if (suited) { rig.armL.el.rotation.x -= 0.16; rig.armR.el.rotation.x -= 0.16; }                        // a pressurised sleeve never hangs quite straight
      if (o.ground && o.feet !== false) { rig.root.updateMatrixWorld(); const y0 = rig.root.getWorldPosition(v).y, x0 = v.x, z0 = v.z, a = rig.root.rotation.y, c = Math.cos(a), s = Math.sin(a), wx = (x, z) => x0 + x * c + z * s, wz = (x, z) => z0 - x * s + z * c, H = (x, z) => o.ground(wx(x, z), wz(x, z));
        MO.plant(rig, st, { dt, k: 1 - Math.min(1, Math.max(0, (speed - 3.2) / 2)) * 0.6, rise: (x, z) => H(x, z) - y0, tilt: (x, z, out) => out.set(H(x - 0.08, z) - H(x + 0.08, z), 0.16, H(x, z - 0.08) - H(x, z + 0.08)).normalize() }); }
      alive(dt, o.talk || 0); real.follow(dt, t, st, F);
    },
    // one recording at a moment of its own (0..1): 'up' is getting up off the ground
    at(name, u) { MO.clear(P); MO.add(P, name, u, 1); MO.finish(P); MO.apply(rig, P, 1); rig.hips.position.y = P.y; rig.body.position.x = P.x; if (st.ik) st.ik.off = 0; rig.body.position.y = 0; alive(1 / 60, 0); real.follow(1 / 60, t, st, F); },
  };
  me.suit(false); return me;
}
