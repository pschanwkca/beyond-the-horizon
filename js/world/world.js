// Beyond the Horizon · 落地: leave the ship in orbit, fall, brake, land on your own feet, walk, and climb back up. One unbroken
// piece of play on every world, with its real gravity, air, sky and Sun. First or third person at any time.
import * as THREE from 'three';
import { createPost } from '../post.js';
import { createPlayer } from '../player.js';
import { loadBodies } from '../body.js';
import { makeEnv } from '../env.js';
import { input, consume, endFrame, bindSurface, bindButtons, press, release } from '../input.js';
import { audio } from '../audio.js';
import { music, fx, voice, loadFx, opts as sndOpts } from '../music.js';
import { makeEphem, daysNow } from '../ephem.js';
import { clamp, lerp, smooth, damp, dampAngle } from '../util.js';
import { createTerrain } from './terrain.js';
import { createSky } from './sky.js';
import { createStones } from './stones.js';
import { createDust } from './dust.js';
import { SITES } from './sites.js';
import { makeVisor } from '../eye.js';
import { lope, plant, loadMotion } from '../motion.js';
import { createShip } from './ship.js';
import { wildSite, wildBase } from './wild.js';
import { HAND, turnAt } from '../cruise.js';

const $ = (id) => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
export { SITES };
const SND = {
  moon: { mus: 'still', step: 'dust', lp: 620 }, mercury: { mus: 'still', step: 'dust', lp: 620 }, venus: { mus: 'haze', step: 'rock', bed: 'venus', bedV: 0.5 }, io: { mus: 'haze', step: 'sand', lp: 700 },
  europa: { mus: 'ice', step: 'ice', lp: 900, crack: 1 }, enceladus: { mus: 'ice', step: 'sand', lp: 800, bed: 'geyser', bedV: 0.10 }, titan: { mus: 'amber', step: 'wet', bed: 'titan', bedV: 0.34 }, kraken: { mus: 'amber', step: 'wet', bed: 'sea', bedV: 0.5 },
  triton: { mus: 'ice', step: 'ice', lp: 900, crack: 0.5 }, ganymede: { mus: 'ice', step: 'ice', lp: 800, crack: 0.3 }, callisto: { mus: 'still', step: 'dust', lp: 620 }, mars: { mus: 'dust', step: 'sand', lp: 3200, bed: 'mars', bedV: 0.24 }, abyss: { mus: 'deep', bed: 'under', bedV: 0.5 }, home: { mus: '', step: 'sand', bed: 'sea', bedV: 0.62 },
};
// how light the photograph from orbit is, against the ground painted from close up
const FROM_SPACE = {};
// how high the land lies past the edge of the measured square, so that no edge shows from the air
const EDGE = { titan: 45 };
const store = { get(k, d) { try { const v = localStorage.getItem('bth.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('bth.' + k, JSON.stringify(v)); } catch (e) {} } };
let bound = false, dataP = null;
const solData = () => dataP || (dataP = fetch(new URL('../../data/sol.json', import.meta.url)).then((r) => r.json()));
// an early call while still in orbit: the files are then already there when you jump
export async function preload(id) { const S = wildBase(id); if (!S) return; const { loadTile } = await import('./terrain.js'); await Promise.all([solData(), loadBodies(), ...new Set([...(S.macro || []), ...S.layers].map((l) => l.t))].map((x) => (typeof x === 'string' ? loadTile(x) : x))).catch(() => {}); }

// the next day on which the Sun stands over a place the way the place was made for (or today, if it does already)
export async function litDay(id, day) {
  const S = SITES[id], E = makeEphem(await solData()), RD = 180 / Math.PI, e0 = S.sunAt ? Math.asin(S.sunAt[1] / Math.hypot(...S.sunAt)) * RD : 0, [lo, hi] = S.elev || [e0 - 9, e0 + 9], step = S.step || (S.body === 'venus' ? 0.5 : 0.1);
  const look = (d) => { const by = E.at(d), B = by[S.body], F = E.local(B, S.lat, S.lon), s = B.p.clone().negate().normalize().dot(F.U); let ok = true; if (S.apart) { const o = B.p.clone().addScaledVector(F.U, B.R), a = by[S.apart[0]].p.clone().sub(o).normalize(); ok = a.dot(o.clone().negate().normalize()) < Math.cos(S.apart[1] / RD); } return [Math.asin(s) * RD, ok]; };
  let [e, ok] = look(day), was = e, best = day, bd = 1e9; if (ok && e > lo - 3 && e < hi + 12) return day;
  for (let i = 1; i < 4000; i++) { const d = day + i * step; [e, ok] = look(d); if (ok) { const c = Math.max(lo - e, e - hi, 0); if (c < bd - 0.01) { bd = c; best = d; } if (c === 0 && (S.anyway || S.sunAt || (S.eve ? e < was : e > was))) return d; } was = e; }
  return best;
}

// spot: come down by ship. { site } a place in the list, or { body, lat, lon } anywhere on that world; made unseen, on the given day, while space is still
// on screen. seam: js/journey.js, which joins the two pictures
export async function startWorld({ spot = null, seam = null, wake = false, renderer, id, onExit, onSpace, onNext, day = null, q = 1, at = 'fall' }) {
  const S = spot ? (spot.lat != null ? wildSite(spot.body, spot.lat, spot.lon) : { ...SITES[spot.site], elev: null, sunAt: null }) : SITES[id], box = $('wd'); if (!S) throw new Error('no such place: ' + id); if (spot) id = spot.site || spot.body;
  const flown = seam && HAND[S.body] && !S.swim && !S.hidden; if (spot && EDGE[id] != null) S.base = EDGE[id]; if (flown && spot) S.fromSpace = [HAND[S.body] * 90, HAND[S.body] * 850, FROM_SPACE[S.body] || 1];
  $('wdFade').style.transition = 'none'; $('wdFade').style.opacity = spot ? 0 : 1; if (!spot) box.classList.remove('hidden'); box.classList.toggle('touch', input.touch); $('wdPause').classList.add('hidden'); $('wdName').textContent = `${S.name}　${S.place}`; $('wdEnv').textContent = ''; $('wdObj').textContent = ''; $('wdSay').classList.remove('on'); $('wdHint').classList.remove('on'); $('wdFly').classList.remove('on'); $('wdMk').innerHTML = ''; $('wdBeat').className = ''; $('wdCard').classList.remove('on'); box.classList.remove('cine');
  audio.start(window.__bthAC); loadFx(); const au = SND[id] || { mus: 'still', step: 'dust', lp: 650 }; music.warm(S.swim ? [au.mus] : ['fall_a', 'fall_b', au.mus || 'theme']);
  const tm0 = renderer.toneMapping, te0 = renderer.toneMappingExposure, sm0 = renderer.shadowMap.enabled, ac0 = renderer.autoClear, grab = () => { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = S.exposure || 1.25; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.autoClear = true; }; if (!spot) grab();
  const [data] = await Promise.all([solData(), loadBodies().catch((e) => console.warn('bodies', e))]);

  // ---------------- the real sky at the real time ----------------
  const E = makeEphem(data); let d = day ?? daysNow(); const alt = (dd) => { const by = E.at(dd), B = by[S.body], F = E.local(B, S.lat, S.lon); return Math.asin(B.p.clone().negate().normalize().dot(F.U)) * 180 / Math.PI; };
  const sep = () => { if (!S.apart) return true; const by = E.by, B = by[S.body], F = E.local(B, S.lat, S.lon), o = B.p.clone().addScaledVector(F.U, B.R), a = by[S.apart[0]].p.clone().sub(o).normalize(); return a.dot(o.clone().negate().normalize()) < Math.cos(S.apart[1] * Math.PI / 180); };
  if (S.elev) { let e0 = alt(d); for (let i = 0; i < 4000; i++) { const e1 = alt(d + S.step); if (e1 >= S.elev[0] && e1 <= S.elev[1] && (S.anyway || (S.eve ? e1 < e0 : e1 > e0)) && sep()) { d += S.step; break; } e0 = e1; d += S.step; } }
  const by = E.at(d), B = by[S.body], F = E.local(B, S.lat, S.lon), obs = B.p.clone().addScaledVector(F.U, B.R), sun = F.to(obs.clone().negate()).normalize(), sunR = Math.asin(695700 / obs.length());
  if (S.sunAt) sun.set(...S.sunAt).normalize();
  const qi = B.q.clone().invert(), frame = { E: F.E.clone().applyQuaternion(qi), U: F.U.clone().applyQuaternion(qi), N: F.S.clone().negate().applyQuaternion(qi) };
  const globe = await new Promise((ok) => { const t = new THREE.TextureLoader().load(new URL('../../tex/sol/' + (S.globe || S.body) + '.jpg', import.meta.url).href, ok, undefined, () => ok(t)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; });
  if (S.relief) { const t = await new THREE.TextureLoader().loadAsync(new URL('../../tex/sol/' + S.relief, import.meta.url).href).catch(() => null); if (t) { t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; S.uniforms = { ...(S.uniforms || {}), uGlobeN: { value: t } }; } }
  const T = await createTerrain(renderer, S, { sun, q, globe, frame }), sunL = T.uni.uSun.value, tQ = new THREE.Quaternion(), tM = new THREE.Matrix4();
  const near = new THREE.Scene(), far = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, 0.1, 4000), camF = new THREE.PerspectiveCamera(62, 1, 300, 4e6), post = createPost(renderer);
  post.look({ bloom: 0.22, thr: 1.25, vig: 0.24, grain: 0.022, split: 0, ...(S.look || {}) });
  near.add(T.near); far.add(T.far);
  const worlds = (S.sky || []).filter((w) => by[w] && w !== S.body).map((w) => ({ id: w, b: by[w], p: by[w].p.clone().sub(obs), sun: obs, gain: (S.sunC[0] + S.sunC[1]) / 2 * (S.skyGain || 1), k: (S.skyK || {})[w] })).sort((a, b) => b.p.length() - a.p.length());
  const sky = await createSky({ frame: F, sunDir: sun, sunR, worlds, starK: S.starK ?? 1, sunC: S.discC || [1, 0.97, 0.92] }); far.add(sky.g);
  if (S.dome) far.add(S.dome({ THREE, T, sun, S }));

  // ---------------- light for things that are not ground ----------------
  const key = new THREE.DirectionalLight(S.sunC[0] > 0 ? new THREE.Color(S.sunC[0], S.sunC[1], S.sunC[2]).multiplyScalar(1 / S.sunC[0]) : new THREE.Color(1, 1, 1), Math.PI * S.sunC[0] * (S.suitK || 0.42)); key.castShadow = true; key.shadow.mapSize.set(q ? 2048 : 1024, q ? 2048 : 1024); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; near.add(key, key.target);
  const bn = S.bounce || [0, 0, 0], ab = S.skyC || [0, 0, 0], hemi = new THREE.HemisphereLight(new THREE.Color(ab[0] + 0.02, ab[1] + 0.02, ab[2] + 0.022), new THREE.Color(bn[0], bn[1], bn[2]), Math.PI * (S.hemiK || 1)); near.add(hemi);
  const gc = S.envGround || [0.12, 0.115, 0.105]; near.environment = makeEnv(renderer, { zenith: S.envZen || 0x020203, horizon: S.envHor || 0x050506, ground: new THREE.Color(...gc), sun, sunColor: 0xffffff, sunK: S.air ? 0.4 : 1, band: S.air ? 0.4 : 0.02, gain: S.envGain || 1 });
  const lamp = new THREE.SpotLight(0xfff0dc, 0, 60, 0.55, 0.6, 1.6); near.add(lamp, lamp.target);

  const hero = createPlayer(near, { noShadow: true }); hero.setSuit(true); hero.setRocket(true); hero.heal(); hero.root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); hero.shadow.visible = true; hero.groundAt = (x, z) => ground(x, z);
  const foot = S.fogGL ? { fogGL: S.fogGL, decl: S.fogDecl || '' } : {};
  const stones = S.rock ? createStones(near, T, { ...S.rock, ...foot, skip: (x, z) => keep.some((k) => Math.hypot(x - k[0], z - k[1]) < k[2]) }) : null, keep = S.keep || [];
  const dust = createDust(near, T, { g: S.g, ...S.dust, ...foot });

  // ---------------- state ----------------
  const st = { t: 0, day: d, mode: 'fly', phase: 'fall', yaw: 0, pitch: 0.2, dist: 5.2, fp: !!store.get('fp', false), fpk: 0, pos: V(), vel: V(), thrust: 0, idle: 9, guide: true, brake: false, rate: 1, paused: false, shake: 0, hop: 0, side: 1, air: 0, sayT: 0, q: [], once: {}, landed: false, hold: 0, bob: 0, fov: 62, sunK: 1, dead: 0, target: V(...(S.target || [0, 0, 0])), hurt: 0, stepD: 0, vis: 1, exp: 1, box: 0 };
  const once = (k) => (st.once[k] ? false : (st.once[k] = 1, true));
  const ground = (x, z) => { let h = T.height(x, z, 0.25); for (const c of ctx.solid) if (c.top != null && Math.abs(x - c.x) < c.w && Math.abs(z - c.z) < c.l) h = Math.max(h, c.top); return h; };
  const ui = { say(who, text, dur) { st.q.push([who, text, dur || Math.max(2.8, text.length * 0.16 + 1.2)]); }, clear() { st.q.length = 0; st.sayT = 0; voice.hush(); }, obj(t) { $('wdObj').textContent = t || ''; }, hint(t, s = 6) { $('wdHint').textContent = t; $('wdHint').classList.add('on'); clearTimeout(st.hT); st.hT = setTimeout(() => $('wdHint').classList.remove('on'), s * 1000); }, card(html) { const c = $('wdCard'); if (!html) { c.classList.remove('on'); st.card = false; return; } c.innerHTML = html; c.classList.add('on'); c.scrollTop = 0; st.card = true; const b = c.querySelector('button[data-x]'); if (b) b.onclick = () => ui.card(null); } };
  const ctx = { THREE, renderer, S, T, near, far, sun, st, hero, ui, audio, input, once, ground, dust, stones, sky, store, solid: [], marks: [], things: [], tick: [], day: d, by, frame: F, obs, q, touch: input.touch, V, cam, post, key, hemi, lamp, makeEnv, music, fx, alive: () => run, press, release, go(n, o) { stop(() => onNext(n, o)); }, leave() { stop(() => onSpace(S.body)); } };
  window.WDctx = ctx;

  // markers: {x, y, z, name, cls}
  ctx.mark = (o) => { const el = document.createElement('div'); el.className = o.cls || ''; el.innerHTML = `<i></i><span>${o.name || ''}</span><br><span class="num"></span>`; $('wdMk').appendChild(el); o.el = el; o.on = o.on ?? true; ctx.marks.push(o); return o; };
  // things to use: {x, y, z, r, label, act}
  // big things seen from far and near: drawn in whichever picture they belong to
  ctx.big = (mesh, x, y, z, nearAt = 700) => { const o = { mesh, x, y, z, nearAt }; mesh.frustumCulled = false; ctx.bigs.push(o); far.add(mesh); return o; }; ctx.bigs = [];
  ctx.thing = (o) => { ctx.things.push({ r: 2.6, on: true, ...o }); return ctx.things[ctx.things.length - 1]; };

  // ---------------- flying ----------------
  const fwd = V(), rgt = V(), acc = V(), a1 = V(), a2 = V(), a3 = V(), camP = V(), look = V(), headP = V();
  const rho = (h) => (S.air ? (S.air.rho ? S.air.rho(h) : S.air.rho0 * Math.exp(-Math.max(0, h) / S.air.H)) : 0);
  function fly(dt) {
    const h = st.pos.y - ground(st.pos.x, st.pos.z), v = st.vel, T0 = S.thrust, stick = Math.hypot(input.move.x, input.move.y), rise = input.held.has('jump') || input.held.has('rise'), sink = input.held.has('sink'), boost = input.held.has('dodge') || input.held.has('boost') || input.held.has('sprint'), bk = boost ? 1.9 : 1;
    fwd.set(-Math.sin(st.yaw), 0, -Math.cos(st.yaw)); rgt.set(Math.cos(st.yaw), 0, -Math.sin(st.yaw)); acc.set(0, 0, 0);
    if (stick > 0.05) { st.idle = 0; acc.addScaledVector(fwd, input.move.y).addScaledVector(rgt, input.move.x).multiplyScalar(T0 * 0.8 * bk * (h > 2500 ? 2.2 : 1)); } else st.idle += dt;
    if (rise) { acc.y += T0 * bk; st.idle = 0; } if (sink) { acc.y -= T0 * 0.6 * bk; }
    // left alone, the pack steers toward the marked place and takes off sideways speed near the ground
    if (stick <= 0.05) { if (st.phase === 'fall' && st.guide && st.idle > 2.5 && h > 60) { const ttg = clamp(Math.max(10, h / Math.max(12, -v.y + 6)), 8, 90); a1.set(st.target.x - st.pos.x, 0, st.target.z - st.pos.z).divideScalar(ttg); const m = a1.length(), mx = 40 + h * 0.03; if (m > mx) a1.multiplyScalar(mx / m); acc.x += clamp((a1.x - v.x) * 0.5, -T0 * 0.7, T0 * 0.7); acc.z += clamp((a1.z - v.z) * 0.5, -T0 * 0.7, T0 * 0.7); } else { const k = h < 400 ? 1.1 : 0.12; acc.x -= clamp(v.x * k, -T0, T0); acc.z -= clamp(v.z * k, -T0, T0); } }
    else { const lim = 34 + h * 0.10 + (boost ? 30 : 0), hv = Math.hypot(v.x, v.z); if (hv > lim) { acc.x -= v.x / hv * (hv - lim) * 1.2; acc.z -= v.z / hv * (hv - lim) * 1.2; } }
    // the suit will not let you die on the way down: when the ground is a braking distance away it brakes
    const drag = rho(h), kd = drag * (S.cda || 0.9) / (S.mass || 260) * 0.5;
    if (v.y < 0) { const need = (v.y * v.y - 2.2) / (2 * Math.max(h - 1.4, 0.4)) + S.g - kd * v.y * v.y; if (!st.brake && need > T0 * 0.92 && v.y < -2.4 && h < 12000) { st.brake = true; if (st.phase === 'fall' && h > 200 && once('brake')) ui.say('六分儀', S.brakeLine || '我嚟煞車。抓緊。', 2.6); } if (st.brake) { acc.y = Math.max(acc.y, need); if (v.y > -2.0 || h < 0.5) st.brake = false; } } else st.brake = false;
    if (S.floaty && v.y < -S.floaty && h < 60 && !sink) acc.y += (-(v.y + S.floaty)) * 2;
    const push = acc.length(); const vm = v.length(); if (kd > 0 && vm > 0.01) { const f = Math.min(kd * vm, 0.9 / Math.max(dt, 1e-3)); acc.addScaledVector(v, -f); }
    acc.y -= S.g * Math.pow(S.R / (S.R + Math.max(0, st.pos.y)), 2); v.addScaledVector(acc, dt); st.pos.addScaledVector(v, dt); st.thrust = damp(st.thrust, clamp(push / (T0 * 1.3), 0, 1), 9, dt); st.h = h; st.qd = 0.5 * drag * vm * vm;
    const g1 = ground(st.pos.x, st.pos.z); if (st.pos.y <= g1 + 0.01 && v.y <= 0) land(-v.y, g1);
  }
  function land(vy, g) {
    st.pos.y = g; const hs = Math.hypot(st.vel.x, st.vel.z), hard = Math.hypot(vy, hs * 0.5); hero.st.mode = 'walk'; hero.st.onGround = true; hero.st.vy = 0; hero.st.speed = Math.min(hs, 4); st.vel.set(0, 0, 0); st.mode = 'walk'; st.air = 0; st.brake = false; st.pos.y = g; st.settle = Math.min(1, hard / 4);
    audio.burst(130, 0.35, Math.min(0.5, 0.12 + hard * 0.04), 'lowpass'); st.shake = Math.max(st.shake, Math.min(0.6, hard * 0.06)); for (let i = 0; i < 26 + hard * 12; i++) { const a = Math.random() * 6.283, s = 0.6 + Math.random() * (1.2 + hard * 0.5); dust.emit(st.pos.x, g + 0.04, st.pos.z, Math.cos(a) * s, 0.25 + Math.random() * 0.5, Math.sin(a) * s, 2.4 / Math.max(0.6, S.g) + 0.6, 0.12, 0.34); }
    st.level = 1; if (!st.landed) { st.landed = true; st.phase = 'ground'; ctx.onLand && ctx.onLand(); }
  }

  // ---------------- on foot ----------------
  function walk(dt) {
    const p = hero.st, mv = Math.hypot(input.move.x, input.move.y), mag = Math.min(1, mv), [w0, w1, w2] = S.walk, run = input.held.has('dodge') || input.held.has('sprint') || (input.touch && mag > 0.97), top = (run ? w2 : mag > 0.65 ? w1 : w0) * (S.windK || 1);
    fwd.set(-Math.sin(st.yaw), 0, -Math.cos(st.yaw)); rgt.set(Math.cos(st.yaw), 0, -Math.sin(st.yaw)); a1.set(0, 0, 0).addScaledVector(fwd, input.move.y).addScaledVector(rgt, input.move.x); if (mag > 0.02) a1.normalize();
    const sl = T.slope(st.pos.x, st.pos.z, 0.6), climb = mag > 0.02 ? sl.x * a1.x + sl.z * a1.z : 0, tv = mag > 0.05 && !st.frozen ? top * Math.max(0.25, 1 - Math.max(0, climb) * 0.9) : 0;
    const eye = st.fpk > 0.5; st.mv = st.mv ?? p.yaw; if (p.speed < 0.15 && mag < 0.05) st.mv = p.yaw;
    p.speed = damp(p.speed, tv, p.onGround ? (S.g < 3 ? 3.2 : 7) : 0.5, dt); if (mag > 0.05 && !st.frozen) { if (p.speed < 0.3) st.mv = Math.atan2(a1.x, a1.z); else st.mv = dampAngle(st.mv, Math.atan2(a1.x, a1.z), p.onGround ? (S.g < 3 ? 6 : 10) : 1.6, dt); }
    p.back = eye && Math.cos(st.mv - st.yaw - Math.PI) < -0.25 ? -1 : 1; p.yaw = eye ? dampAngle(p.yaw, st.yaw + Math.PI, 14, dt) : dampAngle(p.yaw, st.mv, 12, dt);        // through his own eyes he faces where you look and sidesteps
    const dx = Math.sin(st.mv), dz = Math.cos(st.mv), x0 = st.pos.x, z0 = st.pos.z; st.pos.x += dx * p.speed * dt; st.pos.z += dz * p.speed * dt;
    for (const c of ctx.solid) { if (c.top != null && Math.abs(x0 - c.x) < c.w && Math.abs(z0 - c.z) < c.l) continue; if (c.r) { const ex = st.pos.x - c.x, ez = st.pos.z - c.z, l = Math.hypot(ex, ez), r = c.r + 0.32; if (l < r && l > 1e-4 && st.pos.y < c.y1) { st.pos.x = c.x + ex / l * r; st.pos.z = c.z + ez / l * r; } } }
    if (stones) for (const o of stones.near) { const ex = st.pos.x - o.x, ez = st.pos.z - o.z, l = Math.hypot(ex, ez), r = o.r * 0.72 + 0.25; if (l < r && l > 1e-4 && st.pos.y < o.y + o.r * 0.55) { st.pos.x = o.x + ex / l * r; st.pos.z = o.z + ez / l * r; } }
    const g = ground(st.pos.x, st.pos.z), lope = S.g < 3 && p.speed > 1.1; st.air += dt;
    if (p.onGround) {
      if (consume('jump') && !st.frozen) { p.vy = S.jump; p.onGround = false; st.air = 0; st.hold = 0; st.lope = false; audio.burst(240, 0.14, 0.12, 'lowpass'); dust.step(st.pos.x, st.pos.z, p.yaw, 1.6); }
      else if (g < st.pos.y - 0.10 - p.speed * 0.02 && S.g < 3 && p.speed > 1.5) { p.onGround = false; p.vy = Math.min(0, (g - st.pos.y) * 2); st.air = 0; st.lope = true; }
      else { st.pos.y = g; p.vy = 0; if (lope && st.air > STANCE) { st.v0 = p.vy = S.hop * (0.55 + 0.45 * Math.min(1, p.speed / w1)) + Math.max(0, climb) * p.speed * 0.8; p.onGround = false; st.air = 0; st.lope = true; st.side = -st.side; footfall(st.side, 1); } else if (!lope && p.speed > 0.2) { st.stepD += p.speed * dt; if (st.stepD > 0.72) { st.stepD = 0; st.side = -st.side; footfall(st.side, 0.7); } } }
    }
    if (!p.onGround) {
      const vt = rho(0) > 0.5 ? 0.5 * rho(0) * (S.cda || 0.9) / (S.mass || 260) : 0; p.vy += (-S.g - vt * p.vy * Math.abs(p.vy)) * dt; st.pos.y += p.vy * dt; if (input.held.has('jump') && !st.frozen) { st.hold += dt; if (st.hold > 0.32 && !S.noFly) { takeoff(); return; } } else st.hold = 0;
      if (st.pos.y <= g) { st.pos.y = g; const im = -p.vy; p.vy = 0; p.onGround = true; st.settle = Math.min(1, im / 3.5); st.air = 0; if (im > 0.9) { footfall(st.side, 1); if (!st.lope) footfall(-st.side, 1); audio.burst(150, 0.16, Math.min(0.3, im * 0.05), 'lowpass'); st.puff = Math.min(1, (st.puff || 0) + 0.15 * im); } if (S.steep !== false) { const e = T.slope(st.pos.x, st.pos.z, 1); if (Math.hypot(e.x, e.z) > 1.1) { st.pos.x -= e.x * 0.3; st.pos.z -= e.z * 0.3; } } }
    }
    st.vel.set((st.pos.x - x0) / dt, p.vy, (st.pos.z - z0) / dt); st.thrust = damp(st.thrust, 0, 10, dt); st.h = st.pos.y - g; st.gy = g; p.lopeK = st.lope && S.g < 3 && p.speed > 0.7 ? 1 : 0; st.mag = mag;
  }
  const STANCE = 0.22;            // how long a boot stays down in the low-gravity stride
  function footfall(side, k) { const p = hero.st, cx = Math.cos(p.yaw), sx = Math.sin(p.yaw), x = st.pos.x + cx * 0.11 * side + sx * 0.10, z = st.pos.z - sx * 0.11 * side + cx * 0.10; if (S.prints !== false) dust.print(x, z, p.yaw + side * 0.06, S.prints || 1); dust.step(x, z, p.yaw, k * (0.4 + p.speed * 0.25)); if (!fx.play(au.step, { any: 5, vol: (st.fp ? 0.30 : 0.20) * k * (0.75 + Math.min(1, p.speed * 0.12)), rate: 0.92 + Math.random() * 0.16, lp: au.lp, pan: side * 0.12 })) audio.burst(S.stepF || 210, 0.07, 0.05 * k, 'lowpass'); }
  function takeoff() { hero.st.mode = 'fly'; hero.st.onGround = false; st.mode = 'fly'; st.phase = 'up'; st.idle = 0; st.vel.set(Math.sin(hero.st.yaw) * hero.st.speed, Math.max(1.5, hero.st.vy), Math.cos(hero.st.yaw) * hero.st.speed); audio.burst(300, 0.5, 0.25); }

  // the long low-gravity stride people found for themselves on the Moon: push off, float, land on the other foot
  const nrm = V(), lk = { side: 1, x: 0, z: 0, w: 0, up: 0, wx: 0, wz: 0, on: false };
  hero.rig.pose = (dt) => { const p = hero.st, r = hero.rig; st.settle = Math.max(0, (st.settle || 0) - dt * 2.4);
    if (st.mode === 'walk') {
      let drop = 0.17 * st.settle; const low = S.g < 3, w = low && st.lope ? smooth(0.7, 1.5, p.speed) : 0; st.lw = damp(st.lw || 0, w, w > (st.lw || 0) ? 7 : 5, dt); lk.w = damp(lk.w, 0, 16, dt);
      if (st.lw > 0.01) {
        const fly = !p.onGround, Tf = Math.max(0.35, 2 * (st.v0 || S.hop) / S.g), u = clamp(st.air / (fly ? Tf : STANCE), 0, 1); lope(r, u, !fly, st.side, st.lw, st.t);
        if (!fly && p.speed > 0.6) { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); if (!lk.on) { lk.on = true; lk.side = st.side; const f = Math.min(0.42, p.speed * STANCE * 0.62); lk.wx = st.pos.x + s * f + c * 0.10 * st.side; lk.wz = st.pos.z + c * f - s * 0.10 * st.side; } const dx = lk.wx - st.pos.x, dz = lk.wz - st.pos.z; lk.x = dx * c - dz * s; lk.z = dx * s + dz * c; lk.w = damp(lk.w, 1, 60, dt) * (u < 0.8 ? 1 : 1); lk.up = smooth(0.62, 1, u) * 0.05; drop += 0.075 * Math.sin(Math.PI * Math.min(1, u * 1.15)); } else lk.on = false;
      } else lk.on = false;
      if (r.mocap && p.lying <= 0) { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), sc = hero.root.scale.y, wx = (x, z) => st.pos.x + (x * c + z * s) * sc, wz = (x, z) => st.pos.z + (z * c - x * s) * sc, hgt = Math.max(0, st.pos.y - (st.gy ?? st.pos.y)), k = p.onGround ? 1 : clamp(1 - hgt / 0.35, 0, 1);
        plant(r, p, { dt, k, drop: p.onGround ? drop : 0, lean: p.onGround ? 0.42 * st.settle : 0, lock: lk.w > 0.02 && lk.on ? lk : null, rise: (x, z) => (ground(wx(x, z), wz(x, z)) - (st.gy ?? st.pos.y)) / sc, tilt: (x, z, o) => { const e = T.slope(wx(x, z), wz(x, z), 0.16); return o.set(-(e.x * c - e.z * s), 1, -(e.x * s + e.z * c)).normalize(); } }); }
      else { const s = st.settle; if (s > 0.01) { for (const l of [r.legL, r.legR]) { l.hp.rotation.x -= 0.65 * s; l.kn.rotation.x += 1.25 * s; l.an.rotation.x -= 0.55 * s; } r.body.position.y -= 0.20 * s; r.body.rotation.x += 0.16 * s; } }
    }
    if (S.swim && st.mode === 'fly') { const k = clamp(st.vel.length() / 2, 0.15, 1), a = Math.sin(st.t * (2.2 + 2.6 * k)), b = Math.cos(st.t * (2.2 + 2.6 * k)); r.legL.hp.rotation.x = 0.05 + a * 0.34 * k; r.legR.hp.rotation.x = 0.05 - a * 0.34 * k; r.legL.kn.rotation.x = 0.22 + Math.max(0, -b) * 0.5 * k; r.legR.kn.rotation.x = 0.22 + Math.max(0, b) * 0.5 * k; r.legL.an.rotation.x = r.legR.an.rotation.x = 0.55; r.armL.sh.rotation.set(-0.5 - 0.25 * b * k, 0, 0.42); r.armR.sh.rotation.set(-0.5 + 0.25 * b * k, 0, -0.42); }
    if (st.fpk > 0.5) { r.body.rotation.x *= 0.35; r.body.rotation.z *= 0.4; }
    for (const f of ctx.poses || []) f(dt, r); };
  ctx.poses = []; if (S.wild || spot) hero.st.yaw = 0; ctx.lampP = V(); ctx.lampD = V(0, 0, -1);

  // ---------------- the eye ----------------
  const parts = hero.rig.real ? hero.rig.real.parts : null; let fpNow = false;
  function setFP(on) { fpNow = on; hero.st.eye = on; if (!parts) { hero.root.visible = !on; return; } for (const k of ['hood', 'bubble', 'gold', 'head', 'hair', 'eyes']) parts[k].userData.v = parts[k].userData.v ?? true; if (on) { for (const k of ['hood', 'bubble', 'gold', 'head', 'hair', 'eyes']) { parts[k].userData.was = parts[k].visible; parts[k].visible = false; } } else for (const k of ['hood', 'bubble', 'gold', 'head', 'hair', 'eyes']) if (parts[k].userData.was != null) parts[k].visible = parts[k].userData.was; }
  const visor = makeVisor(sun, S); near.add(visor.mesh);
  function camera(dt) {
    const sens = input.touch ? 0.0058 : 0.0042, fp = st.fp && !st.cine; st.yaw -= input.look.dx * sens; st.pitch = clamp(st.pitch + input.look.dy * sens * 0.85, fp ? -1.35 : -0.75, fp ? 1.35 : 1.35); if (input.look.dx || input.look.dy) { st.lookI = 0; st.level = 0; } else st.lookI = (st.lookI || 0) + dt; if (st.level) { st.pitch = damp(st.pitch, 0.10, 1.6, dt); if (Math.abs(st.pitch - 0.10) < 0.01) st.level = 0; }
    st.fpk = damp(st.fpk, fp ? 1 : 0, 9, dt); const cp = Math.cos(st.pitch), sp = Math.sin(st.pitch); look.set(-Math.sin(st.yaw) * cp, -sp, -Math.cos(st.yaw) * cp);
    const flying = st.mode === 'fly', p = hero.st; headP.set(st.pos.x, st.pos.y + (flying ? 1.55 : 1.60) + hero.rig.body.position.y * 0.9, st.pos.z);
    if (st.fpk > 0.985) { if (!fpNow) setFP(true); hero.rig.neck.updateWorldMatrix(true, false); a1.setFromMatrixPosition(hero.rig.neck.matrixWorld); headP.set(lerp(st.pos.x, a1.x, 0.9) + Math.sin(p.yaw) * 0.20, a1.y + 0.17, lerp(st.pos.z, a1.z, 0.9) + Math.cos(p.yaw) * 0.20); st.bob += p.speed * dt * 4.4; if (st.mode === 'walk' && p.onGround && S.g >= 3) headP.y += Math.sin(st.bob) * 0.022 * Math.min(1, p.speed / 2); camP.copy(headP); }
    else { if (fpNow) setFP(false); const spd = st.vel.length(), D = lerp(st.dist + (flying ? 1.6 + 2.2 * smooth(20, 400, spd) : 0) + (S.camK || 0), 0.05, st.fpk); a2.copy(headP); a2.y -= 0.12; const side = 0.42 * (1 - st.fpk) * (flying ? 0.4 : 1); a2.addScaledVector(rgtOf(a3), side); camP.copy(a2).addScaledVector(look, -D); const g = T.height(camP.x, camP.z, 0.4) + 0.32; if (camP.y < g) camP.y = g; }
    if (st.shake > 0.002) { camP.x += (Math.random() - 0.5) * st.shake * 0.12; camP.y += (Math.random() - 0.5) * st.shake * 0.12; st.shake = Math.max(0, st.shake - dt * 1.4); }
    if (st.cam) st.cam(camP, look, dt);
    cam.position.copy(camP); cam.up.copy(UP); a3.copy(camP).add(look); cam.lookAt(a3); st.fov = damp(st.fov, (fp ? 72 : 60) + (flying ? 8 * smooth(40, 500, st.vel.length()) : 0) + (st.fovAdd || 0), 5, dt); 
  }
  const rgtOf = (o) => o.set(Math.cos(st.yaw), 0, -Math.sin(st.yaw));
  const ship = flown ? createShip({ ctx, st, hero, cam, ground, rho, walkCam: camera, camP, look }) : null, aboard = () => ship && ship.s.on; ctx.ship = ship;
  // far from the middle of the map the ground has turned under the sky: so do the stars, the Sun and its light
  function turn() { if (!ship) return; if (Math.hypot(st.pos.x, st.pos.z) < S.R * 0.0015) { tQ.identity(); } else turnAt(st.pos.x, st.pos.z, S.R, tQ).invert(); sky.turn.setFromMatrix4(tM.makeRotationFromQuaternion(tQ)); sunL.copy(sun).applyQuaternion(tQ); }

  // ---------------- heads-up ----------------
  const fmt = (h) => (h < 1000 ? h.toFixed(0) + ' m' : h < 1e5 ? (h / 1000).toFixed(h < 10000 ? 2 : 1) + ' km' : (h / 1000).toFixed(0) + ' km'), pj = V(); let hudT = 0;
  function hud(dt) {
    hudT -= dt; const flying = (st.mode === 'fly' || (aboard() && ship.s.phase !== 'out' && ship.s.phase !== 'in')) && !st.cine; box.classList.toggle('aboard', !!aboard()); $('wdFly').classList.toggle('on', flying);
    if (hudT <= 0) { hudT = 0.08; if (flying) { $('wdA').textContent = fmt(Math.max(0, st.h || 0)); $('wdVk').textContent = st.vel.y > 0.5 ? '上升' : '下降'; $('wdV').textContent = Math.abs(st.vel.y).toFixed(Math.abs(st.vel.y) < 10 ? 1 : 0) + ' m/s'; $('wdV').classList.toggle('warn', st.brake); $('wdH').textContent = Math.hypot(st.vel.x, st.vel.z).toFixed(0) + ' m/s'; const r = Math.round(st.rate); $('wdTk').style.display = $('wdT').style.display = r > 1 ? '' : 'none'; $('wdT').textContent = '快進 ×' + r; if (aboard()) { $('wdVk').textContent = st.vel.y > 0 ? '上升' : '下降'; const v = Math.abs(st.vel.y), u = Math.hypot(st.vel.x, st.vel.z), sp = (x) => (x < 2000 ? x.toFixed(0) + ' m/s' : (x / 1000).toFixed(1) + ' km/s'); $('wdV').textContent = sp(v); $('wdH').textContent = sp(u); $('wdV').classList.toggle('warn', false); $('wdTk').style.display = $('wdT').style.display = 'none'; } }
      const env = S.env ? S.env(Math.max(0, st.pos.y), st) : [S.temp, S.press]; $('wdEnv').textContent = `重力 ${S.g.toFixed(2)} m/s²　${env[0]}　${env[1]}`; }
    for (const m of ctx.marks) { const vis = m.on && !st.cine; if (!vis) { m.el.classList.remove('on'); continue; } pj.set(m.x, m.y ?? T.height(m.x, m.z, 1) + (m.up || 2.2), m.z); const dd = pj.distanceTo(st.pos), hz = Math.hypot(m.x - camP.x, m.z - camP.z); pj.y -= hz * hz / (2 * S.R); pj.project(cam); let x = pj.x, y = pj.y; const bh = pj.z > 1; if (bh) { x = -x; y = -y; } const off = bh || Math.abs(x) > 0.92 || Math.abs(y) > 0.86; if (off) { const k = Math.max(Math.abs(x) / 0.92, Math.abs(y) / 0.82, 1e-3); x /= k; y /= k; if (bh && Math.abs(y) < 0.4) y = -0.6; } m.el.classList.toggle('on', dd > (m.hide ?? 5) && dd < (m.max || 1e9)); m.el.classList.toggle('off', off); m.el.style.transform = `translate(${(x + 1) / 2 * W}px, ${(1 - y) / 2 * H}px) translate(-50%, -100%)`; m.el.lastElementChild.textContent = fmt(dd); }
    let best = null, bd = 1e9; if (!st.card) for (const o of ctx.things) { if (!o.on || (st.frozen && !o.always)) continue; const e = Math.hypot(o.x - st.pos.x, (o.y ?? st.pos.y) - st.pos.y, o.z - st.pos.z); if (e < o.r && e < bd) { best = o; bd = e; } } ctx.near = best; const ac = $('wdAct'); ac.classList.toggle('on', !!best); if (best && ac.dataset.l !== best.label) { ac.dataset.l = best.label; ac.innerHTML = `<kbd>E</kbd>${best.label}`; }
  }
  function sayTick(dt) { st.sayT -= dt; if (st.sayT <= 0) { const n = st.q.shift(), b = $('wdSay'); st.sayWho = n ? n[0] : ''; if (n) { $('wdWho').textContent = n[0]; $('wdTxt').textContent = n[1]; b.classList.add('on'); st.sayT = n[2]; ctx.voice && ctx.voice(n); } else { if (b.classList.contains('on')) ctx.quiet && ctx.quiet(); b.classList.remove('on'); st.sayT = 0; } } }

  // ---------------- what you hear ----------------
  const jet = fx.loop('jet', { lp: rho(0) > 0.05 ? 5000 : 420 }), bed = au.bed ? fx.loop(au.bed, { lp: au.lp || 9000 }) : null, fan = fx.loop('cabin', { lp: 1200 }); let brT = 0.6, brIn = true, crT = 9, musT = 0;
  function sound(dt, sp) {
    const air = rho(st.pos.y), low = st.mode === 'walk' || (st.h ?? 1e9) < 400;
    jet.set(st.thrust * (rho(0) > 0.05 ? 0.42 : 0.26), 0.12, 0.85 + st.thrust * 0.3); if (bed) bed.set(low || S.swim ? au.bedV * (S.windK || 1) * (ctx.bedK ?? 1) : 0, 1.4); fan.set(0.05, 1); audio.rumble(st.thrust * 0.12 + (ctx.rumble || 0)); audio.wind(clamp(Math.sqrt(air) * sp / 60 + (S.wind || 0) * 0.4, 0, 1) * 0.6, Math.min(9000, 240 + sp * 4));
    // breath: slow at rest, short and loud after a run or a hard landing
    st.puff = clamp((st.puff || 0) + (st.mode === 'walk' ? (hero.st.speed / (S.walk ? S.walk[2] : 4) - 0.42) * 0.10 : -0.05) * dt, 0, 1); brT -= dt; if (brT <= 0) { const E = st.puff, v = (st.fpk > 0.5 ? 0.12 : 0.05) * (1 + E * 1.8) * (ctx.breathK ?? 1), T = lerp(4.4, 1.7, E); if (fx.play(brIn ? 'in' : 'out', { any: 3, vol: v * (brIn ? 0.7 : 1), rate: lerp(0.9, 1.25, E), lp: 3600 })) { brT = T * (brIn ? 0.40 : 0.60); brIn = !brIn; } else brT = 0.5; }
    if (au.crack && st.mode === 'walk') { crT -= dt; if (crT <= 0) { crT = (14 + Math.random() * 26) / au.crack; fx.play('crack', { any: 4, vol: 0.10 + Math.random() * 0.14, rate: 0.7 + Math.random() * 0.4, lp: au.lp, pan: Math.random() * 1.4 - 0.7 }); } }
    // the score follows where you are, not the clock: the fall builds as the ground comes up, then nothing at all, then the place itself
    if (st.phase === 'fall' && !S.swim) { music.play(['fall_a', 'fall_b'], { fade: 5, gain: 0.8, layers: [1, 0.001] }); music.layer(1, smooth(0.10, 0.86, 1 - (st.h ?? S.alt0) / S.alt0) * (st.brake ? 1 : 0.9)); musT = 7; }
    else if (st.phase === 'up' && !aboard()) { music.play(['fall_a', 'fall_b'], { fade: 4, gain: 0.7, layers: [0.9, 0.001] }); music.layer(1, 0.55 * smooth(200, 4000, st.h || 0)); musT = 5; }
    else if (aboard() && (st.h ?? 0) > 9000) { music.play('horizon', { fade: 5, gain: 0.55 }); }
    else if (!ctx.hold) { if (musT > 0) { if (/^fall/.test(music.name)) music.stop(4); musT -= dt; } else music.play(au.mus, { fade: 7, gain: 0.85 }); }
  }
  ctx.music = music; ctx.fx = fx; ctx.voice = (n) => { if (n[0] === '萊拉') { fx.play('sq', { any: 2, vol: 0.10 }); music.duck(0.5); voice.hush(); } else { music.duck(1); if (n[0] === '六分儀') { fx.play('q1', { vol: 0.05 }); setTimeout(() => voice.say(n[0], n[1]), 260); } else voice.hush(); } }; ctx.quiet = () => { music.duck(1); };
  // ---------------- frame ----------------
  let run = true, live = !spot, last = performance.now(), W = 0, H = 0, dyn = 1, fS = 0, fN = 0; const PQ = [0.62, 0.85, 1][q];
  function size(fix) { const pr = fix || Math.min(devicePixelRatio || 1, 2) * PQ * dyn; if (W === innerWidth && H === innerHeight && Math.abs(renderer.getPixelRatio() - pr) < 0.001) return; W = innerWidth; H = innerHeight; renderer.setPixelRatio(pr); renderer.setSize(W, H, false); }
  function step(dt) {
    st.t += dt; sayTick(dt); if (consume('view')) { st.fp = !st.fp; store.set('fp', st.fp); $('wdView').textContent = st.fp ? '第三人稱' : '第一人稱'; }
    if (consume('interact')) { if (st.card) ui.card(null); else if (ctx.near) { const o = ctx.near; o.act(o); } }
    if (st.mode === 'fly') { const h = st.h ?? 1e9; let rt = 1; if (st.phase === 'fall' || (st.phase === 'up' && h > (S.fastFrom || 2500))) rt = S.rateAt ? S.rateAt(st.pos.y, st) : 1 + ((S.rate || 4) - 1) * smooth(1800, 9000, h) * (st.brake ? 0.35 : 1); st.rate = damp(st.rate, rt, 2.2, dt); let left = dt * st.rate; let n = 0; while (left > 1e-5 && st.mode === 'fly' && n++ < 60) { const e = Math.min(left, Math.max(0.03, left / 40)); fly(e); left -= e; } } else if (st.mode === 'walk') { st.rate = 1; walk(dt); } else if (st.mode === 'ship') { st.rate = 1; ship.step(dt); } else if (ctx.modes && ctx.modes[st.mode]) ctx.modes[st.mode](dt); turn(); if (ship) ship.idle();
    // the hero
    const p = hero.st, flying = st.mode === 'fly' || (aboard() && ship.s.phase !== 'out' && ship.s.phase !== 'in'); if (st.mode === 'ship') hero.root.rotation.set(0, p.yaw, 0); p.pos.copy(st.pos); p.thrust = st.thrust; hero.root.position.copy(st.pos);
    if (flying) { const hv = Math.hypot(st.vel.x, st.vel.z); p.yaw = dampAngle(p.yaw, st.fp || hv < 3 ? st.yaw + Math.PI : Math.atan2(st.vel.x, st.vel.z), 4, dt); st.lean = damp(st.lean || 0, clamp((acc.x * Math.sin(p.yaw) + acc.z * Math.cos(p.yaw)) * 0.03, -0.35, 0.45), 4, dt); hero.root.rotation.set(st.lean, p.yaw, 0, 'YXZ'); } else if (st.mode === 'walk') hero.root.rotation.set(0, p.yaw, 0);
    p.mode = flying ? (S.swim ? 'float' : 'fly') : st.mode === 'walk' ? 'walk' : p.mode; if (S.swim) p.thrust = 0; hero.animate(dt, st.t, st.mag || 0);
    p.say = st.sayWho === '維加' && st.sayT > 0.5 ? 1 : 0;
    if (S.swim) { p.thrust = 0; if (flying) { p.mode = 'float'; const hv = Math.hypot(st.vel.x, st.vel.z); st.lean = damp(st.lean || 0, clamp(hv * 0.32, 0, 1.15), 2.5, dt); hero.root.rotation.set(st.lean, p.yaw, 0, 'YXZ'); } }
    if (st.glow != null) hero.setShield(st.glow, st.vel.lengthSq() > 1 ? st.vel : UP);
    ctx.lampP.copy(headP); ctx.lampD.copy(look); for (const f of ctx.tick) f(dt, st.t);
    if (st.mode === 'ship') ship.camera(dt); else camera(dt);
    // sun and shadow follow him
    st.vis = damp(st.vis, T.sunAt(st.pos.x, st.pos.y + 1, st.pos.z), 5, dt); key.intensity = Math.PI * S.sunC[0] * (S.suitK || 0.42) * st.vis * (S.sunK ? S.sunK(st.pos.y) : 1);
    const bx = aboard() ? (st.h > 60 ? 9 : 34) : flying && st.h > 40 ? 5 : 24; if (bx !== st.box) { st.box = bx; Object.assign(key.shadow.camera, { left: -bx, right: bx, top: bx, bottom: -bx, near: 1, far: 260 }); key.shadow.camera.updateProjectionMatrix(); } const tx = key.shadow.mapSize.x, sn = 2 * bx / tx; key.target.position.set(Math.round(st.pos.x / sn) * sn, st.pos.y + (flying ? 0.9 : 0.4), Math.round(st.pos.z / sn) * sn); key.position.copy(key.target.position).addScaledVector(sunL, 130); night(dt);
    const uS = T.uni; uS.uSMat.value = key.shadow.matrix; if (key.shadow.map) { uS.uSM.value = key.shadow.map.depthTexture; uS.uSOn.value = 1; uS.uSPx.value = 1 / tx; } uS.uT.value = st.t;
    if (flying && !aboard() && st.h < 26) dust.jet(st.pos.x, st.pos.z, st.h, st.thrust, dt); if (stones) { const lo = st.h < 500; stones.show(lo); if (lo) stones.update(st.pos.x, st.pos.z, st.h > 60 ? 10 : 4, dt); }
    lamp.position.copy(headP); lamp.target.position.copy(headP).addScaledVector(look, 10); if (consume('lamp')) st.lamp = !st.lamp; lamp.intensity = damp(lamp.intensity, st.lamp ? (S.lampK || 60) : 0, 6, dt);
    // eyes: with sunlit ground in view there are no stars; look up and they come out
    const gl = clamp(0.62 - look.y * 1.7, 0, 1) * (S.air ? 1 : 1), sf = Math.max(0, look.dot(sun)); st.exp = damp(st.exp, 1 - Math.max(gl * 0.97, smooth(0.55, 0.95, sf)), 1.3, dt); renderer.toneMappingExposure = dusk() * (S.exposure || 1.25) * (S.air ? 1 : 1 + 0.75 * smooth(-0.3, 0.75, look.x * sun.x / (Math.hypot(sun.x, sun.z) || 1) + look.z * sun.z / (Math.hypot(sun.x, sun.z) || 1)) * (1 - smooth(0.90, 0.99, sf) * 0.6)); sky.set({ stars: (S.starK ?? 1) * (0.015 + 0.9 * st.exp * st.exp) * (S.starAt ? S.starAt(st.pos.y) : 1), px: renderer.getPixelRatio(), glare: st.visC * (S.glareK ?? 1) * (S.sunK ? S.sunK(st.pos.y) : 1) * (st.fp ? 1.15 : 1), disc: S.sunK ? S.sunK(st.pos.y) : 1 }); st.visC = damp(st.visC ?? 1, S.starK === 0 && !S.sunK(st.pos.y) ? 0 : T.sunAt(camP.x, camP.y, camP.z), 12, dt);
    visor.update(st.fpk, cam, st, dt); const sp = st.vel.length(); sound(dt, sp); 
    hud(dt); $('wdHurt').style.opacity = st.hurt = Math.max(0, st.hurt - dt); if (ship) { if (st.landed && st.mode === 'fly' && st.vel.y > 0 && st.h > Math.min(700, S.alt0 * 0.1)) ship.pick(); if (seam) seam.ground(api, dt); } else if (st.landed && st.mode === 'fly' && st.pos.y > (S.exitAlt || S.alt0 * 0.55) && !st.leaving) { st.leaving = true; ui.say('六分儀', '晨星號喺上面等緊。返去喇。', 2.4); fade(1, 1.6, () => stop(() => onSpace(S.body))); }
  }
  // by night: his lamps are all the light there is on a bare world, and where there is air the whole sky goes down with the Sun
  const dusk = () => (spot && (S.air || S.diffuse) ? lerp(0.05, 1, smooth(-0.16, 0.10, sunL.y)) : 1);
  function night() { if (!S.lamps || !S.wild) return; const u = T.uni, dark = sunL.y < 0.03, up = aboard() || (ship && !st.landed); if (dark && !st.nightOn) { st.nightOn = true; st.lamp = true; } let k = 0; if (up && dark && st.h < 260) { u.uLp.value.copy(ship.s.pos).sub(cam.position); u.uLp.value.y -= 0.8; u.uLd.value.set(0, 0, -1).applyQuaternion(ship.s.q); u.uLd.value.y -= 0.9; u.uLd.value.normalize(); k = (2 + st.h * st.h * 0.07) * smooth(260, 140, st.h); } else if (!up && st.lamp) { u.uLp.value.copy(ctx.lampP).sub(cam.position); u.uLd.value.copy(ctx.lampD); k = 15; } u.uLc.value.set(1, 0.95, 0.86).multiplyScalar(k); }
  function draw(pr = 0) {
    size(pr); const as = W / H, air = st.pos.y; cam.aspect = as; const fov = as < 1 ? 2 * Math.atan(Math.tan(st.fov * Math.PI / 360) / Math.max(as, 0.62) * 0.80) * 180 / Math.PI : st.fov; cam.fov = Math.min(fov, 96); const h = Math.max(1, camP.y - T.height(camP.x, camP.z, 8)), split = h > 1200 ? 0 : 830; cam.near = st.fpk > 0.9 ? 0.05 : 0.12; cam.far = S.nearFar || 5200; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    T.update(camP, split, q === 0 ? 0.28 : 0.2); camF.fov = cam.fov; camF.aspect = as; camF.near = split ? Math.max(120, 340 - h * 0.2) : h * 0.22; camF.far = Math.max(4e5, T.st.reach * 2.6); camF.quaternion.copy(cam.quaternion); camF.position.set(0, 0, 0); camF.updateProjectionMatrix(); camF.updateMatrixWorld();
    dust.update(0, H * renderer.getPixelRatio() * 0.5 / Math.tan(cam.fov * Math.PI / 360)); void air; for (const o of ctx.bigs) { const dx = o.x - camP.x, dz = o.z - camP.z, d = Math.hypot(dx, dz), nr = d < o.nearAt && split > 0; if (nr !== o.nr) { o.nr = nr; (nr ? near : far).add(o.mesh); } const dr = d * d / (2 * S.R); if (nr) o.mesh.position.set(o.x, o.y - dr, o.z); else o.mesh.position.set(dx, o.y - camP.y - dr, dz); } if (ctx.preDraw) ctx.preDraw(cam, camF); post.render(near, cam, W, H, st.t, { scene: far, cam: camF });
  }
  function frameF(now) { if (!run || !live) return; if (!window.__fbManual) requestAnimationFrame(frameF); const ms = now - last, dt = Math.min(ms / 1000, window.__bthDtMax || 0.05); last = now; if (consume('pause')) pause(!st.paused); if (st.paused) { endFrame(); return; } if (ms < 250 && !document.hidden) { fS += ms; fN++; if (fS > 1400) { const a = fS / fN; fS = fN = 0; if (a > 27) dyn = Math.max(0.55, dyn * 0.88); else if (a < 18.5) dyn = Math.min(1, dyn * 1.05); } } step(Math.max(dt, 1e-3)); dust.update(dt, 900); draw(); endFrame(); }
  function labels() { $('wdMus').textContent = '音樂 ' + (sndOpts.music ? '開' : '關'); $('wdVox').textContent = '六分儀把聲 ' + (sndOpts.voice ? '開' : '關'); $('wdVox').style.display = voice.has ? '' : 'none'; }
  function pause(p) { st.paused = p; $('wdPause').classList.toggle('hidden', !p); if (p) { audio.rumble(0); audio.wind(0); audio.hum(0); jet.set(0); bed && bed.set(0); fan.set(0); voice.hush(); input.held.clear(); music.duck(0.4); labels(); } else music.duck(1); }
  function fade(v, s, cb) { const f = $('wdFade'); f.style.transition = `opacity ${s}s`; void f.offsetWidth; f.style.opacity = v; if (cb) setTimeout(cb, s * 1000); }
  ctx.fade = fade; ctx.stop = (cb) => stop(cb); ctx.title = () => stop(onExit);
  const vis = () => { if (document.hidden && run && live) pause(true); };
  function stop(cb) { if (!run) return; run = false; document.removeEventListener('visibilitychange', vis); audio.rumble(0); audio.wind(0); audio.hum(0); jet.stop(); bed && bed.stop(); fan.stop(); voice.hush(); music.duck(1); music.stop(3); (ctx.dispose || []).forEach((f) => f()); T.dispose(); sky.dispose(); stones && stones.dispose(); dust.dispose(); globe.dispose(); for (const s of [near, far]) s.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && o.geometry) o.geometry.dispose(); }); if (near.environment) near.environment.dispose(); renderer.toneMapping = tm0; renderer.toneMappingExposure = te0; renderer.shadowMap.enabled = sm0; renderer.autoClear = ac0; box.classList.add('hidden'); $('wdFade').style.opacity = 0; ui.card(null); input.held.clear(); cb && cb(); }

  // ---------------- begin ----------------
  if (!bound) { bindSurface($('wdSurf'), { joyBase: $('wdStick'), joyKnob: $('wdKnob') }); bindButtons(box); bound = true; }
  $('wdMus').onclick = () => { music.on(!sndOpts.music); labels(); }; $('wdVox').onclick = () => { voice.on(!sndOpts.voice); labels(); };
  $('wdMenu').onclick = () => pause(true); $('wdResume').onclick = () => pause(false); $('wdQuit').onclick = () => stop(onExit); $('wdBack').onclick = () => stop(() => onSpace(S.body)); $('wdView').textContent = st.fp ? '第三人稱' : '第一人稱'; document.addEventListener('visibilitychange', vis);
  $('wdHelp').innerHTML = input.touch ? '左邊拖動行路或者橫移，右邊拖動望四周。撳「升」跳，長按就會點着 RJ-7 飛起。飛高就返到太空。' : 'WASD 行路或者橫移，拖動滑鼠望四周，空白鍵跳，長按就飛，C 下降，Shift 加速，B 轉第一或第三人稱，H 開燈，E 互動。飛高就返到太空。';
  if (S.setup) await S.setup(ctx);
  const api = { st, step, draw, T, hero, ctx, cam, camF, S, stop, sky, stones, dust, pause, ship, day: d, id, frame: F, go: () => { live = true; last = performance.now(); requestAnimationFrame(frameF); },
    // between the two pictures: on screen but not in charge of the clock; asleep; and every shader built before the first frame that needs it
    grab, tick(dt) { step(dt); dust.update(dt, 900); }, show() { grab(); W = 0; labels(); box.classList.remove('hidden', 'cine'); void box.offsetWidth; box.classList.remove('away'); $('wdPause').classList.add('hidden'); },
    box() { box.classList.add('away'); },
    rest() { live = false; box.classList.add('away'); audio.wind(0); jet.set(0); bed && bed.set(0); fan.set(0); setTimeout(() => { if (!live && box.classList.contains('away')) box.classList.add('hidden'); }, 900); }, get live() { return live; }, get ratio() { return Math.min(devicePixelRatio || 1, 2) * PQ * dyn; },
    async warm(X) { const te = renderer.toneMappingExposure; ship.enter({ pos: V(0, HAND[S.body] * 1000, 0), q: new THREE.Quaternion(), camQ: new THREE.Quaternion(), v: 1, sx: 0, sy: 0, boost: 0, fov: 56 }); size(renderer.getPixelRatio()); turn(); T.update(camP, 0, 0.2); await X.ready([near, cam], [far, camF]); renderer.toneMappingExposure = te; } };
  if (spot) { ui.obj(S.wild ? '貼近地面放手，就會自己着陸' : `${S.place.split('　')[0]}就喺下面。想落邊就落邊`); st.phase = 'ship'; $('wdView').textContent = st.fp ? '第三人稱' : '第一人稱'; return api; }
  if (at === 'ground') { st.mode = 'walk'; st.phase = 'ground'; st.landed = true; const p = S.spawn || [st.target.x - 14, st.target.z + 12, 0.8]; st.pos.set(p[0], ground(p[0], p[1]), p[1]); st.yaw = p[2]; hero.st.yaw = p[2] + Math.PI; hero.st.mode = 'walk'; stones && stones.flush(p[0], p[1]); ctx.onLand && ctx.onLand(true); }
  else { st.pos.set(S.start[0], S.alt0, S.start[1]); st.vel.set(...S.v0); st.yaw = Math.atan2(-(st.target.x - st.pos.x), -(st.target.z - st.pos.z)); st.pitch = 0.62; hero.st.yaw = st.yaw + Math.PI; hero.st.mode = 'fly'; ctx.onFall && ctx.onFall(); }
  st.h = st.pos.y - ground(st.pos.x, st.pos.z);
  step(0.016); draw(); if (wake) awake(); else fade(0, 1.2); if (!window.__fbManual) requestAnimationFrame(frameF); return api;

  // the first time: nothing, then the knocking, then a voice that says good morning
  function awake() {
    const f = $('wdFade'); st.paused = true; st.waking = true; st.q.length = 0; st.sayT = 0; $('wdSay').classList.remove('on'); $('wdHint').classList.remove('on'); box.classList.add('cine'); f.style.transition = 'none'; f.style.opacity = 1; f.style.pointerEvents = 'auto'; const TT = [], at = (s, cb) => TT.push(setTimeout(cb, s * 1000)), line = (t) => { f.innerHTML = t ? `<p>${t}</p>` : ''; };
    const over = () => { TT.forEach(clearTimeout); f.onclick = null; f.style.pointerEvents = ''; line(''); st.paused = false; st.waking = false; box.classList.remove('cine'); last = performance.now(); fade(0, 3.2); ctx.onFall && ctx.onFall(); };
    const kn = (k) => [0, 0.55, 1.1, 2.0, 2.35, 3.3].forEach((t) => TT.push(setTimeout(() => { audio.burst(62, 0.5, 0.5 * k, 'lowpass'); audio.tone(46, 0.35, 0.14 * k); }, t * 1000)));
    at(1.4, () => kn(0.6)); at(6.2, () => { line('聽唔聽到？'); voice.say('六分儀', '聽唔聽到？'); }); at(9.0, () => line('……邊個？')); at(11.6, () => { line('早晨，維加。你瞓咗好耐。'); voice.say('六分儀', '早晨，維加。你瞓咗好耐。'); }); at(15.4, () => { line('萊拉留低咗八支中繼樁，由月球一直去到海王星。<br>我哋一支一支，接返通佢。'); voice.say('六分儀', '萊拉留低咗八支中繼樁，由月球一直去到海王星。我哋一支一支，接返通佢。'); }); at(22.4, over); at(0.6, () => { f.onclick = over; });
  }
}

// what you see from inside the helmet: the rim of the visor, its curve catching the light, dust on the glass, breath at the bottom
