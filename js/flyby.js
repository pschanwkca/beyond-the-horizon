// Beyond the Horizon · 貼住視界飛: a flight along the disc of the hole at the centre of the galaxy.
// Five Builder beacons, a small ship, and a clock at home that will not wait. The clocks use the real formula
// (hovering lapse times the ship's own Lorentz factor); only the calendar is compressed so a flight covers years.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Gargantua, ROUT, discH } from './gargantua.js';
import { rockGeo } from './rock.js';
import { makeEnv } from './env.js';
import { audio } from './audio.js';
import { clamp, lerp, smooth, damp, mulberry } from './util.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0);
const YEAR_RATE = 0.12;                                 // ship-years per second of play
const START = V(-3.5, 1.9, 19.5), HOME = V(15, 3.2, 31), HOME_R = 2.3;
const BEACONS = [V(-1.2, 0.75, 11.2), V(1.9, 0.42, 6.6), V(6.2, -0.62, 1.6), V(1.1, 0.42, -2.35), V(-6.6, 0.6, 3.0)];
const LINES = [
  ['萊拉', '收到你訊號喇。你嗰邊先飛咗一陣，我呢邊已經過咗個生日。'],
  ['六分儀', '貼緊啲嚟計，佢嗰邊嘅鐘已經快過你一倍。'],
  ['萊拉', '溫室第一棵樹結咗果。我留咗一個畀你，不過放唔到咁耐。'],
  ['萊拉', '我開始有白頭髮喇。你把聲仲係同出發嗰日一樣。'],
  ['六分儀', '五個信標齊晒。返去啦，佢仲等緊你。'],
];

// ---------------- the ship: a small dart, dark titanium, two engines and a cockpit ----------------
function buildShip() {
  const g = new THREE.Group();
  const hull = new THREE.MeshStandardMaterial({ color: 0x6c7078, metalness: 0.72, roughness: 0.38 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x23262c, metalness: 0.6, roughness: 0.5 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0a0d12, metalness: 0.2, roughness: 0.06, clearcoat: 1 });
  const mark = new THREE.MeshStandardMaterial({ color: 0xb5542a, metalness: 0.3, roughness: 0.55 });
  // a body lofted through cross-sections: nose at -z
  const loft = (secs, n = 20) => {
    const p = [], ix = [];
    secs.forEach(([z, w, h, y, k]) => { for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = k || 0.8; p.push(Math.sign(c) * Math.pow(Math.abs(c), e) * w, y + Math.sign(s) * Math.pow(Math.abs(s), e) * h * (s < 0 ? 0.65 : 1), z); } });
    for (let j = 0; j < secs.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); return q;
  };
  const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  add(loft([[-0.62, 0.004, 0.004, -0.012], [-0.5, 0.03, 0.022, -0.008], [-0.32, 0.062, 0.05, 0], [-0.1, 0.088, 0.074, 0.006], [0.14, 0.1, 0.075, 0.004], [0.32, 0.082, 0.058, 0], [0.37, 0.05, 0.04, 0]]), hull);
  add(loft([[-0.36, 0.004, 0.004, 0.044], [-0.28, 0.03, 0.026, 0.047], [-0.17, 0.042, 0.044, 0.05], [-0.04, 0.03, 0.032, 0.062], [0.06, 0.006, 0.006, 0.072]]), glass);
  // plates with thickness: a wing is a flat prism between two outlines
  const plate = (pts, t) => { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z))); const e = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: t * 0.6, bevelThickness: t * 0.5, bevelSegments: 2 }); e.rotateX(Math.PI / 2); return e; };
  for (const s of [1, -1]) {
    const w = add(plate([[0.07 * s, -0.16], [0.5 * s, 0.17], [0.53 * s, 0.27], [0.3 * s, 0.24], [0.08 * s, 0.3]], 0.012), dark, 0, 0.0, 0); w.rotation.z = -0.1 * s;
    const st = add(plate([[0.33 * s, 0.062], [0.5 * s, 0.185], [0.515 * s, 0.235], [0.34 * s, 0.16]], 0.004), mark, 0, 0.012, 0); st.rotation.z = -0.1 * s;
    const fin = add(plate([[0, -0.06], [0.17, 0.09], [0.18, 0.15], [0, 0.12]], 0.008), dark, 0.1 * s, 0.03, 0.2); fin.rotation.z = s > 0 ? 1.1 : Math.PI - 1.1;
    const nac = add(loft([[-0.14, 0.022, 0.024, 0, 0.9], [-0.08, 0.04, 0.042, 0, 0.9], [0.14, 0.045, 0.046, 0, 0.95], [0.3, 0.036, 0.038, 0, 1]]), hull, 0.142 * s, 0.006, 0.06);
    nac.material = hull; add(new THREE.CylinderGeometry(0.033, 0.041, 0.05, 20, 1, true).rotateX(Math.PI / 2), dark, 0.142 * s, 0.006, 0.375).material.side = THREE.DoubleSide;
    add(new THREE.BoxGeometry(0.012, 0.012, 0.012), new THREE.MeshBasicMaterial({ color: s > 0 ? new THREE.Color(0.3, 3, 1) : new THREE.Color(4, 0.3, 0.2) }), 0.525 * s, -0.052, 0.24);
  }
  // panel seams catch the light of the disc
  const seams = []; for (const z of [-0.2, 0.02, 0.2]) seams.push(new THREE.TorusGeometry(0.086, 0.0016, 4, 28).scale(z < -0.1 ? 0.92 : 1.12, z < -0.1 ? 0.76 : 0.86, 1).translate(0, 0.004, z)); add(mergeGeometries(seams), dark);
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.18, 'rgba(255,255,255,.75)'); r.addColorStop(0.5, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const glow = [0.142, -0.142, 0].map((x, i) => { const m = new THREE.Sprite(addMat(new THREE.SpriteMaterial({ map: dot, color: new THREE.Color(0.9, 1.6, 4.2) }))); m.position.set(x, 0.006, 0.4); m.scale.setScalar(i < 2 ? 0.2 : 0.13); g.add(m); return m; });
  return { g, glow, dot, nozzles: [V(0.142, 0.006, 0.4), V(-0.142, 0.006, 0.4)] };
}
// light that adds without covering what is behind it
function addMat(m) { m.transparent = true; m.depthWrite = false; m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; m.toneMapped = false; return m; }

