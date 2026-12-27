import { createPost } from './post.js';
// Beyond the Horizon · finale: Earth inside the Wanderer's tidal-disruption radius, then open space.
// The planet is drawn out into a spindle and then a stream; the crust breaks along its own plate boundaries and
// rides apart on the mantle; sea and air leave first, from both ends. All of it moves as a simulation of it moved
// (js/breakup.js). It is shown 133 times faster than it would happen; afterwards the clock runs at ×1 again and
// the hero is free to fly along what is left. Units: 1 = 1000 km.
import * as THREE from 'three';
import { smooth, lerp, clamp } from './util.js';
import { BH_DIR, MOON_DIR, MARS_DIR } from './doomsky.js';
import { createHighSky } from './highsky.js';
import { createPlayer } from './player.js';
import { earthMaterial, siteQuaternion, SUN_LOCAL } from './earth.js';
import { airShell } from './air.js';
import { createGround } from './ground.js';
import { createBreakup } from './breakup.js';
import { loadAsteroids, asteroidMat } from './craft.js';
import { VIS } from './flight.js';
import { rockGeo } from './rock.js';

const RE = 6.371;
export const FIN_LEN = 31, FIN_CUT = 6.2;            // seconds of cutscene; the first cut
const CUT = FIN_CUT, SIM = (T) => 0.42 + 0.165 * (T - CUT);      // the wide shot, and the simulation's clock (1 = 805 s)
const RATE_CINE = 1, RATE_FREE = 1 / 133;

