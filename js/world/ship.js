// Beyond the Horizon · 夜隼號 over the ground: the same ship and the same hands on it as between the planets, down through the air, along the hills and onto
// its own legs. Let go close to the ground and it finds a level spot and sets itself down; walk out, walk back in, fly away. Units: metres.
import * as THREE from 'three';
import { buildCraft } from '../craft.js';
import { createBurning } from '../particles.js';
import { input } from '../input.js';
import { audio } from '../audio.js';
import { cruise, HAND } from '../cruise.js';
import { GLSL_NOISE, clamp, lerp, smooth, damp } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), R = Math.random;
const STAND = 1.68, FEET = [[0, -3.0], [-1.45, 2.5], [1.45, 2.5]];

// w: what world.js lends us — ctx, st, hero, cam, ground, rho, walkCam(dt), camP, look
export function createShip(w) {
  const { ctx, st, hero, cam, ground, rho, camP, look } = w, { S, T, near, dust, ui } = ctx, top = HAND[S.body] * 1000;
  const craft = buildCraft(), g = craft.g; g.scale.setScalar(10); g.visible = false; near.add(g);
  // three legs that slide out of the belly
  const legs = new THREE.Group(); g.add(legs); { const m = craft.materials; for (const [x, z] of FEET) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.13, 14), m.alu), b = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.07, 14), m.dark), c = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.036, 0.010, 22), m.dark); a.position.y = -0.098; b.position.y = -0.055; c.position.y = -0.163; const l = new THREE.Group(); l.add(a, b, c); l.position.set(x * 0.1, 0, z * 0.1); l.traverse((o) => { o.castShadow = o.receiveShadow = true; }); legs.add(l); } }
  const s = { on: false, phase: 'off', t: 0, pos: V(), q: Q(), v: 0, sx: 0, sy: 0, bx: 0, by: 0, boost: 0, camQ: Q(), fov: 56, shake: 0, legs: 0, thrust: 0, idle: 0, wait: 0, heat: 0, ready: true, parked: false, ext: null };
  const fwd = V(), a1 = V(), a2 = V(), a3 = V(), q1 = Q(), q2 = Q(), m4 = new THREE.Matrix4(), from = { p: V(), q: Q(), fov: 60 }, L = {}, solids = [0, 1, 2].map((i) => ({ x: 0, z: 0, r: 1.7, y1: -1e9, i })), door = V(); let thing = null, fire = null, home = null;
  const hold = (name) => { s.phase = name; s.t = 0; }, dirOf = (o, q = s.q) => o.set(0, 0, -1).applyQuaternion(q), place = () => { g.position.copy(s.pos); g.quaternion.copy(s.q); };

  function steer(dt) {
    const e = s.ext ? s.ext() : null; s.bx = clamp(s.bx + input.look.dx / 150, -1, 1); s.by = clamp(s.by + input.look.dy / 150, -1, 1); const k = Math.exp(-1.6 * dt); s.bx *= k; s.by *= k;
    const ix = clamp(input.move.x + s.bx + (e ? e.x : 0), -1, 1), iy = clamp(-input.move.y + s.by + (e ? e.y : 0), -1, 1), b = input.held.has('dodge') || input.held.has('jump') || (e && e.b); s.sx = damp(s.sx, ix, 4, dt); s.sy = damp(s.sy, iy, 4, dt); s.boost = damp(s.boost, b ? 1 : 0, 2.5, dt); return { iy, b };
  }
  // the highest ground under the ship and a moment ahead of it
  const under = (v) => { dirOf(fwd); const h = Math.max(1, s.pos.y - T.height(s.pos.x, s.pos.z, 4)), c = Math.max(0.5, h * 0.03); let m = -1e9; for (const k of [0, 0.5, 1.1, 1.9]) m = Math.max(m, T.height(s.pos.x + fwd.x * v * k, s.pos.z + fwd.z * v * k, c)); return m; };

  function fly(dt) {
    const c = steer(dt); q1.setFromAxisAngle(Y, -s.sx * dt * 0.9); s.q.multiply(q1); q1.setFromAxisAngle(X, -s.sy * dt * 0.75); s.q.multiply(q1);
    a1.copy(X).applyQuaternion(s.q); q1.setFromAxisAngle(Z, -Math.asin(clamp(a1.y, -1, 1)) * dt * 1.2 * (Math.abs(s.sx) < 0.3 ? 1 : 0.2)); s.q.multiply(q1).normalize();
    const gm = under(s.v), h = Math.max(0, s.pos.y - gm); let want = Math.max(15 + 40 * smooth(20, 260, h), cruise(h, S.R, s.boost) * (1 + 1.3 * smooth(top, top * 0.45, h) * smooth(20, 300, h))) * (1 + 0.5 * smooth(0.05, 0.4, dirOf(fwd).y) * smooth(top * 0.7, top * 0.3, h)); if (!s.ready && fwd.y > 0) want = Math.min(want, Math.max(20, (top * 1.2 - s.pos.y) * 0.3)); s.v = damp(s.v, want, 2.2, dt);
    // close to the ground the nose comes up by itself, however hard you were diving
    dirOf(fwd); const lim = clamp((10 - h) / (s.v * 1.5), -1, 0.5); if (fwd.y < lim) { a2.set(fwd.x, 0, fwd.z); if (a2.lengthSq() < 1e-4) a2.copy(Y).applyQuaternion(s.q).setY(0); a2.normalize().multiplyScalar(Math.sqrt(1 - lim * lim)).setY(lim); q1.setFromUnitVectors(fwd, a2); q2.identity().slerp(q1, 1 - Math.exp(-3.2 * dt)); s.q.premultiply(q2).normalize(); dirOf(fwd); }
    s.pos.addScaledVector(fwd, s.v * dt); const fl = T.height(s.pos.x, s.pos.z, 1) + 4.5; if (s.pos.y < fl) s.pos.y = damp(s.pos.y, fl + 1, 9, dt); st.vel.copy(fwd).multiplyScalar(s.v); s.thrust = damp(s.thrust, 0.3 + 0.7 * s.boost, 3, dt);
    // hands off, low and slow: put it down
    s.wait -= dt; s.idle = h < 120 && s.wait <= 0 && !c.b && c.iy > -0.2 && s.v < 60 ? s.idle + dt : 0; if (s.idle > 0.9) settle(); else if (h < 160 && s.wait <= 0 && ctx.once('low')) ui.hint(ctx.touch ? '放手就會自己着陸　撳住「衝」就繼續飛' : '放手就會自己着陸　W 拉高，Shift 繼續飛', 5);
  }

  // ---------------- down on its legs ----------------
  function settle() {
    dirOf(fwd); const yaw = Math.atan2(-fwd.x, -fwd.z), run = clamp(s.v * 1.5, 10, 45); a1.set(fwd.x, 0, fwd.z).normalize(); let bx = 0, bz = 0, best = 1e9;
    for (let i = 0; i < 25; i++) { const a = i * 2.4, r = i * 1.1, x = s.pos.x + a1.x * run + Math.cos(a) * r, z = s.pos.z + a1.z * run + Math.sin(a) * r, e = T.slope(x, z, 3); let c = Math.hypot(e.x, e.z) + r * 0.004; for (const o of ctx.solid) if (o.r && Math.hypot(x - o.x, z - o.z) < o.r + 9) c += 5; for (const o of S.keep || []) if (Math.hypot(x - o[0], z - o[1]) < o[2] + 8) c += 5; if (c < best) { best = c; bx = x; bz = z; } }
    // on three feet: level with what they stand on
    const cy = Math.cos(yaw), sy = Math.sin(yaw), P = FEET.map(([x, z]) => { const px = bx + x * cy + z * sy, pz = bz - x * sy + z * cy; return V(px, T.height(px, pz, 0.6), pz); }), n = V().crossVectors(P[1].clone().sub(P[0]), P[2].clone().sub(P[0])).normalize(); if (n.y < 0) n.negate();
    const mid = P[0].clone().add(P[1]).add(P[2]).divideScalar(3), zf = V(sy, 0, cy); zf.addScaledVector(n, -zf.dot(n)).normalize(); const xf = V().crossVectors(n, zf); L.q = Q().setFromRotationMatrix(m4.makeBasis(xf, n, zf)); L.to = mid.addScaledVector(n, STAND).addScaledVector(zf, -0.67); L.from = s.pos.clone(); L.q0 = s.q.clone(); L.v0 = s.v; L.dir = fwd.clone(); L.T = clamp(L.from.distanceTo(L.to) / Math.max(5, s.v * 0.42), 3.4, 8);
    if (ctx.stones && ctx.stones.clear) ctx.stones.clear(L.to.x, L.to.z, 6.5); hold('settle');
  }
  function settling(dt) {
    const k = clamp(s.t / L.T, 0, 1), was = a3.copy(s.pos); if (s.t < L.T * 0.5) { const c = steer(dt); if (c.b || c.iy < -0.5) { s.q.copy(g.quaternion); s.wait = 3; s.idle = 0; hold('fly'); return; } }
    // keeps the speed it had and loses it evenly; the last metres go straight down
    const u = 1 - (1 - k) ** 2.2, d = smooth(0.0, 1, k); a1.copy(L.from).addScaledVector(L.dir, L.v0 * L.T * k * (1 - k) ** 2); a2.lerpVectors(L.from, L.to, u); s.pos.x = lerp(a1.x + (a2.x - L.from.x), L.to.x, smooth(0.55, 1, k)); s.pos.z = lerp(a1.z + (a2.z - L.from.z), L.to.z, smooth(0.55, 1, k)); s.pos.y = lerp(L.from.y, L.to.y, d); const fl = T.height(s.pos.x, s.pos.z, 1) + STAND + 0.4 * (1 - smooth(0.8, 1, k)); if (k < 1 && s.pos.y < fl) s.pos.y = fl;
    s.q.slerpQuaternions(L.q0, L.q, smooth(0, 0.85, k)); q1.setFromAxisAngle(X, 0.13 * Math.sin(Math.PI * smooth(0.05, 0.9, k))); s.q.multiply(q1); s.sx = damp(s.sx, 0, 4, dt); s.sy = damp(s.sy, 0, 4, dt); s.boost = damp(s.boost, 0, 4, dt); st.vel.subVectors(s.pos, was).divideScalar(Math.max(dt, 1e-3)); s.v = st.vel.length(); s.thrust = damp(s.thrust, 0.75 * (1 - smooth(0.93, 1, k)), 5, dt); s.legs = smooth(0.10, 0.5, k);
    if (k >= 1) { s.pos.copy(L.to); s.q.copy(L.q); s.v = 0; st.vel.set(0, 0, 0); s.thrust = 0; s.shake = 0.9; audio.burst(90, 0.5, 0.42, 'lowpass'); audio.burst(300, 0.18, 0.12, 'lowpass'); for (let i = 0; i < 90; i++) { const a = R() * 6.283, v = 1.2 + R() * 4; dust.emit(s.pos.x + Math.cos(a) * 1.8, s.pos.y - STAND + 0.1, s.pos.z + Math.sin(a) * 2.6, Math.cos(a) * v, 0.3 + R() * 0.8, Math.sin(a) * v, 1.2 + 1.6 / Math.max(0.6, S.g), 0.16, 0.34); } hold('down'); }
  }
  const local = (x, y, z, o) => o.set(x, y, z).applyQuaternion(s.q).add(s.pos);
  function park() { s.parked = true; solids.forEach((o) => { local(0, 0, (o.i - 1) * 2.7, a1); o.x = a1.x; o.z = a1.z; o.y1 = s.pos.y + 1.4; if (!ctx.solid.includes(o)) ctx.solid.push(o); }); local(-L.side * 3.4, 0, -1.5, door); door.y = ground(door.x, door.z); if (!thing) thing = ctx.thing({ x: 0, y: 0, z: 0, r: 3.4, label: '上船', act: () => { if (st.mode === 'walk') board(); } }); Object.assign(thing, { x: door.x, y: door.y, z: door.z, on: true }); }
  function unpark() { s.parked = false; solids.forEach((o) => { const i = ctx.solid.indexOf(o); if (i >= 0) ctx.solid.splice(i, 1); }); if (thing) thing.on = false; }
  const walkTo = (a, b, k, speed) => { st.pos.lerpVectors(a, b, k); st.pos.y = ground(st.pos.x, st.pos.z); const p = hero.st; p.mode = 'walk'; p.onGround = true; p.vy = 0; p.speed = speed; p.yaw = Math.atan2(b.x - a.x, b.z - a.z); st.mag = 0.5; };
  const eyeNow = () => { from.p.copy(cam.position); from.q.copy(cam.quaternion); from.fov = st.fov; };

  function out() {                                  // he comes down on the side that is lower and lighter
    const e = [-1, 1].map((k) => { local(k * 5, 0, -1.6, a1); return Math.abs(ground(a1.x, a1.z) - (s.pos.y - STAND)); }); L.side = e[0] <= e[1] + 0.3 ? 1 : -1; L.a = local(-L.side * 0.7, 0, -1.3, V()); L.b = local(-L.side * 3.7, 0, -5.4, V()); hero.root.visible = true; eyeNow();
    const t = st.target, d = Math.hypot(t.x - L.b.x, t.z - L.b.z); dirOf(fwd); a1.set(fwd.x, 0, fwd.z).normalize(); if (d > 25 && d < 2e4 && !S.wild) { a2.set(t.x - L.b.x, 0, t.z - L.b.z).normalize(); if (a2.dot(a1) > 0.2) a1.copy(a2); else a1.addScaledVector(a2, 0.5).normalize(); } st.yaw = Math.atan2(-a1.x, -a1.z); st.pitch = 0.10; hold('out');
  }
  function board() { unpark(); eyeNow(); L.a = st.pos.clone(); L.b = local(-L.side * 0.6, 0, -1.3, V()); s.camQ.copy(s.q); s.legs = 1; s.on = true; st.mode = 'ship'; ui.obj(''); audio.tone(140, 0.7, 0.05); hold('in'); }
  // high up on the pack: the ship comes up from below and behind and takes him in
  function pick() { eyeNow(); a1.set(-Math.sin(st.yaw), 0, -Math.cos(st.yaw)); unpark(); s.on = true; st.mode = 'ship'; m4.lookAt(V(), a2.copy(a1).multiplyScalar(0.75).setY(0.66), Y); s.q.setFromRotationMatrix(m4); s.camQ.copy(s.q); L.off = a1.clone().multiplyScalar(-70).setY(-34); L.vel = st.vel.clone(); s.pos.copy(st.pos).add(L.off); s.legs = 0; s.v = st.vel.length(); g.visible = true; hold('pick'); ui.say('六分儀', '我揸住架船上嚟接你。', 2.4); }

  function step(dt) {
    s.t += dt; s.shake = Math.max(0, s.shake - dt * 1.5); g.visible = true; let aboard = true;
    if (s.phase === 'fly') { fly(dt); s.legs = damp(s.legs, 0, 1.5, dt); }
    else if (s.phase === 'settle') settling(dt);
    else if (s.phase === 'down') { if (s.t > 0.9) out(); }
    else if (s.phase === 'out') { aboard = false; hero.root.visible = true; const k = clamp(s.t / 2.6, 0, 1); walkTo(L.a, L.b, k, k < 0.94 ? 1.9 : 0); if (k >= 1) { hero.st.speed = 0; s.on = false; st.mode = 'walk'; st.phase = 'ground'; st.air = 0; st.idle = 0; st.h = 0; park(); st.wait = 0; const first = !st.landed; st.landed = true; if (first) { if (ctx.onLand) ctx.onLand(); else { ui.obj(''); ui.say('六分儀', '呢度冇人落過嚟。遠處嘅顏色係影返嚟嘅，腳下面嘅細節係我推算出嚟。', 5); ui.hint(ctx.touch ? '撳「升」跳，長按就飛　行返去架船就可以走' : '空白鍵跳，長按就飛　行返去架船撳 E 就可以走', 6); } } } }
    else if (s.phase === 'in') { aboard = false; const k = clamp(s.t / 1.5, 0, 1); walkTo(L.a, L.b, k, 1.7); if (k >= 1) { hero.root.visible = false; hero.st.speed = 0; L.from = s.pos.clone(); L.q0 = s.q.clone(); dirOf(fwd); a1.set(fwd.x, 0, fwd.z).normalize().multiplyScalar(0.94).setY(0.34); m4.lookAt(V(), a1, Y); L.q = Q().setFromRotationMatrix(m4); audio.burst(240, 1.4, 0.3, 'lowpass'); hold('lift'); } }
    else if (s.phase === 'lift') { const k = clamp(s.t / 3.4, 0, 1), was = a3.copy(s.pos), u = k * k; dirOf(fwd, L.q); s.pos.copy(L.from).addScaledVector(Y, 15 * smooth(0, 1, k * 0.62) * 1.55).addScaledVector(fwd, 26 * u * k); s.q.slerpQuaternions(L.q0, L.q, smooth(0.2, 1, k)); s.legs = 1 - smooth(0.35, 0.9, k); s.thrust = damp(s.thrust, 0.9, 4, dt); st.vel.subVectors(s.pos, was).divideScalar(Math.max(dt, 1e-3)); s.v = st.vel.length(); s.shake = Math.max(s.shake, 0.5 * (1 - k)); steer(dt); if (k >= 1) { s.wait = 6; s.idle = 0; st.phase = 'up'; hold('fly'); if (ctx.once('fly')) ui.hint(ctx.touch ? '向上推就拉高，一路飛就返到太空　撳「衝」加速' : 'W 拉高，一路飛就返到太空　Shift 加速', 6); } }
    else if (s.phase === 'pick') { const k = clamp(s.t / 3, 0, 1), was = a3.copy(s.pos); aboard = k > 0.9; if (!aboard) st.pos.addScaledVector(L.vel, dt); else hero.root.visible = false; if (aboard) { s.pos.addScaledVector(L.vel, dt); } else s.pos.copy(st.pos).addScaledVector(L.off, (1 - smooth(0, 0.9, k))).addScaledVector(Y, 0.9); s.thrust = damp(s.thrust, 0.8, 3, dt); st.vel.subVectors(s.pos, was).divideScalar(Math.max(dt, 1e-3)); s.v = Math.max(20, L.vel.length()); if (k >= 1) { s.wait = 6; s.idle = 0; hold('fly'); } }
    if (aboard) { st.pos.copy(s.pos); hero.root.visible = false; } place(); q1.setFromAxisAngle(Z, -s.sx * 0.65); g.quaternion.multiply(q1); q1.setFromAxisAngle(X, -s.sy * 0.14); g.quaternion.multiply(q1);
    const gy = ground(s.pos.x, s.pos.z); st.h = Math.max(0, s.pos.y - gy - (s.phase === 'fly' ? 0 : STAND)); st.gy = gy; st.thrust = s.thrust * (s.phase === 'down' || s.phase === 'out' ? 0 : 1); if (st.h < 26 && s.thrust > 0.1) for (let i = 0; i < 2; i++) dust.jet(s.pos.x + (R() - 0.5) * 4, s.pos.z + (R() - 0.5) * 6, st.h, Math.min(1, s.thrust * 1.3), dt);
    burn(dt); s.shake = Math.max(s.shake, s.heat * 0.9, s.boost * 0.12);
  }
  // parked and left alone: keeps its lights
  function idle() { if (!g.visible) return; legs.position.y = (1 - s.legs) * 0.115; craft.update(st.t, s.on ? s.thrust : 0, 100); }

  // the sheath: air squeezed so hard in front of the ship that it shines, thick under the nose, drawn out into streaks along the hull
  function makeSheath() {
    const rows = 40, n = 48, p = [], u = [], ix = []; for (let j = 0; j <= rows; j++) { const t = j / rows, z = -5.7 + 17 * t * t * 0.9 + 1.2 * t, a = z < -5.6 ? 0.05 : Math.min(5.3, 0.55 + 1.75 * Math.sqrt(Math.max(0, z + 5.6)) * 0.62 + 2.6 * smooth(-0.5, 4.2, z)), h = Math.min(1.5, 0.30 + 0.42 * Math.sqrt(Math.max(0, z + 5.6))); for (let i = 0; i <= n; i++) { const w = i / n * 6.28318, c = Math.cos(w), q = Math.sin(w); p.push(c * a, -0.15 + q * h * (q > 0 ? 1.1 : 0.75) + Math.max(0, Math.abs(c * a) - 1.9) * 0.45, z); u.push(i / n, t); } }
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); G.setIndex(ix); G.computeVertexNormals();
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 }, uT: { value: 0 } }, vertexShader: 'varying vec3 vN, vV, vO; varying vec2 vQ; void main(){ vO = position; vQ = uv; vN = normalMatrix * normal; vec4 q = modelViewMatrix * vec4(position, 1.0); vV = -q.xyz; gl_Position = projectionMatrix * q; }',
      fragmentShader: `${GLSL_NOISE} varying vec3 vN, vV, vO; varying vec2 vQ; uniform float uK, uT; void main(){ float t = vQ.y, a = vQ.x * 6.28318; float f = 1.0 - abs(dot(normalize(vN), normalize(vV))), rim = pow(f, 1.6);
        vec3 d = vec3(cos(a), sin(a), 0.0); float s1 = fbm3(vec3(d.xy * 5.0, t * 2.2 - uT * 5.0)), s2 = vn3(vec3(d.xy * 26.0, t * 3.0 - uT * 11.0)); float st = smoothstep(0.30, 0.80, s1 * 0.62 + s2 * 0.38);
        float nose = exp(-t * 7.0), tail = exp(-t * 2.6) * smoothstep(1.0, 0.55, t), under = mix(0.45, 1.0, smoothstep(0.35, -0.7, sin(a))); float b = (nose * 1.1 + tail * (0.18 + 1.25 * st)) * (0.20 + 1.0 * rim) * under;
        vec3 c = mix(vec3(1.0, 0.20, 0.045), vec3(1.0, 0.52, 0.22), clamp(b * 1.3, 0.0, 1.0)); c = mix(c, vec3(1.0, 0.86, 0.72), smoothstep(0.55, 1.4, b)); gl_FragColor = vec4(c * b * uK * 2.4, 1.0); }` });
    const o = new THREE.Mesh(G, m); o.scale.setScalar(0.1); o.renderOrder = 6; o.frustumCulled = false; g.add(o); return o;
  }
  let sheath = null;
  // air struck at kilometres a second: it glows under the nose and the wing edges and streams away behind
  function burn(dt) {
    const air = rho(Math.max(0, s.pos.y)), k = s.phase === 'fly' ? smooth(200, 1.2e4, 0.5 * air * s.v * s.v) * smooth(700, 2600, s.v) : 0; s.heat = damp(s.heat, k, 2.5, dt); if (s.heat < 0.01) { if (home) { home.visible = sheath.visible = false; fire.clear(); } return; }
    if (!fire) { home = new THREE.Group(); near.add(home); fire = createBurning(home, { threads: true }); sheath = makeSheath(); } home.visible = sheath.visible = true; sheath.material.uniforms.uK.value = s.heat * (0.9 + 0.1 * Math.sin(st.t * 47)); sheath.material.uniforms.uT.value = st.t; home.position.copy(s.pos); const H = s.heat, q = g.quaternion;
    const shed = (name, n, size, sp, reach, spread) => { const K = fire.kinds[name], n0 = K.particleNum, life = []; fire.add(name, fire.due(n, dt), (p, v) => { const z = -4.9 + 9 * R() ** 1.7, wd = z < -4 ? 0.9 : z < 0 ? 1.75 : 2 + (z - 0) * 0.62, x = (R() * 2 - 1) * wd, v0 = sp * (0.7 + 0.6 * R()); p.set(x, -0.62 + 0.9 * R() ** 2 * (Math.abs(x) > wd * 0.8 ? 1 : 0.3) + (Math.abs(x) > 2.1 ? (Math.abs(x) - 2.1) * 0.5 : 0), z).applyQuaternion(q); v.set(x * spread + (R() - 0.5) * 3, (R() - 0.62) * 5, v0).applyQuaternion(q); life.push(reach * (0.5 + R()) / v0); }, size); for (let i = n0; i < K.particleNum; i++) K.particles[i].life = life[i - n0]; };
    shed('thread', 420 * H, 2.2, 74, 13, 0.7); shed('spark', 90 * H * H, 1.4, 85, 24, 1.4); a1.copy(cam.position).sub(s.pos); fire.update(dt, a1, 3.5);
  }

  // ---------------- behind it ----------------
  function shipEye(dt, o) { s.camQ.slerp(s.q, 1 - Math.exp(-(s.phase === 'settle' || s.phase === 'down' ? 1.3 : 3.2) * dt)); o.p.set(0, 6, 27.5 + s.boost * 1.2).applyQuaternion(s.camQ).add(s.pos); o.q.copy(s.camQ).multiply(q1.setFromAxisAngle(X, -0.03)); const f = T.height(o.p.x, o.p.z, 1) + 1.6; if (o.p.y < f) o.p.y = f; s.fov = damp(s.fov, 56 + s.boost * 4, 2.5, dt); o.fov = s.fov; const k = s.shake * 0.06; o.p.x += k * Math.sin(st.t * 61); o.p.y += k * Math.sin(st.t * 53); return o; }
  const eye = { p: V(), q: Q(), fov: 56 }, set = (o) => { cam.position.copy(o.p); cam.quaternion.copy(o.q); st.fov = o.fov; camP.copy(o.p); look.set(0, 0, -1).applyQuaternion(o.q); };
  function camera(dt) {
    if (s.phase === 'out') { w.walkCam(dt); const k = smooth(0.1, 1, s.t / 2.6); eye.p.lerpVectors(from.p, cam.position, k); eye.q.slerpQuaternions(from.q, cam.quaternion, k); eye.fov = lerp(from.fov, st.fov, k); const f = T.height(eye.p.x, eye.p.z, 0.5) + 0.5; if (eye.p.y < f) eye.p.y = f; set(eye); return; }
    st.fpk = 0; shipEye(dt, eye); const blend = s.phase === 'in' ? s.t / 3.4 : s.phase === 'lift' && L.b ? (s.t + 1.5) / 3.4 : s.phase === 'pick' ? s.t / 2.6 : 1;
    if (blend < 1) { const k = smooth(0, 1, blend); if (s.phase === 'pick') from.p.addScaledVector(L.vel, dt); eye.p.lerpVectors(from.p, eye.p, k); eye.q.slerpQuaternions(from.q, eye.q, k); eye.fov = lerp(from.fov, eye.fov, k); } set(eye);
  }
  return { s, g, step, camera, idle, pick, place,
    // taken over from space in full flight
    enter(p) { unpark(); s.on = true; st.mode = 'ship'; st.phase = 'ship'; hero.root.visible = false; s.pos.copy(p.pos); s.q.copy(p.q); s.camQ.copy(p.camQ); s.v = p.v; s.sx = p.sx; s.sy = p.sy; s.boost = p.boost; s.fov = p.fov; s.thrust = 0.3 + 0.7 * p.boost; s.legs = 0; s.wait = 0; s.idle = 0; s.bx = s.by = 0; hold('fly'); st.pos.copy(s.pos); st.vel.copy(dirOf(fwd)).multiplyScalar(s.v); place(); g.visible = true; camera(0); },
    pose: () => ({ pos: s.pos, q: s.q, camQ: s.camQ, v: s.v, sx: s.sx, sy: s.sy, boost: s.boost, fov: s.fov }) };
}