// exhaust: ribbons through where the nozzles have been, always turned to the camera
function makeTrail(scene) {
  const N = 34, geo = new THREE.BufferGeometry(), P = new Float32Array(N * 6), U = new Float32Array(N * 4), ix = [];
  for (let i = 0; i < N; i++) { U.set([i / (N - 1), 0, i / (N - 1), 1], i * 4); if (i < N - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); geo.setIndex(ix);
  const mat = addMat(new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uK: { value: 1 } }, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uT, uK; void main(){ float e = abs(vUv.y * 2.0 - 1.0), a = vUv.x;
      float core = exp(-e * e * 16.0) * exp(-a * 5.0) * 2.0, body = exp(-e * e * 4.0) * (1.0 - e) * pow(1.0 - a, 1.4);
      body *= 0.8 + 0.2 * sin(a * 60.0 - uT * 50.0); gl_FragColor = vec4((vec3(0.16, 0.34, 1.35) * body * 1.5 + vec3(0.8, 1.1, 2.0) * core) * uK, 1.0); }` }));
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; scene.add(m);
  const hist = []; const d = V(), s = V(), c = V();
  return { mat, reset() { hist.length = 0; }, push(p, dt) { hist.unshift({ p: p.clone(), a: 0 }); hist.forEach((h) => (h.a += dt)); while (hist.length > 90 || (hist.length > 3 && hist[hist.length - 1].a > 0.62)) hist.pop(); },
    update(cam, len) { // resample by age so the ribbon's length does not depend on frame rate
      for (let i = 0; i < N; i++) { const age = i / (N - 1) * len; let j = 0; while (j < hist.length - 2 && hist[j + 1].a < age) j++; const A = hist[j], B = hist[Math.min(j + 1, hist.length - 1)] || A; if (!A) return;
        const k = clamp((age - A.a) / Math.max(1e-4, B.a - A.a), 0, 1); c.lerpVectors(A.p, B.p, k); d.subVectors(A.p, B.p); s.subVectors(cam, c).cross(d).normalize().multiplyScalar(0.0055 + 0.008 * i / N);
        P.set([c.x + s.x, c.y + s.y, c.z + s.z, c.x - s.x, c.y - s.y, c.z - s.z], i * 6); } geo.attributes.position.needsUpdate = true; } };
}

export function startFlyby({ renderer, gargantua, quality, qual, sci = 0, onExit, onRestart }) {
  const ga = gargantua || new Gargantua(renderer), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(64, 1, 0.02, 200);
  const box = $('flyby'), touch = matchMedia('(pointer: coarse)').matches; box.classList.toggle('touch', touch);
  audio.start(window.__bthAC);
  scene.environment = makeEnv(renderer, { zenith: 0x06070b, horizon: 0x7a3a14, ground: 0xc4641e, sun: V(0, 0.15, -1).normalize(), sunColor: 0xffe2c0, sunK: 1.2, band: 0.4, gain: 0.9 });
  const key = new THREE.DirectionalLight(0xffe0be, 3), up = new THREE.HemisphereLight(0x10131c, 0xff9a4a, 1.2); scene.add(key, key.target, up);
  const ship = buildShip(), SC = 0.17; ship.g.scale.setScalar(SC); scene.add(ship.g);
  const trails = [makeTrail(scene), makeTrail(scene)];

  // ---- rubble: torn-up worlds circling just above and below the gas ----
  const NR = 60, rnd = mulberry(4242), rocks = [], rockM = new THREE.MeshStandardMaterial({ color: 0x2b2320, roughness: 0.95, flatShading: true });
  const inst = [0, 1, 2].map((i) => { const m = new THREE.InstancedMesh(rockGeo(501 + i * 37, { detail: 3 }), rockM, NR / 3); m.frustumCulled = false; scene.add(m); return m; });
  for (let i = 0; i < NR; i++) rocks.push({ p: V(0, -99, 0), q: new THREE.Quaternion(), ax: V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), w: 0.4 + rnd() * 1.6, s: 0.016 + Math.pow(rnd(), 3) * 0.06, hit: 0, born: 0 });
  // ---- dust streaks: the only thing that shows speed in empty space ----
  const ND = 170, dp = new Float32Array(ND * 6), dc = new Float32Array(ND * 6), dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('color', new THREE.BufferAttribute(dc, 3));
  const dust = Array.from({ length: ND }, () => V((rnd() - 0.5) * 4, (rnd() - 0.5) * 4, (rnd() - 0.5) * 4)); const dm = new THREE.LineSegments(dg, addMat(new THREE.LineBasicMaterial({ vertexColors: true }))); dm.frustumCulled = false; scene.add(dm);
  // ---- beacons ----
  const bcs = BEACONS.map((p) => { const g = new THREE.Group(); g.position.copy(p);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 3.6, 3.4), toneMapped: false }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.006, 8, 48), new THREE.MeshStandardMaterial({ color: 0x9aa4aa, metalness: 0.9, roughness: 0.25, emissive: 0x1a8f88, emissiveIntensity: 0.8 })), r2 = ring.clone(); r2.scale.setScalar(0.72);
    const gl = new THREE.Sprite(addMat(new THREE.SpriteMaterial({ map: ship.dot, color: new THREE.Color(0.3, 1.5, 1.4) }))); gl.scale.setScalar(0.3); g.add(core, ring, r2, gl); scene.add(g); return { g, core, ring, r2, gl, got: false, pop: 0 }; });

  const st = { t: 0, clock: 40, pos: START.clone(), yaw: 0, pitch: 0, roll: 0, v: 0.8, boost: 0, rush: 0, shake: 0, hull: 1, next: 0, ship: 0, home: 0, rate: 1, phase: 'intro', pt: 0, fade: 0, sayT: 0, dead: 0, cp: { p: START.clone(), yaw: 0 }, paused: false };
  { const d = BEACONS[0].clone().sub(START).normalize(); st.yaw = st.cp.yaw = Math.atan2(-d.x, -d.z); st.pitch = -0.1; }
  const camP = V(), camQ = new THREE.Quaternion(), fwd = V(0, 0, -1), tmp = V(), tmp2 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), mtx = new THREE.Matrix4(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), scl = V();
  let camInit = false, dyn = 1, ftS = 0, ftN = 0, run = true, last = performance.now();

  // ---- input ----
  const keys = {}, stick = { id: null, x0: 0, y0: 0, x: 0, y: 0 }; let bBoost = false;
  const kd = (e) => { if (e.code === 'Escape') { if (st.phase !== 'end') pause(!st.paused); e.stopImmediatePropagation(); return; } keys[e.code] = true; if (/Arrow|Space/.test(e.code)) e.preventDefault(); }, ku = (e) => { keys[e.code] = false; };
  const pd = (e) => { if (e.target.closest('button') || stick.id !== null) return; stick.id = e.pointerId; stick.x0 = e.clientX; stick.y0 = e.clientY; if (touch) { const j = $('fbStick'); j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; j.classList.add('on'); } };
  const pm = (e) => { if (e.pointerId !== stick.id) return; const R = touch ? 52 : 150; let x = (e.clientX - stick.x0) / R, y = (e.clientY - stick.y0) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; $('fbKnob').style.transform = `translate(${x * 34}px,${y * 34}px)`; };
  const pu = (e) => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; $('fbStick').classList.remove('on'); $('fbKnob').style.transform = ''; };
  const bd = (e) => { bBoost = true; e.preventDefault(); }, bu = () => { bBoost = false; }, vis = () => { if (document.hidden && st.phase === 'fly') pause(true); };
  addEventListener('keydown', kd, true); addEventListener('keyup', ku); box.addEventListener('pointerdown', pd); box.addEventListener('pointermove', pm); box.addEventListener('pointerup', pu); box.addEventListener('pointercancel', pu);
  $('fbBoost').addEventListener('pointerdown', bd); addEventListener('pointerup', bu); addEventListener('pointercancel', bu); addEventListener('blur', bu); document.addEventListener('visibilitychange', vis);
  function pause(p) { st.paused = p; $('fbPause').classList.toggle('hidden', !p); if (p) { audio.rumble(0); audio.hum(0); for (const k in keys) keys[k] = false; bBoost = false; } }
  $('fbMenu').onclick = () => pause(true); $('fbResume').onclick = () => pause(false); $('fbQuit').onclick = $('fbTitle').onclick = () => stop(onExit); $('fbAgain').onclick = () => stop(onRestart);
  function stop(cb) { run = false; removeEventListener('keydown', kd, true); removeEventListener('keyup', ku); box.removeEventListener('pointerdown', pd); box.removeEventListener('pointermove', pm); box.removeEventListener('pointerup', pu); box.removeEventListener('pointercancel', pu);
    $('fbBoost').removeEventListener('pointerdown', bd); removeEventListener('pointerup', bu); removeEventListener('pointercancel', bu); removeEventListener('blur', bu); document.removeEventListener('visibilitychange', vis);
    audio.rumble(0); audio.hum(0); audio.alarm(false, 0); scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); ga.mT.uniforms.uPlanet.value.w = 0; ga.cut = true;
    $('fbPause').classList.add('hidden'); $('fbEnd').classList.remove('on'); $('fbSay').classList.remove('on'); $('fbMark').classList.add('hidden'); box.classList.add('hidden'); cb && cb(); }
  function say(who, txt, d = 5.5) { $('fbWho').textContent = who; $('fbTxt').textContent = txt; $('fbSay').classList.add('on'); st.sayT = d; }

  const inDisc = (p) => { const r = Math.hypot(p.x, p.z); return r > 2.6 && r < ROUT - 1 && Math.abs(p.y) < discH(r) * 0.8; };
  // gas lies between the camera and something: both on opposite sides of the disc plane, crossing it where there is gas
  const hidden = (p) => { if (cam.position.y * p.y > 0) return false; const k = cam.position.y / (cam.position.y - p.y); const r = Math.hypot(lerp(cam.position.x, p.x, k), lerp(cam.position.z, p.z, k)); return r > 2.7 && r < ROUT - 1.5; };
  function respawnRock(o) { // ahead of the ship, over the gas
    for (let i = 0; i < 6; i++) { tmp.copy(fwd).multiplyScalar(2.2 + rnd() * 4.5).add(st.pos); tmp.x += (rnd() - 0.5) * 4.5; tmp.z += (rnd() - 0.5) * 4.5; const r = Math.hypot(tmp.x, tmp.z); if (r < 4.2 || r > 13.5) continue;
      const side = st.pos.y < 0 ? -1 : 1; tmp.y = side * (discH(r) + 0.04 + Math.pow(rnd(), 1.6) * 0.7); if (tmp.distanceTo(st.pos) < 1.6) continue; o.p.copy(tmp); o.born = st.t; o.hit = 0; return; }
    o.p.set(0, -99, 0); o.born = st.t; }
  function crash(msg) { if (st.dead) return; st.dead = 0.001; say('六分儀', msg, 4); audio.boom(); }

  function step(dt) {
    st.t += dt; st.pt += dt; st.clock += dt;
    let ix = 0, iy = 0;
    if (st.phase === 'fly' && !st.dead) {
      ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x; iy = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + stick.y; ix = clamp(ix, -1, 1); iy = clamp(iy, -1, 1);
    }
    const goal = st.next < 5 ? BEACONS[st.next] : HOME;
    tmp.subVectors(goal, st.pos); const gd = tmp.length(); tmp.normalize();
    const wantYaw = Math.atan2(-tmp.x, -tmp.z), dy = Math.atan2(Math.sin(wantYaw - st.yaw), Math.cos(wantYaw - st.yaw)), wantP = Math.asin(clamp(tmp.y, -1, 1));
    const auto = st.auto || st.phase !== 'fly';
    if (auto) { ix = clamp(-dy * 2.4, -1, 1); iy = clamp((st.pitch - wantP) * 3, -1, 1); if (st.auto) { const r = st.pos.length(); if (r < 3.1 && gd > 0.8) { const out = Math.atan2(-st.pos.x, -st.pos.z), o = Math.atan2(Math.sin(out - st.yaw), Math.cos(out - st.yaw)); ix = clamp(ix - o * 0.55, -1, 1); } } }
    const boosting = (keys.ShiftLeft || keys.ShiftRight || keys.Space || bBoost || (st.auto && st.next === 5)) && st.phase === 'fly' && !st.dead;
    st.boost = damp(st.boost, boosting ? 1 : 0, 3, dt);
    st.sx = damp(st.sx || 0, ix, 5, dt); st.sy = damp(st.sy || 0, iy, 5, dt);
    st.yaw -= st.sx * dt * 1.15; st.pitch = clamp(st.pitch - st.sy * dt * 0.95, -1.15, 1.15);
    // hands off, it settles gently toward the next beacon
    if (!auto && Math.abs(ix) < 0.05 && Math.abs(dy) < 0.5) st.yaw += dy * dt * 0.35; if (!auto && Math.abs(iy) < 0.05) st.pitch = damp(st.pitch, Math.abs(dy) < 0.5 ? wantP : 0, 0.5, dt);
    st.roll = damp(st.roll, -st.sx * 0.95, 4, dt);
    eul.set(st.pitch, st.yaw, 0); q1.setFromEuler(eul); fwd.set(0, 0, -1).applyQuaternion(q1);
    const r = st.pos.length(), slow = lerp(0.55, 1, smooth(2, 9, r));
    const vWant = (0.95 + 1.25 * st.boost + (st.next === 5 ? 0.9 * smooth(12, 20, r) : 0)) * slow * (1 - 0.5 * st.hurt || 1); st.v = damp(st.v, vWant, 1.8, dt); st.hurt = Math.max(0, (st.hurt || 0) - dt * 0.6);
    st.pos.addScaledVector(fwd, st.v * dt);
    // gravity (in the ship's own frame of play: enough to feel, always escapable above 1.6 Rs), and the gas drags you round with it
    const pull = 0.55 / (r * r); st.pos.addScaledVector(tmp2.copy(st.pos).normalize(), -pull * dt);
    if (inDisc(st.pos)) { const om = 0.32 / Math.pow(r, 1.5); st.pos.x += st.pos.z * om * dt; st.pos.z -= st.pos.x * om * dt; st.shake = Math.max(st.shake, 0.25); }
    if (st.phase === 'fly' && r < 1.5) crash('太近喇，光都走唔甩。我帶你返上一個信標。');
    // ---- rocks ----
    let ri = 0; for (const o of rocks) {
      tmp.subVectors(o.p, st.pos); const d = tmp.length(); if (d > 7.5 || (tmp.dot(fwd) < -1.2)) { if (st.t - o.born > 0.25) respawnRock(o); }
      else if (o.p.y > -90) { const rr = Math.hypot(o.p.x, o.p.z), om = 0.3 / Math.pow(rr, 1.5); const x = o.p.x; o.p.x += o.p.z * -om * dt; o.p.z += x * om * dt;
        if (st.phase === 'fly' && !st.dead && !o.hit && d < o.s + 0.055) { o.hit = 1; st.hull -= 0.25; st.hurt = 1; st.shake = 1.4; audio.burst(420, 0.3, 0.4, 'lowpass'); $('fbHurt').style.opacity = 1; setTimeout(() => ($('fbHurt').style.opacity = 0), 120); if (st.hull <= 0.01) crash('船身撐唔住。返去上一個信標整返好佢。'); } }
      o.q.multiply(q2.setFromAxisAngle(o.ax, o.w * dt));
      const k = clamp((st.t - o.born) * 1.6, 0, 1) * (hidden(o.p) ? 0 : 1) * (o.hit ? 0 : 1) * smooth(0.25, 0.7, o.p.distanceTo(cam.position)); mtx.compose(o.p, o.q, scl.setScalar(o.s * k)); inst[ri % 3].setMatrixAt(Math.floor(ri / 3), mtx); ri++;
    }
    inst.forEach((m) => (m.instanceMatrix.needsUpdate = true));
    // ---- beacons ----
    bcs.forEach((b, i) => { b.ring.rotation.x += dt * 1.1; b.ring.rotation.y += dt * 0.7; b.r2.rotation.y -= dt * 1.6; b.r2.rotation.z += dt; b.core.rotation.y += dt * 2; if (b.got) b.pop = Math.min(1, b.pop + dt * 1.4); b.g.scale.setScalar(b.got ? 1 + b.pop * 1.2 : i === st.next ? 1 : 0.7); b.core.visible = b.ring.visible = b.r2.visible = !b.got; b.gl.material.opacity = 1 - b.pop; b.g.visible = b.pop < 1 && !hidden(b.g.position); });
    if (st.phase === 'fly' && !st.dead && st.next < 5 && gd < 0.42) { const i = st.next; bcs[i].got = true; st.next++; st.hull = 1; st.cp = { p: goal.clone(), yaw: st.yaw }; audio.tone(523, 0.25, 0.07); setTimeout(() => audio.tone(784, 0.4, 0.06), 130); say(...LINES[i]); }
    if (st.phase === 'fly' && st.next === 5 && st.pos.distanceTo(HOME) < HOME_R + 3.1) { st.phase = 'end'; st.pt = 0; endCard(); }
    // ---- clocks ----
    const vc = st.phase === 'intro' ? 0.86 : lerp(0.86, 0.96, st.boost); st.rate = damp(st.rate, 1 / (Math.sqrt(Math.max(0.02, 1 - 1 / Math.max(r, 1.03))) * Math.sqrt(1 - vc * vc)), 4, dt);
    if (st.phase === 'fly') { st.ship += dt * YEAR_RATE; st.home += dt * YEAR_RATE * st.rate; }
    if (st.dead) { st.dead += dt; st.fade = smooth(1.2, 2.2, st.dead); if (st.dead > 2.5) { st.dead = 0; st.pos.copy(st.cp.p); st.pos.addScaledVector(tmp.copy(st.pos).setY(0).normalize(), 0.35); const g2 = tmp.subVectors(st.next < 5 ? BEACONS[st.next] : HOME, st.pos).normalize(); st.yaw = Math.atan2(-g2.x, -g2.z); st.pitch = 0; st.hull = 1; st.hurt = 0; camInit = false; trails.forEach((x) => x.reset()); } }
    else st.fade = st.phase === 'intro' ? 1 - smooth(0.2, 2.2, st.pt) : Math.max(0, st.fade - dt * 1.4);
    if (st.phase === 'intro' && st.pt > 3.4) { st.phase = 'fly'; box.classList.remove('cine'); }
    // ---- ship, trails, camera ----
    ship.g.position.copy(st.pos); eul.set(st.pitch - st.sy * 0.22, st.yaw - st.sx * 0.18, st.roll); ship.g.quaternion.setFromEuler(eul); ship.g.updateMatrixWorld();
    const fl = 0.85 + 0.15 * Math.sin(st.t * 47) + st.boost * 0.7; ship.glow.forEach((s, i) => s.scale.setScalar((i < 2 ? 0.2 : 0.12) * fl));
    trails.forEach((tr, i) => { tr.push(ship.nozzles[i].clone().applyMatrix4(ship.g.matrixWorld), dt); tr.mat.uniforms.uT.value = st.t; tr.mat.uniforms.uK.value = 0.75 + st.boost * 0.7; });
    eul.set(st.pitch * 0.9, st.yaw, st.roll * 0.22); q2.setFromEuler(eul); if (!camInit) camQ.copy(q2); else camQ.slerp(q2, 1 - Math.exp(-3.6 * dt));
    const introK = st.phase === 'intro' ? 1 - smooth(0, 3.4, st.pt) : 0, endK = st.phase === 'end' ? smooth(0, 7, st.pt) : 0;
    camP.set(0, 0.105 + introK * 0.35, 0.46 + st.boost * 0.05 + introK * 1.3 + endK * 0.5).applyQuaternion(camQ).add(st.pos); cam.position.copy(camP); cam.quaternion.copy(camQ); cam.rotateX(-0.035);
    camInit = true; st.shake = Math.max(st.shake * Math.exp(-3 * dt), st.boost * 0.12 + 0.35 * smooth(3.2, 1.7, r)); const s = st.shake * 0.006; cam.position.x += s * Math.sin(st.t * 61); cam.position.y += s * Math.sin(st.t * 53 + 1); cam.rotateZ(st.shake * 0.006 * Math.sin(st.t * 37));
    cam.fov = damp(cam.fov, 64 + st.boost * 13, 3, dt); st.rush = damp(st.rush, 0.006 + st.boost * 0.036, 4, dt);
    trails.forEach((tr) => tr.update(cam.position, 0.36));
    for (let i = 0; i < ND; i++) { const p = dust[i]; for (const a of ['x', 'y', 'z']) { const d = p[a] - cam.position[a]; if (d > 2) p[a] -= 4; else if (d < -2) p[a] += 4; } const d = p.distanceTo(cam.position), L = 0.014 + 0.05 * st.v; dp.set([p.x, p.y, p.z, p.x - fwd.x * L, p.y - fwd.y * L, p.z - fwd.z * L], i * 6); const b = smooth(2, 1.1, d) * smooth(0.15, 0.5, d) * (0.10 + st.boost * 0.28); dc.set([b, b * 0.92, b * 0.8, 0, 0, 0], i * 6); }
    dg.attributes.position.needsUpdate = dg.attributes.color.needsUpdate = true;
    // the hole and the glowing plane light everything
    key.position.copy(st.pos).negate().normalize().multiplyScalar(5).add(st.pos); key.target.position.copy(st.pos); key.intensity = lerp(0.9, 9, smooth(14, 2.5, r)); const over = smooth(ROUT + 1.5, ROUT - 3, Math.hypot(st.pos.x, st.pos.z)) * Math.exp(-Math.abs(st.pos.y) * 0.45);
    up.intensity = 0.3 + 3.4 * over; const hot = smooth(8, 3, r); (st.pos.y >= 0 ? up.groundColor : up.color).setRGB(1, lerp(0.42, 0.86, hot), lerp(0.13, 0.7, hot)); (st.pos.y >= 0 ? up.color : up.groundColor).setRGB(0.05, 0.06, 0.09); scene.environmentIntensity = 1;
    audio.rumble(0.16 + st.boost * 0.35 + 0.5 * smooth(5, 1.6, r)); audio.hum(0.6); audio.alarm(st.phase === 'fly' && r < 2.0, st.t);
    if (st.sayT > 0 && (st.sayT -= dt) <= 0) $('fbSay').classList.remove('on');
    hud(goal, r, gd);
  }
  const fmt = (y) => y < 1 ? Math.floor(y * 12) + ' 個月' : y.toFixed(1) + ' 年';
  function hud(goal, r, gd) {
    $('fbGoal').textContent = st.next < 5 ? `信標 ${st.next} / 5` : '返晨星號'; $('fbYou').textContent = fmt(st.ship); $('fbHer').textContent = fmt(st.home);
    $('fbRate').textContent = `你嘅 1 秒 = 佢嘅 ${st.rate.toFixed(1)} 秒`; $('fbHull').style.transform = `scaleX(${Math.max(0, st.hull)})`; box.classList.toggle('dang', r < 2.0);
    const m = $('fbMark'); if (st.phase !== 'fly') { m.classList.add('hidden'); return; } m.classList.remove('hidden');
    tmp.copy(goal).project(cam); tmp2.subVectors(goal, cam.position); const beh = tmp2.dot(fwd) < 0; let x = tmp.x, y = tmp.y; if (beh) { x = -x; y = -y; } const off = beh || Math.abs(x) > 0.88 || Math.abs(y) > 0.8; if (off) { const k = Math.max(Math.abs(x) / 0.88, Math.abs(y) / 0.8) || 1; if (beh || k > 1) { x /= k; y /= k; } }
    m.style.transform = `translate(${(x * 0.5 + 0.5) * innerWidth}px,${(0.5 - y * 0.5) * innerHeight}px)`; m.classList.toggle('off', off); $('fbArr').style.transform = `rotate(${Math.atan2(-y, x)}rad)`; $('fbDist').textContent = gd.toFixed(1) + ' Rs';
  }
  function endCard() { box.classList.add('cine'); $('fbSay').classList.remove('on'); $('fbE1').textContent = `你離開咗 ${fmt(st.ship)}。`; $('fbE2').textContent = `佢等咗 ${fmt(st.home)}。`; $('fbEnd').classList.add('on'); }

  function draw(o = {}) {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr), q = qual[quality()]; const s = renderer.getSize(tmpS); if (s.x !== W || s.y !== H) { renderer.setPixelRatio(1); renderer.setSize(W, H, false); }
    cam.aspect = W / H; cam.updateProjectionMatrix(); ga.view.uCenter.value.set(0.5, 0.5); ga.setCamera(cam); if (!camInit) ga.cut = true;
    const u = ga.mT.uniforms; u.uPlanet.value.set(HOME.x, HOME.y, HOME.z, HOME_R); u.uFrontD.value = 0.46;
    ga.render(W, H, Math.min(1, q.h / H) * dyn, { time: st.clock, steps: q.steps, sci: sci(), objects: { scene, camera: cam }, rush: st.rush, fade: (1 - st.fade) * (st.phase === 'end' ? 1 - 0.5 * smooth(1, 5, st.pt) : 1), expo: 1, focus: [0.5, 0.44], keep: 0.84, ...o });
  }
  const tmpS = new THREE.Vector2();
  function loop(now) {
    if (!run) return; const raw = (now - last) / 1000; last = now; const dt = Math.min(raw, 0.05);
    if (!st.paused) { step(dt); draw(); ftS += raw; if (++ftN >= 24) { const a = ftS / ftN; ftS = ftN = 0; if (a > 0.030 && dyn > 0.5) dyn = Math.max(0.5, dyn * 0.86); else if (a < 0.0185 && dyn < 1) dyn = Math.min(1, dyn * 1.08); } }
    requestAnimationFrame(loop);
  }
  for (const o of rocks) respawnRock(o);
  box.classList.remove('hidden'); box.classList.add('cine'); say('六分儀', touch ? '左邊推住轉向，右邊撳「衝」。五個信標，由外到內。' : 'WASD 或者拖滑鼠轉向，Shift 衝刺。五個信標，由外到內。', 6.5);
  if (!window.__fbManual) requestAnimationFrame(loop);
  return { st, step, draw, cam, stop, rocks, setDyn: (v) => (dyn = v) };
}