export function createFinale(renderer) {
  const post = createPost(renderer); post.look({ bloom: 0.34, thr: 1.1, vig: 0.32, grain: 0.03, split: 0.5 });
  const far = new THREE.Scene(), near = new THREE.Scene();
  const camFar = new THREE.PerspectiveCamera(50, 1, 0.01, 5000);
  const camNear = new THREE.PerspectiveCamera(50, 1, 0.1, 9000);
  const A = BH_DIR.clone();                         // Earth -> black hole

  const sky = createHighSky(null, 3000); far.add(sky.g); sky.update(0, 1, new THREE.Quaternion(), { pad: new THREE.Vector3(), bh: BH_DIR, moon: MOON_DIR, sun: SUN_LOCAL, mars: MARS_DIR }); sky.stars = 1; sky.px = Math.min(2, renderer.getPixelRatio()) * 1.05;
  const su = { uT: sky.U.uT, uFlash: { value: 0 } };

  // the real Earth (day map, night lights, clouds), fault lines opening where the tide pulls hardest
  const eMat = earthMaterial({ cracks: true }); eMat.uniforms.uA.value.copy(A); eMat.uniforms.uSun.value.copy(SUN_LOCAL);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(RE, 256, 128), eMat); earth.quaternion.copy(siteQuaternion()); far.add(earth);
  eMat.uniforms.uL2.value.copy(A); eMat.uniforms.uL2C.value.set(0.62, 0.42, 0.27);
  // the same air, coast and cloud the climb ended with (its shaders think in kilometres)
  const airS = airShell(RE, { mie: 30, mieC: [1, 0.86, 0.72] }), airB = airShell(RE, { mie: 34, mieC: [1, 0.80, 0.60], tint: [0.60, 0.43, 0.30], veil: false }); airS.material.uniforms.uSun.value.copy(SUN_LOCAL); airB.material.uniforms.uSun.value.copy(A); airS.renderOrder = 6; airB.renderOrder = 7; far.add(airS, airB);
  const gRoot = new THREE.Group(); gRoot.scale.setScalar(0.001); far.add(gRoot); const ground = createGround(gRoot, RE * 1000); ground.U.uKm.value = 1000;
  const rnd = () => Math.random();
  const sun = new THREE.DirectionalLight(0xfff2e4, 2.2); sun.position.copy(SUN_LOCAL).multiplyScalar(100); far.add(sun);
  far.add(new THREE.AmbientLight(0x402018, 0.5)); const fBH = new THREE.DirectionalLight(0xffd8b0, 0.9); fBH.position.copy(A).multiplyScalar(100); far.add(fBH);

  // ---------- near layer: the hero, and in open space the rubble drifting around him ----------
  const hero = createPlayer(near, { noShadow: true }); hero.setSuit(true); hero.setRocket(true); hero.heal(); hero.st.mode = 'fly';
  const nHemi = new THREE.HemisphereLight(0xffb080, 0x301008, 1.1); near.add(nHemi);
  const rim = new THREE.DirectionalLight(0xffa060, 2); rim.position.set(0, -5, 3); near.add(rim);
  const nSun = new THREE.DirectionalLight(0xfff4ea, 0); nSun.position.copy(SUN_LOCAL).multiplyScalar(50); near.add(nSun, nSun.target);
  const nBH = new THREE.DirectionalLight(0xdce6ff, 0); nBH.position.copy(A).multiplyScalar(50); near.add(nBH, nBH.target);   // the hole's accretion glare
  const nLava = new THREE.DirectionalLight(0xff7a2c, 0); near.add(nLava, nLava.target);      // and the river of rock beside him
  const BOX = 520, RN = 80;
  const rubGeo = rockGeo(311, { detail: 2, sharp: 0.9, flat: 0.2 });
  const rubMat = asteroidMat({ color: 0x9a8c7e, hot: 0.8, tile: 0.9 });
  const rub = new THREE.InstancedMesh(rubGeo, rubMat, RN); rub.visible = false; rub.frustumCulled = false; near.add(rub); loadAsteroids().then((g) => (rub.geometry = g[0])).catch(() => {});
  const rb = Array.from({ length: RN }, () => ({ p: new THREE.Vector3((rnd() - 0.5) * BOX, (rnd() - 0.5) * BOX, (rnd() - 0.5) * BOX), v: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(3), s: 0.2 + Math.pow(rnd(), 3) * 7, r: new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6), w: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5), hit: false, near: false }));
  const UPV = new THREE.Vector3(0, 1, 0), sh = new THREE.Vector3();
  const CHEST = new THREE.Vector3(0, 1, 0), fwdV = new THREE.Vector3(), bu = new THREE.Vector3(), bw = new THREE.Vector3(), rel = new THREE.Vector3(), rvi = new THREE.Vector3();
  // a piece that has drifted out behind comes back in ahead: flying fast you weave through a stream of it,
  // and now and then one is dead in your path
  let aimT = 4;
  function respawnAhead(r) {
    bu.set(0, 1, 0).cross(fwdV); if (bu.lengthSq() < 1e-4) bu.set(1, 0, 0); bu.normalize(); bw.crossVectors(fwdV, bu);
    const aimed = r.s > 1.2 && aimT <= 0;               // one in your path every few seconds, never a wall of them
    if (aimed) aimT = 3.5 + rnd() * 3.5;
    const a = rnd() * Math.PI * 2, rad = aimed ? rnd() * (r.s * 0.6 + 0.8) : r.s + 7 + Math.pow(rnd(), 0.8) * 170;
    r.p.copy(fwdV).multiplyScalar(BOX * 0.48 * (0.8 + 0.2 * rnd())).addScaledVector(bu, Math.cos(a) * rad).addScaledVector(bw, Math.sin(a) * rad).add(CHEST);
    r.v.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(aimed ? 0.5 : 3); r.hit = r.near = false;
  }
  const DN = 500, dp = new Float32Array(DN * 3), ds = [];
  for (let i = 0; i < DN; i++) ds.push(new THREE.Vector3((rnd() - 0.5) * 120, (rnd() - 0.5) * 120, (rnd() - 0.5) * 120));
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const motes = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xd8c0a8, size: 0.12, transparent: true, opacity: 0.6, depthWrite: false })); motes.visible = false; motes.frustumCulled = false; near.add(motes);

  let T = 0, broke = false, hk = 150, freeOn = false;
  const freePos = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  const tmp = new THREE.Vector3(), rv = new THREE.Vector3();
  const side = new THREE.Vector3().crossVectors(A, new THREE.Vector3(0, 1, 0)).normalize();
  const horiz = new THREE.Vector3(A.x, 0, A.z).normalize();
  const up2 = new THREE.Vector3(0, 1, 0).addScaledVector(A, -A.y).normalize();   // 'up' at right angles to the line to the hole

  const brk = createBreakup(far, { A, up: up2.clone().negate(), RE, sun: SUN_LOCAL, quat: siteQuaternion() }); const want = () => brk.load().catch((e) => console.warn(e)); setTimeout(want, 9000); let pxs = 400;      // built while he is still in the street
  function begin(altKm) {
    want();
    T = 0; broke = false; freeOn = false; hk = Math.max(100, altKm);
    earth.visible = true; brk.set(-1); eMat.uniforms.uBreak.value = eMat.uniforms.uTau.value = 0; rub.visible = motes.visible = false;
    eMat.uniforms.uStretch.value = 0; eMat.uniforms.uCrack.value = 0; nSun.intensity = nLava.intensity = 0; nHemi.intensity = 1.1; rim.intensity = 2;
    nHemi.color.set(0xffb080); nHemi.groundColor.set(0x301008); nBH.intensity = 0;
  }

  // advance the break-up by sim-seconds `dt` (cutscene time)
  function simulate(dt) {
    T += dt;
    eMat.uniforms.uCrack.value = 0.42 * smooth(0.5, CUT, T); broke = T >= CUT; earth.visible = !broke || !brk.ready; brk.set(broke ? SIM(T) : -1, su.uT.value, pxs);
  }

  // the shots of the break-up, in the simulation's own axes: x to the hole, y down the picture, z to the Sun's side. [second, camera x y z, looking at x y z, lens]
  const SHOTS = [
    [[CUT, -30.5, -5.5, 16.5, 62.9, 1.8, -7.3, 36], [13.4, -27.0, -3.0, 13.2, 67.7, 2.0, -8.6, 37]],
    [[13.4, -1.5, -5.3, 6.1, 26, -14, -18, 55], [17.4, -1.0, -4.0, 5.6, 26, -20, -14, 55], [21.0, -0.6, -3.4, 5.4, 26, -26, -10, 55]],
    [[21.0, -44, -4, 46, 30, 1, 19, 40], [31.5, -92, 1, 110, -12, 0, 72, 44]],
  ];
  const WX = new THREE.Vector3(), WY = new THREE.Vector3(), WZ = new THREE.Vector3(), tmp2 = new THREE.Vector3(), key = new Array(7); let pull = 0;
  function shot(T) {
    brk.W.extractBasis(WX, WY, WZ); let S = SHOTS[0]; for (const s of SHOTS) if (T >= s[0][0]) S = s;
    let i = 0; while (i < S.length - 2 && T > S[i + 1][0]) i++; const a = S[i], b = S[i + 1], u = clamp((T - a[0]) / (b[0] - a[0]), 0, 1), p = S[i - 1] || a, n = S[i + 2] || b;      // eased by its neighbours, so the move never stops inside a shot
    for (let k = 1; k < 8; k++) { const m0 = (b[k] - p[k]) / (b[0] - p[0] || 1) * (b[0] - a[0]), m1 = (n[k] - a[k]) / (n[0] - a[0] || 1) * (b[0] - a[0]), u2 = u * u, u3 = u2 * u; key[k - 1] = (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * m1; }
    const at = (o, x, y, z) => o.set(0, 0, 0).addScaledVector(WX, x).addScaledVector(WY, y).addScaledVector(WZ, z), sh = 0.004 * (S === SHOTS[1] ? 1 : 0); at(camFar.position, key[0], key[1], key[2]); camFar.up.copy(WY).negate(); camFar.lookAt(at(tmp, key[3] + 30 * sh * Math.sin(T * 7.1), key[4] + 30 * sh * Math.sin(T * 9.3 + 1), key[5])); camFar.fov = key[6];
  }
  // hold: the climb's own world is still in the picture, only the clock runs here
  function update(dt, t, hold = false) {
    su.uT.value = t; eMat.uniforms.uT.value = t;
    simulate(dt * RATE_CINE); if (hold) return T;
    // camera. Over his shoulder first; then a long lens behind the planet with the hole beyond it; down along the rifts; and back until all of it is in the picture
    const first = T < CUT; pull = first ? 0 : 1; const hero0 = tmp2.set(0, RE + hk / 1000, 0);
    if (first) { camFar.position.copy(hero0).addScaledVector(horiz, -0.004); camFar.position.y += 0.0015; camFar.up.set(0, 1, 0); camFar.lookAt(tmp.copy(hero0).addScaledVector(horiz, 1).setY(hero0.y + Math.tan(Math.asin(A.y) - 0.05))); camFar.fov = camNear.fov = 82; }
    else shot(T);
    brk.eye(camFar.position);
    const ag = 1 - smooth(CUT + 0.8, CUT + 3.8, T); airS.visible = airB.visible = ag > 0.01; for (const o of [airS, airB]) { const u = o.material.uniforms; u.uC.value.copy(camFar.position).multiplyScalar(1 / RE); u.uV.value = ag; } airS.material.uniforms.uGain.value = 1.1 * ag; airB.material.uniforms.uGain.value = 0.42 * ag;
    gRoot.visible = first; ground.U.uFade.value = 1; if (gRoot.visible) ground.update(t, hk, 0.02);
    // near layer: the hero, only in the first shot
    hero.root.visible = first;
    if (hero.root.visible) {
      hero.st.thrust = 0.15; hero.animate(dt, t, 0);
      camNear.quaternion.copy(camFar.quaternion);
      camNear.position.set(1.3, 1.5, 5.6).applyQuaternion(camFar.quaternion);
      hero.root.position.set(0, -0.2, 0);
      hero.root.quaternion.copy(camFar.quaternion);
      hero.root.rotateY(Math.PI); hero.root.rotateX(0.25);   // facing away from us, looking down at Earth
    }
    return T;
  }

  // ---------- open space ----------
  function startFree(pos) {
    freeOn = true; airS.visible = airB.visible = gRoot.visible = false; brk.W.extractBasis(WX, WY, WZ); freePos.set(0, 0, 0).addScaledVector(WX, -1.6).addScaledVector(WY, 0.6).addScaledVector(WZ, 6.3); if (pos) freePos.copy(pos); nLava.position.copy(WZ).multiplyScalar(-50).addScaledVector(WY, 12); nLava.intensity = 1.5;
    hero.root.visible = true; hero.root.position.set(0, 0, 0); hero.root.quaternion.identity();
    rub.visible = motes.visible = true; nSun.intensity = 3.2; nHemi.intensity = 0.45; rim.intensity = 0.7;
    nHemi.color.set(0x9aa7bc); nHemi.groundColor.set(0x3a1a0e); nBH.intensity = 0.7;   // starlight above, the glow of the debris below
    su.uFlash.value = 0;
  }
  // jump straight to open space (a checkpoint after the break-up)
  function skipToFree() { begin(100); for (let i = 0; i < FIN_LEN * 10; i++) simulate(0.1); startFree(); }

  // fl: a FreeFlight in space mode (metres); camOff: near-camera offset from the hero's chest
  // ev (optional): { hit(r), near(r) } — rubble against the hero's chest
  function updateFree(fl, dt, t, camOff, ev) {
    su.uT.value = t;
    simulate(dt * RATE_FREE);
    freePos.addScaledVector(fl.vel, dt * 1e-6);
    // rubble around the hero, in the compressed frame so fast flight still reads
    const k = fl.visK; rv.copy(fl.vel).multiplyScalar(-k);
    const fast = rv.lengthSq() > 40 * 40; if (fast) fwdV.copy(rv).normalize().negate();
    aimT -= fast ? dt : 0;
    for (let i = 0; i < RN; i++) {
      const r = rb[i]; r.p.addScaledVector(rv, dt).addScaledVector(r.v, dt);
      let out = false;
      for (const ax of ['x', 'y', 'z']) { if (r.p[ax] > BOX / 2) { r.p[ax] -= BOX; out = true; } else if (r.p[ax] < -BOX / 2) { r.p[ax] += BOX; out = true; } }
      if (out && fast) respawnAhead(r);
      if (ev) {
        const d = r.p.distanceTo(CHEST);
        if (!r.hit && d < r.s * 0.85 + 0.9) { r.hit = true; ev.hit && ev.hit(r); }
        else if (!r.near && fast && d < r.s + 9) { r.near = true; ev.near && ev.near(r); }
      }
      r.r.x += r.w.x * dt * 0.4; r.r.y += r.w.y * dt * 0.4;
      // a rock about to pass through the lens is simply not drawn: a screen-filling polygon reads as a glitch
      const dc = r.p.distanceTo(camNear.position), hide = smooth(r.s + 1.5, r.s + 6, dc);
      q.setFromEuler(r.r); sc.setScalar(r.s * hide); m4.compose(r.p, q, sc); rub.setMatrixAt(i, m4);
    }
    rub.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < DN; i++) {
      const s = ds[i]; s.addScaledVector(rv, dt);
      for (const ax of ['x', 'y', 'z']) { if (s[ax] > 60) s[ax] -= 120; else if (s[ax] < -60) s[ax] += 120; }
      dp[i * 3] = s.x; dp[i * 3 + 1] = s.y; dp[i * 3 + 2] = s.z;
    }
    dg.attributes.position.needsUpdate = true;
    // over the right shoulder, so whatever you are flying toward sits beside the hero, not behind him
    const L = camOff.length(); sh.copy(camOff).negate().cross(UPV); if (sh.lengthSq() < 1e-6) sh.set(1, 0, 0);
    sh.normalize().multiplyScalar(0.22 * L).addScaledVector(UPV, 0.05 * L);
    camNear.position.copy(camOff).add(CHEST).add(sh); camNear.up.set(0, 1, 0); camNear.lookAt(tmp.copy(CHEST).add(sh)); camFar.up.set(0, 1, 0);
    sync();
  }
  function sync() { camFar.up.set(0, 1, 0); camFar.position.copy(freePos).addScaledVector(camNear.position, 1e-6); camFar.quaternion.copy(camNear.quaternion); }
  // rubble that will pass close in the next couple of seconds (for the red warning rings)
  function threats(out) {
    out.length = 0;
    for (const r of rb) {
      if (r.s < 0.9 || r.hit) continue;
      rel.subVectors(r.p, CHEST); rvi.copy(rv).add(r.v);
      const v2 = rvi.lengthSq(); if (v2 < 100) continue;
      const tc = -rel.dot(rvi) / v2; if (tc <= 0 || tc > 2.6) continue;
      if (rel.addScaledVector(rvi, tc).length() < r.s + 2.5) out.push({ p: r.p, tc });
    }
    return out;
  }
  // a set camera for cutscenes in open space (near-frame metres, hero at the origin)
  function setCam(pos, look, fov) {
    camNear.position.copy(pos); camNear.up.set(0, 1, 0); camNear.lookAt(look);
    camFar.up.set(0, 1, 0); camFar.quaternion.copy(camNear.quaternion); camFar.position.copy(freePos).addScaledVector(pos, 1e-6);
    if (fov) camFar.fov = camNear.fov = fov;
  }
  function setFov(f) { camFar.fov = camNear.fov = f; }
  function render(w, h) {
    camFar.aspect = camNear.aspect = w / h; camFar.updateProjectionMatrix(); camNear.updateProjectionMatrix();
    brk.U.uPx.value = pxs = h / (2 * Math.tan(camFar.fov * Math.PI / 360)); brk.eye(camFar.position);
    const t = performance.now() / 1000;
    if (hero.root.visible || freeOn) post.render(near, camNear, w, h, t, { scene: far, cam: camFar }); else post.render(far, camFar, w, h, t);
  }
  return { brk, roots: [near, far], begin, update, render, startFree, skipToFree, updateFree, sync, threats, setCam, setFov, hero, near, camNear, camFar, motes, get free() { return freeOn; }, get pos() { return freePos; }, get T() { return T; } };
}
